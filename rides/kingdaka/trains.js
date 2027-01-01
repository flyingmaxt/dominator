// Ka's trains on and off the ride: how many run, and the transfer track beside
// the launch that carries them across to the two storage tracks. DOM-free;
// mixed into the ride like platform.js.
//
// The transfer piece and both storage tracks are in the laser scan, and the
// launch panel's JOG buttons move a train either way between the station and
// the launch. So a train that comes off is jogged from its place onto that
// piece, carried across and rolled into storage, and one that comes on goes the
// same way back. The player's rule for the parks' rides: that happens during
// the day too, and to take a train off the platform crew is told not to load
// it.
//
// Estimates (REALISM.md): the piece is moved from a hand-held box beside it,
// with the launch panel in MAN and MANUAL MODE on; the booth tells the crew with
// both arms crossed toward the train, answered with a hand up; a train out of
// storage is launched empty once before anybody boards it; every speed.
import {radio,feed} from '../../engine/messages.js'
import {marks,docks,dockAt,storage,sAt,nose} from './track.js'
import {emptyStop} from './guests.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const shuntV=1.3,tableV=.55       // m/s, a train on the tires, the piece across
const pinTime=.9

// duty: 'on'; 'test': on, but it is launched empty first; 'off': nobody loads
// it, and it belongs into storage. lastLoad: it was being filled as the word
// came, so that ride still goes out.
export function installTrains(s,n=4){
 for(const t of s.trains)Object.assign(t,{duty:t.id<n?'on':'off',lastLoad:false,testFrom:null,off:0})
 // z: how far the transfer piece lies aside, to the left (negative).
 s.table={z:0,v:0,pin:1,moving:false,open:false}
 Object.assign(s,{trainLog:[],sign:null,changeAt:-1e9,tableCall:-1e9,wish:null,crowdSince:null,wantSide:null})
}
const kept=t=>t.phase==='storage',sits=t=>t.seats.some(x=>x.p)
// Guests in line that count as short and as long.
export const short=40,long=420
export const trainMethods={
 get serviceTrains(){return this.trains.filter(t=>t.duty!=='off')},
 get goingOn(){return this.trains.find(t=>t.duty!=='off'&&['storage','shunt'].includes(t.phase))||null},
 get comingOff(){return this.trains.find(t=>t.duty==='off'&&!kept(t))||null},
 get changing(){return this.opened&&!this.shutdown&&!!(this.comingOff||this.goingOn)},
 // Nobody gets on this one.
 noLoad(t){return !!t&&t.duty!=='on'&&!t.lastLoad},
 // ---- The transfer track.
 get tableHome(){return this.table.z===0&&this.table.pin===1&&!this.table.moving},
 // Its box works while the booth has the ride in manual for it.
 get transferLive(){return this.live&&!this.dark&&this.desk.mode==='man'&&this.desk.manual&&this.supply.ready.switches===1&&this.supply.ready.tires===1},
 get transferWhy(){const d=this.desk;return !d.power||this.dark?'CONTROL POWER OFF':this.stopBlock||(d.mode!=='man'?'KEY NOT IN MAN':!this.run?'RIDE NOT STARTED':!d.manual?'MANUAL MODE NOT ENABLED':this.supplyBlock)},
 // The train on the piece, if there is one.
 get onTable(){return this.trains.find(t=>t.phase==='shunt'&&t.s>sAt(23)&&t.s<sAt(38.2))??null},
 // Where the next one goes: the far end of an empty storage track first.
 freeLane(){
  const at=(l,n)=>this.trains.some(t=>kept(t)&&t.lane===l&&t.slot===n)
  for(const slot of [0,1])for(const lane of [0,1])if(!at(lane,1)&&!at(lane,slot)&&(slot===0||at(lane,0)))return {lane,slot}
  return null
 },
 // At once: how the night shift left it.
 toStorage(t){
  const q=this.freeLane();if(!q)return false
  for(const D of this.docks)if(D.train===t)Object.assign(D,{train:null,parked:false,verified:false,go:null,letUp:0})
  Object.assign(t,{phase:'storage',...q,dock:null,s:sAt(storage.at[q.slot]),v:0,off:storage.z[q.lane],side:1,resume:null})
  for(const x of t.seats)Object.assign(x,{h:emptyStop,past:true,sensed:true,lock:true,buckled:true,belt:1,checked:false})
  return true
 },
 // To stop i (0 the ride, then the storage tracks): pins out, across, pins in.
 *slideTable(i){
  const q=this.table,to=i?storage.z[i-1]:0;if(Math.abs(q.z-to)<1e-6&&q.pin===1)return
  while(!this.transferLive||this.occupied('transfer')&&!this.onTable)yield
  q.open=true;this.event('switchMove')
  while(q.pin>0)q.pin=Math.max(0,q.pin-(yield)/pinTime)
  q.moving=true
  while(Math.abs(to-q.z)>.002){
   const dt=yield,left=to-q.z,go=this.transferLive?Math.sign(left)*Math.min(tableV,Math.sqrt(2*.3*Math.abs(left))+.02):0
   q.v+=clamp(go-q.v,-.5*dt,.5*dt);q.z+=Math.abs(q.v*dt)>Math.abs(left)?left:q.v*dt
   const t=this.onTable;if(t)t.off=q.z
  }
  q.z=to;q.v=0;q.moving=false;this.event('switchStop');const t=this.onTable;if(t)t.off=to
  while(q.pin<1)q.pin=Math.min(1,q.pin+(yield)/pinTime)
  this.event('switchLock');q.open=i>0;this.record('TRANSFER TRACK · '+(i?'STORAGE '+i:'IN THE RIDE')+', LOCKED')
 },
 // A train along the track on the tires, as long as the booth allows it.
 *roll(t,to){
  while(Math.abs(to-t.s)>.004){
   const dt=yield,left=to-t.s,go=this.transferLive?Math.sign(left)*Math.min(shuntV,Math.sqrt(2*.4*Math.abs(left))+.02):0
   t.v+=clamp(go-t.v,-.9*dt,.9*dt);t.s+=Math.abs(t.v*dt)>Math.abs(left)?left:t.v*dt
  }
  t.s=to;t.v=0
 },
 // Out of storage onto the piece beside it.
 *pullTrain(t){while(!this.transferLive)yield;Object.assign(t,{phase:'shunt',off:storage.z[t.lane]});yield*this.roll(t,marks.transfer)},
 // From the piece back into the station: the rear place of a side, then the one
 // in front of it; where there is none it waits on the piece for the launch.
 *parkTrain(t){
  const D=this.placeHome(),on=()=>{t.testFrom=this.time}
  if(!D){Object.assign(t,{phase:'stopped',resume:'out',side:this.service[0],off:0});on();return}
  this.wantSide=D.side;while(this.switchAt('front')!==D.side||!this.transferLive)yield
  t.side=D.side;yield*this.roll(t,D.s);this.wantSide=null;t.off=0;on();this.arrived(t,D,true)
 },
 placeHome(){
  for(const side of this.service){const a=this.docks[dockAt(side,1).i],b=this.docks[dockAt(side,2).i];if(!a.train)return b.train?a:b}
  return null
 },
 // Empty, and with nothing between it and the transfer track.
 canStore(t){
  if(sits(t)||this.walkers.some(w=>w.state==='board'&&this.docks[w.dock].train===t)||!this.freeLane())return false
  if(t.phase==='dock')return this.docks[t.dock].n===1||!this.docks[dockAt(t.side,1).i].train
  return t.phase==='stopped'&&Math.abs(t.s-marks.transfer)<.5
 },
 // Out of its place onto the piece.
 *fetchTrain(t){
  this.wantSide=t.side;while(t.phase==='dock'&&this.switchAt('front')!==t.side||!this.transferLive||this.trains.some(o=>o!==t&&o.phase!=='storage'&&o.s>sAt(15)&&o.s<marks.transfer+nose+3))yield
  for(const D of this.docks)if(D.train===t)Object.assign(D,{train:null,parked:false,verified:false,go:null,letUp:0})
  for(const x of t.seats){x.lock=true;x.push=1.1}
  Object.assign(t,{phase:'shunt',dock:null,off:0});yield*this.roll(t,marks.transfer);this.wantSide=null
 },
 // Off the piece onto a storage track.
 *pushTrain(t,{lane,slot}){
  yield*this.roll(t,sAt(storage.at[slot]))
  Object.assign(t,{phase:'storage',lane,slot,side:1,off:storage.z[lane]})
  for(const x of t.seats)Object.assign(x,{h:Math.max(x.h,emptyStop),past:true,sensed:true,buckled:true})
 },
 // ---- What can be done at the transfer track now, or null.
 get tableTask(){
  const off=this.comingOff,on=this.goingOn
  if(off)return off.phase==='shunt'||this.canStore(off)?'off':null
  return on?'on':null
 },
 trainPlace(t){return {storage:'in storage',shunt:'on its way to or from storage',dock:'in the station',out:'on its way to the launch',ready:'in launch position',seq:'about to launch',held:'in the brake run',brakes:'in the brake run',home:'coming around to the station',advance:'moving up',settle:'on the launch track',stopped:'stopped'}[t.phase]??'on the course'},
 // What can be ordered for each train: the booth's list.
 get trainList(){
  return this.trains.map(t=>({id:t.id,label:'Train '+(t.id+1)+', '+this.trainPlace(t)+': '+(t.duty==='off'?kept(t)?'put it on':'keep it on after all':kept(t)?'leave it in storage':'take it off')}))
 },
 // Why train id cannot change over now, or null.
 trainWhy(id){
  const t=this.trains[id],leaving=t.duty!=='off'
  if(this.shutdown||this.closed)return 'The ride is closed: no train changes before the morning.'
  if(this.opening?.signed&&!this.opened)return 'Park Ops opens the ride first.'
  if(leaving&&this.serviceTrains.length<2)return 'One train has to stay on.'
  if(!leaving&&this.desk.fleet==='three'&&this.serviceTrains.length>2)return 'Three trains run on one station. A fourth needs both stations in service and the key at 4 TRAINS.'
  return null
 },
 // Train id off, or on again. Returns why not, or null.
 orderTrain(id){
  const t=this.trains[id],why=this.trainWhy(id);if(why)return why
  const n='Train '+(id+1);this.wish=null;this.changeAt=this.time
  if(t.duty!=='off'){
   t.duty='off'
   if(!this.opened){this.redoOpening(-1);return null}
   if(kept(t))return null
   // Whoever sits on it already still gets their ride.
   t.lastLoad=sits(t)||this.walkers.some(w=>w.state==='board'&&this.docks[w.dock].train===t)
   this.showCrew(t,'off');feed(this,'Both arms crossed in the booth, toward train '+(id+1)+': '+(t.lastLoad?'this ride still goes, after that nobody loads it.':'nobody loads it any more.')+' The crew answers with a hand up.',{who:'Booth'})
   this.trainLog.push({at:this.time,text:n+' told off'});return null
  }
  if(kept(t)){t.duty=this.opened?'test':'on';if(!this.opened)this.redoOpening(1);return null}
  t.duty='on';t.lastLoad=false
  this.showCrew(t,'on');feed(this,'A thumb up from the booth toward train '+(id+1)+': it stays on, the crew loads it again.',{who:'Booth'})
  this.trainLog.push({at:this.time,text:n+' stays on'});return null
 },
 // In the morning another number of trains means other launches, two for each.
 redoOpening(d){const o=this.opening;if(!o||o.done)return;o.train=o.locks=o.cycles=false;this.testCycles=Math.max(1,this.testCycles+2*d)},
 // The booth's sign, and the hand of whoever has that train's panel, for seen.
 showCrew(t,kind){this.sign={train:t.id,kind,at:this.time};const c=t.dock!=null&&this.crewOf(this.docks[t.dock],'panel');if(c&&!c.player)c.nodAt=this.time+1.1},
 get signShown(){const q=this.sign;return q&&this.time-q.at<2.6?q:null},
 // ---- What happens to the trains, looked at every step.
 trainWatch(){
  for(const t of this.trains){
   const was=t.wasAt;t.wasAt=t.phase;if(was===t.phase)continue
   if(t.phase==='storage'&&was){
    if(this.opened&&t.duty==='on')t.duty='test'
    Object.assign(t,{dispatchedAt:-1e9,lastLoad:false})
    if(this.opened&&!this.shutdown&&t.duty==='off'){this.changeAt=this.time;this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' in storage · '+this.serviceTrains.length+' running'})}
   }
   if(was==='storage'&&t.phase==='shunt'&&this.opened&&t.duty!=='off')this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' out of storage'})
   if(t.phase==='out')t.lastLoad=false
   // Home again: launched once since it came out, and the crew loads it.
   if(t.phase==='dock'&&t.duty==='test'&&t.testFrom!=null&&t.dispatchedAt>t.testFrom){
    t.duty='on';this.changeAt=this.time;this.showCrew(t,'on')
    feed(this,'Train '+(t.id+1)+' has been over the top empty. Thumb up from the booth: the crew loads it.',{who:'Booth'})
    this.trainLog.push({at:this.time,text:'Train '+(t.id+1)+' on · '+this.serviceTrains.length+' running'})
   }
  }
  this.wishStep()
 },
 // ---- Park Ops looks at the line: one train fewer when it stays short, one
 // more when it stays long. Only a wish; the simulated operator follows it.
 wishStep(){
  if(this.time-(this.wishAt??-1e9)<20)return
  this.wishAt=this.time
  const n=this.serviceTrains.length,q=this.line,most=this.desk.fleet==='three'?3:4
  if(!q||!this.opened||this.closing||this.weatherHold||!this.run||this.changing||this.down||this.time-this.changeAt<2700||this.time<1500){this.crowdSince=null;return}
  const w=q.people.length+(q.overflow?.length??0),want=w<short&&n>2?-1:w>long&&n<most?1:0
  if(!want){this.crowdSince=null;return}
  if(this.crowdSince?.want!==want)this.crowdSince={want,at:this.time}
  if(this.wish&&this.time-this.wish.at>1800)this.wish=null
  if(this.time-this.crowdSince.at<900||this.wish)return
  const t=want<0?this.serviceTrains.at(-1):this.trains.find(t=>t.duty==='off'&&kept(t));this.crowdSince=null;if(!t)return
  this.wish={train:t.id,want,at:this.time}
  radio(this,'Park Ops',want<0?'Kingda Ka, your line has been short for a while. You can take a train off whenever it suits you.':'Kingda Ka, your line is getting long. Can you put another train on?')
 },
 // ---- The simulated operator's part.
 // The empty one stands in the station: the other side is not called up before
 // it is off the ride.
 // Nobody left to ride after closing: no train is sent any more.
 get lastOne(){return !!this.closing&&this.closed&&!this.trains.some(sits)&&!this.lanes.some(l=>l.length)&&!this.walkers.some(w=>w.state==='board')},
 get holdTrains(){return this.lastOne||!!this.wantStop&&this.role!=='operator'||this.opened&&!this.shutdown&&!this.closed&&!this.weatherHold&&(this.comingOff?this.canStore(this.comingOff):!!this.goingOn)},
 // Nobody on a train between the station and the brakes.
 get courseClear(){return this.trains.every(t=>['dock','storage','shunt'].includes(t.phase)||['held','stopped'].includes(t.phase)||t.phase==='out'&&!t.on&&!t.v&&!sits(t))},
 changeAI(){
  const d=this.desk,ai=this.ai,f=this.field,q=this.wish,morning=this.opening?.full&&!this.opened
  // Maintenance is at the transfer track: the panel stays in manual for them.
  if(f&&['store','bring'].includes(f.kind))return this.transferAI()
  if(morning||!this.opened||this.shutdown||this.closed||this.weatherHold)return false
  if(q&&this.time-q.at>8&&this.run){this.orderTrain(q.train);ai.wait=2.8;return true}
  const off=this.comingOff,on=off?null:this.goingOn,t=off??on;if(!t)return false
  if(!f&&this.tableCall<this.changeAt){
   this.tableCall=this.time
   radio(this,'Booth','Kingda Ka to Maintenance: train '+(t.id+1)+(off?' comes off. Can you meet it at the transfer track?':' comes on. Can you go to the transfer track?'));radio(this,'Maintenance','On my way, Kingda Ka.')
   ai.wait=2;return true
  }
  if(this.tableTask!==(off?'off':'on')||f||!this.courseClear)return false
  this.sendField(off?'store':'bring');return this.transferAI()
 },
 // MAN, RIDE START, MANUAL MODE ENABLE, and the front switch to the side that
 // maintenance asks for.
 transferAI(){
  const d=this.desk,ai=this.ai;ai.wait=1
  if(this.run&&this.autoRun){if(!this.stopping)this.press('rideStop');return true}
  if(d.mode!=='man'){if(!d.keys.mode)this.putKey('mode');else this.turn('mode','man');return true}
  if(this.estopIn||this.latched||this.alarms.length)return false
  if(!this.run){if(!this.startBlock)this.press('rideStart');return true}
  if(!d.manual){this.press('manual');return true}
  if(this.wantSide&&this.switches.front.to!==this.wantSide&&!this.switchBusy('front'))this.press('switchMan')
  return true
 },
 // What the booth has to do for it, for the player's hint: {title,hint}.
 get transferHint(){
  const f=this.field,d=this.desk
  if(!f||!['store','bring'].includes(f.kind))return null
  const t=f.kind==='store'?'Maintenance puts a train away':'Maintenance brings trains out of storage'
  if(d.mode!=='man')return [t,'They need the ride in manual: MODE key to MAN (M).']
  if(!this.run)return [t,'RIDE START (R), then MANUAL MODE ENABLE (J).']
  if(!d.manual)return [t,'MANUAL MODE ENABLE (J): then their box at the transfer track works.']
  if(this.wantSide&&this.switches.front.to!==this.wantSide)return [t,'The train goes '+(f.kind==='store'?'out of':'into')+' the '+(this.wantSide>0?'right':'left')+' station: amber MOVE TRACK SWITCH (F).']
  return [t,'They move it from their box at the transfer track. Leave the panel as it is.']
 },
 // Why the ride stands, for the log: a train is changed, or null.
 get changeWhy(){const t=!this.changing||this.latched||this.estopIn?null:this.comingOff??this.goingOn;return t&&this.tableTask?'Train '+(t.id+1)+(t.duty==='off'?' comes off':' comes on'):null},
 // For the shift report.
 get trainNote(){return this.serviceTrains.map(t=>t.id+1).join(', ')}
}
