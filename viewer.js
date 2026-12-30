import {creditedPNG} from './studio/still.js?v=36'
import {sets,titles,lamps,presets,illumination,projector} from './studio/cinema.js'
import {composition,direct,gesture,acts,storyPage,performanceTime} from './studio/sequence.js'
import {cueAt,lastTrain,nightPassage,correction,loadType} from './studio/poem.js'
import {soundtrack} from './studio/score.js'
import restFrames from './studio/rest.js'

const $=s=>document.getElementById(s)
const score=soundtrack($('score'),$('music'))
const ink=$('ink'),wash=$('wash'),comb=$('comb')
function syncPaint(bar){
  const amount=bar.value+'%'
  $(bar.id+'Value').value=amount
  bar.style.setProperty('--frac',amount)
}
// Read the defaults from the sliders before loading the model.
for(const bar of [ink,wash,comb])syncPaint(bar)
async function inspect(){
 const typeReady=loadType()
 const [{pilotDraw,identity,matrix},{visitorPose},{groundPose},{readClaude},{editions,readingTime}]=await Promise.all(
  ['pilot.js','stance.js','gait.js','claude/actor.js?v=36','claude/library.js'].map(m=>import('./studio/'+m)))
 const stage=$('stage'),canvas=$('portrait')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,depth:true})
 if(!gl)throw Error('当前浏览器未启用 WebGL 2。')
 const nodes=restFrames,parent=[]
 nodes.forEach((n,i)=>{for(const c of n.children||[])parent[c]=i})
 const draw=pilotDraw({nodes,parent})
 const visitor=await readClaude([new URL('./assets/claude-v36-1.bin',import.meta.url),new URL('./assets/claude-v36-2.bin',import.meta.url)],null,({loaded,done})=>{
   $('loading').textContent=done?'正在准备材质…':'已载入  '+(loaded/1e6).toFixed(1)+' MB'
 })
 await typeReady
 const guest=visitor.bind(gl)
 const {hypot,cos,sin,PI}=Math,rad=PI/180,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
 const smooth=x=>clamp(x)**2*(3-2*clamp(x))
 const book=()=>use==='book',lit=()=>use!=='free',all=k=>document.querySelectorAll(k)
 const mark=(x,yes)=>{x.classList.toggle('on',yes);x.setAttribute('aria-pressed',String(yes))}
 const set=(k,v)=>{if($(k).textContent!==v)$(k).textContent=v}
 const outline={book:[['持书',.23,'spine'],['托底',2.64,'support'],['捏页',3.9,'pinch'],['松手',4.17,'flick']],
   letter:[['启封',1.593,'wax'],['捏纸',2.47,'grasp'],['抽信',2.91,'draw'],['纸背',3.233,'rear']],
   free:[['正面',1,'front'],['侧脸',.721,'profile'],['垂手',0,'rest'],['后发',1.21,'locks'],['指尖',2.22,'hang']]}
 let use='book',view='bust',focus='',keyLight=0,speed=1
 let mood='still'
 const studies={still:[1.35,'平视'],pensive:[3.73,'思索'],speaking:[1.35,'说话'],knowing:[4.82,'会意']}
 let running=!matchMedia('(prefers-reduced-motion: reduce)').matches,seen=true,dirty=true,spin=false
 let time=.16,mode='',holdAt=0,stamp=0,previous='',direction=1
 const selected={book:0,letter:0},duration=9,fps=30
 // Match the numbered Blender timeline in both the HUD and saved poses.
 const sceneFrame=()=>({book:1,letter:272,free:543})[use]+Math.round(time*fps)
 const offset={yaw:0,pitch:0,dx:0,dy:0,zoom:1}
 let lastControl=0,wide=false,setId=0,aperture=1,elapsed=0,film=null,lastFilmAct=-1,notice=0
 const lightLabel=()=>lamps[keyLight]
 let printer
 try{printer=projector(gl)}
 catch(e){console.warn('Cinema unavailable',e)}
 const scenery=Array.from(all('[data-set]'))
 const readySets=await Promise.all(scenery.map(async b=>{
   if(b.dataset.set==='studio')return true
   try{
     await b.querySelector('img').decode()
     return Boolean(printer?.use(sets.indexOf(b.dataset.set)))
   }catch{return false}
 }))
 function report(message){
   clearTimeout(notice)
   set('loading',message);$('loading').classList.add('warn')
   notice=setTimeout(()=>$('loading').classList.remove('warn'),4200)
 }
 function refreshLook(){
   comb.parentElement.hidden=keyLight<3
   set('wideSet',titles[setId]+' ›')
   set('lightName',lightLabel())
   set('depthName',['深景深','浅景深','柔焦'][aperture])
   set('cutout',setId?'透明':'存图')
   $('still').hidden=$('fstop').hidden=!setId
   stage.dataset.look=sets[setId]
   scenery.forEach(b=>mark(b,b.dataset.set===sets[setId]))
   dirty=true
 }
 function locationShot(id){
   if(id&&!printer?.use(id)){report('布景暂时不可用，可继续在棚内看模型。');return}
   setId=id;keyLight=presets[id]
   refreshLook()
 }
 for(const el of all('.art img[hidden]'))el.addEventListener('load',()=>{dirty=true})
 const clockText=n=>'00:'+String(Math.floor(n)).padStart(2,'0')
 function reveal(){
    if(!film)return
    if(stage.classList.contains('quiet'))stage.classList.remove('quiet')
    lastControl=performance.now()
 }
 for(const k of ['pointermove','pointerdown','focusin'])stage.addEventListener(k,reveal)
 stage.addEventListener('keydown',reveal)
 canvas.addEventListener('click',()=>{if(film)filmPause()})
 // Both poems use this spread. Keep the screen text selectable and the
 // English/Chinese proof marks anchored to real words, even after reflow.
 const paper=$('letterpress')
 function typesetVerse(node,pair,number,proof=false){
    node.replaceChildren()
    for(const [index,lang] of ['en','zh'].entries()){
      const run=document.createElement('span')
      run.lang=lang;run.className=lang
      const words=pair[index]
      if(proof&&(number===0||number===12)){
        const proofing=number===12
        const [target,revision]=proofing?correction[lang]:[lang==='en'?'evermore':'永远']
        const [before,after]=words.split(target)
        const ink=document.createElement('span')
        ink.className=proofing?'correction':'circle'
        ink.textContent=target
        if(proofing)ink.dataset.mark=revision
        run.append(before,ink,after)
      }else run.textContent=words
      node.append(run)
    }
 }
 function annotated(on){
    paper.classList.toggle('draft',!on)
    mark($('inkProof'),on)
    set('inkProof',on?'对照原稿':'查看回信')
    if(on)typesetVerse($('lastLine'),lastTrain.lines[13],13)
    else $('lastLine').replaceChildren()
    for(const ink of paper.querySelectorAll('.correction')){
      const [word,edit]=correction[ink.parentElement.lang]
      ink.setAttribute('aria-label',on?word+' → '+edit:word)
    }
 }
 function openPoem(poem){
    const proof=poem===lastTrain
    paper.classList.toggle('reply',proof)
    paper.classList.remove('draft')
    set('imprint',proof?'21 : 17':'月  读  星  轨')
    set('place',proof?'二号站台':'春夜渡口')
    set('leafTitle',poem.title);set('leafZh',poem.zh)
    $('recto').replaceChildren();$('verso').replaceChildren()
    paper.querySelector('.postscript').hidden=!proof
    poem.lines.forEach((pair,n)=>{
      if(proof&&n===13)return
      const p=document.createElement('p')
      typesetVerse(p,pair,n,proof)
      $(n<8?'recto':'verso').append(p)
    })
    if(proof)annotated(true)
    else $('lastLine').replaceChildren()
    paper.showModal()
    paper.scrollTop=0
 }
 $('readPoem').onclick=()=>openPoem(lastTrain)
 $('readNight').onclick=()=>openPoem(nightPassage)
 $('inkProof').onclick=()=>annotated(paper.classList.contains('draft'))
 $('fold').onclick=()=>paper.close()
 paper.onclose=()=>{stamp=0}
 paper.onclick=e=>{
    if(e.target!==paper)return
    const r=paper.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)paper.close()
 }
 let words=true
 $('words').onclick=()=>{
   words=!words
   mark($('words'),words)
   set('words',words?'字幕 开':'字幕 关')
   reveal();dirty=true
 }
 function showFrame(pos){
   if(!film)return
   const total=film.pos=clamp(pos,0,27)
   const act=Math.min(2,Math.floor(total/9))
   if(act!==lastFilmAct){
      lastFilmAct=act
      use=acts[act];mood='still'
      selected.book=0;selected.letter=0
      locationShot(act+1)
      set('reelTitle',titles[setId])
      set('reelNumber','0'+(act+1)+' / 03')
   }
   time=performanceTime(act,total-9*act)
   elapsed=total
   if(total===27&&film.playing){film.playing=false;score.stop()}
   $('readPoem').hidden=total!==27
   stage.classList.toggle('quiet',film.playing&&performance.now()-lastControl>2350)
   set('reelPlay',total===27?'重播':film.playing?'暂停':'继续')
   set('reelCounter',clockText(total)+' / 00:27')
   $('reelTime').value=Math.round(total*fps)
   $('reelTime').style.setProperty('--frac',(100*total/27).toFixed(3)+'%')
   $('reelTime').setAttribute('aria-valuetext',titles[setId]+'，'+total.toFixed(1)+' 秒')
   dirty=true
 }
 function project(pos,playing){
   if(!film)return
   reveal();stamp=0
   film.playing=playing&&pos<27
   if(film.playing)score.start(pos)
   else score.stop()
   showFrame(pos)
 }
 function filmPause(){
   if(film)project(film.pos===27?0:film.pos,!film.playing)
 }
 function suspendFilm(){
   if(film?.playing)project(film.pos,false)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendFilm()})
 window.addEventListener('pagehide',suspendFilm)
 $('music').onclick=()=>{
   if(!film)return
   reveal()
   score.toggle(film.pos,film.playing)
 }
 function lockPage(on){
   for(const el of all('header,footer,.desk,main>.folio'))el.inert=on
   stage.classList.toggle('projecting',on)
   $('screening').hidden=!on
   document.body.classList.toggle('showing',on)
   if(on){
     stage.setAttribute('role','dialog');stage.setAttribute('aria-modal','true')
     canvas.tabIndex=wide?0:-1
   }else{
     stage.removeAttribute('role');stage.removeAttribute('aria-modal')
     canvas.tabIndex=0
   }
 }
 function toggleWide(){
   if(film)return
   wide=!wide
   lockPage(wide)
   $('screening').hidden=true
   $('wideActions').hidden=$('wideSet').hidden=!wide
   stage.classList.toggle('wide',wide)
   setWideLabel()
   dirty=true
   $('wide').focus({preventScroll:true})
 }
 function setWideLabel(){
   $('wide').querySelector('span').textContent=wide?'返回':'宽幕'
   mark($('wide'),wide)
 }
 $('wide').onclick=toggleWide
 $('widePlay').onclick=()=>play(!running)
 $('wideSet').onclick=()=>{
   let next=setId
   do{next=(next+1)%sets.length}
   while(next!==setId&&next!==0&&!printer?.use(next))
   locationShot(next)
 }
 for(const b of all('[data-gear]'))b.onclick=()=>select(b.dataset.gear)
 function watch(){
   if(film)return
   film={saved:{use,view,focus,keyLight,speed,mood,time,mode,holdAt,direction,running,spin,elapsed,aperture,setId,
     selected:{...selected},offset:{...offset}},pos:0,playing:true}
   mode='';holdAt=0;spin=false;direction=1;aperture=1;stamp=0;lastFilmAct=-1
   Object.assign(offset,{yaw:0,pitch:0,dx:0,dy:0,zoom:1})
   reveal();lockPage(true)
   $('reelPlay').focus({preventScroll:true});project(0,!document.hidden)
 }
 function leave(){
    if(!film)return
    score.stop()
    const old=film.saved
    reveal()
    film=null;lastFilmAct=-1
    Object.assign(offset,old.offset);Object.assign(selected,old.selected)
    ;({use,view,focus,keyLight,speed,mood,time,mode,holdAt,direction,running,spin,elapsed,aperture,setId}=old)
    lockPage(false)
    refreshLook()
    stamp=0;dirty=true
    $('watch').focus({preventScroll:true})
 }
 $('watch').onclick=watch
 $('reelPlay').onclick=filmPause
 $('reelNext').onclick=()=>project(((lastFilmAct+1)%3)*9,true)
 $('leave').onclick=leave
 $('reelTime').oninput=e=>project(e.target.valueAsNumber/fps,false)
 for(const b of scenery)b.onclick=()=>locationShot(sets.indexOf(b.dataset.set))
 $('fstop').onclick=()=>{aperture=(aperture+1)%3;refreshLook()}
 document.addEventListener('keydown',e=>{
    if(paper.open)return
    if(wide&&e.code==='Escape'){e.preventDefault();toggleWide();return}
    if(!film)return
    if(e.code==='Escape'){e.preventDefault();leave()}
    else if((e.code==='KeyC'||e.code==='KeyM')&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
      e.preventDefault();$(e.code==='KeyM'?'music':'words').click()
    }
    else if(e.code==='Space'&&!e.repeat&&e.target.localName!=='button'){e.preventDefault();filmPause()}
    else if((e.code==='ArrowRight'||e.code==='ArrowLeft')&&e.target.type!=='range'){
      e.preventDefault();project((Math.round(film.pos*fps)+(e.code==='ArrowRight'?1:-1))/fps,false)
    }
 })

 function sample(){
   if(film)return storyPage(lastFilmAct,time)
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
   set('playText',v?'暂停':'继续');set('widePlay',v?'暂停':'继续')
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
    if(v==='portrait'){v='face';preset='cover'}
    home();view=v;focus=preset
    for(const x of all('[data-view]'))mark(x,x.dataset.view===(preset==='cover'?'portrait':v))
 }
 function select(k){
    const previousProp=sample()
    if(previousProp)selected[use]=previousProp.reading
    use=k;time=.18;direction=1;mode='';holdAt=0
    $('moods').hidden=lit()
    $('moods').parentElement.classList.toggle('musing',!lit())
    $('mainShot').hidden=lit()
    camera(lit()?'bust':'portrait');play(!matchMedia('(prefers-reduced-motion: reduce)').matches)
    for(const x of all('[data-use]'))mark(x,x.dataset.use===use)
    for(const x of all('[data-gear]'))mark(x,x.dataset.gear===use)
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
   set('camera','F '+String(sceneFrame()).padStart(3,'0')+'   /   '+titles[setId])
   for(const el of all('[data-cue]'))mark(el,el.dataset.cue===focus&&Math.abs(time-outline[use].find(q=>q[2]===el.dataset.cue)[1])<.034)
   const signature=[use,p?.reading,!!p?.open,p?.open===1].join(' ')
   if(signature===previous)return
   previous=signature
   $('back').hidden=!lit()
   $('back').disabled=!lit()||!p.open
   set('back',book()?'合书':'收信')
   set('open',!p?'拿起诗集':book()?(p.open===1?'再翻一页':'打开诗集'):(p.open===1?'下一封':'拆开信封'))
   const copy=p&&editions[use][p.reading]
   $('readNight').hidden=!copy?.poem
   $('bodyText').classList.toggle('bilingual',!!copy?.poem)
   if(copy){
     set('tag',book()?'VERSE   /   '+copy.tag:'LETTER')
     set('index','0'+(p.reading+1)+' / 03')
     set('heading',copy.title)
     if(copy.poem){
       const lines=copy.poem.lines.map((pair,n)=>{
         const line=document.createElement('span')
         typesetVerse(line,pair,n)
         return line
       })
       $('bodyText').replaceChildren(...lines)
     }else set('bodyText',copy.text)
     set('sign',copy.sign?'—— '+copy.sign:copy.note||'')
   }else{
     set('tag','EXPRESSION');set('heading','神情');set('index','V.36')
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
   if(view==='paper'||focus==='rear'){
      // Look over the folded seal, then settle squarely on the type once
      // the note clears the pocket. Reverse the move for the next note.
      const slip=o+(.623-o)*smooth((Math.min(t,1-t)-.045)/.435)
      const clear=smooth((slip-.812)/.089)
      return [161+19*clear,33-25*clear,.221+.016*clear,-.021+.017*clear,.003,0,.165+.073*clear,'paper']
   }
   if(focus==='grasp'&&o<.824)return [133,32,.157,-.07,.032,0,.169,'paper']
   if(o<.745)return [9,8,.214,-.084,.025,.001,.303,'paper']
   if(o<.915)return [-15,5,.348,-.046,.051,.014,.572,'home']
   return [10,13,.242,-.08,.031,0,.329,'paper']
 }
 function render(capture=false,transparent=false){
    const p=sample(),theta=time*(2*PI/duration),clock=film?elapsed+5.73:6.17+1.05*sin(theta)+.18*sin(2*theta)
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
    if(film)gesture(lastFilmAct,time,recital)
    const cue=film&&words&&!capture?cueAt(elapsed):null
    if(film&&!capture){
      let en=cue?[cue.line,cue.extra].filter(Boolean).join(' '):''
      let zh=cue?.zh||''
      if(cue?.id==='proof'&&cue.clock>.65){
        en+=' → '+en.replace(...correction.en)
        zh+=' → '+zh.replace(...correction.zh)
      }
      set('spokenEn',en);set('spokenZh',zh)
    }
    const longSide=Math.max(1,canvas.clientWidth,canvas.clientHeight)
    const scale=capture?Math.min(2880,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))/longSide:Math.min(2,Math.max(1.66,devicePixelRatio||1),1920/longSide)
    const w=Math.max(2,Math.round(canvas.clientWidth*scale)),h=Math.max(2,Math.round(canvas.clientHeight*scale))
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    const art=film?direct(lastFilmAct,elapsed-9*lastFilmAct,w/h):setId?composition(setId,view,focus,w/h,elapsed,offset):null
    const [yaw,pitch,size,x,y,z,dist=0,frame='']=art?.shot||lens(p)
    const contact=[0,0,1,0]
    // Hold enough horizontal space for the fingers on portrait screens.
    const filmWidth=art?.safeWidth??.745
    const aspect=film ? filmWidth : view==='face'?.804:view==='hands'?1.114:view==='paper'?1.116:view==='detail'?.988:.677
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
      const lift=!film&&setId&&view==='full'?Math.max(0,span-2.35)*.342:0
      const aim=add(add(origin,u,span*offset.dx),v,span*offset.dy+lift)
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
      if(art){
        // Shift the film back without yawing around the subject.
        for(let k=0;k<16;k+=4)VP[k]+=art.x*2*VP[k+3]
        const foot=VP[15]
        if(!frame&&foot>.1&&span>1.53){
          contact[0]=.5+.5*VP[12]/foot;contact[1]=.5-.5*VP[13]/foot
          contact[2]=1/(span*foot);contact[3]=smooth((span-1.53)/.39)*smooth((contact[1]-.698)/.116)
        }
      }
      return {VP,eye:add(aim,d,dist||3.05),lighting:illumination(keyLight,u,v,d,elapsed)}
    }
    gl.viewport(0,0,w,h)
    gl.clearColor(0,0,0,0)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    draw({VP:identity(),eye:[0,1.42,3.05],track},identity(),{guest,time:clock,recital,ortho:!dist,portrait:true,folio:p,lookAtLens:!!film,blink:recital.blink,studyLight:keyLight,handPaint:ink.valueAsNumber/100,facePaint:wash.valueAsNumber/100,hairPaint:comb.valueAsNumber/100})
    if(art&&!transparent)printer.develop({...art,set:setId,seconds:elapsed,aperture,contact,
      cue,floor:!film&&(view==='full'||contact[3]>0&&contact[1]<1.031),fade:capture?1:art.fade})
 }

 for(const bar of [ink,wash,comb])bar.oninput=()=>{syncPaint(bar);dirty=true}
 $('timeline').oninput=e=>{seek(Number(e.target.value)/fps)}
 $('lumi').onclick=()=>{
   const cycle=setId?[3,4,5,0]:[0,1,2]
   keyLight=cycle[(cycle.indexOf(keyLight)+1)%cycle.length]
   refreshLook()
 }
 $('speed').onclick=()=>{
   speed=speed===1?.5:speed===.5?.25:1
   set('speed',speed+'×')
 }
 $('pause').onclick=()=>play(!running)
 $('reset').onclick=home
 async function snapshot(button,transparent){
   button.disabled=true
   try{
     render(true,transparent)
     const frame=film?Math.round(fps*film.pos):sceneFrame()
     const prop=film&&lastFilmAct===2?'reply':use
     const id=transparent?'':sets[setId]
     const file='Claude_v36_'+(id?id+'_':'')+prop+'_'+(film?'film':view)+'_'+frame+'f.png'
     const blob=await new Promise(done=>canvas.toBlob(done,'image/png'))
     if(!blob)throw Error('Empty PNG')
     const a=document.createElement('a')
     a.download=file
     a.href=URL.createObjectURL(await creditedPNG(blob,frame,id))
     a.click()
     setTimeout(()=>URL.revokeObjectURL(a.href),6000)
   }catch(e){
     console.warn('PNG',e)
     report('保存失败，请重试')
   }finally{button.disabled=false;dirty=true}
 }
 $('snap').onclick=e=>snapshot(e.currentTarget,true)
 for(const k of ['still','reelSave'])$(k).onclick=e=>snapshot(e.currentTarget,false)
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
   if(film)return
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
 canvas.ondblclick=()=>{if(!film)home()}
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(!film)zoom(Math.exp(.001*e.deltaY))},{passive:false})
 document.addEventListener('keydown',e=>{
   if(e.defaultPrevented||film||paper.open||!seen||e.altKey||e.metaKey||e.ctrlKey||e.target.type==='range'||e.target.localName==='video')return
   if(e.code==='Space'&&e.target.localName!=='button'){if(!e.repeat)play(!running);e.preventDefault();return}
   if(e.code==='KeyK'&&!e.repeat){open();e.preventDefault();return}
   if(e.code==='Comma'||e.code==='Period'){seek((Math.round(time*fps)+(e.code==='Comma'?-1:1))/fps);e.preventDefault();return}
   if(e.target!==canvas||!e.key.startsWith('Arrow'))return
   orbit(e.key==='ArrowLeft'?5:e.key==='ArrowRight'?-5:0,e.key==='ArrowUp'?5:e.key==='ArrowDown'?-5:0)
   e.preventDefault()
 })
 function tick(now){
    if(!seen||document.hidden||paper.open){stamp=0;requestAnimationFrame(tick);return}
    const dt=stamp?clamp((now-stamp)*.001,0,.112):0
    if(!stamp||dirty||dt>.029){
      stamp=now
      if(film){
        if(film.playing)showFrame(score.read())
      }else{
        if(running)elapsed+=dt*speed
        step(dt)
        if(spin){offset.yaw+=dt*23;dirty=true}
      }
      if(dirty){if(!film)update();render();dirty=false}
    }
    requestAnimationFrame(tick)
 }
 const query=new URLSearchParams(location.search)
 const startAt=sets.indexOf(query.get('set')||'station')
 const first=startAt<0?1:startAt
 locationShot(readySets[scenery.findIndex(b=>b.dataset.set===sets[first])]?first:0)
 select('letter');time=.70
 update();render()
 const error=gl.getError()
 if(error)throw Error('WebGL '+error)
 stage.setAttribute('ready','')
 document.querySelectorAll('.desk button,.desk input').forEach(b=>b.disabled=false)
 $('back').disabled=!lit()||!sample()?.open
 document.querySelectorAll('.art button').forEach(b=>{if(b.id!=='music')b.disabled=false})
 scenery.forEach((b,i)=>{b.disabled=!readySets[i]})
 $('watch').disabled=readySets.includes(false)
 if(!setId&&first)report('布景载入失败，已切换至棚拍。')
 if(query.get('play')==='1'&&!$('watch').disabled&&!matchMedia('(prefers-reduced-motion: reduce)').matches)watch()
 if(!film&&query.get('wide')==='1')toggleWide()
 const resize=new ResizeObserver(()=>{dirty=true})
 resize.observe(stage);resize.observe(canvas)
 new IntersectionObserver(([x])=>{seen=x.isIntersecting;dirty=true;stamp=0}).observe(stage)
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();suspendFilm()})
 canvas.addEventListener('webglcontextrestored',()=>location.reload())
 requestAnimationFrame(tick)
}
document.querySelectorAll('.hero button:not(#music),.desk input').forEach(b=>b.disabled=true)
inspect().catch(err=>{
 console.error(err)
 $('stage').classList.add('unavailable')
 $('loading').textContent=(String(err.message).includes('WebGL 2')?'需要 WebGL 2 才能互动。':'模型暂时无法载入。')+'下方仍可看图和下载。'
 $('loading').appendChild(Object.assign(document.createElement('button'),{textContent:'重试',onclick:()=>location.reload()}))
 document.querySelectorAll('.desk button,.desk input').forEach(b=>b.disabled=true)
})
