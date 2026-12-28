/* Case practice UI. Drafts and self-assessment stay local (not in pm* sync keys).
 * TrainingReview receives only outcome/IDs, never free text. */
(function(){
"use strict";
const bank=window.CaseBank, $=id=>document.getElementById(id);
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tags=items=>items.map(t=>'<span class="tag">'+escape(t)+'</span>').join('');
const memory=new Map();
const blankQ=q=>({revision:q.revision,draft:'',values:q.numeric.map(()=>''),revealed:false,skipped:false,checks:q.rubric.map(()=>false),recorded:false,outcome:null});
function read(c){
 if(memory.has(c.id))return memory.get(c.id);
 let saved={};
 try{saved=JSON.parse(studyStorage.getItem('case.v1.'+c.id)||'{}')||{}}catch(e){storageWarn('无法读取本地草稿，本次仍可练习。')}
 const s={questions:{},timer:{duration:15,elapsed:0,started:null}};
 for(const q of c.questions){
   const raw=saved.questions?.[q.id], b=blankQ(q);
   if(raw&&raw.revision===q.revision){
    b.draft=typeof raw.draft==='string'?raw.draft.slice(0,10000):'';
    b.values=q.numeric.map((_,i)=>typeof raw.values?.[i]==='string'?raw.values[i].slice(0,50):'');
    b.revealed=raw.revealed===true;
    b.skipped=b.revealed&&raw.skipped===true;
    b.checks=q.rubric.map((_,i)=>b.revealed&&raw.checks?.[i]===true);
    b.recorded=b.revealed&&raw.recorded===true;
    b.outcome=b.recorded?raw.outcome===true:null;
   }
   s.questions[q.id]=b;
 }
 const timer=saved.timer||{};
 if(Number.isInteger(timer.duration)&&timer.duration>=5&&timer.duration<=90)s.timer.duration=timer.duration;
 if(Number.isFinite(timer.elapsed)&&timer.elapsed>=0)s.timer.elapsed=Math.min(timer.elapsed,s.timer.duration*60000);
 if(Number.isFinite(timer.started)&&timer.started>0&&timer.started<=Date.now())s.timer.started=timer.started;
 memory.set(c.id,s);return s;
}
function storageWarn(message){
 const banner=$('storageWarning');banner.hidden=false;banner.textContent=message;
}
function save(c){
 try{studyStorage.setItem('case.v1.'+c.id,JSON.stringify(read(c)));}
 catch(e){storageWarn('浏览器未能保存本地草稿，请不要刷新或关闭本页，必要时先复制自己的作答。')}
}
function selected(){
 let hash=location.hash.slice(1), parts;
 try{parts=decodeURIComponent(hash).split('/');}catch(e){parts=[];}
 const c=bank.cases.find(x=>x.id===parts[0])||bank.cases[0];
 const q=c.questions.find(x=>x.id===parts[1]);
 return {c,q};
}
function go(c,q){
 const hash=c.id+(q?'/'+q.id:'');
 if(location.hash.slice(1)===hash){open();return}
 location.hash=hash;
}
function progress(c){
 const qs=c.questions.map(q=>read(c).questions[q.id]);
 return {done:qs.filter(s=>s.recorded).length,pass:qs.filter(s=>s.recorded&&s.outcome).length};
}
function renderList(c){
 const group=$('caseGroup').value,topic=$('caseTopic').value;
 const visible=bank.cases.filter(x=>(group==='all'||(group==='core'?x.core:!x.core))&&(!topic||x.topics.includes(topic)));
 $('listSummary').textContent=visible.length+' 个情境'+(visible.some(x=>x===c)?'':' · 当前案例在筛选范围外');
 $('caseList').innerHTML=visible.length?visible.map(x=>{
 const i=bank.cases.indexOf(x)+1,p=progress(x);
 return '<button class="caseRow" type="button" data-case="'+escape(x.id)+'" aria-current="'+(x===c)+'">'+String(i).padStart(2,'0')+' '+escape(x.title)+'<span>'+(x.core?'重点 · ':'')+escape(x.topics.join(' / '))+' · '+p.done+'/'+x.questions.length+' 问已复盘</span></button>';
 }).join(''):'<p class="muted">没有符合条件的案例。</p>';
}
function numCorrect(value,row){
 const clean=String(value??'').trim(),n=Number(clean);
 return clean!==''&&Number.isFinite(n)&&Math.abs(n-row[1])<=row[2]+1e-12;
}
function refs(q){
 const list=q.refs.map(id=>{
  const name=(typeof Catalog!=='undefined'&&Catalog.points[id])||'考点 '+id;
  const page=bank.refPages[id];
  return '<a href="逐点精讲.html#'+escape(id)+'" title="'+escape(name)+'">'+escape(id)+' 精讲</a>'+(page?'<a href="#pdf-'+page+'" title="教材定位">教材 p'+page+'</a>':'');
 });
 return '<div class="refs"><span class="ref-title">教材依据：</span>'+list.join('')+'</div>';
}
function reference(q,s){
 const numeric=q.numeric.length?'<div class="numericResult"><h4>数值核对</h4>'+q.numeric.map((row,i)=>{
 const pass=numCorrect(s.values[i],row);
 return '<p class="'+(pass?'pass':'fail')+'">'+escape(row[0])+'：你的输入 '+escape(s.values[i]||'未填写')+'；参考 '+escape(row[1])+'（容差 ±'+escape(row[2])+'） · '+(pass?'正确':'需复习')+'</p>';
 }).join('')+'</div>':'';
 const checklist=q.rubric.map((r,i)=>'<label class="check"><input type="checkbox" data-check="'+i+'"'+(s.checks[i]?' checked':'')+(s.recorded||s.skipped?' disabled':'')+'><span>'+escape(r)+'</span></label>').join('');
 const outcome=s.recorded?'<p class="result '+(s.outcome?'pass':'fail')+'">本次：'+(s.outcome?'自评达到全部核心要点':'仍需巩固')+' · '+s.checks.filter(Boolean).length+'/'+q.rubric.length+' 要点'+(q.numeric.length?' · '+q.numeric.filter((row,i)=>numCorrect(s.values[i],row)).length+'/'+q.numeric.length+' 数值项':'')+'</p>':'';
 return '<section class="reference">'+numeric+'<h4>参考要点与自评</h4><p class="muted">'+(s.skipped?'本次未独立完成，按需巩固记录。下次可隐藏参考重新练习。':'只勾选你在查看答案前已经写出的必要要点；同义表达合理即可。')+'</p>'+checklist+'<p class="warn"><strong>常见误区：</strong>'+escape(q.wrong)+'</p>'+refs(q)+outcome+
 '<div class="actions">'+(s.recorded?'<button type="button" data-action="retry">重做本问</button>':'<button type="button" class="primary" data-action="record">记录本次复盘</button>')+'</div></section>';
}
function question(c,q,i){
 const s=read(c).questions[q.id];
 const status=s.recorded?(s.outcome?'自评通过':'需巩固'):s.revealed?'待完成自评':s.draft.trim()||s.values.some(Boolean)?'有草稿':'未作答';
 const numeric=q.numeric.length?'<div class="numberGrid">'+q.numeric.map((row,i)=>'<label>'+escape(row[0])+'<input type="number" step="any" inputmode="decimal" data-numeric="'+i+'" value="'+escape(s.values[i])+'"'+(s.revealed?' disabled':'')+' autocomplete="off"></label>').join('')+'</div>':'';
 return '<section class="card question" id="'+escape(q.id)+'" data-question="'+escape(q.id)+'"><h3><span class="status '+(s.recorded?s.outcome?'pass':'fail':'')+'">'+status+'</span>问题 '+(i+1)+'</h3><p class="parameter">'+escape(q.prompt)+'</p>'+numeric+'<label for="answer-'+escape(q.id)+'">你的作答'+(q.numeric.length?'（请解释关键步骤或结论）':'')+'</label><textarea id="answer-'+escape(q.id)+'" maxlength="10000" placeholder="逐条写出问题、依据、措施或验证证据。先独立答题，不确定也可以记录自己的想法。 " '+(s.revealed?'readonly':'')+'>'+escape(s.draft)+'</textarea>'+
 (s.revealed?reference(q,s):'<div class="actions"><button type="button" class="primary" data-action="reveal">提交作答，查看参考</button><button type="button" data-action="skip">不会，先看解析</button></div><p class="notice" data-notice role="alert"></p>')+'</section>';
}
function timerHTML(c){
 const t=read(c).timer;
 return '<div class="timer"><span class="muted">训练倒计时（自定义，不是官方考试时长）</span><label><input type="number" id="duration" min="5" max="90" step="1" style="width:70px" value="'+t.duration+'"'+(t.started!==null||t.elapsed>0?' disabled':'')+'> 分钟</label><span id="timeleft"></span><button type="button" data-timer="toggle">'+(t.started!==null?'暂停':'开始')+'</button><button type="button" data-timer="reset">重置计时</button></div><p class="muted" style="margin:0">离开页面后继续倒计时；到时只提示，不自动提交。</p>';
}
function updateCase(c){
 const i=bank.cases.indexOf(c)+1,p=progress(c);
 $('training').innerHTML='<section class="card hero"><div class="tags">'+(c.core?'<span class="tag">首批重点</span>':'<span class="tag">拓展练习</span>')+tags(c.topics)+'</div><h2>案例 '+String(i).padStart(2,'0')+' · '+escape(c.title)+'</h2><div class="muted">本情境 '+c.questions.length+' 问 · 已复盘 '+p.done+' 问 · 全要点自评通过 '+p.pass+' 问</div><p class="material">'+escape(c.material)+'</p><div class="qnav">'+c.questions.map((q,i)=>'<a href="#'+c.id+'/'+q.id+'">问题 '+(i+1)+'</a>').join('')+'</div>'+timerHTML(c)+'</section>'+c.questions.map((q,i)=>question(c,q,i)).join('');
 renderList(c);updateTimer(c);
}
function elapsed(t){return Math.max(0,t.elapsed+(t.started===null?0:Math.max(0,Date.now()-t.started)))}
function updateTimer(c){
 if(!$('timeleft'))return;
 const t=read(c).timer, left=Math.max(0,Math.ceil((t.duration*60000-elapsed(t))/1000));
 $('timeleft').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
 if(left===0&&t.started!==null){t.elapsed=t.duration*60000;t.started=null;save(c); const b=document.querySelector('[data-timer="toggle"]');if(b){b.textContent='已到时';b.disabled=true}}
 if(left===0){const b=document.querySelector('[data-timer="toggle"]');if(b){b.textContent='已到时';b.disabled=true}}
}
function handleTimer(c,action){
 const t=read(c).timer;
 if(action==='toggle'){
  if(t.started!==null){t.elapsed=elapsed(t);t.started=null}
  else if(t.elapsed<t.duration*60000){t.started=Date.now()}
 } else if(action==='reset'){t.started=null;t.elapsed=0}
 save(c);updateCase(c);
}
function safeVisit(c,q){
 try{window.TrainingReview?.visit('案例分析.html#'+c.id+(q?'/'+q.id:''),c.title+(q?' · '+q.id.replace('q','问题 '):''),'case')}
 catch(e){/* Keep standalone practice functional even if review unavailable. */}
}
function open(){
 const {c,q}=selected();
 updateCase(c);safeVisit(c,q);
 if(q)requestAnimationFrame(()=>$ (q.id)?.scrollIntoView({block:'start'}));
}
$('caseTopic').innerHTML += [...new Set(bank.cases.flatMap(x=>x.topics))].map(t=>'<option value="'+escape(t)+'">'+escape(t)+'</option>').join('');
$('total').textContent=bank.cases.length+' 份原创案例 · '+bank.cases.reduce((n,c)=>n+c.questions.length,0)+' 道子问 · 8 项首批重点';
for(const id of ['caseGroup','caseTopic'])$(id).addEventListener('change',()=>renderList(selected().c));
$('caseList').addEventListener('click',e=>{const b=e.target.closest('[data-case]');if(b){const next=bank.cases.find(c=>c.id===b.dataset.case);if(next)go(next)}});
$('training').addEventListener('input',e=>{
 const {c}=selected(), state=read(c),section=e.target.closest('[data-question]');
 if(e.target.id==='duration'&&Number.isInteger(Number(e.target.value))&&Number(e.target.value)>=5&&Number(e.target.value)<=90){state.timer.duration=Number(e.target.value);save(c);updateTimer(c);return}
 if(!section)return;
 const s=state.questions[section.dataset.question];
 if(!s.revealed){
  if(e.target.tagName==='TEXTAREA')s.draft=e.target.value.slice(0,10000);
  else if(e.target.hasAttribute('data-numeric'))s.values[Number(e.target.dataset.numeric)]=e.target.value.slice(0,50);
 }else if(!s.recorded&&!s.skipped&&e.target.hasAttribute('data-check'))s.checks[Number(e.target.dataset.check)]=e.target.checked;
 save(c);
});
$('training').addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 const {c}=selected(), t=read(c);
 if(button.dataset.timer){
  if(button.dataset.timer==='toggle'&&t.timer.started===null&&(!Number.isInteger(Number($('duration').value))||Number($('duration').value)<5||Number($('duration').value)>90)){$('duration').reportValidity();return}
  handleTimer(c,button.dataset.timer);return;
 }
 const section=button.closest('[data-question]'),action=button.dataset.action;if(!section||!action)return;
 const q=c.questions.find(x=>x.id===section.dataset.question),s=t.questions[q.id];
 if(action==='reveal'||action==='skip'){
  if(s.revealed)return;
  if(action==='reveal'&&(!s.draft.trim()||q.numeric.some((_,i)=>!s.values[i].trim()||!Number.isFinite(Number(s.values[i]))))){
   section.querySelector('[data-notice]').textContent='请先写出自己的作答'+(q.numeric.length?'并填完每个数值栏':'')+'；若暂时不会，请选择“不会，先看解析”。';return;
  }
  s.revealed=true;s.skipped=action==='skip';save(c);updateCase(c);
 }else if(action==='record'&&!s.recorded&&s.revealed){
  s.outcome=!s.skipped&&s.checks.every(Boolean)&&q.numeric.every((row,i)=>numCorrect(s.values[i],row));s.recorded=true;
  const title=c.title+' · '+q.id.replace('q','问题 ');
  try{const result=window.TrainingReview?.record({questionId:'case:'+c.id+':'+q.id, revision:q.revision, conceptIds:q.conceptIds, subject:'case', correct:s.outcome, hint:s.skipped, url:'案例分析.html#'+c.id+'/'+q.id,title});if(window.TrainingReview&&!result)storageWarn('本地自评已保存，但统一复习记录未写入。');}
  catch(e){storageWarn('已记录本次本地自评，但未能写入统一复习记录。')}
  save(c);updateCase(c);
 }else if(action==='retry'&&s.recorded){
  if(!window.confirm('隐藏参考答案并清空本问当前草稿，以便再次独立练习？历史复习记录不受影响。'))return;
  t.questions[q.id]=blankQ(q);save(c);updateCase(c);
 }
 requestAnimationFrame(()=>$(q.id)?.scrollIntoView({block:'start'}));
});
window.addEventListener('hashchange',open);
window.setInterval(()=>updateTimer(selected().c),1000);
if(!location.hash){try{history.replaceState(null,'','#'+bank.cases[0].id)}catch(e){}}
open();
})();
