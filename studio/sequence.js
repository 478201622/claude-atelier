// The three acts share the interactive rig. Camera and acting are sampled
// from the same absolute film time, including on pause or reverse scrub.
// A cut changes the lens. It never interpolates between unrelated props.
// Film gate coordinates are fractions of the frame, before user pan/zoom.
const clamp=t=>Math.max(0,Math.min(1,t))
const ease=t=>{t=clamp(t);return t*t*(3-2*t)}
const mix=(a,b,u)=>a+(b-a)*u
const drift=(x=0,y=0,push=0)=>({x,y,push})

export function composition(set,view,focus,ratio,elapsed,offset){
  const factor=clamp((ratio-.54)/.77)
  const close=view==='detail'||view==='paper'||focus==='front'||focus==='profile'||view==='jewel'||view==='hands'
  const landscape=view==='full'
  const wind=Math.sin(elapsed*.324),breath=Math.sin(elapsed*.48)
  const room=landscape||focus==='cover'||view==='bust'?1:.59
  const shift=close?0:room*factor*[0,.136,.122,-.083][set]
  const angle=[0,22,15,-19][set]
  const portrait=focus==='cover'
  const shot=portrait?[angle+wind*1.66,1.47+breath*.39,.714+.012*wind,0,1.467,.024,1.63,'head']:null
  const crop=drift(.009*wind-.021*Math.sin(offset.yaw*Math.PI/180),.0039*breath,
    (close?.093:landscape?.001:.032)+clamp(.84-offset.zoom)*.158)
  return {shot,insert:view==='paper'||focus==='pinch'||focus==='flick',x:shift,drift:crop,fade:1,blur:close?20:landscape?4:portrait?12:10}
}

export const acts=['letter','book','free']
// Pairs of score seconds and pose seconds within each nine-second act.
// Ease the entire performance together so the paper stays between the fingers.
// The weather, camera, typography and score keep running on real time.
const phrasing=[
  // Break the seal, pull, read, catch the piano pickup, look up.
  [[0,0],[.54,.4],[.69,.69],[.96,1.08],[1.62,1.77],[1.94,1.883],
   [2.252,1.98],[2.53,2.43],[2.825,2.89],[3.13,3.28],[3.38,3.455],
   [3.916,4.104],[5.32,5.20],[5.48,5.36],[5.58,5.45],[5.86,5.86],
   [6.44,6.27],[6.765,6.7],[7.67,7.24],[7.87,7.54],[8.10,7.922],[8.77,8.62],[9,9]],
  // Turn across the pizzicato run, let the empty line hang, then close the book.
  [[0,0],[.50,.52],[.86,1.18],[1.40,1.82],[1.75,1.891],[2.21,2.175],
   [2.46,2.36],[2.82,2.94],[3.09,3.47],[3.378,3.861],[3.65,3.957],[3.97,4.688],
   [4.22,5.056],[4.41,5.17],[5.60,5.27],[6.25,5.87],[6.65,6.155],
   [6.76,6.36],[7.18,6.91],[7.51,7.18],[7.78,7.43],[7.93,7.67],
   [8.26,8.235],[8.64,8.52],[9,9]],
  // Change one word, gather weight, release on the rising strings at 22.95 s.
  [[0,0],[.56,.475],[.815,.79],[.96,1.1],[1.25,1.23],[1.74,1.97],
   [2.4,2.573],[2.77,2.76],[3.047,3.32],[3.2,3.58],[3.32,3.66],[3.55,4.008],
   [3.81,4.105],[4.13,4.26],[4.28,4.427],[4.43,4.817],[4.56,4.91],
   [4.947,5.3],[5.34,5.77],[5.875,6.12],[6.48,6.43],[6.67,6.98],
   [7.09,7.82],[7.355,8.275],[8.12,8.60],[9,9]]
]
export function performanceTime(act,t){return curve(t,phrasing[act])[0]}

export function direct(act,t,ratio) {
  let shot,x,blur,frame
  const wide=clamp((ratio-.48)/.89)
  if(act===0){
    if(t<2.25){
      // Establish the platform, then cut on the lifting arm.
      const k=.51*rise(0,.91,t)+.34*rise(1.82,2.48,t)
      shot=[27-9*k,1.1,1.585-.326*k,0,1.116+.099*k,.075,2.937]
      x=.142-k*.036;blur=6.31+k*2.2;frame=drift(.008*k,.02*k,k*.043)
    }else if(t<3.39){
      const k=rise(2.39,3.23,t)
      shot=[-21+13*k,8-3*k,.321+.002*k,-.029-.077*k,.019+.083*k,.023,.738,'home']
      x=-.04;blur=28;frame=drift(-.025,.024,.152)
    }else if(t<5.55){
      const k=.86*rise(3.39,4.26,t)+.14*rise(4.26,5.51,t)
      shot=[177+3*k,6-5*k, .154-.016*k,-.002,.001,0,.236,'paper']
      x=-.039+.029*k;blur=25;frame=drift(-.011,0,.103)
    }else{
      const k=.57*rise(5.51,6.29,t)+.43*rise(7.68,8.54,t)
      shot=[16+19*k,2.1-.86*k,.66-.188*k,.008,1.452+.074*k,.062,1.58-.227*k]
      x=.084+.044*k;blur=8.7+8*k;frame=drift(.014-.028*k,-.006,.032+.087*k)
    }
  }else if(act===1){
    if(t<3.08){
      const k=.38*rise(0,1.38,t)+.35*rise(2.32,3.11,t)
      shot=[-12+17*k,4.7-3*k,1.283-.314*k,0,1.232+.115*k,.062,2.341]
      x=.081+.041*k;blur=10+k*3;frame=drift(.017*k,0,.034*k)
    }else if(t<3.65){
      const k=.44*rise(3.08,3.7,t)
      shot=[68+6*k,7-2*k,.256-.02*k,.123,-.089,.004,.192,'leaf']
      x=-.019;blur=26;frame=drift(.008,-.036,.127)
    }else if(t<6.54){
      const k=.96*rise(3.75,4.85,t)+.04*rise(4.85,6.54,t)
      shot=[181-2*k,45+2*k,.428-.134*k,.0,1.22,.362,.322]
      x=.028;blur=23;frame=drift(-.018,-.025,.165)
    }else{
      const k=.31*rise(6.65,7.29,t)+.55*rise(7.91,8.58,t)
      shot=[25-11*k,3.48-k,.572+.134*k,0,1.482-.081*k,.024,1.595]
      x=.131-.031*k;blur=15+k*3;frame=drift(-.021,0,k*.046+.042)
    }
  }else{
    if(t<1.67){
      const k=.285*rise(0,.73,t)+.61*rise(.83,1.75,t)
      shot=[-71+23*k,-4.1+3*k,1.846-.683*k,0,1.015+.186*k,.052,2.807]
      x=-.12-.057*k;blur=3.1+k*5.6;frame=drift(-k*.038,-.008,k*.061)
    }else if(t<2.80){
      const k=.71*rise(1.67,2.59,t)
      shot=[-52+23*k,16-16*k,.247+.084*k,.012,.004,.001,.792,'plane']
      x=-.096;blur=26;frame=drift(-.024,.0,.127)
    }else if(t<4.20){
      const k=.42*rise(2.80,3.12,t)+.51*rise(3.38,3.88,t)
      shot=[-21+31*k,1.78-k*4,.661-.173*k,-.012,1.471+.056*k,.069,1.733]
      x=-.108;blur=14+2*k;frame=drift(.006*k,-.015,.085*k)
    }else if(t<6.62){
      const wind=rise(4.20,4.73,t),fly=rise(4.76,6.46,t)
      shot=[-36-5*wind+10*fly,-6+5*fly,1.076+.301*fly,0,1.309+.097*fly+.084*rise(4.78,5.36,t),.081,2.266]
      x=-.132-.12*fly;blur=7.9;frame=drift(.014+.041*fly,.012,.019)
    }else{
      const k=.82*rise(6.62,7.39,t)+.18*rise(7.39,8.56,t)
      shot=[-7+27*k,1.3-2*k,.765-.194*k,.024,1.429+.061*k,.097,1.743]
      x=-.159;blur=11.7+6*k;frame=drift(-.034+.026*k,-.009,.069*k)
    }
  }
  // The film gate narrows on tablets and phones. Frame the entire letter,
  // both facing pages, and the space from the shoulder to the moon.
  let safeWidth=shot[7]==='home'?1.16:.745,shift=x*wide
  if(shot[7]==='paper')safeWidth=1.34
  if(shot[7]==='plane')safeWidth=1.077
  if(act===1&&t>=3.08&&t<6.54)safeWidth=t<3.65?1.22:1.166
  if(act===2&&t<1.67)safeWidth=.975
  if(act===2&&t>=4.20&&t<6.62){
    const chase=rise(4.73,5.48,t)
    safeWidth=1.04+.585*chase
    const crop=1-rise(.97,1.95,ratio)
    shift=mix(shift,-.106-.194*chase,crop)
    shot[4]-=(.124+.279*(1-rise(.68,.97,ratio)))*crop*chase
  }
  const fade=(act===0?ease((t+.085)/.389):ease((t+.11)/.206))*(act===2?1:ease((9.137-t)/.29))
  // Start on the horizon; echo the pull when the moon comes into view.
  // Both pulls finish before the close work or the turn to camera.
  const rack=act===1?0:1-ease((t-.28)/(act===0?.70:.61))
  return {shot,safeWidth,insert:act===1&&t>=3.08&&t<6.54,x:shift,blur:blur*(1-rack),fade,drift:frame,rack}
}

// Stop on a held key without pausing the cloth or cutting the actor.
// The slope vanishes at a reversal. Keys on one continuing arc keep a
// common velocity on either side, even on a backwards timeline seek.
export function curve(t,rows){
  if(t<=rows[0][0])return rows[0].slice(1)
  let j=1
  while(j<rows.length&&rows[j][0]<t)j++
  if(j===rows.length)return rows[j-1].slice(1)
  const a=rows[j-1],b=rows[j],dt=b[0]-a[0],u=(t-a[0])/dt
  const slope=(i,c)=>{
    const m=rows[i-1],p=rows[i],n=rows[i+1]
    if(!m||!n)return 0
    const s=(p[c]-m[c])/(p[0]-m[0]),q=(n[c]-p[c])/(n[0]-p[0])
    return s*q<=0?0:2*s*q/(s+q)
  }
  const out=[]
  for(let c=1;c<b.length;c++){
    out.push(mix(a[c],b[c],ease(u))+dt*u*(1-u)*((1-u)*slope(j-1,c)-u*slope(j,c)))
  }
  return out
}
const deg=Math.PI/180
const rise=(a,b,t)=>ease((t-a)/(b-a))
const bell=(t,a,b,c,d)=>rise(a,b,t)*(1-rise(c,d,t))

// Torso pitch, turn, roll, then weight shift in mm. The feet are solved
// separately. The eyes initiate the turn, then the neck, chest and hem.
const chest=[
  [[0,-1.8,-13,1,-12,0,-7],[.9,.5,-11,1,-11,0,-4],
   [1.68,5,-1,-1,8,-9,4],[2.16,3,2,-1,12,-4,6],[3.42,4,7,1,3,0,2],
   [4.64,6,6,2,-9,-4,6],[5.23,6.3,6.4,2,-10,-5,6],
   [5.67,-1.3,-3,.4,-19,0,-14],[6.43,-.4,-4,0,-15,0,-11],
   [7.33,2,3,1,4,-3,1],[7.89,-1,15,-2,15,-1,7],[9,-1.6,18,-1,22,0,8]],
  [[0,-2,-12,2,-18,-1,0],[.68,-1,-12,2,-18,-2,0],
   [1.86,3,5,-1,9,-5,8],[2.47,2,5,0,9,-3,7],[3.39,5,-3,1,-4,-5,12],
   [4.35,3,2,0,6,-3,10],[5.51,4.2,0,0,-2,-4,10],[6.16,5.7,-3,.7,-4,-5,9],
   [6.55,1.6,-4,1,-6,-2,3],[7.43,-3.3,-12,2.4,-22,-1,-14],
   [7.76,-1.2,-10,1,-16,-2,-5],[8.72,-1.6,5,-1,8,0,0],[9,-1.4,6,-1,9,0,0]],
  [[0,1,-23,1,-14,0,-7],[.84,2,-26,1,-17,-4,-8],[1.25,2,-24,2,-18,-8,-8],
   [2.15,-3,9,-2,13,-3,7],[2.61,-1,15,-1,18,-1,11],[3.12,.2,14,0,11,-2,6],
   [3.92,2,16,1,10,-5,1],[4.36,1,13,.5,2,-8,-7],[4.9,-6,-7,5,-35,-24,-28],
   [5.04,-4,-3,4,-23,-26,-21],[5.31,5.6,31,-2.8,21,-13,35],
   [5.53,8.4,40,-4.5,48,-15,66],[5.85,6.7,39,-3,46,-10,62],
   [6.62,-2,32,.4,38,1,54],[7.44,-2.9,29,.7,27,0,45],[8.24,-.1,25,.9,17,-4,32],[9,-1.35,26,.55,18,0,31]]
]
const neck=[
  [[0,-5,-13,-2],[.55,-3,-12,-2],[.95,10,2,1],[1.7,19,5,2],[2.18,16,2,1],
   [3.37,19,-10,-2],[4.08,14,-15,-3],[4.8,13,-12,-4],
   [5.35,15,-11,-4],[5.64,2,9,1],[6.29,3.2,7,1],[6.95,11,-6,2],
   [7.26,12,-6,1],[7.7,-7,19,-3],[8.42,-5,18,-2],[9,-3,15,-2]],
  [[0,1,10,-3],[.68,5,9,0],[1.82,15,-7,-1],[2.28,13,4,.5],
   [3.41,17,-8,-3],[4.46,15,6,2],[5.68,18,4,1],[6.27,16,-4,0],
   [6.62,3,4,-2],[6.95,1,6,-2],[7.27,9,3,-1],[7.68,10,2,0],
   [8.15,-3,15,1],[8.62,-1,15,.7],[9,-.7,14,.6]],
  [[0,7,-1,-2],[.85,5,-3,-3],[1.18,-4,14,-2],[1.78,-8,27,1.5],
   [2.53,-5,19,1.2],[3.21,8,-12,-2],[3.65,8,-13,-2],[4.15,-6,17,2],
   [4.75,-5,30,4],[5.06,-6,31,4],[5.36,-15.7,11,1],[5.67,-21,6,-1],
   [6.38,-14.9,14,-1.8],[7.38,-8,14,-2],[7.86,-6,13,-1.2],[8.43,2.8,-1,.5],[9,.9,-1.8,1.6]]
]
// Eye darts precede large changes of gaze. The blank line is the one
// passage she reads twice. Last channel is a breath, not a speech loop.
const eyes=[
  [[0,-.48,.13,.12,0],[.61,-.42,.1,.1,0],[.78,.18,-.52,.05,0],
   [1.98,.05,-.49,.08,0],[3.18,-.26,-.52,.14,0],[4,-.31,-.4,.14,0],
   [4.46,.12,-.39,.09,0],[4.56,-.28,-.48,.09,0],[5.14,.05,-.41,.08,0],
   [5.38,.08,-.42,.06,0],[5.45,.53,.07,.72,.23],[5.92,.32,.01,.5,.16],
   [6.32,.26,.01,.3,.04],[6.43,-.21,-.37,.17,0],[7.16,-.11,-.33,.16,0],
   [7.27,.65,.33,.34,.06],[7.89,.27,.18,.23,.07],[9,.19,.11,.14,0]],
  [[0,.14,-.03,.09,0],[.45,.27,-.26,.04,0],[.7,-.29,-.43,.08,0],
   [1.97,-.23,-.54,.03,0],[2.35,.14,-.45,.05,0],[2.61,-.36,-.39,.06,0],
   [3,-.42,-.54,.07,0],[3.91,-.21,-.6,.07,0],[4.57,.29,-.48,.14,0],
   [5.08,-.24,-.5,.16,0],[5.5,.19,-.51,.12,0],[5.6,-.12,-.53,.15,0],
   [6.11,-.12,-.55,.14,0],[6.24,.29,-.06,.57,.17],[6.72,.18,.03,.32,.06],
   [7.05,.11,.02,.11,0],[7.8,.08,.04,.14,0],[8.11,.36,.11,.18,.08],[9,.22,.03,.09,0]],
  [[0,.14,-.32,.09,0],[.77,.11,-.31,.09,0],[.91,.7,.21,.47,.08],
   [1.78,.47,.17,.25,.11],[2.41,.28,.09,.16,.05],[2.72,.06,-.1,.13,0],
   [2.86,-.39,-.48,.09,0],[3.58,-.32,-.41,.13,0],[3.78,.59,.25,.28,.08],
   [4.72,.47,.13,.11,0],[5.16,.33,.08,.14,0],[5.42,.22,.31,.32,.22],
   [6.14,.33,.15,.25,.16],[7.26,.28,.12,.11,.02],[8.09,.24,.04,.1,0],
   [8.28,-.12,-.04,.08,0],[9,-.08,-.035,.09,.02]]
]
const lids=[
  [[.72,.794,.812,.924],[2.095,2.167,2.194,2.29],[6.22,6.295,6.34,6.45],[7.22,7.292,7.302,7.411]],
  [[.55,.62,.655,.765],[2.41,2.485,2.5,2.61],[7.015,7.16,7.51,7.72]],
  [[1.03,1.111,1.132,1.23],[3.39,3.53,3.662,3.822],[5.13,5.206,5.22,5.296],[7.55,7.66,7.77,7.92]]
]

export function gesture(act,t,take){
  const [rx,ry,rz,x,y,z]=curve(t,chest[act])
  const [pitch,yaw,roll]=curve(t,neck[act])
  const [look,lift,alert,breath]=curve(t,eyes[act])
  const root=take.pose.Body
  root.t=[root.t[0]+x/1000,root.t[1]+y/1000,root.t[2]+z/1000]
  Object.assign(root,{x:rx*deg,y:ry*deg,z:rz*deg})
  Object.assign(take.pose.Head,{x:pitch*deg,y:yaw*deg,z:roll*deg})
  take.blink=Math.max(...lids[act].map(row=>bell(t,...row)))
  take.mouth=false
  const think=act===0?bell(t,4.38,4.8,5.32,5.58):act===1?bell(t,5.52,6.18,6.62,7.01):bell(t,4.05,4.67,5.15,5.41)
  const smile=act===0?.027*rise(7.51,8.71,t):act===1?.134*rise(7.37,8.19,t):
    .021+.185*bell(t,3.37,3.97,4.52,5.16)+.092*rise(6.29,7.12,t)+.492*rise(7.81,8.76,t)
  const trail=[],liftHair=[]
  for(let i=0;i<3;i++){
    const u=t-.105*i
    const gust=bell(u,.77,1.49,1.7,2.71),send=bell(u,4.82,5.48,5.61,6.79)
    const lag=bell(u,1.91,2.52,2.64,3.52)+bell(u,5.85,6.4,6.61,7.88)
    trail.push(act===2?-.136*gust-.164*send+.05*lag:
      -.057*bell(u,6.86,7.73,7.92,8.96))
    liftHair.push(act===2?.108*gust+.14*send+.031*lag:.022*bell(u,4.68,5.69,5.84,6.54))
  }
  take.acting={act,t,look,lift,alert,breath,think,smile,trail,liftHair,
    balance:.62*bell(t,1.12,1.81,1.99,2.91)+bell(t,4.36,5.31,5.47,6.82),
    extension:bell(t,4.78,5.43,5.51,6.29)}
  // Only the leading foot steps. Keep both heels planted during the throw.
  if(act===2){
    const u=rise(4.57,5.19,t)
    const foot=take.feet.find(f=>f.side>0)
    foot.ankle=[foot.ankle[0]+u*23,foot.ankle[1],foot.ankle[2]+u*86]
    foot.lift+=17*Math.sin(Math.PI*u)
    foot.knee=[foot.knee[0]+u*21,foot.knee[1],foot.knee[2]+u*84]
  }
}
export function storyPage(act,t){
  if(act===2)return null
  if(!act){
    // Keep the slip out when she looks up. Do not rewind the opening.
    const open=clamp((t-.64)/2.84)
    const [x,y,z,a,b,c]=curve(t,[
      [0,0,0,0,0,0,0],[3.45,0,0,0,0,0,0],[4.1,7,28,-6,4,4,-2],
      [5.23,7,29,-6,4,4,-2],[5.85,-18,-27,-7,-4,-5,6],
      [6.9,2,23,2,1,1,-3],[7.25,2,24,2,1,1,-3],[8.43,-10,-68,-7,-4,4,-5],[9,-10,-70,-7,-4,4,-5]
    ])
    return {kind:'letter',page:0,next:0,reading:0,open,turn:0,script:true,
      motion:[x*.001,y*.001,z*.001,a*deg,b*deg,c*deg]}
  }
  const open=clamp((t-.53)/1.66)*(1-rise(6.62,7.67,t))
  const turn=clamp((t-3.04)/2.08),turned=turn===1
  const [x,y,z,a,b,c]=curve(t,[
    [0,-4,4,-6,1,3,0],[.53,0,0,0,0,0,0],[2.18,0,0,0,0,0,0],
    [3.26,0,0,0,0,0,0],[5.29,0,0,0,0,0,0],[6.11,0,0,0,0,0,0],
    [6.65,0,-13,-2,-1,0,0],[7.41,10,-3,-3,1,1,2],[7.68,27,23,-19,-3,5,2],
    [8.51,41,30,-25,-4,6,0],[9,40,29,-25,-4,6,0]
  ])
  return {kind:'book',open,page:turned?1:0,next:1,reading:turn>=.5?1:0,
    turn:turned?0:turn,script:true,motion:[x*.001,y*.001,z*.001,a*deg,b*deg,c*deg]}
}
