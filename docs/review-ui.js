;(()=>{
const T=TrainingReview,$=id=>document.getElementById(id),labels={comprehensive:'综合知识',calculation:'计算专项',case:'案例分析',essay:'论文写作',reading:'学习阅读'}
const names={comprehensive:'综合训练.html',calculation:'计算专项.html',case:'案例分析.html',essay:'论文写作.html'}
const element=(tag,value,container,cls)=>{const a=document.createElement(tag);a.textContent=value??'';if(cls)a.className=cls;container?.append(a);return a}
const link=(box,label,url)=>{const a=element('a',label,box);a.href=url;return a}
const title=e=>e.title||e.questionId
function alternative(e){
 // Computation variants have the same formula but different numbers.
 const m=/^(计算专项\.html#[^/]+)\/(\d+)$/.exec(e.url)
 return m?m[1]+'/'+(Number(m[2])%12+1):e.url
}
const fmt=n=>T.formatDay(n)
function legacy(history){
 if(typeof Records==='undefined')return []
 try{
  const r=Records.read(),ids=new Set(history.map(x=>x.questionId)),arr=[]
  for(const [id,val] of Object.entries(r.pmPractice)){
   if(ids.has('practice:'+id)||Catalog.practice[id]===val)continue
   const [kind,k,num]=id.split('-'),intro=kind==='1'
   arr.push({id:'practice:'+id,title:(intro?'导读 · ':'精讲 · ')+(Catalog.points[k]||k)+' · 第'+num+'题',url:(intro?'入门讲解':'逐点精讲')+'.html?retryPractice='+num+'#'+k})
  }
  for(const [id,val] of Object.entries(r.pmExam04)){
   if(ids.has('exam:'+id)||Catalog.tests[id][1]===val)continue
   const k=Catalog.tests[id][0];arr.push({id:'exam:'+id,title:'回忆题 '+id+' · '+Catalog.points[k],url:'历年真题练习.html?retry=1&item='+id+'#'+k})
  }
  for(const [k,v] of Object.entries(r.pm4source))if(v==='待复习')arr.push({id:'manual:'+k,title:'人工待复习 · '+Catalog.points[k],url:'考点溯源自测.html?practice=1#'+k})
  return arr
 }catch{return []}
}
function summarize(list){
 const s=T.states(list.filter(x=>!window.RecallReview?.isRecall(x)),T.day(Date.now()),T.prefs().intervals),current=x=>!x.last.questionId.startsWith('practice:')
 return {states:s,due:s.filter(x=>x.isDue&&current(x)).sort((a,b)=>a.due-b.due||b.failures-a.failures),wrong:s.filter(x=>!x.last.correct),history:s.filter(x=>x.failures>0),weak:s.filter(x=>x.status==='待巩固'&&current(x)),legacy:legacy(list)}
}
function recallPlan(list,p){return window.RecallReview&&window.RecallCards?RecallReview.plan({cards:RecallCards,events:list,records:Records.read(),today:T.day(Date.now()),gaps:p.intervals,day:T.day,minutes:p.minutes}):null}
function renderHome(){
 if(!$('trainingOverview'))return
 const box=$('trainingOverview');box.replaceChildren()
 try{
  const list=T.events(),s=summarize(list)
  element('p','到期 '+s.due.length+' 项 · 历史错题 '+s.history.length+' 项 · 旧记录待复习 '+s.legacy.length+' 项',box)
  const recall=recallPlan(list,T.prefs());if(recall)element('p','主动回忆：'+recall.due+' 张到期 · 独立回忆计划 '+recall.queue.length+' 张 · 今天已练 '+recall.completedToday+' 张',box)
  const a=link(box,'开始每日混合复习 →','混合复习.html');a.className='button primary'
  link(box,'单独进行主动回忆 / 查看历史 →','今日复习.html#recall')
  if(s.due.length)link(box,'　开始第一项：'+title(s.due[0].last),alternative(s.due[0].last))
 }catch(e){element('p','专项学习记录无法读取，可保留原有学习记录。',box)}
}
function render(){
 renderHome()
 const host=$('reviewTasks');if(!host)return
 try{
  const list=T.events(),s=summarize(list),p=T.prefs(),now=T.day(Date.now()),concepts=T.states(list.filter(x=>x.subject!=='case'&&x.subject!=='essay'&&x.subject!=='reading'),now,p.intervals,true)
  $('dayLabel').textContent=fmt(now);$('timeBudget').value=p.minutes
  $('intervals').value=p.intervals.join(',')
  $('summary').textContent='到期 '+s.due.length+' · 当前答错 '+s.wrong.length+' · 历史错题 '+s.history.length+' · 应用作答 '+list.filter(x=>!window.RecallReview?.isRecall(x)).length
  $('subjectStats').replaceChildren()
  for(const [subject,url] of Object.entries(names)){
   const data=list.filter(x=>x.subject===subject),rows=s.states.filter(x=>x.last.subject===subject)
   const card=element('article','',$('subjectStats'),'card')
   link(card,labels[subject]+' →',url)
   element('p','作答 '+data.length+' 次 · '+rows.length+' 项 · 到期 '+rows.filter(x=>x.isDue).length,card)
   element('small',subject==='case'||subject==='essay'?'自评证据，不是官方得分':'仅表示已有训练，不预测考试通过率',card)
  }
  host.replaceChildren()
  const recall=recallPlan(list,p),reserve=recall?Math.min(p.minutes,recall.completedMinutes+recall.minutes):0
  let budget=Math.max(0,p.minutes-reserve),planned=0
  const add=(item,reason,url,cost)=>{
   const li=element('li','',host);link(li,title(item)+' →',url);element('small',reason+' · 约 '+cost+' 分钟',li)
   budget-=cost;planned++
  }
  const selected=new Set()
  for(const row of [...s.due,...s.weak.filter(x=>!x.isDue)]){
   if(selected.has(row.id))continue
   // Immediate correct retries are scheduled for later, not same-day forced tasks.
   if(!row.isDue&&row.last.correct)continue
   const cost={case:15,essay:25,calculation:7,comprehensive:3}[row.last.subject]||3
   if(cost>budget)continue
   selected.add(row.id);add(row.last,(row.isDue?'到期 '+fmt(row.due):'薄弱项')+'，历史错误 '+row.failures,alternative(row.last),cost)
   if(budget<=0)break
  }
  for(const l of s.legacy.filter(x=>!x.id.startsWith('practice:'))){if(budget<3)break;add(l,'旧记录仅有末次状态，无作答时间',l.url,3)}
  // Fill remaining minutes with both application and new learning, without assigning false mastery.
  for(const [name,url,cost] of [['学习新知识 / 继续上次','入门讲解.html',10],['新变体计算','计算专项.html',7],['综合应用题','综合训练.html',5],['案例分问','案例分析.html',15],['论文提纲','论文写作.html',15]]){
   if(budget>=cost)add({title:name},'新学习或迁移训练',url,cost)
  }
  if(!planned)element('li','剩余预算不足，可先完成闭卷回忆或调整今日时长。',host)
  $('budgetLabel').textContent='预算 '+p.minutes+' 分钟 · 主动回忆已用及预留约 '+reserve+' 分钟 · 应用训练约 '+(p.minutes-reserve-budget)+' 分钟。'
  $('concepts').replaceChildren()
  const display=concepts.filter(x=>!x.id.startsWith('point:')||!concepts.some(y=>y.last.questionId===x.last.questionId&&!y.id.startsWith('point:')))
  for(const row of display.sort((a,b)=>Number(b.isDue)-Number(a.isDue)||b.failures-a.failures).slice(0,100)){
   const li=element('li','',$('concepts'))
   const name=row.id.startsWith('point:')&&typeof Catalog!=='undefined'?Catalog.points[row.id.slice(6)]||row.id:row.id
   link(li,name+' · '+row.status,alternative(row.last));element('small','已答 '+(row.successes+row.failures)+' 次，跨日有效 '+row.streak+' 次，下一复习 '+fmt(row.due),li)
  }
  if(!display.length)element('li','完成客观练习后产生概念证据；开放题、论文、自报阅读和人工标记不计入客观掌握。',$('concepts'))
  const mode=$('mode').value,rows=mode==='due'?s.due:mode==='wrong'?s.wrong:mode==='history'?s.history:s.states
  $('history').replaceChildren()
  for(const x of rows){
   const li=element('li','',$('history'));link(li,title(x.last)+' →',alternative(x.last))
   element('small',x.status+' · '+(x.last.correct?'最近答对':'最近答错')+' · 历史错误 '+x.failures+' · '+fmt(x.due)+' 复习',li)
   const d=element('details','',li);element('summary','作答历史',d)
   for(const e of list.filter(e=>T.familyId(e)===T.familyId(x.last)&&e.revision===x.last.revision).reverse()){
    element('p',new Date(e.time).toLocaleString('zh-CN')+' · '+(e.correct?'对 / 自评通过':'错 / 自评未通过')+(e.hint?' · 使用提示':'')+(e.confidence?' · 信心 '+e.confidence+'/3':'')+(e.durationMs!=null?' · '+Math.round(e.durationMs/1000)+' 秒':'')+(e.reason?' · '+e.reason:'')+(e.answer?' · 选择 '+e.answer:''),d)
   }
  }
  if(!rows.length)element('li','暂无该类新记录。',$('history'))
  $('legacy').replaceChildren()
  for(const x of s.legacy){const li=element('li','',$('legacy'));link(li,x.title+' →',x.url)}
  if(!s.legacy.length)element('li','暂无仅有旧状态的待复习记录。',$('legacy'))
 }catch(e){$('status').textContent='无法读取训练记录：'+e.message}
}
if($('reviewTasks')){
 $('mode').onchange=render
 $('saveSettings').onclick=()=>{const notice=$('settingsStatus')||$('status');try{T.setPrefs({minutes:$('timeBudget').value,intervals:$('intervals').value.split(/[,，]/).map(x=>Number(x.trim()))});notice.textContent='已保存计划设置。'}catch(e){notice.textContent=e.message}}
 $('downloadTraining').onclick=()=>{try{T.download();$('status').textContent='已生成专项记录备份，不含论文或案例草稿。'}catch(e){$('status').textContent=e.message}}
 let staged=null
 $('importTraining').onchange=async e=>{staged=null;$('mergeTraining').disabled=true;try{const f=e.target.files[0];if(!f)return;if(f.size>12*1024*1024)throw Error('专项备份超过 12 MB。');staged=T.validateBundle(JSON.parse(await f.text()));$('status').textContent='已校验 '+staged.length+' 条记录，确认后按事件ID合并；不会覆盖旧记录。';$('mergeTraining').disabled=false}catch(err){$('status').textContent=err.message}}
 $('mergeTraining').onclick=()=>{try{if(!staged)return;const n=T.mergeEvents(staged);staged=null;$('mergeTraining').disabled=true;$('importTraining').value='';$('status').textContent='已新增 '+n+' 条；重复记录已去重。'}catch(e){$('status').textContent=e.message}}
}
for(const event of ['training-change','storage','pageshow','pm-refresh'])addEventListener(event,render)
addEventListener('training-error',e=>{if($('status'))$('status').textContent=e.detail})
render()
})()
