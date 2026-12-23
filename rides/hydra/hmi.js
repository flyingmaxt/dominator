// The application on Hydra's PanelView 1000 (640 x 480 points).
//
// Its main screen follows the one lit in the player's photograph of the desk,
// enlarged: the OK ellipse, OPERATION with its three modes and lamps, the
// button and the DAILY ... MUST BE COMPLETED note at the top right, STORAGE's
// four dots, TRANSFER with three round switches on the track, the station's two
// platforms, the loop down to SAFETY BRAKE and SERVICE BRAKE, the HARNESS
// MONITOR with a lamp for each row from 8 to 1, TRAINS with its lamp, and the
// track down past its switches to LIFT HILL. The words are read at the limit of
// the photograph; the colors, the message lines (blank there) and every
// other screen are a reconstruction in the same manner (see REALISM.md).
//
// Everything shown is something the control system knows: switches, drives,
// valves, its own timers and commands. It does not know who is sitting where,
// whose belt is loose or what lightning is doing. A train is shown by the
// switches it has made. DOM-free apart from the canvas context handed in.
import {at,blocks,zones,marks,clamps,tyreSets,sensors,joints,CAR,CARS,SEATS,crestS,chainEnd,startX,stored as storedAt,storageX,sAt} from './track.js'
import {station} from './platform.js'
import {swingGone,windLimit} from './sim.js'

export const SW=640,SH=480
export const pages=['MAIN','HARNESSES','BRAKES','LIFT HILL','TRANSFER','ALARMS','EVENTS','DAILY TESTS']
const col={ground:'#05070c',line:'#dfe6ea',white:'#ffffff',dim:'#8b98a2',off:'#39434b',on:'#22c83c',warn:'#ffd21a',bad:'#ff3322',blue:'#2a62d8',box:'#101722',grey:'#a9b3ba',track:'#c9d1d6'}
const inside=(b,x,y)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h
// ---- Touch areas. On the main screen each thing leads to its own screen; the
// others have a row of keys along the bottom.
const footY=446
const goTo=[[0,'MAIN'],[1,'HARNESS'],[2,'BRAKES'],[3,'LIFT'],[4,'TRANSFER'],[5,'ALARMS'],[6,'EVENTS'],[7,'DAILY']].map(([page,text],i)=>({page,text,x:3+i*79.4,y:footY,w:77,h:31}))
const mainKeys=[
 {page:5,x:36,y:6,w:108,h:94},{page:7,x:470,y:20,w:162,h:180},{page:4,x:30,y:196,w:300,h:98},
 {page:1,x:344,y:332,w:138,h:60},{page:2,x:96,y:340,w:236,h:138},{page:3,x:520,y:296,w:116,h:182}
]
// Restraint release: the row and seat tiles and the two keys (page 1).
export const rowX=r=>72+(CARS-1-r)*71,tileY=i=>150+i*38
const seatKeys=[...Array(CARS*SEATS).keys()].map(k=>{const r=Math.floor(k/SEATS),i=k%SEATS;return {page:1,action:'sel:'+r+':'+i,label:'Mark row '+(r+1)+' seat '+(i+1),x:rowX(r)-30,y:tileY(i)-17,w:60,h:34}})
const rowKeys=[...Array(CARS).keys()].map(r=>({page:1,action:'sel:'+r,label:'Mark row '+(r+1),x:rowX(r)-32,y:102,w:64,h:26}))
export const hmiButtons=[
 {page:1,action:'release',label:'RELEASE marked harnesses',text:'RELEASE',x:410,y:372,w:104,h:52},
 {page:1,action:'lock',label:'LOCK marked harnesses',text:'LOCK',x:522,y:372,w:104,h:52},
 {page:2,action:'local',label:'LOCAL PANELS on / off',text:'LOCAL PANELS',x:420,y:388,w:212,h:50},
 {page:3,action:'local',label:'LOCAL PANELS on / off',text:'LOCAL PANELS',x:420,y:388,w:212,h:50},
 {page:7,action:'brakeTest',label:'BRAKE TEST',x:424,y:372,w:202,h:52},
 ...seatKeys,...rowKeys
]
const arrows=[{step:-1,x:590,y:50,w:44,h:180},{step:1,x:590,y:258,w:44,h:180}]
export function hmiHit(u,v,page){
 const x=u*SW,y=v*SH
 if(page===0){const b=mainKeys.find(b=>inside(b,x,y));return b?{kind:'page',page:b.page}:null}
 if(y>=footY-2){const b=goTo.find(b=>x>=b.x-1&&x<=b.x+b.w+2);return b?{kind:'page',page:b.page}:null}
 for(const b of hmiButtons)if(b.page===page&&inside(b,x,y))return {kind:'hmi',action:b.action,label:b.label}
 if(page===5||page===6)for(const b of arrows)if(inside(b,x,y))return {kind:'scroll',step:b.step}
 return null
}
// Every condition for a dispatch with its state. Together they agree with the
// control system's own inhibits.
export function conditions(s){
 const d=s.desk,S=s.sensed,st=s.stationTrain,over=d.bypass&&d.mode==='manual'
 const locked=S.locks?S.locks.filter((v,k)=>v&&S.cycled[k]).length:0,need=S.enablesNeeded,held=need.filter(k=>S.enables[k]).length
 return [
  ['CONTROL POWER',d.power],
  [s.stopBlock==='LOCKOUT'?'LOCKOUT ON · '+s.lockedOff:'E-STOP CIRCUIT',!s.stopBlock],
  ['NO FAULT PRESENT',!s.activeFaults.length],
  ['ALARMS ACKNOWLEDGED',!s.alarms.length],
  ['RIDE STARTED',s.run&&!s.stopping],
  ['TRANSFER LOCKED',s.tableHome],
  ['MODE · BYPASS OFF',d.mode!=='transfer'&&!(d.bypass&&d.mode==='auto')],
  ['TRAIN IN STATION',!!st],
  ['HARNESSES '+locked+' / '+CARS*SEATS,!!st&&(locked===CARS*SEATS||over)],
  ['ENABLES '+held+' / '+need.length,!!st&&(held===need.length||over)],
  ['LOADING GATES',!st||!s.panels.backLoad.airGates&&!s.gates.some(g=>g>.02)],
  ...d.mode==='auto'?[]:[['FLOOR DOWN',!st||s.floor<=.005]],
  ['LIFT CLEAR, RUNNING',(!S.blocks.entry||s.clearing)&&!S.blocks.lift&&(s.liftRun||!s.run)],
  ['WIND BELOW LIMIT',S.wind<=windLimit],
  ...s.supplyBlock?[[s.supplyBlock,false]]:[]
 ]
}
// What the system is waiting for, in one line.
export function stateText(s){
 const d=s.desk
 if(s.estopIn)return [s.stopPressed?'E-STOP · '+s.estopWhere:s.estopText,'bad']
 if(s.latched)return ['PRESS EMERGENCY RESET','bad']
 if(s.stopping)return ['RIDE STOPPING','warn']
 if(d.mode==='transfer')return ['TRANSFER MODE ENABLED','warn']
 if(s.brakeTest)return ['BRAKE TEST RUNNING','warn']
 if(s.local.enabled)return ['LOCAL PANELS HAVE CONTROL','warn']
 if(!s.run&&s.supplyBlock)return ['RIDE STOPPED · '+s.supplyBlock,'warn']
 if(!s.run)return ['RIDE STOPPED','warn']
 if(s.sequence)return [s.floor>.005?'DISPATCH · FLOOR LOWERING':'DISPATCH','on']
 const st=s.stationTrain
 if(!st)return [s.trains.some(t=>t.phase==='advance')?'TRAIN ADVANCING TO STATION':'STATION EMPTY','on']
 if(d.mode==='auto'&&s.floorCmd===1&&s.floor<.995)return ['FLOOR RAISING','on']
 if(!s.locked)return ['HARNESSES UNLOCKED','on']
 if(s.reopened)return ['HARNESS RELEASED · ROW '+[...new Set(st.seats.map((x,k)=>x.lock?0:Math.floor(k/SEATS)+1).filter(Boolean))].join(', '),'warn']
 if(!st.unlocked)return ['TRAIN IN STATION','on']
 return s.dispatchReady?['DISPATCH READY','on']:[s.inhibits[0]||'','on']
}
// Everything the screen shows, coarse enough to redraw only on a change.
export function hmiStamp(s,page,ui){
 const S=s.sensed
 return JSON.stringify([page,S,ui.alarmOffset,ui.eventOffset,Math.floor(s.time*2),s.desk,s.run,s.stopping,s.locked,s.latched,s.estopText,s.liftRun,s.alarms,s.activeFaults.map(f=>f.text),s.history[0]?.at,s.history.length,s.floorCmd,s.transfer,s.local,s.sel,s.screenBack>s.time,s.plcAt,s.gates.map(g=>g>.98?1:g<.02?0:.5),!!s.sequence],(k,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*20)/20:v)
}
const mmss=t=>{t=Math.max(0,Math.floor(t));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
const clock=(s,at=s.time)=>{const h=(s.startHour??12)+at/3600,q=Math.floor(((h%24)+24)%24*3600);return [q/3600|0,(q/60|0)%60,q%60].map(n=>String(n).padStart(2,'0')).join(':')}

export function drawHMI(g,w,h,s,page=0,ui={}){
 g.save();g.scale(w/SW,h/SH)
 g.fillStyle='#020304';g.fillRect(0,0,SW,SH)
 if(s.desk.power){if(s.time<s.screenBack)boot(g,s);else paint(g,s,page,ui)}
 g.restore()
}
// The terminal coming back up after a restart.
function boot(g,s){
 const left=s.screenBack-s.time
 g.textBaseline='middle';g.textAlign='center';g.fillStyle='#dfe6ea';g.font='bold 22px "Courier New", monospace'
 g.fillText('PanelView 1000',SW/2,150);g.font='bold 15px "Courier New", monospace'
 g.fillText(left>16?'TERMINAL SELF TEST':left>6?'LOADING APPLICATION  HYDRA':'CONNECTING TO THE CONTROLLER',SW/2,200)
 g.fillText(s.coldBoot===s.screenBack?'PRESS EMERGENCY RESET BEFORE STARTING THE RIDE':'THE RIDE AND THE DESK BUTTONS ARE NOT AFFECTED',SW/2,300)
 g.strokeStyle='#dfe6ea';g.lineWidth=1.5;g.strokeRect(200,240,240,16);g.fillRect(203,243,234*Math.min(1,1-left/24),10)
}
function paint(g,s,page,ui){
 const S=s.sensed,d=s.desk,blink=Math.floor(s.time*2)%2===0
 g.textBaseline='middle';g.lineJoin='round';g.lineCap='butt'
 const txt=(t,x,y,size=12,color=col.line,align='left',max)=>{g.font='bold '+size+'px "Courier New", Courier, monospace';g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y+1,max)}
 const frame=(x,y,w,h,color=col.line,lw=1.5)=>{g.strokeStyle=color;g.lineWidth=lw;g.strokeRect(x,y,w,h)}
 const ink=c=>c==='bad'||c==='blue'||c==='off'?'#fff':'#05070c'
 const tag=(x,y,w,h,text,state='off',size=11)=>{g.fillStyle=col[state]||state;g.fillRect(x,y,w,h);txt(text,x+w/2,y+h/2,size,ink(state),'center',w-4)}
 const lamp=(x,y,r,fill,ring=col.line)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=fill?col[fill]||fill:col.ground;g.fill();g.strokeStyle=ring;g.lineWidth=1.6;g.stroke()}
 const line=(pts,color=col.track,width=2)=>{g.strokeStyle=color;g.lineWidth=width;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
 const row=(x,y,w,label,value,state,split=.5)=>{txt(label,x,y,11,col.line,'left',w*split-6);tag(x+w*split,y-9,w*(1-split),18,value,state,11)}
 const made=id=>S.made[sensors.findIndex(p=>p.id===id)]
 g.fillStyle=col.ground;g.fillRect(0,0,SW,SH)
 const un=s.alarms[0],act=s.activeFaults[0]?.text
 const [text,tone]=un?[un,'bad']:act?[act,'bad']:stateText(s)

 if(page===0){
  // OK while nothing stands against running; its lamp is the terminal's link.
  const ok=!s.latched&&!s.estopIn&&!s.activeFaults.length&&!s.alarms.length
  g.beginPath();g.ellipse(89,52,50,43,0,0,7);g.fillStyle=ok?'#0b5d1a':un?blink?col.bad:'#3a0a06':'#7a140c';g.fill();g.strokeStyle=col.line;g.lineWidth=2;g.stroke()
  txt(ok?'OK':un?'ALARM':'FAULT',89,50,ok?20:14,'#fff','center');lamp(87,111,4.5,blink?'on':null)
  // The mode the two keys give.
  txt('OPERATION',320,33,19,col.white,'center');frame(255,52,127,81)
  for(const [t,m,y] of [['AUTO MODE','auto',67],['MAN MODE','manual',90],['XFER MODE','transfer',113]]){txt(t,340,y,12,col.line,'right');lamp(362,y,9,d.mode===m?m==='auto'?'on':'warn':null)}
  txt('PLATFORM',352,165,12,col.line,'right');lamp(370,165,5,S.floorUp?'on':null);txt('DOWN',352,190,12,col.line,'right');lamp(370,190,5,S.floorDown?'on':!S.floorUp&&blink?'warn':null)
  // The daily tests.
  const done=s.brakeTestAt!=null
  g.fillStyle=s.brakeTest?col.warn:'#9aa6af';g.fillRect(548,24,73,54);g.fillStyle='#ffffff70';g.fillRect(548,24,73,3);g.fillRect(548,24,3,54);g.fillStyle='#00000060';g.fillRect(548,75,73,3);g.fillRect(618,24,3,54)
  txt('DAILY',584,43,13,'#05070c','center');txt('TESTS',584,59,13,'#05070c','center')
  frame(472,84,156,114);['DAILY','SAFETY TESTS','MUST BE','COMPLETED','DAILY'].forEach((t,i)=>txt(t,550,99+i*21,i===1?12:16,done?col.dim:col.warn,'center'))
  // Storage: the train on it over its four switches.
  txt('STORAGE',185,208,12,col.line,'center')
  const inStore=s.trains.some(t=>t.phase==='storage'),push=s.trains.find(t=>t.phase==='shunt')
  ;[51,152,200,301].forEach((x,i)=>lamp(x,227,6,inStore&&i<3||push&&(1-push.st)*3.2>=2.4-i*.8?'warn':'#5c6770'))
  // The track: the loop up from the brakes, the transfer section, the station.
  const home=S.table==='ride'
  line([[113,275],[330,275]],col.track);if(!home){g.fillStyle=col.ground;g.fillRect(200,270,124,10);const y=S.table==='storage'?227:251;line([[206,y+(S.table==='storage'?9:0)],[318,y+(S.table==='storage'?9:0)]],col.warn)}
  g.strokeStyle=col.track;g.lineWidth=2;g.beginPath();g.moveTo(113,275);g.bezierCurveTo(84,277,72,304,73,324);g.bezierCurveTo(75,356,100,372,113,408);g.lineTo(130,425);g.quadraticCurveTo(160,470,237,470);g.stroke()
  txt('TRANSFER',248,253,12,home&&S.tableLocked?col.line:col.warn,'center')
  for(const [x,id] of [[185,'PX5'],[262,'PX8'],[308,'PX10']])lamp(x,275,7,made(id)?'warn':null)
  // Brakes: green while they stand open, filled while they hold.
  const grip=(from,to)=>{const q=clamps.map((c,i)=>c.x>from&&c.x<to?S.grips[i]:null).filter(Boolean);return q.every(v=>v==='closed')?'#dfe6ea':q.every(v=>v==='open')?col.on:col.warn}
  txt('SAFETY',180,350,12,col.line,'center');txt('BRAKE',180,365,12,col.line,'center');g.fillStyle=grip(-38,-27);g.fillRect(113,408,34,18)
  txt('SERVICE',271,400,12,col.line,'center');txt('BRAKE',271,415,12,col.line,'center');g.fillStyle=grip(-60,-38);g.fillRect(237,452,34,17)
  if(S.blocks.br1){lamp(98,384,6,'warn')}
  if(S.blocks.course)txt('TRAIN ON COURSE',400,461,11,col.warn,'center')
  // Station: the two platforms with the train between them, green when it has
  // stopped in place.
  for(const y of [247,291]){g.fillStyle=S.floorUp?'#8fa0ab':'#53616b';g.fillRect(349,y,89,19)}
  if(S.blocks.station){const p=S.parked!=null;for(let k=0;k<CARS;k++){g.fillStyle=p?col.on:col.warn;g.fillRect(351+k*10.8,271,9,15)}}
  txt('STATION',484,262,12,col.line,'center');if(S.parked!=null)txt(mmss(S.parked),484,298,12,col.white,'center')
  // Down past the switches to the lift hill.
  g.strokeStyle=col.track;g.lineWidth=2;g.beginPath();g.moveTo(438,278.5);g.lineTo(512,278.5);g.bezierCurveTo(536,281,546,298,549,318);g.lineTo(560,351);g.lineTo(578,438);g.lineTo(592,480);g.stroke()
  for(const [x,y,id] of [[549,318,'PX14'],[560,351,'PX15'],[578,438,'PX17'],[588,470,'PX19']])lamp(x,y,7,made(id)?'warn':null)
  txt('LIFT',603,392,12,col.line,'center');txt('HILL',603,407,12,col.line,'center');g.fillStyle=S.hold?col.bad:S.chain?S.chainV>.1?col.on:col.warn:'#dfe6ea';g.fillRect(549,424,17,30)
  if(S.blocks.lift)lamp(569,395,6,'warn')
  // Harness monitor: a row's lamp is lit when its four are locked and have
  // been open since the train came in.
  for(let r=0;r<CARS;r++){
   const x=354+(CARS-1-r)*16.4,k=[0,1,2,3].map(i=>r*SEATS+i),good=S.locks&&k.every(q=>S.locks[q]&&S.cycled[q]),open=S.locks&&k.some(q=>!S.locks[q])
   txt(String(r+1),x,346,11,col.line,'center');lamp(x,364,6.6,!S.locks?null:good?'on':open?s.locked&&!blink?null:'warn':s.locked&&blink?'bad':null)
  }
  txt('HARNESS MONITOR',412,383,11,col.line,'center')
  txt('TRAINS',394,412,12,col.line,'center');lamp(452,412,7,S.trains?S.trains===2?'on':'warn':null)
  // Messages, between what the photograph shows.
  if(text){
   const words=text.split(' '),lines=[''];for(const w of words){if((lines.at(-1)+' '+w).length>27)lines.push(w);else lines[lines.length-1]=(lines.at(-1)+' '+w).trim()}
   const hot=un&&blink||!un&&act;if(un||act){g.fillStyle=hot?col.bad:'#3a0a06';g.fillRect(8,128,238,58);frame(8,128,238,58)}
   lines.slice(0,3).forEach((t,i)=>txt(t,un||act?14:12,141+i*16,13,un||act?'#fff':col[tone]))
   if(s.alarms.length>1)txt('+'+(s.alarms.length-1),240,176,12,'#fff','right')
  }
  txt(clock(s),8,470,12,col.dim)
  if(d.bypass)tag(150,6,96,18,'BYPASS ON',blink?'warn':'off',12)
  return
 }
 // The key that gives the brake and lift panels out on the ride control.
 const localKey=()=>{
  const b=hmiButtons.find(b=>b.action==='local'),q=s.local,why=q.enabled?null:s.localBlock,lit=!why&&d.hmiEnable
  g.fillStyle=lit?col.blue:q.enabled?'#4d4210':'#26313b';g.fillRect(b.x,b.y,b.w,b.h);frame(b.x,b.y,b.w,b.h,lit?col.white:'#73818c')
  const ink=lit?'#fff':q.enabled?col.warn:col.dim;txt('LOCAL PANELS '+(q.enabled?'ON':'OFF'),b.x+b.w/2,b.y+17,14,ink,'center')
  txt(s.localEstop?'E-STOP IN':why||(d.hmiEnable?q.enabled?'TOUCH TO TAKE BACK':'TOUCH TO GIVE CONTROL':'HOLD PANELVIEW ENABLE'),b.x+b.w/2,b.y+36,11,s.localEstop?col.bad:ink,'center',b.w-8)
 }
 // ---- The other screens: a title line, the message under it, keys below.
 txt(pages[page],8,16,17,col.white);txt(clock(s),632,16,14,col.line,'right')
 txt(d.mode==='transfer'?'XFER MODE':d.mode==='auto'?'AUTO MODE':'MAN MODE',470,16,13,d.mode==='auto'?col.on:col.warn,'right');if(d.bypass)txt('BYPASS',552,16,13,blink?col.warn:col.dim,'right')
 line([[0,31],[SW,31]],col.line,1.5)
 if(page<5||page===7){if(un||act){g.fillStyle=un&&!blink?'#3a0a06':col.bad;g.fillRect(4,36,632,20)}txt(text+(s.alarms.length>1?'  +'+(s.alarms.length-1):''),10,46,13,un||act?'#fff':col[tone],'left',620)}
 for(const b of goTo){
  const here=b.page===page,alarm=b.page===5&&s.alarms.length&&blink
  g.fillStyle=alarm?col.bad:here?col.blue:'#26313b';g.fillRect(b.x,b.y,b.w,b.h);frame(b.x,b.y,b.w,b.h,here?col.white:'#73818c',1.2);txt(b.text,b.x+b.w/2,b.y+b.h/2,12,'#fff','center',b.w-4)
 }
 if(page===1){
  // Rows as on the main screen: 1, the front, at the right; seats from the
  // load side down.
  const st=s.stationTrain
  txt('LOADING SIDE',8,72,11,col.dim);txt('FRONT',632,72,11,col.dim,'right')
  for(let r=0;r<CARS;r++){
   const x=rowX(r),marked=s.sel?.row===r&&s.sel.seat==null,open=s.gates[r]
   tag(x-32,81,64,16,open<.02?'GATE CL':open>.98?'GATE OP':'GATE',open<.02?'off':'warn',10)
   g.fillStyle=marked?col.blue:'#26313b';g.fillRect(x-32,102,64,26);frame(x-32,102,64,26,marked?col.white:'#73818c',1.2);txt('ROW '+(r+1),x,115,13,'#fff','center')
   for(let i=0;i<SEATS;i++){
    const k=r*SEATS+i,v=S.locks?.[k],y=tileY(i),c=!S.locks?'off':v&&S.cycled[k]?'on':S.open[k]||!blink?'warn':'bad'
    tag(x-30,y-17,60,34,S.locks?String(i+1):'',c,16)
    if(S.cycled&&!S.cycled[k]){g.fillStyle='#05070c';g.fillRect(x-24,y+9,48,4)}
    if(s.sel?.row===r&&(s.sel.seat==null||s.sel.seat===i))frame(x-30,y-17,60,34,'#6fa0ff',4)
   }
  }
  txt('UNLOADING SIDE',8,292,11,col.dim);tag(158,283,150,18,'GATE '+S.exitGate.toUpperCase(),S.exitGate==='released'?'on':'warn')
  const n=S.locks?.filter((v,k)=>v&&S.cycled[k]).length,open=S.locks?.filter(v=>!v).length,fresh=S.cycled?.filter(Boolean).length
  row(8,314,300,'LOCK COMMAND',s.reopened?'PART RELEASED':s.locked?'LOCK':'UNLOCK',s.locked&&!s.reopened?'on':'warn')
  row(8,336,300,'LOCKED',S.locks?CARS*SEATS-open+' OF '+CARS*SEATS:'NO TRAIN',S.locks?open?'warn':'on':'off')
  row(8,358,300,'CYCLED THIS STOP',S.locks?st.unlocked?fresh+' OF '+CARS*SEATS:'NOT UNLOCKED YET':'--',S.locks&&st.unlocked?fresh===CARS*SEATS?'on':'warn':'off')
  row(8,380,300,'VERIFIED',S.locks?(st.unlocked?n:0)+' OF '+CARS*SEATS:'--',S.locks&&st.unlocked&&n===CARS*SEATS?'on':'off')
  row(8,402,300,'FLOOR',S.floorUp?'UP':S.floorDown?'DOWN':s.floor>swingGone?'MOVING':'GATE MOVING',S.floorUp||S.floorDown?'on':'warn')
  row(8,424,300,'ENABLES',S.enablesNeeded.map(k=>station.panels[k].name.split(' ').map(w=>w[0]).join('')+(S.enables[k]?' HELD':' --')).join('  '),S.enablesNeeded.every(k=>S.enables[k])?'on':'off')
  const why=s.releaseBlock,live=d.hmiEnable,can={release:!why&&s.selectedSeats.some(k=>!S.open[k]),lock:!!s.sel&&s.reopened&&s.selectedSeats.some(k=>S.open[k])}
  frame(322,300,310,132);txt('MARKED',330,314,11,col.dim);tag(410,304,216,22,s.selName,s.sel?'grey':'off',13)
  txt(why&&!can.lock?why:live?'TOUCH RELEASE OR LOCK':'HOLD PANELVIEW ENABLE, THEN TOUCH',330,345,11,why&&!can.lock?col.dim:live?col.white:blink?col.warn:col.line,'left',296)
  for(const b of hmiButtons.slice(0,2)){const lit=live&&can[b.action];g.fillStyle=lit?b.action==='release'?col.warn:col.on:'#26313b';g.fillRect(b.x,b.y,b.w,b.h);frame(b.x,b.y,b.w,b.h,can[b.action]?col.white:'#73818c');txt(b.text,b.x+b.w/2,b.y+b.h/2,17,lit?'#05070c':can[b.action]?'#fff':col.dim,'center')}
 }else if(page===2){
  // The brake run from above, the train coming in from the left.
  const x0=-56,x1=10,k=620/(x1-x0),X=x=>10+(x-x0)*k,cy=136
  for(const [a,b,id,name] of [[x0,-38.6,'br1','SERVICE BRAKE'],[-38.6,joints[0],'br1','SAFETY BRAKE'],[...joints,'br2','TRANSFER'],[joints[1],x1,'station','STATION']]){
   g.fillStyle=S.blocks[id]?'#4d4210':col.box;g.fillRect(X(a)+1,66,X(b)-X(a)-2,150);txt(name,(X(a)+X(b))/2,76,11,S.blocks[id]?col.warn:col.dim,'center')
  }
  for(const z of [-1,1])line([[X(x0),cy+z*22],[X(x1),cy+z*22]],'#2fb457',4)
  for(const j of joints)line([[X(j),88],[X(j),184]],S.tableLocked?col.line:col.warn,1.5)
  clamps.forEach((c,i)=>{const v=S.grips[i];for(const z of [-1,1]){g.fillStyle=v==='closed'?col.bad:v==='open'?col.on:col.warn;g.fillRect(X(c.x)-13,cy+z*(v==='closed'?6:11)-4,26,8)}txt(c.id,X(c.x),cy-34,10,col.line,'center')})
  tyreSets.forEach((q,i)=>{const v=S.tyres[i],on=Math.abs(v)>.03;for(const z of [-1,1])lamp(X(q.x),cy+z*11,6,on?'on':'#39434b');txt(q.id,X(q.x),cy+36,10,col.line,'center');if(on)txt(v>0?'>':'<',X(q.x),cy,13,col.white,'center')})
  sensors.forEach((p,i)=>{if(p.s>sAt(9))return;const x=X(p.x),y=cy+(p.z||0)*52;g.fillStyle=S.made[i]?col.on:'#5c6770';g.fillRect(x-3,y-3,6,6);const up=i%2;txt(p.id.slice(2),x,184+up*13,10,S.made[i]?col.on:col.dim,'center')})
  for(const t of s.trains){
   const q=s.plcAt[t.id];if(q==null||t.phase==='storage'||t.phase==='shunt'||q>sAt(9))continue
   if(S.table!=='ride'&&t.phase==='tableHold')continue
   const x=at(q).x;g.fillStyle='#ffd21a50';g.strokeStyle=col.warn;g.lineWidth=1.5;for(let r=0;r<CARS;r++){const a=X(x+(3.5-r)*CAR-.8);g.fillRect(a,cy-28,1.6*k,56);g.strokeRect(a,cy-28,1.6*k,56)}
  }
  txt('BRAKES',8,230,12,col.white);clamps.forEach((c,i)=>row(8,250+i*22,190,c.id+(c.table?' TRANSFER':c.x<-38.6?' SERVICE':' SAFETY'),S.grips[i].toUpperCase(),S.grips[i]==='closed'?'on':'warn',.58))
  row(8,432,190,'BRAKE AIR',Math.round(S.air)+' PSI',S.air<100?'bad':'on',.58)
  txt('DRIVE TIRES',220,230,12,col.white);tyreSets.forEach((q,i)=>{const v=S.tyres[i],on=Math.abs(v)>.03;row(220,250+i*22,180,q.id,on?(v>0?'FWD ':'REV ')+Math.abs(v).toFixed(1)+' M/S':'STOPPED',on?'on':'off',.34)})
  txt('SPRINGS CLOSE, AIR OPENS',220,424,11,col.dim)
  txt('NEXT TRAIN',420,230,12,col.white)
  const on=s.trains.find(t=>['br1','br1Hold','br2','br2Hold','tableHold','advance'].includes(t.phase))
  row(420,250,212,'TRAIN',on?String(on.id+1):'NONE',on?'warn':'off',.46)
  row(420,272,212,'STATE',on?{br1:'BRAKING',br1Hold:'SAFETY BRAKE',br2:'ROLLING ON',br2Hold:'WAITING',tableHold:'ON TRANSFER',advance:'TO STATION'}[on.phase]:'--',on?'on':'off',.46)
  row(420,294,212,'STATION',S.blocks.station?'OCCUPIED':'CLEAR',S.blocks.station?'warn':'on',.46)
  row(420,316,212,'FLOOR',S.floorDown?'DOWN':'NOT DOWN',S.floorDown?'on':'warn',.46)
  row(420,338,212,'TRANSFER',s.tableHome?'LOCKED':'NOT LOCKED',s.tableHome?'on':'bad',.46)
  row(420,360,212,'ENTRY SPEED',s.entrySpeed?(s.entrySpeed*2.237).toFixed(1)+' MPH':'--',s.entrySpeed?'grey':'off',.46)
  localKey()
 }else if(page===3){
  // The lift from the side, the way the train goes to the right.
  const S0=156,S1=chainEnd+5,h0=at(S0).y,X=q=>20+(q-S0)*4.05,Y=q=>404-(at(q).y-at(160).y)*7.2,pts=(a,b)=>{const o=[];for(let q=a;q<b;q+=2)o.push([X(q),Y(q)]);o.push([X(b),Y(b)]);return o}
  line(pts(S0,zones.chain[0]),S.blocks.entry?col.warn:'#2fb457',4);line(pts(zones.chain[0],chainEnd),S.blocks.lift?col.warn:'#2fb457',5);line(pts(chainEnd,S1),S.blocks.course?col.warn:'#2fb457',4)
  if(S.chain&&S.chainV>.05){const n=Math.floor(s.time*2)%4;for(let q=zones.chain[0]+2+n*2;q<chainEnd-2;q+=8){const x=X(q),y=Y(q)-9;line([[x-5,y+5],[x+1,y],[x-3,y-6]],col.on,2)}}
  sensors.forEach((p,i)=>{if(p.s<S0||p.s>S1)return;const x=X(p.s),y=Y(p.s)+13;g.fillStyle=S.made[i]?col.on:'#5c6770';g.fillRect(x-4,y-4,8,8);if(p.id!=='PX20')txt(p.id==='PX19'?'PX19 20':p.id,x+(p.id==='PX18'?-8:9),y+(p.id==='PX18'?12:5),11,S.made[i]?col.on:col.dim,p.id==='PX18'?'right':'left')})
  for(const t of s.trains){const q=s.plcAt[t.id];if(q==null||q<S0||q>S1||t.phase==='storage')continue;for(let r=0;r<CARS;r++){const c=Math.min(S1,Math.max(S0,q+(3.5-r)*CAR));lamp(X(c),Y(c)-7,3.6,'warn')}}
  txt('95 FT',X(crestS)-8,Y(crestS)-22,12,col.dim,'center')
  row(8,76,270,'LIFT DRIVE',S.chain?S.hold?'HOLDING TRAIN':S.chainV<S.chainTo-.05?'SPEEDING UP':'RUNNING':s.liftRun?'STOPPED':'LIFT STOP',S.hold?'warn':S.chain?'on':'bad',.46)
  row(8,98,270,'CHAIN SPEED',S.chainV.toFixed(2)+' M/S','grey',.46)
  row(8,120,270,'LAST LIFT TIME',s.liftTime?s.liftTime.toFixed(0)+' S':'--','grey',.46)
  row(8,142,270,'WIND AT TOP',Math.round(S.wind)+' MPH',S.wind>windLimit?'bad':S.wind>windLimit-8?'warn':'on',.46)
  row(8,164,270,'WAY AHEAD',s.aheadClear?'CLEAR':'NOT CLEAR',s.aheadClear?'on':'warn',.46)
  localKey()
 }else if(page===4){
  const x0=-55,x1=10,k=620/(x1-x0),X=x=>10+(x-x0)*k,yr=196,ys=104,pos=S.table==='ride'?0:S.table==='storage'?1:.5,ty=yr+(ys-yr)*pos
  const rails=(a,b,y,c='#2fb457')=>{for(const z of [-8,8])line([[X(a),y+z],[X(b),y+z]],c,3)}
  txt('STORAGE',X(-40),ys-24,12,col.dim,'center');txt('BRAKES',X(-40),yr-20,12,col.dim,'center');txt('STATION',X(1),yr-20,12,col.dim,'center')
  rails(x0,joints[0]-.3,yr);rails(joints[1]+.3,x1,yr);rails(storageX[0],storageX[1],ys)
  g.fillStyle=S.tableLocked?'#26313b':'#6b5a10';g.fillRect(X(joints[0]),ty-15,X(joints[1])-X(joints[0]),30);rails(joints[0]+.15,joints[1]-.15,ty,'#6fe08d')
  const box=(x,y,id)=>{g.fillStyle=col.warn;for(let r=0;r<CARS;r++)g.fillRect(X(x+(3.5-r)*CAR-.8),y-11,1.6*k,22);txt('TRAIN '+(id+1),X(x),y+23,12,col.warn,'center')}
  for(const t of s.trains){const q=s.plcAt[t.id];if(t.phase==='storage')box(storedAt[0],ys,t.id);else if(t.phase==='shunt')box((storedAt[0]+at(marks.table).x)/2,ys,t.id);else if(t.phase==='tableHold')box(at(marks.table).x,ty,t.id);else if(q!=null&&q<sAt(9))box(at(q).x,yr,t.id)}
  for(const j of joints)lamp(X(j),ty,6,S.tableLocked?'on':'warn')
  txt('LOCAL PANEL',8,242,12,col.white);const q=s.transfer
  row(8,264,290,'TRANSFER MODE',d.transferKey?'ENABLED':'OFF',d.transferKey?'on':'off');row(8,286,290,'PANEL E-STOP',q.estop?'PRESSED':'OK',q.estop?'bad':'on')
  row(8,308,290,'TRACK TO RIDE',q.ride?'PRESSED':'RELEASED',q.ride?'on':'off');row(8,330,290,'TRACK TO STORAGE',q.storage?'PRESSED':'RELEASED',q.storage?'on':'off');row(8,352,290,'TRAIN FORWARD',q.forward?'PRESSED':'RELEASED',q.forward?'on':'off');row(8,374,290,'TRAIN REVERSE',q.reverse?'PRESSED':'RELEASED',q.reverse?'on':'off')
  row(8,404,290,'TRACK POSITION',{ride:'AT RIDE',storage:'AT STORAGE',between:'BETWEEN'}[S.table],S.table==='between'?'warn':'on');row(8,426,290,'LOCK PINS',S.tableLocked?'IN':'OUT',S.tableLocked?'on':'warn')
  txt('PERMISSIVES',322,242,12,col.white)
  const why=(l,b,y)=>{lamp(330,y,6,b?'bad':'on');txt(l,344,y,12);txt(b||'OK',344,y+15,11,b?col.bad:col.dim,'left',284)}
  why('TRACK TO '+(S.table==='storage'?'RIDE':'STORAGE'),s.moveBlock(S.table==='storage'?'ride':'storage'),264);why('TRAIN FORWARD',s.jogBlock(1),300);why('TRAIN REVERSE',s.jogBlock(-1),336);why('TRANSFER MODE OFF',s.transferSecure?null:'TRACK NOT HOME',372)
 }else if(page===7){
  // What the tests of the day have shown the control system.
  const o=s.opening,rows=[['BRAKES OPEN AND SHUT',s.brakeTestAt!=null],...o?[['E-STOPS',!!o.estops],['FLOOR AND FRONT GATE',!!o.floor],['LOADING GATES',!!o.gates],['HARNESSES, BOTH TRAINS',!!o.locks],...o.full?[['LIFT RUN EMPTY',!!o.lift]]:[],['EMPTY TRAINS'+(s.testCycles?' · '+s.testCycles+' TO GO':''),!!o.cycles]]:[]]
  txt('DAILY SAFETY TESTS',8,78,14,col.white);rows.forEach(([t,ok],i)=>{const y=106+i*26;lamp(18,y,7,ok?'on':null);txt(t,34,y,13,ok?col.line:col.warn);txt(ok?'DONE':'OPEN',300,y,13,ok?col.on:col.warn)})
  const cond=conditions(s);txt(d.mode==='auto'?'DISPATCH CONDITIONS':'ADVANCE CONDITIONS',400,78,13,col.white);cond.forEach(([t,ok],i)=>{const y=101+i*18.4;lamp(408,y,5,ok?'on':'bad');txt(t,422,y,12,ok?col.line:col.bad,'left',212)})
  const b=hmiButtons.find(b=>b.action==='brakeTest'),why=s.brakeTestBlock,now=s.brakeTestText(clamps.map(m=>m.id)),lit=!why&&!now&&d.hmiEnable
  g.fillStyle=now?col.warn:lit?col.blue:'#26313b';g.fillRect(b.x,b.y,b.w,b.h);frame(b.x,b.y,b.w,b.h,lit?col.white:'#73818c')
  txt(now?'TESTING '+now:'BRAKE TEST',b.x+b.w/2,b.y+17,15,now?'#05070c':lit?'#fff':col.dim,'center');txt(now?'EVERY BRAKE ONCE':why||(d.hmiEnable?'TOUCH TO START':'HOLD PANELVIEW ENABLE'),b.x+b.w/2,b.y+37,11,now?'#05070c':lit?'#fff':col.dim,'center',b.w-8)
  row(8,392,390,'CYCLES TODAY',String(s.cycles),'grey',.5);row(8,414,390,'TRAINS IN SERVICE',String(S.trains),'grey',.5)
 }else{
  // Lists: alarms (state, coming and going) and the event log.
  const alarms=page===5
  const un=s.alarms.map(t=>({text:t,state:s.activeFaults.some(f=>f.text===t&&!f.needsTech&&!f.cause())?'CLEARED':'NEW',at:s.history.find(e=>e.message===t)?.at,tone:'bad'}))
  const live=s.activeFaults.filter(f=>!s.alarms.includes(f.text)).map(f=>({text:f.text,state:'ACTIVE',at:f.at,tone:'warn'}))
  const past=s.history.filter(e=>!alarms||e.alarm).map(e=>({text:e.message,at:e.at,state:'',tone:e.alarm&&!alarms?'bad':null}))
  const list=alarms?[...un,...live,...past]:past,n=17,o=Math.min((alarms?ui.alarmOffset:ui.eventOffset)||0,Math.max(0,list.length-1))
  txt('TIME',8,42,11,col.dim);txt('MESSAGE',92,42,11,col.dim)
  for(let i=0;i<n;i++){
   const e=list[o+i],y=52+i*22.6;if(!e)continue
   const solid=e.tone&&alarms&&(e.tone==='warn'||blink);if(solid){g.fillStyle=col[e.tone];g.fillRect(4,y,580,21)}
   const c=solid?ink(e.tone):e.tone==='bad'?'#ff8a7a':col.line
   txt(clock(s,e.at),8,y+11,13,c);txt(e.text,92,y+11,13,c,'left',e.state?410:488);if(e.state)txt(e.state,580,y+11,13,c,'right')
  }
  for(const b of arrows){g.fillStyle='#26313b';g.fillRect(b.x,b.y,b.w,b.h);frame(b.x,b.y,b.w,b.h,'#73818c');txt(b.step<0?'▲':'▼',b.x+b.w/2,b.y+b.h/2,22,'#fff','center')}
  txt((list.length?o+1:0)+'-'+Math.min(list.length,o+n)+'/'+list.length,612,244,10,col.dim,'center',52)
  if(alarms)txt('ACKNOWLEDGE IS THE BLUE BUTTON ON THE DESK',300,438,11,col.dim,'center')
 }
}
