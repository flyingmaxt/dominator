// Demon Drop: the cycle, the station of three load positions, the real
// console's controls, interlocks, write-ups, a weather hold and a fault.
import assert from 'node:assert/strict'
let seed=21
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const {newShift}=await import('./rides/demon-drop/shift.js')
const {geo,carPose,descentPose,station}=await import('./rides/demon-drop/sim.js')
const {conductPoints}=await import('./engine/conduct.js')
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=.05){s.tick(.05);if(each&&each(s))return true}return false}
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e

// Geometry from the published figures: 60 ft of free fall, then 33 ft more
// while levelling out; the car ends on its back and comes back upright.
{
 const ft=.3048
 assert(near(geo.fall,60*ft)&&near(geo.R,33*ft))
 const start=carPose({sec:'drop',d:0}),level=carPose({sec:'drop',d:geo.level})
 assert(near(start.y-level.y,93*ft,1e-6),'93 ft from release to level')
 assert.equal(carPose({sec:'drop',d:geo.dropLength}).tilt,Math.PI/2)
 const t=geo.transfer
 const past=carPose({sec:'right',d:t.out+t.settle})
 assert(near(past.x,geo.runEnd+geo.overrun)&&near(past.tilt,Math.PI/2),'out past the tilt section on its back')
 assert(past.x-geo.carHeight>geo.tiltTop,'whole car clear of the hinge on the end tyres')
 const top=carPose({sec:'right',d:t.out+t.settle+t.lower})
 assert(near(top.y,geo.runY)&&near(top.tilt,Math.PI/2),'descent starts lying on the end tyres')
 const mid=carPose({sec:'right',d:t.out+t.settle+t.lower+t.down/2})
 assert(near(mid.tilt,Math.PI/4)&&mid.x<geo.tiltTop&&mid.x>geo.tiltFoot,'half way down the incline at 45 degrees')
 const foot=carPose({sec:'right',d:t.total})
 assert(near(foot.y,geo.lowY)&&near(foot.tilt,0)&&near(foot.x,geo.landX),'upright on the pre-station track')
 assert(geo.landX+geo.carDepth<geo.tiltFoot,'clear of the incline foot')
 // The cabin only ever turns towards upright on the way down.
 let prev=Math.PI/2+1e-9
 for(let f=0;f<=1.0001;f+=.05){const q=carPose({sec:'right',d:t.out+t.settle+t.lower+f*t.down});assert(q.tilt<=prev+1e-9);prev=q.tilt}
 assert(geo.runEnd+geo.overrun-geo.liftX<57,'end tyres inside the published 57 m footprint')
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
  if(s.cradle>geo.lowY)assert(low.every(c=>c.x>=geo.liftX+geo.pitch-1e-6),'cradle return path clear')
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

// The player operator on the real console: the simulated attendant works the
// gates and checks; the operator releases and dispatches each car.
const ready=s=>s.held.length===3&&s.held.every(c=>c.loaded)&&!s.boarding&&!s.marker&&!s.entry&&s.held.every(c=>c.seats.every(x=>x.locked))
{
 const s=newShift({role:'operator',incidents:false,hour:13,crowd:1.2})
 assert.equal(s.held.length,3,'three cars in the load positions')
 assert(!s.command('dispatch',0),'no dispatch with an empty, open car')
 assert.equal(s.denied,1)
 assert(run(s,200,s=>s.signal==='clear'),'attendant boards three groups, checks twelve seats, gives the thumbs up')
 assert(s.checkedAll()&&ready(s))
 assert(!s.canDispatch(1),'car 1 goes first')
 // Ride stop and station stop each block dispatch; start brings it back.
 s.command('rideStop');assert(!s.canDispatch(0));s.command('rideStart')
 s.command('stationStop');assert(!s.canDispatch(0));s.command('stationStart')
 // OPERATION MODE in MANUAL blocks dispatch.
 s.command('mode');assert(!s.canDispatch(0));s.command('mode')
 assert(s.command('dispatch',0))
 const first=s.cars.find(c=>c.mode==='go')
 assert(s.command('dispatch',1)&&s.command('dispatch',2),'cars 2 and 3 on the same all clear')
 assert.equal(s.held.length,0)
 assert(run(s,200,s=>first.sec==='drop'),'the first car reaches the drop')
 // Keep the station cycling until the first group comes back.
 const cycle=s=>{
  if(s.held.includes(first)&&first.seats.some(x=>x.p?.rode))return true
  for(const k of [0,1,2]){const c=s.stationCars[k];if(c&&c.seats.some(x=>x.locked)&&!c.seats.some(x=>x.p&&!x.p.rode))s.command('release',k)}
  if(s.signal==='clear')for(const k of [0,1,2])s.command('dispatch',k)
 }
 assert(run(s,1200,cycle),'riders come back around')
 assert(first.seats.every(x=>x.locked),'they come back locked in')
 assert(!run(s,20,s=>!first.seats.some(x=>x.p)),'nobody gets off a locked car')
 s.command('release',s.stationCars.indexOf(first))
 assert(run(s,60,s=>!first.seats.some(x=>x.p)),'released, the riders leave through the exit gate')
 assert.equal(conductPoints(s),0)
 console.log('Operator procedure passed.')
}

// The emergency stop: ESTOP and the lockout both latch until EMERGENCY RESET,
// and the ride and station must be started again.
{
 const s=newShift({role:'operator',incidents:false,hour:13,crowd:1.2})
 run(s,200,s=>s.signal==='clear')
 s.command('estop')
 assert(s.tripped&&!s.rideOn&&!s.stationOn&&!s.canDispatch(0))
 assert(!s.command('reset'),'no reset with the ESTOP pushed in')
 s.command('estop');s.command('lockout')
 assert(!s.command('reset'),'no reset with the lockout on')
 s.command('lockout')
 assert(!s.command('rideStart'),'no start before reset')
 assert(s.command('reset')&&!s.tripped)
 assert(!s.canDispatch(0),'still stopped after reset')
 assert(s.command('rideStart')&&s.command('stationStart'))
 assert(s.canDispatch(0))
 // PARK RIDE ENABLE off drops control power.
 s.command('parkKey');assert(!s.run&&!s.canDispatch(0));s.command('parkKey');s.command('rideStart');s.command('stationStart')
 assert(s.canDispatch(0))
 console.log('Emergency stop, lockout and park key passed.')
}

// Dispatch needs both attendants' ENABLEs, held in their safe zones.
// Dispatching on the ENABLEs alone, before the thumbs up, is written up.
{
 const {zonePoint}=await import('./rides/demon-drop/sim.js')
 const s=newShift({role:'operator',incidents:false,hour:13,crowd:1.2})
 assert(run(s,200,s=>ready(s)&&s.held.every(c=>c.seats.every(x=>x.closed))&&s.crew.task==='check'),'loaded and locked')
 assert(!s.enableHold(0,true)||s.inZone(0),'ENABLE only in the safe zone')
 for(const side of [0,1]){Object.assign(s.crews[side],zonePoint(side));s.crews[side].goal=null}
 s.crews[0].enable=false
 assert(!s.canDispatch(0),'no dispatch without both ENABLEs')
 assert(s.enableHold(0,true)&&s.enableHold(1,true))
 s.signal=null
 assert(s.command('dispatch',0))
 assert(s.conduct.some(e=>e.code==='noAllClear'),'dispatch without the all clear written up')
 console.log('All-clear write-up passed.')
}

// The player attendant: gates, twelve checks, then the thumbs up.
{
 const s=newShift({role:'attendant',incidents:false,hour:13,crowd:1.2})
 s.gate('entry')
 assert(run(s,200,s=>{if(s.marker)s.decideHeight();return s.held.every(c=>c.loaded)&&!s.boarding&&!s.marker}),'three groups board')
 s.gate('entry')
 assert(run(s,30,s=>s.held.every(c=>c.seats.every(x=>!x.p||x.locked&&x.bar>=x.fit))),'guests pull their harnesses down')
 assert(s.held.every(c=>c.seats.filter(x=>x.p).every(x=>x.locked)),'the ratchet catches')
 assert(!s.checkedAll())
 s.handSignal('clear')
 assert(s.conduct.some(e=>e.code==='prematureClear'))
 s.signal=null
 for(const k of [0,1,2])for(let i=0;i<4;i++)assert(s.check(k,i),'car '+(k+1)+' seat '+(i+1)+' checked')
 assert(s.checkedAll()&&s.held.every(c=>c.seats.every(x=>x.closed)),'every harness down to the last click')
 assert(s.inZone(0)&&s.enableHold(0,true),'the load attendant holds ENABLE in the safe zone')
 assert(s.handSignal('clear'))
 assert(run(s,30,s=>s.cycles>=3),'the operator sends all three cars')
 console.log('Attendant procedure passed.')
}

// A loose article not caught is written up; one sent to the bin is not.
{
 const s=newShift({role:'attendant',incidents:false,hour:13,crowd:1.2,issueRate:6})
 s.gate('entry')
 run(s,300,s=>{if(s.marker)s.decideHeight();return s.held.every(c=>c.loaded)&&!s.boarding&&!s.marker})
 s.gate('entry')
 run(s,30,s=>s.held.every(c=>c.seats.every(x=>!x.p||x.locked&&x.bar>=x.fit)))
 const all=s.held.flatMap(c=>c.seats.map((x,i)=>[s.stationCars.indexOf(c),i,x]))
 const loose=all.filter(([,,x])=>x.p?.item&&!x.p.stored).length
 assert(loose>0,'a guest boards with a loose item')
 for(const [k,i,x] of all)if(!x.p?.item)s.check(k,i);else{x.checked=true;x.bar=1;x.closed=true}
 s.enableHold(0,true);s.handSignal('clear')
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
 assert(run(s,800,s=>!s.faults.some(f=>f.id==='short'&&f.active)),'maintenance clears it')
 assert(s.radio.some(r=>r.from==='Maint'))
 console.log('Short-stop fault passed.')
}

// Desk wiring and independent lamp contacts, including the two reversed rows.
{
 const {controls,lampKey}=await import('./rides/demon-drop/hardware.js')
 const {lamps}=await import('./rides/demon-drop/console.js')
 const {DemonDrop}=await import('./rides/demon-drop/sim.js')
 assert.equal(controls.length,17)
 assert.equal(new Set(controls.map(c=>c[5].toLowerCase())).size,17)
 const stops=new DemonDrop({role:'operator'})
 for(const side of [0,1])stops.attendantStop(side)
 for(const side of [1,0]){
  assert(!lamps(stops).reset.flash&&!stops.command('reset'))
  stops.attendantStop(side)
 }
 assert(lamps(stops).reset.flash&&stops.command('reset'))
 assert(!lamps(stops).reset.flash)
 assert.equal(new Set(controls.map(lampKey)).size,17)
 assert.deepEqual(controls.slice(-7).map(lampKey),['dispatch2','dispatch1','dispatch0','pv','release2','release1','release0'])
 const s=new DemonDrop({role:'attendant'})
 // Desk wiring alone: the attendants stand in their zones holding ENABLE.
 s.ai=()=>{};s.enableHold(0,true);s.enableHold(1,true)
 for(let k=0;k<3;k++)for(let i=0;i<4;i++)s.check(k,i)
 assert(lamps(s).dispatch0.flash&&!lamps(s).dispatch1.flash)
 for(const gate of ['entry','exit']){
  s.gate(gate);s.tick(.8)
  assert.equal(s.gates[gate],1)
  s.gate(gate);s.tick(.32)
  assert(s.sensed[gate]&&!s.canDispatch(0),'closing is not closed')
  s.tick(.5)
  assert(!s.sensed[gate]&&s.canDispatch(0))
 }
 assert(s.command('dispatch',0))
 assert(lamps(s).dispatch0.on&&lamps(s).dispatch1.flash&&!lamps(s).dispatch2.flash)
 assert(!s.command('release',0),'cannot release a car away from its station')
 assert(s.command('release',2))
 assert(!lamps(s).release1.on&&lamps(s).release2.on)
 s.tick(1.3)
 assert(!lamps(s).dispatch0.on&&lamps(s).release2.on)
 console.log('Desk contacts, position lamps and gate travel passed.')
}

// A lifted car stays on its cradle during a stop. A released car finishes
// descending under gravity and brakes before the powered swing can proceed.
{
 const {DemonDrop}=await import('./rides/demon-drop/sim.js')
 const s=new DemonDrop({role:'operator',cars:1})
 s.ai=()=>{};s.enableHold(0,true);s.enableHold(1,true)
 const c=s.cars[0],events=[]
 s.onEvent=name=>events.push(name)
 for(let i=0;i<4;i++)s.check(0,i)
 assert(s.command('dispatch',0))
 assert(run(s,40,()=>c.sec==='lift'&&c.d>6))
 const y=s.cradle
 assert(near(y,carPose(c).y))
 s.command('rideStop');s.tick(4)
 assert(near(s.cradle,y)&&near(carPose(c).y,y))
 s.command('rideStart')
 assert(run(s,40,()=>c.sec==='drop'))
 s.command('estop')
 assert(run(s,20,()=>c.pickup),'gravity and brakes remain effective')
 assert.equal(events.filter(x=>x==='brake').length,1)
 s.tick(3)
 assert.equal(c.sec,'drop');assert.equal(c.v,0,'powered pickup waits for restart')
 for(const k of ['estop','reset','rideStart','stationStart'])assert(s.command(k))
 assert(run(s,geo.transfer.total+10,()=>c.sec==='track'))
 assert(!s.sensed.tiltHome,'tilt section still down as the car drives off')
 assert(run(s,10,()=>s.sensed.tiltHome),'tilt section back up')
 assert(near(carPose(c).tilt,0)&&near(s.cradle,geo.lowY))
 assert.equal(events.filter(x=>x==='reverse').length,1)
 console.log('Lift stop, free fall, braking, transfer and restart passed.')
}

// Rider rig and actual Demon Drop hoop geometry agree in cabin space.
{
 const {Texture,TextureLoader,Vector3,Mesh,PlaneGeometry,MeshBasicMaterial,Raycaster}=await import('three')
 const {Person,variants,lookFor}=await import('./engine/people.js')
 const {poseRider}=await import('./engine/rider-pose.js')
 const {cabinHarness,cabinKit,riderBody}=await import('./rides/demon-drop/cabin.js')
 const {seatZ}=await import('./rides/demon-drop/sim.js')
 TextureLoader.prototype.load=()=>new Texture()
 const kit=cabinKit({canvasTex:()=>new Texture(),label:()=>new Mesh(new PlaneGeometry(),new MeshBasicMaterial()),seatZ,seatX:.36,W:1.66,CAR_D:geo.carDepth,CAR_H:2.42})
 const {arm}=kit(0).seats[0]
 arm.removeFromParent()
 const V=(...v)=>new Vector3(...v)
 for(const [i,v] of variants.entries()){
  if(v.role!=='guest')continue
  const p={oversize:v.big},ticket=Array.from({length:60},(_,j)=>j).find(j=>lookFor(j,p)===i)
  const f=new Person(i)
  for(const turn of [0,-.045,-.16]){
   arm.rotation.x=turn;arm.updateMatrixWorld(true)
   poseRider(f,{harness:cabinHarness,walk:0,slot:{bar:1},turn,t:4,ticket,p,lean:.02})
   const full=f.mesh.geometry,cut=riderBody(f)
   assert(cut.index.count<full.index.count&&full===f.mesh.geometry,'first-person cut leaves the full mesh intact')
   const bones=new Set()
   for(const j of cut.index.array)bones.add(f.mesh.skeleton.bones[cut.attributes.skinIndex.getX(j)].name)
   assert(!bones.has('head')&&!bones.has('neck')&&bones.has('hand.L')&&bones.has('hand.R')&&bones.has('thigh.L')&&bones.has('thigh.R'))
   f.root.updateMatrixWorld(true)
   for(const [side,d] of [['L',1],['R',-1]]){
    const grip=cabinHarness.gripCentre(d).applyMatrix4(arm.matrixWorld)
    const hand=f.gripPoint(side).add(f.root.position)
    assert(hand.distanceTo(grip)<.002,'grip contact '+i+' '+side+' '+turn+' '+hand.distanceTo(grip))
    const ray=new Raycaster(hand.clone().add(V(.09*d,0,0)),V(-d,0,0))
    const hit=ray.intersectObject(arm,true)[0]
    assert(hit&&near(hit.distance,.065,.002),'grip surface at the hand')
   }
  }
 }
 console.log('Demon Drop rider grips passed at three restraint angles.')
}

// A partial last group must actually make it back past the empty vehicles.
{
 const s=newShift({role:'staff',hour:21,crowd:1,issueRate:0,day:{closeHour:21.00075}})
 run(s,5)
 const last=s.line.people.length+s.line.overflow.length
 assert(last>0&&last<4)
 s.binItems.push({id:-10,item:'hat'})
 assert(run(s,700,s=>s.closed),'crew cycles empty cars to bring the last group back')
 assert.equal(s.riders,last)
 assert.equal(s.binItems.length,0)
 assert.deepEqual(s.lostFound,[{id:-10,item:'hat'}])
 assert(s.cars.every(c=>c.seats.every(x=>!x.p)))
 assert.equal(conductPoints(s),0)
 console.log('Closing with a partial group and empty cars passed.')
}

// Opening: six empty test cycles before the entry gates open to guests.
{
 const s=newShift({role:'staff',hour:9.6,crowd:1})
 assert.equal(s.testsLeft,6)
 let boardedEarly=0,t=0
 while(s.testsLeft&&t<900){if(s.cars.some(c=>c.seats.some(x=>x.p)))boardedEarly++;s.tick(.05);t+=.05}
 assert.equal(s.testsLeft,0,'test cycles finish: '+s.testsLeft+' left after '+Math.round(t)+' s')
 assert.equal(s.tested.size,6,'six distinct vehicles passed opening checks')
 for(const id of s.tested)assert.deepEqual(s.testSeats.get(id),[true,true,true,true])
 assert.equal(boardedEarly,0,'no guest boards during test cycles')
 run(s,600)
 assert(s.riders>0,'guests ride after the test cycles')
 assert.equal(conductPoints(s),0)
 console.log('Opening test cycles passed ·',Math.round(t),'s for six empty cycles ·',s.riders,'riders in the next 10 min.')
}

// Both guide packs should remain on the same continuous rail. Check the
// actual wheel centreline at both straight-to-curve joins, not just the floor.
{
 const {guides}=await import('./rides/demon-drop/motion.js')
 const radius=geo.R+guides.offset
 // The descent: the car rests on the runout, the lowered incline or the
 // lower track at every point, moving smoothly and only ever towards upright.
 const surface=x=>x>=geo.tiltTop?geo.runY-geo.backDrop:x<=geo.tiltFoot?geo.lowY:geo.lowY+(x-geo.tiltFoot)*geo.tiltRise/(geo.tiltTop-geo.tiltFoot)
 const hull=[]
 for(let k=0;k<=120;k++)hull.push([-geo.backDrop,geo.carHeight*k/120])
 for(let k=0;k<=100;k++)hull.push([-geo.backDrop+(geo.carDepth+geo.backDrop)*k/100,0])
 let error=0,last=descentPose(0),gap=0
 for(let i=0;i<=1000;i++){
  const p=carPose({sec:'drop',d:geo.fall-1+(geo.level-geo.fall+2)*i/1000})
  for(const y of [guides.lower,guides.upper]){
   const x0=p.x-guides.offset*Math.cos(p.tilt)-y*Math.sin(p.tilt)-geo.runStart
   const y0=p.y-guides.offset*Math.sin(p.tilt)+y*Math.cos(p.tilt)-geo.runY-geo.R
   error=Math.max(error,Math.abs(Math.hypot(Math.min(0,x0),Math.min(0,y0))-radius))
  }
  const q=descentPose(i/1000),c=Math.cos(q.tilt),s=Math.sin(q.tilt)
  let low=Infinity
  for(const [hx,hy] of hull)low=Math.min(low,q.y+hx*s+hy*c-surface(q.x+hx*c-hy*s))
  assert(low>-1e-6,'the cabin does not pass through the track: '+low)
  gap=Math.max(gap,low)
  assert(q.x<=last.x&&q.tilt<=last.tilt+1e-12&&q.y>=geo.lowY-1e-6)
  assert(Math.hypot(q.x-last.x,q.y-last.y)<.02,'continuous transfer')
  if(i/1000>=geo.setDown)assert(near(q.y,geo.lowY),'one touchdown on the lower track')
  last=q
 }
 assert(error<.0001,'roller departure '+error)
 assert(gap<1e-6,'resting on the track throughout the descent: '+gap)
 console.log('Rail contact and guided return passed. Maximum guide error '+(error*1000).toFixed(4)+' mm.')
}
{
 const {DemonDrop}=await import('./rides/demon-drop/sim.js')
 const s=new DemonDrop({cars:1})
 s.ai=()=>{}
 const c=s.cars[0]
 for(let i=0;i<4;i++)s.check(0,i)
 for(let i=0;i<2;i++)s.enableHold(i,true)
 s.signal='clear';s.enableHold(1,false)
 assert(!s.signal&&!s.canDispatch(0))
 s.enableHold(1,true)
 assert(s.command('dispatch',0))
 assert(run(s,50,()=>c.sec==='right'&&c.d>7.4))
 s.command('rideStop');const angle=s.tilt
 s.tick(4);assert.equal(s.tilt,angle)
 s.command('stationStop');s.command('rideStart')
 assert(run(s,10,()=>c.sec==='track'))
 s.tick(7);assert(near(s.tilt,1),'occupied frame stays down while station stopped')
 s.command('stationStart')
 assert(run(s,10,()=>s.sensed.tiltHome))
 assert(c.x+geo.carDepth<geo.landX)
 const trace=phase=>s.traces.find(x=>x.phase===phase).t
 assert.deepEqual(s.traces.filter(x=>['tilt','setDown','land','clear'].includes(x.phase)).map(x=>x.phase),
  ['tilt','setDown','land','clear'],'one touchdown, then release, then empty return')
 assert(near(trace('land')-trace('setDown'),(1-geo.setDown)*geo.transfer.down,.025))
 assert(near(trace('pullout')-trace('release'),1.95,.04))
 s.setPower(false);assert(!s.canReset&&!s.rideRun&&!s.stationRun)
 s.setPower(true);assert(s.canReset&&!s.rideRun&&!s.stationRun)
 console.log('Release time, travel interruption, station isolation, empty return and power loss passed.')
}
{
 const {DemonDrop}=await import('./rides/demon-drop/sim.js')
 const s=new DemonDrop({role:'attendant'})
 s.ai=()=>{}
 const c=s.cars[0],x=c.seats[3]
 Object.assign(x,{p:{id:17,noFit:true,fear:0},sit:1,bar:.8,fit:.8,locked:true})
 s.check(0,3)
 assert(!x.closed&&!s.resolveGuest('assist')&&s.incident)
 assert(s.resolveGuest('unload')&&s.command('release',0))
 s.gate('exit');s.tick(11)
 assert(!x.p&&!s.incident&&s.riderStats.removed===1)
 s.gate('exit');s.tick(1)
 Object.assign(x,{p:{id:18,latePhone:true,fear:0},sit:1,bar:1,fit:1,closed:true,locked:true,checked:true})
 s.signal='clear';s.enableHold(0,true);s.tick(.1)
 assert(!x.checked&&s.signal==='stop'&&!s.crews[0].enable)
 assert(s.resolveGuest('assist'));s.check(0,3)
 assert(x.checked&&x.p.stored&&s.binItems[0].id===18)
 x.p.obstruction=true;x.bar=x.fit=.8;x.closed=false;s.check(0,3)
 assert(s.resolveGuest('assist'));s.tick(1);s.check(0,3)
 assert(x.closed&&x.checked)
 console.log('Fit refusal, respectful exit, late phone, owner bin and obstruction recheck passed.')
}
{
 const {DemonDrop}=await import('./rides/demon-drop/sim.js')
 const s=new DemonDrop({cars:1})
 s.ai=()=>{};s.manualService=true
 s.check(0,1)
 s.raise('prox',{car:0,seat:1});s.raise('gate')
 assert(!s.sensed.closed[0][1]&&s.sensed.entry&&s.sensed.exit)
 s.command('ack');assert(s.faults.every(f=>f.ack===0&&f.active))
 s.tick(110);assert.equal(s.tech.phase,'Inspect')
 assert(!s.repair('lift')&&!s.repair('prox'))
 s.tick(16);assert(s.repair('prox'))
 s.tick(69);assert(s.sensed.closed[0][1]&&s.faults[0].cleared&&s.tech.f.id==='gate')
 s.tech.manual=s.manualService=false
 s.tick(200);assert(!s.tech&&s.proofPending)
 s.raise('prox',{car:0,seat:1})
 assert(run(s,110,()=>s.tech?.phase==='Waiting for parts'))
 s.tick(200);assert(!s.tech)
 for(const key of ['home','tilt','tyre','lift']){
  s.raise(key);assert(s.blocked(key))
  if(key==='home')assert(!s.sensed.tiltHome)
  s.tick(230);assert(!s.blocked(key))
 }
 console.log('Overlapping faults, diagnosis, stock delay, individual acknowledgements and verification passed.')
}
{
 const original=seed
 const replay=dt=>{
  seed=original
  const s=newShift({role:'staff',crowd:1.4,weather:'rain'})
  for(let i=0;i<160/dt;i++)s.tick(dt)
  return [s.cycles,s.riders,s.traces]
 }
 const a=replay(1/30)
 assert(a[2].length>6)
 assert.deepEqual(a,replay(1/120));assert.deepEqual(a,replay(.4))
 console.log('Identical rain-shift trace at 30 Hz, 120 Hz and accelerated playback.')
}

{
 const s=newShift({role:'operator',hour:11,incidents:false})
 assert(run(s,200,()=>s.signal==='clear'))
 assert(s.repeatSignal(1)&&!s.signal&&s.crews[0].signal==='clear')
 assert(run(s,4,()=>s.signal==='clear'))
 s.handSignal('stop',0)
 assert(!s.repeatSignal(0)&&s.signal==='stop')
 s.proving=s.cars[1];s.proofPending=true
 s.raise('gate',{gate:'exit'})
 assert.equal(s.proving,null)
 assert(s.sensed.exit&&!s.sensed.entry)
 console.log('Repeated signals, stop priority, interrupted proof and independent gate contacts passed.')
}

// Kinetic energy is dissipated by engaged jaw pairs and drag. A short
// stop occurs upstream of pickup without snapping to a fault coordinate.
{
 const {brakeRun,slow}=await import('./rides/demon-drop/brakes.js')
 const {descent}=await import('./rides/demon-drop/motion.js')
 const path=descent(geo)
 function stop(mass,wet=false,clamp=1){
  const c={mass,d:0,v:0,brakeWork:0,clamp}
  while(c.d<geo.fall+geo.curve+geo.brakeFrom-geo.runStart)path.coast(c,1/60)
  const pairs=brakeRun(geo),energy=.5*mass*c.v**2
  let x=path.pose(c.d).x
  for(let i=0;c.v&&i<300;i++)x=slow(c,pairs,x,1/60,wet)
  assert.equal(c.v,0)
  assert(c.brakeWork>.9*energy&&c.brakeWork<energy)
  assert(near(pairs.reduce((a,p)=>a+p.work,0),c.brakeWork,.0001))
  assert(pairs.every(p=>p.work>0&&p.heat>0))
  return x
 }
 const light=stop(1270),loaded=stop(1670)
 assert(stop(1450,false,1.064)<light-1)
 assert(light<loaded&&loaded<stop(1670,true)&&stop(1670,true)<geo.runEnd)
 console.log('Brake work, load, wet contact and short stops passed.')
}
{
 const s=newShift({role:'attendant',hour:11,issueRate:0})
 s.gate('entry')
 assert(run(s,180,()=>s.boarding))
 s.gate('entry');s.tick(8)
 const x=s.cars[0].seats[0]
 assert(x.inbound.d<=x.inbound.gate-.42+1e-6&&x.sit<.72)
 s.gate('entry')
 assert(run(s,20,()=>x.inbound.d>x.inbound.gate))
 s.gate('entry');s.tick(.1)
 assert.equal(s.gates.entry,1)
 s.tick(4)
 assert.equal(s.gates.entry,0)
 const m=newShift({role:'attendant',issueRate:20})
 m.gate('entry')
 assert(run(m,180,()=>m.marker))
 assert.equal(m.decideHeight('measure'),false)
 m.gate('entry')
 assert(run(m,20,()=>m.marker?.at!=null))
 const guest=m.marker.p
 assert(m.decideHeight('measure')&&m.marker.measured&&m.decideHeight('refuse'))
 assert(!m.marker&&m.departures.some(d=>d.p===guest&&d.refused))
 console.log('Gate sweep, platform hold, measurement and walk-away passed.')
}
{
 const {DemonDrop}=await import('./rides/demon-drop/sim.js')
 const s=new DemonDrop({cars:1})
 s.ai=()=>{}
 const [x,y]=s.cars[0].seats
 for(const [i,seat] of [x,y].entries()){
  Object.assign(seat,{p:{id:i,cooperation:.9,item:'phone',fear:0,noFit:!!i},sit:1,fit:.88,bar:.88,locked:true})
 }
 assert(s.announce('items'));s.tick(4)
 assert(x.p.stored&&!x.checked)
 assert(s.announce('bars'));s.tick(4)
 assert(x.closed&&!x.checked&&!y.closed&&!y.checked)
 for(const role of ['attendant','operator']){
  const shift=newShift({role})
  shift.attendantStop(0);shift.tick(9);assert(shift.tripped)
  shift.attendantStop(0);shift.tick(3);assert(shift.tripped)
  shift.tick(12)
  assert.equal(shift.rideRun&&shift.stationRun,role==='attendant')
 }
 console.log('PA responses, fit and proof independence, restart responsibilities passed.')
}
{
 const {locate,nextTicket}=await import('./rides/demon-drop/passenger.js')
 const s=newShift({role:'staff',hour:11,issueRate:0})
 assert(run(s,120,()=>s.line.people.length))
 const ticket=nextTicket(s),phases=new Set(),cars=new Set()
 assert(run(s,450,()=>{
  const pos=locate(s,ticket)
  assert.equal(pos.p,ticket)
  phases.add(pos.phase)
  if(pos.c)cars.add(pos.c.id)
  else assert(Number.isFinite(pos.at.x+pos.at.z))
  return pos.phase==='Midway'
 }))
 assert.deepEqual([...phases],['Queue','At the gate','Boarding','Seated','Riding','Unloading','Exit','Midway'])
 assert.equal(cars.size,1)
 console.log('Continuous passenger identity from queue to midway passed.')
}

// The same goals are used by the 3D platform and the attendant seat list.
{
 const s=newShift({role:'attendant',hour:11})
 assert(s.enableHold(0,true))
 s.attendTo(0,{k:1,i:2})
 assert(run(s,12,()=>s.crew.goal===null))
 assert(s.stationCars[1].seats[2].checked&&!s.crew.enable)
 assert(!s.enableHold(0,true))
 s.attendTo(0,'zone')
 assert(run(s,12,()=>s.crew.goal===null))
 assert(s.inZone(0)&&s.crew.seat===-1&&s.crew.slot===-1&&s.enableHold(0,true))
 console.log('Attendant walk, seat contact and safe-zone return passed.')
}

// Returned riders stay locked in until all three cars are stopped in the
// station; then every car releases at once.
{
 const s=newShift({role:'staff',hour:11,crowd:1,issueRate:0,incidents:false})
 let autos=0,split=0,early=0
 for(let t=0;t<900;t+=.05){
  s.tick(.05)
  const st=s.stationCars
  const back=s.held.filter(c=>c.seats.some(x=>x.p?.rode))
  const lockedBack=back.filter(c=>c.seats.some(x=>x.p?.rode&&x.locked))
  if(lockedBack.length&&lockedBack.length<back.length)split++
  if(back.some(c=>c.seats.some(x=>x.p?.rode&&!x.locked))&&![0,1,2].every(k=>st[k]))early++
 }
 autos=s.history.filter(e=>e.message==='RESTRAINTS AUTO RELEASE').length
 assert(autos>0,'automatic release recorded')
 assert.equal(split,0,'no returned car opens while another is still locked')
 assert.equal(early,0,'no returned car opens before all three are in')
 assert(s.riders>20,'the ride keeps running: '+s.riders)
 console.log('Automatic restraint release passed ·',s.riders,'riders in 15 min.')
}


// Groups walk from the queue head to their car's entry gate and wait there
// behind the gate; each car boards only the group standing at its own gate.
{
 const {rowSpot}=await import('./rides/demon-drop/platform.js')
 const {geo,station}=await import('./rides/demon-drop/sim.js')
 const s=newShift({role:'staff',hour:12,crowd:1.2,incidents:false})
 let boarded=0,wrong=0,early=0,waited=0,prev=[null,null,null]
 const seen=new Map(s.cars.map(c=>[c,c.seats.map(x=>x.p)]))
 for(let t=0;t<900;t+=.05){
  s.tick(.05)
  s.stationCars.forEach((c,k)=>{
   if(!c)return
   c.seats.forEach((x,i)=>{
    if(!x.p||seen.get(c)[i]===x.p||x.p.rode)return
    boarded++
    const r=prev[k],g=r?.guests.find(g=>g.p===x.p)
    if(!g)wrong++
    else if(g.length-g.d>.1)early++  // one tick of walking at most
   })
  })
  for(const c of s.cars)seen.set(c,c.seats.map(x=>x.p))
  // Guests standing still at a closed gate, in their place in the row.
  s.rows.forEach((r,k)=>{if(r&&s.rowReady(k)&&!s.entry)r.guests.forEach((g,j)=>{
   const at=g.r.at(g.r.d),[sx,sz]=rowSpot(geo.slots[k]+station.aisle,j,station.fence)
   assert(Math.hypot(at.x-sx,at.z-sz)<1e-6,'standing in place in the row');waited++})})
  prev=s.rows.map(r=>r&&{guests:r.guests.map(g=>({p:g.p,d:g.r.d,length:g.r.length}))})
 }
 assert(boarded>60,'guests boarded: '+boarded)
 assert(waited>0,'groups wait at closed gates')
 assert.equal(wrong,0,'every guest boards from their own gate');assert.equal(early,0,'nobody boards before reaching the gate')
 assert.equal(conductPoints(s),0)
 console.log('Gate rows passed ·',boarded,'guests boarded from their gates in 15 min.')
}

// Platform gates stay shut while any car is still rolling into a load
// position; the player attendant who opens one then gets a write-up.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2,incidents:false})
 let bad=0,checked=0
 const was={entry:false,exit:false}
 for(let t=0;t<1200;t+=.05){
  s.tick(.05)
  for(const k of ['entry','exit']){if(s[k]&&!was[k]&&s.arriving)bad++;was[k]=s[k]}
  if(s.arriving)checked++
 }
 assert(checked>0);assert.equal(bad,0,'gates opened while a car was arriving')
 const a=newShift({role:'attendant',hour:13,crowd:1.2,incidents:false})
 const incoming=a.cars.find(c=>c.mode!=='held');incoming.mode='return';incoming.target=2
 assert(a.arriving)
 a.gate('entry')
 assert(a.conduct.some(e=>e.code==='gateMoving'),'write-up for opening on a moving car')
 console.log('Gates held until the train is in passed.')
}

// A harness pushed down a click is routine: no issue, so no closed fist.
// A loose article taken to the bin is an issue.
{
 const s=newShift({role:'attendant',hour:13,incidents:false})
 const c=s.stationCars[0],x=c.seats[2],y=c.seats[3]
 Object.assign(x,{p:{id:901,fear:0},sit:1,fit:1,bar:.9,locked:true})
 Object.assign(y,{p:{id:902,fear:0,item:'phone'},sit:1,fit:1,bar:1,locked:true})
 assert.equal(s.check(0,2),'Harness pushed down to the last click')
 assert(!x.issue&&x.checked&&x.bar===1)
 assert(!s.handSignal('fist',0),'no fist for a routine push')
 s.check(0,3);assert(y.issue&&y.p.stored)
 assert(s.handSignal('fist',0)!==false,'fist after a loose article')
 console.log('Routine harness push without a fist passed.')
}

// No radio between the booth and the platform: only hand signals. The phone
// log (radio) carries maintenance, Park Ops and supervisor calls only.
{
 const allowed=new Set(['Maint','Park Ops','Lead','Scenario'])
 for(const settings of [{faultRate:3},{weather:'storm'},{crowd:1.4}]){
  const s=newShift({role:'staff',hour:13,...settings})
  for(let t=0;t<1500;t+=.1){
   s.tick(.1)
   if(s.held.length&&s.crews[0].signal==='clear'&&Math.random()<.002)s.repeatSignal(0)
  }
  s.handover()
  const bad=s.radio.filter(r=>!allowed.has(r.from))
  assert.equal(bad.length,0,'booth or platform call on the phone: '+JSON.stringify(bad[0]))
 }
 console.log('No booth-platform radio passed.')
}

// The PLC alarm list shows sensed signals only. Wind is measured on the
// tower and may alarm; lightning comes from Park Ops by phone and never does.
{
 const s=newShift({role:'staff',hour:13,weather:'storm'})
 let held=false
 for(let t=0;t<2400;t+=.1){s.tick(.1);held||=!!s.weatherHold}
 assert(held,'the storm caused a weather hold')
 assert(s.radio.some(r=>r.from==='Park Ops'))
 for(const f of s.faults)assert(!/lightning|storm|strike|thunder/i.test(f.id+' '+f.text),'lightning on the HMI: '+f.text)
 console.log('No lightning on the PLC passed.')
}

// Nobody stands in a car's path while it moves through the station.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2})
 let bad=0,moving=0
 for(let t=0;t<1500;t+=.05){
  s.tick(.05)
  for(const c of s.cars){
   if(c.sec!=='track'||c.v<.02)continue
   moving++
   for(const k of s.crews)if(Math.abs(k.z)<station.pit+.3&&k.x>c.x-.6&&k.x<c.x+geo.carDepth+.6)bad++
  }
 }
 assert(moving>0);assert.equal(bad,0,'crew in the path of a moving car')
 console.log('Crew clear of moving cars passed.')
}

// A fault leaves the returning train short: its last car stops in the
// brakes while the station is empty. The operator releases the two cars
// already in by hand rather than keep the riders locked in until the third
// car is recovered.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2,incidents:false})
 let third=null,released=0,sawHeldUp=false
 for(let t=0;t<900&&!released;t+=.05){
  s.tick(.05)
  if(!third&&s.cycles>=6&&!s.held.length&&s.cars.filter(c=>c.mode==='return'&&c.seats.some(x=>x.p)).length===2){
   third=s.cars.find(c=>c.sec==='drop'&&c.seats.some(x=>x.p))
   if(third)s.forceShort=true
  }
  if(third&&s.heldUp)sawHeldUp=true
  if(sawHeldUp&&s.held.length===2&&s.held.every(c=>c.seats.every(x=>!x.p||!x.locked)))released=s.time
 }
 assert(third,'a loaded train came round');assert(sawHeldUp,'the train came back short');assert(released,'both cars released by hand')
 assert(third.mode!=='held'&&s.faults.some(f=>f.active&&f.id==='short'),'the third car is still held up')
 assert(s.history.some(e=>/^CAR \d RESTRAINT RELEASE$/.test(e.message)))
 assert.equal(conductPoints(s),0)
 console.log('Manual release of a short train passed.')
}
