// Jersey Devil Coaster's platform: guests who step off and onto a train that
// never stops, the attendants' checks beside the rolling cars and the
// simulated crew. DOM-free; installed on the simulator by sim.js.
//
// From the player's two videos: the deck with the rail level in it, a yellow
// stripe along both edges and the raised yellow curb on the unload side, the
// load side to the riders' left with the guests behind a grey railing, the
// exit through a gap in the right-hand railing and down a ramp along the
// station, white bollards at the rear end, the green-and-red height stick, the
// sign "Riders prepare to exit ride vehicle once your restraint has been
// released", the attendant who lifts each bar at the rear of the unload side,
// and the operator's booth, a small dark cabin past the middle of the load
// side with its door on the front end, behind the line of bollards, rails and
// a gate that crosses the platform there. The columns and both edges are solved
// from the videos and the 2025 aerial photograph to about 20 cm, the rest
// against the columns; the queue's way up, how the crew divides
// the work and every timing but the speed of the train are game estimates.
import {face} from './desk.js'
import {feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {edge,guestIssues,verify,proven,seatName} from './guests.js'
import {installDelays} from './delays.js'
import {CARS,P,carOffset,xAt,release,holds,half} from './track.js'
import {stairs,onStairs,ramp,onRamp} from './stairs.js'

export const station={
 front:16.6,rear:-15.2,P,south:-5.3,north:3.55,
 // The slot the train runs in; the stripes; the edge board on the unload side,
 // its height over the deck and its thickness.
 edge:{load:-.352,unload:.47},strip:{load:.26,unload:.155},curb:.18,board:.036,
 columns:[-13.9,-7.95,-2,3.95,9.9,15.85],columnZ:[3.4,-4.8],
 roof:{x0:-15.7,x1:17,z0:-5.35,z1:4,eaves:3.93,ridge:5.33,ridgeZ:-.7},
 rail:{load:-3,unload:3.38,side:-1.77,far:-3.3},     // the queue's; the exit side's; either side of the pen in front of the booth
 // The line across the platform just past the booth: the middle of it, the
 // gate on the unload side and its hinge post; the gate from the pen to the queue.
 line:{x:6.2,z0:2.15,z1:3.23,post:[6.06,3.23],queue:[7.3,8.1]},
 queueGap:[-11.5,-10.3],exitGap:[-12.9,-8.25],
 exitDeck:{x0:-13.2,x1:-7.9,z1:5.75},
 height:{x:-12.4,z:-2.92},sticks:[{x:-12.4,z:-2.92},{x:-8.12,z:3.12}],
 bins:[[-11.75,-2.72],[-8.32,3.02]],coolers:[[6.14,-3.13,P+.15],[-8.4,5.45,P]],
 bollards:[[-14.85,-1.75],[-14.85,1.55],[6.3,-.82],[6.33,1.19]],
 // Heights of the booth are over the deck; its floor and the landing outside
 // its door lie a step up.
 // sill, head: of every window. Its size, the windows, the door and the panel's
 // place inside are solved from the player's photograph of it being built.
 booth:{x0:3.66,x1:5.56,z0:-3.43,z1:-2,wall:.07,floor:P+.15,sill:1.19,head:2.28,high:2.86,low:2.64,door:{z0:-3.23,z1:-2.52}},
 landing:{x0:5.56,x1:6.33,z0:-3.3,z1:-2},
 console:{x:4.355,z:-2.93},
 lockHolder:{x:4.02,y:P+1.53,z:-3.43+.083},     // hasp and padlocks on the booth's back wall
 thumbsOut:true,holdHigh:true,
 // Attendants. work: what each one does; home: where they stand between cars.
 posts:{
  loadCheck:{side:0,name:'LOAD CHECK',spot:{x:-4.6,z:-1.22},watch:-.9},
  unload:{side:1,name:'UNLOAD',spot:{x:-13.4,z:1.22},watch:-2.2},
  unloadCheck:{side:1,name:'UNLOAD CHECK',spot:{x:-2.4,z:1.22},watch:-2.4},
  grouper:{side:0,name:'GROUPER',spot:{x:-9.75,z:-2.45},watch:-1.9}
 },
 crew:[{post:'loadCheck',jobs:['check']},{post:'unload',jobs:['open']},{post:'unloadCheck',jobs:['check','enable']},{post:'grouper',jobs:['group']}],
 // Three: the two at the contacts as with four, and one on the unload side who
 // brings every bar down, checks it and works the panel (the player).
 crewOfThree:[{post:'unload',jobs:['open']},{post:'unloadCheck',jobs:['check','enable']},{post:'grouper',jobs:['group']}],
 crewOfTwo:[{post:'loadCheck',jobs:['check','group']},{post:'unload',jobs:['open','enable']}],
 panels:{},
 // The attendant's box on the column one back from the booth, behind the white
 // deck box (the player's two photographs): y over the deck, where they stand
 // to press it, in the yellow square painted there (half its sides): facing
 // the front of the station, the box beside their right hand, the left arm
 // straight up with the thumb (the player).
 box:{x:-1.955,z:3.17,y:1.38,spot:{x:-2.33,z:2.66},face:Math.PI/2,square:{x:-2.1,z:2.6,a:.38,b:.36}},
 // Deck boxes: x0, x1, z0, z1. Nobody walks through them.
 chests:[[-1.66,-.36,2.52,3.18],[2.05,3.3,-2.7,-2.05]]
}
export const panelIds=[]
// The operator panel's middle and its slope: its back edge against the wall just
// under the window's sill, in the corner at the operator's right hand; to the
// left it leaves two thirds of a meter to the front wall.
export const tilt=.48,panelAt={x:station.console.x,y:P+station.booth.sill-.055-face.h/2*Math.sin(tilt),z:station.booth.z1-station.booth.wall-.035-face.h/2*Math.cos(tilt)}
// The head of the queue, at the opening in the load side's railing.
export const entry=[-10.9,-3.5]
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const climbs={in:1.5,out:1.3}        // to get on, and off, s (climb.js)
const shown=.9                            // how long a thumb stays up before whoever gave it goes to hold ENABLE, s
const tooth=.03                          // one tooth of a lap bar's ratchet, as a share of its travel
const sway=(t,k)=>{const v=Math.sin(t*12.9898+k*78.233)*43758.5453;return v-Math.floor(v)}
// A car's middle, over which its foot plates are, and how far behind it its
// guest sits (seat.js).
export const seatX=(t,k)=>xAt(t.s)-(t.back||0)+carOffset(k),sit=-.2
export {seatName}

export function installPlatform(s){
 Object.assign(s,{
  lanes:[[]],walkers:[],binItems:[],lostFound:[],panels:{},
  crews:({2:station.crewOfTwo,3:station.crewOfThree}[s.attendants]??station.crew).map(({post,jobs},i)=>{const {side,spot,watch}=station.posts[post];return {i,post,jobs,side,x:spot.x,z:spot.z,heading:watch,path:[],action:null,task:null,holding:null,signal:null,player:false,t:0}}),
  op:{x:station.console.x,z:station.console.z,y:station.booth.floor,heading:0,stride:0},
  playerCrew:-1,ai:{wait:0}
 })
 installDelays(s)
}
// Off the platform: through the gap in the unload side's railing and down the
// ramp along the station to the path.
export const exitRoute=()=>[[-10.6,3.3],[-9.4,4.75],ramp.top,ramp.foot,[13.1,5.4],[13.3,12],[16,24]]
const decks=[[station.rear,station.front,station.south,station.north],[station.exitDeck.x0,station.exitDeck.x1,station.north-.05,station.exitDeck.z1]]
export const inBooth=(x,z)=>{const b=station.booth;return x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1}
export const onDeck=(x,z)=>decks.some(d=>x>=d[0]&&x<=d[1]&&z>=d[2]&&z<=d[3])
const onLanding=(x,z)=>{const q=station.landing;return x>=q.x0&&x<=q.x1&&z>=q.z0&&z<=q.z1}
export function levelAt(x,z){return inBooth(x,z)||onLanding(x,z)?station.booth.floor:onDeck(x,z)?P:onStairs(stairs.queue,x,z)??onStairs(stairs.crew,x,z)??onRamp(x,z)??0}
// Past the line just beyond the booth: between a bollard and the rail for the
// crew, guests by the gate on the unload side. The points on either side of it.
export function pass(a,b,guest=false){
 const {x,z0,z1}=station.line;if((a.x-x)*(b.x-x)>=0)return []
 const k=b.x>x?1:-1,z=guest?(z0+z1)/2:a.z<0?-.6:.84,far=Math.abs(a.x-x),on=[x+k*.6,z]
 if(far<.61&&Math.abs(a.z-z)<.12)return [on]
 return [...!guest&&far>1.51?[[x-k*1.5,a.z<0?-.98:1]]:[],[x-k*.6,z],on]
}
// The same for a whole way of {x,y,z} on the platform.
export function through(from,way,guest=false){
 const out=[],up=q=>q.y!=null&&Math.abs(q.y-P)>.2;let p=from
 for(const q of way){if(!up(p)&&!up(q)&&onDeck(p.x,p.z)&&onDeck(q.x,q.z))for(const [x,z] of pass(p,q,guest))out.push({x,y:P,z});out.push(q);p=q}
 return out
}
// The corners to go round when a deck box is in the way.
const room=.3
const clear=(p,q,[a,b,d,e])=>{let t0=0,t1=1;for(const [u,v,lo,hi] of [[p[0],q[0]-p[0],a,b],[p[1],q[1]-p[1],d,e]]){if(Math.abs(v)<1e-9){if(u<=lo+1e-6||u>=hi-1e-6)return true;continue}const [m,n]=[(lo-u)/v,(hi-u)/v].sort((m,n)=>m-n);t0=Math.max(t0,m);t1=Math.min(t1,n)}return t0>=t1-1e-6}
export function round(c,x,z){
 const line=pass(c,{x,z}),on=line.at(-1);if(on)return [...line.length>1?round(c,...line[0]):[],...line,...round({x:on[0],z:on[1]},x,z)]
 for(const [x0,x1,z0,z1] of station.chests){
  const q=[x0-room,x1+room,z0-room,z1+room],A=[q[0],q[2]],B=[q[1],q[2]],from=[c.x,c.z],to=[x,z];if(clear(from,to,q))continue
  const len=w=>[...w,to].reduce(([l,p],n)=>[l+Math.hypot(n[0]-p[0],n[1]-p[1]),n],[0,from])[0]
  const ways=[[A],[B],[A,B],[B,A]].filter(w=>[...w,to].every((n,i)=>clear(i?w[i-1]:from,n,q))).sort((m,n)=>len(m)-len(n));if(ways.length)return ways[0]
 }
 return []
}
function go(p,points){p.path=points.map(([x,z])=>({x,z}))}
// Places out on the ride have their own height, y; up and down stairs people
// are slower.
export function stepWalk(p,dt,pace=1.15){
 let left=pace*dt
 while(left>0&&p.path?.length){
  const q=p.path[0],flat=dist(p,q),up=q.y==null?0:q.y-(p.y??P),d=Math.hypot(flat,up)
  if(d<1e-3){if(q.y!=null)p.y=q.y;p.path.shift();continue}
  if(flat>.01)p.heading=Math.atan2(q.x-p.x,q.z-p.z)
  const slow=Math.abs(up)>.3*flat?1.8:1
  if(left<d*slow){const k=left/(d*slow);p.x+=(q.x-p.x)*k;p.z+=(q.z-p.z)*k;if(q.y!=null)p.y=(p.y??P)+up*k;break}
  p.x=q.x;p.z=q.z;if(q.y!=null)p.y=q.y;left-=d*slow;p.path.shift()
 }
 return !p.path?.length
}
export function atEnable(c){
 const q=station.box.square
 return !!c&&Math.abs(c.x-q.x)<=q.a&&Math.abs(c.z-q.z)<=q.b&&Math.abs((c.y??P)-P)<.4
}
export const platformMethods={
 platformStep(dt){
  this.line?.update(dt,null,1)
  this.guestStep(dt)
  this.delayStep(dt)
  for(const t of this.trains)this.seatStep(t,dt)
  this.crossStep(dt)
  this.crewStep(dt)
  this.evacStep(dt)
  if(this.role!=='operator')this.operatorAI(dt)
 },
 // Trains in the station, the front one first.
 get platformTrains(){return this.trains.filter(t=>t.phase==='station').sort((a,b)=>xAt(b.s)-xAt(a.s))},
 seatX,
 // ---- One guest at a time goes through the opening, for the car that is just
 // coming past: the grouper points at it.
 get nextSeat(){
  if(this.weatherHold||this.closed||this.evac||this.testing||!this.stationOn&&this.platformTrains.some(t=>t.seats.some(x=>x.released)))return null
  for(const t of this.platformTrains)if(!this.noLoad(t))for(let k=0;k<CARS;k++){
   const x=t.seats[k],X=seatX(t,k)
   if(X<-12.1||X>-8.9||x.bypass||x.p||x.for!=null||x.out||x.dirty||x.lock||x.h>.3||!x.cycled)continue
   return {t,k,x}
  }
  return null
 },
 groupStep(dt){
  this.groupT=(this.groupT??0)+dt
  if(!this.line||this.closed||this.atGate||this.groupT<(this.groupGap??.9))return
  const c=this.crews.find(c=>c.jobs.includes('group'));if(c&&(c.action?.kind==='measure'||c.action?.kind==='talk'||c.signal==='stop'))return
  if(!this.line.ready(1)&&!(this.line.fast.length&&this.line.fast[0].d<=.01))return
  const q=this.nextSeat;if(!q)return
  const fast=this.line.fast.length&&this.line.fast[0].d<=.01&&(!this.line.ready(1)||(this.line.served1??0)%4===3)
  this.line.served1=(this.line.served1??0)+1
  const p=fast?(this.line.fastServed++,this.line.fast.shift()):this.line.take(1)[0]
  this.stats.wait+=Math.max(0,this.line.clock-(p.joined??this.line.clock));this.stats.served++
  const w={...p,x:entry[0]+(fast?.5:0),z:entry[1],heading:0,state:'board',train:q.t.id,seat:q.k,stage:0,joinedAt:this.time}
  this.prepareGuest(w);this.groupT=0;this.groupGap=.9+2.4*this.random()**4
  // Nobody under the red of the stick, nobody with a cast, a bag or a drink in
  // them gets as far as the train; the player at the post has to see it.
  if(guestIssues[w.issue?.kind]?.lane){
   const own=c?.player||this.playerCrew>=0&&this.attendants===2
   if(!own){this.turnAway(w);return}
  }
  w.item=this.random()<.07&&this.issueRate>0?'phone':null;w.keepsItem=!!w.item
  if(w.issue?.kind==='refuses'){w.filming=true;w.keepsItem=true;w.item='phone'}
  if(this.gateTalk(w,c))return
  q.x.for=w.id;this.walkers.push(w)
 },
 // Walk up to a rolling car and step in.
 boardStep(w,dt){
  const t=this.trains[w.train],x=t.seats[w.seat],X=seatX(t,w.seat),pace=(w.assistance||['slow','careful'].includes(w.issue?.kind)?.72:1.35)*Math.max(.9,Math.min(1.1,(w.pace??1.56)/1.56))
  // Too late: the car is past where the bars are let go, or the train has left.
  if(t.phase!=='station'||x.bypass||x.out||x.dirty||x.p||!x.lock&&X>release.to+.2||x.lock&&X>-3.2){
   if(x.for===w.id)x.for=null
   w.state='return';go(w,[[-8.9,-2.2],[entry[0],-2.6],[entry[0],entry[1]]]);return
  }
  const lead=Math.min(.7,t.v*.9)
  // To the car behind theirs, until somebody calls them on.
  const lost=w.issue?.kind==='wrong'&&!w.issue.done&&w.stage===1?-1.2:0
  const to=w.stage===0?{x:-10.7,z:-2.35}:w.stage===1?{x:X+lead+.06+lost,z:-1.0}:{x:X,z:-.77},d=dist(w,to),step=pace*dt*(w.stage===2?.62:1)+(w.stage===2?t.v*dt:0)
  if(d>1e-6){w.heading=w.stage===2?.9:Math.atan2(to.x-w.x,to.z-w.z);const k=Math.min(1,step/d);w.x+=(to.x-w.x)*k;w.z+=(to.z-w.z)*k}
  if(d<step+.12){
   if(lost&&this.stepWait(w,dt))return
   if(w.stage<2){w.stage++;return}
   if(x.h>.3||this.stepWait(w,dt))return
   x.p=w;x.for=null;w.state='seated';w.sitT=0;w.settle=Math.max(climbs.in,w.settle);this.walkers.splice(this.walkers.indexOf(w),1)
  }
 },
 guestStep(dt){
  this.groupStep(dt)
  for(const w of [...this.walkers]){
   const out=()=>this.walkers.splice(this.walkers.indexOf(w),1)
   if(w.state==='evac')continue                       // out on the ride: evac.js
   if(w.state==='board'){this.boardStep(w,dt);continue}
   if(w.state==='gate'){const to={x:-10.6,z:-2.5},d=dist(w,to),k=d>.05?Math.min(1,1.1*dt/d):0;w.x+=(to.x-w.x)*k;w.z+=(to.z-w.z)*k;w.heading=d>.1?Math.atan2(to.x-w.x,to.z-w.z):1.2;continue}
   if(w.state==='ramp'&&!w.path?.length)continue
   const arrived=stepWalk(w,dt,this.guestPace(w))
   if(w.state==='return'&&arrived){out();this.line?.people.unshift({...w,state:undefined,d:0,v:0})}
   else if((w.state==='leave'||w.state==='away')&&arrived)out()
  }
  for(const p of this.walkers)p.heading??=0
 },
 boardingNow(){return this.walkers.some(w=>w.state==='board')},
 // ---- Restraints, car by car.
 // The contacts have power, except while a train is pushed back out of the
 // station or stands there in TRANSFER (an estimate: it goes to its bay with
 // every bar down).
 get contactsLive(){const j=this.jog;return this.desk.power&&!this.fault('contact')&&!(j.stationRev||j.preRev||this.desk.mode==='transfer'&&!j.stationFwd&&!j.preFwd)},
 seatStep(t,dt){
  const here=t.phase==='station'
  for(let k=0;k<CARS;k++){
   const x=t.seats[k],p=x.p,stop=this.stopOf(x),X=here?seatX(t,k):0
   if(here){
    const zone=X>=release.from&&X<=release.to&&this.contactsLive
    // The contacts beside the rail let go the ratchet of this one car as it
    // comes past; behind them it catches again.
    if(!x.released){
     if(zone&&x.lock&&!x.stuck){x.lock=false;x.zoneAt=this.time;if(!x.passed){x.passed=true;x.cycled=false}this.event('unlock')}
     else if(!zone&&!x.lock)x.lock=true
    }
    if(x.stuck&&zone&&!x.stuck.at)x.stuck.at=this.time
   }
   let to=x.h
   if(!x.lock){
    if(p&&(p.state==='riding'||p.off)){if(x.lift||this.time-(x.zoneAt??this.time)>3.2)to=0}
    // Nobody closes their own: the crew brings every bar down by hand, and up
    // again when one has to open once more.
    else if(p){p.sitT+=dt;if(x.lift&&!(x.push>0))to=0}
    else if((x.lift||this.time-(x.zoneAt??this.time)>3.6)&&!(x.released&&x.held))to=0
   }else if(here&&p?.state==='seated'&&!p.off)p.sitT+=dt
   if(x.push>0){x.push-=dt;to=Math.max(to,stop)}
   // On its ratchet a bar goes down only, and rests in the last tooth it passed.
   else if(x.lock&&here&&x.h>.01)to=Math.min(x.h,Math.floor(x.h/tooth+1e-6)*tooth)
   if(x.lock&&x.push>0)to=Math.max(to,x.h)
   // Down it starts slowly, runs through the middle and slows into the lap.
   const was=x.h;x.h+=Math.max(-dt/.75,Math.min(dt/.62*(.55+.75*Math.sin(Math.PI*Math.max(0,Math.min(1,x.h/stop)))),to-x.h))
   if(x.lock){
    if(x.h>was){x.fell=(x.fell??0)+x.h-was;if(Math.floor(x.h/tooth+1e-6)>Math.floor(was/tooth+1e-6))this.event('ratchet:'+t.id+':'+k)}
    else if(x.fell){if(x.fell>.15)this.event('barHome:'+t.id+':'+k);x.fell=0}
   }
   if(x.leak&&x.lock&&!(x.push>0)&&here&&X>release.to)x.h=Math.max(.77,x.h-.03*dt)
   x.past=x.h>=verify-1e-6
   if(here&&!x.lock&&!x.past&&x.h<.35)x.cycled=true
   const f=this.fault('prox');x.sensed=x.lock&&x.past&&!(f&&f.train===t.id&&f.seat===k&&here)
   // Riders get out to the right as soon as their bar is up.
   // Once up, out they go, whatever the ratchet does meanwhile.
   if(here&&p&&(p.outT>0||!x.lock)&&(p.state==='riding'||p.off)&&x.h<.3){
    if(p.aidUntil>this.time)continue
    if(p.ramp&&!p.off&&t.v>.02)continue               // only with the train standing
    p.standAt??=this.time+(p.ramp?4+this.random()*5:p.off&&p.off!=='all'?2+this.random()*6:p.issue?.kind==='dazed'?this.between(guestIssues.dazed.rise):p.rise??.4)
    if(this.time<p.standAt)continue
    p.outT=(p.outT??0)+dt;if(p.outT<climbs.out)continue
    p.outT=0;this.getOff(t,k,X)
   }
  }
 },
 getOff(t,k,X){
  const x=t.seats[k],p=x.p,off=p.off;p.standAt=null
  x.p=null;x.checks={};if(!this.ramp?.all.some(w=>w.id===x.for))x.for=null       // kept for the guest from the ramp
  if(x.soiled){x.soiled=false;x.dirty=true}
  p.state='leave';p.x=X;p.z=.77;p.heading=.9;if(p.rode&&((p.id*7919%100)<8||p.issue?.kind==='dazed'))p.shaky=5
  if(p.issue?.kind==='back'&&!p.issue.done&&!off){p.issue.done=true;p.turnAt=this.time+2+this.random()*3;p.from={train:t.id,k}}
  if(off==='all')p.keepsItem=false
  else if(off){this.riderStats.removed++;if(guestIssues[p.issue?.kind]?.seat){x.out=true;x.outUntil=this.time+420;x.leak=null};feed(this,seatName(k)+' · guest '+(guestIssues[p.issue?.kind]?.say||'gets off')+' and is walked to the exit.',{who:'Unload'})}
  this.wayOut(p,X)
  this.walkers.push(p)
 },
 wayOut(p,X=p.x){
  const a=Math.max(-14,Math.min(15,X+.25+.35*sway(p.id,4))),lane=1.35+.75*sway(p.id,5)
  go(p,[[a,.95],[a+.2,lane],...pass({x:a+.2},{x:-7.4},true),...(a>-7.5?[[-7.4,1.9],[-9.1,2.1]]:a<-12.4?[[-12,2.5]]:[]),...exitRoute()])
 },
 // Everybody at their own pace; nobody through the one ahead of them.
 guestPace(w){
  let v=w.assistance?.85:1.22*Math.max(.86,Math.min(1.15,(w.pace??1.56)/1.56))
  if(w.shaky>0&&w.state==='leave'){v*=.66;w.shaky-=1/20}
  const q=w.path?.[0];if(!q)return v
  const dx=q.x-w.x,dz=q.z-w.z,n=Math.hypot(dx,dz);if(n<.05)return v
  for(const o of this.walkers){
   if(o===w||o.state!==w.state||!o.path?.length)continue
   const ax=o.x-w.x,az=o.z-w.z,d=Math.hypot(ax,az);if(d>.75||d<.01||(ax*dx+az*dz)<.72*d*n)continue
   v=Math.min(v,Math.max(.3,1.6*(d-.32)))
  }
  return v
 },
 turnAway(w){
  this.riderStats.removed++;w.state='away'
  const bad=guestIssues[w.issue?.kind];feed(this,'At the opening · '+(bad?.lane?'guest '+bad.say+'; shown the way back.':'guest turned away.'),{who:'Load'})
  // Back along the railing past the line and down the way they came.
  go(w,[[-9.6,-3.35],[2.4,-3.35],[2.8,-4.4],[6,-4.4],[7,-3.8],[15.9,-3.8],stairs.queue.top,stairs.queue.foot,[27,-4.6]])
  this.walkers.push(w)
  if(!bad?.lane)noteConduct(this,'heightRefused','','attendant')
 },
 // ---- Somebody starts across the rail to the other side, though the banner
 // over the load side says not to.
 crossStep(dt){
  const o=this.over
  if(!o){
   if(!this.issueRate||!this.stationOn)return
   const w=this.walkers.find(w=>w.state==='board'&&w.issue?.kind==='cross'&&!w.issue.done&&w.stage===1)
   if(!w)return
   w.issue.done=true;w.state='over';const x=this.trains[w.train].seats[w.seat];if(x.for===w.id)x.for=null
   go(w,[[-9.2,-.75]]);this.over={w,t:0};feed(this,'A guest walks up to the rail between two trains to cross to the other side. STOP.',{who:'Load'});this.event('deny');return
  }
  o.t+=dt
  const still=!this.trains.some(t=>t.phase==='station'&&t.v>.02)
  if(!o.stopped&&still){o.stopped=true;feed(this,'The train stands. The guest is walked back behind the railing.',{who:'Load'})}
  if(!o.stopped&&o.t>.7)for(const c of this.crews)if(!c.side&&!c.player&&c.signal!=='stop'){c.action=null;this.thumb(c,'stop')}
  if((o.stopped&&o.t>4||o.t>11)&&!o.back){o.back=true;o.w.state='return';go(o.w,[[-10.6,-2.2],[entry[0],entry[1]]])}
  if(o.back&&!this.walkers.includes(o.w)){
   if(!o.stopped)noteConduct(this,'slowStop','guest at the rail with a train rolling','operator')
   for(const c of this.crews)if(!c.player&&c.signal==='stop'){c.signal=null;c.okAt=this.time}
   this.over=null
  }
 },
 // ---- After the ride and before it.
 afterDispatch(t){
  for(const x of t.seats)if(x.p)x.p.state='riding'
  if(this.busySince!=null)this.stats.busyIntervals.push(this.time-this.busySince)
  this.busySince=this.line&&this.line.people.length>=CARS*1.5?this.time:null
  this.lastDispatch=this.time
  if(!t.seats.some(x=>x.p))this.lapDone(t)
 },
 freshSeats(t){for(const x of t.seats)Object.assign(x,{checks:{},passed:false,lift:false,released:false,cycled:false,zoneAt:null,for:null});t.clear={};t.enabled=false;t.auth=null;t.leaving=false;t.told=null},
 signalsReset(t){for(const c of this.crews)if(c.signal==='clear'&&(!t||c.signalTrain===t.id))c.signal=null},
 get checkers(){return this.crews.filter(c=>c.jobs.includes('check'))},
 allClear(t){return this.checkers.every(c=>t.clear?.[c.i])},
 // What the operator cannot see on the screen but answers for.
 dispatchChecks(t){
  if(this.crews.some(c=>['stop','open','fist'].includes(c.signal)))noteConduct(this,'stopIgnored','','operator')
  const loose=t.seats.some(x=>x.p?.item&&x.p.keepsItem)
  if(loose)noteConduct(this,'missedLoose','',this.playerCrew>=0?'attendant':'operator')
  if(this.weatherHold&&t.seats.some(x=>x.p))noteConduct(this,'weatherDispatch','','operator')
  if(this.desk.bypass&&t.seats.some(x=>x.p))noteConduct(this,'bypassRiders','','operator')
  for(const x of t.seats)if(x.p?.item&&x.p.keepsItem){this.lostItems++;this.riderStats.items++;x.p.keepsItem=false;x.p.item=null}
 },
 // ---- Crew. They work beside the cars and walk along with them.
 // Beside the bollards at the line they go in close to the cars.
 seatSpot(t,k,side){const x=seatX(t,k)+sit+.04,n=Math.max(0,Math.min(1,1.6-Math.abs(x-station.line.x-.1)/.6));return {x,z:side?1.03-.19*n:-.93+.33*n}},
 crewStep(dt){
  for(const c of this.crews){
   if((c.signal==='open'||c.signal==='fist')&&this.trains[c.rowTrain]?.phase!=='station')c.signal=null
   c.t+=dt
   if(c.path.length){stepWalk(c,dt,c.path[0].y==null?1.5:1.65);if(!c.path.length&&c.face!=null)c.heading=c.face}
   const a=c.action
   if(a){
    const t=a.train!=null&&a.kind!=='shut'?this.trains[a.train]:null,was=a.t
    if(t){const q=this.seatSpot(t,a.k,c.side);c.x+=Math.max(-1.6*dt,Math.min(1.6*dt,Math.max(edge.rear,Math.min(edge.front,q.x))-c.x));c.z+=Math.max(-1*dt,Math.min(1*dt,q.z-c.z));c.heading=c.side?Math.PI:0}
    a.t+=dt
    if(t&&(a.kind==='check'||a.kind==='open'))this.handsOn(c,a,was,t)
    if(a.kind==='shut'){for(const q of ['x','z'])c[q]+=Math.max(-1.7*dt,Math.min(1.7*dt,a.to[q]-c[q]));c.y=a.to.y;if(was<.4&&a.t>=.4)this.trains[a.train].seats[a.k].push=1}
    if(a.kind==='panel'&&was<.3&&a.t>=.3)this.boxPress(a.button,true,c)
    if(a.hold&&!c.player)this.holdStep(c,a)
    if(a.t>=a.len){c.action=null;this.finishAction(c,a)}
   }
   if(!c.player)this.crewAI(c)
  }
 },
 walk(c,x,z,face=null){c.face=face;if(Math.abs(c.x-x)<.01&&Math.abs(c.z-z)<.01)return;go(c,[...round(c,x,z),[x,z]])},
 crewAI(c){
  if(c.action||this.evacCrew(c))return
  if(this.passage?.by===c.i)return
  if(this.estopTest&&c===this.boxCrew){this.estopTestCrew(c);return}
  if(c.goal){this.boxStep(c);return}
  this.findTask(c)
  if(c.task){this.taskStep(c);return}
  // The other one on this side presses while whoever has the box is busy.
  const busy=c.side&&!c.jobs.includes('enable')&&this.crews.find(o=>o.jobs.includes('enable'))?.task,late=busy&&this.enableDue(c)
  // At the box: ENABLE for the front train with every thumb up, in time before
  // it is at the end; STATION STOP when the booth does not see a raised arm.
  if(c.jobs.includes('enable')||late){
   if(this.stationOn&&this.crews.some(o=>o.signal==='stop'&&this.time-(o.signalAt??0)>2.2)){c.goal='stationStop';if(c.signal==='stop')c.signal=null}
   else if(this.enableDue(c))c.goal='enable'
   if(c.goal){c.path=[];this.boxStep(c);return}
  }
  // Off with the signal once the train has its ENABLE or is gone.
  if(c.signal==='clear'&&!c.action?.hold){const t=this.trains[c.signalTrain];if(!t||t.phase!=='station'||t.enabled&&this.time-c.signalAt>1.6||this.time-c.signalAt>9&&this.checkNext(c))c.signal=null}
  if(c.signal==='stop'){if(!this.over&&!c.stopFor)c.signal=null;else{this.stopStep(c);return}}
  if(c.path.length&&!c.follow)return
  c.follow=false
  const at=station.posts[c.post],home=at.spot
  if(c.jobs.includes('open')){
   const q=this.openNext(c)
   if(q){const s=this.seatSpot(q.t,q.k,c.side);if(dist(c,s)>.5){this.walk(c,s.x+.15,s.z,Math.PI);c.follow=true;return}c.path=[];c.action={kind:'open',train:q.t.id,k:q.k,t:0,len:1.35+.35*sway(this.time,q.k)};return}
  }
  if(c.jobs.includes('check')&&!(c.signal==='clear'&&this.time-c.signalAt<1.3)){
   const q=this.checkNext(c)
   if(q){
    const s=this.seatSpot(q.t,q.k,c.side);if(c.signal==='clear')c.signal=null
    if(dist(c,s)>.45){this.walk(c,s.x+q.t.v*.4,s.z,c.side?Math.PI:0);c.follow=true;return}
    c.path=[];c.action={kind:'check',train:q.t.id,k:q.k,t:0,len:.95*(.8+.45*sway(this.time,q.k))+(q.t.seats[q.k].h<.5?.75:0)};return
   }
   const t=this.platformTrains.find(t=>!t.clear[c.i]&&t.seats.every((x,k)=>x.checks[c.i]))
   if(t&&c.signal==null){t.clear[c.i]=true;c.signalTrain=t.id;c.face=null;this.thumb(c,'clear');return}
  }
  if(c.signal==='clear')return
  if(c.jobs.includes('group')&&c.jobs.length===1&&this.walkers.some(w=>w.state==='board'&&w.stage===0)&&!c.path.length)c.heading=-1.2
  if(dist(c,home)>.35)this.walk(c,home.x,home.z,at.watch)
 },
 boxStep(c){
  const q=station.box
  if(c.goal==='enable'?!this.enableDue(c):!this.stationOn){c.goal=null;c.path=[];if(c.stopFor)this.thumb(c,'stop');return}
  if(c.signal==='clear'){if(this.time-c.signalAt<shown)return;c.signal=null}
  if(dist(c,q.spot)>.1){if(!c.path.length)this.walk(c,q.spot.x,q.spot.z,q.face);return}
  c.path=[]
  // There before the other side's thumb is up: they wait at the box for it.
  if(c.goal==='enable'&&!(this.enableReady(this.toSend)&&this.allClear(this.toSend))){c.heading=q.face;return}
  c.heading=q.face;c.action=this.pressOf(c.goal);c.goal=null
 },
 // A press on the panel. DISPATCH ENABLE is held until it is let go of.
 pressOf:button=>({kind:'panel',id:'exit',button,t:0,...button==='enable'?{hold:true,len:Infinity}:{len:.8}}),
 // Is it time for this one to go and hold ENABLE? As soon as their own all
 // clear for the front train is given, wherever it is on the platform; one of
 // them only.
 enableDue(c){
  const t=this.toSend
  return !!t&&!t.enabled&&!t.auth&&this.proved(t)&&!this.keptBack(t)&&(this.checkers.includes(c)?!!t.clear?.[c.i]:this.allClear(t))&&this.liftOn&&this.stationOn&&!this.lapsOver&&!this.crews.some(o=>o!==c&&(o.goal==='enable'||o.action?.hold))
 },
 // The simulated booth lets this one wait for a change of trains (trains.js):
 // no use standing there with a thumb up.
 keptBack(t){return this.role!=='operator'&&this.heldBack(t)},
 // Holding it with a thumb up: off once the lamp stays lit, the train is
 // authorized; when the request was lost; or for the red one above it when
 // somebody signals stop.
 holdStep(c,a){
  if(a.t<.5)return
  const t=this.trains.find(t=>t.enabled&&!t.auth&&!this.keptBack(t)&&this.allClear(t)),stop=this.stationOn&&this.crews.some(o=>o.signal==='stop'&&this.time-(o.signalAt??0)>1)
  if(t&&!stop&&this.liftOn){a.off=null;return}
  a.off??=a.t;if(!stop&&a.t-a.off<.45)return
  this.letGo(c);if(stop)c.goal='stationStop'
 },
 letGo(c){const a=c?.action;if(!a?.hold)return false;c.action=null;if(a.t>=.3)this.boxPress('enable',false,c);return true},
 // The next bar to lift: the car that has just come under the contacts.
 openNext(c){for(const t of [...this.platformTrains].reverse())for(let k=0;k<CARS;k++){const x=t.seats[k],X=seatX(t,k);if(!x.lock&&!x.lift&&X>release.from&&X<release.to-1.5&&!(x.p?.state==='seated'))return {t,k}}return null},
 // The next bar to check, in the order the cars come; the one across the rail
 // follows the first.
 checkNext(c){
  const second=c.side&&this.checkers.length>1
  for(const t of this.platformTrains){
   for(let k=0;k<CARS;k++){
    const x=t.seats[k],X=seatX(t,k)
    if(x.checks[c.i]&&!(x.h<verify&&x.lock))continue
    if(X<release.to+.15&&(this.contactsLive||!this.shutdown)||second&&!Object.keys(x.checks).length&&X<-1)break
    // Never on somebody who has yet to get off after their ride.
    if(x.for!=null||!x.lock||x.stuck||x.p&&(x.p.state==='riding'||x.p.sitT<(x.p.settle??1.6)))break
    return {t,k}
   }
  }
  return null
 },
 thumb(c,kind){c.signal=kind;c.signalAt=this.time;this.event('thumb')},
 // Both hands on the bar: a check pushes it down and pulls at it, a lift brings
 // it up over the rider's head.
 handsOn(c,a,was,t){
  const x=t.seats[a.k],u=a.t/a.len,hump=(b,e)=>u<b||u>e?0:Math.sin((u-b)/(e-b)*Math.PI)
  if(a.kind==='open'){if(u>=.28&&!x.lift){x.lift=true;x.held=false;this.event('lift')}return}
  // The grip seats, unloads, then pulls against the pawl. Never move the
  // sensed lock with a purely visual compliance check.
  x.pull=a.down?hump(.68,.99):.45*hump(.08,.37)+hump(.42,.92)
  x.tug=x.pull
  // Up: brought down over the shoulders into the lap; down already: pushed and pulled at.
  if(was<=0){if(x.released){x.lift=false;x.held=true}a.from=x.h;a.down=x.h<.5;x.push=a.down?1.25:.5;if(!a.down)this.event('tug')}
  if(u>=1)x.pull=x.tug=0
 },
 finishAction(c,a){
  if(a.kind==='tool'){if(a.job==='take')this.leverTake(c.i);else this.leverHang(c.i);return}
  if(a.kind==='shut'){this.evacShut(a.k);return}
  if(a.kind==='panel'){this.boxPress(a.button,false);if(c.stopFor&&!c.player)this.thumb(c,'stop');return}
  if(this.finishTask(c,a)||a.train==null)return
  const t=this.trains[a.train],x=t.seats[a.k],p=x.p
  if(a.kind!=='check'||t.phase!=='station')return
  this.creepSeen(c,t,a.k,a.from)
  const off=this.settleSeat(c,t,a.k)
  if(off?.talk){c.action={kind:'talk',train:t.id,k:a.k,t:0,len:off.talk};return}
  if(off?.open){if(!c.player)c.task={kind:'off',stay:true,train:t.id,k:a.k,id:p.id};return}
  if(off==='again'){if(!c.player)c.action={kind:'check',train:t.id,k:a.k,t:0,len:1.3};return}
  if(off){if(!c.player)c.task={kind:'off',train:t.id,k:a.k,id:p.id};return}
  if(!x.lock){if(c.player&&x.released)this.tell(seatName(a.k)+' · bar down. Point a closed fist at the booth (C) to have it locked.');return}
  if(x.h<verify&&!x.leak){if(!c.player&&(a.tries??0)<4)c.action={kind:'check',train:t.id,k:a.k,t:0,len:1,tries:(a.tries??0)+1};else if(c.player)this.tell(seatName(a.k)+' · the bar is still short. Push it again.');return}
  if(!x.cycled&&!this.shutdown){if(!c.task&&!c.player)c.task={kind:'cycle',train:t.id,k:a.k};else if(c.player)this.tell(seatName(a.k)+' · it has not been up since the last ride, so the screen keeps it yellow. Signal the booth to stop and open it (O).');return}
  x.checks[c.i]=true;this.event('check')
  if(c.player&&this.notice?.at!==this.time)this.tell(seatName(a.k)+' · '+(p?this.barText(x):'empty, bar down')+'.')
 },
 barText(x){const d=x.h-verify;return d<.04?'bar just far enough down':d<.14?'bar down':'bar snug'},
 // What there is to do at a car: a bar the booth has let go comes up once, then
 // down again by hand before the fist.
 handWork(c,x){
  if(x.dirty&&!x.p)return 'clean'
  if(x.released)return !x.cycled||x.h>.3&&this.emptying(x)?'open':'check'
  return !c.jobs.includes('check')&&!x.lock?'open':'check'
 },
 emptying(x){const i=x.p?.issue;return !!i?.found&&!i.done&&!!guestIssues[i.kind]?.open},
 // ---- Player attendant: the check on the load side, or the unload side with
 // its box.
 attendantAction(kind,k,train){
  const c=this.crews[this.playerCrew];if(!c)return false
  if(kind==='box'&&k!=='enable')this.letGo(c)               // the other hand is quick
  if(c.action)return false
  const t=this.trains[train??this.platformTrains[0]?.id]
  if(kind==='check'){
   if(!t||!t.seats[k]||t.phase!=='station'||dist(c,this.seatSpot(t,k,c.side))>1.3)return false
   const x=t.seats[k]
   if(x.for!=null||x.p?.state==='seated'&&x.p.sitT<climbs.in){this.tell(seatName(k)+' · wait for the rider to sit fully.');return false}
   if(x.released&&(x.p?.off||this.emptying(x))){this.tell(seatName(k)+(x.p.off?' · the guest is still getting out.':' · the guest is still emptying the pocket.'));return false}
   if(!x.lock&&!x.released){this.tell(seatName(k)+' · the contacts still hold its ratchet open. Bring the bar down once the car is past them.');return false}
   if(t.seats[k].p?.state==='riding'){this.tell(seatName(k)+' · this guest has not got off yet: the bar did not let go. It has to be opened first.');return false}
   c.path=[];c.action={kind,train:t.id,k,t:0,len:t.seats[k].h<.5?1.8:1.05};return true
  }
  if(kind==='open'){
   const x=t?.seats[k];if(!x||t.phase!=='station'||dist(c,this.seatSpot(t,k,c.side))>1.3)return false
   if(x.lock||(x.released?x.h<.05:x.lift||x.p?.state==='seated')){this.tell(seatName(k)+' · '+(x.lock?'the bar is locked. The contacts let it go at the rear end of the platform.':'this bar has been up already.'));return false}
   c.path=[];c.action={kind,train:t.id,k,t:0,len:1.45};return true
  }
  if(kind==='clean'){const x=t?.seats[k];if(!x?.dirty||x.p||dist(c,this.seatSpot(t,k,c.side))>1.3)return false;c.action={kind,train:t.id,k,t:0,len:11};return true}
  if(kind==='box'){if(dist(c,station.box)>1.25||k==='enable'&&!atEnable(c))return false;c.path=[];c.heading=Math.atan2(station.box.x-c.x,station.box.z-c.z);c.action=this.pressOf(k);return true}
  if(kind==='measure'){
   const g=this.atGate?.w;if(g?.id===k){if(dist(c,g)>1.9)return false;c.action={kind:'talk',id:k,t:0,len:this.atGate.len};this.tell('Guest at the opening · '+guestIssues[g.issue.kind].fix);return true}
   const w=this.walkers.find(w=>w.id===k&&w.state==='board'&&w.stage<2);if(!w||dist(c,w)>1.7)return false
   c.action={kind,id:k,t:0,len:1.2};return true
  }
  return false
 },
 signal(kind){
  const c=this.crews[this.playerCrew];if(!c)return
  const cars=this.platformTrains.flatMap(t=>t.seats.map((x,k)=>({t,k,x,d:dist(c,this.seatSpot(t,k,c.side))}))).sort((a,b)=>a.d-b.d);let near=cars[0]
  if(kind==='clear'){
   if(c.signal==='stop'||c.signal==='open'||c.signal==='fist'){c.okAt=this.time;c.signal=null;this.thumb(c,'clear');c.signalTrain=this.platformTrains[0]?.id??0;return}
   const t=this.platformTrains.find(t=>!t.clear[c.i]);if(!t)return
   if(t.seats.some(x=>!x.checks[c.i])&&!t.early){t.early=true;noteConduct(this,'prematureClear','','attendant')}
   t.clear[c.i]=true;c.signalTrain=t.id
  }
  if(kind==='open'||kind==='fist'){
   // The fist is for the open bar beside them, even with a shut one a step nearer.
   if(kind==='fist'){
    near=cars.find(q=>q.x.released&&q.d<1.9)
    if(!near){this.tell(c.signal==='open'?'The booth has not let that bar go yet.':cars.some(q=>q.x.released)?'Stand beside the open car first, so the booth can see which one you mean.':'No fist on a normal lock: it is for a bar that was opened again.');return}
   }
   if(!near||near.d>1.3&&kind==='open'){this.tell('Stand beside the car first, so the booth can see which one you mean.');return}
   if(kind==='open'&&near.x.released){this.tell(seatName(near.k)+' · the booth has let this bar go already.');return}
   c.row=near.k;c.rowTrain=near.t.id
   if(kind==='open'&&near.x.p?.issue?.found&&guestIssues[near.x.p.issue.kind]?.off)near.x.p.off=true
  }
  this.thumb(c,kind)
 },
 // Weather hold: whoever has just sat down gets off again, then the empty
 // trains keep rolling until the last riders are home.
 clearPlatform(){
  const t=this.platformTrains.find(t=>t.seats.some(x=>x.p?.state==='seated'&&!x.p.off))
  if(t){
   if(this.stationOn){this.press('stationStop');return true}
   if(t.v<.01){this.screenSeat(t.id,'all','release');this.ai.wait=1}
   return true
  }
  if(this.trains.some(t=>t.seats.some(x=>x.p)))return false
  if(this.stationOn&&!this.trains.some(t=>['launch','turn'].includes(t.phase)))this.press('stationStop')
  return !this.stationOn&&!this.platformTrains.some(t=>t.seats.some(x=>x.released))
 },
 // ---- Simulated operator.
 operatorAI(dt){
  const ai=this.ai,d=this.desk
  ai.wait-=dt;if(ai.wait>0)return
  ai.wait=.35+this.random()*.4
  // The E-STOP only for somebody at the rail with a train rolling.
  // Off the button once the train is on the lift, or when the dispatch is lost.
  if(d.opAck){this.release('opAck');ai.wait=.25;return}
  if(this.crews.some(c=>c.signal==='stop')&&this.stationOn){this.press('stationStop');ai.hold='stop';return}
  if(this.handsOff.on)return
  if(d.estop){if(!this.over){this.press('estop');ai.wait=1.5}return}
  if(ai.lockGoal!=null)return
  if(this.evacOperator())return
  if(this.lockWanted!==true&&!this.lockRest('booth')){ai.lockGoal=false;return}
  if(this.box.estop||!this.lockout.room.on&&d.power)return // whoever pushed it pulls it out; the lock is maintenance's
  if(this.closingAI())return
  // Maintenance at the booth for the key: the trains run to their brakes first.
  if(this.keyWanted){if(d.prosafe){if(this.wantKey){if(this.run){if(!this.stopping)this.press('rideStop');ai.wait=1;return}if(!this.still)return}this.turn('prosafe',false);ai.wait=1.5}return}
  if(!d.prosafe&&!this.keyAway){if(!this.activeFaults.some(f=>f.needsTech)){this.turn('prosafe',true);ai.wait=1}return}
  if(!d.power){if(this.lockRest('room')||this.opening)this.darkAI();return}
  if(!d.prosafe)return
  if(this.panelStop)return
  if(this.latched){this.press('estopReset');ai.wait=1.2;return}
  if(this.activeFaults.some(f=>f.needsTech&&f.stop))return
  if(this.alarms.length){this.press('ack');return}
  if(this.openingAI())return
  if(this.changeAI())return
  if(d.mode!=='auto'){this.turn('mode','auto');return}
  if(d.bypass){this.turn('bypass',false);return}
  if(!d.enable){this.turn('enable',true);return}
  if(!this.run){if(!this.stopping&&!this.startBlock&&!this.techOut&&!this.gateOpen&&(!this.closed||this.weatherHold||this.trains.some(t=>t.phase!=='station'&&t.phase!=='pre'&&!t.back&&!t.lane)))this.press('rideStart');return}
  if(!this.liftOn){if(!this.liftFault)this.press('liftStart');ai.wait=1;return}
  // The end of the day: every train where it can stay, then the ride stops.
  if(this.closed&&!this.weatherHold){
   if(this.stationOn&&this.trains.every(t=>['station','pre'].includes(t.phase)||['turn','brakes','block'].includes(t.phase)&&!t.v))this.press('stationStop')
   else if(!this.stationOn&&this.trains.every(t=>!t.v))this.press('rideStop')
   return
  }
  if(this.weatherHold&&this.clearPlatform())return
  // Maintenance at a lap bar: the station stands until it is done.
  {const f=this.seatWork,t=f&&this.trains[f.train];if(t?.phase==='station'){if(this.stationOn){if(!t.v||this.toEnd(t)<.4)this.press('stationStop');ai.wait=.6}if(!this.stationOn)return}}
  // A bar at an attendant's open hand; shut again on the fist.
  const ask=this.crews.find(c=>c.signal==='open'),fist=this.crews.find(c=>c.signal==='fist'),q=ask||fist
  if(q){
   if(this.time-(q.signalAt??0)<.9){ai.wait=.3;return}
   if(this.stationOn){this.press('stationStop');return}
   if(this.trains[q.rowTrain]?.v>.01)return
   const x=this.trains[q.rowTrain].seats[q.row]
   if(ask)this.screenSeat(q.rowTrain,q.row,'release')
   else if(!x.released)q.signal=null
   // On its ratchet a bar still goes down by hand, so the fist counts wherever
   // the bar is, once a guest who gets off is out of the seat.
   else if(!x.p?.off&&(q.player||x.past&&x.cycled))this.screenSeat(q.rowTrain,q.row,'lock')
   else return
   ai.wait=1;return
  }
  // Bars that are down again over empty seats need nobody's fist.
  const open=this.platformTrains.find(t=>t.seats.some(x=>x.released))
  if(open&&!this.crews.some(c=>['off','cycle','stuck'].includes(c.task?.kind)&&c.task.train===open.id)){
   const k=open.seats.findIndex((x,k)=>x.released&&!x.p&&x.cycled&&(x.past||seatX(open,k)<-14.4));if(k>=0){this.screenSeat(open.id,k,'lock');ai.wait=.25;return}
  }
  if(!this.stationOn){
   if(open||this.over||this.crews.some(c=>c.signal==='stop'||c.task?.kind==='off'||c.task?.kind==='cycle'))return
   if(this.weatherHold&&!this.trains.some(t=>t.seats.some(x=>x.p)))return
   if(!this.stationBlock)this.press('stationStart');ai.wait=.8;return
  }
  const next=this.toSend
  // A glance at the screen and at both sides of the train, then the press.
  if(this.ackReady(next)&&!this.lapsOver&&!this.heldBack(next)&&(next.phase==='launch'||this.allClear(next))){if(ai.ackFor!==next.id){ai.ackFor=next.id;ai.wait=.7+.5*sway(this.time,next.id);return}this.press('opAck');ai.wait=.5}
  ai.ackFor=null
 }
}
