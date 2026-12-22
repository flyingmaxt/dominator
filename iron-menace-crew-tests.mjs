// Iron Menace: the front gate, a restraint that stays shut, the one battery
// pack, and what goes wrong with seats, wheels and guests in the station.
import assert from 'node:assert/strict'
let seed=29
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/iron-menace/track.js')
const {newShift}=await import('./rides/iron-menace/shift.js')
const {crewSeats,station,levelAt,seatName}=await import('./rides/iron-menace/platform.js')
const {seatZ}=await import('./rides/iron-menace/track.js')
const {footY}=await import('./rides/iron-menace/footway.js')
const {charger}=await import('./rides/iron-menace/evac.js')
const {step}=await import('./rides/iron-menace/walk.js')
const {hmiTries}=await import('./rides/iron-menace/release.js')
const {verify,guestIssues}=await import('./rides/iron-menace/guests.js')
// A turn of a switch whose key may have to go in first.
const key=(s,id,value)=>{s.putKey(id);return s.turn(id,value)}
const dt=.05,run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);s.events.length=0;if(each&&each(s))return true}return false}
const busy=o=>newShift({hour:12,crowd:1.3,seed:6,issueRate:0,...o}),quiet=o=>newShift({hour:12,crowd:0,seed:5,...o})
const riding=s=>s.trains.find(t=>t.phase==='course'&&t.seats.some(x=>x.p))
// Somebody takes over the load side from here on.
const takeOver=s=>{s.role='attendant';s.playerCrew=0;s.crews[0].player=true;s.crews[0].task=null;return s.crews[0]}
// The player on foot, straight at each corner of a way.
// Up to somebody who stands on the very spot is close enough.
const taken=(s,me,x,z)=>Math.hypot(x-me.x,z-me.z)<.6&&[...s.crews,...s.walkers].some(q=>q!==me&&Math.hypot(q.x-x,q.z-z)<.5)
const go=(s,me,way)=>{for(const [x,z] of way){let n=0;while(Math.hypot(x-me.x,z-me.z)>.12&&!taken(s,me,x,z)&&n++<700){const d=Math.hypot(x-me.x,z-me.z),others=[...s.crews,...s.walkers,s.op].filter(q=>q!==me&&Math.hypot(q.x-me.x,q.z-me.z)<1.2);step(s,me,(x-me.x)/d*Math.min(d,.08),(z-me.z)/d*Math.min(d,.08),{},others);s.tick(dt);s.events.length=0}if(n>=700)return false}return true}

// ---- The front gate opens with the front floor, from the panel, and never
// for somebody who walks up to it.
{
 const s=quiet({role:'operator'});s.press('rideStart')
 assert(run(s,200,s=>s.stationTrain&&!s.stationTrain.v&&s.floor>.995),'a train and the floor up')
 assert.equal(s.frontGate,'closed')
 // Up against both leaves, from the platform.
 for(const z of [1.9,-1.9]){
  const me={x:2.8,z,y:T.P};let why=null
  for(let i=0;i<60;i++){why=step(s,me,.05,0,{},[])??why;run(s,.05);assert.equal(s.frontGate,'closed','it stays shut')}
  assert(me.x<3.1,'nobody through it: '+me.x.toFixed(2));assert(/OPERATION MODE to MANUAL/.test(why??''),'and the way to open it is said')
 }
 // From the panel in AUTO: nothing. In MANUAL, with every vest down: open.
 assert(!s.press('platformRetract')||s.floor>.995);run(s,3);assert.equal(s.frontGate,'closed','not from AUTO')
 key(s,'mode','manual');s.press('unlockAll');run(s,2);s.press('lockAll')
 assert(run(s,60,s=>s.stationTrain.seats.every(x=>x.sensed)),'the crew pushes the empty vests down')
 assert(s.press('platformRetract')!==false);assert(run(s,20,s=>s.frontGate==='open'),'MANUAL and PLATFORM RETRACT open it')
 const me={x:2.8,z:1.9,y:T.P};for(let i=0;i<40;i++)step(s,me,.05,0,{},[]);assert(me.x>4.2,'and now there is a way out: '+me.x.toFixed(2))
 // It does not shut on somebody who is out there.
 s.op.x=me.x;s.op.z=me.z;s.op.y=me.y;s.press('platformExtend');run(s,1);assert.equal(s.frontGate,'open','not while somebody is out in front');assert(/out in front/.test(s.notice?.text??''))
 s.op.x=station.console.x;s.op.z=station.console.z;s.op.y=T.P;s.press('platformExtend');assert(run(s,20,s=>s.frontGate==='closed'),'then it shuts')
 console.log('iron menace front gate ok')
}
// ---- A restraint that stays shut: nothing at the seat opens it. The HMI
// first, then the one pack from the booth.
{
 // A train home with seat or row stuck; hmi: which send lets it go.
 const stuck=(role,kind,hmi,o={})=>{
  const s=busy({role,...o});if(role==='operator')s.press('rideStart')
  const op=s=>{if(role!=='operator')return;const st=s.stationTrain;if(s.floor>.995&&st&&s.locked&&!st.unlocked)s.press('unlockAll')
   if(st&&!s.locked&&st.seats.some(x=>x.p?.state==='seated')&&!s.boardingNow()&&st.seats.every(x=>!x.p||x.p.sitT>3)&&!s.gateCmd.some(Boolean))s.press('lockAll')
   if(st&&s.allEnabled&&s.dispatchReady&&!s.sequence){s.press('dispatchL',true);s.press('dispatchR',true)}else if(s.desk.dispatchL&&!s.sequence){s.press('dispatchL',false);s.press('dispatchR',false)}}
  assert(run(s,500,s=>{op(s);return !!riding(s)}),'riders out on the course')
  const t=riding(s);assert(s.breakdown(kind));const ks=t.seats.flatMap((x,k)=>x.stuck?[k]:[]);for(const k of ks)t.seats[k].stuck.hmi=hmi
  assert(run(s,400,s=>{op(s);return t===s.stationTrain&&!s.locked}),'home and unlocked')
  assert(ks.every(k=>t.seats[k].lock),'still shut');return {s,t,ks}
 }
 for(const [kind,hmi,attendants] of [['stuck',1,4],['stuck',null,2],['contact',2,4],['contact',null,4]]){
  const {s,t,ks}=stuck('staff',kind,hmi,{attendants}),name=kind+' '+hmi+' '+attendants;let packs=0,asked=false,tries=0
  assert.equal(ks.length,kind==='stuck'?1:7)
  assert(run(s,150,s=>{asked||=s.crews.some(c=>c.signal==='open');tries=Math.max(tries,...ks.map(k=>t.seats[k].stuck?.tries??0));if(s.packWork)packs++
   if(s.packWork)assert(s.packWork.by==null||s.crews[s.packWork.by].side,'an exit-side attendant has it');return ks.every(k=>!t.seats[k].lock)}),name+': opens')
  assert(asked,name+': an attendant shows the booth which row');assert.equal(packs>0,hmi==null,name+': the pack only when the HMI does not do it');assert(tries>=(hmi??hmiTries)-1&&tries<=hmiTries)
  assert(run(s,60,()=>ks.every(k=>!t.seats[k].p)),name+': the riders get out');assert(ks.every(k=>t.seats[k].out),name+': closed until maintenance has looked')
  assert(run(s,250,()=>t.phase==='depart'),name+': and the train goes');assert(!s.rescue&&!s.packWork,name+': the pack is back on its charger');assert(ks.every(k=>!t.seats[k].p),name+': the seats ride empty')
 }
 // The player at the desk: the HMI says no twice, then the pack by hand.
 {
  const {s,t,ks:[k]}=stuck('operator','stuck',null),r=Math.floor(k/7);let hold=t=>run(s,t)
  s.sel={row:r,seat:k%7};s.press('hmiEnable',true);assert.equal(s.packNear('op'),null,'no job for the pack yet')
  for(let i=0;i<hmiTries;i++){assert(s.hmi('release'),'sent');hold(2);assert(t.seats[k].lock,'still shut');assert(s.history.some(h=>h.alarm&&/NOT RELEASED/.test(h.message)),'and the HMI says so')}
  s.press('hmiEnable',false);assert(s.rescue,'now the pack')
  assert(go(s,s.op,[[6,5.5],[charger.spot.x,charger.spot.z]]));assert.equal(s.packNear('op').id,'take');assert.equal(s.packUse('op'),null);assert.equal(s.packWork.by,'op')
  assert.equal(s.rescue.by,'op','nobody else goes for it')
  const q=s.socketSpot(r);assert(go(s,s.op,[[5.2,5.4],[4.4,5.2],[3.2,5.2],[2.6,4.2],[2.4,2.9],[q.x,2.72]]),'out to the car')
  assert.equal(s.packNear('op').id,'plug');s.packUse('op');s.packUse('op');hold(.4);s.packUse('op',false);hold(.2);assert(t.seats[k].lock,'a tap on RELEASE does nothing')
  s.packUse('op');hold(2);s.packUse('op',false);assert(!t.seats[k].lock&&t.seats[k].out,'held: it lets go')
  hold(2);assert(t.seats[k].p,'nobody climbs over the lead');assert.equal(s.packNear('op').id,'unplug');s.packUse('op');assert(run(s,20,()=>!t.seats[k].p),'out')
  assert(go(s,s.op,[[2.4,2.9],[2.6,4.2],[3.2,5.2],[4.4,5.2],[5.2,5.4],[charger.spot.x,charger.spot.z]]));assert.equal(s.packNear('op').id,'hang');s.packUse('op');assert(!s.rescue&&!s.packWork,'hung up again')
 }
 // The player on the platform: an open hand at the row, and no lever.
 {
  const {s,t,ks:[k]}=stuck('staff','stuck',1),c=takeOver(s);run(s,2)
  assert.equal(s.attendantAction('lever',k),false,'there is no release at the seat')
  const q=s.seatSpot(k,c.side);c.x=q.x;c.z=c.side?2.3:-2.3;s.signal('open');assert.equal(c.signal,'open')
  assert(run(s,20,()=>!t.seats[k].lock),'the booth opens it from the HMI')
 }
 console.log('iron menace stuck restraints ok')
}
// ---- One pack on the ride: on its charger or with one person.
{
 const s=newShift({role:'staff',hour:12,crowd:1.2,seed:5,practice:'brakes'});let taken=0,had=false
 assert(run(s,420,s=>{const on=!!s.packWork;if(on&&!had)taken++;had=on;return s.evacLog.length&&!s.evac}));assert.equal(taken,1,'taken once, brought back once')
 console.log('iron menace battery pack ok')
}
// ---- Seats and wheels the crew finds wanting.
{
 const found=(kind,attendants)=>{const s=busy({role:'staff',attendants});assert(run(s,300,riding));assert(s.breakdown(kind));return s}
 for(const attendants of [4,2]){
  // A knocking wheel: off as usual, nobody on until maintenance is done.
  {const s=found('wheel',attendants),t=s.trains.find(t=>t.knock!=null);let boarded=false
   assert(run(s,200,s=>s.visit?.kind==='wheel'&&t===s.stationTrain),'maintenance is called');assert(run(s,60,s=>{boarded||=s.boardingNow();return !s.visit}),'and done within a minute')
   assert(!boarded,'nobody boards meanwhile');assert(run(s,200,()=>t.phase==='depart'))}
  // A leaking cylinder: up again after the lock, twice; the guest changes
  // and the vest is pinned before anything goes.
  {const s=found('leak',attendants),t=s.trains.find(t=>t.seats.some(x=>x.leak)),k=t.seats.findIndex(x=>x.leak);let low=false,out=null
   assert(run(s,400,s=>{const x=t.seats[k];if(t===s.stationTrain&&s.locked&&t.unlocked&&x.h<verify&&x.lock)low=true;if(s.visit?.kind==='leak')out??=s.time
    assert(!s.sequence||x.leak==null||x.sensed,'no sequence with that vest up');return t.phase==='depart'&&out!=null}),'it leaves in the end')
   assert(low,'the vest crept up');assert(!t.seats[k].leak&&t.seats[k].out&&!t.seats[k].p&&t.seats[k].sensed,'pinned, proven and empty')}
  // A worn latch: open again at the second pull, and that seat is closed.
  {const s=found('latch',attendants),t=s.trains.find(t=>t.seats.some(x=>x.latch)),k=t.seats.findIndex(x=>x.latch);t.seats[k].latch.seen=0
   assert(run(s,500,()=>t.seats[k].out),'seat closed');assert(run(s,200,()=>t.phase==='depart')&&!t.seats[k].p)}
 }
 console.log('iron menace seats and wheels ok')
}
// ---- Guests.
{
 const give=(s,t,kind)=>{const k=t.seats.findIndex(x=>x.p);t.seats[k].p.issue={kind};return k}
 // A jammed buckle: the attendant opens it, simulated or played.
 for(const role of ['staff','attendant']){
  const s=busy({role:'staff'});assert(run(s,300,riding));const t=riding(s),k=role==='staff'?give(s,t,'jam'):crewSeats(s.crews[0]).find(k=>t.seats[k].p);t.seats[k].p.issue={kind:'jam'}
  if(role==='attendant'){assert(run(s,200,s=>t===s.stationTrain));takeOver(s)}
  assert(run(s,200,()=>s.jammed(t.seats[k])),'jammed');run(s,8)
  if(role==='attendant'){assert(t.seats[k].p&&t.seats[k].buckled,'waits for the player');const c=s.crews[s.playerCrew],q=s.seatSpot(k,c.side);c.x=q.x;c.z=q.z;assert(s.attendantAction('belt',k))}
  assert(run(s,60,()=>!t.seats[k].p),'and out')
 }
 // Back out to the cubby and into the same seat, before the lock.
 {const s=busy({role:'staff'});assert(run(s,300,s=>s.stationTrain?.seats.some(x=>x.p?.state==='seated')));const t=s.stationTrain,k=give(s,t,'forgot'),w=t.seats[k].p,n=s.binItems.length;w.item=null
  assert(run(s,30,()=>!t.seats[k].p&&w.toBin),'up again');assert(run(s,60,()=>t.seats[k].p===w),'back in the same seat');assert(s.binItems.some(b=>b.owner===w.id)&&!s.locked);assert(run(s,150,()=>t.phase==='depart'))}
 // A phone on the lift: the booth says so on the microphone.
 {const s=busy({role:'operator'});s.press('rideStart');const t=s.trains[0];assert(run(s,300,s=>{const st=s.stationTrain;if(s.floor>.995&&st&&s.locked&&!st.unlocked)s.press('unlockAll');return st?.seats.filter(x=>x.p?.sitT>3).length>8&&!s.boardingNow()}))
  const st=s.stationTrain;s.press('lockAll');give(s,st,'film');assert(run(s,150,s=>{if(s.allEnabled&&s.dispatchReady&&!s.sequence){s.press('dispatchL',true);s.press('dispatchR',true)}return st.phase==='lift'}))
  assert(run(s,60,s=>s.filming),'seen on the camera');assert.equal(s.speechList[0].id,'phone');assert(s.announce('phone'));assert(run(s,5,s=>!s.filming)&&!st.seats.some(x=>x.p?.filming),'and put away')}
 // Everything an attendant fixes at the seat, and everybody turned away.
 for(const kind of Object.keys(guestIssues).filter(k=>guestIssues[k].fix)){const s=busy({role:'staff'});assert(run(s,300,s=>s.stationTrain?.seats.some(x=>x.p?.state==='seated')&&!s.locked));const t=s.stationTrain,k=give(s,t,kind),p=t.seats[k].p;assert(run(s,150,()=>t.phase==='depart'),kind);assert(p.issue.done&&t.seats[k].p===p,kind+' put right')}
 for(const kind of ['boot','unfit','cast']){const s=busy({role:'staff'});assert(run(s,300,s=>s.lanes[1].length>2));const w=s.lanes[1][0];w.issue={kind};w.joinedAt=0;assert(run(s,90,()=>w.state==='away')||w.state!=='seated',kind)}
 console.log('iron menace guests ok')
}
// ---- An evacuation with the station empty: the load attendant cannot cross to
// the booth, so the exit attendant fetches the pack.
for(const practice of ['lift','brakes']){
 let empty=0
 for(let seed=1;seed<=12&&!empty;seed++){const s=newShift({role:'attendant',hour:12,crowd:1.2,seed,attendants:4,practice});if(!run(s,200,s=>s.keyOut&&s.evac?.ok)||s.stationTrain)continue
  empty++;assert(run(s,400,s=>s.evac?.counted),practice+': everybody out')}
 if(practice==='lift')assert(empty)
}
// ---- Everybody's feet stay on something the whole way through an evacuation.
for(const [practice,seed] of [['lift',1],['lift',7],['brakes',2],['brakes',3]]){
 const s=newShift({role:'operator',hour:12,crowd:1.2,seed,attendants:seed%2?4:2,practice});s.role='staff';const was=new Map();let seen=0
 const y=w=>w.y??levelAt(w.x,w.z),floor=w=>{const t=s.evacTrain;const r=!t?null:w.state==='evac'&&!w.walkway?w.row:w.action?.job==='shut'&&w.z<2.2?w.action.r:null;return r!=null&&(!r||Math.abs(w.z)<1.3||w.z>2.2)?null:(w.x>2.96||w.x<-2.9)&&Math.abs(w.z)<3.2?footY(w.x):levelAt(w.x,w.z)}
 assert(run(s,500,s=>{for(const w of [...s.walkers,...s.crews,s.op]){const h=y(w),f=floor(w),q=was.get(w),at=`${practice} ${seed}: ${w.state??w.panel??'operator'} at ${w.x.toFixed(2)}, ${h.toFixed(2)}, ${w.z.toFixed(2)}`
   if(f!=null)assert(Math.abs(h-f)<.25,at+' over '+f.toFixed(2));if(w.state==='evac')seen++
   if(q)assert(Math.abs(h-q.y)<.3,at+' from '+q.y.toFixed(2));was.set(w,{y:h})}
  return s.evac?.counted}),'counted');assert(seen>1000)
 // Then every vest goes down under somebody's hands, seat 1 too, and its belt
 // is fastened.
 const t=s.evacTrain,down=new Set();assert(t.seats.every(x=>!x.p))
 assert(run(s,120,s=>{t.seats.forEach((x,k)=>{if(x.push>0&&!down.has(k)){down.add(k);const c=s.crews.find(c=>c.action?.job==='shut'&&c.action.r===Math.floor(k/7)&&c.action.seat===k%7);assert(c&&Math.abs(c.z-seatZ(k%7))<.1,'somebody at '+seatName(k));const f=floor(c);if(f!=null)assert(Math.abs(c.y-f)<.25,'their feet on the deck at '+seatName(k)+': '+c.y.toFixed(2)+' over '+f.toFixed(2))}});return !s.evac||s.evac.shut.every(Boolean)}),'rows closed')
 assert.equal(down.size,21,practice+' '+seed+': pushed '+[...down]);assert(t.seats.every(x=>x.lock&&x.buckled&&x.past),'down, locked and belted: '+t.seats.map(x=>x.h.toFixed(2)))
}
console.log('iron menace evacuations on foot ok')
// ---- STATION STOP on an attendant panel: what moves in the station holds,
// the rest of the ride goes on. ACKNOWLEDGE and RIDE START let it go again.
{
 const mine=()=>{const s=busy({role:'staff'});assert(run(s,400,riding));return s},desk=s=>{s.role='operator'}
 // A train rolling in, the other one still on the course or the lift.
 {const s=mine();assert(run(s,300,s=>s.trains.some(t=>t.phase==='advance'&&t.v>1)));desk(s)
  const t=s.trains.find(t=>t.phase==='advance');assert(s.panel('frontLoad','stationStop'));assert.equal(s.stationHold.id,'frontLoad')
  run(s,3);assert.equal(t.phase,'advance');assert.equal(t.v,0);assert(s.run&&!s.latched,'the ride itself runs on');assert.match(s.inhibits.join(),/STATION STOP · FRONT LOAD PANEL/)
  s.press('ack');assert.equal(s.press('rideStart'),false,'not with the head still in');s.panel('frontLoad','stationStop')
  s.press('ack');run(s,3);assert.equal(t.v,0,'acknowledging does not move it');assert(s.press('rideStart'));assert(run(s,20,()=>t===s.stationTrain),'and on into the station')}
 // The other train out on its way does not notice.
 {const s=mine();const t=riding(s),at=t.s;desk(s);s.panel('backLoad','stationStop');run(s,4);assert(t.s-at>20&&t.v>2);assert(run(s,90,()=>['br1Hold','br2Hold','br2'].includes(t.phase)),'home to its brakes')}
 // Out of the station, on the tyres and then on the chain.
 for(const phase of ['depart','lift']){const s=mine();assert(run(s,300,s=>s.trains.some(t=>t.phase===phase&&t.v>.8)));desk(s);const t=s.trains.find(t=>t.phase===phase);if(s.trainIn('station')!==t)continue
  s.panel('backUnload','stationStop');run(s,3);assert(t.v<.01&&t.phase===phase,phase+' holds');s.panel('backUnload','stationStop');s.press('ack');s.press('rideStart');assert(run(s,60,()=>t.phase==='crest'),phase+': up the lift after all')}
 // The floor half away: the sequence is dropped and the floor comes back.
 {const s=mine();assert(run(s,300,s=>s.sequence&&s.floor<.7&&s.floor>.4));desk(s);const t=s.stationTrain,f=s.floor;s.panel('frontUnload','stationStop');run(s,3);assert(Math.abs(s.floor-f)<.05&&!s.sequence&&t===s.stationTrain);assert.equal(s.enables.backLoad,false,'the ENABLEs start over');s.panel('frontUnload','stationStop')
  s.press('ack');s.press('rideStart');assert(run(s,20,s=>s.floor>.995),'floor up again')}
 // The simulated crew: a guest over the air gate, pressed, back, and going on.
 for(const attendants of [4,2]){const s=busy({role:'staff',attendants});s.issueRate=1;assert(run(s,400,s=>s.trains.some(t=>t.phase==='advance'&&t.v>1)&&s.lanes.some(l=>l[0]&&!l[0].path?.length)))
  assert(s.leanOver(s.lanes.findIndex(l=>l[0]&&!l[0].path?.length)));assert(run(s,6,s=>s.stationHold),'pressed in time');assert(run(s,30,s=>!s.leaning&&!s.stationHold)&&!s.stationStopIn&&!s.conduct.length);s.issueRate=0;assert(run(s,60,s=>s.stationTrain))}
 // Played: too late is written up.
 {const s=busy({role:'staff'});s.issueRate=1;assert(run(s,400,s=>s.trains.some(t=>t.phase==='advance'&&t.v>1)&&s.lanes.some(l=>l[0]&&!l[0].path?.length)));const c=takeOver(s)
  s.leanOver(s.lanes.findIndex(l=>l[0]&&!l[0].path?.length));if(s.crews.length>1)for(const q of s.crews)if(!q.side&&q!==c)q.action={kind:'panel',id:q.panel,button:'none',t:-99,len:1}
  assert(run(s,30,s=>s.stationTrain));run(s,1);assert(s.conduct.some(q=>q.code==='slowStop'))}
 console.log('iron menace station stop ok')
}
// ---- Every vest that is closed gets its belt, somebody in the seat or not.
{
 for(const attendants of [4,2]){
  // Some seats closed for the first ten minutes.
  const s=busy({role:'staff',seed:4,attendants});for(const t of s.trains)for(const k of [1,6,9,12,20]){t.seats[k].out=true;t.seats[k].outUntil=600}
  let sent=0,empty=0,again=0;const was=new Map()
  run(s,1500,s=>{const t=s.trains.find(t=>t.phase==='depart');if(t&&was.get(t)!==t.dispatchedAt){was.set(t,t.dispatchedAt);sent++;t.seats.forEach((x,k)=>{assert(x.buckled,'belt fastened in seat '+k+(x.p?'':' (empty)'));if(!x.p){empty++;x.was=sent}else if(x.was===sent-2)again++})}})
  assert(sent>8&&empty>5,sent+' trains, '+empty+' empty seats');assert(again>0,'the next guest sits there again')
 }
 const s=busy({role:'staff',seed:4});for(const t of s.trains)for(const k of [1,15]){t.seats[k].out=true;t.seats[k].outUntil=1e9}
 assert(run(s,400,s=>s.stationTrain?.unlocked&&s.locked&&s.stationTrain.seats.some((x,k)=>!x.p&&crewSeats(s.crews[0]).includes(k)&&!x.buckled&&!x.checked)));const c=takeOver(s);c.action=null;c.path=[]
 const st=s.stationTrain,k=crewSeats(c).find(k=>!st.seats[k].p&&!st.seats[k].buckled),q=s.seatSpot(k,c.side);c.x=q.x;c.z=q.z;assert(s.attendantAction('check',k));assert(run(s,4,()=>c.checked.has(k)));assert(st.seats[k].buckled&&st.seats[k].sensed);assert.match(s.notice.text,/empty, vest down and belt fastened/)
 console.log('iron menace empty belts ok')
}
// ---- Every restraint is cycled before it verifies again: on an empty seat an
// attendant takes the belt off and brings the vest up, then pushes it down and
// belts it at the check.
{
 for(const attendants of [4,2]){
  const s=busy({role:'staff',seed:4,crowd:.35,attendants});let sent=0,opened=0,was=null,up=new Set(),gates=false
  run(s,1500,s=>{const st=s.stationTrain
   if(st!==was){was=st;up=new Set()}
   if(!st)return
   if(!s.locked)st.seats.forEach((x,k)=>{if(x.h<=.25&&!x.buckled)up.add(k)})
   for(const c of s.crews)if(c.action?.kind==='open'&&c.action.t<=dt){opened++;assert(!st.seats[c.action.k].p&&!s.locked&&s.floor>.995&&!st.v,'an empty, released seat')}
   if(s.panels.backLoad.airGates&&!gates)assert(!s.shutSeats.length&&st.seats.every((x,k)=>x.p||x.stuck||up.has(k)),'the air gates open once every vest is up')
   gates=s.panels.backLoad.airGates
   if(s.sequence&&!st.counted){st.counted=true;sent++;assert(st.seats.every((x,k)=>x.cycled&&x.sensed&&up.has(k)),'each one was up and is down again')}
   if(!s.sequence&&!st.unlocked)st.counted=false})
  assert(sent>6&&opened>40,attendants+' attendants: '+sent+' trains, '+opened+' seats opened')
 }
 // Locked before the crew had a chance: down and sensed, but it does not count.
 const {drawCheck}=await import('./rides/iron-menace/checkscreen.js'),{conditions}=await import('./rides/iron-menace/hmi.js')
 const green=s=>{let n=0,style='';const g=new Proxy({},{get:(o,k)=>k==='fill'?()=>{n+=style==='#24bd45'}:k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{if(k==='fillStyle')style=v;return true}});drawCheck(g,1024,768,s);return n}
 const early=()=>{const s=quiet({role:'operator',faultRate:0,issueRate:0}),st=()=>s.stationTrain
  for(const x of st().seats)Object.assign(x,{h:1.135,buckled:true,belt:1,lock:true,cycled:true});s.locked=true;st().unlocked=false;s.press('rideStart');run(s,.2)
  assert.equal(green(s),21,'still verified as it stands after the ride');assert(s.press('unlockAll'));run(s,.1);assert.equal(green(s),0,'released: every one has to be cycled');assert(s.press('lockAll'));run(s,.2)
  assert(st().seats.every(x=>x.sensed&&!x.cycled));assert(s.inhibits.includes('21 RESTRAINTS NOT CYCLED')&&!s.enablePermit,s.inhibits.join());assert.equal(green(s),0)
  assert(conditions(s).some(([t,ok])=>t==='RESTRAINTS VERIFIED 0 / 21'&&!ok));assert(!s.press('platformRetract')||s.floorCmd===1);return s}
 {const s=early();assert(run(s,40,s=>s.crews.some(c=>c.signal==='open')),'an open hand to the booth')
  assert(!s.crews.some(c=>c.checked.size),'and nobody passes such a seat')
  assert(s.press('unlockAll'));assert(run(s,60,s=>s.stationTrain.seats.every(x=>x.cycled)),'released again, they open every one');assert(!s.crews.some(c=>c.signal==='open'))
  assert(s.press('lockAll'));assert(run(s,90,s=>s.enablePermit&&s.crews.every(c=>crewSeats(c).every(k=>c.checked.has(k)))),'pushed down, belted and verified');assert.equal(green(s),21)}
 // One row at a time from the HMI does it too, with the fist at the end.
 {const s=early();let n=0;for(let i=0;i<12&&s.stationTrain.seats.some(x=>!x.cycled||!x.lock);i++){
   assert(run(s,60,s=>s.crews.some(c=>c.signal==='open')||s.reopened&&s.crews.some(c=>c.signal==='fist')||s.stationTrain.seats.every(x=>x.cycled&&x.lock)),'they ask')
   const c=s.crews.find(c=>c.signal==='open');if(c&&!s.reopened){s.sel={row:c.row,seat:null};s.press('hmiEnable',true);assert(s.hmi('release'));s.press('hmiEnable',false);n++;run(s,.3)}
   assert(run(s,60,s=>!s.reopened||s.crews.some(c=>c.signal==='fist')),'a fist once the row is done');if(s.reopened)s.press('lockAll');run(s,.3)}
  assert.equal(n,3,'three rows');assert(run(s,90,s=>s.enablePermit),'verified in the end')}
 // The player on the load side does their own.
 {const s=busy({role:'staff',seed:4,crowd:.35});assert(run(s,600,s=>s.shutSeats.filter(k=>k%7<4&&k>=7).length>3&&!s.crews.some(c=>c.action?.kind==='open')));const c=takeOver(s);c.action=null;c.path=[]
  const mine=()=>s.shutSeats.filter(k=>s.seatsFor(c).includes(k)),k=mine()[0],q=s.seatSpot(k,c.side),x=s.stationTrain.seats[k]
  assert(!s.attendantAction('open',s.shutSeats.find(k=>k%7>3)??99),'not on the other side');c.x=q.x;c.z=q.z;assert(s.attendantAction('open',k));run(s,.4);assert(x.buckled&&x.h>1);assert(run(s,3,s=>!c.action));run(s,.4);assert(!x.buckled&&x.cycled&&x.h<.2);assert.match(s.notice.text,/belt off, vest up/)
  const sent=s.dispatches;run(s,40);assert(mine().length&&!s.locked&&s.dispatches===sent&&!s.panels.backLoad.airGates,'the others wait for the player')
  while(mine().length){const k=mine()[0],q=s.seatSpot(k,c.side);c.x=q.x;c.z=q.z;assert(s.attendantAction('open',k));run(s,2.6)}
  assert(run(s,60,s=>s.locked||s.stationTrain.seats.every(x=>x.cycled)))}
 console.log('iron menace cycled restraints ok')
}
// ---- Four attendants: rows 1 and 3 have their own, row 2 goes to whoever is
// done first on that side, and nobody does it twice.
{
 const s=newShift({role:'staff',hour:12,crowd:1.2,seed:3,issueRate:0,attendants:4}),who={},done=new Map();let sent=0
 run(s,1500,s=>{for(const c of s.crews){const a=c.action;if(a?.kind==='check'&&a.t>.5&&a.k>=7&&a.k<14)assert(c.rows.includes(1)&&s.sharedBy(c)===c&&c.own.every(r=>crewSeats({...c,rows:[r]}).every(k=>c.checked.has(k))),'own row first')}
  const t=s.trains.find(t=>t.phase==='depart');if(t&&done.get(t)!==t.dispatchedAt){done.set(t,t.dispatchedAt);sent++;assert.deepEqual(s.crews.flatMap(crewSeats).sort((a,b)=>a-b),[...Array(21).keys()]);assert(s.crews.every(c=>crewSeats(c).every(k=>c.checked.has(k))));for(const c of s.crews)if(c.rows.length>1)who[c.panel]=(who[c.panel]??0)+1}})
 assert(sent>12,sent+' trains');assert(who.frontLoad>0&&who.backLoad>0&&who.frontUnload>0,JSON.stringify(who)) // the back unload attendant has the longest way
 // Played: done first, row 2 is theirs; started on row 2, theirs too; slow, the other one has it.
 for(const way of ['first','start','slow']){
  const s=busy({role:'staff',attendants:4});assert(run(s,400,s=>s.stationTrain?.unlocked&&s.locked&&!s.boardingNow()&&!s.crews.some(c=>c.checked.size)));const c=takeOver(s),front=s.crews.find(o=>o!==c&&o.side===c.side)
  c.action=null;c.path=[];const check=k=>{const q=s.seatSpot(k,c.side);c.x=q.x;c.z=q.z;assert(s.attendantAction('check',k));assert(run(s,6,()=>c.checked.has(k)))}
  if(way==='slow'){assert(run(s,30,()=>s.sharedBy(c)===front));assert(!s.seatsFor(c).some(k=>k<14));[14,15,16,17].forEach(check);assert.deepEqual(c.rows,[2]);continue}
  front.action={kind:'none',t:-99,len:1};if(way==='start'){check(7);assert.equal(s.sharedBy(c),c);assert.equal(crewSeats(c).length,8);continue}
  [14,15,16,17].forEach(check);assert.equal(s.sharedBy(c),c);assert.match(s.notice.text,/row 2 is yours too/)
 }
 console.log('iron menace shared row ok · '+sent+' trains, '+JSON.stringify(who))
}
// ---- A rough afternoon: everything at once for a long while, and the ride
// keeps coming back.
for(const [attendants,sd] of [[4,3],[2,8]]){
 const s=newShift({role:'staff',hour:12,crowd:1.3,seed:sd,attendants,issueRate:8,faultRate:6});let last=0,at=0,kinds=new Set()
 for(let t=0;t<3000;t+=dt){s.tick(dt);s.events.length=0;for(const f of s.faults)kinds.add(f.id);if(s.visit)kinds.add(s.visit.kind);if(s.rescue)kinds.add('pack');if(s.cycles!==last){last=s.cycles;at=s.time}
  assert(s.time-at<900,attendants+' attendants: nothing moves any more at '+s.time.toFixed(0)+' · '+s.inhibits+' · '+JSON.stringify(s.crews.map(c=>[c.panel,c.signal,c.task,c.action])))}
 assert(kinds.size>7&&s.cycles>12,s.cycles+' cycles, '+[...kinds]);console.log('iron menace rough afternoon ok · '+s.cycles+' cycles, '+kinds.size+' kinds of trouble')
}
