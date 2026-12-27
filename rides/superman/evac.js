// Getting riders off a train that cannot come home: from the lift, or from the
// safety brake behind the station. DOM-free; mixed into the ride like
// platform.js.
//
// How a flying coaster of this make is evacuated is in the operators' video of
// the sister ride: a long crank goes into the back of a car and draws the pins
// that hold its chassis up, the seats swing down, two different keys open the
// restraint (one for its pins, one for the vest), and the rows go one by one
// from the back of the train to the front, so that nobody has to watch others
// get off. There a platform rides up under the lift; this ride has stairs
// beside its lift (laser scan and photographs, with orange vests, a stepladder
// and hand cranks), so here a folding step goes in front of the row and
// everybody walks down.
//
// The order around it follows what is published about roller coaster
// evacuations in general (ASTM F770 asks every ride for a written plan): tell
// the riders, get the evacuation approved, empty the station, E-STOP in and
// the PANEL key off and out, the operator locks out in the booth and
// maintenance in the electrical room, whoever goes out hangs a lock of their
// own (the player; lockout.js), a strap holds the rear car to the track, then
// row by row, count, everything back in reverse and two empty test cycles.
// Where the tools hang, the step, the strap and every time are game choices
// (REALISM.md). The control system knows nothing of all this: its panel is
// switched off.
import {radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,SEATS,CAR,P,carS,crestS,seatZ,SEAT} from './track.js'
import {beside,onWay,way,liftPlace,stairFoot,topS,footAt,rearY} from './footway.js'
import {station,exitRoute,stepWalk,beforeRow} from './platform.js'
import {emptyStop} from './guests.js'
import {route} from './walk.js'
import {points} from './lockout.js'
export {footAt}

// The hooks with the crank and the two release keys, on the wall across from
// the way into the booth, under the window. turn: which way they look; spot:
// where somebody stands to take them down.
export const kit={at:{x:station.booth.x1-.084,y:P+.5,z:-4.08},turn:-Math.PI/2,spot:{x:station.booth.x1-.52,z:-4.05},face:Math.PI/2}
export const crankHold=2.2,raiseHold=3.4       // seconds of cranking a chassis free, and back up
export const swingTime=2.6                     // seats down by their own weight, damped
const clamp01=x=>Math.max(0,Math.min(1,x)),name=r=>'row '+(r+1)
// Closing an emptied row, in seconds: up to the far seat, each seat (the step
// to it included) and the way back out.
const shut={go:.7,step:.42,seat:1.15,back:1.7},shutTime=shut.go+shut.seat*SEATS+shut.back
const rideName={lift:'on the lift',brakes:'in the safety brake'}
// Which side of the train its crew works from: on the lift the stairs are on
// the riders' left; in the brake the shed is, so there it is the right.
export const sideOfSite=site=>site==='lift'?-1:1
// Across the walkway: the riders' file and the crew.
export const lanes={lift:{riders:2.62,crew:2.06},brakes:{riders:1.64,crew:1.22}}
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
 // ---- Which trains could be evacuated where they stand: on the straight lift
 // with stairs beside every car, or in the safety brake. Nothing on foot leads
 // to the service brake.
 evacSite(t){
  if(Math.abs(t.v)>.01||!this.tableHome)return null
  const was=t.phase==='stopped'?t.resume:t.phase
  if(['sfHold','tableHold'].includes(was)||t.phase==='stopped'&&was==='advance'&&t.s<20)return 'brakes'
  if(t.phase!=='stopped'||was!=='lift')return null
  const s=carS(t.s);return s[CARS-1]-1.6>stairFoot&&s[0]<crestS-2&&s[0]+2<topS?'lift':null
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
  // The exit attendant has the strap and the step. The load attendant takes
  // crank and keys when they can cross: over the floor in front of a parked
  // train.
  const b=this.crews.findIndex(c=>c.side&&!c.player),st=this.stationTrain,load=this.crews.findIndex(c=>c.panel==='backLoad'&&!c.player),a=load>=0&&st&&!st.v&&this.floor>.995&&st.tilt<.01?load:b
  const all=[...Array(CARS).keys()]
  return {train:t.id,site,side:sideOfSite(site),from:last?.from??this.time,answerAt:this.time+(last?0:5),ok:!!last,n:t.seats.filter(x=>x.p).length,out:0,
   order:all.filter(loaded).reverse(),     // from the back of the train to the front
   rows:all.map(r=>loaded(r)?'on':'empty'),a,b,
   locked:!!last?.locked,booth:null,clear:false,strap:false,board:null,pack:null,open:null,swing:null,hold:0,sent:this.role==='staff'||!!last?.sent,
   file:[],counted:false,closed:all.map(r=>!loaded(r)),shut:all.map(r=>!loaded(r)),before:last??null}
 },
 get evacTrain(){return this.evac?this.trains[this.evac.train]:null},
 get keyOut(){return !this.desk.keys.panelPower&&this.desk.estop},
 get gateNeeded(){return false},
 // Locked out in both places: the booth by the operator, the electrical room
 // by maintenance.
 get evacLocked(){return this.lockedOut('op','booth')&&this.lockedOut('maintenance','room')},
 get stationEmpty(){const st=this.stationTrain;return !st||!st.seats.some(x=>x.p)},
 // The row being worked on.
 get evacRow(){const e=this.evac;return e?.order.find(r=>!e.shut[r])??null},
 // Riders in the station whose feet are held: the flaps may have been let go
 // for the load before them and pushed shut again since.
 get feetHeld(){const st=this.stationTrain;return !!st&&(!st.flapsOut||st.seats.some(x=>x.p&&x.flap>.4&&!x.flapOpen))},
 // What is still in the way of cranking a row down, in words, or null.
 evacBlock(r=this.evacRow){
  const e=this.evac
  if(!e||r==null)return 'Nothing to release here.'
  if(!e.ok)return 'Wait for Park Ops to approve the evacuation.'
  if(!this.keyOut)return 'The booth still has power on the ride. E-STOP in, PANEL key OFF and out.'
  if(!this.lockedOut('op','booth'))return 'The booth is not locked out yet: LOCKOUT switch OFF, hasp on, padlock closed, key out.'
  if(!this.evacLocked)return 'Maintenance has not locked out in the electrical room yet.'
  if(!e.strap)return 'The train is not strapped to the track yet.'
  if(e.board!==r)return 'There is no step in front of '+name(r)+' yet.'
  if(e.open!=null&&e.open!==r)return 'One row at a time: '+name(e.open)+' is still getting out.'
  return null
 },
 // ---- Places along the train. d: meters ahead of the row's middle; lat: to
 // the side the crew works from.
 besideCar(t,r,d,lat){const e=this.evac,l=lat??lanes[e?.site??this.evacSite(t)??'brakes'].crew;return beside(t,r,d,(e?.side??1)*l)},
 // In front of a row, on the step: level with the walkway beside it.
 rowPlace(t,r,lat){
  const q=beside(t,r,beforeRow,lat);if(this.evac.site!=='lift')return {...q,y:rearY(q.x)}
  return {...q,y:beside(t,r,beforeRow,this.evac.side*lanes.lift.crew).y}
 },
 // The crank goes into the back of the car, the keys in front of the row. On
 // the lift whoever cranks stands clear of the other one (escortSpot).
 crankSpot(t,r){return this.besideCar(t,r,this.evac.site==='lift'?-1.55:beforeRow-CAR)},
 keySpot(t,r){return this.besideCar(t,r,this.evac.site==='lift'?beforeRow+.35:beforeRow)},
 // Out of the riders' way: above the row on the lift, behind it in the brake.
 waitSpot(t,r){return this.evac.site==='lift'?this.keySpot(t,r):this.crankSpot(t,r)},
 escortSpot(t,r){return this.besideCar(t,r,this.evac.site==='lift'?-.65:beforeRow+CAR)},
 // ---- The crew's ways on and off the platform.
 evacGo(c,to,face){
  const a=zone(c),b=to.zone??zone(to),out=[],end=[to.x,to.z],at=p=>({x:p[0],z:p[1]})
  const over=(from,to)=>out.push(...route(this,from,to).map(p=>[p.x,p.z]))
  const nearF=at(front[0]),nearR=at(rear[0]),nearD=at(door[0])
  if(a===b)a===0?over(c,to):a===1?out.push(...along(onWay(c.x,c.z)?.a??0,onWay(to.x,to.z)?.a??0),end):out.push(end)
  else{
   // Onto the platform first, then off it again.
   let from=c
   if(a===1){out.push(...along(onWay(c.x,c.z)?.a??0,0),...[...front].reverse());from=nearF}
   if(a===-1){out.push(...[...rear].reverse().filter(q=>q[0]>c.x+.2));from=nearR}
   if(a===2){out.push(...[...door].reverse());from=nearD}
   if(b===0)over(from,to)
   if(b===1){over(from,nearF);out.push(...front.slice(1),...along(0,onWay(to.x,to.z)?.a??0),end)}
   if(b===-1){over(from,nearR);out.push(...rear.slice(1).filter(q=>q[0]>to.x+.2),end)}
   if(b===2){over(from,nearD);out.push(door[1],end)}
  }
  c.path=out.map(([x,z])=>({x,z}));c.face=face??null
 },
 get evacOff(){return this.crews.some(c=>[1,-1].includes(zone(c)))||this.role==='operator'&&[1,-1].includes(zone(this.op))},
 // ---- Their own padlock on the booth's hasp before they go out on the track,
 // and off it once they are done out there; null when neither.
 crewLock(i){
  const e=this.evac,q=this.lockout.booth,h=q.hands[i],own=q.locks.some(l=>l.who===i),at=points.booth
  const done=e.counted&&!e.shut.includes(false)&&e.board==null&&!e.strap,out=i===e.b&&!done||i===e.a&&(e.pack?.by===i||e.sent&&this.evacRow!=null)
  if(own?out:!out&&!h)return null
  const go=(id,k,len)=>({id,spot:at[k].spot,face:at[k].face,len})
  if(!out)return own?go('lockOff','switch',1.4):go('lockHang','holder',1.2)
  // The operator's lock first; the one with the strap before the other.
  if(!e.ok||!this.lockedOut('op','booth')||i!==e.b&&!done&&!q.locks.some(l=>l.who===e.b))return {id:'hold'}
  return h?go('lockOn','switch',2):go('lockTake','holder',1.2)
 },
 // ---- What each of the two attendants does next, or the one who does both.
 // Row by row: the step in front of it, the crank in behind it, the seats
 // down, both keys, the riders out, the harnesses shut, the seats cranked back
 // up, the step on to the next.
 evacJob(i){
  const e=this.evac,t=this.evacTrain
  if(i!==e.a&&i!==e.b)return null
  const k=this.crewLock(i);if(k)return k.id==='hold'?null:k
  if(!this.lockedOut(i,'booth'))return null
  const face=this.towardTrain,next=this.evacRow,solo=e.a===e.b,passing=r=>e.file.some(w=>!w.done&&(w.row===r&&!w.walkway||Math.hypot(w.x-this.keySpot(t,r).x,w.z-this.keySpot(t,r).z)<1.1))
  if(i===e.b&&e.ok&&this.evacLocked){
   if(!e.strap&&!e.counted)return {id:'strap',spot:this.besideCar(t,CARS-1,-1.3),face,len:5}
   if(next!=null&&e.board===next&&e.rows[next]==='off'&&!e.closed[next]&&!passing(next))return {id:'shut',r:next,spot:this.keySpot(t,next),face,len:shutTime}
   if(next!=null&&e.board!==next&&e.open==null)return {id:'board',r:next,spot:this.keySpot(t,next),face,len:e.board==null?4:3}
   if(next==null&&e.board!=null)return {id:'boardOff',spot:this.keySpot(t,e.board),face,len:2.5}
   if(next==null&&e.counted&&e.strap)return {id:'strapOff',spot:this.besideCar(t,CARS-1,-1.3),face,len:3}
  }
  if(i===e.a&&e.sent&&e.ok&&this.keyOut||e.pack?.by===i){
   const r=next
   if(!e.pack){if(r!=null&&!this.rescue&&!(solo&&(e.board!==r||!e.strap)))return {id:'take',spot:kit.spot,face:kit.face,len:1.6}}
   else if(e.pack.by===i){
    if(r==null&&e.out<e.n)return {id:'wait',spot:this.waitSpot(t,e.order.at(-1)),face}
    if(r==null)return {id:'hang',spot:kit.spot,face:kit.face,len:1.4}
    if(!this.evacLocked)return {id:'wait',spot:{x:front[0][0]-.6,z:front[0][1]-.4,zone:0}}
    const q=e.rows[r]
    if(q==='on')return this.evacBlock(r)?{id:'wait',r,spot:this.crankSpot(t,r),face}:{id:'crank',r,spot:this.crankSpot(t,r),face,len:crankHold}
    if(e.swing)return {id:'wait',r,spot:this.crankSpot(t,r),face}
    if(q==='down')return {id:'pins',r,spot:this.keySpot(t,r),face,len:2.4}
    if(q==='pins')return {id:'vests',r,spot:this.keySpot(t,r),face,len:2.4}
    if(q==='off'&&e.closed[r])return {id:'raise',r,spot:this.crankSpot(t,r),face,len:raiseHold}
    return {id:'wait',r,spot:this.waitSpot(t,r),face}
   }
  }
  if(i===e.b&&e.strap){
   const r=e.open??next??e.order.at(-1),me=this.crews[i]
   // Stays put until whoever has just come out is past.
   if(!e.counted&&e.file.some(w=>!w.done&&Math.hypot(w.x-me.x,w.z-me.z)<1.2))return {id:'wait',spot:{x:me.x,y:me.y,z:me.z},face}
   return {id:'escort',spot:this.escortSpot(t,r),face:e.open!=null?face:this.wayHome}
  }
  return null
 },
 // Which way the crew stands to face the train, and which way is out.
 get towardTrain(){const [a,b]=this.evac.site==='lift'?[liftPlace(120,-2.4),liftPlace(120,0)]:[{x:0,z:1},{x:0,z:0}];return Math.atan2(b.x-a.x,b.z-a.z)},
 get wayHome(){if(this.evac.site!=='lift')return Math.PI/2;const a=liftPlace(130),b=liftPlace(110);return Math.atan2(b.x-a.x,b.z-a.z)},
 // True while an attendant has something to do with the evacuation.
 evacCrew(c){
  const e=this.evac,i=this.crews.indexOf(c),q=e?this.evacJob(i):null
  if(!q){
   if(!zone(c))return false
   if(!c.path.length&&!c.action){const at=station.panels[c.panel];this.evacGo(c,{...at.spot,zone:0},at.watch)}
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
  const who={who:'Exit'},lock=(...steps)=>{for(const k of steps)this.lockDo('booth',k,by)},seats=f=>{for(let i=0;i<SEATS;i++)f(t.seats[r*SEATS+i])}
  if(job==='lockTake')lock('take')
  if(job==='lockOn')lock('lock','key')
  if(job==='lockOff')lock('keyIn')
  if(job==='lockHang')lock('hang')
  if(job==='strap'){e.strap=true;this.event('strap');feed(this,'The rear car is strapped to the track.',who)}
  if(job==='board'){const first=e.board==null;e.board=r;this.event('strap');if(first)feed(this,'The folding step is in front of row '+(r+1)+'.',who)}
  if(job==='take'){e.pack={by};this.event('packTake')}
  if(job==='hang'){e.pack=null;this.event('packTake')}
  if(job==='crank'){e.rows[r]='down';e.swing={r,to:0};e.hold=0;t.pins[r]=0;this.event('chassisPin');feed(this,'Row '+(r+1)+' · the chassis pins are out. The seats swing down.',who)}
  if(job==='pins'){e.rows[r]='pins';this.event('relKey')}
  if(job==='vests'){
   e.rows[r]='open';e.open=r
   // The keys free a harness the desk could not, too.
   seats(x=>{Object.assign(x,{cmd:0,checked:false,flapOpen:true,stuck:null});if(x.p){x.p.state='riding';x.p.standAt=null}})
   this.event('relKey');feed(this,'Row '+(r+1)+' is open: out to the '+(e.site==='lift'?'stairs':'walkway')+' one at a time.',who)
  }
  if(job==='shut'){e.closed[r]=true;seats(x=>{Object.assign(x,{cmd:2,pin:2,lock:true,snag:false,pull:0,flapOpen:false,flapHung:false,flapTo:1})})}
  if(job==='raise'){e.hold=0;e.swing={r,to:1};this.event('chassisPin')}
  if(job==='boardOff'){e.board=null;this.event('strap')}
  if(job==='strapOff'){e.strap=false;this.event('strap');feed(this,'Seats up, step and strap off. The train is clear.',who)}
 },
 // Along the step in front of the emptied row and back out. On the way in
 // they stop at every seat, the near one first, and push the harness down.
 // a.seat and a.u: the seat they are at and how far they are with it.
 shutRow(c){
  const e=this.evac,a=c.action,t=this.evacTrain,sg=e.side,near=n=>sg>0?SEATS-1-n:n,stand=i=>sg*seatZ(i)+.02,from=lanes[e.site].crew
  const n=Math.floor((a.t-shut.go)/shut.seat),i=near(n),p=(a.t-shut.go)/shut.seat-n,far=stand(near(SEATS-1)),ease=u=>u*u*(3-2*u)
  let lat;a.seat=null;a.in=n<SEATS
  if(a.t<shut.go)lat=from+(stand(near(0))-from)*a.t/shut.go
  else if(n<SEATS){
   const u=p*shut.seat,m=n?clamp01(u/shut.step):1;lat=stand(i)+(1-ease(m))*SEAT
   if(m>=1){a.seat=i;a.u=clamp01((u-(n?shut.step:0))/(shut.seat-(n?shut.step:0)))}
   const x=t.seats[a.r*SEATS+i]
   if(m>=1&&!(x.push>0)&&x.h<emptyStop-.01){x.push=1.6;x.cmd=2;this.event('tug')}
  }else lat=far+(from-far)*clamp01((a.t-shut.go-shut.seat*SEATS)/shut.back)
  const q=this.rowPlace(t,a.r,sg*lat),w=footAt(q.x,q.z);c.x=q.x;c.z=q.z;c.y=lat<1.5?q.y:q.y+(w-q.y)*clamp01((lat-1.5)/.3)
  // Facing the seats (toward the rear), or the way they walk.
  const back=e.site==='lift'?this.wayHome:-Math.PI/2,inward=this.towardTrain;c.heading=a.seat!=null?back:a.in?inward:inward+Math.PI
 },
 // ---- The player: what is in reach of them now. by: 'op' or a crew number.
 evacNear(by){
  const e=this.evac;if(!e)return null
  const me=by==='op'?this.op:this.crews[by],near=(q,d=1.15)=>Math.hypot(me.x-q.x,me.z-q.z)<d&&Math.abs((me.y??P)-(q.y??P))<1.6
  const r=this.evacRow
  if(!e.pack)return r!=null&&!this.rescue&&near({...kit.spot,y:P},.95)?{id:'take',label:'Take the crank and the release keys'}:null
  if(e.pack.by!==by)return null
  if(r==null)return near({...kit.spot,y:P},.95)?{id:'hang',label:'Hang the crank and the keys back up'}:null
  const t=this.evacTrain,q=e.rows[r]
  if(e.swing)return null
  if(q==='on')return near(this.crankSpot(t,r),1.3)?{id:'crank',r,hold:true,label:'Hold: crank the chassis pins of row '+(r+1)+' out'}:null
  if(q==='down')return near(this.keySpot(t,r),1.3)?{id:'pins',r,label:'Pin key: free the lock pins of row '+(r+1)}:null
  if(q==='pins')return near(this.keySpot(t,r),1.3)?{id:'vests',r,label:'Vest key: open the harnesses of row '+(r+1)}:null
  if(q==='off'&&e.closed[r])return near(this.crankSpot(t,r),1.3)?{id:'raise',r,hold:true,label:'Hold: crank row '+(r+1)+' back up'}:null
  return null
 },
 // Returns why not, or null.
 evacUse(by,on=true){
  const e=this.evac,q=this.evacNear(by)
  if(!on){if(e){e.holding=false;e.hold=0}return null}
  if(!q)return 'Nothing to do here.'
  if(q.id==='take'&&!e.ok)return 'Wait for Park Ops to approve the evacuation.'
  if(q.id!=='hang'&&this.keyOut&&!this.lockedOut(by))return by==='op'?'Lock out first: LOCKOUT switch OFF, hasp on, your padlock closed and its key out.':'Hang your own padlock on the hasp at the LOCKOUT switch first, and keep its key.'
  if(q.id==='crank'){const why=this.evacBlock(q.r);if(why)return why}
  if(q.hold){e.holding=true;return null}
  e.sent=false;this.evacDid(by,q.id,q.r);return null
 },
 // The player leaves crank and keys to an attendant.
 sendCrew(){const e=this.evac;if(!e||e.pack||e.sent||e.a==null)return false;e.sent=true;feed(this,'The attendant goes for the crank and the release keys.',{who:'Exit'});return true},
 // ---- Every tick.
 evacTick(dt){
  this.opWalk(dt)
  for(const c of this.crews)if(!c.player&&(c.y!=null||zone(c)))c.y=footAt(c.x,c.z)
  for(const c of this.crews)if(c.action?.job==='shut')this.shutRow(c)
  this.uneaseStep()
  const e=this.evac;if(!e)return
  const t=this.evacTrain,st=this.stationTrain,op=this.role==='operator'
  if(!e.ok&&this.time>=e.answerAt){e.ok=true;radio(this,'Park Ops','Superman, evacuation approved. Supervisors and First Aid are on their way to the exit. Tell me when you have your head count.')}
  // The train in the station: nobody new, and whoever sits in it steps off.
  if(st&&!this.locked&&this.floor>.995)for(const x of st.seats)if(x.p?.state==='seated')x.p.state='riding'
  // Maintenance locks out by themselves (lockout.js).
  if(!e.locked&&this.lockedOut('maintenance','room')&&!this.roomTech){e.locked=true;radio(this,'Maintenance','The ride is locked out in the electrical room and my key is in my pocket. The train is yours to unload.')}
  if(e.booth!=null){const c=this.crews[e.booth];if(zone(c)!==2&&!(c.path.length&&c.goal&&zone(c.goal)===2))e.booth=null}
  // From the load side nobody gets across an empty station to the booth: then
  // the exit attendant goes for the tools without being asked.
  const me=this.role==='attendant'&&this.crews[this.playerCrew]
  if(me&&!e.sent&&!e.pack&&e.ok&&this.keyOut&&!this.stationTrain&&me.z>0&&!zone(me)&&this.sendCrew())this.tell('No train to walk across by: the exit attendant goes for the crank and the keys.')
  if(e.swing){
   const {r,to}=e.swing;t.up[r]=to?Math.min(1,t.up[r]+dt/swingTime):Math.max(0,t.up[r]-dt/swingTime);t.tilt=Math.max(...t.up)
   if(t.up[r]===to){e.swing=null;this.event('seatsStop');if(to){t.pins[r]=1;e.shut[r]=true}}
  }
  if(e.holding){const q=this.evacNear(e.pack?.by);if(q?.hold){e.hold+=dt;if(e.hold>=(q.id==='crank'?crankHold:raiseHold)){e.holding=false;this.evacDid(e.pack.by,q.id,q.r)}}else e.holding=false}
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
  if(e.locked){e.locked=false;radio(this,'Maintenance','My lock is off and the LOCKOUT switch in the electrical room is ON. Superman is yours again: run it empty twice before anybody rides.')}
  const q=this.lockout.booth
  if(this.evacOff||q.locks.some(l=>l.who!=='op')||Object.keys(q.hands).some(k=>k!=='op'))return
  this.evac=null;this.testCycles=Math.max(this.testCycles,2)
  if(op)this.tell('Everybody is off the track. Back to the booth: your lock and the hasp off, LOCKOUT switch ON, PANEL key ENABLE, E-stop out, E-STOP RESET, ACKNOWLEDGE, OPERATION in AUTO, RIDE START, then two empty trains.')
 },
 // Out of the row onto the walkway, then in single file: down the lift's
 // stairs and round to the front of the platform, or along the walkway to its
 // rear end, and off by the exit.
 evacRiders(t,e,dt){
  const r=e.open,lift=e.site==='lift',sg=e.side,lane=lanes[e.site].riders
  // How far out from the train's middle somebody is.
  const lat=w=>{if(!lift)return Math.abs(w.z);const q=onWay(w.x,w.z);return q?2.4-q.lat*1:9}
  if(r!=null){
   let ahead=false                                    // somebody nearer the way out still in the row
   for(let n=0;n<SEATS;n++){
    const i=sg>0?SEATS-1-n:n,x=t.seats[r*SEATS+i],p=x.p;if(!p)continue
    const last=e.file.at(-1)
    if(x.h>.2||x.flap>.4||ahead||last&&last.row===r&&!last.walkway&&last.lat<sg*seatZ(i)+.9){ahead=true;continue}
    p.standAt??=this.time+.4+this.random()*.9;ahead=true
    if(this.time<p.standAt)continue
    x.p=null;x.checked=false;if(x.soiled){x.soiled=false;x.dirty=true}
    const q=this.rowPlace(t,r,seatZ(i)),w=beside(t,r,beforeRow,sg*lane)
    const land=liftPlace(stairFoot+.4,-2.4),out=lift?[[land.x,land.z],...along(footA-.6,0),...[...front].reverse()]:[[-14,lane],[-12,.6],[-10.3,-1.88],[-8.9,-1.88],[-8.6,-2.6]]
    Object.assign(p,{state:'evac',row:r,x:q.x,y:q.y,z:q.z,lat:sg*seatZ(i),heading:0,path:[[w.x,w.z],...out].map(([x,z])=>({x,z})),done:false,going:true,walkway:false,standAt:null,nerves:lift&&this.random()<.05?5+5*this.random():0})
    e.file.push(p);this.walkers.push(p)
   }
   if(!ahead&&!e.file.some(w=>w.row===r&&!w.done&&!w.walkway)){e.rows[r]='off';e.open=null;feed(this,'Row '+(r+1)+' is empty.',{who:'Exit'})}
  }
  let prev=null
  for(const w of e.file){
   if(w.done)continue
   w.left=0;let a=w;for(const q of w.path){w.left+=Math.hypot(q.x-a.x,q.z-a.z);a=q}
   const free=prev?w.left-prev.left-.95:Infinity,on=lift?onWay(w.x,w.z):null,stairs=w.walkway&&on?.s!=null&&on.s>stairFoot+.6
   let pace=(!w.walkway?.42:stairs?.55:1)*(w.assistance?.68:1)*(w.pace?Math.max(.85,Math.min(1.1,w.pace/1.3)):1)
   if(w.nerves>0&&stairs){
    if(!w.froze){w.froze=true;feed(this,'A guest from row '+(w.row+1)+' has stopped on the stairs, holding on to the rail. The attendant talks them down.',{who:'Exit'})}
    w.nerves-=dt;pace=0
   }
   const d=Math.min(pace*dt,Math.max(0,free));w.going=d>.2*pace*dt&&pace>0
   stepWalk(w,1,d)
   if(!w.walkway){w.lat+=d;if(w.lat>=lane-.06||w.path.length<(w.path0??=w.path.length))w.walkway=true}
   const floor=footAt(w.x,w.z);if(w.walkway)w.y=floor;else{const b=this.rowPlace(t,w.row,sg*w.lat).y;w.y=b+(floor-b)*clamp01((w.lat-1.5)/.3)}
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
   if(this.evac?.train===t.id&&this.evac.strap)t.talkedAt=this.time
   const since=this.time-Math.max(t.stuckAt,this.paAt,t.talkedAt??0)
   t.unease=clamp01((since-35)/75)
   if(since>120&&!(t.askedFor>t.stuckAt)){
    t.askedFor=this.time;noteConduct(this,'noAnnouncement','','operator')
    feed(this,'Riders on the stopped train are shouting down: nobody has told them what is going on.',{who:'Exit'})
   }
  }
 },
 // ---- The simulated operator on foot: out to count heads and back.
 opWalk(dt){const o=this.op;if(this.role==='operator'||!o.path?.length)return;stepWalk(o,dt,1.3);o.y=footAt(o.x,o.z);o.stride=o.path.length?1:0;if(!o.path.length)o.heading=o.face??o.heading},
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
    if(f.verdict){this.phone('evac');ai.wait=3}
    return true
   }
   return false
  }
  if(!this.op.out){
   if(this.time-this.paAt>75&&e.order.some(r=>e.rows[r]==='on')||!e.told){this.announce('evac');ai.wait=3;return true}
   const st=this.stationTrain
   if(!this.stationEmpty&&d.power){
    if(this.chassisStuck){if(!d.chassisDown)this.press('chassisDown',true);ai.wait=.3;return true}
    if(d.chassisDown)this.press('chassisDown',false)
    if(this.locked||st.seats.some(x=>x.cmd>0&&!x.stuck))this.rowPress(null,'unlockHarness')
    else if(this.feetHeld)this.rowPress(null,'flapUnlock')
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
   ['key','E-STOP in, PANEL key OFF and out',this.keyOut],
   ['booth','LOCKOUT switch OFF, hasp on, your lock closed, key out',e.counted||this.lockedOut('op','booth')],
   ['lock','Maintenance locks out in the electrical room',e.counted||e.locked],
   ['strap','Attendants\' own locks on, rear car strapped, step at the last row',e.counted||e.strap&&(e.board!=null||e.order.every(r=>e.shut[r]))],
   ['pack','Crank and release keys off their hooks',!!e.pack||e.order.every(r=>e.shut[r])],
   ...e.order.map(r=>['row'+r,'Row '+(r+1)+' down, out, shut and back up',e.shut[r]]),
   ['count','Head count '+e.out+' of '+e.n+' to Park Ops',e.counted],
   ['clear','Every row back up, step and strap off, tools back',e.counted&&!e.shut.includes(false)&&!e.strap&&e.board==null&&!e.pack],
   ['fix','Repaired, everybody\'s lock off, LOCKOUT switches ON',e.counted&&!f?.needsTech&&!this.lockedOff]
  ]
  return list.map(([id,text,done])=>({id,text,done:!!done}))
 }
}
export {zone as evacZone}
