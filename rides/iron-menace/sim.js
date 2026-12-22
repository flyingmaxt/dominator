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
// On the platform (the player): a wall panel in each corner with a mushroom
// E-stop over a green illuminated mushroom ENABLE, both Allen-Bradley 800T;
// the back load panel's third operator is the AIR GATES selector for the row
// corrals. Any E-stop holds the ride like the desk's. The ENABLEs flash only
// once every restraint is sensed locked and are held down, not latched; with
// all four held (the rear two with a crew of two) ADVANCE & DISPATCH flashes, and holding both starts
// the dispatch sequence. In AUTO the floor and front gate work by
// themselves: up when a train parks, away as the first part of the dispatch
// sequence. In MANUAL the operator works them with PLATFORM EXTEND and
// RETRACT. The PLC senses the front gate, the enables, the air gates
// and every E-stop; the train check screen on the back unload wall shows the
// interval and each seat's lock.
import {record,radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {L,marks,zones,blocks,carS,speeds,g,slope,courseTime,CARS,SEATS,courseLength,lipS,at} from './track.js'
import {installPlatform,platformMethods,station,panelIds} from './platform.js'
export {station,panelIds}
export const ROWS=CARS
export const holdTime=3          // shp.com: "Three-Second Hold"
// The front of the platform (the player; Wikipedia, Dive Coaster): a two-leaf
// gate across the track in front of the front row, and a floor leaf from
// each side meeting over the middle of the track. Retracting, each leaf's
// outer edge drops below the concrete, the leaf slides out under it, then the
// gate opens; extending is the reverse. floor runs 0 (gate open, leaves under
// the concrete) to 1 (floor flat, gate shut). Times are estimates.
export const floorTime=6.6
export const gateShare=.3,slideShare=.64
export function floorParts(f){
 const k=(a,b)=>Math.max(0,Math.min(1,(f-a)/(b-a)))
 return {gate:k(0,gateShare),slide:k(gateShare,slideShare),fold:k(slideShare,1)}
}
export const restraintTime=1.1   // vest travel when released (estimate)
export const windLimit=35        // mph, dispatch inhibited above (estimate)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// Phases a train can be in. 'stopped' remembers where it stopped.
const moving=new Set(['depart','lift','crest','drop','course','br1','br2','advance','toTable','storageIn','storageOut'])

export class IronMenace{
 constructor({role='operator',faultRate=0,testCycles=0,attendants=4,seed}={}){
  this.role=role;this.faultRate=faultRate;this.testCycles=testCycles
  this.attendants=attendants          // four, one a corner, or two at the rear panels
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.cycles=0;this.riders=0;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={busyIntervals:[],served:0,wait:0}
  this.seedValue=(seed??(Math.random()*4294967296))>>>0
  this.desk={power:true,mode:'auto',bypass:false,estop:false,dispatchL:false,dispatchR:false,hmiEnable:false,page:0}
  this.latched=false;this.run=false;this.liftRun=false;this.stopping=null
  this.floor=0;this.floorCmd=0        // front floor: 0 retracted, 1 extended
  this.table={pos:0,cmd:0}            // transfer table: 0 at the ride, 1 at storage
  this.faults=[];this.alarms=[]       // alarms: unacknowledged messages
  this.locked=true                    // restraint lock command (station)
  this.twoHand=0;this.lastDispatch=-1e9
  this.sequence=null                  // AUTO's dispatch sequence, once started
  this.trains=[0,1].map(i=>({id:i,s:marks.station,v:0,phase:'station',courseT:0,courseDur:0,heldAt:0,resume:null,seats:this.emptySeats(),loaded:false,dispatchedAt:-1e9,timeAway:0}))
  // One train waits on the final brake at the start of the day.
  Object.assign(this.trains[1],{s:marks.br2,phase:'br2Hold'})
  this.storage=null
  installPlatform(this)
  this.handover(role)
 }
 random(){let x=this.seedValue=(Math.imul(this.seedValue,1664525)+1013904223)>>>0;return x/4294967296}
 event(name){this.events.push(name)}
 emptySeats(){return Array.from({length:CARS*SEATS},()=>({p:null,h:0,lock:true,sensed:false,buckled:false,checked:false,item:null}))}
 // ---- Train lookup and blocks.
 get stationTrain(){return this.trains.find(t=>t.phase==='station')||null}
 occupied(id){
  const b=blocks.find(k=>k.id===id)
  return this.trains.some(t=>{
   if(t.phase==='storage'||t.phase==='storageIn'||t.phase==='storageOut')return id==='station'&&t.phase!=='storage'
   if(t.phase==='course')return id==='course'
   return carS(t.s).some(c=>c>=b.from-1.2&&c<b.to+1.2)
  })
 }
 trainIn(id){
  const b=blocks.find(k=>k.id===id)
  return this.trains.find(t=>t.phase!=='storage'&&(t.phase==='course'?id==='course':carS(t.s).some(c=>c>=b.from-1.2&&c<b.to+1.2)))||null
 }
 get testing(){return this.testCycles>0}
 // Rotations: the post changes hands with an empty train home and the
 // desk quiet.
 handover(role){
  this.role=role
  this.playerCrew=role==='attendant'?0:-1
  this.crews.forEach((c,i)=>{c.player=i===this.playerCrew;c.action=null;this.releaseEnable(c)})
  this.desk.dispatchL=this.desk.dispatchR=this.desk.hmiEnable=false;this.ai.release=null
 }
 get postFree(){const st=this.stationTrain;return !!st&&!this.estopIn&&!this.latched&&!st.seats.some(x=>x.p)&&!this.boardingNow()}
 get dayDone(){return !!(this.closing&&this.closed&&this.postFree&&!this.walkers.length&&!this.lanes.some(l=>l.length))}
 get changeSafe(){return this.postFree}
 get holding(){return this.trains.find(t=>t.phase==='hold')||null}
 get waiting(){return this.trains.find(t=>t.phase==='br2Hold')||null}
 get activeFaults(){return this.faults.filter(f=>f.active)}
 // ---- What the PLC senses (the HMI shows only these).
 get sensed(){
  const st=this.stationTrain
  return {
   blocks:Object.fromEntries(blocks.map(b=>[b.id,this.occupied(b.id)])),
   locks:st?st.seats.map(x=>x.sensed):null,
   floorUp:this.floor>.995,floorDown:this.floor<.005,frontGate:this.frontGate,
   estops:Object.fromEntries(panelIds.map(k=>[k,this.panels[k].estop])),enables:this.enables,enablesNeeded:this.enablePanels,
   airGates:this.gates.every(g=>g<.02)?'closed':this.gates.every(g=>g>.98)?'open':'moving',
   table:this.table.pos<.005?'ride':this.table.pos>.995?'storage':'moving',
   chain:this.chainOn,hold:this.holding?(this.holdOpen?'open':'closed'):'closed',
   speed:Math.max(...this.trains.filter(t=>t.phase!=='course'&&t.phase!=='storage').map(t=>Math.abs(t.v)),0),
   wind:this.sharedWind??8,trains:this.trains.filter(t=>t.phase!=='storage').length,air:this.air??118
  }
 }
 get chainOn(){return this.run&&this.liftRun&&this.desk.power&&!this.latched&&!this.estopIn}
 // Any E-stop in: the desk's or one of the four on the station walls.
 get estopIn(){return this.desk.estop||panelIds.some(k=>this.panels[k].estop)}
 get estopWhere(){return this.desk.estop?'DESK':station.panels[panelIds.find(k=>this.panels[k].estop)]?.name+' PANEL'}
 get frontGate(){return this.floor<.005?'open':this.floor>=gateShare-.001?'closed':'moving'}
 // An ENABLE counts only while the restraints are proven: a train standing in
 // the station, unlocked since it arrived, locked again and every seat's
 // lock sensed (MANUAL with the bypass passes the sensors).
 get enablePermit(){
  const st=this.stationTrain,d=this.desk
  return !!st&&!st.v&&this.locked&&!!st.unlocked&&d.power&&!this.estopIn&&!this.latched&&(st.seats.every(x=>x.sensed)||d.bypass&&d.mode==='manual')
 }
 // The dispatched train until it is out of the station block: the ENABLEs and
 // thumbs stay up until then (the player).
 get clearing(){const t=this.trainIn('station');return !!t&&(t.phase==='depart'||t.phase==='lift')&&!this.estopIn&&!this.latched}
 // Held at each panel. A dispatch needs all four, or with two attendants
 // the two rear ones (the player).
 get enablePanels(){return panelIds.filter(k=>this.crews.some(c=>c.panel===k))}
 get enables(){const ok=this.enablePermit||this.clearing;return Object.fromEntries(panelIds.map(k=>[k,ok&&this.panels[k].made]))}
 get allEnabled(){const en=this.enables;return this.enablePanels.every(k=>en[k])}
 get inhibits(){
  const d=this.desk,st=this.stationTrain,out=[]
  if(!d.power)out.push('CONTROL POWER OFF')
  if(this.estopIn)out.push(d.estop?'E-STOP PRESSED':'E-STOP PRESSED · '+this.estopWhere)
  else if(this.latched)out.push('E-STOP RESET NEEDED')
  if(this.activeFaults.length)out.push(this.activeFaults[0].text)
  if(!this.run)out.push(this.stopping?'RIDE STOPPING':'RIDE NOT STARTED')
  if(d.mode==='transfer')out.push('TRANSFER MODE')
  if(d.bypass&&d.mode==='auto')out.push('MAINT BYPASS ON')
  if(!st)out.push('NO TRAIN IN STATION')
  else{
   const n=st.seats.filter(x=>!x.sensed).length
   if(n&&!(d.bypass&&d.mode==='manual'))out.push(n+' RESTRAINT'+(n>1?'S':'')+' NOT LOCKED')
   // In AUTO the sequence takes the floor away; in MANUAL the operator does.
   if(d.mode!=='auto'&&this.floor>.005)out.push(this.floor>gateShare?'PLATFORM NOT RETRACTED':'FRONT GATE NOT OPEN')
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
 // The operator's request to advance a waiting train in manual or transfer.
 get canAdvance(){
  const d=this.desk
  if(!this.run||this.stopping||d.mode==='auto'||this.latched||this.estopIn)return false
  const onTable=this.trains.find(t=>t.phase==='table'),st=this.stationTrain
  if(d.mode==='transfer'&&this.waiting&&!onTable)return this.table.pos<.005
  if(d.mode==='manual'&&st)return !this.inhibits.length
  return !st&&this.floor<.005&&this.table.pos<.005&&!!(this.waiting||onTable)
 }
 // ---- Desk inputs.
 press(id,on=true){
  const d=this.desk
  if(id==='dispatchL'||id==='dispatchR'){d[id]=on;if(!on)this.twoHand=0;return true}
  if(id==='hmiEnable'){d.hmiEnable=on;return true}
  if(!on)return false
  if(id==='estop'){this.estop();return true}
  if(!d.power)return this.refuse('CONTROL POWER OFF')
  switch(id){
   case 'estopReset':
    if(this.estopIn)return this.refuse('E-STOP STILL PRESSED'+(d.estop?'':' · '+this.estopWhere))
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
 turn(id,value){
  const d=this.desk
  if(id==='mode'){
   const next=value??{auto:'manual',manual:'transfer',transfer:'auto'}[d.mode]
   if(next===d.mode)return false
   const circuit=['depart','lift','crest','hold','drop','course','br1','br2']
   if(next==='transfer'&&this.trains.some(t=>circuit.includes(t.phase)||t.phase==='stopped'&&circuit.includes(t.resume))){
    return this.refuse('TRANSFER REFUSED · TRAIN ON THE CIRCUIT')
   }
   this.stopSequence('MODE CHANGED')
   d.mode=next;this.record('MODE '+next.toUpperCase());return true
  }
  if(id==='bypass'){d.bypass=value??!d.bypass;this.record('MAINTENANCE BYPASS '+(d.bypass?'ON':'OFF'),d.bypass);return true}
  if(id==='panelPower'){d.power=value??!d.power;if(!d.power)this.halt('PANEL POWER OFF',true);else this.record('PANEL POWER ON');return true}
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
  if(this.estopIn||this.latched)return this.refuse('RIDE START REFUSED · E-STOP')
  if(this.activeFaults.length)return this.refuse('RIDE START REFUSED · '+this.activeFaults[0].text)
  if(this.alarms.length)return this.refuse('RIDE START REFUSED · ACKNOWLEDGE ALARMS')
  if(this.run&&!this.stopping)return false
  this.run=true;this.stopping=null
  // The chain runs with the ride in auto; manual starts it with LIFT START.
  this.liftRun=d.mode!=='manual'
  for(const t of this.trains)if(t.phase==='stopped'){t.phase=t.resume||'stopped';t.resume=null}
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
   if(['depart','lift','crest','br2','advance','toTable','storageIn','storageOut'].includes(t.phase)){t.resume=t.phase;t.phase='stopped'}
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
  this.release(t);return true
 }
 release(t){
  if(this.fault('hold')){this.refuse('HOLD BRAKE NOT OPEN');return}
  t.phase='drop';this.holdOpen=true;this.record('HOLD BRAKE OPEN · DROP');this.event('holdOpen');this.event('drop')
 }
 lockAll(){
  const t=this.stationTrain
  if(!t)return this.refuse('LOCK REFUSED · NO TRAIN IN STATION')
  if(this.locked)return false
  this.locked=true
  for(const x of t.seats)x.lock=true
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
  if(!this.locked&&t.seats.every(x=>!x.lock))return false
  this.locked=false
  for(const x of t.seats){x.lock=false;x.checked=false}
  t.unlocked=true
  this.signalsReset?.()
  this.record('UNLOCK ALL RESTRAINTS');this.event('unlock')
  return true
 }
 moveFloor(to){
  const t=this.stationTrain
  if(this.floorCmd===to&&Math.abs(this.floor-to)<.005)return false
  if(to===1&&!t)return this.refuse('EXTEND REFUSED · NO TRAIN IN STATION')
  if(to===1&&this.trains.some(x=>x.phase==='advance'||x.phase==='depart'))return this.refuse('EXTEND REFUSED · TRAIN MOVING')
  if(to===0&&t&&t.seats.some(x=>!x.sensed)&&!(this.desk.bypass&&this.desk.mode!=='auto'))return this.refuse('RETRACT REFUSED · RESTRAINTS NOT LOCKED')
  if(this.fault('floor'))return this.refuse('PLATFORM FAULT')
  if(this.estopIn)return this.refuse('PLATFORM REFUSED · E-STOP')
  this.floorCmd=to;this.record('PLATFORM '+(to?'EXTEND':'RETRACT'));this.event('floor')
  return true
 }
 // AUTO's floor: up whenever a train is parked with no dispatch under way.
 autoFloor(){
  const st=this.stationTrain
  if(this.desk.mode!=='auto'||!this.desk.power||!this.run||this.latched||this.estopIn||!st||st.v||this.sequence)return
  if(this.floorCmd!==1&&!this.fault('floor'))this.moveFloor(1)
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
  this.record(text);this.event('dispatch')
  this.afterDispatch?.(t)
 }
 // ---- Dispatch: two-hand, both ADVANCE & DISPATCH held together.
 dispatchStep(dt){
  const d=this.desk
  if(d.dispatchL&&d.dispatchR)this.twoHand+=dt;else this.twoHand=0
  if(this.twoHand<.25||this.twoHand-dt>=.25)return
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
  const onTable=this.trains.find(t=>t.phase==='table'),w=this.waiting
  // TRANSFER: the waiting train moves onto the table (upstream of the
  // station); a train on the table moves on into an empty station.
  if(d.mode==='transfer'&&w&&!onTable){
   if(this.table.pos>.005){this.refuse('ADVANCE REFUSED · TABLE NOT AT RIDE');return}
   w.phase='toTable';this.record('ADVANCE TO TRANSFER');this.event('advance');return
  }
  if(onTable){
   if(this.table.pos>.005){this.refuse('ADVANCE REFUSED · TABLE NOT AT RIDE');return}
   if(st){this.refuse('ADVANCE REFUSED · STATION OCCUPIED');return}
   if(this.floor>.005){this.refuse('ADVANCE REFUSED · PLATFORM NOT RETRACTED');return}
   onTable.phase='advance';this.record('ADVANCE TO STATION');this.event('advance');return
  }
  if(w&&!st){
   if(this.floor>.005){this.refuse('ADVANCE REFUSED · PLATFORM NOT RETRACTED');return}
   if(this.table.pos>.005){this.refuse('ADVANCE REFUSED · TABLE NOT AT RIDE');return}
   w.phase='advance';this.record('ADVANCE TO STATION');this.event('advance');return
  }
  if(w&&st){this.refuse('ADVANCE REFUSED · STATION OCCUPIED');return}
  this.refuse('ADVANCE REFUSED · NO TRAIN TO MOVE')
 }
 // ---- Transfer (HMI, with HMI ENABLE held, in TRANSFER mode).
 hmi(action){
  const d=this.desk
  if(!d.power)return false
  if(!d.hmiEnable)return this.refuse('HOLD HMI ENABLE')
  if(d.mode!=='transfer')return this.refuse('NOT IN TRANSFER')
  if(this.latched||this.estopIn)return this.refuse('E-STOP')
  const onTable=this.trains.find(t=>t.phase==='table'),stored=this.trains.find(t=>t.phase==='storage')
  // The table moves only with no train part way on or off it.
  const crossing=this.trains.some(t=>t.phase!=='table'&&!t.phase.startsWith('storage')&&carS(t.s).some(c=>c>zones.table[0]-1.3&&c<zones.table[1]+1.3))
  if((action==='tableStorage'||action==='tableRide')&&(crossing||onTable?.v))return this.refuse('TABLE REFUSED · TRAIN ON THE TABLE EDGE')
  if(action==='tableStorage'){
   this.table.cmd=1;this.record('TABLE TO STORAGE');this.event('table');return true
  }
  if(action==='tableRide'){this.table.cmd=0;this.record('TABLE TO RIDE');this.event('table');return true}
  if(action==='trainIn'){
   if(!onTable||this.table.pos<.995)return this.refuse('NO TRAIN ON TABLE AT STORAGE')
   if(onTable.seats.some(x=>x.p))return this.refuse('TRAIN NOT EMPTY')
   onTable.phase='storageIn';onTable.st=0;this.record('TRAIN TO STORAGE');return true
  }
  if(action==='trainOut'){
   if(!stored||this.table.pos<.995||onTable)return this.refuse('TABLE NOT READY')
   stored.phase='storageOut';stored.st=1;this.record('TRAIN FROM STORAGE');return true
  }
  return false
 }
 // ---- Faults.
 fault(id){return this.faults.find(f=>f.id===id&&f.active)}
 addFault(f){
  if(this.fault(f.id))return
  this.faults.push({active:true,at:this.time,cause:()=>false,...f})
  this.alarm(f.text)
  if(f.stop==='estop')this.halt(f.text,false)
  else if(f.stop)this.rideStop(f.text)
 }
 faultStep(dt){
  if(!this.faultRate||!this.run)return
  // Rates per hour of running at the 'occasional' setting (game values).
  const p=this.faultRate*dt/3600
  const r=this.random()
  if(r<p*.5)this.addFault({id:'air',text:'LOW AIR PRESSURE · BRAKES',stop:true,needsTech:true})
  else if(r<p*.9)this.addFault({id:'lift',text:'LIFT MOTOR OVERLOAD',stop:'estop',needsTech:true})
  else if(r<p*1.2)this.addFault({id:'hold',text:'HOLD BRAKE NOT PROVEN OPEN',stop:true,needsTech:true})
  else if(r<p*1.6)this.addFault({id:'floor',text:'PLATFORM PROX FAULT',stop:false,needsTech:true})
  else if(r<p*2.4&&this.stationTrain){
   const k=Math.floor(this.random()*CARS*SEATS)
   this.addFault({id:'prox',text:'ROW '+(Math.floor(k/SEATS)+1)+' SEAT '+(k%SEATS+1)+' LOCK PROX',stop:false,needsTech:true,seat:k})
  }
 }
 // Maintenance answers the booth phone and clears the fault.
 serviceStep(){
  for(const f of this.activeFaults){
   if(!f.needsTech)continue
   if(f.callAt==null){f.callAt=this.time;f.fixAt=this.time+90+this.random()*150;radio(this,'Booth','Maintenance to Iron Menace: '+f.text.toLowerCase()+'.')}
   if(this.time>=f.fixAt){
    f.needsTech=false;f.cause=()=>false
    radio(this,'Maintenance','Iron Menace, '+f.text.toLowerCase()+' is fixed. Acknowledge and restart when ready.')
    this.record('MAINTENANCE CLEAR · '+f.text)
   }
  }
 }
 // ---- Motion.
 tick(dt){
  this.time+=dt
  this.updateDay?.()
  this.dispatchStep(dt)
  this.faultStep(dt);this.serviceStep()
  this.air=118+Math.sin(this.time*.21)*3
  // Front floor and transfer table strokes.
  if(this.floor!==this.floorCmd&&!this.estopIn){
   const before=this.floor
   this.floor=clamp(this.floor+Math.sign(this.floorCmd-this.floor)*dt/floorTime,0,1)
   if((this.floor===0||this.floor===1)&&before!==this.floor)this.event('floorEnd')
  }
  if(this.table.pos!==this.table.cmd)this.table.pos=clamp(this.table.pos+Math.sign(this.table.cmd-this.table.pos)*dt/9,0,1)
  for(const t of this.trains)this.trainStep(t,dt)
  this.blockStep()
  // A controlled stop ends once every train has reached a stopping point.
  if(this.stopping&&!this.trains.some(t=>moving.has(t.phase))){
   this.run=false;this.liftRun=false;this.record('RIDE STOPPED · '+this.stopping.text);this.stopping=null;this.event('chainStop')
  }
  this.platformStep?.(dt)
 }
 // Automatic moves between blocks.
 blockStep(){
  const d=this.desk,go=this.run&&!this.stopping&&!this.latched&&!this.estopIn
  this.sequenceStep();this.autoFloor()
  const h=this.holding
  if(h&&!this.holdOpen&&go&&d.mode==='auto'&&this.time-h.heldAt>=holdTime&&!this.occupied('course')&&!this.occupied('br1'))this.release(h)
  for(const t of this.trains){
   if(t.phase==='br1Hold'&&go&&!this.occupied('br2')&&this.table.pos<.005){t.phase='br2';this.event('brakeOpen')}
   if(t.phase==='br2Hold'&&go&&d.mode==='auto'&&!this.occupied('station')&&this.floor<.005&&this.table.pos<.005){t.phase='advance';this.record('ADVANCE');this.event('advance')}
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
    toward(speeds.chain,.9)
    if(t.s>=zones.chain[0]+1.5)t.phase='lift'
    break
   }
   case 'lift':{
    toward(this.chainOn?speeds.chain:0,this.chainOn?1.2:6)
    if(t.s>=zones.chain[1]){t.phase='crest';this.event('crest')}
    break
   }
   case 'crest':{
    if(!run){toward(0,3);break}
    if(stopAt(marks.hold,1.4,.8,.9)){t.phase='hold';t.heldAt=this.time;this.holdOpen=false;this.record('HOLDING BRAKE');this.event('hold')}
    break
   }
   case 'drop':{
    const a=-g*slope(t.s)-.018*g-.0011*t.v*t.v
    t.v=Math.max(t.s<marks.hold+3?.35:0,t.v+a*dt)
    if(t.s>=L){t.phase='course';t.courseT=0;t.courseV0=t.v;t.courseDur=courseTime(t.v);this.holdOpen=false;this.event('course')}
    break
   }
   case 'course':{
    t.courseT+=dt
    const k=Math.min(1,t.courseT/t.courseDur)
    t.v=t.courseV0+(speeds.brakeEntry-t.courseV0)*k
    if(k>=1){t.phase='br1';t.s=0;t.v=speeds.brakeEntry;this.event('return')}
    return
   }
   case 'br1':{
    // Trims to the transfer speed when the final brake is free, else stops.
    const free=this.run&&!this.stopping&&!this.latched&&!this.estopIn&&!this.occupied('br2')&&this.table.pos<.005
    if(free&&t.s>zones.br1[0]){toward(speeds.tyre,6);if(t.s>=zones.br2[0]){t.phase='br2'}}
    else if(t.s>=zones.br1[0]-1&&stopAt(marks.br1,speeds.brakeEntry,6,6)){t.phase='br1Hold';this.event('brakeClose');this.record('TRAIN ON BLOCK BRAKE')}
    break
   }
   case 'br2':{
    if(!run&&!this.stopping){toward(0,3);break}
    if(stopAt(marks.br2,speeds.tyre,1.2,1.2)){t.phase='br2Hold';this.event('brakeClose')}
    break
   }
   case 'advance':case 'toTable':{
    if(!run&&!this.stopping){toward(0,2);break}
    const mark=t.phase==='toTable'?marks.table:marks.station
    const fast=t.s<zones.approach[0]?speeds.tyre:speeds.station
    if(stopAt(mark,fast,1,.6)){
     if(t.phase==='toTable'){t.phase='table';this.record('TRAIN ON TRANSFER TABLE')}
     else this.arrived(t)
    }
    break
   }
   case 'storageIn':{t.st=Math.min(1,t.st+dt/14);if(t.st>=1){t.phase='storage';this.record('TRAIN STORED')}return}
   case 'storageOut':{t.st=Math.max(0,t.st-dt/14);if(t.st<=0){t.phase='table';t.s=marks.table;this.record('TRAIN ON TRANSFER TABLE')}return}
   // The chain's motor brake stops a train on the lift within about half
   // a second; tyre drives and brakes stop it on the flat (rates estimated).
   case 'stopped':{toward(0,['lift','depart','crest'].includes(t.resume)?7:3.5);break}
   default:t.v=0
  }
  t.s=Math.min(L,t.s+t.v*dt)
 }
 arrived(t){
  t.phase='station';t.v=0;t.s=marks.station;this.locked=true;t.unlocked=false;t.opened=null
  this.record('TRAIN IN STATION');this.event('arrive')
  if(t.dispatchedAt>0){
   this.cycles++
   const n=t.seats.filter(x=>x.p).length
   this.riders+=n
  }
  this.arrivedPlatform?.(t)
 }
}
Object.assign(IronMenace.prototype,platformMethods)
