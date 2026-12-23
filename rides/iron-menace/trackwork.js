// Iron Menace's track and everything on it, in three.js: rails, box spine and
// gull-wing crossties, the retractable magnetic brake fins, the clamp brakes,
// the drive tyres and their gearmotors, the proximity switches, the chain and
// its anti-rollback rack, the supports, the decks beside the brake run, the
// lift's stairs and the crest platform, and the transfer section that slides
// into the maintenance bay with its rails, tyres, decks and cabinets.
//
// Shapes and positions are read off the player's two front-row videos and
// photographs (see track.js). Not seen there, and so estimated: everything
// under the decks (runway, wheels, drive, cable chain), the lift's drive and
// the number and spacing of the supports.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {at,frame,sAt,L,courseS,P,RAIL,zones,joints,magnets,clamps,tyreSets,sensors,curveS,lipS,liftA,holdStartX,crestY,chainEnd} from './track.js'
import {transferTravel} from './equipment.js'
import {ramp,stairX,bendS} from './footway.js'
export {stairX}
import {room} from './power.js'
import {station} from './platform.js'
import {channel} from './stairs.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
export const deckY=P-.13,deckIn=1.3,deckOut=3.4
const gauge=.6,railR=.085,deckN=deckY-RAIL   // deck above the rails, square to the track
const stairIn=1.35,stairOut=3.5
const lipX=at(lipS).x

export function trackwork({world,M,B,beam,batch,canvasTex,weather}){
 const root=new T.Group(),section=new T.Group();world.add(root,section)
 // Everything between the joints rides on the section.
 const home=x=>x>joints[0]&&x<joints[1]?section:root
 // ---- Materials.
 const orangeC=0xc4501c,spineM=weather(new T.MeshStandardMaterial({color:orangeC,roughness:.42,metalness:.2}),{scale:.6,amount:.07,streak:.2,rough:.1,grime:[.35,.22,.15],seed:7})
 const spineS=new T.MeshStandardMaterial({color:0xc04e1c,roughness:.42,metalness:.2})
 const railM=new T.MeshStandardMaterial({color:0xc8541e,roughness:.3,metalness:.35})
 const machine=M(0xb8431d,.45,.25,null),maroon=M(0x9c3a26,.5,.25,null),fin=M(0xe3dedb,.35,.35,null)
 const chrome=M(0xd4d8da,.2,.95,null),zinc=M(0xb9bdbf,.35,.8,null),rubber=M(0x17181a,.88,.02,null),teal=M(0x18b7a0,.45,.05,null),cable=M(0x121314,.6,.1,null)
 const frameM=M(0x24272a,.5,.45),frameS=M(0x24272a,.5,.45,null),dark=M(0x2b2e31,.5,.5,null),railing=M(0x4a4d50,.42,.6,null),concrete=M(0xb9b4aa,.9,0,null)
 // The lift's stairs and supports: mid grey, sampled from the front-row video.
 const liftM=M(0x76787a,.55,.35),liftR=M(0x85888a,.45,.5,null)
 const runRed=M(0x6b1a16,.55,.4,null),cabinet=M(0xd9dcdd,.42,.3,null)
 // Clean diamond plate, .4 m to a tile.
 const plateTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#8d8f90';g.fillRect(0,0,w,h);const n=10,d=w/n
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){g.save();g.translate((x+.5)*d,(y+.5)*d);g.rotate((x+y)%2?pi/4:-pi/4);g.fillStyle='#5f6162';g.fillRect(-8,-1.2,17,4.4);g.fillStyle='#c4c6c7';g.fillRect(-8,-2.6,16,4);g.restore()}
 },true)
 const plateM=new T.MeshStandardMaterial({map:plateTex,color:0x7b7b78,roughness:.42,metalness:.12,envMapIntensity:.55})
 const treadM=M(0xa9acae,.5,.45,null)
 // Chain link, six diamonds to a tile.
 const meshTex=canvasTex(512,512,(g,w,h)=>{
  g.clearRect(0,0,w,h);const n=6,d=w/n
  for(const [c,o,l] of [['#1f2223',3,10],['#6d7274',0,7]]){g.strokeStyle=c;g.lineWidth=l;for(let k=-n;k<=n;k++){g.beginPath();g.moveTo(k*d+o,o-4);g.lineTo(k*d+w+o,h+o-4);g.stroke();g.beginPath();g.moveTo(k*d+w+o,o-4);g.lineTo(k*d+o,h+o-4);g.stroke()}}
 },true)
 const meshM=new T.MeshStandardMaterial({map:meshTex,transparent:true,alphaTest:.2,side:T.DoubleSide,roughness:.5,metalness:.6})
 // ---- Frames along the track and swept shapes.
 // p on the rails' centre, t forward, n up from the rails, b to the right; a
 // is the pitch where the track runs straight.
 const zed=V(0,0,1)
 const frameAt=s=>{
  if(s>courseS){const f=frame(s),t=V(...f.t),n=V(...f.u);return {p:V(...f.p),t,n,b:t.clone().cross(n),a:0}}
  const p=at(s);return {p:V(p.x,p.y,0),t:V(Math.cos(p.a),Math.sin(p.a),0),n:V(-Math.sin(p.a),Math.cos(p.a),0),b:zed,a:p.a}
 }
 const offs=(s,dn,dz=0)=>{const f=frameAt(s);return f.p.addScaledVector(f.n,dn).addScaledVector(f.b,dz)}
 const turnTo=new T.Matrix4(),facing=(o,f)=>o.quaternion.setFromRotationMatrix(turnTo.makeBasis(f.t,f.n,f.b))
 // Extrude a closed cross-section (points as [normal, across]) along the
 // track; flat gives each side its own normals.
 function sweep(a,b,shape,mat,{step=.5,flat=false,path=frameAt}={}){
  if(flat)shape=shape.flatMap((p,i)=>[p,shape[(i+1)%shape.length]])
  const n=Math.max(1,Math.ceil((b-a)/step)),pos=[],uv=[],idx=[],k=shape.length
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,f=path(s);shape.forEach(([dn,dz],j)=>{const q=f.p.clone().addScaledVector(f.n,dn).addScaledVector(f.b||zed,dz);pos.push(q.x,q.y,q.z);uv.push(j/(k-1),s-a)})}
  for(let i=0;i<n;i++)for(let j=0;j<k;j+=flat?2:1){const a0=i*k+j,a1=i*k+(j+1)%k,b0=a0+k,b1=a1+k;idx.push(a0,b0,a1,a1,b0,b1)}
  if(flat)for(const i of [0,n]){const o=pos.length/3;for(let j=0;j<k;j+=2){const q=3*(i*k+j);pos.push(pos[q],pos[q+1],pos[q+2]);uv.push(0,0)}for(let j=1;j<k/2-1;j++)idx.push(...(i?[o,o+j+1,o+j]:[o,o+j,o+j+1]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m
 }
 // An open strip between two edges (chain link beside the track); each edge
 // is an offset from the track or a function of the distance along it.
 function strip(p,a,b,e0,e1,mat=meshM,scale=.4,step=1.5){
  const edge=e=>typeof e==='function'?e:s=>offs(s,e[0],e[1]),q0=edge(e0),q1=edge(e1)
  const n=Math.max(1,Math.ceil((b-a)/step)),pos=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,q=q0(s),r=q1(s);pos.push(q.x,q.y,q.z,r.x,r.y,r.z);uv.push(0,(s-a)/scale,q.distanceTo(r)/scale,(s-a)/scale)}
  for(let i=0;i<n;i++){const o=2*i;idx.push(o,o+2,o+1,o+1,o+2,o+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.receiveShadow=true;p.add(m);return m
 }
 const ring=(r,cz,dn,seg=12)=>Array.from({length:seg},(_,i)=>{const a=i/seg*pi*2;return [dn+Math.sin(a)*r,cz+Math.cos(a)*r]})
 const rect=(n0,n1,z0,z1)=>[[n1,z0],[n1,z1],[n0,z1],[n0,z0]]
 // Diamond plate with its pattern at real size.
 function plate(p,x0,x1,z0,z1,top,t=.05,mat=plateM){
  const w=x1-x0,d=z1-z0,g=new T.BoxGeometry(w,t,d),uv=g.attributes.uv,n=g.attributes.normal
  for(let i=0;i<uv.count;i++){const sx=Math.abs(n.getX(i))>.5?d:w,sy=Math.abs(n.getY(i))>.5?d:t;uv.setXY(i,uv.getX(i)*sx/.4,uv.getY(i)*sy/.4)}
  const o=new T.Mesh(g,mat);o.position.set((x0+x1)/2,top-t/2,(z0+z1)/2);o.castShadow=o.receiveShadow=true;p.add(o);return o
 }
 // A handrail with three rails (four on the lift) and a kick plate.
 function handrail(p,x0,x1,y,z,{post=1.45,toe=0,mat=railing}={}){
  for(const h of [.38,.74,1.08])beam(p,mat,[x0,y+h,z],[x1,y+h,z],h>1?.05:.042,h>1?.05:.042,{round:true})
  const n=Math.max(1,Math.round((x1-x0)/post))
  for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;beam(p,mat,[x,y-.1,z],[x,y+1.08,z],.05,.05,{round:true})}
  if(toe)B(p,frameS,(x0+x1)/2,y+.05,z+toe*.03,x1-x0,.13,.012)
 }
 function cross(p,x,y,z0,z1,mat=railing,hs=[.38,.74,1.08]){for(const h of hs)beam(p,mat,[x,y+h,z0],[x,y+h,z1],.045,.045,{round:true})}
 const merged=(list,mat,parent,shadow=true)=>{const m=new T.Mesh(mergeGeometries(list.map(g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal','uv'].includes(k))o.deleteAttribute(k);return o})),mat);m.castShadow=shadow;m.receiveShadow=true;parent.add(m);return m}
 const bx=(w,h,d,x=0,y=0,z=0,rz=0)=>{const g=new T.BoxGeometry(w,h,d);if(rz)g.rotateZ(rz);return g.translate(x,y,z)}
 const cy=(r,l,axis='y',x=0,y=0,z=0,seg=16,r2=r)=>{const g=new T.CylinderGeometry(r,r2,l,seg);if(axis==='x')g.rotateZ(pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}

 // ---- Rails and spine, broken either side of the transfer section; the course
 // beyond the drop is coursework.js.
 const [sA,sB]=zones.table,gap=.012
 const spineShape=[[-.36,-.37],[-.36,.37],[-1.02,.3],[-1.02,-.3]]
 for(const [a,b,p,m] of [[0,sA-gap,root,spineM],[sA+gap,sB-gap,section,spineS],[sB+gap,courseS,root,spineM]]){
  const step=p===section?4:.5
  for(const side of [-1,1])p.add(sweep(a,b,ring(railR,side*gauge,-railR),railM,{step}))
  p.add(sweep(a,b,spineShape,m,{step,flat:true}))
 }
 // Gull-wing crossties: one plate across the spine up to both rails.
 let tie
 {
  const s=new T.Shape([[-.56,-.05],[-.45,-.085],[-.21,-.225],[.21,-.225],[.45,-.085],[.56,-.05],[.56,-.17],[.37,-.38],[-.37,-.38],[-.56,-.17]].map(p=>new T.Vector2(...p)))
  const g=new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}).rotateY(pi/2).translate(-.015,0,0)
  tie=(st,p=home(at(st).x))=>{const f=frameAt(st),o=new T.Mesh(g,p===section?spineS:spineM);o.position.copy(f.p);facing(o,f);o.castShadow=o.receiveShadow=true;p.add(o)}
  const spots=[]
  // Clear of the motors and calipers, which have their own.
  for(let st=.5;st<courseS;st+=1.25)if(!tyreSets.some(d=>Math.abs(d.s-st)<1.35)&&!clamps.some(c=>Math.abs(c.s-st)<1)&&Math.abs(st-sA)>.5&&Math.abs(st-sB)>.35)spots.push(st)
  for(const d of tyreSets)spots.push(d.s-1.13,d.s+1.13)
  for(const c of clamps)if(!c.table)spots.push(c.s-.82,c.s+.82)
  // A pair of plates face to face at each joint, bolted through.
  for(const j of [sA,sB])spots.push(j-.03,j+.03)
  spots.forEach(st=>tie(st))
 }
 // The centre bar that carries most of the switches.
 for(const [x0,x1] of [[-15.3,joints[0]-.05],[joints[0]+.05,-10.2],[-9.45,-6.9],[-6.95,joints[1]-.05],[-3.95,-1.7],[1.15,2.2],[2.25,6.72]]){
  const p=home((x0+x1)/2),m=p===section?spineS:spineM
  B(p,m,(x0+x1)/2,RAIL-.14,0,x1-x0,.05,.05)
  for(let x=x0+.2;x<x1;x+=1.1)B(p,m,x,RAIL-.26,0,.05,.22,.04)
 }
 // ---- Magnetic brakes: each section a pair of channel beams with a white
 // fin outside each, on cranks worked by a chrome cylinder inside. Raised,
 // the fins stand between the magnets under the cars; they drop to let a
 // slow train roll on (the player: they retract).
 const finGroups=[]
 {
  const l=3.48
  const finShape=new T.Shape([[-l/2,-.16],[l/2,-.16],[l/2,.02],[l/2-.35,.15],[-l/2+.35,.15],[-l/2,.02]].map(p=>new T.Vector2(...p)))
  const fg=new T.ExtrudeGeometry(finShape,{depth:.014,bevelEnabled:false})
  const beams=[],fins=[],bolts=[],base=[],rods=[]
  for(const side of [-1,1]){
   beams.push(bx(l-.06,.13,.15,0,-.03,side*.235))
   fins.push(fg.clone().translate(0,.03,side*.4-.007))
   for(let x=-l/2+.25;x<l/2;x+=.58)beams.push(bx(.06,.08,.1,x,-.02,side*.355)),bolts.push(cy(.013,.03,'z',x,0,side*.415,8))
   for(const x of [-l/2+.14,l/2-.14]){bolts.push(bx(.2,.075,.02,x,-.02,side*.15));for(const k of [-.06,0,.06])bolts.push(cy(.013,.03,'z',x+k,-.02,side*.135,8))}
  }
  for(const x of [-1.25,-.1,1.05]){
   base.push(bx(.12,.2,.34,x,-.28,0),bx(.3,.05,.62,x,-.36,0))
   for(const side of [-1,1]){base.push(cy(.05,.05,'z',x+.12,-.2,side*.165,14));rods.push(cy(.024,.42,'x',x+.42,-.19,side*.125,10),cy(.011,.26,'x',x+.74,-.19,side*.125,8))}
  }
  magnets.forEach((m,i)=>{
   const f=frameAt((m.s0+m.s1)/2),g=new T.Group();g.position.copy(f.p);g.rotation.z=f.a;root.add(g)
   merged(base,machine,g);merged(rods,chrome,g)
   const mv=new T.Group();g.add(mv);merged(beams,maroon,mv);merged(fins,fin,mv);merged(bolts,zinc,mv)
   finGroups.push(mv)
  })
 }
 // ---- Clamp brakes: scalloped yoke plates in pairs, a long pad either side
 // hung from pivot bolts, closing on the friction plates under each car.
 const pads=[]
 {
  const s=new T.Shape()
  s.moveTo(-.2,-.38);s.lineTo(-.42,-.38);s.bezierCurveTo(-.5,-.36,-.56,-.28,-.5,-.2);s.bezierCurveTo(-.44,-.15,-.47,-.1,-.4,-.03);s.bezierCurveTo(-.34,.03,-.27,.03,-.24,-.02)
  s.lineTo(-.17,-.2);s.quadraticCurveTo(-.14,-.27,-.06,-.27);s.lineTo(.06,-.27);s.quadraticCurveTo(.14,-.27,.17,-.2);s.lineTo(.24,-.02)
  s.bezierCurveTo(.27,.03,.34,.03,.4,-.03);s.bezierCurveTo(.47,-.1,.44,-.15,.5,-.2);s.bezierCurveTo(.56,-.28,.5,-.36,.42,-.38);s.closePath()
  const yoke=new T.ExtrudeGeometry(s,{depth:.022,bevelEnabled:false,curveSegments:8}).rotateY(pi/2)
  const plates=[],bolts=[],knuckles=[]
  for(const x of [-.46,.46])for(const k of [-.075,.055])plates.push(yoke.clone().translate(x+k,0,0))
  for(const x of [-.46,.46])for(const side of [-1,1]){
   bolts.push(cy(.026,.2,'x',x,-.03,side*.32,10),cy(.026,.2,'x',x,-.24,side*.36,10),bx(.1,.12,.04,x+.28,-.33,side*.42))
   knuckles.push(bx(.1,.07,.13,x,.0,side*.25),cy(.05,.11,'x',x,-.03,side*.32,12))
  }
  bolts.push(cy(.05,.3,'x',0,-.24,.34,14),cy(.05,.3,'x',0,-.24,-.34,14))
  clamps.forEach(c=>{
   const g=new T.Group(),p=c.table?section:root;g.position.copy(frameAt(c.s).p);p.add(g)
   merged(plates,c.table?spineS:machine,g);merged(bolts,zinc,g);merged(knuckles,machine,g)
   const pair=[-1,1].map(side=>{
    const pad=new T.Group();g.add(pad)
    merged([bx(1.3,.13,.07,0,.01,side*.165)],machine,pad);merged([bx(1.26,.11,.012,0,.01,side*.124)],M(0x7b5b3a,.8,.05,null),pad)
    return {pad,side}
   })
   pads.push(pair)
   // The green guide strip between the pads on the transfer section.
   if(c.table)B(p,M(0x0f8f55,.5,.05,null),c.x,RAIL-.02,.075,1.05,.09,.035)
  })
 }
 // ---- Drive tyres: two tandem pairs a set lying flat either side of the
 // cars' friction plates, each on its own gearmotor along the track.
 const tyreR=.165,tyres=[]
 {
  const body=[],ribs=[],labels=[]
  // One motor along +x from the tyre's hub.
  body.push(bx(.3,.16,.24,.05,-.2,0),cy(.115,.3,'x',.42,-.17,0,20),cy(.132,.05,'x',.255,-.17,0,20),cy(.122,.06,'x',.6,-.17,0,20,.11),bx(.13,.1,.06,.4,-.15,.135))
  for(let k=0;k<12;k++){const a=k/12*pi*2;ribs.push(new T.BoxGeometry(.29,.018,.012).translate(0,.122,0).rotateX(a).translate(.42,-.17,0))}
  labels.push(bx(.07,.004,.05,.36,-.045,0),bx(.06,.05,.004,.4,-.14,.167))
  const cowl=[0,1,2,3].map(k=>new T.TorusGeometry(.03+k*.024,.005,4,20).rotateY(pi/2).translate(.631,-.17,0))
  const prep=l=>mergeGeometries(l.map(g=>g.toNonIndexed()))
  const motorG=prep([...body,...ribs]),labelG=prep(labels),cowlG=prep(cowl),strutG=prep([cy(.028,.24,'z'),cy(.036,.05,'z',0,0,.1),cy(.036,.05,'z',0,0,-.1)])
  tyreSets.forEach((d,i)=>{
   const f=frameAt(d.s),p=d.table?section:root,g=new T.Group();g.position.copy(f.p);g.rotation.z=f.a;p.add(g)
   const mm=d.table?spineS:machine
   for(const end of [-1,1])for(const side of [-1,1]){
    const h=new T.Group();h.position.set(end*.185,0,side*.293);h.rotation.y=end<0?pi:0;g.add(h)
    const o=new T.Mesh(motorG,mm);o.castShadow=o.receiveShadow=true;h.add(o);h.add(new T.Mesh(labelG,cabinet),new T.Mesh(cowlG,cable))
    tyres.push({i,side,s:d.s+end*.185,table:d.table,a:0})
   }
   // Turnbuckle between the two sides, base plates under them.
   // At the crest the chain runs between them instead.
   if(!d.crest)for(const end of [-1,1]){const o=new T.Mesh(strutG,chrome);o.position.set(end*.43,-.1,0);g.add(o)}
   B(g,mm,0,-.33,0,1.5,.05,.72);B(g,mm,.42,-.28,0,.1,.12,.66);B(g,mm,-.42,-.28,0,.1,.12,.66)
  })
 }
 const wheelParts=[]
 {
  const tread=new T.LatheGeometry([[.1,-.05],[.15,-.052],[.162,-.044],[tyreR,-.03],[tyreR,.03],[.162,.044],[.15,.052],[.1,.05]].map(p=>new T.Vector2(...p)),30)
  const hub=mergeGeometries([cy(.104,.075,'y',0,0,0,24).toNonIndexed()])
  const bolts=mergeGeometries([cy(.03,.02,'y',0,.045,0,14),...[0,1,2].map(k=>cy(.011,.016,'y',Math.cos(k*2.094)*.066,.043,Math.sin(k*2.094)*.066,8))])
  for(const [g,m] of [[tread,rubber],[hub,machine],[bolts,M(0x9b9a96,.5,.5,null)]]){const o=new T.InstancedMesh(g,m,tyres.length);o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;world.add(o);wheelParts.push(o)}
 }
 // ---- Proximity switches: a teal block with a white end and its lamp.
 const leds=[]
 let ledMesh
 {
  const bodyG=mergeGeometries([bx(.1,.045,.045).toNonIndexed()]),capG=mergeGeometries([bx(.03,.03,.03,.065,.0,0).toNonIndexed(),cy(.007,.12,'x',-.1,-.02,0,6).toNonIndexed()]),armG=bx(.05,.12,.02,-.02,-.07,0),loopG=new T.TorusGeometry(.09,.006,5,20,4.6).rotateX(pi/2)
  for(const e of sensors){
   const f=frameAt(e.s),p=e.table?section:root,g=new T.Group()
   const z=Math.abs(e.z)>.5?Math.sign(e.z)*.49:e.z,n=e.z===0?-.085:-.03
   g.position.copy(f.p).addScaledVector(f.n,n).setZ(z);g.rotation.z=f.a;p.add(g)
   const body=new T.Mesh(bodyG,teal);body.castShadow=true;g.add(body);g.add(new T.Mesh(capG,cabinet))
   if(e.z)g.add(new T.Mesh(armG,machine))
   const loop=new T.Mesh(loopG,cable);loop.position.set(-.16,-.1,e.z?-Math.sign(e.z)*.05:.09);loop.rotation.y=e.s*2;g.add(loop)
   leds.push(f.p.clone().addScaledVector(f.n,n+.026).setZ(z).addScaledVector(f.t,.02))
  }
  ledMesh=new T.InstancedMesh(new T.BoxGeometry(.022,.012,.022),new T.MeshBasicMaterial({toneMapped:false}),sensors.length);ledMesh.frustumCulled=false;world.add(ledMesh)
 }
 // ---- The chain (the videos, frame by frame): past the last drive tyres a
 // black lead-in block starts its guide, then the guide runs empty over a
 // green wear strip until the chain comes up into it, 1.9 m up the hill.
 // It runs a little left of the middle; close on its right the anti-rollback
 // rack, in an orange cover to begin with.
 const rack0=curveS+3.06,rack1=sAt(holdStartX-1)
 const guideA=curveS-.28,chainA=zones.chain[0],chainB=chainEnd-.12,pitch=.16,chainZ=-.055,rackZ=.075,chainS=[]
 let chainMesh,sprocket
 {
  const side=z=>new T.BoxGeometry(pitch+.03,.05,.009).translate(0,0,z).toNonIndexed()
  const g=mergeGeometries([side(.03),side(-.03),cy(.025,.06,'z',-pitch/2,0,0,8).toNonIndexed()])
  const n=Math.floor((chainB-chainA)/pitch)
  chainMesh=new T.InstancedMesh(g,M(0x6f7476,.32,.85,null),n);chainMesh.frustumCulled=false;chainMesh.receiveShadow=true;root.add(chainMesh)
  const z=(a,b)=>[chainZ+a,chainZ+b],by=curveS+.62
  // The guide's floor and two side plates, the lead-in, the green strip.
  root.add(sweep(guideA+.1,chainB,rect(-.36,-.17,...z(-.075,.075)),M(0x141516,.7,.3,null),{flat:true}))
  for(const k of [-1,1])root.add(sweep(by-.05,chainB,rect(-.36,-.05,...(k<0?z(-.082,-.044):z(.044,.082))),spineM,{flat:true}))
  root.add(sweep(guideA,by,rect(-.2,-.035,...z(-.062,.062)),M(0x1b1c1e,.75,.05,null),{flat:true,step:.3}))
  root.add(sweep(by,chainA+.1,rect(-.18,-.085,...z(-.043,.043)),M(0x2f8f5b,.6,.05,null),{flat:true,step:.3}))
  root.add(sweep(by,chainA+.1,rect(-.09,-.08,...z(-.008,.008)),dark,{flat:true,step:.3}))
  // The chain's return, boxed in below the spine, up through it at the foot.
  root.add(sweep(chainA+.4,chainB-1,rect(-1.22,-1.03,...z(-.11,.11)),dark,{step:2,flat:true}))
  // Over the top: the black wear strip screwed on left of the chain as far as
  // the last crosstie, and the sprocket it turns down over at the joint.
  const wearA=sAt(holdStartX-.6),wearB=chainEnd-1.15
  root.add(sweep(wearA,wearB,rect(-.3,-.038,...z(-.128,-.05)),M(0x222427,.62,.1,null),{flat:true,step:.4}))
  {
   const heads=[];for(let s=wearA+.2;s<wearB;s+=.42)heads.push(s)
   const h=new T.InstancedMesh(cy(.011,.012,'y',0,0,0,8),zinc,heads.length),m=new T.Matrix4(),q=new T.Quaternion()
   heads.forEach((s,i)=>h.setMatrixAt(i,m.compose(offs(s,-.034,chainZ-.092),q.setFromAxisAngle(V(0,0,1),frameAt(s).a),V(1,1,1))));h.computeBoundingSphere();root.add(h)
   const o=new T.Mesh(cy(.17,.05,'z',0,0,0,24),dark);o.position.copy(offs(chainEnd-.1,-.29,chainZ));root.add(o)
   const slot=new T.Mesh(bx(.2,.012,.11),M(0x0b0c0d,.9,0,null)),f=frameAt(chainEnd-.12);slot.position.copy(offs(chainEnd-.12,-.12,chainZ));slot.rotation.z=f.a;root.add(slot)
  }
  // The joint itself: two crosstie plates face to face with four bolts a
  // side, and in front of them the splice over the spine, three bolts a side
  // and a gusset.
  for(const s of [chainEnd-.035,chainEnd+.035])tie(s)
  {
   const f=frameAt(chainEnd-.32),j=new T.Group();j.position.copy(f.p);j.rotation.z=f.a;root.add(j)
   const steel=[],heads=[]
   for(const k of [-1,1]){
    steel.push(bx(.46,.03,.3,-.02,-.3,k*.27).toNonIndexed())
    const w=new T.ExtrudeGeometry(new T.Shape([[-.2,0],[.27,0],[.27,.16]].map(p=>new T.Vector2(...p))),{depth:.018,bevelEnabled:false}).translate(0,-.29,k*.22-.009);steel.push(w.index?w.toNonIndexed():w)
    for(const x of [-.18,-.02,.13])heads.push(cy(.021,.03,'y',x,-.275,k*.35,6).toNonIndexed())
    for(const [y,u] of [[-.13,.5],[-.215,.42],[-.27,.31],[-.3,.2]])heads.push(cy(.02,.17,'x',.32,y,k*u,6).toNonIndexed())
   }
   const a=new T.Mesh(mergeGeometries(steel),spineM),b=new T.Mesh(mergeGeometries(heads),zinc);a.castShadow=a.receiveShadow=b.castShadow=true;j.add(a,b)
  }
  // The rack: steps up the hill, covered below.
  const coverEnd=rack0,rackEnd=rack1
  root.add(sweep(curveS-.5,coverEnd,rect(-.36,.005,rackZ-.026,rackZ+.026),spineM,{flat:true,step:.4}))
  root.add(sweep(coverEnd,rackEnd,rect(-.36,-.075,rackZ-.026,rackZ+.026),zinc,{flat:true,step:1}))
  const rack=new T.Shape([[-.13,0],[.13,0],[.1,.055]].map(p=>new T.Vector2(...p))),rg=new T.ExtrudeGeometry(rack,{depth:.044,bevelEnabled:false}).translate(0,0,-.022)
  const steps=[];for(let s=coverEnd+.14;s<rackEnd;s+=.26)steps.push(s)
  const teeth=new T.InstancedMesh(rg,zinc,steps.length),m=new T.Matrix4(),q=new T.Quaternion(),zA=V(0,0,1)
  steps.forEach((s,i)=>{const f=frameAt(s);teeth.setMatrixAt(i,m.compose(offs(s,-.076,rackZ),q.setFromAxisAngle(zA,f.a),V(1,1,1)))})
  teeth.computeBoundingSphere();root.add(teeth)
  // Triangular gussets either side of the guide where the spine turns up,
  // drilled brackets behind the tyres, two standing rods with white clips.
  const gus=new T.ExtrudeGeometry(new T.Shape([[0,0],[.42,0],[0,.2]].map(p=>new T.Vector2(...p))),{depth:.02,bevelEnabled:false})
  for(const k of [-1,1]){
   const f=frameAt(curveS+4.1),o=new T.Mesh(gus,spineM);o.position.copy(offs(curveS+4,-.36,k*.17-.01));o.rotation.z=f.a;root.add(o)
   const b0=frameAt(curveS+.45);const br=new T.Group();br.position.copy(b0.p);br.rotation.z=b0.a;root.add(br)
   B(br,machine,0,-.24,k*.33,.62,.17,.05);for(let i=0;i<4;i++){const h=new T.Mesh(cy(.022,.056,'z'),cable);h.position.set(-.22+i*.15,-.22,k*.33);br.add(h)}
   beam(root,machine,offs(curveS+1.6,-.3,k*.27).toArray(),offs(curveS+2.75,-.3,k*.27).toArray(),.03,.03,{round:true})
   for(const s of [1.7,2.15,2.6]){const q=offs(curveS+s,-.24,k*.27);if(k<0)B(root,cabinet,q.x,q.y,q.z,.05,.05,.1)}
  }
  // The orange guard plate outside the exit-side rail by the tyres.
  {
   const pts=[[curveS-1.15,-.2,.74],[curveS+.7,-.16,.74],[curveS+.62,-.5,1.08],[curveS-1.05,-.62,1.22]].map(q=>offs(...q)),gq=new T.BufferGeometry()
   gq.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>pts[i].toArray()),3));gq.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,0,1,1,0,1],2));gq.computeVertexNormals()
   const mm=machine.clone();mm.side=T.DoubleSide;const o=new T.Mesh(gq,mm);o.castShadow=o.receiveShadow=true;root.add(o)
  }
  // The drive, on a frame in the pit under the front decks: a big gearmotor
  // and the sprocket the return chain comes down to.
  const d=new T.Group();d.position.set(10,channel,0);root.add(d)
  B(d,dark,0,.35,0,2.6,.18,1.9);for(const x of [-1.1,1.1])for(const zz of [-.8,.8])B(d,dark,x,.15,zz,.18,.3,.18)
  const st=[];for(let k=0;k<17;k++)st.push(new T.BoxGeometry(.05,.07,.045).translate(0,.4,0).rotateZ(k/17*pi*2).toNonIndexed())
  sprocket=new T.Group();sprocket.position.set(-.1,.92,0);d.add(sprocket)
  merged([...st,cy(.385,.045,'z',0,0,0,34),cy(.13,.2,'z',0,0,0,18)],zinc,sprocket)
  for(const a of [0,1,2,3,4])merged([cy(.05,.05,'z',Math.cos(a*1.257)*.25,Math.sin(a*1.257)*.25,0,10)],dark,sprocket)
  merged([bx(.62,.62,.42,-.1,.86,.55),cy(.26,.8,'x',.72,.86,.55,24),cy(.28,.08,'x',.36,.86,.55,24),cy(.27,.1,'x',1.16,.86,.55,24),bx(.3,.18,.2,.7,1.16,.55)],machine,d)
  B(d,dark,-.1,.62,-.24,.3,.5,.1);B(d,dark,-.1,.62,.24,.3,.5,.1)
  merged([cy(.012,1.2,'x',-.5,1.2,.0,6)],zinc,d)
 }
 for(let i=0;i<Math.floor((chainB-chainA)/pitch);i++)chainS.push(chainA+i*pitch)

 // ---- The transfer joints: gap seals, the pin lock and the hook, on the
 // section at both ends; sockets on the fixed track.
 const pins=[],hooks=[]
 for(const [k,x] of [[1,joints[0]],[-1,joints[1]]]){
  for(const side of [-1,1]){const o=new T.Mesh(new T.TorusGeometry(railR+.002,.006,6,20),cable);o.rotation.y=pi/2;o.position.set(x+k*gap,RAIL-railR,side*gauge);section.add(o)}
  // Pin lock, exit side: a chrome cylinder driving the pin through both plates.
  const g=new T.Group();g.position.set(x,RAIL-.17,.44);section.add(g)
  merged([bx(.05,.16,.16,k*.12,0,0),bx(.05,.16,.16,k*.52,0,0),bx(.45,.03,.16,k*.32,-.09,0)],spineS,g)
  merged([cy(.045,.34,'x',k*.32,.02,0,16),cy(.012,.46,'x',k*.32,.05,.06,6),cy(.012,.46,'x',k*.32,-.02,-.06,6)],chrome,g)
  const pin=new T.Group();g.add(pin);merged([cy(.024,.3,'x',0,.02,0,14)],zinc,pin);pins.push({pin,k})
  B(root,cabinet,x-k*.05,RAIL-.16,.44,.04,.15,.17)
  // Hook, load side, with its own small cylinder.
  const h=new T.Group();h.position.set(x+k*.3,RAIL-.13,-.47);section.add(h)
  merged([bx(.4,.05,.03,-k*.15,0,0),bx(.05,.12,.03,-k*.34,-.03,0)],spineS,h);hooks.push({h,k})
  const c=new T.Group();c.position.set(x+k*.5,RAIL-.12,-.3);section.add(c);merged([cy(.035,.28,'z',0,0,.04,14)],chrome,c)
 }
 // ---- Decks either side of the level track: diamond plate on dark steel,
 // chain link sloping down to the track, three-rail handrails. The stretch
 // over the transfer section goes with it.
 const deckSpan=(p,x0,x1,{exit=true,load=true,rails=true,post=1.45}={})=>{
  const fr=p===section?frameS:frameM
  for(const side of [load&&-1,exit&&1])if(side){
   const z0=Math.min(side*deckIn,side*deckOut),z1=Math.max(side*deckIn,side*deckOut)
   plate(p,x0,x1,z0,z1,deckY)
   // Edge channels, joists.
   B(p,fr,(x0+x1)/2,deckY-.14,side*deckIn,x1-x0,.22,.06);B(p,fr,(x0+x1)/2,deckY-.17,side*deckOut,x1-x0,.28,.08)
   for(let x=x0+.1;x<x1;x+=1.4)B(p,fr,x,deckY-.13,side*(deckIn+deckOut)/2,.08,.16,deckOut-deckIn)
   strip(p,sAt(x0),sAt(x1),[deckN-.06,side*deckIn],[-.62,side*.72])
   if(rails)handrail(p,x0+.04,x1-.04,deckY,side*(deckOut-.03),{toe:-side,post})
  }
 }
 const deckBack=-21.8
 deckSpan(root,deckBack,joints[0]-.02);deckSpan(section,joints[0]+.02,joints[1]-.02);
 // Joints across the plates every couple of metres.
 for(const x of [-19.8,-17.8,-15.8,-13.8])for(const side of [-1,1])B(root,frameM,x,deckY+.001,side*2.35,.012,.004,2.08,{shadow:false})
 for(const x of [-10.1,-8.2,-6.2])for(const side of [-1,1])B(section,frameS,x,deckY+.001,side*2.35,.012,.004,2.08,{shadow:false})
 // The ramp up to the station floor at the sill.
 for(const side of [-1,1]){const o=plate(root,ramp.x0,ramp.x1,side<0?-deckOut:.82,side<0?-.82:deckOut,0,.03);o.position.y=(deckY+P)/2-.004;o.rotation.z=Math.atan2(.13,ramp.x1-ramp.x0)}
 // The load deck's back end: a chain-link panel in a frame, beside the train.
 {
  const x=deckBack+.03,zi=-2.5,w=deckOut-.03+zi
  for(const z of [-deckOut+.03,zi])beam(root,railing,[x,deckY-.2,z],[x,deckY+1.7,z],.05,.05,{round:true})
  for(const h of [.06,1.66])beam(root,railing,[x,deckY+h,-deckOut+.03],[x,deckY+h,zi],.045,.045,{round:true})
  const g=new T.PlaneGeometry(w,1.6),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.4,uv.getY(i)*4)
  const o=new T.Mesh(g,meshM);o.rotation.y=pi/2;o.position.set(x,deckY+.86,zi-w/2);root.add(o)
 }
 // Exit side: five steps down to a catwalk that follows the brakes back up
 // the slope.
 {
  const drop=.95,cz0=1.45,cz1=2.55,x1=-23.85,cn=deckN-drop
  for(let k=0;k<5;k++)plate(root,deckBack-.41*(k+1),deckBack-.41*k+.03,cz0,cz1,deckY-drop*(k+.5)/5,.035)
  for(const z of [cz0,cz1])beam(root,frameM,[deckBack,deckY-.12,z],[x1,deckY-drop-.12,z],.05,.24)
  beam(root,railing,[deckBack,deckY+1.08,cz1],[x1,deckY-drop+1.08,cz1],.05,.05,{round:true});beam(root,railing,[deckBack,deckY+.6,cz1],[x1,deckY-drop+.6,cz1],.042,.042,{round:true})
  cross(root,deckBack+.03,deckY,cz1,deckOut)
  const a=sAt(-48),b=sAt(x1)
  root.add(sweep(a,b,rect(cn-.05,cn,cz0,cz1),plateM,{step:.8,flat:true}))
  for(const z of [cz0,cz1])root.add(sweep(a,b,rect(cn-.26,cn-.05,z-.03,z+.03),frameM,{step:1.5,flat:true}))
  for(const h of [.38,.74,1.08])root.add(sweep(a,b,ring(.023,cz1,cn+h,6),railing,{step:2}))
  for(let s=a+.05;s<b;s+=1.5){const q=offs(s,cn,cz1);beam(root,railing,[q.x,q.y-.1,cz1],[q.x,q.y+1.08,cz1],.045,.045,{round:true})}
  const e=offs(a,cn);cross(root,e.x,e.y,cz0,cz1,railing,[.38,.72])
  strip(root,a,b,[cn-.05,cz0],[-.7,.72])
  // Load side: only the netting under the magnets, on outriggers.
  strip(root,a,sAt(deckBack),[-.1,-1.5],[-.7,-.72]);root.add(sweep(a,sAt(deckBack),rect(-.14,-.06,-1.56,-1.48),frameM,{step:1.5,flat:true}))
  for(let s=a+1;s<sAt(deckBack);s+=3)for(const side of [-1,1]){const q=offs(s,-.95,side*.2),r=offs(s,side<0?-.12:cn-.15,side*(side<0?1.5:cz1));beam(root,frameM,q.toArray(),r.toArray(),.09,.12)}
 }
 // In front of the station: plate either side out to the foot of the stairs.
 {
  const x0=station.front+.02,x1=stairX+.03,edge=(x,side)=>V(x,deckY-.06,side*stairIn)
  // (The front gate's leaves swing out over it: f60X7NhdKTY.)
  const hut=room.z0-.1,past=room.wall+.03
  plate(root,x0,x1,-deckOut-.1,-stairIn,deckY);plate(root,x0,past,stairIn,hut,deckY);plate(root,past,x1,stairIn,deckOut+.1,deckY)
  for(const [a,b,side] of [[x0+.03,x1,-1],[x0+.03,x1,1]]){B(root,frameM,(a+b)/2,deckY-.14,side*stairIn,b-a,.22,.06);strip(root,sAt(a),sAt(b),s=>edge(at(s).x,side),[-.62,side*.72],meshM,.4,.6)}
  for(const [a,b,side] of [[6.55,x1,-1],[past+.05,x1,1]]){handrail(root,a,b,deckY,side*(deckOut+.07),{toe:-side,post:1.2});B(root,frameM,(a+b)/2,deckY-.17,side*(deckOut+.07),b-a,.28,.08)}
  // On the exit side the first two end at the block wall under the booth.
  for(const x of [4.7,6.4,8.3])for(const side of [-1,1]){const z=side>0&&x<past?hut-.02:3.45;B(root,frameM,x,deckY-.2,side*(1.25+z)/2,.1,.18,z-1.25);B(root,frameM,x,(deckY-.3)/2,side*(z>3.4?3.3:z-.1),.14,deckY-.3,.14)}
 }
 // ---- Lift stairs: wide flights both sides, one straight run from the end
 // of the deck up beside the lift, bending over only with the crest; galvanised
 // treads on grey stringers, four handrails outside, netting inside, lanterns
 // on goosenecks; diamond-plate platforms at the crest.
 const lanterns=[]
 // The crest deck lies lower beside the rails than the flight does (its edge
 // against the rails in the videos), so the train's wings pass clear over it.
 const topY=crestY+.22
 // The walking surface along the flight: u metres from its foot.
 const bend=offs(bendS,deckN),straight=Math.hypot(bend.x-stairX,bend.y-deckY)
 const flight=u=>{
  if(u<=straight){const c=Math.cos(liftA),s=Math.sin(liftA);return {p:V(stairX+u*c,deckY+u*s,0),t:V(c,s,0),n:V(-s,c,0),a:liftA}}
  const f=frameAt(bendS+u-straight);f.p.addScaledVector(f.n,deckN);return f
 }
 const onFlight=(u,dn,z=0)=>{const f=flight(u);return f.p.addScaledVector(f.n,dn).setZ(z)}
 let stairsB=0
 {
  const steps=[];let next=deckY+.2
  for(let u=0;u<straight+9;u+=.02){const q=flight(u).p;if(q.y>=next){steps.push([q.x,next]);next+=.2;if(next>topY-.05){stairsB=u;break}}}
  for(const side of [-1,1]){
   const zc=side*(stairIn+stairOut)/2,w=stairOut-stairIn
   steps.forEach(([x,y],i)=>{
    // Open treads with a round nosing on the slope; plate where it is shallow.
    const nx=steps[i+1]?.[0]??flight(stairsB).p.x+.22,run=nx-x<.3?.19:Math.min(1.2,nx-x)+.03
    B(root,treadM,x+run/2,y-.02,zc,run,.03,w-.06)
    // The first two have risers.
    if(i<2)B(root,plateM,x+.005,y-.12,zc,.012,.2,w-.06)
   })
   const a=0,b=stairsB,on={path:flight}
   for(const z of [stairIn,stairOut])root.add(sweep(a,b,rect(-.24,z===stairIn?-.01:.06,side*z-.035,side*z+.035),liftM,{step:1,flat:true,...on}))
   for(const h of [.22,.42,.6,.76])root.add(sweep(a,b,ring(h>.7?.028:.021,side*(stairOut+.03),h,7),liftR,{step:1.2,...on}))
   for(let u=a+.3;u<b;u+=1.5){const q=flight(u);beam(root,liftR,[q.p.x,q.p.y-.15,side*(stairOut+.03)],[q.p.x,q.p.y+.77/Math.cos(q.a),side*(stairOut+.03)],.05,.05,{round:true})}
   // Netting from the flight's inner stringer to the track.
   const netB=Math.min(b,straight+6),track=u=>sAt(Math.max(stairX,flight(u).p.x+.3))
   strip(root,a,netB,u=>onFlight(u,-.05,side*stairIn),u=>offs(track(u),-.7,side*.74),meshM,.4,1)
   for(let u=a+2.2;u<b;u+=6.4){
    const q=flight(u).p,z=side*(stairOut+.12),y=q.y+.1
    beam(root,dark,[q.x,y-.2,z],[q.x,y+1.45,z],.06,.06,{round:true})
    beam(root,dark,[q.x,y+1.45,z],[q.x,y+1.68,z-side*.1],.045,.045,{round:true});beam(root,dark,[q.x,y+1.68,z-side*.1],[q.x,y+1.64,z-side*.24],.045,.045,{round:true})
    const lamp=new T.Group();lamp.position.set(q.x,y+1.42,z-side*.26);root.add(lamp)
    B(lamp,dark,0,.2,0,.26,.05,.26);B(lamp,dark,0,-.17,0,.2,.04,.2)
    const glass=new T.Mesh(new T.CylinderGeometry(.1,.08,.32,8),new T.MeshStandardMaterial({color:0xffe6b0,emissive:0xffb85a,emissiveIntensity:0,roughness:.3}));glass.userData.keep=true;lamp.add(glass);lanterns.push(glass.material)
   }
   // Box beams out from the spine carry the flight; the bottom few stand on
   // legs, where the flight has left the track.
   for(let u=a+4.2;u<b-1;u+=4.4){
    // Low past the wheels, then up to the stringer.
    const q=offs(sAt(flight(u).p.x+.75),-.95),l=onFlight(u,-1.27,side*(stairIn+.02)),i=onFlight(u,-.24,side*(stairIn+.02)),o=onFlight(u,-.24,side*(stairOut-.1))
    beam(root,liftM,[q.x,q.y,side*.25],l.toArray(),.13,.2);beam(root,liftM,l.toArray(),i.toArray(),.12,.14);beam(root,liftM,i.toArray(),o.toArray(),.12,.16);beam(root,liftM,l.toArray(),onFlight(u,-.3,side*2.5).toArray(),.09,.09)
   }
   for(const u of [.15,2.3])for(const z of [stairIn,stairOut-.05]){const q=flight(u).p;B(root,liftM,q.x+.1,(q.y-.3)/2,side*z,.12,q.y-.3,.12)}
  }
  // Cable tray up the load side.
  root.add(sweep(.5,stairsB,rect(-.3,-.1,-stairOut-.22,-stairOut-.06),zinc,{step:1.5,flat:true,path:flight}))
  // The crest platforms.
  const x0=flight(stairsB).p.x,x1=lipX+.1
  for(const side of [-1,1]){
   // It starts just past the last tread, clear of a car tipping over the top.
   plate(root,x0+.22,x1,Math.min(side*stairIn,side*stairOut),Math.max(side*stairIn,side*stairOut),topY)
   for(const z of [stairIn,stairOut])B(root,frameM,(x0+.22+x1)/2,topY-.17,side*z,x1-x0-.22,.26,.07)
   for(let x=x0+.4;x<x1;x+=1.3)B(root,frameM,x,topY-.14,side*(stairIn+stairOut)/2,.08,.16,stairOut-stairIn)
   // The rails stop short of the end and slope down to a low frame across it,
   // clear of the train and of arms held out (the videos).
   const z=side*(stairOut-.03),xe=x1-.62,run=.7,zi=side*3.12,zl=side*1.75,low=.2,edge=(k,h)=>[xe+run*k,topY+h,z+(zi-z)*k]
   handrail(root,x0,xe,topY,z,{toe:-side});B(root,frameS,(xe+x1)/2,topY+.05,z-side*.03,x1-xe,.13,.012)
   beam(root,railing,edge(0,1.08),edge(1,low),.05,.05,{round:true});beam(root,railing,edge(0,.74),edge(.92,-.06),.042,.042,{round:true});beam(root,railing,edge(0,.38),edge(.44,-.06),.042,.042,{round:true})
   beam(root,railing,edge(.5,-.1),edge(.5,.62),.045,.045,{round:true})
   for(const h of [-.06,low])beam(root,railing,[xe+run,topY+h,zi],[xe+run,topY+h,zl],.045,.045,{round:true})
   for(const q of [zi,(zi+zl)/2,zl])beam(root,railing,[xe+run,topY-.08,q],[xe+run,topY+low,q],.045,.045,{round:true})
   // A galvanised pipe inside the top rail, turned down at the end.
   const pz=z-side*.075
   beam(root,zinc,[x0,topY+.95,pz],[xe-.1,topY+.95,pz],.048,.048,{round:true});beam(root,zinc,[xe-.1,topY+.95,pz],[xe+.32,topY+.52,pz-side*.17],.048,.048,{round:true})
   // The cable tray on edge outside the posts; it bends down short of the end.
   const tz=side*(stairOut+.17),te=x1-2.75
   B(root,zinc,(x0+te)/2,topY+.4,tz+side*.05,te-x0,.56,.015)
   for(const h of [.12,.68])B(root,zinc,(x0+te)/2,topY+h,tz,te-x0,.05,.09)
   for(let x=x0+.2;x<te;x+=.3)beam(root,zinc,[x,topY+.12,tz-side*.03],[x,topY+.68,tz-side*.03],.022,.022,{round:true})
   const lay=[];for(let i=0;i<5;i++)lay.push(cy(.016,te-x0,'x',(x0+te)/2,topY+.2+i*.095,tz+side*.02,6));merged(lay,cable,root)
   const bend=new T.Mesh(new T.RingGeometry(.25,.83,14,1,0,pi/2),new T.MeshStandardMaterial({color:0x8d9193,roughness:.4,metalness:.7,side:T.DoubleSide}));bend.position.set(te,topY-.13,tz+side*.04);root.add(bend)
   for(const r of [.25,.83]){const o=new T.Mesh(new T.TorusGeometry(r,.025,5,14,pi/2),zinc);o.position.set(te,topY-.13,tz);root.add(o)}
   for(let i=0;i<=5;i++){const a=i/5*pi/2,c=Math.cos(a),d=Math.sin(a);beam(root,zinc,[te+.25*c,topY-.13+.25*d,tz-side*.03],[te+.83*c,topY-.13+.83*d,tz-side*.03],.022,.022,{round:true})}
  }
  // Outside the exit-side rail, from the lip back (the crest frames): a
  // camera dome, a flood lamp, two pairs of grey safety switches with red
  // round handles, then the lift panel's two cabinets (liftpanel.js), the
  // wind monitor, more switches and a horn.
  {
   const z=stairOut+.18,switchM=M(0x868d90,.45,.35,null),red=M(0xc8121d,.4,.1,null),white=M(0xe9eaea,.4,.1,null)
   const post=(x,h,y=topY,dz=.1)=>B(root,railing,x,y+h/2-.1,z+dz,.07,h,.07)
   const disconnect=(x,y=topY)=>{
    B(root,switchM,x,y+1.38,z,.36,.52,.2);B(root,switchM,x,y+1.65,z+.01,.38,.015,.24);B(root,switchM,x-.16,y+1.34,z-.11,.05,.2,.03)
    root.add(new T.Mesh(cy(.036,.05,'z',x+.03,y+1.55,z-.12,16),red));B(root,white,x+.05,y+1.4,z-.102,.13,.11,.003,{shadow:false})
    const c=new T.CatmullRomCurve3([V(x-.05,y+1.13,z),V(x-.1,y+1.03,z+.02),V(x-.24,y+1.06,z+.05)]);root.add(new T.Mesh(new T.TubeGeometry(c,8,.011,5),cable))
   }
   const x=k=>x1+k
   for(const k of [-4.7,-5.14,-5.95,-6.39])disconnect(x(k))
   for(const h of [1.2,1.56])beam(root,zinc,[x(-4.45),topY+h,z+.12],[x(-6.62),topY+h,z+.12],.04,.04)
   post(x(-4.92),1.75,topY,.15);post(x(-6.62),1.78,topY,.12)
   root.add(new T.Mesh(new T.SphereGeometry(.09,18,12).translate(x(-3.3),topY+1.28,z),dark));root.add(new T.Mesh(cy(.1,.16,'y',x(-3.3),topY+1.38,z,18),white));B(root,white,x(-3.42),topY+1.42,z,.2,.09,.09);post(x(-3.52),1.6,topY,0)
   B(root,dark,x(-3.8),topY+1.42,z,.12,.26,.24)
   // The posts behind the two cabinets, and their cables.
   for(const k of [-7.05,-7.75]){post(x(k),1.9,topY,.52);B(root,railing,x(k),topY+.02,z+.3,.07,.07,.5);B(root,railing,x(k),topY+.95,z+.22,.06,.06,.66)}
   const h=[];for(let i=0;i<12;i++){const q=x(-7.8+i*.07),c=new T.CatmullRomCurve3([V(q,topY+1.12,z+.2),V(q-.02,topY+1-.02*(i%3),z+.24),V(q+.1,topY+.9-.03*(i%4),z+.33),V(q+.22,topY+.7,z+.36)]);h.push(new T.TubeGeometry(c,7,.011,5));const e=x(-7.4+i*.05),f=new T.CatmullRomCurve3([V(e,topY+.4,z-.34),V(e+.01,topY+.24-.03*(i%4),z-.33),V(e+.06,topY+.1-.04*(i%3),z-.2),V(e+.2,topY-.25,z+.02)]);h.push(new T.TubeGeometry(f,8,.011,5))}
   merged(h,cable,root)
   // Along the last of the flight: two more pairs and the horn between them.
   const fy=q=>onFlight(stairsB-(x0-q),0).y
   for(const k of [.75,1.2,2.5,2.95]){const q=x0-k;disconnect(q,fy(q));if(k===1.2||k===2.95)post(q-.26,1.8,fy(q),.12)}
   {const q=x0-1.85,y=fy(q)+1.4,o=new T.Mesh(new T.CylinderGeometry(.17,.05,.26,20,1,true).rotateX(-pi/2).translate(q,y,z-.02),new T.MeshStandardMaterial({color:0x8a9092,roughness:.5,metalness:.2,side:T.DoubleSide}));root.add(o);root.add(new T.Mesh(cy(.07,.16,'z',q,y,z+.17,16),switchM));post(q,1.45,fy(q),.2)}
  }
  for(const [w,d,x,z] of [[.95,.02,0,-.46],[.95,.02,0,.46],[.02,.92,-.47,0],[.02,.92,.47,0]])B(root,dark,lipX-3.4+x,topY+.003,-2.45+z,w,.006,d,{shadow:false})
 }
 // The wind monitor at the crest: a white body that swings into the wind, its
 // tail and a black four-bladed propeller.
 const vane=new T.Group(),propeller=new T.Group()
 {
  const x=lipX-8.15,z=stairOut+.4,white=M(0xeeeeec,.4,.05,null)
  beam(root,railing,[x,topY-.1,z],[x,topY+2.7,z],.05,.05,{round:true});B(root,railing,x,topY+.6,z-.2,.05,.05,.36)
  vane.position.set(x,topY+2.86,z);world.add(vane)
  root.add(new T.Mesh(cy(.025,.18,'y',x,topY+2.76,z,12),white))
  vane.add(new T.Mesh(new T.LatheGeometry([[0,-.33],[.012,-.32],[.022,-.1],[.05,.05],[.052,.16],[.03,.2]].map(([r,y])=>new T.Vector2(r,y)),16).rotateZ(-pi/2),white));B(vane,white,-.27,.04,0,.16,.16,.006)
  propeller.position.x=.215;vane.add(propeller);propeller.add(new T.Mesh(new T.SphereGeometry(.026,12,8),dark))
  for(let k=0;k<4;k++){const b=new T.Mesh(new T.BoxGeometry(.006,.09,.035).rotateY(.6).translate(0,.055,0),dark);b.rotation.x=k*pi/2;propeller.add(b)}
 }

 // ---- Supports: dark tubes on concrete footings.
 const footing=(x,z,r=.32,m=frameM)=>{B(root,concrete,x,.14,z,r*3.4,.28,r*3.4);const o=new T.Mesh(baseG,m);o.scale.set(r*2.7,.06,r*2.7);o.position.set(x,.31,z);root.add(o)}
 const baseG=new T.CylinderGeometry(.5,.5,1,18)
 // Up the slope a single column; an arm carries the catwalk. The railway
 // passes between two of them.
 for(const x of [-66,-61.3,-56.8,-48.6,-43,-37.4,-32,-26.8]){
  const s=sAt(x),q=offs(s,-1.02);beam(root,frameM,[q.x,.2,0],[q.x,q.y+.02,0],.56,.56,{round:true});footing(q.x,0,.34);B(root,frameM,q.x,q.y-.05,0,.8,.1,.66)
 }
 // Level: portals under the decks, wide enough for both.
 for(const x of [-21.2,-16.8,-12.6,-3.68]){
  B(root,frameM,x,RAIL-1.17,0,.24,.3,5.9)
  for(const side of [-1,1]){B(root,frameM,x,(deckY-.3)/2,side*3.05,.2,deckY-.3,.2);B(root,frameM,x,deckY-.36,side*2.35,.16,.16,2);B(root,concrete,x,.06,side*3.05,.6,.12,.6)}
 }
 for(const x of [-1.8,1.4,4.4,6.8])B(root,frameM,x,(RAIL-1.02)/2,0,.32,RAIL-1.02,.4)
 // The lift on pairs of splayed tubes, the taller ones tied across.
 // Their feet stand clear of the course, which passes under the crest and
 // climbs away beside the lift: one frame narrow, the next astride it; two
 // span the hut below.
 const legs=(s,splay,r,x1=0)=>{
  const q=offs(s,-1.02),h=q.y
  for(const side of [-1,1]){beam(root,liftM,[q.x+x1,.2,side*(.7+splay)],[q.x,h-.25,side*.5],r*2,r*2,{round:true});footing(q.x+x1,side*(.7+splay),r,liftM)}
  B(root,liftM,q.x,h-.18,0,r*2.6,.36,1.5)
  if(h>16)for(const f of h>32?[.36,.68]:[.5]){const z=(.7+splay)*(1-f)+.5*f;beam(root,liftM,[q.x+x1*(1-f),h*f,-z],[q.x+x1*(1-f),h*f,z],r*1.1,r*1.1,{round:true})}
 }
 const sx=x=>sAt(x)
 const c0=holdStartX-6.2
 legs(sx(13),.9,.2);legs(sx(18.8),1.5,.27);legs(sx(29.2),3.1,.35);legs(sx(41.6),2.3,.38);legs(sx(49.2),9.9,.42)
 // Crest and drop: two heavier frames joined along the top, a long raking
 // leg behind.
 legs(sx(c0),7.4,.46);legs(sx(lipX-1.6),7.4,.5)
 {
  const y=crestY-1.35
  beam(root,liftM,[c0+.7,y-1.4,0],[lipX-1.6,y,0],.5,.5,{round:true})
  for(const h of [17,32])for(const side of [-1,1]){const z=k=>(.7+k)*(1-h/crestY)+.5*h/crestY;beam(root,liftM,[c0+.1,h,side*z(7.4)],[lipX-1.6,h,side*z(7.4)],.34,.34,{round:true})}
  // Struts out to the top of the drop.
  const q=sx(lipX)+7.5,e=offs(q,-1.02);beam(root,liftM,[lipX-1.6,e.y-5,0],e.toArray(),.42,.42,{round:true})
  const q2=lipS+18,e2=offs(q2,-1.02);beam(root,liftM,[lipX-1.6,e2.y-7,0],e2.toArray(),.42,.42,{round:true})
  const q3=lipS+33,e3=offs(q3,-1.02);beam(root,liftM,[lipX-1.6,17.6,0],e3.toArray(),.42,.42,{round:true})
  // Between the two legs, from their tie up: the course runs below.
  beam(root,liftM,[lipX-1.6,17.2,0],[lipX-1.6,crestY-1.4,0],.5,.5,{round:true})
 }
 // ---- Beside the decks: air receivers in pairs, a stack of cabinets.
 {
  // Upright black receivers in pairs, chrome pipework across their tops.
  const rec=(x,z,h=1.75,r=.36)=>{
   for(const d of [-.44,.44]){
    merged([cy(r,h-.4,'y',x+d,h/2+.18,z,24),new T.SphereGeometry(r,24,12).scale(1,.5,1).translate(x+d,h-.02,z),cy(r*.9,.18,'y',x+d,.12,z,20)],M(0x1a1c1e,.4,.4,null),root)
    merged([cy(.035,.22,'y',x+d,h+.24,z,12)],zinc,root)
   }
   merged([cy(.032,.95,'x',x,h+.34,z,12),cy(.032,.5,'z',x,h+.34,z-.25,12),cy(.05,.09,'x',x+.18,h+.34,z,14),cy(.05,.09,'x',x-.18,h+.34,z,14)],zinc,root)
   B(root,cabinet,x+.02,h*.7,z-r-.06,.2,.26,.08)
  }
  rec(-16.2,4.3,2.3);rec(-27.6,3.85)
  // The air line clipped along the deck's edge beam, with a drop to each pair.
  const airY=deckY-.2,airZ=deckOut+.09,drop=(x,z,top)=>[cy(.018,airY-top,'y',x,(airY+top)/2,z,8),cy(.018,z-airZ+.018,'z',x,airY,(z+airZ)/2,8)]
  merged([cy(.018,14.9,'x',-20.15,airY,airZ,8),...drop(-16.2,4.3,2.64),...drop(-27.6,3.6,2.09)],zinc,root)
  for(let x=-27.2;x<-13;x+=1.75)B(root,zinc,x,airY,deckOut+.06,.03,.06,.06,{shadow:false})
  for(const y of [.55,1.4]){B(root,cabinet,-19.7,deckY+y-.12,3.72,.8,.78,.32);B(root,M(0x35383a,.5,.1,null),-19.42,deckY+y-.12,3.552,.02,.1,.012)}
  for(const x of [-20.05,-19.35])B(root,railing,x,(deckY+1.3)/2,3.9,.06,deckY+1.3,.06)
 }
 // ---- The transfer section's undercarriage: a frame on flanged wheels, on
 // three runway beams across to the maintenance bay, a drive along the
 // middle one, and a cable chain. All of it stands on steel, a story up like
 // the rest (f60X7NhdKTY).
 const runX=[-11.1,-8.05,-5],wheels=[],low=channel,railY=low+.34
 {
  const reach=[-3.7,transferTravel+3.9],posts=[-3.3,.5,4.6,9.2,13.4]
  // Ties and bracing between the posts.
  for(const z of posts){
   B(root,frameM,(runX[0]+runX[2])/2,low-.3,z,runX[2]-runX[0],.22,.14)
   if(z>.6)for(const k of [0,1]){beam(root,frameM,[runX[k],.4,z],[runX[k+1],low-.4,z],.09,.09);beam(root,frameM,[runX[k+1],.4,z],[runX[k],low-.4,z],.09,.09)}
  }
  for(const x of runX){
   B(root,runRed,x,low+.31,(reach[0]+reach[1])/2,.24,.05,reach[1]-reach[0]);B(root,runRed,x,low+.08,(reach[0]+reach[1])/2,.03,.42,reach[1]-reach[0]);B(root,runRed,x,low-.13,(reach[0]+reach[1])/2,.24,.05,reach[1]-reach[0])
   for(const z of posts){B(root,frameM,x,(low-.15)/2,z,.2,low-.15,.2);B(root,concrete,x,.12,z,.7,.24,.7);B(root,frameM,x,.26,z,.36,.03,.36)}
   for(const z of reach)B(root,M(0xe8b81c,.5,.1,null),x,low+.45,z,.26,.26,.08)
   B(section,runRed,x+.17,low+.56,0,.12,.2,6.7);B(section,runRed,x-.17,low+.56,0,.12,.2,6.7)
   for(const z of [-2.9,2.9])wheels.push([x,railY+.13,z])
   for(const side of [-1,1]){B(section,frameS,x,(deckY-.3+low+.6)/2,side*3.1,.16,deckY-.9-low,.16);B(section,frameS,x,deckY-.34,side*2.3,.14,.14,1.9)}
   B(section,frameS,x,low+.645,0,.6,.03,.62)
  }
  for(const z of [-3.1,3.1])B(section,runRed,-8.05,low+.56,z,7.6,.2,.14)
  // Rack and drive.
  B(root,zinc,-6.9,low+.1,(reach[0]+reach[1])/2,.06,.08,reach[1]-reach[0])
  merged([bx(.3,.3,.3,-6.9,low+.5,1.4),cy(.12,.42,'x',-6.55,low+.5,1.4,18),cy(.13,.05,'x',-6.32,low+.5,1.4,18)],machine,section)
  B(root,frameM,-6.9,low,(reach[0]+reach[1])/2,.1,.12,reach[1]-reach[0])
  // Runway end posts carrying a platform edge: none; the bay takes over.
 }
 const wheelMesh=new T.InstancedMesh(mergeGeometries([cy(.13,.1,'x',0,0,0,20),cy(.15,.02,'x',.06,0,0,20),cy(.15,.02,'x',-.06,0,0,20),...[0,1,2,3].map(k=>cy(.02,.13,'x',0,Math.sin(k*pi/2)*.08,Math.cos(k*pi/2)*.08,6))]),zinc,wheels.length);wheelMesh.frustumCulled=false;world.add(wheelMesh)
 // Cable chain in its tray: fixed end on the steel, moving end on the section.
 const chainX=-11.85,chainFix=8.4,chainLen=5.6,cc={low:B(world,cable,chainX,channel+.1,0,.22,.09,1),high:B(world,cable,chainX,channel+.52,0,.22,.09,1),bend:new T.Mesh(new T.TorusGeometry(.21,.055,8,18,pi).rotateY(pi/2).rotateX(pi/2),cable)}
 cc.low.userData.keep=cc.high.userData.keep=true;cc.bend.scale.x=2;world.add(cc.bend)
 {
  const a=2.6,b=transferTravel+3.9;B(root,zinc,chainX,channel+.035,(a+b)/2,.34,.02,b-a)
  for(const z of [4.6,9.2,13.4]){B(root,frameM,(chainX+runX[0])/2,channel-.02,z,runX[0]-chainX+.3,.09,.12)}
 }
 // Cabinets hung on the section's exit-side handrail posts, their cable
 // bundles hanging below (the player's photograph). The transfer panel
 // itself is transferpanel.js.
 {
  const post=x=>{B(section,M(0xa9aeb0,.4,.6,null),x,deckY+.15,deckOut+.42,.09,2.3,.09);B(section,M(0xa9aeb0,.4,.6,null),x,deckY-.17,deckOut+.21,.07,.07,.42)}
  for(const x of [-7.55,-6.65])post(x)
  const cab=(x,y,w,h,d)=>{B(section,cabinet,x,y,deckOut+.1+d/2,w,h,d);B(section,M(0x35383a,.5,.1,null),x+w/2-.05,y,deckOut+.095,.018,.08,.012);B(section,M(0x57524a,.6,.2,null),x-w/2+.11,y+h/2-.07,deckOut+.097,.1,.05,.006)}
  cab(-7.1,deckY+.38,1,.62,.3);cab(-5.75,deckY+.34,.55,.78,.26);cab(-4.8,deckY+.42,.5,.72,.24)
  B(section,M(0xc8121d,.4,.1,null),-6.72,deckY+.56,deckOut+.075,.05,.05,.05)
  // The isolator on the rail: yellow with a red handle.
  B(section,M(0x232527,.5,.1,null),-6.32,deckY+.5,deckOut+.12,.16,.2,.12);B(section,M(0xf0b61c,.5,.1,null),-6.32,deckY+.5,deckOut+.055,.11,.11,.012);B(section,M(0xc8121d,.4,.1,null),-6.32,deckY+.5,deckOut+.035,.09,.03,.03)
  const hang=[]
  for(let i=0;i<13;i++){const x=-7.48+i*.063,c=new T.CatmullRomCurve3([V(x,deckY+1.02,deckOut+.3),V(x+.05,deckY+.86-.02*(i%4),deckOut+.34),V(x+.18,deckY+.78-.03*(i%3),deckOut+.4),V(-6.68+i*.004,deckY+.62,deckOut+.46)]);hang.push(new T.TubeGeometry(c,8,.009,5))}
  for(let i=0;i<15;i++){const x=-7.5+i*.056,c=new T.CatmullRomCurve3([V(x,deckY+.08,deckOut+.25),V(x+.03,deckY-.2-.05*(i%4),deckOut+.3),V(x+.12,deckY-.45-.06*(i%3),deckOut+.3),V(-6.8+.02*i,deckY-.75,deckOut+.1)]);hang.push(new T.TubeGeometry(c,8,.01,5))}
  for(const x of [-5.75,-4.8])for(let i=0;i<5;i++)hang.push(cy(.01,.6,'y',x-.14+i*.07,deckY-.3,deckOut+.2,5))
  merged(hang,cable,section)
 }
 for(const o of [...finGroups,sprocket,vane,propeller,...pads.flat().map(p=>p.pad),...pins.map(p=>p.pin),...hooks.map(h=>h.h)])o.userData.keep=true
 batch(root);batch(section)

 // ---- Moving it.
 const m4=new T.Matrix4(),q4=new T.Quaternion(),q5=new T.Quaternion(),zAxis=V(0,0,1),yAxis=V(0,1,0),xAxis=V(1,0,0),one=V(1,1,1),col=new T.Color()
 const amber=new T.Color(0xffb000),off=new T.Color(0x3a3320),greenC=new T.Color(0x46ff7a)
 const tyreFrame=tyres.map(t=>{const f=frameAt(t.s);return {p:f.p.clone().addScaledVector(f.n,-.015).setZ(t.side*.3),q:new T.Quaternion().setFromAxisAngle(zAxis,f.a)}})
 let shift=0,lastT=null,turned=true,lastPos=-1
 function update(s){
  const dt=lastT==null?0:Math.max(0,Math.min(1.5,s.time-lastT));lastT=s.time
  const pos=s.table.pos,z=transferTravel*pos,moved=pos!==lastPos
  section.position.z=z
  // Fins on their cranks: down and back.
  finGroups.forEach((g,i)=>{const d=1-s.fins[i];g.position.set(-.07*Math.sin(d*pi/2),-.2*d,0);g.visible=true})
  pads.forEach((pair,i)=>{for(const p of pair)p.pad.position.z=p.side*(.0085+.05*(1-s.grips[i]))})
  // Tyres on either side turn against each other to push the train along.
  tyres.forEach((t,i)=>{
   const v=s.tyreV[t.i];if(v)turned=true
   t.a+=t.side*v*dt/tyreR
  })
  if(turned||moved){
   tyres.forEach((t,i)=>{
    const f=tyreFrame[i];q5.setFromAxisAngle(yAxis,t.a).premultiply(f.q);tA.copy(f.p);if(t.table)tA.z+=z
    m4.compose(tA,q5,one);for(const o of wheelParts)o.setMatrixAt(i,m4)
   })
   for(const o of wheelParts)o.instanceMatrix.needsUpdate=true
   turned=false
  }
  // Switch lamps: green for power, amber when a car is over them.
  sensors.forEach((e,i)=>{ledMesh.setColorAt(i,s.desk.power?s.made[i]?amber:greenC:off);if(moved){tA.copy(leds[i]);if(e.table)tA.z+=z;ledMesh.setMatrixAt(i,m4.compose(tA,q4.identity(),one))}})
  ledMesh.instanceColor.needsUpdate=true;if(moved)ledMesh.instanceMatrix.needsUpdate=true
  // The chain.
  if(s.chainV||lastPos<0){
   shift=(shift+s.chainV*dt)%pitch
   chainS.forEach((cs,i)=>{const p=at(cs+shift);tA.set(p.x+Math.sin(p.a)*.1,p.y-Math.cos(p.a)*.1,chainZ);chainMesh.setMatrixAt(i,m4.compose(tA,q4.setFromAxisAngle(zAxis,p.a),one))})
   chainMesh.instanceMatrix.needsUpdate=true
   sprocket.rotation.z-=s.chainV*dt/.4
  }
  // Pins and hooks at the joints; the section's wheels and cable chain.
  const lock=s.table.lock
  for(const p of pins)p.pin.position.x=-p.k*(.12*lock-.06)+p.k*.02
  for(const h of hooks)h.h.rotation.z=h.k*.5*(1-lock)
  if(moved){
   wheels.forEach(([x,y,wz],i)=>wheelMesh.setMatrixAt(i,m4.compose(tA.set(x,y,wz+z),q4.setFromAxisAngle(xAxis,z/.13),one)));wheelMesh.instanceMatrix.needsUpdate=true
   const zm=3.4+z,bend=(chainLen+chainFix+zm)/2
   cc.low.position.z=(chainFix+bend)/2;cc.low.scale.z=Math.max(.05,bend-chainFix);cc.high.position.z=(zm+bend)/2;cc.high.scale.z=Math.max(.05,bend-zm);cc.bend.position.set(chainX,channel+.31,bend)
  }
  const wind=s.sharedWind??8;propeller.rotation.x+=wind*dt*3.2;vane.rotation.y=2.5+.35*Math.sin(s.time*.21)+.012*wind*Math.sin(s.time*1.7)
  lastPos=pos
 }
 const tA=V()
 // Feet on the lift's stairs or the crest platform at x.
 const treads=[];for(let u=0;u<stairsB;u+=.25){const q=flight(u).p;treads.push([q.x,q.y])}
 const stairY=x=>{if(x<=stairX)return deckY;let i=treads.findIndex(q=>q[0]>x);if(i<0)return topY;i=Math.max(1,i);const [a,b]=treads[i-1],[c,d]=treads[i];return b+(d-b)*(x-a)/(c-a)}
 return {rack:[rack0,rack1],stairX,stairY,section,update,lanterns,sweep,ring,offs,frameAt,facing,tie,spineShape,gauge,railR,railM,spineM,cable,zinc,dark,railing,handrail,plate,plateM,cabinet,machine,merged,bx,cy,topY,liftSpot:{x:lipX-7.3,y:topY+1.42,z:stairOut+.1}}
}
