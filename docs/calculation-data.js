/* 原创计算专项。依第四版教材公式；所有场景和数据均原创生成。 */
(function(root,factory){
 const bank=factory(); if(typeof module==='object'&&module.exports)module.exports=bank;else root.CalculationBank=bank;
})(typeof globalThis==='object'?globalThis:this,function(){
 'use strict';
 const variants=12,sum=a=>a.reduce((x,y)=>x+y,0),fmt=n=>Number.isInteger(n)?String(n):n.toFixed(2);
 const num=(id,label,answer,unit='',decimals=2)=>({id,label,answer,unit,type:'number',decimals,tolerance:decimals===0?0:0.5*10**-decimals+1e-9});
 const int=(id,label,answer,unit='')=>num(id,label,answer,unit,0);
 const ch=(id,label,answer,options)=>({id,label,answer,type:'choice',options:options.map(([value,label])=>({value,label}))});
 const txt=(id,label,answer,accepted=[answer])=>({id,label,answer,type:'text',accepted});
 const tab=(title,headers,rows)=>({title,headers,rows});
 const yesNo=[['yes','可以接受'],['no','应拒绝']];
 const topics=[
  {id:'cost',title:'成本 · 挣值管理',desc:'挣值指标、完工预测及尚需效率',point:'11.6.2',pages:[365,366,367,368,369,370],concepts:[
   ['BAC · Budget at Completion','完工预算：全部计划工作的预算成本。'],['PV · Planned Value','计划价值：状态日之前应当完成工作的预算成本。'],['EV · Earned Value','挣值：截至状态日实际完成工作的预算成本，而非实际花费。'],['AC · Actual Cost','实际成本：截至状态日已实际完成工作发生的成本。'],['SV / CV · Schedule / Cost Variance','进度偏差／成本偏差，分别比较挣值与计划价值、实际成本。'],['SPI / CPI · Schedule / Cost Performance Index','进度／成本绩效指数，分别反映已完成的工作量和成本效率。'],['EAC / ETC · Estimate at Completion / to Complete','完工估算／完工尚需估算；前者包括已发生成本，后者只包括剩余成本。'],['VAC / TCPI · Variance at Completion / To-Complete Performance Index','完工偏差／完工尚需绩效指数；TCPI针对未来剩余任务，不是历史成本效率。']
  ]},
  {id:'schedule',title:'进度 · 关键路径与赶工',desc:'网络图、浮动时间、逻辑关系及工期压缩',point:'10.7.2',pages:[322,323,324,333,334,336],concepts:[
   ['CPM · Critical Path Method','关键路径法：在既定依赖和工期假设下估算最短工期；普通FS网络中关键路径最长，可以有多条。'],['ES/EF · Early Start/Finish','最早开始／完成时间，从0时刻向前推算。'],['LS/LF · Late Start/Finish','最晚开始／完成时间，从目标完工时点向后推算。'],['TF / FF · Total / Free Float','总浮动：不延误目标完工的时间余量；自由浮动：不延误紧后活动最早开始的余量。'],['FS / SS / FF / SF','完成—开始、开始—开始、完成—完成、开始—完成逻辑。滞后为正，提前为负；这里FF与自由浮动FF不同。'],['赶工 · Crashing','增加资源以缩短可压缩活动持续时间，关键路径变化后要重新检查全部路径。']
  ]},
  {id:'estimate',title:'估算 · 三点法',desc:'三角分布与β分布',point:'10.6.2',pages:[328,358,359],concepts:[
   ['O · Optimistic','最有利条件下的乐观估算。'],['M · Most Likely','正常条件下的最可能估算。'],['P · Pessimistic','最不利条件下的悲观估算。'],['期望估算','先辨认给定分布；三角等权，β型PERT给最可能值更高权重。']
  ]},
  {id:'risk',title:'风险 · EMV决策树',desc:'概率分支、净效益与选择',point:'15.6.2',pages:[470,471,472],concepts:[
   ['EMV · Expected Monetary Value','预期货币价值：按结果概率加权净损益，机会为正，损失为负。'],['决策节点／机会节点','决策节点选方案；机会节点互斥且穷尽的概率之和为1。'],['风险中性','若按期望净效益最大决策，须明确不另外考虑风险偏好。期望值不是确定收益。']
  ]},
  {id:'economics',title:'经济 · 时间价值与评价',desc:'利率、现金流、NPV、收益率、回收期',point:'21.1.2',pages:[622,623,624,625,626,627,628,629,630,631],concepts:[
   ['PV / FV · Present / Future Value','这里指资金现值／终值，不是挣值管理计划价值。'],['NPV · Net Present Value','净现值：所有净现金流折现到同一时点再相加。'],['NPVR · Net Present Value Ratio','净现值率：净现值除以投资现值，本模块按小数作答。'],['ROI · Return on Investment','总投资收益率：正常达产年或生产期平均息税前利润与总投资之比。'],['IRR · Internal Rate of Return','内部收益率：使净现值等于0的折现率；非常规现金流需另外分析。'],['静态／动态投资回收期','分别用未折现／经折现的累计净现金流确定收回投资时点。']
  ]},
  {id:'or',title:'运筹 · 优化与决策',desc:'规划、运输、指派、动态规划、图网络与博弈',point:'21.2.1',pages:[632,634,637,639,643,646,649,652],concepts:[
   ['线性规划','在线性约束形成的可行域内，最大化或最小化线性目标。'],['运输／指派','前者考虑供需量并最小化总运费；后者是一人一任务的一对一最优化。'],['DP · Dynamic Programming','动态规划：根据状态与阶段递推子问题最优值，再得到整体最优决策。'],['最短路径／MST · Minimum Spanning Tree','最短路径针对指定的起点和终点；最小生成树连接所有顶点、无环、总边权最小。'],['零和博弈／悔值','零和双方收益相反；悔值衡量该状态下所选方案相对最优方案的收益差距。']
  ]}
 ];
 const exercises=[];
 function add(id,topicId,title,point,conceptIds,generate){exercises.push({id,topicId,title,point,conceptIds:[...conceptIds,'point:'+point],generate});}
 function costBase(v){return {BAC:450+50*v,PV:180+20*v,EV:120+15*v,AC:175+25*v,ETCnew:275+21*v};}
 function costPrompt(d){return '一个设备可视化项目的状态日累计数据（万元）：完工预算 BAC='+d.BAC+'，计划价值 PV='+d.PV+'，挣值 EV='+d.EV+'，实际成本 AC='+d.AC+'。项目尚未完工。';}
 function costVars(d){return {...d,CPI:d.EV/d.AC,SPI:d.EV/d.PV};}
 add('evm','cost','挣值：四项指标与趋势','11.6.2',['cost.ev','cost.pv','cost.ac','cost.sv','cost.cv','cost.spi','cost.cpi'],v=>{
  const d=costBase(v);if(v%3===2){d.EV=d.PV+20+v;d.AC=d.EV-10-v;}if(v%3===0){d.EV=d.PV;d.AC=d.EV;}
  const {EV,PV,AC,CPI,SPI}=costVars(d),label=x=>x===1?'same':x>1?'better':'worse';
  return {prompt:costPrompt(d),hint:'SV=EV−PV；CV=EV−AC；SPI=EV/PV；CPI=EV/AC。先判方向再解释效率。',fields:[
   int('sv','进度偏差 SV',EV-PV,'万元'),int('cv','成本偏差 CV',EV-AC,'万元'),num('spi','进度绩效指数 SPI',SPI),num('cpi','成本绩效指数 CPI',CPI),
   ch('schedule','状态日的工作完成量',label(SPI),[['worse','少于计划'],['same','等于计划'],['better','多于计划']]),
   ch('cost','已完成工作成本表现',label(CPI),[['worse','超支'],['same','符合预算'],['better','节约']]),
   ch('critical','单凭SPI能否判断项目必然提前或延误完工？','no',[['yes','能'],['no','不能，还需分析关键路径']])
  ],steps:['SV = '+EV+' − '+PV+' = '+(EV-PV)+' 万元；CV = '+EV+' − '+AC+' = '+(EV-AC)+' 万元。','SPI = '+EV+'/'+PV+' ≈ '+fmt(SPI)+'；CPI = '+EV+'/'+AC+' ≈ '+fmt(CPI)+'。','SPI描述累计总工作量，不足以确认最终完工日期。还需审查关键路径和工期。']};
 });
 const forecasts=[
  ['forecast-budget','完工预测：恢复原预算费率','目前偏差来自已解决的一次性原因，有充分证据表明剩余工作按原预算费率完成。','budget','AC + (BAC − EV)',x=>x.AC+x.BAC-x.EV],
  ['forecast-cpi','完工预测：当前成本效率延续','预计累计成本效率不变，进度效率不会额外影响剩余成本。','cpi','BAC / CPI',x=>x.BAC/x.CPI],
  ['forecast-both','完工预测：成本与进度共同影响','进度压力显著影响后续成本，题设按 CPI×SPI 作为未来成本效率。','both','AC + (BAC − EV) / (CPI × SPI)',x=>x.AC+(x.BAC-x.EV)/(x.CPI*x.SPI)],
  ['forecast-new','完工预测：重新自下而上估算','剩余范围及执行方式已重新评估，原估算不再有效。给定重新估算的剩余成本。','new','AC + 自下而上的 ETC',x=>x.AC+x.ETCnew]
 ];
 const forecastOptions=forecasts.map(x=>[x[3],x[4]]);
 forecasts.forEach(([id,title,scene,method,formula,f])=>{
  add(id,'cost',title,'11.6.2',['cost.eac','cost.etc','cost.vac','cost.tcpi','cost.cpi','cost.spi'],v=>{
   const d=costBase(v),x=costVars(d),eac=f(x),etc=eac-x.AC,vac=x.BAC-eac,b=(x.BAC-x.EV)/(x.BAC-x.AC),e=(x.BAC-x.EV)/(eac-x.AC);
   return {prompt:costPrompt(d)+' '+scene+(method==='new'?' 重新估算的 ETC='+x.ETCnew+'万元。':'')+' 假定以上预测的EAC已批准为新目标，分别计算两种成本目标下的TCPI。中间值不提前舍入。',hint:'判断剩余工作按原预算、累计CPI、CPI×SPI还是新估算完成。ETC=EAC−AC；VAC=BAC−EAC；TCPI=(BAC−EV)/(目标总成本−AC)。',
    fields:[ch('formula','最符合题意的 EAC 预测式',method,forecastOptions),num('eac','EAC 完工估算',eac,'万元'),num('etc','ETC 完工尚需估算',etc,'万元'),num('vac','VAC 完工偏差',vac,'万元'),num('tcpi-b','以BAC为目标的 TCPI',b),num('tcpi-e','以获批EAC为目标的 TCPI',e)],
    steps:['CPI='+x.EV+'/'+x.AC+'≈'+fmt(x.CPI)+'，SPI='+x.EV+'/'+x.PV+'≈'+fmt(x.SPI)+'，剩余预算工作量为'+(x.BAC-x.EV)+'万元。计算保留中间精度。','按题意选 '+formula+'，得到 EAC≈'+fmt(eac)+'万元。','ETC=EAC−AC≈'+fmt(etc)+'；VAC=BAC−EAC≈'+fmt(vac)+' 万元。','TCPI(BAC)=('+x.BAC+'−'+x.EV+')/('+x.BAC+'−'+x.AC+')≈'+fmt(b)+'；TCPI(EAC)≈'+fmt(e)+'。','若还有工作而目标总成本不大于AC，可用余额已耗尽，不能把除零或负值理解为正常尚需效率。']};
  });
 });
 add('tcpi-impossible','cost','TCPI边界：目标资金已耗尽','11.6.2',['cost.tcpi','cost.bac','cost.eac'],v=>{
  const BAC=200+10*v,EV=BAC-(70+v),AC=BAC+(v%2===0?0:15),EAC=AC+100+v;return {prompt:'累计数据（万元）：BAC='+BAC+'、EV='+EV+'、AC='+AC+'。仍有工作，且完成剩余工作需正的实际成本。已批准新管理目标EAC='+EAC+'。',hint:'TCPI的分母表示目标允许的剩余资金，分母为零不能除，为负表示原目标已经超支。',fields:[ch('old','基于原BAC的TCPI应如何报告？','na',[['zero','0，没有压力'],['na','不可解释为正常尚需效率（目标耗尽或已超支）'],['one','1']]),num('new','基于已批准EAC的TCPI',(BAC-EV)/(EAC-AC))],steps:['剩余工作预算量='+(BAC-EV)+'；BAC−AC='+(BAC-AC)+'，不能把零或负可用余额当作可实现的成本效率。','以新目标计算TCPI=('+(BAC-EV)+')/('+(EAC-AC)+')≈'+fmt((BAC-EV)/(EAC-AC))+'。']};
 });
 // Activity list must be in topological order; FS without lag, start=0, target=earliest finish.
 function cpm(tasks){
  const nodes={};for(const t of tasks){const es=Math.max(0,...t.pred.map(p=>nodes[p].ef));nodes[t.id]={es,ef:es+t.d};}
  const end=Math.max(...Object.values(nodes).map(x=>x.ef));for(const t of [...tasks].reverse()){const s=tasks.filter(u=>u.pred.includes(t.id)),r=nodes[t.id];r.lf=Math.min(end,...s.map(u=>nodes[u.id].ls));r.ls=r.lf-t.d;r.tf=r.ls-r.es;r.ff=Math.min(end,...s.map(u=>nodes[u.id].es))-r.ef;}
  return {nodes,end};
 }
 add('cpm','schedule','活动网络：关键路径与浮动','10.7.2',['schedule.cpm','schedule.float','schedule.es','schedule.ef','schedule.ls','schedule.lf'],v=>{
  const s=v%4,d=Math.floor(v/4),tasks=[{id:'A',d:3+s,pred:[]},{id:'B',d:(v%2?4:1)+d,pred:['A']},{id:'C',d:(v%2?1:4)+d,pred:['A']},{id:'D',d:(v%2?4:2)+s,pred:['B']},{id:'E',d:(v%2?2:4)+s,pred:['C']},{id:'F',d:2+d,pred:['D','E']}],r=cpm(tasks),critical=v%2?'A-B-D-F':'A-C-E-F',noncritical=v%2?'C':'B';
  return {prompt:'全部为无时滞FS（完成—开始）关系，不考虑资源或日历限制。以0时刻为起点，目标完工时点为最早完工日期。计算各活动时标及浮动（工作日）。',
   tables:[tab('活动网络表',['活动','紧前活动','持续时间(天)'],tasks.map(t=>[t.id,t.pred.join('、')||'无',t.d]))],
   diagram:{nodes:tasks.map(t=>({id:t.id,value:t.d+'天'})),edges:tasks.flatMap(t=>t.pred.map(p=>[p,t.id])),levels:[['A'],['B','C'],['D','E'],['F']]},
   hint:'正推 ES=max(紧前EF)，EF=ES+工期；反推 LF=min(紧后LS)，LS=LF−工期；TF=LS−ES；FF=min(紧后ES)−EF。末活动以项目结束时刻代替紧后ES。',
   fields:[int('duration','项目最短工期',r.end,'天'),txt('path','关键路径（用 → / - / 空格分隔活动）',critical),...tasks.flatMap(t=>['es','ef','ls','lf','tf','ff'].map(k=>({...int(t.id+'-'+k,t.id+' · '+k.toUpperCase(),r.nodes[t.id][k],'天'),group:t.id})))],
   steps:['正推 ES/EF：'+tasks.map(t=>t.id+'='+r.nodes[t.id].es+'/'+r.nodes[t.id].ef).join('；')+'。','反推 LS/LF：'+tasks.map(t=>t.id+'='+r.nodes[t.id].ls+'/'+r.nodes[t.id].lf).join('；')+'。','TF/FF：'+tasks.map(t=>t.id+'='+r.nodes[t.id].tf+'/'+r.nodes[t.id].ff).join('；')+'。','关键路径 '+critical.replace(/-/g,'→')+'，工期'+r.end+'天。'+noncritical+'有总浮动但其后续活动紧随开工，自由浮动为0。']};
 });
 add('mixed-dependencies','schedule','混合依赖、提前量与滞后量','10.5.2',['schedule.dependencies','schedule.leadlag'],v=>{
  const a=6+v%4,b=4+v%3,c=5+v%4,d=3+v%2,ss=2+v%2,lag=1+v%2,B=ss,C=Math.max(0,a-lag-c,B+b-1),D=Math.max(0,C+c+lag,B+b);
  return {prompt:'以0时刻为起点（最早开始不小于0），忽略资源限制。负时滞为提前量；满足所有逻辑约束的最早时点，完成D即项目完工。',
   tables:[tab('持续时间及依赖',['活动','工期(天)','逻辑限制'],[['A',a,'无'],['B',b,'A→B SS+'+ss],['C',c,'A→C FF−'+lag+'；B→C FS−1'],['D',d,'C→D FS+'+lag+'；B→D FS+0']])],
   hint:'SS：紧后开始≥紧前开始+滞后；FS：紧后开始≥紧前完成+滞后；FF：紧后完成≥紧前完成+滞后，减去紧后工期求开始。取所有约束最大值。',
   fields:[int('b-es','B 最早开始',B,'天'),int('c-es','C 最早开始',C,'天'),int('c-ef','C 最早完成',C+c,'天'),int('d-es','D 最早开始',D,'天'),int('finish','项目最早完成',D+d,'天')],
   steps:['A结束='+a+'；B按SS在'+B+'时刻开始，'+(B+b)+'时刻完成。','C的FF要求ES≥'+a+'−'+lag+'−'+c+'；FS要求ES≥'+(B+b)+'−1；ES='+C+'、EF='+(C+c)+'。','D的ES=max('+(C+c)+'+'+lag+','+(B+b)+')='+D+'，EF='+(D+d)+'。']};
 });
 add('crash','schedule','赶工：压缩两条竞争路径','10.7.2',['schedule.crash','schedule.cpm'],v=>{
  const a=5+v%3,b=3,c=4+v%3,d=3,k=10+v,plans=[];
  for(let x=0;x<=2;x++)for(let y=0;y<=1;y++)for(let z=0;z<=2;z++)for(let w=0;w<=1;w++){const days=Math.max(a+b-x-y,c+d-z-w),cost=x*(20+k)+y*(35+k)+z*(18+k)+w*(33+k);if(days<=a+b-2)plans.push({x,y,z,w,days,cost});}plans.sort((a,b)=>a.cost-b.cost);const best=plans[0];
  return {prompt:'两条独立路径 A→B 与 C→D 汇聚到项目终点，均为FS无时滞。正常工期'+(a+b)+'天，目标提前2天。在赶工上限内求额外直接成本最低的整数天方案；其他成本无变化。',
   tables:[tab('赶工选项',['活动','正常工期(天)','最多压缩(天)','每天增加成本(千元)'],[['A',a,2,20+k],['B',b,1,35+k],['C',c,2,18+k],['D',d,1,33+k]])],
   hint:'目标为最长路径缩短2天。计算每条路径各需缩短多少；当两条路径都关键时，必须同时控制。',
   fields:[int('a','A 压缩天数',best.x,'天'),int('b','B 压缩天数',best.y,'天'),int('c','C 压缩天数',best.z,'天'),int('d','D 压缩天数',best.w,'天'),int('cost','最少增加成本',best.cost,'千元'),int('duration','新工期',best.days,'天')],
   steps:['原路径长A→B='+(a+b)+'天，C→D='+(c+d)+'天；目标'+(a+b-2)+'天，因此分别至少缩短2天和1天。','A每单位压缩费用低于B且可压缩2天；C比D便宜且可压缩至少1天。所以A缩短'+best.x+'天、C缩短'+best.z+'天。','增加成本='+best.x+'×'+(20+k)+' + '+best.z+'×'+(18+k)+'='+best.cost+'千元。新工期'+best.days+'天。']};
 });
 function threePoint(v,unit,k){const o=(3+v%3)*k,m=(6+v%4)*k,p=(15+v%5)*k;return {prompt:'某项工作乐观、最可能与悲观的估算分别为O='+o+'、M='+m+'、P='+p+unit+'。给定三角分布和β分布两种假设，分别求期望值。',hint:'三角分布：(O+M+P)/3；β型PERT：(O+4M+P)/6。不能混用。',fields:[num('triangle','三角分布期望值',(o+m+p)/3,unit),num('beta','β分布期望值',(o+4*m+p)/6,unit)],steps:['三角分布 = ('+o+'+'+m+'+'+p+')/3≈'+fmt((o+m+p)/3)+unit+'。','β分布 = ('+o+'+4×'+m+'+'+p+')/6≈'+fmt((o+4*m+p)/6)+unit+'。','β型PERT强调最可能值，但期望值不是项目承诺值。']};}
 add('three-point-time','estimate','三点估算 · 工期','10.6.2',['estimate.triangle','estimate.beta'],v=>threePoint(v,'天',1));
 add('three-point-cost','estimate','三点估算 · 成本','11.4.2',['estimate.triangle','estimate.beta'],v=>threePoint(v,'万元',5));
 add('emv','risk','决策树 · 两种部署策略','15.6.2',['risk.emv','risk.decision-tree'],v=>{
  const p=(50+5*(v%6))/100,q=(30+5*(v%5))/100,cA=60+v,cB=30+2*v,aG=210+3*v,aB=-60-v,bG=150+v,bB=20+v,a=p*aG+(1-p)*aB-cA,b=q*bG+(1-q)*bB-cB;
  return {prompt:'团队考虑两种部署策略。表中结果为扣除固定初始费用前的损益，损失为负；每方案成功和不理想为互斥穷尽结果。按风险中性的期望净货币价值最大原则作答（万元）。',
   tables:[tab('决策树分支',['方案','固定初始费用','成功概率','成功结果','不理想概率','不理想结果'],[['A',cA,fmt(p*100)+'%',aG,fmt(100*(1-p))+'%',aB],['B',cB,fmt(q*100)+'%',bG,fmt(100*(1-q))+'%',bB]])],
   hint:'计算分支净损益并按概率加权；固定初始费用无论结果均发生，每方案只减一次。',
   fields:[num('a','方案A 净EMV',a,'万元'),num('b','方案B 净EMV',b,'万元'),ch('plan','按题设原则选择',Math.abs(a-b)<1e-8?'tie':a>b?'a':'b',[['a','方案A'],['b','方案B'],['tie','两者期望相同']])],
   steps:['A='+fmt(p)+'×('+aG+'−'+cA+')+'+fmt(1-p)+'×('+aB+'−'+cA+')='+fmt(a)+'万元。','B='+fmt(q)+'×('+bG+'−'+cB+')+'+fmt(1-q)+'×('+bB+'−'+cB+')='+fmt(b)+'万元。','在风险中性条件下比较净EMV；另有风险偏好或现金约束时不能仅凭EMV决策。']};
 });
 const npv=(cash,r)=>sum(cash.map((c,t)=>c/(1+r)**t));
 add('interest','economics','单利、复利与现值','21.1.1',['economics.time-value'],v=>{
  const P=160+20*v,r=(4+v%6)/100,n=2+v%4,F=300+15*v;
  return {prompt:'现在的建设资金为'+P+'万元，年利率'+fmt(100*r)+'%（每年结算一次），共'+n+'年。另需在第'+n+'年末支付'+F+'万元，以同一利率按复利折现。假定无中途收支及手续费。',
   hint:'单利终值P(1+in)；复利终值P(1+i)^n；复利现值F/(1+i)^n。',
   fields:[num('simple','单利终值',P*(1+r*n),'万元'),num('compound','复利终值',P*(1+r)**n,'万元'),num('pv','未来支付的复利现值',F/(1+r)**n,'万元')],
   steps:['年利率小数='+fmt(r)+'。单利终值='+P+'×(1+'+fmt(r)+'×'+n+')。','复利终值='+P+'×(1+'+fmt(r)+')^'+n+'。','现值='+F+'/(1+'+fmt(r)+')^'+n+'。前三个答案时点分别为期末、期末、期初。']};
 });
 add('npv','economics','NPV、NPVR与投资收益率','21.1.2',['economics.npv','economics.npvr','economics.roi'],v=>{
  const I=(v%3===0?520:320)+10*v,r=(7+v%5)/100,Y=92+5*v,X=30+v,profit=45+3*v,base=15,cash=[-I,Y,Y-X,Y,Y,Y+10],pvInv=I+X/(1+r)**2,N=npv(cash,r),roi=100*profit/(I+X);
  return {prompt:'第0时点投入'+I+'万元，第2年末追加投资'+X+'万元。寿命期5年，各年末净经营现金流见表，无残值或其他现金流。折现率'+fmt(100*r)+'%。正常达产年的息税前利润（EBIT）='+profit+'万元，总投资（不折现）为两次投资合计；ROI基准'+base+'%。',
   tables:[tab('现金流量（万元）',['时点',0,1,2,3,4,5],[['投资现金流',-I,0,-X,0,0,0],['净经营现金流',0,Y,Y,Y,Y,Y+10]])],
   hint:'净现金流=投资现金流+净经营现金流；NPV=Σ各年净现金流/(1+i)^t；NPVR=NPV/投资现值；ROI=EBIT/总投资×100%。',
   fields:[...cash.slice(1).map((c,j)=>num('pv'+(j+1),'第'+(j+1)+'年净现金流现值',c/(1+r)**(j+1),'万元')),num('npv','NPV 净现值',N,'万元'),num('npvr','NPVR 净现值率（小数）',N/pvInv),ch('npv-accept','仅按NPV原则判断',N>=0?'yes':'no',yesNo),num('roi','ROI 总投资收益率（百分数数值，如20）',roi,'%'),ch('roi-accept','仅按ROI与基准比较',roi>=base?'yes':'no',yesNo)],
   steps:['各年净现金流='+cash.join('、')+'万元；逐年现值='+cash.map((c,t)=>fmt(c/(1+r)**t)).join('、')+'万元。','NPV≈'+fmt(N)+'万元；投资现值='+I+'+'+X+'/(1+'+fmt(r)+')²≈'+fmt(pvInv)+'万元；NPVR≈'+fmt(N/pvInv)+'。','ROI='+profit+'/('+I+'+'+X+')×100%≈'+fmt(roi)+'%；分别根据题设各自判据判断，不将ROI等同于IRR。']};
 });
 function payback(cash,r){let acc=cash[0];for(let j=1;j<cash.length;j++){const x=cash[j]/(1+r)**j;if(acc+x>=0)return j-1-acc/x;acc+=x;}return null;}
 add('payback','economics','静态与动态投资回收期','21.1.2',['economics.payback','economics.npv'],v=>{
  const I=(v%3===0?390:260)+9*v,Y=105+4*v,r=(5+v%6)/100,cash=[-I,...Array(6).fill(Y)],p0=payback(cash,0),p1=payback(cash,r),limit=3;
  return {prompt:'0时点初始投资'+I+'万元，其后6年每个年末净现金流'+Y+'万元。静态、动态回收期均用教材常见年内线性插值；折现率'+fmt(100*r)+'%，动态基准回收期'+limit+'年。',
   hint:'累计净现金流，首次由负变为非负的年份：上年累计值绝对值÷当年净现金流再加整年数。动态法各年净流入先折现。',
   fields:[num('static','静态投资回收期',p0,'年'),num('dynamic','动态投资回收期',p1,'年'),ch('accept','仅按动态回收期判断',p1<=limit?'yes':'no',yesNo)],
   steps:['静态：初始投入后每年收回'+Y+'万元，回收期='+I+'/'+Y+'≈'+fmt(p0)+'年。','第1–6年折现净流入='+cash.slice(1).map((c,j)=>fmt(c/(1+r)**(j+1))).join('、')+'万元。','第'+Math.ceil(p1)+'年首次累计为非负，插值得'+fmt(p1)+'年。回收期不代表寿命期现金净收益最大。']};
 });
 function irr(cash){let lo=0,hi=1;while(npv(cash,hi)>0&&hi<64)hi*=2;for(let j=0;j<80;j++){const m=(lo+hi)/2;if(npv(cash,m)>0)lo=m;else hi=m;}return (lo+hi)/2;}
 add('irr','economics','IRR · 内部收益率与判断','21.1.2',['economics.irr','economics.npv'],v=>{
  const c1=130+5*v,c2=150+7*v,I=v%3===0?c1+c2-5:220+10*v,r0=(8+v%5)/100,cash=[-I,c1,c2],r=irr(cash);
  return {prompt:'初始投入'+I+'万元，随后两年末分别产生净现金流入'+c1+'、'+c2+'万元，其他收支为0。基准收益率'+fmt(100*r0)+'%；按常规现金流IRR规则判断，可试算（百分数数值保留两位）。',
   hint:'令净现值 −I+C1/(1+r)+C2/(1+r)²=0。设x=1+r，求二次方程正根；也可二分试算。',
   fields:[num('npv-base','按基准收益率的 NPV',npv(cash,r0),'万元'),num('irr','IRR（百分数数值，如12.34）',100*r,'%'),ch('accept','比较IRR与基准收益率',r>=r0?'yes':'no',yesNo)],
   steps:['基准NPV=−'+I+'+'+c1+'/(1+'+fmt(r0)+')+'+c2+'/(1+'+fmt(r0)+')²≈'+fmt(npv(cash,r0))+'万元。','设 x=1+r，有 '+I+'x²−'+c1+'x−'+c2+'=0，取x>0的根；IRR≈'+fmt(100*r)+'%。','本题初始支出之后只有正现金流，对r>−1，NPV严格下降；非常规现金流不可照搬。']};
 });
 add('linear','or','线性规划 · 资源约束与最优顶点','21.2.1',['or.linear-programming'],v=>{
  const A=5+v%4,B=7+v%5,C=A+B-(2+v%3),p=v%2===0?4:6,q=v%2===0?7:3;
  const vertices=[[0,0],[A,0],[A,C-A],[C-B,B],[0,B]], z=([x,y])=>p*x+q*y,best=vertices.reduce((a,b)=>z(a)>z(b)?a:b);
  return {prompt:'工厂安排两种可连续分割的试制任务 X、Y，数量 x,y≥0。资源要求 x≤'+A+'，y≤'+B+'，x+y≤'+C+'。每单位任务净价值分别为'+p+'和'+q+'（千元），求最大总价值及最优产量。',
   hint:'目标 Z='+p+'x+'+q+'y。求可行域边界交点，逐个代入；有界非空多边形内线性目标至少在一个顶点达到最优。',
   fields:[int('x','最优 x',best[0],'单位'),int('y','最优 y',best[1],'单位'),int('z','最大净价值',z(best),'千元')],
   steps:['可行顶点：'+vertices.map(x=>'('+x.join(',')+')').join('，')+'。','各顶点目标值：'+vertices.map(z).join('、')+'。','选择 ('+best.join(',')+')，最大价值='+z(best)+'千元。不存在负数量，所有资源约束满足。']};
 });
 add('transport','or','运输问题 · 平衡供需及最小运费','21.2.2',['or.transport'],v=>{
  const s1=9+v,s2=12+v%5,d1=8+v%6,d2=s1+s2-d1,C=v%2===0?[[4,9],[8,3]]:[[9,4],[3,8]],lo=Math.max(0,d1-s2),hi=Math.min(s1,d1);
  const plan=x=>[x,s1-x,d1-x,s2-d1+x],z=a=>a[0]*C[0][0]+a[1]*C[0][1]+a[2]*C[1][0]+a[3]*C[1][1],loA=plan(lo),hiA=plan(hi),best=z(loA)<z(hiA)?loA:hiA;
  return {prompt:'两个仓库向两个工位配送整数批零件，供应恰好等于需求，所有供需均必须满足。给出单位运输成本与供需量，求最低总成本的完整分配。',
   tables:[tab('运输成本、供需',['仓库','工位1 (元/批)','工位2 (元/批)','供应(批)'],[['A',...C[0],s1],['B',...C[1],s2],['需求(批)',d1,d2,s1+s2]])],
   hint:'设A→1的运输量为x，根据供需可唯一表示另外三个量；求可行区间后比较线性目标函数在两端点的值。',
   fields:[int('a1','A→1',best[0],'批'),int('a2','A→2',best[1],'批'),int('b1','B→1',best[2],'批'),int('b2','B→2',best[3],'批'),int('cost','最少总运费',z(best),'元')],
   steps:['设A→1=x，则A→2='+s1+'−x，B→1='+d1+'−x，B→2='+s2+'−'+d1+'+x。','四项均非负，故 '+lo+'≤x≤'+hi+'。端点运输方案分别为 '+loA.join('、')+' 和 '+hiA.join('、')+'。','两端运费='+z(loA)+'、'+z(hiA)+'元；取较低端点，分配 '+best.join('、')+' 批，成本='+z(best)+'元。']};
 });
 const permutations=xs=>!xs.length?[[]]:xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>j!==i)).map(p=>[x,...p]));
 add('assignment','or','指派问题 · 一对一任务匹配','21.2.3',['or.assignment'],v=>{
  const perm=permutations([0,1,2])[(v-1)%6],off=Math.floor((v-1)/6),C=perm.map((x,i)=>[0,1,2].map(j=>j===x?4+i+off:12+v%4+((i+j)%3)));
  const ranked=permutations([0,1,2]).map(p=>({p,c:sum(p.map((j,i)=>C[i][j]))})).sort((a,b)=>a.c-b.c),best=ranked[0],opts=[['1','任务1'],['2','任务2'],['3','任务3']];
  return {prompt:'三位工程师分别承担一项不同工作；每人完成每项工作的耗时如下，要求各项工作都恰好被安排一人。求总耗时之和最小的指派方案（不求并行完成工期）。',
   tables:[tab('耗时矩阵',['工程师','任务1(小时)','任务2(小时)','任务3(小时)'],C.map((x,i)=>[String.fromCharCode(65+i),...x]))],
   hint:'小规模指派可验证全部3!=6种一对一分配；每个任务只允许出现一次。大规模可用匈牙利算法。',
   fields:[...best.p.map((j,i)=>ch('person'+i,'工程师'+String.fromCharCode(65+i)+'负责',String(j+1),opts)),int('cost','最低总耗时',best.c,'小时')],
   steps:['枚举6种（按A/B/C依次承担的任务）：'+ranked.map(x=>x.p.map(j=>j+1).join('')+'→'+x.c+'小时').join('；')+'。','最优指派='+best.p.map(j=>j+1).join('、')+'，最低总耗时 '+best.c+'小时。']};
 });
 add('allocation','or','动态规划 · 有限资源分配','21.2.4',['or.dynamic-programming'],v=>{
  const capacity=4+v%3,base=v%4,inc=[[20+base,12+base,5+base,2,1,0],[17+base,10+base,4+base,1,0,0],[15+base,8+base,3+base,1,0,0]],gain=inc.map(x=>[0,...x.map((_,j)=>sum(x.slice(0,j+1)))]);
  // DP(k,s) gives best value when exactly s units allocated to first k projects.
  let states=Array.from({length:capacity+1},(_,s)=>s===0?{value:0,alloc:[]}:null),layers=[];
  for(let k=0;k<3;k++){
   states=Array.from({length:capacity+1},(_,s)=>{
    let best=null;for(let x=0;x<=s;x++){const prev=states[s-x];if(!prev)continue;const value=prev.value+gain[k][x];if(!best||value>best.value)best={value,alloc:[...prev.alloc,x]};}
    return best;
   });layers.push(states.map(x=>x.value));
  }
  const best=states[capacity];
  return {prompt:'现有'+capacity+'个不可分割的投资单位，必须全部分配给A/B/C三个独立项目。各项目收益与分配量关系见表，总收益相加，求最大值。',
   tables:[tab('累计收益表（千元）',['项目',...Array.from({length:capacity+1},(_,i)=>i+'份')],gain.map((gs,i)=>[String.fromCharCode(65+i),...gs.slice(0,capacity+1)]))],
   hint:'设f(k,s)为前k个项目恰好分配s份的最高收益，f(k,s)=max_{0≤x≤s}(f(k−1,s−x)+g_k(x))。记录实现最优值的分配。',
   fields:[...best.alloc.map((x,i)=>int('p'+i,'项目'+String.fromCharCode(65+i)+'分配量',x,'份')),int('value','最大总收益',best.value,'千元')],
   steps:['以f(0,0)=0为起点，f(0,s>0)为不可行。逐个项目更新，每个阶段按总资源0…'+capacity+'份计算。','三层最优值分别为：'+layers.map((x,k)=>String.fromCharCode(65+k)+'：'+x.join('、')).join('；')+'。','回溯得到各项目资源 '+best.alloc.join('、')+'，总收益 '+best.value+'千元。']};
 });
 const shortest=(nodes,edges,start)=>{const dist=Object.fromEntries(nodes.map(x=>[x,x===start?0:Infinity])),paths={[start]:[start]},done=new Set();while(done.size<nodes.length){const node=nodes.filter(x=>!done.has(x)).sort((a,b)=>dist[a]-dist[b])[0];if(!Number.isFinite(dist[node]))break;done.add(node);for(const [a,b,w] of edges){if(a===node&&dist[a]+w<dist[b]){dist[b]=dist[a]+w;paths[b]=[...paths[a],b];}}}return {dist,paths};};
 add('shortest','or','图网络 · 指定起终点最短路径','21.2.5',['or.shortest-path'],v=>{
  const k=v%4,off=Math.floor(v/4),nodes=['A','B','C','D','E'],edges=[['A','B',2+k],['A','C',5+k],['B','C',1],['B','D',6+off],['C','D',2+off],['C','E',7+off],['D','E',1]],r=shortest(nodes,edges,'A');
  return {prompt:'某数据调度网络为有向图，表中只允许沿所列方向通行，边权为非负延迟。求源A到各节点最短距离，以及到E的最短路线。',
   tables:[tab('有向边',['起点','终点','延迟(ms)'],edges)],
   hint:'Dijkstra：从已知最短距离最小的未确定节点出发，更新可达后继；重复直至目标确定。',
   fields:[...nodes.slice(1).map(n=>int('distance-'+n,'A→'+n+' 最短延迟',r.dist[n],'ms')),txt('path','A到E最短路径（→、- 或空格分隔）',r.paths.E.join('-'))],
   steps:['A=0；先确定B='+r.dist.B+'，由B到C可更新为'+r.dist.C+'。','由C更新D='+r.dist.D+'；再由D更新E='+r.dist.E+'。','回溯前驱 '+r.paths.E.join('→')+'，总延迟'+r.dist.E+'ms。']};
 });
 function mst(nodes,edges){const parent=Object.fromEntries(nodes.map(x=>[x,x]));const find=x=>parent[x]===x?x:find(parent[x]),chosen=[];for(const [a,b,w] of [...edges].sort((x,y)=>x[2]-y[2])){const u=find(a),v=find(b);if(u!==v){parent[v]=u;chosen.push([a,b,w]);}if(chosen.length===nodes.length-1)break;}return {chosen,value:sum(chosen.map(x=>x[2]))};}
 add('mst','or','图网络 · 最小生成树','21.2.5',['or.minimum-spanning-tree'],v=>{
  const k=v-1,nodes=['A','B','C','D','E'],edges=[['A','B',1+k],['A','C',7+k],['B','C',3+k],['B','D',8+k],['C','D',2+k],['C','E',9+k],['D','E',4+k]],r=mst(nodes,edges),chosen=r.chosen.map(x=>x[0]+x[1]);
  return {prompt:'园区的5个机房需要连成一个无环的互通网络。可选无向线路及成本如下。求最低总布线成本，并判断各线路是否选中。',
   tables:[tab('无向边',['端点1','端点2','成本(千元)'],edges)],
   hint:'Kruskal：按边权升序，遇到形成环的边跳过；直到连接全部节点。5个节点的树应有4条边。',
   fields:[...edges.map(([a,b])=>ch('edge-'+a+b,'线路 '+a+'—'+b,chosen.includes(a+b)?'yes':'no',[['yes','选中'],['no','不选']])),int('value','最小总成本',r.value,'千元')],
   steps:['边权升序为 '+[...edges].sort((a,b)=>a[2]-b[2]).map(x=>x[0]+x[1]+'('+x[2]+')').join('、')+'。','依次合并不同连通分量，选中 '+chosen.join('、')+'，恰好4条边连通5个机房。','成本='+r.chosen.map(x=>x[2]).join('+')+'='+r.value+'千元。注意这不是只求某一对节点的最短路径。']};
 });
 add('game','or','零和博弈 · 最大最小与最小最大','21.2.6',['or.game'],v=>{
  const k=v-6,M=[[4+k,1+k,5+k],[6+k,3+k,8+k],[2+k,-2+k,7+k]],rowMins=M.map(row=>Math.min(...row)),colMax=M[0].map((_,i)=>Math.max(...M.map(row=>row[i]))),lower=Math.max(...rowMins),upper=Math.min(...colMax),r=rowMins.indexOf(lower),c=colMax.indexOf(upper);
  return {prompt:'双方同时选策略，矩阵给出甲方收益，乙方收益为相反数。甲希望最大化自己的最坏收益，乙希望限制甲的最大收益。求双方纯策略与博弈值。',
   tables:[tab('甲方收益矩阵',['甲＼乙','B1','B2','B3'],M.map((x,i)=>['A'+(i+1),...x]))],
   hint:'甲求每行最小值再取最大，乙求每列最大值再取最小。上下限相等时存在纯策略鞍点。',
   fields:[...rowMins.map((x,i)=>int('row'+i,'A'+(i+1)+' 行最小值',x)),...colMax.map((x,i)=>int('col'+i,'B'+(i+1)+' 列最大值',x)),ch('a','甲的稳妥策略','A'+(r+1),['A1','A2','A3'].map(x=>[x,x])),ch('b','乙的稳妥策略','B'+(c+1),['B1','B2','B3'].map(x=>[x,x])),int('value','博弈值',lower)],
   steps:['各行最小值='+rowMins.join('、')+'；最大下界='+lower+'。','各列最大值='+colMax.join('、')+'；最小上界='+upper+'。','上下界相同，存在鞍点(A'+(r+1)+',B'+(c+1)+')，甲的收益='+lower+'。']};
 });
 add('regret','or','不确定型决策 · 最小最大悔值','21.2.7',['or.regret'],v=>{
  const k=v-1,scale=1+Math.floor((v-1)/3),raw=[[45,45,45],[20,72,72],[-8,49,100]],M=[0,1,2].map(i=>raw[(i+v)%3].map(x=>scale*x+k)),max=M[0].map((_,i)=>Math.max(...M.map(row=>row[i]))),reg=M.map(row=>row.map((x,i)=>max[i]-x)),worst=reg.map(x=>Math.max(...x)),best=worst.indexOf(Math.min(...worst));
  return {prompt:'三种不确定的市场状态，发生概率未知；各方案的原创新收益（千元）见表。按最小最大悔值法，先逐状态生成悔值，再选择最大悔值最低的方案。',
   tables:[tab('收益矩阵',['方案','状态Ⅰ','状态Ⅱ','状态Ⅲ'],M.map((x,i)=>[String.fromCharCode(65+i),...x]))],
   hint:'各状态取收益最大值，减去该状态每个方案的收益，得到非负悔值；求各方案的最大悔值，再选其中最小。',
   fields:[...worst.map((x,i)=>int('regret'+i,'方案'+String.fromCharCode(65+i)+'最大悔值',x,'千元')),ch('plan','最小最大悔值方案',String.fromCharCode(65+best),['A','B','C'].map(x=>[x,'方案'+x]))],
   steps:['各列最大收益='+max.join('、')+'。','悔值矩阵逐行为 '+reg.map(x=>'('+x.join('、')+')').join('；')+'。','各行最大悔值='+worst.join('、')+'；应选方案'+String.fromCharCode(65+best)+'。题干未给概率，因此不是期望收益最大法。']};
 });
 const pointsPages={'10.5.2':[322,323,324],'10.6.2':[328],'10.7.2':[333,334,336],'11.4.2':[358,359],'11.6.2':[365,366,367,368,369,370],'15.6.2':[470,471,472],'21.1.1':[622,623,624],'21.1.2':[625,626,627,628,629,630,631],'21.2.1':[632,633,634],'21.2.2':[634,635,636],'21.2.3':[636,637,638],'21.2.4':[639,640,641,642],'21.2.5':[643,644,645,646],'21.2.6':[646,647,648],'21.2.7':[649,650,651,652,653]};
 function get(id,variant=1){
  const meta=exercises.find(e=>e.id===id);
  if(!meta||!Number.isInteger(variant)||variant<1||variant>variants)return null;
  const {generate,...m}=meta;
  return {...m,variant,revision:1,tables:[],pages:pointsPages[m.point],...generate(variant)};
 }
 function normPath(x){return String(x).trim().toUpperCase().replace(/[\s\-→－—,，、>]+/g,'');}
 function parseNumber(x){
  const t=String(x).trim().replace(/−/g,'-').replace(/＋/g,'+').replace(/．/g,'.').replace(/[０-９]/g,c=>String(c.charCodeAt(0)-0xFF10));
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(t))return null;
  const n=Number(t);return Number.isFinite(n)?n:null;
 }
 function formatAnswer(f){if(f.type==='choice')return f.options.find(o=>o.value===f.answer)?.label||f.answer;if(f.type==='text')return f.answer;return Number(f.answer).toFixed(f.decimals)+(f.unit?' '+f.unit:'');}
 function grade(f,input){if(input===undefined||input===null||!String(input).trim())return {valid:false,correct:false};if(f.type==='choice'){const valid=f.options.some(o=>o.value===String(input));return {valid,correct:valid&&String(input)===f.answer};}if(f.type==='text'){return {valid:/^[a-zA-Z\s→－—\-,，、>]+$/.test(String(input)),correct:f.accepted.some(a=>normPath(a)===normPath(input))};}const n=parseNumber(input);return {valid:n!==null,correct:n!==null&&Math.abs(n-f.answer)<=f.tolerance};}
 return {topics,exercises:exercises.map(({generate,...rest})=>rest),variants,get,grade,formatAnswer,algorithms:{cpm,npv,payback,irr,shortest,mst}};
});
