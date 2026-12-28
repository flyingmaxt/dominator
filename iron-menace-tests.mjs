// Iron Menace: the modelled track against the published figures, the
// station-lift-brake run cycle with two trains, the desk's interlocks, stops,
// resets, faults, the manual and transfer modes and the attendant's post.
import assert from 'node:assert/strict'
let seed=29
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const T=await import('./rides/iron-menace/track.js')
const {newShift}=await import('./rides/iron-menace/shift.js')
const {supports}=await import('./rides/iron-menace/supports.js')
const {inBuilding,railwayAt}=await import('./rides/iron-menace/surroundings.js')
const {holdTime,windLimit,floorParts,floorTime,slideGone}=await import('./rides/iron-menace/sim.js')
const {crewSeats,panelIds,station}=await import('./rides/iron-menace/platform.js')
const {codes}=await import('./engine/conduct.js')
const near=(a,b,e=1e-6)=>Math.abs(a-b)<e
const dt=.05
// Run until each(s) is true; true if it happened within sec.
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);s.events.length=0;if(each&&each(s))return true}return false}
const count=(s,sec,name,until)=>{let n=0;for(let t=0;t<sec;t+=dt){s.tick(dt);n+=s.events.filter(e=>e===name).length;s.events.length=0;if(until?.(s))break}return n}
const last=s=>s.history[0]?.message
// A turn of a switch whose key may have to go in first.
// Every step of locking out (or clearing it) at one of the two switches.
const locking=(s,at,who,on)=>{for(let k;(k=s.lockNext(at,who,on));)assert.equal(s.lockDo(at,k,who),null,k)}
const key=(s,id,value)=>{s.putKey(id);return s.turn(id,value)}
const quiet=o=>newShift({hour:12,crowd:0,seed:5,...o})

// ---- Track.
{
 assert(T.check(),'station at x 0')
 let top=0;for(let s=0;s<=T.L;s+=.05)top=Math.max(top,T.at(s).y)
 assert(near(top,161.67*T.FT-.3,.05),'crest just under the published 161.67 ft maximum: '+top.toFixed(2))
 assert(near(T.at(T.courseS-1e-6).a,-95*Math.PI/180,1e-6),'the drop stands at 95° where the course takes over')
 assert(near(T.L,2169*T.FT,1e-6)&&near(T.L-T.courseS,T.courseLength,1e-9),'the whole circuit is 2,169 ft')
 // Continuous position and pitch up to there.
 for(let s=.01;s<T.courseS;s+=.25){const a=T.at(s-.01),b=T.at(s+.01);assert(Math.hypot(b.x-a.x,b.y-a.y)<.0201&&Math.abs(b.a-a.a)<.01,'continuous at '+s)}
 // The station is level; the hold brake is level and right at the crest.
 for(const z of ['table','station'])assert(Math.abs(T.at(T.zones[z][0]+1).a)<1e-9,z+' level')
 assert(near(T.at(T.marks.hold-6).a,0,1e-9)&&T.at(T.marks.hold-6).y>48.5,'hold brake level at the top')
 // Measured on the real ride: 64.0 m of straight track behind the station's
 // rear wall, a lift whose straight piece is about 47 m in plan and starts
 // close in front of the station. The platform is 27 risers of 7 in up.
 assert(near(T.P,4.8,.005)&&near(T.RAIL,T.P-.465,1e-9),'platform height '+T.P)
 assert(near(station.rear-T.startX,64.75,1),'brake run length')
 // The back row nearly reaches the end of the platform (the player; measured
 // in their walk round the open station): about .6 m behind the rear car.
 assert(near(T.rowOffset(2)+T.carBox.back-station.rear,.63,.1),'platform behind the rear car')
 // Every car stands with its rear end over its own contact plate, and the air
 // gates are beside the rows they belong to.
 for(let r=0;r<T.CARS;r++)assert(near(station.contact(r)-T.rowOffset(r),-.13,1e-9)&&near(station.gate(r)-T.rowOffset(r),.35,1e-9),'plate and gate of row '+(r+1))
 const lift=T.segments.find(g=>g.name==='lift'&&g.a0>.1)
 assert(near(lift.a0*180/Math.PI,43.2,.1),'lift angle '+lift.a0*180/Math.PI)
 const foot=lift.x0-(lift.y0-T.RAIL)/Math.tan(lift.a0),head=lift.x0+(T.crestY-lift.y0)/Math.tan(lift.a0)
 assert(foot>station.front+4&&foot<station.front+8&&head-foot>44&&head-foot<50,'lift in plan '+(head-foot).toFixed(1)+' m from x '+foot.toFixed(1))
 // The next train waits right behind the station, wholly on the transfer
 // section, clear of the train being loaded.
 assert(T.carS(T.marks.br2).every(c=>c-1.1>T.zones.table[0]&&c+1.1<T.zones.table[1]),'waiting train on the transfer section')
 assert(T.marks.station-T.marks.br2<12,'waiting right behind the station')
 // Every set of tyres, brake and switch has its own place on the track.
 for(const l of [T.magnets.map(m=>({id:m.id,s:m.s0})),T.clamps,T.tyreSets])for(let i=1;i<l.length;i++)assert(l[i].s>l[i-1].s+1,l[i].id+' after '+l[i-1].id)
 assert(T.sensors.every(e=>e.s>0&&e.s<T.chainEnd+.3)&&new Set(T.sensors.map(e=>e.id)).size===T.sensors.length)
 // The front car hangs over the edge at the hold.
 const front=T.at(T.carS(T.marks.hold)[0]).a*180/Math.PI
 assert(front< -40&&front> -50,'front car pitched over the drop: '+front.toFixed(1))
 // Blocks tile the modelled track with no gaps.
 for(let i=1;i<T.blocks.length;i++)assert(near(T.blocks[i].from,T.blocks[i-1].to,1e-9),'blocks adjoin')
 assert(T.blocks[0].from===0&&T.blocks.at(-1).to===T.L)
}

// ---- The course: one closed, smooth curve that the train can ride, and
// supports that stand clear of it.
{
 const V=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k),len=a=>Math.hypot(...a),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
 // Closed, and joined without a kink at both ends.
 for(const s of [T.courseS,T.L]){const a=T.frame(s-.02),b=T.frame(s+.02);assert(len(V(b.p,a.p,-1))<.0401&&len(V(b.t,a.t,-1))<.006&&len(V(b.u,a.u,-1))<.006,'joined at '+s)}
 // Past the end of the maintenance bay's roof (x -4.3, z to 18.96, eaves 3 m
 // over the platform) a train and its riders' arms keep well clear.
 for(let s=405;s<435;s+=.25){
  const f=T.frame(s),r=cross(f.t,f.u)
  for(const [a,b] of [[-2.3,0],[2.3,0],[-2.9,1],[2.9,1],[-2.9,3.2],[2.9,3.2],[-.7,-1.2],[.7,-1.2]]){
   const q=V(V(f.p,r,a),f.u,b),z=Math.min(18.96,q[2]),d=Math.hypot(Math.max(0,-4.3-q[0]),Math.max(0,q[1]-(T.P+3+1.05*(1-Math.min(1,Math.abs(z-12.6)/5.7)))),q[2]-z)
   assert(d>1.5,'the bay roof is '+d.toFixed(2)+' m from the train at '+s)
  }
 }
 // Unit frames; the rails' length is true; curvature and twist change gently.
 const d=.5;let last=null,run=0,curve=0,twist=0,jerk=0,was=null
 for(let s=0;s<T.L+d;s+=d){
  const f=T.frame(s);assert(near(len(f.t),1,1e-6)&&near(len(f.u),1,1e-6)&&Math.abs(dot(f.t,f.u))<1e-6)
  if(last&&s>T.courseS+1){
   run+=len(V(f.p,last.p,-1));const k=V(f.t,last.t,-1).map(x=>x/d);curve=Math.max(curve,len(k))
   const w=Math.abs(dot(V(f.u,last.u,-1),cross(f.t,f.u)))/d;twist=Math.max(twist,w)
   if(was)jerk=Math.max(jerk,len(V(k,was,-1)));was=k
  }
  last=f
 }
 assert(near(run,T.courseLength,1.6),'length along the rails '+run.toFixed(2))
 assert(curve<1/6.3&&twist<.16&&jerk<.012,'smooth: '+[curve,twist,jerk].map(x=>x.toFixed(4)))
 // Ride it: published 64 mph, forces a rider would know, home to the brakes.
 let s=T.marks.hold,v=0,t=0,top=0,at0=0,lo=9,hi=-9,side=0;const dt=.005,g=T.g
 while(s<T.L){
  v=s<T.chainOut?Math.min(T.speeds.release,v+4.5*dt):v+(-g*T.slope(s)-T.drag.roll-T.drag.air*v*v)*dt;s+=v*dt;t+=dt;top=Math.max(top,v)
  if(s>T.courseS+1&&s<T.L-3){
   at0||=t;const f=T.frame(s),a=T.frame(s-1),b=T.frame(s+1),h=1.3,k=[0,1,2].map(i=>((b.p[i]+b.u[i]*h)-2*(f.p[i]+f.u[i]*h)+(a.p[i]+a.u[i]*h))*v*v/g+(i===1?1:0))
   const n=dot(k,f.u),l=dot(k,cross(f.t,f.u));lo=Math.min(lo,n);hi=Math.max(hi,n);side=Math.max(side,Math.abs(l))
  }
 }
 assert(top>62/2.237&&top<65.5/2.237,'top speed '+(top*2.237).toFixed(1)+' mph')
 assert(lo>-.8&&hi<4.4&&side<.5,'forces '+[lo,hi,side].map(x=>x.toFixed(2)))
 assert(t-at0>23&&t-at0<28,'26 s in the video: '+(t-at0).toFixed(1));assert(v>13&&v<18,'speed at the brakes '+v.toFixed(1))
 // Four inversions, and the first valley under the 152 ft drop.
 let over=0,up=1,low=99;for(let s=T.courseS;s<T.L;s+=.5){const f=T.frame(s),k=f.u[1]<-.4?-1:f.u[1]>.4?1:up;if(k<up)over++;up=k;low=Math.min(low,f.p[1])}
 assert(over===4,'inversions '+over);assert(near(T.at(T.marks.hold).y-T.frame(T.courseS+54.1).p[1],152*T.FT,1.2),'drop height')
 // Room for the train and the arms of its riders everywhere: no other piece
 // of track, no support and no building inside it.
 const frames=[];for(let s=0;s<T.L;s+=.5){const f=T.frame(s);frames.push({s,...f,b:cross(f.t,f.u)})}
 const inside=(p,f,w,up)=>{const q=V(p,f.p,-1);return Math.abs(dot(q,f.t))<.4&&Math.abs(dot(q,f.b))<w&&dot(q,f.u)>-.4&&dot(q,f.u)<up}
 for(const a of frames)if(a.s>T.courseS)for(const b of frames){
  const gap=Math.min(Math.abs(a.s-b.s),T.L-Math.abs(a.s-b.s));if(gap<14||len(V(a.p,b.p,-1))>6)continue
  for(const n of [-1.02,-.5,0])for(const z of [-.65,0,.65])assert(!inside(V(V(b.p,b.u,n),b.b,z),a,2.55,2.9),`track at ${b.s} inside the train's room at ${a.s}`)
 }
 assert(supports.length>38)
 for(const q of supports){
  const tubes=[...q.legs.map(l=>[l.slice(0,3),[l[3],.2,l[4]]]),...(q.arms||[]).map(r=>[r.slice(0,3),r.slice(3)]),...(q.ties||[]).map(r=>[r.slice(0,3),r.slice(3)])]
  for(const l of q.legs)assert(len(V(l.slice(0,3),V(T.frame(q.s).p,T.frame(q.s).u,-1.02),-1))<4.2,'the leg reaches the spine at '+q.s)
  for(const l of q.legs)assert(!inBuilding(l[3],l[4],.6)&&railwayAt(l[3],l[4])>1.7,'foot in the clear at '+q.s)
  for(const [a,b] of tubes){const n=Math.ceil(len(V(b,a,-1))/.5);for(let i=0;i<=n;i++){const p=a.map((x,k)=>x+(b[k]-x)*i/n);for(const f of frames)if(Math.abs(f.p[0]-p[0])<4&&Math.abs(f.p[2]-p[2])<4)assert(!inside(p,f,2.7,3),`support ${q.s} inside the train's room at ${f.s}`)}}
 }
}

// ---- A full shift with the simulated crew: two trains, never two in a block.
{
 const s=newShift({role:'staff',hour:12,crowd:1.3,seed:7})
 const gaps=[];let lastAt=null,minGap=1e9,seen=new Set()
 for(let t=0;t<1800;t+=dt){
  s.tick(dt)
  for(const e of s.events){if(e==='dispatch'){if(lastAt!=null)gaps.push(s.time-lastAt);lastAt=s.time}seen.add(e)}
  s.events.length=0
  // Block separation on the modelled track.
  const on=s.trains.filter(x=>!['course','storage'].includes(x.phase))
  if(on.length===2){
   const [a,b]=on
   for(const blk of T.blocks.slice(0,-1)){
    const inA=T.carS(a.s).some(c=>c>=blk.from&&c<blk.to),inB=T.carS(b.s).some(c=>c>=blk.from&&c<blk.to)
    assert(!(inA&&inB),'two trains in '+blk.id+' at '+s.time.toFixed(1))
   }
   minGap=Math.min(minGap,Math.abs(a.s-b.s))
  }
  // Nothing moves in the station with the floor out or restraints open.
  for(const x of s.trains)if(x.v>.01&&T.carS(x.s).some(c=>c>T.zones.table[1]&&c<T.zones.station[1])){
   assert(s.floor<.005,'train moving with the floor out')
   if(x.phase==='depart')assert(x.seats.every(q=>q.sensed),'dispatch with an unlocked restraint')
  }
 }
 assert(minGap>T.trainLength,'trains never overlap')
 assert(s.cycles>=15,'cycles in 30 min: '+s.cycles)
 assert.equal(s.riders,s.cycles*21,'full trains with a long line')
 const mean=gaps.slice(2).reduce((a,b)=>a+b,0)/(gaps.length-2)
 assert(mean>62&&mean<105,'dispatch interval '+mean.toFixed(1))
 assert.equal(s.conduct.length,0,'the simulated crew earns no conduct')
 for(const e of ['dispatch','chainStart','hold','chainRelease','drop','course','return','brakeClose','advance','arrive','floor','lock','unlock','gate','check','enable','thumb'])assert(seen.has(e),'event '+e)
 assert(s.stats.served>0&&s.stats.busyIntervals.length>3)
 // Riders went to the cubbies with loose articles and got them back.
 assert(s.history.some(h=>h.message==='DISPATCH'))
}

// ---- The player's cycle at the desk: the order the interlocks demand.
function operatorShift(o={}){
 const s=newShift({role:'operator',hour:12,crowd:1.3,seed:11,...o})
 return s
}
const two=s=>{s.press('dispatchL',true);s.press('dispatchR',true);run(s,.4);s.press('dispatchL',false);s.press('dispatchR',false)}
function loadAndDispatch(s){
 const st=s.stationTrain
 assert(st,'a train in the station')
 assert.equal(s.press('platformRetract'),false)
 // Floor out, then unlock.
 if(s.floor<.9){
  assert.equal(s.press('unlockAll'),false,'unlock refused with the floor retracted')
  assert.match(last(s),/PLATFORM NOT EXTENDED/)
 }
 assert.equal(s.press('platformExtend'),false,'the desk does not move the floor in AUTO');assert.match(last(s),/PLATFORM IN AUTO/)
 assert(run(s,10,s=>s.floor>.995),'the floor comes up by itself')
 if(s.locked)assert(s.press('unlockAll'))
 // The crew unloads and loads; lock once everyone is seated.
 assert(run(s,90,s=>!s.boardingNow()&&!s.gateCmd.some(Boolean)&&st.seats.every(x=>!x.p||x.p.state==='seated'&&x.p.sitT>3)&&!s.lanes.some((l,r)=>l.length&&!st.opened?.[r]&&s.seatsFree(st,r))&&st.seats.some(x=>x.p)),'boarded')
 assert(s.press('lockAll'))
 // The ENABLEs flash only once every restraint is proven, and are held.
 assert(run(s,60,s=>{if(!st.seats.every(x=>x.sensed))assert(!s.enablePermit&&!panelIds.some(k=>s.enableWanted(k)||s.enables[k]),'no ENABLE before every restraint is verified');return s.allEnabled}),'all four ENABLEs held')
 assert(s.crews.every(c=>c.signal==='clear'),'four thumbs up')
 assert(s.crews.length===4&&s.crews.every(c=>c.holding===c.panel)&&panelIds.every(k=>s.panels[k].enable),'an attendant on each ENABLE')
 // Any one let go is enough to take the dispatch away.
 for(const k of panelIds){s.panels[k].made=false;assert(!s.dispatchReady&&s.inhibits.includes(station.panels[k].name+' NOT ENABLED'),k);s.panels[k].made=true}
 assert(st.seats.every(x=>x.sensed),'every restraint proven locked')
 assert(s.dispatchReady&&s.floor===1,'ready with the floor still up: '+s.inhibits.join())
 // One hand is not enough.
 s.press('dispatchL',true);run(s,1);s.press('dispatchL',false)
 assert(st.phase==='station'&&!s.sequence,'one button does not dispatch')
 two(s)
 assert(s.sequence&&st.phase==='station'&&s.floorCmd===0,'the sequence takes the floor away first')
 assert(run(s,10,s=>{if(st.phase!=='station')assert(s.floor<.005&&s.frontGate==='open','the train waits for the floor and the gate');return st.phase!=='station'}))
 // Buttons and thumbs stay until the train is out of the station block.
 assert(run(s,30,s=>{if(s.occupied('station'))assert(s.crews.every(c=>c.holding===c.panel&&c.signal==='clear')&&s.allEnabled,'held with a thumb up while the train clears');return !s.occupied('station')}),'station cleared')
 run(s,.2);assert(s.crews.every(c=>!c.holding&&!c.signal)&&!panelIds.some(k=>s.panels[k].enable),'the crew let go once the station is clear')
 assert(['depart','lift'].includes(st.phase),'dispatched: '+st.phase)
 return st
}
// The lift's variable speed drive (the player): a creep while it is empty, up
// to speed for a train that is on its way or on it, and back down behind it.
{
 const s=operatorShift();s.press('rideStart');run(s,8);assert(near(s.chainV,T.speeds.idle,1e-6),'empty lift: the chain creeps')
 const t=loadAndDispatch(s);let caught=0,top=0
 run(s,30,()=>{if(t.phase==='lift'){caught=s.chainV;return true}});assert(caught>=t.v-.01&&caught>1.7,'at the train\'s speed when it catches: '+caught)
 run(s,90,()=>{if(t.phase==='lift')top=Math.max(top,s.chainV);return t.phase==='hold'});assert(near(top,T.speeds.chain,1e-6)&&t.phase==='hold','full speed under a train')
 // No brake at the crest: the same chain slows and stops with the train on
 // it, runs fast to let it go, and idles again once the train is off its end.
 assert(t.v===0&&s.sensed.hold==='held');run(s,holdTime-.5,()=>assert(t.v===0&&s.chainV===0&&near(t.s,T.marks.hold,1e-6),'held by a chain that stands still'))
 assert(run(s,3,()=>s.releasing===t));assert.equal(s.sensed.hold,'release')
 top=0;run(s,5,()=>{if(s.releasing){top=Math.max(top,s.chainV);assert(near(s.chainV,t.v,1e-9),'they move as one')}return !s.releasing})
 assert(top>3&&t.s>=T.chainOut&&T.carS(t.s)[0]>=T.chainEnd,'fast, to the end of the chain: '+top.toFixed(2))
 run(s,6);assert(near(s.chainV,T.speeds.idle,1e-6)&&s.sensed.hold==='clear','and back to the creep')
 // An E-stop while it is being let go: the chain takes hold of it again.
 const e=operatorShift();e.press('rideStart');const f=e.stationTrain;f.phase='lift';f.s=T.marks.hold-9;e.floor=e.floorCmd=0
 assert(run(e,60,()=>e.releasing===f&&f.v>1));e.press('estop');run(e,1);assert(f.phase==='stopped'&&f.v===0&&f.s<T.chainOut+.3,'stopped on the chain')
 e.press('estop');run(e,.3);e.press('estopReset');run(e,.3);e.press('ack');assert(e.press('rideStart'));assert.equal(f.phase,'hold');assert(run(e,9,()=>f.phase==='course'),'and let go again')
 // Stopped with a train on it, it starts again at full speed.
 console.log('iron menace lift drive ok')
}
{
 const s=operatorShift()
 assert.equal(s.press('dispatchL',true)&&s.press('dispatchR',true),true);run(s,.5);s.press('dispatchL',false);s.press('dispatchR',false)
 assert.match(last(s),/DISPATCH REFUSED · RIDE NOT STARTED/,'nothing moves before RIDE START')
 assert(s.press('rideStart'));assert(s.liftRun,'auto starts the chain with the ride')
 const first=loadAndDispatch(s)
 // The waiting train comes in once the departing train clears the station.
 const second=s.trains.find(t=>t!==first)
 assert(run(s,60,()=>second.phase==='station'),'second train into the station')
 assert(first.s>T.zones.station[1],'first train out of the station block first')
 // The first reaches the hold, waits its three seconds, then drops.
 assert(run(s,60,()=>first.phase==='hold'))
 const held=s.time
 assert(run(s,10,()=>first.phase==='drop'))
 assert(near(s.time-held,holdTime,.11),'held '+(s.time-held).toFixed(2)+' s')
 assert(run(s,60,()=>first.phase==='br2Hold'),'back on the final brake')
 assert.equal(s.cycles,0,'a cycle counts at the unload')
 loadAndDispatch(s)
 assert(run(s,60,()=>first.phase==='station'));assert.equal(s.cycles,1)
 assert.equal(s.conduct.length,0)
}

// ---- Interlocks and refusals.
{
 const s=operatorShift();s.press('rideStart')
 // Wind over the limit inhibits dispatch (the PLC reads the anemometer).
 loadAndDispatchUntilReady(s)
 s.updateDay=()=>{};s.sharedWind=windLimit+5
 assert(s.inhibits.includes('HIGH WIND'))
 s.press('dispatchL',true);s.press('dispatchR',true);run(s,.4);s.press('dispatchL',false);s.press('dispatchR',false)
 assert.equal(s.stationTrain?.phase,'station');assert.match(last(s),/HIGH WIND/)
 s.sharedWind=10
 // An alarm must be acknowledged before dispatch.
 s.alarm('TEST ALARM')
 assert(s.inhibits.includes('ALARM NOT ACKNOWLEDGED'))
 assert(s.press('ack'));assert(!s.inhibits.includes('ALARM NOT ACKNOWLEDGED'))
 // Maintenance bypass blocks auto dispatch.
 // The two loose keys: without one its switch does not turn, and the bypass
 // holds its key while it is on.
 assert.deepEqual(s.desk.keys,{mode:false,bypass:false,panelPower:true},'both loose keys out at first, PANEL POWER in')
 assert(!s.turn('bypass',true)&&!s.desk.bypass&&/no key/.test(s.notice.text),'nothing turns without its key')
 assert(!s.turn('mode','manual')&&s.desk.mode==='auto')
 key(s,'bypass',true);assert(s.inhibits.includes('MAINT BYPASS ON'));assert(!s.takeKey('bypass')&&s.desk.keys.bypass,'trapped while it is on')
 key(s,'bypass',false);assert(s.takeKey('bypass')&&!s.desk.keys.bypass&&!s.takeKey('bypass'))
 assert(s.dispatchReady,'ready: '+s.inhibits.join())
 s.press('dispatchL',true);s.press('dispatchR',true);run(s,.4);s.press('dispatchL',false);s.press('dispatchR',false)
 run(s,10,s=>!s.sequence)
 const gone=s.trains.find(t=>t.phase==='depart'||t.phase==='lift');assert(gone,s.history.slice(0,4).map(h=>h.message).join(' / ')+' '+s.trains.map(t=>t.phase))
 // The next train is in the station while the first is on the lift: the
 // lift is occupied, so no dispatch until it clears the hold.
 assert(run(s,60,s=>!!s.stationTrain))
 assert(s.inhibits.includes('LIFT OCCUPIED'))
 // No train in the station: lock and extend are refused.
 const q=quiet({role:'operator'});q.floor=q.floorCmd=0;q.press('rideStart')
 q.trains[0].phase='br2Hold';q.trains[0].s=T.marks.br2;q.trains[1].phase='br1Hold';q.trains[1].s=T.marks.br1
 key(q,'mode','manual');assert.equal(q.press('platformExtend'),false);assert.match(last(q),/NO TRAIN IN STATION/);key(q,'mode','auto')
 assert.equal(q.press('lockAll'),false)
 assert(q.inhibits.includes('NO TRAIN IN STATION'))
}
function loadAndDispatchUntilReady(s){
 const st=s.stationTrain
 run(s,10,s=>s.floor>.995);s.press('unlockAll')
 run(s,90,s=>!s.boardingNow()&&!s.gateCmd.some(Boolean)&&st.seats.every(x=>!x.p||x.p.state==='seated'&&x.p.sitT>3)&&st.seats.some(x=>x.p)&&!s.lanes.some((l,r)=>l.length&&!st.opened?.[r]&&s.seatsFree(st,r)))
 s.press('lockAll');run(s,60,s=>s.allEnabled)
}

// ---- Conduct: dispatching without both thumbs up.
{
 const s=operatorShift();s.press('rideStart')
 const st=s.stationTrain
 run(s,10,s=>s.floor>.995);s.press('unlockAll')
 run(s,90,s=>!s.boardingNow()&&!s.gateCmd.some(Boolean)&&st.seats.some(x=>x.p)&&st.seats.every(x=>!x.p||x.p.state==='seated'&&x.p.sitT>3)&&!s.lanes.some((l,r)=>l.length&&!st.opened?.[r]&&s.seatsFree(st,r)))
 s.press('lockAll')
 // Both ENABLEs held, but the load side never put a thumb up.
 run(s,60,s=>s.allEnabled)
 s.crews[0].signal=null
 two(s);run(s,10,()=>st.phase!=='station')
 assert(['depart','lift'].includes(st.phase))
 assert(s.conduct.some(c=>c.code==='noAllClear'),'no all clear noted')
}

// ---- RIDE STOP: moves under way finish at their stopping points.
{
 const s=newShift({role:'staff',hour:12,crowd:1.3,seed:3})
 assert(run(s,400,s=>s.trains.some(t=>t.phase==='lift'&&t.s>T.zones.chain[0]+15)))
 s.role='operator';s.handover('operator')
 const lift=s.trains.find(t=>t.phase==='lift')
 assert(s.press('rideStop'))
 assert(s.stopping)
 assert(run(s,60,()=>lift.phase==='hold'),'the lift carries on to the hold')
 run(s,8)
 assert.equal(lift.phase,'hold','no drop during a ride stop')
 assert(run(s,60,s=>!s.run),'the ride stops once everything is at a stopping point')
 assert.match(s.history.find(h=>/RIDE STOPPED/.test(h.message)).message,/RIDE STOP PRESSED/)
 assert(!s.liftRun)
 // Nothing dispatches while stopped.
 assert(s.inhibits.includes('RIDE NOT STARTED'))
 // RIDE START resumes: the hold releases.
 assert(s.press('rideStart'))
 assert(run(s,10,()=>lift.phase==='drop'),'drop after the restart')
}

// ---- E-STOP: everything stops where it is and latches.
{
 const s=newShift({role:'staff',hour:12,crowd:1.3,seed:3})
 assert(run(s,400,s=>s.trains.some(t=>t.phase==='lift'&&t.s>T.zones.chain[0]+15)))
 s.handover('operator')
 const lift=s.trains.find(t=>t.phase==='lift'),at=lift.s
 assert(s.press('estop'))
 assert(s.desk.estop&&s.latched&&!s.run&&!s.chainOn)
 assert.equal(lift.phase,'stopped')
 run(s,5)
 assert(lift.v===0&&lift.s-at<1,'stopped on the lift within a metre')
 assert.equal(s.press('rideStart'),false,'RIDE START refused while pressed')
 assert.equal(s.press('estopReset'),false,'reset refused while pressed');assert.match(last(s),/E-STOP STILL PRESSED/)
 assert(s.press('estop'),'pull out');assert(!s.desk.estop&&s.latched)
 assert.equal(s.press('rideStart'),false,'RIDE START refused until reset')
 assert(s.press('estopReset'));assert(!s.latched)
 assert(s.press('rideStart'))
 assert.equal(lift.phase,'lift','resumes the climb')
 assert(run(s,60,()=>lift.phase==='hold'))
 // An E-stop while a train advances into the station stops it short.
 const t=s.trains.find(x=>x!==lift)
 run(s,200,()=>t.phase==='advance'&&t.s>T.zones.approach[0])
 if(t.phase==='advance'){
  s.press('estop');run(s,3)
  assert(t.phase==='stopped'&&t.v===0)
  s.press('estop');s.press('estopReset');s.press('rideStart')
  assert(run(s,40,()=>t.phase==='station'),'arrives after the reset')
 }
}

// ---- Faults: a lift motor overload stops the ride until maintenance clears it.
{
 const s=newShift({role:'staff',hour:12,crowd:1.3,seed:3})
 assert(run(s,400,s=>s.trains.some(t=>t.phase==='lift'&&t.s>T.zones.chain[0]+5)))
 s.handover('operator')
 s.addFault({id:'lift',text:'LIFT MOTOR OVERLOAD',stop:'estop',needsTech:true})
 assert(!s.run&&s.trains.some(t=>t.phase==='stopped'))
 assert(s.alarms.length)
 assert.equal(s.press('rideStart'),false)
 s.press('ack')
 assert(s.fault('lift'),'acknowledge does not clear a fault that needs maintenance')
 run(s,.2)
 assert(s.radio.some(m=>/Maintenance to Iron Menace/.test(m.text)))
 assert(run(s,300,s=>!s.fault('lift')?.needsTech),'maintenance clears it')
 s.press('estopReset')
 run(s,.2);assert(!s.fault('lift'),'a fault acknowledged while it stood is gone once it is repaired');s.press('ack')
 assert(s.press('rideStart'))
 assert(run(s,60,s=>s.trains.some(t=>t.phase==='hold')))
}

// ---- A seat prox fault: one restraint never proves locked.
{
 const s=operatorShift();s.press('rideStart')
 const st=s.stationTrain
 run(s,10,s=>s.floor>.995);s.press('unlockAll')
 run(s,90,s=>!s.boardingNow()&&!s.gateCmd.some(Boolean)&&st.seats.some(x=>x.p)&&st.seats.every(x=>!x.p||x.p.state==='seated'&&x.p.sitT>3)&&!s.lanes.some((l,r)=>l.length&&!st.opened?.[r]&&s.seatsFree(st,r)))
 s.press('lockAll')
 s.addFault({id:'prox',text:'ROW 2 SEAT 4 LOCK PROX',stop:false,needsTech:true,seat:10})
 run(s,60)
 assert(s.crews.every(c=>c.checked.size&&c.signal!=='clear')&&!panelIds.some(k=>s.enableWanted(k)||s.enables[k]),'no ENABLE and no thumb with a restraint unproven')
 assert(!st.seats[10].sensed&&st.seats.filter(x=>x.sensed).length===20)
 assert(s.inhibits.includes('1 RESTRAINT NOT LOCKED'))
 assert.equal(s.press('platformRetract'),false)
}

// ---- Manual: RIDE START leaves the chain off; the hold waits for DROP START.
{
 const s=quiet({role:'operator'})
 assert(key(s,'mode','manual'))
 assert(s.press('rideStart'));assert(!s.liftRun,'manual: chain waits for LIFT START')
 const st=s.stationTrain
 // An empty test train, restraints closed by the crew's checks.
 s.press('platformExtend');run(s,10,s=>s.floor>.995);s.press('unlockAll');run(s,3);s.press('lockAll')
 assert(run(s,60,s=>s.allEnabled),'all four hold their ENABLE')
 run(s,5);assert.equal(s.floor,1,'in MANUAL the floor waits for the operator')
 assert(s.inhibits.includes('PLATFORM NOT RETRACTED'))
 assert(s.press('platformRetract'));run(s,10,s=>s.floor<.005)
 assert(s.inhibits.includes('LIFT STOPPED'))
 assert.equal(s.press('dropStart'),false)
 assert(s.press('liftStart'));assert(s.chainOn)
 s.press('dispatchL',true);s.press('dispatchR',true);run(s,.4);s.press('dispatchL',false);s.press('dispatchR',false)
 assert(['depart','lift'].includes(st.phase),'manual dispatch: '+st.phase+' '+s.history.slice(0,3).map(h=>h.message).join(' / '))
 // LIFT STOP halts the train on the lift; LIFT START carries on.
 run(s,15);assert.equal(st.phase,'lift')
 s.press('liftStop');run(s,3);assert(st.v<.01,'held on the chain')
 s.press('liftStart')
 assert(run(s,60,()=>st.phase==='hold'))
 run(s,holdTime+3);assert.equal(st.phase,'hold','manual: no automatic release')
 s.press('liftStop');assert.equal(s.press('dropStart'),false,'no drop without the chain');assert.match(last(s),/LIFT NOT STARTED/);s.press('liftStart')
 assert(s.press('dropStart'))
 assert(run(s,5,()=>st.phase==='drop'))
 // The waiting train advances only on ADVANCE & DISPATCH in manual.
 const w=s.trains.find(t=>t!==st)
 run(s,5);assert.equal(w.phase,'br2Hold')
 s.press('dispatchL',true);s.press('dispatchR',true);run(s,.4);s.press('dispatchL',false);s.press('dispatchR',false)
 assert.equal(w.phase,'advance')
 assert(run(s,60,()=>w.phase==='station'))
 // In auto DROP START is refused: the PLC releases the hold.
 const a=quiet({role:'operator'});a.press('rideStart')
 a.trains[0].phase='hold';a.trains[0].s=T.marks.hold;a.trains[0].heldAt=a.time
 assert.equal(a.press('dropStart'),false);assert.match(last(a),/AUTO RELEASES/)
}

// ---- Bypass in manual: an empty train goes with restraints open; riders are a conduct event.
{
 const s=quiet({role:'operator'})
 key(s,'mode','manual');s.press('rideStart');s.press('liftStart')
 const st=s.stationTrain
 s.press('platformExtend');run(s,10,s=>s.floor>.995);s.press('unlockAll');run(s,3)
 assert.equal(s.press('platformRetract'),false)
 key(s,'bypass',true)
 assert(s.press('platformRetract'),'bypass: retract with restraints open')
 run(s,10,s=>s.floor<.005)
 s.crews.forEach(c=>c.signal='clear')
 s.press('dispatchL',true);s.press('dispatchR',true);run(s,.4);s.press('dispatchL',false);s.press('dispatchR',false)
 assert(['depart','lift'].includes(st.phase))
 assert(!s.conduct.some(c=>c.code==='bypassRiders'),'empty train: no conduct')
 assert(codes.bypassRiders)
}

// ---- Transfer: the waiting train goes to the maintenance bay, worked from
// the panel beside the transfer section.
{
 const s=quiet({role:'operator'})
 s.press('rideStart')
 assert(key(s,'mode','manual'));assert(key(s,'mode','transfer'),'transfer with both trains home')
 assert(s.inhibits.includes('TRANSFER MODE'))
 const w=s.waiting,b=s.table
 assert.equal(w.phase,'br2Hold');assert(s.tableHome)
 // The panel is dead until the booth hands it over with HMI ENABLE held.
 assert.equal(s.panelPress('move',true),false);assert.match(last(s),/PANEL NOT ENABLED/);s.panelPress('move',false)
 assert.equal(s.hmi('panelEnable'),false);assert.match(last(s),/HOLD HMI ENABLE/)
 s.press('hmiEnable',true);assert(s.hmi('panelEnable'));s.press('hmiEnable',false)
 assert(s.transferLive)
 // TRACK MOVE does nothing with the selector on the end it is already at.
 s.panelPress('move',true);run(s,2);s.panelPress('move',false);assert(s.tableHome)
 s.panelTurn();assert.equal(s.transfer.select,'storage')
 // Pins first, then the section; hold to run.
 s.panelPress('move',true);run(s,1);assert(b.pos===0&&b.lock>0&&b.lock<1,'pins out before anything moves')
 run(s,6);assert(b.pos>0&&b.pos<1&&b.lock===0)
 s.panelPress('move',false);run(s,.2);const at=b.pos;run(s,3);assert.equal(b.pos,at,'let go: it stops')
 // Nothing else may move with the section part way.
 assert.equal(s.panelPress('forward',true),false);assert.match(last(s),/NOT LOCKED/);s.panelPress('forward',false);assert.equal(w.phase,'br2Hold')
 assert.equal(key(s,'mode','manual'),false);assert.match(last(s),/TRANSFER TRACK NOT HOME/)
 // The panel's own E-stop stops the section and latches.
 s.panelPress('move',true);run(s,.5);assert(b.pos>at)
 s.panelPress('estop',true);const p1=b.pos;run(s,1);assert.equal(b.pos,p1);assert(s.latched&&s.estopIn);assert.match(s.estopWhere,/TRANSFER PANEL/)
 s.panelPress('move',false);s.panelPress('estop',true);assert(!s.estopIn)
 s.press('estopReset');s.press('ack');assert(!s.latched)
 s.panelPress('move',true);assert(run(s,40,()=>b.pos===1));s.panelPress('move',false)
 assert(run(s,5,s=>s.tableStored),'pinned at the bay')
 // Forward into the bay, hold to run.
 assert(s.panelPress('forward',true));run(s,4);assert.equal(w.phase,'shunt')
 s.panelPress('forward',false);run(s,2);const st=w.st;run(s,1);assert.equal(w.st,st);assert(st>0&&st<1)
 assert.equal(s.panelPress('move',true),false);assert.match(last(s),/JOINT/);s.panelPress('move',false)
 s.panelPress('forward',true);assert(run(s,60,()=>w.phase==='storage'));s.panelPress('forward',false)
 // The empty section home again, then one-train operation in AUTO.
 s.panelTurn();s.panelPress('move',true);assert(run(s,40,()=>b.pos===0));s.panelPress('move',false);assert(run(s,5,s=>s.tableHome))
 assert.equal(s.sensed.trains,1,'one train on the circuit')
 // REVERSE brings the empty train out of the station onto the section.
 const e=s.stationTrain
 run(s,10,s=>s.floor<.005)
 if(!s.locked)assert(s.press('lockAll'))
 assert(run(s,60,s=>s.closedUp),'the attendants close the empty train')
 if(s.floor>.005){s.press('platformRetract');run(s,10,s=>s.floor<.005)}
 assert(s.panelPress('reverse',true),last(s));assert(run(s,60,()=>e.phase==='br2Hold'));s.panelPress('reverse',false)
 assert(near(e.s,T.marks.br2,1e-6))
 s.panelPress('forward',true);assert(run(s,60,()=>e.phase==='station'));s.panelPress('forward',false)
 assert(key(s,'mode','auto'));assert(!s.transfer.enabled,'leaving TRANSFER takes the panel back')
 assert(!s.inhibits.includes('TRANSFER MODE'))
 // And the stored train out again.
 key(s,'mode','manual');key(s,'mode','transfer');s.press('hmiEnable',true);s.hmi('panelEnable');s.press('hmiEnable',false)
 s.panelTurn();s.panelPress('move',true);run(s,40,()=>b.pos===1);s.panelPress('move',false);run(s,5,s=>s.tableStored)
 assert(s.panelPress('reverse',true));assert(run(s,60,()=>w.phase==='br2Hold'));s.panelPress('reverse',false)
 s.panelTurn();s.panelPress('move',true);run(s,40,()=>b.pos===0);s.panelPress('move',false);assert(run(s,5,s=>s.tableHome))
 assert(s.stationTrain,'the station is occupied')
 assert.equal(s.panelPress('forward',true),false);assert.match(last(s),/STATION OCCUPIED/);s.panelPress('forward',false)
 // Transfer mode is refused with a train on the circuit.
 const c=newShift({role:'staff',hour:12,crowd:1.3,seed:3})
 run(c,400,s=>s.trains.some(t=>t.phase==='lift'))
 c.handover('operator')
 assert(key(c,'mode','manual'))
 assert.equal(key(c,'mode','transfer'),false);assert.match(last(c),/TRAIN ON THE CIRCUIT/)
}

// ---- The lift panel at the top: dead until the booth hands it over with the
// ride stopped in MANUAL; it creeps the chain either way, and the isolator
// under it cuts the lift and crest drives.
{
 const s=newShift({role:'staff',hour:12,crowd:1.2,seed:3})
 assert(run(s,400,s=>s.trains.some(t=>t.phase==='lift'&&t.s>T.zones.chain[0]+20)))
 s.handover('operator');const t=s.trains.find(t=>t.phase==='lift')
 // A running ride: refused both ways.
 key(s,'mode','manual');s.press('hmiEnable',true);assert.equal(s.hmi('liftOn'),false);assert.match(last(s),/RIDE NOT STOPPED/)
 s.press('estop');run(s,4);assert.equal(t.phase,'stopped');s.press('estop');s.press('estopReset');s.press('ack')
 assert.equal(s.liftPress('forward',true),false);assert.match(last(s),/PANEL NOT ENABLED/);s.liftPress('forward',false)
 s.press('hmiEnable',false);assert.equal(s.hmi('liftOn'),false);assert.match(last(s),/HOLD HMI ENABLE/)
 s.press('hmiEnable',true);assert(s.hmi('liftOn'));s.press('hmiEnable',false)
 assert.equal(s.press('rideStart'),false);assert.match(last(s),/LIFT PANEL HAS CONTROL/)
 // Forward: chain and train creep on together, and stop with the button.
 const a=t.s;assert(s.liftPress('forward',true));run(s,5);assert(t.s-a>1.5&&t.s-a<3.1&&s.chainV<=T.speeds.liftJog);s.liftPress('forward',false)
 run(s,2);const b=t.s;run(s,2);assert.equal(t.s,b,'let go: it stops')
 // Reverse: the chain runs back, the train stays on its anti-rollbacks.
 assert(s.liftPress('reverse',true));run(s,3);assert(s.chainV<-.4&&s.tyreV.at(-1)<-.4);assert.equal(t.s,b)
 s.liftPress('forward',true);assert.match(last(s),/BOTH DIRECTIONS/);run(s,2);assert.equal(s.chainV,0)
 s.liftPress('forward',false);s.liftPress('reverse',false)
 // The panel's E-stop latches like any other.
 s.liftPress('estop',true);assert(s.estopIn&&s.latched);assert.match(s.estopWhere,/LIFT PANEL/);assert.equal(s.liftPress('forward',true),false);s.liftPress('forward',false)
 s.liftPress('estop',true);s.press('estopReset');s.press('ack');assert(!s.latched&&s.crest.enabled)
 // The isolator: nothing turns, and the ride does not start.
 s.isolate();assert.equal(s.liftPress('forward',true),false);assert.match(last(s),/ISOLATED/);s.liftPress('forward',false)
 s.isolate()
 // As far as the edge, where the train is held.
 assert(s.liftPress('forward',true));assert(run(s,120,()=>t.phase==='hold'));assert(near(t.s,T.marks.hold,1e-6));run(s,2);assert.equal(t.phase,'hold');s.liftPress('forward',false)
 assert.equal(s.liftPress('reverse',true),false);assert.match(last(s),/HELD AT THE EDGE/);s.liftPress('reverse',false)
 // Back to the booth: only then does the ride start, and the train drops.
 s.press('hmiEnable',true);assert(s.hmi('liftOff'));s.press('hmiEnable',false)
 s.isolate();assert.equal(s.press('rideStart'),false);assert.match(last(s),/ISOLATED/);s.isolate()
 assert(s.press('rideStart')&&s.press('liftStart'));assert(s.press('dropStart'));assert(run(s,5,()=>t.phase==='drop'))
 // Turning the isolator off under a running ride stops it.
 s.isolate();assert(!s.run&&s.alarms.length&&!s.chainOn)
 // A change of mode takes control back too.
 const m=quiet({role:'operator'});key(m,'mode','manual');m.press('hmiEnable',true);assert(m.hmi('liftOn'));key(m,'mode','auto');assert(!m.crest.enabled)
 console.log('iron menace lift panel ok')
}

// ---- The equipment follows the trains: retractable fins, clamps, tyres and
// proximity switches.
{
 const s=newShift({role:'staff',hour:12,crowd:1.3,seed:5})
 let slow=0,maxFinV=0,trainOver=0
 const seen=new Set(),spun=new Set(),dropped=new Set(),opened=new Set()
 for(let t=0;t<700;t+=dt){
  s.tick(dt);s.events.length=0
  const x=s.trains.find(q=>q.phase==='br1')
  s.fins.forEach((f,i)=>{if(f<.5){dropped.add(i);maxFinV=Math.max(maxFinV,x?.v||0)}})
  s.made.forEach((m,i)=>{if(m){seen.add(i);trainOver++}})
  s.tyreV.forEach((v,i)=>{if(Math.abs(v)>.3)spun.add(i)})
  s.grips.forEach((k,i)=>{if(k<.1)opened.add(i)})
  if(x&&x.s>T.zones.magnets[1])slow=Math.max(slow,x.v)
  // A standing train is held by closed brakes.
  for(const q of s.trains)if(q.phase==='br1Hold'&&s.time-(q._h??=s.time)>1)assert(s.grips[0]>.95&&s.grips[1]>.95,'clamps closed on the held train')
 }
 assert(s.cycles>=3)
 assert(slow>0&&slow<1.8,'off the magnets at walking pace: '+slow.toFixed(2))
 assert(dropped.size>0&&maxFinV<2.3,'fins only drop under a slow train: '+maxFinV.toFixed(2))
 assert.equal(seen.size,T.sensors.length,'every switch is made in a cycle')
 assert.equal(spun.size,T.tyreSets.length,'every set of tyres runs: '+[...spun])
 assert.equal(opened.size,T.clamps.length)
 // Stopped: fins up, clamps closed.
 s.handover('operator');s.press('estop',true);run(s,6)
 assert(s.fins.every(f=>f===1)&&s.grips.every(k=>k===1)&&s.tyreV.every(v=>v===0)&&s.chainV===0,'fail-safe: fins up, clamps shut, drives stopped')
}

// ---- Guests of every size, their troubles and the hand signals.
{
 const G=await import('./rides/iron-menace/guests.js')
 // Where the vest stops follows the chest; everyone ordinary gets past verify.
 const stops=[];for(let id=0;id<4000;id++)stops.push(G.bodyOf({id,heightIn:48+id%29}).stop)
 assert(Math.max(...stops)-Math.min(...stops)>.12,'vests close to many different heights')
 assert(Math.min(...stops)>G.verify+.011,'an ordinary guest reaches minimum verify: '+Math.min(...stops).toFixed(3))
 for(let id=0;id<500;id++)assert(G.bodyOf({id,heightIn:70,issue:{kind:'big'}}).stop<G.verify,'too big stays short of it')
 // A loaded, locked train with one seat's guest given a problem.
 const loaded=(kind,role='staff')=>{
  const s=newShift({role,hour:12,crowd:1.3,seed:21})
  if(role==='operator'){s.role='staff';assert(run(s,200,s=>!s.locked&&s.stationTrain.seats.filter(x=>x.p?.state==='seated').length>16&&!s.boardingNow()&&!s.gateCmd.some(Boolean)));s.role='operator'}
  else assert(run(s,200,s=>!s.locked&&s.stationTrain.seats.filter(x=>x.p?.state==='seated').length>16&&!s.boardingNow()))
  const st=s.stationTrain,k=st.seats.findIndex((x,k)=>x.p&&k>=8),p=st.seats[k].p
  p.issue={kind};if(kind==='big'){p.stop=.78;const x=st.seats[k];x.h=Math.min(x.h,.78)}     // as if they had sat down that size
  return {s,st,k,p,row:Math.floor(k/7)}
 }
 // The simulated crew walks a guest off by itself, in the right order.
 for(const kind of ['big','fear']){
  const {s,st,k,p}=loaded(kind),seen=[]
  assert(run(s,200,s=>{for(const c of s.crews)if(c.signal&&seen.at(-1)!==c.signal)seen.push(c.signal);return st.phase==='depart'}),kind+': the train still leaves')
  const order=['open','fist','clear'].map(x=>seen.indexOf(x)),at=seen.lastIndexOf('clear')
  assert(order[0]>=0&&order[1]>order[0]&&at>order[1],kind+': open hand, closed fist, then thumbs up: '+seen)
  assert(!st.seats[k].p&&s.riderStats.removed===1&&st.seats.every(x=>x.sensed||x.h>=G.verify),kind+': guest off, seats locked')
  assert(st.seats.filter(x=>x.p).every(x=>x.buckled),kind+': everyone else still belted')
  assert(!s.history.some(h=>/^UNLOCK ALL/.test(h.message)&&h.at>p.boardedAt),kind+': only the row was opened')
 }
 // A normal train never gets a fist.
 {
  const s=newShift({role:'staff',hour:12,crowd:1.3,seed:4});const seen=new Set()
  run(s,400,s=>{for(const c of s.crews)if(c.signal)seen.add(c.signal);return false})
  assert.deepEqual([...seen],['clear'],'only thumbs up on normal trains')
 }
 // The player in the booth: mark the row, hold HMI ENABLE, open it, lock on the fist.
 {
  const {s,st,k,row}=loaded('big','operator')
  assert(s.press('lockAll'))
  assert(!s.hmi('sel:'+row)||s.sel.row===row,'marked');assert(!s.hmi('release'),'refused without HMI ENABLE')
  s.press('hmiEnable',true)
  assert(run(s,120,s=>s.crews.some(c=>c.signal==='open')),'the attendant asks')
  const c=s.crews.find(c=>c.signal==='open');assert.equal(c.row,row)
  assert(Math.abs(c.x-s.seatSpot(k,c.side).x)<.2,'standing in front of that row')
  assert(!s.enablePermit&&st.seats.some(x=>!x.sensed))
  assert(s.hmi('release')&&st.seats.every((x,i)=>x.lock===(Math.floor(i/7)!==row)),'that row and no other')
  assert(s.inhibits.includes('RESTRAINT RELEASED'))
  assert(run(s,60,s=>s.crews.some(c=>c.signal==='fist')),'closed fist once the guest is out')
  assert(!st.seats[k].p);s.press('hmiEnable',false)
  assert(s.press('lockAll')&&!s.reopened,'LOCK ALL takes the open row too')
  assert(run(s,120,s=>s.allEnabled),'checked again and enabled')
  assert(!s.conduct.length,'nothing to write down: '+s.conduct.map(c=>c.code))
  // One seat alone; without being asked it is a conduct note.
  s.press('hmiEnable',true);s.hmi('sel:0:3');assert.equal(s.selName,'ROW 1 SEAT 4')
  assert(s.hmi('release')&&st.seats.filter(x=>!x.lock).length===1&&!s.allEnabled)
  assert(s.conduct.some(c=>c.code==='releaseNoSignal'))
  assert(s.hmi('lock')&&s.conduct.some(c=>c.code==='lockNoSignal'))
 }
 // A stuck restraint is let go from the HMI or with the battery pack; the seat stays closed.
 {
  const s=newShift({role:'staff',hour:12,crowd:1.3,seed:6})
  assert(run(s,300,s=>s.trains.some(t=>t.phase==='course'&&t.seats.some(x=>x.p))));assert(s.breakdown('stuck'))
  const t=s.trains.find(t=>t.seats.some(x=>x.stuck)),k=t.seats.findIndex(x=>x.stuck)
  assert(run(s,200,s=>t===s.stationTrain&&!s.locked));assert(t.seats[k].lock&&t.seats[k].p,'still held after UNLOCK ALL')
  assert(run(s,60,()=>!t.seats[k].p),'released by hand');assert(t.seats[k].out)
  assert(run(s,200,()=>t.phase==='depart')&&!t.seats[k].p&&t.seats.some(x=>x.p),'the seat rides empty')
 }
 // Sick: nobody boards until the seat is clean. Faint: the train waits.
 {
  const s=newShift({role:'staff',hour:12,crowd:1.3,seed:9})
  assert(run(s,300,s=>s.trains.some(t=>t.phase==='course'&&t.seats.some(x=>x.p))))
  const t=s.trains.find(t=>t.phase==='course'),k=t.seats.findIndex(x=>x.p);t.seats[k].p.issue={kind:'sick'}
  assert(run(s,200,()=>t.seats[k].dirty),'soiled seat')
  assert(!run(s,100,s=>{if(!t.seats[k].dirty)return s.boardingNow();return s.boardingNow()?assert.fail('boarded a dirty row'):false})||!t.seats[k].dirty)
  assert(run(s,100,()=>t.phase==='depart'))
 }
 // Turned away at the corral, and a guest over the fence stops the ride.
 {
  const s=newShift({role:'staff',hour:12,crowd:1.3,seed:15})
  assert(run(s,300,s=>s.stationTrain===null&&s.lanes[0].length>2));const w=s.lanes[0][1];w.issue={kind:'short'};w.joinedAt=0
  assert(run(s,90,s=>w.state==='away')||w.state!=='seated','a guest under 48 in does not ride')
  assert(run(s,300,s=>s.trains.some(t=>t.phase==='advance')||s.lanes[0].length>1))
  assert(run(s,300,s=>s.lanes.some(l=>l.length)&&!s.trains.some(t=>['advance','depart'].includes(t.phase))))
  const o=s.lanes.find(l=>l.length)[0];o.issue={kind:'over'}
  assert(run(s,300,s=>s.over||o.state==='seated'))
  if(s.over){assert(run(s,10,s=>s.estopIn),'E-stop for a guest over the fence');assert(run(s,120,s=>s.run&&!s.latched),'and running again afterwards')}
 }
}

// ---- Every breakdown stops or holds what it should and the ride comes back.
{
 const {faultKinds}=await import('./rides/iron-menace/faults.js')
 for(const f of faultKinds.filter(f=>!f.crew&&!f.major)){
  const s=newShift({role:'staff',hour:12,crowd:1.2,seed:11})
  assert(run(s,300,s=>s.cycles>1&&s.stationTrain&&s.locked&&s.stationTrain.unlocked))
  const n=s.cycles;assert(s.breakdown(f.id),f.id)
  assert(s.alarms.length&&!s.dispatchReady,f.id+' holds the dispatch')
  if(f.stop==='estop')assert(!s.run,f.id+' stops everything')
  assert.equal(!!f.latch,s.latched,f.id+' reset')
  assert(run(s,1500,s=>s.cycles>=n+2),f.id+': running again')
  assert(!s.activeFaults.length&&s.run)
 }
 // Without the compressor the brake air falls and the ride stops itself.
 const s=newShift({role:'operator',hour:12,crowd:0,seed:11});s.press('rideStart');s.breakdown('air')
 assert(run(s,120,s=>s.alarms.includes('LOW BRAKE AIR')),'low air');assert(run(s,60,s=>!s.run))
}

// ---- The attendant's post: the air gates, checks, ENABLE and the thumbs up.
{
 const s=newShift({role:'attendant',hour:12,crowd:1.3,seed:13})
 assert.equal(s.playerCrew,0);assert(s.crews[0].player)
 // The simulated operator extends and unlocks; nobody boards until the player opens the air gates.
 assert(run(s,40,s=>s.floor>.995&&!s.locked))
 run(s,15)
 assert(!s.boardingNow()&&s.lanes.some(l=>l.length),'guests wait at closed gates')
 const c=s.crews[0],go=q=>{c.x=q.x;c.z=q.z}
 // The switch is on the back load panel: out of reach from the front.
 go(station.panels.frontLoad.spot)
 assert.equal(s.attendantAction('panel',{id:'backLoad',button:'airGates'}),false,'too far from the back panel')
 assert.equal(s.attendantAction('panel',{id:'frontLoad',button:'airGates'}),false,'no switch on the front panel')
 go(station.panels.backLoad.spot)
 assert(s.attendantAction('panel',{id:'backLoad',button:'airGates'}))
 run(s,1.5)
 assert(s.panels.backLoad.airGates&&s.gates.every(g=>g>.9),'every air gate opens together')
 assert(s.inhibits.includes('AIR GATES OPEN'))
 assert(run(s,60,s=>s.boardingNow()))
 assert(run(s,90,s=>!s.boardingNow()&&s.stationTrain.seats.filter(x=>x.p).length>=7))
 run(s,30,s=>!s.boardingNow())
 assert(s.attendantAction('panel',{id:'backLoad',button:'airGates'}));run(s,1.5)
 assert(!s.panels.backLoad.airGates&&s.gates.every(g=>g<.02),'air gates closed')
 // A thumbs up before the checks is a conduct event.
 assert(run(s,30,s=>s.locked))
 assert(!s.enableWanted('backLoad'),'a locked train is not a verified one: the ENABLE stays dark')
 s.signal('clear')
 assert(s.conduct.some(c=>c.code==='prematureClear'))
 s.crews[0].signal=null
 // Check each of the player's seats.
 const st=s.stationTrain
 assert.deepEqual(crewSeats(c),[14,15,16,17],'the back load attendant starts with row 3')
 for(let k;(k=crewSeats(c).find(k=>!c.checked.has(k)))!=null;){
  const p=s.seatSpot(k,0);go(p)
  assert(s.attendantAction('check',k),'check '+k)
  run(s,2)
 }
 assert(crewSeats(c).every(k=>c.checked.has(k)))
 assert(run(s,30,()=>s.crews.every(c=>s.sharedBy(c))));assert.deepEqual(s.crews.flatMap(crewSeats).sort((a,b)=>a-b),[...Array(21).keys()],'every seat has one attendant')
 // ENABLE only on the player's own side.
 go(station.panels.frontUnload.spot)
 assert.equal(s.attendantAction('panel',{id:'frontUnload',button:'enable'}),false,"not another attendant's ENABLE")
 go(station.panels.frontLoad.spot)
 assert.equal(s.attendantAction('panel',{id:'frontLoad',button:'enable'}),false)
 go(station.panels.backLoad.spot)
 assert(run(s,40,s=>s.enableWanted('backLoad')),'it flashes once every restraint is verified')
 const hold=()=>{assert(s.attendantAction('panel',{id:'backLoad',button:'enable'}));run(s,.8)}
 hold();assert(s.enables.backLoad&&s.panels.backLoad.enable,'back load held')
 s.releaseEnable(c);run(s,.1);assert(!s.enables.backLoad&&s.enableWanted('backLoad'),'let go: it flashes again')
 hold();s.signal('clear');assert(s.enables.backLoad,'a thumb up does not let go of the button')
 // Letting go during the sequence stops it and the floor comes back.
 assert(run(s,40,s=>s.sequence&&s.floor<.5),'the operator starts the sequence')
 s.releaseEnable(c);run(s,.2)
 assert(!s.sequence&&s.floorCmd===1&&st.phase==='station','stopped, the floor on its way back')
 assert(s.history.some(h=>/DISPATCH STOPPED · BACK LOAD NOT ENABLED/.test(h.message)))
 // Walking off the button lets go of it too.
 hold();c.path=[{x:c.x+1,z:c.z}];run(s,.2);assert(!s.panels.backLoad.enable&&!s.enables.backLoad)
 go(station.panels.backLoad.spot);c.path=[];hold()
 assert(run(s,60,()=>['depart','lift'].includes(st.phase)),'the operator dispatches on four enables and four signals')
 assert(s.enables.backLoad&&c.holding,'still held as the train leaves')
 assert(run(s,30,s=>!s.occupied('station')));run(s,.2)
 assert(!panelIds.some(k=>s.enables[k])&&!c.signal,'done once the station is clear');s.releaseEnable(c)
 assert.equal(s.conduct.filter(c=>c.code==='prematureClear').length,1,'one early all clear')
 assert(!s.conduct.some(c=>c.code==='missedLoose'),'checked seats leave no open belt')
 // A wall E-stop: everything stops; the booth cannot reset until it is pulled out.
 run(s,10)
 go(station.panels.backLoad.spot)
 assert(s.attendantAction('panel',{id:'backLoad',button:'estop'}));run(s,.3)
 assert(s.panels.backLoad.estop&&s.latched&&!s.run,'stopped from the platform')
 assert(s.inhibits[0].startsWith('E-STOP PRESSED · BACK LOAD'),s.inhibits[0])
 run(s,20)
 assert(s.latched,'the booth waits for the wall E-stop to come out')
 assert.equal(s.press('estopReset'),false);assert.match(last(s),/STILL PRESSED · BACK LOAD/)
 assert(s.attendantAction('panel',{id:'backLoad',button:'estop'}));run(s,.3)
 assert(!s.panels.backLoad.estop)
 assert(run(s,20,s=>s.run),'the booth resets and restarts')
}

// ---- The front platform: gate, floor slide and tilt, in order.
{
 // How a shift starts (the player): the platform up in front of the train in
 // the station, every restraint on the waiting train closed.
 const s=quiet({role:'operator'})
 assert(s.floor===1&&s.frontGate==='closed'&&!s.locked,'the platform is up')
 assert(s.waiting.seats.every(x=>x.sensed&&x.past&&x.buckled&&x.belt===1),'second train closed and belted')
 run(s,30);assert(s.waiting.seats.every(x=>x.sensed),'and stays closed')
 s.floor=s.floorCmd=0;s.press('rideStart')
 assert.equal(s.frontGate,'open','gate open with the floor away')
 const p=floorParts(.4);assert(p.gate>0&&p.gate<1&&p.slide===0&&p.fold===0,'the gate moves first')
 const q=floorParts(.95);assert(q.gate===1&&q.slide===1&&q.fold>0&&q.fold<1,'the leaves come level last')
 // The gate swings while the leaves are still on their way, as in the videos.
 const m=floorParts(.7);assert(m.gate>0&&m.gate<1&&m.slide>0&&m.slide<1&&m.fold===0)
 key(s,'mode','manual')
 assert(s.press('platformExtend'),'the operator has the floor in MANUAL')
 run(s,1);assert.equal(s.frontGate,'moving')
 assert(run(s,10,s=>s.floor>.995));assert.equal(s.frontGate,'closed')
 assert(s.sensed.floorUp&&s.sensed.frontGate==='closed')
 // Enables before the lock are ignored; the air gates stay shut with no train.
 assert.equal(s.panel('backLoad','enable'),false,'no enable before the restraints lock')
 s.crews.forEach(c=>c.player=true)
 s.press('unlockAll');run(s,3);s.press('lockAll')
 for(const x of s.stationTrain.seats)x.h=1
 run(s,.2)
 assert(s.enableWanted('backLoad')&&!s.enables.backLoad,'a button held down from before the lock does not count')
 s.panel('backLoad','enable',false)
 assert(s.panel('frontLoad','enable'))
 assert(s.inhibits.includes('BACK UNLOAD NOT ENABLED')&&!s.inhibits.includes('FRONT LOAD NOT ENABLED'))
 s.panel('backUnload','enable')
 s.press('platformRetract');run(s,(1-slideGone)*floorTime+.3)
 assert(s.floor<slideGone&&s.floor>.005)
 assert.equal(s.inhibits.find(x=>/FRONT GATE|PLATFORM/.test(x)),'FRONT GATE NOT OPEN')
 assert(run(s,5,s=>s.floor<.005));assert.equal(s.frontGate,'open')
 const r=quiet({role:'operator'});r.trains[0].phase='br2Hold';r.trains[0].s=T.marks.br2
 r.panel('backLoad','airGates',true);run(r,2)
 assert(r.gates.every(g=>g<.02),'no air gates without a train standing in the station')
}

// ---- PANEL POWER: off stops the ride and darkens the desk.
{
 const s=operatorShift();s.press('rideStart');run(s,1)
 assert(!s.takeKey('panelPower')&&s.desk.keys.panelPower&&/holds its key/.test(s.notice.text),'held while it is ON')
 s.turn('panelPower');assert(!s.desk.power&&!s.run&&s.latched,'power off stops the ride')
 assert(s.takeKey('panelPower')&&!s.desk.keys.panelPower,'comes out at OFF')
 assert(!s.turn('panelPower')&&!s.desk.power&&/no key/.test(s.notice.text),'no key, no power');assert(s.putKey('panelPower')&&!s.desk.power)
 assert.equal(s.press('rideStart'),false);assert.equal(s.hmi('panelEnable'),false)
 s.turn('panelPower');assert(s.desk.power&&!s.run,'back on, still stopped')
 s.press('estopReset');s.press('ack');assert(s.press('rideStart')!==false&&s.run,'reset, then start')
}

// ---- A crew of two: both at the rear panels, and only those two are needed.
{
 const s=operatorShift({attendants:2});s.press('rideStart')
 assert.deepEqual(s.crews.map(c=>c.panel),['backLoad','backUnload'])
 assert.deepEqual(s.crews.flatMap(crewSeats).sort((a,b)=>a-b),[...Array(21).keys()],'two attendants cover every seat')
 loadAndDispatchUntilReady(s)
 assert(s.dispatchReady,'ready: '+s.inhibits.join())
 assert(s.panels.backLoad.enable&&s.panels.backUnload.enable&&!s.panels.frontLoad.enable&&!s.enableWanted('frontLoad'))
 s.panels.backUnload.made=false;assert(s.inhibits.includes('BACK UNLOAD NOT ENABLED'));s.panels.backUnload.made=true
 const st=s.stationTrain;two(s);assert(run(s,10,()=>st.phase!=='station'))
 assert(s.crews.every(c=>c.holding&&c.signal==='clear'))
 const w=newShift({role:'staff',hour:12,crowd:1.3,seed:7,attendants:2});run(w,900)
 assert(w.cycles>=6&&!w.conduct.length,'the simulated crew of two runs the ride: '+w.cycles)
}

// ---- Determinism: the same seed gives the same shift.
{
 const a=newShift({role:'staff',hour:12,crowd:1.2,seed:42}),b=newShift({role:'staff',hour:12,crowd:1.2,seed:42})
 run(a,600);run(b,600)
 assert.equal(a.cycles,b.cycles);assert.equal(a.riders,b.riders)
 assert.deepEqual(a.trains.map(t=>t.s.toFixed(4)),b.trains.map(t=>t.s.toFixed(4)))
}

// ---- Closing: the last train unloads and the station closes.
{
 const s=newShift({role:'staff',hour:21.8,crowd:.4,seed:9})
 assert(run(s,3*3600,s=>s.dayDone),'closed for the day')
 assert(s.closed&&s.stationTrain&&!s.trains.some(t=>t.seats.some(x=>x.p)))
}
// ---- The HMI. Its condition list agrees with the control system's inhibits
// whatever the ride is doing, every page draws, and every touch area answers.
{
 const {conditions,hmiHit,hmiButtons,hmiStamp,drawHMI,pages}=await import('./rides/iron-menace/hmi.js')
 const words=[]
 const grad={addColorStop(){}},g=new Proxy({fillText:t=>words.push(String(t))},{get:(o,k)=>k in o?o[k]:()=>grad,set:()=>true})
 const same=s=>{assert.equal(conditions(s).every(c=>c[1]),s.dispatchReady,JSON.stringify([conditions(s).filter(c=>!c[1]),s.inhibits]))}
 const s=newShift({role:'staff',hour:12,crowd:1.2,faultRate:40,seed:21})
 let ready=0,n=0
 for(let i=0;i<30*60*14;i++){
  s.tick(1/30)
  if(i%10===0){same(s);ready+=s.dispatchReady}
  if(i%600===0){for(let p=0;p<pages.length;p++){drawHMI(g,1280,720,s,p,{});assert(hmiStamp(s,p,{}).length)};n++}
 }
 assert(ready>5&&n>40)
 // Trains step from switch to switch, and the timers run.
 // (On a run without faults: a chain fault holds the lift up.)
 const q=newShift({role:'staff',hour:12,crowd:1.2,faultRate:0,seed:21});run(q,400,q=>q.liftTime&&q.entrySpeed)
 assert(q.entrySpeed>10&&q.entrySpeed<20,'speed over the first two switches '+q.entrySpeed)
 assert(q.liftTime>15&&q.liftTime<30,'lift time '+q.liftTime)
 // Nothing the control system cannot sense.
 assert(!words.some(w=>/LIGHTNING|BELT|HEIGHT|LOOSE|RIDERS?\b/.test(w)),words.find(w=>/LIGHTNING|BELT|HEIGHT|LOOSE|RIDERS?\b/.test(w)))
 const o=newShift({role:'operator',hour:12,seed:4})
 for(const f of [()=>o.press('rideStart'),()=>key(o,'mode','manual'),()=>key(o,'bypass',true),()=>o.press('estop'),()=>o.press('estop'),()=>o.press('estopReset'),()=>key(o,'bypass',false),()=>o.turn('panelPower',false),()=>o.turn('panelPower',true)]){f();o.tick(.1);same(o);for(let p=0;p<pages.length;p++)drawHMI(g,1280,720,o,p,{})}
 for(let p=0;p<pages.length;p++)assert.equal(hmiHit((p+.5)/pages.length,.97,0).page,p)
 for(const b of hmiButtons){assert.equal(hmiHit((b.x+b.w/2)/1280,(b.y+b.h/2)/720,b.page).action,b.action);assert.equal(hmiHit((b.x+b.w/2)/1280,(b.y+b.h/2)/720,0),null)}
 console.log('iron menace hmi ok')
}
console.log('iron menace ok')
// ---- Walking: the operator's way round, and what is closed to them.
{
 const {step,footing,areas,carry}=await import('./rides/iron-menace/walk.js'),{transferTravel}=await import('./rides/iron-menace/equipment.js')
 const {joints,startX}=T,o={stairX:6.5,stairY:x=>T.P+Math.max(0,(x-6.5)*.9)},s=quiet();s.press('rideStart')
 run(s,20)
 // Walk toward each corner in turn; true once within 10 cm of the last.
 const go=(me,...way)=>{let why=null;for(const [x,z] of way){for(let n=0;n<4000&&Math.hypot(x-me.x,z-me.z)>.1;n++){const d=Math.hypot(x-me.x,z-me.z),k=Math.min(.06,d)/d,p=[me.x,me.z];why=step(s,me,(x-me.x)*k,(z-me.z)*k,o)??why;if(p[0]===me.x&&p[1]===me.z)return {me,why}}if(Math.hypot(x-me.x,z-me.z)>.1)return {me,why}}return {me,why:null}}
 const desk=()=>({x:station.console.x,z:station.console.z,y:T.P}),door=[3.9,5.2],exit=[2.8,4.4]
 assert(s.run&&s.desk.mode==='auto')
 assert.equal(go(desk(),door,exit,[2.6,2.5]).why,null,'out of the booth to the exit platform')
 // Behind the back gate is the ride's side: closed while it can run.
 const back=[door,exit,[2.6,2.5],[-2.7,2.54],[-4.1,2.5],[-5.3,2.5]]
 assert(/Restricted area/.test(go(desk(),...back).why),'closed while the ride can run')
 assert(/Restricted area/.test(step(s,{x:15.1,z:20,y:.06},.4,0,o)??''),'and so is the ground under the course')
 // Every closed area is, and only with the ride able to run.
 assert(areas(s,o).filter(a=>a.no&&/Restricted/.test(a.no)).every(a=>a.x1<=-2.9||a.x0>=2.8||a.z0>=9),'nothing on the platform is')
 // Stopped is not enough. Locked out, the same walk ends on the transfer
 // section's deck, which then carries whoever stands on it across to the
 // storage track.
 s.press('estop');run(s,1);assert(!s.run);assert(/Restricted area/.test(go(desk(),...back).why),'closed with an E-stop in')
 locking(s,'booth','op',true)
 const r=go(desk(),...back);assert.equal(r.why,null,'open behind a lock of their own')
 assert(/Restricted area/.test(go(Object.assign(s.crews[2],desk()),...back).why),'and to nobody else')
 assert(near(r.me.y,T.P-.13,.02)&&r.me.x>joints[0]&&r.me.x<joints[1],'down the ramp to the decks')
 carry(s,r.me);const z=r.me.z;s.table.pos=.5;carry(s,r.me);assert(near(r.me.z-z,transferTravel/2,1e-9),'rides across on the section');s.table.pos=0;carry(s,r.me)
 assert.equal(go({x:20,z:20,y:.06},[15.3,20],[14,20]).why,null,'back from under the course')
 // Nobody walks over the track without a train and the floor up, and the
 // booth's glass and the air stop everyone.
 const f=quiet({role:'staff',crowd:1});run(f,400,s=>!s.stationTrain)
 assert(/while a train is moving/.test(step(f,{x:3.2,z:2.5,y:T.P},0,-.15,o)??''),'clear of the track with no train parked')
 // Down the exit stairs, along the yard: to the electrical room under the
 // booth, and up the bay's own steps, over its outer floor and down to the
 // floor beside the storage track.
 {
  const {bayFloor}=await import('./rides/iron-menace/stairs.js'),down=[door,exit,[2.55,3.3],[.85,3.4],[.85,4.9],[2.2,5.6],[2.2,6.3],[7.4,6.35],[13.4,6.35],[16,6.35]]
  const a=go(desk(),...down);assert.equal(a.why,null,'down the exit stairs');assert(near(a.me.y,0,.1),'on the ground: '+a.me.y)
  const b=go(a.me,[15.9,5.4],[8,5.3],[6.6,4.7]);assert.equal(b.why,null,'to the electrical room');assert(near(b.me.y,.06,.01))
  const c=go(b.me,[8,5.3],[15.9,5.4],[16,8],[12,8],[12,18.7],[7.9,18.72],[.3,18.72],[.3,16],[-2,13],[5,13],[7.1,12.9],[9.6,12.9],[9.6,8]);assert.equal(c.why,null,'up into the bay');assert(near(c.me.y,bayFloor,.01),'on its work floor: '+c.me.y)
 }
 assert.equal(footing(f,0,40,T.P,o),null);assert.equal(footing(f,startX,0,T.P,o),null)
 console.log('iron menace walking ok')
}
// ---- The train check screen: green goes by where the vest is, not by the
// lock; the train's number on top, the time in the station beside the seats.
{
 const {drawCheck}=await import('./rides/iron-menace/checkscreen.js'),{verify}=await import('./rides/iron-menace/guests.js')
 const read=s=>{const words=[];let green=0,style='';const g=new Proxy({},{get:(o,k)=>k==='fillText'?t=>words.push(t):k==='fill'?()=>{green+=style==='#24bd45'}:k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{if(k==='fillStyle')style=v;return true}});drawCheck(g,1024,768,s);return {words,green}}
 const s=newShift({role:'operator',hour:12,crowd:1.3,seed:7,issueRate:0});s.press('rideStart')
 assert(run(s,300,s=>{if(s.floor>.995&&s.locked&&!s.stationTrain?.unlocked)s.press('unlockAll');return s.stationTrain?.seats.filter(x=>x.p?.state==='seated'&&x.p.sitT>5).length>14&&!s.boardingNow()}),'a loaded train')
 const st=s.stationTrain,down=st.seats.filter(x=>x.h>=verify).length
 assert(!s.locked&&st.seats.every(x=>!x.sensed)&&down>10&&down<=21,'riders have pulled their vests down, nothing is locked')
 const a=read(s),t=s.time-s.parkedAt
 assert.equal(a.green,down,'every vest past minimum verify is green before the lock')
 assert.deepEqual(a.words,['Train ID: '+(st.id+1),Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),'1','2','3','4','5','6','7'])
 s.press('lockAll');run(s,.1);assert.equal(read(s).green,st.seats.filter(x=>x.h>=verify).length,'the lock only holds them')
 st.seats[4].h=.5;st.seats[4].lock=true;run(s,.05);assert(!st.seats[4].past,'locked short of the mark stays an outline')
 // Every seat goes blank the moment dispatch is accepted, with the train
 // still standing there, and they are back if the sequence stops.
 s.sequence={at:s.time};assert.equal(read(s).green,0,'blank once dispatched');s.sequence=null;assert(read(s).green>10)
 st.phase='depart';assert.equal(read(s).green,0,'and while it rolls out');st.phase='station'
 console.log('iron menace check screen ok')
}
// ---- The crew on foot: every way between their panels, the seats, the
// pack's sockets and the corrals goes round the train, and nobody walks into it.
{
 const {route,step,cars}=await import('./rides/iron-menace/walk.js'),{carBox,rowOffset,CARS}=T
 const inside=(x,z)=>[...Array(CARS).keys()].some(r=>x>rowOffset(r)+carBox.back-.2&&x<rowOffset(r)+carBox.front+.2&&Math.abs(z)<carBox.side+.2)
 const s=quiet({role:'staff'}),up={stationTrain:{v:0},floor:1},spots=Object.values(station.panels).flatMap(p=>[p.spot,p.post].filter(Boolean))
 for(let k=0;k<21;k+=2)spots.push(s.seatSpot(k,k%7<4?0:1))
 for(const r of [0,1,2])spots.push(s.socketSpot(r))
 for(let r=0;r<CARS;r++)spots.push({x:station.gate(r),z:station.gateZ+.45})
 let ways=0
 for(const a of spots)for(const b of spots){
  if(a===b)continue
  const way=[a,...route(up,a,b)];ways++
  assert(Math.hypot(way.at(-1).x-b.x,way.at(-1).z-b.z)<1e-9)
  for(let i=1;i<way.length;i++){const p=way[i-1],q=way[i],n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.04);for(let f=0;f<=n;f++)assert(!inside(p.x+(q.x-p.x)*f/n,p.z+(q.z-p.z)*f/n),'through the train from '+JSON.stringify(a)+' to '+JSON.stringify(b))}
 }
 assert(ways>400)
 // In service, for both crew sizes.
 for(const attendants of [4,2]){
  const s=newShift({role:'staff',hour:12,crowd:1.3,seed:7,issueRate:0,attendants});let walked=0
  run(s,500,s=>{for(const c of s.crews){if(c.path.length)walked++;assert(!s.stationTrain||s.stationTrain.v||!inside(c.x,c.z),c.panel+' attendant in the train at '+c.x.toFixed(2)+','+c.z.toFixed(2))}})
  assert(walked>300,'and they do walk')
  // Guests who come off after the lock are let by.
  const q=newShift({role:'staff',hour:12,crowd:1.3,seed:7,issueRate:6,attendants});let touch=0,off=0
  run(q,1200,q=>{off=q.riderStats.removed;for(const c of q.crews)for(const w of q.walkers)if(Math.hypot(c.x-w.x,c.z-w.z)<.36)touch++})
  assert(off>3&&touch<8,'crew and guests in each other '+touch+' ticks of 24000, '+off+' off')
 }
 // Neither does whoever is playing: keys pressed at random for a while.
 {
  const s=quiet({role:'staff'});run(s,200,s=>s.stationTrain&&!s.stationTrain.v&&s.floor>.995&&!s.locked)
  const me={x:2,z:2.6,y:T.P};let u=7;const rnd=()=>((u=Math.imul(u,1664525)+1013904223>>>0)/4294967296)
  let h=0;for(let i=0;i<20000;i++){if(i%40===0)h=rnd()*7;step(s,me,Math.sin(h)*.05,Math.cos(h)*.05);assert(!inside(me.x,me.z),'the player in the train at '+me.x.toFixed(2)+','+me.z.toFixed(2))}
  assert(cars(s).length>=3)
 }
 // From the desk out of the booth and back in, straight at the doorway.
 {
  const s=quiet({role:'staff'}),me={x:station.console.x,z:station.console.z,y:T.P},walk=(x,z)=>{for(let i=0;i<400&&Math.hypot(x-me.x,z-me.z)>.12;i++){const d=Math.hypot(x-me.x,z-me.z);step(s,me,(x-me.x)/d*.05,(z-me.z)/d*.05)}return Math.hypot(x-me.x,z-me.z)<=.12}
  for(const z of [4.75,5.2,5.6]){assert(walk(3.6,z),'out by '+z);assert(walk(station.console.x,station.console.z),'and back in to the desk from '+z)}
  assert(walk(6,5.6),'round behind the operator');assert(walk(4.7,5.2)&&walk(3.3,5.1)&&walk(2.6,4.1),'and out again')
  // The way the guests leave, on foot: through either gate in the fence,
  // round behind the booth and down the steps to the ground.
  const {exitRoute}=await import('./rides/iron-menace/platform.js')
  for(const x of [2.2,1.3,-1.25]){me.x=x;me.z=2.8;me.y=T.P;for(const [a,b] of exitRoute(x))assert(walk(a,b),`the way out from ${x}: stuck at ${me.x.toFixed(2)}, ${me.z.toFixed(2)} on the way to ${a}, ${b}`);assert(me.y<.1,'and down')}
 }
 console.log('iron menace crew ways ok')
}
// ---- A weather hold: the crew stops loading and the riders step off.
{
 const s=newShift({role:'staff',hour:12,crowd:1.3,seed:7})
 run(s,200,s=>s.stationTrain&&s.stationTrain.seats.filter(x=>x.p?.state==='seated').length>5&&!s.locked)
 s.weatherHold={since:s.time,closedBefore:false};s.closed=true
 const st=s.stationTrain
 assert(run(s,60,()=>!st.seats.some(x=>x.p)),'guests step off in a weather hold')
 run(s,60)
 assert(!['depart','lift'].includes(st.phase)||!st.seats.some(x=>x.p),'no loaded dispatch in a hold')
 console.log('iron menace weather ok')
}
// ---- Hands crossing: the booth opens or locks a row while an attendant is
// still busy there, and the train gets away all the same.
{
 const at=(kind,seed)=>{const s=newShift({role:'operator',hour:12,crowd:1.3,seed,issueRate:0});s.press('rideStart')
  assert(run(s,300,s=>{if(s.floor>.995&&s.locked&&!s.stationTrain?.unlocked)s.press('unlockAll');return s.stationTrain?.seats.filter(x=>x.p?.state==='seated'&&x.p.sitT>4).length>14&&!s.boardingNow()}),'a loaded train')
  s.press('lockAll');return s}
 // A seat opened in the middle of its check, and locked at once.
 {const s=at('check',4);assert(run(s,60,s=>s.crews.some(c=>c.action?.kind==='check'&&c.action.t>.6)))
  const k=s.crews.find(c=>c.action?.kind==='check').action.k,x=s.stationTrain.seats[k]
  s.sel={row:Math.floor(k/7),seat:k%7};s.press('hmiEnable',true);assert(s.hmi('release'));x.buckled=false
  run(s,1.5);assert(!x.checked,'a seat opened under their hands is not checked');s.press('lockAll');s.press('hmiEnable',false)
  assert(run(s,120,s=>s.allEnabled),'the vest is pushed down again and the crew clears')}
 // A guest who wants off, locked in again before they are out.
 {const s=at('off',5),k=s.stationTrain.seats.findIndex(x=>x.p);s.stationTrain.seats[k].p.issue={kind:'fear'}
  const open=s=>s.crews.find(c=>c.signal==='open')
  assert(run(s,60,open),'asks for the row');const c=open(s)
  s.sel={row:c.row,seat:null};s.press('hmiEnable',true);assert(s.hmi('release'));run(s,.3);s.press('lockAll')
  assert(run(s,30,s=>open(s)),'asks once more');assert(s.hmi('release'))
  assert(run(s,60,s=>s.crews.some(c=>c.signal==='fist')),'then the fist');s.press('lockAll')
  assert(run(s,120,s=>s.allEnabled)&&s.stationTrain.seats[k].p==null,'the guest is off and the crew clears')}
 // The simulated operator pulls the desk E-stop out again though a repaired
 // fault still waits for its acknowledge.
 {const s=newShift({role:'attendant',hour:12,crowd:0,seed:6});run(s,30);s.breakdown('floor');s.press('estop')
  assert(run(s,400,s=>s.run&&!s.desk.estop&&!s.activeFaults.length),'the ride comes back')}
 console.log('iron menace crossed hands ok')
}
// ---- Evacuations: a stop that maintenance cannot put right with riders on
// the train. Front row first in both places (the player).
{
 const {charger}=await import('./rides/iron-menace/evac.js')
 const stop=(where,role,o={})=>newShift({role,hour:12,crowd:1.2,seed:5,practice:where,...o})
 // The simulated crew does all of it, in order, and nothing moves meanwhile.
 for(const [where,attendants] of [['lift',4],['brakes',2]]){
  const s=stop(where,'staff',{attendants}),rows=[],doneAt={};let e=null,t=null,x0=0,max=0
  assert(s.activeFaults.some(f=>f.major),where+': the practice opens on the stop')
  assert(run(s,420,s=>{
   if(s.evac){
    if(!e){e=s.evac;t=s.evacTrain;x0=t.s}
    assert(Math.abs(t.s-x0)<1e-9,where+': the train does not move')
    s.evac.order.forEach(r=>{if(s.evac.rows[r]==='open'&&!rows.includes(r))rows.push(r)})
    max=Math.max(max,Object.values(s.evac.rows).filter(q=>q==='open').length)
    if(s.evac.open!=null)assert(s.keyOut&&s.evacLocked&&s.evac.strap&&s.evac.board,where+': locked, strapped and boarded before a vest opens')
    for(const q of s.evacList)if(q.done&&!doneAt[q.id])doneAt[q.id]=s.time
    if(s.evac.out<s.evac.n&&!s.evac.counted)assert(!s.run,where+': the ride stays stopped')
   }
   return !!e&&!s.evac
  }),where+': the evacuation ends')
  assert.deepEqual(rows,[0,1,2],where+': front row first')
  assert.equal(max,1,where+': one row at a time')
  const l=s.evacLog[0];assert.equal(l.site,where);assert(l.n>0&&l.n<=21&&l.seconds>90)
  assert(!t.seats.some(x=>x.p),where+': nobody left on the train')
  assert(run(s,120,s=>s.run&&s.testing),where+': comes back with empty test trains')
  assert(run(s,500,s=>!s.testing&&s.trains.some(t=>t.phase!=='station'&&t.seats.some(x=>x.p))),where+': then guests ride again')
  assert(s.downtime.length>=1&&s.shiftReport.evacuations.length===1,where+': in the report')
 }
 // What the operator is refused.
 {
  const s=stop('lift','operator');s.op.x=charger.spot.x;s.op.z=charger.spot.z
  assert(!s.evac&&!s.evacNear('op'),'no pack before there is an evacuation')
  assert(!s.phoneList.some(q=>q.id==='evac')||s.stranded.length,'only for stranded riders')
  assert(!s.phone('evac'),'not before maintenance has looked at it')
  assert(run(s,60,s=>s.activeFaults.some(f=>f.verdict)),'the verdict')
  assert(s.phone('evac'));assert(!s.phone('evac'),'asked once');assert(run(s,20,s=>s.evac?.ok),'approved')
  assert(s.evacBlock(2),'no row opens with the panel powered')
  if(!s.stationEmpty){s.press('ack');key(s,'mode','manual');s.press('platformExtend');run(s,8);s.press('unlockAll');assert(run(s,60,s=>s.stationEmpty))}
  s.press('estop');s.turn('panelPower',false);assert(!s.keyOut,'off, but still in the switch');assert(s.takeKey('panelPower')&&s.keyOut)
  assert(!s.phone('count'),'nobody counted yet')
  assert(/Lock out first/.test(s.evacUse('op')),'not before the booth is locked out');locking(s,'booth','op',true)
  assert.equal(s.evacUse('op'),null,'pack off its charger')
  assert(run(s,90,s=>s.evac.strap&&s.evac.board&&s.evacLocked))
  assert(!key(s,'panelPower',true)&&!s.desk.keys.panelPower&&!s.desk.power&&/pocket/.test(s.notice.text),'the key stays out while people are on the track')
  const go=r=>{const q=s.packSpot(s.evacTrain,r,1);s.op.x=q.x;s.op.y=q.y;s.op.z=q.z}
  go(2);assert.equal(s.evacUse('op'),null,'plugged in')
  s.evacUse('op');run(s,.4);s.evacUse('op',false);run(s,.2);assert.equal(s.evac.rows[2],'on','a tap on RELEASE opens nothing')
  s.evacUse('op');run(s,2);s.evacUse('op',false);assert.equal(s.evac.rows[2],'open','held: the row lets go')
  const t=s.evacTrain;assert(t.seats.every((x,k)=>x.lock===(k<14)),'that row and no other')
  // The rows left in the other order than usual: it still works to the end.
  const off=r=>{assert(run(s,120,s=>s.evac.rows[r]==='off'),'row '+(r+1)+' is out');assert.equal(s.evacUse('op'),null,'unplugged')}
  off(2)
  for(const r of [0,1]){go(r);assert.equal(s.evacUse('op'),null,'row '+(r+1)+' plugged in');assert(s.evacBlock(r)==null);s.evacUse('op');run(s,2);s.evacUse('op',false);off(r)}
  assert(run(s,150,s=>s.evac.out===s.evac.n),'everybody down');assert(s.phone('count')&&s.evac.counted&&!s.conduct.some(c=>c.code==='earlyCount'))
  s.op.x=charger.spot.x;s.op.y=T.P;s.op.z=charger.spot.z;assert.equal(s.evacUse('op'),null,'pack hung up')
  assert(run(s,150,s=>!s.evac),'every other lock off again');s.op.x=station.console.x;s.op.z=station.console.z
  assert(s.lockedOut('op','booth')&&s.lockout.room.on);locking(s,'booth','op',false)
  key(s,'panelPower',true);s.press('estop');run(s,.5);s.press('estopReset');run(s,.5);s.press('ack');key(s,'mode','auto')
  assert(run(s,60,s=>!s.activeFaults.length));s.press('ack');run(s,.5);assert(s.press('rideStart')&&s.run&&s.testing,'back up, empty trains first')
 }
 // A short fault is no evacuation.
 {const s=newShift({role:'operator',hour:12,crowd:1.2,seed:5});run(s,60);s.breakdown('floor');run(s,5);assert(!s.phoneList.some(q=>q.id==='evac')&&!s.askEvac())}
 console.log('iron menace evacuations ok')
}
// ---- The operator's day: microphone, phone, opening checks, log.
{
 // An attendant takes the ride over powered up, with both trains on and the
 // crew's own checks still to do.
 const s=newShift({role:'attendant',hour:9.5,crowd:1,seed:8})
 assert(s.opening&&!s.opened&&s.testing&&s.desk.power&&s.waiting&&!s.opening.full,'the crew has its part of the opening left')
 s.handover('operator')
 assert(s.testEstops()&&!s.testEstops(),'the wall E-stops, once');assert(run(s,30,s=>!s.estopTest))
 assert.deepEqual(s.opening.estopsLeft,['desk']);s.press('estop');run(s,.5);s.press('estop');run(s,.2);assert(s.opening.estops)
 assert(s.announce()&&s.opening.pa&&s.pa.text);assert(!s.announce('nothing'))
 assert(!s.phone('count')&&!s.phone('evac'),'only the calls that make sense')
 const r=s.shiftReport;assert(r.riders===0&&r.up>=0&&r.up<=1&&r.pa===1)
 const q=newShift({role:'staff',hour:9.5,crowd:1,seed:8});assert(run(q,1100,s=>s.opening?.done&&s.riders>20),'the crew opens the ride by itself')
 assert.equal(q.shiftReport.hourly.reduce((n,h)=>n+h.riders,0),q.riders,'the hourly counts add up')
 console.log('iron menace operator day ok')
}
// ---- Career: the posts follow the other rides on the shared path, and a
// post comes free between trains with the train home and empty.
{
 await import('./rides/index.js')
 const C=await import('./engine/career.js')
 assert.deepEqual(C.path.slice(-12),['im.att','im.op','hy.att','hy.op','et.att','et.op','jd.att','jd.op','su.att','su.op','ka.att','ka.op'])
 assert.equal(C.rideOf('im.op').page,'IronMenace.html')
 const s=newShift({role:'staff',hour:13,crowd:1.4,seed:3})
 assert(run(s,900,s=>s.cycles>=3&&s.postFree),'the post comes free with the train home and empty')
 s.handover('attendant');assert(s.crews[0].player&&s.playerCrew===0)
 s.handover('operator');assert(!s.crews[0].player&&s.playerCrew===-1)
 console.log('iron menace career ok')
}
