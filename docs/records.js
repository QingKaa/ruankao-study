const Records=(()=>{
 const lessons=new Set(Catalog.guides.map(x=>x[0])),topics=new Set(Object.keys(Catalog.points)),tests=new Set(Object.keys(Catalog.tests))
 const blank=()=>({pmRead:{},pmLast:null,pmIntroOpened:{},pmRead387:{done:{},star:{},order:'',last:''},pmOpened387:{},pm4source:{},pmExam04:{},pmPractice:{}})
 const keys=Object.keys(blank()),format='pm4-learning',version=1
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)
 function check(ok){if(!ok)throw Error('记录格式或编号不匹配，请使用本学习系统导出的 JSON 备份。')}
 function shape(x,keys){check(obj(x)&&Object.keys(x).every(k=>keys.includes(k))&&keys.every(k=>Object.hasOwn(x,k)))}
 function valid(x){
  if(obj(x)&&!Object.hasOwn(x,"pmPractice"))x.pmPractice={}
  shape(x,keys);const r=x.pmRead387;shape(r,['done','star','order','last'])
  check(['','book','beginner'].includes(r.order)&&(r.last===''||topics.has(r.last)))
  check(x.pmLast===null||Number.isInteger(x.pmLast)&&x.pmLast>=0&&x.pmLast<lessons.size)
  const bool=v=>typeof v==='boolean'
  for(const [map,ids,rule] of [[x.pmRead,lessons,bool],[x.pmIntroOpened,lessons,bool],[r.done,topics,bool],[r.star,topics,bool],[x.pmOpened387,topics,bool],[x.pm4source,topics,v=>['','已掌握','待复习'].includes(v)],[x.pmPractice,new Set(Object.keys(Catalog.practice)),v=>Number.isInteger(v)&&v>=0&&v<3],[x.pmExam04,tests,v=>Number.isInteger(v)&&v>=0&&v<4]]){
   check(obj(map));for(const [k,v] of Object.entries(map))check(ids.has(k)&&rule(v))
  }
  return x
 }
 function read(){
  const x=blank()
  for(const k of keys){let s=studyStorage.getItem(k);if(s===null)continue
   let val=JSON.parse(s);x[k]=k==='pmRead387'?{...x[k],...val}:val
  }
  return valid(x)
 }
 function parse(s){const b=JSON.parse(s);check(b?.format===format&&b.version===version);return valid(b.records)}
 function stats(x){
  let count=m=>Object.values(m).filter(Boolean).length, answers=Object.entries(x.pmExam04)
  return {practice:Object.keys(x.pmPractice).length,practiceWrong:Object.entries(x.pmPractice).filter(([id,v])=>Catalog.practice[id]!==v).length,guide:count(x.pmRead),read:count(x.pmRead387.done),stars:count(x.pmRead387.star),mastered:Object.values(x.pm4source).filter(v=>v==='已掌握').length,review:Object.values(x.pm4source).filter(v=>v==='待复习').length,answered:answers.length,wrong:answers.filter(([id,v])=>Catalog.tests[id][1]!==v).length}
 }
 function plan(a,b,mode){
  const r=structuredClone(a);let conflicts=0
  const merge=(target,incoming,flag)=>{
   for(const [k,v] of Object.entries(incoming)){
    const exists=Object.hasOwn(target,k)
    if(exists&&target[k]!==v)conflicts++
    if(flag)target[k]=!!(target[k]||v)
    else if(!exists||mode==='incoming')target[k]=v
   }
  }
  for(const k of ['pmRead','pmIntroOpened','pmOpened387'])merge(r[k],b[k],true)
  for(const k of ['done','star'])merge(r.pmRead387[k],b.pmRead387[k],true)
  for(const k of ['pm4source','pmExam04','pmPractice'])merge(r[k],b[k],false)
  for(const k of ['last','order'])if(b.pmRead387[k]&&(!r.pmRead387[k]||mode==='incoming'))r.pmRead387[k]=b.pmRead387[k]
  if(b.pmLast!==null&&(a.pmLast===null||mode==='incoming'))r.pmLast=b.pmLast
  return {records:mode==='replace'?b:r,conflicts}
 }
 function write(x){
  valid(x)
  const old=keys.map(k=>[k,studyStorage.getItem(k)])
  try{for(const k of keys)x[k]===null?studyStorage.removeItem(k):studyStorage.setItem(k,JSON.stringify(x[k]))}
  catch(e){for(const [k,v] of old)if(v!==studyStorage.getItem(k))v===null?studyStorage.removeItem(k):studyStorage.setItem(k,v);throw e}
 }
 function download(){
  const exportedAt=new Date().toISOString()
  const url=URL.createObjectURL(new Blob([JSON.stringify({format,version,exportedAt,records:read()},null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='高项学习记录-'+exportedAt.slice(0,19).replaceAll(':','-')+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 }
 function mount(refresh){
  const $=id=>document.getElementById(id),msg=t=>$('message').textContent=t
  let staged,base,undo
  const close=()=>{$('preview').hidden=true;$('upload').value='';staged=null}
  function preview(){
   const mode=$('policy').value,{records,conflicts}=plan(base,staged,mode)
   const statsList=[base,staged,records].map(stats)
   const labels={guide:'导读已学',read:'精讲已学',stars:'收藏',mastered:'自测掌握',review:'待复习',answered:'真题已答',wrong:'真题错题',practice:'随堂已答',practiceWrong:'随堂错题'}
   $('numbers').innerHTML=Object.entries(labels).map(([k,v])=>'<tr><th>'+v+'</th>'+statsList.map(t=>'<td>'+t[k]+'</td>').join('')+'</tr>').join('')
   $('conflict').textContent='有 '+conflicts+' 条同编号记录不同。'+(mode==='replace'?'覆盖将移除备份中没有的本地记录。':'合并时保留两边的已学、浏览和收藏。自测、随堂练习与真题答案、阅读位置和顺序冲突时优先使用'+(mode==='incoming'?'备份':'本地')+'记录。')
   $('preview').hidden=false;$('apply').textContent=mode==='replace'?'确认覆盖全部记录':'确认合并记录'
  }
  $('export').onclick=()=>{try{download();msg('已生成 JSON 备份，请妥善保存下载的文件。')}catch{msg('无法读取学习记录，请检查浏览器的本地存储权限。')}}
  $('upload').onchange=async e=>{
   const f=e.target.files[0];if(!f)return
   try{if(f.size>1024*1024)throw Error('备份超过 1 MB，请检查文件。')
    const content=await f.text();if(e.target.files[0]!==f)return
    staged=parse(content);base=read();$('policy').value='local';preview();msg('请核对导入前后的变化。确认前不会修改记录。')
   }catch(err){close();msg(err instanceof SyntaxError?'无法解析文件，请选择有效的 JSON 备份。':err.message)}
  }
  $('policy').onchange=preview;$('cancel').onclick=()=>{close();msg('已取消，未修改任何记录。')}
  $('apply').onclick=()=>{
   try{const current=read();if(JSON.stringify(current)!==JSON.stringify(base)){base=current;preview();msg('本地进度刚刚发生变化，请重新核对。');return}
    const next=plan(base,staged,$('policy').value).records
    write(next);undo={before:base,after:JSON.stringify(read())};close();$('undo').hidden=false;refresh();msg('已导入。请刷新其他已打开的学习页面。')
   }catch{msg('导入失败，请检查本地存储空间或浏览器权限。')}
  }
  $('undo').onclick=()=>{try{if(JSON.stringify(read())!==undo.after){msg('导入后已有新进度，已停止撤销以免覆盖。');return}
   write(undo.before);$('undo').hidden=true;close();refresh();msg('已恢复导入前的记录。')}catch{msg('无法恢复，请检查存储权限。')}}
 }
 return {read,stats,mount,blank,write,valid}
})()
