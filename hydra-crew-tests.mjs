// Hydra: evacuations on the lift and the brake run, opening from dark
// cabinets and closing by the crew, and where the crew walks. An argument
// runs one part: evac, day or walk.
import assert from 'node:assert/strict'
let seed=23
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/hydra/track.js')
const {newShift}=await import('./rides/hydra/shift.js')
const {station}=await import('./rides/hydra/platform.js')
const {cars}=await import('./rides/hydra/walk.js')
const {footAt}=await import('./rides/hydra/evac.js')
const dt=.05,calm={faultRate:0,issueRate:0},only=process.argv[2]
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);if(each&&each(s)){s.events.length=0;return true}s.events.length=0}return false}

// ---- Front row first, a board under every row before it is let out, every
// emptied row closed and belted, and everybody accounted for.
if(!only||only==='evac')for(const [practice,sd] of [['lift',5],['brakes',6]]){
 const s=newShift({role:'staff',hour:13,...calm,practice,seed:sd}),off=[];let n=0,site=null,big=0,feet=0
 assert(run(s,2600,s=>{
  const e=s.evac;if(!e)return n>0
  n=e.n;site=e.site
  e.rows.forEach((r,i)=>{if(r==='open'&&!off.includes(i)){off.push(i);assert.equal(e.board,i,'no board under row '+(i+1));assert(e.strap,'rear car strapped first');assert(s.evacLocked,'locked out first')}})
  const t=s.evacTrain;if(t)assert.equal(t.v,0)
  for(const w of e.file)if(!w.done){const y=footAt(w.x,w.z);if(w.walkway)feet=Math.max(feet,Math.abs(w.y-y));const l=w.lastAt;if(l)big=Math.max(big,Math.hypot(w.x-l[0],w.z-l[1],w.y-l[2]));w.lastAt=[w.x,w.z,w.y]}
  return false
 }),practice+' evacuation finishes')
 assert.equal(site,practice);assert.deepEqual(off,[...off].sort((a,b)=>a-b),'front row first');assert.equal(off.length,8)
 assert.equal(s.evacuated,n);assert(n>=28);assert(big<.35,'nobody jumps '+big);assert(feet<.02,'feet on the floor '+feet)
 assert(run(s,900,s=>s.trains.some(t=>t.phase==='depart')),'back in operation')
}
// ---- The day: dark cabinets to the first guests, and put away at night.
if(!only||only==='day'){
 const s=newShift({role:'staff',hour:9,...calm,seed:7,day:{openHour:10}})
 assert.equal(s.trains[1].phase,'storage');assert(!s.desk.power&&!s.supply.main)
 assert(run(s,2700,s=>s.opened),'opened: '+s.openingList.filter(k=>!k.done).map(k=>k.id));assert(s.tableHome&&!s.stored)
 assert(run(s,1500,s=>s.trains.some(t=>t.seats.some(x=>x.p))),'guests ride')
 s.closing=true
 const q=newShift({role:'staff',hour:20.9,...calm,seed:9,crowd:.3,day:{openHour:10,closeHour:21}})
 assert(run(q,3400,q=>q.shut),'put away '+(q.shutdown?q.closingList.filter(k=>!k.done).map(k=>k.id):'not at rest'))
 assert(q.stored&&q.tableHome&&!q.desk.power&&!q.supply.main&&q.floor>.995)
 assert(q.stationTrain.seats.every(x=>x.lock&&x.buckled))
}
// ---- Attendants never stand in a car, on the rails of a moving train or
// off the platform; two work the train, or three.
if(!only||only==='walk')for(const attendants of [2,3]){
 const s=newShift({role:'staff',hour:13,faultRate:0,issueRate:1,seed:11,attendants});let deep=0,off=0,near=0
 run(s,900,s=>{
  const cs=cars(s)
  s.crews.forEach(c=>{
   if(c.action||s.evac)return
   for(const q of cs)if(Math.abs((c.y??T.P)-q.y)<1.5)deep=Math.max(deep,Math.min(c.x-q.x-T.carBox.back,q.x+T.carBox.front-c.x,T.carBox.side-Math.abs(c.z)))
   if(c.x<station.rear||c.x>station.front||c.z<station.gateZ||c.z>6.5)off++
   if(Math.abs(c.z)<T.carBox.side+.1&&(s.floor<.99||s.stationTrain?.v||!s.stationTrain)&&s.trains.some(t=>['depart','advance'].includes(t.phase)))near++
  })
 })
 assert(deep<.05,'inside a car by '+deep);assert.equal(off,0);assert.equal(near,0,'on the edge of a moving train')
 assert(s.cycles>=5,'trains '+s.cycles)
}
console.log('Hydra crew tests passed'+(only?' · '+only:''))
