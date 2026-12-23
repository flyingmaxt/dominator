// Hydra's equipment between the rails, as the control system runs it: the
// brake units, the drive tires, the lift chain, the proximity switches and
// the transfer section with its lock pins and its own panel. DOM-free; mixed
// into the simulator by sim.js.
//
// Seen in the player's front-row video (positions in track.js): green brake
// units on the spine all along the brake run, tandem pairs of drive tires
// lying flat with the train's fin between them, blue-capped switches on the
// rails, and the storage track with its walkways and portal frames beside
// the brake run on the exit side. That the track right behind the station
// slides across to it follows from both being the same length and level
// there; how fast, its pins and its panel are taken over from how B&M
// transfer tracks work and from Iron Menace's panel (see REALISM.md).
import {marks,zones,speeds,carS,carHalf,clamps,tyreSets,sensors,blocks,g,at,sAt,rise,rowOffset,CAR,CARS,tableZ,stored,storeTravel} from './track.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const ease=(x,to,rate)=>x<to?Math.min(to,x+rate):Math.max(to,x-rate)
// Sideways travel of the transfer section (m), its speed and the pins' stroke.
export const transferTravel=tableZ
export const tableSpeed=.35,pinTime=1.4
// ---- The panels out on the ride. How many buttons each has, of which kind
// and where is in the video; what they are for is not to be read there: the
// legends follow Iron Menace's transfer panel (photographed by the player) and
// what somebody working at that place needs. Each: its operators by column and
// row as its user sees them. Train forward is toward the station.
export const transferPanel=[
 {id:'estop',kind:'mush',col:0,row:0,label:'E-STOP'},
 {id:'enabled',kind:'pilot',col:1,row:0,color:'green',label:'TRANSFER\nENABLED'},
 {id:'locked',kind:'pilot',col:2,row:0,color:'green',label:'TRACK\nLOCKED'},
 {id:'ride',kind:'pb',color:'black',col:0,row:1,label:'TRACK TO\nRIDE',hold:true,key:'Q'},
 {id:'storage',kind:'pb',color:'black',col:1,row:1,label:'TRACK TO\nSTORAGE',hold:true,key:'Y'},
 {id:'forward',kind:'pb',color:'black',col:0,row:2,label:'TRAIN\nFORWARD',hold:true,key:'C'},
 {id:'reverse',kind:'pb',color:'black',col:1,row:2,label:'TRAIN\nREVERSE',hold:true,key:'Z'},
 {id:'lamps',kind:'pb',color:'black',col:2,row:2,label:'LAMP\nTEST',hold:true,key:'L'}
]
const brakePanel=[
 {id:'open',kind:'pb',color:'black',col:0,row:0,label:'BRAKES\nOPEN',hold:true,key:'Y'},
 {id:'estop',kind:'mush',col:1,row:0,label:'E-STOP'}
]
const liftPanel=[
 {id:'estop',kind:'mush',col:0,row:0,label:'E-STOP'},
 {id:'forward',kind:'pb',color:'black',col:1,row:0,label:'CHAIN\nFORWARD',hold:true,key:'C'},
 {id:'reverse',kind:'pb',color:'black',col:2,row:0,label:'CHAIN\nREVERSE',hold:true,key:'Z'}
]
export const fieldPanels={
 br1:{name:'SERVICE BRAKE PANEL',ops:brakePanel},br2:{name:'SAFETY BRAKE PANEL',ops:brakePanel},
 lift:{name:'LIFT PANEL',ops:liftPanel},transfer:{name:'TRANSFER PANEL',ops:transferPanel}
}
// The brakes a brake panel opens: the service brake ends where the safety
// brake's switches are.
export const ofPanel=(c,id)=>(c.x<-38.6?'br1':'br2')===id
const locals=['br1','br2','lift']

export function installEquipment(s){
 Object.assign(s,{
  // The transfer section: pos 0 in the ride, 1 at the storage track; lock 1 pinned.
  table:{pos:0,cmd:0,lock:1,moving:false},
  transfer:{enabled:false,estop:false,ride:false,storage:false,forward:false,reverse:false,lamps:false},
  // The brake and lift panels; enabled from the PanelView for all three.
  local:{enabled:false,br1:{estop:false,open:false},br2:{estop:false,open:false},lift:{estop:false,forward:false,reverse:false}},
  grips:clamps.map(()=>1),            // 1 closed on the train's fin
  tyreV:tyreSets.map(()=>0),          // drive tire surface speeds, m/s
  made:sensors.map(()=>false),        // proximity switches
  chainV:0,
  // What the control system works out from the switches: where each train's
  // front car last made one (null on the course), when each block was entered,
  // the speed onto the brake run and the time up the lift.
  plcAt:s.trains.map(t=>t.s),blockAt:{},entrySpeed:0,liftTime:0,lastInterval:0
 })
}
const waits=t=>t.phase==='br2Hold'||t.phase==='tableHold'
export const equipmentMethods={
 // Where a train is for the switches and tires: one being pushed off the
 // transfer section has gone back past them.
 localS(t){return t.phase==='shunt'?marks.table-t.st*t.reach:t.s},
 // Where a train's middle stands in the ride's frame while it is on the
 // transfer or the storage track; null on the ride's own track.
 besides(t){
  if(t.phase==='storage'||t.phase==='shunt')return {x:at(marks.table).x-(t.st??1)*t.reach,z:tableZ}
  return t.phase==='tableHold'&&this.table.pos?{x:at(marks.table).x,z:tableZ*this.table.pos}:null
 },
 get tableHome(){return this.table.pos<.0005&&this.table.lock>.995},
 get tableStored(){return this.table.pos>.9995&&this.table.lock>.995},
 get onTransfer(){return this.trains.find(t=>t.phase==='tableHold')||null},
 get stored(){return this.trains.find(t=>t.phase==='storage')||null},
 // The panel works only while TRANSFER MODE is enabled in the booth.
 get transferLive(){return this.desk.power&&this.desk.mode==='transfer'&&this.transfer.enabled&&!this.estopIn&&!this.latched},
 // Nothing left part way: the key may be turned back.
 get transferSecure(){return this.tableHome&&!this.trains.some(t=>t.phase==='shunt'||t.phase==='advance'&&this.desk.mode==='transfer')},
 panelPress(id,on=true){
  const q=this.transfer
  if(id==='estop'){
   if(!on)return false
   if(q.estop){q.estop=false;this.record('TRANSFER PANEL E-STOP PULLED OUT');return true}
   q.estop=true;this.event('panelButton');this.halt('E-STOP PRESSED · TRANSFER PANEL',true);return true
  }
  if(!['ride','storage','forward','reverse','lamps'].includes(id))return false
  q[id]=on;if(!on)return true
  this.event('panelButton');if(id==='lamps')return true
  const track=id==='ride'||id==='storage',why=track?this.moveBlock(id):this.jogBlock(id==='forward'?1:-1)
  if(why){this.refuse((track?'TRACK TO '+id.toUpperCase():id==='forward'?'TRAIN FORWARD':'TRAIN REVERSE')+' REFUSED · '+why);return false}
  return true
 },
 releasePanel(){
  for(const k of ['ride','storage','forward','reverse','lamps'])this.transfer[k]=false
  const l=this.local;l.br1.open=l.br2.open=l.lift.forward=l.lift.reverse=false
 },
 // ---- The brake and lift panels. Their E-stops always work; the rest only
 // with the ride stopped in MANUAL, once the booth has given them control.
 get localEstop(){return locals.find(k=>this.local[k].estop)??null},
 localPress(where,id,on=true){
  const q=this.local[where],name=fieldPanels[where].name
  if(id==='estop'){
   if(!on)return false
   if(q.estop){q.estop=false;this.record(name+' E-STOP PULLED OUT');return true}
   q.estop=true;this.event('panelButton');this.halt('E-STOP PRESSED · '+name,true);return true
  }
  if(!(id in q))return false
  q[id]=on;if(!on)return true
  this.event('panelButton')
  const why=where==='lift'?this.chainJogBlock(id==='forward'?1:-1):this.brakeOpenBlock(where)
  if(why){this.refuse(fieldPanels[where].ops.find(o=>o.id===id).label.replace('\n',' ')+' REFUSED · '+why);return false}
  if(where!=='lift')this.record(name+' · BRAKES OPEN');else this.record('CHAIN JOG '+id.toUpperCase())
  return true
 },
 // Why the booth may not hand control to them, or null.
 get localBlock(){return this.stopBlock||(this.run?'RIDE NOT STOPPED':this.desk.mode!=='manual'?'NOT IN MANUAL':null)},
 get localDead(){return this.localBlock||(!this.desk.power?'CONTROL POWER OFF':!this.local.enabled?'LOCAL PANELS NOT ENABLED':null)},
 brakeOpenBlock(where){
  const why=this.localDead;if(why)return why
  if(this.airBase<60)return 'BRAKE AIR LOW'
  // Opened over a train they would let it roll on down the run.
  return this.trains.some(t=>!['storage','course'].includes(t.phase)&&clamps.some(c=>ofPanel(c,where)&&carS(this.localS(t)).some(k=>Math.abs(k-c.s)<1.7)))?'TRAIN ON THE BRAKE':null
 },
 chainJogBlock(dir){
  const why=this.localDead;if(why)return why
  if(this.supply.ready.lift<1)return 'LIFT DRIVE HAS NO SUPPLY'
  const f=['lift','liftComm','chain'].map(k=>this.fault(k)).find(Boolean);if(f)return f.text
  if(this.local.lift.forward&&this.local.lift.reverse)return 'BOTH DIRECTIONS'
  return dir>0&&this.trains.some(t=>t.phase==='stopped'&&t.resume==='lift'&&t.s>=marks.lift-.02)?'TRAIN AT THE TOP':null
 },
 // Which way the lift panel is creeping the chain: 1, -1 or 0.
 get chainJog(){const q=this.local.lift,d=q.forward?1:q.reverse?-1:0;return d&&!this.chainJogBlock(d)?d:0},
 // Whether one of the brake panels holds brake c open.
 heldOpen(c){return ['br1','br2'].some(k=>this.local[k].open&&ofPanel(c,k)&&!this.brakeOpenBlock(k))},
 // Why the transfer section may not move that way, or null.
 moveBlock(way){
  if(this.stopBlock)return this.stopBlock
  if(this.desk.mode!=='transfer')return 'TRANSFER MODE OFF'
  if(this.supply.ready.tires<1)return 'TIRE DRIVES HAVE NO SUPPLY'
  const joint=zones.table
  if(this.trains.some(t=>t.phase==='shunt'||!['storage','course','tableHold'].includes(t.phase)&&carS(t.s).some(c=>c>joint[0]-carHalf&&c<joint[1]+carHalf)))return 'TRAIN ACROSS THE JOINT'
  const w=this.onTransfer
  if(way==='storage'&&w?.seats.some(x=>x.p))return 'TRAIN NOT EMPTY'
  return this.transfer.ride&&this.transfer.storage?'BOTH DIRECTIONS':null
 },
 // Why a train may not be jogged forward (1) or back (-1), or null. Forward:
 // out of storage onto the section, from where it waits onto the section,
 // from there into the station. Backward the same the other way.
 jogBlock(dir){
  if(this.stopBlock)return this.stopBlock
  if(this.desk.mode!=='transfer')return 'TRANSFER MODE OFF'
  if(this.supply.ready.tires<1)return 'TIRE DRIVES HAVE NO SUPPLY'
  if(this.airBase<100)return 'BRAKE AIR LOW'
  if(this.trains.some(t=>t.phase==='shunt'))return this.tableStored?null:'TRANSFER TRACK NOT LOCKED'
  const w=this.onTransfer,st=this.stationTrain
  if(this.tableStored){
   if(dir<0)return !w?'NO TRAIN ON THE TRANSFER TRACK':this.stored?'STORAGE OCCUPIED':w.seats.some(x=>x.p)?'TRAIN NOT EMPTY':null
   return !this.stored?'NO TRAIN IN STORAGE':w?'TRANSFER TRACK OCCUPIED':null
  }
  if(!this.tableHome)return 'TRANSFER TRACK NOT LOCKED'
  if(this.trains.some(t=>t.phase==='advance'))return null
  const b=this.trains.find(t=>t.phase==='br2Hold')
  if(dir>0){
   if(b)return w?'TRANSFER TRACK OCCUPIED':null
   return !w?'NO TRAIN ON THE TRANSFER TRACK':st?'STATION OCCUPIED':this.floor>.005?'FLOOR NOT DOWN':null
  }
  if(w)return b||this.trains.some(t=>t.phase==='br1Hold')?'WAITING POSITION OCCUPIED':null
  return !st?'NO TRAIN TO REVERSE':b?'WAITING POSITION OCCUPIED':st.seats.some(x=>x.p)?'TRAIN NOT EMPTY':this.floor>.005?'FLOOR NOT DOWN':null
 },
 // -1, 0 or 1: the way the panel is jogging a train just now.
 get jog(){
  const q=this.transfer,dir=(q.forward?1:0)-(q.reverse?1:0)
  return dir&&this.transferLive&&!this.jogBlock(dir)?dir:0
 },
 // Hold to run: letting go stops the section where it is.
 transferStep(dt){
  const b=this.table,q=this.transfer,way=q.storage?'storage':q.ride?'ride':null
  if(way)b.cmd=way==='storage'?1:0
  const to=b.cmd,go=!!way&&b.pos!==to&&this.transferLive&&!this.moveBlock(way)
  if(go){
   if(b.lock>0){
    if(b.lock===1){this.event('pin');this.record('TRANSFER TRACK UNLOCKED')}
    b.lock=Math.max(0,b.lock-dt/pinTime)
   }else{
    if(!b.moving){b.moving=true;this.event('table')}
    b.pos=ease(b.pos,to,dt*tableSpeed/transferTravel)
   }
  }
  if(!go||b.pos===to){if(b.moving){b.moving=false;this.event('tableStop')}}
  // The pins drive home by themselves at either end.
  if((b.pos===0||b.pos===1)&&!go&&b.lock<1&&!this.estopIn){
   if(b.lock===0)this.event('pin')
   b.lock=Math.min(1,b.lock+dt/pinTime)
   if(b.lock===1)this.record('TRANSFER TRACK LOCKED · '+(b.pos?'STORAGE':'RIDE'))
  }
  // Start a train the panel is moving.
  const dir=this.jog
  if(!dir)return
  const w=this.onTransfer,st=this.stationTrain,start=(t,to,text)=>{t.phase='advance';t.to=to;this.record(text);this.event('advance')}
  if(this.tableStored){
   if(dir<0&&w){w.phase='shunt';w.st=0;w.v=0;w.reach=storeTravel;this.record('TRAIN TO STORAGE');this.event('advance')}
   else if(dir>0&&this.stored){const t=this.stored;t.phase='shunt';t.st=1;t.v=0;t.s=marks.table;this.record('TRAIN FROM STORAGE');this.event('advance')}
  }else if(this.tableHome&&!this.trains.some(t=>t.phase==='advance')){
   const b=this.trains.find(t=>t.phase==='br2Hold')
   if(dir>0){if(b)start(b,'table','TRAIN TO TRANSFER TRACK');else if(w)start(w,'station','TRAIN TO STATION')}
   else if(w)start(w,'br2','TRAIN BACK TO WAITING POSITION')
   else if(st){st.unlocked=false;start(st,'table','TRAIN BACK TO TRANSFER TRACK')}
  }
 },
 // A train coming in: the brakes bring it down to a walk over some 20 m, the
 // slope of the run keeps it rolling, and they stop it with its front row
 // just short of the transfer section (all from the video).
 brakeRun(t,dt){
  const slow=sAt(-37.4),cars=carS(t.s)
  t.v+=(-g*cars.reduce((n,c)=>n+rise(c),0)/CARS-.1)*dt
  const left=marks.br1-t.s
  const most=t.s<slow?Math.sqrt(speeds.creep**2+2*1.7*(slow-t.s)):2
  const cap=Math.min(most,Math.sqrt(Math.max(0,2*.5*left)))
  this.braking=t.v>cap
  if(this.braking)t.v=Math.max(cap,t.v-3.4*dt)
  if(left<.03||left<.2&&t.v<.08){t.s=marks.br1;t.v=0;return true}
  t.v=Math.max(t.v,.06)
  return false
 },
 // Whether the next train may roll on from the safety brake to the station.
 wayOn(t){return this.run&&!this.latched&&!this.estopIn&&this.tableHome&&this.desk.mode!=='transfer'&&!this.trains.some(o=>o!==t&&o.phase!=='storage'&&o.phase!=='course'&&carS(o.s).some(c=>c>=zones.br2[0]-carHalf-4.5&&c<zones.br2[1]+carHalf))},
 // ---- What moves: brakes, tires, chain and the switches.
 equipmentStep(dt){
  const air=this.desk.power&&!this.estopIn&&!this.latched&&this.airBase>60
  this.brakeTestStep(dt,clamps.length)
  // Closed on a standing train and whenever their air is off; open under one
  // that is rolling through.
  clamps.forEach((c,i)=>{
   const near=t=>carS(this.localS(t)).some(k=>Math.abs(k-c.s)<1.7)
   const pass=air&&this.heldOpen(c)||air&&this.trains.some(t=>!['storage','course'].includes(t.phase)&&(t.phase==='br1'&&!this.braking||['br2','advance','shunt'].includes(t.phase))&&Math.abs(t.v)>.02&&near(t))
   this.grips[i]=ease(this.grips[i],pass||this.inTest(i)?0:1,dt/.3)
  })
  // Tires run at the train's speed under it and spin up just ahead of it.
  tyreSets.forEach((d,i)=>{
   let v=0,on=false
   for(const t of this.trains){
    if(!['br2','advance','depart','entry','shunt'].includes(t.phase))continue
    const lead=t.v<0?-1:1,s=this.localS(t)
    if(!carS(s).some(c=>lead*(d.s-c)>-1.1&&lead*(d.s-c)<3.4))continue
    on=true;if(Math.abs(t.v)>Math.abs(v))v=t.v
   }
   this.tyreV[i]=ease(this.tyreV[i],air||!on?v:0,dt*2.4)
  })
  const up=this.trains.find(t=>t.phase==='lift')
  if(up&&up.v<=speeds.chain+.01&&up.s<marks.lift+2)this.chainV=up.v
  else this.chainV=ease(this.chainV,this.chainTarget||this.chainJog*speeds.liftJog,dt*(this.chainTarget||this.chainJog?1.2:5))
  const was=[...this.made]
  sensors.forEach((p,i)=>{
   this.made[i]=this.trains.some(t=>t.phase!=='storage'&&(!p.table||this.tableHome||!waits(t))&&carS(this.localS(t)).some(c=>Math.abs(c-p.s)<.62))
  })
  const made=id=>{const i=sensors.findIndex(p=>p.id===id);return this.made[i]&&!was[i]}
  // Timed from the front car's edge; the others make the switch again.
  if(made('PX1'))this.pxIn??=this.time
  if(made('PX2')&&this.pxIn!=null){this.entrySpeed=5.8/Math.max(.05,this.time-this.pxIn);this.pxIn=null}
  if(made('PX16')){this.pxLift??=this.time}
  if(made('PX19')&&this.pxLift!=null){this.liftTime=this.time-this.pxLift;this.pxLift=null}
  for(const t of this.trains){
   if(t.phase==='course'){this.plcAt[t.id]=null;continue}
   if(t.phase==='shunt'||t.phase==='storage')continue
   const front=t.s+rowOffset(0);let seen=null
   for(const p of sensors)if(p.s<=front+.62&&(seen==null||p.s>seen))seen=p.s
   this.plcAt[t.id]=(seen??front)-rowOffset(0)
  }
  for(const b of blocks){const on=this.occupied(b.id);if(!on)delete this.blockAt[b.id];else this.blockAt[b.id]??=this.time}
 }
}
