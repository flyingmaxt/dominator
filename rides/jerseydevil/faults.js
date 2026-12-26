// What breaks on Jersey Devil Coaster over a day, what the control system does
// about it and who puts it right. DOM-free; mixed into the ride like
// platform.js.
//
// The control system only reports what it can sense; a bar that stays shut or
// creeps up is for the crew to notice. Kinds, rates and repair times are game
// values built from how coasters of this kind are generally looked after; none
// is the ride's own record. Work beside the track needs the PROSAFE KEY: out
// of the panel nothing can move, and it opens the gates to the track.
import {radio,feed} from '../../engine/messages.js'
import {logService} from './machinery.js'
import {majorKinds} from './evac.js'
import {lowAir} from './power.js'
import {CARS,RAIL,crestY,frame,sensors,brakes,tires} from './track.js'
const seatText=k=>'CAR '+(k+1)
const sets={brakes:'BRAKES',turn:'TURN',pre:'PRESTATION',station:'STATION',launch:'LIFT',block:'BLOCK BRAKE'}

// per: how many an hour at the occasional setting. stop: 'halt' stops
// everything where it is, 'station' only the station, true runs a ride stop,
// false holds the next train. fix: seconds from the call to the repair, kept
// short so nobody waits long (the player). key: maintenance has to have the
// PROSAFE KEY first. self: seconds until the cause goes away by itself, leaving
// ACKNOWLEDGE to the operator.
export const faultKinds=[
 {id:'air',per:.3,start(s){s.airTarget=78},text:'BRAKE AIR COMPRESSOR TRIPPED',stop:false,fix:[24,44],done(s){s.airTarget=104},work:'The compressor tripped on its thermal switch. It is running again.',at:'brakes'},
 {id:'drive',per:.35,text:'LIFT DRIVE OVERLOAD',stop:'lift',fix:[24,46],work:'Overload reset, the motor current is normal.',at:'lift'},
 {id:'driveComm',per:.25,text:'LIFT DRIVE COMMUNICATION LOST',stop:'halt',self:9},
 {id:'chain',per:.15,text:'LIFT CHAIN TENSION SWITCH',stop:'lift',key:true,fix:[24,42],work:'The take-up is back in its range.',at:'lift'},
 {id:'block',per:.35,make(s,o={}){const q=o.part?{id:o.part}:s.choose(sensors),side=o.side??(s.random()<.5?'A':'B');return {text:q.id+' A / B DISAGREE',part:q.id,side}},stop:true,key:true,fix:[18,36],work:'Gap reset on the switch.',at:'brakes'},
 {id:'blockBrake',per:.2,make(s,o={}){const q=o.part?{id:o.part}:s.choose(brakes);return {text:'BRAKE '+q.id+' NOT PROVEN CLOSED',part:q.id}},stop:true,key:true,fix:[20,38],work:'Valve swapped, the brake proves closed.',at:'block'},
 {id:'tire',per:.4,make(s,o={}){const q=(o.part&&tires.find(q=>q.id===o.part))||s.choose(tires);return {text:'DRIVE TIRE '+q.id+' OVERLOAD · '+sets[q.set],part:q.id}},stop:true,key:true,fix:[18,34],work:'The tire was low; pumped up and the overload is reset.',at:'station'},
 {id:'contact',per:.2,text:'LAP BAR RELEASE CONTACTS NO POWER',stop:'station',fix:[14,28],work:'A fuse. The contacts have power again.',at:'station'},
 {id:'table',per:.12,text:'TRANSFER TABLE LOCK NOT PROVEN',stop:true,key:true,fix:[16,30],work:'The lock pin is home; its switch was loose.',at:'table'},
 {id:'estopChain',per:.2,text:'EMERGENCY STOP CIRCUIT DROPPED OUT',stop:'halt',latch:true,self:6},
 {id:'power',per:.1,text:'SUPPLY VOLTAGE DIP',stop:'halt',latch:true,self:14},
 {id:'wind',per:.12,text:'ANEMOMETER SIGNAL LOST',stop:false,fix:[18,36],work:'The wind gauge plug had water in it.',at:'lift'},
 {id:'driveTemp',per:.12,text:'LIFT MOTOR TEMPERATURE HIGH',stop:false,fix:[24,44],work:'The cooling fan was choked with leaves. Cleaned, the temperature is coming down.',at:'lift'},
 {id:'prox',per:.5,seat:true,make(s,o={}){const k=o.seat??Math.floor(s.random()*CARS);return {text:seatText(k)+' LAP BAR SWITCH',seat:k,train:o.train??s.stationTrain.id}},stop:false,fix:[12,24],work:'Seat switch adjusted.',at:'seat'},
 // The crew's own to notice; nothing on the screen.
 {id:'stuck',per:.5,crew:true},
 {id:'leak',per:.25,crew:true},
 {id:'screen',per:.1,crew:true}
]
const allKinds=[...faultKinds,...majorKinds],total=allKinds.reduce((n,k)=>n+k.per,0)
export const faultMethods={
 choose(l){return l[Math.min(l.length-1,Math.floor(this.random()*l.length))]},
 fault(id){return this.faults.find(f=>f.id===id&&f.active)},
 addFault(f){
  if(this.fault(f.id))return
  this.faults.push({active:true,at:this.time,cause:()=>false,...f})
  this.alarm(f.text)
  if(f.stop==='halt')this.halt(f.text,!!f.latch)
  else if(f.stop==='lift'){if(this.liftOn){this.liftOn=false;this.event('liftStop')}}
  else if(f.stop==='station')this.stationStop(f.text)
  else if(f.stop)this.rideStop(f.text)
 },
 // One kind by name (the tests use it too). o: which part it is, and the defect
 // behind it, when that is known (upkeep.js).
 breakdown(id,o={}){
  const k=allKinds.find(k=>k.id===id);if(!k)return false
  // What a train cannot be brought home from waits for a train it can happen to.
  if(k.zone){if(this.due||this.major)return false;this.due=id;return true}
  if(k.crew)return this.crewFault(k.id)
  if(this.fault(k.id)||k.seat&&!this.stationTrain)return false
  k.start?.(this)
  this.addFault({...k,...k.make?.(this,o),needsTech:!!k.fix,endsAt:k.self?this.time+k.self:null,cause:()=>false,defect:o.defect})
  const f=this.fault(k.id);if(k.self)f.cause=()=>this.time<f.endsAt
  if(this.wrench)this.rootCause(f)
  return true
 },
 crewFault(id){
  // On the next train in: a bar that stays shut when the rest let go, or one
  // whose ratchet slips.
  if(id==='stuck'||id==='leak'){
   const t=this.trains.find(t=>t.phase!=='station'&&t.seats.some(x=>x.p));if(!t||t.seats.some(x=>x.stuck||x.leak))return false
   const ks=t.seats.map((x,k)=>k).filter(k=>!t.seats[k].out&&(id!=='stuck'||t.seats[k].p));if(!ks.length)return false
   const c=this.choose(ks);t.seats[c][id]={seen:0}
   // For whoever does maintenance by hand there is a worn part behind it.
   if(this.wrench&&!this.seatDefect(t.id,c))this.addDefect(this.choose({stuck:['bStuck','bStrut'],leak:['bPawl','bSpring']}[id]),{p:'t'+(t.id+1)+'b',item:'b:'+c})
   return true
  }
  if(id==='screen'){if(this.screenBack>this.time)return false;this.screenBack=this.time+24;this.record('SCREEN RESTART');radio(this,'Booth','The screen has restarted itself. The buttons still work.');return true}
  return false
 },
 faultStep(dt){
  if(!this.faultRate||!this.run)return
  // Worn assemblies fail more often. A reset leaves residual wear.
  const extra=Object.values(this.plant.units).map(u=>[u.fault,u.wear**2*(1+.2*u.repairs)])
  let r=this.random()*3600/(this.faultRate*dt)
  for(const [id,hazard] of extra){r-=hazard;if(r<0){this.breakdown(id);return}}
  if(r>=total)return
  let u=this.random()*total
  for(const k of allKinds){u-=k.per;if(u<0){this.breakdown(k.id);return}}
 },
 // Maintenance is at the booth for the key.
 get keyWanted(){return this.wantKey||this.activeFaults.some(f=>f.key&&f.needsTech&&f.here)},
 // Maintenance answers the booth phone, works on it and clears the fault.
 serviceStep(dt){
  for(const f of this.activeFaults){
   if(!f.needsTech)continue
   // The player's own to find and to put right (upkeep.js).
   if(this.wrench&&!f.helper){this.rootCause(f);this.ownFault(f);continue}
   if(f.callAt==null){
    const [a,b]=f.fix
    logService(this,'Call · '+f.text)
    f.callAt=this.time;f.work0=a+(b-a)*this.random();f.hereAt=this.time+Math.min(9,f.work0*.3);f.fixAt=f.key?null:this.time+f.work0
    radio(this,'Booth','Maintenance to Jersey Devil: '+f.text.toLowerCase()+'.')
   }
   if(!f.here&&this.time>=f.hereAt){f.here=true;feed(this,'Maintenance is '+(f.key?'at the booth for '+f.text.toLowerCase()+' and needs the PROSAFE KEY to go to the track.':'on site for '+f.text.toLowerCase()+'.'),{who:'Maintenance'})}
   if(f.major&&!f.fixAt)this.majorStep(f)
   else if(f.key&&f.here&&f.fixAt==null&&!this.desk.prosafe&&!this.trains.some(t=>Math.abs(t.v)>.05)){this.keyAway=true;this.event('keyOut');f.fixAt=this.time+f.work0*.7;feed(this,'Maintenance has the PROSAFE KEY and is on the way to the track.',{who:'Maintenance'})}
   if(f.fixAt!=null&&this.time>=f.fixAt){const d=f.defect;this.clearFault(f);if(d&&!d.done)this.defectDone(d,'the second technician')}
  }
  // One that was acknowledged while it stood goes away with its cause; one
  // that was not waits for ACKNOWLEDGE.
  for(const f of this.activeFaults)if(!f.needsTech&&!f.cause()&&!this.alarms.includes(f.text)){f.active=false;this.record('CLEARED · '+f.text)}
  if(this.faults.some(f=>!f.active))this.faults=this.faults.filter(f=>f.active)
  // Brake air bleeds away without the compressor; too low, and the ride stops.
  const on=this.compressor;this.airBase+=Math.max((on?-.8:-.25)*dt,Math.min(1.5*dt,(on?this.airTarget:0)-this.airBase))
  if(this.airBase<lowAir&&this.run&&!this.stopping){this.alarm('LOW BRAKE AIR');this.rideStop('LOW BRAKE AIR')}
  // Seats taken out of use: looked at between trains.
  for(const t of this.trains)t.seats.forEach((x,k)=>{
   if(!x.out)return
   x.outUntil??=this.time+90+this.random()*90
   // With a worn ratchet in it, it stays out until that has been changed.
   if(this.wrench&&this.seatDefect(t.id,k))x.outUntil=Math.max(x.outUntil,this.time+30)
   if(this.time>=x.outUntil&&!x.p){x.out=false;x.outUntil=null;x.leak=null;feed(this,'Train '+(t.id+1)+' '+seatText(k).toLowerCase()+' · checked by maintenance and back in use.',{who:'Maintenance'})}
  })
 },
 // How far up the lift a train is, 0 to 1.
 liftShare(t){return Math.max(0,(frame(t.s).p[1]-RAIL)/(crestY-RAIL))}
}
