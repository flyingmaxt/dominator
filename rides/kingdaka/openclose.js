// Opening Kingda Ka in the morning and putting it to bed at night. DOM-free;
// mixed into the ride like platform.js.
//
// How coaster openings are generally described: maintenance walks the track
// under its own lock, then the power, the E-stops, the brakes, the restraints
// and several empty launches, and both maintenance and operations sign before
// the first guest. The launch panel has what this ride needs for it: a key
// MOTOR-DRIVE WARM UP MODE, a button for the LAUNCH TRACK BRAKES and manual
// mode. The order in detail, the times and the number of empty launches are
// assumptions (REALISM.md). Everything ticks itself off from what the ride
// does, whoever does it.
import {radio,feed} from '../../engine/messages.js'
import {lieDark,lowAir,warmTime} from './power.js'
import {lieLocked} from './lockout.js'
import {proven} from './guests.js'

export const emptyLaunches=2     // for each train
export function installDay(s){s.opening=null;s.shutdown=null;s.estopTest=null}
// dark: from the cabinets up. Otherwise the ride is already powered, and only
// the crew's own checks are left. shed: every train lies in storage, for the
// player's own morning sheet.
export function startOpening(s,dark,shed=false){
 s.testCycles=emptyLaunches*s.serviceTrains.length;s.opening={full:dark};s.run=s.autoRun=false
 if(dark){lieDark(s,shed);lieLocked(s)}
}
const home=t=>['dock','storage'].includes(t.phase)||t.phase==='held'&&!t.seats.some(x=>x.p)   // a third train on one station waits in the brakes
const panelName=k=>k==='desk'?'launch panel':'station panel '+k
export const dayMethods={
 get opened(){return !this.opening||!!this.opening.done},
 // Empty trains only: nobody boards before the ride has been opened.
 get testing(){return this.testCycles>0||!this.opened},
 // Closed for the day, the last guest gone: time to put the ride away.
 get atRest(){return this.closing&&this.closed&&!this.weatherHold},
 get shut(){return !!this.shutdown?.done},

 // ---- Opening.
 get openingList(){
  const o=this.opening;if(!o)return []
  const left=(o.estopsLeft??[]).map(panelName),n=this.serviceTrains.length
  return [
   ...o.full?[
    ...this.wrench?[['walk','Morning sheet signed · '+(this.sheetPoints.length-this.sheetLeft.length)+' of '+this.sheetPoints.length+(this.stoppers.length?' · '+this.stoppers.length+' to repair':'')]]:[],
    ['lock',this.wrench?'Your lock off, LOCKOUT ON':'Track walk done, maintenance takes its lock off, LOCKOUT ON'],
    ['power','Cabinets in the electrical room on, brake air up'],
    ['desk','Power key in and ON, E-STOP RESET'],
    ['train',this.trains.some(t=>t.duty!=='off'&&t.phase==='storage')||o.brought?(n>1?n+' trains':'One train')+' out of storage, transfer track back in the ride':'Transfer track in the ride, pins in'],
    ['warm','MOTOR-DRIVE WARM UP MODE until the winch is warm'+(o.warm?'':' · '+Math.min(100,Math.round((this.warmed??0)/warmTime*100))+' percent')],
    ['fins','LAUNCH TRACK BRAKES down and up in manual'],
    ['switches','Track switches over to the left and back']]:[],
   ['estops','Every E-stop'+(left.length?' · left: '+left.join(', '):'')],
   ['pa','Microphone and LAUNCH SPIEL'],
   ['gates','Entrance gates of every place open and shut'],
   ['locks','Restraints and belts: all '+18*n+', checked row by row'],
   ['cycles','Empty launches'+(this.testCycles?' · '+this.testCycles+' to go':o.cycles?'':' · waiting for the last one')],
   ['ready','Park Ops opens the ride']
  ].map(([id,text])=>({id,text,done:!!o[id]}))
 },
 openingStep(){
  const o=this.opening;if(!o||o.done)return
  o.seen??={};o.verified??={};o.tried??={}
  if(o.full){
   if(this.wrench)o.walk||=o.lock||this.walkDone&&this.time>2
   else if(!o.asked0&&this.time>2){o.asked0=true;if(this.lockedOut('maintenance','room'))this.sendField('lockOff')}
   if(this.lockRest('room')&&(!this.wrench||o.walk))o.lock=true
   if(this.supplyReady&&this.airBase>=lowAir)o.power=true
   if(this.desk.power&&!this.dark&&!this.latched&&!this.estopIn&&!this.alarms.length)o.desk=true
   if(this.trains.some(t=>t.phase==='shunt'))o.brought=true
   if(this.tableHome&&this.trains.every(t=>t.phase!=='shunt'&&(t.duty==='off')===(t.phase==='storage')))o.train=true
   if((this.warmed??0)>=warmTime&&!this.desk.warmUp)o.warm=true
   if(o.desk){if(this.fins<.02&&this.desk.finsDown)o.down=true;if(o.down&&this.fins>.98)o.fins=true}
   if(this.switchAt('front')<0&&this.switchAt('rear')<0)o.leftSide=true
   if(o.leftSide&&this.switchAt('front')>0&&this.switchAt('rear')>0)o.switches=true
  }
  if(this.desk.estop)o.seen.desk=true
  for(const D of this.docks)if(D.estop)o.seen[D.id]=true
  o.estopsLeft=['desk',...this.docks.filter(D=>this.inService(D)).map(D=>D.id)].filter(k=>!o.seen[k]);if(!o.estopsLeft.length&&!this.estopIn)o.estops=true
  if(this.paCount>0)o.told=true;if(this.spielAt>0)o.spiel=true;if(o.told&&o.spiel)o.pa=true
  for(const D of this.docks){if(D.train)(o.used??={})[D.i]=true;if(D.gatePos.every(g=>g>.9))o.tried[D.i]='open';else if(o.tried[D.i]==='open'&&D.gatesShut)o.tried[D.i]='done'
   const t=D.train;if(t&&!t.v&&D.parked){if(!D.letUp&&t.seats.every(x=>!x.lock||x.h<.2))o.verified[t.id]??='open';if(t.seats.every(x=>proven(x)&&x.checked&&x.cycled))o.verified[t.id]='done'}}
  // With one train no more than the place it comes to.
  if(this.docks.every(D=>!this.inService(D)||o.tried[D.i]==='done'||o.cycles&&!o.used?.[D.i]))o.gates=true
  if(this.serviceTrains.every(t=>o.verified[t.id]==='done'))o.locks=true
  if(!this.testCycles&&this.trains.every(home))o.cycles=true
  if(!o.signed&&this.openingList.every(k=>k.done||k.id==='ready')){
   o.signed=true
   radio(this,'Maintenance','Kingda Ka, '+(o.full?'launch speeds, brakes and switches look right on every train. Maintenance has signed the opening sheet':'maintenance has signed its half of the opening sheet')+'. She is yours.')
  }
 },
 openRide(){
  const o=this.opening;if(!o?.signed||o.done)return false
  radio(this,'Booth','Kingda Ka to Park Ops: opening checks complete, '+this.launches+' empty launches, maintenance has signed. Ready for guests.')
  radio(this,'Park Ops','Good morning, Kingda Ka. You are open. Have a good day.')
  o.ready=o.done=true;this.openedAt=this.time;this.record('OPEN FOR GUESTS');return true
 },
 // The crew tries its E-stops: each pushed in, seen, and pulled out again.
 testEstops(){
  const list=this.docks.filter(D=>this.inService(D)&&!this.opening?.seen?.[D.id]&&!this.crewOf(D,'panel').player)
  if(!list.length||this.estopTest)return false
  this.estopTest={left:list.map(D=>D.i),t:0};return true
 },
 estopTestStep(dt){
  const q=this.estopTest;if(!q)return
  const i=q.left[0];if(i==null){this.estopTest=null;return}
  const D=this.docks[i],c=this.crewOf(D,'panel');if(c.action||c.path.length)return
  q.t+=dt;if(!this.home(c))return
  c.heading=D.side>0?0:Math.PI
  if(!D.estop&&q.t>.8&&!q.pushed){q.pushed=true;this.dockPress(i,'estop','crew');q.t=0}
  else if(q.pushed&&q.t>1.3){if(D.estop)this.dockPress(i,'estop','crew');q.left.shift();q.pushed=false;q.t=0}
 },

 // ---- Closing. Each line holds as the ride stands now.
 get closingList(){
  const q=this.shutdown;if(!q)return []
  const p=this.supply,d=this.desk,off=!p.main&&!p.plc&&!p.lift&&!p.tires&&!p.switches&&!p.air,on=this.trains.filter(t=>t.phase!=='storage')
  return [
   ['train','Every train in the station'+(on.some(t=>t.phase==='held')?' or waiting in the brake run':'')+', restraints down',on.every(t=>home(t)&&t.seats.every(x=>x.lock&&x.h>.7&&!x.p))],
   ['home','Catch car home, launch track brakes up, transfer track in the ride',this.catch.state==='home'&&this.fins>.98&&this.tableHome],
   ['stop','Ride stopped, warm up and boost off, loose keys out',!this.run&&!d.warmUp&&!d.boostKey&&!d.keys.boostKey&&!d.keys.mode&&!d.keys.fleet&&!d.keys.operation],
   ['panel','Power key OFF and out',!d.power&&!d.keys.power],
   ['cabinets','Cabinets off: air, switches, tires, pumps, PLC, then the main',off],
   ['lock','LOCKOUT switch OFF beside them, hasp and lock on, key out',off&&this.lockout.room.locks.some(l=>!l.key)],
   ['ops','Park Ops: ride closed, '+this.riders+' riders',!!q.done]
  ].map(([id,text,done])=>({id,text,done}))
 },
 get readyToClose(){return !!this.shutdown&&!this.shutdown.done&&this.closingList.every(k=>k.done||k.id==='ops')},
 closingStep(){
  if(this.shutdown||!this.atRest||!this.dayDone||!this.trains.every(home))return
  this.shutdown={at:this.time}
  // The crew shuts what still stands open and pushes the restraints down.
  for(const D of this.docks){D.gates='close';if(D.train)for(const x of D.train.seats){x.lock=true;x.push=1.2;x.buckled=true}}
  feed(this,'The last riders are off and the platforms are empty. Time to put the ride away.',{who:'Right station'})
 },
 closeRide(){
  if(!this.readyToClose)return false
  const n=this.lostFound.length
  radio(this,'Booth','Kingda Ka to Park Ops: closed and locked out. '+this.riders+' riders, '+this.launches+' launches, '+this.rollbacks+(this.rollbacks===1?' rollback':' rollbacks')+(n?', '+n+(n>1?' items':' item')+' for lost and found':'')+'.')
  radio(this,'Park Ops','Kingda Ka closed, thank you. Good night.')
  this.shutdown.done=true;return true
 },

 // ---- The simulated operator's part. Each returns true while there is
 // nothing else for them to do.
 openingAI(){
  const o=this.opening,d=this.desk,ai=this.ai,f=this.field;if(!o||o.done)return false
  const mode=m=>{if(d.mode===m)return false;if(!d.keys.mode)this.putKey('mode');else this.turn('mode',m);ai.wait=1.1;return true}
  // The four station panels one after another, then the one on the desk: with
  // nothing moving yet.
  if(this.estopTest)return true
  if(!o.asked){o.asked=true;if(this.testEstops())return true}
  if(!o.seen.desk){this.press('estop');ai.estopAt=this.time-6;ai.wait=1.4;return true}
  if(this.estopIn||this.latched)return false
  if(!o.told){this.announce('welcome');ai.wait=3;return true}
  if(!o.spiel){this.press('spiel');ai.wait=3;return true}
  if(o.full){
   if(!o.warm){
    if(!d.keys.warmUp&&!d.warmUp){this.putKey('warmUp');ai.wait=1;return true}
    if(d.warmUp!==((this.warmed??0)<warmTime)){this.turn('warmUp');ai.wait=1;return true}
   }
   if(!o.train){if(!f)this.sendField(this.comingOff?'store':'bring');return this.transferAI()}
   if(f)return true
   if(!o.fins||!o.switches){
    if(mode('man'))return true
    if(!this.run){if(!this.startBlock)this.press('rideStart');ai.wait=1;return true}
    if(!o.fins){if(!o.down){if(!d.finsDown)this.press('finsDown');ai.wait=.5}else{if(d.finsDown)this.press('finsDown',false);ai.wait=1}return true}
    if(!d.manual){this.press('manual');ai.wait=1;return true}
    if(!this.switchBusy('front')&&!this.switchBusy('rear')){this.press('switchMan');ai.wait=1.4}
    return true
   }
   if(!o.warm)return true
  }
  if(o.signed){this.openRide();ai.wait=2;return true}
  return false
 },
 closingAI(){
  const q=this.shutdown,d=this.desk,ai=this.ai;if(!q)return false
  if(q.done||this.field)return true
  ai.wait=1.1
  if(d.power){
   if(this.run){if(!this.stopping)this.press('rideStop');return true}
   if(d.warmUp){this.turn('warmUp',false);return true}
   if(d.boostKey){this.turn('boostKey',false);return true}
   if(!this.closingList.slice(0,2).every(k=>k.done))return true
   for(const k of ['boostKey','warmUp','mode','fleet','operation'])if(d.keys[k]){this.takeKey(k);return true}
   this.turn('power','off');return true
  }
  if(d.keys.power){this.takeKey('power');return true}
  if(this.readyToClose){this.closeRide();return true}
  this.sendField('cabinetsOff');return true
 },
 // The desk is dark: the cabinets first, then the key.
 darkAI(){
  if(this.closingAI())return
  if(this.dark){if(!this.field&&(!this.opening||this.opening.lock)&&(!this.wrench||this.cabinetsFree))this.sendField('cabinetsOn');return}
  if(this.opening?.full&&!this.opening.done&&!this.opening.power)return
  this.ai.wait=1.4
  if(!this.desk.keys.power)this.putKey('power');else this.turn('power','on')
 }
}
