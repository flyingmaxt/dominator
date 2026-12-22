// Iron Menace's HMI, the application on the console's panel PC. The photo of
// the desk shows that PC at the Windows desktop before commissioning, so the
// screens are a reconstruction in the manner of the panel-PC visualisations
// used on machinery of this kind: a grey ground with bevelled fields, a
// message line across the top, a mimic of the track, softkeys along the
// bottom (see REALISM.md). Everything shown is something the control system
// knows: switches, drives, valves, its own timers and commands. It does not
// know who is sitting where, whose belt is loose or what lightning is doing.
//
// A train is drawn where its first car last made a proximity switch, so it
// steps from switch to switch rather than gliding. DOM-free apart from the
// canvas context handed in.
import {at,blocks,zones,marks,magnets,clamps,tyreSets,sensors,joints,CAR,CARS,SEATS,lipS,dropFoot,startX,speeds} from './track.js'
import {station} from './platform.js'
import {storeTravel} from './equipment.js'
import {slideGone} from './sim.js'

export const SW=1280,SH=720
export const pages=['OVERVIEW','STATION','BRAKE RUN','LIFT','TRANSFER','ALARMS','EVENTS']
const headH=58,footY=660
const col={ground:'#b8bec3',field:'#d5d9dc',white:'#f4f5f5',ink:'#14191d',dim:'#59636b',off:'#8f989f',on:'#27a845',warn:'#f4c21f',bad:'#d2231a',navy:'#173a5e',blue:'#2c6fb5',track:'#5c666e'}
// The transfer page's touch buttons and the paging arrows on the lists.
export const hmiButtons=[
 {page:4,action:'panelEnable',label:'ENABLE LOCAL PANEL',x:858,y:560,w:190,h:72},
 {page:4,action:'panelDisable',label:'DISABLE LOCAL PANEL',x:1062,y:560,w:192,h:72},
 {page:2,action:'brakeTest',label:'BRAKE TEST',x:962,y:602,w:292,h:40},
 {page:3,action:'liftOn',label:'ENABLE LIFT PANEL',x:384,y:510,w:188,h:52},
 {page:3,action:'liftOff',label:'DISABLE LIFT PANEL',x:384,y:570,w:188,h:52}
]
// The station page's seat tiles and row headings: touching one marks it for
// RELEASE and LOCK. B&M inverted coasters are described as opening a row or a
// pair of rows from the console; a single seat, and the look of this block,
// are a reconstruction.
export const rowX=r=>392+(1-r)*179.4,tileY=i=>352+(i-3)*44.6
const seatKeys=[...Array(CARS*SEATS).keys()].map(k=>{const r=Math.floor(k/SEATS),i=k%SEATS;return {page:1,action:'sel:'+r+':'+i,label:'Mark row '+(r+1)+' seat '+(i+1),x:rowX(r)-32,y:tileY(i)-19,w:64,h:38}})
const rowKeys=[...Array(CARS).keys()].map(r=>({page:1,action:'sel:'+r,label:'Mark row '+(r+1),x:rowX(r)-40,y:162,w:80,h:30}))
const releaseKeys=[
 {page:1,action:'release',label:'RELEASE marked restraints',text:'RELEASE',x:404,y:572,w:124,h:58},
 {page:1,action:'lock',label:'LOCK marked restraints',text:'LOCK',x:536,y:572,w:124,h:58}
]
hmiButtons.push(...seatKeys,...rowKeys,...releaseKeys)
const arrows=[{step:-1,x:1196,y:120,w:66,h:200},{step:1,x:1196,y:436,w:66,h:200}]
const inside=(b,x,y)=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h
export function hmiHit(u,v,page){
 const x=u*SW,y=v*SH
 if(y>=footY)return {kind:'page',page:Math.max(0,Math.min(pages.length-1,Math.floor(u*pages.length)))}
 for(const b of hmiButtons)if(b.page===page&&inside(b,x,y))return {kind:'hmi',action:b.action,label:b.label}
 if(page>=5)for(const b of arrows)if(inside(b,x,y))return {kind:'scroll',step:b.step}
 return null
}
// Every condition for a dispatch with its state, as the overview lists them.
// Together they agree with the control system's own inhibits.
export function conditions(s){
 const d=s.desk,S=s.sensed,st=s.stationTrain,over=d.bypass&&d.mode==='manual'
 const locked=S.locks?S.locks.filter((v,k)=>v&&S.cycled[k]).length:0,need=S.enablesNeeded,held=need.filter(k=>S.enables[k]).length
 return [
  ['CONTROL POWER',d.power],
  [s.stopBlock==='LOCKOUT'?'LOCKOUT SWITCH ON · '+s.lockedOff:'E-STOP CIRCUIT',!s.stopBlock],
  ['NO FAULT PRESENT',!s.activeFaults.length],
  ['ALARMS ACKNOWLEDGED',!s.alarms.length],
  ['RIDE STARTED',s.run&&!s.stopping],
  ['TRANSFER TRACK LOCKED',s.tableHome],
  ['MODE · BYPASS OFF',d.mode!=='transfer'&&!(d.bypass&&d.mode==='auto')],
  ['TRAIN IN STATION',!!st],
  ['RESTRAINTS VERIFIED '+locked+' / '+CARS*SEATS,!!st&&(locked===CARS*SEATS||over)],
  ['ENABLES '+held+' / '+need.length,!!st&&(held===need.length||over)],
  ['AIR GATES CLOSED',!st||!s.panels.backLoad.airGates&&!s.gates.some(g=>g>.02)],
  ...d.mode==='auto'?[]:[['PLATFORM RETRACTED',!st||s.floor<=.005]],
  ['LIFT CLEAR AND RUNNING',!S.blocks.lift&&!S.blocks.hold&&(s.liftRun||!s.run)],
  ['WIND BELOW LIMIT',!s.inhibits.includes('HIGH WIND')],
  ...s.supplyBlock?[[s.supplyBlock,false]]:[]
 ]
}
// What the system is waiting for, in one line.
export function stateText(s){
 const d=s.desk
 if(s.estopIn)return [s.stopPressed?'E-STOP · '+s.estopWhere:s.estopText,'bad']
 if(s.latched)return ['E-STOP RESET REQUIRED','bad']
 if(s.stationHold)return [s.stationStopIn?'STATION STOP · '+s.stationHold.name:'STATION STOP PULLED OUT · RIDE START TO RESTART','bad']
 if(s.crest.enabled)return ['LIFT PANEL HAS CONTROL','warn']
 if(s.crest.isolated)return ['LIFT DRIVES ISOLATED','warn']
 if(s.stopping)return ['RIDE STOPPING · TRAINS RUN TO NEXT BRAKE','warn']
 if(d.mode==='transfer')return [s.transfer.enabled?'TRANSFER · LOCAL PANEL HAS CONTROL':'TRANSFER · LOCAL PANEL NOT ENABLED','warn']
 if(s.brakeTest)return ['BRAKE TEST RUNNING','warn']
 if(!s.run&&s.supplyBlock)return ['RIDE STOPPED · '+s.supplyBlock,'warn']
 if(!s.run)return ['RIDE STOPPED · READY FOR RIDE START','warn']
 if(s.sequence)return [s.floor>.005?'DISPATCH SEQUENCE · PLATFORM RETRACTING':'DISPATCH SEQUENCE','on']
 const st=s.stationTrain
 if(!st)return [s.trains.some(t=>t.phase==='advance')?'TRAIN ADVANCING TO STATION':'STATION EMPTY','on']
 if(d.mode==='auto'&&s.floorCmd===1&&s.floor<.995)return ['PLATFORM EXTENDING','on']
 if(!s.locked)return ['RESTRAINTS RELEASED · UNLOAD AND LOAD','on']
 if(s.reopened)return ['RESTRAINT RELEASED · ROW '+[...new Set(st.seats.map((x,k)=>x.lock?0:Math.floor(k/SEATS)+1).filter(Boolean))].join(', '),'warn']
 if(!st.unlocked)return ['TRAIN IN STATION · RESTRAINTS LOCKED','on']
 return s.dispatchReady?['READY FOR DISPATCH','on']:['WAITING · '+(s.inhibits[0]||''),'on']
}
// Everything the screen shows, coarse enough to redraw only on a change.
export function hmiStamp(s,page,ui){
 const S=s.sensed
 return JSON.stringify([page,S,ui.alarmOffset,ui.eventOffset,Math.floor(s.time*2),s.desk,s.run,s.stopping,s.locked,s.latched,s.estopText,s.liftRun,s.alarms,s.activeFaults.map(f=>f.text),s.history[0]?.at,s.history.length,s.floorCmd,s.transfer,s.crest,s.crestJog,s.sel,s.screenBack>s.time,s.plcAt,s.gates.map(g=>g>.98?1:g<.02?0:.5),!!s.sequence],(k,v)=>typeof v==='number'&&!Number.isInteger(v)?Math.round(v*20)/20:v)
}
const mmss=t=>{t=Math.max(0,Math.floor(t));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
const clock=(s,at=s.time)=>{const h=(s.startHour??12)+at/3600,q=Math.floor(((h%24)+24)%24*3600);return [q/3600|0,(q/60|0)%60,q%60].map(n=>String(n).padStart(2,'0')).join(':')}

const crestHold=S=>({held:'TRAIN HELD ON CHAIN',release:'CHAIN RELEASE',clear:'CLEAR'})[S.hold]
export function drawHMI(g,w,h,s,page=0,ui={}){
 g.save();g.scale(w/SW,h/SH)
 g.fillStyle='#050607';g.fillRect(0,0,SW,SH)
 if(s.desk.power){if(s.time<s.screenBack)boot(g,s);else paint(g,s,page,ui)}
 g.restore()
}
// The panel PC coming back up after a restart.
function boot(g,s){
 const left=s.screenBack-s.time
 g.textAlign='left';g.textBaseline='middle'
 if(left>16){g.fillStyle='#c9ced2';g.font='22px Consolas, monospace';['Panel PC BIOS','Memory test OK','Fixed disk 0 ... OK','Starting operating system'].slice(0,1+Math.floor((24-left)/2)).forEach((t,i)=>g.fillText(t,40,60+i*34));return}
 g.fillStyle='#0c3a68';g.fillRect(0,0,SW,SH);g.fillStyle='#fff';g.font='bold 34px Arial';g.textAlign='center';g.fillText(left>6?'Starting the visualization':'Connecting to the controller',SW/2,330)
 g.font='20px Arial';g.fillText(s.coldBoot===s.screenBack?'The safety circuit has to be reset before the ride can start':'The ride and the desk buttons are not affected',SW/2,380);g.strokeStyle='#fff';g.strokeRect(440,420,400,20);g.fillRect(442,422,396*Math.min(1,1-left/16),16)
}
function paint(g,s,page,ui){
 const S=s.sensed,d=s.desk,blink=Math.floor(s.time*2)%2===0
 g.textBaseline='middle';g.lineJoin='round'
 const txt=(t,x,y,size=16,color=col.ink,align='left',weight='bold',max)=>{g.font=weight+' '+size+'px Arial';g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y+1,max)}
 const bevel=(x,y,w,h,fill,inset=false)=>{
  g.fillStyle=fill;g.fillRect(x,y,w,h)
  g.lineWidth=2;g.strokeStyle=inset?'#7d868d':'#f3f5f6';g.beginPath();g.moveTo(x+1,y+h-1);g.lineTo(x+1,y+1);g.lineTo(x+w-1,y+1);g.stroke()
  g.strokeStyle=inset?'#f3f5f6':'#737c83';g.beginPath();g.moveTo(x+w-1,y+1);g.lineTo(x+w-1,y+h-1);g.lineTo(x+1,y+h-1);g.stroke()
 }
 const ink=c=>c==='warn'||c==='white'?col.ink:'#fff'
 const field=(x,y,w,h,title)=>{bevel(x,y,w,h,col.field);if(title){g.fillStyle='#6b757d';g.fillRect(x+2,y+2,w-4,24);txt(title,x+10,y+14,14,'#fff')}}
 const tag=(x,y,w,h,text,state='off',size=14)=>{bevel(x,y,w,h,col[state]||state,true);txt(text,x+w/2,y+h/2,size,ink(state),'center','bold',w-8)}
 const led=(x,y,state,r=7)=>{g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=col[state]||state;g.fill();g.lineWidth=1.5;g.strokeStyle='#30383e';g.stroke();g.beginPath();g.arc(x-r*.3,y-r*.35,r*.28,0,7);g.fillStyle='#ffffff90';g.fill()}
 const line=(pts,color,width,dash)=>{g.save();if(dash)g.setLineDash(dash);g.lineCap='round';g.strokeStyle=color;g.lineWidth=width;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore()}
 const row=(x,y,w,label,value,state,split=.5)=>{txt(label,x,y,14,col.ink,'left','bold',w*split-6);tag(x+w*split,y-11,w*(1-split),22,value,state,13)}

 g.fillStyle=col.ground;g.fillRect(0,0,SW,SH)
 // Header: ride and page, message line, clock and mode.
 g.fillStyle=col.navy;g.fillRect(0,0,SW,headH)
 txt('IRON MENACE',14,20,20,'#fff');txt(pages[page],14,43,14,'#a9c4de')
 const un=s.alarms[0],act=s.activeFaults[0]?.text
 const [text,tone]=un?[un+(s.alarms.length>1?'   (+'+(s.alarms.length-1)+')':''),blink?'bad':'white']:act?[act,'bad']:stateText(s)
 bevel(190,10,790,38,col[tone],true)
 if(un)txt(clock(s,s.history.find(e=>e.message===un)?.at),202,29,15,ink(tone));txt(text,un?290:202,29,18,ink(tone),'left','bold',un?680:765)
 txt(clock(s),1266,20,20,'#fff','right');txt('ALARMS '+(s.alarms.length+s.activeFaults.filter(f=>!s.alarms.includes(f.text)).length),1266,43,13,s.alarms.length?'#ffb3ab':'#a9c4de','right')
 tag(992,10,150,38,d.mode.toUpperCase()+(d.bypass?' · BYPASS':''),d.bypass?'warn':d.mode==='auto'?'on':'warn',d.bypass?13:18)
 // Softkeys.
 g.fillStyle='#8f979d';g.fillRect(0,footY-4,SW,SH-footY+4)
 const pw=SW/pages.length
 pages.forEach((p,i)=>{
  const alarm=i===5&&s.alarms.length&&blink
  bevel(i*pw+4,footY+2,pw-8,SH-footY-8,alarm?col.bad:i===page?col.blue:'#cfd4d7',i===page)
  txt(p,(i+.5)*pw,footY+30,17,i===page||alarm?'#fff':col.ink,'center');txt(String(i+1),i*pw+14,footY+13,11,i===page||alarm?'#fff':col.dim)
 })
 // A train symbol: three cars and its number, from its last switch.
 const symbol=(px,ang,id,len=16,v=1)=>{
  g.save();g.translate(...px);g.rotate(ang)
  for(let k=0;k<CARS;k++){g.fillStyle='#e8712a';g.strokeStyle='#3c1604';g.lineWidth=1.5;g.fillRect((1-k)*len-len*.44,-13*v-5,len*.88,13*v);g.strokeRect((1-k)*len-len*.44,-13*v-5,len*.88,13*v)}
  g.restore()
  txt(String(id+1),px[0]-Math.sin(-ang)*12,px[1]-Math.cos(ang)*12,13,'#fff','center')
 }
 const where=t=>s.plcAt[t.id]

 if(page===0){
  const X=x=>24+(x-startX)*8.05,Y=y=>606-y*9.35
  const pt=q=>{const p=at(q);return [X(p.x),Y(p.y)]}
  // The rest of the course, not to scale, closes the circuit under the elevation.
  const end=pt(dropFoot),begin=pt(0),occ=S.blocks.course
  const loop=[end,[end[0]+16,end[1]+26],[end[0]-6,636],[12,636],[8,626],[begin[0],begin[1]]]
  line(loop,'#30383e',9);line(loop,occ?col.warn:'#e6e9eb',5)
  line([[X(startX),Y(0)+4],[X(88),Y(0)+4]],'#7d878e',2,[2,5])
  for(const b of blocks){
   if(b.id==='course')continue
   const pts=[];for(let q=b.from;q<b.to;q+=1.2)pts.push(pt(q));pts.push(pt(b.to))
   line(pts,'#30383e',12);line(pts,S.blocks[b.id]?col.warn:'#e6e9eb',7)
  }
  const tail=[];for(let q=lipS+8;q<dropFoot+1.2;q+=1.2)tail.push(pt(Math.min(q,dropFoot)));line(tail,'#30383e',12);line(tail,occ?col.warn:'#e6e9eb',7)
  for(const b of blocks.slice(0,5)){const [x,y]=pt(b.from),a=at(b.from).a;if(b.from)line([[x-Math.sin(a)*11,y-Math.cos(a)*11],[x+Math.sin(a)*11,y+Math.cos(a)*11]],'#14191d',2)}
  sensors.forEach((p,i)=>{const [x,y]=pt(p.s),a=at(p.s).a;g.fillStyle=S.made[i]?'#19d24a':'#4a545b';g.fillRect(x+Math.sin(a)*13-2.5,y+Math.cos(a)*13-2.5,5,5)})
  for(const t of s.trains){
   const q=where(t)
   if(t.phase==='storage')continue
   if(q==null){symbol([640,641],0,t.id);continue}
   symbol(pt(q),-at(q).a,t.id,20)
  }
  const label=(x,y,id,name)=>tag(x,y,118,20,name,S.blocks[id]?'warn':'off',12)
  label(178,534,'br1','BRAKE RUN');label(432,534,'br2','TRANSFER');label(556,534,'station','STATION');label(945,318,'lift','LIFT');label(1090,96,'hold','CREST HOLD');label(560,612,'course','COURSE')
  // Status left, conditions beside it, blocks under the lift.
  field(14,72,300,404,'RIDE')
  const y0=116,dy=27.4,st=S.locks,stale=st?st.filter((v,k)=>v&&!S.cycled[k]).length:0
  const list=[
   ['RIDE',s.run?s.stopping?'STOPPING':'RUNNING':'STOPPED',s.run&&!s.stopping?'on':s.run?'warn':'bad'],
   ['LIFT CHAIN',S.chain?(S.chainIdle?'IDLE ':'')+S.chainV.toFixed(1)+' m/s':'STOPPED',S.chain?'on':'off'],
   ['CREST HOLD',crestHold(S),S.hold==='clear'?'on':'warn'],
   ['PLATFORM',S.floorUp?'EXTENDED':S.floorDown?'RETRACTED':'MOVING',S.floorUp||S.floorDown?'on':'warn'],
   ['FRONT GATE',S.frontGate.toUpperCase(),S.frontGate==='moving'?'warn':'on'],
   ['AIR GATES',S.airGates.toUpperCase(),S.airGates==='closed'?'on':'warn'],
   ['RESTRAINTS',st?st.every(Boolean)?stale?stale+' NOT CYCLED':'LOCKED':st.filter(x=>!x).length+' OPEN':'NO TRAIN',st?st.every(Boolean)&&!stale?'on':'warn':'off'],
   ['TRANSFER TRACK',S.tableLocked?S.table.toUpperCase()+' · LOCKED':'UNLOCKED',s.tableHome?'on':'warn'],
   ['BRAKE AIR',Math.round(S.air)+' psi',S.air<100?'bad':'on'],
   ['WIND',Math.round(S.wind)+' mph',S.wind>35?'bad':S.wind>25?'warn':'on'],
   ['TRAINS IN SERVICE',String(S.trains),'white'],
   ['TIME IN STATION',(S.parked!=null?mmss(S.parked):'--:--')+(s.lastInterval?'  (cycle '+mmss(s.lastInterval)+')':''),'white'],
   ['CYCLES TODAY',String(s.cycles),'white']]
  list.forEach(([l,v,c],i)=>row(24,y0+i*dy,280,l,v,c,.47))
  const cond=conditions(s),all=cond.every(c=>c[1])
  field(326,72,262,404,d.mode==='auto'?'DISPATCH CONDITIONS':'ADVANCE CONDITIONS')
  cond.forEach(([l,ok],i)=>{const y=113+i*23.6;led(344,y,ok?'on':'bad',7);txt(l,360,y,14,ok?col.ink:col.bad,'left','bold',220)})
  tag(336,440,242,28,all?'READY':'NOT READY',all?'on':'off',15)
  field(884,400,294,208,'BLOCKS')
  blocks.forEach((b,i)=>{
   const y=440+i*27.5,on=S.blocks[b.id],t=on&&s.trainIn(b.id)
   txt({br1:'BRAKE RUN',br2:'TRANSFER TRACK',station:'STATION',lift:'LIFT',hold:'CREST HOLD',course:'COURSE'}[b.id],892,y,13)
   tag(1020,y-11,94,22,on?t?'TRAIN '+(t.id+1):'OCCUPIED':'CLEAR',on?'warn':'off',13);txt(on&&s.blockAt[b.id]!=null?mmss(s.time-s.blockAt[b.id]):'--:--',1170,y,14,col.ink,'right')
  })
 }else if(page===1){
  // Station plan, front of the train to the right, load side at the top.
  field(14,72,800,576,'STATION · TRAIN CHECK')
  const st=s.stationTrain,cx=400,X=x=>cx+x*92,z0=352,Z=z=>z0+z*62
  bevel(26,110,776,Z(-1.1)-110,'#c3c8cb',true);bevel(26,Z(1.1),776,636-Z(1.1),'#c3c8cb',true)
  for(const z of [-.55,.55])line([[26,Z(z)],[802,Z(z)]],'#8c5a3a',5)
  // The floor in front of the front row and the front gate.
  const fx=X(3.72)
  bevel(X(3.42),Z(-1.02),72,Z(1.02)-Z(-1.02),S.floorUp?col.on:S.floorDown?'#9aa2a8':col.warn,!S.floorUp)
  txt('PLATFORM',X(3.42)+36,z0-9,12,S.floorUp?'#fff':col.ink,'center');txt(S.floorUp?'EXTENDED':S.floorDown?'RETRACTED':'MOVING',X(3.42)+36,z0+9,11,S.floorUp?'#fff':col.ink,'center','bold',68)
  const gc=S.frontGate==='closed'?col.on:S.frontGate==='open'?col.off:col.warn
  for(const side of [-1,1]){const o=S.frontGate==='closed';line(o?[[X(4.28),Z(0)],[X(4.28),Z(side*1.5)]]:[[X(4.28),Z(side*1.5)],[X(4.28)-side*0-46,Z(side*1.5)]],gc,8)}
  txt('FRONT GATE',798,Z(1.86),12,col.ink,'right')
  for(let r=0;r<CARS;r++){
   const x=rowX(r),marked=s.sel?.row===r&&s.sel.seat==null
   if(st)bevel(x-40,Z(-2.55),80,Z(2.55)-Z(-2.55),'#7d3a16')
   bevel(x-40,162,80,30,marked?col.blue:'#cfd4d7',marked);txt('ROW '+(r+1),x,177,14,marked?'#fff':col.ink,'center')
   for(let i=0;i<SEATS;i++){
    const k=r*SEATS+i,v=S.locks?.[k],y=tileY(i)
    tag(x-32,y-19,64,38,S.locks?(i+1)+'':'',S.locks?v&&S.cycled[k]?'on':S.open[k]||!blink?'warn':'bad':'off',18)
    // Not seen open since the train came in: a bar along the seat's foot.
    if(S.cycled&&!S.cycled[k]){g.fillStyle=col.ink;g.fillRect(x-26,y+11,52,5)}
    if(s.sel?.row===r&&(s.sel.seat==null||s.sel.seat===i)){g.strokeStyle=col.blue;g.lineWidth=5;g.strokeRect(x-32,y-19,64,38)}
   }
   // Air gates on the load side.
   const open=s.gates[r];tag(x-34,122,68,24,open>.98?'OPEN':open<.02?'CLOSED':'MOVING',open<.02?'on':'warn',12)
  }
  txt('AIR GATES',40,134,13,col.dim,'left');txt('LOAD SIDE',40,Z(-2.0),13,col.dim);txt('EXIT SIDE',40,Z(2.0),13,col.dim)
  if(!st)tag(cx-190,z0-22,300,44,'NO TRAIN IN STATION','off',18)
  // Corner panels.
  for(const [k,x,y] of [['backLoad',36,160],['frontLoad',676,160],['backUnload',36,560],['frontUnload',676,560]]){
   const p=station.panels[k],need=S.enablesNeeded.includes(k),e=S.enables[k]
   txt(p.name,x+62,y+4,12,col.ink,'center')
   tag(x,y+14,124,20,e?'ENABLE HELD':need?'ENABLE':'NOT IN USE',e?'on':'off',12);tag(x,y+36,124,20,S.estops[k]?'E-STOP IN':s.panels[k].stop?'STATION STOP':'STOPS OK',S.estops[k]||s.panels[k].stop?'bad':'on',12)
  }
  // Opening what was locked: mark a row or a seat, hold HMI ENABLE, touch.
  {
   const why=s.releaseBlock,live=d.hmiEnable,can={release:!why&&s.selectedSeats.some(k=>!S.open[k]),lock:!!s.sel&&s.reopened&&s.selectedSeats.some(k=>S.open[k])}
   bevel(172,560,496,82,col.field);txt('MARKED',182,578,12,col.dim);tag(182,592,212,28,s.selName,s.sel?'white':'off',16)
   txt(why&&!can.lock?why:live?'TOUCH RELEASE OR LOCK':'HOLD HMI ENABLE, THEN TOUCH',182,632,11,why?col.dim:live?col.ink:blink?col.bad:col.ink,'left','bold',212)
   for(const b of releaseKeys){const lit=live&&can[b.action];bevel(b.x,b.y,b.w,b.h,lit?b.action==='release'?col.warn:col.on:'#c3c8cb',!lit);txt(b.text,b.x+b.w/2,b.y+b.h/2,18,lit?b.action==='release'?col.ink:'#fff':can[b.action]?col.ink:'#7c868d','center')}
  }
  field(828,72,438,576,'RESTRAINTS AND DISPATCH')
  const locks=S.locks,open=locks?locks.map((v,i)=>v?null:'R'+(Math.floor(i/SEATS)+1)+' S'+(i%SEATS+1)).filter(Boolean):[]
  const fresh=S.cycled?S.cycled.filter(Boolean).length:0,over=locks?locks.map((v,i)=>v&&!S.cycled[i]?'R'+(Math.floor(i/SEATS)+1)+' S'+(i%SEATS+1):null).filter(Boolean):[]
  row(842,120,410,'TRAIN',st?'TRAIN '+(st.id+1):'NONE',st?'warn':'off')
  row(842,147,410,'LOCK COMMAND',s.reopened?'PART RELEASED':s.locked?'LOCK':'RELEASE',s.locked&&!s.reopened?'on':'warn')
  row(842,174,410,'CYCLED SINCE ARRIVAL',locks?!st.unlocked?'NOT RELEASED YET':fresh+' OF '+locks.length:'--',locks&&st.unlocked?fresh===locks.length?'on':'warn':'off')
  row(842,201,410,'LOCKED SENSED',locks?locks.filter(Boolean).length+' OF '+locks.length:'--',locks?open.length?'warn':'on':'off')
  row(842,228,410,'TWO-HAND CONTROL',d.dispatchL&&d.dispatchR?'BOTH':d.dispatchL?'LEFT':d.dispatchR?'RIGHT':'RELEASED',d.dispatchL||d.dispatchR?'on':'off')
  row(842,255,410,'SEQUENCE',s.sequence?s.floor>.9?'FLOOR FOLDING':s.floor>slideGone?'FLOOR RETRACTING':'GATE OPENING':'NOT ACTIVE',s.sequence?'on':'off')
  // Once locked, what was never opened is what keeps the train here.
  const stale=!open.length&&over.length&&st.unlocked;if(stale)open.push(...over)
  txt(stale?'NOT CYCLED':'NOT LOCKED',842,284,14,col.dim)
  if(!open.length)txt(locks?'NONE':'NO TRAIN IN STATION',842,308,15)
  open.slice(0,21).forEach((t,i)=>tag(842+i%6*69,297+Math.floor(i/6)*28,64,24,t,s.locked?'bad':'warn',13))
  txt('DISPATCH INHIBITED BY',842,424,14,col.dim)
  const inh=s.inhibits
  if(!inh.length)tag(842,440,410,30,'READY FOR DISPATCH','on',16)
  inh.slice(0,6).forEach((t,i)=>{led(850,452+i*31,'bad',6);txt(t,866,452+i*31,15,col.ink,'left','bold',385)})
 }else if(page===2){
  // Brake run in plan. Width across the track is drawn four times too wide.
  field(14,72,1252,330,'BRAKE RUN · TRANSFER TRACK · STATION')
  const x0=-51.2,x1=10.6,k=1226/(x1-x0),X=x=>27+(x-x0)*k,cy=222
  for(const [a,b,id,name] of [[x0,joints[0],'br1','BRAKE RUN'],[...joints,'br2','TRANSFER TRACK'],[joints[1],at(zones.station[1]).x,'station','STATION'],[at(zones.station[1]).x,x1,'lift','LIFT']]){
   g.fillStyle=S.blocks[id]?'#f1dd96':'#c4cacd';g.fillRect(X(a)+1,106,X(b)-X(a)-2,212);txt(name,(X(a)+X(b))/2,119,12,col.dim,'center','bold',X(b)-X(a)-4)
  }
  for(const z of [-1,1])line([[X(x0),cy+z*34],[X(x1),cy+z*34]],'#a34a1c',7)
  for(const j of joints)line([[X(j),138],[X(j),306]],col.ink,2,[6,4])
  magnets.forEach((m,i)=>{const v=S.fins[i],x=X(m.x0),w=X(m.x1)-x-3;for(const z of [-1,1])bevel(x,cy+z*17-6,w,12,v==='up'?'#ffffff':v==='down'?'#7e878d':col.warn,v==='down');txt(m.id,x+w/2,cy-52,12,col.ink,'center')})
  clamps.forEach((c,i)=>{const v=S.grips[i];for(const z of [-1,1])bevel(X(c.x)-13,cy+z*(v==='closed'?8:14)-5,26,10,v==='closed'?col.bad:v==='open'?col.on:col.warn);txt(c.id,X(c.x),cy-52,12,col.ink,'center')})
  tyreSets.forEach((q,i)=>{if(q.crest)return;const v=S.tyres[i],on=Math.abs(v)>.03;for(const z of [-1,1]){g.beginPath();g.arc(X(q.x),cy+z*16,9,0,7);g.fillStyle=on?col.on:'#4c555b';g.fill();g.strokeStyle='#14191d';g.lineWidth=2;g.stroke()};txt(q.id,X(q.x),cy-52,12,col.ink,'center');if(on)txt(v>0?'►':'◄',X(q.x),cy,13,col.ink,'center')})
  // Switch labels spread along two lines with leaders.
  const near=sensors.map((p,i)=>({p,i,x:X(p.x)})).filter(q=>q.p.x<9.6)
  let last=-99;for(const q of near){q.lx=Math.max(q.x,last+27);last=q.lx}
  const push=near.at(-1).lx-1244;if(push>0)for(let i=near.length-1,m=1244;i>=0;i--){near[i].lx=Math.min(near[i].lx,m);m=near[i].lx-27}
  for(const {p,i,x,lx} of near){line([[x,cy+38+4],[x,cy+66],[lx,cy+84]],'#7d868d',1);g.fillStyle=S.made[i]?'#12c441':'#4a545b';g.fillRect(x-4,cy+p.z*56-4,8,8);g.strokeStyle='#14191d';g.lineWidth=1;g.strokeRect(x-4,cy+p.z*56-4,8,8);bevel(lx-13,cy+84,26,17,S.made[i]?'#19d24a':'#e2e5e7',true);txt(p.id.slice(2),lx,cy+93,11,col.ink,'center')}
  txt('PX',22,cy+111,12,col.dim)
  for(const t of s.trains){const q=where(t);if(q==null||t.phase==='storage'||q>zones.station[1])continue;const x=X(at(q).x);if(S.table==='ride'||t.phase!=='br2Hold')for(let n=0;n<CARS;n++){g.fillStyle='#e8712a55';g.strokeStyle='#8a3205';g.lineWidth=2;g.fillRect(x+(1-n)*CAR*k-24,cy-46,48,92);g.strokeRect(x+(1-n)*CAR*k-24,cy-46,48,92)};txt('TRAIN '+(t.id+1),x,cy+58,13,'#6f2a05','center')}
  txt('LAST SWITCH MADE POSITIONS THE TRAIN',1250,389,11,col.dim,'right','normal')
  field(14,412,300,236,'MAGNETIC BRAKES')
  magnets.forEach((m,i)=>row(24+(i%2)*146,454+Math.floor(i/2)*32,134,m.id,{up:'RAISED',down:'RETRACT',moving:'MOVING'}[S.fins[i]],S.fins[i]==='up'?'on':'warn',.32))
  txt('ENTRY SPEED',24,590,14);tag(170,578,132,24,s.entrySpeed?(s.entrySpeed*2.237).toFixed(1)+' mph':'--',s.entrySpeed?'white':'off',14)
  txt('PX1 TO PX2, LAST TRAIN',24,622,12,col.dim,'left','normal')
  field(326,412,270,236,'CLAMP BRAKES')
  clamps.forEach((c,i)=>row(338,454+i*32,246,c.id+(c.table?' (transfer)':''),S.grips[i].toUpperCase(),S.grips[i]==='closed'?'on':'warn',.52))
  row(338,560,246,'BRAKE AIR',Math.round(S.air)+' psi',S.air<100?'bad':'on',.52)
  txt('SPRING CLOSED, AIR OPEN',338,622,12,col.dim,'left','normal')
  field(608,412,330,236,'DRIVE TIRES')
  tyreSets.slice(0,6).forEach((q,i)=>{const v=S.tyres[i],on=Math.abs(v)>.03;row(620+(i%2)*160,454+Math.floor(i/2)*32,148,q.id,on?(v>0?'FWD ':'REV ')+Math.abs(v).toFixed(1):'STOP',on?'on':'off',.32)})
  txt('m/s AT THE TIRE',620,622,12,col.dim,'left','normal')
  field(950,412,316,236,'NEXT TRAIN')
  const on=s.trains.find(t=>['br1','br1Hold','br2','br2Hold','advance'].includes(t.phase))
  row(962,454,292,'TRAIN',on?'TRAIN '+(on.id+1):'NONE',on?'warn':'off',.42)
  row(962,486,292,'STATE',on?{br1:'BRAKING',br1Hold:'HELD ON CLAMPS',br2:'TO TRANSFER',br2Hold:'WAITING',advance:'TO STATION'}[on.phase]:'--',on?'on':'off',.42)
  row(962,518,292,'STATION',S.blocks.station?'OCCUPIED':'CLEAR',S.blocks.station?'warn':'on',.42)
  row(962,550,292,'PLATFORM',S.floorDown?'RETRACTED':'NOT CLEAR',S.floorDown?'on':'warn',.42)
  row(962,582,292,'TRANSFER TRK',s.tableHome?'LOCKED':'NOT LOCKED',s.tableHome?'on':'bad',.42)
  // The opening test: every fin and clamp once (a reconstruction).
  {
   const b=hmiButtons.find(b=>b.action==='brakeTest'),why=s.brakeTestBlock,now=s.brakeTestText([...magnets,...clamps].map(m=>m.id)),lit=!why&&!now&&d.hmiEnable
   bevel(b.x,b.y,b.w,b.h,now?col.warn:lit?col.blue:'#c3c8cb',!lit&&!now);txt(now?'TESTING '+now:'BRAKE TEST',b.x+b.w/2,b.y+13,16,lit?'#fff':now?col.ink:'#7c868d','center');txt(now?'EVERY FIN AND CLAMP ONCE':why||(d.hmiEnable?'TOUCH TO START':'HOLD HMI ENABLE'),b.x+b.w/2,b.y+30,12,lit?'#fff':now?col.ink:'#7c868d','center','normal',b.w-10)
  }
 }else if(page===3){
  field(14,72,700,576,'LIFT · CREST HOLD')
  const X=x=>66+(x-2)*8.1,Y=y=>622-y*9.6,pt=q=>{const p=at(q);return [X(p.x),Y(p.y)]}
  line([[26,Y(0)],[700,Y(0)]],'#7d878e',2,[2,5])
  for(const b of blocks.slice(2,5)){
   const pts=[];for(let q=Math.max(b.from,marks.station-1);q<b.to;q+=.8)pts.push(pt(q));pts.push(pt(b.to))
   line(pts,'#30383e',14);line(pts,S.blocks[b.id]?col.warn:'#e6e9eb',8)
  }
  const down=[];for(let q=lipS+8;q<dropFoot-9;q+=1)down.push(pt(q));line(down,'#30383e',14);line(down,S.blocks.course?col.warn:'#e6e9eb',8)
  if(S.chain){const n=S.hold==='held'?0:Math.floor(s.time*(S.chainIdle?.5:2))%4;for(let q=zones.chain[0]+n*1.4;q<zones.chain[1];q+=5.6){const [x,y]=pt(q),a=at(q).a;g.save();g.translate(x,y);g.rotate(-a);g.fillStyle='#127a2b';g.beginPath();g.moveTo(5,0);g.lineTo(-4,-4);g.lineTo(-4,4);g.fill();g.restore()}}
  const lipX=pt(lipS)[0]
  sensors.forEach((p,i)=>{if(p.x<6)return;const [x,y]=pt(p.s),a=at(p.s).a,sx=x+Math.sin(a)*15,sy=y+Math.cos(a)*15;g.fillStyle=S.made[i]?'#12c441':'#4a545b';g.fillRect(sx-4,sy-4,8,8);if(i===21)txt('PX22 · 23',sx-2,sy+17,12,col.dim,'center');else if(i>22&&i<25)txt(p.id,sx+9,sy+7,12,col.dim)})
  txt('PX26 – PX35',lipX-100,Y(47)+22,12,col.dim)
  for(const t of s.trains){const q=where(t);if(q==null||t.phase==='storage'||q<marks.station-.5)continue;symbol(pt(q),-at(q).a,t.id,21,1.2)}
  txt('162 ft',lipX-60,Y(49.3)-34,13,col.dim,'center')
  field(728,72,538,258,'LIFT DRIVES')
  const hold=s.holding
  row(742,122,510,'LIFT DRIVE',s.crest.isolated?'ISOLATED':S.chain?S.hold==='held'?'STOPPED · HOLDING TRAIN':S.hold==='release'?'FAST · RELEASING TRAIN':S.chainIdle?'IDLE SPEED · LIFT CLEAR':S.chainV>speeds.chain*.97?'FULL SPEED':S.chainV<S.chainTo?'SPEEDING UP':'SLOWING DOWN':s.crestJog?'JOG '+(s.crestJog>0?'FORWARD':'REVERSE'):'STOPPED',s.crest.isolated?'bad':S.chain?'on':s.crestJog?'warn':'off')
  row(742,152,510,'CHAIN SPEED',S.chainV.toFixed(2)+' m/s'+(S.chain?'  SET '+S.chainTo.toFixed(2):''),'white')
  row(742,182,510,'CREST DRIVE DT7 · DT8',S.tyres.slice(6).map(v=>v.toFixed(1)).join('  ·  ')+' m/s',S.tyres.slice(6).some(v=>v>.03)?'on':'off')
  row(742,212,510,'CREST HOLD',crestHold(S),S.hold==='clear'?'on':'warn')
  row(742,242,510,'HOLD TIME',hold?(s.time-hold.heldAt).toFixed(0)+' s':'--',hold?'warn':'off')
  row(742,272,510,'WIND AT CREST',Math.round(S.wind)+' mph',S.wind>35?'bad':S.wind>25?'warn':'on')
  row(742,302,510,'LAST LIFT TIME',s.liftTime?s.liftTime.toFixed(0)+' s':'--','white')
  // The panel at the top of the lift is dead until it is enabled here.
  const lp=s.crest,why=s.liftPanelBlock,live=!why&&d.hmiEnable
  field(372,440,212,192,'LIFT PANEL')
  tag(384,474,188,26,lp.estop?'E-STOP PRESSED':lp.enabled?'ENABLED':why||'DISABLED',lp.estop?'bad':lp.enabled?'on':'off',13)
  for(const b of hmiButtons){if(b.page!==3)continue;const lit=live&&(b.action==='liftOn'?!lp.enabled:lp.enabled);bevel(b.x,b.y,b.w,b.h,lit?col.blue:'#c3c8cb',!lit);txt(b.label.split(' ')[0],b.x+b.w/2,b.y+17,16,lit?'#fff':'#7c868d','center');txt(live||why?'LIFT PANEL':'HOLD HMI ENABLE',b.x+b.w/2,b.y+37,13,lit?'#fff':'#7c868d','center')}
  field(728,340,250,308,'DROP CONDITIONS')
  const cond=[['TRAIN HELD',!!hold],['RIDE STARTED',s.run&&!s.stopping],['COURSE CLEAR',!S.blocks.course],['BRAKE RUN CLEAR',!S.blocks.br1],['LIFT STARTED',S.chain&&!s.fault('hold')],[d.mode==='auto'?'AUTO RELEASE':'DROP START',d.mode==='auto'?!!hold&&s.time-hold.heldAt>=3||S.hold==='release':S.hold==='release']]
  cond.forEach(([l,ok],i)=>{led(748,386+i*34,ok?'on':'off');txt(l,766,386+i*34,15)})
  field(988,340,278,308,'SWITCHES')
  sensors.forEach((p,i)=>{const n=i-21;if(n<0)return;const y=380+n*19.3;led(1003,y,S.made[i]?'on':'off',6);txt(p.id,1016,y,13);txt(p.label,1060,y,12,col.dim,'left','bold',198)})
 }else if(page===4){
  field(14,72,820,576,'TRANSFER TRACK')
  const X=x=>44+(x+20)*29,yr=210,ys=470,q=s.transfer
  const pos=S.table==='ride'?0:S.table==='storage'?1:.5,ty=yr+(ys-yr)*pos
  const rails=(a,b,y,c)=>{for(const z of [-13,13])line([[X(a),y+z],[X(b),y+z]],c,6)}
  g.fillStyle='#c4cacd';g.fillRect(X(joints[0])-6,yr-34,X(joints[1])-X(joints[0])+12,ys-yr+68)
  rails(-17.9,joints[0]-.25,yr,'#a34a1c');rails(joints[1]+.25,8.4,yr,'#a34a1c');rails(joints[1]+.25,8.4,ys,'#a34a1c')
  bevel(X(joints[0]),ty-26,X(joints[1])-X(joints[0]),52,S.tableLocked?'#aeb6bb':col.warn);rails(joints[0]+.1,joints[1]-.1,ty,'#c65a22')
  txt('BRAKE RUN',X(-16.4),yr-34,13,col.dim);txt('STATION',X(1),yr-34,13,col.dim);txt('STORAGE · MAINTENANCE BAY',X(-.9),ys+40,13,col.dim)
  for(const j of joints)for(const y of [yr,ys]){const here=Math.abs(y-ty)<2&&S.tableLocked;g.beginPath();g.arc(X(j),y,9,0,7);g.fillStyle=here?col.on:col.off;g.fill();g.strokeStyle='#14191d';g.lineWidth=2;g.stroke()}
  const home=at(marks.br2).x,box=(x,y,id)=>{for(let k=0;k<CARS;k++){g.fillStyle='#e8712a';g.strokeStyle='#5c2203';g.lineWidth=2;g.fillRect(X(x+(1-k)*CAR)-31,y-20,62,40);g.strokeRect(X(x+(1-k)*CAR)-31,y-20,62,40)};txt('TRAIN '+(id+1),X(x),y,14,'#fff','center')}
  for(const t of s.trains){
   if(t.phase==='storage')box(home+storeTravel,ys,t.id)
   else if(t.phase==='shunt')box(home+storeTravel/2,ys,t.id)
   else if(t.phase==='br2Hold')box(home,ty,t.id)
   else if(where(t)!=null&&where(t)<zones.station[1]&&where(t)>marks.br1-3)box(at(where(t)).x,yr,t.id)
  }
  sensors.forEach((p,i)=>{if(!p.table)return;g.fillStyle=S.made[i]?'#19d24a':'#4a545b';g.fillRect(X(p.x)-3.5,ty+32,7,7)})
  if(pos===.5)txt(q.select==='storage'?'▼':'▲',X(joints[0]+.9),(yr+ys)/2,34,col.ink,'center')
  txt('LOCK PINS',X(-19.5),(yr+ys)/2+34,13,col.dim);tag(X(-19.5),(yr+ys)/2+46,130,26,S.tableLocked?'IN':'OUT',S.tableLocked?'on':'warn')
  txt('POSITION',X(-19.5),(yr+ys)/2-34,13,col.dim);tag(X(-19.5),(yr+ys)/2-22,130,26,{ride:'AT RIDE',storage:'AT STORAGE',between:'BETWEEN'}[S.table],S.table==='between'?'warn':'on')
  field(846,72,420,268,'LOCAL PANEL')
  row(858,120,396,'OPERATION MODE',d.mode.toUpperCase(),d.mode==='transfer'?'on':'off')
  row(858,150,396,'PANEL',q.enabled?'ENABLED':'DISABLED',q.enabled?'on':'off')
  row(858,180,396,'PANEL E-STOP',q.estop?'PRESSED':'OK',q.estop?'bad':'on')
  row(858,210,396,'SELECTOR',q.select.toUpperCase(),'white')
  row(858,240,396,'TRACK MOVE',q.move?'PRESSED':'RELEASED',q.move?'on':'off')
  row(858,270,396,'TRAIN FORWARD',q.forward?'PRESSED':'RELEASED',q.forward?'on':'off')
  row(858,300,396,'TRAIN REVERSE',q.reverse?'PRESSED':'RELEASED',q.reverse?'on':'off')
  field(846,350,420,298,'PERMISSIVES')
  const why=(l,b,y)=>{led(864,y,b?'bad':'on');txt(l,880,y,14);txt(b||'OK',1254,y,13,b?col.bad:col.ink,'right','bold',210)}
  why('TRACK MOVE',s.moveBlock,394);why('TRAIN FORWARD',s.jogBlock(1),424);why('TRAIN REVERSE',s.jogBlock(-1),454);why('LEAVE TRANSFER MODE',s.transferSecure?null:'TRACK NOT HOME',484)
  const can=d.mode==='transfer'&&!s.latched&&!s.estopIn,live=can&&d.hmiEnable
  txt(!can?'SELECT TRANSFER MODE TO ENABLE THE PANEL':live?'TOUCH TO CHANGE CONTROL':'HOLD HMI ENABLE, THEN TOUCH',858,530,14,live||!can?col.dim:blink?col.bad:col.ink,'left','bold',396)
  for(const b of hmiButtons){if(b.page!==4)continue;const on=b.action==='panelEnable'?!q.enabled:q.enabled,lit=live&&on;bevel(b.x,b.y,b.w,b.h,lit?col.blue:'#c3c8cb',!lit);const [a,...r]=b.label.split(' ');txt(a,b.x+b.w/2,b.y+25,17,lit?'#fff':'#7c868d','center');txt(r.join(' '),b.x+b.w/2,b.y+49,15,lit?'#fff':'#7c868d','center')}
 }else{
  // Lists: alarms (state, coming and going) and the event log.
  const alarms=page===5
  field(14,72,1172,576,alarms?'ALARMS':'EVENTS')
  const un=s.alarms.map(t=>({text:t,state:s.activeFaults.some(f=>f.text===t&&!f.needsTech&&!f.cause())?'CLEARED · ACKNOWLEDGE':'NOT ACKNOWLEDGED',at:s.history.find(e=>e.message===t)?.at,tone:'bad'}))
  const live=s.activeFaults.filter(f=>!s.alarms.includes(f.text)).map(f=>({text:f.text,state:'ACTIVE · ACKNOWLEDGED',at:f.at,tone:'warn'}))
  const past=s.history.filter(e=>!alarms||e.alarm).map(e=>({text:e.message,at:e.at,state:alarms?'LOGGED':'',tone:e.alarm&&!alarms?'bad':null}))
  const list=alarms?[...un,...live,...past]:past,n=alarms?17:18,o=Math.min((alarms?ui.alarmOffset:ui.eventOffset)||0,Math.max(0,list.length-1))
  txt('TIME',28,112,13,col.dim);txt('MESSAGE',140,112,13,col.dim);if(alarms)txt('STATE',900,112,13,col.dim)
  for(let i=0;i<n;i++){
   const e=list[o+i],y=126+i*(alarms?30:28.5),hh=alarms?28:27
   const solid=e?.tone&&(alarms?e.tone==='warn'||blink:false)
   g.fillStyle=solid?col[e.tone]:i%2?'#eef0f1':'#fbfbfb';g.fillRect(20,y,1160,hh)
   if(!e)continue
   const c=solid?ink(e.tone):e.tone==='bad'?col.bad:col.ink
   txt(clock(s,e.at),28,y+hh/2,15,c,'left','normal');txt(e.text,140,y+hh/2,15,c,'left','bold',alarms?750:1030);if(alarms)txt(e.state,900,y+hh/2,14,c,'left','bold',270)
  }
  for(const b of arrows){bevel(b.x,b.y,b.w,b.h,'#cfd4d7');txt(b.step<0?'▲':'▼',b.x+b.w/2,b.y+b.h/2,30,col.ink,'center')}
  txt((list.length?o+1:0)+'–'+Math.min(list.length,o+n),1229,372,13,col.ink,'center');txt('OF '+list.length,1229,390,13,col.dim,'center')
 }
}
