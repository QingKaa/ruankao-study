const ConceptArt=(()=>{
 const dialog=document.createElement('dialog')
 dialog.className='conceptZoom'
 dialog.innerHTML='<form method="dialog"><button>关闭 ×</button></form><div></div>'
 document.body.append(dialog)
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 dialog.onclose=()=>dialog.lastChild.replaceChildren()
 function show(k,title,summary){
  const img=new Image()
  img.width=640;img.height=282
  img.alt=title+' '+summary
  img.src=typeof offlineArt==='undefined'?'visuals/'+k+'.svg':offlineArt[k]
  const button=document.createElement('button')
  button.className='conceptArt'
  button.setAttribute('aria-label','放大图解 · '+title)
  button.append(img)
  const hint=document.createElement('span')
  hint.textContent='案例示意图 · 点击放大 ↗'
  button.append(hint)
  button.onclick=()=>{
   dialog.setAttribute('aria-label',title)
   dialog.lastChild.replaceChildren(img.cloneNode())
   dialog.showModal()
   dialog.lastChild.scrollLeft=0
  }
  const flow=document.querySelector('#lesson .flow')
  img.onerror=()=>button.replaceWith(flow)
  flow.replaceWith(button)
 }
 return {show}
})()
