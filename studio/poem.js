// Original correspondence for the short film. The same text goes to the
// hand-sized props, the projected titles and the readable closing leaf.
export const manuscript=[
  '你用红笔圈起诗里的「永远」，',
  '在页边写道，「具体到几点？」',
  '我带着这个问题去了车站，',
  '挑了一面走得最准的钟。',
  '今晚九点十七分，二号站台。',
  '月亮先坐上了靠窗的位子。',
  '我把行李从邻座挪开，',
  '把那一小块月光留给你。',
  '从「倘若」开头的那一句，',
  '我已经写坏了三页纸。',
  '汽笛替我删去了客套，',
  '就照你教的，直说吧。',
  '末班车要开了，你来送我一程吗？',
  '我来陪你，坐到终点。'
]
export const request=['这首诗，照旧请你校对。','最后一行，留给你。']
export const invitation='这次，别用红笔。'
export const change='……还是得改一个字。'

const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
// Visible time in seconds. Hold the last line through the replay gate.
const titles=[
  [.19,2.18,'title','第十四行'],
  [5.69,8.60,'letter',invitation],
  [9.28,12.37,'note','你圈起「永远」，问我','「具体到几点？」'],
  [15.21,17.81,'question','你来送我一程吗？','今晚九点十七分，二号站台。'],
  [18.36,20.62,'thought',change],
  [20.92,22.43,'proof','送我一程','陪'],
  [24.56,29,'answer',manuscript[13]]
]
export function cueAt(t){
  const row=titles.find(([a,b])=>t>a&&t<b)
  if(!row)return null
  const [start,end,id,line,extra]=row
  const layer=id==='proof'?1:id==='answer'?2:id==='note'?3:0
  return {id,line,extra,layer,clock:t-start,
    alpha:ease((t-start)/.235)*ease((end-t)/.18)}
}


// Ink is drawn once per cue. The projector moves the pencil across a
// second layer of the same plate as a function of the playhead.
const placements={
  title:[.23,.743,.432],
  letter:[.18,.726,.369],
  note:[.229,.32,.441],
  question:[.255,.315,.468],
  thought:[.798,.66,.364],
  proof:[.721,.592,.343],
  answer:[.724,.56,.429]
}
export function lettering(cue,ratio){
  const {clock:t,id}=cue
  const [x,y,w]=placements[id]
  const fit=ease((ratio-.95)/.49)
  const span=w*fit+(id==='proof'?.71:.956)*(1-fit)
  const top=id==='title'?.783:id==='proof'?.781:.819
  const shift=.016*(1-ease(t/.65))
  return [.5+(x-.5)*fit,top+(y-top)*fit+shift,span,span*ratio/3]
}

export function typeset({id,line,extra,layer}){
  const sheet=document.createElement('canvas')
  sheet.width=1536;sheet.height=layer?1024:512
  const g=sheet.getContext('2d')
  const cream='#fff3d8',gold='#ffc180',red='#ff7246'
  const song='"Songti SC","Source Han Serif SC","Noto Serif CJK SC",SimSun,serif'
  const hand='KaiTi,STKaiti,'+song
  g.lineCap='round';g.lineJoin='round';g.textBaseline='middle';g.textAlign='center'
  function write(words,x,y,h,color=cream,font=song,italic=false){
    g.save()
    g.font=(italic?'italic ':'')+h+'px '+font
    g.shadowColor='#190e13';g.shadowBlur=17;g.shadowOffsetY=6
    g.fillStyle=g.strokeStyle=color;g.lineWidth=h*.015
    g.strokeText(words,x,y,1450)
    g.fillText(words,x,y,1450)
    g.restore()
  }
  function lineTo(x,y,a,b,color=gold,size=3){
    g.lineWidth=size;g.strokeStyle=color
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
  }
  function flower(x,y,r){
    g.save();g.translate(x,y);g.fillStyle=gold
    for(let i=0;i<12;i++){
      g.rotate(Math.PI/6)
      g.beginPath();g.ellipse(0,-r*.685,r*.107,r*.35,0,0,Math.PI*2);g.fill()
    }
    g.beginPath();g.arc(0,0,r*.217,0,Math.PI*2);g.fill()
    g.restore()
  }
  const shade=g.createRadialGradient(768,260,55,768,260,758)
  shade.addColorStop(0,'rgba(22,11,20,.53)')
  shade.addColorStop(1,'rgba(22,11,20,0)')
  g.save();g.translate(0,173);g.scale(1,.313)
  g.fillStyle=shade;g.fillRect(0,-470,1536,1460);g.restore()
  if(id==='title'){
    lineTo(359,142,588,142);lineTo(946,142,1175,142)
    write('XIV',768,140,90,gold,'Georgia,serif')
    ;[...line].forEach((ch,i)=>write(ch,418+i*233,313,188))
  }else if(id==='note'){
    write(line,760,177,87)
    lineTo(554,232,710,227,red,5)
    g.translate(0,512)
    write(extra,768,329,119,gold,hand)
  }else if(id==='question'){
    write(extra,792,164,86,gold)
    write(line,783,315,119)
  }else if(id==='proof'){
    const start=447
    ;[...line].forEach((ch,i)=>write(ch,start+i*208,320,168))
    // Red proofreader's mark and superscript, revealed in two strokes.
    g.save();g.translate(0,512)
    lineTo(337,352,562,290,red,14)
    lineTo(569,262,577,183,red,7)
    lineTo(577,183,605,201,red,6)
    g.translate(498,114);g.rotate(-.127)
    write(extra,0,2,159,gold,hand)
    g.restore()
  }else if(id==='answer'){
    write(line,800,206,121)
    g.translate(0,512)
    lineTo(503,363,718,363)
    flower(767,363,35)
    write('Claude',984,365,95,gold,'Georgia,serif',true)
  }else{
    write(line,787,259,id==='thought'?113:129,cream,id==='thought'?hand:song)
  }
  return sheet
}
