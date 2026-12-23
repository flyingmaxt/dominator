// Jersey Devil Coaster: the track against the measurements, the blocks, the
// station that never stops, the panel, the lap bars, the crew and what goes wrong.
import assert from 'node:assert/strict'
const T=await import('./rides/jerseydevil/track.js')
const {newShift}=await import('./rides/jerseydevil/shift.js')
const {station,levelAt,exitRoute,seatX}=await import('./rides/jerseydevil/platform.js')
const {path}=await import('./rides/jerseydevil/queue.js')
const {verify}=await import('./rides/jerseydevil/guests.js')
const {faultKinds}=await import('./rides/jerseydevil/faults.js')
const {controls}=await import('./rides/jerseydevil/desk.js')
const dt=.05,calm={faultRate:0,issueRate:0,seed:5}
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);if(each&&each(s)){s.events.length=0;return true}s.events.length=0}return false}
const last=s=>s.history[0]?.message
const {half,xAt}=T,nose=t=>xAt(t.s)+half

// ---- The track.
{
 const {frame,L}=T;let hi=0,steep=0,least=99,over=0,turn=0
 for(let s=0;s<L;s+=.25){
  const f=frame(s),p=f.p,g=frame(s+.25),q=g.p,d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
  assert(Math.abs(d-.25)<.004,'no jump at '+s+': '+d)
  turn=Math.max(turn,Math.acos(Math.min(1,f.t[0]*g.t[0]+f.t[1]*g.t[1]+f.t[2]*g.t[2]))/.25)
  hi=Math.max(hi,p[1]);if(s<200)steep=Math.max(steep,-f.t[1]);least=Math.min(least,p[1]);if(f.u[1]<-.5)over++
 }
 assert(Math.abs(L/T.FT-3000)<60,'published 3,000 ft: '+L/T.FT)
 assert(hi/T.FT>126&&hi/T.FT<131,'published 130 ft: '+hi/T.FT)
 const angle=Math.asin(steep)*180/Math.PI;assert(angle>86&&angle<88.5,'published 87 degrees: '+angle)
 assert(least>.5&&over>40&&turn<.3,'clear of the ground, upside down in places, no kink: '+[least,over,turn])
 // The player: the lift is dead straight. So are the station and the way in.
 const lift=frame(70).t
 for(let s=52;s<90;s+=.25){const f=frame(s);assert(Math.abs(f.p[2])<.002&&Math.abs(f.u[2])<.002&&Math.abs(f.t[1]-lift[1])<.0008,'straight lift at '+s+': '+[f.p[2],f.u[2],f.t[1]-lift[1]])}
 for(let x=-28.6;x<14;x+=.25){const f=frame(T.sAt(x));assert(Math.abs(f.p[2])<.004&&Math.abs(f.p[1]-T.RAIL)<.004,'level station at '+x)}
 for(const l of [T.sensors,T.brakes,T.tires])for(const q of l)assert(q.s>=0&&q.s<L,q.id)
 // Every stretch between the final brakes and the lift has a tire within reach of the train.
 for(let s=842;s<L+37;s+=1)assert(T.tires.some(q=>Math.abs(q.s-s)<half||Math.abs(q.s+L-s)<half),'tires at '+s)
}
// ---- Four trains for an hour: rolling loading, the published pace, never close.
{
 const s=newShift({role:'staff',hour:13,crowd:1.4,...calm});let top=0,least=99,held=0,two=0,stand=0,course=0
 run(s,3600,s=>{
  for(const t of s.trains){
   top=Math.max(top,t.v);least=Math.min(least,s.ahead(t).gap)
   if(t.phase==='launch')for(const x of t.seats)assert(x.lock&&x.h>=verify,'open bar on the way to the lift')
   if(t.phase==='lift'&&!t.v)held++
   if(t.phase==='station'&&!t.v&&s.time>120)stand++
  }
  for(const id of ['course','course2','block','brakes'])assert(s.onTrack.filter(t=>t.phase===id).length<2,'two trains in '+id)
  if(s.platformTrains.length>1)two++
  if(s.lastCourse)course=s.lastCourse
  for(const c of s.crews)assert(Math.abs(c.z)>.9&&Math.sign(c.z)===(c.side?1:-1),c.post+' at '+c.x+','+c.z)
  for(const w of s.walkers)assert(!(w.x>station.booth.x0&&w.x<station.booth.x1&&w.z>station.booth.z0&&w.z<station.booth.z1),'guest in the booth')
 })
 assert(top*2.23694>55.5&&top*2.23694<59,'published 58 mph: '+top*2.23694)
 assert(least>1.4,'kept apart '+least)
 assert(s.cycles>=71&&s.cycles<=78,'trains an hour '+s.cycles);assert(s.riders>720,'riders '+s.riders)
 assert(two>20000,'two trains at the platform at once');assert(stand*dt<200,'the station keeps rolling: stood '+stand*dt+' s')
 assert(held*dt<60);assert(Math.abs(course-54)<2,'from the top to the final brakes in the video 54 s: '+course)
}
// ---- The panel, control by control, as in the picture.
{
 const ids=controls.map(q=>q.id);assert.deepEqual([...ids].sort(),['ack','bypass','enable','estop','estopReset','liftStart','liftStop','lockout','mode','opAck','power','prosafe','rideStart','rideStop','stationStart','stationStop'])
 const s=newShift({role:'operator',hour:9,crowd:0,testCycles:4,...calm})
 assert(!s.run);assert(!s.press('stationStart'));assert.match(last(s),/RIDE NOT STARTED/);assert(!s.press('liftStart'))
 s.turn('enable',false);assert(!s.press('rideStart'));assert.match(last(s),/OPERATOR ENABLE/);s.turn('enable',true)
 assert(s.press('rideStart'),last(s));assert.equal(s.lamps.rideStart,'on');assert.equal(s.lamps.liftStart,'flash')
 assert(s.press('liftStart'));assert(s.press('stationStart'));run(s,1);assert.equal(s.stationTrain.v,0,'the buzzer first');assert(s.lamps.buzzer)
 run(s,3);assert(Math.abs(s.stationTrain.v-T.speeds.creep)<.01,'then it creeps')
 // Without the operator's acknowledge the train stops at the end of the platform.
 const t=s.stationTrain;assert(run(s,60,s=>t.waiting),'waits');run(s,5);assert(!t.v&&nose(t)<=T.holds.station+.01)
 assert(s.inhibitsOf(t).includes('OPERATOR ACKNOWLEDGE'),s.inhibits+'')
 assert(run(s,60,s=>s.ackReady(t)));assert.equal(s.lamps.opAck,'flash');assert(s.press('opAck'));assert(run(s,5,s=>t.phase==='launch'),last(s)+s.inhibitsOf(t))
 // LIFT STOP holds it on the chain, LIFT START takes it on; the next train keeps its distance.
 assert(run(s,20,s=>t.phase==='lift'&&t.s>60));assert(s.press('liftStop'));run(s,4);assert(!t.v&&t.phase==='lift');assert(s.stationOn)
 assert(s.press('liftStart'));assert(run(s,40,s=>t.phase==='course'))
 // STATION STOP stands the station only.
 assert(s.press('stationStop'));run(s,2);assert(s.platformTrains.every(t=>!t.v)&&t.v>5&&s.liftOn)
 // RIDE STOP: every train to its brakes, then it is off.
 assert(s.press('rideStop'));assert(run(s,90,s=>!s.run),'stopped');assert.equal(t.phase,'block');assert(Math.abs(t.s-T.marks.block)<.05)
 // Keys.
 s.turn('prosafe',false);assert(!s.press('rideStart'));assert.match(last(s),/PROSAFE/);s.turn('prosafe',true);assert(!s.press('rideStart'));assert(s.press('estopReset'));s.press('ack')
 s.turn('lockout',true);assert(!s.press('estopReset'));s.turn('lockout',false);assert(s.press('estopReset'))
 assert(s.press('rideStart'),last(s))
}
// ---- The dispatch, from the player: given early or late, held until the lift
// has the train; two trains at the platform, and it is only ever for the front one.
{
 // A shift the operator plays, everything else simulated; `ready` waits until
 // the front train is short of the end by `d` with another one behind it.
 const shift=()=>newShift({role:'operator',hour:13,crowd:0,testCycles:99,...calm})
 const start=s=>{for(const id of ['rideStart','liftStart','stationStart'])if(!s.lamps[id]||s.lamps[id]!=='on')s.press(id);return s}
 const two=(s,d,ok=()=>true)=>run(s,240,s=>{const t=s.stationTrain;if(!s.stationOn&&!s.over)s.press('stationStart');return t&&t.phase==='station'&&s.platformTrains.length>1&&s.toEnd(t)<d&&ok(t)})
 const send=s=>{const t=s.stationTrain;s.press('opAck');assert(run(s,60,s=>t.phase==='lift'),'sent: '+s.inhibitsOf(t));s.release('opAck');return t}
 const go=s=>{assert(run(s,200,s=>s.stationTrain&&s.toEnd(s.stationTrain)<4&&s.ackReady(s.stationTrain)),'ready: '+s.inhibits);return send(s)}
 // Early: it goes through without stopping, and the button may be let go of once the chain has it.
 let s=start(shift());go(s);assert(two(s,6,t=>s.stationTrain.enabled),s.inhibits+'')
 let t=s.stationTrain,next=s.platformTrains[1],slow=9;assert(!next.enabled)
 assert(s.press('opAck'),last(s));assert.equal(s.lamps.opAck,'on');assert(s.held(t)&&!s.held(next))
 assert(run(s,60,s=>{if(t.phase!=='lift')slow=Math.min(slow,t.v);return t.phase==='lift'}));assert(slow>T.speeds.creep*.8,'never stops: '+slow);assert(!t.waited)
 // Spent: still held down it does nothing for the train behind, which stops at the end and waits.
 assert(s.desk.opAck&&!s.hold);assert.equal(s.stationTrain,next);assert(run(s,120,s=>next.waiting),'the next one waits');run(s,8);assert(!next.v&&next.phase==='station'&&!s.held(next))
 assert(run(s,60,s=>next.enabled));assert.equal(s.lamps.opAck,'flash');assert(s.inhibitsOf(next).includes('OPERATOR ACKNOWLEDGE'));assert(!s.press('opAck'),'it is down already')
 assert(s.release('opAck'));assert(s.press('opAck'));assert(run(s,30,s=>next.phase==='lift'),'let go and pressed again it leaves');s.release('opAck')
 // Let go of between the platform and the lift: it stops there, and goes on with a new one.
 assert(two(s,3,t=>t.enabled));t=s.stationTrain;s.press('opAck');assert(run(s,60,s=>t.phase==='launch'&&t.v>.4));s.release('opAck');run(s,4)
 assert(!t.v&&t.phase==='launch'&&t.s+half<T.chainStart+1.6,'stopped before the lift');assert(s.history.some(h=>/STOPPED BEFORE THE LIFT/.test(h.message)))
 const behind=s.stationTrain;assert(behind!==t);run(s,60);assert(s.ahead(behind).gap>.5&&behind.phase==='station'&&!behind.v,'the one behind stands clear of it');assert.equal(s.toSend,t)
 assert(s.press('opAck'));assert.equal(s.hold.train,t.id);assert(run(s,20,s=>t.phase==='lift'));assert(!s.hold&&!s.held(behind));s.release('opAck')
 // No dispatch: it stops at the end of the platform and waits, however long.
 assert(run(s,120,s=>behind.waiting));run(s,40);assert(!behind.v&&behind.phase==='station'&&nose(behind)<=T.holds.station+.01);assert(run(s,60,s=>s.ackReady(behind)));send(s)
 // A bar that is not right: an early dispatch is lost at the end of the platform, and needs a new press once it is right.
 assert(two(s,6,t=>t.enabled));t=s.stationTrain;assert(s.press('opAck'));const x=t.seats[7];x.cycled=false;run(s,.2);assert(!t.enabled&&!s.hold,'ENABLE and dispatch lost');assert(run(s,60,s=>t.waiting));run(s,5)
 assert(!t.v&&t.phase==='station');s.release('opAck');assert(!s.press('opAck'));assert.match(last(s),/NOT TAKEN/);s.release('opAck');x.cycled=true;assert(run(s,40,s=>t.enabled),'ENABLE again');assert(t.phase==='station'&&!t.v);send(s)
 // The same with a bar that was never right: held from early on, the train still stops and waits.
 assert(two(s,8,t=>!t.enabled||true));t=s.stationTrain;t.seats[3].cycled=false;t.enabled=false;assert(s.press('opAck'));assert(run(s,60,s=>t.waiting));assert(!s.hold);t.seats[3].cycled=true;run(s,20);assert(!t.v&&t.phase==='station','a new press is needed');s.release('opAck');assert(run(s,20,s=>t.enabled));send(s)
 // STATION STOP takes both back; so does the attendant's red mushroom.
 for(const stop of [s=>s.press('stationStop'),s=>s.boxPress('stationStop',true)]){
  assert(two(s,5,t=>t.enabled));t=s.stationTrain;s.press('opAck');assert(stop(s));assert(!s.hold&&!t.enabled&&!s.stationOn);run(s,3);assert(s.platformTrains.every(t=>!t.v));s.boxPress('stationStop',false);s.release('opAck')
  assert(s.press('stationStart'),last(s));assert(run(s,60,s=>t.enabled));send(s)
 }
 // E-STOP with the button held.
 assert(two(s,5,t=>t.enabled));t=s.stationTrain;s.press('opAck');s.press('estop');assert(!s.hold);run(s,3);assert(!t.v&&t.phase==='station')
}
// ---- The unload side's box: ENABLE only with a proven front train, only for
// that one; the crew works it once the thumbs are up, or the player does.
{
 const s=newShift({role:'operator',hour:13,...calm});assert(!s.boxPress('enable',true));s.press('stationStart');s.boxPress('enable',false);let n=0,far=0
 assert(run(s,400,s=>{const t=s.stationTrain;if(t&&!t.v&&s.stationOn&&s.ackReady(t))s.press('opAck');if(s.desk.opAck&&!s.hold)s.release('opAck')
  for(const q of s.platformTrains)if(q.enabled){assert.equal(q,t,'only the front train');assert(s.proved(q)&&s.allClear(q))}
  for(const c of s.crews)if(c.action?.kind==='panel'){n++;far=Math.max(far,Math.hypot(c.x-station.box.x,c.z-station.box.z));assert.equal(c.post,'unloadCheck')}
  return s.dispatches>5}),s.inhibits+'');assert(n>50&&far<.75,'pressed at the box: '+[n,far])
 // Nobody presses it: the train stays, whatever the booth does.
 for(const c of s.crews)c.jobs=c.jobs.filter(j=>j!=='enable')
 assert(run(s,200,s=>{const t=s.stationTrain;return t&&!t.enabled&&t.waiting&&s.proved(t)}));const t=s.stationTrain;assert(!s.press('opAck'));assert.match(last(s),/UNLOAD ENABLE/);s.release('opAck');assert.equal(s.enableLamp,'flash')
 assert(s.boxPress('enable',true));s.boxPress('enable',false);assert.equal(s.enableLamp,'on');assert(!s.boxPress('enable',true));s.boxPress('enable',false);assert(s.press('opAck'));assert(run(s,30,s=>t.phase==='lift'))
}
{
 // The player as the unload attendant: lifts the bars, walks to the box, presses.
 const s=newShift({role:'attendant',post:'unload',attendants:2,hour:13,...calm}),me=s.crews[s.playerCrew];assert.equal(me.post,'unload');assert(!s.attendantAction('box','enable'),'out of reach')
 let sent=s.dispatches;assert(run(s,700,s=>{
  if(me.action||me.path.length)return s.dispatches>=sent+4
  const q=s.openNext(me);if(q){const p=s.seatSpot(q.t,q.k,1);if(Math.hypot(me.x-p.x,me.z-p.z)>1)s.walk(me,p.x+.2,p.z);else s.attendantAction('open',q.k,q.t.id)}
  else if(s.enableReady(s.stationTrain)&&s.allClear(s.stationTrain)){if(!s.attendantAction('box','enable'))s.walk(me,station.box.spot.x,station.box.spot.z,0)}
  return s.dispatches>=sent+4}),'four trains: '+[s.dispatches,sent,s.inhibits])
 assert(!s.shiftReport.conduct.length,JSON.stringify(s.shiftReport.conduct))
}
{
 // And with four on the platform: checks the unload side, thumb up, ENABLE.
 const s=newShift({role:'attendant',post:'unloadCheck',hour:13,...calm}),me=s.crews[s.playerCrew];assert.equal(me.post,'unloadCheck');const b=station.booth;assert(station.box.x>b.x0&&station.box.x<b.x1&&station.box.z>3,'across from the booth')
 const sent=s.dispatches;assert(run(s,700,s=>{
  if(s.dispatches>=sent+4)return true
  if(me.action||me.path.length)return false
  if(s.enableReady(s.stationTrain)&&s.allClear(s.stationTrain)){if(!s.attendantAction('box','enable'))s.walk(me,station.box.spot.x,station.box.spot.z,0);return false}
  const q=s.checkNext(me);if(q){const p=s.seatSpot(q.t,q.k,1);if(Math.hypot(me.x-p.x,me.z-p.z)>1)s.walk(me,p.x+.2,p.z);else s.attendantAction('check',q.k,q.t.id);return false}
  const t=s.platformTrains.find(t=>!t.clear[me.i]);if(t&&t.seats.every(x=>x.checks[me.i]))s.signal('clear')
  return false}),'four trains: '+[s.dispatches,sent,s.inhibits]);assert(!s.shiftReport.conduct.length,JSON.stringify(s.shiftReport.conduct))
}
// ---- E-STOP: all of it stands; one on the course runs on to the block brake.
{
 const s=newShift({role:'staff',hour:13,...calm});assert(run(s,300,s=>s.trains.some(t=>t.phase==='course')&&s.trains.some(t=>['launch','lift'].includes(t.phase))||s.time>200&&s.trains.some(t=>t.phase==='course')))
 const t=s.trains.find(t=>t.phase==='course');s.handover('operator');s.press('estop');run(s,3)
 for(const q of s.trains)if(!['course','course2','block','brakes'].includes(q.phase))assert(!q.v,q.phase)
 assert(run(s,60,s=>!t.v));assert(Math.abs(t.s-T.marks.block)<.05,'on the block brake')
 assert(!s.press('rideStart'));assert(!s.press('estopReset'));s.press('estop');assert(s.press('estopReset'));assert(s.press('rideStart'),last(s));s.press('liftStart');s.press('stationStart')
 assert(run(s,60,s=>['turn','pre','brakes'].includes(t.phase)),'and on after the start')
}
// ---- Lap bars: opened by the contacts car by car, and every one of them has to
// have been up since the last ride.
{
 const s=newShift({role:'staff',hour:13,...calm});let seen=0
 assert(run(s,200,s=>{for(const t of s.platformTrains)t.seats.forEach((x,k)=>{const X=seatX(t,k);if(!x.lock)assert(X>T.release.from-.05&&X<T.release.to+.05,'open at '+X);if(!x.cycled&&X<T.release.from)seen++});return false})===false)
 assert(seen>0)
 // A bar nobody lifted: yellow on the screen, and the train stays.
 const t=s.trains.find(t=>t.phase!=='station'&&t.phase!=='pre'&&t.phase!=='turn'),k=4;t.seats[k].out=false
 assert(run(s,200,s=>t.phase==='station'));s.handover('operator');t.seats.forEach(x=>{x.cycled=true});t.seats[k].cycled=false;t.seats[k].lock=true;t.seats[k].h=1
 assert.equal(s.seatState(t.seats[k]),'needs');assert(s.inhibitsOf(t).some(q=>/NEEDS? TO OPEN|NEED TO OPEN/.test(q)))
}
// ---- A bar the contacts do not let go, one the screen cannot open either
// (the release bar), and a valve that leaks; for a crew of four and of two.
for(const [id,crew] of [['stuck',4],['hard',4],['hard',2],['leak',4]]){
 const s=newShift({role:'staff',hour:13,attendants:crew,...calm});assert(run(s,300,s=>s.trains.some(t=>t.phase==='course'&&t.seats.some(x=>x.p))))
 assert(s.breakdown(id==='leak'?id:'stuck'));let open=false,fist=false,bar=0,who=null;const n=s.cycles;for(const t of s.trains)for(const x of t.seats)if(x.stuck)x.stuck.hard=id==='hard'
 assert(run(s,500,s=>{open||=s.crews.some(c=>c.signal==='open');fist||=s.crews.some(c=>c.signal==='fist')
  if(s.lever.work){bar++;const c=s.crews[s.lever.by],t=s.trains[s.lever.work.train];who=c.post;assert(!s.stationOn&&!t.v&&Math.abs(c.x-seatX(t,s.lever.work.k))<.4&&c.z>0,'the bar is at its car and the station stands')}
  return s.cycles>=n+4}),id+' goes on: '+s.inhibits)
 if(id==='stuck')assert(open&&fist&&!bar&&s.history.some(h=>/LAP BAR RELEASED/.test(h.message)))
 if(id==='hard')assert(open&&!fist&&bar*dt>1&&who==='unload'&&s.history.some(h=>/DID NOT RELEASE/.test(h.message)),[open,fist,bar,who]+'');assert.equal(s.lever.by,null)
}
{
 // The operator goes for it: off the railing, on the valve while the station stands, back again.
 const s=newShift({role:'operator',hour:13,crowd:0,testCycles:50,...calm}),{hook}=await import('./rides/jerseydevil/releasebar.js');s.press('rideStart');s.press('liftStart');run(s,8);const t=s.platformTrains[0],k=4,o=s.op
 assert.equal(s.leverNear('op'),null);Object.assign(o,hook.spot,{y:T.P});assert.equal(s.leverNear('op').id,'take');assert(s.leverTake('op'));assert.equal(s.leverNear('op').id,'hang')
 Object.assign(o,{x:seatX(t,k),z:1.03});assert.equal(s.leverNear('op').k,k);s.press('stationStart');assert(!s.leverWork('op',t.id,k),'not under a rolling train');s.press('stationStop');run(s,2);Object.assign(o,{x:seatX(t,k)})
 t.seats[k].lock=true;assert(s.leverWork('op',t.id,k));run(s,.5);assert(t.seats[k].lock);run(s,1);assert(!t.seats[k].lock&&!s.sensed.seats.every(q=>q==='locked'));run(s,2);assert(t.seats[k].cycled,'the bar has been up');s.leverOff();assert(t.seats[k].lock);assert(!s.leverHang(0));assert(s.leverHang('op'));assert.equal(s.lever.by,null)
}
// ---- A guest too big for the bar: station stopped, opened on the open hand, shut on the fist.
{
 const s=newShift({role:'staff',hour:13,...calm});let x;assert(run(s,300,s=>{const t=s.platformTrains.at(-1);x=t?.seats.find(x=>x.p?.state==='seated');return !!x&&s.time>60}))
 const id=x.p.id;x.p.issue={kind:'big'};x.p.stop=.7;x.h=Math.min(x.h,.7);let fist=false,open=false,out=false,stood=false
 const n=s.dispatches;assert(run(s,300,s=>{open||=s.crews.some(c=>c.signal==='open');fist||=s.crews.some(c=>c.signal==='fist');stood||=!s.stationOn;out||=s.walkers.some(w=>w.id===id);return s.dispatches>=n+3}),'sent in the end: '+s.inhibits)
 assert(open&&fist&&out&&stood,[open,fist,out,stood]+'')
}
// ---- Somebody at the rail: stopped by hand signal, walked back, and on.
{
 const s=newShift({role:'staff',hour:13,...calm});assert(run(s,120,s=>s.walkers.some(w=>w.state==='board'&&w.stage<2)));s.issueRate=1e-9
 s.walkers.find(w=>w.state==='board'&&w.stage<2).issue={kind:'cross'};assert(run(s,20,s=>s.over));assert(run(s,5,s=>!s.stationOn),'station stopped');assert(run(s,60,s=>!s.over&&s.stationOn),'and going again')
}
// ---- By hand: one train into the building on the transfer table, and back.
{
 const s=newShift({role:'staff',hour:13,crowd:0,testCycles:9,...calm});run(s,120);s.handover('operator');assert(s.press('rideStop')||!s.run);assert(run(s,120,s=>!s.run))
 s.turn('mode','transfer');assert(run(s,60,s=>!s.manualBlock),s.manualBlock)
 const hold=(id,sec,until)=>{assert(s.manual(id),last(s));const ok=run(s,sec,until);s.manual(id,false);run(s,1.5);return ok}
 // The train behind goes back round the turn, then the second one at the platform onto the table.
 const [,t]=s.platformTrains,after=s.trains.find(q=>q.phase==='turn'||q.phase==='pre');assert(t&&after)
 assert(!s.manual('toBay1'));assert.match(last(s),/TABLE/)
 assert(hold('turnRev',40,s=>nose(after)<-34)||after.phase==='brakes'||nose(after)<-31,'made room '+nose(after))
 hold('stationRev',60,s=>t.phase==='pre');hold('preRev',20,s=>t.onMark);assert.equal(s.tableTrain,t,'on the table '+nose(t)+t.phase)
 assert(s.manual('toBay1'),last(s));assert(run(s,60,s=>s.table.locked));assert.equal(s.table.at,1);assert(Math.abs(t.lane-T.table.lanes[0])<.001)
 assert(s.manual('toMain'),last(s));assert(run(s,60,s=>s.table.locked&&s.table.at===0));assert(!t.lane)
 s.manual('toBay1');run(s,60,s=>s.table.locked);assert(hold('storeIn',90,s=>t.stored===1),'stored '+t.back);s.manual('toMain');assert(run(s,60,s=>s.table.locked&&!s.table.at));assert(t.lane===T.table.lanes[0]&&s.onTrack.length===3)
 // Three trains run.
 s.turn('mode','auto');s.press('ack');assert(s.press('rideStart'),last(s));s.handover('staff');const n=s.dispatches;assert(run(s,400,s=>s.dispatches>=n+4),'three trains: '+s.inhibits)
}
// ---- For the night all four trains, one in each bay; in the morning they come out again.
{
 const s=newShift({role:'staff',hour:13,crowd:0,testCycles:9,...calm});run(s,120);s.handover('operator');s.press('rideStop');assert(run(s,120,s=>!s.run))
 s.turn('mode','transfer');assert(run(s,60,s=>!s.manualBlock),s.manualBlock)
 const hold=(ids,sec,until)=>{for(const id of ids)s.manual(id);const ok=run(s,sec,until);for(const id of ids)s.manual(id,false);run(s,1.5);return ok}
 const home=n=>{assert(s.manual(n?'toBay'+n:'toMain'),last(s));assert(run(s,90,s=>s.table.locked&&s.table.at===n))}
 for(let n=1;n<=4;n++){
  // Whichever is nearest to the table: back out of the station, or on from the turn and the brakes.
  const on=()=>s.tableTrain&&Math.abs(s.tableTrain.v)<.01,st=s.onTrack.filter(t=>t.phase==='station')
  if(!on()&&s.onTrack.some(t=>t.phase==='pre'||t.phase==='turn')&&st.length)hold(['turnRev'],60,()=>s.onTrack.every(t=>t.phase!=='pre'&&(t.phase!=='turn'||nose(t)<-31)))
  if(!on()&&s.onTrack.some(t=>t.phase==='station'))hold(['stationRev','preRev'],90,on);else if(!on()){
   // The last one still waits in the block brake; the final brakes catch it.
   if(s.onTrack.every(t=>t.phase==='block')){const t=s.onTrack[0];assert(hold(['blockFwd'],30,()=>t.phase==='course2'),last(s));assert(run(s,60,()=>t.phase==='brakes'&&!t.v),'caught by the brakes: '+t.phase+t.s);assert(Math.abs(t.s-T.marks.brakes)<.6)}
   hold(['brakesFwd','turnFwd','preFwd'],150,on)
  }
  assert(on(),'train '+n+' on the table: '+s.onTrack.map(t=>t.phase+nose(t).toFixed(1)));home(n);assert(hold(['storeIn'],90,s=>s.trains.some(t=>t.stored===n)),'in bay '+n);home(0)
 }
 assert.equal(s.onTrack.length,0);assert.deepEqual(s.sensed.stored,[true,true,true,true]);assert.deepEqual([...new Set(s.trains.map(t=>T.table.lanes.indexOf(t.lane)))].sort(),[0,1,2,3])
 for(let n=4;n;n--){
  home(n);assert(hold(['storeOut'],90,s=>s.tableTrain),'out of bay '+n);home(0);assert(s.tableTrain)
  // The first up to the end of the platform, the second close behind it; the others stay on the way round.
  if(n>2)assert(hold(['preFwd','stationFwd'],150,s=>!s.onTrack.some(t=>xAt(t.s)-T.half<T.table.x0+.6)||s.onTrack.length>1&&s.onTrack.every(t=>!t.v)),'into the station '+n)
  else break
 }
 assert.equal(s.onTrack.length,3)
 s.turn('mode','auto');s.press('ack');assert(s.press('rideStart'),last(s));s.handover('staff');const d=s.dispatches;assert(run(s,400,s=>s.dispatches>=d+4),'runs from the bays: '+s.inhibits)
}
// ---- Every fault stops or holds what it should, and maintenance clears it.
for(const k of faultKinds.filter(k=>!k.crew)){
 const s=newShift({role:'staff',hour:13,...calm});run(s,60)
 assert(s.breakdown(k.id),k.id);assert(s.activeFaults.length);let key=false
 assert(run(s,300,s=>{key||=!s.desk.prosafe;return !s.activeFaults.length&&s.run&&s.stationOn}),k.id+' cleared: '+s.startBlock+s.inhibits);assert.equal(key,!!k.key,k.id+' key')
 const n=s.dispatches;assert(run(s,240,s=>s.dispatches>n+1),k.id+' runs again: '+s.inhibits)
}
// ---- Weather hold: everybody off, the trains empty; and a bad day for four and for two.
{
 const s=newShift({role:'staff',hour:13,...calm,weather:'storm',day:{storm:{strikes:[240],clearAfter:400}}});assert(run(s,300,s=>s.weatherHold))
 assert(run(s,320,s=>!s.trains.some(t=>t.seats.some(x=>x.p))),'everybody is off');assert(run(s,300,s=>!s.weatherHold));const n=s.riders;assert(run(s,400,s=>s.riders>n),'and running again')
}
for(const [seed,crew] of [[3,4],[9,2]]){
 const s=newShift({role:'staff',hour:13,crowd:1.2,faultRate:3,issueRate:4,seed,attendants:crew});let at=0,n=0
 run(s,2400,s=>{if(s.dispatches!==n){n=s.dispatches;at=s.time}assert(s.time-at<300,'stuck since '+at+': '+s.inhibits+' '+s.crews.map(c=>c.task?.kind));return false})
 assert(s.dispatches>28,'trains '+s.dispatches)
}
// ---- Queue and way out are on floors, stairs and the ramp all along.
{
 for(let d=0;d<path.total;d+=.1){const a=path.at(d),b=path.at(d+.1);assert(Math.abs(levelAt(a.x,a.z)-levelAt(b.x,b.z))<.45,'queue at '+[a.x,a.z]+' '+levelAt(a.x,a.z)+' '+levelAt(b.x,b.z))}
 const p=[[-9,.95],[-7.2,2.5],...exitRoute()];let y=levelAt(...p[0])
 for(let i=1;i<p.length;i++){const n=Math.ceil(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/.05);for(let j=1;j<=n;j++){const q=levelAt(p[i-1][0]+(p[i][0]-p[i-1][0])*j/n,p[i-1][1]+(p[i][1]-p[i-1][1])*j/n);assert(Math.abs(q-y)<.35,'step at '+p[i]+' '+y+' '+q);y=q}}
 assert.equal(y,0)
}
// ---- The player on the load check: hands on every bar while the cars roll by.
{
 const s=newShift({role:'attendant',hour:13,...calm}),c=s.crews[0];assert(c.player&&c.post==='loadCheck');let done=0
 const ok=run(s,400,s=>{
  if(s.dispatches>5)return true
  if(c.action)return false
  const t=s.platformTrains.find(t=>!t.clear[c.i]);if(!t)return false
  const k=t.seats.findIndex((x,k)=>!x.checks[c.i]);if(k<0){s.signal('clear');done++;return false}
  const q=s.seatSpot(t,k,c.side);if(seatX(t,k)<T.release.to+.3||t.seats[k].for!=null)return false
  c.x+=Math.max(-.08,Math.min(.08,q.x-c.x));c.z=q.z;if(Math.abs(q.x-c.x)<.3)s.attendantAction('check',k,t.id);return false
 })
 assert(ok,'trains go on the player\'s thumb: '+s.dispatches+' '+s.inhibits);assert(done>3);assert(!s.conduct.length,JSON.stringify(s.conduct))
}
// ---- The park day ends: the last riders home, every train where it can stay.
{
 const s=newShift({role:'staff',hour:21.9,crowd:.6,...calm});assert(run(s,1800,s=>s.closed&&!s.run),'closes for the day '+s.closed)
 assert(s.hour>22&&s.closing&&s.dayDone);assert(s.trains.every(t=>!t.v&&['station','pre','turn','brakes','block'].includes(t.phase)),s.trains.map(t=>t.phase)+'')
}
console.log('Jersey Devil Coaster: all tests passed')
