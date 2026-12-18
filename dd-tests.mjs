// Demon Drop: the cycle, the published speed, the station procedure from
// both posts, interlocks, write-ups, a weather hold and a fault.
import assert from 'node:assert/strict'
let seed=21
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {newShift}=await import('./rides/demon-drop/shift.js')
const {geo,carPose}=await import('./rides/demon-drop/sim.js')
const {conductPoints}=await import('./engine/conduct.js')
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=.05){s.tick(.05);if(each&&each(s))return true}return false}

// Geometry: the drop path ends on the brake run, lying on the back.
assert.equal(carPose({sec:'drop',d:geo.dropLength}).tilt,Math.PI/2)
assert(Math.abs(carPose({sec:'right',d:1}).y-geo.lowY)<1e-9)

// The simulated crew alone: cycles flow, nobody waits on a stuck car.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2})
 let peak=0
 run(s,1800,s=>{for(const c of s.cars)peak=Math.max(peak,c.v)})
 const mph=peak*2.237
 assert(mph>52&&mph<58,'peak speed near the published 55 mph: '+mph.toFixed(1))
 assert(s.cycles>=30,'the crew keeps cycling: '+s.cycles)
 const pace=s.stats.busyIntervals.reduce((a,b)=>a+b,0)/s.stats.busyIntervals.length
 assert(pace>30&&pace<60,'dispatch interval '+pace.toFixed(0)+' s')
 assert.equal(conductPoints(s),0,'the simulated crew earns no write-ups')
 // Never two cars in one section.
 for(const sec of ['station','transfer','lift','top','drop','right'])assert(s.cars.filter(c=>c.sec===sec).length<=1)
 console.log('Crew-run Demon Drop passed ·',s.cycles,'cycles in 30 min ·',Math.round(pace),'s between full-line dispatches · peak',mph.toFixed(1),'mph')
}

// The player operator: every step from the console, with the simulated attendant.
{
 const s=newShift({role:'operator',hour:13,crowd:1.2})
 assert(!s.command('dispatch'),'no dispatch with an empty, unlocked car')
 assert.equal(s.denied,1)
 s.command('entry')
 assert(run(s,120,s=>s.station.loaded&&!s.boarding&&!s.marker),'group boards')
 s.command('entry')
 s.command('lock')
 assert(!s.canDispatch(),'no dispatch before the crew gives ENABLE')
 assert(run(s,60,s=>s.enable),'attendant checks four seats and holds ENABLE')
 assert(s.checkedAll())
 assert(s.command('dispatch'))
 const first=s.cars.find(c=>c.sec==='transfer')
 assert(run(s,120,s=>first.sec==='drop'),'car reaches the drop')
 // The other five cars come round first: load and send each one.
 const cycle=s=>{
  const st=s.station;if(!st)return
  const riders=st.seats.filter(x=>x.p)
  if(st===first&&riders.length)return true
  if(!riders.length&&!s.entry)s.command('entry')
  if(st.loaded&&!s.boarding&&!s.marker&&s.entry)s.command('entry')
  if(st.loaded&&!s.boarding&&!s.entry&&riders.every(x=>x.bar>=1)&&st.seats.some(x=>!x.locked))s.command('lock')
  if(s.canDispatch())s.command('dispatch')
 }
 assert(run(s,900,cycle),'riders come back around')
 assert(s.station.seats.every(x=>x.locked),'they come back locked in')
 s.command('release');s.command('exit')
 assert(run(s,60,s=>!s.station.seats.some(x=>x.p)),'unloaded through the exit')
 assert.equal(conductPoints(s),0)
 console.log('Operator procedure passed.')
}

// Locking before everyone is seated is written up.
{
 const s=newShift({role:'operator',hour:13,crowd:1.2})
 s.command('entry')
 run(s,60,s=>s.station.loaded)
 s.command('lock')
 assert(s.conduct.some(e=>e.code==='restraintEarly'),'early lock written up')
 assert(s.station.seats.some(x=>x.p&&!x.closed),'a harness locked short reads not closed')
 s.command('release')
 run(s,60,s=>!s.boarding&&!s.marker)
 s.command('entry');s.command('lock')
 assert(run(s,60,s=>s.enable),'relocked and checked')
 console.log('Early lock write-up passed.')
}

// The player attendant: checks, signals and ENABLE, with the simulated operator.
{
 const s=newShift({role:'attendant',hour:13,crowd:1.2})
 let held=false
 const step=()=>{s.setEnable(held&&s.signal!=='stop')}
 assert(run(s,180,s=>{step();if(s.marker)s.decideHeight();return s.station.seats.every(x=>x.locked)&&s.station.loaded&&!s.boarding}),'operator locks the group in')
 assert(!s.checkedAll())
 // A thumbs up now is premature.
 s.handSignal('clear')
 assert(s.conduct.some(e=>e.code==='prematureClear'))
 for(let i=0;i<4;i++)assert(s.check(i),'seat '+(i+1)+' checked')
 assert(s.checkedAll())
 held=true
 assert(run(s,30,s=>{step();return s.cycles>0}),'operator dispatches on ENABLE')
 console.log('Attendant procedure passed.')
}

// A loose article not caught is written up; one sent to the bin is not.
{
 const s=newShift({role:'attendant',hour:13,crowd:1.2,issueRate:6})
 run(s,240,s=>{if(s.marker)s.decideHeight();return s.station.seats.every(x=>x.locked)&&s.station.loaded&&!s.boarding&&s.station.seats.some(x=>x.p?.item)})
 const loose=s.station.seats.filter(x=>x.p?.item&&!x.p.stored).length
 assert(loose>0,'a guest boards with a loose item')
 for(let i=0;i<4;i++)if(!s.station.seats[i].p?.item)s.check(i)
 s.handSignal('clear')
 run(s,30,s=>{s.setEnable(true);return s.cycles>0})
 assert(s.conduct.filter(e=>e.code==='missedLoose').length===loose,'each missed item written up')
 console.log('Loose-article write-up passed.')
}

// Lightning: the hold stops dispatch by the crew and unloads a loaded car.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2,weather:'storm',day:{storm:{strikes:[200,260,330],clearAfter:1800}}})
 run(s,210)
 assert(s.weatherHold&&s.closed,'hold called')
 assert(s.radio.some(r=>r.from==='Park Ops'))
 const before=s.cycles
 run(s,600)
 assert(s.cycles-before<=1,'at most the car already committed leaves during the hold')
 assert(!s.station||!s.station.seats.some(x=>x.p),'station unloaded')
 run(s,1600)
 assert(!s.weatherHold,'hold lifted after thirty minutes')
 run(s,300)
 assert(s.cycles>before+1,'operations resume')
 console.log('Weather hold passed.')
}

// A car that stops short of the drive wheels holds the ride until maintenance pushes it on.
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
