// Maintenance on Jersey Devil Coaster: every issue of the catalogue found and
// repaired by a robot that only does what a player can: walk, open, hold,
// turn, pick, fetch, lock out. node jerseydevil-maintenance-tests.mjs [part]
import assert from 'node:assert/strict'
import {newShift} from './rides/jerseydevil/shift.js'
import * as D from './rides/jerseydevil/defects.js'
import {faultKinds} from './rides/jerseydevil/faults.js'
import {savePlant,savedPlant} from './rides/jerseydevil/service.js'
const dt=.05,only=process.argv[2]
const test=(name,run)=>{if(only&&!name.startsWith(only))return;const t=Date.now(),said=run();console.log(name+': '+(said??'ok')+' ('+((Date.now()-t)/1e3).toFixed(1)+' s)')}

// ---- The robot.
function step(s,n=1){for(let i=0;i<n;i++){s.tick(dt);s.events.length=0}}
// One repair, from wherever they stand.
function fixOne(s,d){
 const p=D.pointById[d.p],item=p.items.find(i=>i.id===d.item);let guard=0
 while(!d.done&&guard++<4000){
  const q=d.kind.steps[d.step]
  if(q.k==='part'&&s.carry!==q.part){const w=s.mechGo('stores');if(w)throw Error(w);step(s,6);if(s.near?.type!=='stores')throw Error('no stores '+JSON.stringify(s.near));if(!s.storesList.some(x=>x.id===q.part))throw Error('part not offered '+q.part);s.takePart(q.part);step(s);continue}
  if(s.locksOut(d)&&!s.isolated)goOut(s)
  const w=s.mechGo(p.zone,p,item);if(w)throw Error(d.id+': '+w);const was=d.step;step(s,6);if(d.step!==was||d.done)continue
  if(s.fixing!==d){const m=s.around.find(x=>x.type==='fix'&&x.id===d.n);if(!m)throw Error('not in reach: '+d.id+' '+d.item+' '+JSON.stringify(s.near));s.pickNear(m);step(s)}
  if(d.step!==was||d.done)continue
  const why=s.stepWhy(d);if(why)throw Error(d.id+' step '+d.step+': '+why)
  if(q.k==='cab'){
   if(s.cabOk(q)){step(s,2);continue}
   if(q.on){s.shutCabinet(q.cab);if(s.cabOk(q)){step(s,2);continue}if(s.isolated)lockOut(s,false);if(!s.supply[q.cab]&&!s.throwSwitch(q.cab,true))throw Error('cannot switch on '+q.cab+' '+s.notice?.text)}
   else{s.throwSwitch(q.cab,false);if(q.open){const y=s.cabinetDoor(q.cab,true);if(y)throw Error(y)}}
   step(s,2);continue
  }
  const at=d.step
  if(q.k==='pick'){for(let i=0;i<q.opts.length&&d.step===at;i++){s.pickOne(i);step(s,20)}if(q.bad!=null&&d.step===at){const b=d.st.reads.findIndex(r=>r===q.bad);s.pickOne(b);step(s)}continue}
  if(q.k==='tune'){let k=0;while(k++<4000&&(d.st.v<q.goal[0]||d.st.v>q.goal[1])){const dir=d.st.v<q.goal[0]?1:-1;s.turnIt(dir);step(s);if((d.st.v-q.goal[0])*dir>-(q.range[1]-q.range[0])*.03)s.turnIt(0)}s.turnIt(0);s.work(true);step(s);s.work(false);continue}
  if(q.k==='torque'){s.work(true);let k=0;while(k++<400&&d.step===at&&(d.st.v??0)<q.goal[0])step(s);s.work(false);step(s);continue}
  s.work(true);let k=0;while(k++<900&&d.step===at&&!d.done)step(s);s.work(false)
  if(k>=900)throw Error('stuck in '+d.id+' step '+at)
 }
 if(!d.done)throw Error('never done: '+d.id+' step '+d.step)
 return true
}
// One line of the sheet, everything on it measured; bad: how many were marked.
function checkPoint(s,p){
 let guard=0,bad=0
 while(!s.pointDone(p)&&guard++<200){
  const item=p.items.find(i=>!s.sheet[p.id].reads[i.id]),w=s.mechGo(p.zone,p,item);if(w)throw Error(p.id+' '+w);step(s,6)
  if(s.near?.type!=='check'||s.near.id!==p.id){const m=s.around.find(x=>x.type==='check'&&x.id===p.id);if(!m)throw Error('not in reach: '+p.id+' '+item.id+' at '+JSON.stringify([s.mech.x,s.mech.y,s.mech.z])+' '+JSON.stringify(s.around));s.pickNear(m)}
  {const c=D.doorOf(p,item);if(c&&!s.cabDoors[c]){if(c!=='plc'&&s.supply[c])s.throwSwitch(c,false);const y=s.cabinetDoor(c,true);if(y)throw Error(p.id+' '+y)}}
  if(!s.work(true))throw Error(p.id+' cannot measure '+item.id+': '+s.notice?.text)
  let k=0;while(k++<400&&s.gripping)step(s);s.work(false)
 }
 if(!s.pointDone(p))throw Error('never done '+p.id)
 return bad
}
function markAll(s,p){
 for(const d of s.defects.filter(d=>!d.done&&!d.found&&d.p===p.id)){const m=s.around.find(x=>x.type==='check'&&x.id===p.id);s.pickNear(m);step(s);if(!s.markBad(d.item))throw Error('could not mark '+d.id)}
}
function lockOut(s,on=true,at='room'){for(let k;(k=s.lockNext(at,s.me,on));){const w=s.lockDo(at,k,s.me);if(w)throw Error(w)}step(s)}

// Through the key and the lock, as the hint says.
function goOut(s){
 if(s.isolated)return
 for(let i=0;i<4000&&!s.keyMine;i++){if(s.mechGo('booth'))throw Error('booth');step(s,4);const q=s.keyOffer;if(q&&q.do!=='wait')s.doKey();step(s,10)}
 if(!s.keyMine)throw Error('never got the key')
 lockOut(s);if(!s.isolated)throw Error('not isolated')
}
function comeBack(s){lockOut(s,false);if(s.lockBusy('room',s.me))throw Error('lock still busy');if(s.opened)for(const c of ['main','plc','lift','tires','air'])if(!s.supply[c]){s.shutCabinet(c);if(!s.throwSwitch(c,true)&&!s.supply[c])throw Error('cabinet '+c+' stays off: '+s.notice?.text)}s.mechGo('booth');step(s,4);if(s.keyMine&&!s.doKey())throw Error('cannot give the key: '+s.notice?.text)}

// ---- The catalogue holds together.
test('catalogue',()=>{
 const s=newShift({role:'maintenance',hour:8.5,seed:5,trains:4,crowd:0}),types=new Set(D.points.flatMap(p=>p.items.map(i=>i.type)))
 assert.equal(new Set(D.kinds.map(k=>k.id)).size,D.kinds.length);assert.equal(new Set(D.points.map(p=>p.id)).size,D.points.length)
 for(const k of D.kinds){
  assert(types.has(k.on),k.id+' is on nothing');assert(!k.f||['motor','blockJam','brakeJam','slow'].includes(k.f)||faultKinds.some(f=>f.id===k.f),k.id+' ends in an unknown fault');assert(k.steps.length>1&&k.done,k.id)
  for(const q of k.steps){if(q.k==='part')assert(D.parts[q.part]&&D.binOf(q.part),k.id+' '+q.part);if(q.goal)assert(q.goal[0]<q.goal[1],k.id);if(q.k==='pick')assert(q.opts.length>1,k.id)}
 }
 // Whoever goes to an item can also reach it, wherever the train stands.
 let n=0;for(const p of D.points)for(const i of p.items){const a=D.placeOf(s,p,i),o=D.standAt(s,p,i);assert([a.x,a.y,a.z,o.x,o.z].every(Number.isFinite),p.id+' '+i.id);assert(!s.mechGo(p.zone,p,i));step(s,3);assert(s.around.some(m=>m.type==='check'&&m.id===p.id),'out of reach: '+p.id+' '+i.id);n++}
 return D.kinds.length+' issues, '+n+' items, all in reach'
})

// ---- Every issue in the morning, with everything dark.
test('morning issues',()=>{
 for(const k of D.kinds){
  const s=newShift({role:'maintenance',hour:8.5,seed:5,faultRate:1,crowd:0,trains:4});s.defects=[];step(s,3)
  const d=s.addDefect(k.id);assert(d,k.id+' has no place');const p=D.pointById[d.p];checkPoint(s,p);markAll(s,p);assert(d.found,k.id+' not found');fixOne(s,d);assert.equal(s.repairs.length,1,k.id)
 }
 return D.kinds.length+' repaired'
})

// ---- During the day, with guests: the fault, its cause, the ride runs again.
test('day faults',()=>{
 let n=0
 for(const id of ['air','drive','chain','block','blockBrake','tire','contact','table','wind','driveTemp','prox'])for(const seed of [3,11,29]){
  const s=newShift({role:'maintenance',hour:13,seed,faultRate:.0001,crowd:1});s.defects=[];step(s,20*60);for(let i=0;i<4000&&!s.breakdown(id);i++)step(s,5)
  const f=s.fault(id),d=f?.defect,p=D.pointById[d?.p];assert(p,id+' has no cause');step(s,20);if(f.key||s.gated(p))goOut(s)
  if(id==='prox')for(let k=0;k<6000&&!(s.trains[f.train].phase==='station'&&s.trains[f.train].v===0&&!s.stationOn);k++)step(s)
  assert(D.suspects(f.id,f.part,f.train).includes(p),id+': '+d.id+' is not among the suspects')
  if(id==='prox')d.found=true;else{checkPoint(s,p);markAll(s,p)}
  fixOne(s,d);assert(!f.needsTech,id+' still open');if(s.keyMine)comeBack(s)
  const was=s.dispatches;for(let k=0;k<20*60*8&&s.dispatches<was+2;k++)step(s)
  assert(s.dispatches>=was+2,id+' '+seed+': the ride does not run again');assert(!s.fault(id));n++
 }
 return n+' repaired'
})

// ---- Nobody stands in anybody else.
test('beside the crew',()=>{
 const s=newShift({role:'maintenance',hour:8.5,seed:5,trains:4,crowd:0});step(s,100);let n=0
 for(const id of ['track','platform'])for(const i of D.pointById[id].items){s.mechGo('station',D.pointById[id],i);for(const c of s.crews)assert(Math.hypot(c.x-s.mech.x,c.z-s.mech.z)>.5||Math.abs((c.y??2.78)-s.mech.y)>1,id+' '+i.id+' stands in the crew');step(s,3);assert(s.around.some(m=>m.id===id),'out of reach beside the crew: '+i.id);n++}
 return n+' places'
})

// ---- What is put off stays with the ride: the next day starts with it.
test('next day',()=>{
 const s=newShift({role:'maintenance',hour:12,seed:4,faultRate:.0001,crowd:0});s.defects=[];const d=s.addDefect('wFlat',{train:2,car:4});d.found=true;s.putOff(d)
 s.keepPlant=true;const box={},was=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let plant
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=String(v)}}})
 try{savePlant(s,true);plant=savedPlant()}finally{if(was)Object.defineProperty(globalThis,'localStorage',was);else delete globalThis.localStorage}
 const t=newShift({role:'maintenance',hour:8.5,seed:8,faultRate:.0001,plant})
 assert(t.defects.some(q=>q.id==='wFlat'&&q.p===d.p&&q.item===d.item),'forgotten overnight')
})

// ---- Whole mornings and days.
const cab=['main','plc','lift','tires','air']
// The whole morning by hand, then the simulated operator opens.
test('morning',()=>{
 const out=[]
 for(const seed of [2,8]){
  const s=newShift({role:'maintenance',hour:8.5,seed,faultRate:1,crowd:1});const n=s.defects.length;step(s,60)
  if(s.opening.lock)throw Error('lock off by itself')
  while(!s.walkDone){const p=s.sheetLeft[0];if(p){checkPoint(s,p);markAll(s,p);for(const d of s.defects.filter(d=>d.found&&!d.done&&d.p===p.id))fixOne(s,d);checkPoint(s,p);const m=s.around.find(x=>x.type==='check'&&x.id===p.id);if(m)s.pickNear(m);step(s);if(!s.signPoint())throw Error('cannot sign '+p.id+' '+s.notice?.text)}}
  const hand=s.time;if(s.missed.length)throw Error('missed')
  comeBack(s);step(s,20);if(!s.opening.lock)throw Error('lock not done: '+JSON.stringify(s.openingList))
  s.mechGo('room');for(const c of cab)if(!s.throwSwitch(c,true))throw Error(c+' '+s.notice?.text)
  let k=0;while(!s.opened&&k++<20*60*70){step(s);const f=s.activeFaults.find(f=>f.own&&f.needsTech);if(f)s.helpFault(f)}
  if(!s.opened)throw Error('never opens: '+s.openingList.filter(q=>!q.done).map(q=>q.text)+' '+s.radio.slice(0,2).map(r=>r.text))
  step(s,20*60*8);out.push(n+' issues, sheet '+(hand/60).toFixed(1)+' min, open at '+(8.5+s.openedAt/3600).toFixed(2)+', '+s.dispatches+' dispatches')
 }
 return out.join(' | ')
})
test('helper',()=>{
 const s=newShift({role:'maintenance',hour:8.5,seed:4,faultRate:3,crowd:1});step(s,40);s.helpSheet();let k=0;while(s.helper&&k++<20*60*40)step(s)
 const min=(s.time/60).toFixed(1);if(!s.walkDone)throw Error('sheet left '+s.sheetLeft.length+' '+s.stoppers.length)
 return s.repairs.length+' repaired by the second technician in '+min+' min, open '+s.defects.filter(d=>!d.done).length
})
test('evac',()=>{
 const out=[]
 for(const id of ['motor','blockJam','brakeJam']){
  const s=newShift({role:'maintenance',hour:13,seed:6,faultRate:.0001,crowd:1,practice:id});s.defects=[];let k=0
  while(!s.major&&k++<20*60*20)step(s);if(!s.major)throw Error('no '+id)
  const f=s.major;step(s,20);goOut(s);const d=f.defect,p=D.pointById[d.p];checkPoint(s,p);markAll(s,p);if(!f.verdict)throw Error('no verdict')
  d.step=d.kind.steps.findIndex(q=>q.k==='hold');const no=s.stepWhy(d);d.step=0;if(!/riders/.test(no??''))throw Error('allowed with riders on: '+no)
  k=0;while((s.riding(s.trains[f.train])||s.evac&&!s.evac.clear)&&k++<20*60*25)step(s);if(k>=20*60*25)throw Error('riders never off '+JSON.stringify({ok:s.evac?.ok,block:s.evacBlock,cars:s.evac?.cars}))
  const off=s.time;fixOne(s,d);if(f.needsTech)throw Error('still open');comeBack(s);const n=s.dispatches;k=0;while(k++<20*60*15&&s.dispatches<n+2)step(s)
  if(s.dispatches<n+2)throw Error(id+' does not run again: '+[s.run,s.desk.prosafe,s.desk.lockout,s.lockout.room.on,s.latched,s.evac?JSON.stringify({c:s.evac.clear,n:s.evac.counted}):'',s.alarms].join('|'));out.push(id+' ok, off after '+((off-f.callAt)/60).toFixed(1)+' min')
 }
 return out.join(', ')
})
test('slow',()=>{
 const s=newShift({role:'maintenance',hour:12,seed:9,faultRate:.0001,crowd:1});s.defects=[];const ref=[];let was=s.lastCourse
 const d=s.addDefect('wPeel',{train:1});let k=0;while(!s.fault('slow')&&k++<20*60*60){step(s);if(s.lastCourse!==was){was=s.lastCourse;ref.push([s.lastTimed,+s.lastCourse.toFixed(1)])}}
 const f=s.fault('slow');if(!f)throw Error('never slow '+JSON.stringify(ref.slice(-8)));const other=ref.filter(r=>r[0]!==1).at(-1)[1],mine=ref.filter(r=>r[0]===1).at(-1)[1]
 const w=s.orderTrain(1);if(w)throw Error(w);k=0;while(!s.inBay(1)&&k++<20*60*25)step(s);if(!s.inBay(1))throw Error('not in its bay')
 const p=D.pointById[d.p];checkPoint(s,p);markAll(s,p);fixOne(s,d);if(s.fault('slow')?.needsTech)throw Error('open');s.orderTrain(1);k=0;while(s.trains[1].duty!=='on'&&k++<20*60*25)step(s)
 step(s,20*200);return 'course '+other+' s, with the bad wheel '+mine+' s; back on: '+s.trains[1].duty+', after it '+s.trains[1].lastCourse?.toFixed(1)
})
test('self',()=>{
 const s=newShift({role:'maintenance',hour:12,seed:9,faultRate:.0001,crowd:1});s.defects=[];const d=s.addDefect('netLoose');d.left=30;let n=0,on=false;for(let k=0;k<20*60*25;k++){step(s);const f=!!s.fault('driveComm');if(f&&!on)n++;on=f}
 if(n<2)throw Error('came back only '+n);const p=D.pointById.plc;checkPoint(s,p);markAll(s,p);fixOne(s,d);let m=0;on=false;for(let k=0;k<20*60*25;k++){step(s);const f=!!s.fault('driveComm');if(f&&!on)m++;on=f}
 if(m)throw Error('still comes back');return n+' times before the repair, 0 after'
})
test('both',()=>{
 const s=newShift({role:'both',hour:12,seed:9,faultRate:.0001,crowd:1});s.defects=[];const press=(id)=>{s.press(id);step(s,4)}
 step(s,20*20);press('stationStart');step(s,20*30);s.breakdown('tire');const f=s.fault('tire');step(s,20);if(!f.own)throw Error('not mine')
 if(!s.mechGo('table'))throw Error('out there without a key');s.mechGo('booth');s.turn('prosafe',false);let k=0;while(!s.still&&k++<4000)step(s);step(s,4);if(s.keyOffer?.do!=='take')throw Error('no key '+JSON.stringify(s.keyOffer));s.doKey();if(s.turn('prosafe',true))throw Error('key turned while away')
 const o=s.lockOffer;if(o?.at!=='booth')throw Error('no lock offer at the panel '+JSON.stringify(o));lockOut(s,true,'booth');if(!s.isolated)throw Error('not isolated')
 const d=f.defect,p=D.pointById[d.p];checkPoint(s,p);markAll(s,p);const room=d.p==='tireCab';fixOne(s,d);s.mechGo('booth');step(s,4);if(s.needsLock)throw Error('still wants the lock');lockOut(s,false,'booth');s.doKey();if(s.keyMine)throw Error('kept the key')
 s.turn('prosafe',true);press('estopReset');press('ack');press('rideStart');press('liftStart');press('stationStart');if(!s.run||!s.stationOn)throw Error('does not start: '+s.history.slice(0,3).map(h=>h.message));return d.id+' at '+d.p+', runs again'
})
test('both, morning',()=>{
 const s=newShift({role:'both',hour:8.5,seed:3,faultRate:1,crowd:1});step(s,20)
 while(!s.walkDone){const p=s.sheetLeft[0];checkPoint(s,p);markAll(s,p);for(const d of s.defects.filter(d=>d.found&&!d.done&&d.p===p.id))fixOne(s,d);checkPoint(s,p);const m=s.around.find(x=>x.type==='check'&&x.id===p.id);if(m)s.pickNear(m);step(s);s.signPoint()}
 comeBack(s);step(s,20);if(!s.opening.lock)throw Error('lock');s.mechGo('room');for(const c of cab)if(!s.throwSwitch(c,true))throw Error(c);step(s,20*20);s.mechGo('booth');s.turn('power',true);step(s,20*20);return 'panel alive: '+s.desk.power
})
console.log('Jersey Devil Coaster, maintenance: all tests passed')
