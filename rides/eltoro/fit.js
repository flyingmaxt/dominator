// How far El Toro's lap bar comes down on each rider, and where a crew
// member's hands take it. How a body sits: engine/seatfit.js. Seat space as in
// seat.js (x to the rider's left, y up, z forward). The bar turns backward to
// close, the other way round from a harness hung over the shoulders.
import * as T from 'three'
import {seatFit} from '../../engine/seatfit.js'
import {hinge,pan,RAKE,openTurn,turnOf,bar,grip,buckleAt} from './seat.js'

const V=(...a)=>new T.Vector3(...a),axis=V(-1,0,0)
export const harness={hinge,way:-1,hip:[.966,.29],foot:[.5,.95],feet:.11,splay:.1,rake:RAKE,clap:.5,bar:{r:grip.r,slant:.05},
 gripCentre:grip.centre,gripAxis:grip.axis,palm:(d,turn)=>V(0,-.93,-.36).applyAxisAngle(axis,turn)}
// How deep the skin is inside the pad.
export function depth(pts,turn){
 const c=Math.cos(turn),s=Math.sin(turn);let most=0
 for(let i=0;i<pts.length;i+=4){
  if(Math.abs(pts[i])>bar.half)continue
  const y0=pts[i+1]-hinge.y,z0=pts[i+2]-hinge.z,y=y0*c-z0*s-bar.y,z=y0*s+z0*c-bar.z,d=bar.r-Math.hypot(y,z);if(d>most)most=d
 }
 return most
}
export const {level,seatLegs,fitted,fitOf,closedOn}=seatFit({pan,rake:RAKE,heel:.2,harness,depth,open:openTurn,most:.2,turnOf})

// Where hands take the bar at a turn, d 1 the rider's left, and the belt just
// beside its buckle. tug: how hard the belt is pulled.
export function holdPoints(turn,d,tug=0,out=1){
 const at=grip.centre(d,.6).applyAxisAngle(axis,turn).add(hinge),b=buckleAt(out)
 return {bar:{at,axis:grip.axis(d),r:grip.r},belt:{at:V(b.x-out*.04+d*.012,b.y+.03+.05*tug,b.z+.02),axis:V(-d,0,0),r:.012}}
}
