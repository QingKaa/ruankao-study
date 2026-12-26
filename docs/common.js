const studyStorage=(()=>{
 const prefix=location.protocol==='file:'?'':'pm4:'+new URL('.',location.href).pathname+':'
 function mutate(k,v){
  const key=prefix+k
  if(localStorage.getItem(key)===v)return
  if(v===null)localStorage.removeItem(key);else localStorage.setItem(key,v)
  if(k.startsWith('pm'))window.dispatchEvent(new Event('pm-change'))
 }
 return {getItem:k=>localStorage.getItem(prefix+k),setItem:(k,v)=>mutate(k,String(v)),removeItem:k=>mutate(k,null)}
})()
;(()=>{
 if(document.currentScript?.hasAttribute('data-home'))return
 let pdfURL=''
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#pdf-"]')
  if(!a)return
  e.preventDefault()
  const page=Number(a.hash.slice(5))
  const open=()=>window.open(pdfURL+'#page='+page,'_blank','noopener')
  if(pdfURL)return open()
  const dialog=document.createElement('dialog')
  dialog.style.cssText='border:1px solid #c7dbd6;border-radius:18px;padding:26px;max-width:min(440px,90vw);color:#173d3a;font:16px/1.7 system-ui'
  dialog.innerHTML='<b>查阅教材 PDF · 第 '+page+' 页</b><p>请选择本机的第四版教材（752 页，含封面）。文件仅在本页打开，不会上传。部分阅读器需要手动输入页码。</p><input type="file" accept="application/pdf,.pdf" style="width:100%"><p role="status"></p><button>取消</button>'
  document.body.append(dialog);dialog.onclose=()=>dialog.remove()
  dialog.querySelector('button').onclick=()=>dialog.close()
  dialog.querySelector('input').onchange=async e=>{
   const f=e.target.files[0];if(!f)return
   if(!((await f.slice(0,5).text())==='%PDF-')){dialog.querySelector('[role=status]').textContent='文件不是有效的 PDF，请重新选择。';return}
   pdfURL=URL.createObjectURL(f.slice(0,f.size,'application/pdf'))
   const go=document.createElement('a');go.href=pdfURL+'#page='+page;go.target='_blank';go.rel='noopener';go.textContent='打开第 '+page+' 页 ↗';go.onclick=()=>dialog.close();dialog.querySelector('[role=status]').replaceChildren(go)
  }
  dialog.showModal()
 })
})()
