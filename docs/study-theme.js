/* UI-only theme preference; independent of study records and cloud sync. */
;(()=>{
 'use strict'
 const root=document.documentElement,key='ruankao-study-theme-v1'
 const valid=v=>v==='dark'||v==='light'
 let preference
 try{preference=localStorage.getItem(key)}catch{}
 // First visit follows OS appearance. An explicit choice wins until changed again.
 const system=matchMedia('(prefers-color-scheme: dark)')
 let selected=valid(preference)?preference:(system.matches?'dark':'light'),button
 const svg=(dark)=>dark
  ?'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4m0-14.2-1.4 1.4M6.3 17.7l-1.4 1.4"/></svg>'
  :'<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.1 15.1A8.8 8.8 0 0 1 8.9 3.9 9 9 0 1 0 20.1 15.1Z"/></svg>'
 const apply=value=>{
  selected=value;root.dataset.theme=value
  if(button){
   const dark=value==='dark'
   button.innerHTML=svg(dark);button.setAttribute('aria-pressed',String(dark))
   button.setAttribute('aria-label','黑暗模式')
   button.title=dark?'切换到白天模式':'切换到黑暗模式'
  }
 }
 apply(selected)
 const mount=()=>{
  if(document.getElementById('studyThemeToggle'))return
  const host=document.querySelector('#studyHead .headRow')||document.querySelector('header nav')||document.querySelector('header')
  if(!host)return
  button=document.createElement('button');button.id='studyThemeToggle';button.type='button';host.append(button)
  button.addEventListener('click',()=>{
   preference=selected==='dark'?'light':'dark'
   try{localStorage.setItem(key,preference)}catch{}
   apply(preference)
  })
  apply(selected)
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount()
 addEventListener('storage',e=>{
  if(e.key!==key&&e.key!==null)return
  preference=e.newValue;apply(valid(preference)?preference:system.matches?'dark':'light')
  // Theme changes are unrelated to study records; don't rebuild active exercises
  // or reset unsaved inputs in another tab just because its theme changed.
  if(e.key===key)e.stopImmediatePropagation()
 },true)
 system.addEventListener?.('change',()=>{if(!valid(preference))apply(system.matches?'dark':'light')})
})()
