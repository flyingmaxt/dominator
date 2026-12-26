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
// What can be wrong and how it is put right is defects.js. Who may do what, the
// order of it and how long anything takes are estimates (REALISM.md).
import {radio,feed} from '../../engine/messages.js'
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
const frac=x=>x-Math.floor(x),mix=n=>frac(Math.sin(n*12.9898+4.1)*43758.5453)
// '[5-8] mm' as one reading: whole numbers, or as many decimals as asked for.
export const reading=(text,seed)=>{let i=0;return text.replace(/\[(-?[\d.]+)-(-?[\d.]+)(?::(\d))?\]/g,(_,a,b,d)=>{const v=+a+(b-a)*mix(seed+7.7*i++);return v.toFixed(+(d||0))})}
const hash=t=>{let h=7;for(const c of t)h=(h*31+c.charCodeAt(0))%100003;return h}
const seatKinds={stuck:kinds.filter(k=>k.seat==='stuck'),leak:kinds.filter(k=>k.seat==='leak')}
const selfClearing=new Set(['driveComm','estopChain','power'])
export const newCare=saved=>({trains:[0,1,2,3].map(n=>Object.fromEntries(['w','b'].map(k=>[k,Array.from({length:CARS},(_,i)=>clamp(Number(saved?.trains?.[n]?.[k]?.[i])||0,0,1))])))})
const openOf=l=>Array.isArray(l)?l.filter(q=>q&&kindById[q.id]&&pointById[q.p]?.items.some(i=>i.id===q.item)).slice(0,14).map(q=>({id:q.id,p:q.p,item:q.item,level:clamp(Number(q.level)||0,0,3)})):[]
export const newOpen=openOf

export function installUpkeep(s){
 Object.assign(s,{hands:false,fitter:{...zones.room.stand,stride:0},defects:[],sheet:{},carry:null,keyMine:false,wantKey:false,gripping:false,turning:0,turned:0,near:null,nearAt:-1,gauge:null,helper:null,repairs:[],missed:[],falseCalls:0,overTight:0,nDefect:0,spun:null})
}
// The shift begins: what the night and the day before have left behind.
export function startUpkeep(s,hands){
 s.hands=hands;const morning=!!s.opening?.full
 if(morning){s.keyMine=true;if(hands)for(const l of s.lockout.room.locks)l.who='op'}
 Object.assign(s.fitter,morning?zones.room.stand:zones.station.stand)
 s.startGates();for(const p of points)s.sheet[p.id]={reads:{},signed:!morning,by:morning?null:'the morning shift'}
 if(!s.faultRate)return
 for(const q of s.plant.open??[])s.addDefect(q.id,{p:q.p,item:q.item,level:q.level})
 const n=morning?Math.round(1.6+s.random()*1.8+Math.min(4,s.faultRate)*1.2):Math.round(s.random()*1.6+Math.min(3,s.faultRate)*.6)
 // In the morning at least one on a train and one on the track.
 for(let i=0,tries=0;i<n&&tries<60;tries++)if(s.addDefect(null,{train:morning?i===0?true:i===1?false:undefined:undefined}))i++
}
export const upkeepMethods={
 // The player does the maintenance themselves.
 get wrench(){return this.role==='maintenance'||this.hands},
 get mech(){return this.role==='maintenance'?this.fitter:this.op},
 get me(){return this.role==='maintenance'?'maintenance':'op'},
 // ---- What is wrong with the ride, known to anybody or not.
 addDefect(id=null,o={}){
  const fits=k=>k.w>0&&(o.train===undefined||(o.train===true)===['wheel','bar','dog','anti','fin','hitch','nose','flag','axle','paint'].includes(k.on))
  let k=id?kindById[id]:null
  if(!k){const l=kinds.filter(fits),all=l.reduce((n,q)=>n+q.w,0);let u=this.random()*all;k=l.find(q=>(u-=q.w)<0)??l[0]}
  let p=o.p?pointById[o.p]:null,item=p?.items.find(i=>i.id===o.item)
  if(!item){
   const l=points.filter(q=>(typeof o.train!=='number'||q.train===o.train)&&(!k.on2||q.id===k.on2)&&(q.train==null||this.trains[q.train].duty!=='off'||typeof o.train==='number')).flatMap(q=>q.items.filter(i=>i.type===k.on&&(!o.part||i.part===o.part)&&(o.car==null||i.car===o.car)).map(i=>[q,i]))
   if(!l.length)return null
   // The most worn car first.
   const care=this.plant.care,worn=([q,i])=>i.type==='wheel'?care.trains[q.train].w[i.car]:i.type==='bar'?care.trains[q.train].b[i.car]:0
   const a=l[Math.floor(this.random()*l.length)],b=l[Math.floor(this.random()*l.length)];[p,item]=worn(b)>worn(a)?b:a
  }
  if(this.defects.some(d=>!d.done&&d.p===p.id&&d.item===item.id))return null
  const d={n:++this.nDefect,id:k.id,kind:k,p:p.id,item:item.id,part:item.part??null,train:p.train??null,car:item.car??null,side:this.random()<.5?'A':'B',level:o.level??0,left:(360+this.random()*4600)/Math.max(.6,this.faultRate||1),found:false,later:false,done:false,step:0,st:{},laps:0}
  this.defects.push(d);return d
 },
 defectOn(p,item){return this.defects.find(d=>!d.done&&d.p===p&&d.item===item)??null},
 defectName(d){const p=pointById[d.p],i=p.items.find(i=>i.id===d.item);return d.kind.name+' · '+(d.train!=null?'train '+(d.train+1)+(d.kind.on==='wheel'||d.kind.on==='bar'?', car '+(d.car+1):''):i.label+(d.part||i.label.toLowerCase().includes(p.name.toLowerCase())?'':', '+p.name.toLowerCase()))},
 get openDefects(){return this.defects.filter(d=>d.found&&!d.done&&!d.later)},
 seatDefect(train,k){return this.defects.find(d=>!d.done&&d.train===train&&d.car===k&&d.kind.on==='bar')??null},
 // The second technician may go to the cabinets: nobody has their hands in one,
 // and the player has had time to switch them on.
 get cabinetsFree(){
  if(this.openCabinet||this.defects.some(d=>d.found&&!d.done&&!d.later&&d.kind.steps.slice(0,d.step+1).some(q=>q.k==='cab')))return this.darkFrom=null,false
  this.darkFrom??=this.time;return this.time-this.darkFrom>(this.hands?1e9:100)
 },
 // What is behind a fault that has just come up. One that was there already
 // comes first; else something that fits.
 rootCause(f){
  if(f.defect){if(selfClearing.has(f.id))f.defect.left=260+this.random()*420;return}
  if(!f.needsTech&&!selfClearing.has(f.id))return
  const part=f.part??null,same=d=>!d.done&&d.kind.f===f.id&&(!part||!d.part||d.part===part)&&(f.train==null||d.train===f.train)&&(f.seat==null||d.car===f.seat)
  let d=this.defects.find(same)
  if(!d){
   const l=kinds.filter(k=>k.f===f.id&&this.canBe(k,f)),all=l.reduce((n,k)=>n+(k.w||1),0);let u=this.random()*all
   const k=l.find(k=>(u-=k.w||1)<0)??l[0];if(!k)return
   const home=k.on==='valve'&&part?points.find(p=>p.items.some(i=>i.id==='br:'+part))?.id:null
   d=this.addDefect(k.id,{part:part&&pointHas(k.on,part)?part:undefined,...f.id==='prox'?{train:f.train,car:f.seat}:{},...home?{p:home,item:home==='final'?'valveF':'valveB'}:{}})
  }
  if(d){f.defect=d;d.left=selfClearing.has(f.id)?260+this.random()*420:1e9}
 },
 canBe(k,f){
  if(k.on==='sensor'||k.on==='tire'||k.on==='brake'&&!k.on2)return pointHas(k.on,f.part)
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
 // How much a train's bad wheels hold it back.
 wheelDrag(t){return this.wrench?this.defects.reduce((n,d)=>n+(!d.done&&d.train===t.id&&d.kind.drag?d.kind.drag*(.4+.3*d.level):0),0):0},
 rattles(t){return this.wrench&&this.defects.some(d=>!d.done&&d.train===t.id&&d.kind.drag&&d.level>.4)},
 // ---- The key and the lock.
 get isolated(){return this.keyMine&&['room','booth'].some(at=>this.lockedOut(this.me,at))},
 get isolateWhy(){return !this.keyMine?'The PROSAFE KEY has to be with you first. '+(this.hands?'Turn it OFF on the panel and take it.':'Ask for it at the booth.'):!this.isolated?'Your own lock has to be on a LOCKOUT first: '+(this.hands?'on the panel or in the power room.':'in the power room.'):null},
 // Something still needs the ride locked out.
 get needsLock(){
  if(!this.wrench)return false
  if(this.opening?.full&&!this.opened&&!this.opening.lock)return !this.walkDone
  const l=this.openDefects,f=this.activeFaults.find(f=>f.own&&f.needsTech)
  // At a cabinet that has to go on again the lock is in the way.
  if(l.some(d=>d.kind.steps[d.step].k==='cab'&&d.kind.steps[d.step].on))return false
  return l.some(d=>this.locksOut(d))||!!f&&!f.defect?.found&&(f.key||suspects(f.id,f.part,f.train).some(p=>this.gated(p)&&!this.pointDone(p)))
 },
 // Only with the key and one's own lock.
 gated(p){return p.train==null&&(restricted.has(p.zone)||p.id==='track')},
 locksOut(d){const p=pointById[d.p];return p.train==null&&(restricted.has(p.zone)||p.id==='track'||p.zone==='ground'&&d.kind.stop)},
 get atKey(){const o=this.mech,near=(q,r)=>Math.hypot(o.x-q.x,o.z-q.z)<r&&Math.abs((o.y??P)-station.booth.floor)<.4;return this.hands?near(station.console,.75)||near(zones.booth.stand,.7):near(zones.booth.stand,1.05)},
 get still(){return !this.trains.some(t=>Math.abs(t.v)>.02)},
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
 // ---- Getting about. Returns why not, or null.
 // Beside whoever of the crew stands there already, not in them.
 freeSpot(q){
  const taken=x=>this.crews.some(c=>!c.player&&Math.abs((c.y??P)-(q.y??P))<1&&Math.hypot(c.x-x,c.z-q.z)<.58)
  for(const d of [0,.6,-.6,.85,-.85])if(!taken(q.x+d))return d?{...q,x:q.x+d}:q
  return q
 },
 mechGo(zone,p=null,item=null){
  const z=zones[zone];if(!z)return 'There is no such place.'
  if((restricted.has(zone)&&!this.mayEnter())||!this.keyMine&&wayTo(zone).some(id=>gateById[id].lock==='prosafe'))return this.role==='maintenance'?'The gates to the track open with the PROSAFE KEY. Get it at the booth first.':'Trains can run out there. PROSAFE KEY to OFF and take it with you.'
  let q=item?this.freeSpot(standAt(this,p,item)):z.stand
  if(zone==='bay'&&!item)q=z.stand
  if(this.hands&&zone==='booth')q={...station.console,y:station.booth.floor,heading:0}
  const o=this.mech;Object.assign(o,{x:q.x,y:q.y,z:q.z,heading:q.heading??o.heading,stride:0,path:[],face:null});this.passGates(zone);this.near=null;this.nearAt=-1;this.trip=this.time;return null
 },
 // Where the next thing to do is: for the list and the arrow.
 goItem(id){
  const p=pointById[id];if(!p)return 'There is no such line.'
  const r=this.sheet[id],bad=this.defects.find(d=>d.found&&!d.done&&d.p===id),item=bad?p.items.find(i=>i.id===bad.item):p.items.find(i=>!r.reads[i.id])??p.items[0]
  if(p.train!=null&&!this.inBay(p.train))return 'Train '+(p.train+1)+' is '+this.trainPlace(this.trains[p.train])+'. It has to be in its bay for that.'
  return this.mechGo(p.zone,p,item)
 },
 // Where the eyes go for a line: its next item, or what needs the repair.
 spotOf(id){
  const p=pointById[id];if(!p)return null
  const r=this.sheet[id],bad=this.defects.find(d=>d.found&&!d.done&&d.p===id);return placeOf(this,p,bad?p.items.find(i=>i.id===bad.item):p.items.find(i=>!r.reads[i.id])??p.items[0])
 },
 inBay(n){const t=this.trains[n];return !!t.stored&&t.back>=parkBack-.001},
 // ---- The morning sheet.
 get sheetPoints(){return points.filter(p=>p.train==null||this.trains[p.train].duty!=='off')},
 get sheetLeft(){return this.sheetPoints.filter(p=>!this.sheet[p.id]?.signed)},
 get stoppers(){return this.defects.filter(d=>d.found&&!d.done&&d.kind.stop&&(d.train==null||this.trains[d.train].duty!=='off'))},
 get walkDone(){return !this.sheetLeft.length&&!this.stoppers.length},
 pointDone(p){const r=this.sheet[p.id];return p.items.every(i=>r.reads[i.id])},
 // Whether the hands can get at an item at all, or why not.
 reachWhy(p,item=this.nextItem(p)){
  const c=item&&doorOf(p,item);if(c&&!this.cabDoors[c])return this.supply[c]?'It is behind the '+cabinets.find(q=>q.id===c).text+' door, and that opens only with its disconnect OFF.':'Open the door of the '+cabinets.find(q=>q.id===c).text+' first (C).'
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
 // ---- What the hands are at: {type:'fix',d} | {type:'check',p} |
 // {type:'stores'} | {type:'key',...}, chosen by where the player stands.
 lookRound(){
  const o=this.mech,out=[]
  if(Math.hypot(o.x-shop.stores.x,o.z-shop.stores.z)<1.7&&Math.abs((o.y??P)-shop.floor)<.4)out.push({type:'stores',d:0})
  for(const d of this.defects)if(d.found&&!d.done){const p=pointById[d.p],r=this.inReach(p,p.items.find(i=>i.id===d.item));if(r!=null&&!(d.later&&!this.wrenchOn(d)))out.push({type:'fix',id:d.n,d:r-3+(d.later?4:0)})}
  for(const p of points){
   if(p.train!=null&&this.trains[p.train].lane===0&&this.trains[p.train].phase!=='station')continue
   let r=null;for(const i of p.items){const q=this.inReach(p,i);if(q!=null&&(r==null||q<r))r=q}
   if(r!=null)out.push({type:'check',id:p.id,d:r+(this.sheet[p.id].signed?3:0)})
  }
  // A lock comes before what lies behind it; once the gate is open the work does.
  for(const g of gates){const r=this.atGateLock(g);if(r!=null&&!(g.lock==='door'&&this.gates[g.id].open&&this.opening?.full&&!this.opened&&g.id==='power'))out.push({type:'gate',id:g.id,d:r+(this.gates[g.id].open?g.lock==='door'?4:1.6:-1.4)})}
  return out.sort((a,b)=>a.d-b.d)
 },
 get locking(){return this.near?.type==='gate'?gateById[this.near.id]:null},
 wrenchOn(d){return this.activeFaults.some(f=>f.defect===d&&f.needsTech)},
 get around(){return this.nearList??[]},
 pickNear(q){this.near=q;this.picked=q;this.gripping=false},
 nearStep(){
  if(this.gripping||this.time-this.nearAt<.2)return
  this.nearAt=this.time;const l=this.nearList=this.lookRound(),same=(a,b)=>a&&b&&a.type===b.type&&a.id===b.id
  if(this.picked&&!l.some(q=>same(q,this.picked)))this.picked=null
  this.near=this.picked??l[0]??null
 },
 get fixing(){return this.near?.type==='fix'?this.defects.find(d=>d.n===this.near.id&&!d.done)??null:null},
 get checking(){return this.near?.type==='check'?pointById[this.near.id]:null},
 // The next item within reach that has no reading yet.
 nextItem(p=this.checking){
  if(!p)return null
  const r=this.sheet[p.id];let best=null,bd=1e9
  for(const i of p.items){if(r.reads[i.id])continue;const d=this.inReach(p,i);if(d!=null&&d<bd){bd=d;best=i}}
  return best
 },
 // ---- The hands: down as long as the key is.
 work(down){
  if(!this.wrench)return false
  if(!down){this.gripping=false;this.along=this.unlocking=null;this.wrenchOff();return true}
  this.nearStep();if(this.gripping)return true
  if(this.locking)return this.gateWork(this.locking)
  const p=this.checking,d=this.fixing
  if(p){
   const why=this.reachWhy(p);if(why){this.tell(why);return false}
   const r=this.sheet[p.id]
   if(r.signed&&this.pointDone(p)||r.signed&&!Object.keys(r.reads).length){r.reads={};r.again=true;r.signed=false}
   if(this.pointDone(p)){this.tell('Everything here is measured. Sign it, or mark what is wrong.');return false}
   if(!this.nextItem(p)&&!this.goAlong(p)){this.tell('The next one is further along: '+p.items.find(i=>!r.reads[i.id]).label+'.');return false}
   this.gripping=true;return true
  }
  if(!d)return false
  const q=d.kind.steps[d.step],why=this.stepWhy(d);if(why){this.tell(why);return false}
  if(q.k==='tune'){
   const v=d.st.v;if(v<q.goal[0]||v>q.goal[1]){this.event('fix:off');this.tell('Not yet: '+this.say(q,v)+', it should be '+this.goalText(q)+'.');return false}
   this.event('fix:set');this.nextStep(d);return true
  }
  if(q.k==='pick'||q.k==='part'||q.k==='cab')return false
  this.gripping=true;return true
 },
 // With the hands on a line, the feet go on to its next item by themselves.
 goAlong(p){
  const r=this.sheet[p.id],o=this.mech;let to=null,bd=16
  for(const i of p.items)if(!r.reads[i.id]){const q=standAt(this,p,i),d=Math.hypot(q.x-o.x,q.z-o.z,(q.y??P)-(o.y??P));if(d<bd){bd=d;to={...q,item:i}}}
  this.along=to&&this.freeSpot(to);return !!to
 },
 say(q,v){const n=q.dec??(q.goal[1]-q.goal[0]<1?2:q.goal[1]-q.goal[0]<4?1:0);return v.toFixed(n)+' '+q.unit},
 goalText(q){const n=q.dec??(q.goal[1]-q.goal[0]<1?2:0);return q.goal[0].toFixed(n)+' to '+q.goal[1].toFixed(n)+' '+q.unit},
 // Let go of the wrench: tight enough, or too tight.
 wrenchOff(){
  const d=this.fixing,q=d?.kind.steps[d.step];if(q?.k!=='torque'||!d.st.v)return
  const v=d.st.v;if(v<q.goal[0])return
  d.st.v=0
  if(v>q.goal[1]){this.overTight++;this.event('fix:strip');this.tell('Too tight: '+v.toFixed(0)+' '+q.unit+'. That one has stretched. A new one goes in, stop at the click.');return}
  d.st.n=(d.st.n??0)+1;this.event('fix:set');if(d.st.n>=q.n)this.nextStep(d)
 },
 turnIt(dir){this.turning=dir;if(!dir)this.turned=0},
 // One of several to measure, and once it is measured: this is the one.
 pickOne(i){
  const d=this.fixing,q=d?.kind.steps[d.step];if(q?.k!=='pick'||!(i in q.opts))return false
  const why=this.stepWhy(d);if(why){this.tell(why);return false}
  const st=d.st;if(st.at!=null)return false
  if(st.reads?.[i]==null){st.at=i;st.t=0;this.event('fix:probe');return true}
  if(q.bad==null)return false
  if(i!==st.bad){this.falseCalls++;this.tell(q.opts[i]+': '+st.reads[i]+'. That one is good.');return false}
  this.event('fix:set');this.nextStep(d);return true
 },
 // Why a step cannot be done now, or null.
 stepWhy(d){
  const q=d.kind.steps[d.step],p=pointById[d.p]
  if(q.k==='cab')return null
  if(q.k==='part')return this.carry===q.part?null:'It needs a part from the storage building: '+parts[q.part]+', bin '+binOf(q.part)+'.'
  if(p.train!=null)return this.reachWhy(p,null)
  if(d.kind.f&&this.activeFaults.some(f=>f.defect===d&&f.major)&&this.trains.some(t=>this.activeFaults.some(f=>f.major&&f.train===t.id)&&this.riding(t))||this.evac&&!this.evac.clear&&this.locksOut(d))return 'Nothing happens here before the riders are off that train and the crew is off the track.'
  if(this.locksOut(d)&&!this.isolated)return this.isolateWhy
  return null
 },
 cabOk(q){
  const s=this.supply;if(q.on){const dark=this.opening?.full&&!this.opened&&!this.opening.power;return (s[q.cab]||dark)&&!this.cabDoors[q.cab]}
  return !s[q.cab]&&(!q.open||this.cabDoors[q.cab])
 },
 nextStep(d){
  d.step++;d.st={};this.gripping=false;this.turning=0
  if(d.step>=d.kind.steps.length)this.defectDone(d);else this.event('fix:step')
 },
 startStep(d){
  const q=d.kind.steps[d.step],st=d.st;if(st.on)return
  st.on=true
  if(q.k==='tune'){const [a,b]=q.range,[g,h]=q.goal,low=q.only||mix(d.n*3+d.step)<.5;st.v=low?a+(g-a)*(.15+.5*mix(d.n+d.step)):b-(b-h)*(.15+.5*mix(d.n+d.step))}
  if(q.k==='pick'){st.reads=[];st.bad=q.bad==null?-1:Math.floor(mix(d.n*7+d.step*3)*q.opts.length)}
  if(q.k==='torque'){st.n=0;st.v=0}
 },
 // ---- Every tick.
 upkeepStep(dt){
  if(!this.wrench)return
  // On the way to a switch or the holder (lockout.js).
  {const o=this.fitter;if(o.path?.length){stepWalk(o,dt,1.6);o.stride=1;if(!o.path.length&&o.face!=null){o.heading=o.face;o.stride=0}}}
  this.nearStep();this.helpStep(dt)
  // What nobody has found gets worse while the ride runs.
  if(this.run&&this.opened)for(const d of this.defects)if(!d.done&&d.kind.f&&d.kind.f!=='slow'&&d.kind.f!=='prox'&&d.left<1e8&&(d.left-=dt)<=0)this.raise(d)
  this.gauge=null
  if(this.locking){const g=this.locking;this.gauge={kind:'gate',g,share:0};if(this.unlocking){this.gateHold(dt);this.gauge.share=this.unlocking?.share??0;this.gauge.open=this.unlocking?.open}return}
  const p=this.checking,d=this.fixing
  if(p){
   const m=this.gauge={kind:'check',p,item:this.gripping?this.nextItem(p):null,share:0},r=this.sheet[p.id]
   if(this.gripping){
    if(this.along){
     const o=this.mech,q=this.along,dx=q.x-o.x,dy=(q.y??P)-(o.y??P),dz=q.z-o.z,d=Math.hypot(dx,dy,dz),v=1.7*dt;o.stride=1;m.item=q.item
     if(d>v){o.x+=dx/d*v;o.y=(o.y??P)+dy/d*v;o.z+=dz/d*v;o.heading=Math.atan2(dx,dz)}else{Object.assign(o,{x:q.x,y:q.y??P,z:q.z,heading:q.heading??o.heading,stride:0});this.along=null}
     return
    }
    const i=m.item;if(!i||this.reachWhy(p,i)){if(i)this.tell(this.reachWhy(p,i));this.gripping=false;this.probe=null;return}
    if(this.probe?.id!==i.id||this.probe.p!==p.id){this.probe={p:p.id,id:i.id,t:0};const bad=this.defectOn(p.id,i.id);this.event('check:'+i.tool+(bad&&['wheel','bar'].includes(i.type)?':bad':''));if(i.type==='wheel')this.spun={train:p.train,car:i.car,at:this.time,bad:!!bad};if(i.type==='bar')this.tried={train:p.train,car:i.car,at:this.time}}
    this.probe.t+=dt;m.share=this.probe.t/i.t
    if(this.probe.t>=i.t){
     const bad=this.defectOn(p.id,i.id);r.reads[i.id]={text:reading(bad?bad.kind.bad:i.good,hash(p.id+i.id)+(bad?.n??0)+Math.floor(this.startHour??0)),at:this.time,bad:bad?.n??null};r.last=i.id;this.probe=null;this.event('check:read')
     if(this.pointDone(p)||!this.nextItem(p)&&!this.goAlong(p))this.gripping=false
    }
   }else this.probe=null
   return
  }
  if(!d)return
  this.startStep(d);const q=d.kind.steps[d.step],st=d.st;this.gauge={kind:'fix',d,q,share:0}
  if(q.k==='part'){if(this.carry===q.part){this.carry=null;this.nextStep(d)}return}
  if(q.k==='cab'){if(this.cabOk(q))this.nextStep(d);return}
  if(q.k==='pick'){
   if(st.at!=null&&(st.t+=dt)>=.8){const i=st.at;st.at=null;st.reads[i]=i===st.bad?q.bad:q.good;this.event('check:read');if(q.bad==null&&q.opts.every((_,k)=>st.reads[k]!=null))this.nextStep(d)}
   return
  }
  if(q.k==='tune'){
   if(this.turning&&!this.stepWhy(d)&&!(q.only&&this.turning<0)){this.turned+=dt;st.v=clamp(st.v+this.turning*(q.range[1]-q.range[0])*Math.min(1,.05+this.turned**2*.55)*dt/2.6,...q.range);if(Math.floor(st.clicks??0)!==Math.floor(st.clicks=(st.clicks??0)+dt*7))this.event('fix:turn:'+q.tool)}
   return
  }
  if(!this.gripping){st.t=st.t&&q.k!=='torque'?st.t:0;return}
  if(this.stepWhy(d)){this.gripping=false;return}
  if(q.k==='torque'){
   const was=st.v,hi=q.goal[1];st.v+=dt*hi*(st.v<q.goal[0]*.86?.75:.2)
   if(was<q.goal[0]&&st.v>=q.goal[0])this.event('fix:click');else if(Math.floor(st.v/hi*9)!==Math.floor(was/hi*9))this.event('fix:turn:wrench')
   if(st.v>hi*1.12)this.work(false)
   return
  }
  if(!st.t)this.event('fix:'+q.tool)
  const was=st.t??0;st.t=was+dt;this.gauge.share=st.t/q.t
  if(Math.floor(st.t/.9)!==Math.floor(was/.9)&&was>0)this.event('fix:'+q.tool)
  if(st.t>=q.t){this.event(q.k==='test'?'fix:good':'fix:done');if(q.k==='test')this.tell(q.text+': '+q.read+'.');this.nextStep(d)}
 },
 // ---- What the player says about a reading.
 // Marked as wrong: found, or nothing the matter with it.
 markBad(id=null){
  const p=this.checking;if(!p)return false
  const r=this.sheet[p.id],item=p.items.find(i=>i.id===(id??r.last)),q=item&&r.reads[item.id];if(!q)return false
  const d=this.defects.find(d=>d.n===q.bad&&!d.done)
  if(!d){this.falseCalls++;q.ok=true;this.tell(item.label+': '+q.text+'. That is inside the limit ('+item.spec+').');this.event('fix:off');return false}
  if(d.found)return true
  d.found=true;d.later=false;this.event('fix:found');logService(this,'Found · '+this.defectName(d))
  const f=this.activeFaults.find(f=>f.defect===d)
  if(f?.major&&!f.verdict){f.verdict=true;const t=this.trains[f.train];radio(this,'Maintenance','Jersey Devil, this is not a quick one. '+f.verdict0+(this.riding(t)?' Get your '+this.riding(t)+' riders off, then I can start.':''))}
  this.picked=null;this.nearAt=-1;return true
 },
 // The line signed. What was measured and passed over is on whoever signed.
 signPoint(){
  const p=this.checking;if(!p)return false
  const r=this.sheet[p.id];if(!this.pointDone(p)){this.tell('Not everything here has been looked at yet: '+p.items.find(i=>!r.reads[i.id]).label+'.');return false}
  if(r.signed)return false
  for(const q of Object.values(r.reads)){const d=this.defects.find(d=>d.n===q.bad&&!d.done&&!d.found);if(d&&!this.missed.includes(d))this.missed.push(d)}
  r.signed=true;r.by='you';r.at=this.time;this.event('fix:sign')
  if(!this.sheetLeft.length&&this.opening?.full&&!this.opened)feed(this,this.stoppers.length?'The morning sheet is full, but the ride cannot open with: '+this.stoppers.map(d=>this.defectName(d)).join('; ')+'.':'The morning sheet is full. Your lock off the LOCKOUT, the PROSAFE KEY back to the booth.',{who:'Maintenance'})
  return true
 },
 // Written up and left for tonight, or taken up again. A train goes out of
 // service for what it cannot run with.
 putOff(d=this.fixing){
  if(!d||this.wrenchOn(d))return false
  if(d.later){d.later=false;return true}
  if(d.kind.stop&&d.train==null){this.tell('The ride does not open with that: '+d.kind.name.toLowerCase()+'.');return false}
  if(d.kind.stop&&this.trains[d.train].duty!=='off'){const why=this.orderTrain(d.train);if(why){this.tell(why);return false}feed(this,'Train '+(d.train+1)+' is tagged out of service: '+d.kind.name.toLowerCase()+'.',{who:'Maintenance'})}
  d.later=true;logService(this,'Put off · '+this.defectName(d));this.picked=null;this.nearAt=-1;return true
 },
 // ---- Done: the ride has it back.
 defectDone(d,by='you'){
  d.done=true;d.doneAt=this.time;const said=d.kind.done.replace('{car}',(d.car??0)+1),care=d.train!=null&&d.car!=null?this.plant.care.trains[d.train]:null
  if(care&&d.kind.on==='wheel')care.w[d.car]*=.15;if(care&&d.kind.on==='bar')care.b[d.car]*=.15
  this.repairs.push({at:this.time,name:this.defectName(d),by});logService(this,'Repaired · '+this.defectName(d));this.event('fix:good')
  if(d.train!=null&&d.kind.on==='bar'){const x=this.trains[d.train].seats[d.car];if(!x.p)Object.assign(x,{out:false,outUntil:null,leak:null,stuck:null})}
  const r=this.sheet[d.p];if(r)delete r.reads[d.item];if(r&&by==='you'&&!r.again&&!r.signed){const p=pointById[d.p],i=p.items.find(i=>i.id===d.item);r.reads[d.item]={text:reading(i.good,hash(p.id+i.id)+d.n),at:this.time,bad:null}}
  for(const f of this.activeFaults)if(f.defect===d&&f.needsTech)this.clearFault(f,said)
  this.nearAt=-1
 },
 // A fault that maintenance has put right (faults.js too).
 clearFault(f,work=f.work){
  f.needsTech=false;f.here=false;f.cause=()=>false;f.done?.(this);repair(this,f)
  if(f.key&&!f.own&&!this.activeFaults.some(q=>q.key&&q.needsTech&&q.fixAt!=null)&&this.keyAway&&!this.keyMine){this.keyAway=false;this.event('keyIn')}
  radio(this,'Maintenance','Jersey Devil, '+f.text.toLowerCase()+': '+work[0].toLowerCase()+work.slice(1)+(f.key&&!f.own?' The key is back at the booth.':'')+(this.alarms.includes(f.text)?' ACKNOWLEDGE when you are ready.':''))
  this.record('MAINTENANCE CLEAR · '+f.text)
 },
 // A call that is the player's own to answer.
 ownFault(f){
  if(f.own)return
  f.own=true;f.callAt=this.time;logService(this,'Call · '+f.text)
  if(this.role==='maintenance')radio(this,'Booth','Maintenance to Jersey Devil: '+f.text.toLowerCase()+'.')
  for(const p of suspects(f.id,f.part,f.train))Object.assign(this.sheet[p.id],{reads:{},signed:false,again:true})
 },
 // ---- The second technician: a fault, or what is left of the sheet.
 helpFault(f){if(!f?.needsTech||f.helper)return false;f.helper=true;f.own=false;f.callAt=null;radio(this,this.role==='maintenance'?'Maintenance':'Booth','Second technician to Jersey Devil: '+f.text.toLowerCase()+'.');return true},
 helpSheet(){if(this.helper)return false;this.helper={left:4};radio(this,'Maintenance','I take the lines on the sheet that are still open, from the bottom up.');return true},
 helpStep(dt){
  const h=this.helper;if(!h||(h.left-=dt)>0)return
  if(h.d){this.defectDone(h.d,'the second technician');h.d=null;h.left=2;return}
  if(h.p){
   const p=h.p,r=this.sheet[p.id];h.p=null
   if(!r.signed){
    const bad=this.defects.filter(d=>!d.done&&d.p===p.id);r.signed=true;r.by='the second technician';r.at=this.time
    // Nobody finds everything.
    for(const d of bad)if(d.found||this.random()<.9){d.found=true;(h.todo??=[]).push(d)}
    if(bad.length&&h.todo?.length)feed(this,'Second technician: '+h.todo.map(d=>this.defectName(d)).join('; ')+'.',{who:'Maintenance'})
   }
  }
  const d=h.todo?.shift();if(d){if(d.done){h.left=.1;return}h.d=d;h.left=d.kind.steps.reduce((n,q)=>n+(q.t??3)*.7,0);return}
  const open=this.sheetLeft.filter(p=>p!==this.checking).reverse()[0]??this.sheetLeft[0]
  if(open){h.p=open;h.left=3+open.items.length*.55;return}
  this.helper=null
 },
 // ---- Spare parts.
 get storesList(){
  const want=[...new Set(this.defects.filter(d=>d.found&&!d.done).flatMap(d=>d.kind.steps.slice(d.step).filter(q=>q.k==='part').map(q=>q.part)))].slice(0,4),l=[...want]
  for(let i=0;l.length<6;i++){const id=partIds[(Math.floor(this.nDefect*5.3)+hash(want.join())+i*7)%partIds.length];if(!l.includes(id))l.push(id)}
  return l.sort((a,b)=>partIds.indexOf(a)-partIds.indexOf(b)).map(id=>({id,name:parts[id],bin:binOf(id),mine:this.carry===id}))
 },
 takePart(id){if(this.near?.type!=='stores'||!parts[id])return false;this.carry=this.carry===id?null:id;this.event('fix:part');return true},
 // ---- What to do next, in words: {title,text,go}. go: a zone or a line of
 // the sheet.
 get upkeepHint(){
  if(!this.wrench)return null
  const f=this.activeFaults.find(f=>f.own&&f.needsTech),mode=this.opening?.full&&!this.opened&&!this.opening.lock
  const access=(why,after)=>!this.keyMine?{title:'Get the PROSAFE KEY',text:why+' '+(this.hands?(this.desk.prosafe?'Turn the PROSAFE KEY OFF (J), then take it with you.':'Take the key out of the panel.'):this.wantKey?'The operator stops the ride and turns the key OFF. Wait at the booth and take it.':'Go to the booth and ask for it.'),go:'booth'}:!this.isolated?{title:'Lock out',text:why+' Before hands go near the track: LOCKOUT OFF, hasp, your own padlock, its key in your pocket.',go:this.hands?'booth':'room'}:after
  if(f){
   const d=f.defect,l=suspects(f.id,f.part,f.train)
   if(d?.found){const p=pointById[d.p],why=f.text+': '+this.defectName(d)+'.',q=d.kind.steps[d.step];if(q.k==='part'&&this.carry!==q.part)return {title:'Get the part',text:parts[q.part]+', bin '+binOf(q.part)+' in the storage building.',go:'stores'};const go={title:'Repair',text:why+' Next: '+q.text+'.',go:p.id};return this.locksOut(d)?access(why,go):go}
   const next=l.find(p=>!this.pointDone(p)&&!this.gated(p))??l.find(p=>!this.pointDone(p))??l[0],text='Something is behind '+f.text+'. Look at: '+l.map(p=>p.name.toLowerCase()).join(', ')+'. Measure, compare with the limit, mark what is wrong.'
   if(f.id==='slow')return {title:'Train '+(f.train+1)+' is slow',text:'Its wheels need a look. Take it off (Trains) and spin every wheel in its bay.',go:next?.id}
   return f.key||next&&this.gated(next)?access(f.text+'.',{title:'Find the cause',text,go:next?.id}):{title:'Find the cause',text,go:next?.id}
  }
  if(mode){
   if(!this.walkDone){const d=this.openDefects.find(d=>d.kind.stop)??this.openDefects[0];if(d){const q=d.kind.steps[d.step];return q.k==='part'&&this.carry!==q.part?{title:'Get the part',text:parts[q.part]+', bin '+binOf(q.part)+'.',go:'stores'}:{title:'Repair',text:this.defectName(d)+'. Next: '+q.text+'.',go:d.p}}const n=this.sheetLeft;return {title:'Morning sheet · '+(this.sheetPoints.length-n.length)+' of '+this.sheetPoints.length,text:'Next: '+(n[0]?.name??'')+'. Hold H to look and measure, then sign the line.',go:n[0]?.id}}
   if(this.isolated||!this.lockRest('room'))return {title:'Take your lock off',text:'The sheet is full. Your padlock and the hasp off the LOCKOUT in the power room, the switch ON.',go:'room'}
   if(this.keyMine)return {title:'PROSAFE KEY back',text:'Bring the key back to the booth.',go:'booth'}
  }
  const d=this.openDefects[0];if(d){const p=pointById[d.p],q=d.kind.steps[d.step],go={title:'Repair',text:this.defectName(d)+'. Next: '+q.text+'.',go:p.id};if(q.k==='part'&&this.carry!==q.part)return {title:'Get the part',text:parts[q.part]+', bin '+binOf(q.part)+'.',go:'stores'};if(d.train!=null&&!this.inBay(d.train))return {title:'Train '+(d.train+1)+' to its bay',text:this.defectName(d)+'. Take the train off (Trains), or put the repair off for now.',go:null};return this.locksOut(d)?access(this.defectName(d)+'.',go):go}
  if(this.keyMine&&(this.isolated||this.lockBusy('room',this.me)))return {title:'Take your lock off',text:'Nothing is left to do out there. Padlock and hasp off, LOCKOUT ON.',go:this.hands&&this.lockedOut('op')?'booth':'room'}
  if(this.keyMine&&this.gatesLeft.length)return {title:'Lock up',text:'Still open: '+this.gatesLeft.map(g=>g.short).join(', ')+'. Shut and lock it on your way back.',go:'booth'}
  if(this.keyMine&&this.keyIn)return {title:'Lock up',text:'The PROSAFE KEY is in the '+gateById[this.keyIn].short+'. Shut it, lock it, take the key out and bring it back to the booth.',go:'booth'}
  const dark=(!this.opening?.full||this.opening.power||this.opened)&&!this.shutdown&&cabinets.find(c=>!this.supply[c.id]);if(dark)return {title:'Cabinet back on',text:'The '+dark.text+' is still OFF. Door shut, then its disconnect ON.',go:'room'}
  if(this.keyMine)return {title:'PROSAFE KEY back',text:'Bring the key back to the booth, then the ride can start again.',go:'booth'}
  return null
 },
 // For the shift report.
 get upkeepReport(){return {fixed:this.repairs.length,mine:this.repairs.filter(r=>r.by==='you').length,list:this.repairs,open:this.defects.filter(d=>!d.done&&d.found).map(d=>this.defectName(d)),missed:this.missed.map(d=>this.defectName(d)+(d.done?'':' (still there)')),gatesOpen:this.gatesOpenEnd??0,falseCalls:this.falseCalls,overTight:this.overTight}},
 // How a switch that is on its way out looks on the screen.
 headShown(id,side,on){
  if(!this.wrench)return on
  const d=this.defects.find(d=>!d.done&&d.part===id&&d.kind.flick&&d.side===side);if(!d)return on
  if(d.kind.flick==='dead')return false
  const w=Math.sin(this.time*5.1+d.n)+Math.sin(this.time*8.7+d.n*3);return w>1.05?!on:on
 }
}
const pointHas=(type,part)=>points.some(p=>p.items.some(i=>i.type===type&&i.part===part))
