// The stairs at El Toro's station, DOM-free: view.js builds them from here, and
// whoever walks on them stands where the treads are. The handrail of the way
// in at the rear is in the laser scan; the steps themselves, and the riders'
// way down between the building and the second hill, are estimates.
import {P,ground} from './track.js'
// A flight: its lowest riser at x,z, climbing along dx,dz from y in n risers
// of h; g its treads' depth and w its width.
const low=-.25
export const stairs={
 load:{flights:[{x:-25.72,z:4.95,dx:1,dz:0,y:ground(-26,4.95),n:19,h:(P-ground(-26,4.95))/19,g:.28,w:1.7}],landings:[]},
 exit:{flights:[{x:-7.68,z:-4.45,dx:-1,dz:0,y:low,n:19,h:(P-low)/19,g:.28,w:1.15}],landings:[]}
}
// The height of the feet of somebody at x,z on one of the stairs, or null.
export function onStairs(st,x,z){
 for(const f of st.flights){
  const a=(x-f.x)*f.dx+(z-f.z)*f.dz,b=Math.abs((x-f.x)*f.dz-(z-f.z)*f.dx)
  if(b<f.w/2+.12&&a>-f.g/2&&a<(f.n-.5)*f.g)return f.y+f.h*(a/f.g+.5)
 }
 return null
}
