// How far Ka's restraint comes down on each rider, how their shoulders lift
// its straps, and where a crew member's hands take it. How a body sits:
// engine/seatfit.js. Seat space as in seat.js.
import * as T from 'three'
import {seatFit} from '../../engine/seatfit.js'
import {hinge,pan,RAKE,openTurn,turnOf,bar,grip,buckleAt} from './seat.js'

const V=(...a)=>new T.Vector3(...a),axis=V(1,0,0),clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const harness={hinge,hip:[.966,.29],foot:[.48,.86],feet:.12,splay:.1,rake:RAKE,lane:.36,clap:.6,bar:{r:grip.r,slant:.05,palm:.2},gripCentre:grip.centre,gripAxis:grip.axis}
// How deep the skin is inside the lap bar.
export function depth(pts,turn){
 const c=Math.cos(turn),s=Math.sin(turn);let most=0
 for(let i=0;i<pts.length;i+=4){
  if(Math.abs(pts[i])>bar.half)continue
  const y0=pts[i+1]-hinge.y,z0=pts[i+2]-hinge.z,d=bar.r-Math.hypot(y0*c+z0*s-bar.y,z0*c-y0*s-bar.z);if(d>most)most=d
 }
 return most
}
// The top of the shoulders where the straps lie, and the front of the chest
// under them, against the ones strap.line() is drawn for.
function more(q,{pts}){
 let top=0,front=0
 for(let i=0;i<pts.length;i+=4){const x=Math.abs(pts[i]),y=pts[i+1],z=pts[i+2];if(x>.105&&x<.165&&z>.1&&z<.32&&y<1.62)top=Math.max(top,y-Math.max(0,z-.2)*.2);if(x<.13&&y>1.27&&y<1.42)front=Math.max(front,z)}
 q.up=clamp(top-(hinge.y+.058)+.014,-.16,.14);q.out=clamp(front-(hinge.z+.335)+.012,-.12,.12)
}
export const {level,seatLegs,fitted,fitOf,closedOn}=seatFit({pan,rake:RAKE,heel:.12,harness,depth,open:openTurn,most:.2,turnOf,more})

// Where hands take the restraint at a turn, d 1 the rider's left: the bar's
// top, and the belt just above its buckle. tug: how hard the belt is pulled.
export function holdPoints(turn,d,tug=0){
 const at=V(d*.175,bar.y+.012,bar.z+.0).applyAxisAngle(axis,turn).add(hinge)
 return {bar:{at,axis:V(d,0,0),r:bar.r},belt:{at:V(d*.012,buckleAt.y+.03+.02*tug,buckleAt.z+.03+.05*tug),axis:V(-d,0,0),r:.012}}
}
