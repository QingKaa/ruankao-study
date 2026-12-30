;(()=>{
'use strict'
const T=TrainingReview,R=RecallReview,P=MixedReviewPlanner,C=RecallCards,$=id=>document.getElementById(id)
const bank=P.bankTasks({exam:ExamBank,advanced:AdvancedQuestionBank.questions,calculations:CalculationBank.exercises,cases:CaseBank.cases,essays:MixedReviewEssays,catalog:Catalog})
const cardById=new Map(C.map(c=>[c.id,c])),budgetOptions=[15,20,30,45,60,90,120]
const sessionKey='ruankao-study-mixed-review-v1:'+new URL('.',location.href).pathname
let session=null,current=null,phase='idle',recallStarted=0
const make=(tag,text,host,cls)=>{const e=document.createElement(tag);e.textContent=text??'';if(cls)e.className=cls;host?.append(e);return e}
const status=text=>{$('mixStatus').textContent=text}
const plan=(minutes,events)=>P.plan({T,R,cards:C,events,records:Records.read(),minutes,bank})
function validSession(s){
 return !!(s&&s.plan?.today===T.day(Date.now())&&budgetOptions.includes(s.plan.minutes)&&Number.isFinite(s.startedAt)&&Array.isArray(s.baselineIds)&&s.plan.queue?.every(validTask)&&s.plan.deferred?.every(validTask)&&s.plan.legacyPending?.every(validTask)&&s.plan.optionalWeak?.every(validTask))
}
const validTask=t=>t&&P.kinds.includes(t.kind)&&typeof t.questionId==='string'&&typeof t.key==='string'&&Number.isInteger(t.cost)&&t.cost>0&&t.cost<=25&&(t.kind==='recall'?cardById.has(t.questionId):!!T.safeURL(t.url))
function saveSession(){try{sessionStorage.setItem(sessionKey,JSON.stringify(session))}catch{/* no change to learning records */}}
function newSession(message=''){
 try{
  const events=T.events(),minutes=Number($('mixBudget').value)
  if(!budgetOptions.includes(minutes))throw Error('今日时长无效')
  session={plan:plan(minutes,events),startedAt:Date.now(),baselineIds:events.map(e=>e.id)}
  saveSession();closeRecall(false);render();status(message||'新一轮已排定，完成任务后会自动核对真实作答记录。')
 }catch(e){status('无法生成混合计划：'+e.message)}
}
function closeRecall(focus=true){
 current=null;phase='idle';$('mixRecallWork').hidden=true;$('mixRecallInput').value='';$('mixRecallAfter').textContent=''
 if(focus)$('mixQueueHeading').focus()
}
function showRecall(task){
 const c=cardById.get(task.questionId);if(!c)return
 current=task;phase='question';recallStarted=Date.now();$('mixRecallWork').hidden=false
 $('mixRecallContext').textContent='考点 '+c.point+' · '+task.reason
 $('mixRecallPrompt').textContent=c.prompt;$('mixRecallInput').value='';$('mixRecallInput').disabled=false
 $('mixRecallReveal').hidden=false;$('mixRecallAnswer').hidden=true;$('mixRecallGrade').hidden=true;$('mixRecallAfter').textContent=''
 $('mixRecallAnswerText').textContent='';$('mixRecallFeedback').textContent='';$('mixRecallSource').removeAttribute('href')
 $('mixRecallWork').scrollIntoView({block:'start'});$('mixRecallPrompt').focus({preventScroll:true})
}
$('mixRecallReveal').onclick=()=>{
 if(phase!=='question'||!current)return
 const c=cardById.get(current.questionId);phase='revealed'
 $('mixRecallTitle').textContent=c.point+' '+c.title;$('mixRecallAnswerText').textContent=c.answer;$('mixRecallFeedback').textContent=c.feedback
 $('mixRecallSource').href='逐点精讲.html#'+c.point;$('mixRecallInput').disabled=true
 $('mixRecallReveal').hidden=true;$('mixRecallAnswer').hidden=false;$('mixRecallGrade').hidden=false;$('mixRecallAnswerText').focus()
}
$('mixRecallGrade').onclick=e=>{
 const rating=e.target.closest('[data-rating]')?.dataset.rating
 if(!rating||phase!=='revealed'||!current)return
 phase='saving';const c=cardById.get(current.questionId)
 if(!T.record(R.feedbackRecord(c,rating,(Date.now()-recallStarted)/1000))){phase='revealed';$('mixRecallAfter').textContent='保存失败，请检查本地存储后重试。';return}
 phase='graded';$('mixRecallGrade').hidden=true
 const s=R.states(T.events(),C,T.day(Date.now()),T.prefs().intervals,T.day).get(c.id)
 $('mixRecallAfter').textContent=(rating==='good'?'已记录独立回忆':rating==='hard'?'已记录部分回忆':'已记录未能回忆')+' · 下次复习 '+T.formatDay(s.due)+'。当天错误后的补练不延长间隔。'
 render()
}
$('mixRecallClose').onclick=()=>closeRecall()
function drawTask(host,t,n,events,deferred=false){
 const done=P.completion(t,events,session.startedAt,session.baselineIds)
 const li=make('li','',host,'mixTask');li.dataset.task=t.key;li.dataset.done=String(!!done)
 make('span',deferred?'·':String(n),li,'mixStep')
 const box=make('div','',li),meta=make('div','',box,'mixMeta')
 make('span',P.labels[t.kind],meta,'mixPill');make('span','约 '+t.cost+' 分钟',meta)
 make('strong',t.title,box)
 make('div',t.reason+(Number.isFinite(t.due)&&t.reason.startsWith('到期')?' · '+T.formatDay(t.due):''),box,'mixMeta')
 if(done){
  make('p',t.kind==='recall'?(done.correct&&done.confidence>=2?'已记录 · 独立回忆':'已记录 · 待巩固'):t.kind==='case'||t.kind==='essay'?'已提交自评 · '+(done.correct?'通过':'需继续完善'):'已提交 · '+(done.correct?'答对':'答错'),box,'mixDone')
 }else if(t.kind==='recall'){
  const btn=make('button','闭卷回忆 →',box);btn.type='button';btn.onclick=()=>showRecall(t)
 }else{
  const a=make('a',deferred?'额外练习 →':'开始练习 →',box,'button');a.href=t.url;a.target='_blank';a.rel='noopener';a.title='在新标签页练习；完成后返回本页自动更新'
 }
 return done
}
function render(){
 if(!session)return
 try{
  const events=T.events(),p=session.plan
  if(p.today!==T.day(Date.now())){newSession('日期已切换，已为今天重新安排。');return}
  $('mixDate').textContent=T.formatDay(p.today);$('mixBudgetTotal').textContent=p.used+' / '+p.minutes
  $('mixDue').textContent=String(p.dueCount)
  const list=$('mixQueue');list.replaceChildren()
  let completed=0,finishedMinutes=0
  for(const [i,task] of p.queue.entries())if(drawTask(list,task,i+1,events)){completed++;finishedMinutes+=task.cost}
  $('mixDone').textContent=completed+' / '+p.queue.length;$('mixDoneMinutes').textContent=String(finishedMinutes)
  $('mixProgress').max=Math.max(1,p.queue.length);$('mixProgress').value=completed
  $('mixQueueNote').textContent=p.queue.length?(completed===p.queue.length?'本轮全部已提交。分数、自评与下次间隔仍遵循各练习规则。':'题型交替，点击任一任务开始；不强制顺序。'):'当前预算不足以安排到期长题，请提高预算或从延后任务额外练习。'
  const pending=$('mixDeferred'),freshDeferred=p.deferred.filter(t=>!P.completion(t,events,session.startedAt,session.baselineIds))
  pending.replaceChildren();for(const [i,task] of freshDeferred.entries())drawTask(pending,task,i+1,events,true)
  $('mixDeferredCount').textContent=String(freshDeferred.length)
  $('mixDeferredNote').textContent=freshDeferred.length?'以下 '+freshDeferred.length+' 项已到期，但未纳入本轮；没有被标记完成。可增加预算或额外练习。':'本轮生成时已到期的项目均已安排或提交。'
  const optional=[...p.legacyPending,...p.optionalWeak].filter(t=>!P.completion(t,events,session.startedAt,session.baselineIds)),box=$('mixOptional')
  box.replaceChildren();for(const [i,task] of optional.entries())drawTask(box,task,i+1,events,true)
  $('mixOptionalWrap').hidden=!optional.length;$('mixOptionalCount').textContent=String(optional.length)
  $('mixRemaining').textContent=(p.remaining?'尚余约 '+p.remaining+' 分钟；':'预算已全部安排；')+' 预计时长不是考试成绩。'
 }catch(e){status('无法更新计划：'+e.message)}
}
$('mixGenerate').onclick=()=>newSession()
$('mixRefresh').onclick=()=>{render();status('已核对最新作答记录；未提交的任务仍待完成。')}
try{
 $('mixBudget').replaceChildren(...budgetOptions.map(n=>new Option(n+' 分钟',String(n))))
 $('mixBudget').value=String(T.prefs().minutes)
 const saved=JSON.parse(sessionStorage.getItem(sessionKey)||'null')
 if(validSession(saved)){session=saved;$('mixBudget').value=String(saved.plan.minutes);render()}
 else newSession('先复习到期内容，再交替练习新题。')
}catch(e){status('无法读取学习记录：'+e.message)}
for(const e of ['training-change','storage','pageshow','pm-refresh','focus'])addEventListener(e,render)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()})
})()
