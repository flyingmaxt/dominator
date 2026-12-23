// The height of a walker's feet along the ride's own walkways: beside the
// brake run and the transfer section, and on the lift's landing, stairs and
// top. DOM-free; trackwork.js builds the same ones.
//
// From the video, with its lens fitted to the rails: the walkways beside the
// brakes are level with the rails, from 1.4 to 2.5 m either side of the
// middle, and end in a short ramp at the platform; the lift's treads lie in
// the plane of the rails, from 1.5 to 2.5 m either side, some 40 cm apart up
// the slope, from a landing at its foot to a curved grating over the top.
import {P,RAIL,frame,rise,sAt,at,startX,liftFoot,crestS,joints,chainEnd,carS,wrap} from './track.js'
import {station} from './platform.js'
export const walkway={inner:1.4,outer:2.5}           // beside the brakes
export const treads={inner:1.5,outer:2.5,rise:.176}  // beside the lift
// Along the brake run, by x.
export const deckAt=x=>frame(sAt(Math.max(startX+.2,Math.min(joints[1],x)))).p[1]-.015
// ---- The panels out on the ride, all from the video: small sloped steel
// boxes. One on the handrail at each brake section, load side; the transfer
// panel on two struts outside the transfer section's exit-side handrail, so it
// moves with the section; one at the foot of the lift, away from the station.
// x,z: the middle of the box; y: the bottom of it; face: the way somebody
// using it looks; stand: where they do.
export const brakeSpots={
 br1:{x:-46.5,z:-2.5,y:deckAt(-46.5)+1.15,face:Math.PI,stand:{x:-46.5,z:-1.95}},
 br2:{x:-31.8,z:-2.5,y:deckAt(-31.8)+1.15,face:Math.PI,stand:{x:-31.8,z:-1.95}}
}
export const transferSpot={x:-15,z:2.9,y:deckAt(-15)+1.225,face:0,stand:{x:-15,z:2.02}}
export const ramp={x0:joints[1],x1:station.rear}
export const rampY=x=>x>=ramp.x1?P:x<=ramp.x0?deckAt(x):deckAt(ramp.x0)+(P-deckAt(ramp.x0))*(x-ramp.x0)/(ramp.x1-ramp.x0)
// ---- The lift, straight in plan: how far along it (s) and to a rider's
// right (lat) a place is. Its right side faces the station.
// The landing is a level green plate between these, out to `wide` up to the
// jog, then the stairs' width.
export const landing={s0:159.5,s1:167,jog:165.2,inner:1.3,wide:2.62}
export const topS=chainEnd+1.2                        // the grating ends here
export const landingY=frame(landing.s1).p[1]
const A=frame(landing.s0).p,B=frame(topS).p,len=Math.hypot(B[0]-A[0],B[2]-A[2]),dx=(B[0]-A[0])/len,dz=(B[2]-A[2])/len
const table=[];for(let s=landing.s0;s<=topS+.001;s+=.2){const p=frame(s).p;table.push([(p[0]-A[0])*dx+(p[2]-A[2])*dz,s])}
export function onLift(x,z){
 const a=(x-A[0])*dx+(z-A[2])*dz
 let lo=0,hi=table.length-1;if(a<=table[0][0])return {s:landing.s0+a,lat:-(x-A[0])*dz+(z-A[2])*dx}
 if(a>=table[hi][0])return {s:topS+a-table[hi][0],lat:-(x-A[0])*dz+(z-A[2])*dx}
 while(hi-lo>1){const m=(lo+hi)>>1;if(table[m][0]<a)lo=m;else hi=m}
 const [a0,s0]=table[lo],[a1,s1]=table[hi],s=s0+(s1-s0)*(a-a0)/(a1-a0),p=frame(s).p
 return {s,lat:-(x-p[0])*dz+(z-p[2])*dx}
}
// Where s, lat is in plan; heading: the way up.
export function liftPlace(s,lat){const p=frame(s).p;return {x:p[0]-dz*lat,z:p[2]+dx*lat}}
export const upHeading=Math.atan2(dx,dz)
{const s=162.4,b=liftPlace(s,-2.8),a=liftPlace(s,-2.08);brakeSpots.lift={s,...b,y:landingY+1.15,face:Math.atan2(b.x-a.x,b.z-a.z),stand:a}}
// Every panel out there by name.
export const fieldSpots={...brakeSpots,transfer:transferSpot}
// The plane of the walkway beside the lift, and the tread somebody stands on.
export const liftPlane=s=>s<=landing.s1?landingY:Math.max(landingY,frame(Math.min(s,topS)).p[1])
export const treadY=s=>s<=landing.s1?landingY:s>crestS-4?liftPlane(s):landingY+treads.rise*Math.floor((liftPlane(s)-landingY)/treads.rise+1e-6)
export const nearLift=(x,z)=>{if(x>54||x<-30||z<9||z>23)return null;const q=onLift(x,z);return q.s>landing.s0-.3&&q.s<topS+.3&&Math.abs(q.lat)<3?q:null}
// ---- One frame for a train wherever it can be evacuated: d meters ahead of
// car r's middle, lat to the riders' right, and the floor there.
export function beside(t,r,d,lat){
 const s=wrap(carS(t.s)[r])+d
 if(s>120){const q=liftPlace(s,lat);return {...q,y:treadY(s),s,lat}}
 const q=at(s);return {x:q.x,z:lat,y:rampY(q.x),s,lat}
}
