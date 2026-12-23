// Iron Menace's maintenance bay: the larger block beside the station on the
// exit side, behind a wall (the player). From the front-row videos and the
// player's photograph of the transfer section: an open steel shed with dark
// and dark red columns and no walls but the station's, a rusty corrugated
// gable over the brake-run face, fluorescent strips, a hook on a monorail.
// It stands a story up (f60X7NhdKTY): the outer half has its floor at the
// platform's height with grey rails round it and steps down to the ground,
// the lane with the storage track a railed work floor 1.7 m lower, and below
// both there is only steel. What stands on its floor is not visible there, so the
// equipment (bench, tool chest, wheel racks, spares, parts washer, jacks,
// compressor) is what such a bay is likely to hold, not a record of it.
import * as T from 'three'
import {RAIL,P,joints} from './track.js'
import {deckY} from './trackwork.js'
import {bayFloor,stairs} from './stairs.js'

const pi=Math.PI
export function maintenanceBay({world,M,B,beam,batch,canvasTex,bay,storageZ,rustRoof,rustWhite,wall,wood,fascia,ceilM,steelRed,charcoal,deck,tw,flight}){
 const g=new T.Group();world.add(g)
 const {x0,x1,z0,z1,eave,ridge}=bay,zc=(z0+z1)/2,hw=(z1-z0)/2,mx=(x0+x1)/2,len=x1-x0
 const {railM,spineM,railing,cabinet,machine,merged,bx,cy,plate,handrail,zinc,dark,cable}=tw
 const flat=(c,r=.5,m=.2)=>M(c,r,m,null)
 // ---- Two floors: beside the storage track, and the outer one from split on,
 // with the hole in it for the steps between them. Deep beams under both,
 // posts down to footings; bare ground below.
 const lane=bayFloor,split=storageZ+2.5,hole=[x1-3.2,x1-.3,split+.96],grey=flat(0x3b3e41,.6,.5),pale=flat(0x9aa0a3,.5,.5),concrete=flat(0xb9b4aa,.9,0)
 B(g,M(0xa7a39a,.88,.02),mx,.03,zc,len+.6,.06,z1-z0+.4)
 plate(g,x0+.1,x1-.1,z0+.1,split-.02,lane,.05,grey)
 B(g,flat(0xe3b41e,.7,0),mx,lane+.003,storageZ-2.45,len-.6,.006,.08,{shadow:false})
 plate(g,x0+.1,hole[0],split,hole[2],deckY,.05,grey);plate(g,x0+.1,x1-.1,hole[2],z1-.1,deckY,.05,grey)
 {
  const under=(y,x,z,l,d,h=.34)=>{B(g,charcoal,x,y-.07-h/2,z,l,h,d)}
  for(const z of [z0+.4,storageZ-1.1,storageZ+1.1])under(lane,mx,z,len-.2,.18,.5)
  for(let x=x0+1.1;x<x1-.4;x+=1.35)under(lane,x,(z0+split)/2,.1,split-z0-.2,.2)
  under(deckY,mx,split+.04,len-.2,.1,.3);under(deckY,mx,hole[2]+.04,len-.2,.14,.3);under(deckY,mx,z1-.2,len-.2,.18,.4)
  for(let x=x0+1.1;x<x1-.4;x+=1.35)under(deckY,x,(hole[2]+z1)/2,.1,z1-hole[2]-.2,.2)
  for(let x=x0+1.1;x<hole[0];x+=1.35)under(deckY,x,(split+hole[2])/2,.1,hole[2]-split,.2)
  for(const x of [x0+.2,x0+4.95,x0+9.75,x1-.2]){
   for(const z of [storageZ-1.1,storageZ+1.1,split+.1]){const h=z>split?deckY-.4:lane-.5;B(g,steelRed,x,h/2,z,.18,h,.18);B(g,concrete,x,.14,z,.6,.28,.6);B(g,charcoal,x,.3,z,.32,.03,.32)}
   for(const z of [z0+.35,z1-.2])B(g,concrete,x,.14,z,.7,.28,.7)
   under(lane,x,(z0+split)/2,.18,split-z0,.4);under(deckY,x,(split+z1)/2,.18,z1-split,.4)
   beam(g,steelRed,[x,.4,storageZ-1.1],[x,lane-.6,storageZ+1.1],.08,.08);beam(g,steelRed,[x,.4,storageZ+1.1],[x,lane-.6,storageZ-1.1],.08,.08)
  }
  // Red braces in the end bays of the outer face, below the floor too.
  for(const [a,b] of [[x0+.2,x0+4.95]]){beam(g,steelRed,[a,.4,z1-.2],[b,deckY-.5,z1-.2],.08,.08);beam(g,steelRed,[b,.4,z1-.2],[a,deckY-.5,z1-.2],.08,.08)}
 }
 // ---- Steel: I-section columns at the bays, dark red eaves beams and
 // trusses, purlins; bracing in the end bays.
 const I=(x,z,y0,y1,m=charcoal)=>{const h=y1-y0,y=(y0+y1)/2;B(g,m,x-.12,y,z,.03,h,.24);B(g,m,x+.12,y,z,.03,h,.24);B(g,m,x,y,z,.22,h,.03);B(g,flat(0x8d8f90,.6,.5),x,y0+.02,z,.42,.04,.42)}
 const frames=[x0+.2,x0+4.95,x0+9.75,x1-.2]
 for(const x of frames){
  I(x,z1-.2,.28,eave,steelRed);I(x,z0+.35,.28,eave)
  // A truss across at each frame.
  B(g,steelRed,x,eave-.12,zc,.18,.24,z1-z0)
  for(const side of [-1,1])beam(g,steelRed,[x,eave,zc+side*(hw-.2)],[x,ridge-.15,zc],.16,.2)
  for(let k=1;k<=5;k++){const f=k/6,z=zc-hw+f*2*hw,top=eave+(ridge-eave)*(1-Math.abs(z-zc)/hw)-.15;beam(g,steelRed,[x,eave-.05,z],[x,top,z],.08,.08);const nz=zc-hw+(k+(z<zc?1:-1))/6*2*hw,nt=Math.max(eave,eave+(ridge-eave)*(1-Math.abs(nz-zc)/hw)-.15);if(k!==3)beam(g,steelRed,[x,eave-.05,z],[x,nt,nz],.07,.07)}
 }
 for(const z of [z0+.35,z1-.2])B(g,steelRed,mx,eave-.2,z,len,.32,.16)
 for(const side of [-1,1])for(let k=1;k<=4;k++){const z=zc+side*hw*k/4.6,y=ridge-(ridge-eave)*(k/4.6)-.06;B(g,flat(0x2a2b2c,.6,.4),mx,y,z,len,.12,.07)}
 for(const [a,b] of [[frames[0],frames[1]],[frames[2],frames[3]]]){beam(g,steelRed,[a,deckY+.1,z1-.2],[b,eave-.4,z1-.2],.05,.05,{round:true});beam(g,steelRed,[b,deckY+.1,z1-.2],[a,eave-.4,z1-.2],.05,.05,{round:true})}
 // ---- Roof, and the corrugated gables over the open ends.
 const rust=rustWhite.clone();rust.repeat.set(.45,.45);rust.needsUpdate=true
 const rustM=new T.MeshStandardMaterial({map:rust,roughness:.75,metalness:.35,side:T.DoubleSide})
 for(const x of [x0-.02,x1+.02]){
  const low=eave-.04,s=new T.Shape([[z0,low],[z1,low],[z1,eave],[zc,ridge],[z0,eave]].map(p=>new T.Vector2(...p)))
  const o=new T.Mesh(new T.ShapeGeometry(s),rustM);o.position.x=x;o.rotation.y=-pi/2;o.castShadow=true;g.add(o)
  B(g,steelRed,x,low-.12,zc,.14,.24,z1-z0+.1)
 }
 const across=rustRoof.clone();across.center.set(.5,.5);across.rotation=pi/2;across.repeat.set(8,2);across.needsUpdate=true
 const topM=new T.MeshStandardMaterial({map:across,color:new T.Color(1.75,1.6,1.5),roughness:.75,metalness:.35})
 for(const side of [-1,1]){
  const run=hw+.6,drop=(ridge-eave)*run/hw,l=Math.hypot(run,drop)
  const roof=new T.Mesh(new T.BoxGeometry(len+1.5,.07,l),[fascia,fascia,topM,ceilM,fascia,fascia])
  roof.position.set(mx+.35,ridge+.06-drop/2,zc+side*run/2);roof.rotation.x=side*Math.atan2(ridge-eave,hw);roof.castShadow=roof.receiveShadow=true;g.add(roof)
 }
 B(g,flat(0x5a3020,.8),mx+.35,ridge+.13,zc,len+1.5,.1,.42)
 // Gutter and downpipes.
 beam(g,flat(0x6a6d6f,.45,.6),[x0-.35,eave-.1,z1+.66],[x1+1,eave-.1,z1+.66],.14,.14,{round:true});for(const x of [x0,x1])beam(g,flat(0x6a6d6f,.45,.6),[x,eave-.12,z1+.62],[x,.1,z1+.3],.09,.09,{round:true})
 // ---- The wall to the station, down to the work floor.
 wall(g,true,z0+.05,x0,x1,lane-.45,eave,[],wood,.12)
 // ---- Storage track on dark red beams, stop blocks at its end.
 const s0=joints[1]+.01,s1=x1-.75,sl=s1-s0
 for(const side of [-1,1]){const o=new T.Mesh(new T.CylinderGeometry(.085,.085,sl,14),railM);o.rotation.z=pi/2;o.position.set(s0+sl/2,RAIL-.085,storageZ+side*.6);o.castShadow=o.receiveShadow=true;g.add(o)}
 B(g,spineM,s0+sl/2,RAIL-.69,storageZ,sl,.66,.66)
 for(let x=s0+.05;x<s1;x+=1.3)for(const side of [-1,1])beam(g,spineM,[x,RAIL-.11,storageZ+side*.55],[x,RAIL-.32,storageZ+side*.24],.04,.14)
 for(const x of [s0+.4,-1.2,2.6,6.4,s1-.5]){B(g,steelRed,x,(lane+RAIL-1.02)/2,storageZ,.22,RAIL-1.02-lane,1.6);for(const side of [-1,1]){B(g,steelRed,x,lane+.02,storageZ+side*.6,.26,.04,.26)}}
 B(g,flat(0xe3b41e,.5),s1-.12,RAIL+.12,storageZ,.14,.42,1.5);for(const side of [-1,1])merged([cy(.09,.22,'x',s1-.3,RAIL+.12,storageZ+side*.45,16)],flat(0x17181a,.8,0),g)
 // Drive tyres that take the train in, the bay's own three sets.
 const spin=[]
 for(const x of [-3,1,5]){
  const list=[]
  for(const side of [-1,1])for(const e of [-1,1]){
   const w=new T.Group();w.position.set(x+e*.185,RAIL-.015,storageZ+side*.3);w.userData.keep=true;g.add(w)
   merged([cy(.165,.1,'y',0,0,0,28)],flat(0x17181a,.88,.02),w);merged([cy(.1,.112,'y',0,0,0,20)],machine,w);merged([cy(.03,.13,'y',0,0,0,12),cy(.011,.126,'y',.066,0,0,8),cy(.011,.126,'y',-.033,0,.057,8),cy(.011,.126,'y',-.033,0,-.057,8)],zinc,w)
   list.push({w,side});merged([bx(.3,.16,.24,x+e*.23,RAIL-.2,storageZ+side*.3),cy(.12,.38,'x',x+e*.62,RAIL-.17,storageZ+side*.3,18)],machine,g)
  }
  spin.push(...list)
 }
 // ---- Grey rails round both floors, a yellow edge along the storage track
 // where the cars stand close; steps down inside at the lift end, and the
 // mechanics' own down to the ground on the outer face.
 {
  const lo=split,b=hole[0],top=stairs.bay.landings[0],across=(x,y,p,q)=>{for(const h of [.38,.74,1.08])beam(g,pale,[x,y+h,p],[x,y+h,q],.045,.045,{round:true});const n=Math.max(1,Math.round((q-p)/1.6));for(let i=0;i<=n;i++)beam(g,pale,[x,y-.1,p+(q-p)*i/n],[x,y+1.08,p+(q-p)*i/n],.045,.045,{round:true})}
  B(g,flat(0xe3b41e,.7,0),(x0+b)/2+.05,deckY+.003,lo+.05,b-x0-.1,.006,.1,{shadow:false})
  handrail(g,x0+.12,top.x0,deckY,z1-.08,{toe:-1,mat:pale});handrail(g,top.x1,x1-.12,deckY,z1-.08,{toe:-1,mat:pale})
  across(x0+.12,deckY,lo+.05,z1-.08);across(x1-.12,deckY,hole[2],z1-.08)
  across(x1-.12,lane,z0+.2,split);across(x0+.12,lane,z0+.2,storageZ-2.45);across(x0+.12,lane,storageZ+2.3,split)
  handrail(g,b,x1-.12,deckY,hole[2]+.02,{mat:pale})
  const n=9,run=.27,h=(deckY-lane)/n
  for(let k=1;k<n;k++)B(g,grey,b+run*(k-.5),deckY-k*h-.018,lo+.5,run,.036,.86)
  for(const z of [lo+.05,lo+.95])beam(g,charcoal,[b,deckY-.12,z],[b+run*(n-1),lane+.1,z],.05,.2)
  for(const q of [.55,1.05])beam(g,pale,[b,deckY+q,lo+.05],[b+run*(n-1),lane+.12+q,lo+.05],.042,.042,{round:true});for(const [x,y] of [[b,deckY],[b+run*(n-1),lane]])beam(g,pale,[x,y,lo+.05],[x,y+1.1,lo+.05],.045,.045,{round:true})
  plate(g,top.x0,top.x1,z1-.14,top.z1,deckY,.05,grey);for(const x of [top.x0+.08,top.x1-.08]){B(g,steelRed,x,deckY-.2,(z1+top.z1)/2,.1,.26,top.z1-z1+.1);B(g,steelRed,x,(deckY-.3)/2,top.z1-.1,.12,deckY-.3,.12);B(g,concrete,x,.1,top.z1-.1,.4,.2,.4)}
  handrail(g,top.x0,top.x1,deckY,top.z1-.02,{mat:pale});across(top.x0+.02,deckY,z1-.1,top.z1-.02)
  for(const q of stairs.bay.flights)flight(g,q,{tread:grey,stringer:pale,rail:pale})
 }
 // ---- Light: fluorescent battens in two rows, and lamps for the scene.
 const tubeM=new T.MeshStandardMaterial({color:0xf4f8ff,emissive:0xeaf2ff,emissiveIntensity:1.6,roughness:.4})
 for(const z of [storageZ-2.3,storageZ+2.6])for(let x=x0+1.6;x<x1-.8;x+=3.1){B(g,flat(0xd6d8d8,.5),x,eave-.42,z,1.5,.07,.2);for(const d of [-.05,.05])merged([cy(.018,1.42,'x',x,eave-.47,z+d,8)],tubeM,g,false);for(const d of [-.6,.6])beam(g,dark,[x+d,eave-.38,z],[x+d,eave+.1,z],.012,.012)}
 for(const x of [x0+3,x1-3.5]){const l=new T.PointLight(0xf2f6ff,7,15,1.5);l.position.set(x,eave-.7,storageZ+.4);g.add(l)}
 // ---- The hoist: a monorail over the track, its trolley, chain and hook.
 const hoist=new T.Group();hoist.userData.keep=true
 {
  B(g,steelRed,mx,eave-.34,storageZ,len+.9,.03,.18);B(g,steelRed,mx,eave-.5,storageZ,len+.9,.3,.02);B(g,steelRed,mx,eave-.66,storageZ,len+.9,.03,.18)
  g.add(hoist);hoist.position.set(x0+.9,eave-.68,storageZ)
  const y=flat(0xf0b61c,.45)
  merged([bx(.42,.2,.26,0,-.16,0),cy(.13,.3,'x',.34,-.18,0,18),bx(.18,.16,.2,-.3,-.18,0)],y,hoist);merged([cy(.05,.24,'z',-.12,.02,0,12),cy(.05,.24,'z',.12,.02,0,12),bx(.36,.04,.03,0,-.03,.12),bx(.36,.04,.03,0,-.03,-.12)],dark,hoist)
  merged([cy(.008,1.5,'y',0,-1,0,6),cy(.045,.11,'y',0,-1.78,0,12),cy(.006,2.3,'y',-.28,-1.4,.12,5)],zinc,hoist)
  const hook=new T.Mesh(new T.TorusGeometry(.06,.016,8,20,4.4),flat(0xc8121d,.4,.4));hook.position.set(0,-1.9,0);hook.rotation.z=-.7;hoist.add(hook)
  merged([bx(.06,.2,.05,-.28,-2.62,.12)],y,hoist)
 }
 // ---- On the floor and the platforms.
 const front=z1-.95
 let floor=deckY+.001
 {
  // Workbench along the outer side: vice, bench grinder, manuals, lamp.
  const x=x0+2.4,z=front,top=floor+.92
  B(g,flat(0x6d5236,.85,0),x,top,z,2.4,.07,.72);for(const dx of [-1.1,1.1])for(const dz of [-.3,.3])B(g,flat(0x3c5c7c,.5),x+dx,floor+.45,z+dz,.07,.9,.07)
  B(g,flat(0x3c5c7c,.5),x,floor+.28,z,2.2,.03,.62);for(let i=0;i<5;i++)B(g,flat([0x8a2c22,0x37516e,0x5e6a35,0x9a7a2c,0x4a4c50][i],.7),x-.9+i*.44,floor+.41,z,.34,.23,.42)
  merged([bx(.16,.14,.2,x-.85,top+.11,z-.24),bx(.2,.09,.05,x-.85,top+.2,z-.36),bx(.2,.09,.05,x-.85,top+.2,z-.27),cy(.014,.3,'z',x-.85,top+.15,z-.46,8)],flat(0x3d6b8d,.45,.4),g)
  merged([bx(.16,.14,.14,x+.8,top+.11,z),cy(.075,.03,'x',x+.67,top+.17,z,18),cy(.075,.03,'x',x+.93,top+.17,z,18)],flat(0x55595c,.5,.5),g)
  B(g,flat(0xf3f3ee,.8,0),x+.1,top+.045,z-.1,.3,.02,.22).rotation.y=.3
 }
 {
  // Red tool chest on castors, drawers with bright pulls.
  const x=x0+4.55,z=front
  B(g,flat(0xb3141b,.35),x,floor+.62,z,.95,1,.5);for(let k=0;k<7;k++){B(g,flat(0x7d0d12,.4),x,floor+.22+k*.135,z-.252,.88,.008,.004,{shadow:false});B(g,zinc,x,floor+.3+k*.135,z-.262,.62,.016,.02)}
  for(const dx of [-.38,.38])merged([cy(.06,.04,'z',x+dx,floor+.06,z,12)],flat(0x17181a,.8,0),g)
  B(g,flat(0x17181a,.7,0),x,floor+1.13,z,.97,.02,.52)
 }
 {
  // Rack of spare wheels: the train's running, guide and upstop wheels.
  const x=x0+6.75,z=front+.1
  for(const dx of [-.95,.95])for(const dz of [-.22,.22])B(g,flat(0x2f5da8,.5),x+dx,floor+.95,z+dz,.05,1.9,.05)
  for(const y of [.35,.98,1.61]){
   B(g,flat(0xd0762a,.5),x,floor+y,z-.22,1.95,.07,.04);B(g,flat(0xd0762a,.5),x,floor+y,z+.22,1.95,.07,.04)
   const r=y>1.5?.1:y>.9?.13:.18,n=Math.floor(1.7/(r*2+.03))
   const tyreL=[],hubL=[];for(let i=0;i<n;i++){const wx=x-.82+r+i*(r*2+.03);tyreL.push(cy(r,.09,'z',wx,floor+y+.05+r,z,24));hubL.push(cy(r*.66,.1,'z',wx,floor+y+.05+r,z,18),cy(.025,.13,'z',wx,floor+y+.05+r,z,8))}
   merged(tyreL,flat(y>1.5?0x2d2f31:0xe0c79a,.6,0),g);merged(hubL,flat(0xb5babd,.35,.8),g)
  }
 }
 {
  // Drive tyres and a spare gearmotor on a pallet, seen under the tracks too.
  const x=x0+9.1,z=front-.05
  for(let k=0;k<5;k++)B(g,flat(0x9c7b52,.9,0),x,floor+.12,z-.42+k*.21,1.15,.025,.12);for(const dz of [-.4,0,.4])B(g,flat(0x8a6b45,.9,0),x,floor+.05,z+dz,1.15,.1,.09)
  for(let i=0;i<4;i++)merged([new T.TorusGeometry(.115,.05,10,26).rotateX(pi/2).translate(x-.3,floor+.19+i*.1,z-.12)],flat(0x17181a,.88,0),g)
  merged([bx(.3,.18,.26,x+.12,floor+.24,z+.1),cy(.13,.42,'x',x+.44,floor+.28,z+.1,20)],machine,g)
 }
 {
  // Down on the work floor: parts shelves by the station wall, bins in rows.
  floor=lane+.001
  const x=x0+3.2,z=z0+.38
  for(const dx of [-1.2,0,1.2])B(g,flat(0x6e7478,.5,.5),x+dx,floor+.95,z,.04,1.9,.34)
  const bins=[0xc23a22,0x2c62a8,0xe0ac1d,0x3b7d45]
  for(let r=0;r<4;r++){B(g,flat(0x6e7478,.5,.5),x,floor+.25+r*.42,z,2.44,.03,.36);for(let i=0;i<11;i++)B(g,flat(bins[(i*3+r)%4],.6,0),x-1.08+i*.216,floor+.35+r*.42,z+.02,.18,.15,.28)}
 }
 {
  // Shop compressor and receiver, grease drum on a dolly, parts washer.
  const x=x0+7.4,z=z0+.6
  merged([cy(.28,1.4,'x',x,floor+.42,z,22),new T.SphereGeometry(.28,18,10).scale(.45,1,1).translate(x-.7,floor+.42,z),new T.SphereGeometry(.28,18,10).scale(.45,1,1).translate(x+.7,floor+.42,z)],flat(0x1f4f8c,.4,.3),g)
  merged([bx(.34,.3,.3,x-.25,floor+.86,z),cy(.2,.04,'z',x-.25,floor+.88,z+.2,22),cy(.13,.34,'x',x+.3,floor+.84,z,18)],flat(0x3b4043,.5,.5),g);for(const dx of [-.5,.5])B(g,dark,x+dx,floor+.1,z,.08,.2,.42)
  const d=x+1.55
  merged([cy(.29,.86,'y',d,floor+.52,z,26)],flat(0x1f3b63,.45,.3),g);merged([cy(.297,.025,'y',d,floor+.34,z,26),cy(.297,.025,'y',d,floor+.7,z,26),cy(.04,.5,'y',d,floor+1.2,z,10),bx(.1,.12,.1,d,floor+1.45,z)],zinc,g)
 }
 {
  // A pair of track jacks under the storage track, axle stands, cones and a
  // step ladder; hose reel, fire extinguisher and first-aid box on a column.
  const jy=flat(0xe04a18,.45)
  for(const [x,z] of [[-.2,storageZ-1.5],[4,storageZ+1.6]]){merged([bx(.5,.1,.36,x,floor+.08,z),cy(.07,.46,'y',x,floor+.35,z,16),cy(.11,.03,'y',x,floor+.68,z,16)],jy,g);merged([cy(.045,.16,'y',x,floor+.6,z,14)],zinc,g);beam(g,jy,[x+.2,floor+.16,z],[x+.95,floor+.75,z],.035,.035,{round:true})}
  floor=deckY
  for(const [x,z] of [[-3.3,z1-.6],[-2.9,z1-.45]]){merged([new T.ConeGeometry(.13,.5,18).translate(x,floor+.28,z),bx(.32,.03,.32,x,floor+.02,z)],flat(0xf05a14,.6,0),g);merged([cy(.09,.09,'y',x,floor+.32,z,18,.066)],flat(0xf2f2ee,.5,0),g)}
  const c=frames[1],z=z1-.42
  merged([cy(.075,.42,'y',c+.22,floor+1.15,z,16),cy(.03,.08,'y',c+.22,floor+1.4,z,10)],flat(0xc8121d,.35),g);B(g,flat(0x17181a,.5),c+.22,floor+1.46,z,.1,.04,.05)
  merged([new T.TorusGeometry(.2,.055,10,28).translate(c,floor+2.35,z-.03)],flat(0x1d4a86,.6,0),g);merged([cy(.09,.16,'z',c,floor+2.35,z,16)],zinc,g)
  B(g,flat(0xf2f2ee,.5,0),frames[2],floor+1.5,z,.34,.26,.12);B(g,flat(0x1b8a4a,.5,0),frames[2],floor+1.5,z-.065,.05,.16,.01);B(g,flat(0x1b8a4a,.5,0),frames[2],floor+1.5,z-.065,.16,.05,.01)
  floor=lane
  const lx=x1-1.3,lz=z0+.75
  for(const s of [-1,1])for(const d of [-.22,.22])beam(g,flat(0xf0b61c,.5),[lx+s*.42,floor,lz+d*1.15],[lx+s*.06,floor+1.9,lz+d*.8],.05,.03);for(let k=1;k<7;k++)B(g,zinc,lx-.42+.36*k/7,floor+1.9*k/7,lz,.08,.02,.46-.02*k)
 }
 {
  // A spare seat and vest on a stand, and a board: LOCKOUT, drawings.
  const wx=x0+5.6,tex=canvasTex(512,340,(c,w,h)=>{
   c.fillStyle='#e9e6dc';c.fillRect(0,0,w,h);c.fillStyle='#b51d1d';c.fillRect(0,0,w,64);c.fillStyle='#fff';c.font='bold 40px Arial';c.textAlign='center';c.fillText('LOCK OUT · TAG OUT · TRY OUT',w/2,46,w-24)
   c.fillStyle='#f8f8f4';for(const [x,y,ww,hh] of [[18,82,150,110],[184,82,150,110],[350,82,144,110],[18,208,230,116],[264,208,230,116]]){c.fillStyle='#fbfbf8';c.fillRect(x,y,ww,hh);c.strokeStyle='#3a5a80';c.strokeRect(x+8,y+8,ww-16,hh-16);c.beginPath();for(let i=0;i<6;i++){c.moveTo(x+14,y+22+i*hh/8);c.lineTo(x+ww-18-(i*23)%50,y+22+i*hh/8)}c.stroke()}
  })
  const m=new T.Mesh(new T.PlaneGeometry(1.7,1.13),new T.MeshStandardMaterial({map:tex,roughness:.7}));m.position.set(wx,floor+1.75,z0+.125);g.add(m);B(g,flat(0x6e5a3a,.8,0),wx,floor+1.75,z0+.115,1.78,1.21,.012)
  B(g,flat(0xd0d3d4,.5),wx+1.7,floor+1.55,z0+.16,.42,.6,.12);B(g,flat(0xc8121d,.4),wx+1.7,floor+1.62,z0+.23,.05,.14,.04)
 }
 {
  // Conduits and cable tray along the station wall.
  B(g,zinc,mx,floor+3.1,z0+.2,len-.6,.06,.16);merged([cy(.02,len-.7,'x',mx,floor+3.15,z0+.17,6),cy(.02,len-.7,'x',mx,floor+3.15,z0+.23,6)],cable,g)
 }
 batch(g)
 let last=null
 function update(s){
  const dt=last==null?0:Math.max(0,Math.min(1.5,s.time-last));last=s.time
  const t=s.trains.find(x=>x.phase==='shunt')
  if(t&&t.v)for(const p of spin)p.w.rotation.y+=p.side*t.v*dt/.165
 }
 return {update}
}
