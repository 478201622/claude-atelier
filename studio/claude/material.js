import {setLight} from '../illumination.js'
// Atelier v27. The revised skin, mouth shapes and copper pigment are in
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
layout(std140) uniform JointPalette { mat4 deform[160]; };
centroid out vec3 n,p,ws,formN,combT;
centroid out vec3 ink;
centroid out float ao;
centroid out vec2 uv;
void main(){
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
layout(location=0) out vec4 frag;
layout(location=1) out vec4 pilotMark;
uniform vec3 eye,albedo,emission;
uniform float rough,metal;
uniform highp float handPaint,facePaint;
uniform mediump int kind;
uniform bool collarCloth,linearOut;
uniform vec3 rake,jewel,moonDir,portraitKey;
uniform vec4 lightCue,micro;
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
float hash1(vec2 p){vec3 p3=fract(p.xyx*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
  W=normalize(eye-ws);
  vec3 N=normalize(n);
  if(dot(N,W)<0.)N=-N;
  // Light the hair as a whole, preserving each strand's true normal for
  // fibre direction and fine contact lines. This never moves the geometry.
  vec3 lockNormal=N;
  float softHair=(kind>=11&&kind<=13)?(rig>0?.241+.75*hairPaint:.52):0.;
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
    float blend=.879+.083*crown-.16*tips-.037*fringe;
    N=normalize(mix(N,form,softHair*blend));
  }
  float k=sat(dot(N,W));
  vec3 L=normalize(rake),R=normalize(moonDir);
  vec3 T=normalize(vec3(-.87,.35,-.64));
  vec3 F=normalize(vec3(-.78,.62,.73));
  vec3 base=ink*albedo;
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
      float band=smoothstep(edge-1.22-.68*width,edge+1.43+.72*width,cut);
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
      float chinLine=smoothstep(36.,44.,.612*ax-y)*smoothstep(5.,20.,ax);
      float chinLight=exp(-square(x/13.)-square((y+30.)/6.));
      cel+=vec3(.058,.056,.049)*chinLight;
      float underside=1.-smoothstep(-.36,.12,tilt);
      float outline=smoothstep(.25,.82,chinLine+.24*contour);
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
      float wash=.683+.186*mouth*(1.-.39*backlit)+.032*brow+.087*shadow;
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
    if(rig==0){
      // The soft box spans the fringe. Fill and a warm rake trace only
      // the left silhouette, even when the head turns away from the key.
      float high=exp(-square((p.y-1.643+.016*abs(p.x))/.024));
      float catchLight=sat(dot(N,normalize(vec3(-.34,.23,.93))));
      c+=vec3(.211,.155,.087)*high*(.34+1.05*filament+.09*cut)*catchLight;
      c*=vec3(1.)+vec3(.16,.19,.212)*(-N.x)*(.4+.6*shoulder);
      float line=pow(sat(dot(N,normalize(vec3(-.91,.19,.25)))),6.);
      c+=vec3(.58,.233,.127)*line*(.43+.57*shoulder)*(.80+.97*filament);
    }
    float occluded=1.-smoothstep(.38,.92,a);
    float edge=1.-smoothstep(.13,.57,k);
    float roots=smoothstep(1.672,1.748,p.y);
    float underLock=1.-smoothstep(.30,.76,ink.r);
    // The interlock and Fresnel masks overlap along the comb. Bound the
    // combined shadow and return a little transmitted coral at the seam.
    float seam=max(.173*occluded,.167*edge)+.048*min(occluded,edge);
    c*=1.-seam-.077*roots-.062*underLock;
    c+=albedoFibre*vec3(.205,.123,.129)*(.97*occluded+.226*underLock);
    c+=vec3(.019,.004,.003)*edge*(.46+.54*occluded);
    c+=.027*vec3(1.,.41,.26)*pow(sat(ndl),4.)*mixAO;
    c*=mix(vec3(.948,.91,.935),vec3(1.048,1.063,1.071),smoothstep(.14,.62,albedoFibre.r));
    // Short-range visibility comes from tracing adjacent layers on the real
    // rest mesh. Modulate the specular as well as the diffuse in a crease.
    if(kind==11){
      float interleaf=1.-smoothstep(.17,1.,ao);
      c*=1.-vec3(.468,.610,.601)*interleaf;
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
    if(rig>0)N=normalize(mix(N,W-.175*gate[1],.39+.54*seal));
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
  vec3 paint=c;
  c=onSet(c,N,W,ws,occ,face||vault,hair,eye,metal);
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
  if(rig>0&&kind==42)c*=vec3(1.46,1.44,1.51);
  vec3 color=film(c);
  // Moon Flight grades character pixels separately from the sea and sky.
  frag=vec4(linearOut?pow(color,vec3(2.2)):color,1.);
  pilotMark=vec4(0.,1.,0.,1.);
}
`
