// Rectified layout of the supplied desk. Millimetres cannot be inferred
// from the perspective photo. Coordinates below are artwork units only.
import {logo} from './artwork.js'
export const controls=[
 ['mode',92,107,'OPERATION MODE','key','O'],['parkKey',213,107,'PARK RIDE ENABLE','tag','K'],
 ['ack',88,409,'ACKNOWLEDGE','green','A'],['reset',212,409,'EMERGENCY RESET','green','F'],
 ['lockout',986,109,'E-STOP LOCKOUT','lock','L'],['estop',1116,109,'ESTOP','stop','X'],
 ['rideStart',986,260,'RIDE START','green','Z'],['rideStop',1116,260,'RIDE STOP','red','C'],
 ['stationStart',986,409,'STATION START','green','V'],['stationStop',1116,409,'STATION STOP','red','B'],
 ...[2,1,0].map((k,i)=>['dispatch',75+i*131,579,'DISPATCH CAR '+(k+1),'dome',String(k+1),k]),
 ['pv',600,579,'PANELVIEW ENABLE','black','P'],
 ...[2,1,0].map((k,i)=>['release',863+i*131,579,'CAR '+(k+1)+' RESTRAINT RELEASE','amber','EWQ'[i],k])
]
export const lampKey=([name,,,,,,k])=>name+(k??'')
const keys=['mode','parkKey','estop','lockout']
export const buttons=controls.map(c=>{
 const [name,x,y,text,type,key,k]=c
 const attr=name==='pv'?'id="pvEnable"':'data-cmd="'+name+'"'
 return '<button '+attr+(k==null?'':' data-pos="'+k+'"')+' '+(keys.includes(name)?'data-key="'+(name==='parkKey'?'park':name)+'"':'data-lamp="'+lampKey(c)+'"')+' aria-label="'+text+'" title="'+text+' · '+key+'" style="left:'+x/12+'%;top:'+y/6.6+'%"></button>'
}).join('')
const palette={green:['#064328','#4cff81'],dome:['#003820','#55fc75'],amber:['#9a4010','#ffb02c'],red:['#490e19','#ff332e'],black:['#171c27','#171c27']}
function brush(g){
 const stops=(a,colors)=>{colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
 const metal=stops(g.createLinearGradient(-33,0,33,0),['#59616b','#d1dce5','#fff','#515969','#232939','#696d77','#d3e4ef','#8c94a0','#fff','#626973'])
 const ring=stops(g.createConicGradient(-.45,0,0),['#647080','#eef6ff','#7e8891','#39414b','#bec8da','#fff','#606d7c','#cedce7','#657081'])
 const circle=(x,y,r,c,h=r)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,h,0,0,7);g.fill()}
 const rect=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 return {metal,ring,circle,rect,stops}
}
function hardware(g,type,lit,down){
 const {metal,ring,circle,rect,stops}=brush(g)
 const big=type==='dome',r=big?45:32
 g.save()
 g.shadowColor='#0c1d2a9c';g.shadowBlur=11;g.shadowOffsetY=8;g.shadowOffsetX=4
 circle(0,3,r+2,'#343639');g.restore()
 circle(0,3,r+1,metal);circle(0,0,r,ring);circle(0,0,r-3,'#333944')
 rect(-r+3,-14,(r-3)*2,17,metal)
 for(let j=0;j<3;j++)circle(0,-j*2,r-2,j===1?'#5e6266':ring,r-6)
 if(type==='key'||type==='tag'){
  rect(-26,-23,52,21,metal)
  circle(0,-21,26,ring,22);circle(0,-21,21,'#535964',18);circle(0,-21,19,metal,17)
  g.translate(0,-21);g.rotate(lit?.55:-.55)
  rect(-3,-12,6,23,'#10171c',1)
  if(type==='tag'){
   rect(-11,-19,22,28,ring,5);circle(0,-10,5,'#3e4a52')
   g.strokeStyle='#dddfe2';g.lineWidth=3;g.beginPath();g.ellipse(4,-23,12,22,-.6,0,7);g.stroke()
   g.rotate(lit?-1.06:-.31)
   g.shadowColor='#19151980';g.shadowOffsetY=4;g.shadowBlur=6
   rect(-16,-4,33,98,'#c1c7c9',4);g.shadowColor='transparent';rect(-14,-2,29,93,'#eceeef',4)
   circle(0,4,4,'#383536')
   for(let y=22;y<80;y+=3)rect(-10,y,20,1+(y%7)*.19,'#30343a')
  }
  return
 }
 if(type==='lock'){
  rect(-42,-44,84,80,'#a46216',6);rect(-42,-51,84,79,'#eaa433',5)
  circle(0,-17,38,'#74211a');circle(0,-20,35,'#4b1116');circle(0,-22,30,'#751918')
  g.translate(0,-23);g.rotate(lit?1.4:-.18)
  rect(-10,-28,20,58,'#390f0f',5);rect(-9,-32,18,57,'#952625',4);rect(-7,-30,3,52,'#e06149',2);return
 }
 if(type==='stop'){
  const y=lit?-13:-29
  rect(-24,y,48,-y,'#781517')
  circle(0,y,32,metal,29);circle(0,y-5,32,ring,27);circle(0,y-5,20,'#371627',17);circle(0,y-6,16,'#800e19',14);circle(-5,y-11,6,'#ff878733',3);return
 }
 const guard=!big&&type!=='black',z=guard?-27:-10
 if(guard){
  rect(-28,z,56,22,metal)

 }
 circle(0,z,r-3,ring,r-6);circle(0,z,r-6,'#091519',r-9)
 const [dark,light]=palette[type],radius=r-(big?6:10)
 const grad=stops(g.createRadialGradient(-3,z+2,2,0,z,radius),lit?['#ffffb9',light,light,dark]:['#070d10',dark,'#12171c'])
 g.save()
 if(lit){g.shadowBlur=24;g.shadowColor=light}
 circle(0,z,radius,grad,radius*.9);g.restore()
 for(let i=3;i<radius;i+=3){
  g.beginPath();g.ellipse(0,z,i,i*.9,0,0,7);g.strokeStyle=lit?'#32271b77':'#deeaff34';g.lineWidth=1.3;g.stroke()
 }
 if(guard){
  // Polished sleeve wall below the projecting rim, with two open ports.
  for(const d of [-1,1]){
   g.save();g.translate(d*18,1);g.rotate(-d*.55)
   circle(0,0,5.4,'#eef5f8',7.4);circle(.2,-.8,4.9,'#303539',6.9)
   circle(d*.7,-1.7,4.4,'#0e191a',5.6);g.restore()
  }
 }
 if(big){circle(-13,z-17,17,'#d3faff55',7);circle(22,z+9,10,'#c4e0ed44',17)}
 circle(-8,z-9,6,'#fff3',2)
 if(down)circle(0,z,radius,'#0004')
}
function basePlate(ctx){
 const {rect,stops}=brush(ctx)
 rect(0,0,1200,660,'#d8dee2')
 rect(26,39,248,510,'#008965',13);rect(924,39,248,508,'#008965',13)
 rect(26,10,248,152,'#ab242c',14);rect(26,139,248,24,'#ab242c')
 rect(924,10,248,152,'#e1c833',14);rect(924,139,248,24,'#e1c833')
 rect(26,473,1146,164,'#008965',8);rect(26,474,1146,2,'#14282255')
 const glare=stops(ctx.createLinearGradient(0,0,1150,613),['#274b7044','#c7ecff13','#fcffff29','#2e578022'])
 rect(0,0,1200,660,glare)
 let seed=2024
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let n=0;n<43000;n++)rect(random()*1200,random()*660,random()*2+.4,1.2,n%2?'#fff2':'#04192714')
 for(const x of [294,879]){
  for(let i=0;i<125;i++)rect(x+random()*31,414+random()*54,random()*3,random()*6,'#73422c6b')
  rect(x,85,30,353,'#151821',3)
 }
 ctx.textAlign='center';ctx.fillStyle='#14262a'
 for(const [name,x,y,txt] of controls){
  const lines=txt.replace('OPERATION MODE','OPERATION|MODE').replace('PARK RIDE ENABLE','PARK RIDE|ENABLE').replace('E-STOP ','E-STOP|').replace('EMERGENCY ','EMERGENCY|').replace('STATION ','STATION|').replace('DISPATCH ','DISPATCH|').replace('PANELVIEW ','PANELVIEW|').replace(/(CAR .) RESTRAINT RELEASE/,'$1|RESTRAINT|RELEASE').split('|')
  ctx.font='bold 15px Arial, sans-serif'
  lines.forEach((l,i)=>ctx.fillText(l,x,y-(y>500?58:y===109?65:62)-(lines.length-1-i)*15,116))
 }
 ctx.font='bold 10px Arial';ctx.fillText('AUTO',56,62);ctx.fillText('MANUAL',131,62)
 // Recessed terminal. The interactive LCD fits over this view on the station desk.
 rect(330,68,544,370,'#888c99',18);rect(330,61,544,368,'#c0c8d8',17)
 rect(349,75,506,16,'#2462aa',6);ctx.font='bold italic 11px Arial';ctx.fillStyle='#eee';ctx.fillText('Allen-Bradley',401,87);ctx.fillText('PanelView Plus 1000',785,87)
 rect(398,100,408,304,'#747c8c',7);rect(414,108,376,283,'#252f42')
 logo(ctx,429,157,338,159,'login')
}
export function deskPainter(canvas){
 canvas.width=2400;canvas.height=1320
 const g=canvas.getContext('2d'),base=document.createElement('canvas')
 base.width=canvas.width;base.height=canvas.height
 const ctx=base.getContext('2d');ctx.scale(2,2);basePlate(ctx)
 let last=''
 return function draw(lights,keyed,pressed,t){
  const status=controls.map(c=>{
   const k=lampKey(c),st=lights[k]
   return (keyed[c[0]]||st?.on||st?.flash&&t%1<.5?1:0)+(pressed.has(k)?2:0)
  })
  const key=status.join('')
  if(key===last)return false
  last=key
  g.drawImage(base,0,0)
  controls.forEach((c,i)=>{
   g.save();g.scale(2,2);g.translate(c[1],c[2]+(status[i]>1?5:0));hardware(g,c[4],!!(status[i]&1),status[i]>1);g.restore()
  })
  return true
 }
}
export function splash(){
 const c=document.createElement('canvas');c.width=850;c.height=360
 logo(c.getContext('2d'),38,20,760,325,'login')
 return c.toDataURL()
}
