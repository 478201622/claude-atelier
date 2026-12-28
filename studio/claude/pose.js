// Retarget Moon Flight's art-unit goals to the anatomical Atelier armature.
// Rest points and correctives are stored with the guest, never approximated
// by scaling the original character. All distances below are in metres.
import {rigid,transform as mul,identity} from '../pilot.js'
import {restPitch} from '../gait.js'
import {bindVolume} from './binding.js'
import {reply} from './reply.js'

const S=.00192,I4=identity(),O=[0,0,0]
const axisAngles=(a=0,b=0,c=0)=>rigid(O,a,b,c)
const clip=(x,a,b)=>Math.max(a,Math.min(b,x))
const vec=(m,v)=>add(turnVec(m,v),rootOf(m))
const {sin,cos,hypot,PI}=Math;
const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,s)=>a.map(v=>v*s);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const unit=a=>scale(a,1/Math.max(1e-9,Math.hypot(...a)));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const mix=(a,b,u)=>a+(b-a)*u,mix3=(a,b,u)=>a.map((v,i)=>mix(v,b[i],u));
const sat=t=>clip(t,0,1),ease=x=>sat(x)*sat(x)*(3-2*sat(x))
const rise=(a,b,t)=>ease((t-a)/(b-a));
const turnVec=(m,p)=>[0,1,2].map(i=>p[0]*m[i]+p[1]*m[i+4]+p[2]*m[i+8]);
const rootOf=m=>[m[12],m[13],m[14]],dir=(a,b)=>unit(sub(b,a)),proj=(p,n)=>unit(sub(p,scale(n,dot(p,n))));
function orient(abc,xyz){
 const q=abc.map(unit),p=xyz.map(unit);
 return [0,1,2].flatMap(i=>[0,1,2].map(j=>q.reduce((t,b,k)=>t+b[i]*p[k][j],0)).concat(0)).concat([0,0,0,1]);
}
function axial(d,w){
 const [x,y,z]=unit(d),s=sin(w),c=cos(w),r=1-c;
 return [c+x*x*r,x*y*r+z*s,z*x*r-y*s,0, x*y*r-z*s,c+y*y*r,y*z*r+x*s,0, z*x*r+y*s,y*z*r-x*s,c+z*z*r,0, 0,0,0,1];
}
function arc(a,b){
 let k=cross(a,b),len=hypot(...k);
 if(len<1e-7)return dot(a,b)>0?I4.slice():axial(proj([1,0,0],a),PI);
 return axial(k,Math.atan2(len,dot(a,b)));
}
function locate(r,a,b=a){
 let m=r.slice();const off=sub(b,turnVec(m,a));m[12]=off[0];m[13]=off[1];m[14]=off[2];return m;
}
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1];
export function toLocal(m,p,direction=false){
 const v=direction?p:sub(p,rootOf(m))
 const k=direction?1:1/(m[0]*m[0]+m[1]*m[1]+m[2]*m[2])
 return [0,4,8].map(i=>k*(v[0]*m[i]+v[1]*m[i+1]+v[2]*m[i+2]))
}
const axis=(m,j)=>[m[4*j],m[4*j+1],m[4*j+2]]
const basis=(d,n)=>[d,proj(n,d),unit(cross(d,n))]
const length=(a,b)=>hypot(...sub(a,b))
const local=(a={})=>axisAngles(a.x,a.y,a.z)
const fingers=['Thumb','Index','Middle','Ring','Pinky']
const vowels=['MouthOpen','AA','IH','OU','EE','OH','Press']
export function morphAmount(name,lr,values){
 const get=k=>values[k]||0
 const t=sat(get('Blink')+get('Wink.'+lr)),g=get('Grip.'+lr)
 const w=get('Point.'+lr)+get('V.'+lr)+get('Spread.'+lr)
 switch(name){
 case 'ThenarLift':return rise(.055,.435,g)*(1-rise(.47,.795,g))*sat(1-w)
 case 'ThenarRoll':return rise(.35,.80,g)*sat(1-w)
 case 'PalmSettle':return (1-ease(g))*rise(.245,.69,Math.max(g,1.21*get('V.'+lr),.68*get('Point.'+lr)))
 case 'ThenarWrap':return g*sat(g+w)*(3-2*sat(g+w))/Math.max(1,g+w)
 case 'LookLeft':return Math.max(-get('LookX'),0)
 case 'LookRight':return Math.max(get('LookX'),0)
 case 'LookDown':return Math.max(-get('LookZ'),0)
 case 'LookUp':return Math.max(get('LookZ'),0)
 case 'Arc':return 4*t*(1-t)
 case 'Blink':return t
 // Keep the iris visible until the lash covers the last sclera pixels.
 case 'Seal':return rise(.914,.983,t)
 case 'RuffEase':return Math.max(0,get('Nod'))**2
 case 'SmileEyes':return get('Smile')*(1-t)
 case 'Alert':return get('Alert')*(1-t)
 case 'BrowLift':return sat(get('Alert')+(lr==='R'?.83:-.54)*get('BrowSkew'))
 case 'BrowSoft':return get('Smile')*.49
 case 'Smile':return get('LipSmile')
 case 'Frown':return get('Frown')*(1-get('Smile'))
 case 'Plead':case 'Firm':return get(name)*(1-.72*get('Alert'))/Math.max(1,get('Plead')+get('Firm'))
 default:return vowels.includes(name)?get(name)/Math.max(1,vowels.reduce((s,k)=>s+get(k),0)):get(name)
 }
}

// Solve a pair of links, retaining the original bend plane and pole goal.
// Long reaches may borrow a few mm from the shoulder, never from the hand.
function hinge(a,b,pole,upper,lower){
 const d=length(a,b),n=dir(a,b),r=clip(d,Math.abs(upper-lower)+.0001,upper+lower-.0001)
 const u=(upper*upper-lower*lower+r*r)/(2*r)
 const p=proj(pole,n)
 return add(add(a,n,u),p,Math.sqrt(Math.max(0,upper*upper-u*u)))
}
function link(a,b,A,B){
 const d=dir(a,b),stretch=length(A,B)/length(a,b)-1
 const m=arc(d,dir(A,B))
 if(Math.abs(stretch)>.00001){
   const v=dir(A,B)
   for(let j=0;j<3;j++)for(let i=0;i<3;i++)m[4*j+i]+=stretch*v[i]*d[j]
 }
 return locate(m,a,A)
}

// A sample of the lower hull of the v17 stacked heel and toe. Keep the
// original stride, stair and landing targets, changing the ankle height.
const sole=[[.0002,-.0452],[0,.1179],[.0005,.1248],[.0033,.1477],[.0036,.1484],[.0044,.1486]]
function plant(foot,ankle,s,take){
 const [sit=0,lean=0,air=0]=take.lap||[]
 const cross=sat(sit+lean+air)
 const x=mix(s*Math.max(.046,s*foot.ankle[0]*S),foot.ankle[0]*S,cross)
 const climb=take.ladder,weight=climb?.weight||0
 const swing=climb?.[s<0?'R':'L'].lift||0
 const z=mix(foot.ankle[2]*S+.078*sat(sit+lean),(climb?.step?.115:.187)-.123*swing,weight)
 const theta=mix(clip(foot.flex+Math.atan2(foot.lower[1][2],foot.lower[2][2])-restPitch,-.79,1.38),
   .094-.435*swing,weight)
 const y=Math.max(...sole.map(([h,z])=>(ankle[1]-h)*cos(theta)+(z-ankle[2])*sin(theta)))
 const floor=(foot.floor+foot.lift)*S+(climb?.step?.019:.042)*weight
 return {floor,theta,p:[x,floor+y+.0006,z]}
}
function fingerPose(b,v){
 const [,name,rank,lr]=b.name.split('.'),suffix='.'+lr
 const grip=v['Grip'+suffix]||0,point=v['Point'+suffix]||0,vsign=v['V'+suffix]||0,spread=v['Spread'+suffix]||0
 const g=v[name+suffix]??grip,w=g+point+vsign+spread
 if(!w)return null
 const den=Math.max(1,w),trace=g*w*Math.max(0,1-w)
 const turn=b.coeffs.map((row,i)=>((row['Grip'+suffix]||0)*g+(row['Point'+suffix]||0)*point+
    (row['V'+suffix]||0)*vsign+(row['Spread'+suffix]||0)*spread+trace*(b.wrap_arc?.[i]||0))/den)
 if(name==='Thumb'&&rank==='02')turn[0]-=g**3*(2.03*vsign+.64*point)/(den**4)
 const m=axisAngles(...turn),slide=b.opposition_translation_m
 if(slide)for(let j=0;j<3;j++)m[j+12]=((w-g)*slide[j]*mix(.068,1,rise(.19,.62,g))+
   g*b.wrap_slide_end[j]+trace*b.wrap_slide_arc[j])/den
 return mul(mul(b.G,m),b.inv)
}
function fingersFor(take,side,lr,held,gun,v){
 const hands=take.joints||{},values=hands[side]?.val||hands[lr==='R'?-1:1]?.val
 const amount=fingers.map((finger,i)=>{
   const w=take.fingers?.[side+' '+finger]
   return values?.[i]??(w?w.slice(0,6).reduce((a,k,j)=>a+k*(j+1)/6,0):.81)
 })
 const put=(id,n)=>{v[id+'.'+lr]=sat(n)}
 const [thumb,index,middle,ring,little]=amount
 if(held||gun){
   put('Grip',1)
   if(gun){put('Index',gun.owns?.45+.29*gun.press:.34);put('Grip',gun.owns?.79:.42)}
   return
 }
 const extra=take.fingers?.[side+' Index']||[]
 const point=Math.max(extra[6]||0,rise(.60,.96,index)*(1-rise(.09,.4,middle)))
 const peace=Math.max(extra[7]||0,rise(.62,.94,Math.min(index,middle))*(1-rise(.1,.42,ring)))
 const spread=rise(.76,.998,Math.min(index,middle,ring,little))
 put('Point',point);put('V',peace);put('Spread',spread)
 const free=1-sat(point+peace+spread)
 const close=x=>free*(1-rise(.01,.82,x))*.93
 put('Grip',(close(middle)+close(ring)+close(little))/3)
 for(const [j,name] of fingers.entries())put(name==='Pinky'?'Little':name,close(amount[j]))
 if(thumb>.89&&index<.14)put('Thumb',0)
}

// A page is grasped across its thickness, unlike a shaft through the fist.
// Orient each phalanx from its actual parent. The four fingertips fan out
// on the near surface, the thumb passes outside the spine to the far side.
function paperDigit(b,parent,contact){
 const [,digit,rank]=b.name.split('.')
 const P=vec(parent,rootOf(b.G))
 const forward=unit(turnVec(parent,axis(b.G,1)))
 const aim=turnVec(contact.rig,contact.hand.dirs[digit][+rank-1])
 const rotation=arc(forward,unit(mix3(forward,aim,contact.weight)))
 return mul(locate(rotation,P),parent)
}

function reachHand(ctx,lr,anchors,rest,skin){
 const {take,read,values,torso,driver,grip,hands,hip,legs,o,folio}=ctx
 const page=folio?.[lr]
 const s=lr==='R'?-1:1,side=s<0?'Right':'Left'
 const a=anchors[lr],w=a.wrist,e=a.elbow,b=rest('UpperArm.'+lr)
 const l1=length(e,b),l2=length(w,e)
 let shoulder=vec(torso,b)
 const A=read(side+' shoulder'),B=read(side+' elbow'),C=read(side+' wrist')
 const j=take.joints?.[side]||take.joints?.[s],gun=j?.gun
 const grasp=grip.fixed||grip.pair||(s<0?grip.right:grip.left)
 const hold=driver.hold
 const d=dir(w,a.base),palm=proj(a.palm,d)
 // Use the stance weight shared by breathing, footfall and landing.
 // Held props and interaction anchors retain their authored targets.
 const occupied=(folio&&folio.kind!=='plane')||gun||grasp||grip.left||grip.right||o.handItem||o.seatItem||o.catchAt
 const engaged=Math.max(take.seated||0,take.ladder?.weight||0,j?.brace||0,o.palmLight?.weight||0)
 // In the photo booth a gesture can be added after the idle stance.
 // Fade the correction on the same interval as the walking driver.
 const freeWeight=Math.min(sat(take.relaxed||0),1-rise(0,.32,o.gestureWeight||0))
 const balance=lr==='L'&&take.acting?.act===2?take.acting.balance:0
 const idle=occupied?0:freeWeight*(1-sat(engaged))*(1-balance)
 let hand,wrist,facing,guide,contact=null
 if(grasp||gun){
    let rod
    if(gun){
      const node=read('Body')
      contact=vec(node,gun.point)
      rod=unit(turnVec(node,gun.axis))
      facing=dir(shoulder,contact)
    }else if(grip.fixed){
      const wand=read('Wand')
      const [top,bottom]=driver.grips.map(v=>vec(wand,[v[0]*S,-v[1]*S,v[2]*S]))
      rod=dir(bottom,top)
      contact=s<0?bottom:top
      facing=dir(shoulder,contact)
    }else{
      const wristMatrix=grip.pair&&s>0?C:read('Right grip')
      const offset=hold.map(v=>v*S)
      if(grip.pair&&s>0)offset[2]*=-1
      rod=unit(axis(wristMatrix,0))
      contact=vec(wristMatrix,offset)
      facing=axis(wristMatrix,1)
    }
    const native=scale(a.axisRod,s)
    const direct=dir(w,a.baseRod)
    const along=dir(shoulder,contact)
    const knuckle=proj(mix3(facing,along,.58),rod)
    hand=orient(basis(native,direct),basis(rod,knuckle))
    if(gun&&!gun.owns){
      const up=unit(turnVec(read('Body'),gun.up))
      const across=unit(cross(rod,up))
      hand=orient(basis(d,palm),basis(add(across,rod,.61),add(up,across,.16)))
      wrist=sub(contact,turnVec(hand,sub(a.base,w)))
    }else{
      wrist=sub(contact,turnVec(hand,sub(a.baseRod,w)))
      if(gun)wrist=add(wrist,turnVec(hand,palm),-.0092)
    }
    guide=grip.fixed?turnVec(torso,[s*.62,-1,-.53]):sub(rootOf(B),rootOf(A))
 }else{
    // The free-hand basis uses +Y along the fingers and +Z out of
    // the palm. Move the wrist relative to the new shoulder, keeping
    // open-hand silhouettes and the arm swing clear of the wide bell.
    const dr=sub(rootOf(C),rootOf(A)),resting=rise(.24,.368,-dr[1])*(1-rise(.12,.29,Math.abs(dr[2])))
    wrist=add(shoulder,dr,(l1+l2-.006)/(.00192*212))
    const localWrist=toLocal(torso,wrist)
    const margin=.218+(.96-localWrist[1])*.27
    if(localWrist[0]*s<margin&&resting>0){
      localWrist[0]=mix(localWrist[0],s*margin,resting)
      wrist=vec(torso,localWrist)
    }
    guide=sub(rootOf(B),rootOf(A))
    let direction=unit(mix3(axis(C,1),turnVec(torso,d),resting*.44))
    let normal=unit(mix3(axis(C,2),turnVec(torso,palm),resting*.57))
    if(idle){
      // Place the wrist beside the skirt, keep the elbow soft, and let
      // the thumb face forward. Carry the small sway from the walk rig.
      const drift=clip(s*localWrist[0]-.276,-.015,.015)
      const driftZ=clip(localWrist[2]-.068,-.016,.016)
      const x=.222-s*b[0]+.41*drift, z=.024-b[2]+.48*driftZ
      const reach=l1+l2-.0058
      const drop=Math.sqrt(Math.max(0,reach*reach-x*x-z*z))
      const release=turnVec(torso,[s*x,-drop,z])
      wrist=mix3(wrist,add(shoulder,release),idle)
      direction=unit(mix3(direction,turnVec(torso,unit([s*(.314+drift),-1,.103])),idle))
      normal=unit(mix3(normal,turnVec(torso,unit([-s,0,-.627+driftZ])),idle))
    }
    hand=orient(basis(d,palm),basis(direction,normal))
    // Keep the hand on the same object that the actor is looking at.
    // For two-handed gestures solve the supporting arm second.
    const pull=(weight,q,aim=null,face=null)=>{
      if(!weight)return
      wrist=mix3(wrist,q,weight)
      if(aim)hand=orient(basis(d,palm),basis(unit(mix3(direction,aim,weight)),unit(mix3(normal,face,weight))))
    }
    const cup=o.seatItem?.id==='cup'?o.seatItem:null
    const brace=j?.brace||0,rest=sat(take.seated||0)*(1-sat(o.gestureWeight||0))
    if(rest){
      const [,lean=0]=take.lap||[],kn=legs[lr].knee
      const height=Math.max(legs.L.knee[1],legs.R.knee[1])
      const support=height+.177
      const high=Math.max(hip[1]+.15,support)
      const level=mix(high,hip[1]+.19,.10)
      const lap=[kn[0]*.71+s*.056,level,Math.max(.188,.685*kn[2])+hip[2]*.32]
      const palmDown=[-s*.14,-1,-.29]
      pull(rest*(1-lean),lap,unit([-s*.57,-.136,.8]),palmDown)
      const ground=o.supportY??(hip[1]-.11)
      pull(rest*lean,[.21*s,ground+.036,hip[2]-.269],unit([s*.63,-.051,-.78]),[0,-1,0])
    }
    if(balance){
      const power=take.acting.extension
      const target=vec(torso,[.275+.114*power,1.005+.174*power,.034-.182*power])
      pull(balance,target,unit(turnVec(torso,[.43+.59*power,-.71,-.22-.61*power])),turnVec(torso,[-.81,-.52,-.23]))
      guide=turnVec(torso,[.45,-.84,-.51])
    }
    const camera=o.handItem?.id==='instant_cam'&&s>0?o.handItem:null
    if(page?.weight){
      const {hand:q,weight:k}=page
      wrist=mix3(wrist,q.wrist,k)
      const reach=turnVec(torso,[0,-.24,.793])
      const restingAxis=turnVec(hand,d)
      const ahead=unit(add(mix3(restingAxis,q.aim,k),reach,4*k*(1-k)))
      // Turn the forearm towards the work before setting the wrist.
      const start=turnVec(arc(restingAxis,ahead),turnVec(hand,palm))
      const end=turnVec(arc(unit(q.aim),ahead),proj(q.palm,unit(q.aim)))
      const twist=Math.atan2(dot(ahead,cross(start,end)),dot(start,end))
      const inner=turnVec(axial(ahead,k*twist),start)
      hand=orient(basis(d,palm),basis(ahead,inner))
      guide=mix3(guide,turnVec(torso,[s*.31,-1,-.43]),k)
    }else if(take.ladder){
      const {weight,step}=take.ladder,{y,reach}=take.ladder[lr]
      // Hook over the wooden rail. The travelling palm clears the next
      // rung and opens before taking weight. Flat river treads are wider.
      const wall=1-rise(.60,.934,y),low=1-rise(.91,1.17,y)
      const aim=unit(mix3([-s*.085,.16+.43*reach-.65*low,1],[-s*.09,1,.05],wall))
      const face=unit(mix3([-s*.14,-1,aim[1]],[s*.16,-.06,1],wall))
      const goal=orient(basis(d,palm),basis(aim,face))
      const bar=[s*(.168+.034*reach),
        mix(Math.max(.962,y)+(step?.035:.055)+.046*reach,1.31+.056*s+.088*reach,wall),
        mix((step?.252:.319)-.144*reach,.372-.074*reach,wall)]
      pull(weight,sub(bar,turnVec(goal,sub(a.base,w))),aim,face)
      guide=mix3(guide,[s*.82,-1,-.87],weight)
    }else if(o.catchAt&&s>0){
      // The horizontal brim or the folded bird lands on the ball of
      // the fingers. Match its world anchor despite the taller shoulder.
      const goal=orient(basis(d,palm),basis(direction,normal))
      const anchor=add(a.base,palm,.013)
      pull(1,sub(o.catchAt,turnVec(goal,sub(anchor,w))),direction,normal)
      guide=turnVec(torso,[.38,-1,-.63])
    }else if(o.gestureId==='clap'){
      const local=toLocal(torso,wrist)
      const meeting=(1-rise(.011,.126,s*local[0]))*(o.gestureWeight??1)
      local[0]=s*Math.max(.0165,s*local[0])
      pull(meeting,vec(torso,local),turnVec(torso,[-s*.006,.894,.452]),turnVec(torso,[-s,0,0]))
    }else if(camera){
      // The right palm encloses the grip. The inner edge of the left
      // hand cradles the camera under the film slot.
      const anchor=vec(camera.local,[.151,-.066,-.071])
      pull(1,anchor,turnVec(camera.local,[-.52,.085,.843]),turnVec(camera.local,[-.078,1,-.06]))
      guide=turnVec(torso,[.39,-.95,-.53])
    }else if(cup){
      const aim=turnVec(cup.local,unit([-s*.29,.50,.91]))
      const target=vec(cup.local,[s*.072,-.046,-.046])
      pull(cup.opacity,target,aim,turnVec(cup.local,[-s,.026,-.19]))
    }else if(brace>.001&&s<0){
      const point=o.gestureId==='think'||(j?.val?.[1]>.87&&j?.val?.[2]<.2)
      const finger=point?[-.2471,.818,.088]:a.tip
      const spot=point?[-.019,1.497,.069]:[-.071,1.551,.038]
      const target=vec(skin['MCH.Head'],spot)
      const turn=point?unit([.41,.84,-.38]):unit([.135,.81,-.55])
      const face=point?unit([.85,-.21,-.63]):unit([.88,-.04,-.36])
      const goal=orient(basis(d,palm),basis(turn,face))
      pull(brace,sub(target,turnVec(goal,sub(finger,w))),turn,face)
      guide=mix3(guide,turnVec(torso,[-.127,-.61,.87]),brace)
    }else if(brace>.001&&s>0){
      const target=add(hands.R.elbow,[.076,-.027,.029])
      pull(brace,target,[-1,.09,-.12],[0,1,-.73])
    }
 }
 let diff=length(wrist,shoulder)-l1-l2+.004
 if(diff>0){
   const along=dir(shoulder,wrist)
   // Some reach tracks are authored for the shorter bodice. Let the
   // shoulder protract slightly before stretching the sleeve.
   shoulder=add(shoulder,along,Math.min(diff,contact?.047:.013))
   if(!contact)wrist=add(shoulder,along,l1+l2-.004)
 }
 const along=dir(shoulder,wrist)
 const pole=proj(guide,along)
 const hint=turnVec(torso,[s*.46,-.8,-.7])
 const seated=grasp||gun?0:sat(take.seated||0)*(1-sat(o.gestureWeight||0))
 // A small inward turn lets the long sleeves hang beside the waist.
 const low=proj(turnVec(torso,[s*.27,-.95,-.9]),along)
 let bend=mix3(mix3(pole,proj(hint,along),contact?.42:.17),low,seated*.87)
 if(page?.weight){
   const below=proj(turnVec(torso,[s*.275,-1,-.31]),along)
   const back=turnVec(hand,scale(d,-1))
   const behind=sub(back,scale(along,dot(along,back)))
   const swing=page.hanging||0
   const lowGuide=proj(turnVec(torso,[s*.287,-.841,-.76]),along)
   const aim=mix3(mix3(behind,below,page.thickness<.01?.43:.45),lowGuide,swing*.97)
   bend=mix3(bend,aim,page.weight)
 }
 if(o.seatItem?.id==='cup'){
   const teaPole=turnVec(torso,[s*.32,-1,.28])
   bend=mix3(bend,proj(teaPole,along),o.seatItem.opacity)
 }
 if(idle) bend=mix3(bend,proj(turnVec(torso,[-s*.016,0,-1]),along),idle*(1-(page?.weight||0)))
 const elbow=hinge(shoulder,wrist,bend,l1,l2)
 if(balance){
    const aim=turnVec(hand,d)
    hand=mul(arc(aim,unit(mix3(aim,dir(elbow,wrist),.72*balance))),hand)
 }
 if(page?.weight){
    const relax=Math.max(page.relax||0,(page.throwing?5.4:3.3)*page.weight*(1-page.weight))
    if(relax>0){
      const axis=turnVec(hand,d)
      hand=mul(arc(axis,unit(mix3(axis,dir(elbow,wrist),.555*relax))),hand)
    }
    page.rig=mul(hand,orient([X,Y,Z],[d,cross(d,palm),scale(palm,-1)]))
 }
 skin['MCH.UpperArm.'+lr]=link(b,e,shoulder,elbow)
 let forearm=link(e,w,elbow,wrist)
 if(page?.weight){
   // Roll the sleeve about the radius with the palm. Projecting onto
   // the forearm keeps the flexion component at the wrist.
   const n=dir(elbow,wrist)
   const start=proj(turnVec(forearm,palm),n),end=proj(turnVec(hand,palm),n)
   const twist=Math.atan2(dot(n,cross(start,end)),dot(start,end))
   forearm=mul(locate(axial(n,(twist*.66+(page.roll||0))*page.weight),elbow),forearm)
 }
 skin['MCH.Forearm.'+lr]=forearm
 skin['MCH.Hand.'+lr]=locate(hand,w,wrist)
 fingersFor(take,side,lr,grasp,gun,values)
 if(page?.weight)for(const key of ['Grip','Point','Spread','V','Index','Thumb','Middle','Ring','Little']){
   const name=key+'.'+lr
   values[name]=(values[name]||0)*(1-page.weight)
 }
 if(take.ladder){
   const q=take.ladder[lr]
   const grip=(.426-.316*q.reach)*rise(.60,.934,q.y)
   values['Grip.'+lr]=mix(values['Grip.'+lr],grip,take.ladder.weight)
 }
 if(o.gestureId==='clap'&&!grasp&&!gun)values['Spread.'+lr]*=.21
 return {wrist,elbow,shoulder,contact,rod:vec(skin['MCH.Hand.'+lr],a.baseRod)}
}

function animateFace(o,take){
 const t=o.time||0,pose=take.pose,head=pose.Head||{}
 const blink=sat(Math.max(o.blink||0,take.blink??(o.still?0:1.23-Math.abs((t+1.3)%4.15-2.12)*10.4)))
 const iris=pose['11_iris_L']?.t||O
 const brows=['15_brow_L','16_brow_R'].map(k=>(pose[k]?.t?.[1]||0)*142)
 const speak=o.mouth||take.mouth,puff=sat(take.puff||0)
 // A relaxed face is neutral. Reading and speech keep their own cues,
 // without continually lifting the lip corners or brightening the cheeks.
 const signal=sat(take.smile||0)
 const study=o.folio&&!o.lookAtLens?rise(.06,.68,o.folio.open):0
 const smile=take.acting?.smile??(.052*signal+.325*rise(.34,1,signal))*(1-puff)*(1-.61*study)
 const lips=take.acting?.breath??o.aperture??(speak?.15+.54*Math.abs(sin(13.76*t+.35*sin(5*t))):0)
 const values={Blink:blink,Smile:smile,LipSmile:smile*.814,Alert:sat((brows[0]+brows[1])*.41),
   BrowSkew:brows[0]-brows[1],BrowIn:sat(.045*study-brows[0]-brows[1]),LookX:clip(iris[0]*248,-.87,.87),
   LookZ:clip(iris[1]*255,-.69,.67),Nod:sat((head.x||0)*2.5),
   Frown:puff*.44,Firm:.032*study+puff*.46,Press:puff*.76,MouthOpen:lips*.55,AA:lips*sat(.36+.26*sin(8.62*t)),OU:lips*sat(.41*cos(10*t))}
 if(take.acting){
    const {look,lift,alert,think,breath}=take.acting
    Object.assign(values,{LookX:look,LookZ:lift,Alert:alert,BrowSkew:-.317*think-.128*alert,
      LipSmile:smile*1.12,
      BrowIn:.186*think,Press:.374*think,Firm:.274*think,
      MouthOpen:.64*breath,AA:.2*breath,OU:.42*breath})
 }
 if(o.palmLight&&!o.lookAtLens){
   const {p,weight}=o.palmLight
   const down=rise(.105,.308,p)*(1-rise(.568,.716,p))
   const follow=rise(.686,.846,p)
   values.LookX=mix(values.LookX,-.49+.27*down-.108*follow,weight)
   values.LookZ=mix(values.LookZ,.353-.977*down+.235*follow,weight)
 }
 return {values,micro:[smile,lips,puff,.11*sin(t*2.5)]}
}

// During contact, track the deformed palm, including a seated actor's
// changing height. In free flight use a torso-local arc so that the light
// can leave the hand without following the arm back down. Scrub-safe.
function fallingStar({p,weight},torso,skin,anchor){
 const hold=vec(skin['MCH.Hand.R'],anchor.base)
 const gather=rise(.31,.426,p)*(1-rise(.54,.652,p))
 const above=add(hold,turnVec(torso,[.014+.011*gather,.069+.007*sin(31*p),-.012]))
 const approach=Math.max(0,1-(p-.032)/.283)
 const launch=Math.max(0,(p-.666)/.322)
 const drop=vec(torso,[-.105-.43*approach,1.23+1.14*approach**1.31,.37+.16*approach])
 const sky=vec(torso,[-.133-.53*launch,1.41+1.09*launch-.13*launch*launch,.375+.29*launch])
 const aim=mix3(mix3(above,drop,rise(.005,.53,approach)),sky,rise(0,.31,launch))
 const intensity=weight*rise(.04,.13,p)*(1-rise(.845,.982,p))
 return [...aim,intensity]
}

export function puppet(bones,anchors){
 const byName=new Map(bones.map(b=>[b.name,b]))
 const rest=name=>rootOf(byName.get(name).G)
 // Two short capsules per finger follow the actual pose. Use the same
 // projected contact on the moving paper, covers and inside of the flap.
 const pads=new Float32Array(2*5*3*4)
 const fingerEnds=['R','L'].flatMap(side=>
   ['Thumb','Index','Middle','Ring','Little'].map((name,i)=>{
     const chain=[1,2,3].map(k=>byName.get(name+'.0'+k+'.'+side))
     const end=chain[2].G
     const p=add(rootOf(end),axis(end,1),[.01575,.01707,.01916,.01781,.01275][i])
     return {chain,p,r:[.0053,.0042,.0045,.0042,.0036][i]}
   }))
 const contactShadows=skin=>{
   let j=0
   for(const {chain,p,r} of fingerEnds){
     for(const [i,b] of chain.entries()){
       const q=vec(skin[b.name],i<2?rootOf(b.G):p)
       pads[j++]=q[0];pads[j++]=q[1];pads[j++]=q[2]
       pads[j++]=r*(i===2?1:i===1?1.29:1.59)
     }
   }
   return pads
 }
 const palette=new Float32Array(16*bones.length)
 for(const b of bones)b.finger=/^MCH\.(Thumb|Index|Middle|Ring|Little)\./.test(b.name)
 return function update(o,take,poses,indices,driver){
   const read=id=>{const i=16*indices.get(id);return poses.subarray(i,i+16)}
   const {pose:p}=take,base=read('Body'),upper=p.Body||{},look=p.Head||{},t=o.time||0
   const {values,micro}=animateFace(o,take)
   const skin=Object.create(null),seat=sat(take.seated||0)
   const feet=take.feet,grounded=feet?.length===2
   const hingePoint=[0,.909,0],hip=vec(base,[0,-97*S,0])
   const pins={},legs={}
   hip[1]+=grounded?.053-.043*seat:.011
   const climb=take.ladder?.weight||0
   hip[2]-=.06*climb
   const pelvisTurn=axisAngles((upper.x||0)*(grounded?.24:1),(upper.y||0)*.88,(upper.z||0)*.77)
   if(grounded){
     for(const f of feet){
       const side=f.side<0?'R':'L'
       const pin=pins[side]=plant(f,rest('Foot.'+side),f.side,take)
       const offset=turnVec(pelvisTurn,sub(rest('Thigh.'+side),hingePoint))
       const dx=pin.p[0]-hip[0]-offset[0],dz=pin.p[2]-hip[2]-offset[2]
       const limit=pin.p[1]+Math.sqrt(Math.max(0,.809**2-dx*dx-dz*dz))-offset[1]
       hip[1]=Math.min(hip[1],limit)
     }
   }
   const pivot=locate(pelvisTurn,hingePoint,hip)
   const torso=locate(climb?mul(base,axisAngles(.135*climb)):base,hingePoint,hip)
   skin.Pelvis=pivot
   skin.Spine=locate(axisAngles((upper.x||0)*.69,upper.y,upper.z),hingePoint,hip)
   skin.Chest=torso
   const acting=take.acting
   const folio=acting?.act===2?reply(acting.t):o.folio?bindVolume(o.folio,torso,t,sat(o.speed||0),seat):null
   const neck=rest('Neck')
   const tilt=axisAngles((look.x||0)*.42,(look.y||0)*.38,(look.z||0)*.36)
   skin['MCH.Neck']=mul(torso,locate(tilt,neck))
   const hPivot=rest('Head')
   const target=vec(skin['MCH.Neck'],hPivot)
   let head=skin['MCH.Head']=locate(read('Head'),hPivot,target)
   if(folio&&folio.kind!=='plane'&&!o.lookAtLens){
     // Lead the fingertips with the eyes. Follow the corner across the
     // gutter, or lift the gaze with the slip as it clears the pocket.
     const book=folio.kind==='book'
     const q=rise(.012,book?.73:.29,folio.open)
     const scan=.22*sin(t*1.37)+.108*sin(t*2.8)
     const corner=rise(.064,.292,o.folio.turn)*(1-rise(.69,.946,o.folio.turn))
     const track=book?mix(scan,-.416+.83*folio.turn,corner)
       :mix(-.017,-.296+.55*scan,folio.pull)
     const down=book?.484+.11*corner:.657-.173*folio.pull
     values.LookZ=mix(values.LookZ,-down+.047*sin(t*.832),q)
     values.LookX=mix(values.LookX,track,q)
     values.Nod=mix(values.Nod,down,q)
     const nod=axisAngles(q*(.105+.298*down+.01*cos(t*2.13)),q*track*.226,-q*.036)
     head=skin['MCH.Head']=mul(head,locate(nod,hPivot))
   }
   const grip=folio?{}:{fixed:!!take.twoHanded,pair:!!take.pairedGrip,left:!!take.leftGrip,
      right:!take.leftGrip&&p['Right grip']?.scale>.5}
   const hands={}
   for(const lr of ['R','L']){
     const side=lr==='R'?-1:1
     const thigh='Thigh.'+lr,shin='Shin.'+lr,foot='Foot.'+lr
     const a=rest(thigh),b=rest(shin),c=rest(foot)
     const A=vec(pivot,a)
     let B,C
     if(grounded){
       const f=feet.find(v=>v.side===side),pin=pins[lr]
       C=pin.p
       const pole=sub(scale(f.knee,S),A)
       const axisHint=mix3(proj(pole,dir(A,C)),Z,.36*(1-seat))
       // Open the raised knee to the side of the rail. Keep both ankles
       // on the tread and distribute the clearance through the hip.
       const out=climb*rise(.105,.33,C[1])
       const spread=[side*(take.ladder?.step?1.58:1.11),0,.51]
       B=hinge(A,C,mix3(axisHint,spread,out),length(a,b),length(b,c))
       skin[thigh]=link(a,b,A,B)
       skin[shin]=link(b,c,B,C)
       skin[foot]=locate(axisAngles(pin.theta),c,C)
     }else{
       const upper=p[side<0?'04a_leg_L':'04b_leg_R']
       skin[thigh]=mul(pivot,locate(local(upper),a))
       skin[shin]=mul(skin[thigh],locate(local(p[side<0?'Knee L':'Knee R']),b))
       skin[foot]=mul(skin[shin],locate(axisAngles(.18*sat(o.flight||0)),c))
       B=vec(skin[thigh],b);C=vec(skin[shin],c)
     }
     legs[lr]={hip:A,knee:B,ankle:C}
   }
   for(const lr of ['R','L']){
     hands[lr]=reachHand({take,read,values,torso,driver,grip,hands,hip,legs,o,folio},lr,anchors,rest,skin)
   }
   const flow=p['02_back_hair']||{},forward=sat(o.speed||o.drive||0)
   const push=clip((flow.x||0)*.54+.061*forward,0,.416)
   const front=Math.max(legs.L.knee[2],legs.R.knee[2])-hip[2]
   const back=hip[2]-Math.min(legs.L.ankle[2],legs.R.ankle[2])
   const riseFront=rise(.09,.445,front),riseRear=rise(.12,.56,back)
   for(const b of bones){
     const id=b.name,side=id.endsWith('.R')?-1:1
     let mat=skin[id]??skin[b.parent]??I4
     if(b.finger){
       const motion=fingerPose(b,values)
       if(motion)mat=mul(mat,motion)
       const surface=folio?.[id.slice(-1)]
       if(surface?.weight)mat=paperDigit(b,mat,surface)
     }else if(id.startsWith('MCH.Hair')){
       const i=Number(id.slice(-3,-2)),front=id.includes('Front')
       const phase=2.73*(t-i*.145+side*.071),wave=sin(phase)*.018+sin(phase*1.7)*.007
       const wind=front?-push*.13+(i===2?.068:i===3?-.055:0)*seat:push*(i===1?.45:i===2?.38:.27)
       const sway=.67*wave-(o.bank||0)*.087+(front?side*seat*(i===2?.081:.019):0)
       // A delayed bend passes down the lengths after the shoulders turn.
       const drag=acting?acting.trail[i-1]:0
       const lift=acting?acting.liftHair[i-1]:0
       const turn=axisAngles(wind+.44*wave+(front?-.17:.86)*lift,(flow.y||0)*.10+.35*drag,
         sway+side*push*(front?.042:.032)+drag*(front?-.27:1))
       mat=mul(mat,locate(turn,rootOf(b.G)))
     }else if(id.startsWith('MCH.Skirt')){
       const high=id.includes('01'),panel=id.includes('Front')?-1:id.includes('Back')?1:0
       const wave=sin(3.4*t+(high?0:-.43))*.009
       const flare=panel<0?-.40*riseFront-.22*seat:panel>0?.32*riseRear+.093*push:0
       const alpha=flare*(high?.85:.22)+wave-(upper.x||0)*(high?.17:0)
       const width=panel===0?.108*seat+.071*riseFront:.031*seat
       mat=mul(mat,locate(axisAngles(alpha,-.07*(upper.y||0)+.48*(acting?.trail[high?0:2]||0),side*width+wave*.48),rootOf(b.G)))
     }else if(id.startsWith('Earring.')){
       mat=mul(mat,locate(axisAngles(-(look.x||0)+.054*sin(3.1*t),0,-(look.z||0)+.038*sin(t*3.8+side)),rootOf(b.G)))
     }
     skin[id]=mat;palette.set(mat,b.id*16)
   }
   if(folio)folio.pads=contactShadows(skin)
   const light=hands[grip.left?'L':'R'].rod
   const [sit=0,lean=0,air=0,kneel=0]=take.lap||[]
   const ground=sat(sit+lean)
   const chair=sat((take.bench?seat:0)+(take.floorRest?.edge||0))
   const floor=o.supportY??(grounded?Math.min(pins.L.floor,pins.R.floor):-.72)
   const knee=mix3(legs.L.knee,legs.R.knee,.5)
   knee[1]=Math.max(legs.L.knee[1],legs.R.knee[1])
   if(kneel>.35)knee[2]=mix(knee[2],Math.max(legs.L.knee[2],legs.R.knee[2]),kneel)
   const support=grounded?1-sat(chair+air):0
   return {palette,values,head,legs,hands,folio,seat:[...hip,seat],knee:[...knee,ground],hem:[floor,support,chair,(take.ladder?.weight||0)*(take.ladder?.step?-1:1)],
      jewel:o.palmLight?fallingStar(o.palmLight,torso,skin,anchors.R):[...light,(take.petals||0)*.53],micro}
 }
}
