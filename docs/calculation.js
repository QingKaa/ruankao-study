(function(){
 'use strict';
 const B=window.CalculationBank;
 const $=id=>document.getElementById(id);
 const el=(tag,text,classes)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(classes)e.className=classes;return e;};
 const clear=node=>node.replaceChildren();
 const urlFor=q=>'计算专项.html#'+q.id+'/'+q.variant;
 let current=null,hintUsed=false,solutionSeen=false,submitted=false,started=0;
 const refs=['#calcTopics','#calcExercise','#calcVariant','#calcForm'];
 function makeOption(value,text){const o=el('option',text);o.value=value;return o;}
 function decodeHash(){
  let hash;try{hash=decodeURIComponent(location.hash.slice(1));}catch{return null;}
  const m=/^([a-z0-9-]+)(?:\/([0-9]+))?$/.exec(hash);
  return m?B.get(m[1],Number(m[2]||1)):null;
 }
 function goto(id,variant=1){const q=B.get(id,variant);if(!q)return;
  if(location.hash==='#'+id+'/'+variant){open(q);return;}
  location.hash=id+'/'+variant;
 }
 for(const t of B.topics){const button=el('button');button.type='button';button.dataset.topic=t.id;button.append(el('b',t.title),el('small',t.desc));button.addEventListener('click',()=>goto(B.exercises.find(e=>e.topicId===t.id).id,1));$('calcTopics').append(button);}
 for(let v=1;v<=B.variants;v++)$('calcVariant').append(makeOption(v,'第 '+v+' 组'));
 $('calcSummary').textContent=B.topics.length+' 大主题 · '+B.exercises.length+' 种题型 · '+(B.exercises.length*B.variants)+' 组确定性变体。先答再校验，同类题换数据再练。';
 $('calcExercise').addEventListener('change',e=>goto(e.target.value,1));
 $('calcVariant').addEventListener('change',e=>goto(current.id,Number(e.target.value)));
 $('calcNext').addEventListener('click',()=>goto(current.id,current.variant%B.variants+1));
 $('calcReset').addEventListener('click',()=>renderFields(true));
 $('calcHint').addEventListener('toggle',()=>{if($('calcHint').open){hintUsed=true;}});
 function createTable(t){
  const wrap=el('div',undefined,'calcTable'),table=el('table');wrap.append(table);table.append(el('caption',t.title));
  const thead=el('thead'),tr=el('tr');thead.append(tr);table.append(thead);for(const name of t.headers){const th=el('th',name);th.scope='col';tr.append(th);}
  const body=el('tbody');table.append(body);for(const row of t.rows){const r=el('tr');row.forEach((item,i)=>{const cell=el(i===0?'th':'td',item);if(i===0)cell.scope='row';r.append(cell);});body.append(r);}
  return wrap;
 }
 // SVG network is derived from the same canonical edge/duration input as the activity table.
 function createDiagram(data){
  const NS='http://www.w3.org/2000/svg',svg=(tag,attrs={},value)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(value!==undefined)e.textContent=value;return e;};
  const wrap=el('div',undefined,'calcGraphic'),drawing=svg('svg',{viewBox:'0 0 620 210',role:'img','aria-label':'活动网络图：'+data.edges.map(e=>e.join('至')).join('，')});wrap.append(drawing);
  const defs=svg('defs'),arrow=svg('marker',{id:'calcArrow',viewBox:'0 0 10 10',refX:8,refY:5,markerWidth:6,markerHeight:6,orient:'auto-start-reverse'});arrow.append(svg('path',{d:'M0,0L10,5L0,10Z',fill:'#3a7a70'}));defs.append(arrow);drawing.append(defs);
  const pos=new Map();data.levels.forEach((row,i)=>row.forEach((id,j)=>pos.set(id,{x:60+i*165,y:row.length===1?105:(j===0?49:161)})));
  for(const [a,b] of data.edges){const p=pos.get(a),q=pos.get(b);drawing.append(svg('line',{x1:p.x+43,y1:p.y,x2:q.x-49,y2:q.y,stroke:'#3a7a70','stroke-width':3,'marker-end':'url(#calcArrow)'}));}
  for(const n of data.nodes){const p=pos.get(n.id);drawing.append(svg('rect',{x:p.x-43,y:p.y-32,width:86,height:64,rx:10,fill:'white',stroke:'#258779','stroke-width':2}));drawing.append(svg('text',{x:p.x,y:p.y-2,'text-anchor':'middle',fill:'#0a6056','font-weight':'bold','font-size':20},n.id));drawing.append(svg('text',{x:p.x,y:p.y+20,'text-anchor':'middle',fill:'#496c62','font-size':16},n.value));}
  return wrap;
 }
 function open(q){
  current=q;hintUsed=false;solutionSeen=false;started=Date.now();
  const topic=B.topics.find(t=>t.id===q.topicId);
  for(const button of $('calcTopics').querySelectorAll('button'))button.setAttribute('aria-current',String(button.dataset.topic===topic.id));
  clear($('calcExercise'));const es=B.exercises.filter(e=>e.topicId===topic.id);for(const e of es)$('calcExercise').append(makeOption(e.id,e.title));$('calcExercise').value=q.id;
  $('calcVariant').value=q.variant;$('topicCount').textContent='该主题：'+es.length+' 个题型，每种 '+B.variants+' 组变体。';
  clear($('calcConcepts'));for(const [name,meaning] of topic.concepts){const d=el('div');d.append(el('dt',name),el('dd',meaning));$('calcConcepts').append(d);}
  clear($('calcRefs'));const precise=el('a','教材对应考点 '+q.point+' · 逐点精讲 ↗');precise.href='逐点精讲.html#'+q.point;$('calcRefs').append(precise);
  // The common source-link upgrader maps a book page to private chapter PDF preview.
  if(q.pages?.length){const a=el('a','公式依据：教材第 '+q.pages[0]+' 页起 ↗');a.href='#pdf-'+q.pages[0];$('calcRefs').append(a);}
  $('exerciseTitle').textContent=q.title+'　·　第 '+q.variant+' 组';
  $('calcPrompt').textContent=q.prompt;clear($('calcTables'));q.tables.forEach(t=>$('calcTables').append(createTable(t)));
  clear($('calcDiagram'));if(q.diagram)$('calcDiagram').append(createDiagram(q.diagram));
  $('calcHint').open=false;$('hintText').textContent=q.hint;
  renderFields(false);
  window.TrainingReview?.visit(urlFor(q),q.title,'calculation');
 }
 function renderFields(retry){
  if(retry){hintUsed=true;solutionSeen=true;}
  submitted=false;started=Date.now();$('calcError').textContent='';$('calcConfidence').value='0';
  $('calcResult').hidden=true;$('calcSubmit').disabled=false;$('calcReset').hidden=true;
  clear($('calcFields'));let group=null,groupNode=null;
  for(const f of current.fields){
   if(f.group!==group){group=f.group;groupNode=null;if(group){groupNode=el('fieldset',undefined,'calcGroup');groupNode.append(el('legend','活动 '+group));$('calcFields').append(groupNode);}}
   const div=el('div',undefined,'calcField');div.dataset.field=f.id;
   const label=el('label',f.label+(f.unit?'（'+f.unit+'）':''));label.htmlFor='f-'+f.id;div.append(label);
   let input;
   if(f.type==='choice'){input=el('select');input.append(makeOption('','请选择'));f.options.forEach(o=>input.append(makeOption(o.value,o.label)));}
   else{input=el('input');input.type='text';input.autocomplete='off';input.maxLength=120;if(f.type==='number'){input.inputMode=f.decimals===0?'numeric':'decimal';input.placeholder=f.decimals===0?'填写整数':'填写数值';}else input.placeholder='填写活动序列';}
   input.id='f-'+f.id;input.name=f.id;input.required=true;
   div.append(input);const feedback=el('span',undefined,'fieldResult');feedback.id='r-'+f.id;feedback.hidden=true;
   input.setAttribute('aria-describedby',feedback.id);div.append(feedback);(groupNode||$('calcFields')).append(div);
  }
 }
 $('calcForm').addEventListener('submit',e=>{
  e.preventDefault();if(submitted)return;
  const results=current.fields.map(f=>({f,input:$('f-'+f.id),answer:$('f-'+f.id).value,...B.grade(f,$('f-'+f.id).value)}));
  const invalid=results.find(x=>!x.valid);if(invalid){$('calcError').textContent='请先完成并检查「'+invalid.f.label+'」的填写格式，不带单位或百分号。';invalid.input.focus();return;}
  $('calcError').textContent='';submitted=true;
  const correct=results.filter(x=>x.correct).length,total=results.length,all=correct===total;
  for(const r of results){
   const div=r.input.parentElement;div.classList.add(r.correct?'good':'bad');r.input.disabled=true;const msg=$('r-'+r.f.id);msg.hidden=false;msg.textContent=r.correct?'✓ 正确':'× 参考答案 '+B.formatAnswer(r.f);
  }
  const result=$('calcResult');result.dataset.correct=String(all);$('resultTitle').textContent='正确 '+correct+' / '+total+' 项'+(all?' · 本组通过':' · 请核对步骤');
  let recorded=false;
  const answerSummary=results.map(x=>x.answer.trim()).join('/');
  if(window.TrainingReview){
   try{recorded=!!window.TrainingReview.record({questionId:'calc:'+current.id+'/'+current.variant,revision:current.revision,conceptIds:current.conceptIds,subject:'calculation',correct:all,answer:answerSummary.length<=60?'score:'+correct+'/'+total+':'+answerSummary:'score:'+correct+'/'+total,confidence:Number($('calcConfidence').value),hint:hintUsed||solutionSeen||$('calcHint').open,durationMs:Date.now()-started,url:urlFor(current),title:current.title});}catch(err){console.warn('专项练习记录未保存',err);}
  }
  $('resultNote').textContent=(recorded?'本次结果已纳入学习记录。':'本次结果仅在此页面核对；学习记录未保存。')+' 建议检查公式、单位与判断条件后，换一组不同的数据，隔日再练。';
  clear($('resultSteps'));current.steps.forEach(s=>$('resultSteps').append(el('li',s)));result.hidden=false;
  solutionSeen=true;$('calcSubmit').disabled=true;$('calcReset').hidden=false;result.scrollIntoView({block:'nearest'});
 });
 function onHash(){const q=decodeHash()||B.get(B.exercises[0].id,1);if(location.hash!=='#'+q.id+'/'+q.variant)history.replaceState(null,'','#'+q.id+'/'+q.variant);open(q);}
 window.addEventListener('hashchange',onHash);onHash();
})();
