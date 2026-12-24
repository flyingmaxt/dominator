// The ways up to and down from Jersey Devil Coaster's platform, DOM-free:
// view.js builds them from here, and whoever walks on them stands where the
// treads are. The crew's stairs off the rear end of the load side are in the
// player's aerial and night pictures: seventeen treads down away from the
// station to a concrete pad. The ramp along the unload side is in their
// videos; the queue's stairs at the front end are an estimate.
import {P} from './track.js'
const flight=(x,z,dx,w,n=16,g=.29)=>({flights:[{x,z,dx,dz:0,y:0,n,h:P/n,g,w}],landings:[]})
// A flight: its lowest riser at x,z, climbing along dx from y in n risers of h.
export const stairs={
 queue:{...flight(16.6+16*.29,-4.45,-1,1.5),top:[16.4,-4.45],foot:[21.7,-4.45]},
 crew:{...flight(-15.2-17*.285,-3.05,1,1.25,17,.285),top:[-15,-3.05],foot:[-20.4,-3.05]}
}
// The concrete pad at the foot of the crew's stairs, and along their south side
// to the platform's end.
export const pad={x0:-21.6,x1:-15.2,z0:-5.4,z1:-2.3}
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
