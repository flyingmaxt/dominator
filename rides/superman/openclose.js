// Opening the ride in the morning and putting it to bed at night. DOM-free;
// mixed into the ride like platform.js.
//
// Overnight one train stands in the station and the other on a storage track;
// opening brings that one on over the transfer track, closing takes one off, as
// the player described it for Iron Menace. The rest follows how coaster openings are generally
// described: maintenance walks the track under its own lock, then the power,
// the E-stops, the brakes, the lift, the restraints and several empty laps,
// and both maintenance and operations sign before the first guest. The order
// in detail, the brake test and the number of empty trains are assumptions
// (see REALISM.md). Everything ticks itself off from what the ride does,
// whoever does it.
import {radio,feed} from '../../engine/messages.js'
import {panelIds,station} from './platform.js'
import {proven} from './guests.js'
import {lieDark,lowAir,chainLook} from './power.js'
import {lieLocked} from './lockout.js'

export const emptyTrains=4       // two laps for each train (the guides say three to five)

export function installDay(s){s.opening=null;s.shutdown=null}
// dark: from the cabinets up. Otherwise the ride is already powered and both
// trains are on, and only the crew's own checks are left.
// shed: both trains lie in storage, for the player's own morning sheet.
export function startOpening(s,dark,shed=false){
 s.testCycles=emptyTrains/2*s.inService.length;s.opening={full:dark}
 if(dark){lieDark(s,shed);lieLocked(s)}
}
const home=t=>t.phase==='station'||t.phase==='sfHold'||t.phase==='tableHold'||t.phase==='storage'
export const dayMethods={
 get opened(){return !this.opening||!!this.opening.done},
 // Empty trains only: nobody boards before the ride has been opened.
 get testing(){return this.testCycles>0||!this.opened},
 // Closed for the day, the last guest gone: time to put the ride away.
 get atRest(){return this.closing&&this.closed&&!this.weatherHold&&!this.evac},
 get shut(){return !!this.shutdown?.done},
 // Every harness down and locked, every flap shut.
 get closedUp(){const st=this.stationTrain;return !!st&&this.locked&&st.seats.every(x=>x.sensed&&x.flapIn||x.out||x.leak)},

 // ---- Opening.
 get openingList(){
  const o=this.opening;if(!o)return []
  const left=(o.estopsLeft??[]).map(k=>({desk:'desk',transfer:'transfer panel',lift:'box at the lift'})[k]??station.panels[k].name.toLowerCase()+' box'),stops=[...new Set(left)]
  return [
   ...o.full?[
    ...this.wrench?[['walk','Morning sheet signed · '+(this.sheetPoints.length-this.sheetLeft.length)+' of '+this.sheetPoints.length+(this.stoppers.length?' · '+this.stoppers.length+' to repair':'')]]:[],
    ['lock',this.wrench?'Your lock off, LOCKOUT ON':'Track walk done, maintenance takes its lock off, LOCKOUT ON'],
    ['power','Cabinets under the station on, brake air up'],
    ['desk','PANEL key in and on ENABLE, E-stop reset, messages acknowledged'],
    ['brakes','Brake test: every brake open and shut'],
    ['lift','Lift: chain run empty in MANUAL while maintenance looks along it'],
    ['train',this.wrench?(this.inService.length>1?'Both trains':'Train '+(this.inService[0].id+1))+' out of storage, transfer track locked':this.inService.length>1?'Train 2 out of storage, transfer track locked':'One train today: the other one stays in storage, transfer track locked']]:[],
   ['estops','Every E-stop'+(stops.length?' · left: '+stops.join(', '):'')],
   ['pa','Microphone'],
   ['floor','Floor and seats, up and down again'],
   ['gates','Queue gates open and shut'],
   ['locks','Harnesses and flaps: all 32'+(this.inService.length>1?', on both trains':'')],
   ['cycles','Empty trains'+(this.testCycles?' · '+this.testCycles+' to go':o.cycles?'':' · waiting for the last one')],
   ['ready','Park Ops opens the ride']
  ].map(([id,text])=>({id,text,done:!!o[id]}))
 },
 openingStep(){
  const o=this.opening;if(!o||o.done)return
  const st=this.stationTrain
  o.seen??={};o.verified??={}
  if(o.full){
   if(this.wrench)o.walk||=o.lock||this.walkDone&&this.time>2
   else if(!o.asked0&&this.time>2){o.asked0=true;if(this.lockedOut('maintenance','room'))this.sendField('lockOff')}
   if(this.lockRest('room')&&(!this.wrench||o.walk))o.lock=true
   if(this.supplyReady&&this.airBase>=lowAir)o.power=true
   if(this.desk.power&&this.time>=this.screenBack&&!this.latched&&!this.estopIn&&!this.alarms.length)o.desk=true
   if(this.brakeTestAt!=null)o.brakes=true
   if(this.chainAlone)o.chain=(o.chain??0)+this.stepDt
   if(o.chain>=chainLook)o.lift=true
   if(this.tableHome&&this.trains.every(t=>t.phase!=='shunt'&&(t.duty==='off')===(t.phase==='storage')))o.train=true
  }
  if(this.desk.estop)o.seen.desk=true;if(this.transfer.estop)o.seen.transfer=true;if(this.localEstop)o.seen[this.localEstop]=true
  for(const k of panelIds)if(this.panels[k].estop)o.seen[k]=true
  const need=['desk',...this.enablePanels.filter(k=>station.panels[k].estop),...o.full?['transfer','lift']:[]]
  o.estopsLeft=need.filter(k=>!o.seen[k]);if(!o.estopsLeft.length&&!this.estopIn)o.estops=true
  if(this.floor<.005&&o.up)o.dropped=true
  if(this.floor>.995){o.up=true;if(o.dropped)o.floor=true}
  if(this.panels.backLoad.airGates)o.gatesUp=true;else if(o.gatesUp)o.gates=true
  if(st&&!st.v){if(!this.locked)o.verified[st.id]??='open';else if(o.verified[st.id]==='open'&&st.seats.every(x=>proven(x)&&x.checked))o.verified[st.id]='done'}
  if(this.inService.every(t=>o.verified[t.id]==='done'))o.locks=true
  if(!this.testCycles&&this.trains.every(home)&&!this.sequence)o.cycles=true
  if(!o.signed&&this.openingList.every(k=>k.done||k.id==='ready')){
   o.signed=true
   radio(this,'Maintenance','Superman, '+(o.full?'lap times, lift and brakes look right on both trains. Maintenance has signed the opening sheet':'maintenance has signed its half of the opening sheet')+'. She is yours.')
  }
 },
 openRide(){
  const o=this.opening;if(!o?.signed||o.done)return false
  radio(this,'Booth','Superman to Park Ops: opening checks complete, '+this.dispatches+' empty trains, maintenance has signed. Ready for guests.')
  radio(this,'Park Ops','Good morning, Superman. You are open. Have a good day.')
  o.ready=o.done=true;this.openedAt=this.time;this.record('OPEN FOR GUESTS');return true
 },

 // ---- Closing. Each line holds as the ride stands now.
 get closingList(){
  const q=this.shutdown;if(!q)return []
  const st=this.stationTrain,p=this.supply,d=this.desk,off=!p.main&&!p.plc&&!p.lift&&!p.tires&&!p.sam&&!p.air,store=!!this.stored&&this.tableHome
  return [
   ['store','One train into storage, transfer track back and locked',store],
   ['train','Station train: floor up, every harness locked, every flap shut',!!st&&this.floor>.995&&this.closedUp],
   ['stop','Ride stopped, OPERATION in AUTO, TRANSFER off, loose keys out',!this.run&&d.mode==='auto'&&!d.bypass&&!d.trainBypass&&!d.keys.mode&&!d.keys.transferKey&&!d.keys.bypass&&!d.keys.trainBypass],
   ['panel','PANEL key OFF and out',!d.keys.panelPower],
   ['cabinets','Cabinets off: air, chassis, tires, lift, PLC, then the main',off],
   ['lock','LOCKOUT switch OFF beside them, hasp and lock on, key out',off&&this.lockout.room.locks.some(l=>!l.key)],
   ['ops','Park Ops: ride closed, '+this.riders+' riders',!!q.done]
  ].map(([id,text,done])=>({id,text,done}))
 },
 get readyToClose(){return !!this.shutdown&&!this.shutdown.done&&this.closingList.every(k=>k.done||k.id==='ops')},
 closingStep(){
  if(this.shutdown||!this.atRest||!this.trains.every(home))return
  this.shutdown={at:this.time}
  feed(this,'The last riders are off and the platform is empty. Time to put the ride away.',{who:'Load'})
 },
 closeRide(){
  if(!this.readyToClose)return false
  const n=this.lostFound.length
  radio(this,'Booth','Superman to Park Ops: closed and locked out. '+this.riders+' riders, '+this.dispatches+' trains'+(n?', '+n+(n>1?' items':' item')+' for lost and found':'')+'.')
  radio(this,'Park Ops','Superman closed, thank you. Good night.')
  this.shutdown.done=true;return true
 },

 // ---- The simulated operator's part. Each returns true while there is
 // nothing else for them to do.
 openingAI(){
  const o=this.opening,d=this.desk,ai=this.ai,f=this.field;if(!o||o.done)return false
  const mode=m=>{if(d.mode===m)return false;this.turnKey('mode',m);ai.wait=1.1;return true}
  const touch=a=>{d.pvEnable=true;this.hmi(a);d.pvEnable=false;ai.wait=1}
  if(o.full){
   if(this.time<this.screenBack)return true
   if(!o.brakes){
    if(this.brakeTest||this.airBase<lowAir+2)return true
    if(!mode('manual'))touch('brakeTest')
    return true
   }
   if(!o.lift||f?.kind==='lift'){
    if(!f)this.sendField('lift')
    if(!mode('manual')){if(!this.run)this.press('rideStart');else if(!this.liftRun)this.press('liftStart');ai.wait=1}
    return true
   }
   if(!o.train||!o.seen.transfer||f?.kind==='bring'){
    if(this.run){if(!this.stopping)this.press('rideStop');return true}
    if(!f)this.sendField('bring')
    if(!d.transferKey){this.turnKey('transferKey',true);ai.wait=1.1}
    return true
   }
   if(d.transferKey){this.turnKey('transferKey',false);ai.wait=1.1;return true}
  }
  if(d.mode!=='auto')return false
  if(!o.pa){this.announce('belts');ai.wait=3;return true}
  // The E-stop on the platform, then the one on the desk.
  if(this.estopTest)return true
  if(!o.asked){if(this.sequence||!this.stationTrain||this.stationTrain.v)return false;o.asked=this.testEstops();return o.asked}
  if(!o.seen.desk){this.press('estop');ai.wait=1.4;return true}
  if(o.signed){this.openRide();ai.wait=2;return true}
  return false
 },
 // Their own E-stop out again once it has been tried; true while the ride is
 // stopped for the tests.
 openingStops(){
  const o=this.opening;if(!o||o.done||!this.estopIn)return false
  if(this.desk.estop){this.press('estop');this.ai.wait=1}
  return true
 },
 closingAI(){
  const q=this.shutdown,d=this.desk,ai=this.ai,st=this.stationTrain;if(!q)return false
  if(q.done||this.field)return true
  ai.wait=1.1
  if(d.power){
   if(st&&!this.closedUp){
    // A harness that is down, was told to lock and shows OPEN: called out, as
    // in the day.
    const open=this.openSeats.filter(k=>st.seats[k].h>.72),call=open.filter(k=>!st.seats[k].called);if(call.length)this.callSeats(call);if(open.length)return true
    this.rowPress(null,!this.locked||st.seats.some(x=>x.cmd===0)?'latchHarness':'lockHarness');return true
   }
   if(!this.stored||!this.tableHome){
    if(this.run){if(!this.stopping)this.press('rideStop');return true}
    if(!d.transferKey){this.turnKey('transferKey',true);return true}
    this.sendField('store');return true
   }
   if(this.run){if(!this.stopping)this.press('rideStop');return true}
   if(d.transferKey){this.turnKey('transferKey',false);return true}
   if(d.mode!=='auto'){this.turnKey('mode','auto');return true}
   if(d.bypass){this.turnKey('bypass',false);return true}
   for(const k of ['mode','transferKey','bypass'])if(d.keys[k]){this.takeKey(k);return true}
   this.turn('panelPower',false);return true
  }
  if(d.keys.panelPower){if(d.panelKey)this.turn('panelPower',false);else this.takeKey('panelPower');return true}
  if(this.readyToClose){this.closeRide();return true}
  this.sendField('cabinetsOff');return true
 },
 // The desk is dark: the cabinets first, then the key.
 darkAI(){
  if(this.closingAI())return
  if(this.supply.ready.plc<1){if(!this.field&&(!this.opening||this.opening.lock)&&(!this.wrench||this.cabinetsFree))this.sendField('cabinetsOn');return}
  if(this.opening?.full&&!this.opening.done&&!this.opening.power)return
  if(!this.desk.panelKey)this.turnKey('panelPower',true)
  this.ai.wait=1.4
 }
}
