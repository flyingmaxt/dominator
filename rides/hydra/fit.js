// How far Hydra's harness comes down on each rider, and where a crew member's
// hands take it. How a body sits: engine/seatfit.js. Seat space as in seat.js
// (y up, z forward).
import * as T from 'three'
import {seatFit} from '../../engine/seatfit.js'
import {hinge,pan,RAKE,openTurn,turnOf,lapBar,legPieces,grip,buckleAt} from './seat.js'

const V=(...a)=>new T.Vector3(...a),axis=V(1,0,0)
// Riders' hands on the chrome handles; those who put them up get them out
// between their own harness and the next one (lane).
export const harness={hinge,hip:[.966,.29],foot:[.5,.8],feet:.12,splay:.1,rake:RAKE,lane:.325,clap:.64,bar:{r:grip.r,slant:.1,palm:.62},gripCentre:grip.centre,gripAxis:grip.axis}
// How deep the skin is inside the lap bar or the padded legs where they come
// down over the chest. Over the shoulders the pads may press: that is what
// holds a tall rider.
const inX=Math.min(...legPieces.map(p=>p.x-p.w)),step=.035
export function depth(pts,turn){
 const c=Math.cos(turn),s=Math.sin(turn);let most=0
 for(let i=0;i<pts.length;i+=4){
  const x=Math.abs(pts[i]),y0=pts[i+1]-hinge.y,z0=pts[i+2]-hinge.z,y=y0*c+z0*s+hinge.y,z=z0*c-y0*s+hinge.z
  if(z<.36||y>1.5)continue
  if(x<lapBar.half&&z>lapBar.back&&z<lapBar.front){const d=Math.min(lapBar.top-y,y-lapBar.low,z-lapBar.back,.05);if(d>most)most=d}
  if(x>inX&&y>1)for(const p of legPieces){
   const a=y-p.y,b=z-p.z;if(Math.abs(a*p.ty+b*p.tz)>step)continue
   const e=(a*p.ny+b*p.nz)/p.th,f=(x-p.x)/p.w,r=Math.sqrt(e*e+f*f);if(r<1){const d=(1-r)*Math.min(p.th,p.w);if(d>most)most=d}
  }
 }
 return most
}
export const {level,seatLegs,fitted,fitOf,closedOn}=seatFit({pan,rake:RAKE,heel:.1,harness,depth,open:openTurn,most:.17,turnOf})

// Where hands take the harness at a turn, d 1 the rider's left: a handle, and
// the belt just above its buckle. tug: how hard the belt is pulled.
export function holdPoints(turn,d,tug=0){
 const at=grip.centre(d,.5).applyAxisAngle(axis,turn).add(hinge),belt=V(d*.012,buckleAt.y+.03+.03*tug,buckleAt.z+.075+.04*tug).applyAxisAngle(axis,turn).add(hinge)
 return {bar:{at,axis:grip.axis(d,.5).applyAxisAngle(axis,turn),r:grip.r},belt:{at:belt,axis:V(-d,0,0),r:.012}}
}
