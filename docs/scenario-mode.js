/* 情境闯关：复用统一训练事件；只保存独立答题结果，不修改原有考点打卡。 */
(function(){
'use strict';
const bank=window.ScenarioModeBank;
const $=id=>document.getElementById(id);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const path=(q,retry=false)=>'情境闯关.html'+(retry?'?retry=1':'')+'#'+q.id;
const letter=id=>id==='skip'?'未作答':String(id||'').toUpperCase();
const memory=[];
let current=null,attemptMode=false,assistedAttempt=false,selected=null,confidence=0,started=0,historyMap=new Map();
function notice(msg){$('scenarioNotice').hidden=false;$('scenarioNotice').textContent=msg}
function history(){
 const map=new Map();
 let list=[];
 try{list=window.TrainingReview?.events()||[]}catch{notice('无法读取统一复习记录，本次仍可练习。')}
 for(const e of [...list,...memory]){
  if(!e.questionId?.startsWith('scenario:'))continue;
  const q=bank.byId(e.questionId.slice(9));if(!q||e.revision!==q.revision)continue;
  const old=map.get(q.id)||[];old.push(e);map.set(q.id,old);
 }
 historyMap=map;
 return map;
}
const latest=q=>historyMap.get(q.id)?.at(-1)||null;
const hasCorrect=q=>!!latest(q)?.correct;
const firstIndependent=q=>historyMap.get(q.id)?.[0]?.correct&&!historyMap.get(q.id)?.[0]?.hint&&historyMap.get(q.id)?.[0]?.confidence!==1;
const nextPending=()=>bank.questions.find(q=>!latest(q))||bank.questions.find(q=>latest(q)&&(!latest(q).correct||latest(q).hint||latest(q).confidence===1))||bank.questions[0];
function updateSummary(){
 history();
 const done=bank.questions.filter(q=>latest(q)).length;
 const passing=bank.questions.filter(q=>hasCorrect(q)&&latest(q).confidence!==1&&!latest(q).hint).length;
 const first=bank.questions.filter(firstIndependent).length;
 $('scenarioStats').innerHTML='<div class="scenario-stat-grid"><span class="scenario-stat"><strong>'+done+'/'+bank.questions.length+'</strong>已完成关卡</span><span class="scenario-stat"><strong>'+first+'</strong>首答独立正确</span><span class="scenario-stat"><strong>'+(done-passing)+'</strong>待巩固</span></div>';
 $('scenarioProgress').max=bank.questions.length;$('scenarioProgress').value=done;
 $('scenarioProgressCaption').textContent='覆盖五个阶段、十大知识领域'+(done===bank.questions.length?' · 已走完项目全程':'');
 $('scenarioResume').textContent=done<bank.questions.length?'继续未完成关卡':done>passing?'复盘需巩固关卡':'回看项目旅程';
 $('scenarioTimeline').innerHTML=bank.phases.map(p=>{
  const list=bank.questions.filter(q=>q.phase===p.id),count=list.filter(q=>latest(q)).length;
  const next=list.find(q=>!latest(q))||list[0];
  return '<a class="scenario-stage '+(current?.phase===p.id?'active':'')+'" href="#'+next.id+'"><strong>'+escape(p.label)+'</strong><span>'+count+'/'+list.length+' 已完成</span><small>'+escape(p.description)+'</small></a>';
 }).join('');
 $('scenarioRoadmap').innerHTML='<div class="scenario-roadmap-heading"><h3>项目任务地图</h3><span class="scenario-muted">'+bank.questions.length+' 关</span></div>'+bank.phases.map(p=>'<section class="scenario-roadmap-group"><h4>'+escape(p.label)+'</h4><div class="scenario-roadmap-list">'+bank.questions.filter(q=>q.phase===p.id).map(q=>{
  const e=latest(q),pass=e?.correct&&!e.hint&&e.confidence!==1,status=e?(pass?'已答对':'需巩固'):'未作答';
  return '<a '+(q===current?'aria-current="step"':'')+' href="#'+q.id+'">'+String(bank.questions.indexOf(q)+1).padStart(2,'0')+' '+escape(q.title)+' <small class="'+(e?(pass?'pass':'fail'):'')+'">'+status+'</small></a>';
 }).join('')+'</div></section>').join('');
}
function matchedPractice(q){
 const [kind,id,point]=q.practice;
 if(kind==='exam'){
  const [year,batch,num]=id.split('-');
  return '<a href="历年真题练习.html?retry=1&amp;item='+escape(id)+'#'+escape(point)+'">相关考生回忆题 · '+year+(batch==='0'?'年上半年':'年第'+batch+'批')+' 第'+num+'题</a><p class="scenario-muted">同一考点或知识过程的公开回忆题转述，非官方原卷和标准答案。</p>';
 }
 return '<a href="综合训练.html#'+escape(id)+'">同主题迁移练习 · 原创应用题</a><p class="scenario-muted">该链接是已有原创综合训练题，不冒充历年真题。</p>';
}
function render(){
 const q=current,idx=bank.questions.indexOf(q),phase=bank.phases.find(p=>p.id===q.phase),e=attemptMode?null:latest(q);
 const correct=q.options.find(o=>o.id===q.answer),next=bank.questions[idx+1];
 const header='<div class="scenario-meta"><span class="scenario-badge">'+escape(q.area)+'</span><span class="scenario-location">'+escape(phase.label)+' · 第 '+(idx+1)+'/'+bank.questions.length+' 关</span></div><h2 id="scenarioTitle" tabindex="-1">'+escape(q.title)+'</h2><div class="scenario-scene"><strong>现场情报</strong>'+escape(q.scene)+'</div><p id="scenarioAsk">'+escape(q.ask)+'</p>';
 if(!e){
  $('scenarioWork').innerHTML=header+'<form id="scenarioForm"><fieldset class="scenario-options" aria-labelledby="scenarioAsk">'+q.options.map(o=>'<label class="scenario-option"><input type="radio" name="scenarioPick" value="'+o.id+'" '+(selected===o.id?'checked':'')+'><span><b>'+letter(o.id)+'.</b> '+escape(o.text)+'</span></label>').join('')+'</fieldset><fieldset class="scenario-options" style="display:flex;flex-wrap:wrap;gap:10px"><legend class="scenario-muted">作答信心（选填）</legend>'+[[1,'不确定／猜测'],[2,'基本确定'],[3,'很确定']].map(([v,label])=>'<label><input type="radio" name="scenarioConfidence" value="'+v+'" '+(confidence===v?'checked':'')+'> '+label+'</label>').join('')+'</fieldset><div class="scenario-actions"><button class="primary" type="submit" id="scenarioSubmit" '+(selected?'':'disabled')+'>提交决策</button><button type="button" id="scenarioSkip">暂时不会，学习解析</button></div></form><p class="scenario-muted" style="margin:8px 0 0">先独立判断；提交后才展开方案比较、考点和后续情节。</p>';
  $('scenarioForm').addEventListener('change',ev=>{
   if(ev.target.name==='scenarioPick'){selected=ev.target.value;$('scenarioSubmit').disabled=false}
   if(ev.target.name==='scenarioConfidence')confidence=Number(ev.target.value);
  });
  $('scenarioForm').addEventListener('submit',ev=>{ev.preventDefault();if(selected)submit(selected,false)});
  $('scenarioSkip').addEventListener('click',()=>submit('skip',true));
  return;
 }
 const right=e.correct,congrat=right?'决策正确'+(e.hint?' · 已看过解析，本次仍需独立复习':e.confidence===1?' · 建议巩固':''):'先别急，掌握理由再继续';
 $('scenarioWork').innerHTML=header+'<section class="scenario-feedback" id="scenarioFeedback"><div class="scenario-result '+(right?'good':'bad')+'" id="scenarioResult" tabindex="-1"><strong>'+congrat+'</strong><p>你的选择：'+letter(e.answer)+'　推荐方案：'+letter(q.answer)+'. '+escape(correct.text)+'</p><p>'+escape(q.why)+'</p></div><h3>逐项判断 · 为什么其他方案不合适</h3><ul class="scenario-rationales">'+q.options.map(o=>'<li class="'+(o.id===q.answer?'correct ':'')+(o.id===e.answer?'selected':'')+'"><b>'+letter(o.id)+'. '+escape(o.text)+(o.id===q.answer?' ✓ 推荐':'')+(o.id===e.answer?' · 你的选择':'')+'</b><span>'+escape(o.reason)+'</span></li>').join('')+'</ul><h3>本关核心术语</h3><dl class="scenario-term-grid">'+q.terms.map(t=>'<div class="scenario-term"><dt>'+escape(t.label)+'</dt><dd>'+escape(t.meaning)+'</dd></div>').join('')+'</dl><h3>把知识链接回教材</h3><div class="scenario-links">'+q.refs.map(id=>'<a href="逐点精讲.html#'+escape(id)+'">'+escape(id)+' '+escape(Catalog.points[id]||'逐点精讲')+'</a>').join('')+'</div><div class="scenario-related"><div class="scenario-links">'+matchedPractice(q)+'</div></div><div class="scenario-next"><strong>项目后续 · 按推荐方案推进</strong><p>'+escape(q.next)+'</p></div><div class="scenario-actions">'+(next?'<button type="button" class="primary" id="scenarioNext">继续下一关 →</button>':'<button type="button" class="primary" id="scenarioNext">查看尚未完成或需巩固关卡</button>')+'<button type="button" id="scenarioRetry">隐藏解析，重试本关</button><a href="混合复习.html">查看混合复习任务</a></div></section>';
 $('scenarioRetry').addEventListener('click',()=>{attemptMode=true;assistedAttempt=true;selected=null;confidence=0;started=Date.now();render();$('scenarioTitle').focus()});
 $('scenarioNext').addEventListener('click',()=>go(next||nextPending(),true));
}
function submit(id,hint){
 if(!attemptMode&&latest(current))return;
 const q=current,correct=id===q.answer&&!hint;
 const raw={questionId:'scenario:'+q.id,revision:q.revision,conceptIds:q.conceptIds,subject:'comprehensive',correct,answer:id,hint:hint||assistedAttempt,confidence,durationMs:Date.now()-started,url:path(q,true),title:'情境闯关 · '+q.title};
 let recorded=null;
 try{recorded=window.TrainingReview?.record(raw)}catch{}
 if(!recorded){memory.push({...raw,id:'temporary-'+Date.now(),time:Date.now()});notice('本次结果未能写入统一复习记录，只在本页面暂存，请检查浏览器存储可用性。')}
 attemptMode=false;assistedAttempt=false;selected=null;confidence=0;
 updateSummary();render();$('scenarioResult').focus();
}
function go(q,focus=false){
 if(!q)return;
 if(location.hash!=='#'+q.id){try{historyPush(q)}catch{location.hash=q.id}}
 open(q);if(focus)$('scenarioTitle').focus();
}
function historyPush(q){window.history.pushState(null,'','#'+q.id)}
function readHash(){
 try{return bank.byId(decodeURIComponent(location.hash.slice(1)))}catch{return null}
}
function open(q,fresh=false){
 current=q;attemptMode=fresh;assistedAttempt=false;selected=null;confidence=0;started=Date.now();updateSummary();render();
 try{window.TrainingReview?.visit(path(q),'情境闯关 · '+q.title,'comprehensive')}catch{}
}
$('projectBrief').textContent=bank.project.mission;
$('scenarioFootnote').textContent=bank.project.note+' 仅记录作答结果及知识点编号到统一复习记录；闯关成功不等同于官方考试通过，无需先把教材从头读完。';
$('scenarioResume').addEventListener('click',()=>{history();go(nextPending(),true)});
window.addEventListener('hashchange',()=>open(readHash()||nextPending()));
window.addEventListener('popstate',()=>{const q=readHash();if(q&&q!==current)open(q)});
window.addEventListener('training-change',updateSummary);
window.addEventListener('storage',e=>{if(e.key===null||e.key?.includes('training.v1.event.'))updateSummary()});
history();const first=readHash()||nextPending();if(!readHash())try{window.history.replaceState(null,'','#'+first.id)}catch{}
// Review deep links force closed-book practice: no cached feedback is displayed.
const fresh=new URLSearchParams(location.search).get('retry')==='1';
if(fresh)try{const u=new URL(location.href);u.searchParams.delete('retry');u.hash=first.id;window.history.replaceState(null,'',u.href)}catch{}
open(first,fresh);
})();
