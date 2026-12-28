// The ride's own walkways, DOM-free: where they lead and how high a walker's
// feet are on them. trackwork.js builds the same ones.
//
// Measured (track.js): in front of the station a red walkway runs on under the
// track, round the turn to the foot of the lift, where steps join the stairs
// beside the lift, on a rider's left. Behind it the walkway goes on under the
// transfer track and the safety brake. The service brake has one of its own
// that nothing on foot leads to. So a train on the lift or in the safety brake
// is reached from the platform on the level.
import {P,RAIL,liftDrive,frame,sAt,joints,walks,ramp,liftWalk,liftTop,stairFoot,topS,carS,wrap,ground,L,crestS} from './track.js'
import {station,levelAt} from './platform.js'

const right=t=>{const n=Math.hypot(t[0],t[2])||1;return [-t[2]/n,t[0]/n]}
// A place beside the lift's rails: the tread's plane, lat to a rider's right.
export function liftPlace(s,lat=(liftWalk.z0+liftWalk.z1)/2){
 const {p,t,u}=frame(s),[hx,hz]=right(t),d=liftTop(s)+liftWalk.tread
 return {x:p[0]+u[0]*d+hx*lat,y:p[1]+u[1]*d,z:p[2]+u[2]*d+hz*lat}
}
export function underTrack(s,lat){const {p,t}=frame(wrap(s)),[hx,hz]=right(t);return {x:p[0]+hx*lat,z:p[2]+hz*lat}}
// ---- The way from the front of the station to the top of the lift as one
// line: under the track, over the plates, up the stairs. a: meters along it;
// w: half its width; s: the ride's, on the stairs.
export {stairFoot,topS}
export const way=(()=>{
 const q=ramp.front.map((x,i)=>({x,z:0,y:i<2?ramp.y:walks.turn.y,w:walks.turn.w-.4}));for(let s=walks.front[0]+.4;s<=walks.front[1]-1.8;s+=.6)q.push({...underTrack(s,0),y:walks.turn.y,w:walks.turn.w-.25})
 const e=liftPlace(stairFoot),b=underTrack(walks.front[1]-1.1,-2.1)
 q.push({...b,y:walks.turn.y,w:.6})
 q.push({x:e.x-(e.x-b.x)*.3,z:e.z-(e.z-b.z)*.3,y:walks.turn.y,w:.5})
 for(let s=stairFoot;s<=topS;s+=.8)q.push({...liftPlace(s),w:.42,s})
 let a=0;q.forEach((p,i)=>{if(i)a+=Math.hypot(p.x-q[i-1].x,p.z-q[i-1].z);p.a=a})
 return q
})()
const box={x0:Math.min(...way.map(p=>p.x))-5,x1:Math.max(...way.map(p=>p.x))+2.6,z0:-2.6,z1:way.at(-1).z+1}
// The nearest place on it: {a,lat (to the right going up),y,w,s}.
export function onWay(x,z){
 if(x<station.front||x<box.x0||x>box.x1||z<box.z0||z>box.z1)return null
 let best=null,bd=1e9
 for(let i=1;i<way.length;i++){
  const p=way[i-1],q=way[i],dx=q.x-p.x,dz=q.z-p.z,n=dx*dx+dz*dz,k=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/n)),ex=x-p.x-dx*k,ez=z-p.z-dz*k,d=Math.hypot(ex,ez)
  if(d<bd-1e-9){bd=d;const l=Math.sqrt(n);best={a:p.a+k*(q.a-p.a),lat:(-ex*dz+ez*dx)/l,off:d,y:p.y+(q.y-p.y)*k,w:p.w+(q.w-p.w)*k,s:p.s==null||q.s==null?q.s??null:p.s+(q.s-p.s)*k}}
 }
 // Beside the lift as far out as the far girder: the platform between them.
 return best&&best.off<(best.s==null?3:4.7)?best:null
}
export const wayAt=a=>{let i=1;while(i<way.length-1&&way[i].a<a)i++;const p=way[i-1],q=way[i],k=Math.max(0,Math.min(1,(a-p.a)/(q.a-p.a)));return {x:p.x+(q.x-p.x)*k,z:p.z+(q.z-p.z)*k,y:p.y+(q.y-p.y)*k}}
// Treads are level: a foot stands on one or the next.
export const treadRise=.19
const footY=w=>w.s==null?w.y:way.find(p=>p.s!=null).y+treadRise*Math.floor((w.y-way.find(p=>p.s!=null).y)/treadRise+.5)
// ---- Behind the station, by x: the transfer track's walkway, a step, and the
// safety brake's, sloping with the rails.
export const rear={x0:-58.6,x1:station.rear,sf:-31.2}
export function rearY(x){return x>=rear.x1?P:x>ramp.rear[2]?ramp.y+(walks.transfer.y-ramp.y)*(ramp.rear[1]-x)/(ramp.rear[1]-ramp.rear[2]):x>=rear.sf?walks.transfer.y:frame(wrap(sAt(x))).p[1]+walks.brake.y}
export const rearSide=x=>x>=rear.sf?[-walks.transfer.w+.25,walks.transfer.w-.25]:x>-33.6?[-walks.brake.w+.25,walks.brake.w-.25]:[-walks.beside+.2,walks.brake.w-.25]
// The floor under somebody's feet, wherever the crew goes on foot.
export function footAt(x,z){
 if(x<station.rear&&x>rear.x0&&Math.abs(z)<2.6)return rearY(x)
 const w=onWay(x,z);if(w&&Math.abs(w.lat)<w.w+.5)return footY(w)
 return levelAt(x,z)
}
// ---- The platform of the lift's drive, over the spine at the lift's foot, and
// the ladder up to it from the walkway (trackwork.js). Its own frame: u along the
// track, v to a rider's right.
const D=(()=>{const {p,t}=frame(liftDrive.s),n=Math.hypot(t[0],t[2]);return {x:p[0],z:p[2],a:t[0]/n,b:t[2]/n}})()
export const driveAt=(u,v,y=0)=>({x:D.x+D.a*u-D.b*v,y:liftDrive.y+y,z:D.z+D.b*u+D.a*v})
export const driveOf=(x,z)=>[(x-D.x)*D.a+(z-D.z)*D.b,-(x-D.x)*D.b+(z-D.z)*D.a]
export const driveDeck={u:[-1.4,1.62],v:[.74,1.52]},driveHead=Math.atan2(D.a,D.b)
// u: its middle; v: the rungs, whoever is on it, and the edge they step over.
export const ladder={u:-.75,rungs:1.9,v:2.22,edge:1.52,low:walks.turn.y,high:liftDrive.y}
// ---- The boxes out on the ride. The one at the foot of the lift is in the
// operators' video (three devices on a post beside the stairs); the transfer
// panel's place is an assumption: on the walkway's handrail by the station,
// where the whole table is in sight.
export const fieldSpots=(()=>{
 const l=liftPlace(stairFoot+1.4,-3.18),n=liftPlace(stairFoot+1.4,-2.45)
 return {
  lift:{...l,y:l.y+1.4,face:Math.atan2(l.x-n.x,l.z-n.z),stand:n},
  transfer:{x:-12.2,y:walks.transfer.y+1.42,z:walks.transfer.w+.06,face:0,stand:{x:-12.2,z:walks.transfer.w-.62}}
 }
})()
// ---- One frame for a train wherever it can be evacuated: d meters ahead of
// row r's middle, lat to the riders' right, and the floor there.
export function beside(t,r,d,lat){
 const s=carS(t.s)[r]+d
 if(s>70&&s<200){const q=liftPlace(s,lat),l=(lat-liftWalk.z0)/(liftWalk.z1-liftWalk.z0);return {...q,s,lat,stairs:l>-.1&&l<1.1}}
 const q=underTrack(s,lat);return {...q,y:rearY(q.x),s,lat}
}
export {ground,L,crestS}
