// A folded reply. All trajectories use actor metres and absolute film
// seconds. No forward integration, so a seek cannot detach a held dart.
import {rigid,transform as mul} from '../pilot.js'
import {curve} from '../sequence.js'
import {hold} from './paper-hand.js'

const rad=Math.PI/180,zero=[0,0,0]
const launch=5.30,grip=[.172,1.578,.398,16,54,-7,28]
const speed=[1.58,.51,1.16],swing=[-.287,1.372,.106,10,27,6,51]
const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
const arc=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*ease(u))
const position=([x,y,z,pitch,yaw,bank])=>mul(rigid([x,y,z],-pitch*rad,yaw*rad),rigid(zero,0,0,rad*bank))

// The wrist and the dart share position and velocity at the instant of
// release. The elbow continues the stroke while the paper banks away.
function swingTo(a,b,t,duration,departing){
 const u=Math.min(1,Math.max(0,t/duration))
 const q=arc(a,b,u)
 for(let i=0;i<3;i++)q[i]+=duration*speed[i]*u*(u-1)*(departing?u-1:u)
 return q
}
function holdFrame(t){
 if(t<4.91)return curve(t,[
   [0,-.256,1.116,.143,5,-13,-17,7],
   [.92,-.25,1.126,.128,3,-15,-20,9],
   [1.28,-.235,1.12,.144,5,-12,-19,10],
   [1.92,-.115,1.262,.263,10,22,-12,32],
   [2.53,-.055,1.334,.293,4,33,-7,36],
   [3.21,-.069,1.327,.281,2,26,-11,36],
   [3.67,-.075,1.306,.272,-2,24,-9,34],
   [4.17,-.139,1.378,.239,9,27,-4,45],
   [4.52,-.21,1.353,.202,8,34,3,46],
   [4.91,...swing]
 ])
 if(t<launch)return swingTo(swing,grip,t-4.91,launch-4.91,false)
 return swingTo(grip,[.26,1.553,.46,-4,57,-19,10],t-launch,.187,true)
}
export function reply(t){
 const u=t-launch
 const hand=holdFrame(t)
 const keel=position(hand)
 const loosen=[-.02,-.005,.075,.092,.118].map(delay=>(u-delay)/.223)
 const R=hold(mul(mul(keel,rigid(zero,-hand[6]*rad)),rigid(zero,0,-Math.PI/2)),'glider',false,loosen)
 R.weight=1-ease((u-.21)/1.47)
 R.throwing=true
 R.roll=.04
 let plane=keel
 if(u>0){
   const s=(1-Math.exp(-.35*u))/.35
   const [x,y,z]=grip
   plane=position([x+speed[0]*s+.12*u*u,y+speed[1]*s-.168*u*u,
     z+speed[2]*s-.23*u*u,16-18*u,54+15*u,-7+36*Math.sin(4.4*u)])
 }
 return {kind:'plane',plane,R,page:0,next:0,reading:0,turn:0}
}
