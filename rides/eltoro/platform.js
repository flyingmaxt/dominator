// El Toro's platform: the row lanes behind the entrance gates, boarding,
// unloading, the attendants' checks and the simulated crew. DOM-free;
// installed on the simulator by sim.js.
//
// From the player's photograph of the station (2006) and the two front-row
// videos: silver railing with the gates in it 2.4 m from the middle of the
// track, the yellow stripe along the load edge and the yellow beam along the
// unload edge, seven barred arches in the unload wall with "Please exit
// quickly" signs whose hands point to the rear corner, the height gauge at the
// front end of the load side, and the booth behind a stucco half wall at the
// front of the unload side. Its walls are in the laser scan, and so is the
// handrail of the way in behind the rear wall. The lanes, the walking routes,
// the way down outside and every timing are game estimates.
//
// The player: the booth is at the front of the unload side, and there is one
// ENABLE, at the rear of the load side. The entrance gates are the
// operator's, on the panel.
import {feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {guestIssues,verify,proven} from './guests.js'
import {CARS,ROWS,SEATS,PERCAR,seatZ,rowX,P,ground,halfWidth} from './track.js'
import {stairs,onStairs} from './stairs.js'

const aisle=r=>rowX(r)+.34                // where a foot goes into a row
export const station={
 front:14.2,rear:-16.3,P,wall:.7,         // the end walls' inner faces
 left:-3.26,right:5.87,                   // unload and load wall, inner faces
 edge:.9,                                 // the platform's edges along the train
 strip:.3,beam:.17,                       // yellow stripe on the load side, yellow beam on the unload side
 aisle,gate:r=>rowX(r)+.12,gateW:.66,
 gateZ:2.38,waitZ:2.72,cornerZ:3.9,walkZ:4.35,wallZ:5.35,
 height:{x:10.2,z:2.23},                  // the yellow height gauge
 // Out: along the unload side to the rear corner, through the wall there and
 // down beside the building.
 exitZ:-1.95,exitDoor:{x0:-15.4,x1:-13.7},
 stairs:{load:{top:[-20.4,4.95],foot:[-26.2,4.95]},exit:{top:[-12.9,-4.45],foot:[-7.2,-4.45],out:[[15.8,-4.45],[17.6,-1.2],[17.6,6],[26,16]]}},
 thumbsOut:true,
 // The booth: a wooden floor two steps up behind the half wall, from the front
 // wall back to where the train's nose stands. The panel on its post against the inside of
 // the half wall, the yellow desk beside it, toward the front.
 booth:{x0:9.1,x1:14.2,z0:-3.26,z1:-1.2,wall:1.62,step:.2,floor:P+.4,door:{x0:9.1,z0:-3.1,z1:-1.35}},
 console:{x:10.15,z:-2.12},desk:{x:11.75,z:-2.12},
 // Attendants: each their half of a side. The one at the rear of the load
 // side has the ENABLE.
 posts:{
  rearLoad:{side:0,name:'REAR LOAD',at:{x:-9.55,z:2.2},spot:{x:-9.42,z:1.72},face:1.85,watch:1.77,hand:'R',enable:true},
  frontUnload:{side:1,name:'FRONT UNLOAD',spot:{x:6.7,z:-2.72},face:0,watch:-.7},
  frontLoad:{side:0,name:'FRONT LOAD',spot:{x:9.05,z:1.72},face:2.9,watch:2.65},
  rearUnload:{side:1,name:'REAR UNLOAD',spot:{x:-6.6,z:-2.72},face:.4,watch:1.5}
 },
 crew:[{post:'rearLoad',rows:[9,10,11,12,13,14,15,16,17]},{post:'frontUnload',rows:[0,1,2,3,4,5,6,7,8]},{post:'frontLoad',rows:[0,1,2,3,4,5,6,7,8]},{post:'rearUnload',rows:[9,10,11,12,13,14,15,16,17]}],
 crewOfTwo:[{post:'rearLoad',rows:Array.from({length:ROWS},(_,r)=>r)},{post:'frontUnload',rows:Array.from({length:ROWS},(_,r)=>r)}]
}
export const panelIds=['rearLoad']
// What engine/cast.js looks up while somebody holds an ENABLE.
station.panels=Object.fromEntries(panelIds.map(id=>[id,station.posts[id]]))
// The head of the queue, inside the opening at the rear of the load side.
export const entry=[-14.6,4.95]
export const laneDepth=4                  // guests waiting behind a gate: this train's two and the next one's
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const clearZ=1.02                         // past this a guest is off the train
// Each side looks after the seat next to it: 2 from the load side, 1 from the unload side.
export const sideSeats=[[1],[0]]
const sideOf=k=>k%SEATS?0:1
export const crewSeats=c=>c.rows.flatMap(r=>sideSeats[c.side].map(i=>r*SEATS+i))
// People are not clockwork: 0–1, the same for the same moment and seat.
const sway=(t,k)=>{const v=Math.sin(t*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
export const seatName=k=>'Row '+(Math.floor(k/SEATS)+1)+' seat '+(k%SEATS+1)

export function installPlatform(s){
 Object.assign(s,{
  lanes:Array.from({length:ROWS},()=>[]),gates:Array(ROWS).fill(0),gateCmd:Array(ROWS).fill(false),
  panels:Object.fromEntries(panelIds.map(k=>[k,{estop:false,enable:false,made:false}])),
  walkers:[],binItems:[],lostFound:[],
  crews:(s.attendants===2?station.crewOfTwo:station.crew).map(({post,rows:own})=>{const {side,spot,watch}=station.posts[post];return {post,panel:post,own,rows:[...own],side,x:spot.x,z:spot.z,heading:watch,path:[],action:null,task:null,holding:null,signal:null,checked:new Set(),player:false,t:0}}),
  op:{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:0,stride:0},
  playerCrew:-1,ai:{wait:0}
 })
}
// Off the platform: back along the unload side to the corner the signs point
// to, out through the wall and down.
export function exitRoute(x){
 const e=station.stairs.exit,d=(station.exitDoor.x0+station.exitDoor.x1)/2
 return [...(x>-9?[[-9.2,station.exitZ-.35]]:[]),[-11.5,-2.55],[d,-2.6],[d,-4.45],e.top,e.foot,...e.out]
}
// Height of the floor under a walker: the deck, the booth's floor, the stairs, or the ground.
const decks=[[station.rear-.7,station.front+.7,station.left-.4,station.right+.3],[-20.5,station.rear-.6,4.05,5.85],[-15.6,-12.8,-5.2,station.left]]
export const inBooth=(x,z)=>{const b=station.booth;return x>b.x0-.05&&x<b.x1&&z>b.z0&&z<b.z1+.05}
export const onDeck=(x,z)=>decks.some(d=>x>d[0]&&x<d[1]&&z>d[2]&&z<d[3])
const boothStep=(x,z)=>{const b=station.booth;return x>b.x0-.36&&x<=b.x0&&z>b.z0&&z<b.z1-.1}
export function levelAt(x,z){return inBooth(x,z)?station.booth.floor:boothStep(x,z)?P+station.booth.step:onDeck(x,z)?P:onStairs(stairs.load,x,z)??onStairs(stairs.exit,x,z)??ground(x,z)}
// Routes are lists of {x,z}. A person walks them at pace.
function go(p,points){p.path=points.map(([x,z])=>({x,z}))}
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
export const platformMethods={
 // ---- Guests.
 platformStep(dt){
  this.line?.update(dt,null,SEATS)
  this.fillLanes()
  this.gateStep(dt)
  this.guestStep(dt)
  this.seatStep(dt)
  this.fenceStep(dt)
  this.fidgets(this.stationTrain,dt)
  this.crewStep(dt)
  if(this.role!=='operator')this.operatorAI(dt)
 },
 fillLanes(){
  if(!this.line||this.closed)return
  const lane=this.lanes.map((l,r)=>[l.length+this.walkers.filter(w=>w.lane===r&&w.state==='toLane').length,sway(this.line.served??0,r),r]).sort((a,b)=>a[0]-b[0]||a[1]-b[1])[0]
  const space=Math.min(SEATS,laneDepth-lane[0])
  if(space<1)return
  const line=this.line
  // With the standby line empty, Fast Lane guests at the merge walk straight in.
  const fastOnly=!line.people.length&&!line.overflow.length&&line.fast.length&&line.fast[0].d<=line.fastSlot(0)+.01
  const n=fastOnly?Math.min(space,line.fast.filter((p,i)=>p.d<=line.fastSlot(i)+.01).length):Math.min(space,Math.max(1,line.staged))
  if(!fastOnly&&!line.ready(n))return
  if(fastOnly)line.fastServed+=n
  for(const p of fastOnly?line.fast.splice(0,n):line.take(n)){
   const r=lane[2],w={...p,x:entry[0],z:entry[1],heading:Math.PI/2,state:'toLane',lane:r,joinedAt:this.time}
   this.prepareGuest(w)
   // No bags on El Toro (the sign in the video); a phone in the hand it is.
   w.noBelt=this.random()<.08;w.item=this.random()<.06?'phone':null;w.keepsItem=!!w.item
   const a=station.gate(r),z=station.walkZ+.45*sway(w.id,3)
   go(w,[[entry[0]+.7,z],[a,z],[a,station.cornerZ]])
   this.walkers.push(w)
   this.stats.wait+=Math.max(0,this.line.clock-(p.joined??this.line.clock));this.stats.served++
  }
 },
 // Guests wait two abreast.
 laneSpot(r,i){return {x:station.gate(r)+(i%2?.2:-.2),z:station.waitZ+.12+(i>>1)*.62}},
 // The entrance gates: one to a row, all of them on the selector of the
 // operator's panel, and only with a train standing at the platform. A gate
 // does not swing shut on somebody walking through it.
 get gateBlock(){const st=this.stationTrain;return this.estopIn||this.latched?'E-STOP':!st?'NO TRAIN IN STATION':st.v?'TRAIN MOVING':null},
 gateStep(dt){
  const open=this.desk.gates==='open'&&this.desk.power&&!this.gateBlock,was=this.gateCmd[0]
  if(open!==was)this.event(open?'gatesOpen':'gatesShut')
  for(let r=0;r<ROWS;r++){
   this.gateCmd[r]=open
   const through=this.walkers.some(w=>w.state==='board'&&w.lane===r&&w.z>station.gateZ-.6)
   let to=open||through?1:0
   // One that sticks half way: the load attendant pushes it shut.
   const g=this.gremlins.gate
   if(g?.r===r&&!open&&(g.t!=null||this.gates[r]>.3)){
    g.t=(g.t??0)+dt;to=.16
    if(!g.told&&g.t>3){g.told=true;feed(this,'The row '+(r+1)+' gate has not closed. The attendant pushes it shut.',{who:'Load'})}
    if(g.t>9){this.gremlins.gate=null;to=0}
   }
   this.gates[r]+=Math.max(-dt/1.1,Math.min(dt/.9,to-this.gates[r]))
  }
 },
 // ---- The one ENABLE. It flashes: every restraint verified, not held.
 enableWanted(id){return this.enablePermit&&this.enablePanels.includes(id)&&!this.panels[id].made},
 // Pressed before the restraints were proven it does not count: it must be
 // let go and pressed again.
 dropEnables(){for(const k of panelIds)this.panels[k].made=false},
 releaseEnable(c){if(!c.holding)return;const p=this.panels[c.holding];p.enable=p.made=false;c.holding=null},
 // Held, not latched: value true while it is down.
 panel(id,button,value){
  const p=this.panels[id],info=station.posts[id];if(!p||!this.desk.power||button!=='enable')return false
  const down=value??true
  if(down===p.enable)return false
  p.enable=down;p.made=down&&this.enablePermit
  if(!down)return true
  if(p.made){this.record('ENABLE · '+info.name);this.event('enable')}
  return p.made
 },
 guestStep(dt){
  const st=this.stationTrain
  // Guests in the lanes shuffle to the front.
  this.lanes.forEach((l,r)=>l.forEach((w,i)=>{
   const q=this.laneSpot(r,i)
   if(!w.path?.length&&dist(w,q)>.05)go(w,[[q.x,q.z]])
   if(stepWalk(w,dt,.9))w.heading=Math.PI
  }))
  for(const w of [...this.walkers]){
   if(w.state==='evac')continue                     // walked out by the crew: evac.js
   const arrived=stepWalk(w,dt,this.guestPace(w)),out=()=>this.walkers.splice(this.walkers.indexOf(w),1)
   if(w.state==='toLane'&&arrived){w.state='lane';out();this.lanes[w.lane].push(w)}
   else if(w.state==='away'&&arrived)out()
   else if(w.state==='return'&&arrived){w.state='lane';out();this.lanes[w.lane].unshift(w)}
   else if(w.state==='board'&&arrived){
    if(!st){continue}
    const x=st.seats[w.lane*SEATS+w.seat]
    if(x.p||x.h>.25)continue
    x.buckled=false;x.p=w;w.state='seated';w.sitT=0;out()
   }else if(w.state==='leave'&&arrived)out()
  }
  for(const p of this.walkers)p.heading??=0
  // Boarding: an open gate lets its lane walk to the row, the far seat first.
  if(st&&!st.v&&!this.locked)this.lanes.forEach((l,r)=>{
   if(this.gates[r]<.85||!this.gateCmd[r])return
   while(l.length&&!l[0].path?.length){
    const used=new Set(this.walkers.filter(w=>w.state==='board'&&w.lane===r).map(w=>w.seat))
    for(let i=0;i<SEATS;i++){const x=st.seats[r*SEATS+i];if(x.p||x.out||x.dirty||x.h>.25)used.add(i)}
    let seat=-1;for(let i=0;i<SEATS;i++)if(!used.has(i)){seat=i;break}
    if(seat<0||(st.boarded??=Array(ROWS).fill(0))[r]>=SEATS)break
    this.boardAt=this.time;st.boarded[r]++
    const w=l.shift();w.state='board';w.seat=seat
    const a=station.aisle(r)
    go(w,[[station.gate(r),station.gateZ-.35],[a,1.12],[a,seatZ(seat)]])
    this.walkers.push(w)
   }
  })
 },
 boardingNow(){return this.walkers.some(w=>w.state==='board')},
 seatStep(dt){
  for(const t of this.trains){
   for(let k=0;k<t.seats.length;k++){
    const x=t.seats[k],p=x.p,stop=this.stopOf(x)
    let target=x.h
    if((t.phase==='station'||this.evac?.train===t.id)&&!x.lock){
     // Let go, a bar rises by itself; whoever is staying holds theirs down.
     if(!p)target=0
     else if(p.state==='seated'&&!p.off){p.sitT+=dt;if(p.sitT>1.4)target=Math.max(x.h,stop-p.slack);else target=0}
     else target=0
    }
    // Shut, the valves still let a bar down.
    else if(t.phase==='station'&&p?.state==='seated'&&!p.off&&!x.leak){p.sitT+=dt;if(p.sitT>1.4)target=Math.max(x.h,stop-p.slack)}
    if(x.push>0){x.push-=dt;target=Math.max(target,stop)}
    if(x.lock)target=Math.max(target,x.h)
    x.h+=Math.max(-dt/1.1,Math.min(dt/.7,target-x.h))
    if(p&&p.state==='seated'&&!p.off&&!x.buckled&&!p.noBelt&&!x.checked&&!(p.issue?.kind==='unbuckle'&&p.issue.done)&&p.sitT>2.6+p.id%3)x.buckled=true
    // The belt itself takes a moment either way.
    x.belt+=Math.max(-dt/.7,Math.min(dt/.8,(x.buckled?1:0)-x.belt))
    // past: the bar is down past its minimum position, shut or not. sensed:
    // and shut there.
    x.past=x.h>=verify-1e-6
    // cycled: seen open in the station since the train was released there.
    if(t.phase==='station'&&!t.v&&!x.lock&&!x.past)x.cycled=true
    if(x.lock&&x.past){const f=this.fault('prox');x.sensed=!(f&&f.seat===k&&t.phase==='station')}
    else x.sensed=false
   }
  }
  // Unloading: once released, riders open their belts, let the bar up and
  // leave toward the unload side, each in their own time.
  const st=this.stationTrain
  if(st)st.seats.forEach((x,k)=>{
   const p=x.p
   if(!p||x.lock||!(p.state==='riding'||p.off))return
   if(p.aidUntil>this.time)return
   p.unbeltAt??=this.time+.35+this.random()*1.5
   if(x.buckled){
    if(this.time<p.unbeltAt)return
    const i=p.issue
    if(i?.kind==='jam'&&!i.done){if(!i.seen){i.seen=true;feed(this,seatName(k)+' · the belt buckle has jammed. The attendant opens it.',{who:sideOf(k)?'Unload':'Load'})}return}
    x.buckled=false;return
   }
   if(x.h>.2)return
   // The seat by the platform goes first.
   if(k%SEATS&&st.seats[k-1].p&&(st.seats[k-1].p.state==='riding'||st.seats[k-1].p.off)&&!(st.seats[k-1].p.aidUntil>this.time))return
   p.standAt??=this.time+.15+this.random()*1.1
   if(this.time<p.standAt)return
   p.standAt=p.unbeltAt=null
   const off=p.off
   x.p=null;x.checked=false;if(x.soiled){x.soiled=false;x.dirty=true}
   const r=Math.floor(k/SEATS),a=station.aisle(r)
   p.state='leave';p.x=rowX(r)+.12;p.z=seatZ(k%SEATS);p.heading=Math.PI;if(p.rode&&(p.id*7919%100)<9)p.shaky=5
   if(off&&guestIssues[p.issue?.kind]?.seat){x.out=true;x.outUntil=this.time+(x.leak?1e9:360);x.latch=null}
   if(off){this.riderStats.removed++;feed(this,seatName(k)+' · guest '+(guestIssues[p.issue?.kind]?.say||'gets off')+' and is walked to the exit.',{who:sideOf(k)?'Unload':'Load'})}
   go(p,[[a,p.z],[a-.1,-1.2],[a-.7,station.exitZ-.25+.5*sway(p.id,5)],...exitRoute(a)])
   this.walkers.push(p)
  })
 },
 // How fast a guest walks: everybody at their own pace, a few of them wobbly
 // for the first steps off the ride, nobody through the one ahead of them.
 guestPace(w){
  let v=w.assistance?.8:1.15*Math.max(.84,Math.min(1.13,(w.pace??1.56)/1.56))
  if(w.shaky>0&&w.state==='leave'){v*=.62;w.shaky-=1/20}
  const q=w.path?.[0];if(!q)return v
  const dx=q.x-w.x,dz=q.z-w.z,n=Math.hypot(dx,dz);if(n<.05)return v
  for(const o of this.walkers){
   if(o===w||o.state!==w.state||!o.path?.length)continue
   const ax=o.x-w.x,az=o.z-w.z,d=Math.hypot(ax,az);if(d>.75||d<.01||(ax*dx+az*dz)<.72*d*n)continue
   const p=o.path[0],bx=p.x-o.x,bz=p.z-o.z,m=Math.hypot(bx,bz);if(m<.05||(bx*dx+bz*dz)<.3*m*n)continue     // coming the other way
   v=Math.min(v,Math.max(.35,1.6*(d-.32)))
  }
  for(const c of this.crews){const ax=c.x-w.x,az=c.z-w.z,d=Math.hypot(ax,az);if(c.path.length&&!(c.held>.5)&&d<.6&&d>.01&&(ax*dx+az*dz)>.5*d*n)v=Math.min(v,.4)}
  return v
 },
 // Back out of a lane the way they came, or over the gate and back again.
 goAway(w,r){const a=station.gate(r),l=station.stairs.load;go(w,[[a,station.cornerZ],[a,station.walkZ+.5],[entry[0],5.4],[l.top[0],5.4],[l.foot[0],5.4],[l.foot[0]-4,7]])},
 climb(w,r){
  const a=station.gate(r);w.state='over';this.over={w,r,t:0}
  go(w,[[a,station.gateZ-.35],[a,1.3]]);this.walkers.push(w)
  feed(this,'A guest has climbed over the row '+(r+1)+' gate after a dropped hat, with a train moving. STOP.',{who:'Load'})
  this.event('deny')
 },
 returnGuest(w,r){const a=station.gate(r);w.state='return';go(w,[[a,station.gateZ-.35],[a,station.waitZ+.2]])},
 sideOf,
 afterDispatch(t){
  for(const x of t.seats)if(x.p){x.p.state='riding'}
  t.boarded=null
  if(!t.seats.some(x=>x.p)&&this.testCycles>0)this.testCycles--
  if(this.busySince!=null)this.stats.busyIntervals.push(this.time-this.busySince)
  this.busySince=this.line&&(this.line.people.length>=ROWS*SEATS)?this.time:null
  this.lastDispatch=this.time
 },
 arrivedPlatform(t){t.boarded=null;this.signalsReset();for(const x of t.seats)x.checked=false;this.rideAftermath(t)},
 signalsReset(){this.dropEnables();for(const c of this.crews){c.signal=null;c.checked.clear();c.early=false;c.offAt=null}},
 seatsFor(c){return crewSeats(c)},
 // What the operator cannot see on the screen but answers for.
 dispatchChecks(t){
  const open=t.seats.some(x=>!x.buckled||x.p?.item&&x.p.keepsItem)
  const clear=this.crews.every(c=>c.signal==='clear')
  if(this.crews.some(c=>c.signal==='stop'||c.signal==='open'||c.signal==='fist'))noteConduct(this,'stopIgnored','','operator')
  else if(!clear)noteConduct(this,'noAllClear','','operator')
  if(this.playerCrew>=0){
   const mine=crewSeats(this.crews[this.playerCrew]).map(k=>t.seats[k])
   if(mine.some(x=>!x.buckled||x.p?.item&&x.p.keepsItem))noteConduct(this,'missedLoose','','attendant')
  }else if(open)noteConduct(this,'missedLoose','','operator')
  if(this.weatherHold&&t.seats.some(x=>x.p))noteConduct(this,'weatherDispatch','','operator')
  for(const x of t.seats)if(x.p&&x.p.item&&x.p.keepsItem){this.lostItems++;this.riderStats.items++;x.p.keepsItem=false;x.p.item=null}
 },
 // ---- Crew. They check from the platform, leaning in over the side.
 seatSpot(k,side){const r=Math.floor(k/SEATS);return {x:rowX(r)+.12,z:side?-1.22:1.22}},
 crewStep(dt){
  const st=this.stationTrain,clearing=this.clearing
  // The train is out of the station: thumbs down, ENABLE done.
  if(this.wasClearing&&!clearing)this.signalsReset()
  this.wasClearing=clearing
  for(const c of this.crews){
   c.t+=dt
   if(c.holding&&(c.path.length||c.action||dist(c,station.posts[c.holding].spot)>1.1||!c.player&&(!this.enablePermit&&!clearing||!this.panels[c.holding].made)))this.releaseEnable(c)
   if(c.path.length&&!this.letsBy(c,dt)){stepWalk(c,dt,1.45);if(!c.path.length&&c.face!=null)c.heading=c.face}
   if(c.path.length&&!c.player)this.makeRoom(c)
   if(c.action){
    const a=c.action,was=a.t
    a.t+=dt
    if(a.kind==='check'&&st)this.checkStep(c,a,was,st)
    if(a.t>=a.len){c.action=null;this.finishAction(c,a)}
   }
   if(c.player)continue
   this.crewAI(c,st)
  }
  // Opened again, and nobody (any more) to let out: whoever stands nearest the
  // booth shows the fist.
  if(this.reopenedAt!=null&&st&&!st.v&&!this.locked&&this.time-Math.max(this.reopenedAt,...this.crews.map(c=>c.signalAt??0))>4&&this.crews.every(c=>!c.signal&&!c.task)&&!st.seats.some(x=>x.p?.off)&&!this.walkers.some(w=>w.state==='leave'&&w.x<station.front&&w.z>-1.05)){
   const c=this.crews.filter(c=>!c.player&&!c.action).sort((a,b)=>b.x-a.x)[0];if(c){c.row??=c.own[0];this.thumb(c,'fist')}
  }
  // The fist is down as soon as the valves are shut.
  if(this.locked)for(const c of this.crews)if(c.signal==='fist'&&!c.player&&!c.task)c.signal=null
 },
 // On their way, they stop for a guest crossing just ahead of them.
 letsBy(c,dt){
  const q=c.path[0],ux=q.x-c.x,uz=q.z-c.z,l=Math.hypot(ux,uz)||1
  let near=false,meets=false
  if(!c.player)for(const w of this.walkers){
   const dx=w.x-c.x,dz=w.z-c.z,d=Math.hypot(dx,dz);if(d>=.75||(dx*ux+dz*uz)/l<=.25*d)continue
   const p=w.path?.[0],on=!!p&&-((p.x-w.x)*dx+(p.z-w.z)*dz)>.7*d*Math.hypot(p.x-w.x,p.z-w.z)
   if(on)meets=true;if(on||d>.3)near=true
  }
  c.held=near?(c.held??0)+dt:0
  return near&&c.held<(meets?6:3)
 },
 // Two of the crew never stand in the same place: whoever stands gives way.
 makeRoom(c){
  for(const o of this.crews){
   if(o===c||o.path.length||o.action||o.holding||o.player)continue
   const d=dist(o,c);if(d<.45&&d>.01){const dir=o.x>=c.x?1:-1;this.walk(o,o.x+dir*.5,o.z,null)}
  }
 },
 // Along the platform beside the train, never across it: the crew of a side
 // stays on its side.
 walk(c,x,z,face=null){
  c.face=face
  const s=c.side?-1:1,lane=s*1.42,pts=[]
  if(Math.abs(c.x-x)>1.6&&Math.abs(c.z-z)>.3){if(Math.abs(c.z)>1.7)pts.push([c.x+Math.sign(x-c.x)*.4,lane]);if(Math.abs(z)>1.7)pts.push([x-Math.sign(x-c.x)*.4,lane])}
  go(c,[...pts,[x,z]])
 },
 comingOut(r){
  const st=this.stationTrain
  return this.walkers.some(w=>w.state==='leave'&&w.z>-clearZ&&Math.abs(w.x-station.aisle(r))<.6)||!!st&&st.seats.some((x,k)=>Math.floor(k/SEATS)===r&&x.p&&!x.lock&&!(x.p.issue?.kind==='jam'&&x.p.issue.seen&&!x.p.issue.done)&&(x.p.off||x.p.state==='riding'&&!(x.p.aidUntil>this.time)))
 },
 crewAI(c,st){
  if(c.action||c.path.length||c.holding)return
  this.findTask(c,st)
  if(c.task){this.taskStep(c,st);return}
  const at=station.posts[c.post],home=at.spot,atPost=dist(c,home)<.3
  const post=()=>{if(!atPost)this.walk(c,home.x,home.z,at.watch)}
  if(!st||st.v||!this.locked||this.boardingNow()||!st.unlocked||this.evac||this.visit||this.shutdown)return post()
  // After the lock: push each bar down and check the belt, then back to the
  // post with a thumb up to the booth; at the ENABLE, hold it as well.
  const next=crewSeats(c).filter(k=>!c.checked.has(k)||st.seats[k].h<verify&&!(st.seats[k].leak?.seen>1)).sort((a,b)=>Math.abs(this.seatSpot(a,c.side).x-c.x)-Math.abs(this.seatSpot(b,c.side).x-c.x))[0]
  if(next!=null){
   c.offAt??=this.time+(c.checked.size?0:1.2*sway(this.time,next))
   if(this.time>=c.offAt&&!this.comingOut(Math.floor(next/SEATS)))this.reach(c,'check',next)
   return
  }
  if(dist(c,home)>.12){this.walk(c,home.x,home.z,at.enable?at.face:at.watch);return}
  if(at.enable&&this.enableWanted(c.post)){c.heading=at.face;c.action={kind:'panel',id:c.post,button:'enable',t:0,len:.6};return}
  if(c.signal==null&&!at.enable&&this.restraintsProven)this.thumb(c,'clear')
 },
 thumb(c,kind){c.signal=kind;c.signalAt=this.time;this.event('thumb')},
 holdEnable(c,id){if(this.panels[id].enable)return false;c.holding=id;return this.panel(id,'enable',true)},
 seatsFree(t,r){let n=0;for(let i=0;i<SEATS;i++){const x=t.seats[r*SEATS+i];if(!x.p&&!x.out&&!x.dirty&&!this.walkers.some(w=>w.state==='board'&&w.lane===r&&w.seat===i))n++}return n},
 // Walk to a seat, then act.
 reach(c,kind,k){
  const spot=this.seatSpot(k,c.side),face=c.side?0:Math.PI
  if(dist(c,spot)>.12){this.walk(c,spot.x,spot.z,face);return}
  c.heading=face
  c.action={kind,k,t:0,len:this.checkTime(k,.95)*(.75+.5*sway(this.time,k))}
 },
 // Longer at an empty seat whose belt still has to be fastened.
 checkTime(k,len){const x=this.stationTrain?.seats[k];return x&&!x.p&&!x.buckled?1.7:len},
 // A check: both hands push the bar down, then one pulls on the belt. On an
 // empty seat the attendant fastens the belt first (the player).
 checkStep(c,a,was,st){
  const x=st.seats[a.k],hump=(u,b,e)=>u<b||u>e?0:Math.sin((u-b)/(e-b)*Math.PI),u=a.t/a.len
  x.pull=hump(u,.12,.5);x.tug=x.belt>.5?hump(u,.58,.95):0
  if(!x.p&&!x.buckled&&x.lock&&u>=.42&&x.h>.7){x.buckled=true;this.event('belt')}
  if(was<=0){a.from=x.h;x.push=x.h<.5?1.1:.55;this.event('tug')}
  if(was/a.len<.6&&u>=.6&&x.belt>.5)this.event('belt')
  if(u>=1)x.pull=x.tug=0
 },
 finishAction(c,a){
  const st=this.stationTrain
  if(a.kind==='panel'){
   if(c.player&&this.enableWanted(c.post)&&!c.early&&crewSeats(c).some(k=>!c.checked.has(k))){c.early=true;noteConduct(this,'prematureClear','','attendant')}
   // A belt opened again on the way back to the box sends them back.
   if(!c.player&&crewSeats(c).some(k=>!c.checked.has(k)))return
   if(this.holdEnable(c,a.id)&&!c.player)this.thumb(c,'clear')
   return
  }
  if(this.finishTask(c,a))return
  if(a.kind==='check'&&st){
   this.creepSeen(c,a.k,a.from)
   const x=st.seats[a.k],p=x.p,off=this.settleSeat(c,a.k)
   if(off==='again'){if(!c.player)c.action={kind:'check',k:a.k,t:0,len:1.3};return}
   if(off){if(!c.player)c.task={kind:'off',k:a.k,id:p.id};return}
   // Still short of the minimum position, whoever is in it: another push.
   if((x.h<verify||!x.p&&!x.buckled)&&x.lock&&!x.leak&&!c.player&&(a.tries??0)<4){c.action={kind:'check',k:a.k,t:0,len:this.checkTime(a.k,1),tries:(a.tries??0)+1};return}
   // Opened again under their hands: that was no check.
   if(!x.lock)return
   if(!x.cycled&&!this.shutdown){if(c.player)this.tell(seatName(a.k)+' · it has not been up since the last ride, so it does not verify. Signal the booth to open (O).');return}
   if(!x.p&&!x.buckled){this.tell(seatName(a.k)+' · empty, and its belt is still open. Once more.');return}
   c.checked.add(a.k);x.checked=true;this.event('check')
   if(c.player&&this.notice?.at!==this.time)this.tell(seatName(a.k)+' · '+(p?this.barText(x)+', belt fastened.':'empty, bar down and belt fastened.'))
  }
 },
 barText(x){const d=x.h-verify;return d<-1e-6?'bar short of its minimum position':d<.04?'bar just past its minimum position':d<.14?'bar down, past its minimum position':'bar snug, well past its minimum position'},
 // ---- Player attendant.
 jammed(x){return !!x.p&&x.buckled&&!x.lock&&x.p.issue?.kind==='jam'&&!!x.p.issue.seen&&!x.p.issue.done},
 // ENABLE only at the attendant's own box, held until releaseEnable.
 attendantAction(kind,k){
  const c=this.crews[this.playerCrew];if(!c||c.action)return false
  if(c.holding){if(kind==='panel')return true;this.releaseEnable(c)}
  if(kind==='panel'){
   const q=station.posts[k.id];if(!q?.enable||k.id!==c.post||dist(c,q.spot)>1.1)return false
   c.action={kind,id:k.id,button:'enable',t:0,len:.5};return true
  }
  const st=this.stationTrain,by=k=>sideOf(k)===c.side&&dist(c,this.seatSpot(k,c.side))<=1.2
  if(kind==='check'){
   if(!st||!this.locked||!by(k))return false
   c.action={kind,k,t:0,len:this.checkTime(k,1.05)};return true
  }
  // A belt buckle that has jammed under a rider.
  if(kind==='belt'){
   if(!st||st.v||!this.jammed(st.seats[k])||!by(k))return false
   c.action={kind,k,t:0,len:2.4};return true
  }
  if(kind==='clean'){
   if(!st||st.v||!st.seats[k].dirty||st.seats[k].p||!by(k))return false
   c.action={kind,k,t:0,len:12};return true
  }
  // A guest in a lane against the height gauge.
  if(kind==='measure'){
   if(Math.abs(c.z-station.gateZ)>1||Math.abs(c.x-station.gate(k.r))>1)return false
   c.action={kind,id:k.id,r:k.r,t:0,len:1.6};return true
  }
  return false
 },
 signal(kind){
  const c=this.crews[this.playerCrew];if(!c)return
  if(kind==='clear'&&!c.early&&crewSeats(c).some(k=>!c.checked.has(k))){c.early=true;noteConduct(this,'prematureClear','','attendant')}
  // Asking for a restraint means standing at its row.
  if(kind==='open'||kind==='fist'){
   const r=[...Array(ROWS).keys()].sort((a,b)=>Math.abs(c.x-rowX(a))-Math.abs(c.x-rowX(b)))[0];if(Math.abs(c.x-rowX(r))>.7||Math.abs(c.z)>1.9){this.tell('Stand beside the row first, so the booth can see which one you mean.');return}
   c.row=r
   const st=this.stationTrain
   if(kind==='fist'&&!(this.reopenedAt!=null&&!this.locked))this.tell('No fist on a normal lock: it is for restraints that were opened again.')
   if(kind==='open'&&st)for(const k of crewSeats(c))if(Math.floor(k/SEATS)===r){const p=st.seats[k].p;if(p?.issue?.found&&guestIssues[p.issue.kind]?.off)p.off=true}
  }
  this.thumb(c,kind)
 },
 // ---- Simulated operator.
 operatorAI(dt){
  const ai=this.ai,d=this.desk
  ai.wait-=dt;if(ai.wait>0)return
  // Whatever it is, they step over to it first; only the E-STOP is a slap.
  const at=id=>this.standFor(id)||(ai.wait=.12,false),press=(id,arg)=>at(id)&&this.press(id,arg),turn=(id,v)=>at(id)&&this.turn(id,v)
  ai.wait=.5+this.random()*.5
  if(!d.power)return
  // Somebody on the platform shows a stop with a train moving there.
  if(this.crews.some(c=>c.signal==='stop')&&!this.estopIn&&this.trains.some(t=>['advance','depart'].includes(t.phase)&&t.v>.1)){this.press('estop');ai.estopAt=null;return}
  if(d.estop){ai.estopAt??=this.time;if(this.time-ai.estopAt>9&&!this.over&&!this.activeFaults.some(f=>f.needsTech||f.cause())){this.press('estop');ai.estopAt=null;ai.wait=2}return}
  if(d.deskStop){this.press('deskStop');return}
  if(this.estopIn)return
  if(this.latched){press('estopReset');ai.wait=1.5;return}
  if(this.activeFaults.some(f=>f.needsTech))return
  if(this.alarms.length||this.activeFaults.length){if(this.alarms.length||this.activeFaults.every(f=>!f.cause()))press('faultReset');return}
  if(d.warmUp){turn('warmUp',false);return}
  if(this.unknown&&!this.run&&d.mode!=='reset'){turn('mode','reset');return}
  if(d.mode!=='auto'){turn('mode','auto');return}
  if(!this.run){if(!this.stopping&&!this.startBlock&&(!this.closed||this.trains.some(t=>t.phase==='stopped'||t.phase==='brakeHold')))press('autoStart');return}
  const st=this.stationTrain
  if(!st){if(d.gates==='open')turn('gates','close');else if(this.canAdvance&&!this.over){press('advance');ai.wait=1}return}
  if(st.v)return
  // A seat that stayed shut after the release: let go of its car at the desk.
  const stuck=!this.locked&&st.unlocked?st.seats.findIndex(x=>x.stuck&&x.lock):-1
  if(stuck>=0&&(this.crews.some(c=>c.signal==='open'&&this.time-(c.signalAt??0)>1.1)||this.time-(st.releasedAt??this.time)>18)){if(!d.maint)turn('maint',true);else press('unlockCar',Math.floor(stuck/SEATS/PERCAR));ai.wait=1.5;return}
  if(d.maint){turn('maint',false);return}
  // An attendant's hand at a row: open, or shut again on the fist.
  const ask=this.crews.find(c=>c.signal==='open'),fist=this.crews.find(c=>c.signal==='fist'),q=ask||fist
  if(q&&this.time-(q.signalAt??0)<1.1){ai.wait=.3;return}
  if(ask&&this.locked&&stuck<0){press('release');ai.wait=1.2;return}
  if(fist&&!ask&&!this.locked){press('release');ai.wait=1;return}
  const riders=st.seats.some(x=>x.p&&x.p.state==='riding')
  // An empty train still goes when riders wait behind it (and on test runs).
  const send=this.testCycles>0||this.trains.some(t=>t!==st&&t.seats.some(x=>x.p))
  const waiting=this.lanes.some(l=>l.length)||this.boardingNow()
  if(this.locked&&!st.unlocked&&(riders||waiting||send)){press('release');st.releasedAt=this.time;ai.wait=1.5;return}
  if(this.weatherHold&&!this.locked)for(const x of st.seats)if(x.p?.state==='seated')x.p.state='riding'
  if(!this.locked){
   if(this.reopenedAt!=null)return                  // waits for the fist
   const off=!riders&&!this.walkers.some(w=>w.state==='leave'&&w.x<station.front&&w.z>-clearZ)&&st.seats.every(x=>!x.dirty&&!x.stuck)
   const free=this.lanes.some((l,r)=>l.length&&this.seatsFree(st,r)&&(st.boarded?.[r]??0)<SEATS)
   const board=off&&free&&!this.weatherHold&&!this.closed&&!this.evac&&!this.visit
   if(board&&d.gates==='close'){turn('gates','open');ai.wait=1;return}
   // Shut behind the last one; a moment longer for somebody just walking up.
   const coming=this.walkers.some(w=>w.state==='toLane'&&this.seatsFree(st,w.lane)&&(st.boarded?.[w.lane]??0)<SEATS)&&this.time-(this.boardAt??0)<6
   if(d.gates==='open'){if(!free&&!coming&&!this.walkers.some(w=>w.state==='board'&&w.z>station.gateZ-.75))turn('gates','close');return}
   const settled=off&&!this.boardingNow()&&this.gatesShut&&st.seats.every(x=>x.cycled)&&st.seats.every(x=>!x.p||x.p.sitT>3)
   if(settled&&!board&&(st.seats.some(x=>x.p)&&!this.weatherHold||send)){press('release');ai.wait=1}
   return
  }
  if(d.gates==='open'){turn('gates','close');return}
  if(st.unlocked&&st.seats.some(x=>!x.cycled)){press('release');ai.wait=2;return}
  if(!st.unlocked||!this.crews.every(c=>c.signal==='clear')||!st.seats.every(proven))return
  if(!this.verified){press('verify');ai.wait=.8;return}
  if(this.dispatchReady)press('dispatch')
 }
}
