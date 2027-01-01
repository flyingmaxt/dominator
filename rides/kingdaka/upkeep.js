// Maintenance on Kingda Ka by the player's own hands: the morning sheet, looking
// for what is behind a fault, the repairs step by step, their own lock on a
// LOCKOUT switch before hands go anywhere near the track, and the hoist up the
// tower. DOM-free; mixed into the ride like platform.js.
//
// Two roles work like this: 'maintenance' (s.fitter is the player, the simulated
// operator runs the panel) and the operator who does both (s.hands, s.op is the
// player). Everybody else's shift knows nothing of it: there maintenance is
// simulated and works by the clock (faults.js). With the player as maintenance
// whoever is still simulated is the second technician.
//
// The work itself is engine/repair.js; what can be wrong and how it is put right
// is defects.js. Here is what only this ride has: no trapped key, but a call to
// the booth that the ride has to stand, its places, and what a worn part does
// with its trains and seats. Who may do what, the order of it and how long
// anything takes are estimates (REALISM.md).
import {radio,feed} from '../../engine/messages.js'
import {makeUpkeep,together,mix} from '../../engine/repair.js'
import {doorOf,kinds,kindById,points,pointById,placeOf,standAt,suspects,zones,restricted,parts,partIds,binOf,carText,seatName} from './defects.js'
import {logService} from './service.js'
import {CARS,SEATS,SEATCOUNT,P} from './track.js'
import {station} from './layout.js'
import {stepWalk} from './platform.js'
import {cabinets,shop,bay,hoist,deckTop,crest} from './outside.js'
import {gates,gateById} from './fences.js'
import {wayTo} from './gates.js'
import {outThere,inCar} from './roam.js'

const hasPart=(type,part)=>points.some(p=>p.items.some(i=>i.type===type&&i.part===part))
// What wears, and where it is kept (service.js).
const wears={wheel:'w',restraint:'b'}
const lower=t=>t[0].toLowerCase()+t.slice(1)
const core=makeUpkeep({
 name:'Kingda Ka',points,pointById,zones,restricted,kinds,kindById,parts,partIds,binOf,placeOf,standAt,doorOf,suspects,cabinets,gates,gateById,P,stepWalk,carText,
 log:logService,stores:{x:shop.stores.x,z:shop.stores.z,y:shop.stores.y,name:'the workshop beside the storage tracks'},bay:{to:'the storage tracks',in:'on a storage track'},
 console:{x:station.console.x,y:station.booth.floor,z:station.console.z,heading:station.console.face},seatType:'restraint',selfClearing:new Set(['estopChain','power']),byTrain:new Set(['slow','prox']),
 // On the platform, but where the trains run.
 lockedIds:new Set(['trackR','trackL']),
 sheetFull:'The morning sheet is full. Your lock off the LOCKOUT switch, then the cabinets can go on.',
 fresh:()=>({wantStop:false}),
 begin(s,hands,morning){if(morning&&hands)for(const l of s.lockout.room.locks)l.who='op'},
 wearOf:(care,p,i)=>wears[i.type]&&i.car!=null?care.trains[p.train][wears[i.type]][i.car]:0,
 partOf:d=>d.car==null?'':d.kind.on==='restraint'?', '+seatName(d.car):', car '+(d.car+1),
 pinDown:f=>f.train!=null?{train:f.train,car:f.car??f.seat}:{},
 trainHint:(s,f,next)=>f.id==='slow'?{title:'Train '+(f.train+1)+' is slow',text:'Its wheels need a look. Take it off (Trains) and spin every wheel on the storage track.',go:next?.id}:null,
 mended(s,d){
  const k=wears[d.kind.on],l=k&&s.plant.care.trains[d.train][k];if(l)l[d.car]*=.15
  if(d.kind.on==='restraint'){const x=s.trains[d.train].seats[d.car];if(!x.p)Object.assign(x,{out:false,outUntil:null,leak:null,latch:null,stuck:null})}
  if(d.kind.f==='gate')s.gremlins.gate=null
 }
})
export const installUpkeep=s=>{core.install(s);s.hoist={y:hoist.low,to:hoist.low,v:0}}
export const startUpkeep=core.start
// The hoist's stops, from below.
export const hoistStops=[{y:hoist.low,name:'the ground'},{y:deckTop.y,name:'the platform at 126 m'},{y:crest.y,name:'the top of the track'}]
export const upkeepMethods=together(core.methods,{
 // The name the simulated one's padlock goes by.
 get techId(){return this.wrench?'second':'maintenance'},
 canBe(k,f){return ['sensor','tire','gate'].includes(k.on)?hasPart(k.on,f.part):true},
 // One that nobody has found makes itself known.
 raise(d){
  const id=d.kind.f;d.left=1e9
  if(id==='slow'){this.addFault({id:'slow',text:'COURSE TIME HIGH · TRAIN '+(d.train+1),stop:false,note:true,err:'train',needsTech:true,train:d.train,at:'seat',work:'The train is checked.',defect:d});return}
  if(!this.breakdown(id,{part:d.part,seat:d.car,train:d.train,defect:d}))d.left=120
 },
 // ---- Laps on the trains: wear, and what a worn part does with a train.
 upkeepLap(t){
  const care=this.plant.care.trains[t.id],add=(l,i,x)=>{l[i]=Math.min(1,l[i]+x)}
  for(let c=0;c<CARS;c++){let n=0;for(let i=0;i<4;i++)if(t.seats[c*4+i]?.p)n++;add(care.w,c,(.7+.5*mix(c+t.id*13))*(.6+.1*n)/1700)}
  for(let k=0;k<SEATCOUNT;k++)add(care.b,k,(.7+.5*mix(k*3+t.id))/(t.seats[k].p?3600:8000))
  if(!this.wrench)return
  for(const d of this.defects){
   if(d.done||d.train!==t.id)continue
   d.laps++;const f=d.kind.f,q=d.kind.seat
   if(q&&!t.seats.some(x=>x.leak||x.latch||x.stuck)){const x=t.seats[d.car];if(!x.out)x[q]={seen:0}}
   if(f==='prox'&&this.opened&&this.random()<.6&&!this.fault(f))this.breakdown(f,{seat:d.car,train:t.id,defect:d})
   if(f==='slow'){
    d.level=Math.min(3,d.level+.22)
    if(d.level>.8&&!d.heard){d.heard=true;feed(this,'Train '+(t.id+1)+' came in loud: something rattles around car '+(d.car+1)+'.',{who:t.side>0?'Right station':'Left station'})}
    if(d.level>1.8&&this.opened&&!d.later&&!this.fault('slow'))this.raise(d)
   }
  }
 },
 // ---- Their own lock, and the call to the booth before it.
 get isolated(){return ['room','booth'].some(at=>this.lockedOut(this.me,at))},
 // Nothing moves, and has not for a moment.
 get quiet(){return this.still&&!this.run&&(this.stillFor>1||!this.supply.main)&&!(this.role==='maintenance'&&this.toLetOff)},
 // Riders still on a train in the station, on their way off.
 get toLetOff(){return this.trains.some(t=>t.phase==='dock'&&t.seats.some(x=>x.p))},
 get isolateWhy(){return this.isolated?null:'Your own lock has to be on a LOCKOUT switch first: '+(this.hands?'in the booth or in the electrical room.':'in the electrical room.')},
 // The ride stands for maintenance or the weather, and for more than a moment.
 get allOff(){return !!this.weatherHold||!this.run&&!this.stopping&&this.opened&&(!!this.wantStop||!!this.wrench&&this.activeFaults.some(f=>f.own&&f.needsTech&&!f.note))},
 // What to say to the booth: asked for by a repair, or by choice (soft), to
 // walk where trains run.
 get keyOffer(){
  if(!this.wrench||this.hands)return null
  if(this.wantStop)return !this.quiet?{do:'wait',label:'The booth stops the ride'}:this.needsLock||this.isolated||this.lockBusy('room',this.me)?null:{do:'give',label:'Call the booth: the track is clear',soft:!((this.lockout.room.hungAt??-1)>this.stopAt)}
  return !this.isolated&&this.opened&&!this.shutdown&&(this.run||!this.quiet)?{do:'ask',label:'Call the booth: stop the ride',soft:!this.needsLock}:null
 },
 doKey(){
  const q=this.keyOffer;if(!q||q.do==='wait')return false
  this.event('phone')
  if(q.do==='give'){this.wantStop=false;this.gateNote();radio(this,'Maintenance','Kingda Ka, everybody is off the track and my lock is off. She is yours again.');radio(this,'Booth','Thank you. I start her up.');return true}
  this.wantStop=true;this.stopAt=this.time;radio(this,'Maintenance','Kingda Ka, I have to go to the track. Can you stop the ride for me, please?');radio(this,'Booth','I stop the ride. Give me a moment until every train stands.');return true
 },
 // A switch on a seat is put right at the platform.
 get seatWork(){return this.wrench?this.activeFaults.find(f=>f.own&&f.id==='prox'&&f.needsTech)??null:null},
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
   const t=this.trains[p.train];if(this.inBay(p.train))return null
   return t.phase!=='dock'||!p.id.endsWith('b')?'Train '+(p.train+1)+' has to stand on a storage track for this.':t.v?'Wait until the train stands still.':null
  }
  if(this.gated(p)&&!this.isolated)return this.isolateWhy
  return null
 },
 inReach(p,item){
  const o=this.mech,q=placeOf(this,p,item),y=o.y??P,d=Math.hypot(o.x-q.x,o.z-q.z);if(d>2.9)return null
  if(p.train!=null){
   if(this.inBay(p.train))return d<(item.type==='restraint'?2.1:item.type==='nose'?2.3:1.9)&&Math.abs(y-bay.y)<.3?d:null
   return item.type==='restraint'&&this.trains[p.train].phase==='dock'&&Math.abs(y-P)<.3&&d<2?d:null
  }
  const z=p.zone,r=z==='room'?doorOf(p,item)?1.42:1.05:['tower','ground','top'].includes(z)?2.7:['transfer','rear','front'].includes(z)?2.5:2.05
  return d<r&&Math.abs(y-(standAt(this,p,item).y??P))<.7?d:null
 },
 apart(p){return p.train!=null&&!['storage','dock'].includes(this.trains[p.train].phase)},
 // Riders still sit on the train that a defect has stopped.
 ridersWait(){return false},
 giveVerdict(f){radio(this,'Maintenance','Kingda Ka, '+f.say)},
 // A fault that maintenance has put right (faults.js too).
 clearFault(f,work=f.work){
  f.needsTech=false;f.here=false
  logService(this,f.text+' · cleared after '+Math.ceil(this.time-(f.callAt??this.time))+' s')
  radio(this,'Maintenance','Kingda Ka, '+f.text.toLowerCase()+': '+(work?lower(work):'fixed.')+(f.note?'':' E-STOP RESET clears it'+(this.run?'.':', then start.')))
  this.record('MAINTENANCE CLEAR · '+f.text);if(f.note)f.active=false
 },
 // ---- The hoist in the tower's mast.
 get inHoist(){return !!this.wrench&&inCar(this)},
 // Where its buttons can take the player from here: up and down.
 get hoistOffer(){
  if(!this.wrench||this.hoist.v)return null
  const at=hoistStops.findIndex(q=>Math.abs(q.y-this.hoist.y)<.01),o=this.mech
  if(this.inHoist)return {up:hoistStops[at+1]??null,down:hoistStops[at-1]??null}
  // Called from a landing it is not at.
  const i=hoistStops.findIndex(q=>Math.abs(q.y-(o.y??P))<.4);return i>=0&&i!==at&&Math.hypot(o.x-hoist.x,o.z-hoist.z)<2.2?{call:hoistStops[i]}:null
 },
 rideHoist(dir){
  const q=this.hoistOffer,to=q?.call??(dir>0?q?.up:q?.down);if(!to)return false
  if(!this.supply.main){this.tell('The hoist has no power: the main disconnect is OFF.');return false}
  this.hoist.to=to.y;this.event('hoist');return true
 },
 hoistStep(dt){
  const h=this.hoist;if(Math.abs(h.to-h.y)<1e-6&&!h.v)return
  const left=h.to-h.y,go=Math.sign(left)*Math.min(hoist.speed,Math.sqrt(2*1.4*Math.abs(left))+.03),rider=this.inHoist?this.mech:null
  h.v+=Math.max(-1.6*dt,Math.min(1.6*dt,go-h.v));const d=Math.abs(h.v*dt)>=Math.abs(left)?left:h.v*dt;h.y+=d
  if(Math.abs(h.to-h.y)<.004){h.y=h.to;h.v=0;this.event('hoistStop')}
  if(rider)rider.y=h.y
 },
 mechGo(zone,...rest){
  const why=core.methods.mechGo.call(this,zone,...rest);if(why)return why
  // Sent up or down at once: the car is where they left it.
  const o=this.mech;if(['top','tower'].includes(zone))Object.assign(this.hoist,{y:zone==='top'?crest.y:hoist.low,to:zone==='top'?crest.y:hoist.low,v:0});else if((o.y??0)<20&&this.hoist.y>hoist.low)Object.assign(this.hoist,{to:hoist.low})
  return null
 },
 // ---- For the hints: how to get to the track, and what is left to put back.
 accessHint(why,after){
  if(!this.isolated){
   if(!this.quiet&&this.still&&!this.run&&this.toLetOff)return {title:'Wait',text:why+' The riders in the station get off first: with your lock on, their lap bars have no power.',go:'room'}
   if(!this.quiet)return this.hands?{title:'Stop the ride',text:why+' RIDE STOP, then wait until every train stands.',go:'booth'}:this.wantStop||!this.run?{title:'Wait',text:why+' The booth stops the ride. Nobody goes out before every train stands.',go:'room'}:{title:'Stop the ride',text:why+' Trains are still moving. Call the booth: the ride has to stop.',go:'room'}
   return {title:'Lock out',text:why+' Before hands go near the track: LOCKOUT switch OFF, hasp, your own padlock, its key in your pocket.',go:this.hands?'booth':'room'}
  }
  return after
 },
 get lockUp(){return this.gatesLeft.length?{title:'Lock up',text:'Still open: '+this.gatesLeft.map(g=>g.short).join(', ')+'. Shut and lock it on your way back.',go:'station'}:null},
 get sheetHint(){return this.lockUp??(this.isolated||!this.lockRest('room')?{title:'Take your lock off',text:'The sheet is full. Your padlock and the hasp off the LOCKOUT switch in the electrical room, the switch ON.',go:'room'}:null)},
 get homeHint(){
  if(this.shutdown)return null
  if(this.lockUp)return this.lockUp
  const at=['room','booth'].find(k=>this.lockBusy(k,this.me));if(at)return {title:'Take your lock off',text:(at==='room'&&!(this.repairs.at(-1)?.at>(this.lockout.room.hungAt??-1))?'Your lock is on, so the gates to the track open for you. ':'')+'When nothing is left to do out there: padlock and hasp off, LOCKOUT switch ON.',go:at}
  const dark=(!this.opening?.full||this.opening.power||this.opened)&&cabinets.find(c=>!this.supply[c.id]);if(dark)return {title:'Cabinet back on',text:'The '+dark.text+' is still OFF. Door shut, then its disconnect ON.',go:'room'}
  // Asked for the ride to stand, and no lock on yet.
  if(this.wantStop&&!(this.lockout.room.hungAt>this.stopAt))return this.quiet?{title:'The ride stands for you',text:'Your own padlock on the LOCKOUT switch first, then the gates to the track open. No need for it any more? Call the booth.',go:'room'}:{title:'The booth stops the ride',text:'The riders in the station get off and every train comes home first.',go:null}
  if(this.wantStop)return {title:'Call the booth',text:'The booth still waits for you: tell them the track is clear, then the ride can start again.',go:null}
  return null
 }
})
