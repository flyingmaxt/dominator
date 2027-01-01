// Kingda Ka on foot: the gates and their locks, every place to walk to and none
// through a fence, and the hoist up the tower.
// node kingdaka-gates-tests.mjs [part]
import assert from 'node:assert/strict'
import {newShift} from './rides/kingdaka/shift.js'
import {gates,gateById,sideOf} from './rides/kingdaka/fences.js'
import {lockWork} from './rides/kingdaka/gates.js'
import {step} from './rides/kingdaka/roam.js'
import {hoistStops} from './rides/kingdaka/upkeep.js'
import {hoist,crest,deckTop} from './rides/kingdaka/outside.js'
import {zones} from './rides/kingdaka/defects.js'
import {P,ground} from './rides/kingdaka/track.js'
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
// The player's own lock on.
function lock(s){s.mechGo('room');for(let n=0;n<12&&!s.isolated;n++){run(s,.2);const o=s.lockOffer('maintenance');assert(o?.at==='room','no lock offered');assert(!s.lockDo('room',o.step,'maintenance'))}assert(s.isolated);return s}
const guards=gates.filter(g=>g.lock==='guard'),ends=new Set(['front','frontX','rear','rearX'])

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
test('eyes',()=>{
 // Once a gate is open the eyes go through it, from either side.
 const s=newShift({role:'maintenance',hour:8.5,seed:3,crowd:0});run(s,1)
 for(const g of gates)for(const k of [-1,1]){
  const o={x:g.at[0]+k*g.in[0]*.7,z:g.at[1]+k*g.in[1]*.7};s.gates[g.id].open=false;assert.equal(s.wayThrough(g.id,o),null)
  s.gates[g.id].open=true;const h=s.wayThrough(g.id,o);assert(sideOf(g,o.x+Math.sin(h)*1.4,o.z+Math.cos(h)*1.4)*k<0,g.id);s.gates[g.id].open=false
 }
})
test('shaft',()=>{
 // With the car away nobody steps into the hoist's cage, and nobody squeezes
 // past beside it.
 const s=newShift({role:'maintenance',hour:8.5,seed:3,crowd:0});run(s,1);s.gates.lift.open=true;s.gates.lift.u=1
 for(const away of [true,false]){
  if(away)Object.assign(s.hoist,{y:deckTop.y,to:deckTop.y});else Object.assign(s.hoist,{y:hoist.low,to:hoist.low})
  for(let a=0;a<12;a++){const g=gateById.lift,me=s.mech;Object.assign(me,{x:g.at[0],z:g.at[1]+.5,y:g.y});for(let k=0;k<400;k++)step(s,me,Math.sin(a*.1-.55+Math.PI)*.03,Math.cos(a*.1-.55+Math.PI)*.03)
   const inside=Math.abs(me.x-hoist.x)<hoist.half+.3&&me.z<hoist.z+hoist.half+.1;if(away)assert(!inside,'into the shaft');else if(inside)assert(Math.abs(me.x-hoist.x)<hoist.half,'beside the car')}
 }
})
test('padlock side',()=>{
 const s=mech(),g=gateById.yard,h=g.stand;stand(s,g,{x:2*g.at[0]-h.x,z:2*g.at[1]-h.z,y:g.y});assert(sideOf(g,s.mech.x,s.mech.z)*sideOf(g,h.x,h.z)<0);assert(!pick(s,'yard'),'opens from outside')
})
test('while it runs',()=>{
 const s=day();assert(run(s,60,s=>s.run),'the ride runs');for(const g of guards){stand(s,g);const h=turn(s,g.id);assert(!h?.length&&!s.gates[g.id].open,g.id+' opened with the ride running');assert(s.gateWhy(g))}
 assert(s.run)
 // A guard left open keeps the ride from starting.
 const b=newShift({role:'both',hour:12,seed:5});run(b,20);if(b.run){b.press('rideStop');run(b,2)}assert(!b.run);b.gates.launch.open=true;run(b,1);b.press('rideStart');run(b,1);assert(!b.run,'started with the launch gate open');b.gates.launch.open=false;run(b,1);b.press('rideStart');assert(run(b,3,b=>b.run),'starts once it is shut')
 // With nothing but the ride stopped, only the ends of the platform let go.
 b.press('rideStop');run(b,200,b=>b.quiet);for(const g of guards)if(ends.has(g.id))assert(!b.gateWhy(g),g.id+' stays held: '+b.gateWhy(g));else assert(b.gateWhy(g),g.id+' lets go without a lock')
})

// ---- On foot everywhere: a flood of real steps over a grid, coarse over open
// ground and fine near gates, buildings and everything raised.
const home=[{x:-4.6,z:2.3,y:P},{x:-4.6,z:-2.3,y:P}],places=[...Object.values(zones).map(z=>z.stand),...gates.map(g=>({x:g.at[0],z:g.at[1]}))]
function flood(s,from,open){
 for(const g of gates)Object.assign(s.gates[g.id],{open,u:open&&g.lock!=='door'?1:0})
 const size=m=>Math.abs(m.y-ground(m.x,m.z))<.05&&!places.some(q=>Math.hypot(q.x-m.x,q.z-m.z)<3.2)?.8:.34,k=m=>{const c=size(m);return Math.round(m.x/c)+','+Math.round(m.z/c)+','+Math.round(m.y/.7)+(c>1?'':'f')}
 let next=0;const seen=new Map(),q=[],put=m=>{const id=k(m);if(!seen.has(id)){const c={x:m.x,z:m.z,y:m.y};seen.set(id,c);q.push(c)}},m=s.mech
 const fill=()=>{while(next<q.length){const a=q[next++],c=size(a),n=Math.ceil(c/.18);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){Object.assign(m,a);for(let i=0;i<n;i++)step(s,m,dx*c/n,dz*c/n);put(m)}}}
 from.forEach(put);fill()
 // In the hoist it is ridden to every stop it reaches from there.
 for(const to of [...hoistStops].reverse()){
  const car={x:hoist.x,z:hoist.z,y:hoistStops[0].y};if(!at([...seen.values()],car,.35))continue
  Object.assign(s.hoist,{y:to.y,to:to.y,v:0});put({...car,y:to.y});fill()
 }
 return [...seen.values()]
}
const at=(l,q,r=.5)=>l.some(m=>Math.hypot(m.x-q.x,m.z-q.z)<r&&Math.abs(m.y-(q.y??0))<.6)
test('roam, open',()=>{
 const s=lock(mech()),l=flood(s,home,true),no=[];for(const [k,z] of Object.entries(zones))if(!at(l,z.stand))no.push(k)
 for(const g of gates){const h=g.stand,q={x:2*g.at[0]-h.x,z:2*g.at[1]-h.z,y:g.y};if(!at(l,h,.6))no.push('the gate '+g.id);else if(!at(l,q,.8))no.push('through '+g.id)}
 for(const q of hoistStops)if(!at(l,{x:hoist.x,z:hoist.z,y:q.y}))no.push(q.name)
 assert(!no.length,'cannot walk to '+no.join(', ')+' ('+l.length+' spots)');return Object.keys(zones).length+' places, '+gates.length+' gates, '+l.length+' spots, all on foot'
})
test('roam, locked',()=>{
 const s=lock(mech()),l=flood(s,home,false),free=['station','booth','ground'],bad=[];for(const [k,z] of Object.entries(zones))if(at(l,z.stand)!==free.includes(k))bad.push(k)
 assert(!bad.length,'wrong without a key: '+bad.join(', '));return 'nothing behind a lock without its key'
})
test('hoist',()=>{
 const s=lock(mech()),m=s.mech;assert(!s.mechGo('tower'));s.supply.main=true;Object.assign(s.gates.lift,{open:true,u:1});Object.assign(m,{x:hoist.x,z:hoist.z+1.2,y:ground(hoist.x,hoist.z+1.2)})
 for(let i=0;i<60&&!s.inHoist;i++)step(s,m,0,-.05);for(let i=0;i<5;i++)step(s,m,0,-.05);assert(s.inHoist,'in the car');assert(!s.hoistOffer.down&&s.hoistOffer.up)
 const ride=(dir,to)=>{assert(s.rideHoist(dir),'goes');let was=m.y,t=0;assert(run(s,120,s=>{t+=dt;assert(Math.abs(m.y-was)<=hoist.speed*dt+1e-6,'a jump at '+m.y);was=m.y;return !s.hoist.v&&t>.5}),'arrives');assert(Math.abs(m.y-to)<.01,'at '+m.y);return t}
 const a=ride(1,deckTop.y)
 // Nobody steps out of it on the way; out onto the platform where it stands.
 for(let i=0;i<50;i++)step(s,m,-.05,0);assert(!s.inHoist&&Math.abs(m.y-deckTop.y)<.01,'on the platform');for(let i=0;i<50;i++)step(s,m,.05,0);assert(s.inHoist,'back in')
 const b=ride(1,crest.y);for(let i=0;i<40;i++)step(s,m,-.05,0);assert(!s.inHoist&&Math.abs(m.y-crest.y)<.01,'on the landing')
 // Without the car there is nothing to step onto.
 s.hoist.y=s.hoist.to=hoist.low;for(let i=0;i<60;i++)step(s,m,.05,0);assert(m.x<hoist.x-hoist.half,'over the edge at '+m.x);assert(s.hoistOffer.call,'can be called');assert(s.rideHoist(1));assert(run(s,120,s=>!s.hoist.v&&s.hoist.y===crest.y),'comes');for(let i=0;i<60&&!s.inHoist;i++)step(s,m,.05,0);ride(-1,deckTop.y);ride(-1,hoist.low)
 return 'up '+(crest.y-hoist.low).toFixed(1)+' m in '+(a+b).toFixed(0)+' s and down again'
})
console.log('Kingda Ka, gates and ways: all tests passed')
