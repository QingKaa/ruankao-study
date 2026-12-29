/* Active recall queue derived solely from existing append-only TrainingReview events.
   No text typed by the learner, credentials or additional server schema. */
;(function(root){
'use strict'
const isRecall=e=>e.subject==='reading'&&e.questionId.startsWith('recall:')
const weight={高频:0,复现:1,考过:2,重点:3,基础:4}
const cost=c=>c.id.split(':').length>2?2:1
function states(events,cards,today,gaps,day){
 const known=new Set(cards.map(c=>c.id)),map=new Map()
 for(const e of [...events].sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id))){
  if(!isRecall(e)||e.revision!==1||!known.has(e.questionId))continue
  const d=day(e.time),x=map.get(e.questionId)||{id:e.questionId,level:0,due:d,firstDay:d,lastDay:null,failedDay:null,attempts:0,lapses:0}
  const good=e.correct&&!e.hint&&e.confidence>=2
  x.attempts++;x.lastDay=d;x.last=e
  if(!good){
   x.lapses++;const sameDayRepair=x.failedDay===d;x.failedDay=d
   x.level=e.correct?(sameDayRepair?x.level:Math.max(0,x.level-2)):0
   x.due=d+gaps[0]
  }else if(x.failedDay===d){
   // Same-day repair is useful retrieval but cannot inflate the interval.
   x.due=d+gaps[0]
  }else if(x.lastSuccess!==d&&d>=x.due){
   x.level=Math.min(gaps.length,x.level+1);x.lastSuccess=d
   x.due=d+gaps[x.level-1]
  }
  map.set(x.id,x)
 }
 return map
}
function plan({cards,events,records={},today,gaps,day,minutes=30,scope='all'}){
 const state=states(events,cards,today,gaps,day),learned=new Set()
 for(const [k,v] of Object.entries(records.pmRead387?.done||{}))if(v)learned.add(k)
 for(const [k,v] of Object.entries(records.pmRead||{}))if(v)learned.add(k)
 for(const [k,v] of Object.entries(records.pm4source||{}))if(v)learned.add(k)
 for(const e of events)if(!isRecall(e))for(const k of e.conceptIds||[])if(k.startsWith('point:'))learned.add(k.slice(6))
 const filtered=cards.filter(c=>scope==='all'||c.point===scope||c.point.split('.')[0]===scope)
 const due=filtered.filter(c=>state.has(c.id)&&state.get(c.id).due<=today).sort((a,b)=>state.get(a.id).due-state.get(b.id).due||state.get(b.id).lapses-state.get(a.id).lapses||weight[a.priority]-weight[b.priority]||a.id.localeCompare(b.id))
 const unseen=filtered.filter(c=>!state.has(c.id)).sort((a,b)=>Number(learned.has(b.point))-Number(learned.has(a.point))||weight[a.priority]-weight[b.priority]||a.id.localeCompare(b.id))
 const dailyBudget=Math.max(1,Math.floor(minutes*.6)),newBudget=Math.max(1,Math.min(8,Math.floor(dailyBudget/3)))
 const completed=[...state.values()].filter(x=>x.lastDay===today)
 const completedToday=completed.length,newToday=[...state.values()].filter(x=>x.firstDay===today).length
 const lookup=new Map(cards.map(c=>[c.id,c])),completedMinutes=completed.reduce((sum,x)=>sum+cost(lookup.get(x.id)),0)
 let budget=Math.max(0,dailyBudget-completedMinutes)
 const freshCap=Math.max(0,newBudget-newToday),picked=[],fresh=[]
 for(const c of due){if(cost(c)<=budget){picked.push(c);budget-=cost(c)}}
 const seenPoints=new Set(picked.map(c=>c.point)),exact=scope.includes('.')
 // Do not introduce new material when old cards are still backlogged.
 if(picked.length===due.length)while(fresh.length<freshCap&&budget>0){
  const candidates=unseen.filter(c=>!fresh.includes(c)&&cost(c)<=budget&&(exact||!seenPoints.has(c.point)))
  if(!candidates.length)break
  const first=candidates[0],previous=fresh.at(-1)||picked.at(-1)
  // Prefer learned material; among equally learned/unlearned candidates,
  // switch chapters to mix retrieval rather than batch adjacent similar items.
  const c=exact||!previous?first:candidates.find(x=>learned.has(x.point)===learned.has(first.point)&&x.point.split('.')[0]!==previous.point.split('.')[0])||first
  fresh.push(c);seenPoints.add(c.point);budget-=cost(c)
 }
 const queue=[...picked,...fresh]
 return {queue,due:due.length,newCount:fresh.length,unseen:unseen.length,state,minutes:queue.reduce((sum,c)=>sum+cost(c),0),learned,completedToday,newToday,dailyBudget,completedMinutes}

}
function feedbackRecord(card,rating,seconds){
 if(!['again','hard','good'].includes(rating))throw Error('无效回忆等级')
 return {questionId:card.id,revision:1,conceptIds:['point:'+card.point],subject:'reading',correct:rating!=='again',confidence:rating==='good'?3:1,hint:false,answer:'',title:'主动回忆 · '+card.point+' '+card.title,url:'今日复习.html#recall',durationMs:Math.max(0,Math.round(seconds*1000))}
}
function extraPlan(cards,state,scope,today){
 if(scope==='all')return []
 return cards.filter(c=>c.point===scope||c.point.split('.')[0]===scope)
  .sort((a,b)=>Number(!(state.has(a.id)&&state.get(a.id).due<=today))-Number(!(state.has(b.id)&&state.get(b.id).due<=today))||Number(state.has(a.id))-Number(state.has(b.id))||(state.get(a.id)?.due||0)-(state.get(b.id)?.due||0)||weight[a.priority]-weight[b.priority]||a.id.localeCompare(b.id)).slice(0,8)
}
const api={isRecall,states,plan,extraPlan,feedbackRecord}
root.RecallReview=api
if(typeof module==='object'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)
