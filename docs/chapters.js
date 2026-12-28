// Chapter payloads work on Pages and when opening the deployment folder locally.
const Chapters=(()=>{
 const cache=new Map(),pending=new Map()
 function load(name,priority="auto"){
  if(cache.has(name))return Promise.resolve(cache.get(name))
  if(!pending.has(name)){
   const request=new Promise((resolve,reject)=>{
    const tag=document.createElement('script')
    tag.fetchPriority=priority
    tag.src='chapters/'+name+'.js?v=4'
    tag.onload=tag.onerror=()=>{
     tag.remove()
     pending.delete(name)
     if(cache.has(name))resolve(cache.get(name))
     else reject(new Error('章节加载失败'))
    }
    document.head.append(tag)
   })
   pending.set(name,request)
  }
  return pending.get(name)
 }
 function retry(el,fn){
  el.textContent='加载失败，请检查网络。'
  const btn=document.createElement('button')
  btn.textContent='重新加载'
  btn.onclick=fn
  el.append(btn)
 }
 // Let the active card settle before using bandwidth for related material.
 let warmTimer
 function warm(names){
  clearTimeout(warmTimer)
  const net=navigator.connection
  if(net?.saveData||/2g/.test(net?.effectiveType)||!names.length)return
  warmTimer=setTimeout(()=>{
   if(!document.hidden)for(const name of names)load(name,'low').catch(()=>{})
  },320)
 }
 function source(el,id,pdf,esc,provided=[]){
  const details=el.closest('details')
  const read=async()=>{
   el.textContent='正在加载教材原文…'
   try{
    const lines=(await load('source-'+id.split('.')[0]))[id]
    el.innerHTML=window.SourceReading?SourceReading.format(lines,id,pdf,provided):lines.map(([p,s],i)=>(p&&(!i||lines[i-1][0]!=p)?pdf(p):'')+'<p>'+esc(s)+'</p>').join('')
   }catch{retry(el,read)}
  }
  const reveal=()=>{if(details.open&&!el.hasChildNodes())read()}
  details.addEventListener('toggle',reveal)
  reveal()
 }
 // Keep unchanged buttons and their focus when moving through a list.
 function listRenderer(){
  let previous=[]
  return (parent,html)=>{
   if(html.length!==previous.length||parent.childElementCount!==html.length){
    parent.innerHTML=html.join('')
   }else{
    html.forEach((row,i)=>{if(previous[i]!==row)parent.children[i].outerHTML=row})
   }
   previous=html
  }
 }
 function searchInput(el,run){
  let timer
  el.oninput=e=>{
   clearTimeout(timer)
   if(!e.isComposing)timer=setTimeout(run,el.value?100:0)
  }
  el.oncompositionend=()=>{clearTimeout(timer);timer=setTimeout(run,100)}
  el.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){clearTimeout(timer);run()}}
  return ()=>clearTimeout(timer)
 }
 // Guests can study without downloading the account catalog or sync client.
 function attachSync(){
  let started=false
  function connect(){
   if(started)return
   const status=document.getElementById('cloudStatus')
   try{
    if(!studyStorage.getItem('cloud.key')&&!sessionStorage.getItem('pm4.key:'+new URL('.',location.href).pathname)){
     if(status)status.textContent='自动同步未开启'
     return
    }
   }catch{return}
   started=true
   if(status)status.textContent='等待同步…'
   for(const name of ['catalog','records','sync']){
    const tag=document.createElement('script')
    tag.async=false
    tag.src=name+'.js?v=4'
    tag.onerror=()=>{if(status)status.textContent='同步组件加载失败，请刷新'}
    document.head.append(tag)
   }
  }
  addEventListener('storage',e=>{if(e.key?.endsWith('cloud.key'))connect()})
  addEventListener('pageshow',connect)
  connect()
 }
 return {attachSync,load,source,retry,warm,listRenderer,searchInput,register:(key,data)=>cache.set(key,data)}
})()
