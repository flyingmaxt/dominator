// Jersey Devil Coaster: the track against the measurements, the blocks, the
// station that never stops, the panel, the lap bars, the crew and what goes wrong.
import assert from 'node:assert/strict'
const T=await import('./rides/jerseydevil/track.js')
const {newShift}=await import('./rides/jerseydevil/shift.js')
const {station,levelAt,exitRoute,seatX,onDeck}=await import('./rides/jerseydevil/platform.js')
const {path}=await import('./rides/jerseydevil/queue.js')
const {verify}=await import('./rides/jerseydevil/guests.js')
const {faultKinds}=await import('./rides/jerseydevil/faults.js')
const {controls}=await import('./rides/jerseydevil/desk.js')
const {step:walkStep,footing}=await import('./rides/jerseydevil/walk.js')
const {spots}=await import('./rides/jerseydevil/outside.js')
const {points}=await import('./rides/jerseydevil/lockout.js')
const dt=.05,calm={faultRate:0,issueRate:0,seed:5}
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);if(each&&each(s)){s.events.length=0;return true}s.events.length=0}return false}
const last=s=>s.history[0]?.message
// The player's own lock on the LOCKOUT, or off again.
const lockOut=(s,on=true)=>{for(let k;(k=s.lockNext('booth','op',on));)assert.equal(s.lockDo('booth',k,'op'),null)}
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
 // Seven tires in the station and four on the transfer table, as in the front-seat video, and a
 // train always has one under it from the table to the lift's chain. None on the brakes and in the turn.
 assert.deepEqual(['station','pre'].map(k=>T.tires.filter(q=>q.set===k).length),[7,4]);assert.equal(T.tires.length,11)
 for(let x=-29;x<T.xAt(T.chainStart)-half;x+=.5)assert(T.tires.some(q=>Math.abs(T.xAt(q.s)-x)<half-.2),'tires at '+x)
 for(const s of [T.marks.block,T.marks.brakes,T.marks.turn])assert(T.brakes.filter(b=>Math.abs(b.s-s)<half).length>2,'brakes under a train held at '+s)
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
  for(const c of s.crews)assert(Math.abs(c.z)>(Math.abs(c.x-station.line.x)<5?.58:.9)&&Math.sign(c.z)===(c.side?1:-1),c.post+' at '+c.x+','+c.z)
  for(const w of s.walkers)assert(!(w.x>station.booth.x0&&w.x<station.booth.x1&&w.z>station.booth.z0&&w.z<station.booth.z1),'guest in the booth')
 })
 assert(top*2.23694>55.5&&top*2.23694<59,'published 58 mph: '+top*2.23694)
 assert(least>1.4,'kept apart '+least)
 assert(s.cycles>=67&&s.cycles<=75,'trains an hour '+s.cycles);assert(s.riders>720,'riders '+s.riders)
 assert(two>20000,'two trains at the platform at once');assert(stand*dt<200,'the station keeps rolling: stood '+stand*dt+' s')
 assert(held*dt<60);assert(Math.abs(course-54)<2,'from the top to the final brakes in the video 54 s: '+course)
}
// ---- The panel, control by control, as in the picture.
{
 const ids=controls.map(q=>q.id);assert.deepEqual([...ids].sort(),['ack','bypass','enable','estop','estopReset','liftStart','liftStop','lockout','mode','opAck','power','prosafe','rideStart','rideStop','stationStart','stationStop'])
 const s=newShift({role:'operator',hour:10.5,crowd:0,testCycles:4,...calm})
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
 s.turn('lockout',true);assert(!s.press('estopReset'));assert.match(last(s),/RESET REFUSED/);s.turn('lockout',false);assert(s.press('estopReset'))
 // The PROSAFE key turns; it is only gone while maintenance has it.
 s.turn('prosafe',false);assert(!s.keyAway);s.turn('prosafe',true);s.press('estopReset')
 // The LOCKOUT with its hasp and padlock, one hand's work after another, and
 // off again in the opposite order. Only the switch is on the screen or stops
 // the ride; with the hasp through it it does not turn.
 const L=s.lockout.booth;assert(s.lockRest('booth'));assert.equal(s.lockOffer,null)
 assert.match(s.lockDo('booth','hasp','op'),/OFF/);assert.match(s.lockDo('booth','lock','op'),/hasp/);s.turn('lockout',true);assert(s.desk.lockout&&!L.on);assert.match(last(s),/LOCKOUT/)
 const log=s.history.length,did=[];for(const k of ['take','hasp','lock','key']){assert.equal(s.lockOffer.step,k);did.push(k);assert.equal(s.lockDo('booth',k,'op'),null)}
 assert(s.lockedOut());assert(!s.turn('lockout',false)&&s.desk.lockout,'the hasp holds it');assert.equal(s.history.length,log,'hasp and lock are nobody\'s input');run(s,6)
 for(const k of ['keyIn','haspOff','on','hang']){assert.equal(s.lockOffer.step,k);assert.equal(s.lockDo('booth',k,'op'),null);if(k==='keyIn')assert(!s.lockedOut())}
 assert(s.lockRest('booth')&&!s.desk.lockout);assert(s.press('estopReset'));for(const q of [points.booth.switch,points.booth.holder]){assert(footing(s,q.spot.x,q.spot.z)!=null,'stands in the booth');assert(Math.hypot(q.at.x-q.spot.x,q.at.z-q.spot.z)<.6,'in reach')}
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
 let s=start(shift());go(s);assert(two(s,2.3,t=>t.enabled),s.inhibits+'')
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
 assert(two(s,2.3,t=>t.enabled));t=s.stationTrain;assert(s.press('opAck'));const x=t.seats[7];x.cycled=false;run(s,.2);assert(!t.enabled&&!s.hold,'ENABLE and dispatch lost');assert(run(s,60,s=>t.waiting));run(s,5)
 assert(!t.v&&t.phase==='station');s.release('opAck');assert(!s.press('opAck'));assert.match(last(s),/NOT TAKEN/);s.release('opAck');x.cycled=true;assert(run(s,40,s=>t.enabled),'ENABLE again');assert(t.phase==='station'&&!t.v);send(s)
 // The same with a bar that was never right: held from early on, the train still stops and waits.
 assert(two(s,8,t=>!t.enabled||true));t=s.stationTrain;t.seats[3].cycled=false;t.enabled=false;assert(s.press('opAck'));assert(run(s,60,s=>t.waiting));assert(!s.hold);t.seats[3].cycled=true;run(s,20);assert(!t.v&&t.phase==='station','a new press is needed');s.release('opAck');assert(run(s,20,s=>t.enabled));send(s)
 // STATION STOP takes both back; so does the attendant's red mushroom.
 for(const stop of [s=>s.press('stationStop'),s=>s.boxPress('stationStop',true)]){
  assert(two(s,5,t=>t.enabled));t=s.stationTrain;s.press('opAck');assert(stop(s));assert(!s.hold&&!t.enabled&&!s.stationOn);run(s,3);assert(s.platformTrains.every(t=>!t.v));s.boxPress('stationStop',false);s.release('opAck')
  assert(s.press('stationStart'),last(s));assert(run(s,60,s=>t.enabled));send(s)
 }
 // ENABLE let go of while the dispatch is held: before the end of the platform the dispatch is gone,
 // between the platform and the lift the train stops, and it takes both again, ENABLE first.
 {
  assert(two(s,2.3,t=>t.enabled));t=s.stationTrain;const c=s.crews.find(c=>c.action?.hold);assert(c&&s.box.enable);assert(!s.boxPress('enable',false),'only by whoever holds it')
  assert(s.press('opAck'));assert(s.letGo(c));assert(!s.box.enable&&!t.enabled&&!s.hold);s.release('opAck');assert(run(s,30,s=>t.enabled),'held again');assert(s.press('opAck'))
  assert(run(s,60,s=>t.phase==='launch'&&t.v>.4));assert(t.enabled&&s.box.enable&&s.enableLamp==='on');const jobs=s.crews.map(c=>c.jobs);for(const c of s.crews)c.jobs=c.jobs.filter(j=>j!=='enable')
  s.letGo(s.crews.find(c=>c.action?.hold));assert(!s.hold);run(s,4);assert(!t.v&&t.phase==='launch','stopped before the lift');assert.equal(s.enableLamp,'flash')
  s.release('opAck');assert(!s.press('opAck'));assert.match(last(s),/UNLOAD ENABLE/);s.release('opAck')
  s.crews.forEach((c,i)=>c.jobs=jobs[i]);assert(run(s,40,s=>t.enabled));assert(!t.v);assert(s.press('opAck'));assert(run(s,30,s=>t.phase==='lift'));assert(!t.enabled&&!s.hold);s.release('opAck');assert(run(s,3,s=>!s.box.enable),'and off the button')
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
 assert(s.boxPress('enable',true));assert.equal(s.enableLamp,'on');assert(!s.boxPress('enable',true));s.boxPress('enable',false);assert.equal(s.enableLamp,'flash');assert(!s.press('opAck'),'a tap is not enough');s.release('opAck');assert(s.boxPress('enable',true));assert(s.press('opAck'));assert(run(s,30,s=>t.phase==='lift'))
 // Still held down it does nothing for the next train.
 s.release('opAck');assert(run(s,200,s=>{const q=s.stationTrain;return q&&q.waiting&&s.proved(q)}));assert(s.box.enable&&!s.stationTrain.enabled);assert(!s.boxPress('enable',true));s.boxPress('enable',false);assert(s.boxPress('enable',true)&&s.stationTrain.enabled)
}
{
 // The player as the unload attendant: lifts the bars, walks to the box, presses.
 const s=newShift({role:'attendant',post:'unload',attendants:2,hour:13,...calm}),me=s.crews[s.playerCrew];assert.equal(me.post,'unload');assert(!s.attendantAction('box','enable'),'out of reach')
 let sent=s.dispatches;assert(run(s,700,s=>{
  if(me.action?.hold&&me.action.t>.5&&!s.trains.some(t=>t.enabled))s.letGo(me)
  if(me.action||me.path.length)return s.dispatches>=sent+4
  const q=s.openNext(me);if(q){const p=s.seatSpot(q.t,q.k,1);if(Math.hypot(me.x-p.x,me.z-p.z)>1)s.walk(me,p.x+.2,p.z);else s.attendantAction('open',q.k,q.t.id)}
  else if(s.enableReady(s.toSend)&&s.allClear(s.toSend)){if(!s.attendantAction('box','enable'))s.walk(me,station.box.spot.x,station.box.spot.z,0)}
  return s.dispatches>=sent+4}),'four trains: '+[s.dispatches,sent,s.inhibits])
 assert(!s.shiftReport.conduct.length,JSON.stringify(s.shiftReport.conduct))
}
{
 // And with four on the platform: checks the unload side, thumb up, ENABLE.
 const s=newShift({role:'attendant',post:'unloadCheck',hour:13,...calm}),me=s.crews[s.playerCrew];assert.equal(me.post,'unloadCheck');assert(station.columns.some(x=>Math.abs(x-station.box.x)<.1&&x<station.booth.x0&&x>station.booth.x0-7)&&station.box.z>3,'on the column one back from the booth')
 const sent=s.dispatches;assert(run(s,700,s=>{
  if(s.dispatches>=sent+4)return true
  if(me.action?.hold&&me.action.t>.5&&!s.trains.some(t=>t.enabled))s.letGo(me)
  if(me.action||me.path.length)return false
  if(s.enableReady(s.toSend)&&s.allClear(s.toSend)){if(!s.attendantAction('box','enable'))s.walk(me,station.box.spot.x,station.box.spot.z,0);return false}
  const q=s.checkNext(me);if(q){const p=s.seatSpot(q.t,q.k,1);if(Math.hypot(me.x-p.x,me.z-p.z)>1)s.walk(me,p.x+.2,p.z);else s.attendantAction('check',q.k,q.t.id);return false}
  const t=s.platformTrains.find(t=>!t.clear[me.i]);if(t&&t.seats.every(x=>x.checks[me.i]))s.signal('clear')
  return false}),'four trains: '+[s.dispatches,sent,s.inhibits]);assert(!s.shiftReport.conduct.length,JSON.stringify(s.shiftReport.conduct))
}
// The panel's own E-STOP: in, it holds the ride until it is pulled out again,
// whoever has it; the two red ones flash all the time there is power.
{
 const s=newShift({role:'attendant',post:'unloadCheck',hour:13,...calm}),me=s.crews[s.playerCrew],q=station.box.spot;run(s,60);assert.equal(s.boxStops,'flash')
 assert(!s.attendantAction('box','estop'),'out of reach');s.walk(me,q.x,q.z,0);assert(run(s,20,()=>!me.path.length));assert(s.attendantAction('box','estop'));assert(run(s,2,s=>s.box.estop&&!me.action));assert(s.estopIn&&s.latched&&!s.run);assert.match(s.stopBlock,/UNLOAD PANEL/)
 run(s,40);assert(s.latched&&!s.run,'nobody resets it while it is in');assert(s.trains.every(t=>!t.v||['course','course2','brakes','turn','block'].includes(t.phase)))
 assert(s.attendantAction('box','estop'));assert(run(s,2,s=>!s.box.estop));assert(run(s,90,s=>s.run),'the booth resets and starts again');assert(!s.boxPress('estop',false))
 // Nobody walks through the deck box in front of it, on the way there or back.
 const [x0,x1,z0,z1]=station.chests[0];for(const [x,z] of [[6,1.03],[-1,1.03],[2,2.7],[-6,1.03]]){me.x=x;me.z=z;s.walk(me,q.x,q.z,0);for(let i=0;i<900&&me.path.length;i++){s.tick(.02);assert(me.x<x0-.2||me.x>x1+.2||me.z<z0-.2||me.z>z1,'through the deck box: '+[me.x,me.z])}s.walk(me,x,z,0);for(let i=0;i<900&&me.path.length;i++){s.tick(.02);assert(me.x<x0-.2||me.x>x1+.2||me.z<z0-.2||me.z>z1,'back through the deck box: '+[me.x,me.z])}}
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
// ---- Each lap bar is let go by itself where its own car comes over the
// contacts, never two at once at a crawl; and none comes down but by the
// crew's hands.
{
 const s=newShift({role:'staff',hour:13,crowd:1.2,...calm}),open=new Map();let n=0,shut=0,last=null
 const h=s.trains.map(t=>t.seats.map(x=>x.h));run(s,500,s=>{
  let now=0;for(const t of s.trains)t.seats.forEach((x,k)=>{
   const key=t.id*20+k,was=open.get(key)
   if(was===false&&!x.lock){now++;n++;const X=seatX(t,k);assert(X>=T.release.from-.05&&X<=T.release.from+.3,'let go at '+X);last=k}
   open.set(key,!x.lock)
   // Down only with somebody's hands on it.
   if(x.h>h[t.id][k]+1e-9){if(x.h<.5)shut++;assert(s.crews.some(c=>c.action?.kind==='check'&&c.action.train===t.id&&c.action.k===k||c.task?.train===t.id&&c.task.k===k)||x.push>0,'bar '+k+' of train '+t.id+' by itself')}
   h[t.id][k]=x.h
  });assert(now<2);return false})
 assert(n>90&&shut>90,[n,shut]+'')
}
// ---- A bar the contacts do not let go, and one whose ratchet slips; for a
// crew of four and of two. The screen opens the first; the release bar is for
// evacuations and stays on its hooks.
for(const [id,crew] of [['stuck',4],['stuck',2],['leak',4]]){
 const s=newShift({role:'staff',hour:13,attendants:crew,...calm});assert(run(s,300,s=>s.trains.some(t=>t.phase==='course'&&t.seats.some(x=>x.p))))
 assert(s.breakdown(id));let open=false,fist=false;const n=s.cycles
 assert(run(s,500,s=>{open||=s.crews.some(c=>c.signal==='open');fist||=s.crews.some(c=>c.signal==='fist');assert.equal(s.lever.by,null);return s.cycles>=n+4}),id+' goes on: '+s.inhibits)
 if(id==='stuck')assert(open&&s.history.some(h=>/LAP BAR RELEASED/.test(h.message)))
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
 // The one behind the platform stands on the table already; if there is none, the
 // last at the platform backs onto it. Nothing can push a train back up the turn.
 assert(!s.manual('turnRev')&&!s.manual('brakesRev'))
 const back=s.trains.find(q=>q.phase==='pre'),t=back||s.platformTrains.at(-1);assert(t)
 if(!s.tableTrain){assert(!s.manual('toBay1'));assert.match(last(s),/TABLE/)}
 if(!back)hold('stationRev',90,s=>t.phase==='pre')
 if(!s.tableTrain){hold('preFwd',12,s=>t.onMark);if(!t.onMark)hold('preRev',20,s=>t.onMark)}assert.equal(s.tableTrain,t,'on the table '+nose(t)+t.phase)
 assert(s.manual('toBay1'),last(s));assert(run(s,60,s=>s.table.locked));assert.equal(s.table.at,1);assert(Math.abs(t.lane-T.table.lanes[0])<.001)
 assert(s.manual('toMain'),last(s));assert(run(s,60,s=>s.table.locked&&s.table.at===0));assert(!t.lane)
 assert(s.doors.every(d=>!d.open));s.manual('toBay1');run(s,60,s=>s.table.locked);assert(s.doors[0].open===1&&s.doors.slice(1).every(d=>!d.open),'only the door of bay 1 goes up');assert(hold('storeIn',90,s=>t.stored===1),'stored '+t.back);s.manual('toMain');assert(run(s,60,s=>s.table.locked&&!s.table.at));run(s,9);assert(s.doors.every(d=>!d.open),'the door comes down again');assert(t.lane===T.table.lanes[0]&&s.onTrack.length===3)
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
  if(!on()&&s.onTrack.some(t=>t.phase==='pre')){hold(['preFwd'],12,on);if(!on())hold(['preRev'],30,on)}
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
// ---- The panels out on the ride: their stops, the block brake's disconnect,
// and the last train home and into a bay from them alone.
{
 const {fieldPanels}=await import('./rides/jerseydevil/equipment.js')
 for(const w of Object.keys(fieldPanels)){
  const s=newShift({role:'operator',hour:13,crowd:0,testCycles:9,...calm});s.press('rideStart');s.press('liftStart');s.press('stationStart');run(s,6);assert(s.stationOn&&!s.mayEnter())
  assert(s.localPress(w,'estop'));assert(s.latched&&!s.run&&!s.liftOn&&!s.stationOn&&s.chainV<3);assert.match(s.history[0].message,new RegExp('EMERGENCY STOP · '+fieldPanels[w].name))
  assert(!s.press('estopReset'));assert.match(last(s),new RegExp(fieldPanels[w].name));assert(!s.desk.estop,'the red button in the booth is not in')
  assert(s.localPress(w,'estop'));assert(!s.estopIn&&s.latched);assert(s.press('estopReset'));s.press('ack');assert(s.press('rideStart'),last(s))
 }
 const s=newShift({role:'staff',hour:13,crowd:0,testCycles:9,...calm});run(s,120);s.handover('operator')
 // While the ride runs in AUTO the buttons out there do nothing.
 for(const [w,b] of [['lift','forward'],['block','forward'],['brakes','forward'],['transfer','reverse'],['transfer','move']]){assert(!s.localPress(w,b));s.localPress(w,b,false);assert.deepEqual(s.jog,{})}
 assert.deepEqual(s.transferLamps,{ready:false,locked:true,move:'on'})
 // The disconnect stops the ride: no train leaves the block brake.
 s.localPress('block','disconnect');assert(s.stopping&&!s.blockPower);assert(run(s,150,s=>!s.run));assert(!s.press('rideStart'));assert.match(last(s),/DISCONNECT/)
 s.turn('mode','transfer');assert(run(s,60,s=>!s.manualBlock));assert(s.mayEnter())
 const hold=(w,b,sec,until)=>{const ok=s.localPress(w,b);const r=ok&&run(s,sec,until);s.localPress(w,b,false);run(s,1.5);assert.deepEqual(s.jog,{});return r}
 const b=s.trains.find(t=>t.phase==='block');if(b){assert(!s.localPress('block','forward'));assert.match(last(s),/DISCONNECT OFF/);s.localPress('block','forward',false)}
 s.localPress('block','disconnect');assert(s.blockPower)
 // The one next to the table onto it, off to bay 3 while MOVE TABLE is held, in, and the table home.
 const next=s.trains.find(q=>q.phase==='pre');if(!s.tableTrain){const back=next||s.platformTrains.at(-1);assert(next&&hold('transfer','forward',12,s=>s.tableTrain&&!s.tableTrain.v)||hold('transfer','reverse',90,s=>s.tableTrain&&!s.tableTrain.v&&s.tableTrain===back),last(s))}
 const t=s.tableTrain;assert(t);s.localPress('transfer','bay');s.localPress('transfer','bay');assert.equal(s.transfer.bay,3);assert.equal(s.transferLamps.move,'on');s.localPress('transfer','dest');assert.deepEqual(s.transferLamps,{ready:true,locked:true,move:'flash'})
 assert(s.localPress('transfer','move'),last(s));run(s,6);assert(s.table.z>.5&&!s.transferLamps.locked);s.localPress('transfer','move',false);const z=s.table.z;run(s,3);assert.equal(s.table.z,z,'stands when let go');assert(!s.localPress('transfer','forward'));s.localPress('transfer','forward',false)
 assert(hold('transfer','move',90,s=>s.table.locked));assert.equal(s.table.at,3);assert(hold('transfer','reverse',90,()=>t.stored===3));s.localPress('transfer','dest');assert(hold('transfer','move',90,s=>s.table.locked&&!s.table.at))
 // It does not go to a bay with a train in it when it has one itself; empty it fetches that one again.
 s.localPress('transfer','dest');assert(hold('transfer','move',90,s=>s.table.at===3));assert(hold('transfer','forward',90,s=>s.tableTrain===t&&!t.v));s.localPress('transfer','dest');assert(hold('transfer','move',90,s=>s.table.locked&&!s.table.at))
 // The key back to AUTO with a button still held: nothing moves by itself.
 s.localPress('transfer','forward');s.turn('mode','auto');run(s,2);assert(s.trains.every(t=>!t.v));assert(!s.mayEnter());s.handover('staff');assert(!s.transfer.forward);const n=s.dispatches;assert(run(s,400,s=>s.dispatches>=n+4),'and the ride goes on: '+s.inhibits)
}
// ---- Walking out to the panels: shut while trains can run, then through the
// gates to the lift's foot, over the table to the final brakes; whoever stands
// on the table rides along with it.
{
 const s=newShift({role:'operator',hour:10.5,crowd:0,testCycles:4,...calm}),o=s.op,go=(x,z,n=400)=>{let why=null;for(let i=0;i<n&&Math.hypot(x-o.x,z-o.z)>.05;i++){const d=Math.hypot(x-o.x,z-o.z),k=Math.min(.05,d)/d;why??=walkStep(s,o,(x-o.x)*k,(z-o.z)*k)}return why}
 Object.assign(o,{x:10,z:2,y:T.P});go(16,.95);assert.match(go(18.5,.95)??'',/Trains can run/);assert(o.x<16.4)
 assert(s.turn('mode','manual')||s.desk.mode==='manual');assert(s.mayEnter());go(spots.lift.stand.x,.95);assert(Math.hypot(o.x-spots.lift.stand.x,o.z-spots.lift.stand.z)<.2&&o.y===T.P)
 for(const [k,q] of Object.entries(spots)){const h=footing(s,q.stand.x,q.stand.z);assert(h!=null&&Math.abs(h-q.stand.y)<.12,k+' stands on '+h+', not '+q.stand.y)}
 go(40,.93,900);assert(o.x>39&&o.y>17,'up the stairs of the lift '+[o.x,o.y])
 go(16,.95,900);go(-14.9,.95,1200);go(-20.2,.93);assert(Math.abs(o.y-T.RAIL+.03)<.01,'on the table '+o.y)
 s.turn('mode','transfer');s.localPress('transfer','estop');assert.equal(s.panelStop,'transfer');s.localPress('transfer','estop');assert(!s.panelStop);s.press('estopReset')
 s.trains.forEach((t,i)=>{t.s=T.wrap(T.sAt(T.holds.station-T.half));t.lane=i?T.table.lanes[3]:0;if(i)t.stored=4})
 const z=o.z;assert(s.manual('toBay2',true),last(s));run(s,60,s=>s.table.at===2);assert(Math.abs(o.z-z-s.table.z)<.02&&s.table.z>5,'rides along '+[o.z,s.table.z])
 assert(footing(s,o.x,o.z)!=null);assert(footing(s,-20.2,.93)==null,'nothing there now')
 Object.assign(o,{...spots.brakes.stand});const a=o.x;go(spots.brakes.stand.x-3,spots.brakes.stand.z-1.2,60);assert(Math.abs(o.x-a)>.8,'along the brakes')
}
// ---- Every fault stops or holds what it should, and maintenance clears it.
for(const k of faultKinds.filter(k=>!k.crew)){
 const s=newShift({role:'staff',hour:13,...calm});run(s,60)
 assert(s.breakdown(k.id),k.id);assert(s.activeFaults.length);let key=false
 assert(run(s,300,s=>{key||=!s.desk.prosafe;return !s.activeFaults.length&&s.run&&s.stationOn}),k.id+' cleared: '+s.startBlock+s.inhibits);assert.equal(key,!!k.key,k.id+' key')
 const n=s.dispatches;assert(run(s,240,s=>s.dispatches>n+1),k.id+' runs again: '+s.inhibits)
}
// ---- Evacuations, the one job of the release bar: maintenance gives up, Park
// Ops approves, the unload side works the ratchets front car first, everybody
// comes back along the walkway, and the first train after it goes empty.
for(const [practice,site,attendants] of [['motor','lift',4],['blockJam','block',4],['brakeJam','brakes',4],['motor','lift',2],['blockJam','block',2],['brakeJam','brakes',2]]){
 const s=newShift({role:'staff',hour:13,...calm,attendants,practice}),name=practice+' '+attendants
 assert(run(s,300,s=>s.evac),name+': maintenance gives up');assert.equal(s.evac.site,site);const t=s.evacTrain,{evac}=s,n=evac.n;assert(n>9&&!s.desk.prosafe)
 let order=[],most=0,who=null,high=0;const at=t.s
 assert(run(s,420,s=>{
  const e=evac;if(!s.evac)return true;assert.equal(t.s,at,'the train stays where it is')
  if(s.lever.by!=null){who=s.lever.by;assert(s.crews[who].side,'the unload side has the bar');assert(e.ok)}
  if(s.lever.work&&!order.includes(s.lever.work.k))order.push(s.lever.work.k)
  most=Math.max(most,e.cars.filter(c=>c==='open').length);for(const w of e.file)if(!w.done)high=Math.max(high,w.y)
  for(let i=1;i<e.file.length;i++)if(!e.file[i-1].done&&!e.file[i].done)assert(e.file[i-1].left<e.file[i].left+1e-6,'single file')
  assert(e.counted||s.activeFaults.some(f=>f.major));return e.clear&&s.lever.by==null
 }),name+': everybody off '+s.evac?.cars+' '+s.evac?.out)
 assert.deepEqual(order,[...order].sort((a,b)=>a-b),'front car first');assert.equal(order.length,n);assert.equal(most,1,'one bar at a time')
 assert.equal(evac.out,n);assert(t.seats.every(x=>!x.p));assert(high>=T.RAIL,'on foot');const cycles=s.dispatches
 assert(run(s,300,s=>!s.evac&&!s.activeFaults.length&&s.run&&s.desk.prosafe),name+': repaired '+s.startBlock);const r=s.riders
 assert(run(s,300,s=>{if(s.testCycles>0&&s.dispatches===cycles)assert(!s.trains.some(t=>t.phase==='station'&&t.seats.some(x=>x.p&&!x.p.rode)),'nobody boards before the empty train');return s.dispatches>cycles}),name+': sends again '+s.inhibits)
 assert(run(s,500,s=>s.riders>r),name+': riders again '+s.inhibits);assert(!s.conduct.length,name+JSON.stringify(s.conduct));assert.equal(s.shiftReport.evacuated,n)
}
// The player in the booth: microphone, phone, key, screen and the head count.
{
 const s=newShift({role:'operator',hour:13,...calm,practice:'brakeJam'});assert(run(s,200,s=>s.keyWanted),'maintenance wants the key')
 s.turn('prosafe',false);assert(run(s,60,s=>s.evacDue));assert.equal(s.evac,null);run(s,20);assert.equal(s.evac,null,'the player has to ask')
 assert.equal(s.speechList[0].id,'evac');assert(s.phoneList.some(q=>q.id==='evac'));assert(s.announce('evac')!==false);run(s,8)
 assert(s.phone('evac')!==false&&s.evac);assert(!s.evac.ok&&s.evacBlock);run(s,6);assert(s.evac.ok&&s.evac.told)
 for(const t of s.platformTrains)if(t.seats.some(x=>x.p))s.screenSeat(t.id,'all','release')
 assert(!run(s,30,s=>s.lever.work),'no bar before the lock');assert.match(s.evacBlock,/LOCKOUT/);assert.equal(s.lockOffer.step,'off');lockOut(s);assert(s.lockedOut()&&!s.evacBlock);assert(run(s,60,s=>s.lever.by!=null&&s.lever.work),'the crew goes on its own');s.phone('count');assert(!s.evac.counted);assert.equal(s.conduct.at(-1)?.code,'earlyCount')
 assert(run(s,300,s=>s.evacDone));assert(!s.evac.counted);s.phone('count');assert(s.evac.counted);assert(run(s,200,s=>s.evac?.clear))
 assert(s.evacList.filter(q=>!q.done).every(q=>['unlock','fix','back','station'].includes(q.id)),JSON.stringify(s.evacList))
 run(s,6);assert.equal(s.lockOffer.step,'keyIn');lockOut(s,false);assert(s.evacList.find(q=>q.id==='unlock').done)
}
// The player on the unload side with the bar in their own hands, step by step;
// and the operator, once the key is out of the panel.
for(const [practice,by] of [['motor','me'],['blockJam','me'],['brakeJam','op']]){
 const s=newShift({role:by==='op'?'operator':'attendant',post:'unloadCheck',hour:13,...calm,practice})
 if(by==='op'){run(s,200,s=>s.keyWanted);s.turn('prosafe',false);run(s,60,s=>s.evacDue);s.announce('evac');s.phone('evac');lockOut(s)}
 assert(run(s,300,s=>s.evac?.ok));const {evac}=s,t=s.evacTrain,id=by==='op'?'op':s.playerCrew,steps=[];let hold=false
 if(by==='op'){assert.equal(s.evacNear('op'),null,'not from the booth');Object.assign(s.op,{x:-3.6,y:T.RAIL+.03,z:2})}
 assert(run(s,500,s=>{
  const q=s.evacNear(id);if(hold){if(q?.id!=='work'){s.evacUse(id,false);hold=false}return false}
  if(q&&!['wait','up'].includes(q.id)&&(!s.evacBlock||['fetch','take','back','hang'].includes(q.id))){steps.push(q.id);assert.equal(s.evacUse(id),null);hold=q.id==='work'}
  return s.lever.by==null&&steps.includes('hang')&&!s.who(id).action
 }),practice+' by hand: '+steps);assert.equal(steps.filter(q=>q==='work').length,evac.n,steps+'');assert.equal(evac.out,evac.n);assert(t.seats.every(x=>!x.p&&x.h>.3),'bars down again')
}
// Letting go too early leaves the bar down; nothing opens with the key in.
{
 const s=newShift({role:'attendant',post:'unloadCheck',hour:13,...calm,practice:'motor'}),id=s.playerCrew;run(s,300,s=>s.evac?.ok&&!s.evacBlock)
 for(let n=0;n<4&&s.evacNear(id)?.id!=='work';n++){s.evacUse(id);run(s,90,s=>s.evacNear(id))}
 assert.equal(s.evacNear(id).id,'work');const x=s.evacTrain.seats[0],h=x.h;s.evacUse(id);run(s,.4);s.evacUse(id,false);run(s,2);assert(x.p&&Math.abs(x.h-h)<.02,'still down')
 s.desk.prosafe=true;assert.match(s.evacUse(id),/PROSAFE/);s.desk.prosafe=false;assert.equal(s.lever.work,null)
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
// ---- The crew stays at the platform, waits there for a car that has to be
// wiped down, and nobody pushes a bar on somebody who has yet to get off.
{
 const s=newShift({role:'staff',hour:11,crowd:.6,faultRate:3,issueRate:3,attendants:2,seed:6})
 run(s,1800,s=>{for(const c of s.crews){
  assert(s.evac||c.out||onDeck(c.x,c.z),'off the platform '+[s.time,c.x,c.z,JSON.stringify(c.task)])
  const a=c.action;if(a?.kind==='check')assert(s.trains[a.train].seats[a.k].p?.state!=='riding','a check on a rider who has yet to get off '+s.time)
 }})
 // A rider whose bar has caught again behind the contacts before they got off.
 const r=newShift({role:'staff',hour:13,...calm});let p=null
 assert(run(r,300,s=>{if(p)return !s.trains.some(t=>t.seats.some(x=>x.p===p));const t=s.stationTrain,x=t?.seats[4];if(x?.lock&&x.p?.state==='seated'&&seatX(t,4)>T.release.to+1&&seatX(t,4)<0){p=x.p;p.state='riding';p.rode=true;x.checks={}}return false}),'let out after all');const n=r.dispatches;assert(run(r,200,s=>s.dispatches>n+1))
 const q=newShift({role:'staff',hour:13,...calm});run(q,60);let hit=null
 assert(run(q,200,s=>{const t=s.trains.find(t=>t.phase==='pre'&&t.seats[2].p);if(t&&!hit){hit=t;t.seats[2].stuck={}}for(const c of s.crews)if(hit&&c.action?.kind==='check'&&c.action.train===hit.id)assert(!hit.seats[2].stuck||c.action.k<2,'checked before it was open');return hit&&!hit.seats[2].stuck&&hit.phase==='lift'}),'opened, emptied, filled and away '+q.inhibits)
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
// ---- The park day ends: the last riders home, every train in its bay, the
// cabinets off and locked out, Park Ops told.
{
 const s=newShift({role:'staff',hour:21.9,crowd:.6,...calm});assert(run(s,1800,s=>s.shutdown),'closes for the day '+s.closed);assert(s.hour>22&&s.closing&&!s.dayDone);assert(!s.trains.some(t=>t.seats.some(x=>x.p)))
 assert(run(s,5400,s=>s.dayDone),'put away '+s.closingList.filter(q=>!q.done).map(q=>q.id));assert(s.trains.every(t=>!t.v&&t.stored===t.id+1)&&s.tableHome&&s.barsDown)
 assert(!s.supply.main&&!s.desk.powerKey&&!s.desk.prosafe&&s.lockedOut('maintenance','room')&&s.radio[0].text.startsWith('Jersey Devil closed'))
}
// ---- The morning by the crew itself: out of the dark, every line ticked by what
// the ride does, nobody aboard before Park Ops has opened it.
{
 const s=newShift({role:'staff',hour:9.5,...calm}),order=[];assert(s.trains.every((t,i)=>t.stored===i+1)&&!s.supply.main&&!s.desk.power&&s.keyAway&&s.lockedOut('maintenance','room'))
 assert(!s.throwSwitch('main',true),'not with their lock on')
 let aboard=0;assert(run(s,1800,s=>{for(const q of s.openingList)if(q.done&&!order.includes(q.id))order.push(q.id);if(!s.opened&&s.trains.some(t=>t.seats.some(x=>x.p)))aboard++;return s.opened}),'opens '+s.openingList.filter(q=>!q.done).map(q=>q.id))
 assert.equal(aboard,0);assert.equal(order[0],'lock');assert.equal(order.slice(0,5).sort().join(),'brakes,desk,lift,lock,power');assert.equal(order.at(-1),'ready');assert.equal(order.length,11)
 assert.equal(Object.values(s.opening.laps).join(),'2,2,2,2');assert.equal(Object.keys(s.opening.seen).length,6,'every E-stop');assert(!s.storedTrains&&s.tableHome&&s.airBase>=100)
 assert(run(s,420,s=>s.riders>=12),'then the first guests ride')
}
// ---- The same by a player as far as the panel goes, the crew takes over after.
{
 const {buttonsOf,hmiHit}=await import('./rides/jerseydevil/hmi.js'),{room,cabinets,cabinetSpot}=await import('./rides/jerseydevil/power.js')
 const s=newShift({role:'operator',hour:9.5,...calm}),o=s.opening,d=s.desk
 assert(run(s,60,()=>o.lock)&&!s.keyAway);for(const c of cabinets){const q=cabinetSpot(c.id),h=footing(s,q.x,q.z,0);assert(Math.abs(h-room.floor)<.01,c.id+' '+h)}
 for(const q of [points.room.switch,points.room.holder])assert.equal(footing(s,q.spot.x,q.spot.z,0),room.floor,'stands in the power room')
 {const me={x:-20.4,z:-3.05,y:0},way=[[-20.6,-4.6],[-15.4,-4.55],[-14.7,-4.2],[-13.2,-3.9],[-9.6,-3.8]];for(const [x,z] of way)for(let i=0;i<400&&Math.hypot(x-me.x,z-me.z)>.03;i++){const d=Math.hypot(x-me.x,z-me.z);walkStep(s,me,(x-me.x)/d*Math.min(.05,d),(z-me.z)/d*Math.min(.05,d))}assert(s.inCabinets(me)&&me.x>-9.8,'on foot from the stairs into the room '+JSON.stringify(me))}
 Object.assign(s.op,cabinetSpot('main'));assert(s.inCabinets(s.op)&&s.lockPlace==='room');for(const c of cabinets){assert.equal(s.nextSwitch.id,c.id);assert(s.throwSwitch(c.id))}assert.equal(s.nextSwitch,null)
 s.turn('power',true);assert(d.powerKey&&!d.power,'dead before the PLC runs');assert(run(s,20,()=>d.power)&&s.latched&&s.screenBack>s.time+15);assert(run(s,200,()=>o.power))
 Object.assign(s.op,station.console);s.turn('prosafe',true);s.press('estopReset');s.press('ack');run(s,.2);assert(o.desk,s.alarms+'')
 const hit=buttonsOf(7).find(b=>b.test).box;assert.equal(hmiHit((hit[0]+hit[2])/1600,(hit[1]+hit[3])/1000,{page:7}).kind,'test')
 s.turn('mode','auto');assert(!s.startBrakeTest(),'only in MANUAL');s.turn('mode','manual');assert(s.startBrakeTest(),last(s));let open=0;run(s,20,()=>{if(T.brakes.some(b=>!s.brakeShut(b)))open++;return !s.brakeTest});assert(o.brakes||run(s,1,()=>o.brakes));assert(open>50,'they open '+open)
 assert(s.manual('liftFwd',true));assert(run(s,60,()=>o.lift));s.manual('liftFwd',false)
 assert(s.phoneList.some(q=>q.id==='do:look')&&s.phone('do:look'));assert(!s.phoneList.some(q=>q.id==='do:bring'),'one job at a time');run(s,120,()=>{if(s.latched&&!s.estopIn)s.press('estopReset');return !s.field});s.press('estopReset');s.press('ack')
 assert(['lift','block','brakes'].every(k=>o.seen[k]));s.turn('mode','transfer');assert(s.phone('do:bring'));assert(run(s,500,()=>{if(s.latched&&!s.estopIn)s.press('estopReset');return !s.field}));assert.equal(s.storedTrains,2);assert(s.tableHome)
 s.handover('staff');s.role='staff';assert(run(s,1500,s=>s.opened),'the crew finishes it '+s.openingList.filter(q=>!q.done).map(q=>q.id))
}
// ---- A closing with a train left before the lift, and a brake that is to jam
// while a train already rolls out of it.
{
 const s=newShift({role:'staff',hour:12,...calm});assert(run(s,400,s=>s.trains.some(t=>t.phase==='launch'&&t.s>33)&&s.trains.some(t=>['course2','brakes'].includes(t.phase))))
 s.handover('operator');s.role='operator';s.press('rideStop');s.press('liftStop');s.press('stationStop');run(s,40);for(const t of s.trains)for(const x of t.seats)x.p=null
 assert(s.trains.some(t=>t.phase==='launch'));s.closing=s.closed=true;assert(run(s,60,()=>s.shutdown));s.handover('staff');s.role='staff';assert(run(s,2400,s=>s.dayDone),'put away '+s.trains.map(t=>t.phase+t.s.toFixed(1))+s.closingList.filter(q=>!q.done).map(q=>q.id));assert.equal(s.storedTrains,4)
 const q=newShift({role:'staff',hour:12,...calm}),there=q=>q.trains.find(t=>t.phase==='block'&&t.s>T.marks.block+2&&q.riding(t));assert(run(q,400,there));q.due='blockJam';const t=there(q);assert(run(q,20,()=>t.phase==='course2'),'it goes');assert.equal(q.due,'blockJam')
}
// ---- The power room while the ride runs: no drive, brake or panel without its
// cabinet, and its LOCKOUT stops everything.
{
 const q=k=>{const s=newShift({role:'operator',hour:12,...calm});run(s,30);assert(s.run);s.throwSwitch(k,false);run(s,1);return s}
 let s=q('lift');assert(!s.run&&s.alarms.some(t=>/LIFT DRIVE/.test(t)));assert(!s.press('liftStart'));s=q('tires');assert(!s.run);s=q('plc');assert(!s.desk.power&&!s.run);assert(!s.press('rideStart'))
 s=q('air');assert(s.run,'the receiver lasts a while');assert(run(s,400,s=>!s.run),'then low air stops it')
 s=newShift({role:'operator',hour:12,...calm});run(s,30);for(let k,n=0;n<5&&(k=s.lockNext('room','op',true));n++)assert.equal(s.lockDo('room',k,'op'),null);run(s,.2);assert(!s.run&&s.latched&&s.lockedOut('op','room')&&!s.lockedOut());assert(!s.press('estopReset'));s.throwSwitch('main',false);assert(!s.throwSwitch('main',true),'own lock')
}
// ---- What is wired to the PLC (io.js): sixteen points a module, only what a
// sensor or a contact gives, each switch on both sides, both agreeing.
{
 const io=await import('./rides/jerseydevil/io.js'),s=newShift({role:'staff',hour:12,crowd:1,faultRate:0,issueRate:1,seed:5}),seen=new Map();let n=0,was=[]
 for(const r of io.racks){assert.equal(r.slots.length,13);for(const m of r.slots)if(m.points){assert.equal(m.points.length,16,m.name);for(const [t] of m.points)assert(t.length<=22&&!/BELT|LIGHTNING|LOOSE|HASP|PADLOCK|GUEST|RIDER/.test(t),t)}}
 for(const r of io.racks){const names=r.slots.flatMap(m=>(m.points??[]).filter(p=>p[1]).map(p=>p[0]));assert.equal(new Set(names).size,names.length,'a point named twice')}
 run(s,900,s=>{if(n++%4)return;io.readIO(s).forEach((r,i)=>r.forEach((m,j)=>m?.forEach((on,k)=>{assert.equal(typeof on,'boolean');const id=i+'.'+j+'.'+k,q=seen.get(id)??[0,0];q[+on]++;seen.set(id,q)})));
  // Two contacts of one switch may close a moment apart.
  const d=io.disagreements(s).map(q=>q.tag);assert(!d.some(q=>was.includes(q)),d+'');was=d})
 assert([...seen.values()].filter(q=>q[0]&&q[1]).length>150,'points that move '+[...seen.values()].filter(q=>q[0]&&q[1]).length)
}
console.log('Jersey Devil Coaster: all tests passed')
