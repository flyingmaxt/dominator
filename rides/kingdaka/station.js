// Ka's station in three.js: the timber hall with its raised middle roof, the
// platform between the two tracks and the ones outside them, the gates, the
// two bridges over the tracks with their stairs, porch and stone tiger, and
// what stands and hangs about.
//
// Roof, floors and bridges are the laser scan's. The front gable, its porch,
// timbers, colors, rails and banners are read off the photograph of 2005,
// which agrees with the scan to a hand's breadth. The rear gable, the roof's
// inside and the furniture are not in any picture I have: estimates.
import * as T from 'three'
import {P,LANE,ROWS,docks,ground,joints,frame,sAt} from './track.js'
import {station,stairs,rowX,UP,columns} from './layout.js'
import {prep,cy,bx,extrude} from '../../engine/along.js'
import {indoors} from '../../engine/shade.js'
import {worldMapped} from '../../engine/look.js'
import {grain} from '../eltoro/wood.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI,{front,rear,middle,inner,deck,roof,bridge}=station
// The underside of the roof at a distance from the middle line.
export const roofAt=z=>{const a=Math.abs(z),[s,y]=roof.shoulder,[l,h]=roof.lantern;return a<l-.2?h-.12+(roof.ridge-h)*(1-a/l):roof.eaves+(y-roof.eaves)*(roof.half-a)/(roof.half-s)}

export function buildStation(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd}=st,{plateG,zinc,grey,dark,concrete,white,yellow,railing,chrome,rubber}=S
 const root=new T.Group(),out=new T.Group();world.add(root,out)          // out: under the open sky
 const put=(g,m,p=root,shadow=true)=>{const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o}
 // ---- Paints and surfaces.
 const pineT=grain(canvasTex,rnd,{base:[193,156,98],dark:[132,92,48],knots:6}),pineM=new T.MeshStandardMaterial({map:pineT,roughness:.78,envMapIntensity:.6})
 const boardT=grain(canvasTex,rnd,{base:[186,146,92],dark:[122,84,46],knots:5,boards:2,edge:'rgba(60,40,22,.85)'}),boardM=worldMapped(new T.MeshStandardMaterial({map:boardT,roughness:.82,envMapIntensity:.6}),.6)
 const plankT=grain(canvasTex,rnd,{base:[150,122,88],dark:[92,70,46],knots:4,boards:2,edge:'rgba(34,24,14,.95)'}),plankM=worldMapped(new T.MeshStandardMaterial({map:plankT,roughness:.9,envMapIntensity:.5}),.36)
 const tanM=M(0xb08c58,.5,.06,null),greenT=M(0x1f5a45,.48,.12,null),roofM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(256,64,(g,w,h)=>{g.fillStyle='#2b6a50';g.fillRect(0,0,w,h);for(let i=0;i<4;i++){g.fillStyle='#4b8a6e';g.fillRect(i*64+4,0,5,h);g.fillStyle='#1b4636';g.fillRect(i*64+10,0,7,h)}},true),roughness:.45,metalness:.25}),1.6)
 const slabM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#a5a199';g.fillRect(0,0,w,h);for(let i=0;i<7000;i++){const v=rnd();g.fillStyle=v<.5?`rgba(72,68,62,${rnd()*.1})`:`rgba(224,218,208,${rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*4)}for(let i=0;i<30;i++){g.fillStyle=`rgba(66,60,52,${.02+rnd()*.06})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,10+rnd()*60,8+rnd()*40,rnd()*3,0,7);g.fill()}g.strokeStyle='rgba(70,66,60,.55)';g.lineWidth=2;g.strokeRect(0,0,w,h)},true),roughness:.88}),3)
 const blockM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#8f7d63';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=-1;x<5;x++){const v=.82+rnd()*.32,X=x*128+(y%2)*64;g.fillStyle=`rgb(${168*v|0},${144*v|0},${112*v|0})`;g.fillRect(X+3,y*64+3,122,58)}for(let i=0;i<3000;i++){g.fillStyle=`rgba(${rnd()<.5?'70,56,38':'226,206,172'},${rnd()*.14})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*5,1+rnd()*3)}},true),roughness:.95}),1.6)
 const box=(m,x0,x1,y0,y1,z0,z1,p=root)=>B(p,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0)
 const sides=[-1,1]
 // ---- Floors: concrete, a steel plate and a yellow line along every edge.
 box(slabM,rear,front,P-.26,P,-middle+.5,middle-.5)
 for(const k of sides){
  const z=(a,b)=>k>0?[a,b]:[-b,-a]
  box(slabM,rear,front,P-.26,P,...z(inner+.5,deck))
  for(const [a,b,edge] of [[middle-.5,middle,middle],[inner,inner+.5,inner]]){
   const p=new T.PlaneGeometry(front-rear,.5).rotateX(-pi/2).translate(0,P+.001,k*(a+b)/2),uv=p.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(front-rear)/.4,uv.getY(i)*1.25);put(p,plateG)
   box(zinc,rear,front,P-.26,P-.002,...z(a,b));const y=edge===middle?middle-.56:inner+.56;B(root,yellow,0,P+.003,k*y,front-rear,.008,.1,{shadow:false})
   // The pit's wall under it.
   box(dark,rear+.05,front-.05,-.25,P-.26,...z(edge===middle?middle-.2:inner+.1,edge===middle?middle-.1:inner+.2))
  }
  box(blockM,rear,front,-.4,P-.02,...z(deck-.2,deck));for(const x of [rear,front-.2])box(blockM,x,x+.2,-.4,P-.26,...z(inner+.2,deck))
  // Behind the lanes, and where they end: rails.
  railing(root,[[rear+.05,P,k*(deck-.1)],[front-.05,P,k*(deck-.1)]],{mat:tanM,post:1.9,pickets:.14});railing(root,[[front-.05,P,k*(inner+.1)],[front-.05,P,k*(deck-.1)]],{mat:tanM,post:1.8,pickets:.14});railing(root,[[rear+.05,P,k*(inner+.1)],[rear+.05,P,k*11.55]],{mat:tanM,post:1.8,pickets:.14})
  B(root,concrete,0,-.2,k*LANE,front-rear,.12,1.9)
 }
 for(const x of [rear,front-.2])box(blockM,x,x+.2,-.4,P-.26,-middle+.2,middle-.2)
 railing(root,[[rear+.05,P,-middle+.1],[rear+.05,P,middle-.1]],{mat:tanM,post:1.8,pickets:.14});railing(root,[[front-.05,P,-middle+.1],[front-.05,P,middle-.1]],{mat:tanM,post:1.8,pickets:.14})
 // ---- Gates: a lane to every row, two leaves that swing toward the train.
 const leafG=(()=>{const l=.3,bars=[];for(let i=0;i<4;i++)bars.push(cy(.011,.78,'y',.05+i*.07,.56,0,8));return prep([bx(l,.035,.03,l/2,.97,0),bx(l,.035,.03,l/2,.16,0),bx(.035,.84,.035,.018,.56,0),bx(.03,.84,.03,l-.015,.56,0),...bars])})()
 const gates=new T.InstancedMesh(leafG,greenT,docks.length*ROWS*2),gm=new T.Matrix4(),posts=[],heads=[];gates.castShadow=gates.receiveShadow=true;gates.frustumCulled=false;root.add(gates)
 const numbers=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#1d4a3a';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';for(let i=0;i<9;i++){const x=(i%3)*170+86,y=(i/3|0)*170+86;g.fillStyle='#e9c33a';g.beginPath();g.arc(x,y,66,0,7);g.fill();g.fillStyle='#1d2a22';g.font='bold 96px Arial';g.fillText(i+1,x,y+6)}})
 const numM=new T.MeshStandardMaterial({map:numbers,roughness:.6}),plates=[]
 docks.forEach(D=>{for(let r=0;r<ROWS;r++){
  const x=rowX(D,r),z=D.side*station.gate
  for(const e of sides){posts.push(bx(.06,1.12,.06,x+e*.345,P+.56,z));if(r===ROWS-1&&e<0||e>0)heads.push([x+e*.5,z])}
  const n=new T.PlaneGeometry(.2,.2);if(D.side>0)n.rotateY(pi*0);else n.rotateY(pi);const uv=n.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,((r%3)*170+20+uv.getX(i)*132)/512,1-((r/3|0)*170+20+(1-uv.getY(i))*132)/512);plates.push(n.translate(x+.43,P+1.2,z+D.side*.034))
  posts.push(bx(.24,.24,.02,x+.43,P+1.2,z+D.side*.02),bx(.03,.12,.03,x+.43,P+1.05,z))
 }})
 put(prep(posts),greenT);put(prep(plates),numM,root,false)
 for(const [x,z] of heads){const k=Math.sign(z);for(const y of [1.02,.58])beam(root,tanM,[x,P+y,z],[x,P+y,k*10.15],.045,.045,{round:true});for(const q of [z,k*10.15])beam(root,tanM,[x,P,q],[x,P+1.02,q],.05,.05,{round:true})}
 const wasGate=new Float32Array(docks.length*ROWS).fill(-1)
 function setGate(d,r,q){const D=docks[d],n=d*ROWS+r;if(Math.abs(wasGate[n]-q)<.001)return;wasGate[n]=q;const x=rowX(D,r),z=D.side*station.gate,a=q*1.45*D.side;for(const e of [0,1]){gm.makeRotationY(e?pi-a:a).setPosition(x+(e?.31:-.31),P,z);gates.setMatrixAt(2*n+e,gm)}gates.instanceMatrix.needsUpdate=true}
 // ---- The hall: round columns, timber frames every bay, boards and metal.
 const {x0,x1,half,eaves,shoulder:[sz,sy],lantern:[lz,ly],ridge}=roof
 const post=(x,z,y0,y1,r=.13)=>{const o=put(cy(r,y1-y0,'y',x,(y0+y1)/2,z,20),tanM);put(cy(r*1.5,.05,'y',x,y0+.03,z,20),tanM);return o}
 const timber=(a,b,w=.14,h=.32)=>beam(root,pineM,a,b,w,h)
 for(const k of sides){
  // Lower roof: boards below, metal on top.
  const n=V(0,half-sz,(sy-eaves)*k).normalize(),L=Math.hypot(half+.35-sz,(sy-eaves)*(half+.35-sz)/(half-sz)),mid=V(0,(sy+eaves-.35*(sy-eaves)/(half-sz))/2,k*(sz+half+.35)/2),ang=Math.atan2(sy-eaves,half-sz)*k
  for(const [m,h,d] of [[boardM,.05,.03],[roofM,.02,.09]]){const o=new T.Mesh(new T.BoxGeometry(23.6,h,L),m);o.position.copy(mid).addScaledVector(n,d+.16);o.position.x=-.4;o.rotation.x=ang;o.castShadow=o.receiveShadow=true;(m===roofM?out:root).add(o)}
  B(out,greenT,-.4,eaves-.02,k*(half+.36),23.7,.26,.05);for(const x of [-12.2,11.4]){const a=V(x,sy+.24,k*sz),b=V(x,eaves+.09,k*(half+.35));beam(out,greenT,a,b,.05,.28)}
  // Its rafters stand on the columns and a beam along the eaves.
  for(const x of columns.x){timber([x,sy-.02,k*(sz-.7)],[x,eaves-.04,k*(half+.2)]);post(x,k*columns.outside,P,roofAt(10)-.34);post(x,k*columns.inside,P,ly-.45);timber([x,roofAt(10)-.75,k*10],[x,roofAt(8.6)-.24,k*8.6],.1,.18)}
  for(const z of [columns.outside-.02])timber([-12.6,roofAt(z)-.34,k*z],[12.5,roofAt(z)-.34,k*z],.14,.3)
  for(const z of [5.4,6.6,7.8,9])beam(root,pineM,[-12.4,roofAt(z)+.02,k*z],[11.6,roofAt(z)+.02,k*z],.07,.16)
  // The raised middle.
  const u=V(0,lz,(ridge-ly)*k).normalize(),W=Math.hypot(lz+.35,(ridge-ly)*(lz+.35)/lz),c=V(0,(ridge+ly-.35*(ridge-ly)/lz)/2,k*(lz+.35)/2),tilt=Math.atan2(ridge-ly,lz)*k
  for(const [m,h,d] of [[boardM,.05,.02],[roofM,.02,.08]]){const o=new T.Mesh(new T.BoxGeometry(x1-x0,h,W),m);o.position.copy(c).addScaledVector(u,d);o.position.x=(x0+x1)/2;o.rotation.x=tilt;o.castShadow=o.receiveShadow=true;(m===roofM?out:root).add(o)}
  B(out,greenT,(x0+x1)/2,ly-.13,k*(lz+.36),x1-x0+.06,.26,.05);for(const x of [x0,x1])beam(out,greenT,[x,ridge+.07,0],[x,ly-.02,k*(lz+.35)],.05,.3)
  timber([x0+.3,ly-.34,k*columns.inside],[x1-.3,ly-.34,k*columns.inside],.16,.32);timber([-12.4,sy-.18,k*columns.inside],[11.8,sy-.18,k*columns.inside],.14,.28)
  for(const z of [1.2,2.5])beam(root,pineM,[x0+.2,roofAt(z)-.02,k*z],[x1-.2,roofAt(z)-.02,k*z],.07,.16)
 }
 put(bx(x1-x0+.1,.1,.5,(x0+x1)/2,ridge+.12,0),greenT,out)
 // The frames of the raised middle, timbers fanned out from the middle of
 // their tie as in the gable; the gables' own stand further out.
 for(const x of [...columns.x,x0+2.1,x1-1.5]){
  const g=x<-13||x>13
  for(const k of sides){timber([x,ridge-.2,0],[x,ly-.27,k*(lz+.1)],.14,.3);if(g){post(x,k*columns.inside,UP,ly-.45);for(const y of [ly-.36,ly-.95])beam(root,pineM,[x+Math.sign(x)*.5,y,k*columns.inside],[x-Math.sign(x)*.1,y,k*columns.inside],.12,.2)}}
  timber([x,ly-1.32,-lz-.5],[x,ly-1.32,lz+.5],.13,.3);timber([x,ly-1.2,0],[x,ridge-.35,0],.13,.2)
  for(const k of sides)for(const q of [1.15,2.2,3.25])timber([x,ly-1.2,k*.35],[x,roofAt(q)-.25,k*q],.1,.2)
 }
 // ---- The bridges and their stairs.
 const floor=(b)=>{box(plankM,b.x0,b.x1,UP-.05,UP,b.z0,b.z1);for(const x of [b.x0+.06,(b.x0+b.x1)/2,b.x1-.06])box(greenT,x-.05,x+.05,UP-.27,UP-.05,b.z0,b.z1)}
 floor(bridge.front);floor(bridge.rear);floor(station.landing)
 const rail=(pts,o={})=>railing(out,pts,{mat:tanM,post:1.75,pickets:.13,...o}),f=bridge.front,r=bridge.rear,l=station.landing
 rail([[f.x1-.05,UP,f.z0],[f.x1-.05,UP,12.05]]);rail([[f.x1-.05,UP,14.35],[f.x1-.05,UP,f.z1],[f.x0+.05,UP,f.z1],[f.x0+.05,UP,3.35]]);rail([[f.x0+.05,UP,-3.8],[f.x0+.05,UP,f.z0],[f.x1-.05,UP,f.z0]])
 rail([[r.x0+.05,UP,r.z0],[r.x0+.05,UP,10.45]]);rail([[r.x0+.05,UP,12.75],[r.x0+.05,UP,r.z1],[r.x1-.05,UP,r.z1-.02]]);rail([[r.x1-.05,UP,11.55],[r.x1-.05,UP,-11.55]]);rail([[r.x0+.05,UP,r.z0],[r.x1-.05,UP,r.z0+.02]])
 rail([[l.x0,UP,l.z1-.04],[l.x1,UP,l.z1-.04]]);rail([[l.x0+.02,UP,l.z0+.02],[l.x0+.02,UP,.92]],{pickets:0})
 for(const [b,zs] of [[f,[-8.2,-1.9,1.9,8.3,14.2]],[r,[-13,-8.3,-1.8,1.8,8.3,13]]])for(const x of [b.x0+.12,b.x1-.12])for(const z of zs){const g=ground(x,z);post(x,z,g,UP-.27,.1);B(root,concrete,x,g,z,.6,.3,.6)}
 for(const z of zsOf(l))post(l.x0+.1,z,P,UP-.27,.08)
 for(const [k,q] of Object.entries(stairs)){
  const s=[],nose=[],at=(u,v,y)=>[q.foot[0]+q.ux*u+q.uz*v,y,q.foot[1]+q.uz*u-q.ux*v],a=Math.atan2(-q.uz,q.ux),p=k==='out'?root:out
  for(let i=0;i<q.n;i++){const [x,y,z]=at((i+.5)*q.g,0,q.foot[2]+(i+1)*q.h);s.push(bx(q.g+.02,.045,q.w).rotateY(a).translate(x,y-.0225,z));const [nx,,nz]=at(i*q.g+.025,0,0);nose.push(bx(.05,.012,q.w).rotateY(a).translate(nx,y+.002,nz));if(i)s.push(bx(.02,q.h,q.w-.02).rotateY(a).translate(...at(i*q.g+.02,0,y-q.h/2-.02)))}
  put(prep(s),plankM,p);put(prep(nose),yellow,p,false)
  for(const e of sides){const v=e*(q.w/2+.03);beam(p,greenT,at(0,v,q.foot[2]+.02),at(q.l,v,q.top[2]-.12),.06,.3);railing(p,[at(0,v,q.foot[2]+.08),at(q.l,v,q.top[2]+.04)],{mat:tanM,post:1.7,pickets:.13,h:1.02})}
  if(q.top[2]-q.foot[2]>3.4)for(const e of sides){const m=at(q.l*.55,e*(q.w/2-.1),0);post(m[0],m[2],ground(m[0],m[2]),q.foot[2]+(q.top[2]-q.foot[2])*.55-.25,.08)}
 }
 function zsOf(q){return [q.z0+.12,q.z1-.12]}
 // ---- The porch before the gable, the stone with the tiger on it, banners.
 {
  const y=7.12,x=15.75;box(greenT,14.2,17.15,y,y+.2,-2.8,2.8,out);box(boardM,14.25,17.1,y-.05,y,-2.75,2.75)
  for(const q of [15.2,17.3-.35])timber([q,y-.22,-3],[q,y-.22,3],.12,.28);for(const z of [-2.45,-.95,2.25])for(const q of [15.15,16.95])box(tanM,q-.07,q+.07,UP,y-.34,z-.07,z+.07)
  for(const z of [-1.1,.62])box(pineM,17.02,17.06,y-.42,y-.05,z-.42,z+.42)
  const stoneM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(512,512,(g,w,h)=>{g.fillStyle='#a58a68';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=`rgba(${rnd()<.5?'84,64,42':'222,200,164'},${rnd()*.16})`;g.beginPath();g.arc(rnd()*w,rnd()*h,1+rnd()*5,0,7);g.fill()}for(let i=0;i<30;i++){g.strokeStyle=`rgba(70,52,34,${.2+rnd()*.3})`;g.lineWidth=1+rnd()*2;g.beginPath();let a=rnd()*w,b=rnd()*h;g.moveTo(a,b);for(let k=0;k<6;k++)g.lineTo(a+=(rnd()-.5)*50,b+=rnd()*30);g.stroke()}},true),roughness:.95}),1.4)
  const stones=[],q=16.35,o=y+.2
  // Courses stepping in toward the top; the middle set back for the head.
  for(const [w,h0,h1] of [[1.34,0,.62],[1.24,.62,1.04],[1.06,1.04,1.42],[.76,1.42,1.9]]){let z=-w;while(z<w-.05){const d=Math.min(w-z,.32+rnd()*.38),c=z+d/2,deep=Math.abs(c)<.52&&h0<1.4?-.16:rnd()*.07;stones.push(new T.BoxGeometry(.4,h1-h0-.012,d-.012).translate(q+deep,o+(h0+h1)/2,c));z+=d}}
  put(prep(stones),stoneM,out)
  // The tiger: brow, muzzle, ears, a ruff of ridges, a shoulder behind.
  const ball=(x,y,z,a,b,c,s=16)=>new T.SphereGeometry(1,s,s*.7|0).scale(a,b,c).translate(q+x,o+y,z),t=[ball(.26,1.12,0,.24,.27,.23),ball(.43,.96,0,.2,.13,.13),ball(.52,.93,0,.1,.06,.075),ball(.3,.83,0,.17,.09,.1),ball(.2,1.02,.33,.24,.32,.2),ball(.2,.98,-.24,.2,.27,.12)]
  for(const k of sides){t.push(ball(.22,1.37,k*.17,.06,.09,.075,10),ball(.44,1.13,k*.085,.05,.032,.045,10));for(let i=0;i<7;i++){const a=-.9+i*.36;t.push(ball(.18,1.05+Math.sin(a)*.27,k*(.19+Math.cos(a)*.08),.14,.035,.12,8))}}
  put(prep(t),stoneM,out)
  const nameM=new T.MeshStandardMaterial({map:canvasTex(1024,256,(g,w,h)=>{g.fillStyle='#6d5337';g.fillRect(0,0,w,h);for(let i=0;i<1800;i++){g.fillStyle=`rgba(${rnd()<.5?'50,36,22':'160,134,98'},${rnd()*.2})`;g.fillRect(rnd()*w,rnd()*h,3,3)}g.font='italic 900 170px "Trebuchet MS",Impact,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#2b1d10';g.fillText('kingda ka',w/2+6,h/2+8);g.fillStyle='#e0cda2';g.fillText('kingda ka',w/2,h/2)}),roughness:.9})
  put(new T.PlaneGeometry(1.24,.32).rotateY(pi/2).translate(q+.29,o+.26,0),nameM,out,false);box(stoneM,q+.1,q+.28,o+.08,o+.44,-.66,.66,out)
  const flag=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.85,map:canvasTex(256,640,(g,w,h)=>{g.fillStyle='#5b1220';g.fillRect(0,0,w,h);g.fillStyle='#c79a24';for(const y of [10,h-34])g.fillRect(0,y,w,24);g.fillStyle='#1c4a38';g.fillRect(0,h-70,w,30);g.save();g.translate(w/2,h*.42);g.fillStyle='#d7a92c';g.beginPath();for(let i=0;i<22;i++){const a=i/22*2*pi,r=i%2?104:78;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.fillStyle='#b32a20';g.beginPath();g.arc(0,0,60,0,7);g.fill();g.fillStyle='#e9c24a';g.beginPath();g.ellipse(-4,-14,26,30,0,0,7);g.ellipse(10,40,24,46,.3,0,7);g.fill();for(const [x,y,a] of [[34,10,.6],[-30,34,-.7],[36,58,.2],[-26,78,.1]]){g.save();g.translate(x,y);g.rotate(a);g.fillRect(-8,-34,16,68);g.restore()}g.restore()})})
  for(const [x,z] of [[15.05,3.12],[11.3,-4.75]]){put(new T.PlaneGeometry(.95,2.4).rotateY(pi/2).translate(x,5.4,z),flag);put(cy(.025,1.1,'z',x,6.62,z,10),dark)}
 }
 // ---- What hangs and stands about.
 const glow=new T.MeshStandardMaterial({color:0xfff2d8,emissive:0xffe9c0,emissiveIntensity:1.1,roughness:.5})
 for(const x of [-9.2,-3.1,2.9,8.9])for(const z of [-7.2,0,7.2]){const y=z?roofAt(7.2)-.5:7.5;beam(root,dark,[x,y+.1,z],[x,z?roofAt(7.2):ridge-.6,z],.02,.02,{shadow:false});put(cy(.11,.26,'y',x,y+.14,z,16),grey);put(new T.CylinderGeometry(.12,.27,.24,20,1,true).translate(x,y-.06,z),grey);put(cy(.24,.02,'y',x,y-.17,z,20),glow,root,false)}
 for(const x of [-6.1,5.95])for(const k of sides){const y=4.35,z=k*(columns.inside-.22);put(prep([bx(.3,.2,.02,x,y,z-k*.16),extrude([[-.16,-.12],[.16,-.12],[.1,.08],[-.1,.08]],.18).translate(x,y,z-k*.16-(k>0?0:.18))]),dark)}
 // Bins for loose articles down the middle, clear of the ways out.
 for(const x of [-9.6,-1.5]){for(const y of [.05,.48,.9,1.32])B(root,pineM,x,P+y,-.2,2.4,.035,.46);for(let i=0;i<=5;i++)B(root,pineM,x-1.2+i*.48,P+.68,-.2,.035,1.3,.46);B(root,pineM,x,P+.68,-.2,2.36,1.28,.03)}
 const sign=(w,h,lines,{bg='#f2f0e6',ink='#1a1c1e',head=null}={})=>new T.MeshStandardMaterial({roughness:.6,map:canvasTex(512,512*h/w|0,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);let y=0;if(head){g.fillStyle=head[1];g.fillRect(0,0,W,H*.24);g.fillStyle='#fff';g.font=`bold ${H*.13|0}px Arial`;g.textAlign='center';g.fillText(head[0],W/2,H*.17);y=H*.24}g.fillStyle=ink;g.textAlign='center';const s=(H-y)/(lines.length+.6);g.font=`bold ${Math.min(s*.62,W/11)|0}px Arial`;lines.forEach((t,i)=>g.fillText(t,W/2,y+s*(i+1)))})})
 const boardsAt=(x,y,z,w,h,ry,m)=>{const o=put(new T.PlaneGeometry(w,h).rotateY(ry).translate(x,y,z),m,root,false);put(new T.BoxGeometry(w+.04,h+.04,.02).rotateY(ry).translate(x-Math.sin(ry)*.013,y,z-Math.cos(ry)*.013),dark);return o}
 const rules=sign(.9,1.1,['RIDERS MUST BE','54 INCHES TALL','','NO LOOSE ARTICLES','NO PHONES · NO CAMERAS','HEAD BACK, HOLD ON'],{head:['KINGDA KA','#1d5a45']}),yel=sign(.9,.4,['STAND BEHIND','YELLOW LINE'],{bg:'#edc21c'})
 for(const k of sides){for(const x of [-6.1,5.95])boardsAt(x,P+2.15,k*(columns.outside+.16),.72,.88,k>0?0:pi,rules);for(const x of [-.08])boardsAt(x,P+2.3,k*(columns.outside+.16),.8,.36,k>0?0:pi,yel)}
 boardsAt(stairs.out.foot[0]+.2,P+2.35,3.24,.8,.3,-pi/2,sign(.8,.3,['EXIT  ▲'],{bg:'#1d5a45',ink:'#fff'}))
 for(const [x,z] of [[-11.9,0],[11.95,-4.2]]){put(cy(.075,.46,'y',x,P+1.0,z,16),M(0xc0171c,.35,.1,null));put(cy(.02,.07,'y',x,P+1.27,z,8),dark)}
 for(const [x,z] of [[-12,11.1],[-12,-11.1]]){const y=P;put(cy(.24,.9,'y',x,y+.45,z,20,.22),greenT);put(new T.SphereGeometry(.24,18,8,0,2*pi,0,pi/2).translate(x,y+.9,z),greenT)}
 // Four big fans up in the frames.
 const fans=[];for(const x of [-9.1,8.9])for(const k of sides){const g=new T.Group();g.position.set(x,5.6,k*7.9);g.rotation.y=k>0?pi:0;root.add(g);put(new T.TorusGeometry(.42,.02,8,30),dark,g);for(let i=0;i<8;i++){const a=i/8*pi;beam(g,dark,[Math.cos(a)*.42,Math.sin(a)*.42,.09],[-Math.cos(a)*.42,-Math.sin(a)*.42,.09],.008,.008,{shadow:false})}put(cy(.1,.2,'z',0,0,-.14,16),grey,g);const w=new T.Group();g.add(w);for(let i=0;i<4;i++){const b=new T.BoxGeometry(.36,.15,.012).translate(.2,0,0).applyMatrix4(new T.Matrix4().makeRotationX(.5));put(b.rotateZ(i*pi/2),zinc,w)}beam(g,dark,[0,.42,-.05],[0,roofAt(7.9)-5.7,-.05],.03,.03);fans.push(w)}
 batch(out);const keep=fans.map(f=>f.parent);for(const g of keep)g.removeFromParent();batch(root);for(const g of keep){root.add(g)}
 const {shade}=indoors([roofM,glow]);shade(root,.36,.24)
 for(let d=0;d<4;d++)for(let r=0;r<ROWS;r++)setGate(d,r,0)
 function update(s,dt=0){
  for(const D of s.docks)for(let r=0;r<ROWS;r++)setGate(D.i,r,D.gatePos[r])
  if(dt)for(const w of fans)w.rotation.z+=dt*14
 }
 return {root,out,update,glow,roofM,pineM,boardM,tanM,greenT,plankM,put,sign}
}
