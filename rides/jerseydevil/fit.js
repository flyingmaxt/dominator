// How far Jersey Devil Coaster's lap bar comes down on each guest, how the
// feet stand on the plates and the straps lie over the shoulders, and where a
// crew member's hands take the bar. How a body sits: engine/seatfit.js. Seat
// space as in seat.js (x to the rider's left, y up, z forward).
import * as T from 'three'
import {seatFit} from '../../engine/seatfit.js'
import {K,own as carAxes,seatMatrix,toSeat,hinge,pan,plates,RAKE,openTurn,most,turnOf,bar,grip,strap,unlean,lean} from './seat.js'
import {solids,floor,plate} from './seatroom.js'

const V=(...a)=>new T.Vector3(...a),axis=V(1,0,0)
export const harness={hinge,way:1,hip:[.966,.29],foot:[.5,.95],feet:plates.half,splay:.3,rake:RAKE,clap:.5,bar:{r:grip.r,slant:.05},
 gripCentre:grip.centre,gripAxis:grip.axis,palm:(d,turn)=>V(0,-.8,-.6).applyAxisAngle(axis,turn)}
// How deep the skin is inside the pad or the arms either side of it.
export function depth(pts,turn){
 const c=Math.cos(turn),s=Math.sin(turn);let deep=0
 for(let i=0;i<pts.length;i+=4){
  const x=Math.abs(pts[i]);if(x>.3)continue
  const y0=pts[i+1]-hinge.y,z0=pts[i+2]-hinge.z,y=y0*c+z0*s-bar.y,z=-y0*s+z0*c-bar.z,along=y*bar.t[0]+z*bar.t[1],off=y*bar.n[0]+z*bar.n[1]
  const wide=x<bar.half,long=wide?bar.long:.025,thick=wide?bar.thick:.022,shift=wide?0:.045
  if(Math.abs(along-shift)>long||off<-.14)continue
  const d=thick-off;if(d>deep)deep=d
 }
 return deep
}
// The feet on their plates. The knee goes where the leg's length puts it: the
// foot stands as far forward as brings the thigh over the saddle, short legs
// hang above the plate.
function legs(q,scale){
 const [,sy,sz]=scale,hip=[pan.top+q.under*sz-.012,pan.back+q.back*sz-.016],h=lean(hip),thigh=q.thigh*sy,shin=q.shin*sy,ankle=plates.y+q.heel*sy+.012,side=plates.half-q.x*scale[0]
 let best=null
 for(let z=plates.z0+.04;z<=plates.z1;z+=.01){
  const d=[side,ankle-h[0],z-h[1]],l=Math.hypot(...d),reach=(thigh+shin)*.985,k=l>reach?reach/l:1,u=d.map(v=>v/l)
  const a=(thigh*thigh-shin*shin+l*l*k*k)/(2*l*k),r=Math.sqrt(Math.max(0,thigh*thigh-a*a))
  // The knee goes forward and up, square to the line from hip to foot.
  const p=[harness.splay,.7,1],q1=p[0]*u[0]+p[1]*u[1]+p[2]*u[2],n=p.map((v,i)=>v-q1*u[i]),nl=Math.hypot(...n),ky=h[0]+u[1]*a+n[1]/nl*r,kz=h[1]+u[2]*a+n[2]/nl*r
  const cost=Math.abs(ky-h[0]-.02)+(k<1?.4*(1/k-1):0);if(!best||cost<best.cost)best={cost,foot:[h[0]+d[1]*k,h[1]+d[2]*k],knee:[ky,kz]}
 }
 return {hip,knee:unlean(best.knee),foot:unlean(best.foot),bend:0,slide:0}
}
// ---- How a body settles into the seat: the back against its pad, the seat of
// the trousers on the saddle, a leg either side of it, the shoes flat on the
// plates ahead of the slanted sheets. Legs too short for the plates stand on
// the floor beside the saddle. Tried on the body itself: some of its skin
// against the solids of seatroom.js, in the photo axes.
const photo=carAxes.clone().invert().multiply(seatMatrix()),q0=toSeat(0,0),along=((a,b)=>[a[0]-b[0],a[1]-b[1]])(toSeat(1,0),q0),upward=((a,b)=>[a[0]-b[0],a[1]-b[1]])(toSeat(0,1),q0)
const picks=new Map(),part=[['low',/^(hips|spine)$/,220],['high',/^(chest|neck|shoulder.L)$/,200],['head',/^head$/,160],['thigh',/^thigh.L$/,150],['shin',/^shin.L$/,90],['foot',/^foot.L$/,90],['arm',/^(upperarm|forearm|radius).L$/,160]]
function picked(f){
 let q=picks.get(f.variant);if(q)return q
 const {position:P,skinIndex:I}=f.mesh.geometry.attributes,B=f.mesh.skeleton.bones,by=part.map(()=>[]);q={}
 for(let i=0;i<P.count;i++){const n=B[I.getX(i)].name,k=part.findIndex(p=>p[1].test(n));if(k>=0)by[k].push(i)}
 part.forEach(([n,,most],k)=>{const l=by[k],s=Math.max(1,l.length/most);q[n]=[];for(let i=0;i<l.length;i+=s)q[n].push(l[Math.floor(i)])})
 picks.set(f.variant,q);return q
}
const at=V()
function skin(f,names,see){
 const q=picked(f),P=f.mesh.geometry.attributes.position,k=f.root.scale,o=f.root.position
 f.root.updateMatrixWorld(true)
 for(const n of names)for(const i of q[n]){f.mesh.applyBoneTransform(i,at.fromBufferAttribute(P,i));see(at.multiply(k).add(o).applyMatrix4(photo),n)}
}
// What a place costs: every bit of skin more than a finger's width inside
// something hard counts by its square, foam gives a little.
const give={back:.014,bolster:.014,saddle:.03}
function clash(f,names,list=Object.keys(solids)){
 let sum=0;skin(f,names,p=>{const z=Math.abs(p.z);for(const s of list){const d=solids[s](p.x,p.y,z)-(give[s]??.004);if(d>0)sum+=(d*d+.002*d)*(s==='tube'||s==='wedge'?3:1)}});return sum
}
const surface=y=>y<.8?-.022+(.8-y)*.273:.008
const saddleAt=[[.05,.31],[.085,.322],[.12,.35],[.158,.398],[.2,.432],[.255,.459],[.31,.468],[.355,.458],[.385,.432],[.394,.402]]
const saddleY=x=>{let i=1;while(i<saddleAt.length-1&&saddleAt[i][0]<x)i++;const [a,b]=[saddleAt[i-1],saddleAt[i]];return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])))}
function settle(own,{f,size,pose,build:q,legs:out}){
 const [sx,sy]=size.scale,sole=q.heel*sy/K+.002
 own.slouch=0;own.sole=[RAKE,.12];own.bend=2;own.chin=0
 const move=(a,b)=>{own.hip=[own.hip[0]+along[0]*a+upward[0]*b,own.hip[1]+along[1]*a+upward[1]*b]}
 // The trunk: leaning so that loins and shoulder blades both meet the pad.
 const trunk=n=>{for(let i=0;i<n;i++){
  pose(own,0,'up');let low=-1,ly=.4,high=-1,hy=.9,seat=-1
  skin(f,['low','high','thigh'],(p,n)=>{const z=Math.abs(p.z)
   if(n!=='thigh'&&p.y>.33&&p.y<1.09&&z<(p.y<.8?.24:.235)){const d=surface(p.y)-p.x;if(n==='low'){if(d>low){low=d;ly=p.y}}else if(d>high){high=d;hy=p.y}}
   if(n!=='high'&&p.x>.05&&p.x<.385&&z<.125){const d=saddleY(p.x)-p.y;if(d>seat)seat=d}})
  own.slouch-=Math.max(-.12,Math.min(.12,(high-low)/Math.max(.2,hy-ly)*.8));own.slouch=Math.max(-.6,Math.min(.1,own.slouch))
  move(low-.012,seat-.024)
 }}
 // The legs: a place for the shoe, and which way the knee goes.
 // [x, z] of the ankle, the knee's way out, the toes' way out, the heel up.
 const stand=(kind,p)=>{const [x,z,splay,yaw,up]=p;own.foot=toSeat(x,(kind==='plate'?plate:floor)+sole+.17*sy*Math.sin(up));own.feet=z*K;own.splay=splay;own.sole=[RAKE+up,yaw]}
 const range={plate:[[.5,.62],[.39,.475],[.05,.9],[-.15,.35],[0,.55]],floor:[[.3,.6],[.17,.27],[.05,1.2],[-.05,.5],[0,.2]]},first={plate:[.545,.435,.35,.05,0],floor:[.44,.225,.5,.15,0]},size0=[.03,.02,.2,.12,.15]
 const price=(kind,p)=>{
  stand(kind,p);pose(own,0,'up')
  const foot=f.joint('foot.L',V()).multiply(f.root.scale).add(f.root.position),hip=f.joint('thigh.L',V()).multiply(f.root.scale).add(f.root.position),knee=f.joint('shin.L',V()).multiply(f.root.scale).add(f.root.position)
  const gap=Math.hypot(foot.x-own.feet,foot.y-own.foot[0],foot.z-own.foot[1]),far=Math.hypot(foot.x-hip.x,foot.y-hip.y,foot.z-hip.z)/((q.thigh+q.shin)*sy)
  hip.applyMatrix4(photo);knee.applyMatrix4(photo)
  // Shins near upright, the leg not quite straight.
  const shin=foot.applyMatrix4(photo).x-knee.x
  return clash(f,['thigh','shin','foot'])+gap*gap*8+Math.max(0,far-.95)*.2+.004*shin*shin+.0006*(p[3]-.12)**2+.0004*(p[2]-.35)**2+.0006*p[4]**2
 }
 const seek=kind=>{let p=first[kind].slice(),c=price(kind,p),step=size0.slice()
  // A long shoe has room only with its heel up on the slanted sheet.
  if(kind==='plate'){const t=[.53,.425,.35,-.02,.3],e=price(kind,t);if(e<c){c=e;p=t}}
  for(let round=0;round<3;round++){for(let i=0;i<5;i++)for(const d of [1,-1]){const t=p.slice();t[i]=Math.max(range[kind][i][0],Math.min(range[kind][i][1],t[i]+d*step[i]));if(t[i]===p[i])continue;const e=price(kind,t);if(e<c-1e-9){c=e;p=t;break}}step=step.map(s=>s*.55)}
  return {kind,p,c}}
 trunk(4)
 const reach=(q.thigh+q.shin)*sy/K,down=(()=>{const v=V(q.x*sx,...own.hip).applyMatrix4(photo);return Math.hypot(.53-v.x,v.y-plate-sole,.43-q.x*sx/K)})()
 let best=down<reach*1.02?seek('plate'):null
 if(!best||best.c>.0015||down>reach*.93){const b=seek('floor');if(!best||b.c<best.c)best=b}
 stand(best.kind,best.p);trunk(2);best=seek.call(null,best.kind);stand(best.kind,best.p);trunk(1)
 // The head off the headrest, not through it.
 pose(own,0,'up');let deep=0;skin(f,['head'],p=>{if(p.y>.8&&p.y<1.085&&Math.abs(p.z)<.07)deep=Math.max(deep,.008-p.x)})
 own.chin=Math.min(.15,Math.max(0,deep-.03)*3)
 own.stands=best.kind;out.hip=own.hip;out.foot=own.foot
}
// Which way the elbows go: over the bolsters or between them, never through.
function elbows(q,{f,pose}){
 const own=q.harness;own.elbow={lap:[.5,-.87,-.55],grip:[.5,-.87,-.55]}
 for(const [h,turn] of [['lap',0],['grip',q.turn]]){
  let best=null
  for(const e of [[.5,-.87,-.55],[.9,-.6,-.1],[1,-.2,0],[.6,-.8,.1],[.15,-1,-.2],[-.1,-1,0],[1,.1,.2],[.8,-.4,.4]]){own.elbow[h]=e;f.transition=null;pose(own,turn,h);const c=clash(f,['arm'],['back','bolster'])+(e[1]>-.3?2e-5:0);if(!best||c<best.c-1e-7)best={c,e}}
  own.elbow[h]=best.e
 }
}
// Of the skin of the trunk under the straps: its outline seen from the side.
function outlineOf(pts){
 const p=[];for(let i=0;i<pts.length;i+=4){const x=Math.abs(pts[i]);if(!pts[i+3]&&x>.096&&x<.17)p.push([pts[i+2],pts[i+1]])}
 p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const half=l=>{const h=[];for(const q of l){while(h.length>1&&(h[h.length-1][0]-h[h.length-2][0])*(q[1]-h[h.length-2][1])-(h[h.length-1][1]-h[h.length-2][1])*(q[0]-h[h.length-2][0])<=0)h.pop();h.push(q)}h.pop();return h}
 const hull=[...half(p),...half([...p].reverse())];if(!hull.length)return []
 const c=hull.reduce((a,q)=>[a[0]+q[0]/hull.length,a[1]+q[1]/hull.length],[0,0])
 return hull.map(([z,y])=>{const l=Math.hypot(z-c[0],y-c[1])||1;return [z+(z-c[0])/l*.012,y+(y-c[1])/l*.012]})
}
export const {level,seatLegs,fitted,fitOf,closedOn}=seatFit({pan,rake:RAKE,harness,depth,open:openTurn,most,turnOf,legs,settle,more:(q,o)=>{q.trunk=outlineOf(o.pts);elbows(q,o)}})

// The way of a taut strap in the side plane, [z, y], from the headrest over a
// trunk's outline to the bar's pad.
export function drape(from,to,trunk){
 const pts=(trunk||[]).filter(p=>p[1]>to[1]+.02),way=[from];let p=from
 for(let n=0;n<16;n++){
  let q=to;for(const r of pts){if(r===p||way.includes(r))continue;const c=(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);if(c>1e-6)q=r}
  way.push(q);if(q===to)break;p=q
 }
 if(way[way.length-1]!==to)way.push(to)
 return way
}
// Where hands take the bar at a turn, d 1 the rider's left.
export function holdPoints(turn,d){
 const at=grip.centre(d,.75).applyAxisAngle(axis,turn).add(hinge)
 return {bar:{at,axis:grip.axis(d),r:grip.r},belt:{at:at.clone(),axis:grip.axis(d),r:grip.r}}
}
