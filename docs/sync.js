// Only the seven record types accepted by Records may enter the private repository.
;(()=>{
'use strict'
const el=id=>document.getElementById(id), home=!!el('cloud'),repo='ruankao-study-sync'
const get=key=>studyStorage.getItem('cloud.'+key),put=(key,v)=>studyStorage.setItem('cloud.'+key,v),del=k=>studyStorage.removeItem('cloud.'+k)
const sessionKey='pm4.key:'+new URL('.',location.href).pathname
const token=()=>studyStorage.getItem('sync.provider')==='supabase'?null:(get('key')||sessionStorage.getItem(sessionKey))
const maps=['pmRead','pmIntroOpened','pmOpened387','pm4source','pmExam04','pmPractice','done','star']
const scalars=['pmLast','order','last']
let active=false,queued=false,timer,applying=false,control=null,epoch=0,dirty=false
function status(s,error=false){
 const tip=el('cloudStatus');if(tip){tip.textContent=s;tip.style.color=error?'#95390c':''}
}
function display(){
 let owner=get('owner'),linked=!!token()
 if(!home)return
 el('connectForm').hidden=linked
 el('actions').hidden=!linked
 el('account').textContent=linked?'GitHub · '+owner:(owner?'本机保留 '+owner+' 的学习记录':'当前仅保存在本机')
}
if(location.protocol==='file:'){
 if(home){el('connectForm').hidden=true;if(el('trainingOptIn'))el('trainingOptIn').disabled=true;status('本地文件模式不连接云端。请从线上站点连接账号，或使用下方 JSON 备份。')}
 return
}
try{display()}catch{status('浏览器不允许存储，无法启用同步。',true);return}
const fail=message=>{throw new Error(message)}
const format='pm4-sync'
function flat(x){
 const data=Object.create(null)
 for(let m of maps)for(let [k,v] of Object.entries(x[m]||x.pmRead387[m]))data[m+':'+k]=v
 if(x.pmLast!==null)data.pmLast=x.pmLast
 for(let k of ['order','last'])if(x.pmRead387[k])data[k]=x.pmRead387[k]
 return data
}
function inflate(fields){
 const r=Records.blank()
 for(const [key,entry] of Object.entries(fields)){
  if(!Array.isArray(entry)||entry.length!==3||!Number.isSafeInteger(entry[0])||entry[0]<0||entry[0]>Date.now()+86400000||typeof entry[1]!=='string'||entry[1].length>50)fail('云端记录结构异常，已停止同步。')
  const v=entry[2]
  if(scalars.includes(key)){
   if(v!==null)(key==='pmLast'?r:r.pmRead387)[key]=v
  }else{
   const [m,k,...extra]=key.split(':')
   if(!maps.includes(m)||extra.length||!/^\d+(?:[.-]\d+)*$/.test(k))fail('无法识别云端字段。')
   if(v!==null)(r[m]||r.pmRead387[m])[k]=v
  }
 }
 return Records.valid(r)
}
function cached(){return JSON.parse(get('fields')||'{}')}
function observe(){
 const f=cached(),now=flat(Records.read()),first=!get('fields')
 let changed=false
 for(const k of new Set([...Object.keys(f),...Object.keys(now)])){
  const v=now[k]??null
  if(f[k]?.[2]!==v){
   // On first pairing, previously unversioned values fill gaps, never overwrite remote entries.
   f[k]=[first?0:Math.max(Date.now(),(f[k]?.[0]||0)+1),first?'':crypto.randomUUID(),v];changed=true
  }
 }
 if(first||changed)put('fields',JSON.stringify(f))
 return f
}
function merge(remote,local){
 const union={...remote}
 for(const [k,v] of Object.entries(local)){
  const old=union[k]
  if(!old||v[0]>old[0]||v[0]===old[0]&&v[1]>old[1])union[k]=v
 }
 return union
}
function apply(fields){
 const x=inflate(fields)
 applying=true
 try{
  const before=flat(Records.read()),after=flat(x)
  const change=Object.keys(before).length!==Object.keys(after).length||Object.keys(after).some(k=>before[k]!==after[k])
  if(change)Records.write(x)
  put('fields',JSON.stringify(fields))
  if(change)window.dispatchEvent(new Event('pm-refresh'))
 }finally{applying=false}
}
function schedule(ms=1700){
 clearTimeout(timer)
 if(token())timer=setTimeout(run,ms)
}
window.addEventListener('pm-change',()=>{
 if(applying||studyStorage.getItem('sync.provider')==='supabase'||!get('owner')||dirty)return
 dirty=true
 queueMicrotask(()=>{
  dirty=false
  try{observe();if(token()){status('变更已保存，等待同步');schedule()}}catch{status('记录格式异常或存储空间不足，无法同步。',true)}
 })
})
async function api(path,key,body,optionalMissing=false){
 const signal=control.signal
 const timeout=setTimeout(()=>{if(control?.signal===signal)control.abort()},18000)
 try{
 const res=await fetch('https://api.github.com/'+path,{method:body?'PUT':'GET',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit',signal,
 headers:{Authorization:'Bearer '+key,Accept:'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined})
 if(!res.ok){
  if(optionalMissing&&res.status===404)return null
  if(body&&[409,422].includes(res.status))return null
  fail(({401:'授权失效，请断开后重新连接。',403:'权限不足或请求受限。请检查 Contents 读写权限，稍后重试。',404:'未找到私有同步仓库或 progress.json，请核对令牌选中的仓库。',429:'请求过于频繁，请稍后重试。'})[res.status]||'GitHub 暂时无法完成同步（'+res.status+'）。')
 }
 return await res.json()
 }finally{clearTimeout(timeout)}
}
async function privatePath(key,owner,id){
 const path='repos/'+encodeURIComponent(owner)+'/'+repo
 const info=await api(path,key)
 if(!info.private||info.visibility!=='private'||info.owner.login.toLowerCase()!==owner.toLowerCase()||String(info.id)!==String(id))fail('仓库身份或私有状态不匹配，已停止同步。')
 return path+'/contents/progress.json'
}
function decode(file){
 if(file.type!=='file'||file.encoding!=='base64'||!file.content||file.size>950000)fail('记录文件无法读取，未覆盖云端。')
 const doc=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),c=>c.charCodeAt(0))))
 if(doc.format!==format||doc.version!==1||!doc.fields||typeof doc.fields!=='object'||Array.isArray(doc.fields))fail('云端文件版本不匹配，已停止同步。')
 inflate(doc.fields);return doc.fields
}
function encode(fields){
 const bytes=new TextEncoder().encode(JSON.stringify({format,version:1,fields}))
 let str=''
 for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(str)
}
function message(e){
 return e instanceof SyntaxError?'记录内容无法解析，未覆盖数据。':e instanceof TypeError||e.name==='AbortError'?'网络不可用或连接超时，已保留本地记录，稍后重试。':e.message
}
// Optional separate, monthly training history. Old progress.json format stays at v1.
const trainingOpt=el('trainingOptIn'),trainingTip=el('trainingCloudStatus')
const trainingEnabled=()=>home&&trainingOpt?.checked&&!!token()&&typeof TrainingReview!=='undefined'
const trainingStatus=s=>{if(trainingTip)trainingTip.textContent=s}
if(trainingOpt){
 trainingOpt.checked=get('trainingOptIn')==='yes'
 trainingOpt.onchange=()=>{put('trainingOptIn',trainingOpt.checked?'yes':'no');trainingStatus(trainingOpt.checked?'已开启；连接私有仓库后在首页同步新增专项元数据。':'已关闭专项同步。云端与本地历史保留。');if(trainingOpt.checked&&token())schedule(200)}
 addEventListener('training-change',()=>{if(trainingEnabled()&&!active)schedule(1500)})
}
const month=e=>new Date(e.time).toISOString().slice(0,7)
async function digest(entries){
 const bytes=new TextEncoder().encode(entries.map(x=>x.id).sort().join('\n'))
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('')
}
function encodeTraining(doc){
 const bytes=new TextEncoder().encode(JSON.stringify(doc))
 if(bytes.length>900000)fail('单月专项记录超过 900 KB，同步已暂停；本机历史保留，请导出备份。')
 let str='';for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return btoa(str)
}
async function syncTraining(progressPath,key,check){
 if(!trainingEnabled())return
 try{
  trainingStatus('正在合并专项复习记录…')
  const path=progressPath.replace(/progress\.json$/,'training-review')
  const listing=await api(path,key,undefined,true)||[];check()
  if(!Array.isArray(listing))fail('专项归档目录格式异常。')
  const remote=new Map()
  for(const f of listing){
   const match=/^(\d{4}-\d{2})\.json$/.exec(f.name||'')
   if(match&&f.type==='file')remote.set(match[1],f.sha)
  }
  const local=TrainingReview.events(),groups=new Map()
  for(const e of local){const m=month(e);if(!groups.has(m))groups.set(m,[]);groups.get(m).push(e)}
  const seen=JSON.parse(get('trainingSeen')||'{}')
  for(const m of new Set([...remote.keys(),...groups.keys()])){
   check();if(!trainingEnabled())return
   const entries=groups.get(m)||[],signature=await digest(entries),sha=remote.get(m)||''
   if(sha&&seen[m]?.sha===sha&&seen[m]?.signature===signature)continue
   const filePath=path+'/'+m+'.json',file=sha?await api(filePath,key):null;check()
   let uploaded=[]
   if(file){
    if(file.type!=='file'||file.encoding!=='base64'||!file.content||file.size>900000)fail('专项归档文件太大或无法读取。')
    const doc=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(file.content),x=>x.charCodeAt(0))))
    uploaded=TrainingReview.validateBundle(doc)
    if(uploaded.some(e=>month(e)!==m))fail('专项归档月份不匹配。')
    TrainingReview.mergeEvents(uploaded)
   }
   const combined=TrainingReview.events().filter(e=>month(e)===m)
   let finalSha=file?.sha||''
   if(combined.length!==uploaded.length){
    check();if(!trainingEnabled())return
    const body={message:'同步专项复习元数据 '+m,content:encodeTraining({format:'pm4-training',version:1,events:combined})}
    if(file)body.sha=file.sha
    const updated=await api(filePath,key,body);check()
    if(!updated)fail('其他设备正在同步专项记录，稍后重试。')
    finalSha=updated.content?.sha||''
   }
   seen[m]={sha:finalSha,signature:await digest(combined)};put('trainingSeen',JSON.stringify(seen))
  }
  trainingStatus('专项复习已合并 · '+new Date().toLocaleTimeString('zh-CN',{hour12:false})+'（不含草稿）')
 }catch(e){trainingStatus('专项记录仍保存在本机：'+message(e))}
}
async function run(){
 const key=token()
 if(!key)return
 if(active){queued=true;return}
 if(!navigator.onLine){status('离线中，联网后自动同步');return}
 active=true;control=new AbortController()
 const current=epoch
 const check=()=>{if(current!==epoch||token()!==key)fail('已断开')}
 try{
  status('正在核对云端记录…')
  const path=await privatePath(key,get('owner'),get('repoId'))
  for(let attempt=0;attempt<4;attempt++){
   const file=await api(path,key);check()
   const remote=decode(file),both=merge(remote,observe())
   apply(both)
   if(JSON.stringify(remote)!==JSON.stringify(both)){
    check()
    const updated=await api(path,key,{message:'同步学习进度',sha:file.sha,content:encode(both)})
    if(!updated)continue
   }
   check()
   if(JSON.stringify(cached())!==JSON.stringify(both)){queued=true;return}
   const when=new Date().toLocaleTimeString('zh-CN',{hour12:false})
   status('已同步 · '+when);await syncTraining(path,key,check);return
  }
  fail('其他设备正在提交记录，稍后自动重试。')
 }catch(e){if(current===epoch)status(message(e),true)}
 finally{active=false;control=null;if(queued){queued=false;schedule(800)}}
}
if(home){
 el('connectForm').onsubmit=async e=>{
  e.preventDefault()
  if(studyStorage.getItem('sync.provider')==='supabase'){status('此设备已切换至 Supabase，旧同步停用。');return}
  if(active)return
  const key=el('secret').value.trim()
  el('secret').value=''
  if(!/^github_pat_[A-Za-z0-9_]+$/.test(key)){status('请使用 GitHub 的细粒度令牌，开头为 github_pat_。',true);return}
  active=true;control=new AbortController();el('connect').disabled=true;status('正在验证 GitHub 账号与私有仓库…')
  try{
   const user=await api('user',key)
   if(!user.login||user.login.toLowerCase()!=='qingkaa')fail('此学习站仅为 QingKaa 配置了私有同步仓库，未写入任何记录。')
   const path=await privatePath(key,user.login,'1512367700')
   decode(await api(path,key))
   put('repoId','1512367700');put('owner',user.login)
   observe()
   if(el('remember').checked)put('key',key);else sessionStorage.setItem(sessionKey,key)
   display()
  }catch(e){status(message(e),true)}
  finally{active=false;el('connect').disabled=false;control=null}
  if(token())run()
 }
 el('manual').onclick=run
 el('disconnect').onclick=()=>{
  epoch++;control?.abort();clearTimeout(timer);del('key');sessionStorage.removeItem(sessionKey)
  display();status('已断开此设备，本地和云端记录均保留。')
 }
}
window.addEventListener('storage',e=>{if(e.key?.endsWith('cloud.key')||e.key?.endsWith('sync.provider')){epoch++;control?.abort();display();if(token())schedule(500);else status('已断开')}})
window.addEventListener('online',()=>schedule(300))
window.addEventListener('pageshow',()=>schedule(400))
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(500)})
setInterval(()=>{if(!document.hidden&&token()&&!active&&!dirty)run()},60000)
if(token()){status('等待同步…');schedule(400)}
else status('自动同步未开启')
})()
