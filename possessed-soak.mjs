// Reproducible full park days and short practice shifts. Run separately
// from the unit tests because each day advances ~450,000 simulation ticks.
import assert from 'node:assert/strict'
import {newShift} from './rides/possessed/shift.js'
import {drills} from './rides/possessed/service.js'
import {restore,snapshot} from './rides/possessed/session.js'

for(const scenario of Object.keys(drills)){
 let s=newShift({role:'staff',hour:12,seed:743,scenario,manualService:true})
 for(let i=0;i<15000&&!s.riders;i++){
  if(s.workHold&&scenario==='cold')s.inspect()
  if(s.tech)s.serviceAction(s.tech.fault.id)
  if(i===50||i===1740)s=restore(structuredClone(snapshot(s)))
  s.tick(.05)
 }
 assert(s.riders>0,scenario+' stalled at '+s.time+' · '+s.inhibits)
 if(scenario==='stop')assert(s.journal.some(j=>!j.complete))
 if(scenario==='cold')assert(s.testsDone>=2)
 if(scenario==='fit'||scenario==='exit')assert(s.riderStats.removed)
 if(scenario==='belt')assert(s.beltRefits)
 if(scenario==='phone')assert(s.riderStats.items)
 console.log(scenario,Math.round(s.time)+' s',s.riders+' riders')
}
for(const [weather,scenario] of [['fair','normal'],['storm','normal'],['gusts','closing']]){
 const s=newShift({role:'staff',scenario,hour:scenario==='closing'?20:9.5,crowd:1.2,faultRate:3,weather,seed:848})
 let last=0,count=0
 for(let i=0;i<540000&&!s.dayDone;i++){
  s.tick(.1)
  if(s.riders!==count||s.weatherHold){last=s.time;count=s.riders}
  if(s.time-last>1600)break
  if(i%1000===0)s.events.length=0
 }
 assert(s.dayDone,weather+' day stalled at '+s.time+' · '+s.inhibits)
 assert(s.home&&!s.walkers.length&&!s.line.people.length&&!s.line.fast.length&&!s.line.overflow.length)
 assert.equal(s.riders,s.journal.reduce((sum,j)=>sum+j.riders,0))
 console.log(weather,'closed after',s.cycles,'dispatches and',s.riders,'riders')
}
