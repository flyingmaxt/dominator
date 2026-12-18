import assert from 'node:assert/strict'
import {Shift} from './rides/dominator/shift.js'
import {startDay} from './rides/dominator/day.js'
import {startPost,rounds,announce,acknowledge} from './rides/dominator/operations.js'
import {jobs,work} from './rides/dominator/workshop.js'
import {encounterTypes} from './rides/dominator/passengers.js'
import {inhibit,lampState,touchKey} from './rides/dominator/console.js'
import {raise} from './rides/dominator/faults.js'
import {regions} from './rides/dominator/terminal.js'

let seed=3087
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function wait(s,ok,n=190){
 for(let i=0;i<n*20&&!ok();i++)s.tick(.05)
 assert(ok(),JSON.stringify([s.phase,s.task,s.hint,s.time,s.shop.phase,s.tech,s.faults,s.duty]))
}
const act=(s,k)=>assert(s.action(k),k+' '+s.notice)
function station(drop,time=11){
 const s=new Shift(drop)
 startDay([s],time,1,'fair')
 return s
}
function empty(s){
 act(s,'bars');s.tick(2);act(s,'weigh');s.tick(3)
 // A repaired receiver can still be below the fill threshold.
 wait(s,()=>!inhibit(s,'fill'),320);act(s,'fill')
 wait(s,()=>s.ready);s.tick(1.15,true);wait(s,()=>s.done&&s.phase==='idle')
 act(s,'bars');s.tick(2)
 assert.equal(s.testRequired,0)
}
for(const drop of [false,true]){
 for(const [id,j] of Object.entries(jobs)){
  const s=station(drop)
  startPost(s,'maintenance',id)
  assert(!s.action('mode'));assert(!work(s,'sign'))
  if(id==='link'){assert.deepEqual(regions(s),[]);assert(!touchKey(s,'ack'))}
  if(id==='lamp'){act(s,'lamp');assert.equal(lampState(s,'weigh'),'off')}
  s.tick(35)
  assert.equal(s.tech.stage,'waiting')
  assert(work(s,'visit',j[0]))
  assert(!work(s,'measure','bad'))
  assert(work(s,'measure',j[2]))
  assert(!work(s,'fit','bad'))
  assert(work(s,'fit',j[4]))
  assert(!s.action('bars'));assert(!s.action('mode'))
  s.tick(j[5]+1)
  assert.equal(s.shop.phase,'testing')
  assert(s.plc.link&&!s.pneumatics.leak&&!s.plc.dark)
  act(s,'fault');assert.equal(s.faults.length,0)
  assert(!work(s,'sign'))
  empty(s);assert.equal(s.testCycles,1)
  assert(work(s,'sign'));act(s,'mode')
  assert(s.run&&!s.shop.job&&s.shop.ledger.length>=4)
 }
 const s=station(drop,9.98)
 startPost(s,'operator')
 assert(!s.power&&!s.lights)
 act(s,'lights');act(s,'power');assert(!s.action('bars'));s.tick(4);act(s,'lamp')
 assert(rounds(s,'walk'));assert(!rounds(s,'handoff'))
 for(let i=0;i<12;i++)assert(rounds(s,'seat',i))
 assert(rounds(s,'handoff'));assert(!s.action('mode'))
 assert(rounds(s,'clearSeat',4))
 empty(s);act(s,'mode');s.tick(1)
 assert.equal(s.duty.stage,'open')
 wait(s,()=>s.task==='lower')
 assert(!s.places.includes(4)&&s.group<12)
 act(s,'bars');wait(s,()=>s.clearHeld)
 assert(acknowledge(s));assert(!acknowledge(s))
 assert(s.plc.gate===3&&s.plc.locked===4095&&s.plc.closed===4095)
 act(s,'program');act(s,'weigh');wait(s,()=>s.phase==='armed')
 assert(s.pneumatics.used>0&&s.pneumatics.tank>s.pneumatics.ambient)
 s.issues.push({p:s.passengers[0],stage:'pending',kind:'late',seat:s.places[0],what:'phone',after:.01,notice:3})
 s.tick(.4);assert.equal(s.phase,'armed');assert(!s.clearHeld);assert.equal(s.crewSignal,'stop')
 assert(inhibit(s,'boost'));act(s,'return')
 wait(s,()=>s.clearHeld)
 assert.equal(s.issues[0].stage,'done')
 const closing=station(drop)
 startPost(closing,'operator')
 assert(rounds(closing,'last'));closing.tick(3)
 assert.equal(closing.duty.stage,'close');assert(!rounds(closing,'file'))
 assert(rounds(closing,'sweep'));act(closing,'power');act(closing,'lights')
 assert(rounds(closing,'file'));assert.equal(closing.duty.report.riders,0)
 const g=station(drop);g.forceIssue='item'
 wait(g,()=>g.phase==='boarding')
 const item=g.issues.find(x=>x.kind==='item');item.refuse=false
 announce(g,'items');assert(!item.p.item&&g.binItems.length)
 const ai=station(drop)
 raise(ai,'drive');ai.callMaint();ai.tick(35)
 wait(ai,()=>!inhibit(ai,'mode'));act(ai,'mode')
 wait(ai,()=>!ai.tech);assert(!ai.comps[0].failed)
 act(ai,'fault');empty(ai);act(ai,'mode')
 console.log(drop?'Turbo Drop':'Space Shot','work orders, inspections, proof, PA, STOP and night report passed')
}
for(const kind of encounterTypes){
 const s=station(false);s.forceIssue=kind
 wait(s,()=>s.phase==='boarding')
 assert(!s.encounter&&s.admissionDone)
 if(kind==='height')assert(s.line.departed>0)
 if(kind==='shoes')assert(s.binItems.includes('shoes'))
}
console.log('All party encounters passed')

// Original bench faults remain callable and can also be taken over by a player.
for(const [id,data] of [['prox',{seat:2,cause:'sensor'}],['weigh',{cell:1,cause:'cell'}],['pawl',{seat:1,cause:'switch'}],['valve',{}],['brake',{}]]){
 const s=station(id==='brake')
 startPost(s,'operator')
 raise(s,id,data)
 assert(work(s,'take'))
 act(s,'mode');s.tick(33)
 const j=s.shop.spec
 assert(work(s,'visit',j[0]))
 assert(work(s,'measure',j[2]))
 assert(work(s,'fit',j[4]))
 s.tick(j[5]+1)
 assert.equal(s.shop.phase,'testing')
 if(id==='valve'){
  assert(touchKey(s,'valveTest'));act(s,'mreset')
  act(s,'bars');s.tick(2);act(s,'weigh');s.tick(3);act(s,'fill')
  wait(s,()=>s.ready);s.tick(1.2,true);wait(s,()=>s.done&&s.phase==='idle');act(s,'bars');s.tick(2)
 }else act(s,'fault')
 empty(s);assert(work(s,'sign'));act(s,'mode');assert(s.run)
}
console.log('All five existing bench repairs passed player takeover and handback')

// Check the unload and handback path when a work order opens at the dock.
for(const [id,j] of Object.entries(jobs)){
 const s=station(false)
 s.issueRate=0;startPost(s,'operator')
 s.program='auto'
 wait(s,()=>s.task==='lower')
 act(s,'bars')
 wait(s,()=>s.clearHeld)
 act(s,'weigh')
 wait(s,()=>s.done&&s.phase==='idle')
 raise(s,id);assert(work(s,'take'))
 act(s,'bars')
 wait(s,()=>!s.count&&!inhibit(s,'mode'))
 act(s,'mode')
 wait(s,()=>s.tech.stage==='waiting')
 assert(work(s,'visit',j[0]))
 assert(work(s,'measure',j[2]))
 assert(work(s,'fit',j[4]))
 s.tick(j[5]+1)
 act(s,'fault')
 empty(s);assert(work(s,'sign'));act(s,'mode')
 console.log(id,'cleared after occupied ride')
}
