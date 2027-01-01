// Maintenance on Kingda Ka: every issue of the catalogue found and
// repaired by a robot that only does what a player can: walk, open, hold,
// turn, pick, fetch, lock out. node kingdaka-maintenance-tests.mjs [part]
import assert from 'node:assert/strict'
import {newShift} from './rides/kingdaka/shift.js'
import * as D from './rides/kingdaka/defects.js'
import {faultKinds} from './rides/kingdaka/faults.js'
import {savePlant,savedPlant} from './rides/kingdaka/service.js'
import {footing} from './rides/kingdaka/roam.js'
import * as io from './rides/kingdaka/io.js'
import {upkeepLine} from './rides/kingdaka/status.js'
const dt=.05,only=process.argv[2],half=process.argv[3]==null?null:+process.argv[3]
const test=(name,run)=>{if(only&&!name.startsWith(only))return;const t=Date.now(),said=run();console.log(name+': '+(said??'ok')+' ('+((Date.now()-t)/1e3).toFixed(1)+' s)')}

// ---- The PLC cabinet: every point moves as the ride runs, both controllers
// agree, and a bad switch shows as the one input they read differently.
test('wiring',()=>{
 for(const r of io.racks){assert.equal(r.slots.length,13);for(const m of r.slots)if(m.points){assert.equal(m.points.length,16,m.name);for(const [t] of m.points)assert(t.length<=26&&!/BELT|LIGHTNING|LOOSE|HASP|PADLOCK|GUEST|RIDER/.test(t),t)}}
 const s=newShift({role:'none',crowd:1.2,seed:9,hour:14}),seen=new Map();let n=0
 for(let i=0;i<500/dt;i++){step(s);if(n++%5)continue;io.readIO(s).forEach((r,i)=>r.forEach((m,j)=>m?.forEach((on,k)=>{assert.equal(typeof on,'boolean',io.racks[i].slots[j].name+k);const id=i+'.'+j+'.'+k,q=seen.get(id)??[0,0];q[+on]++;seen.set(id,q)})));assert.equal(io.disagreements(s).length,0);for(const r of io.relays)assert.equal(typeof (r.out??r.in)(s),'boolean')}
 io.racks.forEach((r,i)=>r.slots.forEach((m,j)=>{if(!/TRACK SWITCHES|STATION|BRAKES|POSITIONS/.test(m.name))return;m.points.forEach((p,k)=>{const q=seen.get([i,j,k].join('.'));if(p[1]&&!/TRANSFER AT|TRANSFER PIN|TENSION/.test(p[0]))assert(q[0]&&q[1],m.name+' '+p[0]+' never changes')})}))
 for(const [kind,tag] of [['block',/^PX/],['frontSwitch',/FRONT PIN/],['rearSwitch',/REAR PIN/],['transfer',/TRANSFER PIN/],['fin',/GROUPS/],['prox',/LAP BARS/],['catchCar',/CATCH CAR/]]){
  const s=newShift({role:'none',crowd:1,seed:4,hour:14});step(s,2000);for(let i=0;!s.breakdown(kind);i++){assert(i<4000);step(s)}
  let hit=false;for(let i=0;i<14/dt&&!hit;i++){step(s);const d=io.disagreements(s);if(d.length){assert(d.every(x=>tag.test(x.tag)),kind+': '+d[0].tag);hit=true}}assert(hit||['frontSwitch','rearSwitch','fin','prox'].includes(kind),kind)
 }
})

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

// The ride stopped and locked out, as the hint says.
function goOut(s){
 if(s.isolated)return
 for(let i=0;i<4000&&!s.quiet;i++){if(s.keyOffer?.do==='ask')s.doKey();step(s,10)}
 if(!s.quiet)throw Error('the ride never stands still: '+JSON.stringify([s.activeFaults.map(f=>f.id),s.run,!!s.stopping,s.latched,s.toLetOff,s.alarms,s.trains.map(t=>t.phase+' '+t.v.toFixed(2)+' '+t.seats.filter(x=>x.p).length),s.docks.map(D=>[D.parked,D.go,D.gates]),s.catch.v,s.switches,s.history.slice(0,4).map(h=>h.message)]))
 lockOut(s);if(!s.isolated)throw Error('not isolated')
}
const cab=['main','plc','lift','tires','switches','air']
function comeBack(s){
 s.mechGo('station');lockOut(s,false);if(s.lockBusy('room',s.me))throw Error('lock still busy')
 if(s.opened)for(const c of cab)if(!s.supply[c]){s.shutCabinet(c);if(!s.throwSwitch(c,true)&&!s.supply[c])throw Error('cabinet '+c+' stays off: '+s.notice?.text)}
 step(s,4);for(let k=0;k<20*300&&s.wantStop&&s.keyOffer?.do!=='give';k++)step(s);if(s.keyOffer?.do==='give')s.doKey();if(s.wantStop)throw Error('the booth still waits')
}

// ---- The catalogue holds together.
test('catalogue',()=>{
 const s=newShift({role:'maintenance',hour:8.5,seed:5,crowd:0}),types=new Set(D.points.flatMap(p=>p.items.map(i=>i.type)))
 assert.equal(new Set(D.kinds.map(k=>k.id)).size,D.kinds.length);assert.equal(new Set(D.points.map(p=>p.id)).size,D.points.length)
 for(const k of D.kinds){
  assert(types.has(k.on),k.id+' is on nothing');assert(!k.f||k.f==='slow'||faultKinds.some(f=>f.id===k.f),k.id+' ends in an unknown fault');assert(k.steps.length>1&&k.done,k.id)
  for(const q of k.steps){if(q.k==='part')assert(D.parts[q.part]&&D.binOf(q.part),k.id+' '+q.part);if(q.goal)assert(q.goal[0]<q.goal[1],k.id);if(q.k==='pick')assert(q.opts.length>1,k.id)}
 }
 // Whoever goes to an item can also reach it, wherever the train stands.
 let n=0;for(const p of D.points)for(const i of p.items){const a=D.placeOf(s,p,i),o=D.standAt(s,p,i);assert([a.x,a.y,a.z,o.x,o.z].every(Number.isFinite),p.id+' '+i.id);assert(!s.mechGo(p.zone,p,i),p.id);step(s,3);assert(s.around.some(m=>m.type==='check'&&m.id===p.id)&&s.inReach(p,i)!=null,'out of reach: '+p.id+' '+i.id);n++}
 for(const k of faultKinds)if(k.fix||k.major)assert(D.kinds.some(q=>q.f===k.id&&q.w>0||k.major&&q.f===k.id),'nothing behind '+k.id)
 return D.kinds.length+' issues, '+n+' items, all in reach'
})

// ---- Every issue in the morning, with everything dark.
test('morning issues',()=>{
 let n=0;for(const k of D.kinds.filter((_,i)=>half==null||i%3===half)){n++
  const s=newShift({role:'maintenance',hour:8.5,seed:5,faultRate:1,crowd:0});s.defects=[];step(s,3)
  const d=s.addDefect(k.id);assert(d,k.id+' has no place');const p=D.pointById[d.p];checkPoint(s,p);markAll(s,p);assert(d.found,k.id+' not found');fixOne(s,d);assert.equal(s.repairs.length,1,k.id)
 }
 return n+' repaired'
})

// ---- During the day, with guests: the fault, its cause, the ride runs again.
const dayFaults=faultKinds.filter(k=>k.fix).map(k=>k.id),onTrain=new Set(['prox'])
test('day faults',()=>{
 let n=0
 for(const id of dayFaults.filter((_,i)=>half==null||i%4===half))for(const seed of [3,11,29]){
  const s=newShift({role:'maintenance',hour:13,seed,faultRate:.0001,crowd:1});s.defects=[];step(s,20*60);for(let i=0;i<4000&&!s.breakdown(id);i++)step(s,5)
  const f=s.fault(id),d=f?.defect,p=D.pointById[d?.p];assert(p,id+' has no cause');step(s,20);if(s.gated(p))goOut(s)
  if(onTrain.has(id))for(let k=0;k<6000&&s.reachWhy(p,null);k++)step(s)
  assert(D.suspects(f.id,f.part,f.train).includes(p),id+': '+d.id+' is not among the suspects')
  if(onTrain.has(id))d.found=true;else{checkPoint(s,p);markAll(s,p)}
  fixOne(s,d);assert(!f.needsTech,id+' still open');comeBack(s)
  const was=s.dispatches;for(let k=0;k<20*60*8&&s.dispatches<was+2;k++)step(s)
  assert(s.dispatches>=was+2,id+' '+seed+': the ride does not run again');assert(!s.fault(id));n++
 }
 return n+' repaired'
})

// ---- Nobody stands in anybody else.
test('beside the crew',()=>{
 const s=newShift({role:'maintenance',hour:8.5,seed:5,crowd:0});step(s,100);let n=0
 for(const id of ['trackR','trackL','gates','platform'])for(const i of D.pointById[id].items){s.mechGo('station',D.pointById[id],i);for(const c of s.crews)assert(Math.hypot(c.x-s.mech.x,c.z-s.mech.z)>.5||Math.abs((c.y??1.76)-s.mech.y)>1,id+' '+i.id+' stands in the crew');step(s,3);assert(s.around.some(m=>m.id===id),'out of reach beside the crew: '+i.id);n++}
 return n+' places'
})

// ---- What is put off stays with the ride: the next day starts with it.
test('next day',()=>{
 const s=newShift({role:'maintenance',hour:12,seed:4,faultRate:.0001,crowd:0});s.defects=[];const d=s.addDefect('wFlat',{train:1,car:4});d.found=true;s.putOff(d)
 s.keepPlant=true;const box={},was=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let plant
 Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=String(v)}}})
 try{savePlant(s,true);plant=savedPlant()}finally{if(was)Object.defineProperty(globalThis,'localStorage',was);else delete globalThis.localStorage}
 const t=newShift({role:'maintenance',hour:8.5,seed:8,faultRate:.0001,plant})
 assert(t.defects.some(q=>q.id==='wFlat'&&q.p===d.p&&q.item===d.item),'forgotten overnight')
})

// ---- Whole mornings and days.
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
test('slow',()=>{
 const s=newShift({role:'maintenance',hour:12,seed:9,faultRate:.0001,crowd:1});s.defects=[]
 const d=s.addDefect('wPeel',{train:1});let k=0;while(!s.fault('slow')&&k++<20*60*60)step(s)
 const f=s.fault('slow');if(!f)throw Error('never slow, level '+d.level);const was=s.dispatches;step(s,20*60*8);if(s.dispatches<was+2)throw Error('a slow train stops the ride: '+s.inhibits)
 const w=s.orderTrain(1);if(w)throw Error(w);k=0;while(!s.inBay(1)&&k++<20*60*25)step(s);if(!s.inBay(1))throw Error('not in the shed')
 const p=D.pointById[d.p];checkPoint(s,p);markAll(s,p);fixOne(s,d);if(s.fault('slow')?.needsTech)throw Error('open');s.orderTrain(1);k=0;while(s.trains[1].duty!=='on'&&k++<20*60*25)step(s)
 if(s.trains[1].duty!=='on')throw Error('never back on');return 'noted, changed in the shed, back on'
})
test('self',()=>{
 const s=newShift({role:'maintenance',hour:12,seed:9,faultRate:.0001,crowd:1});s.defects=[];const d=s.addDefect('etermLoose');d.left=30
 const count=min=>{let n=0,on=false;for(let k=0;k<20*60*min;k++){step(s);const f=!!s.fault('estopChain');if(f&&!on)n++;on=f}return n}
 const n=count(25);if(n<2)throw Error('came back only '+n);const p=D.pointById[d.p];checkPoint(s,p);markAll(s,p);fixOne(s,d);comeBack(s)
 const m=count(25);if(m)throw Error('still comes back');return n+' times before the repair, 0 after'
})
// What the crew finds on a train is written up, and the seat stays empty until it is repaired.
test('written up',()=>{
 const s=newShift({role:'maintenance',hour:12,seed:7,faultRate:.0001,crowd:1});s.defects=[];step(s,20*200);let k=0;while(!s.breakdown('leak')&&k++<4000)step(s,5)
 const d=s.defects[0];if(!d||d.kind.seat!=='leak')throw Error('nothing behind it');k=0;while(!d.found&&k++<20*60*30)step(s);if(!d.found)throw Error('never written up')
 const x=s.trains[d.train].seats[d.car];k=0;while(!x.out&&k++<20*60*10)step(s);if(!x.out)throw Error('seat still in use');step(s,20*600);if(!x.out)throw Error('back in use without a repair')
 const w=s.orderTrain(d.train);if(w)throw Error(w);k=0;while(!s.inBay(d.train)&&k++<20*60*25)step(s);fixOne(s,d);step(s,40);if(x.out)throw Error('still out');return d.id+' at '+s.defectName(d)
})
test('both',()=>{
 const s=newShift({role:'both',hour:12,seed:9,faultRate:.0001,crowd:1});s.defects=[];const press=id=>{s.press(id);step(s,4)}
 step(s,20*20);if(!s.run)press('rideStart');step(s,20*30);s.breakdown('tyre',{part:'BR2'});const f=s.fault('tyre');step(s,20);if(!f.own)throw Error('not mine')
 if(!s.mechGo('brakes'))throw Error('out there without a lock');s.mechGo('booth');let k=0;while(!s.quiet&&k++<4000)step(s);step(s,4)
 const o=s.lockOffer('op');if(o?.at!=='booth'||o.step!=='off')throw Error('no lock offer in the booth '+JSON.stringify(o));lockOut(s,true,'booth');if(!s.isolated)throw Error('not isolated')
 const d=f.defect,p=D.pointById[d.p];checkPoint(s,p);markAll(s,p);fixOne(s,d);s.mechGo('booth');step(s,4);if(s.needsLock)throw Error('still wants the lock');lockOut(s,false,'booth')
 for(const c of cab)if(!s.supply[c]){s.shutCabinet(c);s.throwSwitch(c,true)}
 step(s,20*20);s.turn('power','reset');step(s,20);press('rideStart');for(const b of [...s.unconfirmed])press('reset:'+b);press('autoStart');if(!s.run||!s.autoRun)throw Error('does not start: '+s.history.slice(0,3).map(h=>h.message));return d.id+' at '+d.p+', runs again'
})
// What the page says next, at every step of a breakdown: a title and a text
// that fit; and the work key never takes the lock off before the work is done.
test('hints',()=>{
 const s=newShift({role:'maintenance',hour:8.5,seed:5,crowd:0});step(s,20);s.mechGo('room');step(s);if(s.needsLock!==true||s.lockOffer(s.me))throw Error('takes the lock off')
 const seen=new Set();let n=0
 const ask=(s,must=true)=>{for(const desk of [true,false]){const h=upkeepLine(s,'maintenance',desk);if(!h){if(must)throw Error('nothing to say');continue}if(h.length!==2||h.some(x=>typeof x!=='string'||x.length<4||/undefined|null|NaN/.test(x)))throw Error(JSON.stringify(h));seen.add(h[0].replace(/[\d:]+/g,'#'))}}
 for(const id of dayFaults){
  const s=newShift({role:'maintenance',hour:13,seed:7,faultRate:.0001,crowd:.6});s.defects=[];step(s,20*10);ask(s);for(let i=0;i<4000&&!s.breakdown(id);i++)step(s,5)
  const d=s.fault(id)?.defect,p=D.pointById[d?.p];step(s,20);ask(s);if(s.gated(p))goOut(s);if(onTrain.has(id))for(let k=0;k<6000&&s.reachWhy(p,null);k++)step(s);ask(s)
  if(onTrain.has(id))d.found=true;else{checkPoint(s,p);ask(s);markAll(s,p)}step(s);ask(s);fixOne(s,d);step(s);ask(s,false);comeBack(s);step(s,20*20);ask(s,false);n++
 }
 if(seen.size<6)throw Error([...seen].join());return n+' breakdowns, '+seen.size+' titles'
})
test('both, morning',()=>{
 const s=newShift({role:'both',hour:8.5,seed:3,faultRate:1,crowd:1});step(s,20)
 while(!s.walkDone){const p=s.sheetLeft[0];checkPoint(s,p);markAll(s,p);for(const d of s.defects.filter(d=>d.found&&!d.done&&d.p===p.id))fixOne(s,d);checkPoint(s,p);const m=s.around.find(x=>x.type==='check'&&x.id===p.id);if(m)s.pickNear(m);step(s);s.signPoint()}
 comeBack(s);step(s,20);if(!s.opening.lock)throw Error('lock');s.mechGo('room');for(const c of cab)if(!s.throwSwitch(c,true))throw Error(c);step(s,20*20);s.mechGo('booth');s.putKey('power');s.turn('power','on');step(s,20*20);if(!s.powered)throw Error('panel dark');return 'panel alive'
})
console.log('Kingda Ka, maintenance: all tests passed')
