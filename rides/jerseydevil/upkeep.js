// Maintenance on Jersey Devil Coaster by the player's own hands: the morning
// sheet, looking for what is behind a fault, the repairs step by step, the
// PROSAFE KEY and their own lock before hands go anywhere near the track, and
// what happens to a ride somebody has signed off without looking. DOM-free;
// mixed into the ride like platform.js.
//
// Two roles work like this: 'maintenance' (s.fitter is the player, the simulated
// operator runs the panel) and the operator who does both (s.hands, s.op is the
// player). Everybody else's shift knows nothing of it: there maintenance is
// simulated and works by the clock (faults.js).
//
// The work itself is engine/repair.js; what can be wrong and how it is put right
// is defects.js. Here is what only this ride has: its PROSAFE KEY, its places and
// what a worn part does with its trains. Who may do what, the order of it and how
// long anything takes are estimates (REALISM.md).
import {radio,feed} from '../../engine/messages.js'
import {makeUpkeep,together,mix,openFrom} from '../../engine/repair.js'
import {doorOf,kinds,kindById,points,pointById,placeOf,standAt,suspects,zones,restricted,parts,partIds,binOf,shop} from './defects.js'
import {logService,repair} from './machinery.js'
import {CARS,P} from './track.js'
import {strips,stripLevel,tableLane} from './outside.js'
import {parkBack} from './manual.js'
import {station,stepWalk} from './platform.js'
import {cabinets} from './power.js'
import {gates,gateById} from './fences.js'
import {wayTo} from './gates.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const newCare=saved=>({trains:[0,1,2,3].map(n=>Object.fromEntries(['w','b'].map(k=>[k,Array.from({length:CARS},(_,i)=>clamp(Number(saved?.trains?.[n]?.[k]?.[i])||0,0,1))])))})
export const newOpen=openFrom(kindById,pointById)
const hasPart=(type,part)=>points.some(p=>p.items.some(i=>i.type===type&&i.part===part))
// Wheels and lap bars wear car by car.
const wears={wheel:'w',bar:'b'}
const core=makeUpkeep({
 name:'Jersey Devil',points,pointById,zones,restricted,kinds,kindById,parts,partIds,binOf,placeOf,standAt,doorOf,suspects,cabinets,gates,gateById,P,stepWalk,
 log:(s,text)=>logService(s,text),stores:{x:shop.stores.x,z:shop.stores.z,y:shop.floor,name:'the storage building'},bay:{to:'its bay',in:'in its bay'},
 console:{...station.console,y:station.booth.floor,heading:0},seatType:'bar',selfClearing:new Set(['driveComm','estopChain','power']),byTrain:new Set(['slow','prox']),
 sheetFull:'The morning sheet is full. Your lock off the LOCKOUT, the PROSAFE KEY back to the booth.',
 fresh:()=>({keyMine:false,wantKey:false}),
 begin(s,hands,morning){if(morning){s.keyMine=true;if(hands)for(const l of s.lockout.room.locks)l.who='op'}},
 wearOf:(care,p,i)=>wears[i.type]?care.trains[p.train][wears[i.type]][i.car]:0,
 partOf:d=>wears[d.kind.on]?', car '+(d.car+1):'',
 // Which part of the ride a fault's cause sits on, when the fault says so.
 pinDown(f,k){
  const home=k.on==='valve'&&f.part?points.find(p=>p.items.some(i=>i.id==='br:'+f.part))?.id:null
  return {...f.id==='prox'?{train:f.train,car:f.seat}:{},...home?{p:home,item:home==='final'?'valveF':'valveB'}:{}}
 },
 trainHint:(s,f,next)=>f.id==='slow'?{title:'Train '+(f.train+1)+' is slow',text:'Its wheels need a look. Take it off (Trains) and spin every wheel in its bay.',go:next?.id}:null,
 mended(s,d){
  const key=wears[d.kind.on];if(key)s.plant.care.trains[d.train][key][d.car]*=.15
  if(d.kind.on==='bar'){const x=s.trains[d.train].seats[d.car];if(!x.p)Object.assign(x,{out:false,outUntil:null,leak:null,stuck:null})}
 }
})
export const installUpkeep=core.install,startUpkeep=core.start
export const upkeepMethods=together(core.methods,{
 canBe(k,f){
  if(k.on==='sensor'||k.on==='tire'||k.on==='brake'&&!k.on2)return hasPart(k.on,f.part)
  if(k.on==='valve')return ['block','final'].some(id=>pointById[id].items.some(i=>i.id==='br:'+f.part))
  return true
 },
 // One that nobody has found makes itself known.
 raise(d){
  const id=d.kind.f;d.left=1e9
  if(id==='slow'){this.addFault({id:'slow',text:'COURSE TIME HIGH · TRAIN '+(d.train+1),stop:false,needsTech:true,train:d.train,key:false,fix:[30,50],work:'The train is checked.',defect:d});return}
  const part=d.part??(d.kind.on==='valve'?this.choose(pointById[d.p].items.filter(i=>i.type==='brake')).part:null)
  if(!this.breakdown(id,{part,side:d.side,defect:d}))d.left=120
 },
 // ---- Laps on the trains: wear, and what a worn part does with a train.
 upkeepLap(t){
  const care=this.plant.care.trains[t.id];for(let k=0;k<CARS;k++){const m=(t.seats[k].p?.kg??0)/70;care.w[k]=Math.min(1,care.w[k]+(.7+.5*mix(k+t.id*13))*(.6+.4*m)/2600);care.b[k]=Math.min(1,care.b[k]+(.7+.5*mix(k*3+t.id))/4200)}
  if(!this.wrench)return
  for(const d of this.defects){
   if(d.done||d.train!==t.id)continue
   d.laps++;const x=t.seats[d.car]
   if(d.kind.seat&&!x.out&&(d.kind.seat==='leak'||x.p)){x[d.kind.seat]??={seen:0}}
   if(d.kind.f==='prox'&&this.opened&&this.random()<.6&&!this.fault('prox'))this.breakdown('prox',{seat:d.car,train:t.id,defect:d})
   if(d.kind.f==='slow'){
    d.level=Math.min(3,d.level+.22)
    if(d.level>.8&&!d.heard){d.heard=true;feed(this,'Train '+(t.id+1)+' came in loud: something rattles around car '+(d.car+1)+'.',{who:'Unload'})}
    if(d.level>1.8&&this.opened&&!d.later&&!this.fault('slow'))this.raise(d)
   }
  }
 },
 // ---- The key and the lock.
 get isolated(){return this.keyMine&&['room','booth'].some(at=>this.lockedOut(this.me,at))},
 get isolateWhy(){return !this.keyMine?'The PROSAFE KEY has to be with you first. '+(this.hands?'Turn it OFF on the panel and take it.':'Ask for it at the booth.'):!this.isolated?'Your own lock has to be on a LOCKOUT first: '+(this.hands?'on the panel or in the power room.':'in the power room.'):null},
 get atKey(){const o=this.mech,near=(q,r)=>Math.hypot(o.x-q.x,o.z-q.z)<r&&Math.abs((o.y??P)-station.booth.floor)<.4;return this.hands?near(station.console,.75)||near(zones.booth.stand,.7):near(zones.booth.stand,1.05)},
 get keyOffer(){
  if(!this.wrench||!this.atKey)return null
  if(this.keyMine)return this.keyIn?null:{do:'give',label:'Put the PROSAFE KEY back in the panel'}
  if(this.keyAway)return null
  if(!this.desk.prosafe)return this.still?{do:'take',label:'Take the PROSAFE KEY'}:null
  if(this.role==='maintenance')return this.wantKey?{do:'wait',label:'The operator stops the ride and turns the key OFF'}:{do:'ask',label:'Ask the operator for the PROSAFE KEY'}
  return null
 },
 doKey(){
  const q=this.keyOffer;if(!q)return false
  if(q.do==='give'){
   if(this.isolated||this.lockBusy('room',this.me)){this.tell('Your lock is still on the LOCKOUT in the power room. Take it off before you hand the key back.');return false}
   this.keyMine=this.keyAway=false;this.event('keyIn');this.gateNote();if(this.role==='maintenance')radio(this,'Maintenance','Jersey Devil, everybody is off the track and my lock is off. Here is your PROSAFE KEY.');return true
  }
  if(q.do==='take'){this.keyMine=this.keyAway=true;this.wantKey=false;this.event('keyOut');return true}
  if(q.do==='ask'){this.wantKey=true;radio(this,'Maintenance','Jersey Devil, I have to go to the track. Can I have the PROSAFE KEY, please?');radio(this,'Booth',this.run?'I stop the ride. Give me a moment until every train stands.':'Coming out.');return true}
  return false
 },
 // A switch on a lap bar is put right at the platform: the station stands for it.
 get seatWork(){return this.wrench?this.activeFaults.find(f=>f.own&&f.id==='prox'&&f.needsTech)??null:null},
 // The player stands where trains run.
 get techOut(){
  if(!this.wrench)return false
  const o=this.mech,y=o.y??P;if(this.inField(o))return true
  if(o.x<tableLane.x1-.5&&o.x>tableLane.x0-.6&&Math.abs(y-tableLane.y)<.3)return true
  if(Math.hypot(o.x-zones.motor.stand.x,o.z-zones.motor.stand.z)<1.9&&y<1)return true
  return (o.x>station.front+.2||y>P+.4||o.z<-9)&&strips.some(q=>{const h=stripLevel(q,o.x,o.z);return h!=null&&Math.abs(h-y)<.6})
 },
 // The way to a place, or why not.
 goWhy(zone){return (restricted.has(zone)&&!this.mayEnter())||!this.keyMine&&wayTo(zone).some(id=>gateById[id].lock==='prosafe')?this.role==='maintenance'?'The gates to the track open with the PROSAFE KEY. Get it at the booth first.':'Trains can run out there. PROSAFE KEY to OFF and take it with you.':null},
 inBay(n){const t=this.trains[n];return !!t.stored&&t.back>=parkBack-.001},
 // Whether the hands can get at an item at all, or why not.
 reachWhy(p,item=this.nextItem(p)){
  const c=item&&doorOf(p,item);if(c&&!this.cabDoors[c])return this.supply[c]&&c!=='plc'?'It is behind the '+cabinets.find(q=>q.id===c).text+' door, and that opens only with its disconnect OFF.':'Open the door of the '+cabinets.find(q=>q.id===c).text+' first (C).'
  if(p.train!=null){const t=this.trains[p.train];if(this.inBay(p.train))return null;return !p.id.endsWith('b')||t.phase!=='station'?'Train '+(p.train+1)+' has to stand in its bay for this.':this.stationOn||t.v?'STATION STOP first: nobody works on a train that can roll.':null}
  if((p.id==='track'||restricted.has(p.zone))&&!this.isolated&&!(p.id==='track'&&!this.run&&this.still))return this.isolateWhy
  return null
 },
 inReach(p,item){
  const o=this.mech,q=placeOf(this,p,item),y=o.y??P,d=Math.hypot(o.x-q.x,o.z-q.z)
  if(p.train!=null)return d<1.42&&(this.inBay(p.train)?Math.abs(y-shop.deck)<.25:Math.abs(y-P)<.3)?d:null
  const r=p.zone==='room'?doorOf(p,item)?1.42:1.05:item.type==='rack'||item.type==='treads'||item.type==='handrail'||item.type==='net'||p.zone==='ground'?2.7:p.zone==='motor'?2.3:p.zone==='top'?2.4:1.95
  return d<r&&Math.abs(y+1-q.y)<1.95&&(p.zone!=='room'||y<1)&&(p.zone!=='station'||y>1.5)?d:null
 },
 // A train in storage behind the table has nothing to look at yet.
 apart(p){return p.train!=null&&this.trains[p.train].lane===0&&this.trains[p.train].phase!=='station'},
 // Riders still sit on the train that a defect has stopped.
 ridersWait(d){return this.activeFaults.some(f=>f.defect===d&&f.major)&&this.trains.some(t=>this.activeFaults.some(f=>f.major&&f.train===t.id)&&this.riding(t))},
 giveVerdict(f){const t=this.trains[f.train];radio(this,'Maintenance','Jersey Devil, this is not a quick one. '+f.verdict0+(this.riding(t)?' Get your '+this.riding(t)+' riders off, then I can start.':''))},
 // A fault that maintenance has put right (faults.js too).
 clearFault(f,work=f.work){
  f.needsTech=false;f.here=false;f.cause=()=>false;f.done?.(this);repair(this,f)
  if(f.key&&!f.own&&!this.activeFaults.some(q=>q.key&&q.needsTech&&q.fixAt!=null)&&this.keyAway&&!this.keyMine){this.keyAway=false;this.event('keyIn')}
  radio(this,'Maintenance','Jersey Devil, '+f.text.toLowerCase()+': '+work[0].toLowerCase()+work.slice(1)+(f.key&&!f.own?' The key is back at the booth.':'')+(this.alarms.includes(f.text)?' ACKNOWLEDGE when you are ready.':''))
  this.record('MAINTENANCE CLEAR · '+f.text)
 },
 // ---- For the hints: how to get to the track, and what is left to put back.
 accessHint(why,after){return !this.keyMine?{title:'Get the PROSAFE KEY',text:why+' '+(this.hands?(this.desk.prosafe?'Turn the PROSAFE KEY OFF (J), then take it with you.':'Take the key out of the panel.'):this.wantKey?'The operator stops the ride and turns the key OFF. Wait at the booth and take it.':'Go to the booth and ask for it.'),go:'booth'}:!this.isolated?{title:'Lock out',text:why+' Before hands go near the track: LOCKOUT OFF, hasp, your own padlock, its key in your pocket.',go:this.hands?'booth':'room'}:after},
 get sheetHint(){
  if(this.isolated||!this.lockRest('room'))return {title:'Take your lock off',text:'The sheet is full. Your padlock and the hasp off the LOCKOUT in the power room, the switch ON.',go:'room'}
  return this.keyMine?{title:'PROSAFE KEY back',text:'Bring the key back to the booth.',go:'booth'}:null
 },
 get homeHint(){
  if(this.keyMine&&(this.isolated||this.lockBusy('room',this.me)))return {title:'Take your lock off',text:'Nothing is left to do out there. Padlock and hasp off, LOCKOUT ON.',go:this.hands&&this.lockedOut('op')?'booth':'room'}
  if(this.keyMine&&this.gatesLeft.length)return {title:'Lock up',text:'Still open: '+this.gatesLeft.map(g=>g.short).join(', ')+'. Shut and lock it on your way back.',go:'booth'}
  if(this.keyMine&&this.keyIn)return {title:'Lock up',text:'The PROSAFE KEY is in the '+gateById[this.keyIn].short+'. Shut it, lock it, take the key out and bring it back to the booth.',go:'booth'}
  const dark=(!this.opening?.full||this.opening.power||this.opened)&&!this.shutdown&&cabinets.find(c=>!this.supply[c.id]);if(dark)return {title:'Cabinet back on',text:'The '+dark.text+' is still OFF. Door shut, then its disconnect ON.',go:'room'}
  if(this.keyMine)return {title:'PROSAFE KEY back',text:'Bring the key back to the booth, then the ride can start again.',go:'booth'}
  return null
 }
})
