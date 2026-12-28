// A single media element is the film clock. Muting it doesn't re-cue a note.
// Silent projection also works with autoplay restrictions or a missing track.
export function soundtrack(media,button){
  let serial=0,driving=false,blocked=false,failed=false,loaded=false
  let position=0,anchor=0
  const now=()=>performance.now()/1000
  function label(){
    const audible=!failed&&!blocked&&!media.muted
    const name=failed?'配乐不可用':blocked?'点击开声':!loaded&&audible?'配乐载入中':audible?'配乐 开':'配乐 关'
    button.querySelector('span').textContent=name
    button.disabled=failed
    button.classList.toggle('locked',blocked)
    button.setAttribute('aria-pressed',String(audible))
    button.setAttribute('aria-label',name)
    button.title=failed?'音轨未载入，继续无声放映':'M 切换配乐与纸声'
  }
  function stop(){
    serial++
    driving=false
    media.pause()
  }
  function fallback(lock){
    if(driving){
      stop()
      anchor=now()
    }
    blocked=lock
    failed=!lock
    label()
  }
  function cue(){
    const ticket=serial
    try{
      media.currentTime=position
      media.play().then(()=>{
        if(ticket===serial){blocked=false;label()}
      }).catch(err=>{
        if(ticket===serial)fallback(err.name==='NotAllowedError')
      })
    }catch{fallback(false)}
  }
  // Local static servers can ignore byte ranges. A short, fully buffered
  // Blob gives those servers and the single-file edition the same seeks.
  async function prepare(){
    try{
      const src=media.dataset.track
      if(src.startsWith('data:'))media.src=src
      else{
        const res=await fetch(src)
        if(!res.ok)throw Error('score')
        media.src=URL.createObjectURL(await res.blob())
      }
      loaded=true
      label()
      if(driving)cue()
    }catch{fallback(false)}
  }
  function start(pos){
    stop()
    position=pos
    anchor=now()
    if(failed){label();return}
    driving=true
    if(loaded)cue()
  }
  function read(){
    if(driving){
      if(media.ended&&!media.seeking)return 27
      if(!loaded||media.readyState<2||media.seeking){
        if(now()-anchor<2.5)return position
        fallback(false)
      }else{
        anchor=now()
        return position=Math.max(position,media.currentTime)
      }
    }
    return position+now()-anchor
  }
  function toggle(pos,playing){
    if(failed)return
    if(blocked){
      blocked=false
      media.muted=false
      if(playing)start(pos)
    }else media.muted=!media.muted
    label()
  }
  // When a late download recovers, let the viewer opt in at the current
  // frame. Never start an overdue cue while the picture is running silently.
  media.addEventListener('canplay',()=>{
    if(failed&&!media.error){
      failed=false
      blocked=!media.muted
      label()
    }
  })
  media.addEventListener('error',()=>fallback(false))
  label()
  prepare()
  return {start,stop,read,toggle}
}
