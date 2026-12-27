// Superman's equipment between the rails, as the control system runs it: the
// brakes, the drive tires, the lift chain, the proximity switches and the
// transfer track with its lock pins and its own panel. DOM-free; mixed into
// the simulator by sim.js.
//
// Measured (track.js): the transfer track hangs from an overhead frame and
// slides sideways, toward the parking lot, to one of two storage tracks. Its
// speed, its pins and its panel are taken over from how such tracks work
// elsewhere and from Iron Menace's panel. Known from the operators' video: the
// box at the foot of the lift, read off its photo: EMERGENCY STOP, JOG LIFT
// and JOG FEEDER one above the other, the feeder being the drive tires below
// the chain. They hold a jog button together with LIFT START at the desk to
// creep a train on; here MANUAL on the desk is enough, as one player cannot
// be in both places. And brakes can be worked from the PanelView's manual
// pages (REALISM.md).
import {marks,zones,speeds,carS,carHalf,clamps,tyreSets,sensors,blocks,g,L,sAt,at,rowOffset,CARS,half,joints,lanes,stored,storeTravel,wrap,slope,drag} from './track.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const ease=(x,to,rate)=>x<to?Math.min(to,x+rate):Math.max(to,x-rate)
// Where the transfer track lines up: 0 the ride, then the storage tracks.
export const stops=[0,...lanes]
export const tableSpeed=.3,pinStroke=1.4
// ---- The panels out on the ride. Each: its operators by column and row as its
// user sees them. Train forward is toward the station.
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
const liftPanel=[
 {id:'estop',kind:'mush',col:0,row:0,label:'EMERGENCY STOP'},
 {id:'lift',kind:'pb',color:'green',col:0,row:1,label:'JOG LIFT',hold:true,key:'C'},
 {id:'feeder',kind:'pb',color:'green',long:1.4,col:0,row:2,label:'JOG FEEDER',hold:true,key:'Z'}
]
export const fieldPanels={lift:{name:'LIFT BOX',ops:liftPanel},transfer:{name:'TRANSFER PANEL',ops:transferPanel}}
const locals=['lift']

export function installEquipment(s){
 Object.assign(s,{
  // The transfer track: z its place sideways, to the stop it is on its way to;
  // lock 1 pinned.
  table:{z:0,to:0,lock:1,moving:false},
  transfer:{enabled:false,estop:false,ride:false,storage:false,forward:false,reverse:false,lamps:false},
  local:{lift:{estop:false,lift:false,feeder:false}},
  // The PanelView's manual page: which brakes it holds open.
  manual:{on:false,sv1:false,sv2:false,sf:false},
  grips:clamps.map(()=>1),            // 1 closed on the train's fin
  tyres:tyreSets.map(()=>0),          // drive tire surface speeds, m/s
  made:sensors.map(()=>false),        // proximity switches
  chainV:0,
  // What the control system works out from the switches: where each train's
  // front car last made one (null on the course), when each block was entered,
  // the speed onto the service brake and the time up the lift.
  plcAt:s.trains.map(t=>t.s),blockAt:{},entrySpeed:0,liftTime:0,lastInterval:0
 })
}
const waits=t=>t.phase==='sfHold'||t.phase==='tableHold'
export const equipmentMethods={
 // Where a train is for the switches and tires: one being pushed off the
 // transfer track has gone back past them.
 localS(t){return t.phase==='shunt'?marks.table-t.st*storeTravel:t.s},
 // Where a train's middle stands in the ride's frame while it is on the
 // transfer or a storage track; null on the ride's own track.
 besides(t){
  const x=at(marks.table).x
  if(t.phase==='storage'||t.phase==='shunt')return {x:x-(t.st??1)*storeTravel,z:lanes[t.lane]}
  return t.phase==='tableHold'&&this.table.z?{x,z:this.table.z}:null
 },
 // What trackwork.js reads.
 brakeShut(id){let n=0,k=0;clamps.forEach((c,i)=>{if(c.brake===id){n++;k+=this.grips[i]}});return k/n},
 tyreV(id){return this.tyres[tyreSets.findIndex(d=>d.id===id)]??0},
 isMade(id){return this.made[sensors.findIndex(p=>p.id===id)]},
 // The transfer track's place as its switches tell it.
 get tableStop(){return stops.findIndex(z=>Math.abs(this.table.z-z)<.002)},
 get tableAt(){const i=this.tableStop;return i<0?'between':i?'storage '+i:'ride'},
 get tableHome(){return this.tableStop===0&&this.table.lock>.995},
 // The storage track it is lined up and locked with (0, 1), or null.
 get tableStored(){const i=this.tableStop;return i>0&&this.table.lock>.995?i-1:null},
 get onTransfer(){return this.trains.find(t=>t.phase==='tableHold')||null},
 storedIn(lane){return this.trains.find(t=>t.phase==='storage'&&t.lane===lane)||null},
 get stored(){return this.trains.find(t=>t.phase==='storage')||null},
 toStorage(t,lane){Object.assign(t,{phase:'storage',lane,st:1,v:0,s:marks.table});t.up.fill(1);t.pins.fill(1);t.tilt=1},
 // The panel works only while TRANSFER is enabled in the booth.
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
  const was=q[id];q[id]=on;if(!on){if(id==='ride'||id==='storage')q.from=null;return true}
  this.event('panelButton');if(id==='lamps')return true
  const track=id==='ride'||id==='storage',why=track?this.moveBlock(id):this.jogBlock(id==='forward'?1:-1)
  if(track&&!was){const i=this.tableStop;q.from=i<0?null:i}
  if(why){this.refuse((track?'TRACK TO '+id.toUpperCase():id==='forward'?'TRAIN FORWARD':'TRAIN REVERSE')+' REFUSED · '+why);return false}
  return true
 },
 releasePanel(){
  for(const k of ['ride','storage','forward','reverse','lamps'])this.transfer[k]=false
  this.transfer.from=null;this.local.lift.lift=this.local.lift.feeder=false
 },
 // ---- The box at the foot of the lift. Its E-stop always works; the jog
 // buttons only with the ride stopped in MANUAL, JOG LIFT for the chain, JOG
 // FEEDER for the tires below it.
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
  const why=this.liftJogBlock(id)
  if(why){this.refuse(fieldPanels[where].ops.find(o=>o.id===id).label.replace('\n',' ')+' REFUSED · '+why);return false}
  this.record(id==='lift'?'JOG LIFT':'JOG FEEDER');return true
 },
 liftJogBlock(id){
  const why=this.stopBlock||(!this.desk.power?'CONTROL POWER OFF':this.run?'RIDE NOT STOPPED':this.desk.mode!=='manual'?'NOT IN MANUAL':null);if(why)return why
  if(this.supply.ready.lift<1)return 'LIFT DRIVE HAS NO SUPPLY'
  const f=['lift','liftComm','chain'].map(k=>this.fault(k)).find(Boolean);if(f)return f.text
  return id==='lift'&&this.trains.some(t=>t.phase==='stopped'&&t.resume==='lift'&&t.s>=marks.lift-.02)?'TRAIN AT THE TOP':null
 },
 // What the box is creeping just now.
 get chainJog(){return this.local.lift.lift&&!this.liftJogBlock('lift')},
 get jogFeeder(){return this.local.lift.feeder&&!this.liftJogBlock('feeder')},
 // A train stopped on its way up that goes along: on the tires, or on the
 // chain (whose tires below turn with it).
 jogged(t){return t.phase==='stopped'&&(t.resume==='lift'&&this.chainJog||t.resume==='entry'&&this.jogFeeder)},
 // ---- MANUAL RIDE ACTIVATION on the PanelView: the ride stopped in MANUAL.
 get manualBlock(){return this.stopBlock||(this.run?'RIDE NOT STOPPED':this.desk.mode!=='manual'?'NOT IN MANUAL':null)},
 manualOff(){const q=this.manual;if(q.on)this.record('MANUAL RIDE ACTIVATION OFF');Object.assign(q,{on:false,sv1:false,sv2:false,sf:false});this.releasePanel()},
 brakeOpenBlock(id){
  const why=this.manualBlock||(!this.manual.on?'MANUAL ACTIVATION OFF':null);if(why)return why
  if(this.airBase<60)return 'BRAKE AIR LOW'
  // Opened over a train they would let it roll on.
  return this.trains.some(t=>!['storage','course'].includes(t.phase)&&clamps.some(c=>c.brake===id&&this.atSpot(t,c)))?'TRAIN ON THE BRAKE':null
 },
 atSpot(t,c,room=1.6){return carS(this.localS(t)).some(k=>{const d=Math.abs(wrap(k)-c.s);return Math.min(d,L-d)<room})},
 // Why the transfer track may not move that way, or null.
 moveBlock(way){
  if(this.stopBlock)return this.stopBlock
  if(this.desk.mode!=='transfer')return 'TRANSFER OFF'
  if(this.supply.ready.tires<1)return 'TIRE DRIVES HAVE NO SUPPLY'
  const joint=zones.table
  if(this.trains.some(t=>t.phase==='shunt'||!['storage','course','tableHold'].includes(t.phase)&&carS(t.s).some(c=>c>joint[0]-carHalf&&c<joint[1]+carHalf)))return 'TRAIN ACROSS THE JOINT'
  const w=this.onTransfer
  if(way==='storage'&&w?.seats.some(x=>x.p))return 'TRAIN NOT EMPTY'
  return this.transfer.ride&&this.transfer.storage?'BOTH DIRECTIONS':null
 },
 // Why a train may not be jogged forward (1) or back (-1), or null. Its seats
 // are up: sitting, they would hang into the walkway behind the station.
 jogBlock(dir){
  if(this.stopBlock)return this.stopBlock
  if(this.desk.mode!=='transfer')return 'TRANSFER OFF'
  if(this.supply.ready.tires<1)return 'TIRE DRIVES HAVE NO SUPPLY'
  if(this.airBase<100)return 'BRAKE AIR LOW'
  const lane=this.tableStored
  if(this.trains.some(t=>t.phase==='shunt'))return lane!=null?null:'TRANSFER TRACK NOT LOCKED'
  const w=this.onTransfer,st=this.stationTrain
  if(lane!=null){
   const in1=this.storedIn(lane)
   if(dir<0)return !w?'NO TRAIN ON THE TRANSFER TRACK':in1?'STORAGE OCCUPIED':w.seats.some(x=>x.p)?'TRAIN NOT EMPTY':null
   return !in1?'NO TRAIN IN STORAGE':w?'TRANSFER TRACK OCCUPIED':null
  }
  if(!this.tableHome)return 'TRANSFER TRACK NOT LOCKED'
  if(this.trains.some(t=>t.phase==='advance'))return null
  const b=this.trains.find(t=>t.phase==='sfHold')
  if(dir>0){
   if(b)return w?'TRANSFER TRACK OCCUPIED':null
   return !w?'NO TRAIN ON THE TRANSFER TRACK':st?'STATION OCCUPIED':this.floor>.005?'FLOOR NOT DOWN':null
  }
  if(w)return b||this.trains.some(t=>t.phase==='svHold')?'SAFETY BRAKE OCCUPIED':null
  return !st?'NO TRAIN TO REVERSE':b?'SAFETY BRAKE OCCUPIED':st.seats.some(x=>x.p)?'TRAIN NOT EMPTY':this.floor>.005?'FLOOR NOT DOWN':st.up.some(u=>u<1)||st.pins.some(p=>p<1)||this.sam>0?'CHASSIS NOT UP':null
 },
 // -1, 0 or 1: the way the panel is jogging a train just now.
 get jog(){
  const q=this.transfer,dir=(q.forward?1:0)-(q.reverse?1:0)
  return dir&&this.transferLive&&!this.jogBlock(dir)?dir:0
 },
 // Hold to run: letting go stops the track where it is; it stops by itself at
 // the next place it lines up, and goes on past it after a new press.
 transferStep(dt){
  const b=this.table,q=this.transfer,way=q.storage?'storage':q.ride?'ride':null
  if(way){
   const next=way==='storage'?stops.findIndex((z,i)=>z<b.z-.002&&i!==q.from):stops.findLastIndex((z,i)=>z>b.z+.002&&i!==q.from)
   if(this.tableStop<0||q.from===this.tableStop)b.to=next<0?b.to:next
  }
  const goal=stops[b.to],go=!!way&&b.z!==goal&&this.transferLive&&!this.moveBlock(way)
  if(go){
   if(b.lock>0){
    if(b.lock===1){this.event('pin');this.record('TRANSFER TRACK UNLOCKED')}
    b.lock=Math.max(0,b.lock-dt/pinStroke)
   }else{
    if(!b.moving){b.moving=true;this.event('table')}
    b.z=ease(b.z,goal,dt*tableSpeed)
   }
  }
  if(!go||b.z===goal){if(b.moving){b.moving=false;this.event('tableStop')}}
  // The pins drive home by themselves wherever it lines up.
  const i=this.tableStop
  if(i>=0&&!go&&b.lock<1&&!this.estopIn){
   if(b.lock===0)this.event('pin')
   b.lock=Math.min(1,b.lock+dt/pinStroke)
   if(b.lock===1)this.record('TRANSFER TRACK LOCKED · '+(i?'STORAGE '+i:'RIDE'))
  }
  // Start a train the panel is moving.
  const dir=this.jog
  if(!dir)return
  const w=this.onTransfer,st=this.stationTrain,lane=this.tableStored,start=(t,to,text)=>{t.phase='advance';t.to=to;this.record(text);this.event('advance')}
  if(lane!=null){
   const t=this.storedIn(lane)
   if(dir<0&&w){Object.assign(w,{phase:'shunt',st:0,v:0,lane});this.record('TRAIN TO STORAGE '+(lane+1));this.event('advance')}
   else if(dir>0&&t){Object.assign(t,{phase:'shunt',st:1,v:0,s:marks.table});this.record('TRAIN FROM STORAGE '+(lane+1));this.event('advance')}
  }else if(this.tableHome&&!this.trains.some(t=>t.phase==='advance')){
   const b=this.trains.find(t=>t.phase==='sfHold')
   if(dir>0){if(b)start(b,'table','TRAIN TO TRANSFER TRACK');else if(w)start(w,'station','TRAIN TO STATION')}
   else if(w)start(w,'sf','TRAIN BACK TO SAFETY BRAKE')
   else if(st){st.raised=false;start(st,'table','TRAIN BACK TO TRANSFER TRACK')}
  }
 },
 // Jogged from the transfer panel, either way, only while it is held, to the
 // next place a train can stand.
 jogTrain(t,dt,toward){
  const dir=this.jog,to=marks[t.to]??t.s,left=dir*(to-t.s)
  if(dir&&left<=0&&t.s!==to){t.to=dir>0?(t.s<marks.table?'table':'station'):t.s>marks.table?'table':'sf';return}
  toward(dir*Math.min(speeds.jog,Math.sqrt(Math.max(0,.7*left))+.03),dir?.5:1.5)
  if(dir&&left<.03){
   t.v=0;t.s=to
   if(t.to==='station')this.arrived(t)
   else{t.phase=t.to+'Hold';this.record('TRAIN '+(t.to==='table'?'ON TRANSFER TRACK':'IN SAFETY BRAKE'));this.event('brakeClose')}
  }
 },
 shuntTrain(t,dt,toward){
  const dir=-this.jog,left=(dir>0?1-t.st:t.st)*storeTravel
  toward(dir*Math.min(speeds.jog,Math.sqrt(Math.max(0,.7*left))+.03),dir?.5:1.5)
  t.st=clamp(t.st+t.v*dt/storeTravel,0,1)
  if(t.st>=1&&t.v>0){t.v=0;t.phase='storage';this.record('TRAIN STORED');this.event('brakeClose')}
  if(t.st<=0&&t.v<0){t.v=0;t.phase='tableHold';t.s=marks.table;this.record('TRAIN ON TRANSFER TRACK');this.event('brakeClose')}
 },
 // ---- Coming in. The service brake lets a train through at the speed the turn
 // wants while the safety brake is free; otherwise it stops it here.
 serviceBrake(t,dt){
  const stop=!this.sfFree(t),left=marks.sv-t.s
  t.v+=(-g*slope(t.s)-drag.roll-drag.air*t.v*t.v)*dt
  const cap=stop?Math.sqrt(Math.max(0,2*2.4*left)):speeds.through
  this.braking=t.v>cap||stop&&left<14
  if(t.v>cap)t.v=Math.max(cap,t.v-6*dt)
  if(stop&&(left<.05||left<.3&&t.v<.1)){t.s=marks.sv;t.v=0;return true}
  t.v=Math.max(t.v,stop?.08:2);return false
 },
 // The safety brake takes the rest of the speed and stops the train short of
 // the transfer track.
 safetyBrake(t,dt){
  const s=t.s>L/2?t.s-L:t.s,left=marks.sf-s,front=s+rowOffset(0)
  t.v+=(-g*slope(t.s)-drag.roll)*dt
  const cap=front<1.2?99:Math.sqrt(Math.max(0,2*2.3*left))
  this.slowing=t.v>cap||left<9
  if(t.v>cap)t.v=Math.max(cap,t.v-6*dt)
  if(left<.04||left<.3&&t.v<.1){t.s=marks.sf;t.v=0;return true}
  t.v=Math.max(t.v,.08);return false
 },
 // ---- What moves: brakes, tires, chain and the switches.
 equipmentStep(dt){
  const air=this.desk.power&&!this.estopIn&&!this.latched&&this.airBase>60
  this.brakeTestStep(dt,clamps.length)
  // Closed on a standing train and whenever their air is off; open under one
  // that is rolling through.
  clamps.forEach((c,i)=>{
   const pass=air&&this.manual[c.brake]&&this.manual.on||air&&this.trains.some(t=>(t.phase==='sv'&&!this.braking||t.phase==='sf'&&!this.slowing||['turn','advance','shunt'].includes(t.phase))&&Math.abs(t.v)>.02&&this.atSpot(t,c))
   this.grips[i]=ease(this.grips[i],pass||this.inTest(i)?0:1,dt/.3)
  })
  // Tires run at the train's speed under it and spin up just ahead of it.
  tyreSets.forEach((d,i)=>{
   let v=0,on=false
   for(const t of this.trains){
    if(!['turn','sf','advance','depart','entry','shunt'].includes(t.phase)&&!this.jogged(t))continue
    const lead=t.v<0?-1:1,s=this.localS(t)
    if(!carS(s).some(c=>lead*(d.s-wrap(c))>-1.3&&lead*(d.s-wrap(c))<4))continue
    on=true;if(Math.abs(t.v)>Math.abs(v))v=t.v
   }
   if(/^FM/.test(d.id)&&!on){
    if(this.chainOn&&this.trains.some(t=>t.phase==='depart')){v=speeds.feed;on=true}
    else if(this.jogFeeder){v=speeds.liftJog;on=true}
   }
   this.tyres[i]=ease(this.tyres[i],air||!on?v:0,dt*2.4)
  })
  const up=this.trains.find(t=>t.phase==='lift')
  if(up&&up.v<=speeds.chain+.01&&up.s<marks.lift+2)this.chainV=up.v
  else this.chainV=ease(this.chainV,this.chainTarget||(this.chainJog?speeds.liftJog:0),dt*(this.chainTarget||this.chainJog?1.2:5))
  const was=[...this.made]
  sensors.forEach((p,i)=>{
   this.made[i]=this.trains.some(t=>t.phase!=='storage'&&(!p.table||this.tableHome||!waits(t)||t.phase==='tableHold')&&this.atSpot(t,p,.62))
  })
  const made=id=>{const i=sensors.findIndex(p=>p.id===id);return this.made[i]&&!was[i]}
  // Timed from the front car's edge; the others make the switch again.
  const px=id=>sensors.find(p=>p.id===id).s
  if(made('PX14'))this.pxIn??=this.time
  if(made('PX15')&&this.pxIn!=null){this.entrySpeed=(px('PX15')-px('PX14'))/Math.max(.05,this.time-this.pxIn);this.pxIn=null}
  if(made('PX11'))this.pxLift??=this.time
  if(made('PX13')&&this.pxLift!=null){this.liftTime=this.time-this.pxLift;this.pxLift=null}
  for(const t of this.trains){
   if(t.phase==='course'){this.plcAt[t.id]=null;continue}
   if(t.phase==='shunt'||t.phase==='storage')continue
   const front=wrap(t.s+rowOffset(0));let seen=null
   for(const p of sensors)if(p.s<=front+.62&&(seen==null||p.s>seen))seen=p.s
   this.plcAt[t.id]=wrap((seen??front)-rowOffset(0))
  }
  for(const b of blocks){const on=this.occupied(b.id);if(!on)delete this.blockAt[b.id];else this.blockAt[b.id]??=this.time}
 }
}
export {joints,stored,sAt,half,CARS}
