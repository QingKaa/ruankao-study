/* Single accessible scroll-to-top control, shared by all learning pages. */
;(function(){
 function mount(){
  if(document.querySelector('.back-to-top'))return
  const b=document.createElement('button')
  b.type='button';b.className='back-to-top';b.hidden=true
  b.setAttribute('aria-label','回到顶部');b.title='回到顶部'
  const arrow=document.createElement('span');arrow.textContent='↑';arrow.setAttribute('aria-hidden','true')
  const label=document.createElement('span');label.className='back-to-top-label';label.textContent='顶部'
  b.append(arrow,label);document.body.append(b)
  function update(){b.hidden=window.scrollY<320}
  b.addEventListener('click',()=>{
   const top=document.querySelector('header a,.studyHead a,h1,main')
   if(top){if(!top.matches('a,button,input,select,textarea,[tabindex]'))top.tabIndex=-1;top.focus({preventScroll:true})}
   window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  })
  addEventListener('scroll',update,{passive:true});addEventListener('pageshow',update);update()
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount()
})()
