/* 49 management processes grouped by their process group, links to the existing catalog. */
;(function(root){
const groups=['启动','规划','执行','监控','收尾']
const areas=[
 ['整合管理',[['8.3'],['8.4'],['8.5','8.6'],['8.7','8.8'],['8.9']]],
 ['范围管理',[[],['9.3.1','9.4.1','9.5.1','9.6.1'],[],['9.7.1','9.8.1'],[]]],
 ['进度管理',[[],['10.3.1','10.4.1','10.5.1','10.6.1','10.7.1'],[],['10.8.1'],[]]],
 ['成本管理',[[],['11.3.1','11.4.1','11.5.1'],[],['11.6.1'],[]]],
 ['质量管理',[[],['12.3.1'],['12.4.1'],['12.5.1'],[]]],
 ['资源管理',[[],['13.3.1','13.4.1'],['13.5.1','13.6.1','13.7.1'],['13.8.1'],[]]],
 ['沟通管理',[[],['14.3.1'],['14.4.1'],['14.5.1'],[]]],
 ['风险管理',[[],['15.3.1','15.4.1','15.5.1','15.6.1','15.7.1'],['15.8.1'],['15.9.1'],[]]],
 ['采购管理',[[],['16.3.1'],['16.4.1'],['16.5.1'],[]]],
 ['干系人管理',[['17.3.1'],['17.4.1'],['17.5.1'],['17.6.1'],[]]]
]
const flows=[
 ['项目从授权到关闭',[['8.3','章程正式授权'],['8.4','形成统筹计划'],['8.5','执行并产出交付成果/工作绩效数据'],['8.7','形成绩效报告并提出变更'],['8.8','审查变更请求'],['8.9','正式收尾与移交']]],
 ['范围基准与验收',[['9.4.1','收集需求，形成需求文件与跟踪矩阵'],['9.5.1','形成范围说明书'],['9.6.1','创建WBS并形成范围基准'],['12.5.1','先检验可交付成果是否正确'],['9.7.1','再由客户正式确认接受'],['9.8.1','监控范围偏差与范围蔓延']]],
 ['进度、成本与变更',[['10.4.1','活动清单'],['10.5.1','活动逻辑网络'],['10.6.1','持续时间估算'],['10.7.1','进度基准'],['11.4.1','成本估算'],['11.5.1','成本基准'],['11.6.1','控制成本并分析偏差'],['8.8','需要修改基准时走整体变更控制']]],
 ['风险处理闭环',[['15.4.1','风险登记册'],['15.5.1','定性排序'],['15.6.1','需要时定量分析'],['15.7.1','明确应对策略和责任'],['15.8.1','实施应对'],['15.9.1','监督风险和应对成效']]],
 ['资源、沟通与参与',[['13.3.1','明确角色、责任和管理方法'],['13.5.1','获取实际资源'],['13.6.1','团队建设'],['13.7.1','处理绩效与冲突'],['14.4.1','按计划管理信息沟通'],['17.5.1','与干系人互动'],['17.6.1','监督参与情况，必要时调整']]]
]
const domains=['18.1.1','18.2.1','18.3.1','18.4.1','18.5.1','18.6.1','18.7.1','18.8.1']
const data={groups,areas,flows,domains}
root.KnowledgeMap=data
if(typeof module==='object'&&module.exports)module.exports=data
if(typeof document==='undefined')return
const n=(tag,v,p,cls)=>{const e=document.createElement(tag);e.textContent=v||'';if(cls)e.className=cls;p?.append(e);return e}
const name=k=>Catalog.points[k]?.split(' · ')[0]||k
const add=(p,k,t)=>{const a=n('a',t||name(k),p);a.href='逐点精讲.html#'+k;return a}
const body=document.getElementById('matrix'),head=n('tr','',body)
n('th','知识领域',head);groups.forEach(g=>n('th',g,head))
for(const [area,cells] of areas){
 const row=n('tr','',body);n('th',area,row)
 for(const cell of cells){const td=n('td','',row);cell.forEach(k=>{const div=n('div','',td);add(div,k)});if(!cell.length)n('span','—',td)}
}
for(const [title,steps] of flows){
 const section=n('section','',document.getElementById('flows'),'box');n('h3',title,section)
 const list=n('ol','',section,'flowlist')
 for(const [k,text] of steps){const li=n('li','',list);add(li,k);n('small',text,li)}
}
const grid=document.getElementById('domains')
for(const k of domains){const item=n('div','',grid,'domain');add(item,k);n('small','关注绩效与成果，不是一个按顺序执行的过程组。',item)}
})(typeof window!=='undefined'?window:globalThis)
