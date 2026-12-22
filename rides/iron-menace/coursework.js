// The course past the drop as the riders see it: box-spine track that follows
// the banking, its columns and footings (supports.js), the row of steel ribs
// on the first climb, the lava pit under it, fences and the Iron Menace sign.
// Everything here was placed from the player's front-row video, 42 to 70 s,
// and the map; colors are sampled from the same frames.
import * as T from 'three'
import {courseS,L,course,startX,mapX} from './track.js'
import {supports} from './supports.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
// The pit: a paved disc of cracked lava under the bottom of the drop.
export const pit={x:98+mapX,z:.9,r:5}
// True where a tree of that width would stand in the course's way.
export function onCourse(x,z,r=4){
 for(let d=0;d<course.length;d+=2){const {p}=course.frame(d);if(Math.hypot(p[0]-x,p[2]-z)<r+3)return true}
 return supports.some(q=>q.legs.some(l=>Math.hypot(l[3]-x,l[4]-z)<r))
}
export function coursework({world,M,B,beam,batch,canvasTex,tw}){
 const {sweep,ring,frameAt,facing,offs,tie,spineShape,gauge,railR,railM,spineM,cable,merged,bx,cy}=tw
 // ---- Track in pieces, so that only what is in view is drawn.
 const pieces=12,every=(L-courseS)/pieces,groups=[]
 for(let i=0;i<pieces;i++){
  const g=new T.Group(),a=courseS+i*every,b=a+every;groups.push(g);world.add(g)
  for(const side of [-1,1])g.add(sweep(a,b,ring(railR,side*gauge,-railR),railM,{step:.42}))
  g.add(sweep(a,b,spineShape,spineM,{step:.42,flat:true}))
  // Plates in step with those before the drop.
  for(let s=.5+Math.ceil((a-.5)/1.25)*1.25;s<b;s+=1.25)tie(s,g)
  // Where two lengths of track are bolted together: a flange round the spine
  // and a pair of plates face to face.
  for(let s=courseS+6+Math.ceil((a-courseS-6)/12.5)*12.5;s<b;s+=12.5){
   const f=frameAt(s),j=new T.Group();j.position.copy(f.p);facing(j,f);g.add(j)
   for(const k of [-.022,.022]){B(j,spineM,k,-.69,0,.03,.84,.94);tie(s+k*1.4,g)}
   for(const side of [-1,1])for(const n of [-.42,-.62,-.82,-.98])B(j,railM,0,n,side*.415,.12,.045,.045)
  }
 }
 // ---- Columns: charcoal, in flanged lengths, on pale round footings.
 const steel=M(0x34373a,.5,.45),flange=M(0x2a2d30,.5,.5,null),concrete=M(0xcbc8c0,.88,0,null)
 const round=new T.CylinderGeometry(.5,.5,1,24)
 const disc=(g,m,p,q,d,l)=>{const o=new T.Mesh(round,m);o.scale.set(d,l,d);o.position.copy(p);o.quaternion.copy(q);o.castShadow=o.receiveShadow=true;g.add(o);return o}
 const columns=new T.Group(),upright=new T.Quaternion();world.add(columns)
 for(const q of supports){
  const f=frameAt(q.s)
  // A saddle bolted under the spine.
  {const j=new T.Group();j.position.copy(f.p);facing(j,f);columns.add(j);B(j,spineM,0,-1.05,0,.62,.06,.78);B(j,steel,0,-1.1,0,.56,.05,.72);for(const x of [-.24,.24])for(const z of [-.3,.3])B(j,flange,x,-1.13,z,.05,.05,.05)}
  for(const l of q.legs){
   const a=V(l[0],l[1],l[2]),b=V(l[3],.5,l[4]),dir=a.clone().sub(b),len=dir.length();dir.normalize()
   const turn=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir)
   beam(columns,steel,b.toArray(),a.toArray(),q.d,q.d,{round:true})
   // Flanges where the lengths meet, none within reach of the ends.
   for(let h=9;h<len-3;h+=11)for(const k of [-.035,.035])disc(columns,flange,b.clone().addScaledVector(dir,h+k),turn,q.d*1.24,.05)
   disc(columns,flange,b.clone().add(V(0,.03,0)),upright,q.d*1.75,.05)
   disc(columns,concrete,V(l[3],.24,l[4]),upright,q.d*2.5,.5)
   for(let k=0;k<8;k++){const w=k*pi/4;B(columns,flange,l[3]+Math.cos(w)*q.d*.74,.58,l[4]+Math.sin(w)*q.d*.74,.05,.1,.05)}
  }
  for(const r of q.arms||[]){beam(columns,steel,r.slice(0,3),r.slice(3),q.d*.9,q.d*.9,{round:true});disc(columns,flange,V(...r.slice(3)),upright,q.d*1.2,q.d*1.05)}
  for(const r of q.ties||[])beam(columns,steel,r.slice(0,3),r.slice(3),q.d*.55,q.d*.55,{round:true})
 }
 // ---- Nine pairs of dark red ribs on the way up from the pit, a cable
 // strung along their tips (46.0 to 46.6 s).
 const ribs=new T.Group();world.add(ribs)
 {
  const red=M(0x5c1a16,.5,.35),tip=[[],[]]
  for(let i=0;i<9;i++){
   const s=228.4+i*1.65,f=frameAt(s)
   for(const [k,side] of [[0,-1],[1,1]]){
    const a=offs(s,-.98,side*.3),b=offs(s,.5,side*4.4),mid=a.clone().add(b).multiplyScalar(.5),g=new T.Group(),x=b.clone().sub(a).normalize(),y=f.t.clone().cross(x).normalize(),l=a.distanceTo(b)
    g.position.copy(mid);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,f.t));ribs.add(g)
    B(g,red,0,0,0,l,.2,.03);for(const e of [-.1,.1])B(g,red,0,e,0,l,.025,.16)
    tip[k].push(b)
   }
  }
  for(const list of tip)merged([new T.TubeGeometry(new T.CatmullRomCurve3(list),40,.014,5)],cable,ribs)
 }
 // ---- The lava pit: cracked plates, lit from below, inside a bank of red
 // earth and broken stone.
 const lava=(()=>{
  const n=512,cells=[];let q=7;const rnd=()=>(q=(q*16807)%2147483647)/2147483647
  for(let i=0;i<150;i++)cells.push([rnd()*n,rnd()*n,rnd()])
  const draw=glow=>canvasTex(n,n,g=>{
   const im=g.createImageData(n,n),d=im.data
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let a=1e9,b=1e9,c=0;for(const k of cells){const e=(k[0]-x)**2+(k[1]-y)**2;if(e<a){b=a;a=e;c=k[2]}else if(e<b)b=e}
    const w=Math.sqrt(b)-Math.sqrt(a),hot=Math.max(0,1-w/5.5),i=(y*n+x)*4,v=glow?0:.75+c*.5
    d[i]=glow?255*hot:88*v+167*hot;d[i+1]=glow?150*hot*hot:46*v+130*hot;d[i+2]=glow?20*hot*hot:38*v+10*hot;d[i+3]=255
   }
   g.putImageData(im,0,0)
  })
  return new T.MeshStandardMaterial({map:draw(false),emissiveMap:draw(true),emissive:0xffffff,emissiveIntensity:.5,roughness:.8})
 })()
 {
  const g=new T.Group();g.position.set(pit.x,0,pit.z);world.add(g)
  const o=new T.Mesh(new T.CircleGeometry(pit.r,72),lava);o.rotation.x=-pi/2;o.position.y=.05;o.receiveShadow=true;g.add(o)
  const bank=new T.LatheGeometry([[pit.r-.05,.02],[pit.r+.12,.5],[pit.r+.5,.68],[pit.r+1.1,.5],[pit.r+2,.02]].map(p=>new T.Vector2(...p)),64),pos=bank.attributes.position
  // Lower where the train passes out over it, ragged elsewhere.
  for(let i=0;i<pos.count;i++){const a=Math.atan2(pos.getZ(i),pos.getX(i)),k=.55+.3*Math.sin(a*5+1)+.22*Math.sin(a*13);pos.setY(i,pos.getY(i)*Math.max(.35,k))}
  bank.computeVertexNormals()
  const earth=new T.Mesh(bank,M(0x5e3a2a,.95,0));earth.castShadow=earth.receiveShadow=true;g.add(earth)
  const stone=new T.DodecahedronGeometry(1,0),pale=[M(0xa9a59b,.95,0,null),M(0x8b8880,.95,0,null),M(0xbdb8ab,.95,0,null)]
  for(let i=0;i<230;i++){
   const a=i*2.399,r=pit.r+1.15+((i*37)%100)/100*1.7,k=.1+((i*53)%100)/100*.2,m=new T.Mesh(stone,pale[i%3])
   m.scale.set(k*1.4,k*.8,k);m.rotation.set(i,i*2.1,i*.7);m.position.set(Math.cos(a)*r,k*.4+.02,Math.sin(a)*r);m.castShadow=m.receiveShadow=true;g.add(m)
  }
  batch(g)
 }
 // ---- Black wire fences: round the loop, the corkscrew and the last turn,
 // and along both sides of the run-out.
 {
  const g=new T.Group(),black=M(0x17191b,.55,.4,null);world.add(g)
  const run=plan=>{const pts=plan.map(([x,z])=>[x+mapX,z]);for(let i=1;i<pts.length;i++){
   const [a,b]=[pts[i-1],pts[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/2.4)),at=k=>[a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]
   for(let k=0;k<n+(i===pts.length-1?1:0);k++){const [x,z]=at(k);beam(g,black,[x,0,z],[x,1.4,z],.06,.06)}
   for(const y of [.12,.45,.78,1.11,1.36])beam(g,black,[a[0],y,a[1]],[b[0],y,b[1]],.018,.018,{shadow:false})
  }}
  run([[-12,30.5],[-50,30.5],[-66,27],[-79,13],[-92,5.5],[-107,3],[-112,-9],[-108,-24],[-96,-32],[-80,-32.5]])
  run([[62,7.6],[102,7.6],[105,6.4],[126.5,5.4],[126.5,-4.8],[116.8,-9.4],[112,-15.2],[84,-15.2],[62,-9.6]])
  batch(g)
 }
 // ---- The sign on the lawn, facing the park's path.
 {
  const tex=canvasTex(1024,420,(g,w,h)=>{
   g.fillStyle='#141212';g.fillRect(0,0,w,h);g.fillStyle='#e9e4da';g.textAlign='center';g.textBaseline='middle'
   g.font='bold 120px Georgia';g.fillText('IRON',w/2,h*.27,w*.6);g.font='bold 215px Georgia';g.fillText('MENACE',w/2,h*.68,w*.92)
  })
  const g=new T.Group();g.position.set(94+mapX,0,-16.7);world.add(g)
  const face=new T.Mesh(new T.PlaneGeometry(5.6,2.3),new T.MeshStandardMaterial({map:tex,roughness:.6}));face.position.set(0,1.62,-.14);face.rotation.y=pi;g.add(face)
  B(g,M(0x1b1918,.7,.2),0,1.62,0,5.8,2.5,.26);for(const x of [-2.3,2.3])B(g,steel,x,.6,.05,.24,1.2,.24)
 }
 for(const g of [...groups,columns,ribs])batch(g)
 return {groups,lava}
}
