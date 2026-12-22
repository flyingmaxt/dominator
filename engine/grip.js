// How a hand closes round a bar. The bar is laid across the palm until it
// touches; then each finger bends, joint by joint, until its skin meets the
// bar, and the thumb comes round the other side. Solved once for a body, a
// hand and a thickness of bar, on the hand's own vertices, so that no finger
// sinks into what it holds and none hangs off it.
import * as T from 'three'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// How far flesh gives, in metres.
const give=.0015,soft=.004
const chains={f2:['f2','f2t','f2d'],f3:['f3','f3t','f3d'],f4:['f4','f4t','f4d'],f5:['f5','f5t','f5d'],thumb:['thumb','thumbtip','thumbd']}

// The hand's vertices, each with its pull from the palm and from the three
// bones of one finger. Everything is in the body's own space at rest.
function parts(geometry,names,s){
 const {position:P,skinIndex:I,skinWeight:W}=geometry.attributes,owner=new Map(),out={palm:[],solid:[]}
 for(const [f,list] of Object.entries(chains)){out[f]=[];list.forEach((n,j)=>owner.set(names.indexOf(n+'.'+s),[f,j]))}
 const hand=names.indexOf('hand.'+s)
 for(let i=0;i<P.count;i++){
  const pull={};let own=0
  for(let c=0;c<4;c++){
   const b=I.getComponent(i,c),w=W.getComponent(i,c);if(!w)continue
   if(b===hand){own+=w;continue}
   const o=owner.get(b);if(o)(pull[o[0]]??=[0,0,0])[o[1]]+=w
  }
  const best=Object.entries(pull).sort((a,b)=>sum(b[1])-sum(a[1]))[0]
  if(own+(best?sum(best[1]):0)<.6)continue
  const p=V(P.getX(i),P.getY(i),P.getZ(i))
  if(best&&sum(best[1])>.45)out[best[0]].push({p,w:best[1]})
  if((!best||sum(best[1])<=.6)&&!pull.thumb)out.palm.push(p)
  if((!best||sum(best[1])<=.1)&&!pull.thumb)out.solid.push(p)
 }
 return out
}
const sum=a=>a[0]+a[1]+a[2]

// The bar across a hand: axis (towards the little finger) and centre, both
// from the wrist, in the hand's rest frame, and a rotation for each joint.
export function solveGrip(geometry,names,rest,palm,s,r,slant=0){
 const at=n=>rest[names.indexOf(n+'.'+s)],hand=at('hand'),{normal,fdir,pinky}=palm
 const across=V().copy(pinky).addScaledVector(fdir,-pinky.dot(fdir)).normalize()
 // A bar lies a little askew in a real grip, nearer the heel of the hand at
 // the little finger.
 const axis=across.clone().multiplyScalar(Math.cos(slant)).addScaledVector(fdir,-Math.sin(slant)).normalize()
 const along=axis.clone().cross(normal).normalize();if(along.dot(fdir)<0)along.negate()
 // Where it crosses the palm was fitted on five bodies: this far past the
 // knuckles every finger can close on it, a thick bar nearer the fingers.
 const k=palm.size,mid=palm.knuckle.clone().addScaledVector(fdir,Math.max(.005,Math.min(.015,.005+.45*(r/k-.018)))*k),skin=parts(geometry,names,s)
 let lift=0
 for(const p of skin.palm){
  const d=p.clone().sub(mid),u=d.dot(along),l=d.dot(axis)
  if(Math.abs(u)<r&&Math.abs(l)<.05*k)lift=Math.max(lift,d.dot(normal)+Math.sqrt(r*r-u*u))
 }
 // The pads under the fingers flatten against it.
 const centre=mid.addScaledVector(normal,lift-soft*k)
 // Deepest point of a finger inside the bar, negative when clear: of the
 // whole finger, or of the skin of one bone.
 const tmp=V(),q=V(),all=V()
 function depth(list,h,turns){
  let deep=-1
  for(const {p,w} of list){
   all.copy(p).multiplyScalar(1-sum(w))
   for(let j=0;j<3;j++)if(w[j]){
    q.copy(p)
    for(let i=j;i>=0;i--)q.sub(h[i]).applyQuaternion(turns[i]).add(h[i])
    all.addScaledVector(q,w[j])
   }
   tmp.copy(all).sub(centre);const l=tmp.dot(axis);tmp.addScaledVector(axis,-l)
   deep=Math.max(deep,r-tmp.length())
  }
  return deep
 }
 // Bend one joint until the finger touches.
 function close(list,h,turns,j,set,from,to){
  let last=from
  for(let a=from;a<=to+1e-6;a+=.06){
   set(a)
   if(depth(list,h,turns)>give){let lo=last,hi=a;for(let i=0;i<5;i++){const m=(lo+hi)/2;set(m);if(depth(list,h,turns)>give)hi=m;else lo=m}set(lo);return lo}
   last=a
  }
  set(last);return last
 }
 const joints={}
 for(const [n,f] of ['f2','f3','f4','f5'].entries()){
  const F=palm.finger[n],h=chains[f].map(at),turns=[0,1,2].map(()=>new T.Quaternion()),swing=new T.Quaternion().setFromAxisAngle(normal,F.close*.85)
  const set=j=>a=>{turns[j].setFromAxisAngle(F.ax,a);if(!j)turns[0].premultiply(swing)},list=skin[f],pad=[0,1,2].map(j=>list.filter(({w})=>w[j]>.7*sum(w)))
  set(0)(-.35);turns[1].identity();turns[2].identity()
  // Closing the knuckle first and as far as it goes can leave the rest of
  // the finger standing off. Try it less closed too, the end joint curling
  // with the middle one more or less, and keep what lies best on the bar.
  const most=close(list,h,turns,0,set(0),-.35,1.35);let best=null
  for(let k=0;k<8;k++)for(const w of [0,.35,.7]){
   const a=most-k*.11,both=v=>{set(1)(v);set(2)(v*w)};both(0);set(0)(a)
   const t=close(list,h,turns,1,both,0,1.7),d=close(list,h,turns,2,set(2),t*w,1.05)
   const cost=pad.reduce((c,q,j)=>c+(q.length?Math.max(0,-depth(q,h,turns))*[1,1.2,1.5][j]:0),0)+.003*Math.abs(d-.6*t)
   if(!best||cost<best.cost)best={cost,a:[a,t,d]}
  }
  best.a.forEach((a,j)=>set(j)(a))
  chains[f].forEach((b,j)=>joints[b]=turns[j])
 }
 // The thumb: of all the ways it can swing round the near side of the bar
 // without entering it, the one that reaches farthest and lies closest.
 {
  const h=chains.thumb.map(at),tip=palm.thumbTip,root=skin.thumb.filter(({w})=>w[0]>=.5),list=skin.thumb.filter(({w})=>w[0]<.5),pads=list.filter(({w})=>w[2]>.6)
  let best=null
  const swings=[-.5,-.25,0,.25,.5],turns=[0,1,2].map(()=>new T.Quaternion()),base=new T.Quaternion(),e=V()
  for(const o of [0,.2,.4,.6,.8,1])for(const t of swings)for(const c of [0,.2,.45,.75]){
   base.setFromAxisAngle(palm.thumb,t).slerp(palm.opposed,o);turns[0].copy(base)
   turns[1].setFromAxisAngle(palm.thumb,c);turns[2].setFromAxisAngle(palm.thumb,c*.8)
   if(depth(list,h,turns)>give*1.4||depth(root,h,turns)>.004*k)continue
   e.copy(tip);for(let i=2;i>=0;i--)e.sub(h[i]).applyQuaternion(turns[i]).add(h[i])
   const pad=depth(pads,h,turns);e.sub(centre)
   // The angle round the bar from the palm, by way of the wrist's side.
   const round=Math.atan2(-e.dot(along),-e.dot(normal)),wrap=round<-1?round+2*Math.PI:round,drift=Math.abs(e.dot(axis)+.05*k)
   const cost=Math.abs(pad)*26-Math.min(2.6,wrap)*.34+drift*2.2+Math.abs(t)*.12+c*.05
   if(!best||cost<best.cost)best={cost,o,t,c,q:turns.map(x=>x.clone())}
  }
  if(!best)best={q:[new T.Quaternion().setFromAxisAngle(palm.thumb,-.5),new T.Quaternion(),new T.Quaternion()]}
  chains.thumb.forEach((b,j)=>joints[b]=best.q[j])
 }
 return {axis,centre:centre.sub(hand),joints}
}

// A closed fist: the knuckles square and each finger rolled up until its end
// beds into the palm, short of the back of the hand, on the hand's own skin
// again. A rotation for each joint of the four fingers.
export function solveFist(geometry,names,rest,palm,s){
 const at=n=>rest[names.indexOf(n+'.'+s)],{normal,fdir,pinky,knuckle}=palm,k=palm.size,skin=parts(geometry,names,s),d=V(),all=V(),q=V(),joints={}
 const flat=p=>{d.copy(p).sub(knuckle);return [d.dot(fdir),d.dot(pinky),d.dot(normal)]}
 // The back of the hand, and how high it is under a point of its plane.
 const near=(q,u,l,r)=>(q[0]-u)**2+(q[1]-l)**2<r*r*k*k,solid=skin.solid.map(flat),dorsal=solid.filter(q=>!solid.some(o=>o[2]<q[2]-.008*k&&near(o,q[0],q[1],.008)))
 const back=(u,l)=>{let w=0,h=0;for(const q of dorsal){const e=1/((q[0]-u)**2+(q[1]-l)**2+1e-6)**2;w+=e;h+=e*q[2]}return h/w}
 for(const [n,f] of ['f2','f3','f4','f5'].entries()){
  const F=palm.finger[n],h=chains[f].map(at),turns=[0,1,2].map(()=>new T.Quaternion()),swing=new T.Quaternion().setFromAxisAngle(normal,F.close*.1)
  // Folded, the fingers draw together towards the wrist by themselves.
  const ends=skin[f].filter(({w})=>w[2]>.9*sum(w)),set=(j,a)=>{turns[j].setFromAxisAngle(F.ax,a);if(!j)turns[0].premultiply(swing)}
  // How much hand is left behind the end of the finger.
  const behind=()=>{
   let least=1
   for(const {p,w} of ends){
    all.copy(p).multiplyScalar(1-sum(w))
    for(let j=0;j<3;j++)if(w[j]){q.copy(p);for(let i=j;i>=0;i--)q.sub(h[i]).applyQuaternion(turns[i]).add(h[i]);all.addScaledVector(q,w[j])}
    const [u,l,up]=flat(all);least=Math.min(least,up-back(u,l))
   }
   return least
  }
  let t=1;const roll=t=>{set(1,t);set(2,.5*t)}
  set(0,1.36);roll(t)
  while(t<1.7&&(roll(t+.04),behind()>.005*k))t+=.04
  roll(t)
  chains[f].forEach((b,j)=>joints[b]=turns[j])
 }
 return joints
}

// The middle of the palm's skin from the wrist, in the hand's rest frame:
// along the fingers, out of the palm and towards the little finger.
export function palmPad(geometry,names,rest,palm,s){
 const {normal,fdir,pinky,knuckle}=palm,k=palm.size,d=V(),hand=rest[names.indexOf('hand.'+s)];let best=null,up=-1
 for(const p of parts(geometry,names,s).solid){
  d.copy(p).sub(knuckle);const u=d.dot(fdir),l=d.dot(pinky),h=d.dot(normal)
  if(u<-.012*k&&u>-.05*k&&Math.abs(l)<.025*k&&h>up){up=h;best=p}
 }
 d.copy(knuckle).addScaledVector(fdir,-.032*k);if(best)d.addScaledVector(normal,up)
 return d.sub(hand),{along:d.dot(fdir),out:d.dot(normal),side:d.dot(pinky)}
}
