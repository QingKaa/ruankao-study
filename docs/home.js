(()=>{
const el=id=>document.getElementById(id),{points,guides,tests}=Catalog
let tab='错题'
function render(){
 let x
 try{x=Records.read();el('warning').textContent=''}catch{el('warning').textContent='无法读取记录，请检查浏览器存储权限或原有数据格式。';return}
 const s=Records.stats(x),r=x.pmRead387,pct=Math.round(s.read*1000/Object.keys(points).length)/10
 el('rate').textContent=pct+'%';el('ring').style.setProperty('--pct',pct+'%')
 const paths=[['入门讲解','入门讲解.html',s.guide,guides.length,'已学'],['逐点精讲','逐点精讲.html',s.read,Object.keys(points).length,'已学'],['考点溯源自测','考点溯源自测.html',s.mastered,Object.keys(points).length,'人工标记'],['历年真题','历年真题练习.html',s.answered,Object.keys(tests).length,'已答']]
 const resume=el('resume')
 const activity=window.TrainingReview?.last()
 if(activity){
  el('welcome').textContent='继续上次学习'
  el('resumeText').textContent=activity.title
  resume.href=activity.url;resume.textContent='继续学习　→'
 }else if(r.last||x.pmLast!==null){
  el('welcome').textContent=r.last?'继续逐点精讲':'继续入门导读'
  el('resumeText').textContent=r.last?r.last+'　'+points[r.last]:'导读第 '+(x.pmLast+1)+' 课　'+guides[x.pmLast][1]
  resume.href=r.last?'逐点精讲.html#'+r.last:'入门讲解.html#'+guides[x.pmLast][0]
  resume.textContent='继续学习　→'
 }else{
  el('welcome').textContent='从认识项目开始';el('resumeText').textContent='从图书馆预约系统的案例出发，了解项目怎样从想法变成成果。';resume.href='入门讲解.html';resume.textContent='开始第一课　→'
 }
 el('paths').innerHTML=paths.map(([label,url,n,total,status],i)=>'<a class="path" href="'+url+'"><span>0'+(i+1)+'</span><div><div class="counts"><b>'+label+'</b><em>'+status+' '+n+' / '+total+'</em></div><progress aria-label="'+label+'进度" value="'+n+'" max="'+total+'"></progress></div>→</a>').join('')
 const lists={'错题':[],'随堂错题':[],'收藏':[],'待复习':[]}
 for(const [id,v] of Object.entries(x.pmPractice)){
  if(v===Catalog.practice[id])continue
  const [kind,k,num]=id.split('-'),intro=kind==='1'
  lists.随堂错题.push([(intro?'导读 · '+guides.find(g=>g[0]===k)[1]:'精讲 · '+k+' '+points[k])+' · 第'+num+'题',(intro?'入门讲解':'逐点精讲')+'.html?retryPractice='+num+'#'+k])
 }
 for(const [id,v] of Object.entries(x.pmExam04)){
  const [k,ans]=tests[id];if(ans===v)continue
  const [y,b,n]=id.split('-')
  lists.错题.push([y+(b==='0'?' 上半年':' 第'+b+'批')+' · 第'+n+'题　'+points[k],'历年真题练习.html?retry=1&fromReader=1&item='+id+'#'+k])
 }
 for(const [k,title] of Object.entries(points)){
  if(r.star[k])lists.收藏.push([k+'　'+title,'逐点精讲.html#'+k])
  if(x.pm4source[k]==='待复习')lists.待复习.push([k+'　'+title,'考点溯源自测.html?practice=1#'+k])
 }
 el('reviews').replaceChildren();el('items').replaceChildren()
 for(let [label,items] of Object.entries(lists)){
  let bt=document.createElement('button');bt.textContent=label+' '+items.length
  bt.onclick=()=>{tab=label;render()};bt.className=tab===label?'active':'';el('reviews').append(bt)
 }
 if(!lists[tab].length){let p=document.createElement('p');p.textContent=({'随堂错题':'随堂练习已答 '+s.practice+' 题，暂无错题。','错题':'答错的真题会出现在这里，点击即可重新练习。','收藏':'在逐点精讲中点击「收藏」，即可保存知识点。','待复习':'在考点溯源自测中标记「待复习」，方便集中回顾。'})[tab];el('items').append(p)}
 for(let [label,url] of lists[tab]){let a=document.createElement('a');a.textContent=label+' →';a.href=url;el('items').append(a)}
}
if(location.protocol==='file:')el('location').textContent='当前为本机文件模式。请在原来学习时使用的浏览器中核对进度，再导出 JSON 备份。若浏览器隔离了本地文件存储，其他页面的进度可能不可见。'
Records.mount(render);render();addEventListener('pageshow',render);addEventListener('storage',render);addEventListener('pm-refresh',render)
})()
