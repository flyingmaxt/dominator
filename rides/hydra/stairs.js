// The stairs of Hydra's station and of the landing at the foot of its lift,
// DOM-free. view.js builds them from here, and whoever walks on them stands
// where the treads are.
//
// The queue's way up at the rear of the load side is in the front-row video
// as the train comes in (cream stringers, a silver rail each side), as is
// the landing beside the foot of the lift. The guests' way down behind the
// cubbies and the steps from that landing to the ground are estimates:
// neither shows in the video.
import {P,frame,ground} from './track.js'
// A flight: its lowest riser at x,z, climbing along dx,dz from y in n risers
// of h; g its treads' depth and w its width.
const up=(n,o)=>({y:0,n,...o}),low=frame(167).p[1],toe=ground(38.6,14.9)
export const stairs={
 load:{flights:[up(15,{x:-6.45,z:-12.9,dx:1,dz:0,y:.3,h:(P-.3)/15,g:.28,w:1.9})],landings:[]},
 exit:{flights:[up(15,{x:-.41,z:8.25,dx:1,dz:0,y:.42,h:(P-.42)/15,g:.29,w:1.3})],landings:[]},
 // Down from the landing at the foot of the lift, on the station's side,
 // toward the station: the slope below comes up to meet it.
 lift:{flights:[up(18,{x:38.8,z:14.9,dx:1,dz:0,y:toe,h:(low-toe)/18,g:.29,w:1.05})],landings:[{x0:43.85,x1:46,z0:14.35,z1:16.2,y:low}]}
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
