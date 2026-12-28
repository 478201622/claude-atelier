import {creditedPNG} from './studio/still.js'
import restFrames from './studio/rest.js'

const $=s=>document.getElementById(s)
async function inspect(){
 const [{pilotDraw,identity,matrix},{visitorPose},{groundPose},{readClaude},{editions,readingTime}]=await Promise.all(
  ['pilot.js','stance.js','gait.js','claude/actor.js','claude/library.js'].map(m=>import('./studio/'+m)))
 const stage=$('stage'),canvas=$('portrait')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true})
 if(!gl)throw Error('当前浏览器未启用 WebGL 2。')
 const nodes=restFrames,parent=[]
 nodes.forEach((n,i)=>{for(const c of n.children||[])parent[c]=i})
 const draw=pilotDraw({nodes,parent})
 const visitor=await readClaude(new URL('./assets/claude-v21.bin',import.meta.url),null,({loaded,total})=>{
   $('loading').textContent=loaded===total?'正在准备材质…':'载入模型  '+(loaded/1e6).toFixed(1)+' / '+(total/1e6).toFixed(1)+' MB'
 })
 const guest=visitor.bind(gl)
 const {hypot,cos,sin,PI}=Math,rad=PI/180,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const book=()=>use==='book',lit=()=>use!=='free',all=k=>document.querySelectorAll(k)
 const mark=(x,yes)=>{x.classList.toggle('on',yes);x.setAttribute('aria-pressed',String(yes))}
 const set=(k,v)=>{if($(k).textContent!==v)$(k).textContent=v}
 const outline={book:[['持书',.23,'spine'],['托底',2.64,'support'],['捏页',3.9,'pinch'],['松手',4.17,'flick']],
   letter:[['启封',1.593,'wax'],['捏纸',2.47,'grasp'],['抽信',2.91,'draw'],['纸背',2.825,'rear']],
   free:[['正面',1,'front'],['侧脸',.721,'profile'],['垂手',0,'rest'],['后发',1.21,'locks'],['指尖',2.22,'hang']]}
 let use='book',view='bust',focus='',keyLight=0,handPaint=1,facePaint=1,speed=1
 let mood='still'
 const studies={still:[1.35,'平视'],pensive:[3.73,'思索'],speaking:[1.35,'说话'],knowing:[4.82,'会意']}
 let running=!matchMedia('(prefers-reduced-motion: reduce)').matches,seen=true,dirty=true,spin=false
 let time=.16,mode='',holdAt=0,stamp=0,previous='',direction=1
 const selected={book:0,letter:0},duration=9,fps=30
 // Match the numbered Blender timeline in both the HUD and saved poses.
 const sceneFrame=()=>({book:1,letter:272,free:543})[use]+Math.round(time*fps)
 const offset={yaw:0,pitch:0,dx:0,dy:0,zoom:1}
 function sample(){
   if(!lit())return null
   const speed=readingTime[use],changing=!book()&&mode==='next'
   const open=changing?1:clamp(Math.min(time-.64,8.31-time)/speed.open)
   let turn=book()?clamp((time-3.04)/speed.turn):mode==='next'?clamp((time-3.675)/speed.turn):0
   let page=selected[use]
   if(turn===1){page=(page+1)%3;turn=0}
   const next=(page+1)%3
   return {kind:use,open,turn,page,next,reading:turn>=.5?next:page}
 }
 function state(){
   const pic=sample()
   if(!pic)return studies[mood][1]
   if(time>8.31)return book()?'持书':'持信'
   if(time>8.31-readingTime[use].open&&mode!=='next')return book()?'合书':'收信'
   if(book()){
     if(pic.open<1)return pic.open<.367?'持书':pic.open<.55?'左手承重':'翻开封面'
     return !pic.turn?'阅读':pic.turn<.228?'移向书角':pic.turn<.354?'提起书角':pic.turn<.48?'捏页':pic.turn<.579?'松手':pic.turn<.81?'书页回落':'扶稳书页'
   }
   if(pic.turn)return '换信'
   return pic.open<.07?'持信':pic.open<.315?'举信':pic.open<.51?'挑开封舌':pic.open<.622?'换指':pic.open<.69?'捏纸':pic.open<.85?'抽信':pic.open<1?'展信':'阅读'
 }
 function play(v){
   running=v;dirty=true;stamp=0
   set('playText',v?'暂停':'继续')
   $('pause').querySelector('path').setAttribute('d',v?'M8 5v14M16 5v14':'M7 4L18 12L7 20Z')
   $('pause').setAttribute('aria-label',v?'暂停':'继续播放')
 }
 function orbitSpin(v){spin=v;mark($('spin'),v);dirty=true}
 function home(){
   orbitSpin(false)
   Object.assign(offset,{yaw:0,pitch:0,dx:0,dy:0,zoom:1})
   dirty=true
 }
 function camera(v,preset=''){
    home();view=v;focus=preset
    for(const x of all('[data-view]'))mark(x,x.dataset.view===v)
 }
 function select(k){
    const previousProp=sample()
    if(previousProp)selected[use]=previousProp.reading
    use=k;time=.18;direction=1;mode='';holdAt=0
    $('moods').hidden=lit()
    $('moods').parentElement.classList.toggle('musing',!lit())
    camera('bust');play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    for(const x of all('[data-use]'))mark(x,x.dataset.use===use)
    $('cues').replaceChildren()
    for(const [label,t,f] of outline[use]){
       const el=document.createElement('button')
       el.textContent=label;el.dataset.cue=f
       el.title='停在 '+t.toFixed(2)+' 秒，拖动查看'
       el.onclick=()=>{seek(t);camera(lit()?'detail':(f==='locks'||f==='rest')?'bust':f==='hang'?'hands':'face',f)}
       $('cues').append(el)
    }
    $('detail').hidden=!lit()
    $('readView').hidden=!lit()
    set('readView',book()?'内页':'信纸');set('detail','近看')
    // Switch the text and controls with the prop, even if the 3D frame is pending.
    update();dirty=true
 }
 function seek(t){
   play(false);orbitSpin(false);time=clamp(t,0,duration)
   holdAt=0;direction=1
   mode=''
 }
 function open(){
    if(!lit()){select('book');return}
    const p=sample()
    if(p.open<1||mode==='fold'){
       if(time>=8.31-readingTime[use].open){
          selected[use]=p.reading;time=.23
       }else time=clamp(time,.06,book()?2.19:3.46)
       mode='open';holdAt=book()?2.62:3.57
    }else{
       selected[use]=p.reading
       mode='next';time=book()?3.01:3.66
       holdAt=book()?5.25:3.675+readingTime.letter.turn+.005
    }
    direction=1
    if(view==='detail'||view==='paper')camera('paper')
    play(true)
 }
 function close(){
   if(!lit())return
   const p=sample()
   // Pull the leaf back before the gutter. Finish a turn once it passes it.
   if(p.turn>0&&p.turn<.5){direction=-1;holdAt=-1}
   else if(p.turn>0||time>=8.31-readingTime[use].open){direction=1;holdAt=8.47}
   else{direction=-1;holdAt=-1}
   if(book()&&!p.turn&&p.open===1&&time>=3.04){direction=1;holdAt=8.47}
   if(!book()&&mode==='next'){
     selected[use]=p.reading;time=5.47;direction=1;holdAt=8.47
   }
   mode='fold'
   if(view==='detail'||view==='paper')camera('bust')
   play(true)
 }
 function step(dt){
    if(!running)return
    time+=direction*speed*dt
    if(holdAt!==0&&(direction<0?time<=.14:time>=holdAt)){
      time=direction<0?.14:Math.min(holdAt,duration)
      if(mode==='next'&&!book()&&direction>0){
        selected[use]=sample().reading
        time=holdAt>=8?.19:3.58;mode=''
      }
      holdAt=0;direction=1;play(false)
    }else if(time>duration){
      if(lit()&&book())selected.book=(selected.book+1)%3
      time-=duration;mode=''
    }
    dirty=true
 }
 function update(){
   const p=sample(),fr=Math.round(time*fps)
   set('readout',time.toFixed(2)+' s  /  9.00')
   set('phase',state())
   $('timeline').value=fr
   $('timeline').style.setProperty('--frac',(100*time/duration).toFixed(3)+'%')
   $('timeline').setAttribute('aria-valuetext',time.toFixed(2)+' 秒，'+state())
   set('camera','F '+String(sceneFrame()).padStart(3,'0')+'   /   '+['棚光','夕照','月光'][keyLight])
   set('inkValue',Math.round(handPaint*100)+'%')
   set('washValue',Math.round(facePaint*100)+'%')
   for(const el of all('[data-cue]'))mark(el,el.dataset.cue===focus&&Math.abs(time-outline[use].find(q=>q[2]===el.dataset.cue)[1])<.034)
   const signature=[use,p?.reading,!!p?.open,p?.open===1].join(' ')
   if(signature===previous)return
   previous=signature
   $('back').hidden=!lit()
   $('back').disabled=!lit()||!p.open
   set('back',book()?'合书':'收信')
   set('open',!p?'拿起诗集':book()?(p.open===1?'再翻一页':'打开诗集'):(p.open===1?'下一封':'拆开信封'))
   if(p){
     const copy=editions[use][p.reading]
     set('tag',book()?'VERSE   /   '+copy.tag:'LETTER')
     set('index','0'+(p.reading+1)+' / 03')
     set('heading',copy.title);set('bodyText',copy.text);set('sign',copy.sign?'—— '+copy.sign:copy.note||'')
   }else{
     set('tag','EXPRESSION');set('heading','神情');set('index','V.21')
     set('bodyText','选「诗集」看她捏住书角，或选「信封」拆开一封信。拖动时间轴可停在任意一帧。');set('sign','')
   }
   $('copy').scrollTop=0
 }

 function lens(p){
   // [yaw, elevation, vertical span, x, y, z, distance, paper frame]
   if(view==='jewel')return [69,3,.275,.115,1.588,.026,0,'head']
   if(view==='face'){
      if(focus==='cover')return [11,1.5,.568,0,1.525,.02,0,'head']
      if(focus==='front')return [0,0,.35,0,1.568,.026,0,'head']
      if(focus==='profile')return [84,0,.389,0,1.577,.017,0,'head']
      return [7,3,.394,0,1.572,.027]
   }
   if(view==='full')return [5,2,2.17,0,.887,0]
   if(!p){
      if(focus==='rest')return [0,0,1.325,0,1.162,0]
      if(focus==='locks')return [167,1,1.334,0,1.132,-.006]
      if(view==='hands')return [19,5,.374,-.219,.901,.025,1.235]
      return [10,2,1.06,0,1.311,.074]
   }
   const o=p.open,t=p.turn
   if(view==='bust')return book()?[10,1,1.046,0,1.322,.064]:[8,3,1.332-.288*smooth(o/.32),0,1.23+.091*smooth(o/.33),.071]
   if(view==='hands')return book()?[-17,0,.706,0,1.219,.178,1.83]:[-15,7,.72-.075*smooth(o/.38),.125*(1-smooth(o/.32)),.891+.321*smooth(o/.32),.231,1.83]
   if(book()){
     if(o<.392){
       if(focus==='spine')return[-22,3,.316,.046,-.035,0,.61,'front']
       return[-13,6,.399,.058,-.005,0,.71,'front']
     }
     if(o<.914)return[-17,6,.63,-.02,1.222,.217,1.19]
     if(view==='paper')return [180,46,.531,-.005,1.222,.351,.335]
     if(focus==='support'&&(!t||t<.2))return [21,-37,.331,.112,-.083,.015,.434,'front']
     if(t>.192&&t<=.525){
       return [75-6*clamp((t-.413)/.13),5,.226,.134,-.097,.004,.177,'leaf']
     }
     if(t>.525&&t<.81)return[180,49,.522,-.028,1.191,.36,.346]
     if(t>0&&t<=.192||t>=.81)return [-139,23,.337,-.142,1.138,.29,.415]
     return [4,-17,.545,-.004,1.235,.27,.938]
   }
   if(o<.255)return[-11,4,.334,.01,-.004,0,.517,'home']
   if(o<.607)return[-17,5,.287,-.016,.019,.005,.448,'home']
   if(view==='paper'||focus==='rear')return [180,5,o<.755?.231:.274,o<.755?-.043:-.017,.003,0,o<.898?.152:.265,'paper']
   if(focus==='grasp'&&o<.824)return [111,34,.148,-.072,.033,0,.157,'paper']
   if(o<.745)return [9,8,.214,-.084,.025,.001,.303,'paper']
   if(o<.915)return [-15,5,.348,-.046,.051,.014,.572,'home']
   return [10,13,.242,-.08,.031,0,.329,'paper']
 }
 function render(capture=false){
    const p=sample(),theta=time*(2*PI/duration),clock=6.17+1.05*sin(theta)+.18*sin(2*theta)
    const hero={gait:{time:p||mood==='still'?clock:studies[mood][0],phase:.12,amount:0,run:0,travel:true},yaw:0,p:[0,0,1.136]}
    hero.recital=groundPose(hero.gait)
    const recital=visitorPose(hero,'claude','free',use)
    const head=recital.pose.Head
    head.y=(head.y||0)+.087*cos(theta)+.029*sin(3*theta)
    head.z=(head.z||0)-.032*cos(2*theta)
    const blink=t=>1-smooth(Math.abs(time-t)/.115)
    const blinkNow=Math.max(blink(.528),blink(2.882),blink(5.92),blink(8.383))
    recital.blink=blinkNow
    if(p)recital.smile=.031+.289*(1-p.open)+.1*sin(theta)**2
    else {
       if(mood==='pensive')head.x=(head.x||0)+.045
       if(mood==='speaking')recital.mouth=true
    }
    const longSide=Math.max(1,canvas.clientWidth,canvas.clientHeight)
    const scale=capture?Math.min(2880,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))/longSide:Math.min(2,Math.max(1.66,devicePixelRatio||1),1920/longSide)
    const w=Math.max(2,Math.round(canvas.clientWidth*scale)),h=Math.max(2,Math.round(canvas.clientHeight*scale))
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const [yaw,pitch,size,x,y,z,dist=0,frame='']=lens(p)
    const aspect=view==='face'?.804:view==='hands'?1.114:view==='paper'?1.116:view==='detail'?.988:.677
    const span=size*offset.zoom*Math.max(1,aspect*h/w)
    const a=(yaw+offset.yaw)*rad,b=clamp(pitch+offset.pitch,-89,89)*rad
    const dot=(v,t)=>v[0]*t[0]+v[1]*t[1]+v[2]*t[2]
    const add=(l,r,s)=>l.map((v,i)=>v+s*r[i])
    function track(result){
      const basis=frame==='head'?result.head:frame?result.folio?.[frame]:null
      const m=basis?.matrix||basis
      const rotate=v=>m?[0,1,2].map(k=>m[k]*v[0]+m[k+4]*v[1]+m[k+8]*v[2]):v
      const u=rotate([cos(a),0,-sin(a)]),v=rotate([-sin(a)*sin(b),cos(b),-cos(a)*sin(b)]),d=rotate([sin(a)*cos(b),sin(b),cos(a)*cos(b)])
      const origin=rotate([x,y,z]).map((p,i)=>p+(m?m[12+i]:0))
      const aim=add(add(origin,u,span*offset.dx),v,span*offset.dy)
      const sx=2*h/(w*span),sy=2/span
      const axis=i=>[u[i]*sx,v[i]*sy,-.246*d[i]]
      const VP=matrix(axis(0),axis(1),axis(2),[-sx*dot(u,aim),-sy*dot(v,aim),.246*dot(d,aim)])
      // Match a real close-focus lens and clip the back of the head
      // with a short near plane when looking over her shoulder.
      if(dist)for(let i=0;i<4;i++){
         const k=4*i
         VP[k+3]=i===3?1+dot(d,aim)/dist:-d[i]/dist
         VP[k+2]=1.008*VP[k+3]-(i===3?.024/dist:0)
      }
      return {VP,eye:add(aim,d,dist||3.05)}
    }
    gl.viewport(0,0,w,h)
    gl.clearColor(0,0,0,0)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    draw({VP:identity(),eye:[0,1.42,3.05],track},identity(),{guest,time:clock,recital,ortho:!dist,portrait:true,folio:p,blink:blinkNow,studyLight:keyLight,handPaint,facePaint})
 }

 $('timeline').oninput=e=>{seek(Number(e.target.value)/fps)}
 for(const id of ['ink','wash']){
   const bar=$(id)
   bar.oninput=()=>{
     const v=bar.valueAsNumber/100
     if(id==='ink')handPaint=v
     else facePaint=v
     bar.style.setProperty('--frac',bar.value+'%');dirty=true
   }
   bar.oninput()
 }
 $('lumi').onclick=()=>{
   keyLight=(keyLight+1)%3
   set('lightName',['棚光','夕照','月光'][keyLight]);dirty=true
 }
 $('speed').onclick=()=>{
   speed=speed===1?.5:speed===.5?.25:1
   set('speed',speed+'×')
 }
 $('pause').onclick=()=>play(!running)
 $('reset').onclick=home
 $('snap').onclick=()=>{
   const save=$('snap')
   save.disabled=true;render(true)
   const frame=sceneFrame(),file='Claude_v21_'+use+'_'+view+'_'+frame+'f.png'
   canvas.toBlob(async blob=>{
     save.disabled=false
     if(!blob){set('loading','保存失败，请重试');$('loading').className='warn';return}
     const a=document.createElement('a')
     a.download=file
     a.href=URL.createObjectURL(await creditedPNG(blob,frame));a.click()
     setTimeout(()=>URL.revokeObjectURL(a.href),6000)
   },'image/png')
   dirty=true
 }
 $('open').onclick=open
 $('back').onclick=close
 $('spin').onclick=()=>orbitSpin(!spin)
 for(const x of all('[data-view]'))x.onclick=()=>camera(x.dataset.view)
 for(const x of all('[data-use]'))x.onclick=()=>select(x.dataset.use)
 for(const x of all('[data-mood]'))x.onclick=()=>{
   mood=x.dataset.mood
   for(const z of all('[data-mood]'))mark(z,z===x)
   if(view!=='face')camera('face','front')
   dirty=true
 }
 const points=new Map()
 canvas.onpointerdown=e=>{
   orbitSpin(false)
   canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,[e.clientX,e.clientY])
   canvas.focus({preventScroll:true})
 }
 const pinch=()=>{const [a,b]=points.values();return a&&b?hypot(a[0]-b[0],a[1]-b[1]):0}
 const zoom=z=>{offset.zoom=clamp(z*offset.zoom,.178,3.4);dirty=true}
 function orbit(x,y){
    offset.yaw-=x
    offset.pitch=clamp(offset.pitch+y,-140,140);dirty=true
 }
 canvas.onpointermove=e=>{
   const old=points.get(e.pointerId)
   if(!old)return
   const before=pinch()
   points.set(e.pointerId,[e.clientX,e.clientY])
   const d=pinch(),x=e.clientX-old[0],y=e.clientY-old[1]
   if(before&&d){zoom(before/d);return}
   if(e.shiftKey||e.buttons===2){
     offset.dx=clamp(offset.dx-x/canvas.clientHeight,-1.4,1.4)
     offset.dy=clamp(offset.dy+y/canvas.clientHeight,-1.4,1.4)
     dirty=true
   }else orbit(x*.298,y*.268)
 }
 for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,e=>points.delete(e.pointerId))
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.ondblclick=home
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(.001*e.deltaY))},{passive:false})
 document.addEventListener('keydown',e=>{
   if(!seen||e.altKey||e.metaKey||e.ctrlKey||e.target.type==='range'||e.target.localName==='video')return
   if(e.code==='Space'&&e.target.localName!=='button'){if(!e.repeat)play(!running);e.preventDefault();return}
   if(e.code==='KeyK'&&!e.repeat){open();e.preventDefault();return}
   if(e.code==='Comma'||e.code==='Period'){seek((Math.round(time*fps)+(e.code==='Comma'?-1:1))/fps);e.preventDefault();return}
   if(e.target!==canvas||!e.key.startsWith('Arrow'))return
   orbit(e.key==='ArrowLeft'?5:e.key==='ArrowRight'?-5:0,e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0)
   e.preventDefault()
 })
 function tick(now){
    if(!seen||document.hidden){stamp=0;requestAnimationFrame(tick);return}
    const dt=stamp?clamp((now-stamp)*.001,0,.112):0
    if(!stamp||dirty||dt>.029){
      stamp=now
      step(dt)
      if(spin){offset.yaw+=dt*23;dirty=true}
      if(dirty){update();render();dirty=false}
    }
    requestAnimationFrame(tick)
 }
 select('free');time=1;camera('face','cover')
 update();render()
 const error=gl.getError()
 if(error)throw Error('WebGL '+error)
 stage.setAttribute('ready','')
 document.querySelectorAll('.desk button,.desk input').forEach(b=>b.disabled=false)
 $('back').disabled=!lit()||!sample()?.open
 document.querySelectorAll('.art button').forEach(b=>b.disabled=false)
 new ResizeObserver(()=>{dirty=true}).observe(stage)
 new IntersectionObserver(([x])=>{seen=x.isIntersecting;dirty=true;stamp=0}).observe(stage)
 canvas.addEventListener('webglcontextlost',e=>e.preventDefault())
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 requestAnimationFrame(tick)
}
document.querySelectorAll('.hero button,.desk input').forEach(b=>b.disabled=true)
inspect().catch(err=>{
 console.error(err)
 $('stage').classList.add('unavailable')
 $('loading').textContent=(String(err.message).includes('WebGL 2')?'需要 WebGL 2 才能互动。':'模型暂时无法载入。')+'下方仍可看图和下载。'
 $('loading').appendChild(Object.assign(document.createElement('button'),{textContent:'重试',onclick:()=>location.reload()}))
 document.querySelectorAll('.desk button,.desk input').forEach(b=>b.disabled=true)
})
