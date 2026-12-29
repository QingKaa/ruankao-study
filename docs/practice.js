const Practice=(()=>{
 const storage=typeof studyStorage==='undefined'?localStorage:studyStorage
 const key='pmPractice',read=()=>JSON.parse(storage.getItem(key)||'{}')
 let refresh, retry=Number(new URLSearchParams(location.search).get('retryPractice'))
 addEventListener('pm-refresh',()=>refresh?.())
 addEventListener('storage',e=>{if(e.key?.endsWith(key)||e.key?.endsWith('pmExam04'))refresh?.()})
 function mountLegacy(group){
  const rows=PracticeBank[group],lesson=document.getElementById('lesson')
  const make=(tag,text,parent,cls)=>{
   const el=document.createElement(tag)
   el.textContent=text
   if(cls)el.className=cls
   if(parent)parent.append(el)
   return el
  }
  const box=make('section','',null,'practiceBox'),jump=make('button','')
  lesson.lastElementChild.before(box)
  lesson.querySelector('h1').after(jump)
  const scroll=()=>box.scrollIntoView({block:'start'})
  jump.onclick=scroll
  const label=group.startsWith('1-')?'历史导读自编练习':'历史精讲自编练习'
  make('h2',label,box)
  const score=make('strong','',box)
  make('p','历史自编题（从旧作答记录进入） · 不属于历年真题。原始答题记录保留。',box)
  const update=[]
  let saved={}
  try{saved=read()}catch{make('p','记录读取失败，请检查浏览器存储权限。',box)}
  function count(){
   let done=0,right=0
   rows.forEach((r,i)=>{const v=saved[group+'-'+(i+1)];if(v!=null)done++;if(v===r[2])right++})
   jump.textContent=label+' '+done+'/3 ↓'
   score.textContent='已答 '+done+'/3　答对 '+right+' 题'+(right===3?' · 全部答对！':'')
  }
  rows.forEach(([q,opts,answer,why,page],i)=>{
   const id=group+'-'+(i+1),card=make('div','',box,'practiceCard')
   let shown,started,seenSolution=false
   function render(redo=false){
    const val=saved[id],graded=!redo&&val!=null
    shown=val
    started=Date.now()
    card.replaceChildren()
    make('b',(i+1)+'. '+q,card)
    const submit=make('button',graded?'重新作答':'提交答案',null,'practiceSubmit')
    submit.disabled=!graded
    const radios=opts.map((v,j)=>{
     const label=make('label','',card)
     const input=make('input','',label)
     input.type='radio';input.name=id;input.value=j;input.disabled=graded
     input.checked=graded&&val===j
     input.onchange=()=>submit.disabled=false
     make('span','ABC'[j]+'. '+v,label)
     if(graded)label.className=j===answer?'pqRight':j===val?'pqWrong':''
     return input
    })
    let confidence,reason
    if(!graded){
     const controls=make('div','',card,'practiceMeta')
     const c=make('label','作答信心（选填） ',controls)
     confidence=make('select','',c)
     ;[['0','未选择'],['1','猜测'],['2','不太确定'],['3','有把握']].forEach(([v,t])=>confidence.add(new Option(t,v)))
     const r=make('label','当前主要困难（选填） ',controls)
     reason=make('select','',r)
     ;['','概念不清','术语混淆','公式选错','计算失误','读题错误','猜中','其他'].forEach(t=>reason.add(new Option(t||'未选择',t)))
    }
    let result=make('div','',card)
    result.setAttribute('role','status')
    if(graded){
     seenSolution=true
     make('strong',(val===answer?'答对了':'你选了 '+ 'ABC'[val]+'，再看看解析')+' · 正确答案 '+ 'ABC'[answer],result)
     make('p',why,result)
     const ref=make('a',(group.match(/^2-(25|26\.)/)?'关联阅读':'教材 PDF')+' 第 '+page+' 页 ↗',result)
     ref.href=typeof studyStorage==='undefined'?'../信息系统项目管理师教程 第四版.pdf#page='+page:'#pdf-'+page
     ref.target='_blank';ref.rel='noopener'
    }
    card.append(submit)
    submit.onclick=()=>{
     if(graded){render(true);card.querySelector('input').focus();return}
     const choice=radios.findIndex(x=>x.checked)
     if(choice<0)return
     try{
      const next={...read(),[id]:choice}
      storage.setItem(key,JSON.stringify(next))
      const k=group.slice(2),url=(group.startsWith('1-')?'入门讲解':'逐点精讲')+'.html?retryPractice='+(i+1)+'#'+k
      const conceptIds=window.TrainingReview?.conceptsForPoint(k,q,opts[answer])||['point:'+k]
      const recorded=window.TrainingReview?.record({questionId:'practice:'+id,revision:1,conceptIds,subject:'comprehensive',correct:choice===answer,answer:'ABC'[choice],confidence:Number(confidence?.value||0),reason:reason?.value||'',hint:seenSolution,durationMs:Date.now()-started,url,title:label+' · '+k+' · 第'+(i+1)+'题'})
      saved=next;render();count()
      if(window.TrainingReview&&!recorded)make('p','原答题状态已保存，但专项历史保存失败；请检查浏览器存储空间。',card)
      card.querySelector('[role=status]').tabIndex=-1
      card.querySelector('[role=status]').focus()
     }catch{result.textContent='未能保存，请检查存储权限。正确答案 '+ 'ABC'[answer]+'。'+why}
    }
   }
   update.push(()=>{if(shown!==saved[id])render()})
   const focus=retry===i+1
   render(focus)
   if(focus){retry=0;requestAnimationFrame(()=>card.scrollIntoView({block:'start'}))}
  })
  count()
  refresh=()=>{if(box.isConnected){saved=read();count();update.forEach(fn=>fn())}}
 }
 function mount(group){
  if(retry>0)return mountLegacy(group)
  const k=group.slice(2),lesson=document.getElementById('lesson'),chapter=k.split('.')[0]
  const make=(tag,text,parent,cls)=>{const el=document.createElement(tag);el.textContent=text;if(cls)el.className=cls;parent?.append(el);return el}
  const box=make('section','',null,'practiceBox'),jump=make('button','模块历年真题回忆 ↓')
  lesson.lastElementChild.before(box);lesson.querySelector('h1').after(jump);jump.onclick=()=>box.scrollIntoView({block:'start'})
  make('h2','模块历年真题回忆',box)
  make('p','依据现有已核对的公开考生回忆版转述，非官方原卷或标准答案。优先本考点，其次同节与同章关联题；不以自编题替代。',box)
  if(typeof ExamBank==='undefined'){make('p','真题库未加载，请刷新重试。',box);return}
  const score=make('strong','',box),key='pmExam04',get=()=>JSON.parse(storage.getItem(key)||'{}'),idFor=r=>r.slice(0,3).join('-'),batch=r=>r[1]?r[0]+' 年第 '+r[1]+' 批':'2023 年上半年'
  const parent=k=>k.split('.').slice(0,2).join('.'),label=r=>r[3]===k?'本考点真题':parent(r[3])===parent(k)&&k.includes('.')?'同节关联题':'同章关联题'
  const chapterRows=ExamBank.filter(r=>r[3].split('.')[0]===chapter)
  const rows=chapterRows.slice().sort((a,b)=>Number(b[3]===k)-Number(a[3]===k)||Number(parent(b[3])===parent(k))-Number(parent(a[3])===parent(k))||b[0]-a[0]||b[1]-a[1]||String(a[2]).localeCompare(String(b[2]),undefined,{numeric:true})).slice(0,Math.max(3,chapterRows.filter(r=>r[3]===k).length))
  if(!rows.length){score.textContent='当前章节尚未收录已核对历年真题回忆题。';make('p','继续主动回忆或专项练习；不会把未核实题目伪装成历年真题。',box);const a=make('a','查看本点主动回忆 →',box);a.href='今日复习.html#recall-'+k;return}
  if(!rows.some(r=>r[3]===k))make('p','本考点尚无直接命中题目，以下为本章真实关联回忆题。',box)
  let saved={}
  try{saved=get()}catch{make('p','无法读取答题记录。',box)}
  const updates=[]
  function count(){const done=rows.filter(r=>saved[idFor(r)]!=null).length,right=rows.filter(r=>saved[idFor(r)]===r[6]).length;score.textContent='已答 '+done+' / '+rows.length+' · 答对 '+right+' 题 · 全站真题进度共享';jump.textContent='模块历年真题 '+done+'/'+rows.length+' ↓'}
  rows.forEach((r,i)=>{
   const [y,b,num,point,q,opts,answer,why,page,quote,source]=r,id=idFor(r),card=make('div','',box,'practiceCard')
   let shown,started,seenSolution=false
   function render(redo=false){
    const val=saved[id],graded=!redo&&val!=null;shown=val;started=Date.now();card.replaceChildren()
    const heading=make('div','',card,'practiceQuestionSource')
    make('span',label(r),heading,'practiceRelation')
    make('span',batch(r)+' · 第 '+num+' 题',heading)
    make('span','关联考点 '+point,heading)
    make('b',(i+1)+'. '+q,card,'practiceQuestion')
    const submit=make('button',graded?'重新作答':'提交答案',null,'practiceSubmit');submit.disabled=!graded
    const radios=opts.map((v,j)=>{
     const opt=make('label','',card),input=make('input','',opt);input.type='radio';input.name='exam-'+id;input.value=j;input.disabled=graded;input.checked=graded&&val===j;input.onchange=()=>submit.disabled=false
     make('span','ABCD'[j]+'. '+v,opt);if(graded)opt.className=j===answer?'pqRight':j===val?'pqWrong':'';return input
    })
    let confidence
    if(!graded){const meta=make('div','',card,'practiceMeta'),l=make('label','作答信心（选填） ',meta);confidence=make('select','',l);[['0','未选择'],['1','猜测'],['2','不太确定'],['3','有把握']].forEach(([v,t])=>confidence.add(new Option(t,v)))}
    const result=make('div','',card);result.setAttribute('role','status')
    if(graded){
     seenSolution=true;make('strong',(val===answer?'答对了':'你选了 '+'ABCD'[val])+' · 参考答案 '+'ABCD'[answer],result);make('p',why,result)
     const a=make('a','查看完整真题解析与教材第 '+page+' 页依据 →',result);a.href='历年真题练习.html?item='+id+'#'+point
     const ref=make('a','　回忆题来源 ↗',result);ref.href=source;ref.target='_blank';ref.rel='noopener'
    }
    card.append(submit)
    submit.onclick=()=>{
     if(graded){render(true);card.querySelector('input').focus();return}
     const choice=radios.findIndex(x=>x.checked);if(choice<0)return
     try{
      const next={...get(),[id]:choice};storage.setItem(key,JSON.stringify(next))
      const T=window.TrainingReview,url='历年真题练习.html?retry=1&item='+id+'#'+point
      const recorded=T?.record({questionId:'exam:'+id,revision:1,conceptIds:T.conceptsForPoint(point,q,opts[answer]),subject:'comprehensive',correct:choice===answer,answer:'ABCD'[choice],confidence:Number(confidence?.value||0),hint:seenSolution,durationMs:Date.now()-started,url,title:batch(r)+' 第'+num+'题'})
      saved=next;render();count()
      if(T&&!recorded)make('p','真题状态已保存，但专项历史记录失败。',card)
      card.querySelector('[role=status]').tabIndex=-1;card.querySelector('[role=status]').focus()
     }catch{result.textContent='未能保存，请检查存储权限。'}
    }
   }
   updates.push(()=>{if(shown!==saved[id])render()});render()
  })
  const a=make('a','查看本章全部 '+chapterRows.length+' 道已收录回忆题 →',box);a.href='历年真题练习.html?chapter='+chapter
  count();refresh=()=>{if(box.isConnected){saved=get();count();updates.forEach(fn=>fn())}}
 }
 return {mount}
})()
