// Possessed: track geometry from the published figures, the launch program
// against the POV timing, and the station operations.
import assert from 'node:assert/strict'
let seed=17
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/possessed/track.js')
const L=await import('./rides/possessed/launch.js')
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e

// Track: 629.9 ft long, 185 ft high, both spikes vertical, the front spike
// twisted, the rear straight.
{
 const {geo,frame,height,slope,LENGTH,HEIGHT}=T
 assert(near(2*geo.half,629.9*.3048,.01)&&near(T.ends[1]-T.ends[0],629.9*.3048,.02),'629.9 ft of track')
 let top=0;for(let s=0;s<=geo.half;s+=.05)top=Math.max(top,height(s))
 assert(top<HEIGHT&&top>HEIGHT-1,'rails top out just under 185 ft')
 assert(near(height(geo.half),height(-geo.half),1e-9),'both spikes the same height')
 for(const [side,sg] of [[geo.front,1],[geo.rear,-1]])for(const s of [side.verticalFrom+.5,(side.verticalFrom+side.verticalTo)/2,side.verticalTo-.5])assert(near(slope(sg*s),sg,1e-3),'vertical at '+sg*s)
 // The pull-ups (shape from the NoLimits Impulse model) are broad: each
 // runs about 27 m out and 24-26 m up, with no radius under 17 m.
 for(const side of [geo.front,geo.rear])assert(side.run>25&&side.run<29&&side.rise>22&&side.rise<28,'pull-up '+side.run.toFixed(1)+' x '+side.rise.toFixed(1))
 for(let s=-95;s<95;s+=.5)assert(T.curvature(s)<1/17,'radius at '+s)
 // Unit, orthogonal frames everywhere.
 for(let s=-geo.half;s<=geo.half;s+=1.7){
  const {t,u,b}=frame(s),dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2]
  assert(near(dot(t,t),1,1e-6)&&near(dot(u,u),1,1e-6)&&near(dot(b,b),1,1e-6)&&near(dot(t,u),0,1e-6)&&near(dot(t,b),0,1e-6)&&near(dot(u,b),0,1e-6),'frame at '+s)
 }
 // Tangent matches the path.
 for(const s of [-80,-40,-5,5,40,80]){const a=frame(s-.01).p,c=frame(s+.01).p,t=frame(s).t;assert(t.every((v,i)=>near(v,(c[i]-a[i])/.02,1e-3)),'tangent at '+s)}
 // The station is flat and level, the rails over the cars.
 assert(near(height(0),T.railY)&&near(height(geo.stationHalf),T.railY)&&frame(0).u[1]===1)
 // Twisted front spike: the rails roll a quarter turn on the way up; the
 // rear spike never rolls.
 assert(near(T.roll(geo.front.verticalTo),T.twistAngle)&&T.roll(-geo.rear.verticalTo)===0&&T.roll(0)===0)
 assert(frame(-geo.rear.verticalTo).u[2]===0&&Math.abs(frame(geo.front.verticalTo).u[2])>.99)
 // The twist is all above the front tower (about 33 m up).
 assert(height(geo.twistFrom)>33&&T.roll(geo.twistFrom-.5)===0,'twist above the tower')
 assert(geo.limFrom> -geo.stationHalf&&geo.limFrom<T.carAt(0,T.CARS-1),'rear bank ends under the train')
 assert(geo.limTo>geo.stationHalf&&geo.limTo<geo.front.flat,'front bank stops short of pull-up')
 assert.equal(L.carsOver(0,geo.limFrom,geo.limTo),T.CARS)
 const rearLimit=geo.limFrom-T.carAt(0,0)
 assert.equal(L.carsOver(rearLimit-.01,geo.limFrom,geo.limTo),0)
 assert.equal(L.carsOver(rearLimit+.01,geo.limFrom,geo.limTo),1)
}

// The launch program against the front-seat POV: the first climb tops out
// about 6.8 s after the train moves, then a turn every 9 s; five passes,
// four through crossings after departure; never off the end.
{
 for(const riders of [28,14,0]){
  const r=new L.Launch(riders);r.start()
  let crossings=0,last=r.s,maxLead=0,jogStart=null,braked=false
  while(!r.done&&r.t<120){
   r.update(1/60)
   if(last<0!==r.s<0&&Math.abs(r.s)>0&&r.pass<5)crossings++
   if(r.pass===5){
    if(r.phase==='return'&&r.brake&&r.s>T.geo.stationHalf)braked=true
    if(r.phase==='creep'&&!jogStart){
     assert(r.s>T.geo.stationHalf&&braked,'slow before the station')
     jogStart=r.t
    }
    assert(r.s>=-.03&&r.s<=last+.001,'no extra reverse crossing')
    if(jogStart)assert(r.v<=.01&&r.v>=-L.creep-.01)
   }
   last=r.s
   maxLead=Math.max(maxLead,Math.abs(r.s)+(T.CARS-1)/2*T.pitch)
  }
  assert(r.done,'train home with '+riders+' riders')
  assert(Math.abs(r.s)<.4&&r.v===0,'stopped on the mark')
  const a=r.apexes
  assert.equal(a.length,5,'five climbs with no sixth swing')
  assert(a[0].s>0&&a[1].s<0&&a[2].s>0&&a[3].s<0&&a[4].s>0,'twisted spike first, then alternate')
  assert(Math.abs(a[0].t-6.75)<.8,'first climb tops out at '+a[0].t.toFixed(2))
  for(let i=1;i<5;i++){const d=a[i].t-a[i-1].t;assert(d>8.3&&d<9.5,'pass '+i+' takes '+d.toFixed(2))}
  for(let i=1;i<5;i++)assert(a[i].top>a[i-1].top-1e-9||i===3,'climbs build')
  assert(maxLead<T.geo.half-1.5,'lead car stays on the track ('+maxLead.toFixed(1)+')')
  // Include the half car from body centre to end truck, plus the
  // wheel offset and radius beyond the centre of the truck.
  assert(maxLead+T.pitch/2+.32<T.geo.half,'outer wheels clear the rail ends')
  assert(r.maxSpeed*2.237>64&&r.maxSpeed*2.237<70.5,'top speed '+(r.maxSpeed*2.237).toFixed(1)+' mph')
  assert.equal(crossings,4,'four crossings between the five climbs')
  assert(jogStart&&r.stopAt-jogStart>13)
  assert(r.stopAt>50&&r.stopAt<75,'ride time '+r.stopAt.toFixed(1))
 }
 // E-stop mid-cycle: the stators drop out. There are no brakes in the
 // station; the train swings through it until the brake run, at the end of
 // the launch track past the front of the station, holds it.
 assert(L.brakeRun.from>T.geo.stationHalf&&L.brakeRun.to<=T.geo.limTo)
 const r=new L.Launch(28);r.start()
 while(r.t<20)r.update(1/60)
 r.estop=true;r.phase='coast'
 let through=0,last=r.s
 while(r.t<200&&r.v!==0){r.update(1/60);if(Math.sign(r.s)!==Math.sign(last))through++;last=r.s}
 assert(r.v===0&&r.inBrakeRun&&!r.inStation,'held in the brake run after an E-stop')
 assert(through>0,'swung back through the station first')
 // The swing sensor: one reading per pass of the flag, fast through the
 // station (about 53 ms for a 1 m flag, as on the Vertical Velocity screen).
 const n=new L.Launch(28);n.start()
 while(!n.done)n.update(1/60)
 assert.equal(n.swings.length,6)
 assert(n.swings.slice(1,5).every(v=>1000/v>30&&1000/v<60))
}
// A stop can occur in a powered section, on either spike or during
// braking. The train always comes to rest on the level within reach of
// the stators, nearly always in the brake run.
for(const riders of [0,14,28]){
 const t=new L.Launch(riders);t.start()
 let held=0
 for(let i=0;i<120;i++){
  t.update(.5)
  const c=Object.assign(new L.Launch(riders),t,{phase:'coast',estop:true,limOn:false})
  for(let j=0;j<1200&&(c.v||j<2);j++)c.update(.1)
  assert(c.v===0&&(c.inBrakeRun||Math.abs(c.s)<T.geo.flat),'at rest after a stop at '+t.t+' with '+riders+' riders')
  assert(L.carsOver(c.s,T.geo.limFrom,T.geo.limTo)>0)
  if(c.inBrakeRun)held++
 }
 assert(held>=90,'brake run holds '+held+' of 120')
}
// Hold-to-run: held all the way from the far end it misses park, then
// backs onto the mark at creep speed; a slow approach parks first time.
{
 const d=new L.Launch(28);Object.assign(d,{phase:'drive',s:22,hold:true})
 for(let i=0;i<4000&&d.phase!=='stopped';i++)d.update(.02)
 assert(d.phase==='stopped'&&Math.abs(d.s)<.03&&d.misses===1,'missed park once, then parked')
 const e=new L.Launch(28);Object.assign(e,{phase:'drive',s:-6,hold:true})
 for(let i=0;i<4000&&e.phase!=='stopped';i++){e.update(.02);assert(Math.abs(e.v)<=L.creep+.06)}
 assert(e.phase==='stopped'&&Math.abs(e.s)<.03&&!e.misses)
 // Let go and the stators stop it where it is.
 const f=new L.Launch(28);Object.assign(f,{phase:'drive',s:20,hold:true})
 for(let i=0;i<300;i++)f.update(.02)
 f.hold=false;const at=f.s
 for(let i=0;i<600&&f.v;i++)f.update(.02)
 assert(f.v===0&&f.s<at&&f.s>at-5)
}
// Station operations.
const {newShift}=await import('./rides/possessed/shift.js')
const {SEATS,ROWS}=await import('./rides/possessed/sim.js')
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=.05){s.tick(.05);s.events.length=0;if(each&&each(s))return true}return false}
// Run until `until` and count one kind of sim event on the way.
const count=(s,sec,name,until)=>{let n=0;for(let t=0;t<sec;t+=.05){s.tick(.05);n+=s.events.filter(e=>e===name).length;s.events.length=0;if(until(s))break}return n}
// The player's hands-on check at one seat: every part, in order, pulled to
// the stop. Returns true once the seat is checked.
const hands=(s,r)=>{
 const x=s.seats[r][s.playerSide]
 if(x.checked)return false
 for(let k=0;k<8&&!x.checked;k++){
  const part=s.handsOn(r)
  if(part==='item'){if(!s.attendantTake())return false;continue}
  if(!s.beginPull(r,part))return false
  s.tension(1)
  if(!s.endPull())return false
  if(part==='bar'&&!run(s,4,()=>x.locked&&x.checks&1))return false
 }
 return x.checked&&x.locked&&x.buckled
}

// Seven two-row cars. Each joint is wider than the gap within a car.
// The stationary dividers bisect the alternating passenger paths.
{
 const {rowX,laneX,gateX,station,loadFence,Possessed}=await import('./rides/possessed/sim.js')
 const s=new Possessed()
 assert(T.jointSpacing>T.pairSpacing&&near(T.pitch,3.04))
 for(let r=0;r<ROWS;r++){
  if(r){
   assert(near(rowX(r-1)-rowX(r),r%2?T.pairSpacing:T.jointSpacing))
   assert(near((laneX(r-1)+laneX(r))/2,gateX(r)+station.laneWidth/2))
  }
  if(!(r&1))assert(near((rowX(r)+rowX(r+1))/2,T.carAt(0,r/2)))
  assert(near(gateX(r),station.laneEnd-(r+.5)*station.laneWidth))
  assert(near(s.gatePoint(0,r)[0],gateX(r)))
  assert(near(s.seatPoint(1,r)[0],rowX(r)+.38))
  for(const x of [laneX(r),rowX(r)+.42])
   assert(Math.abs(x-gateX(r))+.3<station.laneWidth/2,'boarding clearance at row '+(r+1))
 }
 assert(near(gateX(ROWS-1)-station.laneWidth/2,loadFence[1][0]))
 assert(station.laneEnd<station.block.x0&&rowX(0)+.75<station.booth.x-station.booth.w/2)
 assert(station.laneStart>station.areas[0].x1+1.55)
}

// Panel and release logic. A lamp check never energises the drive.
{
 const {controls,lamps,deskHit}=await import('./rides/possessed/desk.js')
 const {Possessed,station}=await import('./rides/possessed/sim.js')
 const s=new Possessed()
 const at=(x,y)=>deskHit(x,y).label
 assert.equal(controls.length,20)
 assert.equal(at(.472,.15),'E STOP')
 assert.equal(at(.472,.33),'RIDE STOP')
 assert.equal(at(.337,.33),'RIDE ON')
 assert.equal(at(.337,.5),'TEST')
 for(const x of [.8,.952])assert.equal(at(x,.88),'DISPATCH')
 // TEST runs the LIM test while held; it is not a lamp test.
 s.press('test');assert(lamps(s,0).test&&!lamps(s,0).dispatchLeft&&s.inhibits.includes('LIM TEST')&&!s.canDispatch)
 s.press('test',false);assert(!s.inhibits.includes('LIM TEST'))
 // RIDE STOP is the quick stop: the program stops, the ride stays on.
 s.press('rideStop');assert(!s.desk.latched&&s.desk.rideOn&&!s.run&&s.stop.text==='QuickStop on OP1 pressed')
 assert(s.inhibits.includes('START AUTO NEEDED'))
 for(const t of [0,.1,.2])assert(lamps(s,t).autoLamp!==lamps(s,t+1/6).autoLamp,'AUTO MODE blinks rapidly after a stop')
 s.desk.pump=false;s.press('rideOn');assert(s.desk.pump&&s.desk.rideOn)
 const {path,queueY,yard}=await import('./rides/possessed/queue.js')
 const head=path.at(0),positions=[]
 assert(near(head.x,station.entry[0])&&near(head.z,station.entry[1]))
 assert(near(queueY(head.x,head.z),T.floorY))
 for(let u=0;u<path.total;u+=.4){
  const q=path.at(u)
  assert(!positions.slice(0,-4).some(p=>Math.hypot(p.x-q.x,p.z-q.z)<.85),'queue doubles back at '+u)
  positions.push(q)
 }
 assert(positions.some(q=>q.x<yard.cross+.1&&Math.abs(q.z)<.5))
 assert(positions.some(q=>q.z>yard.edge&&q.x>yard.near-.1))
}

// The simulated crew alone: full trains, a cycle about every three
// minutes (the 115 s cool-down from park, then the cycle), the gates never
// open while the train is away.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2})
 let gateAway=0
 run(s,1500,s=>{if(s.away&&(s.gates.entrance||s.gates.exit))gateAway++})
 assert(s.cycles>=7,'cycles '+s.cycles)
 assert(s.riders>=7*SEATS-4,'riders '+s.riders)
 assert.equal(gateAway,0,'gates held shut while the train is away')
 assert.equal(s.conduct.length,0)
 const dispatches=s.history.filter(h=>h.message.startsWith('DISPATCH ·')).map(h=>h.at).reverse()
 for(let i=2;i<dispatches.length;i++){const d=dispatches[i]-dispatches[i-1];assert(d>=175&&d<200,'interval '+d.toFixed(0))}
 assert(s.feed.some(f=>f.who==='Operator (PA)'&&f.text==='115.'),'115 over the microphone')
}

// Interlocks: DISPATCH stays dark with a gate open, a harness unlocked,
// in manual, with the pump off or an E-stop in.
{
 const {station}=await import('./rides/possessed/sim.js')
 const s=newShift({role:'operator',hour:13,crowd:0})
 run(s,2)
 assert(s.inhibits.some(t=>t.includes('HARNESS')),'empty harnesses up')
 for(const x of s.all){x.locked=true;x.h=0}
 s.signals.forEach(sg=>sg.state='clear')
 // Everything proved but DISPATCH waits for ENABLE from the load post.
 assert.deepEqual(s.inhibits,['NO DISPATCH ENABLE'])
 assert(s.enable()&&s.canDispatch,'ready: '+s.inhibits.join(', '))
 const {lamps}=await import('./rides/possessed/desk.js')
 assert(lamps(s,2).dispatch&&!lamps(s,2.6).dispatch,'ready lamp flashes')
 s.turn('entrance',true)
 assert(!s.canDispatch,'gate request blocks dispatch before the next motion tick')
 run(s,2)
 assert(!s.canDispatch&&s.inhibits.includes('ENTRANCE GATES OPEN'))
 assert(!s.enabled,'opening a gate drops the enable')
 assert.equal(s.dispatch(),false)
 assert.equal(s.enable(),false,'no enable with a gate open')
 s.turn('entrance',false);run(s,2);assert(s.enable()&&s.canDispatch)
 s.all[5].locked=false;run(s,.1);assert(s.inhibits.includes('1 HARNESS NOT LOCKED')&&!s.enabled);s.all[5].locked=true
 s.enable()
 s.turn('mode','manual');assert(s.inhibits.includes('NOT IN AUTO'));s.turn('mode','auto')
 // E-stop: RIDE RESET only with the mushroom out, then RIDE ON, then
 // START AUTO with the long horn, then a new ENABLE.
 s.press('estop0');assert(s.inhibits.includes('E-STOP PRESSED')&&!s.desk.rideOn&&!s.enabled&&!s.fans)
 s.turn('reset');assert(s.inhibits.includes('E-STOP PRESSED'),'reset refused with the mushroom in')
 s.pullEstop(0);assert(s.inhibits.includes('RIDE RESET NEEDED'))
 s.press('rideOn');assert(!s.desk.rideOn,'RIDE ON waits for RIDE RESET')
 s.turn('system','start');assert(!s.horn,'no start with the E-stop circuit open')
 s.turn('reset');assert(s.inhibits.includes('RIDE NOT ON'))
 s.press('rideOn');assert(s.desk.rideOn&&s.fans&&s.inhibits.includes('START AUTO NEEDED'))
s.turn('system','start');assert(s.horn?.long&&s.inhibits.includes('STARTING'))
 const beeps=count(s,40,'horn',s=>s.run)
 assert(beeps>8&&s.desk.system==='auto','full start: '+beeps+' beeps')
 run(s,.5)
 for(const c of s.crews)Object.assign(c,{x:station.post[c.side][0],z:station.post[c.side][1],action:null,goal:null,state:'post'})
 for(const x of s.all){x.locked=true;x.h=0}
 assert(s.enable()&&s.canDispatch,s.inhibits.join(', '))
 // The gates stay shut while the train is out, whatever the selectors say.
 assert(s.press('dispatchLeft'))
 assert(lamps(s,2).dispatch&&lamps(s,2.6).dispatch,'launch indication steady')
 run(s,6);assert.equal(s.cycles,1);s.turn('entrance',true);s.turn('exit',true);run(s,5)
 assert(s.gates.entrance===0&&s.gates.exit===0)
 s.turn('entrance',false);s.turn('exit',false)
 run(s,90,s=>s.home)
 assert(s.home,'train home after a test cycle')
}

// Dispatch lifts the station contacts and holds the train on the mark.
// A stop during that interval must never credit a cycle or launch later.
for(const stop of ['rideStop','estop0','power','manual',null]){
 const {Possessed,dispatchDelay}=await import('./rides/possessed/sim.js')
 const s=new Possessed({testCycles:1})
 for(const x of s.all){x.h=0;x.locked=true}
 assert(s.enable()&&s.dispatch())
 assert(s.dispatching&&!s.home&&!s.canRelease&&!s.canDispatch&&!s.train.limOn)
 s.tick(.1)
 assert(s.contacts>0&&s.contacts<1&&s.train.s===0&&s.train.v===0)
 assert(s.events.filter(e=>e==='contact').length===1)
 assert(s.all.every(x=>x.locked)&&!s.sensed.locked.some(Boolean))
 for(let n=0;n<49;n++)s.tick(.1)
 assert.equal(s.contacts,1)
 assert(s.dispatching&&s.train.t===0&&s.testsDone===0&&s.cycles===0)
 assert.equal(s.events.filter(e=>e==='contact').length,1)
 if(stop){
  if(stop==='power')s.turn('power',false)
  else if(stop==='manual')s.turn('mode','manual')
  else s.press(stop)
  run(s,7)
  assert(s.parked&&s.train.s===0&&s.testsDone===0&&!s.cycles&&!s.riders)
  if(stop!=='manual'){
   // Any stop lifts the harness pins off the train until START AUTO.
   assert(s.contacts===1&&!s.home&&!s.run)
   if(stop==='estop0'){s.pullEstop(0);s.turn('reset')}
   if(stop==='power')s.turn('power',true)
   s.rideOnPress();s.turn('system','start')
   assert(run(s,40,()=>s.run))
   run(s,.5)
  }
  assert(s.home&&s.contacts===0&&!s.releasing)
 }else{
  assert(run(s,1,()=>s.cycles===1))
  assert(near(s.time,dispatchDelay,.051)&&s.train.phase==='launch')
  assert(run(s,70,()=>s.parked))
  assert(s.contacts===1&&!s.home&&!s.canRelease)
  // The harnesses unlock by themselves on arrival for 15 s, then lock.
  assert(run(s,.4,()=>s.home)&&s.releasing&&!s.sensed.locked.some(Boolean))
  assert(s.coolLeft>110&&s.inhibits.some(i=>i.startsWith('COOL DOWN')))
  run(s,10);assert(s.releasing&&s.all.every(x=>x.h===1))
  run(s,6);assert(!s.releasing)
  // Held, HARNESS RELEASE keeps them unlocked; let go and they lock.
  assert(s.press('release',true));run(s,20);assert(s.releasing)
  s.press('release',false);assert(!s.releasing)
  run(s,100);assert(s.coolLeft===0&&!s.inhibits.some(i=>i.startsWith('COOL DOWN')))
 }
}
// A hydraulic restraint holds any partial stroke without proving closed.
// Only a powered release can lift it, including after an interruption.
{
 const {Possessed}=await import('./rides/possessed/sim.js')
 const s=new Possessed(),x=s.seats[0][0]
 x.target=.183
 for(let n=0;n<10;n++)s.guestStep(.1)
 assert.equal(x.h,.183)
 assert(!x.locked&&!s.sensed.locked[0]&&s.canRelease)
 x.target=1;s.guestStep(1)
 assert.equal(x.h,.183)
 s.check(x);s.guestStep(.1)
 assert(x.h>0&&x.h<.183&&!x.locked)
 s.guestStep(.2)
 assert(x.locked&&s.sensed.locked[0])
 s.desk.pump=false
 assert(!s.release()&&x.locked)
 s.rideOnPress();assert(s.release())
 s.guestStep(.25)
 const held=x.h
 assert(held>0&&held<1&&!x.locked)
 s.desk.pump=false;s.guestStep(.1)
 s.rideOnPress();s.guestStep(.3)
 assert.equal(x.h,held)
 assert(s.release());s.guestStep(1)
 assert.equal(x.h,1)
 assert(!s.events.some(e=>e.kind==='tooth'||e==='contact'))
}

// The operator dispatching without both thumbs up is written up.
{
 const s=newShift({role:'operator',hour:13,crowd:0})
 run(s,1)
 for(const x of s.all){x.locked=true;x.h=0}
 s.signals[0].state='clear'
 assert(s.enable()&&s.press('dispatch'))
 assert(s.conduct.some(c=>c.code==='noAllClear'))
}

// E-stop during the launch: the fans stop and the train swings until the
// brake run holds it; the riders wait on board. The simulated operator
// re-arms, restarts with the long horn and brings the train in by
// hold-to-run with the load attendant on ENABLE, and carries on.
{
 const s=newShift({role:'staff',hour:13,crowd:1})
 run(s,900,s=>s.train.phase==='launch'&&s.train.t>20)
 s.press('estop0')
 assert(!s.fans&&!s.run)
 run(s,240,s=>s.train.phase==='stopped')
 assert(s.train.phase==='stopped'&&!s.parked&&s.train.inBrakeRun,'held in the brake run')
 assert(s.all.some(x=>x.p?.st==='riding'),'riders wait on the train')
 s.pullEstop(0)
 let held=0,drove=false
 assert(run(s,200,s=>{if(s.enableHeld&&s.desk.dispatchHeld)held++;if(s.train.phase==='drive'&&s.train.v)drove=true;return s.home}))
 assert(held>0&&drove,'hold-to-run brought it in')
 assert(s.history.some(h=>h.message==='START AUTO · FULL START'))
 assert(s.all.every(x=>!x.p||x.p.st!=='riding'),'riders off the ride at the platform')
 const before=s.cycles
 run(s,600,s=>s.cycles>before+1)
 assert(s.cycles>before+1,'operations resume')
}
// RIDE STOP mid-cycle (a quick stop): the train stops in the brake run,
// parks itself, and the operator restarts with the short horn.
{
 const s=newShift({role:'staff',hour:13,crowd:1})
 run(s,900,s=>s.train.phase==='launch'&&s.train.t>20)
 s.press('rideStop')
 assert(s.fans&&!s.run&&s.desk.rideOn)
 const beeps=count(s,200,'horn',s=>s.home)
 assert(s.history.some(h=>h.message==='AUTO PARK')&&!s.history.some(h=>h.message.startsWith('HOLD TO RUN')))
 assert.equal(beeps,8,'quick start: eight beeps')
}
// Light curtains: an article lying across the front curtain trips it as
// soon as the train clears the beam. The tone plays, the ride stops in the
// brake run, a supervisor resets it, then START AUTO and hold-to-run.
{
 const {curtains,curtainMuted}=await import('./rides/possessed/sim.js')
 const s=newShift({role:'staff',hour:13,crowd:1})
 assert(Math.abs(curtains[0].s-14.1)<.2&&Math.abs(curtains[1].s+14)<.2)
 assert(!curtainMuted(s.train,curtains[0])&&!curtainMuted(s.train,curtains[1]),'live with the train parked')
 run(s,900,s=>s.train.phase==='launch'&&s.train.t>3)
 s.curtain[0].blocked=true
 let tone=count(s,60,'curtain',s=>!!s.fault('curtain'))
 tone+=count(s,90,'curtain',s=>s.train.phase==='stopped')
 assert(tone===1&&!s.run&&s.stop.text==='LightCurtain Front interrupted')
 s.troubleReset();assert(s.fault('curtain'),'only a supervisor resets a light curtain')
 assert(run(s,200,s=>!s.fault('curtain')))
 assert(!s.curtain[0].blocked&&s.radio.some(r=>/Supervisor/.test(r.text||r.message||JSON.stringify(r))))
 assert(run(s,200,s=>s.home))
 assert(s.history.some(h=>h.message.startsWith('HOLD TO RUN')))
}
// The exit gate bug: restarting with the exit selector at OPEN and no
// train in the station releases the exit gate.
{
 const {Possessed}=await import('./rides/possessed/sim.js')
 const s=new Possessed({testCycles:1})
 for(const x of s.all){x.h=0;x.locked=true}
 assert(s.enable()&&s.dispatch())
 run(s,30)
 s.press('estop0');run(s,120,s=>s.train.phase==='stopped');s.pullEstop(0);s.turn('reset');s.rideOnPress()
 assert(!s.parked)
 s.turn('exit',true);run(s,1);assert(s.gates.exit===0,'held shut while the ride is stopped')
 s.turn('system','start');run(s,40,()=>s.run)
 run(s,.2);assert(s.exitQuirk&&s.gates.exit===1,'released with no train home')
 s.turn('exit',false);run(s,.2);assert(!s.exitQuirk&&s.gates.exit===0)
}
// A loose article left with a rider can go during the ride: lost, and
// sometimes across a light curtain.
{
 const s=newShift({role:'staff',hour:13,crowd:1})
 run(s,900,s=>s.train.phase==='launch')
 for(const x of s.all)if(x.p){x.p.item='phone';x.p.itemTaken=false}
 const lost=s.lostItems
 run(s,70)
 assert(s.lostItems>lost,'articles lost on the ride')
}
// Maintenance-only ride errors stop the ride; maintenance resets them,
// whoever is on the desk.
{
 const s=newShift({role:'operator',hour:13,crowd:0})
 run(s,1)
 s.addFault('high','TRAIN TOO HIGH ON FRONT SPIKE',{needsTech:true,cause:()=>false});s.halt('fault','Train too high on front spike',true)
 const {lamps}=await import('./rides/possessed/desk.js')
 assert(lamps(s,0).troubleReset&&lamps(s,1/6).troubleReset,'severe: trouble lamp solid')
 s.press('troubleReset');assert(s.fault('high'))
 assert(run(s,300,s=>!s.fault('high')))
 s.addFault('gate','ENTRANCE GATE 2 NOT PROVEN CLOSED',{cause:()=>false})
 assert(lamps(s,0).troubleReset!==lamps(s,1/6).troubleReset,'resettable: rapid blink')
}

// The crew: both attendants check, walk back to their posts at the rear of
// the platform and give the thumbs up; the load attendant presses ENABLE
// at the post only after both thumbs are up; nobody leaves a post while
// the train is out.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2})
 const {station}=await import('./rides/possessed/sim.js')
 let enabledEarly=0,outOfArea=0,enables=0
 const inArea=(c,i)=>{const k=station.areas[i];return c.x>=k.x0&&c.x<=k.x1&&c.z>=k.z0&&c.z<=k.z1}
 const enable=s.enable.bind(s)
 s.enable=()=>{const was=s.enabled,ok=enable();if(ok&&!was){enables++;if(!s.signals.every(sg=>sg.state==='clear'))enabledEarly++;if(!inArea(s.crews[0],0))outOfArea++}return ok}
 run(s,1200,s=>{if(s.away&&s.crews.some((c,i)=>!inArea(c,i)))outOfArea++})
 assert(s.cycles>=6&&enables>=6,'cycles '+s.cycles+' enables '+enables)
 assert.equal(enabledEarly,0,'enable only after both thumbs up')
 assert.equal(outOfArea,0,'crew in their posts during the cycle')
}
// TROUBLE RESET clears a fault whose cause has gone; RIDE RESET does not.
{
 const s=newShift({role:'operator',hour:13,crowd:0})
 run(s,1)
 s.addFault('gate','ENTRANCE GATE 3 NOT PROVEN CLOSED',{cause:()=>false})
 s.turn('reset');assert(s.faults.length===1,'RIDE RESET leaves the fault')
 s.press('troubleReset');assert(s.faults.length===0,'TROUBLE RESET clears it')
}
// Equipment faults with maintenance: the station never stalls for good.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2,faultRate:3})
 let last=0,prev=0,gap=0
 run(s,3600,s=>{if(s.cycles!==prev){gap=Math.max(gap,s.time-last);last=s.time;prev=s.cycles}})
 assert(s.cycles>=16,'cycles '+s.cycles)
 assert(gap<420,'longest wait '+gap.toFixed(0))
}
// Career: the ride's posts follow the earlier rides on the shared path; a
// half-hour rotation at the simulated crew's pace with a busy line passes;
// the post changes hands at a moment when the train is home and empty.
{
 await import('./rides/index.js')
 const C=await import('./engine/career.js')
 const at=C.path.indexOf('po.att')
 assert.deepEqual(C.path.slice(at,at+2),['po.att','po.op'])
 assert(at>0&&!C.path.some(k=>k.startsWith('dd.')),'Possessed follows the towers')
 assert.equal(C.rideOf('po.op').page,'Possessed.html')
 const s=newShift({role:'staff',hour:13,crowd:1.4,faultRate:0})
 run(s,600)
 const snap=C.snapshot(s)
 let busy=0
 run(s,1800,s=>{if(s.line.people.length+s.line.fast.length>=8)busy+=.05})
 const r=C.scoreRotation(s,snap,'po.op',{busySeconds:busy})
 assert(r.cycles>=9,'rotation cycles '+r.cycles)
 assert(r.overall>=75,'crew-paced rotation passes: '+JSON.stringify(r))
 if(process.env.SHOW)console.log(r)
 run(s,400,s=>s.postFree)
 assert(s.postFree,'a handover window opens')
 s.handover('attendant')
 assert.equal(s.player,'attendant')
 const before=s.cycles
 s.handover('staff')
 run(s,400,s=>s.cycles>before)
 assert(s.cycles>before,'the crew carries on after the handover')
}
// The station barrier meets the post, and the walkable route stays
// inside the fence from the staff gate to the first inspection.
{
 const {Possessed,loadFence,station}=await import('./rides/possessed/sim.js')
 const {walk}=await import('./rides/possessed/walk.js')
 const s=new Possessed({role:'attendant'}),c=s.crews[0]
 assert.deepEqual(loadFence[0],[station.areas[0].x1,station.areas[0].z0])
 walk(s,Math.PI/2,1,0,1.25)
 walk(s,Math.PI,1,0,1)
 assert(c.x>loadFence[0][0]&&c.x<loadFence[1][0]&&c.z>loadFence[0][1])
 walk(s,0,1,0,.81)
 walk(s,Math.PI/2,1,0,1.2)
 assert(c.x>loadFence[1][0]&&c.z>station.gateZ)
}
// Magnet release permits passage but never swings a vacant gate. The last
// person already through can finish crossing even on an early CLOSE.
{
 const {Possessed}=await import('./rides/possessed/sim.js')
 const s=new Possessed()
 s.turn('entrance',true);run(s,1)
 assert(s.gates.rows.every(l=>!l.angle)&&!s.sensed.entranceClosed)
 s.lanes[3].push({id:1,row:3,st:'lane'})
 run(s,.45)
 assert(s.gates.rows[3].angle>.75&&s.gates.rows.filter(l=>l.angle).length===1)
 s.turn('entrance',false)
 run(s,.2);assert(!s.sensed.entranceClosed&&!s.canDispatch)
 run(s,3);assert(s.sensed.entranceClosed&&!s.gates.rows[3].angle)
 const x=s.seats[3][1]
 x.p.rode=true;x.h=1;x.locked=false;x.target=1
 s.turn('exit',true)
 assert(run(s,18,()=>s.gates.out[1].angle>.6))
 assert.equal(s.gates.out[0].angle,0)
 run(s,4);assert(!s.gates.out[1].angle&&!s.sensed.exitClosed)
 s.turn('exit',false);s.tick(.05);assert(!s.sensed.exitClosed);s.tick(.06);assert(s.sensed.exitClosed)
}
// The same guided walk works from either post. Late arrivals stay behind
// the magnets, pulling precedes restraint checks, and only load has ENABLE.
for(const role of ['attendant','unload']){
 const {Possessed}=await import('./rides/possessed/sim.js')
 const {walk}=await import('./rides/possessed/walk.js')
 const s=new Possessed({role}),side=s.playerSide,c=s.crews[side]
 s.lanes[2].push({id:17,row:2,st:'lane'})
 assert(run(s,30,()=>s.groupBoarded&&s.seated.length===1))
 s.lanes[5].push({id:18,row:5,st:'lane'})
 assert(!s.attendantCheck(0)&&!s.attendantAction('gates',0,true))
 walk(s,Math.PI/2,1,0,1)
 assert(!s.atPost(c))
 const action=(kind,r)=>{
  assert(s.attendantAction(kind,r))
  assert(run(s,22,()=>!c.action))
 }
 for(let i=c.pulls.length-1;i>=0;i--)action('gates',i)
 assert(c.pulls.every(Boolean))
 assert(!s.attendantEnable())
 // Walking to a seat proves nothing: the attendant pushes the harness,
 // fastens the belt if the guest has not, and yanks it.
 for(let r=0;r<ROWS;r++){
  action('checking',r)
  assert(hands(s,r))
 }
 assert(s.sideClear(c)&&!s.atPost(c)&&!s.attendantSignal('clear'))
 action('return')
 assert(s.atPost(c)&&s.attendantSignal('clear'))
 assert(run(s,30,()=>s.signals.every(sg=>sg.state==='clear')))
 assert(run(s,2,()=>s.operatorLocked))
 assert.equal(s.attendantEnable(),!side)
 assert(run(s,4,()=>s.dispatching))
 assert.equal(s.cycles,0)
 assert(run(s,6,()=>s.cycles===1))
 assert.equal(s.lanes[5].length,1)
 assert(s.crews.every(c=>!c.pulls.some(Boolean)))
}
// A second release invalidates the physical inspection and signal.
{
 const {Possessed,station}=await import('./rides/possessed/sim.js')
 const {walk,atDesk}=await import('./rides/possessed/walk.js')
 const s=new Possessed({testCycles:1})
 s.turn('operatorGates',true)
 assert(run(s,90,()=>s.signals.every(sg=>sg.state==='clear')))
 s.turn('operatorGates',false)
 assert(run(s,3,()=>s.enabled))
 s.turn('entrance',true)
 assert(!s.enabled&&s.signals.every(sg=>sg.state==='none'))
 assert(s.crews.every(c=>!c.pulls.some(Boolean))&&s.all.every(x=>!x.checked))
 walk(s,Math.PI,1,0,1);assert(s.boothOp.z>2.36)
 walk(s,Math.PI,-1,0,.68);walk(s,Math.PI,0,-1,1.2)
 assert(!atDesk(s.boothOp)&&s.boothOp.x<station.booth.x-station.booth.w/2-.13)
 walk(s,Math.PI,1,0,.9);walk(s,Math.PI,0,-1,3)
 assert(s.boothOp.x<station.booth.x-6&&s.boothOp.z>.8)
}
// Hands-on at the exit side. A guest with a phone, one click too big and
// no belt: the item comes first, a short pull proves nothing, the bar
// needs a breath out and a second push, the belt is fastened and yanked.
{
 const {Possessed}=await import('./rides/possessed/sim.js')
 const {BAR,BELT,nextPart}=await import('./rides/possessed/checks.js')
 const s=new Possessed({role:'unload'}),c=s.crews[1]
 const p={id:17,row:2,st:'lane',kg:96,traits:true,noBelt:true,fitShort:true,item:'phone',latePhone:false,beltDelay:1}
 s.lanes[2].push(p)
 assert(run(s,30,()=>s.groupBoarded&&p.st==='seated'))
 const x=p.seat;assert.equal(x.a,1)
 assert(run(s,6,()=>x.h<.1))
 assert(!x.locked&&x.h>.03,'the guest stops one click short')
 assert(!s.beginPull(2,'bar'),'not in reach from the post')
 assert(s.attendantAction('gates',0));assert(run(s,22,()=>!c.action))
 assert(s.attendantAction('checking',2));assert(run(s,22,()=>!c.action))
 assert(!x.checked,'walking to a seat checks nothing')
 assert.equal(nextPart(x),'item')
 assert(!s.beginPull(2,'bar')&&/take it first/.test(s.note))
 assert(s.attendantTake()&&p.itemTaken&&s.binItems.length===1)
 assert(!s.beginPull(2,'belt')&&/harness down first/.test(s.note))
 assert(s.beginPull(2,'bar'));s.tension(.5);assert(!s.endPull())
 assert(/Short pull/.test(s.note)&&!(x.checks&BAR))
 assert(s.beginPull(2,'bar'));s.tension(1);assert(!s.endPull(),'one click short')
 assert(!x.locked&&!(x.checks&BAR))
 assert(s.beginPull(2,'bar'));s.tension(1);assert(s.endPull())
 assert(p.breathed)
 assert(run(s,4,()=>x.locked&&x.checks&BAR))
 run(s,3);assert(!x.buckled,'this guest never buckles')
 assert.equal(s.handsOn(2),'lift')
 assert(!s.beginPull(2,'belt'))
 assert(s.beginPull(2,'lift'));s.tension(1)
 const oldX=c.x;c.x+=2;assert(!s.endPull()&&!x.proved);c.x=oldX
 assert(s.beginPull(2,'lift'));s.tension(1);assert(s.endPull()&&x.proved)
 assert.equal(s.handsOn(2),'belt')
 assert(s.beginPull(2,'belt'));assert.equal(s.pull.part,'buckle');s.tension(1);assert(s.endPull())
 assert(x.buckled&&!(x.checks&BELT)&&!x.checked)
 assert(s.beginPull(2,'belt'));s.tension(1);assert(s.endPull())
 assert(x.checked&&!s.sideClear(c),"the other seats still need hands")
 assert(!s.beginPull(2,'bar')&&/Already/.test(s.note))
 // A guest buckles on their own after the lock; empty seats close fully.
 const q=new Possessed({role:'staff'})
 const g={id:30,row:4,st:'lane',traits:true,noBelt:false,fitShort:false,item:null,beltDelay:.8}
 q.lanes[4].push(g)
 assert(run(q,40,()=>g.st==='seated'&&g.seat.locked&&g.seat.buckled))
 assert(run(q,120,()=>q.signals.every(sg=>sg.state==='clear')))
 assert(q.all.every(x=>x.checked&&x.locked&&x.buckled&&x.h===0))
}
// The simulated attendants find every problem before their all clear.
{
 const {Possessed}=await import('./rides/possessed/sim.js')
 const s=new Possessed({role:'staff'})
 const odd=[{noBelt:true},{fitShort:true,kg:99},{item:'sunglasses'},{item:'phone'}]
 odd.forEach((o,i)=>{
  for(const a of [0,1])s.lanes[3+i].push({id:40+2*i+a,row:3+i,st:'lane',traits:true,noBelt:false,fitShort:false,item:null,beltDelay:.9,...o})
 })
 assert(run(s,120,()=>s.signals.every(sg=>sg.state==='clear')))
 for(const x of s.all){
  assert(x.checked&&x.locked&&x.buckled)
  if(x.p)assert(!x.p.item||x.p.itemTaken)
 }
 assert.equal(s.binItems.length,4)
 assert(!(s.conduct||[]).length)
}
// A guest pulls out a phone after the thumbs up. The simulated attendant
// withdraws the signal, takes it and signals again. A player attendant who
// dispatches past it, or past an open belt, is marked.
{
 const {Possessed}=await import('./rides/possessed/sim.js')
 const s=new Possessed({role:'staff'})
 const p={id:60,row:6,st:'lane',traits:true,noBelt:false,fitShort:false,item:null,beltDelay:.8,latePhone:true,lateAt:.5}
 s.lanes[6].push(p)
 assert(run(s,90,()=>p.phoneOut))
 assert(run(s,6,()=>s.signals[p.seat.a].state!=='clear'))
 assert(run(s,30,()=>p.itemTaken&&!p.phoneOut&&s.signals.every(sg=>sg.state==='clear')))
 for(const role of ['attendant','unload']){
  const t=new Possessed({role}),side=t.playerSide
  for(const x of t.all){x.target=0;x.h=0;x.locked=true}
  const x=t.seats[5][side]
  x.p={id:70,st:'seated',seat:x,traits:true};x.buckled=false
  // Every PLC permissive made: the open belt is not a PLC input.
  Object.defineProperty(t,'inhibits',{value:[]})
  t.dispatch()
  assert(t.conduct?.some(e=>e.code==='missedLoose'&&/belt open/.test(e.text)),role)
 }
}
// A check starts physical travel. No contact is proven until the
// restraint seats fully and holds.
{
 const {Possessed}=await import('./rides/possessed/sim.js')
 const s=new Possessed(),x=s.seats[0][0]
 assert(s.check(x))
 s.guestStep(.25)
 assert(x.h>0&&x.h<1&&!x.locked&&!s.sensed.locked[0])
 for(let i=0;i<20;i++)s.guestStep(.05)
 assert(x.locked&&x.h===0&&s.sensed.locked[0])
 assert.equal(x.belt,1,'belt joins the closed lap end')
 assert(s.release())
 s.guestStep(.25)
 assert(!x.locked&&x.h>0&&x.h<1)
 assert.equal(x.belt,0,'webbing returns to the pan on release')
}
// A complete load with a loose article per rider. Verify the shelf
// addresses, retrieval, gate hold and the walk out onto the ramp.
{
 const {Possessed,station}=await import('./rides/possessed/sim.js')
 const s=new Possessed({role:'operator'})
 for(const [row,lane] of s.lanes.entries()){
  for(let j=0;j<2;j++)lane.push({row,id:2*row+j,bag:true,st:'lane'})
 }
 s.turn("entrance",true);s.gateStep(.05)
 for(let i=0;i<450;i++){s.time+=.05;s.guestStep(.05)}
 assert.equal(s.binItems.length,28)
 assert.equal(new Set(s.binItems.map(b=>b.slot)).size,28)
 assert(s.binItems.every(b=>b.slot>=0&&b.slot<station.shelves.length*10))
 for(const x of s.all){x.p.rode=true;x.h=1;x.target=1;x.locked=false}
 for(let i=0;i<450;i++){s.time+=.05;s.guestStep(.05)}
 assert.equal(s.binItems.length,0)
 assert.equal(s.walkers.length,28)
 assert(s.walkers.every(p=>p.st==='leaving'&&p.pos[1]<station.exitGate[1]))
 s.turn("exit",true);s.gateStep(.05)
 for(let i=0;i<700;i++)s.guestStep(.05)
 assert.equal(s.walkers.length,0)
}
// The seat kit has two reusable assemblies. Hinge and grip distances
// match the seat-space targets used by engine/rider-pose.
{
 const {seatKit,hinge,beltReceiver}=await import('./rides/possessed/seats.js')
 const {body,bar,belt}=seatKit()
 for(const d of [-1,1]){
  const harness=bar.clone();harness.position.copy(hinge)
  const strap=belt(d,harness)
  assert(strap.root.userData.keep)
  for(const t of [0,.33,.67,1]){
   strap.set(t)
   const {Box3}=await import('three')
   const b=new Box3().setFromObject(strap.root)
   assert(d>0?b.min.x>.15:b.max.x<-.15,'webbing stays outboard')
   // The belt is sewn to the harness leg and latches in the pan bracket.
   if(t===1)assert(strap.end.distanceTo(beltReceiver(d))<.001,'tongue in the receiver')
   if(t===0)assert(strap.end.y<strap.anchor.y-.2,'open belt hangs from the harness')
  }
 }
 for(const g of [body,bar]){
  assert.equal(g.children.length,2)
  for(const m of g.children){
   m.geometry.computeBoundingSphere()
   assert(Number.isFinite(m.geometry.boundingSphere.radius))
  }
 }
 const {Box3}=await import('three')
 const b=new Box3().setFromObject(bar)
 assert(b.min.x<-.208&&b.max.x>.208&&b.max.z>.48)
 // Closed on an empty seat, the yoke reaches down to the seat pan (pan
 // top about .9, hinge 1.48) as on the off-ride footage.
 assert(b.min.y<-.52&&b.min.y>-.58,'harness length')
 // The player's Wicked Twister photo (the same Intamin seat): a crotch
 // lobe hangs from the middle of the U, and the front of the pan rises in a
 // horn between two leg wells.
 {
  const {Raycaster,Vector3}=await import('three')
  const ray=new Raycaster(),down=new Vector3(0,-1,0)
  const top=(o,x,z)=>{ray.set(new Vector3(x,3,z),down);return ray.intersectObject(o,true)[0]?.point.y??-9}
  const low=(x,z)=>{ray.set(new Vector3(x,-3,z),new Vector3(0,1,0));return ray.intersectObject(bar,true)[0]?.point.y??9}
  bar.updateMatrixWorld(true);body.updateMatrixWorld(true)
  assert(low(0,.35)<low(.12,.35)-.04,'crotch lobe below the U')
  assert(top(body,0,.6)>top(body,.17,.6)+.04,'horn between the leg wells')
  assert(top(body,0,.6)<1.0,'horn stays below the lap')
 }
 // The back stops below a seated rider's head (pan top .9, head about
 // 1.79); the domes sit at shoulder height.
 assert(new Box3().setFromObject(body).max.y<1.76)
 assert(hinge.y>1.42&&hinge.y<1.54)
 bar.rotation.x=-2.2
 assert(new Box3().setFromObject(bar).max.y+hinge.y<3.49-1.02,'open pad clears the spine')
}
console.log('possessed tests passed')

// Maintenance and position proofs must survive shift changes, a saved game,
// separate crew windows and multiple simultaneous failures.
{
 const {snapshot,restore,crewView}=await import('./rides/possessed/session.js')
 let s=newShift({scenario:'gate',manualService:true,role:'staff',seed:39,hour:10})
 s.damage('switch');s.tick(.05)
 s=restore(structuredClone(snapshot(s)))
 assert.equal(s.tech.fault,s.fault('gate'))
 const leaf=s.tech.fault.leaf,seat=s.fault('switch').seat
 assert(s.gates.rows.includes(leaf)&&leaf.jam&&s.all.includes(seat)&&seat.switchFault)
 assert(!s.sensed.entranceClosed)
 assert(s.serviceAction());run(s,2.1);assert(s.serviceAction());run(s,3.1)
 assert(!s.serviceAction('lim')&&s.tech.errors===1&&leaf.jam)
 while(s.time<30&&s.fault('gate')){s.serviceAction(s.tech?.fault.id);s.tick(.05)}
 assert(!leaf.jam&&leaf.proved&&s.fault('switch')&&seat.switchFault)
 while(s.time<60&&s.fault('switch')){s.serviceAction(s.tech?.fault.id);s.tick(.05)}
 assert(!seat.switchFault&&s.logbook.length===2&&!s.workHold)
 const load=crewView(s,'attendant'),exit=crewView(s,'unload')
 s.peers={0:true,1:true}
 assert(s.controlled(0)&&s.controlled(1))
 assert(load.playerSide===0&&exit.playerSide===1&&s.playerSide===-1)
 load.pull={r:3};exit.pull={r:4}
 assert.equal(load.pull.r,3);assert.equal(exit.pull.r,4)
 s.resetChecks();assert(!exit.pull&&!load.pull)
 const t=newShift({hour:10,seed:2026,scenario:'cold',manualService:true})
 assert(t.workHold&&!t.desk.power)
 for(let j=0;j<4;j++)assert(t.inspect())
 assert(!t.workHold&&!t.inspect())
 t.turn('power',true);t.press('rideOn');t.turn('system','start')
 assert(t.horn.long)
 assert(run(t,40,()=>t.home&&t.run))
 t.press('test');run(t,3.2);assert(t.plant.tested&&t.plant.scan===T.motorCount)
}
// A guest, the work order, and a cubby all retain their identities on resume.
{
 const {snapshot,restore}=await import('./rides/possessed/session.js')
 const make=()=>newShift({role:'staff',hour:12,seed:743,scenario:'belt'})
 const s=make(),b=make()
 assert.deepEqual(s.line.people,b.line.people)
 assert(run(s,200,()=>s.train.pass===1))
 const next=restore(structuredClone(snapshot(s)))
 assert(next.all.every(x=>!x.p||x.p.seat===x))
 assert(next.train.weights.some(m=>m>L.carMass))
 for(let i=0;i<1500&&!s.riders;i++){s.tick(.05);next.tick(.05)}
 assert(s.riders>0&&s.beltRefits>0)
 assert.deepEqual(next.journal,s.journal)
 assert(next.journal[0].complete&&next.lastTrace.points.length>400)
 assert.equal(next.train.pulses.length,6)
}
// A late interruption during the contact delay invalidates launch.
for(const stop of ['gate','pump','test','wind','contact','crew']){
 const {Possessed}=await import('./rides/possessed/sim.js')
 const s=new Possessed()
 for(const x of s.all){x.h=0;x.locked=true}
 assert(s.enable()&&s.press('dispatch'))
 s.press('dispatchLeft');s.press('dispatch',false);assert(s.desk.dispatchHeld)
 s.press('dispatchLeft',false);assert(!s.desk.dispatchHeld)
 run(s,1)
 if(stop==='gate')s.turn('entrance',true)
 if(stop==='test')s.press('test')
 if(stop==='wind')s.sharedWind=56
 if(stop==='pump')s.damage('pump')
 if(stop==='crew')s.crews[0].x=0
 if(stop==='contact')s.damage('contact')
 run(s,6)
 assert(!s.cycles&&!s.dispatching&&!s.coolLeft&&!s.riders,stop)
}
// No load waiting in standby to merge with the last Fast Lane party.
{
 const s=newShift({role:'staff',hour:10,crowd:0,seed:135})
 s.closing=true
 s.line.fast.push({d:0,id:8,heightIn:64,st:'fast',pace:1.45,party:1})
 s.queueStep();assert(s.walkers.length===1&&!s.line.fast.length)
}
// A storm can displace a group after the loading window was sealed.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2,seed:848,weather:'storm',day:{storm:{strikes:[60],clearAfter:90}}})
 assert(run(s,90,()=>s.weatherHold))
 assert(!s.canDispatch)
 assert(run(s,450,()=>s.riders>0))
}
// The load distribution affects peak travel, including an exceptionally
// rear-heavy group. Keep the end truck and its outer wheel on the rail.
for(const side of [0,1]){
 const seats=Array.from({length:13},(_,i)=>({r:side?13-(i>>1):i>>1,p:{kg:100}}))
 const train=new L.Launch(13,seats)
 train.start()
 while(!train.done&&train.t<80)train.update(.05)
 assert(train.done&&train.apexes.length===5)
 assert(train.peak+3.5*T.pitch+.32<T.geo.half-.3)
}
console.log('Possessed scenarios, proofs, replay, co-op and shift recovery passed')

// Crew coverage is dynamic and independent of PLC proofs. A break can
// be requested in advance but never removes someone mid-load.
{
 const {newShift}=await import('./rides/possessed/shift.js')
 const {snapshot,restore,crewView}=await import('./rides/possessed/session.js')
 let s=newShift({role:'operator',staffing:'short',hour:12,crowd:0,seed:17})
 const load=crewView(s,'attendant')
 assert(load.callPost('hold'))
 assert(!s.callPost('resume')&&!s.groupBoarded)
 assert(load.callPost('resume')&&s.groupBoarded)
 assert(s.callPost('load'))
 for(let i=0;i<30;i++)s.tick(.05)
 assert.equal(s.radio[0].from,'Load')
 assert.equal(s.signals[0].state,'none')
 s.turn('entrance',true)
 assert(s.callPost('relief'))
 s.tick(.05)
 assert(!s.shortHanded&&s.roster.due===2)
 s.turn('entrance',false)
 for(let i=0;i<8;i++)s.tick(.05)
 assert(s.shortHanded&&!s.groupBoarded&&s.staffingText.includes('waiting'))
 s.lanes[0].push({row:0,id:8,st:'lane'})
 s.turn('entrance',true)
 for(let i=0;i<10;i++)s.tick(.05)
 assert(s.lanes[0].length===1&&!s.all.some(x=>x.p))
 s=restore(structuredClone(snapshot(s)))
 assert(s.shortHanded&&s.callPost('cover')&&!s.callPost('cover'))
 for(let i=0;i<310;i++)s.tick(.05)
 assert(!s.shortHanded&&s.roster.job.phase==='covered'&&s.all.some(x=>x.p))
 s.roster.job.until=s.time
 s.tick(.05)
 assert(s.roster.job,'no mid-load swap')
}
{
 const {seatKit,hinge}=await import('./rides/possessed/seats.js')
 const kit=seatKit()
 for(const side of [-1,1]){
  const bar=kit.bar.clone();bar.position.copy(hinge)
  const belt=kit.belt(side,bar)
  for(const turn of [-2.45,-1,-.24,0])for(const t of [0,.5,1]){
   bar.rotation.x=turn
   belt.set(t,1,'twisted')
   const mesh=belt.root.children.find(m=>m.geometry.attributes.position.count===26)
   const pos=mesh.geometry.attributes.position
   for(let i=0;i<=12;i++){
    const a=belt.end.clone().fromBufferAttribute(pos,i*2),b=belt.end.clone().fromBufferAttribute(pos,i*2+1)
    assert(near(a.distanceTo(b),.046))
    if(i===6)assert(a.lerp(b,.5).distanceTo(belt.bend)<1e-5)
   }
  }
 }
}
console.log('Possessed staffing, radio and seatbelt geometry passed')

// The detailed surface must not change the rider's bind pose, skeleton,
// hand targets or held items when the camera crosses the detail boundary.
{
 const {TextureLoader,Texture}=await import('three')
 const {Person,variants,standPose,lookFor}=await import('./engine/people.js')
 const {poseRider}=await import('./engine/rider-pose.js')
 const {harnessPose}=await import('./rides/possessed/seats.js')
 const {Vector3}=await import('three')
 const {dress,react}=await import('./engine/appearance.js')
 const load=TextureLoader.prototype.load
 TextureLoader.prototype.load=()=>new Texture()
 try{
  for(const [k,v] of variants.entries()){
   const f=new Person(k),far=f.mesh.geometry,rig=f.mesh.skeleton
   f.hold('phone')
   const prop=f.props
   dress(f,1,4)
   assert(f.mesh.geometry===far,'retain original while an image is loading')
   dress(f,1)
   const g=f.mesh.geometry,{position,skinIndex,skinWeight,part}=g.attributes
   assert(position.count===v.vertices&&position.count===part.count)
   assert.equal(g.morphAttributes.position.length,5)
   for(const m of g.morphAttributes.position){
    assert.equal(m.count,position.count)
    assert(m.array.some(x=>Math.abs(x)>.001))
   }
   for(const i of g.index.array)assert(i<position.count)
   for(let i=0;i<position.count;i++){
    let sum=0
    for(let j=0;j<4;j++){
     const n=4*i+j
     assert(skinIndex.array[n]<rig.bones.length)
     sum+=skinWeight.array[n]
    }
    assert.equal(sum,255)
   }
   for(const map of [f.mesh.material.map,f.mesh.material.normalMap])map.image={}
   const second=new Person(k)
   dress(second,1,4)
   assert(second.mesh.geometry===g)
   standPose(f,.07)
   react(f,{excitement:1,fear:.5,id:1},1,1,1)
   assert(f.mesh.morphTargetInfluences.every((n,j)=>j===4?Math.abs(n)<=1:n>0&&n<=1))
   assert(second.mesh.morphTargetInfluences.every(n=>n===0))
   dress(f,1,7)
   assert(f.mesh.geometry===g)
   dress(f,1,9)
   assert(f.mesh.geometry===far)
   assert.equal(f.mesh.morphTargetInfluences,undefined)
   assert.equal(f.mesh.skeleton,rig)
   assert.equal(f.props,prop)
   dress(f,1,7)
   assert(f.mesh.geometry===far)
   dress(f,1,4)
   assert(f.mesh.geometry===g)
   if(v.role==='guest'){
    const p={oversize:v.big},ticket=Array.from({length:60},(_,j)=>j).find(j=>lookFor(j,p)===k)
    for(const turn of [-.18,-.32]){
     poseRider(f,{p,ticket,harness:harnessPose,walk:0,bar:1,turn,t:4,lean:0})
     f.root.updateMatrixWorld(true)
     assert(f.mesh.geometry===g)
     for(const [side,sign] of [['L',1],['R',-1]]){
      const grip=harnessPose.gripCentre(sign).applyAxisAngle(new Vector3(1,0,0),turn).add(harnessPose.hinge)
      assert(f.gripPoint(side).add(f.root.position).distanceTo(grip)<.002,'rider '+k+' grip '+side)
     }
    }
   }
   if(v.role==='crew'){
    f.armOnly()
    assert(f.mesh.geometry.index.count>900&&f.mesh.geometry.index.count<g.index.count/2)
    assert.equal(f.mesh.morphTargetInfluences,undefined)
   }
  }
 }finally{TextureLoader.prototype.load=load}
}
console.log('Possessed detailed people, expressions and distance transitions passed')

// A load post owns its own stop circuit. Both staff leaves must be back
// against the magnets before the operator can get ENABLE.
{
 const {claim,releasePost,PostInput,packFrame,mirror,readFrame}=await import('./rides/possessed/network.js')
 const {walk}=await import('./rides/possessed/walk.js')
 const {station}=await import('./rides/possessed/sim.js')
 const s=newShift({role:'operator',hour:13,crowd:0,seed:81})
 run(s,2)
 const clients=new Map([0,1].map(side=>[side,{input:new PostInput(claim(s,side))}]))
 const load=clients.get(0).input,exit=clients.get(1).input
 assert(!claim(s,1)&&!claim(s,2))
 const frames=(paused=false)=>packFrame(s,clients,['magnet'],paused)
 const remote=mirror(0,packet=>load.receive(packet,false,100),()=>{})
 const l=remote.receive(frames(),100)
 assert.equal(l.playerSide,0)
 assert.equal(readFrame(frames(),1).state.playerSide,1)
 assert.deepEqual(remote.events,['magnet'])
 assert.equal(remote.receive(frames(true),120),l)
 assert(!l.postStop(true)&&!s.desk.estop[1])
 remote.receive(frames(),130)
 l.callPost('hold');assert.equal(s.radioHold,'Load')
 l.callPost('resume');assert(!s.radioHold)
 exit.receive([1,'turn','operatorGates',true],false,0)
 exit.receive([2,'postStop',true],false,0)
 assert(!s.desk.operatorGates&&!s.desk.estop[1])
 const c=s.crews[0],edge=station.areas[0].x1
 walk(load.view,Math.PI/2,1,0,.6)
 run(s,.2)
 assert(c.x<edge&&s.operatorLocked)
 s.turn('operatorGates',true)
 walk(load.view,Math.PI/2,1,0,.7)
 run(s,.5)
 assert(c.x>edge&&c.gate>0)
 const [x,z]=s.seatPoint(0,3)
 Object.assign(c,{x,z});c.pulls.fill(true)
 s.seats[3][0].locked=true
 remote.receive(frames(),200)
 assert(l.beginPull(3,'bar'));l.tension(1);l.endPull()
 assert(s.seats[3][0].checks&1)
 ;[c.x,c.z]=station.post[0]
 s.turn('operatorGates',false)
 assert(!s.operatorLocked&&!s.enable())
 run(s,1)
 assert(s.operatorLocked)
 for(const seat of s.all){seat.locked=true;seat.target=seat.h=0}
 s.time=4.1;assert(s.enableLamp)
 s.time=4.6;assert(!s.enableLamp)
 s.time=5.1
 s.turn('operatorGates',true);assert(!s.enableLamp&&!s.enable())
 s.turn('operatorGates',false)
 s.signal(0,'clear');s.signal(1,'clear')
 l.attendantHold(true)
 assert(s.enabled&&s.enableLamp)
 assert(s.dispatch()&&s.enableLamp)
 assert(run(s,7,()=>s.inFlight))
 assert(!claim(s,1)&&s.enableLamp)
 run(s,.55);assert(s.enableLamp)
 l.postStop(true)
 assert(s.desk.estop[1]&&s.desk.latched&&!s.enableLamp)
 releasePost(s,0)
 assert(!s.controlled(0)&&s.desk.estop[1]&&!s.enableHeld)
 assert(run(s,65,()=>!s.desk.estop[1]))
 assert(s.desk.latched)
 releasePost(s,1)
 assert(!s.controlled(1))
}
console.log('Possessed online crew, staff gate interlocks and load panel passed')
// Handed a train standing out of the station with the operator gates open:
// the simulated operator locks them before running it home.
{
 const s=newShift({role:'staff',hour:12,crowd:1.2,seed:31}),run=(sec,f)=>{for(let t=0;t<sec;t+=.05){s.tick(.05);s.events.length=0;if(f?.())return true}return false}
 assert(run(400,()=>s.inFlight&&s.train.phase==='launch'))
 run(6);s.press('rideStop');s.parkAfter=false
 assert(run(200,()=>s.train.phase==='stopped')&&!s.parked,'stopped out of the station');s.turn('operatorGates',true);s.turn('entrance',true)
 let moved=false;const n=s.riders
 assert(run(600,()=>{if(Math.abs(s.train.v)>.05&&s.train.phase==='drive'){moved=true;assert(!s.desk.operatorGates&&!s.desk.entrance,'gates locked while it creeps')}return s.riders>n&&s.home}),'the train comes home and the ride goes on')
 assert(moved)
 console.log('Possessed gates locked before the run home passed')
}
