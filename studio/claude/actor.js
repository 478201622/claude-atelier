// One WebGL2 pass in the real scene, sharing its depth and character mask.
// Only fetched for the guest. No external loader, extra canvas or clock.
import {shader,transform} from '../pilot.js'
import {expose} from '../illumination.js'
import {stationery} from './folio.js'
import {vertex,fragment} from './material.js?v=27'
import {puppet,morphAmount,toLocal,unit} from './pose.js'

// Reuse the town's depth-tested star pass. No extra GL resources or
// persistent particle state, even for a reflection or a 4K still.
function lightInHand({p},model,[x,y,z,visible]){
  const world=(a,b,c)=>[0,1,2].map(i=>model[i]*a+model[4+i]*b+model[8+i]*c+model[12+i])
  const pos=world(x,y,z),gold=[3.2,1.25,.198],cream=[2.61,1.89,.82]
  return ({spark,star})=>{
    const burst=Math.exp(-((p-.685)**2)*610)+.52*Math.exp(-((p-.315)**2)*850)
    const size=.057+.031*burst+.004*Math.sin(43*p)
    spark(pos,size*3.4,gold,.58*visible)
    star(pos,size,gold,visible,-8)
    for(let i=0;i<12;i++){
      const a=i*2.4+p*8,r=.055+.083*burst+.036*Math.sin(i*74+p*15)
      const q=world(x+r*Math.cos(a),y+r*.61*Math.sin(a)+.019*Math.sin(a*4),z+.66*r*Math.sin(a*2))
      spark(q,.012+.017*burst,cream,visible*(.38+.49*burst)*(.61+.39*Math.sin(p*35+i)))
    }
  }
}

export async function readClaude(url,signal,onProgress){
  const response=await fetch(url,{signal})
  if(!response.ok)throw Error('Claude 模型加载失败 '+response.status)
  // Content-Length can describe the CDN transfer before HTTP decoding.
  let loaded=0,nextNotice=0
  const progress=new TransformStream({transform(chunk,controller){
    loaded+=chunk.byteLength
    if(loaded>=nextNotice){
      onProgress?.({loaded,done:false})
      nextNotice=loaded+500000
    }
    controller.enqueue(chunk)
  }})
  const stream=response.body.pipeThrough(progress).pipeThrough(new DecompressionStream('gzip'))
  const data=await new Response(stream).arrayBuffer()
  onProgress?.({loaded,done:true})
  const tag=new DataView(data),start=8+tag.getUint32(4,true)
  if(tag.getUint32(0,true)!==0x3141434d||start>data.byteLength)throw Error('Claude 资源头异常')
  const info=JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,start-8)))
  if(info.version!==17||info.bones.length!==160)throw Error('Claude 骨架版本不符')
  const images=[]
  const close=()=>{for(const im of images)im.close();images.length=0}
  try{
    for(const [p,n] of info.images){
      signal?.throwIfAborted()
      const pic=new Blob([new Uint8Array(data,start+p,n)],{type:'image/png'})
      images.push(await createImageBitmap(pic,{colorSpaceConversion:'none',premultiplyAlpha:'none'}))
    }
    signal?.throwIfAborted()
    return {close,bind(g){try{return build(g,info,images,data,start)}finally{close()}}}
  }catch(error){close();throw error}
}

function build(g,info,images,data,start){
  const {p,u}=shader(g,vertex,fragment)
  const buffers=[],textures=[],vao=g.createVertexArray()
  let pages
  function dispose(){
    pages?.dispose()
    for(const b of buffers)g.deleteBuffer(b)
    for(const tex of textures)g.deleteTexture(tex)
    g.deleteVertexArray(vao);g.deleteProgram(p)
  }
  const bytes=([a,n])=>new Uint8Array(data,start+a,n)
  const floats=([a,n])=>new Float32Array(data,start+a,n/4)
  function upload(arr,target=g.ARRAY_BUFFER,dynamic=false){
    const b=g.createBuffer()
    buffers.push(b);g.bindBuffer(target,b)
    g.bufferData(target,arr,dynamic?g.DYNAMIC_DRAW:g.STATIC_DRAW)
    return b
  }
  function field(slot,n,type=g.FLOAT,norm=false,stride=0,at=0){
    g.enableVertexAttribArray(slot)
    g.vertexAttribPointer(slot,n,type,norm,stride,at)
  }
  const update=puppet(info.bones,info.hands)
  const slot=name=>info.bones.find(b=>b.name===name).id
  const chest=slot('Chest'),throwArm=slot('UpperArm.R')
  let positions,normals,block
  try{
    g.bindVertexArray(vao)
    positions=upload(floats(info.position),g.ARRAY_BUFFER,true);field(0,3)
    normals=upload(floats(info.normal),g.ARRAY_BUFFER,true);field(1,3)
    upload(bytes(info.attributes))
    field(5,4,g.UNSIGNED_BYTE,false,20,0)
    field(6,4,g.UNSIGNED_SHORT,true,20,4)
    field(2,3,g.UNSIGNED_BYTE,true,20,12)
    field(3,1,g.UNSIGNED_BYTE,true,20,15)
    field(4,2,g.HALF_FLOAT,false,20,16)
    upload(bytes(info.index),g.ELEMENT_ARRAY_BUFFER)
    g.bindVertexArray(null)
    block=upload(160*64,g.UNIFORM_BUFFER,true)
    g.uniformBlockBinding(p,g.getUniformBlockIndex(p,'JointPalette'),0)
    g.activeTexture(g.TEXTURE0)
    const old=g.getParameter(g.TEXTURE_BINDING_2D)
    for(const [i,bitmap] of images.entries()){
      const tex=g.createTexture()
      textures.push(tex);g.bindTexture(g.TEXTURE_2D,tex)
      g.texImage2D(g.TEXTURE_2D,0,i?g.RGBA8:g.SRGB8_ALPHA8,g.RGBA,g.UNSIGNED_BYTE,bitmap)
      g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
      g.generateMipmap(g.TEXTURE_2D)
    }
    const fieldMap=g.createTexture()
    textures.push(fieldMap);g.bindTexture(g.TEXTURE_2D,fieldMap)
    if(info.fringe)g.texImage2D(g.TEXTURE_2D,0,g.R8,320,256,0,g.RED,g.UNSIGNED_BYTE,bytes(info.fringe))
    else g.texImage2D(g.TEXTURE_2D,0,g.R8,1,1,0,g.RED,g.UNSIGNED_BYTE,new Uint8Array(1))
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
    g.generateMipmap(g.TEXTURE_2D)
    g.bindTexture(g.TEXTURE_2D,old)
    g.useProgram(p);g.uniform1i(u.silkGrain,1);g.uniform1i(u.silkParams,2);g.uniform1i(u.fringeField,3)
  }catch(error){dispose();throw error}

  const base=floats(info.position).subarray(0,info.prefix*3)
  const smooth=floats(info.normal).subarray(0,info.prefix*3)
  const pos=base.slice(),norm=smooth.slice()
  const shapes=info.morph.map(([name,side,[a,n],delta])=>{
    const ids=new Uint32Array(data,start+a,n/4)
    return {name:name.split('.')[0],side,ids,delta:floats(delta),weight:0}
  })
  // Only update changed regions. Always recompute from the bind sample:
  // landing on a saved photo after a flight must be frame-exact.
  function expression(values){
    let lo=info.prefix,hi=0
    for(const s of shapes){
      const w=morphAmount(s.name,s.side,values)
      if(Math.abs(w-s.weight)<.0001)continue
      s.weight=w;lo=Math.min(lo,s.ids[0]);hi=Math.max(hi,s.ids[s.ids.length-1]+1)
    }
    if(hi<=lo)return
    pos.set(base.subarray(3*lo,3*hi),3*lo);norm.set(smooth.subarray(3*lo,3*hi),3*lo)
    for(const {ids,delta,weight:w} of shapes){
      if(!w||ids[0]>=hi||ids[ids.length-1]<lo)continue
      for(let i=0;i<ids.length;i++){
        const j=ids[i]*3,k=6*i
        if(j<lo*3||j>=hi*3)continue
        pos[j]+=w*delta[k];pos[j+1]+=w*delta[k+1];pos[j+2]+=w*delta[k+2]
        norm[j]+=w*delta[k+3];norm[j+1]+=w*delta[k+4];norm[j+2]+=w*delta[k+5]
      }
    }
    g.bindBuffer(g.ARRAY_BUFFER,positions);g.bufferSubData(g.ARRAY_BUFFER,lo*12,pos,lo*3,(hi-lo)*3)
    g.bindBuffer(g.ARRAY_BUFFER,normals);g.bufferSubData(g.ARRAY_BUFFER,lo*12,norm,lo*3,(hi-lo)*3)
  }

  function paint(s,model,o,take,bones,indices,driver){
    if(o.catchAt)o.catchAt=toLocal(model,o.catchAt)
    const key=update(o,take,bones,indices,driver)
    // Tracked inspection cameras need the post-IK prop frame before
    // drawing, including the very first frame after a timeline seek.
    if(o.portrait&&s.track)s=s.track(key)
    const {palette,values,seat,knee,hem,head,micro,jewel}=key
    if(o.palmLight)o.palmLight.paint=lightInHand(o.palmLight,model,jewel)
    const eye=toLocal(model,s.eye)
    const distance=Math.hypot(eye[0],eye[1]-1.2,eye[2])
    const close=!s.mirror&&(o.portrait||distance<2.6)
    g.useProgram(p);expression(values)
    g.bindBufferBase(g.UNIFORM_BUFFER,0,block);g.bufferSubData(g.UNIFORM_BUFFER,0,palette)
    const view=transform(s.VP,model)
    g.uniformMatrix4fv(u.clipFromActor,false,view)
    g.uniform3fv(u.eye,eye)
    g.uniform1f(u.handPaint,o.handPaint??.50)
    g.uniform1f(u.facePaint,o.facePaint??.50)
    g.uniform1f(u.hairPaint,o.hairPaint??.75)
    // Key direction contains a broad camera fill and a lower warm lamp.
    const study=o.studyLight
    expose(g,u,s.lighting)
    const keyDir=unit(s.lighting?.key??(study===1?[-.817,.38,.525]:study===2?[.69,.286,-.58]:
       [.48+.13*eye[0]/distance,.59,.82+.11*eye[2]/distance]))
    g.uniform3fv(u.rake,keyDir)
    g.uniform3fv(u.portraitKey,toLocal(head,keyDir,true))
    g.uniform3fv(u.moonDir,s.lighting?.rim||[.63,.54,-.87])
    if(s.lighting)g.uniform4f(u.lightCue,1.04,.88,.57,jewel[3])
    else if(study===1)g.uniform4f(u.lightCue,1.232,.709,.543,jewel[3])
    else if(study===2)g.uniform4f(u.lightCue,.782,1.05,1.194,jewel[3])
    else g.uniform4f(u.lightCue,1.04,.94,.758,jewel[3])
    g.uniform3f(u.jewel,jewel[0],jewel[1],jewel[2])
    g.uniform4fv(u.micro,micro)
    g.uniform3f(u.mantle,chest,throwArm,key.folio?.plane?1:0)
    if(key.folio?.plane)g.uniformMatrix4fv(u.dart,false,key.folio.plane)
    g.uniform4fv(u.seat,seat);g.uniform4fv(u.knee,knee);g.uniform4fv(u.hem,hem)
    g.uniform1i(u.linearOut,o.linear||o.cel?1:0)
    for(let i=0;i<textures.length;i++){
      g.activeTexture(g.TEXTURE1+i);g.bindTexture(g.TEXTURE_2D,textures[i])
    }
    g.activeTexture(g.TEXTURE0)
    g.bindVertexArray(vao)
    g.depthMask(true);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL)
    g.disable(g.CULL_FACE);g.disable(g.BLEND)
    for(const mat of info.packets){
      const [offset,count]=close?mat.close:mat.travel
      g.uniform3fv(u.albedo,mat.color);g.uniform3fv(u.emission,mat.emission)
      g.uniform1f(u.rough,mat.rough);g.uniform1f(u.metal,mat.metal)
      g.uniform1i(u.kind,mat.kind);g.uniform1i(u.skirt,mat.skirt)
      g.uniform1i(u.collarCloth,mat.ruff)
      g.drawElements(g.TRIANGLES,count,g.UNSIGNED_INT,offset)
    }
    g.bindVertexArray(null)
    g.bindBufferBase(g.UNIFORM_BUFFER,0,null)
    if(key.folio)(pages??=stationery(g)).paint(view,eye,o.linear||o.cel?1:0,key.folio,s.lighting)
    return key
  }
  return {paint,dispose}
}
