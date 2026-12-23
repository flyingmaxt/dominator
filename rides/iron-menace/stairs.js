// The stairs of Iron Menace's station and maintenance bay, DOM-free: the
// queue's way up at the rear load corner, the guests' way down behind the
// booth and the mechanics' steps on the bay's outer face. view.js and bay.js
// build them from here, and whoever walks on them stands where the treads are.
//
// The queue's stairs are read off the off-ride video (f60X7NhdKTY, 4:35): a
// flight of 20 risers toward the station, two lanes wide with a rail between
// them, up to a landing under the rear window, then seven more at a right
// angle, away from the track, onto the platform. The exit's one long run down
// along a grey sheet wall shows at 4:09 and the bay's at 4:17; their landing
// and their exact places are estimates.
import {P,RAIL} from './track.js'
export const riser=P/27,going=.28
// The bay's floor beside the storage track lies below the platform (measured
// in the same video); so does the bottom of the channel under the station,
// whose depth is an estimate.
export const bayFloor=P-1.67,channel=RAIL-1.735
// A flight: its lowest riser at x,z, climbing along dx,dz from y in n risers
// of h; g its treads' depth and w its width.
const up=(n,o)=>({y:0,h:riser,g:going,n,...o})
const landX=[-5.15,-3.48],landZ=[-6,-3.6]
export const stairs={
 load:{
  flights:[up(20,{x:landX[0]-19*going,z:-4.8,dx:1,dz:0,w:2.4}),up(7,{x:-4.3,z:landZ[0],dx:0,dz:-1,y:20*riser,w:1.5})],
  landings:[{x0:landX[0],x1:landX[1],z0:landZ[0],z1:landZ[1],y:20*riser},{x0:landX[0],x1:landX[1],z0:-8.95,z1:landZ[0]-6*going,y:P}]
 },
 exit:{
  flights:[up(20,{x:12.87,z:6.35,dx:-1,dz:0,y:7*riser,w:1.02}),up(7,{x:15.68,z:6.35,dx:-1,dz:0,w:1.02})],
  landings:[{x0:12.87,x1:14,z0:5.84,z1:6.86,y:7*riser}]
 },
 bay:{
  flights:[up(27,{x:7.7,z:18.72,dx:-1,dz:0,w:.84,g:.26,h:(P-.13)/27})],
  landings:[{x0:-.36,x1:.94,z0:18.2,z1:19.14,y:P-.13}]
 }
}
// The height of the feet of somebody at x,z on one of the stairs, or null.
export function onStairs(st,x,z){
 for(const f of st.flights){
  const a=(x-f.x)*f.dx+(z-f.z)*f.dz,b=Math.abs((x-f.x)*f.dz-(z-f.z)*f.dx)
  if(b<f.w/2+.12&&a>-f.g/2&&a<(f.n-.5)*f.g)return f.y+f.h*(a/f.g+.5)
 }
 for(const l of st.landings)if(x>=l.x0-.15&&x<=l.x1+.15&&z>=l.z0-.15&&z<=l.z1+.15)return l.y
 return null
}
