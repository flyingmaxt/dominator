// Regression checks against the live Shift implementation.
import assert from 'node:assert/strict'
import {Shift} from './rides/dominator/shift.js'
import {Line,limit} from './rides/dominator/queue.js'
import {Walker} from './rides/dominator/platform.js'
import {viewSpot,inView} from './rides/dominator/riders.js'
import {correction} from './rides/dominator/boarding.js'
import {outputs,inputs} from './rides/dominator/console.js'
import {startDay,scenario} from './rides/dominator/day.js'
import {raise,entryLocked} from './rides/dominator/faults.js'
// Keep fault and crowd regressions reproducible. Override with SEED for another run.
let seed=Number(process.env.SEED??45317)>>>0
console.log('Program test seed',seed)
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const wait=(s,check,max=240)=>{
 for(let i=0;i<max*20&&!check();i++)s.tick(.05)
 assert(check(),JSON.stringify([s.drop,s.role,s.phase,s.task,s.time,s.hint,s.air,s.faults]))
}
const act=(s,k)=>assert(s.action(k),s.notice||k)
function ready(drop,auto=true){
 const s=new Shift(drop)
 startDay([s],11,1,'fair')
 if(auto)act(s,'program')
 wait(s,()=>s.task==='lower')
 act(s,'bars');wait(s,()=>s.crewClear)
 return s
}
// Walk the test attendant by their own routes (through the crew gate).
function go(s,spot){
 const b=s.body;b.go(spot);for(let j=0;j<1500&&b.path.length;j++)b.update(.01,s)
 assert(Math.hypot(b.x-spot.x,b.z-spot.z)<.05,JSON.stringify([b.x,b.z,spot]))
}
function assist(s){
 const b=s.body,panel=()=>go(s,s.zone.stand),gate=()=>go(s,s.post)
 wait(s,()=>s.task==='release')
 // LOAD GATE is unlocked at the panel in the safe zone, then opened at the gate.
 panel();act(s,'magnet');gate();act(s,'swing');wait(s,()=>s.task==='close')
 act(s,'swing');wait(s,()=>s.task==='latch');panel();act(s,'magnet')
 if(s.task==='relatch'){
  assert(!entryLocked(s));act(s,'magnet');gate();act(s,'swing')
  wait(s,()=>s.task==='latch');panel();act(s,'magnet')
 }
 // No closed fist on a normal load: the booth locks once the gate shows locked.
 const show=()=>{assert(inView(b,s.drop));act(s,'hand');s.tick(1.5)}
 wait(s,()=>s.task==='lower');assert(!s.action('hand'))
 wait(s,()=>s.task==='inspect')
 for(let i=0;i<12;i++){
  b.to(i);for(let j=0;j<900&&b.path.length;j++)b.update(.01,s)
  const pull=k=>{assert(s.beginPull(i,k));s.tension(1);assert(s.endPull())}
  while(correction(s.bankSeats[i]))pull(s.bankSeats[i].bar<1?'bar':'belt')
  pull('bar');pull('belt')
 }
 // Out through the crew gate, hold ENABLE and give the thumbs up.
 panel();act(s,'signal');s.tick(3);assert.equal(s.phase,'idle');assert(s.clearHeld)
 show()
}
// After the ride: unlock UNLOAD GATE, open it, close it after the guests, lock it.
function unload(s){
 wait(s,()=>s.task==='unlockExit')
 go(s,s.zone.stand);act(s,'exitMagnet')
 go(s,s.zone.exit);act(s,'swing');
 wait(s,()=>s.task==='closeExit')
 act(s,'swing');wait(s,()=>s.task==='lockExit')
 go(s,s.zone.stand);act(s,'exitMagnet')
}
for(const drop of [false,true]){
 const line=new Line(drop)
 line.update(540,null,12)
 assert.equal(line.people.length,limit);assert(line.overflow.length>0)
 const next=line.overflow[0]
 line.take(12);line.update(2,null,12)
 assert(line.people.includes(next))
 const s=ready(drop)
 for(let n=1;n<=3;n++){
  if(n>1){wait(s,()=>s.task==='lower');act(s,'bars');wait(s,()=>s.crewClear)}
  act(s,'weigh');s.tick(.85)
  assert(s.posts>0&&s.posts===s.height);assert(!s.action('program'))
  wait(s,()=>s.phase==='weighed')
  assert(!s.action('fill'));assert.equal(s.actualMass,1840+s.riderKg.reduce((a,b)=>a+b))
  assert.equal(s.mass,Math.round(s.cells.reduce((a,b)=>a+b)))
  wait(s,()=>s.phase==='armed');assert(!s.action('boost'))
  if(drop){
   wait(s,()=>s.phase==='summit');assert(outputs(s)[2][2]);s.tick(2.8);assert(!outputs(s)[2][2])
  }else{
   wait(s,()=>s.phase==='flight');assert(outputs(s)[4][2]);assert(!inputs(s).find(r=>r[1]==='LAUNCH VLV CLOSED')[2])
  }
  wait(s,()=>s.done&&s.phase==='idle')
  assert.equal(s.cycles,n);assert.equal(s.posts,0)
  assert(Math.abs(s.peak/.3048-(drop?175:160))<2)
  act(s,'bars')
 }
 const trace=s.trace.chronological()
 assert(trace.length>14000&&trace.length<15000)
 assert(trace.every(([t],i)=>!i||t>trace[i-1][0]))
 assert(trace.some(row=>row[2]>47))
 assert(!/NaN|undefined|Infinity/.test(s.trace.csv()))
 const m=ready(drop,false)
 act(m,'weigh');m.tick(8);assert.equal(m.phase,'weighed')
 act(m,'fill');m.tick(9);assert.equal(m.phase,'armed')
 m.tick(.4,true);m.tick(1);assert.equal(m.phase,'armed')
 m.tick(1.12,true);wait(m,()=>m.cycles===1)
 for(const target of ['weighing','charging','armed',...(drop?['lift','summit']:['delay','flight']),'bounce','return']){
  const t=ready(drop)
  act(t,'weigh');wait(t,()=>t.phase===target)
  t.tick(({weighing:1,charging:3,lift:7,bounce:1.7,flight:.7})[target]||.18)
  act(t,'return');assert(!t.sequence);assert(!t.action('bars'))
  if(target==='weighing'){t.tick(.95);assert.equal(t.phase,'idle')}
  if(target==='charging'){t.tick(1);assert.equal(t.height,0);assert(t.tank>0);assert(!t.action('bars'))}
  if(!['weighing','charging','armed'].includes(target)){
   assert(t.slowDown)
   if(target!=='delay'){t.tick(9);if(t.height>1)assert(Math.abs(t.v)<.45)}
  }
  wait(t,()=>t.phase==='idle')
  assert.equal(t.tank,0);assert.equal(t.height,0);assert.equal(t.cycles,0);assert.equal(t.bar,1)
  act(t,'bars')
 }
 const bad=ready(drop);scenario(bad,'weigh');act(bad,'weigh');bad.tick(15)
 assert(!bad.weightValid&&!bad.sequence&&bad.cells[2]<bad.mass*.23&&bad.phase==='weighed')
 const wind=ready(drop);act(wind,'weigh');wait(wind,()=>wind.phase==='armed')
 raise(wind,'wind');wind.tick(5);assert.equal(wind.phase,'armed');assert(!wind.sequence)
 const a=new Shift(drop,()=>{},'attendant')
 startDay([a],11,1,'fair')
 a.body=Object.assign(new Walker(),{drop,x:a.zone.stand.x,z:a.zone.stand.z})
 for(const [n,key] of ['gate','prox',''].entries()){
  scenario(a,key);assist(a);wait(a,()=>a.cycles===n+1);unload(a);wait(a,()=>!a.called)
  assert(a.bankSeats.every(b=>!b.bar&&!b.belt))
 }
 const test=new Shift(drop)
 startDay([test],9.98,1,'fair')
 act(test,'bars');test.tick(2)
 raise(test,'pawl',{cause:'sticky',seat:3});assert(!test.action('weigh'))
 act(test,'bars');test.tick(2);assert(!test.faults.length)
 act(test,'bars');test.tick(2);act(test,'weigh')
 const staff=new Shift(drop,()=>{},'staff')
 startDay([staff],9.98,1,'fair');staff.tick(1200)
 assert.equal(staff.testCycles,1);assert(staff.cycles>4,JSON.stringify([staff.phase,staff.task,staff.hint,staff.air]))
 const late=new Shift(drop,()=>{},'staff')
 startDay([late],21.95,1,'fair');late.tick(1800)
 assert(late.closed&&late.cycles>0&&!late.line.people.length&&!late.line.overflow.length)
 console.log(drop?'Turbo Drop':'Space Shot','AUTO, MANUAL, DOWN, faults, repeated attendant and AI cycles, opening and closing passed.')
}
