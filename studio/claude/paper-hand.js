// The contact gauge is the bound right hand. +X follows metacarpal III,
// +Y points to the thumb and -Z leaves the palm. First row is wrist
// yaw/pitch/roll (degrees), XYZ from the paper edge (mm). The other rows
// give joint bends followed by the fan at each phalanx. These poses use
// skin contact on the distal pads, not the tips of the finger bones.
import {rigid,transform as mul} from '../pilot.js'
const {sin,cos,PI}=Math
const rad=PI/180, names=['Thumb','Index','Middle','Ring','Little']
const poses={
 // The fold sits between the distal pads, 40 mm across the right palm.
 glider:[
   [0,0,0,-62,-17,39.8],
   [78,-23,-31,-18,-14,-12],
   [30,96,58,6,3,1],
   [42,98,55,-2,-1,-2],
   [49,97,54,-2,-2,-2],
   [60,86,52,-5,-5,-3]
 ],
 book:[
   [25.651,-5.397,0.228,-48.261,-130.257,21.838],
   [50.031,-4.293,-2.559,17.895,-7.092,-11.031],
   [-4.763,24.996,11.997,4,3.4,2],
   [0.688,17.997,5.998,-0.3,-0.9,-2.3],
   [-1.52,21.984,8.988,0.1,-0.5,-1.9],
   [14.452,30.948,30.68,-15.139,-15.398,-15.604]
 ],
 closed:[
   [40.2588,-22.8853,-33.7138,-46.0536,-104.367,8.7146],
   [73.1801,-4.0464,-43.3645,63.7866,1.8193,-26.0894],
   [11.4829,28.4928,12.6919,5.8972,5.7934,5.7171],
   [22.0387,29.2692,10.4044,0.9541,0.832,0.7539],
   [25.7673,35.8367,14.5613,0.5462,0.2519,0.0702],
   [35.9472,39.4273,19.7477,-2.709,-3.0404,-3.2631]
 ],
 sleeve:[
   [23.84,-11.883,-8.652,-49.849,-58.142,1.419],
   [35.553,-12.653,-12.523,28.122,-16.699,-30.841],
   [-0.658,25,12,4,3.4,2],
   [7.459,18.016,6.011,-0.3,-0.9,-2.3],
   [6.786,21.968,8.977,0.1,-0.5,-1.9],
   [4.412,29.122,15.089,-2.598,-3.199,-4.599]
 ],
 corner:[
   [7.522,-26.283,-80.468,-65.439,29.983,-7.295],
   [45.373,12.231,3.774,2.978,-8.905,-20.207],
   [27.145,89.53,38.329,5.399,5.238,5.252],
   [7,39,17,1,0.6,0],
   [3,37,18,-1.7,-2,-2.5],
   [-2,42,21,-4,-5,-6]
 ],
 slip:[
   [42.9588,-48.8493,-77.0858,-66.5496,-1.8803,-23.2631],
   [71.4456,4.5914,-19.2141,-14.3765,-14.4136,-29.7671],
   [51.9485,65.9935,39.9224,9.3922,9.2084,8.3649],
   [65.84,46.603,16.37,1.87,1.72,1.52],
   [59.2,52.9947,23.666,-0.78,-1.14,-1.4],
   [54.7,58.3972,26.0675,-4.8,-5.4,-6.5]
 ],
 press:[
   [32.012,-8.286,-40.184,-108.038,-50.825,34.408],
   [15.262,17.36,16.232,4.538,-3.326,-6.205],
   [19.904,33.544,16.144,7.319,7.179,7.095],
   [18,46,26,-1.246,-1.308,-1.446],
   [25,55,29,-3,-3,-4],
   [31,56,29,-6,-6,-7]
 ],
 balance:[
   [30.378,-6.449,-2.137,-44.23,-109.722,23.13],
   [52.269,-4.16,-2.615,20.132,-13.092,-34.076],
   [-7.386,31.959,11.97,4,3.4,2],
   [1.689,22,6,-0.3,-0.9,-2.3],
   [0.119,25.978,8.984,0.1,-0.5,-1.9],
   [-4.161,32.937,14.954,-1.6,-2.2,-3.6]
 ]
}
const blend=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u)
const axis=(m,i)=>m.slice(i,i+3)
const xyz=(m,p)=>p.map((_,j)=>p[0]*m[j]+p[1]*m[j+4]+p[2]*m[j+8])

export function hold(matrix,id,left=false,loose=0,follow=0,extend=0){
 const rows=poses[id]
 const [yaw,pitch,roll,x,y,z]=rows[0]
 const parent=matrix.slice()
 if(left)for(let i=0;i<3;i++)parent[i]*=-1
 const m=mul(parent,rigid([x*.001,y*.001,z*.001],roll*rad,pitch*rad,yaw*rad))
 const hand={wrist:axis(m,12),aim:axis(m,0),palm:axis(m,8).map(v=>-v),dirs:{}}
 for(let j=0;j<names.length;j++){
   const d=rows[j+1]
   let bend=0
   hand.dirs[names[j]]=d.slice(0,3).map((angle,i)=>{
     if(id==='glider'){
       // Release the thumb and index first, then let each finger unfurl.
       // Peel the thumb off the keel before extending the index. Simply
       // opening all three hinges together would swing it through the thumb.
       const ramp=(a,b)=>{const x=Math.min(1,Math.max(0,(loose[j]-a)/(b-a)));return x*x*(3-2*x)}
       const f=ramp(j<2?.35:0,1)
       if(j<2)angle+=([[86,-7,-28],[13,106,71]][j][i]-angle)*ramp(0,.34)
       const relaxed=[[45,-11,-8],[1,12,4],[1,14,7],[3,19,8],[6,24,12]]
       angle+=(relaxed[j][i]-angle)*f
     }else if(id==='slip'||id==='corner'){
       if(!j)angle+=loose*[6,2,3][i]
       else if(j===1)angle-=loose*[6,12,4][i]+extend*[15,58,21][i]
       else if(id==='corner'){
         // Clear the board with the first phalanges, then close the
         // palm progressively, keeping the little finger outside longest.
         const f=follow*(1.-(j-2)*.42*(1.-follow))
         angle+=f*[[26,18,10],[33,21,11],[40,17,10]][j-2][i]-loose*[2,5,2][i]
       }else angle-=loose*[3,8,4][i]
     }else if(id==='balance'||id==='book'||id==='closed'||id==='sleeve'){
       if(!j)angle+=loose*(id==='closed'?[3.7,8,31]:[12,2,5])[i]
       else if(!left||id==='sleeve')angle-=loose*[5,4,3][i]
     }
     bend+=angle*rad
     const fan=d[3+i]*rad
     return [cos(bend)*cos(fan),(left?-1:1)*cos(bend)*sin(fan),-sin(bend)]
   })
 }
 return {matrix,hand,id,weight:1,loose,thickness:id==='balance'||id==='book'||id==='corner'||id==='closed'?.015:.001}
}

// Only move the wrist during a transfer. The digit directions remain in
// palm space, so a wrist rotation cannot straighten the index knuckle.
export function transfer(from,to,amount,matrix,via){
 if(amount<=0)return from
 if(amount>=1)return to
 const a=from.hand,b=to.hand
 const tween=k=>blend(a[k],b[k],amount)
 const off=xyz(matrix,via),arch=4*amount*(1-amount)
 const wrist=tween('wrist').map((v,i)=>v+arch*off[i])
 const hand={wrist,aim:tween('aim'),palm:tween('palm'),dirs:{}}
 for(const key of names)hand.dirs[key]=a.dirs[key].map((v,i)=>blend(v,b.dirs[key][i],amount))
 return {...to,hand,id:'transfer'}
}
