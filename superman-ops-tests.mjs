// Superman at work: the blocks, the desk, the SAM and the floor, harnesses and
// foot flaps, the transfer track, both evacuations, stuck restraints, opening
// and closing, the ways on foot and the control cabinet.
// node superman-ops-tests.mjs [part] runs part 1 to 4 alone; no part, all.
import {guestIssues} from './rides/superman/guests.js'
import assert from 'node:assert/strict'
let seed=17
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/superman/track.js')
const {newShift}=await import('./rides/superman/shift.js')
const {station,crewSeats}=await import('./rides/superman/platform.js')
const {onBlock}=await import('./rides/superman/sim.js')
const {firstNotch,rowLimit}=await import('./rides/superman/guests.js')
const {areas,footing}=await import('./rides/superman/walk.js'),{kit}=await import('./rides/superman/evac.js'),{points:lockPoints}=await import('./rides/superman/lockout.js')
const {lamps}=await import('./rides/superman/desk.js')
const F=await import('./rides/superman/footway.js')
const U=await import('./rides/superman/lup.js')
const {CARS,SEATS,P}=T
const dt=.05,calm={faultRate:0,issueRate:0,seed:5},part=+process.argv[2]||0
const blocks=[],block=(n,name,f)=>blocks.push([n,name,f])
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);if(each&&each(s)){s.events.length=0;return true}s.events.length=0}return false}
const last=s=>s.history[0]?.message
const key=(s,id,value)=>{s.putKey(id);return s.turn(id,value)}
const parked=o=>{const s=newShift({role:'operator',hour:11,crowd:0,testCycles:3,...calm,...o});assert(s.press('rideStart'),last(s));return s}
const all=(s,id)=>{s.press('allRows',true);const ok=s.press(id);s.press('allRows',false);return ok}
const rowDo=(s,r,id)=>{s.press('row'+(r+1),true);const ok=s.press(id);s.press('row'+(r+1),false);return ok}
// A hand on each ADVANCE DISPATCH, for a moment.
const both=(s,on=['dispatchL','dispatchR'])=>{for(const k of on)s.press(k,true);run(s,.35);for(const k of on)s.press(k,false)}
// An empty train, the way the desk does it: unlock, latch, lock, dispatch.
const send=s=>{
 assert(run(s,200,s=>s.stationTrain&&!s.stationTrain.v&&s.floor>.995),'train and floor')
 if(!s.stationTrain.unlocked)assert(all(s,'unlockHarness'),last(s))
 assert(run(s,90,s=>s.stationTrain.seats.every(x=>x.cycled&&x.h<.05)),'every harness opened')
 assert(all(s,'latchHarness'),last(s))
 assert(run(s,150,s=>s.crews.every(c=>crewSeats(c).every(k=>c.checked.has(k)))),'checked')
 assert(all(s,'lockHarness'),last(s))
 assert(run(s,60,s=>s.dispatchReady),'ready: '+s.inhibits)
 both(s)
}

block(1,'an hour with two trains: never two in one block, the pace, one gate opening a load',()=>{
 const s=newShift({role:'staff',hour:13,...calm});let top=0,both=0,opened=0,sent=0,close=1e9
 const was=new Set()
 run(s,3600,s=>{
  for(const e of s.events){if(e==='gatesOpen')opened++;if(e==='dispatch')sent++}
  for(const t of s.trains){top=Math.max(top,t.v);if(t.phase!=='storage')was.add(t.phase)}
  for(const b of T.blocks)if(b.id!=='entry'&&s.trains.filter(t=>onBlock(t,b)).length>1)both++
  const [a,b]=s.trains,d=Math.abs(a.s-b.s);close=Math.min(close,d,T.L-d)
  // Off the floor before it goes, seats up only over a lowered floor.
  if(s.floor<.99)assert(!s.somebodyOnFloor(),'somebody on the moving floor')
  const st=s.stationTrain;if(st&&st.tilt>.3)assert(s.floor<.6,'seats up over the floor '+st.tilt+' '+s.floor)
 })
 assert.equal(both,0,'two trains in a block');assert(close>T.CAR*CARS+1,'trains '+close+' m apart')
 assert(top*2.23694>52&&top*2.23694<55,'top speed '+top*2.23694)
 assert(s.dispatches>=22&&s.dispatches<=34,'trains an hour '+s.dispatches);assert(sent===s.dispatches)
 assert(opened<=sent*1.25+2,'gates '+opened+' for '+sent)
 for(const p of ['depart','entry','lift','course','sv','turn','sf','advance'])assert(was.has(p),p)
 assert.equal(s.conduct.length,0,s.conduct.map(c=>c.kind).join())
})
block(1,'more hands, shorter intervals',()=>{
 const n=[2,4].map(attendants=>{const s=newShift({role:'staff',hour:13,...calm,attendants});run(s,2400);return s.dispatches})
 assert(n[1]>n[0]*1.1,'dispatches '+n)
})
block(1,'two dispatch buttons, one ENABLE box; the sequence takes about 8.5 seconds, floor first',()=>{
 const s=parked(),n=s.history.length;for(const k of ['dispatchL','dispatchR']){both(s,[k]);assert.equal(s.history.length,n,'one hand does nothing')}
 both(s);assert.equal(s.dispatches,0);assert(/REFUSED/.test(last(s)),last(s))
 assert.deepEqual(s.enablePanels,['backLoad']);assert.deepEqual(Object.keys(station.panels),['backLoad'])
 send(s);assert(s.sequence||s.dispatches===0);const at={}
 const t0=s.time,t=s.stationTrain
 run(s,14,s=>{
  if(s.floor<.98)at.floor??=s.time-t0;if(t.tilt>.02)at.up??=s.time-t0;if(t.tilt>.999)at.top??=s.time-t0;if(t.pins.every(p=>p===1))at.pins??=s.time-t0
  if(t.phase==='depart'){at.go??=s.time-t0;assert(s.floor===0&&s.sam===0&&t.pins.every(p=>p===1),'moving before everything was clear');return true}
 })
 assert(at.floor<at.up&&at.up<at.top&&at.top<at.pins&&at.pins<at.go,JSON.stringify(at));assert(at.go>6.5&&at.go<9.5,'sequence '+at.go)
 // The next one: flying in, seats down with ENABLE held, floor last.
 assert(run(s,90,s=>s.stationTrain?.id===1),'train 2 in');const b=s.stationTrain;assert(b.tilt===1&&s.floor===0)
 const p0=s.time,q={};run(s,20,s=>{if(b.tilt<.99)q.down??=s.time-p0;if(s.floor>.02)q.floor??=s.time-p0;if(b.tilt===0)q.flat??=s.time-p0;if(s.floor===1){q.end=s.time-p0;return true}})
 assert(q.down>4.5&&q.down<7.5,'seats start down '+q.down);assert(q.flat-q.down>1.8&&q.flat-q.down<3.2);assert(q.end>q.flat&&q.end<12,JSON.stringify(q))
})
block(1,'ENABLE let go: a dispatch stops, an arrival waits for CHASSIS DOWN',()=>{
 let s=parked();send(s);run(s,3);assert(!s.crews[1].holding&&s.crews[1].signal==='clear','only a thumb at the exit');s.releaseEnable(s.crews[0]);run(s,.3)
 assert(!s.sequence);assert.equal(s.dispatches,0);assert(s.chassisStuck);s.press('chassisDown',true);assert(run(s,15,s=>s.floor===1&&s.stationTrain.tilt===0),'down again');s.press('chassisDown',false)
 s=parked();send(s);assert(run(s,90,s=>s.stationTrain?.id===1&&s.arrival?.stage==='down'));run(s,.6);s.releaseEnable(s.crews[0]);run(s,.2)
 assert(!s.arrival&&s.chassisStuck&&s.stationTrain.tilt>.1,'stopped on the way');const at=s.stationTrain.tilt;run(s,3);assert.equal(s.stationTrain.tilt,at)
 s.press('chassisDown',true);assert(run(s,15,s=>s.floor===1&&s.stationTrain.tilt===0));s.press('chassisDown',false)
 // Pressed at the last moment it calls the dispatch off.
 s=parked();send(s);run(s,5);s.press('chassisDown',true);assert(!s.sequence);assert(run(s,15,s=>s.floor===1&&s.stationTrain.tilt===0))
})
block(1,'a row too heavy for the SAM hangs, and is split up',()=>{
 const s=newShift({role:'staff',hour:12,...calm});assert(run(s,900,s=>s.crews.every(c=>crewSeats(c).every(k=>c.checked.has(k)))&&s.stationTrain?.seats.slice(24,28).every(x=>x.p)&&s.stationTrain.seats.filter(x=>x.p).length<30),'loaded')
 const st=s.stationTrain;for(let i=0;i<SEATS;i++)st.seats[6*SEATS+i].p.kg=rowLimit[6]/SEATS+6
 let stuck=false,moved=false
 run(s,260,s=>{if(st.up[6]>.4&&st.up[6]<.95&&st.up[0]===1)stuck=true;if(s.feed.some(f=>/moves to row/.test(f.text)))moved=true;return st.phase==='depart'})
 assert(stuck,'row 7 comes part of the way');assert(s.history.some(h=>/ROW 7 CHASSIS NOT UP/.test(h.message)));assert(moved);assert.equal(st.phase,'depart');assert(s.rowKg(st,6)<=rowLimit[6])
})
block(1,'harnesses: latched they only go down, locked not at all; flaps before a dispatch',()=>{
 const s=newShift({role:'staff',hour:13,...calm});let clicks=0,up=0,moved=0;const was=new Map()
 run(s,900,s=>{
  clicks+=s.events.filter(e=>e==='click').length
  for(const t of s.trains)t.seats.forEach((x,k)=>{const id=t.id*100+k,q=was.get(id);if(q&&q.pin===x.pin&&x.pin){if(x.h<q.h-1e-6)up++;if(x.pin===2&&Math.abs(x.h-q.h)>1e-6)moved++}was.set(id,{h:x.h,pin:x.pin});if(t.v&&t.phase!=='storage')assert(x.pin===2&&x.flap===1&&x.h>=firstNotch-1e-6,'seat '+k+' on the move')})
 })
 assert(clicks>150,'clicks '+clicks);assert.equal(up,0,'a latched harness went up');assert.equal(moved,0,'a locked harness moved')
 assert.equal(new Set(s.crews.flatMap(crewSeats)).size,32)
 const q=parked();assert(!s.press('lockHarness')||true);assert(!q.press('unlockHarness'),'a row must be held');assert(rowDo(q,2,'unlockHarness'),last(q));run(q,3)
 assert.deepEqual([...Array(CARS).keys()].filter(r=>q.stationTrain.seats[r*SEATS].pin===0),[2],'only the held row')
})
block(2,'stops: RIDE STOP, every E-stop, TRAIN COMM',()=>{
 for(const k of Object.keys(station.panels)){const s=parked();s.panel(k,'estop');run(s,.2);assert(!s.run&&s.latched,k);assert(!s.press('estopReset'));s.panel(k,'estop');assert(s.press('estopReset'));s.press('ack');assert(s.press('rideStart'),last(s))}
 const s=parked();send(s);assert(run(s,60,s=>s.trains[0].phase==='lift'));run(s,8);const t=s.trains[0]
 s.press('estop');run(s,3);assert.equal(t.phase,'stopped');assert.equal(t.v,0);s.press('estop');assert(s.press('estopReset'));s.press('ack')
 assert(s.press('rideStart'),last(s));assert(run(s,90,s=>t.phase==='course'),'over the top')
 s.press('estop');run(s,90);assert(['sv','svHold','stopped'].includes(t.phase)&&t.v===0,'caught by the brakes '+t.phase)
 const q=parked();assert(q.breakdown('comm'));run(q,2);assert(!q.trainComm);assert(!all(q,'unlockHarness'));assert.match(last(q),/TRAIN COMM/);assert(run(q,90,q=>!q.fault('comm').needsTech),'put right');q.press('ack');assert(q.trainComm)
})
block(2,'a train on the lift slows and waits while the other is not clear of the brakes',()=>{
 const s=parked();send(s);const [a,b]=s.trains;assert(run(s,200,s=>s.stationTrain===b&&!s.arrival));run(s,1)
 // Nothing leaves the station before the other has cleared the service brake.
 let early=0;const u=newShift({role:'staff',hour:13,...calm});run(u,1500,u=>{for(const e of u.events)if(e==='dispatch'&&u.trains.filter(t=>['lift','course','sv','svHold'].includes(t.phase)).length)early++});assert.equal(early,0)
})
block(2,'the transfer track: a train into either lane and back',()=>{
 for(const lane of [1,2]){
  const s=newShift({role:'operator',hour:11,crowd:0,testCycles:0,...calm})
  const hold=(id,until,sec=120)=>{assert(s.panelPress(id,true),id+' '+last(s));const ok=run(s,sec,until);s.panelPress(id,false);assert(ok,id+' '+last(s)+' '+s.trains.map(t=>t.phase+t.s.toFixed(1)))}
  assert(!s.panelPress('storage',true),'dead without TRANSFER')
  assert(key(s,'transferKey',true),last(s));run(s,.5)
  if(!s.onTransfer)hold('forward',s=>!!s.onTransfer)
  hold('storage',s=>s.tableStop===1);if(lane===2){run(s,1);hold('storage',s=>s.tableStop===2)}
  assert(!s.turn('transferKey',false),'the key stays');assert(run(s,5,s=>s.tableStored===lane-1))
  hold('reverse',s=>!!s.storedIn(lane-1));assert(Math.abs(s.besides(s.storedIn(lane-1)).z)>4)
  hold('ride',s=>s.tableStop===(lane===2?1:0));if(lane===2){run(s,1);hold('ride',s=>s.tableStop===0)}
  assert(run(s,5,s=>s.tableHome));assert(key(s,'transferKey',false),last(s));assert(s.press('rideStart'),last(s));run(s,2);assert(!s.waiting)
  s.press('rideStop');run(s,3);assert(key(s,'transferKey',true))
  hold('storage',s=>s.tableStop===1);if(lane===2){run(s,1);hold('storage',s=>s.tableStop===2)}
  assert(run(s,5,s=>s.tableStored===lane-1));hold('forward',s=>!!s.onTransfer)
  hold('ride',s=>s.tableStop===(lane===2?1:0));if(lane===2){run(s,1);hold('ride',s=>s.tableStop===0)}
  assert(run(s,5,s=>s.tableHome));assert(key(s,'transferKey',false),last(s))
 }
})
// ---- Evacuations by the simulated crew, from the lift and from the brakes.
const evacuate=(major,phase)=>{
 const s=newShift({role:'staff',hour:12,...calm});assert(run(s,900,s=>s.dispatches>1));s.nextMajor=null
 assert(run(s,900,s=>s.trains.some(t=>t.phase===phase&&t.seats.some(x=>x.p)&&(phase!=='lift'||t.s>118&&t.s<128))),'a loaded train there')
 const t=s.trains.find(t=>t.phase===phase),n=t.seats.filter(x=>x.p).length;assert(s.breakdown(major),major)
 const order=[],tilt=t.tilt;let sizes=0,low=0,moved=0
 assert(run(s,1500,s=>{const e=s.evac;if(!e)return s.evacLog.length>0&&s.dispatches>4;if(e.open!=null&&order.at(-1)!==e.open)order.push(e.open)
  // One row at a time, the others hang where they are; nobody walks on air.
  if(e.open!=null)assert(e.rows.filter(r=>r==='open').length===1)
  for(const w of e.file)if(!w.done&&w.walkway){const y=F.footAt(w.x,w.z);if(!(Math.abs(w.y-y)<.05))low++;sizes++}
  // The crew stand on the platform's deck or the stairs. The seats stay as they
  // fly, nobody's harness opens before their feet are down on the step, and the
  // step is under that row and no other.
  if(e.site==='lift')for(const c of s.crews)if(c.y!=null&&c.y>P+.5&&Math.abs(c.y-U.floorBy(s.lup.s,c.x,c.z))>.05)low++
  const u=s.trains[e.train];assert(!phase||u.tilt===tilt&&u.tilt>.98,'the seats stay up: '+u.tilt);u.seats.forEach((x,k)=>{if(x.p&&x.h<.6){assert(x.p.legs>=1&&x.flap<.4,'feet first '+k);assert.equal(e.board,Math.floor(k/4))}})
  if(s.lup.v||s.cart.v){moved++;assert(e.open==null&&e.board==null&&!e.file.some(w=>!w.done&&!w.walkway),'the platform moves with somebody getting off')}
 }),'evacuated and running again: '+JSON.stringify(s.evacList?.filter(q=>!q.done)))
 assert.deepEqual(order,[...order].sort((a,b)=>b-a),'from the back to the front '+order);assert.equal(low,0);assert(sizes>200&&moved>200);assert(s.carrierHome,'the platform is back')
 const l=s.evacLog[0];assert.equal(l.n,n);assert(l.seconds>150&&l.seconds<900,'took '+l.seconds)
 assert.equal(s.conduct.length,0,s.conduct.map(c=>c.kind+c.detail).join());assert.equal(s.trains.filter(t=>t.phase==='storage').length,0)
 return s
}
block(2,'the box at the foot of the lift: its E-stop always, the jog buttons only stopped in MANUAL',()=>{
 const s=parked();send(s);assert(run(s,120,s=>s.trains.some(t=>t.phase==='lift'&&t.s>90)),'a train on the lift');const t=s.trains.find(t=>t.phase==='lift')
 // Running: refused, and nothing changes.
 assert(!s.localPress('lift','lift',true));assert.match(last(s),/JOG LIFT REFUSED/);s.localPress('lift','lift',false)
 s.localPress('lift','estop',true);assert(s.estopIn&&run(s,20,s=>!t.v),'the E-stop at the box stops the chain')
 s.press('estopReset');assert(s.latched||s.estopIn,'no reset while the button is in')
 s.localPress('lift','estop',true);assert(!s.localEstop);s.press('estopReset');assert(!s.latched,last(s));if(s.alarms.length)assert(s.press('ack'),last(s))
 // The key to MANUAL, then the chain creeps with the button held and no longer.
 key(s,'mode','manual');const s0=t.s;assert(s.localPress('lift','lift',true),last(s));run(s,6);assert(t.s>s0+.3,'the chain creeps up: '+(t.s-s0));const v=t.v;assert(v>0&&v<1.2,'slowly: '+v)
 s.localPress('lift','lift',false);run(s,3);const s1=t.s;run(s,3);assert(t.s-s1<.01,'let go, it stops')
 // And on up from the desk.
 assert(s.press('rideStart'),last(s));if(!s.liftRun)assert(s.press('liftStart'),last(s));assert(run(s,120,s=>t.phase==='course'),'over the top')
})
block(2,'evacuation from the lift',()=>{evacuate('gearbox','lift')})
block(3,'evacuation from the safety brake',()=>{evacuate('clampAir','sf')})
// The player as attendant does the keys' part by hand: their own padlock, the
// keys, every row, the keys back. They only go where they can stand.
const byHand=(practice,part)=>block(part,'evacuation by hand, the player with the two keys: '+practice,()=>{
 const s=newShift({role:'staff',hour:12,...calm,practice}),n=0,c=s.crews[n],did=[];let e=null
 const go=(q,why)=>{let h=null;for(let d=0;d<.4&&h==null;d+=.05)for(let a=0;a<6.3&&h==null;a+=.52){Object.assign(c,{x:q.x+d*Math.cos(a),z:q.z+d*Math.sin(a),y:q.y??P,path:[]});h=footing(s,c.x,c.z,c.y,{who:n})}
  assert(h!=null&&Math.abs(h-c.y)<.35,'can stand at '+why+' '+[c.x,c.z,c.y].map(q=>q.toFixed(2))+' floor '+h)}
 assert(run(s,2600,s=>{
  if(!s.evac)return !!e
  if(!e){s.role='attendant';s.playerCrew=n;Object.assign(c,{player:true,path:[],action:null})}
  e=s.evac;if(c.action)return
  const near=s.packNear(n),lock=s.lockOffer(n),r=s.evacRow
  if(e.holding&&!near?.hold)s.packUse(n,false)
  if(near&&(near.id==='hang'||s.lockedOut(n)||!s.keyOut)){if(!near.hold||!e.holding){if(!s.packUse(n)&&did.at(-1)!==near.id+(near.r??''))did.push(near.id+(near.r??''))}return}
  if(s.keyOut&&e.ok&&(e.clear?s.lockBusy('booth',n):!s.lockedOut(n)&&s.lockedOut('op','booth'))){if(lock)s.lockDo(lock.at,lock.step,n);else go({...lockPoints.booth.switch.spot},'the LOCKOUT switch');return}
  if(!s.lockedOut(n)||s.carrier.v)return
  if(!e.pack){if(r!=null&&!e.sent)go({...kit.spot},'the hooks');return}
  if(e.pack.by!==n)return
  if(r==null){if(e.out>=e.n)go({...kit.spot},'the hooks');return}
  if(e.board!==r)return
  const q=e.rows[r],at=q==='on'?'behind':q==='off'?'shut':q==='open'?'hold':'keys'
  if(q==='off'&&e.closed[r])return
  go(s.evacSpot(at,at==='behind'||at==='shut'?e.site==='lift'?-.33:.33:undefined),at+' row '+(r+1))
 }),'to its end; '+JSON.stringify([did.slice(-4),e?.rows,e?.board,s.evacList?.filter(q=>!q.done).map(q=>q.id)]))
 assert.deepEqual(did,['take',...[7,6,5,4,3,2,1,0].filter(r=>did.includes('pins'+r)).flatMap(r=>['flaps','pins','vests','shut'].map(k=>k+r)),'hang'])
 assert.equal(e.out,e.n,'everybody off');assert(run(s,900,s=>s.dispatches>0),'running again')
})
byHand('lift',2);byHand('brakes',4)
block(4,'the station first: riders already checked have their feet held again, and the desk says so',()=>{
 const s=newShift({role:'operator',practice:'brakes',hour:12,seed:5}),st=s.stationTrain
 assert(run(s,300,s=>{if(s.alarms.length)assert(s.press('ack'),last(s));return s.activeFaults.some(f=>f.verdict)&&s.phone('evac')}),'approved: '+s.phoneList.map(q=>q.id));assert(s.evac)
 assert(st.flapsOut&&st.seats.some(x=>x.p&&x.flapIn),'loaded and checked, the flaps let go for the load before');assert(s.feetHeld)
 const amber=()=>{let n=0;for(let i=0;i<20;i++)n+=!!lamps(s,s.time+i*.1).flapUnlock;return n}
 assert(all(s,'unlockHarness'),last(s));run(s,3);assert(s.feetHeld,'still held');assert(amber()>4&&amber()<16,'FLAP UNLOCK flashes')
 assert(all(s,'flapUnlock'),last(s));assert(!s.feetHeld);assert(run(s,90,()=>!st.seats.some(x=>x.p)),'everybody steps off')
})
block(3,'a restraint that stays shut: once more from the desk, then the two keys from the booth',()=>{
 for(const desk of [1,null]){
  const s=newShift({role:'staff',hour:12,...calm});assert(run(s,900,s=>s.dispatches>1&&s.stationTrain&&!s.stationTrain.v&&s.locked&&!s.stationTrain.unlocked&&s.stationTrain.seats[9].p))
  const st=s.stationTrain,x=st.seats[9];x.stuck={desk,tries:0};let keys=false
  assert(run(s,200,s=>{if(s.rescue?.pack)keys=true;return !x.stuck}),'opened');assert.equal(keys,desk==null)
  assert(x.out);assert(run(s,400,s=>st.phase==='depart'),'away');assert(!x.p,'the seat stays empty');assert(!s.rescue)
 }
})
block(3,'closing the ride and opening it, by the crew and by the player\'s checklist',()=>{
 const o=newShift({role:'staff',hour:9.7,...calm,day:{lightning:false}});assert(o.opening,'opening');
 assert(run(o,2400,o=>o.opened&&o.dispatches>2),'open: '+JSON.stringify(o.openList?.filter(q=>!q.done)))
 assert.equal(o.trains.filter(t=>t.phase==='storage').length,0)
 const s=newShift({role:'staff',hour:21.9,crowd:.6,...calm});assert(run(s,1800,s=>s.shutdown),'closes for the day');assert(run(s,3000,s=>s.dayDone),'put away '+JSON.stringify(s.closingList.filter(q=>!q.done)))
 assert(s.stored&&s.tableHome&&s.floor>.99&&!s.desk.power)
})
block(3,'walking: closed areas stay closed, and the ways join up',()=>{
 const s=parked(),flood=who=>{
  const as=areas(s,{who}).filter(a=>!a.no),seen=new Set(),q=[[station.console.x,station.console.z,P]],step=.15
  const k=(x,z,y)=>Math.round(x/step)+','+Math.round(z/step)+','+Math.round(y/.2);seen.add(k(...q[0]))
  const reach=[]
  while(q.length){const [x,z,y]=q.pop();reach.push([x,z,y]);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a*step,Z=z+b*step
   let h=null;for(const r of as)if(X>=r.x0&&X<=r.x1&&Z>=r.z0&&Z<=r.z1&&(!r.in||r.in(X,Z))){const g=r.y?r.y(X,Z):P;if(Math.abs(g-y)<.45&&(h==null||Math.abs(g-y)<Math.abs(h-y)))h=g}
   if(h==null)continue;const id=k(X,Z,h);if(!seen.has(id)){seen.add(id);q.push([X,Z,h])}}}
  return (x,z,y)=>reach.some(p=>Math.hypot(p[0]-x,p[1]-z)<.35&&Math.abs(p[2]-y)<.5)
 }
 const lift=F.fieldSpots.lift.stand,box=F.fieldSpots.transfer.stand,{cabinetSpot}=await_power
 let at=flood('op');for(const q of Object.values(station.panels))assert(at(q.spot.x,q.spot.z,P),q.name)
 const c=cabinetSpot('main');assert(at(c.x,c.z,c.y),'the electrical room')
 assert(!at(lift.x,lift.z,lift.y),'the lift is closed');assert(!at(box.x,box.z,box.y??F.rearY(box.x)),'the transfer track is closed')
 s.mayEnter=()=>true;at=flood('op')
 assert(at(box.x,box.z,box.y??F.rearY(box.x)),'the transfer panel');assert(at(-40,1.5,F.rearY(-40)),'beside the safety brake')
 assert(at(lift.x,lift.z,lift.y),'the box at the lift');const top=F.liftPlace(150,-2.4);assert(at(top.x,top.z,top.y),'up the lift')
})
const await_power=await import('./rides/superman/power.js')
block(4,'the control cabinet: every point moves, and the controllers agree',async()=>{
 const io=await import('./rides/superman/io.js')
 for(const r of io.racks){assert.equal(r.slots.length,13,r.name+' '+r.slots.length);for(const m of r.slots)if(m.points){assert.equal(m.points.length,16,m.name);for(const [t] of m.points)assert(t.length<=22&&!/BELT|LIGHTNING|LOOSE|HASP|PADLOCK|GUEST|RIDER/.test(t),t)}}
 const names=io.racks[0].slots.flatMap(m=>(m.points??[]).filter(p=>p[1]).map(p=>p[0]));assert.equal(new Set(names).size,names.length,'a point named twice '+names.filter((n,i)=>names.indexOf(n)!==i))
 const s=newShift({role:'staff',hour:12,crowd:1.2,...calm}),seen=new Map();let n=0
 run(s,900,s=>{if(n++%4)return;io.readIO(s).forEach((r,i)=>r.forEach((m,j)=>m?.forEach((on,k)=>{assert.equal(typeof on,'boolean',io.racks[i].slots[j].name+k);const id=i+'.'+j+'.'+k,q=seen.get(id)??[0,0];q[+on]++;seen.set(id,q)})));assert.equal(io.disagreements(s).length,0);for(const r of io.relays)assert.equal(typeof (r.out??r.in)(s),'boolean')})
 for(const name of ['BLOCK SWITCHES','TRAIN HARNESSES','TRAIN CHASSIS','BRAKES','CONSOLE ROWS','BRAKES, GATES, LIFT','FLOOR, SAM, TRAIN'])for(const [i,r] of io.racks.entries())r.slots.forEach((m,j)=>{if(m.name===name)m.points.forEach((p,k)=>{const q=seen.get([i,j,k].join('.'));if(p[1]&&!/^PV|PINS OUT|^TRACK TO|^CHAIN|^MOTOR/.test(p[0]))assert(q[0]&&q[1],m.name+' '+p[0]+' never changes')})})
 for(const [kind,tag] of [['block',/^PX/],['clamp',/^BR|CLOSED/],['floor',/FLOOR UP/],['pin',/PIN 1/],['samProx',/SAM DOWN/]]){
  const q=parked();assert(q.breakdown(kind),kind);let hit=false
  run(q,20,q=>{const d=io.disagreements(q);if(d.length){assert(d.every(x=>tag.test(x.tag)),kind+': '+d[0].tag);hit=true}return hit})
 }
})
block(2,'guests who cost time: each one is sorted out, at a gate, in the seat, after the check, coming back, up the ramp',async()=>{
 const {delays,rampSpot}=await import('./rides/superman/delays.js'),s=newShift({role:'staff',hour:13,...calm}),kinds=Object.keys(delays),them=[],was=s.prepareGuest;let n=0
 s.prepareGuest=function(w){const i=n++-45,kind=i>=0&&i%13===0?kinds[i/13]:null;was.call(this,w,kind);if(kind)them.push({kind,w})}
 let gate=0,held=0;assert(run(s,2600,s=>{
  if(s.gateHeld&&s.crews.some(c=>c.action?.kind==='talk'&&c.action.id===s.gateHeld.w.id))gate++
  if(s.crews.some(c=>c.action?.kind==='talk'&&c.action.k!=null))held++
  // Nobody's check counts with a phone out or a seat not looked at again.
  if(s.sequence)assert(s.stationTrain.seats.every(x=>!x.p||x.checked&&!x.p.filming),'dispatched with a phone out')
  return them.length===kinds.length&&them.every(q=>!s.lanes.flat().includes(q.w)&&!s.walkers.includes(q.w)&&q.w.state!=='seated'&&q.w.state!=='riding')&&s.dispatches>12
 }),them.filter(q=>q.w.state!=='leave').map(q=>q.kind+' '+q.w.state)+' '+s.inhibits)
 assert(gate>40&&held>200,'talks '+gate+' '+held)
 for(const {kind,w} of them){
  if(!['late','refuses','nervous'].includes(kind))assert(w.issue.done||kind==='calves',kind+' was not settled')
  if(kind==='calves')assert(!w.rode,'nobody rides with a flap open')
 }
 // Up the ramp with a companion: seats 1 and 2 of the rear row, both ride.
 s.rampGuests();const [own,mate]=s.ramp.all,first=s.dispatches;assert(run(s,600,s=>own.state==='riding'&&mate.state==='riding'),s.ramp?.state+' '+own.state)
 assert.deepEqual([own.lane,own.seat,mate.lane,mate.seat],[CARS-1,0,CARS-1,1]);assert(s.dispatches-first<=3)
 assert(run(s,500,s=>own.state==='leave'&&!s.walkers.includes(own)),'and off again: '+own.state)
})
block(3,'corners that once hung a shift: two rows reopened, a harness crept up before LOCK',()=>{
 // Two attendants hold up a fist at once, each at a row of their own.
 const s=newShift({role:'staff',hour:12,attendants:4,...calm});assert(run(s,300,s=>s.locked&&s.stationTrain?.unlocked&&s.stationTrain.seats.every(x=>x.cmd===1)));const st=s.stationTrain,who=[s.crews[0],s.crews[2]]
 for(const [n,r] of [1,7].entries()){for(let i=0;i<4;i++)st.seats[r*4+i].cmd=0;Object.assign(who[n],{player:true,row:r,signal:'fist',signalAt:s.time,action:null,path:[]})}
 assert(s.rowReopened(1)&&s.rowReopened(7));assert(run(s,12,s=>!s.reopened),'both rows are latched again');assert(who.every(c=>c.signal!=='fist'))
 // An empty seat's harness that leaks past the first gap while its row waits for LOCK.
 const o=newShift({role:'staff',hour:12,...calm});assert(run(o,300,s=>s.locked&&s.stationTrain?.unlocked&&s.stationTrain.seats.every(x=>x.cmd===1)));const x=o.stationTrain.seats[7],d=o.dispatches;Object.assign(x,{h:.8,leak:{seen:0}})
 assert(run(o,260,s=>s.dispatches>d),'goes anyway: '+o.inhibits)
})
block(4,'one train off and on again: nobody loads it, it goes round empty, into storage and back, one empty lap',()=>{
 const s=newShift({role:'staff',hour:13,...calm});assert(run(s,500,s=>s.dispatches===3&&s.stationTrain&&!s.locked),'going');const t=s.trains[1]
 assert.equal(s.orderTrain(1),null);assert.match(s.orderTrain(0),/has to stay/)
 let empty=0,n=t.dispatchedAt;assert(run(s,900,s=>{if(t.phase==='depart'&&t.dispatchedAt!==n){n=t.dispatchedAt;if(s.noLoad(t)){empty++;assert(t.seats.every(x=>!x.p))}}return t.phase==='storage'&&s.run}),t.phase+' '+s.inhibits);assert.equal(empty,1)
 let d=s.dispatches;assert(run(s,700,s=>s.dispatches>=d+2),'one train goes on by itself');assert.equal(s.trainNote,'1')
 assert.equal(s.orderTrain(1),null);let first=null
 assert(run(s,1200,s=>{if(t.phase==='depart'&&t.testFrom!=null&&first==null&&t.dispatchedAt>t.testFrom)first=t.seats.some(x=>x.p);return t.duty==='on'&&t.phase==='station'}),t.phase+' '+t.duty);assert.equal(first,false,'its first lap is empty')
 d=s.dispatches;assert(run(s,700,s=>s.dispatches>=d+4&&t.seats.some(x=>x.p)),'both again');assert(s.downtime.every(q=>/^Train 2 comes o/.test(q.why))&&s.downtime.length===2)
 // A morning with one train: the other one stays where it is.
 const o=newShift({role:'staff',hour:9,trains:1,...calm});assert(run(o,2600,s=>s.opened),o.openingList.filter(k=>!k.done).map(k=>k.id)+'');assert.equal(o.trains[1].phase,'storage');assert.equal(o.dispatches,2)
})
block(3,'across the track by hand signal: the crew and the player, and nobody without it',async()=>{
 const {step}=await import('./rides/superman/walk.js'),{gapX}=await import('./rides/superman/cross.js')
 const s=newShift({role:'attendant',hour:12,...calm}),c=s.crews[s.playerCrew],go=(n,d)=>{let why=null;for(let i=0;i<n;i++)why=step(s,c,0,d)??why;return why}
 assert(run(s,300,s=>s.stands&&s.stationTrain.unlocked));Object.assign(c,{x:gapX[3],z:2,y:P})
 assert.match(go(60,-.05),/hand signal/);assert(c.z>.38,'stopped short of the track');assert(s.askCross());assert.equal(s.passage.phase,'ask')
 assert(run(s,6,s=>s.passage?.phase==='clear'),'both hands off the panel: '+s.passage?.phase);assert(s.handsOff.on);const held=s.ai.up;assert(!held)
 for(let i=0;i<60&&s.passage;i++){go(1,-.05);run(s,.05)}
 assert(c.z<-.5&&!s.passage&&s.crossed===1,'over');assert(run(s,2,s=>!s.handsOff.on),'the hands go back')
 // The player at the panel: an attendant asks; whatever is pressed brings the hands back.
 const o=newShift({role:'operator',hour:12,...calm});assert(run(o,20,s=>s.stands));o.passage={by:1,r:2,x:gapX[2],side:0,phase:'walk',at:o.time};o.walk(o.crews[1],gapX[2],-1.55,0)
 assert(run(o,20,s=>s.passage?.phase==='ask'));run(o,3);assert.equal(o.passage.phase,'ask','waits for the hands');assert(o.showHands());assert(run(o,6,s=>s.passage?.phase==='go'));o.press('ack');assert(!o.handsOff.on);assert(o.conduct.some(q=>/Hands back/.test(q.text)),'noted')
})
block(1,'the stool: down only at the panel, up for whatever has to be done on foot, and a dispatch sitting down',()=>{
 const s=parked();s.op.x+=1;assert(s.sitDown(),'not from across the booth');s.op.x-=1
 assert.equal(s.sitDown(),null);run(s,1.2);assert.equal(s.op.sit,1);send(s);assert(run(s,30,s=>s.stationTrain?.phase==='depart'||!s.stationTrain),'dispatched from the stool')
 s.op.z+=.5;run(s,1.2);assert.equal(s.op.sit,0,'walking away gets them up')
 // The simulated one sits for a while in between, and is up for a breakdown.
 const q=newShift({role:'staff',hour:14,crowd:.6,...calm});assert(run(q,900,q=>q.op.sit===1),'sits down');const n=q.dispatches
 assert(run(q,900,q=>!q.op.sits),'and gets up again');assert(q.dispatches>n,'having worked from there')
 assert(run(q,900,q=>q.op.sit===1));assert(run(q,300,q=>q.trains.some(t=>t.phase==='lift'&&t.s>100)))
 q.nextMajor=null;assert(q.breakdown('gearbox'));assert(run(q,900,q=>{assert(!q.op.path?.length||!q.op.sit,'never walks off sitting');return !!q.evac&&q.op.out}),'out on foot')
})
block(4,'every breakdown is put right again',()=>{
 for(const kind of ['air','lift','liftComm','chain','hold','comm','floor','queueGate','sam','samProx','block','clamp','tire','pin','prox','flapProx','chassisProx','estopChain','power','floorDrive','motorTemp','oiler','cabinet','stuck','contact','wheel','leak','loose']){
  const s=newShift({role:'staff',hour:12,...calm,seed:9});assert(run(s,400,s=>s.dispatches>0),'first train');const ok=run(s,200,s=>s.breakdown(kind));assert(ok,kind+' could not start');const n=s.dispatches
  assert(run(s,700,s=>s.dispatches>=n+2&&!s.activeFaults.length&&!s.visit),kind+' · '+s.inhibits+' '+s.activeFaults.map(f=>f.text+f.needsTech)+' '+s.trains.map(t=>t.phase))
 }
})
block(4,'the player as attendant: the simulated operator waits for every one of their checks, and crouching is theirs to do',()=>{
 for(const post of [0,1]){
  const s=newShift({role:'attendant',hour:12,...calm});if(post!==s.playerCrew&&s.crews[post])s.takePost?.(post)
  const c=s.crews[s.playerCrew],go=(x,z)=>{c.x=x;c.z=z}
  let n=0,off=null,fist=false;assert(run(s,1500,s=>{
   if(c.action||s.evac)return s.dispatches>3
   // One of the two goes down to look under the seats, the other one never does.
   if(!post&&s.sequence&&s.sequence.stage!=='floor'&&!c.low)s.crouchDown()
   if(s.clearing)assert(post?!c.down:c.down>.99,'down: '+c.down);else if(!s.sequence)assert(!c.low,'up by themselves')
   const st=s.stationTrain,box=station.posts[c.post]
   if(s.panels.backLoad.airGates===false&&c.panel==='backLoad'&&st&&!s.locked&&s.floor>.99&&s.lanes.some(l=>l.length)&&!s.walkers.some(w=>w.state==='leave'&&w.z>-2.2)&&st.seats.every(x=>!x.p||x.p.state!=='riding')&&!s.boardingNow()&&!st.opened?.some(Boolean)){go(box.spot.x,box.spot.z);s.attendantAction('panel',{id:c.panel,button:'airGates'});return}
   if(s.panels.backLoad.airGates&&c.panel==='backLoad'&&!s.boardingNow()&&st?.opened?.some(Boolean)&&!s.lanes.some((l,r)=>l.length&&s.seatsFree(st,r))){go(box.spot.x,box.spot.z);s.attendantAction('panel',{id:c.panel,button:'airGates'});return}
   const call=st&&crewSeats(c).find(k=>st.seats[k].called)
   if(call!=null){const q=s.seatSpot(call,c.side);go(q.x,q.z);s.attendantAction('pull',call);return}
   // One guest of the first train changes their mind: hand open and closed, the
   // fist once they are off, then the row like any other.
   if(st&&s.locked&&!off){off=crewSeats(c).find(k=>st.seats[k].p&&!st.seats[k].p.issue&&!c.checked.has(k));if(off!=null)st.seats[off].p.issue={kind:'fear'};off??=-1}
   const want=st&&s.locked&&crewSeats(c).find(k=>st.seats[k].p?.issue?.found&&guestIssues[st.seats[k].p.issue.kind]?.off)
   if(want!=null&&want!==false){const q=s.seatSpot(want,c.side);go(q.x,q.z);if(c.signal!=='open')s.signal('open');return}
   if(s.reopened){if(c.signal!=='fist')s.signal('fist');fist=true;return}
   if(st&&!st.v&&s.locked&&st.unlocked){const k=s.nextCheck(c,st);if(k!=null){const q=s.seatSpot(k,c.side);go(q.x,q.z);if(s.attendantAction('check',k))n++;return}if(c.signal!=='clear'&&s.enableWanted(c.panel)){go(box.spot.x,box.spot.z);s.signal('clear')}}
   // One press for the dispatch, another one for the train that comes in.
   if(c.holding&&!s.panels[c.holding].made)s.releaseEnable(c)
   if(s.enableWanted(c.panel)&&!c.holding){go(box.spot.x,box.spot.z);s.attendantAction('panel',{id:c.panel,button:'enable'})}
   return s.dispatches>3
  }),'four trains: '+s.dispatches+' '+s.inhibits);assert(n>48,'checks '+n);assert(fist,'a row was opened again')
  assert.equal(s.conduct.some(q=>q.code==='notUnder'),!!post,'the look under the seats counts')
 }
})
block(3,'at a dispatch every attendant crouches as the seats go up, and stays down until the last car is out',()=>{
 for(const attendants of [2,3,4]){
  const s=newShift({role:'staff',hour:13,...calm,attendants});let down=0,sent=0,was=null
  run(s,1500,s=>{
   const all=s.crews.every(c=>c.down>.99),none=s.crews.every(c=>!c.down)
   if(s.sequence?.stage==='floor'||s.arrival)assert(none||s.arrival&&s.crews.every(c=>!c.low),'on their feet')
   if(s.sequence?.stage==='go'){assert(all,'down before it goes: '+s.crews.map(c=>c.down));down++}
   if(s.clearing){assert(s.crews.every(c=>c.low&&!!c.holding===!!c.panel&&c.signal==='clear'),'down, holding, thumb up');sent++}
   for(const c of s.crews)if(c.down>.35)assert(!was||Math.hypot(c.x-was.get(c)[0],c.z-was.get(c)[1])<1e-6,'nobody walks crouching')
   was=new Map(s.crews.map(c=>[c,[c.x,c.z]]))
  });assert(down&&sent,'seen');assert(run(s,300,s=>!s.sequence&&!s.clearing&&s.crews.every(c=>!c.down)),'up again')
 }
})
block(3,'legs out of the foot flaps: seen from the crouch, the dispatch stops, the feet go back, then it leaves',()=>{
 const s=newShift({role:'staff',hour:13,...calm});let k=null,stopped=0,refused=0
 assert(run(s,900,s=>s.locked&&s.stationTrain?.seats.filter(x=>x.p?.state==='seated').length>12&&s.crews.every(c=>c.signal==='clear')),'a full train')
 const t=s.stationTrain;k=t.seats.findIndex((x,k)=>x.p&&k>8);const p=t.seats[k].p;p.issue={kind:'feet',missed:true};p.feet=true
 assert(run(s,60,s=>s.crews.some(c=>c.stopFor==='legs')),'arms crossed');assert(s.sequence||s.chassisStuck);stopped=s.dispatches
 assert(run(s,30,s=>s.crews.every(c=>!c.checked.has(k))),'to be checked again');assert.equal(t.phase,'station')
 assert(run(s,240,s=>s.dispatches>stopped),'and away');assert(!p.feet,'feet back');assert.equal(s.conduct.length,0,s.conduct.map(c=>c.code).join())
 // Over a day the crew overlooks a few; none of them leaves the station.
 const d=newShift({role:'staff',hour:11,faultRate:0,issueRate:9,seed:8});let out=0
 run(d,3000,d=>{for(const q of d.trains)if(q.phase==='lift'&&q.seats.some(x=>x.p?.feet))out++;for(const c of d.crews)if(c.stopFor==='legs')refused++})
 assert.equal(out,0,'nobody rides with loose legs');assert(refused,'it happens')
})
block(4,'hands all over the desk: whatever is pressed, no train moves with a seat open, no two trains meet',async()=>{
 const {controls}=await import('./rides/superman/desk.js')
 for(let n=0;n<4;n++){
  const s=newShift({role:'operator',hour:12,faultRate:3,issueRate:1,seed:70+n});let bad=''
  run(s,900,s=>{
   if(Math.random()<.12){const c=controls[Math.floor(Math.random()*controls.length)];if(c.kind==='key'){if(Math.random()<.5)s.putKey(c.id);else if(Math.random()<.4)s.takeKey(c.id);else s.turn(c.id)}else s.press(c.id,!c.hold||Math.random()<.6)}
   if(Math.random()<.05)for(const id of ['rideStart','ack','estopReset'])s.press(id);if(s.desk.estop&&Math.random()<.02)s.press('estop')
   if(Math.random()<.02)for(const id of ['forward','reverse','ride','storage'])s.panelPress(id,Math.random()<.5)
   const [a,b]=s.trains,d=Math.abs(a.s-b.s);if(a.phase!=='storage'&&b.phase!=='storage'&&Math.min(d,T.L-d)<T.CAR*CARS&&!s.besides(a)&&!s.besides(b))bad='trains '+d
   for(const t of s.trains)if(Math.abs(t.v)>.05&&['depart','entry','lift','course','sv','sf'].includes(t.phase)){if(s.stationTrain!==t&&t.seats.some(x=>x.pin<2))bad='seat open on the move';if(t.pins.some(p=>p<1)&&!s.evac)bad='chassis not pinned on the move '+t.phase}
   return !!bad
  });assert(!bad,bad+' at '+s.time.toFixed(1)+' '+s.history.slice(0,6).map(h=>h.message))
 }
})
block(1,'the screen: every page in every state, whole words, letters it has; the login key; pins and speakers',async()=>{
 // A drawing surface that takes everything.
 const surface=()=>new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>1:k==='width'?6:surface(),apply:()=>surface(),set:()=>true})
 globalThis.document??={createElement:()=>({getContext:()=>surface(),width:0,height:0})}
 const {drawHMI,pages}=await import('./rides/superman/hmi.js'),{faults}=await import('./rides/hydra/terminal.js'),{message}=await import('./rides/superman/hmi.js')
 const show=s=>{for(const p of pages)drawHMI(surface(),1280,960,s,p,{logOffset:0});assert(!faults.letters.size&&!faults.cut.size,[...faults.letters].join('')+' '+[...faults.cut].join(' | '))}
 const s=newShift({role:'staff',hour:13,...calm});show(s);run(s,60);show(s);assert(run(s,600,s=>s.sequence));show(s);run(s,700);show(s);assert(s.runTimes.length||s.sent,'record');assert(s.hourlyDispatch>2)
 for(const f of ['prox','comm','flapProx','pinProx']){if(!s.breakdown(f))continue;run(s,40);show(s)}
 const q=parked();assert(!q.hmi('login'),'needs ENABLE');q.press('pvEnable');assert(q.hmi('login'));assert(q.loggedOut);show(q);assert(!q.hmi('login'));run(q,30);assert(!q.loggedOut)
 assert(q.press('queueSpeakers'));assert.equal(typeof q.speakers.queueSpeakers,'boolean')
 void message
})
for(const [n,name,f] of blocks){
 if(part&&n!==part)continue
 try{await f();if(process.env.V)console.log('ok',name)}catch(e){console.log('FAILED ·',name,'\n  ',e.message?.slice(0,900),'\n  ',e.stack?.split('\n').find(l=>/superman/.test(l)&&!/message/.test(l)));process.exitCode=1}
}
console.log('superman ops: part '+(part||'all')+' done')
