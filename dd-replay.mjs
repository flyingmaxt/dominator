// Offline shift measurements. Run with node dd-replay.mjs [seed] [seconds].
// These are simulated observations only, for comparison with future footage.
import assert from 'node:assert/strict'
import {newShift} from './rides/demon-drop/shift.js'
import {geo} from './rides/demon-drop/sim.js'
const seed=Number(process.argv[2]||421),seconds=Number(process.argv[3]||1800)
// Return the median and 90th percentile in seconds. Queue observations
// cover people admitted to the platform, including assisted withdrawals.
function distribution(samples){
 if(!samples.length)return null
 const sorted=samples.slice().sort((a,b)=>a-b)
 const at=p=>+sorted[Math.ceil(sorted.length*p)-1].toFixed(1)
 return {n:samples.length,p50:at(.5),p90:at(.9)}
}
const cases=[
 ['Opening',{hour:9.6}],['Busy',{crowd:1.5}],['Quiet',{crowd:.32}],
 ['Wet',{weather:'rain'}],['Gusts',{weather:'gusts'}],
 ['Faults',{faultRate:3}],['Closing',{hour:21.91}]
]
for(const [name,settings] of cases){
 let state=seed
 Math.random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const s=newShift({role:'staff',hour:13,...settings})
 const stops=[],wait=[],docked=[],hangs=[],intervals=[],trips=[],loads=[0,0,0,0,0]
 const take=s.line.take.bind(s.line)
 s.line.take=n=>{
  const party=take(n)
  for(const p of party)wait.push(s.line.clock-p.joined)
  return party
 }
 const trace=s.trace.bind(s),previous=new Map()
 let lastDeparture=null
 s.trace=(c,phase)=>{
  trace(c,phase)
  const trip=previous.get(c.id)||{}
  if(phase==='dispatch'){
   loads[c.seats.filter(x=>x.p).length]++
   if(lastDeparture!=null)intervals.push(s.time-lastDeparture)
   lastDeparture=s.time
  }
  trip[phase]=s.time
  if(phase==='hoist')docked.push(s.time-trip.dispatch)
  if(phase==='release')hangs.push(s.time-trip.hang)
  if(phase==='braked'){
   assert(c.stopX>geo.brakeFrom&&c.stopX<geo.runEnd&&c.brakeWork>0)
   stops.push(c.stopX)
  }
  if(phase==='station'&&trip.dispatch!=null)trips.push(s.time-trip.dispatch)
  previous.set(c.id,trip)
 }
 let maxV=0,lastTrip=0,stalls=0
 for(let frame=0;frame<seconds*10;frame++){
  const cycles=s.cycles
  s.tick(.1)
  if(s.cycles>cycles)lastTrip=s.time
  // A stall is time without a dispatch that no repair, wind hold or closure
  // explains. Count from the later of the last dispatch and the end of the
  // last repair, so the recovery after a repair is not counted as a stall.
  if(s.closed||s.tech||s.windHold)lastTrip=Math.max(lastTrip,s.time)
  if(s.time-lastTrip>200&&s.line.people.length>12)stalls++
  const lineup=s.cars.filter(c=>c.sec==='track').sort((a,b)=>a.x-b.x)
  for(let i=1;i<lineup.length;i++)assert(lineup[i].x-lineup[i-1].x>=geo.pitch-1e-5)
  const sections=new Set()
  for(const c of s.cars){
   if(c.sec!=='track'){assert(!sections.has(c.sec));sections.add(c.sec)}
   if(c.mode!=='held'&&c.seats.some(x=>x.p))assert(c.seats.every(x=>x.locked&&x.closed))
   maxV=Math.max(maxV,c.v)
  }
  if(s.closed)break
 }
 const stats={name,dispatches:s.cycles,riders:s.riders,peakMph:+(maxV*2.23694).toFixed(2),tested:s.tested.size,
  stopRangeM:stops.length?[+Math.min(...stops).toFixed(2),+Math.max(...stops).toFixed(2)]:null,
  faults:s.faults.map(f=>f.id),assistedExits:s.riderStats.removed,itemsReturned:s.recovered,stalledSeconds:stalls/10}
 assert.equal(loads.reduce((total,n,i)=>total+i*n,0),s.riders)
 console.log(JSON.stringify(stats))
 console.log('  Seats [0 to 4]',loads.join('/'),'· seconds',JSON.stringify({
  queue:distribution(wait),betweenCars:distribution(intervals),fullLine:distribution(s.stats.busyIntervals),
  dispatchToHoist:distribution(docked),hang:distribution(hangs),roundTrip:distribution(trips)
 }))
 if(seconds>=1800&&(!s.cycles||stalls>900||name==='Closing'&&!s.closed)){
  console.error({time:s.time,signals:s.crews.map(c=>[c.enable,c.signal,c.task]),proof:s.proofPending,incident:s.incident?.reason,
   gates:[s.entry,s.exit],cars:s.cars.map(c=>[c.id,c.mode,c.sec,c.slot,c.seats.map(x=>x.p?.rode?'back':x.checked?'ok':x.p?'new':'-')])})
  process.exitCode=1
 }
 if(name==='Busy'&&s.traces.length){
  for(let vehicle=1;vehicle<=6;vehicle++){
   const events=s.traces.filter(e=>e.vehicle===vehicle),i=events.findIndex(e=>e.phase==='dispatch')
   if(i<0)continue
   const trip=events.slice(i),end=trip.findIndex(e=>e.phase==='station')
   if(end<0)continue
   console.log('V'+vehicle,trip.slice(0,end+1).map(e=>e.phase+' '+(e.t-trip[0].t).toFixed(2)).join(' | '))
  }
 }
}
