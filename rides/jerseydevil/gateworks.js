// The chain link round Jersey Devil Coaster's ride area, the cage at the block
// brake's stairs and every gate with its lock, in three.js. Where they are and
// how they work is fences.js and gates.js; the looks of the locks are estimates
// after common ones: a trapped-key bolt, a guard switch with a key, brass
// padlocks on a chain.
import * as T from 'three'
import {fences,heights,pieces,gates,gateById,cage} from './fences.js'
import {lockWork,opensAt} from './gates.js'
import {bay,P} from './track.js'
import {shop} from './defects.js'
import {bx,cy,prep,extrude} from '../../engine/along.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI,{sin,cos,hypot,max,min,round}=Math,smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
// How far the opening of a gate has come, 0 locked to 1 open, by its share of
// the work; shutting runs the same way back.
export const progress=(s,g)=>{const w=s.unlocking;return w?.id===g.id?w.open?w.share:1-w.share:s.gates[g.id].open?1:0}
const mark=(g,name)=>lockWork[g.lock].marks.find(m=>m[1]===name)?.[0]??2
// Brass padlock, 40 mm, its shackle up; the origin where the shackle hangs.
export function padlockParts(){
 const r=.004,w=.0125,top=-.011,s=new T.Shape(),a=.02,h=.034,c=.005;s.moveTo(-a+c,-h);s.lineTo(a-c,-h);s.quadraticCurveTo(a,-h,a,-h+c);s.lineTo(a,-c);s.quadraticCurveTo(a,0,a-c,0);s.lineTo(-a+c,0);s.quadraticCurveTo(-a,0,-a,-c);s.lineTo(-a,-h+c);s.quadraticCurveTo(-a,-h,-a+c,-h)
 const body=new T.ExtrudeGeometry(s,{depth:.0155,bevelEnabled:true,bevelSize:.0012,bevelThickness:.0012,bevelSegments:2}).translate(0,-.034,-.00775)
 const p=[];p.push(V(-w,-.04,0),V(-w,top,0));for(let i=1;i<9;i++){const q=pi-i/9*pi;p.push(V(cos(q)*w,top+sin(q)*w,0))}p.push(V(w,top,0),V(w,-.04,0))
 const shackle=new T.TubeGeometry(new T.CatmullRomCurve3(p,false,'centripetal'),40,r,10)
 return {body,shackle,plug:cy(.0065,.003,'y',0,-.0694,0,18)}
}
// A key: its bow and blade, the tip at the origin, the blade along -z... into
// the lock along +z; flat in the x-z plane until it turns.
export function keyParts(red=false){
 const bow=extrude([[-.011,-.004],[-.012,-.018],[-.007,-.026],[.007,-.026],[.012,-.018],[.011,-.004]],.0022).translate(0,0,-.0011),blade=extrude([[-.0042,-.004],[-.0042,.024],[-.001,.028],[.0042,.024],[.0034,.02],[.0042,.017],[.003,.014],[.0042,.011],[.0032,.007],[.0042,.004],[.0042,-.004]],.0019).translate(0,0,-.00095)
 const lay=g=>g.rotateX(pi/2).translate(0,0,-.028)
 if(!red)return {bow:lay(bow),blade:lay(blade)}
 // The trapped key: a thick round steel key with a red tag body.
 return {bow:prep([bx(.03,.012,.03,0,0,-.049),cy(.011,.014,'z',0,0,-.03,18)]),blade:prep([cy(.006,.03,'z',0,0,-.012,16),bx(.012,.004,.012,0,0,-.006)])}
}
export function makeGateworks({world,st,S,plant}){
 const {M,B,beam,canvasTex,batch}=st,{zinc,meshM,steelM,yellow}=S,wire=meshM
 const root=new T.Group();world.add(root)
 const steel=M(0xb7bcbe,.32,.75,null),brass=M(0xb08d3c,.32,.75,null),black=M(0x17191b,.55,.2,null),redM=M(0xb3161b,.45,.08,null),blue=M(0x2a5ea8,.5,.1,null),stain=M(0xa9aeb0,.35,.6,null),coal=M(0x2a2d30,.5,.35,null)
 // ---- Chain link between posts, x along, as one sheet.
 const panel=(parent,pts,y0,y1,keep=false)=>{
  const pos=[],uv=[],idx=[];let run=0;pts.forEach(([x,z],i)=>{if(i)run+=hypot(x-pts[i-1][0],z-pts[i-1][1]);pos.push(x,y0,z,x,y1,z);uv.push(run/.42,0,run/.42,(y1-y0)/.42);if(i){const o=2*i-2;idx.push(o,o+1,o+2,o+1,o+3,o+2)}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,wire);o.userData.keep=keep;parent.add(o);return o
 }
 const fine=(pts,step=3)=>pts.flatMap((p,i)=>{if(!i)return [p];const a=pts[i-1],l=hypot(p[0]-a[0],p[1]-a[1]),n=max(1,Math.ceil(l/step-.2));return Array.from({length:n},(_,k)=>[a[0]+(p[0]-a[0])*(k+1)/n,a[1]+(p[1]-a[1])*(k+1)/n])})
 const h=heights.mesh
 for(const [id,f] of Object.entries(fences))if(f.kind==='mesh')for(const l of pieces(id)){
  const p=fine(l,id==='ring'?4.2:2.8);panel(world,p,.05,h);p.forEach(([x,z],i)=>{const end=!i||i===p.length-1;beam(root,zinc,[x,-.1,z],[x,h+(end?.1:.06),z],end?.076:.06,end?.076:.06,{round:true});if(i){beam(root,zinc,[p[i-1][0],h+.02,p[i-1][1]],[x,h+.02,z],.042,.042,{round:true});beam(root,zinc,[p[i-1][0],.06,p[i-1][1]],[x,.06,z],.008,.008,{round:true,shadow:false})}})
 }
 // ---- The cage round the foot of the spiral stairs: steel frames, mesh, a
 // roof of bars over the first turn so that nobody climbs in from outside.
 {
  const {x0,x1,z0,z1,h}=cage,g=gateById.cage,a=g.hinge[0],b=g.latch[0]
  for(const l of [[[a,z1],[x0,z1],[x0,z0],[x1,z0],[x1,z1],[b,z1]]]){panel(world,l,.06,h);for(let i=1;i<l.length;i++){for(const y of [.06,h/2,h])beam(root,coal,[l[i-1][0],y,l[i-1][1]],[l[i][0],y,l[i][1]],.045,.045)}}
  for(const [x,z] of [[x0,z0],[x0,z1],[x1,z0],[x1,z1],[a,z1],[b,z1]])beam(root,coal,[x,0,z],[x,h,z],.06,.06);beam(root,coal,[a,g.h+.03,z1],[b,g.h+.03,z1],.05,.05);beam(root,coal,[a,h,z1],[b,h,z1],.045,.045);panel(world,[[a,z1],[b,z1]],g.h+.03,h)
 }
 // Fixed posts of the gates between the platform's bollards and their rails.
 for(const id of ['lift','rear']){const g=gateById[id],x=g.at[0],z1=id==='lift'?1.72:2;for(const z of [g.hinge[1]+.03,g.latch[1]-.03])beam(root,coal,[x,P,z],[x,P+1.12,z],.05,.05);for(const y of [1.05,.9,.12])beam(root,coal,[x,P+y,g.hinge[1]+.03],[x,P+y,z1],.034,.034,{round:true});for(let z=g.hinge[1]+.13;z<z1-.04;z+=.11)beam(root,coal,[x,P+.12,z],[x,P+.9,z],.015,.015,{round:true,shadow:false})}
 // ---- Signs: what the gate is, and what to do before it opens.
 const signs=[['mcbr','BLOCK BRAKE'],['drive','LIFT DRIVE'],['back','RIDE AREA'],['lift','LIFT WALKWAY'],['rear','TRANSFER · BRAKES'],['cage','STAIRS TO MCBR'],['road','SERVICE ROAD'],['truck','TRUCK GATE']],sw=512,sh=360
 const sheet=canvasTex(sw*4,sh*2,g=>signs.forEach(([id,name],i)=>{
  const q=gateById[id],key=q.lock==='prosafe',x=i%4*sw,y=(i>>2)*sh;g.save();g.translate(x,y);g.fillStyle='#f3f2ec';g.fillRect(0,0,sw,sh);g.fillStyle=key||q.lock==='guard'?'#c4161c':'#e8b11a';g.fillRect(0,0,sw,92);g.textAlign='center';g.fillStyle=key||q.lock==='guard'?'#fff':'#141414';g.font='900 66px Arial';g.fillText(key||q.lock==='guard'?'DANGER':'CAUTION',sw/2,70)
  g.fillStyle='#161616';g.font='900 '+(name.length>14?44:52)+'px Arial';g.fillText(name,sw/2,152);g.font='700 30px Arial';const l=key?['TRAINS MOVE WITHOUT WARNING','TURN PROSAFE KEY OFF AND','TAKE IT WITH YOU TO OPEN']:q.lock==='guard'?['TRAINS MOVE WITHOUT WARNING','OPENS ONLY WITH THE','RIDE LOCKED OUT']:['AUTHORIZED PERSONNEL ONLY','LOCK GATE BEHIND YOU'];l.forEach((t,k)=>g.fillText(t,sw/2,206+k*44));g.strokeStyle='#161616';g.lineWidth=5;g.strokeRect(5,5,sw-10,sh-10);g.restore()
 })),signM=new T.MeshStandardMaterial({map:sheet,roughness:.5,side:T.DoubleSide})
 const sign=(parent,id,w,x,y,z,ry=0)=>{const i=signs.findIndex(q=>q[0]===id);if(i<0)return;const g=new T.PlaneGeometry(w,w*sh/sw),uv=g.attributes.uv;for(let k=0;k<4;k++)uv.setXY(k,(i%4+uv.getX(k))/4,1-((i>>2)+1-uv.getY(k))/2);const o=new T.Mesh(g,signM);o.position.set(x,y,z);o.rotation.y=ry;parent.add(o);return o}
 // ---- The leaves. x from the hinge to the latch, y up, z toward whoever
 // stands at the lock.
 const pad=padlockParts(),plain=keyParts(),trapped=keyParts(true),live=[]
 const board=(w,h,d,p)=>extrude([[-w/2,0],[w/2,0],[w/2,h-p],[w/2-p*.45,h-p*.3],[0,h],[-w/2+p*.45,h-p*.3],[-w/2,h-p]],d).translate(0,0,-d/2)
 const wood=M(0x5f6468,.9,.02),woodD=M(0x4d5155,.9,.02)
 const link=new T.TorusGeometry(.0105,.0028,6,12).scale(1,1.45,1)
 const chainOf=points=>{const c=new T.CatmullRomCurve3(points.map(p=>V(...p))),n=round(c.getLength()/.0225),l=[],m=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion();for(let i=0;i<=n;i++){const t=c.getTangentAt(i/n),p=c.getPointAt(i/n);q.setFromUnitVectors(V(0,1,0),t);q2.setFromAxisAngle(V(0,1,0),i%2*pi/2);l.push(link.clone().applyMatrix4(m.compose(p,q.multiply(q2),V(1,1,1))))}return prep(l)}
 for(const g of gates){
  if(g.kind==='own'){live.push({g});continue}
  const zi=g.in[0]*sin(g.turn)+g.in[1]*cos(g.turn),face=(g.from==='inside'?zi:-zi)>0?1:-1
  const hub=new T.Group();hub.position.set(g.hinge[0],g.y,g.hinge[1]);hub.rotation.y=g.turn;hub.userData.keep=true;world.add(hub)
  const parts=new T.Group(),two=g.leaves>1,leaf=(w,o={})=>{
   const q=new T.Group();q.userData.keep=true;const f=new T.Group();q.add(f)
   if(g.kind==='mesh'){const H=h-.08,a=.05,b=w-.04;for(const [p,r] of [[[a,.1,0],[b,.1,0]],[[a,H,0],[b,H,0]],[[a,.1,0],[a,H,0]],[[b,.1,0],[b,H,0]],[[a,1.0,0],[b,1.0,0]]])beam(f,zinc,p,r,.042,.042,{round:true});beam(f,zinc,[a,.12,0],[b,.98,0],.026,.026,{round:true});panel(q,[[a,0],[b,0]],.1,H,true);for(const y of [.32,H-.22]){f.add(new T.Mesh(cy(.032,.07,'y',.02,y,0,14),steel));B(f,steel,.045,y,0,.05,.05,.012)}}
   if(g.kind==='stockade'){const H=heights.stockade,n=round((w-.02)/.147);for(let i=0;i<n;i++){const o=new T.Mesh(board(w/n-.006,H-.03,.022,.09),wood);o.position.set((i+.5)*w/n,.03,0);o.castShadow=true;f.add(o)}for(const y of [.3,H-.38])beam(f,woodD,[.02,y,-face*.035],[w-.02,y,-face*.035],.09,.04);beam(f,woodD,[.06,.34,-face*.035],[w-.08,H-.42,-face*.035],.09,.04);for(const y of [.3,H-.38]){B(f,black,.22,y,face*.014,.42,.045,.006);f.add(new T.Mesh(cy(.016,.08,'y',-.005,y,face*.012,12),black));for(const x of [.1,.22,.36])f.add(new T.Mesh(cy(.007,.008,'z',x,y,face*.019,8),steel))}}
   if(g.kind==='rail'){const H=1.05;for(const [y,r] of [[H,.04],[H-.15,.032],[.12,.032]])beam(f,coal,[.05,y,0],[w-.05,y,0],r,r,{round:true});for(const k of [.05,w-.05])beam(f,coal,[k,.12,0],[k,H,0],.04,.04,{round:true});const m=round((w-.1)/.11);for(let i=1;i<m;i++)beam(f,coal,[.05+(w-.1)*i/m,.12,0],[.05+(w-.1)*i/m,H-.15,0],.015,.015,{round:true,shadow:false});for(const y of [.3,.8])B(f,black,.02,y,0,.07,.05,.05)}
   if(g.kind==='cage'){const H=g.h-.03;for(const [p,r] of [[[.04,.08,0],[w-.04,.08,0]],[[.04,H,0],[w-.04,H,0]],[[.04,.08,0],[.04,H,0]],[[w-.04,.08,0],[w-.04,H,0]],[[.04,1.0,0],[w-.04,1.0,0]]])beam(f,coal,p,r,.04,.04);panel(q,[[.04,0],[w-.04,0]],.08,H,true);for(const y of [.3,1,H-.25])f.add(new T.Mesh(cy(.018,.09,'y',.005,y,face*.02,12),steel));B(f,steel,w-.1,1.04,face*.026,.16,.045,.006)}
   if(g.kind==='door'){const p=M(0x5f7886,.6,.15,null);B(f,p,w/2,g.h/2,0,w-.012,g.h-.012,.045);for(const k of [-1,1]){B(f,steel,w/2,.16,k*.024,w-.08,.24,.003);f.add(new T.Mesh(cy(.027,.012,'z',w-.085,1.02,k*.028,22),steel),new T.Mesh(cy(.009,.04,'z',w-.085,1.02,k*.045,12),steel));B(f,steel,w-.135,1.02,k*.062,.12,.02,.014)}f.add(new T.Mesh(cy(.014,.01,'z',w-.085,1.1,face*.027,18),brass));B(f,black,w/2,g.h-.09,-face*.045,.26,.055,.05);for(const y of [.25,g.h/2,g.h-.25])f.add(new T.Mesh(cy(.01,.1,'y',.002,y,face*.02,10),steel))}
   batch(f,{keep:true});return q
  }
  void parts
  const q={g,hub,face,leaves:[]}
  if(two){const a=leaf(g.w/2),b=leaf(g.w/2),far=new T.Group();far.position.x=g.w;far.rotation.y=pi;far.add(b);b.scale.z=1;hub.add(a,far);q.leaves.push(a,b);for(const [x,k] of [[0,-1],[g.w,1]])void x,k}
  else{const a=leaf(g.w);hub.add(a);q.leaves.push(a)}
  if(g.id!=='stores')sign(two?q.leaves[0]:q.leaves[0],g.id,g.kind==='rail'?.34:.42,g.kind==='rail'?g.w/2:(two?g.w/4:g.w/2),g.kind==='rail'?.62:1.38,face*(g.kind==='stockade'?.016:.03),face>0?0:pi)
  const mesh=(p,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;p.add(o);return o}
  // ---- What locks it. A group with z out of the lock's face.
  const lock=new T.Group();lock.userData.keep=true;const w=two?g.w/2:g.w,y=1.04
  if(g.lock==='prosafe'){
   // The bolt's housing on the leaf, its keep on the post; the key goes in from
   // the front, below the label.
   const z=face*(g.kind==='stockade'?.045:.052);lock.position.set(w-.11,y,z);lock.rotation.y=face>0?0:pi;q.leaves[0].add(lock);const m=lock.rotation.y?-1:1
   mesh(lock,bx(.1,.17,.056),stain);mesh(lock,bx(.108,.006,.062,0,.088),steel);mesh(lock,bx(.108,.006,.062,0,-.088),steel);mesh(lock,bx(.13,.2,.006,0,0,-.03),steel);mesh(lock,bx(.084,.03,.002,0,.056,.029),redM);mesh(lock,cy(.021,.008,'z',0,-.012,.031,28),steel);mesh(lock,cy(.0075,.002,'z',0,-.012,.0355,16),black)
   const t=canvasTex(256,96,(c,W,H)=>{c.fillStyle='#b3161b';c.fillRect(0,0,W,H);c.fillStyle='#fff';c.font='900 52px Arial';c.textAlign='center';c.fillText('PROSAFE',W/2,66)}),o=mesh(lock,new T.PlaneGeometry(.082,.028),new T.MeshStandardMaterial({map:t,roughness:.5}),0,.056,.0304);o.castShadow=false
   const bolt=mesh(lock,prep([bx(.1,.026,.018)]),steel,m*.045,-.05,-.012);q.bolt=bolt;q.boltX=m*.045;q.dir=m
   const keep=new T.Group();keep.userData.keep=true;hub.add(keep);mesh(keep,bx(.07,.07,.05,w+.035,y-.05,face*.034),steel);mesh(keep,bx(.012,.05,.03,w+.005,y-.05,face*.045),black)
   const k=new T.Group();mesh(k,trapped.bow,redM);mesh(k,trapped.blade,steel);k.position.set(0,-.012,.036);lock.add(k);q.key=k;q.keyIn=.026
  }else if(g.lock==='guard'){
   // The guard switch: yellow head on the post, its tongue on the leaf, the key
   // switch under it.
   const post=new T.Group();post.userData.keep=true;hub.add(post);const z=face*.045
   lock.position.set(w+.02,y-.14,z);lock.rotation.y=face>0?0:pi;hub.add(lock);mesh(lock,bx(.05,.19,.045),yellow);mesh(lock,bx(.052,.05,.047,0,.055),black);mesh(lock,cy(.014,.008,'z',0,-.02,.026,24),steel);mesh(lock,bx(.0025,.012,.001,0,-.02,.0305),black);mesh(lock,cy(.004,.002,'z',0,.03,.0236,10),new T.MeshStandardMaterial({color:0x1b2a1e,emissive:0x32e06a,emissiveIntensity:.0,roughness:.4}));q.led=lock.children.at(-1).material
   const c=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0,-.095,0),V(0,-.2,0),V(0,-.5,-.02),V(0,-.88,-.03)]),16,.005,6),black);lock.add(c)
   const tongue=new T.Group();q.leaves[0].add(tongue);mesh(tongue,bx(.07,.03,.004,w-.04,y-.085,face*.045),steel);mesh(tongue,bx(.05,.05,.012,w-.085,y-.085,face*.034),steel)
   const k=new T.Group();mesh(k,plain.bow,brass);mesh(k,plain.blade,brass);k.position.set(0,-.02,.03);lock.add(k);q.key=k;q.keyIn=.024
  }else if(g.lock==='padlock'){
   // Shut, a chain runs round both posts (at the cage the lock itself goes
   // through hasp and staple); open, lock and chain hang on the fixed side.
   const zf=face*.05,shut=new T.Group(),open=new T.Group();for(const o of [shut,open]){o.userData.keep=true;hub.add(o)}
   if(g.kind==='cage'){mesh(shut,new T.TorusGeometry(.016,.004,8,18),steel,w-.03,y,face*.034);mesh(open,new T.TorusGeometry(.016,.004,8,18),steel,w+.03,y,face*.034);q.shutAt=[w-.03,y-.002,face*.048];q.openAt=[w+.03,y-.004,face*.048]}
   else{const a=two?w-.045:w-.045,b=two?w+.045:w+.045,e=.036,f=y+.06;shut.add(new T.Mesh(chainOf([[a-e,f,0],[a-e*.6,f-.004,face*e],[(a+b)/2,f-.03,face*.055],[b+e*.6,f-.004,face*e],[b+e,f,0],[b+e*.6,f+.004,-face*e],[(a+b)/2,f+.006,-face*.045],[a-e*.6,f+.004,-face*e],[a-e*.98,f+.002,-face*.004]]),steel))
    q.shutAt=[(a+b)/2,f-.036,face*.057];const px=two?0:w+.045,up=f-.02;if(two){q.leaves[0].add(open)}const X=two?w-.045:px;open.add(new T.Mesh(chainOf([[X,up+.02,face*.03],[X+.004,up-.1,face*.04],[X,up-.26,face*.042]]),steel));open.add(new T.Mesh(chainOf([[X+.012,up+.02,face*.03],[X+.02,up-.08,face*.038],[X+.016,up-.17,face*.04]]),steel));q.openAt=[X,up-.03,face*.05];q.openOn=two?q.leaves[0]:hub}
   lock.rotation.y=face>0?0:pi;hub.add(lock);const body=new T.Group();lock.add(body);mesh(body,pad.body,brass);mesh(body,pad.plug,steel);mesh(lock,pad.shackle,steel);q.body=body;q.shut=shut;q.open=open;q.zf=zf
   const k=new T.Group();mesh(k,plain.bow,brass);mesh(k,plain.blade,brass);k.rotation.x=-pi/2;k.position.set(0,-.0705,0);body.add(k);q.key=k;q.keyIn=.022
  }else{
   const k=new T.Group();mesh(k,plain.bow,brass);mesh(k,plain.blade,brass);lock.position.set(w-.085,1.1,face*.032);lock.rotation.y=face>0?0:pi;q.leaves[0].add(lock);lock.add(k);q.key=k;q.keyIn=.024
  }
  q.lock=lock;q.keyAt=q.key.position.clone();live.push(q)
 }
 // The frame of the storage building's door and its sign.
 {
  const {z,w,h}=shop.door,x=bay.x+.02;for(const k of [-1,1])B(root,black,x,h/2,z+k*(w/2+.03),.1,h+.06,.055);B(root,black,x,h+.03,z,.1,.055,w+.115)
  const t=canvasTex(320,200,(g,W,H)=>{g.fillStyle='#f3f1ea';g.fillRect(0,0,W,H);g.fillStyle='#c4161c';g.fillRect(0,0,W,58);g.fillStyle='#fff';g.font='900 40px Arial';g.textAlign='center';g.fillText('AUTHORIZED',W/2,43);g.fillStyle='#1b1b1b';g.font='700 30px Arial';g.fillText('MAINTENANCE',W/2,102);g.fillText('PERSONNEL ONLY',W/2,138);g.font='600 20px Arial';g.fillText('Train storage 1 – 4',W/2,176)})
  const q=live.find(q=>q.g.id==='stores'),o=new T.Mesh(new T.PlaneGeometry(.4,.25),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(w/2,1.5,q.face*.026);o.rotation.y=q.face>0?0:pi;q.leaves[0].add(o)
 }
 batch(root)
 void blue;void steelM;void plant
 const tmp=V()
 return {
  root,live,
  update(s,cam){
   for(const q of live){
    const g=q.g,u=s.gates[g.id].u;if(!q.hub)continue
    q.leaves[0].rotation.y=g.swing*u;if(q.leaves[1])q.leaves[1].rotation.y=-g.swing*u
    // Locks are small: only somebody near sees what they do.
    const near=hypot(cam.position.x-g.at[0],cam.position.z-g.at[1])<22;q.lock.visible=near||g.lock!=='door';if(!near)continue
    const e=progress(s,g),w=s.unlocking?.id===g.id,kIn=mark(g,'key'),kTurn=mark(g,'turn'),off=mark(g,'chain')
    // The key: in the hand until it is at the lock, then in and round.
    const inn=smooth((e-kIn+.07)/.09),turned=smooth((e-kTurn+.02)/.1)
    q.key.visible=g.lock==='prosafe'?e>kIn-.07:w&&e>kIn-.07&&(g.lock!=='padlock'||e<off+.02)
    const back=(1-inn)*q.keyIn;if(g.lock==='padlock')q.key.position.set(0,q.keyAt.y-back,0);else q.key.position.set(q.keyAt.x,q.keyAt.y,q.keyAt.z+back)
    // Its blade runs into the lock: away from whoever holds it.
    q.key.rotation.z=(g.lock==='padlock'?1:-1)*turned*pi/2*(g.lock==='prosafe'?1:.95);if(g.lock!=='padlock'){q.key.rotation.y=pi}
    if(q.bolt)q.bolt.position.x=q.boltX-q.dir*.05*smooth((e-mark(g,'bolt')+.05)/.08)
    if(q.led)q.led.emissiveIntensity=s.mayEnter()?1.6:0
    if(q.body){
     const lift=smooth((e-mark(g,'shackle')+.02)/.05),moved=smooth((e-off+.05)/.1),a=q.shutAt,b=q.openAt
     q.body.position.y=-.011*lift;q.body.rotation.y=-.9*lift*(1-moved*.3);q.shut.visible=moved<.5;q.open.visible=moved>=.5
     tmp.set(...b);if(q.openOn&&q.openOn!==q.hub){q.openOn.updateMatrix();tmp.applyMatrix4(q.openOn.matrix)}
     q.lock.position.set(a[0]+(tmp.x-a[0])*moved,a[1]+(tmp.y-a[1])*moved,a[2]+(tmp.z-a[2])*moved+q.face*.1*sin(moved*pi))
    }
   }
  },
  // Where the key goes in, in the world, and which way it looks out of the lock.
  lockAt(id,p=V(),out=V()){const q=live.find(q=>q.g.id===id);if(!q?.key){const g=gateById[id];p.set(g.lockAt.x,1.0,g.lockAt.z);out.set(-g.in[0],0,-g.in[1]);return {p,out}}q.key.updateWorldMatrix(true,false);q.key.getWorldPosition(p);const l=q.lock;l.updateWorldMatrix(true,false);if(q.body)out.set(0,-1,0).transformDirection(q.body.matrixWorld);else out.set(0,0,1).transformDirection(l.matrixWorld);return {p,out}}
 }
}
void opensAt
