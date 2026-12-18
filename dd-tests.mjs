// Demon Drop: the cycle, the station of three load positions, the operator's
// held DISPATCH ENABLE, interlocks, write-ups, a weather hold and a fault.
import assert from 'node:assert/strict'
let seed=21
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {newShift}=await import('./rides/demon-drop/shift.js')
const {geo,carPose}=await import('./rides/demon-drop/sim.js')
const {conductPoints}=await import('./engine/conduct.js')
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=.05){s.tick(.05);if(each&&each(s))return true}return false}
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e

// Geometry from the published figures: 60 ft of free fall, then 33 ft more
// while levelling out; the car ends on its back and comes back upright.
{
 const ft=.3048
 assert(near(geo.fall,60*ft)&&near(geo.R,33*ft))
 const start=carPose({sec:'drop',d:0}),level=carPose({sec:'drop',d:geo.fall+geo.curve})
 assert(near(start.y-level.y,93*ft,1e-6),'93 ft from release to level')
 assert.equal(carPose({sec:'drop',d:geo.dropLength}).tilt,Math.PI/2)
 const ramp=carPose({sec:'right',d:.6})
 assert(near(ramp.tilt,Math.PI/4),'45 degrees on the ramp')
 const foot=carPose({sec:'right',d:1})
 assert(near(foot.y,geo.lowY)&&near(foot.tilt,0),'upright on the lower track')
 assert(geo.runEnd-geo.liftX<57,'inside the published 57 m footprint')
}

// The simulated crew alone: cycles flow, cars never share a section or pass.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2})
 let peak=0,overlap=0,passed=0,early=0
 run(s,1800,s=>{
  for(const c of s.cars)peak=Math.max(peak,c.v)
  for(const sec of ['lift','top','drop','right'])if(s.cars.filter(c=>c.sec===sec).length>1)overlap++
  const low=s.cars.filter(c=>c.sec==='track').sort((a,b)=>a.x-b.x)
  for(let i=1;i<low.length;i++)if(low[i].x-low[i-1].x<geo.pitch-1e-6)passed++
  // A car enters the lift only after the one before has completed its descent.
  if(s.cars.some(c=>c.sec==='lift'&&c.d<.05)&&s.descending())early++
 })
 const mph=peak*2.237
 assert(mph>50&&mph<56,'peak speed '+mph.toFixed(1)+' mph')
 assert(s.cycles>=45,'the crew keeps cycling: '+s.cycles)
 const pace=s.stats.busyIntervals.reduce((a,b)=>a+b,0)/s.stats.busyIntervals.length
 assert(pace>20&&pace<45,'dispatch interval '+pace.toFixed(0)+' s')
 assert.equal(overlap,0,'one car per section');assert.equal(passed,0,'cars keep their spacing on the lower track')
 assert.equal(early,0,'lift waits for the previous descent')
 assert.equal(conductPoints(s),0,'the simulated crew earns no write-ups')
 console.log('Crew-run Demon Drop passed ·',s.cycles,'cars in 30 min ·',Math.round(s.riders*2),'riders/h ·',Math.round(pace),'s between full-line dispatches · peak',mph.toFixed(1),'mph')
}

// A quiet morning: a car left empty does not stall the station.
{
 const s=newShift({role:'staff',hour:11,crowd:.55})
 run(s,1800)
 assert(s.cycles>=10,'cycles on a quiet morning: '+s.cycles)
 assert.equal(conductPoints(s),0)
 console.log('Quiet-morning crew passed ·',s.cycles,'cars.')
}

// The player operator: gates, restraints, and DISPATCH ENABLE held for each car.
{
 const s=newShift({role:'operator',hour:13,crowd:1.2})
 assert.equal(s.held.length,3,'three cars in the load positions')
 assert(!s.command('dispatch',0),'no dispatch with an empty, unlocked car')
 assert.equal(s.denied,1)
 s.command('entry')
 assert(run(s,150,s=>s.held.every(c=>c.loaded)&&!s.boarding&&!s.marker),'three groups board')
 s.command('entry')
 s.command('lock')
 assert(run(s,90,s=>s.signal==='clear'),'attendant checks twelve seats and gives the thumbs up')
 assert(s.checkedAll())
 assert(!s.canDispatch(0),'no dispatch without DISPATCH ENABLE held')
 assert(!s.command('dispatch',0))
 s.setEnable(true)
 assert(!s.canDispatch(1),'the front car goes first')
 assert(s.command('dispatch',0))
 const first=s.cars.find(c=>c.mode==='go')
 assert(s.command('dispatch',1)&&s.command('dispatch',2),'second and third cars on the same all clear')
 s.setEnable(false)
 assert.equal(s.held.length,0)
 assert(run(s,200,s=>first.sec==='drop'),'the first car reaches the drop')
 // Keep the station cycling until the first group comes back.
 const cycle=s=>{
  const back=s.held.find(c=>c===first)
  if(back&&first.seats.some(x=>x.p?.rode))return true
  const held=s.held,riders=held.flatMap(c=>c.seats).filter(x=>x.p)
  if(held.length===3&&!riders.length&&!s.entry&&!held.some(c=>c.seats.some(x=>x.locked)))s.command('entry')
  if(held.length===3&&held.every(c=>c.loaded)&&!s.boarding&&!s.marker&&s.entry)s.command('entry')
  if(held.length===3&&!s.entry&&riders.length&&!s.boarding&&riders.every(x=>x.bar>=1)&&held.some(c=>c.seats.some(x=>!x.locked)))s.command('lock')
  if(s.signal==='clear'){s.setEnable(true);for(const k of [0,1,2])s.command('dispatch',k)}
  if(!s.held.length)s.setEnable(false)
 }
 assert(run(s,1200,cycle),'riders come back around')
 assert(first.seats.every(x=>x.locked),'they come back locked in')
 s.command('release');s.command('exit')
 assert(run(s,60,s=>!first.seats.some(x=>x.p)),'unloaded through the exit')
 assert.equal(conductPoints(s),0)
 console.log('Operator procedure passed.')
}

// Dispatching before the all clear, and locking before everyone is seated, are written up.
{
 const s=newShift({role:'operator',hour:13,crowd:1.2})
 s.command('entry')
 run(s,60,s=>s.held.some(c=>c.loaded))
 s.command('lock')
 assert(s.conduct.some(e=>e.code==='restraintEarly'),'early lock written up')
 assert(s.held.some(c=>c.seats.some(x=>x.p&&!x.closed)),'a harness locked short reads not closed')
 s.command('release')
 run(s,120,s=>s.held.every(c=>c.loaded)&&!s.boarding&&!s.marker)
 s.command('entry');s.command('lock')
 // Push every harness home by hand and send the front car without the thumbs up.
 for(const c of s.held)for(const x of c.seats){x.bar=1;x.closed=true}
 s.setEnable(true)
 assert(s.command('dispatch',0))
 assert(s.conduct.some(e=>e.code==='noAllClear'),'dispatch without the all clear written up')
 console.log('Early lock and all-clear write-ups passed.')
}

// The player attendant: twelve checks, then the thumbs up; the operator sends the cars.
{
 const s=newShift({role:'attendant',hour:13,crowd:1.2})
 const locked=s=>s.held.length===3&&s.held.every(c=>c.loaded&&c.seats.every(x=>x.locked))&&!s.boarding
 assert(run(s,240,s=>{if(s.marker)s.decideHeight();return locked(s)}),'operator locks the groups in')
 assert(!s.checkedAll())
 // A thumbs up now is premature.
 s.handSignal('clear')
 assert(s.conduct.some(e=>e.code==='prematureClear'))
 s.signal=null
 for(const k of [0,1,2])for(let i=0;i<4;i++)assert(s.check(k,i),'position '+(k+1)+' seat '+(i+1)+' checked')
 assert(s.checkedAll())
 assert(s.handSignal('clear'))
 assert(run(s,30,s=>s.cycles>=3),'operator holds DISPATCH ENABLE and sends all three cars')
 console.log('Attendant procedure passed.')
}

// A loose article not caught is written up; one sent to the bin is not.
{
 const s=newShift({role:'attendant',hour:13,crowd:1.2,issueRate:6})
 run(s,300,s=>{if(s.marker)s.decideHeight();return s.held.length===3&&s.held.every(c=>c.loaded&&c.seats.every(x=>x.locked))&&!s.boarding&&s.held.some(c=>c.seats.some(x=>x.p?.item))})
 const all=s.held.flatMap((c,k)=>c.seats.map((x,i)=>[s.stationCars.indexOf(c),i,x]))
 const loose=all.filter(([,,x])=>x.p?.item&&!x.p.stored).length
 assert(loose>0,'a guest boards with a loose item')
 for(const [k,i,x] of all)if(!x.p?.item)s.check(k,i);else x.checked=true
 s.handSignal('clear')
 run(s,30,s=>s.cycles>=3)
 assert.equal(s.conduct.filter(e=>e.code==='missedLoose').length,loose,'each missed item written up')
 console.log('Loose-article write-up passed.')
}

// Lightning: the hold stops dispatch by the crew and unloads the station.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2,weather:'storm',day:{storm:{strikes:[200,260,330],clearAfter:1800}}})
 run(s,210)
 assert(s.weatherHold&&s.closed,'hold called')
 assert(s.radio.some(r=>r.from==='Park Ops'))
 const before=s.cycles
 run(s,600)
 assert(s.cycles-before<=3,'at most cars already cleared leave during the hold')
 assert(!s.held.some(c=>c.seats.some(x=>x.p)),'station unloaded')
 run(s,1600)
 assert(!s.weatherHold,'hold lifted after thirty minutes')
 run(s,300)
 assert(s.cycles>before+3,'operations resume')
 console.log('Weather hold passed.')
}

// A car that stops short of the drive wheels holds the lift until maintenance clears it.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2,faultRate:50})
 assert(run(s,1200,s=>s.faults.some(f=>f.id==='short'&&f.active)),'short stop happens')
 const stuck=s.cars.find(c=>c.stuck)
 assert(stuck&&stuck.sec==='drop')
 run(s,30)
 assert(!s.cars.some(c=>c.sec==='drop'&&c!==stuck),'no other car is released onto the brake run')
 assert(run(s,500,s=>!s.faults.some(f=>f.id==='short'&&f.active)),'maintenance clears it')
 assert(s.radio.some(r=>r.from==='Maint'))
 console.log('Short-stop fault passed.')
}
