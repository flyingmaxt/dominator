// Ka's launch panel as the control system sees it: every button, key and lamp
// of the photographed panel, and what each does. DOM-free; mixed into the
// ride like platform.js. Where they sit and how they look: panel.js.
//
// Read in the photographs: all colors, and most labels in full or in part.
// guess: a label (or its end) that cannot be read there and is filled in from
// what the control beside it, the same maker's desk on El Toro and an
// operator's description say.
import {L,docks,dockAt,marks,blocks,blockOf,speeds,sAt,turnFrom,brakeRun,launch,nose,tail} from './track.js'
const c=(id,kind,label,o={})=>({id,kind,label,...o})
// grid: plate, column, row.
export const controls=[
 c('estop','estop','EMERGENCY STOP',{at:['red',0,0]}),
 c('rideStop','guard','RIDE STOP',{color:'red',at:['red',0,2],guess:true}),
 c('power','key','OFF / ON / E-STOP RESET',{at:['red',0,3],pos:['OFF','ON','E-STOP RESET']}),
 c('operation','key','OPERATION · SINGLE / MANY',{at:['main',0,0],pos:['SINGLE','MANY'],guess:true}),
 c('warmUp','key','MOTOR-DRIVE WARM UP MODE',{at:['main',1,0],pos:['OFF','ON'],guess:true}),
 ...[['brake','BRAKE'],['L2','LEFT STATION 2'],['R2','RIGHT STATION 2'],['transfer','TRANSFER'],['launch','LAUNCH']].map(([b,n],i)=>c('reset:'+b,'guard',n+' BLOCK RESET',{color:'blue',at:['main',3+i,0]})),
 c('rideStart','guard','RIDE START',{color:'green',at:['main',1,1]}),
 ...[['brake','BRAKE'],['L2','LEFT STATION 2'],['R2','RIGHT STATION 2'],['transfer','TRANSFER'],['launch','LAUNCH'],['trolley','LAUNCH TROLLEY']].map(([b,n],i)=>c('fwd:'+b,'guard',n+' JOG FORWARD',{color:'amber',at:['main',3+i,1],guess:b==='trolley'})),
 c('autoStart','guard','AUTO MODE START',{color:'green',at:['main',0,2]}),
 c('lampAuto','dome','AUTOMATIC MODE',{color:'green',at:['main',1,2]}),c('lampMan','dome','MANUAL MODE',{color:'amber',at:['main',2,2]}),c('lampAcc','dome','ACCUMULATORS EMPTY',{color:'white',at:['main',3,2]}),
 ...[['L2','LEFT STATION 2'],['R2','RIGHT STATION 2'],['transfer','TRANSFER'],['launch','LAUNCH'],['trolley','LAUNCH TROLLEY']].map(([b,n],i)=>c('rev:'+b,'guard',n+' JOG REVERSE',{color:'amber',at:['main',4+i,2],guess:b==='trolley'})),
 c('lampRide','dome','RIDE ON',{color:'green',at:['main',0,3]}),
 c('mode','key','BLOCK RESET / MAN / AUTO',{at:['main',1,3],pos:['BLOCK RESET','MAN','AUTO'],guess:true}),
 c('switchMan','guard','MOVE TRACK SWITCH',{color:'amber',at:['main',2,3]}),
 c('left','key','LEFT IN SERVICE',{at:['main',3,3],pos:['OFF','ON']}),
 c('reset:L1','guard','LEFT STATION 1 BLOCK RESET',{color:'blue',at:['main',4,3]}),c('reset:R1','guard','RIGHT STATION 1 BLOCK RESET',{color:'blue',at:['main',5,3]}),
 c('right','key','RIGHT IN SERVICE',{at:['main',6,3],pos:['OFF','ON']}),
 c('manual','flush','MANUAL MODE ENABLE',{at:['main',7,3],guess:true}),
 c('finsDown','guard','LAUNCH TRACK BRAKES',{color:'amber',at:['main',8,3],guess:true}),
 c('launchReset','guard','LAUNCH RESET',{color:'amber',at:['main',3,4],guess:true}),
 c('fwd:L1','guard','LEFT STATION 1 JOG FORWARD',{color:'amber',at:['main',4,4]}),c('fwd:R1','guard','RIGHT STATION 1 JOG FORWARD',{color:'amber',at:['main',5,4]}),
 c('rev:L1','guard','LEFT STATION 1 JOG REVERSE',{color:'amber',at:['main',4,5]}),c('rev:R1','guard','RIGHT STATION 1 JOG REVERSE',{color:'amber',at:['main',5,5]}),
 c('boostKey','key','LAUNCH BOOST',{at:['main',6,5],pos:['OFF','ON'],guess:true}),c('boost','lens','LAUNCH BOOST',{color:'red',at:['main',7,5],guess:true}),c('boostTest','key','BOOST LEVEL 1 / 2',{at:['main',8,5],pos:['1','2'],guess:true}),
 c('spiel','flush','LAUNCH SPIEL',{at:['green',0,0]}),c('lampWarn','dome','WARNING',{color:'amber',at:['green',1,0]}),c('lampTrouble','dome','TROUBLE',{color:'red',at:['green',2,0]}),
 c('switchAuto','guard','MOVE TRACK SWITCH',{color:'amber',at:['green',3,0]}),
 c('dispatchL','guard','LAUNCH',{color:'green',at:['green',0,1]}),c('fleet','key','4 TRAINS 2 STATIONS / 3 TRAINS 1 STATION',{at:['green',1,1],pos:['4 TRAINS','3 TRAINS'],guess:true}),c('dispatchR','guard','LAUNCH',{color:'green',at:['green',3,1]})
]
export const controlOf=Object.fromEntries(controls.map(q=>[q.id,q]))
export const isJog=id=>/^(fwd|rev):/.test(id)
// Held down, not pushed: they count as long as the finger is on them.
export const held=id=>isJog(id)||id==='finsDown'||id==='dispatchL'||id==='dispatchR'

export function installPanel(s){
 s.desk={power:true,estop:false,operation:'many',warmUp:false,mode:'auto',left:true,right:true,fleet:'four',manual:false,finsDown:false,boostKey:false,boostTest:'1',dispatchL:false,dispatchR:false,jog:null,resetting:0,
  keys:{power:true,operation:true,warmUp:false,mode:true,left:true,right:true,boostKey:false,boostTest:true,fleet:true}}
 s.run=true;s.autoRun=true;s.unconfirmed=new Set();s.boost=false;s.twoHand=0;s.touched=null
}
const onOff=v=>v?'ON':'OFF'
export const panelMethods={
 // ---- What the lamps show: 'on', 'flash' or 'off'.
 get lamps(){
  const d=this.desk,q={},on=v=>v?'on':'off'
  if(!this.powered||this.gremlins.panelDark)return q
  for(const b of blocks)if(b.id!=='tower')q['reset:'+b.id]=this.unconfirmed.has(b.id)||b.id==='launch'&&this.trains.some(t=>t.phase==='settle'&&!t.settled)?'flash':on(this.occupied(b.id))
  const man=d.mode==='man'&&this.live
  Object.assign(q,{
   rideStop:this.stopping?'flash':'on',rideStart:!this.run&&!this.startBlock?'flash':on(this.run),
   autoStart:this.run&&!this.autoRun&&!this.autoBlock?'flash':on(this.autoRun),
   lampAuto:on(this.autoRun),lampMan:on(d.mode==='man'),lampAcc:on(!this.accReady),lampRide:on(this.run),
   lampWarn:on(this.alarms.length||this.activeFaults.length||d.warmUp||this.boost||this.fleetBlock||(this.sharedWind??0)>28),lampTrouble:on(this.standing.length||this.latched||this.fleet.some(t=>t.rolledBack)),
   switchAuto:this.switchBusy('front')?'on':this.frontWanted?'flash':'off',switchMan:man&&d.manual?'on':'off',finsDown:d.finsDown?'on':'off',
   launchReset:this.latched||!this.alarms.length?'off':'flash',
   dispatchL:this.toLaunch!=null||d.dispatchL?'on':this.launchReady?'flash':'off',boost:this.boost?'on':d.boostKey&&this.launchTrain?'flash':'off'
  })
  q.dispatchR=this.toLaunch!=null||d.dispatchR?'on':this.launchReady?'flash':'off'
  if(d.jog)q[d.jog]='on'
  return q
 },
 switchBusy(id){const q=this.switches[id];return q.at!==q.to||q.lock<1},
 // The trains of one side are off and the other side's have been sent.
 get frontWanted(){
  if(this.service.length<2||!this.auto||this.switchBusy('front')||!this.switchFree('front'))return false
  const cur=this.switches.front.to,go=side=>this.docks.some(D=>D.side===side&&D.train&&this.goAhead(D))
  return !go(cur)&&go(-cur)
 },
 // ---- Presses. The two LAUNCH buttons, the jogs and LAUNCH TRACK BRAKES
 // count while they are held.
 press(id,on=true){
  const d=this.desk;if(on)this.touched={id,at:this.time}
  if(held(id)){
   if(id==='dispatchL'||id==='dispatchR'){if(d[id]===on)return false;d[id]=on;if(on)this.event('button');return true}
   if(id==='finsDown'){if(on&&(d.mode!=='man'||!this.live))return this.refuse('LAUNCH TRACK BRAKES REFUSED · '+(this.stopBlock||'NOT IN MANUAL MODE'));d.finsDown=on;if(!on)this.finsTo=1;this.event(on?'finsDown':'finsUp');return true}
   if(!on){if(d.jog===id)d.jog=null;return true}
   const why=this.jogBlock(id);this.event('button');if(why)return this.refuse(controlOf[id].label+' REFUSED · '+why)
   d.jog=id;return true
  }
  if(!on)return false
  if(id==='estop'){
   if(d.estop){d.estop=false;this.record('E-STOP PULLED OUT · LAUNCH PANEL');this.event('button');return true}
   d.estop=true;this.halt('E-STOP PRESSED · LAUNCH PANEL',true);return true
  }
  this.event('button')
  if(!this.powered)return this.refuse('CONTROL POWER OFF')
  if(id.startsWith('reset:'))return this.blockReset(id.slice(6))
  switch(id){
   case 'rideStart':return this.rideStart()
   case 'rideStop':return this.rideStop('RIDE STOP PRESSED')
   case 'autoStart':return this.autoStart()
   case 'spiel':return this.spiel()
   case 'switchAuto':{
    if(this.service.length<2)return this.refuse('MOVE TRACK SWITCH REFUSED · ONE STATION IN SERVICE')
    if(!this.auto)return this.refuse('MOVE TRACK SWITCH REFUSED · '+(this.stopBlock||'NOT IN AUTOMATIC MODE'))
    if(this.switchBusy('front'))return false
    if(!this.moveSwitch('front',-this.switches.front.to))return this.refuse('MOVE TRACK SWITCH REFUSED · TRAIN ON FRONT SWITCH')
    this.record('MOVE TRACK SWITCH · FRONT TO '+(this.switches.front.to>0?'RIGHT':'LEFT')+' STATION');return true
   }
   case 'switchMan':{
    if(d.mode!=='man'||!d.manual||!this.live)return this.refuse('MOVE TRACK SWITCH REFUSED · '+(this.stopBlock||(d.mode!=='man'?'NOT IN MANUAL MODE':'MANUAL MODE NOT ENABLED')))
    const a=this.moveSwitch('front',-this.switches.front.to),b=this.moveSwitch('rear',a?this.switches.front.to:-this.switches.rear.to)
    if(!a&&!b)return this.refuse('MOVE TRACK SWITCH REFUSED · TRAIN ON SWITCH')
    this.record('MOVE TRACK SWITCH · MANUAL');return true
   }
   case 'manual':
    if(d.mode!=='man')return this.refuse('MANUAL MODE ENABLE REFUSED · KEY NOT IN MAN')
    d.manual=!d.manual;this.record('MANUAL MODE '+(d.manual?'ENABLED':'OFF'));return true
   case 'launchReset':if(!this.alarms.length)return false;this.alarms.length=0;this.record('LAUNCH RESET');return true
   case 'boost':
    if(!d.boostKey)return this.refuse('LAUNCH BOOST REFUSED · KEY OFF')
    this.boost=!this.boost;this.record('LAUNCH BOOST '+(this.boost?'ARMED FOR THE NEXT LAUNCH':'OFF'));return true
  }
  return false
 },
 // ---- Keys. A loose one is only in the panel while it is needed, and a
 // switch keeps its key while it is not in its first position.
 putKey(id){const k=this.desk.keys;if(!(id in k)||k[id])return false;this.touched={id,at:this.time};k[id]=true;this.event('keyIn');return true},
 takeKey(id){
  const d=this.desk,k=d.keys;if(!k[id])return false
  if(id==='power'?d.power:['warmUp','boostKey','left','right'].includes(id)&&d[id]){this.tell('That switch holds its key while it is ON.');return false}
  this.touched={id,at:this.time};k[id]=false;this.event('keyOut');return true
 },
 turn(id,value){
  const d=this.desk
  if(d.keys[id]===false){this.tell('There is no key in that switch. Put the key in first.');return false}
  this.touched={id,at:this.time}
  const set=(k,v,text)=>{if(v===d[k])return false;d[k]=v;this.event('keyTurn');if(d.power)this.record(text);return true}
  switch(id){
   case 'power':{
    const to=value??(d.power?'off':'on')
    if(to==='reset')return this.estopReset()
    if((to==='on')===d.power)return false
    d.power=to==='on';this.event('keyTurn')
    if(!d.power){this.halt('CONTROL POWER OFF',true)}else this.record('CONTROL POWER ON')
    return true
   }
   case 'operation':return set(id,value??(d.operation==='many'?'single':'many'),'OPERATION '+(d.operation==='many'?'SINGLE':'MANY'))
   case 'warmUp':
    if(!d.warmUp&&this.fleet.some(t=>['out','ready','seq','run'].includes(t.phase)))return this.refuse('WARM UP REFUSED · TRAIN ON LAUNCH TRACK')
    return set(id,value??!d.warmUp,'MOTOR-DRIVE WARM UP MODE '+onOff(!d.warmUp))
   case 'mode':{
    const next={auto:'man',man:'reset',reset:'auto'},to=value??next[d.mode];if(to===d.mode)return false
    if(this.trains.some(t=>['seq','run'].includes(t.phase)))return this.refuse('MODE KEY · LAUNCH IN PROGRESS')
    set(id,to,to==='auto'?'AUTO SELECTED':to==='man'?'MANUAL MODE SELECTED':'BLOCK RESET SELECTED')
    d.manual=false;d.finsDown=false;d.jog=null
    if(this.autoRun){this.autoRun=false;this.parkMoving();this.record('AUTOMATIC MODE OFF')}
    return true
   }
   case 'left':case 'right':{
    const on=value??!d[id],name=id.toUpperCase()+' STATION';if(on===d[id])return false
    if(!on&&!d[id==='left'?'right':'left'])return this.refuse(name+' STAYS IN SERVICE · THE OTHER ONE IS NOT')
    return set(id,on,name+(on?' IN SERVICE':' OUT OF SERVICE'))
   }
   case 'fleet':return set(id,value??(d.fleet==='four'?'three':'four'),d.fleet==='four'?'3 TRAINS · ONE STATION':'4 TRAINS · TWO STATIONS')
   case 'boostKey':{const ok=set(id,value??!d.boostKey,'LAUNCH BOOST KEY '+onOff(!d.boostKey));if(!d.boostKey)this.boost=false;return ok}
   case 'boostTest':return set(id,value??(d.boostTest==='1'?'2':'1'),'BOOST LEVEL '+(d.boostTest==='1'?'2':'1'))
  }
  return false
 },
 // Key over to E-STOP RESET; it springs back. Clears what is over as well.
 estopReset(){
  if(!this.powered)return this.refuse('CONTROL POWER OFF')
  this.desk.resetting=this.time+.7;this.event('keyTurn')
  if(this.estopIn)return this.refuse('E-STOP STILL PRESSED · '+this.estopWhere)
  const f=this.clearFaults(),had=this.latched||this.alarms.length||f
  this.latched=false;this.alarms.length=0;if(had)this.record('E-STOP RESET'+(f?' · '+f+' FAULT'+(f>1?'S':'')+' CLEARED':''))
  return !!had
 },
 // ---- Starting.
 get fleetBlock(){const n=this.service.length;return this.desk.fleet==='four'?n<2?'FOUR TRAINS NEED BOTH STATIONS':null:n>1?'THREE TRAINS RUN ON ONE STATION':null},
 get startBlock(){return this.stopBlock||(this.standing[0]?.stop?this.standing[0].text:null)||(!this.powered?'CONTROL POWER OFF':null)||(this.wrench&&this.gateOpen?this.gateOpen.short.toUpperCase()+' OPEN':null)||(this.supplyBlock==='LAUNCH BRAKE AIR LOW'?null:this.supplyBlock)},
 rideStart(){
  if(this.run&&!this.stopping)return false
  const why=this.startBlock;if(why)return this.refuse('RIDE START REFUSED · '+why)
  this.run=true;this.stopping=null;this.record('RIDE START');this.event('rideStart');return true
 },
 get autoBlock(){
  return this.stopBlock||(!this.run?'RIDE NOT STARTED':null)||(this.desk.mode!=='auto'?'KEY NOT IN AUTO':null)||this.fleetBlock||(this.desk.warmUp?'WARM UP MODE':null)
   ||(this.unconfirmed.size?'BLOCK RESET · '+[...this.unconfirmed].map(b=>blockOf[b].name).join(', '):null)||(this.standing[0]?.text??null)
 },
 autoStart(){
  if(this.autoRun)return false
  const why=this.autoBlock;if(why)return this.refuse('AUTO MODE START REFUSED · '+why)
  this.autoRun=true;this.desk.manual=false
  for(const t of this.trains)if(t.phase==='stopped')this.resume(t)
  this.record('AUTO MODE START');this.event('autoStart');return true
 },
 // Where a train that stands somewhere goes on from.
 resume(t){
  const D=this.docks.find(D=>D.side===t.side&&Math.abs(t.s-docks[D.i].s)<.4&&!D.train)
  if(D){t.s=docks[D.i].s;t.resume=null;this.arrived(t,D,true);return}
  const s=t.s;t.resume=null;t.v=0
  if(s>=brakeRun.from&&s<=marks.brake+.6)t.phase='brakes'
  else if(s>marks.brake||s<docks[1].s+.4||s<docks[0].s&&!this.docks[dockAt(t.side,1).i].train){t.to=(s>L/2||s<docks[1].s?this.placeFor(t):null)?.i??dockAt(t.side,s<=docks[1].s||s>L/2?2:1).i;t.phase='home'}
  else if(s<=marks.launch+.4){t.phase='out';t.on=s>marks.transfer+.1}
  else{t.phase='settle';t.settled=true}
 },
 // Out of automatic with trains on the tires: they stop where they are.
 parkMoving(){for(const t of this.trains)if(['out','home','advance','settle'].includes(t.phase)){t.resume=t.phase;t.phase='stopped'}},
 blockReset(id){
  const b=blockOf[id];if(!b)return false
  const t=id==='launch'&&this.trains.find(t=>t.phase==='settle'&&!t.settled)
  if(!this.unconfirmed.has(id)&&!t)return false
  if(this.stopBlock)return this.refuse(b.name+' BLOCK RESET REFUSED · '+this.stopBlock)
  this.unconfirmed.delete(id);if(t)t.settled=true
  this.record(b.name+' BLOCK RESET');return true
 },
 // ---- Moving trains by hand, a button for each block and way.
 jogBlock(id){
  const d=this.desk,[way,b]=id.split(':')
  if(this.stopBlock)return this.stopBlock
  if(!this.run)return 'RIDE NOT STARTED'
  if(d.mode!=='man')return 'NOT IN MANUAL MODE'
  if(!d.manual)return 'MANUAL MODE NOT ENABLED'
  if(b==='trolley')return this.launchTrain||this.trains.some(t=>t.phase==='settle')?'TRAIN ON LAUNCH TRACK':null
  const t=this.trainIn(b);if(!t)return 'NO TRAIN IN '+blockOf[b].name
  if(t.seats.some(x=>x.p)&&t.phase==='dock'&&!this.docks[t.dock].verified)return 'RESTRAINTS NOT VERIFIED'
  // What it would roll onto.
  if(!this.tableHome)return 'TRANSFER TRACK NOT IN THE RIDE'
  if(way==='fwd'&&!b.startsWith('L')&&!b.startsWith('R')&&b!=='brake')return b==='transfer'&&this.occupied('launch')&&this.trainIn('launch')!==t?'LAUNCH OCCUPIED':null
  return null
 },
 jogStep(t,dt){
  const id=this.desk.jog
  if(!id||id.endsWith('trolley')||this.jogBlock(id)||this.trainIn(id.split(':')[1])!==t||!['dock','held','ready','stopped','settle'].includes(t.phase))return false
  const dir=id.startsWith('fwd')?1:-1,to=dir*speeds.jog,s=t.s+dir*(nose+.4)
  // The tires do not run onto a switch that stands for the other side, nor into another train.
  const ahead=t.s+to*dt,hits=this.fleet.some(o=>o!==t&&(o.side===t.side||o.s>sAt(23)&&o.s<L/2)&&Math.abs(((o.s-ahead+L*1.5)%L)-L/2)<nose+tail+.05&&Math.sign(((o.s-ahead+L*1.5)%L)-L/2)===dir)
  const off=dir>0&&s>sAt(14.6)&&s<sAt(24)&&this.switchAt('front')!==t.side||dir>0&&t.s>turnFrom+20&&this.switchAt('rear')!==t.side
  if(hits||off||t.s>marks.launch-.02&&dir>0&&t.s<L/2){t.v=0;return true}
  if(t.phase==='dock'){const D=this.docks[t.dock];D.train=null;D.parked=D.verified=false;D.go=null;t.dock=null}
  t.phase='stopped';t.resume=null;t.v=to;t.s+=t.v*dt;if(t.s>=L)t.s-=L;return true
 },
 // ---- Every tick: two hands on LAUNCH, the key that springs back, the winch
 // turning over slowly in warm up.
 panelStep(dt){
  const d=this.desk
  if(d.dispatchL&&d.dispatchR){
   const was=this.twoHand;this.twoHand+=dt
   if(was<.35&&this.twoHand>=.35)this.startLaunch()
  }else this.twoHand=0
  if(d.jog&&d.jog.endsWith('trolley')&&!this.jogBlock(d.jog)){const k=this.catch;k.state='jog';k.v=(d.jog.startsWith('fwd')?1:-1)*.5;k.s=Math.max(launch.home,Math.min(launch.stop,k.s+k.v*dt))}
  else if(this.catch.state==='jog'){this.catch.v=0;this.catch.state=Math.abs(this.catch.s-launch.home)<.1?'home':'stay';this.catch.at=this.time}
 }
}
