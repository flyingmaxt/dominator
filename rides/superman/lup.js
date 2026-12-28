// What riders are got off a stranded train on, DOM-free: the silver platform
// that stands at the foot of the lift (the operators' video of the sister ride
// calls it LUP, Lift Unload Platform) and the wheeled step for the safety
// brake. lupworks.js builds both.
//
// Measured: the platform's deck lies between the lift's two girders, level
// with their top flanges, 2.77 m along the slope and 3.3 m across (laser scan,
// s 88.8 to 91.6), and climbs a rack under the left one (front-row video). It
// goes up under the row. What is set up on it, how fast it climbs and who
// stands where are game choices, worked out from the seats: the riders hang
// face down, with their hips where `hip` is, and their feet come down onto a
// level step (REALISM.md).
import {CARS,carS,frame,liftTop,liftWalk,walks,crestS} from './track.js'
import {liftPlace,onWay,footAt,underTrack,rearY,stairFoot} from './footway.js'

export const lup={home:90.2,low:89.4,half:1.385,lat:[-1.51,1.79],drop:.05,speed:.5}
export const cart={home:-2.6,speed:.8}
// A rider's hips under the car, ahead of the row's middle and up from the
// rails, and how far below them their soles are.
export const hip=[-1.24,-1.06],leg=.9
// Per place: how far behind the row's middle the platform stops (its own
// middle) or the step on wheels, and where the crew stand, ahead of that and
// across. side: -1 the riders' left, where the stairs are.
//   behind  after the row, to let the foot flaps go
//   keys    beside its near end, for the two keys
//   hold    out of the way while they get off
//   shut    ahead of it, to push the harnesses back up
//   drive   at the levers, or at the end of the step on wheels
//   ride    the other one, on the way up
//   fold    to set the step up on the platform and take it down again
//   watch   the one from the levers while the riders get off
export const sites={
 lift:{side:-1,off:-1.65,behind:[-1.2],keys:[.7,-1.42],hold:[.7,-1.42],shut:[1.05],drive:[-.9,-1.0],ride:[-1.12,.55],fold:[-1.05,-.55],watch:[2.05,-2.55],lane:-2.55,riders:-2.62},
 brakes:{side:1,off:-1.24,behind:[-.95],keys:[.78,1.72],hold:[1.5,.92],shut:[1.35],drive:[-.62,1.5],ride:[1.5,.92],fold:[-.62,1.5],watch:[-2.2,1.6],lane:1.6,riders:1.68}
}
const right=t=>{const n=Math.hypot(t[0],t[2])||1;return [-t[2]/n,t[0]/n]}
// ---- The platform's plane when its middle is at s: d ahead of that, lat to a
// rider's right, h straight up from the deck.
export function deckPlane(s){
 const {p,t,u}=frame(s),n=liftTop(s)-lup.drop,[hx,hz]=right(t),o=[0,1,2].map(i=>p[i]+u[i]*n)
 return {o,t,u,h:[hx,hz],slope:Math.asin(t[1]),place:(d,lat,h=0)=>({x:o[0]+t[0]*d+hx*lat,y:o[1]+t[1]*d+h,z:o[2]+t[2]*d+hz*lat}),
  // The other way round: where x,z is on it, and how high the deck is there.
  at(x,z){const n=Math.hypot(t[0],t[2]),fx=t[0]/n,fz=t[2]/n,dx=x-o[0],dz=z-o[2],d=(dx*fx+dz*fz)/n;return {d,lat:dx*hx+dz*hz,y:o[1]+t[1]*d}}}
}
// ---- Where the step's middle goes under row r of a train there, and how high
// its top is over the deck: straight under the hips, whatever the slope.
export function stepFor(site,s){
 const e=site==='lift'?frame(s).t[1]:0,c=Math.sqrt(1-e*e),floor=site==='lift'?-(liftTop(s)-lup.drop):-walks.brake.y
 const h=(floor+hip[1]-leg*c)/c
 return {d:hip[0]-(leg+h)*e,h}
}
// The place on the track the carrier stops at for row r.
export const stopFor=(site,t,r)=>carS(t.s)[r]+sites[site].off
// Can the platform get under every row of a train standing here?
export const reaches=s=>{const c=carS(s);return c[CARS-1]+sites.lift.off>=lup.low&&c[0]<crestS-2}
// ---- The way off the step. Behind the riders hangs the lower part of their
// seat, in front of them the open vests: they duck forward by `duck` and go out
// between the two, along the step, under the seats next to them. Then down
// over boxes at its end: three to the stairs beside the lift, two to the
// walkway in the brake. [lat, height over the floor], outward.
export const duck=.28,depth=[-.19,.5],boxW=.235
const treadOver=s=>(lup.drop+liftWalk.tread)/frame(s).u[1]
export function boxes(site,s,h){
 const lift=site==='lift',n=lift?3:2,to=lift?treadOver(s):0,z=lift?lup.lat[0]:1.27
 return Array.from({length:n},(_,i)=>[z+(lift?-1:1)*boxW*(i+.5),h-(h-to)*(i+1)/(n+1)])
}
// ---- The floor near the lift: the platform's deck where it is, the girder
// between, the stairs' treads.
export function floorBy(s0,x,z){
 const q=onWay(x,z);if(q?.s==null||q.s<stairFoot-.3)return footAt(x,z)
 const p=deckPlane(s0).at(x,z);if(Math.abs(p.d)>lup.half+.12||p.lat<-2.12||p.lat>lup.lat[1]+.05)return footAt(x,z)
 const k=Math.max(0,Math.min(1,(p.lat+2.12)/.5));return k>=1?p.y:footAt(liftPlace(q.s,-2.4).x,liftPlace(q.s,-2.4).z)*(1-k)+p.y*k
}
// ---- One way of naming a place at a row: d ahead of the stop (sites), lat,
// h over the floor.
export function placeAt(site,s,d,lat,h=0){
 if(site!=='lift'){const q=underTrack(s+d,lat);return {...q,y:rearY(q.x)+h}}
 const p=deckPlane(s);if(lat>-2)return p.place(d,lat,h)
 const q=p.place(d,lat);return {x:q.x,z:q.z,y:footAt(q.x,q.z)+h}
}
// ---- What the crew hold: the levers on their post at the lower left corner
// of the platform (at(1) forward, up the lift; at(-1) back), the handle at the
// rear end of the step on wheels.
export const levers={d:-1.24,lat:-1.42,h:.98,n:4,at:k=>({d:-1.24+.05*k,lat:-1.36,h:1.13-.012*Math.abs(k)})}
export const push={d:-.26,lat:1.5,h:.99}
