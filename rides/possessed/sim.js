// Possessed: the station and its operation, DOM-free.
//
// From the videos: the station sits in the middle of the U; the train hangs
// under a yellow box girder; guests wait behind a row of silver row gates on
// the load side (a grey block building at its front end); the exit side has
// orange railings with a shelf of grey bins; the operator's booth (grey
// siding, a big window over the platform, teal corner posts) stands at the
// front end of the exit side; seven cars, two rows of two, orange
// over-the-shoulder harnesses.
// The Vertical Velocity photo supplies the layout. The player's Dorney
// corrections put RIDE ON above TEST, E STOP above RIDE STOP and a pair
// of uncovered guarded DISPATCH buttons along the bottom. See desk.js.
// From the player: two attendants, each with a post at the back of the
// platform, an ENABLE button at the load-side post; the harnesses lock on
// their own; bins on the exit side; the all clear is a thumbs up.
// Estimated (see REALISM.md): what each control does beyond its label
// (TROUBLE RESET clears faults, RIDE RESET re-arms after an E-stop, RIDE ON
// energises the ride, ENABLE arms DISPATCH until something changes), that
// the gates are held shut while the train is away, who checks which seat,
// the queue layout, the fault list, the dimensions.
import {staffing,roster} from './staffing.js'
import {service} from './service.js'
import {newGates,stepGates} from './gates.js'
import {Launch,creep} from './launch.js'
import {geo,CARS,carAt,rowOffset,floorY,pitch} from './track.js'
import {record,radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {checks,seatTraits,BAR,nextPart} from './checks.js'

// 7yQ9BDrO6I4: break at ~12.15 s, clack at 12.25, first drive at 17.45.
export const contactStroke=.21,dispatchDelay=5.3
// From the Vertical Velocity (Six Flags Great America Impulse) control
// system video narrated by its 2014 lead: the harnesses unlock by
// themselves when the train arrives and lock again 15 s later; the
// cool-down between launches starts when the train parks, 115 s there now.
export const unlockWindow=15,coolDown=115
// The startup horn on START AUTO (the same video, 5:26-5:35): a two-tone
// horn, 550 and 638 Hz, eight beeps 1.22 s apart for a normal quick start.
// After an E-stop or the first start of the day it plays much longer and
// the beeps get further apart. The longer pattern is an estimate.
export const hornGap=1.22
export function hornBeeps(long){
 const t=Array.from({length:8},(_,i)=>i*hornGap)
 if(long)for(let gap=hornGap*1.25;t.length<14;gap*=1.25)t.push(t.at(-1)+gap)
 return t
}
export const ROWS=CARS*2,ACROSS=2,SEATS=ROWS*ACROSS
// Six Flags' Possessed page: 52 in minimum, 78 in maximum.
export const minHeight=52,maxHeight=78
// Row r: 0 is the front row of the front car (towards +x, the twisted spike).
export const rowX=r=>carAt(0,r>>1)+rowOffset(r)
// Place each divider halfway between neighbouring boarding lines.
// Gate centres and seat centres differ slightly on alternate rows.
export const laneX=r=>rowX(r)+.3
const laneWidth=pitch/2
export const gateX=r=>(laneX(r)+laneX(r^1))/2+(r&1?-.5:.5)*laneWidth
// Seat across: 0 on the load side (-z), 1 on the exit side (+z).
export const seatZ=a=>a?.37:-.37
const H=geo.stationHalf,laneEnd=gateX(0)+laneWidth/2
export const station={
 floorY,
 laneWidth,
 laneStart:gateX(ROWS-1)-laneWidth/2,
 laneEnd,
 gateZ:-1.9,            // the row gates on the load side
 laneZ:[-2.45,-3.0],    // the two places behind each row gate
 walkZ:-3.7,            // the walkway behind the row lanes
 entry:[-H-1.4,-3.7],   // where the queue reaches the platform
 exitZ:2.05,            // the exit-side walkway beside the train
 binZ:3.05,             // the bin shelf along the exit railing
 shelves:[-6.25,-2.15,1.3,6.79],
 railZ:3.55,
 exitGate:[4.28,3.55], // paired leaves in the exit railing, toward the booth
 away:[14.8,11.5],
 booth:{x:H+1.28,z:2.7,w:3.2,d:2.6},
 // The platform's front edge (the booth's front wall is flush with it).
 front:H+3.05,
 rear:-H-3,
 // The attendants' posts at the back (rear) end of the platform, one each
 // side of the track; the load-side post has the ENABLE button. Each
 // attendant waits, signals and rides out the cycle at their post.
 areas:[{x0:-H-2.6,x1:-H-1.6,z0:-2.95,z1:-1.71},{x0:-H-2.6,x1:-H-1.6,z0:1.71,z1:2.95}],
 post:[[-H-2.1,-2.33],[-H-2.1,2.33]],
 block:{x0:laneEnd+.24,x1:21.55,z0:-2.3,z1:-8.5}
}
// Light curtains across the track at the front and the back of the
// station, between the yellow posts on the platform edges (track address,
// metres). The train itself passes through them, so they are muted while
// any car is in the beam.
export const curtains=[{name:'front',s:station.front-.06},{name:'rear',s:station.rear+.11}]
const trainHalf=(CARS*pitch)/2
export const curtainMuted=(t,c)=>Math.abs(t.s-c.s)<trainHalf+.6
// Return from the last row divider to the queue-side corner of the
// load post. The attendant gate swings along the inside of this run.
export const loadFence=[
 [station.areas[0].x1,station.areas[0].z0],
 [station.laneStart,station.areas[0].z0],
 [station.laneStart,station.gateZ]
]
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

export class Possessed{
 constructor({role='operator',faultRate=0,testCycles=0,windLimit=40}={}){
  Object.assign(this,{role,faultRate,windLimit,time:0,history:[],radio:[],feed:[],events:[],conduct:[],
   riders:0,cycles:0,testsDone:0,testCycles,closed:false,tech:null,run:true,flashAt:-99})
  this.train=new Launch(0);this.train.phase='stopped'
  this.contacts=0 // station heads: 0 seated, 1 fully retracted
  this.dispatchAt=null
  this.releaseUntil=0
  this.seats=Array.from({length:ROWS},(_,r)=>[0,1].map(a=>({r,a,p:null,h:1,target:1,stroke:null,belt:0,buckled:false,checks:0,push:0,tug:0,yank:0,snug:0,pushes:0,locked:false,checked:false})))
  this.lanes=Array.from({length:ROWS},()=>[])
  this.walkers=[]
  this.binItems=[];this.lostFound=[];this.recovered=0
  // The desk. Keys and selectors hold their position; lamps are outputs.
  this.desk={power:true,system:'auto',mode:'auto',pump:true,rideOn:true,latched:false,entrance:false,exit:false,operatorGates:role!=='operator',estop:[false,false],test:false,jog:0,home:false,releaseHeld:false,dispatchHeld:false}
  // The PLC: running an auto program (fans on, the brake run open) or
  // stopped and waiting for START AUTO. stop says why it last stopped.
  this.run=true;this.stop=null;this.horn=null;this.longStart=false
  this.coolFrom=-1e9;this.unlockDue=false;this.exitQuirk=false;this.enableHeld=false
  this.curtain=curtains.map(c=>({...c,blocked:false}))
  // DISPATCH is armed by the ENABLE button at the load-side post.
  this.enabled=false
  this.gates=newGates(ROWS)
  this.boothOp={x:station.booth.x,z:station.booth.z+.39,heading:Math.PI}
  this.faults=[]
  this.signals=[{state:'none',at:0},{state:'none',at:0}]
  this.crews=[0,1].map(side=>({side,x:station.post[side][0],z:station.post[side][1],state:'post',row:-1,t:0,heading:Math.PI/2,gate:0,pulls:Array(side?1:ROWS).fill(false)}))
  this.cycleAt=-99;this.homeAt=0;this.dispatchReady=false
  this.group=SEATS
  this.player=role==='staff'?null:role
  // Counters the career evaluation reads (engine/career.js snapshot).
  this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={served:0,wait:0,busyIntervals:[]}
  this.lastDispatch=null;this.dispatchLine=0
  this.roster=roster()
  this.setup()
  record(this,'CONTROL POWER ON · AUTO')
 }
 event(name){this.events.push(name)}
 // A rotation change: the relief takes this post with the station as it is.
 // An attendant mid-check walks back to the post and the checks restart.
 handover(role){
  const was=this.player
  if(this.radioHold&&!this.peers?.[0]&&!this.peers?.[1])this.radioHold=role==='attendant'?'Load':role==='unload'?'Exit':'Booth'
  this.role=role;this.player=role==='staff'?null:role
  this.resetChecks()
  for(const c of this.crews)if(!this.atPost(c))this.startAction(c,'return')
  if(was==='operator'||role==='operator')this.ai={t:0,step:'idle'}
  radio(this,'Operations','Post change · '+({operator:'Booth',attendant:'Load',unload:'Exit',staff:'Observer'})[role])
 }
 // Both posts can change hands: the train home with nobody on it, or the
 // park closed and the station empty.
 get postFree(){return this.home&&!this.desk.estop.some(Boolean)&&!this.all.some(x=>x.p)&&!this.walkers.some(p=>p.st==='boarding'||p.st==='sitting')}
 get dayDone(){return !!(this.closing&&this.closed&&!this.weatherHold&&!this.lanes.some(l=>l.length)&&this.home&&!this.all.some(x=>x.p)&&!this.walkers.length)}
 get all(){return this.seats.flat()}
 get parked(){return this.train.phase==='stopped'&&Math.abs(this.train.s)<.04}
 get home(){return this.parked&&this.contacts===0}
 get dispatching(){return this.train.phase==='dispatch'}
 get away(){return !this.home}
 get seated(){return this.all.filter(x=>x.p&&x.p.st==='seated')}
 get loading(){return this.walkers.some(p=>p.st==='boarding')||this.all.some(x=>x.p&&x.p.st!=='seated')}
 get unloading(){return this.all.some(x=>x.p?.rode)}
 get windy(){return this.wind>this.windLimit}
 fault(id){return this.faults.find(f=>f.id===id)}
 // What the PLC can sense. The HMI and lamps show only these.
 get sensed(){
  return {home:this.home,parked:this.parked,contacts:this.contacts===0,clear:this.contacts===1,locked:this.all.map(x=>this.contacts===0&&x.locked&&!x.switchFault),
   entranceClosed:this.gates.entrance===0,exitClosed:this.gates.exit===0,operatorLocked:this.operatorLocked,
   pump:this.desk.pump&&this.desk.power,estop:this.desk.estop.some(Boolean),
   auto:this.desk.mode==='auto'&&this.desk.system==='auto',rideOn:this.desk.rideOn,enable:this.enabled,
   wind:this.wind,speed:Math.abs(this.train.jogSpeed||this.train.v)*2.237,
   pass:this.train.pass,phase:this.train.phase,faults:this.faults.filter(f=>f.active).map(f=>f.text),
   run:this.run,curtains:this.curtain.map(c=>c.blocked||this.fault('curtain')?.curtain===c.name),muted:this.curtain.map(c=>curtainMuted(this.train,c)),swings:this.train.swings}
 }
 // The booth requests magnet release. The contacts prove both leaves
 // closed separately from where the selector happens to point.
 get staffReleased(){return !!this.desk.operatorGates&&this.desk.power&&this.home}
 get operatorLocked(){return !this.desk.operatorGates&&this.crews.every(c=>c.gate===0)}
 get enableLamp(){
  const d=this.desk
  if(!d.power||d.latched||d.estop.some(Boolean)||!this.run)return false
  if(this.dispatching||this.inFlight||this.enabled)return true
  return this.home&&this.operatorLocked&&!d.entrance&&!d.exit&&!this.gates.entrance&&!this.gates.exit&&
   this.all.every(x=>x.locked&&!x.switchFault)&&Math.floor(this.time*2)%2===0
 }
 // Every condition the PLC checks before it lights DISPATCH, as text.
 get inhibits(){
  const d=this.desk,o=[]
  if(!d.power)o.push('CONTROL POWER OFF')
  else{
   if(d.estop.some(Boolean))o.push('E-STOP PRESSED')
   else if(d.latched)o.push('RIDE RESET NEEDED')
   if(this.faults.some(f=>f.active))o.push('FAULT ACTIVE')
   if(!d.rideOn&&!d.latched&&!d.estop.some(Boolean))o.push('RIDE NOT ON')
   if(d.system==='off'||d.mode!=='auto')o.push('NOT IN AUTO')
   else if(!this.run||d.system==='start')o.push(this.horn?'STARTING':'START AUTO NEEDED')
   if(!d.pump)o.push('PUMP OFF')
   if(d.test)o.push('LIM TEST')
   if(this.curtain.some(c=>c.blocked))o.push('LIGHT CURTAIN')
   if(this.weatherHold)o.push('WEATHER HOLD')
   if(this.workHold)o.push('SERVICE HOLD')
   if(!this.home)o.push('TRAIN NOT HOME')
   if(this.gates.entrance||d.entrance)o.push('ENTRANCE GATES OPEN')
   if(this.gates.exit||d.exit)o.push('EXIT GATE OPEN')
   if(!this.operatorLocked)o.push('OPERATOR GATES NOT LOCKED')
   const open=this.all.filter(x=>!x.locked||x.switchFault).length
   if(open)o.push(open+' HARNESS'+(open>1?'ES':'')+' NOT LOCKED')
   if(this.windy)o.push('HIGH WIND')
   if(this.coolLeft>0)o.push('COOL DOWN '+Math.ceil(this.coolLeft)+' S')
   if(!o.length&&(!this.enabled||this.crews.some(c=>!this.atPost(c))))o.push('NO DISPATCH ENABLE')
  }
  return o
 }
 // What the PLC wants before it accepts ENABLE from the load-side post.
 get enableBlocks(){
  const d=this.desk,o=[]
  if(!d.power||!d.pump||d.estop.some(Boolean)||d.latched||!d.rideOn||!this.run)o.push('RIDE NOT READY')
  if(this.radioHold||this.shortHanded)o.push('CREW HOLD')
  if(this.workHold||this.weatherHold||this.faults.length||d.test||d.mode!=='auto')o.push('SYSTEM HOLD')
  if(!this.home)o.push('TRAIN NOT HOME')
  if(this.crews.some(c=>!this.atPost(c)))o.push('CREW ON PLATFORM')
  if(this.gates.entrance||this.gates.exit||d.entrance||d.exit)o.push('GATES OPEN')
  if(!this.operatorLocked)o.push('OPERATOR GATES NOT LOCKED')
  if(this.all.some(x=>!x.locked||x.switchFault))o.push('HARNESS NOT LOCKED')
  return o
 }
 get canDispatch(){return !this.inhibits.length}
 get coolLeft(){return Math.max(0,coolDown-(this.time-this.coolFrom))}
 // The LIM cooling fans run whenever the ride is on; an E-stop drops them
 // and the station goes quiet.
 get fans(){return this.plant.fan&&this.desk.power&&this.desk.rideOn}
 // Stopped off the mark after a stop: brought in by hold-to-run.
 get recovering(){return this.run&&this.desk.mode==='auto'&&!this.parked&&(this.train.phase==='stopped'||this.train.phase==='drive')}
 get releaseReady(){return this.desk.power&&this.home&&this.desk.pump&&!this.desk.estop.some(Boolean)}
 get releasing(){return (this.time<this.releaseUntil||this.desk.releaseHeld)&&this.releaseReady}
 get canRelease(){return this.releaseReady&&!this.releasing&&this.all.some(x=>x.h<1||x.locked)}
 // ENABLE, at the load-side post.
 enable(){
  if(this.enabled)return true
  const b=this.enableBlocks
  if(b.length)return false
  this.enabled=true;this.enabledAt=this.time
  record(this,'DISPATCH ENABLE · LOAD POST');this.event('enable')
  return true
 }
 // ---- Desk actions ----
 // Momentary push buttons report press and release; the held ones
 // (DISPATCH in hold-to-run, HARNESS RELEASE, HOME POSITION, TEST, the
 // jogs) act only while held.
 press(name,on=true){
  const d=this.desk
  if(on)this.reachControl={name,at:this.time}
  if(name==='dispatch'||name==='dispatchLeft'){
   d[name+'Down']=on
   d.dispatchHeld=d.dispatchDown||d.dispatchLeftDown||false
   if(!on)return false
   return this.recovering?true:this.dispatch()
  }
  if(name==='release'){
   if(!on){d.releaseHeld=false;return false}
   if(!this.releaseReady){if(this.player==='operator')this.denied++;return false}
   this.unlock(this.time,'HARNESS RELEASE');d.releaseHeld=true;return true
  }
  if(name==='test'){
   if(on&&this.dispatching)this.cancelDispatch()
   d.test=on
   if(on)record(this,this.home&&this.run?'LIM TEST':'LIM TEST · TRAIN NOT HOME')
   return
  }
  if(name==='estop0'&&!d.estop[0]){d.estop[0]=true;this.emergency();return}
  if(name==='rideStop'&&d.power&&on){this.halt('quick','QuickStop on OP1 pressed');return}
  if(name==='troubleReset'){if(on)this.troubleReset();return}
  if(name==='rideOn'){if(on)this.rideOnPress();return}
  if(name==='jogF'||name==='jogR'){d.jog=on?(name==='jogF'?1:-1):0;return}
  if(name==='home'){d.home=on;if(on)this.goHome();return}
 }
 pullEstop(i){if(this.desk.estop[i]){this.practiceStop=false;this.desk.estop[i]=false;record(this,'E-STOP '+(i+1)+' PULLED OUT')}}
 turn(name,value){
  this.reachControl={name,at:this.time}
  const d=this.desk
  if(name==='power'){
   if(!value)this.halt('power','Control power off',true)
   d.power=value;record(this,'CONTROL POWER '+(value?'ON':'OFF'))
   if(!value){d.pump=false;d.system='off';d.rideOn=false;this.enabled=false}else this.longStart=true
   return
  }
  if(name==='system'){
   if(value!=='auto'&&this.dispatching)this.cancelDispatch()
   if(value==='start')return this.startAuto()
   if(value==='off'){this.horn=null;if(this.run)this.halt('off','System off',true)}
   d.system=value;record(this,'SYSTEM '+value.toUpperCase());return
  }
  if(name==='mode'){if(value!=='auto'&&this.dispatching)this.cancelDispatch();d.mode=value;d.home=false;if(this.train.phase==='drive'&&value!=='auto')this.train.hold=false;record(this,(value==='auto'?'AUTO':'MANUAL')+' MODE SELECTED');return}
  if(name==='reset'){this.reset();return}
  if(name==='operatorGates'){
   d.operatorGates=!!value
   if(value){this.enabled=false;this.enableHeld=false;if(this.dispatching)this.cancelDispatch()}
   record(this,value?(this.home?'OPERATOR GATES UNLOCK':'OPERATOR GATES HELD LOCKED · TRAIN NOT HOME'):'OPERATOR GATES LOCK')
   this.event('magnet')
   return
  }
  if(name==='entrance'||name==='exit'){
   if(value&&!d[name]&&this.home){this.resetChecks();this.event('magnet')}
   // The entrance gates start the load spiel on the station speakers.
   if(name==='entrance'&&value&&!d.entrance&&this.home){this.event('spiel');feed(this,'Load spiel plays on the station speakers.',{who:'PA'})}
   d[name]=value
   if(name==='exit'&&!value)this.exitQuirk=false
   if(value&&this.away&&!(name==='exit'&&this.exitQuirk))record(this,(name==='entrance'?'ENTRANCE GATES':'EXIT GATE')+' HELD CLOSED · TRAIN NOT HOME')
   return
  }
 }
 // START AUTO (the key, sprung back to AUTO): the startup horn, then the
 // program runs. Refused with the E-stop circuit open or the ride off.
 startAuto(){
  const d=this.desk
  if(!d.power||d.estop.some(Boolean)||d.latched){record(this,'START REFUSED · E-STOP CIRCUIT',true);return}
  if(this.workHold||!d.pump||d.test){record(this,'START REFUSED · SYSTEM HOLD',true);return}
  if(!d.rideOn){record(this,'START REFUSED · RIDE NOT ON',true);return}
  if(this.faults.some(f=>f.active)){record(this,'START REFUSED · FAULT ACTIVE',true);return}
  if(this.train.phase!=='stopped'&&this.train.phase!=='idle'){record(this,'START REFUSED · TRAIN MOVING',true);return}
  if(this.horn||this.run&&d.system==='auto')return
  const long=this.longStart
  d.system='start';this.startAt=this.time
  this.horn={at:this.time,beeps:hornBeeps(long),next:0,long}
  this.horn.end=this.horn.beeps.at(-1)+hornGap
  record(this,'START AUTO'+(long?' · FULL START':''))
 }
 // RIDE RESET (keyed): re-arms the ride after an emergency stop, once the
 // mushroom is pulled out.
 reset(){
  const d=this.desk
  if(d.estop.some(Boolean)){record(this,'RESET REFUSED · E-STOP STILL PRESSED',true);return}
  const was=d.latched
  d.latched=false
  record(this,'RIDE RESET'+(was?' · E-STOP CIRCUIT RE-ARMED':''))
 }
 // TROUBLE RESET: clears every fault whose cause has gone. A light curtain
 // needs a supervisor; the other ride errors need maintenance.
 troubleReset(by){
  let n=0,held=null
  for(const f of this.faults){
   if(!f.active||!f.resettable||f.cause?.()||f.equipment&&!f.repaired)continue
   if(f.supervisor&&by!=='supervisor'||f.needsTech&&by!=='maintenance'){held=f;continue}
   f.active=false;n++
  }
  this.faults=this.faults.filter(f=>f.active)
  record(this,'TROUBLE RESET'+(n?' · '+n+' CLEARED':'')+(held?' · '+(held.supervisor?'SUPERVISOR':'MAINTENANCE')+' RESET NEEDED':''))
 }
 // RIDE ON: energises the ride again after an E-stop or control power off.
 rideOnPress(){
  const d=this.desk
  if(!d.power||d.estop.some(Boolean)||d.latched)return
  if(!d.pump){d.pump=true;record(this,'HYDRAULIC PUMP ON');this.event('pump')}
  if(d.rideOn)return
  d.rideOn=true;record(this,'RIDE ON')
 }
 // Every stop: the program ends, the stators drop out and the brake run
 // closes. A moving train swings until the brake run holds it. The pins
 // that connect the harnesses lift off the train. RIDE STOP is Intamin's
 // quick stop: on Wicked Twister, Cedar Fair's sister ride, a quick stop
 // parks the train again by itself (Six Flags disabled that on Vertical
 // Velocity). An E-stop or a light curtain leaves it in the brake run.
 halt(kind,text,quiet=false){
  const d=this.desk,t=this.train
  if(this.dispatching)this.cancelDispatch()
  d.jog=0;d.test=false;d.dispatchDown=d.dispatchLeftDown=d.dispatchHeld=false;this.enableHeld=false
  if(d.system==='start')d.system='auto'
  const was=this.run||this.horn
  this.horn=null;this.run=false;this.enabled=false;this.exitQuirk=false;d.home=false
  if(['launch','return','creep','drive'].includes(t.phase)){t.estop=true;t.limOn=false;t.hold=false;t.phase='coast'}
  if(this.inFlight)this.interrupted=true
  this.parkAfter=kind==='quick'
  if(!was&&this.stop&&kind!=='estop'&&(this.stop.kind==='estop'||kind==='quick')){this.parkAfter=false;return}
  this.stop={kind,text,at:this.time}
  if(!quiet)record(this,text.toUpperCase(),kind!=='quick')
  this.event('halt')
 }
 postStop(down){
  if(this.playerSide!==0||!this.atPost(this.crews[0]))return false
  if(down&&!this.desk.estop[1]){
   this.desk.estop[1]=true;this.emergency('LOAD POST')
  }else if(!down)this.pullEstop(1)
  return true
 }
 emergency(source='OP1'){
  const d=this.desk
  this.halt('estop','EmergencyStop on '+source+' pressed',true)
  d.latched=true;d.rideOn=false;this.longStart=true
  record(this,'EMERGENCY STOP · '+source,true);this.event('estop')
 }
 get manualReady(){
  const d=this.desk
  return this.operatorLocked&&d.mode==='manual'&&d.power&&d.rideOn&&d.pump&&!d.latched&&!d.estop.some(Boolean)&&!d.test&&
   !this.faults.length&&!this.workHold&&this.train.inStation&&!d.entrance&&!d.exit&&!this.gates.entrance&&!this.gates.exit&&
   !this.releasing&&this.crews.every(c=>this.atPost(c))&&this.all.every(x=>x.locked&&!x.switchFault)&&!this.loading&&!this.unloading
 }
 goHome(){
  // HOME POSITION (push and hold): in manual, the stators creep the
  // train to the mark while the button is held.
  const d=this.desk,t=this.train
  if(!this.manualReady||t.phase!=='stopped'||this.parked)return
  t.phase='creep';t.limOn=true;t.estop=false;t.homing=true
  record(this,'HOME POSITION')
 }
 // Unlock every harness (the hydraulic valves open and the bars lift until
 // `until`, or for as long as HARNESS RELEASE is held). Riders unbuckle
 // first: a fastened belt holds the harness down. The crew unclips the
 // belts on the seats they closed empty.
 unlock(until,text){
  for(const x of this.all){x.locked=false;x.checked=false;x.pulled=false;x.target=1;x.unclipAt=x.p&&x.buckled?this.time+.15+.6*(1-(x.p.cooperation??.5)):0;if(!x.unclipAt)x.buckled=false;x.checks=0;x.pushes=0;x.snug=0;x.barPending=false}
  record(this,text);this.event('release')
  this.resetChecks();this.releaseUntil=Math.max(this.releaseUntil,until)
 }
 // A HARNESS RELEASE held for `hold` seconds (the simulated operator).
 release(hold=2.5){
  if(!this.canRelease){if(this.player==='operator')this.denied++;return false}
  this.unlock(this.time+hold,'HARNESS RELEASE')
  return true
 }
 dispatch(){
  const inh=this.inhibits
  if(this.shortHanded||this.radioHold)return false
  if(inh.length){record(this,'DISPATCH REFUSED · '+inh[0]);this.event('refused');if(this.player==='operator')this.denied++;return false}
  if(this.player==='operator'&&this.signals.some(sg=>sg.state!=='clear'))noteConduct(this,'noAllClear',this.signals.some(sg=>sg.state==='stop')?'a stop signal was up':'','operator')
  // Only the attendant sees belts and loose articles; the PLC does not.
  const side=this.playerSide
  if(side>=0){
   const miss=this.seats.map(row=>row[side]).find(x=>x.p&&(!x.buckled||x.p.phoneOut||x.p.item&&!x.p.itemTaken))
   if(miss)noteConduct(this,'missedLoose','row '+(miss.r+1)+(miss.buckled?' · phone out':' · belt open'),this.role)
  }
  this.reachControl={name:"dispatch",at:this.time}
  this.dispatchAt=this.time
  this.watch=this.signals.map(s=>({...s}))
  this.train.phase='dispatch';this.train.limOn=false
  this.resetChecks()
  this.event('contact')
  record(this,'CONTACTS RETRACTING')
  return true
 }
 cancelDispatch(){
  this.train.phase='stopped';this.dispatchAt=null;this.enabled=false
  this.homeAt=this.time
  record(this,'DISPATCH CANCELLED')
 }
 startLaunch(){
  const riders=this.all.filter(x=>x.p).length
  for(const x of this.all)if(x.p?.phoneOut&&this.controlled(x.a)&&x.p.phoneAt>=this.dispatchAt){
   noteConduct(this,'missedLoose','row '+(x.r+1)+' · phone during launch delay',x.a?'unload':'attendant')
  }
  this.train=new Launch(riders,this.all);this.train.start();this.inFlight=true;this.interrupted=false;this.plant.prevHeat=0
  this.dispatchAt=null
  for(const x of this.all)if(x.p)x.p.st='riding'
  this.cycles++;this.cycleAt=this.time
  // Full-queue pace: the spacing of dispatches while a full load waited.
  if(riders&&this.lastDispatch!=null&&this.dispatchLine>=SEATS)this.stats.busyIntervals.push(this.time-this.lastDispatch)
  if(riders){this.lastDispatch=this.time;this.dispatchLine=(this.line?.people.length||0)+(this.line?.fast.length||0)}
  if(!riders)this.testsDone++
  record(this,riders?'DISPATCH · '+riders+' RIDERS':'DISPATCH · TEST CYCLE');this.event('dispatch')
 }
 // ---- Simulation ----
 tick(dt){
  this.time+=dt
  this.staffStep(dt)
  this.plantStep(dt)
  this.windStep(dt)
  this.deskStep(dt)
  this.trainStep(dt)
  this.gateStep(dt)
  if(this.updateDay&&(this.dayClock=(this.dayClock||0)+dt)>=.1){this.dayClock=0;this.updateDay()}
  this.line?.update(dt,null,1)
  this.queueStep(dt)
  this.guestStep(dt)
  this.crewStep(dt)
  this.lateStep()
  this.curtainStep()
  if(this.player!=='operator')this.operatorAI(dt)
  this.faultStep(dt)
  this.serviceStep()
 }
 windStep(){
  this.wind=this.time<this.gustUntil?this.windLimit+6:this.sharedWind??9
  const f=this.fault('wind')
  if(this.windy&&!f){this.faults.push({id:'wind',text:'HIGH WIND '+Math.round(this.wind)+' MPH',active:true,resettable:true,cause:()=>this.wind>this.windLimit-4});record(this,'HIGH WIND · DISPATCH INHIBITED',true)}
 }
 deskStep(dt){
  const d=this.desk,h=this.horn
  // The startup horn, then the program runs and the key springs to AUTO.
  if(!this.releaseReady){d.releaseHeld=false;this.releaseUntil=0}
  if(h&&(!d.power||!d.pump||!d.rideOn||d.latched||d.estop.some(Boolean)||this.faults.some(f=>f.active)||this.workHold||d.test)){
   this.halt('fault','Startup interrupted');return
  }
  if(h){
   while(h.next<h.beeps.length&&this.time-h.at>=h.beeps[h.next]){h.next++;this.event('horn')}
   if(this.time-h.at>=h.end){
    this.horn=null;this.run=true;this.longStart=false;this.stop=null;d.system='auto'
    const t=this.train;t.estop=false;t.limOn=true
    record(this,'AUTO CYCLE RUNNING')
    // A Vertical Velocity bug: with the exit gate selector left at OPEN,
    // starting the ride released the exit gate with no train in the station.
    if(d.exit&&!this.parked){this.exitQuirk=true;record(this,'EXIT GATE RELEASED · TRAIN NOT HOME',true)}
   }
  }
  // ENABLE drops out as soon as anything it proved changes.
  if(this.enabled&&this.enableBlocks.length){this.enabled=false;record(this,'DISPATCH ENABLE DROPPED')}
 }
 trainStep(dt){
  const t=this.train,was=t.phase,d=this.desk
  const jog=d.jog&&was==='stopped'&&this.manualReady
  // The harness pins are down only with the train on the mark and the
  // program running; any stop lifts them off the train.
  const target=this.parked&&!jog&&this.run?0:1
  const before=this.contacts
  if(!this.headStall)this.contacts=Math.max(0,Math.min(1,this.contacts+(target?1:-1)*dt/contactStroke))
  if(before===0&&this.contacts>0&&!this.dispatching)this.event('contact')
  // Arrival: the harnesses unlock by themselves for 15 s once the pins
  // are back on the train, then lock again.
  if(this.unlockDue&&this.home){this.unlockDue=false;this.unlock(this.time+unlockWindow,'HARNESSES UNLOCKED · '+unlockWindow+' S')}
  if(this.dispatching){
   // Keep the train on the mark during withdrawal and the launch delay.
   // Gate selector requests remain held out until home, as on a moving train.
   if(!this.operatorLocked||!d.power||!d.rideOn||d.estop.some(Boolean)||d.latched||!d.pump||d.mode!=='auto'||d.system!=='auto'||!this.run||
      d.test||d.entrance||d.exit||this.workHold||this.weatherHold||this.curtain.some(c=>c.blocked)||this.windy||this.faults.some(f=>f.active)||this.crews.some(c=>!this.atPost(c))||
      this.gates.entrance||this.gates.exit||this.all.some(x=>!x.locked||x.switchFault)){
    this.cancelDispatch();return
   }
   if(this.contacts===1&&this.time-this.dispatchAt>=dispatchDelay-1e-8)this.startLaunch()
   return
  }
  if(jog&&this.contacts===1){
   const before=t.s
   t.s=Math.min(H,Math.max(-H,t.s+d.jog*.25*dt))
   t.jogSpeed=dt?(t.s-before)/dt:0
  }else t.jogSpeed=0
  // HOME POSITION moves the train only while it is held.
  if(t.phase==='creep'&&t.homing&&(!d.home||!this.manualReady)){t.phase='drive';t.hold=false;t.homing=false}
  // Hold-to-run: DISPATCH at the desk and ENABLE at the load post, both
  // held, with both attendants in their posts.
  if(this.recovering){
   const hold=this.operatorLocked&&d.dispatchHeld&&this.enableHeld&&this.crews.every(c=>this.atPost(c))&&d.rideOn&&d.power&&!this.workHold&&!d.test&&!this.gates.exit&&!this.gates.entrance&&!this.faults.some(f=>f.active)
   if(hold&&t.phase==='stopped'){t.phase='drive';t.estop=false;t.limOn=true;record(this,'HOLD TO RUN · REVERSING TO THE PLATFORM')}
   if(t.phase==='drive')t.hold=hold
  }else if(t.phase==='drive')t.hold=false
  // Nothing moves until the pins are clear of the train.
  if((was==='creep'||was==='drive')&&this.contacts<1)return
  const misses=t.misses||0
  if(was==='stopped'&&t.phase==='stopped')return
  t.update(dt)
  if((t.misses||0)>misses)record(this,'MISSED PARK · TRAIN PAST THE MARK',true)
  if(t.phase==='drive'&&!t.hold&&t.v===0)t.phase='stopped'
  if(t.phase==='coast'&&t.v===0){
   t.phase='stopped'
   record(this,t.inBrakeRun?'TRAIN STOPPED IN THE BRAKE RUN':'TRAIN STOPPED · OFF THE MARK')
   // After a quick stop the stators bring it back to the mark.
   if(this.parkAfter&&d.rideOn&&d.power&&!this.parked){this.parkAfter=false;t.phase='creep';t.estop=false;t.limOn=true;record(this,'AUTO PARK')}
  }
  if(was!==t.phase&&t.phase==='stopped')this.arrived()
  if(was==='return'&&t.phase==='creep')record(this,'POSITIONING · REVERSE JOG')
  if(t.passed!==t.pass){t.passed=t.pass;if(t.pass>0&&t.phase!=='stopped'&&t.phase!=='coast')this.passStep()}
 }
 arrived(){
  const t=this.train
  this.homeAt=this.time
  t.homing=false
  if(!this.parked)return
  record(this,'TRAIN HOME');this.event('home');this.exitQuirk=false
  // The cool-down starts when the train parks; the harnesses unlock as
  // soon as the pins are back on the train.
  if(this.inFlight){
   this.closeCycle();this.coolFrom=this.time;this.unlockDue=true;this.called=false;this.inFlight=false
  }
  for(const x of this.all)if(x.p&&x.p.st==='riding'){x.p.st='seated';x.p.rode=true;this.riders++}
 }
 // At each spike: a loose article can go, and the rare ride errors.
 passStep(){
  this.event('apex')
  for(const x of this.all){
   const p=x.p
   if(!p||p.st!=='riding'||!(p.phoneOut||p.item&&!p.itemTaken))continue
   if(this.random()<.12){
    p.item=null;p.phoneOut=false;this.lostItems++;this.riderStats.items++
    // Most land under the track. Some come down across a station end and
    // lie in a light curtain.
    if(this.random()<.3)this.curtain[this.random()<.5?0:1].blocked=true
   }
  }
  if(this.train.apexes.at(-1)?.s>geo.half-CARS*pitch/2-.36||this.train.swings.at(-1)>29){
   // The Vertical Velocity lead: most errors were the train too high on
   // the front spike or too fast through the station. Intamin meant them
   // as warnings; at Six Flags only maintenance could reset them.
   const high=this.train.apexes.at(-1)?.s>geo.half-CARS*pitch/2-.36
   const text=high?'TRAIN TOO HIGH ON FRONT SPIKE':'OVERSPEED THROUGH STATION'
   this.addFault(high?'high':'speed',text,{needsTech:true,cause:()=>false})
   this.halt('fault',high?'Train too high on front spike':'Overspeed through station',true)
  }
 }
 // An object lying in a beam trips it as soon as the train is clear.
 curtainStep(){
  for(const c of this.curtain)if(c.blocked&&!curtainMuted(this.train,c)&&!this.fault('curtain'))this.breakCurtain(c.name)
 }
 breakCurtain(name){
  const c=this.curtain.find(c=>c.name===name)
  if(!c||curtainMuted(this.train,c)||!this.desk.power)return false
  // The curtain plays its tone (the same horn, one blast) and stops the ride.
  c.blocked=true;this.event('curtain')
  if(!this.fault('curtain'))this.addFault('curtain','LIGHT CURTAIN '+name.toUpperCase()+' INTERRUPTED',{supervisor:true,curtain:name,cause:()=>c.blocked})
  this.halt('curtain','LightCurtain '+(name==='front'?'Front':'Rear')+' interrupted',true)
  return true
 }
 gateStep(dt){stepGates(this,station,dt)}
 addFault(id,text,o={}){
  if(this.fault(id))return
  this.faults.push({id,text,ack:false,active:true,resettable:true,...o,at:this.time})
  record(this,text,true);this.event('fault')
 }
 // The booth phone: maintenance for the ride errors and failed switches,
 // a supervisor for a light curtain. They come, clear the cause and turn
 // the reset themselves.
 serviceStep(){
  const f=this.faults.find(f=>f.active&&(f.needsTech||f.supervisor))
  if(!f){this.tech=null;return}
  if(!this.tech){
   const sup=!!f.supervisor
   // An accessible gate keeper is a shorter job than a drive fault.
   const duration=sup?60:f.leaf?90:120
   const wait=this.manualService?0:duration*(1+this.random())
   this.tech={step:0,at:this.time,until:this.time+wait,fault:f,who:sup?'supervisor':'maintenance'}
   radio(this,'Booth',(sup?'Supervisor':'Maintenance')+' to Possessed: '+f.text.toLowerCase()+'.')
  }
  if(!this.manualService&&this.time>this.tech.until&&this.train.phase==='stopped'){
   if(!f.repaired)this.repair(f)
   if(!f.leaf||f.leaf.proved)this.finishJob(this.tech)
  }
 }
 faultStep(dt){
  if(this.faultRate<=0||this.away||this.closed||!this.run||this.workHold)return
  // Equipment faults, rare: a harness switch that fails to make, a gate
  // that is not proven closed, the pump tripping.
  // About one every 45 minutes in the station at rate 1.
  if(this.random()<dt*this.faultRate/2700){
   const pick=this.random()
   this.damage(pick<.35?'switch':pick<.6?'gate':pick<.85?'pump':pick<.94?'lim':'fan')
  }
 }
 // ---- Guests ----
 queueStep(){
  const line=this.line
  if(!line||this.workHold||this.closed||this.testsDone<this.testCycles)return
  // The grouper sends guests from the front of the line to the row lanes
  // with room, up to four at a time; a party stays together where it can.
  const room=()=>this.lanes.map((l,r)=>({r,n:l.length+this.walkers.filter(p=>p.st==='toLane'&&p.row===r).length,party:l.concat(this.walkers.filter(p=>p.st==='toLane'&&p.row===r)).map(p=>p.party)})).filter(o=>o.n<2)
  const free=room().reduce((n,o)=>n+2-o.n,0)
  for(let n=Math.min(4,free);n>=1;n--){
   // At closing a Fast Lane party can be the last group in the park.
   const finalFast=this.closing&&!line.people.length&&!line.overflow.length&&line.fast.length>=n&&line.fast[n-1].d<=line.fastSlot(n-1)+.01
   if(!finalFast&&!line.ready(n))continue
   if(finalFast)line.fastServed+=n
   for(const p of finalFast?line.fast.splice(0,n):line.take(n)){
    // The height check is at the queue entrance; anyone outside 52-78 in
    // never reaches the row lanes.
    if(p.heightIn<minHeight||p.heightIn>maxHeight){this.turnedAway=(this.turnedAway||0)+1;continue}
    this.stats.served++;this.stats.wait+=Math.max(0,line.clock-(p.joined??line.clock))
    const open=room()
    const pick=open.find(o=>o.n===1&&o.party.includes(p.party))||open.find(o=>o.n===0)||open[0]
    if(!pick)break
    const q=p.fastLane?line.fastSpot(p.d):line.path.at(p.d)
    p.row=pick.r;p.st='toLane';p.pos=[q.x,q.z]
    const rx=laneX(p.row)
    p.path=[[loadFence[1][0]-.45,station.walkZ],[rx,station.walkZ],[rx,station.laneZ[1]]]
    if(p.fastLane)p.path.unshift([station.entry[0]+.6,q.z])
    this.walkers.push(p)
   }
   break
  }
 }
 guestStep(dt){
  const walk=(p,speed=1)=>{
   if(!p.path?.length){p.moving=false;return true}
   const t=p.path[0],d=dist(p.pos,t),step=(p.pace||1.4)*(p.assistance?.62:.82)*speed*dt
   p.moving=true
   const yaw=Math.atan2(t[0]-p.pos[0],t[1]-p.pos[1]),prev=p.heading??yaw
   const change=Math.atan2(Math.sin(yaw-prev),Math.cos(yaw-prev))
   p.heading=prev+Math.sign(change)*Math.min(Math.abs(change),6*dt)
   p.steps=(p.steps||0)+Math.min(step,d)*4.7
   if(d<=step){p.pos=[...t];p.path.shift();return !p.path.length}
   p.pos[0]+=(t[0]-p.pos[0])/d*step;p.pos[1]+=(t[1]-p.pos[1])/d*step
   return false
  }
  for(const p of this.walkers){
   if(p.st==='toLane'){
    if(walk(p)){p.st='lane';this.lanes[p.row].push(p)}
   }else if(p.st==='boarding'){
    if(walk(p)){p.st='sitting';p.sitAt=this.time;p.approach=p.heading;p.moving=false}
   }else if(p.st==='collecting'){
    if(walk(p)){
     this.binItems=this.binItems.filter(item=>item.owner!==p.id)
     p.bagged=null;p.st='leaving';p.path=p.after
    }
   }else if(p.st==='leaving'){
    if(walk(p)){
     if(!this.desk.exit||!this.gates.exit||!this.home||!this.desk.power||this.walkers.some(q=>q.st==='out'&&q.exitX===p.exitX&&q.pos[1]<station.exitGate[1]+.18)){p.moving=false;continue}
     p.st='out';p.path=[[p.exitX,station.exitGate[1]],[p.exitX,5.14],[6,5.14],[12.5,5.14],station.away]
    }
   }else if(p.st==='out'){if(walk(p))p.st='gone'}
   else if(p.st==='toBin'){
    if(walk(p)){this.storeItem(p,'bag');p.st='boarding';p.path=p.after}
   }
  }
  // Lane guests step up to the gate.
  for(const lane of this.lanes)lane.forEach((p,i)=>{p.pos=[laneX(p.row),station.laneZ[i]];p.heading=0;p.moving=false})
  // Entrance gates open and the seats of the row empty: walk in.
  if(!this.radioHold&&!this.shortHanded&&!this.weatherHold&&!this.workHold&&!this.closed&&this.desk.entrance&&this.gates.entrance&&this.home&&this.desk.power){
   for(let r=0;r<ROWS;r++){
    const lane=this.lanes[r],row=this.seats[r]
    if(!lane.length||row.some(x=>x.p&&x.p.rode))continue
    if(row.some(x=>x.p&&['toBin','boarding'].includes(x.p.st)&&x.p.pos[1]<station.gateZ+.15))continue
    for(const x of [row[1],row[0]]){
     if(x.p||!lane.length||x.h<.95)continue
     const p=lane.shift()
     x.p=p;p.seat=x;p.st='boarding'
     const drill=this.pendingDrill
     if(['fit','exit','phone','belt'].includes(drill)){
      this.pendingDrill=null
      if(drill==='phone'){p.latePhone=true;p.lateAt=2.8}
      if(drill==='belt')p.beltIssue='twisted'
      if(drill==='fit')p.noFit=true
      if(drill==='exit')p.requestExit=true
     }
     const rx=rowX(r)+.42,stand=[rx,seatZ(x.a)]
     p.path=[[rx,station.gateZ+.2],stand]
     // Loose articles go in a bin on the exit side first.
     if(p.bag){
      // Stable cubby per seat, on the nearest rack. Number along the
      // shelves in row order so bags stay put as other guests collect.
      Object.assign(p,this.binSlot(x))
      p.st='toBin';p.path=[[rx,station.gateZ+.2],[rx,station.exitZ],p.bin];p.after=[[rx,station.exitZ],stand]
     }
     this.walkers.push(p)
     break
    }
   }
  }
  // A hydraulic hold needs no continued station connection. If release
  // power is interrupted, stop the opening stroke until a new request.
  if(!this.releaseReady){this.releaseUntil=0;this.desk.releaseHeld=false}
  const releasing=this.releasing
  // Seated guests pull the harness down; it locks if it goes far enough.
  for(const x of this.all){
   const p=x.p
   if(!p)continue
   if(p.st==='sitting'&&this.time-p.sitAt>(p.assistance?1.65:.9)){p.st='seated';p.moving=false;seatTraits(p)}
   if(p.st==='seated'&&!p.rode&&!p.chatted&&x.a===0&&p.party!=null){
    const friend=this.seats[x.r][1].p
    if(friend?.party===p.party&&friend.st==='seated'){
     // Only a few nearby exchanges per train. Never interrupt a work call.
     p.chatted=true
     if(p.id%3===0&&this.time-(this.lastChat??-30)>18&&!this.tech){
      this.lastChat=this.time;friend.chatAt=p.chatAt=this.time
      const [line,reply]=p.fear>.68?['How many times does it go backwards?','I’ll count them with you.']:
       p.repeat?['Watch the twist at the top.','You said that last time!']:
       p.excitement>.55?['We got the outside view!','Look straight down when we get up there.']:
       ['Did you put my stuff in the bin?','Yeah, it’s with mine.']
      feed(this,line,{who:'Guest · row '+(x.r+1),heard:true,seat:x.r})
      friend.reply=reply
     }
    }
   }
   if(p.reply&&this.time-p.chatAt>1.9){
    if(!this.tech&&!p.rode)feed(this,p.reply,{who:'Companion · row '+(x.r+1),heard:true,seat:x.r})
    p.reply=null
   }
   if(p.st==='seated'&&!p.rode&&(p.requestExit||p.noFit)&&this.time-p.sitAt>1.5){
    p.rode=true;this.riderStats.removed++;this.resetChecks()
    this.say(x,p.noFit?'Unable to verify fit. Please use the exit.':'Guest requested to leave.')
    if(this.ai)this.ai.sealed=null
   }
   if(p.st==='seated'&&!p.rode&&!x.locked&&!x.pulled&&this.time-(p.sitAt||0)>1.6+(1-(p.cooperation??.5))*3){
    x.pulled=true
    // A reluctant guest leaves it high; a guest may need help sitting back.
    x.target=(p.cooperation??.5)<.14?.18:p.fitShort&&!p.breathed?.06:0
   }
   // Then the seatbelt, unless they forget it.
   if(p.st==='seated'&&!p.rode&&x.locked&&!x.buckled&&!p.noBelt&&this.time-(x.lockedAt??this.time)>p.beltDelay)x.buckled=true
   // Riders stand up once the harness is up.
   if(p.st==='seated'&&p.rode&&x.h>.92){
    // Stay assigned through the stand and pivot, including assisted exits.
    // The aisle seat on the exit side gets up first.
    p.riseAt??=this.time
    if(this.time-p.riseAt<(p.assistance?1.5:.84)||!x.a&&this.seats[x.r][1].p?.rode)continue
    p.heading=0;p.st='leaving';p.pos=[rowX(x.r)+.42,seatZ(x.a)];x.p=null;x.pulled=false;x.target=1
    p.path=[[rowX(x.r)+.42,station.exitZ]]
    p.exitX=station.exitGate[0]+(x.a?.55:-.55)
    const exit=[[p.exitX,station.exitZ],[p.exitX,station.exitGate[1]-.48]]
    if(p.bagged){p.st='collecting';p.path.push(p.bin);p.after=exit}
    else p.path.push(...exit)
    this.walkers.push(p)
   }
  }
  // A push can stop anywhere along the hydraulic stroke. Only an
  // energised release lets a bar move out. The switch proves a seated
  // restraint after travel ends. Stroke times are simulation estimates.
  for(const x of this.all){
   // The outboard webbing: its tongue in the receiver or hanging from the
   // harness leg. Not a PLC input.
   if(x.unclipAt&&this.time>=x.unclipAt){x.buckled=false;x.unclipAt=0}
   x.belt=Math.max(0,Math.min(1,x.belt+dt*(x.buckled?2.6:-7)))
   const goal=releasing&&x.belt<.5?1:Math.min(x.h,x.target)
   if(goal!==x.h){
    if(x.stroke?.goal!==goal){
     const duration=Math.max(.22,Math.abs(goal-x.h)*(releasing?.75:.84))
     x.stroke={from:x.h,goal,duration,elapsed:0}
    }
    const stroke=x.stroke
    stroke.elapsed+=dt
    const u=Math.min(1,stroke.elapsed/stroke.duration)
    x.h=u===1?goal:stroke.from+(goal-stroke.from)*u*u*(3-2*u)
   }
   if(x.h===goal)x.stroke=null
   if(!x.locked&&!releasing&&x.h===0&&x.target===0){
    x.locked=true;x.lockedAt=this.time;this.event('lock')
   }
   if(x.barPending&&x.locked){x.barPending=false;x.checks|=BAR
    if(x.proved&&x.checks===3&&x.buckled&&!(x.p?.item&&!x.p.itemTaken)){x.checked=true;this.event('tick')}}
   if(x.p&&x.p.rode&&!x.locked)x.target=1
  }
  this.walkers=this.walkers.filter(p=>p.st!=='gone'&&p.st!=='lane'&&p.st!=='seated')
 }
 // ---- Crew ----
 get playerSide(){return this.player==='attendant'?0:this.player==='unload'?1:-1}
 controlled(side){return this.playerSide===side||!!this.peers?.[side]}
 atPost(c){
  const k=station.areas[c.side]
  return c.x>=k.x0&&c.x<=k.x1&&c.z>=k.z0&&c.z<=k.z1
 }
 resetChecks(){
  this.checkEpoch=(this.checkEpoch||0)+1
  this.enabled=false
  this.pull=null
  for(const x of this.all){x.checked=false;x.proved=false;x.checks=0;x.barPending=false;x.push=x.tug=x.yank=0}
  for(const c of this.crews){
   c.pulls.fill(false);c.action=null;c.t=0;c.goal=null;c.moving=false
   c.state=this.atPost(c)?'post':'return'
   this.signal(c.side,'none')
  }
 }
 gatePoint(side,r){return side?[station.exitGate[0],station.exitGate[1]-.59]:[gateX(r),station.gateZ+.55]}
 seatPoint(side,r){return [rowX(r)+.38,side?1.02:-1.02]}
 pullGate(c,r){
  if(!this.groupBoarded||this.fault('gate')||r<0||r>=c.pulls.length)return false
  if(dist([c.x,c.z],this.gatePoint(c.side,r))>.78)return false
  c.pulls[r]=true
  for(const l of c.side?this.gates.out:[this.gates.rows[r]])l.tug=.3
  this.event('tug')
  return true
 }
 sideClear(c){return c.pulls.every(Boolean)&&this.seats.every(row=>row[c.side].checked&&row[c.side].locked)}
 // Both AI and guided player actions walk to the same physical contact,
 // take the same time to check it and use the same completion criteria.
 startAction(c,kind,r){
  c.state=kind;c.row=r;c.t=0;c.action=kind;c.tugged=false
  c.goal=kind==='gates'?this.gatePoint(c.side,r):kind==='checking'?this.seatPoint(c.side,r):station.post[c.side]
  this.signal(c.side,'none')
  this.enabled=false
 }
 crewStep(dt){
  // Hold-to-run: the load attendant holds ENABLE at the post.
  const c0=this.crews[0]
  // A replacement attendant can release the mushroom after the train stops.
  // The booth must still reset the emergency latch.
  if(this.desk.estop[1]&&!this.controlled(0)&&this.atPost(c0)&&this.train.phase==='stopped'&&this.time-this.stop?.at>3)this.pullEstop(1)
  if(!this.controlled(0))this.enableHeld=this.recovering&&this.atPost(c0)&&!c0.action
  else if(!this.atPost(c0))this.enableHeld=false
  const ready=!this.waitForChange&&this.groupBoarded&&!this.fault('gate')
  const loaded=this.all.some(x=>x.p)||this.testsDone<this.testCycles||this.player==='operator'&&this.time-this.homeAt>15&&!this.lanes.some(l=>l.length)
  for(const c of this.crews){
   const side=c.side,player=this.controlled(side)
   const edge=station.areas[side].x1
   const crossing=c.gate>0&&Math.abs(c.x-edge)<.22||this.staffReleased&&c.x<edge+1.42&&(c.x>edge-.43||c.moving||c.action)
   c.gate=Math.min(1,Math.max(0,c.gate+(crossing?3:-2.5)*dt))
   if(c.state==='signal'){
    if(!ready||!this.sideClear(c)||!this.atPost(c)){
     this.signal(side,'none');c.state='post';this.enabled=false
    }else if(!player&&!side&&!this.enabled&&this.signals.every(s=>s.state==='clear')){
     c.t+=dt;if(c.t>.8){this.enable();c.t=0}
    }
    continue
   }
   if(!player&&!c.action){
    if(!ready||!loaded){
     if(!this.atPost(c))this.startAction(c,'return')
     else continue
    }else{
     // Walk the load gates from rear to front. Turn back along the seats.
     const gate=c.pulls.lastIndexOf(false),row=this.seats.findIndex(xs=>!xs[side].checked||!xs[side].locked)
     if(gate>=0)this.startAction(c,'gates',gate)
     else if(row>=0)this.startAction(c,'checking',row)
     else this.startAction(c,'return')
    }
   }
   if(!c.action)continue
   if(c.action!=='return'&&!ready){c.action=null;c.moving=false;continue}
   if(!this.staffReleased&&this.atPost(c)!==(c.action==='return')){
    c.moving=false;continue
   }
   if(!this.walkCrew(c,dt))continue
   c.t+=dt
   if(c.action==='return'){
    c.heading=Math.PI/2;c.state='post'
    if(!player&&ready&&this.sideClear(c)){this.signal(side,'clear');c.state='signal'}
   }else if(c.action==='gates'){
    c.heading=side?0:Math.PI
    if(c.t<.32)continue
    if(!c.tugged)c.tugged=this.pullGate(c,c.row)
    if(c.t<.5)continue
   }else{
    const x=this.seats[c.row][side]
    c.heading=side?Math.PI:0
    // The player walked here; the hands-on check is theirs (F or the mouse).
    if(!player&&!this.crewCheck(c,x))continue
    if(player)c.arrivals=(c.arrivals||0)+1
   }
   c.action=null;c.goal=null;c.t=0;c.part=null;c.pushed=false
  }
 }
 walkCrew(c,dt){
  const target=c.goal||station.post[c.side],door=station.areas[c.side].x1
  const through=[door+.61,station.post[c.side][1]]
  // Approach the gate squarely, without walking through a side rail.
  const leaving=target[0]>door&&c.x<through[0]-.01
  const returning=target[0]<door&&c.x>through[0]+.01
  // Stay in the clear aisle until level with the exit opening.
  const aisle=c.side?1.83:-1.29
  const waypoint=target[1]>2.7&&Math.abs(c.x-target[0])>.01?[target[0],aisle]
   :c.z>2.6&&target[1]<2.5?[c.x,aisle]:null
  const turn=[door+1.55,aisle]
  const enterAisle=target[0]>door&&c.x<turn[0]-.01
  const leaveAisle=returning&&c.x>turn[0]+.01
  const g=leaving?through:waypoint||(enterAisle||leaveAisle?turn:returning?through:target)
  const d=dist([c.x,c.z],g),step=1.52*dt
  if(d<.01){c.moving=false;return g===target}
  c.moving=true;c.heading=Math.atan2(g[0]-c.x,g[1]-c.z)
  if(d<=step){c.x=g[0];c.z=g[1];c.moving=g!==target;return g===target}
  c.x+=(g[0]-c.x)/d*step;c.z+=(g[1]-c.z)/d*step
  return false
 }
 // The attendant pushes down, then checks the hydraulic hold.
 // An empty seat's harness is closed too.
 check(x){
  // The same travel and switch logic handles both crew and player input.
  // A check during boarding can't pull a restraint onto a walking guest.
  if(x.p&&x.p.st!=='seated')return false
  x.target=0;x.buckled=true;x.proved=true;x.checks=3;x.checked=true
  return true
 }
 feedLine(text,x){feed(this,text,{who:x.a?'Exit side':'Load side',seat:x.r})}
 binSlot(x){
  const rx=rowX(x.r)+.42,rack=station.shelves.reduce((a,b)=>Math.abs(b-rx)<Math.abs(a-rx)?b:a)
  const cell=2*(x.r%5)+x.a
  return {slot:station.shelves.indexOf(rack)*10+cell,bin:[rack-1.08+cell*.24,station.binZ-.45]}
 }
 // After the thumbs up a guest may pull out a phone to film the launch.
 // Each attendant watches their side until the train leaves.
 lateStep(){
  if(!this.home&&!this.dispatching)return
  for(const c of this.crews){
   const sg=(this.dispatching?this.watch:this.signals)[c.side]
   if(sg.state!=='clear')continue
   for(const row of this.seats){
    const x=row[c.side],p=x.p
    if(!p||!p.latePhone||p.lateDone||p.rode||p.st!=='seated')continue
    p.lateAt??=.8+3*this.random()
    if(this.time-sg.at>p.lateAt){p.lateDone=true;p.item='phone';p.itemTaken=false;p.phoneOut=true;p.phoneAt=this.time;this.event('phone');x.checked=false;x.proved=false;x.checks=0;x.barPending=false;this.enabled=false}
   }
   // The simulated attendant spots it and goes back to that seat.
   const x=this.seats.map(r=>r[c.side]).find(x=>x.p?.phoneOut)
   if(x){
    if(this.controlled(c.side))continue
    if(this.dispatching)this.cancelDispatch()
    this.signal(c.side,'stop');c.state='stop'
    feed(this,(c.side?'Exit':'Load')+' side attendant: stop, phone out in row '+(x.r+1)+'.',{who:c.side?'Exit side':'Load side'})
   }
  }
 }
 // I: take a loose article from a guest in reach.
 attendantTake(){
  const c=this.crews[this.playerSide]
  if(!c||c.action||!this.home)return false
  for(const row of this.seats){
   const x=row[c.side],[px,pz]=this.seatPoint(c.side,x.r)
   if(x.p?.item&&!x.p.itemTaken&&Math.hypot(c.x-px,c.z-pz)<=.83)return this.takeItem(x)
  }
  return false
 }
 signal(side,state){
  const sg=this.signals[side]
  if(sg.state===state)return
  sg.state=state;sg.at=this.time
  if(state!=='none')feed(this,(side?'Exit':'Load')+' side attendant: '+(state==='clear'?'thumbs up, all clear':'stop, hold the train'),{who:side?'Exit side':'Load side'})
 }
 // Row buttons guide the player to the contact. F works only in reach.
 attendantAction(kind,r=0,near=false){
  const c=this.crews[this.playerSide]
  if(!c||this.away||c.action&&near)return false
  if(kind!=='return'){
   if(!this.groupBoarded||this.fault('gate')||!Number.isInteger(r)||r<0)return false
   if(this.testsDone>=this.testCycles&&!this.all.some(x=>x.p))return false
   if(kind==='checking'){
    if(!c.pulls.every(Boolean)||r>=ROWS)return false
   }else if(kind!=='gates'||r>=c.pulls.length)return false
   const pt=kind==='checking'?this.seatPoint(c.side,r):this.gatePoint(c.side,r)
   if(near&&dist([c.x,c.z],pt)>.83)return false
  }
  this.startAction(c,kind,r)
  return true
 }
 nearest(){
  const c=this.crews[this.playerSide]
  if(!c||c.action||!this.groupBoarded)return null
  const gate=c.pulls.includes(false),kind=gate?'gates':'checking'
  let best=.83,match=null
  for(let r=0;r<(gate?c.pulls.length:ROWS);r++){
   if(gate?c.pulls[r]:this.seats[r][c.side].checked)continue
   const at=gate?this.gatePoint(c.side,r):this.seatPoint(c.side,r)
   const d=dist([c.x,c.z],at)
   if(d<=best){best=d;match={kind,r}}
  }
  return match
 }
 attendantCheck(r){return this.attendantAction('checking',r)}
 attendantSignal(state){
  const c=this.crews[this.playerSide]
  if(!c)return false
  if(state==='clear'&&(!this.groupBoarded||!this.atPost(c)||!this.sideClear(c)||c.action)){
   noteConduct(this,'prematureClear','',this.role);return false
  }
  if(state==='stop'&&this.dispatching)this.cancelDispatch()
  this.enabled=false
  this.signal(c.side,state)
  c.state=state==='clear'?'signal':'stop'
  c.action=null;c.moving=false
  return true
 }
 attendantEnable(){
  if(this.playerSide!==0||!this.atPost(this.crews[0])||!this.signals.every(s=>s.state==='clear'))return false
  return this.enable()
 }
 // ENABLE held down (E), for hold-to-run after a stop.
 attendantHold(on){
  if(this.playerSide!==0)return false
  this.enableHeld=on&&this.atPost(this.crews[0])
  if(on&&!this.recovering)return this.attendantEnable()
  return this.enableHeld
 }
 // Loading is over: both gates shut, everyone seated, nobody walking.
 get groupBoarded(){return !this.shortHanded&&!this.radioHold&&!this.workHold&&this.home&&!this.releasing&&!this.unloading&&!this.loading&&!this.desk.entrance&&!this.desk.exit&&this.gates.entrance===0&&this.gates.exit===0&&!this.walkers.some(p=>['boarding','toBin','sitting','collecting','leaving'].includes(p.st))&&this.all.every(x=>x.p?x.p.st==='seated':true)}
 // ---- The simulated operator ----
 operatorAI(dt){
  const d=this.desk,ai=this.ai??={t:0,step:'idle'},t=this.train
  ai.t+=dt
  if(this.tech?.fault.leaf&&d.entrance)this.turn('entrance',false)
  if(this.workHold||d.estop.some(Boolean)||!d.power)return
  // Let the train come to rest before touching anything.
  if(t.phase==='coast'||!this.run&&t.phase!=='stopped'){ai.t=0;return}
  // After an E-stop: RIDE RESET, then RIDE ON.
  if(d.latched){if(ai.t>2){this.reset();ai.t=0}return}
  if(!d.rideOn){if(ai.t>1.5){this.rideOnPress();ai.t=0}return}
  if(this.faults.some(f=>f.active)){
   // Reset what clears; maintenance and the supervisor reset the rest.
   const f=this.faults.find(f=>f.active)
   if(f.id==='pump'&&!d.pump&&ai.t>3){this.rideOnPress();ai.t=0}
   if(!f.needsTech&&!f.supervisor&&ai.t>4){this.troubleReset();ai.t=0}
   return
  }
  if(d.mode==='manual'&&!d.home){this.turn('mode','auto');return}
  // Restart: the exit selector to CLOSE first (with no train in the
  // station it would release the exit gate), then START AUTO.
  if(!this.run){
   if(this.horn){ai.t=0;return}
   if(d.exit&&!this.parked){this.turn('exit',false);return}
   if(ai.t>2){this.turn('system','start');ai.t=0}
   return
  }
  // Hold-to-run with the load attendant on ENABLE. Coming into the
  // station too fast it would miss park, so let go, let the stators stop
  // it, then hold again to creep onto the mark.
  if(this.recovering){
   // Nobody walks in on a moving train: every gate locked before it creeps home.
   if(d.operatorGates){this.turn('operatorGates',false);ai.t=0;return}
   if(d.entrance){this.turn('entrance',false);ai.t=0;return}
   if(Math.abs(t.v)>creep+.1&&Math.abs(t.s)<H)ai.letGo=true
   if(ai.letGo&&t.v===0)ai.letGo=false
   d.dispatchHeld=!ai.letGo&&ai.t>1.5
   return
  }
  d.dispatchHeld=false;ai.letGo=false
  if(!this.home)return
  // Keep the operator posts accessible until the checks are complete.
  const clear=this.signals.every(s=>s.state==='clear')&&this.crews.every(c=>this.atPost(c))
  if(d.operatorGates===clear)this.turn('operatorGates',!clear)
  // "115" over the station microphone once the cool-down is met.
  if(!this.called&&this.coolLeft===0&&this.cycles){this.called=true;feed(this,String(coolDown)+'.',{who:'Operator (PA)'})}
  if(this.time-this.homeAt<2)return
  // The harnesses unlock by themselves on arrival; hold HARNESS RELEASE
  // for any rider still held after that.
  if(this.canRelease&&this.unloading&&this.time-this.homeAt>unlockWindow+2&&ai.t>1.2){this.release();ai.t=0;return}
  const waiting=this.lanes.some(l=>l.length)
  // Empty harnesses closed by the crew open again for the next group.
  if(this.testsDone>=this.testCycles&&waiting&&!this.closed&&!this.all.some(x=>x.p)&&this.canRelease&&ai.t>1){this.release();ai.t=0;return}
  const swapping=this.unloading||this.walkers.some(p=>p.st==='leaving'||p.st==='collecting')
  // Hold one boarding window per train. Late arrivals for a partial
  // load stay in their lanes after the crew starts the gate checks.
  if(swapping&&!d.exit)this.turn('exit',true)
  const available=this.lanes.some((l,r)=>l.length&&this.seats[r].some(x=>!x.p&&!x.locked))
  if(!this.waitForChange&&!this.shortHanded&&!this.radioHold&&!d.entrance&&!swapping&&ai.sealed!==this.cycles&&available&&!this.closed){
   this.turn('entrance',true);ai.opened=this.time
  }
  const filling=this.walkers.some(p=>['boarding','toBin','sitting'].includes(p.st))
  const full=this.all.every(x=>x.p)
  if(d.entrance&&!filling&&!this.unloading&&(this.weatherHold||this.radioHold||!available)&&(full||this.time-(ai.opened??this.homeAt)>12)){
   this.turn('entrance',false);ai.t=0
   if(this.all.some(x=>x.p)&&!this.weatherHold)ai.sealed=this.cycles
  }
  if(d.exit&&!this.walkers.some(p=>p.st==='leaving'||p.st==='collecting')&&!this.unloading){this.turn('exit',false)}
  if(this.weatherHold)return
  if(!this.waitForChange&&this.canDispatch&&this.signals.every(sg=>sg.state==='clear')&&ai.t>1.5&&this.time-this.enabledAt>1.2){
   if(this.closed&&!this.all.some(x=>x.p))return
   const occupied=this.all.some(x=>x.p)
   if(!occupied&&!(this.testsDone<this.testCycles))return
   this.dispatch();ai.t=0
  }
 }
}
// The hands-on restraint checks (checks.js).
Object.assign(Possessed.prototype,checks,service)
Object.defineProperties(Possessed.prototype,Object.getOwnPropertyDescriptors(staffing))
