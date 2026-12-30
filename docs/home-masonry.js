/* Grid row spans derive from actual card heights; resize and dynamic record changes
   reflow the waterfall without altering the DOM/tab order or learning state. */
;(()=>{
 const grid=document.getElementById('homeMasonry')
 if(!grid)return
 const cards=[...grid.querySelectorAll(':scope>.homeTile')]
 let frame=0
 const compact=matchMedia('(max-width:680px)')
 function layout(){
  frame=0
  if(compact.matches){grid.classList.remove('masonry-ready');for(const card of cards)card.style.removeProperty('grid-row-end');return}
  // These match the scoped CSS grid-auto-rows and intended vertical gap.
  const unit=4,gap=16
  for(const card of cards){
   const span='span '+Math.max(1,Math.ceil((card.getBoundingClientRect().height+gap)/unit))
   if(card.style.gridRowEnd!==span)card.style.gridRowEnd=span
  }
  grid.classList.add('masonry-ready')
 }
 const schedule=()=>{if(!frame)frame=requestAnimationFrame(layout)}
 if('ResizeObserver' in window){
  const observer=new ResizeObserver(schedule);cards.forEach(c=>observer.observe(c))
 }
 addEventListener('resize',schedule,{passive:true})
 for(const event of ['pageshow','pm-refresh','training-change','storage'])addEventListener(event,schedule)
 grid.addEventListener('toggle',schedule,true)
 compact.addEventListener('change',schedule)
 schedule()
 // Direct links to a card must land on its final position after the initial layout.
 addEventListener('load',()=>{
  if(frame)cancelAnimationFrame(frame);layout()
  const id=location.hash.slice(1)
  if(['study','review','cloud','backup','homeToday','training','memoryModule','interactiveModes'].includes(id))document.getElementById(id)?.scrollIntoView({block:'start'})
 },{once:true})
})()
