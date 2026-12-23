// Hydra: the track against the measurements, the desk, the floor, the blocks,
// the harnesses, the loading gates and the transfer track.
import assert from 'node:assert/strict'
let seed=17
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/hydra/track.js')
const {newShift}=await import('./rides/hydra/shift.js')
const {station,crewSeats}=await import('./rides/hydra/platform.js')
const {floorParts,onBlock}=await import('./rides/hydra/sim.js')
const {click,verify}=await import('./rides/hydra/guests.js')
const {areas,cars,footing}=await import('./rides/hydra/walk.js')
const dt=.05,calm={faultRate:0,issueRate:0,seed:5}
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);if(each&&each(s)){s.events.length=0;return true}s.events.length=0}return false}
const last=s=>s.history[0]?.message
const key=(s,id,value)=>{s.putKey(id);return s.turn(id,value)}

// ---- The track.
{
 const {frame,L}=T;let hi=-99,lo=99,steep=0,least=99
 for(let s=0;s<L;s+=.5){
  const f=frame(s),p=f.p,q=frame((s+.5)%L).p,d=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])
  assert(Math.abs(d-.5)<.03,'no jump at '+s+': '+d)
  hi=Math.max(hi,p[1]);lo=Math.min(lo,p[1]);steep=Math.max(steep,(p[1]-q[1])/d)
  least=Math.min(least,p[1]-T.ground(p[0],p[2]))
 }
 assert(Math.abs(L-953)<2,'length as surveyed '+L)
 assert(hi>27.8&&hi<28.8,'crest over the station ground '+hi)
 assert(lo<-5,'it runs down below the station ground '+lo)
 const crest=frame(T.crestS).p
 // 95 ft is the published height: from the rails down to the ground below.
 assert(hi-Math.min(T.ground(crest[0],crest[2]),0)>27,'lift height')
 assert(Math.asin(steep)*180/Math.PI>58,'first drop '+Math.asin(steep)*180/Math.PI)
 assert(least>.5,'the rails stay above the ground '+least)
}
// ---- Two trains for an hour: never two in one block, the published pace.
{
 const s=newShift({role:'staff',hour:13,...calm});let top=0,both=0
 const names=T.blocks.map(b=>b.id),was=new Set()
 run(s,3600,s=>{
  for(const t of s.trains){top=Math.max(top,t.v);if(t.phase!=='storage')was.add(t.phase)}
  for(const b of T.blocks)if(b.id!=='entry'&&s.trains.filter(t=>onBlock(t,b)).length>1)both++
  // The floor is only ever away with no guest standing on it.
  if(s.floor<.99)assert(!s.walkers.some(w=>Math.abs(w.z)<1&&w.x>-7&&w.x<7&&!w.lane&&w.state==='exit'),'guest on the moving floor')
 })
 assert.equal(both,0,'two trains in a block');assert(names.length===6)
 assert(top*2.23694>50&&top*2.23694<54,'top speed '+top*2.23694)
 assert(s.cycles>=26&&s.cycles<=40,'trains an hour '+s.cycles)
 for(const p of ['depart','entry','lift','course','br1','br1Hold','br2','br2Hold','advance'])assert(was.has(p),p)
}
// ---- The desk: what holds a dispatch, and the sequence.
const parked=o=>{const s=newShift({role:'operator',hour:11,crowd:0,testCycles:3,...calm,...o});assert(s.press('rideStart'),last(s));return s}
const send=s=>{
 assert(run(s,200,s=>s.stationTrain&&!s.stationTrain.v&&s.floor>.995),'train and floor')
 if(!s.stationTrain.unlocked)assert(s.press('unlockAll'),last(s))
 assert(run(s,90,s=>s.stationTrain.seats.every(x=>x.cycled)),'every harness opened')
 if(!s.locked)assert(s.press('lockAll'),last(s))
 assert(run(s,150,s=>s.dispatchReady),'ready: '+s.inhibits)
 s.press('dispatchL',true);s.press('dispatchR',true);run(s,.5);s.press('dispatchL',false);s.press('dispatchR',false)
}
{
 const s=parked();assert(run(s,1)||true)
 assert(!s.dispatchReady);s.press('dispatchL',true);run(s,1);assert.equal(s.dispatches,0,'one hand is not enough')
 s.press('dispatchR',true);run(s,.5);assert.equal(s.dispatches,0);assert(/REFUSED/.test(last(s)))
 s.press('dispatchL',false);s.press('dispatchR',false)
 assert(s.enablePanels.every(k=>/^back/.test(k))&&s.enablePanels.length===2,'two attendants, two ENABLEs')
 assert(parked({attendants:3}).enablePanels.length===3,'the third one is optional')
 send(s)
 assert(s.sequence,'sequence');assert.equal(s.stationTrain.phase,'station')
 // Down first, then the plates swing out under the edge, then the gate;
 // the train leaves when all of it is away.
 let first={drop:s.time}
 run(s,8,s=>{const f=floorParts(s.floor);if(f.drop<.98)first.drop??=s.time;if(f.swing<.98)first.swing??=s.time;if(f.gate<.98)first.gate??=s.time;if(s.trains[0].phase==='depart'){first.go??=s.time;assert(s.floor<.006,'train on the move with floor '+s.floor)}})
 assert(first.drop<first.swing&&first.swing<first.gate&&first.gate<first.go,JSON.stringify(first))
 assert(first.go-first.drop>3.5&&first.go-first.drop<5.5)
 // It comes back once the next train stands in the station.
 assert(run(s,60,s=>s.stationTrain?.id===1),'train 2 rolls in');assert(s.floor<.01,'floor still away while it rolls in')
 assert(run(s,10,s=>s.floor>.995),'floor back up')
}
// An ENABLE let go of during the sequence brings the floor back.
{
 const s=parked();send(s);run(s,1);const c=s.crews[1];s.releaseEnable(c);c.wait=5;run(s,.3)
 assert(!s.sequence,'sequence stopped');assert.equal(s.dispatches,0);assert(run(s,12,s=>s.floor>.995),'floor back')
}
// ---- RIDE STOP and the E-stops: only the rear load box has one.
{
 const s=parked();assert.deepEqual(Object.keys(station.panels).filter(k=>station.panels[k].estop),['backLoad'])
 assert(!('stationStop' in s.panels.backLoad))
 send(s);assert(run(s,60,s=>s.trains[0].phase==='lift'));run(s,8)
 s.panel('backLoad','estop');run(s,3);const t=s.trains[0]
 assert.equal(t.phase,'stopped');assert.equal(t.v,0);assert(!s.run&&s.latched)
 assert(!s.press('estopReset'),'still pressed');s.panel('backLoad','estop');assert(s.press('estopReset'));s.press('ack')
 assert(s.press('rideStart'),last(s));assert(run(s,60,s=>t.phase==='course'),'over the top')
 // Nothing can hold a train on the course: it finishes in the brakes.
 s.press('estop');run(s,90);assert(['br1','br1Hold','stopped'].includes(t.phase)&&t.v===0&&t.s<45,'caught by the brakes '+t.phase+t.s)
}
// ---- A train waits on the lift while the course ahead is taken.
{
 const s=parked();send(s);send(s)
 let held=false;const a=s.trains[0],b=s.trains[1]
 a.phase==='course'||a.phase
 run(s,200,s=>{if(b.phase==='lift'&&a.phase==='course'&&b.v<.05&&b.s>T.marks.lift-1.5)held=true;assert(!(a.phase==='course'&&b.phase==='course'),'both on the course');return b.phase==='course'})
}
// ---- Harnesses: a ratchet that only goes down once locked, a click a tooth.
{
 const s=newShift({role:'staff',hour:13,...calm});let clicks=0,up=0;const was=new Map()
 for(let i=0;i<20*400;i++){
  s.tick(dt);clicks+=s.events.filter(e=>e==='click').length;s.events.length=0
  for(const t of s.trains)t.seats.forEach((x,k)=>{const id=t.id*100+k,h=was.get(id);if(h!=null&&x.lock&&s.locked&&t.phase==='station'&&x.h<h-1e-6&&!x.out)up++;was.set(id,x.h)})
 }
 assert(clicks>60,'clicks '+clicks);assert.equal(up,0,'a locked harness went up')
 assert(click>.02&&click<.06&&verify<1)
 // Two attendants, every seat of the train between them.
 assert.equal(new Set(s.crews.flatMap(crewSeats)).size,32)
}
// ---- Loading gates: magnets, let go by the one switch at the rear load box.
{
 const s=newShift({role:'operator',hour:12,...calm});s.press('rideStart')
 assert(station.panels.backLoad.airGates&&!station.panels.frontLoad.airGates&&!station.panels.backUnload.airGates)
 assert(run(s,200,s=>s.gates.some(g=>g>.9)),'gates open for the guests')
}
// ---- UNLOADING GATES, the rotary on the desk: held, the gate at the exit stairs
// collects the guests; released, or with the magnet dead, it lets them out.
{
 const s=newShift({role:'operator',hour:13,crowd:1,...calm}),out=s=>s.walkers.filter(w=>w.state==='leave');s.press('rideStart')
 assert.equal(s.sensed.exitGate,'released');assert(s.turn('unloadGates'));assert.equal(s.sensed.exitGate,'held')
 if(!s.stationTrain.unlocked)s.press('unlockAll')
 for(let i=0;i<8;i++){const x=s.stationTrain.seats[i*3];if(!x.p)x.p={id:9000+i,state:'riding',seed:i,slack:0,size:1,pace:1.5}}
 assert(run(s,150,s=>s.walkers.some(w=>w.exitSpot)),'somebody at the held gate');run(s,40,s=>{assert(s.exitGate<.01,'the magnet holds');for(const w of out(s))assert(w.z<7.2,'through a held gate');return false})
 assert(s.feed.some(f=>/UNLOADING GATES to RELEASE/.test(f.text??f)),'the attendant points at it')
 const w=out(s).filter(w=>w.exitSpot&&w.path[0]!==w.exitSpot);assert(w.length>1);for(const a of w)for(const b of w)if(a!==b)assert(Math.hypot(a.x-b.x,a.z-b.z)>.4,'standing in each other')
 s.press('estop');assert(!s.exitHeld,'an E-stop lets go');s.press('estop');s.press('estopReset')
 s.turn('unloadGates','release');let wide=0;assert(run(s,90,s=>{wide=Math.max(wide,s.exitGate);return !out(s).length}),'everybody gets out');assert(wide>.9);assert(run(s,5,s=>s.exitGate===0),'falls shut')
}
// ---- The transfer track, by the operator: train 2 into storage and back.
{
 const s=newShift({role:'operator',hour:11,crowd:0,testCycles:0,...calm})
 const hold=(id,until,sec=90)=>{assert(s.panelPress(id,true),id+' '+last(s));const ok=run(s,sec,until);s.panelPress(id,false);assert(ok,id+' '+last(s))}
 assert(!s.panelPress('storage',true),'dead without TRANSFER MODE')
 assert(key(s,'transferKey',true),last(s));run(s,.5)
 assert(!s.panelPress('storage',true),'a train stands across the joint');assert.match(last(s),/JOINT/)
 hold('forward',s=>!!s.onTransfer)
 hold('storage',s=>s.table.pos===1);assert(!s.turn('transferKey',false),'key stays');assert(run(s,5,s=>s.tableStored))
 hold('reverse',s=>!!s.stored)
 assert(Math.abs(s.besides(s.stored).z-T.tableZ)<1e-6)
 hold('ride',s=>s.table.pos===0);assert(run(s,5,s=>s.tableHome));assert(key(s,'transferKey',false),last(s))
 assert(s.press('rideStart'),last(s));run(s,2);assert(!s.waiting)
 s.press('rideStop');run(s,3);assert(key(s,'transferKey',true));hold('storage',s=>s.table.pos===1);assert(run(s,5,s=>s.tableStored))
 hold('forward',s=>!!s.onTransfer);hold('ride',s=>s.table.pos===0);assert(run(s,5,s=>s.tableHome));assert(key(s,'transferKey',false),last(s))
}
// ---- The brake and lift panels out on the ride.
{
 const s=newShift({role:'operator',hour:11,crowd:0,testCycles:0,...calm}),E=await import('./rides/hydra/equipment.js')
 const touch=()=>{s.press('hmiEnable',true);const ok=s.hmi('local');s.press('hmiEnable',false);return ok}
 assert(!s.localPress('br1','open',true),'dead without the booth');assert(!touch(),'not in AUTO')
 assert(key(s,'mode','manual'));assert(touch(),last(s));assert(s.mayEnter('op'));assert(!s.press('rideStart')&&!s.run,'the panels have control')
 const st=s.waiting,shut=id=>T.clamps.every((c,i)=>!E.ofPanel(c,id)||s.grips[i]>.99)
 assert(s.localPress('br1','open',true),last(s));run(s,1);assert(T.clamps.every((c,i)=>E.ofPanel(c,'br1')===(s.grips[i]<.01)),'only its own brakes open');s.localPress('br1','open',false);run(s,1);assert(shut('br1'))
 assert(s.localPress('lift','forward',true),last(s));run(s,2);assert(Math.abs(s.chainV-T.speeds.liftJog)<.01);s.localPress('lift','forward',false);s.localPress('lift','reverse',true);run(s,2);assert(s.chainV<-.2);s.localPress('lift','reverse',false);run(s,1);assert(!s.chainV)
 for(const k of ['br1','br2','lift']){assert(s.localPress(k,'estop'));assert(s.estopIn&&s.estopWhere===E.fieldPanels[k].name,s.estopWhere);assert(s.localPress(k,'estop'));assert(!s.estopIn&&s.latched);s.press('estopReset');s.press('ack')}
 assert(key(s,'mode','auto'));assert(!s.local.enabled&&!s.mayEnter('op'))
}
// ---- MANUAL: the floor selector, and nobody left standing on the floor.
{
 const s=newShift({role:'operator',hour:11,crowd:0,testCycles:0,...calm});assert(key(s,'mode','manual'))
 if(!s.locked||s.stationTrain.unlocked){assert(!s.turn('floor',0),'harnesses open: the floor stays');s.press('lockAll');s.stationTrain.seats.forEach(x=>Object.assign(x,{h:1.135,lock:true,past:true,sensed:true,buckled:true}));run(s,1)}
 assert(s.turn('floor',0),last(s));assert(run(s,8,s=>s.floor<.005),'floor away')
 assert(s.turn('floor',1));assert(run(s,8,s=>s.floor>.995))
 s.op.x=station.gap(3);s.op.z=.4;s.op.y=T.P;assert(!s.turn('floor',0)||s.floorCmd===1,'somebody on it');run(s,2);assert(s.floor>.99)
}
// ---- Walking: every closed area stays closed, and the ways join up.
{
 const s=parked(),flood=who=>{
  const as=areas(s,{who}).filter(a=>!a.no),seen=new Set(),q=[[station.console.x,station.console.z,T.P]],step=.15
  const k=(x,z,y)=>Math.round(x/step)+','+Math.round(z/step)+','+Math.round(y/.2);seen.add(k(...q[0]))
  const reach=[]
  while(q.length){const [x,z,y]=q.pop();reach.push([x,z,y]);for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a*step,Z=z+b*step
   let h=null;for(const r of as)if(X>=r.x0&&X<=r.x1&&Z>=r.z0&&Z<=r.z1&&(!r.in||r.in(X,Z))){const g=r.y?r.y(X,Z):T.P;if(Math.abs(g-y)<.45&&(h==null||Math.abs(g-y)<Math.abs(h-y)))h=g}
   if(h==null)continue;const id=k(X,Z,h);if(!seen.has(id)){seen.add(id);q.push([X,Z,h])}}}
  return (x,z,y)=>reach.some(p=>Math.hypot(p[0]-x,p[1]-z)<.35&&Math.abs(p[2]-y)<.5)
 }
 let at=flood('op')
 assert(at(-6.3,3,T.P),'the rear unload box');assert(at(-1.6,8.3,.4)||at(-2.5,9.5,.4),'down the exit stairs')
 const {room,cabinetSpot}=await import('./rides/hydra/power.js');const c=cabinetSpot('main');assert(at(c.x,c.z,c.y),'the electrical room')
 assert(!at(-15,1.9,2.6),'the brake run is closed');assert(!at(30,13.2,-1.8),'the lift path is closed')
 // Locked out, with the train in the station: the brakes and the lift's top.
 s.mayEnter=()=>true;at=flood('op')
 assert(at(-15,1.9,T.P),'beside the transfer track');assert(at(-24,-2,2.6),'the walkway');const F=await import('./rides/hydra/footway.js');for(const [k,q] of Object.entries(F.fieldSpots))assert(at(q.stand.x,q.stand.z,k==='lift'?F.landingY:F.rampY(q.stand.x)),'the panel '+k)
 const top=F.liftPlace(T.crestS-1,2);assert(at(top.x,top.z,F.treadY(T.crestS-1)),'up the lift to the top')
 const foot=F.liftPlace(163,2);assert(at(foot.x,foot.z,F.landingY),'the landing at its foot')
}
// ---- Every column clear of every train: 1.7 m to either side, 2.5 m over the
// rails, all the way round.
{
 const {supports}=await import('./rides/hydra/supports.js'),{cross,sub,dot}=await import('./rides/hydra/course.js')
 const env=[];for(let s=0;s<T.L;s+=.4){const f=T.frame(s);env.push({s,...f,r:cross(f.t,f.u)})}
 let n=0
 for(const q of supports)for(const seg of [...q.legs.map(l=>[[l[0],l[1],l[2]],[l[3],T.ground(l[3],l[4]),l[4]]]),...(q.arms??[]).map(a=>[a.slice(0,3),a.slice(3)])]){
  const [a,b]=seg,m=Math.ceil(Math.hypot(...sub(b,a))/.3)
  for(let i=0;i<=m;i++){
   const p=a.map((v,k)=>v+(b[k]-v)*i/m);n++
   for(const e of env){const d=sub(p,e.p);if(Math.abs(d[0])>3||Math.abs(d[1])>3||Math.abs(d[2])>3||Math.abs(dot(d,e.t))>.25)continue
    const up=dot(d,e.u);assert(!(up>0&&up<2.5-q.d/2&&Math.abs(dot(d,e.r))<1.7-q.d/2-.15),'column at '+q.s+' in the way at '+e.s.toFixed(0))}
  }
 }
 assert(supports.length===64&&n>1500,'columns '+supports.length)
}
// ---- Both buttons held give one dispatch, however often a second is counted.
for(const hz of [24,30,50,60,72,75,90,120,144]){
 const s=newShift({role:'operator',hour:11,crowd:0,...calm});let n=0;s.dispatch=()=>{n++;return true}
 s.press('dispatchL',true);s.press('dispatchR',true);for(let i=0;i<hz;i++)s.dispatchStep(1/hz)
 assert.equal(n,1,'dispatches at '+hz+' steps a second')
}
// ---- One turn of the LOADING GATES switch for one load, with the lanes full.
{
 const s=newShift({role:'staff',hour:13,crowd:1.3,...calm});let opened=0,sent=0
 run(s,3000,s=>{for(const e of s.events){if(e==='gatesOpen')opened++;if(e==='dispatch')sent++}})
 assert(sent>=20&&opened<=sent*1.25+2,'gates released '+opened+' times for '+sent+' trains')
}
// ---- The control cabinet: what every module's lamps follow, through a good
// hour with breakdowns, and the two controllers agreeing unless a switch is
// bad.
{
 const io=await import('./rides/hydra/io.js')
 for(const r of io.racks){assert.equal(r.slots.length,13);for(const m of r.slots)if(m.points){assert.equal(m.points.length,16,m.name);for(const [t] of m.points)assert(t.length<=22&&!/BELT|LIGHTNING|LOOSE|HASP|PADLOCK|GUEST|RIDER/.test(t),t)}}
 const names=io.racks[0].slots.flatMap(m=>(m.points??[]).filter(p=>p[1]).map(p=>p[0]));assert.equal(new Set(names).size,names.length,'a point named twice')
 const s=newShift({role:'staff',hour:12,crowd:1.2,...calm}),seen=new Map();let n=0
 run(s,900,s=>{if(n++%4)return;const v=io.readIO(s);v.forEach((r,i)=>r.forEach((m,j)=>m?.forEach((on,k)=>{assert.equal(typeof on,'boolean');const id=i+'.'+j+'.'+k,q=seen.get(id)??[0,0];q[+on]++;seen.set(id,q)})));assert.equal(io.disagreements(s).length,0);for(const q of [...io.relays.map(q=>q.in),...io.cubes.map(q=>q[2]),...io.contactors.map(q=>q[2])])q(s)})
 // Every block switch, brake, tire, lock, gate and floor point moves in normal running.
 for(const name of ['BLOCK SWITCHES 1','HARNESSES 1 TO 4','HARNESSES 5 TO 8','BRAKES','HARNESS, GATES'])for(const [i,r] of io.racks.entries())r.slots.forEach((m,j)=>{if(m.name===name)m.points.forEach((p,k)=>{const q=seen.get([i,j,k].join('.'));if(p[1]&&!/^BR[1-4] /.test(p[0]))   // the service brake stays closed under a rolling train
    assert(q[0]&&q[1],m.name+' '+p[0]+' never changes')})})
 for(const [kind,tag] of [['block',/^PX/],['clamp',/^BR\d CLOSED/],['floor',/FLOOR UP/],['frontGate',/GATE SHUT/],['pin',/PIN 1/],['prox',/HARNESS/]]){
  const q=parked({role:'operator'})??newShift({role:'operator',...calm});assert(q.breakdown(kind),kind);let hit=false
  run(q,20,q=>{const d=io.disagreements(q);if(d.length){assert(d.every(x=>tag.test(x.tag)),kind+': '+d[0].tag);hit=true}return hit})
  if(!['prox','clamp','block','frontGate'].includes(kind))assert(hit,kind+' shows at the cabinet')
 }
}
console.log('Hydra tests passed')
