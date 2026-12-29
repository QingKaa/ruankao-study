/* Local-first Supabase sync. Only Records and sanitized TrainingReview metadata. */
;(()=>{
'use strict'
if(location.protocol==='file:'||!window.StudySupabaseConfig||typeof Records==='undefined'||typeof TrainingReview==='undefined')return
const cfg=StudySupabaseConfig,base=cfg.url,runId='00000000-0000-4000-8000-000000000001'
const $=id=>document.getElementById(id),get=k=>studyStorage.getItem('sb.'+k),set=(k,v)=>studyStorage.setItem('sb.'+k,v),del=k=>studyStorage.removeItem('sb.'+k)
const sid='pm4.sb.session:'+new URL('.',location.href).pathname,lockName='pm4.supabase:'+location.pathname.slice(0,location.pathname.lastIndexOf('/')+1)
const maps=['pmRead','pmIntroOpened','pmOpened387','pm4source','pmExam04','pmPractice','done','star'],scalars=['pmLast','order','last','training.settings','training.last']
let busy=false,queued=false,applying=false,timer=null,pending=null,epoch=0,lastHead=null,dirty=true
const enabled=()=>studyStorage.getItem('sync.provider')==='supabase'
const parse=(t,otherwise)=>{try{return t?JSON.parse(t):otherwise}catch{return otherwise}}
const session=()=>parse(get('session')||sessionStorage.getItem(sid),null)
const validSession=s=>s&&typeof s.access_token==='string'&&typeof s.refresh_token==='string'&&typeof s.user?.id==='string'&&Number.isFinite(s.expires_at)
const persist=(s,remember)=>{if(!validSession(s))throw Error('登录信息格式异常');if(remember){set('session',JSON.stringify(s));sessionStorage.removeItem(sid)}else{del('session');sessionStorage.setItem(sid,JSON.stringify(s))}}
const status=(message,error=false)=>{const e=$('sbStatus');if(e){e.textContent=message;e.style.color=error?'#95390c':''}}
function display(){
 const s=session(),active=enabled()&&validSession(s)
 if($('sbLogin')){$('sbLogin').hidden=active||!!pending;$('sbActions').hidden=!active;$('sbPreview').hidden=!pending;$('sbAccount').textContent=active?'已登录 · '+(s.user.email||'学习账号'):get('owner')?'本地记录仍绑定原学习账号':'当前仅保存在本机';if($('githubLegacy'))$('githubLegacy').hidden=enabled()}
}
function stable(v){if(v===null||typeof v!=='object')return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(stable).join(',')+']';return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}'}
const same=(a,b)=>stable(a)===stable(b)
function flat(){
 const x=Records.read(),out={}
 for(const m of maps)for(const [k,v] of Object.entries(x[m]||x.pmRead387[m]))out[m+':'+k]=v
 if(x.pmLast!==null)out.pmLast=x.pmLast
 for(const k of ['order','last'])if(x.pmRead387[k])out[k]=x.pmRead387[k]
 const meta=TrainingReview.syncMeta()
 if(meta.settings!==null)out['training.settings']=meta.settings
 if(meta.last!==null)out['training.last']=meta.last
 return out
}
function decode(fields){
 const r=Records.blank(),meta={settings:null,last:null}
 for(const [key,e] of Object.entries(fields)){
  if(!Array.isArray(e)||e.length!==3||!Number.isSafeInteger(e[0])||e[0]<0||e[0]>Date.now()+86400000||typeof e[1]!=='string'||e[1].length>64)throw Error('云端版本号异常，未覆盖本地')
  const v=e[2]
  if(scalars.includes(key)){
   if(key==='training.settings')meta.settings=v
   else if(key==='training.last')meta.last=v
   else if(v!==null)(key==='pmLast'?r:r.pmRead387)[key]=v
  }else{
   const [m,k,...extra]=key.split(':')
   if(!maps.includes(m)||extra.length||!/^\d+(?:[.-]\d+)*$/.test(k))throw Error('云端学习编号异常')
   if(v!==null)(r[m]||r.pmRead387[m])[k]=v
  }
 }
 return {records:Records.valid(r),meta:TrainingReview.validateSyncMeta(meta)}
}
const cache=()=>parse(get('fields'),{})
function observe(){
 const saved=cache(),now=flat(),first=!get('fields');let changed=false
 for(const k of new Set([...Object.keys(saved),...Object.keys(now)])){
  const value=now[k]??null
  if(!saved[k]||!same(saved[k][2],value)){
   saved[k]=[first?0:Math.max(Date.now(),(saved[k]?.[0]||0)+1),first?'':crypto.randomUUID(),value];changed=true
  }
 }
 if(first||changed){set('fields',JSON.stringify(saved));dirty=true}
 return saved
}
function compare(a,b){return a[0]-b[0]||(a[1]===b[1]?0:a[1]>b[1]?1:-1)}
function merge(remote,local){
 const both={...remote}
 for(const [k,v] of Object.entries(local)){const old=both[k];if(!old||compare(v,old)>0)both[k]=v;else if(compare(v,old)===0&&!same(v[2],old[2])&&v[0]!==0)throw Error('同一记录版本内容冲突，请导出备份')}
 return both
}
function combineEvents(remote,local){
 const map=new Map(remote.map(e=>[e.id,e]))
 for(const e of local){const old=map.get(e.id);if(old&&!same(old,e))throw Error('同一答题编号内容冲突，请导出备份');map.set(e.id,e)}
 return [...map.values()]
}
function apply(fields,events){
 const d=decode(fields),before=flat();TrainingReview.validateBundle({format:'pm4-training',version:1,events})
 applying=true
 try{
  TrainingReview.mergeEvents(events)
  if(!same(Records.read(),d.records))Records.write(d.records)
  TrainingReview.applySyncMeta(d.meta)
  set('fields',JSON.stringify(fields))
  if(!same(before,flat()))window.dispatchEvent(new Event('pm-refresh'))
 }finally{applying=false}
}
async function request(path,{method='GET',body,token,signal}={}){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000)
 try{
  const res=await fetch(base+path,{method,headers:{apikey:cfg.key,...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:signal||controller.signal})
  let data=null;const raw=await res.text();if(raw)try{data=JSON.parse(raw)}catch{}
  if(!res.ok){const e=Error(data?.error_code==='invalid_credentials'||data?.error_code==='email_not_confirmed'?'邮箱或密码错误，或邮箱尚未验证':res.status===401?'登录已失效，请重新连接':res.status===403?'账号未获同步许可':res.status===429?'请求受限，稍后重试':'云端请求失败（'+res.status+'）');e.status=res.status;e.code=data?.error_code||data?.code;throw e}
  return data
 }finally{clearTimeout(timeout)}
}
async function refresh(s,force=false){
 if(!validSession(s))throw Error('请先登录')
 if(!force&&s.expires_at>Date.now()/1000+90)return s
 const next=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:s.refresh_token}})
 if(!validSession(next)||next.user.id!==s.user.id||next.user.id!==get('owner'))throw Error('账号不匹配，已停止同步')
 return next
}
const rest=(s,path,options={})=>request('/rest/v1/'+path,{...options,token:s.access_token})
async function member(s){const rows=await rest(s,'study_sync_members?select=enabled&user_id=eq.'+encodeURIComponent(s.user.id));if(!Array.isArray(rows)||rows.length!==1||rows[0].enabled!==true)throw Error('账号尚未获学习同步许可，请联系管理员');return true}
async function head(s){const h=await rest(s,'study_sync_heads?select=revision&user_id=eq.'+encodeURIComponent(s.user.id));if(!Array.isArray(h)||h.length>1)throw Error('云端同步状态异常');return h[0]?.revision||0}
async function rows(s,table,cols,order,limit){
 const result=[];let after=null
 for(;;){
  const filter=after===null?'':'&'+order+'=gt.'+encodeURIComponent(after)
  const part=await rest(s,table+'?select='+cols+'&run_id=eq.'+runId+'&user_id=eq.'+encodeURIComponent(s.user.id)+'&order='+order+'.asc&limit=500'+filter)
  if(!Array.isArray(part))throw Error('云端数据格式异常')
  result.push(...part);if(result.length>limit)throw Error('记录数超出同步上限，请备份')
  if(part.length<500)return result
  const next=part.at(-1)[order];if(typeof next!=='string'||next===after)throw Error('云端分页异常');after=next
 }
}
async function pull(s){
 for(let attempt=0;attempt<3;attempt++){
  const h=await head(s)
  const [f,e]=await Promise.all([rows(s,'study_sync_fields','field_key,version_ms,mutation_id,value','field_key',10000),rows(s,'study_sync_events','event_id,payload','event_id',20000)])
  if(await head(s)!==h)continue
  const fields=Object.create(null)
  for(const row of f){if(typeof row.field_key!=='string'||Object.hasOwn(fields,row.field_key))throw Error('重复云端字段');fields[row.field_key]=[row.version_ms,row.mutation_id,row.value]}
  decode(fields)
  const events=TrainingReview.validateBundle({format:'pm4-training',version:1,events:e.map(x=>{if(x.event_id!==x.payload?.id)throw Error('答题编号异常');return x.payload})})
  return {fields,events,head:h}
 }
 throw Error('另一设备正在更新，稍后重试')
}
async function push(s,fields,events,check){
 for(let i=0;i<Math.max(fields.length,events.length);i+=100){check();await rest(s,'rpc/study_sync_push',{method:'POST',body:{p_run:runId,p_fields:fields.slice(i,i+100),p_events:events.slice(i,i+100)}})}
}
const locked=fn=>navigator.locks?navigator.locks.request(lockName,fn):fn()
function schedule(ms=1400){clearTimeout(timer);if(enabled()&&session())timer=setTimeout(sync,ms)}
async function sync(){
 if(!enabled()||!session())return
 if(busy){dirty=true;queued=true;return}
 if(!navigator.onLine){status('离线 · 记录已保存在本机，联网后补传');return}
 busy=true;status('正在核对云端记录…');const stamp=epoch
 const check=()=>{if(stamp!==epoch||!enabled()||!session()||session().user.id!==get('owner'))throw Error('已断开同步')}
 try{await locked(async()=>{
  check();const previous=session(),remember=!!get('session');let s=await refresh(previous)
  check();if(s!==previous)persist(s,remember)
  await member(s);check()
  observe();const h=await head(s);check()
  if(!dirty&&lastHead===h){status('已同步 · '+new Date().toLocaleTimeString('zh-CN',{hour12:false}));return}
  status('正在合并云端学习记录…');const remote=await pull(s);check()
  const local=observe(),both=merge(remote.fields,local),localEvents=TrainingReview.events()
  combineEvents(remote.events,localEvents);const known=new Set(remote.events.map(e=>e.id))
  const delta=Object.entries(both).filter(([k,v])=>!remote.fields[k]||compare(v,remote.fields[k])>0).map(([key,v])=>({key,version:v[0],mutation:v[1],value:v[2]}))
  const added=localEvents.filter(e=>!known.has(e.id))
  await push(s,delta,added,check);check()
  const canonical=(delta.length||added.length)?await pull(s):remote;check()
  const latest=observe(),finalFields=merge(canonical.fields,latest),finalEvents=combineEvents(canonical.events,TrainingReview.events())
  apply(finalFields,finalEvents)
  lastHead=canonical.head
  dirty=!same(finalFields,canonical.fields)||finalEvents.length!==canonical.events.length
  status(dirty?'本地还有待同步变更':'已同步 · '+new Date().toLocaleTimeString('zh-CN',{hour12:false}))
  if(dirty)schedule(800)
 })}catch(e){if(stamp===epoch){if(e.status===400&&['refresh_token_not_found','refresh_token_already_used','invalid_grant'].includes(e.code)){del('session');sessionStorage.removeItem(sid);display();status('登录已失效，记录保留在本机，请重新登录',true)}else status('同步暂未完成，记录保留在本机：'+(e.name==='AbortError'||e instanceof TypeError?'网络错误或请求超时':e.message),true);dirty=true}}finally{busy=false;if(queued){queued=false;schedule(250)}}
}
if($('sbLogin')){
 $('sbRemember').disabled=!navigator.locks
 $('sbRemember').checked=!!navigator.locks
 $('sbLogin').onsubmit=async e=>{
  e.preventDefault();if(busy)return
  const email=$('sbEmail').value.trim(),password=$('sbPassword').value,remember=$('sbRemember').checked
  $('sbPassword').value='';busy=true;$('sbConnect').disabled=true;status('正在登录并核对学习账号…')
  try{const s=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}})
   if(!validSession(s))throw Error('登录失败')
   if(get('owner')&&get('owner')!==s.user.id)throw Error('本浏览器已绑定其他学习账号。请保留原账号，或另开浏览器配置使用其他账号。')
   await member(s);const remote=await pull(s);pending={s,remember};const local=flat(),remoteVisible=Object.values(remote.fields).filter(v=>v[2]!==null).length,overlap=Object.keys(local).filter(k=>remote.fields[k]&&!same(local[k],remote.fields[k][2])).length
   $('sbPreviewText').textContent='本机 '+Object.keys(local).length+' 条进度、'+TrainingReview.events().length+' 条答题；云端 '+remoteVisible+' 条进度、'+remote.events.length+' 条答题；'+overlap+' 条同项记录不同。首次绑定只补齐缺项，已有云端项优先；之后按条目版本合并。绑定后本机这些学习记录将写入该账号。'
   display();status('已验证账号，请确认合并')
  }catch(err){pending=null;status(err.message,true)}finally{busy=false;$('sbConnect').disabled=false}
 }
 $('sbConfirm').onclick=()=>{if(!pending||busy)return;const {s,remember}=pending;try{set('owner',s.user.id);studyStorage.setItem('sync.provider','supabase');persist(s,remember);observe();pending=null;lastHead=null;dirty=true;display();sync()}catch(e){status('无法保存连接：'+e.message,true)}}
 $('sbCancel').onclick=()=>{pending=null;display();status('已取消，未写入云端')}
 $('sbManual').onclick=()=>{dirty=true;sync()}
 $('sbDisconnect').onclick=()=>{const old=session();epoch++;clearTimeout(timer);del('session');sessionStorage.removeItem(sid);pending=null;display();status('已断开；本地和云端记录保留，重新登录原账号可继续同步');if(navigator.onLine&&validSession(old))request('/auth/v1/logout?scope=local',{method:'POST',token:old.access_token}).catch(()=>{})}
}
function changed(){if(applying||!enabled()||!get('owner'))return;try{observe();dirty=true;status(session()?'变更已保存在本机，等待同步':'变更已保存在本机，请登录同步');schedule()}catch(e){status('本地记录异常：'+e.message,true)}}
addEventListener('pm-change',changed);addEventListener('training-change',changed)
addEventListener('storage',e=>{if(e.key?.includes('sb.')||e.key?.endsWith('sync.provider')){display();schedule(500)}else if(e.key?.includes('pm4:')){dirty=true;schedule(500)}})
addEventListener('online',()=>schedule(300));addEventListener('offline',()=>status('离线 · 记录已保存在本机'))
addEventListener('pageshow',()=>schedule(300));document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule(400)})
setInterval(()=>{if(!document.hidden&&session())sync()},120000)
display();if(enabled()&&session())schedule(400)
window.StudySupabaseSync={sync,enabled}
})()
