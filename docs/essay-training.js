/* Essay training. No draft, version, paragraph notes or timer are sent over the network. */
(function (global) {
  'use strict';
  // Subquestion decomposition, derived from the site's 19 prompt summaries; these are teaching rubrics,
  // NOT an official examination paper or scoring standard.
  const rubric = {
    '26b': [
      ['说明政策适用范围','定位服务对象、提供方与数据使用环节；根据事实判断是否适用，区分内部使用与向境内公众提供服务。'],
      ['解释 AI 项目的风险管理过程','按规划、识别、定性/定量分析、规划应对、实施和监督建立过程链；用真实工作记录说明依据。'],
      ['提出三项典型风险及应对','列出三项不同的风险，逐项写清成因、触发条件、影响、措施、责任人和复核方法。']
    ],
    '26a': [
      ['说明数据质量的评价方法和维度','区分直接、间接评价；结合数据场景解释维度及参照来源，不能以一致性替代准确性。'],
      ['解释三个质量管理过程的输入输出','按规划质量管理、管理质量、控制质量分段；分别举例输入依据、活动与输出证据。'],
      ['设计三项准确性指标及算法','每项明确数据对象、可靠参照、分子、分母、口径和不可核验样本处理；不得杜撰实测结果。']
    ],
    '25b': [
      ['说明不确定性绩效域的预期成效','结合所述交付物说明未知事项、风险、模糊性、复杂性及应追求的成效。'],
      ['联系另外七个绩效域','逐一关联干系人、团队、开发方法与生命周期、规划、项目工作、交付、度量；指出相互影响与具体决策。'],
      ['提出应对办法','为关键未知事项列出获得信息或应对的措施、责任人、检查结果，以及据此调整的决定。']
    ],
    '25a': [
      ['解释交付绩效域关注点','围绕价值、可交付物和质量联系本项目；明确成果合格与业务价值的区别。'],
      ['分析五个过程组的协作目标','分别讨论启动、规划、执行、监控、收尾；指出协作主体、绩效域和具体目标，不当作生命周期五阶段。'],
      ['设计各组交付度量','至少逐组列指标、统计口径、数据来源及责任人，说明如何据此判断成效。']
    ],
    '24b': [
      ['说明成本基准怎样建立','从活动估算到工作包、储备、按时间分配的已批准预算；区别成本基准与项目预算。'],
      ['解释累计成本 S 曲线','图示中明确时间、累计成本、单位、图例与检查点；正文根据同一口径分析。'],
      ['说明成本控制','在相同时点比较 PV、EV、AC；结合偏差和原因提出纠偏、变更及检查动作。']
    ],
    '24a': [
      ['解释进度管理计划与过程成果','交代进度管理规则、活动清单、依赖、持续时间、计划与基准之间的联系。'],
      ['说明进度控制','写明检查时点、偏差判断、关键路径影响、处理选择、审批与复核证据。'],
      ['解释资源优化','选取具体资源冲突，比较资源平衡与资源平滑，指出浮动时间、关键路径及调整影响。']
    ],
    '23d': [
      ['交代资源管理过程','按规划、估算、获取资源、建设团队、管理团队、控制资源说明各自职责和产出。'],
      ['比较人员资源与实物资源','在同一活动内比较获取、管理和控制方式；人员体现技能、可用性和反馈，实物体现数量、占用与归还。'],
      ['结合项目给出证据','用责任或资源对照记录展示结果与后续调整，避免混淆团队管理与实物控制。']
    ],
    '23c': [
      ['解释合同管理工作','按签订、履行、变更、档案和违约索赔说明具体工作及依据。'],
      ['列明所述项目的主要合同约定','关联对象、交付日期、验收依据、付款条件、变更及争议处理，保证条款与实际里程碑一致。']
    ],
    '23b': [
      ['解释项目工作绩效域要点','说明过程、制约因素、工作与能力、沟通参与、实物资源、采购、新工作与变更、学习改进。'],
      ['选择最需管理的事项并说明做法与体会','从实际瓶颈出发，说明依据、工作方式调整、效果检查及后续改进，而非单纯人员绩效打分。']
    ],
    '23a': [
      ['说明干系人管理过程与做法','选取实际干系人，说明识别、规划参与、管理参与和监督参与的活动及证据。'],
      ['分析干系人参与度评估矩阵','区分当前与期望的参与状态，引用事实说明差距与行动；不是权力和利益矩阵。'],
      ['验证参与策略','写清针对差距的沟通/参与措施、责任人、复查时点和调整结果。']
    ],
    '23s': [
      ['具体说明风险识别与应对','结合一个真实或脱敏风险，分清原因、未来事件和后果，选择适当策略并论证。'],
      ['展示风险登记册逐步完善','使用同一风险编号，展示识别、分析、规划应对、实施、监督时字段/状态的变化，不提前填报结果。']
    ],
    '22b': [
      ['说明质量各过程','分别说明各过程目的、角色、活动及成果；旧题“质量保证”与第四版管理质量对照。'],
      ['展开质量保证实践','以真实过程检查说明对象、依据、发现、改进和复查，区别于成果检验。'],
      ['设计 QA 核对单','有检查对象、通过条件、记录位置、责任人、结果/复查安排，表格与正文一致。']
    ],
    '22a': [
      ['比较干系人、沟通及需求管理','明确管理对象和相互作用，结合项目例子说明各自的决策与记录。'],
      ['按权力及利益分析干系人并给策略','四象限逐项标注角色、判断依据、参与方式和联系频率，将分类落实为行动。']
    ],
    '21d': [
      ['说明进度管理过程','说明过程的输入/成果和依赖关系，与本项目实际计划对应。'],
      ['论述延误处理','分析实际延误、浮动时间及关键路径，比较增派资源或并行工作的代价、风险与检查结果。'],
      ['画出甘特图计划','活动名称、时间刻度、起止及里程碑完整，必要时说明依赖，与叙述计划一致。']
    ],
    '21c': [
      ['梳理招投标管理工作','分别说明购买方制定要求/评审与投标方响应的职责；按实际约定和制度描述流程。'],
      ['设计评分表','列评审项、权重、评分依据与材料，核对权重合计及口径。'],
      ['说明投标文件编写至递交的注意点','结合实际要求核验内容完整性、响应依据、有效递交方式及执行记录，不虚构统一规则。']
    ],
    '21b': [
      ['说明合同管理过程','结合项目实际说明签订、履行、变更、档案与收尾，区分各方权限。'],
      ['分析监理参与的索赔处理','描述事件、通知、证据、提交、审核、处理及有关方职责，按该合同约定核验程序和时间。'],
      ['列合同主要条款','说明交付、验收、付款、变更/违约与争议等实际适用条款，避免泛写法律名称。']
    ],
    '21a': [
      ['说明范围管理过程','按规划、收集需求、定义范围、创建 WBS、确认范围、控制范围与本项目对应。'],
      ['展示核心需求的追踪','展示同一需求编号如何映射交付物、工作包与验收依据，说明变化控制证据。'],
      ['给出至少五层 WBS','按本题的层数要求明确五层，按成果分解且同层无漏项/重叠；不能以时间顺序待办替代。']
    ],
    '20b': [
      ['解释采购管理过程','联系外购原因、采购范围与文件、卖方选择、履行监督和收尾证据。'],
      ['说明需招投标时的程序','按本项目适用的规定/约定说明要求、评审依据、协议和验收过程；不虚构例外或期限。']
    ],
    '20a': [
      ['解释成本管理过程','按规划、估算、预算和控制说明工作与结果，结合实际项目依据。'],
      ['重点说明预算形成','从活动估算向上汇总到工作包、控制账户、成本基准、项目预算；区分应急与管理储备并说明批准依据。']
    ]
  };
  const LIMIT = 8;
  const MAX_TEXT = 200000;
  const empty = () => ({text:'',done:[],ratings:[],locations:[]});
  const clone = v => JSON.parse(JSON.stringify(v));
  const count = text => Array.from(text.replace(/\s/g,'')).length;
  const boundedInt=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  function normalizedDraft(v, n, checks) {
    if (!v || typeof v.text!=='string' || v.text.length>MAX_TEXT) throw Error('草稿文字缺失或超过 20 万字符。');
    const done=Array.from({length:checks},(_,i)=>v.done?.[i]===true);
    const ratings=Array.from({length:n},(_,i)=>boundedInt(v.ratings?.[i],0,2)?v.ratings[i]:null);
    const locations=Array.from({length:n},(_,i)=>typeof v.locations?.[i]==='string'?v.locations[i].slice(0,300):'');
    return {text:v.text,done,ratings,locations};
  }
  function normalizedTimer(v) {
    if (v && boundedInt(v.minutes,1,300) && boundedInt(v.remaining,0,v.minutes*60000) &&
        (v.deadline===null||boundedInt(v.deadline,1,Number.MAX_SAFE_INTEGER))) return {minutes:v.minutes,remaining:v.remaining,deadline:v.deadline};
    return {minutes:60,remaining:60*60000,deadline:null};
  }
  function normalizedVersions(v,n,checks) {
    if(!Array.isArray(v))return [];
    return v.slice(0,LIMIT).map(item=>{
      if(!item || typeof item.id!=='string'||item.id.length>80||!boundedInt(item.at,1,Number.MAX_SAFE_INTEGER))throw Error('历史版本格式无效。');
      return {id:item.id,at:item.at,label:typeof item.label==='string'?item.label.slice(0,50):'手动保存',draft:normalizedDraft(item.draft,n,checks)};
    });
  }
  function remaining(t,now=Date.now()){return t.deadline===null?t.remaining:Math.max(0,Math.min(t.minutes*60000,t.deadline-now));}
  function download(name,body,type){const a=document.createElement('a'),url=URL.createObjectURL(new Blob(body,{type}));a.download=name;a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)}
  function create({area,boxes}) {
    const el=id=>document.getElementById(id),write=(id,s)=>el(id).textContent=s;
    const mem=new Map();
    let q=null,state=null,rows=[],dirty=false,debounce=null,sessionOnly=false,editing=false;
    const key=(id)=>'essay.v1.'+location.pathname+'.'+id;
    // v1 remains unchanged so existing exports and old pages still understand the current text and checklist.
    const metaKey=(id)=>'essay.training.v2.'+location.pathname+'.'+id;
    function status(s){write('saved',s);}
    function read() {
      return {text:area.value,done:boxes.map(b=>b.checked),ratings:rows.map(r=>r.rating.value===''?null:+r.rating.value),
        locations:rows.map(r=>r.location.value)};
    }
    function refreshCount(){write('count',count(area.value)+' 个非空白字符');}
    function metaStatus(s){write('essayActionStatus',s);}
    function save() {
      clearTimeout(debounce);if(!q||!dirty)return;
      state.draft=read();mem.set(q.id,state);
      if(sessionOnly){status('本次会话草稿未写入磁盘');dirty=false;return;}
      try {
        localStorage.setItem(key(q.id),JSON.stringify({text:state.draft.text,done:state.draft.done}));
        localStorage.setItem(metaKey(q.id),JSON.stringify({ratings:state.draft.ratings,locations:state.draft.locations,timer:state.timer,versions:state.versions}));
        status('草稿和训练记录已保存在本机');
      } catch(e){status('本机存储不可用或空间不足；请立即下载 TXT / JSON 备份。');}
      dirty=false;
    }
    function refreshAssessment(){
      const d=read(),rated=d.ratings.filter(x=>x!==null).length,met=d.ratings.filter(x=>x===2).length;
      const general=d.done.filter(Boolean).length;
      write('essayAssessmentSummary',`已评估 ${rated}/${rows.length} 问 · 自评达到要求 ${met}/${rows.length} 问 · 通用自查 ${general}/${boxes.length} 项。未评估不计为通过。`);
      el('essayAssess').disabled=!(d.text.trim()&&rated===rows.length);
    }
    function edit(){
      if(editing||!q)return;
      dirty=true;refreshCount();refreshAssessment();status(sessionOnly?'仅本次会话，未写入磁盘':'正在保存…');
      clearTimeout(debounce);debounce=setTimeout(save,350);
    }
    function setVersionOptions(selected='') {
      const picker=el('essayVersionPicker');picker.replaceChildren(new Option('选择已保存版本',''));
      for(const v of state.versions) picker.add(new Option(new Date(v.at).toLocaleString()+' · '+v.label+' · '+count(v.draft.text)+' 字',v.id));
      picker.value=state.versions.some(v=>v.id===selected)?selected:'';
      el('essayVersionInspect').disabled=!picker.value;el('essayVersionRestore').disabled=!picker.value;
      el('essayVersionDelete').disabled=!picker.value;el('essayCompare').hidden=true;
      write('essayVersionCount','本题保留最近 '+state.versions.length+' / '+LIMIT+' 个手动或保护版本。超过 '+LIMIT+' 个时移除最旧版本，请及时导出。');
    }
    function snapshot(label) {
      const d=read();if(!d.text.trim()&&!d.locations.some(s=>s.trim())&&!d.done.some(Boolean)&&d.ratings.every(x=>x===null))return false;
      const at=Date.now();const id=at+'-'+Math.random().toString(36).slice(2,10);
      state.versions=[{id,at,label,draft:clone(d)},...state.versions].slice(0,LIMIT);
      dirty=true;save();setVersionOptions(id);return true;
    }
    function renderRubric() {
      const list=el('essayRubric');list.replaceChildren();rows=[];
      const parts=rubric[q.id];
      for(const [i,[title,hint]] of parts.entries()){
        const card=document.createElement('fieldset');card.className='essay-rubric-card';
        const legend=document.createElement('legend');legend.textContent=(i+1)+'、'+title;
        const criteria=document.createElement('details');criteria.className='essay-detail';
        const summary=document.createElement('summary');summary.textContent='展开核对要点（非官方评分标准）';
        const p=document.createElement('p');p.textContent=hint;criteria.append(summary,p);
        const locLabel=document.createElement('label');locLabel.htmlFor='essayLocation'+i;locLabel.textContent='对应正文段落/证据位置（仅本机，可不填）';
        const locationInput=document.createElement('input');locationInput.type='text';locationInput.id=locLabel.htmlFor;locationInput.maxLength=300;locationInput.placeholder='例如：正文第 2 段、表 1';
        const ratingLabel=document.createElement('label');ratingLabel.htmlFor='essayRating'+i;ratingLabel.textContent='自评完成程度';
        const rating=document.createElement('select');rating.id=ratingLabel.htmlFor;
        for(const [label,value] of [['尚未评估',''],['未完成','0'],['部分完成 / 证据不足','1'],['已回应并有足够证据','2']])rating.add(new Option(label,value));
        locationInput.addEventListener('input',edit);rating.addEventListener('change',edit);
        rows.push({location:locationInput,rating});
        card.append(legend,criteria,locLabel,locationInput,ratingLabel,rating);list.append(card);
      }
    }
    function applyDraft(d) {
      editing=true;area.value=d.text;boxes.forEach((b,i)=>b.checked=!!d.done[i]);
      rows.forEach((r,i)=>{r.location.value=d.locations[i]||'';r.rating.value=d.ratings[i]===null||d.ratings[i]===undefined?'':String(d.ratings[i])});
      editing=false;refreshCount();refreshAssessment();
    }
    function load(q) {
      let d=empty(),m=null,has=false;
      try{const s=localStorage.getItem(key(q.id));if(s){d=JSON.parse(s);has=true;}}catch(_){}
      try{const raw=localStorage.getItem(metaKey(q.id));if(raw){m=JSON.parse(raw);has=true;}}catch(_){}
      const n=rubric[q.id].length;
      let safe;
      try{safe=normalizedDraft({text:d.text,done:d.done,ratings:m?.ratings,locations:m?.locations},n,boxes.length)}
      catch(_){safe={...empty(),text:typeof d.text==='string'?d.text:'',done:Array.isArray(d.done)?d.done:[]};}
      let versions=[];try{versions=normalizedVersions(m?.versions,n,boxes.length)}catch(_){}
      return {draft:safe,timer:normalizedTimer(m?.timer),versions,has};
    }
    function selectPrompt(next) {
      if(q?.id===next.id)return;
      if(q){
        // Pause the previous prompt's countdown when changing question. Intra-prompt tab switching keeps countdown running.
        if(state.timer.deadline!==null){state.timer.remaining=remaining(state.timer);state.timer.deadline=null;dirty=true}
        save();
      }
      q=next;state=mem.get(q.id)||load(q);mem.set(q.id,state);
      renderRubric();applyDraft(state.draft);setVersionOptions();el('essayMinutes').value=String(state.timer.minutes);
      dirty=false;status(state.has||state.draft.text?'已恢复草稿':'');
      metaStatus('');renderTimer();
    }
    function renderTimer() {
      if(!q)return;
      const t=state.timer,left=remaining(t);
      if(left===0&&t.deadline!==null){t.deadline=null;t.remaining=0;dirty=true;save();metaStatus('计时结束，不会自动交卷；请保存并自评。')}
      let seconds=Math.ceil(left/1000);
      write('essayClock',String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'));
      write('essayTimerStatus',t.deadline!==null?'计时中（刷新仍会继续）':left===0?'已到时 · 可继续编辑':'未运行 / 已暂停');
      el('essayTimerStart').disabled=t.deadline!==null||left===0;
      el('essayTimerPause').disabled=t.deadline===null;
      el('essayMinutes').disabled=t.deadline!==null;
    }
    function resetTimer(minutes){
      if(!boundedInt(minutes,1,300)){metaStatus('请输入 1—300 的整数分钟数。');return;}
      state.timer={minutes,remaining:minutes*60000,deadline:null};dirty=true;save();renderTimer();metaStatus('已重设计时，可开始。');
    }
    el('essayMinutes').addEventListener('change',()=>{
      if(!q)return;const n=+el('essayMinutes').value;
      if(!boundedInt(n,1,300)){metaStatus('请输入 1—300 的整数分钟数。');el('essayMinutes').value=state.timer.minutes;return;}
      resetTimer(n);
    });
    el('essayTimerStart').addEventListener('click',()=>{
      if(!q)return;
      const t=state.timer,left=remaining(t);
      if(t.deadline!==null||left===0)return;
      t.remaining=left;t.deadline=Date.now()+left;dirty=true;save();renderTimer();
      // Prompt breakdown is visible, but the guidance stays closed until the learner requests it.
      const guide=el('guide').closest('details');if(guide)guide.open=false;
      rows.forEach(r=>{const d=r.rating.closest('fieldset').querySelector('details');if(d)d.open=false});
      metaStatus('训练计时已开始，可先独立作答。');
    });
    el('essayTimerPause').addEventListener('click',()=>{
      if(!q||state.timer.deadline===null)return;
      state.timer.remaining=remaining(state.timer);state.timer.deadline=null;dirty=true;save();renderTimer();metaStatus('计时已暂停。');
    });
    el('essayTimerReset').addEventListener('click',()=>{
      if(!q)return;if(state.timer.remaining!==state.timer.minutes*60000||state.timer.deadline!==null){
        if(!confirm('重置本题倒计时？不会清除草稿。'))return;
      } resetTimer(+el('essayMinutes').value);
    });
    setInterval(renderTimer,250);
    el('essayPrivate').addEventListener('change',()=>{
      const next=el('essayPrivate').checked;
      if (next) {
        // Never save pending text at the moment privacy mode is turned on.
        clearTimeout(debounce);sessionOnly=true;dirty=true;save();
        metaStatus('已启用仅本次会话。此前已存的本机版本不自动删除，可用“清除本题磁盘记录”。');
      } else {
        if(!confirm('恢复本机存储？当前草稿、段落定位及版本将可保存在此浏览器。')){el('essayPrivate').checked=true;return;}
        sessionOnly=false;dirty=true;save();metaStatus('已恢复本机存储。');
      }
    });
    el('essayClearStorage').addEventListener('click',()=>{
      if(!q||!confirm('删除本浏览器中本题已保存在磁盘的草稿、训练记录和版本？当前页中的内容仍保留到关闭或刷新。'))return;
      try{localStorage.removeItem(key(q.id));localStorage.removeItem(metaKey(q.id));}
      catch(_){metaStatus('无法清除磁盘记录。');return;}
      sessionOnly=true;el('essayPrivate').checked=true;dirty=true;save();metaStatus('已清除本题磁盘记录，当前页内容仅保留至关闭/刷新。');
    });
    el('export').onclick=()=>{if(!q)return;save();download(q.date+' '+q.title+'.txt',['\ufeff',q.date,' ',q.title,'\n\n',area.value],'text/plain;charset=utf-8')};
    el('essayBackup').onclick=()=>{
      if(!q)return;
      save();
      // Timer is paused in a portable backup, so importing never starts or unexpectedly expires a session.
      const t=state.timer;
      const backup={format:'ruankao-essay-backup',version:1,questionId:q.id,exportedAt:new Date().toISOString(),
        draft:read(),versions:state.versions,timer:{minutes:t.minutes,remaining:remaining(t),deadline:null}};
      download('软考论文-'+q.id+'-本地备份.json',[JSON.stringify(backup,null,2)],'application/json;charset=utf-8');
      metaStatus('已准备本题 JSON 备份，请妥善保管（文件内含草稿明文）。');
    };
    el('essayImport').addEventListener('change',async()=>{
      const input=el('essayImport'),file=input.files[0];input.value='';if(!file||!q)return;
      const target=q.id;
      try{
        if(file.size>4000000)throw Error('备份超过 4 MB，请先使用较小的本题备份。');
        const b=JSON.parse(await file.text());
        if(q.id!==target)throw Error('读取期间已切换论题，请重选文件。');
        if(b?.format!=='ruankao-essay-backup'||b.version!==1||b.questionId!==q.id)throw Error('备份格式不正确，或者不是当前论题。请先切换到对应题目。');
        const n=rows.length,d=normalizedDraft(b.draft,n,boxes.length),versions=normalizedVersions(b.versions,n,boxes.length),t=normalizedTimer(b.timer);
        t.remaining=remaining(t);t.deadline=null;
        if(!confirm('恢复本题备份？本题当前草稿如有内容，会自动保留为恢复前版本；请留意最近 8 版上限。'))return;
        const protectedCurrent=snapshot('导入前保护');
        const first=protectedCurrent?state.versions.slice(0,1):[];
        const saved=protectedCurrent?state.versions.slice(1):state.versions;
        // Preserve the imported histories in preference to older local snapshots, while protecting the current draft.
        const seen=new Set();state.versions=[...first,...versions,...saved].filter(v=>!seen.has(v.id)&&seen.add(v.id)).slice(0,LIMIT);
        applyDraft(d);state.timer=t;el('essayMinutes').value=t.minutes;dirty=true;save();setVersionOptions();renderTimer();
        metaStatus('已恢复本题备份；倒计时保持暂停。');
      }catch(e){metaStatus('恢复失败：'+e.message);}
    });
    el('essaySnapshot').onclick=()=>{if(!q)return;metaStatus(snapshot('手动保存')?'已保存当前版本。':'没有草稿或自评内容，无需保存空版本。')};
    el('essayVersionPicker').addEventListener('change',()=>{if(q)setVersionOptions(el('essayVersionPicker').value)});
    function selectedVersion(){return q&&state.versions.find(v=>v.id===el('essayVersionPicker').value)}
    el('essayVersionInspect').onclick=()=>{
      const v=selectedVersion();if(!v)return;
      write('essayOldText',v.draft.text||'（无正文）');write('essayCurrentText',area.value||'（无正文）');
      const delta=count(area.value)-count(v.draft.text);
      write('essayCompareSummary','当前版较历史版 '+(delta>=0?'+':'')+delta+' 个非空白字符；这是文字长度比较，不代表写作质量变化。');
      el('essayCompare').hidden=false;
    };
    el('essayVersionRestore').onclick=()=>{
      const v=selectedVersion();if(!v||!confirm('恢复选中版本？有内容的当前版将保存为恢复前保护版本。'))return;
      snapshot('恢复前保护');applyDraft(v.draft);dirty=true;save();setVersionOptions(v.id);metaStatus('已恢复选中版本的正文、段落定位、自评与自查。');
    };
    el('essayVersionDelete').onclick=()=>{
      const v=selectedVersion();if(!v||!confirm('删除该历史版本？不会影响当前草稿。'))return;
      state.versions=state.versions.filter(x=>x.id!==v.id);dirty=true;save();setVersionOptions();metaStatus('已删除该历史版本。');
    };
    el('essayAssess').onclick=()=>{
      if(!q)return;const d=read();if(!d.text.trim()||d.ratings.some(r=>r===null))return;
      const complete=d.ratings.every(r=>r===2)&&d.done.every(Boolean);
      if(!confirm((complete?'你的自评为“完成”':'你的自评为“需继续修改”')+'。仅将此状态和论题编号记入学习复习，不上传草稿、段落定位及自评文本。确认提交？'))return;
      save();
      const record={questionId:'essay:'+q.id,revision:1,conceptIds:q.refs.split(' ').map(id=>'point:'+id),subject:'essay',
        correct:complete,url:'论文写作.html#'+q.id+'/draft',title:q.date+' · '+q.title};
      try {
        const review=global.TrainingReview;
        if(review&&typeof review.record==='function'){
          const id=review.record(record);
          metaStatus(id?(complete?'已记录自评完成（非官方分数）。':'已记录需要继续修改，建议下一次复练。'):'自评保留在本题，复习记录保存失败。');
        }else metaStatus('自评结果已保留在本题；复习记录组件未加载。');
      }catch(_){metaStatus('自评保留在本题，复习记录保存失败。');}
    };
    area.addEventListener('input',edit);boxes.forEach(b=>b.addEventListener('change',edit));
    addEventListener('pagehide',save);document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
    return {selectPrompt,save};
  }
  global.EssayTraining={create,rubric,remaining,count,normalizedDraft};
})(typeof window!=='undefined'?window:globalThis);
