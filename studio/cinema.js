import {shader} from './pilot.js'
import {lettering,typeset} from './poem.js'

// Each set has a 16:9, 2880px Cycles plate. Keep a single WebGL2 context
// and the original anti-aliased transparent character pass. Read its resolved
// color on the GPU, then expose the two planes together, including on export.
const screen=`
out vec2 uv;
void main(){
  vec2 tri=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=tri;
  gl_Position=vec4(tri*2.-1.,0.,1.);
}
`

const lens=`
in vec2 uv;
uniform sampler2D scenery,player,subtitle;
uniform vec4 caption;
uniform vec4 ink; // opacity, mip, seconds within cue, second-layer effect
uniform vec4 crop;
uniform vec4 focus; // coc radius in plate pixels, view aspect, elapsed seconds, fade
uniform float rack;
uniform vec4 foot;  // Screen contact, projected inverse span, visibility
uniform mediump int scene;
uniform bool floorShot;
out vec4 result;
float sat(float x){return clamp(x,0.,1.);}
float power2(float x){return x*x;}
float peak(vec3 c){return max(c.r,max(c.g,c.b));}
float luminance(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
float noise21(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
float halo(vec2 q,vec2 size){q/=size;return exp(-dot(q,q));}

// Highlight-weighted disk with a mip footprint for the spaces between taps.
// The radius is measured on the original set, independent of device scale.
vec3 defocus(vec2 p,float radius) {
 vec2 px=1./vec2(textureSize(scenery,0));
 if(radius<1.4) return textureLod(scenery,p,0.).rgb;
 float level=max(0.,log2(radius*.56));
 vec2 stepper=vec2(1.,0.);
 vec4 sum=vec4(0.);
 for(int i=0;i<13;i++){
    vec2 delta=stepper*(sqrt((float(i)+.36)/13.)*radius)*px;
    vec3 c=textureLod(scenery,p+delta,level).rgb;
    float weight=.31+smoothstep(.47,1.,peak(c))*.54+power2(luminance(c));
    sum+=vec4(c*c*weight,weight);
    stepper=mat2(-.73737,.67549,-.67549,-.73737)*stepper;
 }
 return sqrt(sum.xyz/sum.w);
}

// A reflected thread of water moves only over the glazing, between mullions.
float shower(vec2 p,float t,float scale){
 vec2 q=vec2(p.x*1.778-p.y*.039,p.y)*scale;
 float track=floor(q.x);
 float h=noise21(vec2(track,scale));
 q.y-=t*(.93+h*2.31);
 vec2 id=floor(q);
 float phase=noise21(id+scale);
 vec2 d=fract(q)-vec2(.419+.33*phase,.665);
 float alpha=1.-smoothstep(.0,.02+.04*h,abs(d.x));
 return alpha*smoothstep(.524,.908,phase)*smoothstep(-.62,.0,d.y)*(1.-smoothstep(-.015,.03,d.y));
}

vec2 source(){
 if(scene==1)return floorShot?vec2(.693,.385):vec2(.664,.481);
 if(scene==2)return floorShot?vec2(.616,.38):vec2(.564,.494);
 return floorShot?vec2(1.382,.196):vec2(1.38,.197);
}
// Premultiplied glass edges keep the hairline clean as focus crosses it.
vec4 emulsion(vec2 coord){
 if(rack<.004)return textureLod(player,coord,0.);
 vec2 size=vec2(textureSize(player,0));
 float r=rack*size.y*.0082;
 float lod=log2(max(1.,r*.736));
 vec2 delta=vec2(.694,0.);
 vec4 color=textureLod(player,coord,lod);
 for(int i=0;i<6;i++){
    color+=textureLod(player,coord+delta*r/size,lod);
    delta=mat2(.5,.8660254,-.8660254,.5)*delta;
 }
 return color/7.;
}
// Sample the actual projected solar disc. A passing hand naturally shuts
// off the streak. Cropping a light out of shot does not extinguish it.
float directLight(){
 vec2 origin=(source()/vec2(1.778,1.)-crop.xy)/crop.zw;
 if(any(lessThan(origin,vec2(0.)))||any(greaterThan(origin,vec2(1.))))return 1.;
 float lod=log2(max(1.,float(textureSize(player,0).y)*.042));
 return 1.-smoothstep(.08,.94,textureLod(player,vec2(origin.x,1.-origin.y),lod).a);
}
vec3 setColor(vec2 p){
 float t=focus.z;
 vec2 q=p*vec2(1.778,1.);
 vec3 c=defocus(p,focus.x);
 vec3 wash=textureLod(scenery,p,5.42).rgb;
 vec3 glow=textureLod(scenery,p,6.83).rgb;
 c+=pow(wash,vec3(4.5))*.127+pow(glow,vec3(5.))*.108;
 if(scene==1){
   // The sky stays still. Only a few facets of sea catch the moving light.
   vec2 sun=q-source();
   float sea=p.y+(floorShot?.12:0.);
   float water=smoothstep(.576,.59,sea)*(1.-smoothstep(.747,.85,sea));
   float sparkle=sin(p.y*934.+sin(p.x*74.-t*1.43)*2.+t*1.341);
   c+=vec3(1.,.73,.36)*.19*water*halo(sun-vec2(0.,.178),vec2(.16,.109))
     *smoothstep(.29,.98,sparkle)*smoothstep(.32,.88,c.r);
   c*=vec3(.982,.759,.794)*(.562+.489*halo(sun,vec2(.656,.298)));
   float sunmask=1.-smoothstep(.018,.032,length(sun));
   float warmth=halo(sun,vec2(.184,.127));
   c=mix(c,c*vec3(1.19,.936,.554),warmth);
   c=mix(c,vec3(1.54,1.47,1.16),sunmask);
   c+=vec3(1.,.592,.231)*.126*halo(sun,vec2(.53,.36));
   c+=vec3(.025,.046,.083);
  }else if(scene==4){
   c*=vec3(.764,.629,.625);
   c+=vec3(.21,.086,.033)*halo(q-vec2(.347,.258),vec2(.313,.61));
   c+=vec3(.02,.034,.081);
 }else if(scene==2){
   float inside=floorShot?step(.30,p.x)*step(p.x,.635)*step(.132,p.y)*step(p.y,.51)
     :step(.263,p.x)*step(p.x,.651)*step(.089,p.y)*step(p.y,.643);
   float rain=inside*(shower(p,t,31.)+.473*shower(p+vec2(.37,.032),t*.64,48.));
   c*=vec3(.755,.891,.886)*(.657+.295*smoothstep(.53,.92,c.r));
   c+=vec3(.57,.766,1.)*.27*rain;
   c+=vec3(.014,.021,.036);
   vec2 lamp=q-source();
   c+=vec3(1.,.472,.113)*(.219*halo(lamp,vec2(.241,.196))
     +.079*halo(lamp,vec2(.544,.454)))*(.972+.028*sin(t*1.713));
 }else{
   c*=vec3(.821,.825,.949)*.818;
   c+=vec3(.018,.017,.044);
   c+=vec3(.217,.539,1.)*.263*halo(q-vec2(1.38,.197),vec2(.231,.229));
   vec2 lamp=q-vec2(.373,.237);
   c+=vec3(1.,.319,.061)*.22*(halo(lamp,vec2(.421,.253))
      +.67*halo(q-vec2(1.591,.256),vec2(.261,.183)));
 }
 return c;
}

void main(){
 vec2 screen=vec2(uv.x,1.-uv.y);
 vec2 p=crop.xy+crop.zw*screen;
 vec2 centered=(screen-.5)*vec2(focus.y,1.);
 vec4 person=emulsion(uv);
 vec3 bg=setColor(p);
 if(foot.w>0.){
   vec2 ground=(screen-foot.xy)*vec2(focus.y,1.)/foot.z;
   float side=scene==3?-1.:1.;
   float smudge=halo(ground-vec2(.089*side,.018),vec2(.318,.041));
   float under=halo(ground-vec2(0.,.006),vec2(.174,.021));
   float trail=halo(vec2(ground.x-side*ground.y*.86,ground.y-.226),vec2(.135+.23*abs(ground.y),.251))
               *smoothstep(-.011,.032,ground.y);
   if(ground.y>=0.){
      vec2 flip=vec2(uv.x+ground.y*.024,uv.y+ground.y*1.97*foot.z);
      vec4 reflected=textureLod(player,flip,clamp(2.+19.*ground.y,2.,5.));
      float confidence=foot.w*(scene==3?.33:.154)*exp(-10.*ground.y);
      bg=mix(bg,reflected.rgb,reflected.a*confidence);
   }
   bg*=1.-foot.w*min(.834,smudge*.509+under*.53+trail*(scene==1?.43:.272));
 }
 vec3 c=person.rgb+(1.-person.a)*bg;
 // Optical wrap in the MSAA silhouette. Avoid spreading the fill across
 // the face or making an outline on dark edges in front of architecture.
 vec4 soft=textureLod(player,uv,3.45);
 vec4 wider=textureLod(player,uv,5.64);
 float boundary=person.a*(1.-soft.a)*(1.-rack);
 c+=max(vec3(0.),soft.rgb-.58*soft.a)*.121;
 c+=max(vec3(0.),wider.rgb-.487*wider.a)*.126;
 c+=bg*bg*boundary*.383;
 // Soft halation is fed by the actual light-facing silhouette. It falls
 // away on the interior, leaving the eyes, mouth and paper type crisp.
 vec2 off=scene==3?vec2(.009,-.005):vec2(-.012,.002);
 vec2 lensStep=vec2(1./focus.y,-1.)*off;
 float edge=sat(person.a-textureLod(player,uv+lensStep,3.16).a)*(1.-rack);
 vec3 glint=scene==3?vec3(.478,.851,1.):vec3(1.,.673,.279);
 c+=glint*edge*(.054+peak(person.rgb)*.28);
 c+=glint*boundary*.113;
 vec2 g=p*vec2(1.778,1.);
 if(scene==1){
    vec2 a=g-source();
    vec3 gold=vec3(1.,.55,.201);
    float exposure=directLight();
    float flare=.113*halo(a,vec2(.329,.272))+.112*halo(a,vec2(.764,.006));
    c+=gold*flare*exposure;
    c+=vec3(1.,.541,.252)*.039*halo(a,vec2(.152,.159))*exposure;
    vec2 axis=(crop.xy+crop.zw*.5)*vec2(1.778,1.)-source();
    vec2 bounce=a-1.48*axis;
    c+=vec3(.22,.437,.704)*exposure*.039*halo(bounce,vec2(.154,.04));
    // Light falling through the station roof.
    float shaft=1.-smoothstep(.01,.179,abs(a.x-.337*a.y+.057));
    c+=gold*shaft*.036*exposure;
 }else if(scene==2||scene==4){
    c+=vec3(.959,.48,.154)*.071*halo(g-source(),vec2(.38,.244));
    c+=vec3(.107,.335,.476)*.064*halo(g-vec2(1.,.11),vec2(.17,.58));
 }else{
    c+=vec3(.271,.633,1.)*.109*halo(g-source(),vec2(.397,.331));
    c+=vec3(1.,.407,.124)*.068*halo(g-vec2(.37,.29),vec2(.331,.317));
 }
 // Gentle print curve, open cool blacks, highlight roll-off, fine grain.
 float spread=dot(screen-.5,screen-.5);
 float falloff=smoothstep(.047,.56,spread);
 c*=1.-(.461*spread+.775*spread*spread+.211*falloff);
 if(scene==1)c*=mix(vec3(.716,.796,.919),vec3(1.),smoothstep(0.,.411,screen.y));
 if(scene==2||scene==4)c*=mix(vec3(.689,.754,.837),vec3(1.),smoothstep(.0,.46,screen.y));
 c=max(c,vec3(0.));
 vec3 bright=max(vec3(0.),c-.839);
 c=min(c,vec3(.839))+bright/(1.+5.44*bright);
 c=mix(c,c*c*(3.-2.*c),.27);
 c+=vec3(.022,.026,.047)*(1.-smoothstep(.0,.511,luminance(c)));
 float grain=noise21(floor(gl_FragCoord.xy)+mod(floor(focus.z*17.),127.));
 c+=(grain-.5)*.015;
 // Composite the type using its own mip footprint. The lower half of
 // the atlas holds the proof mark, the signature or the marginal note.
 if(ink.x>0.){
   vec2 pt=(screen-caption.xy)/caption.zw+.5;
   if(all(greaterThanEqual(pt,vec2(0.)))&&all(lessThanEqual(pt,vec2(1.)))){
     vec2 st=vec2(pt.x,pt.y*(ink.w==0.?1.:.5));
     vec4 glyph=textureLod(subtitle,st,ink.y);
     if(ink.w>0.){
       vec4 mark=textureLod(subtitle,st+vec2(0.,.5),ink.y);
       if(ink.w==1.){
         // Slash "off", then write "through" and expose the translation.
         float slash=smoothstep(.115,.331,ink.z);
         float hand=smoothstep(.334,.807,ink.z);
         if(pt.y<.38)mark*=smoothstep(.0,.024,mix(.50,.90,hand)-pt.x);
         else if(pt.y<.625)mark*=smoothstep(.0,.024,mix(.53,.74,slash)-pt.x);
         else mark*=smoothstep(.44,.69,ink.z);
       }else if(ink.w==2.){
         float pen=mix(.25,.84,smoothstep(.74,1.48,ink.z));
         mark*=smoothstep(.0,.042,pen-pt.x);
       }else{
         mark*=smoothstep(.482,.772,ink.z);
       }
       glyph=mark+glyph*(1.-mark.a);
     }
     c=mix(c,c*(1.-glyph.a)+glyph.rgb,ink.x);
   }
 }
 result=vec4(c*focus.w,1.);
}
`

// A small instanced field behind the focal plane. Sakura petals tumble on
// separate axes. The foreground layer is larger and diffuse at close focus.
const drift=`
uniform vec4 motion; // seconds, aspect, scene, depth blur
out vec2 local;
flat out vec4 lamp;
flat out vec3 shape;
float hash(float id){
  vec3 x=fract(vec3(id,id+1.,id+4.)*vec3(.1031,.0911,.1477));
  x+=dot(x,x.yzx+33.33);
  return fract((x.x+x.y)*x.z);
}
void main(){
 float n=float(gl_InstanceID)+11.;
 float seed=hash(n),b=hash(n+61.),k=hash(n+17.),z=.55+2.14*hash(n+51.);
 float t=motion.x;
 bool leaf=motion.z>2.5 && k>.271;
 float fall=leaf?.076+.037*seed:-.017-.021*seed;
 float f=fract(seed+t*fall/sqrt(z));
 float x=(fract(b+t*(leaf?.021:.009)+sin(n+1.05*t)*.013)-.5)*motion.y*1.21;
 float y=(.5-f)*1.22;
 if(leaf)x+=.06*sin(2.79*t+n+2.*y);
 float distance=abs(z-1.);
 float weight=smoothstep(.0,.139,f)*(1.-smoothstep(.89,1.,f));
 float size=(leaf?.0095:.0037)*(.69+b*b*.88)/z;
 float blur=(.84+motion.w*.38)*distance;
 size*=1.+blur;
 float opacity=weight*(leaf?.756:.591)*(1.-.37*min(blur,1.));
 if(!leaf)opacity*=.39+.58*pow(.5+.5*sin(n+t*2.11),2.);
 if(motion.z==2.)opacity*=.48;
 vec2 u=vec2(gl_VertexID==1||gl_VertexID==3?1.:-1.,gl_VertexID>=2?1.:-1.);
 local=u;
 float a=t*(.871+seed)+n;
 float squash=leaf?(.31+.65*abs(sin(1.29*t+n))):1.;
 vec2 v=mat2(cos(a),sin(a),-sin(a),cos(a))*vec2(u.x*squash,u.y);
 gl_Position=vec4((vec2(x,y)+size*v)*vec2(2./motion.y,2.),0.,1.);
 lamp=vec4(leaf?vec3(1.,.761,.824):vec3(1.,.793,.456),opacity);
 shape=vec3(leaf?1.:0.,blur,z);
}
`
const pollen=`
uniform sampler2D silhouette;
uniform vec2 viewport;
uniform float fade;
in vec2 local;
flat in vec4 lamp;
flat in vec3 shape;
out vec4 pixel;
void main(){
 vec2 p=local;
 float behind=step(1.,shape.z);
 float alpha=lamp.a*(1.-textureLod(silhouette,gl_FragCoord.xy/viewport,0.).a*behind);
 if(shape.x>.5){
   p.x+=.27*(p.y*p.y-.21);
   p.y+=.143*exp(-p.x*p.x*35.)*smoothstep(.25,.7,p.y);
   float r=length(p*vec2(1.27,1.));
   alpha*=1.-smoothstep(max(.05,.73-shape.y),.99,r);
 }else{
   float r=length(p);
   alpha*=(.494+.506*exp(-r*r*5.))*(1.-smoothstep(.458,.99,r));
 }
 pixel=vec4(lamp.rgb*fade,alpha);
}
`

export const sets=['studio','station','study','moon']
export const titles=['素色棚拍','夕照站台','雨夜书房','月下灯庭']
export const lamps=['棚光','夕照','月光','逆光','台灯','月色']
export const presets=[0,3,4,5]

export function illumination(light,u,v,d,t) {
  if(light<3)return null
  const basis=[...u,...v,...d]
  function fromGate(x,y,z) { return u.map((q,i)=>x*q+y*v[i]+z*d[i]) }
  const rig=light-2
  const kick=rig===1?[-.87,.35,-.615]:rig===2?[.747,.291,-.817]:[.714,.698,-.59]
  const main=rig===1?[-.84,.34,.58]:rig===2?[-.69,.144,.751]:[-.581,.39,.728]
  return {rig,basis,key:fromGate(...main),rim:fromGate(...kick),
     intensity:1+(rig===1?.012:.024)*Math.sin(t*1.39)+.008*Math.sin(2.55*t+.87)}
}

function makeSampler(g,source){
  const texture=g.createTexture()
  g.bindTexture(g.TEXTURE_2D,texture)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
  if(source){
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,source)
    g.generateMipmap(g.TEXTURE_2D)
  }
  return texture
}

export function projector(g) {
  const print=shader(g,screen,lens)
  const dust=shader(g,drift,pollen)
  let actor=null,w=0,h=0,type=null,page=null
  const backdrops=new Map()
  const {TEXTURE_2D:T}=g
  function use(id){
    if(backdrops.has(id))return true
    const img=id>4?document.getElementById(sets[id-4]+'Floor'):id===4?document.getElementById('deskInsert'):document.querySelector('[data-set="'+sets[id]+'"] img')
    if(!img?.naturalWidth||Math.max(img.naturalWidth,img.naturalHeight)>g.getParameter(g.MAX_TEXTURE_SIZE))return false
    const active=g.getParameter(g.ACTIVE_TEXTURE)
    g.activeTexture(g.TEXTURE0)
    const restore=g.getParameter(g.TEXTURE_BINDING_2D)
    const map=makeSampler(g,img)
    g.bindTexture(T,restore)
    g.activeTexture(active)
    backdrops.set(id,map)
    return true
  }
  function develop({set,seconds,aperture,blur,drift,contact,rack=0,fade=1,insert=false,floor=false,cue=null}){
    if(!set||!use(set))return
    const plate=set===2&&insert&&use(4)?4:floor&&use(set+4)?set+4:set
    g.activeTexture(g.TEXTURE0)
    if(g.drawingBufferWidth!==w||g.drawingBufferHeight!==h){
      w=g.drawingBufferWidth;h=g.drawingBufferHeight
      if(actor)g.deleteTexture(actor)
      actor=makeSampler(g)
      g.texStorage2D(T,1+Math.floor(Math.log2(Math.max(w,h))),g.RGBA8,w,h)
    }
    g.bindTexture(T,actor)
    g.copyTexSubImage2D(T,0,0,0,0,0,w,h)
    g.generateMipmap(T)
    g.activeTexture(g.TEXTURE4)
    g.bindTexture(T,backdrops.get(plate))
    g.disable(g.BLEND)
    g.disable(g.DEPTH_TEST)
    g.depthMask(false)
    const {p,u}=print, ratio=w/h
    g.useProgram(p)
    g.uniform1i(u.scenery,4)
    g.uniform1i(u.player,0)
    if(cue){
      g.activeTexture(g.TEXTURE5)
      if(cue.id!==page){
        const premultiplied=g.getParameter(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL)
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
        if(type)g.deleteTexture(type)
        type=makeSampler(g,typeset(cue))
        g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,premultiplied)
        page=cue.id
      }
      g.bindTexture(T,type)
      const bounds=lettering(cue,ratio)
      g.uniform1i(u.subtitle,5)
      g.uniform4fv(u.caption,bounds)
      g.uniform4f(u.ink,cue.alpha,Math.max(0,Math.log2(1536/(w*bounds[2]))),cue.clock,cue.layer)
      g.activeTexture(g.TEXTURE4)
    }else{
      g.uniform1i(u.subtitle,4)
      g.uniform4f(u.ink,0,0,0,0)
    }
    g.uniform1i(u.scene,plate>4?set:plate)
    g.uniform1i(u.floorShot,plate>4?1:0)
    const k=ratio/(16/9), scale=.976-drift.push
    const sx=scale*Math.min(1,k),sy=scale*Math.min(1,1/k)
    const aim=plate===4?.5:[.5,.461,.426,.723][set]
    const frameY=plate===4?.5:plate>4?(set===3?.14:set===1?.239:.45):set===3?.081:set===2?.349:.48
    const limit=(q,span)=>Math.max(0,Math.min(1-span,q))
    const ox=limit((1-sx)*aim+drift.x,sx)
    const oy=limit((1-sy)*frameY+drift.y,sy)
    g.uniform4f(u.crop,ox,oy,sx,sy)
    const radius=[0,1,2.17][aperture]*(plate===4?Math.min(12.5,blur):plate>4?Math.min(3.1,blur):blur)*sy
    g.uniform4f(u.focus,radius,ratio,seconds,fade)
    g.uniform1f(u.rack,rack)
    g.uniform4fv(u.foot,contact)
    g.drawArrays(g.TRIANGLES,0,3)
    if(fade>.001){
      const {p,u}=dust
      g.useProgram(p)
      g.uniform1i(u.silhouette,0)
      g.uniform4f(u.motion,seconds,ratio,set,aperture)
      g.uniform2f(u.viewport,w,h)
      g.uniform1f(u.fade,fade)
      g.enable(g.BLEND)
      g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE)
      g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,set===3?39:55)
      g.disable(g.BLEND)
    }
    g.bindTexture(T,null)
    if(cue){g.activeTexture(g.TEXTURE5);g.bindTexture(T,null)}
    g.activeTexture(g.TEXTURE0)
    g.bindTexture(T,null)
    g.depthMask(true)
    g.enable(g.DEPTH_TEST)
  }
  return {use,develop}
}
