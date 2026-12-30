/* 以题带学：复用原有题号、答案 ID、考点和复习记录；没有复制题库。 */
(function(root){
'use strict';
const letters='ABCD';
const chapterNames={1:'信息化发展',2:'信息技术发展',3:'信息系统治理',4:'信息系统管理',5:'信息系统工程',6:'项目管理概论',7:'项目立项管理',8:'项目整合管理',9:'项目范围管理',10:'项目进度管理',11:'项目成本管理',12:'项目质量管理',13:'项目资源管理',14:'项目沟通管理',15:'项目风险管理',16:'项目采购管理',17:'项目干系人管理',18:'项目绩效域',19:'配置与变更管理',20:'高级项目管理',21:'项目管理科学基础',22:'组织战略',23:'组织通用管理',24:'法律法规与标准规范',25:'职业道德',26:'专业英语'};
const compare=(a,b)=>a.localeCompare(b,'zh-CN',{numeric:true});
const chapterOf=point=>point.split('.')[0];
const examKey=row=>row.slice(0,3).join('-');
const examBatch=row=>row[1]?row[0]+' 年第 '+row[1]+' 批':'2023 年上半年';
function bank(exams,advanced){
 const history=exams.map(row=>({
  id:'exam:'+examKey(row),legacyKey:examKey(row),revision:1,source:'exam',sourceLabel:'历年考生回忆版转述 · 非官方',label:examBatch(row)+' 第 '+row[2]+' 题',
  point:row[3],chapter:chapterOf(row[3]),stem:row[4],options:row[5].map((text,i)=>({id:letters[i],text})),answer:letters[row[6]],explanation:row[7],textbookPage:row[8],sourceURL:row[10],
  url:'历年真题练习.html?retry=1&item='+examKey(row)+'#'+row[3],prerequisites:[],conceptIds:null
 }));
 const original=advanced.questions.map(q=>({
  id:'advanced:'+q.id,revision:q.revision,source:'advanced',sourceLabel:'原创练习 · 非历年真题',label:q.level==='L2'?'概念辨析':'情境应用',
  point:q.pointId,chapter:chapterOf(q.pointId),stem:q.stem,options:q.options,answer:q.answerId,explanation:q.explanation,
  url:'综合训练.html#'+q.id,conceptIds:q.conceptIds,prerequisites:q.prerequisites,sourceURL:q.provenance.source?.url
 }));
 return [...history,...original];
}
function candidates({questions,states,legacy={},chapter='all',source='all',all=false}){
 const lookup=new Map(states.map(s=>[s.id,s]));
 return questions.filter(q=>(chapter==='all'||q.chapter===String(chapter))&&(source==='all'||q.source===source)).map(q=>{
  const s=lookup.get(q.id+'@'+q.revision);
  if(s){
   const weak=!s.last.correct||s.last.hint||s.last.confidence===1||s.streak===0;
   if(s.isDue)return {q,rank:0,kind:'due',reason:weak?'到期 · 错漏待巩固':'到期 · 间隔复习',due:s.due};
   if(weak)return {q,rank:1,kind:'weak',reason:'错漏或蒙猜 · 优先补学',due:s.due};
   return {q,rank:4,kind:'deferred',reason:s.status+' · 尚未到期',due:s.due};
  }
  if(q.source==='exam'&&Object.hasOwn(legacy,q.legacyKey)&&Number.isInteger(legacy[q.legacyKey])&&legacy[q.legacyKey]>=0&&legacy[q.legacyKey]<4){
   const correct=letters[legacy[q.legacyKey]]===q.answer;
   // 旧答案无作答日期与信心，答对也不能直接等同稳定掌握。
   return {q,rank:correct?3:1,kind:correct?'legacy':'weak',reason:correct?'旧记录答对 · 尚未验证信心':'历史错题 · 优先补学',due:0};
  }
  return {q,rank:2,kind:'new',reason:'尚未练习 · 诊断新知',due:0};
 }).map(x=>({...x,eligible:all||x.kind!=='deferred'}));
}
function select(items,count){
 // 保证到期 > 弱项 > 新知 > 旧答对未验证 > 未到期；同档混合章节和题源。
 const groups=[0,1,2,3,4].map(rank=>items.filter(x=>x.eligible&&x.rank===rank)
  .sort((a,b)=>a.due-b.due||Number(a.q.chapter)-Number(b.q.chapter)||compare(a.q.id,b.q.id)));
 const picked=[],chapterUsage=new Map();
 for(const group of groups){
  while(group.length&&picked.length<count){
   const previous=picked.at(-1)?.q;
   const first=group[0];
   // 到期组保留最早到期优先，只有等优先日才交错。
   const samePriority=x=>first.rank!==0||x.due===first.due;
   const usage=x=>chapterUsage.get(x.q.chapter)||0;
   const minimum=Math.min(...group.filter(samePriority).map(usage));
   const balanced=x=>samePriority(x)&&usage(x)===minimum;
   let index=previous?group.findIndex(x=>balanced(x)&&x.q.chapter!==previous.chapter&&x.q.source!==previous.source):-1;
   if(index<0&&previous)index=group.findIndex(x=>balanced(x)&&x.q.chapter!==previous.chapter);
   if(index<0&&previous)index=group.findIndex(x=>balanced(x)&&x.q.source!==previous.source);
   if(index<0)index=group.findIndex(balanced);
   const selected=group.splice(Math.max(0,index),1)[0];
   picked.push(selected);chapterUsage.set(selected.q.chapter,usage(selected)+1);
  }
 }
 return picked;
}
function related(questions,q){
 const exact=questions.filter(x=>x.id!==q.id&&x.point===q.point);
 return exact.sort((a,b)=>Number(a.source===q.source)-Number(b.source===q.source)||compare(a.id,b.id))[0]||null;
}
function event(q,answer,confidence,durationMs,review){
 if(!q.options.some(o=>o.id===answer)||![1,2,3].includes(confidence))throw Error('请选择答案和作答信心');
 return {questionId:q.id,revision:q.revision,conceptIds:q.conceptIds||review.conceptsForPoint(q.point,q.stem,q.options.find(o=>o.id===q.answer).text),
  subject:'comprehensive',correct:answer===q.answer,answer,confidence,hint:false,durationMs,
  reason:answer===q.answer&&confidence===1?'猜中':undefined,url:q.url,title:q.source==='exam'?q.label:'综合训练 · '+q.point};
}
const api={chapterNames,letters,bank,candidates,select,related,event};
root.QuestionLearning=api;
if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
