/* Small in-lesson wayfinding; does not remove teaching or source material. */
;(function(){
const create=(tag,text,parent,cls)=>{const e=document.createElement(tag);e.textContent=text??'';if(cls)e.className=cls;parent?.append(e);return e}
const calcByPoint={'10.5.2':'mixed-dependencies','10.6.2':'three-point-time','10.7.2':'cpm','11.1.2':'evm','11.4.2':'three-point-cost','11.6.2':'evm','15.6.2':'emv','21.1.1':'interest','21.1.2':'npv','21.2.1':'linear','21.2.2':'transport','21.2.3':'assignment','21.2.4':'allocation','21.2.5':'shortest','21.2.6':'game','21.2.7':'regret'}
const advancedByPoint={'11.1.2':'cost-value-boundary','11.6.2':'cost-index','13.3.2':'resource-raci','9.7.2':'scope-confirm-vs-quality','10.7.2':'schedule-path-impact'}
const caseByChapter={'8':'scope-change','9':'requirements','10':'critical-path','11':'evm-delivery','12':'quality-delivery','13':'team-raci','14':'issue-escalation','15':'risk-response','16':'procurement','17':'stakeholder','18':'agile-release','19':'config-release','20':'portfolio'}
function mount(lesson,k,kind){
 if(!lesson)return
 lesson.querySelector('.lessonSteps')?.remove()
 const h=lesson.querySelector('h1');if(!h)return
 const nav=create('div','',null,'lessonSteps')
 nav.setAttribute('role','navigation');nav.setAttribute('aria-label','本课快捷导航')
 const go=(label,el)=>{
  if(!el)return
  const b=create('button',label,nav);b.type='button';b.onclick=()=>{el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});el.tabIndex=-1;el.focus({preventScroll:true})}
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
    const type=original.matches('.textcase')?'教材举例':'教材原文'
    const summary=create('summary','',d)
    d.open=original.textContent.trim().length<60
    const updateSummary=()=>summary.textContent=(d.open?'收起':'展开')+type
    updateSummary();d.addEventListener('toggle',updateSummary)
    original.before(d);d.append(original);expandable.push(d)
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
 go('基础',definitions);go('图解',diagram);go('应用',application);go('教材',sources);go('关联',related)
 const extras=create('div','',null,'lessonTrainingLinks')
 const link=(title,href)=>{const a=create('a',title,extras);a.href=href}
 const chapter=k.split('.')[0],calc=calcByPoint[k]||({'10':'cpm','11':'evm','15':'emv','21':'npv'}[chapter])
 if(calc)link('计算专项 · 本点应用 →','计算专项.html#'+calc+'/1')
 link('综合应用 →','综合训练.html'+(advancedByPoint[k]?'#'+advancedByPoint[k]:''))
 if(caseByChapter[chapter])link('关联案例 →','案例分析.html#'+caseByChapter[chapter]+'/q1')
 link('知识关系 →','知识关系.html');link('今日复习 →','今日复习.html')
 if(application)application.before(extras);else nav.after(extras)
}
window.LessonTraining={mount}
})()
