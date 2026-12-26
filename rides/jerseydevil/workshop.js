// What maintenance sees on Jersey Devil Coaster in three.js: the storage
// building's walkways, stairs, door and spare-part racks; a flashlight; the
// ring on what the hands are at; the damage itself, drawn on the part that has
// it; and the tool in a gloved hand with its reading. What there is to find
// and how it is mended is defects.js and upkeep.js. The building's inside, the
// tools and how damage looks are drawn, not measured (REALISM.md).
import * as T from 'three'
import {airUnits,gauge,shop,parts,partIds,binOf,placeOf,pointById} from './defects.js'
import {room as plant} from './power.js'
import {bay,table} from './track.js'
import {bx,cy} from '../../engine/along.js'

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
 // ---- The door for people, under the roll-up doors, and what hangs by it.
 {
  const {z,w,h}=shop.door,x=bay.x+.035
  B(root,M(0x5f7886,.6,.15,null),x,h/2,z,.05,h,w);for(const k of [-1,1])B(root,tag,x,h/2,z+k*(w/2+.03),.07,h+.06,.06);B(root,tag,x,h+.03,z,.07,.06,w+.12);B(root,zinc,x+.05,1.02,z+w/2-.09,.05,.04,.14)
  const t=canvasTex(320,200,(g,W,H)=>{g.fillStyle='#f3f1ea';g.fillRect(0,0,W,H);g.fillStyle='#c4161c';g.fillRect(0,0,W,58);g.fillStyle='#fff';g.font='900 40px Arial';g.textAlign='center';g.fillText('AUTHORIZED',W/2,43);g.fillStyle='#1b1b1b';g.font='700 30px Arial';g.fillText('MAINTENANCE',W/2,102);g.fillText('PERSONNEL ONLY',W/2,138);g.font='600 20px Arial';g.fillText('Train storage 1 – 4',W/2,176)})
  const o=new T.Mesh(new T.PlaneGeometry(.4,.25),new T.MeshStandardMaterial({map:t,roughness:.6}));o.position.set(x+.03,1.5,z);o.rotation.y=pi/2;root.add(o)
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
 // ---- Light: the flashlight in the hand, from where the eyes are.
 const lamp=new T.SpotLight(0xffeed2,0,18,.4,.6,1.1);lamp.castShadow=false;lamp.visible=false;const aim=new T.Object3D();world.add(lamp,aim);lamp.target=aim

 // ---- The ring on what the hands are at.
 const ringM=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85,depthTest:false,fog:false}),ring=new T.Mesh(new T.RingGeometry(.86,1,40),ringM),arcM=new T.MeshBasicMaterial({color:0x59d07a,transparent:true,depthTest:false,fog:false})
 ring.renderOrder=20;ring.visible=false;ring.userData.keep=true;world.add(ring);const arcs=Array.from({length:21},(_,i)=>new T.RingGeometry(1.06,1.3,40,1,pi/2-2*pi*i/20,Math.max(.001,2*pi*i/20))),arc=new T.Mesh(arcs[0],arcM);arc.renderOrder=20;arc.visible=false;arc.userData.keep=true;world.add(arc)

 // ---- Damage. Each kind of look once, copied where it is needed: x to the
 // side, y up, z toward whoever looks.
 const rust=M(0x552810,.95,.05,null),soot=M(0x0b0a09,.95,.02,null),copper=M(0xc4743a,.35,.8,null),steel=M(0xa9adae,.35,.75,null),oil=new T.MeshStandardMaterial({color:0x1a1208,roughness:.08,metalness:.2}),water=new T.MeshPhysicalMaterial({color:0xcfe3ee,roughness:.04,transmission:0,transparent:true,opacity:.55}),straw=M(0x9b7b45,.95,.02,null),leaf=M(0x6b5a23,.9,.02,null),red=new T.MeshStandardMaterial({color:0x551010,emissive:0xff2015,emissiveIntensity:2.2,roughness:.4}),deadLamp=M(0x33302c,.6,.05,null),rubber=M(0x121314,.9,.02,null),paintM=M(0xf0c21a,.6,.05,null),glow=new T.MeshStandardMaterial({color:0x4a1206,emissive:0xff4a10,emissiveIntensity:.7,roughness:.6})
 const disc=(r,n=14)=>new T.CircleGeometry(r,n),noise=i=>{const x=Math.sin(i*127.1)*43758.5;return x-Math.floor(x)}
 const looks={
  dirt(g){for(let i=0;i<26;i++){const o=new T.Mesh(new T.BoxGeometry(.004+.012*noise(i),.003,.003+.008*noise(i+40)),i%3?steel:soot);o.position.set((noise(i+3)-.5)*.13,(noise(i+9)-.5)*.1,.03+.02*noise(i+5));o.rotation.set(noise(i)*6,noise(i+1)*6,noise(i+2)*6);g.add(o)}},
  crack(g){let x=-.07,y=.05;for(let i=0;i<7;i++){const nx=x+.02,ny=y-.014+(noise(i+4)-.5)*.024;beam(g,soot,[x,y,.034],[nx,ny,.034],.0032,.0032,{shadow:false});if(i%3===1)beam(g,soot,[x,y,.034],[x+.012,y+.022,.034],.002,.002,{shadow:false});x=nx;y=ny}},
  rust(g){for(let i=0;i<5;i++){const o=new T.Mesh(disc(.018+.022*noise(i)),rust);o.position.set((noise(i+2)-.5)*.1,.04-.02*i,.031+.001*i);o.scale.y=1.5+noise(i);g.add(o)}B(g,rust,.01,-.09,.031,.012,.16,.002,{shadow:false})},
  bolt(g){const o=new T.Group();o.position.set(.03,0,.05);o.rotation.set(.35,.3,0);g.add(o);o.add(new T.Mesh(cy(.017,.014,'z',0,0,.02,6,.017),steel),new T.Mesh(cy(.008,.05,'z',0,0,-.01,10,.008),steel));const h=new T.Mesh(disc(.011),soot);h.position.set(-.045,-.02,.034);g.add(h);B(g,paintM,.03,.028,.036,.004,.022,.002,{shadow:false});B(g,paintM,.048,.03,.052,.004,.014,.002,{shadow:false})},
  cable(g){for(const [z,m] of [[0,rubber],[.012,copper],[-.012,copper]])beam(g,m,[-.09,.02,.04+z],[.02,-.01+z,.04+z],.012,.012,{round:true,shadow:false});for(let i=0;i<5;i++)beam(g,copper,[.02,-.01,.04],[.05+.01*noise(i),-.03+.04*noise(i+7),.04+.03*(noise(i+3)-.5)],.0022,.0022,{shadow:false})},
  water(g){for(let i=0;i<7;i++){const o=new T.Mesh(new T.SphereGeometry(.005+.006*noise(i),8,6),water);o.position.set((noise(i+1)-.5)*.09,.03-.09*noise(i+6),.035);o.scale.y=1.6;g.add(o)}},
  oil(g){const o=new T.Mesh(disc(.05,20),oil);o.position.set(0,-.01,.034);o.scale.y=1.5;g.add(o);for(let i=0;i<3;i++){const d=new T.Mesh(new T.SphereGeometry(.008,8,6),oil);d.position.set((i-1)*.03,-.1-.03*noise(i),.034);d.scale.y=2;g.add(d)}},
  spray(g){for(let i=0;i<24;i++){const o=new T.Mesh(new T.SphereGeometry(.004+.007*noise(i),7,5),water);const a=noise(i+2)*6.3,r=.05*noise(i+8);o.position.set(Math.cos(a)*r,Math.sin(a)*r,.035+.012*noise(i));g.add(o)}},
  burn(g){for(let i=0;i<4;i++){const o=new T.Mesh(disc(.03+.025*noise(i),12),soot);o.position.set((noise(i+2)-.5)*.07,(noise(i+5)-.5)*.07,.032+.001*i);g.add(o)}},
  hot(g){for(const [r,m] of [[.045,soot],[.028,glow]]){const o=new T.Mesh(disc(r,18),m);o.position.z=.034-(r>.03?.002:0);g.add(o)}},
  gap(g){beam(g,steel,[-.05,0,.03],[-.05,0,.085],.026,.026,{round:true,shadow:false});B(g,paintM,.0,.0,.04,.004,.05,.004,{shadow:false});B(g,paintM,.03,.0,.04,.004,.05,.004,{shadow:false})},
  worn(g){B(g,steel,0,0,.034,.12,.05,.004,{shadow:false});for(let i=0;i<8;i++)B(g,soot,(noise(i)-.5)*.1,(i-4)*.006,.037,.06+.05*noise(i+2),.0016,.001,{shadow:false})},
  pad(g){B(g,steel,0,-.02,.034,.11,.02,.006,{shadow:false});B(g,soot,0,.0,.034,.11,.005,.006,{shadow:false})},
  flat(g){const o=new T.Mesh(disc(.035,18),rubber);o.position.z=.05;o.scale.x=1.5;g.add(o);for(let i=0;i<9;i++){const c=new T.Mesh(new T.BoxGeometry(.012+.02*noise(i),.004,.012),rubber);c.position.set((noise(i+3)-.5)*.16,-.05-.06*noise(i+1),.05);c.rotation.z=noise(i)*3;g.add(c)}},
  bent(g){const o=B(g,steel,0,0,.045,.12,.007,.05,{shadow:false});o.rotation.z=.28},
  slack(g){for(let i=0;i<7;i++){const x=(i-3)*.028,o=new T.Mesh(cy(.009,.016,'z',x,-.045+.045*((i-3)/3)**2,.04,10,.009),steel);g.add(o)}},
  spring(g){const p=[];for(let i=0;i<40;i++)p.push(V(-.06+.003*i,.018*Math.cos(i),.05+.018*Math.sin(i)));g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p),90,.0028,5),steel))},
  nest(g){for(let i=0;i<60;i++){const a=noise(i)*6.3,r=.05+.05*noise(i+2),y=.05*noise(i+4)-.02,o=B(g,straw,Math.cos(a)*r,y,.05+Math.sin(a)*r,.07+.05*noise(i+6),.004,.004,{shadow:false});o.rotation.set(noise(i+7)-.5,-a+pi/2+noise(i+8)-.5,noise(i+9)-.5)}},
  debris(g){for(let i=0;i<9;i++){const o=B(g,i%2?leaf:straw,(noise(i)-.5)*.3,(noise(i+4)-.5)*.05,.05+.1*noise(i+2),.05+.08*noise(i+5),.01,.03,{shadow:false});o.rotation.y=noise(i+1)*6}},
  leaves(g){for(let i=0;i<22;i++){const o=new T.Mesh(disc(.022,6),leaf);o.position.set((noise(i)-.5)*.2,(noise(i+4)-.5)*.14,.04+.03*noise(i+3));o.rotation.set(noise(i)*2-1,noise(i+2)*2-1,noise(i+1)*6);g.add(o)}},
  branch(g){beam(g,straw,[-.35,.05,.05],[.38,-.04,.12],.03,.03,{round:true});beam(g,straw,[.05,0,.08],[.22,.16,.1],.016,.016,{round:true,shadow:false});looks.leaves(g)},
  red(g){const o=new T.Mesh(cy(.007,.006,'z',0,0,.04,10,.007),red);g.add(o);B(g,deadLamp,0,0,.034,.05,.03,.006,{shadow:false})},
  dark(g){const o=new T.Mesh(cy(.02,.012,'z',0,0,.04,18,.02),deadLamp);g.add(o)},
  trip(g){B(g,rubber,0,0,.04,.045,.08,.03,{shadow:false});const o=B(g,red,0,-.008,.062,.016,.014,.02,{shadow:false});o.rotation.x=.6},
  valve(g){B(g,steel,0,0,.04,.05,.07,.03,{shadow:false});beam(g,copper,[0,.05,.045],[0,.075,.045],.014,.014,{round:true,shadow:false});B(g,red,.014,.02,.057,.008,.008,.004,{shadow:false})},
  chainoff(g){looks.slack(g);g.children.forEach((o,i)=>{o.position.y-=.05*(i%2);o.position.x+=.02})},
  belt(g){beam(g,rubber,[-.09,.04,.04],[.02,.0,.05],.018,.006,{shadow:false});for(let i=0;i<5;i++)beam(g,rubber,[.02,0,.05],[.05+.02*noise(i),.03-.05*noise(i+3),.05],.002,.002,{shadow:false})},
  clip(g){const o=B(g,zinc,.02,0,.05,.05,.006,.03,{shadow:false});o.rotation.z=.5},
  crumbs(g){for(let i=0;i<14;i++)B(g,straw,(noise(i)-.5)*.12,-.02,.03+.08*noise(i+4),.008,.005,.007,{shadow:false})},
  nail(g){beam(g,steel,[-.01,.02,.03],[.012,.01,.075],.006,.006,{round:true,shadow:false});const o=new T.Mesh(disc(.009,10),steel);o.position.set(.013,.01,.077);g.add(o)},
  screw(g){looks.nail(g)},
  net(g){for(let i=0;i<4;i++)beam(g,tag,[-.1,.09-.05*i,.04],[.02+.05*noise(i),.09-.05*i-.04*noise(i+2),.05],.005,.005,{shadow:false});for(let i=0;i<3;i++)beam(g,tag,[-.09+.05*i,.1,.04],[-.08+.05*i,-.09,.045],.005,.005,{shadow:false})},
  tear(g){B(g,straw,0,0,.034,.09,.018,.004,{shadow:false});for(let i=0;i<6;i++)B(g,soot,-.04+.016*i,(noise(i)-.5)*.02,.037,.01,.012+.01*noise(i+3),.002,{shadow:false})}
 }
 const shown=new Map(),eye=V(),at=V()
 // On a wheel: 164 mm across, its middle here.
 const wheelLooks={
  rust(g){const o=new T.Mesh(new T.RingGeometry(.018,.042,22),rust);o.position.z=.008;g.add(o);for(let i=0;i<6;i++){const a=noise(i)*6.3,q=beam(g,rust,[Math.cos(a)*.03,Math.sin(a)*.03,.009],[Math.cos(a)*(.05+.02*noise(i+3)),Math.sin(a)*(.05+.02*noise(i+3)),.009],.008,.001,{shadow:false})}B(g,rust,.004,-.1,.009,.008,.05,.001,{shadow:false})},
  flat(g){B(g,soot,0,.08,-.02,.07,.006,.05,{shadow:false});const o=new T.Mesh(new T.RingGeometry(.062,.081,18,1,pi/2-.55,1.1),soot);o.position.z=.006;g.add(o)},
  worn(g){const p=[];for(let i=0;i<16;i++){const a=-.3+i*.12,r=.084+.0016*i*i*.3;p.push(V(Math.cos(a)*r,Math.sin(a)*r,-.018))}const c=new T.CatmullRomCurve3(p),o=new T.Mesh(new T.TubeGeometry(c,30,.007,6),tag);o.scale.z=1;g.add(o);const q=new T.Mesh(new T.RingGeometry(.064,.083,20,1,-.3,1.8),soot);q.position.z=.006;g.add(q)},
  gap(g){for(const y of [.012,-.012])B(g,paintM,.05,y,.004,.05,.003,.002,{shadow:false});looks.bolt(g)}
 }
 function damage(s,on){
  const live=on?s.defects.filter(d=>!d.done&&d.kind.show&&(d.train==null||s.trains[d.train].stored)):[]
  for(const [d,g] of shown)if(!live.includes(d)){g.removeFromParent();g.traverse(o=>{if(o.isMesh&&!o.geometry.userData.shared)o.geometry.dispose()});shown.delete(d)}
  for(const d of live){
   let g=shown.get(d);const p=pointById[d.p],i=p.items.find(i=>i.id===d.item),q=placeOf(s,p,i,d.kind.id)
   if(!g){g=new T.Group();g.userData.keep=true;((i.type==='wheel'&&wheelLooks[d.kind.show])||looks[d.kind.show]||looks.dirt)(g);world.add(g);shown.set(d,g)
    const c=s.mech;at.set(c.x,q.y,c.z)}
   const near=Math.hypot(cam.position.x-q.x,cam.position.z-q.z)<9;g.visible=near;if(!near)continue
   const a=Math.atan2(cam.position.x-q.x,cam.position.z-q.z);if(g.userData.a==null||Math.hypot(s.mech.x-q.x,s.mech.z-q.z)>2.6)g.userData.a=a
   const off=p.train!=null?0:p.zone==='room'?0:.1;g.position.set(q.x+Math.sin(g.userData.a)*off,q.y,q.z+Math.cos(g.userData.a)*off);g.rotation.y=g.userData.a;g.scale.setScalar(p.zone==='room'?.7:p.train!=null?i.type==='wheel'?1:.55:1.15)
  }
 }

 // ---- The tool in the hand, in front of the eyes: x right, y up, z away
 // from the player toward the work.
 const hand=new T.Group();hand.userData.keep=true;hand.visible=false;world.add(hand)
 const glove=M(0x2b2e31,.85,.05,null),cuff=M(0xc96a1a,.7,.05,null),chrome=M(0xc6cacc,.25,.85,null),grip=M(0xb4231d,.55,.05,null),black=M(0x1a1c1e,.65,.1,null),wood=M(0xb98a52,.75,.02,null),brass=M(0xb99244,.35,.75,null),tools={}
 // A closed glove round a handle along z.
 const fist=(()=>{const g=new T.Group(),palm=new T.Mesh(new T.SphereGeometry(.046,16,12),glove);palm.scale.set(.82,.95,1.05);palm.position.set(.024,-.012,-.03);g.add(palm);for(let i=0;i<4;i++){const f=new T.Mesh(new T.TorusGeometry(.027,.0115,8,14,pi*1.35),glove);f.position.set(0,0,-.066+.023*i);f.rotation.z=-.5;g.add(f)}const t=new T.Mesh(new T.CapsuleGeometry(.0125,.045,4,10),glove);t.position.set(.004,.034,-.036);t.rotation.set(pi/2,0,.25);g.add(t);const arm=new T.Group();arm.position.set(.024,-.014,-.07);arm.rotation.set(-.3,-.3,0);arm.add(new T.Mesh(cy(.036,.07,'z',0,0,-.02,20,.034),glove),new T.Mesh(cy(.042,.5,'z',0,0,-.3,22,.062),cuff));for(let i=0;i<4;i++)arm.add(new T.Mesh(new T.TorusGeometry(.0425+.0012*i,.0035,6,22).translate(0,0,-.06-.055*i),cuff));g.add(arm);return g})()
 hand.add(fist)
 const tube=(r,l,z,m=chrome,x=0,y=0,r2=r)=>new T.Mesh(cy(r,l,'z',x,y,z,16,r2),m),block=(w,h,d,x,y,z,m)=>new T.Mesh(bx(w,h,d,x,y,z),m)
 const make={
  wrench:g=>g.add(block(.02,.008,.24,0,0,.06,chrome),new T.Mesh(cy(.022,.012,'y',0,0,.19,6),chrome),new T.Mesh(cy(.014,.014,'y',0,0,.195,6),black)),
  torque:g=>g.add(tube(.013,.2,-.0,black),tube(.009,.26,.2),new T.Mesh(cy(.024,.03,'y',0,0,.34,18),chrome),new T.Mesh(cy(.016,.05,'y',0,-.03,.34,6),chrome)),
  impact:g=>g.add(block(.05,.1,.05,0,0,-.01,black),block(.055,.06,.17,0,.07,.06,grip),tube(.024,.05,.17,chrome,0,.07),tube(.016,.05,.21,black,0,.07),block(.06,.05,.08,0,-.07,-.01,black)),
  hammer:g=>{g.add(tube(.013,.28,.08,wood));g.add(new T.Mesh(cy(.02,.1,'y',0,0,.23,14),chrome))},
  brush:g=>{g.add(block(.024,.014,.2,0,0,.05,wood));for(let i=0;i<14;i++)g.add(block(.0022,.03,.0022,(i%2-.5)*.012,-.02,.07+.006*i,brass))},
  spray:g=>g.add(new T.Mesh(cy(.032,.17,'y',0,-.01,.0,20),M(0x1f5fae,.35,.3,null)),new T.Mesh(cy(.02,.02,'y',0,.09,0,14),tag),block(.012,.012,.02,0,.105,.012,grip),tube(.0016,.09,.06,grip,0,.105)),
  grease:g=>g.add(tube(.024,.26,.02,grip),tube(.006,.13,.2),block(.01,.012,.16,0,-.035,.03,chrome),tube(.009,.02,.27,brass)),
  air:g=>g.add(block(.03,.1,.03,0,0,0,black),block(.034,.03,.08,0,.055,.02,chrome),tube(.0045,.12,.11,brass,0,.055),new T.Mesh(cy(.009,.2,'y',0,-.14,0,10),grip)),
  hands:()=>{},bar:()=>{},spin:()=>{},
  light:g=>{g.add(tube(.014,.14,.0,black),tube(.022,.035,.085,black,0,0,.018));const l=tube(.019,.003,.104,new T.MeshBasicMaterial({color:0xfff6df}));g.add(l)},
  paint:g=>g.add(tube(.011,.12,.02,tag),tube(.008,.03,.095,paintM)),
  pump:g=>g.add(tube(.02,.3,.0,black),tube(.006,.14,.2),block(.12,.014,.014,0,0,-.17,black)),
  dry:g=>g.add(block(.11,.012,.13,0,-.01,.07,tag)),
  ruler:g=>{const t=canvasTex(512,64,(c,w,h)=>{c.fillStyle='#e9d36a';c.fillRect(0,0,w,h);c.fillStyle='#111';for(let i=0;i<60;i++)c.fillRect(i*8.5,0,1.6,i%10?i%5?14:22:32);c.font='700 20px Arial';for(let i=0;i<6;i++)c.fillText(String(i*10),i*85+4,54)}),o=block(.022,.0015,.26,0,0,.1,new T.MeshStandardMaterial({map:t,roughness:.4}));g.add(o)},
  feeler:g=>{for(let i=0;i<5;i++){const o=block(.012,.0012,.1,0,0,.05,chrome);o.rotation.y=(i-2)*.22;o.position.set(0,.002*i,.05);g.add(o)}g.add(block(.02,.014,.1,0,0,0,chrome))},
  caliper:g=>{g.add(block(.016,.004,.24,0,0,.06,chrome),block(.05,.005,.012,.016,0,.17,chrome),block(.05,.005,.012,.016,0,.12,chrome),block(.05,.014,.05,-.004,.006,.08,black));return screen(g,.04,.02,-.004,.0135,.08)},
  meter:g=>{g.add(block(.075,.03,.14,0,.02,.06,M(0xe0a413,.6,.05,null)),new T.Mesh(cy(.018,.008,'y',0,.039,.04,18),black),tube(.004,.12,.2,grip,.03,0),tube(.004,.12,.2,black,-.03,0));return screen(g,.058,.034,0,.0362,.095)},
  thermo:g=>{g.add(block(.03,.1,.035,0,-.01,0,black),block(.045,.05,.13,0,.06,.04,M(0xe0a413,.6,.05,null)),tube(.012,.01,.11,black,0,.06));return screen(g,.034,.03,0,.0862,.02)},
  pressure:g=>{g.add(tube(.008,.12,.12,brass),new T.Mesh(cy(.045,.022,'y',0,.02,.04,26),chrome));return screen(g,.07,.07,0,.0315,.04,true)}
 }
 make.grind=make.impact
 // A reading on the tool's own face.
 function screen(g,w,h,x,y,z,round=false){
  const c=document.createElement('canvas');c.width=256;c.height=round?256:Math.round(256*h/w);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
  const o=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-pi/2),new T.MeshStandardMaterial({map:t,roughness:.3,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.35,transparent:round}));o.position.set(x,y,z);g.add(o);let was=null
  return (text,share)=>{
   const k=text+Math.round(share*60);if(k===was)return;was=k;const q=c.getContext('2d'),W=c.width,H=c.height;q.clearRect(0,0,W,H)
   if(round){q.fillStyle='#f3f1e9';q.beginPath();q.arc(W/2,H/2,W/2-2,0,7);q.fill();q.strokeStyle='#222';q.lineWidth=4;for(let i=0;i<=10;i++){const a=.75*pi+i*.15*pi;q.beginPath();q.moveTo(W/2+Math.cos(a)*92,H/2+Math.sin(a)*92);q.lineTo(W/2+Math.cos(a)*112,H/2+Math.sin(a)*112);q.stroke()}const a=.75*pi+Math.max(0,Math.min(1,share))*1.5*pi;q.strokeStyle='#c4161c';q.lineWidth=7;q.beginPath();q.moveTo(W/2,H/2);q.lineTo(W/2+Math.cos(a)*96,H/2+Math.sin(a)*96);q.stroke();q.fillStyle='#111';q.font='700 30px Arial';q.textAlign='center';q.fillText(text,W/2,H*.8)}
   else{q.fillStyle='#b9c4a6';q.fillRect(0,0,W,H);q.fillStyle='#16190f';q.font='700 '+Math.round(H*.62)+'px Menlo,Consolas,monospace';q.textAlign='right';q.fillText(text,W-12,H*.74,W-20)}
   t.needsUpdate=true
  }
 }
 const faces={}
 function toolOf(id){
  if(!(id in make))id='hands'
  if(!tools[id]){const g=new T.Group();const f=make[id](g);faces[id]=typeof f==='function'?f:null;hand.add(g);tools[id]=g}
  return id
 }
 let holding=null,swing=0,rest=0
 const q1=new T.Quaternion(),home=V(),goal=V(),fwd=V(),side=V(),high=V()
 function tool(s,on,ms){
  const g=s.gauge,d=g?.d,q=g?.q,item=g?.kind==='check'?g.item??null:d?pointById[d.p].items.find(i=>i.id===d.item):null
  let id=null;if(g?.kind==='check')id=(g.item??s.nextItem(g.p))?.tool??null;else if(q)id=q.k==='part'||q.k==='cab'?null:q.tool??'hands'
  hand.visible=!!(on&&id);if(!hand.visible){rest=0;return}
  id=toolOf(id);if(id!==holding){holding=id;for(const [k,t] of Object.entries(tools))t.visible=k===id}
  const busy=s.gripping||!!s.turning||d?.st.at!=null;rest+=((busy?1:0)-rest)*(1-Math.exp(-ms/110));swing+=busy?ms/1000:0
  // From beside the eyes toward the work, half an arm's length away.
  fwd.set(0,0,-1).applyQuaternion(cam.quaternion);side.set(1,0,0).applyQuaternion(cam.quaternion);high.set(0,1,0).applyQuaternion(cam.quaternion)
  home.copy(cam.position).addScaledVector(fwd,.44).addScaledVector(side,.17).addScaledVector(high,-.17)
  const p=g.kind==='check'?g.p:pointById[d.p],w=item??g.item;if(w){const a=placeOf(s,p,w);goal.set(a.x,a.y,a.z).sub(cam.position);const l=goal.length();goal.normalize().multiplyScalar(Math.min(l-.12,.72)).add(cam.position).addScaledVector(side,.05).addScaledVector(high,-.05)}else goal.copy(home)
  hand.position.copy(home).lerp(goal,rest*.85)
  const turn={wrench:[0,0,Math.sin(swing*5)*.55],torque:[0,Math.sin(swing*3)*.35,0],impact:[0,0,Math.sin(swing*60)*.01],hammer:[-Math.abs(Math.sin(swing*7))*.8+.25,0,0],brush:[0,Math.sin(swing*13)*.3,0],pump:[0,0,0],hands:[Math.sin(swing*4)*.12,Math.sin(swing*3.1)*.2,Math.sin(swing*5)*.3],spin:[0,Math.sin(swing*2)*.2,.3],bar:[Math.sin(swing*4)*.25,0,0]}[id]??[0,0,0]
  if(id==='pump'||id==='bar')hand.position.addScaledVector(high,.035*Math.sin(swing*6)*rest);if(id==='brush')hand.position.addScaledVector(side,.025*Math.sin(swing*13)*rest)
  if(id==='feeler'||id==='caliper'||id==='meter')hand.position.addScaledVector(fwd,.01*Math.sin(swing*2.2))
  const dir=goal.clone().sub(home);if(dir.lengthSq()<1e-4)dir.copy(fwd);dir.lerp(fwd,1-rest*.6).normalize()
  hand.quaternion.setFromRotationMatrix(new T.Matrix4().lookAt(dir,V(),high)).multiply(q1.setFromEuler(new T.Euler(turn[0]*rest+(faces[id]?.55*(1-rest*.3):0)*-1,turn[1]*rest,turn[2]*rest)))
  const show=faces[id];if(show){
   let text='—',share=0
   if(g.kind==='check'){const r=s.sheet[g.p.id],l=r.last&&r.reads[r.last];if(busy){text=(mixed(s.time)).toFixed(1);share=.3+.5*g.share}else if(l){text=(l.text.match(/-?\d+(\.\d+)?/)||[''])[0]||'OK';share=.6}}
   else if(q.k==='tune'){text=d.st.v?.toFixed(q.goal[1]-q.goal[0]<1?2:1)??'—';share=((d.st.v??0)-q.range[0])/(q.range[1]-q.range[0])}
   else if(q.k==='pick'){const last=d.st.reads?.findLast(r=>r!=null);text=d.st.at!=null?mixed(s.time).toFixed(1):last?(last.match(/-?\d+(\.\d+)?/)||['OL'])[0]:'—'}
   else{text=busy?mixed(s.time).toFixed(1):'—';share=g.share}
   show(text,share)
  }
 }
 const mixed=t=>8+4*Math.sin(t*9)+2*Math.sin(t*23)

 // ---- Wheels spun by hand: how far each has turned on its own, by train.
 const spun=[0,1,2,3].map(()=>new Float32Array(12));let live=null
 function spin(s,dt){
  const q=s.spun;if(!q||s.time-q.at>9)return live=null
  const t=s.time-q.at,v=q.bad?Math.max(0,9*(1-t/2.2)):9*Math.max(0,1-t/8.5);spun[q.train][q.car]+=v*dt;live=q;return q.train
 }
 let was=0,on=false
 return {
  // Whether the wrench role is on: the light is part of the scene only then.
  update(s,{ms,mode,torch}){
   cups.rotation.y+=Math.min(.3,ms/1000*(.6+.45*(s.sharedWind??0)))
   const mine=s.wrench&&(mode==='mech'||mode==='booth'&&s.role==='operator');lamp.visible=!!s.wrench
   if(!s.wrench&&!on){return}on=s.wrench
   const dt=Math.min(.1,Math.max(0,s.time-was));was=s.time
   damage(s,s.wrench)
   lamp.intensity=mine&&torch?inRoom(cam.position)?8:15:0;if(torch){
    // Held beside the head, a little behind the eyes, so that what is close
    // does not wash out.
    fwd.set(0,0,-1).applyQuaternion(cam.quaternion);side.set(1,0,0).applyQuaternion(cam.quaternion);lamp.position.copy(cam.position).addScaledVector(side,-.24).addScaledVector(fwd,-.55);lamp.position.y+=.1;aim.position.copy(cam.position).addScaledVector(fwd,6);aim.updateMatrixWorld()}
   // The ring: the next thing to look at, or what is being mended.
   const g=mine?s.gauge:null;let p=null,i=null,share=0
   if(g?.kind==='check'){p=g.p;i=g.item??s.nextItem(p);share=g.share}else if(g?.kind==='fix'&&!['part','cab'].includes(g.q.k)){p=pointById[g.d.p];i=p.items.find(i=>i.id===g.d.item);share=g.q.k==='hold'||g.q.k==='test'?g.share:0}
   ring.visible=!!i;arc.visible=!!i&&share>.02
   if(i){const q=placeOf(s,p,i),far=eye.set(q.x,q.y,q.z).distanceTo(cam.position),r=.085*Math.max(.7,Math.min(1.6,far/1.6));for(const o of [ring,arc]){o.position.copy(eye);o.quaternion.copy(cam.quaternion);o.scale.setScalar(r)}ringM.color.setHex(g.kind==='fix'?0xffa53c:0xffffff);ringM.opacity=.55+.25*Math.sin(s.time*4);if(arc.visible)arc.geometry=arcs[Math.min(20,Math.round(share*20))]}
   tool(s,mine,ms)
   spin(s,dt)
  },
  // Turned by hand on top of what the train's way has turned them.
  spin(train){return live?.train===train?spun[train]:null},
  inside:p=>p.x<bay.x&&p.x>bay.x1&&p.z>bay.z0&&p.z<bay.z1&&p.y<bay.ridge,
  damage:shown,looks:Object.keys(looks),hand
 }
}
