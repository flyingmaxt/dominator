// Ka's tower and the columns of the return hill in three.js, as the laser scan
// of 2018 has them: two columns behind the two tracks and a third one 15 m
// further back, joined at eight levels; from each front corner a brace up to
// the third column at the next level; four pairs of raking legs from the
// fourth level down to two feet; over the last level all three lean together
// under the crown. Beside the third column's line a lattice mast with the
// ladder. The columns under the hill are single ones, every second braced by
// a raking leg, most of them toward the launch track.
//
// Tubes' thicknesses and platforms: off photographs. The drop ride that hung
// on the front of the tower from 2014 on is left out: this is Ka by itself.
import * as T from 'three'
import {cy,bx,prep} from '../../engine/along.js'
import {frame,ground,L,sAt} from './track.js'
import {chord,gauge} from './steel.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
export const levels=[10.9,26.2,41.4,56.6,71.8,87,102.3,117.5]
const at=(ys,vs)=>y=>{let i=0;while(i<ys.length-2&&y>ys[i+1])i++;const k=(y-ys[i])/(ys[i+1]-ys[i]);return vs[i]+(vs[i+1]-vs[i])*k}
const inward=at([87,102.3,117.5],[0,.5,1.5]),back=at([56.6,71.8,87,102.3,117.5],[331.5,331,329.5,328,326])
// The three columns at a height: A by the way up, B by the way down, C behind.
export const corner={A:y=>V(316.6,y,-.25-(y>87?inward(y):0)),B:y=>V(316.6,y,-28+(y>87?inward(y):0)),C:y=>V(y<56.6?331.5:back(y),y,-14.1)}
export const apex=V(316.6,133.4,-14.1),mast={x:318.4,z:-16.7,w:1.1,top:141.6}
// Raking legs: from the fourth level to the ground, [column, foot, knot at 28.3].
const feet={A:V(339.6,-1.7,12),B:V(338.9,-1.7,-37.2)}
// The hill's columns: x, where its raking leg starts and where it stands (z),
// height of the tie between the two.
export const hill=[
 [-28],[-16.5],[-4],[8.5],[21],[33.5],[46.1],[58.7,15.6,-28.2],[72.3,18.5,-29.9],[88.5,30.3,-4.7,15.4],[104.5],[121.8,31,-6,15.4],[138.4],[155.4,30.5,-7,15.4],[171.8],[187.4,20,-13.1],[200.4],[211.5,12.7,-17.5],[224.5],[238],[251.5],[265.5],[280,13,-19.6],[288]
]
// s on the return line by its x.
export const back2=x=>{let a=L-330,b=L-26;for(let k=0;k<44;k++){const m=(a+b)/2;if(frame(m).p[0]>x)a=m;else b=m}return a}
const byHeight=(y,a,b)=>{for(let k=0;k<44;k++){const m=(a+b)/2;if((frame(m).p[1]<y)===(frame(a).p[1]<frame(b).p[1]))a=m;else b=m}return a}

export function tower(world,st,S){
 const {B,beam,batch}=st,{tealM,tealS,navyM,navyS,concrete,zinc,grateM,grey,railing,frameAt,offs}=S,root=new T.Group();world.add(root)
 const up=V(0,1,0)
 // A tube with a flange every dozen meters.
 function tubeTo(a,b,r,mat,{flange=12.2,seg=22,r2=r,from=0}={}){
  const d=b.clone().sub(a),l=d.length(),n=d.clone().divideScalar(l),o=new T.Mesh(cy(r,l,'y',0,0,0,seg,r2),mat);o.quaternion.setFromUnitVectors(up,n);o.position.copy(a).addScaledVector(d,.5);o.castShadow=o.receiveShadow=true;root.add(o)
  if(flange)for(let k=flange-from;k<l-2;k+=flange){const f=new T.Mesh(cy(r*1.2,.13,'y',0,0,0,seg),mat);f.quaternion.copy(o.quaternion);f.position.copy(a).addScaledVector(n,k);root.add(f)}
  return o
 }
 const footing=(x,z,r,y=ground(x,z))=>{const o=new T.Mesh(cy(r*1.9,1,'y',x,y+.02,z,24),concrete);o.receiveShadow=o.castShadow=true;root.add(o);root.add(new T.Mesh(cy(r*1.5,.07,'y',x,y+.55,z,24),tealS));return y+.5}
 // ---- The three columns.
 const radius={A:.46,B:.46,C:.62}
 for(const k of ['A','B','C']){
  const f=corner[k],y0=footing(f(0).x,f(0).z,radius[k]);let a=f(0).setY(y0)
  for(const y of [56.6,71.8,87,102.3,117.5]){tubeTo(a,f(y),radius[k],tealM);a=f(y);root.add(new T.Mesh(new T.SphereGeometry(radius[k]*1.02,20,12).translate(a.x,a.y,a.z),tealM))}
  tubeTo(a,apex,radius[k]*.92,tealM,{flange:9})
 }
 // Under the crown: a cross tube, an arm out to the track's own plane, a
 // saddle up to the lattice.
 {
  const x=frame(byHeight(137,430,452)).p[0]
  tubeTo(apex.clone().add(V(0,0,-2.3)),apex.clone().add(V(0,0,2.3)),.52,tealM,{flange:0});for(const z of [-2.34,2.34]){const o=new T.Mesh(cy(.66,.09,'z',apex.x,apex.y,apex.z+z,26),tealM);root.add(o)}
  tubeTo(apex,V(x,apex.y,apex.z),.52,tealM,{flange:0});const e=new T.Mesh(cy(.64,.09,'x',x-.56,apex.y,apex.z,26),tealM);root.add(e);tubeTo(V(x-.52,apex.y,apex.z),V(x,apex.y,apex.z),.52,tealM,{flange:0})
  tubeTo(V(x,apex.y,apex.z),V(x,136.3,apex.z),.4,tealM,{flange:0});B(root,tealM,x,136.22,apex.z,1.1,.16,2.6)
  // The last level's plates and rails, below the crown.
  const y=126.2;B(root,grateM,317,y,-14.2,7.6,.04,13.6,{shadow:true});for(const z of [-20.9,-14.2,-7.5])B(root,tealS,317,y-.14,z,7.6,.22,.14);for(const q of [313.3,320.7])B(root,tealS,q,y-.14,-14.2,.14,.22,13.6)
  railing(root,[[313.3,y,-20.9],[320.7,y,-20.9],[320.7,y,-7.5],[313.3,y,-7.5],[313.3,y,-20.9]],{mat:tealS,post:2})
 }
 // ---- The levels: beams between the columns, plates with rails on them, and
 // two ways across from the fourth of the front to the sides.
 levels.forEach((y,i)=>{
  const {A,B:Bb,C}=corner,a=A(y),b=Bb(y),c=C(y)
  const way=(p,q,w=.95)=>{
   const d=q.clone().sub(p).normalize(),n=V(d.z,0,-d.x).multiplyScalar(w/2)
   for(const e of [-1,1]){beam(root,tealS,p.clone().addScaledVector(n,e).setY(y-.16),q.clone().addScaledVector(n,e).setY(y-.16),.12,.3)}
   const g=new T.Mesh(new T.BoxGeometry(p.distanceTo(q),.04,w),grateM);g.position.copy(p).add(q).multiplyScalar(.5).setY(y);g.rotation.y=Math.atan2(-d.z,d.x);g.receiveShadow=true;root.add(g)
   for(const e of [-1,1])railing(root,[p.clone().addScaledVector(n,e).setY(y).toArray(),q.clone().addScaledVector(n,e).setY(y).toArray()],{mat:tealS,post:2.4,r:.05,mid:[.12,.56]})
  }
  way(a,b,1.1);way(a,c);way(b,c)
  if(i&&i<7||i===7&&0){const lo=z=>{const e=z>-14?a:b,k=(z-e.z)/(c.z-e.z);return V(e.x+(c.x-e.x)*k,y,z)};for(const z of [-8.4,-19.9])way(V(a.x,y,z),lo(z),.8)}
  // Braces up to the third column.
  const lower=i?levels[i-1]:null
  if(lower!=null)for(const k of ['A','B'])tubeTo(corner[k](lower),corner.C(y),.17,tealM,{flange:0,seg:14})
 })
 for(const k of ['A','B']){const g=corner[k](0);tubeTo(g.clone().setY(ground(g.x,g.z)+.6),corner.C(levels[0]),.17,tealM,{flange:0,seg:14})}
 // ---- Raking legs with their knots and ties.
 for(const [k,f] of Object.entries(feet)){
  const y=footing(f.x,f.z,.7),foot=f.clone().setY(y),from=corner[k](56.6),rear=corner.C(56.6),on=(a,h)=>a.clone().lerp(foot,(a.y-h)/(a.y-foot.y))
  tubeTo(from,foot,.42,tealM);tubeTo(rear,foot,.42,tealM)
  const n1=on(from,28.3),n2=on(rear,28.3)
  tubeTo(corner[k](26.4),n1,.22,tealM,{flange:0});tubeTo(corner.C(26.4),n2,.22,tealM,{flange:0})
  tubeTo(corner[k](3.4),n1,.22,tealM,{flange:0});tubeTo(corner.C(4),n2,.22,tealM,{flange:0});tubeTo(n1,n2,.2,tealM,{flange:0})
 }
 // ---- Ties from the columns out to the two tracks, and the struts under the
 // bends at their feet.
 const tie=(s,c,r=.09)=>{for(const z of [-1,1]){const p=offs(s,chord.y,z*chord.z);tubeTo(p,V(c.x,p.y,c.z),r,tealM,{flange:0,seg:10})}}
 for(const y of [31.8,37.8,44.5,51.3,59.4,68.2,78.5,91.9,98.4,107,117.5])tie(byHeight(y,310,436),corner.A(y))
 for(const y of [31.8,37.8,44,51.4,59.2,68,80.4,91,98.2,107,117.4])tie(byHeight(y,580,472),corner.B(y))
 const strut=(s,p,r=.16)=>{for(const z of [-1,1])tubeTo(offs(s,chord.y,z*chord.z),p.clone().add(V(0,0,z*.1)),r,tealM,{flange:0,seg:12})}
 strut(byHeight(24.4,310,420),corner.A(10.9));strut(byHeight(29,310,420),corner.A(18.4));strut(byHeight(24.4,610,560),corner.B(10.9));strut(byHeight(29,610,560),corner.B(18.4))
 // Two raking legs in front under each bend.
 for(const [s,z] of [[byHeight(30.4,310,420),0],[byHeight(30.4,610,560),frame(byHeight(30.4,610,560)).p[2]]])for(const e of [-1,1]){const g=footing(290.9,z+e*5.2,.4),p=offs(s,chord.y-.1,0);tubeTo(p.add(V(0,0,e*.45)),V(290.9,g,z+e*5.2),.26,tealM,{flange:11})}
 // The way out onto the track high on the way down, where trains that stop
 // short of the top are reached.
 {const y=98.2;B(root,grateM,312.6,y,-30,5.6,.04,2.4,{shadow:true});for(const z of [-31.2,-28.8])B(root,tealS,312.6,y-.14,z,5.6,.22,.12);railing(root,[[309.8,y,-28.8],[309.8,y,-31.2],[315.4,y,-31.2]],{mat:tealS,post:1.6});beam(root,tealS,[315.4,y-.2,-31.2],[316.6,y-5,-28.2],.12,.12);beam(root,tealS,[315.4,y-.2,-28.8],[316.6,y-.2,-28.2],.12,.2)}
 // ---- The ladder mast.
 {
  const {x,z,w,top}=mast,g=ground(x,z);B(root,concrete,x,g,z,2,.9,2)
  for(const a of [-1,1])for(const b of [-1,1])beam(root,grey,[x+a*w/2,g+.4,z+b*w/2],[x+a*w/2,top,z+b*w/2],.085,.085)
  const n=Math.floor((top-g-.4)/1.45)
  for(let i=0;i<=n;i++){const y=g+.45+i*1.45;for(const e of [-1,1]){beam(root,grey,[x-w/2,y,z+e*w/2],[x+w/2,y,z+e*w/2],.05,.05,{shadow:false});beam(root,grey,[x+e*w/2,y,z-w/2],[x+e*w/2,y,z+w/2],.05,.05,{shadow:false});if(i<n){const q=(i+(e>0))%2?1:-1;beam(root,grey,[x-q*w/2,y,z+e*w/2],[x+q*w/2,y+1.45,z+e*w/2],.045,.045,{shadow:false});beam(root,grey,[x+e*w/2,y,z-q*w/2],[x+e*w/2,y+1.45,z+q*w/2],.045,.045,{shadow:false})}}}
  for(const e of [-.2,.2])beam(root,zinc,[x+e,g+.5,z],[x+e,top-.4,z],.045,.045,{shadow:false})
  for(let i=0;i<(top-g)/.6;i++)B(root,zinc,x,g+.8+i*.6,z,.4,.035,.035,{shadow:false})
  for(const y of levels)for(const e of [-1,1])beam(root,tealS,[x+e*w/2,y+.1,z],[x+e*w/2-(e>0?.6:0),y+.1,-15],.07,.07)
  B(root,zinc,x,top+.06,z,1.5,.12,1.5);root.add(new T.Mesh(cy(.05,1.6,'y',x+.5,top+.9,z+.5,10),zinc))
 }
 // ---- The hill's columns.
 for(const [x,y1,z1,yt] of hill){
  const s=back2(x),p=offs(s,chord.y-.1),zt=p.z,h=p.y-ground(x,zt),r=h>24?.46:h>14?.4:h>8?.31:.22,g=ground(x,zt)
  {const o=new T.Mesh(cy(r*1.9,1,'y',x,g+.02,zt,22),concrete);o.receiveShadow=true;root.add(o)}
  const f=frameAt(s),cap=new T.Mesh(new T.BoxGeometry(.7,.16,1.3),navyS);cap.position.copy(p);S.facing(cap,f);cap.castShadow=true;root.add(cap)
  const top=p.y-.05,flange=()=>{for(const y of [12.2,24.1])if(y<top-3){const o=new T.Mesh(cy(r*1.24,.16,'y',x,y,zt,24),navyM);root.add(o)}}
  tubeTo(V(x,g+.45,zt),V(x,top,zt),r,navyM,{flange:0});flange()
  root.add(new T.Mesh(cy(r*1.45,.07,'y',x,g+.52,zt,22),navyS))
  if(y1){const a=V(x,y1,zt),gz=ground(x,z1),b=V(x,gz+.4,z1),d=b.clone().sub(a);tubeTo(a,b,r*.8,navyM,{flange:12});{const o=new T.Mesh(cy(r*1.8,1,'y',x,gz,z1,22),concrete);root.add(o)}
   if(yt){const k=(y1-yt)/(y1-b.y);tubeTo(V(x,yt,zt),a.clone().addScaledVector(d,k),r*.5,navyM,{flange:0,seg:14})}}
 }
 batch(root)
 return {root}
}
