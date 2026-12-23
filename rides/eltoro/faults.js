// What breaks on El Toro over a day, what the control system does about it and
// who puts it right. DOM-free; mixed into the ride like platform.js.
//
// The control system only reports what it can sense. A stuck gate or a dead
// camera is for the crew to notice. Kinds, rates and repair times are game
// values built from how cable-lift coasters are generally looked after; none
// is El Toro's own record.
import {radio,feed} from '../../engine/messages.js'
import {SEATS,RAIL,at,crestY,sensors,brakes,tires} from './track.js'
const seatText=k=>'ROW '+(Math.floor(k/SEATS)+1)+' SEAT '+(k%SEATS+1)

// per: how many an hour at the occasional setting. stop: 'estop' halts
// everything where it is, true runs a controlled ride stop, false only
// inhibits a dispatch. fix: seconds from the call to the repair, kept short
// so nobody waits long (the player). self: seconds until the
// cause goes away by itself, leaving FAULT RESET to the operator.
export const faultKinds=[
 {id:'air',per:.3,start(s){s.airTarget=86},text:'BRAKE AIR COMPRESSOR TRIPPED',stop:false,fix:[24,44],done(s){s.airTarget=112},work:'The compressor tripped on its thermal switch. It is running again.',at:'brakes'},
 {id:'winch',per:.3,text:'WINCH DRIVE OVERLOAD',stop:'estop',fix:[26,52],work:'Overload reset, the winch current is normal.',at:'winch'},
 {id:'winchComm',per:.25,text:'WINCH DRIVE COMMUNICATION LOST',stop:'estop',self:9},
 {id:'cable',per:.12,text:'CABLE TENSION SWITCH',stop:true,fix:[32,56],work:'The cable take-up is back in its range.',at:'winch'},
 {id:'idler',per:.15,text:'IDLE WHEEL ENCODERS DISAGREE',stop:true,fix:[24,46],work:'The coupling on one idle wheel encoder had slipped.',at:'top'},
 {id:'catchCar',per:.2,text:'CATCH CAR NOT IN HOME POSITION',stop:true,fix:[18,36],work:'Grease on the catch car switch, wiped off.',at:'foot'},
 {id:'block',per:.25,make(s){const q=s.choose(sensors);return {text:q.group+' '+q.n+' (S) (M) DISAGREE',part:q.id}},stop:true,fix:[20,40],work:'Gap reset on the switch.',at:'brakes'},
 {id:'clamp',per:.2,make(s){const q=s.choose(brakes);return {text:'BRAKE '+q.id+' NOT PROVEN CLOSED',part:q.id}},stop:true,fix:[22,44],work:'Valve swapped, the brake proves closed.',at:'brakes'},
 {id:'tire',per:.3,make(s){const q=s.choose(tires);return {text:'DRIVE TIRE '+q.id+' OVERLOAD',part:q.id}},stop:true,fix:[18,38],work:'Tire pressure was low; pumped up and the overload is reset.',at:'brakes'},
 {id:'switch',per:.12,text:'TRACK SWITCH LOCK NOT PROVEN',stop:true,fix:[18,34],work:'The lock pin is home; the switch was loose.',at:'switch'},
 {id:'estopChain',per:.2,text:'E-STOP CIRCUIT DROPPED OUT',stop:'estop',latch:true,self:6},
 {id:'power',per:.1,text:'SUPPLY VOLTAGE DIP',stop:'estop',latch:true,self:14},
 {id:'wind',per:.12,text:'ANEMOMETER SIGNAL LOST',stop:false,fix:[18,36],work:'The wind gauge plug had water in it.',at:'top'},
 {id:'winchTemp',per:.12,text:'WINCH MOTOR TEMPERATURE HIGH',stop:false,fix:[24,44],work:'The cooling fan was choked with dust. Cleaned, the temperature is coming down.',at:'winch'},
 {id:'hydraulic',per:.12,text:'HARNESS RELEASE PRESSURE LOW',stop:false,fix:[18,34],work:'Topped up, the release has its pressure back.',at:'station'},
 {id:'prox',per:.5,seat:true,make(s){const k=Math.floor(s.random()*s.trains[0].seats.length);return {text:seatText(k)+' HARNESS SWITCH',seat:k}},stop:false,fix:[16,30],work:'Seat switch adjusted.',at:'seat'},
 // The crew's own to notice; nothing on the screen.
 {id:'stuck',per:.5,seat:true,crew:true},
 {id:'leak',per:.2,crew:true},
 {id:'latch',per:.2,crew:true},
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
  if(f.stop==='estop')this.halt(f.text,!!f.latch)
  else if(f.stop)this.rideStop(f.text)
 },
 // One kind by name (the tests and the training drills use it too).
 breakdown(id){
  const k=faultKinds.find(k=>k.id===id);if(!k)return false
  if(k.crew)return this.crewFault(k.id)
  if(this.fault(k.id)||k.seat&&!this.stationTrain)return false
  k.start?.(this)
  this.addFault({...k,...k.make?.(this),needsTech:!!k.fix,endsAt:k.self?this.time+k.self:null,cause:()=>false})
  const f=this.fault(k.id);if(k.self)f.cause=()=>this.time<f.endsAt
  return true
 },
 crewFault(id){
  const g=this.gremlins
  // On the next train in: a bar that stays shut when the rest let go, one
  // whose valve leaks, a buckle with a worn latch.
  if(['stuck','leak','latch'].includes(id)){
   const t=this.trains.find(t=>t.phase!=='station'&&t.seats.some(x=>x.p));if(!t||t.seats.some(x=>x.stuck||x.leak||x.latch))return false
   const ks=t.seats.map((x,k)=>k).filter(k=>!t.seats[k].out&&(id!=='stuck'||t.seats[k].p));if(!ks.length)return false
   t.seats[this.choose(ks)][id]={seen:0};return true
  }
  if(id==='loadGate'){if(g.gate!=null)return false;g.gate={r:Math.floor(this.random()*this.gates.length)};return true}
  if(id==='camera'){if(g.camera)return false;g.camera={n:Math.floor(this.random()*4),until:this.time+45+this.random()*75};return true}
  if(id==='screen'){if(this.screenBack>this.time)return false;this.screenBack=this.time+24;this.record('SCREEN RESTART');radio(this,'Booth','The screen has restarted itself. The buttons still work.');return true}
  return false
 },
 faultStep(dt){
  if(!this.faultRate||!this.run)return
  if(this.random()>=this.faultRate*total*dt/3600)return
  let u=this.random()*total
  for(const k of faultKinds){u-=k.per;if(u<0){this.breakdown(k.id);return}}
 },
 // Maintenance answers the booth phone, works on it and clears the fault.
 serviceStep(dt){
  this.stuckStep();this.visitStep()
  for(const f of this.activeFaults){
   if(!f.needsTech)continue
   if(f.callAt==null){
    const [a,b]=f.fix
    f.callAt=this.time;f.fixAt=this.time+a+(b-a)*this.random();f.hereAt=this.time+Math.min(9,(f.fixAt-this.time)*.3)
    radio(this,'Booth','Maintenance to El Toro: '+f.text.toLowerCase()+'.')
   }
   if(!f.here&&this.time>=f.hereAt){f.here=true;feed(this,'Maintenance is on site for '+f.text.toLowerCase()+'.',{who:'Maintenance'})}
   if(this.time>=f.fixAt){
    f.needsTech=false;f.here=false;f.cause=()=>false;f.done?.(this)
    radio(this,'Maintenance','El Toro, '+f.text.toLowerCase()+': '+f.work[0].toLowerCase()+f.work.slice(1)+(this.alarms.includes(f.text)?' FAULT RESET when you are ready':' It is reset')+(this.run?'.':', then start.'))
    this.record('MAINTENANCE CLEAR · '+f.text)
   }
  }
  // One that was reset while it stood goes away with its cause; one that was
  // not waits for FAULT RESET.
  for(const f of this.activeFaults)if(!f.needsTech&&!f.cause()&&!this.alarms.includes(f.text)){f.active=false;this.record('FAULT RESET · '+f.text)}
  if(this.faults.some(f=>!f.active))this.faults=this.faults.filter(f=>f.active)
  // Brake air bleeds away without the compressor; below 95 psi the ride stops.
  this.airBase+=Math.max(-dt,Math.min(1.1*dt,this.airTarget-this.airBase))
  if(this.airBase<95&&this.run&&!this.stopping&&this.airTarget<95){this.alarm('LOW BRAKE AIR');this.rideStop('LOW BRAKE AIR')}
  const g=this.gremlins
  if(g.camera&&this.time>g.camera.until)g.camera=null
  // Seats taken out of use: looked at between trains.
  for(const t of this.trains)t.seats.forEach((x,k)=>{
   if(!x.out)return
   x.outUntil??=this.time+90+this.random()*90
   if(this.time>=x.outUntil&&!x.p){x.out=false;x.outUntil=null;x.leak=x.latch=null;feed(this,'Train '+(t.id+1)+' '+seatText(k).toLowerCase()+' · checked by maintenance and back in use.',{who:'Maintenance'})}
  })
 },
 // How far up the lift a train is, 0 to 1.
 liftShare(t){return Math.max(0,(at(t.s).y-RAIL)/(crestY-RAIL))}
}
