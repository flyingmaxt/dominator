// Getting on and off one of Jersey Devil Coaster's cars. The cars are open at
// both sides ahead of the saddle: a hand on the tube over the shield, the near
// foot up on its plate, the other one through between the saddle and the
// shield to the plate across, then down on the saddle; off again on the other
// side the same way backwards. Photo axes as in seat.js: x forward, y up, z
// out to the side they use.
import * as T from 'three'
import {K,RAKE,own as carAxes,at0,seatMatrix,toSeat} from './seat.js'
import {P,RAIL} from './track.js'
import {plate} from './seatroom.js'

const V=(...a)=>new T.Vector3(...a),clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
// The platform, .12 m below the top of the rail; where they stand beside a car.
const deck=(P-RAIL-at0.y)/K
export const beside={x:.6,z:.8}
const origin=[.3,deck],photo=carAxes.clone().invert().multiply(seatMatrix())
// Along a line of points, [u, x, y, z], smoothly and never past one of them.
const slope=(a,b,c)=>{const d=(b[0]-a[0]),e=(c[0]-b[0]);return i=>{const p=(b[i]-a[i])/d,q=(c[i]-b[i])/e;return p*q<=0?0:3*(d+e)/((2*e+d)/p+(e+2*d)/q)}}
function way(pts,u){
 if(u<=pts[0][0])return pts[0].slice(1);for(let i=1;i<pts.length;i++)if(u<=pts[i][0]){
  const a=pts[i-1],b=pts[i],w=(u-a[0])/(b[0]-a[0]),A=pts[i-2]??a,B=pts[i+1]??b,h=b[0]-a[0]
  const s0=i>1?slope(A,a,b):()=>0,s1=i<pts.length-1?slope(a,b,B):()=>0
  return [1,2,3].map(c=>{const m0=s0(c)*h,m1=s1(c)*h,w2=w*w,w3=w2*w;return (2*w3-3*w2+1)*a[c]+(w3-2*w2+w)*m0+(3*w2-2*w3)*b[c]+(w3-w2)*m1})}
 return pts.at(-1).slice(1)
}
// f: the figure in the seat's group; harness: its fit; u 0 beside the car, 1
// in the seat; side 1 the rider's left; turn: which way they face at the
// start, radians to the left.
export function climbPose(f,{harness,size,u,side:s,turn,t,id}){
 f.setVariant(size.variant);f.root.scale.set(...size.scale);f.hold(null)
 // The figure upright in the leaning seat, its zero on the platform.
 const o=toSeat(...origin);f.root.position.set(0,o[0],o[1]);f.root.rotation.set(RAKE,0,0)
 const k=f.root.scale,at=([x,y,z])=>V(s*z*K/k.x,(y-origin[1])*K/k.y,(x-origin[0])*K/k.z)
 const fromSeat=v=>{const p=v.applyMatrix4(photo);return [p.x,p.y,s*-p.z]}
 const heel=f.rest[11].y*k.y/K,thigh=f.at('thigh.L').sub(f.rest[0]),tall=f.rest[0].y*k.y/K
 // Where it all ends: hips and shoes as they are in the seat.
 const [hy,hz]=harness.hip,end=fromSeat(V(0,hy-thigh.y*k.y,hz-thigh.z*k.z)),foot=fromSeat(V(0,...harness.foot)),wide=harness.feet/K,up=harness.sole?harness.sole[0]-RAKE:0
 const on=[.56,plate+heel,.44],b=beside
 const near=way([[0,b.x,deck+heel,b.z+.09],[.06,b.x,deck+heel,b.z+.09],[.17,b.x-.02,plate+heel+.13,b.z-.12],[.29,...on],[.74,...on],[.84,mix(on[0],foot[0],.5),Math.max(on[1],foot[1])+.03,mix(on[2],wide,.5)],[.92,foot[0],foot[1],wide]],u)
 const far=way([[0,b.x-.03,deck+heel,b.z-.1],[.3,b.x-.03,deck+heel,b.z-.1],[.42,.56,plate+heel+.2,.5],[.53,.57,plate+heel+.32,.1],[.62,.57,plate+heel+.28,-.26],[.71,...on.slice(0,2),-.44],[.8,mix(on[0],foot[0],.5),Math.max(on[1],foot[1])+.02,-mix(on[2],wide,.5)],[.88,foot[0],foot[1],-wide]],u)
 const high=plate+tall*.955
 const hips=way([[0,b.x-.03,deck+tall*.99,b.z],[.14,b.x-.03,deck+tall*.97,b.z-.05],[.34,.5,mix(deck+tall,high,.8),b.z-.42],[.5,.47,high,.14],[.66,.44,high-.02,0],[.84,mix(.44,end[0],.55),mix(high,end[1],.6),0],[1,...end.slice(0,2),0]],u)
 const face=turn*(1-smooth(u/.42)),sit=smooth((u-.66)/.3),legs={},arms={},stoop=.34*smooth((u-.1)/.25)*(1-smooth((u-.86)/.14))
 const hip=at(hips);legs[s>0?'L':'R']={foot:at(near)};legs[s>0?'R':'L']={foot:at(far)}
 const lifted=q=>.35*clamp((q[1]-plate-heel)/.25)
 for(const [n,d] of [['L',1],['R',-1]]){const q=d===s?near:far;Object.assign(legs[n],{knee:V(d*mix(.1,harness.splay??.3,sit),.7*sit,1).applyAxisAngle(V(0,1,0),face),sole:[lifted(q)+up*sit,face+d*mix(.1,harness.sole?.[1]??.1,sit)]})}
 // The near hand on the tube first, then both; down on the thighs at the end.
 const size1=f.height/1.75,shoulder=f.rest[6].y
 for(const [n,d] of [['L',1],['R',-1]]){
  const first=d===s,m=smooth((u-(first?.055:.265))/.18)*(1-smooth((u-(first?.8:.76))/.16)),lap=smooth((u-.84)/.14)
  const hang=hip.clone().add(V(d*.24*size1,shoulder-f.rest[0].y-.49*size1,.08).applyAxisAngle(V(0,1,0),face))
  arms[n]={hand:at([.762,.778,s*d*(.077+.017*Math.sin(id*2.37))]),bar:{r:.0205,slant:.1,free:.7,scale:(k.x+k.y+k.z)/3},pinky:V(d,0,0),palm:V(0,-.8,.6),from:hang,mix:m,lap,close:smooth(m*2-1),elbow:V(d*.7,-.8,-.3),fingers:m>.5?'grip':'relaxed',
   rest:{fdir:V(-d*.1,-1,.22),palm:V(-d,0,-.3)}}
 }
 f.transitionTo('climb',t,id,.12)
 f.pose({hips:hip,pitch:mix(.05,-(.06+(harness.slouch||0))-RAKE,sit)+stoop*.35,lean:stoop,yaw:face,nod:.12+.2*stoop,neck:.4*(RAKE+(harness.slouch||0))*sit,look:.24*s*Math.sin(Math.PI*u)*Math.cos(Math.PI*u),legs,arms})
}
