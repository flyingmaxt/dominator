// Iron Menace: the ride and its control system. DOM-free; the platform's
// guests and crew are mixed in from platform.js.
//
// What the desk and PLC do follows the photographed panel's labels: CONTROL
// POWER, OPERATION MODE (AUTO, MANUAL, TRANSFER), MAINTENANCE BYPASS,
// PLATFORM EXTEND and RETRACT, ACKNOWLEDGE, two guarded ADVANCE & DISPATCH
// buttons with a lamp over each, LOCK ALL and UNLOCK ALL RESTRAINTS, HMI
// ENABLE, E-STOP, E-STOP RESET, DROP START (green lens; the photo hides the
// end of the label), LIFT START and STOP, RIDE START and STOP. How each one
// behaves, the block layout and every timing are a reconstruction from how
// two-train B&M dive coasters are generally described, not Iron Menace's
// program (see REALISM.md).
//
// On the platform (the player): a wall panel in each corner with an E-stop, a
// STATION STOP and a large green illuminated 800T mushroom, the ENABLE; the
// back load panel's fourth operator is the AIR GATES selector for the row
// corrals. Any E-stop holds the ride like the desk's. The ENABLEs flash only
// once every restraint is sensed locked and are held down, not latched; with
// all four held (the rear two with a crew of two) ADVANCE & DISPATCH flashes, and holding both starts
// the dispatch sequence. In AUTO the floor and front gate work by
// themselves: up when a train parks, away as the first part of the dispatch
// sequence. In MANUAL the operator works them with PLATFORM EXTEND and
// RETRACT. The PLC senses the front gate, the enables, the air gates
// and every E-stop; the train check screen on the back unload wall shows the
// interval and each seat's lock.
import {record} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {P,L,marks,zones,chainOut,blocks,carS,carHalf,wrap,dropFoot,speeds,g,slope,drag,CARS,SEATS} from './track.js'
import {installPlatform,platformMethods,station,panelIds} from './platform.js'
import {installEquipment,equipmentMethods,storeTravel} from './equipment.js'
import {guestMethods,emptyStop,proven} from './guests.js'
import {walkMethods} from './walk.js'
import {faultMethods} from './faults.js'
import {evacMethods,evacZone} from './evac.js'
import {installRelease,releaseMethods} from './release.js'
import {installUpkeep,upkeepMethods} from './upkeep.js'
import {dutyMethods,installDuty} from './duty.js'
import {installPower,powerMethods} from './power.js'
import {installLockout,lockMethods} from './lockout.js'
import {installDay,dayMethods} from './openclose.js'
export {station,panelIds}
export const ROWS=CARS
export const holdTime=3          // shp.com: "Three-Second Hold"
// The front of the platform (the player; Wikipedia, Dive Coaster): a two-leaf
// gate across the track in front of the front row, and a floor leaf from
// each side meeting over the middle of the track. Retracting, each leaf's
// outer edge drops below the concrete, the leaf slides out under it, then the
// gate opens; extending is the reverse. floor runs 0 (gate open, leaves under
// the concrete) to 1 (floor flat, gate shut). The order and the times come
// from the two front-row videos: the edges drop in the first 0.7 s, the leaves
// slide from 1.0 to 3.2 s, the gate swings (and creaks) from 1.4 to 5.6 s and
// the train rolls about 7 s after the start.
export const floorTime=6.6
const keyNames={mode:'OPERATION MODE',bypass:'MAINTENANCE BYPASS',panelPower:'PANEL POWER'}
const foldEnd=.9,slideEnd=.85,gateShut=.79,gateOpen=.15
export const slideGone=.51      // the leaves are under the concrete below this
export function floorParts(f){
 const k=(a,b)=>Math.max(0,Math.min(1,(f-a)/(b-a)))
 return {gate:k(gateOpen,gateShut),slide:k(slideGone,slideEnd),fold:k(foldEnd,1)}
}
export const restraintTime=1.1   // vest travel when released (estimate)
export const windLimit=35        // mph, dispatch inhibited above (estimate)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// Phases a train can be in. 'stopped' remembers where it stopped.
const coast=t=>-g*slope(t.s)-drag.roll-drag.air*t.v*t.v
// The circuit is closed: a car behind the start of the brake run is still on
// the course.
const onBlock=(t,b)=>carS(t.s).some(c=>{c=wrap(c);return c>=b.from-carHalf&&c<b.to+carHalf||b.from===0&&c>=L-carHalf})
const moving=new Set(['depart','lift','crest','drop','course','br1','br2','advance'])

export class IronMenace{
 constructor({role='operator',faultRate=0,issueRate=0,testCycles=0,attendants=4,seed}={}){
  this.role=role;this.faultRate=faultRate;this.issueRate=issueRate;this.testCycles=testCycles
  this.attendants=attendants          // four, one a corner, or two at the rear panels
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.cycles=0;this.riders=0;this.dispatches=0;this.firstDispatch=null;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={busyIntervals:[],served:0,wait:0}
  this.seedValue=(seed??(Math.random()*4294967296))>>>0
  this.desk={power:true,panelKey:true,mode:'auto',bypass:false,estop:false,dispatchL:false,dispatchR:false,hmiEnable:false,page:0,
   keys:{mode:false,bypass:false,panelPower:true}}   // which keys stand in their switches
  this.boothLight=true
  this.latched=false;this.run=false;this.liftRun=false;this.stopping=null
  // A shift starts with the floor up in front of the train in the station and
  // every restraint on the waiting train closed (the player).
  this.floor=1;this.floorCmd=1        // front floor: 0 retracted, 1 extended
  this.faults=[];this.alarms=[]       // alarms: unacknowledged messages
  this.locked=true                    // restraint lock command (station)
  this.twoHand=0;this.lastDispatch=-1e9;this.parkedAt=0
  this.sel=null                       // the HMI's selected row or seat {row,seat}
  this.airBase=this.airTarget=118;this.stepDt=0
  this.gremlins={lamps:{},gate:null,camera:null};this.screenBack=0
  this.dropped=[];this.over=null;this.stationHold=null;this.notice=null
  this.sequence=null                  // AUTO's dispatch sequence, once started
  this.trains=[0,1].map(i=>({id:i,s:marks.station,v:0,phase:'station',heldAt:0,resume:null,seats:this.emptySeats(),loaded:false,dispatchedAt:-1e9,timeAway:0}))
  // One train waits on the transfer section, right behind the station.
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
   if(t.phase==='shunt')return id==='br2'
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
 get holding(){return this.trains.find(t=>t.phase==='hold')||null}
 // The chain running fast to let the held train go, until it is off the chain.
 get releasing(){return this.trains.find(t=>t.phase==='drop'&&t.s<chainOut)||null}
 get waiting(){return this.trains.find(t=>t.phase==='br2Hold')||null}
 get activeFaults(){return this.faults.filter(f=>f.active)}
 // ---- What the PLC senses (the HMI shows only these).
 get sensed(){
  const st=this.stationTrain
  return {
   blocks:Object.fromEntries(blocks.map(b=>[b.id,this.occupied(b.id)])),
   locks:st?st.seats.map(x=>x.sensed):null,cycled:st?st.seats.map(x=>x.cycled):null,open:st?st.seats.map(x=>!x.lock):null,
   floorUp:this.floor>.995,floorDown:this.floor<.005,frontGate:this.frontGate,
   estops:Object.fromEntries(panelIds.map(k=>[k,this.panels[k].estop])),enables:this.enables,enablesNeeded:this.enablePanels,
   airGates:this.gates.every(g=>g<.02)?'closed':this.gates.every(g=>g>.98)?'open':'moving',
   table:this.table.pos<.0005?'ride':this.table.pos>.9995?'storage':'between',tableLocked:this.table.lock>.995,transferEnabled:this.transfer.enabled,
   made:this.made,fins:this.fins.map(f=>f>.98?'up':f<.02?'down':'moving'),grips:this.grips.map(k=>k>.98?'closed':k<.02?'open':'moving'),tyres:this.tyreV,chainV:this.chainV,
   chain:this.chainOn,chainTo:Math.abs(this.chainTarget),chainIdle:this.chainOn&&!this.holding&&!this.releasing&&this.chainTarget<=speeds.idle&&this.chainV<=speeds.idle*1.2,hold:this.holding?'held':this.releasing?'release':'clear',
   speed:Math.max(...this.trains.filter(t=>t.phase!=='storage').map(t=>Math.abs(t.v)),0),
   parked:st&&!st.v?this.time-this.parkedAt:null,
   wind:this.sharedWind??8,trains:this.trains.filter(t=>t.phase!=='storage').length,air:this.air??118
  }
 }
 // The lift's drive has a variable speed (the player): the chain only creeps
 // while the lift is empty, comes up to speed for a train that has left the
 // station and slows again as the train goes over the top. There is no brake
 // up there: the same chain stops with the train on it, its front row over the
 // edge, then runs fast until the train is off its end, and idles again (the
 // player; one chain in their second video, 36 to 45 s).
 get liftCalled(){return this.trains.some(t=>['depart','lift'].includes(t.phase)||t.phase==='stopped'&&['depart','lift'].includes(t.resume))}
 get chainTarget(){
  if(!this.chainOn)return this.crestJog*speeds.liftJog
  if(this.holding)return 0
  if(this.releasing)return speeds.release
  const over=this.trains.find(t=>t.phase==='crest')
  return this.liftCalled?speeds.chain:over?Math.max(speeds.idle,over.v):speeds.idle
 }
 get chainOn(){return this.run&&this.liftRun&&!this.crest.isolated&&this.supply.ready.lift===1&&this.desk.power&&!this.latched&&!this.estopIn&&!(this.stationHold&&this.trainIn('station')?.phase==='lift')}
 // Any E-stop in: the desk's, the transfer panel's, the lift panel's or one of
 // the four on the station walls. A LOCKOUT switch at OFF (lockout.js) is in
 // the same circuit.
 get estopIn(){return this.stopPressed||!!this.lockedOff}
 get stopPressed(){return this.desk.estop||this.transfer.estop||this.crest.estop||panelIds.some(k=>this.panels[k].estop)}
 get estopText(){return this.stopPressed?'E-STOP PRESSED'+(this.desk.estop?'':' · '+this.estopWhere):this.lockedOff?'LOCKOUT SWITCH OFF · '+this.lockedOff:null}
 // Why no drive moves, in a word, for a refusal.
 get stopBlock(){return !this.stopPressed&&this.lockedOff?'LOCKOUT':this.estopIn||this.latched?'E-STOP':null}
 get estopWhere(){return !this.stopPressed&&this.lockedOff?'LOCKOUT':this.desk.estop?'DESK':this.transfer.estop?'TRANSFER PANEL':this.crest.estop?'LIFT PANEL':station.panels[panelIds.find(k=>this.panels[k].estop)]?.name+' PANEL'}
 get frontGate(){return this.floor<.005?'open':this.floor>=gateShut-.001?'closed':'moving'}
 // An ENABLE counts only while the restraints are proven: a train standing in
 // the station, unlocked since it arrived, every restraint cycled (seen open
 // since then: the player) and locked again with its lock sensed (MANUAL with
 // the bypass passes the sensors).
 get enablePermit(){
  const st=this.stationTrain,d=this.desk
  return !!st&&!st.v&&this.locked&&!!st.unlocked&&d.power&&!this.estopIn&&!this.latched&&!this.stationHold&&(st.seats.every(proven)||d.bypass&&d.mode==='manual')
 }
 // The dispatched train until it is out of the station block: the ENABLEs and
 // thumbs stay up until then (the player).
 get clearing(){const t=this.trainIn('station');return !!t&&(t.phase==='depart'||t.phase==='lift')&&!this.estopIn&&!this.latched&&!this.stationHold}
 // Held at each panel. A dispatch needs all four, or with two attendants
 // the two rear ones (the player).
 get enablePanels(){return panelIds.filter(k=>this.crews.some(c=>c.panel===k))}
 get enables(){const ok=this.enablePermit||this.clearing;return Object.fromEntries(panelIds.map(k=>[k,ok&&this.panels[k].made]))}
 get allEnabled(){const en=this.enables;return this.enablePanels.every(k=>en[k])}
 get inhibits(){
  const d=this.desk,st=this.stationTrain,out=[]
  if(!d.power)out.push('CONTROL POWER OFF')
  if(this.estopIn)out.push(this.estopText)
  else if(this.latched)out.push('E-STOP RESET NEEDED')
  if(this.stationHold)out.push(this.stationStopIn?'STATION STOP · '+station.panels[this.stationStopIn].name+' PANEL':'STATION STOP · RIDE START TO RESTART')
  if(this.activeFaults.length)out.push(this.activeFaults[0].text)
  if(this.supplyBlock)out.push(this.supplyBlock)
  if(!this.tableHome)out.push(this.table.pos<.0005?'TRANSFER TRACK NOT LOCKED':'TRANSFER TRACK NOT AT RIDE')
  if(!this.run||this.stopping)out.push(this.stopping?'RIDE STOPPING':'RIDE NOT STARTED')
  if(d.mode==='transfer')out.push('TRANSFER MODE')
  if(this.crest.enabled)out.push('LIFT PANEL HAS CONTROL')
  if(this.crest.isolated)out.push('LIFT DRIVES ISOLATED')
  if(d.bypass&&d.mode==='auto')out.push('MAINT BYPASS ON')
  if(!st)out.push('NO TRAIN IN STATION')
  else{
   const n=st.seats.filter(x=>!x.sensed).length
   if(n&&!this.reopened&&!(d.bypass&&d.mode==='manual'))out.push(n+' RESTRAINT'+(n>1?'S':'')+' NOT LOCKED')
   const m=this.locked&&st.unlocked?st.seats.filter(x=>x.sensed&&!x.cycled).length:0
   if(m&&!this.reopened&&!(d.bypass&&d.mode==='manual'))out.push(m+' RESTRAINT'+(m>1?'S':'')+' NOT CYCLED')
   // In AUTO the sequence takes the floor away; in MANUAL the operator does.
   if(this.reopened)out.push('RESTRAINT RELEASED')
   if(d.mode!=='auto'&&this.floor>.005)out.push(this.floor>slideGone?'PLATFORM NOT RETRACTED':'FRONT GATE NOT OPEN')
   if(!(d.bypass&&d.mode==='manual')){
    const en=this.enables
    for(const k of this.enablePanels)if(!en[k])out.push(station.panels[k].name+' NOT ENABLED')
   }
   if(this.panels.backLoad.airGates||this.gates.some(g=>g>.02))out.push('AIR GATES OPEN')
  }
  if(this.occupied('lift')||this.occupied('hold'))out.push('LIFT OCCUPIED')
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
  if(!this.run||this.stopping||d.mode!=='manual'||this.latched||this.estopIn||this.stationHold)return false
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
   case 'dropStart':return this.dropStart()
   case 'lockAll':return this.lockAll()
   case 'unlockAll':return this.unlockAll()
   case 'platformExtend':case 'platformRetract':
    if(d.mode==='auto')return this.refuse('PLATFORM IN AUTO · MANUAL TO MOVE IT')
    return this.moveFloor(id==='platformExtend'?1:0)
   case 'ack':return this.acknowledge()
  }
  return false
 }
 // The keys of OPERATION MODE and MAINTENANCE BYPASS are only in the panel
 // while they are needed; PANEL POWER's comes out as well (the player). It
 // and the bypass key are held while they are ON.
 putKey(id){
  const k=this.desk.keys;if(!(id in k)||k[id]||this.pocketed(id))return false
  this.touched={id,at:this.time};k[id]=true;this.keyAt=this.time;this.event('keyIn');return true
 }
 takeKey(id){
  const k=this.desk.keys;if(!k[id])return false
  if(id==='bypass'&&this.desk.bypass||id==='panelPower'&&this.desk.panelKey){this.tell(keyNames[id]+' holds its key while it is ON. Turn it OFF, then take the key out.');return false}
  this.touched={id,at:this.time};k[id]=false;this.event('keyOut');return true
 }
 // The PANEL POWER key is in the operator's pocket while anybody is out on the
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
  if(id==='mode'){
   const next=value??{auto:'manual',manual:'transfer',transfer:'auto'}[d.mode]
   if(next===d.mode)return false
   const circuit=['depart','lift','crest','hold','drop','course','br1','br2']
   if(next==='transfer'&&this.trains.some(t=>circuit.includes(t.phase)||t.phase==='stopped'&&circuit.includes(t.resume))){
    return this.refuse('TRANSFER REFUSED · TRAIN ON THE CIRCUIT')
   }
   if(d.mode==='transfer'&&!this.transferSecure)return this.refuse(this.tableHome?'MODE CHANGE REFUSED · TRAIN PART WAY':'MODE CHANGE REFUSED · TRANSFER TRACK NOT HOME')
   this.transfer.enabled=this.crest.enabled=false
   this.stopSequence('MODE CHANGED')
   d.mode=next;this.event('keyTurn');this.record('MODE '+next.toUpperCase());return true
  }
  if(id==='bypass'){d.bypass=value??!d.bypass;this.event('keyTurn');this.record('MAINTENANCE BYPASS '+(d.bypass?'ON':'OFF'),d.bypass);return true}
  if(id==='panelPower'){
   d.panelKey=value??!d.panelKey;this.event('keyTurn')
   if(d.panelKey){if(this.supply.ready.plc===1)this.powerOn();else this.tell('The desk stays dark: the PLC cabinet under the station is off or still starting.')}
   else if(d.power){d.power=false;this.halt('PANEL POWER OFF',true)}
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
  if(this.crest.enabled)return this.refuse('RIDE START REFUSED · LIFT PANEL HAS CONTROL')
  if(this.crest.isolated)return this.refuse('RIDE START REFUSED · LIFT DRIVES ISOLATED')
  if(this.stationStopIn)return this.refuse('RIDE START REFUSED · STATION STOP IN')
  if(this.supplyBlock)return this.refuse('RIDE START REFUSED · '+this.supplyBlock)
  const held=this.stationHold;this.stationHold=null
  if(this.run&&!this.stopping){if(held){this.record('STATION RESTART');this.event('rideStart')}return !!held}
  this.run=true;this.stopping=null
  // The chain runs with the ride in auto; manual starts it with LIFT START.
  this.liftRun=d.mode==='auto'
  for(const t of this.trains)if(t.phase==='stopped'){t.phase=t.resume||'stopped';t.resume=null;if(t.phase==='hold')t.heldAt=this.time}
  this.record('RIDE START'+(d.mode!=='auto'?' · '+d.mode.toUpperCase():''))
  this.event('rideStart');if(this.liftRun)this.event('chainStart')
  return true
 }
 // A controlled stop: no new dispatch, advance or drop; moves under way
 // finish at their next stopping point, then the drives shut down.
 rideStop(text){
  if(!this.run)return false
  this.stopping={text,at:this.time}
  this.record(text)
  return true
 }
 // STATION STOP, one on each attendant panel: whatever moves in the station
 // holds where it is, a train rolling in or out and the front floor, and a
 // dispatch under way is dropped. Trains out on the course run on to their
 // own stops. The head stays in until it is pulled out, like an E-stop's;
 // then ACKNOWLEDGE and RIDE START let the station go again (what it stops is
 // what its name says; the reset is an assumption).
 stationStop(id){
  const q=this.panels[id],name=station.panels[id].name+' PANEL'
  if(q.stop){q.stop=false;this.record('STATION STOP PULLED OUT · '+name);return true}
  q.stop=true
  if(!this.stationHold){this.stationHold={id,name,at:this.time};this.stopSequence('STATION STOP')}
  this.dropEnables();this.alarm('STATION STOP · '+name);return true
 }
 get stationStopIn(){return panelIds.find(k=>this.panels[k].stop)}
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
   if(['depart','lift','crest','br2','advance'].includes(t.phase)){t.resume=t.phase;t.phase='stopped'}
   // Caught by the chain again while it was being let go.
   if(t.phase==='drop'&&t.s<chainOut){t.resume='hold';t.phase='stopped'}
  }
  this.record(text,true);this.event('halt');this.event('chainStop')
 }
 dropStart(){
  const t=this.holding
  if(!t)return false
  if(this.desk.mode==='auto')return this.refuse('DROP START · AUTO RELEASES THE HOLD')
  if(!this.run)return this.refuse('DROP START REFUSED · RIDE NOT STARTED')
  if(this.stopping)return this.refuse('DROP START REFUSED · RIDE STOPPING')
  if(this.occupied('course')||this.occupied('br1'))return this.refuse('DROP START REFUSED · COURSE OCCUPIED')
  if(!this.chainOn)return this.refuse('DROP START REFUSED · LIFT NOT STARTED')
  this.release(t);return true
 }
 release(t){
  if(this.fault('hold')){this.refuse('LIFT MOTOR BRAKE NOT OPEN');return}
  t.phase='drop';this.record('CHAIN RELEASE · DROP');this.event('chainRelease');this.event('drop')
 }
 lockAll(){
  const t=this.stationTrain
  if(!t)return this.refuse('LOCK REFUSED · NO TRAIN IN STATION')
  if(this.locked){
   // Something was opened again after the lock.
   if(!this.reopened)return false
   this.relock(t.seats.filter(x=>!x.lock));this.record('LOCK ALL RESTRAINTS');return true
  }
  this.locked=true
  for(const x of t.seats){x.lock=true;x.reopened=false}
  this.record('LOCK ALL RESTRAINTS');this.event('lock')
  // Restraints locked on a guest still boarding.
  if(this.boardingNow()&&this.role==='operator')noteConduct(this,'restraintEarly','',this.role)
  return true
 }
 unlockAll(){
  const t=this.stationTrain
  if(!t)return this.refuse('UNLOCK REFUSED · NO TRAIN IN STATION')
  if(t.v!==0)return this.refuse('UNLOCK REFUSED · TRAIN MOVING')
  if(this.floor<.995&&!(this.desk.bypass&&this.desk.mode!=='auto'))return this.refuse('UNLOCK REFUSED · PLATFORM NOT EXTENDED')
  if(!this.locked&&t.seats.every(x=>!x.lock||x.stuck)){
   // Given again, it goes to whatever stayed shut.
   const shut=this.stuckSeats;if(!shut.length)return false
   this.sendRelease(shut);this.record('UNLOCK ALL RESTRAINTS');this.event('unlock');return true
  }
  // The first release since the train came in: from here every restraint has
  // to be seen open once before it verifies again.
  if(!t.unlocked)for(const x of t.seats)x.cycled=false
  this.locked=false
  for(const x of t.seats){x.checked=false;if(!x.stuck)x.lock=false}
  t.unlocked=true
  this.signalsReset?.()
  this.record('UNLOCK ALL RESTRAINTS');this.event('unlock')
  return true
 }
 moveFloor(to){
  const t=this.stationTrain
  if(this.floorCmd===to&&Math.abs(this.floor-to)<.005)return false
  if(to===1&&!t)return this.refuse('EXTEND REFUSED · NO TRAIN IN STATION')
  // Nobody shuts the gate on somebody who is still out in front of it.
  if(to===1&&[this.op,...this.crews,...this.walkers].some(q=>evacZone(q)===1)){this.tell('Somebody is still out in front of the front gate. Wait until they are back on the platform.');return false}
  if(to===1&&this.trains.some(x=>x.phase==='advance'||x.phase==='depart'))return this.refuse('EXTEND REFUSED · TRAIN MOVING')
  if(to===0&&t&&!t.seats.every(proven)&&!(this.desk.bypass&&this.desk.mode!=='auto'))return this.refuse('RETRACT REFUSED · RESTRAINTS NOT '+(t.seats.every(x=>x.sensed)?'CYCLED':'LOCKED'))
  if(this.fault('floor')||this.fault('floorDrive'))return this.refuse('PLATFORM FAULT')
  if(this.estopIn)return this.refuse('PLATFORM REFUSED · '+this.stopBlock)
  if(this.supply.ready.tires<1)return this.refuse('PLATFORM REFUSED · DRIVES HAVE NO SUPPLY')
  if(this.stationHold)return this.refuse('PLATFORM REFUSED · STATION STOP')
  this.floorCmd=to;this.record('PLATFORM '+(to?'EXTEND':'RETRACT'));this.event('floor')
  return true
 }
 // AUTO's floor: up whenever a train is parked with no dispatch under way.
 autoFloor(){
  const st=this.stationTrain
  if(this.desk.mode!=='auto'||!this.desk.power||!this.run||this.latched||this.estopIn||this.stationHold||!st||st.v||this.sequence)return
  if(this.floorCmd!==1&&!this.fault('floor')&&!this.fault('floorDrive'))this.moveFloor(1)
 }
 // The dispatch sequence (AUTO): floor away, front gate open, train away.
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
   if(this.floor>.005){this.refuse('ADVANCE REFUSED · PLATFORM NOT RETRACTED');return}
   if(!this.tableHome){this.refuse('ADVANCE REFUSED · TRANSFER TRACK NOT LOCKED');return}
   w.phase='advance';this.record('ADVANCE TO STATION');this.event('advance');return
  }
  if(w&&st){this.refuse('ADVANCE REFUSED · STATION OCCUPIED');return}
  this.refuse('ADVANCE REFUSED · NO TRAIN TO MOVE')
 }
 // ---- HMI commands, with HMI ENABLE held: opening or locking the marked
 // row or seat, handing the transfer section to its own panel and taking it back.
 hmi(action){
  const d=this.desk
  if(!d.power||this.time<this.screenBack)return false
  // Touching a row or a seat only marks it.
  const m=/^sel:(\d)(?::(\d))?$/.exec(action)
  if(m){const q={row:+m[1],seat:m[2]==null?null:+m[2]},was=this.sel;this.sel=was&&was.row===q.row&&was.seat===q.seat?null:q;return true}
  if(!d.hmiEnable)return this.refuse('HOLD HMI ENABLE')
  if(action==='liftOn'){
   if(this.crest.enabled)return false
   const why=this.liftPanelBlock;if(why)return this.refuse('LIFT PANEL REFUSED · '+why)
   this.crest.enabled=true;this.record('LIFT PANEL ENABLED');return true
  }
  if(action==='liftOff'){if(!this.crest.enabled)return false;this.crest.enabled=false;this.record('LIFT PANEL DISABLED');return true}
  if(d.mode!=='transfer'&&!['release','lock','brakeTest'].includes(action))return this.refuse('NOT IN TRANSFER')
  if(this.stopBlock)return this.refuse(this.stopBlock)
  if(action==='brakeTest')return this.startBrakeTest()
  if(action==='release')return this.releaseSelected()
  if(action==='lock')return this.lockSelected()
  if(action==='panelEnable'){if(this.transfer.enabled)return false;this.transfer.enabled=true;this.record('TRANSFER PANEL ENABLED');return true}
  if(action==='panelDisable'){if(!this.transfer.enabled)return false;this.transfer.enabled=false;this.record('TRANSFER PANEL DISABLED');return true}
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
  // Front floor and transfer table strokes.
  if(this.floor!==this.floorCmd&&!this.estopIn&&!this.stationHold&&this.supply.ready.tires===1){
   const before=this.floor
   this.floor=clamp(this.floor+Math.sign(this.floorCmd-this.floor)*dt/floorTime,0,1)
   if((this.floor===0||this.floor===1)&&before!==this.floor)this.event('floorEnd')
  }
  this.transferStep(dt)
  for(const t of this.trains)this.trainStep(t,dt)
  this.equipmentStep(dt)
  this.blockStep()
  // A controlled stop ends once every train has reached a stopping point.
  if(this.stopping&&!this.trains.some(t=>moving.has(t.phase)&&!this.heldHere(t))){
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
  const h=this.holding
  if(h&&this.chainOn&&go&&d.mode==='auto'&&this.time-h.heldAt>=holdTime&&!this.occupied('course')&&!this.occupied('br1'))this.release(h)
  for(const t of this.trains){
   if(t.phase==='br1Hold'&&go&&this.wayOn(t)){t.phase='br2';this.event('brakeOpen')}
   if(t.phase==='br2Hold'&&go&&d.mode==='auto'&&!this.stationHold&&!this.occupied('station')&&this.floor<.005&&this.tableHome){t.phase='advance';this.record('ADVANCE');this.event('advance')}
  }
 }
 // Held in the station by a STATION STOP.
 heldHere(t){return !!this.stationHold&&(t.phase==='advance'||t.phase==='depart'||t.phase==='lift'&&t===this.trainIn('station'))}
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
    if(this.stationHold){toward(0,2.5);break}
    // The drive tyres push it out until the front car reaches the chain.
    toward(speeds.launch,.9)
    if(carS(t.s)[0]>=zones.chain[0]+.2){t.phase='lift';this.event('catch')}
    break
   }
   case 'lift':{
    toward(this.chainOn?speeds.chain:0,this.chainOn?1.2:6)
    if(t.s>=zones.chain[1]){t.phase='crest';this.event('crest')}
    break
   }
   case 'crest':{
    // Still on the chain, which slows and stops with it.
    if(!this.chainOn){toward(0,7);break}
    if(stopAt(marks.hold,speeds.crest,.9,.9))this.held(t)
    break
   }
   case 'drop':{
    // The chain runs away with it as far as the chain goes, then it falls.
    if(t.s<chainOut)toward(this.chainOn?speeds.release:0,this.chainOn?4.5:7)
    else t.v+=coast(t)*dt
    if(t.s>=dropFoot){t.phase='course';this.event('course')}
    break
   }
   case 'course':{
    // Nothing but its own weight and drag, all the way round to the brakes.
    t.v=Math.max(2,t.v+coast(t)*dt)
    if(t.s+t.v*dt>=L){t.s+=t.v*dt-L;t.phase='br1';this.event('return');return}
    break
   }
   case 'br1':{
    // The brakes are fail-safe: with the ride stopped the fins stay up and
    // the clamps hold the train at the end of the run.
    if(this.brakeRun(t,dt)){t.phase='br1Hold';this.event('brakeClose');this.record('TRAIN ON BRAKE RUN')}
    else if(t.s>=marks.br1&&this.wayOn(t))t.phase='br2'
    break
   }
   case 'br2':{
    if(!run&&!this.stopping){toward(0,3);break}
    if(stopAt(marks.br2,speeds.tyre,.6,.35)){t.phase='br2Hold';this.event('brakeClose');this.record('TRAIN ON TRANSFER TRACK')}
    break
   }
   case 'advance':{
    if(this.desk.mode==='transfer'){
     // Jogged from the transfer panel, either way, only while it is held.
     const dir=this.jog,left=dir>0?marks.station-t.s:t.s-marks.br2
     toward(dir*Math.min(speeds.jog,Math.sqrt(Math.max(0,.7*left))+.03),dir?.5:1.5)
     if(dir>0&&left<.03){t.v=0;t.s=marks.station;this.arrived(t)}
     else if(dir<0&&left<.03){t.v=0;t.s=marks.br2;t.phase='br2Hold';this.record('TRAIN ON TRANSFER TRACK');this.event('brakeClose')}
     break
    }
    if(!run&&!this.stopping||this.stationHold){toward(0,2.5);break}
    if(stopAt(marks.station,speeds.station,.8,.45))this.arrived(t)
    break
   }
   // Between the transfer section and the storage track in the bay.
   case 'shunt':{
    const dir=this.jog,left=(dir>0?1-t.st:t.st)*storeTravel
    toward(dir*Math.min(speeds.jog,Math.sqrt(Math.max(0,.7*left))+.03),dir?.5:1.5)
    t.st=clamp(t.st+t.v*dt/storeTravel,0,1)
    if(t.st>=1&&t.v>0){t.v=0;t.phase='storage';this.record('TRAIN STORED');this.event('brakeClose')}
    if(t.st<=0&&t.v<0){t.v=0;t.phase='br2Hold';t.s=marks.br2;this.record('TRAIN ON TRANSFER TRACK');this.event('brakeClose')}
    return
   }
   // The chain's motor brake stops a train on the lift within about half
   // a second; tyre drives and brakes stop it on the flat (rates estimated).
   case 'stopped':{
    // Crept up the hill from the lift panel, as far as the edge.
    if(this.crestJog>0&&(t.resume==='lift'||t.resume==='crest')){
     if(t.resume==='lift'&&t.s>=zones.chain[1])t.resume='crest'
     if(stopAt(marks.hold,speeds.liftJog,.5,.5))this.held(t)
     break
    }
    toward(0,['lift','depart','crest','hold'].includes(t.resume)?7:3.5);break
   }
   default:t.v=0
  }
  t.s=Math.min(L,t.s+t.v*dt)
 }
 held(t){t.phase='hold';t.resume=null;t.heldAt=this.time;this.record('TRAIN HELD AT THE EDGE · CHAIN STOPPED');this.event('hold')}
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
Object.defineProperties(IronMenace.prototype,Object.getOwnPropertyDescriptors(equipmentMethods))
for(const m of [platformMethods,guestMethods,faultMethods,walkMethods,evacMethods,dutyMethods,powerMethods,lockMethods,dayMethods,releaseMethods,upkeepMethods])Object.defineProperties(IronMenace.prototype,Object.getOwnPropertyDescriptors(m))
