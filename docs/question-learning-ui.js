;(()=>{
'use strict';
const M=QuestionLearning,T=TrainingReview,questions=M.bank(ExamBank,AdvancedQuestionBank),lookup=new Map(questions.map(q=>[q.id,q]));
const $=id=>document.getElementById(id),chapter=$('ql-chapter'),source=$('ql-source'),count=$('ql-count'),mode=$('ql-mode');
const storageKey='questionLearning.session.v1:'+location.pathname;
const el=(tag,text,parent,cls)=>{const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;if(parent)parent.append(x);return x};
const option=(select,value,text)=>{const x=el('option',text,select);x.value=String(value);return x};
function link(parent,text,url){const x=el('a',text,parent);x.href=url;x.target='_blank';x.rel='noopener noreferrer';return x}
let session=null,started=Date.now(),liveCandidates=[];
function showWarning(text){$('ql-warning').textContent=text;$('ql-warning').hidden=false}
function legacyAnswers(){
 try{const v=JSON.parse(studyStorage.getItem('pmExam04')||'{}');return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}catch{return {}}
}
function getCandidates(){
 const events=T.events(),prefs=T.prefs();
 return M.candidates({questions,states:T.states(events,T.day(Date.now()),prefs.intervals),legacy:legacyAnswers(),chapter:chapter.value,source:source.value,all:mode.value==='all'});
}
function active(){return !!session&&!session.done}
function save(){
 try{sessionStorage.setItem(storageKey,JSON.stringify(session))}
 catch{showWarning('本轮进度无法在刷新后恢复；已经正式提交的练习记录仍按保存结果保留。')}
}
function load(){
 try{
  const s=JSON.parse(sessionStorage.getItem(storageKey)||'null');
  if(!s||s.version!==1||!Array.isArray(s.items)||!s.items.length||s.items.length>questions.length||!Number.isInteger(s.index)||s.index<0||s.index>s.items.length||typeof s.done!=='boolean'||(!s.done&&s.index>=s.items.length)||!s.config)return null;
  if(new Set(s.items.map(i=>i.id)).size!==s.items.length)return null;
  const valid=s.items.every(i=>{
   const q=lookup.get(i.id);
   return q&&q.revision===i.revision&&Array.isArray(i.order)&&i.order.length===q.options.length&&new Set(i.order).size===q.options.length&&i.order.every(x=>q.options.some(o=>o.id===x))&&[null,...i.order].includes(i.answer)&&[null,1,2,3].includes(i.confidence)&&['pending','submitted','skipped'].includes(i.status)&&(i.status!=='submitted'||i.answer!==null&&i.confidence!==null)&&typeof i.reason==='string'&&['','ok','failed','legacy-failed'].includes(i.saved);
  });
  return valid?s:null;
 }catch{return null}
}
option(chapter,'all','全部章节 · 混合');
for(const c of [...new Set(questions.map(q=>q.chapter))].sort((a,b)=>Number(a)-Number(b)))option(chapter,c,'第 '+c+' 章 · '+M.chapterNames[c]);
$('ql-bank').textContent=questions.filter(q=>q.source==='exam').length+' 道历年回忆版转述 + '+questions.filter(q=>q.source==='advanced').length+' 道原创练习 · '+new Set(questions.map(q=>q.chapter)).size+' 个章节/专题 · 直接关联 '+new Set(questions.map(q=>q.point)).size+' / '+Object.keys(Catalog.points).length+' 个考点';
function updateConfig(){
 const busy=active();
 [chapter,source,count,mode].forEach(x=>x.disabled=busy);
 if(busy){$('ql-start').disabled=true;$('ql-plan').textContent='本轮学习进行中；结束后可调整章节、题源和题量。';return}
 try{
  liveCandidates=getCandidates();
  const n=liveCandidates.filter(x=>x.eligible).length,prior=Number(count.value);
  count.replaceChildren();
  for(const x of [...new Set([1,5,10,15,20,30,n].filter(v=>v>0&&v<=n))].sort((a,b)=>a-b))option(count,x,x+' 道'+(x===n?'（全部候选）':''));
  count.value=String([...count.options].some(o=>Number(o.value)===prior)?prior:n>=10?10:n);
  count.disabled=!n;$('ql-start').disabled=!n;
  const c=kind=>liveCandidates.filter(x=>x.kind===kind).length;
  $('ql-plan').textContent='到期 '+c('due')+' · 错漏/蒙猜 '+c('weak')+' · 新题 '+c('new')+' · 旧记录待验证 '+c('legacy')+' · 未到期 '+c('deferred')+'。本范围共 '+n+' 道候选。'+(!n?' 现在没有待学题，可切换范围或选择主动重练。':'');
 }catch(e){$('ql-start').disabled=true;showWarning('读取复习记录失败：'+e.message)}
}
function newSession(selected){
 if(!selected.length)return;
 session={version:1,index:0,done:false,config:{chapter:chapter.value,source:source.value,mode:mode.value,count:String(selected.length)},items:selected.map(({q,reason})=>({
  id:q.id,revision:q.revision,reason,order:(q.source==='advanced'?AdvancedQuestionBank.shuffled(q.options):q.options).map(o=>o.id),answer:null,confidence:null,status:'pending',saved:''
 }))};
 save();render();$('ql-panel').scrollIntoView({block:'start'});
}
$('ql-config').addEventListener('submit',e=>{
 e.preventDefault();if(active())return;
 updateConfig();
 const n=Number(count.value);
 if(!Number.isInteger(n)||n<1)return;
 newSession(M.select(liveCandidates,n));
});
[chapter,source,mode].forEach(x=>x.addEventListener('change',updateConfig));
function appendFeedback(item,q,area){
 const right=item.answer===q.answer,answer=q.options.find(o=>o.id===q.answer),correctLetter=M.letters[item.order.indexOf(q.answer)];
 const feedback=el('div',null,area,'ql-feedback '+(right&&item.confidence===3?'ql-good':'ql-learn'));feedback.id='ql-feedback';feedback.tabIndex=-1;
 feedback.setAttribute('role','status');
 el('h3',right?(item.confidence===3?'答对 · 有把握':item.confidence===1?'答对 · 但属于蒙猜，仍需巩固':'答对 · 尚不确定'):'先补上这里的知识，再挑战下一题',feedback);
 el('p','正确答案：'+correctLetter+'. '+answer.text,feedback,'ql-answer');
 el('h4','关键判断',feedback);el('p',q.explanation,feedback);
 const target=Catalog.points[q.point]||'对应教材考点';
 el('h4','这题在考什么？',feedback);
 el('p',q.point+' · '+target,feedback,'ql-point');
 const links=el('div',null,feedback,'ql-links');
 link(links,'查看本点精讲 →','逐点精讲.html#'+q.point);
 if(RecallCards.some(c=>c.point===q.point))link(links,'本点闭卷回忆 →','今日复习.html#recall-'+q.point);
 if(q.textbookPage)link(links,'教材 PDF · 第 '+q.textbookPage+' 页 ↗','#pdf-'+q.textbookPage);
 if(q.sourceURL)link(links,q.source==='exam'?'第三方回忆来源 ↗':'参考资料 ↗',q.sourceURL);
 if(q.prerequisites.length){
  const pre=el('div',null,feedback,'ql-pre');
  el('small','不理解解析？先补前置概念',pre);
  const refs=el('div',null,pre,'ql-links');
  for(const p of q.prerequisites)if(p.pointId!==q.point)link(refs,p.pointId+' '+p.label+' →','逐点精讲.html#'+p.pointId);
  if(!refs.children.length)pre.remove();
 }
 const related=M.related(questions,q);
 if(related){
  const row=el('p',null,feedback,'ql-muted');
  row.append('迁移检验 · 同一考点：');
  link(row,related.source==='exam'?'回忆题练习 →':'原创应用练习 →',related.url);
 }
 if(item.confidence===1&&right)el('p','这次选对不延长复习间隔；建议不看选项回忆关键规则，再尝试同类题。',feedback,'ql-muted');
 else if(item.confidence===2&&right)el('p','这次正确但信心不足；请用自己的话复述判断依据，等待间隔复习再验证。',feedback,'ql-muted');
 else if(!right)el('p','看完解析后先闭卷说出关键规则。错题记录会纳入后续复习；当日复练不代表已经稳定掌握。',feedback,'ql-muted');
 if(item.saved!=='ok')el('p',item.saved==='legacy-failed'?'专项历史已保存，但历年真题最新答案写入失败，旧页进度可能未更新。':'本次历史未能写入，请检查浏览器存储。',feedback,'ql-muted');
}
function render(){
 updateConfig();
 $('ql-panel').hidden=!active();$('ql-results').hidden=!session?.done;
 if(!session)return;
 if(session.done){renderSummary();return}
 const item=session.items[session.index],q=lookup.get(item.id),n=session.items.length,submitted=item.status==='submitted';
 $('ql-progress').max=n;$('ql-progress').value=session.items.filter(x=>x.status!=='pending').length;
 $('ql-position').textContent='第 '+(session.index+1)+' / '+n+' 题 · '+item.reason;
 $('ql-source-label').textContent=q.sourceLabel+' · '+q.label;
 $('ql-question').textContent=q.stem;
 $('ql-choices').replaceChildren();
 for(const [index,id] of item.order.entries()){
  const opt=q.options.find(o=>o.id===id),label=el('label',null,$('ql-choices'),'ql-option');
  const radio=el('input',null,label);radio.type='radio';radio.name='ql-answer';radio.value=id;radio.checked=item.answer===id;radio.disabled=submitted;
  el('span',M.letters[index]+'. '+opt.text,label);
  if(submitted&&id===q.answer){label.classList.add('ql-right');el('small','参考答案',label,'ql-option-tag')}
  else if(submitted&&id===item.answer){label.classList.add('ql-wrong');el('small','你的选择',label,'ql-option-tag')}
  radio.onchange=()=>{if(submitted||item.status!=='pending')return;item.answer=id;save();updateSubmit()};
 }
 $('ql-confidence').value=item.confidence??'';$('ql-confidence').disabled=submitted;
 $('ql-confidence').onchange=()=>{if(submitted||item.status!=='pending')return;item.confidence=Number($('ql-confidence').value)||null;save();updateSubmit()};
 $('ql-feedback-area').replaceChildren();
 $('ql-submit').hidden=submitted;$('ql-skip').hidden=submitted;$('ql-next').hidden=!submitted;
 $('ql-next').textContent=session.index+1===n?'完成本轮':'下一题 →';
 if(submitted)appendFeedback(item,q,$('ql-feedback-area'));
 updateSubmit();
}
function updateSubmit(){
 const item=session?.items[session.index];
 $('ql-submit').disabled=!active()||item.status!=='pending'||item.answer===null||item.confidence===null;
}
$('ql-submit').onclick=()=>{
 if(!active())return;
 const item=session.items[session.index],q=lookup.get(item.id);
 if(item.status!=='pending'||item.answer===null||item.confidence===null)return;
 // Lock before calling the append-only API. Re-render, repeated clicks or reload
 // never write another event for the already submitted item.
 item.status='submitted';item.saved='failed';$('ql-submit').disabled=true;
 try{
  const event=M.event(q,item.answer,item.confidence,Date.now()-started,T);
  if(q.source==='advanced')event.title='综合训练 · '+(Catalog.points[q.point]||q.point);
  if(T.record(event)){
   item.saved='ok';
   if(q.source==='exam'){
    try{
     const latest=legacyAnswers();latest[q.legacyKey]=M.letters.indexOf(item.answer);
     studyStorage.setItem('pmExam04',JSON.stringify(latest));
    }catch{item.saved='legacy-failed'}
   }
  }
 }catch{}
 save();render();$('ql-feedback')?.focus();
};
function advance(){
 if(!active())return;
 session.index++;
 if(session.index>=session.items.length)session.done=true;
 save();started=Date.now();render();
 if(active()){$('ql-question').focus();$('ql-panel').scrollIntoView({block:'start'})}
 else $('ql-results-title').focus();
}
$('ql-skip').onclick=()=>{
 if(!active())return;
 const item=session.items[session.index];if(item.status!=='pending')return;
 item.status='skipped';item.answer=null;item.confidence=null;advance();
};
$('ql-next').onclick=()=>{if(active()&&session.items[session.index].status==='submitted')advance()};
$('ql-end').onclick=()=>{if(!active())return;session.done=true;save();render();$('ql-results-title').focus()};
function renderSummary(){
 const items=session.items,graded=items.filter(i=>i.status==='submitted'),right=graded.filter(i=>lookup.get(i.id).answer===i.answer),solid=right.filter(i=>i.confidence===3);
 const need=items.filter(i=>i.status!=='submitted'||lookup.get(i.id).answer!==i.answer||i.confidence!==3);
 $('ql-summary').replaceChildren();
 for(const [name,num] of [['已正式作答',graded.length+' / '+items.length],['答对',right.length+' / '+graded.length],['有把握答对',solid.length],['待补学 / 未答',need.length]]){
  const box=el('div',null,$('ql-summary'));el('b',num,box);el('span',name,box);
 }
 $('ql-result-note').textContent='本轮成绩不等同长期掌握；正式提交计入专项复习记录，跳过和未答不计为错题。'+(graded.some(i=>i.saved!=='ok')?' 有部分记录保存失败，请留意上一轮反馈。':'');
 const list=$('ql-weak-points');list.replaceChildren();
 const byPoint=new Map();
 for(const item of need){const q=lookup.get(item.id);if(!byPoint.has(q.point))byPoint.set(q.point,[]);byPoint.get(q.point).push(item)}
 if(!byPoint.size)el('li','本轮没有待补学项；已答题将按既有复习间隔再次出现。',list);
 for(const [point,rows] of byPoint){
  const li=el('li',null,list);link(li,point+' '+(Catalog.points[point]||''),'逐点精讲.html#'+point);
  el('span',' · '+rows.length+' 题需复盘',li,'ql-muted');
 }
 $('ql-redo').hidden=!need.length;$('ql-redo').onclick=()=>newSession(need.map(i=>({q:lookup.get(i.id),reason:'本轮错漏/未答 · 主动补练'})));
}
for(const type of ['training-change','storage','pageshow','pm-refresh'])addEventListener(type,()=>{if(!active())updateConfig()});
session=load();
if(session){
 const n=session.items.length;option(count,n,n+' 道');count.value=String(n);
 for(const [select,key] of [[chapter,'chapter'],[source,'source'],[mode,'mode']])if([...select.options].some(o=>o.value===session.config[key]))select.value=session.config[key];
}
updateConfig();render();
})();
