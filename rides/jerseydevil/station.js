// Jersey Devil Coaster's station in three.js: the open steel shed over a
// concrete deck with the rail standing in it, yellow stripes and the edge board along
// the unload side, the contacts that open the bars, railings, stairs and ramp,
// the bottle rack, the boards, bollards, height stick and signs. platform.js
// holds the sizes, solved from the player's two videos. Not seen in them, so
// estimates: what is under the deck, the queue's stairs at the front end and
// the ceiling's lamps past the third bay.
import * as T from 'three'
import {P,RAIL,release} from './track.js'
import {station} from './platform.js'
import {stairs,ramp,pad} from './stairs.js'
import {prep,bx,cy} from '../../engine/along.js'
import {makeShed} from './shed.js'
import {deckGear} from './deckgear.js'

const pi=Math.PI
export const roofTop=P+station.roof.ridge
export function buildStation(world,st,S){
 const {M,B,beam,canvasTex,batch,rnd,railing,many,zinc,grey,white,yellow,red,dark,steelM,alu,paint}=S
 const root=new T.Group();world.add(root)
 const {front,rear,south,north,edge,strip,curb,board,columns,columnZ,roof,booth,exitDeck:ex}=station
 const black=paint(0x24282d,{roughness:.46,metalness:.3},{seed:5}),blackS=M(0x24282d,.48,.3,null),railM=M(0x596067,.42,.45,null)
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
 // Yellow stripes along both edges. On the unload side a board stands on the
 // deck's edge: yellow and bolted on toward the platform, a white cap, bare
 // weathered brown toward the train.
 const stripeTex=canvasTex(256,512,(g,w,h)=>{g.fillStyle='#e8bd12';g.fillRect(0,0,w,h);for(let i=0;i<1500;i++){const v=rnd();g.fillStyle=v<.6?`rgba(120,96,30,${rnd()*.12})`:`rgba(255,232,140,${rnd()*.16})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*8,1+rnd()*2)}for(let i=0;i<26;i++){g.fillStyle=`rgba(60,54,46,${.06+rnd()*.12})`;g.beginPath();g.ellipse(rnd()*w,rnd()*h,4+rnd()*16,2+rnd()*6,rnd()*3,0,7);g.fill()}},true),stripe=new T.MeshStandardMaterial({map:stripeTex,roughness:.6}),paintY=M(0xf0c210,.42,.05,null),bare=paint(0x6f6154,{roughness:.86,metalness:.06},{seed:23,grain:3}),capY=P+curb,ze=edge.unload
 add([box(rear,front,P,P+.004,edge.load-strip.load,edge.load)],stripe,{shadow:false,uv:1.1});add([box(rear,front,P,P+.004,ze,ze+strip.unload)],stripe,{shadow:false,uv:1.1})
 add([box(rear,front,P-.16,P,edge.load,edge.load+.012)],paintY,{shadow:false})
 add([box(rear,front,P-.2,capY-.004,ze-board,ze-.004)],bare);add([box(rear,front,P-.01,capY-.004,ze-.004,ze)],paintY);add([box(rear,front,capY-.004,capY,ze-board-.003,ze+.002)],white)
 {const bolt=[],inner=[];for(let x=rear+.35;x<front;x+=.92)for(const y of [P+.045,P+.14]){bolt.push(new T.Matrix4().makeTranslation(x,y,ze));if(y>P+.1)inner.push(new T.Matrix4().makeTranslation(x+.46,y-.012,ze-board))}
  many(prep([cy(.0085,.007,'z',0,0,.002,8)]),zinc,bolt,{parent:root,shadow:false});many(prep([cy(.0095,.02,'z',0,0,-.008,8)]),zinc,inner,{parent:root,shadow:false})}
 // ---- The contacts, all on the train's side of that board: a row of yellow
 // plates end to end, each sprung on a black clip at its joint, over a brown
 // ledge with a pale angle along its lip.
 {
  const z=ze-board,top=RAIL-.03,plate=prep([bx(.302,.118,.007,0,top-.059,z-.036),bx(.302,.012,.02,0,top-.006,z-.03)]),clip=prep([bx(.052,.05,.032,0,top+.008,z-.017),bx(.034,.022,.05,0,top+.002,z-.026),cy(.007,.04,'x',0,top+.02,z-.022,8)]),plates=[],clips=[]
  for(let x=rear+.3;x<front-.2;x+=.31){plates.push(new T.Matrix4().makeRotationX(0).setPosition(x,0,0));clips.push(new T.Matrix4().makeTranslation(x+.155,0,0))}
  many(plate,paintY,plates,{parent:root});many(clip,dark,clips,{parent:root,shadow:false})
  add([box(rear+.1,front-.1,top-.15,top-.142,z-.098,z)],bare);add([box(rear+.1,front-.1,top-.15,top-.112,z-.104,z-.098),box(rear+.1,front-.1,top-.115,top-.112,z-.104,z-.085)],alu,{shadow:false})
  for(let x=rear+.6;x<front;x+=1.98)B(root,blackS,x,top-.25,z-.045,.08,.2,.09)
 }
 // The pit under the rail: brackets that carry it off the deck beams.
 for(const x of columns)B(root,black,x,RAIL-.72,.03,.26,.2,1.1)
 const {glow,fans}=makeShed(root,S,{black,blackS})
 // ---- Railings: a top rail, a second one a hand lower, upright bars from
 // there to a rail over the floor. Bright silver round the front of the
 // platform, gray at the queue and the rear end, black along the unload side
 // and, higher, along the deck's south edge.
 const silver=M(0xc3c8ca,.3,.68,null),medium=M(0x8b9296,.36,.55,null),coal=M(0x1c1e20,.42,.4,null)
 const bars=(p,mat,a,b,{h=1.07,second=.15,foot=.1,gap=.112,post=1.5,r=.042,ends=[1,1]}={})=>{
  const [x0,y0,z0]=a,[x1,y1,z1]=b,l=Math.hypot(x1-x0,z1-z0),at=(k,y)=>[x0+(x1-x0)*k,y0+(y1-y0)*k+y,z0+(z1-z0)*k],n=Math.max(1,Math.round(l/post))
  for(const [y,q] of [[h,r],[h-second,r*.8],[foot,r*.8]])beam(p,mat,at(0,y),at(1,y),q,q,{round:true})
  for(let i=ends[0]?0:1;i<=(ends[1]?n:n-1);i++)beam(p,mat,at(i/n,0),at(i/n,h),r,r,{round:true})
  const m=Math.round(l/gap);for(let i=1;i<m;i++)beam(p,mat,at(i/m,foot),at(i/m,h-second),.015,.015,{round:true,shadow:false})
 }
 const rail=(pts,mat=medium,o={})=>{for(let i=1;i<pts.length;i++)bars(root,mat,[pts[i-1][0],pts[i-1][2]??P,pts[i-1][1]],[pts[i][0],pts[i][2]??P,pts[i][1]],{...o,ends:[i===1,true]})},high=pts=>rail(pts,coal,{h:1.85,second:.17,foot:.13,gap:.1})
 const {load:rl,unload:ru,side:rs,far:rf}=station.rail,[q0,q1]=station.queueGap,[e0,e1]=station.exitGap,sq=stairs.queue,sc=stairs.crew,ln=station.line,ce=sc.flights[0],cs=ce.z-ce.w/2-.04,cn=ce.z+ce.w/2+.04
 // The queue's lane: its rail to the platform, the closed end at the rear, the
 // high rail along the edge.
 rail([[q1,rl],[booth.x0-.06,rl]]);rail([[-13.5,rl],[q0,rl]]);rail([[-13.5,rl],[-13.5,south+.1]]);high([[rear+.06,south+.06],[front-.06,south+.06]])
 // The rear end: from the high rail to the crew's stairs, from the stairs to
 // the bollard, and across the rail to the corner.
 high([[rear+.06,cs],[rear+.06,south+.06]]);rail([[rear+.06,cn],[rear+.06,-1.1]],railM);rail([[rear+.06,2],[rear+.06,ru]],railM)
 // The unload side, open at the exit.
 rail([[rear+.06,ru],[e0,ru]],coal);rail([[e1,ru],[front-.25,ru]],coal)
 // The line across the platform just past the booth: a fixed panel either side
 // of the two bollards and a gate at the black rail.
 rail([[6.28,-1.09],[6.14,rs],[front-.3,rs]],silver);rail([[6.29,1.52],[6.12,ln.z0]],silver)
 // Between it and the queue a pen the crew reaches from the booth's landing,
 // with a gate to the queue.
 const [g0,g1]=ln.queue,L0=station.landing;rail([[booth.x1+.07,booth.door.z0-.07],[L0.x1+.09,booth.door.z0-.07],[L0.x1+.09,rf],[g0,rf]],silver);rail([[g1,rf],[front-.3,rf],[front-.3,rs]],silver);rail([[front-.3,rf],[front-.3,-3.68]],silver)
 // The front end: a black rail beside the bollards' line, a small gate with its
 // chain on the unload side.
 rail([[front-.25,rs],[front-.25,-1.05]],coal);rail([[front-.25,2.12],[front-.25,ru]],coal)
 // Gates: a leaf from its hinge along +x, a gas strut at its foot.
 const leaf=(x,z,turn,w,mat,o={})=>{const g=new T.Group();g.position.set(x,P,z);g.rotation.y=turn;g.userData.keep=true;root.add(g);const h=1.05;for(const [y,q] of [[h,.04],[h-.15,.032],[.12,.032]])beam(g,mat,[.05,y,0],[w-.05,y,0],q,q,{round:true});for(const k of [.05,w-.05])beam(g,mat,[k,.12,0],[k,h,0],.04,.04,{round:true});const m=Math.round((w-.1)/.11);for(let i=1;i<m;i++){const k=.05+(w-.1)*i/m;beam(g,mat,[k,.12,0],[k,h-.15,0],.015,.015,{round:true,shadow:false})}for(const y of [.3,.8])B(g,blackS,.02,y,0,.07,.05,.035);if(o.latch)B(g,blackS,w-.02,.82,0,.09,.12,.05);if(o.strut)beam(g,blackS,[.0,.92,.05],[.34,.92,.03],.024,.024,{round:true});return g}
 for(const [x,z,m] of [[ln.post[0],ln.post[1],silver],[ln.post[0]-.02,ln.post[1]+.12,silver],[g0,rf,silver],[g1,rf,silver]])beam(root,m,[x,P,z],[x,P+1.12,z],.05,.05,{round:true})
 const gates=[{g:leaf(ln.post[0],ln.post[1],pi/2,ln.z1-ln.z0,silver,{latch:true,strut:true}),x:ln.x,z:(ln.z0+ln.z1)/2,shut:pi/2,swing:-1.45,open:0},{g:leaf(g1,rf,pi,g1-g0,silver,{latch:true}),x:(g0+g1)/2,z:rf,shut:pi,swing:1.4,open:0}]
 {const x=front-.25,g=leaf(x,2.12,pi/2,.4,coal);g.userData.keep=false;const links=[];for(let i=0;i<=16;i++){const u=i/16;links.push([x-.03,P+.98-.42*4*u*(1-u),1.76+.3*u])}for(let i=1;i<links.length;i++)beam(root,zinc,links[i-1],links[i],i%2?.018:.008,i%2?.008:.018,{shadow:false})}
 rail([[ex.x0+.05,north-.2],[ex.x0+.05,ex.z1-.06],[ex.x1,ex.z1-.06]],coal);rail([[ex.x1-.03,north-.06],[ex.x1-.03,ramp.z0]],coal)
 // ---- Stairs: dark stringers, treads with yellow noses, double rails; the
 // crew's end on a concrete pad at the foot.
 for(const s of [sq,sc])for(const f of s.flights){
  const n=f.n,run=n*f.g,x1=f.x+f.dx*run,mine=s===sc;for(const k of [-1,1])beam(root,mine?silver:black,[f.x-f.dx*.1,f.y+.02,f.z+k*(f.w/2+.03)],[x1,f.y+n*f.h-.14,f.z+k*(f.w/2+.03)],.26,.05)
  const tread=[],nose=[];for(let i=1;i<n;i++){const x=f.x+f.dx*(i-.5)*f.g+f.dx*f.g/2;tread.push(new T.Matrix4().makeTranslation(x,f.y+i*f.h-.02,f.z));nose.push(new T.Matrix4().makeTranslation(x-f.dx*(f.g/2-.02),f.y+i*f.h-.012,f.z))}
  many(bx(f.g+.02,.04,f.w),mine?M(0xa9a798,.62,.3,null):M(0x4b5157,.7,.3,null),tread,{parent:root});many(bx(mine?.035:.07,.05,f.w-.02),paintY,nose,{parent:root,shadow:false})
  if(mine)for(const k of [-1,1]){const z=f.z+k*(f.w/2+.05),m=4;for(const y of [1.07,.86,.55])beam(root,silver,[f.x,y,z],[x1,P+y,z],y>1?.044:.036,y>1?.044:.036,{round:true});for(let i=0;i<=m;i++){const u=i/m;beam(root,silver,[f.x+(x1-f.x)*u,P*u,z],[f.x+(x1-f.x)*u,P*u+1.07,z],.042,.042,{round:true})}}
  else for(const k of [-1,1])rail([[f.x,f.z+k*(f.w/2+.03),f.y],[x1,f.z+k*(f.w/2+.03),P]],medium,{post:1.5,second:.15})
  if(!mine)B(root,S.concrete,f.x-f.dx*.55,.03,f.z,1.1,.08,f.w+.4)
 }
 {const q=pad;B(root,S.concrete,(q.x0+q.x1)/2,.03,(q.z0+q.z1)/2,q.x1-q.x0,.07,q.z1-q.z0)}
 // Black panels in white seams slope away from the deck's edge between those
 // stairs and the rail (the player's night picture); what they cover is an
 // estimate: the way the cables take under the platform.
 {
  const z0=cn+.12,z1=-.62,x0=rear-.12,x1=rear-1.9,y0=P-.12,y1=P-1.42,l=Math.hypot(x1-x0,y1-y0),a=Math.atan2(y0-y1,x0-x1),n=4,sheetB=M(0x16181b,.38,.35,null),seam=M(0xb8bdc0,.4,.5,null),g=new T.Group();g.position.set(x0,y0,(z0+z1)/2);g.rotation.z=a;root.add(g)
  B(g,sheetB,-l/2,0,0,l,.03,z1-z0);for(let i=0;i<=n;i++)B(g,seam,-l*i/n,.02,0,.035,.02,z1-z0,{shadow:false});B(g,seam,-l/2,.021,(z1-z0)*.22,l,.02,.02,{shadow:false});for(const k of [-1,1])beam(root,black,[x1+.05,0,(z0+z1)/2+k*(z1-z0)*.46],[x1+.05,y1,(z0+z1)/2+k*(z1-z0)*.46],.07,.07)
 }
 // The exit ramp: concrete on steel, a rail either side.
 {
  const len=Math.hypot(ramp.x1-ramp.x0,P),a=Math.atan2(P,ramp.x1-ramp.x0),mid=[(ramp.x0+ramp.x1)/2,P/2,(ramp.z0+ramp.z1)/2],o=new T.Mesh(worldUV(bx(len,.14,ramp.z1-ramp.z0),2.98),slab);o.position.set(mid[0]+Math.sin(a)*-.07*0,mid[1]-.07,mid[2]);o.rotation.z=-a;o.castShadow=o.receiveShadow=true;root.add(o)
  for(const z of [ramp.z0+.02,ramp.z1-.02]){beam(root,black,[ramp.x0,P-.24,z],[ramp.x1-1,.02,z],.24,.07);const n=6,pts=[];for(let i=0;i<=n;i++){const x=ramp.x0+(ramp.x1-ramp.x0)*i/n;pts.push([x,z,P*(1-i/n)])}rail(pts,coal,{post:1.65})}
  for(const x of [-5,-1.4,2.2,5.8]){const y=P*(1-(x-ramp.x0)/(ramp.x1-ramp.x0));for(const z of [ramp.z0+.15,ramp.z1-.15])beam(root,black,[x,0,z],[x,y-.3,z],.14,.14)}
 }
 // A pair of conduits below the eaves, junction boxes and galvanized
 // anchors. Batch all fixed parts with the rest of the shed.
 const hardware=[],clips=[],duct=[],plates=[]
 for(const z of columnZ){
  const d=z>0?-1:1
  for(const h of [3.11,3.18])duct.push(cy(.017,columns.at(-1)-columns[0],'x',.975,P+h,z+d*.182,10))
  for(const x of columns){
   const side=z+d*.178
   plates.push(bx(.205,.26,.06,x,P+3.13,side))
   hardware.push(bx(.19,.23,.014,x,P+3.13,side+.038*d))
   for(const a of [-.072,.072])for(const h of [3.04,3.22])clips.push(cy(.007,.022,'z',x+a,P+h,side+.05*d,6))
   for(const a of [-.08,.08])for(const h of [3.45,3.61])clips.push(cy(.016,.032,'z',x+a,P+h,z+d*.154,6))
   duct.push(cy(.013,2.96,'y',x+.061,P+1.525,side,9))
   for(const h of [.24,1.35,2.6])hardware.push(bx(.065,.023,.047,x+.061,P+h,side))
  }
 }
 for(let x=rear+1.9;x<front;x+=2.98){
  plates.push(box(x-.007,x+.007,P-.003,P+.001,south,edge.load-strip.load),box(x-.007,x+.007,P-.003,P+.001,ze+strip.unload,north))
 }
 add(hardware,railM);add(clips,zinc);add(duct,medium);add(plates,blackS)
 deckGear(root,S,{coal,silver,blackS,paintY,railM,add})
 batch(root)
 let spun=0,wet=0
 function update(s,dt=0){
  wet+=((s.weatherHold?1:0)-wet)*(1-Math.exp(-dt*(s.weatherHold?.6:.03)))
  slab.roughness=.88-.37*wet;slab.color.setScalar(1-.23*wet)
  stripe.roughness=.6-.32*wet;stripe.color.setScalar(1-.12*wet)
  // Open for whoever goes through; the latch falls in behind them.
  for(const q of gates){const by=o=>Math.abs((o.y??P)-P)<.3&&Math.hypot(o.x-q.x,o.z-q.z)<1.1,near=by(s.op)||s.crews.some(by)||s.walkers.some(w=>(w.state==='evac'||w.state==='leave')&&by(w));q.open+=((near?1:0)-q.open)*Math.min(1,dt*6);q.g.rotation.y=q.shut+q.swing*q.open}
  if(s.desk.power&&s.hour>9){spun+=dt*3.2;fans.forEach((f,i)=>f.rotation.y=spun+i)}}
 return {...S,root,glow,update,railM,black,blackS,paintY,slab}
}
