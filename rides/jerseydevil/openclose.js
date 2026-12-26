// Opening Jersey Devil Coaster in the morning and putting it to bed at night.
// DOM-free; mixed into the ride like platform.js.
//
// Overnight the four trains stand in the four storage bays (the player);
// opening brings them on over the transfer table, closing takes them off. The
// rest follows how coaster openings are generally described and how the player
// had it for Iron Menace: maintenance walks the track under its own lock, then
// the power, the brakes, the chain, the E-stops, the restraints and empty laps,
// and both maintenance and operations sign before the first guest. The order in
// detail, that the first two trains go round before the other two come out, the
// brake test and the number of laps are assumptions (REALISM.md). Everything
// ticks itself off from what the ride does, whoever does it.
import {radio,feed} from '../../engine/messages.js'
import {proven} from './guests.js'
import {L,sAt,onTable,table} from './track.js'
import {station} from './platform.js'
import {lieDark,lowAir,chainLook} from './power.js'
import {lieLocked} from './lockout.js'
import {park} from './trains.js'

export const laps={full:2,crew:1}        // empty laps for each train
const panelText={desk:'panel',box:'unload panel',transfer:'transfer table',lift:'lift',block:'block brake',brakes:'final brakes'}

export function installDay(s){s.opening=null;s.shutdown=null;s.estopTest=null}
// dark: from the cabinets up. Otherwise the ride is already powered with every
// train on, and only the crew's own checks are left.
export function startOpening(s,dark){
 s.opening={full:dark,chain:0,laps:{},seen:{},verified:{}};s.testCycles=s.lapsLeft
 if(!dark)return
 lieDark(s,(t,n)=>{Object.assign(park(t,n),{seats:s.emptySeats(),loaded:false})})
 lieLocked(s)
}
const away=new Set(['launch','lift','course','course2'])
export const dayMethods={
 get opened(){return !this.opening||!!this.opening.done},
 // Empty trains only: nobody boards before the ride has been opened.
 get testing(){return this.testCycles>0||!this.opened},
 // Round often enough: nobody sends another empty train.
 // One that was stopped before the lift still goes round.
 get lapsOver(){return this.testing&&!this.testCycles&&!this.trains.some(t=>t.phase==='launch')},
 get lapsLeft(){const o=this.opening;return o?this.inService.reduce((n,t)=>n+Math.max(0,laps[o.full?'full':'crew']-(o.laps[t.id]??0)),0):0},
 // A train has left with nobody on it.
 lapDone(t){
  const o=this.opening;if(o&&!o.done){o.laps[t.id]=(o.laps[t.id]??0)+1;this.testCycles=this.lapsLeft}
  else if(this.testCycles>0)this.testCycles--
 },
 // Closed for the day, the last guest gone: time to put the ride away.
 get atRest(){return !!this.closing&&this.closed&&!this.weatherHold&&!this.evac&&!this.trains.some(t=>t.seats.some(x=>x.p))},
 get shut(){return !!this.shutdown?.done},
 // Every bar down on its ratchet, on every train.
 get barsDown(){return this.trains.every(t=>t.seats.every(x=>x.lock&&(x.past||x.out)))},

 // ---- Opening.
 get openingList(){
  const o=this.opening;if(!o)return []
  const all=this.inService.length,out=this.inService.filter(t=>!t.stored).length,ok=Object.keys(o.verified).length
  return [
   ...o.full?[
    ...this.wrench?[['walk','Morning sheet signed · '+(this.sheetPoints.length-this.sheetLeft.length)+' of '+this.sheetPoints.length]]:[],
    ['lock',this.wrench?'Your lock off the LOCKOUT, PROSAFE KEY back':'Track walk done, maintenance takes its lock off, PROSAFE KEY back'],
    ['power','Cabinets in the power room on, brake air up'],
    ['desk','CONTROL POWER and PROSAFE KEY ON, E-stop reset, alarms acknowledged'],
    ['brakes','Brake test: every brake open and shut'],
    ['lift','Chain run empty in MANUAL while maintenance looks along it'],
    ['trains','Trains out of the bays, table home and locked · '+out+' of '+all]]:[],
   ['estops','Every E-stop'+(o.estopsLeft?.length?' · left: '+o.estopsLeft.map(k=>panelText[k]).join(', '):'')],
   ['pa','Microphone'],
   ['bars','Lap bars: all 12 up, down and checked, on every train'+(ok&&ok<all?' · '+ok+' of '+all:'')],
   ['cycles','Empty laps, '+(o.full?'two for each train':'one for each train')+(this.testCycles?' · '+this.testCycles+' to go':o.cycles?'':' · waiting for the last one')],
   ['ready','Park Ops opens the ride']
  ].map(([id,text])=>({id,text,done:!!o[id]}))
 },
 openingStep(){
  const o=this.opening;if(!o||o.done)return
  if(o.full){
   if(this.wrench)o.walk||=o.lock||this.walkDone&&this.time>2
   if(!this.wrench&&!o.asked0&&this.time>2){o.asked0=true;if(this.lockedOut('maintenance','room'))this.sendField('lockOff')}
   if(this.lockRest('room')&&!this.keyAway&&(!this.wrench||o.walk||o.lock))o.lock=true
   if(this.supplyReady&&this.airBase>=lowAir)o.power=true
   if(this.desk.power&&this.time>=this.screenBack&&!this.latched&&!this.estopIn&&!this.alarms.length)o.desk=true
   if(this.brakeTestAt!=null)o.brakes=true
   if(this.chainAlone)o.chain+=this.stepDt
   if(o.chain>=chainLook)o.lift=true
   if(this.tableHome&&!this.goingOn&&!this.trains.some(t=>!t.stored&&(t.lane||t.back>0)))o.trains=true
  }
  if(this.desk.estop)o.seen.desk=true;if(this.box.estop)o.seen.box=true;if(this.panelStop)o.seen[this.panelStop]=true
  const need=['desk','box',...o.full?['transfer','lift','block','brakes']:[]]
  o.estopsLeft=need.filter(k=>!o.seen[k]);if(!o.estopsLeft.length&&!this.estopIn)o.estops=true
  for(const t of this.platformTrains)if(!o.verified[t.id]&&t.seats.every(x=>proven(x)&&!x.bypass)&&this.allClear(t))o.verified[t.id]=true
  if(this.inService.every(t=>o.verified[t.id]))o.bars=true
  if(!this.testCycles&&!this.trains.some(t=>away.has(t.phase)))o.cycles=true
  if(!o.signed&&this.openingList.every(k=>k.done||k.id==='ready')){
   o.signed=true
   radio(this,'Maintenance','Jersey Devil, '+(o.full?'course times, lift and brakes look right on '+(this.inService.length>1?'all '+['','','two','three','four'][this.inService.length]+' trains':'the train')+'. Maintenance has signed the opening sheet':'maintenance has signed its half of the opening sheet')+'. She is yours.')
  }
 },
 openRide(){
  const o=this.opening;if(!o?.signed||o.done)return false
  radio(this,'Booth','Jersey Devil to Park Ops: opening checks complete, '+Object.values(o.laps).reduce((a,b)=>a+b,0)+' empty laps, maintenance has signed. Ready for guests.')
  radio(this,'Park Ops','Good morning, Jersey Devil. You are open. Have a good day.')
  o.ready=o.done=true;this.openedAt=this.time;this.testCycles=0;this.record('OPEN FOR GUESTS');return true
 },
 // The E-stop on the unload panel, tried by whoever has ENABLE there.
 get boxCrew(){return this.crews.find(c=>c.jobs.includes('enable'))},
 testEstops(){
  if(this.opened||this.estopTest||!this.desk.power||this.stopBlock||this.trains.some(t=>t.seats.some(x=>x.p)))return false
  this.estopTest={at:this.time};feed(this,'The attendant at the unload panel tries its E-stop.',{who:'Unload'});return true
 },
 estopTestStep(){const q=this.estopTest;if(q&&this.opening?.seen.box&&!this.box.estop&&!this.boxCrew?.action)this.estopTest=null},
 // That attendant's part: over to the panel, the red one in, seen, out again.
 estopTestCrew(c){
  const q=station.box,d=Math.hypot(c.x-q.spot.x,c.z-q.spot.z)
  if(d>.1){if(!c.path.length)this.walk(c,q.spot.x,q.spot.z,q.face);return}
  c.path=[];c.heading=q.face
  if(!this.box.estop&&!this.opening?.seen.box)c.action=this.pressOf('estop')
  else if(this.box.estop){this.estopTest.in??=this.time;if(this.time-this.estopTest.in>1.6)c.action=this.pressOf('estop')}
 },

 // ---- Closing. Each line holds as the ride stands now.
 get closingList(){
  const q=this.shutdown;if(!q)return []
  const p=this.supply,d=this.desk,off=!p.main&&!p.plc&&!p.lift&&!p.tires&&!p.air,n=this.storedTrains
  return [
   ['stop','Last trains home on their brakes, RIDE STOP',!this.run&&!this.trains.some(t=>Math.abs(t.v)>.01&&away.has(t.phase))],
   ['store','Trains into the bays, table home and locked · '+n+' of 4',n===4&&this.tableHome],
   ['bars','Every lap bar down',this.barsDown],
   ['desk','RIDE MODE in AUTO, BYPASS off, PROSAFE KEY and CONTROL POWER OFF',d.mode==='auto'&&!d.bypass&&!d.prosafe&&!d.powerKey],
   ['cabinets','Cabinets off: air, tires, lift, PLC, then the main',off],
   ['lock','LOCKOUT beside them OFF, hasp and lock on, key out',off&&this.lockout.room.locks.some(l=>!l.key)],
   ['ops','Park Ops: ride closed, '+this.riders+' riders',!!q.done]
  ].map(([id,text,done])=>({id,text,done}))
 },
 get readyToClose(){return !!this.shutdown&&!this.shutdown.done&&this.closingList.every(k=>k.done||k.id==='ops')},
 closingStep(){
  if(this.shutdown||!this.atRest||!this.opened)return
  this.shutdown={at:this.time}
  feed(this,'The last riders are off and the platform is empty. Time to put the ride away.',{who:'Load'})
 },
 closeRide(){
  if(!this.readyToClose)return false
  const n=this.lostFound.length
  radio(this,'Booth','Jersey Devil to Park Ops: closed and locked out. '+this.riders+' riders, '+this.dispatches+' trains'+(n?', '+n+(n>1?' items':' item')+' for lost and found':'')+'.')
  radio(this,'Park Ops','Jersey Devil closed, thank you. Good night.')
  this.shutdown.done=true;return true
 },

 // ---- The simulated operator's part. Each returns true while there is
 // nothing else for them to do.
 openingAI(){
  const o=this.opening,d=this.desk,ai=this.ai,f=this.field;if(!o||o.done)return false
  const mode=m=>{if(d.mode===m)return false;this.turn('mode',m);ai.wait=1.1;return true}
  if(this.time<this.screenBack)return true
  if(o.full){
   if(!o.power)return true
   if(!o.brakes){
    if(this.brakeTest||f)return true
    if(!mode('manual')){this.startBrakeTest();ai.wait=1}
    return true
   }
   if(f?.kind==='look'||!o.lift||['block','brakes','lift'].some(k=>!o.seen[k])){if(!f)this.sendField('look');mode('manual');return true}
   // The first two go round once. Then RIDE STOP: they stop at their brakes,
   // and the platform is free for the other two.
   const first=this.trains.some(t=>!t.stored&&!o.laps[t.id])
   if(f?.kind==='bring'||!this.tableHome||this.goingOn&&!first&&this.roomForTrain){
    // With the first past the block brake the second still finds a place there.
    if(this.run){if(!this.stopping&&this.trains.filter(t=>['lift','course','block'].includes(t.phase)).length<2)this.press('rideStop');return true}
    if(!f)this.sendField('bring')
    mode('transfer');return true
   }
   if(this.goingOn)return false
  }
  if(d.mode!=='auto')return false
  if(!o.pa){this.announce('rolling');ai.wait=3;return true}
  // The E-stop at the unload panel, then the one on the panel here.
  if(this.estopTest)return true
  if(!o.seen.box){if(this.trains.some(t=>away.has(t.phase)))return false;return this.testEstops()}
  if(!o.seen.desk){if(this.trains.some(t=>away.has(t.phase)))return false;this.press('estop');ai.wait=1.4;return true}
  if(o.signed){this.openRide();ai.wait=2;return true}
  return false
 },
 closingAI(){
  const q=this.shutdown,d=this.desk,ai=this.ai;if(!q)return false
  if(q.done)return true
  const n=this.storedTrains
  if(d.power&&(n<4||!this.tableHome||this.field)){
   if(this.run||!d.prosafe||this.latched||this.alarms.length)return false
   if(!this.field)this.sendField('store')
   if(d.mode!=='transfer'){this.turn('mode','transfer');ai.wait=1.1}
   return true
  }
  ai.wait=1.1
  if(this.field)return true
  if(d.power){
   if(!this.barsDown)return true
   if(d.mode!=='auto')this.turn('mode','auto');else if(d.bypass)this.turn('bypass',false);else if(d.prosafe)this.turn('prosafe',false);else this.turn('power',false)
   return true
  }
  if(d.powerKey){this.turn('power',false);return true}
  if(this.readyToClose)this.closeRide();else this.sendField('cabinetsOff')
  return true
 },
 // The panel is dark: the cabinets first, then its own switch.
 darkAI(){
  const o=this.opening
  // Somebody has their hands in a cabinet, or switches it on themselves.
  if(this.supply.ready.plc<1){if(!this.field&&(!o||o.lock)&&(!this.wrench||this.cabinetsFree))this.sendField('cabinetsOn');return}
  if(!this.desk.powerKey)this.turn('power',true)
  this.ai.wait=1.4
 }
}
