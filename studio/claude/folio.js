import {expose,setLight} from '../illumination.js'
import {rigid,shader,transform as mul} from '../pilot.js'
import {printAtlas} from './engraving.js'
import {W,H,T} from './binding.js'

const {sin,cos,PI}=Math
const spine='#542821',cover='#422028',leaf='#f9d68b'
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
const sub=(a,b)=>a.map((k,i)=>k-b[i])
function normal(a,b,c){
 const [x,y,z]=sub(b,a),[u,v,w]=sub(c,a)
 const n=[y*w-z*v,z*u-x*w,x*v-y*u],length=Math.hypot(...n)
 return n.map(q=>q/(length||1))
}

// Separate solids for each cover and half-block, sewing ridges, a rotating
// leaf, folded envelope, wax relief and removable slip. All share one VAO.
export function bindery(){
 const values=[],batches={}
 let first=0
 function end(id){
   const cursor=values.length/12
   batches[id]=[first,cursor-first]
   first=cursor
 }
 function tri(a,b,c,color,material=0,tile=-1,A=[0,1],B=[1,1],C=[1,0]){
   const n=normal(a,b,c),ink=rgb(color)
   for(const [i,v] of [[a,A],[b,B],[c,C]])values.push(...i,...n,...v,...ink,material*64+tile+1)
 }
 function quad(a,b,c,d,color,material=0,tile=-1,flip=0){
   const A=[flip,1],B=[1-flip,1],C=[1-flip,0],D=[flip,0]
   tri(a,b,c,color,material,tile,A,B,C)
   tri(a,c,d,color,material,tile,A,C,D)
 }
 function surface(x,y,X,Y,z,c,m=0,t=-1,flip=0){
   quad([x,y,z],[X,y,z],[X,Y,z],[x,Y,z],c,m,t,flip)
 }
 function block(x,y,z,X,Y,Z,c,m=0){
   const a=[x,y,z],b=[X,y,z],c0=[X,Y,z],d=[x,Y,z]
   const e=[x,y,Z],f=[X,y,Z],g=[X,Y,Z],h=[x,Y,Z]
   quad(a,d,c0,b,c,m);quad(e,f,g,h,c,m)
   quad(b,c0,g,f,c,m);quad(d,a,e,h,c,m)
   quad(a,b,f,e,c,m);quad(c0,d,h,g,c,m)
 }
 function lathe(y0,y1,r,color,m,r2=r){
   for(let i=0;i<32;i++){
     const p=(j,y,d)=>[.003+d*cos(j*PI/16),y,d*sin(j*PI/16)]
     quad(p(i,y0,r),p(i+1,y0,r),p(i+1,y1,r2),p(i,y1,r2),color,m)
     for(const [y,k] of [[y0,r],[y1,r2]])tri([.003,y,0],p(i,y,k),p(i+1,y,k),color,m)
   }
 }
 const h=H*.5
 for(const front of [true,false]){
   const s=front?1:-1,Z=s*T
   block(.002,-h,s*(T-.0034),W,h,Z,cover,1)
   surface(.002,-h,W,h,Z+s*.00025,'#ffffff',1,front?0:1,front?0:1)
   block(.005,-h+.004,s*.00022,W-.004,h-.004,s*(T-.00361),'#f4ddbc',3)
   surface(.005,-h+.004,W-.004,h-.004,s*.00012,'#ffffff',0,front?4:7,front?1:0)
   surface(0,-h+.004,.0051,h-.004,s*.00011,'#e8d0ac')
   // A narrow burnished lip catches grazing light at the board's edge.
   for(const y of [-h,h-.0018])block(.007,y,Z*.935,W,y+.0018,Z+s*.00011,spine,1)
   for(const y of [-h+.007,h-.01]){
     block(W-.014,y,Z+.00025*s,W+.0006,y+.0021,Z+.00093*s,leaf,2)
     block(W-.0032,y-.002,Z+.00026*s,W+.0004,y+.005,Z+.00112*s,leaf,2)
   }
   end(front?'front':'back')
 }
 lathe(-h,h,.0153,spine,1)
 for(const y of [-.098,-.083,-.047,.051,.084,.098]){
   lathe(y-.0019,y+.0019,.0163,'#784129',1)
   lathe(y-.00055,y+.00055,.01662,leaf,2)
 }
 lathe(-h-.001,-h,.0136,spine,1,.0154);lathe(h,h+.001,.0154,spine,1,.0136)
 end('spine')
 // A ribbon with a folded cut and a little gilt lozenge.
 quad([.103,-h-.041,0],[.112,-h-.043,0],[.100,-h+.01,0],[.091,-h+.01,0],'#c1431f')
 tri([.103,-h-.041,0],[.112,-h-.043,0],[.109,-h-.05,0],leaf,2)
 end('mark')
 for(let i=0;i<26;i++){
   const a=i*(W-.004)/26,b=(i+1)*(W-.004)/26,z=0,l=h-.004
   tri([a,-l,z],[b,-l,z],[b,l,z],'#ffffff',5,7,[i/26,1],[(i+1)/26,1],[(i+1)/26,0])
   tri([a,-l,z],[b,l,z],[a,l,z],'#ffffff',5,7,[i/26,1],[(i+1)/26,0],[i/26,0])
 }
 end('leaf')
 const x=.097,y=.058
 // A tucked wallet with two cut-away shoulders. The embossed tab
 // folds over the middle. A 30 mm paper margin stays accessible from
 // either side of the pocket even when a finger is behind the card.
 const lip=.019,step=.052,cap=.046
 const outline=[[-x,-y],[x,-y],[x,lip],[step,lip],[cap,y],[-cap,y],[-step,lip],[-x,lip]]
 const postal=([u,v])=>[.5-u/(2*x),.5-v/(2*y)]
 for(let i=0;i<outline.length;i++){
   const a=outline[i],b=outline[(i+1)%outline.length]
   quad([...a,-.004],[...b,-.004],[...b,-.0032],[...a,-.0032],'#d6aa83')
 }
 // Keep the address UVs continuous across the die cut.
 for(const corners of [[[-x,-y],[x,-y],[x,lip],[-x,lip]],[[-step,lip],[step,lip],[cap,y],[-cap,y]]]){
   for(const ids of [[0,1,2],[0,2,3]]){
     const p=ids.map(k=>corners[k])
     tri(...p.map(v=>[...v,-.004]),'#ffffff',0,11,...p.map(postal))
     tri(...p.map(v=>[...v,-.0032]),'#e5cfac')
   }
 }
 surface(-x,-y,x,lip-.005,.0003,'#d9be98')
 for(const r of [-1,1]){
   tri([r*x,-y,.0006],[r*x,lip,.0006],[r*.011,-.017,.0006],'#d9b787')
   tri([r*x,-y,.0011],[r*x,lip-.002,.0011],[r*.008,-.019,.0011],'#fff1da')
   block(r*x-.00032,-y,-.004,r*x+.00032,lip,.0013,'#dfbb94')
 }
 tri([-x,-y,.0017],[x,-y,.0017],[0,.015,.0017],'#d5ae94')
 tri([-x,-y,.0022],[x,-y,.0022],[0,.013,.0022],'#fff0d9',0,10,[0,1],[1,1],[.5,.504])
 end('sleeve')
 // Brass keyline on a folding, pointed gusset.
 const flap=(top,bottom,h,z,color)=>{
   quad([-top,0,z],[top,0,z],[bottom,-h,z],[-bottom,-h,z],color)
   tri([-bottom,-h,z],[bottom,-h,z],[0,-h-.013,z],color)
 }
 flap(cap,.015,.062,0,'#d4a977')
 flap(cap-.0007,.014,.0614,.00034,'#fff4dd')
 flap(cap-.0039,.012,.059,.00048,'#cc9559')
 flap(cap-.0052,.011,.058,.00054,'#fae6c9')
 function wax(r,a,z,irregular=0){
   const q=a*PI/24,k=r*(1+irregular*(.054*sin(7*q)+.027*sin(13*q)))
   return [k*cos(q),-.066+k*sin(q),z]
 }
 for(let i=0;i<48;i++){
   const a=wax(.012,i,.00082,1),b=wax(.012,i+1,.00082,1)
   const c=wax(.0108,i+1,.0036,1),d=wax(.0108,i,.0036,1)
   quad(a,b,c,d,'#9e3120',4)
   const e=wax(.0091,i,.0046),f=wax(.0091,i+1,.0046)
   quad(d,c,f,e,'#da5537',4)
   const uv=p=>[.5+p[0]/.0182,.5-(p[1]+.066)/.0182]
   tri(wax(0,0,.0046),e,f,'#ffffff',4,15,[.5,.5],uv(e),uv(f))
 }
 end('flap')
 const a=.085,b=.0501
 block(-a,-b,-.0004,a,b,.0004,'#e4c7ae')
 surface(-a,-b,a,b,-.00051,'#ffffff',0,12,1)
 surface(-a,-b,a,b,.00051,'#fff4de')
 for(let i=0;i<2;i++){
   const u=a-.005-i*.0023,v=b-.004-i*.0023
   for(const s of [-1,1]){
     surface(-u,s*v-.00024,u,s*v+.00024,.00057,'#c88549')
     surface(s*u-.00024,-v,s*u+.00024,v,.00057,'#c88549')
   }
 }
 for(let i=0;i<12;i++){
   const pt=(p,r)=>[r*cos(p*PI/6),r*sin(p*PI/6),.00071]
   quad(pt(i-.20,.003),pt(i,.014),pt(i+.20,.003),pt(i,.002),'#c77328',2)
 }
 end('paper')

 // Two faces of the crease and a pair of dihedral wings. Trim, folds and
 // the same twelve-petal monogram as the letter sit in the paper's plane.
 for(const sign of [-1,1]){
    const p=(x,y,z)=>[sign*x*.001,y*.001,z*.001]
    const nose=p(.34,34,114),tail=p(6.4,35,-74)
    const edge=p(.45,-6,-71),corner=p(.28,-6,10)
    const fold=p(1,34,31),tip=p(74,45,-80),heel=p(68,43,-87)
    // Align the postmark in material space, so it stays on the keel
    // through the pinch, the release and both sides of the bank.
    const mark=pt=>[(pt[2]+.074)/.188,(.035-pt[1])/.041]
    tri(nose,tail,edge,'#fff7ec',0,14,mark(nose),mark(tail),mark(edge))
    tri(nose,edge,corner,'#fff7ec',0,14,mark(nose),mark(edge),mark(corner))
    tri(nose,fold,corner,'#fff3e2')
    tri(nose,tail,tip,'#ffeed9')
    tri(tail,tip,heel,'#f6d5ae')
    const at=(a,b,u)=>a.map((v,k)=>v+(b[k]-v)*u)
    const wing=(u,v,h=.00029)=>{
      const q=at(at(nose,tail,u),at(nose,tip,u),v)
      q[1]+=h
      return q
    }
    // A narrow postal border along the leading edge and a folded tip.
    for(const side of [-1,1]){
      const c=(u,v,h=1)=>wing(u,v,.00034*side*h)
      quad(c(.12,.897),c(.12,1),c(1,1),c(1,.897),'#bd4b25')
      quad(c(.21,.824),c(.21,.862),c(1,.862),c(1,.824),leaf,2)
      tri(c(0,0),c(.68,.22),c(1,.015),'#fae0bc')
      const motif=(j,r)=>c(.798+cos(j*PI/6)*r*.073,.497+sin(j*PI/6)*r*.24,1.7)
      for(let i=0;i<12;i++)quad(motif(i-.36,.36),motif(i,1),motif(i+.36,.36),motif(i,.09),'#d06026')
    }
    tri(heel,tip,p(78,56,-86),'#bd582d')
    tri(nose,p(.34,34,88),p(.34,25,90),leaf,2)
 }
 end('plane')
 return {values:new Float32Array(values),batches}
}

const vs=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 texcoord;
layout(location=3) in vec3 color;
layout(location=4) in float stamp;
uniform mat4 vp,part;
uniform float curl;
out vec3 N,P,local,pigment;
out vec2 uv;
flat out int matKind,printId;
void main(){
  vec3 x=pos,n=normal;
  if(curl>0.){
    float a=pos.x*22.93;
    x.z+=.026*curl*sin(a)*(.97+pos.y*.93);
    n=normalize(vec3(-.596*curl*cos(a)*(.97+pos.y*.93),-.024*curl*sin(a),1.));
  }
  vec4 world=part*vec4(x,1.);
  gl_Position=vp*world;
  P=world.xyz;local=x;N=mat3(part)*n;uv=texcoord;pigment=color;
  matKind=int(stamp)/64;printId=int(stamp)%64-1;
}
`
const fs=`
in vec3 N,P,local,pigment;
in vec2 uv;
flat in int matKind,printId;
layout(location=0) out vec4 frag;
layout(location=1) out vec4 pilotMark;
uniform vec3 eye;
uniform bool linearOut,script;
uniform sampler2D pages;
uniform int first,second,note;
uniform vec4 pads[30];
${setLight}
float contact(vec4 a,vec4 b,vec3 n){
  vec3 arm=b.xyz-a.xyz;
  float t=clamp(dot(P-a.xyz,arm)/max(dot(arm,arm),1.e-8),0.,1.);
  vec4 closest=mix(a,b,t);
  vec3 v=closest.xyz-P;
  float height=dot(v,n);
  float r=closest.w;
  float side=smoothstep(.0,r*.76,height);
  float d=max(0.,length(v)-r);
  float halo=max(0.,1.-d/(r*3.6));
  return side*halo*halo;
}
float paperShadow(vec3 n){
  float occlusion=0.;
  for(int i=0;i<30;i+=3){
    float a=contact(pads[i],pads[i+1],n);
    float b=contact(pads[i+1],pads[i+2],n);
    occlusion=max(occlusion,max(a,b));
  }
  return occlusion;
}
void main(){
  vec3 look=normalize(eye-P),n=normalize(N),L=normalize(vec3(.5,.74,.76));
  if(dot(n,look)<0.)n=-n;
  vec3 base=pigment;
  int id=printId;
  if(id==4)id+=first;
  if(id==7)id+=second;
  if(id==12)id+=note;
  vec2 printUV=uv;
  if(script&&id==14&&local.x>0.)printUV.x=1.-uv.x;
  if(matKind==5){
    // From the reader's right to the left. The verso of the turning leaf
    // carries the next title. Both words and margins have a front side.
    if(dot(N,look)>0.)id=7+first;
    else {id=4+second;printUV.x=1.-uv.x;}
  }
  if(id>=0){
    vec2 s=(vec2(id%4,id/4)+mix(vec2(.009),vec2(.991),printUV))*.25;
    base*=texture(pages,s,-.33).rgb;
    if(id>=4&&id<=9)base*=.73+.27*smoothstep(.001,.024,local.x);
  }
  float foil=(matKind==2?1.:matKind==1?smoothstep(.44,.72,base.r):0.);
  float grain=sin(3077.*local.y+sin(1209.*local.x)*3.)*sin(local.x*3264.);
  grain*=1.-smoothstep(.00021,.0012,max(fwidth(local.x),fwidth(local.y)));
  if(matKind==3){
    float fine=sin(local.z*3577.)*(1.-smoothstep(.00026,.00131,fwidth(local.z)));
    base*=.917+.043*fine+.024*sin(830.*local.z);
  }
  vec3 c=pow(base,vec3(2.2));
  float d=max(0.,dot(n,L)),h=max(.0,dot(n,normalize(L+look)));
  float edge=pow(1.-clamp(dot(look,n),0.,1.),3.);
  vec3 light=vec3(.58,.535,.613)+vec3(.56,.487,.336)*d;
  c*=light*(1.+(matKind==1?.069:.02)*grain);
  float gloss=.007+.066*float(matKind==4)+.019*float(matKind==1);
  c+=vec3(1.,.82,.68)*gloss*(.35*edge+pow(h,21.));
  c+=vec3(1.0,.65,.29)*foil*(.18+.71*pow(h,35.)+.29*edge);
  // Narrow, warm penumbra. The back of a sheet cannot cast a shadow
  // for the finger touching the opposite side.
  c*=1.-paperShadow(n)*vec3(.48,.59,.635);
  c=onSet(c,n,look,P,1.,false,false,false,foil);
  if(script&&((id>=4&&id<=9)||id==12||id==14)){
    // Backlight through the thin manuscript preserves the ink contrast.
    c+=pow(base,vec3(2.2))*vec3(.33,.245,.167)*(id==12?1.:.52);
  }
  frag=vec4(linearOut?c:pow(c,vec3(.454545)),1.);
  pilotMark=vec4(0.,1.,0.,1.);
}
`
// Both halves meet at the same crease. Compress the round back as the
// volume opens so no leather or gilt rings run down the middle of a page.
export function paperParts(q,draw){
 if(q.kind==='plane'){
   draw('plane',q.plane)
 }else if(q.kind==='book'){
   draw('front',q.front);draw('back',q.back)
   draw('mark',q.back)
   const open=(PI-.61)*q.fold,r=.5*open
   const binding=rigid([-.018*sin(r),0,0],0,r)
   const narrow=1.-.69*q.fold
   binding[12]*=cos(r);binding[14]=.018*sin(r)**2
   for(let i=0;i<3;i++){
     binding[i]*=narrow
     binding[i+8]*=cos(r)+.128*sin(r)
   }
   draw('spine',mul(q.front,binding))
   if(q.turn>0&&q.turn<1)draw('leaf',q.leaf,q.curl)
 }else{
   draw('sleeve',q.home)
   draw('flap',q.seal)
   draw('paper',q.paper)
 }
}

export function stationery(g){
 const {p,u}=shader(g,vs,fs)
 const {values,batches}=bindery()
 const vao=g.createVertexArray(),buffer=g.createBuffer(),editions=[]
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,buffer);g.bufferData(g.ARRAY_BUFFER,values,g.STATIC_DRAW)
 let offset=0
 for(const [i,n] of [3,3,2,3,1].entries()){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,n,g.FLOAT,false,48,offset);offset+=n*4
 }
 g.bindVertexArray(null)
 function paint(clipFromActor,eye,linear,q,lighting){
   g.useProgram(p)
   const film=!!q.script||q.kind==='plane',index=film?1:0
   g.activeTexture(g.TEXTURE1)
   if(!editions[index]){
     editions[index]=g.createTexture()
     g.bindTexture(g.TEXTURE_2D,editions[index])
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,printAtlas(film))
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
     g.generateMipmap(g.TEXTURE_2D)
   }else g.bindTexture(g.TEXTURE_2D,editions[index])
   g.activeTexture(g.TEXTURE0);g.uniform1i(u.script,index)
   g.uniformMatrix4fv(u.vp,false,clipFromActor);g.uniform3fv(u.eye,eye)
   g.uniform1i(u.linearOut,linear);g.uniform1i(u.pages,1)
   expose(g,u,lighting)
   g.uniform4fv(u.pads,q.pads)
   g.uniform1i(u.first,q.turn>=1?q.next:q.page)
   g.uniform1i(u.second,q.turn>0?q.next:q.page);g.uniform1i(u.note,q.reading)
   g.bindVertexArray(vao)
   function draw(key,m,curl=0){
     g.uniformMatrix4fv(u.part,false,m);g.uniform1f(u.curl,curl)
     g.drawArrays(g.TRIANGLES,...batches[key])
   }
   paperParts(q,draw)
   g.bindVertexArray(null)
 }
 return {paint,dispose(){editions.forEach(tex=>g.deleteTexture(tex));g.deleteBuffer(buffer);g.deleteVertexArray(vao);g.deleteProgram(p)}}
}
