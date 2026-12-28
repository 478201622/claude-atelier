import {editions} from './library.js'

// Typeset the small edition once. All lettering and ornaments are drawn
// into the same atlas for the front, back, inner leaves and the stationery.
const edge=512
const serif='"Yu Mincho","MS Mincho","Songti SC",SimSun,serif'
export function printAtlas(){
 const paper=document.createElement('canvas')
 paper.width=paper.height=edge*4
 const g=paper.getContext('2d')
 const leaf='#ffdaa0',copper='#ee9256',umber='#633120'
 const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const rule=(color,width,x,y,w,h)=>{
   g.strokeStyle=color;g.lineWidth=width;g.strokeRect(x,y,w,h)
 }
 function line(color,width,...p){
   g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...p[0])
   for(const q of p.slice(1))g.lineTo(...q)
   g.stroke()
 }
 function letter(txt,x,y,size,color=umber,font=serif,max=440){
   g.fillStyle=color;g.textAlign='center';g.textBaseline='middle'
   g.font=size+'px '+font;g.fillText(txt,x,y,max)
 }
 function rays(x,y,r,color,pointed=false){
   g.save();g.translate(x,y)
   for(let i=0;i<12;i++){
     g.rotate(Math.PI/6)
     g.fillStyle=color;g.beginPath()
     g.moveTo(-.062*r,.21*r)
     g.quadraticCurveTo(-.119*r,.85*r,0,r)
     g.quadraticCurveTo(.119*r,.85*r,.062*r,.21*r)
     if(!pointed)g.lineTo(0,.14*r)
     g.closePath();g.fill()
   }
   g.beginPath();g.arc(0,0,.115*r,0,Math.PI*2);g.fill()
   g.restore()
 }
 function corners(color,weight=1){
   for(const x of [1,-1])for(const y of [1,-1]){
     g.save();g.translate(x===1?0:edge,y===1?0:edge);g.scale(x,y)
     line(color,3*weight,[36,79],[46,79],[46,51],[57,51],[57,42],[88,42],[88,34])
     line(color,3*weight,[34,90],[54,90],[54,64],[73,64],[73,54],[106,54])
     g.fillStyle=color
     for(const [x0,y0,w] of [[65,75,6],[82,83,4],[86,64,3],[74,96,3],[118,55,4],[55,102,3]]){
       g.save();g.translate(x0,y0);g.rotate(Math.PI/4);g.fillRect(-w,-w,w*2,w*2);g.restore()
     }
     g.restore()
   }
 }
 function panel(i,color,paint){
   g.save();g.translate(i%4*edge,Math.floor(i/4)*edge)
   g.beginPath();g.rect(0,0,edge,edge);g.clip()
   rect(color,0,0,edge,edge)
   paint()
   g.restore()
 }
 for(let k=0;k<2;k++)panel(k,k?'#41232a':'#412128',()=>{
   const x=g.createLinearGradient(0,0,512,480)
   x.addColorStop(0,'#60372a');x.addColorStop(.56,'#3a1d20');x.addColorStop(1,'#522a21')
   rect(x,0,0,512,512)
   rule('#a86638',6,18,16,476,480)
   rule(leaf,2.8,28,27,456,458)
   rule('#c57934',1.8,35,34,442,444)
   corners(leaf,1.14)
   if(k){
     g.save();g.scale(1,.6)
     rays(256,421,58,'#df944b')
     g.restore()
   }else{
     g.save();g.scale(1,.607)
     rays(256,345,119,copper)
     g.restore()
     line('#dfab62',1.7,[325,438],[390,438],[400,430],[410,438],[427,438])
   }
 })
 panel(2,'#733b27',()=>{rule('#d6884f',8,12,11,488,490);rays(256,256,134,leaf)})
 panel(3,'#f5e1bd',()=>{})
 editions.book.forEach(({title,tag,text,note},i)=>{
   panel(4+i,'#fff1d5',()=>{
     rule('#d19b5f',2,29,29,454,454);corners('#be874c',.61)
     letter('月  读  星  轨',256,119,17)
     rays(256,195,43,'#c96538')
     letter(title,256,273,41)
     letter(tag.split('').join(' '),256,323,22,'#a44721','Georgia,serif')
     letter('—    0'+(i+1)+'    —',256,426,18)
   })
   panel(7+i,'#fff1d5',()=>{
     rule('#cf9858',1.8,22,21,468,470)
     const rows=wrap(text,12)
     if(!i){
       rows.forEach((l,j)=>letter(l,256,144+56*j,37))
       letter(note,256,362,20,'#954629',serif,411)
     }else{
       const gap=Math.min(36,361/(rows.length-1))
       rows.forEach((l,j)=>letter(l,256,255+(j+.5-rows.length*.5)*gap,i===1?21:24,umber,serif,401))
     }
     letter(String(2*i+3),256,457,17,'#a5482a','Georgia,serif')
   })
 })
 function wrap(body,width){
   return body.split('\n').flatMap(t=>{
     const rows=[]
     if(!t)return ['']
     while(t.length>width){
       const n='，。！、？'.includes(t[width])?width+1:width
       rows.push(t.slice(0,n));t=t.slice(n)
     }
     return [...rows,t]
   })
 }
 panel(10,'#fff3df',()=>{
   rule('#dab480',2,12,10,488,492)
   for(let i=0;i<17;i++){
     g.save();g.translate(32+28*i,466);g.rotate(-Math.PI*.25)
     rect(i%2?'#357c85':'#db6348',-7,-7,14,14);g.restore()
   }
   line('#bb946e',3,[0,28],[256,302],[512,28])
 })
 panel(11,'#f9e5c9',()=>{
   rule('#c39363',2,14,183,484,315)
   rule('#ae5a38',4,294,31,63,94);rays(325,78,25,'#ae5a38')
   for(let j=0;j<3;j++)line('#aa8465',1.8,[84,243+58*j],[413,243+58*j])
 })
 editions.letter.forEach(({title,text,sign},i)=>panel(12+i,'#ffefdb',()=>{
   rule('#ca9058',2,13,18,486,476)
   letter(title,256,85,32,'#ad4726')
   const rows=wrap(text,15)
   rows.forEach((l,j)=>letter(l,256,154+38*j,22,umber,serif,421))
   letter(sign,330,439,18)
   rays(60,438,23,'#b44b30')
 }))
 panel(15,'#ac3020',()=>{
   g.beginPath();g.arc(256,256,225,0,Math.PI*2);g.lineWidth=11;g.strokeStyle='#ffbaa0';g.stroke()
   rays(256,256,174,'#ffc280')
 })
 return paper
}
