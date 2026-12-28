// Maintenance on Superman by the player's own hands: the morning sheet, looking
// for what is behind a fault, the repairs step by step, and their own lock on a
// LOCKOUT switch before hands go anywhere near the track. DOM-free; mixed into
// the ride like platform.js.
//
// Two roles work like this: 'maintenance' (s.fitter is the player, the simulated
// operator runs the panel) and the operator who does both (s.hands, s.op is the
// player). Everybody else's shift knows nothing of it: there maintenance is
// simulated and works by the clock (faults.js, visits.js). With the player as
// maintenance whoever is still simulated is the second technician.
//
// The work itself is engine/repair.js; what can be wrong and how it is put right
// is defects.js. Here is what only this ride has: no trapped key, but a call to
// the booth that the ride has to stand, its places, and what a worn part does
// with its trains and seats. Who may do what, the order of it and how long
// anything takes are estimates (REALISM.md).
import {radio,feed} from '../../engine/messages.js'
import {makeUpkeep,together,mix} from '../../engine/repair.js'
import {doorOf,kinds,kindById,points,pointById,placeOf,standAt,suspects,zones,restricted,parts,partIds,binOf,shop,carText,seatName} from './defects.js'
import {logService} from './service.js'
import {CARS,SEATS,P} from './track.js'
import {station,stepWalk} from './platform.js'
import {cabinets} from './power.js'
import {gates,gateById} from './fences.js'
import {wayTo} from './gates.js'
import {outThere} from './walk.js'

const hasPart=(type,part)=>points.some(p=>p.items.some(i=>i.type===type&&i.part===part))
// What wears, and where it is kept (service.js).
const wears={wheel:'w',cpin:'c',cvalve:'c',harness:'b'}
const brakeHome=part=>points.find(p=>p.items.some(i=>i.type==='brake'&&i.part===part))
const lower=t=>t[0].toLowerCase()+t.slice(1)
const core=makeUpkeep({
 name:'Superman',points,pointById,zones,restricted,kinds,kindById,parts,partIds,binOf,placeOf,standAt,doorOf,suspects,cabinets,gates,gateById,P,stepWalk,carText,
 log:logService,stores:{x:shop.stores.x,z:shop.stores.z,y:shop.stores.y,name:'the store under the storage shed'},bay:{to:'the storage shed',in:'in the storage shed'},
 console:{...station.console,y:P,heading:station.console.face},seatType:'harness',selfClearing:new Set(['liftComm','estopChain','power']),byTrain:new Set(['slow','prox','flapProx','chassisProx']),
 // On the platform, but where the train, the floor and the beams move.
 lockedIds:new Set(['track','sam','floor']),
 sheetFull:'The morning sheet is full. Your lock off the LOCKOUT switch, then the cabinets can go on.',
 fresh:()=>({wantStop:false}),
 begin(s,hands,morning){if(morning&&hands)for(const l of s.lockout.room.locks)l.who='op'},
 wearOf:(care,p,i)=>wears[i.type]&&i.car!=null?care.trains[p.train][wears[i.type]][i.car]:0,
 partOf:d=>d.car==null?'':d.kind.on==='harness'?', '+seatName(d.car).toLowerCase():wears[d.kind.on]==='c'?', row '+(d.car+1):', car '+(d.car+1),
 // Which part of the ride a fault's cause sits on, when the fault says so.
 pinDown(f,k){
  const home=k.on==='valve'&&f.part?brakeHome(f.part):null
  return {...f.err==='train'?{train:f.train,car:f.car}:{},...home?{p:home.id,item:home.items.find(i=>i.type==='valve').id}:{}}
 },
 trainHint:(s,f,next)=>f.id==='slow'?{title:'Train '+(f.train+1)+' is slow',text:'Its wheels need a look. Take it off (Trains) and spin every wheel in the storage shed.',go:next?.id}:null,
 mended(s,d){
  const k=wears[d.kind.on],l=k&&s.plant.care.trains[d.train][k];if(l)l[d.car]*=.15
  const seats=s.trains[d.train].seats,clear=x=>{if(!x.p)Object.assign(x,{out:false,outUntil:null,leak:null,loose:null,stuck:null})}
  if(d.kind.on==='harness')clear(seats[d.car]);else if(d.kind.seat==='contact')for(let i=0;i<SEATS;i++)clear(seats[d.car*SEATS+i])
 }
})
export const installUpkeep=core.install,startUpkeep=core.start
export const upkeepMethods=together(core.methods,{
 // The name the simulated one's padlock goes by.
 get techId(){return this.wrench?'second':'maintenance'},
 canBe(k,f){
  if(['sensor','tire','gate'].includes(k.on)||k.on==='brake'&&!k.on2)return hasPart(k.on,f.part)
  if(k.on==='valve')return !f.part||!!brakeHome(f.part)
  return true
 },
 // One that nobody has found makes itself known.
 raise(d){
  const id=d.kind.f;d.left=1e9
  if(id==='slow'){this.addFault({id:'slow',text:'COURSE TIME HIGH · TRAIN '+(d.train+1),stop:false,note:true,err:'train',needsTech:true,train:d.train,work:'The train is checked.',defect:d});return}
  const part=d.part??(d.kind.on==='valve'?this.choose(pointById[d.p].items.filter(i=>i.type==='brake')).part:null)
  if(!this.breakdown(id,false,{part,car:d.car,train:d.train,defect:d}))d.left=120
 },
 // ---- Laps on the trains: wear, and what a worn part does with a train.
 upkeepLap(t){
  const care=this.plant.care.trains[t.id],add=(l,i,x)=>{l[i]=Math.min(1,l[i]+x)}
  for(let r=0;r<CARS;r++){const kg=this.rowKg(t,r)/280;add(care.w,r,(.7+.5*mix(r+t.id*13))*(.6+.4*kg)/2600);add(care.c,r,(.7+.5*mix(r*5+t.id*7))/5200)}
  for(let k=0;k<CARS*SEATS;k++)add(care.b,k,(.7+.5*mix(k*3+t.id))/(t.seats[k].p?4200:9000))
  if(!this.wrench)return
  for(const d of this.defects){
   if(d.done||d.train!==t.id)continue
   d.laps++;const f=d.kind.f,q=d.kind.seat
   if(q&&!t.seats.some(x=>x.leak||x.loose||x.stuck)){
    if(q==='contact'){for(let i=0;i<SEATS;i++)if(!t.seats[d.car*SEATS+i].out)t.seats[d.car*SEATS+i].stuck={desk:this.choose([1,2,null]),tries:0,row:true}}
    else{const x=t.seats[d.car];if(!x.out&&(q==='leak'||x.p))x[q]=q==='stuck'?{desk:this.choose([1,1,2,null]),tries:0}:{seen:0}}
   }
   if(['prox','flapProx','chassisProx'].includes(f)&&this.opened&&this.random()<.6&&!this.fault(f))this.breakdown(f,false,{car:d.car,train:t.id,defect:d})
   if(f==='slow'){
    d.level=Math.min(3,d.level+.22)
    if(d.level>.8&&!d.heard){d.heard=true;feed(this,'Train '+(t.id+1)+' came in loud: something rattles around row '+(d.car+1)+'.',{who:'Exit'})}
    if(d.level>1.8&&this.opened&&!d.later&&!this.fault('slow'))this.raise(d)
   }
  }
 },
 // The second technician had a look at the platform (visits.js): written up,
 // the repair itself is the player's.
 writeUp(q){
  if(!this.wrench)return
  const d=q.kind==='wheel'?this.defects.find(d=>!d.done&&d.train===q.train&&d.kind.on==='wheel'&&d.car===q.r):this.seatDefect(q.train,q.k);if(!d||d.found)return
  d.found=true;logService(this,'Written up · '+this.defectName(d))
 },
 // ---- Their own lock, and the call to the booth before it.
 get isolated(){return ['room','booth'].some(at=>this.lockedOut(this.me,at))},
 // Nothing moves, and has not for a moment.
 get quiet(){return this.still&&!this.run&&(this.stillFor>1||!this.supply.main)&&!(this.role==='maintenance'&&this.toLetOff)},
 get isolateWhy(){return this.isolated?null:'Your own lock has to be on a LOCKOUT switch first: '+(this.hands?'in the booth or in the electrical room.':'in the electrical room.')},
 // What to say to the booth: asked for by a repair, or by choice (soft), to
 // walk where trains run.
 get keyOffer(){
  if(!this.wrench||this.hands||this.evac)return null
  if(this.wantStop)return !this.quiet?{do:'wait',label:'The booth stops the ride'}:this.needsLock||this.isolated||this.lockBusy('room',this.me)?null:{do:'give',label:'Call the booth: the track is clear',soft:!((this.lockout.room.hungAt??-1)>this.stopAt)}
  return !this.isolated&&this.opened&&!this.shutdown&&(this.run||!this.quiet)?{do:'ask',label:'Call the booth: stop the ride',soft:!this.needsLock}:null
 },
 doKey(){
  const q=this.keyOffer;if(!q||q.do==='wait')return false
  this.event('phone')
  if(q.do==='give'){this.wantStop=false;this.gateNote();radio(this,'Maintenance','Superman, everybody is off the track and my lock is off. She is yours again.');radio(this,'Booth','Thank you. I start her up.');return true}
  this.wantStop=true;this.stopAt=this.time;radio(this,'Maintenance','Superman, I have to go to the track. Can you stop the ride for me, please?');radio(this,'Booth','I stop the ride. Give me a moment until every train stands.');return true
 },
 // A switch on a seat or its row is put right at the platform.
 get seatWork(){return this.wrench?this.activeFaults.find(f=>f.own&&f.err==='train'&&!f.note&&f.needsTech)??null:null},
 // The player stands where trains run.
 get techOut(){return !!this.wrench&&(outThere(this.mech)||this.inField())},
 // The way to a place, or why not.
 goWhy(zone){
  for(const id of wayTo(zone)){const why=this.lockWhy(gateById[id]);if(why)return why}
  return restricted.has(zone)&&!this.mayEnter(this.me)?'Trains can run out there. '+this.isolateWhy:null
 },
 inBay(n){return this.trains[n].phase==='storage'},
 // Whether the hands can get at an item at all, or why not.
 reachWhy(p,item=this.nextItem(p)){
  const c=item&&doorOf(p,item);if(c&&!this.cabDoors[c])return this.supply[c]&&c!=='plc'?'It is behind the '+cabinets.find(q=>q.id===c).text+' door, and that opens only with its disconnect OFF.':'Open the door of the '+cabinets.find(q=>q.id===c).text+' first (C).'
  if(p.train!=null){
   const t=this.trains[p.train],seat=p.id.endsWith('b');if(this.inBay(p.train))return null
   if(t.phase!=='station'||!seat&&!p.id.endsWith('c'))return 'Train '+(p.train+1)+' has to stand in the storage shed for this.'
   return t.v||this.sequence||this.arrival?'Wait until the train and its seats stand still.':seat&&(t.tilt>.01||this.floor<.99)?'The seats have to be down and the floor up for this.':null
  }
  if(this.gated(p)&&!this.isolated)return this.isolateWhy
  return null
 },
 inReach(p,item){
  const o=this.mech,q=placeOf(this,p,item),y=o.y??P,d=Math.hypot(o.x-q.x,o.z-q.z);if(d>2.9)return null
  if(p.train!=null){
   if(this.inBay(p.train)){const low=item.type==='harness'||item.type==='nose';return d<(p.id.endsWith('g')?1.86:item.type==='harness'?1.62:1.42)&&Math.abs(y-(low?shop.floor:shop.deck))<.3?d:null}
   return ['harness','cpin','cvalve'].includes(item.type)&&this.trains[p.train].phase==='station'&&Math.abs(y-P)<.3&&d<(item.type==='harness'?1.42:2.1)?d:null
  }
  const z=p.zone,r=z==='room'?doorOf(p,item)?1.42:1.05:['ground','pit','lift'].includes(z)?2.7:['top','transfer','svc'].includes(z)?2.4:2.05
  return d<r&&Math.abs(y-(standAt(this,p,item).y??P))<(z==='lift'||z==='top'?1.7:.7)?d:null
 },
 apart(p){return p.train!=null&&!['storage','station'].includes(this.trains[p.train].phase)},
 // Riders still sit on the train that a defect has stopped.
 ridersWait(d){return this.stranded.length>0&&this.activeFaults.some(f=>f.defect===d&&f.major)},
 giveVerdict(f){radio(this,'Maintenance','Superman, '+f.say+(this.stranded.length?' The riders have to come off the train, then I can start.':''))},
 // A fault that maintenance has put right (faults.js too).
 clearFault(f,work=f.work??f.why){
  f.needsTech=false;f.here=false;f.cause=()=>false;f.done?.(this)
  logService(this,f.text+' · cleared after '+Math.ceil(this.time-(f.callAt??this.time))+' s')
  radio(this,'Maintenance','Superman, '+f.text.toLowerCase()+': '+(work?lower(work):'fixed.')+(this.alarms.includes(f.text)?' Acknowledge it':' It is reset')+(this.run?'.':' and restart when ready.'))
  this.record('MAINTENANCE CLEAR · '+f.text)
 },
 // ---- For the hints: how to get to the track, and what is left to put back.
 accessHint(why,after){
  if(!this.isolated){
   if(!this.quiet&&!this.evac&&this.still&&this.toLetOff)return {title:'Wait',text:why+' The riders in the station get off first: with your lock on, their harnesses have no power.',go:'room'}
   if(!this.quiet&&!this.evac)return this.hands?{title:'Stop the ride',text:why+' RIDE STOP, then wait until every train stands.',go:'booth'}:this.wantStop||!this.run?{title:'Wait',text:why+' The booth stops the ride. Nobody goes out before every train stands.',go:'room'}:{title:'Stop the ride',text:why+' Trains are still moving. Call the booth: the ride has to stop.',go:'room'}
   return {title:'Lock out',text:why+' Before hands go near the track: LOCKOUT switch OFF, hasp, your own padlock, its key in your pocket.',go:this.hands?'booth':'room'}
  }
  if(this.openDefects.some(d=>this.ridersWait(d)))return {title:'Riders first',text:why+' The crew brings the riders down. The repair starts once the last one is off the track.',go:null}
  return after
 },
 get lockUp(){return this.gatesLeft.length?{title:'Lock up',text:'Still open: '+this.gatesLeft.map(g=>g.short).join(', ')+'. Shut and lock it on your way back.',go:'station'}:null},
 get sheetHint(){return this.lockUp??(this.isolated||!this.lockRest('room')?{title:'Take your lock off',text:'The sheet is full. Your padlock and the hasp off the LOCKOUT switch in the electrical room, the switch ON.',go:'room'}:null)},
 get homeHint(){
  if(this.evac&&!this.evac.clear||this.shutdown)return null
  if(this.lockUp)return this.lockUp
  const at=['room','booth'].find(k=>this.lockBusy(k,this.me));if(at)return {title:'Take your lock off',text:(at==='room'&&!(this.repairs.at(-1)?.at>(this.lockout.room.hungAt??-1))?'Your lock is on, so the gates to the track open for you. ':'')+'When nothing is left to do out there: padlock and hasp off, LOCKOUT switch ON.',go:at}
  const dark=(!this.opening?.full||this.opening.power||this.opened)&&cabinets.find(c=>!this.supply[c.id]);if(dark)return {title:'Cabinet back on',text:'The '+dark.text+' is still OFF. Door shut, then its disconnect ON.',go:'room'}
  // Asked for the ride to stand, and no lock on yet.
  if(this.wantStop&&!(this.lockout.room.hungAt>this.stopAt))return this.quiet?{title:'The ride stands for you',text:'Your own padlock on the LOCKOUT switch first, then the gates to the track open. No need for it any more? Call the booth.',go:'room'}:{title:'The booth stops the ride',text:'The riders in the station get off and every train comes home first.',go:null}
  if(this.wantStop)return {title:'Call the booth',text:'The booth still waits for you: tell them the track is clear, then the ride can start again.',go:null}
  return null
 }
})
