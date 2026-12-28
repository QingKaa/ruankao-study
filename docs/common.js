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
// 原书页码（含封面）映射到私有仓库的章内页码；不需要本机文件或访问令牌。
const textbookPdf=(()=>{
 const starts=[1,16,52,82,108,144,198,240,252,287,312,349,373,395,429,446,487,518,535,570,587,622,656,678,732,746,753]
 const base='https://github.com/QingKaa/ruankao-materials/blob/main/'
 function target(page){
  if(!Number.isInteger(page)||page<1||page>=starts[starts.length-1])return null
  const chapter=starts.findIndex((start,index)=>index+1<starts.length&&page>=start&&page<starts[index+1])
  const localPage=page-starts[chapter]+1
  const name='chapter-'+String(chapter).padStart(2,'0')+'.pdf'
  const label=chapter===0?'封面·前言·目录':chapter===25?'参考文献':'第 '+chapter+' 章'
  return {url:base+name+'#page='+localPage,chapter,localPage,label}
 }
 function upgrade(a){
  const href=a.getAttribute('href')||''
  const match=/^#pdf-([0-9]+)$/.exec(href)
  if(!match)return
  const page=Number(match[1]),item=target(page)
  if(!item)return
  a.href=item.url
  a.target='_blank'
  a.rel='noopener noreferrer'
  a.title='登录本人 GitHub 查看私有教材；如未自动跳页，请定位'+item.label+'第 '+item.localPage+' 页。'
  a.textContent='教材第 '+page+' 页（'+item.label+' · 第 '+item.localPage+' 页） ↗'
 }
 function scan(node){
  if(node.nodeType!==1&&node.nodeType!==9)return
  if(node.matches?.('a[href^="#pdf-"]'))upgrade(node)
  node.querySelectorAll?.('a[href^="#pdf-"]').forEach(upgrade)
 }
 if(!document.currentScript?.hasAttribute('data-home')){
  scan(document)
  new MutationObserver(records=>{
   for(const record of records){
    if(record.type==='attributes')scan(record.target)
    else for(const node of record.addedNodes)scan(node)
   }
  }).observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['href']})
  document.addEventListener('click',e=>{
   const a=e.target.closest?.('a[href^="#pdf-"]')
   if(a)upgrade(a)
  },true)
 }
 return {target}
})()
