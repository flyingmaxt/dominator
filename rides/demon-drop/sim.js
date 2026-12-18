// Demon Drop: an Intamin first-generation Freefall, as a DOM-free simulation.
//
// Sourced (see REALISM.md for each source):
//  - six cars, four riders side by side, over-the-shoulder harnesses;
//  - the station loads three cars at a time, then sends them out to wait for
//    their turn up the tower;
//  - a car rolls backwards out of the station, stops at the bottom of the
//    tower and is lifted straight up inside it; at the top it moves forward
//    onto the drop track outside the tower and hangs a moment before release;
//  - 60 ft of vertical free fall, then another 33 ft while levelling out,
//    riders ending on their backs; fin brakes on the runout; drive wheels at
//    the end of the runout;
//  - the car is swung down and reversed down a 45 degree ramp to the lower
//    track, upright again, and rolls back to the station;
//  - a car may not enter the lift until the previous car has completed its
//    descent;
//  - the operator holds a DISPATCH ENABLE button while pressing each car's
//    dispatch button.
// Everything else is a game assumption: exact dimensions, speeds, the gates,
// the restraint lock and release, the status display and the fault list.
import {record,radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {demonDrop} from './ride.js'

export const g=9.81
export const SEATS=4
export const SLOTS=3
const ft=.3048
// Side view in metres: x away from the tower along the runout (riders face +x),
// y up. x is the car's back, where its wheels ride the track.
export const geo={
 liftX:-1.2,dropX:1.55,
 fall:60*ft,R:33*ft,runY:4.8,
 lowY:.35,
 // Three load positions, a car length plus a platform apart.
 slots:[7.2,11.8,16.4],
 // Closest two cars may stand on the lower track, origin to origin.
 pitch:2.5,carDepth:1.7,
 // Where returning cars wait when the load positions are full: clear of the
 // end of the platform and the operator's stand.
 holdX:24,
 brakeFrom:13.5,stopAt:46,runEnd:50
}
geo.top=geo.runY+geo.R+geo.fall
geo.curve=Math.PI*geo.R/2
geo.runStart=geo.dropX+geo.R
geo.dropLength=geo.fall+geo.curve+(geo.runEnd-geo.runStart)
geo.ramp=(geo.runY-geo.lowY)*Math.SQRT2
geo.rampFoot=geo.runEnd-(geo.runY-geo.lowY)

const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

// Where a car is and how it is turned. tilt 0 is upright, PI/2 lying on its
// back (riders facing the sky).
export function carPose(c){
 const {liftX,dropX,top,fall,R,lowY,runY,runStart,runEnd}=geo
 switch(c.sec){
  case 'track':return {x:c.x,y:lowY,tilt:0}
  case 'lift':return {x:liftX,y:lowY+c.d,tilt:0}
  case 'top':return {x:liftX+c.d,y:top,tilt:0}
  case 'drop':{
   const d=c.d
   if(d<=fall)return {x:dropX,y:top-d,tilt:0}
   if(d<=fall+geo.curve){const a=(d-fall)/R;return {x:dropX+R-R*Math.cos(a),y:top-fall-R*Math.sin(a),tilt:a}}
   return {x:runStart+d-fall-geo.curve,y:runY,tilt:Math.PI/2}
  }
  case 'right':{
   // The end section swings the car from its back to 45 degrees, onto its
   // floor wheels; it rolls backwards down the 45 degree ramp and comes upright
   // on the lower track.
   const d=c.d
   if(d<.3)return {x:runEnd,y:runY,tilt:Math.PI/2-Math.PI/4*smooth(d/.3)}
   const along=Math.min(1,(d-.3)/.58),drop=(runY-lowY)*along
   return {x:runEnd-drop,y:runY-drop,tilt:Math.PI/4*(1-smooth((d-.86)/.14))}
  }
 }
 return {x:0,y:0,tilt:0}
}

const items=['phone','sunglasses','hat','keys','water bottle']
const seat=()=>({p:null,bar:0,locked:false,closed:false,checked:false,issue:null,sit:0,leave:0,sitTime:6})
export class DemonDrop{
 constructor({role='operator',cars=6,faultRate=0}={}){
  this.role=role;this.faultRate=faultRate
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.closed=false;this.tech=null;this.power=true;this.estop=false
  this.cycles=0;this.riders=0;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={served:0,wait:0,busyIntervals:[]}
  this.entry=false;this.exit=false;this.dispatchEnable=false;this.signal=null;this.signalAt=-9
  this.binItems=[];this.faults=[];this.wind=9;this.windHold=false
  this.group=SEATS;this.lastDispatch=null;this.dispatchLine=0;this.commandAt=-9
  this.crew={slot:-1,seat:-1,task:'',until:0}
  this.marker=null
  // Three cars in the load positions, three in the return line behind them.
  this.cars=[]
  for(let i=0;i<cars;i++){
   const x=i<SLOTS?geo.slots[i]:geo.holdX+(i-SLOTS)*geo.pitch
   this.cars.push({id:i,sec:'track',x,v:0,d:0,mode:i<SLOTS?'held':'return',slot:i<SLOTS?i:-1,
    seats:Array.from({length:SEATS},seat),hold:0,stuck:false,loaded:false})
  }
  this.line=null
  this.onEvent=null
 }
 get run(){return this.power&&!this.estop}
 event(name){this.events.push(name);if(this.events.length>40)this.events.shift();this.onEvent?.(name)}
 // The cars standing in the load positions, by position.
 get stationCars(){return [0,1,2].map(k=>this.cars.find(c=>c.mode==='held'&&c.slot===k)||null)}
 get held(){return this.cars.filter(c=>c.mode==='held')}
 occupied(sec){return this.cars.some(c=>c.sec===sec)}
 get waiting(){return this.cars.filter(c=>c.sec==='track'&&c.mode==='go')}
 // A car has completed its descent once it is level on the runout, in the fin brakes.
 descending(){return this.cars.some(c=>c.sec==='drop'&&c.d<geo.fall+geo.curve+geo.brakeFrom-geo.runStart)}

 // ---- What the sensors report. The status display shows only these.
 get sensed(){
  const st=this.stationCars
  return {
   slots:st.map(c=>!!c),
   locked:st.map(c=>c?c.seats.map(x=>x.locked):[false,false,false,false]),
   closed:st.map(c=>c?c.seats.map(x=>x.closed&&x.locked):[false,false,false,false]),
   base:this.waiting.length,lift:this.occupied('lift'),top:this.occupied('top'),
   drop:this.occupied('drop'),transfer:this.occupied('right'),
   returnCount:this.cars.filter(c=>c.mode==='return').length,
   entry:this.entry,exit:this.exit,enable:this.dispatchEnable,wind:this.wind,windHold:this.windHold,
   estop:this.estop,power:this.power,fault:this.faults.find(f=>f.active)?.id||null
  }
 }
 // Dispatch permissives for the car in position k, from sensed signals only.
 permissives(k){
  const n=this.sensed
  return {
   power:this.run,car:n.slots[k],
   ahead:n.slots.slice(0,k).every(x=>!x),
   restraints:n.slots[k]&&n.locked[k].every(Boolean)&&n.closed[k].every(Boolean),
   gates:!n.entry&&!n.exit,enable:n.enable,
   wind:!n.windHold,fault:!n.fault
  }
 }
 canDispatch(k){return Object.values(this.permissives(k)).every(Boolean)}
 anyDispatch(){return [0,1,2].some(k=>this.canDispatch(k))}

 // ---- Operator commands. Each returns true when accepted.
 command(k,arg){
  const st=this.held,ok=v=>{if(!v&&this.role==='operator')this.denied++;return v}
  if(k==='estop'){this.estop=true;record(this,'E-STOP',true);this.event('estop');return true}
  if(k==='reset'){
   if(this.estop&&!this.cars.some(c=>c.v>.05&&c.sec!=='drop')){this.estop=false;record(this,'E-STOP RESET');return true}
   const f=this.faults.find(f=>f.active&&f.resettable)
   if(f){f.active=false;record(this,'FAULT RESET '+f.id.toUpperCase());return true}
   return ok(false)
  }
  if(k==='entry'||k==='exit'){
   if(!this.run)return ok(false)
   this[k]=!this[k];record(this,(k==='entry'?'ENTRY':'EXIT')+(this[k]?' UNLOCKED':' LOCKED'));this.event('gate');return true
  }
  if(k==='lock'){
   if(!this.run||!st.length)return ok(false)
   for(const c of st)for(const x of c.seats)if(!x.locked){
    // The ratchet holds the harness wherever it is now.
    x.locked=true;x.closed=x.bar>.97
    if(x.p&&x.sit<1&&this.role==='operator'&&!this._early){this._early=true;noteConduct(this,'restraintEarly','car '+(c.id+1),'operator')}
   }
   if(this.faultRate&&Math.random()<.04*this.faultRate){
    const c=st[Math.floor(Math.random()*st.length)],i=Math.floor(Math.random()*SEATS)
    c.seats[i].closed=false;this.raise('prox',{car:c.id,seat:i})
   }
   record(this,'RESTRAINTS LOCK');this.event('lock');return true
  }
  if(k==='release'){
   if(!this.run||!st.length)return ok(false)
   for(const c of st)for(const x of c.seats){x.locked=false;x.closed=false;x.checked=false;x.issue=null}
   this._early=false;this.signal=null
   record(this,'RESTRAINTS RELEASE');this.event('release');return true
  }
  if(k==='dispatch'){
   const pos=arg??0
   if(!this.canDispatch(pos))return ok(false)
   if(this.role==='operator'){
    if(this.weatherHold)noteConduct(this,'weatherDispatch','','operator')
    if(this.signal==='stop')noteConduct(this,'stopIgnored','','operator')
    else if(this.signal!=='clear')noteConduct(this,'noAllClear','position '+(pos+1),'operator')
   }
   this.dispatch(this.stationCars[pos]);return true
  }
  return ok(false)
 }
 dispatch(c){
  c.mode='go';c.slot=-1
  const riders=c.seats.filter(x=>x.p).length
  this.cycles++;this.riders+=riders
  // Pace is judged on dispatches with a full line waiting.
  if(this.lastDispatch!=null&&this.dispatchLine>=8)this.stats.busyIntervals.push(this.time-this.lastDispatch)
  this.lastDispatch=this.time;this.dispatchLine=(this.line?.people.length||0)+(this.line?.fast.length||0)
  for(const x of c.seats)if(x.p){
   x.p.rode=true
   if(x.p.item&&!x.p.stored){this.riderStats.items++;if(this.role==='attendant')noteConduct(this,'missedLoose',x.p.item,'attendant');x.p.lost=true;this.lostItems++}
  }
  c.loaded=false
  // The all clear covers the cars it was given for. Once the last leaves, it is spent.
  if(!this.held.length){this.signal=null;this._early=false;this._premature=false}
  record(this,'DISPATCH CAR '+(c.id+1));this.event('dispatch')
 }

 // ---- The attendant: seat checks and hand signals.
 // check(k,i): push down and pull up on the harness, look for loose items.
 check(k,i){
  const c=this.stationCars[k],x=c?.seats[i]
  if(!x)return null
  // An empty seat rides with its harness down and locked.
  if(!x.p){x.bar=1;x.closed=x.locked;x.checked=x.locked;return x.locked?'Empty seat, harness down and locked':'Empty seat, harness pulled down'}
  if(x.sit<1||x.p.rode)return null
  if(!x.locked)return 'Harness is not locked yet'
  let found=''
  if(x.bar<.97){x.bar=1;x.closed=true;found='Harness pushed down to the last click'}
  if(x.p.item&&!x.p.stored){x.p.stored=true;this.binItems.push(x.p.item);found=(found?found+'; ':'')+x.p.item+' to the bin'}
  x.checked=true
  if(found)x.issue=found
  return found||'Harness snug, no loose items'
 }
 // Every seat of every car standing in the station, empty cars included,
 // once there are guests to send.
 checkedAll(){
  const held=this.held
  return held.some(c=>c.seats.some(x=>x.p&&!x.p.rode))&&held.every(c=>c.seats.every(x=>x.checked))
 }
 handSignal(kind){
  if(kind==='clear'&&!this.checkedAll()&&this.role==='attendant'&&!this._premature){this._premature=true;noteConduct(this,'prematureClear','','attendant')}
  if(kind==='fist'&&!this.held.some(c=>c.seats.some(x=>x.issue)))return false
  this.signal=kind;this.signalAt=this.time;this.event('signal')
  return true
 }
 setEnable(on){this.dispatchEnable=!!on&&this.run}

 // ---- Faults.
 raise(id,extra={}){
  if(this.faults.some(f=>f.id===id&&f.active))return
  const f={id,active:true,at:this.time,resettable:false,...extra}
  this.faults.push(f)
  const text={short:'Car stopped short of the drive wheels at the end of the brake run.',
   prox:'Harness switch on car '+((extra.car??0)+1)+' seat '+((extra.seat??0)+1)+' reads open with the harness down.',
   wind:'Wind over the limit. The lift holds.'}[id]
  f.text=text
  record(this,'FAULT '+id.toUpperCase(),true);this.event('alarm')
  this.callTech()
 }
 // Maintenance works one fault at a time, oldest first.
 callTech(){
  if(this.tech)return false
  const f=this.faults.find(f=>f.active&&f.id!=='wind')
  if(!f)return false
  radio(this,'Maint','Maintenance on the way: '+f.text)
  this.tech={f,until:this.time+(f.id==='short'?240:150)+Math.random()*120}
  return true
 }

 // ---- Simulation.
 tick(dt){
  const h=1/60
  this.acc=(this.acc||0)+dt
  while(this.acc>=h){this.acc-=h;this.step(h)}
 }
 step(h){
  this.time+=h
  this.wind=this.sharedWind??9
  this.windHold=this.wind>34
  if(this.tech&&this.time>=this.tech.until){
   const f=this.tech.f
   if(f.active){
    f.active=false
    if(f.id==='short'){const c=this.cars.find(c=>c.stuck);if(c)c.stuck=false}
    if(f.id==='prox'){const c=this.cars[f.car],x=c?.seats[f.seat];if(x)x.closed=x.locked&&x.bar>.97}
    radio(this,'Maint',f.id==='short'?'Car is on the drive wheels. You are clear.':'Switch adjusted. Seat reads closed.');record(this,'FAULT CLEARED '+f.id.toUpperCase())
   }
   this.tech=null
   this.callTech()
  }
  this.moveCars(h)
  this.stationStep(h)
  this.ai(h)
  this.line?.update(h,null,this.group)
 }
 moveCars(h){
  const free=sec=>!this.cars.some(c=>c.sec===sec)
  for(const sec of ['right','drop','top','lift'])for(const c of this.cars.filter(c=>c.sec===sec)){
   if(!this.run&&sec!=='drop'){c.v=0;continue}
   if(sec==='lift'){
    const L=geo.top-geo.lowY
    c.v=Math.min(6,c.v+3*h,Math.sqrt(2*2*Math.max(0,L-c.d))+.05)
    c.d=Math.min(L,c.d+c.v*h)
    if(c.d>=L&&free('top')){c.sec='top';c.d=0;c.v=0;c.hold=0}
   }else if(sec==='top'){
    const L=geo.dropX-geo.liftX
    if(c.d<L){c.v=Math.min(.45,c.v+.4*h,Math.sqrt(2*.4*(L-c.d))+.01);c.d=Math.min(L,c.d+c.v*h)}
    else{
     c.v=0;c.hold+=h
     // The hang over the drop track varies so riders cannot count it down.
     c.holdFor??=2+Math.random()*3
     if(c.hold>=c.holdFor&&free('drop')&&this.run){c.sec='drop';c.d=0;c.v=0;c.holdFor=null;c.peak=0;this.event('release')}
    }
   }else if(sec==='drop'){
    const {fall,R}=geo,curveEnd=fall+geo.curve
    const runX=geo.runStart+c.d-curveEnd
    let a
    if(c.d<fall)a=g-.0006*c.v*c.v
    else if(c.d<curveEnd)a=g*Math.cos((c.d-fall)/R)-.0006*c.v*c.v
    else if(runX>=geo.brakeFrom&&runX<geo.stopAt){
     // Fin brakes, graded to bring the car to the drive wheels.
     const left=Math.max(.5,geo.stopAt-runX)
     a=-Math.min(12,c.v*c.v/(2*left))-.3
    }else a=-.2
    c.v=Math.max(0,c.v+a*h)
    if(runX>=geo.stopAt-.2){
     if(!c.rolled){c.rolled=true;if(this.faultRate&&Math.random()<.02*this.faultRate){c.stuck=true;this.raise('short')}}
     // Drive wheels carry it to the end of the runout.
     if(!c.stuck)c.v=Math.max(c.v,.8)
    }
    if(c.stuck)c.v=0
    c.d+=c.v*h
    c.peak=Math.max(c.peak||0,c.v)
    if(c.d>=geo.dropLength){c.d=geo.dropLength;c.v=0;if(free('right')){c.sec='right';c.d=0;c.rolled=false}}
   }else if(sec==='right'){
    // Swing down, then roll backwards down the ramp, if the lower track has room.
    const last=this.cars.filter(o=>o.sec==='track').reduce((m,o)=>Math.max(m,o.x),-99)
    if(c.d<.97||last<geo.rampFoot-geo.pitch){c.d=Math.min(1,c.d+h/9)}
    if(c.d>=1){c.sec='track';c.x=geo.rampFoot;c.v=.4;c.mode='return';c.slot=-1}
   }
  }
  this.moveTrack(h)
 }
 // The lower track: cars move toward the tower, nose to tail, and never pass.
 moveTrack(h){
  const cars=this.cars.filter(c=>c.sec==='track').sort((a,b)=>a.x-b.x)
  // Load positions fill front first. A returning car heads for the position
  // after the last one held or claimed by the cars in front of it; it cannot
  // pass a car standing in the station.
  let used=-1
  for(const c of cars){
   if(c.mode==='held')used=Math.max(used,c.slot)
   else if(c.mode==='return'){c.target=used+1<SLOTS?used+1:-1;if(c.target>=0)used=c.target;else used=SLOTS}
  }
  cars.forEach((c,i)=>{
   const ahead=cars[i-1],min=ahead?ahead.x+geo.pitch:-Infinity
   let goal
   if(c.mode==='held')goal=geo.slots[c.slot]
   else if(c.mode==='go')goal=geo.liftX
   else goal=c.target>=0?geo.slots[c.target]:Math.max(min,geo.holdX)
   const want=goal
   goal=Math.max(goal,min)
   const gap=c.x-goal
   if(!this.run){c.v=0;return}
   c.v=Math.min(.9,c.v+.6*h,Math.sqrt(2*.6*Math.max(0,gap))+.02)
   if(gap<=.004){c.x=goal;c.v=0}else c.x=Math.max(goal,c.x-c.v*h)
   // Arrived in its load position.
   if(c.mode==='return'&&c.target>=0&&c.v===0&&Math.abs(c.x-want)<.01){
    c.mode='held';c.slot=c.target;record(this,'CAR '+(c.id+1)+' IN POSITION '+(c.slot+1));this.event('arrive')
   }
   // At the foot of the tower: the lift takes it when the previous car has
   // completed its descent and nothing is in the lift or at the top.
   if(c.mode==='go'&&i===0&&Math.abs(c.x-geo.liftX)<.01&&!this.occupied('lift')&&!this.occupied('top')&&!this.descending()&&!this.windHold){
    c.sec='lift';c.d=0;c.v=0
   }
  })
 }
 // ---- Station: guests out, guests in.
 stationStep(h){
  const held=this.held
  for(const c of held)for(const x of c.seats){
   if(!x.p)continue
   if(x.p.rode&&!x.locked){
    x.bar=Math.max(0,x.bar-h/1.2)
    if(x.bar<.05&&this.exit){x.leave+=h/6;if(x.leave>=1){x.p=null;x.leave=0;x.sit=0;x.issue=null;x.checked=false}}
   }else if(!x.p.rode){
    if(this.marker?.p===x.p)continue
    // Walk from the entry gate to the seat, climb in and settle.
    x.sit=Math.min(1,x.sit+h/x.sitTime)
    if(x.sit>=1&&!x.locked)x.bar=Math.min(1,x.bar+h/(1.4+x.p.fear))
   }
  }
  // Boarding: each empty car in position takes the next group.
  if(this.entry&&this.run&&this.line&&!this.closed){
   for(const c of this.stationCars){
    if(!c||c.loaded||c.seats.some(x=>x.p||x.locked))continue
    const n=Math.min(this.group,SEATS)
    if(!this.line.ready(n))break
    const guests=this.line.take(n)
    guests.forEach((p,i)=>{
     const x=c.seats[i];x.p=p;x.sit=0;x.bar=0;x.checked=false;x.issue=null
     x.sitTime=(3+.75*i+1.2*c.slot)/1.1+3+3*p.fear
     p.rode=false;p.stored=false;p.boardedAt=this.time
     this.stats.served++;this.stats.wait+=Math.max(0,this.line.clock-p.joined)
     if(Math.random()<.22*(this.issueRate??1))p.item=items[Math.floor(Math.random()*items.length)]
     if(!this.marker&&Math.random()<.05*(this.issueRate??1)){p.heightIn=demonDrop.minHeight-2+Math.floor(Math.random()*4);this.marker={p,car:c,seat:i,at:this.time};feed(this,'Guest at the '+demonDrop.minHeight+' in marker.',{who:'Guest',heard:true})}
    })
    c.loaded=true
   }
  }
  for(const c of held)if(!c.seats.some(x=>x.p))c.loaded=false
  this.boarding=held.some(c=>c.seats.some(x=>x.p&&!x.p.rode&&x.sit<1))
 }
 // The height marker at the entrance. The simulated attendant measures correctly.
 decideHeight(choice){
  const m=this.marker
  if(!m)return false
  const x=m.car.seats[m.seat],short=m.p.heightIn<demonDrop.minHeight
  const refuse=choice?choice==='refuse':short
  if(refuse){
   if(x.p===m.p){x.p=null;x.sit=0;x.bar=0}
   this.line.departed++
   if(!short)noteConduct(this,'heightRefused',m.p.heightIn+' in','attendant')
   feed(this,short?'Guest measured '+m.p.heightIn+' in and is turned away at the marker.':'The guest measured '+m.p.heightIn+' in. The family leaves upset.')
  }else{
   if(short)noteConduct(this,'heightAdmit',m.p.heightIn+' in, minimum '+demonDrop.minHeight,'attendant')
   feed(this,'Height verified at the marker.')
  }
  this.marker=null
  return true
 }
 // ---- The simulated crew, for whichever post the player is not on.
 ai(h){
  const crew=this.crew,held=this.held
  const toSend=held.filter(c=>c.seats.some(x=>x.p&&!x.p.rode))
  const seated=toSend.length&&toSend.every(c=>c.seats.every(x=>!x.p||x.sit>=1&&x.locked))&&held.every(c=>c.seats.every(x=>x.locked))&&!this.boarding&&!this.entry
  if(this.role!=='attendant'){
   if(this.marker&&this.time-this.marker.at>2.5)this.decideHeight()
   // Walk the cars seat by seat, then the thumbs up to the operator.
   if(seated&&!this.weatherHold&&this.signal!=='clear'){
    if(crew.task!=='check'){crew.task='check';crew.until=this.time+.6}
    if(this.time>=crew.until){
     let found=null
     for(const k of [0,1,2]){const c=this.stationCars[k];if(!c)continue;const i=c.seats.findIndex(x=>!x.checked);if(i>=0){found=[k,i];break}}
     if(found){crew.slot=found[0];crew.seat=found[1];this.check(...found);crew.until=this.time+(this.stationCars[found[0]].seats[found[1]].p?3.2:1.4)}
     else if(this.checkedAll()){
      crew.seat=-1;crew.task=''
      if(held.some(c=>c.seats.some(x=>x.issue))&&this.signal!=='fist'){this.handSignal('fist');crew.until=this.time+1.4;crew.task='check'}
      else if(held.every(c=>c.seats.every(x=>x.closed)))this.handSignal('clear')
     }
    }
   }else if(crew.task==='check'&&!seated){crew.task='';crew.seat=-1}
  }
  this.aiWait=Math.max(0,(this.aiWait||0)-h)
  if(this.role!=='operator'&&!this.aiWait&&this.run){
   const act=(k,a)=>{this.command(k,a);this.aiWait=.9+Math.random()*.8}
   const back=held.filter(c=>c.seats.some(x=>x.p?.rode))
   // A returned car: release, let them off.
   if(back.length&&held.some(c=>c.seats.some(x=>x.locked)&&c.seats.some(x=>x.p?.rode)))return act('release')
   if(back.length&&!this.exit)return act('exit')
   if(!back.length&&this.exit)return act('exit')
   if(back.length)return
   // In a weather hold a loaded car does not leave: the riders come off.
   if(this.weatherHold&&toSend.length){
    if(this.entry)return act('entry')
    if(held.some(c=>c.seats.some(x=>x.locked)))return act('release')
    for(const c of toSend)for(const x of c.seats)if(x.p)x.p.rode=true
    return
   }
   const empty=held.filter(c=>!c.seats.some(x=>x.p))
   const lineReady=this.line&&this.line.ready(Math.min(this.group,SEATS))
   // An empty car left locked from the last round opens for the next group.
   if(!toSend.length&&!this.entry&&!this.closed&&!this.weatherHold&&lineReady&&held.some(c=>c.seats.some(x=>x.locked)))return act('release')
   // Open the entry while any car in position is empty and guests are waiting.
   if(!this.entry&&empty.length&&!this.closed&&!this.weatherHold&&lineReady&&!held.some(c=>c.seats.some(x=>x.locked)))return act('entry')
   if(this.entry&&(!empty.length||!lineReady)&&!this.boarding&&!this.marker)return act('entry')
   if(!this.entry&&toSend.length&&!this.boarding&&!this.marker&&held.some(c=>c.seats.some(x=>!x.locked))&&toSend.every(c=>c.seats.every(x=>!x.p||x.bar>=1)))return act('lock')
   // Hold DISPATCH ENABLE and send each loaded car in turn, front first.
   if(this.signal==='clear'&&!this.weatherHold&&toSend.length){
    this.dispatchEnable=true
    const k=[0,1,2].find(k=>this.stationCars[k]&&toSend.includes(this.stationCars[k]))
    if(k!=null&&this.canDispatch(k)){this.aiWait=1.1;return act('dispatch',k)}
    // An empty car in front of a loaded one goes round empty.
    const front=[0,1,2].find(k=>this.stationCars[k])
    if(front!=null&&front<k&&!this.stationCars[front].seats.some(x=>x.p)&&this.stationCars[front].seats.every(x=>x.locked&&x.closed)&&this.canDispatch(front))return act('dispatch',front)
   }else if(this.role==='attendant'||this.role==='staff')this.dispatchEnable=false
  }
 }
}
