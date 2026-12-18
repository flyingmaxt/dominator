import {Simulator,inspect,checkOrder} from './rides/dominator/sim.js'
import assert from 'node:assert/strict'
const frames=[24,30,60,120,144]
function reach(s,p){
 for(let i=0;i<2400&&s.phase!==p;i++)s.tick(1/24)
 assert.equal(s.phase,p)
}
for(let n=9;n<=12;n++){
 let route=inspect(n),last=0
 for(let t=0;t<=route.duration;t+=.008){
  let p=route.at(t)
  if(p.checked>last){assert.equal(p.seat,last);assert(p.reach>.53);last++}
  assert(Math.max(Math.abs(p.x),Math.abs(p.z))>2.25)
 }
 assert.equal(last,n)
}
for(let drop of [false,true]){
 let peaks=[]
 for(let fps of frames){
  const s=new Simulator(drop);s.auto=true;s.group=fps===24?9:12
  for(let i=0;i<fps*115&&s.cycles===0;i++)s.tick(1/fps)
  assert.equal(s.riders,s.group);assert.equal(s.cycles,1);assert.equal(s.height,0);assert(s.done)
  assert(Math.abs(s.peak/.3048-(drop?175:160))<.1)
  assert(Math.abs(s.topSpeed*2.23694-(drop?40:50))<1)
  peaks.push(s.peak)
 }
 assert(Math.max(...peaks)-Math.min(...peaks)<.0001)
 const s=new Simulator(drop)
 assert.equal(s.action('fill'),false);assert.equal(s.action('boost'),false)
 for(let k of ['load','gates','bars','walk']){
  assert.equal(s.next,k);s.action(k==='walk'?'check':k)
  if(k==='walk'){s.tick(s.route.duration-1.1);assert.equal(s.checked,12);assert(!s.crewClear);assert.equal(s.action('fill'),false)}
  reach(s,'idle')
 }
 assert(s.crewClear);s.action('bars');reach(s,'idle');assert(!s.crewClear);assert.equal(s.checked,0)
 s.action('bars');reach(s,'idle');s.action('check');reach(s,'idle')
 s.action('fill');reach(s,'armed');s.tick(.89,true);s.tick(.12,false);assert.equal(s.hold,0)
 let vent=new Simulator(drop);Object.assign(vent,s);vent.action('dump');vent.tick(10);assert(vent.done);assert.equal(vent.cycles,0)
 s.tick(1.02,true);reach(s,drop?'lift':'flight')
 let times=0
 while(!s.done){
  let z=new Simulator(drop);Object.assign(z,s);z.action('stop');assert(!z.action('reset'));z.tick(22)
  assert.equal(z.cycles,0);assert.equal(z.height,0);assert(z.action('reset'));assert.equal(z.next,'bars')
  s.tick(.1);times++
 }
 console.log(drop?'Turbo Drop':'Space Shot',s.peak/.3048,s.topSpeed*2.23694,s.peakG,s.lowG,'G, aborts',times)
 for(let k of ['bars','gates','load']){assert.equal(s.next,k);s.action(k);reach(s,'idle')}
 assert.equal(s.count,0);assert.equal(s.next,'load')
}
let both=[new Simulator(),new Simulator(true)]
both.forEach(s=>s.auto=true)
for(let i=0;i<3800;i++)both.forEach(s=>s.tick(.1))
console.log('Simultaneous runs per side',both.map(s=>s.cycles))
assert(both.every(s=>s.cycles>=3))
for(const drop of [false,true]){
 for(let t of [1,8,19.6,23,27,35,44,52,55,58,66,81,90,100]){
  let s=new Simulator(drop)
  s.auto=true;s.tick(t);s.action('stop');s.tick(30)
  assert.equal(s.height,0);assert.equal(s.phase,'idle');assert(s.stop)
  let cycles=s.cycles;assert(s.action('reset'));s.auto=true;s.tick(135)
  assert(s.cycles>cycles)
 }
}
console.log('E-stop and reset recovery passed across both cycles.')
const {rows,layout,Walker,open,booth,route}=await import('./rides/dominator/platform.js')
assert.deepEqual(rows,[4,2,4,2])
for(const p of [booth,...layout.map(i=>i.goal)])for(const q of [booth,...layout.map(i=>i.goal)])assert(route(p,q).length)
for(let drop of [false,true]){
 const s=new Simulator(drop)
 for(let key of ['off','maint','run']){assert(s.action('power'));assert.equal(s.key,key);if(key!=='run')assert.equal(s.action('load'),false)}
 s.group=drop?9:12
 for(let k of ['load','gates','bars']){assert(s.action(k));reach(s,'idle')}
 assert(!s.action('power'));assert(s.action('walk'))
 let w=s.walker
 function travel(i){
  w.to(i);s.tick(.55)
  for(let j=0;j<700&&w.path.length;j++){w.update(1/60,s);assert(open(w.x,w.z))}
  assert.equal(w.path.length,0)
  for(let j=0;j<60;j++)w.update(1/60,s)
 }
 for(const i of [0,1,3,2,4,5,6,7,8,9,10,11]){
  travel(i)
  assert(!s.enter());assert.equal(w.target,i)
  w.start(i,s);w.update(.3,s);w.cancel();assert(!s.verified[i])
  w.start(i,s);for(let j=0;j<64;j++)w.update(1/60,s)
  assert(s.verified[i]);assert(!s.action('fill'));assert(!s.action('boost'))
 }
 assert.equal(s.checked,12);assert(!s.crewClear)
 travel(-1);assert(s.enter());assert(s.crewClear);assert.equal(s.staffGate,1);assert(!s.action('fill'));s.tick(.6);assert.equal(s.staffGate,0)
 assert(s.action('fill'));reach(s,'armed');s.tick(1.08,true);reach(s,'idle');assert.equal(s.cycles,1)
 assert(s.action('bars'));reach(s,'idle');s.action('gates');reach(s,'idle');assert.equal(s.exit,1);assert.equal(s.entrance,0)
 s.action('load');reach(s,'idle');assert.equal(s.exit,0);assert.equal(s.entrance,1)
 console.log('Physical checks and booth return passed',drop?'green':'red')
}

// Keep the same body throughout approach, platform work, return and launch.
const {inReach,homePose}=await import('./rides/dominator/platform.js')
for(const drop of [false,true]){
 const s=new Simulator(drop)
 const body=new Walker()
 assert(inReach(body))
 const move=(seconds)=>{
  for(let j=0;j<seconds*90;j++){
   body.update(1/90,s)
   if(body.z<5.58&&!s.walker&&s.canWalk)s.walk(body)
   if(body.inside&&s.walker)s.enter()
   s.tick(1/90)
   assert(open(body.x,body.z))
  }
 }
 for(let k of ['load','gates','bars']){assert(s.action(k));reach(s,'idle')}
 body.keys.add('KeyA');move(.79);body.keys.clear()
 assert(!inReach(body))
 body.keys.add('KeyW');move(1.39);body.keys.clear()
 assert.equal(s.walker,body);assert(!s.action('boost'))
 for(let i=0;i<12;i++){
  body.to(i);move(3.5);assert.equal(body.target,i)
  body.start(i,s);move(1);assert(s.verified[i])
 }
 body.to(-1);move(6)
 assert.equal(s.walker,null);assert.equal(s.staffGate,0)
 assert(inReach(body));assert(Math.cos(body.yaw-homePose.yaw)>.999);assert(s.action('fill'))
 reach(s,'armed');s.tick(1.1,true)
 body.keys.add('KeyA');move(.79);body.keys.clear()
 body.keys.add('KeyW');move(1.5);body.keys.clear()
 assert(body.z>=5.58);assert(!s.walker)
 body.to(-1);move(3);assert(inReach(body))
 reach(s,'idle');assert.equal(s.cycles,1)
 console.log('Continuous booth walk and launch passed',drop?'green':'red')
}

import {readInputs,correction,planBoarding} from './rides/dominator/boarding.js'
import {Shift} from './rides/dominator/shift.js'
import {viewSpot,inView,seen} from './rides/dominator/riders.js'
import {restricted,inPen as penned,crewRoute,crewOpen,pos} from './rides/dominator/platform.js'
// Put the test attendant at their panel in the safe zone, or at a gate.
const toPanel=(m,b)=>Object.assign(b,{x:m.zone.stand.x,z:m.zone.stand.z,path:[]})
const toLoad=(m,b)=>Object.assign(b,{x:m.post.x,z:m.post.z,path:[]})
const toExit=(m,b)=>Object.assign(b,{x:m.zone.exit.x,z:m.zone.exit.z,path:[]})
function walkTo(m,b,spot){b.go(spot);for(let j=0;j<1200&&b.path.length;j++)b.update(.01,m);return Math.hypot(b.x-spot.x,b.z-spot.z)<.05}
import {measure,fitGesture} from './rides/dominator/inspection.js'
function until(s,condition){
 for(let i=0;i<2400&&!condition();i++)s.tick(.1)
 assert(condition(),JSON.stringify([s.role,s.task,s.phase,s.hint,s.gate,s.checked,s.cycle]))
}
for(const drop of [false,true]){
 const b=Object.assign(new Walker(),{drop}),m=new Shift(drop,()=>{},'attendant')
 toPanel(m,b);m.body=b;m.group=9
 assert(penned(b,drop)&&!restricted(b))
 assert(!m.action('load'));assert(!m.action('stop'));assert(!m.setKey('off'))
 until(m,()=>m.task==='release')
 // LOAD GATE is unlocked at the panel; the gate itself is worked beside it.
 toLoad(m,b);assert(!m.action('magnet'))
 toPanel(m,b);assert(!m.action('swing'));assert(m.action('magnet'));assert(!m.action('swing'))
 assert(walkTo(m,b,m.post));assert(m.action('swing'))
 m.tick(.7);m.pushing=false;const g=m.gate;assert(g>0&&g<1);m.tick(2);assert.equal(m.gate,g)
 assert(!m.action('magnet'));assert(m.action('swing'))
 until(m,()=>m.task==='close');assert(!m.action('bars'))
 assert(m.action('swing'));m.tick(2);assert(!m.magnet);assert.equal(m.gate,0)
 assert.equal(m.task,'latch');assert(!m.action('magnet'))
 assert(walkTo(m,b,m.zone.stand));assert(m.action('magnet'));until(m,()=>m.task==='lower')
 // A normal load needs no closed fist: the booth locks once the load gate
 // shows locked, and the attendant has no lock signal to give.
 assert(!m.relock);assert(!m.action('hand'));until(m,()=>m.task==='inspect')
 assert(!m.feed.some(f=>/closed fist: LOCK RESTRAINTS/.test(f.text)))
 toLoad(m,b)
 assert(!m.action('signal'));assert(!m.verify(1))
 assert(m.bankSeats.slice(0,9).some(b=>b.miss))
 assert(m.bankSeats.slice(9).every(b=>b.bar===0&&b.belt===0))
 assert(m.bankSeats.every(b=>!b.waiting))
 assert(m.bankSeats.slice(0,9).every(b=>!b.miss?b.bar===1&&b.belt===1:b.belt===0))
 for(let i=0;i<12;i++){
  b.to(i);for(let j=0;j<550;j++)b.update(.01,m)
  assert.equal(b.target,i);assert(!m.verify(i))
  const slot=m.bankSeats[i]
  assert.equal(readInputs(m.bankSeats)[i],slot.bar===1?'VERIFY':'NO VERIFY')
  if(slot.bar<1){
   assert(!m.beginPull(i,'belt'));assert(m.beginPull(i,'bar'))
   assert.equal(m.pull.fix,'lower');m.tension(.78);assert(!m.endPull())
   assert(m.beginPull(i,'bar'));m.tension(1);assert(m.endPull())
   assert.equal(readInputs(m.bankSeats)[i],'VERIFY')
   assert.equal(m.checks[i],0);assert(!m.verified[i])
  }
  if(slot.belt<1){
   assert(!m.beginPull(i,'bar'));assert(m.beginPull(i,'belt'))
   assert.equal(m.pull.fix,'buckle');m.tension(1,.7);assert(!m.endPull())
   assert(m.beginPull(i,'belt'));m.tension(1);assert(!m.endPull(true))
   assert(m.beginPull(i,'belt'));m.tension(1);assert(m.endPull())
   assert(!correction(slot));assert(!m.verified[i]);assert.equal(m.checks[i],0)
  }
  let parts=i%2?['bar','belt']:['belt','bar']
  for(const part of parts){
   assert(m.beginPull(i,part))
   m.tension(measure(part,0,part==='bar'?90:-90,600).amount)
   assert(!m.endPull());assert(!m.verified[i])
   assert(m.beginPull(i,part));m.tension(.37);assert(!m.endPull())
   assert(m.beginPull(i,part));m.tension(1);assert(!m.endPull(true))
   assert(m.beginPull(i,part))
   assert(!m.beginPull(i,part));m.tension(measure(part,0,part==='bar'?-100:100,600).amount)
   assert(!m.verified[i]);assert(m.endPull())
   assert(!m.beginPull(i,part))
   if(part===parts[0]){assert(!m.verified[i]);assert.equal(m.checked,i);assert(!m.action('signal'))}
  }

  assert(m.verified[i]);assert(!m.verify(i))
 }
 assert(!m.action('signal'));assert(!m.secured)
 // Back out through the crew gate to the panel, then hold ENABLE.
 assert(walkTo(m,b,m.zone.stand));assert(penned(b,drop))
 assert(m.action('signal'));m.tick(.05);assert(m.clearHeld);assert(m.secured);assert(!m.action('boost'))
 assert(m.inOperation)
 // Nobody steps back into the restricted area while the ride operates.
 b.yaw=-m.zone.side*Math.PI/2;b.keys.clear();b.keys.add('KeyW')
 Object.assign(b,pos(m.zone.side,m.zone.gate.u,5.2));for(let j=0;j<200;j++)b.update(.01,m)
 b.keys.clear();assert(!restricted(b));assert(b.barred!=null)
 toPanel(m,b)
 // Letting go of ENABLE drops the PLC input; holding again restores it.
 m.action('signalUp');m.tick(.05);assert(!m.clearHeld);assert(!m.secured)
 assert(m.action('signal'));m.tick(.05);assert(m.clearHeld)
 m.tick(4);assert.equal(m.phase,'idle')
 assert(m.action('hand'))
 until(m,()=>m.cycles===1);until(m,()=>m.phase==='idle'&&m.done&&!m.bar)
 assert(!m.clearHeld)
 // Unloading: unlock UNLOAD GATE at the panel, open it, close it, lock it.
 assert.equal(m.task,'unlockExit');assert.equal(m.exit,0);assert(m.exitMagnet)
 assert(!m.action('swing'));assert(m.action('exitMagnet'));assert(!m.exitMagnet)
 assert.equal(m.task,'openExit');m.tick(5);assert.equal(m.count,9)
 assert(walkTo(m,b,m.zone.exit));assert(m.action('swing'));until(m,()=>m.exitGate===1)
 until(m,()=>m.task==='closeExit');assert.equal(m.count,0)
 assert(m.action('swing'));until(m,()=>m.exitGate===0)
 assert.equal(m.task,'lockExit');m.tick(3);assert.equal(m.phase,'resetting')
 assert(walkTo(m,b,m.zone.stand));assert(m.action('exitMagnet'))
 until(m,()=>!m.called)
 assert(m.bankSeats.every(b=>!b.bar&&!b.belt));assert.equal(m.riders,9);assert(m.checks.every(v=>v===0))
 const other=new Shift(drop,()=>{},'staff')
 until(other,()=>other.cycles===1)
 console.log('Role separation, manual gate and second crew passed',drop?'green':'red')
}

for(const drop of [true,false]){
 const s=new Shift(drop),w=new Walker()
 s.autoBoard=s.autoCheck=s.autoExit=true
 w.keys.add('KeyW')
 for(let i=0;i<220;i++)w.update(.01,s)
 assert(w.inside)
 // The attendant's safe zone has its own gate: no way out through the fence,
 // the load gate or the unload gate, and no way into the booth.
 const a=new Shift(drop,()=>{},'attendant'),body=Object.assign(new Walker(),{drop,x:a.zone.stand.x,z:a.zone.stand.z,yaw:0})
 a.body=body;body.keys.add('KeyW')
 for(let i=0;i<360;i++)body.update(.01,a)
 assert(penned(body,drop))
 body.keys.clear();body.keys.add('KeyS')
 for(let i=0;i<360;i++)body.update(.01,a)
 assert(penned(body,drop))
 const path=crewRoute(a.zone.stand,a.post,drop)
 assert(path.length)
 // Every step of the route is open ground, so it leaves through the crew gate.
 ;[a.zone.stand,...path].forEach((p,k,all)=>{const q=all[k+1];if(q)for(let t=0;t<=1;t+=.02)assert(crewOpen(p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t,drop))})
 // The crew's restraint check starts at the nearest seat on their own side
 // and walks round the car, never through it.
 const check=inspect(12,[a.zone.inner.x,a.zone.inner.z],a.zone.side,null,a.zone.dir),order=[]
 for(let t=0;t<check.duration;t+=.02){const p=check.at(t);assert(!(Math.abs(p.x)<2.5&&Math.abs(p.z)<2.25));if(p.seat>=0&&p.seat!==order.at(-1))order.push(p.seat)}
 assert.deepEqual(order,checkOrder(a.zone.side,a.zone.dir))
 const near=k=>Math.hypot(layout[k].x-a.zone.inner.x,layout[k].z-a.zone.inner.z)
 assert(layout.every((_,k)=>near(order[0])<=near(k)+1e-9))
 console.log('Shift boundaries passed',drop?'green':'red')
}

import {Line,paths,spacing,limit} from './rides/dominator/queue.js'
import {gateFraction} from './rides/dominator/drag.js'
const arc=Array.from({length:49},(_,i)=>({x:652-132*(i/48)**2,y:496-185*Math.sin(i/48*Math.PI*.5)}))
for(let i=0;i<=48;i++)for(let j=0;j<=48;j++){
 const f=gateFraction(arc,i/48,arc[j].x-arc[i].x,arc[j].y-arc[i].y)
 assert(Math.abs(f-j/48)<.06)
}
for(const drop of [false,true]){
 const s=new Shift(drop,()=>{},'attendant')
 const body=s.body=Object.assign(new Walker(),{drop})
 toLoad(s,body)
 assert.equal(s.line.people.length,0)
 assert(!s.grab())
 toPanel(s,body);s.tick(2);assert(s.action('magnet'));assert(!s.grab());toLoad(s,body);assert(s.grab())
 s.tick(.7);assert.equal(s.gate,0)
 assert(s.moveGate(.7));s.tick(.25);assert.equal(s.gate,.7)
 assert(s.moveGate(.33));s.gripping=false;s.tick(1)
 assert.equal(s.gate,.33);assert(!s.moveGate(.8))
 assert(s.grab());assert(s.moveGate(1));s.gripping=false;s.tick(1)
 assert.equal(s.task,'waiting')
 assert.equal(s.count,0);assert(!s.action('magnet'))
 assert(s.grab());s.moveGate(0);s.gripping=false
 assert.equal(s.task,'open')
 until(s,()=>s.line.ready(s.group))
 const first=s.line.people.slice(0,12)
 assert(s.grab());s.moveGate(1);s.tick(.2);assert.equal(s.count,0)
 s.gripping=false;s.tick(.1);assert.equal(s.phase,'boarding');assert(!s.grab())
 assert.deepEqual(s.passengers,first)
 until(s,()=>s.task==='close');assert(s.grab());s.moveGate(.08);s.gripping=false
 assert(!s.action('magnet'));assert(s.grab());s.moveGate(.85);s.moveGate(0);s.gripping=false
 toPanel(s,body);assert(s.action('magnet'));toLoad(s,body);assert(!s.grab())
 assert.equal(s.line.people[0].id,12)
 const line=new Line(drop),path=paths[Number(drop)]
 let seen=new Map(),travelled=0
 for(let frame=0;frame<5400;frame++){
  line.update(1/30,null,12)
  let ahead=-spacing
  for(const person of line.people){
   assert(person.d>=ahead+spacing-.0001);ahead=person.d
   const before=seen.get(person.id)??path.total
   assert(person.d<=before&&before-person.d<.061)
   const point=path.at(person.d)
   assert(Number.isFinite(point.heading))
   if(person.id===0)travelled+=before-person.d
   seen.set(person.id,person.d)
  }
 }
 assert(line.people.length<=limit&&line.ready(12))
 assert(Math.abs(travelled-path.total)<.001)
 console.log('Mouse reversal, latch, arrivals and line spacing passed',drop?'green':'red',travelled.toFixed(1),'metres')
}

// Sample the very same rail segments and posts that the scene builder places.
import {site} from './rides/dominator/site.js'
import * as T from 'three'
{
 const rails=[],posts=[]
 const empty=()=>new T.Object3D()
 function group(p,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);p.add(g);return g
 }
 site(new T.Group(),{box:empty,group,face:empty,textMat:empty,mesh:empty,pad:empty,ball:empty,rand:Math.random,shade:empty,decal:empty,roofs:new T.Group(),
  cyl(p,c,x,y,z,r,h){
   if(h===2.98)posts.push(p.localToWorld(new T.Vector3(x,y,z)))
   return empty()
  },
  rod(p,c,r,a,b){
   if(r===.034&&a[1]===.834)rails.push([a,b])
   return empty()
  }
 })
 for(const path of paths){
  for(let d=0;d<path.total;d+=.05){
   const {x,z}=path.at(d)
   for(const q of posts)assert(Math.hypot(x-q.x,z-q.z)>.43)
   for(const [[x0,,z0],[x1,,z1]] of rails){
    const dx=x1-x0,dz=z1-z0
    const t=Math.min(1,Math.max(0,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz)))
    assert(Math.hypot(x-x0-t*dx,z-z0-t*dz)>.43)
   }
  }
 }
 for(const p of posts){
  assert(Math.hypot(p.x-10.26,p.z+1.04)>1.78)
  assert(Math.hypot(p.x+6.36,p.z+4.94)>1.78)
 }
 console.log('Both queue paths clear the rails and posts. Both gate arcs clear the canopies.')
}

assert(!planBoarding(12,false,()=>.93).some(b=>b.miss))
assert.deepEqual(planBoarding(12,true,()=>0).slice(0,2).map(b=>b.miss),['bar','belt'])
console.log('Guest closures, missed harnesses, buckling, PLC switches, tug checks and independent WEIGH/FILL passed.')

for(const height of [85,132,228]){
 const path={x:3,y:-height}
 assert.equal(fitGesture('buckle',4,-height*.92,path).amount,1)
 assert.equal(fitGesture('buckle',0,height,path).amount,0)
 assert(fitGesture('buckle',50,-height,path).side>.28)
 assert.equal(fitGesture('lower',0,-height,{x:0,y:height}).amount,0)
 assert.equal(fitGesture('lower',0,height,{x:0,y:height}).amount,1)
}

// Free booth operation, including commands attempted out of sequence.
import {inhibit,touchKey,maint,CAR,inputs,allProven,provenCount,lampState,stationStatus} from './rides/dominator/console.js'
import {raise,find,settle} from './rides/dominator/faults.js'
import {regions,screenKey} from './rides/dominator/terminal.js'
const desk=s=>({
 cmd:k=>assert(s.action(k),[k,s.phase,s.task,s.notice].join(' ')),
 no:(k,re)=>{assert(!s.action(k),k+' should be held');if(re)assert.match(s.notice,re)},
 // With the optional legacy guard, lift it when down, then weigh.
 weigh(){if(s.guardWeigh&&!s.cover.weigh)assert(s.action('weigh'));assert(s.action('weigh'),s.notice);until(s,()=>s.phase==='weighed')},
 launch(){assert(s.action('fill'),s.notice);reach(s,'armed');s.tick(1.1,true);until(s,()=>s.done&&s.phase==='idle')}
})

// Six Flags style booth: the crew boards and checks on its own. The operator runs the panel.
for(const drop of [false,true]){
 const s=new Shift(drop);s.faultRate=0
 const {cmd,no,weigh}=desk(s)
 assert(!s.walk());assert(!s.action('magnet'));assert(!s.action('gates'))
 until(s,()=>s.task==='lower')
 assert(s.count>0&&s.magnet&&!s.gate&&s.called)
 no('fill',/WEIGH REQUIRED/)
 s.guardWeigh=true
 // Lifting the guard is not a press: the button under it never registers.
 cmd('weigh');assert(s.cover.weigh);assert.equal(s.lastCommand,'lift-weigh');no('weigh',/RESTRAINT/)
 cmd('bars');until(s,()=>s.phase==='checking');assert(!s.action('signal'))
 until(s,()=>s.crewClear);assert(s.verified.every(Boolean));assert(s.secured)
 // The all-clear reaches the booth as a PLC input from the attendant's pushbutton.
 assert(inputs(s).find(r=>r[1]==='ENABLE PB')[2]);assert(allProven(s));assert.equal(provenCount(s),12)
 weigh();assert(s.weightValid);assert(s.mass>CAR);assert.equal(s.cells.length,4)
 no('bars',/CYCLE ACTIVE/)
 cmd('fill');reach(s,'armed');assert(s.ready)
 assert(!s.action('boost'))
 const seen=new Set();let refill=null
 // Read the turbo tank on the exact step the drop fires, not up to 0.1 s into the fall.
 const mode=s.mode;s.mode=function(k){if(k==='bounce'&&!refill)refill=[this.summitTank,this.tank,this.targetTank];return mode.call(this,k)}
 s.tick(1.1,true)
 until(s,()=>{seen.add(s.phase);return s.done&&s.phase==='idle'})
 delete s.mode
 if(drop){
  // Turbo Drop: the turbo tank feeds the slow lift, then refills under the top brake before the drop.
  assert(seen.has('lift')&&seen.has('summit'));assert(refill[0]<refill[2]*.5);assert(refill[1]>refill[2]*.9)
 }else assert(!seen.has('summit'))
 assert.equal(s.cycles,1)
 // Residual air holding the car off its home switch.
 s.height=.028;raise(s,'home');no('bars',/NOT HOME/);cmd('return');until(s,()=>!find(s,'home')&&s.phase==='idle');assert.equal(s.height,0)
 cmd('bars');until(s,()=>s.cycles===1&&s.task==='lower'&&s.count>0)
 assert(s.riders>0)
 console.log('Independent crew, guarded weigh and full cycle passed',drop?'green':'red')
}

// Booth E-stop during boarding, interrupted checks, Operator Down, reseat and unload.
for(const drop of [true,false]){
 const s=new Shift(drop);s.faultRate=0
 const {cmd,no,weigh}=desk(s)
 until(s,()=>s.gate>0)
 s.tick(1);cmd('stop');const angle=s.entrance;s.tick(3)
 assert.equal(s.entrance,angle);no('boost');no('reset',/E-STOP PRESSED/);cmd('stop');cmd('reset')
 until(s,()=>s.task==='lower');cmd('bars');until(s,()=>s.phase==='checking')
 s.tick(6);cmd('stop');reach(s,'idle');cmd('stop');cmd('reset')
 // The crew restarts its own check after the stop. Nobody has to ask.
 assert(!s.crewClear);until(s,()=>s.crewClear)
 weigh();cmd('fill');reach(s,'armed')
 cmd('return');assert.equal(s.phase,'lower');no('bars')
 until(s,()=>s.phase==='idle'&&s.tank===0&&s.height===0)
 assert(!s.done);assert.equal(s.cycles,0)
 // Released before a ride: riders stay seated and the crew rechecks after relock.
 const aboard=s.count
 cmd('bars');until(s,()=>s.bar===0&&s.phase==='idle');s.tick(3);assert.equal(s.count,aboard)
 until(s,()=>s.task==='lower');cmd('bars');until(s,()=>s.crewClear)
 // With the ride down for wind, a release means the crew unloads.
 raise(s,'wind');cmd('bars');until(s,()=>s.count===0)
 settle(s,'wind');cmd('fault');assert(!find(s,'wind'))
 until(s,()=>s.task==='lower');assert.equal(s.cycles,0)
 console.log('Stops, crew rechecks, Operator Down, reseat and unload passed',drop?'green':'red')
}

// Plant faults forced on: symptoms hold the panel until the cause is cleared.
for(const drop of [false,true]){
 const s=new Shift(drop);s.faultRate=0
 const {cmd,no}=desk(s)
 for(let p=0;p<6;p++){s.page=p;for(const k of regions(s))assert.equal(screenKey(s,k.x+k.w/2,k.y+k.h/2)?.id,k.id)}
 // Control power cycle: the PLC boots before it accepts anything.
 cmd('power');assert(!s.power);no('bars',/POWER OFF/);cmd('power');assert(s.power);no('bars',/PLC STARTING/);s.tick(4)
 cmd('lamp');assert(s.lampUntil>s.time)
 s.guardWeigh=true;cmd('weigh');assert(s.cover.weigh);s.tick(7);assert(!s.cover.weigh)
 until(s,()=>s.gate>0);no('mode')
 until(s,()=>s.task==='lower');no('mode',/OCCUPIED/)
 // A bar short of minimum closed. It ratchets, so the crew pushes it down on their check.
 const seat=3
 cmd('bars');until(s,()=>s.bar===1&&s.phase==='idle')
 raise(s,'prox',{seat,cause:'harness'});assert(find(s,'prox',seat));assert.match(inhibit(s,'weigh'),/NOT CLOSED/)
 until(s,()=>s.crewClear);assert(!find(s,'prox',seat));assert(!inhibit(s,'weigh'))
 // Entry gate lock not proven. The attendant sees the lock light out and re-latches.
 raise(s,'gate');assert.match(inhibit(s,'weigh'),/GATE/)
 // With guests aboard the crew unlocks LOAD GATE at the panel, pulls the gate shut and locks it again.
 until(s,()=>!find(s,'gate')&&s.crewClear);assert(!inhibit(s,'weigh'))
 // A dragging lock pawl. Releasing lifts every pawl, the riders stay seated, relock proves it.
 raise(s,'pawl',{seat:7,cause:'sticky'});assert.match(inhibit(s,'weigh'),/SEAT 08 PAWL/);assert.equal(provenCount(s),11)
 cmd('bars');until(s,()=>s.bar===0&&s.phase==='idle');assert(!find(s,'pawl'))
 until(s,()=>s.task==='lower');cmd('bars');until(s,()=>s.crewClear);assert(!inhibit(s,'weigh'))
 // Compressor overload resets only once the motor cools.
 const c=s.comps[0];c.ovl=true;c.run=false;c.temp=252;raise(s,'comp',{unit:0,seat:0})
 touchKey(s,'ack');assert(s.faults.every(f=>f.acked))
 touchKey(s,'compReset');assert(c.ovl)
 s.tick(30);touchKey(s,'compReset');assert(!c.ovl);cmd('fault');assert(!find(s,'comp'))
 // High wind holds dispatch until it drops for 20 seconds.
 s.faultRate=1;s.faultCool=1e9;s.windBase=40;s.windFront=null;s.tick(5);assert(find(s,'wind'))
 s.windBase=4;s.tick(25);s.faultRate=0;cmd('fault');assert(!find(s,'wind'))
 assert.equal(s.faults.length,0)
 console.log('Closed switch, gate, pawl, compressor and wind faults passed',drop?'green':'red')
}

// Maintenance: tech repair, valve test, keyed reset, jog and empty test cycles before RUN.
for(const drop of [false,true]){
 const s=new Shift(drop);s.faultRate=0
 const {cmd,no,weigh,launch}=desk(s)
 if(!drop){raise(s,'valve');s.tick(12);assert.equal(s.count,0);assert(!s.called)}
 else raise(s,'weigh',{cell:2,cause:'cell'})
 cmd('fault');assert(s.faults.length===1)
 no('mreset',/MAINT KEY/)
 // The booth phones maintenance. For bench work the tech has the crew hold the line.
 assert(s.callMaint());until(s,()=>s.tech?.stage==='waiting')
 assert(!s.loadingOpen);until(s,()=>!inhibit(s,'mode'))
 cmd('mode');assert(maint(s));assert.equal(s.group,0)
 until(s,()=>!s.tech)
 assert(s.testRequired>=1)
 s.page=5;for(const k of regions(s))assert.equal(screenKey(s,k.x+k.w/2,k.y+k.h/2)?.id,k.id)
 if(!drop){
  assert(find(s,'valve').repaired);no('mode')
  assert(touchKey(s,'valveTest'));assert(!find(s,'valve').active)
  cmd('fault');assert(find(s,'valve'));cmd('mreset');assert(!find(s,'valve'))
 }else{cmd('fault');assert(!find(s,'weigh'))}
 // Jog the empty car 5 ft and bring it back down.
 assert.equal(touchKey(s,'jogUp'),'')
 cmd('bars');until(s,()=>s.bar===1&&s.phase==='idle');assert(allProven(s))
 assert(touchKey(s,'jogUp'));until(s,()=>Math.abs(s.height-1.524)<.01)
 no('bars');cmd('mdown');until(s,()=>s.phase==='idle'&&s.height===0)
 // Empty test cycles count separately from rides.
 no('mode',/RELEASE RESTRAINTS/)
 const due=s.testRequired
 for(let i=0;i<due;i++){
  if(!s.bar){cmd('bars');until(s,()=>s.bar===1&&s.phase==='idle')}
  weigh();if(i===0)assert(touchKey(s,'lcCal'))
  launch();cmd('bars');until(s,()=>s.bar===0&&s.phase==='idle')
  if(i<due-1)no('mode',/TEST CYCLE/)
 }
 assert.equal(s.testCycles,due);assert.equal(s.testRequired,0);assert.equal(s.cycles,0)
 cmd('mode');assert(!maint(s));until(s,()=>s.count>0)
 console.log('Maintenance repair, jog, keyed reset and test cycles passed',drop?'green':'red')
}

// Exercise the actual PanelView raster with a minimal pixel probe in Node.
import {drawPanel,seatBoxes,width as lcdWidth,height as lcdHeight} from './rides/dominator/terminal.js'
assert.deepEqual([lcdWidth,lcdHeight],[320,240])
for(const drop of [false,true]){
 const s=new Shift(drop)
 const render=()=>{
  const pixels=new Uint32Array(lcdWidth*lcdHeight)
  const desc=drawPanel({
   fillRect(x,y,w,h){
    assert([x,y,w,h].every(Number.isInteger))
    assert(x>=0&&y>=0&&x+w<=lcdWidth&&y+h<=lcdHeight)
    const rgb=parseInt(this.fillStyle.slice(1),16)
    for(let j=y;j<y+h;j++)pixels.fill(rgb,j*lcdWidth+x,j*lcdWidth+x+w)
   }
  },s)
  return {desc,pixels}
 }
 function checkColors(unproven){
  for(const page of [0,2]){
   s.page=page
   const {pixels,desc}=render()
   assert(desc.includes(String(12-unproven.length).padStart(2,'0')+' OF 12'))
   seatBoxes(s).forEach(({x,y},i)=>{
    assert.equal(pixels[(y+3)*lcdWidth+x+3],unproven.includes(i)?0xff0000:0x00ff00,'Seat '+(i+1))
   })
  }
 }
 const all=Array.from({length:12},(_,i)=>i)
 checkColors(all)
 for(const b of s.bankSeats)b.bar=1
 checkColors(all)
 s.bar=1
 // Both hardware signals qualify the seat before crew clearance.
 assert.equal(s.crewClear,false)
 checkColors([])
 for(const i of all){
  for(const [id,cause] of [['prox','sensor'],['pawl','switch']]){
   raise(s,id,{seat:i,cause})
   checkColors([i])
   settle(s,id,i)
   checkColors([])
  }
 }
 for(const key of ['run','maint']){
  s.key=key
  for(let page=0;page<6;page++){
   s.page=page
   render()
   const occupied=new Set()
   for(const k of regions(s)){
    assert(!(k.x%20||k.w%20||k.y%30||k.h%30))
    for(let y=k.y;y<k.y+k.h;y+=30)for(let x=k.x;x<k.x+k.w;x+=20){
     assert(x>=0&&x<320&&y>=0&&y<240)
     assert(!occupied.has(y*320+x));occupied.add(y*320+x)
     assert.equal(screenKey(s,x+19,y+29).id,k.id)
    }
   }
  }
 }
 s.key='off'
 assert(!regions(s).length&&!render().pixels.some(Boolean))
 s.key='run';s.bootUntil=s.time+3.6
 assert(!regions(s).length&&render().desc.includes('TESTING'))
}
console.log('PanelView native pixels, touch cells, power and both restraint contacts on all 12 seats passed.')

// Guest problems. The PLC sees only seat switches and the ENABLE input; the booth
// sees the attendant's hand signals.
import {operatorHint} from './rides/dominator/console.js'
import {proxOK} from './rides/dominator/faults.js'
const twelveGuests=s=>until(s,()=>s.issues.length&&s.phase==='boarding')
for(const drop of [false,true]){
 // A guest who does not fit: the harness stops short, the crew signals RELEASE.
 {
  const s=new Shift(drop);s.faultRate=0;s.forceIssue='fit'
  twelveGuests(s)
  const fit=s.issues.find(i=>i.kind==='fit');fit.marginal=false;s.bankSeats[fit.seat].fitStop=.82
  const group=s.group,removedKg=fit.p.kg
  // The crew locks LOAD GATE at their panel. A normal load needs no closed
  // fist: the booth locks once the gate shows locked.
  until(s,()=>s.task==='lower');assert(inView(s.crewPos,drop));assert(!restricted(s.crewPos))
  s.tick(2);assert(!s.handSignal);assert.equal(s.crew.signal,'');assert.deepEqual(operatorHint(s),['Load gate locked','Turn RESTRAINTS to LOCK.'])
  assert(s.action('bars'));until(s,()=>s.crewSignal==='release')
  assert.notEqual(operatorHint(s)[0],'Attendant signal · RELEASE')
  until(s,()=>seen(s,'release'));assert(inView(s.crewPos,drop));assert.equal(s.crew.signal,'release')
  assert(provenCount(s)<12);assert(!proxOK(s,fit.seat));assert(!inputs(s).find(r=>r[1]==='ENABLE PB')[2])
  assert.match(operatorHint(s)[0],/RELEASE/);assert.match(inhibit(s,'weigh'),/NOT CLOSED/)
  assert.equal(lampState(s,'weigh'),'off')
  assert(s.action('bars'))
  until(s,()=>s.riderStats.removed===1&&s.phase==='idle')
  assert.equal(s.group,group-1);assert.equal(s.count,group-1);assert(!s.riderKg.includes(removedKg)||s.riderKg.length===group-1)
  assert.equal(s.walkoffs.length,1)
  // After the issue the booth waits for the closed fist before locking again.
  assert(s.relock);until(s,()=>s.task==='lower');assert.match(operatorHint(s)[1],/closed fist/i)
  until(s,()=>seen(s,'lock'));assert(inView(s.crewPos,drop));assert.equal(s.crew.signal,'lock');assert.match(operatorHint(s)[0],/LOCK/)
  assert(s.action('bars'));s.tick(.05);assert(!s.relock)
  until(s,()=>s.crewClear);assert(allProven(s));until(s,()=>seen(s,'clear'));assert.equal(s.crew.signal,'clear')
  assert(s.action('weigh'));until(s,()=>s.phase==='weighed')
  assert.equal(s.mass,CAR+s.riderKg.reduce((a,b)=>a+b,0))
 }
 // A phone after the all-clear: the crew signals STOP and the operator cancels with DOWN.
 for(const respond of [true,false]){
  const s=new Shift(drop);s.faultRate=0;s.forceIssue='late'
  twelveGuests(s)
  const late=s.issues.find(i=>i.kind==='late');Object.assign(late,{what:'phone',after:.1,notice:.6});late.p.item='pocket phone'
  until(s,()=>s.task==='lower');assert(!s.handSignal);assert(s.action('bars'))
  until(s,()=>seen(s,'clear'));assert(s.action('weigh'))
  until(s,()=>s.crewSignal==='stop');assert(seen(s,'stop'))
  assert.match(operatorHint(s)[0],/STOP/)
  if(respond){
   assert(s.action('return'));until(s,()=>s.phase==='idle'&&!s.crewSignal)
   // Cancelling drops the PLC's ENABLE latch, so the crew rechecks and signals again.
   assert(!s.crewClear);assert.equal(late.stage,'recheck')
   until(s,()=>s.crewClear);assert.equal(late.stage,'done');assert(!late.p.item);assert(s.binItems.includes('phone'))
   assert.equal(s.riderStats.platformStops,0)
  }else{
   until(s,()=>s.stop);assert(s.platformStop);assert.equal(s.riderStats.missedStops,1)
   assert(find(s,'platformStop'))
  }
 }
 // The attendant player: talk, take a guest off, and STOP.
 {
  const s=new Shift(drop,()=>{},'attendant');s.faultRate=0;s.forceIssue='item'
  const issue={kind:'item',p:{id:5,kg:80,item:'sunglasses'},seat:3,stage:'pending',item:'sunglasses',refuse:true,leaves:true}
  s.issues=[issue];s.passengers=[issue.p];s.body={canReach:i=>i===3,path:[]}
  Object.defineProperty(s,'task',{value:'inspect',configurable:true})
  assert.equal(s.guestPrompt.keys[0],'talk');assert(!s.beginPull(3,'bar'))
  assert(s.action('talk'));assert.equal(issue.stage,'remove');assert.deepEqual(s.guestPrompt.keys,['remove'])
  assert(s.action('remove'));assert.equal(s.crewSignal,'release');assert(!s.action('remove'))
  assert(s.feed.some(f=>f.heard&&/Let me off/.test(f.text)))
  assert(!s.action('stopSignal'))
 }
}
console.log('Guest fit, loose article, phone after all clear, missed STOP and attendant guest actions passed.')
