// Original texts for the local festival. The heading, page on the 3D prop
// and accessible reading copy always use the same entry, including photos.
export const editions={
 book:[
  {tag:'HAIKU',title:'渡口',text:'春の川\n舟より先に\n花ひとつ',note:'春水上，一瓣樱花比船先靠岸。'},
  {tag:'SONNET',title:'夜航十四行',text:'桥下的水收下第一盏灯，\n你在桥上拆开第二颗星。\n纸翼擦过晚樱，没惊动风，\n只碰响你袖口的一枚铃。\n我把那声音藏进书脊，\n夹在昨夜和明早之间。\n每翻一页，就有一尾锦鲤\n把月光游成细细的线。\n后来船靠岸，灯市散了，\n潮水替我们抹去脚印。\n你问夜色都去了哪里，\n我听见铃声在纸里回音。\n合上书吧，等第一班渡船，\n我们把这一夜从头读完。'},
  {tag:'OPUS',title:'灯笼校对记',text:'摊主请我校对桥上的一排灯笼。\n\n第三盏少了一个点。等我蘸好墨，一只萤火虫恰好落在那里。\n\n我收起笔，给它留了个位置。'}
 ],
 letter:[
  {tag:'01',title:'给明天的你',text:'如果你醒得早，替我去一趟太鼓桥吧。\n\n我把书签夹在了桥栏里。上面那道蓝，是天快亮时，海水偷偷添的。',sign:'在灯市收摊以后'},
  {tag:'02',title:'致摆渡人',text:'昨夜坐你的船，我把找零的一枚星币掉进了河里。\n\n今天过桥，看见水面多了一颗星。下次过河，请让我再付一次船钱。',sign:'表参道的读者'},
  {tag:'03',title:'屋檐上的回信',text:'你送来的那只纸鹤，翅膀里藏着半句诗。\n\n我添了下半句，折成一架纸飞机。如果风向合适，抬头就能读到。',sign:'满月下，茶还温着'}
 ]
}
export const literary=key=>key==='book'||key==='letter'
export const literaryGrip={book:['空手','捧书','翻阅'],letter:['空手','持信','展信']}

// A page turn runs on the game clock, once per tick. Reflections, paused
// poses and repeated HDR samples must not advance it or turn another page.
export const readingTime={
  book:{open:1.58,turn:2.08},
  letter:{open:2.84,turn:2.12}
}

export function library(){
 const saved={book:0,letter:0}
 let kind='',open=0,turn=0,shown=false
 const flow={
   blocked:false,
   get kind(){return kind},
   get spread(){return open},
   get index(){return saved[kind]||0},
   get visible(){return shown&&!!kind},
   set(key,grip,instant=false){
     const next=grip!=='free'&&literary(key)?key:''
     if(next!==kind||instant){
       if(next!==kind)flow.blocked=false
       kind=next;turn=0;open=grip==='staff'?1:0
       shown=!!kind&&open===1
     }
     if(grip!=='staff')shown=false
     else if(kind)shown=true
   },
   turn(){
     if(!shown||!kind||open<1||turn)return false
     turn=.0001
     return true
   },
   advance(dt,grip,snap=false){
     if(!kind)return
     const goal=grip==='staff'?1:0
     if(snap){open=goal;turn=0;return}
     if(!dt)return
     const timing=readingTime[kind]
     if(turn>0){
       // A second motion must not fold the book through the fingers.
       // An early close puts the sheet back; past the gutter, finish it.
       const back=!goal&&turn<.5
       const remaining=timing.turn*(back?turn:1-turn)
       if(dt<remaining){
         turn+=(back?-1:1)*dt/timing.turn
         return
       }
       if(!back)saved[kind]=(saved[kind]+1)%editions[kind].length
       turn=0;dt-=remaining
     }
     open+=Math.sign(goal-open)*Math.min(Math.abs(goal-open),dt/timing.open)
   },
   sample(){
     if(!kind)return null
     const page=saved[kind],next=(page+1)%editions[kind].length
     return {kind,open,page,next,turn,reading:turn>=.5?next:page}
   }
 }
 return flow
}
