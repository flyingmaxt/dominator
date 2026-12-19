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
function brush(g){
 const stops=(a,colors)=>{colors.forEach((c,i)=>a.addColorStop(i/(colors.length-1),c));return a}
 const rect=(x,y,w,h,c,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}
 return {rect,stops}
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
// The printed sheet: colour blocks, legends and the PanelView artwork, drawn at
// twice the artwork units. The hardware on top of it is 3D (desk.js).
export function plateCanvas(){
 const c=document.createElement('canvas');c.width=2400;c.height=1320
 const ctx=c.getContext('2d');ctx.scale(2,2);basePlate(ctx)
 return c
}
export function splash(){
 const c=document.createElement('canvas');c.width=850;c.height=360
 logo(c.getContext('2d'),38,20,760,325,'login')
 return c.toDataURL()
}
