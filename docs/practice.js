const Practice=(()=>{
 const storage=typeof studyStorage==='undefined'?localStorage:studyStorage
 const key='pmPractice',read=()=>JSON.parse(storage.getItem(key)||'{}')
 let refresh, retry=Number(new URLSearchParams(location.search).get('retryPractice'))
 addEventListener('pm-refresh',()=>refresh?.())
 addEventListener('storage',e=>{if(e.key?.endsWith(key))refresh?.()})
 function mount(group){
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
  const label=group.startsWith('1-')?'导读练习':'精讲练习'
  make('h2',label,box)
  const score=make('strong','',box)
  make('p','自编单选题 · 每题提交后查看解析，答错可重练。记录与历年真题分开统计。',box)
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
   let shown
   function render(redo=false){
    const val=saved[id],graded=!redo&&val!=null
    shown=val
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
    let result=make('div','',card)
    result.setAttribute('role','status')
    if(graded){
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
      saved=next;render();count()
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
 return {mount}
})()
