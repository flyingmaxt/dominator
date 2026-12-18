// Demon Drop: an Intamin first-generation Freefall, as a DOM-free simulation.
//
// What the sources describe (see REALISM.md): four riders per car in
// over-the-shoulder harnesses, boarding at ground level; the car moves
// backwards to the rear base of the tower and is lifted to the top; it slides
// forward over the drop track, hangs there a moment and is released; about
// 60 ft of free fall, a pull-out curve that leaves the riders on their backs,
// fin brakes, then a section that rights the car, dips it under the track and
// rolls it backwards to the station. Sensors make each car clear a section
// before the next may enter it.
//
// Everything else is a game assumption: the exact geometry, speeds, how many
// sections there are, the operator console and the station procedure, which
// follows the same independent-crew rules as the Dominator.
import {record,radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {demonDrop} from './ride.js'

export const g=9.81
export const SEATS=4
// Side view in metres: x forward from the tower (riders face +x), y up.
export const geo={
 liftX:-1.2,dropX:1.2,top:36.6,fall:18.3,R:14.9,
 lowY:.35,stationX:7,runY:3.4,brakeFrom:19,stopAt:47,runEnd:52,pitch:5.4
}
geo.curve=Math.PI*geo.R/2
geo.runStart=geo.dropX+geo.R
// Where the next car waits in the return line, and the drop path length.
geo.queueAt=i=>geo.stationX+geo.pitch*(i+1)
geo.dropLength=geo.fall+geo.curve+(geo.runEnd-geo.runStart)

// Sections a car moves through. A section holds one car; the return line holds the rest.
export const sections=['station','transfer','lift','top','drop','right','return']
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

// Where a car is and how it is turned. tilt 0 is upright, PI/2 lying on the
// back (riders facing the sky). Pure function of the car's section and distance.
export function carPose(c){
 const {liftX,dropX,top,fall,R,lowY,stationX,runY,runStart,runEnd}=geo
 switch(c.sec){
  case 'station':return {x:stationX,y:lowY,tilt:0}
  case 'transfer':return {x:stationX-c.d,y:lowY,tilt:0}
  case 'lift':return {x:liftX,y:lowY+c.d,tilt:0}
  case 'top':return {x:liftX+c.d,y:top,tilt:0}
  case 'drop':{
   const d=c.d
   if(d<=fall)return {x:dropX,y:top-d,tilt:0}
   if(d<=fall+geo.curve){const a=(d-fall)/R;return {x:dropX+R-R*Math.cos(a),y:top-fall-R*Math.sin(a),tilt:a}}
   return {x:runStart+d-fall-geo.curve,y:runY,tilt:Math.PI/2}
  }
  case 'right':{
   const u=smooth(c.d)
   return {x:runEnd+.6*Math.sin(Math.PI*c.d),y:runY+(lowY-runY)*u,tilt:Math.PI/2*(1-u)}
  }
  case 'return':return {x:runEnd-c.d,y:lowY,tilt:0}
 }
 return {x:0,y:0,tilt:0}
}

const items=['phone','sunglasses','hat','keys','water bottle']
const seat=()=>({p:null,bar:0,locked:false,closed:false,checked:false,issue:null,sit:0,leave:0})
export class DemonDrop{
 constructor({role='operator',cars=6,faultRate=0}={}){
  this.role=role;this.faultRate=faultRate
  this.time=0;this.history=[];this.radio=[];this.feed=[];this.events=[];this.conduct=[]
  this.closed=false;this.tech=null;this.power=true;this.estop=false
  this.cycles=0;this.riders=0;this.denied=0;this.repeats=0;this.lostItems=0
  this.riderStats={items:0,removed:0};this.stats={served:0,wait:0,busyIntervals:[]}
  this.entry=false;this.exit=false;this.enable=false;this.signal=null;this.signalAt=-9
  this.binItems=[];this.faults=[];this.wind=9;this.windHold=false
  this.group=SEATS;this.lastDispatch=null;this.dispatchLine=0
  this.crew={x:geo.stationX+1.9,seat:-1,task:'',until:0}
  this.cars=[]
  for(let i=0;i<cars;i++)this.cars.push({id:i,sec:i?'return':'station',d:i?geo.runEnd-geo.queueAt(i-1):0,v:0,seats:Array.from({length:SEATS},seat),hold:0,stuck:false})
  this.line=null
  this.onEvent=null
 }
 get run(){return this.power&&!this.estop}
 event(name){this.events.push(name);if(this.events.length>40)this.events.shift();this.onEvent?.(name)}
 get station(){return this.cars.find(c=>c.sec==='station')||null}
 occupied(sec){return this.cars.some(c=>c.sec===sec)}
 // ---- What the sensors report. The console shows only these.
 get sensed(){
  const st=this.station
  return {
   station:!!st&&!st.moving,transfer:this.occupied('transfer'),lift:this.occupied('lift'),top:this.occupied('top'),
   drop:this.occupied('drop'),right:this.occupied('right'),returnCount:this.cars.filter(c=>c.sec==='return').length,
   locked:st?st.seats.map(x=>x.locked):[false,false,false,false],
   closed:st?st.seats.map(x=>x.closed&&x.locked):[false,false,false,false],
   entry:this.entry,exit:this.exit,enable:this.enable,wind:this.wind,windHold:this.windHold,
   estop:this.estop,power:this.power,fault:this.faults.find(f=>f.active)?.id||null
  }
 }
 // Every permissive for a dispatch, by sensed signal.
 permissives(){
  const s=this.sensed,st=this.station
  return {
   power:this.run,car:s.station&&!!st&&st.sec==='station'&&!st.leaving,
   restraints:s.locked.every(Boolean)&&s.closed.every(Boolean),
   gates:!s.entry&&!s.exit,enable:s.enable,
   ahead:!s.transfer,wind:!s.windHold,fault:!s.fault
  }
 }
 canDispatch(){return Object.values(this.permissives()).every(Boolean)}

 // ---- Operator commands. Each returns true when accepted.
 command(k){
  const st=this.station,ok=v=>{if(!v&&this.role==='operator')this.denied++;return v}
  if(k==='estop'){this.estop=true;record(this,'E-STOP',true);this.event('estop');return true}
  if(k==='reset'){
   if(this.estop&&!this.cars.some(c=>c.v>.05)){this.estop=false;record(this,'E-STOP RESET');return true}
   const f=this.faults.find(f=>f.active&&f.resettable)
   if(f){f.active=false;record(this,'FAULT RESET '+f.id.toUpperCase());return true}
   return ok(false)
  }
  if(k==='entry'||k==='exit'){
   if(!this.run)return ok(false)
   this[k]=!this[k];record(this,(k==='entry'?'ENTRY':'EXIT')+(this[k]?' UNLOCKED':' LOCKED'));this.event('gate');return true
  }
  if(k==='lock'){
   if(!this.run||!st)return ok(false)
   for(const x of st.seats)if(!x.locked){
    // The ratchet holds the harness wherever it is now.
    x.locked=true;x.closed=x.bar>.97
    if(x.p&&x.sit<1&&this.role==='operator'&&!this._early){this._early=true;noteConduct(this,'restraintEarly','seat '+(st.seats.indexOf(x)+1),'operator')}
   }
   if(this.faultRate&&Math.random()<.03*this.faultRate){const i=Math.floor(Math.random()*SEATS);st.seats[i].closed=false;this.raise('prox',{seat:i})}
   record(this,'RESTRAINTS LOCK');this.event('lock');return true
  }
  if(k==='release'){
   if(!this.run||!st||st.leaving)return ok(false)
   for(const x of st.seats){x.locked=false;x.closed=false;x.checked=false}
   this._early=false
   record(this,'RESTRAINTS RELEASE');this.event('release');return true
  }
  if(k==='dispatch'){
   if(!this.canDispatch())return ok(false)
   if(this.weatherHold&&this.role==='operator')noteConduct(this,'weatherDispatch','','operator')
   if(this.signal==='stop'&&this.role==='operator')noteConduct(this,'stopIgnored','','operator')
   this.dispatch(st);return true
  }
  return ok(false)
 }
 dispatch(st){
  st.leaving=true;st.sec='transfer';st.d=0;st.v=0
  const riders=st.seats.filter(x=>x.p).length
  this.cycles++;this.riders+=riders
  // Pace is judged on dispatches with a full line waiting.
  if(this.lastDispatch!=null&&this.dispatchLine>=8)this.stats.busyIntervals.push(this.time-this.lastDispatch)
  this.lastDispatch=this.time;this.dispatchLine=(this.line?.people.length||0)+(this.line?.fast.length||0)
  for(const x of st.seats)if(x.p){
   x.p.rode=true
   if(x.p.item&&!x.p.stored){this.riderStats.items++;if(this.role==='attendant')noteConduct(this,'missedLoose',x.p.item,'attendant');x.p.lost=true;this.lostItems++}
  }
  this.enable=false;this.signal=null;this._early=false;this._premature=false
  record(this,'DISPATCH');this.event('dispatch')
 }

 // ---- The attendant: seat checks and hand signals.
 // check(i): push down and pull up on the harness, look for loose items.
 check(i){
  const st=this.station,x=st?.seats[i]
  if(!x||st.leaving)return null
  // An empty seat rides with its harness down and locked.
  if(!x.p){x.bar=1;x.closed=x.locked;x.checked=x.locked;return x.locked?'Empty seat, harness down and locked':'Empty seat, harness pulled down'}
  if(x.sit<1)return null
  if(!x.locked)return 'Harness is not locked yet'
  let found=''
  if(x.bar<.97){x.bar=1;x.closed=true;found='Harness pushed down to the last click'}
  if(x.p.item&&!x.p.stored){x.p.stored=true;this.binItems.push(x.p.item);found=(found?found+'; ':'')+x.p.item+' to the bin'}
  x.checked=true
  if(found)x.issue=found
  return found||'Harness snug, no loose items'
 }
 checkedAll(){const st=this.station;return !!st&&st.seats.every(x=>x.checked)}
 handSignal(kind){
  // Thumbs up before every occupied seat is checked is a write-up.
  if(kind==='clear'&&!this.checkedAll()&&this.role==='attendant'&&!this._premature){this._premature=true;noteConduct(this,'prematureClear','','attendant')}
  if(kind==='fist'&&!this.station?.seats.some(x=>x.issue))return false
  this.signal=kind;this.signalAt=this.time;this.event('signal')
  if(kind==='stop'){this.enable=false}
  return true
 }
 setEnable(on){
  this.enable=!!on&&this.run
 }

 // ---- Faults: a small catalogue of what the sources and the ride type suggest.
 raise(id,extra={}){
  if(this.faults.some(f=>f.id===id&&f.active))return
  const f={id,active:true,at:this.time,resettable:false,...extra}
  this.faults.push(f)
  const text={short:'Car stopped short of the drive wheels at the end of the brake run.',
   prox:'Harness switch on seat '+((extra.seat??0)+1)+' reads open with the harness down.',
   wind:'Wind over the limit. The lift holds.'}[id]
  record(this,'FAULT '+id.toUpperCase(),true);this.event('alarm')
  if(id!=='wind'){
   radio(this,'Maint','Maintenance on the way: '+text)
   this.tech={id,until:this.time+(id==='short'?240:150)+Math.random()*120}
  }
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
  this.windHold=this.wind>34||this.faults.some(f=>f.id==='wind'&&f.active)
  if(this.tech&&this.time>=this.tech.until){
   const f=this.faults.find(f=>f.id===this.tech.id&&f.active)
   if(f){f.active=false
    if(f.id==='short'){const c=this.cars.find(c=>c.stuck);if(c){c.stuck=false}}
    if(f.id==='prox'){const st=this.station;if(st)st.seats[f.seat].closed=st.seats[f.seat].locked&&st.seats[f.seat].bar>.97}
    radio(this,'Maint',f.id==='short'?'Car is on the drive wheels. You are clear.':'Switch adjusted. Seat reads closed.');record(this,'FAULT CLEARED '+f.id.toUpperCase())}
   this.tech=null
  }
  this.moveCars(h)
  this.stationStep(h)
  this.ai(h)
  this.line?.update(h,null,this.group)
 }
 moveCars(h){
  const free=sec=>!this.cars.some(c=>c.sec===sec)
  const order=['right','drop','top','lift','transfer','return']
  for(const sec of order)for(const c of this.cars.filter(c=>c.sec===sec)){
   if(!this.run){c.v=Math.max(0,c.v-3*h);if(sec!=='drop')continue}
   if(sec==='transfer'){
    const L=geo.stationX-geo.liftX
    c.v=Math.min(.9,c.v+.6*h,Math.sqrt(2*.6*Math.max(0,L-c.d))+.02)
    c.d=Math.min(L,c.d+c.v*h)
    if(c.d>=L&&free('lift')&&!this.windHold){c.sec='lift';c.d=0;c.v=0;c.leaving=false}
   }else if(sec==='lift'){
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
     if(c.hold>=c.holdFor&&free('drop')&&this.run){c.sec='drop';c.d=0;c.v=0;c.holdFor=null;this.event('release')}
    }
   }else if(sec==='drop'){
    const {fall,R}=geo,curveEnd=fall+geo.curve
    const runX=geo.runStart+c.d-curveEnd
    let a
    if(c.d<fall)a=g-.002*c.v*c.v
    else if(c.d<curveEnd)a=g*Math.cos((c.d-fall)/R)-.002*c.v*c.v
    else if(c.stuck)a=-3*Math.sign(c.v)
    else if(runX>=geo.brakeFrom&&runX<geo.stopAt){
     // Fin brakes sized to stop the car at the drive wheels.
     const left=Math.max(.5,geo.stopAt-runX)
     a=-Math.min(14,c.v*c.v/(2*left))-.4
    }else a=0
    c.v=Math.max(0,c.v+a*h)
    if(runX>=geo.stopAt-.2&&!c.stuck){
     // Drive wheels carry it to the end of the runout.
     c.v=Math.max(c.v,.8)
     if(runX<geo.stopAt+.6&&!c.rolled){c.rolled=true;if(this.faultRate&&Math.random()<.02*this.faultRate){c.stuck=true;c.v=0;this.raise('short')}}
    }
    if(c.stuck)c.v=0
    c.d+=c.v*h
    c.peak=Math.max(c.peak||0,c.v)
    const L=geo.dropLength
    if(c.d>=L){c.d=L;c.v=0;if(free('right')){c.sec='right';c.d=0;c.rolled=false}}
   }else if(sec==='right'){
    c.d=Math.min(1,c.d+h/8)
    if(c.d>=1){c.sec='return';c.d=0;c.v=0}
   }else if(sec==='return'){
    // Cars wait in line behind the station, nose to tail.
    const ahead=this.cars.filter(o=>o!==c&&o.sec==='return'&&o.d>c.d).sort((a,b)=>a.d-b.d)[0]
    const st=this.station
    const end=geo.runEnd-geo.stationX
    const limit=ahead?ahead.d-geo.pitch:st?end-geo.pitch:end
    c.v=Math.min(1.2,c.v+.6*h,Math.sqrt(2*.6*Math.max(0,limit-c.d))+.02)
    c.d=Math.min(limit,c.d+c.v*h)
    if(!st&&c.d>=end-.01){c.sec='station';c.d=0;c.v=0;this.arrive(c)}
   }
  }
 }
 arrive(c){
  record(this,'CAR '+(c.id+1)+' IN STATION')
  this.event('arrive')
 }
 // ---- Station: guests out, guests in. The crew's checks are the attendant's
 // (player or AI); the console is the operator's (player or AI).
 stationStep(h){
  const st=this.station
  if(!st)return
  const people=st.seats.filter(x=>x.p)
  // Unload: once released, riders lift the harness and leave through an open exit.
  for(const x of st.seats){
   if(!x.p)continue
   if(x.p.rode&&!x.locked){
    x.bar=Math.max(0,x.bar-h/1.2)
    if(x.bar<.05&&this.exit){x.leave+=h/6;if(x.leave>=1){x.p=null;x.leave=0;x.sit=0;x.issue=null;x.checked=false}}
   }else if(!x.p.rode){
    // Boarding: walk in, sit, pull the harness down.
    if(this.marker?.p===x.p)continue
    // Walk from the entry gate to the seat, climb in and settle.
    x.sit=Math.min(1,x.sit+h/(x.sitTime||6))
    if(x.sit>=1&&!x.locked)x.bar=Math.min(1,x.bar+h/(1.4+x.p.fear))
    else if(x.sit>=1&&x.locked&&x.bar<1&&x.bar>.97)x.bar=1
   }
  }
  // Boarding a new group through the entry.
  if(this.entry&&!people.length&&this.run&&!st.loaded&&this.line&&!this.closed){
   const n=Math.min(this.group,SEATS)
   if(this.line.ready(n)){
    const guests=this.line.take(n)
    guests.forEach((p,i)=>{
     const x=st.seats[i];x.p=p;x.sit=0;x.bar=0;x.sitTime=(3.6+.75*i)/1.1+3+3*p.fear;x.checked=false;x.issue=null;p.boardedAt=this.time;this.stats.served++;this.stats.wait+=Math.max(0,this.line.clock-p.joined)
     p.rode=false;p.stored=false
     // Loose articles the attendant should catch.
     if(Math.random()<.22*(this.issueRate??1))p.item=items[Math.floor(Math.random()*items.length)]
     // Now and then a guest close to the minimum is stopped at the marker.
     if(!this.marker&&Math.random()<.06*(this.issueRate??1)){p.heightIn=demonDrop.minHeight-2+Math.floor(Math.random()*4);this.marker={p,seat:i,at:this.time};feed(this,'Guest at the '+demonDrop.minHeight+' in marker.',{who:'Guest',heard:true})}
    })
    st.loaded=true;this.boarding=true
   }
  }
  if(st.loaded&&st.seats.every(x=>!x.p||x.sit>=1))this.boarding=false
  if(!st.seats.some(x=>x.p)){st.loaded=false;this.boarding=false}
 }
 // The height marker at the entrance. A guest near or under the minimum waits
 // there until the attendant decides; the simulated attendant measures correctly.
 decideHeight(choice){
  const m=this.marker
  if(!m)return false
  const st=this.station,x=st?.seats[m.seat],short=m.p.heightIn<demonDrop.minHeight
  const refuse=choice?choice==='refuse':short
  if(refuse){
   if(x&&x.p===m.p){x.p=null;x.sit=0;x.bar=0}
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
  const st=this.station
  this.aiWait=Math.max(0,(this.aiWait||0)-h)
  const crew=this.crew
  if(this.role!=='attendant'){
   if(this.marker&&this.time-this.marker.at>2.5)this.decideHeight()
   // Walk the car seat by seat, then thumbs up and hold ENABLE.
   if(st&&!st.leaving&&st.seats.some(x=>x.p)&&st.seats.every(x=>!x.p||x.sit>=1&&x.locked)&&!this.weatherHold){
    if(crew.task!=='check'){crew.task='check';crew.seat=-1;crew.until=this.time+.6}
    if(this.time>=crew.until){
     const next=st.seats.findIndex(x=>!x.checked)
     if(next>=0){crew.seat=next;this.check(next);crew.until=this.time+(st.seats[next].p?3.4:1.6)}
     else if(this.checkedAll()&&!this.enable){
      crew.seat=-1
      if(st.seats.some(x=>x.issue)&&this.signal!=='fist'&&this.signal!=='clear'){this.handSignal('fist');crew.until=this.time+1.4}
      else if(st.seats.every(x=>!x.p||x.closed)){this.handSignal('clear');this.setEnable(true)}
     }
    }
   }else if(crew.task==='check'&&(!st||st.leaving)){crew.task='';crew.seat=-1}
  }
  if(this.role!=='operator'&&!this.aiWait&&this.run){
   const act=k=>{this.command(k);this.aiWait=.9+Math.random()*.8}
   if(!st)return
   const riders=st.seats.filter(x=>x.p)
   const back=riders.length&&riders.every(x=>x.p.rode)
   if(back&&st.seats.some(x=>x.locked))return act('release')
   if(back&&!this.exit)return act('exit')
   if(!riders.length&&this.exit)return act('exit')
   const hold=this.weatherHold||this.closed&&!this.closing
   // A loaded car does not leave in a weather hold: the riders come off.
   if(this.weatherHold&&riders.length&&!back){
    if(this.entry)return act('entry')
    if(st.seats.some(x=>x.locked))return act('release')
    for(const x of riders)x.p.rode=true
    return
   }
   if(!riders.length&&!this.entry&&!hold&&!this.closed)return act('entry')
   if(st.loaded&&!this.boarding&&!back){
    if(this.entry)return act('entry')
    if(!this.marker&&riders.every(x=>x.bar>=1)&&st.seats.some(x=>!x.locked))return act('lock')
    if(this.canDispatch()&&!this.weatherHold){this.aiWait=.7;return act('dispatch')}
   }
  }
 }
}
