// Getting riders off a train that cannot come home: from the lift hill or
// from the brake run. DOM-free; mixed into the ride like platform.js.
//
// The order of work follows what is published about roller coaster
// evacuations in general (ASTM F770 asks every ride for a written plan: who
// does it, with what, what keeps the ride and its vehicles from moving, in
// which order riders leave, which way out, and who needs help; operators of
// B&M and Intamin coasters describe tying the train to the track, a battery
// box plugged into a car away from the station, and one car released at a
// time): tell the riders, get the evacuation approved, empty the station,
// E-STOP in and the CONTROL POWER key off and out, the operator locks out in the
// booth and maintenance in the electrical room, whoever goes out hangs a lock
// of their own (the player; lockout.js), a strap holds the rear car to the
// track, then car by car plug in the battery pack, hold RELEASE, walk that row
// out and count, and take everything back in the reverse order before two
// empty test cycles.
//
// Hydra's own plan is not public. From the player, for Iron Menace: front row
// first and one battery pack. A floorless train has nothing under its
// riders' feet, so a board goes across the rails in front of one row after
// another; that, the station's side of the lift as the way down, the path
// back to the exit stairs, where the sockets and straps are and every time
// are game choices (REALISM.md). The control system knows nothing of all
// this: its panel is switched off.
import {radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,SEATS,P,carS,crestS,seatZ,SEAT,beforeRow,frame} from './track.js'
import {beside,onLift,nearLift,liftPlace,landing,treadY,rampY} from './footway.js'
import {station,exitRoute,toCubby,stepWalk,levelAt} from './platform.js'
import {route} from './walk.js'
import {stairs,onStairs} from './stairs.js'
import {points} from './lockout.js'

// The ride has one battery pack, on its charger low on the booth's rear wall,
// under the LOCKOUT switch and its holder. turn: which way it looks; spot:
// where somebody stands to take it down.
export const charger={at:{x:station.booth.x0+.115,y:P+.42,z:5},turn:Math.PI/2,spot:{x:station.booth.x0+.6,z:5},face:-Math.PI/2}
export const releaseHold=1.6       // seconds RELEASE is held on the pack
export const lanes={riders:2.22,crew:1.7}   // across the walkway: the file along the handrail, the crew inside
const clamp01=x=>Math.max(0,Math.min(1,x)),name=r=>'row '+(r+1)
// Closing an emptied row, in seconds: up to seat 4, each seat (the step to it
// included) and the way back out.
const shut={go:.7,step:.42,seat:1.35,back:1.9},shutTime=shut.go+shut.seat*SEATS+shut.back
const rideName={lift:'on the lift',brakes:'on the brake run'}
// ---- The ways off the platform on the exit side. The way to the lift: out
// between two cubbies, down the exit stairs and along the path at the foot of
// the slope to the landing; the booth's door is just off it.
const g=station.gap(1),e0=station.stairs.exit,low=liftPlace(165.4,1.9)
export const wayDown=[[g,3.3],[g,5.8],[4.75,6.15],[4.95,7.4],e0.top,e0.foot,[-1.9,9.5],[14,11.2],[30,13.2],[38.6,14.9],[44.4,14.9],[45,15.6],[low.x,low.z]]
const door=[[6.45,6.87],[7.44,6.87],[7.44,5.25]],rear=[[-7.3,2.25],[-8.2,1.85],[-9.5,1.72]]
const arc=[0];for(let k=1;k<wayDown.length;k++)arc.push(arc[k-1]+Math.hypot(wayDown[k][0]-wayDown[k-1][0],wayDown[k][1]-wayDown[k-1][1]))
const foot=arc.at(-1)
// How far along that way somebody is; on the lift it goes on up the stairs.
function along(q){
 const l=nearLift(q.x,q.z);if(l&&l.s>165.4)return foot+l.s-165.4
 let best=0,d=1e9
 for(let k=1;k<wayDown.length;k++){
  const [ax,az]=wayDown[k-1],[bx,bz]=wayDown[k],n=arc[k]-arc[k-1],u=Math.max(0,Math.min(1,((q.x-ax)*(bx-ax)+(q.z-az)*(bz-az))/n/n)),m=Math.hypot(q.x-ax-(bx-ax)*u,q.z-az-(bz-az)*u)
  if(m<d){d=m;best=arc[k-1]+u*n}
 }
 return best
}
const between=(a,b)=>{const q=wayDown.filter((p,k)=>arc[k]>Math.min(a,b)+.05&&arc[k]<Math.max(a,b)-.05);return a<b?q:q.reverse()}
// Whereabouts: 0 the platform, 1 on the way to the lift or on its stairs, -1
// the brake run, 2 the booth.
const booth=station.booth
const zone=q=>q.x>booth.x0&&q.x<booth.x1&&q.z>booth.z0&&q.z<booth.z1?2:q.x<station.rear-.02&&Math.abs(q.z)<3?-1:q.z>7.1||q.x>11||nearLift(q.x,q.z)?1:0
// The floor under somebody's feet, wherever the crew goes on foot.
export function footAt(x,z){const l=nearLift(x,z);return l?treadY(l.s):x<station.rear&&x>-60&&Math.abs(z)<3?rampY(x):x>38?onStairs(stairs.lift,x,z)??levelAt(x,z):levelAt(x,z)}

export const evacMethods={
 // ---- Which trains could be evacuated where they stand.
 // In the roll and the turn below there is no way to a train, and none at the
 // top once its front hangs over; nothing can stop one there either.
 evacSite(t){
  if(Math.abs(t.v)>.01||!this.tableHome)return null
  const was=t.phase==='stopped'?t.resume:t.phase
  if(['br1Hold','br2Hold','tableHold'].includes(was)||t.phase==='stopped'&&was==='br2')return 'brakes'
  if(t.phase!=='stopped'||was!=='lift')return null
  const s=carS(t.s);return s[CARS-1]-1>landing.s0&&s[0]<crestS-2?'lift':null
 },
 get stranded(){
  if(this.run)return []
  const q=this.trains.filter(t=>t.seats.some(x=>x.p)&&this.evacSite(t))
  return q.sort((a,b)=>(this.evacSite(b)==='lift')-(this.evacSite(a)==='lift'))
 },
 // ---- Asking Park Ops for it.
 askEvac(){
  if(this.evac)return false
  const t=this.stranded[0],f=this.activeFaults.find(f=>f.major)
  radio(this,'Booth','Hydra to Park Ops: '+(t?t.seats.filter(x=>x.p).length+' riders on a train stopped '+rideName[this.evacSite(t)]+'. We need to evacuate.':'we would like to evacuate a train.'))
  if(!t){radio(this,'Park Ops','Hydra, nobody can be walked off from there. Work with maintenance to move the train first.');return false}
  if(!f?.verdict){radio(this,'Park Ops',f||this.activeFaults.some(q=>q.needsTech)?'Hydra, wait for maintenance to look at it first. Keep talking to your riders.':'Hydra, if the ride can run, bring them home instead. An evacuation is the last choice.');return false}
  this.evac=this.newEvac(t);return true
 },
 newEvac(t,last){
  const site=this.evacSite(t),loaded=r=>t.seats.some((x,k)=>x.p&&Math.floor(k/SEATS)===r)
  // The exit attendant has the strap and the board. The load attendant takes
  // the pack when they can cross: over the floor in front of a parked train.
  const b=this.crews.findIndex(c=>c.side&&!c.player),st=this.stationTrain,load=this.crews.findIndex(c=>c.panel==='backLoad'&&!c.player),a=load>=0&&st&&!st.v&&this.floor>.995?load:b
  const all=[...Array(CARS).keys()]
  return {train:t.id,site,from:last?.from??this.time,answerAt:this.time+(last?0:5),ok:!!last,n:t.seats.filter(x=>x.p).length,out:0,
   order:all.filter(loaded),     // front row first, on the lift too (the player)
   rows:all.map(r=>loaded(r)?'on':'empty'),a,b,
   locked:!!last?.locked,booth:null,clear:false,strap:false,board:null,pack:null,plug:null,open:null,hold:0,sent:this.role==='staff'||!!last?.sent,
   file:[],counted:false,shut:all.map(r=>!loaded(r)),before:last??null}
 },
 get evacTrain(){return this.evac?this.trains[this.evac.train]:null},
 get keyOut(){return !this.desk.keys.panelPower&&this.desk.estop},
 // On Hydra nobody has to go out through the front gate.
 get gateNeeded(){return false},
 // Locked out in both places: the booth by the operator, the electrical room
 // by maintenance.
 get evacLocked(){return this.lockedOut('op','booth')&&this.lockedOut('maintenance','room')},
 get stationEmpty(){const st=this.stationTrain;return !st||!st.seats.some(x=>x.p)},
 // What is still in the way of releasing a row, in words, or null.
 evacBlock(r=this.evac?.order.find(q=>this.evac.rows[q]==='on')){
  const e=this.evac
  if(!e)return 'Nothing to release here.'
  if(!e.ok)return 'Wait for Park Ops to approve the evacuation.'
  if(!this.keyOut)return 'The booth still has power on the ride. EMERGENCY STOP in, CONTROL POWER off, key out.'
  if(!this.lockedOut('op','booth'))return 'The booth is not locked out yet: LOCKOUT switch OFF, hasp on, padlock closed, key out.'
  if(!this.evacLocked)return 'Maintenance has not locked out in the electrical room yet.'
  if(!e.strap)return 'The train is not strapped to the track yet.'
  if(e.board!==r)return 'There is no floor under '+name(r)+': wait for the evacuation board.'
  if(e.open!=null&&e.open!==r)return 'One row at a time: '+name(e.open)+' is still getting out.'
  return null
 },
 // ---- Places along the train. d: meters ahead of the car's middle.
 besideCar(t,r,d,side=1,lat=lanes.crew){return beside(t,r,d,side*lat)},
 // A row's riders step onto the board in front of it, level with the rails.
 rowPlace(t,r,lat){const q=beside(t,r,beforeRow(r),lat);return {...q,y:frame(q.s)?.p[1]+.02}},
 // Out of the riders' way: above the row on the lift, behind it on the brakes.
 packSpot(t,r,side){return this.besideCar(t,r,this.evac?.site==='lift'?.95:-.6,side)},
 escortSpot(t,r){return this.besideCar(t,r,this.evac?.site==='lift'?-.75:1.6)},
 // ---- The crew's ways on and off the platform.
 evacGo(c,to,face){
  const a=zone(c),b=to.zone??zone(to),out=[],p0={x:wayDown[0][0],z:wayDown[0][1]},end=[to.x,to.z]
  const over=(from,to)=>out.push(...route(this,from,to).map(p=>[p.x,p.z]))
  if(a===b&&a!==1){if(a)out.push(end);else over(c,to)}
  else{
   // Where along the way they join it, and where they leave it.
   let u=a===1?along(c):a===2?arc[1]:0
   if(a===2)out.push(...[...door].reverse())
   if(a===-1){out.push(...[...rear].reverse().filter(q=>q[0]>c.x));if(b!==0)over({x:rear[0][0],z:rear[0][1]},p0)}
   if(a===0){if(b===-1)over(c,{x:rear[0][0],z:rear[0][1]});else over(c,p0)}
   if(b===1){const v=along(to);if(a===0)out.pop();out.push(...(a===0||a===-1?[wayDown[0]]:[]),...(a===2?[wayDown[1]]:[]),...between(u,v),end)}
   else if(b===2){if(a===1)out.push(...between(u,arc[1]));out.push(wayDown[1],...door,end)}
   else if(b===-1){if(a){if(a===1)out.push(...between(u,0));else if(a===2)out.push(wayDown[1]);over(p0,{x:rear[0][0],z:rear[0][1]})}out.push(...rear.slice(1),end)}
   else if(a===1){out.push(...between(u,0));over(p0,to)}
   else if(a===2){out.push(wayDown[1]);out.push(wayDown[0]);over(p0,to)}
   else over({x:rear[0][0],z:rear[0][1]},to)
  }
  c.path=out.map(([x,z])=>({x,z}));c.face=face??null
 },
 get evacOff(){return this.crews.some(c=>[1,-1].includes(zone(c)))||this.role==='operator'&&[1,-1].includes(zone(this.op))},
 // ---- Their own padlock on the booth's hasp before they go out on the track,
 // and off it once they are done out there; null when neither.
 crewLock(i){
  const e=this.evac,q=this.lockout.booth,h=q.hands[i],own=q.locks.some(l=>l.who===i),at=points.booth
  const done=e.counted&&!e.shut.includes(false)&&e.board==null&&!e.strap,out=i===e.b&&!done||i===e.a&&(e.pack?.by===i||e.sent&&e.order.some(r=>e.rows[r]!=='off'))
  if(own?out:!out&&!h)return null
  const go=(id,k,len)=>({id,spot:at[k].spot,face:at[k].face,len})
  if(!out)return own?go('lockOff','switch',1.4):go('lockHang','holder',1.2)
  // The operator's lock first; the one with the strap before the other.
  if(!e.ok||!this.lockedOut('op','booth')||i!==e.b&&!done&&!q.locks.some(l=>l.who===e.b))return {id:'hold'}
  return h?go('lockOn','switch',2):go('lockTake','holder',1.2)
 },
 // ---- What each of the two attendants does next, or the one who does both.
 // Row by row: the board down, the pack in, RELEASE, the riders out, the
 // lead out, the empty harnesses down and belted, the board on to the next.
 evacJob(i){
  const e=this.evac,t=this.evacTrain,up=e.site==='lift'?1:-1
  if(i!==e.a&&i!==e.b)return null
  const k=this.crewLock(i);if(k)return k.id==='hold'?null:k
  if(!this.lockedOut(i,'booth'))return null
  const face=e.site==='lift'?this.towardTrain:Math.PI,down=e.site==='lift'?this.downLift:Math.PI/2
  const next=e.order.find(r=>!e.shut[r]),solo=e.a===e.b,passing=r=>e.file.some(w=>!w.done&&(w.row===r&&!w.walkway||Math.hypot(w.x-this.besideCar(t,r,.05).x,w.z-this.besideCar(t,r,.05).z)<1.1))
  if(i===e.b&&e.ok&&this.evacLocked&&!(solo&&e.plug!=null)){
   if(!e.strap&&!e.counted)return {id:'strap',spot:this.besideCar(t,CARS-1,-1.3),face,len:5}
   if(next!=null&&e.board===next&&e.rows[next]==='off'&&!passing(next))return {id:'shut',r:next,spot:this.besideCar(t,next,beforeRow(next)),face,len:shutTime}
   if(next!=null&&e.board!==next&&e.open==null&&(e.plug==null||e.plug===next))return {id:'board',r:next,spot:this.besideCar(t,next,beforeRow(next)),face,len:e.board==null?4:3}
   if(next==null&&e.board!=null)return {id:'boardOff',spot:this.besideCar(t,e.board,beforeRow(e.board)),face,len:2.5}
   if(next==null&&e.counted&&e.strap)return {id:'strapOff',spot:this.besideCar(t,CARS-1,-1.3),face,len:3}
  }
  if(i===e.a&&e.sent&&e.ok&&this.keyOut||e.pack?.by===i){
   const r=e.plug??e.order.find(r=>e.rows[r]==='on')
   if(!e.pack){if(r!=null&&!this.rescue&&!(solo&&(e.board!==r||!e.strap)))return {id:'take',spot:charger.spot,face:charger.face,len:1.6}}
   else if(e.pack.by===i){
    // Behind the last of the riders, not through them.
    if(r==null&&e.out<e.n)return {id:'wait',spot:this.packSpot(t,e.order.at(-1),1),face}
    if(r==null)return {id:'hang',spot:charger.spot,face:charger.face,len:1.4}
    if(!this.evacLocked)return {id:'wait',spot:{x:wayDown[0][0],z:wayDown[0][1],zone:0}}
    if(e.plug==null)return {id:'plug',r,spot:this.besideCar(t,r,.05),face,len:1.8}
    if(e.rows[r]==='on')return this.evacBlock(r)?{id:'wait',r,spot:this.packSpot(t,r,1),face}:{id:'release',r,spot:this.packSpot(t,r,1),face,len:releaseHold}
    // The last of the row passes the socket first.
    if(e.rows[r]==='off'&&!passing(r))return {id:'unplug',r,spot:this.besideCar(t,r,.05),face,len:1.1}
    return {id:'wait',r,spot:this.packSpot(t,r,1),face}
   }
  }
  if(i===e.b&&e.strap){
   const r=e.open??e.plug??next??e.order.at(-1),me=this.crews[i]
   // Stays put until whoever has just come out is past.
   if(!e.counted&&e.file.some(w=>!w.done&&Math.hypot(w.x-me.x,w.z-me.z)<1.2&&(w.x-me.x)*(up>0?-1:-1)>-.45))return {id:'wait',spot:{x:me.x,y:me.y,z:me.z},face}
   return {id:'escort',spot:this.escortSpot(t,r),face:e.open!=null?face:down}
  }
  return null
 },
 // On the lift the riders' right looks back to the station: which way its
 // crew stands to face the train, and which way is down.
 get towardTrain(){return 0},
 get downLift(){return Math.PI/2},
 // True while an attendant has something to do with the evacuation.
 evacCrew(c){
  const e=this.evac,i=this.crews.indexOf(c),q=e?this.evacJob(i):null
  if(!q){
   if(!zone(c))return false
   if(!c.path.length&&!c.action){const at=station.panels[c.panel],h=at.post??at.spot;this.evacGo(c,{...h,zone:0},at.watch)}
   return true
  }
  if(c.action)return true
  c.signal=null;if(c.holding)this.releaseEnable(c)
  // One of them in the booth at a time, and not past the operator.
  if(zone(q.spot)===2&&q.spot.zone==null){
   if(e.booth!=null&&e.booth!==i||this.role!=='operator'&&(!this.op.out||this.op.path?.length))return true
   e.booth=i
  }
  if(Math.hypot(c.x-q.spot.x,c.z-q.spot.z)>.14){const g=c.goal;if(!c.path.length||!g||Math.hypot(g.x-q.spot.x,g.z-q.spot.z)>.05){c.goal=q.spot;this.evacGo(c,q.spot,q.face??Math.PI)}return true}
  c.path.length=0;if(q.face!=null)c.heading=q.face
  if(q.len&&!(q.id==='shut'&&e.file.some(w=>!w.done&&!w.walkway)))c.action={kind:'evac',job:q.id,r:q.r,t:0,len:q.len}
  return true
 },
 // ---- A finished piece of work, by an attendant or by the player.
 evacDid(by,job,r){
  const e=this.evac,t=this.evacTrain;if(!e)return
  const who={who:'Exit'},lock=(...steps)=>{for(const k of steps)this.lockDo('booth',k,by)}
  if(job==='lockTake')lock('take')
  if(job==='lockOn')lock('lock','key')
  if(job==='lockOff')lock('keyIn')
  if(job==='lockHang')lock('hang')
  if(job==='strap'){e.strap=true;this.event('strap');feed(this,'The rear car is strapped to the track.',who)}
  if(job==='board'){const first=e.board==null;e.board=r;this.event('strap');if(first)feed(this,'The evacuation board is down in front of row '+(r+1)+'.',who)}
  if(job==='take'){e.pack={by,side:1};this.event('packTake')}
  if(job==='hang'){e.pack=null;this.event('packTake')}
  if(job==='plug'){e.plug=r;e.pack.side=(by==='op'?this.op:this.crews[by]).z<0?0:1;this.event('plug')}
  if(job==='unplug'){e.plug=null;this.event('plug')}
  if(job==='release'){
   e.rows[r]='open';e.open=r;e.hold=0
   for(let i=0;i<SEATS;i++){const x=t.seats[r*SEATS+i];x.lock=false;x.checked=false;if(x.p){x.p.state='riding';x.p.unbeltAt=x.p.standAt=null}}
   this.event('packRelease');feed(this,'Row '+(r+1)+' released on the battery pack: belts open, harnesses up, out to the '+(e.site==='lift'?'stairs':'walkway')+' one at a time.',who)
  }
  if(job==='shut'){e.shut[r]=true;for(let i=0;i<SEATS;i++){const x=t.seats[r*SEATS+i];x.lock=x.buckled=true;x.tug=0}}
  if(job==='boardOff'){e.board=null;this.event('strap')}
  if(job==='strapOff'){e.strap=false;this.event('strap');feed(this,'Harnesses down, board and strap off. The train is clear.',who)}
 },
 // Along the board in front of the emptied row and back out. On the way in
 // they stop at every seat, seat 4 to seat 1: the harness pushed down, then its
 // belt fastened, for an empty seat that is closed gets its belt too (the
 // player). a.seat and a.u: the seat they are at and how far they are with it.
 shutRow(c){
  const a=c.action,t=this.evacTrain,stand=i=>seatZ(i)+.02,from=lanes.crew
  const n=Math.floor((a.t-shut.go)/shut.seat),i=SEATS-1-n,p=(a.t-shut.go)/shut.seat-n,far=stand(0),ease=u=>u*u*(3-2*u)
  let lat;a.seat=null;a.in=i>=0
  if(a.t<shut.go)lat=from+(stand(SEATS-1)-from)*a.t/shut.go
  else if(i>=0){
   const u=p*shut.seat,m=n?clamp01(u/shut.step):1;lat=stand(i)+(1-ease(m))*SEAT
   if(m>=1){a.seat=i;a.u=clamp01((u-(n?shut.step:0))/(shut.seat-(n?shut.step:0)))}
   const x=t.seats[a.r*SEATS+i]
   if(m>=1&&!x.lock){x.lock=true;x.push=1.2;this.event('tug')}
   if(a.u>=.62&&m>=1&&!x.buckled&&x.h>.7){x.buckled=true;this.event('belt')}
   x.tug=m>=1&&x.buckled?Math.max(0,Math.sin((a.u-.7)/.28*Math.PI)):0
  }else lat=far+(from-far)*clamp01((a.t-shut.go-shut.seat*SEATS)/shut.back)
  const q=this.rowPlace(t,a.r,lat),w=footAt(q.x,q.z);c.x=q.x;c.z=q.z;c.y=lat<1.35?q.y:q.y+(w-q.y)*clamp01((lat-1.35)/.2)
  // Facing the seats, or the way they walk.
  const lift=this.evac.site==='lift';c.heading=a.seat!=null?(lift?Math.PI/2:-Math.PI/2):a.in?(lift?0:Math.PI):(lift?Math.PI:0)
 },
 // ---- The player: what is in reach of them now. by: 'op' or a crew number.
 evacNear(by){
  const e=this.evac;if(!e)return null
  const me=by==='op'?this.op:this.crews[by],side=me.z<0?0:1,k=side?1:-1,near=(q,d=1.15)=>Math.hypot(me.x-q.x,me.z-q.z)<d&&Math.abs((me.y??P)-(q.y??P))<1.6
  const c=charger,r=e.plug??e.order.find(r=>e.rows[r]!=='off')
  if(!e.pack)return r!=null&&!this.rescue&&near(c.spot,.95)?{id:'take',label:'Take the battery pack off its charger'}:null
  if(e.pack.by!==by)return null
  if(e.plug==null){
   if(near(c.spot,.95)&&r==null)return {id:'hang',label:'Hang the battery pack back on its charger'}
   // The nearest of them: the cars are close together.
   const t=this.evacTrain,off=r=>{const q=this.packSpot(t,r,k);return Math.hypot(me.x-q.x,me.z-q.z,(me.y??P)-(q.y??P))},q=e.order.filter(r=>e.rows[r]==='on'&&near(this.packSpot(t,r,k),1.25)).sort((a,b)=>off(a)-off(b))[0]
   return q==null?null:{id:'plug',r:q,label:'Plug the battery pack into the row '+(q+1)+' car'}
  }
  if(!near(this.packSpot(this.evacTrain,r,k),1.7))return null
  if(e.rows[r]==='on')return {id:'release',r,hold:true,label:'Hold RELEASE: open the harnesses of row '+(r+1)}
  if(e.rows[r]==='off')return {id:'unplug',r,label:'Unplug from the row '+(r+1)+' car'}
  return null
 },
 // Returns why not, or null.
 evacUse(by,on=true){
  const e=this.evac,q=this.evacNear(by)
  if(!on){if(e){e.holding=false;e.hold=0}return null}
  if(!q)return 'Nothing to do here.'
  if(q.id==='take'&&!e.ok)return 'Wait for Park Ops to approve the evacuation.'
  if(q.id!=='hang'&&this.keyOut&&!this.lockedOut(by))return by==='op'?'Lock out first: LOCKOUT switch OFF, hasp on, your padlock closed and its key out.':'Hang your own padlock on the hasp at the LOCKOUT switch first, and keep its key.'
  if(q.id==='plug'||q.id==='release'){const why=this.evacBlock(q.r);if(why)return why}
  if(q.id==='release'){e.holding=true;return null}
  e.sent=false;this.evacDid(by,q.id,q.r);return null
 },
 // The player leaves the battery pack to an attendant.
 sendCrew(){const e=this.evac;if(!e||e.pack||e.sent||e.a==null)return false;e.sent=true;feed(this,'The exit attendant goes for the battery pack.',{who:'Exit'});return true},
 // ---- Every tick.
 evacTick(dt){
  this.opWalk(dt)
  for(const c of this.crews)if(!c.player&&(c.y!=null||zone(c)))c.y=footAt(c.x,c.z)
  for(const c of this.crews)if(c.action?.job==='shut')this.shutRow(c)
  this.uneaseStep()
  const e=this.evac;if(!e)return
  const t=this.evacTrain,st=this.stationTrain,op=this.role==='operator'
  if(!e.ok&&this.time>=e.answerAt){e.ok=true;radio(this,'Park Ops','Hydra, evacuation approved. Supervisors and First Aid are on their way to the exit. Tell me when you have your head count.')}
  // The train in the station: nobody new, and whoever sits in it steps off.
  if(st&&!this.locked&&this.floor>.995)for(const x of st.seats)if(x.p?.state==='seated')x.p.state='riding'
  // Maintenance locks out by themselves (lockout.js).
  if(!e.locked&&this.lockedOut('maintenance','room')&&!this.roomTech){e.locked=true;radio(this,'Maintenance','The ride is locked out in the electrical room and my key is in my pocket. The train is yours to unload.')}
  if(e.booth!=null){const c=this.crews[e.booth];if(zone(c)!==2&&!(c.path.length&&c.goal&&zone(c.goal)===2))e.booth=null}
  // From the load side nobody gets across an empty station to the booth: then
  // the exit attendant goes for the pack without being asked.
  const me=this.role==='attendant'&&this.crews[this.playerCrew]
  if(me&&!e.sent&&!e.pack&&e.ok&&this.keyOut&&!this.stationTrain&&me.z<0&&!zone(me)&&this.sendCrew())this.tell('No train to walk across by: the exit attendant goes for the battery pack.')
  if(e.holding){const q=this.evacNear(e.pack?.by);if(q?.id==='release'){e.hold+=dt;if(e.hold>=releaseHold){e.holding=false;this.evacDid(e.pack.by,'release',q.r)}}else e.holding=false}
  this.evacRiders(t,e,dt)
  // Everything back off the train: the next one, or the repair and home.
  if(!e.counted||e.shut.includes(false)||e.board!=null||e.strap||e.pack)return
  const next=this.stranded[0]
  if(next){this.evac=this.newEvac(next,e);feed(this,'Next: the '+next.seats.filter(x=>x.p).length+' riders on train '+(next.id+1)+', '+rideName[this.evac.site]+'.',{who:'Exit'});return}
  e.clear=true
  const f=this.activeFaults.find(f=>f.major)
  if(f&&f.fixAt==null){f.fixAt=this.time+28+24*this.random();return}
  if(f?.needsTech)return
  if(this.lockBusy('room','maintenance'))return
  if(e.locked){e.locked=false;radio(this,'Maintenance','My lock is off and the LOCKOUT switch in the electrical room is ON. Hydra is yours again: run it empty twice before anybody rides.')}
  const q=this.lockout.booth
  if(this.evacOff||q.locks.some(l=>l.who!=='op')||Object.keys(q.hands).some(k=>k!=='op'))return
  this.evac=null;this.testCycles=Math.max(this.testCycles,2)
  if(op)this.tell('Everybody is off the track. Back to the booth: your lock and the hasp off, LOCKOUT switch ON, CONTROL POWER on, E-stop out, EMERGENCY RESET, ACKNOWLEDGE, OPERATION MODE in AUTO, RIDE START, then two empty trains.')
 },
 // Out of the row onto the walkway, then in single file: down the lift's
 // stairs and along the path to the exit, or along the brake run to the
 // platform.
 evacRiders(t,e,dt){
  const r=e.open,lift=e.site==='lift',lat=w=>lift?onLift(w.x,w.z).lat:w.z
  if(r!=null){
   let ahead=false                                    // somebody nearer the way out still in the row
   for(let i=SEATS-1;i>=0;i--){
    const x=t.seats[r*SEATS+i],p=x.p;if(!p)continue
    p.unbeltAt??=this.time+.4+this.random()*1.6
    if(x.buckled){if(this.time>=p.unbeltAt)x.buckled=false;ahead=true;continue}
    const last=e.file.at(-1)
    if(x.h>.2||ahead||last&&last.row===r&&!last.walkway&&lat(last)<Math.min(1.9,seatZ(i)+.9)){ahead=true;continue}
    p.standAt??=this.time+.3+this.random()*.6;ahead=true
    if(this.time<p.standAt)continue
    x.p=null;x.checked=false;if(x.soiled){x.soiled=false;x.dirty=true}
    const q=this.rowPlace(t,r,seatZ(i)),w=beside(t,r,beforeRow(r),lanes.riders),land=liftPlace(165.2,lanes.riders)
    const way=lift?[[land.x,land.z],...[...wayDown].reverse().filter((q,k)=>k>0&&k<7)]:[[-9.5,lanes.riders],[-8.2,1.9],[-7.3,2.3],[station.gap(CARS-1),3.2]]
    Object.assign(p,{state:'evac',row:r,x:q.x,y:q.y,z:q.z,heading:0,path:[[w.x,w.z],...way].map(([x,z])=>({x,z})),done:false,going:true,walkway:false,unbeltAt:null,standAt:null,nerves:lift&&this.random()<.05?5+5*this.random():0})
    e.file.push(p);this.walkers.push(p)
   }
   if(!ahead&&!e.file.some(w=>w.row===r&&!w.done&&!w.walkway)){e.rows[r]='off';e.open=null;feed(this,'Row '+(r+1)+' is empty.',{who:'Exit'})}
  }
  let prev=null
  for(const w of e.file){
   if(w.done)continue
   w.left=0;let a=w;for(const q of w.path){w.left+=Math.hypot(q.x-a.x,q.z-a.z);a=q}
   const l=w.walkway?null:lat(w),free=prev?w.left-prev.left-.95:Infinity,stairs=lift&&nearLift(w.x,w.z)?.s>landing.s1+1
   let pace=(!w.walkway?.42:stairs?.55:1)*(w.assistance?.68:1)*(w.pace?Math.max(.85,Math.min(1.1,w.pace/1.3)):1)
   if(w.nerves>0&&w.walkway&&stairs){
    if(!w.froze){w.froze=true;feed(this,'A guest from row '+(w.row+1)+' has stopped on the stairs, holding on to the rail. The attendant talks them down.',{who:'Exit'})}
    w.nerves-=dt;pace=0
   }
   const d=Math.min(pace*dt,Math.max(0,free));w.going=d>.2*pace*dt&&pace>0
   stepWalk(w,1,d);const on=w.walkway?9:lat(w);w.walkway||=on>=1.9
   const floor=footAt(w.x,w.z);if(w.walkway)w.y=floor;else{const b=this.rowPlace(t,w.row,on).y;w.y=b+(floor-b)*clamp01((on-1.35)/.25)}
   if(!w.path.length){
    w.done=true;e.out++;this.evacuated++;w.state='leave';w.y=null
    const bin=this.binItems.find(b=>b.owner===w.id);w.toBin=!!bin
    // Whoever left something in a cubby goes back up for it.
    const r=w.lane??w.row,g=station.gap(r)
    w.path=(bin?[...lift?[e0.foot,e0.top,[4.95,7.4],[4.75,6.15],[g,5.85],[g,3.5]]:[],...toCubby(r)]:lift?station.stairs.exit.out:exitRoute(w.x)).map(([x,z])=>({x,z}))
    continue
   }
   prev=w
  }
 },
 // The head count goes to Park Ops once the last of them is past the gate.
 reportCount(){
  const e=this.evac;if(!e||e.counted)return false
  radio(this,'Booth','Hydra to Park Ops: head count '+e.out+' of '+e.n+'.')
  if(e.out<e.n||e.order.some(r=>e.rows[r]!=='off')){noteConduct(this,'earlyCount',e.out+' of '+e.n,'operator');radio(this,'Park Ops','Hydra, that leaves '+(e.n-e.out)+'. Call me again when everybody is out.');return false}
  e.counted=true;this.evacLog.push({site:e.site,n:e.n,seconds:this.time-e.from,at:this.time})
  radio(this,'Park Ops','Hydra, '+e.n+' of '+e.n+', thank you. They get a front of line pass at the exit. Clear the train and let maintenance in.');return true
 },
 // ---- Riders on a stopped train get uneasy, less so when somebody talks to them.
 uneaseStep(){
  for(const t of this.trains){
   if(t.phase==='br1'&&t.v>1)for(const x of t.seats)if(x.p)x.p.rode=true
   const stuck=!this.run&&!this.stopping&&!t.v&&!['station','storage'].includes(t.phase)&&t.seats.some(x=>x.p)
   if(!stuck){t.stuckAt=null;continue}
   t.stuckAt??=this.time
   // With the crew beside the train somebody is talking to them.
   if(this.evac?.train===t.id&&this.evac.strap)t.talkedAt=this.time
   const since=this.time-Math.max(t.stuckAt,this.paAt,t.talkedAt??0)
   t.unease=clamp01((since-45)/90)
   if(since>120&&!(t.askedFor>t.stuckAt)){
    t.askedFor=this.time;noteConduct(this,'noAnnouncement','','operator')
    feed(this,'Riders on the stopped train are shouting down: nobody has told them what is going on.',{who:'Exit'})
   }
  }
 },
 // ---- The simulated operator on foot: out to count heads and back.
 opWalk(dt){const o=this.op;if(this.role==='operator'||!o.path?.length)return;stepWalk(o,dt,1.3);o.y=footAt(o.x,o.z);o.stride=o.path.length?1:0;if(!o.path.length)o.heading=o.face??o.heading},
 opGo(out){
  const c=station.console,lift=this.evac?.site==='lift'||!out&&this.op.z>7.1
  const way=[[7.44,4.7],...[...door].reverse(),...lift?[wayDown[1],...wayDown.slice(2,6),[-2.3,8.4]]:[[5.2,6.1],[-4.6,6.1]]].map(([x,z])=>({x,z}))
  this.op.path=out?way:[...way].reverse().slice(1).concat([{x:c.x,z:c.z}]);this.op.face=out?(lift?Math.PI/2:-2.2):Math.PI;this.op.out=out
 },
 // The operator's part when the player has another post. True while there is
 // nothing else for them to do.
 evacOperator(){
  const e=this.evac,d=this.desk,ai=this.ai,f=this.activeFaults.find(f=>f.major)
  if(!e){
   if(this.op.out){this.opGo(false);return true}
   if(this.op.path?.length)return true
   if(f?.needsTech&&this.stranded.length){
    if(this.time-this.paAt>70){this.announce('stay');ai.wait=3;return true}
    if(f.verdict){this.phone('evac');ai.wait=3}
    return true
   }
   return false
  }
  if(!this.op.out){
   if(this.time-this.paAt>75&&e.order.some(r=>e.rows[r]==='on')||!e.told){this.announce('evac');ai.wait=3;return true}
   const st=this.stationTrain
   if(!this.stationEmpty&&d.power){
    if(this.floor<.995){if(d.mode==='auto')this.turnKey('mode','manual');else if(this.floorCmd!==1)this.press('platformExtend')}
    else if(this.locked||st.seats.some(x=>x.lock&&!x.stuck))this.press('unlockAll')
    else this.openStuck()
    ai.wait=Math.max(ai.wait,1.5);return true
   }
   if(!e.ok||this.rescue)return true
   if(!d.estop){this.press('estop');ai.wait=1.2;return true}
   if(d.panelKey){this.turn('panelPower',false);ai.wait=1.1;return true}
   if(d.keys.panelPower){this.takeKey('panelPower');ai.wait=1.1;return true}
   if(!this.lockedOut('op','booth')){ai.lockGoal=true;return true}
   this.opGo(true);return true
  }
  if(this.time-this.paAt>90&&e.order.some(r=>e.rows[r]==='on'))this.announce('evac')
  if(!e.counted&&e.out>=e.n&&e.order.every(r=>e.rows[r]==='off'))this.phone('count')
  return true
 },
 // ---- The checklist, as the crew would tick it off.
 get evacList(){
  const e=this.evac;if(!e)return []
  const f=this.activeFaults.find(f=>f.major)
  const list=[
   ['tell','Tell the riders what happens next',!!e.told],
   ['ok','Park Ops approves the evacuation',e.ok],
   ['station','Station train empty',this.stationEmpty||!this.desk.power],
   ['key','EMERGENCY STOP in, CONTROL POWER off, key out',this.keyOut],
   ['booth','LOCKOUT switch OFF, hasp on, your lock closed, key out',e.counted||this.lockedOut('op','booth')],
   ['lock','Maintenance locks out in the electrical room',e.counted||e.locked],
   ['strap','Attendants\' own locks on, rear car strapped, board at the first row',e.counted||e.strap&&(e.board!=null||e.order.every(r=>e.shut[r]))],
   ['pack','Battery pack off its charger',!!e.pack||e.order.every(r=>e.rows[r]==='off')],
   ...e.order.map(r=>['row'+r,'Row '+(r+1)+' released, out and closed again',e.shut[r]]),
   ['count','Head count '+e.out+' of '+e.n+' to Park Ops',e.counted],
   ['clear','Harnesses down, board and strap off, pack back',e.counted&&!e.shut.includes(false)&&!e.strap&&e.board==null&&!e.pack],
   ['fix','Repaired, everybody\'s lock off, LOCKOUT switches ON',e.counted&&!f?.needsTech&&!this.lockedOff]
  ]
  return list.map(([id,text,done])=>({id,text,done:!!done}))
 }
}
export {zone as evacZone}
