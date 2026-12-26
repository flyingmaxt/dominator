// Jersey Devil Coaster on foot: the gates and their locks, every place to walk
// to and none through a fence, the spiral stairs, and crossing the track with
// the operator's hands off the panel. node jerseydevil-gates-tests.mjs [part]
import assert from 'node:assert/strict'
import {newShift} from './rides/jerseydevil/shift.js'
import {gates,gateById,sideOf} from './rides/jerseydevil/fences.js'
import {lockWork} from './rides/jerseydevil/gates.js'
import {step,climb,onSpiral} from './rides/jerseydevil/walk.js'
import {zones} from './rides/jerseydevil/defects.js'
import {station} from './rides/jerseydevil/platform.js'
import {spiral} from './rides/jerseydevil/outside.js'
import {P} from './rides/jerseydevil/track.js'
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
// The key in the pocket and nothing running, as after the call at the booth.
const day=o=>{const s=newShift({role:'maintenance',hour:12,seed:5,...o});run(s,2);return s}

test('locks',()=>{
 for(const g of gates){
  // In the morning the power room's door just stands unlocked.
  const s=g.lock==='door'?day():mech();s.gates[g.id].open=false;stand(s,g);assert(s.around.some(q=>q.type==='gate'&&q.id===g.id),g.id+' is not in reach from its stand')
  const heard=turn(s,g.id);assert(s.gates[g.id].open,g.id+' did not open: '+s.notice?.text);assert.deepEqual(heard,lockWork[g.lock].marks.map(m=>m[1]),g.id)
  assert.equal(s.keyIn,g.lock==='prosafe'?g.id:null);run(s,2);if(g.lock!=='door')assert(s.gates[g.id].u>.95,g.id+' stands open')
  // Through it, and shut again from this side.
  const u=heard.length;stand(s,g);const back=turn(s,g.id);assert(!s.gates[g.id].open,g.id+' did not lock: '+s.notice?.text);assert.equal(back.length,u);assert.equal(s.keyIn,null)
 }
 return gates.length+' gates opened and locked'
})
test('trapped key',()=>{
 const s=mech();assert(s.keyMine);stand(s,gateById.drive);turn(s,'drive');assert.equal(s.keyIn,'drive')
 stand(s,gateById.mcbr);const h=turn(s,'mcbr');assert(!h?.length&&!s.gates.mcbr.open,'one of these gates at a time');assert.match(s.gateWhy(gateById.mcbr),/lift drive gate/)
 assert(!s.keyOffer||s.keyOffer.do!=='give','the key cannot go back while it is in a lock')
 Object.assign(s.mech,{...zones.booth.stand});run(s,.3);assert(s.keyOffer?.do!=='give');assert(!s.desk.prosafe)
 stand(s,gateById.drive);turn(s,'drive');Object.assign(s.mech,{...zones.booth.stand});run(s,.3);assert.equal(s.keyOffer?.do,'give');return 'the key stays in the lock until the gate is locked'
})
test('padlock side',()=>{
 for(const id of ['road','truck']){const s=mech(),g=gateById[id];stand(s,g,{x:g.lockAt.x+g.in[0]*-.6-0,z:g.lockAt.z-g.in[1]*.6,y:0});assert(sideOf(g,s.mech.x,s.mech.z)<0);assert(!pick(s,id),id+' opens from outside')}
})
test('while it runs',()=>{
 const s=day();assert(run(s,60,s=>s.run),'the ride runs');for(const id of ['lift','rear','drive','mcbr','back']){stand(s,gateById[id]);const h=turn(s,id);assert(!h?.length&&!s.gates[id].open,id+' opened with the ride running');assert(s.gateWhy(gateById[id]))}
 assert(s.run)
 // A gate at the end of the platform left open keeps the ride from starting.
 const b=newShift({role:'both',hour:12,seed:5});run(b,3);b.press('rideStop');run(b,150,s=>!s.run&&!s.stopping);b.gates.lift.open=true;run(b,1);assert.match(b.startBlock??'',/LIFT GATE OPEN/);b.gates.lift.open=false;run(b,2);assert(!/GATE/.test(b.startBlock??''))
})

// ---- On foot everywhere: a flood of real steps over a grid.
function flood(s,from,open){
 for(const g of gates)Object.assign(s.gates[g.id],{open,u:open&&g.lock!=='door'?1:0})
 const k=(x,z,y)=>Math.round(x/.24)+','+Math.round(z/.24)+','+Math.round(y/.7),seen=new Map(),q=[],put=m=>{const id=k(m.x,m.z,m.y);if(!seen.has(id)){seen.set(id,m);q.push(m)}}
 from.forEach(put)
 while(q.length){
  const a=q.pop();for(const [dx,dz] of [[.12,0],[-.12,0],[0,.12],[0,-.12]]){const m={x:a.x,z:a.z,y:a.y};step(s,m,dx,dz);step(s,m,dx,dz);put(m)}
  if(onSpiral(a))for(const yaw of [0,Math.PI,1.57,-1.57]){const m={...a};for(let i=0;i<4;i++)if(onSpiral(m))climb(m,.12,yaw);put(m)}
 }
 return [...seen.values()]
}
const at=(l,q,r=.45)=>l.some(m=>Math.hypot(m.x-q.x,m.z-q.z)<r&&Math.abs(m.y-(q.y??0))<.6),home=[{x:-5,z:1.5,y:P},{x:-5,z:-1.5,y:P}]
test('roam, open',()=>{
 const l=flood(mech(),home,true);for(const [k,z] of Object.entries(zones))assert(at(l,z.stand),'cannot walk to '+k)
 for(const g of gates)assert(at(l,g.stand)&&at(l,{x:g.at[0]+g.in[0]*.8,z:g.at[1]+g.in[1]*.8,y:g.y}),'cannot walk through '+g.id);return Object.keys(zones).length+' places, '+gates.length+' gates, all on foot'
})
test('roam, locked',()=>{
 const l=flood(mech(),home,false);for(const [k,z] of Object.entries(zones))assert.equal(at(l,z.stand),['station','ground','booth'].includes(k),k+(at(l,z.stand)?' is open without a key':' is shut off'));return 'nothing behind a lock without its key'
})
test('spiral',()=>{
 // With W held and the view turning along, from the foot to the landing and down again.
 let m=null;for(let a=0;a<6.3&&!m;a+=.05){const q={x:spiral.x+.6*Math.cos(a),z:spiral.z+.6*Math.sin(a),y:0};if(onSpiral(q)){climb(q,.01,0);if(q.y<.3)m=q}}
 assert(m);const top=spiral.top,low=m.y;let yaw=-Math.atan2(m.z,m.x),n=0,turned=0;const y0=[0,Math.PI/2,Math.PI,-Math.PI/2].find(y=>{const q={...m};climb(q,.2,y);return q.y>m.y});yaw=y0;assert(y0!=null)
 while(onSpiral(m)&&n++<900){const was=m.y,d=climb(m,.05,yaw);yaw+=d;turned+=d;assert(m.y>=was-1e-6&&m.y-was<.12,'a jump at '+m.y)}
 assert(Math.abs(m.y-top)<.05,'up to '+m.y.toFixed(2)+' of '+top);assert(Math.abs(turned)>5,'round it goes');return 'up '+(m.y-low).toFixed(1)+' m, '+(Math.abs(turned)/Math.PI/2).toFixed(1)+' turns'
})

// ---- Crossing the track.
test('crew crosses',()=>{
 let n=0,close=1e9;for(const seed of [4,5]){
  const s=newShift({role:'staff',hour:13,seed,issueRate:1,faultRate:.3});run(s,2700,s=>{const p=s.passage;if(p?.phase==='go'){const q=s.slotAt(p.x);assert(q.clear,'a train where they cross');close=Math.min(close,q.eta);assert(s.handsOff.on,'hands on the panel')}});n+=s.crossed;assert(!s.passage||s.passage.phase!=='go');assert(s.dispatches>40,'trains '+s.dispatches)
 }
 assert(n>=4,'crossed '+n);assert(close>1.5,'a train only '+close.toFixed(1)+' s away');return n+' times over, a train never nearer than '+close.toFixed(1)+' s'
})
function operator(){
 const s=newShift({role:'operator',hour:13,seed:5,issueRate:1e-9});for(const k of ['rideStart','liftStart','stationStart']){if(!s.lamps[k]||s.lamps[k]==='flash')s.press(k);run(s,4)}
 const c=s.crews.find(c=>c.jobs.length===1&&c.jobs[0]==='group');assert(run(s,400,s=>{if(s.passage)return false;const x=s.slotAt(-7,true);return x.clear&&!c.action&&!c.task&&!c.path.length&&s.gapFrom(c.x)!=null}),'a gap');s.issueRate=1;s.startErrand();s.issueRate=1e-9;assert(s.passage,'somebody wants over');return {s,c}
}
test('operator',()=>{
 const {s,c}=operator();assert(run(s,12,s=>s.passage?.phase==='ask'));assert.equal(c.signal,'cross');const z=c.z;run(s,2);assert(Math.abs(c.z-z)<.1,'waits for the hands')
 assert(s.showHands());assert(s.handsOff.on);assert(run(s,6,s=>s.passage.phase==='go'));assert(run(s,8,s=>s.passage.phase==='over'));assert(c.z*z<0,'on the other side');assert(s.showHands(false));assert.equal(s.shiftReport.conduct.length,0)
 // Hands down with somebody on the track costs points; a stop does not.
 for(const [stop,bad] of [[false,1],[true,0]]){const {s}=operator();run(s,12,s=>s.passage?.phase==='ask');s.showHands();assert(run(s,6,s=>s.passage?.phase==='go'));run(s,.3);stop?s.press('stationStop'):s.showHands(false);assert.equal(s.handsOff.on,false);assert.equal(s.shiftReport.conduct.length,bad,JSON.stringify(s.shiftReport.conduct))}
 // Away from the panel there is nothing to show, and nobody waits forever.
 const w=operator().s;run(w,12,s=>s.passage?.phase==='ask');w.op.z=1.6;assert(!w.showHands());w.op.z=station.console.z;assert(run(w,40,s=>!s.passage),'they give up')
})
// The player asks, waits for the hands and walks straight over.
function over(s,o,act){
 const side=Math.sign(o.z);if(!s.slotAt(o.x).clear)assert.equal(act(),false,'not with a train standing there')
 assert(run(s,200,s=>s.slotAt(o.x).clear&&s.slotAt(o.x,true).eta>3),'an empty place');assert(act(),'may ask');assert.equal(s.passage.mine,true)
 const block={...o};step(s,block,0,-side*.5);assert(Math.sign(block.z)===side&&Math.abs(block.z)>.5,'not before the hands')
 assert(run(s,20,s=>s.passage?.phase==='clear'),'the operator shows the hands');assert(s.handsOff.on)
 assert(run(s,8,s=>{if(!s.passage)return true;step(s,o,0,-side*1.5*dt);o.heading=side>0?Math.PI:0;return false}),'got over: '+o.z.toFixed(2)+' '+s.passage?.phase)
 assert(Math.sign(o.z)===-side,'on the other side');assert(run(s,4,s=>!s.handsOff.on),'hands back');assert(Math.abs(o.y-P)<.05)
}
test('attendant',()=>{
 const s=newShift({role:'attendant',post:'grouper',hour:13,seed:5});run(s,20);const o=s.crews[s.playerCrew];Object.assign(o,{x:-6,z:Math.sign(o.z)*1});o.path.length=0
 over(s,o,()=>s.askCross());run(s,5);over(s,o,()=>s.askCross());assert.equal(s.crossed,2);assert(!s.over)
})
test('maintenance',()=>{
 const s=day(),o=s.fitter;Object.assign(o,{x:-6,z:1,y:P});over(s,o,()=>s.askCross())
 // Let it be again.
 assert(s.askCross());assert(s.askCross());assert.equal(s.passage,null)
 // With the key in the pocket nobody has to show anything.
 const m=mech(),q=m.fitter;Object.assign(q,{x:-6,z:1,y:P});run(m,.2);for(let i=0;i<60;i++)step(m,q,0,-.05);if(m.slotAt(-6).clear)assert(q.z<-.5,'free to step over: '+q.z)
})
console.log('Jersey Devil Coaster, gates and crossing: all tests passed')
