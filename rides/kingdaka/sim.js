// Kingda Ka: the ride and its control system. DOM-free; the platforms' guests
// and crew are mixed in from platform.js, the launch from launch.js.
//
// The launch panel is the player's two photographs of it, control by control,
// in its later form: with the LAUNCH SPIEL button, the launch boost controls
// and the key between four trains on two stations and three on one (an
// operator of the ride described both on a forum). The panels on the platforms
// are a photograph of one of the four. Each control does what its label says;
// where a label cannot be read in the photographs, panel.js says so. How the
// blocks follow each other, what each interlock looks at, and every time and
// speed that is not published are a reconstruction, not the ride's program
// (REALISM.md).
//
// From operators' posts: a train loads and unloads in its own place; two of
// the crew load, check and send each train and one launches; while one side
// loads, the other side's two trains go. The train rolls back a little onto
// the catch car, the brakes in the launch track go down, and about five
// seconds later it is off. A train that does not make it over the top is
// caught by the same brakes, which have come up behind it.
import {record} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {L,P,docks,dockAt,marks,launch,launchFins,brakeRun,blocks,blockOf,inBlock,speeds,slope,pressOn,drag,magnets,eddy,carS,CARS,g,sAt,nose,tail,wrap,SEATCOUNT,top,turnFrom,storage,frame} from './track.js'
import {station} from './layout.js'
import {installPlatform,platformMethods} from './platform.js'
import {guestMethods,emptyStop} from './guests.js'
import {installLaunch,launchMethods} from './launch.js'
import {panelMethods,installPanel} from './controls.js'
import {faultMethods} from './faults.js'
import {installDuty,dutyMethods} from './duty.js'
import {installLockout,lockMethods} from './lockout.js'
import {installPower,powerMethods,cabinetMethods} from './power.js'
import {ioMethods} from './io.js'
import {installTrains,trainMethods} from './trains.js'
import {installDay,dayMethods} from './openclose.js'
import {installUpkeep,upkeepMethods} from './upkeep.js'
import {installGates,gateMethods} from './gates.js'
import {newPlant} from './service.js'
export {station}
export const windLimit=33                // mph, launches held above (estimate)
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// Phases of a train that moves by itself or by the tires.
const moving=new Set(['out','seq','run','free','fins','settle','brakes','home','advance'])
export const switchTime=6.5               // seconds from one side to the other, locks included
export const names=['Green','Teal','Blue','Orange']

export class KingdaKa{
 constructor({role='operator',faultRate=0,issueRate=0,testCycles=0,trains=4,seed}={}){
  this.role=role;this.faultRate=faultRate;this.issueRate=issueRate;this.testCycles=testCycles
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.cycles=0;this.riders=0;this.dispatches=0;this.firstDispatch=null;this.denied=0;this.lostItems=0;this.rollbacks=0
  this.riderStats={items:0,removed:0};this.stats={busyIntervals:[],served:0,wait:0}
  this.seedValue=(seed??(Math.random()*4294967296))>>>0
  this.latched=false;this.stopping=null;this.faults=[];this.alarms=[]
  this.gremlins={lamps:{},gate:null};this.dropped=[];this.over=null;this.notice=null
  this.lastDispatch=-1e9;this.stepDt=0
  installPanel(this)
  this.trains=Array.from({length:4},(_,i)=>({id:i,name:names[i],s:docks[i].s,v:0,side:docks[i].side,dock:i,phase:'dock',resume:null,seats:this.emptySeats(),dispatchedAt:-1e9,heldAt:0}))
  for(const t of this.trains)for(const x of t.seats)Object.assign(x,{h:emptyStop,past:true,sensed:true,buckled:true,belt:1})
  // The two track switches: at 1 the right station, at -1 the left; lock pins in.
  this.switches={rear:{at:1,to:1,lock:1},front:{at:1,to:1,lock:1}}
  this.closed=false;this.plant=newPlant()
  installDay(this);installLockout(this);installPower(this);installTrains(this,trains)
  installLaunch(this);installPlatform(this);installDuty(this);installUpkeep(this);installGates(this)
  if(trains<4)this.threeTrains()
  // Fewer still: what does not run lies in storage.
  for(const t of this.trains)if(t.duty==='off'&&t.phase!=='storage')this.toStorage(t)
  this.handover(role)
 }
 random(){let x=this.seedValue=(Math.imul(this.seedValue,1664525)+1013904223)>>>0;return x/4294967296}
 event(name){this.events.push(name)}
 emptySeats(){return Array.from({length:SEATCOUNT},()=>({p:null,h:0,lock:true,past:false,sensed:false,cycled:true,buckled:false,belt:0,checked:false}))}
 // Three trains on the right station: one goes to storage.
 threeTrains(){
  const [a,b,c,d]=this.trains
  Object.assign(this.desk,{fleet:'three',left:false})
  Object.assign(d,{phase:'storage',lane:0,slot:0,dock:null,s:sAt(storage.at[0]),off:storage.z[0],side:1,duty:'off'})
  Object.assign(c,{phase:'held',dock:null,s:marks.brake,side:1});a.side=b.side=1
  for(const D of this.docks)D.train=this.trains.find(t=>t.phase==='dock'&&t.dock===D.i)??null
 }
 handover(role){
  Object.assign(this.op,{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:station.console.face,stride:0})
  this.role=role;this.playerCrew=role==='attendant'?0:-1
  this.crews.forEach((c,i)=>{c.player=i===this.playerCrew;c.action=null})
  this.desk.dispatchL=this.desk.dispatchR=false;this.twoHand=0;this.ai.wait=0
 }
 // ---- Trains and blocks.
 get fleet(){return this.trains.filter(t=>t.phase!=='storage'&&t.phase!=='shunt')}
 occupied(id){const b=blockOf[id];return this.fleet.some(t=>inBlock(t.s,t.side,b))}
 trainIn(id){const b=blockOf[id];return this.fleet.find(t=>inBlock(t.s,t.side,b))||null}
 get activeFaults(){return this.faults.filter(f=>f.active)}
 get standing(){return this.activeFaults.filter(f=>!f.note)}
 // Put right, waiting for the reset.
 get mended(){return this.activeFaults.some(f=>!f.needsTech&&!f.cause())}
 get stationTrain(){return this.docks[this.crews[Math.max(0,this.playerCrew)].dock].train}
 // Sides whose IN SERVICE key is on.
 get service(){return [...this.desk.right?[1]:[],...this.desk.left?[-1]:[]]}
 get estopIn(){return this.stopPressed||!!this.lockedOff}
 get stopPressed(){return this.desk.estop||this.docks.some(d=>d.estop)}
 get estopWhere(){return this.desk.estop?'LAUNCH PANEL':this.docks.find(d=>d.estop)?.name??'LOCKOUT'}
 get stopBlock(){return this.estopIn||this.latched?'E-STOP':null}
 // The drives move something: power, no E-stop, RIDE START given.
 get live(){return this.powered&&this.run&&!this.latched&&!this.estopIn}
 // The key is ON and the control system behind it runs.
 get powered(){return this.desk.power&&!this.dark}
 // Automatic mode runs the ride: trains leave, come home and are launched.
 get auto(){return this.live&&this.autoRun&&!this.stopping}
 get postFree(){return !this.estopIn&&!this.latched&&!this.docks.some(d=>d.go)&&!this.trains.some(t=>moving.has(t.phase))&&!this.shutdown}
 get changeSafe(){return this.role==='attendant'?!this.crews[0].action&&!this.docks[0].go&&!this.docks[0].train?.seats.some(x=>x.p):!this.twoHand&&!this.trains.some(t=>['seq','run'].includes(t.phase))&&!this.estopIn&&!this.latched}
 get dayDone(){return !!(this.closing&&this.closed&&!this.walkers.length&&!this.lanes.some(l=>l.length)&&!this.trains.some(t=>t.seats.some(x=>x.p)||moving.has(t.phase)))}
 // ---- Track switches. One moves only with no train on it or on its way over it.
 switchAt(id){const q=this.switches[id];return q.lock>.995&&Math.abs(q.at-q.to)<.002&&!this.fault(id+'Switch')?q.to:0}
 switchFree(id){
  return !this.fleet.some(t=>{
   if(id==='front')return t.phase==='out'&&t.s-tail<sAt(23.6)||t.phase==='stopped'&&t.s+nose>sAt(14.6)&&t.s-tail<sAt(23.6)&&t.s<sAt(40)
   return ['home','stopped'].includes(t.phase)&&(t.s>turnFrom||t.s-tail<sAt(-14.6))&&(t.s>turnFrom||t.s+nose>-5)
  })
 }
 moveSwitch(id,to){
  const q=this.switches[id];if(q.to===to||!this.switchFree(id))return false
  q.to=to;this.event('switchMove');return true
 }
 switchStep(dt){
  for(const [id,q] of Object.entries(this.switches)){
   if(!this.live||this.supply.ready.switches<1||this.fault(id+'Switch'))continue
   const off=q.to-q.at
   if(Math.abs(off)>.001){
    if(q.lock>0){q.lock=Math.max(0,q.lock-dt/.9);continue}
    q.at+=clamp(off,-2*dt/(switchTime-1.8),2*dt/(switchTime-1.8))
    if(Math.abs(q.to-q.at)<=.001){q.at=q.to;this.event('switchStop')}
   }else if(q.lock<1){q.lock=Math.min(1,q.lock+dt/.9);if(q.lock===1){this.event('switchLock');this.record((id==='front'?'FRONT':'REAR')+' TRACK SWITCH · '+(q.to>0?'RIGHT':'LEFT')+' STATION, LOCKED')}}
  }
  // One that waits in the brakes while its side is taken goes to the other one
  // when nobody is there.
  const w=this.auto&&this.service.length>1&&this.nextHome;if(w?.phase==='held'&&!this.placeFor(w)&&this.time-w.heldAt>6&&!this.docks.some(D=>D.side===-w.side&&D.train)&&!this.away.some(t=>t!==w&&t.side===-w.side&&t.phase!=='ready'&&t.phase!=='out'))w.side=-w.side
  // The rear one follows by itself: to the side of the next train to come home.
  if(this.auto){const t=this.nextHome;if(t&&this.switches.rear.to!==t.side)this.moveSwitch('rear',t.side)}
 }
 // Trains on their way round, the farthest on first.
 get away(){const rank={home:5,held:4,brakes:3,free:2,run:1,settle:0,fins:0,seq:0,ready:0,out:-1};return this.fleet.filter(t=>t.phase in rank).sort((a,b)=>rank[b.phase]-rank[a.phase]||b.s-a.s)}
 get nextHome(){return this.away.find(t=>['home','held','brakes','free','run'].includes(t.phase))??null}
 // Where a train coming home is to stop: the front place if both are free.
 placeFor(t){
  if(!this.service.includes(t.side))t.side=this.service[0]??t.side
  const a=dockAt(t.side,1),b=dockAt(t.side,2),busy=d=>this.docks[d.i].train||this.fleet.some(o=>o!==t&&inBlock(o.s,o.side,blockOf[d.id]))||this.docks[d.i].estop
  return busy(b)?null:busy(a)?b:a
 }
 homeFree(t){return this.auto&&this.switchAt('rear')===t.side?this.placeFor(t):null}
 // Why a train that has been sent does not leave yet.
 outBlock(D){
  const t=D.train;if(!t)return 'NO TRAIN'
  if(!this.auto)return this.stopBlock||'NOT IN AUTOMATIC MODE'
  if(D.n===2&&(this.docks[dockAt(D.side,1).i].train||this.occupied(dockAt(D.side,1).id)))return 'TRAIN IN FRONT'
  if(!this.tableHome||this.fault('transfer')||this.trains.some(o=>o.phase==='shunt'))return 'TRANSFER TRACK'
  if(this.switchAt('front')!==D.side)return 'FRONT TRACK SWITCH'
  if(this.occupied('transfer')||this.fleet.some(o=>o.phase==='out'))return 'TRANSFER OCCUPIED'
  if(!D.gatesShut)return 'ENTRANCE GATES'
  return null
 }
 // The launch position is free once the train before is over the top, for one
 // that is not may be back in a moment.
 get launchFree(){return !this.occupied('launch')&&!this.unconfirmed.has('launch')&&!this.fleet.some(o=>['ready','seq','run','fins','settle'].includes(o.phase)||o.phase==='free'&&!o.crested)}
 // Both trains of a side go together; one alone when its ADVANCE was pushed.
 goAhead(D){
  if(!D.go)return false
  if(D.go==='solo'||D.n===2)return true
  const q=this.docks[dockAt(D.side,2).i];return !q.train||!!q.go||!q.parked
 }
 sendTrains(){
  for(const D of this.docks){
   if(!D.train||!D.go)continue
   if(!this.goAhead(D)||this.outBlock(D)){
    // No way out yet, but the place in front of it is free: that far it goes.
    if(D.n===2&&D.gatesShut&&!this.docks[dockAt(D.side,1).i].train&&!this.occupied(dockAt(D.side,1).id))this.bringUp(D)
    continue
   }
   const t=D.train;t.phase='out';t.on=false;t.dock=null;t.dispatchedAt=this.time;D.train=null;D.go=null;D.verified=false;D.parked=false
   if(this.lastDispatch>0)this.lastInterval=this.time-this.lastDispatch
   this.lastDispatch=this.time;this.dispatches++;this.firstDispatch??=this.time
   for(const x of t.seats)if(x.p)x.p.state='riding'
   this.record(D.name+' · TRAIN LEAVING');this.event('dispatch');this.afterDispatch(t,D);break
  }
 }
 // Up from the rear place to the front one; one that is checked and sent
 // stays so.
 bringUp(D){
  const f=this.docks[dockAt(D.side,1).i],t=D.train
  if(!t||D.n!==2)return 'NO TRAIN'
  if(f.train||this.occupied(dockAt(D.side,1).id))return 'FRONT PLACE OCCUPIED'
  if(!this.auto)return this.stopBlock||'NOT IN AUTOMATIC MODE'
  t.keep=D.verified?{verified:true,go:D.go,parked:true}:null
  t.phase='advance';t.to=f.i;t.dock=null;D.train=null;D.go=null;D.verified=D.parked=false
  this.record(D.name+' · ADVANCE');this.event('advance');return null
 }
 // Nothing answers, writes or beeps while the control system has no power.
 refuse(text){this.denied++;if(this.dark){this.tell('Nothing happens: the panel is dark.');return false}this.record(text);this.event('deny');return false}
 record(text,alarm=false){if(!this.dark)record(this,text,alarm)}
 alarm(text){if(this.dark)return;if(!this.alarms.includes(text))this.alarms.push(text);this.record(text,true);this.event('alarm')}
 // Everything stops where it is: tires, winch and switches; nothing on the
 // tower can stop a train, it runs on into the brakes.
 halt(text,latch){
  if(latch)this.latched=true
  this.run=this.autoRun=false;this.stopping=null;this.twoHand=0
  for(const t of this.trains){
   if(t.phase==='seq'){t.phase='ready';t.seq=null}
   if(['out','home','advance','settle'].includes(t.phase)){t.resume=t.phase;t.phase='stopped'}
   if(t.phase==='run')this.winchOff(t)
  }
  // Every block that holds a train has to be confirmed again.
  for(const b of blocks)if(b.id!=='tower'&&this.occupied(b.id))this.unconfirmed.add(b.id)
  this.record(text,true);this.event('halt')
 }
 rideStop(text){if(!this.run||this.stopping)return false;this.stopping={text,at:this.time};this.record(text);return true}
 // ---- Every tick.
 tick(dt){
  this.time+=dt;this.stepDt=dt
  this.updateDay?.()
  this.supplyStep(dt);this.faultStep(dt);this.panelStep(dt);this.fieldStep(dt)
  this.switchStep(dt);this.launchStep(dt)
  if(this.auto)this.sendTrains()
  for(const t of this.trains)this.trainStep(t,dt)
  if(this.stopping){
   // Home, or waiting where nothing will send it on: behind a train at the
   // launch, or on the launch track's brakes after a rollback.
   const st=this.stopping,go=this.trains.some(t=>Math.abs(t.v)>.01||t.phase==='seq')||['front','rear'].some(k=>this.switches[k].at!==this.switches[k].to)
   st.quiet=go?0:(st.quiet??0)+dt;if(st.quiet>6||!this.trains.some(t=>moving.has(t.phase)))this.stopped()
  }
  this.platformStep(dt);this.lockStep(dt);this.trainWatch();this.hoistStep(dt);this.upkeepStep(dt);this.gatesStep(dt)
  this.logStep();this.operatorStep(dt);this.estopTestStep(dt);this.openingStep();this.closingStep()
 }
 stopped(){this.run=this.autoRun=false;this.record('RIDE STOPPED · '+this.stopping.text);this.stopping=null}
 trainStep(t,dt){
  const live=this.live||!!this.stopping&&!this.latched&&!this.estopIn
  const toward=(to,a)=>{t.v+=clamp(to-t.v,-a*dt,a*dt)}
  // Tires bring it to a stop with its middle at the mark.
  const stopAt=(mark,vmax,up,down)=>{
   const left=mark-t.s;toward(Math.min(vmax,Math.sqrt(Math.max(0,2*down*left))),t.v>vmax?down*1.6:Math.max(up,down))
   if(left<.03&&t.v<.14||left<=0){t.s=mark;t.v=0;return true}return false
  }
  if(this.jogStep(t,dt))return
  switch(t.phase){
   case 'out':
    // To the TRANSFER position first, and on from there without a stop if the
    // launch track is free by then.
    if(!t.on&&t.s<marks.transfer+.1&&this.launchFree&&live)t.on=true
    if(!t.on){if(t.s<marks.transfer)stopAt(marks.transfer,speeds.out,.8,.7);else t.v=0;break}
    if(stopAt(marks.launch,speeds.out,.8,.7)){t.phase='ready';t.on=false;t.readyAt=this.time;this.record('TRAIN IN LAUNCH POSITION');this.event('inPosition')}
    break
   case 'free':case 'fins':this.fly(t,dt);break
   case 'brakes':{
    // Fixed magnetic fins take the speed off against the hill's slope; lower
    // down there are only as many as keep it at the tires' speed.
    if(t.v>speeds.run)t.v=Math.max(speeds.run,t.v+this.pullOn(t,c=>c>brakeRun.from?eddy(magnets.hill,t.v):0)*dt)
    else{
     const d=live&&this.homeFree(t)
     if(d){t.phase='home';t.to=d.i;break}
     if(stopAt(marks.brake,speeds.run,1.2,1.1)){t.phase='held';t.heldAt=this.time;this.event('brakeClose')}
    }
    // It never rolls past its mark while the way is not free.
    if(t.s+t.v*dt>marks.brake+.5){t.v=0;t.phase='held';t.heldAt=this.time}
    break
   }
   case 'held':{t.v=0;const d=live&&!this.stopping&&this.time-t.heldAt>.6&&this.homeFree(t);if(d){t.phase='home';t.to=d.i;this.event('brakeOpen')}break}
   case 'home':{
    const f=dockAt(t.side,1);if(t.to!==f.i&&!this.docks[f.i].train&&!this.docks[f.i].estop&&!this.fleet.some(o=>o!==t&&inBlock(o.s,o.side,blockOf[f.id])))t.to=f.i
    const d=docks[t.to],mark=t.s>L/2?d.s+L:d.s,left=mark-t.s
    if(!live){toward(0,2);break}
    if(stopAt(mark,left<24?speeds.dock:speeds.turn,.8,.6)){t.s=d.s;this.arrived(t,this.docks[t.to])}
    break
   }
   case 'advance':{const d=docks[t.to];if(!live){toward(0,2);break}if(stopAt(d.s,speeds.dock,.6,.5))this.arrived(t,this.docks[t.to],true);break}
   case 'settle':this.settle(t,dt);break
   case 'stopped':toward(0,3);break
   case 'seq':case 'run':return                      // launch.js moves it
   case 'shunt':case 'storage':return                // trains.js
   default:t.v=0
  }
  t.s+=t.v*dt;if(t.s>=L)t.s-=L
 }
 // What moves a train that nothing drives, in m/s2: gravity on every car as
 // steep as it stands, its wheels, the air, and the magnets a car is over.
 pullOn(t,magnet){
  const way=Math.sign(t.v)||(slope(t.s)>0?-1:1),wind=this.sharedWind??8
  return -g*slope(t.s)-way*(.04*this.wheelDrag(t)+drag.roll*pressOn(t.s,t.v)+drag.air*(1+Math.max(0,wind-8)*.004)*t.v*t.v+carS(t.s).reduce((a,c)=>a+magnet(c),0)/CARS)
 }
 // On its own over the tower, or back down again.
 fly(t,dt){
  const was=t.v
  // On the launch track, the fins that came up behind it.
  t.v+=this.pullOn(t,c=>this.finAt(c)*eddy(magnets.launch,t.v))*dt;t.air=true
  // One that never got going stands on the tires of the launch position.
  if(t.v<=0&&t.s<marks.launch+.6){t.v=0;t.phase='settle';t.settled=t.rolledBack=false;return}
  if(was>0&&t.v<=0){t.rolledBack=true;this.rolledBack(t)}
  if(t.rolledBack&&t.phase==='free'&&t.s<sAt(236)){t.phase='fins'}
  if(t.phase==='fins'&&t.v>-1){t.phase='settle';t.v=Math.min(0,t.v);t.settled=false;this.record('TRAIN HELD ON LAUNCH TRACK BRAKES',true);this.event('brakeClose');return}
  if(!t.crested&&t.s>top&&t.v>0){t.crested=true;t.crestV=t.v;this.event('crest')}
  if(t.s+nose>=brakeRun.from&&t.crested){t.phase='brakes';t.crested=t.air=false;this.event('return')}
 }
 arrived(t,D,moved=false){
  t.phase='dock';t.v=0;t.dock=D.i;t.side=D.side;t.to=null;D.train=t;D.parked=D.verified=false;D.go=null;D.at=this.time
  this.record(D.name+' · TRAIN IN POSITION');this.event('arrive')
  if(t.launched){t.launched=false;this.cycles++;const n=t.seats.filter(x=>x.p).length;this.riders+=n;this.tally(n);this.upkeepLap(t)}
  if(moved&&t.keep)Object.assign(D,t.keep)
  t.keep=null;this.arrivedPlatform(t,D,moved)
 }
}
for(const m of [panelMethods,launchMethods,platformMethods,guestMethods,faultMethods,dutyMethods,lockMethods,cabinetMethods,powerMethods,trainMethods,dayMethods,gateMethods,upkeepMethods,ioMethods])Object.defineProperties(KingdaKa.prototype,Object.getOwnPropertyDescriptors(m))
