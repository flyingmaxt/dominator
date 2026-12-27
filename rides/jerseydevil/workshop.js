// What maintenance sees on Jersey Devil Coaster in three.js: the storage
// building's walkways, stairs, door and spare-part racks, the air units, what
// hangs on the lift's drive. The flashlight, the ring and the damage are
// engine/marks.js; what there is to find and how it is mended is defects.js and
// upkeep.js. The building's inside is drawn, not measured (REALISM.md).
import * as T from 'three'
import {airUnits,gauge,shop,parts,partIds,binOf,placeOf,pointById} from './defects.js'
import {room as plant} from './power.js'
import {bay,table} from './track.js'
import {bx,cy} from '../../engine/along.js'
import {makeMarks} from '../../engine/marks.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
const steelPlain=new T.MeshStandardMaterial({color:0xaeb3b5,roughness:.35,metalness:.75})
export function makeWorkshop({world,cam,S,trains}){
 const {M,B,beam,canvasTex}=S,root=new T.Group();world.add(root)
 const zinc=M(0x9da3a5,.42,.7,null),yellow=M(0xe2b21a,.5,.2,null),dark=M(0x17191b,.7,.3,null),blue=M(0x2f5788,.55,.25,null),bin=M(0x2d62b0,.55,.05,null),tag=M(0xf0efe9,.7,.02,null)
 // ---- Grating: bars with holes between them.
 const holes=canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#a4aaac';for(let i=0;i<8;i++){g.fillRect(0,i*16,w,4);g.fillStyle='#8b9193'}for(let i=0;i<3;i++)g.fillRect(i*42+4,0,5,h)},true)
 const grate=new T.MeshStandardMaterial({map:holes,alphaTest:.4,side:T.DoubleSide,roughness:.45,metalness:.6})
 const panel=(l,w,x,y,z)=>{const g=new T.PlaneGeometry(l,w).rotateX(-pi/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*l/.32,uv.getY(i)*w/.32);const o=new T.Mesh(g,grate);o.position.set(x,y,z);o.receiveShadow=true;o.castShadow=true;o.userData.keep=true;root.add(o)}
 const {walk,stair,deck,floor}=shop,len=walk.x0-walk.x1,w2=walk.w/2
 for(const z of shop.walks){
  panel(len,walk.w,(walk.x0+walk.x1)/2,deck-.004,z)
  for(const k of [-1,1]){B(root,zinc,(walk.x0+walk.x1)/2,deck-.06,z+k*w2,len,.12,.012);B(root,yellow,(walk.x0+walk.x1)/2,deck+.045,z+k*(w2+.004),len,.09,.008)}
  for(let x=walk.x0-.5;x>walk.x1;x-=2.4){beam(root,zinc,[x,floor,z],[x,deck-.12,z],.09,.09);B(root,zinc,x,deck-.14,z,.08,.06,walk.w);B(root,zinc,x,floor+.01,z,.2,.02,.2)}
  // The stairs: strings, open treads, a rail on either side.
  const rise=deck-floor,run=(stair.x0-stair.x1)/shop.steps
  for(const k of [-1,1]){
   beam(root,zinc,[stair.x0+.1,floor+.04,z+k*w2],[stair.x1,deck-.05,z+k*w2],.012,.2)
   beam(root,yellow,[stair.x0,floor+1,z+k*(w2-.02)],[stair.x1+.3,deck+.86,z+k*(w2-.02)],.036,.036,{round:true})
   for(const u of [.02,.5,.86])beam(root,yellow,[stair.x0+(stair.x1-stair.x0)*u,floor+rise*u,z+k*(w2-.02)],[stair.x0+(stair.x1-stair.x0)*u,floor+rise*u+1,z+k*(w2-.02)],.034,.034,{round:true})
  }
  for(let i=1;i<shop.steps;i++)panel(run+.02,walk.w-.02,stair.x0-run*(i-.5),floor+rise*i/shop.steps,z)
  B(root,yellow,walk.x1-.02,deck+.5,z,.03,1,walk.w)
 }
 // The numbers of the bays, over the doors inside and at the stairs.
 table.lanes.forEach((z,i)=>{const t=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#e2b21a';g.fillRect(0,0,w,h);g.fillStyle='#161616';g.font='900 96px Arial';g.textAlign='center';g.fillText(String(i+1),w/2,98)}),o=new T.Mesh(new T.PlaneGeometry(.3,.3),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(bay.x-.24,1.9,z);o.rotation.y=-pi/2;root.add(o)})
 // ---- Spare parts: blue racks with a labeled bin for each.
 {
  const {x0,x1,z}=shop.rack,w=x0-x1,cols=9,rows=6,h=2.1
  for(const x of [x0,(x0+x1)/2,x1])for(const k of [-.24,.24])B(root,blue,x,floor+h/2,z+k,.05,h,.05)
  for(let r=0;r<=rows;r++)B(root,blue,(x0+x1)/2,floor+.1+r*.32,z,w,.03,.56)
  const cw=w/cols
  partIds.forEach((id,i)=>{
   const r=Math.floor(i/9),c=i%9,x=x0-(c+.5)*cw,y=floor+.12+(rows-1-r)*.32
   B(root,bin,x,y+.02,z-.02,cw-.03,.03,.5);B(root,bin,x,y+.09,z-.27,cw-.03,.13,.015);for(const k of [-1,1])B(root,bin,x+k*(cw/2-.02),y+.11,z-.02,.012,.17,.5)
  })
  // One sheet with every label.
  const t=canvasTex(1536,1024,(g,W,H)=>{g.clearRect(0,0,W,H);partIds.forEach((id,i)=>{const r=Math.floor(i/9),c=i%9,x=c*W/9+6,y=r*H/6+8;g.fillStyle='#f6f4ee';g.fillRect(x,y,W/9-12,84);g.fillStyle='#111';g.font='900 38px Arial';g.fillText(binOf(id),x+8,y+36);g.font='600 17px Arial';const q=parts[id].split(/[ ,]+/),l=[''];for(const a of q){if((l.at(-1)+' '+a).length>17)l.push(a);else l[l.length-1]=(l.at(-1)+' '+a).trim()}l.slice(0,2).forEach((a,k)=>g.fillText(a,x+8,y+56+k*18))})})
  const m=new T.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.7})
  for(let r=0;r<rows;r++){const g=new T.PlaneGeometry(w,.14),uv=g.attributes.uv,a=1-(r*1024/6+8+84)/1024,b=1-(r*1024/6+8)/1024;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)>.5?b:a);const o=new T.Mesh(g,m);o.rotation.y=pi;o.position.set((x0+x1)/2,floor+.12+(rows-1-r)*.32+.09,z-.281);o.userData.keep=true;root.add(o)}
  // What is in them.
  const heap=[M(0x8d9193,.4,.7,null),M(0x2a2c2e,.8,.1,null),M(0xb5803a,.4,.6,null),M(0xd6d8d6,.6,.1,null),M(0x9c2f22,.6,.2,null)];partIds.forEach((id,i)=>{const r=Math.floor(i/9),c=i%9,x=x0-(c+.5)*cw,y=floor+.16+(rows-1-r)*.32,wheelish=/heel|Tire|tube/.test(parts[id]);for(let k=0;k<3;k++){const q=heap[(i*3+k)%5],o=wheelish?new T.Mesh(cy(.09,.05,'x',0,0,0,16,.09),q):new T.Mesh(new T.BoxGeometry(.05+.03*(i%3),.05,.12),q);o.position.set(x+(k-1)*.06,y+.03+.02*k,z-.06+.09*(k%2));o.rotation.y=(i*7+k*11)%6*.2;o.castShadow=false;root.add(o)}})
 }
 // ---- What maintenance works on out on the ride and the other parts do not
 // draw: the air units on the handrails, the wind gauge, the details of the
 // lift's drive, the lock pin of the table.
 const cast=M(0xb9bec0,.45,.5,null),motorM=M(0x35557a,.42,.3,null),plastic=M(0x15171a,.6,.1,null),clear=new T.MeshPhysicalMaterial({color:0xdfeaf0,roughness:.08,transparent:true,opacity:.45}),hoseM=M(0x1b4fa0,.45,.05,null),brassM=M(0xb99244,.35,.7,null)
 for(const {bowl,valve,hose} of airUnits){
  const a=Math.atan2(valve.x-bowl.x,valve.z-bowl.z)-pi/2,g=new T.Group();g.position.set(valve.x,valve.y,valve.z);g.rotation.y=a;root.add(g)
  // Its own x runs along the handrail, z out from it.
  const put=(o,x,y,z)=>{o.position.set(x,y,z);o.castShadow=true;g.add(o);return o},box=(m,x,y,z,w,h,d)=>put(new T.Mesh(new T.BoxGeometry(w,h,d),m),x,y,z),rod=(m,ax,r,l,x,y,z,n=14)=>put(new T.Mesh(cy(r,l,ax,0,0,0,n),m),x,y,z)
  box(zinc,-.05,.02,.03,1.3,.3,.008);for(const x of [-.55,.45])box(zinc,x,.12,0,.05,.12,.07)
  box(cast,0,-.05,.0,.34,.06,.06);for(let i=0;i<6;i++){box(tag,-.125+i*.05,.03,-.005,.042,.12,.06);box(plastic,-.125+i*.05,.105,-.005,.036,.04,.05);box(yellow,-.125+i*.05,.05,-.037,.012,.016,.004)}
  const w=new T.Vector3(bowl.x-valve.x,bowl.y-valve.y,bowl.z-valve.z).applyAxisAngle(new T.Vector3(0,1,0),-a);box(cast,w.x,w.y+.07,0,.09,.05,.08);rod(clear,'y',.03,.1,w.x,w.y,0,20);rod(brassM,'y',.008,.02,w.x,w.y-.06,0);rod(plastic,'y',.026,.05,w.x,w.y+.12,0,18);rod(brassM,'x',.012,Math.abs(w.x)-.2,w.x/2,w.y+.07,0)
  for(let i=0;i<6;i++){const x=-.125+i*.05,c=new T.CatmullRomCurve3([V(x,-.08,-.01),V(x+.03,-.2,-.03),V(x*.6+.45,-.3-.012*i,-.02),V(x*.4+.62,-.62,.02),V(x*.3+.66,-.96,.05)]);put(new T.Mesh(new T.TubeGeometry(c,18,.0075,6),i%2?plastic:hoseM),0,0,0)}
 }
 const cups=new T.Group()
 {
  const {foot,top}=gauge;beam(root,zinc,[foot.x,foot.y-.5,foot.z],[top.x,top.y-.12,top.z],.034,.034,{round:true});B(root,cast,top.x,top.y-.1,top.z,.07,.09,.07)
  cups.position.set(top.x,top.y,top.z);cups.userData.keep=true;world.add(cups);cups.add(new T.Mesh(cy(.016,.1,'y',0,-.02,0,14),plastic));for(let i=0;i<3;i++){const a=i*2*pi/3,g=new T.Group();g.rotation.y=a;g.add(new T.Mesh(cy(.004,.12,'x',.07,.01,0,8),steelPlain));const c=new T.Mesh(new T.SphereGeometry(.028,16,8,0,2*pi,0,pi/2),new T.MeshStandardMaterial({color:0x1a1c1e,roughness:.5,side:T.DoubleSide}));c.rotation.x=pi/2;c.position.set(.135,.01,0);g.add(c);cups.add(g)}
 }
 {
  // The motor's cowl with its grille, its fins, the brake's ring, nameplate; the
  // gearbox's sight glass, plugs and bolts; coupling guard; the take-up.
  const y=.9,z=-.78,add=(g,m)=>{const o=new T.Mesh(g,m);o.castShadow=true;root.add(o);return o}
  for(let i=0;i<30;i++){const a=i/30*2*pi;if(Math.sin(a)<-.86)continue;add(new T.BoxGeometry(.66,.03,.006).translate(0,.272,0).rotateX(a).translate(23.2,y,z),motorM)}
  add(cy(.288,.1,'x',22.98,y,z,30),plastic);for(let i=0;i<8;i++)add(cy(.01,.115,'x',22.98,y+Math.cos(i*pi/4)*.262,z+Math.sin(i*pi/4)*.262,8),cast)
  for(let i=0;i<9;i++)add(new T.BoxGeometry(.008,.05,.005).translate(0,.278,0).rotateX(-pi/2-.7+i*.17).translate(22.7,y,z),plastic)
  for(let r=.05;r<.27;r+=.042)add(new T.TorusGeometry(r,.004,5,30).rotateY(pi/2).translate(22.552,y,z),plastic)
  B(root,tag,23.3,y-.02,z-.293,.14,.09,.004);B(root,cast,23.2,1.22,z-.105,.2,.14,.012);for(const k of [-1,1])for(const j of [-1,1])add(cy(.007,.02,'z',23.2+k*.085,1.22+j*.055,z-.112,8),steelPlain)
  add(cy(.034,.02,'z',24.5,.74,-1.035,24),brassM);add(cy(.026,.022,'z',24.5,.74,-1.036,24),clear);add(cy(.018,.03,'z',24.5,.6,-1.035,6),brassM);for(const [a,b] of [[24.13,.53],[24.67,.53],[24.13,1.15],[24.67,1.15]])add(cy(.014,.024,'z',a,b,-1.036,6),steelPlain)
  for(let i=0;i<7;i++)add(new T.TorusGeometry(.206,.006,6,28).rotateY(pi/2).translate(23.68+i*.055,y,z),yellow)
  // Take-up: a threaded rod between two brackets, a scale beside it.
  for(const x of [24.76,25.14])B(root,blue,x,.8,-.42,.03,.2,.14);add(cy(.014,.46,'x',24.97,.86,-.42,12),steelPlain);for(const x of [24.86,25.0])add(cy(.026,.03,'x',x,.86,-.42,6),brassM);B(root,tag,24.95,.79,-.495,.3,.03,.004);for(let i=0;i<13;i++)B(root,plastic,24.82+i*.0217,.795,-.4985,.002,i%3?.012:.022,.002)
  B(root,blue,24.95,.6,-.42,.42,.24,.1);B(root,plastic,25.14,.74,-.5,.05,.08,.035);add(cy(.006,.06,'y',25.14,.8,-.5,8),steelPlain)
  // The bearing of the sprocket at the top of the lift.
  const q=placeOf({table:{z:0}},pointById.top,pointById.top.items.find(i=>i.id==='tbear'));add(cy(.09,.1,'z',q.x,q.y,q.z-.06,22),blue);add(cy(.03,.13,'z',q.x,q.y,q.z-.05,16),steelPlain);add(cy(.008,.03,'z',q.x+.06,q.y+.05,q.z,8),brassM)
  // The lock pin of the table: a cylinder on the table's beam, its pin in the
  // socket of the frame, the switch beside it.
  const lock=placeOf({table:{z:0}},pointById.table,pointById.table.items[0]),sw=placeOf({table:{z:0}},pointById.table,pointById.table.items[1]);B(root,blue,lock.x,lock.y-.07,lock.z,.34,.05,.16);add(cy(.045,.2,'x',lock.x-.04,lock.y,lock.z,20),cast);add(cy(.022,.2,'x',lock.x+.14,lock.y,lock.z,16),steelPlain);B(root,yellow,lock.x+.24,lock.y,lock.z,.05,.14,.14);add(cy(.015,.09,'z',sw.x,sw.y,sw.z+.02,14),brassM);B(root,plastic,sw.x,sw.y-.05,sw.z,.05,.05,.1)
 }
 S.batch(root)

 const inRoom=p=>p.y<2.7&&p.x>plant.x0-.1&&p.x<plant.x1+.1&&p.z>plant.z0-.1&&p.z<plant.z1+.1
 const marks=makeMarks({world,cam,S,placeOf,pointById,inRoom,shown:(s,n)=>s.trains[n].stored,trains:4,wheels:12})
 return {
  update(s,o){cups.rotation.y+=Math.min(.3,o.ms/1000*(.6+.45*(s.sharedWind??0)));marks.update(s,o)},
  spin:marks.spin,damage:marks.damage,looks:marks.looks,
  inside:p=>p.x<bay.x&&p.x>bay.x1&&p.z>bay.z0&&p.z<bay.z1&&p.y<bay.ridge
 }
}
