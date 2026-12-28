// Two original English sonnets. Keep each line next to its Chinese rendering.
// The same words are set in the atlas, the film and the reading copies.
export const question=['Wilt thou but','see me off,','my dearest friend?']
export const lastTrain={
  title:'The Last Train',zh:'末班车',
  lines:[
    ['In red thou didst encircle “evermore,”', '你用红笔圈出诗里的「永远」，'],
    ['And write beside it, “At what hour, I pray?”', '在旁边写道，「请问，究竟是几点？」'],
    ['I bore thy question to the station door,', '我带着你的问题走到车站门前，'],
    ['Where hands of brass divide the dying day.', '看黄铜指针一寸寸分尽暮天。'],

    ['From platform two, at seventeen past nine,', '九点十七分，从二号站台，'],
    ['The last train bears me out across the lea.', '末班车将载我驶过草野。'],
    ['I move my books. The moon, by sweet design,', '我把书挪开。月亮也懂我的心意，'],
    ['Keeps watch upon the seat I save for thee.', '替我守着给你留的座位。'],

    ['Thrice have I writ, “If thou wouldst be so kind,”', '我三次写下「倘若你肯赏光」，'],
    ['And thrice have I condemned a blameless sheet.', '三次让无辜的信纸替我受过。'],
    ['The whistle blows. Thy counsel comes to mind.', '汽笛一响，我想起你的叮咛。'],
    ['“Speak plain. What need hath truth of words so sweet?”', '「直说吧。真心话何必裹上糖衣？」'],

    [question.join(' '), '挚友啊，你肯来送我一程吗？'],
    ['I’ll ride with thee unto the journey’s end.', '我来陪你，坐到终点。']
  ]
}
export const nightPassage={
  title:'Night Passage',zh:'夜航十四行',
  lines:[
    ['Beneath the bridge one lantern takes the tide,', '桥下，一盏灯随潮水远去，'],
    ['Whilst thou dost loose a star to grace the stream.', '桥上，你又放了一颗星给河流。'],
    ['A paper crane, with cherry bloom for guide,', '纸鹤循着晚樱的花影，'],
    ['Doth stir thy silver bell and break my dream.', '碰响你袖间的银铃，惊破我的梦。'],

    ['That slender chime between two leaves I lay,', '我把那一缕铃声夹进书页，'],
    ['And bind it fast where night and morning meet.', '密密缝在黑夜与清晨之间。'],
    ['A golden carp at ev’ry turn doth play,', '每翻一页，便有一尾金鲤嬉游，'],
    ['And sew the moon in silver through each sheet.', '把月光织成银线，穿过纸面。'],

    ['The market sleeps. The tide hath swept the sand.', '灯市睡了，潮水扫过沙岸，'],
    ['No print betrays the path we trod before.', '脚印也不肯说出我们走过的路。'],
    ['“Where fled the night?” Thy fingers brush my hand.', '「夜色逃到哪里去了？」你轻触我的手。'],
    ['Within the leaves I hear that chime once more.', '书页深处，那一缕铃声又响了。'],

    ['Close up the book. At dawn’s first ferry bell,', '合上书吧。等晨渡的第一声铃，'],
    ['We’ll read again the night we know so well.', '我们再读一遍这熟悉的夜。']
  ]
}
export const request=['Pray mend my verse.', 'The last line shall be thine.']
export const correction={en:['off','through'],zh:['送','陪']}
export const bookhand='"Atelier Script","Monotype Corsiva","Apple Chancery",cursive'
export const printing='"Atelier Text",Georgia,"Times New Roman",serif'
// A canvas atlas cannot reflow after a webfont swap. Start both downloads
// alongside the model and finish them before the first impression.
export function loadType(){
  if(!document.fonts)return
  return Promise.allSettled([
    document.fonts.load('700 48px "Atelier Script"'),
    document.fonts.load('italic 500 32px "Atelier Text"')
  ])
}

const ease=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t)}
const verse=lastTrain.lines
// One English cue with its translation per shot. Keep the answer at the gate.
const titles=[
  [.19,2.18,'title','The Fourteenth Line','第十四行'],
  [3.39,5.55,'request',request.join(' '),'请替我校诗。最后一行，留给你。'],
  [5.69,8.60,'letter','Spare thy red ink this once.','这一回，别用红笔。'],
  [9.20,12.09,'note',verse[0][0], '你圈起「永远」，问我「究竟是几点？」', '“At what hour, I pray?”'],
  [15.54,17.88,'question',...verse[12]],
  [18.25,20.65,'thought','Yet one word must I mend.','……还是得改一个字。'],
  [20.845,22.20,'proof',question[1].slice(0,-1),'送我一程'],
  [24.66,29,'answer',...verse[13]]
]
export function cueAt(t){
  const row=titles.find(([a,b])=>t>a&&t<b)
  if(!row)return null
  const [start,end,id,line,zh,extra]=row
  const layer=id==='proof'?1:id==='answer'?2:id==='note'?3:0
  return {id,line,zh,extra,layer,clock:t-start,
    alpha:ease((t-start)/.235)*ease((end-t)/.18)}
}

// Positions are in fractions of the rendered frame, not the browser window.
const placements={
  title:[.226,.725,.421],
  request:[.48,.905,.438],
  letter:[.194,.718,.37],
  note:[.244,.326,.45],
  question:[.251,.319,.474],
  thought:[.797,.663,.366],
  proof:[.723,.574,.351],
  answer:[.728,.56,.429]
}
export function lettering({clock:t,id},ratio){
  const [x,y,w]=placements[id]
  const fit=ease((ratio-.95)/.49)
  const span=w*fit+(id==='proof'?.73:.956)*(1-fit)
  const top=id==='title'?.783:id==='proof'?.781:.815
  const shift=.012*(1-ease(t/.65))
  return [.5+(x-.5)*fit,top+(y-top)*fit+shift,span,span*ratio/3]
}

// One colour plate per cue. The lower half is exposed by the projector
// stroke by stroke, so the correction also works when scrubbing backwards.
export function typeset({id,line,zh,extra,layer}){
  const sheet=document.createElement('canvas')
  sheet.width=1536;sheet.height=layer?1024:512
  const g=sheet.getContext('2d')
  const cream='#fff3da',gold='#ffca8c',red='#ff7956'
  const song='"Songti SC","Source Han Serif SC","Noto Serif CJK SC",SimSun,serif'
  const roman='Georgia,"Times New Roman",serif'
  g.lineCap='round';g.lineJoin='round';g.textBaseline='middle';g.textAlign='center'
  function write(words,x,y,h,color=cream,font=printing,limit=1430){
    g.save()
    const style=font===bookhand?'700 ':font===printing?'italic 500 ':''
    g.font=style+h+'px '+font
    const fit=Math.min(1,limit/g.measureText(words).width)
    if(fit<1)g.font=style+(h*fit)+'px '+font
    g.shadowColor='#150910';g.shadowBlur=13;g.shadowOffsetY=5
    g.fillStyle=g.strokeStyle=color;g.lineWidth=h*fit*(font===song?.026:.013)
    g.strokeText(words,x,y)
    g.fillText(words,x,y)
    g.restore()
  }
  function rule(x,y,a,b,color=gold,size=3){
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
  const shade=g.createRadialGradient(768,260,65,768,260,782)
  shade.addColorStop(0,'rgba(22,11,20,.52)')
  shade.addColorStop(1,'rgba(22,11,20,0)')
  g.save();g.translate(0,169);g.scale(1,.335)
  g.fillStyle=shade;g.fillRect(0,-470,1536,1460);g.restore()
  if(id==='title'){
    rule(488,74,663,74);rule(873,74,1048,74)
    write('XIV',768,73,60,gold,roman)
    write(line,764,257,212,cream,bookhand)
    write([...zh].join('　'),768,401,72,gold,song)
  }else if(id==='request'){
    // The English text is legible on the letter in this insert.
    write(zh,768,256,71,cream,song)
  }else if(id==='note'){
    write(line,768,151,96)
    g.translate(0,512)
    write(extra,768,268,130,gold,bookhand)
    write(zh,768,387,61,cream,song)
  }else if(id==='question'){
    write('21 : 17     ·     Platform II',768,107,69,gold)
    write(line,768,242,130,cream,bookhand)
    write(zh,768,380,65,cream,song)
  }else if(id==='proof'){
    write(line.split(correction.en[0])[0].trim(),652,246,162)
    write(correction.en[0],966,246,162)
    write(zh,545,410,76,cream,song)
    g.translate(0,512)
    rule(855,280,1080,216,red,12)
    g.save();g.translate(1095,97);g.rotate(-.089)
    write(correction.en[1],0,0,183,gold,bookhand);g.restore()
    rule(758,411,850,411,gold,5);rule(850,411,829,398,gold,5);rule(850,411,829,424,gold,5)
    write(zh.replace(...correction.zh),1066,410,76,gold,song)
  }else if(id==='answer'){
    write(line,768,149,133,cream,bookhand)
    write(zh,768,288,70,cream,song)
    g.translate(0,512)
    rule(437,405,622,405)
    flower(671,405,32)
    write('Claude',934,412,145,gold,bookhand)
  }else{
    write(line,768,207,136,cream,bookhand)
    write(zh,768,335,71,gold,song)
  }
  return sheet
}
