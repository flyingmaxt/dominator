// Hydra's station in three.js: the plum arched roof on its round columns
// with the lower roof over the queue beside it, the platform with its steel
// edges and yellow bands, the pipe rails and loading gates, the cubbies, the
// booth's shell, the kiosk, the stairs and what the deck stands on. The
// floor and the front gate are in floor.js, the booth's desk in booth.js.
//
// The roof's shape is the laser scan's, the rest is measured in the player's
// front-row video with its lens fitted to that roof (platform.js holds the
// numbers the simulator uses too). What the camera never sees, the booth's
// front and far walls, the rails around the queue's lanes and the exit
// stairs, is an estimate.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {P,RAIL,CARS,rowX,ground} from './track.js'
import {station} from './platform.js'
import {stairs} from './stairs.js'
import {room} from './power.js'
import {steel,cy,extrude,prep} from './steel.js'
import {makeFloor} from './floor.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI
// The roofs' undersides across the track, [z, height above the rails].
const upper=[[-6.75,6.26],[-6,6.52],[-5.25,6.81],[-4.5,7.06],[-3.75,7.25],[-3,7.4],[-2.25,7.49],[-1.5,7.55],[-.75,7.55],[0,7.52],[.75,7.44],[1.5,7.32],[2.25,7.13],[3,6.88],[3.75,6.61],[4.5,6.27],[5.25,5.86],[6,5.39],[6.75,4.84],[7.5,4.23],[8.25,3.44],[9,2.86]]
const lower=[[-10.8,3.02],[-10.2,3.22],[-9.6,3.43],[-8.8,3.79],[-8,4.15],[-7.2,4.42],[-6.4,4.58],[-5.6,4.85],[-5.1,4.84],[-4.65,4.76]]
const roofX=[-8.3,9.6],arches=[-5.88,-.87,4.14,9.15],inner=-5.55,outer=-8.4,exitLine=7.7
const boothRoof=[[1.72,4.14],[2.15,4.2],[2.6,4.22],[3.2,4.17],[3.8,4.05],[4.35,3.88],[4.9,3.64],[5.4,3.38],[6,3.1]]
const at=(line,z)=>{let i=0;while(i<line.length-2&&line[i+1][0]<z)i++;const [a,b]=[line[i],line[i+1]];return RAIL+a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0])}
export const roofAt=z=>at(upper,z)
// The booth's glass: sill and head, how far the track side leans out from
// one to the other, and where the windows on both ends stop: the same toward
// the platform and toward the ride (the player).
export const glass={sill:P+1.3,head:P+2.75,lean:.5,back:4.47}
export function buildStation(world,st){
 const S=steel(st),{M,B,beam,canvasTex,batch,link,rnd,plateS,zinc,dark,white,concrete,grey,chrome}=S
 const root=new T.Group();world.add(root)
 const {booth,front,rear,nose,strip,band,edge}=station
 // ---- Paints and surfaces.
 const plumC=0x8a7090,plum=S.paint(plumC,{roughness:.5,metalness:.1},{amount:.05,streak:.1}),plumS=new T.MeshStandardMaterial({color:plumC,roughness:.5,metalness:.1}),lime=M(0x8fc43a,.5,.05,null),flash=M(0x9a9da0,.4,.5,null),cream=M(0xcfc096,.8,.02,null),silver=M(0xa9adae,.42,.65,null),edgeM=M(0x8f9190,.5,.45,null),panelG=M(0x9ba1a4,.6,.12),panelD=M(0x7e8488,.6,.12)
 const slabTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#98928a';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const v=rnd();g.fillStyle=v<.5?`rgba(70,64,58,${rnd()*.1})`:`rgba(214,206,192,${rnd()*.13})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*3,1+rnd()*3)}for(let i=0;i<26;i++){g.fillStyle=`rgba(60,54,50,${.03+rnd()*.07})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,10+rnd()*60,8+rnd()*34,rnd()*3,0,7);g.fill()}g.strokeStyle='rgba(60,54,48,.55)';g.lineWidth=2;g.strokeRect(0,0,w,h)},true)
 const yellowTex=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#c08d2c';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){const v=rnd();g.fillStyle=v<.55?`rgba(120,96,66,${rnd()*.22})`:`rgba(218,166,62,${rnd()*.2})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,4+rnd()*44,3+rnd()*14,(rnd()-.5)*.5,0,7);g.fill()}for(let i=0;i<900;i++){g.fillStyle=`rgba(96,86,74,${rnd()*.35})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*5,1+rnd()*2)}},true)
 const worldUV=(g,k)=>{const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++)Math.abs(n.getY(i))>.5?uv.setXY(i,p.getX(i)/k,p.getZ(i)/k):Math.abs(n.getX(i))>.5?uv.setXY(i,p.getZ(i)/k,p.getY(i)/k):uv.setXY(i,p.getX(i)/k,p.getY(i)/k);return g}
 const slabM=new T.MeshStandardMaterial({map:slabTex,roughness:.88}),yellowM=new T.MeshStandardMaterial({map:yellowTex,roughness:.72})
 const block=(list,m,k)=>{const o=new T.Mesh(worldUV(prep(list.map(([x0,x1,y0,y1,z0,z1])=>new T.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2))),k),m);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 // ---- The deck: concrete .19 m thick at the edges along the train, where
 // the floor swings in under it, deeper behind.
 const [s0,s1]=strip,[b0,b1]=band,e=stairs.exit.flights[0],l=stairs.load.flights[0],loadTop=l.x+(l.n-.5)*l.g,exitTop=e.x+(e.n-.5)*e.g
 const under=P-.19,deep=P-.3
 block([[rear,front,under,P-.004,-10.4,s0],[rear,front,under,P-.004,s1,7.35],[front,nose,under,P-.004,-10.1,-3],[loadTop,2.05,deep,P-.004,-14.1,-10.4],[exitTop,5.5,deep,P-.004,7.35,9.35]],slabM,2.4)
 block([[rear+.05,front-.05,P-.006,P,b0[0],b0[1]],[rear+.05,front-.05,P-.006,P,b1[0],b1[1]]],yellowM,1.7)
 // Stainless along both edges, a folded lip down the front of it.
 for(const [a,b] of [[-edge,s0],[edge,s1]]){B(root,edgeM,(rear+front)/2,P-.002,(a+b)/2,front-rear,.012,Math.abs(b-a));B(root,edgeM,(rear+front)/2,P-.1,a,front-rear,.2,.014);for(let x=rear+.6;x<front;x+=1.22)B(root,dark,x,P+.0045,(a+b)/2,.006,.001,Math.abs(b-a),{shadow:false})}
 // A square bar bolted down across the yellow at both of its ends.
 for(const x of station.bars)for(const k of [-1,1]){B(root,zinc,x,P+.03,k*2.21,.065,.06,1.36);B(root,dark,x,P+.03,k*1.527,.03,.026,.003,{shadow:false});for(const q of [-.45,.45]){const o=new T.Mesh(cy(.011,.012,'y',x,P+.064,k*2.21+q,8),grey);root.add(o)}}
 // Beams, cream along the ends and the outside, and legs down to the ground.
 const under2=P-.3
 for(const k of [-1,1])B(root,dark,(rear+front)/2,P-.34,k*1.92,front-rear-.1,.3,.16)
 const rim=[[rear+.02,-10.3,rear+.02,-1.62],[rear+.02,1.62,rear+.02,7.3],[front-.06,-3,front-.06,-1.62],[front-.06,1.62,front-.06,7.3],[rear,-10.32,loadTop,-10.32],[2.05,-10.3,nose,-10.02],[nose-.06,-10.05,nose-.06,-3.05],[front,-3.06,nose,-3.06],[rear,7.28,exitTop,7.28],[5.5,7.28,front,7.28]]
 for(const [x0,z0,x1,z1] of rim)B(root,cream,(x0+x1)/2,P-.33,(z0+z1)/2,Math.abs(x1-x0)+.12,.3,Math.abs(z1-z0)+.12)
 // Grey split-face block under the rear end beside the track, wire mesh and
 // columns further out; dark mesh down either side of the pit.
 const blockTex=canvasTex(512,256,(g,w,h)=>{g.fillStyle='#5d5852';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<4;x++){const v=(rnd()-.5)*26,X=x*128+(y%2)*64;g.fillStyle=`rgb(${146+v|0},${139+v|0},${128+v|0})`;g.fillRect(X+3,y*64+3,122,58);for(let i=0;i<34;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,250,235'},${rnd()*.14})`;g.fillRect(X+4+rnd()*104,y*64+4+rnd()*46,4+rnd()*18,2+rnd()*12)}}},true)
 const blockM=new T.MeshStandardMaterial({map:blockTex,roughness:.95})
 {const w=worldUV(prep([[rear+.02,-5.8,-1.6],[rear+.02,1.6,5.4]].map(([x,a,b])=>new T.BoxGeometry(.2,P-.4,b-a).translate(x+.12,(P-.4)/2,(a+b)/2))),1),uv=w.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/1.6,uv.getY(i)/.8);const o=new T.Mesh(w,blockM);o.castShadow=o.receiveShadow=true;root.add(o)}
 const pitM=link('#2b2f31','#0c0d0e',1.4),wireM=link('#26292b','#0d0e0f'),chainM=link('#a9aeb1','#4b5052',.7)
 const mesh=(m,a,b,y0,y1,k=.36)=>{const w=Math.hypot(b[0]-a[0],b[1]-a[1]),o=new T.Mesh(new T.PlaneGeometry(w,y1-y0),m);const uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/k,uv.getY(i)*(y1-y0)/k);o.position.set((a[0]+b[0])/2,(y0+y1)/2,(a[1]+b[1])/2);o.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);o.receiveShadow=true;root.add(o);return o}
 for(const k of [-1,1])mesh(pitM,[rear+.1,k*1.8],[front-.1,k*1.8],.15,P-.45)
 const legs=[[rear+.35,-9.9],[rear+.35,6.9],[12.5,-9.7],[12.5,-3.4],[front-.35,-3.4],[front-.35,-1.95],[front-.35,1.95],[-.87,6.9],[4.14,6.9],[3.04,-10.1],...arches.map(x=>[x,outer]),[arches[0],inner],[arches[3],inner],[4.14,inner],[-.87,inner]]
 for(const [x,z] of legs){const y=ground(x,z);if(x>4&&z>3)continue;B(root,x>12||x>front-.6?cream:plum,x,(y+P-.35)/2-.1,z,.3,P-.15-y,.3)}
 for(const [a,b] of [[[rear+.1,-10.2],[rear+.1,-5.8]],[[rear+.1,5.4],[rear+.1,7.2]],[[rear+.1,-10.25],[loadTop,-10.25]],[[2.2,-10.15],[nose-.1,-10]],[[nose-.1,-10],[nose-.1,-3.1]],[[nose-.1,-3.1],[front,-3.1]],[[rear+.1,7.2],[3.5,7.2]]]){const g=Math.min(ground(...a),ground(...b));mesh(wireM,a,b,g,P-.45)}
 // ---- Rails. Silver square posts, a round top rail and thin pickets.
 const up=(m,x,z,h,w=.05)=>beam(root,m,[x,P,z],[x,P+h,z],w,w)
 function pickets(a,b,{h=1.07,every=.125,posts=1.9,y=P,ends=true}={}){
  const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/every)),m=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/posts)),q=k=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k]
  beam(root,silver,[a[0],y+h,a[1]],[b[0],y+h,b[1]],.05,.05,{round:true});for(const v of [.1,h-.16])beam(root,silver,[a[0],y+v,a[1]],[b[0],y+v,b[1]],.034,.034)
  for(let i=1;i<n;i++){const [x,z]=q(i/n);beam(root,silver,[x,y+.1,z],[x,y+h-.16,z],.016,.016,{shadow:false})}
  for(let i=0;i<=m;i++){const [x,z]=q(i/m);if(!ends&&(!i||i===m))continue;beam(root,silver,[x,y,z],[x,y+h,z],.05,.05);B(root,silver,x,y+.006,z,.12,.012,.12)}
 }
 function pipes(a,b,{h=[.52,1.05],posts=2,mat=silver}={}){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.round(l/posts))
  for(const v of h)beam(root,mat,[a[0],P+v,a[1]],[b[0],P+v,b[1]],.046,.046,{round:true})
  for(let i=0;i<=m;i++){const x=a[0]+(b[0]-a[0])*i/m,z=a[1]+(b[1]-a[1])*i/m;beam(root,mat,[x,P,z],[x,P+h.at(-1),z],.05,.05,{round:true});const o=new T.Mesh(cy(.07,.012),mat);o.position.set(x,P+.006,z);root.add(o)}
 }
 // The loading gates: to each row a leaf that swings toward the train and a
 // fixed length of the same fence; on the post it shuts against the white
 // box of its magnet.
 const gates=[],gz=station.gateZ,hw=station.gateW/2
 // A leaf w wide from its hinges: a round frame with thin pickets, the
 // magnet's plate at the top of the far side.
 const swing=(leaf,w)=>{
  const frame=new T.TubeGeometry(new T.CatmullRomCurve3([[.03,.14,0],[.03,.9,0],[.05,1,0],[.12,1.04,0],[w-.1,1.04,0],[w-.02,1,0],[w,.9,0],[w,.14,0],[w-.02,.1,0],[.05,.1,0]].map(p=>V(...p)),true,'catmullrom',.2),60,.021,8),list=[frame]
  for(let x=.15;x<w-.05;x+=.115)list.push(cy(.0075,.94,'y',x,.57,0,6))
  for(const y of [.3,.86])list.push(cy(.028,.07,'y',.0,y,0,10));list.push(new T.BoxGeometry(.012,.2,.075).translate(w+.012,.98,-.03))
  const o=new T.Mesh(prep(list),silver);o.castShadow=o.receiveShadow=true;leaf.add(o)
 }
 for(let r=0;r<CARS;r++){
  const c=station.gate(r),x0=c-hw,x1=c+hw
  up(silver,x0-.035,gz,1.12,.065);up(silver,x1+.035,gz,1.12,.065);for(const x of [x0-.035,x1+.035])B(root,silver,x,P+.006,gz,.15,.012,.15)
  B(root,white,x1+.02,P+.98,gz-.055,.11,.2,.07);B(root,dark,x1-.03,P+.98,gz-.02,.012,.16,.03);beam(root,S.conduit,[x1+.055,P,gz-.05],[x1+.055,P+.88,gz-.05],.02,.02,{round:true})
  const end=r?station.gate(r-1)-hw-.07:7.25;if(end-x1>.3)pickets([x1+.07,gz],[end,gz],{ends:false,h:1.05})
  const leaf=new T.Group();leaf.position.set(x0,P,gz);leaf.userData.keep=true;root.add(leaf)
  swing(leaf,2*hw-.05);gates.push(leaf)
  // Between two rows' lanes.
  pickets([c+.915,gz-.06],[c+.915,station.cornerZ],{h:1.05})
 }
 pickets([station.gate(7)-.915,gz-.06],[station.gate(7)-.915,station.cornerZ],{h:1.05});pickets([station.gate(7)-.915,gz],[station.gate(7)-hw-.07,gz],{h:1.05})
 // Along the walkway behind the lanes and round the last of the queue.
 // The outer rail runs from column to column.
 pipes([-5.45,-6.45],[9.25,-6.45]);pipes([-8.15,-7.4],[7.75,-7.4]);pipes([9.25,-6.45],[9.25,outer]);pipes([9.25,outer],[.55,outer]);pipes([-.87,outer],[-8.15,outer]);for(const x of [.55,-.95])pipes([x,outer],[x,-10.25])
 pickets([-8.15,-10.25],[-3,-10.25]);pickets([2,-10.25],[nose-.08,-9.98]);pickets([-3,-10.25],[-.95,-10.25]);pickets([.55,-10.25],[2,-10.25]);pickets([2,-10.25],[2,-14]);pickets([2,-14],[loadTop+.05,-14]);pickets([-3,-10.25],[-3,-11.85]);pickets([-3,-11.85],[loadTop+.05,-11.85])
 mesh(chainM,[nose-.08,-9.98],[nose-.08,-3.08],P+.08,P+1.05);mesh(chainM,[front+.1,-3.08],[nose-.08,-3.08],P+.08,P+1.05);pipes([nose-.08,-9.98],[nose-.08,-3.08],{h:[1.08]});pipes([nose-.08,-3.08],[7.62,-3.08],{h:[1.0]})
 // The heavy rail behind the train either side of the track, the
 // attendants' boxes on it, wire mesh under it.
 for(const [z0,z1] of [[-2.17,-10.2],[2.26,7.28]]){
  const k=Math.sign(z0),x=-8.2;beam(root,silver,[x,P+.98,z0],[x,P+.98,z1],.11,.11,{round:true});beam(root,silver,[x,P+.12,z0],[x,P+.12,z1],.05,.05,{round:true});mesh(chainM,[x,z0],[x,z1],P+.12,P+.95)
  const o=new T.Mesh(cy(.085,1.06,'y',x,P+.53,z0,20),silver);o.castShadow=true;root.add(o);B(root,silver,x,P+.01,z0,.26,.02,.26);for(let z=z0+k*1.6;k*z<=k*z1;z+=k*1.66)up(silver,x,z,.98,.07)
 }
 // Exit side: along the outer edge, open at the stairs.
 pickets([rear+.2,7.28],[exitTop-.05,7.28]);pickets([5.5,7.28],[front-.06,7.28]);pickets([front-.06,7.28],[front-.06,booth.z1+.04]);pickets([5.48,7.3],[5.48,9.3]);pickets([5.48,9.3],[exitTop,9.3])
 // The gate at the head of the exit stairs, UNLOADING GATES on the desk: hinged
 // by the fence, it swings out along it; its magnet on the post by the stairs
 // (its shape and place are taken from the loading gates).
 const way=new T.Group();way.position.set(5.43,P,7.28);way.rotation.y=pi;way.userData.keep=true;root.add(way)
 {const a=exitTop-.05;swing(way,5.43-a-.09);for(const x of [a,5.47])up(silver,x,7.28,1.12,.065);B(root,white,a+.02,P+.98,7.335,.11,.2,.07);B(root,dark,a+.055,P+.98,7.3,.012,.16,.03);beam(root,S.conduit,[a-.02,P,7.33],[a-.02,P+.88,7.33],.02,.02,{round:true})}
 // ---- The stairs: cream stringers, concrete treads, silver rails.
 for(const [f,h] of [[l,1],[e,1]]){
  const len=(f.n-1)*f.g,x0=f.x-f.g/2,x1=x0+f.n*f.g
  for(let i=0;i<f.n-1;i++){B(root,concrete,f.x+(i)*f.g,f.y+f.h*(i+1)-.035,f.z,f.g+.03,.07,f.w-.1);B(root,dark,f.x+i*f.g-f.g/2+.03,f.y+f.h*(i+1)+.001,f.z,.05,.003,f.w-.14,{shadow:false})}
  for(const k of [-1,1]){
   const z=f.z+k*(f.w/2-.02),a=[x0-.1,f.y-.02,z],b=[x1-.1,P-.12,z];beam(root,cream,a,b,.06,.32)
   for(const v of [.55,.98])beam(root,silver,[x0,f.y+f.h*.6+v,z],[x1-.05,P+v,z],.045,.045,{round:true})
   for(let i=0;i<=3;i++){const q=i/3;beam(root,silver,[x0+(x1-.1-x0)*q,f.y+(P-f.y)*q,z],[x0+(x1-.1-x0)*q,f.y+(P-f.y)*q+1,z],.045,.045,{round:true})}
  }
  B(root,concrete,x0-.5,f.y-.12,f.z,1.1,.26,f.w+.3)
 }
 // ---- The roofs. A curved sheet: seams along the station, panels .42 m wide.
 // The ceiling casts the shadow: shadows are drawn from back faces.
 function sheet(line,x0,x1,lift,m,down,k=.42){
  const pos=[],uv=[],idx=[];let run=0
  line.forEach(([z,h],i)=>{if(i)run+=Math.hypot(z-line[i-1][0],h-line[i-1][1]);for(const x of [x0,x1]){pos.push(x,RAIL+h+lift,z);uv.push(run/k,x/2.4)}if(i){const o=2*i;idx.push(...(down?[o-2,o-1,o,o,o-1,o+1]:[o-2,o,o-1,o,o+1,o-1]))}})
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const o=new T.Mesh(g,m);o.castShadow=down;o.receiveShadow=true;root.add(o);return o
 }
 const seams=(base,line)=>canvasTex(128,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);for(let i=0;i<200;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*.035})`;g.fillRect(rnd()*w,rnd()*h,3+rnd()*20,20+rnd()*90)}g.fillStyle=line;g.fillRect(0,0,4,h);g.fillRect(w-2,0,2,h);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,0,w,2)},true)
 const ceilM=new T.MeshStandardMaterial({map:seams('#8d8a92','#4c4852'),roughness:.75,metalness:0,emissive:0x2b2930}),roofM=new T.MeshStandardMaterial({map:seams('#59406f','#3b2a4c'),roughness:.45,metalness:.35})
 const roof=(line,x0,x1,thick,deepEnd,fascia=.42,side=plumS)=>{
  sheet(line,x0+.04,x1-.04,0,ceilM,true);sheet(line,x0,x1,thick,roofM,false)
  // The arched fascias at both ends with a grey flashing on top.
  const band=(a,b)=>new T.Shape([...line.map(([z,h])=>new T.Vector2(-z,h+b)),...[...line].reverse().map(([z,h])=>new T.Vector2(-z,h+a))])
  for(const [x,d] of [[x0,.07],[x1-.07,.07]]){
   const o=new T.Mesh(new T.ExtrudeGeometry(band(thick-fascia,thick),{depth:d,bevelEnabled:false}).rotateY(pi/2).translate(x,RAIL,0),plumS);o.castShadow=true;root.add(o)
   const t=new T.Mesh(new T.ExtrudeGeometry(band(thick-.01,thick+.05),{depth:d+.05,bevelEnabled:false}).rotateY(pi/2).translate(x-.025,RAIL,0),flash);root.add(t)
  }
  for(const [i,k] of [[0,-1],[line.length-1,1]]){const [z,h]=line[i];B(root,side,(x0+x1)/2,RAIL+h+thick-fascia/2,z+k*.03,x1-x0,fascia,.07);B(root,flash,(x0+x1)/2,RAIL+h+thick+.02,z+k*.05,x1-x0+.06,.05,.12)}
 }
 roof(upper,...roofX,.24);roof(lower,...roofX,.22);roof(boothRoof,booth.x0-.1,booth.x1+.42,.16,0,.3,S.white)
 // Arched beams under it, round columns with lime-green gussets.
 const rib=(line,x,d,w=.24,z0=-99,z1=99)=>{const q=line.filter(([z])=>z>=z0&&z<=z1),o=new T.Mesh(new T.ExtrudeGeometry(new T.Shape([...q.map(([z,h])=>new T.Vector2(-z,h-.01)),...[...q].reverse().map(([z,h])=>new T.Vector2(-z,h-d))]),{depth:w,bevelEnabled:false}).rotateY(pi/2).translate(x-w/2,RAIL,0),plum);o.castShadow=o.receiveShadow=true;root.add(o)}
 const discG=extrude(Array.from({length:19},(_,i)=>{const a=pi*i/18;return [Math.cos(a)*.46,-Math.sin(a)*.46]}),.03).rotateY(pi/2).translate(-.015,0,0)
 const disc=(x,y,z,turn=0,k=1)=>{const o=new T.Mesh(discG,lime);o.position.set(x,y,z);o.rotation.x=turn;o.scale.setScalar(k);o.castShadow=true;root.add(o)}
 const column=(x,z,y0,y1,r=.2)=>{const o=new T.Mesh(cy(r,y1-y0,'y',x,(y0+y1)/2,z,24),plum);o.castShadow=o.receiveShadow=true;root.add(o);const f=new T.Mesh(cy(r+.09,.04,'y',x,y0+.02,z,24),plumS);root.add(f)}
 // Load side: the inner line of columns carries both roofs and stands only
 // under the first and the last arch; between them a beam along the lower
 // roof carries short posts up to the upper one. The outer line stands under
 // every arch, as does the exit side's, outside the platform. Braces go up
 // and out to the arches' ends, a lime gusset in the corner of each.
 const gusset=(x,z,y,k,a0,a1,r=.44)=>{const p=[[0,0],...Array.from({length:11},(_,i)=>{const a=a0+(a1-a0)*i/10;return [Math.cos(a)*r,Math.sin(a)*r]})],o=new T.Mesh(extrude(p.map(([u,v])=>[-k*u,v]),.03).rotateY(pi/2).translate(x-.015,y,z),lime);o.castShadow=true;root.add(o)}
 const brace=(x,z,y,z1,y1,r)=>{beam(root,plum,[x,y,z],[x,y1,z1],r,r,{round:true});gusset(x,z,y+.02,Math.sign(z1-z),Math.atan2(y1-y,Math.abs(z1-z)),pi/2)}
 for(const [i,x] of arches.entries()){
  rib(upper,x,.36);rib(lower,x,.3,.22)
  const low=at(lower,inner),end=i===0||i===arches.length-1,slope=(line,z)=>Math.atan((at(line,z)-at(line,z-.4))/.4)
  if(end){column(x,inner,P,roofAt(inner)-.3,.22);B(root,plumS,x,low-.42,inner,.5,.36,.5);gusset(x,inner-.18,low-.3,-1,-pi/2,-slope(lower,inner));}
  else column(x,inner,low-.4,roofAt(inner)-.3,.19)
  gusset(x,inner-.16,roofAt(inner)-.36,-1,-pi/2,-slope(upper,inner))
  column(x,outer,P,at(lower,outer)-.25,.17);brace(x,outer,P+1.62,-9.95,at(lower,-9.95)-.22,.13)
  const g=ground(x,exitLine);column(x,exitLine,g,roofAt(exitLine)-.3,.18);brace(x,exitLine,P+1.95,8.72,roofAt(8.72)-.25,.14)
 }
 for(const [z,h,d] of [[-6.62,roofAt(-6.6)-.2],[8.82,roofAt(8.8)-.16],[inner,roofAt(inner)-.32,.34],[exitLine,roofAt(exitLine)-.36,.34],[-10.6,at(lower,-10.6)-.16],[outer,at(lower,outer)-.32,.32],[inner,at(lower,inner)-.4,.4]])B(root,plum,(roofX[0]+roofX[1])/2,h,z,roofX[1]-roofX[0]-.2,d??.3,.18)
 // Lights, speakers, conduit; black heaters on the columns.
 const glow=new T.MeshStandardMaterial({color:0xffffff,emissive:0xfff4e0,emissiveIntensity:1.6,roughness:.4}),lamps=[]
 for(const x of arches){
  for(const z of [-1.55,1.7]){const g=new T.Group();g.position.set(x-.2,roofAt(z)-.2,z);g.rotation.x=z>0?.12:-.05;root.add(g);B(g,white,0,0,0,.24,.09,.34);B(g,glow,0,-.05,0,.19,.012,.28).userData.keep=false;beam(g,dark,[.06,.04,0],[.12,.16,0],.03,.03)}
  beam(root,S.conduit,[x-.16,roofAt(-1.5)-.05,-1.5],[x-.16,roofAt(1.7)-.05,1.7],.025,.025,{round:true})
  for(const z of [-3.6,4]){const o=B(root,dark,x+1.9,roofAt(z)-.16,z,.2,.26,.3);o.rotation.x=z>0?-.35:.2}
  for(const [z,k] of [[exitLine,-1],[outer,1]]){const o=B(root,M(0x141618,.6,.3,null),x,P+2.36,z+k*.38,.3,.11,.5);o.rotation.x=k*.22}
 }
 beam(root,S.conduit,[roofX[0]+.3,roofAt(0)-.05,0],[roofX[1]-.3,roofAt(0)-.05,0],.03,.03,{round:true})
 // ---- Cubbies: a black frame, galvanized sides, four shelves; the half
 // toward the front is train 1's, the other train 2's, and one diamond-plate
 // door slides over either, the park's sign and a pull on it.
 const doors=[]
 {
  const blue=canvasTex(320,264,(g,w,h)=>{g.fillStyle='#2f2f8e';g.fillRect(0,0,w,h);g.strokeStyle='#e9ebf4';g.lineWidth=4;g.strokeRect(6,6,w-12,h-12);g.fillStyle='#f2f3fa';g.font='bold 31px Arial Narrow, Arial';g.textAlign='center';['Dorney Park and','Wildwater Kingdom','Assumes No Liability','for Loss of Items'].forEach((t,i)=>g.fillText(t,w/2,66+i*50,w-30))}),signM=new T.MeshStandardMaterial({map:blue,roughness:.45})
  const nums=[1,2].map(n=>new T.MeshStandardMaterial({map:canvasTex(64,64,(g,w,h)=>{g.fillStyle='#17181a';g.fillRect(0,0,w,h);g.fillStyle='#f4f4f0';g.font='bold 54px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(n,w/2,h/2+3)}),roughness:.5}))
  const frameM=M(0x17181a,.55,.3,null),sheet=M(0x9da1a0,.55,.45,null),slot=M(0x1c1d1e,.8,.1,null),h=1.52,shelves=[.12,.47,.82,1.16],plateD=new T.MeshStandardMaterial({map:S.diamond('#b9bdc0','#8e9295','#e2e5e7'),roughness:.38,metalness:.35,envMapIntensity:.9})
  for(const {x0,x1,z,d} of station.cubbies){
   const w=x1-x0,mx=(x0+x1)/2,z0=z,z1=z+d,half=w/2,zm=(z0+z1)/2
   for(const x of [x0+.025,x1-.025])for(const q of [z0+.025,z1-.025])B(root,frameM,x,P+h/2+.02,q,.05,h+.04,.05)
   for(const q of [z0+.025,z1-.025]){B(root,frameM,mx,P+h+.015,q,w,.05,.05);B(root,frameM,mx,P+.07,q,w,.035,.04)}
   B(root,sheet,mx,P+h+.045,zm,w,.012,d);for(const x of [x0+.006,x1-.006])B(root,sheet,x,P+h/2+.05,zm,.008,h-.08,d-.08);B(root,sheet,mx,P+h/2+.05,z1-.012,w-.08,h-.08,.008)
   for(const y of shelves){B(root,sheet,mx,P+y,zm+.02,w-.09,.012,d-.09);B(root,sheet,mx,P+y-.012,z0+.075,w-.09,.034,.01)}
   // The upright between the halves, slotted for the shelves' clips.
   B(root,sheet,mx,P+h/2+.05,z1-.03,.045,h-.1,.02);for(let y=.24;y<h-.05;y+=.115)B(root,slot,mx,P+y,z1-.041,.012,.075,.004,{shadow:false})
   B(root,sheet,mx,P+h/2+.05,z0+.09,.02,h-.1,.03)
   for(const [n,x] of [[0,x1-half*.5],[1,x0+half*.5]]){const o=new T.Mesh(new T.PlaneGeometry(.045,.045),nums[n]);o.position.set(x,P+h+.016,z0-.001);o.rotation.y=pi;root.add(o)}
   // The door runs in a track behind the frame's front rails.
   const door=new T.Group();door.position.set(x1-half*.5-.02,P,z0+.034);door.userData.keep=true;root.add(door)
   const dw=half-.03,dh=h-.09,o=new T.Mesh(new T.BoxGeometry(dw,dh,.004),plateD),uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*dw/.3,uv.getY(i)*dh/.3);o.position.y=dh/2+.085;o.castShadow=o.receiveShadow=true;door.add(o)
   const sg=new T.Mesh(new T.PlaneGeometry(.265,.215),signM);sg.position.set(-.02,1.235,-.0035);sg.rotation.y=pi;door.add(sg)
   B(door,zinc,dw/2-.045,.84,-.018,.016,.16,.016);for(const y of [.77,.91])B(door,zinc,dw/2-.045,y,-.009,.016,.014,.02)
   doors.push({door,open:x1-half*.5-.02,shut:x0+half*.5+.02})
  }
 }
 // ---- The booth's shell. booth.js puts the desk in it. Toward the track one
 // pane from corner to corner that leans out to its head, ribbed siding from
 // there up to the eave; at both ends a window just like each other runs from
 // the pane's corner to a solid wall, with nothing in front of any of them
 // (the player); the door beside the rear wall stands open on the exit side.
 const shell=new T.Group(),inside=[];root.add(shell)
 {
  const {x0,x1,z0,z1,door}=booth,{sill,head,lean,back}=glass,g=shell
  const wallM=S.paint(0x9aa2a5,{roughness:.6,metalness:.08},{amount:.04,streak:.08}),upperM=S.paint(0x7f888b,{roughness:.6,metalness:.1},{amount:.04,streak:.06}),inner=M(0xb9bcb8,.8,.02,null),trim=M(0xe9eae8,.45,.05,null)
  const rib=canvasTex(128,16,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,0);for(const [k,v] of [[0,'#6d767a'],[.05,'#5d666a'],[.1,'#98a1a5'],[.9,'#8d969a'],[.96,'#a8b1b5'],[1,'#6d767a']])q.addColorStop(k,v);c.fillStyle=q;c.fillRect(0,0,w,h)},true),sidingM=new T.MeshStandardMaterial({map:rib,roughness:.5,metalness:.2,side:T.DoubleSide})
  const clear=new T.MeshPhysicalMaterial({color:0x9fb4ba,transparent:true,opacity:.17,roughness:.03,metalness:0,envMapIntensity:1.1,depthWrite:false,side:T.DoubleSide})
  const t=.1,curb=.33,quadLater=[],zh=z0-lean,top=z=>at(boothRoof,z)-.01,doorTop=P+2.06
  // How far out the track side stands at height y.
  const out=y=>z0-lean*(y-sill)/(head-sill)
  const wall=(xa,xb,za,zb,ya,yb,m=wallM)=>B(g,m,(xa+xb)/2,(ya+yb)/2,(za+zb)/2,xb-xa,yb-ya,zb-za)
  // Below the sill, on a concrete curb.
  const base=(xa,xb,za,zb)=>{wall(xa,xb,za,zb,P+curb,sill-.04);wall(xa-.012,xb+.012,za-.012,zb+.012,P,P+curb,concrete)}
  base(x0,x1,z0,z0+t);base(x0,x0+t,z0+t,z1);base(x1-t,x1,z0+t,z1);base(x0+t,door.x0-.05,z1-t,z1);base(door.x1+.05,x1-t,z1-t,z1)
  {const m=new T.MeshStandardMaterial({map:rib,roughness:.55,metalness:.1,color:0xeef2f4});quadLater.push(()=>quad(m,[x0-.012,P+curb,z0-.004],[x1+.012,P+curb,z0-.004],[x1+.012,sill-.04,z0-.004],[x0-.012,sill-.04,z0-.004],.24,1))}
  // White caps along the sills.
  B(g,trim,(x0+x1)/2,sill-.02,z0+.04,x1-x0+.06,.04,.17);B(g,trim,x0+.03,sill-.02,(z0+back)/2,.13,.04,back-z0+.04);B(g,trim,x1-.03,sill-.02,(z0+back)/2,.13,.04,back-z0+.04)
  // The end walls in one piece each: up along the lean of the track side,
  // the roof's curve, the far wall, and round their window.
  for(const x of [x0,x1-t]){
   const ze=out(P+3.5),curve=Array.from({length:17},(_,i)=>{const z=ze+.02+(z1-ze-.02)*i/16;return [z,top(z)]})
   for(const [q,m] of [[[[zh,head],[ze,P+3.5],...curve,[z1,head]],upperM],[[[back,sill-.04],[back,head],[z1,head],[z1,sill-.04]],upperM]]){
    const o=new T.Mesh(new T.ExtrudeGeometry(new T.Shape(q.map(([z,y])=>new T.Vector2(-z,y))),{depth:t,bevelEnabled:false}).rotateY(pi/2).translate(x,0,0),m);o.castShadow=o.receiveShadow=true;g.add(o)
   }
  }
  // The far wall round the door.
  wall(x0+t,door.x0-.05,z1-t,z1,sill-.04,top(z1));wall(door.x1+.05,x1-t,z1-t,z1,sill-.04,top(z1));wall(door.x0-.05,door.x1+.05,z1-t,z1,doorTop+.05,top(z1))
  const quad=(m,a,b,c,d,ku=1,kv=1)=>{const q=new T.BufferGeometry(),l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),h=Math.hypot(d[0]-a[0],d[1]-a[1],d[2]-a[2]);q.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...d],3));q.setAttribute('uv',new T.Float32BufferAttribute([0,0,l/ku,0,l/ku,h/kv,0,h/kv],2));q.setIndex([0,1,2,0,2,3]);q.computeVertexNormals();const o=new T.Mesh(q,m);o.receiveShadow=true;g.add(o);return o}
  for(const f of quadLater)f()
  {const y=P+3.5,z=out(y);quad(sidingM,[x0-.02,head,zh],[x1+.02,head,zh],[x1+.02,y,z],[x0-.02,y,z],.3,1).castShadow=true}
  // The pane: one sheet, corner to corner. The end windows meet it.
  const e=.012;quad(clear,[x0+e,sill,z0+.02],[x1-e,sill,z0+.02],[x1-e,head,zh+.02],[x0+e,head,zh+.02])
  quad(clear,[x0+.03,sill,z0+.03],[x0+.03,sill,back],[x0+.03,head,back],[x0+.03,head,zh+.03]);quad(clear,[x1-.03,sill,z0+.03],[x1-.03,sill,back],[x1-.03,head,back],[x1-.03,head,zh+.03])
  // White trim: along the head all round, down the end of the rear window
  // and of the front one.
  B(g,trim,(x0+x1)/2,head,zh-.004,x1-x0+.06,.05,.03)
  for(const x of [x0-.008,x1+.008]){B(g,trim,x,head,(zh+back)/2,.03,.05,back-zh+.05);B(g,trim,x,(sill+head)/2,back,.03,head-sill+.05,.05)}
  // Inside: lining, floor, ceiling.
  const floorM=M(0x4a4d4d,.8,.05,null);inside.push(inner,floorM)
  const low=(x,z,w,d)=>B(g,inner,x,(P+sill-.05)/2,z,w,sill-.05-P,d);low((x0+x1)/2,z0+t+.003,x1-x0-.2,.006);for(const x of [x0+t+.003,x1-t-.003])low(x,(z0+z1)/2,.006,z1-z0-.2)
  B(g,inner,(door.x1+.06+x1-t)/2,(P+top(z1))/2,z1-t-.003,x1-t-door.x1-.06,top(z1)-P,.006)
  B(g,floorM,(x0+x1)/2,P+.004,(z0+z1)/2,x1-x0-.2,.008,z1-z0-.2);B(g,inner,(x0+x1)/2,head+.05,(zh+z1)/2+.02,x1-x0-.18,.03,z1-zh-.2)
for(const x of [x0+t+.002,x1-t-.002])B(g,inner,x,(sill+head)/2,(back+z1)/2,.006,head-sill+.06,z1-back-.1)
  // The door: a grey steel leaf with a narrow window, standing open.
  {
   const w=door.x1-door.x0,leaf=new T.Group();leaf.position.set(door.x0+.02,P+.02,z1+.02);g.add(leaf)
   const frameM=M(0x3f4547,.5,.3,null);for(const x of [door.x0-.025,door.x1+.025])B(g,frameM,x,(P+doorTop)/2,z1-t/2,.05,doorTop-P,t+.03);B(g,frameM,(door.x0+door.x1)/2,doorTop+.025,z1-t/2,w+.1,.05,t+.03)
   const h=doorTop-P-.04,ww=.13,wz=w-.21,y0=1.02,y1=1.86,d=.044
   for(const [za,zb,ya,yb] of [[.01,wz-ww/2,0,h],[wz+ww/2,w-.01,0,h],[wz-ww/2,wz+ww/2,0,y0],[wz-ww/2,wz+ww/2,y1,h]])B(leaf,upperM,0,(ya+yb)/2,(za+zb)/2,d,yb-ya,zb-za)
   const gl=new T.Mesh(new T.BoxGeometry(.008,y1-y0,ww),clear);gl.position.set(0,(y0+y1)/2,wz);leaf.add(gl)
   for(const k of [-1,1]){for(const z of [wz-ww/2-.012,wz+ww/2+.012])B(leaf,frameM,k*.024,(y0+y1)/2,z,.008,y1-y0+.05,.024);for(const y of [y0-.012,y1+.012])B(leaf,frameM,k*.024,y,wz,.008,.024,ww+.05);beam(leaf,zinc,[k*.055,1,w-.07],[k*.055,1,w-.18],.018,.018,{round:true});beam(leaf,zinc,[0,1,w-.07],[k*.055,1,w-.07],.02,.02,{round:true})}
   for(const y of [.2,1,1.8])beam(leaf,zinc,[-.01,y-.05,-.008],[-.01,y+.05,-.008],.022,.022,{round:true})
  }
  // Camera on the rear wall, small white box at the corner, brackets under
  // the fascia.
  {const o=new T.Mesh(new T.SphereGeometry(.075,18,12),white);o.position.set(x0-.05,P+3.33,3.93);g.add(o);const q=new T.Mesh(new T.SphereGeometry(.05,14,10),dark);q.position.set(x0-.085,P+3.31,3.93);g.add(q);B(g,white,x0-.05,P+1.17,z0+.02,.05,.1,.09)}
  for(const [z,y] of [[3.17,3.36],[4.6,3.03]])for(const k of [-1,1]){const x=k<0?x0-.05:x1+.2,h=top(z)-P-y;B(g,plumS,x,P+y+h/2,z,k<0?.1:.4,h,.12)}
  g.userData.boothGlass=clear
 }
 // ---- The kiosk ahead of the front gate: white, a curved top, one dark
 // window over a door toward the platform.
 {
  const x0=9.35,x1=10.95,z0=-5,z1=-3.95,mx=(x0+x1)/2,mz=(z0+z1)/2,w=M(0xd9d6cc,.6,.04),h=2.05,line=M(0xc4c0b4,.6,.04,null)
  B(root,w,mx,P+h/2,mz,x1-x0,h,z1-z0);B(root,line,mx,P+h-.06,mz,x1-x0+.08,.16,z1-z0+.08)
  const o=new T.Mesh(extrude(Array.from({length:15},(_,i)=>{const a=pi*i/14;return [Math.cos(a)*(z1-z0+.08)/2,Math.sin(a)*.3]}),x1-x0+.08).rotateY(pi/2).translate(x0-.04,P+h+.02,mz),w);o.castShadow=true;root.add(o)
  B(root,line,x0-.012,P+1,mz,.03,1.92,.84);B(root,M(0x23211f,.2,.3,null),x0-.03,P+1.36,mz,.02,1.02,.6);B(root,w,x0-.03,P+.42,mz,.02,.62,.66);B(root,zinc,x0-.05,P+.95,mz+.32,.04,.12,.03);B(root,white,x0-.045,P+1.12,mz+.12,.004,.24,.2)
  for(let i=0;i<9;i++)B(root,line,x1-.5+i*.04,P+h-.06,z1+.045,.02,.1,.01,{shadow:false})
 }
 // An air conditioner's outdoor unit on the ground ahead of the platform.
 {const y=ground(9.7,-2.35);B(root,white,9.7,y+.4,-2.35,.8,.75,.8);const o=new T.Mesh(cy(.3,.02,'y',9.7,y+.79,-2.35,28),dark);root.add(o);const c=new T.Mesh(cy(.1,.03,'y',9.7,y+.8,-2.35,20),zinc);root.add(c);for(const k of [-1,1]){B(root,grey,9.7,y+.4,-2.35+k*.402,.6,.6,.01);B(root,grey,9.7+k*.402,y+.4,-2.35,.01,.6,.6)}}
 // The lamp on its curved arm at the rear corner of the exit side.
 {const y=ground(-9.1,7.7);S.merged([new T.TubeGeometry(new T.CatmullRomCurve3([[-9.1,y,7.7],[-9.1,P+3.6,7.7],[-9.12,P+4.05,7.62],[-9.15,P+4.2,7.3],[-9.15,P+4.22,6.7]].map(p=>V(...p)),false,'catmullrom',.25),40,.06,10)],white,root);B(root,white,-9.15,P+4.2,6.45,.2,.09,.5)}
 const floor=makeFloor(root,S)
 // The sky's light reaches everything in the scene alike; under a roof only
 // part of it does, and what the sunlit ground around throws back comes in
 // from all sides, warmer.
 const bounce=new T.Color(1,.9,.76),px=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);px.needsUpdate=true
 const shady=new Map(),open=new Set([roofM,ceilM,flash,glow])
 function shade(o,k=.3,back=.3){
  const dim=m=>{if(!m.isMeshStandardMaterial||m.transparent||m.emissiveMap||open.has(m))return m;let c=shady.get(m);if(!c){c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.aoMap=px;c.aoMapIntensity=k;if(!c.emissive.getHex()){c.emissive.copy(c.color).multiply(bounce).multiplyScalar(back*(1-.8*c.metalness));c.emissiveMap=c.map};shady.set(m,c);open.add(c)}return c}
  o.traverse(q=>{if(q.isMesh)q.material=Array.isArray(q.material)?q.material.map(dim):dim(q.material)})
 }
 shade(root)
 batch(root)
 function update(s){floor.update(s);doors.forEach((d,r)=>{const q=s.doors?.[r]??1;d.door.position.x=d.open+(d.shut-d.open)*q});gates.forEach((g,i)=>{const o=Math.max(0,Math.min(1,s.gates[i]));g.rotation.y=-o*o*(3-2*o)*1.5});{const o=s.exitGate??0;way.rotation.y=pi+o*o*(3-2*o)*1.5}}
 return {...S,root,shell,inside:inside.map(m=>shady.get(m)??m),gates,floor,update,glow,shade,shady}
}
