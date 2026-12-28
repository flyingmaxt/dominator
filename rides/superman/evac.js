// Getting riders off a train that cannot come home: from the lift, or from the
// safety brake behind the station. DOM-free; mixed into the ride like
// platform.js.
//
// The riders stay as they hang, face down (the player, and riders' reports of
// other flying coasters of this make). On the lift the silver platform from
// its foot climbs up under the row (lup.js), a level step is set up on it, the
// foot flaps are let go and the feet come down on the step; then two keys, one
// for the harness's pins and one for the vest (the operators' video of the
// sister ride), and everybody ducks out from under the seats, down to the
// stairs. In the safety brake a step on wheels goes under the car instead and
// they walk out from underneath it. The rows go one by one from the back of
// the train to the front, so that nobody has to watch others get off.
//
// The order around it follows what is published about roller coaster
// evacuations in general (ASTM F770 asks every ride for a written plan): tell
// the riders, get the evacuation approved, empty the station, E-STOP in and
// the PANEL key off and out, the operator locks out in the booth and
// maintenance in the electrical room, whoever goes out hangs a lock of their
// own (the player; lockout.js), then row by row, count, everything back in
// reverse and two empty test cycles. Where the keys hang and every time are
// game choices (REALISM.md). The control system knows nothing of all this: its
// panel is switched off.
import {radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,SEATS,P,carS,seatZ} from './track.js'
import {onWay,way,liftPlace,stairFoot,footAt} from './footway.js'
import {lup,cart,sites,stopFor,stepFor,reaches,boxes,duck,deckPlane,floorBy,placeAt} from './lup.js'
import {station,exitRoute,stepWalk} from './platform.js'
import {route} from './walk.js'
import {points} from './lockout.js'
export {footAt}

// The hooks with the two release keys, on the wall across from the way into the
// booth, under the window. turn: which way they look; spot: where somebody
// stands to take them down.
export const kit={at:{x:station.booth.x1-.084,y:P+.5,z:-4.08},turn:-Math.PI/2,spot:{x:station.booth.x1-.52,z:-4.05},face:Math.PI/2}
const clamp01=x=>Math.max(0,Math.min(1,x)),smooth=u=>{u=clamp01(u);return u*u*(3-2*u)},name=r=>'row '+(r+1)
// Seconds at each seat of a row, the step to the next one included: letting
// its flaps go from behind, pushing its harness shut from in front.
const each={flaps:1.15,shut:1.3},rowTime=job=>each[job]*SEATS+.3
export const holds={flaps:3.4,shut:3.8}         // the player, holding F
const rideName={lift:'on the lift',brakes:'in the safety brake'}
export function installEvac(s){s.evac??=null;s.lup={s:lup.home,v:0};s.cart={s:cart.home,v:0}}
// ---- The ways off the platform on the exit side.
const front=[[9.02,-2.3],[9.1,-1.86],[11.2,-1.86],[12.1,-1.2]],door=[[8.95,-4.12],[10.1,-4.1]],rear=[[-8.6,-2.1],[-8.9,-1.88],[-10.3,-1.88],[-12,.6],[-13.6,1.62]]
const footA=way.find(q=>q.s!=null).a
// The line up the walkway between two places on it, thinned out: it is
// straight on the stairs.
function along(a0,a1){
 const lo=Math.min(a0,a1),hi=Math.max(a0,a1),out=[];let last=-9
 for(const q of way){if(q.a<=lo+.4||q.a>=hi-.4)continue;if(q.a>footA+.5)break;if(q.a-last>1.6||Math.abs(q.a-footA)<1e-9){out.push([q.x,q.z]);last=q.a}}
 return a0<a1?out:out.reverse()
}
// Whereabouts: 0 the platform, 1 in front of it or on the lift's stairs, -1
// behind it, 2 the booth.
const booth=station.booth
const zone=q=>q.x>booth.x0&&q.x<booth.x1&&q.z>booth.z0&&q.z<booth.z1?2:q.x<station.rear-.02&&Math.abs(q.z)<3?-1:q.x>station.front-.05&&onWay(q.x,q.z)?1:0
export const evacMethods={
 // ---- Which trains could be evacuated where they stand: on the lift where the
 // platform gets under every row, or in the safety brake. Nothing on foot leads
 // to the service brake.
 evacSite(t){
  if(Math.abs(t.v)>.01||!this.tableHome)return null
  const was=t.phase==='stopped'?t.resume:t.phase
  if(['sfHold','tableHold'].includes(was)||t.phase==='stopped'&&was==='advance'&&t.s<20)return 'brakes'
  return t.phase==='stopped'&&was==='lift'&&reaches(t.s)?'lift':null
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
  radio(this,'Booth','Superman to Park Ops: '+(t?t.seats.filter(x=>x.p).length+' riders on a train stopped '+rideName[this.evacSite(t)]+'. We need to evacuate.':'we would like to evacuate a train.'))
  if(!t){radio(this,'Park Ops','Superman, nobody can be walked off from there. Work with maintenance to move the train first.');return false}
  if(!f?.verdict){radio(this,'Park Ops',f||this.activeFaults.some(q=>q.needsTech)?'Superman, wait for maintenance to look at it first. Keep talking to your riders.':'Superman, if the ride can run, bring them home instead. An evacuation is the last choice.');return false}
  this.evac=this.newEvac(t);return true
 },
 newEvac(t,last){
  const site=this.evacSite(t),loaded=r=>t.seats.some((x,k)=>x.p&&Math.floor(k/SEATS)===r)
  // The exit attendant drives the platform. The load attendant takes the keys
  // when they can cross: over the floor in front of a parked train.
  const b=this.crews.findIndex(c=>c.side&&!c.player),st=this.stationTrain,load=this.crews.findIndex(c=>c.panel&&!c.player),a=load>=0&&st&&!st.v&&this.floor>.995&&st.tilt<.01?load:b
  const all=[...Array(CARS).keys()]
  return {train:t.id,site,side:sites[site].side,from:last?.from??this.time,answerAt:this.time+(last?0:5),ok:!!last,n:t.seats.filter(x=>x.p).length,out:0,
   order:all.filter(loaded).reverse(),     // from the back of the train to the front
   rows:all.map(r=>loaded(r)?'on':'empty'),a,b,
   locked:!!last?.locked,booth:null,clear:false,board:null,up:0,pack:null,open:null,hold:0,late:0,sent:this.role==='staff'||this.role==='maintenance'||!!last?.sent,
   file:[],counted:false,closed:all.map(r=>!loaded(r)),shut:all.map(r=>!loaded(r)),before:last??null}
 },
 get evacTrain(){return this.evac?this.trains[this.evac.train]:null},
 get keyOut(){return !this.desk.keys.panelPower&&this.desk.estop},
 get gateNeeded(){return false},
 // Locked out in both places: the booth by the operator, the electrical room
 // by maintenance.
 get evacLocked(){return this.lockedOut('op','booth')&&this.techLocked},
 get stationEmpty(){const st=this.stationTrain;return !st||!st.seats.some(x=>x.p)},
 // The row being worked on.
 get evacRow(){const e=this.evac;return e?.order.find(r=>!e.shut[r])??null},
 // Riders in the station whose feet are held: the flaps may have been let go
 // for the load before them and pushed shut again since.
 get feetHeld(){const st=this.stationTrain;return !!st&&(!st.flapsOut||st.seats.some(x=>x.p&&x.flap>.4&&!x.flapOpen))},
 // What is still in the way of working on a row, in words, or null.
 evacBlock(r=this.evacRow){
  const e=this.evac
  if(!e||r==null)return 'Nothing to release here.'
  if(!e.ok)return 'Wait for Park Ops to approve the evacuation.'
  if(!this.keyOut)return 'The booth still has power on the ride. E-STOP in, PANEL key OFF and out.'
  if(!this.lockedOut('op','booth'))return 'The booth is not locked out yet: LOCKOUT switch OFF, hasp on, padlock closed, key out.'
  if(!this.evacLocked)return 'Maintenance has not locked out in the electrical room yet.'
  if(e.open!=null&&e.open!==r)return 'One row at a time: '+name(e.open)+' is still getting out.'
  if(e.board!==r)return 'There is nothing under '+name(r)+' yet for them to stand on.'
  return null
 },
 // ---- Places at the row: the platform or the step on wheels, and where
 // everybody stands by it (lup.js, sites).
 get carrier(){return this.evac?.site==='brakes'?this.cart:this.lup},
 get carrierHome(){return this.lup.s===lup.home&&this.cart.s===cart.home},
 evacSpot(id,lat){const q=sites[this.evac.site],[d,l]=q[id];return placeAt(this.evac.site,this.carrier.s,d,lat??l??q.side*Math.abs(seatZ(0)))},
 // The top of the step under a seat of row r.
 stepSpot(r,i){const e=this.evac,q=stepFor(e.site,carS(this.evacTrain.s)[r]);return placeAt(e.site,this.carrier.s,q.d-sites[e.site].off,seatZ(i),q.h)},
 // Somebody on the platform's deck: how far ahead and across, or null.
 onDeckOf(o){const q=deckPlane(this.lup.s).at(o.x,o.z);return Math.abs((o.y??P)-q.y)<.7&&Math.abs(q.d)<lup.half+.1&&q.lat>-1.95&&q.lat<lup.lat[1]?q:null},
 // ---- The crew's ways on and off the platform. Out there they go along the
 // stairs or the walkway's edge and step in under the train at their place.
 evacGo(c,to,face){
  const a=zone(c),b=to.zone??zone(to),out=[],end=[to.x,to.z],at=p=>({x:p[0],z:p[1]}),site=this.evac?.site,lane=sites[site??'lift'].lane
  const over=(from,to)=>out.push(...route(this,from,to).map(p=>[p.x,p.z]))
  const nearF=at(front[0]),nearR=at(rear[0]),nearD=at(door[0])
  // On the lift: the same place on the stairs beside the platform.
  const plane=deckPlane(this.lup.s),stair=q=>{const p=plane.place(q.d,sites.lift.lane);return [p.x,p.z]}
  const on=a===1?this.onDeckOf(c):null,to1=b===1&&to.y!=null?this.onDeckOf(to):null,aOf=([x,z])=>onWay(x,z)?.a??0
  const under=q=>Math.abs(q.z)<1.45
  if(a===b){
   if(a===0)over(c,to)
   else if(a===1){
    const r=this.evac?.board,mid=r==null?null:this.stepAhead(r)
    if(on&&to1&&(mid==null||(on.d-mid)*(to1.d-mid)>0))out.push(end)
    else{const p=on?stair(on):[c.x,c.z],q=to1?stair(to1):end;if(on)out.push(p);out.push(...along(aOf(p),aOf(q)));if(to1)out.push(q);out.push(end)}
   }else if(a===-1&&(under(c)||under(to))){if(under(c))out.push([c.x,lane]);if(under(to))out.push([to.x,lane]);out.push(end)}
   else out.push(end)
  }else{
   // Onto the platform first, then off it again.
   let from=c
   if(a===1){const p=on?stair(on):[c.x,c.z];if(on)out.push(p);out.push(...along(aOf(p),0),...[...front].reverse());from=nearF}
   if(a===-1){if(under(c))out.push([c.x,lane]);out.push(...[...rear].reverse().filter(q=>q[0]>c.x+.2));from=nearR}
   if(a===2){out.push(...[...door].reverse());from=nearD}
   if(b===0)over(from,to)
   if(b===1){const q=to1?stair(to1):end;over(from,nearF);out.push(...front.slice(1),...along(0,aOf(q)));if(to1)out.push(q);out.push(end)}
   if(b===-1){over(from,nearR);out.push(...rear.slice(1).filter(q=>q[0]>to.x+.2));if(under(to))out.push([to.x,lane]);out.push(end)}
   if(b===2){over(from,nearD);out.push(door[1],end)}
  }
  c.path=out.map(([x,z])=>({x,z}));c.face=face??null
 },
 // How far ahead of the platform's middle the step stands.
 stepAhead(r){const e=this.evac;return stepFor(e.site,carS(this.evacTrain.s)[r]).d-sites[e.site].off},
 get evacOff(){return this.crews.some(c=>[1,-1].includes(zone(c)))||this.role==='operator'&&[1,-1].includes(zone(this.op))},
 // ---- Their own padlock on the booth's hasp before they go out on the track,
 // and off it once they are done out there; null when neither.
 crewLock(i){
  const e=this.evac,q=this.lockout.booth,h=q.hands[i],own=q.locks.some(l=>l.who===i),at=points.booth
  const done=e.counted&&!e.shut.includes(false)&&e.board==null&&this.carrierHome,out=i===e.b&&!done||i===e.a&&(e.pack?.by===i||e.sent&&this.evacRow!=null)
  if(own?out:!out&&!h)return null
  const go=(id,k,len)=>({id,spot:at[k].spot,face:at[k].face,len})
  if(!out)return own?go('lockOff','switch',1.4):go('lockHang','holder',1.2)
  // The operator's lock first; the one who drives before the other.
  if(!e.ok||!this.lockedOut('op','booth')||i!==e.b&&!done&&!q.locks.some(l=>l.who===e.b))return {id:'hold'}
  return h?go('lockOn','switch',2):go('lockTake','holder',1.2)
 },
 // ---- What each of the two attendants does next, or the one who does both.
 // Row by row: the platform up under it, the step up; the flaps from behind,
 // both keys from beside it, the riders out, the harnesses shut from in front,
 // the step down, on to the next.
 evacJob(i){
  const e=this.evac,t=this.evacTrain
  if(i!==e.a&&i!==e.b)return null
  const k=this.crewLock(i);if(k)return k.id==='hold'?null:k
  if(!this.lockedOut(i,'booth'))return null
  const next=this.evacRow,car=this.carrier,home=e.site==='lift'?lup.home:cart.home,solo=e.a===e.b,mine=e.pack?.by===i
  const up=this.wayHome+Math.PI,down=this.wayHome,face=this.towardTrain,lift=e.site==='lift',inside=e.file.some(w=>!w.done&&!w.walkway)
  const job=(id,at,face,len,lat)=>({id,r:next,spot:this.evacSpot(at,lat),face,len})
  if(i===e.b&&e.ok&&this.evacLocked&&(!solo||e.pack||next==null)){
   if(e.board==null&&car.s!==(next!=null?stopFor(e.site,t,next):home))return job('drive','drive',lift?face+Math.PI:next!=null?up:down)
   if(next!=null&&e.board==null)return job('board',lift?'fold':'drive',lift?up:face,lift?3.4:1.2)
   if(next!=null&&e.board===next&&e.closed[next]&&!inside&&!e.shutting)return job('fold',lift?'fold':'drive',lift?up:face,lift?2.6:.8)
  }
  if(i===e.a&&e.sent&&e.ok&&this.keyOut||mine){
   if(!e.pack){if(next!=null&&!this.rescue)return {id:'take',spot:kit.spot,face:kit.face,len:1.6}}
   else if(mine){
    if(next==null)return e.out<e.n?job('wait','ride',up):{id:'hang',spot:kit.spot,face:kit.face,len:1.4}
    if(!this.evacLocked)return {id:'wait',spot:{x:front[0][0]-.6,z:front[0][1]-.4,zone:0}}
    const q=e.board===next?e.rows[next]:null
    if(q==='on')return job('flaps','behind',up,rowTime('flaps'))
    if(q==='flaps')return job('pins','keys',face,2.4)
    if(q==='pins')return job('vests','keys',face,2.4)
    if(q==='open')return job('wait','hold',lift?face:-Math.PI/2)
    if(q==='off'&&!e.closed[next]&&!inside)return job('shut','shut',down,rowTime('shut'))
    return q==='off'&&!e.closed[next]?job('wait','hold',lift?face:-Math.PI/2):job('wait','ride',up)
   }
  }
  // Whoever drives watches from the stairs, or from behind the row in the
  // brake, while the riders get off.
  if(i===e.b&&e.ok&&this.evacLocked)return e.board!=null?job('watch','watch',lift?down:up):job('wait','drive',lift?face+Math.PI:up)
  return null
 },
 // Which way the crew stands to face the train, and which way is out.
 get towardTrain(){const [a,b]=this.evac.site==='lift'?[liftPlace(120,-2.4),liftPlace(120,0)]:[{x:0,z:1},{x:0,z:0}];return Math.atan2(b.x-a.x,b.z-a.z)},
 // Down the lift, or in the brake to the rear.
 get wayHome(){if(this.evac.site!=='lift')return -Math.PI/2;const a=liftPlace(130),b=liftPlace(110);return Math.atan2(b.x-a.x,b.z-a.z)},
 // True while an attendant has something to do with the evacuation.
 evacCrew(c){
  const e=this.evac,i=this.crews.indexOf(c),q=e?this.evacJob(i):null
  // Nobody steps off the platform while it rolls.
  if(this.lup.v&&!c.path.length&&!c.action&&this.onDeckOf(c))return true
  if(!q){
   if(!zone(c))return false
   if(!c.path.length&&!c.action){const at=station.posts[c.post];this.evacGo(c,{...at.spot,zone:0},at.watch)}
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
  if(q.len)c.action={kind:'evac',job:q.id,r:q.r,t:0,len:q.len}
  return true
 },
 // ---- A finished piece of work, by an attendant or by the player.
 evacDid(by,job,r){
  const e=this.evac,t=this.evacTrain;if(!e)return
  const who={who:'Exit'},lock=(...steps)=>{for(const k of steps)this.lockDo('booth',k,by)},seats=f=>{for(let i=0;i<SEATS;i++)f(t.seats[r*SEATS+i])}
  if(job==='lockTake')lock('take')
  if(job==='lockOn')lock('lock','key')
  if(job==='lockOff')lock('keyIn')
  if(job==='lockHang')lock('hang')
  if(job==='board'){const first=!e.shut.some((q,i)=>q&&e.order.includes(i));e.board=r;e.up=1;this.event('stepUp');if(first)feed(this,e.site==='lift'?'The platform is under row '+(r+1)+', the step is up.':'The step on wheels is under row '+(r+1)+'.',who)}
  if(job==='fold'){e.board=null;e.up=0;e.shut[r]=true;this.event('stepUp')}
  if(job==='take'){e.pack={by};this.event('packTake')}
  if(job==='hang'){e.pack=null;this.event('packTake')}
  if(job==='flaps'){e.rows[r]='flaps';for(let i=0;i<SEATS;i++)this.dropFeet(r,i);e.hold=0;feed(this,'Row '+(r+1)+' · the foot flaps are open, their feet are on the step.',who)}
  if(job==='pins'){e.rows[r]='pins';this.event('relKey')}
  if(job==='vests'){
   e.rows[r]='open';e.open=r
   // The keys free a harness the desk could not, too.
   seats(x=>{Object.assign(x,{cmd:0,checked:false,flapOpen:true,stuck:null});if(x.p){x.p.state='riding';x.p.standAt=null}})
   this.event('relKey');feed(this,'Row '+(r+1)+' is open: heads down, out to the '+(e.site==='lift'?'stairs':'walkway')+' one at a time.',who)
  }
  if(job==='shut'){e.closed[r]=true;e.hold=0;seats(x=>{if(x.pin<2&&!(x.push>.6))x.push=1.6;Object.assign(x,{cmd:2,snag:false,pull:0,flapOpen:false,flapHung:false,flapTo:1})})}
 },
 // A seat's flaps let go: the legs come down to the step.
 dropFeet(r,i){
  const x=this.evacTrain.seats[r*SEATS+i];if(x.flapOpen)return
  x.flapOpen=true;this.event('flap');if(x.p){x.p.step=this.stepSpot(r,i);x.p.legs??=0}
 },
 pushShut(r,i){const x=this.evacTrain.seats[r*SEATS+i];if(x.pin<2&&!(x.push>0)&&x.h<.8){x.push=1.8;x.cmd=2;this.event('tug')}},
 // The seat they are at after u of the row, 0 to 1, the near one first.
 seatAt(u){const n=Math.min(SEATS-1,Math.floor(u*SEATS));return this.evac.side>0?SEATS-1-n:n},
 // Along the row, seat by seat. a.seat and a.u: the one they are at and how far
 // they are with it.
 rowStep(c){
  const a=c.action,e=this.evac,n=Math.min(SEATS-1,Math.floor(a.t/each[a.job])),i=this.seatAt((n+.5)/SEATS),p=a.t-n*each[a.job],from=n?this.seatAt((n-.5)/SEATS):i
  const m=n?smooth(p/.42):1,q=this.evacSpot(a.job==='flaps'?'behind':'shut',seatZ(from)+(seatZ(i)-seatZ(from))*m);Object.assign(c,{x:q.x,y:q.y,z:q.z})
  a.seat=i;a.u=clamp01((p-(n?.35:0))/(each[a.job]-(n?.35:0)))
  if(a.u>.45)a.job==='flaps'?this.dropFeet(a.r,i):this.pushShut(a.r,i)
 },
 // ---- The player: what is in reach of them now. by: 'op' or a crew number.
 evacNear(by){
  const e=this.evac;if(!e)return null
  const me=by==='op'?this.op:this.crews[by],near=(q,d=1.15)=>Math.hypot(me.x-q.x,me.z-q.z)<d&&Math.abs((me.y??P)-(q.y??P))<1.6
  const r=this.evacRow
  if(!e.pack)return r!=null&&!this.rescue&&near({...kit.spot,y:P},.95)?{id:'take',label:'Take the two release keys'}:null
  if(e.pack.by!==by)return null
  if(r==null)return near({...kit.spot,y:P},.95)?{id:'hang',label:'Hang the keys back up'}:null
  const q=e.rows[r],at=(id,d)=>near(this.evacSpot(id,id==='behind'||id==='shut'?e.side*.5:undefined),d)
  if(e.board!==r)return null
  if(q==='on')return at('behind',1.45)?{id:'flaps',r,hold:true,label:'Hold: let the foot flaps of row '+(r+1)+' go'}:null
  if(q==='flaps')return at('keys',1.35)?{id:'pins',r,label:'Pin key: free the lock pins of row '+(r+1)}:null
  if(q==='pins')return at('keys',1.35)?{id:'vests',r,label:'Vest key: open the harnesses of row '+(r+1)}:null
  if(q==='off'&&!e.closed[r])return at('shut',1.6)||at('hold',1.2)?{id:'shut',r,hold:true,label:'Hold: push the harnesses of row '+(r+1)+' shut'}:null
  return null
 },
 // Returns why not, or null.
 evacUse(by,on=true){
  const e=this.evac,q=this.evacNear(by)
  if(!on){if(e){e.holding=false;e.hold=0}return null}
  if(!q)return 'Nothing to do here.'
  if(q.id==='take'&&!e.ok)return 'Wait for Park Ops to approve the evacuation.'
  if(q.id!=='hang'&&this.keyOut&&!this.lockedOut(by))return by==='op'?'Lock out first: LOCKOUT switch OFF, hasp on, your padlock closed and its key out.':'Hang your own padlock on the hasp at the LOCKOUT switch first, and keep its key.'
  if(q.id==='flaps'){const why=this.evacBlock(q.r);if(why)return why}
  if(q.hold){e.holding=true;return null}
  e.sent=false;this.evacDid(by,q.id,q.r);return null
 },
 // The player leaves the keys to an attendant.
 sendCrew(){const e=this.evac;if(!e||e.pack||e.sent||e.a==null)return false;e.sent=true;feed(this,'The attendant goes for the release keys.',{who:'Exit'});return true},
 // ---- Every tick.
 evacTick(dt){
  this.opWalk(dt)
  for(const c of this.crews)if(!c.player&&(c.y!=null||zone(c)))c.y=zone(c)===1?floorBy(this.lup.s,c.x,c.z):footAt(c.x,c.z)
  for(const c of this.crews)if(each[c.action?.job]&&c.action.kind==='evac'&&this.evac)this.rowStep(c)
  this.uneaseStep()
  const e=this.evac;if(!e){for(const c of this.crews)c.stoop=0;return}
  const t=this.evacTrain,st=this.stationTrain,op=this.role==='operator'
  if(!e.ok&&this.time>=e.answerAt){e.ok=true;radio(this,'Park Ops','Superman, evacuation approved. Supervisors and First Aid are on their way to the exit. Tell me when you have your head count.')}
  // The train in the station: nobody new, and whoever sits in it steps off.
  if(st&&!this.locked&&this.floor>.995)for(const x of st.seats)if(x.p?.state==='seated')x.p.state='riding'
  // Maintenance locks out by themselves (lockout.js).
  if(!e.locked&&this.techLocked&&!this.roomTech){e.locked=true;radio(this,'Maintenance','The ride is locked out in the electrical room and my key is in my pocket. The train is yours to unload.')}
  if(e.booth!=null){const c=this.crews[e.booth];if(zone(c)!==2&&!(c.path.length&&c.goal&&zone(c.goal)===2))e.booth=null}
  // From the load side nobody gets across an empty station to the booth: then
  // the exit attendant goes for the tools without being asked.
  const me=this.role==='attendant'&&this.crews[this.playerCrew]
  if(me&&!e.sent&&!e.pack&&e.ok&&this.keyOut&&!this.stationTrain&&me.z>0&&!zone(me)&&this.sendCrew())this.tell('No train to walk across by: the exit attendant goes for the keys.')
  this.carrierStep(e,t,dt)
  {const a=this.crews[e.b]?.action;if(a?.job==='board'&&e.site==='lift')e.up=smooth(a.t/a.len);if(a?.job==='fold'&&e.site==='lift')e.up=1-smooth(a.t/a.len)}
  if(e.holding){
   const q=this.evacNear(e.pack?.by)
   if(q?.hold){
    e.hold+=dt;const u=e.hold/holds[q.id],n=Math.min(SEATS-1,Math.floor(u*SEATS));for(let k=0;k<=n;k++)q.id==='flaps'?this.dropFeet(q.r,this.seatAt((k+.5)/SEATS)):this.pushShut(q.r,this.seatAt((k+.5)/SEATS))
    if(u>=1){e.holding=false;this.evacDid(e.pack.by,q.id,q.r)}
   }else e.holding=false
  }
  // Shut and locked again, every one of the row.
  {const r=this.evacRow;e.shutting=false;if(r!=null&&e.closed[r]&&e.rows[r]==='off')for(let i=0;i<SEATS;i++){const x=t.seats[r*SEATS+i];if(x.pin<2){e.shutting=true;if(!(x.push>0)){x.push=1.6;x.cmd=2;x.snag=false}}}}
  this.evacRiders(t,e,dt)
  // Everything back off the train: the next one, or the repair and home.
  if(!e.counted||e.shut.includes(false)||e.board!=null||!this.carrierHome||e.pack)return
  const next=this.stranded[0]
  if(next){this.evac=this.newEvac(next,e);feed(this,'Next: the '+next.seats.filter(x=>x.p).length+' riders on train '+(next.id+1)+', '+rideName[this.evac.site]+'.',{who:'Exit'});return}
  e.clear=true
  const f=this.activeFaults.find(f=>f.major)
  if(f&&f.fixAt==null){f.fixAt=this.time+28+24*this.random();return}
  if(f?.needsTech)return
  if(this.lockBusy('room',this.techId))return
  if(e.locked){e.locked=false;radio(this,'Maintenance','My lock is off and the LOCKOUT switch in the electrical room is ON. Superman is yours again: run it empty twice before anybody rides.')}
  const q=this.lockout.booth
  if(this.evacOff||q.locks.some(l=>l.who!=='op')||Object.keys(q.hands).some(k=>k!=='op'))return
  this.evac=null;this.testCycles=Math.max(this.testCycles,2)
  if(op)this.tell('Everybody is off the track. Back to the booth: your lock and the hasp off, LOCKOUT switch ON, PANEL key ENABLE, E-stop out, E-STOP RESET, ACKNOWLEDGE, OPERATION in AUTO, RIDE START, then two empty trains.')
 },
 // ---- The platform on its rack, or the step pushed along on its wheels, with
 // whoever is on it. Up only with the keys aboard; a player who has them may
 // climb the stairs instead.
 carrierStep(e,t,dt){
  const car=this.carrier,lift=e.site==='lift',b=this.crews[e.b],next=this.evacRow,want=next!=null?stopFor(e.site,t,next):lift?lup.home:cart.home,far=want-car.s
  let go=false
  if(b&&e.ok&&this.evacLocked&&e.board==null&&far){
   const at=this.evacSpot('drive'),by=e.pack?.by,who=by==='op'?this.op:this.crews[by],player=by==='op'||by===this.playerCrew
   const there=!b.path.length&&!b.action&&Math.hypot(b.x-at.x,b.z-at.z)<.16,ready=next==null||!!who&&(!lift||by===e.b||!!this.onDeckOf(who)&&!who.path?.length)
   if(there&&!ready&&player)e.late+=dt
   go=there&&(ready||player&&e.late>14)&&!e.file.some(w=>!w.done&&!w.walkway)
  }
  const top=go?Math.min(lift?lup.speed:cart.speed,Math.sqrt(2*.35*Math.abs(far))+.02):0
  car.v=Math.min(top,Math.abs(car.v)+.45*dt)*Math.sign(far||1)
  if(car.v){
   const s0=car.s,s1=Math.abs(far)<=Math.abs(car.v)*dt?want:car.s+car.v*dt,on=lift?[...this.crews,this.op].map(o=>[o,this.onDeckOf(o)]).filter(q=>q[1]):[]
   if(lift){const p=deckPlane(s1);for(const [o,q] of on)Object.assign(o,p.place(q.d,q.lat))}
   car.s=s1;if(!lift)Object.assign(b,this.evacSpot('drive'));if(s1===want){car.v=0;e.late=0;this.event('stepUp')}
  }
  for(const c of this.crews)c.stoop=this.stoopAt(c)
 },
 // How far somebody on the platform has to bow, 0 to 1: under the seats their
 // head needs to stay lower, between two rows and beside them it does not.
 stoopAt(o){
  const t=this.evacTrain,q=t&&this.evac.site==='lift'?this.onDeckOf(o):null;if(!q||q.lat<-1.62)return 0
  const x=this.lup.s+q.d+.78,side=clamp01((q.lat+1.62)/.2);let k=0
  for(const c of carS(t.s))k=Math.max(k,Math.min(clamp01((x-c+1.95)/.2),clamp01((.16-x+c)/.2)))
  return k*side
 },
 // ---- Off the step in single file, stooping under the seats, over the boxes:
 // to the lift's stairs and down them to the front of the platform, or to the
 // walkway's edge in the brake and along it to the platform's rear end. Then
 // off by the exit.
 evacRiders(t,e,dt){
  const r=e.open,lift=e.site==='lift',sg=e.side,car=this.carrier,site=sites[e.site]
  for(let k=0;k<t.seats.length;k++){const p=t.seats[k].p;if(p?.step&&t.seats[k].flap<.7)p.legs=Math.min(1,p.legs+dt/.8)}
  if(r!=null){
   let ahead=false                                    // somebody nearer the way out still in the row
   for(let n=0;n<SEATS;n++){
    const i=this.seatAt((n+.5)/SEATS),x=t.seats[r*SEATS+i],p=x.p;if(!p)continue
    const last=e.file.at(-1)
    if(x.h>.2||x.flap>.4||ahead||last&&last.row===r&&!last.walkway&&last.lat<sg*seatZ(i)+.8){ahead=true;continue}
    p.standAt??=this.time+.3+this.random()*.8;ahead=true
    if(this.time<p.standAt)continue
    x.p=null;x.checked=false;if(x.soiled){x.soiled=false;x.dirty=true}
    const q=this.stepSpot(r,i),d=this.stepAhead(r),{h}=stepFor(e.site,carS(t.s)[r]),at=(d,lat,h)=>placeAt(e.site,car.s,d,lat,h)
    const to=boxes(e.site,car.s,h),nodes=[at(d+duck,seatZ(i),h),at(d+duck,to[0][0]-sg*.2,h),...to.map(([lat,h])=>at(d+duck,lat,h)),at(d+duck,site.riders)]
    const w=nodes.at(-1),land=liftPlace(stairFoot+.4,-2.4),a=onWay(w.x,w.z)?.a??0
    const out=lift?[...along(a,footA+.4),[land.x,land.z],...along(footA-.6,0),...[...front].reverse()]:[[-14,site.riders],[-12,.6],[-10.3,-1.88],[-8.9,-1.88],[-8.6,-2.6]]
    Object.assign(p,{state:'evac',row:r,x:q.x,y:q.y,z:q.z,lat:sg*seatZ(i),heading:lift?this.wayHome+Math.PI:Math.PI/2,nodes,rise:1,path:out.map(([x,z])=>({x,z})),done:false,going:true,walkway:false,standAt:null,step:null,legs:0,nerves:lift&&this.random()<.05?5+5*this.random():0})
    e.file.push(p);this.walkers.push(p)
   }
   if(!ahead&&!e.file.some(w=>w.row===r&&!w.done&&!w.walkway)){e.rows[r]='off';e.open=null;feed(this,'Row '+(r+1)+' is empty.',{who:'Exit'})}
  }
  let prev=null
  for(const w of e.file){
   if(w.done)continue
   w.left=0;let a=w;for(const q of [...w.nodes,...w.path]){w.left+=Math.hypot(q.x-a.x,q.z-a.z);a=q}
   const free=prev?w.left-prev.left-.95:Infinity,on=lift?onWay(w.x,w.z):null,stairs=w.walkway&&on?.s!=null&&on.s>stairFoot+.6
   let pace=(!w.walkway?.4:stairs?.55:1)*(w.assistance?.68:1)*(w.pace?Math.max(.85,Math.min(1.1,w.pace/1.3)):1)
   // Out of the harness first, upright as far as the seats let them.
   if(w.rise>0){w.rise=Math.max(0,w.rise-dt/1.1);if(w.rise>.35)pace=0}
   if(w.nerves>0&&stairs){
    if(!w.froze){w.froze=true;feed(this,'A guest from row '+(w.row+1)+' has stopped on the stairs, holding on to the rail. The attendant talks them down.',{who:'Exit'})}
    w.nerves-=dt;pace=0
   }
   let d=Math.min(pace*dt,Math.max(0,free));w.going=d>.2*pace*dt&&pace>0
   // Over the step and the boxes: up and down as well.
   while(w.nodes.length&&d>0){
    const q=w.nodes[0],l=Math.hypot(q.x-w.x,q.z-w.z),k=l>d?d/l:1
    if(l>.02)w.heading=Math.atan2(q.x-w.x,q.z-w.z)
    w.x+=(q.x-w.x)*k;w.y+=(q.y-w.y)*k;w.z+=(q.z-w.z)*k;d-=Math.min(l,d);if(k===1)w.nodes.shift()
   }
   if(!w.walkway){w.lat=lift?-deckPlane(car.s).at(w.x,w.z).lat:sg*w.z;if(!w.nodes.length)w.walkway=true}
   if(w.walkway){stepWalk(w,1,d);w.y=footAt(w.x,w.z)}
   if(!w.path.length){
    w.done=true;e.out++;this.evacuated++;w.state='leave';w.y=P
    const bin=this.binItems.find(b=>b.owner===w.id);w.toBin=!!bin
    const q=bin&&station.item(bin.row,bin.seat)
    w.path=(bin?[[w.x,w.z-.4],[q.x,q.z-.5]]:exitRoute(Math.max(-8.05,w.x))).map(([x,z])=>({x,z}))
    continue
   }
   prev=w
  }
 },
 // The head count goes to Park Ops once the last of them is on the platform.
 reportCount(){
  const e=this.evac;if(!e||e.counted)return false
  radio(this,'Booth','Superman to Park Ops: head count '+e.out+' of '+e.n+'.')
  if(e.out<e.n||e.order.some(r=>e.rows[r]!=='off')){noteConduct(this,'earlyCount',e.out+' of '+e.n,'operator');radio(this,'Park Ops','Superman, that leaves '+(e.n-e.out)+'. Call me again when everybody is out.');return false}
  e.counted=true;this.evacLog.push({site:e.site,n:e.n,seconds:this.time-e.from,at:this.time})
  radio(this,'Park Ops','Superman, '+e.n+' of '+e.n+', thank you. They get a front of line pass at the exit. Clear the train and let maintenance in.');return true
 },
 // ---- Riders on a stopped train, hanging in their harnesses, get uneasy, less
 // so when somebody talks to them.
 uneaseStep(){
  for(const t of this.trains){
   if(t.phase==='sv'&&t.v>1)for(const x of t.seats)if(x.p)x.p.rode=true
   const stuck=!this.run&&!this.stopping&&!t.v&&!['station','storage'].includes(t.phase)&&t.seats.some(x=>x.p)
   if(!stuck){t.stuckAt=null;continue}
   t.stuckAt??=this.time
   // With the crew beside the train somebody is talking to them.
   if(this.evac?.train===t.id&&this.evac.told&&this.crews.some(c=>[1,-1].includes(zone(c))))t.talkedAt=this.time
   const since=this.time-Math.max(t.stuckAt,this.paAt,t.talkedAt??0)
   t.unease=clamp01((since-35)/75)
   if(since>120&&!(t.askedFor>t.stuckAt)){
    t.askedFor=this.time;noteConduct(this,'noAnnouncement','','operator')
    feed(this,'Riders on the stopped train are shouting down: nobody has told them what is going on.',{who:'Exit'})
   }
  }
 },
 // ---- The simulated operator on foot: out to count heads and back.
 opWalk(dt){const o=this.op;if(this.role==='operator'||!o.path?.length||o.sit>0)return;stepWalk(o,dt,1.3);o.y=footAt(o.x,o.z);o.stride=o.path.length?1:0;if(!o.path.length)o.heading=o.face??o.heading},
 opGo(out){
  const c=station.console,lift=this.evac?.site==='lift'||!out&&this.op.x>0
  const w=[[10.3,-3.7],...[...door].reverse(),...lift?[[8.3,-3]]:[[0,-3.6],[-7.2,-3]]].map(([x,z])=>({x,z}))
  this.op.path=out?w:[...w].reverse().slice(1).concat([{x:c.x,z:c.z}]);this.op.face=out?lift?Math.PI/2:-Math.PI/2:c.face;this.op.out=out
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
    if(this.role==='maintenance'&&this.letOff())return true
    if(f.verdict){this.phone('evac');ai.wait=3}
    return true
   }
   return false
  }
  if(!this.op.out){
   if(this.time-this.paAt>75&&e.order.some(r=>e.rows[r]==='on')||!e.told){this.announce('evac');ai.wait=3;return true}
   if(!this.stationEmpty&&d.power){this.openStation();return true}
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
 // The train in the station: seats down, harnesses and flaps open.
 openStation(){
  const st=this.stationTrain,d=this.desk,ai=this.ai
  if(this.chassisStuck){if(!d.chassisDown)this.press('chassisDown',true);ai.wait=.3;return}
  if(d.chassisDown)this.press('chassisDown',false)
  if(this.locked||st.seats.some(x=>x.cmd>0&&!x.stuck))this.rowPress(null,'unlockHarness')
  else if(this.feetHeld)this.rowPress(null,'flapUnlock')
  else this.openStuck()
  ai.wait=Math.max(ai.wait,1.5)
 },
 // Whoever sits in the station while the ride waits for a repair gets off
 // first: with a lock on, their harnesses have no power. True while it is so.
 get toLetOff(){
  const st=this.stationTrain;if(!st||st.v||!this.live||this.sequence||this.arrival||['sam','floor','floorDrive','comm'].some(id=>this.fault(id)))return false
  const all=this.activeFaults.some(f=>f.major);return st.seats.some(x=>x.p&&(all||x.p.state==='riding'))
 },
 letOff(){
  if(!this.toLetOff)return false
  if(this.activeFaults.some(f=>f.major))for(const x of this.stationTrain.seats)if(x.p?.state==='seated')x.p.state='riding'
  this.openStation();return true
 },
 // ---- The checklist, as the crew would tick it off.
 get evacList(){
  const e=this.evac;if(!e)return []
  const f=this.activeFaults.find(f=>f.major)
  const list=[
   ['tell','Tell the riders what happens next',!!e.told],
   ['ok','Park Ops approves the evacuation',e.ok],
   ['station','Station train empty',this.stationEmpty||!this.desk.power],
   ['key','E-STOP in, PANEL key OFF and out',this.keyOut],
   ['booth','LOCKOUT switch OFF, hasp on, your lock closed, key out',e.counted||this.lockedOut('op','booth')],
   ['lock','Maintenance locks out in the electrical room',e.counted||e.locked],
   ['pack','Release keys off their hook',!!e.pack||e.order.every(r=>e.shut[r])],
   ['platform','Attendants\' own locks on, '+(e.site==='lift'?'platform':'step on wheels')+' under the last row',e.counted||e.board!=null||e.order.some(r=>e.shut[r])],
   ...e.order.map(r=>['row'+r,'Row '+(r+1)+': feet down, two keys, out, harnesses shut',e.shut[r]]),
   ['count','Head count '+e.out+' of '+e.n+' to Park Ops',e.counted],
   ['clear',(e.site==='lift'?'Platform back at the foot of the lift':'Step on wheels back in its place')+', keys on their hook',e.counted&&!e.shut.includes(false)&&this.carrierHome&&e.board==null&&!e.pack],
   ['fix','Repaired, everybody\'s lock off, LOCKOUT switches ON',e.counted&&!f?.needsTech&&!this.lockedOff]
  ]
  return list.map(([id,text,done])=>({id,text,done:!!done}))
 }
}
export {zone as evacZone}
