// How far Jersey Devil Coaster's lap bar comes down on each guest, how the
// feet stand on the plates and the straps lie over the shoulders, and where a
// crew member's hands take the bar. How a body sits: engine/seatfit.js. Seat
// space as in seat.js (x to the rider's left, y up, z forward).
import * as T from 'three'
import {seatFit} from '../../engine/seatfit.js'
import {hinge,pan,plates,RAKE,openTurn,most,turnOf,bar,grip,strap,unlean,lean} from './seat.js'

const V=(...a)=>new T.Vector3(...a),axis=V(1,0,0)
export const harness={hinge,way:1,hip:[.966,.29],foot:[.5,.95],feet:plates.half,splay:.3,rake:RAKE,clap:.5,bar:{r:grip.r,slant:.05},
 gripCentre:grip.centre,gripAxis:grip.axis,palm:(d,turn)=>V(0,-.8,-.6).applyAxisAngle(axis,turn)}
// How deep the skin is inside the pad or the arms either side of it.
export function depth(pts,turn){
 const c=Math.cos(turn),s=Math.sin(turn);let deep=0
 for(let i=0;i<pts.length;i+=4){
  const x=Math.abs(pts[i]);if(x>.3)continue
  const y0=pts[i+1]-hinge.y,z0=pts[i+2]-hinge.z,y=y0*c+z0*s-bar.y,z=-y0*s+z0*c-bar.z,along=y*bar.t[0]+z*bar.t[1],off=y*bar.n[0]+z*bar.n[1]
  const wide=x<bar.half,long=wide?bar.long:.025,thick=wide?bar.thick:.022,shift=wide?0:.045
  if(Math.abs(along-shift)>long||off<-.14)continue
  const d=thick-off;if(d>deep)deep=d
 }
 return deep
}
// The feet on their plates. The knee goes where the leg's length puts it: the
// foot stands as far forward as brings the thigh over the saddle, short legs
// hang above the plate.
function legs(q,scale){
 const [,sy,sz]=scale,hip=[pan.top+q.under*sz-.012,pan.back+q.back*sz-.016],h=lean(hip),thigh=q.thigh*sy,shin=q.shin*sy,ankle=plates.y+q.heel*sy+.012,side=plates.half-q.x*scale[0]
 let best=null
 for(let z=plates.z0+.04;z<=plates.z1;z+=.01){
  const d=[side,ankle-h[0],z-h[1]],l=Math.hypot(...d),reach=(thigh+shin)*.985,k=l>reach?reach/l:1,u=d.map(v=>v/l)
  const a=(thigh*thigh-shin*shin+l*l*k*k)/(2*l*k),r=Math.sqrt(Math.max(0,thigh*thigh-a*a))
  // The knee goes forward and up, square to the line from hip to foot.
  const p=[harness.splay,.7,1],q1=p[0]*u[0]+p[1]*u[1]+p[2]*u[2],n=p.map((v,i)=>v-q1*u[i]),nl=Math.hypot(...n),ky=h[0]+u[1]*a+n[1]/nl*r,kz=h[1]+u[2]*a+n[2]/nl*r
  const cost=Math.abs(ky-h[0]-.02)+(k<1?.4*(1/k-1):0);if(!best||cost<best.cost)best={cost,foot:[h[0]+d[1]*k,h[1]+d[2]*k],knee:[ky,kz]}
 }
 return {hip,knee:unlean(best.knee),foot:unlean(best.foot),bend:0,slide:0}
}
// Of the skin of the trunk under the straps: its outline seen from the side.
function outlineOf(pts){
 const p=[];for(let i=0;i<pts.length;i+=4){const x=Math.abs(pts[i]);if(!pts[i+3]&&x>.096&&x<.17)p.push([pts[i+2],pts[i+1]])}
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=l=>{const h=[];for(const q of l){while(h.length>1&&(h[h.length-1][0]-h[h.length-2][0])*(q[1]-h[h.length-2][1])-(h[h.length-1][1]-h[h.length-2][1])*(q[0]-h[h.length-2][0])<=0)h.pop();h.push(q)}h.pop();return h}
 const hull=[...half(p),...half([...p].reverse())];if(!hull.length)return []
 const c=hull.reduce((a,q)=>[a[0]+q[0]/hull.length,a[1]+q[1]/hull.length],[0,0])
 return hull.map(([z,y])=>{const l=Math.hypot(z-c[0],y-c[1])||1;return [z+(z-c[0])/l*.012,y+(y-c[1])/l*.012]})
}
export const {level,seatLegs,fitted,fitOf,closedOn}=seatFit({pan,rake:RAKE,harness,depth,open:openTurn,most,turnOf,legs,more:(q,{pts})=>{q.trunk=outlineOf(pts)}})

// The way of a taut strap in the side plane, [z, y], from the headrest over a
// trunk's outline to the bar's pad.
export function drape(from,to,trunk){
 const pts=(trunk||[]).filter(p=>p[1]>to[1]+.02),way=[from];let p=from
 for(let n=0;n<16;n++){
  let q=to;for(const r of pts){if(r===p||way.includes(r))continue;const c=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(c>1e-6)q=r}
  way.push(q);if(q===to)break;p=q
 }
 if(way[way.length-1]!==to)way.push(to)
 return way
}
// Where hands take the bar at a turn, d 1 the rider's left.
export function holdPoints(turn,d){
 const at=grip.centre(d,.75).applyAxisAngle(axis,turn).add(hinge)
 return {bar:{at,axis:grip.axis(d),r:grip.r},belt:{at:at.clone(),axis:grip.axis(d),r:grip.r}}
}
