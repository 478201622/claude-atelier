// Claude Atelier · local joint transforms for the web viewer
export const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
export function matrix(x,y,z,p){
 return new Float32Array([...x,0,...y,0,...z,0,...p,1])
}
export function transform(a,b){
 const out=new Float32Array(16)
 for(let j=0;j<16;j+=4)for(let i=0;i<4;i++)out[j+i]=a[i]*b[j]+a[i+4]*b[j+1]+a[i+8]*b[j+2]+a[i+12]*b[j+3]
 return out
}
export function rigid(p,x=0,y=0,z=0){
 const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z)
 return matrix([c*e,c*f,-d],[b*d*e-a*f,b*d*f+a*e,b*c],[a*d*e+b*f,a*d*f-b*e,a*c],p)
}
export function shader(g,vs,fs){
 const p=g.createProgram()
 for(const [type,s] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
   const h=g.createShader(type)
   g.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s)
   g.compileShader(h)
   if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(h))
   g.attachShader(p,h);g.deleteShader(h)
 }
 g.linkProgram(p)
 if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(p))
 const u={}
 for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){
   const name=g.getActiveUniform(p,i).name
   u[name.replace('[0]','')]=g.getUniformLocation(p,name)
 }
 return {p,u}
}
function quaternionFrame(a,[x,y,z,w]){
 return matrix([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],
   [2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],
   [2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)],a)
}
export function pilotDraw({nodes,parent}){
  const pose=new Float32Array(16*nodes.length)
  const indices=new Map(nodes.map((n,i)=>[n.name,i]))
  const anchor=name=>nodes[indices.get(name)]?.extras
  const sockets={hold:anchor('Right grip')?.hold,grips:anchor('Wand')?.grips}
  return function draw(scene,model,options){
    const take=options.recital
    for(const [j,node] of nodes.entries()){
      const q=take.pose[node.name]
      let a=node.translation
      if(q?.t)a=a.map((p,i)=>p+q.t[i])
      const local=q?.q ? quaternionFrame(a,q.q) : rigid(a,q?.x||0,q?.y||0,q?.z||0)
      const from=16*parent[j]
      pose.set(j===0?local:transform(pose.subarray(from,from+16),local),j*16)
    }
    return options.guest.paint(scene,model,options,take,pose,indices,sockets).head
  }
}
