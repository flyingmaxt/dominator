// The application on Hydra's PanelView 1000 (640 x 480 points).
//
// Its main screen is the one lit in the player's photograph of the desk. That
// picture was straightened by the corners of the screen, and every mark on it
// measured: where each word, lamp, line and block stands, that small letters
// are 8 points wide and OPERATION, OK and the note 16, that lamps are hollow
// rings, that STORAGE's four are filled, that the loop ends short of the brake
// blocks and the lift's line runs off the bottom. Words were checked by
// drawing them in the terminal's letters, putting them through the
// photograph's blur and comparing. The picture is black and white: small
// letters, lines and blocks are as bright as each other, the large words about
// a third of that, so a dark color; which one is assumed, as are the colors of
// lamps, the button's two short lines, the message lines (blank there) and
// every other screen, made in the same manner (see REALISM.md).
//
// Everything shown is something the control system knows: switches, drives,
// valves, its own timers and commands. It does not know who is sitting where,
// whose belt is loose or what lightning is doing. A train is shown by the
// switches it has made. DOM-free apart from the canvas context handed in.
import {at,zones,marks,clamps,tyreSets,sensors,joints,CAR,CARS,SEATS,crestS,chainEnd,stored as storedAt,storageX,sAt} from './track.js'
import {station} from './platform.js'
import {swingGone,windLimit} from './sim.js'
import {terminal} from './terminal.js'

// Where the service brake ends and the safety brake begins (x).
const brakeSplit=-38.6

export const SW=640,SH=480
export const pages=['MAIN','HARNESSES','BRAKES','LIFT HILL','TRANSFER','ALARMS','EVENTS','DAILY TESTS']
// The few colors a terminal like this has. line: small letters, lines, blocks.
const col={ground:'#000000',line:'#d6dada',white:'#ffffff',dim:'#8a9090',off:'#50585c',on:'#00c43a',warn:'#ffe000',bad:'#ff2414',blue:'#4868ff',grey:'#b4b8b8',light:'#eceeee',shade:'#5c6060',ok:'#00a838'}
const inside=(b,x,y)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h
// ---- Touch areas. On the main screen each thing leads to its own screen; the
// others have a row of keys along the bottom.
const footY=444
const goTo=[[0,'MAIN'],[1,'HARNESS'],[2,'BRAKES'],[3,'LIFT'],[4,'TRANSFER'],[5,'ALARMS'],[6,'EVENTS'],[7,'DAILY']].map(([page,text],i)=>({page,text,x:2+i*80,y:footY,w:76,h:33}))
const mainKeys=[
 {page:5,x:34,y:6,w:110,h:120},{page:7,x:466,y:12,w:164,h:192},{page:4,x:44,y:204,w:290,h:92},
 {page:1,x:346,y:334,w:138,h:58},{page:1,x:346,y:244,w:172,h:72},{page:2,x:100,y:342,w:234,h:134},{page:3,x:522,y:300,w:114,h:178}
]
// Restraint release: the row and seat tiles and the two keys (page 1).
export const rowX=r=>72+(CARS-1-r)*71,tileY=i=>150+i*38
const seatKeys=[...Array(CARS*SEATS).keys()].map(k=>{const r=Math.floor(k/SEATS),i=k%SEATS;return {page:1,action:'sel:'+r+':'+i,label:'Mark row '+(r+1)+' seat '+(i+1),x:rowX(r)-30,y:tileY(i)-17,w:60,h:34}})
const rowKeys=[...Array(CARS).keys()].map(r=>({page:1,action:'sel:'+r,label:'Mark row '+(r+1),x:rowX(r)-32,y:102,w:64,h:26}))
export const hmiButtons=[
 {page:1,action:'release',label:'RELEASE marked harnesses',text:'RELEASE',x:410,y:372,w:104,h:52},
 {page:1,action:'lock',label:'LOCK marked harnesses',text:'LOCK',x:522,y:372,w:104,h:52},
 {page:2,action:'local',label:'LOCAL PANELS on / off',text:'LOCAL PANELS',x:420,y:386,w:212,h:50},
 {page:3,action:'local',label:'LOCAL PANELS on / off',text:'LOCAL PANELS',x:420,y:386,w:212,h:50},
 {page:7,action:'brakeTest',label:'BRAKE TEST',x:424,y:380,w:202,h:52},
 ...seatKeys,...rowKeys
]
const arrows=[{step:-1,x:592,y:52,w:42,h:180},{step:1,x:592,y:254,w:42,h:180}]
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
 const T=terminal(g);T.bar(0,0,SW,SH,col.ground)
 if(s.desk.power){if(s.time<s.screenBack)boot(T,s);else paint(T,s,page,ui)}
 g.restore()
}
// The terminal coming back up after a restart.
function boot(T,s){
 const left=s.screenBack-s.time,mid=(t,y,o)=>T.text(t,SW/2,y,{align:'center',c:col.line,...o})
 mid('PANELVIEW 1000',150,{size:2});mid(left>16?'TERMINAL SELF TEST':left>6?'LOADING APPLICATION  HYDRA':'CONNECTING TO THE CONTROLLER',200)
 mid(s.coldBoot===s.screenBack?'PRESS EMERGENCY RESET BEFORE STARTING THE RIDE':'THE RIDE AND THE DESK BUTTONS ARE NOT AFFECTED',300)
 T.box(200,240,240,16,col.line);T.bar(203,243,234*Math.min(1,1-left/24),10,col.line)
}
// ---- The main screen's places, as measured in the photograph.
const place={
 ok:[88,56,50,44],okLamp:[90,118],title:[318,28],modes:[256,48,126,86],modeY:[67,91,114],modeLamp:358,modeText:336,
 platform:[316,166],down:[316,193],floorLamp:[372,167,194],
 key:[546,16,74,56],note:[472,78,151,122],noteY:[92,116,140,164,188],
 storage:[197,217],dots:[[62,233],[160,233],[207,233],[306,233]],transfer:[255,259],trackY:281,joints:[196,270,314],
 bars:[353,249,86,18,294],station:[482,263],loop:[125,328,39,47],
 safety:[191,355,132,411,34,19],service:[281,399,235,452,34,17],
 harness:[360,16,346,365],monitor:[415,381],trains:[400,409,454],lift:[593,388],chain:[545,419,15,29],
 way:[[516,281],[524,282],[532,286],[539,293],[544,301],[546,309],[548,318],[556,348],[571,432],[580,464],[585,480]],lamps:[[548,318],[556,348],[571,432],[580,464]]
}
function paint(T,s,page,ui){
 const S=s.sensed,d=s.desk,blink=Math.floor(s.time*2)%2===0
 const txt=(t,x,y,c=col.line,align='left',max,size=1)=>T.text(t,x,y,{c,align,max,size}),big=(t,x,y,c=col.blue,align='left')=>txt(t,x,y,c,align,undefined,2)
 const ink=c=>c==='bad'||c==='blue'||c==='off'?col.white:col.ground
 const tag=(x,y,w,h,text,state='off')=>{T.bar(x,y,w,h,col[state]||state);txt(text,x+w/2,y+h/2,ink(state),'center',w-2)}
 const lamp=(x,y,r,fill,t=2)=>T.round(x,y,r,r,col.line,fill?col[fill]||fill:col.ground,t)
 const row=(x,y,w,label,value,state,split=.5)=>{txt(label,x,y,col.line,'left',w*split-2);tag(x+w*split,y-9,w*(1-split),18,value,state)}
 // A key as in the photograph: a gray plate with a light edge and a shaded
 // one. on: held in, lit in that color. dead: only its outline.
 const key=(b,lines,{on,dead}={})=>{
  if(dead)T.box(b.x,b.y,b.w,b.h,col.shade,2)
  else{T.bar(b.x,b.y,b.w,b.h,on?col.shade:col.light);T.bar(b.x+3,b.y+3,b.w-3,b.h-3,on?col.light:col.shade);T.bar(b.x+3,b.y+3,b.w-6,b.h-6,on&&on!==true?col[on]:on?col.off:col.grey)}
  const c=dead?col.dim:on===true||on==='blue'||on==='bad'?col.white:col.ground
  lines.forEach((t,i)=>txt(t,b.x+b.w/2,b.y+b.h/2+(i-(lines.length-1)/2)*16,c,'center',b.w-6))
 }
 const made=(...ids)=>ids.some(id=>S.made[sensors.findIndex(p=>p.id===id)])
 const un=s.alarms[0],act=s.activeFaults[0]?.text
 const [text,tone]=un?[un,'bad']:act?[act,'bad']:stateText(s)

 if(page===0){
  const Q=place
  // Everything all right, or not.
  const ok=!un&&!act&&!s.stopBlock,oc=ok?col.ok:col.bad
  T.round(...Q.ok,oc,un&&blink?col.bad:col.ground,2);big(ok?'OK':s.stopBlock?'STOP':'FAULT',Q.ok[0],49,un&&blink?col.white:oc,'center');lamp(...Q.okLamp,5,s.alarms.length?'warn':null,1)
  // The three modes.
  big('OPERATION',...Q.title,col.blue,'center');T.box(...Q.modes,col.line,2)
  ;[['AUTO MODE','auto','on'],['MAN MODE','manual','warn'],['XFER MODE','transfer','warn']].forEach(([t,m,c],i)=>{txt(t,Q.modeText,Q.modeY[i],col.line,'right');lamp(Q.modeLamp,Q.modeY[i],10,d.mode===m?c:null)})
  if(d.bypass)tag(262,138,112,16,'BYPASS ON',blink?'warn':'off')
  // The moving platform: two switches of it.
  txt('PLATFORM',...Q.platform,col.line,'center');txt('DOWN',...Q.down,col.line,'center')
  lamp(Q.floorLamp[0],Q.floorLamp[1],6,S.floorUp?'on':null,1);lamp(Q.floorLamp[0],Q.floorLamp[2],6,S.floorDown?'on':null,1)
  {const [x,y,w,h]=Q.key,due=s.brakeTestAt==null||s.testCycles>0;key({x,y,w,h},['DAILY','TESTS'],{});T.box(...Q.note,col.line,2);['DAILY','TESTS','MUST BE','COMPLETED','DAILY'].forEach((t,i)=>big(t,548,Q.noteY[i],due?col.bad:'#a01810','center'))}
  // Storage: the ends of a train standing there and the two places of the
  // transfer section beside it.
  const home=S.table==='ride',away=S.table==='storage',inStore=s.trains.some(t=>t.phase==='storage'),push=s.trains.find(t=>t.phase==='shunt')
  txt('STORAGE',...Q.storage,col.line,'center')
  Q.dots.forEach(([x,y],i)=>T.round(x,y,7,7,col.line,inStore&&i<2||push&&(1-push.st)*3.2>=2.4-i*.8?col.warn:i>1&&away?col.on:col.grey,1))
  // The track, a block at a time, yellow with a train in it.
  const lane=b=>S.blocks[b]?col.warn:col.line,y=Q.trackY,[a,b,c]=Q.joints,[lx,ly,rx,ry]=Q.loop
  T.path([...Array.from({length:49},(_,i)=>{const q=-Math.PI/2-i/48*2.91;return [lx+Math.cos(q)*rx,ly+Math.sin(q)*ry]})],lane('br1'),2)
  T.line(lx,y,a,y,lane('br1'),2)
  const moved=home?0:away?48:12,tc=home&&S.tableLocked?lane('br2'):col.warn
  T.line(a+8,y-2-moved,b,y-2-moved,tc);T.line(a+8,y+2-moved,b,y+2-moved,tc);T.line(b,y-moved,c,y-moved,tc,2)
  T.line(c+8,y,350,y,home?lane('br2'):col.off,2)
  txt('TRANSFER',...Q.transfer,home&&S.tableLocked?col.line:col.warn,'center')
  if(home||S.table!=='ride'){lamp(a,y,8,made('PX5','PX6','PX7')?'warn':null);if(home){lamp(b,y,8,made('PX8','PX9')?'warn':null);lamp(c,y,8,made('PX10')?'warn':null)}else for(const x of [b,c])T.round(x,y,8,8,col.off,col.ground,2)}
  // Brakes: green while they stand open, bright while they hold.
  const grip=safe=>{const q=S.grips.filter((_,i)=>!clamps[i].table&&clamps[i].x>brakeSplit===safe);return q.every(v=>v==='closed')?col.grey:q.every(v=>v==='open')?col.on:col.warn}
  {const [x,y,u,v,w,h]=Q.safety;txt('SAFETY',x,y,col.line,'center');txt('BRAKE',x,y+16,col.line,'center');T.bar(u,v,w,h,grip(true))}
  {const [x,y,u,v,w,h]=Q.service;txt('SERVICE',x,y,col.line,'center');txt('BRAKE',x,y+16,col.line,'center');T.bar(u,v,w,h,grip(false))}
  // Station: the two platforms with the train between them, green when it has
  // stopped in place.
  {const [x,y0,w,h,y1]=Q.bars;for(const v of [y0,y1]){if(S.floorUp)T.bar(x,v,w,h,col.grey);else T.box(x,v,w,h,S.floorDown?col.grey:col.warn,2)}if(S.blocks.station)for(let k=0;k<CARS;k++)T.bar(x+1+k*10.6,274,9,14,S.parked!=null?col.on:col.warn)}
  txt('STATION',...Q.station,col.line,'center')
  // Down past the switches to the lift hill and off the screen.
  T.path(Q.way.slice(0,8),lane('entry'),2);T.path(Q.way.slice(7),lane('lift'),2)
  ;[['PX14'],['PX15'],['PX18'],['PX19','PX20']].forEach((ids,i)=>lamp(...Q.lamps[i],8,made(...ids)?'warn':null))
  txt('LIFT',...Q.lift,col.line,'center');txt('HILL',Q.lift[0],Q.lift[1]+16,col.line,'center')
  T.bar(...Q.chain,S.hold?col.bad:S.chain?S.chainV>.1?col.on:col.warn:col.grey)
  // Harness monitor: a row's lamp is lit when its four are locked and have
  // been open since the train came in.
  for(let r=0;r<CARS;r++){
   const [x0,dx,ty,ly]=Q.harness,x=x0+(CARS-1-r)*dx,k=[0,1,2,3].map(i=>r*SEATS+i),good=S.locks&&k.every(q=>S.locks[q]&&S.cycled[q]),open=S.locks&&k.some(q=>!S.locks[q])
   txt(String(r+1),x,ty,col.line,'center');lamp(x,ly,7,!S.locks?null:good?'on':open?s.locked&&!blink?null:'warn':s.locked&&blink?'bad':null,1)
  }
  txt('HARNESS MONITOR',...Q.monitor,col.line,'center')
  txt('TRAINS',Q.trains[0],Q.trains[1],col.line,'center');T.round(Q.trains[2],Q.trains[1],8,8,col.line,S.trains===2?col.on:S.trains?col.warn:col.grey,1)
  // Messages, where the photograph has nothing.
  if(text){
   const lines=[''];for(const w of text.split(' ')){if((lines.at(-1)+' '+w).trim().length>28)lines.push(w);else lines[lines.length-1]=(lines.at(-1)+' '+w).trim()}
   const hot=un?blink:act;if(un||act){T.bar(6,136,236,58,hot?col.bad:col.ground);T.box(6,136,236,58,col.bad,2)}
   lines.slice(0,3).forEach((t,i)=>txt(t,12,148+i*17,un||act?col.white:col[tone]))
   if(s.alarms.length>1)txt('+'+(s.alarms.length-1),238,184,col.white,'right')
  }
  return
 }
 // The key that gives the brake and lift panels out on the ride control.
 const localKey=()=>{
  const b=hmiButtons.find(b=>b.action==='local'),q=s.local,why=q.enabled?null:s.localBlock
  key(b,['LOCAL PANELS '+(q.enabled?'ON':'OFF'),s.localEstop?'E-STOP IN':why||(d.hmiEnable?q.enabled?'TOUCH TO TAKE BACK':'TOUCH TO GIVE CONTROL':'HOLD PANELVIEW ENABLE')],{dead:!!why,on:q.enabled?'warn':null})
 }
 // ---- The other screens: a title and the message under it, keys below.
 big(pages[page],8,15);txt(clock(s),632,15,col.line,'right')
 txt(d.mode==='transfer'?'XFER MODE':d.mode==='auto'?'AUTO MODE':'MAN MODE',540,15,d.mode==='auto'?col.on:col.warn,'right');if(d.bypass)txt('BYPASS',440,15,blink?col.warn:col.dim,'right')
 T.bar(0,30,SW,2,col.line)
 if(page<5||page===7){if(un||act){T.bar(4,36,632,20,un&&!blink?col.ground:col.bad);T.box(4,36,632,20,col.bad,2)}txt(text+(s.alarms.length>1?'  +'+(s.alarms.length-1):''),12,46,un||act?col.white:col[tone],'left',616)}
 for(const b of goTo)key(b,[b.text],{on:b.page===page?true:b.page===5&&s.alarms.length&&blink?'bad':null})
 if(page===1){
  // Rows as on the main screen: 1, the front, at the right; seats from the
  // load side down.
  const st=s.stationTrain
  txt('LOADING SIDE',8,72,col.dim);txt('FRONT',632,72,col.dim,'right')
  for(let r=0;r<CARS;r++){
   const x=rowX(r),marked=s.sel?.row===r&&s.sel.seat==null,open=s.gates[r]
   tag(x-32,81,64,16,open<.02?'GATE CL':open>.98?'GATE OP':'GATE',open<.02?'off':'warn')
   key({x:x-32,y:101,w:64,h:28},['ROW '+(r+1)],{on:marked?'blue':null})
   for(let i=0;i<SEATS;i++){
    const k=r*SEATS+i,v=S.locks?.[k],y=tileY(i),c=!S.locks?'off':v&&S.cycled[k]?'on':S.open[k]||!blink?'warn':'bad'
    T.bar(x-30,y-17,60,34,col[c]);if(S.locks)big(String(i+1),x,y,ink(c),'center')
    // Not opened yet since the train came in: a black bar along its foot.
    if(S.cycled&&!S.cycled[k])T.bar(x-24,y+10,48,4,col.ground)
    if(s.sel?.row===r&&(s.sel.seat==null||s.sel.seat===i))T.box(x-32,y-19,64,38,col.blue,4)
   }
  }
  txt('UNLOADING SIDE',8,292,col.dim);tag(158,283,150,18,'GATE '+S.exitGate.toUpperCase(),S.exitGate==='released'?'on':'warn')
  txt('IN STATION '+(S.parked!=null?mmss(S.parked):'--:--'),632,290,S.parked!=null?col.line:col.dim,'right')
  const n=S.locks?.filter((v,k)=>v&&S.cycled[k]).length,open=S.locks?.filter(v=>!v).length,fresh=S.cycled?.filter(Boolean).length
  row(8,314,300,'LOCK COMMAND',s.reopened?'PART RELEASED':s.locked?'LOCK':'UNLOCK',s.locked&&!s.reopened?'on':'warn')
  row(8,336,300,'LOCKED',S.locks?CARS*SEATS-open+' OF '+CARS*SEATS:'NO TRAIN',S.locks?open?'warn':'on':'off')
  row(8,358,300,'CYCLED THIS STOP',S.locks?st.unlocked?fresh+' OF '+CARS*SEATS:'NOT YET':'--',S.locks&&st.unlocked?fresh===CARS*SEATS?'on':'warn':'off')
  row(8,380,300,'VERIFIED',S.locks?(st.unlocked?n:0)+' OF '+CARS*SEATS:'--',S.locks&&st.unlocked&&n===CARS*SEATS?'on':'off')
  row(8,402,300,'FLOOR',S.floorUp?'UP':S.floorDown?'DOWN':s.floor>swingGone?'MOVING':'GATE MOVING',S.floorUp||S.floorDown?'on':'warn')
  const missing=S.enablesNeeded.filter(k=>!S.enables[k]).map(k=>station.panels[k].name.split(' ').map(w=>w[0]).join(''))
  row(8,424,300,'ENABLES',missing.length?'WAITING '+missing.join(' '):'HELD',missing.length?'off':'on')
  const why=s.releaseBlock,live=d.hmiEnable,can={release:!why&&s.selectedSeats.some(k=>!S.open[k]),lock:!!s.sel&&s.reopened&&s.selectedSeats.some(k=>S.open[k])}
  T.box(322,300,310,134,col.line,2);txt('MARKED',332,315,col.line);tag(410,305,216,20,s.selName,s.sel?'grey':'off')
  txt(why&&!can.lock?why:live?'TOUCH RELEASE OR LOCK':'HOLD PANELVIEW ENABLE, THEN TOUCH',332,345,why&&!can.lock?col.dim:live?col.white:blink?col.warn:col.line,'left',296)
  for(const b of hmiButtons.slice(0,2))key(b,[b.text],{dead:!can[b.action],on:live&&can[b.action]?b.action==='release'?'warn':'on':null})
 }else if(page===2){
  // The brake run from above, the train coming in from the left.
  const x0=-58.5,x1=10,k=620/(x1-x0),X=x=>10+(x-x0)*k,cy=140
  for(const [a,b,id,name] of [[x0,brakeSplit,'br1','SERVICE BRAKE'],[brakeSplit,joints[0],'br1','SAFETY BRAKE'],[...joints,'br2','TRANSFER'],[joints[1],x1,'station','STATION']]){
   const on=S.blocks[id];T.box(X(a)+1,64,X(b)-X(a)-2,122,on?col.warn:col.off,on?2:1);txt(name,(X(a)+X(b))/2,77,on?col.warn:col.line,'center')
  }
  for(const z of [-22,20])T.bar(X(x0),cy+z,X(x1)-X(x0),2,col.line)
  for(const j of joints)T.bar(X(j),111,1,58,S.tableLocked?col.line:col.warn)
  clamps.forEach((c,i)=>{const v=S.grips[i],w=(c.half??.8)*2*k,o=v==='closed'?6:11;for(const z of [-1,1])T.bar(X(c.x)-w/2,cy+z*o-4,w,8,v==='closed'?col.grey:v==='open'?col.on:col.warn);txt(c.id,Math.min(X(c.x),X(c.x<brakeSplit?brakeSplit:joints[c.x<joints[0]?0:1])-16),102,col.line,'center')})
  tyreSets.forEach((q,i)=>{const v=S.tyres[i],on=Math.abs(v)>.03;for(const z of [-1,1])lamp(X(q.x),cy+z*11,5,on?'on':null,1);txt(q.id,X(q.x),178,col.line,'center');if(on)txt(v>0?'>':'<',X(q.x),cy,col.white,'center')})
  sensors.forEach((p,i)=>{if(p.s>sAt(9))return;const x=X(p.x),on=S.made[i],y=cy+(p.z||0)*52;T.bar(x-3,y-3,6,6,on?col.warn:col.dim);txt(p.id.slice(2),x,i%2?212:197,on?col.warn:col.dim,'center')})
  for(const t of s.trains){
   const q=s.plcAt[t.id];if(q==null||t.phase==='storage'||t.phase==='shunt'||q>sAt(9))continue
   if(S.table!=='ride'&&t.phase==='tableHold')continue
   const x=at(q).x;for(let r=0;r<CARS;r++){const c=x+(3.5-r)*CAR;if(c>x0+.8&&c<x1-.8)T.box(X(c-.8),cy-28,1.6*k,56,col.warn,2)}
  }
  big('BRAKES',8,234);clamps.forEach((c,i)=>row(8,257+i*21,194,c.id+(c.table?' TRANSFER':c.x<brakeSplit?' SERVICE':' SAFETY'),S.grips[i].toUpperCase(),S.grips[i]==='closed'?'grey':S.grips[i]==='open'?'on':'warn',.58))
  row(8,430,194,'BRAKE AIR',Math.round(S.air)+' PSI',S.air<100?'bad':'on',.58)
  big('TIRES',220,234);tyreSets.forEach((q,i)=>{const v=S.tyres[i],on=Math.abs(v)>.03;row(220,257+i*21,184,q.id,on?(v>0?'FWD ':'REV ')+Math.abs(v).toFixed(1)+' M/S':'STOPPED',on?'on':'off',.3)})
  big('NEXT TRAIN',420,234)
  const on=s.trains.find(t=>['br1','br1Hold','br2','br2Hold','tableHold','advance'].includes(t.phase))
  row(420,257,212,'TRAIN',on?String(on.id+1):'NONE',on?'warn':'off',.46)
  row(420,278,212,'STATE',on?{br1:'BRAKING',br1Hold:'SAFETY BRAKE',br2:'ROLLING ON',br2Hold:'WAITING',tableHold:'ON TRANSFER',advance:'TO STATION'}[on.phase]:'--',on?'on':'off',.46)
  row(420,299,212,'STATION',S.blocks.station?'OCCUPIED':'CLEAR',S.blocks.station?'warn':'on',.46)
  row(420,320,212,'FLOOR',S.floorDown?'DOWN':'NOT DOWN',S.floorDown?'on':'warn',.46)
  row(420,341,212,'TRANSFER',s.tableHome?'LOCKED':'NOT LOCKED',s.tableHome?'on':'bad',.46)
  row(420,362,212,'ENTRY SPEED',s.entrySpeed?(s.entrySpeed*2.237).toFixed(1)+' MPH':'--',s.entrySpeed?'grey':'off',.46)
  localKey()
 }else if(page===3){
  // The lift from the side, the way the train goes to the right.
  const S0=156,S1=chainEnd+5,X=q=>20+(q-S0)*4.05,Y=q=>404-(at(q).y-at(160).y)*7.2,pts=(a,b)=>{const o=[];for(let q=a;q<b;q+=2)o.push([X(q),Y(q)]);o.push([X(b),Y(b)]);return o}
  const lane=b=>S.blocks[b]?col.warn:col.line
  T.path(pts(S0,zones.chain[0]),lane('entry'),2);T.path(pts(zones.chain[0],chainEnd),lane('lift'),4);T.path(pts(chainEnd,S1),lane('course'),2)
  if(S.chain&&S.chainV>.05){const n=Math.floor(s.time*2)%4;for(let q=zones.chain[0]+2+n*2;q<chainEnd-2;q+=8){const x=X(q),y=Y(q)-11;T.path([[x-6,y+6],[x+1,y],[x-3,y-7]],col.on,2)}}
  sensors.forEach((p,i)=>{if(p.s<S0||p.s>S1||p.id==='PX20')return;const x=X(p.s),y=Y(p.s)+17,on=S.made[i]||p.id==='PX19'&&S.made[i+1],l=p.id==='PX18';lamp(x,y,6,on?'warn':null,1);txt(p.id==='PX19'?'PX19 20':p.id,x+(l?0:11),y+(l?17:3),on?col.warn:col.line,l?'center':'left')})
  for(const t of s.trains){const q=s.plcAt[t.id];if(q==null||q<S0||q>S1||t.phase==='storage')continue;for(let r=0;r<CARS;r++){const c=Math.min(S1,Math.max(S0,q+(3.5-r)*CAR));T.bar(X(c)-3,Y(c)-9,6,6,col.warn)}}
  txt('95 FT',X(crestS)-8,Y(crestS)-24,col.line,'center')
  row(8,76,280,'LIFT DRIVE',S.chain?S.hold?'HOLDING TRAIN':S.chainV<S.chainTo-.05?'SPEEDING UP':'RUNNING':s.liftRun?'STOPPED':'LIFT STOP',S.hold?'warn':S.chain?'on':'bad',.46)
  row(8,98,280,'CHAIN SPEED',S.chainV.toFixed(2)+' M/S','grey',.46)
  row(8,120,280,'LAST LIFT TIME',s.liftTime?s.liftTime.toFixed(0)+' S':'--','grey',.46)
  row(8,142,280,'WIND AT TOP',Math.round(S.wind)+' MPH',S.wind>windLimit?'bad':S.wind>windLimit-8?'warn':'on',.46)
  row(8,164,280,'WAY AHEAD',s.aheadClear?'CLEAR':'NOT CLEAR',s.aheadClear?'on':'warn',.46)
  localKey()
 }else if(page===4){
  const x0=-55,x1=10,k=620/(x1-x0),X=x=>10+(x-x0)*k,yr=196,ys=104,pos=S.table==='ride'?0:S.table==='storage'?1:.5,ty=yr+(ys-yr)*pos
  const rails=(a,b,y,c=col.line)=>{for(const z of [-8,7])T.bar(X(a),y+z,X(b)-X(a),2,c)}
  txt('STORAGE',X(-40),ys-22,col.line,'center');txt('BRAKES',X(-40),yr-20,col.line,'center');txt('STATION',X(1),yr-20,col.line,'center')
  rails(x0,joints[0]-.3,yr);rails(joints[1]+.3,x1,yr);rails(storageX[0],storageX[1],ys)
  T.box(X(joints[0]),ty-15,X(joints[1])-X(joints[0]),30,S.tableLocked?col.on:col.warn,2);rails(joints[0]+.3,joints[1]-.3,ty,S.tableLocked?col.line:col.warn)
  const box=(x,y,id)=>{for(let r=0;r<CARS;r++){const c=x+(3.5-r)*CAR;if(c>x0+.8)T.bar(X(c-.8),y-11,1.6*k,22,col.warn)}txt('TRAIN '+(id+1),Math.max(36,X(x)),y+25,col.warn,'center')}
  for(const t of s.trains){const q=s.plcAt[t.id];if(t.phase==='storage')box(storedAt[0],ys,t.id);else if(t.phase==='shunt')box((storedAt[0]+at(marks.table).x)/2,ys,t.id);else if(t.phase==='tableHold')box(at(marks.table).x,ty,t.id);else if(q!=null&&q<sAt(9))box(at(q).x,yr,t.id)}
  for(const j of joints)lamp(X(j),ty,6,S.tableLocked?'on':'warn',1)
  big('LOCAL PANEL',8,246);const q=s.transfer
  row(8,270,290,'TRANSFER MODE',d.transferKey?'ENABLED':'OFF',d.transferKey?'on':'off');row(8,291,290,'PANEL E-STOP',q.estop?'PRESSED':'OK',q.estop?'bad':'on')
  row(8,312,290,'TRACK TO RIDE',q.ride?'PRESSED':'RELEASED',q.ride?'on':'off');row(8,333,290,'TRACK TO STORAGE',q.storage?'PRESSED':'RELEASED',q.storage?'on':'off');row(8,354,290,'TRAIN FORWARD',q.forward?'PRESSED':'RELEASED',q.forward?'on':'off');row(8,375,290,'TRAIN REVERSE',q.reverse?'PRESSED':'RELEASED',q.reverse?'on':'off')
  row(8,405,290,'TRACK POSITION',{ride:'AT RIDE',storage:'AT STORAGE',between:'BETWEEN'}[S.table],S.table==='between'?'warn':'on');row(8,426,290,'LOCK PINS',S.tableLocked?'IN':'OUT',S.tableLocked?'on':'warn')
  big('PERMISSIVES',322,246)
  const why=(l,b,y)=>{lamp(331,y,7,b?'bad':'on',1);txt(l,346,y);txt(b||'OK',346,y+16,b?col.bad:col.dim,'left',286)}
  why('TRACK TO '+(S.table==='storage'?'RIDE':'STORAGE'),s.moveBlock(S.table==='storage'?'ride':'storage'),272);why('TRAIN FORWARD',s.jogBlock(1),312);why('TRAIN REVERSE',s.jogBlock(-1),352);why('TRANSFER MODE OFF',s.transferSecure?null:'TRACK NOT HOME',392)
 }else if(page===7){
  // What the tests of the day have shown the control system.
  const o=s.opening,rows=[['BRAKES OPEN AND SHUT',s.brakeTestAt!=null],...o?[['E-STOPS',!!o.estops],['FLOOR AND FRONT GATE',!!o.floor],['LOADING GATES',!!o.gates],['HARNESSES, BOTH TRAINS',!!o.locks],...o.full?[['LIFT RUN EMPTY',!!o.lift]]:[],['EMPTY TRAINS'+(s.testCycles?' · '+s.testCycles+' TO GO':''),!!o.cycles]]:[]]
  big('SAFETY TESTS',8,78);rows.forEach(([t,ok],i)=>{const y=108+i*26;lamp(18,y,8,ok?'on':null);txt(t,36,y,ok?col.line:col.warn);txt(ok?'DONE':'TO DO',300,y,ok?col.on:col.warn)})
  const cond=conditions(s);big(d.mode==='auto'?'DISPATCH':'ADVANCE',386,78);cond.forEach(([t,ok],i)=>{const y=102+i*18;lamp(393,y,6,ok?'on':'bad',1);txt(t,406,y,ok?col.line:col.bad,'left',230)})
  const b=hmiButtons.find(b=>b.action==='brakeTest'),why=s.brakeTestBlock,now=s.brakeTestText(clamps.map(m=>m.id))
  key(b,[now?'TESTING '+now:'BRAKE TEST',now?'EVERY BRAKE ONCE':why||(d.hmiEnable?'TOUCH TO START':'HOLD PANELVIEW ENABLE')],{dead:!now&&!!why,on:now?'warn':null})
  row(8,396,390,'CYCLES TODAY',String(s.cycles),'grey',.5);row(8,420,390,'TRAINS IN SERVICE',String(S.trains),'grey',.5)
 }else{
  // Lists: alarms (state, coming and going) and the event log.
  const alarms=page===5
  const un=s.alarms.map(t=>({text:t,state:s.activeFaults.some(f=>f.text===t&&!f.needsTech&&!f.cause())?'CLEARED':'NEW',at:s.history.find(e=>e.message===t)?.at,tone:'bad'}))
  const live=s.activeFaults.filter(f=>!s.alarms.includes(f.text)).map(f=>({text:f.text,state:'ACTIVE',at:f.at,tone:'warn'}))
  const past=s.history.filter(e=>!alarms||e.alarm).map(e=>({text:e.message,at:e.at,state:'',tone:e.alarm&&!alarms?'bad':null}))
  const list=alarms?[...un,...live,...past]:past,n=17,o=Math.min((alarms?ui.alarmOffset:ui.eventOffset)||0,Math.max(0,list.length-1))
  txt('TIME',8,43,col.dim);txt('MESSAGE',88,43,col.dim)
  for(let i=0;i<n;i++){
   const e=list[o+i],y=53+i*22;if(!e)continue
   const solid=e.tone&&alarms&&(e.tone==='warn'||blink);if(solid)T.bar(4,y,582,20,col[e.tone])
   const c=solid?ink(e.tone):e.tone==='bad'?'#ff8074':col.line
   txt(clock(s,e.at),8,y+10,c);txt(e.text,88,y+10,c,'left',e.state?424:496);if(e.state)txt(e.state,582,y+10,c,'right')
  }
  for(const b of arrows){key(b,[]);const x=b.x+b.w/2-1,y=b.y+b.h/2;for(let i=0;i<10;i++)T.bar(x-i,y+(b.step<0?i-5:5-i),2*i+2,1,col.ground)}
  txt((list.length?o+1:0)+'/'+list.length,613,243,col.dim,'center',56)
  if(alarms)txt('ACKNOWLEDGE IS THE BLUE BUTTON ON THE DESK',296,435,col.dim,'center')
 }
}
