// What stands out on Superman's grounds, DOM-free: every column with its foot,
// for whoever walks between them, and the stairs up to the service brake.
//
// The columns are where trackwork.js stands them (measured, supports.js and
// HANDOFF.md). The stairs to the service brake are an assumption: the laser
// scan shows its walkway but nothing that leads up to it, and maintenance has
// to get there. They stand on the outside of the brake where nothing passes.
import {frame,L,ground,wrap,liftPortals,liftFrames,brakePortals,xferFrame,shed,walks,P,sAt} from './track.js'
import {supports} from './supports.js'

const {hypot}=Math
const right=t=>{const n=hypot(t[0],t[2])||1;return [-t[2]/n,t[0]/n]}
// ---- Legs: {top:[x,y,z], foot:[x,y,z], r}.
const leg=(x,y,z,fx,fz,r)=>({top:[x,y,z],foot:[fx,ground(fx,fz),fz],r})
export function portalLegs(s,{half=2.75,over=1.2,r=.23,lean=.1,wall=false}={}){
 const {p,t}=frame(wrap(s)),[a,b]=right(t),y=p[1]+over
 return (wall?[1]:[-1,1]).map(k=>{const x=p[0]+a*k*half,z=p[2]+b*k*half,run=(y-ground(x,z))*lean;return leg(x,y,z,x+a*k*run,z+b*k*run,r)})
}
// The lift's: from the tube across them down, where somebody could walk by.
export const liftLegs=liftPortals.map(s=>{
 const F=liftFrames[s];if(!F)return {s,legs:portalLegs(s,{half:2.6,over:1.8,lean:.02})}
 const {p,t}=frame(s),[a,b]=right(t);return {s,legs:[0,1].map(i=>leg(p[0]+a*F.knee[i],p[1]-F.tube,p[2]+b*F.knee[i],p[0]+a*F.foot[i],p[2]+b*F.foot[i],F.r))}
})
const {x0,x1,z0,z1,top}=xferFrame,middle=(x0+x1)/2
export const columns=[
 ...supports.flatMap(q=>q.legs.map(([x,y,z,a,b])=>leg(x,y,z,a,b,q.d/2))),...liftLegs.flatMap(q=>q.legs),
 ...brakePortals.flatMap(s=>portalLegs(s,{half:2.35,over:1.05,lean:s<100?.04:.09,r:.17,wall:s<22})),
 ...[[73.5,1,2.75],[79.8,-1,2.6]].map(([s,k,o])=>{const {p,t}=frame(s),[a,b]=right(t),x=p[0]+a*k*o,z=p[2]+b*k*o;return leg(x,p[1]+1.75,z,x,z,.24)}),
 ...(()=>{const {p,t}=frame(164),[a,b]=right(t),x=p[0]+a*2.6,z=p[2]+b*2.6;return [[8.1,5.2],[-1.6,-9.6],[2.5,-2.2]].map(([i,j])=>leg(x,p[1]+2.2,z,x+i,z+j,.28))})(),
 ...[x0,middle,x1].flatMap(x=>[z0,-6.6,z1].filter(z=>z!==-6.6||x!==middle).map(z=>leg(x,top,z,x,z,.18))),
 ...[-28,-22.4,-16.8,-11.2].flatMap(x=>[-1.7,1.7].map(z=>leg(x,walks.transfer.y-.5,z,x,z,.13))),
 ...[[67.5,-1.6],[67.5,1.6],[73,-1.7],[73,1.5],[79,-1.7],[79,1.6],[85,-1.7],[85,1.7]].map(([s,k])=>{const {p,t}=frame(s),[a,b]=right(t),x=p[0]+a*k,z=p[2]+b*k;return leg(x,walks.turn.y-.3,z,x,z,.13)})
]
// ---- The stairs to the service brake: two flights beside each other along the
// outside of its walkway. a: meters along the track from the head, l: out from
// the walkway's edge. From the head down to a landing half way, and back.
export const svcStairs=(()=>{
 const s=806.3,{p,t}=frame(s),n=hypot(t[0],t[2]),d=[t[0]/n,t[2]/n],[a,b]=right(t),edge=walks.brake.w
 const place=(u,v)=>[p[0]+d[0]*u+a*(edge+v),p[2]+d[1]*u+b*(edge+v)]
 const head=frame(s+.5).p[1]+walks.brake.y,o=place(5.6,1.4),low=ground(...o),rise=head-low,m=17,h=rise/(2*m),g=.255
 return {s,head,low,h,m,g,w:.86,top:.95,land:1,d,out:[a,b],place,run:m*g,
  // From x, z back to u, v.
  local(x,z){const q=x-p[0],w=z-p[2];return [q*d[0]+w*d[1],q*a+w*b-edge]}}
})()
// How high its treads are at x, z, near a height y; null beside it.
export function onSvc(x,z,y=0){
 const {local,head,low,h,m,g,w,top,land,run}=svcStairs,[u,v]=local(x,z),mid=low+m*h
 if(u<-.02||u>top+run+land+.02||v<-.35||v>2*w+.12)return null
 // The head, joined to the walkway; the landing over both flights.
 if(u<=top){if(v<=w+.02)return head;return u>top-.6&&v>w+.1?low:null}
 if(u>=top+run)return v>-.02?mid:null
 const at=k=>Math.max(0,Math.min(m,k))
 const upper=v>=0&&v<=w?head-h*at(Math.ceil((u-top)/g)):null,lower=v>=w+.1?low+h*at(Math.ceil((u-top)/g)):null
 return upper??lower
}
export {L,shed,P,sAt}
