// Superman on foot: the gates and their locks, every place to walk to and none
// through a fence, the ladder at the lift's drive, and crossing the track by
// hand signal. node superman-gates-tests.mjs [part]
import assert from 'node:assert/strict'
import {newShift} from './rides/superman/shift.js'
import {gates,gateById,sideOf} from './rides/superman/fences.js'
import {lockWork} from './rides/superman/gates.js'
import {step,onLadder} from './rides/superman/walk.js'
import {zones,restricted} from './rides/superman/defects.js'
import {driveAt,ladder} from './rides/superman/footway.js'
import {gapX} from './rides/superman/cross.js'
import {P} from './rides/superman/track.js'
const dt=.05,only=process.argv[2]
const test=(name,run)=>{if(only&&!name.startsWith(only))return;const t=Date.now(),said=run();console.log(name+': '+(said??'ok')+' ('+((Date.now()-t)/1e3).toFixed(1)+' s)')}
const run=(s,sec,each)=>{for(let t=0;t<sec;t+=dt){s.tick(dt);const hit=each?.(s);s.events.length=0;if(hit)return true}return false}
const stand=(s,g,q=g.stand)=>{Object.assign(s.mech,{x:q.x,z:q.z,y:q.y??g.y,heading:q.heading??0});s.nearAt=-9;run(s,.3)}
const pick=(s,id)=>{const q=s.around.find(q=>q.type==='gate'&&q.id===id);if(q)s.pickNear(q);return !!q}
// Hold H at a lock until it is done; what was heard on the way.
function turn(s,id){
 const heard=[];if(!pick(s,id))return null
 if(!s.work(true))return heard
 run(s,5,s=>{for(const e of s.events){const n=typeof e==='string'?e:e.name;if(n?.startsWith('gate:'))heard.push(n.slice(5))}return !s.unlocking});s.work(false);return heard
}
const mech=()=>newShift({role:'maintenance',hour:8.5,crowd:0,faultRate:0,seed:5})
const day=o=>{const s=newShift({role:'maintenance',hour:12,seed:5,...o});run(s,2);return s}
// The player's own lock on, or off.
function lock(s){s.mechGo('room');for(let n=0;n<12&&!s.isolated;n++){run(s,.2);const o=s.lockOffer('maintenance');assert(o?.at==='room','no lock offered');assert(!s.lockDo('room',o.step,'maintenance'))}assert(s.isolated);return s}
const guards=gates.filter(g=>g.lock==='guard'),ends=new Set(['lift','liftX','rear','rearX'])

test('locks',()=>{
 for(const g of gates){
  // In the morning the electrical room's door just stands unlocked.
  const s=g.lock==='door'?day():mech();if(g.lock==='guard')lock(s);s.gates[g.id].open=false;stand(s,g);assert(s.around.some(q=>q.type==='gate'&&q.id===g.id),g.id+' is not in reach from its stand')
  const heard=turn(s,g.id);assert(s.gates[g.id].open,g.id+' did not open: '+s.notice?.text);assert.deepEqual(heard,lockWork[g.lock].marks.map(m=>m[1]),g.id)
  run(s,2);if(g.lock!=='door')assert(s.gates[g.id].u>.95,g.id+' stands open')
  // Shut again from this side.
  const u=heard.length;stand(s,g);const back=turn(s,g.id);assert(!s.gates[g.id].open,g.id+' did not lock: '+s.notice?.text);assert.equal(back.length,u)
 }
 return gates.length+' gates opened and locked'
})
test('padlock side',()=>{
 const s=mech(),g=gateById.road,h=g.stand;stand(s,g,{x:2*g.at[0]-h.x,z:2*g.at[1]-h.z,y:g.y});assert(sideOf(g,s.mech.x,s.mech.z)*sideOf(g,h.x,h.z)<0);assert(!pick(s,'road'),'opens from outside')
})
test('while it runs',()=>{
 const s=day();assert(run(s,60,s=>s.run),'the ride runs');for(const g of guards){stand(s,g);const h=turn(s,g.id);assert(!h?.length&&!s.gates[g.id].open,g.id+' opened with the ride running');assert(s.gateWhy(g))}
 assert(s.run)
 // A guard left open keeps the ride from starting.
 const b=newShift({role:'both',hour:12,seed:5});run(b,20);assert(!b.run);b.gates.lift.open=true;run(b,1);b.press('rideStart');run(b,1);assert(!b.run,'started with the lift gate open');b.gates.lift.open=false;run(b,1);b.press('rideStart');assert(run(b,3,b=>b.run),'starts once it is shut')
 // With nothing but the ride stopped, only the ends of the platform let go.
 b.press('rideStop');run(b,200,b=>b.quiet);for(const g of guards)if(!ends.has(g.id))assert(b.gateWhy(g),g.id+' lets go without a lock')
})

// ---- On foot everywhere: a flood of real steps over a grid.
function flood(s,from,open,cell=.3){
 for(const g of gates)Object.assign(s.gates[g.id],{open,u:open&&g.lock!=='door'?1:0})
 const k=m=>Math.round(m.x/cell)+','+Math.round(m.z/cell)+','+Math.round(m.y/.7),seen=new Map(),q=[],put=m=>{const id=k(m);if(!seen.has(id)){const c={x:m.x,z:m.z,y:m.y};seen.set(id,c);q.push(c)}}
 from.forEach(put);const m=s.mech,h=cell/2
 while(q.length){
  const a=q.pop();for(const [dx,dz] of [[h,0],[-h,0],[0,h],[0,-h]]){Object.assign(m,a);step(s,m,dx,dz);step(s,m,dx,dz);put(m)}
  Object.assign(m,a);if(onLadder(m)||Math.hypot(m.x-top.x,m.z-top.z)<1&&Math.abs(m.y-ladder.high)<.1||Math.hypot(m.x-foot.x,m.z-foot.z)<1&&Math.abs(m.y-ladder.low)<.1)for(const c of [1,-1]){Object.assign(m,a);for(let i=0;i<40;i++)step(s,m,-out.x*.05*c,-out.z*.05*c);put(m)}
 }
 return [...seen.values()]
}
const top=driveAt(ladder.u,ladder.edge-.1),foot=driveAt(ladder.u,ladder.v+.1),out=(()=>{const a=driveAt(0,0),b=driveAt(0,1);return {x:b.x-a.x,z:b.z-a.z}})()
const at=(l,q,r=.5)=>l.some(m=>Math.hypot(m.x-q.x,m.z-q.z)<r&&Math.abs(m.y-(q.y??0))<.6),home=[{x:-5,z:2,y:P},{x:-5,z:-2,y:P}]
test('roam, open',()=>{
 const s=lock(mech()),l=flood(s,home,true,.36),no=[];for(const [k,z] of Object.entries(zones))if(!at(l,z.stand))no.push(k)
 for(const g of gates){const h=g.stand,q={x:2*g.at[0]-h.x,z:2*g.at[1]-h.z,y:g.y};if(!at(l,h))no.push('the gate '+g.id);else if(!at(l,q,.8))no.push('through '+g.id)}
 assert(!no.length,'cannot walk to '+no.join(', ')+' ('+l.length+' spots)');return Object.keys(zones).length+' places, '+gates.length+' gates, '+l.length+' spots, all on foot'
})
test('roam, locked',()=>{
 const s=lock(mech()),l=flood(s,home,false),free=['station','ground','booth'],bad=[];for(const [k,z] of Object.entries(zones))if(at(l,z.stand)!==free.includes(k))bad.push(k)
 assert(!bad.length,'wrong without a key: '+bad.join(', '));return 'nothing behind a lock without its key'
})
test('ladder',()=>{
 const s=lock(mech()),m=s.mech;Object.assign(m,{x:foot.x,z:foot.z,y:ladder.low})
 let n=0;while(Math.abs(m.y-ladder.high)>.01&&n++<400){const was=m.y;step(s,m,-out.x*.05,-out.z*.05);assert(m.y>=was-1e-6&&m.y-was<.12,'a jump at '+m.y)}
 assert(Math.abs(m.y-ladder.high)<.01,'up to '+m.y.toFixed(2));n=0;for(let i=0;i<10;i++)step(s,m,-out.x*.03,-out.z*.03)
 while(Math.abs(m.y-ladder.low)>.01&&n++<400){const was=m.y;step(s,m,out.x*.05,out.z*.05);assert(was-m.y<.13,'a drop at '+m.y)}
 assert(Math.abs(m.y-ladder.low)<.01,'down to '+m.y.toFixed(2));return 'up and down '+(ladder.high-ladder.low).toFixed(1)+' m'
})
test('crossing',()=>{
 const s=day(),o=s.fitter,x=gapX[3];assert(run(s,300,s=>s.stands&&s.stationTrain.seats.some(q=>q.p)),'a train stands');Object.assign(o,{x,z:1.4,y:P});run(s,.1)
 for(let i=0;i<40;i++)step(s,o,0,-.05);assert(o.z>.3,'stopped short of the track: '+o.z.toFixed(2));assert(s.askCross(),'may ask');assert(run(s,6,s=>s.passage?.phase==='clear'),'both hands off the panel');assert(s.handsOff.on)
 for(let i=0;i<70&&s.passage;i++){step(s,o,0,-.05);run(s,.05)}
 assert(o.z<-.5&&s.crossed===1,'over: '+o.z.toFixed(2));assert(run(s,2,s=>!s.handsOff.on),'hands back')
 // Behind their own lock nobody has to show anything.
 const m=day();assert(run(m,20,m=>m.run));assert(m.doKey(),'may ask');assert(run(m,300,m=>m.quiet),'the booth stops the ride');assert(run(m,60,m=>m.stands),'the floor is up');lock(m);assert(m.isolated);Object.assign(m.fitter,{x,z:1.4,y:P});run(m,.2);for(let i=0;i<70;i++)step(m,m.fitter,0,-.05);assert(m.fitter.z<-.5,'free to step over: '+m.fitter.z.toFixed(2))
})
console.log('Superman, gates and ways: all tests passed')
