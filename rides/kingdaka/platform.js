// Ka's platforms: four places where trains load, each with nine entrance
// gates, a panel and two operators. DOM-free; mixed into the ride by sim.js.
//
// The panel is the photograph of one: PARK TRAIN, BLOCK RESET, "RESTRAINTS ARE
// IN MINIMUM POSITION FOR LARGEST GUEST · PUSH TO VERIFY ALL RESTRAINTS
// CHECKED", ADVANCE, "1 & 2 DISPATCH", ENTRANCE GATES CLOSE/OPEN and an
// EMERGENCY STOP in a box of its own. PARK TRAIN holds the train and lets its
// restraints up; pushed again it lets them all up once more. The lap bars are
// hydraulic: once they have been let up they only go down, and stay wherever
// they are. DISPATCH stands on both panels of a side, for both its trains: each
// crew pushes its own, and the trains go one behind the other. ADVANCE sends
// one train on alone, or up from the rear place to a free one in front. What
// the buttons do beyond their labels is a reconstruction.
//
// Which of the two operators has the panel, and that it stands on the middle
// platform, are estimates.
import {feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {ROWS,SEATS,SEATCOUNT,docks,dockAt,LANE} from './track.js'
import {station,crewSpots,rowX,seatsOf,seatSpot,seatPlace,laneSpot,entry,wayIn,wayOut,wayBack} from './layout.js'
import {verify,proven,emptyStop,guestIssues} from './guests.js'
export const laneDepth=4,releaseTime=3.2
export const panelButtons=['park','reset','verify','advance','dispatch','gates','estop']
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const sway=(t,k)=>{const v=Math.sin(t*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
export const seatName=k=>'Row '+(Math.floor(k/SEATS)+1)+' seat '+(k%SEATS+1)
export const sideName=d=>d.side>0?'Right':'Left',placeName=d=>sideName(d)+' '+d.n
const go=(p,points)=>{p.path=points.map(([x,z])=>({x,z}))}
export function stepWalk(p,dt,pace=1.15){
 let left=pace*dt
 while(left>0&&p.path?.length){
  const q=p.path[0],d=dist(p,q)
  if(d<1e-3){p.path.shift();continue}
  p.heading=Math.atan2(q.x-p.x,q.z-p.z)
  if(left<d){p.x+=(q.x-p.x)*left/d;p.z+=(q.z-p.z)*left/d;break}
  p.x=q.x;p.z=q.z;left-=d;p.path.shift()
 }
 return !p.path?.length
}
export function installPlatform(s){
 s.docks=docks.map((d,i)=>({...d,train:s.trains.find(t=>t.phase==='dock'&&t.dock===i)??null,parked:false,letUp:0,verified:false,go:null,estop:false,gates:'close',gatePos:Array(ROWS).fill(0),boarded:null,at:0,boardAt:0}))
 // Shut: every gate of the place proven closed.
 for(const D of s.docks)Object.defineProperty(D,'gatesShut',{get(){return this.gates==='close'&&this.gatePos.every(g=>g<.03)}})
 Object.assign(s,{
  lanes:Array.from({length:4*ROWS},()=>[]),walkers:[],binItems:[],lostFound:[],
  crews:crewSpots.map(q=>({...q,path:[],action:null,task:null,holding:null,signal:null,checked:new Set(),player:false,t:0})),
  op:{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:station.console.face,stride:0},
  playerCrew:-1,ai:{wait:0}
 })
}
export const platformMethods={
 platformStep(dt){
  // Nobody lines up at a ride that has not opened.
  if(this.opened)this.line?.update(dt,null,SEATS)
  this.fillLanes();this.emptyLanes()
  for(const D of this.docks)this.gateStep(D,dt)
  this.guestStep(dt);this.seatStep(dt);this.crewStep(dt)
  this.wishStep()
  if(this.role!=='operator')this.operatorAI(dt)
 },
 lane(d,r){return this.lanes[d*ROWS+r]},
 inService(D){return this.service.includes(D.side)},
 crewOf(D,post){return this.crews.find(c=>c.dock===D.i&&c.post===post)},
 // A place trains come to: with one train on a side only the front one.
 inUse(D){return this.inService(D)&&this.serviceTrains.filter(t=>t.side===D.side).length>=D.n},
 // Rows with their line, the shortest first.
 openRows(){
  const open=[];for(const D of this.docks)if(this.inUse(D)&&!(D.train&&this.noLoad(D.train)))for(let r=0;r<ROWS;r++)open.push([this.lane(D.i,r).length+this.walkers.filter(w=>w.state==='toLane'&&w.dock===D.i&&w.lane===r).length+(D.train&&!D.go?0:.4),sway(this.line.served??0,D.i*9+r),D,r])
  return open.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 },
 // Whoever waits at a place no train comes to any more walks over to another.
 emptyLanes(){
  for(const D of this.docks){
   if(this.inUse(D)||D.train||this.closed&&!this.serviceTrains.length){D.idleFrom=null;continue}
   D.idleFrom??=this.time;if(this.time-D.idleFrom<20)continue
   for(let r=0;r<ROWS;r++)while(this.lane(D.i,r).length){
    const q=this.openRows()[0];if(!q||q[0]>=laneDepth)return
    const w=this.lane(D.i,r).shift(),to=q[2],b=wayBack(D,r),a=wayIn(to,q[3],sway(w.id,3));Object.assign(w,{state:'toLane',dock:to.i,lane:q[3]})
    go(w,to.side===D.side?[...b.slice(0,3),...a.slice(-3)]:[...b.slice(0,D.side>0?5:7),...a]);this.walkers.push(w)
   }
  }
 },
 // ---- The grouper at the top of the stairs: to the side and row that has
 // the fewest waiting, parties to one row where they fit.
 fillLanes(){
  if(!this.line||this.closed||this.testing)return
  const open=this.openRows()
  if(!open.length)return
  const q=open[0],space=Math.min(SEATS,laneDepth-Math.floor(q[0]));if(space<1)return
  const line=this.line,fastOnly=!line.people.length&&!line.overflow.length&&line.fast.length&&line.fast[0].d<=line.fastSlot(0)+.01
  const n=fastOnly?Math.min(space,line.fast.filter((p,i)=>p.d<=line.fastSlot(i)+.01).length):Math.min(space,Math.max(1,line.staged))
  if(!fastOnly&&!line.ready(n))return
  if(fastOnly)line.fastServed+=n
  for(const p of fastOnly?line.fast.splice(0,n):line.take(n)){
   const D=q[2],r=q[3],w={...p,x:entry[0],z:entry[1],heading:Math.PI/2,state:'toLane',dock:D.i,lane:r,joinedAt:this.time}
   this.prepareGuest(w)
   w.noBelt=this.random()<.07;w.item=this.random()<.06?'phone':null;w.keepsItem=!!w.item
   go(w,wayIn(D,r,sway(w.id,3)));this.walkers.push(w)
   this.stats.wait+=Math.max(0,this.line.clock-(p.joined??this.line.clock));this.stats.served++
  }
 },
 // ---- Entrance gates: all nine of a place on its panel's selector, only with
 // a parked train at them.
 gateBlock(D){return this.estopIn||this.latched?'E-STOP':!D.train?'NO TRAIN':!D.parked?'TRAIN NOT PARKED':D.verified?'RESTRAINTS VERIFIED':null},
 gateStep(D,dt){
  const open=D.gates==='open'&&this.powered&&!this.gateBlock(D)
  if(open!==!!D.wasOpen){D.wasOpen=open;this.event(open?'gatesOpen':'gatesShut')}
  for(let r=0;r<ROWS;r++){
   const through=this.walkers.some(w=>w.state==='board'&&w.dock===D.i&&w.lane===r&&Math.abs(w.z)>station.gate-.6)
   let to=open||through?1:0
   const g=this.gremlins.gate
   if(g?.d===D.i&&g.r===r&&!open&&(g.t!=null||D.gatePos[r]>.3)){
    g.t=(g.t??0)+dt;to=.16
    if(!g.told&&g.t>3){g.told=true;feed(this,placeName(D)+' · the row '+(r+1)+' gate has not closed. The attendant pushes it shut.',{who:placeName(D)})}
    if(g.t>9){this.gremlins.gate=null;to=0}
   }
   D.gatePos[r]+=Math.max(-dt/1.1,Math.min(dt/.9,to-D.gatePos[r]))
  }
 },
 // ---- The panel of a place.
 dockLamps(D){
  if(!this.powered)return {}
  const t=D.train,on=v=>v?'on':'off',ready=t&&D.parked&&!D.verified&&t.seats.every(proven)&&!this.boardingAt(D)
  return {
   park:D.parked?'on':t&&this.live?'flash':'off',reset:this.unconfirmed.has(D.id)?'flash':on(this.occupied(D.id)),
   verify:D.verified?'on':ready&&D.gatesShut?'flash':'off',
   advance:D.go==='solo'?'on':D.verified&&!D.go||this.canBringUp(D)?'flash':'off',
   dispatch:D.go==='pair'?'on':D.verified&&!D.go?'flash':'off',gates:D.gates==='open'?'on':'off'
  }
 },
 canBringUp(D){return D.n===2&&!!D.train&&(!D.parked||D.train.duty==='off'&&D.gatesShut&&!D.train.seats.some(x=>x.p))&&!this.docks[dockAt(D.side,1).i].train&&!this.occupied(dockAt(D.side,1).id)&&this.auto},
 dockPress(i,id,by='crew'){
  const D=this.docks[i],t=D.train
  D.touched={id,at:this.time}
  if(id==='estop'){
   if(D.estop){D.estop=false;this.record('E-STOP PULLED OUT · '+D.name);this.event('button');return true}
   D.estop=true;this.halt('E-STOP PRESSED · '+D.name,true);return true
  }
  this.event('button')
  if(!this.powered)return this.refuse('CONTROL POWER OFF')
  if(id==='reset')return this.blockReset(D.id)
  if(id==='gates'){
   const to=D.gates==='open'?'close':'open'
   if(to==='open'){const why=this.gateBlock(D);if(why){D.gates='close';return this.refuse(D.name+' · GATES STAY SHUT · '+why)}}
   D.gates=to;this.event('keyTurn');this.record(D.name+' · ENTRANCE GATES '+(to==='open'?'OPEN':'CLOSE'));return true
  }
  if(id==='park'){
   if(!t)return this.refuse(D.name+' · PARK REFUSED · NO TRAIN')
   if(this.stopBlock)return this.refuse(D.name+' · PARK REFUSED · '+this.stopBlock)
   // With the ride stopped it takes the dispatch back.
   if(D.go){if(this.run)return this.refuse(D.name+' · PARK REFUSED · TRAIN DISPATCHED');D.go=null}
   const again=D.parked
   if(again&&t.seats.some(x=>x.checked&&x.p)&&by==='player')this.tell('Every restraint of this train is up again: all of them have to be checked once more.')
   D.parked=true;D.letUp=releaseTime;D.verified=D.empty=false
   for(const x of t.seats){x.checked=false;if(!x.stuck)x.lock=false;if(!again)x.cycled=false}
   for(const c of this.crews)if(c.dock===i){c.checked.clear();c.signal=null}
   this.record(D.name+' · '+(again?'RESTRAINTS RELEASED':'TRAIN PARKED · RESTRAINTS RELEASED'));this.event('unlock');return true
  }
  if(id==='verify'){
   if(D.verified)return false
   const why=!t?'NO TRAIN':!D.parked?'TRAIN NOT PARKED':!D.gatesShut?'ENTRANCE GATES OPEN':(n=>n?n+' RESTRAINT'+(n>1?'S':'')+' NOT IN MINIMUM POSITION':null)(t.seats.filter(x=>!x.sensed).length)||(n=>n?n+' RESTRAINT'+(n>1?'S':'')+' NOT CYCLED':null)(t.seats.filter(x=>!x.cycled).length)||this.stopBlock
   if(why)return this.refuse(D.name+' · VERIFY REFUSED · '+why)
   D.verified=true;this.record(D.name+' · ALL RESTRAINTS CHECKED');this.event('verified')
   this.verifyChecks(D,by);return true
  }
  if(id==='advance'||id==='dispatch'){
   if(id==='advance'&&this.canBringUp(D)){const why=this.bringUp(D);return why?this.refuse(D.name+' · ADVANCE REFUSED · '+why):true}
   const what=id==='advance'?'ADVANCE':'DISPATCH'
   if(D.go&&!(id==='advance'&&D.go==='pair'))return false
   const why=!t?'NO TRAIN':this.stopBlock||(!D.verified?'RESTRAINTS NOT VERIFIED':!D.gatesShut?'ENTRANCE GATES OPEN':this.weatherHold&&t.seats.some(x=>x.p)&&by!=='player'?'WEATHER HOLD':null)
   if(why)return this.refuse(D.name+' · '+what+' REFUSED · '+why)
   if(this.weatherHold&&t.seats.some(x=>x.p))noteConduct(this,'weatherDispatch','','attendant')
   D.go=id==='advance'?'solo':'pair';this.record(D.name+' · '+what);this.event('sent');return true
  }
  return false
 },
 // What no switch can tell: whether anybody has checked them.
 verifyChecks(D,by){
  if(by!=='player')return
  const t=D.train,mine=this.crews[this.playerCrew],other=this.crewOf(D,'gates')
  if(seatsOf(D,mine.post).some(k=>!mine.checked.has(k)))noteConduct(this,'prematureClear','','attendant')
  if(other.signal!=='clear')noteConduct(this,'noAllClear','','attendant')
  if(t.seats.some(x=>x.p&&(!x.buckled||x.p.item&&x.p.keepsItem)))noteConduct(this,'missedLoose','','attendant')
 },
 // ---- Guests.
 guestStep(dt){
  this.lanes.forEach((l,n)=>{const D=this.docks[Math.floor(n/ROWS)],r=n%ROWS;l.forEach((w,i)=>{
   const q=laneSpot(D,r,i)
   if(!w.path?.length&&dist(w,q)>.05)go(w,[[q.x,q.z]])
   if(stepWalk(w,dt,.9))w.heading=D.side>0?Math.PI:0
  })})
  for(const w of [...this.walkers]){
   if(w.state==='evac')continue
   const arrived=stepWalk(w,dt,this.guestPace(w)),out=()=>this.walkers.splice(this.walkers.indexOf(w),1)
   if(!arrived)continue
   if(w.state==='toLane'){w.state='lane';out();this.lane(w.dock,w.lane).push(w)}
   else if(w.state==='return'){w.state='lane';out();this.lane(w.dock,w.lane).unshift(w)}
   else if(w.state==='board'){
    const x=this.docks[w.dock].train?.seats[w.lane*SEATS+w.seat];if(!x||x.p||x.h>.25)continue
    x.buckled=false;x.p=w;w.state='seated';w.sitT=0;out()
   }else if(w.state==='leave'||w.state==='away')out()
  }
  for(const p of this.walkers)p.heading??=0
  // Boarding: an open gate lets its lane walk to the row, the far seat first.
  for(const D of this.docks){
   const t=D.train;if(!t||!D.parked||D.gates!=='open'||D.letUp>0||this.testing||this.noLoad(t))continue
   for(let r=0;r<ROWS;r++){
    const l=this.lane(D.i,r);if(D.gatePos[r]<.85)continue
    while(l.length&&!l[0].path?.length){
     const far=D.side>0?[0,1]:[1,0],used=i=>{const x=t.seats[r*SEATS+i];return x.p||x.out||x.dirty||x.h>.25||this.walkers.some(w=>w.state==='board'&&w.dock===D.i&&w.lane===r&&w.seat===i)}
     const seat=far.find(i=>!used(i));if(seat==null)break
     const w=l.shift(),p=seatPlace(D,r*SEATS+seat);w.state='board';w.seat=seat;D.boardAt=this.time
     go(w,[[rowX(D,r),D.side*(station.gate-.4)],[p.x+.24,D.side*(station.inner+.25)],[p.x+.24,p.z]]);this.walkers.push(w)
    }
   }
  }
 },
 boardingAt(D){return this.walkers.some(w=>w.state==='board'&&w.dock===D.i)},
 leavingAt(D){return this.walkers.some(w=>w.state==='leave'&&w.from===D.i&&Math.abs(w.z)>station.middle-.02&&Math.abs(w.z)<station.inner&&Math.sign(w.z)===D.side)},
 seatStep(dt){
  for(const D of this.docks)if(D.letUp>0){D.letUp-=dt;if(D.letUp<=0&&D.train)for(const x of D.train.seats)x.lock=true}
  for(const t of this.trains){
   const D=t.phase==='dock'?this.docks[t.dock]:null
   for(let k=0;k<SEATCOUNT;k++){
    const x=t.seats[k],p=x.p,stop=p?p.stop??1:emptyStop
    let target=x.h
    if(D&&!x.lock)target=0                                        // let up: gas springs lift it
    else if(D&&p?.state==='seated'&&!p.off){p.sitT+=dt;if(p.sitT>1.4&&!x.leak)target=Math.max(x.h,stop-p.slack)}
    if(x.push>0){x.push-=dt;target=Math.max(target,stop)}
    if(x.lock)target=Math.max(target,x.h)
    x.h+=Math.max(-dt/1.2,Math.min(dt/.7,target-x.h))
    if(p&&p.state==='seated'&&!p.off&&!x.buckled&&!p.noBelt&&!x.checked&&!(p.issue?.kind==='unbuckle'&&p.issue.done)&&p.sitT>2.6+p.id%3)x.buckled=true
    x.belt+=Math.max(-dt/.7,Math.min(dt/.8,(x.buckled?1:0)-x.belt))
    x.past=x.h>=verify-1e-6
    if(D&&!x.past)x.cycled=true
    const f=this.fault('prox');x.sensed=x.lock&&x.past&&!(f&&f.train===t.id&&f.seat===k&&D)
   }
   if(D)this.unload(D,t,dt)
  }
 },
 // Riders open their belts once the bars are up and get off to the middle, the
 // nearer seat first.
 unload(D,t,dt){
  t.seats.forEach((x,k)=>{
   const p=x.p;if(!p||!D.parked||x.h>.3||!(p.state==='riding'||p.off)||p.aidUntil>this.time)return
   p.unbeltAt??=this.time+.3+this.random()*1.3
   if(x.buckled){if(this.time>=p.unbeltAt)x.buckled=false;return}
   const near=D.side>0?0:1,r=Math.floor(k/SEATS),q=t.seats[r*SEATS+near]
   if(k%SEATS!==near&&q.p&&(q.p.state==='riding'||q.p.off)&&!(q.p.aidUntil>this.time))return
   p.standAt??=this.time+.15+this.random();if(this.time<p.standAt)return
   p.standAt=p.unbeltAt=null
   const off=p.off,at=seatPlace(D,k);x.p=null;x.checked=false;if(x.soiled){x.soiled=false;x.dirty=true}
   p.state='leave';p.from=D.i;p.x=at.x+.2;p.z=at.z;p.heading=D.side>0?Math.PI:0;if(p.rode&&(p.id*7919%100)<9)p.shaky=5
   if(off&&guestIssues[p.issue?.kind]?.seat){x.out=true;x.outUntil=this.time+(x.leak?1e9:360)}
   if(off&&!p.early){this.riderStats.removed++;feed(this,placeName(D)+' · '+seatName(k)+' · guest '+(guestIssues[p.issue?.kind]?.say||'gets off')+' and is walked to the exit.',{who:placeName(D)})}
   go(p,[[p.x,D.side*(station.middle-.3)],...wayOut(D,p.x,sway(p.id,5))]);this.walkers.push(p)
  })
 },
 guestPace(w){
  let v=w.assistance?.8:1.2*Math.max(.84,Math.min(1.13,(w.pace??1.56)/1.56))
  if(w.shaky>0&&w.state==='leave'){v*=.62;w.shaky-=1/20}
  const q=w.path?.[0];if(!q)return v
  const dx=q.x-w.x,dz=q.z-w.z,n=Math.hypot(dx,dz);if(n<.05)return v
  for(const o of this.walkers){
   if(o===w||o.state!==w.state||!o.path?.length)continue
   const ax=o.x-w.x;if(ax>.75||ax<-.75)continue
   const az=o.z-w.z,d=Math.hypot(ax,az);if(d>.75||d<.01||(ax*dx+az*dz)<.72*d*n)continue
   const p=o.path[0],bx=p.x-o.x,bz=p.z-o.z,m=Math.hypot(bx,bz);if(m<.05||(bx*dx+bz*dz)<.3*m*n)continue
   v=Math.min(v,Math.max(.35,1.6*(d-.32)))
  }
  return v
 },
 goAway(w,D,r){go(w,wayBack(D,r))},
 afterDispatch(t){
  for(const x of t.seats){if(x.p&&x.p.item&&x.p.keepsItem){this.lostItems++;this.riderStats.items++;x.p.keepsItem=false;x.p.item=null}if(x.p)x.p.rode=true}
  if(!t.seats.some(x=>x.p)&&this.testCycles>0)this.testCycles--
  if(this.busySince!=null)this.stats.busyIntervals.push(this.time-this.busySince)
  this.busySince=this.line&&this.line.people.length>=SEATCOUNT*2?this.time:null
  for(const c of this.crews)if(c.dock===t.from){c.signal=null;c.checked.clear()}
 },
 arrivedPlatform(t,D,moved){
  t.from=D.i;for(const c of this.crews)if(c.dock===D.i){c.signal=null;c.checked.clear();c.offAt=null}
  for(const x of t.seats)x.checked=false
  if(!moved)this.rideAftermath(t,D)
 },
 // ---- The crew.
 crewStep(dt){
  for(const c of this.crews){
   c.t+=dt
   if(c.path.length&&!this.letsBy(c,dt)){stepWalk(c,dt,1.5);if(!c.path.length&&c.face!=null)c.heading=c.face}
   const D=this.docks[c.dock],t=D.train
   if(c.action){
    const a=c.action,was=a.t;a.t+=dt
    if(a.kind==='check')t&&t.phase==='dock'?this.checkStep(c,a,was,t):a.t=a.len
    if(a.t>=a.len){c.action=null;this.finishAction(c,a,D,t)}
   }
   if(!c.player)this.crewAI(c,D,t)
  }
 },
 letsBy(c,dt){
  if(c.player)return false
  const q=c.path[0],ux=q.x-c.x,uz=q.z-c.z,l=Math.hypot(ux,uz)||1;let near=false
  for(const w of this.walkers){
   const dx=w.x-c.x;if(dx>.75||dx<-.75)continue
   const dz=w.z-c.z,d=Math.hypot(dx,dz);if(d<.75&&(dx*ux+dz*uz)/l>.3*d)near=true
  }
  c.held=near?(c.held??0)+dt:0;return near&&c.held<3.5
 },
 // Along the train, clear of the roof's columns.
 walk(c,x,z,face=null){
  c.face=face;const side=this.docks[c.dock].side,l=side*4.28
  go(c,c.post==='panel'&&Math.abs(x-c.x)>.9?[[c.x+Math.sign(x-c.x)*.3,l],[x-Math.sign(x-c.x)*.3,l],[x,z]]:[[x,z]])
 },
 home(c){const q=crewSpots[this.crews.indexOf(c)];if(dist(c,q)>.12){this.walk(c,q.x,q.z,q.heading);return false}if(!c.signal)c.heading=q.heading;return true},
 pushPanel(c,D,id,len=.55){if(!this.home(c))return;c.heading=D.side>0?0:Math.PI;c.action={kind:'panel',id:D.id,button:id,t:0,len}},
 thumb(c,kind){c.signal=kind;c.signalAt=this.time;this.event('thumb')},
 crewAI(c,D,t){
  if(c.action||c.path.length)return
  this.findTask(c,D,t)
  if(c.task){this.taskStep(c,D,t);return}
  const panel=c.post==='panel',idle=!this.inService(D)&&!t
  // Trying the E-stops, or the ride put away: nothing else to do here.
  if(this.estopTest&&panel)return
  if(idle||!t||this.evac||this.shutdown)return void this.home(c)
  // A train that comes off, or one of a ride that stands for a change, stays
  // as it is once it is empty; from the rear place it moves up, so the next one
  // can come in.
  if(D.parked&&!t.seats.some(x=>x.p)&&t.duty==='off'){if(panel&&D.gates==='open')this.pushPanel(c,D,'gates');else if(panel&&!(D.letUp>0)&&this.canBringUp(D)&&!this.leavingAt(D))this.pushPanel(c,D,'advance');else this.home(c);return}
  // The ride stands for a while: whoever sits in the station gets off.
  if(panel&&this.allOff&&D.parked&&!(D.letUp>0)&&!this.stopBlock&&!this.boardingAt(D)){
   if(D.gates==='open'){this.pushPanel(c,D,'gates');return}
   const in_=t.seats.filter(x=>x.p?.state==='seated'&&!x.p.off)
   if(in_.length){for(const x of in_)x.p.off=x.p.early=true;feed(this,placeName(D)+' · the riders get off again while the ride stands.',{who:placeName(D)})}
   if(t.seats.some(x=>x.p?.off&&x.lock&&x.h>.3)){this.pushPanel(c,D,'park');return}
  }
  const partner=this.crewOf(D,panel?'gates':'panel')
  // The panel's operator parks the train and works the gates.
  if(panel){
   if(this.unconfirmed.has(D.id)&&!this.stopBlock&&this.powered){this.pushPanel(c,D,'reset');return}
   if(this.stopBlock)return void this.home(c)
   if(!D.parked){
    if(this.time-D.at<=.8)return
    // The place in front is free or about to be: this one goes up there first.
    if(this.canBringUp(D)){this.pushPanel(c,D,'advance');return}
    if(D.n===2&&this.docks[dockAt(D.side,1).i].go==='solo')return void this.home(c)
    this.pushPanel(c,D,'park');return
   }
   if(D.letUp>0)return
   const riders=t.seats.some(x=>x.p?.state==='riding'||x.p?.off)||this.leavingAt(D),dirty=t.seats.some(x=>x.dirty)
   // Before the ride opens the gates are tried once, with nobody at them.
   if(!this.opened&&!D.verified&&!D.go&&this.opening?.tried&&this.opening.tried[D.i]!=='done'){
    if(D.gates==='close'&&!this.opening.tried[D.i]){this.pushPanel(c,D,'gates');return}
    if(D.gates==='open'){if(D.gatePos.every(g=>g>.9)&&this.time-c.triedAt>1.6)this.pushPanel(c,D,'gates');else if(!(this.time-c.triedAt<9))c.triedAt=this.time;return void this.home(c)}
   }
   if(!D.verified&&!D.go){
    const free=this.freeSeats(D,t),any=free.some((n,r)=>n&&this.lane(D.i,r).length),coming=this.walkers.some(w=>w.state==='toLane'&&w.dock===D.i&&free[w.lane])
    const board=!riders&&!dirty&&any&&!this.allOff&&!this.weatherHold&&!this.closed&&!D.empty&&!this.testing&&!this.noLoad(t)
    if(D.gates==='close'&&board&&!t.seats.some(x=>x.checked)){this.pushPanel(c,D,'gates');return}
    if(D.gates==='open'){
     if(!any&&!this.walkers.some(w=>w.state==='board'&&w.dock===D.i&&Math.abs(w.z)>station.gate-.8)&&(!coming||this.time-D.boardAt>7))this.pushPanel(c,D,'gates')
     return void this.home(c)
    }
    const seated=t.seats.some(x=>x.p)
    if(riders||dirty)return void this.home(c)
    if(!seated&&!D.empty){if((this.noLoad(t)||!any&&!coming)&&this.sendEmpty(D))D.empty=true;else return void this.home(c)}
   }
  }
  if(!D.parked||D.gates==='open'||!D.gatesShut&&D.gatePos.some(g=>g>.5)||this.boardingAt(D)||D.letUp>0||D.verified&&!panel)return void(c.signal==='clear'||this.home(c))
  if(t.seats.some(x=>x.p?.state==='riding'||x.p?.off)||this.leavingAt(D))return void this.home(c)
  // A player at the panel says so by starting on the empty seats.
  if(!t.seats.some(x=>x.p)&&!D.empty&&partner.player&&partner.checked.size&&this.sendEmpty(D))D.empty=true
  if(!t.seats.some(x=>x.p)&&!D.empty)return void this.home(c)
  if(!D.verified){
   const next=seatsOf(D,c.post).filter(k=>!c.checked.has(k)||t.seats[k].h<verify).sort((a,b)=>Math.abs(seatSpot(D,a,c.post).x-c.x)-Math.abs(seatSpot(D,b,c.post).x-c.x))[0]
   if(next!=null){if(t.seats[next].p&&!(t.seats[next].p.sitT>2.2))return;c.signal=null;this.reach(c,D,next);return}
   if(!this.home(c))return
   if(c.signal!=='clear'&&seatsOf(D,c.post).every(k=>proven(t.seats[k]))){this.thumb(c,'clear');return}
   if(panel&&partner.signal==='clear'&&(partner.player||partner.checked.size>=ROWS)&&c.signal==='clear'&&this.time-c.signalAt>.7&&t.seats.every(proven))this.pushPanel(c,D,'verify')
   return
  }
  // While a train is changed the next one waits.
  if(panel&&!D.go&&this.holdTrains)return void this.home(c)
  if(panel&&!D.go){
   // Together with the other train of the side; alone with three trains on one
   // station, or when nobody sits in the other one.
   const q=this.docks[dockAt(D.side,D.n===1?2:1).i]
   this.pushPanel(c,D,D.n===1&&(this.desk.fleet==='three'||q.train&&q.parked&&!q.train.seats.some(x=>x.p)&&!q.go&&this.time-D.at>60)?'advance':'dispatch')
  }
 },
 // An empty train goes only when another one needs its place, when the other of
 // its side waits for it, or as a test.
 sendEmpty(D){return this.testCycles>0||this.noLoad(D.train)||this.fleet.some(o=>o.phase==='held'&&o.side===D.side&&this.time-o.heldAt>4)||this.docks.some(q=>q.side===D.side&&q!==D&&q.go==='pair')},
 freeSeats(D,t){return Array.from({length:ROWS},(_,r)=>[0,1].filter(i=>{const x=t.seats[r*SEATS+i];return !x.p&&!x.out&&!x.dirty&&x.h<.3&&!this.walkers.some(w=>w.state==='board'&&w.dock===D.i&&w.lane===r&&w.seat===i)}).length)},
 reach(c,D,k){
  const q=seatSpot(D,k,c.post),face=(c.post==='panel')===(D.side>0)?0:Math.PI
  if(dist(c,q)>.12){this.walk(c,q.x,q.z,face);return}
  c.heading=face;c.action={kind:'check',k,train:D.train.id,t:0,len:this.checkTime(D,k,.95)*(.8+.45*sway(this.time,k))}
 },
 checkTime(D,k,len){const x=D.train?.seats[k];return x&&!x.p&&!x.buckled?1.6:len},
 // Both hands pull up on the bar after a push, then one on the belt; an empty
 // seat gets its bar down and its belt fastened.
 checkStep(c,a,was,t){
  const x=t.seats[a.k],hump=(u,b,e)=>u<b||u>e?0:Math.sin((u-b)/(e-b)*Math.PI),u=a.t/a.len
  x.pull=hump(u,.12,.5);x.tug=x.belt>.5?hump(u,.58,.95):0
  if(!x.p&&!x.buckled&&u>=.42&&x.h>.7){x.buckled=true;this.event('belt')}
  if(was<=0){a.from=x.h;x.push=x.h<.5?1.1:.55;this.event('tug')}
  if(was/a.len<.6&&u>=.6&&x.belt>.5)this.event('belt')
  if(u>=1)x.pull=x.tug=0
 },
 finishAction(c,a,D,t){
  if(a.kind==='panel'){this.dockPress(D.i,a.button,c.player?'player':'crew');return}
  if(this.finishTask(c,a,D,t))return
  if(a.kind!=='check'||!t||t.id!==a.train)return
  const x=t.seats[a.k],off=this.settleSeat(c,D,a.k)
  if(off==='again'){if(!c.player)c.action={kind:'check',k:a.k,train:t.id,t:0,len:1.3};return}
  if(off){if(!c.player)c.task={kind:'off',k:a.k,id:x.p.id};return}
  if((x.h<verify||!x.p&&!x.buckled)&&!x.leak&&!c.player&&(a.tries??0)<4){c.action={kind:'check',k:a.k,train:t.id,t:0,len:this.checkTime(D,a.k,1),tries:(a.tries??0)+1};return}
  if(!x.lock)return
  if(!x.cycled){if(c.player)this.tell(seatName(a.k)+' · it has not been up since the last ride, so it does not verify. Push PARK TRAIN to let them up.');return}
  if(!x.p&&!x.buckled){if(c.player)this.tell(seatName(a.k)+' · empty, and its belt is still open. Once more.');return}
  c.checked.add(a.k);x.checked=true;this.event('check')
  if(c.player&&this.notice?.at!==this.time)this.tell(seatName(a.k)+' · '+(x.p?this.barText(x)+', belt fastened.':'empty, bar down and belt fastened.'))
 },
 barText(x){const d=x.h-verify;return d<-1e-6?'bar short of its minimum position':d<.04?'bar just past its minimum position':d<.14?'bar down, past its minimum position':'bar snug, well past its minimum position'},
 // ---- The player on a platform.
 attendantAction(kind,k){
  const c=this.crews[this.playerCrew];if(!c||c.action)return false
  const D=this.docks[c.dock],t=D.train
  if(kind==='panel'){
   const q=crewSpots[this.playerCrew];if(c.post!=='panel'||dist(c,q)>1.2||!panelButtons.includes(k))return false
   if(k==='estop')return this.dockPress(D.i,'estop','player')
   c.action={kind,id:D.id,button:k,t:0,len:.3};return true
  }
  const by=k=>seatsOf(D,c.post).includes(k)&&dist(c,seatSpot(D,k,c.post))<=1.2
  if(kind==='check'){if(!t||t.v||!D.parked||D.letUp>0||!by(k))return false;c.action={kind,k,train:t.id,t:0,len:this.checkTime(D,k,1)};return true}
  if(kind==='clean'){if(!t||!t.seats[k].dirty||t.seats[k].p||!by(k))return false;c.action={kind,k,t:0,len:12};return true}
  return false
 },
 signal(kind){
  const c=this.crews[this.playerCrew];if(!c)return
  const D=this.docks[c.dock],t=D.train
  if(kind==='clear'&&seatsOf(D,c.post).some(k=>!c.checked.has(k)))noteConduct(this,'prematureClear','','attendant')
  if(kind==='open'&&t)for(const k of seatsOf(D,c.post))if(Math.abs(seatSpot(D,k,c.post).x-c.x)<.6){const p=t.seats[k].p;if(p?.issue?.found&&guestIssues[p.issue.kind]?.off)p.off=true}
  this.thumb(c,kind)
 },
 // ---- The simulated operator at the launch panel.
 operatorAI(dt){
  const ai=this.ai,d=this.desk;ai.wait-=dt;if(ai.wait>0)return
  ai.wait=.45+this.random()*.45
  if(this.crews.some(c=>c.signal==='stop')&&!this.estopIn&&this.trains.some(t=>['home','out','advance'].includes(t.phase))){this.press('estop');ai.estopAt=this.time;return}
  if(d.estop){ai.estopAt??=this.time;if(this.time-ai.estopAt>9&&!this.activeFaults.some(f=>f.needsTech||f.cause()))this.press('estop');return}
  if(!this.powered){if(!d.estop)this.darkAI();return}
  if(this.estopIn){if(this.estopTest)this.openingAI();return}
  // Maintenance has asked for the ride to stand: the trains that are out are
  // launched and come home first.
  const hold=this.wantStop&&this.run
  if(hold&&!this.stopping&&(this.courseClear||this.time-this.stopAt>150||this.standing.length)){this.press('rideStop');ai.wait=1;return}
  if(this.latched||this.alarms.length||this.mended){
   // Reads what came up first; a fault that is over needs the key.
   if(!ai.reading){ai.reading=true;ai.wait=2+this.random()*1.6;return}
   // With riders in the station the panel is re-armed even so: their bars come
   // up, and they get off before anybody locks the ride out.
   // One that is only noted does not hold anything up.
   if(!this.standing.some(f=>f.needsTech||f.cause())||this.latched&&this.allOff&&this.toLetOff){if(this.latched||this.standing.length||this.mended)this.turn('power','reset');else this.press('launchReset');ai.reading=false;ai.wait=1.2}
   return
  }
  ai.reading=false
  // While anybody is out there, or a gate to the track stands open, nothing is
  // started.
  if(!this.run&&(this.wantStop||this.techOut||this.wrench&&this.gateOpen))return
  if(!hold&&(this.openingAI()||this.closingAI()||this.changeAI()))return
  if(d.manual&&d.mode==='man'||d.mode!=='auto'){if(!d.keys.mode)this.putKey('mode');else this.turn('mode','auto');ai.wait=1;return}
  if(!this.run){if(!this.startBlock&&!(this.closing&&this.closed))this.press('rideStart');ai.wait=1;return}
  if(this.stopping)return
  const b=[...this.unconfirmed].find(b=>!/^[LR]\d/.test(b)||this.time-(ai.estopAt??0)>16)??(this.trains.some(t=>t.phase==='settle'&&!t.settled)?'launch':null)
  if(b){this.press('reset:'+b);ai.wait=.8;return}
  if(!this.autoRun){if(!this.autoBlock)this.press('autoStart');return}
  if(this.frontWanted){this.press('switchAuto');return}
  if(d.dispatchL){if(this.twoHand<.5)return;this.press('dispatchL',false);this.press('dispatchR',false);ai.wait=2;return}
  const t=this.launchTrain;if(!t||t.phase!=='ready')return
  // A weak push the last time, or the first of a cold morning: with boost.
  if((t.again||this.sinceStart<2||this.launchLog[0]?.low)&&!this.boost){if(!d.keys.boostKey){this.putKey('boostKey');return}if(!d.boostKey){this.turn('boostKey',true);return}this.press('boost');t.again=false;return}
  if(!this.launchReady||this.time-t.readyAt<1.2)return
  if(this.spielAt<t.readyAt){this.press('spiel');ai.wait=1;return}
  this.press('dispatchL');this.press('dispatchR');ai.wait=.2
 }
}
