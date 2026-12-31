import {setLight} from '../studio/illumination.js'
// Atelier v32. The revised skin, mouth shapes and copper pigment are in
// the vertex data. World lighting follows the same posed armature.
// Moon Flight supplies the lens, stage lighting and shared depth buffer.
export const vertex=`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 tint;
layout(location=3) in float occ;
layout(location=4) in vec2 texcoord;
layout(location=5) in vec4 joints;
layout(location=6) in vec4 weights;
layout(location=7) in vec2 sewing;
layout(location=8) in vec2 fabricCoord;
layout(location=9) in vec2 register33;
layout(location=10) in float pleat;
layout(location=11) in float branch45;
flat out float secondary45;
centroid out float depth33;
centroid out vec2 loom;
centroid out vec2 supportUV;
centroid out vec2 weaveInfo;
uniform mediump int kind;
uniform vec4 micro;
uniform highp float handPaint;
uniform mat4 clipFromActor;
uniform bool skirt;
uniform vec4 seat,knee;
uniform vec4 hem;
uniform vec3 mantle;
vec3 swing(vec3 p,vec3 axis,float a){
  float c=cos(a);
  return c*p+sin(a)*cross(axis,p)+(1.-c)*dot(axis,p)*axis;
}
layout(std140) uniform JointPalette { mat4 deform[240]; };
centroid out vec3 n,p,ws,formN,combT;
// V51. One garment fit for the lit surface, occlusion map and floor shadow.
// Measurements use millimetres in the character's bind pose.
uniform bool fit51;
float falloff51(float a,float b,float x){
  float t=clamp((x-a)/(b-a),0.,1.);
  return t*t*(3.-2.*t);
}
void shoulder51(float label, inout vec3 local, inout mat4 blend){
  if(!fit51 || local.y<=1.16 || local.y>1.46 || abs(local.x)<=.046) return;
  int id=int(label+.5);
  bool cloth=(id>=29&&id<=33)||(id>=165&&id<=167);
  bool blouse=(id==92||id==93);
  if(!cloth && !blouse && id!=205) return;
  vec3 p0=1000.*local;
  float side=sign(p0.x);
  float x=abs(p0.x),y=p0.y,z=p0.z;
  vec3 r=p0-vec3(side*109.74,1376.83,-2.75);
  if(cloth){
    // The piping and embroidered flower roll with the cape. Restore the
    // volume lost when the upper arm rotates relative to the chest.
    float ease=falloff51(72.,125.,x)*falloff51(218.,171.,x)*falloff51(1300.,1370.,y)*falloff51(82.,29.,abs(z));
    if(ease<=0.)return;
    float posedR=length(mat3(blend)*r);
    float lift=1.50+.40*(length(r)-posedR);
    local+=.001*r*ease*min(.56,lift/max(18.,posedR));
    return;
  }
  int upper=side>0.?38:75;
  mat4 chest51=deform[35],arm51=deform[upper];
  float high=falloff51(.85,.04,dot(chest51[1].xyz,arm51[1].xyz));
  float reach=falloff51(.28,.78,-dot(chest51[2].xyz,arm51[1].xyz));
  float cap=falloff51(74.,122.,x)*falloff51(1295.,1375.,y)*falloff51(72.,32.,abs(z));
  vec3 move=-r*cap*(blouse ? .021 : .075);
  if(!blouse){
    // Covered deltoid follows the pressure at the armhole. The original
    // anatomy is untouched in the body-only view.
    float pressure=falloff51(73.,97.,x)*falloff51(1186.,1244.,y)*falloff51(62.,34.,abs(z))*(.32+.68*high);
    float mx=116.+.188*(1380.-y), mz=-1.+.068*max(0.,1340.-y);
    move+=pressure*vec3(.22*side*(mx-x)*falloff51(87.,108.,x),
                         .35*(1354.-y)*falloff51(1310.,1380.,y),.31*(mz-z));
  }
  // Gather the front fold on a reach. Keep the underside full and couple
  // the covered inner arm to the same fold so it cannot emerge through it.
  float fold=reach*falloff51(159.,102.,x)*falloff51(1200.,1270.,y)*falloff51(1380.,1324.,y);
  vec2 centre=vec2(114.,1.)+vec2(.202,.036)*(1380.-y);
  if(!blouse)fold*=falloff51(67.,100.,x);
  move.x+=.55*side*(centre.x-x)*fold*falloff51(-20.,32.,z)*(blouse?1.:falloff51(88.,103.,x));
  move.z-=.60*fold*max(0.,z-centre.y);
  local+=.001*move;
  // Share the shoulder roll while keeping the outer clavicle influence.
  float cover=blouse ? falloff51(52.,89.,x)*falloff51(1246.,1332.,y)
                     : falloff51(67.,102.,x)*falloff51(1260.,1346.,y)*falloff51(82.,44.,abs(z));
  float w=falloff51(1417.,1274.,y)*falloff51(60.,147.,x);
  float a=(.58+.39*high)*cover;
  blend=(1.-a)*blend+(a*(1.-w))*chest51+(a*w)*arm51;
}

centroid out vec3 ink;
centroid out float ao;
centroid out vec2 uv;
void main(){
  weaveInfo=vec2(sewing.x,sewing.y/65535.);loom=fabricCoord;secondary45=branch45;supportUV=register33;depth33=pleat;
  mat4 skin=deform[int(joints.x)]*weights.x;
  if(weights.y>0.)skin+=deform[int(joints.y)]*weights.y;
  if(weights.z>0.)skin+=deform[int(joints.z)]*weights.z;
  if(weights.w>0.)skin+=deform[int(joints.w)]*weights.w;
  vec3 posed=pos;
  if(kind==14){
    float cheek=smoothstep(.041,.064,pos.z);
    float mx=abs(pos.x);
    float lower=(1.-smoothstep(1.497,1.5188,pos.y))*cheek*(1.-smoothstep(.022,.06,mx));
    float smile=exp(-(((mx-.026)*61.)*((mx-.026)*61.))-(((pos.y-1.531)*53.)*((pos.y-1.531)*53.)))*cheek;
    float corners=exp(-(((mx-.0105)*160.)*((mx-.0105)*160.))-(((pos.y-1.517)*153.)*((pos.y-1.517)*153.)))*cheek;
    // The chin slightly drops and recedes. Both lip surfaces share this field.
    posed.y+=-.00167*micro.y*lower+.00081*micro.x*smile+.00054*micro.w*sign(pos.x)*corners;
    posed.z+=-.00063*micro.y*lower+(.0005*micro.x+.0028*micro.z)*smile;
    posed.x+=.0024*sign(pos.x)*micro.z*smile;
  }
  shoulder51(sewing.x,posed,skin);
  vec3 world=(skin*vec4(posed,1.)).xyz;

  vec3 N=mat3(skin)*normal;
  // Compute the broad surface in the bind pose, before swinging the hair.
  // The crown follows one ellipsoid. Below the jaw the curtain fans out
  // towards the hem, with the front pieces resting on the shoulders.
  formN=N;combT=vec3(0.,1.,0.);
  if(kind>=11&&kind<=13){
    float drop=1.-smoothstep(1.429,1.574,pos.y);
    float end=1.-smoothstep(.91,1.41,pos.y);
    vec3 cap=vec3(pos.x*10.66,max(-.29,(pos.y-1.593)*6.92),(pos.z+.006)*8.72);
    float forward=smoothstep(-.029,.052,pos.z);
    float edge=pos.x/(.123+.055*end);
    float side=mix(.52*edge+.378*edge*edge*edge,.75*edge,forward);
    vec3 tail=vec3(side,-.049-.124*end,2.*forward-1.);
    vec3 shape=mix(cap,tail,drop);
    formN=mat3(skin)*shape;
    vec3 shell=normalize(shape);
    vec3 flow=vec3(-pos.x*(.59+.94*end),1.,mix(.102,-.03,forward)*drop);
    vec3 along=flow-shell*dot(flow,shell);
    combT=mat3(skin)*along*inversesqrt(max(.001,dot(along,along)));
  }
  // The cape, stitched trim and sunflower have matching blends between
  // chest and upper arm. Linear skinning pinches the cloth into the sleeve
  // on a high throw. Sweep it around the shoulder instead, keeping the
  // collar fixed and letting the front hem ride up over the arm.
  if(mantle.z>0. && pos.y>1.218 && pos.x<-.045 && (kind==70||kind==71||kind==78||kind==80)){
    float a=dot(vec4(equal(joints,vec4(mantle.x))),weights);
    float b=dot(vec4(equal(joints,vec4(mantle.y))),weights);
    if(a>0. && b>0.){
      mat4 chest=deform[int(mantle.x)],arm=deform[int(mantle.y)];
      mat3 rel=mat3(arm)*transpose(mat3(chest));
      vec3 axis=vec3(rel[1].z-rel[2].y,rel[2].x-rel[0].z,rel[0].y-rel[1].x);
      float theta=acos(clamp(.5*(rel[0].x+rel[1].y+rel[2].z-1.),-1.,1.));
      vec3 pivot=vec3(-.10974,1.37683,-.00275);
      float k=mantle.z*smoothstep(.54,1.27,theta);
      float front=smoothstep(-.039,.056,pos.z);
      float follow=smoothstep(.065,.144,-pos.x+.037*front);
      float f=mix(b,follow*mix(.28,.988,front),.87);
      axis=axis*inversesqrt(max(dot(axis,axis),1.e-7));
      vec3 cape=mat3(chest)*(pos-pivot);
      vec3 anchor=(((1.-f)*chest+f*arm)*vec4(pivot,1.)).xyz;
      vec3 q=anchor+swing(cape,axis,theta*f);
      world=mix(world,q,k);
      N=mix(N,swing(mat3(chest)*normal,axis,theta*f),k);
    }
  }
  if(kind==50){
    // Ground the broad back and palm on their anatomical plane. The
    // web and sides of each digit keep their own normals and silhouette.
    vec3 rest=vec3(-abs(pos.x)+.2358,pos.y-.9501,pos.z-.0735);
    float ray=dot(rest,vec3(-.275084,-.952805,.128419));
    float across=dot(rest,vec3(.568076,-.053321,.821247));
    vec3 dorsal=vec3(sign(pos.x)*.775641,.298864,.555934);
    float h=dot(dorsal,normal);
    float back=smoothstep(.218,.84,abs(h))*(1.-smoothstep(.042,.079,ray))*
       (1.-smoothstep(.014,.035,across))*smoothstep(-.025,.012,ray);
    N=mat3(skin)*normalize(mix(normal,dorsal*sign(h),.68*back*handPaint));
  }
  // Sweep each ring over the knees in their own frame. The back of
  // the train can rest on the cushion while the front drops over its lip.
  if(skirt&&seat.w>0.){
    float d=max(0.,1.055-pos.y);
    vec2 polar=vec2(pos.x/1.21,pos.z);
    float radius=max(.0001,length(polar));
    vec2 side=polar/radius;
    float front=smoothstep(-.45,.93,side.y);
    float centre=smoothstep(.18,.91,side.y);
    float drop=smoothstep(.0,.203,d)*seat.w;
    vec2 leg=knee.xz-seat.xz;
    float l=clamp(length(leg),.298,.44);
    vec2 axis=normalize(vec2(leg.x,max(.18,leg.y)));
    float ring=radius-(.088+min(.202,.316*d));
    // Preserve the layers and the flutes between embroidery stitches.
    float relief=clamp(ring,-.060,.042);
    float over=smoothstep(.025,.328,d);
    float behind=smoothstep(.265,.805,d);
    float lip=smoothstep(.347,.534,d);
    float floorY=hem.x+.020+.054*(.81-d);
    float spread=pos.x*(1.+behind*(.135+.32*knee.w));
    float edge=l+.104+relief;
    float apron=mix(.125,edge,clamp(d/.402,0.,1.));
    apron+=.031*sin(3.14*lip)+.021*lip;
    apron=mix(apron,.103+.982*d+relief*.52,knee.w);
    float extent=mix(pos.z,apron,front*(.54+.46*centre));
    vec2 plane=mat2(axis.y,-axis.x,axis.x,axis.y)*vec2(spread,extent);
    float crest=knee.y+.099;
    float onLap=mix(seat.y+.177,crest,over);
    float frontY=onLap-max(0.,d-.375)*(.68+.38*lip);
    frontY=mix(frontY,mix(onLap,floorY+.004,behind),knee.w);
    float backY=max(seat.y-.647,seat.y+.155-d);
    backY=mix(backY,max(backY,seat.y-.078+.028*(.81-d)),hem.z*(1.-centre));
    float height=mix(backY,frontY,front*(.65+.35*centre));
    height+=relief*(.90-.20*over)*(1.-.67*lip*(1.-knee.w));
    vec3 skirtPoint=seat.xyz+vec3(plane.x,0.,plane.y);
    skirtPoint.y=height;
    world=mix(world,skirtPoint,drop);
    float angle=drop*front*(.69-.84*lip*(1.-knee.w));
    N.yz=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*N.yz;
  }
  if(skirt&&hem.y>0.){
    float edge=hem.x+.014+.052*max(0.,pos.y-.255);
    float fall=max(0.,edge-world.y);
    world.xz+=hem.y*fall*.57*pos.xz;
    world.y+=hem.y*fall;
  }
  if(skirt&&abs(hem.w)>0.){
    // Gather the loose front panel over the knees, then fold the edge
    // back before the rung plane. Keep the embroidered edge continuous.
    float w=abs(hem.w)*(1.-smoothstep(.69,.925,pos.y));
    float front=smoothstep(-.135,.187,world.z);
    float limit=hem.w<0.?.202:.269;
    float raised=smoothstep(.48,.71,knee.y);
    float fullness=exp(-pow(abs((world.y-knee.y)*4.2),2.));
    world.y+=w*front*(.054+.104*raised);
    world.z+=w*front*.08*fullness*raised;
    float d=max(0.,world.z-limit+.074);
    world.z-=w*(d-.074*(1.-exp(-d/.074)));
    world.x+=w*front*(.086+.47*fullness*raised)*pos.x;
  }else if(!skirt&&abs(hem.w)>0.&&pos.y<.73){
    // Hold the covered part of the boot inside the lining as the folds
    // collapse. Below the edge the toe and heel follow the actual foot.
    float inside=abs(hem.w)*smoothstep(.17,.34,pos.y);
    world.x*=1.-.46*inside;
    float limit=hem.w<0.?.116:.155;
    float d=max(0.,world.z-limit+.06);
    world.z-=inside*(d-.06*(1.-exp(-d/.06)));
  }
  if((kind==11||kind==12||kind==13)&&seat.w>.0){
    float surface=mix(hem.x,seat.y-.071,hem.z);
    float excess=max(0.,surface+.044-world.y);
    float amount=seat.w*max(hem.y,hem.z);
    world.y+=amount*excess*.90;
    world.z-=amount*excess*.77;
  }
  gl_Position=clipFromActor*vec4(world,1.);
  ws=world;p=pos;n=N;ink=tint.rgb;ao=occ;uv=texcoord;
}
`
export const fragment=`
centroid in vec3 n,p,ink,formN,combT;
centroid in vec2 uv;
centroid in float ao;
centroid in vec2 weaveInfo;
centroid in vec2 loom;
centroid in vec2 supportUV;
centroid in float depth33;
uniform highp sampler2D impression;
uniform highp sampler2DArray needle33;
uniform bool couture;
uniform bool revision34,fall42;
uniform mediump int guide35;
uniform bool flow49;
flat in float secondary45;
uniform bool v29;
uniform bool edition30;
uniform bool shoulder31;
uniform int isolate30;
layout(location=0) out vec4 frag;
layout(location=1) out vec4 pilotMark;
uniform vec3 eye,albedo,emission;
uniform float rough,metal;
uniform highp float handPaint,facePaint;
uniform bool auricle37;
uniform mediump int kind;
uniform bool collarCloth,linearOut;
uniform vec3 rake,jewel,moonDir,portraitKey;
uniform vec4 lightCue,micro;
uniform vec3 palette38;
uniform vec4 nib39;
uniform vec3 hue39;
uniform vec3 mantle;
uniform mat4 dart;
const float PI=3.141592654;
centroid in vec3 ws;
uniform highp sampler2D silkGrain;
uniform highp sampler2D silkParams,fringeField;
${setLight}
vec3 W;
const vec3 V=vec3(0.,1.,0.);
float square(float s){return s*s;}
float sat(float v){return clamp(v,0.,1.);}
float fresnel(float n){return pow(1.-sat(n),4.);}
vec3 film(vec3 c) {
  float peak=max(c.x,max(c.y,c.z)), x=min(c.x,min(c.y,c.z));
  float offset=(x<.08)?x-6.25*x*x:.04;
  c-=offset;peak-=offset;
  if(peak>.76){float d=.24,lim=1.-d*d/(peak+d-.76);c*=lim/peak;
    c=mix(c,vec3(lim),1.-1./(.16*(peak-lim)+1.));}
  return pow(max(c,vec3(0.)),vec3(.45454545));
}
float lobe(vec3 N,vec3 L,float width) {
 vec3 h=normalize(L+W);float d=max(0.,dot(N,h));
 return pow(d,2./(width*width)-1.);
}
// Surface wavelengths in millimetres. Evaluate in the cut of the fabric,
// before skinning. Filter over the pixel footprint in each thread direction.
float thread29(float u){
 float rate=fwidth(u);
 return cos(6.28318530718*fract(u))*(1.-smoothstep(.22,.62,rate));
}
float satin29(vec3 metres,vec3 local,float gauge){
 vec3 m=metres*(1000./gauge);
 vec3 wt=local*local;wt*=wt;wt/=max(.001,dot(wt,vec3(1.)));
 vec3 warp=vec3(thread29(m.z+.12*m.y),thread29(m.x+.15*m.z),thread29(m.x+.13*m.y));
 vec3 weft=vec3(thread29(m.y*1.31-.06*m.z),thread29(m.z*1.31-.04*m.x),thread29(m.y*1.31-.07*m.x));
 vec3 crossweave=vec3(thread29(m.y*.56+m.z*.5),thread29(m.x*.5+m.z*.56),thread29(m.x*.5+m.y*.56));
 return dot((warp+weft)*.45+crossweave*(.4+.24*(warp-weft)),wt);
}
// Two rectangular windows and a reflector, reflected by polished brass.
vec3 brass29(vec3 color,vec3 N,vec3 L,vec3 R,float vis,float polished){
 vec3 ray=reflect(-W,N);
 vec3 sky=normalize(vec3(0.,1.,0.)+.021*W);
 vec3 right=normalize(cross(sky,W)+vec3(.0001));
 vec3 up=cross(W,right);
 float s=dot(ray,right),t=dot(ray,up),z=dot(ray,W);
 float edge=smoothstep(-.52,.54,z);
 float stripe=exp(-square((s+.61)*5.6))*exp(-square((t-.15)*1.27));
 float strip=pow(sat(.5+.5*dot(ray,normalize(right*.76+W*.19+up*.24))),35.);
 float box=pow(sat(dot(ray,normalize(L-.81*right))),mix(16.,28.,polished));
 float glare=pow(sat(dot(ray,L)),mix(16.,51.,polished));
 float lower=exp(-square((t+.64)/.22));
 float horizon=smoothstep(-.115,.08,t);
 float bright=.109+.472*horizon+.346*lower+.137*max(0.,-t);
 float rim=pow(1.-sat(dot(N,W)),3.);
 vec3 shell=mix(vec3(.885,.342,.066),color,.56);
 vec3 metalLight=shell*vec3(1.04,.91,.863)*(bright+.64*stripe*edge+.8*strip);
 metalLight+=vec3(1.,.769,.539)*(edge*(stripe*.93+.86*strip)+glare*2.41+box*2.57+.11*lower);
 metalLight+=rim*(.3+.6*sat(dot(N,R)))*vec3(1.08,.76,.36);
 float lightPearl=pow(sat(dot(N,normalize(W+up*.22-right*.265))),40.);
 return (metalLight*(.93+.058*polished)+vec3(1.,.955,.89)*lightPearl*1.364)*(.46+.54*vis);
}

uniform highp sampler2DShadow canopy29;
uniform mat3 shadow29;
float silkShadow(vec3 xyz,vec3 N){
  vec3 proj=shadow29*(xyz-vec3(0.,.863,0.)+N*.00056)*.5+.5;
  vec3 vecN=(shadow29*N)*vec3(.5872,1.099,1.26);
  vec2 gradient=clamp(vecN.xy*(-vecN.z)/(.041+vecN.z*vecN.z),-1.78,1.78);
  // Match receiver slope at each tap so adjacent folds remain distinct
  // without printing a hard-edged stair-step pattern on the sleeve.
  float direct=0.;
  float spread=0.;
  vec2 f=vec2(.913,.407);
  float ratio=min(1.,1.85*abs(vecN.z));
  float bias=.00019+.00026*(1.-ratio);
  const mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
  for(int i=0;i<20;i++){
    float q=(float(i)+.5)/20.;
    vec2 tap=vec2(1.305,.954)*f*.5*sqrt(q);
    vec2 a=tap*.00268,b=tap*.01066;
    direct+=texture(canopy29,proj+vec3(a,ratio*dot(gradient,a)-bias));
    spread+=texture(canopy29,proj+vec3(b,ratio*dot(gradient,b)-bias*3.6));
    f=spin*f;
  }
  float factor=mix(direct,spread,.54)*.05;
  float blocker=1.-smoothstep(.065,.973,factor);
  float margin=max(abs(proj.x-.5),abs(proj.y-.5));
  return blocker*(1.-smoothstep(.44,.497,margin));
}
float hash1(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
  W=normalize(eye-ws);
  if(isolate30!=0){
    int id=int(floor(weaveInfo.x+.5));
    bool hand=(kind>=50&&kind<=55)||(id>=12&&id<=17)||(id>=181&&id<=200)||id==276||id==277;
    if(!hand||float(isolate30)*p.x<0.)discard;
  }

  vec3 N=normalize(n);
  // The cap rolls past its tangent as the arm swings. Use the winding
  // for the material side, keeping the smooth normal continuous at grazing.
  if(shoulder31&&kind==70&&abs(weaveInfo.x-33.)<.5){
    if(!gl_FrontFacing)N=-N;
    float t31=dot(N,W);
    N=normalize(N+W*(sqrt(t31*t31+.009)-t31));
  }else if(dot(N,W)<0.)N=-N;
  // Light the hair as a whole, preserving each strand's true normal for
  // fibre direction and fine contact lines. This never moves the geometry.
  vec3 lockNormal=N;
  float softHair=(kind>=11&&kind<=13)?(v29?.291+.735*hairPaint:(rig>0?.241+.75*hairPaint:.52)):0.;
  // A shared soft light across the rear: retain filament direction and
  // the original V41 pass for the A/B toggle, fringe, and crown.
  bool rear42=fall42&&kind>=11&&kind<=13&&loom.y>30.5&&loom.y<34.5;
  float silk42=rear42?1.-smoothstep(1.329,1.549,p.y):0.;
  float insideHair=0.;
  if(softHair>0.){
    vec3 form=formN*inversesqrt(max(dot(formN,formN),1.e-6));
    float front=dot(form,W);
    // The underside visible behind the jaw receives less bounce.
    insideHair=(1.-smoothstep(-.77,.015,front))*(1.-smoothstep(1.495,1.609,p.y));
    // Roll through the tangent without a hard normal flip on turns.
    form=normalize(form+W*(sqrt(front*front+.034)-front));
    float crown=smoothstep(1.558,1.696,p.y);
    float tips=1.-smoothstep(.83,1.26,p.y);
    float fringe=smoothstep(.02,.077,p.z)*smoothstep(1.512,1.581,p.y);
    float blend=.879+.083*crown-.16*tips-.037*fringe+(.064+.059*tips)*silk42;
    N=normalize(mix(N,form,softHair*blend));
  }
  float k=sat(dot(N,W));
  vec3 L=normalize(rake),R=normalize(moonDir);
  vec3 T=normalize(vec3(-.87,.35,-.64));
  vec3 F=normalize(vec3(-.78,.62,.73));
  vec3 base=ink*albedo;
  float malar43=0.;
  if (kind==14 && uv.x<1.57) {
    vec3 a43=vec3(abs(p.x),p.y,p.z)*1000.;
    malar43=smoothstep(9.,22.,a43.x)*(1.-smoothstep(56.,73.,a43.x))*
         smoothstep(19.,44.,a43.z)*smoothstep(1491.,1506.,a43.y)*(1.-smoothstep(1544.,1558.,a43.y));
  }
  float shade=.54*(1.-smoothstep(.27,.95,ao));
  float occ=clamp(ao,.0,1.);
  // The eye socket is covered by several independently moving layers.
  // Use a continuous head-space visibility field here, as the underlying
  // skull must never bake a silhouette of an eyelid into the skin.
  if(kind==14){
    float symmetry=abs(p.x);
    float veil=smoothstep(.021,.049,p.z)*(1.-smoothstep(.069,.077,symmetry))*
       smoothstep(1.513,1.537,p.y)*(1.-smoothstep(1.592,1.616,p.y));
    float brow=exp(-square((p.y-1.594)/.0197));
    float temple=smoothstep(.046,.083,symmetry);
    float rise=exp(-square((p.y-1.565)/.013)-square((symmetry-.04)/.031));
    float field=.965-.267*brow-.15*rise-temple*.37;
    occ=mix(occ,field,veil);
    shade*=1.-veil;
  }
  // The interior has a separate UV island and carries an indirect-light
  // coefficient. Avoid imprinting the AO of a closed mouth into its open pose.
  bool vault=kind==14 && uv.x>1.57;
  bool cheek=kind==14 && !vault;
  if(cheek){
    float band=(1.-smoothstep(.012,.023,abs(p.x)))*
               (1.-smoothstep(.0105,.019,abs(p.y-1.512)))*
               smoothstep(.044,.071,p.z);
    float ambient=.972-.025*exp(-square((p.y-1.502)/.0067));
    occ=mix(occ,ambient,band);
    shade*=1.-.54*band;
  }
  float grad43=.967-.168*smoothstep(.043,.077,abs(p.x))-.055*(1.-smoothstep(1.49,1.518,p.y));
  occ=mix(occ,grad43,.73*malar43);
  shade=mix(shade,.54*(1.-smoothstep(.27,.95,grad43)),.72*malar43);
  float a=pow(occ,.78);
  float mk=metal,r=rough;
  bool hair=(kind==11||kind==12||kind==13),eye=(kind==20||kind==21||kind==22||(kind>=41&&kind<=49)||kind==56);
  bool face=cheek||kind==15||(kind>=50&&kind<=55);
  bool cloth=(kind>=1&&kind<=6)||kind==37||(kind>=70&&kind<=73)||kind==75||(kind>=78&&kind<=81)||kind==85;
  vec3 key=vec3(1.04,.787,.699)*lightCue.x;
  vec3 sky=vec3(.477,.564,.901)*lightCue.y;
  vec3 rim=vec3(.88,1.22,2.02)*lightCue.z;
  float fo=fresnel(k);
  vec3 c;
  float wrap=face?.418:(hair?.342:.085);
  float ndl=sat((dot(N,L)+wrap)/(1.+wrap));
  float bounce=.13*sat(-N.y);
  float f=sat(dot(N,F));
  vec3 amb=mix(vec3(.374,.307,.29),vec3(.449,.454,.513),.52+.48*N.y);
  vec3 irradiance=(amb*sky+key*ndl*.858+sky*f*.324+bounce*vec3(1.,.777,.685));
  irradiance+=rim*(pow(sat(dot(N,R)),2.)*.561+.367*sat(dot(N,T)));
  float mixAO=(.388+.612*a);
  if(face)mixAO=(cheek?.63+.37*a:.574+.426*a);
  if(kind==32)mixAO=.767+.233*a;
  if(kind==38||kind==9||kind==78||kind==79)mixAO=.689+.311*a;
  if(eye)mixAO=.899+.101*a;
  if(hair)mixAO=(kind==11?.762+.238*a:.864+.136*a);
  if(kind==17)mixAO=.946;
  // The lace and inner band sit less than a millimetre apart. Avoid
  // treating the supporting lining as a solid black occluder.
  if(collarCloth){
    mixAO=.741+.259*a;
    irradiance=.75*irradiance+.25*(.816*sky+.129*key);
  }
  // Object-space grain. The skinning pass leaves p in the bind pose so the
  // threads follow the drape. Fade individual threads as they fall below a pixel.
  vec2 weave=vec2(p.x+.538*p.z+.11*p.y,p.y-.327*p.z-.14*p.x)*vec2(9870.,12560.);
  vec2 density=fwidth(weave);
  vec2 tex=sin(weave)*(vec2(1.)-smoothstep(vec2(1.25),vec2(3.03),density));
  vec2 st=vec2(p.x+p.z*.723,p.y+p.z*.42)*1723.;
  vec2 r0=floor(st),blend=smoothstep(vec2(0.),vec2(1.),fract(st));
  float hideGrain=1.-smoothstep(.36,1.28,max(fwidth(st.x),fwidth(st.y)));
  if(cloth){
    float twill=tex.x*(.59-.283*tex.y)+tex.y*.407;
    base*=1.+(kind==73?.031:.064)*twill;
    if(kind==71||kind==73||kind==75)base*=1.+.056*square(1.-k);
  }
  if((kind==74||kind==82)){
    float pebbles=mix(mix(hash1(r0),hash1(r0+vec2(1,0)),blend.x),
                   mix(hash1(r0+vec2(0,1)),hash1(r0+vec2(1,1)),blend.x),blend.y)-.5;
    base*=1.+.119*pebbles*hideGrain;
    r=clamp(r+.139*pebbles*hideGrain,.24,.83);
  }
  vec3 diffuse=base*irradiance*mixAO;
  vec3 shadowTint=mix(vec3(.942,.796,.755),vec3(1.),a);
  if(face)diffuse=base*(.751*irradiance+.259*vec3(1.,.969,.955))*mixAO*shadowTint;
  if(eye)diffuse=base*(.36*irradiance+.70)*mixAO;
  // Separate the direct and bounced responses. Keep a little warm transport
  // in the deep shade, without pouring constant white into the midtones.
  if(cheek||kind==15||kind==50) {
    bool hand=kind==50;
    float tilt=dot(N,L);
    float d=sat((tilt+(hand?.303:.285))/(hand?1.303:1.285));
    float form=mix(d,smoothstep(-.154,.77,tilt),hand?.215:.286);
    float facing=.52+.48*N.y;
    vec3 environment=mix(vec3(.333,.282,.285),vec3(.459,.428,.494),facing)*sky;
    float horiz=pow(sat(dot(N,R)),2.);
    float rimDiffuse=horiz*.342+.185*sat(dot(N,T));
    vec3 bodyLight=environment+rim*rimDiffuse+sky*f*.245;
    bodyLight+=vec3(1.,.674,.635)*bounce*.848+key*(.982*form+.044*d);
    float extra=hand?.137:.082;
    vec3 response=mix(bodyLight,vec3(1.,.878,.827),extra);
    float normAO=hand?.429+.571*a:.576+.424*a;
    diffuse=base*response*normAO*shadowTint;
    if(auricle37 && weaveInfo.x<3.5 && (kind==14 || kind==15)){
      // Warm scattered light reaches the thin cartilage from either side, mainly in shade.
      float rim37=1.-smoothstep(-.48,.54,tilt);
      vec3 glow37=base*vec3(.86,.70,.61)*mix(vec3(1.),.63*key+.57*sky,.355);
      diffuse=mix(diffuse,glow37,.12+.286*rim37);
    }
    if(cheek){
      // Three values in head space. The key moves their boundary rather
      // than drawing a separate shadow into every lip and cheek polygon.
      vec3 H=normalize(portraitKey);
      vec3 mm=vec3(p.x,p.y-1.534,p.z)*1000.;
      float x=mm.x,y=mm.y,ax=abs(x);
      float front=smoothstep(17.,66.,mm.z)*(1.-smoothstep(68.,94.,abs(y)));
      float width=clamp(fwidth(x)+fwidth(y),.18,4.);
      float dir=H.x*x/(10.+ax);
      float brow=smoothstep(37.,60.,y);
      float under=smoothstep(20.,36.,-y+.33*ax);
      float chin=smoothstep(16.,42.,ax)*(1.-smoothstep(-17.,13.,y));
      float height=exp(-square((y+6.)/21.));
      float cut=ax-.733*y+4.72*height-9.*brow-12.4*dir+.0095*square(min(y+16.,0.));
      float edge=47.15+6.*max(-.12,H.z)-1.87*under+2.92*exp(-square((y+16.)/9.2));
      float soft43=11.8*malar43;
      float band=smoothstep(edge-1.22-.68*width-soft43,edge+1.43+.72*width+soft43,cut);
      float turning=smoothstep(edge-21.,edge+13.,cut);
      float side=1.-smoothstep(-.26,.25,tilt);
      float forehead=brow*(1.-.37*sat(tilt));
      float contour=1.-smoothstep(.04,.235,k);
      float socket=1.19*exp(-square((ax-35.)/25.)-square((y-42.)/9.5));
      float halfTone=sat(max(.282*socket+.285*band+.715*turning,.72*forehead)+.27*chin*under);
      float soft=mix(.27*side+.085*(1.-a),.14*side+.068*(1.-a),front);
      float shadow=sat(halfTone*.798+soft+.289*contour);
      // Warm paper ground, rose halftone, small amber occlusion at the
      // temple. Preserve the painted lip seam as the mesh opens to speak.
      vec3 fill=mix(vec3(1.),.68*key+.51*sky,.206);
      vec3 ivory=base*fill*vec3(1.031,1.119,1.116);
      vec3 rose=ivory*vec3(.87,.718,.618);
      // Wide light gradients follow the zygoma and the jaw. The warm
      // midtone links the planes without picking out individual polygons.
      float low=smoothstep(-6.,38.,-y+.16*ax);
      float plane=smoothstep(-.63,.89,tilt);
      vec3 cel=mix(ivory,rose,shadow);
      cel*=1.-vec3(.165,.215,.224)*(.69*low+.77*(1.-plane));
      cel+=vec3(.057,.054,.044)*exp(-square((ax-23.)/18.)-square((y-7.)/14.))*plane;
      cel*=1.-.233*vec3(.233,.645,.52)*contour*(.3+.7*chin);
      float blush=exp(-square((ax-38.)/16.2)-square((y-10.3)/8.1));
      cel*=1.+vec3(-.069,.108,.088)*blush;
      // The nose casts a short broken wedge on the unlit side. Both its
      // line weight and the lower lip highlight fade below pixel size.
      float s=H.x<0.?-1.:1.;
      float xx=x*s+H.x*s*1.37;
      float yy=y-5.13+H.y*2.83;
      float tip=exp(-square((x-1.41*H.x)/1.141)-square((y-7.87-H.y)/2.45));
      float detail=1.-smoothstep(.76,2.96,width);
      float point=exp(-square((x-1.47*H.x)/.46)-square((y-7.98-H.y)/1.31));
      float wedge=length(vec2((xx+.86-.208*yy)*1.46,(yy-.082*xx)*.561));
      float nose=1.-smoothstep(.31,1.06+.19*width,wedge);
      float dip=exp(-square((xx+3.)/4.8)-square((yy+.19)/2.58));
      float bridge=exp(-square((xx+5.)/4.26)-square((y-8.)/9.2));
      float crease=exp(-square((ax-8.1)/5.)-square((y-20.)/7.2));
      cel*=1.-vec3(.192,.344,.385)*(1.047*nose+.636*dip+.316*bridge+.148*crease);
      // Let the painted glints recede with the head when the key is behind it.
      float backlit=1.-smoothstep(-.57,.14,H.z);
      cel+=vec3(1.05,1.36,1.65)*point*detail*(1.-.43*backlit);
      cel+=key*(tip*1.528+.141*exp(-square((x-H.x*1.64)/2.9)-square((y-11.)/5.6)))*(1.-.41*backlit);
      // A thin band follows the two moving borders in UV space. The
      // copper half-tone recedes at the corners. Below the opening the
      // light catches two short facets on the crest, above its soft seat.
      float v=(uv.y-.59277)*62.;
      float lips=1.-smoothstep(7.16,10.18,ax);
      float mouth=(1.-smoothstep(7.2,13.85,ax))*(1.-smoothstep(2.73,6.36,abs(v)));
      float rimAA=min(1.,fwidth(v));
      float line=exp(-square(v/(.215-.055*exp(-square(x/2.39))+.081*rimAA)));
      float ends=(.99-.191*exp(-square(x/1.94)))*(1.-.201*smoothstep(4.3,9.84,ax));
      vec3 lipLight=fill*(1.-vec3(.298,.287,.211)*backlit);
      mouth*=1.-backlit*smoothstep(.71,1.51,square(x/12.9)+square(v/4.37));
      float upperTint=exp(-square((v+.70)/1.97)-square(x/8.5));
      float lowerTint=exp(-square((v-.76)/1.14)-square(x/7.3));
      float seat=exp(-square(x/6.13)-square((v-3.14)/1.72));
      vec3 pigment=vec3(.776,.509,.412);
      pigment-=vec3(.017,.151,.162)*upperTint+vec3(-.032,.098,.078)*lowerTint;
      pigment-=vec3(.069,.138,.15)*seat;
      pigment=mix(pigment,vec3(.477,.084,.055),ends*line*lips);
      cel=mix(cel,pigment*lipLight,mouth*.917);
      float lx=x-.39*H.x;
      float sparkle=exp(-square((lx-1.37)/.492)-square((v-1.941)/(.277+.088*rimAA)));
      float gloss=exp(-square((lx+1.05)/.82)-square((v-1.905)/(.274+.094*rimAA)));
      float catchLight=(1.46*sparkle+.65*gloss)*detail*(1.-.55*backlit)*smoothstep(.09,.72,k);
      cel+=vec3(.783,.726,.667)*catchLight;
      float chinLine=smoothstep(36.-soft43*.72,44.+soft43*.69,.612*ax-y)*smoothstep(5.,20.,ax);
      float chinLight=exp(-square(x/13.)-square((y+30.)/6.));
      cel+=vec3(.058,.056,.049)*chinLight;
      float underside=1.-smoothstep(-.36,.12,tilt);
      float outline=smoothstep(.25-.24*malar43,.82+.15*malar43,chinLine+.24*contour);
      cel*=1.-vec3(.077,.144,.146)*outline*(.51+.49*underside);
      // The fringe field is cut from the actual locks above the brow.
      // Project with the head-local key. The half-tone is soft enough to
      // keep thin flyaways from flashing at a distance.
      vec2 fieldUV=(mm.xy+vec2(80.,30.)+vec2(H.x*5.6,1.47+4.3*H.y))/vec2(160.,128.);
      float lock=texture(fringeField,fieldUV).r;
      float blur=.074+.019*width;
      float castLine=smoothstep(.466-blur,.548+blur,lock);
      float fringeShade=castLine*smoothstep(-14.,14.,y)*(.94+.06*H.z);
      cel*=1.-vec3(.099,.207,.155)*fringeShade;
      float leafLight=smoothstep(.319,.477,lock)*(1.-castLine);
      cel*=1.-vec3(.045,.10,.096)*leafLight*smoothstep(-14.,14.,y);
      // Keep fine normal detail quiet where the mouth moves; allow a
      // little more light to travel around the lower cheek and nose.
      float wash=.683+.186*mouth*(1.-.39*backlit)+.032*brow+.087*shadow+.169*malar43;
      diffuse=mix(diffuse,cel,wash*front*facePaint);
    }
  }
  c=diffuse;
  float gl=lobe(N,L,.12+.343*r),gl2=lobe(N,F,.098+.432*r);
  vec3 sheen=key*gl+sky*gl2*.6;
  if(hair){
    // The UV warp runs along the comb line. Keep the fibre field on the
    // deformed surface so a camera move never turns into moving grain.
    vec3 dye=kind==11?texture(silkGrain,uv,-.16).rgb:vec3(1.);
    vec3 grain=kind==11?texture(silkParams,uv,.18).rgb:vec3(.5,.51,.073);
    vec2 ux=dFdx(uv),uy=dFdy(uv);
    vec3 axis=(dFdy(ws)*ux.x-dFdx(ws)*uy.x)*sign(ux.x*uy.y-uy.x*ux.y);
    axis-=lockNormal*dot(axis,lockNormal);
    axis=length(axis)>1.e-13?normalize(axis):V;
    vec3 order=combT*inversesqrt(max(dot(combT,combT),1.e-6));
    axis=dot(axis,order)<0.?-axis:axis;
    float parting=smoothstep(1.51,1.639,p.y);
    axis=normalize(mix(axis,order,(.34+.50*softHair)*(.77+.23*parting)));
    // Soft, broken highlights on groups of fibres, with a second low-contrast
    // transmission lobe. Deep auburn at the part and apricot at the fine ends.
    float root=smoothstep(1.64,1.727,p.y);
    float tip=1.-smoothstep(.732,1.277,p.y);
    float u=uv.x*118.61+sin(uv.y*13.72+uv.x*19.84)*.095;
    float fade=1.-smoothstep(.034,.67,fwidth(u));
    float offset=(mix(hash1(vec2(floor(u),1.)),hash1(vec2(ceil(u),1.)),smoothstep(.0,1.,fract(u)))-.5)*fade;
    float tuft=.328*(grain.r-.50)+.086*offset+.023*sin(13.1*uv.y+16.*uv.x);
    // Two non-commensurate thread scales, locked to UV. Each fades
    // before it aliases in motion, even over the very last tapered rows.
    float warp=uv.x*57.7+sin(uv.y*7.63+13.5*uv.x)*.137;
    float silk=uv.x*142.71+.17*sin(uv.y*8.3+uv.x*26.3);
    float coarse=mix(hash1(vec2(floor(warp),7.)),hash1(vec2(ceil(warp),7.)),smoothstep(.0,1.,fract(warp)))-.5;
    float fine=mix(hash1(vec2(floor(silk),17.)),hash1(vec2(ceil(silk),17.)),smoothstep(.0,1.,fract(silk)))-.5;
    float filament=coarse*(1.-smoothstep(.12,.62,fwidth(warp)))+.72*fine*(1.-smoothstep(.15,.64,fwidth(silk)));
    float soft=2.18+1.64*sat(grain.g);
    vec3 hl=normalize(W+L);
    float incl=dot(axis,hl);
    float secondary=dot(axis,normalize(W+F));
    float l1=exp(-square(soft*(incl+tuft-.047)));
    float l2=exp(-square(2.4*(incl-.19-.49*tuft)));
    float halo=exp(-square(2.96*(secondary+tuft+.08)));
    float fleck=.43+sat(grain.b)*.75+.23*offset;
    // Flatten the static, painted forehead band before lighting. It used to
    // double up with the moving silk lobe, regardless of the angle of view.
    float fringe=(1.-smoothstep(.082,.117,abs(p.x)))*smoothstep(-.037,.041,p.z)*smoothstep(1.553,1.587,p.y);
    float paint=exp(-square((p.y-1.643)/.0212))*fringe;
    float taper=smoothstep(.413,.716,base.r);
    vec3 color=base*mix(vec3(1.),vec3(.974,.94,.921),paint*(.55+.45*taper));
    color=mix(color,vec3(.484,.086,.042)*(.79+.52*color.r),.148*fringe);
    vec3 albedoFibre=color*mix(vec3(1.),dye,.91)*mix(vec3(1.07,1.09,1.11),vec3(.935,.924,.923),root);
    albedoFibre*=vec3(1.,1.+.142*tip,1.+.165*tip);
    // Absorb a little of the opposing rim inside each lock. Retain a soft
    // gradient across an entire lock even at a glancing viewing angle.
    float side=.5+.5*sat(dot(N,R));
    vec3 wash=mix(irradiance,.76*sky+.35*key+.054*rim,.228);
    c=albedoFibre*wash*mixAO*(.998+.064*offset);
    c*=vec3(1.04,1.045,.972)+vec3(.183,.216,.194)*filament;
    vec3 scattered=key*vec3(.246,.178,.131)*(ndl*(l1+.367*l2)+.216*f*halo);
    c+=scattered*fleck*mixAO*(.85-.36*root);
    c+=vec3(.34,.082,.048)*albedoFibre*(.56*tip+.37*side)*sat(dot(N,-L))*(.22+.78*mixAO);
    c+=sky*vec3(.045,.029,.022)*(.54*halo+f*.38*l2)*mixAO;
    c+=fo*rim*vec3(.042,.027,.018)*(.38+.62*fleck)*mixAO;
    // A narrow apricot reflection breaks along the fibres. It fades out
    // below one pixel, allowing the silhouette to stay stable in motion.
    float cut=smoothstep(.16,.59,fleck+.8*offset+.65*grain.r-.49);
    float shine=exp(-square((incl+tuft-.028)*(9.1-1.8*softHair)))*(.24+.76*cut);
    shine*=1.-.64*softHair;
    c+=key*vec3(.312,.232,.141)*shine*(.38+.62*ndl)*mixAO*(.45+.55*fringe);
    // Each broad glint terminates at the combed edge of its lock. The
    // edge softens continuously when the camera is too far to resolve it.
    float t=uv.x*8.8+uv.y*.58;
    float shape=abs(fract(t+.21)-.5);
    float band=abs(incl+.63*tuft-.052+.064*shape);
    float w=.035+.016*sin(t*7.1)+.014*offset;
    float aa=.012+min(.19,fwidth(band));
    float slash=(1.-smoothstep(w-aa,w+aa,band))*(1.-smoothstep(.16,.34,shape));
    float luster=(.28+.72*fringe)*(.33+.67*ndl)*mixAO*cut;
    c+=key*vec3(.167,.117,.074)*slash*luster*(1.-.67*softHair);
    float sheen=exp(-square((incl+tuft*.7-.06)*5.48));
    float blade=smoothstep(.063,.10,p.z)*(1.-smoothstep(.04,.081,abs(p.x)));
    float shoulder=smoothstep(1.512,1.608,p.y);
    float glint=(.43+.57*sat(3.5*grain.b+.73*filament+.26*offset))*sheen;
    c+=key*vec3(.141,.086,.051)*glint*(.47+.53*ndl)*mixAO*(.28+.52*shoulder);
    if(palette38.z<1.){
      vec3 baseHair38=c;
      // The soft box spans the fringe. Fill and a warm rake trace only
      // the left silhouette, even when the head turns away from the key.
      float high=exp(-square((p.y-1.643+.016*abs(p.x))/.024));
      float catchLight=sat(dot(N,normalize(vec3(-.34,.23,.93))));
      c+=vec3(.211,.155,.087)*high*(.34+1.05*filament+.09*cut)*catchLight;
      c*=vec3(1.)+vec3(.16,.19,.212)*(-N.x)*(.4+.6*shoulder);
      float line=pow(sat(dot(N,normalize(vec3(-.91,.19,.25)))),6.);
      c+=vec3(.58,.233,.127)*line*(.43+.57*shoulder)*(.80+.97*filament);
      c=mix(c,baseHair38,palette38.z);
    }
    float occluded=1.-smoothstep(.38,.92,a);
    float edge=1.-smoothstep(.13,.57,k);
    float roots=smoothstep(1.672,1.748,p.y);
    float underLock=1.-smoothstep(.30,.76,ink.r);
    // The interlock and Fresnel masks overlap along the comb. Bound the
    // combined shadow and return a little transmitted coral at the seam.
    float seam=max(.173*occluded,.167*edge)+.048*min(occluded,edge);
    c*=1.-seam*(1.-.29*silk42)-.077*roots-.062*underLock;
    c+=albedoFibre*vec3(.205,.123,.129)*(.97*occluded+.226*underLock);
    c+=vec3(.019,.004,.003)*edge*(.46+.54*occluded);
    c+=.027*vec3(1.,.41,.26)*pow(sat(ndl),4.)*mixAO;
    c*=mix(vec3(.948,.91,.935),vec3(1.048,1.063,1.071),smoothstep(.14,.62,albedoFibre.r));
    // Short-range visibility comes from tracing adjacent layers on the real
    // rest mesh. Modulate the specular as well as the diffuse in a crease.
    if(kind==11){
      if(v29){
        // A continuous strip of window light across the crown. Vary its
        // height and intensity along combed locks, not across screen space.
        bool fall30=edition30&&((weaveInfo.x>99.5&&weaveInfo.x<123.5)||(weaveInfo.x>128.5&&weaveInfo.x<134.5));
        vec3 incident=c;
        float ribbon=smoothstep(1.585,1.657,p.y);
        float fibreWidth=uv.x*19.37+.18*sin(uv.y*7.57+uv.x*8.4);
        float brush29=thread29(fibreWidth)*.43+thread29(uv.x*26.54-uv.y*.21)*.37+.16*thread29(uv.x*35.71+uv.y*.91);
        float line29=smoothstep(.24,.71,brush29+.16*filament);
        float profile=exp(-square((p.y-1.626+.007*abs(p.x)/.1+.0035*offset)/.0165));
        float peak=exp(-square((p.y-1.627+.007*abs(p.x)/.1+.004*offset)/.0062));
        float bounce29=.33+.67*max(sat(N.y*.56+N.z*.35+.42),-N.z);
        float hair29=sat(.49+1.34*filament+.27*offset+.47*(grain.r-.5));
        float hairAO=smoothstep(.2,.86,ao);
        float copper29=smoothstep(.439,.89,albedoFibre.x);
        c=c*vec3(.959,.995,1.012)+vec3(.031,.006,.0025)*(.29+.71*copper29);
        c+=vec3(1.01,.562,.283)*( .504*profile+.45*peak)*(.273+.62*hair29+.33*line29)*bounce29*hairAO;
        c*=1.+vec3(.108,.143,.103)*brush29;
        float tight=exp(-square((p.y-1.622+.005*abs(p.x)/.092+.008*brush29)/.032));
        float light29=pow(sat(dot(N,normalize(cross(W,V)+W*.37+V*.345))),4.);
        float windowFibre=pow(sat(dot(lockNormal,normalize(cross(W,V)+W*.74+V*.325))),12.);
        c+=vec3(.562,.319,.153)*(.134+tight*.58)*line29*(.63+.37*ndl)*hairAO;
        c+=vec3(.76,.431,.259)*light29*(.114+.52*line29+.11*hair29+.24*windowFibre)*(.42+.58*hairAO);
        c+=vec3(.299,.144,.084)*windowFibre*(.3+.83*line29)*hairAO;
        c+=vec3(.075,.04,.016)*pow(hair29,3.)*(.34+.64*ribbon+.56*sat(dot(N,L)))*hairAO;
        if(fall30){
          // A draped curtain shares a broad, view-dependent specular band.
          // Derivatives of the deformed comb line drive both reflections.
          float width=smoothstep(.073,.13,abs(p.x));
          float zone=1.-smoothstep(1.41,1.61,p.y);
          float fly=sat(.48+1.15*filament+.34*offset+.37*brush29);
          vec3 fiberT=normalize(axis+.83*order);
          vec3 panel=normalize(W+.66*L+vec3(-.10,.08,.06));
          float ang=dot(fiberT,panel)+.035*tuft;
          float pile=exp(-square((ang-.108)*4.9));
          float trace=exp(-square((ang-.134+.09*tuft)*11.2));
          float broad=(.11+.54*ndl+.35*side)*(.13+.87*sat(dot(N,W)));
          float gloss=(.23+.77*fly)*broad*hairAO;
          float glaze=(.33+.67*width)*(.55+.45*light29);
          vec3 under=incident*vec3(.916,.938,.914)*(1.+.035*brush29);
          under+=vec3(.611,.419,.311)*gloss*(pile*.44+trace*.38);
          under+=vec3(.402,.215,.116)*glaze*line29*(.19+.75*pile);
          under+=vec3(.316,.228,.166)*windowFibre*hairAO*(.23+.71*line29)*(1.-.26*silk42);
          // Pigment follows the strands even as the broad highlight travels.
          float comb=uv.x*6.2831853+.077*sin(uv.y*10.14+uv.x*6.2831853);
          float veil=(.64*sin(4.*comb+uv.y*1.44)+.36*sin(8.*comb-.94*uv.y))*(1.-.52*silk42);
          float tone=smoothstep(.81,1.52,p.y);
          under*=mix(vec3(.978,.985,.911),vec3(.798,.754,.753),tone);
          under*=1.+vec3(.114,.169,.123)*veil;
          vec3 highT=normalize(W+.39*L+vec3(.23,.034,.13));
          float shine=exp(-square((dot(fiberT,highT)+.045*veil-.038)*8.1));
          under+=vec3(.49,.351,.254)*shine*gloss*(.25+.85*line29);
          c=mix(c,under,.29+.48*zone);
        }
      }
      float interleaf=(1.-smoothstep(.17,1.,ao))*(1.-.16*silk42);
      c*=1.-(v29?vec3(.305,.402,.416):vec3(.468,.610,.601))*interleaf;
      c*=vec3(.947,.942,.945)+vec3(.083,.102,.092)*filament;
      float rimWisp=pow(sat(dot(N,normalize(vec3(-.89,.19,.37)))),6.);
      float copper=pow(sat(dot(N,normalize(vec3(.62,.22,.76)))),8.);
      float arc=smoothstep(1.493,1.608,p.y);
      c*=1.-.183*copper*arc;
      float glints=pow(sat(.23+grain.r*.46+filament*.895+.23*offset),3.);
      c+=key*vec3(.97,.74,.595)*glints*(.22+.78*arc)*(.06+l1*.31+rimWisp*.69)*(1.-interleaf);
      float patina=smoothstep(1.538,1.643,p.y)*(1.-smoothstep(1.67,1.712,p.y));
      float combLine=sat(.60+grain.r-.6*coarse+.91*filament);
      c*=1.+.112*(combLine-.65)*patina;
    }
  } else if(!eye) {
    float silk=((kind==73||kind==75||kind==70))?.075:0.;
    float spec=(cheek || kind==15 || kind==50)  ? .0158 : (face?.033:.061+silk);
    float grazing=cheek?.007:(cloth?.093+silk*.5:.053);
    c+=(spec*sheen+fo*rim*grazing)*mixAO;
  }
  if(mk>.025){
    vec3 refl=reflect(-W,N);
    float b=dot(refl,V);
    float band=smoothstep(-.185,.48,b)*.64+.131+.38*exp(-square((b+.26)/.16));
    vec3 metallic=base*(.3+.84*band)+1.3*base*key*gl+1.087*base*sky*gl2;
    metallic+=key*2.8*lobe(N,L,.047+.14*r)+sky*.631*lobe(N,F,.051+.179*r)+fo*.633*rim;
    c=mix(c,metallic*mixAO,mk);
  }
  // Keep ink and translucent catch lights visible at grazing angles.
  float amount=hair?.123:(eye?.18:(face?.315:.425));
  if(kind==50){
    // Block only the direct component. Fingers covering a backlit palm
    // should not project sharp black bands into the scattered light.
    float direct=smoothstep(-.195,.77,dot(N,L));
    amount=.093+.197*direct;
  }
  if(cheek)amount=.078;
  if(kind>=51&&kind<=55)amount=.268;
  if(kind==42||kind==43)amount=.09;
  if(collarCloth)amount=.264;
  vec3 tintShadow=(face)?vec3(.80,1.08,1.):vec3(.98,1.05,1.);
  c*=1.-amount*shade*tintShadow;
  c+=emission;
  if(vault ){
    float reflected=clamp(1.-uv.y,0.,1.);
    vec3 inside=base*(.31+reflected*.93+.095*ndl)*(1.-.117*shade);
    c=inside*mix(vec3(1.),key,.37);
  }
  if(kind>=50&&kind<=55){
    // Keep one warm shadow shape across the palm. Softening its edge
    // before quantization avoids sparkling at finger-sized pixel scales.
    float tilt=dot(N,L);
    float pen=.111+min(.297,.39*fwidth(tilt));
    float shadow=1.-smoothstep(-.036-pen,.066+pen,tilt);
    float occluded=1.-smoothstep(.12,.61,occ);
    float penWidth=clamp(fwidth(k),.039,.42);
    float rimInk=1.-smoothstep(.079+.37*penWidth,.263+.76*penWidth,k);
    float turn=1.-smoothstep(-.57,.64,tilt);
    float depth=.61*shadow+.39*turn;
    vec3 fill=mix(vec3(1.),.66*key+.48*sky,.237);
    vec3 porcelain=base*fill*vec3(1.156,1.29,1.351);
    // Ease the grazing line where the thumb folds into the palm.
    // Keep separate silhouettes and nail edges at the fingertips.
    float web=0.;
    if(kind==50){
      vec3 hand=vec3(-abs(p.x)+.2358,p.y-.9501,p.z-.0735);
      float u=dot(hand,vec3(-.275084,-.952805,.128419));
      float v=dot(hand,vec3(.568076,-.053321,.821247));
      web=smoothstep(.003,.023,v)*(1.-smoothstep(.053,.084,u))*smoothstep(.005,.023,u);
      float tip=smoothstep(.085,.137,u)+.74*smoothstep(.032,.041,v)*smoothstep(.067,.089,u);
      float joint=exp(-square((u-.065)/.012));
      porcelain*=1.+vec3(.045,-.036,-.04)*(.816*tip+.521*joint);
    }
    porcelain*=1.-vec3(.158,.313,.299)*depth;
    porcelain*=1.-vec3(.195,.316,.323)*occluded;
    float density=(.429+.08*occluded+.055*shadow)*(1.-.54*web);
    porcelain*=1.-vec3(.78,1.27,1.13)*density*rimInk;
    porcelain+=max(0.,tilt-.962)*vec3(.47,.38,.32);
    if(kind==51)porcelain*=vec3(1.044,1.011,1.083);
    if(kind==54)porcelain*=vec3(.672,.458,.466);
    if(kind==55||kind==53)porcelain+=vec3(.172,.165,.152);
    c=mix(c,porcelain,handPaint*(kind==50?.823:.815));
  }
  // Lit in world space by a point source attached to the posed palm.
  vec3 lp=jewel-ws;
  float ds=length(lp);
  vec3 J=lp/max(.001,ds);
  float power=lightCue.w*(.024/(.022+ds*ds));
  vec3 fire=vec3(1.0,.514,.148);
  float ln=sat(.35+.65*dot(N,J));
  float graz=sat(dot(N,T));
  float blue=sat(dot(N,R));
  c*=face?vec3(.925,.932,.945):vec3(.89,.867,.88);
  float folded=cheek?.204:(kind==50?.561:1.);
  if(kind>=50&&kind<=55)folded=mix(folded,.178,handPaint);
  c+=folded*vec3(1.15,.374,.123)*pow(graz,3.)*(hair?.177:.149)*(.63+.37*fo)*mixAO;
  float moonEdge=pow(1.-abs(dot(N,W)),2.1)*sat(.44+.56*dot(N,R));
  c+=folded*vec3(.475,.713,1.)*moonEdge*(hair?.151:(face?.142:.317));
  c+=folded*rim*pow(blue,2.9)*(hair?.097:.164)*(fo+.34)*mixAO;
  vec3 pop=(face?.51*base+.24:base*.86+.063)*ln;
  float spec=pow(sat(dot(normalize(W+J),N)),mix(38.,94.,mk));
  if(!vault){
    if(eye)pop=vec3(.24,.20,.126)*base*(.22+ln)+vec3(.51*spec);
    else pop+=(.014+.5*mk)*spec;
    if(hair)pop*=.625;
    if(cheek||kind==50)pop*=.563+.32*sat(dot(N,J));
    c+=fire*power*pop*(.24+.76*mixAO);
    if(face)c+=.036*power*vec3(1.,.198,.096)*sat(-dot(N,J))*base;
  }
  if(cheek||hair){
    float side=sat((-p.x+.02)*7.5);
    c+=lightCue.w*vec3(.175,.081,.018)*exp(-ds*ds*6.2)*side*(cheek?.373:.42);
  }
  // The eye, cheek and upper lip read the same vocal gesture as the mouth.
  // Coordinates are in actor space, before the head joints are evaluated.
  if(cheek){
    float mx=abs(p.x);
    float cheekZone=exp(-square((mx-.039)/.0195)-square((p.y-1.544)/.0108))*smoothstep(.043,.068,p.z);
    float chin=exp(-square(mx/.019)-square((p.y-1.499)/.013))*smoothstep(.049,.068,p.z);
    c*=1.+cheekZone*micro.x*vec3(.076,-.072,-.064);
    c+=chin*vec3(.021,.014,.017)*micro.y;
  }
  if(vault){
    float lipGlow=smoothstep(.012,.29,micro.y);
    float lower=smoothstep(.34,.486,uv.y)*(1.-smoothstep(.492,.618,uv.y));
    float upper=1.-smoothstep(.198,.38,uv.y);
    c+=lipGlow*(vec3(.053,.009,.012)*lower+vec3(.207,.167,.144)*upper);
    c*=1.-.089*micro.z;
    // The contact seam receives bounced vermilion at closure. Opening
    // the mouth reveals the original cavity and tooth row again.
    float seal=1.-smoothstep(.01,.131,micro.y);
    vec3 contact=vec3(.473,.095,.067)+vec3(.045,.035,.023)*exp(-square(p.x/.00162));
    contact=mix(contact,vec3(.78,.421,.345),smoothstep(.00742,.01065,abs(p.x)));
    c=mix(c,contact*mix(vec3(1.),key,.21),seal*.953);
    if(rig>0)N=mix(N,normalize(mix(N,W-.175*gate[1],.39+.54*seal)),palette38.z);
  }
  if(eye){
    c+=micro.x*.021*base;
  }
  // Balance the cool fill of the bay against warm paper lanterns.
  if(cheek||eye)c*=vec3(1.165,1.108,1.124);
  if(kind==21){
    float corner=smoothstep(.024,.061,abs(p.x));
    float upper=smoothstep(1.559,1.573,p.y);
    c+=vec3(.219,.221,.214)*(1.-.44*corner)*(1.-.627*upper);
  }
  if(kind==44||kind==56){
    float tail=smoothstep(.048,.069,abs(p.x));
    c+=vec3(.013,.004,.002)*tail;
    c=mix(c,c*vec3(.735,.791,.859),.625*(1.-tail));
  }
  if(kind==41){
    c*=vec3(1.023,1.139,1.497);
    float amber=smoothstep(1.555,1.57,p.y)*(1.-smoothstep(1.57,1.578,p.y));
    c+=amber*base*vec3(.111,.065,.108);
    c+=vec3(.128,.098,.085)*(1.-smoothstep(1.554,1.563,p.y));
  }
  if(kind==42)c*=vec3(.927,.863,.86);
  if(kind==41)c*=vec3(.803,.868,.926);
  if(kind==43)c*=.68;
  if(hair)c*=vec3(1.296,1.218,1.159);
  if(v29){
    int part29=int(floor(weaveInfo.x+.5));
    float shadeKey=silkShadow(ws,N);
    float vis=clamp(weaveInfo.y,0.,1.);
    if(couture && supportUV.x>0.){
      float clear=0.;
      if(part29==18)clear=1.-smoothstep(.152,.187,uv.y);
      if(part29==33)clear=(1.-smoothstep(.47,.55,uv.y))*.935;
      if(part29==12||part29==15)clear=(1.-smoothstep(.214,.313,uv.y))*.928;
      if(part29==188||part29==198)clear=.855;
      if(part29==142)clear=(1.-smoothstep(.059,.136,uv.y))*.477;
      if(part29==151)clear=(1.-smoothstep(.085,.193,uv.y))*.354;
      if(part29==62)clear=(1.-smoothstep(.053,.162,uv.y))*.758;
      if(part29==78||part29==81)clear=.799;
      float seat33=texture(impression,supportUV).r;
      vis=mix(vis,.998,clear)*(1.-seat33*.372);
    }
    float edge=pow(sat(1.-k),2.45);
    float window29=sat(dot(N,L)*.73+.27);
    vec3 localN=normalize(cross(dFdx(p),dFdy(p))+vec3(1.e-15));
    bool satin=kind==4||kind==73;
    bool nappa=kind==82||kind==74||kind==28||kind==34;
    bool whiteCloth=kind==70||kind==71||kind==2;
    bool redThread=kind==78||kind==75||kind==6;
    bool stitch=kind==80||kind==79||kind==36;
    bool tassel=kind==85||kind==33;
    bool braid=kind==81||kind==35;
    if(satin||nappa||whiteCloth||kind==72||redThread||tassel||braid||stitch){
      float yarn=satin29(p,localN,nappa?.675:1.06);
      float slubs=satin29(p+vec3(0.,0.,.0036),localN,nappa?1.5:2.34);
      float grain29=(couture&&kind>=70?.135:1.)*(.121*yarn+.042*slubs);
      vec3 textile=base;
      float strength=.68;
      if(whiteCloth){
        // Use a pearl fold over a neutral champagne ground. A warm core
        // remains visible when the organza turns away from the window.
        vec3 dye29=kind==71?vec3(.933,.786,.692):vec3(.969,.85,.782);
        float sourceDepth=clamp((base.r-.75)*.42,-.115,.122);
        textile=mix(dye29,base,.22)+sourceDepth;
        if(collarCloth)textile*=vec3(1.074,1.024,.995);
        if(part29==62)textile*=vec3(.926,.90,.883);
        strength=.74;
      }
      if(kind==72)textile=mix(vec3(.562,.348,.308),base,.29);
      if(nappa){
        if(kind==82)textile=mix(vec3(.912,.757,.663),base,couture?.127:.31);
        if(kind==74)textile=vec3(.092,.048,.033)+.64*base;
        if(kind==28||kind==34)textile=mix(vec3(.113,.052,.036),base,.54);
        grain29*=.61;
      }
      if(satin){
        textile=mix(vec3(.103,.054,.043),base,.614);
        if(part29==47)textile*=1.19;
        strength=.61;
      }
      if(redThread){
        textile=base*vec3(1.255,1.35,1.24)+vec3(.076,.013,.008);
        if(kind==78)textile+=vec3(.088,.018,.006);
        strength=.46;
      }
      if(braid){
        textile=mix(base,vec3(.145,.051,.028),.45);
        if(part29==181||part29==191||part29==190||part29==200)
          textile+=vec3(.113,.054,.032);
        if(part29==82||part29==87)textile*=.514;
        strength=.61;
      }
      if(tassel){
        textile=mix(base,vec3(.948,.582,.314),.61);
        grain29+=.082*thread29(uv.x*18.);
        strength=.49;
      }
      if(stitch){
        textile=mix(base,kind==80?vec3(.96,.809,.658):vec3(.765,.484,.282),.295);
        strength=.517;
      }
      float lift=.5+.5*N.y;
      float soft=.23+.135*lift+.624*window29+.113*f+.068*k;
      vec3 fill29=vec3(1.,.912,.92)*soft+vec3(.09,.071,.089)*sat(dot(N,R));
      fill29+=vec3(.112,.101,.127)*sat(.14-N.x)*(.65+.35*lift);
      fill29+=vec3(.062,.027,.013)*sat(-N.y);
      float crease=1.-vis;
      vec3 cavity29=1.-strength*crease*vec3(.91,1.053,1.095);
      float spec29=lobe(N,L,nappa?.35:.56);
      float rim29=sat(dot(N,R));
      float grazing=(satin?.088:(redThread?.136:.114))*(.49+.51*window29);
      float gloss=nappa?.068:(satin?.029:(tassel?.152:(kind==78?.094:.041)));
      vec3 light29=vec3(1.,.881,.725)*(spec29*gloss+edge*grazing);
      light29+=vec3(1.,.887,.842)*rim29*rim29*(satin?.042:.089);
      if(satin)light29+=vec3(.032,.023,.021)*pow(sat(1.-abs(N.y-.32)),4.);
      if(part29==56)textile*=vec3(1.02,.893,.858);
      if(satin||nappa&&kind==74)textile*=vec3(.845,.873,.885);
      if(whiteCloth){
        float concave=pow(sat(.96-.75*k-.2*N.y),1.41);
        float batiste=(part29==142||part29==12||part29==15)?1.:.69;
        fill29*=1.-vec3(.346,.385,.43)*concave*batiste;
        if(part29==142||part29==12||part29==15){
          fill29*=vec3(1.04,1.02,1.);
          float hem29=1.-smoothstep(.0,.035,uv.y);
          light29+=vec3(.076,.063,.056)*hem29;
        }
      }
      if(part29==62||part29==64){
         float edgeLift=smoothstep(.05,.82,abs(N.y));
         fill29*=vec3(.867,.795,.747)+.111*edgeLift;
      }
      float fold29=pow(sat(.41-.51*N.x+.34*N.y),1.87);
      light29+=vec3(.084,.071,.062)*fold29;
      c=(textile*fill29*(1.+grain29)+light29*(1.+grain29*2.))*cavity29;
      if(shoulder31&&part29==33&&!gl_FrontFacing) c+=textile*vec3(.226,.171,.129)*(.78+.22*vis);
    }
    if(kind==7||kind==8||kind==76||kind==77||kind==19){
      c=brass29(base,N,L,R,vis,kind==76?.29:.87);
      if(kind==19)c=mix(c,vec3(1.27,.945,.63)*(.65+.44*window29),.54);
      if(kind==8)c+=vec3(.091,.072,.024);
    }
    if(kind==24||kind==83||kind==84){
      // Warm enamel over a dark stamped base, thin clear coat on the crest.
      float shade29=pow(sat(dot(N,R)),2.);
      float shine29=.294*lobe(N,L,.309)+.629*lobe(N,L,.134);
      vec3 orange=base*vec3(1.17,1.138,1.045)+vec3(.113,.025,.009);
      c=orange*(.247+.653*window29+.09*f+.082*k);
      c+=vec3(.985,.591,.339)*(shine29+.096*edge+.168*shade29);
      c+=vec3(.179,.074,.035)*lobe(N,F,.225);
      if(part29==24||part29==216||part29==237||part29==249){
        float polar=abs(sin(uv.x*6.28318));
        float top=1.-smoothstep(.08,.335,abs(uv.x-.25));
        float loom=.45*thread29(uv.x*13.)+.25*thread29(uv.x*7.);
        float born=1.-smoothstep(.46,.854,uv.y);
        float roll=smoothstep(.06,.51,polar)*(.6+.4*born);
        float edge29=(1.-smoothstep(.06,.19,abs(uv.x-.107)))*exp(-square((uv.y-.26)/.215));
        float flake=exp(-square((uv.x-.162)/.025)-square((uv.y-.248)/.094));
        c*=mix(vec3(.451,.243,.179),vec3(1.02,.94,.864),roll);
        c*=vec3(1.)+.09*loom;
        c+=vec3(.194,.087,.043)*top*born;
        c+=vec3(1.,.73,.454)*(.23*edge29+flake*.735)*(.34+.66*window29);
      }
      c*=vec3(1.)-vec3(.55,.69,.763)*(1.-vis);
    }
    if(satin||nappa||whiteCloth||kind==72||redThread||tassel||braid||stitch||kind==24||kind>=76&&kind<85||kind==8||kind==7||kind==19){
      float freq=satin?.266:(nappa?.318:(whiteCloth?.33:.306));
      if(couture&&kind>=70&&kind!=76&&kind!=77)freq*=whiteCloth?.572:.74;
      c*=1.-freq*shadeKey*vec3(.898,1.163,1.13);
    }
      // V33. The loom follows the two material axes of the pattern, even in motion.
      if(couture && kind>=70 && part29!=4 && part29!=5){
        bool flounce=kind==71, weft=kind==70, inner33=part29==62||kind==72;
        bool faille33=flounce||weft||kind==72;
        bool ribbon33=(kind==73||kind==75)&&part29!=34&&part29!=262;
        bool calf33=kind==74||kind==82;
        bool petal33=(part29==166||part29==259)&&loom.x>=-.1;
        bool hasMap33=faille33||ribbon33||calf33||petal33||kind==85;
        int tile33=weft?0:(flounce?1:(ribbon33?2:(calf33?3:(petal33?4:5))));
        vec2 dx33=dFdx(loom),dy33=dFdy(loom);
        vec3 px33=dFdx(ws),py33=dFdy(ws);
        vec3 tay=px33*dy33.y-py33*dx33.y;
        vec3 tax=py33*dx33.x-px33*dy33.x;
        // A signed frame also works on mirrored panels. The normal is face-forward.
        float orient=sign(dx33.x*dy33.y-dx33.y*dy33.x);
        vec3 A33=tay-N*dot(N,tay),B33=tax-N*dot(N,tax);
        A33*=orient*inversesqrt(max(dot(A33,A33),1.e-23));
        B33*=orient*inversesqrt(max(dot(B33,B33),1.e-23));
        vec4 plate33=textureGrad(needle33,vec3(loom,float(tile33)),dx33,dy33)-.5;
        float fibre=hasMap33?plate33.b:0.;
        vec3 delta33=plate33.x*A33-plate33.y*B33;
        float scale33=petal33?.912:(calf33?.628:(ribbon33?.735:.46));
        vec3 warpN=normalize(N+delta33*scale33);
        float directional33=dot(warpN,L)-dot(N,L);
        float lit33=.5+.5*dot(N,L);
        vec3 H33=normalize(W+L);
        float V33=sat(dot(warpN,H33));
        float haze33=pow(1.-sat(dot(N,W)),2.54);
        if(faille33){
          // Neutral silk in the window and cool bounce inside the turned hems.
          vec3 bias33=flounce?vec3(1.069,1.121,1.158):vec3(1.023,1.096,1.126);
          if(part29==62)bias33=vec3(1.03,1.082,1.091);
          if(kind==72)bias33=vec3(.846,.915,.995);
          c*=bias33;
          float fres=pow(V33,flounce?11.:18.);
          float return33=pow(sat(1.-abs(dot(B33,H33))),4.);
          c*=1.+.947*fibre+.38*directional33;
          float gloss33=(fres*(.56+.44*return33)+.33*haze33)*(flounce?.108:.078);
          vec3 back33=vec3(.038,.042,.069)*(1.-lit33);
          if(kind==72)back33*=.38;
          c+=(vec3(1.,.935,.856)*gloss33+back33)*(.36+.64*vis)*(1.-.67*shadeKey);
          if(flounce||part29==62){
            float seam33=1.-smoothstep(.006,.047,uv.y);
            c+=vec3(.065,.06,.047)*seam33*(.31+.69*lit33);
          }
          float valley33=min(depth33,0.);
          c*=1.+.055*(lit33-.66);
          float ecru33=(part29==142||part29==151||part29==12||part29==15)?.165:.074;
          float pulse33=inner33?.29:ecru33;
          c*=1.+pulse33*(.46*depth33+.78*valley33);
          if(inner33){
             // Occlusion at mounting seam, lighter where the ribbon rolls out.
             c*=1.-.36*smoothstep(.045,.317,uv.y);
             c+=vec3(.058,.043,.044)*max(depth33,0.)*sat(dot(N,W));
          }
          if(part29==18)c*=1.+.07*valley33;
          if(part29==142)c*=vec3(1.005,.988,.961);
          if(part29==151)c*=vec3(1.073,1.052,1.01);
        }
        if(part29==262||part29==34){
          c*=vec3(.883,.884,.934)*(1.+.074*thread29(uv.y*24.));
          c+=vec3(.026,.017,.011)*pow(sat(dot(N,H33)),14.);
        }
        if(ribbon33){
          // Jacquard. The floating weft reverses inside each medallion.
          float fig=smoothstep(.008,.148,fibre-.376*plate33.a);
          float line33=dot(mix(B33,A33,fig),H33);
          float rake33=exp(-16.*line33*line33)*pow(V33,5.);
          float bronze=pow(V33,21.)*(.21+.79*fig);
          c*=kind==75?vec3(1.002,.84,.727):vec3(.859,.826,.918);
          c*=1.+1.09*fibre+.485*directional33;
          vec3 silk33=kind==75?vec3(1.,.43,.13):vec3(1.,.71,.492);
          c+=silk33*((.022+.062*fig)*rake33+.062*bronze+.026*haze33+.031*fig)*(.39+.61*vis)*(1.-.39*shadeKey);
        }
        if(calf33){
          float counter=pow(V33,clamp(31.+plate33.a*114.,14.,56.));
          float quiet33=pow(V33,7.);
          c*=kind==82?vec3(1.01,1.079,1.116):vec3(.816,.781,.829);
          c*=1.+(kind==82?.86:1.27)*fibre+.354*directional33;
          float polish=(.026*quiet33+.038*counter+.018*haze33)*(.22+.78*lit33);
          c+=vec3(1.,.814,.705)*(polish-.037*plate33.a)*(.45+.55*vis);
        }
        if(petal33){
          // Two fans crossing a recessed midrib. Fade the thread map with mip level.
          float fan33=loom.y*19.-abs(loom.x-.5)*4.07+sin(loom.y*6.283)*.31;
          float bars33=thread29(fan33)+.25*thread29(fan33*2.);
          float s33=smoothstep(.427,.573,loom.x);
          float ridge33=abs(loom.x-.5)*2.;
          vec3 stitch33=normalize(A33*.812+B33*mix(-.547,.547,s33)+1.e-6);
          float sil33=pow(sat(1.-square(dot(stitch33,H33))),12.)*pow(V33,4.);
          float grad33=.32+.68*sin(3.141593*clamp(loom.y,.0,1.));
          float trough33=smoothstep(.0,.137,ridge33)*(1.-smoothstep(.61,.995,ridge33));
          c*=vec3(.941,.818,.705)*(.824+.23*trough33+.14*grad33);
          c*=1.+1.33*fibre+.75*directional33+.202*bars33;
          c*=mix(vec3(.97,.713,.58),vec3(1.,1.21,1.32),.5+.5*loom.y);
          c*=.91+.162*s33;
          c*=vec3(.99,.864,.836);
          c+=vec3(.263,.101,.025)*(.142+sil33*.664+.31*pow(V33,13.))*(.45+.55*trough33)*(.45+.55*grad33);
        }else if(kind==78){
          c*=vec3(.936,.842,.804);
          if(part29==165||part29==261)c+=vec3(.092,.038,.009)*(.58+lit33);
        }
        if(kind==80||kind==79){
          if(part29>=276&&part29<=280){
            c*=vec3(1.055,1.093,1.106);
            c+=vec3(.081,.068,.033)*pow(sat(dot(N,H33)),7.);
          }else c*=vec3(1.055,1.112,1.102);
        }
        if(kind==81){
          c*=vec3(.922,.8,.796);
          float ply=thread29(uv.x*3.+uv.y*24.);
          c*=1.+.103*ply;
          c+=vec3(.067,.041,.027)*lobe(N,L,.282);
        }
        if(kind==85)c*=1.+1.04*fibre+.456*directional33;
        if(part29>=288 && part29<=294){
          // Dark, densely woven face. Reduce the satin's white glaze in folds.
          if(kind==73)c*=vec3(.623,.637,.715);
          if(kind==75)c*=vec3(.925,.914,.932);
          if(kind==79)c=c*vec3(.904,.837,.689)+vec3(.030,.014,.001)*lit33;
          if(kind==78)c*=vec3(1.038,.944,.807);
          if(!gl_FrontFacing)c*=.774;
        }
        if(part29==156){
          float glow33=uv.y;
          float shards33=.5+.5*cos(62.831853*uv.x);
          c*=vec3(.846,.658,.557)+vec3(.086,.054,.017)*shards33+.192*smoothstep(.18,.86,glow33);
          c+=vec3(.407,.143,.029)*pow(lit33,3.)*smoothstep(.47,.86,uv.y);
          c+=vec3(.47,.334,.171)*lobe(N,F,.109);
        }
        if(kind==76||kind==77){
          if(part29==281)c=c*.244+vec3(.097,.036,.008);
          else if(part29==282)c=c*vec3(1.15,1.27,1.28)+vec3(.14,.079,.02);
          else if(part29==36||part29==37)c*=vec3(.73,.649,.523);
          else c=c*vec3(.989,1.03,1.018)+vec3(.025,.011,.003);
        }
      }

    if(edition30&&kind>=51&&kind<=55){
      float sheen=smoothstep(.43,1.,sat(dot(N,F)));
      if(kind==51||kind==55)c=mix(c,c*vec3(1.01,1.105,1.073)+vec3(.071,.055,.043)*sheen,.72);
      if(kind==52||kind==54)c=mix(c,vec3(.934,.619,.488),.22);
    }
    if(kind==50||kind==15||kind==51||kind==55)c*=1.-vec3(.176,.27,.26)*shadeKey;
    if(hair)c*=1.-vec3(.13,.192,.21)*shadeKey;
    if((part29==136||part29==139||part29==137||part29==140)&&p.y<1.507){
      float spot29=pow(sat(dot(N,normalize(W+vec3(-.27,.29,.0)))),14.);
      float edge29=pow(sat(dot(N,normalize(W+vec3(.91,.05,0.)))),12.);
      vec3 pearl29=vec3(.366,.123,.033)+.55*vec3(1.,.676,.375)*window29*window29;
      pearl29+=vec3(1.,.968,.804)*(1.09*spot29+.48*edge29);
      c=mix(c,pearl29,.716);
    }
    if(kind==41){
      vec2 eye29=vec2((abs(p.x)-.03628)/.0113,(p.y-1.5674)/.0126);
      float radius=length(eye29);
      float limbus=1.-smoothstep(.831,1.,radius);
      float pupil=smoothstep(.246,.483,length(eye29*vec2(1.39,.91)));
      float lower=exp(-square((eye29.y+.68)*2.68)-square(eye29.x*.97));
      float band=smoothstep(.23,.47,radius)*(1.-smoothstep(.67,.88,radius));
      float angle=atan(eye29.y,eye29.x);
      float fleck=thread29(angle*14.48+.38*radius)*.31+thread29(angle*8.27-1.352*radius)*.19;
      vec3 light29=vec3(.672,.228,.021)*lower+vec3(.196,.049,.003)*band;
      c=c*vec3(1.064,1.059,.767)+light29*(.77+fleck)*limbus*pupil;
      float ray29=thread29(angle*6.525+.321*radius);
      float flash=exp(-square(eye29.x*4.15)-square((eye29.y+.84)*12.22));
      c+=vec3(.17,.092,.022)*lower*lower*limbus*pupil;
      c+=vec3(.694,.452,.213)*flash+vec3(.087,.062,.012)*ray29*lower;
      // Uneven amber rays under the cornea. Angular and radial
      // frequencies attenuate as the eye recedes into the frame.
      float speck29=thread29(angle*3.342+radius*1.7)*thread29(angle*1.59-radius*2.4);
      float halo29=smoothstep(.32,.63,radius)*(1.-smoothstep(.74,.94,radius));
      float dust29=pow(max(0.,speck29+.17*ray29),2.)*halo29;
      float catch29=exp(-square((eye29.x+.335)*23.)-square((eye29.y+.546)*15.));
      float seed29=exp(-square((eye29.x-.29)*16.)-square((eye29.y+.317)*21.));
      float sun29=exp(-square((abs(eye29.x)-.402)*8.)-square((eye29.y+.665)*16.));
      c*=vec3(1.0,.819,.825)*(.79+.21*limbus);
      c+=vec3(.41,.191,.055)*dust29*(1.-smoothstep(.08,.67,eye29.y));
      c+=vec3(.918,.732,.485)*(catch29+.47*seed29+.33*sun29);
      c+=vec3(.015,.004,.003);
      c+=vec3(.061,.041,.023)*pupil*limbus*smoothstep(-.07,.51,eye29.y);
    }
    if(kind==44||kind==56)c*=vec3(.883,.821,.771);
    if(kind==42)c*=vec3(1.18,1.193,1.11);
    if(kind==43)c*=vec3(1.37,1.303,1.112);
    if(cheek||kind==15||kind==50){
      float skin=cheek?1.:.8;
      c=mix(c,c*vec3(1.025,1.045,1.02)+vec3(.018,.013,.004),skin);
      if(cheek){
        float soft29=smoothstep(.05,.081,p.z);
        float chin29=exp(-square((p.y-1.515)/.031)-square(p.x/.035));
        float cheek29=exp(-square((abs(p.x)-.039)/.026)-square((p.y-1.539)/.012));
        c+=vec3(.003,.017,.01)*cheek29;
        c+=vec3(.012,.018,.014)*chin29*soft29;
        float edge29=exp(-square(p.x/.0032)-square((p.y-1.5096)/.00050));
        c+=vec3(.151,.122,.094)*soft29*edge29*(1.-smoothstep(.012,.134,micro.y));
      }
      if(kind==50){
        float turn=pow(sat(.93-.87*k),1.27);
        c*=1.-vec3(.101,.145,.167)*turn;
        c+=vec3(.05,.048,.044)*pow(sat(dot(N,F)),3.);
        if(edition30)c=c*vec3(1.002,1.037,1.053)+vec3(.012,.012,.016)*smoothstep(-.1,.76,k);
      }
      if(cheek){
        float sideCast=smoothstep(.027,.071,abs(p.x));
        float grip=exp(-square((p.y-1.562)/.039));
        c*=1.-vec3(.067,.09,.113)*sideCast*grip;
        float orbital=exp(-square((abs(p.x)-.038)/.023)-square((p.y-1.578)/.011));
        c*=1.-vec3(.07,.153,.167)*orbital;
        float reflected=exp(-square((p.y-1.514)/.022))*exp(-square((abs(p.x)-.032)/.023));
        c+=vec3(.058,.019,.004)*reflected;
      }
      if(kind==15&&part29==126){
        c=mix(c,vec3(.883,.538,.393),.295);
        c*=1.-vec3(.235,.273,.26)*smoothstep(1.451,1.501,p.y);
      }
    }
  }
  vec3 paint=c;
  c=mix(c,onSet(c,N,W,ws,occ,face||vault,hair,eye,metal),palette38.z);
  if(rig==3&&kind>=50&&kind<=55&&mantle.z>0.){
    // Intersect the incoming moonlight with the folded wing in its own
    // coordinate frame. The shadow falls away as the fingertips open.
    vec3 from=(ws-dart[3].xyz)*mat3(dart);
    vec3 ray=R*mat3(dart);
    float reach=(.037-from.y)/max(.1,ray.y);
    vec2 hit=from.xz+ray.xz*reach;
    float feather=.008+.11*abs(reach);
    float halfWing=(.114-hit.y)*.38;
    float covers=(1.-smoothstep(-feather,feather,abs(hit.x)-halfWing))*
                 smoothstep(-.084-feather,-.084+feather,hit.y);
    covers*=smoothstep(.06,.47,ray.y)*smoothstep(-.012,.016,reach)*(1.-smoothstep(.076,.219,reach));
    // Keep the cool edge, but preserve the ink and warm halftones when
    // the hand comes between the lens and the moon.
    float exposure=smoothstep(1.26,1.50,ws.y);
    vec3 scatter=paint*vec3(.592,.568,.704);
    c=mix(c,scatter,.39*exposure+.37*covers);
    c*=1.-covers*vec3(.23,.33,.295);
  }
  if(softHair>0.){
    float line=1.-smoothstep(.075,.452,dot(lockNormal,W));
    float overlap=line*(.3+.7*smoothstep(.28,.71,k));
    c*=1.-softHair*(vec3(.33,.43,.414)*overlap+vec3(.47,.533,.512)*insideHair);
    float inside=insideHair*(1.-smoothstep(-.041,.029,p.z));
    c*=1.-inside*vec3(.703,.836,.836);
    if(kind==11){
      float sideP=smoothstep(.054,.091,abs(p.x))*smoothstep(.018,.072,p.z);
      float upper=smoothstep(1.51,1.59,p.y);
      float lift=pow(sat(dot(N,normalize(vec3(-.792,.358,.48)))),8.);
      float seamLight=pow(sat(dot(N,normalize(vec3(.585,.3,.75)))),5.);
      float arc=exp(-square((p.y-1.641)/.0215));
      float shadeBreak=1.-smoothstep(.61,.87,ao);
      float silver=pow(clamp(.66+.43*(ink.r-.59)+.25*sin(uv.x*236.)*(1.-smoothstep(.3,2.55,fwidth(uv.x*236.))),0.,1.),4.);
      c*=1.-vec3(.136,.182,.161)*seamLight*upper;
      c*=1.-vec3(.05,.148,.181)*arc*upper;
      float wing=smoothstep(.023,.043,abs(p.x))*(1.-smoothstep(.051,.076,abs(p.x)))*smoothstep(.046,.079,p.z);
      c*=1.-wing*upper*vec3(.115,.194,.208);
      float fore=(1.-smoothstep(.015,.036,abs(p.x)))*smoothstep(.049,.077,p.z);
      c*=1.+fore*upper*vec3(.045,.047,.029);
      float tips=(1.-smoothstep(1.549,1.608,p.y))*smoothstep(1.448,1.512,p.y);
      c*=1.-sideP*tips*vec3(.06,.085,.13);
      c+=key*vec3(.597,.253,.137)*sideP*(.13+.87*lift)*(.45+.81*silver)*(.6+.4*upper)*(1.-.8*shadeBreak);
    }
  }
  if(kind==42)c*=mix(vec3(1.),vec3(1.46,1.44,1.51),palette38.z);
  if(v29&&rig==4){
    float moonCloth29=cloth?.347:(face?.267:(hair?.137:.109));
    moonCloth29*=palette38.z;
    c=mix(c,paint*vec3(.935,.813,.757),moonCloth29);
    c*=mix(vec3(1.),vec3(1.,.974,.863),moonCloth29*1.96);
  }
  if(v29&&hair){
    // Keep dark fibre boundaries warm even in the shade of the shoulders.
    float edgeLift29=(1.-smoothstep(.12,.47,c.r))*(1.-.88*insideHair);
    c+=edgeLift29*vec3(.051,.0095,.0035);
    float trace29=pow(1.-sat(dot(W,lockNormal)),3.7);
    float cone29=smoothstep(.0,.94,dot(N,normalize(cross(W,V)+vec3(0.,.37,0.))));
    c+=vec3(.784,.568,.313)*trace29*cone29*smoothstep(.627,.985,ao)*(.25+.61*smoothstep(1.12,1.57,p.y))*(1.-insideHair);
    if(edition30){
      // Copper reflected off the shoulders reaches the interior drape.
      float neck=(1.-smoothstep(1.47,1.563,p.y))*smoothstep(1.26,1.381,p.y);
      float strand=.58+.19*thread29(uv.x*19.7+uv.y*.11)+.23*thread29(uv.x*9.4-uv.y*.63);
      float rim=neck*(1.-smoothstep(.06,.42,c.r))*smoothstep(.08,.74,W.z);
      c+=vec3(.195,.045,.016)*rim*(.47+strand)*(.58+.42*smoothstep(.015,.1,abs(p.x)));
    }
    // Separate the fine copper edge from the diffuse orange fill.
    float crown29=smoothstep(1.421,1.61,p.y);
    float flyaway29=smoothstep(.082,.12,-p.x)*smoothstep(1.406,1.523,p.y);
    float comb29=.53+.25*thread29(uv.x*8.71+sin(uv.y*5.307)*.245)+.22*thread29(uv.x*19.7+uv.y*.61);
    vec3 left29=normalize(cross(W,V)+.18*V+.218*W);
    vec3 scalp29=normalize(vec3(p.x,max(-.026,p.y-1.596),p.z+.006)+vec3(1.e-6));
    float outer29=smoothstep(.012,.096,abs(p.x))*crown29;
    float root29=smoothstep(1.652,1.715,p.y);
    float outerArc29=smoothstep(.42,.92,dot(scalp29,normalize(vec3(-.97,.32,.03))))*crown29;
    float recess29=max(root29*(1.-outer29),smoothstep(.025,.082,p.z)*(1.-outer29)*.58);
    float key29=pow(sat(dot(N,left29)),10.7);
    float scatter29=pow(sat(dot(lockNormal,normalize(left29+.27*W))),24.);
    float clear29=smoothstep(.152,.907,ao)*(1.-.85*insideHair);
    float plane29=smoothstep(.11,.93,max(lockNormal.z,0.));
    float stripe29=.5+.5*thread29(uv.x*10.62+.314*sin(uv.y*4.656+5.031*uv.x));
    float bright29=pow(sat(.47+.67*comb29),3.);
    float base29=clamp(.678+.396*stripe29+.128*comb29,.54,1.11);
    c*=mix(vec3(.91,.797,.779),vec3(.934,.750,.746),crown29);
    c*=.65+.35*base29;
    float threadLit29=pow(stripe29,3.6);
    float width29=pow(sat(.11+comb29),4.);
    c+=vec3(1.01,.643,.397)*(key29*(.068+1.06*bright29)+scatter29*(.054+1.58*width29))*(.31+.75*crown29)*clear29*(1.-.88*recess29);
    c+=vec3(.915,.313,.104)*flyaway29*(.238+.66*trace29+.52*key29);
    c+=vec3(1.04,.742,.55)*plane29*scatter29*threadLit29*crown29*1.44*(1.-recess29);
    // Preserve orange in the shadowed parting and allow only the outermost
    // exposed fibres to scatter the soft-box reflection as warm white.
    float gloss29=smoothstep(.84,1.87,c.r);
    c*=1.-(.126+.49*recess29)*gloss29*vec3(.72,1.,1.036);
    c*=mix(1.,.741+.385*stripe29+.159*(comb29-.55),outerArc29);
    c+=vec3(1.13,1.036,.824)*outerArc29*pow(sat(dot(N,left29)+.054),3.6)*clear29*(.087+2.3*threadLit29*width29);
    c*=mix(vec3(1.009,.932,.909),vec3(1.),palette38.z);
  }
  if(kind==86){
    // Opaque fitting jersey, matte on the joints. The pigment belongs to
    // the surface in rest coordinates and travels with the articulation.
    vec3 fibre=ink;
    float knit=dot(p,vec3(1.,.118,.804))*283.;
    float fine=sin(6.283*knit)*(1.-smoothstep(.072,.493,fwidth(knit)));
    float skirtWrap=sat((dot(N,L)+.29)/1.29);
    vec3 shadeK=key*(.045+.68*skirtWrap)+sky*(.397+.22*sat(dot(N,F)))+vec3(.117,.082,.067);
    c=fibre*shadeK*(1.+.017*fine)*(1.-.39*shade);
    c+=fibre*rim*(.054+.213*sat(dot(N,R)))*pow(1.-sat(dot(N,W)),2.5);
    c+=vec3(.048,.032,.029)*pow(sat(dot(N,normalize(W+L))),17.)*(1.-shade);
  }
  if(revision34&&kind==11){
    // Use rest UV for fine colour and world tangent for a wide, moving softbox.
    // Retain split tips and edge transparency through real, tapered geometry.
    bool blade=loom.x< -10.;
    float brow34=smoothstep(1.468,1.577,p.y)*smoothstep(.014,.077,p.z);
    float long34=(1.-smoothstep(1.414,1.595,p.y))*smoothstep(.068,.134,p.z);
    float strip34=smoothstep(-.068,.049,p.z);
    float amp34=.038+.008*brow34+.009*long34+.006*silk42;
    float u34=uv.x+.0047*sin(uv.y*9.3+uv.x*24.)+.0021*cos(uv.y*11.2+uv.x*50.);
    float t34=thread29(33.57*u34+uv.y*.283);
    float t2=thread29(78.1*u34+.212*sin(7.7*uv.y));
    float t3=thread29(111.31*u34-uv.y*.096);
    float threads=1.04*t34+.74*t2+.62*t3;
    c*=vec3(.967,.949,.926)+amp34*vec3(.85,1.25,1.37)*threads;
    float v34=p.y+.041*abs(p.x)+.0065*sin(p.x*42.+.31)+.015*(p.z-.065);
    float a34=exp(-square((v34-1.649)/.031));
    float b34=exp(-square((v34-1.594)/.014));
    float bias34=.52+.48*smoothstep(-.115,.002,-p.x);
    float gate34=bias34*sat((dot(N,L)+.42)*.92)*smoothstep(.39,.811,ao);
    vec3 ax34=normalize(combT+vec3(.00001));
    float tglow=exp(-square((dot(ax34,normalize(L+W))-.168)*5.55));
    float gleam=.068+.68*tglow+.31*a34+.129*b34;
    float h34=sat(.425+.73*threads);
    c+=vec3(1.03,.684,.465)*(.048+.028*strip34)*gleam*gate34*h34*h34;
    float glint34=sat(.54+threads*.198);
    float stroke34=(.52+.48*glint34)*a34*(.31+.69*brow34)*gate34;
    c+=vec3(1.13,.754,.491)*stroke34*(.089+.036*strip34);
    c+=vec3(.396,.155,.111)*exp(-square((v34-1.683)/.048))*gate34*brow34*.14;
    float band34=smoothstep(1.518,1.614,p.y)*smoothstep(.043,.09,p.z);
    float lean34=.012*sin(p.x*24.+.58)+.007*sin(p.x*55.+.912);
    float mid34=p.y+lean34+.027*abs(p.x)+.004*cos(p.z*121.);
    float halo34=exp(-square((mid34-1.658)/.024));
    float veil34=exp(-square((mid34-1.673)/.014))*.44;
    float satin34=(.53+.47*sat(dot(N,L)))*(.374+.626*gate34)*band34;
    float silk34=sat(.47+.43*threads+.26*thread29(14.3*u34));
    c+=vec3(1.17,.868,.661)*(halo34+veil34)*(.058+.224*silk34)*satin34;
    c*=1.-.04*band34*(1.-halo34);
    if(blade){
      float q=sat((ink.g-.074)*6.7);
      c*=mix(vec3(.833,.804,.763),vec3(1.073,1.053,1.031),q);
      c+=vec3(1.12,.61,.321)*gate34*gleam*.125*q;
    }
  }

  // The rim and fill are evaluated on the skinned surface, in linear light.
  float glass38=pow(1.-sat(dot(N,W)),2.45);
  float key38=sat(.50+.50*dot(N,L));
  float edge38=glass38*smoothstep(.01,.84,dot(N,R)+.21);
  float fibre38=(kind>=11&&kind<=13)?1.08:.67;
  float direct38=mix(key38,key38*(1.-.56*shade),.72);
  vec3 unit38=vec3(1.);
  vec3 sun38=mix(vec3(.88,.813,.802),vec3(1.183,1.082,.922),direct38);
  vec3 apricot38=mix(vec3(.818,.773,.911),vec3(1.141,.961,.977),direct38);
  vec3 blue38=mix(vec3(.621,.735,1.028),vec3(.938,1.004,1.178),direct38);
  vec3 tint38=unit38+(sun38-unit38)*palette38.x+(apricot38-unit38)*palette38.y+(blue38-unit38)*palette38.z;
  vec3 shine38=vec3(1.,.708,.341)*palette38.x+vec3(1.,.511,.279)*palette38.y+vec3(.377,.704,1.24)*palette38.z;
  c=c*tint38+shine38*fibre38*edge38*.56;
  c+=palette38.z*(1.-glass38)*vec3(.023,.022,.033);
  if(nib39.w>.0001){
    vec3 ray39=nib39.xyz-ws;
    float d39=dot(ray39,ray39);
    float light39=(.031/(.029+d39))*(1.-smoothstep(.02,.186,d39));
    float half39=clamp(.46+.54*dot(N,ray39*inversesqrt(d39+.0001)),0.,1.);
    c+=hue39*light39*nib39.w*(.094+.85*half39)*(.493+.42*c);
  }
  // Rear lengths. The broad secondary reflection tracks the bent fibres.
  // Place slow variation in bind space so the tones travel with each lock.
  if(flow49 && rear42 && guide35==0){
    float down49=1.-smoothstep(1.299,1.534,p.y);
    float hem49=1.-smoothstep(.738,.881,p.y);
    float waist49=1.-smoothstep(.873,1.312,p.y);
    float frac49=p.x/(.126+.054*waist49-.025*hem49);
    float edge49=smoothstep(.38,1.35,abs(frac49));
    float ridge49=frac49+.065*sin(10.85*p.y+frac49*2.42)+.049*sin(6.42*p.y);
    float flowTone49=.49*sin(10.8*ridge49+.73)+.33*sin(21.38*ridge49+1.22)+.18*sin(29.5*ridge49-.67);
    vec3 T49=normalize(combT+vec3(.00001));
    float s49=dot(T49,normalize(L+W));
    float glow49=exp(-square((s49-.096-.08*flowTone49)*5.15));
    float gleam49=exp(-square((s49+.221-.038*flowTone49)*8.3));
    float root49=exp(-square((p.y-1.287+.053*frac49*frac49)/.155));
    float sheen49=(.09*glow49+.052*gleam49)*(.37+.63*key38)*(.54+.46*ao)*(.76+.24*flowTone49);
    float value49=1.-.198*edge49-.16*root49+.163*flowTone49-.164*hem49;
    // A wide, broken return over the lower convexity. Its centre slides with
    // the skinned tangent and stays soft even under the gallery's warm lamp.
    float roll49=exp(-square((p.y-.957-.078*s49-.052*frac49*frac49-.026*flowTone49)/.097));
    float arc49=exp(-square((p.y-1.179+.042*frac49+.097*s49-.014*flowTone49)/.088));
    float shade49=smoothstep(.72,1.59,abs(frac49));
    float fibres49=thread29(uv.x*6.7+.194*sin(uv.y*9.12))*.47+.53*thread29(uv.x*16.16+.132*sin(uv.y*6.45));
    value49*=.986-.096*shade49+.13*fibres49+.07*roll49-.086*arc49;
    sheen49+=(.042*roll49+.013*arc49)*(.54+.46*key38)*(.83+.47*flowTone49+.38*fibres49);
    vec3 fibre49=c*value49+vec3(1.,.48,.247)*sheen49*(1.-.62*edge49);
    c=mix(c,fibre49,down49);
  }

  vec3 color=film(c);
  if(guide35>0&&kind>=11&&kind<=13&&loom.y>30.5&&loom.y<34.5){
    float lum=dot(color,vec3(.299,.587,.114));
    vec3 tint=loom.y<31.5?vec3(.31,.61,.65):loom.y<32.5?vec3(.75,.409,.46):
      loom.y<33.5?vec3(.95,.561,.31):vec3(1.,.889,.578);
    if(guide35>1&&fall42&&secondary45>.5){
      tint=loom.y<31.5?vec3(.35,.85,.79):loom.y<32.5?vec3(.89,.63,.79):
           loom.y<33.5?vec3(1.,.75,.43):vec3(1.,.97,.87);
    }
    color=mix(color,tint*clamp(.38+1.17*lum,.43,1.40),.89*(1.-smoothstep(1.372,1.50,p.y)));
  }
  // Moon Flight grades character pixels separately from the sea and sky.
  frag=vec4(linearOut?pow(color,vec3(2.2)):color,1.);
  pilotMark=vec4(0.,1.,0.,1.);
}
`
