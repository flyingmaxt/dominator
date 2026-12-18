import {jobs,jobOpened,repaired,wear,hourMeter,benchReady,journal} from './workshop.js'
import {layout} from './platform.js'
import {record,radio} from './console.js'

// Plant faults for the booth operator. Each one changes what the PLC reads
// (an input, a pressure, a weight) and holds part of the cycle until the cause
// is found and cleared. The alarm names the symptom. The cause stays hidden.
const two=n=>String(n).padStart(2,'0')
export const catalog={
 platformStop:{code:'002',text:()=>'E-STOP PLATFORM STATION',latch:true},
 relay:{code:'005',text:()=>'K2 SAFETY RELAY FEEDBACK',latch:true},
 wind:{code:'110',text:()=>'HIGH WIND · DISPATCH HOLD',latch:true,inhibit:['launch']},
 gate:{code:'150',text:()=>'ENTRY GATE LOCK NOT PROVEN',inhibit:['weigh','fill','launch']},
 // Mechanical restraints (S&S bumpy-rod pawl type): each seat proves its bar is past the
 // minimum closed position and that its pawl has engaged. There is no lock pressure.
 prox:{code:f=>String(201+f.seat),text:f=>'SEAT '+two(f.seat+1)+' RESTRAINT NOT CLOSED',inhibit:['weigh','fill','launch']},
 pawl:{code:f=>String(251+f.seat),text:f=>'SEAT '+two(f.seat+1)+' LOCK PAWL NOT PROVEN',inhibit:['weigh','fill','launch']},
 home:{code:'230',text:()=>'CARRIAGE NOT AT HOME',inhibit:['release','weigh','lock','load']},
 weigh:{code:'240',text:f=>'WEIGH FAULT · LOAD CELL '+(f.cell+1),latch:true,inhibit:['fill','launch']},
 comp:{code:f=>'30'+(f.unit+1),text:f=>'COMPRESSOR '+(f.unit+1)+' OVERLOAD',latch:true},
 fill:{code:'322',text:f=>(f.drop?'TURBO':'SHOT')+' TANK FILL TIMEOUT',latch:true,inhibit:['launch']},
 valve:{code:'330',text:()=>'LAUNCH VALVE POSITION FAULT',latch:true,key:true,inhibit:['weigh','fill','launch','load','run']},
 brake:{code:'410',text:()=>'TOP BRAKE PRESSURE LOW',latch:true,inhibit:['launch']}
}
// Repairs a technician makes. "empty" work needs the car unloaded and the key in MAINT.
const repairs={
 prox:{cause:'sensor',needs:'empty',tests:1,work:'Replaced the closed-position switch on seat ',done:f=>two(f.seat+1)+'.'},
 pawl:{cause:'switch',needs:'empty',tests:1,work:'Readjusted the lock pawl switch on seat ',done:f=>two(f.seat+1)+'.'},
 weigh:{cause:'cell',needs:'empty',tests:1,work:'Reseated load cell ',done:f=>(f.cell+1)+' connector and recalibrated.'},
 valve:{needs:'empty',tests:2,work:'Replaced the launch valve position switch. Valve test, maintenance reset, then two test cycles.'},
 brake:{needs:'tech',tests:1,work:'Recharged the top brake accumulator.'}
}
const advice={
 gate:'Entry gate magnet looks fine. The crew re-latches the gate when the lock light stays out.',
 home:'Residual air is holding the car off its home switch. Press Operator Down to vent it.',
 valve:'The position switch is already replaced. With the car empty and the key in MAINT, release the restraints, run the valve test on the MAINT page, turn MAINT FAULT RESET, then run two test cycles.',
 fill:'Fill valve is sticking. Vent the tank completely, then fill again.',
 wind:'Anemometer reads true. Wait for the wind to drop, then fault reset.',
 relay:'K2 feedback fault. Cycle control power with the POWER key, then reset.',
 comp:'Compressor overload is hot. Let it cool below 180°F, then reset it from the AIR page.',
 platformStop:'That is the platform E-stop. Your crew has to release it first.',
 prox:'That harness was not past minimum closed. The crew pushes it down on their check. It ratchets, no release needed.',
 pawl:'That pawl is dragging on the rod. Release and relock the restraints to reseat it.',
 weigh:'A guest was shifting on the weigh. Lower the car and weigh again.'
}
for(const [i,[id,j]] of Object.entries(jobs).entries()){
 catalog[id]={code:String(501+i),text:()=>j[1].toUpperCase(),latch:true,inhibit:['load','weigh','fill','launch','run']}
 repairs[id]={needs:'empty',tests:1,work:j[4]+' replaced.'}
 advice[id]='Reporting '+j[1].toLowerCase()+'. Requesting an empty station.'
}
export function initFaults(s){
 Object.assign(s,{faults:[],faultRate:s.faultRate??0,faultCool:75,wind:8,windBase:8,windFront:null,windHigh:0,windLow:0,
  comps:[0,1].map(i=>({on:true,run:false,ovl:false,temp:96+i*4,hours:6120+i*388})),
  cells:[0,0,0,0],weightValid:false,fillStall:null,fillStuck:false,valveFail:false,
  platformStop:false,platformRelease:0,tech:null,testRequired:0,testCycles:0,bootUntil:0,gateCheck:0})
}
export const find=(s,id,seat)=>s.faults.find(f=>f.id===id&&(seat==null||f.seat===seat))
export const short=f=>'F'+f.code+' '+f.text
export function raise(s,id,extra={}){
 const old=find(s,id,extra.seat)
 if(old){
  if(!old.active){old.active=true;old.at=s.time;old.acked=false;s.silenced=false;record(s,short(old)+' RECURRED',true);s.event('alarm')}
  return old
 }
 const f={id,...extra,active:true,acked:false,at:s.time}
 f.code=typeof catalog[id].code==='function'?catalog[id].code(f):catalog[id].code
 f.text=catalog[id].text(f)
 if(jobs[id])jobOpened(s,f)
 s.faults.unshift(f);s.silenced=false
 if(id==='prox'&&f.cause==='harness'&&s.bar===1)s.bankSeats[f.seat].bar=.86
 s.faultCool=s.time+170
 record(s,short(f),true)
 s.event('alarm')
 return f
}
function remove(s,f){s.faults=s.faults.filter(x=>x!==f);record(s,'F'+f.code+' CLEARED',true)}
// The condition behind a fault has gone. Latched faults still wait for FAULT RESET.
export function settle(s,id,seat){
 const f=find(s,id,seat)
 if(!f||!f.active)return
 f.active=false
 if(catalog[f.id].latch)record(s,'F'+f.code+' NORMAL · RESET DUE',true)
 if(!catalog[id].latch){remove(s,f)}
}
export function blocks(s,what){
 const f=s.faults.find(f=>catalog[f.id].inhibit?.includes(what))
 return f?short(f):''
}
export function faultReset(s){
 let cleared=0,held=0,key=0
 for(const f of [...s.faults]){
  f.acked=true
  if(f.active)held++
  else if(catalog[f.id].key)key++
  else{remove(s,f);cleared++}
 }
 return {cleared,held,key}
}
export function maintReset(s){
 let n=0
 for(const f of [...s.faults])if(catalog[f.id].key&&!f.active){remove(s,f);n++}
 return n
}
// Per-seat restraint inputs: bar past minimum closed, and pawl engaged once the car is locked.
export const proxOK=(s,i)=>s.bankSeats[i].bar===1&&!(i===6&&s.shop.job?.id==='intermittent'&&s.shop.job.active&&s.plc.scans%41<=11)&&!find(s,'prox',i)?.active
export const pawlOK=(s,i)=>s.bar===1&&!find(s,'pawl',i)?.active
// Maintenance has the crew hold the line until the car is empty for a bench repair.
export const techNeedsEmpty=s=>!!s.tech?.job&&(s.shop.player||repairs[s.tech.job.id]?.needs==='empty')
// The ride is down: the crew unloads rather than reseats when restraints are released.
export const rideDown=s=>techNeedsEmpty(s)||s.faults.some(f=>f.active&&['wind','valve','brake'].includes(f.id))
export const entryLocked=s=>s.magnet&&!s.plc.magnetFault&&!s.gate&&!find(s,'gate')
// UNLOAD GATE magnet energised on a closed gate.
export const exitLocked=s=>s.exitMagnet!==false&&s.exit===0
export const homeMade=s=>s.height<.006&&!s.plc.homeFault
const calm=s=>!s.faults.some(f=>f.active)
function chance(s,p){
 return s.faultRate>0&&s.time>s.faultCool&&calm(s)&&Math.random()<p*s.faultRate
}
// Moments in the cycle where hardware is exercised and can misbehave.
export function faultEvent(s,name){
 wear(s,name)
 // New wear incidents only arise between occupied loads, with faults enabled.
 if(name==='docked'&&s.parkDay&&s.role==='operator'&&!s.shop.job&&chance(s,.028+Math.min(.07,s.shop.wear.reduce((a,b)=>a+b,0)*.0007))){
  const ids=Object.keys(jobs)
  const weights=Object.values(jobs).map(([zone])=>1+Math.min(5,s.shop.wear[['Booth','Carriage','Platform','Air plant'].indexOf(zone)]/12))
  let ticket=Math.random()*weights.reduce((a,b)=>a+b)
  const id=ids[weights.findIndex(w=>(ticket-=w)<=0)]||ids[0]
  raise(s,id);return true
 }
 if(s.run&&s.scenario&&s.scenario.trigger===name){
  const {id,info}=s.scenario;s.scenario=null;raise(s,id,info)
  if(id==='weigh')s.weightValid=false
  return true
 }
 if(s.role==='attendant'&&name==='locked'&&chance(s,.11))raise(s,'prox',{cause:'harness',seat:Math.floor(Math.random()*12)})
 if(s.role!=='operator'&&name!=='latched')return true
 if(name==='locked'){
  const old=find(s,'prox')
  if(old){if(old.clearOnLock)settle(s,'prox',old.seat);return true}
  if(find(s,'pawl'))return true
  const seat=Math.floor(Math.random()*12)
  if(chance(s,.08))raise(s,'prox',{seat,cause:Math.random()<.6?'harness':'sensor'})
  else if(chance(s,.045))raise(s,'pawl',{seat,cause:Math.random()<.65?'sticky':'switch'})
 }
 if(name==='released'){
  // Relocking reseats a harness that was not fully home. A failed switch can still flicker back.
  const f=find(s,'prox')
  if(f&&(f.cause==='harness'||Math.random()<.2)){f.cause='harness';f.clearOnLock=true}
  // Releasing lifts every pawl clear of its rod, which frees one that was dragging.
  const p=find(s,'pawl')
  if(p&&p.cause==='sticky')settle(s,'pawl',p.seat)
 }
 if(name==='latched'&&chance(s,.06))raise(s,'gate')
 if(name==='weighed'){
  const old=find(s,'weigh')
  if(old){if(old.cause==='cell'){s.weightValid=false;old.active=true}else{old.active=false;s.weightValid=true}}
  // A guest shifting on the weigh, or a failing cell. An empty car can only be a cell.
  else if(chance(s,.07)){s.weightValid=false;raise(s,'weigh',{cell:Math.floor(Math.random()*4),cause:s.count>0&&Math.random()<.7?'rider':'cell'})}
 }
 if(name==='charging'&&chance(s,.06))s.fillStall={at:.42+Math.random()*.36,time:0}
 if(name==='launch'){
  if(s.drop&&chance(s,.045)){raise(s,'brake');return false}
  if(!s.drop&&chance(s,.03))s.valveFail=true
 }
 if(name==='docked'&&chance(s,.07)){s.height=.028;raise(s,'home',{cause:'residual'})}
 if(name==='boarding'&&chance(s,.016)){
  s.platformStop=true;s.platformRelease=s.time+7+Math.random()*7
  s.trip();raise(s,'platformStop')
 }
 return true
}
// Approximate reactions on four supporting corners from each occupied seat.
export function weighCells(s,kg){
 const riders=s.riderKg.slice(0,s.count)
 const tare=kg-riders.reduce((sum,v)=>sum+v,0)
 s.cells=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,z])=>{
  let load=tare/4
  riders.forEach((mass,i)=>{
   const seat=layout[s.places?.[i]??i]
   load+=mass*(1+x*seat.x/2.5)*(1+z*seat.z/2.5)/4
  })
  return load+(Math.random()-.5)*1.4
 })
 if(s.plc.drift)s.cells[2]+=108
 const f=find(s,'weigh')
 if(f?.active)s.cells[f.cell]*=f.cause==='cell'?.31:.58+Math.random()*.2
}
function tech(s){
 const t=s.tech
 if(!t)return
 if(t.stage==='working'&&s.shop.job===t.job&&!benchReady(s)){
  t.stage='waiting';t.until=s.time;s.shop.phase='reported';s.shop.note='Repair paused. Restore the service conditions.'
  radio(s,'Maint',s.shop.note);return
 }
 if(s.time<t.until)return
 if(t.stage==='enroute'){
  // A repaired part waiting on its test is not a new job: the tech gives advice instead.
  const f=s.shop.player&&s.shop.job||s.faults.find(f=>repairs[f.id]&&!f.repaired&&(!repairs[f.id].cause||repairs[f.id].cause===f.cause))
  const other=s.faults.find(f=>advice[f.id])
  if(!f){
   radio(s,'Maint',other?advice[other.id]:'Walked the ride. Nothing wrong that I can find. Heading back.')
   s.tech=null;return
  }
  t.job=f;t.stage='waiting'
  radio(s,'Maint',repairs[f.id].needs==='empty'?'I need the car empty and the key in MAINT. Told the crew to hold the line.':'On the platform now. Working on it.')
 }
 if(t.stage==='waiting'){
  if(s.shop.player||jobs[t.job.id]&&!benchReady(s))return
  const r=repairs[t.job.id]
  if(r.needs==='empty'&&!(s.key==='maint'&&s.count===0&&s.phase==='idle'&&s.height<.006)){
   if(s.key==='maint'&&s.count===0&&!t.toldDown){t.toldDown=true;radio(s,'Maint','Car is empty, but I need it sitting on the station. Bring it down with Operator Down or MAINT DOWN.')}
   t.until=s.time+.5;return
  }
  t.stage='working';t.until=s.time+(s.parkDay?({valve:175,brake:98,weigh:90,prox:74,pawl:85}[t.job.id]||55):22)+Math.random()*18
  if(r.needs==='empty')radio(s,'Maint','Car is clear. Starting now. Keep the ride in MAINT.')
  return
 }
 if(t.stage==='working'){
  const r=repairs[t.job.id],f=t.job
  if(r.needs==='empty'&&s.key!=='maint'){t.stage='waiting';radio(s,'Maint','Mode changed. Stopping work. Put it back in MAINT.');return}
  f.active=false;f.cause='fixed'
  if(f.id==='prox'||f.id==='pawl'){remove(s,f)}
  if(f.id==='weigh')f.repaired=true
  if(f.id==='valve'){f.repaired=true;f.active=true}
  if(s.shop.job===f)repaired(s,f)
  else journal(s,r.work+(r.done?r.done(f):''))
  s.testRequired+=r.tests
  radio(s,'Maint',r.work+(r.done?r.done(f):'')+(r.tests&&f.id!=='valve'?' Run '+(r.tests>1?r.tests+' test cycles':'a test cycle')+' before reopening.':''))
  s.tech=null
 }
}
export function callTech(s){
 if(s.tech){radio(s,'Maint',s.tech.stage==='enroute'?'Already on the way.':s.tech.stage==='waiting'?'Still waiting on you. Car empty, key in MAINT.':'Working on it.');return}
 s.tech={stage:'enroute',started:s.time,until:s.time+17+Math.random()*14}
 radio(s,'Maint','Copy. Heading to Dominator now.')
}
// Continuous plant behaviour: compressors, wind, gate re-latch and pending releases.
export function faultTick(s,dt){
 hourMeter(s,dt)
 const air=s.air
 for(const [i,c] of s.comps.entries()){
  const running=c.run
  c.run=s.power&&c.on&&!c.ovl&&!c.failed&&air<(c.run?.999:.962+i*.012)
  if(c.run&&!running){s.pneumatics.starts[i]++;s.event('motor');record(s,'COMP '+(i+1)+' START')}
  if(!c.run&&running)record(s,'COMP '+(i+1)+' STOP')
  c.temp+=((c.ovl?95+(s.pneumatics.ambient-22):c.run?212+(s.pneumatics.ambient-22)*1.8:96+(s.pneumatics.ambient-22))-c.temp)*dt*(c.ovl?.032:.02)
  if(c.run){c.hours+=dt/3600;if(s.role==='operator'&&chance(s,.0011*dt)){c.ovl=true;c.run=false;c.temp=252;raise(s,'comp',{unit:i,seat:i})}}
 }
 // Gusts ride on a slowly wandering base. A front occasionally pushes past the limit.
 s.windBase+=(Math.random()-.5)*dt*1.4+(9-s.windBase)*dt*.01
 if(s.role==='operator'&&!s.parkDay&&!s.windFront&&chance(s,.00035*dt))s.windFront={start:s.time,length:70+Math.random()*80,peak:32+Math.random()*8}
 let front=0
 if(s.windFront){
  const u=(s.time-s.windFront.start)/s.windFront.length
  front=u>=1?0:Math.sin(Math.PI*Math.min(1,u))**.7*(s.windFront.peak-s.windBase)
  if(u>=1)s.windFront=null
 }
 const gust=Math.sin(s.time*.37)*1.6+Math.sin(s.time*1.13+1)*1.1+Math.sin(s.time*2.9)*.6
 s.wind=Math.max(0,s.sharedWind!=null?s.sharedWind+front:s.windBase+front+gust)
 s.windHigh=s.wind>30?s.windHigh+dt:0
 s.windLow=s.wind<25?s.windLow+dt:0
 if(s.windHigh>3&&s.faultRate&&!find(s,'wind')?.active)raise(s,'wind')
 if(s.windLow>20)settle(s,'wind')
 if(s.platformStop&&s.time>s.platformRelease){
  s.platformStop=false;settle(s,'platformStop');record(s,'PLATFORM E-STOP RELEASED')
 }
 // The attendant sees the gate lock light stay out and re-closes and re-latches the gate.
 // With guests aboard they do it from their panel (the relatch task in shift.js).
 if(s.runningDesk&&find(s,'gate')&&!s.gateCheck&&!s.count)s.gateCheck=s.time+5+Math.random()*5
 if(s.gateCheck){
  const left=s.gateCheck-s.time
  if(left<1.8&&left>0){
   s.magnet=false;s.gate=.21*Math.sin(Math.PI*left/1.8)**2
  }
  if(left<=0){s.gate=0;s.magnet=true;s.gateCheck=0;settle(s,'gate');s.event('latch')}
 }
 if(s.role==='operator'&&s.power&&s.run&&s.phase==='idle'&&s.height<.006&&!s.stop&&chance(s,.00012*dt)){s.trip();raise(s,'relay')}
 tech(s)
}
