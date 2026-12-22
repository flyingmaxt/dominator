// Iron Menace's equipment between the rails, as the control system runs it:
// the retractable magnetic brake fins, the clamp brakes, the drive tyres, the
// chain, the proximity switches and the transfer section with its lock pins
// and its own panel. DOM-free; mixed into the simulator by sim.js.
//
// Seen in the player's front-row videos (positions in track.js): eight or so
// magnetic brake sections with white fins (the player: retractable), two
// clamp brakes ahead of the transfer joint and one on the transfer section,
// drive tyres in tandem pairs with a gearmotor each, green proximity
// switches along the centre bar, on the rails and beside the chain, a pin
// lock and a hook at the transfer joint, and the transfer panel in a grey
// cabinet over the handrail of the transfer section, exit side. When each
// one works, and how fast, is a reconstruction (see REALISM.md).
import {marks,zones,chainOut,speeds,carS,carHalf,magnets,clamps,tyreSets,sensors,blocks,g,at,rise,CAR,CARS} from './track.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const ease=(x,to,rate)=>x<to?Math.min(to,x+rate):Math.max(to,x-rate)
// Sideways travel of the transfer section and forward travel of a train from
// it into the maintenance bay (m); the section's speed and the pins' stroke.
export const transferTravel=9.6,storeTravel=11
export const tableSpeed=.5,pinTime=1.4
// Magnetic braking per second at full fin overlap: fitted so a train comes
// off the slope at walking pace, as in the video.
const magnetic=.62
// Transfer panel, from the video and the player's photograph: a green lamp
// lit, a second lamp dark, a shrouded stop on a yellow square; a button and a
// black selector; two more buttons, all guarded 800Ts with green lenses (the
// player), so far down their guards that they photograph nearly black. The legends cannot be read, so
// what each one says and does follows common practice (see REALISM.md).
export const transferPanel=[
 {id:'power',kind:'pilot',col:0,row:0,color:'green',label:'CONTROL\nPOWER'},
 {id:'enabled',kind:'pilot',col:1,row:0,color:'green',label:'TRANSFER\nENABLED'},
 {id:'estop',kind:'mush',col:2,row:0,label:'E-STOP'},
 {id:'move',kind:'pb',color:'green',col:1,row:1,label:'TRACK\nMOVE',hold:true,key:'Y'},
 {id:'select',kind:'sel',col:2,row:1,label:'RIDE  STORAGE',key:'Q'},
 {id:'reverse',kind:'pb',color:'green',col:1,row:2,label:'TRAIN\nREVERSE',hold:true,key:'Z'},
 {id:'forward',kind:'pb',color:'green',col:2,row:2,label:'TRAIN\nFORWARD',hold:true,key:'C'}
]

// The panel at the top of the lift, from the front-row video: a shrouded stop
// on a yellow plate with two guarded green buttons under it on green, and a
// second cabinet below with a red and yellow isolator. Its legends cannot be
// read. A pair of alike buttons under a stop is taken for the lift's jog,
// forward and reverse (the player; other coasters' maintenance buttons are
// described as lift jog up and down). For a stopped ride, to creep the chain
// past someone looking at it, or a stopped train up to the edge.
export const liftPanel=[
 {id:'estop',kind:'mush',col:0,row:0,label:'E-STOP'},
 {id:'forward',kind:'pb',color:'green',col:0,row:1,label:'LIFT JOG\nFORWARD',hold:true,key:'C'},
 {id:'reverse',kind:'pb',color:'green',col:0,row:2,label:'LIFT JOG\nREVERSE',hold:true,key:'Z'}
]

export function installEquipment(s){
 Object.assign(s,{
  crest:{enabled:false,estop:false,forward:false,reverse:false,isolated:false},
  // The transfer section: pos 0 in the ride, 1 at the bay; lock 1 pinned.
  table:{pos:0,cmd:0,lock:1,moving:false},
  transfer:{enabled:false,estop:false,select:'ride',move:false,forward:false,reverse:false},
  fins:magnets.map(()=>1),            // 1 raised (braking), 0 retracted
  grips:clamps.map(()=>1),            // 1 closed on the train's fin
  tyreV:tyreSets.map(()=>0),          // drive tyre surface speeds, m/s
  made:sensors.map(()=>false),        // proximity switches
  chainV:0,
  // What the control system works out from the switches: where each train's
  // first car last made one (null on the course), when each block was entered,
  // the speed onto the brake run and the time up the lift.
  plcAt:s.trains.map(t=>t.s),blockAt:{},entrySpeed:0,liftTime:0,lastInterval:0
 })
}
export const equipmentMethods={
 // The train's place along the track the switches and tyres see: a train
 // being moved off the transfer section into the bay has rolled on past.
 localS(t){return t.phase==='shunt'?marks.br2+t.st*storeTravel:t.s},
 get tableHome(){return this.table.pos<.0005&&this.table.lock>.995},
 get tableStored(){return this.table.pos>.9995&&this.table.lock>.995},
 get onTransfer(){return this.trains.find(t=>t.phase==='br2Hold')||null},
 get stored(){return this.trains.find(t=>t.phase==='storage')||null},
 // The panel works only in TRANSFER mode, once the booth has enabled it.
 get transferLive(){return this.desk.power&&this.desk.mode==='transfer'&&this.transfer.enabled&&!this.estopIn&&!this.latched},
 // Nothing left part way: the key may leave TRANSFER.
 get transferSecure(){return this.tableHome&&!this.trains.some(t=>t.phase==='shunt'||t.phase==='advance'&&this.desk.mode==='transfer')},
 // ---- The panel's operators.
 panelPress(id,on=true){
  const q=this.transfer
  if(id==='estop'){
   if(!on)return false
   if(q.estop){q.estop=false;this.record('TRANSFER PANEL E-STOP PULLED OUT');return true}
   q.estop=true;this.event('panelButton');this.halt('E-STOP PRESSED · TRANSFER PANEL',true);return true
  }
  if(!['move','forward','reverse'].includes(id))return false
  q[id]=on;if(!on)return true
  this.event('panelButton')
  const why=id==='move'?this.moveBlock:this.jogBlock(id==='forward'?1:-1)
  if(why){this.refuse((id==='move'?'TRACK MOVE':id==='forward'?'TRAIN FORWARD':'TRAIN REVERSE')+' REFUSED · '+why);return false}
  return true
 },
 panelTurn(){
  const q=this.transfer;q.select=q.select==='ride'?'storage':'ride'
  this.event('panelButton');this.record('TRANSFER PANEL · '+q.select.toUpperCase()+' SELECTED');return true
 },
 releasePanel(){this.transfer.move=this.transfer.forward=this.transfer.reverse=this.crest.forward=this.crest.reverse=false},
 // ---- The lift panel. The booth hands it control with the ride stopped in
 // MANUAL; the ride cannot start until the booth takes it back.
 liftPress(id,on=true){
  const q=this.crest
  if(id==='estop'){
   if(!on)return false
   this.event('liftButton')
   if(q.estop){q.estop=false;this.record('LIFT PANEL E-STOP PULLED OUT');return true}
   q.estop=true;this.halt('E-STOP PRESSED · LIFT PANEL',true);return true
  }
  if(id!=='forward'&&id!=='reverse')return false
  q[id]=on;if(!on)return true
  this.event('liftButton')
  const why=this.liftJogBlock(id==='forward'?1:-1)
  if(why){this.refuse('LIFT JOG REFUSED · '+why);return false}
  return true
 },
 // The isolator cuts the lift and crest drives' supply; its contact tells the
 // control system.
 isolate(value){
  const q=this.crest
  if(this.evac?.lock)return this.refuse('LIFT DRIVES LOCKED OUT')
  q.isolated=value??!q.isolated;this.event('isolator')
  if(q.isolated&&this.run){this.alarm('LIFT DRIVES ISOLATED');this.halt('LIFT DRIVES ISOLATED',false)}
  else this.record('LIFT DRIVES '+(q.isolated?'ISOLATED':'SUPPLY ON'),q.isolated)
  return true
 },
 get liftPanelBlock(){
  if(this.estopIn||this.latched)return 'E-STOP'
  if(this.run)return 'RIDE NOT STOPPED'
  if(this.desk.mode!=='manual')return 'NOT IN MANUAL'
  return null
 },
 // Why the chain may not creep that way, or null. In reverse a train on the
 // slope stays on its anti-rollbacks while the chain runs back from under it,
 // but the crest tires would push one back into them.
 liftJogBlock(dir){
  const why=this.liftPanelBlock||(!this.desk.power?'CONTROL POWER OFF':!this.crest.enabled?'PANEL NOT ENABLED':null);if(why)return why
  if(this.crest.isolated)return 'LIFT DRIVES ISOLATED'
  if(this.supply.ready.lift<1)return 'LIFT DRIVE HAS NO SUPPLY'
  const f=this.fault('lift')||this.fault('liftComm')||this.fault('chain');if(f)return f.text
  if(this.crest.forward&&this.crest.reverse)return 'BOTH DIRECTIONS'
  if(this.holding)return 'TRAIN HELD AT THE EDGE'
  return dir<0&&this.trains.some(t=>t.phase==='stopped'&&t.resume==='crest')?'TRAIN ON CREST DRIVE':null
 },
 // Which way it is creeping: 1, -1 or 0.
 get crestJog(){
  const q=this.crest,d=q.forward?1:q.reverse?-1:0
  return d&&!this.liftJogBlock(d)?d:0
 },
 // Why the transfer section may not move, or null.
 get moveBlock(){
  if(this.estopIn||this.latched)return 'E-STOP'
  if(this.desk.mode!=='transfer')return 'NOT IN TRANSFER'
  if(!this.transfer.enabled)return 'PANEL NOT ENABLED'
  if(this.supply.ready.tires<1)return 'TIRE DRIVES HAVE NO SUPPLY'
  const joint=zones.table
  if(this.trains.some(t=>{
   if(t.phase==='storage'||t.phase==='course'||t.phase==='br2Hold')return false
   if(t.phase==='shunt')return true
   return joint.some(j=>carS(t.s).some(c=>Math.abs(c-j)<1.3))||carS(t.s).some(c=>c>joint[0]&&c<joint[1])
  }))return 'TRAIN ACROSS THE JOINT'
  const w=this.onTransfer
  if(w?.v)return 'TRAIN MOVING'
  if(this.transfer.select==='storage'&&w?.seats.some(x=>x.p))return 'TRAIN NOT EMPTY'
  return null
 },
 // Why a train may not be jogged forward (1) or back (-1), or null.
 jogBlock(dir){
  if(this.estopIn||this.latched)return 'E-STOP'
  if(this.desk.mode!=='transfer')return 'NOT IN TRANSFER'
  if(!this.transfer.enabled)return 'PANEL NOT ENABLED'
  if(this.supply.ready.tires<1)return 'TIRE DRIVES HAVE NO SUPPLY'
  if(this.airBase<100)return 'BRAKE AIR LOW'
  if(this.trains.some(t=>t.phase==='shunt'))return this.tableStored?null:'TRANSFER TRACK NOT LOCKED'
  const mid=this.trains.some(t=>t.phase==='advance')
  const w=this.onTransfer,st=this.stationTrain
  if(this.tableStored){
   if(dir>0)return !w?'NO TRAIN ON THE TRANSFER TRACK':this.stored?'STORAGE OCCUPIED':w.seats.some(x=>x.p)?'TRAIN NOT EMPTY':null
   return !this.stored?'NO TRAIN IN STORAGE':w?'TRANSFER TRACK OCCUPIED':null
  }
  if(!this.tableHome)return 'TRANSFER TRACK NOT LOCKED'
  if(this.floor>.005)return 'PLATFORM NOT RETRACTED'
  if(mid)return null
  if(dir>0)return !w?'NO TRAIN ON THE TRANSFER TRACK':st?'STATION OCCUPIED':null
  return !st?'NO TRAIN TO REVERSE':st.seats.some(x=>x.p)?'TRAIN NOT EMPTY':w||this.occupied('br2')?'TRANSFER TRACK OCCUPIED':null
 },
 // -1, 0 or 1: the way the panel is jogging a train just now.
 get jog(){
  const q=this.transfer,dir=(q.forward?1:0)-(q.reverse?1:0)
  return dir&&this.transferLive&&!this.jogBlock(dir)?dir:0
 },
 // Hold to run: letting go stops the section where it is.
 transferStep(dt){
  const b=this.table,q=this.transfer
  const to=q.select==='storage'?1:0,there=b.pos===to
  const go=q.move&&this.transferLive&&!this.moveBlock&&!there
  b.cmd=to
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
  if(dir){
   const w=this.onTransfer,st=this.stationTrain
   if(this.tableStored){
    if(dir>0&&w){w.phase='shunt';w.st=0;w.v=0;this.record('TRAIN TO STORAGE');this.event('advance')}
    else if(dir<0&&this.stored){const t=this.stored;t.phase='shunt';t.st=1;t.v=0;t.s=marks.br2;this.record('TRAIN FROM STORAGE');this.event('advance')}
   }else if(this.tableHome&&!this.trains.some(t=>t.phase==='advance')){
    if(dir>0&&w){w.phase='advance';this.record('TRAIN TO STATION');this.event('advance')}
    else if(dir<0&&st){st.phase='advance';st.unlocked=false;this.record('TRAIN BACK TO TRANSFER TRACK');this.event('advance')}
   }
  }
 },
 // A train rolling through the brake run. The raised fins slow it in
 // proportion to its speed; once it is at walking pace with a clear way on
 // they retract and it rolls to the transfer section's tyres. The clamp
 // brakes stop it when there is nowhere to go.
 brakeRun(t,dt){
  const clear=this.wayOn(t),cars=carS(t.s)
  let a=-g*cars.reduce((n,c)=>n+rise(c),0)/CARS-.012*g
  let fin=0
  magnets.forEach((m,i)=>{for(const c of cars)if(c>m.s0-.3&&c<m.s1+.3)fin+=this.fins[i]/CARS})
  a-=magnetic*Math.min(1,fin)*t.v
  t.v+=a*dt
  if(t.s<zones.magnets[0])return
  // The tail of the run is taken as falling just enough to keep a released
  // train rolling at a walk (the videos show no tyres before the joint).
  t.v=Math.max(t.v,speeds.creep)
  const left=marks.br1-t.s
  if(clear&&left>-.05){if(left<2.5)t.v=Math.min(t.v,speeds.tyre)}
  else if(left<9){
   t.v=Math.min(t.v,Math.sqrt(Math.max(0,2*.45*left)))
   if(left<.03){t.s=marks.br1;t.v=0;return true}
  }
  return false
 },
 wayOn(t){return this.run&&!this.latched&&!this.estopIn&&this.tableHome&&this.desk.mode!=='transfer'&&!this.trains.some(o=>o!==t&&(o.phase!=='storage'&&o.phase!=='course')&&carS(o.s).some(c=>c>=zones.br2[0]-carHalf&&c<zones.br2[1]+carHalf))},
 // ---- What moves: fins, clamps, tyres, chain and the switches.
 equipmentStep(dt){
  const air=this.desk.power&&!this.estopIn&&!this.latched&&this.airBase>60
  this.brakeTestStep(dt,magnets.length,clamps.length)
  const onRun=this.trains.find(t=>t.phase==='br1'||t.phase==='br1Hold')
  // Fins up is the safe state. They drop only under a train already at
  // walking pace with a clear way on, and rise behind it.
  magnets.forEach((m,i)=>{
   const under=onRun&&carS(onRun.s).some(c=>c>m.s0-1.6&&c<m.s1+1.2)
   const drop=air&&onRun&&under&&onRun.v<2.2&&onRun.phase==='br1'&&m.trim&&this.wayOn(onRun)
   this.fins[i]=ease(this.fins[i],drop||this.inTest(i)?0:1,dt/.7)
  })
  // Clamps close on a standing train and whenever their air is off; they are
  // open for a train passing through.
  clamps.forEach((c,i)=>{
   const near=t=>carS(this.localS(t)).some(k=>Math.abs(k-c.s)<1.7)
   const pass=air&&this.trains.some(t=>t.phase!=='storage'&&t.phase!=='course'&&['br1','br2','advance','shunt'].includes(t.phase)&&near(t)&&!(t.phase==='br1'&&!this.wayOn(t)&&marks.br1-t.s<4)&&!(t.phase==='br2'&&t.v<.3))
   this.grips[i]=ease(this.grips[i],pass||this.inTest(magnets.length+i)?0:1,dt/.35)
  })
  // Tyres run at the train's speed under it and spin up just ahead of it.
  tyreSets.forEach((d,i)=>{
   let v=0,on=false
   for(const t of this.trains){
    if(['storage','course','br1Hold','hold'].includes(t.phase)||t.phase==='drop'&&(!d.crest||t.s>=chainOut))continue
    const lead=t.v<0?-1:1,s=this.localS(t)
    const reach=carS(s).some(c=>lead*(d.s-c)>-1.3&&lead*(d.s-c)<(t.phase==='br1'?this.wayOn(t)?7:-9:3.4))
    if(!reach)continue
    if(!['br1','br2','advance','depart','crest','lift','drop','shunt'].includes(t.phase)&&!(d.crest&&t.phase==='stopped'&&this.crestJog>0))continue
    on=true
    const target=t.phase==='br1'?speeds.tyre:t.phase==='lift'&&d.crest?(this.chainOn?speeds.crest:0):t.v
    if(Math.abs(target)>Math.abs(v))v=target
   }
   if(d.crest&&!on&&this.crestJog){v=this.crestJog*speeds.liftJog;on=true}
   this.tyreV[i]=ease(this.tyreV[i],air||!on?v:0,dt*2.4)
  })
  // The chain and a train it carries over the top move as one.
  const on=this.holding||this.releasing||this.trains.find(t=>t.phase==='crest')
  if(on)this.chainV=on.v
  else this.chainV=ease(this.chainV,this.chainTarget,dt*(this.chainOn||this.crestJog?1.2:6))
  const was=[...this.made]
  sensors.forEach((p,i)=>{
   this.made[i]=this.trains.some(t=>t.phase!=='storage'&&(t.phase==='shunt'||t.phase==='br2Hold'&&!this.tableHome?p.table:true)&&carS(this.localS(t)).some(c=>Math.abs(c-p.s)<.8))
  })
  const made=id=>{const i=sensors.findIndex(p=>p.id===id);return this.made[i]&&!was[i]}
  // Timed from the first car's edge; the other two make the switch again.
  if(made('PX1'))this.pxIn??=this.time
  if(made('PX2')&&this.pxIn!=null){this.entrySpeed=15/Math.max(.05,this.time-this.pxIn);this.pxIn=null}
  if(made('PX24'))this.pxLift??=this.time
  if(made('PX26')&&this.pxLift!=null){this.liftTime=this.time-this.pxLift;this.pxLift=null}
  for(const t of this.trains){
   if(t.phase==='course'){this.plcAt[t.id]=null;continue}
   if(t.phase==='shunt'||t.phase==='storage')continue
   const front=t.s+CAR;let seen=null
   for(const p of sensors)if(p.s<=front+.8&&(seen==null||p.s>seen))seen=p.s
   this.plcAt[t.id]=(seen??front)-CAR
  }
  for(const b of blocks){const on=this.occupied(b.id);if(!on)delete this.blockAt[b.id];else this.blockAt[b.id]??=this.time}
 }
}
