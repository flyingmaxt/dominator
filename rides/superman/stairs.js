// The stairs and ramps of Superman's station, DOM-free. The view builds them
// from here, and whoever walks on them stands where the treads are.
//
// Measured in the laser scan: the queue's flight on the load side, from the
// ground at z 15.9 up to the platform; the way out, a ramp that leaves the
// rear corner of the exit side, runs forward along the outside to x 14.5 and
// comes back between itself and the building; the emergency stairs at the
// front of the load side, down to a landing 2.2 m up and back to the ground.
// How the platform meets the ramp (four steps) and the steps' size are
// estimates.
import {P,ground} from './track.js'
// A flight: its lowest riser at x,z, climbing along dx,dz from y in n risers
// of h; g its treads' depth and w its width.
const up=(n,o)=>({y:0,n,...o})
export const landingY=3.86,mid=2.25
export const stairs={
 load:{flights:[up(24,{x:-6.55,z:15.9,dx:0,dz:-1,y:.22,h:(P-.22)/24,g:.33,w:2})],landings:[]},
 exit:{flights:[up(4,{x:-8.05,z:-8.95,dx:0,dz:1,y:landingY,h:(P-landingY)/4,g:.3,w:1.5})],landings:[{x0:-9.3,x1:-6.9,z0:-10.9,z1:-8.5,y:landingY}]},
 out:{flights:[up(12,{x:6.45,z:8.75,dx:-1,dz:0,y:mid,h:(P-mid)/12,g:.24,w:1.1}),up(12,{x:3.5,z:10.2,dx:1,dz:0,y:.2,h:(mid-.2)/12,g:.245,w:1.1})],landings:[{x0:6.45,x1:8.1,z0:8.1,z1:10.8,y:mid},{x0:2.5,x1:3.57,z0:8,z1:9.3,y:P}]}
}
// The ramp's two legs and the landing between them: from x0 (height y0) to x1.
export const ramps=[{x0:-6.9,x1:13.2,y0:landingY,y1:2.36,z0:-10.9,z1:-9.55},{x0:13.2,x1:15.4,y0:2.36,y1:2.3,z0:-10.9,z1:-8.05},{x0:-18.6,x1:13.2,y0:.24,y1:2.3,z0:-9.4,z1:-8.05}]
export const rampFoot={x:-18.6,z:-8.72}
// The height of the feet of somebody at x,z on one of the stairs, or null.
export function onStairs(st,x,z){
 for(const f of st.flights){
  const a=(x-f.x)*f.dx+(z-f.z)*f.dz,b=Math.abs((x-f.x)*f.dz-(z-f.z)*f.dx)
  if(b<f.w/2+.12&&a>-f.g/2&&a<(f.n-.5)*f.g)return f.y+f.h*(a/f.g+.5)
 }
 for(const l of st.landings)if(x>=l.x0-.15&&x<=l.x1+.15&&z>=l.z0-.15&&z<=l.z1+.15)return l.y
 return null
}
export function onRamp(x,z){
 for(const r of ramps)if(x>=r.x0-.01&&x<=r.x1+.01&&z>=r.z0-.1&&z<=r.z1+.1)return Math.max(r.y0+(r.y1-r.y0)*(x-r.x0)/(r.x1-r.x0),ground(x,z))
 return null
}
