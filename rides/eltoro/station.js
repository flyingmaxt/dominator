// El Toro's station in three.js: the stucco hall with its barred arches, the
// round arch over the track, the brown ceiling with its fans, the tiled roof
// and the bell tower, the platform with its yellow edges, the railings with the
// row gates, the booth's half wall and steps, the signs, the stairs and the
// broken arch at the rear.
//
// Sizes: the walls' corners, roof and tower are in the laser scan, the rest is
// measured in the player's 2006 photograph and front-row videos (platform.js
// holds the numbers the simulator uses too). What neither shows, the outside
// of the walls below the roof and the way out, is an estimate.
import * as T from 'three'
import {P,RAIL,ROWS,ground} from './track.js'
import {station} from './platform.js'
import {stairs} from './stairs.js'
import {yard} from './queue.js'
import {cy,extrude,prep,tube} from './wood.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI
export const ceiling=RAIL+5.5,eaves=9.3,ridge=11.35,ridgeZ=1.3
export const sideWall=.42
// The arches in both side walls: their middles along the station.
export const windows=[12.35,9.4,6.5,3.6,.7,-2.2,-5.1,-8,-10.9]
const winW=1.45,sill=P+.55,spring=RAIL+3.17
export function buildStation(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd,zinc,dark,white,concrete,yellow,railing}=S
 const root=new T.Group();world.add(root)
 const {front,rear,left,right,edge,booth}=station
 // ---- Surfaces.
 const stuccoOf=(base,lo,hi)=>{const q=canvasTex(1024,1024,(g,w,h)=>{
  g.fillStyle=base;g.fillRect(0,0,w,h)
  for(let i=0;i<420;i++){const x=rnd()*w,y=rnd()*h,r=20+rnd()*120,q=g.createRadialGradient(x,y,0,x,y,r),c=rnd()<.5?hi:lo;q.addColorStop(0,`rgba(${c},${.05+rnd()*.12})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;for(const a of [-w,0,w])for(const b of [-h,0,h])g.fillRect(x-r+a,y-r+b,2*r,2*r)}
  // Trowel marks: short soft arcs with a lit and a dark side.
  for(let i=0;i<2600;i++){const x=rnd()*w,y=rnd()*h,l=8+rnd()*34,a=rnd()*7;g.lineWidth=1+rnd()*2.4;for(const [o,c] of [[1.4,`rgba(96,68,36,${rnd()*.16})`],[0,`rgba(250,228,180,${rnd()*.2})`]]){g.strokeStyle=c;g.beginPath();g.arc(x+o,y+o,l,a,a+.5+rnd()*.7);g.stroke()}}
 },true);q.anisotropy=8;return q}
 const stuccoTex=stuccoOf('#d9b88c','172,134,94','240,216,172'),halfTex=stuccoOf('#b9b3a0','134,128,108','212,206,190')
 const worldUV=(g,k)=>{const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++)Math.abs(n.getY(i))>.5?uv.setXY(i,p.getX(i)/k,p.getZ(i)/k):Math.abs(n.getX(i))>.5?uv.setXY(i,p.getZ(i)/k,p.getY(i)/k):uv.setXY(i,p.getX(i)/k,p.getY(i)/k);return g}
 const stucco=st.weather(new T.MeshStandardMaterial({map:stuccoTex,roughness:.93,envMapIntensity:.7}),{scale:.4,amount:.05,streak:.12,rough:.03,grime:[.5,.36,.22],seed:3}),plaster=st.weather(new T.MeshStandardMaterial({map:halfTex,roughness:.9,envMapIntensity:.7}),{scale:.7,amount:.07,streak:.14,rough:.04,grime:[.4,.36,.28],seed:9})
 const slabTex=canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#a08a74';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=rnd();g.fillStyle=v<.5?`rgba(74,62,54,${rnd()*.12})`:`rgba(206,190,176,${rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2.4,1+rnd()*2.4)}for(let i=0;i<70;i++){const x=rnd()*w,y=rnd()*h,r=20+rnd()*110,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${rnd()<.6?'70,58,50':'190,176,164'},${rnd()*.14})`);q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}g.fillStyle='rgba(48,40,36,.7)';g.fillRect(0,510,w,3);g.fillRect(510,0,3,h)},true)
 const slabM=new T.MeshStandardMaterial({map:slabTex,roughness:.84,envMapIntensity:.45})
 const block=(list,m,k=3)=>{const o=new T.Mesh(worldUV(prep(list.map(([x0,x1,y0,y1,z0,z1])=>new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))),k),m);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 const brown=M(0x4a2a20,.6,.05,null),brownWood=new T.MeshStandardMaterial({map:S.freshTex,color:0x7a5a48,roughness:.85}),iron=M(0x1d1e1f,.55,.5,null)
 // ---- Walls with their openings. An outline is [along, up] pairs; an arch is
 // [middle, width, bottom, spring, rise].
 const arch=([c,w,y0,ys,r])=>{const p=new T.Path();p.moveTo(c-w/2,y0);p.lineTo(c+w/2,y0);p.lineTo(c+w/2,ys);for(let i=1;i<20;i++){const a=i/20*pi;p.lineTo(c+Math.cos(a)*w/2,ys+Math.sin(a)*r)}p.lineTo(c-w/2,ys);p.closePath();return p}
 const wall=(outline,holes,t,place,m=stucco)=>{const s=new T.Shape(outline.map(p=>new T.Vector2(...p)));s.holes=holes.map(h=>Array.isArray(h[0])?new T.Path(h.map(p=>new T.Vector2(...p))):arch(h));const g=new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false});place(g);g.computeVertexNormals();const o=new T.Mesh(worldUV(prep([g]),2.6),m);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 // Along the station: x runs with the outline, thickness outward.
 const sideHoles=(z,skip=()=>false)=>windows.filter(x=>!skip(x)).map(x=>[x,winW,sill,spring,winW/2])
 const xr=rear-.7,xf=front+.7,base=-.6
 {
  const e=station.exitDoor
  wall([[xr,base],[xf,base],[xf,eaves+.05],[xr,eaves+.05]],[...sideHoles(left,x=>x<-10),[(e.x0+e.x1)/2,e.x1-e.x0-.1,P,P+1.75,.8]],sideWall,g=>g.translate(0,0,left-sideWall))
  wall([[xr,base],[xf,base],[xf,eaves+.05],[xr,eaves+.05]],sideHoles(right),sideWall,g=>g.translate(0,0,right))
  // The front wall: the round arch over the track, the narrow one by the load
  // side, both open to the ride. Outline in [z, up].
  const g0=left-sideWall,g1=right+sideWall,turn=x=>g=>g.rotateY(-pi/2).translate(x,0,0)
  const pitRound=(z0,z1,ys,r)=>[[z0,RAIL-.72],[z1,RAIL-.72],[z1,ys],...Array.from({length:23},(_,i)=>{const a=(i+1)/24*pi;return [(z0+z1)/2+Math.cos(a)*(z1-z0)/2,ys+Math.sin(a)*r]}),[z0,ys]]
  wall([[g0,base],[g1,base],[g1,eaves],[ridgeZ,ridge-.05],[g0,eaves]],[pitRound(-1.66,1.66,P+1.23,1.66),[4.75,1.06,P,P+2.1,.53]],.7,turn(front+.7))
  // The rear wall: the ragged arch over the track, the way in, a gap high up.
  const rag=(z,y,i)=>[z+(i%2?.06:-.05)*(1+(i*7%3)*.4),y+((i*5)%4-1.5)*.05],curve=[];for(let i=1;i<26;i++){const a=i/26*pi;curve.push(rag(-.22+Math.cos(a)*1.72,RAIL+3.05+Math.sin(a)*1.72,i))}
  wall([[g0-.35,base],[g1+.35,base],[g1+.35,10.5],[g1-1.3,10.5],[g1-1.3,11.3],[ridgeZ+1.7,11.3],[ridgeZ+1.7,12],[ridgeZ-1.7,12],[ridgeZ-1.7,11.3],[g0+1.3,11.3],[g0+1.3,10.5],[g0-.35,10.5]],[[[-1.92,RAIL-.72],[1.48,RAIL-.72],[1.5,RAIL+3.05],...curve,[-1.94,RAIL+3.05]],[4.92,1.75,P,RAIL+3.35,.86],[[-3.15,RAIL+2.6],[-2.42,RAIL+2.52],[-2.36,RAIL+3.5],[-2.7,RAIL+3.72],[-3.12,RAIL+3.44]]],.7,turn(rear))
 }
 // Bars in the arches: black, vertical, on two flats.
 {
  const bars=[]
  for(const [z,own] of [[left-sideWall/2,windows.filter(x=>x>-10)],[right+sideWall/2,windows]])for(const x of own){for(let i=1;i<11;i++){const u=-winW/2+winW*i/11,top=spring+Math.sqrt(Math.max(0,(winW/2)**2-u*u));bars.push(cy(.009,top-sill+.04,'y',x+u,(top+sill)/2,z,6))}for(const y of [sill+.12,spring])bars.push(new T.BoxGeometry(winW,.035,.012).translate(x,y,z))}
  const o=new T.Mesh(prep(bars),iron);o.castShadow=true;root.add(o)
  // Sills.
  for(const [z,own] of [[left-sideWall/2,windows.filter(x=>x>-10)],[right+sideWall/2,windows]])for(const x of own)B(root,stucco,x,sill-.03,z,winW+.16,.06,sideWall+.1)
 }
 // ---- The platform either side of the pit: slabs on dark beams, thick yellow
 // edges, and the yellow square where heights are checked.
 const e0=edge+station.beam
 block([[rear,front,P-.24,P,left,-e0],[rear,front,P-.24,P,e0,right]],slabM,3.2)
 for(const k of [-1,1]){const o=B(root,yellow,(rear+front)/2,P-.105,k*(edge+station.beam/2),front-rear,.214,station.beam);o.castShadow=true;B(root,dark,(rear+front)/2,P-.42,k*(e0+.1),front-rear,.4,.16);for(let x=rear+1.2;x<front;x+=2.95)B(root,S.grayM&&brownWood,x,(P-.6+ground(x,k*1.3))/2,k*(e0+.1),.22,P-.6-ground(x,k*1.3),.22)}
 B(root,yellow,station.height.x+.05,P+.002,station.height.z+.5,.85,.005,.95,{shadow:false})
 // The pit's floor and dark walls under the slabs.
 block([[rear,front,-.12,.02,-2.6,2.6]],M(0x55504a,.95,0,null));for(const k of [-1,1])B(root,M(0x3a3632,.95,0,null),(rear+front)/2,(P-.24)/2,k*2.6,front-rear,P-.24,.1)
 // ---- Railings: silver pickets. The line with the gates, the lanes behind
 // it, the walk along the wall.
 const gates=[],gz=station.gateZ,hw=station.gateW/2
 const fence=(a,b,o={})=>railing(root,[[a[0],P,a[1]],[b[0],P,b[1]]],{h:1.05,mid:[.12],pickets:.118,post:1.9,...o})
 const swing=(leaf,w)=>{
  const f=new T.TubeGeometry(new T.CatmullRomCurve3([[.03,.12,0],[.03,.82,0],[.06,.97,0],[.18,1.03,0],[w-.18,1.03,0],[w-.06,.97,0],[w-.02,.82,0],[w-.02,.12,0],[w-.06,.1,0],[.06,.1,0]].map(p=>V(...p)),true,'catmullrom',.2),60,.021,8,true),list=[f]
  for(let x=.13;x<w-.06;x+=.105)list.push(cy(.009,.9,'y',x,.56,0,6))
  const o=new T.Mesh(prep(list),zinc);o.castShadow=o.receiveShadow=true;leaf.add(o)
 }
 for(let r=0;r<ROWS;r++){
  const c=station.gate(r),x0=c-hw
  for(const x of [x0-.05,c+hw+.05]){beam(root,zinc,[x,P,gz],[x,P+1.08,gz],.055,.055,{round:true});B(root,zinc,x,P+.006,gz,.13,.012,.13)}
  const leaf=new T.Group();leaf.position.set(x0-.02,P,gz);leaf.userData.keep=true;root.add(leaf);swing(leaf,2*hw+.02);gates.push(leaf)
  // Its cylinder, low on the queue's side.
  beam(root,S.grey,[x0-.03,P+.2,gz+.07],[x0+.24,P+.2,gz+.09],.03,.03,{round:true})
  // Rails between two rows' lanes.
  if(r<ROWS){const x=c-hw-.105;if(r===ROWS-1||station.gate(r+1)+hw<x+.05)fence([x,gz+.02],[x,station.cornerZ],{post:1.6})}
 }
 fence([station.gate(0)+hw+.105,gz+.02],[station.gate(0)+hw+.105,station.cornerZ])
 // From gate 1 to the front wall, with the pen round the height check; from
 // the last gate to the rear wall.
 const g1=station.gate(0)+hw+.06,g18=station.gate(ROWS-1)-hw-.06
 fence([g1,gz],[station.height.x-.48,gz]);fence([station.height.x+.55,gz],[front-.05,gz]);fence([station.height.x-.48,gz],[station.height.x-.48,gz+1]);fence([station.height.x+.55,gz],[station.height.x+.55,gz+1]);fence([station.height.x-.48,gz+1],[station.height.x+.55,gz+1])
 fence([g18,gz],[rear+.05,gz])
 fence([front-.1,station.cornerZ-.35],[11.4,station.cornerZ-.35])
 // The unload side: a rail with a gate from the exit's corner back.
 railing(root,[[-9.3,P,-2.07],[-12.9,P,-2.07]],{h:1.05,mid:[.12],pickets:.118,post:1.8});railing(root,[[-15.6,P,-2.07],[rear+.05,P,-2.07]],{h:1.05,mid:[.12],pickets:.118})
 // ---- The height gauge: a yellow post with its arm at 48 inches.
 {const {x,z}=station.height;beam(root,yellow,[x,P,z+.02],[x,P+1.62,z+.02],.06,.06);B(root,yellow,x,P+1.2192+.02,z-.2,.09,.04,.46);B(root,yellow,x,P+.01,z+.02,.24,.02,.24);const t=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#e8b019';g.fillRect(0,0,w,h);g.fillStyle='#1b1b1b';g.font='bold 60px Arial';g.textAlign='center';g.fillText('48"',w/2,80);g.font='bold 20px Arial';g.fillText('YOU MUST BE',w/2,130);g.fillText('THIS TALL',w/2,156);g.fillText('TO RIDE',w/2,182)});const s=new T.Mesh(new T.PlaneGeometry(.16,.32),new T.MeshStandardMaterial({map:t,roughness:.5}));s.position.set(x-.034,P+1.46,z+.02);s.rotation.y=-pi/2;root.add(s)}
 // ---- The booth: half wall with its brown cap and end post, the wooden floor
 // two steps up, yellow nosings.
 {
  const {x0,x1,z0,z1,wall:h,step,floor}=booth
  block([[x0+.06,x1,P-.1,P+h,z1-.1,z1+.02]],plaster,2.6);B(root,brown,x0+.03,P+h/2+.01,z1-.04,.08,h+.02,.17);B(root,brown,(x0+x1)/2,P+h+.018,z1-.04,x1-x0,.036,.17)
  const boards=new T.MeshStandardMaterial({map:S.deckM.map,color:0xcab39a,roughness:.9});const uvAlong=(o,l,w)=>{const uv=o.geometry.attributes.uv,n=o.geometry.attributes.normal;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*w/.72,uv.getX(i)*l/2.2);return o}
  const plank=(a,b,y0,y1,c,d)=>{const o=uvAlong(new T.Mesh(new T.BoxGeometry(b-a,y1-y0,d-c),boards),b-a,d-c);o.position.set((a+b)/2,(y0+y1)/2,(c+d)/2);o.castShadow=o.receiveShadow=true;root.add(o)}
  plank(x0+.04,x1,P,floor,z0,z1-.1);plank(x0-.34,x0+.04,P,P+step,z0,z1-.1)
  for(const [x,y] of [[x0+.04,floor],[x0-.34,P+step]]){B(root,yellow,x-.004,y-.09,(z0+z1-.1)/2,.012,.18,z1-z0-.12);B(root,yellow,x+.05,y+.002,(z0+z1-.1)/2,.11,.006,z1-z0-.12)}
  // The red water cooler on the top step beside the wall, bottles on the cap.
  const red=M(0xb0202c,.45,.02,null),maroon=M(0x5a1722,.5,.02,null),cx=x0+.3,cz=z1-.36,cooler=[[.19,.34,.17,maroon],[.2,.05,.36,red],[.195,.06,.03,red]]
  for(const [r,hh,y,m] of cooler){const o=new T.Mesh(cy(r,hh,'y',cx,floor+y,cz,28,r*.94),m);o.castShadow=true;root.add(o)}
  for(const [bx0,c,k] of [[9.75,0xb01c22,.24],[9.98,0xe4e6e8,.2]]){const o=new T.Mesh(prep([cy(.036,k,'y',bx0,P+h+.036+k/2,z1-.05,16),cy(.022,.03,'y',bx0,P+h+.036+k+.015,z1-.05,12)]),M(c,.35,.1,null));o.castShadow=true;root.add(o)}
 }
 // ---- Signs. Drawn once each, hung flat on a wall: face 0 toward the rear of
 // the station, 1 toward the track from the unload side, -1 from the load side.
 const sign=(w,h,x,y,z,face,draw,{t=.012,px=420,alpha=false}={})=>{const tex=canvasTex(Math.round(w*px),Math.round(h*px),draw),m=new T.MeshStandardMaterial({map:tex,roughness:.45,transparent:false,alphaTest:alpha?.5:0,side:alpha?T.DoubleSide:T.FrontSide}),o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=face===0?-pi/2:face===1?0:pi;if(!alpha){const b=B(root,M(0xd8d8d4,.5,.1,null),x+(face===0?t/2+.001:0),y,z-(face===0?0:face*(t/2+.001)),face===0?t:w,h,face===0?w:t);b.castShadow=false}root.add(o);return o}
 const text=(g,lines,x,y,lh)=>{g.textAlign='center';for(const l of lines){g.fillText(l,x,y);y+=lh}}
 const notice=(w,h,lines,big)=>(g,W,H)=>{g.fillStyle='#f3f1ec';g.fillRect(0,0,W,H);g.fillStyle='#c3212b';g.fillRect(6,6,W-12,H*.24);g.fillStyle='#fff';g.font=`bold ${H*.19|0}px Arial`;g.textAlign='center';g.fillText('NOTICE',W/2,H*.205);g.fillStyle='#1c1c1c';g.font=`bold ${big}px Arial`;text(g,lines,W/2,H*.42,big*1.32)}
 for(const z of [-1.98,2.02])sign(.96,.72,front-.02,P+2.44,z,0,(g,W,H)=>{notice(.96,.72,['PHONE OUT','MEANS THE','RIDE STOPS'],44)(g,W,H);g.font='15px Arial';g.fillText('Violators will be asked to leave the park',W/2,H*.93)})
 sign(2.5,.78,front-.02,P+3.46,0,0,(g,W,H)=>{g.fillStyle='#3d1d18';g.fillRect(0,0,W,H);g.strokeStyle='#d2a24b';g.lineWidth=7;g.strokeRect(10,10,W-20,H-20);g.fillStyle='#e6b95c';g.font='bold 60px Georgia';g.textAlign='center';g.fillText('El Toro',W/2,78);g.fillStyle='#e9d9b6';g.font='27px Georgia';text(g,['Please secure all loose articles. Pull down your lap bar and fasten your seat belt.','Keep your head, hands, arms, legs and feet inside the train at all times.','Remain seated until the train has come to a complete stop and the bar is released.','Failure to comply with the above instructions could result in serious injury.'],W/2,136,44)})
 // On the booth's half wall, toward the track.
 sign(.42,.94,11.62,P+.98,booth.z1+.026,1,(g,W,H)=>{g.fillStyle='#f1efea';g.fillRect(0,0,W,H);g.fillStyle='#c3212b';g.fillRect(5,5,W-10,56);g.fillStyle='#fff';g.font='bold 42px Arial';g.textAlign='center';g.fillText('NOTICE',W/2,48);g.fillStyle='#22336b';g.font='bold 21px Arial';text(g,['Loose Articles','Are Not Permitted','On This Ride'],W/2,92,25);g.strokeStyle='#c3212b';g.lineWidth=3;for(let i=0;i<4;i++){g.beginPath();g.arc(30+i*39,176,15,0,7);g.stroke();g.beginPath();g.moveTo(20+i*39,187);g.lineTo(40+i*39,165);g.stroke()}g.fillStyle='#222';g.font='15px Arial';text(g,['If You Remove Or Use','Any Article Such As A','Phone Or Camera While','On This Ride, You Will Be','Ejected From The Park','Without Refund','','No Warnings.','No Exceptions.'],W/2,222,18.5)},{px:420})
 sign(.42,.42,12.3,P+1.2,booth.z1+.026,1,(g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle='#4a1f2c';g.beginPath();g.ellipse(W/2,H/2,W*.48,H*.4,0,0,7);g.fill();g.fillStyle='#eadfd2';g.beginPath();g.ellipse(W/2,H/2,W*.44,H*.36,0,0,7);g.fill();g.fillStyle='#4a1f2c';g.font='bold 20px Georgia';text(g,['No bags of any','kind may be taken','on El Toro','including fanny packs'],W/2,H*.36,22)},{alpha:true})
 // "Please exit quickly": brown shields on the unload wall, the hand pointing
 // to the rear corner.
 const shield=(x,y,z,face,col='#7c1d1c')=>sign(.52,.78,x,y,z,face,(g,W,H)=>{g.clearRect(0,0,W,H);const s=(k,c)=>{g.fillStyle=c;g.beginPath();g.moveTo(W*k,H*k*.8);g.lineTo(W*(1-k),H*k*.8);g.lineTo(W*(1-k),H*.74);g.quadraticCurveTo(W*(1-k),H*(.9-k*.4),W/2,H*(1-k*.7));g.quadraticCurveTo(W*k,H*(.9-k*.4),W*k,H*.74);g.closePath();g.fill()};s(.01,'#2b1a10');s(.05,'#c99a3c');s(.08,col);g.fillStyle='#f0dcae';g.font='bold 25px Georgia';text(g,['PLEASE'],W/2,70,30);g.font='bold 58px Georgia';text(g,['EXIT'],W/2,130,30);g.font='bold 25px Georgia';text(g,['QUICKLY'],W/2,166,30);const d=face===1?-1:1;g.save();g.translate(W/2,H*.68);g.scale(d,1);g.fillRect(-48,-10,56,24);g.fillRect(4,-10,46,10);g.beginPath();g.arc(-30,-12,9,0,7);g.fill();g.restore()},{alpha:true})
 for(const x of [4.95+.1,-.75+2.9-.05,-3.65,-6.55])shield(x,P+2.18,left+.015,1);shield(rear+.015,P+2.2,-2.75,0).rotation.y=pi/2
 // Lit EXIT signs.
 const exit=(x,y,z,face)=>{const o=sign(.34,.2,x,y,z,face,(g,W,H)=>{g.fillStyle='#f4f2ea';g.fillRect(0,0,W,H);g.fillStyle='#d01e22';g.font=`bold ${H*.72|0}px Arial`;g.textAlign='center';g.fillText('EXIT',W/2,H*.76)});o.material.emissive=new T.Color(0xffffff);o.material.emissiveMap=o.material.map;o.material.emissiveIntensity=.45;return o}
 exit(front-.03,P+3.2,4.84,0);{const o=exit(rear+.03,P+3.35,4.92,0);o.rotation.y=pi/2}exit((station.exitDoor.x0+station.exitDoor.x1)/2,P+2.86,left+.03,1)
 // Fire extinguisher, hose coil and socket on the pier beside the booth, the
 // trash can, the dark rail along the unload wall.
 {
  const x=7.95,z=left+.06,ring=[];for(let i=0;i<7;i++)ring.push(new T.TorusGeometry(.24+i%3*.018,.014,6,26).scale(.86,1.1,1).translate(x+(i%2)*.012,P+1.02-i*.006,z+.05+i*.012));root.add(new T.Mesh(prep(ring),M(0x17181a,.7,.05,null)));B(root,S.grey,x,P+1.42,z+.02,.12,.2,.08);B(root,M(0xc4511c,.5,.05,null),x-.12,P+.52,z+.1,.09,.12,.08)
  const ex=new T.Mesh(prep([cy(.075,.4,'y',5.02,P+1.02,left+.1,18),cy(.03,.08,'y',5.02,P+1.26,left+.1,12)]),M(0xb5161b,.35,.1,null));ex.castShadow=true;root.add(ex)
  const can=new T.Mesh(prep([cy(.29,.86,'y',-7.2,P+.43,left+.38,30,.26),cy(.31,.1,'y',-7.2,P+.9,left+.38,30)]),M(0x1c1d1e,.55,.1,null));can.castShadow=true;root.add(can)
  for(const y of [.45,.78,1.06])beam(root,iron,[-9.3,P+y,left+.16],[-11.6,P+y,left+.16],.05,.05);for(const x of [-9.3,-10.45,-11.6])beam(root,iron,[x,P,left+.16],[x,P+1.09,left+.16],.05,.05)
 }
 // ---- Ceiling: brown boards on beams across the hall, fans and lamps.
 const glow=new T.MeshStandardMaterial({color:0xfff6e4,emissive:0xffe2b0,emissiveIntensity:1,roughness:.4}),fans=[]
 {
  const cm=new T.MeshStandardMaterial({map:S.deckM.map,color:0xa07a62,roughness:.9,emissive:0x2a1c14,emissiveIntensity:.5}),g=new T.PlaneGeometry(front-rear,right-left).rotateX(pi/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i)*(right-left)/.9,uv.getX(i)*(front-rear)/2.4)
  const o=new T.Mesh(g,cm);o.position.set((front+rear)/2,ceiling,(left+right)/2);o.receiveShadow=true;root.add(o)
  for(let x=rear+1.4;x<front;x+=2.9)B(root,brown,x,ceiling-.13,(left+right)/2,.2,.26,right-left)
  for(const x of [11.2,5.4,-.4,-6.2,-12])for(const z of [-2,3.6]){
   if((x<0)===(z<0)){const h=new T.Group();h.position.set(x,ceiling-.72,z);h.userData.keep=true;root.add(h);const w=M(0xe9e7e0,.5,.05,null);beam(root,w,[x,ceiling,z],[x,ceiling-.66,z],.03,.03,{round:true});const f=new T.Mesh(prep([cy(.11,.13,'y',0,0,0,20),...[0,1,2,3].map(i=>new T.BoxGeometry(.62,.012,.13).translate(.42,0,0).rotateX(.18).rotateY(i*pi/2))]),w);h.add(f);fans.push(f)}
   else{beam(root,iron,[x,ceiling,z],[x,ceiling-.5,z],.025,.025,{round:true});const l=new T.Mesh(cy(.2,.1,'y',x,ceiling-.55,z,22,.24),iron);root.add(l);const q=new T.Mesh(cy(.2,.02,'y',x,ceiling-.61,z,22),glow);root.add(q)}
  }
 }
 // Speakers in the corners.
 for(const [x,z] of [[front-.15,3],[rear+.2,2.9],[front-.15,-2.95]]){const o=new T.Mesh(cy(.13,.2,'x',x,P+3.2,z,18,.07),M(0x9a7a5c,.6,.05,null));root.add(o)}
 // ---- The roof: clay tiles either side of the ridge, the tower over the front.
 {
  const tileTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#7e3418';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=.86+rnd()*.3,q=g.createLinearGradient(x*64,0,x*64+64,0);for(const [k,c] of [[0,'74,28,14'],[.22,'184,88,48'],[.5,'214,112,66'],[.78,'170,76,40'],[1,'60,22,12']])q.addColorStop(k,`rgb(${c.split(',').map(n=>Math.min(255,n*v|0))})`);g.fillStyle=q;g.fillRect(x*64,y*64,64,60);g.fillStyle='rgba(40,14,8,.8)';g.fillRect(x*64,y*64+58,64,6)}},true)
  const tileM=new T.MeshStandardMaterial({map:tileTex,roughness:.85}),over=.62
  const slope=(z0,y0,z1,y1,a,b)=>{const l=Math.hypot(z1-z0,y1-y0),g=new T.BufferGeometry(),n=z0<z1?1:-1;g.setAttribute('position',new T.Float32BufferAttribute([a,y0,z0,b,y0,z0,b,y1,z1,a,y1,z1],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,(b-a)/.9,0,(b-a)/.9,l/1.3,0,l/1.3],2));g.setIndex(n>0?[0,2,1,0,3,2]:[0,1,2,0,2,3]);g.computeVertexNormals();const m=tileM.clone();m.side=T.DoubleSide;const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;root.add(o)}
  const fall=(ridge-eaves)/(right+sideWall-ridgeZ),yo=eaves+.1-over*fall
  slope(left-sideWall-over,yo,ridgeZ,ridge+.1,rear-.2,front+.95);slope(right+sideWall+over,yo,ridgeZ,ridge+.1,rear-.2,front+.95)
  for(const z of [left-sideWall-over+.06,right+sideWall+over-.06])B(root,brown,(rear+front)/2+.35,yo-.03,z,front-rear+1.1,.14,.1)
  for(let x=rear;x<front+.8;x+=.42){const o=new T.Mesh(cy(.11,.42,'x',x+.2,ridge+.1,ridgeZ,10),M(0xb25a34,.8,0,null));root.add(o)}
  const tx=12.6,tz=ridgeZ,w=4
  for(const [y0,y1,ww] of [[9.6,14.3,w],[14.3,14.6,w+.5]])block([[tx-ww/2,tx+ww/2,y0,y1,tz-ww/2,tz+ww/2]],stucco,2.6)
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const o=new T.Mesh(new T.ShapeGeometry(new T.Shape([[-.62,0],[.62,0],[.62,1.5],...Array.from({length:11},(_,i)=>{const a=(i+1)/12*pi;return [Math.cos(a)*.62,1.5+Math.sin(a)*.62]}),[-.62,1.5]].map(p=>new T.Vector2(...p)))),M(0x2a211b,.95,0,null));o.position.set(tx+dx*(w/2+.012),11.5,tz+dz*(w/2+.012));o.rotation.y=Math.atan2(dx,dz);root.add(o)}
  const dome=new T.Mesh(new T.SphereGeometry(1.72,30,14,0,pi*2,0,pi/2),tileM);dome.position.set(tx,14.6,tz);dome.castShadow=true;root.add(dome);beam(root,iron,[tx,16.2,tz],[tx,17.2,tz],.06,.06,{round:true});B(root,iron,tx,16.9,tz,.05,.05,.5)
 }
 // ---- Stairs: concrete treads on stringers, silver rails; the way in from
 // the rear and the way out beside the building, and the deck between.
 {
  const E=stairs.exit.flights[0],A=stairs.load.flights[0]
  for(const f of [A,E]){
   const px=k=>f.x+f.dx*k*f.g,run=f.n-1
   for(let i=0;i<f.n;i++){B(root,concrete,px(i),f.y+f.h*(i+1)-.04,f.z,f.g+.03,.08,f.w);if(i<f.n-1)B(root,yellow,px(i)-f.dx*(f.g/2-.03),f.y+f.h*(i+1)+.001,f.z,.05,.003,f.w-.06,{shadow:false})}
   for(const k of [-1,1]){const z=f.z+k*(f.w/2+.02),a=[px(-.5),f.y-.1,z],b=[px(run+.5),f.y+f.h*f.n-.18,z];beam(root,brownWood,a,b,.08,.34);for(const h of [.5,1.02])beam(root,zinc,[px(0),f.y+f.h+h,z],[px(run),f.y+f.h*f.n+h,z],.045,.045,{round:true});for(let i=0;i<=4;i++){const q=i/4*run;beam(root,zinc,[px(q),f.y+f.h*(q+1),z],[px(q),f.y+f.h*(q+1)+1.02,z],.045,.045,{round:true})}}
  }
  // The deck behind the rear wall, on posts, with its rails.
  block([[-20.6,rear-.68,P-.2,P,4,5.9],[-15.7,-12.7,P-.2,P,-5.2,left-sideWall]],slabM,3.2)
  for(const [x,z] of [[-20.3,4.1],[-20.3,5.8],[-17.6,4.1],[-17.6,5.8],[-15.5,-5.1],[-12.9,-5.1]])B(root,brownWood,x,(P-.2+ground(x,z))/2,z,.2,P-.2-ground(x,z),.2)
  railing(root,[[-20.5,P,4.05],[rear-.72,P,4.05]],{pickets:.118});railing(root,[[-20.5,P,5.85],[rear-.72,P,5.85]],{pickets:.118});railing(root,[[-15.62,P,left-sideWall-.05],[-15.62,P,-5.12],[-12.8,P,-5.12]],{pickets:.118})
 }
 // ---- The queue's yard behind the station: runs of rail under a shade roof.
 {
  const {near,far,top,width,runs}=yard,pipe=(x0,z0,x1,z1)=>railing(root,Array.from({length:Math.max(2,Math.round(Math.abs(x1-x0)/6)+1)},(_,i,l)=>{const n=Math.max(2,Math.round(Math.abs(x1-x0)/6)+1)-1,x=x0+(x1-x0)*i/n,z=z0+(z1-z0)*i/n;return [x,ground(x,z),z]}),{h:1.02,mid:[.52],post:2.2})
  for(let i=0;i<=runs;i++){const z=top-width/2+i*width,open=i===0||i===runs?null:i%2?'far':'near';pipe(open==='near'?near-1.1:near+.55,z,open==='far'?far+1.1:far-.55,z)}
  pipe(near+.55,top+width/2,near+.55,top+(runs-1.5)*width);pipe(far-.55,top-width/2,far-.55,top+(runs-.5)*width)
  const cx=(near+far)/2,cz=top+(runs-1)*width/2,roof=M(0x7f3a26,.85,.02),w=near-far+2,d=runs*width+1.4
  for(const x of [near+.7,cx+3.6,cx-3.6,far-.7])for(const z of [cz-d/2+.2,cz+d/2-.2]){const y=ground(x,z);beam(root,brownWood,[x,y-.2,z],[x,y+3,z],.2,.2)}
  for(const k of [-1,1]){const y=ground(cx,cz)+3.35,o=B(root,roof,cx,y,cz+k*d/4,w,.08,d/2+.3);o.rotation.x=k*.2}
 }
 batch(root)
 let last=0
 function update(s){
  gates.forEach((g,r)=>{g.rotation.y=(s.gates[r]??0)*1.45})
  const dt=Math.max(0,Math.min(.2,s.time-last));last=s.time;if(s.desk.power)for(const f of fans)f.rotation.y+=dt*3.4
 }
 return {...S,root,gates,glow,update,stucco,plaster,brown,iron,worldUV,sign}
}
