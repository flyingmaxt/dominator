// Superman: Ultimate Flight: the ride and its control system. DOM-free; the
// platform's guests and crew are mixed in from platform.js.
//
// How the ride works is in the operators' video and their forum posts about
// the sister rides from the same maker, with the same control system: guests
// sit down upright; LATCH HARNESS for all rows, the attendants check every
// seat, and the operator holds a row's button and presses LOCK HARNESS as
// soon as that row has been checked; every attendant holds an ENABLE, the
// operator presses ADVANCE DISPATCH, the floor drops and the machine beside
// the track (the SAM, "swing arm mechanism") swings all seats up to the
// flying position: a long beam on either side, a channel in which a roller of
// every car runs, goes down and turns the cars' arms with it (seen in the
// player's off-ride video, where it stands some 40 cm lower with the seats
// up). Pins come out of the train and hold them there, and the train leaves,
// its rollers running out of the channels' open ends. Coming home the train
// parks, still flying, with its rollers in the channels; the pins draw in, the
// beams go up and bring the seats down with ENABLE held, and the floor
// comes up.
//
// From the off-ride video of this ride: a train moves about 8.5 s after the
// start of its sequence, the seats start down 5 to 6 s after a train has
// stopped and take 2 to 3 s, the floor comes up in about 2 s.
//
// The desk is a photograph of the sister ride's, control by control
// (panel.js). What the videos and posts do not say (the blocks between
// themselves, every other time and speed, what each interlock looks at) is a
// reconstruction, not the ride's program (REALISM.md).
import {record} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {P,L,marks,zones,blocks,carS,carHalf,wrap,speeds,slope,drag,g,chainEnd,CARS,SEATS,sAt,half,between,sensors} from './track.js'
import {installPlatform,platformMethods,station,panelIds,rowOf,callName} from './platform.js'
import {installEquipment,equipmentMethods,fieldPanels} from './equipment.js'
import {guestMethods,emptyStop,proven,rowLimit} from './guests.js'
import {installDelays,delayMethods} from './delays.js'
import {installTrains,trainMethods} from './trains.js'
import {installCross,crossMethods} from './cross.js'
import {walkMethods} from './walk.js'
import {faultMethods} from './faults.js'
import {installEvac,evacMethods} from './evac.js'
import {installRelease,releaseMethods} from './release.js'
import {installVisits,visitMethods} from './visits.js'
import {installUpkeep,upkeepMethods} from './upkeep.js'
import {installGates,gateMethods} from './gates.js'
import {newPlant} from './service.js'
import {installRunlog,runlogMethods} from './runlog.js'
import {dutyMethods,installDuty} from './duty.js'
import {installPower,powerMethods,cabinetMethods} from './power.js'
import {installLockout,lockMethods} from './lockout.js'
import {installStool,stoolMethods} from './stool.js'
import {installDay,dayMethods} from './openclose.js'
import {ioMethods} from './io.js'
export {station,panelIds}
export const ROWS=CARS
// Seconds: the floor's stroke, the seats' way up and down, a car's chassis
// pins, the train's optical link after it has parked, and the pause for the
// last look at pins and floor before the train rolls. The sums are the off-ride video's.
export const floorTime=2,upTime=2.7,downTime=2.5,pinTime=1.3,linkTime=3.2,goPause=3.2
export const windLimit=35        // mph, dispatch inhibited above (estimate)
const keyNames={mode:'OPERATION',transferKey:'TRANSFER',bypass:'MAINTENANCE',panelPower:'PANEL',trainBypass:'TRAIN ERROR BYPASS'}
export const rowButtons=['allRows',...Array.from({length:CARS},(_,r)=>'row'+(r+1))]
const heldDown=new Set([...rowButtons,'pvEnable','chassisUp','chassisDown'])
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const ease=(x,to,d)=>x<to?Math.min(to,x+d):Math.max(to,x-d)
const all=n=>Array.from({length:CARS},()=>n)
// Phases a train can be in. 'stopped' remembers where it stopped.
// rough: how much worn wheels hold it back (upkeep.js).
const coast=(t,rough=0)=>-g*slope(t.s)-drag.roll*(1+1.5*rough)-drag.air*t.v*t.v
// The circuit is closed; a car counts for a block a little beyond its ends.
export const onBlock=(t,b)=>carS(t.s).some(c=>between(wrap(c),wrap(b.from-carHalf),wrap(b.to+carHalf)))
const moving=new Set(['depart','entry','lift','course','sv','turn','sf','advance'])
// Past the lift and not yet clear of the service brake.
const past=new Set(['course','sv','svHold'])

export class Superman{
 constructor({role='operator',faultRate=0,issueRate=0,testCycles=0,attendants=2,trains=2,seed}={}){
  this.role=role;this.faultRate=faultRate;this.issueRate=issueRate;this.testCycles=testCycles
  this.attendants=attendants
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.cycles=0;this.riders=0;this.dispatches=0;this.firstDispatch=null;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={busyIntervals:[],served:0,wait:0}
  this.seedValue=(seed??(Math.random()*4294967296))>>>0
  this.desk={power:true,panelKey:true,select:'auto',transferKey:false,get mode(){return this.transferKey?'transfer':this.select},bypass:false,trainBypass:false,estop:false,dispatchL:false,dispatchR:false,page:'main',
   ...Object.fromEntries([...heldDown].map(k=>[k,false])),
   keys:{mode:false,transferKey:false,bypass:false,trainBypass:false,panelPower:true}}   // which keys stand in their switches
  this.boothLight=true;this.loggedOut=false
  this.latched=false;this.run=false;this.liftRun=false;this.stopping=null
  this.floor=1;this.floorCmd=1        // the floor: 0 down, 1 up
  this.faults=[];this.alarms=[]       // alarms: unacknowledged messages
  this.locked=true                    // every harness of the train in the station latched or locked
  this.lastDispatch=-1e9;this.parkedAt=0
  this.sel=null                       // the PanelView's selected row or seat {row,seat}
  this.airBase=this.airTarget=118;this.stepDt=0
  this.gremlins={lamps:{},gate:null,camera:null};this.screenBack=0
  this.dropped=[];this.over=null;this.notice=null;this.call=null
  this.sequence=null                  // a dispatch under way {at,stage}
  this.arrival=null                   // a train being brought down {at,stage}
  this.commBack=0                     // the train's optical link is up from then
  this.trains=Array.from({length:2},(_,i)=>({id:i,s:marks.station,v:0,phase:'station',heldAt:0,resume:null,seats:this.emptySeats(),up:all(0),pins:all(0),tilt:0,dispatchedAt:-1e9,lane:null}))
  // The other train waits, flying, in the safety brake.
  const b=this.trains[1];Object.assign(b,{s:marks.sf,phase:'sfHold',up:all(1),pins:all(1),tilt:1})
  for(const x of b.seats)Object.assign(x,{h:emptyStop,flap:1,flapTo:1,flapIn:true,sensed:true})
  installEvac(this)
  installEquipment(this)
  installPlatform(this);installDelays(this);installTrains(this,trains);installCross(this)
  installDuty(this)
  installRelease(this);installStool(this)
  installVisits(this);installUpkeep(this);installGates(this);this.plant=newPlant()
  installRunlog(this)
  installPower(this)
  installDay(this)
  installLockout(this)
  if(trains<2)this.toStorage(b,1)
  for(const x of this.trains[0].seats)Object.assign(x,{h:emptyStop,flap:1,flapTo:1,flapIn:true,sensed:true})
  this.handover(role)
 }
 random(){let x=this.seedValue=(Math.imul(this.seedValue,1664525)+1013904223)>>>0;return x/4294967296}
 event(name){this.events.push(name)}
 // cmd and pin: 0 drawn in, 1 latched, 2 locked, as asked and as it is.
 emptySeats(){return Array.from({length:CARS*SEATS},()=>({p:null,h:0,cmd:2,pin:2,lock:true,sensed:false,cycled:true,flap:0,flapTo:0,flapIn:false,checked:false}))}
 // ---- Train lookup and blocks.
 get stationTrain(){return this.trains.find(t=>t.phase==='station')||null}
 occupied(id){
  const b=blocks.find(k=>k.id===id)
  return this.trains.some(t=>{
   if(t.phase==='storage')return false
   // On the transfer track it holds the transfer block.
   if(t.phase==='shunt'||t.phase==='tableHold')return id==='tt'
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
  Object.assign(this.op,{x:station.console.x,z:station.console.z,y:P,heading:station.console.face,stride:0})
  this.role=role
  this.playerCrew=role==='attendant'?0:-1
  this.crews.forEach((c,i)=>{c.player=i===this.playerCrew;c.action=null;this.releaseEnable(c)})
  for(const k of heldDown)this.desk[k]=false
  this.desk.dispatchL=this.desk.dispatchR=false;this.twoHand=0;this.ai.up=null
 }
 get postFree(){const st=this.stationTrain;return !!st&&!this.estopIn&&!this.latched&&!st.seats.some(x=>x.p)&&!this.boardingNow()&&!this.arrival&&!this.sequence&&this.opened&&!this.shutdown}
 // The operator's day ends with the ride locked out; an attendant's with the
 // station train closed up behind the last guest.
 get dayDone(){return !!(this.closing&&this.closed&&!this.walkers.length&&!this.lanes.some(l=>l.length)&&(this.shut||this.role==='attendant'&&this.shutdown&&this.closedUp))}
 get changeSafe(){return this.postFree}
 get waiting(){return this.onTransfer??this.trains.find(t=>t.phase==='sfHold')??null}
 get activeFaults(){return this.faults.filter(f=>f.active)}
 // Those the ride does not go on with; a slow train is only noted.
 get standing(){return this.activeFaults.filter(f=>!f.note)}
 // A fault of one train, for the train that stands there.
 trainFault(id,t){const f=this.fault(id);return f&&(f.train==null||f.train===t.id)?f:null}
 // ---- What the PLC senses (the screen shows only these).
 get sensed(){
  const st=this.stationTrain
  return {
   blocks:Object.fromEntries(blocks.map(b=>[b.id,this.occupied(b.id)])),
   locks:st?st.seats.map(x=>x.sensed):null,cycled:st?st.seats.map(x=>x.cycled):null,latch:st?st.seats.map(x=>x.pin>0):null,flaps:st?st.seats.map(x=>x.flapIn):null,
   rowUp:st?st.up.map((u,r)=>u>.995&&!(st&&this.trainFault('chassisProx',st)?.r===r)):null,rowDown:st?st.up.map(u=>u<.005):null,pinsOut:st?st.pins.map(p=>p>.995):null,pinsIn:st?st.pins.map(p=>p<.005):null,
   comm:this.trainComm,floorUp:this.floor>.995,floorDown:this.floor<.005,sam:this.sam>.995?'up':this.sam<.005?'down':'moving',
   estops:Object.fromEntries(panelIds.map(k=>[k,this.panels[k].estop])),enables:this.enables,enablesNeeded:this.enablePanels,
   airGates:this.rowGates.every(g=>g<.02)?'closed':this.rowGates.some(g=>g>.05)&&this.panels.backLoad.airGates?'open':'moving',
   table:this.tableAt,tableLocked:this.table.lock>.995,transferEnabled:this.transfer.enabled,
   made:this.made.map((on,i)=>this.headShown(sensors[i].id,null,on)),grips:this.grips.map(k=>k>.98?'closed':k<.02?'open':'moving'),tyres:this.tyres,chainV:this.chainV,
   chain:this.chainOn,chainTo:Math.abs(this.chainTarget),hold:!!this.liftHeld,
   speed:Math.max(...this.trains.filter(t=>t.phase!=='storage').map(t=>Math.abs(t.v)),0),
   parked:st&&!st.v?this.time-this.parkedAt:null,
   wind:this.sharedWind??8,trains:this.trains.filter(t=>t.phase!=='storage').length,air:this.air??118
  }
 }
 // The train's lamp looks into the reader at the end of the station: only with
 // a train parked, and not through a bird or fog.
 get trainComm(){const st=this.stationTrain;return !!st&&!st.v&&this.desk.power&&this.supply.ready.plc===1&&this.time>=this.commBack&&!this.fault('comm')}
 // The chain runs while the ride does: slow with nothing for it to do, slower
 // under a train that would catch the one ahead, and it stops with a train
 // on it as long as the one ahead has not cleared the service brake.
 aheadClear(t){return !this.trains.some(o=>o!==t&&(past.has(o.phase)||o.phase==='stopped'&&past.has(o.resume)||o.phase==='turn'&&this.occupied('sv')))}
 get liftHeld(){const t=this.trains.find(t=>t.phase==='lift');return t&&t.s>=marks.lift-1.2&&t.s<marks.lift+2&&!this.aheadClear(t)?t:null}
 get chainTarget(){
  if(!this.chainOn||this.liftHeld)return 0
  const t=this.trains.find(t=>['depart','entry','lift'].includes(t.phase))
  return !t&&this.desk.mode==='auto'?speeds.idle:t?.phase==='lift'&&t.s>marks.lift-26&&t.s<marks.lift&&!this.aheadClear(t)?speeds.slow:speeds.chain
 }
 get chainOn(){return this.run&&this.liftRun&&this.supply.ready.lift===1&&this.desk.power&&!this.latched&&!this.estopIn}
 // Any E-stop in: the desk's, a box on the platform, the one at the lift or the
 // transfer panel's. The LOCKOUT switches (lockout.js) are in the same circuit.
 get estopIn(){return this.stopPressed||!!this.lockedOff}
 get stopPressed(){return this.desk.estop||this.transfer.estop||!!this.localEstop||panelIds.some(k=>this.panels[k].estop)}
 get estopText(){return this.stopPressed?'E-STOP PRESSED'+(this.desk.estop?'':' · '+this.estopWhere):this.lockedOff?'LOCKOUT SWITCH OFF · '+this.lockedOff:null}
 // Why no drive moves, in a word, for a refusal.
 get stopBlock(){return !this.stopPressed&&this.lockedOff?'LOCKOUT':this.estopIn||this.latched?'E-STOP':null}
 get estopWhere(){return !this.stopPressed&&this.lockedOff?'LOCKOUT':this.desk.estop?'DESK':this.transfer.estop?'TRANSFER PANEL':this.localEstop?fieldPanels[this.localEstop].name:station.panels[panelIds.find(k=>this.panels[k].estop)]?.name+' BOX'}
 // An ENABLE counts for a dispatch once every harness is proven and every flap
 // shut, and for bringing a train down from the moment it rolls in.
 get dispatchPermit(){
  const st=this.stationTrain
  return !!st&&!st.v&&!this.arrival&&!this.chassisStuck&&this.locked&&!!st.unlocked&&this.live&&(this.trainOK(st)||this.desk.trainBypass&&this.desk.mode==='manual')
 }
 trainOK(t){return t.seats.every(x=>proven(x)&&x.flapIn)}
 get arrivalPermit(){return this.live&&(!!this.arrival||this.trains.some(t=>t.phase==='advance'&&this.desk.mode!=='transfer'))}
 get live(){return this.desk.power&&!this.estopIn&&!this.latched}
 get enablePermit(){return this.dispatchPermit||this.arrivalPermit}
 // The dispatched train until it is out of the station block: ENABLE and
 // arms stay up until then.
 get clearing(){const t=this.trainIn('station');return !!t&&(t.phase==='depart'||t.phase==='entry')&&!this.estopIn&&!this.latched}
 // The one box on the platform. Whoever holds it answers for all the crew.
 get enablePanels(){return panelIds.filter(k=>this.crews.some(c=>c.panel===k))}
 get enables(){const ok=this.enablePermit||this.clearing;return Object.fromEntries(panelIds.map(k=>[k,ok&&this.panels[k].made]))}
 get allEnabled(){const en=this.enables;return this.desk.bypass||this.enablePanels.every(k=>en[k])}
 // Seats neither down with the floor up nor on their way: CHASSIS DOWN, held.
 get chassisStuck(){const st=this.stationTrain;return !!st&&!st.v&&!this.sequence&&!this.arrival&&!st.raised&&(st.tilt>.001||this.floorCmd===0)}
 get inhibits(){
  const d=this.desk,st=this.stationTrain,out=[]
  if(!d.power)out.push('CONTROL POWER OFF')
  if(this.loggedOut)out.push('OPERATOR NOT LOGGED IN')
  if(this.estopIn)out.push(this.estopText)
  else if(this.latched)out.push('E-STOP RESET NEEDED')
  const f=this.standing[0];if(f&&!(d.trainBypass&&d.mode==='manual'&&f.err==='train'))out.push(f.text)
  if(this.supplyBlock)out.push(this.supplyBlock)
  if(!this.tableHome)out.push(this.tableAt==='ride'?'TRANSFER TRACK NOT LOCKED':'TRANSFER TRACK NOT AT RIDE')
  if(!this.run||this.stopping)out.push(this.stopping?'RIDE STOPPING':'RIDE NOT STARTED')
  if(d.mode==='transfer')out.push('TRANSFER MODE')
  if(!st)out.push('NO TRAIN IN STATION')
  else{
   if(this.arrival)out.push('SEATS NOT DOWN')
   else if(this.chassisStuck)out.push('HOLD CHASSIS DOWN')
   if(!this.trainComm)out.push('NO TRAIN COMM')
   if(!(d.trainBypass&&d.mode==='manual')){
    const n=st.seats.filter(x=>!x.sensed).length,m=st.seats.filter(x=>!x.flapIn).length
    if(n)out.push(n+' HARNESS'+(n>1?'ES':'')+' NOT LOCKED')
    const k=!n&&st.unlocked?st.seats.filter(x=>!x.cycled).length:0
    if(k)out.push(k+' HARNESS'+(k>1?'ES':'')+' NOT CYCLED')
    if(m)out.push(m+' FOOT FLAP'+(m>1?'S':'')+' OPEN')
   }
   if(!d.bypass){const en=this.enables;if(this.enablePanels.some(k=>!en[k]))out.push('ENABLE NOT HELD')}
   if(this.panels.backLoad.airGates||this.rowGates.some(g=>g>.02))out.push('QUEUE GATES OPEN')
  }
  if(this.occupied('lift')&&!this.clearing)out.push('LIFT HILL OCCUPIED')
  else if(this.run&&!this.liftRun)out.push('LIFT STOPPED')
  if(this.trains.some(beyond))out.push('TRAIN NOT CLEAR OF SERVICE BRAKE')
  if((this.sharedWind??0)>windLimit)out.push('HIGH WIND')
  if(this.alarms.length)out.push('MESSAGE NOT ACKNOWLEDGED')
  return out
 }
 get dispatchReady(){return !this.sequence&&!this.inhibits.length}
 // The operator's request to advance the waiting train in manual. In transfer
 // the panel beside the transfer track moves trains.
 get canAdvance(){
  const d=this.desk
  if(!this.run||this.stopping||d.mode!=='manual'||this.latched||this.estopIn)return false
  const st=this.stationTrain
  return st?this.dispatchReady:this.floor<.005&&this.tableHome&&!!this.waiting
 }
 // ---- Desk inputs. The rows' buttons, PANELVIEW ENABLE and the two CHASSIS
 // buttons count while they are held; the two ADVANCE DISPATCH together
 // (twoHands).
 press(id,on=true){
  const d=this.desk
  if(on&&this.handsOff?.on&&this.role==='operator')this.showHands(false,id==='estop'||id==='rideStop')
  if(on)this.touched={id,at:this.time}       // whose hand was where, for the view
  if(heldDown.has(id)){
   const was=d[id];d[id]=on
   if(on&&!was&&d.power){
    if(id==='chassisDown')return this.askDown()
    if(id==='chassisUp'){const why=this.raiseBlock;if(why)return this.refuse('CHASSIS UP REFUSED · '+why)}
   }
   return true
  }
  if(id==='dispatchL'||id==='dispatchR'){d[id]=on;return true}
  if(!on)return false
  if(id in this.speakers)return this.speakerSwitch(id)
  if(id.startsWith('spiel'))return this.spiel(id)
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
   case 'latchHarness':case 'lockHarness':case 'unlockHarness':case 'flapUnlock':return this.harness(id)
   case 'ack':return this.acknowledge()
  }
  return false
 }
 // The loose keys are only in the panel while they are needed, PANEL's comes
 // out as well, and a switch holds its key while it is ON (the player, for
 // Iron Menace).
 putKey(id){
  const k=this.desk.keys;if(!(id in k)||k[id]||this.pocketed(id))return false
  this.touched={id,at:this.time};k[id]=true;this.keyAt=this.time;this.event('keyIn');return true
 }
 takeKey(id){
  const d=this.desk,k=d.keys;if(!k[id])return false
  if(id==='bypass'&&d.bypass||id==='trainBypass'&&d.trainBypass||id==='transferKey'&&d.transferKey||id==='panelPower'&&d.panelKey){this.tell(keyNames[id]+' holds its key while it is ON. Turn it OFF, then take the key out.');return false}
  this.touched={id,at:this.time};k[id]=false;this.event('keyOut');return true
 }
 // The PANEL key is in the operator's pocket while anybody is out on the track.
 pocketed(id){
  if(id!=='panelPower'||this.desk.keys[id]||!this.evac)return false
  this.tell('The key stays in your pocket until everybody is off the track and maintenance has taken their lock off.');return true
 }
 // The simulated operator's hand: the key in, then the turn.
 turnKey(id,value){return this.putKey(id)?false:this.turn(id,value)}
 turn(id,value){
  const d=this.desk
  if(d.keys[id]===false){if(!this.pocketed(id))this.tell(keyNames[id]+' has no key in it. Put the key in first.');return false}
  this.touched={id,at:this.time}
  if(id==='mode'){
   const next=value??(d.select==='auto'?'manual':'auto');if(next==='transfer')return this.turn('transferKey',true)
   if(next===d.select)return false
   this.stopSequence('MODE CHANGED')
   d.select=next;this.event('keyTurn');this.record('OPERATION '+next.toUpperCase())
   if(next!=='manual')this.manualOff()
   return true
  }
  if(id==='transferKey'){
   const on=value??!d.transferKey;if(on===d.transferKey)return false
   const circuit=['depart','entry','lift','course','sv','svHold','turn','sf']
   if(on&&this.trains.some(t=>circuit.includes(t.phase)||t.phase==='stopped'&&circuit.includes(t.resume)))return this.refuse('TRANSFER REFUSED · TRAIN ON THE CIRCUIT')
   if(on&&(this.arrival||this.sequence))return this.refuse('TRANSFER REFUSED · SEATS MOVING')
   if(!on&&!this.transferSecure)return this.refuse(this.tableHome?'TRANSFER STAYS ON · TRAIN PART WAY':'TRANSFER STAYS ON · TRACK NOT HOME')
   d.transferKey=on;this.transfer.enabled=on;this.releasePanel()
   this.event('keyTurn');this.record('TRANSFER '+(on?'ENABLED':'OFF'));return true
  }
  if(id==='bypass'){d.bypass=value??!d.bypass;this.event('keyTurn');this.record('MAINTENANCE BYPASS '+(d.bypass?'ON':'OFF'),d.bypass);return true}
  if(id==='trainBypass'){d.trainBypass=value??!d.trainBypass;this.event('keyTurn');this.record('TRAIN ERROR BYPASS '+(d.trainBypass?'ON':'OFF'),d.trainBypass);return true}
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
  if(this.loggedOut)return this.refuse('RIDE START REFUSED · OPERATOR NOT LOGGED IN')
  if(this.stopBlock)return this.refuse('RIDE START REFUSED · '+this.stopBlock)
  const hold=this.standing;if(hold.length&&!(d.trainBypass&&hold.every(f=>f.err==='train')))return this.refuse('RIDE START REFUSED · '+hold[0].text)
  if(this.wrench&&this.gateOpen)return this.refuse('RIDE START REFUSED · '+this.gateOpen.short.toUpperCase()+' OPEN')
  if(this.alarms.length)return this.refuse('RIDE START REFUSED · ACKNOWLEDGE MESSAGES')
  if(this.supplyBlock)return this.refuse('RIDE START REFUSED · '+this.supplyBlock)
  if(this.manual.on)return this.refuse('RIDE START REFUSED · MANUAL RIDE ACTIVATION ON')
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
  this.stopSequence(text)
  this.record(text)
  return true
 }
 estop(){
  const d=this.desk
  if(d.estop){d.estop=false;this.record('E-STOP PULLED OUT');return true}
  d.estop=true;this.halt('E-STOP PRESSED',true);return true
 }
 // Everything stops where it is: brakes close, the chain, the tires, the floor
 // and the SAM stop.
 halt(text,latch){
  if(latch)this.latched=true
  this.run=false;this.liftRun=false;this.stopping=null
  this.desk.dispatchL=this.desk.dispatchR=false;this.sequence=null;this.stoppedAt=this.time;this.arrival=null;this.dropEnables()
  for(const t of this.trains){
   // A train the transfer panel was jogging just stops: it is hold to run.
   if(this.desk.mode==='transfer'){if(t.phase==='advance'||t.phase==='shunt')t.v=0;continue}
   // Nothing on the track can stop a train out on the course or between the two
   // brakes: it runs on into the next one.
   if(['depart','entry','lift','advance'].includes(t.phase)){t.resume=t.phase;t.phase='stopped'}
  }
  this.record(text,true);this.event('halt');this.event('chainStop')
 }
 // ---- The harnesses. LATCH, LOCK, UNLOCK and FLAP UNLOCK go to the rows whose
 // buttons are held, or to all of them.
 get heldRows(){const d=this.desk;return d.allRows?[...Array(CARS).keys()]:[...Array(CARS).keys()].filter(r=>d['row'+(r+1)])}
 // Why no harness or flap may be moved, or null.
 get harnessBlock(){
  const t=this.stationTrain
  if(!t)return 'NO TRAIN IN STATION'
  if(t.v)return 'TRAIN MOVING'
  if(this.stopBlock==='LOCKOUT')return 'LOCKOUT'
  if(this.sequence)return 'DISPATCH SEQUENCE ACTIVE'
  if(t.tilt>.005)return 'SEATS NOT DOWN'
  if(this.floor<.995)return 'FLOOR NOT UP'
  if(!this.trainComm)return 'NO TRAIN COMM'
  return null
 }
 harness(id){
  const rows=this.heldRows
  if(!rows.length)return this.refuse('HOLD A ROW BUTTON')
  return this.command(id,rows.flatMap(r=>Array.from({length:SEATS},(_,i)=>r*SEATS+i)),rows.length===CARS?'ALL ROWS':'ROW '+rows.map(r=>r+1).join(', '))
 }
 command(id,ks,name){
  const word={latchHarness:'LATCH',lockHarness:'LOCK',unlockHarness:'UNLOCK',flapUnlock:'FLAP UNLOCK'}[id],why=this.harnessBlock,t=this.stationTrain
  if(why)return this.refuse(word+' REFUSED · '+why)
  if(id==='flapUnlock'){
   for(const k of ks){const x=t.seats[k];x.flapOpen=true;x.checked=false;for(const c of this.crews)c.checked.delete(k);x.flapHung=!!x.p?false:this.random()<.025}
   t.flapsOut=true;this.record('FLAP UNLOCK · '+name);this.event('flapUnlock');return true
  }
  if(id==='latchHarness'){
   const go=ks.filter(k=>t.seats[k].cmd===0);if(!go.length)return false
   // Closed on a guest still on their way in.
   if(this.boardingNow()&&this.role==='operator')noteConduct(this,'restraintEarly','',this.role)
   if(this.locked)this.closeAgain(t)
   for(const k of go)t.seats[k].cmd=1
   this.locked=t.seats.every(x=>x.cmd>0)||this.locked
   // The fist has done its work; the row is checked and locked like any other.
   for(const c of this.crews)if(c.signal==='fist'&&!(this.reopened&&this.rowReopened(c.row)))c.signal=null
   this.record('LATCH HARNESS · '+name);this.event('latch');return true
  }
  if(id==='lockHarness'){
   if(ks.some(k=>t.seats[k].cmd===0))return this.refuse('LOCK REFUSED · '+(name==='ALL ROWS'?'HARNESSES':name)+' NOT LATCHED')
   const go=ks.filter(k=>t.seats[k].cmd===1);if(!go.length)return false
   const rows=[...new Set(go.map(rowOf))]
   // A row nobody has been over yet.
   if(rows.some(r=>!this.rowChecked(r)&&t.seats.slice(r*SEATS,r*SEATS+SEATS).some(x=>x.p))&&!this.sinceCheck(t))noteConduct(this,'lockUnchecked','','operator')
   for(const k of go){const x=t.seats[k];x.cmd=2;x.snag=this.random()<.03}
   this.record('LOCK HARNESS · '+name);this.event('lock');return true
  }
  // UNLOCK. Given again, it goes to whatever stayed shut.
  const go=ks.filter(k=>t.seats[k].cmd>0&&!t.seats[k].stuck),shut=ks.filter(k=>t.seats[k].stuck&&t.seats[k].lock)
  if(!go.length&&!shut.length)return false
  const first=!t.unlocked,again=this.locked&&!first
  if(first){for(const x of t.seats)x.cycled=false;t.unlocked=true;this.signalsReset()}
  if(shut.length&&(t.asked||!go.length))this.sendRelease(shut)
  if(shut.length)t.asked=true
  if(again&&ks.length<t.seats.length&&t.seats.some(x=>x.p?.state==='seated')&&!this.crews.some(c=>c.signal==='open'&&ks.includes(c.row*SEATS)))noteConduct(this,'releaseNoSignal','','operator')
  for(const k of ks){const x=t.seats[k];x.checked=x.called=false;if(!x.stuck)x.cmd=0}
  if(t.seats.every(x=>x.cmd===0||x.stuck))this.locked=false
  // Whoever checked them has to check them again; no thumb stands.
  for(const c of this.crews){for(const k of ks)c.checked.delete(k);if(c.signal==='clear')c.signal=null}
  this.dropEnables()
  this.record('UNLOCK HARNESS · '+name);this.event('unlock')
  return true
 }
 // Latching again what was opened after the lock: the booth answers for the
 // fist.
 closeAgain(t){if(!this.crews.some(c=>c.signal==='fist')&&t.seats.some(x=>x.p))noteConduct(this,'lockNoSignal','','operator')}
 sinceCheck(t){return this.testing||!t.seats.some(x=>x.p)}
 get reopened(){const t=this.stationTrain;return !!t&&this.locked&&t.seats.some(x=>x.cmd===0&&!x.stuck)}
 rowReopened(r){return this.reopened&&this.stationTrain.seats.some((x,k)=>rowOf(k)===r&&x.cmd===0&&!x.stuck)}
 // Over the platform's speaker: a seat that shows OPEN after its row's LOCK.
 callSeats(ks){
  const st=this.stationTrain;if(!st||!ks.length)return false
  for(const k of ks)st.seats[k].called=true
  this.call={text:ks.map(callName).join(', '),at:this.time};this.event('pa')
  return true
 }
 // The seats the screen shows OPEN although they were told to lock.
 get openSeats(){const st=this.stationTrain;return st?st.seats.flatMap((x,k)=>x.cmd===2&&x.pin<2&&!x.stuck&&(x.pinT??0)>.8?[k]:[]):[]}
 // ---- Floor and seats.
 somebodyOnFloor(){return [this.op,...this.crews,...this.walkers].some(q=>Math.abs(q.z)<station.edge&&q.x>station.rear&&q.x<station.front&&Math.abs((q.y??P)-P)<.5)}
 // Why the seats of an empty train may not be raised from the desk (to put it
 // away, or for maintenance).
 get raiseBlock(){
  const t=this.stationTrain,d=this.desk
  if(!t)return 'NO TRAIN IN STATION'
  if(!d.bypass&&d.mode!=='transfer')return 'MAINTENANCE BYPASS OR TRANSFER ONLY'
  if(this.stopBlock)return this.stopBlock
  if(t.seats.some(x=>x.p))return 'TRAIN NOT EMPTY'
  if(t.seats.some(x=>!x.sensed))return 'HARNESSES NOT LOCKED'
  if(this.supply.ready.sam<1)return 'SAM HAS NO SUPPLY'
  if(this.sequence||this.arrival)return 'SEQUENCE ACTIVE'
  if(!this.trainComm)return 'NO TRAIN COMM'
  if(this.somebodyOnFloor())return 'FLOOR NOT CLEAR'
  return null
 }
 get lowerBlock(){
  const t=this.stationTrain
  return !t?'NO TRAIN IN STATION':t.v?'TRAIN MOVING':this.stopBlock||(this.supply.ready.sam<1?'SAM HAS NO SUPPLY':this.fault('sam')?this.fault('sam').text:!this.trainComm?'NO TRAIN COMM':null)
 }
 askDown(){
  const why=this.lowerBlock;if(why)return this.refuse('CHASSIS DOWN REFUSED · '+why)
  if(this.sequence)this.stopSequence('CHASSIS DOWN')
  if(this.arrival)return true
  if(!this.chassisStuck&&!this.stationTrain.raised)return false
  this.stationTrain.raised=false;this.record('CHASSIS DOWN');return true
 }
 // Moves the seats of one row toward up (1) or down (0); true once there.
 swing(t,to,dt){
  let done=true
  for(let r=0;r<CARS;r++){
   // A row over its weight comes most of the way and hangs there.
   const over=this.rowKg(t,r)-rowLimit[r],most=to&&over>0?Math.max(.7,.92-over/300):to
   t.up[r]=ease(t.up[r],most,dt/(to?upTime:downTime))
   if(Math.abs(t.up[r]-to)>1e-6)done=false
  }
  t.tilt=Math.max(...t.up);return done
 }
 // Where the SAM's beams are: 0 down, seats flying, where they also stand with
 // no train in; 1 up, seats down.
 get sam(){const t=this.stationTrain;return t?1-t.up.reduce((a,u)=>a+u,0)/CARS:0}
 pinning(t,to,dt){let done=true;for(let r=0;r<CARS;r++){t.pins[r]=ease(t.pins[r],to,dt/pinTime);if(t.pins[r]!==to)done=false}return done}
 floorTo(to){if(this.floorCmd===to)return;this.floorCmd=to;this.event(to?'floorUp':'floorDown')}
 samStep(dt){
  const t=this.stationTrain,d=this.desk
  const drive=this.supply.ready.sam===1&&!this.estopIn&&!this.latched&&d.power&&!this.fault('sam')
  // The floor's stroke.
  if(this.floor!==this.floorCmd&&drive&&!this.fault('floor')&&!this.fault('floorDrive')){
   this.floor=ease(this.floor,this.floorCmd,dt/floorTime)
   if(this.floor===this.floorCmd)this.event('floorEnd')
  }
  if(!t){this.sequence=this.arrival=null;return}
  if(!drive){return}
  const a=this.arrival,q=this.sequence
  // A train just in, flying: its link comes up, the pins draw in, and with
  // ENABLE held the seats come down; then the floor.
  if(a){
   if(a.stage==='link'){if(!this.trainComm)return;if(this.time-a.at>linkTime){a.stage='unpin';this.event('chassisPin')}}
   else if(a.stage==='unpin'){if(this.pinning(t,0,dt)&&this.time-a.at>5.2){a.stage='wait'}}
   else if(a.stage==='wait'){if(this.allEnabled){a.stage='down';this.event('seatsDown')}else if(!a.told&&this.time-a.at>8){a.told=true;this.record('SEATS WAIT FOR ENABLE')}}
   else if(a.stage==='down'){
    // Letting go stops them; the desk brings them the rest of the way.
    if(!this.allEnabled){this.arrival=null;this.record('ENABLE RELEASED · HOLD CHASSIS DOWN',true);this.event('deny');return}
    const done=this.swing(t,0,dt);if(t.tilt<.12&&!this.fault('floor')&&!this.fault('floorDrive'))this.floorTo(1)
    if(done){a.stage='floor';this.event('seatsStop')}
   }else if(a.stage==='floor'){this.floorTo(1);if(this.floor===1)this.arrival=null}
   return
  }
  // The dispatch: floor away, seats up, pins out, a last look, away.
  if(q){
   const why=this.time-q.at>.2&&this.inhibits.filter(x=>!/^(SEATS NOT|HOLD CHASSIS)/.test(x))[0]
   if(why){this.stopSequence(why);return}
   if(q.stage==='floor'){if(this.floor<.7){q.stage='up';this.event('seatsUp')}}
   else if(q.stage==='up'){
    if(this.swing(t,1,dt)&&this.floor===0){q.stage='pins';this.event('chassisPin')}
    else if(this.time-q.at>floorTime+upTime+1.6){
     const r=t.up.findIndex(u=>u<.999);this.sequence=null;t.heavy=r;this.dropEnables();for(const c of this.crews)c.signal=null
     this.alarm('ROW '+(r+1)+' CHASSIS NOT UP');this.event('samStall')
    }
   }else if(q.stage==='pins'){if(this.pinning(t,1,dt)&&this.time-q.at>floorTime*.3+upTime+pinTime){q.stage='go';q.goAt=this.time+goPause;this.event('linkOff')}}
   else if(this.time>=q.goAt){this.sequence=null;this.dispatchChecks(t);this.depart(t,'DISPATCH')}
   return
  }
  // By hand from the desk.
  if(d.chassisDown&&!this.lowerBlock&&(this.chassisStuck)){
   if(!this.pinning(t,0,dt))return
   if(this.swing(t,0,dt)&&this.floorCmd===0){this.floorTo(1);this.event('seatsStop')}
   return
  }
  if(d.chassisUp&&!this.raiseBlock){
   this.floorTo(0);t.raised=true
   if(this.floor<.7&&this.swing(t,1,dt)&&this.pinning(t,1,dt)&&d.chassisUp){this.record('CHASSIS UP');this.event('linkOff');t.raisedAt=this.time;d.chassisUp=false}
   return
  }
 }
 stopSequence(why){
  if(!this.sequence)return
  if(this.crews.some(c=>c.looked>0))this.legsFound(this.hangingLegs)
  this.sequence=null;this.record('DISPATCH STOPPED · '+why);this.event('deny')
 }
 depart(t,text){
  t.phase='depart';t.dispatchedAt=this.time;this.locked=true;t.raised=false;t.heavy=null
  if(this.lastDispatch>0)this.lastInterval=this.time-this.lastDispatch
  this.dispatches++;this.firstDispatch??=this.time
  this.record(text);this.event('dispatch')
  this.afterDispatch(t)
 }
 // ---- ADVANCE DISPATCH, a hand on each of the two buttons: a quarter of a
 // second together sends the train in the station; with none there, in MANUAL,
 // it brings the waiting one in. Then both have to come up again.
 twoHands(dt){
  const d=this.desk,was=this.twoHand??0
  this.twoHand=d.dispatchL&&d.dispatchR?was+dt:0
  if(was<.25&&this.twoHand>=.25)this.advanceDispatch()
 }
 advanceDispatch(){
  const d=this.desk,t=this.stationTrain
  if(!d.power)return this.refuse('CONTROL POWER OFF')
  if(this.sequence)return false
  if(!t&&d.mode==='manual'&&this.run){
   const w=this.waiting
   if(!w)return this.refuse('ADVANCE REFUSED · NO TRAIN TO MOVE')
   if(!this.tableHome)return this.refuse('ADVANCE REFUSED · TRANSFER TRACK NOT LOCKED')
   if(this.floor>.005)return this.refuse('ADVANCE REFUSED · FLOOR NOT DOWN')
   w.phase='advance';this.record('ADVANCE TO STATION');this.event('advance');return true
  }
  if(d.mode==='transfer')return this.refuse('ADVANCE REFUSED · USE THE TRANSFER PANEL')
  return this.dispatch()
 }
 dispatch(){
  const t=this.stationTrain
  if(this.sequence)return false
  if(!this.dispatchReady)return this.refuse('DISPATCH REFUSED · '+this.inhibits[0])
  // Nobody takes the floor away from under somebody.
  if(this.somebodyOnFloor()){this.tell('Somebody is still standing on the floor. Wait until they are off it.');return false}
  if(this.desk.bypass&&t.seats.some(x=>x.p))noteConduct(this,'bypassRiders','',this.role)
  this.sequence={at:this.time,stage:'floor'};t.raised=false
  this.record('DISPATCH SEQUENCE'+(this.desk.mode==='manual'?' · MANUAL':''));this.event('sequence')
  this.floorTo(0)
  return true
 }
 // ---- PanelView commands, with PANELVIEW ENABLE held.
 hmi(action){
  const d=this.desk
  if(!d.power||this.time<this.screenBack)return false
  // Touching a row or a seat only marks it.
  const m=/^sel:(\d)(?::(\d))?$/.exec(action)
  if(m){const q={row:+m[1],seat:m[2]==null?null:+m[2]},was=this.sel;this.sel=was&&was.row===q.row&&was.seat===q.seat?null:q;return true}
  if(action==='rowNext')return this.stepRow()
  if(action==='seatNext')return this.stepSeat()
  if(!d.pvEnable)return this.refuse('HOLD PANELVIEW ENABLE')
  if(action==='login'){if(this.loggedOut)return this.refuse('MAINTENANCE PASSWORD REQUIRED');action='logout'}
  if(action==='logout'){
   if(this.loggedOut)return false
   this.loggedOut=true;this.record('OPERATOR LOGGED OUT',true);this.rideStop('OPERATOR LOGGED OUT');this.loginAsked=this.time;return true
  }
  if(action==='chassisDown')return this.askDown()
  if(this.stopBlock)return this.refuse(this.stopBlock)
  if(action==='brakeTest')return this.startBrakeTest()
  if(action==='lockPins'||action==='unlockPins')return this.setPins(action==='lockPins'?1:0)
  if(action==='manualRide'){
   if(this.manual.on){this.manualOff();return true}
   const why=this.manualBlock;if(why)return this.refuse('MANUAL ACTIVATION REFUSED · '+why)
   this.manual.on=true;this.record('MANUAL RIDE ACTIVATION ON');return true
  }
  const n=/^man:(sv1|sv2|sf)$/.exec(action)
  if(n){const why=this.brakeOpenBlock(n[1]);if(why)return this.refuse('BRAKE REFUSED · '+why);this.manual[n[1]]=!this.manual[n[1]];this.record({sv1:'SERVICE BRAKE 1',sv2:'SERVICE BRAKE 2',sf:'SAFETY BRAKE'}[n[1]]+(this.manual[n[1]]?' OPEN':' CLOSED')+' · MANUAL');return true}
  if(['latchHarness','lockHarness','unlockHarness','flapUnlock'].includes(action)){
   const q=this.sel;if(!q)return this.refuse('SELECT A ROW OR SEAT')
   const ks=q.seat!=null?[q.row*SEATS+q.seat]:Array.from({length:SEATS},(_,i)=>q.row*SEATS+i)
   return this.command(action,ks,'ROW '+(q.row+1)+(q.seat!=null?' SEAT '+(q.seat+1):''))
  }
  return false
 }
 // ---- Motion.
 tick(dt){
  this.time+=dt;this.stepDt=dt
  this.updateDay?.()
  this.supplyStep(dt)
  this.faultStep(dt);this.serviceStep()
  this.air=this.airBase*(1+Math.sin(this.time*.21)*.025)
  this.twoHands(dt);this.samStep(dt)
  this.transferStep(dt)
  for(const t of this.trains)this.trainStep(t,dt)
  this.equipmentStep(dt)
  this.blockStep()
  // A controlled stop ends once every train has reached a stopping point.
  if(this.stopping&&!this.arrival&&!this.trains.some(t=>moving.has(t.phase)&&!this.liftHeld)){
   this.run=false;this.liftRun=false;this.record('RIDE STOPPED · '+this.stopping.text);this.stopping=null;this.event('chainStop')
  }
  this.platformStep(dt);this.trainWatch();this.passStep()
  this.lockStep(dt);this.releaseStep();this.visitStep();this.upkeepStep(dt);this.gatesStep(dt);this.stoolStep(dt);this.evacTick(dt);this.logStep();this.estopTestStep(dt)
  this.openingStep();this.closingStep();this.fieldStep(dt);this.loginStep();this.runlogStep()
 }
 // Logged out on the main screen, the ride waits for maintenance and their
 // password (the operators' video).
 loginStep(){
  if(!this.loggedOut||this.time-this.loginAsked<24)return
  this.loggedOut=false;this.record('MAINTENANCE LOGGED IN · OPERATOR ENABLED')
 }
 // Automatic moves between blocks.
 blockStep(){
  const d=this.desk,go=this.run&&!this.stopping&&!this.latched&&!this.estopIn
  // After a stop a parked train still flying is brought down once the ride
  // has been reset.
  const st=this.stationTrain
  for(const t of this.trains){
   if(t.phase==='svHold'&&go&&this.time-t.heldAt>.9&&this.sfFree(t)){t.phase='turn';this.event('brakeOpen')}
   if((t.phase==='tableHold'||t.phase==='sfHold'&&!this.onTransfer)&&go&&d.mode==='auto'&&!st&&!this.occupied('station')&&this.floor<.005&&this.tableHome){t.phase='advance';this.record('ADVANCE');this.event('advance')}
  }
 }
 // Whether the next train may leave the service brake for the safety brake.
 sfFree(t){return this.run&&!this.latched&&!this.estopIn&&this.tableHome&&this.desk.mode!=='transfer'&&!this.trains.some(o=>o!==t&&!['storage','course','sv','svHold','lift'].includes(o.phase)&&(['turn','sf','sfHold','tableHold','shunt'].includes(o.phase)||onBlock(o,blocks[0])))}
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
    // The station's tires push it out to the edge of the turn.
    toward(speeds.launch,.62)
    if(t.s>=sAt(9))t.phase='entry'
    break
   }
   // Round the turn on its own weight, the feeder tires hold and push it up
   // to the chain.
   case 'entry':{
    t.v=Math.max(t.v+coast(t,this.wheelDrag(t))*dt,speeds.launch*.8)
    const cars=carS(t.s);if(cars[0]>75)toward(speeds.feed,3.2)
    if(cars[0]>=zones.chain[0]+1){t.phase='lift';this.event('catch')}
    break
   }
   case 'lift':{
    // The chain pushes and the anti-rollbacks hold; neither keeps a train
    // back once more of it hangs over the top than behind it.
    const free=t.v+coast(t,this.wheelDrag(t))*dt
    toward(this.chainTarget,this.chainTarget?1.2:5)
    if(t.s>marks.lift&&free>t.v)t.v=free
    if(carS(t.s)[CARS-1]>=chainEnd-.5||t.v>speeds.chain+.8){t.phase='course';this.event('crest')}
    break
   }
   case 'course':{
    // Nothing but its own weight and drag, all the way round to the brakes.
    t.v=Math.max(2,t.v+coast(t,this.wheelDrag(t))*dt)
    if(carS(t.s)[0]>=zones.sv[0]+2){t.phase='sv';this.event('return')}
    break
   }
   case 'sv':{
    // The brakes are fail-safe: with the ride stopped they stay shut and hold
    // the train here.
    if(this.serviceBrake(t,dt)){t.phase='svHold';t.heldAt=this.time;this.event('brakeClose');this.record('TRAIN IN SERVICE BRAKE')}
    else if(carS(t.s)[0]>=zones.sv[1]+3&&t.s>marks.sv+4)t.phase='turn'
    break
   }
   // Down round the turn behind the station.
   case 'turn':{
    t.v=Math.max(t.v+coast(t,this.wheelDrag(t))*dt,t.v<1.6?t.v+.5*dt:1.6)
    if(t.s+t.v*dt>=L-half-1){t.phase='sf';this.event('return2')}
    break
   }
   case 'sf':{
    if(this.safetyBrake(t,dt)){t.phase='sfHold';t.heldAt=this.time;this.event('brakeClose');this.record('TRAIN IN SAFETY BRAKE')}
    break
   }
   case 'advance':{
    if(this.desk.mode==='transfer'){this.jogTrain(t,dt,toward);break}
    if(!run&&!this.stopping){toward(0,2.5);break}
    if(stopAt(marks.station,t.s<sAt(-16)?speeds.tyre:speeds.station,.6,.55))this.arrived(t)
    break
   }
   // Between the transfer track and a storage track behind it, st from 0 to 1:
   // that way it goes backward.
   case 'shunt':this.shuntTrain(t,dt,toward);return
   // The chain's motor brake stops a train on the lift within about half
   // a second; tire drives stop it on the flat (rates estimated).
   case 'stopped':{
    // The box at the foot of the lift creeps a train on: its tires onto the
    // chain, the chain on up the hill.
    if(this.jogged(t)){stopAt(marks.lift,speeds.liftJog,.5,.5);if(t.resume==='entry'&&carS(t.s)[0]>=zones.chain[0]+1)t.resume='lift';break}
    toward(0,t.resume==='lift'||t.resume==='depart'?5:3.5);break
   }
   default:t.v=0
  }
  t.s+=t.v*dt;if(t.s>=L)t.s-=L
 }
 arrived(t){
  Object.assign(t,{phase:'station',v:0,s:marks.station,unlocked:false,opened:null,flapsOut:false,asked:false,heavy:null,raised:false});this.locked=true;this.parkedAt=this.time;this.sel=null
  this.arrival={at:this.time,stage:'link'};this.commBack=this.time+.8
  this.record('TRAIN IN STATION');this.event('arrive')
  if(t.dispatchedAt>0){
   this.cycles++
   const n=t.seats.filter(x=>x.p).length
   this.riders+=n;this.tally(n)
  }
  this.arrivedPlatform(t)
  if(t.dispatchedAt>0)this.upkeepLap(t)
 }
}
const beyond=t=>past.has(t.phase)||t.phase==='stopped'&&past.has(t.resume)
for(const m of [equipmentMethods,platformMethods,guestMethods,delayMethods,trainMethods,crossMethods,faultMethods,walkMethods,evacMethods,dutyMethods,powerMethods,lockMethods,stoolMethods,cabinetMethods,dayMethods,releaseMethods,visitMethods,upkeepMethods,gateMethods,runlogMethods,ioMethods])Object.defineProperties(Superman.prototype,Object.getOwnPropertyDescriptors(m))
