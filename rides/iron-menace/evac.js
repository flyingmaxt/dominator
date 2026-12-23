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
// E-STOP in and the PANEL POWER key off and out, the operator locks out in the
// booth and maintenance in the electrical room, whoever goes out hangs a lock
// of their own (the player; lockout.js), a strap holds the rear car to the
// track, then car by car plug in the battery pack, hold RELEASE, walk that row
// out and count, and take everything back in the reverse order before two
// empty test cycles.
//
// Iron Menace's own plan is not public. From the player: front row first, one
// battery pack, and a front gate that moves only with the front floor, from
// the panel in MANUAL, so it has to be opened before the key comes out. The
// exit side as the only way out, the board in front of the front row, where
// the sockets and straps are and every time are game choices (REALISM.md).
// The control system knows nothing of all this: its panel is switched off.
import {radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,SEATS,P,at,carS,lipS,liftA,seatZ,SEAT,carBox,girth,beforeRow} from './track.js'
import {stairX,deckN,footY,tread,ramp} from './footway.js'
import {station,exitRoute,toCubby,stepWalk} from './platform.js'
import {proven} from './guests.js'
import {route} from './walk.js'
import {points} from './lockout.js'

// The ride has one battery pack, on its charger under the booth's back window (the
// player). spot: where somebody stands to take it down.
export const charger={at:{x:5.6,y:P+.42,z:5.785},spot:{x:5.56,z:5.37},face:0}
export const releaseHold=1.6       // seconds RELEASE is held on the pack
export const ridersZ={lift:3.1,brakes:3.12}   // the file walks along the handrail
const clamp01=x=>Math.max(0,Math.min(1,x)),name=r=>'row '+(r+1)
// Closing an emptied row, in seconds: up to seat 7, each seat (the step to it
// included) and the way back out.
const shut={go:.7,step:.42,seat:1.45,back:3.2},shutTime=shut.go+shut.seat*SEATS+shut.back
const rideName={lift:'on the lift',brakes:'on the brake run'}
// Whereabouts: 0 the platform, 1 the lift, -1 the brake run, 2 the booth.
const zone=q=>q.x>4&&q.z>4.1?2:q.x>2.96&&Math.abs(q.z)<2.9||q.x>station.front?1:q.x<-2.9?-1:0
const far=x=>x>stairX+.9||x<ramp.x0-1.1
const ways={1:[[2.89,2.6],[2.9,1.9],[4.1,1.9],[stairX-.5,2.1],[stairX+.4,3.02]],[-1]:[[-2.6,2.6],[-3.05,2.3],[-4.15,2.3],[-4.8,2.95]],2:[[2.7,4.3],[3.6,5.2],[4.75,5.35]]}

export const evacMethods={
 // ---- Which trains could be evacuated where they stand.
 // Held at the edge the front rows hang over the edge with no deck beside
 // them, and between the station's doors there is no way past the train: there
 // the train has to be moved first.
 evacSite(t){
  if(Math.abs(t.v)>.01||!this.tableHome)return null
  const was=t.phase==='stopped'?t.resume:t.phase
  if(was==='br1Hold'||was==='br2Hold'||t.phase==='stopped'&&was==='br2')return 'brakes'
  if(t.phase!=='stopped'||!['depart','lift','crest'].includes(was))return null
  const s=carS(t.s);return at(s[CARS-1]).x+carBox.back-girth>stairX-.6&&s[0]<lipS-1.6?'lift':null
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
  radio(this,'Booth','Iron Menace to Park Ops: '+(t?t.seats.filter(x=>x.p).length+' riders on a train stopped '+rideName[this.evacSite(t)]+'. We need to evacuate.':'we would like to evacuate a train.'))
  if(!t){radio(this,'Park Ops','Iron Menace, nobody can be walked off from there. Work with maintenance to move the train first.');return false}
  if(!f?.verdict){radio(this,'Park Ops',f||this.activeFaults.some(q=>q.needsTech)?'Iron Menace, wait for maintenance to look at it first. Keep talking to your riders.':'Iron Menace, if the ride can run, bring them home instead. An evacuation is the last choice.');return false}
  this.evac=this.newEvac(t);return true
 },
 newEvac(t,last){
  const site=this.evacSite(t),loaded=r=>t.seats.some((x,k)=>x.p&&Math.floor(k/SEATS)===r)
  const exit=this.crews.map((c,i)=>i).filter(i=>this.crews[i].side&&!this.crews[i].player)
  const b=exit.find(i=>this.crews[i].panel==='backUnload')??exit[0],a=exit.find(i=>i!==b)??b
  return {train:t.id,site,from:last?.from??this.time,answerAt:this.time+(last?0:5),ok:!!last,n:t.seats.filter(x=>x.p).length,out:0,
   order:[0,1,2].filter(loaded),     // front row first, on the lift too (the player)
   rows:[0,1,2].map(r=>loaded(r)?'on':'empty'),a,b,
   locked:!!last?.locked,booth:null,clear:false,strap:false,board:false,pack:null,plug:null,open:null,hold:0,sent:this.role==='staff'||!!last?.sent,
   file:[],counted:false,shut:[false,false,false],before:last??null}
 },
 get evacTrain(){return this.evac?this.trains[this.evac.train]:null},
 get keyOut(){return !this.desk.keys.panelPower&&this.desk.estop},
 // The lift is out through the front gate: it has to stand open before the
 // key comes out, for it only moves from the panel.
 get gateNeeded(){return this.evac?.site==='lift'&&!this.evac.counted&&this.frontGate!=='open'},
 // Locked out in both places: the booth by the operator, the electrical room
 // by maintenance.
 get evacLocked(){return this.lockedOut('op','booth')&&this.lockedOut('maintenance','room')},
 get stationEmpty(){const st=this.stationTrain;return !st||!st.seats.some(x=>x.p)},
 // What is still in the way of releasing a row, in words, or null.
 evacBlock(r=this.evac?.order.find(q=>this.evac.rows[q]==='on')){
  const e=this.evac
  if(!e)return 'Nothing to release here.'
  if(!e.ok)return 'Wait for Park Ops to approve the evacuation.'
  if(this.gateNeeded)return 'The front gate is shut. The booth opens it: MANUAL, PLATFORM RETRACT.'
  if(!this.keyOut)return 'The booth still has power on the ride. E-STOP in, PANEL POWER off, key out.'
  if(!this.lockedOut('op','booth'))return 'The booth is not locked out yet: LOCKOUT switch OFF, hasp on, padlock closed, key out.'
  if(!this.evacLocked)return 'Maintenance has not locked out in the electrical room yet.'
  if(!e.strap)return 'The train is not strapped to the track yet.'
  if(!e.board)return 'There is no floor in front of the front row: wait for the evacuation board.'
  if(e.open!=null&&e.open!==r)return 'One row at a time: '+name(e.open)+' is still getting out.'
  return null
 },
 // ---- Places along the train. d: metres along the car from its middle.
 besideCar(t,r,d,side=1,z=2.64){
  const q=at(carS(t.s)[r]),x=q.x+d*Math.cos(q.a)-deckN*Math.sin(q.a),n=tread(x)
  return n.y>P?{x:n.x,y:n.y,z:side*z}:{x,y:footY(x),z:side*z}
 },
 // Where a row's riders step out of it: closer to their own seats the steeper
 // the train stands.
 rowExit(t,r){const q=at(carS(t.s)[r]),b=beforeRow(r),d=b-(b-.4)*clamp01(q.a/liftA),c=Math.cos(q.a),n=Math.sin(q.a);return {x:q.x+d*c-.55*n,y:q.y+d*n+.55*c}},
 // What they stand on along the row: the board in front of the front row; for
 // the others the train's own floor over the track and, beside it, the deck.
 rowFloor(t,r,z){const q=this.rowExit(t,r);return r?q.y+(footY(q.x)-q.y)*clamp01((Math.abs(z)-.85)/.45):q.y},
 // Out of the riders' way: above the row on the lift, behind it on the brakes.
 packSpot(t,r,side){return this.besideCar(t,r,this.evac?.site==='lift'?.95:-.6,side)},
 escortSpot(t,r){
  const q=this.besideCar(t,r,this.evac?.site==='lift'?-.7:1.6)
  // The front row of a train right behind the station comes out by the ramp:
  // then they wait at the end of the platform.
  return q.x>-5&&q.x<-2.4?{x:-3.02,y:P,z:2.8}:q
 },
 // ---- The crew's ways on and off the platform.
 evacGo(c,to,face){
  const k=c.side?1:-1,a=zone(c),b=to.zone??zone(to),wide=[1,-1].includes(b)?(b>0?3.02:2.95):0,out=[]
  const past=(z,q)=>z===-1?q[0]>c.x+.05:q[0]<c.x-.05,ahead=(z,q)=>z===-1?q[0]<c.x-.05:q[0]>c.x+.05
  let from=c
  // In the booth the way to the LOCKOUT switch leads round behind the console.
  const round=[6.35,5.55],deep=q=>q.x>6.15&&q.z<5.4
  if(a===2&&deep(c)&&!(b===2&&to.x>6.15))out.push(round)
  if(a&&a!==b){
   const w=[...ways[a]].reverse().filter(q=>past(a,q));if(a!==2&&far(c.x))out.push([c.x,a>0?3.02:2.95])
   out.push(...w);const q=ways[a][0];from={x:q[0],z:q[1]*k}
  }
  if(b&&a!==b){const q=ways[b][0];out.push(...route(this,from,{x:q[0],z:q[1]*k}).map(p=>[p.x,p.z*k]),...ways[b].slice(1))}
  else if(b)out.push(...ways[b].filter(q=>ahead(b,q)&&(b===-1?q[0]>to.x:q[0]<to.x)))
  if(!b)out.push(...route(this,from,to).map(p=>[p.x,p.z*k]))
  else{
   // A few steps go straight; farther they pass on the outside.
   if(b!==2&&!(a===b&&Math.abs(to.x-c.x)<3)){if(a===b&&far(c.x))out.unshift([c.x,wide]);out.push([to.x,wide])}
   if(b===2&&deep(to)&&!(a===2&&c.x>6.15))out.push(round)
   out.push([to.x,to.z*k])
  }
  c.path=out.map(([x,z])=>({x,z:z*k}));c.face=face??null
 },
 get evacOff(){return this.crews.some(c=>[1,-1].includes(zone(c)))||this.role==='operator'&&[1,-1].includes(zone(this.op))},
 // ---- Their own padlock on the booth's hasp before they go out on the track,
 // and off it once they are done out there; null when neither.
 crewLock(i){
  const e=this.evac,q=this.lockout.booth,h=q.hands[i],own=q.locks.some(l=>l.who===i),at=points.booth
  const done=e.counted&&!e.shut.includes(false)&&!e.board&&!e.strap,out=i===e.b&&!done||i===e.a&&(e.pack?.by===i||e.sent&&e.order.some(r=>e.rows[r]!=='off'))
  if(own?out:!out&&!h)return null
  const go=(id,k,len)=>({id,spot:at[k].spot,face:at[k].face,len})
  if(!out)return own?go('lockOff','switch',1.4):go('lockHang','holder',1.2)
  // The operator's lock first; the one with the strap before the other.
  if(!e.ok||!this.lockedOut('op','booth')||i!==e.b&&!done&&!q.locks.some(l=>l.who===e.b))return {id:'hold'}
  return h?go('lockOn','switch',2):go('lockTake','holder',1.2)
 },
 // ---- What each of the two exit-side attendants does next.
 evacJob(i){
  const e=this.evac,t=this.evacTrain,mine=i===e.a,down=e.site==='lift'?-Math.PI/2:Math.PI/2
  if(i!==e.a&&i!==e.b)return null
  const k=this.crewLock(i);if(k)return k.id==='hold'?null:k
  if(!this.lockedOut(i,'booth'))return null
  if(e.ok&&this.evacLocked&&i===e.b){
   if(!e.strap&&!e.counted)return {id:'strap',spot:this.besideCar(t,CARS-1,-1.3),len:5}
   if(!e.board&&!e.counted)return {id:'board',spot:this.besideCar(t,0,1.25),len:4}
  }
  if(mine&&e.sent&&e.ok&&this.keyOut||e.pack?.by===i){
   const r=e.plug??e.order.find(r=>e.rows[r]!=='off')
   if(!e.pack){if(r!=null&&!this.rescue&&!(e.a===e.b&&(!e.board||!e.strap)))return {id:'take',spot:charger.spot,face:charger.face,len:1.6}}
   else if(e.pack.by===i){
    // Behind the last of the riders, not through them.
    if(r==null&&e.out<e.n)return {id:'wait',spot:this.packSpot(t,e.order.at(-1),1),face:Math.PI}
    if(r==null)return {id:'hang',spot:charger.spot,face:charger.face,len:1.4}
    if(this.evacBlock(r)&&e.rows[r]==='on')return this.evacLocked?{id:'wait',r,spot:this.packSpot(t,r,1),face:Math.PI}:{id:'wait',spot:{...station.panels.frontUnload.spot,zone:0}}
    const id=e.plug==null?'plug':e.rows[r]==='on'?'release':e.rows[r]==='off'?'unplug':'wait'
    // The last of the row passes the socket first.
    if(id==='unplug'&&e.file.some(w=>!w.done&&Math.abs(w.x-this.besideCar(t,r,.05).x)<1.1))return {id:'wait',r,spot:this.packSpot(t,r,1),face:Math.PI}
    return {id,r,spot:id.endsWith('plug')?this.besideCar(t,r,.05):this.packSpot(t,r,1),face:Math.PI,len:e.plug==null?1.8:e.rows[r]==='on'?releaseHold:1.1}
   }
  }
  if(i===e.b){
   const r=e.open??e.plug??e.order.find(r=>e.rows[r]!=='off'),up=e.site==='lift'?1:-1
   // Stays put until whoever has just come out is past.
   if(e.strap&&!e.counted&&e.file.some(w=>!w.done&&(w.x-this.crews[i].x)*up>-.45))return {id:'wait',spot:{x:this.crews[i].x,y:this.crews[i].y,z:this.crews[i].z},face:Math.PI}
   if(e.strap&&r!=null)return {id:'escort',spot:this.escortSpot(t,r),face:e.open!=null?Math.PI:down}
   if(e.counted){
    const q=(e.site==='lift'?[0,1,2]:[2,1,0]).find(r=>!e.shut[r])
    if(q!=null)return {id:'shut',r:q,spot:this.besideCar(t,q,e.site==='lift'?0:.6,1,2.7),face:Math.PI,len:shutTime}
    if(e.board)return {id:'boardOff',spot:this.besideCar(t,0,1.25),face:Math.PI,len:2.5}
    if(e.strap)return {id:'strapOff',spot:this.besideCar(t,CARS-1,-1.3),face:Math.PI,len:3}
   }else if(r==null&&e.strap)return {id:'escort',spot:this.escortSpot(t,e.order.at(-1)),face:down}
  }
  return null
 },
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
  if(q.len&&!(q.id==='shut'&&e.file.some(w=>!w.done)))c.action={kind:'evac',job:q.id,r:q.r,t:0,len:q.len}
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
  if(job==='board'){e.board=true;this.event('strap');feed(this,'The evacuation board is down in front of the front row.',who)}
  if(job==='take'){e.pack={by,side:1};this.event('packTake')}
  if(job==='hang'){e.pack=null;this.event('packTake')}
  if(job==='plug'){e.plug=r;e.pack.side=(by==='op'?this.op:this.crews[by]).z<0?0:1;this.event('plug')}
  if(job==='unplug'){e.plug=null;this.event('plug')}
  if(job==='release'){
   e.rows[r]='open';e.open=r;e.hold=0
   for(let i=0;i<SEATS;i++){const x=t.seats[r*SEATS+i];x.lock=false;x.checked=false;if(x.p){x.p.state='riding';x.p.unbeltAt=x.p.standAt=null}}
   this.event('packRelease');feed(this,'Row '+(r+1)+' released on the battery pack: belts open, vests up, out to the exit side one at a time.',who)
  }
  if(job==='shut'){e.shut[r]=true;for(let i=0;i<SEATS;i++){const x=t.seats[r*SEATS+i];x.lock=x.buckled=true;x.tug=0}}
  if(job==='boardOff'){e.board=false;this.event('strap')}
  if(job==='strapOff'){e.strap=false;this.event('strap');feed(this,'Vests down, board and strap off. The train is clear.',who)}
 },
 // Down the emptied row and back out. On the way in they stop at every seat,
 // seat 7 to seat 1: the vest pushed down, then its belt fastened, for an
 // empty seat that is closed gets its belt too (the player). a.seat and a.u:
 // the seat they are at and how far they are with it.
 shutRow(c){
  const a=c.action,t=this.evacTrain,q=this.rowExit(t,a.r),from=a.from??={x:c.x,z:c.z},stand=i=>seatZ(i)+.02
  const n=Math.floor((a.t-shut.go)/shut.seat),i=SEATS-1-n,p=(a.t-shut.go)/shut.seat-n,far=stand(0),ease=u=>u*u*(3-2*u)
  let z;a.seat=null;a.in=i>=0
  if(a.t<shut.go)z=from.z+(stand(SEATS-1)-from.z)*a.t/shut.go
  else if(i>=0){
   const u=p*shut.seat,m=n?clamp01(u/shut.step):1;z=stand(i)+(1-ease(m))*SEAT
   if(m>=1){a.seat=i;a.u=clamp01((u-(n?shut.step:0))/(shut.seat-(n?shut.step:0)))}
   const x=t.seats[a.r*SEATS+i]
   if(m>=1&&!x.lock){x.lock=true;x.push=1.2;this.event('tug')}
   if(a.u>=.62&&m>=1&&!x.buckled&&x.h>.7){x.buckled=true;this.event('belt')}
   x.tug=m>=1&&x.buckled?Math.max(0,Math.sin((a.u-.7)/.28*Math.PI)):0
  }else z=far+(from.z-far)*clamp01((a.t-shut.go-shut.seat*SEATS)/shut.back)
  const row=clamp01((2.6-z)/.35)
  c.z=z;c.x=from.x+(q.x-from.x)*row;c.y=footY(from.x)+(this.rowFloor(t,a.r,z)-footY(from.x))*row;c.heading=a.seat!=null?-Math.PI/2:a.in?Math.PI:0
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
  if(e.rows[r]==='on')return {id:'release',r,hold:true,label:'Hold RELEASE: open the vests of row '+(r+1)}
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
  for(const c of this.crews)if(!c.player&&(c.y!=null||zone(c)))c.y=zone(c)===2?P:footY(c.x)
  for(const c of this.crews)if(c.action?.job==='shut')this.shutRow(c)
  this.uneaseStep()
  const e=this.evac;if(!e)return
  const t=this.evacTrain,st=this.stationTrain,op=this.role==='operator'
  if(!e.ok&&this.time>=e.answerAt){e.ok=true;radio(this,'Park Ops','Iron Menace, evacuation approved. Supervisors and First Aid are on their way to the exit. Tell me when you have your head count.')}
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
  if(!e.counted||e.shut.includes(false)||e.board||e.strap||e.pack)return
  const next=this.stranded[0]
  if(next){this.evac=this.newEvac(next,e);feed(this,'Next: the '+next.seats.filter(x=>x.p).length+' riders on train '+(next.id+1)+', '+rideName[this.evac.site]+'.',{who:'Exit'});return}
  e.clear=true
  const f=this.activeFaults.find(f=>f.major)
  if(f&&f.fixAt==null){f.fixAt=this.time+28+24*this.random();return}
  if(f?.needsTech)return
  if(this.lockBusy('room','maintenance'))return
  if(e.locked){e.locked=false;radio(this,'Maintenance','My lock is off and the LOCKOUT switch in the electrical room is ON. Iron Menace is yours again: run it empty twice before anybody rides.')}
  const q=this.lockout.booth
  if(this.evacOff||q.locks.some(l=>l.who!=='op')||Object.keys(q.hands).some(k=>k!=='op'))return
  this.evac=null;this.testCycles=Math.max(this.testCycles,2)
  if(op)this.tell('Everybody is off the track. Back to the booth: your lock and the hasp off, LOCKOUT switch ON, PANEL POWER on, E-STOP out, E-STOP RESET, ACKNOWLEDGE, OPERATION MODE in AUTO, RIDE START, then two empty trains.')
 },
 // Out of the row toward the exit side, then in single file down the stairs or
 // along the deck to the platform.
 evacRiders(t,e,dt){
  const r=e.open
  if(r!=null){
   let ahead=false                                    // somebody nearer the way out still in the row
   for(let i=SEATS-1;i>=0;i--){
    const x=t.seats[r*SEATS+i],p=x.p;if(!p)continue
    p.unbeltAt??=this.time+.4+this.random()*1.6
    if(x.buckled){if(this.time>=p.unbeltAt)x.buckled=false;ahead=true;continue}
    const last=e.file.at(-1)
    if(x.h>.2||ahead||last&&last.row===r&&last.z<Math.min(2.4,seatZ(i)+1)){ahead=true;continue}
    p.standAt??=this.time+.3+this.random()*.6;ahead=true
    if(this.time<p.standAt)continue
    x.p=null;x.checked=false;if(x.soiled){x.soiled=false;x.dirty=true}
    const q=this.rowExit(t,r),z=ridersZ[e.site],way=e.site==='lift'?[[stairX+.4,z],[stairX-.5,2.2],[4.1,1.9],[2.9,1.9],[2.9,2.6]]:[[-4.7,z],[-4.15,2.3],[-2.95,2.3],[-2.55,2.62]]
    Object.assign(p,{state:'evac',row:r,x:q.x,y:this.rowFloor(t,r,seatZ(i)),z:seatZ(i),heading:0,path:[[q.x,z],...way].map(([x,z])=>({x,z})),done:false,going:true,unbeltAt:null,standAt:null,nerves:e.site==='lift'&&this.random()<.07?5+5*this.random():0})
    e.file.push(p);this.walkers.push(p)
   }
   if(!ahead&&!e.file.some(w=>w.row===r&&!w.done&&w.z<2.4)){e.rows[r]='off';e.open=null;feed(this,'Row '+(r+1)+' is empty.',{who:'Exit'})}
  }
  let prev=null
  for(const w of e.file){
   if(w.done)continue
   w.left=0;let a=w;for(const q of w.path){w.left+=Math.hypot(q.x-a.x,q.z-a.z);a=q}
   const free=prev?w.left-prev.left-.95:Infinity,stairs=w.x>stairX+.2,out=w.z>2.4
   let pace=(!out?.42:stairs?.5:.95)*(w.assistance?.68:1)*(w.pace?Math.max(.85,Math.min(1.1,w.pace/1.3)):1)
   if(w.nerves>0&&out&&stairs){
    if(!w.froze){w.froze=true;feed(this,'A guest from row '+(w.row+1)+' has stopped on the stairs, holding on to the rail. The attendant talks them down.',{who:'Exit'})}
    w.nerves-=dt;pace=0
   }
   const d=Math.min(pace*dt,Math.max(0,free));w.going=d>.2*pace*dt&&pace>0
   // Off the row's floor onto the walkway, and on that all the way: they come
   // back in toward the track at its end.
   stepWalk(w,1,d);w.walkway||=w.z>=2.6;const row=w.walkway?0:this.rowFloor(t,w.row,w.z);w.y=w.walkway?footY(w.x):row+(footY(w.x)-row)*clamp01((w.z-2.25)/.35)
   if(!w.path.length){
    w.done=true;e.out++;this.evacuated++;w.state='leave';w.y=null
    const bin=this.binItems.some(b=>b.owner===w.id);w.toBin=bin
    w.path=(bin?toCubby(w.lane??w.row):exitRoute(w.x)).map(([x,z])=>({x,z}))
    continue
   }
   prev=w
  }
 },
 // The head count goes to Park Ops once the last of them is past the gate.
 reportCount(){
  const e=this.evac;if(!e||e.counted)return false
  radio(this,'Booth','Iron Menace to Park Ops: head count '+e.out+' of '+e.n+'.')
  if(e.out<e.n||e.order.some(r=>e.rows[r]!=='off')){noteConduct(this,'earlyCount',e.out+' of '+e.n,'operator');radio(this,'Park Ops','Iron Menace, that leaves '+(e.n-e.out)+'. Call me again when everybody is out.');return false}
  e.counted=true;this.evacLog.push({site:e.site,n:e.n,seconds:this.time-e.from,at:this.time})
  radio(this,'Park Ops','Iron Menace, '+e.n+' of '+e.n+', thank you. They get a front of line pass at the exit. Clear the train and let maintenance in.');return true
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
 opWalk(dt){const o=this.op;if(this.role==='operator'||!o.path?.length)return;stepWalk(o,dt,1.3);o.stride=o.path.length?1:0;if(!o.path.length)o.heading=o.face??o.heading},
 opGo(out){
  const c=station.console,way=[[c.x,5.35],[4.8,5.35],[3.6,5.2],[2.7,4.3],[2.5,3.1]].map(([x,z])=>({x,z}))
  this.op.path=out?way:[...way].reverse().slice(1).concat([{x:c.x,z:c.z}]);this.op.face=out?Math.PI:Math.PI;this.op.out=out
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
   if(this.gateNeeded)return this.openFrontGate()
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
 // The empty train's vests pushed down and locked, then in MANUAL the floor
 // away: that opens the front gate.
 openFrontGate(){
  const e=this.evac,d=this.desk,ai=this.ai,st=this.stationTrain
  ai.wait=1.2
  if(d.estop){this.press('estop');return true}
  if(!d.power){this.turnKey('panelPower',true);return true}
  if(st&&!this.locked){if(!st.seats.some(x=>x.p)&&!this.walkers.some(w=>w.state==='leave'&&Math.abs(w.z)<2.6))this.press('lockAll');return true}
  if(d.mode!=='manual'){this.turnKey('mode','manual');return true}
  e.gateAt??=this.time
  // Somebody's seats are never pushed down: the bypass then.
  if(st&&!st.seats.every(proven)&&!d.bypass){if(this.time-e.gateAt>28)this.turnKey('bypass',true);return true}
  if(this.floorCmd!==0)this.press('platformRetract')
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
   ...e.site==='lift'?[['gate','Front gate open: MANUAL, PLATFORM RETRACT',!this.gateNeeded]]:[],
   ['key','E-STOP in, PANEL POWER off, key out',this.keyOut],
   ['booth','LOCKOUT switch OFF, hasp on, your lock closed, key out',e.counted||this.lockedOut('op','booth')],
   ['lock','Maintenance locks out in the electrical room',e.counted||e.locked],
   ['strap','Exit attendants\' own locks on, rear car strapped, board at the front row',e.counted||e.strap&&e.board],
   ['pack','Battery pack off its charger',!!e.pack||e.order.every(r=>e.rows[r]==='off')],
   ...e.order.map(r=>['row'+r,'Row '+(r+1)+' released and out',e.rows[r]==='off']),
   ['count','Head count '+e.out+' of '+e.n+' to Park Ops',e.counted],
   ['clear','Vests down, strap off, pack back',e.counted&&!e.shut.includes(false)&&!e.strap&&!e.board&&!e.pack],
   ['fix','Repaired, everybody\'s lock off, LOCKOUT switches ON',e.counted&&!f?.needsTech&&!this.lockedOff]
  ]
  return list.map(([id,text,done])=>({id,text,done:!!done}))
 }
}
export {zone as evacZone}
