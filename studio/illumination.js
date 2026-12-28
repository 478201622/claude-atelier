// The camera basis is shared by the character and the paper. Values are
// linear here, before the material's shoulder and the screen-space lens.
export function expose(gl, u, light) {
  gl.uniform1i(u.rig, light?.rig || 0)
  if (!light) return
  gl.uniformMatrix3fv(u.gate, false, light.basis)
  gl.uniform1f(u.practical, light.intensity)
}

export const setLight = `
uniform mediump int rig;
uniform mat3 gate;
uniform float practical,hairPaint;

float unitCurve(float v) { return clamp(v,0.,1.); }

// Normal and view direction are in the posed actor basis. Projecting onto
// the lens axes keeps the kick on the source side even on page close-ups.
vec3 onSet(vec3 surface, vec3 N, vec3 V, vec3 pt, float occlusion,
           bool skin, bool hair, bool iris, float spec) {
  if (rig==0) return surface;
  vec3 normal=N*gate;
  vec3 anchor=(pt-vec3(0.,1.55,0.))*gate;
  float x=normal.x, y=normal.y;
  float rim=1.-unitCurve(dot(N,V));
  float facing=mix(x,clamp(anchor.x*10.1,-1.,1.),skin||iris?.62:.13);
  float softness=hair?.46:skin?.39:.23;
  // Concentrate the hair kick on the silhouette as the locks join up.
  float softHair=hair?hairPaint:0.;
  float edge=pow(rim,hair?1.33+.51*softHair:1.98);
  float reflectance=hair?1.26-.38*softHair:iris?.057:skin?.64:.45+spec*.49;
  float cover=mix(.41,1.,smoothstep(.0,.9,occlusion));
  float sheen=reflectance*cover;
  vec3 fill,key,kicker,pool;
  float plane,hit,back,direct;

  if (rig==1) {
    // The low disc to camera left transmits through copper strands and
    // grazes the collar. A narrow platform shadow leaves one eye in shade.
    fill=vec3(.205,.213,.354);
    key=vec3(2.11,1.157,.623);
    kicker=vec3(3.75,1.781,.331);
    plane=-facing*.89+y*.23+anchor.y*.34;
    hit=smoothstep(.004-softness,.59+softness,plane);
    back=unitCurve(-x+.32*y);
    direct=unitCurve(-x*.79+y*.267-normal.z*.454);
    float slit=smoothstep(-.058,.05,-anchor.x-.31*anchor.y-.018);
    pool=fill+key*(.114*slit+.45*hit);
    float leak=pow(direct,2.15)*.87+edge*back*.97;
    surface*=pool;
    leak*=1.-.79*softHair*(1.-edge);
    surface+=kicker*sheen*leak*(.66+.34*practical);
    if(hair) surface+=vec3(1.,.32,.042)*cover*(.49-.373*softHair)*back*back;
    float edgeCool=unitCurve(.77*x+.12*y-.25*normal.z);
    surface+=vec3(.188,.287,.652)*sheen*edge*edgeCool;
    if(skin) surface+=vec3(.044,.028,.019)*(.38+.62*cover)*smoothstep(-.18,-.03,anchor.y);
  } else if (rig==2) {
    // Warm desk lamp below the face, with inverse distance falloff.
    // Cold daylight through the glass outlines the other shoulder.
    fill=vec3(.081,.142,.202);
    key=vec3(1.96,1.051,.512);
    kicker=vec3(.16,.686,1.251);
    vec3 lamp=vec3(-.598,1.342,.507)-pt;
    vec3 l=normalize(vec3(-.53,-.173,.411)-anchor);
    float fall=clamp(.824/(.631+dot(lamp,lamp)),.13,1.02);
    hit=mix(unitCurve((dot(normal,l)+softness)*.717),
            smoothstep(-.463,.511,-facing-y*.192),skin||iris?.749:.226);
    pool=fill+key*(.069+1.005*hit)*fall*practical;
    back=unitCurve(.77*x+.353*y-normal.z*.246);
    surface*=pool;
    surface+=kicker*sheen*(.831*edge+.411-.137*softHair)*back;
    surface+=vec3(1.97,.879,.287)*sheen*unitCurve(-x)*(.471*edge+spec*.13)*fall;
  } else {
    // A blue overhead moon to the right and red paper lanterns on the left.
    fill=vec3(.213,.238,.466);
    key=vec3(.429,.94,1.523);
    kicker=vec3(.429,1.23,2.777);
    hit=smoothstep(-.337,.751,facing*.83+y*.537);
    back=unitCurve(x*.72+y*.54-normal.z*.397);
    float amber=smoothstep(-.363,.82,-facing+y*.164)*practical;
    pool=fill+vec3(.684,.279,.123)*amber+key*.609*hit;
    surface*=pool;
    surface+=kicker*sheen*(.661*edge+(.796-.37*softHair)*back*back)*back;
    surface+=vec3(1.27,.37,.091)*sheen*.941*edge*amber;
  }
  if(rig==3 && skin){
    float eyeLevel=smoothstep(-.128,-.023,anchor.y);
    surface+=vec3(.097,.061,.031)*eyeLevel*cover;
  }
  if(iris)surface*=1.+.29*smoothstep(.076,.266,dot(surface,vec3(.413,.481,.106)));
  return surface;
}
`
