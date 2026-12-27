// Superman's station in three.js: the gray hall with its raised middle, white
// ribbed gables, barrel skylight and shields, the platform either side of the
// pit, piers, steel columns, fences and loading gates, the booth's shell, the
// stairs and the exit ramp. The floor is in floor.js, the machine that lifts
// the seats in sam.js, the booth's inside in booth.js.
//
// Plan and roof are the laser scan's (HANDOFF.md). The front, the sides, the
// colors and what stands about are read off the player's off-ride and
// front-row videos and a photo of the front from its first years; the rear
// gable, the inside of the roof and the rails between the lanes are seen in
// passing at best and are estimates (REALISM.md).
import * as T from 'three'
import {P,CARS,rowX,ground} from './track.js'
import {station} from './platform.js'
import {stairs,ramps,mid} from './stairs.js'
import {room} from './power.js'
import {steel} from './steel.js'
import {shield} from './shield.js'
import {makeFloor} from './floor.js'
import {makeSam} from './sam.js'
import {prep,cy,extrude,bx} from '../../engine/along.js'
import {indoors} from '../../engine/shade.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI,{front,rear,edge,band,columns,columnZ,fence}=station
// The hall: outer faces of its sides; heights of eaves, of the lower roof
// where it meets the raised middle, of that at its sides and ridge, and of
// the skylight; half widths of the last two.
export const hall={zl:8.2,ze:-8,eave:8.3,join:10.1,up:12.2,ridge:12.85,top:14.5,rise:3,barrel:1.2,nose:front+.22}
// The underside of the lower roof at z.
export const roofAt=z=>{const a=Math.abs(z),o=z>0?hall.zl:-hall.ze;return a<hall.rise?hall.up+(hall.ridge-hall.up)*Math.min(1,(hall.rise-a)/(hall.rise-hall.barrel)):hall.eave+(hall.join-hall.eave)*Math.max(0,(o-a)/(o-hall.rise))}
// The booth's glass: from sill to head all round.
export const glass={sill:P+.95,head:P+2.42}

export function buildStation(world,st){
 const S=steel(st),{M,B,beam,canvasTex,batch,link,rnd,blueM,blueS,blueD,zinc,grey,dark,white,concrete,yellow,redS,redD,gableM,roofM,plateG,alu}=S
 const root=new T.Group(),out=new T.Group();world.add(root,out)     // out: what stands in the open
 const {booth}=station,{nose}=hall
 // ---- Paints and surfaces.
 const stuccoTex=(base,n=5200)=>canvasTex(512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<n;i++){const v=rnd();g.fillStyle=v<.5?`rgba(60,70,74,${rnd()*.12})`:`rgba(236,240,236,${rnd()*.13})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*4)}for(let i=0;i<14;i++){const x=rnd()*w,q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'rgba(70,74,70,0)');q.addColorStop(rnd()*.5+.2,`rgba(70,74,70,${.03+rnd()*.05})`);q.addColorStop(1,'rgba(70,74,70,0)');g.fillStyle=q;g.fillRect(x,0,8+rnd()*40,h)}},true)
 const stucco=new T.MeshStandardMaterial({map:stuccoTex('#98a3a2'),roughness:.93}),stuccoS=new T.MeshStandardMaterial({color:0x98a3a2,roughness:.93}),cream=new T.MeshStandardMaterial({map:stuccoTex('#c3c3b4'),roughness:.93})
 const slabTex=canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#a29f98';g.fillRect(0,0,w,h);for(let i=0;i<14000;i++){const v=rnd();g.fillStyle=v<.5?`rgba(70,66,60,${rnd()*.1})`:`rgba(222,216,206,${rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*4)}for(let i=0;i<46;i++){g.fillStyle=`rgba(64,58,52,${.02+rnd()*.06})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,14+rnd()*110,8+rnd()*46,rnd()*3,0,7);g.fill()}for(let i=0;i<90;i++){g.fillStyle=`rgba(34,32,30,${.12+rnd()*.2})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,2+rnd()*4,2+rnd()*3,0,0,7);g.fill()}g.strokeStyle='rgba(60,56,52,.5)';g.lineWidth=2;g.strokeRect(0,0,w,h)},true)
 const slabM=new T.MeshStandardMaterial({map:slabTex,roughness:.86})
 const curbTex=canvasTex(1024,128,(g,w,h)=>{g.fillStyle='#d79f13';g.fillRect(0,0,w,h);for(let i=0;i<420;i++){const v=rnd();g.fillStyle=v<.55?`rgba(132,92,30,${rnd()*.2})`:`rgba(240,196,60,${rnd()*.22})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,4+rnd()*50,2+rnd()*9,(rnd()-.5)*.3,0,7);g.fill()}for(let i=0;i<500;i++){g.fillStyle=`rgba(92,76,60,${rnd()*.4})`;g.fillRect(rnd()*w,h-rnd()*rnd()*h,1+rnd()*14,1+rnd()*4)}for(let i=0;i<14;i++){g.fillStyle=`rgba(118,60,26,${.2+rnd()*.35})`;const x=rnd()*w;g.fillRect(x,rnd()*h*.5,3+rnd()*8,h)}},true)
 const curbM=new T.MeshStandardMaterial({map:curbTex,roughness:.7})
 const navy=S.paint(0x2a3850,{roughness:.5},{seed:3,amount:.04,grime:[.34,.36,.38]}),navyS=M(0x2a3850,.5,.12,null),rail=M(0x2f4680,.45,.15,null),bandM=M(0x3a609c,.55,.08,null),deckM=new T.MeshStandardMaterial({map:canvasTex(256,64,(g,w,h)=>{g.fillStyle='#23262a';g.fillRect(0,0,w,h);for(let i=0;i<8;i++){g.fillStyle='#14171a';g.fillRect(i*32,0,11,h);g.fillStyle='#343940';g.fillRect(i*32+12,0,3,h)}},true),roughness:.8,metalness:.1}),silver=M(0xb7bbbd,.4,.65,null),trim=M(0xe6e8e7,.42,.15,null)
 const worldUV=(g,k)=>{const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++)Math.abs(n.getY(i))>.6?uv.setXY(i,p.getX(i)/k,p.getZ(i)/k):Math.abs(n.getX(i))>.6?uv.setXY(i,p.getZ(i)/k,p.getY(i)/k):uv.setXY(i,p.getX(i)/k,p.getY(i)/k);return g}
 const put=(g,m,p=root,shadow=true)=>{const o=new T.Mesh(g,m);o.castShadow=shadow;o.receiveShadow=true;p.add(o);return o}
 const block=(list,m,k,p=root)=>put(worldUV(prep(list.map(([x0,x1,y0,y1,z0,z1])=>new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))),k),m,p)
 // A flat shape in the plane across the track, [z,y], d thick from x on.
 const across=(pts,x,d,m,k,holes=[])=>{const s=new T.Shape(pts.map(([z,y])=>new T.Vector2(-z,y)));for(const h of holes)s.holes.push(new T.Path(h.map(([z,y])=>new T.Vector2(-z,y))));return put(worldUV(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}).rotateY(pi/2).translate(x,0,0),k),m)}
 const sides=[[1,hall.zl],[-1,hall.ze]]              // load, exit

 // ---- The platform: concrete either side of the pit; along the pit a curb
 // with its face and its top painted yellow, .3 m high from the floor's lower
 // place, steel plates at its front ends.
 const [b0,b1]=band
 block([[rear,nose,P-.3,P,b1,hall.zl-.2],[rear,nose,P-.3,P,hall.ze+.2,-b1]],slabM,3)
 for(const k of [-1,1]){
  const l=front-rear,face=new T.PlaneGeometry(l,.34),top=new T.PlaneGeometry(l,b1-b0),stretch=(g,u,v)=>{const a=g.attributes.uv;for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*u,a.getY(i)*v)}
  stretch(face,l/2.6,1);stretch(top,l/2.6,.8);put(face.rotateY(k>0?pi:0).translate((front+rear)/2,P-.17,k*(b0-.001)),curbM,root,false);put(top.rotateX(-pi/2).translate((front+rear)/2,P+.002,k*(b0+b1)/2),curbM,root,false)
  block([[rear,front,P-.36,P,...(k>0?[b0,b1]:[-b1,-b0])]],curbM,1.4)
  for(let x=rear+2.1;x<front-1;x+=3.05)B(root,dark,x,P-.17,k*(b0-.002),.022,.32,.003,{shadow:false})
  B(root,S.rust,front-.35,P-.13,k*(b0-.006),.34,.26,.012);B(root,curbM,front+.01,P-.17,k*(b0+b1)/2,.02,.34,b1-b0)
 }
 // Under the pit: walls painted dark, a slab on the ground.
 for(const k of [-1,1])B(root,dark,(front+rear)/2,(P-.36)/2,k*(b0+.18),front-rear,P-.36,.16)
 B(root,concrete,(front+rear)/2,.02,0,front-rear+.6,.1,4.4)

 // ---- Walls below the platform. The painted ones: a light V from the upper
 // corners down to the middle on dark blue-gray, a pale base.
 const wallTex=canvasTex(1024,820,(g,w,h)=>{
  g.fillStyle='#4a5d6b';g.fillRect(0,0,w,h);const base=h*.845
  g.fillStyle='#8fa5a6';g.beginPath();g.moveTo(0,0);g.lineTo(w,0);g.lineTo(w/2,base-6);g.closePath();g.fill()
  g.fillStyle='#a8b5b1';g.fillRect(0,base,w,h*.035);g.fillStyle='#46515a';g.fillRect(0,base+h*.035,w,h)
  for(let i=0;i<7000;i++){g.fillStyle=rnd()<.5?`rgba(30,40,46,${rnd()*.09})`:`rgba(230,238,236,${rnd()*.07})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*4,1+rnd()*4)}
  for(let i=0;i<40;i++){const x=rnd()*w,q=g.createLinearGradient(0,0,0,h*.6);q.addColorStop(0,`rgba(84,82,66,${rnd()*.18})`);q.addColorStop(1,'rgba(84,82,66,0)');g.fillStyle=q;g.fillRect(x,0,4+rnd()*26,h*.6)}
 }),wallM=new T.MeshStandardMaterial({map:wallTex,roughness:.92})
 const top=P-.24,low=-.1,painted=(w,x,y,z,turn,p=root)=>{const o=put(new T.PlaneGeometry(w,top-low),wallM,p,false);o.position.set(x,y,z);o.rotation.y=turn;return o},my=(top+low)/2
 // Fronts, front and rear: from the pit's corner to the outer pier. The load
 // side's front wall has the electrical room's door.
 const rw=room.wall,door=room.door,dh=2.12
 for(const [k,o] of sides){
  const a=k*2.36,b=o-k*.2,z0=Math.min(a,b),z1=Math.max(a,b)
  if(k>0){
   block([[rw,rw+.14,low,top,z0,door.z0],[rw,rw+.14,low,top,door.z1,z1],[rw,rw+.14,dh,top,door.z0,door.z1]],stucco,2.4)
   const uvs=(g,x0,x1,y0,y1)=>{const u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,x0+(x1-x0)*u.getX(i),y0+(y1-y0)*u.getY(i));return g},W=z1-z0,H=top-low
   for(const [c,d,y0,y1] of [[z0,door.z0,low,top],[door.z1,z1,low,top],[door.z0,door.z1,dh,top]]){const m=put(uvs(new T.PlaneGeometry(d-c,y1-y0),(z1-d)/W,(z1-c)/W,(y0-low)/H,(y1-low)/H),wallM,out,false);m.position.set(rw+.143,(y0+y1)/2,(c+d)/2);m.rotation.y=pi/2}
  }else{block([[rw,rw+.14,low,top,z0,z1]],stucco,2.4);painted(z1-z0,rw+.143,my,(z0+z1)/2,pi/2,out)}
  block([[rear+.1,rear+.24,low,top,z0,z1]],stucco,2.4);painted(z1-z0,rear+.097,my,(z0+z1)/2,-pi/2,out)
 }
 // Under the track, set back, a blue beam across it.
 block([[10.1,10.24,low,P-.5,-2.4,2.4]],stucco,2.4);painted(4.8,10.243,my,0,pi/2,out).scale.y=.94;beam(root,blueM,[nose+.12,2.95,-2.5],[nose+.12,2.95,2.5],.2,.36)
 // Along the sides, between the piers.
 const pw=.9,bays=columns.slice(1).map((x,i)=>[columns[i]+pw/2-.05,x-pw/2+.05]);bays[0][0]=columns[0]+pw-.15;bays.at(-1)[1]=nose-pw+.05
 for(const [k,o] of sides)for(const [a,b] of bays){const z=o-k*.16;block([[a,b,low,top,...(k>0?[z-.14,z]:[z,z+.14])]],stucco,2.4);painted(b-a,(a+b)/2,my,z+k*.003,k>0?0:pi,out)}
 // The blue band at the platform's edge, all round.
 for(const [k,o] of sides){B(out,bandM,(rear+nose)/2,P-.12,o-k*.06,nose-rear,.24,.16);for(const x of [nose-.02,rear])B(out,bandM,x,P-.12,(o+k*2.4)/2,.16,.24,Math.abs(o)-2.4)}
 // Shields: two on the front, one on the load side.
 const big=shield(st),sign=(w,x,y,z,turn,tip=0)=>{const g=big(w);g.position.set(x,y,z);g.rotation.set(0,turn,0);if(tip)g.rotateX(tip);out.add(g);return g}
 sign(1.75,rw+.16,3.02,-5.1,pi/2);sign(1.75,rw+.16,3.02,5.1,pi/2);sign(1.75,(bays[2][0]+bays[2][1])/2,2.6,hall.zl-.15,0)

 // ---- Piers of gray stucco: along the sides at every second row, at the
 // corners, and beside the track at the front; a pedestal with a raised panel
 // and a cap band at rail height.
 const pier=(x0,x1,z0,z1,h,faces)=>{
  const mx=(x0+x1)/2,mz=(z0+z1)/2,w=x1-x0,d=z1-z0;block([[x0,x1,low,h,z0,z1]],stucco,2.4)
  block([[x0-.035,x1+.035,P-.02,P+1.12,z0-.035,z1+.035]],stucco,2.4);B(root,stuccoS,mx,P+1.17,mz,w+.17,.1,d+.17);B(root,stuccoS,mx,P+1.1,mz,w+.1,.05,d+.1)
  for(const [nx,nz] of faces){const u=nx?d:w;for(const [m,s,t] of [[stuccoS,.62,.02]])B(root,m,mx+nx*(w/2+.035+t/2),P+.55,mz+nz*(d/2+.035+t/2),nx?t:u*s,.72,nx?u*s:t)}
 }
 for(const [k,o] of sides)columns.forEach((x,i)=>{
  const c=i===0?[rear,rear+pw]:i===columns.length-1?[nose-pw,nose]:[x-pw/2,x+pw/2],q=k>0?[o-.36,o]:[o,o+.44]
  // At the corners as deep as wide, but clear of the ways along the edge.
  pier(...c,...q,hall.eave-.3,[[0,k],...(i===0?[[-1,0]]:i===columns.length-1?[[1,0]]:[])])
 })
 for(const [k,x0] of [[1,front-.5],[-1,booth.x1+.02]])pier(x0,nose,...(k>0?[2.36,3.26]:[-3.26,-2.36]),8.75,[[1,0]])
 for(const k of [-1,1])pier(rear-.02,rear+.42,...(k>0?[2.42,3.3]:[-3.3,-2.42]),8.75,[[-1,0]])

 // ---- Steel: navy columns along both sides of the train, I-beams on them.
 const col=(x,z,y0,y1,w=.3)=>{B(root,navy,x,(y0+y1)/2,z,w,y1-y0,w);B(root,navyS,x,y0+.012,z,w+.16,.024,w+.16);for(const a of [-1,1])for(const b of [-1,1])B(root,zinc,x+a*(w/2+.045),y0+.035,z+b*(w/2+.045),.026,.03,.026,{shadow:false})}
 const ib=(a,b,h=.36,w=.2,m=navyS)=>{const A=V(...a),D=V(...b);beam(root,m,A,D,.03,h-.03).name='';for(const s of [-1,1]){const y=s*(h/2-.012);beam(root,m,A.clone().setY(A.y+y),D.clone().setY(D.y+y),Math.abs(A.x-D.x)>.1?.024:w,Math.abs(A.x-D.x)>.1?w:.024)}}
 const inner=columns.map((x,i)=>i===0?rear+.62:i===columns.length-1?nose-.78:x)
 columns.forEach((x,i)=>{
  if(i&&i<columns.length-1)for(const k of [-1,1])col(x,k*columnZ,P,hall.up-.35)
  for(const [k,o] of sides)ib([inner[i],roofAt(3.1)-.32,k*2.7],[inner[i],roofAt(o-k*.3)-.22,o-k*.3],.34,.2)
  for(const k of [-1,1])ib([inner[i],hall.up-.32,k*2.9],[inner[i],hall.ridge-.3,k*1.1],.3,.18);ib([inner[i],hall.ridge-.3,-1.2],[inner[i],hall.ridge-.3,1.2],.3,.18)
 })
 for(const k of [-1,1]){ib([rear+.2,hall.join-.55,k*columnZ],[nose-.2,hall.join-.55,k*columnZ],.4,.2);ib([rear+.2,hall.up-.5,k*columnZ],[nose-.2,hall.up-.5,k*columnZ],.36,.2)}
 // The blue frame in the front opening, down to the ground, a white conduit
 // up one of its legs.
 for(const k of [-1,1]){const z=k*2.53,x=nose+.17;B(root,blueM,x,(low+8.86)/2,z,.05,8.86-low,.26);for(const s of [-1,1])B(root,blueM,x+s*.14,(low+8.86)/2,z,.03,8.86-low,.3);B(root,concrete,x,.08,z,.7,.3,.7)}
 for(const s of [-1,1])B(root,blueM,nose+.17,8.7+s*.15,0,.3,.03,5.3);B(root,blueM,nose+.17,8.7,0,.04,.3,5.3)
 beam(root,white,[nose+.36,3.3,-2.72],[nose+.36,8.6,-2.72],.035,.035,{round:true})

 // ---- Roofs: lower ones either side, the raised middle, dark ribbed deck
 // underneath, navy sheet on top and along the edges.
 const X0=rear-.1,X1=nose+.1,slab=(q,m,lift,t)=>{const s=new T.Shape([...q.map(([z,y])=>new T.Vector2(-z,y+lift)),...[...q].reverse().map(([z,y])=>new T.Vector2(-z,y+lift+t))]);return put(worldUV(new T.ExtrudeGeometry(s,{depth:X1-X0,bevelEnabled:false}).rotateY(pi/2).translate(X0,0,0),1.7),m)}
 const slopes=[...sides.map(([k,o])=>[[k*hall.rise,hall.join],[o,hall.eave]]),...[1,-1].map(k=>[[k*hall.barrel,hall.ridge],[k*(hall.rise+.12),hall.up-.04]])].map(q=>q[0][0]>q[1][0]?q:[q[1],q[0]])
 for(const q of slopes){slab(q,deckM,0,.05);slab(q,roofM,.05,.09).userData.sky=true
  for(const x of [X0-.01,X1+.01])beam(out,navyS,[x,q[0][1]-.02,q[0][0]],[x,q[1][1]-.02,q[1][0]],.12,.34)}
 for(const [k,o] of sides){B(out,navyS,(X0+X1)/2,hall.eave+.02,o+k*.05,X1-X0,.26,.12);B(out,M(0x9fb3bd,.4,.4,null),(X0+X1)/2,hall.eave+.03,o+k*.16,X1-X0,.14,.13);block([[rear,nose,hall.eave-.62,hall.eave-.04,...(k>0?[o-.42,o-.04]:[o+.04,o+.42])]],cream,2.4)
  // Gutter pipes down the corners.
  for(const x of [nose+.05,rear-.05]){beam(out,bandM,[x,hall.eave,o+k*.12],[x,.1,o+k*.12],.11,.11);B(out,bandM,x,hall.eave+.02,o+k*.12,.2,.24,.2)}}
 for(const k of [-1,1])B(out,M(0x9fb3bd,.4,.4,null),(X0+X1)/2,hall.up-.05,k*(hall.rise+.18),X1-X0,.14,.13)
 // The raised middle's sides: posts, an open strip, ribbed sheet over it.
 for(const k of [-1,1]){
  block([[rear,nose,11.45,hall.up,...(k>0?[hall.rise-.12,hall.rise]:[-hall.rise,-hall.rise+.12])]],gableM,1.6)
  B(root,cream,(rear+nose)/2,hall.join+.16,k*(hall.rise-.1),nose-rear,.42,.24);B(root,cream,(rear+nose)/2,11.42,k*(hall.rise-.1),nose-rear,.12,.22)
  columns.forEach((x,i)=>{const w=i===0||i===4?.8:.42,c=i===0?rear+w/2:i===4?nose-w/2:x;block([[c-w/2,c+w/2,hall.join,11.5,...(k>0?[hall.rise-.3,hall.rise+.02]:[-hall.rise-.02,-hall.rise+.3])]],cream,2.4)})
 }
 // Gables, front and rear: white ribs, gray corners on the middle part, an
 // eight-sided window of white bars.
 const oct=[[-.95,9.5],[-.95,10.8],[-.45,11.3],[.45,11.3],[.95,10.8],[.95,9.5],[.45,9],[-.45,9]]
 for(const [x,f] of [[nose-.14,1],[rear,-1]]){
  across([[-2.42,8.86],[2.42,8.86],[2.42,hall.up+.2],[hall.barrel,hall.ridge+.02],[hall.barrel,13.3],...Array.from({length:19},(_,i)=>{const a=pi*(i+1)/20;return [Math.cos(a)*hall.barrel,13.3+Math.sin(a)*hall.barrel]}),[-hall.barrel,13.3],[-hall.barrel,hall.ridge+.02],[-2.42,hall.up+.2]],x,.14,gableM,1.5,[oct,[[-1,12.5],[1,12.5],[1,13.3],...Array.from({length:13},(_,i)=>{const a=pi*(i+1)/14;return [Math.cos(a),13.3+Math.sin(a)]}),[-1,13.3]]])
  for(const k of [-1,1])across([[k*2.4,8.6],[k*3.02,8.6],[k*3.02,hall.up-.02],[k*2.4,hall.up+.2]],f>0?x-.1:x,.24,stucco,2.4)
  for(const [k,o] of sides)across([[k*3.02,7.72],[o,7.72],[o,hall.eave],[k*3.02,hall.join]],x+(f>0?-.04:.04),.12,gableM,1.5)
  for(const [k,o] of sides)B(root,trim,x+.07,7.72,(k*3.02+o)/2,.2,.05,Math.abs(o)-3)
  // The bars: a frame round either window and a grid in it.
  const wx=x+(f>0?.16:-.02),bar=(a,b,w=.045)=>beam(out,trim,[wx,a[1],a[0]],[wx,b[1],b[0]],w,w)
  oct.forEach((p,i)=>bar(p,oct[(i+1)%8],.09));for(const z of [-.475,0,.475])bar([z,9.02],[z,11.28]);for(const y of [9.5,9.95,10.4,10.85])bar([-.95,y],[.95,y])
  const arc=Array.from({length:21},(_,i)=>{const a=pi*i/20;return [Math.cos(a)*1.04,13.3+Math.sin(a)*1.04]});arc.forEach((p,i)=>i&&bar(arc[i-1],p,.09));for(const k of [-1,1])bar([k*1.04,12.5],[k*1.04,13.3],.09)
  for(const z of [-.62,-.2,.2,.62])bar([z,12.5],[z,13.3+Math.sqrt(1-z*z)]);for(const y of [12.9,13.3,13.7,14.05]){const q=y>13.3?Math.sqrt(1.04**2-(y-13.3)**2):1.04;bar([-q,y],[q,y])}
 }
 sign(3.3,nose+.12,11.52,0,pi/2,.04)
 // The skylight: tan panels between white ribs on low ribbed sides.
 const skyM=new T.MeshStandardMaterial({color:0xc8b283,roughness:.45,emissive:0x8a784f,emissiveIntensity:.55,side:T.DoubleSide})
 {
  const g=new T.CylinderGeometry(hall.barrel,hall.barrel,X1-X0-.1,36,1,true,0,pi).rotateZ(pi/2).rotateX(0);const o=put(g,skyM);o.position.set((X0+X1)/2,13.3,0);{const n=g.attributes.position;let m=0;for(let i=0;i<n.count;i++)m+=n.getY(i);if(m<0)o.rotation.x=pi}
  o.castShadow=false;o.userData.sky=true
  for(const k of [-1,1])block([[X0,X1,hall.ridge-.05,13.32,...(k>0?[hall.barrel-.04,hall.barrel+.02]:[-hall.barrel-.02,-hall.barrel+.04])]],gableM,1.5,out)
  const hoop=new T.TorusGeometry(hall.barrel+.015,.035,8,30,pi).rotateY(pi/2);for(let x=X0+.06;x<=X1;x+=(X1-X0-.12)/22){const o=new T.Mesh(hoop,trim);o.position.set(x,13.3,0);out.add(o)}
 }

 // ---- Fences. Navy pickets round the platform and along stairs and ramps;
 // they follow a slope from [x,y,z] to [x,y,z].
 function pickets(a,b,{h=1.07,every=.125,posts=2.4,mat=rail,p=out,ends=true}={}){
  const l=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(1,Math.round(l/every)),m=Math.max(1,Math.round(l/posts)),q=(k,y=0)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k+y,a[2]+(b[2]-a[2])*k]
  beam(p,mat,q(0,h),q(1,h),.045,.045);beam(p,mat,q(0,.1),q(1,.1),.034,.034)
  for(let i=1;i<n;i++)beam(p,mat,q(i/n,.1),q(i/n,h),.016,.016,{shadow:false})
  for(let i=0;i<=m;i++){if(!ends&&(!i||i===m))continue;beam(p,mat,q(i/m),q(i/m,h),.05,.05);B(p,mat,q(i/m)[0],q(i/m)[1]+.006,q(i/m)[2],.12,.012,.12,{shadow:false})}
 }
 const E=station.exitGate,L0=stairs.load.flights[0],ways=[[E.x-.78,E.x+.78],[L0.x-1.02,L0.x+1.02],[2.5,3.57]]
 for(const [a,b] of bays){
  for(const [p,q] of a<E.x?[[ways[0][1],b]]:[[a,b]])pickets([p,P,fence],[q,P,fence])
  const z=hall.zl-.26;let x=a;for(const [p,q] of ways.slice(1))if(p>a-.5&&q<b+.5){if(p-x>.15)pickets([x,P,z],[p,P,z]);x=q}
  if(b-x>.15)pickets([x,P,z],[b,P,z])
 }
 // Across the front of both wings, and the rear.
 pickets([nose-.1,P,-3.3],[nose-.1,P,hall.ze+.46]);pickets([nose-.1,P,3.3],[nose-.1,P,hall.zl-.4]);pickets([rear+.1,P,-3.34],[rear+.1,P,hall.ze+.46]);pickets([rear+.1,P,3.34],[rear+.1,P,hall.zl-.4])
 // A leaf across the head of the emergency stairs.
 pickets([ways[2][0]+.06,P,hall.zl-.26],[ways[2][1]-.06,P,hall.zl-.26],{posts:9})

 // ---- The loading side: silver pipe with white mesh. To each row a gate that
 // swings toward the train, worked by a cylinder on its post.
 const meshM=link('#dfe5e6','#8c9598',.7),wire=(a,b,y0=.12,y1=.98,p=root)=>{const w=Math.hypot(b[0]-a[0],b[1]-a[1]),o=new T.Mesh(new T.PlaneGeometry(w,y1-y0),meshM),uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.3,uv.getY(i)*(y1-y0)/.3);o.position.set((a[0]+b[0])/2,P+(y0+y1)/2,(a[1]+b[1])/2);o.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);o.receiveShadow=true;p.add(o)}
 function pipes(a,b,{h=[.1,1.03],posts=1.9,mesh=true,ends=true}={}){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<.1)return;const m=Math.max(1,Math.round(l/posts))
  for(const v of h)beam(root,silver,[a[0],P+v,a[1]],[b[0],P+v,b[1]],.045,.045,{round:true})
  for(let i=0;i<=m;i++){if(!ends&&(!i||i===m))continue;const x=a[0]+(b[0]-a[0])*i/m,z=a[1]+(b[1]-a[1])*i/m;beam(root,silver,[x,P,z],[x,P+h.at(-1),z],.05,.05,{round:true});const o=new T.Mesh(cy(.075,.012),silver);o.position.set(x,P+.006,z);root.add(o)}
  if(mesh)wire(a,b,h[0],h.at(-1))
 }
 const gates=[],gz=station.gateZ,hw=station.gateW/2
 const leafG=(()=>{const w=2*hw-.05;const list=[new T.TubeGeometry(new T.CatmullRomCurve3([[.03,.14,0],[.03,.9,0],[.05,1,0],[.12,1.04,0],[w-.1,1.04,0],[w-.02,1,0],[w,.9,0],[w,.14,0],[w-.02,.1,0],[.05,.1,0]].map(p=>V(...p)),true,'catmullrom',.2),60,.021,8),cy(.014,w,'x',w/2,.58,0,8)];for(const y of [.3,.86])list.push(cy(.028,.08,'y',0,y,0,10));return prep(list)})()
 for(let r=0;r<CARS;r++){
  const c=station.gate(r),x0=c-hw,x1=c+hw
  for(const x of [x0-.035,x1+.035]){beam(root,silver,[x,P,gz],[x,P+1.12,gz],.06,.06,{round:true});B(root,silver,x,P+.006,gz,.15,.012,.15)}
  // The cylinder low on the hinge's side, its hose down into the platform.
  beam(root,dark,[x0-.05,P+.66,gz+.07],[x0-.05,P+.36,gz+.07],.045,.045,{round:true});beam(root,zinc,[x0-.05,P+.78,gz+.05],[x0-.05,P+.66,gz+.07],.014,.014,{round:true});beam(root,dark,[x0-.07,P,gz+.07],[x0-.05,P+.36,gz+.07],.014,.014,{round:true,shadow:false})
  const end=r?station.gate(r-1)-hw-.07:10.55;pipes([x1+.07,gz],[end,gz],{ends:!r})
  const leaf=new T.Group();leaf.position.set(x0,P,gz);leaf.userData.keep=true;root.add(leaf);const o=new T.Mesh(leafG,silver);o.castShadow=o.receiveShadow=true;leaf.add(o)
  {const w=2*hw-.05,m=new T.Mesh(new T.PlaneGeometry(w-.05,.88),meshM),u=m.geometry.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,u.getX(i)*w/.3,u.getY(i)*2.9);m.position.set(w/2,.57,0);leaf.add(m)}
  gates.push(leaf);pipes([c+1.28,gz+.04],[c+1.28,station.cornerZ],{posts:1.2,ends:r>0})
 }
 {
  const g7=station.gate(CARS-1),x=g7-1.28,[l1,l2]=station.lanes,[a,b]=station.laneX;pipes([x,gz],[g7-hw-.07,gz],{posts:9});pipes([x,gz],[x,station.cornerZ],{posts:1.2})
  // The last of the queue: two lanes with a rail between and one on either side.
  const y0=l1-.45,ym=(l1+l2)/2,y1=l2+.45;pipes([a-.75,y0],[b-.75,y0]);pipes([a+.95,ym],[b+.5,ym],{mesh:false,h:[.55,1.03]});pipes([L0.x+1.05,y1],[10.55,y1]);pipes([10.55,gz],[10.55,y1]);pipes([a-.75,y0],[a-.75,y1]);pipes([a-.75,y1],[L0.x-1.05,y1])
  for(const k of [-1,1])pipes([L0.x+k*1.05,y1],[L0.x+k*1.05,hall.zl-.3],{posts:9})
 }

 // ---- Stairs and ramps: blue strings, gray plate treads, pickets.
 for(const s of Object.values(stairs)){
  for(const f of s.flights){
   const len=f.n*f.g,X=(a,b)=>[f.x+f.dx*a-f.dz*b,f.z+f.dz*a+f.dx*b],along=f.dx?1:0,y1=f.y+f.n*f.h
   for(let i=0;i<f.n-1;i++){const [x,z]=X(i*f.g,0);B(out,plateG,x,f.y+f.h*(i+1)-.02,z,along?f.g+.02:f.w-.08,.04,along?f.w-.08:f.g+.02);const [u,v]=X(i*f.g-f.g/2+.025,0);B(out,yellow,u,f.y+f.h*(i+1)+.002,v,along?.045:f.w-.1,.003,along?f.w-.1:.045,{shadow:false})}
   for(const k of [-1,1]){
    const a=X(-f.g/2,k*(f.w/2-.02)),b=X(len-f.g/2,k*(f.w/2-.02));beam(out,blueS,[a[0],f.y+.02,a[1]],[b[0],y1-.14,b[1]],along?.3:.06,along?.06:.3)
    pickets([a[0],f.y+f.h*.7,a[1]],[b[0],y1,b[1]])
   }
   const [px,pz]=X(-f.g/2-.55,0);if(f.y<1)B(out,concrete,px,f.y-.08,pz,along?1.2:f.w+.5,.18,along?f.w+.5:1.2)
  }
  for(const l of s.landings){const mx=(l.x0+l.x1)/2,mz=(l.z0+l.z1)/2;B(out,plateG,mx,l.y-.025,mz,l.x1-l.x0,.05,l.z1-l.z0);for(const z of [l.z0+.04,l.z1-.04])B(out,blueS,mx,l.y-.17,z,l.x1-l.x0,.24,.08);for(const x of [l.x0+.04,l.x1-.04])B(out,blueS,x,l.y-.17,mz,.08,.24,l.z1-l.z0)
   for(const x of [l.x0+.12,l.x1-.12])for(const z of [l.z0+.12,l.z1-.12]){if(Math.abs(z)<8.4)continue;const g=ground(x,z);B(out,blueS,x,(g+l.y-.2)/2,z,.18,l.y-.2-g,.18);B(out,concrete,x,g+.05,z,.5,.24,.5)}}
 }
 // The middle support of the queue's flight.
 {const z=L0.z-L0.g*13;for(const k of [-1,1]){const x=L0.x+k*.8,g=ground(x,z);B(out,blueM,x,(g+2.2)/2,z,.24,2.2-g,.24);B(out,concrete,x,g+.06,z,.6,.26,.6)}beam(out,blueM,[L0.x-1,2.1,z],[L0.x+1,2.1,z],.24,.24)}
 const la=stairs.exit.landings[0],[r0,r1,r2]=ramps,o1=stairs.out.landings
 pickets([la.x0,la.y,la.z1],[la.x0,la.y,la.z0]);pickets([la.x0,la.y,la.z0],[la.x1,la.y,la.z0]);pickets([la.x0,la.y,la.z1],[E.x-.78,la.y,la.z1]);pickets([E.x+.78,la.y,la.z1],[la.x1,la.y,la.z1]);pickets([la.x1,la.y,la.z1],[la.x1,la.y,r0.z1])
 pickets([o1[0].x1,mid,o1[0].z0],[o1[0].x1,mid,o1[0].z1]);pickets([o1[0].x0,mid,o1[0].z0],[o1[0].x1,mid,o1[0].z0]);pickets([o1[0].x0,mid,o1[0].z1],[o1[0].x1,mid,o1[0].z1]);pickets([o1[1].x0,P,o1[1].z0],[o1[1].x0,P,o1[1].z1]);pickets([o1[1].x0,P,o1[1].z1],[o1[1].x1,P,o1[1].z1])
 for(const r of ramps){
  const l=Math.hypot(r.x1-r.x0,r.y1-r.y0),mx=(r.x0+r.x1)/2,mz=(r.z0+r.z1)/2,a=Math.atan2(r.y1-r.y0,r.x1-r.x0),o=put(worldUV(new T.BoxGeometry(l,.1,r.z1-r.z0),2.4),slabM,out);o.position.set(mx,(r.y0+r.y1)/2-.05,mz);o.rotation.z=a
  for(const z of [r.z0+.05,r.z1-.05])beam(out,blueS,[r.x0,r.y0-.22,z],[r.x1,r.y1-.22,z],.26,.1)
  const n=Math.max(1,Math.round((r.x1-r.x0)/4.6));for(let i=0;i<=n;i++){const x=r.x0+.3+(r.x1-r.x0-.6)*i/n,y=r.y0+(r.y1-r.y0)*(x-r.x0)/(r.x1-r.x0)-.35;if(y<.7)continue;for(const z of [r.z0+.12,r.z1-.12]){const g=ground(x,z);B(out,blueS,x,(g+y)/2,z,.16,y-g,.16)}B(out,blueS,x,y+.02,mz,.18,.16,r.z1-r.z0)}
 }
 pickets([r0.x0,r0.y0,r0.z0],[r0.x1,r0.y1,r0.z0]);pickets([r0.x0,r0.y0,r0.z1],[r0.x1,r0.y1,r0.z1]);pickets([r1.x0,r1.y0,r1.z0],[r1.x1,r1.y1,r1.z0]);pickets([r1.x1,r1.y1,r1.z0],[r1.x1,r1.y1,r1.z1]);pickets([r1.x1,r1.y1,r1.z1],[r1.x0,r1.y0,r1.z1]);pickets([r2.x0,r2.y0,r2.z1],[r2.x1,r2.y1,r2.z1]);pickets([r2.x0,r2.y0,r2.z0],[r2.x1,r2.y1,r2.z0])

 // ---- What hangs and stands about. Red enamel lamps on stems in two rows a
 // side, caged round lights on the piers, speakers on the fence, the cans.
 const glow=new T.MeshStandardMaterial({color:0xffffff,emissive:0xffe2b0,emissiveIntensity:1.5,roughness:.4}),shadeG=new T.LatheGeometry([[.03,.16],[.05,.15],[.07,.09],[.14,.05],[.2,-.01],[.205,-.03],[.19,-.03],[.13,.035],[.0,.07]].map(p=>new T.Vector2(...p)),22),bulbG=new T.SphereGeometry(.055,12,8),lampRed=new T.MeshStandardMaterial({color:0xb8231f,roughness:.32,metalness:.05,side:T.DoubleSide})
 for(const [k,o] of sides)for(const z of [4.35,6.75])for(let i=0;i<8;i++){
  const x=rowX(i)+.6,y=P+3.02,zz=k*z,top=roofAt(zz)-.02;beam(root,dark,[x,y+.15,zz],[x,top,zz],.018,.018,{round:true,shadow:false});const a=new T.Mesh(shadeG,lampRed);a.position.set(x,y,zz);root.add(a);const b=new T.Mesh(bulbG,glow);b.position.set(x,y-.005,zz);root.add(b)
 }
 for(const [k,o] of sides)for(const x of columns.slice(1,4)){const z=o-k*(k>0?.42:.5);const a=new T.Mesh(cy(.1,.07,'z',x,P+2.55,z,18),white);root.add(a);const b=new T.Mesh(new T.SphereGeometry(.082,14,10),glow);b.position.set(x,P+2.55,z-k*.04);root.add(b)}
 for(const x of [8.6,1.9,-5.2]){const o=B(root,dark,x,P+.86,fence+.11,.3,.42,.2);o.rotation.x=.12}
 // Cans, a cart with the yellow bin, the little post with its basket.
 const canG=new T.CylinderGeometry(.29,.26,.86,22),lidG=new T.CylinderGeometry(.3,.31,.1,22),canM=M(0x6d5c4c,.8,.02,null),lidM=M(0x2b2d2f,.6,.05,null)
 for(const [x,z] of [[-2.6,-7.25],[7.35,-7.25],[-8.35,7.2],[10.95,7.15]]){const a=new T.Mesh(canG,canM);a.position.set(x,P+.43,z);a.castShadow=a.receiveShadow=true;root.add(a);const b=new T.Mesh(lidG,lidM);b.position.set(x,P+.9,z);b.castShadow=true;root.add(b);const c=new T.Mesh(cy(.13,.012,'y',x,P+.952,z,20),dark);root.add(c)}
 {const x=11.1,z=-6.55;B(root,silver,x,P+.32,z,.42,.03,.42);for(const a of [-.19,.19])for(const b of [-.19,.19])beam(root,silver,[x+a,P,z+b],[x+a,P+(b<0?.86:.32),z+b],.024,.024,{round:true});const o=new T.Mesh(new T.CylinderGeometry(.18,.15,.4,20),yellow);o.position.set(x,P+.54,z);o.castShadow=true;root.add(o);const l=new T.Mesh(new T.CylinderGeometry(.185,.185,.05,20),M(0xb98d16,.5,.05,null));l.position.set(x,P+.76,z);root.add(l)}
 // EXIT over the way out, warnings on the load side's columns.
 const text=(w,h,draw)=>new T.MeshStandardMaterial({map:canvasTex(w,h,draw),roughness:.5}),plane=(w,h,m,x,y,z,turn,p=root)=>{const o=put(new T.PlaneGeometry(w,h),m,p,false);o.position.set(x,y,z);o.rotation.y=turn;return o}
 {const m=new T.MeshStandardMaterial({color:0x111111,map:null,emissiveMap:canvasTex(256,96,(g,w,h)=>{g.fillStyle='#050505';g.fillRect(0,0,w,h);g.fillStyle='#ff3a2a';g.font='bold 74px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('EXIT',w/2,h/2+5)}),emissive:0xffffff,emissiveIntensity:1});for(const [x,z,t] of [[E.x,fence-.02,0],[3.03,hall.zl-.3,pi]]){B(root,white,x,P+2.62,z,.36,.2,.05);plane(.32,.14,m,x,P+2.62,z+(t?-.027:.027),t)}}
 {
  const warn=text(512,900,(g,w,h)=>{g.fillStyle='#f4f4ef';g.fillRect(0,0,w,h);g.fillStyle='#c4202b';g.fillRect(0,0,w,150);g.fillStyle='#fff';g.font='bold 92px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('WARNING',w/2,80);g.fillStyle='#22262a';g.font='bold 34px Arial';['ALL LOOSE ARTICLES','MUST BE LEFT ON THE','EXIT PLATFORM.','','EMPTY YOUR POCKETS.','REMOVE HATS, GLASSES','AND FLIP-FLOPS.','','GUESTS MUST BE AT','LEAST 54 IN. TALL.','','KEEP HEAD BACK AND','HOLD ON.'].forEach((t,i)=>g.fillText(t,w/2,205+i*51))})
  const low=text(512,200,(g,w,h)=>{g.fillStyle='#f1c40f';g.fillRect(0,0,w,h);g.fillStyle='#161616';g.font='bold 60px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('STAND BEHIND',w/2,64);g.fillText('YELLOW LINE',w/2,136)})
  for(const x of [1.14,6.26]){plane(.5,.88,warn,x,P+1.72,columnZ+.153,0);plane(.28,.11,low,x,P+1.18,columnZ+.153,0)}
 }

 // ---- The booth's shell: white aluminum frames, cream panels up to the sill,
 // one tall pane toward the track, one toward the exit and one behind the
 // operator, a flat roof with a folded edge. Toward the platform nothing but
 // its two posts and the beam over them, and the low wall before the panel.
 const shell=new T.Group(),inside=[];root.add(shell)
 const clear=new T.MeshPhysicalMaterial({color:0x9fb4ba,transparent:true,opacity:.15,roughness:.03,metalness:0,envMapIntensity:1,depthWrite:false,side:T.DoubleSide})
 {
  const {x0,x1,z0,z1,top:roof}=booth,{sill,head}=glass,g=shell,t=.07,f=.07,pan=M(0xe0dbc6,.6,.04,null),lin=M(0xc9c7bb,.8,.02,null),floorM=M(0x4c4f50,.85,.03,null),kick=M(0x8b8f90,.6,.2,null);inside.push(lin,floorM)
  const box=(m,a,b,c,e,f,h)=>B(g,m,(a+b)/2,(c+e)/2,(f+h)/2,b-a,e-c,h-f)
  // Panels below the sill on three sides, lined inside.
  for(const [a,b,c,h] of [[x1-t,x1,z0,z1],[x0,x1,z1-t,z1],[x0,x1,z0,z0+t]]){box(pan,a,b,P+.06,sill-.03,c,h);box(kick,a-.004,b+.004,P,P+.06,c-.004,h+.004)}
  box(lin,x1-t-.012,x1-t,P,sill-.03,z0+t,z1-t);box(lin,x0+f,x1-t,P,sill-.03,z1-t-.012,z1-t);box(lin,x0+f,x1-t,P,sill-.03,z0+t,z0+t+.012)
  // Posts, the sill's and the head's rails, and the beam across the open side.
  for(const x of [x0+f/2,x1-f/2])for(const z of [z0+f/2,z1-f/2])box(trim,x-f/2,x+f/2,P,head+.06,z-f/2,z+f/2)
  for(const y of [sill-.02,head+.03]){box(trim,x0,x1,y-.03,y+.03,z1-f,z1);box(trim,x0,x1,y-.03,y+.03,z0,z0+f);box(trim,x1-f,x1,y-.03,y+.03,z0,z1)}
  box(trim,x0,x0+f,head-.01,head+.06,z0,z1)
  const pane=(w,x,z,turn,y0=sill,y1=head)=>{const o=new T.Mesh(new T.PlaneGeometry(w,y1-y0),clear);o.position.set(x,(y0+y1)/2,z);o.rotation.y=turn;g.add(o)}
  pane(z1-z0-.13,x1-.03,(z0+z1)/2,pi/2);pane(x1-x0-.13,(x0+x1)/2,z1-.03,0);pane(x1-x0-.13,(x0+x1)/2,z0+.03,0)
  // Floor with a strip across the way in, ceiling, the roof with its folded edge.
  box(floorM,x0,x1-t,P,P+.008,z0+t,z1-t);box(yellow,x0,x0+.05,P+.008,P+.0095,booth.door.z0,booth.door.z1);box(lin,x0+.02,x1-.02,head+.04,head+.06,z0+.02,z1-.02);box(trim,x0-.1,x1+.02,roof-.13,roof,z0-.1,z1+.1);box(M(0x9aa0a2,.6,.2,null),x0-.08,x1,roof,roof+.012,z0-.08,z1+.08)
  // In front of the panel a low sheet wall, as high as the sills; past its end
  // the way in.
  const end=booth.door.z1;box(pan,x0,x0+.02,P+.06,sill-.03,end,z1-f);box(kick,x0-.004,x0+.02,P,P+.06,end,z1-f);box(trim,x0,x0+.03,sill-.05,sill+.01,end,z1-f);box(trim,x0,x0+.03,P,sill+.01,end-.03,end)
  // In the front corner by the pane a white box with two dark windows hangs at
  // the real one; what it is for is not known.
  const wb=M(0xe4e5e1,.45,.05,null),wy=sill+.46;box(wb,x1-.29,x1-.14,wy-.08,wy+.08,z1-.21,z1-.1);for(const k of [-.032,.036])box(M(0x14171c,.2,.1,null),x1-.275,x1-.2,wy+k-.022,wy+k+.022,z1-.102,z1-.0985);box(zinc,x1-.15,x1-f,wy-.02,wy+.02,z1-.17,z1-.14)
  // The sign in the pane toward the track.
  const no=text(512,400,(c,W,H)=>{c.fillStyle='#1c5fa8';c.fillRect(0,0,W,H);c.strokeStyle='#e9f1f8';c.lineWidth=8;c.strokeRect(12,12,W-24,H-24);c.fillStyle='#f3f8fc';c.font='bold 86px Arial';c.textAlign='center';c.textBaseline='middle';['DO NOT','DISTRACT','OPERATOR'].forEach((l,i)=>c.fillText(l,W/2,H*(.24+i*.26)))})
  plane(.32,.25,no,x1-.27,head-.72,z1-.024,0,g);plane(.32,.25,new T.MeshStandardMaterial({color:0xe9ebea,roughness:.7}),x1-.27,head-.72,z1-.036,pi,g)
 }
 // ---- Shade.
 const {shade,own}=indoors([roofM,glow,skyM,deckM])
 shade(root)
 const sam=makeSam(root,S),floor=makeFloor(root,S);shade(sam.root);shade(floor.group)
 batch(root);batch(out)
 function update(s){floor.update(s);sam.update(s);gates.forEach((g,i)=>{const o=Math.max(0,Math.min(1,s.gates?.[i]??0));g.rotation.y=o*o*(3-2*o)*1.5})}
 return {...S,root,out,shell,inside:inside.map(m=>own.get(m)??m),gates,floor,sam,update,glow,shade,shady:own}
}
