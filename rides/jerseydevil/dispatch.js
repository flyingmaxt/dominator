// Sending a train off Jersey Devil Coaster's platform. The player's procedure,
// their best interpretation of the real one for this simulation, not a verified
// manufacturer's one: two people authorize a dispatch that comes later, nobody
// commands the train to move.
//
// 1. The checks are done and the train is in order. The attendant on the unload
//    side holds DISPATCH ENABLE (the green button at the bottom of their panel)
//    with a thumb up to the booth.
// 2. While it is held, OPERATOR ACKNOWLEDGE flashes on the panel in the booth.
// 3. The operator presses it: that one train is authorized.
// 4. Both let go. The authorization stays with the train, and both lamps stay
//    lit, with nobody at them, until it has cleared the station (the player).
// 5. The train rolls on and leaves by itself at the end of the platform, as far
//    as every interlock allows; with the lift taken it waits there for that.
// 6. Without an authorization it stops there and waits for the same procedure.
//
// ENABLE let go of before the operator pressed: the request is gone. It belongs
// to the front train alone, and the next one needs its own, with both buttons
// pressed anew. An authorization passes no interlock: it is gone when a bar of
// that train is no longer proven, and with STATION STOP, RIDE STOP or an
// E-stop, also for a train on its way to the lift.
//
// Estimates: that those stops take it away; that ENABLE takes only once all
// twelve bars are proven, and for the next train once the last one has cleared
// the station and both lamps are off.
// DOM-free; mixed into the ride like platform.js.
import {noteConduct} from '../../engine/conduct.js'
import {holds,half} from './track.js'
import {station} from './platform.js'

export const dispatchMethods={
 // The train the two buttons are for: one that lost its authorization on the
 // way to the lift, or the front one at the platform.
 get toSend(){return this.trains.find(t=>t.phase==='launch'&&!t.auth)||this.stationTrain},
 get dispatchBlock(){return this.stopBlock||(!this.run?'RIDE NOT STARTED':this.stopping?'RIDE STOPPING':!this.stationOn?'STATION STOPPED':null)},
 proved(t){return this.restraintsProven(t)&&!t.seats.some(x=>x.released||x.for!=null)},
 inOrder(t){return t.phase==='launch'?this.liftOn:this.proved(t)},
 // The train both lamps stay lit for: authorized, and its tail not past the end
 // of the platform yet.
 get leaving(){return this.trains.find(t=>t.leaving)??null},
 // ---- OPERATOR ACKNOWLEDGE: flashes while a request waits for it.
 get ackLamp(){return this.leaving?'on':this.ackReady(this.toSend)?'flash':'off'},
 ackReady(t){return !!t&&!!t.enabled&&!t.auth&&!this.dispatchBlock&&this.inOrder(t)},
 dispatchDown(){
  if(this.desk.opAck)return false
  this.desk.opAck=true
  const t=this.toSend
  const why=!t?'NO TRAIN IN STATION':t.auth?'TRAIN '+(t.id+1)+' IS AUTHORIZED':this.dispatchBlock||(!t.enabled?'DISPATCH ENABLE NOT HELD':!this.inOrder(t)?t.phase==='launch'?'LIFT STOPPED':this.inhibitsOf(t)[0]:null)
  if(why)return this.refuse('NOT ACKNOWLEDGED · '+why)
  t.auth={at:this.time};t.leaving=true
  if(!this.allClear(t))noteConduct(this,'noAllClear','','operator')
  this.record('DISPATCH AUTHORIZED · TRAIN '+(t.id+1));this.event('ack');return true
 },
 dispatchUp(){if(!this.desk.opAck)return false;this.desk.opAck=false;return true},
 // Request and authorization of one train gone, with the reason for the log.
 loseDispatch(t,text){
  if(t.phase!=='lift')t.leaving=false
  if(!t.enabled&&!t.auth)return
  this.record((t.auth?'DISPATCH AUTHORIZATION LOST':'DISPATCH REQUEST CANCELED')+' · TRAIN '+(t.id+1)+(text?' · '+text:''));t.enabled=false;t.auth=null
 },
 clearDispatch(text){for(const t of this.trains)this.loseDispatch(t,text)},
 // Every tick, before the trains move.
 dispatchStep(){
  for(const t of this.platformTrains)if((t.enabled||t.auth)&&!this.proved(t))this.loseDispatch(t,'NOT IN ORDER')
  for(const t of this.trains)if(t.leaving&&t.phase!=='station'&&this.nose(t)-2*half>station.front)t.leaving=false
  if(this.desk.opAck&&this.time-(this.touched?.at??-9)>.5)this.touched={id:'opAck',at:this.time}
 },
 // ---- The unload panel: DISPATCH ENABLE.
 enableReady(t){return !!t&&!t.enabled&&!t.auth&&!this.leaving&&!this.dispatchBlock&&this.inOrder(t)},
 get enableLamp(){const t=this.toSend;return !this.desk.power?'off':this.leaving?'on':t&&(t.enabled||this.enableReady(t))?'flash':'off'},
 // Its two red buttons flash all the time the panel has power (the player).
 get boxStops(){return this.desk.power?'flash':'off'},
 boxPress(id,down=true,by=null){
  const b=this.box
  // The E-STOP stays in until somebody pulls it out again.
  if(id==='estop'){
   if(!down)return false
   b.estop=!b.estop;this.event('button')
   if(b.estop)this.halt('EMERGENCY STOP · UNLOAD PANEL',true);else this.record('UNLOAD PANEL · EMERGENCY STOP PULLED OUT')
   return true
  }
  if(!(id in b)||b[id]===down)return false
  // Nobody else lets go of it for the attendant who holds it.
  if(!down&&id==='enable'&&!by&&this.crews.some(c=>c.action?.hold&&c.action.t>=.3))return false
  b[id]=down;if(!down){if(id==='enable')this.enableUp(by);return true}
  this.event('button');if(!this.desk.power)return false
  if(id==='stationStop')return this.stationStop('STATION STOP · UNLOAD')
  const t=this.toSend;if(!this.enableReady(t))return false
  if(by?.player&&!this.allClear(t))noteConduct(this,'prematureClear','','attendant')
  t.enabled=true;this.record('DISPATCH ENABLE HELD · TRAIN '+(t.id+1));this.event('enable')
  // The other hand gives the booth the thumb for as long as it waits.
  if(by)Object.assign(by,{signal:'clear',signalTrain:t.id,signalAt:this.time})
  return true
 },
 // Let go of: before the operator pressed, the request is gone.
 enableUp(by){
  for(const t of this.trains)if(t.enabled){if(t.auth)t.enabled=false;else this.loseDispatch(t,'ENABLE RELEASED')}
  if(by?.signal==='clear')by.signal=null
 },
 // How far a train's nose is from where it would have to stop.
 toEnd(t){return holds.station-this.nose(t)}
}
