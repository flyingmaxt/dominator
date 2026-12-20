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
import {Launch} from './launch.js'
import {geo,CARS,carAt,floorY} from './track.js'
import {record,radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'

export const ROWS=CARS*2,ACROSS=2,SEATS=ROWS*ACROSS
// Six Flags' Possessed page: 52 in minimum, 78 in maximum.
export const minHeight=52,maxHeight=78
// Row r: 0 is the front row of the front car (towards +x, the twisted spike).
export const rowX=r=>carAt(0,r>>1)+(r&1?-.56:.56)
// Seat across: 0 on the load side (-z), 1 on the exit side (+z).
export const seatZ=a=>a?.37:-.37
const H=geo.stationHalf
export const station={
 floorY,
 gateZ:-1.9,            // the row gates on the load side
 laneZ:[-2.45,-3.0],    // the two places behind each row gate
 walkZ:-3.7,            // the walkway behind the row lanes
 entry:[-H-1.4,-3.7],   // where the queue reaches the platform
 exitZ:2.05,            // the exit-side walkway beside the train
 binZ:3.05,             // the bin shelf along the exit railing
 shelves:[-6.25,-2.15,1.3,7.02],
 railZ:3.55,
 exitGate:[4.28,3.55], // paired leaves in the exit railing, toward the booth
 away:[14.8,11.5],
 booth:{x:H+.28,z:2.7,w:3.2,d:2.6},
 // The platform's front edge (the booth's front wall is flush with it).
 front:H+2.05,
 // The attendants' posts at the back (rear) end of the platform, one each
 // side of the track; the load-side post has the ENABLE button. Each
 // attendant waits, signals and rides out the cycle at their post.
 areas:[{x0:-H-2.6,x1:-H-1.6,z0:-2.95,z1:-1.71},{x0:-H-2.6,x1:-H-1.6,z0:1.71,z1:2.95}],
 post:[[-H-2.1,-2.33],[-H-2.1,2.33]],
 block:{x0:H-.6,x1:H+11.8,z0:-2.3,z1:-8.5}
}
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

export class Possessed{
 constructor({role='operator',faultRate=0,testCycles=0,windLimit=40}={}){
  Object.assign(this,{role,faultRate,windLimit,time:0,history:[],radio:[],feed:[],events:[],conduct:[],
   riders:0,cycles:0,testsDone:0,testCycles,closed:false,tech:null,run:true,flashAt:-99})
  this.train=new Launch(0);this.train.phase='stopped'
  this.seats=Array.from({length:ROWS},(_,r)=>[0,1].map(a=>({r,a,p:null,h:1,belt:0,locked:false,checked:false,sensed:false})))
  this.lanes=Array.from({length:ROWS},()=>[])
  this.walkers=[]
  this.binItems=[];this.lostFound=[];this.recovered=0
  // The desk. Keys and selectors hold their position; lamps are outputs.
  this.desk={power:true,system:'auto',mode:'auto',pump:true,rideOn:true,latched:false,entrance:false,exit:false,estop:[false],test:false,jog:0,home:false}
  // DISPATCH is armed by the ENABLE button at the load-side post.
  this.enabled=false
  this.gates={entrance:0,exit:0}
  this.faults=[]
  this.signals=[{state:'none',at:0},{state:'none',at:0}]
  this.crews=[0,1].map(side=>({side,x:station.post[side][0],z:station.post[side][1],state:'post',row:-1,t:0,heading:0,gate:0}))
  this.cycleAt=-99;this.homeAt=0;this.dispatchReady=false
  this.group=SEATS
  this.player=role==='staff'?null:role
  // Counters the career evaluation reads (engine/career.js snapshot).
  this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={served:0,wait:0,busyIntervals:[]}
  this.lastDispatch=null;this.dispatchLine=0
  record(this,'CONTROL POWER ON · AUTO')
 }
 event(name){this.events.push(name)}
 // A rotation change: the relief takes this post with the station as it is.
 // An attendant mid-check walks back to the post and the checks restart.
 handover(role){
  const was=this.player
  this.role=role;this.player=role==='staff'?null:role
  const c=this.crews[0]
  if(c.state==='checking'){c.state='return';c.goal=station.post[0]}
  if(was==='operator'||role==='operator')this.ai={t:0,step:'idle'}
  record(this,'HANDOVER · '+(role==='operator'?'OPERATOR':role==='attendant'?'ATTENDANT':'CREW'))
 }
 // Both posts can change hands: the train home with nobody on it, or the
 // park closed and the station empty.
 get postFree(){return this.home&&!this.desk.estop.some(Boolean)&&!this.all.some(x=>x.p)&&!this.walkers.some(p=>p.st==='boarding'||p.st==='sitting')}
 get dayDone(){return !!(this.closing&&this.closed&&this.home&&!this.all.some(x=>x.p)&&!this.walkers.length)}
 get all(){return this.seats.flat()}
 get home(){return this.train.phase==='stopped'&&Math.abs(this.train.s)<.4}
 get away(){return !this.home}
 get seated(){return this.all.filter(x=>x.p&&x.p.st==='seated')}
 get loading(){return this.walkers.some(p=>p.st==='boarding')||this.all.some(x=>x.p&&x.p.st!=='seated')}
 get unloading(){return this.all.some(x=>x.p?.rode)}
 get windy(){return this.wind>this.windLimit}
 fault(id){return this.faults.find(f=>f.id===id)}
 // What the PLC can sense. The HMI and lamps show only these.
 get sensed(){
  return {home:this.home,locked:this.all.map(x=>x.locked&&!x.switchFault),
   entranceClosed:this.gates.entrance===0,exitClosed:this.gates.exit===0,
   pump:this.desk.pump&&this.desk.power,estop:this.desk.estop.some(Boolean),
   auto:this.desk.mode==='auto'&&this.desk.system==='auto',rideOn:this.desk.rideOn,enable:this.enabled,
   wind:this.wind,speed:Math.abs(this.train.v)*2.237,
   pass:this.train.pass,phase:this.train.phase,faults:this.faults.filter(f=>f.active).map(f=>f.text)}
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
   if(d.system!=='auto'||d.mode!=='auto')o.push('NOT IN AUTO')
   if(!d.pump)o.push('PUMP OFF')
   if(!this.home)o.push('TRAIN NOT HOME')
   if(this.gates.entrance||d.entrance)o.push('ENTRANCE GATES OPEN')
   if(this.gates.exit||d.exit)o.push('EXIT GATE OPEN')
   const open=this.all.filter(x=>!x.locked||x.switchFault).length
   if(open)o.push(open+' HARNESS'+(open>1?'ES':'')+' NOT LOCKED')
   if(this.windy)o.push('HIGH WIND')
   if(!o.length&&!this.enabled)o.push('NO DISPATCH ENABLE')
  }
  return o
 }
 // What the PLC wants before it accepts ENABLE from the load-side post.
 get enableBlocks(){
  const d=this.desk,o=[]
  if(!d.power||d.estop.some(Boolean)||d.latched||!d.rideOn)o.push('RIDE NOT READY')
  if(!this.home)o.push('TRAIN NOT HOME')
  if(this.gates.entrance||this.gates.exit||d.entrance||d.exit)o.push('GATES OPEN')
  if(this.all.some(x=>!x.locked||x.switchFault))o.push('HARNESS NOT LOCKED')
  return o
 }
 get canDispatch(){return !this.inhibits.length}
 get canRelease(){return this.desk.power&&this.home&&this.desk.pump&&!this.desk.estop.some(Boolean)&&this.all.some(x=>x.locked)}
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
 press(name,on=true){
  const d=this.desk
  if(name==='dispatch'||name==='dispatchLeft')return this.dispatch()
  if(name==='release')return this.release()
  if(name==='test'){d.test=on;return}
  if(name==='estop0'&&!d.estop[0]){d.estop[0]=true;this.emergency();return}
  if(name==='rideStop'&&d.power&&on){
   d.rideOn=false;this.enabled=false
   // Non-latching stop. An away train coasts to the station brakes.
   if(this.away)this.stopTrain()
   record(this,'RIDE STOP');return
  }
  if(name==='troubleReset'){if(on)this.troubleReset();return}
  if(name==='rideOn'){if(on)this.rideOnPress();return}
  if(name==='jogF'||name==='jogR'){d.jog=on?(name==='jogF'?1:-1):0;return}
  if(name==='home'){if(on)this.goHome();return}
 }
 pullEstop(i){if(this.desk.estop[i]){this.desk.estop[i]=false;record(this,'E-STOP '+(i+1)+' PULLED OUT')}}
 turn(name,value){
  const d=this.desk
  if(name==='power'){d.power=value;record(this,'CONTROL POWER '+(value?'ON':'OFF'));if(!value){d.pump=false;d.system='off';d.rideOn=false;this.enabled=false}return}
  if(name==='system'){
   if(value==='start'){if(d.power&&!d.estop.some(Boolean)){d.system='start';this.startAt=this.time;record(this,'SYSTEM START')}return}
   d.system=value;record(this,'SYSTEM '+value.toUpperCase());return
  }
  if(name==='mode'){d.mode=value;record(this,(value==='auto'?'AUTO':'MANUAL')+' MODE SELECTED');return}
  if(name==='reset'){this.reset();return}
  if(name==='entrance'||name==='exit'){
   d[name]=value
   if(value&&this.away)record(this,(name==='entrance'?'ENTRANCE GATES':'EXIT GATE')+' HELD CLOSED · TRAIN NOT HOME')
   return
  }
 }
 // RIDE RESET (keyed): re-arms the ride after an emergency stop, once the
 // mushroom is pulled out.
 reset(){
  const d=this.desk
  if(d.estop.some(Boolean)){record(this,'RESET REFUSED · E-STOP STILL PRESSED',true);return}
  const was=d.latched
  d.latched=false
  if(this.train.phase!=='coast')this.train.estop=false
  record(this,'RIDE RESET'+(was?' · E-STOP CIRCUIT RE-ARMED':''))
 }
 // TROUBLE RESET: clears every fault whose cause has gone.
 troubleReset(){
  let n=0
  for(const f of this.faults)if(f.active&&f.resettable&&!f.cause?.())f.active=false,n++
  this.faults=this.faults.filter(f=>f.active)
  record(this,'TROUBLE RESET'+(n?' · '+n+' CLEARED':''))
 }
 // RIDE ON: energises the ride again after an E-stop or control power off.
 rideOnPress(){
  const d=this.desk
  if(!d.power||d.estop.some(Boolean)||d.latched||this.train.phase==='coast')return
  if(!d.pump){d.pump=true;record(this,'HYDRAULIC PUMP ON');this.event('pump')}
  if(d.rideOn)return
  d.rideOn=true;record(this,'RIDE ON')
 }
 stopTrain(){
  this.train.estop=true;this.train.limOn=false
  if(['launch','return','creep'].includes(this.train.phase))this.train.phase='coast'
 }
 emergency(){
  this.stopTrain()
  this.desk.latched=true;this.desk.rideOn=false;this.enabled=false
  record(this,'EMERGENCY STOP',true);this.event('estop')
 }
 goHome(){
  // HOME POSITION: in manual, the stators creep the train to the mark.
  if(this.desk.mode!=='manual'||!this.desk.power||this.desk.estop.some(Boolean)||this.desk.latched||!this.desk.rideOn||!this.train.inStation)return
  if(this.home)return
  this.train.phase='creep';this.train.limOn=true;this.train.estop=false
  record(this,'HOME POSITION')
 }
 release(){
  if(!this.canRelease){if(this.player==='operator')this.denied++;return false}
  for(const x of this.all){x.locked=false;x.checked=false;x.pulled=false;x.target=1}
  record(this,'HARNESS RELEASE');this.event('release')
  this.releasedAt=this.time
  return true
 }
 dispatch(){
  const inh=this.inhibits
  if(inh.length){record(this,'DISPATCH REFUSED · '+inh[0]);this.event('refused');if(this.player==='operator')this.denied++;return false}
  if(this.weatherHold)noteConduct(this,'weatherDispatch','',this.player==='operator'?'operator':null)
  if(this.player==='operator'&&this.signals.some(sg=>sg.state!=='clear'))noteConduct(this,'noAllClear',this.signals.some(sg=>sg.state==='stop')?'a stop signal was up':'','operator')
  const riders=this.all.filter(x=>x.p).length
  this.enabled=false
  this.train=Object.assign(new Launch(riders),{});this.train.start()
  for(const x of this.all)if(x.p)x.p.st='riding'
  this.signals.forEach(sg=>{sg.state='none';sg.at=this.time})
  for(const c of this.crews)c.state='post'
  this.cycles++;this.cycleAt=this.time
  // Full-queue pace: the spacing of dispatches while a full load waited.
  if(riders&&this.lastDispatch!=null&&this.dispatchLine>=SEATS)this.stats.busyIntervals.push(this.time-this.lastDispatch)
  if(riders){this.lastDispatch=this.time;this.dispatchLine=(this.line?.people.length||0)+(this.line?.fast.length||0)}
  if(!riders)this.testsDone++
  record(this,riders?'DISPATCH · '+riders+' RIDERS':'DISPATCH · TEST CYCLE');this.event('dispatch')
  return true
 }
 // ---- Simulation ----
 tick(dt){
  this.time+=dt
  this.windStep(dt)
  this.deskStep(dt)
  this.trainStep(dt)
  this.gateStep(dt)
  if(this.updateDay&&(this.dayClock=(this.dayClock||0)+dt)>=.1){this.dayClock=0;this.updateDay()}
  this.line?.update(dt,null,1)
  this.queueStep(dt)
  this.guestStep(dt)
  this.crewStep(dt)
  if(this.player!=='operator')this.operatorAI(dt)
  this.faultStep(dt)
 }
 windStep(){
  this.wind=this.sharedWind??9
  const f=this.fault('wind')
  if(this.windy&&!f){this.faults.push({id:'wind',text:'HIGH WIND '+Math.round(this.wind)+' MPH',active:true,resettable:true,cause:()=>this.wind>this.windLimit-4});record(this,'HIGH WIND · DISPATCH INHIBITED',true)}
 }
 deskStep(dt){
  const d=this.desk
  if(d.system==='start'&&this.time-this.startAt>2.5){d.system='auto';record(this,'SYSTEM RUNNING')}
  // ENABLE drops out as soon as anything it proved changes.
  if(this.enabled&&this.enableBlocks.length){this.enabled=false;record(this,'DISPATCH ENABLE DROPPED')}
  // Manual jog: slow stator moves in the station only.
  if(d.power&&d.rideOn&&!d.latched&&d.mode==='manual'&&d.jog&&this.train.inStation&&d.pump&&!d.estop.some(Boolean)&&this.train.phase==='stopped'){
   this.train.s=Math.min(H,Math.max(-H,this.train.s+d.jog*.25*dt))
  }
 }
 trainStep(dt){
  const t=this.train,was=t.phase
  t.update(dt)
  // After an E-stop the train swings until the spring brakes in the
  // station catch it.
  if(t.phase==='coast'&&t.v===0&&t.inStation){t.phase='stopped';record(this,'TRAIN STOPPED BY STATION BRAKES')}
  if(was!==t.phase&&t.phase==='stopped')this.arrived()
  if(t.passed!==t.pass){t.passed=t.pass;if(t.pass>0&&t.phase!=='stopped')this.event('apex')}
 }
 arrived(){
  this.homeAt=this.time
  if(this.home){record(this,'TRAIN HOME');this.event('home')}
  for(const x of this.all)if(x.p&&x.p.st==='riding'){x.p.st='seated';x.p.rode=true;this.riders++}
 }
 gateStep(dt){
  // Both gate sets are held shut while the train is away from home.
  for(const k of ['entrance','exit']){
   const want=this.desk[k]&&this.home&&this.desk.power?1:0
   this.gates[k]=Math.max(0,Math.min(1,this.gates[k]+(want?1:-1)*dt/1.4))
  }
 }
 addFault(id,text,o={}){
  if(this.fault(id))return
  this.faults.push({id,text,active:true,resettable:true,...o})
  record(this,text,true);this.event('fault')
 }
 faultStep(dt){
  if(this.faultRate<=0||this.away)return
  // Equipment faults, rare: a harness switch that fails to make, a gate
  // that is not proven closed, the pump tripping.
  // About one every 45 minutes in the station at rate 1.
  if(Math.random()<dt*this.faultRate/2700){
   const pick=Math.random()
   if(pick<.45){
    if(this.fault('switch'))return
    const x=this.all[Math.floor(Math.random()*SEATS)]
    this.addFault('switch','HARNESS ROW '+(x.r+1)+' SEAT '+(x.a+1)+' SWITCH',{seat:x,cause:()=>false,needsTech:true})
    x.switchFault=true
   }else if(pick<.75)this.addFault('gate','ENTRANCE GATE '+(1+Math.floor(Math.random()*ROWS))+' NOT PROVEN CLOSED',{cause:()=>false})
   else{this.desk.pump=false;this.addFault('pump','HYDRAULIC PRESSURE LOW · PUMP OFF',{cause:()=>!this.desk.pump})}
  }
 }
 // ---- Guests ----
 queueStep(){
  const line=this.line
  if(!line||this.closed||this.testsDone<this.testCycles)return
  // The grouper sends guests from the front of the line to the row lanes
  // with room, up to four at a time; a party stays together where it can.
  const room=()=>this.lanes.map((l,r)=>({r,n:l.length+this.walkers.filter(p=>p.st==='toLane'&&p.row===r).length,party:l.concat(this.walkers.filter(p=>p.st==='toLane'&&p.row===r)).map(p=>p.party)})).filter(o=>o.n<2)
  const free=room().reduce((n,o)=>n+2-o.n,0)
  for(let n=Math.min(4,free);n>=1;n--){
   if(!line.ready(n))continue
   for(const p of line.take(n)){
    // The height check is at the queue entrance; anyone outside 52-78 in
    // never reaches the row lanes.
    if(p.heightIn<minHeight||p.heightIn>maxHeight){this.turnedAway=(this.turnedAway||0)+1;continue}
    this.stats.served++;this.stats.wait+=Math.max(0,line.clock-(p.joined??line.clock))
    const open=room()
    const pick=open.find(o=>o.n===1&&o.party.includes(p.party))||open.find(o=>o.n===0)||open[0]
    if(!pick)break
    const q=p.fastLane?line.fastSpot(p.d):line.path.at(p.d)
    p.row=pick.r;p.st='toLane';p.pos=[q.x,q.z]
    const rx=rowX(p.row)+.3
    p.path=[[-9.47,station.walkZ],[rx,station.walkZ],[rx,station.laneZ[1]]]
    if(p.fastLane)p.path.unshift([-10.55,q.z])
    this.walkers.push(p)
   }
   break
  }
 }
 guestStep(dt){
  const walk=(p,speed=1)=>{
   if(!p.path?.length){p.moving=false;return true}
   const t=p.path[0],d=dist(p.pos,t),step=(p.pace||1.4)*.82*speed*dt
   p.moving=true
   p.heading=Math.atan2(t[0]-p.pos[0],t[1]-p.pos[1])
   if(d<=step){p.pos=[...t];p.path.shift();return !p.path.length}
   p.pos[0]+=(t[0]-p.pos[0])/d*step;p.pos[1]+=(t[1]-p.pos[1])/d*step
   return false
  }
  for(const p of this.walkers){
   if(p.st==='toLane'){
    if(walk(p)){p.st='lane';this.lanes[p.row].push(p)}
   }else if(p.st==='boarding'){
    if(walk(p)){p.st='sitting';p.sitAt=this.time}
   }else if(p.st==='collecting'){
    if(walk(p)){
     const i=this.binItems.indexOf(p.bagged)
     if(i>=0)this.binItems.splice(i,1)
     p.bagged=null;p.st='leaving';p.path=p.after
    }
   }else if(p.st==='leaving'){
    if(walk(p)){
     if(this.gates.exit<1){p.moving=false;continue}
     p.st='out';p.path=[[p.exitX,station.exitGate[1]],[p.exitX,5.14],[6,5.14],[12.5,5.14],station.away]
    }
   }else if(p.st==='out'){if(walk(p))p.st='gone'}
   else if(p.st==='toBin'){
    if(walk(p)){this.binItems.push({owner:p.id,slot:p.slot});p.bagged=this.binItems.at(-1);p.st='boarding';p.path=p.after}
   }
  }
  // Lane guests step up to the gate.
  for(const lane of this.lanes)lane.forEach((p,i)=>{p.pos=[rowX(p.row)+.3,station.laneZ[i]];p.heading=0;p.moving=false})
  // Entrance gates open and the seats of the row empty: walk in.
  if(this.gates.entrance>=1){
   for(let r=0;r<ROWS;r++){
    const lane=this.lanes[r],row=this.seats[r]
    if(!lane.length||row.some(x=>x.p&&x.p.rode))continue
    for(const x of [row[1],row[0]]){
     if(x.p||!lane.length||x.h<.95)continue
     const p=lane.shift()
     x.p=p;p.seat=x;p.st='boarding'
     const rx=rowX(r)+.42,stand=[rx,seatZ(x.a)]
     p.path=[[rx,station.gateZ+.2],stand]
     // Loose articles go in a bin on the exit side first.
     if(p.bag){
      // Stable cubby per seat, on the nearest rack. Number along the
      // shelves in row order so bags stay put as other guests collect.
      const rack=station.shelves.reduce((a,b)=>Math.abs(b-rx)<Math.abs(a-rx)?b:a)
      const cell=2*(r%5)+x.a
      p.slot=station.shelves.indexOf(rack)*10+cell
      p.bin=[rack-1.08+cell*.24,station.binZ-.45]
      p.st='toBin';p.path=[[rx,station.gateZ+.2],[rx,station.exitZ],p.bin];p.after=[[rx,station.exitZ],stand]
     }
     this.walkers.push(p)
    }
   }
  }
  // Seated guests pull the harness down; it locks if it goes far enough.
  for(const x of this.all){
   const p=x.p
   if(!p)continue
   if(p.st==='sitting'&&this.time-p.sitAt>.9){p.st='seated';p.moving=false}
   if(p.st==='seated'&&!p.rode&&!x.locked&&!x.pulled&&this.time-(p.sitAt||0)>1.6+(1-(p.cooperation??.5))*3){
    x.pulled=true
    x.target=(p.cooperation??.5)<.14?.18:.0
   }
   // Riders stand up once the harness is up.
   if(p.st==='seated'&&p.rode&&x.h>.92){
    p.st='leaving';p.pos=[rowX(x.r)+.42,seatZ(x.a)];x.p=null;x.pulled=false;x.target=1
    p.path=[[rowX(x.r)+.42,station.exitZ]]
    p.exitX=station.exitGate[0]+(x.a?.55:-.55)
    const exit=[[p.exitX,station.exitZ],[p.exitX,station.exitGate[1]-.48]]
    if(p.bagged){p.st='collecting';p.path.push(p.bin);p.after=exit}
    else p.path.push(...exit)
    this.walkers.push(p)
   }
  }
  // Harness travel: up on release, down as pulled, locked by the ratchet.
  for(const x of this.all){
   // The pawl prevents opening, but the pad can continue inward to
   // the last notch. Do not freeze it at the first switch crossing.
   const want=x.locked?Math.min(x.h,x.target??x.h):x.target??1
   const released=this.releasedAt!=null&&this.time-this.releasedAt<2.5&&!x.locked
   const goal=released?1:want
   x.h+=Math.max(-dt*1.2,Math.min(dt*1.6,goal-x.h))
   if(!x.locked&&x.h<.12&&x.target===0&&!released){x.locked=true;x.h=Math.max(0,x.h);this.event('lock')}
   // Outboard webbing clips to the lap end after the bar seats.
   // A mechanical detail, not another simulated PLC input.
   x.belt=Math.max(0,Math.min(1,x.belt+dt*(x.locked&&x.h<.01?4:-8)))
   if(x.p&&x.p.rode&&!x.locked)x.target=1
   if(!x.p&&!x.locked&&x.target==null)x.target=1
  }
  this.walkers=this.walkers.filter(p=>p.st!=='gone'&&p.st!=='lane'&&p.st!=='seated')
 }
 // ---- Crew ----
 crewStep(dt){
  const boarded=this.home&&!this.unloading&&!this.loading&&this.gates.entrance===0&&this.gates.exit===0&&!this.walkers.some(p=>p.st==='boarding'||p.st==='toBin')
  const groupDone=boarded&&this.all.every(x=>x.p?x.p.st==='seated':true)
  for(const c of this.crews){
   // Open only for passage, then swing shut behind the attendant.
   const edge=station.areas[c.side].x1
   const crossing=c.x<edge+1.42&&(c.x>edge-.43||c.moving||c.state==='checking')
   c.gate=Math.min(1,Math.max(0,c.gate+(crossing?3:-2.5)*dt))
   const mine=this.seats.map(row=>row[c.side])
   if(this.player==='attendant'&&c.side===0){this.walkCrew(c,dt);continue}
   if(c.state==='post'){
    if(groupDone&&mine.some(x=>!x.checked)){c.state='checking';c.row=0;c.t=0}
    this.walkCrew(c,dt)
   }else if(c.state==='checking'){
    // Walk to each row on this side; push down and pull on the harness.
    const x=mine[c.row]
    const at=[rowX(c.row)+.55,c.side?.95:-.95]
    c.goal=at
    if(this.walkCrew(c,dt)){
     c.t+=dt
     if(!groupDone){c.state='return';c.goal=station.post[c.side];continue}
     if(c.t>.15&&!x.locked)x.target=0
     if(c.t>1.15&&x.locked){this.check(x);c.row++;c.t=0}
    }
    if(c.row>=ROWS){c.state='return';c.goal=station.post[c.side]}
   }else if(c.state==='return'){
    c.goal=station.post[c.side]
    if(this.walkCrew(c,dt)){
     const ok=mine.every(x=>x.locked&&x.checked)
     this.signal(c.side,ok?'clear':'stop')
     c.state='signal';c.t=0
    }
   }else if(c.state==='signal'){
    // Hold the thumbs up until dispatch; re-check if anything changes. The
    // load-side attendant presses ENABLE once the exit side is clear too.
    if(mine.some(x=>!x.checked||!x.locked)&&this.home){c.state='post';this.signal(c.side,'none')}
    if(!this.home)c.state='post'
    else if(c.side===0&&!this.enabled&&this.signals[0].state==='clear'&&this.signals[1].state==='clear'){
     c.t+=dt;if(c.t>.8){this.enable();c.t=0}
    }
   }
  }
 }
 walkCrew(c,dt){
  const target=c.goal||station.post[c.side],door=station.areas[c.side].x1
  const through=[door+.61,station.post[c.side][1]]
  // Approach the gate squarely, without walking through a side rail.
  const leaving=target[0]>door&&c.x<through[0]-.01
  const returning=target[0]<door&&c.x>through[0]+.01
  const g=leaving||returning?through:target,d=dist([c.x,c.z],g),step=1.25*dt
  if(d<.01){c.moving=false;return true}
  c.moving=true;c.heading=Math.atan2(g[0]-c.x,g[1]-c.z)
  if(d<=step){c.x=g[0];c.z=g[1];c.moving=g!==target;return g===target}
  c.x+=(g[0]-c.x)/d*step;c.z+=(g[1]-c.z)/d*step
  return false
 }
 // The attendant pushes the harness down until the ratchet holds, then
 // pulls on it. An empty seat's harness is closed too.
 check(x){
  // The same travel and switch logic handles both crew and player input.
  // A check during boarding can't pull a restraint onto a walking guest.
  if(x.p&&x.p.st!=='seated')return false
  x.target=0;x.checked=true
  return true
 }
 signal(side,state){
  const sg=this.signals[side]
  if(sg.state===state)return
  sg.state=state;sg.at=this.time
  if(state!=='none')feed(this,(side?'Exit':'Load')+' side attendant: '+(state==='clear'?'thumbs up, all clear':'stop, a harness needs attention'),{who:side?'Exit side':'Load side'})
 }
 // Player as the load-side attendant.
 attendantCheck(r){
  const c=this.crews[0],x=this.seats[r][0]
  if(!this.home)return false
  if(!this.groupBoarded){if(x.p&&x.p.st!=='seated')noteConduct(this,'restraintEarly','row '+(r+1),'attendant')}
  c.goal=[rowX(r)+.55,-.95];c.x=c.goal[0];c.z=c.goal[1]
  return this.check(x)
 }
 attendantSignal(state){
  const c=this.crews[0],mine=this.seats.map(row=>row[0])
  if(state==='clear'&&mine.some(x=>!x.checked))noteConduct(this,'prematureClear','','attendant')
  c.goal=station.post[0];c.x=c.goal[0];c.z=c.goal[1]
  this.signal(0,state)
  c.state=state==='clear'?'signal':'post'
 }
 // Player as the load-side attendant: ENABLE at the post.
 attendantEnable(){
  const c=this.crews[0],mine=this.seats.map(row=>row[0])
  if(mine.some(x=>!x.checked))noteConduct(this,'prematureClear','enable before the checks','attendant')
  c.goal=station.post[0];c.x=c.goal[0];c.z=c.goal[1]
  return this.enable()
 }
 // Loading is over: both gates shut, everyone seated, nobody walking.
 get groupBoarded(){return this.home&&!this.unloading&&!this.loading&&!this.desk.entrance&&!this.desk.exit&&this.gates.entrance===0&&this.gates.exit===0&&!this.walkers.some(p=>p.st==='boarding'||p.st==='toBin'||p.st==='sitting')&&this.all.every(x=>x.p?x.p.st==='seated':true)}
 // ---- The simulated operator ----
 operatorAI(dt){
  const d=this.desk,ai=this.ai??={t:0,step:'idle'}
  ai.t+=dt
  if(d.estop.some(Boolean)||!d.power)return
  // After an E-stop: RIDE RESET, then RIDE ON.
  if(d.latched&&this.train.phase!=='coast'){if(ai.t>2){this.reset();ai.t=0}return}
  if(!d.rideOn){if(ai.t>1.5){this.rideOnPress();ai.t=0}return}
  // A train stopped short of the mark (after an E-stop): HOME POSITION in
  // manual, then back to auto.
  if(this.train.phase==='stopped'&&!this.home&&this.train.inStation){if(d.mode!=='manual')this.turn('mode','manual');this.goHome();return}
  if(d.mode==='manual'&&this.home){this.turn('mode','auto');return}
  if(d.system!=='auto')return
  if(this.faults.some(f=>f.active)){
   // Call maintenance for anything a reset will not clear.
   const f=this.faults.find(f=>f.active)
   if(f.id==='pump'&&!d.pump&&ai.t>3){this.rideOnPress();ai.t=0}
   if(f.needsTech&&!this.tech){this.tech={at:this.time,until:this.time+120+Math.random()*120,fault:f};radio(this,'Booth','Maintenance to Possessed: '+f.text.toLowerCase()+'.')}
   if(this.tech&&this.time>this.tech.until){f.cause=()=>false;if(f.seat)f.seat.switchFault=false;this.tech=null;radio(this,'Maint','Switch replaced and tested. You are good to reset.');this.troubleReset()}
   if(!f.needsTech&&ai.t>4){this.troubleReset();ai.t=0}
   return
  }
  if(!this.home)return
  if(this.time-this.homeAt<2)return
  // Release, then open both gate sets.
  if(this.all.some(x=>x.locked&&x.p?.rode)&&ai.t>1.2){this.release();ai.t=0;return}
  const waiting=this.lanes.some(l=>l.length)
  // Empty harnesses closed by the crew open again for the next group.
  if(waiting&&!this.closed&&!this.all.some(x=>x.p)&&this.all.some(x=>x.locked)&&ai.t>1){this.release();ai.t=0;return}
  const swapping=this.unloading||this.walkers.some(p=>p.st==='leaving'||p.st==='collecting')
  // Open the entrance only while an empty seat's harness is still up: once
  // the crew has closed the empty ones, the train goes as it is.
  if((swapping||waiting&&this.all.some(x=>!x.p&&!x.locked)&&!this.closed)&&!this.all.some(x=>x.locked&&x.p?.rode)){
   if(!d.exit&&swapping)this.turn('exit',true)
   if(!d.entrance&&waiting&&!this.closed)this.turn('entrance',true)
  }
  // Close the gates once the row is filled and the old riders are out.
  const full=this.lanes.every((l,r)=>!l.length||this.seats[r].every(x=>x.p))
  const filling=this.walkers.some(p=>p.st==='boarding'||p.st==='toBin'||p.st==='sitting')
  if(d.entrance&&!filling&&!this.unloading&&(full||ai.t>14)){this.turn('entrance',false);ai.t=0}
  if(d.exit&&!this.walkers.some(p=>p.st==='leaving'||p.st==='collecting')&&!this.unloading){this.turn('exit',false)}
  if(this.canDispatch&&this.signals.every(sg=>sg.state==='clear')&&ai.t>1.5&&this.time-this.enabledAt>1.2){
   if(this.closed&&!this.all.some(x=>x.p))return
   const occupied=this.all.some(x=>x.p)
   if(!occupied&&!(this.testsDone<this.testCycles))return
   this.dispatch();ai.t=0
  }
 }
}
