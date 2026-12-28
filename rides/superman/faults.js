// What breaks on Superman over a day, what the control system does about
// it and who puts it right. DOM-free; mixed into the ride like platform.js.
//
// The control system only reports what it can sense: a switch that does not
// agree, an overload, a pressure. A dead lamp or a stuck gate is for the crew
// to notice. Kinds, rates and repair times are game values built from how
// two-train coasters are generally looked after; none is the ride's own record.
// From the operators' video of the sister ride: most of what stops it is the
// train's optical link (a bird, fog, a train parked badly) and single switches
// on the train; the screen tells RIDE errors from TRAIN errors, and a key lets
// maintenance bypass the second kind.
import {radio,feed} from '../../engine/messages.js'
import {CARS,SEATS,RAIL,at,crestS,sensors,clamps,tyreSets} from './track.js'
import {panelIds,station} from './platform.js'
import {lockOffTime} from './lockout.js'
import {kinds} from './defects.js'
const crestY=at(crestS).y
const seatText=k=>'ROW '+(Math.floor(k/SEATS)+1)+' SEAT '+(k%SEATS+1)

// per: how many an hour at the occasional setting. stop: 'estop' halts
// everything where it is, true runs a controlled ride stop, false only
// inhibits a dispatch. fix: seconds from the call to the repair, kept short
// so nobody waits long (the player). self: seconds until the
// cause goes away by itself, leaving the operator to acknowledge. at: where
// maintenance is seen working once the ride is stopped. err: 'train' for what
// the PanelView counts as a train error.
export const faultKinds=[
 {id:'air',per:.3,quiet:true,start(s){s.airTarget=86},text:'BRAKE AIR COMPRESSOR TRIPPED',stop:false,warn:true,fix:[24,44],done(s){s.airTarget=118},work:'The compressor tripped on its thermal switch. It is running again.',at:'room'},
 {id:'lift',per:.3,text:'LIFT MOTOR OVERLOAD',stop:'estop',fix:[26,52],work:'Overload reset, motor current is normal.',at:'drive'},
 {id:'liftComm',per:.25,text:'LIFT DRIVE COMMUNICATION LOST',stop:'estop',self:9},
 {id:'chain',per:.12,text:'CHAIN TENSION SWITCH',stop:true,fix:[32,56],work:'The take-up is back in its range.',at:'lift'},
 {id:'hold',per:.2,text:'LIFT MOTOR BRAKE NOT PROVEN OPEN',stop:true,fix:[22,44],work:'A switch on the lift motor brake was out of line.',at:'drive'},
 {id:'comm',per:.75,make(s){return {why:s.choose(['A bird sat in front of the reader at the end of the station. It is gone and the lens is wiped.','The reader at the end of the station had fogged over. Dried off.','The reader was a hair out of line with the lamp on the train. Set again.'])}},text:'TRAIN COMM LOST',stop:false,fix:[14,28],at:'comm'},
 {id:'floor',per:.25,text:'FLOOR PROX FAULT',stop:false,fix:[16,32],work:'Mud on the floor switch, cleaned off.',at:'floor'},
 {id:'queueGate',per:.2,make(s,o){const r=o.part?+o.part.slice(1)-1:Math.floor(s.random()*CARS);return {text:'QUEUE GATE '+(r+1)+' SWITCH',r,part:'G'+(r+1)}},stop:false,fix:[14,28],work:'The gate switch bracket is tight again.',at:'gate'},
 {id:'sam',per:.22,text:'SAM DRIVE OVERLOAD',stop:false,fix:[18,36],work:'Overload reset, the beams run free in their guides again.',at:'sam'},
 {id:'samProx',per:.18,text:'SAM DOWN PROX MISSING',stop:false,fix:[16,32],work:'The switch on a guide post had worked loose.',at:'sam'},
 {id:'block',per:.25,make(s,o){const q=sensors.find(p=>p.id===o.part)??s.choose(sensors.filter(p=>!p.table));return {text:q.id+' BLOCK SWITCH DISAGREES',part:q.id}},stop:true,fix:[20,40],work:'Gap reset on the block switch.',at:'brakes'},
 {id:'clamp',per:.2,make(s,o){const q=clamps.find(p=>p.id===o.part)??s.choose(clamps);return {text:'BRAKE '+q.id+' NOT PROVEN CLOSED',part:q.id}},stop:true,fix:[22,44],work:'Valve swapped, the brake proves closed.',at:'brakes'},
 {id:'tire',per:.25,make(s,o){const q=tyreSets.find(p=>p.id===o.part)??s.choose(tyreSets);return {text:'DRIVE TIRE '+q.id+' OVERLOAD',part:q.id}},stop:true,fix:[18,38],work:'Tire pressure was low; pumped up and the overload is reset.',at:'brakes'},
 {id:'pin',per:.12,text:'TRANSFER LOCK PIN PROX',stop:true,fix:[18,34],work:'The pins are home; the switch was loose.',at:'transfer'},
 {id:'estopChain',per:.2,text:'E-STOP CIRCUIT DROPPED OUT',stop:'estop',latch:true,self:6},
 {id:'power',per:.1,text:'SUPPLY VOLTAGE DIP',stop:'estop',latch:true,self:14},
 {id:'wind',per:.12,text:'ANEMOMETER SIGNAL LOST',stop:false,fix:[18,36],work:'The wind gauge plug had water in it.',at:'top'},
 {id:'floorDrive',per:.15,text:'FLOOR DRIVE OVERLOAD',stop:false,fix:[16,30],work:'A phone case was jammed in the hinge of a floor plate. It is out and the overload is reset.',at:'floor'},
 {id:'motorTemp',per:.12,text:'LIFT MOTOR TEMPERATURE HIGH',stop:false,fix:[24,44],work:'The cooling fan was choked with dust. Cleaned, the temperature is coming down.',at:'drive'},
 {id:'oiler',per:.1,text:'CHAIN OILER LEVEL LOW',stop:false,fix:[16,30],work:'Oiler topped up.',at:'lift'},
 {id:'cabinet',per:.08,text:'CONTROL CABINET TEMPERATURE HIGH',stop:false,fix:[20,36],work:'New fan in the cabinet door.',at:'room'},
 {id:'prox',per:.5,seat:true,make(s,o){const k=o.car??Math.floor(s.random()*CARS*SEATS);return {text:seatText(k)+' HARNESS PROX',seat:k,car:k,quiet:seatText(k)}},stop:false,err:'train',fix:[16,30],work:'Pin switch adjusted.',at:'seat'},
 {id:'flapProx',per:.4,seat:true,make(s,o){const k=o.car??Math.floor(s.random()*CARS*SEATS);return {text:seatText(k)+' FLAP PROX',seat:k,car:k}},stop:false,err:'train',fix:[14,26],work:'The switch under the foot flaps was bent. Set again.',at:'seat'},
 {id:'chassisProx',per:.3,seat:true,make(s,o){const r=o.car??Math.floor(s.random()*CARS);return {text:'ROW '+(r+1)+' CHASSIS PIN PROX',r,car:r}},stop:false,err:'train',fix:[16,30],work:'The pin was home; its switch had slipped.',at:'seat'},
 // The ones that take long: a loaded train is stranded and has to be
 // evacuated (evac.js). major: where the train stands when it happens.
 {id:'gearbox',per:.05,major:'lift',text:'LIFT GEARBOX OIL PRESSURE LOW',stop:'lift',at:'drive',say:'an oil line on the lift gearbox has let go. This is not a quick fix.',work:'New oil line on, pressure is good.'},
 {id:'guide',per:.04,major:'lift',text:'CHAIN GUIDE SWITCH TRIPPED',stop:'lift',at:'top',say:'the chain has climbed out of its guide near the top. That takes a while.',work:'The chain is back in its guide and the switch is reset.'},
 {id:'clampAir',per:.05,major:'brakes',text:'SAFETY BRAKE NOT PROVEN OPEN',stop:'estop',at:'brakes',say:'the air valve for the safety brake has seized. The brakes will not open for a while.',work:'New valve in, the brakes open and close.'},
 // The crew's own to notice; nothing on the screen.
 {id:'stuck',per:.45,seat:true,crew:true},
 {id:'contact',per:.12,crew:true},
 {id:'leak',per:.2,crew:true},
 {id:'loose',per:.2,crew:true},
 {id:'wheel',per:.25,crew:true},
 {id:'lamp',per:.25,crew:true},
 {id:'loadGate',per:.3,crew:true},
 {id:'camera',per:.25,crew:true},
 {id:'screen',per:.1,crew:true}
]
const total=faultKinds.reduce((n,k)=>n+k.per,0)
export const faultMethods={
 choose(l){return l[Math.min(l.length-1,Math.floor(this.random()*l.length))]},
 fault(id){return this.faults.find(f=>f.id===id&&f.active)},
 addFault(f){
  if(this.fault(f.id))return
  this.faults.push({active:true,at:this.time,cause:()=>false,...f})
  this.alarm(f.text)
  // The chain stops where it is; a train on its way into the station still
  // gets there.
  if(f.stop==='lift'){
   this.liftRun=false;this.event('chainStop')
   for(const t of this.trains)if(t.phase==='lift'){t.phase='stopped';t.resume='lift'}
  }
  if(f.stop==='estop')this.halt(f.text,!!f.latch)
  else if(f.stop)this.rideStop(f.text)
 },
 // One kind by name (the tests and the training drills use it too). o: on
 // which part, seat or row it shows, and the worn part behind it (upkeep.js).
 breakdown(id,now=false,o={}){
  const k=faultKinds.find(k=>k.id===id);if(!k)return false
  if(k.crew)return this.crewFault(k.id)
  if(this.fault(k.id))return false
  if(k.seat&&!this.stationTrain)return false
  // Waits for a loaded train in the right place.
  if(k.major&&!now){this.pendingMajor??={id,h:.3+.28*this.random()};return true}
  k.start?.(this)
  this.addFault({...k,...k.make?.(this,o),...k.seat?{train:this.stationTrain.id}:{},...o.defect?{defect:o.defect}:{},needsTech:!!k.fix||!!k.major,endsAt:k.self?this.time+k.self:null,cause:()=>false})
  const f=this.fault(k.id);if(k.self)f.cause=()=>this.time<f.endsAt
  if(this.wrench)this.rootCause(f)
  return true
 },
 crewFault(id){
  const g=this.gremlins
  if(id==='stuck'){
   // The next train in: one seat will not let go when the rest are released.
   const t=this.trains.find(t=>t.seats.some(x=>x.p?.state==='riding')&&t.phase!=='station');if(!t)return false
   const ks=t.seats.map((x,k)=>k).filter(k=>t.seats[k].p&&!t.seats[k].out)
   if(!ks.length)return false
   // desk: UNLOCKs until it lets go; null, only the release keys open it.
   const k=this.choose(ks);t.seats[k].stuck={desk:this.choose([1,1,2,null,null]),tries:0};this.behind('stuck',t,k);return true
  }
  // A car's release valve hangs: the whole row stays shut.
  if(id==='contact'){
   const t=this.trains.find(t=>t.seats.some(x=>x.p?.state==='riding')&&t.phase!=='station');if(!t||t.seats.some(x=>x.stuck))return false
   const r=this.choose(Array.from({length:CARS},(_,r)=>r).filter(r=>t.seats.slice(r*SEATS,r*SEATS+SEATS).some(x=>x.p))),desk=this.choose([1,2,null])
   for(let i=0;i<SEATS;i++)t.seats[r*SEATS+i].stuck={desk,tries:0,row:true}
   this.behind('contact',t,r);return true
  }
  // On the next train in: a wheel that knocks, a harness that slips up again
  // after the latch, a foot flap that does not stay shut (visits.js).
  if(['wheel','leak','loose'].includes(id)){
   const t=this.trains.find(t=>t.phase!=='station'&&t.phase!=='storage'&&t.seats.some(x=>x.p))
   if(!t||t.knock!=null||t.seats.some(x=>x.leak||x.loose))return false
   if(id==='wheel'){t.knock=Math.floor(this.random()*CARS);this.behind('wheel',t,t.knock);return true}
   const k=this.choose(t.seats.map((x,k)=>k).filter(k=>!t.seats[k].out));t.seats[k][id]={seen:0};this.behind(id,t,k);return true
  }
  if(id==='lamp'){const free=panelIds.filter(k=>!g.lamps[k]);if(!free.length)return false;g.lamps[this.choose(free)]={until:this.time+90+this.random()*120};return true}
  if(id==='loadGate'){if(g.gate!=null)return false;g.gate={r:Math.floor(this.random()*CARS)};return true}
  if(id==='camera'){if(g.camera)return false;g.camera={n:Math.floor(this.random()*4),until:this.time+45+this.random()*75};return true}
  if(id==='screen'){if(this.screenBack>this.time)return false;this.screenBack=this.time+24;this.record('PANELVIEW RESTART');radio(this,'Booth','The PanelView has restarted itself. The desk buttons still work.');return true}
  return false
 },
 // The worn part behind what the crew will find on a train, for the player who
 // does the maintenance.
 behind(what,t,car){
  if(!this.wrench)return
  const l=kinds.filter(k=>what==='wheel'?k.on==='wheel'&&k.f==='slow':k.seat===what),k=l.length?this.choose(l):null;if(k)this.addDefect(k.id,{train:t.id,car})
 },
 faultStep(dt){
  if(!this.faultRate||!this.run)return
  if(this.random()>=this.faultRate*total*dt/3600)return
  let u=this.random()*total
  for(const k of faultKinds){u-=k.per;if(u<0){this.breakdown(k.id);return}}
 },
 // A breakdown that strands a train happens with riders on it: on the lift
 // some way up, in the safety brake as they come in, and with nobody else out.
 majorStep(){
  const q=this.pendingMajor;if(!q||!this.run||this.stopping||this.evac)return
  const where=faultKinds.find(k=>k.id===q.id).major,loaded=t=>t.seats.some(x=>x.p)
  const t=this.trains.find(t=>loaded(t)&&(where==='lift'?t.phase==='lift'&&(at(t.s).y-RAIL)/(crestY-RAIL)>q.h:t.phase==='sf'&&t.v<.4||t.phase==='sfHold'))
  // Not with another train out as well; one rolling in from the brakes gets
  // to the station.
  if(!t||this.trains.some(o=>o!==t&&loaded(o)&&['depart','entry','lift','course','sv','svHold','turn','sf',...where==='lift'?[]:['advance']].includes(o.phase)))return
  this.pendingMajor=null;this.breakdown(q.id,true)
 },
 // Maintenance answers the booth phone, works on it and clears the fault. For
 // a repair out by the track they lock the ride out first (lockout.js) and
 // report it fixed once their lock is off again.
 serviceStep(){
  this.majorStep()
  for(const f of this.activeFaults){
   if(!f.needsTech)continue
   // The player's own to find and to put right.
   if(this.wrench&&!f.helper){this.rootCause(f);this.ownFault(f);continue}
   if(f.callAt==null){
    const [a,b]=f.fix??[20,45]
    f.callAt=this.time;f.fixAt=f.major?null:this.time+a+(b-a)*this.random();f.hereAt=this.time+(f.major?8:Math.min(9,(f.fixAt-this.time)*.3))
    radio(this,'Booth','Maintenance to Superman: '+f.text.toLowerCase()+'.')
   }
   const out=this.trackFault(f)
   if(out&&!f.wentOut&&!this.roomTech&&this.lockedOut(this.techId,'room')){f.wentOut=true;if(f.fixAt!=null)f.fixAt=Math.max(f.fixAt,this.time+lockOffTime+5)}
   if(!f.here&&this.time>=f.hereAt&&(!out||f.major||f.wentOut)){f.here=true;feed(this,'Maintenance is on site for '+f.text.toLowerCase()+'.',{who:'Maintenance'})}
   if(f.major&&!f.verdict&&!this.run&&this.time>=f.hereAt+8){f.verdict=true;radio(this,'Maintenance','Superman, '+f.say+' The riders have to come off the train.')}
   if(f.major&&f.verdict&&f.fixAt==null&&!this.run&&!this.evac&&!this.stranded.length)f.fixAt=this.time+28+24*this.random()
   if(f.fixAt!=null&&this.time>=f.fixAt&&(!out||f.wentOut&&(this.evac||!this.lockBusy('room',this.techId)||this.techWant))){
    if(this.wrench&&f.defect&&!f.defect.done)this.defectDone(f.defect,'the second technician');else this.clearFault(f)
   }
  }
  // One that was acknowledged while it stood goes away with its cause; one
  // that was not waits for the ACKNOWLEDGE.
  for(const f of this.activeFaults)if(!f.needsTech&&!f.cause()&&!this.alarms.includes(f.text)){f.active=false;this.record('FAULT RESET · '+f.text)}
  if(this.faults.some(f=>!f.active))this.faults=this.faults.filter(f=>f.active)
  // Brake air bleeds away without the compressor; below 100 psi the ride stops.
  // An empty receiver fills faster than a full one tops up.
  const airTo=this.compressor?this.airTarget:0
  this.airBase+=Math.max(-(this.compressor?.8:1)*this.stepDt,Math.min((this.airBase<90&&airTo>100?3:1.1)*this.stepDt,airTo-this.airBase))
  if(this.airBase<100&&this.run&&!this.stopping&&airTo<100){this.alarm('LOW BRAKE AIR');this.rideStop('LOW BRAKE AIR')}
  const g=this.gremlins
  for(const [k,l] of Object.entries(g.lamps)){
   if(!l.told&&this.enableWanted(k)&&!this.panels[k].enable){l.told=true;feed(this,'The ENABLE lamp on the '+station.panels[k].name.toLowerCase()+' box is burned out. The button still works; maintenance will bring a lamp.',{who:station.panels[k].side?'Exit':'Load'})}
   if(this.time>l.until&&!this.enables[k])delete g.lamps[k]
  }
  if(g.camera&&this.time>g.camera.until)g.camera=null
  // Seats closed after a release with the keys: looked at between trains.
  for(const t of this.trains)t.seats.forEach((x,k)=>{
   if(!x.out)return
   if(this.wrench&&(this.seatDefect(t.id,k)||this.defects.some(d=>!d.done&&d.train===t.id&&d.kind.seat==='contact'&&d.car===Math.floor(k/SEATS))))return
   x.outUntil??=this.time+90+this.random()*90
   if(this.time>=x.outUntil&&!x.p){x.out=false;x.outUntil=null;feed(this,'Train '+(t.id+1)+' '+seatText(k).toLowerCase()+' · checked by maintenance and back in use.',{who:'Maintenance'})}
  })
 }
}
