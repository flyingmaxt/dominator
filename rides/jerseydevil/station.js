// Jersey Devil Coaster's station in three.js: the open steel shed over a
// concrete deck with the rail level in it, yellow stripes and the curb along
// the unload side, the contacts that open the bars, railings, stairs and ramp,
// the bottle rack, the boards, bollards, height stick and signs. platform.js
// holds the sizes, solved from the player's two videos. Not seen in them, so
// estimates: what is under the deck, the queue's stairs at the front end and
// the ceiling's lamps past the third bay.
import * as T from 'three'
import {P,RAIL,release} from './track.js'
import {station} from './platform.js'
import {stairs,ramp} from './stairs.js'
import {prep,bx,cy,extrude,tube} from '../../engine/along.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI
// A deck box: thin-walled resin, its body tapering down to a dark foot, a lid
// that overhangs it all round and falls a little to the edges, a black latch.
function chest(root,x,y,z,w,d,h=.66){
 const slab=(w0,d0,y0,w1,d1,y1,r)=>{const v=[],rim=(a,b,c)=>{const o=[];for(const [sx,sz,q] of [[1,1,0],[-1,1,1],[-1,-1,2],[1,-1,3]])for(let i=0;i<=4;i++){const t=(q+i/4)*pi/2;o.push([sx*(a/2-r)+Math.cos(t)*r,c,sz*(b/2-r)+Math.sin(t)*r])}return o},A=rim(w0,d0,y0),B=rim(w1,d1,y1),n=A.length;for(let i=0;i<n;i++){const j=(i+1)%n;v.push(...A[i],...B[i],...A[j],...B[i],...B[j],...A[j]);v.push(...B[i],0,y1,0,...B[j])}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(v.length/3*2),2));return g}
 const g=new T.Group();g.position.set(x,y,z);root.add(g);const put=(m,l)=>{const o=new T.Mesh(prep(l),m);o.castShadow=o.receiveShadow=true;g.add(o)}
 const resin=new T.MeshStandardMaterial({color:0xcfccc4,roughness:.72}),lid=new T.MeshStandardMaterial({color:0xdcdad3,roughness:.68}),dark=new T.MeshStandardMaterial({color:0x222325,roughness:.8})
 put(dark,[bx(w-.07,.03,d-.07,0,.015,0)]);put(resin,[slab(w-.07,d-.07,.025,w-.03,d-.03,h-.13,.035),slab(w-.055,d-.055,.12,w-.045,d-.045,.135,.035)])
 put(lid,[slab(w-.012,d-.012,h-.145,w,d,h-.135,.04),slab(w,d,h-.135,w-.004,d-.004,h-.055,.04),slab(w-.004,d-.004,h-.055,w-.05,d-.05,h-.022,.035),slab(w-.05,d-.05,h-.022,w*.5,d*.4,h,.03)])
 put(dark,[bx(.075,.05,.014,0,h-.15,-d/2-.002),bx(.03,.03,.02,0,h-.14,-d/2-.006)])
}
export const roofTop=P+station.roof.ridge
export function buildStation(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd,railing,many,zinc,grey,white,yellow,red,dark,steelM,alu,paint}=S
 const root=new T.Group();world.add(root)
 const {front,rear,south,north,edge,strip,curb,columns,columnZ,roof,booth,exitDeck:ex}=station
 const black=paint(0x24282d,{roughness:.46,metalness:.3},{seed:5}),blackS=M(0x24282d,.48,.3,null),railM=M(0x596067,.42,.45,null),railD=M(0x24282c,.45,.4,null)
 const worldUV=(g,k)=>{const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++)Math.abs(n.getY(i))>.5?uv.setXY(i,p.getX(i)/k,p.getZ(i)/k):Math.abs(n.getX(i))>.5?uv.setXY(i,p.getZ(i)/k,p.getY(i)/k):uv.setXY(i,p.getX(i)/k,p.getY(i)/k);return g}
 const add=(list,m,{shadow=true,uv=0}={})=>{const g=prep(list),o=new T.Mesh(uv?worldUV(g,uv):g,m);o.castShadow=shadow;o.receiveShadow=true;root.add(o);return o}
 // ---- The deck: light broom-finished concrete in bays, a steel channel round
 // it.
 const slabTex=canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#b9b4a9';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=rnd();g.fillStyle=v<.5?`rgba(96,92,86,${rnd()*.1})`:`rgba(232,228,220,${rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*22,1)}for(let i=0;i<60;i++){const x=rnd()*w,y=rnd()*h,r=16+rnd()*100,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${rnd()<.6?'88,82,76':'214,208,198'},${rnd()*.13})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}g.fillStyle='rgba(70,66,60,.55)';g.fillRect(0,1020,w,3);g.fillRect(1020,0,3,h)},true)
 const slab=new T.MeshStandardMaterial({map:slabTex,roughness:.88,envMapIntensity:.55}),box=(x0,x1,y0,y1,z0,z1)=>bx(x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
 add([box(rear,front,P-.2,P,south,edge.load),box(rear,front,P-.2,P,edge.unload,north),box(ex.x0,ex.x1,P-.2,P,north,ex.z1)],slab,{uv:2.98})
 add([box(rear-.02,front+.02,P-.52,P-.02,south-.05,south),box(rear-.02,ex.x0,P-.52,P-.02,north,north+.05),box(ex.x1,front+.02,P-.52,P-.02,north,north+.05),box(ex.x0,ex.x1,P-.5,P-.02,ex.z1,ex.z1+.05),box(ex.x0-.05,ex.x0,P-.5,P-.02,north,ex.z1),box(rear-.05,rear,P-.52,P-.02,south,edge.load),box(rear-.05,rear,P-.52,P-.02,edge.unload,north),box(front,front+.05,P-.52,P-.02,south,edge.load),box(front,front+.05,P-.52,P-.02,edge.unload,north),box(rear,front,P-.62,P-.205,edge.load-.12,edge.load-.02),box(rear,front,P-.62,P-.205,edge.unload+.02,edge.unload+.12)],black)
 // Beams and posts below it, footings.
 for(const x of columns)for(const [z0,z1] of [[south+.05,edge.load-.1],[edge.unload+.1,north]]){add([box(x-.1,x+.1,P-.62,P-.21,z0,z1)],black);const z=z0<0?edge.load-.35:edge.unload+.35;beam(root,black,[x,0,z],[x,P-.6,z],.2,.2);B(root,S.concrete,x,.06,z,.6,.24,.6)}
 // Yellow stripes along both edges; the curb on the unload side with its
 // white cap.
 const stripeTex=canvasTex(256,512,(g,w,h)=>{g.fillStyle='#e8bd12';g.fillRect(0,0,w,h);for(let i=0;i<1500;i++){const v=rnd();g.fillStyle=v<.6?`rgba(120,96,30,${rnd()*.12})`:`rgba(255,232,140,${rnd()*.16})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*8,1+rnd()*2)}for(let i=0;i<26;i++){g.fillStyle=`rgba(60,54,46,${.06+rnd()*.12})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,4+rnd()*16,2+rnd()*6,rnd()*3,0,7);g.fill()}},true),stripe=new T.MeshStandardMaterial({map:stripeTex,roughness:.6}),paintY=M(0xf0c210,.42,.05,null)
 const wideStrip=.42;add([box(rear,front,P,P+.004,edge.load-wideStrip,edge.load)],stripe,{shadow:false,uv:1.1});add([box(rear,front,P,P+.004,edge.unload+.06,edge.unload+.06+strip)],stripe,{shadow:false,uv:1.1})
 add([box(rear,front,P-.16,P,edge.load,edge.load+.012)],paintY,{shadow:false})
 add([box(rear,front,P-.05,P+curb-.012,edge.unload-.012,edge.unload+.05)],paintY);add([box(rear,front,P+curb-.012,P+curb,edge.unload-.016,edge.unload+.054)],white)
 // ---- The contacts: a white channel beside the rail with a row of yellow
 // shoes under a bar, where the arm under each car lifts its ratchet's pawls.
 {
  const z=.345,y=RAIL-.07;add([box(rear+.1,front-.1,y-.09,y-.075,z-.06,z+.07),box(rear+.1,front-.1,y-.09,y+.03,z+.058,z+.07)],white);add([box(rear+.1,front-.1,y+.01,y+.045,z-.012,z+.012)],alu)
  const shoe=prep([bx(.12,.05,.075,0,y-.035,z),bx(.05,.03,.05,0,y-.005,z)]),live=[],spare=[];for(let x=rear+.3;x<front-.2;x+=.31)(x>release.from-.5&&x<release.to+.6?live:spare).push(new T.Matrix4().makeTranslation(x,0,0));many(shoe,paintY,live,{parent:root,shadow:false});many(prep([bx(.05,.05,.05,0,y-.04,z)]),dark,spare,{parent:root,shadow:false})
  for(let x=rear+.6;x<front;x+=1.98)B(root,blackS,x,y-.2,z+.02,.08,.22,.12)
 }
 // The pit under the rail: brackets that carry it off the deck beams.
 for(const x of columns)B(root,black,x,RAIL-.72,.03,.26,.2,1.1)
 // ---- The shed: wide-flange columns, gable frames with a tie and a strut to
 // the ridge, purlins, ribbed sheet beige inside and gray-brown on top.
 const flange=(w,d,l,t=.022)=>prep([bx(w,l,t,0,0,d/2-t/2),bx(w,l,t,0,0,-d/2+t/2),bx(t*.8,l,d-2*t)]),H=P+roof.eaves,R=P+roof.ridge,rz=roof.ridgeZ,slope=k=>(R-H)/Math.abs((k<0?roof.z0:roof.z1)-rz)
 const lay=(m,list,g)=>many(g,m,list,{parent:root,tile:200})
 {
  const h=H-.12,posts=[],feet=[];for(const x of columns)for(const z of columnZ){posts.push(new T.Matrix4().makeTranslation(x,h/2,z));feet.push(new T.Matrix4().makeTranslation(x,P,z))}
  lay(black,posts,flange(.24,.3,h));lay(blackS,feet,prep([bx(.4,.025,.46,0,.012,0),...[-.14,.14].flatMap(a=>[-.18,.18].map(b=>cy(.016,.06,'y',a,.04,b,6)))]));lay(S.concrete,feet.map(m=>m.clone().setPosition(m.elements[12],0,m.elements[14])),bx(.9,.5,.9,0,0,0))
  for(const x of [...columns])for(const [k,z0] of [[-1,roof.z0+.2],[1,roof.z1-.2]]){
   const y0=R-Math.abs(z0-rz)*slope(k),a=V(x,y0-.2,z0),b=V(x,R-.2,rz),d=b.clone().sub(a),l=d.length(),o=new T.Mesh(flange(.2,.28,l),black);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.castShadow=o.receiveShadow=true;root.add(o)
   beam(root,black,[x,H-.62,columnZ[k<0?1:0]],[x,R-.16-Math.abs(columnZ[k<0?1:0]-k*1.3-rz)*slope(k),columnZ[k<0?1:0]-k*1.3],.1,.1)
  }
  for(const x of columns){beam(root,black,[x,H-.18,columnZ[1]],[x,H-.18,columnZ[0]],.16,.2);beam(root,black,[x,H-.1,rz],[x,R-.2,rz],.13,.13);B(root,blackS,x,R-.3,rz,.03,.5,.8);for(const z of columnZ)B(root,blackS,x,H-.2,z,.03,.5,.5)}
  for(const z of columnZ)beam(root,black,[columns[0],H-.36,z],[columns.at(-1),H-.36,z],.18,.26)
  const purl=[];for(const k of [-1,1])for(let i=0;i<5;i++){const z=rz+k*(.32+i*(Math.abs((k<0?roof.z0:roof.z1)-rz)-.5)/4),y=R-Math.abs(z-rz)*slope(k)-.03;purl.push([z,y,k])}
  for(const [z,y,k] of purl){const o=B(root,blackS,(roof.x0+roof.x1)/2,y-.03,z,roof.x1-roof.x0-.1,.13,.07);o.rotation.x=k*Math.atan(slope(k))}
  // Rods crossed in the end bays.
  for(const [a,b] of [[columns[0],columns[1]],[columns[4],columns[5]]])for(const k of [-1,1]){const z=k<0?roof.z0+.6:roof.z1-.6,y=R-Math.abs(z-rz)*slope(k)-.2;beam(root,zinc,[a,y,z],[b,R-.2,rz+k*.3],.022,.022,{round:true});beam(root,zinc,[b,y,z],[a,R-.2,rz+k*.3],.022,.022,{round:true})}
  const ribs=(base,lo,hi)=>canvasTex(256,64,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<8;i++){const x=i*32;g.fillStyle=lo;g.fillRect(x,0,5,h);g.fillStyle=hi;g.fillRect(x+5,0,4,h);g.fillStyle=lo;g.globalAlpha=.4;g.fillRect(x+14,0,2,h);g.globalAlpha=1}},true)
  const inside=new T.MeshStandardMaterial({map:ribs('#c9bd9f','#8f8468','#e6dcc2'),roughness:.7,envMapIntensity:.7}),seams=canvasTex(256,64,(g,w,h)=>{g.fillStyle='#8d867d';g.fillRect(0,0,w,h);for(let i=0;i<240;i++){g.fillStyle=`rgba(${rnd()<.5?'60,56,52':'190,186,178'},${rnd()*.07})`;g.fillRect(rnd()*w,0,1+rnd()*5,h)}for(const x of [0,128]){g.fillStyle='#4f4a44';g.fillRect(x,0,5,h);g.fillStyle='#c9c4ba';g.fillRect(x+5,0,5,h)}},true),outer=new T.MeshStandardMaterial({map:seams,roughness:.45,metalness:.45})
  for(const k of [-1,1]){
   const e=k<0?roof.z0:roof.z1,w=Math.hypot(e-rz,R-H),len=roof.x1-roof.x0,c=[(roof.x0+roof.x1)/2,(R+H)/2+.08,(e+rz)/2],tilt=k*Math.atan(slope(k))
   for(const [m,dy,flip] of [[outer,.035,0],[inside,0,pi]]){const g=new T.PlaneGeometry(len,w).rotateX(flip?pi/2:-pi/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*len/(flip?2.4:.92),uv.getY(i));const o=new T.Mesh(g,m);o.position.set(c[0],c[1]+dy,c[2]);o.rotation.x=tilt;o.castShadow=!!flip;o.receiveShadow=true;root.add(o)}   // the shadow map draws back faces
   const f=B(root,blackS,c[0],H+.03,e+k*.02,len+.06,.24,.05);void f;B(root,blackS,c[0],H-.02,e+k*.09,len,.13,.12)
   for(const x of [roof.x0,roof.x1]){const o=B(root,blackS,x,c[1]-.02,c[2],.05,.26,w+.04);o.rotation.x=tilt}
  }
  B(root,M(0x6f6a62,.5,.4,null),(roof.x0+roof.x1)/2,R+.13,rz,roof.x1-roof.x0+.08,.05,.42)
  for(const [x,z] of [[columns[0]-.5,roof.z1+.12],[columns[5]+.5,roof.z1+.12],[columns[0]-.5,roof.z0-.12]])beam(root,blackS,[x,H-.05,z],[x,P-.5,z],.09,.09)
 }
 // ---- Lamps on rods, two rows; two big slow fans; speakers; exit sign.
 const glow=new T.MeshStandardMaterial({color:0xf2f4f6,roughness:.4,emissive:0xf4f6ff,emissiveIntensity:1.1}),fans=[]
 {
  const spots=[];for(let i=0;i<columns.length-1;i++)for(const z of [-2.75,1.95])spots.push([(columns[i]+columns[i+1])/2,z])
  for(const [x,z] of spots){const y=H-.12;beam(root,blackS,[x,y,z],[x,R-Math.abs(z-rz)*slope(z<rz?-1:1)-.05,z],.02,.02,{round:true,shadow:false});const o=new T.Mesh(prep([cy(.2,.07,'y',x,y,z,26,.21),cy(.1,.06,'y',x,y+.06,z,18)]),blackS);root.add(o);const l=new T.Mesh(cy(.165,.012,'y',x,y-.038,z,26),glow);root.add(l)}
  for(const x of [columns[1]+2.9,columns[3]+2.9]){const g=new T.Group();g.position.set(x,H+.42,rz);g.userData.keep=true;root.add(g);const o=new T.Mesh(prep([cy(.14,.16,'y',0,0,0,20),...Array.from({length:6},(_,i)=>bx(1.5,.012,.14,.86,-.03,0).rotateX(.12).rotateY(i*pi/3))]),grey);o.castShadow=true;g.add(o);beam(root,blackS,[x,H+.45,rz],[x,R-.05,rz],.05,.05,{round:true});fans.push(g)}
  for(const [x,z,a] of [[columns[1]+.25,columnZ[0]-.25,2.6],[columns[4]-.25,columnZ[1]+.3,-.6]]){const g=new T.Group();g.position.set(x,H-.62,z);g.rotation.y=a;root.add(g);B(g,blackS,0,0,0,.26,.4,.22);B(g,M(0x0c0d0e,.9,.1,null),0,0,.112,.22,.36,.01,{shadow:false})}
  const t=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#f2f0ea';g.fillRect(0,0,w,h);g.fillStyle='#c4161c';g.font='900 92px Arial';g.textAlign='center';g.fillText('EXIT',w/2,97)}),o=new T.Mesh(new T.PlaneGeometry(.34,.18),new T.MeshStandardMaterial({map:t,roughness:.5,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.35,side:T.DoubleSide}));o.position.set(-10.6,H-.55,3.1);o.rotation.y=-pi/2;root.add(o);beam(root,blackS,[-10.6,H-.45,3.1],[-10.6,H-.2,3.1],.02,.02)
 }
 // ---- Railings: gray with upright bars. The queue's lane between its rail
 // and the darker, higher one at the deck's edge.
 const yellowP=M(0xf2c40c,.5,.02,null)
 const rail=(pts,o={})=>railing(root,pts.map(([x,z,y=P])=>[x,y,z]),{h:1.06,mid:[.13],pickets:.118,post:1.6,r:.044,pr:.017,mat:railM,...o}),high=pts=>rail(pts,{h:1.3,mid:[.12,1.16],mat:railD})
 const {load:rl,unload:ru}=station.rail,[q0,q1]=station.queueGap,[e0,e1]=station.exitGap,sq=stairs.queue,sc=stairs.crew
 rail([[q1,rl],[booth.x0-.06,rl]]);rail([[-13.5,rl],[q0,rl]]);rail([[-13.5,rl],[-13.5,south+.1]])
 high([[rear+.06,south+.06],[front-.06,south+.06]]);high([[rear+.06,-2.92],[rear+.06,south+.06]]);rail([[rear+.06,-1.8],[rear+.06,-1.1]]);
 // South of the way past the booth and at the head of the queue's stairs.
 rail([[booth.x1+.06,rl],[front-.7,rl],[front-.7,-3.72]]);rail([[front-.06,-3.72],[front-.06,-1]])
 rail([[rear+.06,1.46],[rear+.06,ru],[e0,ru]]);rail([[e1,ru],[front-.06,ru],[front-.06,1.46]])
 // Gates to the walkways out on the track, at either end of the unload side.
 const trackGates=[[rear+.06,1],[front-.06,-1]].map(([x,k])=>{const g=new T.Group();g.position.set(x,P,1.42);g.userData.keep=true;root.add(g);const w=.78;for(const y of [.14,1.02])beam(g,railM,[0,y,-.03],[0,y,-w],.034,.034,{round:true});for(let i=0;i<=7;i++){const z=-.03-(w-.03)*i/7;beam(g,railM,[0,.14,z],[0,1.02,z],i%7?.016:.034,i%7?.016:.034,{round:true})}B(g,yellowP,0,.62,-w/2,.012,.2,.42);return {g,k,x,open:0}})
 rail([[ex.x0+.05,north-.2],[ex.x0+.05,ex.z1-.06],[ex.x1,ex.z1-.06]]);rail([[ex.x1-.03,north-.06],[ex.x1-.03,ramp.z0]])
 // The gate at the head of the crew's stairs.
 {const g=new T.Group();g.position.set(rear+.06,P,-2.9);g.rotation.y=-pi/2;root.add(g);const w=1.04;for(const y of [.14,1.02])beam(g,railM,[.04,y,0],[w-.05,y,0],.036,.036,{round:true});for(let i=0;i<=9;i++){const x=.04+(w-.09)*i/9;beam(g,railM,[x,.14,0],[x,1.02,0],i%9?.016:.036,i%9?.016:.036,{round:true})}}
 // ---- Stairs: dark stringers, treads with yellow noses, rails.
 for(const s of [sq,sc])for(const f of s.flights){
  const n=f.n,run=n*f.g,x1=f.x+f.dx*run;for(const k of [-1,1])beam(root,black,[f.x-f.dx*.1,f.y+.02,f.z+k*(f.w/2+.03)],[x1,f.y+n*f.h-.14,f.z+k*(f.w/2+.03)],.26,.05)
  const tread=[],nose=[];for(let i=1;i<n;i++){const x=f.x+f.dx*(i-.5)*f.g+f.dx*f.g/2;tread.push(new T.Matrix4().makeTranslation(x,f.y+i*f.h-.02,f.z));nose.push(new T.Matrix4().makeTranslation(x-f.dx*(f.g/2-.02),f.y+i*f.h-.012,f.z))}
  many(bx(f.g+.02,.04,f.w),M(0x4b5157,.7,.3,null),tread,{parent:root});many(bx(.07,.05,f.w-.02),paintY,nose,{parent:root,shadow:false})
  for(const k of [-1,1])rail([[f.x,f.z+k*(f.w/2+.03),f.y],[x1,f.z+k*(f.w/2+.03),P]],{post:1.5})
  B(root,S.concrete,f.x-f.dx*.55,.03,f.z,1.1,.08,f.w+.4)
 }
 // The exit ramp: concrete on steel, a rail either side.
 {
  const len=Math.hypot(ramp.x1-ramp.x0,P),a=Math.atan2(P,ramp.x1-ramp.x0),mid=[(ramp.x0+ramp.x1)/2,P/2,(ramp.z0+ramp.z1)/2],o=new T.Mesh(worldUV(bx(len,.14,ramp.z1-ramp.z0),2.98),slab);o.position.set(mid[0]+Math.sin(a)*-.07*0,mid[1]-.07,mid[2]);o.rotation.z=-a;o.castShadow=o.receiveShadow=true;root.add(o)
  for(const z of [ramp.z0+.02,ramp.z1-.02]){beam(root,black,[ramp.x0,P-.24,z],[ramp.x1-1,.02,z],.24,.07);const n=6,pts=[];for(let i=0;i<=n;i++){const x=ramp.x0+(ramp.x1-ramp.x0)*i/n;pts.push([x,z,P*(1-i/n)])}rail(pts,{post:1.65})}
  for(const x of [-5,-1.4,2.2,5.8]){const y=P*(1-(x-ramp.x0)/(ramp.x1-ramp.x0));for(const z of [ramp.z0+.15,ramp.z1-.15])beam(root,black,[x,0,z],[x,y-.3,z],.14,.14)}
 }
 // ---- Things on the deck.
 // The rack for bottles and bags by the exit: dark boards with round holes.
 const rackM=M(0x57616c,.75,.03),holeM=M(0x0d0f11,1,0,null)
 {
  const x0=-8.1,x1=-5.7,z=3.02;for(const x of [x0,x1])B(root,rackM,x,P+.56,z,.05,1.12,.42);for(const y of [.98,.42]){B(root,rackM,(x0+x1)/2,P+y,z,x1-x0-.05,.035,.4);for(let i=0;i<9;i++)for(const k of [-.09,.09]){const o=new T.Mesh(new T.CircleGeometry(.047,20).rotateX(-pi/2),holeM);o.position.set(x0+.2+i*.25,P+y+.0185,z+k);root.add(o)}}
  B(root,rackM,(x0+x1)/2,P+1.09,z+.19,x1-x0-.05,.07,.03)
  const green=new T.MeshPhysicalMaterial({color:0x0e8a3c,roughness:.18,transparent:true,opacity:.86}),lid=M(0x0d7a35,.4,.02,null)
  for(const [i,k,y] of [[0,-.09,.98],[3,-.09,.98],[4,.09,.98],[1,-.09,.42],[6,.09,.42]]){const x=x0+.2+i*.25;const b=new T.Mesh(prep([cy(.043,.24,'y',x,P+y-.02,z+k,20,.034)]),green);root.add(b);const c=new T.Mesh(prep([cy(.047,.035,'y',x,P+y+.115,z+k,20),cy(.012,.05,'y',x+.02,P+y+.15,z+k,8),new T.TorusGeometry(.03,.007,6,14).rotateX(pi/2).translate(x-.05,P+y+.12,z+k)]),lid);root.add(c)}
  B(root,M(0x2350a8,.8,.02,null),x1-.55,P+.48,z,.26,.09,.18).rotation.y=.4;B(root,M(0xe6e6e2,.8,.02,null),x1-.44,P+.465,z+.03,.14,.05,.17).rotation.y=.4
 }
 // White boards on thin posts along the unload side.
 for(const x of [-6.9,-2.2,4.2]){for(const k of [-.55,.55])beam(root,blackS,[x+k,P,3.42],[x+k,P+3.55,3.42],.06,.06);B(root,M(0xe9ecee,.55,.05,null),x,P+3,3.42,1.55,.92,.03)}
 // Bins.
 const binM=M(0x17181a,.55,.1,null);for(const [x,z] of [[-8.6,-2.62],[-13.1,-2.6],[12.4,2.92]]){B(root,binM,x,P+.45,z,.46,.9,.46);B(root,binM,x,P+.94,z,.5,.09,.5);B(root,M(0x050506,1,0,null),x,P+.84,z+(z<0?.232:-.232),.3,.13,.006,{shadow:false});B(root,M(0xd9dcdd,.5,.1,null),x,P+.5,z+(z<0?.233:-.233),.26,.2,.005,{shadow:false})}
 // Deck boxes of gray-white resin, the lid's rim over a tapered body.
 for(const [x0,x1,z0,z1] of station.chests)chest(root,(x0+x1)/2,P,(z0+z1)/2,x1-x0,z1-z0)
 // Bollards, white with a yellow band, on round black feet.
 for(const [x,z] of station.bollards){const o=new T.Mesh(prep([cy(.042,.98,'y',x,P+.51,z,16)]),white);o.castShadow=true;root.add(o);const b=new T.Mesh(cy(.0435,.15,'y',x,P+.84,z,16),paintY);root.add(b);const f=new T.Mesh(prep([cy(.13,.03,'y',x,P+.015,z,22),cy(.06,.04,'y',x,P+.045,z,16)]),dark);root.add(f)}
 // The height stick: red below 48 inches, green above, a blue arm.
 {const {x,z}=station.height,y48=1.2192;beam(root,zinc,[x,P,z],[x,P+1.66,z],.05,.05);B(root,red,x,P+y48/2+.1,z+.028,.075,y48-.24,.014);B(root,M(0x1f9a4b,.45,.02,null),x,P+y48+.2,z+.028,.075,.4,.014);B(root,M(0x1c3fa0,.4,.05,null),x,P+y48+.018,z+.2,.05,.036,.36);B(root,dark,x,P+.01,z,.2,.02,.2)
  const t=canvasTex(96,384,(g,w,h)=>{g.fillStyle='#fff';g.font='bold 34px Arial';g.textAlign='center';g.clearRect(0,0,w,h);g.fillText('48"',w/2,60);g.save();g.translate(60,230);g.rotate(-pi/2);g.font='bold 30px Arial';g.fillText('TOO SHORT',0,0);g.restore()}),o=new T.Mesh(new T.PlaneGeometry(.075,.3),new T.MeshStandardMaterial({map:t,transparent:true,roughness:.5}));o.position.set(x,P+y48-.32,z+.036);root.add(o)}
 // Signs.
 const board=(w,h,x,y,z,a,draw,{px=520,back=true}={})=>{const t=canvasTex(Math.round(w*px),Math.round(h*px),draw);t.anisotropy=8;const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.5}));o.position.set(x+Math.sin(a)*.008,y,z+Math.cos(a)*.008);o.rotation.y=a;root.add(o);if(back)B(root,M(0x2a2c2f,.6,.1,null),x,y,z,w,h,.014).rotation.y=a;return o}
 board(.62,.86,station.sign.x-.0,P+.72,-1.42,-pi/2,(g,w,h)=>{g.fillStyle='#101013';g.fillRect(0,0,w,h);g.strokeStyle='#f0c9d2';g.lineWidth=5;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#fff';g.textAlign='center';g.font='bold 54px Arial';g.fillText('Riders',w/2,66);g.font='bold 33px Arial';['Prepare to Exit','Ride Vehicle','Once Your','Restraint Has','Been Released.'].forEach((q,i)=>g.fillText(q,w/2,112+i*44));g.beginPath();g.moveTo(w*.3,h-66);g.lineTo(w*.55,h-66);g.lineTo(w*.55,h-88);g.lineTo(w*.74,h-54);g.lineTo(w*.55,h-20);g.lineTo(w*.55,h-42);g.lineTo(w*.3,h-42);g.fill()})
 board(1.62,.54,-9.35,P+1.62,south+.12,0,(g,w,h)=>{g.fillStyle='#f0a81a';g.fillRect(0,0,w,h);g.strokeStyle='#b84a10';g.lineWidth=5;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#0c0c0e';g.beginPath();g.moveTo(26,70);g.lineTo(250,70);g.lineTo(236,170);g.lineTo(138,246);g.lineTo(40,170);g.fill();g.fillStyle='#d5202c';g.beginPath();g.arc(138,140,48,0,7);g.fill();g.fillStyle='#efe7da';g.textAlign='center';g.font='900 74px Georgia';g.fillText('DEVIL',138,168,206);g.font='bold 24px Georgia';g.fillText('JERSEY',138,92);g.fillText('COASTER',138,206);g.textAlign='center';g.fillStyle='#c4161c';g.font='900 86px Arial';g.fillText('WARNING',555,88,520);g.font='900 58px Arial';g.fillText('DO NOT CROSS',555,146,520);g.fillText('TRACK',555,196,520);g.fillStyle='#111';g.font='bold 40px Arial';g.fillText('RIDE IN MOTION',555,250,520)},{px:520})
 for(const [x,a] of [[-8.5,1],[-10.3,1]])beam(root,railD,[x,P+1.2,south+.08],[x,P+1.92,south+.08],.03,.03)
 board(.36,.46,front-.72,P+1.1,-3.36,-pi/2,(g,w,h)=>{g.fillStyle='#f4f2ee';g.fillRect(0,0,w,h);g.fillStyle='#c4161c';g.fillRect(0,0,w,54);g.fillStyle='#fff';g.textAlign='center';g.font='900 36px Arial';g.fillText('NOTICE',w/2,41);g.fillStyle='#1c1c1c';g.font='bold 20px Arial';['Remove hats, glasses','and phones. Pockets','must be empty.','Bags and bottles','go in the rack.'].forEach((q,i)=>g.fillText(q,w/2,92+i*29))})
 // Steel control cabinets off the platform's rear end, conduits below the deck.
 {const cab=(x,y,z,w,h,d)=>{B(root,M(0xb1b6b8,.4,.45,null),x,y,z,w,h,d);B(root,dark,x-w/2-.004,y+.02,z+d*.36,.012,.1,.03,{shadow:false});for(const k of [-.3,.3])B(root,zinc,x-w/2-.004,y+k*h*.9,z-d*.44,.014,.05,.03,{shadow:false})};cab(rear-.35,P+.42,2.55,.3,.86,.62);beam(root,zinc,[rear-.35,P-.5,2.35],[rear-.35,P,2.35],.05,.05);beam(root,zinc,[rear-.35,P-.5,2.75],[rear-.35,P,2.75],.05,.05)
  for(const y of [.72,.8])beam(root,zinc,[rear,P-y,2.9],[front,P-y,2.9],.035,.035,{round:true});cab(front-.4,P-1.3,2.7,.5,.9,.4)}
 // A broom, a mop bucket and the wet-floor cone behind the booth's wall.
 {const c=new T.Mesh(new T.ConeGeometry(.13,.6,14),M(0xf2b90f,.5,.02,null));c.position.set(14.9,P+.3,-3.35);root.add(c);beam(root,M(0xc79a5b,.7,.02,null),[14.5,P+.02,-3.4],[14.62,P+1.4,-3.22],.025,.025,{round:true});B(root,M(0xb3161b,.8,.02,null),14.5,P+.06,-3.42,.32,.1,.06)}
 batch(root)
 let spun=0
 function update(s,dt=0){
  // Open for whoever goes through; the latch falls in behind them.
  for(const q of trackGates){const by=o=>Math.abs((o.y??P)-P)<.4&&Math.hypot(o.x-q.x,o.z-.95)<1.15,near=!s.table.z&&(s.mayEnter?.()&&by(s.op)||s.evac&&(s.crews.some(by)||s.evac.file.some(by)));q.open+=((near?1:0)-q.open)*Math.min(1,dt*6);q.g.rotation.y=q.k*q.open*1.5}
if(s.desk.power&&s.hour>9){spun+=dt*3.2;fans.forEach((f,i)=>f.rotation.y=spun+i)}}
 return {...S,root,glow,update,railM,black,blackS,paintY,slab}
}
