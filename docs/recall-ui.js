/* One question at a time: retrieve, reveal, compare, grade, then retry missed cards. */
;(()=>{
'use strict'
const T=TrainingReview,R=RecallReview,C=RecallCards,$=id=>document.getElementById(id),panel=$('recall')
if(!panel)return
const status=$('recallStatus'),scope=$('recallScope')
const match=decodeURIComponent(location.hash).match(/^#recall-([\d.]+)$/)
for(const ch of [...new Set(C.map(c=>c.point.split('.')[0]))].sort((a,b)=>Number(a)-Number(b)))scope.add(new Option('教材第 '+ch+' 章',ch))
if(match&&C.some(c=>c.point===match[1])){
 if(!Array.from(scope.options).some(o=>o.value===match[1]))scope.add(new Option('考点 '+match[1],match[1]))
 scope.value=match[1]
}
const plan=()=>R.plan({cards:C,events:T.events(),records:Records.read(),today:T.day(Date.now()),gaps:T.prefs().intervals,day:T.day,minutes:T.prefs().minutes,scope:scope.value})
let session=null,phase='idle',started=0,cur=null,completed=0,retried=new Set(),lastPlan=null
function dashboard(){
 try{
  lastPlan=plan()
  const p=lastPlan
  const today=T.day(Date.now()),all=[...p.state.values()].sort((a,b)=>a.due-b.due||a.id.localeCompare(b.id)),byId=new Map(C.map(c=>[c.id,c]))
  $('recallSchedule').replaceChildren()
  for(const x of all.slice(0,12)){const li=document.createElement('li'),c=byId.get(x.id);li.textContent=T.formatDay(x.due)+' · '+c.point+' '+c.title+' · '+(x.level===0?'待巩固':'间隔阶梯 '+x.level+'/'+T.prefs().intervals.length)+' · '+x.attempts+' 次回忆';$('recallSchedule').append(li)}
  if(!all.length){const li=document.createElement('li');li.textContent='完成第一张卡片后生成下次复习日期。';$('recallSchedule').append(li)}
  $('recallScheduleCount').textContent='已排定 '+all.length+' 张 · 到期 '+all.filter(x=>x.due<=today).length+' 张（显示最近 12 张）'
  $('recallCounts').textContent='到期 '+p.due+' 张 · 今日已练 '+p.completedToday+' 张（约 '+p.completedMinutes+' / '+p.dailyBudget+' 分钟） · 已建立记忆记录 '+p.state.size+' / '+C.length+' 张'
  $('recallPlan').textContent='本轮 '+p.queue.length+' 张（到期 '+(p.queue.length-p.newCount)+'、新卡 '+p.newCount+'），预计 '+p.minutes+' 分钟。先处理到期卡，再少量引入新卡。'
  $('recallStart').disabled=!!session||!p.queue.length
  $('recallExtra').hidden=scope.value==='all';$('recallExtra').disabled=!!session
  if(!session&&!p.queue.length){
   $('recallPlan').textContent=p.due?'今日主动回忆预算已用完，剩余 '+p.due+' 张仍待复习，可在下次复习继续。':'当前范围没有待安排的卡片。你可以选择其他章或继续学习新知识。'
  }
 }catch(e){status.textContent='无法生成回忆计划：'+e.message;$('recallStart').disabled=true;$('recallExtra').disabled=true}
}
function setPhase(x){
 phase=x
 $('recallAnswer').hidden=x!=='revealed'
 $('recallGrade').hidden=x!=='revealed'
 $('recallReveal').hidden=x!=='question'
 $('recallInput').disabled=x!=='question'
}
function next(){
 cur=session.shift()
 if(!cur){
  session=null;scope.disabled=false;$('recallWork').hidden=true;$('recallInput').value='';setPhase('idle')
  status.textContent='本轮完成：已回忆 '+completed+' 次（含当轮补练）。已安排下一次复习，并写入专项记录。'
  dashboard();$('recallStart').focus();return
 }
 $('recallWork').hidden=false
 $('recallNumber').textContent='本轮已完成 '+completed+' 次 · 待练 '+(session.length+1)+' 张'+(retried.has(cur.id)?' · 错漏补练':'')
 $('recallPrompt').textContent=cur.prompt
 // Never show the title, answer or feedback before an independent attempt.
 $('recallContext').textContent='考点 '+cur.point+(lastPlan.learned.has(cur.point)?' · 已学内容':' · 已有题库知识点（新卡可作诊断）')
 $('recallInput').value='';$('recallAnswerText').textContent='';$('recallFeedback').textContent='';$('recallSource').removeAttribute('href');$('recallCardTitle').textContent=''
 setPhase('question');started=Date.now();$('recallPrompt').focus()
}
function begin(queue){
 if(session||!queue?.length)return
 session=queue.slice();completed=0;retried=new Set();scope.disabled=true;$('recallStart').disabled=true;$('recallExtra').disabled=true;status.textContent='先闭卷作答，再核对。可口头回答或写在输入框，输入内容不会保存。';next()
}
$('recallStart').onclick=()=>{dashboard();begin(lastPlan?.queue)}
$('recallExtra').onclick=()=>{dashboard();if(lastPlan)begin(R.extraPlan(C,lastPlan.state,scope.value,T.day(Date.now())))}
$('recallReveal').onclick=()=>{
 if(phase!=='question'||!cur)return
 $('recallCardTitle').textContent=cur.point+' '+cur.title
 $('recallAnswerText').textContent=cur.answer
 $('recallFeedback').textContent=cur.feedback
 $('recallSource').href='逐点精讲.html#'+cur.point
 $('recallSource').textContent='查看逐点精讲与教材依据'+(cur.page==='—'?'':'（PDF 第 '+cur.page+' 页）')+' →'
 setPhase('revealed');$('recallAnswerText').focus()
}
$('recallGrade').addEventListener('click',e=>{
 const rating=e.target.closest('[data-rating]')?.dataset.rating
 if(!rating||phase!=='revealed'||!cur)return
 phase='saving'
 const event=R.feedbackRecord(cur,rating,(Date.now()-started)/1000)
 if(!T.record(event)){phase='revealed';status.textContent='未能保存本次结果，请检查本地存储后重试。';return}
 completed++
 const state=R.states(T.events(),C,T.day(Date.now()),T.prefs().intervals,T.day).get(cur.id)
 status.textContent=(rating==='good'?'独立回忆成功':rating==='hard'?'部分回忆正确':'未能回忆')+' · 下次复习 '+T.formatDay(state.due)+(state.failedDay===T.day(Date.now())&&rating==='good'?'（当天补练不延长间隔）':'')
 if(rating!=='good'&&!retried.has(cur.id)){
  retried.add(cur.id);session.push(cur)
  status.textContent+='；本轮末尾再回忆一次'
 }
 next()
})
$('recallStop').onclick=()=>{session=null;cur=null;scope.disabled=false;$('recallWork').hidden=true;$('recallInput').value='';setPhase('idle');status.textContent='本轮提前结束。已完成的自评保留，未作答卡片不会标记为完成。';dashboard();$('recallStart').focus()}
scope.onchange=dashboard
for(const e of ['training-change','storage','pageshow','pm-refresh'])addEventListener(e,dashboard)
dashboard()
})()
