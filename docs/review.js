/* Append-only, local study events. Never contains essay/case drafts or credentials.
   Legacy Records keys and private progress.json remain unchanged. */
;(function(root){
'use strict'
const allowedPages=new Set(['入门讲解.html','逐点精讲.html','考点溯源自测.html','历年真题练习.html','计算专项.html','案例分析.html','综合训练.html','论文写作.html','考纲图解记忆版.html','今日复习.html','知识关系.html','情境闯关.html','以题带学.html','混合复习.html'])
const subjects=new Set(['comprehensive','calculation','case','essay','reading'])
const reasons=['概念不清','术语混淆','公式选错','计算失误','读题错误','猜中','其他']
const intervals=[1,3,7,14,30]
const prefix=typeof location==='undefined'?'pm4:test:':(location.protocol==='file:'?'':'pm4:'+new URL('.',location.href).pathname+':')+'training.v1.'
const key=k=>prefix+k
const read=(k,defaultValue)=>{const v=root.localStorage.getItem(key(k));return v===null?defaultValue:JSON.parse(v)}
const write=(k,v)=>root.localStorage.setItem(key(k),JSON.stringify(v))
const day=t=>{const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000}
const formatDay=n=>new Date(n*86400000).toISOString().slice(0,10)
const safeName=s=>typeof s==='string'&&s.length>0&&s.length<=150&&/^[\p{L}\p{N}_.:/-]+$/u.test(s)
const text=(s,max)=>typeof s==='string'&&s.length<=max?s:''
const uid=()=>root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2)
function safeURL(url){
 if(typeof url!=='string'||url.length>350)return ''
 try{
  const b=typeof location==='undefined'?'https://study.invalid/':new URL('.',location.href).href
  const u=new URL(url,b),p=new URL(b)
  if(u.origin!==p.origin||u.pathname.slice(0,u.pathname.lastIndexOf('/')+1)!==p.pathname)return ''
  const page=decodeURIComponent(u.pathname.split('/').pop())
  if(!allowedPages.has(page))return ''
  for(const k of u.searchParams.keys())if(!['retryPractice','retry','fromReader','item','fromIntro','practice','source'].includes(k))return ''
  return page+u.search+u.hash
 }catch{return ''}
}
function clean(raw,strict=false){
 if(!raw||!safeName(raw.questionId)||!Number.isInteger(raw.revision)||raw.revision<1||raw.revision>1000||!subjects.has(raw.subject)||typeof raw.correct!=='boolean')throw Error('练习记录格式不正确')
 if(!Array.isArray(raw.conceptIds)||raw.conceptIds.length>30||raw.conceptIds.some(x=>!safeName(x)))throw Error('知识点编号无效')
 const url=safeURL(raw.url)
 if(!url)throw Error('练习链接无效')
 // Answers are restricted to short coded options/numbers, never free-form drafts.
 const answer=typeof raw.answer==='number'?String(raw.answer):text(raw.answer,80)
 const safeAnswer=/^[\p{L}\p{N}_.:+/,% -]{0,80}$/u.test(answer)&&!['case','essay'].includes(raw.subject)?answer:''
 const confidence=Number.isInteger(raw.confidence)&&raw.confidence>=1&&raw.confidence<=3?raw.confidence:0
 const event={id:strict?raw.id:uid(),time:strict?raw.time:Date.now(),questionId:raw.questionId,revision:raw.revision,conceptIds:[...new Set(raw.conceptIds)],subject:raw.subject,correct:raw.correct,answer:safeAnswer,confidence,hint:raw.hint===true,title:text(raw.title,180)||raw.questionId,url}
 if(!safeName(event.id)||!Number.isSafeInteger(event.time)||event.time<0||event.time>Date.now()+86400000)throw Error('作答记录时间或标识异常')
 if(Number.isFinite(raw.durationMs)&&raw.durationMs>=0)event.durationMs=Math.min(86400000,Math.round(raw.durationMs))
 if(reasons.includes(raw.reason))event.reason=raw.reason
 return event
}
function events(){
 const arr=[]
 for(let i=0;i<root.localStorage.length;i++){
  const k=root.localStorage.key(i)
  if(k?.startsWith(key('event.')))arr.push(clean(JSON.parse(root.localStorage.getItem(k)),true))
 }
 return arr.sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id))
}
function record(raw){
 try{
  const e=clean(raw);write('event.'+e.id,e)
  visit(e.url,e.title,e.subject)
  root.dispatchEvent(new Event('training-change'))
  return e.id
 }catch(e){root.dispatchEvent(new CustomEvent('training-error',{detail:e.message}));console.warn('练习历史未记录：'+e.message);return null}
}
function visit(url,title,subject){
 const link=safeURL(url);if(!link||!subjects.has(subject))return false
 try{write('last',{url:link,title:text(title,180)||link,subject,time:Date.now()});root.dispatchEvent(new Event('training-change'));return true}catch{return false}
}
function last(){try{const v=read('last',null);return v&&safeURL(v.url)&&subjects.has(v.subject)?v:null}catch{return null}}
function prefs(){
 const o=read('settings',{}),minutes=Number(o.minutes)
 return {minutes:[15,30,45,60,90,120].includes(minutes)?minutes:30,intervals:Array.isArray(o.intervals)&&o.intervals.length===5&&o.intervals.every((x,i)=>Number.isInteger(x)&&x>=1&&x<=365&&(!i||x>o.intervals[i-1]))?o.intervals:intervals.slice()}
}
function setPrefs(o){
 const p={minutes:Number(o.minutes),intervals:o.intervals?.map(Number)||intervals.slice()}
 if(![15,30,45,60,90,120].includes(p.minutes)||p.intervals.length!==5||!p.intervals.every((x,i)=>Number.isInteger(x)&&x>=1&&x<=365&&(!i||x>p.intervals[i-1])))throw Error('复习间隔须为连续递增的 1–365 天整数，时长请选择预设值。')
 write('settings',p);root.dispatchEvent(new Event('training-change'));return p
}
const familyId=e=>e.questionId.startsWith('calc:')?e.questionId.replace(/\/\d+$/,''):e.questionId
function conceptsForPoint(k,question,answer){
 const text=String(question)+' '+String(answer)
 const result=['point:'+k]
 const patterns={'cost.ev':/\bEV\b|Earned Value|挣值(?!分析法)/i,'cost.pv':/\bPV\b|Planned Value|计划价值/i,'cost.ac':/\bAC\b|Actual Cost|实际成本/i,'cost.spi':/\bSPI\b|Schedule Performance Index|进度绩效指数/i,'cost.cpi':/\bCPI\b|Cost Performance Index|成本绩效指数/i,'cost.eac':/\bEAC\b|Estimate at Completion|完工估算/i,'cost.tcpi':/\bTCPI\b|To[- ]Complete Performance Index|完工尚需绩效指数/i,'resource.raci.accountable':/Accountable|最终负责|每项任务.{0,6}(一位|一个)A/i}
 for(const [id,re] of Object.entries(patterns))if(re.test(text))result.push(id)
 return result
}
function states(list,today=day(Date.now()),gap=intervals,byConcept=false){
 const result=new Map()
 for(const e of [...list].sort((a,b)=>a.time-b.time||a.id.localeCompare(b.id))){
  const ids=byConcept?e.conceptIds:[familyId(e)+'@'+e.revision]
  for(const id of ids){
   const x=result.get(id)||{id,days:0,successes:0,failures:0,streak:0,lastSuccess:null,due:day(e.time),unique:new Set(),last:null}
   const d=day(e.time),qualified=e.correct&&!e.hint&&e.confidence!==1
   if(e.correct)x.successes++;else x.failures++
   if(!qualified){x.streak=0;x.lastSuccess=null;x.due=d+gap[0];x.unique.clear();x.resetDay=d}
   else if(x.lastSuccess===null&&x.resetDay===d){x.due=d+gap[0]}
   else if(x.lastSuccess===null||d!==x.lastSuccess&&d>=x.due){
    x.streak++;x.days++;x.lastSuccess=d;x.due=d+gap[Math.min(gap.length-1,x.streak-1)];x.unique.add(e.questionId)
   }else if(d!==x.lastSuccess){x.unique.add(e.questionId)}
   x.last=e;result.set(id,x)
  }
 }
 return Array.from(result.values()).map(x=>({...x,unique:x.unique.size,status:!x.last.correct||x.last.hint||x.last.confidence===1||x.streak===0?'待巩固':x.streak>=4&&(!byConcept||x.unique.size>=2)?'稳定掌握':x.streak>=2&&(!byConcept||x.unique.size>=2)?'可应用':'初步理解',isDue:x.due<=today}))
}
function makeExport(){return {format:'pm4-training',version:1,exportedAt:new Date().toISOString(),events:events(),settings:prefs(),last:last()}}
function validateBundle(o){
 if(o?.format!=='pm4-training'||o.version!==1||!Array.isArray(o.events)||o.events.length>20000)throw Error('不是有效的专项训练记录备份，或超过 20000 条。')
 const entries=o.events.map(x=>clean(x,true)),seen=new Map()
 for(const e of entries){const old=seen.get(e.id);if(old&&JSON.stringify(old)!==JSON.stringify(e))throw Error('同一记录编号内容冲突');seen.set(e.id,e)}
 return [...seen.values()]
}
function mergeEvents(entries){
 const staged=[]
 for(const e0 of entries){const e=clean(e0,true),old=read('event.'+e.id,null)
  if(old&&JSON.stringify(clean(old,true))!==JSON.stringify(e))throw Error('同一记录编号内容冲突，已停止合并')
  if(!old)staged.push(e)
 }
 const written=[]
 try{for(const e of staged){if(!read('event.'+e.id,null)){write('event.'+e.id,e);written.push(e.id)}}}catch(e){for(const id of written)root.localStorage.removeItem(key('event.'+id));throw e}
 root.dispatchEvent(new Event('training-change'))
 return written.length
}
function syncMeta(){
 return {settings:root.localStorage.getItem(key('settings'))===null?null:prefs(),last:last()}
}
function validateSyncMeta(o){
 if(!o||!Object.hasOwn(o,'settings')||!Object.hasOwn(o,'last'))throw Error('复习设置结构异常')
 let settings=o.settings,last=o.last
 if(settings!==null){
  if(!settings||![15,30,45,60,90,120].includes(settings.minutes)||!Array.isArray(settings.intervals)||settings.intervals.length!==5||!settings.intervals.every((x,i)=>Number.isInteger(x)&&x>=1&&x<=365&&(!i||x>settings.intervals[i-1])))throw Error('云端复习设置无效')
  settings={minutes:settings.minutes,intervals:settings.intervals.slice()}
 }
 if(last!==null){
  if(!last||!safeURL(last.url)||!subjects.has(last.subject)||typeof last.title!=='string'||last.title.length>180||!Number.isSafeInteger(last.time)||last.time<0||last.time>Date.now()+86400000)throw Error('云端学习位置无效')
  last={url:safeURL(last.url),title:last.title,subject:last.subject,time:last.time}
 }
 return {settings,last}
}
function applySyncMeta(raw){
 const o=validateSyncMeta(raw),old=syncMeta()
 if(JSON.stringify(old)===JSON.stringify(o))return false
 if(o.settings===null)root.localStorage.removeItem(key('settings'));else write('settings',o.settings)
 if(o.last===null)root.localStorage.removeItem(key('last'));else write('last',o.last)
 root.dispatchEvent(new Event('training-change'));return true
}
function download(){
 const blob=new Blob([JSON.stringify(makeExport(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob)
 const a=document.createElement('a');a.href=url;a.download='高项专项复习记录-'+formatDay(day(Date.now()))+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
const api={record,events,visit,last,prefs,setPrefs,syncMeta,validateSyncMeta,applySyncMeta,states,day,formatDay,makeExport,validateBundle,mergeEvents,download,safeURL,familyId,conceptsForPoint}
root.TrainingReview=api
if(typeof module==='object'&&module.exports)module.exports=api
})(typeof window!=='undefined'?window:globalThis)
