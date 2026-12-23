// The manual release bar. Jersey Devil Coaster has no battery pack for its
// lap bars (the player): a bar that neither the contacts nor the screen let go
// is opened by hand, with a long steel bar that works the valve arm under the
// car. Where it hangs, its size and which side of the car it goes under are
// estimates: here on the railing of the unload side, because the contacts, and
// so the arms they work, are on that side of the rail. DOM-free; mixed into
// the ride like platform.js.
import {noteConduct} from '../../engine/conduct.js'
import {feed} from '../../engine/messages.js'
import {CARS,P} from './track.js'
import {seatX,seatName,sit} from './platform.js'

export const hook={x:-3.6,y:P+.79,z:3.2,spot:{x:-3.6,z:2.72},face:0},barLength=1.05
const near=(a,b,d)=>Math.hypot(a.x-b.x,a.z-b.z)<d,openAfter=.8
export const releaseBarMethods={
 who(by){return by==='op'?this.op:this.crews[by]},
 // What somebody can do with it where they stand, or null.
 leverNear(by){
  const c=this.who(by),q=this.lever;if(!c||c.action||(c.y??P)<P-.4)return null
  if(q.by==null)return near(c,hook.spot,.95)?{id:'take',label:'Take the release bar off the railing'}:null
  if(q.by!==by)return null
  if(near(c,hook.spot,.95))return {id:'hang',label:'Hang the release bar back on the railing'}
  let best=null,bd=.62
  if(c.z>0)for(const t of this.platformTrains)for(let k=0;k<CARS;k++){const d=Math.abs(seatX(t,k)+sit-c.x);if(d<bd){bd=d;best={id:'work',k,train:t.id,label:seatName(k)+' · hold the release bar on its valve'}}}
  return best&&c.z<1.75?best:null
 },
 leverTake(by){if(this.lever.by!=null)return false;this.lever.by=by;this.event('barTake');return true},
 leverHang(by){if(this.lever.by!==by)return false;this.leverOff();this.lever.by=null;this.event('barTake');return true},
 // On a car's valve for as long as it is held there.
 leverWork(by,train,k){
  const t=this.trains[train],q=this.lever,x=t?.seats[k];if(q.by!==by||!x||t.phase!=='station')return false
  if(this.stationOn||Math.abs(t.v)>.01){if(this.who(by).player||by==='op')this.tell('The station has to stand still before the release bar goes under a car.');return false}
  if(q.work?.train===train&&q.work.k===k)return true
  this.leverOff();q.work={train,k,t:0};return true
 },
 leverOff(){
  const w=this.lever.work;if(!w)return
  this.lever.work=null;const x=this.trains[w.train].seats[w.k];if(!x.byHand)return
  x.byHand=false;if(!x.released){x.lock=true;this.event('valve')}
 },
 leverStep(dt){
  const q=this.lever,w=q.work;if(!w)return
  const t=this.trains[w.train],x=t.seats[w.k]
  if(this.stationOn||Math.abs(t.v)>.01||t.phase!=='station'){
   if(this.stationOn)noteConduct(this,'barInUse',seatName(w.k),'operator')
   this.leverOff();return
  }
  const was=w.t;w.t+=dt
  if(was<openAfter&&w.t>=openAfter){
   if(x.lock){x.passed=true;x.cycled=false}
   Object.assign(x,{byHand:true,lock:false,stuck:null,zoneAt:this.time,checks:{},lift:true});t.clear={};t.enabled=false
   feed(this,seatName(w.k)+' · let go with the release bar.',{who:q.by==='op'?'Booth':'Unload'});this.event('unlock')
  }
 },
 // The crew's way with one the screen could not open either: fetch the bar,
 // hold it on the valve until the rider is out and the lap bar has been up,
 // hang it back. True while there is something left to do.
 leverTask(c,q,t,x,near){
  const mine=this.lever.by===c.i,go=job=>{if(!near2(c,hook.spot)){if(!c.path.length)this.walk(c,hook.spot.x,hook.spot.z,hook.face);return}c.path=[];c.heading=hook.face;c.action={kind:'tool',job,t:0,len:.9}}
  if(c.signal)c.signal=null
  if(q.bar==='hang'){if(!mine)return false;go('hang');return true}
  // Somebody else has it: beside the car until it is open and shut again.
  if(!mine){if(!x.stuck&&!x.byHand)return false;if(this.lever.by==null)go('take');return true}
  if(!near())return true
  c.path=[];c.heading=Math.PI
  if(!this.lever.work){if(!this.stationOn)this.leverWork(c.i,t.id,q.k);return true}
  if(x.byHand&&x.cycled&&x.p?.state!=='riding'){this.leverOff();x.lift=false;q.bar='hang'}
  return true
 }
}
const near2=(a,b)=>near(a,b,.12)
