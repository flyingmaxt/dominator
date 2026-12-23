// El Toro: the track against the measurements, the blocks, the cable lift, the
// panel and the desk, the harnesses, the gates, the crew and what goes wrong.
import assert from 'node:assert/strict'
const T=await import('./rides/eltoro/track.js')
const {newShift}=await import('./rides/eltoro/shift.js')
const {station,crewSeats,levelAt,exitRoute}=await import('./rides/eltoro/platform.js')
const {onBlock}=await import('./rides/eltoro/sim.js')
const {verify}=await import('./rides/eltoro/guests.js')
const {faultKinds}=await import('./rides/eltoro/faults.js')
const dt=.05,calm={faultRate:0,issueRate:0,seed:5}
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);if(each&&each(s)){s.events.length=0;return true}s.events.length=0}return false}
const last=s=>s.history[0]?.message

// ---- The track.
{
 const {frame,L}=T;let hi=0,steep=0,least=99,bank=0
 for(let s=0;s<L;s+=.5){
  const f=frame(s),p=f.p,q=frame((s+.5)%L).p,d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
  assert(Math.abs(d-.5)<.03,'no jump at '+s+': '+d)
  hi=Math.max(hi,p[1]);steep=Math.max(steep,(p[1]-q[1])/d);least=Math.min(least,p[1]-T.ground(p[0],p[2]));bank=Math.max(bank,Math.acos(Math.min(1,f.u[1]))*180/Math.PI)
 }
 assert(Math.abs(L/T.FT-4400)<40,'published 4,400 ft: '+L/T.FT)
 assert(hi/T.FT>178&&hi/T.FT<183,'published 181 ft: '+hi/T.FT)
 assert(Math.asin(steep)*180/Math.PI>73,'published 76 degrees: '+Math.asin(steep)*180/Math.PI)
 assert(least>1,'rails over the ground '+least);assert(bank>60)
 // Everything along the rails is in order and on the lap.
 for(const l of [T.sensors,T.brakes,T.tires])for(const q of l)assert(q.s>=0&&q.s<L,q.id)
 assert.equal(T.tires.filter(t=>t.set==='foot').length,12);assert.equal(T.brakes.filter(b=>b.area===3).length,6)
 assert.equal(T.ROWS*T.SEATS,36)
 // The train at the platform stands inside the station, the next one behind it.
 assert(T.rowX(0)<station.front&&T.rowX(17)>station.rear)
 assert(T.marks.station-T.marks.wait>T.trainLength+.3,'room between the two trains')
}
// ---- Two trains for an hour: never two in one block, the published pace.
{
 const s=newShift({role:'staff',hour:13,crowd:1.4,...calm});let top=0,both=0,lap=0,hooked=0,away=0
 const was=new Set()
 run(s,3600,s=>{
  for(const t of s.trains){top=Math.max(top,t.v);was.add(t.phase);if(t.phase==='lift'){hooked=Math.max(hooked,t.v);assert(Math.abs(s.catch.s-t.s-T.hook)<.3,'catch car under the train')}}
  for(const b of T.blocks)if(s.trains.filter(t=>onBlock(t,b)).length>1)both++
  if(s.trains.some(t=>t.phase==='station')&&s.gates.some(g=>g>.1))assert(!s.trains.find(t=>t.phase==='station').v)
  if(!s.stationTrain)assert(s.gatesShut,'gates shut without a train')
  // Nobody of the crew in the track, no guest through the booth.
  for(const c of s.crews)assert(Math.abs(c.z)>1.1&&Math.sign(c.z)===(c.side?-1:1),c.post+' at '+c.x+','+c.z)
  for(const w of s.walkers)if(w.x>9.3&&w.x<14&&w.z<-1.3&&w.z>-3.2)assert(false,'guest in the booth')
 })
 assert.equal(both,0,'two trains in a block')
 assert(top*2.23694>67&&top*2.23694<71,'published 70 mph: '+top*2.23694)
 assert(Math.abs(hooked-T.lift.fast)<.1,'lift speed '+hooked)
 assert(s.cycles>=34&&s.cycles<=44,'trains an hour '+s.cycles)
 for(const p of ['depart','entrance','lift','main','brake','roll','waitHold','advance'])assert(was.has(p),p)
 // The speeds on the ride's own screen (ft/s), within a few.
 for(const [id,v,d] of [['BA11',28.8,4],['BA12',16.95,3.5],['BA21',9.45,3.5]])assert(Math.abs(s.passing[id]-v)<d,id+' '+s.passing[id]+' for '+v)
}
// ---- The panel: what holds a dispatch, in order.
const parked=o=>{const s=newShift({role:'operator',hour:11,crowd:0,testCycles:3,...calm,...o});assert(s.press('autoStart'),last(s));return s}
{
 const s=parked()
 assert(!s.press('dispatch'));assert(!s.press('verify'));assert.match(last(s),/NOT RELEASED|HARNESS/)
 assert(s.press('release'),last(s));assert(run(s,5,s=>s.stationTrain.seats.every(x=>x.h<.1&&x.cycled)),'bars up')
 assert(!s.press('verify'));assert.match(last(s),/RELEASED/)
 assert(s.press('release'),last(s))                 // the same button shuts them
 assert(!s.press('verify'),'bars still up')
 assert(run(s,90,s=>s.crews.every(c=>c.signal==='clear')),'four thumbs')
 assert(s.stationTrain.seats.every(x=>x.sensed&&x.buckled),'empty seats closed with their belts')
 assert(s.inhibits.includes('RESTRAINTS NOT VERIFIED'));assert(!s.press('dispatch'))
 assert(s.press('verify'));assert(s.dispatchReady,s.inhibits+'')
 assert(s.turn('gates','open')&&!s.press('dispatch'));run(s,1.5);assert(s.inhibits.includes('ENTRANCE GATES OPEN'));s.turn('gates','close');run(s,1.5)
 assert(s.press('dispatch'),last(s));assert.equal(s.stationTrain,null)
 // The waiting train does not come in while this one is on its way out.
 assert(!s.press('advance'));assert(run(s,60,s=>s.canAdvance));assert(s.press('advance'))
 assert(!s.turn('gates','open'));s.turn('gates','close')
 assert(run(s,40,s=>s.stationTrain),'arrived');assert(Math.abs(s.stationTrain.s-T.marks.station)<.01)
 // Without a release since it came in nothing verifies.
 assert(!s.press('verify'));assert(s.inhibits.includes('HARNESSES NOT RELEASED SINCE ARRIVAL'))
 // The second train is behind it at the end, on the waiting brake.
 assert(run(s,170,s=>s.waiting),'second train behind the station')
 assert(T.carS(s.stationTrain.s).at(-1)-T.carS(s.waiting.s)[0]>T.CAR,'clear of each other')
}
// ---- Station occupied and the wait taken: a third stop is the brake run.
{
 const s=parked();s.trains[1].phase='main';s.trains[1].s=1180;s.trains[1].v=14
 assert(run(s,60,s=>s.waiting));assert(!s.occupied('main'))
}
// ---- E-stop: everything halts; a train on the lift stays on the cable; the
// reset is on the desk, and AUTO START takes it on.
{
 const s=newShift({role:'staff',hour:13,...calm});assert(run(s,400,s=>s.trains.some(t=>t.phase==='lift'&&t.s>150)))
 const t=s.trains.find(t=>t.phase==='lift');s.handover('operator');s.press('estop');run(s,6);const at=t.s;run(s,5);assert.equal(t.v,0);assert.equal(t.s,at)
 assert(!s.press('autoStart'));assert(!s.press('estopReset'));assert(s.press('estop'));assert(s.press('estopReset'));assert(s.press('autoStart'),last(s))
 assert(run(s,60,s=>t.phase==='main'),'over the top');assert(run(s,150,s=>s.waiting===t||s.stationTrain===t))
 assert(run(s,40,s=>s.catch.state==='home'),'the catch car is back down')
}
// A train on the course with an E-stop pressed runs on to the brakes and holds there.
{
 const s=newShift({role:'staff',hour:13,...calm});assert(run(s,400,s=>s.trains.some(t=>t.phase==='main'&&t.s>400)))
 const t=s.trains.find(t=>t.phase==='main');s.handover('operator');s.press('deskStop');assert(run(s,120,s=>t.phase==='brakeHold'),t.phase+' '+t.s)
 assert(Math.abs(t.s-T.marks.brake)<.1)
 s.press('deskStop');s.press('estopReset');s.press('autoStart');assert(run(s,60,s=>s.waiting===t||s.stationTrain===t),'and comes on after the start')
}
// ---- The desk: modes, warm up, maintenance unlock.
{
 const s=parked();s.turn('mode','man');run(s,5);assert(!s.run);assert(!s.press('autoStart'));assert.match(last(s),/AUTOMATIC/);s.turn('mode','auto');assert(s.press('autoStart'))
 assert(s.turn('warmUp',true));assert(s.inhibits.includes('WARM UP MODE'));s.turn('warmUp',false)
 assert(!s.press('unlockCar',2));s.turn('maint',true);assert(s.press('unlockCar',2));run(s,3)
 const up=s.stationTrain.seats.map((x,k)=>x.h<.1?Math.floor(k/6):null).filter(x=>x!=null);assert(up.length===6&&up.every(c=>c===2),'only car 3 opened: '+up)
}
// ---- Trains moved by hand, and the block reset after it.
{
 const s=parked(),[a,b]=s.trains;assert(!s.press('m:waitFwd'));s.turn('mode','man');run(s,3);assert(!s.run)
 s.trains.forEach(t=>t.seats.forEach(x=>{x.h=Math.max(x.h,.99)}));s.lockAll()
 assert(!s.manualBlock,s.manualBlock);assert(s.press('m:stationFwd'));run(s,4);assert(a.s>T.marks.station+1&&a.s<T.marks.station+2.2,a.s-T.marks.station);s.press('m:stationFwd',false);run(s,2);assert.equal(a.v,0);const at=a.s
 assert(s.press('m:entFwd')===true);run(s,3);assert.equal(a.s,at,'not on those tires yet');s.press('m:entFwd',false)
 s.press('m:stationRev');run(s,12);assert.equal(a.s,T.marks.station,'the switch stops it in position');s.press('m:stationRev',false)
 s.press('m:waitFwd');run(s,6);assert.equal(b.s>T.marks.wait,true);assert(a.s-b.s>17.5,'never into the train ahead');s.press('m:waitFwd',false);s.press('m:waitRev');run(s,12);assert.equal(b.s,T.marks.wait);s.press('m:waitRev',false)
 s.turn('mode','auto');assert(!s.press('autoStart'));assert.match(last(s),/BLOCK RESET/);s.turn('mode','reset');assert.equal(s.stationTrain,a);assert.equal(s.waiting,b);s.turn('mode','auto');assert(s.press('autoStart'),last(s))
}
// ---- A bar that stays shut: an open hand at the row, HARNESS UNLOCK at the desk.
{
 const s=newShift({role:'staff',hour:13,...calm});assert(run(s,300,s=>s.trains.some(t=>t.phase==='main'&&t.seats.some(x=>x.p))))
 assert(s.breakdown('stuck'));let asked=false;const n=s.cycles
 assert(run(s,400,s=>{asked||=s.crews.some(c=>c.signal==='open');return s.cycles>=n+2}),'goes on');assert(asked,'open hand');assert(s.history.some(h=>/HARNESS UNLOCK CAR/.test(h.message)))
}
// ---- A guest too big for the bar: opened on the open hand, shut on the fist, everybody checked again.
{
 const s=newShift({role:'staff',hour:13,...calm});assert(run(s,300,s=>s.stationTrain&&!s.locked&&s.stationTrain.seats.filter(x=>x.p?.state==='seated').length>20))
 const x=s.stationTrain.seats.find(x=>x.p?.state==='seated'),id=x.p.id;x.p.issue={kind:'big'};x.p.stop=.7;let fist=false,open=false,out=false
 assert(run(s,300,s=>{open||=s.crews.some(c=>c.signal==='open');fist||=s.crews.some(c=>c.signal==='fist');out||=s.walkers.some(w=>w.id===id);return !s.stationTrain}),'sent in the end: '+s.inhibits)
 assert(open&&fist&&out)
}
// ---- Every fault stops or holds what it should, and maintenance clears it.
for(const k of faultKinds.filter(k=>!k.crew)){
 const s=newShift({role:'staff',hour:13,...calm});run(s,60)
 assert(s.breakdown(k.id),k.id);assert(s.activeFaults.length);assert(!s.dispatchReady,k.id)
 assert(run(s,240,s=>!s.activeFaults.length&&s.run),k.id+' cleared: '+s.startBlock);const n=s.cycles;assert(run(s,420,s=>s.cycles>n),k.id+' runs again')
}
// ---- A bad day in every seat of the crew: it never gets stuck.
for(const [seed,crew] of [[3,4],[9,2]]){
 const s=newShift({role:'staff',hour:13,crowd:1.2,faultRate:3,issueRate:5,seed,attendants:crew});let at=0,n=0
 run(s,3600,s=>{if(s.cycles!==n){n=s.cycles;at=s.time}assert(s.time-at<620,'stuck since '+at+': '+s.inhibits+' '+s.crews.map(c=>c.task?.kind));return false})
 assert(s.cycles>12,'cycles '+s.cycles)
}
// ---- The way out is on floors and stairs all along, never through the air.
{
 const p=[[0,-1.95],...exitRoute(0)];let y=levelAt(...p[0])
 for(let i=1;i<p.length;i++){const n=Math.ceil(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])/.05);for(let j=1;j<=n;j++){const q=levelAt(p[i-1][0]+(p[i][0]-p[i-1][0])*j/n,p[i-1][1]+(p[i][1]-p[i-1][1])*j/n);assert(Math.abs(q-y)<.3,'step of '+(q-y)+' near '+p[i]);y=q}}
}
// ---- The player as the rear load attendant.
{
 const s=newShift({role:'attendant',hour:13,...calm}),c=s.crews[0];assert(c.player&&c.post==='rearLoad')
 assert(run(s,300,s=>s.stationTrain?.unlocked&&s.locked&&s.stationTrain.seats.some(x=>x.p)),'locked for the check')
 for(const k of crewSeats(c)){Object.assign(c,s.seatSpot(k,0));assert(s.attendantAction('check',k),'check '+k);assert(run(s,9,s=>!c.action));if(!c.checked.has(k)){s.attendantAction('check',k);run(s,4,s=>!c.action)}assert(c.checked.has(k),'checked '+k)}
 Object.assign(c,station.posts.rearLoad.spot);c.path=[]
 assert(run(s,60,s=>s.enableWanted('rearLoad')),'flashes');assert(s.attendantAction('panel',{id:'rearLoad'}));run(s,.7);assert(s.enables.rearLoad);s.signal('clear')
 assert(run(s,60,s=>!s.stationTrain),'sent: '+s.inhibits)
 assert(!s.conduct.length,JSON.stringify(s.conduct))
}
// ---- The park day runs: evening light, closing time, the last train home;
// and what the shared people code looks up is there.
{
 const s=newShift({role:'staff',hour:21.9,crowd:1,...calm});assert(run(s,1500,s=>s.closed),'closes for the day')
 assert(s.hour>22&&s.daylight===0&&s.closing);assert(s.trains.every(t=>['station','waitHold'].includes(t.phase)),'both trains home')
 for(const c of station.crew)if(station.posts[c.post].enable){const q=station.panels[c.post];assert(q.at.x&&q.watch,'ENABLE box of '+c.post)}
}
console.log('El Toro: all tests passed')
