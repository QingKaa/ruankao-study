/* Study diagrams assembled from reviewed teaching cards and explicit original relationship maps. */
;(function(root){
'use strict'
const maps=root.KeyDiagramData||{},specific=root.PointDiagramExtras||{}
const el=(tag,text,p,cls)=>{
 const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;p?.append(e);return e
}
const jump=(p,id,label,current)=>{
 const a=el('a',label,p,'kd-link')
 a.href='逐点精讲.html#'+id
 if(id===current){a.classList.add('kd-current');a.setAttribute('aria-current','location')}
 return a
}
const paragraph=(p,label,value,cls)=>{
 if(!value)return
 const box=el('p',null,p,cls||'kd-note');el('strong',label+'　',box);el('span',String(value),box);return box
}
function table(parent,head,rows,cls=''){
 const scroll=el('div',null,parent,'kd-table-scroll'),t=el('table',null,scroll,'kd-table '+cls),thead=el('thead',null,t),tr=el('tr',null,thead)
 head.forEach(x=>{const th=el('th',x,tr);th.scope='col'})
 const tbody=el('tbody',null,t)
 rows.forEach(r=>{
  const tr=el('tr',null,tbody)
  r.forEach((x,i)=>{const cell=el(i===0?'th':'td',String(x??''),tr);if(i===0)cell.scope='row';if(head[i])cell.dataset.label=head[i]})
 })
 return t
}
function extra(parent,d){
 if(!d)return
 const box=el('section',null,parent,'kd-extra')
 el('h3',d.title,box)
 if(d.type==='network'){
  const net=el('div',null,box,'kd-network')
  const a=el('div',null,net,'kd-net-node kd-critical');el('b','A · 3天',a);el('small','ES 0 / EF 3',a)
  const split=el('div',null,net,'kd-net-connector');el('span','↗',split);el('span','↘',split)
  const branches=el('div',null,net,'kd-net-branches')
  for(const [label,text,critical] of [['B · 4天','ES 3 / EF 7',true],['C · 2天','ES 3 / EF 5',false]]){
   const n=el('div',null,branches,'kd-net-node'+(critical?' kd-critical':''));el('b',label,n);el('small',text,n)
  }
  const merge=el('div',null,net,'kd-net-connector');el('span','↘',merge);el('span','↗',merge)
  const dnode=el('div',null,net,'kd-net-node kd-critical');el('b','D · 3天',dnode);el('small','ES 7 / EF 10',dnode)
  el('small','绿色节点 = 关键路径；单位：天。',box,'kd-caption')
  table(box,['活动','前置','工期','ES','EF','LS','LF','TF'],d.rows,'kd-numeric')
 }else if(d.type==='evm'){
  const bars=el('div',null,box,'kd-bars')
  for(const [label,value] of [['PV 计划价值 (Planned Value)',10],['EV 挣值 (Earned Value)',8],['AC 实际成本 (Actual Cost)',9],['BAC 完工预算 (Budget at Completion)',20]]){
   const row=el('div',null,bars,'kd-bar-row');el('span',label,row)
   const track=el('div',null,row,'kd-bar-track');el('div',null,track,'kd-bar-fill').style.width=(value/20*100)+'%'
   el('b',value+' 万',row)
  }
  table(box,['指标 / 预测情景','公式与结果','判断与条件'],d.rows.slice(1))
 }else if(d.type==='raci'){
  const t=table(box,['任务','项目经理','业务代表','开发','测试'],d.rows,'kd-raci')
  for(const td of t.querySelectorAll('td'))if(td.textContent.includes('A'))td.classList.add('kd-role-a');else if(td.textContent==='R')td.classList.add('kd-role-r')
 }else table(box,['情况 / 概念','方法 / 计算','结果 / 解释'],d.rows)
 paragraph(box,'判断边界',d.note,'kd-boundary')
 if(d.link){const a=el('a','换一组数据独立练习 →',box,'kd-link');a.href=d.link}
}
function renderCourse(parent,id,current){
 const d=maps[id];if(!d)return
 const sec=el('section',null,parent,'kd-course')
 el('h3',d.title,sec)
 el('p',d.kind==='flow'?'按数字理解工作联系；过程可能反复、交叠，箭头不代表不可改变的先后顺序。':d.kind==='compare'?'对照对象、判断依据和证据，避免只背名称。':'先区分知识分支及关键作用，每个节点可打开对应考点。',sec,'kd-caption')
 if(d.kind==='compare'){
  const scroll=el('div',null,sec,'kd-table-scroll'),t=el('table',null,scroll,'kd-table kd-comparison'),h=el('tr',null,el('thead',null,t))
  ;['概念 / 过程','核心判断依据','主要证据或成果'].forEach(v=>{const th=el('th',v,h);th.scope='col'})
  const body=el('tbody',null,t)
  for(const [ref,title,test,result] of d.rows){
   const tr=el('tr',null,body);if(ref===current)tr.classList.add('kd-selected')
   const th=el('th',null,tr);th.scope='row';jump(th,ref,title,current)
   el('td',test,tr).dataset.label='判断依据';el('td',result,tr).dataset.label='证据/成果'
  }
 }else{
  const grid=el('div',null,sec,'kd-grid '+(d.kind==='flow'?'kd-flow':'kd-tree'))
  if(d.kind==='tree'){const hub=el('div','知识框架 · 各分支相互关联',null,'kd-tree-hub');grid.before(hub)}
  d.rows.forEach(([ref,title,test,result],i)=>{
   const card=el('article',null,grid,'kd-node'+(ref===current?' kd-selected':''))
   const h=el('div',null,card,'kd-node-head');el('span',String(i+1).padStart(2,'0'),h,'kd-node-num');jump(h,ref,title,current)
   el('p',test,card,'kd-node-main');paragraph(card,'看什么',result,'kd-node-output')
   if(d.kind==='flow'&&i<d.rows.length-1)el('span','→',card,'kd-flow-arrow').setAttribute('aria-hidden','true')
  })
 }
 paragraph(sec,'核心关系',d.rule,'kd-boundary');paragraph(sec,'做题时',d.exam,'kd-exam')
 extra(sec,d.extra)
 return sec
}
function makeRoot(lesson,id,caption,anchor){
 if(!lesson||lesson.querySelector('.keyDiagram'))return
 const r=el('section',null,null,'keyDiagram');r.dataset.point=id
 el('h2','重点知识图解',r);el('p',caption,r,'kd-caption')
 if(anchor)anchor.before(r);else lesson.querySelector('h1')?.after(r)
 return r
}
function groupsFromPoints(points,id){
 const g=new Map(),prefix=id.split('.')[0]+'.'
 const pairs=Array.isArray(points)?points.map(x=>[x[0],x[2]]):Object.entries(points||{}).map(([k,x])=>[k,Array.isArray(x)?x[1]:x])
 for(const [k,t] of pairs){
  if(!String(k).startsWith(prefix)||!t)continue
  const code=String(k).split('.').slice(0,2).join('.')
  if(!g.has(code))g.set(code,[])
  g.get(code).push([k,String(t)])
 }
 return g
}
function fullChapter(root,id,points){
 const groups=groupsFromPoints(points,id)
 if(!groups.size)return
 const count=[...groups.values()].flat().length
 const d=el('details',null,root,'kd-coverage')
 el('summary','本章完整考点关系索引 · '+count+' 项',d)
 el('p','主图展示重点关系；下方保留这一章的全部现有考点入口，避免把主图当作完整教材目录。',d,'kd-caption')
 const grid=el('div',null,d,'kd-coverage-grid')
 for(const [code,rows] of groups){
  const section=el('div',null,grid,'kd-coverage-group')
  const first=rows[0][1].split(' · ')[0]
  el('h4',code+' '+first,section)
  rows.forEach(([k,title])=>{const a=jump(section,k,k+' '+title.split(' · ').at(-1),id);a.classList.add('kd-chapter-link')})
 }
}
function legacyPanel(node,label){
 if(!node||node.closest('.kd-legacy'))return
 const d=el('details',null,null,'kd-legacy');el('summary',label,d);node.before(d);d.append(node)
}
function intro(lesson,id,points){
 const anchor=lesson?.querySelector('.gPanel')||lesson?.querySelector('.story')
 const r=makeRoot(lesson,id,'用过程联系、判断标准、公式和边界解释本课；点击节点可继续精讲。',anchor)
 if(!r)return
 renderCourse(r,id,id);fullChapter(r,id,points)
 // Keep the existing interactive guide intact, but don't mistake the three scenarios for the knowledge map.
 if(anchor?.matches('.gPanel'))legacyPanel(anchor,'原互动案例 · 继续练习三种判断情境')
}
function point(lesson,id,ctx){
 const old=lesson?.querySelector('.gMap,.panel'),r=makeRoot(lesson,id,'本考点的核心知识、对象之间的联系与容易混淆的地方。',old)
 if(!r)return
 const title=ctx.title||id
 paragraph(r,'本点目标',ctx.desc,'kd-goal')
 const parent=id.split('.').slice(0,2).join('.')
 const stage=/(?: · )(输入|工具与技术|输出)$/.exec(title)
 const concepts=ctx.concepts||[],all=ctx.all||{}
 if(stage){
  const section=el('section',null,r,'kd-process')
  el('h3',title.split(' · ')[0]+'：输入 → 工具与技术 → 输出',section)
  if(ctx.parent?.[3])el('p',ctx.parent[3],section,'kd-caption')
  el('p','三栏是同一管理过程的依据、处理方法和结果，并非每项必须逐项同时使用。当前分点已突出。',section,'kd-caption')
  const lanes=el('div',null,section,'kd-lanes')
  ;['输入','工具与技术','输出'].forEach((label,i)=>{
   const k=parent+'.'+(i+1),items=all[k]||[],lane=el('article',null,lanes,'kd-lane'+(k===id?' kd-selected':''))
   jump(lane,k,label+' · '+items.length+'个已核对概念',id)
   const ul=el('ul',null,lane)
   const shown=k===id?items:items.slice(0,5)
   shown.forEach(c=>el('li',c[0],ul))
   if(items.length>shown.length){
    const d=el('details',null,lane);el('summary','展开其余 '+(items.length-shown.length)+' 项',d)
    let list=el('ul',null,d);items.slice(shown.length).forEach(c=>el('li',c[0],list))
   }
  })
 }else if(/^8\.[3-9]$/.test(id)&&id!=='8.3'&&id!=='8.8'){
  renderCourse(r,'8.3',id)
 }else if(/^18\./.test(id)&&id!=='18.6.1'){
  const d=maps['18.6.1'],s=el('div',null,r,'kd-domain-context');el('h3','本点所属绩效域与其他绩效域的关系',s)
  const g=el('div',null,s,'kd-grid kd-tree')
  for(const [ref,label,meaning,result] of d.rows){
   const card=el('article',null,g,'kd-node'+(ref.split('.').slice(0,2).join('.')===parent?' kd-selected':''));jump(card,ref,label,id);el('p',meaning,card,'kd-node-main');el('small',result,card)
  }
 }
 if(specific[id])extra(r,specific[id])
 else if(maps[id]?.extra)extra(r,maps[id].extra)
 else if(id==='15.6.2')extra(r,maps['15.1.1'].extra)
 else if(id==='21.1.2')extra(r,maps['21.1.1'].extra)
 if(maps[id]&&!maps[id].extra)renderCourse(r,id,id)
 if(concepts.length){
  const s=el('section',null,r,'kd-point-concepts')
  el('h3','本点核心概念对照 · '+concepts.length+' 项',s)
  el('p','使用各概念已有的教材核对讲解，不把概念清单冒充因果关系。每一项仍可在下方概念卡查完整来源、适用范围与例子。',s,'kd-caption')
  const grid=el('div',null,s,'kd-grid kd-concept-grid')
  for(const [i,c] of concepts.entries()){
   const card=el('article',null,grid,'kd-node'),h=el('div',null,card,'kd-node-head')
   el('span',String(i+1),h,'kd-node-num')
   const safeLabel=el('button',c[0],h,'kd-concept-jump');safeLabel.type='button'
   safeLabel.onclick=()=>{const entry=lesson.querySelectorAll('.concepts .entry')[i];if(entry){entry.focus({preventScroll:true});entry.scrollIntoView({block:'start'})}}
   el('p',c[3]||c[5]||'请对照本点教材原文。',card,'kd-node-main')
   if(Number.isInteger(c[2]))el('small','教材 PDF '+c[2]+' 页',card,'kd-caption')
  }
 }else if(ctx.nodes?.length){
  // Syllabus-only points may not have reviewed definition cards.
  const box=el('section',null,r);el('h3','本点大纲要求与判断线索',box)
  const grid=el('div',null,box,'kd-grid kd-tree');ctx.nodes.forEach(x=>{const n=el('div',null,grid,'kd-node');el('b',x,n)})
 }
 if(ctx.supplement?.length){
  const s=el('section',null,r,'kd-point-supplement')
  el('h3','核心方法与条件 · 补充讲解 '+ctx.supplement.length+' 项',s)
  const grid=el('div',null,s,'kd-grid')
  for(const [title,body] of ctx.supplement){
   const card=el('article',null,grid,'kd-node');el('b',title,card);el('p',body,card,'kd-node-main')
  }
 }
 if(ctx.outline?.length){
  const d=el('details',null,r,'kd-coverage')
  el('summary','教材要点结构 · '+ctx.outline.length+' 项（按原有索引）',d)
  const headline=ctx.outline.filter(x=>x[4]==='标题')
  if(headline.length){const panel=el('div',null,r,'kd-outline-overview');el('h3','本节条目结构',panel);const grid=el('div',null,panel,'kd-grid kd-tree');headline.forEach(([label,pg])=>{const n=el('div',null,grid,'kd-node');el('b',label,n);el('small','PDF '+pg,n,'kd-caption')});d.before(panel)}
  const list=el('ul',null,d,'kd-outline')
  for(const [label,p,,,kind] of ctx.outline){
   const li=el('li',label,list,kind==='标题'?'kd-outline-head':'kd-outline-sub');if(p)el('small',' · PDF '+p,li)
  }
 }
 paragraph(r,'容易出错',ctx.trap,'kd-boundary')
 if(ctx.note)paragraph(r,'记忆与应用',ctx.note,'kd-exam')
 if(maps[id]?.exam&&maps[id]?.extra)paragraph(r,'做题时',maps[id].exam,'kd-exam')
 if(old){legacyPanel(old,'原案例简图 · 辅助示意（非完整知识图）');const other=lesson.querySelector('.panel');if(other&&other!==old)legacyPanel(other,'原三节点案例 · 辅助示意')}
}
root.KeyDiagrams={intro,point}
})(window)
