// The chain link round Superman's ride area and the shed's yard, the cage at
// the foot of the stairs to the service brake, every gate with its lock, and
// those stairs, in three.js (engine/gateworks.js). Where they are and how they
// work is fences.js, gates.js and outside.js.
import * as T from 'three'
import {fences,pieces,gates,gateById,cage,heights} from './fences.js'
import {svcStairs} from './outside.js'
import {P,ground} from './track.js'
import {station} from './platform.js'
import {shop} from './shed.js'
import {makeGateworks as build} from '../../engine/gateworks.js'

const pi=Math.PI
const signs=[['mcbr','SERVICE BRAKE'],['field','RIDE AREA'],['back','RIDE AREA'],['lift','LIFT'],['liftX','LIFT'],['rear','TRANSFER · BRAKE'],['rearX','TRANSFER · BRAKE'],['cage','STAIRS TO MCBR'],['crew','CREW ONLY'],['yard','STORAGE SHED'],['road','SERVICE ROAD']]
export function makeGateworks({world,st,S}){
 const {B,beam,canvasTex}=st,{redS,redD,redM,concrete}=S,meshM=S.link('#7d8486','#3a3e40')
 return build({world,st,S:{...S,meshM,steelM:S.grey},fences,pieces,gates,gateById,signs,ground,extra({root,live,panel,coal,black}){
 // ---- The cage: steel frames with mesh, bars over it so that nobody climbs in
 // from outside. The side where the stairs go up is open.
 {
  const {pts,h}=cage,g=gateById.cage,y=svcStairs.low,[a,b]=[g.hinge,g.latch],near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),[u,v]=near(pts[1],a)<near(pts[1],b)?[a,b]:[b,a],post=p=>beam(root,coal,[p[0],y-.05,p[1]],[p[0],y+h,p[1]],.06,.06),bar=(p,q,k,r=.045)=>beam(root,coal,[p[0],y+k,p[1]],[q[0],y+k,q[1]],r,r)
  for(const [p,q] of [[pts[0],pts[1]],[pts[1],u],[v,pts[2]],[pts[2],pts[3]]]){if(near(p,q)<.04)continue;panel(root,[p,q],.06,h,false,[y,y]);for(const k of [.06,h/2,h])bar(p,q,k)}
  for(const p of [...pts,u,v])post(p);bar(u,v,g.h+.03,.05);bar(u,v,h);panel(root,[u,v],g.h+.03,h,false,[y,y])
  for(let k=1;k<7;k++){const t=k/7,p=[pts[1][0]+(pts[0][0]-pts[1][0])*t,pts[1][1]+(pts[0][1]-pts[1][1])*t],q=[pts[2][0]+(pts[3][0]-pts[2][0])*t,pts[2][1]+(pts[3][1]-pts[2][1])*t];bar(p,q,h,.022)}
 }
 // ---- The stairs to the service brake: two flights of grating between red
 // strings, a landing half way on four legs, a head joined to the walkway.
 {
  const {place,head,low,h,m,g,w,top,land,run,d}=svcStairs,mid=low+m*h,at=(u,v,y)=>{const [x,z]=place(u,v);return [x,y,z]},turn=Math.atan2(-d[1],d[0])
  // A plate from u0 to u1, v0 to v1 with its top at y.
  const slab=(u0,u1,v0,v1,y,t=.04,mat=S.grateM)=>{const o=new T.Mesh(new T.BoxGeometry(u1-u0,t,v1-v0),mat),[x,z]=place((u0+u1)/2,(v0+v1)/2);o.position.set(x,y-t/2,z);o.rotation.y=turn;o.castShadow=o.receiveShadow=true;root.add(o);return o}
  const edge=(p,q,k=.18)=>beam(root,redS,p,q,.035,k),rail=pts=>{for(const k of [.4,.74,1.08])for(let i=1;i<pts.length;i++)beam(root,redS,[pts[i-1][0],pts[i-1][1]+k,pts[i-1][2]],[pts[i][0],pts[i][1]+k,pts[i][2]],k>1?.05:.036,k>1?.05:.036,{round:true});for(const p of pts)beam(root,redS,[p[0],p[1]-.1,p[2]],[p[0],p[1]+1.08,p[2]],.046,.046,{round:true})}
  slab(-.02,top,-.04,w,head);slab(top+run,top+run+land,-.02,2*w+.12,mid)
  for(const [u0,u1,v0,v1,y] of [[-.02,top,-.04,w,head],[top+run,top+run+land,-.02,2*w+.12,mid]]){edge(at(u0,v0,y-.09),at(u1,v0,y-.09));edge(at(u0,v1,y-.09),at(u1,v1,y-.09));edge(at(u0,v0,y-.09),at(u0,v1,y-.09));edge(at(u1,v0,y-.09),at(u1,v1,y-.09))}
  // Treads: each reaches a little under the one above.
  for(const [v0,y0,k] of [[0,head,-1],[w+.12,low,1]]){
   for(let i=1;i<=m;i++)slab(top+g*(i-1),top+g*i+(i<m?.02:0),v0+.03,v0+w-.03,y0+k*h*i,.032)
   for(const v of [v0+.012,v0+w-.012])beam(root,redS,at(top-.02,v,y0+k*h*.35-.1),at(top+run+.02,v,y0+k*(run/g)*h-.1+k*h*.35),.03,.24)
   const post=[0,.25,.5,.75,1].map(t=>[top+run*t,y0+k*h*(run/g)*t]);for(const v of k<0?[v0+w+.02]:[v0+w-.02])rail(post.map(([u,y])=>at(u,v,y)))
   if(k<0)rail(post.map(([u,y])=>at(u,v0+.01,y)))
  }
  rail([at(top,w-.02,head),at(-.01,w-.02,head)]);rail([at(top+run+.02,0,mid),at(top+run+land-.02,0,mid),at(top+run+land-.02,2*w+.1,mid),at(top+run+.02,2*w+.1,mid)])
  // Legs under the landing and at the head, on small footings.
  const leg=(u,v,y)=>{const [x,z]=place(u,v),f=ground(x,z);beam(root,redM,[x,f+.1,z],[x,y-.18,z],.12,.12);B(root,concrete,x,f+.03,z,.5,.3,.5);B(root,redS,x,f+.19,z,.26,.02,.26)}
  for(const u of [top+run+.1,top+run+land-.1])for(const v of [.06,2*w+.04])leg(u,v,mid);leg(.1,w-.06,head);leg(top-.06,w-.06,head)
  beam(root,redD,at(top+run+.1,.06,mid-1.6),at(top+run+land-.1,.06,mid-.25),.06,.06);beam(root,redD,at(top+run+.1,2*w+.04,mid-1.6),at(top+run+land-.1,2*w+.04,mid-.25),.06,.06)
  slab(.35,top+.35,w+.02,2*w+.2,low+.012,.3,concrete);
 }
 // The two gates in the picket fences hang on tall posts of their own.
 for(const id of ['mcbr','field']){const g=gateById[id];for(const [x,z] of [g.hinge,g.latch]){const u=x-g.at[0],v=z-g.at[1],l=Math.hypot(u,v),px=x+u/l*.035,pz=z+v/l*.035;beam(root,S.zinc,[px,g.y-.1,pz],[px,g.y+heights.mesh+.08,pz],.076,.076,{round:true})}}
 // Fixed parts beside the gates at the platform's ends: a post either side, a
 // short piece of rail to the edge of the pit.
 for(const id of ['lift','liftX','rear','rearX']){
  const g=gateById[id],x=g.at[0],[a,b]=[g.hinge[1],g.latch[1]].map(z=>z+Math.sign(z-g.at[1])*.03),k=Math.sign(g.at[1]),inner=Math.min(Math.abs(a),Math.abs(b)),e=station.edge+.05
  for(const z of [a,b]){beam(root,coal,[x,P,z],[x,P+1.12,z],.05,.05);B(root,coal,x,P+.006,z,.13,.012,.13)}
  if(inner-e>.06){for(const y of [1.05,.12])beam(root,coal,[x,P+y,k*inner],[x,P+y,k*e],.034,.034,{round:true});beam(root,coal,[x,P,k*e],[x,P+1.07,k*e],.036,.036,{round:true});for(let z=e+.1;z<inner-.04;z+=.1)beam(root,coal,[x,P+.12,k*z],[x,P+1.05,k*z],.015,.015,{round:true,shadow:false})}
 }
 // The frame of the store's door in the plinth and its sign.
 {
  const {z,w,h}=shop.door,x=gateById.stores.at[0]+.02,y=shop.low;for(const k of [-1,1])B(root,black,x,y+h/2,z+k*(w/2+.03),.24,h+.06,.055);B(root,black,x,y+h+.03,z,.24,.055,w+.115);B(root,S.zinc,x,y+.004,z,.26,.012,w)
  const t=canvasTex(320,200,(g,W,H)=>{g.fillStyle='#f3f1ea';g.fillRect(0,0,W,H);g.fillStyle='#c4161c';g.fillRect(0,0,W,58);g.fillStyle='#fff';g.font='900 40px Arial';g.textAlign='center';g.fillText('AUTHORIZED',W/2,43);g.fillStyle='#1b1b1b';g.font='700 30px Arial';g.fillText('MAINTENANCE',W/2,102);g.fillText('PERSONNEL ONLY',W/2,138);g.font='600 20px Arial';g.fillText('Spare parts · tools',W/2,176)})
  const q=live.find(q=>q.g.id==='stores'),o=new T.Mesh(new T.PlaneGeometry(.4,.25),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(w/2,1.5,q.face*.026);o.rotation.y=q.face>0?0:pi;q.leaves[0].add(o)
 }
 }})
}
