// Walking riders off a train that cannot be brought home: from the lift, the
// block brake, the final brakes or the turn behind them. DOM-free; mixed into
// the ride like platform.js.
//
// From the player: every lap bar is let go one at a time with the manual
// release bar, which is there for nothing else, and the front goes first. The
// way off is the walkway on the riders' right that both of the player's videos
// show: down the lift's stairs to the platform, over the transfer table to the
// platform's rear end, or down the spiral stairs at the block brake. Who
// approves it, who does what, the words and all the timing are estimates, laid
// out like the evacuation on Iron Menace: maintenance has a look first, Park
// Ops approves, the PROSAFE KEY is OFF and with maintenance the whole time, the
// operator's padlock is on the LOCKOUT (lockout.js), and the head count goes to Park Ops before maintenance starts on the repair.
import {radio,feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {CARS,P,carS,marks} from './track.js'
import {levelAt,onDeck,seatName,exitRoute,pass,station,stepWalk,through} from './platform.js'
import {hook} from './releasebar.js'
import {along,laneAt,liftStairs,onLane,trails,wayBetween,wayHome,wayOff,groundOut} from './outside.js'

export const siteName={lift:'on the lift',block:'on the block brake',brakes:'behind the final brakes'}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const gate={lift:{x:15.2,z:2.45},brakes:{x:-13.7,z:2.45}},turn={lift:-2.6,brakes:2.6}
const behind=.62                          // whoever has the bar stands this far behind the car's middle

// What a train cannot be brought home from: the zone it stands in, what stops
// it. Rolled like the other faults (faults.js), but it waits until there is a
// train with riders where it bites.
export const majorKinds=[
 {id:'motor',per:.06,zone:'lift',text:'LIFT DRIVE FAILED',stop:'lift',fix:[26,44],verdict0:'The gearbox on the lift has seized. Nothing moves on that chain before I have a new coupling on it.',work:'The coupling is changed and the chain turns freely.',at:'lift'},
 {id:'blockJam',per:.05,zone:'block',text:'BLOCK BRAKE NOT PROVEN OPEN',stop:true,fix:[24,40],verdict0:'Two of the block brakes are locked shut on that train and will not let go with riders on it.',work:'The seized calipers are off and new ones are on.',at:'block'},
 {id:'brakeJam',per:.05,zone:'brakes',text:'FINAL BRAKES NOT PROVEN OPEN',stop:true,fix:[24,40],verdict0:'The final brakes are shut on that train for good. The valve block has to come apart.',work:'The valve block is changed and the brakes open again.',at:'brakes'}
]
export const evacMethods={
 // Where a train stands that riders can be walked off, or null. The stairs
 // beside the lift end just short of the top.
 evacSite(t){
  if(t.lane||t.back||Math.abs(t.v)>.01||this.table.at&&['brakes','turn','pre'].includes(t.phase))return null
  if(t.phase==='launch'||t.phase==='lift')return carS(t.s)[0]+behind<liftStairs.to+.35?'lift':null
  // The walkway beside the block brake ends just past where a train waits.
  return t.phase==='block'?carS(t.s)[0]<627.3?'block':null:['brakes','turn','pre'].includes(t.phase)?'brakes':null
 },
 riding(t){return t.seats.filter(x=>x.p).length},
 get major(){return this.activeFaults.find(f=>f.major)??null},
 // The train maintenance has given up on.
 get evacDue(){const f=this.major,t=f?.verdict&&!this.evac?this.trains[f.train]:null;return t&&this.riding(t)&&this.evacSite(t)?t:null},
 get evacTrain(){return this.evac?this.trains[this.evac.train]:null},
 // ---- The fault itself, once a train with riders is where it bites.
 dueStep(){
  const k=majorKinds.find(k=>k.id===this.due);if(!k||!this.run||this.stopping||this.time<7)return
  const t=this.trains.find(t=>this.riding(t)&&(k.zone==='lift'?t.phase==='lift'&&t.s>50&&carS(t.s)[0]<liftStairs.to-2.5:t.phase===k.zone&&t.wait&&!t.v&&this.evacSite(t)));if(!t)return
  this.due=null
  this.addFault({...k,major:true,key:true,needsTech:true,train:t.id,cause:()=>false})
 },
 // A brake that is about to jam lets the next train with riders in and no
 // more out; one that is already rolling out of it goes.
 jams(t,zone){const k=majorKinds.find(k=>k.id===this.due);return k?.zone===zone&&this.riding(t)>0&&t.s<marks[zone]+.1||this.major?.zone===zone&&this.major.train===t.id&&this.major.needsTech},
 // Maintenance with the key: has a look, says it is no use, and only starts on
 // it once nobody sits on the train and the crew is off the track.
 majorStep(f){
  if(!f.here||this.desk.prosafe||this.trains.some(t=>Math.abs(t.v)>.05))return
  if(!this.keyAway){this.keyAway=true;this.event('keyOut');feed(this,'Maintenance has the PROSAFE KEY and is on the way to the track.',{who:'Maintenance'})}
  f.lookAt??=this.time+9
  if(this.time<f.lookAt||f.fixAt!=null)return
  const t=this.trains[f.train]
  if(!this.riding(t)&&(!this.evac||this.evac.clear)){f.fixAt=this.time+f.work0;return}
  if(!f.verdict){f.verdict=true;radio(this,'Maintenance','Jersey Devil, this is not a quick one. '+f.verdict0+' Get your '+this.riding(t)+' riders off, then I can start.')}
 },
 // ---- Asking Park Ops for it.
 askEvac(){
  if(this.evac)return false
  const t=this.evacDue,f=this.major;if(!t)return false
  radio(this,'Booth','Jersey Devil to Park Ops: '+this.riding(t)+' riders on a train stopped '+siteName[this.evacSite(t)]+', and maintenance cannot move it. We need to evacuate.')
  this.evac={train:t.id,fault:f.id,site:this.evacSite(t),from:this.time,answerAt:this.time+5,ok:false,told:this.evacTold>f.callAt,n:this.riding(t),out:0,
   cars:t.seats.map(x=>x.p?'on':'off'),file:[],counted:false,clear:false}
  return true
 },
 // What is still in the way of letting a bar go, in words, or null.
 get evacBlock(){const e=this.evac;return !e?'Nobody has to be walked off.':!e.ok?'Wait for Park Ops to approve the evacuation.':this.desk.prosafe?'The PROSAFE KEY is still ON: the ride has power.':!this.lockedOut()?'The ride is not locked out yet: LOCKOUT OFF, the hasp through it, the operator\'s padlock on the hasp.':null},
 // The next car: the front first.
 get evacNext(){const e=this.evac,k=e?e.cars.findIndex(c=>c!=='off'):-1;return k<0?null:k},
 // Where whoever has the bar stands for car k, as a place along the track.
 evacS(k){const e=this.evac;return along(carS(this.evacTrain.s)[k],e.site)-trails[e.site].dir*behind},
 get evacDone(){const e=this.evac;return !!e&&this.evacNext==null&&e.out>=e.n},
 // ---- The ways there and back, for the crew and for the operator.
 evacGo(c,S){
  const site=this.evac.site,from=onLane(site,c);c.face=null;c.out=true
  if(from!=null&&(c.y!=null&&Math.abs(c.y-P)>.05||Math.abs(from-S)<3)){c.path=wayBetween(from,S);return}
  const back=wayHome(site,S).reverse(),q=back[0];c.path=through(c,[...Math.abs(c.x-q.x)>2.5?[{x:c.x,y:P,z:q.z}]:[],...back])
 },
 evacBack(c,to,face=null){
  const site=this.evac?.site??this.lastSite,from=onLane(site,c),off=c.y!=null&&Math.abs(c.y-P)>.05,way=from!=null&&(off||dist(c,to)>2)?wayHome(site,from):[],q=way.at(-1)??c
  c.path=through(c,[...way,...Math.abs(q.x-to.x)>1.2?[{x:to.x,y:P,z:q.z}]:[],{x:to.x,y:P,z:to.z}]);c.face=face
 },
 // Outside of the platform.
 outThere(c){return c.y!=null&&Math.abs(c.y-levelAt(c.x,c.z))>.05||!onDeck(c.x,c.z)},
 // ---- What somebody can do with the bar where they are: for the player's
 // hand (by a crew number or 'op'). {id,k,label}
 evacNear(by){
  const e=this.evac,c=this.who(by),q=this.lever;if(!c||c.action||c.path?.length)return null
  if(by!=='op'&&!c.side)return null
  const at=dist(c,hook.spot)<.95&&!this.outThere(c)
  if(q.by==null)return !e||this.evacNext==null?null:at?{id:'take',label:'Take the release bar off the railing'}:by==='op'&&c.z<.5&&!this.outThere(c)?null:{id:'fetch',label:'Go and get the release bar'}
  if(q.by!==by)return null
  const k=e?this.evacNext:null
  if(k==null&&e&&e.out<e.n&&this.outThere(c))return {id:'wait',label:'Wait: the last riders are still on the walkway ahead of you'}
  if(k==null)return at?{id:'hang',label:'Hang the release bar back on the railing'}:{id:'back',label:'Take the release bar back to its hooks'}
  if(this.lever.work)return this.evacTrain.seats[k].h<.3?{id:'up',k,label:seatName(k)+' · the lap bar is up, let go'}:{id:'work',k,label:seatName(k)+' · hold the release bar on its ratchet'}
  const p=laneAt(this.evacS(k))
  if(dist(c,p)<.8&&Math.abs((c.y??P)-p.y)<.7){
   if(e.cars[k]==='out')return {id:'shut',k,label:seatName(k)+' · bring the empty bar down'}
   if(e.cars[k]==='open'&&this.evacTrain.seats[k].h<.3)return {id:'wait',k,label:seatName(k)+' · the rider is getting out'}
   return {id:'work',k,label:seatName(k)+' · hold the release bar on its ratchet'}
  }
  return {id:'go',k,label:onLane(e.site,c)!=null&&this.outThere(c)?'On to car '+(k+1):'Go out to car '+(k+1)}
 },
 // The player presses (on) or lets go. Returns why not, or null.
 evacUse(by,on=true){
  const c=this.who(by),q=on&&this.evacNear(by)
  if(!on){if(this.lever.by===by)this.leverOff();return null}
  if(!q||q.id==='wait'||q.id==='up')return null
  if(q.id==='fetch'||q.id==='back'){this.evacBack(c,hook.spot,hook.face);return null}
  if(q.id==='take'||q.id==='hang'){
   if(by==='op')q.id==='take'?this.leverTake(by):this.leverHang(by);else{c.path=[];c.heading=hook.face;c.action={kind:'tool',job:q.id,t:0,len:.9}}
   return null
  }
  const why=this.evacBlock;if(why)return why
  if(q.id==='go'){this.evacGo(c,this.evacS(q.k));return null}
  if(q.id==='shut'){this.evacPush(by,q.k);return null}
  this.faceTrack(c,q.k);this.leverWork(by,q.k);return null
 },
 faceTrack(c,k){const p=laneAt(this.evacS(k)),q=laneAt(this.evacS(k),0);c.heading=Math.atan2(q.x-p.x,q.z-p.z)},
 // An empty bar brought down again, so that it does not swing on the way home.
 evacPush(by,k){
  if(by==='op'){this.evacTrain.seats[k].push=1;this.evacShut(k);return}
  const c=this.crews[by],S=along(carS(this.evacTrain.s)[k],this.evac.site)-.16;this.faceTrack(c,k);c.path=[];c.action={kind:'shut',train:this.evac.train,k,t:0,len:1.3,to:laneAt(S)}
 },
 evacShut(k){if(this.evac)this.evac.cars[k]='off'},
 // ---- The unload side's crew: one takes the bar out, the other stands at the
 // gate the riders come in by. True while one of them is busy with it.
 evacCrew(c){
  const e=this.evac
  if(!c.side)return false
  if(!e){
   // Afterwards: whoever is still out there comes back.
   if(this.lever.by===c.i){this.bringBack(c);return true}
   if(c.out&&!this.outThere(c))c.out=false
   if(!c.out&&!c.guide)return false
   c.guide=false;if(!c.path.length&&this.outThere(c)){const at=station.posts[c.post];this.evacBack(c,at.spot,at.watch)}
   return !!c.out
  }
  c.signal=null;c.task=null;c.goal=null
  const mine=this.crews.filter(o=>o.side),player=mine.find(o=>o.player),late=e.ok&&this.time-e.answerAt>50&&this.evacNext!=null,hand=this.lever.by!=null?this.lever.by===c.i:(!player||late)&&c===mine.find(o=>!o.player)
  if(!hand){
   // At the gate, a hand for whoever comes through it.
   const at=gate[e.site]??{x:-9.1,z:2.2};if(!e.ok)return true
   if(!c.guide){c.guide=true;c.path=[];this.walk(c,at.x,at.z,turn[e.site]??-.4)}
   return true
  }
  if(c.path.length)return true
  if(this.evacNext==null){
   // Behind the last of the riders, not through them.
   if(e.file.some(w=>!w.done&&dist(w,c)<2.5))return true
   if(this.lever.by===c.i)this.bringBack(c)
   return true
  }
  if(this.evacBlock)return true
  if(this.lever.by==null){
   if(dist(c,hook.spot)>.12){this.walk(c,hook.spot.x,hook.spot.z,hook.face);return true}
   c.heading=hook.face;c.action={kind:'tool',job:'take',t:0,len:.9};return true
  }
  const k=this.evacNext,S=this.evacS(k),p=laneAt(S)
  if(this.lever.work){if(e.cars[k]==='out')this.leverOff();return true}
  if(e.cars[k]==='out')return true
  // Not onto the heels of whoever has just got out.
  if(e.file.some(w=>!w.done&&dist(w,p)<.85))return true
  if(dist(c,p)>.12||Math.abs((c.y??P)-p.y)>.2){this.evacGo(c,S);return true}
  this.faceTrack(c,k);this.leverWork(c.i,k);return true
 },
 bringBack(c){
  if(c.path.length)return
  if(dist(c,hook.spot)>.12||this.outThere(c)){this.evacBack(c,hook.spot,hook.face);return}
  c.heading=hook.face;c.action={kind:'tool',job:'hang',t:0,len:.9}
 },
 // ---- Every tick.
 evacStep(dt){
  this.dueStep()
  const o=this.op;if(o.path?.length){stepWalk(o,dt,1.6);o.stride=1;if(!o.path.length&&o.face!=null)o.heading=o.face}
  for(const c of this.crews)if(c.y!=null&&!c.player&&!c.path.length&&Math.abs(c.y-P)<.02&&onDeck(c.x,c.z))c.y=undefined
  const e=this.evac;if(!e)return
  const t=this.evacTrain;this.lastSite=e.site
  if(!e.ok&&this.time>=e.answerAt){e.ok=true;radio(this,'Park Ops','Jersey Devil, evacuation approved. Supervisors and First Aid are on their way to your exit. Call me with your head count.')}
  this.evacRiders(t,e,dt)
  // Its rider gone and the release bar off it: the empty lap bar comes down.
  const k=this.evacNext,by=this.lever.by
  if(k!=null&&e.cars[k]==='out'&&by!=null&&!this.lever.work){
   const c=this.who(by),q=laneAt(this.evacS(k));if(!c.action&&!c.path?.length&&dist(c,q)<1&&!e.file.some(w=>!w.done&&w.car===k&&dist(w,laneAt(along(carS(t.s)[k],e.site)-.2))<.8))this.evacPush(by,k)
  }
  if(!e.counted)return
  const f=this.major
  // Off the track before maintenance starts; from the block brake the foot of
  // its stairs will do.
  if(!e.clear&&this.evacNext==null&&!this.crews.some(c=>c.side&&this.outThere(c)&&(e.site!=='block'||(c.y??P)>.5))&&!(this.lever.by==='op'&&this.outThere(this.op))){e.clear=true;feed(this,'Everybody is off the track. The train is maintenance\'s.',{who:'Unload'})}
  if(e.clear&&!f?.needsTech&&this.lever.by==null){this.evac=null;this.testCycles=Math.max(this.testCycles,1);for(const c of this.crews)c.guide=false}
 },
 // Out to the right as soon as the bar is up, then in single file along the
 // walkway.
 evacRiders(t,e,dt){
  const k=this.evacNext,x=k!=null?t.seats[k]:null,p=x?.p,S=k!=null?along(carS(t.s)[k],e.site)-.2:0
  if(p&&e.cars[k]==='open'&&x.h<.3){
   p.standAt??=this.time+.4+this.random()*1.1
   const q=laneAt(S,.42),last=e.file.at(-1)
   if(this.time>=p.standAt&&!(last&&!last.done&&dist(last,q)<.9)){
    x.p=null;p.standAt=null;if(x.soiled){x.soiled=false;x.dirty=true}
    Object.assign(p,{state:'evac',car:k,x:q.x,y:q.y,z:q.z,heading:0,path:[laneAt(S),...wayOff(e.site,S)],done:false,nerves:e.site!=='brakes'&&this.random()<.07?5+5*this.random():0})
    e.file.push(p);this.walkers.push(p);e.cars[k]='out'
   }
  }
  let prev=null
  for(const w of e.file){
   if(w.done)continue
   let a=w,left=0;for(const q of w.path){left+=Math.hypot(q.x-a.x,q.y-a.y,q.z-a.z);a=q}w.left=left
   const free=prev?left-prev.left-.95:Infinity,q=w.path[0],stairs=q&&Math.abs(q.y-w.y)>.3*dist(q,w)
   let pace=(stairs?1:.95)*(w.assistance?.7:1)*Math.max(.85,Math.min(1.1,(w.pace??1.3)/1.3))
   if(w.nerves>0&&stairs&&left>6){
    if(!w.froze){w.froze=true;feed(this,'The guest from '+seatName(w.car).toLowerCase()+' has stopped on the stairs, holding on to the rail. The attendant talks to them.',{who:'Unload'})}
    w.nerves-=dt;pace=0
   }
   stepWalk(w,1,Math.min(pace*dt,Math.max(0,free)))
   if(!w.path.length){
    w.done=true;e.out++;this.evacuated=(this.evacuated??0)+1;w.state='leave';w.rode=false
    if(e.site==='block'){w.y=0;w.path=groundOut.map(q=>({...q}))}
    else{w.y=undefined;w.path=[...e.site==='lift'?[[14.3,1.85],...pass({x:14.3},{x:-7.4},true),[-7.4,1.9],[-9.1,2.1]]:[[-12.9,2]],...exitRoute()].map(([x,z])=>({x,z}))}
    continue
   }
   prev=w
  }
 },
 // The head count goes to Park Ops once the last of them is off the walkway.
 reportCount(){
  const e=this.evac;if(!e?.ok||e.counted)return false
  radio(this,'Booth','Jersey Devil to Park Ops: head count '+e.out+' of '+e.n+'.')
  if(e.out<e.n){noteConduct(this,'earlyCount',e.out+' of '+e.n,'operator');radio(this,'Park Ops','Jersey Devil, that leaves '+(e.n-e.out)+'. Call me again when everybody is out.');return false}
  e.counted=true;(this.evacLog??=[]).push({site:e.site,n:e.n,seconds:this.time-e.from,at:this.time})
  radio(this,'Park Ops','Jersey Devil, '+e.n+' of '+e.n+', thank you. They get a front of line pass at the exit. Get your crew off the track, then let maintenance in.');return true
 },
 // ---- The simulated operator's part. True while there is nothing else to do.
 evacOperator(){
  const e=this.evac,ai=this.ai
  if(!e){
   if(!this.evacDue)return false
   if(!(this.evacTold>this.major.callAt)){this.announce('evac');ai.wait=3;return true}
   this.askEvac();ai.wait=2;return true
  }
  if(e.clear)return false
  if(this.lockWanted&&!this.lockedOut()){ai.lockGoal=true;return true}
  // Whoever sits on a train at the platform just walks out.
  const t=this.platformTrains.find(t=>!t.v&&t.seats.some(x=>x.p&&!x.p.off));if(t){this.screenSeat(t.id,'all','release');ai.wait=1.5;return true}
  const up=this.platformTrains.find(t=>t.seats.some(x=>x.released)&&!t.seats.some(x=>x.p||x.released&&x.h>.3));if(up){this.screenSeat(up.id,'all','lock');ai.wait=1;return true}
  if(!e.counted&&this.evacDone){this.phone('count');ai.wait=1}
  return true
 },
 // ---- The checklist, as the crew would tick it off.
 get evacList(){
  const e=this.evac,f=this.major;if(!e&&!f?.verdict)return []
  const gone=e?e.cars.filter((c,k)=>c==='off').length:0,t=e?this.evacTrain:null
  const list=[
   ['told','Tell the riders what happens next (microphone)',e?e.told||this.evacTold>f?.callAt:this.evacTold>f?.callAt],
   ['ask','Park Ops approves the evacuation (phone)',!!e?.ok],
   ['station','Nobody left on the trains at the platform',!this.platformTrains.some(t=>t.seats.some(x=>x.p))],
   ['lock','LOCKOUT off: hasp, own padlock, key in the pocket',!!e&&(e.counted||this.lockedOut())],
   ['bar','Release bar off its hooks and out to the front car',!!e&&(e.counted||this.lever.by!=null&&(this.lever.work!=null||e.cars.includes('out')||e.file.length>0))],
   ['cars',e?'Riders off, front car first: '+(e.n-this.riding(t))+' of '+e.n:'Riders off, front car first',!!e&&!this.riding(t)&&gone===CARS],
   ['count',e?'Head count '+e.out+' of '+e.n+' to Park Ops (phone)':'Head count to Park Ops',!!e?.counted],
   ['back','Crew off the track, release bar back on its hooks',!!e?.clear&&this.lever.by==null],
   ['unlock','Own padlock and hasp off, LOCKOUT back ON',!!e?.clear&&this.lockRest('booth')],
   ['fix','Maintenance repairs it and brings the key back',!!e?.clear&&!f?.needsTech]
  ]
  return list.map(([id,text,done])=>({id,text,done:!!done}))
 }
}
