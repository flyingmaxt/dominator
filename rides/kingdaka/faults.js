// What breaks on Ka over a day, what the control system does about it and who
// puts it right. DOM-free; mixed into the ride like platform.js.
//
// The panel has no screen: WARNING, TROUBLE and the lamps are all it shows,
// and the fault's text is in the control system's own log. Kinds, rates and
// repair times are game values built from how hydraulic launch coasters are
// looked after; none is the ride's own record.
import {radio,feed} from '../../engine/messages.js'
import {SEATCOUNT,ROWS,sensors,tyreSets} from './track.js'
import {seatName} from './platform.js'
// per: how many an hour at the occasional setting. stop: 'estop' halts
// everything, true runs a ride stop, false only holds the next launch.
// fix: seconds from the call to the repair. self: gone by itself after that.
export const faultKinds=[
 {id:'accumulator',per:.4,text:'ACCUMULATOR PRESSURE LOW',stop:false,fix:[24,48],work:'Nitrogen topped up in one accumulator, the pressure holds.',at:'winch'},
 {id:'winch',per:.35,text:'WINCH MOTOR PRESSURE UNEVEN',stop:true,fix:[28,55],work:'One hydraulic motor was valved off and is back in line.',at:'winch'},
 {id:'oilTemp',per:.3,text:'HYDRAULIC OIL TEMPERATURE HIGH',stop:false,fix:[24,50],work:'The oil cooler fan had tripped. It runs, the oil is cooling down.',at:'winch'},
 {id:'cable',per:.15,text:'LAUNCH CABLE TENSION SWITCH',stop:true,fix:[34,60],work:'The cable is tensioned again and its switch is in range.',at:'pulleys'},
 {id:'catchCar',per:.35,text:'CATCH CAR HOME SWITCH NOT MADE',stop:false,fix:[18,36],work:'Cable grease on the switch, wiped off.',at:'launch'},
 {id:'fin',per:.35,text:'LAUNCH TRACK BRAKE NOT PROVEN DOWN',stop:false,fix:[22,42],work:'An air line to one pair of brakes had come loose.',at:'launch'},
 {id:'frontSwitch',per:.2,text:'FRONT TRACK SWITCH LOCK NOT PROVEN',stop:true,fix:[20,38],work:'The lock pin is home; its switch was loose.',at:'front'},
 {id:'rearSwitch',per:.2,text:'REAR TRACK SWITCH LOCK NOT PROVEN',stop:true,fix:[20,38],work:'The lock pin is home; its switch was loose.',at:'rear'},
 {id:'block',per:.3,make(s){const q=s.choose(sensors);return {text:q.label+' SWITCH DISAGREES',part:q.id}},stop:true,fix:[20,40],work:'Gap reset on the proximity switch.',at:'brakes'},
 {id:'tyre',per:.35,make(s){const q=s.choose(tyreSets);return {text:'DRIVE TIRE '+q.id+' OVERLOAD',part:q.id}},stop:true,fix:[18,38],work:'Tire pressure was low; pumped up and the overload is reset.',at:'brakes'},
 {id:'speed',per:.25,text:'LAUNCH SPEED SENSORS DISAGREE',stop:false,fix:[18,36],work:'One speed sensor cleaned.',at:'launch'},
 {id:'estopChain',per:.15,text:'E-STOP CIRCUIT DROPPED OUT',stop:'estop',latch:true,self:6},
 {id:'power',per:.1,text:'SUPPLY VOLTAGE DIP',stop:'estop',latch:true,self:14},
 {id:'wind',per:.12,text:'ANEMOMETER SIGNAL LOST',stop:false,fix:[18,36],work:'The wind gauge plug at the top had water in it.',at:'tower'},
 {id:'prox',per:.45,make(s){const t=s.choose(s.fleet),k=Math.floor(s.random()*SEATCOUNT);return {text:'TRAIN '+(t.id+1)+' '+seatName(k).toUpperCase()+' RESTRAINT SWITCH',train:t.id,seat:k}},stop:false,note:true,fix:[18,34],work:'Seat switch adjusted.',at:'seat'},
 {id:'weak',per:.2,crew:true},{id:'leak',per:.2,crew:true},{id:'latch',per:.2,crew:true},{id:'gate',per:.35,crew:true}
]
const total=faultKinds.reduce((n,k)=>n+k.per,0)
export const faultMethods={
 choose(l){return l[Math.min(l.length-1,Math.floor(this.random()*l.length))]},
 fault(id){return this.faults.find(f=>f.id===id&&f.active)},
 breakdown(id){
  const k=faultKinds.find(k=>k.id===id);if(!k)return false
  if(k.crew)return this.crewFault(id)
  if(this.fault(id))return false
  const f={active:true,at:this.time,...k,...k.make?.(this),needsTech:!!k.fix,endsAt:k.self?this.time+k.self:null};f.cause=()=>k.self?this.time<f.endsAt:!!f.needsTech
  this.faults.push(f);this.alarm(f.text)
  if(f.stop==='estop')this.halt(f.text,!!f.latch);else if(f.stop)this.rideStop(f.text)
  return true
 },
 crewFault(id){
  const g=this.gremlins
  if(id==='weak'){if(this.weakLaunch)return false;this.weakLaunch=.9+this.random()*1.6;this.weakUntil=this.launches+2;return true}      // the winch loses a little for two launches
  if(id==='gate'){if(g.gate)return false;g.gate={d:Math.floor(this.random()*4),r:Math.floor(this.random()*ROWS)};return true}
  const t=this.fleet.find(t=>t.phase!=='dock');if(!t||t.seats.some(x=>x.leak||x.latch))return false
  t.seats[Math.floor(this.random()*SEATCOUNT)][id]={seen:0};return true
 },
 faultStep(dt){
  if(this.weakLaunch&&this.launches>=this.weakUntil)this.weakLaunch=0
  if(this.faultRate&&this.run&&this.random()<this.faultRate*total*dt/3600){let u=this.random()*total;for(const k of faultKinds){u-=k.per;if(u<0){this.breakdown(k.id);break}}}
  for(const f of this.activeFaults){
   if(!f.needsTech)continue
   if(f.callAt==null){
    const [a,b]=f.fix;f.callAt=this.time;f.fixAt=this.time+a+(b-a)*this.random();f.hereAt=this.time+Math.min(9,(f.fixAt-this.time)*.3)
    radio(this,'Booth','Maintenance to Kingda Ka: '+f.text.toLowerCase()+'.')
   }
   if(!f.here&&this.time>=f.hereAt){f.here=true;feed(this,'Maintenance is on site for '+f.text.toLowerCase()+'.',{who:'Maintenance'})}
   if(this.time>=f.fixAt){
    f.needsTech=false;f.here=false
    radio(this,'Maintenance','Kingda Ka, '+f.text.toLowerCase()+': '+f.work[0].toLowerCase()+f.work.slice(1)+' E-STOP RESET clears it'+(this.run?'.':', then start.'))
    this.record('MAINTENANCE CLEAR · '+f.text)
   }
  }
  // Seats taken out of use: looked at between trains.
  for(const t of this.trains)t.seats.forEach((x,k)=>{if(x.out&&this.time>=(x.outUntil??=this.time+120)&&!x.p){x.out=false;x.outUntil=x.leak=x.latch=null;feed(this,'Train '+(t.id+1)+' '+seatName(k).toLowerCase()+' · checked by maintenance and back in use.',{who:'Maintenance'})}})
  // A bar whose valve leaks creeps up until its switch drops out.
  for(const D of this.docks)if(D.train&&D.parked)for(const x of D.train.seats)if(x.leak&&x.lock&&!(x.push>0)&&x.h>.7)x.h=Math.max(.77,x.h-.03*dt)
 },
 clearFaults(){let n=0;for(const f of this.faults)if(f.active&&!f.cause()){f.active=false;n++}this.faults=this.faults.filter(f=>f.active);return n}
}
