// The manual release bar. Jersey Devil Coaster has no battery pack for its lap
// bars, and in the station nobody needs one: the contacts let go of each car's
// ratchet by itself. The bar is for evacuations only (all from the player): a
// long steel bar that works the ratchet arm under a car from beside the track.
// Where it hangs, its size and which side of the car it goes under are
// estimates: here on the railing of the unload side, because the contacts, and
// so the arms they work, are on that side of the rail. DOM-free; mixed into
// the ride like platform.js. evac.js has the rest of an evacuation.
import {feed} from '../../engine/messages.js'
import {P,carS} from './track.js'
import {seatName} from './platform.js'
import {along,beside,trails} from './outside.js'

export const hook={x:-3.6,y:P+.79,z:3.2,spot:{x:-3.6,z:2.72},face:0},barLength=1.05
export const openAfter=.8
// The ratchet arm of car k as the bar reaches it from the walkway: whoever has
// the bar stands behind the car, clear of where its rider gets out.
export function armAt(s,w){
 const t=s.trains[w.train],site=s.evac?.site??'lift',S=along(carS(t.s)[w.k],site);return beside(S-trails[site].dir*.25,.385,-.045)
}
export const releaseBarMethods={
 who(by){return by==='op'?this.op:this.crews[by]},
 leverTake(by){if(this.lever.by!=null)return false;this.lever.by=by;this.event('barTake');return true},
 leverHang(by){if(this.lever.by!==by)return false;this.leverOff();this.lever.by=null;this.event('barTake');return true},
 // On a car's ratchet arm for as long as it is held there.
 leverWork(by,k){
  const e=this.evac,q=this.lever;if(!e||q.by!==by||e.cars[k]!=='on'&&e.cars[k]!=='open')return false
  if(q.work?.k===k)return true
  this.leverOff();q.work={train:e.train,k,t:0};return true
 },
 // Taken off: the ratchet catches again. A bar not far enough up yet for its
 // rider to get out has to be let go once more.
 leverOff(){
  const w=this.lever.work;if(!w)return
  this.lever.work=null;const x=this.trains[w.train].seats[w.k];if(x.lock)return
  x.lock=true;x.lift=false;this.event('latch')
  if(this.evac?.cars[w.k]==='open'&&x.p&&x.h>=.3)this.evac.cars[w.k]='on'
 },
 leverStep(dt){
  const q=this.lever,w=q.work;if(!w)return
  const x=this.trains[w.train].seats[w.k],was=w.t;w.t+=dt
  if(was<openAfter&&w.t>=openAfter&&this.evac){
   Object.assign(x,{lock:false,lift:true,stuck:null,zoneAt:this.time,cycled:false,checks:{}});this.evac.cars[w.k]='open'
   feed(this,seatName(w.k)+' · its ratchet let go with the release bar.',{who:q.by==='op'?'Booth':'Unload'});this.event('unlock')
  }
 }
}
