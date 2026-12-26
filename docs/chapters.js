// Chapter payloads work on Pages and when opening the deployment folder locally.
const Chapters=(()=>{
 const cache=new Map(),pending=new Map()
 function load(name){
  if(cache.has(name))return Promise.resolve(cache.get(name))
  if(!pending.has(name)){
   const request=new Promise((resolve,reject)=>{
    const tag=document.createElement('script')
    tag.src='chapters/'+name+'.js?v=1'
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
 function source(el,id,pdf,esc){
  const details=el.closest('details')
  const read=async()=>{
   el.textContent='正在加载教材原文…'
   try{
    const lines=(await load('source-'+id.split('.')[0]))[id]
    el.innerHTML=lines.map(([p,s],i)=>(p&&(!i||lines[i-1][0]!=p)?pdf(p):'')+'<p>'+esc(s)+'</p>').join('')
   }catch{retry(el,read)}
  }
  details.addEventListener('toggle',()=>{if(details.open&&!el.hasChildNodes())read()})
 }
 return {load,source,retry,register:(key,data)=>cache.set(key,data)}
})()
