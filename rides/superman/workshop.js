// What maintenance sees on Superman in three.js: the storage shed's inside with
// the stairs up to it, the raised walkway and the spare parts store under its
// floor, and the small hardware out on the ride that the other files do not
// draw. The flashlight, the ring and the damage are engine/marks.js; what there
// is to find and how it is mended is defects.js and upkeep.js. The shed's
// inside is drawn, not measured (REALISM.md).
import * as T from 'three'
import {shop,partIds,parts,binOf,placeOf,pointById,gauge,reader} from './defects.js'
import {room as plant} from './power.js'
import {shed,lanes,xferFrame,chainStart,chainEnd,spineUp,ground,P} from './track.js'
import {station} from './platform.js'
import {bx,cy,extrude,prep,tube} from '../../engine/along.js'
import {indoors} from '../../engine/shade.js'
import {makeMarks} from '../../engine/marks.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
export function makeWorkshop({world,cam,S}){
 const {M,B,beam,canvasTex,batch,seat,redS,redD,blueS,zinc,grey,yellow,concrete,rubber,cable}=S,root=new T.Group(),low=new T.Group();world.add(root,low)
 const rack=M(0x2f5788,.55,.25,null),bin=M(0x2d62b0,.55,.05,null),tag=M(0xf0efe9,.7,.02,null),steel=M(0xaeb3b5,.35,.75,null),brass=M(0xb99244,.35,.7,null),cast=M(0xb9bec0,.45,.5,null),plastic=M(0x15171a,.6,.1,null),clear=new T.MeshPhysicalMaterial({color:0xdfeaf0,roughness:.08,transparent:true,opacity:.45})
 // ---- Grating: bars with holes between them.
 const holes=canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#a4aaac';for(let i=0;i<8;i++){g.fillRect(0,i*16,w,4);g.fillStyle='#8b9193'}for(let i=0;i<3;i++)g.fillRect(i*42+4,0,5,h)},true)
 const grate=new T.MeshStandardMaterial({map:holes,alphaTest:.4,side:T.DoubleSide,roughness:.45,metalness:.6})
 const panel=(l,w,x,y,z)=>{const g=new T.PlaneGeometry(l,w).rotateX(-pi/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*l/.32,uv.getY(i)*w/.32);const o=new T.Mesh(g,grate);o.position.set(x,y,z);o.receiveShadow=o.castShadow=true;o.userData.keep=true;root.add(o)}
 const sign=(w,h,px,draw,p=root)=>{const t=canvasTex(px,Math.round(px*h/w),draw),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.6}));p.add(o);return o}
 // A flight along x from [x0,y0] down at the front to [x1,y1]: strings, open
 // treads, posts and rails on the sides asked for.
 const flight=(x0,x1,y0,y1,n,z,w,{sides=[-1,1],end=0}={})=>{
  const run=(x0-x1)/n,rise=y1-y0,w2=w/2
  for(const k of [-1,1])beam(root,zinc,[x0+.08,y0+.02,z+k*w2],[x1,y1-.08,z+k*w2],.014,.21)
  for(const k of sides){
   const at=u=>[x0+(x1-x0)*u,y0+rise*u,z+k*(w2-.02)];for(const h of [.55,1]){const a=at(0),b=at(1);beam(root,yellow,[a[0],a[1]+h,a[2]],[b[0]-end,b[1]+h,b[2]],h>.9?.038:.03,h>.9?.038:.03,{round:true})}
   const m=Math.max(2,Math.round((x0-x1)/1.15));for(let i=0;i<=m;i++){const p=at(i/m);beam(root,yellow,p,[p[0],p[1]+1,p[2]],.034,.034,{round:true})}
  }
  for(let i=1;i<=n;i++){panel(run+.02,w-.02,x0-run*(i-.5),y0+rise*i/n,z);B(root,yellow,x0-run*(i-1),y0+rise*i/n-.018,z,.012,.036,w-.03,{shadow:false})}
 }

 // ---- The shed's floor, its stairs from the yard, the walkway between trains.
 {
  const {floor,deck,deckZ,deckW,walk,stair,up}=shop,{x0,x1,z0,z1}=shed,len=walk.x0-walk.x1,mx=(walk.x0+walk.x1)/2
  flight(up.x0,up.x1,up.y,floor,up.n,up.z,up.w,{end:.06});B(root,concrete,up.x0+.3,up.y-.1,up.z,1.3,.2,up.w+.5)
  for(const x of [-29.4,-31.2]){const y=up.y+(floor-up.y)*(up.x0-x)/(up.x0-up.x1);for(const k of [-1,1])beam(root,zinc,[x,ground(x,up.z)-.05,up.z+k*(up.w/2)],[x,y-.05,up.z+k*(up.w/2)],.08,.08)}
  flight(stair.x0,stair.x1,floor,deck,shop.steps,deckZ,stair.w)
  panel(len,2*deckW,mx,deck-.004,deckZ)
  for(const k of [-1,1]){B(root,zinc,mx,deck-.07,deckZ+k*deckW,len,.14,.014);B(root,yellow,mx,deck+.045,deckZ+k*(deckW+.006),len,.09,.008)}
  for(let x=walk.x0-.4;x>walk.x1;x-=2.4){beam(root,zinc,[x,floor,deckZ],[x,deck-.14,deckZ],.1,.1);B(root,zinc,x,deck-.17,deckZ,.09,.07,2*deckW);B(root,zinc,x,floor+.008,deckZ,.22,.016,.22);for(const k of [-1,1])beam(root,zinc,[x,deck-.55,deckZ],[x,deck-.18,deckZ+k*deckW*.8],.045,.045)}
  for(const h of [.55,1.08])beam(root,yellow,[walk.x1,deck+h,deckZ-deckW],[walk.x1,deck+h,deckZ+deckW],.038,.038,{round:true});for(const k of [-1,1])beam(root,yellow,[walk.x1,deck,deckZ+k*deckW],[walk.x1,deck+1.08,deckZ+k*deckW],.038,.038,{round:true})
  for(const k of [-1,1]){for(const h of [.55,1.08])beam(root,yellow,[walk.x0,deck+h,deckZ+k*stair.w/2],[walk.x0,deck+h,deckZ+k*deckW],.034,.034,{round:true});for(const z of [stair.w/2,deckW])beam(root,yellow,[walk.x0,deck,deckZ+k*z],[walk.x0,deck+1.08,deckZ+k*z],.034,.034,{round:true})}
  // Chains across the open front, but for the head of the stairs: the floor
  // ends 3.6 m over the yard.
  const x=x1-.16,posts=[z0+.2,-9.2,-7.2,up.z-up.w/2-.04,up.z+up.w/2+.04,-3.6,z1-.2];for(const z of posts)beam(root,yellow,[x,floor,z],[x,floor+1.02,z],.045,.045,{round:true})
  for(let i=1;i<posts.length;i++){if(i===4)continue;for(const h of [.52,.98]){const a=posts[i-1],b=posts[i];root.add(new T.Mesh(tube([[x,floor+h,a],[x,floor+h-.07,(a+b)/2],[x,floor+h,b]],.011,{seg:5,n:10}),yellow))}}
  // On the floor: where the aisles run, and the tracks' numbers.
  const line=(z,a=x1-.5,b=x0+.6)=>B(root,yellow,(a+b)/2,floor+.004,z,a-b,.006,.07,{shadow:false});for(const z of [shop.aisles.plus-.42,shop.aisles.mid[0]+.36,shop.aisles.mid[1]-.36,shop.aisles.minus+.42])line(z)
  lanes.forEach((z,i)=>{const o=sign(.5,.5,128,(g,w,h)=>{g.fillStyle='#e2b21a';g.fillRect(0,0,w,h);g.fillStyle='#161616';g.font='900 98px Arial';g.textAlign='center';g.fillText(String(i+1),w/2,99)});o.position.set(x1+.075,shed.top-.38,z);o.rotation.y=pi/2})
  // On the walls: extinguisher, eyewash, first aid, an air hose on its reel, a
  // board with the day's work; beside the columns, power outlets.
  const wall=z1-.08,back=pi
  const ext=(x,z,k)=>{const g=new T.Group();g.position.set(x,floor+1,z);root.add(g);g.add(new T.Mesh(cy(.075,.42,'y',0,0,-k*.1,20),M(0xc4161c,.35,.1,null)),new T.Mesh(cy(.03,.08,'y',0,.25,-k*.1,14),plastic),new T.Mesh(tube([[0,.26,-k*.1],[.1,.2,-k*.12],[.1,-.1,-k*.12]],.011,{seg:6,n:12}),plastic));B(g,zinc,0,.05,-k*.02,.05,.3,.02)}
  ext(-34,wall,1);ext(-50,z0+.08,-1)
  B(root,M(0xe9ece9,.5,.05,null),-37.4,floor+1.5,wall-.05,.42,.34,.1);{const o=sign(.3,.22,128,(g,w,h)=>{g.fillStyle='#e9ece9';g.fillRect(0,0,w,h);g.fillStyle='#1c8a3a';g.fillRect(w/2-10,14,20,h-28);g.fillRect(w/2-32,h/2-10,64,20)});o.position.set(-37.4,floor+1.5,wall-.104);o.rotation.y=back}
  root.add(new T.Mesh(new T.TorusGeometry(.2,.032,8,30).translate(-42,floor+1.75,wall-.14),M(0x1b4fa0,.5,.05,null)),new T.Mesh(new T.TorusGeometry(.13,.032,8,26).translate(-42,floor+1.75,wall-.14),M(0x1b4fa0,.5,.05,null)),new T.Mesh(cy(.27,.02,'z',-42,floor+1.75,wall-.09,30),redS),new T.Mesh(cy(.05,.14,'z',-42,floor+1.75,wall-.13,16),zinc))
  {const o=sign(1.5,.94,768,(g,w,h)=>{g.fillStyle='#f4f5f3';g.fillRect(0,0,w,h);g.strokeStyle='#8a9094';g.lineWidth=10;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#12397f';g.font='800 40px Arial';g.fillText('SUPERMAN · DAILY',30,64);g.font='600 26px Arial';g.fillStyle='#1b1b1b';['Track walk','Lift, chain, rollback','Brakes and tires','Trains 1 and 2: wheels, pins','Trains 1 and 2: harness, flaps','Chassis drive, floor, gates','Electrical room, compressor','Sign the sheet, call Park Ops'].forEach((t,i)=>{g.strokeStyle='#1b1b1b';g.lineWidth=3;g.strokeRect(34,96+i*46,24,24);g.fillText(t,76,117+i*46)})});o.position.set(-47,floor+1.55,wall-.03);o.rotation.y=back}
  for(const q of [-39.8,-45.6])for(const [z,k] of [[wall,-1],[z0+.08,1]]){B(root,grey,q,floor+1.1,z+k*.03,.12,.18,.06);B(root,plastic,q,floor+1.1,z+k*.062,.06,.1,.006)}
  // Bumpers of old tire where somebody would knock a shin.
  for(const z of [deckZ-stair.w/2,deckZ+stair.w/2])B(root,rubber,stair.x0+.12,floor+.1,z,.1,.2,.05)
 }

 // ---- The spare parts store under the floor: walls, a lamp, the blue racks
 // with a labeled bin for each part, a workbench with a vise.
 const {x0:rx0,x1:rx1,z0:rz0,z1:rz1,ceil}=shop.room,lampM=new T.MeshStandardMaterial({color:0xffffff,emissive:0xf4f7ff,emissiveIntensity:1.6})
 {
  const y=shop.low,wallM=M(0xa9a7a0,.95,0),mx=(rx0+rx1)/2,mz=(rz0+rz1)/2,w=rx1-rx0,d=rz1-rz0
  B(low,M(0x8d8b86,.9,0),mx,y-.06,mz,w+.2,.12,d+.2);B(low,wallM,rx0-.06,(y+ceil)/2,mz,.12,ceil-y,d+.24);for(const z of [rz0-.06,rz1+.06])B(low,wallM,mx,(y+ceil)/2,z,w+.24,ceil-y,.12);B(low,M(0xc9c8c2,.9,0),mx,ceil+.05,mz,w+.24,.1,d+.24)
  for(const [x,z] of [[-34.2,-6.1],[-35.2,-3.6]]){const o=B(low,lampM,x,ceil-.05,z,1.2,.05,.14,{shadow:false});o.userData.keep=true;B(low,zinc,x,ceil-.012,z,1.24,.024,.2)}
  const {x0,x1,z}=shop.rack,W=x0-x1,cols=9,rows=Math.ceil(partIds.length/9),pitch=.31,h=rows*pitch+.24,cw=W/cols,mid=(x0+x1)/2,left=x1
  for(const x of [x0,mid,x1])for(const k of [-.25,.25])B(low,rack,x,y+h/2,z+k,.045,h,.045)
  for(let r=0;r<=rows;r++)B(low,rack,mid,y+.09+r*pitch,z,W,.028,.55)
  partIds.forEach((id,i)=>{
   const r=Math.floor(i/9),c=i%9,x=left+(c+.5)*cw,b=y+.11+(rows-1-r)*pitch
   B(low,bin,x,b+.015,z,cw-.03,.03,.48);B(low,bin,x,b+.085,z+.245,cw-.03,.13,.015);for(const k of [-1,1])B(low,bin,x+k*(cw/2-.02),b+.1,z,.012,.17,.48)
  })
  // One sheet with every label.
  const t=canvasTex(1536,rows*170,(g,W,H)=>{g.clearRect(0,0,W,H);partIds.forEach((id,i)=>{const r=Math.floor(i/9),c=i%9,x=c*W/9+6,y=r*170+8;g.fillStyle='#f6f4ee';g.fillRect(x,y,W/9-12,84);g.fillStyle='#111';g.font='900 38px Arial';g.fillText(binOf(id),x+8,y+36);g.font='600 17px Arial';const l=[''];for(const a of parts[id].split(/[ ,]+/)){if((l.at(-1)+' '+a).length>17)l.push(a);else l[l.length-1]=(l.at(-1)+' '+a).trim()}l.slice(0,2).forEach((a,k)=>g.fillText(a,x+8,y+56+k*18))})})
  const m=new T.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.95,envMapIntensity:.4})
  for(let r=0;r<rows;r++){const g=new T.PlaneGeometry(W,.14),uv=g.attributes.uv,H=rows*170,a=1-(r*170+8+84)/H,b=1-(r*170+8)/H;for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)>.5?b:a);const o=new T.Mesh(g,m);o.position.set(mid,y+.11+(rows-1-r)*pitch+.085,z+.2545);o.userData.keep=true;low.add(o)}
  // What is in them.
  const heap=[M(0x8d9193,.4,.7,null),M(0x2a2c2e,.8,.1,null),M(0xb5803a,.4,.6,null),M(0xd6d8d6,.6,.1,null),M(0x9c2f22,.6,.2,null)]
  partIds.forEach((id,i)=>{const r=Math.floor(i/9),c=i%9,x=left+(c+.5)*cw,b=y+.15+(rows-1-r)*pitch,round=/wheel|tire|tube|belt/i.test(parts[id]);for(let k=0;k<3;k++){const q=heap[(i*3+k)%5],o=round?new T.Mesh(cy(.085,.05,'x',0,0,0,16),heap[1]):new T.Mesh(new T.BoxGeometry(.05+.03*(i%3),.05,.12),q);o.position.set(x+(k-1)*.055,b+.03+.02*k+(round?.03:0),z+.06-.09*(k%2));o.rotation.y=(i*7+k*11)%6*(round?.05:.2);o.castShadow=false;low.add(o)}})
  // The bench: a steel frame, a thick wooden top, a vise, drawers, a board of
  // tools over it.
  const wood=M(0x9b7650,.8,.02,null),bxm=-36.86,bz=-4.9,top=y+.92;B(low,wood,bxm,top,bz,.66,.06,3.3);for(const [a,b] of [[-.28,-1.6],[.28,-1.6],[-.28,1.6],[.28,1.6]])B(low,rack,bxm+a,y+.44,bz+b,.06,.88,.06);B(low,rack,bxm,y+.2,bz,.6,.03,3.2)
  B(low,redS,bxm+.02,y+.52,bz-.9,.6,.68,.9);for(let i=0;i<5;i++){B(low,redD,bxm+.325,y+.25+i*.135,bz-.9,.012,.12,.84,{shadow:false});B(low,steel,bxm+.336,y+.29+i*.135,bz-.9,.014,.014,.6,{shadow:false})}
  {const v=new T.Group();v.position.set(bxm+.18,top+.03,bz+1.1);low.add(v);B(v,blueS,0,.05,0,.2,.1,.14);B(v,blueS,-.05,.14,0,.08,.1,.16);B(v,blueS,.1,.14,0,.06,.1,.16);B(v,steel,-.008,.18,0,.012,.03,.15);B(v,steel,.066,.18,0,.012,.03,.15);v.add(new T.Mesh(cy(.014,.24,'x',.2,.1,0,10),steel),new T.Mesh(cy(.008,.24,'z',.29,.1,0,8),steel))}
  B(low,M(0xc9b48c,.9,0,null),rx0+.02,y+1.62,bz,.03,.86,2.9);const hang=(z,h,f)=>{const g=new T.Group();g.position.set(rx0+.05,y+h,z);low.add(g);f(g)}
  for(let i=0;i<9;i++)hang(bz-1.25+i*.13,1.92,g=>{const l=.14+.018*i;g.add(new T.Mesh(cy(.007+.0006*i,l,'y',0,-l/2,0,8),steel),new T.Mesh(new T.TorusGeometry(.013+.0012*i,.005,6,14).rotateY(pi/2),steel),new T.Mesh(cy(.015+.001*i,.012,'x',0,-l,0,6),steel))})
  hang(bz+.2,1.9,g=>{B(g,wood,0,-.17,0,.025,.3,.03);B(g,steel,0,0,0,.035,.035,.12)});hang(bz+.45,1.9,g=>{B(g,wood,0,-.2,0,.03,.36,.035);B(g,plastic,0,0,0,.06,.06,.13)})
  for(let i=0;i<5;i++)hang(bz+.75+i*.11,1.9,g=>g.add(new T.Mesh(cy(.005,.2,'y',0,-.16,0,8),steel),new T.Mesh(cy(.015,.1,'y',0,-.01,0,12),i%2?redS:yellow)))
  hang(bz+.1,1.45,g=>g.add(new T.Mesh(new T.TorusGeometry(.12,.012,7,26).rotateY(pi/2).translate(0,-.05,0),yellow)));hang(bz-.5,1.45,g=>g.add(new T.Mesh(new T.TorusGeometry(.14,.01,7,26).rotateY(pi/2).translate(0,-.05,0),cable)))
  // Drums of oil and grease by the door; two spare wheels against the wall.
  for(const [x,z,c] of [[-33,-2.72,0x2a5ea8],[-33.7,-2.72,0x9c2f22]]){low.add(new T.Mesh(cy(.27,.84,'y',x,y+.42,z,26),M(c,.5,.2,null)));for(const h of [.28,.56,.84])low.add(new T.Mesh(cy(.279,.02,'y',x,y+h,z,26),M(c,.5,.2,null)))}
  for(let i=0;i<3;i++)low.add(new T.Mesh(new T.TorusGeometry(.12,.045,10,26).translate(-34.8+i*.33,y+.17,-2.45),rubber),new T.Mesh(cy(.085,.05,'z',-34.8+i*.33,y+.17,-2.45,18),yellow))
  B(low,plastic,rx1-.03,y+1.25,-2.72,.02,.12,.08)
  indoors([lampM]).shade(low,.34,.32)
 }

 // ---- What maintenance works on out on the ride. On the track at s: x ahead,
 // y up from the rails (the spine's height is added), z to a rider's right.
 const on=(s,f)=>{const g=seat(s,root),k=new T.Group();k.position.y=spineUp(s);g.add(k);const add=(o,m,sh=true)=>{const q=new T.Mesh(o,m);q.castShadow=sh;q.receiveShadow=true;k.add(q);return q};f(add,(m,...a)=>B(k,m,...a))}
 // The chain's take-up on the side of the spine: a threaded rod between two
 // brackets, a scale, the switch with its lever; behind it the oiler's tank.
 on(87.3,(add,box)=>{
  for(const x of [-.3,.3]){box(blueS,x,.3,-.35,.03,.2,.1)}add(cy(.015,.72,'x',0,.3,-.36,12),steel);for(const x of [-.06,.06])add(cy(.028,.03,'x',x,.3,-.36,6),brass);box(cast,0,.3,-.345,.08,.12,.07);box(tag,0,.2,-.405,.4,.035,.004,{shadow:false});for(let i=0;i<15;i++)box(plastic,-.18+i*.0257,.205,-.4085,.002,i%5?.012:.024,.002,{shadow:false})
  box(plastic,-.4,.34,-.37,.06,.1,.05);add(cy(.006,.07,'x',-.35,.37,-.37,8),steel);add(cy(.012,.012,'z',-.31,.37,-.37,14),brass);add(tube([[-.4,.29,-.37],[-.42,.16,-.4],[-.6,.2,-.38],[-1,.42,-.36]],.008,{seg:6,n:14}),cable,false)
  box(blueS,.5,.36,-.4,.22,.2,.16);add(cy(.026,.03,'y',.44,.475,-.4,14),plastic);add(cy(.009,.14,'y',.6,.36,-.487,8),clear,false);add(tube([[.4,.29,-.4],[.36,.22,-.36],[.34,.15,-.24],[.34,.12,-.1]],.007,{seg:6,n:14}),brass,false);box(cast,.34,.13,-.2,.05,.03,.06)
 })
 // The rack the anti-rollback dogs drop into, under the spine beside the chain.
 {
  const tooth=extrude([[0,0],[.12,0],[.12,-.012],[.004,-.052],[0,-.05]],.05).translate(0,0,-.025),bolt=cy(.014,.016,'y',0,-.02,0,6),list=[],bolts=[],m4=new T.Matrix4(),q=new T.Quaternion()
  for(let s=chainStart+3;s<chainEnd-1.5;s+=.125){const f=S.frameAt(s),h=spineUp(s)+.16,p=f.p.clone().addScaledVector(f.n,h).addScaledVector(f.b,-.24);q.setFromRotationMatrix(m4.makeBasis(f.t,f.n,f.b));list.push(new T.Matrix4().compose(p,q,V(1,1,1)));if(list.length%8===1)bolts.push(new T.Matrix4().compose(p.clone().addScaledVector(f.b,.045).addScaledVector(f.n,.005),q,V(1,1,1)))}
  root.add(S.bar(chainStart+3,chainEnd-1.5,.014,s=>.176+spineUp(s),-.215,steel,{step:1.5,seg:4}),S.bar(chainStart+3,chainEnd-1.5,.014,s=>.176+spineUp(s),-.265,steel,{step:1.5,seg:4}))
  const inst=(g,m,l,k=120)=>{for(let i=0;i<l.length;i+=k){const p=l.slice(i,i+k),o=new T.InstancedMesh(g,m,p.length);p.forEach((x,j)=>o.setMatrixAt(j,x));o.userData.keep=true;o.computeBoundingSphere();root.add(o)}};inst(tooth,steel,list);inst(bolt,zinc,bolts,60)
 }
 // At the top: the sprocket's bearing on the side of the spine, the black
 // plastic the chain slides on, the wind gauge on its mast.
 on(chainEnd,(add,box)=>{box(blueS,0,.36,-.37,.36,.05,.14);add(cy(.095,.12,'z',0,.45,-.38,24),blueS);add(cy(.035,.17,'z',0,.45,-.39,18),steel);for(const x of [-.14,.14])add(cy(.012,.03,'y',x,.395,-.39,6),steel);add(cy(.008,.03,'y',.03,.55,-.39,8),brass)})
 on(chainEnd-2.2,(add,box)=>{for(const k of [-1,1])box(plastic,0,.168,k*.17,1.5,.022,.16);for(const x of [-.6,-.2,.2,.6])for(const k of [-1,1])add(cy(.011,.012,'y',x,.153,k*.22,8),steel,false)})
 const cups=new T.Group()
 {
  // Its mast stands on the walkway's edge.
  const {x,y,z}=gauge;beam(root,zinc,[x,y-1.9,z],[x,y-.1,z],.036,.036,{round:true});B(root,cast,x,y-.09,z,.07,.09,.07);root.add(new T.Mesh(tube([[x+.03,y-.1,z],[x+.06,y-.4,z+.02],[x+.02,y-1.2,z+.02],[x+.02,y-1.9,z+.02]],.006,{seg:5,n:12}),cable))
  cups.position.set(x,y,z);cups.userData.keep=true;world.add(cups);cups.add(new T.Mesh(cy(.016,.1,'y',0,-.02,0,14),plastic));const cupM=new T.MeshStandardMaterial({color:0x1a1c1e,roughness:.5,side:T.DoubleSide});for(let i=0;i<3;i++){const g=new T.Group();g.rotation.y=i*2*pi/3;const c=new T.Mesh(new T.SphereGeometry(.028,16,8,0,2*pi,0,pi/2),cupM);c.rotation.x=pi/2;c.position.set(.135,.01,0);g.add(new T.Mesh(cy(.004,.12,'x',.07,.01,0,8),steel),c);cups.add(g)}
 }
 // At both brakes: the air's filter with its bowl and gauge on the spine.
 for(const [s,k] of [[801,-1],[9.4,1]])on(s,(add,box)=>{const z=.3*k;box(zinc,-.45,.83,.18*k,.3,.012,.26);box(cast,-.45,.95,z,.08,.07,.08);add(cy(.03,.1,'y',-.45,.86,z,20),clear,false);add(cy(.008,.02,'y',-.45,.8,z,10),brass,false);add(cy(.026,.05,'y',-.45,1.01,z,18),plastic);add(cy(.026,.02,'z',-.35,.97,.33*k,20),steel);add(cy(.022,.002,'z',-.35,.97,.341*k,20),tag,false);add(cy(.012,.5,'x',-.16,.95,z,10),brass);add(tube([[.08,.95,z],[.16,.92,.32*k],[.2,.8,.42*k],[.2,.66,.48*k]],.011,{seg:6,n:12}),cable)})
 // The lock pin's switch, and the chain that draws the transfer track across.
 {
  const at=i=>placeOf({table:{z:0}},pointById.table,pointById.table.items.find(q=>q.id===i)),p=at('pswitch'),x=(xferFrame.x0+xferFrame.x1)/2+.5,y=xferFrame.top-1.1;B(root,plastic,p.x,p.y-.05,p.z,.06,.05,.1);root.add(new T.Mesh(cy(.015,.09,'z',p.x,p.y,p.z+.02,14),brass),new T.Mesh(tube([[p.x,p.y,p.z+.07],[p.x+.06,p.y+.04,p.z+.14],[p.x+.2,p.y-.1,p.z+.16]],.006,{seg:5,n:10}),cable))
  const n=Math.floor((xferFrame.z1-xferFrame.z0-.3)/.0508),plate=prep([bx(.004,.018,.044,-.012,0,0),bx(.004,.018,.044,.012,0,0),cy(.008,.026,'x',0,0,-.0254,8)]),o=new T.InstancedMesh(plate,steel,n),m=new T.Matrix4();for(let i=0;i<n;i++)o.setMatrixAt(i,m.makeTranslation(x,y,xferFrame.z0+.18+i*.0508));o.userData.keep=true;o.computeBoundingSphere();root.add(o)
  for(const z of [xferFrame.z0+.12,xferFrame.z1-.12]){B(root,blueS,x,y+.16,z,.12,.44,.04);root.add(new T.Mesh(cy(.012,.14,'z',x,y,z,10),brass))}
 }
 // The reader for the train's lamp, on the booth's corner at the front end.
 {const {x,y,z}=reader;B(root,grey,x,y,z+.02,.1,.15,.07);root.add(new T.Mesh(cy(.032,.02,'z',x,y+.02,z+.065,22),plastic),new T.Mesh(cy(.026,.006,'z',x,y+.02,z+.076,22),clear),new T.Mesh(cy(.006,.006,'z',x-.03,y-.05,z+.057,10),new T.MeshStandardMaterial({color:0x103018,emissive:0x36e070,emissiveIntensity:1})));B(root,zinc,x,y-.1,z-.02,.05,.08,.1);root.add(new T.Mesh(tube([[x,y-.08,z],[x+.01,y-.3,z-.01],[x+.01,y-.7,z-.02]],.007,{seg:6,n:10}),cable))}
 // The switches at the floor's plates, on the pit's edge under the platform.
 for(const x of [9.6,-8.3]){const e=station.edge-.03,g=new T.Group();g.position.set(x,P-.14,e);root.add(g);B(g,zinc,0,.03,.03,.08,.09,.008);g.add(new T.Mesh(cy(.015,.07,'z',0,0,0,16),brass),new T.Mesh(cy(.0152,.012,'z',0,0,-.036,16),M(0x2a63b8,.45,.05,null)),new T.Mesh(cy(.012,.03,'z',0,0,.045,12),plastic))}
 batch(root);batch(low)

 // ---- The platform ladder for what hangs from the spine: yellow glass fiber,
 // a tread every 30 cm, a small platform with a rail in front. One for each
 // height it comes in; its front toward the work (+z).
 const ladders=new Map()
 function ladder(n){
  if(ladders.has(n))return ladders.get(n)
  const g=new T.Group(),h=n*.3,s=.16+.07*n;g.userData.keep=true;g.visible=false;world.add(g);B(g,cast,0,h-.02,0,.5,.04,.4);B(g,plastic,0,h+.002,0,.48,.004,.38,{shadow:false})
  for(const k of [-1,1]){beam(g,yellow,[k*(.27+.03*n),0,-.2-s],[k*.24,h,-.19],.07,.03);beam(g,yellow,[k*(.27+.03*n),0,.2+s*.55],[k*.24,h,.19],.06,.03);beam(g,yellow,[k*.24,h,.19],[k*.24,h+.92,.21],.034,.034,{round:true});beam(g,cast,[k*(.25+.015*n),h*.42,-.2-s*.58],[k*(.25+.015*n),h*.42,.2+s*.32],.02,.02);for(const z of [-.2-s,.2+s*.55])B(g,plastic,k*(.27+.03*n),.015,z,.07,.03,.08)}
  beam(g,yellow,[-.24,h+.92,.21],[.24,h+.92,.21],.034,.034,{round:true});beam(g,yellow,[-.24,h+.46,.2],[.24,h+.46,.2],.026,.026,{round:true})
  for(let i=1;i<n;i++){const u=i/n;B(g,cast,0,h*u,-.2-s*(1-u),.5+.06*n*(1-u),.028,.09)}
  batch(g,{keep:true});ladders.set(n,g);return g
 }
 let up=null

 const inRoom=p=>p.y<2.72&&(p.x>plant.x0-.1&&p.x<plant.x1+.1&&p.z>plant.z0-.1&&p.z<plant.z1+.1||within(p)),within=p=>p.y<ceil&&p.x>rx0&&p.x<rx1+.1&&p.z>rz0&&p.z<rz1
 const marks=makeMarks({world,cam,S,placeOf,pointById,inRoom,shown:()=>true,trains:2,wheels:8})
 return {
  update(s,o){cups.rotation.y+=Math.min(.3,o.ms/1000*(.6+.45*(s.sharedWind??0)));marks.update(s,o)
   const c=o.climb,g=c?ladder(Math.max(1,Math.min(9,Math.round(c.h/.3)))):null;if(up&&up!==g)up.visible=false;up=g;if(g){g.visible=true;g.position.set(c.x-Math.sin(c.a)*.02,c.y,c.z-Math.cos(c.a)*.02);g.rotation.y=c.a}},
  spin:marks.spin,damage:marks.damage,looks:marks.looks,
  // In the store under the shed, or up in the shed itself.
  store:within,inside:p=>p.x<shed.x1&&p.x>shed.x0&&p.z>shed.z0&&p.z<shed.z1&&p.y>shop.floor
 }
}
