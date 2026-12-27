// The application on Superman's PanelView 1000 (640 x 480 points).
//
// Its opening page, MAIN MENU, OPERATIONS, TRAIN STATUS and TRAIN CONTROLS are
// those of the sister ride at Great America, from stills of the operators'
// video and a forum photograph. Each picture was straightened by the corners
// of the screen and every word, lamp, line and key measured on it; positions
// below are in 960ths of the width. The names of the other pages are read off
// the MAIN MENU; what stands on them is not shown anywhere and made up in the
// same manner, as are the first line of the login key, what fills a round mark
// beside a seat, and what a brake's block looks like while it is open
// (REALISM.md). Its zeros carry no stroke. Great Adventure's own screen has not been photographed.
//
// Everything shown is something the control system knows: switches, drives,
// valves, its own timers and commands. It does not know who is sitting where
// or what lightning is doing. The sister ride's screen carries a SEATBELT flag
// that is always on and ARMREST marks that nothing drives: so does this one.
// DOM-free apart from the canvas context handed in.
import {clamps,sensors,tyreSets,CARS,SEATS} from './track.js'
import {panelIds} from './platform.js'
import {faultKinds} from './faults.js'
import {windLimit} from './sim.js'
import {feet} from './runlog.js'
import {terminal} from '../hydra/terminal.js'

export const SW=640,SH=480
const K=2/3,q=v=>Math.round(v*K)
const col={ground:'#000000',white:'#eef0ea',green:'#35e25c',title:'#2fd060',teal:'#2fc8a0',cyan:'#3fe6ea',blue:'#1f6bff',sky:'#1e86e2',yellow:'#ffe23c',key:'#f6dd42',keyText:'#55568f',edge:'#2f58c0',grey:'#9b9da2',red:'#ff2434',deep:'#d81420',ink:'#0c4a3c',dim:'#6b7278'}
export const menu=[
 ['startup','STARTUP'],['daily','DAILY TESTS'],['operations','OPERATIONS'],['ride1','MANUAL RIDE ACTIVATION SCREEN 1'],['ride2','MANUAL RIDE ACTIVATION SCREEN 2'],['controls','MANUAL TRAIN CONTROLS'],['log','OPERATOR LOG'],['errors','TRAIN ERROR DISPLAY'],['status','TRAIN STATUS'],['counters','TRAIN DISPATCH COUNTERS'],['times','RUNNING TIMES'],['svSpeed','SPEEDS - SERVICE BRAKE'],['sfSpeed','SPEEDS - SAFETY BRAKE'],['prox','PROXIMITY SWITCHES']
]
export const pages=['main','menu',...menu.map(m=>m[0]),'admin','pview']
export const pageName=id=>id==='main'?'MAIN SCREEN':id==='menu'?'MAIN MENU':id==='admin'?'ADMIN CONFIG':id==='pview'?'PVIEW CONFIG':menu.find(m=>m[0]===id)[1]
// ---- Keys: x, y, width and height in 960ths, the words, and what they do.
const go=(page,x,y,w,h,...lines)=>({x,y,w,h,lines,to:{kind:'page',page},label:'Go to '+pageName(page)})
const act=(action,x,y,w,h,lines,label,more={})=>({x,y,w,h,lines,to:{kind:'hmi',action,label},label,...more})
const footOps=go('operations',659,626,112,88,'GoTo','OPERATION','SCREEN'),footMenu=go('menu',806,626,112,88,'GoTo','MENU','SCREEN')
const man=(id,y,name)=>act('man:'+id,560,y,300,54,[name],name+' open / close',{state:s=>s.manual.on&&s.manual[id]})
const keys={
 main:[act('login',700,322,232,136,null,'Operator login / logout'),go('operations',664,632,116,84,'GoTo','OPERATION','SCREEN'),go('menu',818,628,114,86,'GoTo','MENU','SCREEN')],
 menu:[{x:838,y:60,w:120,h:90,to:{kind:'menu',step:-1},label:'Up',arrow:-1},{x:836,y:198,w:120,h:90,to:{kind:'menu',step:1},label:'Down',arrow:1},{x:820,y:510,w:118,h:88,to:{kind:'menu',enter:true},label:'Open the marked screen',arrow:0},
  go('admin',350,641,117,78,'ADMIN','CONFIG','SCREEN'),go('pview',505,641,117,78,'PVIEW','CONFIG','SCREEN'),go('main',660,641,118,78,'GoTo','MAIN','SCREEN')],
 operations:[go('main',670,619,119,88,'GoTo','MAIN','SCREEN'),go('menu',825,619,119,88,'GoTo','MENU','SCREEN')],
 status:[go('controls',507,632,111,85,'GoTo','TRAIN','CONTROLS'),go('operations',657,634,111,85,'GoTo','OPERATION','SCREEN'),go('menu',810,634,111,85,'GoTo','MENU','SCREEN')],
 controls:[
  act('lockPins',26,11,112,88,['LOCK','PINS'],'LOCK PINS of the marked row'),act('unlockPins',24,142,112,86,['UNLOCK','PINS'],'UNLOCK PINS of the marked row',{red:true}),
  act('rowNext',21,361,112,88,s=>['SELECT','ROW',String((s.sel?.row??0)+1)],'SELECT ROW'),act('seatNext',20,494,112,86,['SELECT','SEAT'],'SELECT SEAT'),
  act('flapUnlock',17,626,114,88,['FLAP','UNLOCK'],'FLAP UNLOCK, marked row or seat'),act('lockHarness',131,626,114,88,['LOCK','HARNES'],'LOCK HARNESS, marked row or seat'),act('latchHarness',245,626,114,88,['LATCH','HARNES'],'LATCH HARNESS, marked row or seat'),act('unlockHarness',359,626,114,88,['UNLOCK','HARNES'],'UNLOCK HARNESS, marked row or seat'),
  go('status',510,626,112,88,'GoTo','TRAIN','STATUS'),footOps,footMenu],
 startup:[footOps,footMenu],
 daily:[act('brakeTest',40,626,190,88,['BRAKE','TEST'],'BRAKE TEST'),footOps,footMenu],
 ride1:[act('manualRide',560,120,300,64,s=>s.manual.on?['ACTIVATION ON']:['ACTIVATION OFF'],'MANUAL RIDE ACTIVATION on / off',{state:s=>s.manual.on}),man('sv1',270,'SERVICE BRAKE 1'),man('sv2',350,'SERVICE BRAKE 2'),man('sf',430,'SAFETY BRAKE'),go('ride2',40,626,190,88,'GoTo','SCREEN 2'),footOps,footMenu],
 ride2:[act('chassisDown',560,470,300,54,['CHASSIS DOWN'],'CHASSIS DOWN'),go('ride1',40,626,190,88,'GoTo','SCREEN 1'),footOps,footMenu],
 log:[{x:838,y:90,w:104,h:110,to:{kind:'scroll',step:-1},label:'Newer',arrow:-1},{x:838,y:480,w:104,h:110,to:{kind:'scroll',step:1},label:'Older',arrow:1},footOps,footMenu],
 errors:[go('status',510,626,112,88,'GoTo','TRAIN','STATUS'),footOps,footMenu],
 counters:[footOps,footMenu],times:[footOps,footMenu],svSpeed:[footOps,footMenu],sfSpeed:[footOps,footMenu],prox:[footOps,footMenu],
 admin:[go('main',660,641,118,78,'GoTo','MAIN','SCREEN')],pview:[go('main',660,641,118,78,'GoTo','MAIN','SCREEN')]
}
export function hmiHit(u,v,page='main'){
 const x=u*960,y=v*720,b=keys[page]?.find(b=>x>=b.x-2&&x<=b.x+b.w+2&&y>=b.y-2&&y<=b.y+b.h+2)
 return b?{...b.to,label:b.label}:null
}
// What a touch on the menu does to its bar: the new line, or the page to open.
export const stepMenu=(at,to)=>to.enter?{page:menu[at??0][0]}:{menu:Math.max(0,Math.min(menu.length-1,(at??0)+to.step))}
// ---- Numbers of the errors: RIDE and TRAIN each have their own list.
const codes=err=>faultKinds.filter(k=>!k.crew&&(k.err==='train')===(err==='train')).map(k=>k.id)
const rideCodes=codes('ride'),trainCodes=codes('train')
const errorOf=(s,train)=>{
 const f=s.activeFaults.find(f=>(f.err==='train')===train);if(f)return (train?trainCodes:rideCodes).indexOf(f.id)+(train?1:11)
 if(train)return s.stationTrain?.heavy!=null&&s.chassisStuck?9:0
 return s.estopIn?1:s.latched?2:0
}
// Every condition for starting the ride and for a dispatch, with its state.
export function conditions(s){
 const d=s.desk,S=s.sensed,st=s.stationTrain,over=d.trainBypass&&d.mode==='manual',locked=S.locks?S.locks.filter(Boolean).length:0,flaps=S.flaps?S.flaps.filter(Boolean).length:0,need=S.enablesNeeded,held=need.filter(k=>S.enables[k]).length
 return [
  ['CONTROL POWER',d.power],['OPERATOR LOGGED IN',!s.loggedOut],['E-STOP CIRCUIT',!s.stopBlock],['MESSAGES ACKNOWLEDGED',!s.alarms.length],['NO RIDE ERROR',!s.activeFaults.some(f=>f.err!=='train')],['NO TRAIN ERROR',!s.activeFaults.some(f=>f.err==='train')||over],
  ['SUPPLY OF ALL DRIVES',!s.supplyBlock],['TRANSFER TRACK LOCKED',s.tableHome],['MANUAL ACTIVATION OFF',!s.manual.on],['RIDE STARTED',s.run&&!s.stopping],['LIFT RUNNING',s.liftRun],
  ['TRAIN IN STATION',!!st&&!st.v],['TRAIN COMM',S.comm],['CHASSIS DOWN, FLOOR UP',!!st&&(!!s.sequence||!s.arrival&&!s.chassisStuck)],['HARNESSES '+locked+' / '+CARS*SEATS,!!st&&(locked===CARS*SEATS||over)],['FLAPS '+flaps+' / '+CARS*SEATS,!!st&&(flaps===CARS*SEATS||over)],
  ['QUEUE GATES CLOSED',!s.panels.backLoad.airGates&&!s.rowGates.some(g=>g>.02)],['ENABLES '+held+' / '+need.length,!!st&&(held===need.length||d.bypass)],['LIFT HILL CLEAR',!S.blocks.lift||s.clearing],['SERVICE BRAKE CLEAR',!s.trains.some(t=>!s.aheadClear(t)&&t===st)],['WIND BELOW LIMIT',S.wind<=windLimit]
 ]
}
// What the system has to say: an unacknowledged message, a standing error, or
// for some seconds why it refused a button.
export function message(s){
 if(s.alarms.length)return [s.alarms[0],'bad',s.alarms.length]
 const f=s.activeFaults[0];if(f)return [f.text,'bad',1]
 if(s.estopIn)return [s.estopText,'bad',1]
 if(s.latched)return ['PRESS E-STOP RESET','bad',1]
 const h=s.history[0]
 if(h&&s.time-h.at<7&&/REFUSED|HOLD |STOPPED|WAIT FOR|RELEASED/.test(h.message))return [h.message,'warn',1]
 if(s.brakeTest)return ['BRAKE TEST RUNNING','warn',1]
 return null
}
// Everything the screen shows, coarse enough to redraw only on a change.
export function hmiStamp(s,page='main',ui={}){
 const S=s.sensed,st=s.stationTrain
 return JSON.stringify([page,ui.menu,ui.logOffset,Math.floor(s.time*2),{...S,speed:0,wind:Math.round(S.wind),air:Math.round(S.air),chainV:Math.round(S.chainV*10),parked:0},st?.seats.map(x=>[x.cmd,x.pin]),st?.pins.map(p=>p>0&&p<1),s.desk,s.run,s.stopping,s.latched,s.estopText,s.alarms,s.activeFaults.map(f=>f.text),s.history.length,s.sel,s.screenBack>s.time,s.loggedOut,s.manual,!!s.sequence,!!s.arrival,s.rowGates.map(g=>g>.98?1:g<.02?0:.5),s.dispatches,s.brakeTest])
}
const mmss=t=>{t=Math.max(0,Math.floor(t));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
export const clock=(s,at=s.time)=>{const h=(s.hour!=null&&at===s.time?s.hour:(s.hour!=null?s.hour-(s.time-at)/3600:(s.startHour??12)+at/3600)),v=Math.floor(((h%24)+24)%24*3600);return [v/3600|0,(v/60|0)%60,v%60].map(n=>String(n).padStart(2,'0')).join(':')}

export function drawHMI(g,w,h,s,page='main',ui={}){
 g.save();g.scale(w/SW,h/SH)
 const T=terminal(g);T.bar(0,0,SW,SH,col.ground)
 if(s.desk.power){if(s.time<s.screenBack)boot(T,s);else paint(g,T,s,keys[page]?page:'main',ui)}
 g.restore()
}
function boot(T,s){
 const left=s.screenBack-s.time,mid=(t,y,o)=>T.text(t,SW/2,y,{align:'center',c:col.white,...o})
 mid('PANELVIEW 1000',150,{size:2});mid(left>16?'TERMINAL SELF TEST':left>6?'LOADING APPLICATION  SUPERMAN':'CONNECTING TO THE CONTROLLER',200)
 mid(s.coldBoot===s.screenBack?'PRESS E-STOP RESET BEFORE STARTING THE RIDE':'THE RIDE AND THE DESK BUTTONS ARE NOT AFFECTED',300)
 T.box(200,240,240,16,col.white);T.bar(203,243,234*Math.min(1,1-left/24),10,col.white)
}
// The picture on the opening page: a flying figure, the ride behind it and its
// name, drawn here in the few colors of the terminal.
function picture(g){
 const x=q(271),y=q(208),w=q(402),h=q(376)
 g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle='#e6dfc4';g.fillRect(x,y,w,h);g.translate(x,y);g.scale(w/268,h/250)
 g.fillStyle='#e8cf6a';for(let i=0;i<13;i++){const a=Math.PI+i/12*Math.PI;g.beginPath();g.moveTo(140+Math.cos(a-.06)*34,150+Math.sin(a-.06)*34);g.lineTo(140+Math.cos(a-.09)*112,150+Math.sin(a-.09)*92);g.lineTo(140+Math.cos(a+.09)*112,150+Math.sin(a+.09)*92);g.lineTo(140+Math.cos(a+.06)*34,150+Math.sin(a+.06)*34);g.fill()}
 // The track over their shoulder.
 g.strokeStyle='#2c2b3c';g.lineWidth=3
 for(const o of [0,9]){g.beginPath();g.moveTo(128+o*.4,92+o);g.bezierCurveTo(140,48+o,182-o,46+o,190-o*.9,100+o*.4);g.bezierCurveTo(194-o,130,194-o,150,204-o,168);g.stroke()}
 g.lineWidth=2;for(let i=0;i<12;i++){const t=i/11,u=1-t,bx=u*u*u*128+3*u*u*t*140+3*u*t*t*182+t*t*t*190,by=u*u*u*92+3*u*u*t*48+3*u*t*t*46+t*t*t*100;g.beginPath();g.moveTo(bx,by);g.lineTo(bx+(140-bx)*.13,by+(110-by)*.2);g.stroke()}
 // The figure, one arm straight up, the cape behind.
 g.fillStyle='#1d1c2b';g.beginPath()
 g.moveTo(47,24);g.lineTo(52,12);g.lineTo(66,8);g.lineTo(74,16);g.lineTo(72,32);g.lineTo(66,44);g.lineTo(74,62);g.lineTo(92,92);g.lineTo(101,84);g.quadraticCurveTo(98,64,112,58);g.quadraticCurveTo(130,58,130,78);g.lineTo(127,94);g.lineTo(156,106);g.lineTo(176,142);g.lineTo(204,152);g.lineTo(207,164);g.lineTo(170,166);g.lineTo(60,176);g.quadraticCurveTo(58,140,66,122);g.lineTo(58,98);g.lineTo(46,66);g.lineTo(48,44);g.closePath();g.fill()
 g.fillStyle='#b01c26';g.beginPath();g.moveTo(112,120);g.lineTo(150,118);g.lineTo(153,128);g.lineTo(132,152);g.lineTo(113,130);g.closePath();g.fill();g.fillStyle='#e9b93c';g.beginPath();g.moveTo(120,123);g.lineTo(144,122);g.lineTo(132,141);g.closePath();g.fill()
 // The name, letters slanting back.
 g.textAlign='center';g.textBaseline='middle'
 const name=(t,cx,cy,size,fill,edge,sx=1)=>{g.save();g.translate(cx,cy);g.scale(sx,1);g.font='900 '+size+'px Impact, "Arial Black", Arial';g.lineJoin='round';g.lineWidth=7;g.strokeStyle=edge;g.strokeText(t,0,0);g.fillStyle=fill;g.fillText(t,0,0);g.restore()}
 g.fillStyle='#1d1c2b';g.beginPath();g.moveTo(8,208);g.lineTo(26,178);g.lineTo(250,170);g.lineTo(260,212);g.lineTo(224,240);g.lineTo(44,242);g.closePath();g.fill()
 name('SUPERMAN',134,190,41,'#d02534','#1d1c2b',1.12);name('ULTIMATE FLIGHT',134,224,23,'#e6c86a','#1d1c2b',1.1)
 g.restore()
}
function paint(g,T,s,page,ui){
 const S=s.sensed,d=s.desk,st=s.stationTrain,blink=Math.floor(s.time*2)%2===0
 const txt=(t,x,y,c=col.white,align='left',size=1,max)=>T.text(String(t).replace(/0/g,'O'),q(x),q(y),{c,align,size,max}),big=(t,x,y,c=col.title,align='center')=>txt(t,x,y,c,align,2)
 const bar=(x,y,w,h,c)=>T.bar(q(x),q(y),q(w),q(h),c),box=(x,y,w,h,c,t=1)=>T.box(q(x),q(y),q(w),q(h),c,t)
 const ring=(x,y,r,edge,fill,t=2)=>T.round(q(x),q(y),q(r),q(r),edge,fill||col.ground,t)
 const tag=(x,y,w,h,text,ok)=>{if(ok){bar(x-w/2,y-h/2,w,h,col.green);txt(text,x,y,col.ink,'center')}else{box(x-w/2,y-h/2,w,h,col.red,1);txt(text,x,y,col.red,'center')}}
 // A key: a yellow plate in a thin blue edge, its words in slate.
 const key=b=>{
  const lines=typeof b.lines==='function'?b.lines(s):b.lines,on=b.state?.(s)
  bar(b.x,b.y,b.w,b.h,col.edge);T.bar(q(b.x)+1,q(b.y)+1,q(b.w)-2,q(b.h)-2,b.red?col.deep:on?col.green:col.key)
  if(b.arrow!=null){
   const cx=q(b.x+b.w/2),cy=q(b.y+b.h/2)
   if(b.arrow){for(let i=0;i<7;i++)T.bar(cx-(b.arrow<0?i:6-i),cy-3+i,2*(b.arrow<0?i:6-i)+1,1,col.edge)}
   else{for(let i=0;i<9;i++)T.bar(cx-14+i,cy-i*.8,1,i*1.6+1,col.edge);T.bar(cx-6,cy-1,20,2,col.edge);T.bar(cx+12,cy-7,2,7,col.edge)}
   return
  }
  lines?.forEach((t,i)=>txt(t,b.x+b.w/2,b.y+b.h/2+(i-(lines.length-1)/2)*(lines.length>2?25:28),b.red?col.key:col.keyText,'center'))
 }
 const m=message(s)
 // A message comes up over the page, white on red until it is acknowledged.
 const banner=(x,y,w,h=62)=>{
  if(!m)return
  const [text,kind,n]=m,fresh=s.alarms.length>0,lines=[''],room=Math.floor(q(w-24)/8)
  for(const t of text.split(' ')){if((lines.at(-1)+' '+t).trim().length>room)lines.push(t);else lines[lines.length-1]=(lines.at(-1)+' '+t).trim()}
  const c=kind==='bad'?col.red:col.yellow;bar(x,y,w,h,fresh&&blink?col.deep:col.ground);box(x,y,w,h,c,2)
  lines.slice(0,2).forEach((t,i)=>txt(t,x+w/2,y+h/2+(i-(Math.min(2,lines.length)-1)/2)*24,fresh&&blink?col.white:c,'center'))
  if(n>1)txt('+'+(n-1),x+w-8,y+h-12,col.white,'right')
 }
 const title=t=>big(t,480,36,col.teal)
 const foot=()=>keys[page].forEach(key)

 if(page==='main'){
  for(const [i,t] of ['SIX FLAGS','GREAT ADVENTURE','SUPERMAN'].entries())big(t,472,60+i*58,col.teal)
  picture(g)
  // The controls firm's mark.
  bar(16,336,230,132,col.yellow);bar(20,362,222,102,'#e9e4d4');T.round(q(131),q(413),q(81),q(43),'#2a72c8','#2a72c8',1)
  {g.save();g.beginPath();g.rect(q(131),q(366),q(90),q(96));g.clip();T.round(q(131),q(413),q(81),q(43),'#2a72c8','#f4f2ea',1);g.restore()}
  txt('CON',127,413,col.white,'right');txt('SIGN',133,413,'#20232c')
  // DAILY TESTS stands there all day.
  bar(8,598,292,116,col.deep);['DAILY TESTS','MUST BE','PERFORMED!!!'].forEach((t,i)=>txt(t,154,624+i*32,'#ffb8a0','center'))
  txt('RIDE SYSTEM',470,616,col.teal,'center');txt('PRESSURE STATUS:',470,650,col.teal,'center');txt(S.air>90?'OK':'LOW',470,696,S.air>90?col.teal:blink?col.red:col.yellow,'center')
  foot();const b=keys.main[0];['OPERATOR LOGIN','','CURRENT OPERATOR',s.loggedOut?'None':'OPERATOR 1'].forEach((t,i)=>txt(t,b.x+b.w/2,b.y+26+i*27,s.loggedOut&&i===3&&blink?col.red:col.keyText,'center'))
  banner(276,520,392);return
 }
 if(page==='menu'){
  big('MAIN MENU',476,29,col.teal);bar(0,58,838,540,col.key);T.bar(1,q(58)+1,q(836)-1,q(540)-2,col.sky)
  menu.forEach(([,t],i)=>{const y=78+i*36,on=i===(ui.menu??2);if(on)bar(2,y-18,834,35,col.key);big(t,20,y,on?'#9a9464':'#e8f0f4','left');if(on)for(let k=0;k<6;k++)T.bar(1+k,q(y)-(5-k),1,2*(5-k)+1,col.edge)})
  foot();return
 }
 if(page==='operations'){
  // Everything all right, or which kind of error, and its number.
  const ride=errorOf(s,false),train=errorOf(s,true),bad=ride||train,c=bad?col.deep:'#1fb040'
  T.round(q(124),q(78),q(75),q(64),col.yellow,bad&&!blink?col.ground:c,2)
  if(bad)big(ride?'RIDE':'TRAIN',124,62,col.yellow),big('ERROR',124,92,col.yellow);else big('OK!',122,72,col.yellow)
  big(String(ride||train),126,159,col.cyan)
  big('OPERATIONS',471,28,col.green)
  txt('HOURLY DISPATCH',345,113);big(String(s.hourlyDispatch),561,113,col.cyan);txt('PREVIOUS HOUR',345,154);big(String(s.previousHour),561,154,col.cyan)
  // STATION STATUS.
  box(698,48,246,178,col.cyan,2);txt('STATION STATUS',821,66,col.white,'center');bar(737,76,168,1,col.white)
  const shut=S.airGates==='closed',all=!!st&&S.locks.every(Boolean)&&S.flaps.every(Boolean)
  ;[['GATES OK',shut?col.green:null,104],['TRAIN LOCKED',all?col.green:null,138],['TRAIN ERROR',train?blink?col.red:col.grey:null,174]].forEach(([t,f,y])=>{txt(t,709,y);T.round(q(902),q(y-4),q(11),q(11),col.white,f||col.grey,1)})
  txt('TRAIN COMM',709,210);tag(904,207,58,28,S.comm?'OK!':'MISS',S.comm)
  // The ride, a line for each block and a mark for each switch.
  const made=id=>S.made[sensors.findIndex(p=>p.id===id)],mark=(x,y,edge,on)=>ring(x,y,11,on?col.yellow:edge,on?col.yellow:null)
  const seg=(x0,y0,x1,y1,c)=>T.line(q(x0),q(y0),q(x1),q(y1),c,2)
  const home=S.table==='ride'&&S.tableLocked
  txt('STORAGE',200,271,col.white,'center')
  for(const [k,y] of [[0,256],[1,291]]){const t=s.trains.find(t=>t.lane===k&&(t.phase==='storage'||t.phase==='shunt'));seg(102,y,308,y,col.blue);mark(125,y,col.blue,t&&(t.phase==='storage'||t.st>.75));mark(271,y,col.blue,t&&(t.phase==='storage'||t.st>.3))}
  T.path(Array.from({length:33},(_,i)=>{const a=-Math.PI/2-i/32*Math.PI;return [q(107+Math.cos(a)*70),q(419+Math.sin(a)*70.5)]}),col.yellow,2)
  T.path(Array.from({length:13},(_,i)=>{const a=-Math.PI/2+i/12*Math.PI/2;return [q(812+Math.cos(a)*48),q(384+Math.sin(a)*37)]}),col.yellow,2)
  txt('SAFETY BRAKE',219,317,col.white,'center');seg(104,348,316,348,col.blue);mark(126,348,col.blue,made('PX2'));mark(272,348,col.blue,made('PX1'))
  txt('TRANSFER',426,316,home?col.white:blink?col.yellow:col.white,'center');if(home)seg(316,347,520,347,col.cyan);else{seg(330,372,506,372,col.yellow)}
  {const y=home?347:372,c=home?col.cyan:col.yellow;mark(349,y,c,home&&made('PX3'));mark(455,y,c,home?made('PX4'):!!s.onTransfer);mark(502,y,c,home&&made('PX5'))}
  txt('STATION',653,312,col.white,'center');seg(520,346,812,346,col.blue);[['PX6',561],['PX7',670],['PX8',741],['PX9',790]].forEach(([id,x])=>mark(x,346,col.blue,made(id)))
  txt('LIFT',898,467,col.white,'center');txt('HILL',898,490,col.white,'center');seg(859,382,859,596,col.cyan);[['PX10',392],['PX11',434],['PX12',527],['PX13',573]].forEach(([id,y])=>mark(857,y,col.cyan,made(id)))
  txt('SERVICE BRAKE',211,519,col.white,'center');seg(110,492,322,492,col.cyan);[['PX16',133],['PX15',193],['PX14',298]].forEach(([id,x])=>mark(x,492,col.cyan,made(id)))
  // Brakes: a full block while they hold, its outline while they stand open.
  const block=(x,y,w,h,state)=>{if(state==='open')box(x,y,w,h,col.green,2);else bar(x,y,w,h,state==='closed'?col.green:blink?col.yellow:col.ground)}
  const grip=id=>{const l=S.grips.filter((_,i)=>clamps[i].brake===id);return l.every(v=>v==='closed')?'closed':l.every(v=>v==='open')?'open':'moving'}
  block(178,353,49,28,grip('sf'));block(144,457,50,26,grip('sv2'));block(227,457,49,26,grip('sv1'));block(815,515,26,42,S.chain?S.hold?'moving':'closed':'open')
  txt('CURRENT TIME',538,426,col.white,'center');big(clock(s),541,471,col.cyan)
  box(396,585,172,122,col.cyan,2);[['AUTO MODE','auto',610],['MAN MODE','manual',646],['XFER MODE','transfer',681]].forEach(([t,k,y])=>{txt(t,515,y,col.yellow,'right');T.round(q(542),q(y-2),q(12),q(12),col.white,d.mode===k?col.green:col.grey,1)})
  if(d.bypass)txt('MAINTENANCE BYPASS',391,560,blink?col.yellow:col.dim);if(d.trainBypass)txt('TRAIN ERROR BYPASS',391,536,blink?col.yellow:col.dim)
  foot();banner(322,232,376,58);return
 }
 if(page==='status'){
  txt('RIDE ERR',67,45,col.white,'center');big(String(errorOf(s,false)),67,79,col.teal);txt('TRAIN ERR',870,47,col.white,'center');big(String(errorOf(s,true)),868,81,col.teal)
  big('TRAIN STATUS',468,48,col.teal);txt('SEAT',507,76,col.white,'center');txt('PIN',207,81,col.white,'center');txt('IN/OUT',213,104,col.white,'center');txt('ROW',138,104,col.white,'center')
  const sx=[310,440,567,688],lx=[366,497,623,745]
  for(let i=0;i<SEATS;i++){txt(String(i+1),sx[i]+3,102,col.white,'center');txt(String(i+1),sx[i]+3,616,col.white,'center')}
  for(let r=0;r<CARS;r++){
   const y=137+(CARS-1-r)*62.7
   big(String(r+1),136,y,col.white);ring(191,y,11,col.blue,S.pinsOut?.[r]?col.blue:null,1);ring(229,y,11,st&&!S.pinsOut?.[r]?col.green:col.dim,st&&!S.pinsOut?.[r]?col.green:null,1)
   for(let i=0;i<SEATS;i++){
    const k=r*SEATS+i;if(!st){box(sx[i]-39,y-15,78,30,col.dim,1);ring(lx[i],y,11,col.dim,null,1);continue}
    if(S.locks[k])tag(sx[i],y,78,30,'LOCKED',true);else tag(sx[i],y,78,30,blink?'OPEN':'',false)
    ring(lx[i],y,11,col.yellow,S.flaps[k]||!blink?null:col.red,1)
   }
  }
  const good=!!st&&S.locks.every(Boolean)&&S.flaps.every(Boolean)
  txt('TRAIN',870,132,col.white,'center');txt('COMM',870,155,col.white,'center');tag(870,186,94,32,S.comm?'OK!':'MISSING',S.comm)
  txt('SAFETY',870,241,col.white,'center');txt('CIRCUIT',870,264,col.white,'center');tag(870,296,94,32,good?'OK!':'MISSING',good)
  txt('QUEUE',870,351,col.white,'center');txt('GATES',870,374,col.white,'center');tag(870,406,94,32,S.airGates==='closed'?'CLOSED':'OPEN',S.airGates==='closed')
  box(806,459,128,102,st&&st.tilt<.005?col.green:col.yellow,1);(!st?['NO TRAIN','IN','STATION']:st.tilt<.005?['CHASSIS','DOWN','HARNESS','CAN MOVE']:st.tilt>.995?['CHASSIS','UP','HARNESS','LOCKED']:['CHASSIS','MOVING']).forEach((t,i,l)=>txt(t,870,510+(i-(l.length-1)/2)*23.5,st&&st.tilt<.005?col.green:col.yellow,'center'))
  foot();banner(18,640,474,66);return
 }
 if(page==='controls'){
  const r=s.sel?.row??0,seat=s.sel?.seat,up=!!S.rowUp?.[r],down=!!S.rowDown?.[r],pinned=!!S.pinsOut?.[r],free=!!S.pinsIn?.[r],busy=st&&(st.pins[r]>0&&st.pins[r]<1)
  big('TRAIN CONTROLS',478,36,col.teal)
  ;[['PIN LOCKED',pinned,78],['CHASSIS UP',up,101],['CHASSIS DOWN',down,124],['PIN UNLOCKED',free,147]].forEach(([t,on,y])=>{txt(t,370,y-1,col.white,'right');txt(t,714,y,col.white,'right');for(const x of [394,549])ring(x,y,11,on?col.yellow:col.green,on?col.yellow:null)})
  const cell=(x,y,on)=>{bar(x-11,y-14,22,28,on?col.green:col.ground);box(x-11,y-14,22,28,on?col.white:col.red,on?1:2)}
  txt('POWER',476,66,col.white,'center');cell(475,94,!!busy);txt('MOTOR',476,122,col.white,'center');cell(475,151,!!busy)
  for(let i=0;i<SEATS;i++){
   const x=[272,445,617,787][i],k=r*SEATS+i,X=st?.seats[k],on=S.locks?.[k],moving=!!X&&Math.abs(X.pin-X.cmd)>.01&&S.comm,lamp=(y,v,dx=0)=>ring(x+dx,y,11,v?col.yellow:col.green,v?col.yellow:null)
   txt('SEAT '+(i+1),x-61,180,col.white,'center')
   const good=!!st&&!s.activeFaults.some(f=>f.err==='train'&&f.seat===k);bar(x-131,199,150,28,good?col.green:col.deep);txt(good?'SEAT OK':st?'SEAT ERR':'NO TRAIN',x-56,213,good?'#1a9a8a':col.yellow,'center')
   const word=(t,y)=>txt(t,x-124,y);word('SEATBELT',244);cell(x,243,!!st);word('POWER',274);cell(x,273,moving);word('MOTOR',302);cell(x,302,moving)
   word('OPEN',332);lamp(332,!!X&&X.pin<1);word('LATCHED',355);lamp(355,!!X&&X.pin>=1&&!on);word('LOCKED',379);lamp(379,!!on);word('ARMREST',402);lamp(402,false,-18);lamp(402,false,17)
   word('FLAPS',460);{const f=!!S.flaps?.[k];bar(x-11,426,22,28,f?col.green:col.ground);box(x-11,426,22,28,f?col.yellow:col.red,2)};lamp(473,!!X&&!S.flaps[k])
   const mine=seat==null||seat===i;T.round(q(x-62),q(524),q(29),q(29),col.cyan,mine?'#1a7fd8':col.ground,2);big(String(i+1),x-61,524,mine?col.cyan:col.dim)
  }
  ring(820,356,11,col.green,null);ring(820,379,11,col.green,null);txt('EVAC 1',840,356);txt('EVAC 2',840,379)
  txt('TRAIN ERR',872,43,col.white,'center');big(String(errorOf(s,true)),870,74,col.teal);txt('TRAIN',870,126,col.white,'center');txt('COMM',870,148,col.white,'center');tag(865,180,88,32,S.comm?'OK!':'MISSING',S.comm)
  foot();banner(150,556,560,58);return
 }
 // ---- The pages whose names only are known.
 title(pageName(page))
 const line=(t,x,y,ok,w=300)=>{txt(t,x,y);ring(x+w,y,9,ok?col.green:col.red,ok?col.green:null)}
 const head=(l,y)=>{for(const [t,x,a] of l)txt(t,x,y,col.teal,a??'right');bar(40,y+14,880,1,col.teal)}
 if(page==='startup'){
  conditions(s).forEach(([t,ok],i)=>line(t,i<11?60:510,96+(i%11)*44,ok,i<11?370:380));foot();banner(40,640,590,66);return
 }
 if(page==='daily'){
  const w=s.tested,at=v=>v==null?'--:--:--':clock(s,v),row=(t,v,y)=>{txt(t,60,y);txt(v==null?'NOT TESTED':'TESTED '+at(v),900,y,v==null?blink?col.red:col.yellow:col.green,'right')}
  const stops=[['OPERATOR PANEL','desk'],...panelIds.filter(k=>s.crews.some(c=>c.panel===k)||w.stops[k]!=null).map(k=>[({backLoad:'REAR LOAD',frontUnload:'FRONT UNLOAD',frontLoad:'FRONT LOAD',backUnload:'REAR UNLOAD'})[k]+' BOX',k]),['TRANSFER PANEL','transfer'],['LIFT BOX','lift']]
  let y=92;for(const [t,k] of stops){row('E-STOP '+t,w.stops[k],y);y+=36}
  y+=10;row('SERVICE AND SAFETY BRAKES',s.brakeTestAt,y);y+=36
  for(const t of s.trains){row('HARNESSES AND FLAPS TRAIN '+(t.id+1),w.train[t.id],y);y+=36}
  txt('EMPTY TRAINS SENT TODAY',60,y);txt(s.dispatches+(s.testCycles?'   '+s.testCycles+' TO GO':''),900,y,col.cyan,'right')
  foot();banner(250,640,390,66);return
 }
 if(page==='ride1'){
  txt('RIDE STOPPED, OPERATION IN MANUAL.',60,96,col.yellow);txt('HOLD PANELVIEW ENABLE AND TOUCH.',60,124,col.yellow)
  const why=s.manualBlock;txt(why?why:s.manual.on?'BRAKES CAN BE OPENED BY HAND':'ACTIVATION OFF',60,166,why?col.red:col.green)
  ;[['SERVICE BRAKE 1','sv1',297],['SERVICE BRAKE 2','sv2',377],['SAFETY BRAKE','sf',457]].forEach(([t,id,y])=>{const l=S.grips.filter((_,i)=>clamps[i].brake===id),shut=l.filter(v=>v==='closed').length;txt(t,60,y);txt(shut===l.length?'CLOSED':shut?shut+' / '+l.length+' CLOSED':'OPEN',500,y,shut===l.length?col.green:col.yellow,'right')})
  txt('BRAKE AIR',60,537);txt(Math.round(S.air)+' PSI',500,537,S.air>90?col.cyan:col.red,'right')
  foot();banner(250,640,390,66);return
 }
 if(page==='ride2'){
  head([['DRIVE',60,'left'],['SPEED FT/S',420]],92);tyreSets.forEach((e,i)=>{const y=128+i*34;txt((e.id[0]==='F'?'FEEDER ':'TIRE ')+e.id,60,y);txt(feet(S.tyres[i]).toFixed(1),420,y,Math.abs(S.tyres[i])>.02?col.green:col.cyan,'right')})
  txt('LIFT CHAIN',60,478);txt(feet(S.chainV).toFixed(1),420,478,S.chain?col.green:col.cyan,'right')
  head([['PLACE',510,'left'],['STATE',900]],92)
  ;[['FLOOR',S.floorUp?'UP':S.floorDown?'DOWN':'MOVING'],['SWING ARM MECHANISM',S.sam.toUpperCase()],['CHASSIS',!st?'NO TRAIN':st.tilt<.005?'DOWN':st.tilt>.995?'UP':'MOVING'],['CHASSIS PINS',!st?'NO TRAIN':S.pinsOut.every(Boolean)?'LOCKED':S.pinsIn.every(Boolean)?'UNLOCKED':'MOVING'],['QUEUE GATES',S.airGates.toUpperCase()],['TRANSFER TRACK',S.table==='ride'?S.tableLocked?'LOCKED':'NOT LOCKED':S.table.toUpperCase()],['WIND',Math.round(S.wind*2.237)+' MPH']].forEach(([t,v],i)=>{txt(t,510,128+i*44);txt(v,900,128+i*44,col.cyan,'right')})
  txt('TIRES: TRANSFER PANEL.  FEEDER: BOX AT THE LIFT.',60,562,col.yellow)
  foot();banner(250,640,390,66);return
 }
 if(page==='log'){
  const n=15,at=Math.max(0,Math.min((ui.logOffset??0)*n,Math.max(0,s.history.length-n)))
  s.history.slice(at,at+n).forEach((h,i)=>{const y=92+i*33;txt(clock(s,h.at),40,y,col.cyan);txt(h.message,166,y,h.alarm?col.red:col.white,'left',1,q(660))})
  foot();return
 }
 if(page==='errors'){
  const f=s.activeFaults.filter(f=>f.err==='train'),old=s.history.filter(h=>h.alarm&&/HARNESS PROX|FLAP PROX|CHASSIS/.test(h.message))
  txt('TRAIN ERROR',60,96);big(String(errorOf(s,true)),330,96,errorOf(s,true)?col.red:col.cyan)
  if(!f.length&&!errorOf(s,true))txt('NO TRAIN ERROR',60,140,col.green);f.forEach((v,i)=>txt((trainCodes.indexOf(v.id)+1)+'  '+v.text,60,140+i*34,blink?col.red:col.yellow))
  if(!f.length&&errorOf(s,true))txt('9  ROW '+(st.heavy+1)+' CHASSIS NOT UP',60,140,blink?col.red:col.yellow)
  head([['EARLIER TODAY',60,'left']],280);old.slice(0,8).forEach((h,i)=>{txt(clock(s,h.at),60,316+i*34,col.cyan);txt(h.message,190,316+i*34)})
  foot();banner(40,640,460,66);return
 }
 if(page==='counters'){
  head([['TRAIN',60,'left'],['DISPATCHES TODAY',500],['STATE',900]],110);s.trains.forEach((t,i)=>{const y=160+i*54;big(String(i+1),76,y,col.white);big(String(s.sent[i]??0),500,y,col.cyan,'right');txt(({storage:'STORAGE',shunt:'TRANSFER',tableHold:'TRANSFER',station:'STATION',stopped:'STOPPED'})[t.phase]??'ON THE RIDE',900,y,col.white,'right')})
  txt('BOTH TRAINS',60,300);big(String(s.dispatches),500,300,col.cyan,'right');txt('THIS HOUR',60,360);big(String(s.hourlyDispatch),500,360,col.cyan,'right');txt('PREVIOUS HOUR',60,420);big(String(s.previousHour),500,420,col.cyan,'right')
  foot();return
 }
 if(page==='times'){
  head([['TRAIN',60,'left'],['LIFT',300],['COURSE',440],['BRAKES',580],['STATION',730],['LAP',900]],100)
  s.runTimes.forEach((r,i)=>{const y=142+i*50;txt(String(r.train),84,y);for(const [k,x] of [['lift',300],['course',440],['brakes',580],['station',730],['lap',900]])txt(mmss(r[k]),x,y,k==='lap'?col.yellow:col.cyan,'right')})
  if(!s.runTimes.length)txt('NO COMPLETE LAP YET',60,142,col.dim);foot();return
 }
 if(page==='svSpeed'||page==='sfSpeed'){
  const l=s.brakeSpeeds[page==='svSpeed'?'sv':'sf']
  head([['TIME',60,'left'],['TRAIN',360],['ENTRY FT/S',620],['EXIT FT/S',900]],100);l.forEach((r,i)=>{const y=142+i*50;txt(clock(s,r.at),60,y);txt(String(r.train),350,y,col.white,'right');txt(feet(r.in).toFixed(1),620,y,col.cyan,'right');txt(r.out<.2?'STOPPED':feet(r.out).toFixed(1),900,y,r.out<.2?col.yellow:col.cyan,'right')})
  if(!l.length)txt('NO TRAIN YET',60,142,col.dim);foot();return
 }
 if(page==='prox'){
  sensors.forEach((p,i)=>{const y=92+(i%8)*62,x=i<8?60:510;ring(x+10,y,10,S.made[i]?col.yellow:col.cyan,S.made[i]?col.yellow:null);txt(p.id,x+36,y);txt(p.label,x+36,y+24,col.cyan)})
  foot();return
 }
 // Configuration: behind maintenance's password.
 txt('MAINTENANCE PASSWORD REQUIRED',480,300,col.yellow,'center');box(330,330,300,46,col.white,1);if(blink)bar(344,342,12,22,col.white);foot()
}
