// The ways up to and down from Jersey Devil Coaster's platform, DOM-free:
// view.js builds them from here, and whoever walks on them stands where the
// treads are. The yellow-nosed crew stairs at the rear of the load side and
// the ramp along the unload side are in the player's videos; the queue's
// stairs at the front end are an estimate.
import {P} from './track.js'
const flight=(x,z,dx,w,n=16,g=.29)=>({flights:[{x,z,dx,dz:0,y:0,n,h:P/n,g,w}],landings:[]})
// A flight: its lowest riser at x,z, climbing along dx from y in n risers of h.
export const stairs={
 queue:{...flight(16.6+16*.29,-4.45,-1,1.5),top:[16.4,-4.45],foot:[21.7,-4.45]},
 crew:{...flight(-15.2-16*.29,-2.35,1,1.05),top:[-15,-2.35],foot:[-20.3,-2.35]}
}
export function onStairs(st,x,z){
 for(const f of st.flights){
  const a=(x-f.x)*f.dx,b=Math.abs(z-f.z)
  if(b<f.w/2+.12&&a>-f.g/2&&a<f.n*f.g+.05)return Math.min(P,f.y+f.h*(a/f.g+.5))
 }
 return null
}
// The exit ramp: along the unload side from the wide part of the deck, down
// toward the front.
export const ramp={x0:-7.9,x1:12,z0:4.05,z1:5.65,top:[-7.9,4.85],foot:[12,4.85]}
export const onRamp=(x,z)=>x>=ramp.x0&&x<=ramp.x1&&z>=ramp.z0-.1&&z<=ramp.z1+.1?P*(1-(x-ramp.x0)/(ramp.x1-ramp.x0)):null
