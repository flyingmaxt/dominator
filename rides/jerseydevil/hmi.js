// The touchscreen on Jersey Devil Coaster's panel. No picture shows this
// ride's own pages; the page OPERATIONS follows the player's photograph of the
// screen of Stunt Pilot, the same maker's ride with the same controls: the
// loop with its pairs of switches (white clear, yellow made), a label for every
// block, the course time, TRAIN STATUS with its four colors and the row of
// states along the bottom. The pages behind its two buttons are estimates
// (REALISM.md). Only what the controls sense is on any of them.
import {xAt,CARS,table,brakes} from './track.js'
import {racks,analog} from './io.js'
import {manualNames} from './manual.js'
import {chainLook} from './power.js'

export const pages=['OPERATIONS','TRAIN DETAIL','MENU','MANUAL','TRANSFER','STATUS','ALARMS','DAILY TESTS','I/O MONITOR','ALARM HISTORY','TRAIN TIMES']
export const W0=800,H0=500
const blue='#1746d6',white='#e4e8ee',yellow='#ffe536',green='#17bf22',red='#e5201d',panel='#b7c1cb',ink='#1d2228'
// The loop as it runs on the screen, and where each pair of switches stands.
const X0=118,X1=690,Y0=80,Y1=372
const top=(id,x)=>[id,x,Y0,'h'],right=(id,y)=>[id,X1,y,'v'],bottom=(id,x)=>[id,x,Y1,'b'],left=(id,y)=>[id,X0,y,'u']
export const spots=[
 left('PS1',312),left('PS2',242),left('PS3',172),top('PS4',192),top('PS5',238),top('PS6',284),
 top('ST1',356),top('ST2',406),top('ST3',456),top('ST4',506),top('ST5',556),
 right('LF1',116),right('LF2',152),right('LF3',190),right('LF4',228),right('LF5',264),right('LF6',300),
 bottom('CR1',652),bottom('CR2',608),bottom('BB1',562),bottom('BB2',526),bottom('BB3',490),bottom('BB4',454),
 bottom('CR3',410),bottom('CR4',368),bottom('BR1',300),bottom('BR2',258),bottom('BR3',216),bottom('BR4',174)
]
const labels={prestation:['Prestation',238,112,138],station:['Station',456,112,138],lift:['Lift',636,208,74],course:['Course 1',622,342,122],block:['Block Brake',491,342,136],course2:['Course 2',360,342,122],brakes:['Brakes',220,342,122]}
const arrows=[[152,Y0,0],[320,Y0,0],[606,Y0,0],[X1,334,1],[336,Y1,2],[X0,206,3],[X0,344,3]]
// ---- Buttons of a page: [left, top, right, bottom], what they say and do.
const go=(page,box,label=pages[page])=>({box,label,hit:{kind:'page',page,label:'Screen · '+pages[page]}})
const nav=[go(0,[640,398,792,441],'GO TO\nOPERATIONS'),go(2,[640,449,792,492],'GO TO\nMENU')]
const hand=(id,box,label)=>({box,label,id,hit:{kind:'manual',id,label:'Screen · '+manualNames[id]}})
const rows=[['BRAKES','brakes'],['TURN','turn'],['PRESTATION','pre'],['STATION','station']]
const seatBox=k=>{const x=34+(CARS-1-k)*61.4;return [x,150,x+56,236]}
const move=(x,kind,delta,label)=>({box:[x,412,x+154,474],label,hit:{kind,delta,label}})
export const modules=racks.flatMap((r,i)=>r.slots.flatMap((m,j)=>m.points||m.kind==='analog'?[{...m,rack:i,slot:j,points:m.points??analog}]:[]))
const lists={
 0:[go(1,[640,398,792,441],'GO TO\nTRAIN DETAIL'),go(2,[640,449,792,492],'GO TO\nMENU')],
 1:[...nav,...Array.from({length:CARS},(_,k)=>({box:seatBox(k),seat:k,hit:{kind:'seat',k,label:'Screen · car '+(k+1)}})),
  ...[['release','RELEASE'],['lock','LOCK'],['bypass','BYPASS']].map(([act,label],i)=>({box:[34+i*98,300,124+i*98,346],label,act,hit:{kind:'act',act,label:'Screen · '+label}})),
  ...[['release','RELEASE\nALL'],['lock','LOCK\nALL']].map(([act,label],i)=>({box:[358+i*98,300,448+i*98,346],label,act,all:true,hit:{kind:'act',act,all:true,label:'Screen · '+label.replace('\n',' ')}})),
  {box:[640,300,766,346],label:'OTHER\nTRAIN',other:true,hit:{kind:'train',label:'Screen · other train'}}],
 2:[1,3,4,5,6,7,0].map((p,i)=>go(p,[120+(i%2)*290,110+Math.floor(i/2)*92,390+(i%2)*290,176+Math.floor(i/2)*92])),
 3:[...nav,...rows.flatMap(([,k],i)=>[...i>1?[hand(k+'Rev',[230,92+i*56,380,136+i*56],'◄  REVERSE')]:[],hand(k+'Fwd',[396,92+i*56,546,136+i*56],'FORWARD  ►')]),hand('blockFwd',[230,316,380,360],'BLOCK BRAKE\nFORWARD ►'),hand('liftFwd',[396,316,546,360],'LIFT\nFORWARD ►')],
 4:[...nav,hand('toMain',[500,84,642,122],'TABLE TO\nMAIN TRACK'),...table.lanes.map((_,i)=>hand('toBay'+(i+1),[500,132+i*48,642,170+i*48],'TABLE TO\nBAY '+(i+1))),hand('preFwd',[656,84,790,122],'PRESTATION\nFORWARD ►'),hand('preRev',[656,132,790,170],'◄ PRESTATION\nREVERSE'),hand('storeOut',[656,228,790,266],'STORAGE\nTIRES OUT'),hand('storeIn',[656,276,790,314],'STORAGE\nTIRES IN')],
 5:[...nav,go(8,[34,398,202,464]),go(10,[212,398,364,464])],
 6:[...nav,go(9,[34,414,230,474]),...Array.from({length:6},(_,i)=>({box:[682,86+i*30,766,112+i*30],alarm:i,hit:{kind:'ackOne',i,label:'Acknowledge alarm'}}))],
 8:[...nav,move(34,'slot',-1,'◄ MODULE'),move(210,'slot',1,'MODULE ►'),go(5,[390,412,562,474])],
 9:[...nav,move(34,'history',-1,'◄ NEWER'),move(210,'history',1,'OLDER ►'),go(6,[390,412,562,474])],
 10:[...nav,go(5,[34,412,198,474])],
 7:[...nav,{box:[34,84,204,132],label:'START\nBRAKE TEST',test:true,hit:{kind:'test',label:'Screen · START BRAKE TEST'}}]
}
export const buttonsOf=page=>lists[page]||lists[0]
// The trains at the platform, the front one first, and the one the page is on.
export const atPlatform=s=>s.trains.filter(t=>t.phase==='station'&&!t.lane).sort((a,b)=>xAt(b.s)-xAt(a.s))
// Pin a selection to a platform visit, even when the other train leaves first.
const visit=t=>t?t.id+'/'+(t.visit??0):null
export function detailTrain(s,view){
 const l=atPlatform(s)
 return l.find(t=>visit(t)===view.target)??l[0]??null
}
export function syncDetail(s,view,swap=false){
 const l=atPlatform(s),current=detailTrain(s,view)
 const t=swap&&l.length>1?l.find(x=>x!==current):current
 const target=view.page===1&&s.desk.power&&s.time>=s.screenBack?visit(t):null
 if(target!==view.target||!target)view.seat=null
 view.target=target;view.canSwap=!!target&&l.length>1
 return t
}
// What is touched at u, v (0 to 1 across and down).
export function hmiHit(u,v,view={}){
 const x=u*W0,y=v*H0,b=buttonsOf(view.page||0).find(({box:[a,b,c,d]})=>x>a-3&&x<c+3&&y>b-3&&y<d+3)
 if(b?.alarm!=null)return view.pending?.[b.alarm]?{...b.hit,text:view.pending[b.alarm]}:null
 return !b||b.other&&!view.canSwap?null:b.hit
}
// Changes when the picture has to be drawn again.
export function hmiStamp(s,view){
 const q=s.sensed,t=(view.page||0)===1?detailTrain(s,view):null
 return JSON.stringify([view,view.page===8&&modules[view.slot??0].points.map(([,f])=>f?.(s)),s.alarmLog[0]?.at,q.moving,q.timed,q.made,q.blocks,q.seats,q.train,q.ack,q.enable,q.course==null?null:Math.round(q.course*10),q.lastCourse,Math.round(q.chain*10),q.station,q.lift,q.run,Math.round(q.wind),Math.round(q.air),q.mode,q.table.at,Math.round(q.table.z*20),q.stored,q.prosafe,s.alarms,s.activeFaults.map(f=>f.text),s.inhibits,s.manualBlock,s.tableBlock,Object.keys(s.jog),t&&t.seats.map(x=>[s.seatState(x),x.released,x.sensed]),t?.id,s.desk.bypass,s.brakeTest?.n,Math.floor(s.time)])
}
// The touchscreen after a cold start or a restart of its own.
function starting(g,W,H,left){
 g.setTransform(W/W0,0,0,H/H0,0,0);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#e4e8ee'
 font(g,17);g.fillText(left>13?'STARTING':left>5?'LOADING APPLICATION':'CONNECTING TO THE CONTROLLER',W0/2,H0/2-26)
 g.strokeStyle='#8d98a3';g.lineWidth=1.5;g.strokeRect(W0/2-130,H0/2,260,16);g.fillStyle=blue;g.fillRect(W0/2-127,H0/2+3,254*Math.max(0,Math.min(1,1-left/20)),10)
}
// The brakes by where they are, for the page DAILY TESTS.
const groups=[['BLOCK BRAKE','BB'],['FINAL BRAKES','FB'],['TURN','TB'],['PRESTATION','PB'],['STATION','SB']].map(([n,k])=>[n,brakes.map((b,i)=>b.id.startsWith(k)?i:-1).filter(i=>i>=0)])
const stops=[['OPERATOR PANEL','desk'],['UNLOAD PANEL','box'],['LIFT PANEL','lift'],['BLOCK BRAKE PANEL','block'],['FINAL BRAKES PANEL','brakes'],['TRANSFER PANEL','transfer']]
const font=(g,px,w='')=>{g.font=w+' '+px+'px Arial, sans-serif'}
export const colors={needs:yellow,locked:green,unlocked:red,bypassed:white}
export function drawHMI(g,W,H,s,view){
 const page=view.page||0
 g.setTransform(1,0,0,1,0,0);g.fillStyle='#030305';g.fillRect(0,0,W,H)
 if(!s.desk.power)return
 if(s.time<s.screenBack){starting(g,W,H,s.screenBack-s.time);return}
 g.setTransform(W/W0,0,0,H/H0,0,0);g.textBaseline='middle'
 const q=s.sensed
 const text=(t,x,y,px=13,color='#fff',align='center',w='')=>{font(g,px,w);g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y)}
 const bevel=(x,y,w,h,fill,hi='#ffffff90',lo='#00000080',b=2)=>{g.fillStyle=fill;g.fillRect(x,y,w,h);g.fillStyle=hi;g.fillRect(x,y,w,b);g.fillRect(x,y,b,h);g.fillStyle=lo;g.fillRect(x,y+h-b,w,b);g.fillRect(x+w-b,y,b,h)}
 const plate=(x,y,w,h)=>{g.beginPath();g.roundRect(x,y,w,h,9);g.fillStyle=panel;g.fill();g.strokeStyle='#58f07a';g.lineWidth=2;g.stroke()}
 const lines=(t,x,y,px,color,gap=px*1.14)=>{const l=t.split('\n');l.forEach((q,i)=>text(q,x,y+(i-(l.length-1)/2)*gap,px,color))}
 // A state in its frame: a small caption over a wide field.
 const state=(cap,val,x,y,w,fill,color='#12161a')=>{bevel(x,y,w,20,'#cfd6dd');text(cap,x+w/2,y+10.5,11,ink);bevel(x,y+20,w,46,'#8d98a3','#00000070','#ffffff90');bevel(x+4,y+24,w-8,38,fill,'#ffffffa0','#00000060');const px=Math.min(19,(w-14)/Math.max(4,val.length)*1.72);text(val,x+w/2,y+43.5,px,color)}
 const now=(at=s.time)=>{const d=new Date((s.date??new Date().toISOString().slice(0,10))+'T00:00:00Z');d.setUTCSeconds((s.startHour??15)*3600+at);const p=n=>String(n).padStart(2,'0'),h=d.getUTCHours();return p(h%12||12)+':'+p(d.getUTCMinutes())+':'+p(d.getUTCSeconds())+(h<12?' AM':' PM')+' '+p(d.getUTCMonth()+1)+'/'+p(d.getUTCDate())+'/'+p(d.getUTCFullYear()%100)}
 bevel(6,6,578,32,blue,'#7fa2ff','#0a1e66');text(pages[page],295,22.5,18);bevel(588,6,206,32,blue,'#7fa2ff','#0a1e66');text(now(),691,22.5,14.5)
 // What stands in the way, as a red strip under the title.
 const bad=[...new Set([...s.alarms,...s.activeFaults.map(f=>f.text)])]
 if(bad.length&&page!==6){bevel(6,40,788,17,red,'#ff9a90','#5c0806',1);text(bad[Math.floor(s.time/2.5)%bad.length]+(bad.length>1?'   ('+(Math.floor(s.time/2.5)%bad.length+1)+'/'+bad.length+')':''),400,49,12,'#fff')}
 const legend=(x,y,color=ink)=>{for(const [i,[t,k]] of [['Needs To Open','needs'],['Locked','locked'],['Unlocked','unlocked'],['Bypassed','bypassed']].entries()){const a=x+(i%2)*170,b=y+Math.floor(i/2)*20;text(t,a,b,11.5,color,'left');bevel(a+100,b-7,15,14,colors[k],'#ffffffa0','#000000a0',1)}}
 for(const b of buttonsOf(page)){
  const [x0,y0,x1,y1]=b.box
  if(b.seat!=null||b.alarm!=null)continue
  if(b.other&&atPlatform(s).length<2)continue
  const on=b.id&&(s.jog[b.id]||b.id==='toMain'&&q.table.at===0||q.table.at&&b.id==='toBay'+q.table.at)
  bevel(x0,y0,x1-x0,y1-y0,on?green:blue,on?'#a8ffb0':'#86a6ff',on?'#07520d':'#0a1e66');lines(b.label,(x0+x1)/2,(y0+y1)/2+.5,b.label.length>18?13:14.5,on?'#062008':'#fff')
 }
 const tag=(t,x,y,w,on,h=22)=>{bevel(x-w/2,y-h/2,w,h,on?yellow:white,'#ffffffc0','#00000070',1.5);text(t,x,y+.5,12.5,ink)}
 if(page===0){
  g.strokeStyle='#1c5cff';g.lineWidth=3.4;g.beginPath();g.roundRect(X0,Y0,X1-X0,Y1-Y0,20);g.stroke()
  for(const [x,y,d] of arrows){g.save();g.translate(x,y);g.rotate(d*Math.PI/2);g.beginPath();g.moveTo(-13,-7);g.lineTo(14,0);g.lineTo(-13,7);g.closePath();g.fillStyle='#7db6ff';g.fill();g.strokeStyle='#fff';g.lineWidth=1.4;g.stroke();g.restore()}
  const sw=(on,x,y,t)=>{bevel(x-7.6,y-8,15.2,16,on?yellow:white,'#ffffffc0','#00000070',1.2);text(t,x,y+.8,10.5,on?'#6d5c00':'#5b646d')}
  for(const [id,x,y,dir] of spots){const m=q.made[id],h=dir==='h'?[-8.4,0]:dir==='b'?[8.4,0]:dir==='v'?[0,-8.8]:[0,8.8];sw(m.A,x+h[0],y+h[1],'A');sw(m.B,x-h[0],y-h[1],'B')}
  for(const [id,[n,x,y,w]] of Object.entries(labels)){const on=q.blocks[id];if(id==='lift'){bevel(x-w/2,y-22,w,44,on?yellow:white,'#ffffffc0','#00000070',1.5);text(n+' -',x,y-8,12.5,ink);text(on?'Occupied':'Clear',x,y+8,12.5,ink)}else tag(n+' - '+(on?'Occupied':'Clear'),x,y,w,on)}
  // The four storage bays.
  for(const n of table.lanes.keys()){const x=17+n*23;g.strokeStyle='#1c5cff';g.lineWidth=3;g.beginPath();g.moveTo(x,186);g.lineTo(x,330);g.stroke();for(const y of [200,316]){sw(q.stored[n],x,y-8.8,'A');sw(q.stored[n],x,y+8.8,'B')}text(String(n+1),x,346,12,'#8fb4ff')}
  plate(200,140,392,114);text(q.train==null?'TRAIN STATUS':'TRAIN '+(q.train+1)+'   /   LAP BARS',396,157,16,ink)
  for(let k=0;k<CARS;k++){const x=214+(CARS-1-k)*30.6,c=q.seats?colors[q.seats[k]]:'#7d8892';bevel(x,171,27.4,30,c,'#ffffffa0','#00000090');text(String(k+1),x+13.7,186.5,11.5,'#123014')}
  legend(252,217)
  {const why=q.run||q.seats?s.inhibits[0]:null;if(why)text(why,396,275,13.5,'#ffe07a')}
  // The course time in its yellow frame.
  bevel(566,266,108,54,yellow,'#fff6a8','#8a7500');text(q.timed==null?'Course Time':'T'+(q.timed+1)+(q.course==null?'  LAST':'  COURSE'),620,276.5,11.5,ink);bevel(572,286,96,28,'#9aa6b1','#00000080','#ffffffb0');text((q.course??q.lastCourse??0).toFixed(2)+' sec',620,300.5,14.5,ink)
  plate(34,402,592,90)
  const bars=!q.seats?['NO TRAIN',white]:q.seats.some(x=>x==='unlocked')?['UNLOCKED',red,'#fff']:q.seats.some(x=>x==='needs')?['OPEN',yellow]:q.seats.includes('bypassed')?['BYPASS',white]:['LOCKED',green]
  state('RIDE MODE',q.mode.toUpperCase(),48,414,128,q.mode==='auto'?white:yellow)
  state('Lap Bars',bars[0],190,414,128,bars[1],bars[2]);state('STATION',q.moving?'MOVING':q.station?'ENABLED':'STOPPED',332,414,128,q.station?green:red,q.station?ink:'#fff');state('LIFT',q.lift?'ACTIVE':'STOPPED',474,414,128,q.lift?green:red,q.lift?ink:'#fff')
  return
 }
 if(page===1){
  const t=detailTrain(s,view),n=t?.seats||[]
  text(t?'TRAIN '+(t.id+1)+' · STATION':'NO TRAIN IN STATION',34,80,17,'#fff','left');if(t){const on=!!t.auth;text('DISPATCH ENABLE · '+(t.enabled?'HELD':on?'DONE':'WAITING'),470,80,13.5,t.enabled||on?'#6dff7c':'#ffe07a','right');text(on?'DISPATCH AUTHORIZED':'OPERATOR ACKNOWLEDGE · '+(t.enabled?'REQUESTED':'WAITING'),766,80,13.5,on?'#6dff7c':'#ffe07a','right')}
  text('REAR',62,132,12,'#8fb4ff');text('FRONT',738,132,12,'#8fb4ff')
  for(let k=0;k<CARS;k++){
   const [x0,y0,x1,y1]=seatBox(k),x=n[k],st=x?s.seatState(x):null
   bevel(x0,y0,x1-x0,y1-y0,x?colors[st]:'#4b545c','#ffffffa0','#00000090');text(String(k+1),(x0+x1)/2,y0+24,20,ink,'center','bold');if(x){text({needs:'NEEDS',locked:'LOCKED',unlocked:'OPEN',bypassed:'BYPASS'}[st],(x0+x1)/2,y0+50,11,ink);if(st==='needs')text('TO OPEN',(x0+x1)/2,y0+64,11,ink);if(x.released)text('RELEASED',(x0+x1)/2,y0+77,9.5,ink)}
   if(view.seat===k){g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(x0-3,y0-3,x1-x0+6,y1-y0+6)}
  }
  const x=n[view.seat]
  if(x)text('SENSOR '+(x.sensed?'1':'0')+'    CYCLED '+(+!!x.cycled)+'    RELEASE '+(+!!x.released),765,379,12,'#aad2ff','right')
  text(view.seat!=null?'CAR '+(view.seat+1):'TOUCH A CAR',179,276,15,view.seat!=null?'#fff':'#ffe07a');text('ALL CARS',452,276,15);legend(36,372,'#cfd8e2')
  text(s.desk.bypass?'BYPASS MODE ON':'BYPASS MODE OFF',34,430,13,s.desk.bypass?'#ffe07a':'#9fb0c0','left');text(q.moving?'STATION MOVING':q.station?'STATION ENABLED · AT REST':'STATION STOPPED · BARS MAY BE RELEASED',34,454,13,q.station?'#ffe07a':'#6dff7c','left')
  return
 }
 if(page===2){text('Select a page.',400,82,14,'#9fb0c0');return}
 if(page===3){
  rows.forEach(([n],i)=>text(n,40,114+i*56,16,'#fff','left'));text('BLOCK / LIFT',40,338,16,'#fff','left')
  const why=s.manualBlock;bevel(560,92,230,44,why?red:green);text(why||'MANUAL ACTIVE',675,114.5,Math.min(15,230/(why||'MANUAL ACTIVE').length*1.55),why?'#fff':ink)
  for(const [i,id] of ['brakes','prestation','station','lift','block'].entries()){const y=160+i*30;text(labels[id][0],560,y,13.5,'#fff','left');tag(q.blocks[id]?'Occupied':'Clear',738,y,96,q.blocks[id])}
  text('Tires run, brakes let the train roll, as long as the button is held.',40,392,13,'#9fb0c0','left');text('MODE  '+q.mode.toUpperCase(),40,430,15,'#fff','left')
  return
 }
 if(page===4){
  plate(24,84,456,232);const z=n=>112+n*43.5,x0=60,x1=440,ways=[0,...table.lanes]
  text('MAINTENANCE BUILDING',356,304,12,ink);for(const n of ways.keys()){const t=n?'BAY '+n:'MAIN TRACK';g.strokeStyle='#5b6670';g.lineWidth=7;g.beginPath();g.moveTo(n?250:x0-16,z(n));g.lineTo(x1+16,z(n));g.stroke();text(t,430,z(n)-17,12,ink,'right');if(n){const d=s.doors[n-1].open;text(d===1?'DOOR UP':d?'DOOR MOVING':'DOOR DOWN',254,z(n)-17,10.5,d===1?'#0b6a16':'#5b6670','left')}}
  const k=Math.max(1,ways.findIndex(w=>w>=q.table.z-1e-6)),f=k-1+(q.table.z-ways[k-1])/(ways[k]-ways[k-1]),y=z(f),on=s.tableTrain;g.strokeStyle=q.table.locked?'#0b8a1a':'#c98a00';g.lineWidth=11;g.beginPath();g.moveTo(74,y);g.lineTo(228,y);g.stroke();text('TABLE',150,y+20,12,ink)
  g.fillStyle='#b3141c';if(on)g.fillRect(80,y-9,142,9);for(const n of [1,2,3,4])if(q.stored[n-1])g.fillRect(270,z(n)-9,142,9)
  const home=q.table.locked?q.table.at===0?'HOME · LOCKED':'BAY '+q.table.at+' · LOCKED':'MOVING';bevel(500,326,290,26,q.table.locked?green:yellow);text('TABLE '+home,645,339.5,14,ink)
  const why=s.tableBlock;bevel(24,330,456,30,why?red:green);text(why||'TRANSFER ACTIVE',252,345.5,15,why?'#fff':ink);text('PROSAFE KEY '+(q.prosafe?'ON':'OFF'),24,392,14,q.prosafe?'#6dff7c':'#ff8d80','left');text('MODE  '+q.mode.toUpperCase(),24,430,15,'#fff','left')
  return
 }
 if(page===5){
  const line=(i,n,v,ok=true)=>{const x=i<8?40:430,y=84+(i%8)*36;text(n,x,y,14,'#cfe0ff','left');bevel(x+196,y-13,150,26,'#0d1420','#000','#3a4a60');text(v,x+271,y+.5,14,ok?'#7dff8c':'#ff7a6c')}
  line(0,'RIDE',q.run?s.stopping?'STOPPING':'RUNNING':'STOPPED',q.run);line(1,'LIFT CHAIN',(q.chain/.3048).toFixed(1)+' FT/S',q.lift);line(2,'LIFT DRIVE',s.liftFault?'FAULT':'OK',!s.liftFault);line(3,'STATION TIRES',q.moving?'RUNNING':q.station?'ENABLED':'STOPPED',q.station);line(4,'AIR PRESSURE',Math.round(q.air)+' PSI',q.air>=95);line(5,'WIND',s.fault('wind')?'NO SIGNAL':Math.round(q.wind)+' MPH',!s.fault('wind')&&q.wind<30);line(6,'TRANSFER TABLE',q.table.locked?q.table.at?'BAY '+q.table.at:'HOME':'MOVING',q.table.locked&&!q.table.at);line(7,'PROSAFE KEY',q.prosafe?'ON':'OFF',q.prosafe)
  text('LIFT   '+Math.round(s.plant.current)+' A    '+Math.round(s.plant.motorC)+' °C',395,428,14,'#a8ceff','left')
  text(s.compareGood?'CHANNELS OK':'CHANNEL MISMATCH',395,451,13,s.compareGood?'#6dff7c':'#ffe07a','left')
  Object.entries(labels).forEach(([id,[n]],i)=>line(8+i,n.toUpperCase(),q.blocks[id]?'OCCUPIED':'CLEAR'));line(15,'LAST COURSE TIME',(q.lastCourse??0).toFixed(2)+' SEC')
  return
 }
 if(page===8){
  const m=modules[view.slot??0]
  text('RACK '+m.rack+'     SLOT '+m.slot+'     '+m.type+'     /     '+m.name,32,86,16,'#b8d7ff','left')
  m.points.forEach(([tag,read],i)=>{
   const x=i<8?34:415,y=116+(i%8)*34,on=read?.(s)
   if(m.kind==='analog'){
    bevel(x,y,350,29,'#131c26','#394858','#050608',1)
    text('CH '+i,x+10,y+15,13,'#88b3e9','left')
    text(tag,x+66,y+15,13,'#fff','left')
    text(on,x+334,y+15,13,on==='NO SIGNAL'?'#ff8383':'#90ef9b','right')
    return
   }
   bevel(x,y,350,29,'#131c26','#394858','#050608',1)
   text((m.kind==='in'?'I':'O')+'.'+String(i).padStart(2,'0'),x+10,y+15,13,'#88b3e9','left')
   text(tag,x+66,y+15,13,read?'#fff':'#76818c','left')
   bevel(x+298,y+4,42,21,on?green:'#344150',undefined,undefined,1)
   text(read?+!!on:'–',x+319,y+15,13)
  })
  return
 }
 if(page===9){
  const start=(view.history??0)*9
  text('OCCURRED                 EVENT',34,80,13,'#9ecbff','left');text('ACKNOWLEDGED',752,80,13,'#9ecbff','right')
  if(!s.alarmLog.length)text('NO EVENTS',92,121,14)
  s.alarmLog.slice(start,start+9).forEach((a,i)=>{
   const y=114+i*31
   text(now(a.at).slice(0,11),34,y,13,'#cfe0ff','left')
   text((a.first?'FIRST  ·  ':'')+a.text,175,y,12.5,a.first?yellow:white,'left')
   text(a.ack==null?'PENDING':now(a.ack).slice(0,11),755,y,13,a.ack==null?'#ff8383':'#90ef9b','right')
  })
  return
 }
 if(page===10){
  const cell=(x,y,t,color='#cfe0ff')=>text(t,x,y,15,color,'left')
  ;['TRAIN','SECTION','ELAPSED','LAST COURSE'].forEach((n,i)=>cell(45+i*182,98,n))
  s.trains.forEach((t,i)=>{
   const y=152+54*i
   bevel(34,y-20,732,40,'#142030','#36465a','#000',1)
   cell(45,y,'T'+(i+1));cell(227,y,t.stored?'BAY '+t.stored:t.phase.toUpperCase())
   cell(409,y,t.crestAt!=null?(s.time-t.crestAt).toFixed(2)+' S':'—',yellow)
   cell(591,y,t.lastCourse!=null?t.lastCourse.toFixed(2)+' S':'—')
  })
  return
 }
 if(page===7){
  const t=s.brakeTest,o=s.opening,why=s.brakeTestBlock,cell=(x,y,w,t,fill,k=ink)=>{bevel(x,y,w,24,fill,'#ffffffb0','#00000080',1.5);text(t,x+w/2,y+12.5,12,k)}
  text(t?'TESTING':s.brakeTestAt!=null?'PASSED '+now(s.brakeTestAt).slice(0,11):o?'NOT DONE TODAY':'PASSED THIS MORNING',226,98,15,t?'#ffe07a':s.brakeTestAt!=null||!o?'#6dff7c':'#ff8d80','left');if(!t)text(why?'WAITS FOR: '+why:'READY TO START',226,122,12.5,why?'#ffe07a':'#6dff7c','left')
  groups.forEach(([n,list],i)=>{const y=150+i*30,done=t?list.filter(k=>k<t.n).length:s.brakeTestAt!=null||!o?list.length:0,on=t&&list.includes(t.n);text(n,34,y+12.5,13.5,'#cfe0ff','left');cell(178,y,190,done+' OF '+list.length+(on?' · OPEN':''),done===list.length?green:on?yellow:white)})
  text('E-STOP CIRCUITS',420,136,14,'#8fb4ff','left');stops.forEach(([n,k],i)=>{const y=150+i*30,ok=!o||o.done||!!o.seen[k];text(n,420,y+12.5,13.5,'#cfe0ff','left');cell(620,y,150,ok?'TESTED':'NOT TESTED',ok?green:white)})
  const sec=Math.min(chainLook,o?.full?o.chain:chainLook);text('LIFT CHAIN, RUN EMPTY',34,362,14,'#8fb4ff','left');cell(226,350,142,sec>=chainLook?'DONE':Math.floor(sec)+' OF '+chainLook+' SEC',sec>=chainLook?green:sec?yellow:white)
  text('MODE  '+q.mode.toUpperCase(),34,430,15,'#fff','left')
  return
 }
 view.pending=s.alarms.slice(0,6)
 text('ALARM SUMMARY',34,70,14,'#8fb4ff','left')
 if(!bad.length)text('NO ALARMS',34,98,16,'#6dff7c','left')
 bad.slice(0,6).forEach((t,i)=>{const on=s.activeFaults.some(f=>f.text===t);bevel(34,86+i*30,732,26,on?red:'#6a5200','#ffffff50','#00000080',1);text(t,44,99.5+i*30,14,'#fff','left');text(on?'ACTIVE':'RETURNED',662,99.5+i*30,12,'#fff','right')
  if(view.pending[i]){bevel(682,86+i*30,84,26,blue);text('ACK',724,99.5+i*30,12)}
  else text('ACKED',724,99.5+i*30,12)})
 text('TRAIN HELD FOR',34,286,14,'#8fb4ff','left');const why=s.inhibits;if(!why.length)text('READY',34,310,15,'#6dff7c','left');why.slice(0,8).forEach((t,i)=>text(t,34+(i%2)*300,310+Math.floor(i/2)*22,13.5,'#ffe07a','left'))
}
