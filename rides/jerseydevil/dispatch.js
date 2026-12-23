// Sending a train off Jersey Devil Coaster's platform, as the player describes
// it from the real ride. The operator gives the dispatch by holding OPERATOR
// ACKNOWLEDGE. That may be early, while the train still rolls along the
// platform, and it has to be held until the train is on the lift. With it held
// and everything in order the train goes through without stopping. With a lap
// bar not right, or no dispatch, it stops at the end of the platform and waits
// for one. The attendant on the unload side has a box across from the booth
// with a green mushroom, ENABLE, and a red one, STATION STOP.
//
// Two trains are at the platform most of the time. A dispatch and an ENABLE
// always belong to one train, the one in front: once that is on the lift, the
// next one needs its own, from a button pressed anew.
//
// Estimates: ENABLE is one press for each train, given once all its bars are
// proven, and is lost when a bar is no longer, or the station is stopped; a
// dispatch is lost when the train had to stop for anything but a busy lift.
// DOM-free; mixed into the ride like platform.js.
import {noteConduct} from '../../engine/conduct.js'
import {holds} from './track.js'

export const dispatchMethods={
 // The train a dispatch goes to: one that has stopped short of the lift, or
 // the front one at the platform.
 get toSend(){return this.trains.find(t=>t.phase==='launch')||this.stationTrain},
 held(t){return !!t&&this.hold?.train===t.id},
 get dispatchBlock(){return this.stopBlock||(!this.run?'RIDE NOT STARTED':this.stopping?'RIDE STOPPING':!this.stationOn?'STATION STOPPED':null)},
 ackReady(t){
  if(!t||this.held(t)||this.dispatchBlock)return false
  return t.phase==='launch'?this.liftOn:!!t.enabled&&this.proved(t)
 },
 proved(t){return this.restraintsProven(t)&&!t.seats.some(x=>x.released||x.for!=null)},
 dispatchDown(){
  if(this.desk.opAck)return false
  this.desk.opAck=true
  const t=this.toSend,n=t&&'TRAIN '+(t.id+1)
  if(!t)return this.refuse('DISPATCH NOT TAKEN · NO TRAIN IN STATION')
  // A train that stands at the end has to be in order first; early is early.
  const why=this.dispatchBlock||(t.phase==='launch'?this.liftOn?null:'LIFT STOPPED':t.waiting?this.inhibitsOf(t).find(q=>q!=='OPERATOR ACKNOWLEDGE'&&q!=='LIFT OCCUPIED'):null)
  if(why)return this.refuse('DISPATCH NOT TAKEN · '+why)
  this.hold={train:t.id,at:this.time};this.record('OPERATOR ACKNOWLEDGE HELD · '+n);this.event('ack');return true
 },
 dispatchUp(){
  if(!this.desk.opAck)return false
  this.desk.opAck=false
  const h=this.hold;this.hold=null
  if(h)this.record('OPERATOR ACKNOWLEDGE RELEASED · TRAIN '+(h.train+1)+(this.trains[h.train].phase==='launch'?' STOPS BEFORE THE LIFT':''))
  return true
 },
 loseDispatch(text){if(!this.hold)return;if(text)this.record('DISPATCH LOST · '+text);this.hold=null},
 // A stopped station needs both again. A train short of the lift keeps its ENABLE.
 clearDispatch(text){this.loseDispatch(text);for(const t of this.platformTrains)t.enabled=false},
 // Every tick, before the trains move.
 dispatchStep(){
  for(const t of this.platformTrains)if(t.enabled&&!this.proved(t)){t.enabled=false;this.record('UNLOAD ENABLE LOST · TRAIN '+(t.id+1));if(this.held(t))this.loseDispatch('TRAIN '+(t.id+1)+' NOT IN ORDER')}
  if(this.desk.opAck&&this.time-(this.touched?.at??-9)>.5)this.touched={id:'opAck',at:this.time}
 },
 // ---- The unload box.
 enableReady(t){return !!t&&!t.enabled&&this.proved(t)&&!this.dispatchBlock},
 get enableLamp(){const t=this.stationTrain;return !this.desk.power||!t?'off':t.enabled?'on':this.enableReady(t)?'flash':'off'},
 boxPress(id,down=true,by=null){
  const b=this.box;if(!(id in b)||b[id]===down)return false
  b[id]=down;if(!down)return true
  this.event('button');if(!this.desk.power)return false
  if(id==='stationStop')return this.stationStop('STATION STOP · UNLOAD')
  const t=this.stationTrain;if(!this.enableReady(t))return false
  if(by?.player&&!this.allClear(t))noteConduct(this,'prematureClear','','attendant')
  t.enabled=true;this.record('UNLOAD ENABLE · TRAIN '+(t.id+1));this.event('enable');return true
 },
 // How far a train's nose is from where it would have to stop.
 toEnd(t){return holds.station-this.nose(t)}
}
