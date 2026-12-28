// The spine, hinges, correspondence and skin all share the same moving
// chest space. Distances are metres. The fore edge is +X on a closed book.
import {rigid,transform as mul} from '../pilot.js'
import {hold,transfer} from './paper-hand.js'

const {sin,cos,PI}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const ramp=(a,b,t)=>smooth((t-a)/(b-a))
const mix=(a,b,x)=>a+(b-a)*x
const at=(p,x,y,z,pitch=0,yaw=0,roll=0)=>mul(p,rigid([x,y,z],pitch,yaw,roll))
export const W=.141,H=.234,T=.015

// Point and tangent of the flexed leaf at the pinch, including the curl
// used by the draw pass. The index slips beneath the thumb at the corner.
function pageContact(leaf,curl,reach,gap,extend){
 const x=.132,y=-.107,h=.97+y*.93,k=x*22.93
 const tangent=at(leaf,x,y,.026*curl*sin(k)*h,0,-Math.atan(.596*curl*cos(k)*h))
 const corner=at(at(tangent,0,0,0,0,PI),0,0,0,0,0,1.859-.466*reach)
 return hold(at(corner,-.009-gap,0,0),'corner',false,clamp(gap/.019),ramp(.453,.961,reach),extend)
}

export function bindVolume(state,chest,time,pace=0,sit=0){
 const {kind,open:o,turn:t}=state
 // Shift a held spread or a letter as one rigid assembly. Both IK goals
 // follow the very same transform, including the grip on the envelope.
 if(state.motion){
   const [x,y,z,rx,ry,rz]=state.motion
   const h=kind==='letter'?1.236:1.28,depth=kind==='letter'?.227:.202
   chest=at(at(chest,x,h+y,depth+z,rx,ry,rz),0,-h,-depth)
 }
 const u=smooth(o),arch=sin(u*PI)
 const breath=.0033*sin(time*1.87),sway=.0084*sin(time*2.4+.60)
 const shift=Math.min(1,pace)*sin(time*8.15)
 if(kind==='book'){
   const fold=ramp(.36,.97,o),travel=smooth(o/.83)
   const lift=ramp(.008,.315,t)*(1-ramp(.705,1,t))
   const turn=.079*ramp(.231,.321,t)+.921*ramp(.321,.808,t)
   const roll=sin(PI*turn)
   const hinge=at(chest,-.157*(1-travel)+sway*.36-.012*roll,
     1.282+breath-u*.004+.011*arch+.005*shift+sit*.043-.009*lift,
     .144+.186*u+.05*arch+.014*pace+.069*lift,
     .056+.552*u-.128*lift,sway+.055*roll,.259*(1-u)+.008*shift+.034*lift)
   const front=at(hinge,0,0,0,0,.305*fold-.46*(1-ramp(.06,.48,o)))
   const back=at(front,0,0,0,0,(PI-.61)*fold)
   const leaf=at(front,0,0,0,0,(PI-.61)*fold*(1-turn))
   const curl=.76*sin(PI*turn)
   const catchEdge=1-ramp(.248,.439,o)
   const left=at(front,W+.00025+.069*catchEdge,0,.044*catchEdge)
   const receive=ramp(.568,.7,t)*(1-ramp(.797,.95,t))
   const L=hold(left,'book',true,Math.max(catchEdge,1.31*(1-ramp(.449,.596,o)))+.86*receive)
   L.weight=ramp(.015,.367,o)

   // Keep the weight on the spine until the opposite palm has the book.
   const pivot=ramp(.414,.906,o)
   const releaseSpine=ramp(.367,.482,o)
   const homeR=at(front,-.016*ramp(.382,.473,o)-.003*ramp(.37,.418,o),0,.0001)
   const spine=hold(homeR,'closed',false,releaseSpine)
   const release=ramp(.001,.112,t)*(1-ramp(.844,.985,t))
   const slip=.012*ramp(0,.041,t)*(1-ramp(.041,.131,t))
   const ledge=at(back,W+.00018+.014*sin(PI*ramp(.726,.914,o))+slip,0,0,0,PI)
   const under=hold(ledge,'balance',false,Math.max(release,1-ramp(.792,.963,o)))
   let R=transfer(spine,under,pivot,hinge,[-.094,-.086,.063])
   // Turn the fluted cuff into the valley beside the binding while the
   // thumb is behind it. Unwind after the right hand leaves the spine.
   R.roll=(.203-.046*ramp(.083,.311,o))*(1-ramp(.407,.609,o))
   R.relax=.324*4*pivot*(1-pivot)
   if(t>0){
     // Follow only to the gutter. Once released, the sheet springs to
     // the waiting hand; the departing wrist no longer tracks the leaf.
     const depart=ramp(.48,.558,t)
     const angle=Math.min(turn,.455)
     const lifted=at(front,0,0,0,0,(PI-.61)*fold*(1-angle))
     const gap=.031*(1-ramp(.128,.228,t))+.039*depart
     const pinch=pageContact(lifted,.76*sin(PI*angle),ramp(.32,.541,t),gap,.89*(1-ramp(.268,.354,t)))
     const reach=ramp(.006,.198,t)*(1-ramp(.579,.947,t))
     const dip=t<.4?-.057:-.071
     R=transfer(R,pinch,reach,ledge,[-.048,dip,.057])
     R.relax=clamp(3.4*reach*(1-reach)+.41*depart*depart*reach)
   }
   return {...state,front,back,u,fold,turn,leaf,curl,R,L}
 }

 // Lift, ease the seal, change to a pad-to-pad pinch, then draw through
 // the slot before separating the hands. File the slip for the next note.
 const turn=smooth(t),raise=smooth(o/.336),lap=smooth(sit)
 const liftArm=mix(raise,1,lap)
 const flap=ramp(.315,.505,o)
 const file=ramp(.045,.48,Math.min(t,1-t))
 const stroke=mix(o,.623,file)
 const draw=ramp(.622,.839,stroke)
 const pull=ramp(.812,.995,stroke)
 const settle=ramp(.938,1,stroke)
 const float=.006*sin(1.71*time)+.018*shift
 const yaw=.49+.44*sin(PI*liftArm)-.612*liftArm+.297*flap+.407*pull
 const roll=1.877*(1-ramp(.079,.972,liftArm))+.016+.076*pull+.035*shift*(1-u)
 const home=at(chest,mix(mix(.226,.022,lap),.016,raise)+.070*pull,
   mix(mix(.851,1.21,lap),1.228,raise)-.053*draw+.046*pull+.013*shift*(1-u)+breath+lap*.025*u,
   mix(mix(.181,.298,lap),.21,raise)+(.078-.026*lap)*sin(raise*PI)+.017*draw+.031*pull+.022*lap*u,
   -.155+liftArm*.625+.021*draw-.157*pull,yaw+sway+float,roll)
 const paper=at(home,-.206*pull,.128*draw-.033*settle,
   -.0015-.049*pull,.055*pull,-.685*pull,.005*pull)
 const L=hold(at(home,.09754,0,0),'sleeve',true,.067*(1-flap))
 L.hanging=1-ramp(.039,.498,liftArm)
 const change=ramp(.426,.592,o)
 // Once released, the crease springs back behind the slip. Its pivot
 // follows the folded rim from the outside of the wallet to the rear
 // liner, so the moving card passes on the camera side of the hinge.
 const release=ramp(.522,.629,o)
 const seal=at(home,0,.058,.003-.0066*release,-2.371*flap-1.399*release)
 const lip=at(seal,-.005,-.073-.0053*ramp(.25,.576,flap),.00452)
 const press=at(home,0,0,0)
 const come=1-ramp(.211,.314,o)
 for(let i=0;i<3;i++)press[i+12]=lip[i+12]+home[i+8]*(.0001+.044*come+.00186*sin(PI*flap)**2)
 const finger=hold(press,'press')
 const gap=.033*(1-ramp(.544,.622,o))
 const edge=at(paper,-.076,.039,0,0,0,.43+.225*pull)
 const pinch=hold(at(edge,-.009-gap,0,0),'slip',false,clamp(gap/.022))
 const liftHand=hold(at(chest,-.004,1.155+breath,.244,.41,-.159,.035),'press')
 const hand=transfer(liftHand,finger,ramp(.213,.309,o),home,[-.019,.007,.019])
 const R=transfer(hand,pinch,change,home,[-.041,.002,.044])
 R.weight=ramp(.054,.311,o)
 return {...state,home,flap,seal,paper,pull,u,turn,R,L}
}
