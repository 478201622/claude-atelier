// Shots are real poses on the existing nine-second armature tracks.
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
export function direct(act,t,ratio) {
  let shot,x,blur,frame
  const wide=clamp((ratio-.48)/.89)
  if(act===0){
    if(t<2.30){
      // Establish the platform, then cut on the lifting arm.
      const k=ease(t/3.08)
      shot=[27-9*k,1.1,1.585-.326*k,0,1.116+.099*k,.075,2.937]
      x=.142-k*.036;blur=6.31+k*2.2;frame=drift(.008*k,.02*k,k*.043)
    }else if(t<3.43){
      const k=ease((t-2.53)/.87)
      shot=[-21+13*k,8-3*k,.321+.002*k,-.029-.077*k,.019+.083*k,.023,.738,'home']
      x=-.04;blur=28;frame=drift(-.025,.024,.152)
    }else{
      const k=ease((t-3.43)/5.41)
      shot=[14+19*k,2.1-.86*k,1.012-.376*k,.008,1.326+.139*k,.062,2.41-.695*k]
      x=.084+.044*k;blur=8.7+8*k;frame=drift(.014-.028*k,-.006,.032+.087*k)
    }
  }else if(act===1){
    if(t<3.42){
      const k=ease(t/4.51)
      shot=[-12+17*k,4.7-3*k,1.283-.314*k,0,1.232+.115*k,.062,2.341]
      x=.081+.041*k;blur=10+k*3;frame=drift(.017*k,0,.034*k)
    }else if(t<3.967){
      const k=ease((t-3.42)/1.32)
      shot=[68+6*k,7-2*k,.256-.02*k,.123,-.089,.004,.192,'leaf']
      x=-.019;blur=26;frame=drift(.008,-.036,.127)
    }else if(t<6.17){
      const k=ease((t-3.967)/2.26)
      shot=[181-2*k,45+2*k,.509-.071*k,-.004,1.238,.351,.322]
      x=.028;blur=23;frame=drift(-.018,-.025,.165)
    }else{
      const k=ease((t-6.17)/3.48)
      shot=[27-12*k,3.48-k,.716-.136*k,0,1.424+.039*k,.024,1.595]
      x=.131-.031*k;blur=15+k*3;frame=drift(-.021,0,k*.046+.042)
    }
  }else{
    if(t<3.06){
      const k=ease(t/4.)
      shot=[-50+29*k,-3.4+4.5*k,1.514-.327*k,0,1.164+.113*k,.058,2.661]
      x=-.066-.048*k;blur=5.1+k*2.1;frame=drift(-k*.022,-.008,k*.041)
    }else{
      const k=ease((t-3.06)/5.57)
      shot=[-31.5+28*k,2.2-k*1.4,.807-.264*k,0,1.438+.064*k,.023,1.714,'head']
      x=-.092+.047*k;blur=8.9+6.24*k;frame=drift(-.032+.062*k,-.009,.06*k)
    }
  }
  const fade=ease((t+.075)/.414)*(act===2?1:ease((9.068-t)/.423))
  // Start on the horizon; echo the pull when the moon comes into view.
  // Both pulls finish before the close work or the turn to camera.
  const rack=act===1?0:1-ease((t-.28)/(act===0?.89:1.15))
  return {shot,insert:act===1&&t>=3.42&&t<6.17,x:x*wide,blur:blur*(1-rack),fade,drift:frame,rack}
}

// Keep fingers attached to the prop. The small eye line and chin adjustments
// live above the shoulders, with the same zero velocities at their ends.
export function gesture(act,t,recital){
  const head=recital.pose.Head
  if(act===2){
    const turn=ease((t-1.31)/4.89)
    head.y=(head.y||0)+mix(-.196,.069,turn)
    head.x=(head.x||0)+mix(-.073,.019,turn)
    head.z=(head.z||0)+.044*Math.sin(t*.755)
    recital.smile=.062+.309*ease((t-5.32)/1.856)
  }else{
    const lower=ease((t-.56)/1.68)*ease((8.79-t)/1.263)
    head.x=(head.x||0)+.121*lower
    head.y=(head.y||0)+Math.sin(t*1.047)*.044*lower
    recital.smile=.031+.245*ease((t-4.)/2.247)
  }
}
