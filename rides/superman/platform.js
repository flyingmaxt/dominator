// Superman's platform: the station's layout, the guests from the last stretch
// of the queue to the way out, the crew and what they do with their hands, and
// a simulated operator. DOM-free; mixed into the ride by sim.js.
//
// One station with one track: the load side (+z, toward the lift) has the
// queue and the loading gates, the exit side (-z, toward the parking lot) the
// booth, the fence and the ramp down. Measured from the laser scan (building,
// stairs, ramp) and two frames of the player's off-ride video solved together
// with the platform (edges, columns, booth's corner), good to some 20 cm.
//
// Seen in that video: the crew in royal blue, one at the rear of the load side
// with an arm up while a train comes in and until it stands, one near the
// front of the exit side by the fence with an arm up as it leaves; bags and
// shoes lying on the exit platform beside the train, no cubbies. The boxes
// follow the sister ride's (small, gray, three devices, the E-stop on top);
// where they hang here, the loading gates' line and the extra posts are
// assumptions (REALISM.md).
import {feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,SEATS,P,rowX,seatZ,ground} from './track.js'
import {stairs,onStairs,onRamp,rampFoot} from './stairs.js'
import {guestIssues,proven,firstNotch} from './guests.js'
import {calfFlap} from './delays.js'

export const lowTime=.8                  // seconds down on their haunches, and up again
export const beforeRow=1.12              // where somebody stands in front of a row, from its middle
const gateLine=3.2,fence=-7.72
export const station={
 front:11.4,rear:-9.1,P,side:{load:8,exit:-7.9},
 aisle:r=>rowX(r)+beforeRow,gate:r=>rowX(r)+beforeRow,gateW:.8,
 edge:1.72,band:[1.72,1.98],             // the pit's edges, painted yellow; the floor lies between them
 columns:[-9,-3.98,1.14,6.26,11.2],columnZ:2.62,   // steel columns along both sides, every other row
 gateZ:gateLine,waitZ:gateLine+.32,cornerZ:4.95,walkZ:5.25,fence,
 // The last of the queue: from the head of the stairs forward along the outer
 // lane and back along the inner one.
 lanes:[6,6.9],laneX:[-7.2,9.6],
 // Where guests put down what they may not take along: the exit platform.
 // Row 1's aisle ends at the booth, so its things lie beside the row.
 item:(r,i=0)=>({x:(r?rowX(r)+beforeRow:8.72)+(i%3-1)*.3,z:-2.95-.34*Math.floor(i/3)}),
 exitWalk:-6.7,exitGate:{x:-8.05,z:fence},
 stairs,
 // All clear is a thumb up on an arm stretched out toward the booth.
 thumbsOut:true,
 // By how many work the platform. Two in the player's video: one a side.
 crews:{
  2:[{post:'backLoad',rows:[0,1,2,3,4,5,6,7]},{post:'frontUnload',rows:[0,1,2,3,4,5,6,7]}],
  3:[{post:'backLoad',rows:[4,5,6,7]},{post:'frontUnload',rows:[0,1,2,3,4,5,6,7]},{post:'frontLoad',rows:[0,1,2,3]}],
  4:[{post:'backLoad',rows:[4,5,6,7]},{post:'frontUnload',rows:[0,1,2,3]},{post:'frontLoad',rows:[0,1,2,3]},{post:'backUnload',rows:[4,5,6,7]}]
 },
 // The booth at the front of the exit side, measured in the player's off-ride
 // video (2:44): cream walls to the waist with one tall pane each toward the
 // track, toward the exit and behind the operator, under a flat roof. Toward
 // the platform it has no window: open to the air (the player). The operator
 // looks down the platform across the panel, the train at their left; past the
 // panel's other end (door) one walks in. How it is laid out inside is an
 // estimate.
 booth:{x0:9.35,x1:11.2,z0:-4.85,z1:-2.2,top:P+2.58,door:{z0:-4.78,z1:-3.62}},
 console:{x:10.33,z:-2.94,face:-Math.PI/2},
 desks:{console:{x0:9.37,x1:9.95,z0:-3.6,z1:-2.28},counter:{x0:9.98,x1:11.11,z0:-2.61,z1:-2.27},shelf:{x0:10.12,x1:11.11,z0:-4.78,z1:-4.46},stool:{x0:10.65,x1:10.89,z0:-2.67,z1:-2.4}},
 // The only ENABLE on the platform (the player): on the wall at the rear end of
 // the load side, facing down the platform. In the same box the switch for the
 // queue gates and an E-stop. Its height is an estimate.
 panels:{
  backLoad:{side:0,name:'REAR LOAD',at:{x:-8.44,z:2.66},y:1,turn:Math.PI/2,door:-1,spot:{x:-8.25,z:2.2},face:-.5,watch:1.75,estop:true,airGates:true}
 },
 // Where each of the crew stands when there is nothing to do at the train. The
 // others have no box: they show their thumb, and stop a dispatch by crossing
 // their arms. In the off-ride video the one at the exit stands free by the
 // fence, nothing near their hands.
 posts:{
  frontUnload:{side:1,name:'FRONT UNLOAD',spot:{x:5.02,z:-7.08},watch:.35},
  frontLoad:{side:0,name:'FRONT LOAD',spot:{x:8.76,z:2.56},watch:2.6},
  backUnload:{side:1,name:'REAR UNLOAD',spot:{x:-6.4,z:-7.08},watch:.6}
 }
}
Object.assign(station.posts,station.panels)
export const panelIds=Object.keys(station.panels)
// The head of the queue, where guests leave it for a lane.
export const entry=[station.laneX[0],station.lanes[0]]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const clearZ=1.75                 // past this a guest is clear of the train
// Seats checked from each side: 3 and 4 from the load side, 1 and 2 from the exit.
export const sideSeats=[[2,3],[0,1]]
export const sideOf=k=>sideSeats[0].includes(k%SEATS)?0:1
export const rowOf=k=>Math.floor(k/SEATS)
export const crewSeats=c=>c.rows.flatMap(r=>sideSeats[c.side].map(i=>r*SEATS+i))
// People are not clockwork: 0–1, the same for the same moment and seat.
const sway=(t,k)=>{const v=Math.sin(t*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
export const seatName=k=>'Row '+(rowOf(k)+1)+' seat '+(k%SEATS+1)
// How the booth calls a seat out: its row, then its seat (the operators' video).
export const callName=k=>(rowOf(k)+1)+'-'+(k%SEATS+1)
const who=side=>({who:side?'Exit':'Load'})

export function installPlatform(s){
 Object.assign(s,{
  lanes:Array.from({length:CARS},()=>[]),rowGates:Array(CARS).fill(0),gateCmd:Array(CARS).fill(false),
  panels:Object.fromEntries(panelIds.map(k=>[k,{estop:false,enable:false,made:false,...station.panels[k].airGates?{airGates:false}:{}}])),
  walkers:[],binItems:[],lostFound:[],
  crews:station.crews[s.attendants].map(({post,rows})=>{const {side,spot,watch}=station.posts[post];return {post,panel:station.panels[post]?post:null,own:rows,rows:[...rows],side,x:spot.x,z:spot.z,heading:watch,path:[],action:null,task:null,holding:null,signal:null,checked:new Set(),player:false,low:false,down:0,looked:0,t:0}}),
  op:{x:station.console.x,z:station.console.z,y:P,heading:station.console.face,stride:0},
  playerCrew:-1,ai:{wait:0}
 })
}
// Off the platform: along the fence to the rear corner, down the steps, and
// forward and back again on the ramp.
// Off a row toward the fence; the first one goes round the booth.
export const offRow=(r,z=-2.6)=>r?[[station.aisle(r),z]]:[[station.aisle(0),-1.8],[9.02,-1.86],[9.02,z]]
export function exitRoute(x){
 const e=station.exitGate
 return [[x,station.exitWalk+.12*(x%1)],[e.x,station.exitWalk],[e.x,-8.4],[e.x+.1,-10.2],[14.3,-10.2],[14.3,-8.72],[rampFoot.x,rampFoot.z],[-24.7,-8.7],[-24.8,-2]]
}
const decks=[[station.rear-.12,station.front+.1,station.fence-.35,station.side.load+.1]]
export const onDeck=(x,z)=>decks.some(d=>x>d[0]&&x<d[1]&&z>d[2]&&z<d[3])
// y: where their feet are now, for the one place with two floors: the ramp
// comes back under the landing it started from.
export function levelAt(x,z,y){
 if(onDeck(x,z))return P
 const g=ground(x,z),up=[onStairs(stairs.load,x,z),onStairs(stairs.exit,x,z),onRamp(x,z),onStairs(stairs.out,x,z)].filter(h=>h!=null)
 if(!up.length)return g
 if(y==null)return up[0]
 const h=up.reduce((a,b)=>Math.abs(b-y)<Math.abs(a-y)?b:a);return Math.abs(h-y)<.7||h<y?h:g
}
// Routes are lists of {x,z}. A person walks them at pace.
export function go(p,points){p.path=points.map(([x,z])=>({x,z}))}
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
  this.delayStep(dt)
  this.crewStep(dt)
  if(this.role!=='operator')this.operatorAI(dt)
 },
 fillLanes(){
  if(!this.line||this.closed)return
  const lane=this.lanes.map((l,r)=>[l.length+this.walkers.filter(w=>w.lane===r&&(w.state==='toLane'||w.state==='return')).length,r]).sort((a,b)=>a[0]-b[0])[0]
  const space=SEATS-lane[0]
  if(space<1)return
  const line=this.line
  // With the standby line empty, Fast Lane guests at the merge walk straight in.
  const fastOnly=!line.people.length&&!line.overflow.length&&line.fast.length&&line.fast[0].d<=line.fastSlot(0)+.01
  const n=fastOnly?Math.min(space,line.fast.filter((p,i)=>p.d<=line.fastSlot(i)+.01).length):Math.min(space,Math.max(1,line.staged))
  if(!fastOnly&&!line.ready(n))return
  if(fastOnly)line.fastServed+=n
  for(const p of fastOnly?line.fast.splice(0,n):line.take(n)){
   const r=lane[1],w={...p,x:entry[0],z:entry[1],heading:Math.PI/2,state:'toLane',lane:r,joinedAt:this.time}
   w.item=p.bag?(this.random()<.5?'phone':'bag'):this.random()<.05?'phone':null
   w.keepsItem=!!w.item&&this.random()<.25
   this.prepareGuest(w)
   const a=station.gate(r)
   go(w,[[entry[0],station.walkZ],[a,station.walkZ],[a,station.cornerZ]])
   this.walkers.push(w)
   this.stats.wait+=Math.max(0,this.line.clock-(p.joined??this.line.clock));this.stats.served++
  }
 },
 // Guests wait two abreast.
 laneSpot(r,i){return {x:station.gate(r)+(i%2?-.21:.21),z:station.waitZ+.15+(i>>1)*.6}},
 // The loading gates. Let go from the rear load box as soon as the floor
 // starts to come up (the operators' video); the air opens and closes them.
 gateStep(dt){
  const st=this.stationTrain,open=this.panels.backLoad.airGates&&!!st&&!st.v&&this.floorCmd===1&&this.floor>.02&&!this.estopIn&&this.desk.power
  if(open&&!this.gateCmd.some(Boolean))this.event('gatesOpen')
  if(!open&&this.gateCmd.some(Boolean))this.event('gatesHold')
  for(let r=0;r<CARS;r++){
   this.gateCmd[r]=open
   // One that sticks: the load attendant pushes it shut.
   const g=this.gremlins.gate;let to=open?1:0
   if(g?.r===r&&!open&&(g.t!=null||this.rowGates[r]>.3)){
    g.t=(g.t??0)+dt;to=.2
    if(!g.told&&g.t>3){g.told=true;feed(this,'The row '+(r+1)+' gate has not closed. The attendant pushes it shut.',{who:'Load'})}
    if(g.t>9){this.gremlins.gate=null;to=0}
   }
   // Not while somebody is still in it.
   if(to<this.rowGates[r]&&this.walkers.some(w=>w.state==='board'&&w.lane===r&&Math.abs(w.z-station.gateZ)<.45))continue
   this.rowGates[r]+=Math.max(-dt/.7,Math.min(dt/.7,to-this.rowGates[r]))
  }
 },
 // ---- The attendants' boxes.
 // The green lamp flashes: ready for this one, and not held.
 enableWanted(id){return this.enablePermit&&this.enablePanels.includes(id)&&!this.panels[id].made},
 // A button pressed before its time does not count: let go and press again.
 dropEnables(){for(const k of panelIds)this.panels[k].made=false},
 releaseEnable(c){if(!c.holding)return;const p=this.panels[c.holding];p.enable=p.made=false;c.holding=null},
 panel(id,button,value){
  const p=this.panels[id],info=station.panels[id];if(!p)return false
  if(button==='estop'){
   if(p.estop){p.estop=false;this.record('E-STOP PULLED OUT · '+info.name+' BOX');return true}
   p.estop=true;this.halt('E-STOP PRESSED · '+info.name+' BOX',true);return true
  }
  if(!this.desk.power)return false
  // ENABLE is held, not latched: value true while it is down.
  if(button==='enable'){
   const down=value??true
   if(down===p.enable)return false
   p.enable=down;p.made=down&&this.enablePermit
   if(!down)return true
   if(p.made){this.record('ENABLE · '+info.name);this.event('enable')}
   return p.made
  }
  if(button==='airGates'&&info.airGates){
   const next=value??!p.airGates
   if(next===p.airGates)return false
   p.airGates=next;this.record('QUEUE GATES '+(next?'OPEN':'CLOSED'));this.event('gate')
   return true
  }
  return false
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
   const arrived=stepWalk(w,dt,this.guestPace(w));if(w.state==='leave'||w.state==='ramp')w.y=levelAt(w.x,w.z,w.y??P)
   const gone=()=>this.walkers.splice(this.walkers.indexOf(w),1)
   if(!arrived||w.state==='ramp'||this.stray?.w===w)continue
   if(w.state==='toLane'||w.state==='return'){gone();w.state='lane';if(w.first)this.lanes[w.lane].unshift(w);else this.lanes[w.lane].push(w);w.first=false}
   else if(w.state==='away')gone()
   else if(w.state==='board'){
    if(w.toBin){w.toBin=false;this.binItems.push({id:w.id,item:w.item,row:w.lane,seat:w.seat,owner:w.id,train:st?.id});w.item=null;w.binned=true
     go(w,[...offRow(w.lane,-2.2).reverse(),[station.aisle(w.lane),-1.7],[station.aisle(w.lane),seatZ(w.seat)]]);continue}
    if(!st)continue
    const x=st.seats[w.lane*SEATS+w.seat]
    if(x.p||x.lock)continue                         // latched meanwhile: they wait beside it
    if(this.stepWait(w,dt))continue
    x.p=w;w.state='seated';w.sitT=0;gone();this.settleIn(w,x)
   }else if(w.state==='leave'){
    if(w.toBin){
     w.toBin=false
     const k=this.binItems.findIndex(b=>b.owner===w.id);if(k>=0)this.binItems.splice(k,1)
     go(w,exitRoute(w.x));continue
    }
    gone()
   }
  }
  for(const p of this.walkers)p.heading??=0
  // Boarding: an open gate lets its lane walk to the row, once the floor is up.
  if(st&&this.floor>.97&&!this.locked&&!this.noLoad(st))this.lanes.forEach((l,r)=>{
   if(this.rowGates[r]<.9)return
   while(l.length){
    const used=new Set(this.walkers.filter(w=>w.state==='board'&&w.lane===r).map(w=>w.seat))
    for(let i=0;i<SEATS;i++){const x=st.seats[r*SEATS+i];if(x.p||x.out||x.dirty||x.lock||x.for!=null)used.add(i)}
    // Fill from the far side.
    const w=l[0];let seat=-1
    for(let i=0;i<SEATS;i++)if(!used.has(i)){seat=i;break}
    if(seat<0)break
    // Somebody whose friend is in another row: they talk it over first.
    if(w.issue?.kind==='swap'&&!w.issue.done){w.issue.t=(w.issue.t??0)+dt;if(w.issue.t<6+w.id%5)break;w.issue.done=true;feed(this,'Row '+(r+1)+' · guests have been sorting out who sits with whom.',{who:'Load'})}
    if(this.gateTalk(w,r,dt))break
    this.boardAt=this.time
    l.shift();w.state='board';w.seat=seat;w.lane=r;(st.opened??=Array(CARS).fill(false))[r]=true
    const a=station.aisle(r)
    w.toBin=!!w.item&&!w.keepsItem
    const q=station.item(r,seat)
    go(w,[[station.gate(r),station.gateZ-.2],[a,1.75],...(w.toBin?[...offRow(r,-2.2),[q.x,q.z+.3]]:[[a,seatZ(seat)]])])
    this.walkers.push(w)
   }
  })
 },
 boardingNow(){return this.walkers.some(w=>w.state==='board')||this.rampLoading},
 // How the harness, its pins and the foot flaps move.
 //
 // pin: 0 drawn in, the harness free; 1 a little way out (LATCH): it clicks
 // down and not up; 2 all the way out (LOCK): it cannot move. cmd is what the
 // desk last asked for. A pin that meets a tooth instead of a gap stops at 1
 // until somebody pulls up on the harness (the operators' video).
 seatStep(dt){
  const st=this.stationTrain
  for(const t of this.trains)for(let k=0;k<t.seats.length;k++){
   const x=t.seats[k],p=x.p,stop=this.stopOf(x),here=t===st&&!t.v,down=here&&t.tilt<.02
   // A row opened with the keys on a train that cannot come home (evac.js).
   const hand=this.evac?.train===t.id&&['open','off'].includes(this.evac.rows[rowOf(k)])
   let to=x.h
   if(x.pin===0&&(here||hand)){
    // Left alone it comes up by itself; its cylinder carries its weight.
    if(!p)to=0
    else if(p.state==='seated'&&!p.off){p.sitT+=dt;to=p.sitT>p.ready?Math.max(x.h,stop-p.slack):0}
    else to=0
   }
   // Latched, whoever is in it still pulls it down, a click at a time.
   // A worn latch pin does not hold what they gain.
   else if(x.pin===1&&down&&!x.leak&&p?.state==='seated'&&!p.off){p.sitT+=dt;if(p.sitT>p.ready)to=Math.max(x.h,stop-p.slack)}
   if(x.push>0){x.push-=dt;if(x.pin<2)to=Math.max(to,stop)}
   if(x.lock)to=Math.max(to,x.h)
   const was=x.h;x.h+=Math.max(-dt/1.2,Math.min(dt/.8,to-x.h))
   if(x.pin===1&&here&&Math.floor(x.h/click)>Math.floor(was/click))this.event('click')
   // The pins follow what was asked, a moment later.
   if(x.pin!==x.cmd){
    x.pinT=(x.pinT??0)+dt
    if(x.pinT>.28){
     if(x.cmd===0){if(!x.stuck){x.pin=0;x.pinT=0;x.snag=false;x.cycled=true}}
     // Too far up to reach the first gap: the pins press on the disc.
     else if(x.pin===0){if(x.h>=firstNotch-1e-6){x.pin=1;x.pinT=0}}
     else if(x.pin===1&&x.cmd===2){if(!x.snag&&x.h>=firstNotch-1e-6){x.pin=2;x.pinT=0;this.event('pinLock')}}
     else{x.pin=x.cmd;x.pinT=0}
    }
   }else x.pinT=0
   x.lock=x.pin>0
   if(here)this.creep(x,k,dt)
   // The flaps shut with the harness, if they stood fully open.
   // They open again only when the booth lets them go.
   const flapTo=x.flapOpen?0:x.h>.72&&!x.flapHung?p?.calves?calfFlap:1:x.flapTo??0
   x.flapTo=flapTo;x.flap+=Math.max(-dt/.5,Math.min(dt/.4,flapTo-x.flap))
   if(x.h<.3)x.flapOpen=false
   // What the switches in the car say.
   const f=here?this.trainFault('prox',t):null
   x.sensed=x.pin===2&&!(f&&f.seat===k)
   x.flapIn=x.flap>.95&&!(here&&this.trainFault('flapProx',t)?.seat===k)
  }
  // Unloading: once their harness is free, riders push it up, step out of the
  // flaps and leave toward the exit side, each in their own time.
  if(st&&this.floor>.97){this.forgetful(st);st.seats.forEach((x,k)=>{
   const p=x.p
   if(!p||x.lock||!(p.state==='riding'||p.off)||p.aidUntil>this.time)return
   if(x.h>.2||x.flap>.4)return
   p.standAt??=this.time+this.riseTime(p)
   if(this.time<p.standAt)return
   p.standAt=null
   const off=p.off,r=rowOf(k),a=station.aisle(r)
   x.p=null;x.checked=false;if(x.soiled){x.soiled=false;x.dirty=true}
   p.x=rowX(r)+.62;p.z=seatZ(k%SEATS);p.heading=0;p.lane=r;if(p.rode&&(p.id*7919%100)<9)p.shaky=5
   if(off==='move'){this.moveGuest(p,k);return}
   p.state='leave';p.slowWalk=p.ramp==='own'
   if(!off&&r&&p.issue?.kind==='back'&&!p.issue.done){p.issue.done=true;p.from={r,z:p.z};p.turnAt=this.time+2.4+this.random()*1.6}
   if(off){this.riderStats.removed++;feed(this,seatName(k)+' · guest '+(guestIssues[p.issue?.kind]?.say||'gets off')+' and is walked to the exit.',who(sideOf(k)))}
   const bin=this.binItems.find(b=>b.owner===p.id),q=bin&&station.item(bin.row,bin.seat)
   p.toBin=!!bin
   go(p,bin?[[a,p.z],...offRow(r,-2.2),[q.x,q.z+.3]]:[[a,p.z],...offRow(r),...exitRoute(r?a:9.02)])
   this.walkers.push(p)
  })}
 },
 // How fast a guest walks: everybody at their own pace, a few of them wobbly
 // for the first steps off the ride, nobody through the one ahead of them.
 guestPace(w){
  let v=w.slowWalk?w.ramp==='own'?.62:.75:w.assistance?.8:1.15*Math.max(.84,Math.min(1.13,(w.pace??1.56)/1.56))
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
 // Back out of a lane, or over the gate and back again.
 goAway(w,r){const a=station.gate(r);go(w,[[a,station.cornerZ],[a,station.walkZ],[-6.55,station.walkZ],[-6.55,8.1],[-6.55,16.3],[-11,16.6]])},
 climb(w,r){
  const a=station.gate(r);w.state='over';this.over={w,r,t:0}
  go(w,[[a,station.gateZ-.35],[a,2.05]]);this.walkers.push(w)
  feed(this,'A guest has climbed over the row '+(r+1)+' gate after a dropped hat, with a train moving. STOP.',{who:'Load'})
  this.event('deny')
 },
 returnGuest(w,r){const a=station.gate(r);w.state='return';go(w,[[a,station.gateZ-.35],[a,station.waitZ+.2]])},
 sideOf,
 afterDispatch(t){
  for(const x of t.seats)if(x.p){x.p.state='riding';x.p.rode=true}
  if(!t.seats.some(x=>x.p)&&this.testCycles>0)this.testCycles--
  if(this.busySince!=null)this.stats.busyIntervals.push(this.time-this.busySince)
  this.busySince=this.line&&(this.line.people.length>=CARS*SEATS)?this.time:null
  this.lastDispatch=this.time
 },
 arrivedPlatform(t){for(const c of this.crews){c.checked.clear();c.early=false;c.offAt=null}for(const x of t.seats)x.checked=x.called=false;this.rideAftermath(t)},
 signalsReset(){this.dropEnables();for(const c of this.crews){c.signal=null;c.checked.clear();c.early=c.low=false;c.offAt=null}},
 // Checked from both sides, so its harnesses may be locked.
 rowChecked(r){return this.crews.length>0&&Array.from({length:SEATS},(_,i)=>r*SEATS+i).every(k=>this.crews.some(c=>c.checked.has(k)))},
 // What the operator cannot see on the screen but answers for.
 dispatchChecks(t){
  const loose=x=>x.p?.item&&x.p.keepsItem,feet=x=>x.p?.feet
  const clear=this.crews.every(c=>c.signal==='clear')
  if(this.crews.some(c=>c.signal==='stop'||c.signal==='open'||c.signal==='fist'))noteConduct(this,'stopIgnored','','operator')
  else if(!clear&&this.enablePanels.length)noteConduct(this,'noAllClear','','operator')
  const mine=this.playerCrew>=0?crewSeats(this.crews[this.playerCrew]).map(k=>t.seats[k]):t.seats,by=this.playerCrew>=0?'attendant':'operator'
  if(mine.some(loose))noteConduct(this,'missedLoose','',by)
  if(mine.some(feet))noteConduct(this,'feetOut','',by)
  if(by==='attendant'&&t.seats.some(x=>x.p)&&!(this.crews[this.playerCrew].looked>0))noteConduct(this,'notUnder','','attendant')
  if(this.weatherHold&&t.seats.some(x=>x.p))noteConduct(this,'weatherDispatch','','operator')
  for(const x of t.seats)if(loose(x)){this.lostItems++;this.riderStats.items++;x.p.keepsItem=false;x.p.item=null}
 },
 // ---- Crew.
 seatSpot(k,side){return {x:rowX(rowOf(k))+beforeRow,z:seatZ(k%SEATS)+(side?-.31:.31)}},
 crewStep(dt){
  const st=this.stationTrain,clearing=this.clearing
  // The train is out of the station: thumbs down, ENABLE done.
  if(this.wasClearing&&!clearing)this.signalsReset()
  this.wasClearing=clearing
  for(const c of this.crews){
   c.t+=dt
   if(c.holding&&(c.path.length||c.action||dist(c,station.panels[c.holding].spot)>1.1||!c.player&&(!this.enablePermit&&!clearing||!this.panels[c.holding].made))){this.releaseEnable(c);if(!c.player&&c.signal==='clear'&&!clearing)c.signal=null}
   if(!c.player&&!c.panel&&c.signal==='clear'&&!this.enablePermit&&!clearing)c.signal=null
   this.heedArms(c);this.lowStep(c,dt)
   if(c.path.length&&!(c.down>.3)&&!this.letsBy(c,dt)){stepWalk(c,dt,1.5);if(!c.path.length&&c.face!=null)c.heading=c.face}
   if(c.path.length&&!c.player&&(c.y==null||c.y===P))this.makeRoom(c)
   if(c.action){
    const a=c.action,was=a.t
    a.t+=dt
    if(a.kind==='check'&&st)this.checkStep(c,a,was,st)
    if(a.t>=a.len){c.action=null;this.finishAction(c,a)}
   }
   if(c.player)continue
   if(this.rescueCrew(c))continue
   if((this.evac||c.y!=null&&c.y!==P)&&this.evacCrew(c))continue
   this.crewAI(c,st)
  }
 },
 // ---- Down on their haunches while the seats go up and the train leaves, an
 // arm up, to look along under it (the player, and the one at the exit in the
 // off-ride video, who is up again once the last car has passed). What they
 // look for is told by the operators' video of the sister ride: legs that hang
 // down, because the foot flaps shut without them. Then they cross their arms,
 // the one at the ENABLE lets go of it, and the seats come down again.
 get lookUnder(){const q=this.sequence;return !!q&&q.stage!=='floor'||this.clearing},
 get hangingLegs(){const t=this.trainIn('station');return t&&this.lookUnder?t.seats.flatMap((x,k)=>x.p?.feet&&t.up[rowOf(k)]>.6?[k]:[]):[]},
 lowStep(c,dt){
  if(!c.player)c.low=(!!c.holding||!c.panel&&c.signal==='clear')&&this.lookUnder&&!c.path.length
  else if(c.low&&(c.path.length||c.action&&c.action.kind!=='panel'))c.low=false
  c.down=Math.max(0,Math.min(1,(c.down??0)+(c.low?1:-1)*dt/lowTime))
  const t=this.trainIn('station'),looking=!!t&&this.lookUnder&&c.down>.85&&t.tilt>.6
  c.looked=looking?(c.looked??0)+dt:this.lookUnder?c.looked:0
  if(!looking||c.player||c.looked<.8+.5*sway(t.id,this.crews.indexOf(c)))return
  const ks=this.hangingLegs;if(!ks.length||c.signal==='stop')return
  feed(this,seatName(ks[0])+' · legs hang down under the seat, out of the foot flaps. Stopped.',{who:c.side?'Exit':'Load'})
  this.releaseEnable(c);this.thumb(c,'stop');c.stopFor='legs';c.low=false
  if(this.clearing&&c.panel)c.action={kind:'panel',id:c.panel,button:'estop',t:0,len:.35}
 },
 // Somebody crosses their arms: the one with a hand on ENABLE lets go of it,
 // and pushes the E-stop beside it if the train is on its way already.
 heedArms(c){
  if(!c.holding||c.player||!this.crews.some(o=>o!==c&&o.signal==='stop'&&this.time-(o.signalAt??0)>.45))return
  this.releaseEnable(c);c.signal=null;c.low=false
  if(this.clearing&&!this.panels[c.panel].estop)c.action={kind:'panel',id:c.panel,button:'estop',t:0,len:.35}
 },
 // Seen from below: that seat has to be looked at once more, with the seats
 // down again and the feet put back behind the flaps.
 legsFound(ks){
  const t=this.trainIn('station')
  for(const k of ks){const x=t.seats[k],i=x.p.issue;x.checked=false;if(i){i.seen=true;i.done=false}for(const c of this.crews)c.checked.delete(k)}
 },
 // The player as attendant: down, or up again.
 crouchDown(){
  const c=this.crews[this.playerCrew];if(!c)return
  if(!c.low&&(c.path.length||c.action))return
  c.low=!c.low;this.event('step')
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
  return near&&c.held<(meets?9:4)
 },
 // The row somebody stands in front of, if any; whether a guest is on their
 // way out of it; and where to let them by.
 rowAt(c){const r=[...Array(CARS).keys()].find(r=>Math.abs(c.x-station.aisle(r))<.4);return r!=null&&Math.abs(c.z)<clearZ?r:null},
 comingOut(r){
  const st=this.stationTrain
  return this.walkers.some(w=>w.state==='leave'&&Math.abs(w.z)<clearZ&&Math.abs(w.x-station.aisle(r))<.6)||!!st&&st.seats.some((x,k)=>rowOf(k)===r&&x.p&&!x.lock&&(x.p.off||x.p.state==='riding'&&!(x.p.aidUntil>this.time)))
 },
 aside(r,side){return {x:rowX(r)-.2,z:side?-2.25:2.2}},
 crewAI(c,st){
  if(this.crosser===c)return
  if(c.action||c.path.length)return
  if(c.holding)return
  // Arms crossed until the seats are down again.
  if(c.stopFor==='legs'){if(st&&(st.v||this.floor<.995||st.tilt>.001))return;c.stopFor=null;if(c.signal==='stop')c.signal=null}
  const row=this.rowAt(c)
  if(row!=null&&this.comingOut(row)&&c.signal!=='open'){const q=this.aside(row,c.side);this.walk(c,q.x,q.z,null);return}
  this.findTask(c,st)
  if(c.task){this.taskStep(c,st);return}
  const box=station.posts[c.post],atBox=dist(c,box.spot)<.12,home=()=>{if(!atBox)this.walk(c,box.spot.x,box.spot.z,box.watch)}
  // Their E-stop out again once everything stands.
  if(c.panel&&this.panels[c.panel].estop&&!this.over&&!this.estopTest&&!this.evac&&this.time-(this.stoppedAt??0)>7&&this.trains.every(t=>!t.v)){this.reachPanel(c,c.panel,'estop');return}
  // An arm up, and at the box the ENABLE down once all the others show their
  // thumb: while a train leaves, and while one comes in until its seats are
  // down and the floor is on its way (the video).
  // Not again with a row that would not come up.
  const out=this.dispatchPermit
  if((c.panel?this.enableWanted(c.panel):this.enablePermit)&&!this.gateCmd.some(Boolean)&&!(out&&st?.heavy!=null)&&(!out||crewSeats(c).every(k=>c.checked.has(k)))){
   if(!atBox){this.walk(c,box.spot.x,box.spot.z,box.watch);return}
   if(!c.panel){if(c.signal!=='clear')this.thumb(c,'clear');return}
   if(this.crews.every(o=>o===c||o.signal==='clear'))this.reachPanel(c,c.panel,'enable')
   return
  }
  if(!st||st.v||this.arrival){home();return}
  const sw=this.panels.backLoad.airGates
  if(box.airGates){
   if(this.floorCmd===1&&this.floor>.02&&!this.locked){
    // Tried once before the ride opens.
    const trial=!this.opened&&!this.opening.gates
    const unloaded=st.seats.every(x=>(!x.p||x.p.state!=='riding')&&!x.dirty&&!x.stuck)&&!this.visit&&!this.walkers.some(w=>w.state==='leave'&&w.z>-clearZ)
    const toBoard=!this.evac&&!this.testing&&!this.noLoad(st)&&this.lanes.some((l,r)=>l.length&&this.seatsFree(st,r))
    if(!sw&&(toBoard||trial)&&unloaded)return this.reachPanel(c,'backLoad','airGates')
    const coming=!trial&&this.time-(this.boardAt??0)<6&&st.seats.some(x=>!x.p&&!x.out&&!x.dirty)&&this.walkers.some(w=>w.state==='toLane')
    if(sw&&!toBoard&&!coming&&!(trial&&(this.trialAt??=this.time)>this.time-2)&&!this.walkers.some(w=>w.state==='board'&&w.z>station.gateZ-.6))return this.reachPanel(c,'backLoad','airGates')
   }
   if(sw&&(this.locked||this.floorCmd!==1))return this.reachPanel(c,'backLoad','airGates')
  }
  // A seat the booth has called out: back to it, and a pull up on it.
  const call=crewSeats(c).find(k=>st.seats[k].called&&st.seats[k].pin<2)
  if(call!=null&&this.locked&&!this.comingOut(rowOf(call))){this.reach(c,'pull',call);return}
  if(!this.locked){home();return}
  if(this.boardingNow()||!st.unlocked&&!this.gateNeeded||this.reopened)return
  if(this.chassisStuck||this.sequence){if(!this.sequence)home();return}
  // Down the train, a row at a time: harness, flaps and feet at every seat.
  const next=this.nextCheck(c,st)
  if(next!=null){
   c.offAt??=this.time+(c.checked.size?0:1.6*sway(this.time,next))
   if(this.time>=c.offAt&&!this.comingOut(rowOf(next)))this.reach(c,'check',next)
   return
  }
  if(this.evac||this.rescue||this.visit||this.shutdown||!atBox)home()
 },
 // The front row first, or from their own end.
 nextCheck(c,st){
  const seats=crewSeats(c),left=seats.filter(k=>!c.checked.has(k));if(!left.length)return null
  const r=rowOf(left.sort((a,b)=>Math.abs(station.aisle(rowOf(a))-(c.checked.size?c.x:99))-Math.abs(station.aisle(rowOf(b))-(c.checked.size?c.x:99)))[0])
  return left.filter(k=>rowOf(k)===r).sort((a,b)=>Math.abs(seatZ(b%SEATS))-Math.abs(seatZ(a%SEATS)))[0]
 },
 reachPanel(c,id,button){
  const P=station.panels[id]
  if(dist(c,P.spot)>.12){this.walk(c,P.spot.x,P.spot.z,P.face);return}
  c.heading=P.face
  c.action={kind:'panel',id,button,t:0,len:button==='estop'?.3:.5}
 },
 thumb(c,kind){c.signal=kind;c.signalAt=this.time;this.event('thumb')},
 // Press an ENABLE and keep it down.
 holdEnable(c,id){if(this.panels[id].enable)return false;c.holding=id;return this.panel(id,'enable',true)},
 seatsFree(t,r){let n=0;for(let i=0;i<SEATS;i++){const x=t.seats[r*SEATS+i];if(!x.p&&!x.out&&!x.dirty&&x.for==null&&!this.walkers.some(w=>w.state==='board'&&w.lane===r&&w.seat===i))n++}return n},
 // Walk to a seat, then act.
 reach(c,kind,k){
  const spot=this.seatSpot(k,c.side)
  if(dist(c,spot)>.12){this.walk(c,spot.x,spot.z,-Math.PI/2);return}
  c.heading=-Math.PI/2
  c.action={kind,k,t:0,len:kind==='pull'?1.1:.95*(.75+.6*sway(this.time,k))+(this.stationTrain.seats[k].h<.5?.7:0)}
 },
 // A check: both hands push the harness down, then a look at the feet and the
 // flaps, and a foot on the lever if they have not shut.
 checkStep(c,a,was,st){
  const x=st.seats[a.k],hump=(u,b,e)=>u<b||u>e?0:Math.sin((u-b)/(e-b)*Math.PI),u=a.t/a.len
  x.pull=hump(u,.08,.55)
  if(was<=0){a.from=x.h;x.push=x.h<.5?1.1:.55;this.event('tug')}
  if(was/a.len<.7&&u>=.7&&x.flap<.5&&x.h>.6){a.flap=true;x.flapHung=x.flapOpen=false;this.event('flap')}
  if(u>=1)x.pull=0
 },
 finishAction(c,a){
  const st=this.stationTrain
  if(a.kind==='panel'){
   // Hands on ENABLE before every one of their seats is checked.
   if(c.player&&a.button==='enable'&&this.dispatchPermit&&this.enableWanted(c.panel)&&!c.early&&crewSeats(c).some(k=>!c.checked.has(k))){c.early=true;noteConduct(this,'prematureClear','','attendant')}
   if(a.button==='enable'){if(this.holdEnable(c,a.id)&&!c.player)this.thumb(c,'clear')}
   else this.panel(a.id,a.button)
   return
  }
  if(a.kind==='evac'){const i=this.crews.indexOf(c);return this.rescue?.by===i?this.toolDid(a.job,i):this.evacDid(i,a.job,a.r)}
  if(a.kind==='talk'){this.talkOver(c,a);return}
  if(this.finishTask(c,a))return
  if(!st)return
  const x=st.seats[a.k]
  // Pulling up lets the pins find their gap.
  if(a.kind==='pull'){
   // Crept up past the first gap in the meantime: down again, and held there.
   const crept=x.pin<2&&x.h<firstNotch;if(crept)x.push=.9
   x.called=false;if(x.snag){x.snag=false;this.event('tug')}
   if(c.player)this.tell(seatName(a.k)+' · '+(crept?'the harness had come up again: pushed down and held. ':'pulled up on the harness. ')+(x.cmd===2?'The pins are home.':'It is only latched.'))
   return
  }
  if(a.kind==='check'){
   const p=x.p,off=this.creepSeen(c,a.k,a.from,a.flap)||this.settleSeat(c,a.k)
   if(off==='again'){if(!c.player)c.action={kind:'check',k:a.k,t:0,len:1.1};return}
   if(off==='talk'){c.action={kind:'talk',k:a.k,t:0,len:this.between(guestIssues[p.issue.kind].talk)};return}
   if(off){if(!c.player)c.task={kind:'off',k:a.k,id:p.id};return}
   // The booth let the row go again meanwhile.
   if(x.cmd===0&&!x.stuck)return
   if(!x.lock){
    // Not even latched: one more push, and if it still springs up somebody is
    // too big for it (settleSeat says so).
    if(!c.player&&(a.tries??0)<4)c.action={kind:'check',k:a.k,t:0,len:1,tries:(a.tries??0)+1}
    return
   }
   c.checked.add(a.k);x.checked=true;this.event('check')
   if(c.player&&this.notice?.at!==this.time){
    const r=rowOf(a.k),done=sideSeats[c.side].every(i=>c.checked.has(r*SEATS+i))
    this.tell(seatName(a.k)+' · '+(p?'harness snug, flaps shut on the legs.':'empty, harness down and flaps shut.')+(done?' Row '+(r+1)+' is done on your side.':''))
   }
  }
 },
 // ---- Player attendant.
 // k for a box: {id, button} with button 'estop', 'enable' or 'airGates'.
 attendantAction(kind,k){
  const c=this.crews[this.playerCrew];if(!c||c.action)return false
  if(c.holding){if(kind==='panel'&&k.button==='enable')return true;this.releaseEnable(c)}
  if(kind==='panel'){
   const q=station.panels[k.id];if(!q||dist(c,q.spot)>1.1)return false
   if(k.button==='enable'&&k.id!==c.panel||k.button==='airGates'&&!q.airGates)return false
   if(k.button==='airGates'&&!this.panels[k.id].airGates&&this.trains.some(t=>t.phase==='advance'))noteConduct(this,'gateMoving','','attendant')
   c.action={kind,id:k.id,button:k.button,t:0,len:k.button==='estop'?.2:.4};return true
  }
  const st=this.stationTrain
  if(kind==='check'||kind==='pull'){
   if(!st||!this.locked||st.tilt>.02||dist(c,this.seatSpot(k,c.side))>1.2)return false
   c.action={kind,k,t:0,len:kind==='pull'?1.1:1.05};return true
  }
  if(kind==='clean'){
   if(!st||st.v||!st.seats[k].dirty||st.seats[k].p||dist(c,this.seatSpot(k,c.side))>1.2)return false
   c.action={kind,k,t:0,len:12};return true
  }
  // A guest in a lane against the height stick.
  if(kind==='measure'){
   if(Math.abs(c.z-station.gateZ)>1||Math.abs(c.x-station.gate(k.r))>1)return false
   c.action={kind,id:k.id,r:k.r,t:0,len:1.6};return true
  }
  return false
 },
 signal(kind){
  const c=this.crews[this.playerCrew];if(!c)return
  if(kind==='clear'&&!c.early&&this.dispatchPermit&&crewSeats(c).some(k=>!c.checked.has(k))){c.early=true;noteConduct(this,'prematureClear','','attendant')}
  // Asking for a restraint means standing at its row.
  if(kind==='open'||kind==='fist'){
   const r=[...Array(CARS).keys()].find(r=>Math.abs(c.x-station.aisle(r))<.7);if(r==null||Math.abs(c.z)>2.4){this.tell('Stand in front of the row first, so the booth can see which one you mean.');return}
   c.row=r
   const st=this.stationTrain
   if(kind==='fist'&&!this.reopened&&this.locked){this.tell('No fist on a normal lock: it is for a restraint that was opened again.')}
   if(kind==='open'&&st)for(const k of crewSeats(c))if(rowOf(k)===r){const p=st.seats[k].p;if(p?.issue?.found&&guestIssues[p.issue.kind]?.off)p.off=true}
  }
  this.thumb(c,kind)
 },
 // ---- Simulated operator.
 operatorAI(dt){
  const ai=this.ai,d=this.desk
  // A button they keep down comes up again by itself.
  if(ai.up&&this.time>=ai.up.at){for(const id of ai.up.ids)this.press(id,false);ai.up=null}
  ai.wait-=dt;if(ai.wait>0)return
  ai.wait=.5+this.random()*.4
  if(ai.lockGoal!=null)return
  // Arms crossed on the platform and the ENABLE still down: the E-stop.
  if(!this.estopIn&&(this.sequence||this.clearing)&&this.crews.some(c=>c.signal==='stop'&&this.time-(c.signalAt??0)>1.3)){this.press('estop');return}
  // Up off the stool before anything that takes them away from the panel.
  if(this.op.sit>0&&!this.op.sits){ai.wait=.1;return}
  if((this.evac||this.op.out||this.op.path?.length||this.activeFaults.some(f=>f.major))&&this.evacOperator())return
  if(this.lockBusy('booth','op')||!this.lockout.booth.on&&!this.lockout.booth.locks.length){ai.lockGoal=false;return}
  if(!d.power){this.darkAI();return}
  if(this.openingStops())return
  if(d.estop){ai.estopAt??=this.time;if(this.time-ai.estopAt>10&&!this.activeFaults.some(f=>f.needsTech||f.cause())){this.press('estop');ai.estopAt=null;ai.wait=2}return}
  if(this.estopIn)return
  if(this.latched){this.press('estopReset');ai.wait=1.5;return}
  // Whatever is repaired is acknowledged right away, even with another fault
  // still open: maintenance may be waiting for the ride to come to rest.
  if(this.alarms.length&&this.activeFaults.some(f=>!f.needsTech&&!f.cause()&&this.alarms.includes(f.text))){this.press('ack');return}
  const f=this.standing
  if(this.alarms.length&&!f.some(f=>f.needsTech)){this.press('ack');return}
  // Maintenance has asked for the ride to stand.
  if(this.wantStop&&this.run){if(!this.stopping)this.press('rideStop');return}
  if(f.some(f=>f.needsTech)){if(this.role==='maintenance')this.letOff();return}
  if(!this.alarms.length&&f.length){if(f.every(f=>!f.cause()))this.press('ack');return}
  if(this.alarms.length){this.press('ack');return}
  if(this.wantStop||!this.run&&(this.techOut||this.wrench&&this.gateOpen))return
  if(this.openingAI()||this.closingAI())return
  if(this.handsOff.on||this.changeAI())return
  if(d.transferKey){this.turnKey('transferKey',false);return}
  if(d.mode!=='auto'){this.turnKey('mode','auto');return}
  if(d.bypass){this.turnKey('bypass',false);return}
  for(const k of ['mode','transferKey','bypass'])if(d.keys[k]){this.takeKey(k);return}
  if(!this.run){if(!this.stopping&&!this.closed||this.trains.some(t=>t.phase==='svHold'))if(!this.supplyBlock)this.press('rideStart');return}
  if(this.run&&!this.liftRun){this.press('liftStart');return}
  const st=this.stationTrain
  if(!st||st.v)return
  // The seats did not come all the way down, or not all the way up: down by hand.
  if(this.chassisStuck){if(!d.chassisDown)this.press('chassisDown',true);ai.wait=.3;return}
  if(d.chassisDown)this.press('chassisDown',false)
  if(this.sequence||this.arrival)return
  const ask=this.crews.find(c=>c.signal==='open'),fists=this.crews.filter(c=>c.signal==='fist'),fist=fists.find(c=>this.rowReopened(c.row))??fists[0]
  if((ask||fist)&&this.locked){
   const q=ask||fist
   if(this.time-(q.signalAt??0)<1.1){ai.wait=.3;return}
   // The harnesses of that row first, then its foot flaps.
   const at=st.seats.filter((x,k)=>rowOf(k)===q.row),shut=at.some(x=>x.cmd>0&&!x.stuck)
   if(ask&&!shut&&at.every(x=>x.flapTo===0||x.flapOpen))return
   this.rowPress(q.row,ask?(shut?'unlockHarness':'flapUnlock'):this.reopened?'latchHarness':null);ai.wait=1.2;return
  }
  if(this.openStuck())return
  const riders=st.seats.some(x=>x.p&&x.p.state==='riding')
  const send=this.testCycles>0||this.noLoad(st)||this.trains.some(t=>t!==st&&t.seats.some(x=>x.p))
  const waiting=this.lanes.some(l=>l.length)||this.walkers.some(w=>w.state==='board')
  if(this.floor>.97&&this.locked&&!st.unlocked&&(riders||waiting||send)){this.rowPress(null,'unlockHarness');ai.wait=1.4;return}
  // The flaps by themselves, once the harnesses are free.
  if(this.floor>.97&&!this.locked&&!st.flapsOut){this.rowPress(null,'flapUnlock');ai.wait=1;return}
  if(this.weatherHold&&!this.locked&&this.floor>.97)for(const x of st.seats)if(x.p?.state==='seated')x.p.state='riding'
  if(!this.locked){
   const settled=!riders&&!this.boardingNow()&&!this.walkers.some(w=>w.state==='leave'&&w.z>-clearZ)&&!this.gateCmd.some(Boolean)
   const seated=st.seats.every(x=>!x.p||x.p.sitT>x.p.ready+1.2)
   if(!this.opened&&!this.opening.gates&&!this.crews.find(c=>c.panel)?.player)return
   const toCome=!this.testing&&!this.noLoad(st)&&this.lanes.some((l,r)=>l.length&&!st.opened?.[r]&&this.seatsFree(st,r))
   if(settled&&seated&&!toCome&&(st.seats.some(x=>x.p)&&!this.weatherHold||send)){this.rowPress(null,'latchHarness');ai.wait=1}
   return
  }
  if(!st.unlocked)return
  // A row at a time: hold its button and LOCK as soon as both sides have been
  // over it; whatever stays open is called out (the operators' video).
  const call=st.seats.flatMap((x,k)=>x.cmd===2&&x.pin<2&&!x.stuck&&x.pinT>1&&!x.called?[k]:[])
  if(call.length){this.callSeats(call);ai.wait=1.2;return}
  for(let r=0;r<CARS;r++)if(this.rowChecked(r)&&st.seats.slice(r*SEATS,r*SEATS+SEATS).some(x=>x.lock&&x.cmd!==2)){this.rowPress(r,'lockHarness');ai.wait=.7;return}
  if(!this.crews.every(c=>c.signal==='clear')||!st.seats.every(proven))return
  if(this.heldBack(st))return
  if(this.dispatchReady){this.hold(['dispatchL','dispatchR'],.5);ai.wait=.6}
 },
 // Keep buttons down for a moment.
 hold(ids,t){for(const id of ids)this.press(id,true);this.ai.up={ids,at:this.time+t}},
 // A row's button (or ALL ROWS) with one of the harness buttons.
 rowPress(r,id){if(!id)return;const row=r==null?'allRows':'row'+(r+1);this.press(row,true);this.press(id,true);this.ai.up={ids:[row],at:this.time+.45}}
}
export const click=.034                  // one tooth of the ratchet (estimate)
