// Hydra the Revenge: the ride and its control system. DOM-free; the
// platform's guests and crew are mixed in from platform.js.
//
// The desk is the player's photograph, control by control (panel.js):
// TRANSFER MODE, MAINTENANCE BYPASS, OPERATION MODE SELECTION and CONTROL
// POWER on keys, DISPATCH READY and CONTROL ON lamps, ACKNOWLEDGE, LOCK ALL
// HARNESSES, UNLOCK HARNESSES, PANELVIEW ENABLE, two ADVANCE & DISPATCH
// mushrooms, EMERGENCY STOP and RESET, RIDE START and STOP, LIFT START and
// STOP, one selector without a readable label, and the PanelView. What each
// one does follows its label; the block layout, the interlocks and every time
// that the video does not show are a reconstruction from how two-train B&M
// coasters are generally described, not Hydra's program (see REALISM.md).
//
// On the platform (the player): the rear load attendant has a green
// mushroom ENABLE, the GATES switch and an E-stop; the rear unload attendant
// a guarded green 800T ENABLE; the front load ENABLE is the same as that one
// and optional. The gates are held by magnets.
//
// From the front-row video: at a dispatch the floor drops and swings away
// under the platform's edges, the front gate opens and the train leaves 4.7 s
// after the start. A train rolls in with the floor still away and the gate
// still open; both come back once it stands.
import {record} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {P,L,marks,zones,blocks,carS,carHalf,wrap,speeds,g,slope,drag,freeS,chainEnd,CARS,SEATS} from './track.js'
import {installPlatform,platformMethods,station,panelIds} from './platform.js'
import {installEquipment,equipmentMethods,fieldPanels} from './equipment.js'
import {guestMethods,emptyStop,proven} from './guests.js'
import {walkMethods} from './walk.js'
import {faultMethods} from './faults.js'
import {evacMethods} from './evac.js'
import {installRelease,releaseMethods} from './release.js'
import {installUpkeep,upkeepMethods} from './upkeep.js'
import {dutyMethods,installDuty} from './duty.js'
import {installPower,powerMethods} from './power.js'
import {installLockout,lockMethods} from './lockout.js'
import {installDay,dayMethods} from './openclose.js'
import {ioMethods} from './io.js'
export {station,panelIds}
export const ROWS=CARS
// The floor in front of every row, one beam a side, and the front gate, as
// one stroke from 1 (floor up, gate shut) to 0. Going away, from the video:
// the plates drop in the first .6 s, swing out and down under the platform's
// edges until 2.7 s, the gate's leaves open away from the train from 1.1 to
// 3.6 s and the train rolls at 4.7 s. Coming back it runs the other way.
export const floorTime=4.7
const keyNames={mode:'OPERATION MODE SELECTION',transferKey:'TRANSFER MODE',bypass:'MAINTENANCE BYPASS',panelPower:'CONTROL POWER'}
const at=t=>1-t/floorTime
const gateShut=at(1.1),gateOpen=at(3.6)
export const swingGone=at(2.7)          // the plates are out of the way below this
export function floorParts(f){
 const k=(a,b)=>Math.max(0,Math.min(1,(f-a)/(b-a)))
 return {gate:k(gateOpen,gateShut),swing:k(swingGone,at(.55)),drop:k(at(.6),1)}
}
export const restraintTime=1.1   // harness travel when released (estimate)
export const windLimit=35        // mph, dispatch inhibited above (estimate)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// Phases a train can be in. 'stopped' remembers where it stopped.
const coast=t=>-g*slope(t.s)-drag.roll-drag.air*t.v*t.v
// The circuit is closed: a car behind the start of the brake run is still on
// the course.
export const onBlock=(t,b)=>carS(t.s).some(c=>{c=wrap(c);return c>=b.from-carHalf&&c<b.to+carHalf||b.from===0&&c>=L-carHalf})
const moving=new Set(['depart','entry','lift','course','br1','br2','advance'])

export class Hydra{
 constructor({role='operator',faultRate=0,issueRate=0,testCycles=0,attendants=2,seed}={}){
  this.role=role;this.faultRate=faultRate;this.issueRate=issueRate;this.testCycles=testCycles
  this.attendants=attendants          // two at the rear, or three with the optional post at the front of the load side
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.cycles=0;this.riders=0;this.dispatches=0;this.firstDispatch=null;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={busyIntervals:[],served:0,wait:0}
  this.seedValue=(seed??(Math.random()*4294967296))>>>0
  this.desk={power:true,panelKey:true,select:'auto',transferKey:false,get mode(){return this.transferKey?'transfer':this.select},floorSel:1,unload:'release',bypass:false,estop:false,dispatchL:false,dispatchR:false,hmiEnable:false,page:0,
   keys:{mode:false,transferKey:false,bypass:false,panelPower:true}}   // which keys stand in their switches
  this.boothLight=true
  this.latched=false;this.run=false;this.liftRun=false;this.stopping=null
  // A shift starts with the floor up in front of the train in the station and
  // every restraint on the waiting train closed (the player).
  this.floor=1;this.floorCmd=1        // the floor: 0 away, 1 up
  this.faults=[];this.alarms=[]       // alarms: unacknowledged messages
  this.locked=true                    // restraint lock command (station)
  this.twoHand=0;this.lastDispatch=-1e9;this.parkedAt=0
  this.sel=null                       // the HMI's selected row or seat {row,seat}
  this.airBase=this.airTarget=118;this.stepDt=0
  this.gremlins={lamps:{},gate:null,camera:null};this.screenBack=0
  this.dropped=[];this.over=null;this.notice=null
  this.sequence=null                  // AUTO's dispatch sequence, once started
  this.trains=[0,1].map(i=>({id:i,s:marks.station,v:0,phase:'station',heldAt:0,resume:null,seats:this.emptySeats(),loaded:false,dispatchedAt:-1e9,timeAway:0}))
  // The other train waits right behind the station.
  Object.assign(this.trains[1],{s:marks.br2,phase:'br2Hold'})
  for(const x of this.trains[1].seats)Object.assign(x,{h:emptyStop,past:true,sensed:true,buckled:true,belt:1})
  installEquipment(this)
  installPlatform(this)
  installDuty(this)
  installRelease(this)
  installUpkeep(this)
  installPower(this)
  installDay(this)
  installLockout(this)
  this.handover(role)
 }
 random(){let x=this.seedValue=(Math.imul(this.seedValue,1664525)+1013904223)>>>0;return x/4294967296}
 event(name){this.events.push(name)}
 emptySeats(){return Array.from({length:CARS*SEATS},()=>({p:null,h:0,lock:true,past:false,sensed:false,cycled:true,buckled:false,belt:0,checked:false}))}
 // ---- Train lookup and blocks.
 get stationTrain(){return this.trains.find(t=>t.phase==='station')||null}
 occupied(id){
  const b=blocks.find(k=>k.id===id)
  return this.trains.some(t=>{
   if(t.phase==='storage')return false
   // On the transfer section it holds the transfer block.
   if(t.phase==='shunt'||t.phase==='tableHold')return id==='br2'
   return onBlock(t,b)
  })
 }
 trainIn(id){
  const b=blocks.find(k=>k.id===id)
  return this.trains.find(t=>t.phase!=='storage'&&onBlock(t,b))||null
 }
 // Rotations: the post changes hands with an empty train home and the
 // desk quiet.
 handover(role){
  Object.assign(this.op,{x:station.console.x,z:station.console.z,y:P,heading:Math.PI,stride:0})
  this.role=role
  this.playerCrew=role==='attendant'?0:-1
  this.crews.forEach((c,i)=>{c.player=i===this.playerCrew;c.action=null;this.releaseEnable(c)})
  this.desk.dispatchL=this.desk.dispatchR=this.desk.hmiEnable=false;this.ai.release=null
 }
 get postFree(){const st=this.stationTrain;return !!st&&!this.estopIn&&!this.latched&&!st.seats.some(x=>x.p)&&!this.boardingNow()&&this.opened&&!this.shutdown}
 // The operator's day ends with the ride locked out; an attendant's with the
 // station train closed up behind the last guest.
 get dayDone(){return !!(this.closing&&this.closed&&!this.walkers.length&&!this.lanes.some(l=>l.length)&&(this.shut||this.role==='attendant'&&this.shutdown&&this.closedUp))}
 get changeSafe(){return this.postFree}
 get waiting(){return this.trains.find(t=>t.phase==='br2Hold'||t.phase==='tableHold')||null}
 get activeFaults(){return this.faults.filter(f=>f.active)}
 // ---- What the PLC senses (the HMI shows only these).
 get sensed(){
  const st=this.stationTrain
  return {
   blocks:Object.fromEntries(blocks.map(b=>[b.id,this.occupied(b.id)])),
   locks:st?st.seats.map(x=>x.sensed):null,cycled:st?st.seats.map(x=>x.cycled):null,open:st?st.seats.map(x=>!x.lock):null,
   floorUp:this.floor>.995,floorDown:this.floor<.005,frontGate:this.frontGate,
   estops:Object.fromEntries(panelIds.map(k=>[k,this.panels[k].estop])),enables:this.enables,enablesNeeded:this.enablePanels,
   airGates:this.gates.every(g=>g<.02)?'closed':this.gates.some(g=>g>.05)&&this.panels.backLoad.airGates?'open':'moving',
   exitGate:this.exitGate>.02?'open':this.exitHeld?'held':'released',
   table:this.table.pos<.0005?'ride':this.table.pos>.9995?'storage':'between',tableLocked:this.table.lock>.995,transferEnabled:this.transfer.enabled,
   made:this.made,grips:this.grips.map(k=>k>.98?'closed':k<.02?'open':'moving'),tyres:this.tyreV,chainV:this.chainV,
   chain:this.chainOn,chainTo:Math.abs(this.chainTarget),hold:!!this.liftHeld,
   speed:Math.max(...this.trains.filter(t=>t.phase!=='storage').map(t=>Math.abs(t.v)),0),
   parked:st&&!st.v?this.time-this.parkedAt:null,
   wind:this.sharedWind??8,trains:this.trains.filter(t=>t.phase!=='storage').length,air:this.air??118
  }
 }
 // The chain runs while the ride does. It stops with a train on it as long as
 // the brakes at the end of the course are not clear (the blocks; estimate).
 get aheadClear(){const past=new Set(['course','br1','br1Hold','br2','br2Hold','tableHold']);return !this.trains.some(t=>past.has(t.phase)||t.phase==='stopped'&&past.has(t.resume))}
 get liftHeld(){const t=this.trains.find(t=>t.phase==='lift');return t&&t.s>=marks.lift-1.2&&t.s<marks.lift+2&&!this.aheadClear?t:null}
 get chainTarget(){return this.chainOn&&!this.liftHeld?speeds.chain:0}
 get chainOn(){return this.run&&this.liftRun&&this.supply.ready.lift===1&&this.desk.power&&!this.latched&&!this.estopIn}
 // Any E-stop in: the desk's, the transfer panel's or the rear load
 // attendant's. The LOCKOUT switch at OFF (lockout.js) is in the same circuit.
 get estopIn(){return this.stopPressed||!!this.lockedOff}
 get stopPressed(){return this.desk.estop||this.transfer.estop||!!this.localEstop||panelIds.some(k=>this.panels[k].estop)}
 get estopText(){return this.stopPressed?'E-STOP PRESSED'+(this.desk.estop?'':' · '+this.estopWhere):this.lockedOff?'LOCKOUT SWITCH OFF · '+this.lockedOff:null}
 // Why no drive moves, in a word, for a refusal.
 get stopBlock(){return !this.stopPressed&&this.lockedOff?'LOCKOUT':this.estopIn||this.latched?'E-STOP':null}
 get estopWhere(){return !this.stopPressed&&this.lockedOff?'LOCKOUT':this.desk.estop?'DESK':this.transfer.estop?'TRANSFER PANEL':this.localEstop?fieldPanels[this.localEstop].name:station.panels[panelIds.find(k=>this.panels[k].estop)]?.name+' PANEL'}
 get frontGate(){return this.floor<.005?'open':this.floor>=gateShut-.001?'closed':'moving'}
 // An ENABLE counts only while the restraints are proven: a train standing in
 // the station, unlocked since it arrived, every restraint cycled (seen open
 // since then: the player) and locked again with its lock sensed (MANUAL with
 // the bypass passes the sensors).
 get enablePermit(){
  const st=this.stationTrain,d=this.desk
  return !!st&&!st.v&&this.locked&&!!st.unlocked&&d.power&&!this.estopIn&&!this.latched&&(st.seats.every(proven)||d.bypass&&d.mode==='manual')
 }
 // The dispatched train until it is out of the station block: the ENABLEs and
 // thumbs stay up until then (the player).
 get clearing(){const t=this.trainIn('station');return !!t&&(t.phase==='depart'||t.phase==='entry')&&!this.estopIn&&!this.latched}
 // Held at each panel. A dispatch needs one from every attendant: the two
 // rear ones, and the front load one when somebody works there (the player).
 get enablePanels(){return panelIds.filter(k=>this.crews.some(c=>c.panel===k))}
 get enables(){const ok=this.enablePermit||this.clearing;return Object.fromEntries(panelIds.map(k=>[k,ok&&this.panels[k].made]))}
 get allEnabled(){const en=this.enables;return this.enablePanels.every(k=>en[k])}
 get inhibits(){
  const d=this.desk,st=this.stationTrain,out=[]
  if(!d.power)out.push('CONTROL POWER OFF')
  if(this.estopIn)out.push(this.estopText)
  else if(this.latched)out.push('E-STOP RESET NEEDED')
  if(this.activeFaults.length)out.push(this.activeFaults[0].text)
  if(this.supplyBlock)out.push(this.supplyBlock)
  if(!this.tableHome)out.push(this.table.pos<.0005?'TRANSFER TRACK NOT LOCKED':'TRANSFER TRACK NOT AT RIDE')
  if(!this.run||this.stopping)out.push(this.stopping?'RIDE STOPPING':'RIDE NOT STARTED')
  if(this.local.enabled)out.push('LOCAL PANELS HAVE CONTROL')
  if(d.mode==='transfer')out.push('TRANSFER MODE')
  if(d.bypass&&d.mode==='auto')out.push('MAINT BYPASS ON')
  if(!st)out.push('NO TRAIN IN STATION')
  else{
   const n=st.seats.filter(x=>!x.sensed).length
   if(n&&!this.reopened&&!(d.bypass&&d.mode==='manual'))out.push(n+' HARNESS'+(n>1?'ES':'')+' NOT LOCKED')
   const m=this.locked&&st.unlocked?st.seats.filter(x=>x.sensed&&!x.cycled).length:0
   if(m&&!this.reopened&&!(d.bypass&&d.mode==='manual'))out.push(m+' HARNESS'+(m>1?'ES':'')+' NOT CYCLED')
   // In AUTO the sequence takes the floor away; in MANUAL the operator does.
   if(this.reopened)out.push('HARNESS RELEASED')
   if(d.mode!=='auto'&&this.floor>.005)out.push(this.floor>swingGone?'FLOOR NOT DOWN':'FRONT GATE NOT OPEN')
   if(!(d.bypass&&d.mode==='manual')){
    const en=this.enables
    for(const k of this.enablePanels)if(!en[k])out.push(station.panels[k].name+' NOT ENABLED')
   }
   if(this.panels.backLoad.airGates||this.gates.some(g=>g>.02))out.push('LOADING GATES OPEN')
  }
  if(this.occupied('entry')&&!this.clearing||this.occupied('lift'))out.push('LIFT HILL OCCUPIED')
  else if(this.run&&!this.liftRun)out.push('LIFT STOPPED')
  if((this.sharedWind??0)>windLimit)out.push('HIGH WIND')
  if(this.alarms.length)out.push('ALARM NOT ACKNOWLEDGED')
  return out
 }
 get dispatchReady(){return !this.inhibits.length}
 // The operator's request to advance the waiting train in manual. In transfer
 // the panel beside the transfer section moves trains.
 get canAdvance(){
  const d=this.desk
  if(!this.run||this.stopping||d.mode!=='manual'||this.latched||this.estopIn)return false
  const st=this.stationTrain
  return st?!this.inhibits.length:this.floor<.005&&this.tableHome&&!!this.waiting
 }
 // ---- Desk inputs.
 press(id,on=true){
  const d=this.desk
  if(on)this.touched={id,at:this.time}       // whose hand was where, for the view
  if(id==='dispatchL'||id==='dispatchR'){d[id]=on;if(!on)this.twoHand=0;return true}
  if(id==='hmiEnable'){d.hmiEnable=on;return true}
  if(!on)return false
  if(id==='estop'){this.estop();return true}
  if(!d.power)return this.refuse('CONTROL POWER OFF')
  switch(id){
   case 'estopReset':
    if(this.estopIn)return this.refuse(this.stopPressed?'E-STOP STILL PRESSED'+(d.estop?'':' · '+this.estopWhere):'RESET REFUSED · '+this.estopText)
    if(!this.latched)return false
    this.latched=false;this.record('E-STOP RESET');return true
   case 'rideStart':return this.rideStart()
   case 'rideStop':return this.rideStop('RIDE STOP PRESSED')
   case 'liftStart':
    if(!this.run)return this.refuse('LIFT START REFUSED · RIDE NOT STARTED')
    if(this.liftRun)return false
    this.liftRun=true;this.record('LIFT START');this.event('chainStart');return true
   case 'liftStop':
    if(!this.liftRun)return false
    this.liftRun=false;this.record('LIFT STOP');this.event('chainStop');return true
   case 'lockAll':return this.lockAll()
   case 'unlockAll':return this.unlockAll()
   case 'platformExtend':case 'platformRetract':return this.turn('floor',id==='platformExtend'?1:0)
   case 'ack':return this.acknowledge()
  }
  return false
 }
 // As on Iron Menace's panel (the player): the loose keys are only in it
 // while they are needed, CONTROL POWER's comes out as well, and a switch
 // holds its key while it is ON.
 putKey(id){
  const k=this.desk.keys;if(!(id in k)||k[id]||this.pocketed(id))return false
  this.touched={id,at:this.time};k[id]=true;this.keyAt=this.time;this.event('keyIn');return true
 }
 takeKey(id){
  const k=this.desk.keys;if(!k[id])return false
  if(id==='bypass'&&this.desk.bypass||id==='transferKey'&&this.desk.transferKey||id==='panelPower'&&this.desk.panelKey){this.tell(keyNames[id]+' holds its key while it is ON. Turn it OFF, then take the key out.');return false}
  this.touched={id,at:this.time};k[id]=false;this.event('keyOut');return true
 }
 // The CONTROL POWER key is in the operator's pocket while anybody is out on the
 // track, but for the moment the front gate still has to be opened.
 pocketed(id){
  if(id!=='panelPower'||this.desk.keys[id]||!this.evac||this.gateNeeded&&!this.evac.locked)return false
  this.tell('The key stays in your pocket until everybody is off the track and maintenance has taken their lock off.');return true
 }
 // The simulated operator's hand: the key in, then the turn.
 turnKey(id,value){return this.putKey(id)?false:this.turn(id,value)}
 turn(id,value){
  const d=this.desk
  if(d.keys[id]===false){if(!this.pocketed(id))this.tell(keyNames[id]+' has no key in it. Put the key in first.');return false}
  this.touched={id,at:this.time}
  // The selector without a label, taken for the floor's (REALISM.md): in
  // MANUAL the floor goes where it points.
  if(id==='floor'){
   const to=value??(d.floorSel?0:1);if(d.floorSel!==to){d.floorSel=to;this.event('keyTurn')}
   return d.power&&d.mode!=='auto'?this.moveFloor(to):true
  }
  // UNLOADING GATES: the magnet of the gate at the exit stairs.
  if(id==='unloadGates'){
   const to=value??(d.unload==='hold'?'release':'hold');if(to===d.unload)return false
   d.unload=to;this.event('keyTurn');this.event('exitGate');this.record('UNLOADING GATES '+(to==='hold'?'HELD':'RELEASED'));return true
  }
  if(id==='mode'){
   const next=value??(d.select==='auto'?'manual':'auto');if(next==='transfer')return this.turn('transferKey',true)
   if(next===d.select)return false
   this.stopSequence('MODE CHANGED')
   d.select=next;this.event('keyTurn');this.record('OPERATION MODE '+next.toUpperCase())
   if(next!=='manual'&&this.local.enabled){this.local.enabled=false;this.releasePanel();this.record('LOCAL PANELS DISABLED')}
   return true
  }
  if(id==='transferKey'){
   const on=value??!d.transferKey;if(on===d.transferKey)return false
   const circuit=['depart','entry','lift','course','br1','br1Hold','br2']
   if(on&&this.trains.some(t=>circuit.includes(t.phase)||t.phase==='stopped'&&circuit.includes(t.resume)))return this.refuse('TRANSFER MODE REFUSED · TRAIN ON THE CIRCUIT')
   if(!on&&!this.transferSecure)return this.refuse(this.tableHome?'TRANSFER MODE STAYS ON · TRAIN PART WAY':'TRANSFER MODE STAYS ON · TRACK NOT HOME')
   this.stopSequence('TRANSFER MODE')
   d.transferKey=on;this.transfer.enabled=on;this.releasePanel()
   this.event('keyTurn');this.record('TRANSFER MODE '+(on?'ENABLED':'OFF'));return true
  }
  if(id==='bypass'){d.bypass=value??!d.bypass;this.event('keyTurn');this.record('MAINTENANCE BYPASS '+(d.bypass?'ON':'OFF'),d.bypass);return true}
  if(id==='panelPower'){
   d.panelKey=value??!d.panelKey;this.event('keyTurn')
   if(d.panelKey){if(this.supply.ready.plc===1)this.powerOn();else this.tell('The desk stays dark: the PLC cabinet under the station is off or still starting.')}
   else if(d.power){d.power=false;this.halt('CONTROL POWER OFF',true)}
   return true}
  return false
 }
 refuse(text){this.denied++;this.record(text);this.event('deny');return false}
 record(text,alarm=false){record(this,text,alarm)}
 alarm(text){if(!this.alarms.includes(text))this.alarms.push(text);this.record(text,true);this.event('alarm')}
 acknowledge(){
  const had=this.alarms.length
  this.alarms.length=0
  // A fault whose cause is gone resets with the acknowledge.
  let reset=0
  for(const f of this.faults)if(f.active&&!f.cause()&&!f.needsTech){f.active=false;reset++}
  this.faults=this.faults.filter(f=>f.active)
  if(had||reset)this.record('ACKNOWLEDGE'+(reset?' · '+reset+' RESET':''))
  return !!(had||reset)
 }
 rideStart(){
  const d=this.desk
  if(this.stopBlock)return this.refuse('RIDE START REFUSED · '+this.stopBlock)
  if(this.activeFaults.length)return this.refuse('RIDE START REFUSED · '+this.activeFaults[0].text)
  if(this.alarms.length)return this.refuse('RIDE START REFUSED · ACKNOWLEDGE ALARMS')
  if(this.supplyBlock)return this.refuse('RIDE START REFUSED · '+this.supplyBlock)
  if(this.local.enabled)return this.refuse('RIDE START REFUSED · LOCAL PANELS HAVE CONTROL')
  if(this.run&&!this.stopping)return false
  this.run=true;this.stopping=null
  // The chain runs with the ride in auto; manual starts it with LIFT START.
  this.liftRun=d.mode==='auto'
  for(const t of this.trains)if(t.phase==='stopped'){t.phase=t.resume||'stopped';t.resume=null}
  this.record('RIDE START'+(d.mode!=='auto'?' · '+d.mode.toUpperCase():''))
  this.event('rideStart');if(this.liftRun)this.event('chainStart')
  return true
 }
 // A controlled stop: no new dispatch or advance; moves under way
 // finish at their next stopping point, then the drives shut down.
 rideStop(text){
  if(!this.run)return false
  this.stopping={text,at:this.time}
  this.record(text)
  return true
 }
 estop(){
  const d=this.desk
  if(d.estop){d.estop=false;this.record('E-STOP PULLED OUT');return true}
  d.estop=true;this.halt('E-STOP PRESSED',true);return true
 }
 // Everything stops where it is: brakes close, the chain and tyres stop.
 halt(text,latch){
  if(latch)this.latched=true
  this.run=false;this.liftRun=false;this.stopping=null
  this.desk.dispatchL=this.desk.dispatchR=false;this.sequence=null;this.dropEnables()
  for(const t of this.trains){
   // A train the transfer panel was jogging just stops: it is hold to run.
   if(this.desk.mode==='transfer'){if(t.phase==='advance'||t.phase==='shunt')t.v=0;continue}
   // Nothing on the track can stop a train in the roll or out on the course:
   // it runs on to the lift or to the brakes.
   if(['depart','lift','br2','advance'].includes(t.phase)){t.resume=t.phase;t.phase='stopped'}
  }
  this.record(text,true);this.event('halt');this.event('chainStop')
 }
 lockAll(){
  const t=this.stationTrain
  if(!t)return this.refuse('LOCK REFUSED · NO TRAIN IN STATION')
  if(this.locked){
   // Something was opened again after the lock.
   if(!this.reopened)return false
   this.relock(t.seats.filter(x=>!x.lock));this.record('LOCK ALL HARNESSES');return true
  }
  this.locked=true
  for(const x of t.seats){x.lock=true;x.reopened=false}
  this.record('LOCK ALL HARNESSES');this.event('lock')
  // Restraints locked on a guest still boarding.
  if(this.boardingNow()&&this.role==='operator')noteConduct(this,'restraintEarly','',this.role)
  return true
 }
 unlockAll(){
  const t=this.stationTrain
  if(!t)return this.refuse('UNLOCK REFUSED · NO TRAIN IN STATION')
  if(t.v!==0)return this.refuse('UNLOCK REFUSED · TRAIN MOVING')
  if(this.floor<.995&&!(this.desk.bypass&&this.desk.mode!=='auto'))return this.refuse('UNLOCK REFUSED · FLOOR NOT UP')
  if(!this.locked&&t.seats.every(x=>!x.lock||x.stuck)){
   // Given again, it goes to whatever stayed shut.
   const shut=this.stuckSeats;if(!shut.length)return false
   this.sendRelease(shut);this.record('UNLOCK HARNESSES');this.event('unlock');return true
  }
  // The first release since the train came in: from here every restraint has
  // to be seen open once before it verifies again.
  if(!t.unlocked)for(const x of t.seats)x.cycled=false
  this.locked=false
  for(const x of t.seats){x.checked=false;if(!x.stuck)x.lock=false}
  t.unlocked=true
  this.signalsReset?.()
  this.record('UNLOCK HARNESSES');this.event('unlock')
  return true
 }
 moveFloor(to){
  const t=this.stationTrain
  if(this.floorCmd===to&&Math.abs(this.floor-to)<.005)return false
  if(to===1&&!t)return this.refuse('FLOOR UP REFUSED · NO TRAIN IN STATION')
  // Nobody takes the floor away from under somebody.
  if(to===0&&[this.op,...this.crews,...this.walkers].some(q=>Math.abs(q.z)<station.edge&&q.x>station.rear&&q.x<station.front&&Math.abs((q.y??P)-P)<.5)){this.tell('Somebody is still standing on the floor. Wait until they are off it.');return false}
  if(to===1&&this.trains.some(x=>x.phase==='advance'||x.phase==='depart'))return this.refuse('FLOOR UP REFUSED · TRAIN MOVING')
  if(to===0&&t&&!t.seats.every(proven)&&!(this.desk.bypass&&this.desk.mode!=='auto'))return this.refuse('FLOOR DOWN REFUSED · HARNESSES NOT '+(t.seats.every(x=>x.sensed)?'CYCLED':'LOCKED'))
  if(this.fault('floor')||this.fault('floorDrive'))return this.refuse('FLOOR FAULT')
  if(this.estopIn)return this.refuse('FLOOR REFUSED · '+this.stopBlock)
  if(this.supply.ready.tires<1)return this.refuse('FLOOR REFUSED · DRIVES HAVE NO SUPPLY')
  this.floorCmd=to;this.record('FLOOR '+(to?'UP':'DOWN'));this.event('floor')
  return true
 }
 // AUTO's floor: up whenever a train is parked with no dispatch under way.
 autoFloor(){
  const st=this.stationTrain
  if(this.desk.mode!=='auto'||!this.desk.power||!this.run||this.latched||this.estopIn||!st||st.v||this.sequence)return
  if(this.floorCmd!==1&&!this.fault('floor')&&!this.fault('floorDrive'))this.moveFloor(1)
 }
 // The dispatch sequence (AUTO): floor away, front gate open, train away (the video).
 // Letting go of an ENABLE, or anything else that inhibits a dispatch, stops
 // it before the train moves and the floor comes back (an estimate).
 sequenceStep(){
  const q=this.sequence;if(!q)return
  const t=this.stationTrain,why=this.inhibits[0]
  if(why){this.stopSequence(why);return}
  if(this.floor>.005)return
  this.sequence=null
  // Conduct: the PLC cannot see a missing thumbs up or an open belt.
  this.dispatchChecks?.(t);this.depart(t,'DISPATCH')
 }
 stopSequence(why){
  if(!this.sequence)return
  this.sequence=null;this.record('DISPATCH STOPPED · '+why);this.event('deny')
 }
 depart(t,text){
  t.phase='depart';t.dispatchedAt=this.time;this.locked=true
  if(this.lastDispatch>0)this.lastInterval=this.time-this.lastDispatch
  this.dispatches++;this.firstDispatch??=this.time
  this.record(text);this.event('dispatch')
  this.afterDispatch?.(t)
 }
 // ---- Dispatch: two-hand, both ADVANCE & DISPATCH held together.
 dispatchStep(dt){
  const d=this.desk
  const held=this.twoHand>=.25
  if(d.dispatchL&&d.dispatchR)this.twoHand+=dt;else this.twoHand=0
  if(held||this.twoHand<.25)return
  if(d.mode==='auto')this.dispatch()
  else this.manualAdvance()
 }
 dispatch(){
  const t=this.stationTrain
  if(this.sequence)return false
  if(!this.dispatchReady){this.refuse('DISPATCH REFUSED · '+this.inhibits[0]);return false}
  this.sequence={at:this.time}
  this.record('DISPATCH SEQUENCE');this.event('sequence')
  if(this.floor>.005)this.moveFloor(0)
  return true
 }
 manualAdvance(){
  const d=this.desk
  if(!this.run){this.refuse('ADVANCE REFUSED · RIDE NOT STARTED');return}
  const st=this.stationTrain
  if(st&&d.mode==='manual'){
   const block=this.inhibits.filter(x=>x!=='NOT IN AUTO'&&x!=='MAINT BYPASS ON')
   if(block.length){this.refuse('DISPATCH REFUSED · '+block[0]);return}
   if(d.bypass&&st.seats.some(x=>x.p))noteConduct(this,'bypassRiders','',this.role)
   this.dispatchChecks?.(st)
   this.depart(st,'MANUAL DISPATCH')
   return
  }
  if(d.mode==='transfer'){this.refuse('ADVANCE REFUSED · USE THE TRANSFER PANEL');return}
  const w=this.waiting
  if(w&&!st){
   if(this.floor>.005){this.refuse('ADVANCE REFUSED · FLOOR NOT DOWN');return}
   if(!this.tableHome){this.refuse('ADVANCE REFUSED · TRANSFER TRACK NOT LOCKED');return}
   w.phase='advance';this.record('ADVANCE TO STATION');this.event('advance');return
  }
  if(w&&st){this.refuse('ADVANCE REFUSED · STATION OCCUPIED');return}
  this.refuse('ADVANCE REFUSED · NO TRAIN TO MOVE')
 }
 // ---- PanelView commands, with PANELVIEW ENABLE held: opening or locking the
 // marked row, and the brake test.
 hmi(action){
  const d=this.desk
  if(!d.power||this.time<this.screenBack)return false
  // Touching a row or a seat only marks it.
  const m=/^sel:(\d)(?::(\d))?$/.exec(action)
  if(m){const q={row:+m[1],seat:m[2]==null?null:+m[2]},was=this.sel;this.sel=was&&was.row===q.row&&was.seat===q.seat?null:q;return true}
  if(!d.hmiEnable)return this.refuse('HOLD PANELVIEW ENABLE')
  if(this.stopBlock)return this.refuse(this.stopBlock)
  if(action==='brakeTest')return this.startBrakeTest()
  // The brake and lift panels out on the ride get control, or lose it.
  if(action==='local'){
   const q=this.local;if(q.enabled){q.enabled=false;this.releasePanel();this.record('LOCAL PANELS DISABLED');return true}
   const why=this.localBlock;if(why)return this.refuse('LOCAL PANELS REFUSED · '+why)
   q.enabled=true;this.record('LOCAL PANELS ENABLED');return true
  }
  if(action==='release')return this.releaseSelected()
  if(action==='lock')return this.lockSelected()
  return false
 }
 // ---- Motion.
 tick(dt){
  this.time+=dt;this.stepDt=dt
  this.updateDay?.()
  this.supplyStep(dt)
  this.dispatchStep(dt)
  this.faultStep(dt);this.serviceStep()
  this.air=this.airBase*(1+Math.sin(this.time*.21)*.025)
  // The floor's stroke, then the transfer section's.
  if(this.floor!==this.floorCmd&&!this.estopIn&&this.supply.ready.tires===1){
   const before=this.floor
   this.floor=clamp(this.floor+Math.sign(this.floorCmd-this.floor)*dt/floorTime,0,1)
   if((this.floor===0||this.floor===1)&&before!==this.floor)this.event('floorEnd')
  }
  this.transferStep(dt)
  for(const t of this.trains)this.trainStep(t,dt)
  this.equipmentStep(dt)
  this.blockStep()
  // A controlled stop ends once every train has reached a stopping point.
  if(this.stopping&&!this.trains.some(t=>moving.has(t.phase)&&!this.liftHeld)){
   this.run=false;this.liftRun=false;this.record('RIDE STOPPED · '+this.stopping.text);this.stopping=null;this.event('chainStop')
  }
  this.platformStep?.(dt)
  this.lockStep(dt);this.releaseStep();this.upkeepStep();this.evacTick(dt);this.logStep();this.estopTestStep(dt)
  this.openingStep();this.closingStep();this.fieldStep(dt)
 }
 // Automatic moves between blocks.
 blockStep(){
  const d=this.desk,go=this.run&&!this.stopping&&!this.latched&&!this.estopIn
  this.sequenceStep();this.autoFloor()
  for(const t of this.trains){
   if(t.phase==='br1Hold'&&go&&this.time-t.heldAt>.9&&this.wayOn(t)){t.phase='br2';this.event('brakeOpen')}
   if((t.phase==='br2Hold'||t.phase==='tableHold')&&go&&d.mode==='auto'&&!this.occupied('station')&&this.floor<.005&&this.tableHome){t.phase='advance';this.record('ADVANCE');this.event('advance')}
  }
 }
 trainStep(t,dt){
  const run=this.run&&!this.latched&&!this.estopIn
  const toward=(target,accel)=>{t.v+=clamp(target-t.v,-accel*dt,accel*dt)}
  // Position a train to stop at mark with a deceleration a.
  const stopAt=(mark,vmax,accel,decel)=>{
   const left=mark-t.s
   const cap=Math.sqrt(Math.max(0,2*decel*left))
   toward(Math.min(vmax,cap),Math.max(accel,decel))
   if(left<.03&&t.v<.12){t.s=mark;t.v=0;return true}
   return false
  }
  switch(t.phase){
   case 'depart':{
    if(!run&&!this.stopping){t.v=0;break}
    // The drive tires push it out until enough of it hangs over the edge.
    toward(speeds.launch,.9)
    if(t.s>=freeS){t.v=Math.max(t.v,.9);t.phase='entry';this.event('free')}
    break
   }
   // Through the roll and the turn on its own weight, then up the lift until
   // the chain is the faster of the two.
   case 'entry':{
    t.v+=coast(t)*dt
    if(carS(t.s)[0]>=zones.chain[0]+1&&t.v<=Math.max(this.chainV,.05)){t.phase='lift';t.v=Math.max(0,t.v);this.event('catch');if(!run&&!this.stopping){t.resume='lift';t.phase='stopped'}}
    break
   }
   case 'lift':{
    // The chain pushes and the anti-rollbacks hold; neither keeps a train
    // back once more of it hangs over the top than behind it.
    const free=t.v+coast(t)*dt
    toward(this.chainTarget,this.chainTarget?1.2:5)
    if(t.s>marks.lift&&free>t.v)t.v=free
    if(carS(t.s)[CARS-1]>=chainEnd-.5){t.phase='course';this.event('crest')}
    break
   }
   case 'course':{
    // Nothing but its own weight and drag, all the way round to the brakes.
    t.v=Math.max(2,t.v+coast(t)*dt)
    if(t.s+t.v*dt>=L){t.s+=t.v*dt-L;t.phase='br1';this.event('return');return}
    break
   }
   case 'br1':{
    // The brakes are fail-safe: with the ride stopped they stay shut and hold
    // the train at the end of the run.
    if(this.brakeRun(t,dt)){t.phase='br1Hold';t.heldAt=this.time;this.event('brakeClose');this.record('TRAIN IN SAFETY BRAKE')}
    break
   }
   case 'br2':{
    if(!run&&!this.stopping){toward(0,3);break}
    if(stopAt(marks.br2,speeds.tyre,.24,.55)){t.phase='br2Hold';this.event('brakeClose');this.record('TRAIN WAITING BEHIND STATION')}
    break
   }
   case 'advance':{
    if(this.desk.mode==='transfer'){
     // Jogged from the transfer panel, either way, only while it is held, to
     // the next place a train can stand.
     const dir=this.jog,to=marks[t.to]??t.s,left=dir*(to-t.s)
     if(dir&&left<=0&&t.s!==to){t.to=dir>0?(t.s<marks.table?'table':'station'):t.s>marks.table?'table':'br2';break}
     toward(dir*Math.min(speeds.jog,Math.sqrt(Math.max(0,.7*left))+.03),dir?.5:1.5)
     if(dir&&left<.03){t.v=0;t.s=to;if(t.to==='station')this.arrived(t);else{t.phase=t.to+'Hold';this.record('TRAIN '+(t.to==='table'?'ON TRANSFER TRACK':'IN WAITING POSITION'));this.event('brakeClose')}}
     break
    }
    if(!run&&!this.stopping){toward(0,2.5);break}
    if(stopAt(marks.station,speeds.station,.6,.48))this.arrived(t)
    break
   }
   // Between the transfer section and the storage track beside the brakes,
   // st from 0 to 1: that way it goes backward.
   case 'shunt':{
    const dir=-this.jog,left=(dir>0?1-t.st:t.st)*t.reach
    toward(dir*Math.min(speeds.jog,Math.sqrt(Math.max(0,.7*left))+.03),dir?.5:1.5)
    t.st=clamp(t.st+t.v*dt/t.reach,0,1)
    if(t.st>=1&&t.v>0){t.v=0;t.phase='storage';this.record('TRAIN STORED');this.event('brakeClose')}
    if(t.st<=0&&t.v<0){t.v=0;t.phase='tableHold';t.s=marks.table;this.record('TRAIN ON TRANSFER TRACK');this.event('brakeClose')}
    return
   }
   // The chain's motor brake stops a train on the lift within about half
   // a second; tyre drives and brakes stop it on the flat (rates estimated).
   case 'stopped':{
    // Crept up the hill from the lift panel; backward the chain runs out from
    // under it and the anti-rollbacks hold it.
    if(t.resume==='lift'&&this.chainJog>0){stopAt(marks.lift,speeds.liftJog,.5,.5);break}
    toward(0,t.resume==='lift'||t.resume==='depart'?5:3.5);break
   }
   default:t.v=0
  }
  t.s=Math.min(L,t.s+t.v*dt)
 }
 arrived(t){
  t.phase='station';t.v=0;t.s=marks.station;this.locked=true;t.unlocked=false;t.opened=null;this.parkedAt=this.time;this.sel=null
  this.record('TRAIN IN STATION');this.event('arrive')
  if(t.dispatchedAt>0){
   this.cycles++
   const n=t.seats.filter(x=>x.p).length
   this.riders+=n;this.tally(n)
  }
  this.arrivedPlatform?.(t)
 }
}
Object.defineProperties(Hydra.prototype,Object.getOwnPropertyDescriptors(equipmentMethods))
for(const m of [platformMethods,guestMethods,faultMethods,walkMethods,evacMethods,dutyMethods,powerMethods,lockMethods,dayMethods,releaseMethods,upkeepMethods,ioMethods])Object.defineProperties(Hydra.prototype,Object.getOwnPropertyDescriptors(m))
