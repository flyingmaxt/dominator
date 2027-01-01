// Kingda Ka: course, launch, blocks, switches, platforms, faults, both roles.
// node kingdaka-tests.mjs [part]   runs only the parts whose name contains it.
import assert from 'node:assert/strict'
import {newShift} from './rides/kingdaka/shift.js'
import {KingdaKa} from './rides/kingdaka/sim.js'
import {controls,held} from './rides/kingdaka/controls.js'
import {faultKinds} from './rides/kingdaka/faults.js'
import {proven,verify,guestIssues} from './rides/kingdaka/guests.js'
import {L,marks,docks,blocks,inBlock,nose,tail,top,frame,felt,storage,launch,launchFins,bays,mph,SEATCOUNT,ROWS} from './rides/kingdaka/track.js'
import {ground} from './rides/kingdaka/course.js'
import {seatsOf,seatSpot,crewSpots,levelAt,station} from './rides/kingdaka/layout.js'
import {statusOf,deskHold,deskTurn,boxKeys} from './rides/kingdaka/status.js'
import {step} from './rides/kingdaka/walk.js'
import {riderHead} from './engine/ridecam.js'
const only=process.argv[2]||'',parts=[],part=(name,f)=>parts.push([name,f])
const make=o=>newShift({role:'none',seed:5,crowd:0,hour:14,...o})
const run=(s,sec,each)=>{for(let i=0;i<sec*20;i++){s.tick(.05);if(each?.(s)===true)return true}return false}
const until=(s,f,sec=200)=>{for(let i=0;i<sec*20;i++){if(f(s))return true;s.tick(.05)}return !!f(s)}
const safe=s=>{
 // No two trains touch; none stands on a switch that is moving.
 const on=s.fleet
 for(const a of on)for(const b of on)if(a.id<b.id){
  if(a.side!==b.side&&(a.s<54||a.s>L-22)&&(b.s<54||b.s>L-22))continue
  const d=Math.abs(((a.s-b.s+L*1.5)%L)-L/2);assert(d>nose+tail-.05,'trains '+a.id+' '+b.id+' '+d.toFixed(2)+' m apart at '+s.time.toFixed(1)+' '+a.phase+'@'+a.s.toFixed(1)+' '+b.phase+'@'+b.s.toFixed(1))
 }
 for(const t of on)if(t.v>.01&&t.phase!=='dock'){
  if(t.s>sX(15.2)&&t.s-tail<sX(23)&&t.s<60&&t.phase==='out')assert.equal(s.switches.front.to,t.side,'front switch under train')
  if(t.phase==='home'&&t.s>L-23)assert.equal(s.switches.rear.to,t.side,'rear switch under train')
 }
}
const sX=x=>x+31.3
// ---- The course.
part('course',()=>{
 assert(Math.abs(L/.3048-3118)<12,'lap '+L)
 const q=frame(top).p;assert(Math.abs((q[1]-ground(q[0],q[2]))/.3048-456)<4,'height '+(q[1]-ground(q[0],q[2]))/.3048)
 let max=0;for(let s=0;s<L;s+=.5){const a=frame(s).t,b=frame(s+.5).t;max=Math.max(max,Math.acos(Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2]))/.5)}
 assert(max<.22,'curvature '+max)      // the track switches; .13 on the tower
 for(const d of docks)assert(Math.abs(Math.abs(frame(d.s,d.side).p[2])-5.6)<.05)
 for(const b of blocks.filter(b=>b.side))assert(!inBlock(docks.find(d=>d.id===b.id).s+(b.id.endsWith('1')?-1:1)*0,b.side,blocks.find(q=>q.side===b.side&&q!==b)),'a docked train sits in one block')
})
// ---- A launch, over the top and into the brakes.
part('launch',()=>{
 const s=make({testCycles:9});const t=s.trains[0]
 assert(until(s,()=>t.phase==='run',160));const from=s.time;assert(until(s,()=>t.phase!=='run',6))
 assert(Math.abs(s.time-from-3.5)<.35,'pull '+(s.time-from));assert(Math.abs(t.launchV/mph-128)<3.5,'speed '+t.launchV/mph)
 let peak=0,crest=0;until(s,()=>{peak=Math.max(peak,frame(t.s).p[1]);if(t.crested&&!crest)crest=t.v;return t.phase==='brakes'||t.phase==='settle'},60)
 assert(t.phase==='brakes','it made it');assert(crest>4&&crest<16,'over the top at '+crest)
 assert(s.time-from<30,'ride time '+(s.time-from));assert(t.v>30&&t.v<48,'into the brakes at '+t.v)
 assert(until(s,()=>t.phase==='dock',90));assert.equal(t.side,1)
})
// ---- A train that does not make it.
// Once the winch has let go only gravity, rolling and the air act, until the
// magnets: height turns into speed and back, and a little is lost all the way.
part('gravity',()=>{
 const s=make({crowd:1}),h=q=>{let y=0;for(let i=0;i<5;i++)y+=frame(q+nose-1-i*(nose+tail-2)/4).p[1]/5;return y};let t=null
 assert(until(s,s=>(t=s.trains.find(t=>t.phase==='free')),400));const from=s.trains.indexOf(t);let e=t.v**2/2+9.81*h(t.s),first=e,slow=99,at=0,n=0,worst=0,low=9,high=-9
 while(t.phase==='free'&&n++<2000){
  const v=t.v;s.tick(.05);const now=t.v**2/2+9.81*h(t.s);worst=Math.max(worst,now-e);e=now;if(t.v<slow){slow=t.v;at=t.s}
  const u=felt(t.s,t.v,(t.v-v)/.05);low=Math.min(low,u[1]);high=Math.max(high,u[1])
 }
 assert(from>=0&&worst<12,'energy out of nothing: '+worst);assert(Math.abs(at-top)<18,'slowest at '+at+', not at the top '+top);assert(slow>2&&slow<12,'over the top at '+slow)
 assert(e<first&&e>first*.55,'lost '+(1-e/first));assert(high>4&&high<5.6,'pull-up '+high+' g');assert(low<0&&low>-1.5,'airtime '+low+' g')
 // The magnets take the speed out hard, and never more than the slope wants
 // them to: they cannot stop a train.
 let g=0,still=9;for(let i=0;i<20*20&&t.phase==='brakes';i++){const v=t.v;s.tick(.05);g=Math.max(g,(v-t.v)/.05/9.81);still=Math.min(still,t.v)}
 assert(g>.9&&g<1.7,'brakes '+g+' g');assert(still>1,'stopped by magnets alone')
})
// ---- The launch track: the fins' own bays, one group after the other.
part('fins',()=>{
 const s=make({crowd:1});assert(launchFins.from>bays.from&&launchFins.to<bays.from+bays.n*bays.pitch)
 assert(until(s,s=>s.trains.some(t=>t.phase==='run'&&t.v>20),400));const t=s.trains.find(t=>t.phase==='run')
 assert(s.finSets.every(k=>k<.05),'fins down for a launch')
 assert(until(s,s=>t.phase==='free'&&t.s-tail>launchFins.from+70,30));assert(s.finSets[0]>s.finSets.at(-1),'fins come up behind the train')
 assert(until(s,s=>s.finSets.every(k=>k>.95),40),'all fins back up')
})
// ---- The horn: only after the ride has stood for a while.
part('horn',()=>{
 const s=make({crowd:1});let horns=0,seqs=0;run(s,1500,s=>{const e=s.events.splice(0);horns+=e.filter(x=>x==='launchHorn').length;seqs+=e.filter(x=>x==='launchSeq').length})
 assert(seqs>15&&horns===1,'horn '+horns+' times in '+seqs+' launches')
})
// ---- What a rider feels, and a head on its neck.
part('feel',()=>{
 const f=felt(docks[0].s,0,0);assert(Math.hypot(f[0],f[1]-1,f[2])<.06,'at rest '+f)
 const h=riderHead();let q;for(let i=0;i<300;i++)q=h.step(1/60,[1.7,1,0],0,i/60)
 assert(q.p[0]<-.04&&q.p[0]>-.09&&q.nod>.02,'pressed back in the launch '+q.p);for(let i=0;i<300;i++)q=h.step(1/60,[0,1,0],0,i/60)
 assert(q.p.every(x=>Math.abs(x)<.001)&&Math.abs(q.nod)<.001,'comes to rest');let most=0
 for(let i=0;i<600;i++){q=h.step(i%7?1/60:.19,[1.7*Math.sin(i),4.8,Math.cos(i)*2],1,i/60);most=Math.max(most,...q.p.map(Math.abs),Math.abs(q.nod),Math.abs(q.turn),Math.abs(q.lean))}
 assert(most<.16,'the head stays on: '+most)
})
part('rollback',()=>{
 const s=make({testCycles:9});assert(until(s,()=>s.trains.some(t=>t.phase==='seq'),160));const t=s.trains.find(t=>t.phase==='seq');s.boost=false;s.weakLaunch=4.5;s.weakUntil=99
 assert(until(s,()=>t.phase==='free',20));s.weakLaunch=0
 assert(until(s,()=>t.v<0,20),'rolls back');assert(s.alarms.some(a=>/ROLLBACK/.test(a)));assert.equal(s.lamps.lampTrouble,'on')
 assert(until(s,()=>t.phase==='settle',30),'held by the fins');assert(t.s>marks.launch+20,'stopped at '+t.s);assert.equal(s.fins,1)
 let other=0;assert(until(s,()=>{safe(s);if(s.trains.some(o=>o!==t&&['ready','seq'].includes(o.phase)))other++;return t.phase==='ready'},140),'let down again');assert.equal(other,0,'nobody else in the launch position')
 assert(Math.abs(t.s-marks.launch)<.01);assert(until(s,()=>t.phase==='brakes',90),'and over the second time');assert.equal(s.rollbacks,1)
})
// ---- What LAUNCH and the other buttons refuse.
part('interlocks',()=>{
 const s=make({role:'operator',testCycles:20}),t=s.trains[0]
 assert(until(s,()=>t.phase==='ready',160),t.phase)
 const both=()=>{s.press('dispatchL');s.press('dispatchR');run(s,.5);s.press('dispatchL',false);s.press('dispatchR',false);const r=t.phase==='seq';return r}
 assert.equal(s.lamps.dispatchL,'flash')
 s.press('dispatchL');run(s,1);assert.equal(t.phase,'ready','one hand does nothing');s.press('dispatchL',false);run(s,.2)
 s.sharedWind=40;s.updateDay=null;assert(!both());assert(/HIGH WIND/.test(s.history[0].message));s.sharedWind=5
 s.acc=.5;assert(!both());assert.equal(s.lamps.lampAcc,'on');s.acc=1
 s.turn('mode','man');assert(!both());s.turn('mode','auto');s.press('autoStart');assert(s.autoRun)
 s.breakdown('catchCar');assert(!both());until(s,()=>!s.fault('catchCar')?.needsTech&&!s.lockedOff,120);assert(s.estopReset())
 // Maintenance was on the track under its own lock, so the ride starts anew.
assert(s.rideStart());for(const b of [...s.unconfirmed])assert(s.press('reset:'+b),b);assert(s.press('autoStart'))
 assert(both(),s.launchBlocks.join());assert.equal(s.lamps.dispatchL,'on')
 // Nothing moves a switch under a train, and nobody reaches the launch while it is used.
 assert(until(s,()=>t.phase==='free',20))
 // A dock's own.
 const D=s.docks[2];if(D.train&&D.verified){D.verified=false;D.go=null}
 assert(!s.dockPress(2,'dispatch')||D.verified)
 const e=s.docks.findIndex(D=>!D.train);assert(!s.dockPress(e,'gates'),'no gates without a train');assert.equal(s.docks[e].gates,'close')
})
// ---- Restraints: only cycled and closed ones verify; they come up only with PARK TRAIN.
part('restraints',()=>{
 const s=make({role:'attendant'}),D=s.docks[0],t=D.train
 run(s,1);assert(t.seats.every(x=>x.past&&!x.lock===false))
 s.dockPress(0,'park');run(s,4);assert(t.seats.every(x=>x.h<.05&&x.lock),'up');assert(!s.dockPress(0,'verify'));assert(/18 RESTRAINTS NOT IN MIN/.test(s.history[0].message))
 for(const x of t.seats)x.push=1.2;run(s,2);assert(t.seats.every(proven));t.seats[4].push=0
 assert(s.dockPress(0,'verify'));assert.equal(s.dockLamps(D).verify,'on');assert.equal(s.dockLamps(D).dispatch,'flash')
 s.dockPress(0,'park');assert(!D.verified,'letting them up takes the verification back')
 // Closed ones never come up by themselves.
 run(s,4);for(const x of t.seats)x.push=1.2;run(s,60);assert(t.seats.every(x=>x.h>=verify))
})
// ---- E-stops from everywhere, and back.
part('estop',()=>{
 for(const [who,when] of [['main','run'],['main','free'],[1,'out'],[2,'home'],['main','seq'],[0,'brakes'],['main','advance']]){
  const s=make({testCycles:60,trains:when==='advance'?3:4});let t
  if(when==='advance'){assert(until(s,()=>s.dispatches>=1,200));}
  if(!until(s,()=>t=s.trains.find(t=>t.phase===when),500)){assert.equal(when,'advance');continue}
  const press=()=>who==='main'?s.press('estop'):s.dockPress(who,'estop')
  s.role='operator';press();assert(s.latched&&!s.run);run(s,40,safe)
  assert(!s.trains.some(t=>['dock','ready','storage','held'].includes(t.phase)?t.v:Math.abs(t.v)>.01),when+' all stand: '+s.trains.map(t=>t.phase+t.v))
  assert(!s.autoStart());press();s.estopReset();assert(!s.latched);s.role='none'
  // The simulated operator goes on from there.
  const n=s.launches;assert(until(s,()=>(safe(s),s.launches>=n+4),700),when+' runs again · '+s.history.slice(0,5).map(h=>h.message).join(' | '))
 }
})
// ---- Four trains on two sides, three on one, for hours.
for(const [name,o,riders,every] of [['four trains',{},1000,56],['three trains',{trains:3},800,72]])part(name,()=>{
 const s=make({crowd:1.4,seed:11,...o});let moved=0,was=1;run(s,3600,s=>{safe(s);if(s.switches.front.to!==was){was=s.switches.front.to;moved++}})
 const per=s.riders/s.time*3600,each=(s.lastDispatch-s.firstDispatch)/(s.dispatches-1)
 assert(per>riders,'riders an hour '+per);assert(each<every,'interval '+each)
 if(o.trains)assert.equal(moved,0);else assert(moved>25,'switch moves '+moved)
 assert(s.trains.every(t=>t.seats.every(x=>!x.p||x.p.state)));console.log('  ',name+':',Math.round(per),'riders an hour, a train every',each.toFixed(1),'s,',s.rollbacks,'rollbacks')
})
// ---- Every fault: it stops what it should, is repaired, and the ride goes on.
part('faults',()=>{
 for(const k of faultKinds){
  const s=make({crowd:1.2,seed:9});assert(until(s,()=>s.launches>=2,400))
  assert(until(s,()=>s.breakdown(k.id),200),k.id);const n=s.launches
  if(!k.crew&&!k.note){run(s,2);assert.equal(s.lamps.lampTrouble,'on',k.id)}
  assert(until(s,()=>(safe(s),s.launches>=n+5),900),k.id+' · '+s.history.slice(0,6).map(h=>h.message).join(' | '))
  assert(!s.faults.some(f=>f.id===k.id&&f.active&&!f.note)||s.fault(k.id).at>s.time-400,k.id)
 }
})
// ---- Manual: one train jogged from its place to the launch and back.
part('manual',()=>{
 const s=make({role:'operator'}),t=s.trains[0],hold=(id,f,sec=80)=>{s.press(id);const ok=until(s,()=>(safe(s),f()),sec);s.press(id,false);run(s,.3);return ok}
 assert(!s.press('fwd:R1'));s.turn('mode','man');assert(!s.press('fwd:R1'));s.press('fwd:R1',false);assert(s.press('manual'));assert.equal(s.lamps.lampMan,'on')
 s.dockPress(0,'park');run(s,4)
 assert(hold('fwd:R1',()=>t.s>docks[0].s+3));const at=t.s;run(s,3);assert.equal(t.s,at,'stops when let go')
 assert(!hold('fwd:R2',()=>s.trains[1].s>docks[1].s+4,14),'does not run into the train in front')
 assert(hold('fwd:R1',()=>!s.occupied('R1')||t.s>47.4));assert(hold('fwd:transfer',()=>t.s>=marks.launch-.1||!s.occupied('transfer')));hold('fwd:launch',()=>t.s>=marks.launch-.06,60)
 assert(Math.abs(t.s-marks.launch)<.2,'at '+t.s);assert(s.press('switchMan'),'switch');run(s,8);assert.equal(s.switches.front.to,-1)
 hold('rev:launch',()=>t.s<sX(29));assert(t.s<marks.launch-8)
 assert(s.press('finsDown'));run(s,1.5);assert(s.fins<.05);s.press('finsDown',false);run(s,1.5);assert.equal(s.fins,1)
 s.turn('mode','auto');assert(s.press('autoStart'),s.history[0].message);assert(until(s,()=>t.phase==='ready',60),t.phase)
})
// ---- Keys.
part('keys',()=>{
 const s=make({role:'operator'})
 assert(s.turn('left',false));assert(!s.turn('right',false),'one station stays');assert(s.fleetBlock);assert.equal(s.lamps.lampWarn,'on')
 assert(s.turn('fleet'));assert(!s.fleetBlock);assert(!s.turn('boostKey'),'its key is not in it');assert(s.putKey('boostKey'));assert(s.turn('boostKey',true));assert(s.press('boost'));assert(s.boost);assert(!s.takeKey('boostKey'));s.turn('boostKey',false);assert(!s.boost);assert(s.takeKey('boostKey'))
 assert(s.turn('power','off'));assert(!s.run&&s.latched);assert.deepEqual(s.lamps,{});assert(!s.press('rideStart'));assert(s.turn('power','on'));s.turn('power','reset');assert(s.press('rideStart'))
 for(const q of controls)assert(q.label&&q.at,q.id);assert(held('dispatchL')&&held('fwd:R1')&&!held('spiel'))
})
// ---- Guests with every issue get sorted out by the crew.
part('guests',()=>{
 const s=make({crowd:1.4,issueRate:8,seed:21});run(s,3000,safe)
 assert(s.riderStats.removed>4,'removed '+s.riderStats.removed);assert(s.launches>25,'launches '+s.launches);assert(s.dropped.length>0)
 for(const f of s.feed)assert(!/undefined|null/.test(f.text??f.message??''),JSON.stringify(f))
 const bad=s.walkers.filter(w=>!Number.isFinite(w.x)||levelAt(w.x,w.z)==null);assert.equal(bad.length,0);assert(Object.keys(guestIssues).length>12)
})
// ---- The player as an attendant: a robot does what the hints say.
part('attendant',()=>{
 const s=make({role:'attendant',crowd:1.4,seed:3,issueRate:1}),c=s.crews[0],D=s.docks[0]
 const at=p=>{c.x=p.x;c.z=p.z}
 let sent=0,last=null
 for(let i=0;i<2400*20;i++){
  s.tick(.05);safe(s)
  if(c.action||i%6)continue
  const t=D.train;if(!t){if(last){sent++;last=null}continue}last=t
  if(s.latched||s.estopIn)continue
  const go=id=>{at(crewSpots[0]);s.attendantAction('panel',id)}
  if(s.unconfirmed.has(D.id)){go('reset');continue}
  if(!D.parked){go('park');continue}
  if(D.letUp>0||D.go)continue
  // One of the player's own cannot ride: open hand in front of them, PARK TRAIN.
  const no=seatsOf(D,'panel').find(k=>{const p=t.seats[k].p;return p?.issue?.found&&guestIssues[p.issue.kind]?.off&&!p.off});if(no!=null){at(seatSpot(D,no,'panel'));s.signal('open');continue}
  if(seatsOf(D,'panel').some(k=>t.seats[k].p?.off&&t.seats[k].lock)){go('park');continue}
  // Somebody has to get off again: the partner's open hand asks for the bars.
  if(t.seats.some(x=>x.p?.off&&x.lock)&&s.crewOf(D,'gates').signal==='open'){go('park');continue}
  if(t.seats.some(x=>x.p?.state==='riding'||x.p?.off)||s.leavingAt(D))continue
  const k=seatsOf(D,'panel').find(k=>t.seats[k].dirty);if(k!=null){at(seatSpot(D,k,'panel'));s.attendantAction('clean',k);continue}
  const free=s.freeSeats(D,t),any=free.some((n,r)=>n&&s.lane(0,r).length)
  if(D.gates==='close'&&any&&!c.checked.size){go('gates');continue}
  if(D.gates==='open'){if(!any&&!s.boardingAt(D))go('gates');continue}
  if(!t.seats.some(x=>x.p)||!D.gatesShut||s.boardingAt(D))continue
  if(D.verified){go('dispatch');continue}
  const n=seatsOf(D,'panel').find(k=>!c.checked.has(k));if(n!=null){at(seatSpot(D,n,'panel'));if(!s.attendantAction('check',n))throw Error('check '+n);continue}
  const o=t.seats.findIndex(x=>x.p?.off);if(o>=0){go('park');continue}
  if(c.signal!=='clear'){s.signal('clear');continue}
  if(s.crewOf(D,'gates').signal==='open'){go('park');continue}
  if(s.crewOf(D,'gates').signal==='clear'&&t.seats.every(proven))go('verify')
 }
 assert(sent>=9,'trains sent '+sent);assert.equal(s.conduct.length,0,JSON.stringify(s.conduct.slice(0,3)));assert(s.riders>400)
})
// ---- The player at the launch panel: a robot pushes what flashes.
part('operator',()=>{
 const s=make({role:'operator',crowd:1.4,seed:4,faultRate:1.5});let wait=0
 for(let i=0;i<3000*20;i++){
  s.tick(.05);safe(s);if((wait-=.05)>0)continue;wait=.5
  const q=s.lamps,d=s.desk
  if(d.dispatchL){s.press('dispatchL',false);s.press('dispatchR',false);wait=1;continue}
  if(s.latched||s.alarms.length){if(!s.activeFaults.some(f=>f.needsTech||f.cause()))s.turn('power','reset');continue}
  const id=['rideStart','autoStart','switchAuto'].find(id=>q[id]==='flash')??Object.keys(q).find(k=>k.startsWith('reset:')&&q[k]==='flash')
  if(id&&!s.startBlock){s.press(id);continue}
  if(q.dispatchL==='flash'){s.press('dispatchL');s.press('dispatchR');wait=.45}
 }
 assert(s.launches>35,'launches '+s.launches);assert(s.riders>550,'riders '+s.riders)
})
// ---- A whole day: opens, runs, closes with nobody left behind.
part('day',()=>{
 const s=newShift({role:'none',seed:8,crowd:1,hour:20.6,faultRate:.6,issueRate:1,day:{closeHour:21}})
 assert(until(s,()=>s.dayDone,5400),'closed · '+s.trains.map(t=>t.phase));assert(!s.trains.some(t=>t.seats.some(x=>x.p)))
 const r=s.shiftReport;assert(r.cycles>10&&r.perHour>0&&r.launches>=r.cycles)
})
part('state',()=>{
 const s=new KingdaKa({role:'operator',seed:1});assert(s.changeSafe);s.handover('attendant');assert.equal(s.playerCrew,0);assert.equal(s.crews.filter(c=>c.player).length,1)
 assert.equal(s.lanes.length,4*ROWS);assert.equal(s.trains[0].seats.length,SEATCOUNT);assert(levelAt(station.console.x,station.console.z)>3);assert(storage&&launch.run>90)
 for(const c of s.crews)assert(levelAt(c.x,c.z)!=null)
})
// ---- RIDE STOP with trains in every place comes to an end, and it runs again.
part('stopping',()=>{
 for(const [n,f] of [['one at the launch, one behind it',s=>s.trains.some(t=>t.phase==='ready')&&s.trains.some(t=>t.phase==='out'&&!t.v)],['one in the air',s=>s.trains.some(t=>t.phase==='free')],['one back on the brakes',s=>s.trains.some(t=>t.phase==='settle'&&!t.settled)]]){
  const s=make({testCycles:30,seed:9});if(/brakes/.test(n)){assert(until(s,()=>s.trains.some(t=>t.phase==='seq'),160));s.boost=false;s.weakLaunch=5;s.weakUntil=1}
  assert(until(s,()=>f(s),400),n);s.weakLaunch=0;assert(s.rideStop('RIDE STOP'));assert(until(s,()=>!s.stopping&&!s.run,120),n+': the ride never stops');const l=s.launches
  assert(until(s,()=>s.launches>l+2,400),n+': it does not run again · '+s.launchBlocks+' '+s.trains.map(t=>t.phase))
 }
})
// ---- A player who knows nothing and does what the hint on the screen says.
const keysIn=h=>[...h.matchAll(/\((Space|Esc|[A-Z])\)/g)].map(m=>m[1]==='Esc'?'Escape':m[1])
part('hints operator',()=>{
 // Comes on at 10:30 with the ride off; two rollbacks and an E-stop on the way.
 const s=newShift({role:'operator',seed:11,crowd:1.2,hour:10.5,faultRate:1,issueRate:.5});let said='',keys=[],wait=1,still=0,down=null
 for(let i=0;i<3600*20;i++){
  s.tick(.05);safe(s)
  if(s.launches===6||s.launches===14)s.weakLaunch=4.6,s.weakUntil=s.launches+1
  if(i===1500*20)s.press('estop')
  if((wait-=.05)>0)continue;wait=.6
  if(down){for(const id of down)s.press(id,false);down=null}
  const {title,hint}=statusOf(s,'operator');assert(title&&hint&&!/undefined|null|NaN/.test(title+hint),title+' '+hint)
  if(hint.replace(/\d+/g,'')!==said){said=hint.replace(/\d+/g,'');keys=keysIn(hint);still=0}
  still+=.6;assert(still<150||s.activeFaults.length,'nothing more happens after: '+title+' · '+hint+' · '+s.launchBlocks+' '+s.trains.map(t=>t.phase))
  if(!keys.length&&still>8)keys=keysIn(hint)          // tried it once, does it again
  const k=keys.shift();if(!k||k==='P'||k==='Y')continue
  const id=deskHold(k)
  if(id==='dispatchL'){s.press('dispatchL');s.press('dispatchR');down=['dispatchL','dispatchR']}
  else if(id==='estop')s.press('estop')
  else if(id){s.press(id);down=[id]}
  else deskTurn(s,k)
 }
 assert(s.rollbacks>=2,'rollbacks '+s.rollbacks);assert(s.launches>42,'launches '+s.launches);assert(s.riders>500,'riders '+s.riders)
})
const follow=(o,min,done)=>{
 const s=newShift({role:'attendant',seed:12,crowd:1.3,...o}),c=s.crews[s.playerCrew],D=s.docks[c.dock]
 let still=0,said='',sent=0,last=null;const to=p=>{c.x=p.x;c.z=p.z}
 for(let i=0;i<min*1200;i++){
  s.tick(.05);safe(s);if(done?.(s))return s
  if(last&&!D.train)sent++;last=D.train
  if(i%8||c.action)continue
  const {title,hint}=statusOf(s,'attendant');assert(title&&hint&&!/undefined|null|NaN/.test(title+hint),title+' '+hint)
  if(title+hint!==said){said=title+hint;still=0}
  still+=.4;assert(still<(s.closing?900:200)||s.activeFaults.length,'nothing more happens after: '+title+' · '+hint+' · '+s.trains.map(t=>t.phase))
  if(still>.5&&still%6>.4)continue
  const seat=/seat (\d+)|row (\d+)/i.exec(title+' '+hint),k=keysIn(hint)[0]??(/ F[.:,]/.test(hint)?'F':null)
  if(k&&boxKeys[k]&&(k!=='Escape'||/your E-stop/.test(title))){to(crewSpots[0]);s.attendantAction('panel',boxKeys[k])}
  else if(k==='H'){to(crewSpots[0]);s.signal('clear')}
  else if(k==='F'||k==='O'){
   const t=D.train,mine=seatsOf(D,c.post),n=t&&(/Clean/.test(title)?mine.find(k=>t.seats[k].dirty&&!t.seats[k].p):k==='O'?mine.find(k=>title.endsWith('Row '+(Math.floor(k/2)+1)+' seat '+(k%2+1))):mine.find(k=>!c.checked.has(k))??mine.find(k=>!proven(t.seats[k])))
   if(n==null)continue;to(seatSpot(D,n,c.post));if(k==='O')s.signal('open');else s.attendantAction(/Clean/.test(title)?'clean':'check',n)
  }
 }
 return Object.assign(s,{sent})
}
// Through the day, and through the morning with their own E-stop, gates and
// restraints to try.
part('hints attendant',()=>{const s=follow({hour:13,faultRate:.6,issueRate:1},45);assert(s.sent>18,'trains sent '+s.sent)})
part('opens, attendant',()=>{const s=follow({hour:9,faultRate:0,issueRate:0,day:{openHour:10,lightning:false}},45,s=>s.opened&&s.riders>20);assert(s.opened&&s.riders>20,'not open: '+s.openingList.filter(k=>!k.done).map(k=>k.id))})
// The evening to the last call, for everybody who is not at the launch panel.
part('closes',()=>{
 const o={hour:21.95,faultRate:0,issueRate:0,day:{closeHour:22,lightning:false}};let s=follow(o,70,s=>s.shutdown?.done);assert(s.shutdown?.done,'attendant: '+s.closingList.filter(k=>!k.done).map(k=>k.id)+' '+s.trains.map(t=>t.phase))
 for(const role of ['staff','maintenance']){
  s=newShift({role,seed:4,crowd:1,...o});let n=0;while(!s.shutdown?.done&&n++<70*1200){s.tick(.05);safe(s)
   // Whoever does maintenance locks out with their own lock.
   if(role==='maintenance'&&n%40===0&&s.shutdown){if(!s.inCabinets(s.mech))s.mechGo('room');const q=s.lockOffer(s.me);if(q&&!s.supply.main)s.lockDo(q.at,q.step,s.me)}}
  assert(s.shutdown?.done,role+': '+s.closingList.filter(k=>!k.done).map(k=>k.id)+' '+s.trains.map(t=>t.phase)+' '+s.field?.kind)
 }
})
// ---- On foot from the panel to every post, both bridges and the ground.
part('walk',()=>{
 const g=.16,key=p=>Math.round(p.x/g)+','+Math.round(p.z/g)+','+Math.round(p.y),q=[{x:station.console.x-.45,z:station.console.z,y:levelAt(station.console.x,station.console.z)}],seen=new Set([key(q[0])])
 for(let i=0;i<q.length;i++)for(const [dx,dz] of [[g,0],[-g,0],[0,g],[0,-g]]){const m={...q[i]};step({},m,dx,dz);if(Math.hypot(m.x-q[i].x-dx,m.z-q[i].z-dz)>.01||seen.has(key(m)))continue;seen.add(key(m));q.push(m)}
 const near=(n,x,z)=>assert(q.some(p=>Math.hypot(p.x-x,p.z-z)<.45),n+' cannot be reached on foot')
 for(const c of crewSpots)near('post at '+c.x.toFixed(1)+' '+c.z.toFixed(1),c.x,c.z)
 near('front bridge',16.2,-6.9);near('rear bridge',-16,0);near('ground in front',30,18);near('ground behind',-20,17);near('ground by the storage tracks',22,-10);near('booth from its landing',13.4,-1.2)
 for(const p of q)assert(!docks.some(d=>Math.abs(Math.abs(p.z)-5.6)<.85&&p.x>-14&&p.x<13.5&&p.y<3),'on the track at '+p.x+' '+p.z)
})
let bad=0
for(const [name,f] of parts){if(!name.includes(only))continue;const t=Date.now();try{f();console.log('ok   '+name+' '+(Date.now()-t)+' ms')}catch(e){bad++;console.log('FAIL '+name+' · '+(e.message||e).toString().slice(0,600)+'\n'+(e.stack||'').split('\n').filter(l=>/kingdaka/.test(l)).slice(0,3).join('\n'))}}
process.exit(bad?1:0)
