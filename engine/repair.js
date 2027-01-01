// Maintenance by the player's own hands, for any ride: the morning sheet with
// its measurements, looking for what is behind a fault, the repairs step by
// step, spare parts, the second technician, and what happens to a ride somebody
// has signed off without looking. DOM-free.
//
// Two roles work like this: 'maintenance' (s.fitter is the player, the simulated
// operator runs the panel) and the operator who does both (s.hands, s.op is the
// player). Everybody else's shift knows nothing of it.
//
// A ride hands makeUpkeep what it has: lines of the sheet (points) with items,
// kinds of defects with their steps, places and parts; and adds methods for what
// only it knows: how to get at its track and lock it out (isolated, goWhy,
// accessHint, sheetHint, homeHint), what is in reach (reachWhy, inReach, inBay,
// apart, techOut), how a defect shows on the ride (raise, upkeepLap, canBe,
// clearFault, giveVerdict, ridersWait).
import {radio,feed} from './messages.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const frac=x=>x-Math.floor(x)
export const mix=n=>frac(Math.sin(n*12.9898+4.1)*43758.5453)
// '[5-8] mm' as one reading: whole numbers, or as many decimals as asked for.
export const reading=(text,seed)=>{let i=0;return text.replace(/\[(-?[\d.]+)-(-?[\d.]+)(?::(\d))?\]/g,(_,a,b,d)=>{const v=+a+(b-a)*mix(seed+7.7*i++);return v.toFixed(+(d||0))})}
const hash=t=>{let h=7;for(const c of t)h=(h*31+c.charCodeAt(0))%100003;return h}

// ---- A line of the sheet, and one thing on it to look at or measure.
export const point=(id,zone,name,items,o={})=>({id,zone,name,items,...o})
export const I=(id,label,type,tool,good,spec,o={})=>({id,label,type,tool,good,spec,t:1.3,...o})
// Spare parts by their bin, nine to a shelf.
export function storesOf(parts){const ids=Object.keys(parts);return {parts,partIds:ids,binOf:id=>{const i=ids.indexOf(id);return 'ABCDEFGHJK'[Math.floor(i/9)]+(i%9+1)}}}
// ---- Steps. hold: the hands do it as long as the key is held. tune: turned
// until the gauge is inside goal. torque: n fasteners, each let go of inside
// goal. pick: measured one after another until the bad one is found. part: from
// the stores. cab: a cabinet's disconnect with its door, off and open or shut
// and on. test: how it is tried at the end.
export const H=(text,t=3,tool='wrench',o={})=>({k:'hold',text,t,tool,...o})
export const T=(text,unit,range,goal,tool='wrench',o={})=>({k:'tune',text,unit,range,goal,tool,...o})
export const Q=(text,n,goal,unit='ft-lb',o={})=>({k:'torque',text,n,goal,unit,tool:'torque',...o})
export const X=(text,opts,bad,good,tool='meter',o={})=>({k:'pick',text,opts,bad,good,tool,...o})
export const partStep=parts=>id=>{if(!parts[id])throw new Error('no part '+id);return {k:'part',part:id,text:'Get from the stores: '+parts[id]}}
export const off=(id,open=true)=>({k:'cab',cab:id,on:false,open,text:'Disconnect OFF'+(open?', door open':'')})
export const back=id=>({k:'cab',cab:id,on:true,text:'Door shut, disconnect ON'})
export const Y=(text,read,t=2.6,tool='light')=>({k:'test',text,read,t,tool})
// id, item type, name, what the check shows; f: the fault it ends in; w: how
// often; show: what one can see on the part (marks.js); done: what the report
// says. stop: the ride does not open with it. drag: how much it slows a train.
// seat: what the restraint does then. flick: how a switch looks on the screen
// before it fails for good.
export const K=(id,on,name,bad,o,steps)=>({id,on,name,bad,w:1,...o,steps})
// Which lines of the sheet can hide the cause of a fault.
export const suspectsOf=(kinds,points,either=()=>false)=>(fault,part=null,train=null)=>{
 const out=[];for(const k of kinds)if(k.f===fault)for(const p of points)if(!out.includes(p)&&(train==null||p.train===train)&&(p.train==null||train!=null||either(fault))&&p.items.some(i=>i.type===k.on&&(!i.part||!part||i.part===part))&&(!k.on2||k.on2===p.id))out.push(p)
 return out
}
// What is still wrong, as it is kept between days.
export const keepOpen=s=>s.defects.filter(d=>!d.done&&d.kind.w>0).map(d=>({id:d.id,p:d.p,item:d.item,level:+d.level.toFixed(2)}))
export const openFrom=(kindById,pointById)=>l=>Array.isArray(l)?l.filter(q=>q&&kindById[q.id]&&pointById[q.p]?.items.some(i=>i.id===q.item)).slice(0,14).map(q=>({id:q.id,p:q.p,item:q.item,level:clamp(Number(q.level)||0,0,3)})):[]

// Two sets of methods as one, getters as getters; the second one wins.
export const together=(...l)=>Object.defineProperties({},Object.assign({},...l.map(o=>Object.getOwnPropertyDescriptors(o))))

export function makeUpkeep(R){
 const {points,pointById,zones,restricted,kinds,kindById,parts,partIds,binOf,placeOf,standAt,doorOf,suspects,stores,cabinets,gates,gateById,P,stepWalk,log}=R
 const onTrain=new Set(points.filter(p=>p.train!=null).flatMap(p=>p.items.map(i=>i.type)))
 const pointHas=(type,part)=>points.some(p=>p.items.some(i=>i.type===type&&i.part===part))
 // The kinds of fault that go away by themselves and come back until somebody
 // finds why.
 const selfClearing=R.selfClearing??new Set(),lockedIds=R.lockedIds??new Set(['track'])
 const install=s=>{Object.assign(s,{hands:false,fitter:{...zones.room.stand,stride:0},defects:[],sheet:{},carry:null,gripping:false,turning:0,turned:0,near:null,nearAt:-1,gauge:null,helper:null,repairs:[],missed:[],falseCalls:0,overTight:0,nDefect:0,spun:null},R.fresh?.())}
 // The shift begins: what the night and the day before have left behind.
 const start=(s,hands)=>{
  s.hands=hands;const morning=!!s.opening?.full;R.begin?.(s,hands,morning)
  Object.assign(s.fitter,morning?zones.room.stand:zones.station.stand)
  s.startGates();for(const p of points)s.sheet[p.id]={reads:{},signed:!morning,by:morning?null:'the morning shift'}
  if(!s.faultRate)return
  for(const q of s.plant.open??[])s.addDefect(q.id,{p:q.p,item:q.item,level:q.level})
  const n=morning?Math.round(1.6+s.random()*1.8+Math.min(4,s.faultRate)*1.2):Math.round(s.random()*1.6+Math.min(3,s.faultRate)*.6)
  // In the morning at least one on a train and one on the track.
  for(let i=0,tries=0;i<n&&tries<60;tries++)if(s.addDefect(null,{train:morning?i===0?true:i===1?false:undefined:undefined}))i++
 }
 const methods={
  // The player does the maintenance themselves.
  get wrench(){return this.role==='maintenance'||this.hands},
  get mech(){return this.role==='maintenance'?this.fitter:this.op},
  get me(){return this.role==='maintenance'?'maintenance':'op'},
  // ---- What is wrong with the ride, known to anybody or not.
  addDefect(id=null,o={}){
   const fits=k=>k.w>0&&(o.train===undefined||(o.train===true)===onTrain.has(k.on))
   let k=id?kindById[id]:null
   if(!k){const l=kinds.filter(fits),all=l.reduce((n,q)=>n+q.w,0);let u=this.random()*all;k=l.find(q=>(u-=q.w)<0)??l[0]}
   let p=o.p?pointById[o.p]:null,item=p?.items.find(i=>i.id===o.item)
   if(!item){
    const l=points.filter(q=>(typeof o.train!=='number'||q.train===o.train)&&(!k.on2||q.id===k.on2)&&(q.train==null||this.trains[q.train].duty!=='off'||typeof o.train==='number')).flatMap(q=>q.items.filter(i=>i.type===k.on&&(!o.part||i.part===o.part)&&(o.car==null||i.car===o.car)).map(i=>[q,i]))
    if(!l.length)return null
    // The most worn car first.
    const worn=([q,i])=>R.wearOf(this.plant.care,q,i)
    const a=l[Math.floor(this.random()*l.length)],b=l[Math.floor(this.random()*l.length)];[p,item]=worn(b)>worn(a)?b:a
   }
   if(this.defects.some(d=>!d.done&&d.p===p.id&&d.item===item.id))return null
   const d={n:++this.nDefect,id:k.id,kind:k,p:p.id,item:item.id,part:item.part??null,train:p.train??null,car:item.car??null,side:this.random()<.5?'A':'B',level:o.level??0,left:(360+this.random()*4600)/Math.max(.6,this.faultRate||1),found:false,later:false,done:false,step:0,st:{},laps:0}
   this.defects.push(d);return d
  },
  defectOn(p,item){return this.defects.find(d=>!d.done&&d.p===p&&d.item===item)??null},
  defectName(d){const p=pointById[d.p],i=p.items.find(i=>i.id===d.item);return d.kind.name+' · '+(d.train!=null?'train '+(d.train+1)+R.partOf(d):i.label+(d.part||i.label.toLowerCase().includes(p.name.toLowerCase())?'':', '+p.name.toLowerCase()))},
  get openDefects(){return this.defects.filter(d=>d.found&&!d.done&&!d.later)},
  seatDefect(train,k){return this.defects.find(d=>!d.done&&d.train===train&&d.car===k&&d.kind.on===R.seatType)??null},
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
   const part=f.part??null,same=d=>!d.done&&d.kind.f===f.id&&(!part||!d.part||d.part===part)&&(f.train==null||d.train===f.train)&&((f.car??f.seat)==null||d.car===(f.car??f.seat))
   let d=this.defects.find(same)
   if(!d){
    const l=kinds.filter(k=>k.f===f.id&&this.canBe(k,f)),all=l.reduce((n,k)=>n+(k.w||1),0);let u=this.random()*all
    const k=l.find(k=>(u-=k.w||1)<0)??l[0];if(!k)return
    d=this.addDefect(k.id,{part:part&&pointHas(k.on,part)?part:undefined,...R.pinDown(f,k)})
   }
   if(d){f.defect=d;d.left=selfClearing.has(f.id)?260+this.random()*420:1e9}
  },
  // How much a train's bad wheels hold it back.
  wheelDrag(t){return this.wrench?this.defects.reduce((n,d)=>n+(!d.done&&d.train===t.id&&d.kind.drag?d.kind.drag*(.4+.3*d.level):0),0):0},
  rattles(t){return this.wrench&&this.defects.some(d=>!d.done&&d.train===t.id&&d.kind.drag&&d.level>.4)},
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
  gated(p){return p.train==null&&(restricted.has(p.zone)||lockedIds.has(p.id))},
  locksOut(d){const p=pointById[d.p];return p.train==null&&!d.kind.steps[d.step]?.live&&(restricted.has(p.zone)||lockedIds.has(p.id)||p.zone==='ground'&&!!d.kind.stop)},
  get still(){return !this.trains.some(t=>Math.abs(t.v)>.02)},
  // ---- Getting about. Returns why not, or null.
  // Beside whoever of the crew stands there already, not in them.
  freeSpot(q){
   const taken=x=>this.crews.some(c=>!c.player&&Math.abs((c.y??P)-(q.y??P))<1&&Math.hypot(c.x-x,c.z-q.z)<.58)
   for(const d of [0,.6,-.6,.85,-.85])if(!taken(q.x+d))return d?{...q,x:q.x+d}:q
   return q
  },
  mechGo(zone,p=null,item=null){
   const z=zones[zone];if(!z)return 'There is no such place.'
   const why=this.goWhy(zone);if(why)return why
   let q=item?this.freeSpot(standAt(this,p,item)):z.stand
   if(this.hands&&zone==='booth')q=R.console
   const o=this.mech;Object.assign(o,{x:q.x,y:q.y,z:q.z,heading:q.heading??o.heading,stride:0,path:[],face:null});this.passGates(zone);this.near=null;this.nearAt=-1;this.trip=this.time;return null
  },
  // Where the next thing to do is: for the list and the arrow.
  goItem(id){
   const p=pointById[id];if(!p)return 'There is no such line.'
   const r=this.sheet[id],bad=this.defects.find(d=>d.found&&!d.done&&d.p===id),item=bad?p.items.find(i=>i.id===bad.item):p.items.find(i=>!r.reads[i.id])??p.items[0]
   if(p.train!=null&&!this.inBay(p.train))return 'Train '+(p.train+1)+' is '+this.trainPlace(this.trains[p.train])+'. It has to be '+R.bay.in+' for that.'
   const why=this.mechGo(p.zone,p,item);if(why)return why
   // That is what the hands are at, whatever else is as near.
   this.pickNear(bad?{type:'fix',id:bad.n,d:0}:{type:'check',id,d:0});return null
  },
  // Where the eyes go for a line: its next item, or what needs the repair.
  spotOf(id){
   const p=pointById[id];if(!p)return null
   const r=this.sheet[id],bad=this.defects.find(d=>d.found&&!d.done&&d.p===id);return placeOf(this,p,bad?p.items.find(i=>i.id===bad.item):p.items.find(i=>!r.reads[i.id])??p.items[0])
  },
  // ---- The morning sheet.
  get sheetPoints(){return points.filter(p=>p.train==null||this.trains[p.train].duty!=='off')},
  get sheetLeft(){return this.sheetPoints.filter(p=>!this.sheet[p.id]?.signed)},
  get stoppers(){return this.defects.filter(d=>d.found&&!d.done&&d.kind.stop&&(d.train==null||this.trains[d.train].duty!=='off'))},
  get walkDone(){return !this.sheetLeft.length&&!this.stoppers.length},
  pointDone(p){const r=this.sheet[p.id];return p.items.every(i=>r.reads[i.id])},
  // ---- What the hands are at: {type:'fix',d} | {type:'check',p} |
  // {type:'stores'} | {type:'key',...}, chosen by where the player stands.
  lookRound(){
   const o=this.mech,out=[]
   if(Math.hypot(o.x-stores.x,o.z-stores.z)<1.7&&Math.abs((o.y??P)-stores.y)<.4)out.push({type:'stores',d:0})
   for(const d of this.defects)if(d.found&&!d.done){const p=pointById[d.p],r=this.inReach(p,p.items.find(i=>i.id===d.item));if(r!=null&&!(d.later&&!this.wrenchOn(d)))out.push({type:'fix',id:d.n,d:r-3+(d.later?4:0)})}
   for(const p of points){
    if(this.apart(p))continue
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
   if(q.k==='part')return this.carry===q.part?null:'It needs a part from '+stores.name+': '+parts[q.part]+', bin '+binOf(q.part)+'.'
   if(p.train!=null)return this.reachWhy(p,null)
   if(d.kind.f&&this.ridersWait(d)||this.evac&&!this.evac.clear&&this.locksOut(d))return 'Nothing happens here before the riders are off that train and the crew is off the track.'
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
   if(this.run&&this.opened)for(const d of this.defects)if(!d.done&&d.kind.f&&!R.byTrain.has(d.kind.f)&&d.left<1e8&&(d.left-=dt)<=0)this.raise(d)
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
     if(this.probe?.id!==i.id||this.probe.p!==p.id){this.probe={p:p.id,id:i.id,t:0};const bad=this.defectOn(p.id,i.id);this.event('check:'+i.tool+(bad&&['spin','bar'].includes(i.tool)?':bad':''));if(i.tool==='spin')this.spun={train:p.train,car:i.car,at:this.time,bad:!!bad};if(i.tool==='bar')this.tried={train:p.train,car:i.car,at:this.time}}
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
   d.found=true;d.later=false;this.event('fix:found');log(this,'Found · '+this.defectName(d))
   const f=this.activeFaults.find(f=>f.defect===d)
   if(f?.major&&!f.verdict){f.verdict=true;this.giveVerdict(f)}
   this.picked=null;this.nearAt=-1;return true
  },
  // The line signed. What was measured and passed over is on whoever signed.
  signPoint(){
   const p=this.checking;if(!p)return false
   const r=this.sheet[p.id];if(!this.pointDone(p)){this.tell('Not everything here has been looked at yet: '+p.items.find(i=>!r.reads[i.id]).label+'.');return false}
   if(r.signed)return false
   for(const q of Object.values(r.reads)){const d=this.defects.find(d=>d.n===q.bad&&!d.done&&!d.found);if(d&&!this.missed.includes(d))this.missed.push(d)}
   r.signed=true;r.by='you';r.at=this.time;this.event('fix:sign');this.picked=null;this.nearAt=-1
   if(!this.sheetLeft.length&&this.opening?.full&&!this.opened)feed(this,this.stoppers.length?'The morning sheet is full, but the ride cannot open with: '+this.stoppers.map(d=>this.defectName(d)).join('; ')+'.':R.sheetFull,{who:'Maintenance'})
   return true
  },
  // Written up and left for tonight, or taken up again. A train goes out of
  // service for what it cannot run with.
  putOff(d=this.fixing){
   if(!d||this.wrenchOn(d))return false
   if(d.later){d.later=false;return true}
   if(d.kind.stop&&d.train==null){this.tell('The ride does not open with that: '+d.kind.name.toLowerCase()+'.');return false}
   if(d.kind.stop&&this.trains[d.train].duty!=='off'){const why=this.orderTrain(d.train);if(why){this.tell(why);return false}feed(this,'Train '+(d.train+1)+' is tagged out of service: '+d.kind.name.toLowerCase()+'.',{who:'Maintenance'})}
   d.later=true;log(this,'Put off · '+this.defectName(d));this.picked=null;this.nearAt=-1;return true
  },
  // ---- Done: the ride has it back.
  defectDone(d,by='you'){
   d.done=true;d.doneAt=this.time;const said=d.kind.done.replace('{car}',R.carText?.(d)??(d.car??0)+1)
   if(d.train!=null&&d.car!=null)R.mended(this,d)
   this.repairs.push({at:this.time,name:this.defectName(d),by});log(this,'Repaired · '+this.defectName(d));this.event('fix:good')
   const r=this.sheet[d.p];if(r)delete r.reads[d.item];if(r&&by==='you'&&!r.again&&!r.signed){const p=pointById[d.p],i=p.items.find(i=>i.id===d.item);r.reads[d.item]={text:reading(i.good,hash(p.id+i.id)+d.n),at:this.time,bad:null}}
   for(const f of this.activeFaults)if(f.defect===d&&f.needsTech)this.clearFault(f,said)
   this.nearAt=-1
  },
  // A call that is the player's own to answer.
  ownFault(f){
   if(f.own)return
   f.own=true;f.callAt=this.time;log(this,'Call · '+f.text)
   if(this.role==='maintenance')radio(this,'Booth','Maintenance to '+R.name+': '+f.text.toLowerCase()+'.')
   for(const p of suspects(f.id,f.part,f.train))Object.assign(this.sheet[p.id],{reads:{},signed:false,again:true})
  },
  // ---- The second technician: a fault, or what is left of the sheet.
  helpFault(f){if(!f?.needsTech||f.helper)return false;f.helper=true;f.own=false;f.callAt=null;radio(this,this.role==='maintenance'?'Maintenance':'Booth','Second technician to '+R.name+': '+f.text.toLowerCase()+'.');return true},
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
  // the sheet. How to get to the track and back is the ride's own (accessHint,
  // sheetHint, homeHint).
  get upkeepHint(){
   if(!this.wrench)return null
   const f=this.activeFaults.find(f=>f.own&&f.needsTech),mode=this.opening?.full&&!this.opened&&!this.opening.lock
   const access=(why,after)=>this.accessHint(why,after),get=q=>({title:'Get the part',text:parts[q.part]+', bin '+binOf(q.part)+' in '+stores.name+'.',go:'stores'})
   const repair=(d,why='')=>{const q=d.kind.steps[d.step];return q.k==='part'&&this.carry!==q.part?get(q):{title:'Repair',text:why+this.defectName(d)+'. Next: '+q.text+'.',go:d.p}}
   if(f){
    const d=f.defect,l=suspects(f.id,f.part,f.train)
    if(d?.found){const go=repair(d,f.text+': ');return go.go==='stores'||!this.locksOut(d)?go:access(f.text+': '+this.defectName(d)+'.',go)}
    const next=l.find(p=>!this.pointDone(p)&&!this.gated(p))??l.find(p=>!this.pointDone(p))??l[0],text='Something is behind '+f.text+'. Look at: '+l.map(p=>p.name.toLowerCase()).join(', ')+'. Measure, compare with the limit, mark what is wrong.'
    const own=R.trainHint?.(this,f,next);if(own)return own
    return f.key||next&&this.gated(next)?access(f.text+'.',{title:'Find the cause',text,go:next?.id}):{title:'Find the cause',text,go:next?.id}
   }
   if(mode){
    if(!this.walkDone){const d=this.openDefects.find(d=>d.kind.stop)??this.openDefects[0];if(d)return repair(d);const n=this.sheetLeft;return {title:'Morning sheet · '+(this.sheetPoints.length-n.length)+' of '+this.sheetPoints.length,text:'Next: '+(n[0]?.name??'')+'. Hold H to look and measure, then sign the line.',go:n[0]?.id}}
    const back=this.sheetHint;if(back)return back
   }
   const d=this.openDefects[0];if(d){const go=repair(d);if(go.go==='stores')return go;if(d.train!=null&&!this.inBay(d.train))return {title:'Train '+(d.train+1)+' to '+R.bay.to,text:this.defectName(d)+'. Take the train off (Trains), or put the repair off for now.',go:null};return this.locksOut(d)?access(this.defectName(d)+'.',go):go}
   return this.homeHint
  },
  // For the shift report.
  get upkeepReport(){return {fixed:this.repairs.length,mine:this.repairs.filter(r=>r.by==='you').length,list:this.repairs,open:this.defects.filter(d=>!d.done&&d.found).map(d=>this.defectName(d)),missed:this.missed.map(d=>this.defectName(d)+(d.done?'':' (still there)')),gatesOpen:this.gatesOpenEnd??0,falseCalls:this.falseCalls,overTight:this.overTight}},
  // How a switch that is on its way out looks on the screen.
  headShown(id,side,on){
   if(!this.wrench)return on
   const d=this.defects.find(d=>!d.done&&d.part===id&&d.kind.flick&&(side==null||d.side===side));if(!d)return on
   if(d.kind.flick==='dead')return false
   const w=Math.sin(this.time*5.1+d.n)+Math.sin(this.time*8.7+d.n*3);return w>1.05?!on:on
  }
 }
 return {install,start,methods}
}
