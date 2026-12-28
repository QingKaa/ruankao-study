/* Reading-only presentation. The original text, its order and page numbers are never rewritten. */
;(function(root){
'use strict'
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const reEscape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
const generic=new Set(['管理基础','项目管理','工具与技术','输入','输出','数据分析','专家判断','数据表现','项目文件','教材','项目','过程','方法','管理','信息','内容','工作'])
const chapterTerms={
 '8':['项目章程','项目管理计划','整体变更控制','变更请求','工作绩效数据','工作绩效报告','经验教训登记册'],
 '9':['产品范围','项目范围','需求跟踪矩阵','范围说明书','范围基准','工作分解结构','WBS','确认范围','控制范围'],
 '10':['关键路径','总浮动时间','自由浮动时间','提前量','滞后量','赶工','快速跟进','三点估算','ES','EF','LS','LF'],
 '11':['挣值分析','绩效测量基准','计划价值','挣值','实际成本','进度偏差','成本偏差','进度绩效指数','成本绩效指数','完工估算','完工尚需绩效指数','管理储备','应急储备','EVA','EVM','PV','EV','AC','SV','CV','SPI','CPI','BAC','EAC','ETC','VAC','TCPI','PMB'],
 '12':['质量管理','质量保证','控制质量','管理质量','质量成本','核对单','因果图','帕累托图','确认范围'],
 '13':['责任分配矩阵','工作分解结构','组织分解结构','资源分解结构','RACI','RAM','WBS','OBS','RBS','负责','最终负责','咨询','知情'],
 '14':['沟通管理计划','沟通需求分析','沟通模型','沟通渠道','交互式沟通','推式沟通','拉式沟通'],
 '15':['风险登记册','风险报告','定性风险分析','定量风险分析','预期货币价值','决策树','风险应对','风险储备','EMV'],
 '16':['总价合同','成本补偿合同','工料合同','采购管理计划','采购工作说明书','FFP','FPIF','FPEPA','CPFF','CPIF','CPAF','T&M'],
 '17':['干系人登记册','干系人参与评估矩阵','权力','利益','干系人参与'],
 '18':['绩效域','交付价值','开发方法','预测型','适应型','混合型','生命周期','度量','交付节奏','不确定性'],
 '19':['配置项','配置基准','配置管理','变更控制委员会','CCB'],
 '21':['净现值','内部收益率','投资回收期','线性规划','运输问题','最短路径','最小生成树','指派问题','动态规划','NPV','NPVR','IRR','ROI','EMV']
}
function termsFor(id,provided=[]){
 const priority=[]
 const append=(v)=>{
  if(Array.isArray(v)){v.forEach(append);return}
  if(typeof v!=='string')return
  for(const x of v.split(/\s*·\s*|[、／/]/)){
   const t=x.replace(/^[\d.]+\s*/,'').trim()
   if(t.length>=2&&t.length<=30&&!generic.has(t)&&!/[。；，：！？]/.test(t))priority.push(t)
  }
 }
 append(provided)
 try{if(typeof conceptIndex!=='undefined')append((conceptIndex[id]||[]).map(x=>x[0]))}catch{}
 try{if(typeof Catalog!=='undefined')append(Catalog.points[id])}catch{}
 try{
  if(typeof SupplementData!=='undefined'){
   const d=SupplementData.pointterms?.[id]||[]
   d.forEach(r=>append([r[0],r[2]]))
  }
 }catch{}
 append(chapterTerms[String(id).split('.')[0]]||[])
 return [...new Set(priority)].slice(0,90).sort((a,b)=>b.length-a.length)
}
const pattern=terms=>terms.length?new RegExp(terms.map(t=>/^[A-Za-z][A-Za-z0-9&-]*$/.test(t)?'(?<![A-Za-z0-9])'+reEscape(t)+'(?![A-Za-z0-9])':reEscape(t)).join('|'),'g'):null
function kind(text){
 const t=text.trim()
 if(/^(?:表|图)\s*\d+\s*[-—–.．]\s*\d+/.test(t)&&t.length<=100)return 'caption'
 if(t.includes('|'))return 'table-row'
 if(/^【\s*例\s*\d/.test(t))return 'example'
 if(t.length<=60&&!/[。；！？]/.test(t)&&/^\d+(?:[.．]\d+){1,3}\s*[^\d]/.test(t))return 'heading'
 if(t.length<=48&&!/[。；！？：]/.test(t)&&/^\d+[.．、]\s*\S/.test(t))return 'heading'
 if(/^\s*(?:[•●▪◆·]|[（(]\s*\d+\s*[）)]|\d+[）)、])/.test(text))return 'list'
 return 'paragraph'
}
const cue=/(?:是指|是为|是对|是由|是为了|定义为|用于|主要包括|主要作用|主要目的|关键指标|必须|不得|不包括|不能|仅限|只有|应当|取决于|等于|计算公式)/
const boundary=/(?:必须|不得|不能|不包括|只有|仅限)/
const formula=/\b[A-Z]{2,6}\s*[=＝]\s*(?:[A-Z\d]|[（(])/
function highlight(text,terms,type){
 const re=pattern(terms)
 let remaining=5,used=new Set()
 const paint=s=>{
  if(!re||remaining<=0)return esc(s)
  re.lastIndex=0;let out='',i=0
  for(const m of s.matchAll(re)){
   const term=m[0]
   if(remaining===0||used.has(term))continue
   out+=esc(s.slice(i,m.index))+'<mark class="source-term">'+esc(term)+'</mark>';i=m.index+term.length;remaining--;used.add(term)
  }
  return out+esc(s.slice(i))
 }
 if(type==='heading'||type==='caption'||type==='table-row')return paint(text)
 // One key sentence at most per original paragraph. Terms are based on the actual point;
 // condition/definition cues are reading aids rather than an estimate of exam frequency.
 const parts=text.match(/[^。！？；]+[。！？；]?|[。！？；]/g)||[text]
 let selected=false
 return parts.map(s=>{
  const hasTerm=re?(re.lastIndex=0,re.test(s)):false
  const key=!selected&&s.trim().length>=10&&s.trim().length<=170&&((hasTerm&&cue.test(s))||formula.test(s)||boundary.test(s))
  if(key){selected=true;return '<span class="source-key-sentence">'+paint(s)+'</span>'}
  return paint(s)
 }).join('')
}
function format(lines,id,pdf,provided=[],opts={}){
 const terms=termsFor(id,provided)
 let out='<div class="source-reading">'
 if(!opts.compact)out+='<p class="source-reading-note"><span class="source-legend-term">重点词</span> <span class="source-legend-sentence">关键句</span>　依据本节术语及定义、条件、公式等规则标记，仅辅助阅读；文字仍按原页顺序展示，图表与公式请对照原PDF。</p>'
 let current,active=false
 for(const [p,value] of lines){
  const text=String(value??'')
  if(!active||p!==current){
   if(active)out+='</section>'
   out+='<section class="source-reading-page">'
   if(p&&pdf)out+='<div class="source-page-label">'+pdf(p)+'</div>'
   current=p;active=true
  }
  const type=kind(text)
  out+='<p class="source-reading-line source-'+type+'"'+(type==='heading'?' role="heading" aria-level="4"':'')+'>'+highlight(text,terms,type)+'</p>'
 }
 if(active)out+='</section>'
 return out+'</div>'
}
root.SourceReading={format,kind,termsFor}
if(typeof module==='object'&&module.exports)module.exports=root.SourceReading
})(typeof window!=='undefined'?window:globalThis)
