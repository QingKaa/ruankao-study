/* A deterministic mixed practice plan. All evidence comes from the existing study records. */
;(function(root){
'use strict'
const weights={高频:0,复现:1,考过:2,重点:3,基础:4}
const labels={recall:'主动回忆',exam:'历年真题回忆',advanced:'综合应用',calculation:'计算专项',case:'案例分问',essay:'论文自评',other:'纠错训练'}
const costs={exam:3,advanced:3,calculation:7,case:15,essay:25,other:3}
const kinds=['recall','exam','advanced','calculation','case','essay','other']
const family=e=>e.questionId.startsWith('calc:')?e.questionId.replace(/\/\d+$/,''):e.questionId
const taskKey=(e)=>family(e)+'@'+e.revision
const recallCost=c=>c.id.split(':').length>2?2:1
const itemKind=e=>e.questionId.startsWith('recall:')?'recall':e.questionId.startsWith('exam:')?'exam':e.questionId.startsWith('advanced:')?'advanced':e.subject==='calculation'?'calculation':e.subject==='case'?'case':e.subject==='essay'?'essay':'other'
const examId=r=>r.slice(0,3).join('-')
const calcNext=e=>e.url.replace(/(计算专项\.html#[^/]+)\/(\d+)$/,(whole,prefix,v)=>prefix+'/'+(Number(v)%12+1))
const ordered=(items,seed)=>items.length?items.slice(seed%items.length).concat(items.slice(0,seed%items.length)):[]
const byPoint=t=>t.point?.split('.')[0]||''
function bankTasks({exam=[],advanced=[],calculations=[],cases=[],essays=[],catalog={points:{}}}){
 const result=[]
 function add(kind,questionId,revision,title,url,point,extra={}){
  result.push({kind,questionId,revision,key:taskKey({questionId,revision}),title,url,point,cost:costs[kind],...extra})
 }
 exam.forEach(r=>{
  const id=examId(r),point=r[3],label=r[1]?r[0]+' 年第 '+r[1]+' 批':r[0]+' 年上半年'
  add('exam','exam:'+id,1,label+' 第 '+r[2]+' 题 · '+(catalog.points[point]||point),'历年真题练习.html?retry=1&item='+id+'#'+point,point,{legacyId:id,answerIndex:r[6]})
 })
 advanced.forEach(q=>add('advanced','advanced:'+q.id,q.revision,'应用题 · '+(catalog.points[q.pointId]||q.pointId),'综合训练.html#'+q.id,q.pointId))
 calculations.forEach(q=>add('calculation','calc:'+q.id+'/1',1,q.title,'计算专项.html#'+q.id+'/1',q.point))
 cases.forEach(c=>c.questions.forEach(q=>add('case','case:'+c.id+':'+q.id,q.revision,c.title+' · 分问 '+q.id.replace('q',''),'案例分析.html#'+c.id+'/'+q.id,q.refs[0])))
 essays.forEach(q=>add('essay','essay:'+q.id,1,q.date+' · '+q.title,'论文写作.html#'+q.id+'/draft',q.refs.split(' ')[0]))
 return result
}
function plan({T,R,cards,events=[],records={},now=Date.now(),minutes=30,bank=[]}){
 const today=T.day(now),gaps=T.prefs().intervals
 const rs=R.states(events,cards,today,gaps,T.day)
 const applied=T.states(events.filter(e=>!R.isRecall(e)&&e.subject!=='reading'),today,gaps)
 const seen=new Map(applied.map(x=>[x.id,x]))
 const known=new Map(bank.map(t=>[t.key,t]))
 const task=(c,state,reason='新卡：闭卷检索')=>({kind:'recall',questionId:c.id,revision:1,key:c.id+'@1',title:'回忆考点 '+c.point,point:c.point,url:'今日复习.html#recall-'+c.point,cost:recallCost(c),reason,due:state?.due,failures:state?.lapses||0})
 const due=cards.filter(c=>rs.get(c.id)?.due<=today).map(c=>task(c,rs.get(c.id),'到期回忆'))
 const weak=[]
 for(const s of applied){
  const e=s.last,id=s.id,kind=itemKind(e),base=known.get(id)
  // Unrecognized current question IDs (e.g. scenario tasks) use their original verified links.
  // Historical self-written practice is excluded: some old questions no longer exist in the visible exercise module.
  if(e.questionId.startsWith('practice:')||!T.safeURL(e.url))continue
  const item={kind,questionId:e.questionId,revision:e.revision,key:id,title:e.title,url:kind==='calculation'?calcNext(e):e.url,point:e.conceptIds.find(x=>x.startsWith('point:'))?.slice(6),cost:costs[kind]||3,due:s.due,failures:s.failures,reason:s.isDue?'到期应用':'近期未答对'}
  if(base&&kind==='exam')item.url=base.url
  if(s.isDue)due.push(item)
  // Today's incorrect/guessed practice should not overrule tomorrow's spacing.
  else if(!e.correct&&T.day(e.time)===today)weak.push({...item,reason:'今日错题可选补练'})
 }
 const legacy=bank.filter(t=>t.kind==='exam'&&!seen.has(t.key)&&records.pmExam04?.[t.legacyId]!=null&&records.pmExam04[t.legacyId]!==t.answerIndex)
  .map(t=>({...t,reason:'旧错题（无日期）',failures:1}))
 const manual=[]
 for(const point of Object.keys(records.pm4source||{}).filter(k=>records.pm4source[k]==='待复习')){
  const c=cards.find(c=>c.point===point&&!rs.has(c.id))
  if(c)manual.push({...task(c,null,'手动标记待复习'),failures:0})
 }
 let remaining=minutes
 const selected=[],chosen=new Set(),deferred=[]
 const pick=t=>{if(chosen.has(t.key)||t.cost>remaining)return false;chosen.add(t.key);selected.push(t);remaining-=t.cost;return true}
 // Oldest due first. Among equal due dates do not continually favor cheap quizzes
 // over cases/essays: longer tasks win the tie when they fit.
 due.sort((a,b)=>a.due-b.due||b.cost-a.cost||b.failures-a.failures||a.key.localeCompare(b.key))
 for(const t of due)if(!pick(t))deferred.push(t)
 // Prioritize untimed weak legacy evidence before introducing new material.
 if(!deferred.length)for(const t of [...legacy,...manual])pick(t)
 if(!deferred.length){
  const learned=new Set(Object.entries(records.pmRead387?.done||{}).filter(([,v])=>v).map(([k])=>k))
  for(const e of events)for(const id of e.conceptIds||[])if(id.startsWith('point:'))learned.add(id.slice(6))
  let newCards=cards.filter(c=>!rs.has(c.id)).sort((a,b)=>Number(learned.has(b.point))-Number(learned.has(a.point))||(weights[a.priority]??9)-(weights[b.priority]??9)||a.id.localeCompare(b.id))
  let freshCards=0,lastChapter=''
  function freshRecall(){
   const available=newCards.filter(c=>!chosen.has(c.id+'@1')&&recallCost(c)<=remaining)
   if(!available.length||freshCards>=Math.min(5,Math.max(2,Math.floor(minutes/6))))return false
   const first=available[0],c=available.find(c=>learned.has(c.point)===learned.has(first.point)&&c.point.split('.')[0]!==lastChapter)||first
   if(pick(task(c,null,learned.has(c.point)?'已学知识的检索练习':'新卡：闭卷诊断'))){lastChapter=c.point.split('.')[0];freshCards++;return true}return false
  }
  const fresh=bank.filter(t=>!seen.has(t.key)&&!(t.kind==='exam'&&records.pmExam04?.[t.legacyId]!=null))
  const freshOf=kind=>{
   const options=fresh.filter(t=>t.kind===kind&&!chosen.has(t.key))
   // Prefer an exact point that already occurs in the learner's record, then rotate by date.
   return ordered(options.filter(t=>learned.has(t.point)),today).concat(ordered(options.filter(t=>!learned.has(t.point)),today))[0]
  }
  // Genuine long-task rotation is driven by the most recent actual case/essay attempt;
  // on a blank history the alternating daily slot avoids always favoring case.
  const lastKind=kind=>events.filter(e=>itemKind(e)===kind).reduce((v,e)=>Math.max(v,e.time),-1)
  const lastCase=lastKind('case'),lastEssay=lastKind('essay')
  let longKinds=lastCase===lastEssay?(today%2?['case','essay']:['essay','case']):(lastCase<lastEssay?['case','essay']:['essay','case'])
  // 25-minute essay remains feasible even within 30 minutes: reserve it before fresh recall.
  if(!selected.some(t=>t.kind==='case'||t.kind==='essay')){
   const long=longKinds.map(freshOf).find(t=>t&&t.cost<remaining)
   if(long)pick({...long,reason:'长题轮换：自主练习'})
  }
  if(!selected.some(t=>t.kind==='recall'))freshRecall()
  for(const kind of ['exam','calculation','advanced']){
   if(selected.some(t=>t.kind===kind))continue
   const t=freshOf(kind);if(t)pick({...t,reason:'题型交替：新题迁移'})
  }
  while(freshRecall()){}
  // Fill little gaps with recent mistakes only if no other fresh/old task fits.
  for(const t of weak)pick(t)
 }
 // Presentation interleaves task types as far as possible; priority decisions above remain unchanged.
 const queue=[],left=selected.slice()
 let prev=''
 while(left.length){let i=left.findIndex(t=>t.kind!==prev);if(i<0)i=0;const [t]=left.splice(i,1);queue.push(t);prev=t.kind}
 return {today,minutes,used:minutes-remaining,remaining,queue,deferred,dueCount:due.length,legacyPending:[...legacy,...manual].filter(t=>!chosen.has(t.key)),optionalWeak:weak.filter(t=>!chosen.has(t.key))}
}
function completion(task,events,startedAt,baselineIds=[]){
 const baseline=new Set(baselineIds)
 return events.filter(e=>taskKey(e)===task.key&&e.time>=startedAt&&!baseline.has(e.id)).sort((a,b)=>b.time-a.time||b.id.localeCompare(a.id))[0]||null
}
const api={plan,bankTasks,completion,taskKey,labels,kinds}
root.MixedReviewPlanner=api
if(typeof module==='object'&&module.exports)module.exports=api
})(typeof window==='undefined'?globalThis:window)
