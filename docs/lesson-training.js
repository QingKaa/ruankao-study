/* Small in-lesson wayfinding; does not remove teaching or source material. */
;(function(){
const create=(tag,text,parent,cls)=>{const e=document.createElement(tag);e.textContent=text??'';if(cls)e.className=cls;parent?.append(e);return e}
const calcByPoint={'10.5.2':'mixed-dependencies','10.6.2':'three-point-time','10.7.2':'cpm','11.1.2':'evm','11.4.2':'three-point-cost','11.6.2':'evm','15.6.2':'emv','21.1.1':'interest','21.1.2':'npv','21.2.1':'linear','21.2.2':'transport','21.2.3':'assignment','21.2.4':'allocation','21.2.5':'shortest','21.2.6':'game','21.2.7':'regret'}
const advancedByPoint={'11.1.2':'cost-value-boundary','11.6.2':'cost-index','13.3.2':'resource-raci','9.7.2':'scope-confirm-vs-quality','10.7.2':'schedule-path-impact'}
const caseByChapter={'8':'scope-change','9':'requirements','10':'critical-path','11':'evm-delivery','12':'quality-delivery','13':'team-raci','14':'issue-escalation','15':'risk-response','16':'procurement','17':'stakeholder','18':'agile-release','19':'config-release','20':'portfolio'}
// One canonical location for each kind of information. Keep audited source data and
// unique diagrams/cases; only remove duplicate rendered views after checking coverage.
function pointLayout(lesson,nav,application,related,sources,extras){
 const q=(selector,parent=lesson)=>parent?.querySelector(selector)
 const qa=(selector,parent=lesson)=>[...(parent?.querySelectorAll(selector)||[])]
 const norm=x=>String(x||'').replace(/\s+/g,'').trim()
 const same=(a,b)=>norm(a)===norm(b)
 const move=(parent,...nodes)=>nodes.filter(Boolean).forEach(n=>parent.append(n))
 const concepts=q('.concepts'),wrap=q('.supp-wrap'),map=q('.keyDiagram')
 if(!concepts||!map||!sources||!application)return
 lesson.classList.add('point-detail')
 const entries=qa('.entry',concepts),goal=q(':scope>.kd-goal',map)
 if(goal){
  const summary=q('span',goal)
  const duplicate=qa(':scope>p',concepts).find(p=>same(p.textContent,summary?.textContent))
  duplicate?.remove()
  goal.className='point-goal';q('strong',goal).textContent='本点学习目标'
  nav.after(goal)
 }
 // The diagrams must depict relationships/actual application, not repeat the
 // full plain-language concept cards, supplement cards or complete source index.
 const conceptCopy=q(':scope>.kd-point-concepts',map)
 if(conceptCopy){
  const copies=qa('.kd-node',conceptCopy)
  if(copies.length===entries.length&&copies.every((n,i)=>{
   const text=q('.kd-node-main',n)?.textContent
   return !text||qa('dd',entries[i]).some(v=>same(v.textContent,text))
  }))conceptCopy.remove()
 }
 const supplement=q('.supp-content',wrap),suppCopy=q(':scope>.kd-point-supplement',map)
 if(supplement&&suppCopy){
  const cards=qa('.supp-card',supplement),copies=qa('.kd-node',suppCopy)
  if(copies.length===cards.length&&copies.every((n,i)=>same(q('b',n)?.textContent,q('h3',cards[i])?.textContent)&&same(q('p',n)?.textContent,q('p',cards[i])?.textContent)))suppCopy.remove()
 }
 const outline=q('.supp-outline'),outlineCopy=qa(':scope>.kd-coverage',map).find(n=>q('summary',n)?.textContent.startsWith('教材要点结构'))
 if(outline&&outlineCopy){
  const items=qa('.supp-topic',outline),copies=qa('.kd-outline li',outlineCopy)
  if(items.length===copies.length&&copies.every((n,i)=>same(n.childNodes[0]?.textContent,q('summary span',items[i])?.textContent))){
   outlineCopy.remove();q(':scope>.kd-outline-overview',map)?.remove()
  }
 }
 const parent=q('.supp-parent p',wrap),process=q('.kd-process',map)
 if(parent&&process)qa(':scope>p',process).filter(n=>same(n.textContent,parent.textContent)).forEach(n=>n.remove())
 const warning=qa(':scope>.warn').find(n=>q('b',n)?.textContent.includes('容易出错'))
 if(warning)for(const n of qa(':scope>.kd-boundary,:scope>.kd-exam',map)){
  const label=q('strong',n)?.textContent.trim(),value=q('span',n)?.textContent
  if(['容易出错','记忆与应用'].includes(label)&&value&&norm(warning.textContent).includes(norm(value)))n.remove()
 }
 // Put teaching explanations first; a repeated, identical scope shared by
 // several concept cards belongs once in a common note, not in every card.
 const scopeGroups=new Map()
 entries.forEach((entry,i)=>{
  const dl=q('dl',entry)
  const why=qa(':scope>div',dl).find(n=>q('dt',n)?.textContent==='通俗理解')
  if(why)dl.prepend(why)
  if(dl){const first=q('.lessonQuote',entry);if(first)first.before(dl)}
  const scope=qa(':scope>div',dl).find(n=>q('dt',n)?.textContent==='适用范围'),value=norm(q('dd',scope)?.textContent)
  if(value){if(!scopeGroups.has(value))scopeGroups.set(value,[]);scopeGroups.get(value).push({scope,i})}
 })
 for(const [value,group] of scopeGroups){
  if(group.length<2)continue
  const note=create('div','',null,'point-shared-scope')
  create('b','共同适用范围 · 概念 '+group.map(x=>x.i+1).join('、'),note)
  create('p',q('dd',group[0].scope).textContent,note)
  entries[0].before(note);group.forEach(x=>x.scope.remove())
 }
 // Full source quotes are available but are not another default reading path.
 const directory=q('.concept-directory',concepts),controls=q('.lessonQuoteControls',concepts)
 if(directory&&controls)directory.after(controls)
 const glossary=q('.supp-glossary',wrap)||q('section.supp-primer .supp-terms',wrap)?.closest('section')
 // For matching terminology, leave the English expansion visible in the
 // reference table; repeated prose and additional nuances are secondary.
 for(const row of qa('.supp-terms>div',wrap)){
  const dt=q('dt',row),abbr=q('strong',dt)?.textContent.trim(),en=q('small',dt)?.textContent.trim()
  const entry=abbr&&en&&entries.find(n=>q('.termhead b',n)?.textContent.split(/[^A-Za-z]+/).includes(abbr)&&norm(q('dl',n)?.textContent).includes(norm(en)))
  const dd=q('dd',row)
  if(entry&&dd){
   const fold=create('details','',null,'point-term-extra')
   create('summary','补充定义与公式',fold)
   while(dd.firstChild)fold.append(dd.firstChild)
   dd.append(fold)
   row.classList.add('point-term-reference')
  }
 }
 const abbreviations=q('.abbreviations',concepts)
 if(glossary&&abbreviations){
  const detail=create('details','',null,'point-abbreviations')
  create('summary','教材缩写补充与原页码（按需对照）',detail);abbreviations.before(detail);detail.append(abbreviations)
 }
 const oldJump=qa(':scope>button').find(n=>/^(?:精讲练习|历史精讲自编练习|模块历年真题).+↓$/.test(n.textContent.trim()))
 oldJump?.remove()
 // Never interpret unrelated example fragments as a process. If no reviewed
 // relationship diagram exists, show the exact concept-specific teaching
 // examples once, with links to their already-reviewed conceptual explanation.
 const cases=qa(':scope>.pointScenario')
 const hasDiagram=qa(':scope>section,:scope>.kd-domain-context',map).length>0
 if(!hasDiagram){
  q(':scope>h2',map).textContent='本点情境应用'
  const caption=q(':scope>.kd-caption',map)
  if(caption)caption.textContent='以下为本节概念对应的模拟教学情境，不是流程或因果关系图；点击概念可返回理解依据。'
  const section=create('section','',map,'point-case-comparison')
  const prepared=entries.map((entry,index)=>{
   const field=qa('dl>div',entry).find(row=>q('dt',row)?.textContent==='教学案例')
   const name=q('.termhead b',entry)?.lastChild?.textContent.trim()
   const example=q('dd',field)?.textContent.trim()
   const why=qa('dl>div',entry).find(row=>q('dt',row)?.textContent==='通俗理解')
   const explanation=q('dd',why)?.textContent.trim()||''
   // Reuse the reviewed explanation, omitting only a separately introduced example.
   const cue=explanation.split(/例[：:]/)[0].trim()||explanation
   return {entry,index,field,name,example,cue}
  }).filter(x=>x.name&&x.example)
  if(!prepared.length)create('p','本点暂未整理独立情境示例，请对照核心概念与教材依据。',section)
  else{
   const head=create('div','',section,'point-case-head')
   create('span','对应概念',head);create('span','具体情境',head);create('span','理解要点',head)
   const primary=create('div','',section,'point-case-list')
   let more,remaining
   if(prepared.length>6){
    more=create('details','',section,'point-case-more')
    create('summary','展开其余 '+(prepared.length-6)+' 条情境',more)
    remaining=create('div','',more,'point-case-list')
   }
   prepared.forEach(({entry,index,field,name,example,cue},i)=>{
    const row=create('div','',i<6?primary:remaining,'point-case-row')
    row.dataset.index=String(index);row.tabIndex=-1
    const concept=create('button',name,row,'point-case-concept');concept.type='button'
    concept.title='返回本概念的解释与判断依据'
    concept.onclick=()=>{entry.scrollIntoView({block:'start'});entry.focus({preventScroll:true})}
    const text=create('p',example,row,'point-case-example');text.dataset.index=String(index)
    create('p',cue&&cue!==example?cue:'点击概念查看理解依据',row,'point-case-cue')
    const dd=q('dd',field);dd.replaceChildren()
    const link=create('button','查看对应情境 ↓',dd,'point-case-link');link.type='button'
    link.onclick=()=>{if(i>=6&&more)more.open=true;row.scrollIntoView({block:'center'});row.focus({preventScroll:true})}
   })
   q('.lessonQuoteControls small',concepts)?.replaceChildren(document.createTextNode('核心解释和适用范围始终显示；教学案例集中在本点情境应用，教材引文可单独或批量展开。'))
  }
  const diagramButton=qa('button',nav).find(n=>n.textContent==='图解')
  if(diagramButton)diagramButton.textContent='应用'
 }
 // The previous mount left the actual source index after the source heading.
 // Capture that complete region before moving it into one evidence section.
 const sourceNodes=[];let cur=sources.nextElementSibling
 const footer=lesson.lastElementChild
 while(cur&&cur!==footer){sourceNodes.push(cur);cur=cur.nextElementSibling}
 const stage=(num,title,id)=>{
  const section=create('section','',null,'point-stage')
  section.id='point-'+id
  const heading=create('header','',section,'point-stage-head')
  create('span',num,heading,'point-stage-num');create('h2',title,heading)
  return section
 }
 const core=stage('01','先学 · 核心概念','core')
 const structure=stage('02','理解 · 关系与方法','structure')
 const train=stage('03','回忆 · 应用与真题','practice')
 const evidence=stage('04','核对 · 教材依据','evidence')
 // All sections inserted in reading order, before the original previous/next controls.
 footer.before(core,structure,train,evidence)
 move(core,q('.supp-parent',wrap),concepts,wrap)
 // Concept supplements are canonical here, not copied into the diagram.
 move(structure,map,supplement,...cases,warning)
 move(train,extras,application,related)
 move(evidence,sources,...sourceNodes)
 for(const part of [core,structure,train,evidence]){
  part.setAttribute('aria-labelledby',part.id+'-heading')
  q('.point-stage-head h2',part).id=part.id+'-heading'
 }
 // Existing duplicated practice back-link is now represented by the sticky navigation.
}
function mount(lesson,k,kind){
 if(!lesson)return
 lesson.querySelector('.lessonSteps')?.remove()
 const h=lesson.querySelector('h1');if(!h)return
 const nav=create('div','',null,'lessonSteps')
 nav.setAttribute('role','navigation');nav.setAttribute('aria-label','本课快捷导航')
 const go=(label,el)=>{
  if(!el)return
  const b=create('button',label,nav);b.type='button';b.onclick=()=>{el.scrollIntoView({behavior:kind==='point'||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});el.tabIndex=-1;el.focus({preventScroll:true})}
 }
 const definitions=lesson.querySelector('.supp-glossary,.supp-primer,.gTerms,.concepts,.supp-intro')||h
 const diagram=lesson.querySelector('.keyDiagram')||lesson.querySelector('.panel,.story,.gMap')
 const application=lesson.querySelector('.practiceBox')
 const related=lesson.querySelector('.practice,.controls')
 const sources=[...lesson.querySelectorAll('h2')].find(x=>/^(教材依据|大纲与教材对照|回到教材)$/.test(x.textContent))
 if(kind==='point'){
  // Keep scope, explanation, worked teaching examples and prerequisites visible.
  // Long textbook quotations are still in the same card, but expand on demand.
  const concepts=lesson.querySelector('.concepts')
  if(concepts){
   const expandable=[]
   // Include every actual quote, not just the long ones. Short definitions
   // remain open by default, so required concepts are still visible.
   for(const original of concepts.querySelectorAll('.entry > .original,.entry > .textcase')){
    if(original.textContent.trim().startsWith('校注'))continue
    const d=create('details','',null,'lessonQuote')
    const prev=original.previousElementSibling,maybeLabel=prev?.matches('a')?prev.previousElementSibling:prev
    const kind=maybeLabel?.matches('strong')?maybeLabel.textContent.trim():''
    const type=original.matches('.textcase')?'教材举例':kind||'教材原文'
    const summary=create('summary','',d)
    d.open=false
    const updateSummary=()=>summary.textContent=(d.open?'收起':'展开')+type
    updateSummary();d.addEventListener('toggle',updateSummary)
    original.before(d)
    if(kind&&original.matches('.original')){maybeLabel.remove();if(prev?.matches('a'))d.append(prev)}
    d.append(original);expandable.push(d)
   }
   if(expandable.length){
    const controls=create('div','',null,'lessonQuoteControls')
    create('small','核心解释、适用范围和教学案例始终显示；教材引文可单独或批量展开。',controls)
    const open=create('button','展开全部教材引文',controls);open.type='button'
    const close=create('button','收起全部教材引文',controls);close.type='button'
    const locate=create('button','定位首条引文 ↓',controls);locate.type='button'
    const status=create('span','',controls,'lessonQuoteStatus');status.setAttribute('role','status');status.setAttribute('aria-live','polite')
    const refresh=()=>{
     const count=expandable.filter(d=>d.open).length
     status.textContent='已展开 '+count+' / '+expandable.length+' 条'
     open.disabled=count===expandable.length
     close.disabled=count===0
    }
    const setAll=value=>{expandable.forEach(d=>d.open=value);refresh()}
    open.onclick=()=>setAll(true)
    close.onclick=()=>setAll(false)
    locate.onclick=()=>{const first=expandable[0],summary=first.querySelector('summary');first.scrollIntoView({block:'start'});summary.focus({preventScroll:true})}
    expandable.forEach(d=>d.addEventListener('toggle',refresh))
    refresh();concepts.querySelector('h2')?.after(controls)
   }
  }
 }
 if(kind==='point'&&application&&sources){
  // Place exercises right after core concepts/diagrams, before long reference material.
  sources.before(application)
  const outline=lesson.querySelector('.supp-outline')
  if(outline)sources.after(outline)
  const items=lesson.querySelector('.supp-wrap .supp-summary')
  if(items&&outline)outline.before(items)
 }
 h.after(nav)
 go('基础',kind==='point'?(lesson.querySelector('.concepts')||lesson.querySelector('.supp-wrap')||definitions):definitions);go('图解',diagram);go('真题',application);go('教材',sources);go(kind==='point'?'考法':'关联',related)
 const extras=create('div','',null,'lessonTrainingLinks')
 const link=(title,href)=>{const a=create('a',title,extras);a.href=href}
 const chapter=k.split('.')[0],calc=calcByPoint[k]||({'10':'cpm','11':'evm','15':'emv','21':'npv'}[chapter])
 if(calc)link('计算专项 · 本点应用 →','计算专项.html#'+calc+'/1')
 link('综合应用 →','综合训练.html'+(advancedByPoint[k]?'#'+advancedByPoint[k]:''))
 if(caseByChapter[chapter])link('关联案例 →','案例分析.html#'+caseByChapter[chapter]+'/q1')
 link('知识关系 →','知识关系.html');link(kind==='point'?'主动回忆 · 今日复习 →':'今日复习 →','今日复习.html'+(kind==='point'?'#recall-'+k:''))
 if(application)application.before(extras);else nav.after(extras)
 if(kind==='point')pointLayout(lesson,nav,application,related,sources,extras)
}
window.LessonTraining={mount}
})()
