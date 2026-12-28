// 独立的原创综合训练页面。采用选项 ID 判分，并保存呈现顺序、计时截止时刻。
// 计时练习整体交卷后才写入已作答的练习记录；漏答单独计数，不假设用户答错。
(function(){
'use strict';
const bank=window.AdvancedQuestionBank;
const chapters=bank.questions.reduce((m,q)=>(m[bank.chapter(q)]=(m[bank.chapter(q)]||0)+1,m),{});
const chapterNames={1:'信息化发展',2:'信息技术发展',3:'信息系统治理',4:'信息系统管理',5:'信息系统工程',6:'项目管理概论',7:'项目立项管理',8:'项目整合管理',9:'项目范围管理',10:'项目进度管理',11:'项目成本管理',12:'项目质量管理',13:'项目资源管理',14:'项目沟通管理',15:'项目风险管理',16:'项目采购管理',17:'项目干系人管理',18:'项目绩效域',19:'配置与变更管理',20:'高级项目管理',21:'项目管理科学基础',22:'组织战略',23:'组织通用管理',24:'法律法规与标准规范',25:'职业道德',26:'专业英语'};
const $=id=>document.getElementById(id);
let run=null,direct=false,interval=null;
const sessionKey='advancedSession.v1';
function el(tag,text,parent,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;if(parent)parent.append(e);return e;}
function warning(message){$('storage-warning').hidden=false;$('storage-warning').textContent=message;}
function save(){
 if(direct||!run)return;
 try{studyStorage.setItem(sessionKey,JSON.stringify(run));}catch{warning('本次进度暂存于页面，浏览器存储不可用；关闭页面后可能丢失。');}
}
function load(){
 try{
  const s=JSON.parse(studyStorage.getItem(sessionKey)||'null');
  if(!s||s.version!==1||!['practice','timed'].includes(s.mode)||!Array.isArray(s.items)||!s.items.length||s.items.length>bank.questions.length||!Number.isInteger(s.index)||s.index<0||s.index>=s.items.length||typeof s.done!=='boolean')return null;
  if(s.mode==='timed'&&(!Number.isFinite(s.deadline)||s.deadline<=0))return null;
  if(new Set(s.items.map(x=>x.id)).size!==s.items.length)return null;
  const valid=s.items.every(x=>{
   const q=bank.byId(x.id);
   return q&&q.revision===x.revision&&Array.isArray(x.order)&&x.order.length===q.options.length&&new Set(x.order).size===q.options.length&&x.order.every(id=>q.options.some(o=>o.id===id))&&(x.answer===null||x.order.includes(x.answer))&&typeof x.graded==='boolean'&&typeof x.hint==='boolean'&&typeof x.recorded==='boolean'&&[null,1,2,3].includes(x.confidence);
  });
  return valid?s:null;
 }catch{return null;}
}
const chapterLabel=c=>Number(c)<=24?'第 '+c+' 章':String(c)+' · 考纲专题';
const chapter=$('chapter'),level=$('level'),count=$('count'),mode=$('mode'),minutes=$('minutes');
function opt(sel,value,text){const o=el('option',text,sel);o.value=value;return o;}
opt(chapter,'all','全部章节 · 混合');
for(const c of Object.keys(chapters))opt(chapter,c,chapterLabel(c)+' · '+chapterNames[c]+'（'+chapters[c]+'）');
$('bank-count').textContent='共 '+bank.questions.length+' 道原创四选一 · 覆盖 '+Object.keys(chapters).length+' 个章节/专题 · 选项随机排序，按稳定选项ID判分';
function updateConfig(){
 const n=bank.questions.filter(q=>(chapter.value==='all'||String(bank.chapter(q))===chapter.value)&&(level.value==='all'||q.level===level.value)).length;
 const prior=Number(count.value);
 count.replaceChildren();
 const sizes=[...new Set([1,5,10,15,20,30,50,75,n].filter(v=>v>0&&v<=n))].sort((a,b)=>a-b);
 sizes.forEach(v=>opt(count,String(v),v===n?v+' 道（全部）':v+' 道'));
 count.value=String(sizes.includes(prior)?prior:n>=15?15:n);
 $('config').querySelector('button').disabled=n===0;
 minutes.disabled=mode.value!=='timed';
 $('config-help').textContent=n===0?'当前组合无题，请调整筛选。':'当前筛选 '+n+' 道；'+(mode.value==='timed'?'限时模式允许反复选题和修改，交卷或计时结束后统一判分。':'逐题提交后立即查看答案，可重新开始相同题目练习。');
}
[chapter,level,mode].forEach(x=>x.addEventListener('change',updateConfig));updateConfig();
function makeRun(questions,m,duration){
 return {version:1,mode:m,items:questions.map(q=>({id:q.id,revision:q.revision,order:bank.shuffled(q.options).map(o=>o.id),answer:null,graded:false,hint:false,confidence:null,recorded:false})),index:0,deadline:m==='timed'?Date.now()+duration*60000:null,done:false,start:Date.now(),finishedAt:null,reason:''};
}
function openQuestions(questions,m,duration,d=false){
 if(!questions.length)return;
 run=makeRun(questions,m,duration);
 direct=d;save();render();visit();
 $('session').scrollIntoView({block:'start',behavior:'smooth'});
}
$('config').addEventListener('submit',evt=>{
 evt.preventDefault();
 if(run&&!run.done&&run.items.some(x=>x.answer!==null)&&!window.confirm('结束当前未完成训练并开始新一轮？已提交的逐题记录不会删除，限时未交卷答案不会计入历史。'))return;
 const n=Number(count.value),m=mode.value,dur=Number(minutes.value);
 if(!Number.isInteger(n)||n<1||(m==='timed'&&(!Number.isInteger(dur)||dur<1||dur>180)))return;
 const questions=bank.balanced({chapter:chapter.value,level:level.value,count:n});
 if(location.hash)history.replaceState(null,'',location.pathname+location.search);
 $('resume-help').hidden=true;
 openQuestions(questions,m,dur);
});
function current(){return run?.items[run.index];}
function visit(){
 const q=bank.byId(current()?.id);if(!q)return;
 try{window.TrainingReview?.visit?.('综合训练.html#'+q.id,'综合训练 · '+(typeof Catalog!=='undefined'?Catalog.points[q.pointId]:q.pointId),'comprehensive');}catch{}
}
function record(item){
 if(item.recorded||item.answer===null)return;
 const q=bank.byId(item.id);
 // 记录失败不伪造成功，保留答案供本轮结果展示。
 if(typeof window.TrainingReview?.record==='function'){
  try{
   const out=window.TrainingReview.record({questionId:'advanced:'+q.id,revision:q.revision,conceptIds:[...q.conceptIds],subject:'comprehensive',correct:bank.isCorrect(q,item.answer),answer:item.answer,confidence:item.confidence??undefined,hint:item.hint,url:'综合训练.html#'+q.id,title:'综合训练 · '+(typeof Catalog!=='undefined'?(Catalog.points[q.pointId]||q.id):q.id)});
   if(!out){warning('答题结果已显示；复习记录写入失败，稍后可重新作答。');return;}
   item.recorded=true;
  }catch{warning('答题结果已显示；复习记录写入失败，稍后可重新作答。');}
 }else{warning('复习组件不可用。本轮答案仍可查看，但未纳入每日复习。');}
}
function go(i,focus=false){
 if(!run||i<0||i>=run.items.length)return;
 if(!run.done&&run.mode==='timed'&&Date.now()>=run.deadline){finish('时间到，已自动交卷');return;}
 run.index=i;save();render();visit();
 if(focus)$('question').querySelector('.adv-heading')?.focus();
}
function graded(item){return item.graded||run.done;}
function updateTimer(){
 if(!run||run.mode!=='timed'||run.done){$('timer').textContent='';$('timer').classList.remove('urgent');return;}
 const rem=Math.max(0,Math.ceil((run.deadline-Date.now())/1000));
 $('timer').textContent=String(Math.floor(rem/60)).padStart(2,'0')+':'+String(rem%60).padStart(2,'0');
 $('timer').classList.toggle('urgent',rem<=60);
 if(rem<=0)finish('时间到，已自动交卷');
}
function finish(reason){
 if(!run||run.done)return;
 run.done=true;run.finishedAt=Math.min(Date.now(),run.deadline??Infinity);run.reason=reason;
 for(const x of run.items){if(x.answer!==null){x.graded=true;record(x);}}
 save();render();
 $('results').scrollIntoView({block:'start',behavior:'smooth'});
}
function render(){
 if(!run){$('session').hidden=true;$('results').hidden=true;return;}
 $('session').hidden=false;
 const item=current(),q=bank.byId(item.id),n=run.items.length,answered=run.items.filter(x=>x.answer!==null&&(run.mode==='timed'||x.graded||run.done)).length;
 $('session-label').textContent=(direct?'指定考点练习':run.mode==='timed'?'混合限时测练':'综合逐题解析')+(run.done?' · 已结束':'');
 $('progress').max=n;$('progress').value=answered;
 $('progress-label').textContent='已答 '+answered+' / '+n+' · 第 '+(run.index+1)+' 题 · '+q.level+' · '+chapterLabel(bank.chapter(q));
 const nav=$('question-nav');nav.replaceChildren();
 run.items.forEach((x,i)=>{
  const b=el('button',String(i+1),nav);b.type='button';
  b.classList.toggle('answered',x.answer!==null);
  b.classList.toggle('current',i===run.index);b.classList.toggle('is-wrong',graded(x)&&x.answer!==null&&!bank.isCorrect(bank.byId(x.id),x.answer));
  if(i===run.index)b.setAttribute('aria-current','true');
  b.setAttribute('aria-label','第 '+(i+1)+' 题'+(x.answer!==null?'，已选答案':'，未选'));b.onclick=()=>go(i,true);
 });
 const area=$('question');area.replaceChildren();
 el('p',q.provenance.label+' · '+q.pointId,area,'adv-muted');
 const heading=el('h3',(run.index+1)+'. '+q.stem,area,'adv-heading');heading.tabIndex=-1;
 const group=el('div',null,area,'adv-options');group.setAttribute('role','radiogroup');group.setAttribute('aria-label','请选择唯一正确答案');
 const isGraded=graded(item),canSelect=!isGraded;
 for(const [i,id] of item.order.entries()){
  const option=q.options.find(o=>o.id===id),label=el('label',null,group,'adv-option');
  const inp=el('input',null,label);inp.type='radio';inp.name='answer-'+item.id;inp.value=id;inp.checked=item.answer===id;inp.disabled=!canSelect;
  el('span','ABCD'[i]+'. '+option.text,label);
  if(isGraded&&bank.isCorrect(q,id))label.classList.add('right');
  else if(isGraded&&item.answer===id)label.classList.add('wrong');
  inp.onchange=()=>{
   if(!canSelect||!run||run.done)return;
   if(run.mode==='timed'&&Date.now()>=run.deadline){finish('时间到，已自动交卷');return;}
   item.answer=id;save();
   // 不重绘 radio，以保留键盘原生导航与焦点。
   if(run.mode==='practice')$('submit-one').disabled=false;
   if(run.mode==='timed'){$('progress').value=run.items.filter(x=>x.answer!==null).length;$('progress-label').textContent='已答 '+$('progress').value+' / '+n+' · 第 '+(run.index+1)+' 题 · '+q.level+' · '+chapterLabel(bank.chapter(q));nav.children[run.index].classList.add('answered');nav.children[run.index].setAttribute('aria-label','第 '+(run.index+1)+' 题，已选答案');}
  };
 }
 if(canSelect){
  const ctl=el('div',null,area,'adv-actions');
  const lab=el('label','作答信心（选填）　',ctl);
  const certainty=el('select',null,lab);
  opt(certainty,'','未选择');opt(certainty,'1','低 · 蒙猜');opt(certainty,'2','中 · 不确定');opt(certainty,'3','高 · 有依据');
  certainty.value=item.confidence??'';certainty.onchange=()=>{if(run.done)return;item.confidence=certainty.value?Number(certainty.value):null;save();};
  if(run.mode==='practice'){
   const submit=el('button','提交答案',ctl,'primary');submit.id='submit-one';submit.type='button';submit.disabled=item.answer===null;
   submit.onclick=()=>{if(item.answer===null||item.graded||run.done)return;item.graded=true;record(item);save();render();$('feedback')?.focus();};
   const hint=el('button',item.hint?'隐藏前置知识导航':'先回顾前置知识',ctl);hint.type='button';
   const refs=el('div',null,area,'adv-detail');refs.hidden=!item.hint;
   el('p','建议先弄懂这些前置知识（打开导航会记作借助提示）',refs,'adv-muted');appendRefs(refs,q);
   hint.onclick=()=>{refs.hidden=!refs.hidden;if(!refs.hidden){item.hint=true;save();}hint.textContent=refs.hidden?'先回顾前置知识':'隐藏前置知识导航';};
  }
 }
 if(isGraded){
  const fd=el('div',null,area,'adv-detail');fd.id='feedback';fd.tabIndex=-1;fd.setAttribute('role','status');
  const right=bank.isCorrect(q,item.answer),ix=item.order.indexOf(q.answerId);
  el('b',item.answer===null?'未作答 · 正确答案 '+ 'ABCD'[ix]:right?'答对了 · 正确答案 '+'ABCD'[ix]:'本题未答对 · 正确答案 '+'ABCD'[ix],fd);
  el('p',q.explanation,fd);appendRefs(fd,q);
 }
 $('prev').disabled=run.index===0;$('next').disabled=run.index===n-1;$('finish').hidden=run.done;
 $('finish').textContent=run.mode==='timed'?'交卷并查看结果':'结束并查看结果';
 clearInterval(interval);if(run.mode==='timed'&&!run.done){interval=setInterval(updateTimer,250);}updateTimer();
 showResults();
}
function appendRefs(parent,q){
 const chips=el('div',null,parent,'adv-chips');
 const main=el('a','查阅目标考点 '+q.pointId,chips);main.href=q.provenance.reference;
 for(const pre of q.prerequisites){
  const a=el('a',pre.pointId+' · '+pre.label,chips);a.href='逐点精讲.html#'+pre.pointId;
 }
 if(q.provenance.source){const source=el('a',q.provenance.source.label,chips);source.href=q.provenance.source.url;}
 chips.querySelectorAll('a').forEach(a=>{a.target='_blank';a.rel='noopener';});
}
function showResults(){
 const panel=$('results');panel.hidden=!run?.done;if(!run?.done)return;
 panel.replaceChildren();const h=el('h2','本轮训练结果',panel);h.id='results-title';
 const gradedQuestions=run.items.filter(q=>q.answer!==null);
 const n=run.items.length,correct=gradedQuestions.filter(x=>bank.isCorrect(bank.byId(x.id),x.answer)).length;
 el('p',run.reason+' · 用时约 '+Math.max(0,Math.ceil((run.finishedAt-run.start)/60000))+' 分钟（训练用时）',panel,'adv-muted');
 const s=el('div',null,panel,'adv-summary');
 for(const [name,value] of [['正确 / 总题数',correct+' / '+n],['错答',gradedQuestions.length-correct],['未答',n-gradedQuestions.length]]){
  const box=el('div',null,s);el('b',String(value),box);el('span',name,box);
 }
 el('p','建议先复盘错答和未答；不要把本轮分数当作正式考试成绩。',panel,'adv-muted');
 const needs=run.items.map((x,i)=>({x,i})).filter(({x})=>!bank.isCorrect(bank.byId(x.id),x.answer));
 const list=el('div',null,panel,'adv-result-list');
 for(const {x,i} of needs){
  const q=bank.byId(x.id),text=(x.answer===null?'未答':'错答')+' · 第 '+(i+1)+' 题 · '+(typeof Catalog!=='undefined'?(Catalog.points[q.pointId]||q.pointId):q.pointId);
  const b=el('button',text,list);b.onclick=()=>{go(i,true);$('session').scrollIntoView({block:'start',behavior:'smooth'});};
 }
 const controls=el('div',null,panel,'adv-actions');
 if(needs.length){const redo=el('button','错答与未答重练',controls,'primary');redo.onclick=()=>openQuestions(needs.map(({x})=>bank.byId(x.id)),'practice',0,direct);}
 const repeat=el('button','同组再练（重新排序）',controls);repeat.onclick=()=>openQuestions(run.items.map(x=>bank.byId(x.id)),'practice',0,direct);
 if(direct){const back=el('a','返回混合训练',controls,'button');back.href='综合训练.html';}
}
$('prev').onclick=()=>go(run.index-1,true);$('next').onclick=()=>go(run.index+1,true);
$('finish').onclick=()=>{
 if(!run||run.done)return;
 if(run.mode==='timed'&&Date.now()>=run.deadline){finish('时间到，已自动交卷');return;}
 const unanswered=run.items.filter(x=>x.answer===null||(run.mode==='practice'&&!x.graded)).length;
 if(unanswered&&!window.confirm('还有 '+unanswered+' 道未完成。确认现在结束并查看结果？'))return;
 // 逐题模式：只选择但未提交的不算一次有效作答。
 if(run.mode==='practice')run.items.forEach(x=>{if(!x.graded)x.answer=null;});
 finish('已主动结束');
};
function restoreOrOpen(){
 let id='';try{id=decodeURIComponent(location.hash.slice(1));}catch{}const exact=bank.byId(id),saved=load();
 if(exact){
  if(saved&&!saved.done){
   const note=$('resume-help');note.hidden=false;note.replaceChildren();
   el('span','已为你打开指定题目，不覆盖原先的混合训练。',note);
   const a=el('a',' 返回上一轮混合训练 →',note);a.href='综合训练.html';
  }
  openQuestions([exact],'practice',0,true);return;
 }
 run=saved;direct=false;
 if(run){render();visit();}
}
window.addEventListener('hashchange',restoreOrOpen);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)updateTimer();});
restoreOrOpen();
})();
