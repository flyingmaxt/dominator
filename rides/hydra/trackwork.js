// Hydra's track and everything on it, in three.js: rails, box spine and
// crossties for the whole lap, the brake units, drive tires and proximity
// switches of the brake run and the station, its walkways, the transfer
// section with the storage track, its portals and catwalks, the lift with its
// chain, stairs and the grating over the top, and the blue columns.
//
// Shapes and positions are read off the player's front-row video (see
// track.js, footway.js); the columns are supports.js. Not seen there, and so
// estimated: what carries the transfer section, the pins that lock it, and
// the lift's drive.
import * as T from 'three'
import {frame,sAt,L,RAIL,joints,tableZ,storageX,clamps,tyreSets,sensors,zones,chainStart,chainEnd,crestS,liftFoot,startX,ground} from './track.js'
import {walkway,treads,landing,topS,landingY,liftPlane,deckAt,ramp} from './footway.js'
import {stairs} from './stairs.js'
import {supports} from './supports.js'
import {steel,bx,cy,extrude,tube,prep,gauge,railR,spineLow} from './steel.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI
export const portalX=[-24.1,-31.2,-38.3,-45.4,-52.5]
export function trackwork(world,st){
 const S=steel(st),{M,B,beam,batch}=st
 const {spineM,greenM,greenL,blueM,blueS,plateM,chrome,zinc,grey,conduit,rubber,rust,teal,cable,dark,concrete,white,orange,red,meshM,grateM,frameAt,offs,facing,seat,merged,sweep,strip,ring,rect,rails,spineShape,plate,tie,liftTieG,splice,handrail,cross,ibeam}=S
 const root=new T.Group(),section=new T.Group();world.add(root,section)
 const [sA,sB]=zones.table,gap=.012,home=x=>x>joints[0]&&x<joints[1]?section:root
 // The section's own paint has no dirt that would swim as it moves.
 const mat=p=>p===section?greenM:spineM
 // Plate walked on along the track: its pattern on top, a folded edge below.
 const deck=(p,a,b,z0,z1,dn,{edge=.09,m=plateM}={})=>{strip(p,a,b,[dn,Math.max(z0,z1)],[dn,Math.min(z0,z1)],m,{scale:.4,step:p===section?20:2});p.add(sweep(a,b,rect(dn-edge,dn-.004,Math.min(z0,z1),Math.max(z0,z1)),greenM,{step:p===section?20:2,flat:true}))}
 // Handrails beside sloping track: posts square to the ground.
 const railing=(p,a,b,z,{dn=-.015,post=1.5,mat:m=greenL,heights=S.heights,toe=0}={})=>{
  const n=Math.max(1,Math.round((b-a)/post)),top=Math.max(...heights),q=Array.from({length:n+1},(_,i)=>offs(a+(b-a)*i/n,dn,z)),lift=(v,h)=>v.clone().add(V(0,h,0))
  for(let i=0;i<=n;i++){beam(p,m,lift(q[i],-.12),lift(q[i],top),.05,.05,{round:true});if(i)for(const h of heights)beam(p,m,lift(q[i-1],h),lift(q[i],h),h===top?.05:.042,h===top?.05:.042,{round:true})}
  if(toe)p.add(sweep(a,b,rect(dn,dn+.1,z+toe*.02,z+toe*.032),m,{step:3,flat:true}))
 }

 // ---- Rails, spine and ties: the brake run and the station, broken either
 // side of the transfer section; the lap beyond in pieces, so that only what
 // is in view is drawn.
 const gaps=[...clamps.map(c=>[c.s,1.13]),...tyreSets.map(d=>[d.s,.72])]
 const free=s=>!gaps.some(([c,r])=>Math.abs(c-s)<r-.05)
 const lay=(p,a,b,{step=.5,every=1.2,g,skip=[]}={})=>{
  rails(p,a,b,step);p.add(sweep(a,b,spineShape,mat(p),{step,flat:true}))
  for(let s=Math.ceil(a/every+.2)*every;s<b-.15;s+=every)if(free(s)&&!skip.some(q=>Math.abs(q-s)<.35))tie(s,p,mat(p),g)
 }
 lay(root,0,sA-gap,{step:1});lay(section,sA+gap,sB-gap,{step:20});lay(root,sB+gap,sAt(9),{step:20})
 for(const [c,r] of gaps)for(const k of [-r,r])tie(c+k,home(frame(c).p[0]),mat(home(frame(c).p[0])))
 for(const [s,p] of [[sA-.03,root],[sA+.03,section],[sB-.03,section],[sB+.03,root]])tie(s,p,mat(p))
 const pieces=[]
 {
  const cuts=[sAt(9),92,116,142,liftFoot,200,chainEnd],n=14;for(let i=1;i<=n;i++)cuts.push(chainEnd+(L-chainEnd)*i/n)
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1],b=cuts[i],p=new T.Group(),lift=a>=liftFoot&&b<=chainEnd,joins=[];pieces.push(p);world.add(p)
   for(let s=Math.ceil((a-4)/11.4)*11.4+4;s<b;s+=11.4)if(s>a+.5&&s<b-.5)joins.push(s)
   lay(p,a,b,{step:lift?1:.4,g:lift&&a>=liftFoot?liftTieG:undefined,skip:joins})
   for(const s of joins)splice(s,p)
  }
 }

 // ---- Brake units. The train carries a steel box 31 cm wide down its middle;
 // either side of its slot stand two green beams with bolted linings, pushed
 // in by bellows held in four heavy round yokes a side, silver bands over
 // them. Between, the spine's rusty top with its rounded openings.
 const pads=[]
 {
  const cell=.8,xs=[-cell/2-.025,cell/2+.025],body=[],bands=[],bolts=[],floorG=[],lipG=[],holeG=[]
  // A yoke, seen along the track, [across, up]: from the spine round the
  // shoulder to the bellows behind the beam.
  const yoke=new T.Shape();yoke.moveTo(.36,-.4);yoke.lineTo(.47,-.4);yoke.lineTo(.475,-.1);yoke.absarc(.375,.045,.115,-.2,pi*.62,false);yoke.lineTo(.29,.1);yoke.lineTo(.29,.0);yoke.lineTo(.36,-.08);yoke.closePath()
  const yokeG=new T.ExtrudeGeometry(yoke,{depth:.13,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:2,curveSegments:14}).translate(0,0,-.065).rotateY(-pi/2)
  const bandG=new T.TorusGeometry(.137,.011,6,20,pi*.78).scale(1,1,2.1).rotateZ(-.12).translate(.375,.045,0).rotateY(-pi/2)
  for(const k of [-1,1]){
   for(const x of xs)for(const d of [-.21,.21]){for(const [g,l] of [[yokeG,body],[bandG,bands]]){const q=g.clone();if(k<0)q.rotateY(pi);l.push(q.translate(x+d,0,0))}bolts.push(cy(.02,.05,'x',x+d-.09,-.09,k*.425,8),cy(.02,.05,'x',x+d-.09,-.25,k*.42,8))}
   body.push(bx(2*cell+.1,.05,.14,0,-.385,k*.41));for(const x of [-cell-.06,0,cell+.06])body.push(bx(.07,.16,.1,x,-.28,k*.235))
  }
  for(let i=0;i<4;i++){const x=-.66+i*.44;floorG.push(bx(.1,.022,.31,x-.22,-.205,0));holeG.push(bx(.34,.006,.31,x,-.31,0));lipG.push(bx(.016,.1,.31,x-.17,-.255,0),bx(.016,.1,.31,x+.17,-.255,0))}
  floorG.push(bx(.1,.022,.31,1.1-.0,-.205,0),bx(.24,.016,.33,-1.0,-.235,0,.16));for(const k of [-1,1])lipG.push(bx(2*cell+.1,.13,.016,0,-.265,k*.158))
  const hose=[-1,1].map(k=>tube([[-.95,-.34,k*.5],[-.5,-.31,k*.515],[0,-.34,k*.505],[.5,-.31,k*.52],[.95,-.36,k*.49]],.011,{seg:5,n:18}))
  // One beam: the square tube, its lining on the inside, adjusting bolts
  // along the outside. The slot's middle is z=0, k=1's beam beyond it.
  const beamG=xs.map(x=>bx(cell,.115,.066,x,.1,.056)),capG=xs.flatMap(x=>[bx(.012,.1,.05,x-cell/2-.002,.1,.056),bx(.012,.1,.05,x+cell/2+.002,.1,.056)]),lining=xs.map(x=>bx(cell-.02,.125,.02,x,.096,.012)),boltG=xs.flatMap(x=>Array.from({length:9},(_,i)=>cy(.0085,.03,'z',x-cell/2+.06+i*.085,.072,.1,6)))
  const linM=M(0x8d6a43,.85,.02,null)
  for(const c of clamps){
   const p=c.table?section:root,g=seat(c.s,p),pair=[];merged(body,mat(p),g);merged(bands,zinc,g);merged(bolts,zinc,g,false);merged(floorG,rust,g);merged(lipG,mat(p),g);merged(holeG,dark,g,false);merged(hose,cable,g,false)
   for(const k of [-1,1]){const pad=new T.Group();pad.userData.keep=true;pad.rotation.y=k<0?pi:0;g.add(pad);merged([...beamG,...capG],greenL,pad);merged(lining,linM,pad);merged(boltG,zinc,pad,false);pair.push({pad,k})}
   pads.push(pair)
  }
 }
 // ---- Drive tires: two pairs in tandem to a set, lying flat on top of
 // upright gearmotors, blue on the left and green on the right, a shaft from
 // one to the other between them. They run on the sides of the same box.
 const tyreR=.182,tyreZ=.334,tandem=.3,tyres=[],wheelParts=[]
 {
  const ribs=n=>Array.from({length:n},(_,k)=>{const a=k/n*pi*2;return new T.BoxGeometry(.012,.17,.02).rotateY(-a).translate(Math.cos(a)*.142,-.2,Math.sin(a)*.142)})
  const motor=prep([cy(.14,.2,'y',0,-.2,0,24),cy(.155,.03,'y',0,-.075,0,24),cy(.15,.03,'y',0,-.305,0,24),...ribs(18),bx(.2,.1,.2,0,-.36,0),bx(.11,.09,.07,0,-.17,.165)]),neck=prep([cy(.045,.12,'y',0,-.01,0,16),cy(.03,.36,'z',0,-.3,-.18,12)]),boot=cy(.052,.1,'z',0,-.3,-.2,16),tag=prep([bx(.07,.05,.004,.0,-.17,.202)])
  const motorB=M(0x1d3f78,.5,.2)
  tyreSets.forEach((d,i)=>{
   const p=d.table?section:root,g=seat(d.s,p),m=mat(p)
   for(const end of [-1,1])for(const k of [-1,1]){
    const h=new T.Group();h.position.set(end*tandem,0,k*tyreZ);h.rotation.y=k<0?pi:0;g.add(h)
    const o=new T.Mesh(motor,k<0?motorB:greenM),n=new T.Mesh(neck,zinc);o.castShadow=o.receiveShadow=n.castShadow=true;h.add(o,n,new T.Mesh(boot,rubber),new T.Mesh(tag,k<0?white:grey))
    tyres.push({i,k,hub:(i+(end>0?1:0)+(k>0?1:0))%2,at:frameAt(d.s).p.addScaledVector(frameAt(d.s).t,end*tandem).addScaledVector(frameAt(d.s).n,.1).add(V(0,0,k*tyreZ)),table:d.table,a:0})
   }
   for(const k of [-1,1])B(g,m,0,-.42,k*tyreZ,1.1,.03,.36);for(const x of [-.62,.62])B(g,m,x,-.4,0,.06,.09,.98)
  })
  const tread=new T.LatheGeometry([[.105,-.044],[.16,-.05],[.176,-.044],[tyreR,-.034],[tyreR,.034],[.176,.044],[.16,.05],[.105,.044]].map(p=>new T.Vector2(...p)),32),groove=prep([-.017,.017].map(y=>new T.TorusGeometry(tyreR-.0005,.003,5,32).rotateX(pi/2).translate(0,y,0))),hub=prep([cy(.108,.05,'y',0,0,0,24),cy(.07,.066,'y',0,0,0,20)]),nuts=prep([cy(.034,.03,'y',0,.045,0,14),...[0,1,2,3,4].map(k=>cy(.011,.02,'y',Math.cos(k*pi*.4)*.056,.04,Math.sin(k*pi*.4)*.056,6))])
  const put=(g,m,list)=>{if(!list.length)return;const o=new T.InstancedMesh(g,m,list.length);o.castShadow=o.receiveShadow=true;o.frustumCulled=false;world.add(o);wheelParts.push([o,list])}
  put(tread,rubber,tyres);put(groove,dark,tyres);put(nuts,zinc,tyres);put(hub,orange,tyres.filter(t=>t.hub));put(hub,grey,tyres.filter(t=>!t.hub))
 }
 // ---- Proximity switches: a blue block on a bracket with its lamp.
 const leds=[];let ledMesh
 {
  const body=prep([bx(.12,.05,.05)]),cap=prep([bx(.03,.034,.034,.074,0,0)]),arm=bx(.05,.14,.02,-.02,-.08,0),loop=tube([[-.06,-.01,0],[-.14,-.02,.01],[-.2,-.1,.03],[-.17,-.2,.05]],.006,{seg:5,n:10})
  for(const e of sensors){
   const p=e.table?section:root,f=frameAt(e.s),z=e.z?Math.sign(e.z)*(gauge-.13):.0,n=e.z?-.055:-.12,g=new T.Group()
   g.position.copy(f.p).addScaledVector(f.n,n).addScaledVector(f.b,z);facing(g,f);p.add(g)
   const o=new T.Mesh(body,teal);o.castShadow=true;g.add(o,new T.Mesh(cap,white),new T.Mesh(arm,mat(p)),new T.Mesh(loop,cable))
   leds.push(f.p.clone().addScaledVector(f.n,n+.028).addScaledVector(f.b,z).addScaledVector(f.t,.02))
  }
  ledMesh=new T.InstancedMesh(new T.BoxGeometry(.022,.012,.022),new T.MeshBasicMaterial({toneMapped:false}),sensors.length);ledMesh.frustumCulled=false;world.add(ledMesh)
 }
 // Conduits right of the spine, along the brake run.
 for(const [a,b,p] of [[1,sA-.2,root],[sA+.2,sB-.2,section]])for(let i=0;i<3;i++)p.add(sweep(a,b,ring(.017,.43+i*.045,-.5-i*.012,6),conduit,{step:p===section?20:3}))

 // ---- The brake run's walkways: a flat green beam outside each rail, then
 // plate with a folded edge from 1.4 to 2.5 m, a three-rail handrail with
 // grey sheet screens, on green posts.
 const {inner,outer}=walkway,edge=outer-.04
 {
  const from=sAt(-55.4),steps=sAt(-52.2)
  for(const [a,b,p] of [[from,sA-gap,root],[sA+gap,sB-gap,section]])for(const k of [-1,1]){
   p.add(sweep(a,b,rect(-.2,-.02,k*.79,k*1.02).map(q=>q),greenM,{step:p===section?20:3,flat:true}))
   for(let s=a+.5;s<b;s+=2.4){const j=seat(s,p);B(j,greenM,0,-.2,k*.98,.09,.16,.9);B(j,greenM,0,-.42,k*.62,.09,.09,.62)}
   deck(p,p===root?steps:a,b,k*inner,k*outer,-.015)
   p.add(sweep(a,b,rect(-.27,-.1,k*inner,k*(inner+.05)),greenM,{step:p===section?20:3,flat:true}),sweep(a,b,rect(-.3,-.1,k*(outer-.06),k*outer),greenM,{step:p===section?20:3,flat:true}))
   for(let s=a+.4;s<b;s+=2.4){const j=seat(s,p);B(j,greenM,0,-.19,k*(inner+outer)/2,.07,.15,outer-inner)}
   railing(p,a+.05,b-.05,k*edge,{toe:-k})
  }
  // It starts with a few treads and a rail across.
  for(const k of [-1,1]){
   for(let s=from;s<steps-.1;s+=.41){const j=seat(s+.15,root);B(j,grateM,0,-.03,k*(inner+outer)/2,.27,.03,outer-inner-.1);B(j,dark,-.135,-.03,k*(inner+outer)/2,.02,.04,outer-inner-.1)}
   const q=offs(from+.05,-.015,0);cross(root,q.x,q.y,k*inner,k*edge)
  }
  // Screens on the rails, by x and side.
  for(const [x,k,w] of [[-49.6,1,1.5],[-45.4,-1,1.4],[-41.8,1,1.3],[-37.6,-1,1.4],[-36.2,1,1.4],[-29.6,1,1.4],[-28.4,-1,1.3],[-19.8,-1,1.4],[-18.2,1,1.4],[-14.2,1,1.4],[-11.4,-1,1.5],[-10.6,1,1.4]]){const p=home(x),j=seat(sAt(x),p);B(j,grey,0,.42,k*(edge-.045),w,.62,.02);for(const e of [-.45,.45])B(j,zinc,e*w,.72,k*(edge-.03),.04,.05,.05)}
  // The little ramps from the platform down to the walkways: ramped green
  // end pieces.
  for(const k of [-1,1]){
   const o=plate(root,ramp.x0+.015,ramp.x1+.03,Math.min(k*inner,k*outer),Math.max(k*inner,k*outer),0,.05),y0=deckAt(ramp.x0),y1=RAIL+.4
   o.position.y=(y0+y1)/2-.03;o.rotation.z=Math.atan2(y1-y0,ramp.x1-ramp.x0);o.scale.x=Math.hypot(1,(y1-y0)/(ramp.x1-ramp.x0))
   B(root,greenM,(ramp.x0+ramp.x1)/2,y0-.14,k*(inner+outer)/2,ramp.x1-ramp.x0,.2,outer-inner)
   beam(root,greenL,[ramp.x0+.04,y0+1.1,k*edge],[ramp.x1,y1+1.06,k*edge],.05,.05,{round:true});beam(root,greenL,[ramp.x0+.04,y0+.74,k*edge],[ramp.x1,y1+.7,k*edge],.042,.042,{round:true});beam(root,greenL,[ramp.x0+.04,y0-.1,k*edge],[ramp.x0+.04,y0+1.1,k*edge],.05,.05,{round:true})
  }
  // The light-green gate in the exit-side rail over to the storage track.
  {const j=seat(sAt(-33),root);B(j,M(0x74b83c,.5,.1,null),0,.62,edge+.05,.95,.04,.04);B(j,M(0x74b83c,.5,.1,null),0,.2,edge+.05,.95,.04,.04);for(const x of [-.46,-.15,.15,.46])B(j,M(0x74b83c,.5,.1,null),x,.41,edge+.05,.035,.42,.035)}
 }
 // ---- What carries the brake run and the station's track: green cross
 // frames on posts either side.
 const pad=(p,x,y,z,w=.6)=>{B(p,concrete,x,y+.08,z,w,.24,w);B(p,grey,x,y+.21,z,w*.62,.03,w*.62)}
 for(const x of [-56.6,-51.6,-45.2,-38.9,-32.6,-26.4,-23.1]){
  const q=offs(sAt(x),spineLow-.12),z=x<-55?.9:2.05
  B(root,greenM,x,q.y,0,.24,.24,2*z+.3);for(const k of [-1,1]){const g=ground(x,k*z);B(root,greenM,x,(q.y+g+.2)/2,k*z,.22,q.y-g-.2,.22);pad(root,x,g,k*z);if(x>-55)beam(root,greenM,[x,q.y+.05,k*z],[x,q.y+.95,k*(outer-.2)],.1,.1)}
 }
 for(const x of [-5.6,-1.45,3.04,7.2])B(root,greenM,x,(RAIL+spineLow)/2,0,.3,RAIL+spineLow,.42)

 // ---- The transfer section's undercarriage: wheels on three runways across
 // to the storage track, a drive along the middle one and a cable chain.
 const runX=[-20.7,-15.27,-9.9],runY=1.02,wheels=[],reach=[-2.7,tableZ+2.9]
 const chainX=-13.2,cc={}
 {
  const low=RAIL+spineLow
  for(const x of runX){
   ibeam(root,greenM,[x,runY-.17,reach[0]],[x,runY-.17,reach[1]],.34,.22)
   B(root,zinc,x,runY+.02,(reach[0]+reach[1])/2,.06,.04,reach[1]-reach[0])
   for(const z of [-2.3,.9,4,6.7]){const g=ground(x,z);B(root,greenM,x,(runY-.34+g+.2)/2,z,.18,runY-.54-g,.18);pad(root,x,g,z,.55)}
   for(const z of reach)B(root,M(0xe8b81c,.5,.1,null),x,runY+.13,z,.24,.24,.08)
   B(section,greenM,x+.16,low-.1,0,.1,.2,5);B(section,greenM,x-.16,low-.1,0,.1,.2,5)
   for(const z of [-2,2])wheels.push([x,runY+.17,z])
   for(const k of [-1,1]){B(section,greenM,x,(low+RAIL-.3)/2,k*2.2,.12,RAIL-.3-low+.2,.12);B(section,greenM,x,RAIL-.32,k*1.9,.12,.1,1.1)}
  }
  for(const k of [-1,1])B(section,greenM,-15.27,low-.1,k*2.4,11,.2,.12)
  B(root,zinc,-14.4,runY-.02,(reach[0]+reach[1])/2,.06,.08,reach[1]-reach[0]);B(root,greenM,-14.4,runY-.12,(reach[0]+reach[1])/2,.1,.12,reach[1]-reach[0])
  merged([bx(.3,.3,.3,-14.4,runY+.33,1.2),cy(.12,.42,'x',-14.02,runY+.33,1.2,18),cy(.13,.05,'x',-13.8,runY+.33,1.2,18)],greenM,section)
  B(root,zinc,chainX,.62,3.2,.34,.02,6.6)
  for(const z of [.4,3.2,6])B(root,greenM,chainX,.3+ground(chainX,z)/2,z,.1,.6-ground(chainX,z),.1)
  cc.low=B(world,cable,chainX,.68,0,.22,.09,1);cc.high=B(world,cable,chainX,1.1,0,.22,.09,1);cc.bend=new T.Mesh(new T.TorusGeometry(.21,.055,8,18,pi).rotateY(pi/2).rotateX(pi/2),cable);cc.bend.scale.x=2;world.add(cc.bend)
 }
 const wheelMesh=new T.InstancedMesh(prep([cy(.13,.1,'x',0,0,0,20),cy(.155,.02,'x',.06,0,0,20),cy(.155,.02,'x',-.06,0,0,20)]),zinc,wheels.length);wheelMesh.frustumCulled=false;world.add(wheelMesh)
 // The pins that lock it, one each end on the exit side.
 const pins=[]
 for(const [k,x] of [[1,joints[0]],[-1,joints[1]]]){
  const g=new T.Group();g.position.set(x,RAIL-.17,.47);section.add(g)
  merged([bx(.05,.16,.16,k*.12,0,0),bx(.05,.16,.16,k*.52,0,0),bx(.45,.03,.16,k*.32,-.09,0)],greenM,g);merged([cy(.045,.34,'x',k*.32,.02,0,16)],chrome,g)
  const pin=new T.Group();pin.userData.keep=true;g.add(pin);merged([cy(.024,.3,'x',0,.02,0,14)],zinc,pin);pins.push({pin,k});B(root,grey,x-k*.05,RAIL-.17,.47,.04,.15,.17)
 }

 // ---- The storage track beside the brake run, on the exit side: level with
 // the station, its walkways, and five green portals over it with a covered
 // hoist and an orange coiled cable.
 {
  const z=tableZ,[x0,x1]=storageX,b1=x1+.09,mid=(x0+x1)/2,len=b1-x0,p=new T.Group();p.position.set(0,0,z);root.add(p)
  const straight=x=>({p:V(x,RAIL,0),t:V(1,0,0),n:V(0,1,0),b:V(0,0,1)})
  for(const k of [-1,1])p.add(sweep(x0,b1,ring(railR,k*gauge,-railR),greenM,{step:40,path:straight}))
  p.add(sweep(x0,b1,spineShape,spineM,{step:40,flat:true,path:straight}))
  const f={t:V(1,0,0),n:V(0,1,0),b:V(0,0,1)}
  for(let x=x0+.4;x<b1;x+=1.2){const o=new T.Mesh(S.tieG,spineM);o.position.set(x,RAIL,0);facing(o,f);o.castShadow=o.receiveShadow=true;p.add(o)}
  // End stop.
  for(const k of [-1,1]){B(p,greenM,x0+.1,RAIL+.12,k*gauge,.24,.42,.16);B(p,rubber,x0+.27,RAIL+.18,k*gauge,.1,.2,.14)}
  for(let x=x0+1.6;x<x1;x+=6.9){const g=ground(x,z);B(p,greenM,x,(RAIL+spineLow+g)/2,0,.3,RAIL+spineLow-g,.42);pad(p,x,g,0,.8)}
  // Its outside walkway, and a strip on the brake run's side below the rail.
  plate(root,x0,x1,z+1.42,z+2.5,RAIL-.015);for(const e of [z+1.42,z+2.46])B(root,greenM,mid,RAIL-.17,e,len,.22,.06)
  handrail(root,x0+.05,x1-.05,RAIL-.015,z+2.46,{toe:-1});cross(root,x0+.05,RAIL-.015,z+1.42,z+2.46)
  for(let x=x0+1.2;x<x1;x+=3.45){const g=ground(x,z+2.4);B(root,greenM,x,(RAIL-.28+g)/2,z+2.4,.12,RAIL-.28-g,.12);B(root,greenM,x,RAIL-.22,z+1.95,.08,.14,1.05);pad(root,x,g,z+2.4,.4)}
  for(const [x,w] of [[-27.5,1.4],[-34.8,1.4],[-41.9,1.4],[-49,1.4]])B(root,grey,x,RAIL+.42,z+2.42,w,.62,.02)
  // Portals.
  const h=RAIL+3.95,za=z-1.47,zb=z+2.75
  for(const x of portalX){
   for(const e of [za,zb]){const g=ground(x,e);ibeam(root,greenM,[x,g+.2,e],[x,h,e],.26,.22);pad(root,x,g,e,.7)}
   ibeam(root,greenM,[x,h+.15,za-.35],[x,h+.15,zb+.35],.3,.22)
   for(const [e,k] of [[za,1],[zb,-1]]){beam(root,greenM,[x,h-.95,e+k*.1],[x,h-.05,e+k*.95],.12,.12);B(root,greenM,x,h-.14,e+k*.16,.24,.02,.2)}
   // Flood lamps under the corner, conduit up the post.
   B(root,dark,x+.2,h-.4,za-.16,.16,.22,.26);for(const e of [.06,.12])beam(root,conduit,[x+.15,RAIL+.2,za-.02+e],[x+.15,h-.3,za-.02+e],.03,.03,{round:true})
   if(x===-24.1||x===-45.4)B(root,white,x+.18,RAIL+1.6,za,.12,.34,.26)
  }
  // The hoist's runway along them, lower than the headers.
  ibeam(root,greenM,[portalX[4]-.6,h-.16,z],[portalX[0]+.9,h-.16,z],.32,.18)
  const tarp=M(0x1c1e21,.8,.05,null);{const g=new T.Group();g.position.set(-28.4,h-.75,z);root.add(g);for(const [w,hh,d,y] of [[.72,.46,.62,0],[.6,.3,.52,-.3],[.82,.12,.7,.22]])B(g,tarp,0,y,0,w,hh,d);B(g,zinc,0,-.62,0,.03,.36,.03);const o=new T.Mesh(new T.TorusGeometry(.07,.016,8,16,4.6),zinc);o.position.y=-.86;g.add(o)}
  {const pts=[];const a=-30.6,b=-37.8;for(let i=0;i<=360;i++){const k=i/360,w=i*.9,sag=-.55*Math.sin(k*pi);pts.push([a+(b-a)*k,h-.5+sag+Math.sin(w)*.055,z+.35+Math.cos(w)*.055])}root.add(new T.Mesh(tube(pts,.011,{seg:4,n:1100}),orange))}
 }
 // ---- Boxes on the brake run's rails: a big white cabinet on legs with a
 // grey sloped control box over it on the load side near the transfer
 // section, smaller ones further back and by the station.
 {
  const cab=(x,z,w,h,d,y,m=white,p=root)=>{B(p,m,x,y,z,w,h,d);B(p,dark,x+w/2-.06,y,z-Math.sign(z)*(d/2+.006),.025,.1,.014)}
  const y=deckAt(-24)
  // The big one's door carries the transfer panel (view.js).
  for(const x of [-25.2,-24.6])B(root,grey,x,y-.1,-2.72,.05,.5,.05)
  cab(-43.2,-2.66,.5,.62,.22,deckAt(-43)+.62);cab(-9,-2.66,.5,.62,.22,y+.62,white,section)
  for(let i=0;i<5;i++)root.add(new T.Mesh(tube([[-25.1+i*.09,y+.12,-2.7],[-25.12+i*.1,y-.2-.03*i,-2.66],[-25.3+i*.05,y-.36,-2.5],[-26.4,y-.4+i*.02,-2.52+i*.02]],.012,{seg:5,n:14}),cable))
  // Conduit along the load side's outer edge beam.
  for(const e of [0,.06,.12])root.add(sweep(sAt(-55),sA-.1,ring(.02,-(outer+.05),-.18-e,6),conduit,{step:3}))
 }

 // ---- The lift: stairs both sides in the plane of the rails, wide dark
 // gratings between green stringers; netting to the rails; handrails with
 // screens, flood lamps and junction boxes; grey conduits along the outside.
 const T0=treads.inner,T1=treads.outer,zi=1.18,zo=T1+.03
 {
  const g=new T.Group();world.add(g)
  const steps=[],flat=crestS-4;let k=1
  for(let s=landing.s1;s<flat;s+=.02)if(liftPlane(s)>=landingY+k*treads.rise){steps.push([s,landingY+k*treads.rise]);k++}
  const G=prep([bx(.34,.028,T1-T0-.02),bx(.02,.05,T1-T0-.02,-.16,-.012)]),bar=prep([bx(.02,.045,T1-T0),bx(.02,.045,T1-T0,.32)])
  const t0=new T.Vector3(...frame(landing.s1+2).t).setY(0).normalize(),head=Math.atan2(-t0.z,t0.x)
  for(const side of [-1,1]){
   for(const [s,y] of steps){
    const q=offs(s+.17,0,side*(T0+T1)/2)
    for(const [m,mm] of [[G,grateM],[bar,dark]]){const o=new T.Mesh(m,mm);o.position.set(q.x,y-.015,q.z);if(m===bar)o.position.add(t0.clone().multiplyScalar(-.16));o.rotation.y=head;o.castShadow=m===G;o.receiveShadow=true;g.add(o)}
   }
   const a=landing.s0-.2,b=topS
   // The wide green channel between the rails and the treads, the outside one.
   g.add(sweep(a,b,rect(-.24,.02,side*zi,side*(zi+.2)),greenM,{step:1,flat:true}),sweep(a,b,rect(-.26,.04,side*T1,side*(T1+.07)),greenM,{step:1,flat:true}))
   for(let s=a+.6;s<b;s+=2.4){const j=seat(s,g);B(j,greenM,0,-.3,side*(T0+T1)/2,.08,.1,T1-zi);beam(j,greenM,[0,-.92,side*.28],[0,-.36,side*2.1],.1,.12);beam(j,greenM,[0,-.12,side*(gauge+.02)],[0,-.12,side*zi],.07,.07)}
   // Landing at the foot, grating bent over the top.
   deck(g,landing.s0,landing.s1,side*T0,side*T1,0);strip(g,flat,topS,[.0,side>0?T1:-T0],[.0,side>0?T0:-T1],grateM,{scale:.4,step:.5});for(let s=flat;s<topS;s+=.45){const j=seat(s,g);B(j,dark,0,-.02,side*(T0+T1)/2,.025,.045,T1-T0)}
   strip(g,a+1,b-.4,[-.02,side*(gauge+.07)],[-.02,side*zi],meshM,{scale:.3})
   // Handrails outside: round tube, its posts square to the slope's stringer.
   const heights=[.4,.76,1.1],n=Math.round((b-landing.s0)/1.6),top=h=>i=>offs(landing.s0+(b-landing.s0)*i/n,0,side*zo).add(V(0,h,0))
   for(const h of heights){const pts=Array.from({length:n+1},(_,i)=>top(h)(i));const o=new T.Mesh(tube(pts,h>1?.026:.021,{seg:7,n:n*2}),greenL);o.castShadow=true;g.add(o)}
   for(let i=0;i<=n;i++)beam(g,greenL,top(-.2)(i),top(1.1)(i),.05,.05,{round:true})
   // The end of the walkway over the top: a rail across at the outside, and
   // a closed end at the foot.
   for(const s of [topS-.02,landing.s0]){if(side>0&&s===landing.s0)continue;for(const h of heights){const p0=offs(s,0,side*(T0+.02)),p1=offs(s,0,side*zo);beam(g,greenL,p0.add(V(0,h,0)),p1.add(V(0,h,0)),.045,.045,{round:true})}const p0=offs(s,0,side*(T0+.02));beam(g,greenL,p0,p0.clone().add(V(0,1.1,0)),.05,.05,{round:true})}
   // Four conduits outside the stringer.
   for(let i=0;i<4;i++)g.add(sweep(landing.s0+3,topS-1.5-i*.3,ring(.021,side*(T1+.13+i*.052),-.02-i*.02,6),conduit,{step:1}))
   for(let s=landing.s0+4;s<topS-2;s+=3)B(seat(s,g),zinc,0,-.03,side*(T1+.2),.05,.02,.24)
   // Screens, lamps, junction boxes, by s.
   const tall=(s,h,z=zo)=>offs(s,0,side*z).add(V(0,h,0)),turn=(o,s)=>{facing(o,frameAt(s));return o}
   for(const [s,w] of side>0?[[178,1.6],[185.6,1.3],[196,1.6],[197.8,1.2],[216,1.5],[229,1.4]]:[[177,1.4],[186.6,1.7],[200.4,1.6],[214,1.4],[229.6,1.5]]){const o=B(g,M(0x4d5458,.5,.35,null),0,0,0,w,.62,.02);o.position.copy(tall(s,.58,zo-.045));turn(o,s)}
   for(let s=174.5+(side>0?0:1.1);s<topS;s+=10.6){
    const o=new T.Group();o.position.copy(tall(s,.8,zo-.12));turn(o,s);g.add(o)
    merged([cy(.1,.16,'x',0,0,0,16),cy(.115,.03,'x',-.08,0,0,16),bx(.04,.2,.04,.02,-.02,side*.09)],dark,o);merged([bx(.2,.09,.13,.3,-.12,side*.06)],white,o,false)
    g.add(new T.Mesh(tube([tall(s,.7,zo-.1),tall(s+.06,.5,zo-.03),tall(s+.02,.3,zo),tall(s+.04,.05,zo+.1)],.009,{seg:5,n:10}),cable))
   }
  }
  // Masts half way up with a camera and boxes, both sides, and at the top on
  // the right the anemometer.
  for(const [s,side,wind] of [[190.5,-1],[191.4,1],[topS-3.4,-1],[topS-2.6,1,true]]){
   const q=offs(s,0,side*(zo+.09)),top=wind?2.35:2.1
   beam(g,zinc,q.clone().add(V(0,-.1,0)),q.clone().add(V(0,top,0)),.055,.055,{round:true})
   if(s<230){const f=frameAt(s),yaw=Math.atan2(f.t.z,-f.t.x);for(const [h,w,hh,d] of [[2.15,.36,.3,.26],[1.72,.26,.24,.2],[1.36,.2,.16,.16]]){const o=B(g,white,q.x,q.y+h,q.z,w,hh,d);o.rotation.y=yaw}const o=new T.Mesh(cy(.06,.05,'x',0,0,0,14),dark);o.position.set(q.x,q.y+2.17,q.z).add(V(-Math.cos(yaw)*.2,0,Math.sin(yaw)*.2));o.rotation.y=yaw;g.add(o)}
   else B(g,dark,q.x,q.y+1.7,q.z,.16,.22,.16)
  }
  // The chain in its channel down the middle, two conduits left of it, the
  // anti-rollback rack close on its right.
  g.add(sweep(liftFoot+1,chainEnd-.1,rect(-.36,-.05,-.1,-.07),greenM,{step:1,flat:true}),sweep(liftFoot+1,chainEnd-.1,rect(-.36,-.05,.07,.1),greenM,{step:1,flat:true}),sweep(liftFoot+1,chainEnd-.1,rect(-.34,-.17,-.07,.07),M(0x141516,.7,.3,null),{step:1,flat:true}))
  for(const z of [-.24,-.3])g.add(sweep(liftFoot+3,crestS+.5,ring(.019,z,-.13,7),conduit,{step:1}))
  g.add(sweep(chainStart+2,crestS-1,rect(-.36,-.09,.125,.165),zinc,{step:1,flat:true}))
  {
   const tooth=extrude([[-.13,0],[.13,0],[.1,.05]],.036).translate(0,0,-.018),at=[];for(let s=chainStart+2.1;s<crestS-1.1;s+=.26)at.push(s)
   const o=new T.InstancedMesh(tooth,zinc,at.length),m=new T.Matrix4(),q=new T.Quaternion(),b=new T.Matrix4()
   at.forEach((s,i)=>{const f=frameAt(s);q.setFromRotationMatrix(b.makeBasis(f.t,f.n,f.b));o.setMatrixAt(i,m.compose(offs(s,-.09,.145),q,V(1,1,1)))});o.computeBoundingSphere();g.add(o)
  }
  g.add(sweep(chainStart+1,chainEnd-1,rect(-1.2,-1.03,-.12,.12),dark,{step:2,flat:true}))
  // Its drive, on a slab under the foot of the lift.
  {
   const s=liftFoot-1,f=frameAt(s),d=new T.Group(),gy=ground(f.p.x,f.p.z+2.6);d.position.set(f.p.x,gy+.1,f.p.z+2.6);d.rotation.y=head;g.add(d)
   B(d,concrete,0,0,0,3,.3,2.2);B(d,greenM,0,.3,0,2.5,.2,1.5);merged([bx(.7,.7,.5,-.5,.78,0),cy(.27,.85,'x',.45,.78,0,24),cy(.3,.08,'x',.06,.78,0,24),bx(.3,.2,.2,.45,1.12,0)],greenM,d);merged([cy(.09,1.1,'z',-.5,.78,-.7,14)],zinc,d)
   B(d,greenM,-.5,.8,-1.15,.8,.9,.12)
  }
  // The stairs from the landing to the ground.
  const l=landing,lb=stairs.lift.landings[0],fl=stairs.lift.flights[0]
  plate(g,lb.x0,lb.x1,lb.z0,lb.z1,lb.y,.05);B(g,greenM,(lb.x0+lb.x1)/2,lb.y-.15,lb.z0+.03,lb.x1-lb.x0,.2,.06);B(g,greenM,(lb.x0+lb.x1)/2,lb.y-.15,lb.z1-.03,lb.x1-lb.x0,.2,.06)
  for(const x of [lb.x0+.1,lb.x1-.1])for(const z of [lb.z0+.1,lb.z1-.1]){const y=ground(x,z);B(g,greenM,x,(lb.y-.2+y)/2,z,.12,lb.y-.2-y,.12);pad(g,x,y,z,.4)}
  handrail(g,lb.x0,lb.x1,lb.y,lb.z0+.03);cross(g,lb.x1,lb.y,lb.z0+.03,lb.z1)
  for(let i=0;i<fl.n-1;i++){const x=fl.x+i*fl.g,y=fl.y+(i+1)*fl.h;B(g,grateM,x+fl.g/2,y-.015,fl.z,fl.g,.03,fl.w);B(g,dark,x+.01,y-.02,fl.z,.02,.045,fl.w)}
  for(const e of [-1,1]){
   const z=fl.z+e*(fl.w/2+.03),x1=fl.x+(fl.n-1)*fl.g,y1=fl.y+(fl.n-1)*fl.h
   beam(g,greenM,[fl.x-.1,fl.y,z],[x1,y1-.02,z],.05,.24);for(const h of S.heights)beam(g,greenL,[fl.x,fl.y+fl.h+h,z],[x1,y1+h,z],.045,.045,{round:true});for(let i=0;i<=4;i++){const x=fl.x+(x1-fl.x)*i/4,y=fl.y+fl.h+(y1-fl.y-fl.h)*i/4;beam(g,greenL,[x,y-.1,z],[x,y+1.1,z],.05,.05,{round:true})}
  }
  batch(g)
 }
 // The chain itself.
 const pitch=.16,chainN=Math.floor((chainEnd-.2-chainStart)/pitch),chainS=Array.from({length:chainN},(_,i)=>chainStart+i*pitch)
 const chainMesh=new T.InstancedMesh(prep([new T.BoxGeometry(pitch+.03,.05,.009).translate(0,0,.032),new T.BoxGeometry(pitch+.03,.05,.009).translate(0,0,-.032),cy(.025,.062,'z',-pitch/2,0,0,8)]),M(0x5d6265,.35,.85,null),chainN);chainMesh.frustumCulled=false;chainMesh.receiveShadow=true;world.add(chainMesh)

 // ---- Columns: blue-green tubes with flanges, on round concrete footings.
 const columns=new T.Group();world.add(columns)
 {
  const round=new T.CylinderGeometry(.5,.5,1,24),up=new T.Quaternion()
  const disc=(m,p,q,d,l)=>{const o=new T.Mesh(round,m);o.scale.set(d,l,d);o.position.copy(p);o.quaternion.copy(q);o.castShadow=o.receiveShadow=true;columns.add(o);return o}
  for(const q of supports){
   {const j=seat(q.s,columns);B(j,spineM,0,-1.05,0,.66,.06,.8);B(j,blueS,0,-1.1,0,.6,.05,.74);for(const x of [-.25,.25])for(const z of [-.31,.31])B(j,zinc,x,-1.14,z,.05,.05,.05)}
   for(const l of q.legs){
    const g=ground(l[3],l[4]),a=V(l[0],l[1],l[2]),b=V(l[3],g+.25,l[4]),dir=a.clone().sub(b),len=dir.length();dir.normalize()
    const turn=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir)
    beam(columns,blueM,b,a,q.d,q.d,{round:true})
    for(let h=8.5;h<len-3;h+=9)for(const k of [-.03,.03])disc(blueS,b.clone().addScaledVector(dir,h+k),turn,q.d*1.24,.045)
    disc(blueS,b.clone().add(V(0,.03,0)),up,q.d*1.7,.05);disc(concrete,V(l[3],g-.1,l[4]),up,q.d*2.5,.7)
    for(let k=0;k<8;k++){const w=k*pi/4;B(columns,zinc,l[3]+Math.cos(w)*q.d*.73,g+.32,l[4]+Math.sin(w)*q.d*.73,.05,.1,.05)}
   }
   for(const r of q.arms||[]){beam(columns,blueM,r.slice(0,3),r.slice(3),q.d*.9,q.d*.9,{round:true});disc(blueS,V(...r.slice(3)),up,q.d*1.15,q.d*1.02)}
  }
 }
 for(const g of [root,section,columns,...pieces])batch(g)

 // ---- Moving it.
 const m4=new T.Matrix4(),q4=new T.Quaternion(),q5=new T.Quaternion(),yAxis=V(0,1,0),xAxis=V(1,0,0),one=V(1,1,1),tA=V(),basis=new T.Matrix4()
 const amber=new T.Color(0xffb000),off=new T.Color(0x3a3320),lit=new T.Color(0x46ff7a)
 // The chain's links: places and turns looked up from a table made once.
 const fine=Array.from({length:Math.ceil((chainEnd-chainStart+.4)/.04)},(_,i)=>{const s=chainStart+i*.04,f=frameAt(s);return {p:offs(s,-.12,0),q:new T.Quaternion().setFromRotationMatrix(basis.makeBasis(f.t,f.n,f.b))}})
 let shift=0,lastT=null,turned=true,lastPos=-1
 function update(s){
  const dt=lastT==null?0:Math.max(0,Math.min(1.5,s.time-lastT));lastT=s.time
  const pos=s.table.pos,z=tableZ*pos,moved=pos!==lastPos
  section.position.z=z
  pads.forEach((pair,i)=>{for(const p of pair)p.pad.position.z=p.k*(.156+.014*(1-s.grips[i]))})
  // Tires on either side turn against each other to push the train along.
  for(const t of tyres){const v=s.tyreV[t.i];if(v){turned=true;t.a+=t.k*v*dt/tyreR}}
  if(turned||moved){
   for(const [o,list] of wheelParts){list.forEach((t,i)=>{tA.copy(t.at);if(t.table)tA.z+=z;o.setMatrixAt(i,m4.compose(tA,q5.setFromAxisAngle(yAxis,t.a),one))});o.instanceMatrix.needsUpdate=true}
   turned=false
  }
  sensors.forEach((e,i)=>{ledMesh.setColorAt(i,s.desk.power?s.made[i]?amber:lit:off);if(moved){tA.copy(leds[i]);if(e.table)tA.z+=z;ledMesh.setMatrixAt(i,m4.compose(tA,q4.identity(),one))}})
  ledMesh.instanceColor.needsUpdate=true;if(moved)ledMesh.instanceMatrix.needsUpdate=true
  if(s.chainV||lastPos<0){
   shift=(shift+s.chainV*dt)%pitch
   for(let i=0;i<chainN;i++){const f=fine[Math.round((i*pitch+shift)/.04)];chainMesh.setMatrixAt(i,m4.compose(f.p,f.q,one))}
   chainMesh.instanceMatrix.needsUpdate=true
  }
  for(const p of pins)p.pin.position.x=-p.k*(.12*s.table.lock-.06)+p.k*.02
  if(moved){
   wheels.forEach(([x,y,wz],i)=>wheelMesh.setMatrixAt(i,m4.compose(tA.set(x,y,wz+z),q4.setFromAxisAngle(xAxis,z/.13),one)));wheelMesh.instanceMatrix.needsUpdate=true
   // The cable chain: fixed end on the ground, moving end on the section.
   const fix=1.9,zm=.6+z,bend=(5.2+fix+zm)/2;cc.low.position.z=(fix+bend)/2;cc.low.scale.z=Math.max(.05,bend-fix);cc.high.position.z=(zm+bend)/2;cc.high.scale.z=Math.max(.05,bend-zm);cc.bend.position.set(chainX,.89,bend)
  }
  lastPos=pos
 }
 return {...S,root,section,pieces,columns,update,pad}
}
