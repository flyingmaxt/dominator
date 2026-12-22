import {fin} from './brakes.js'
// Geometry in the moving cabin's local frame. X points out through the front,
// Z runs along the seats. Keep the aperture open on both sides of the car.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {Person,lookFor} from '../../engine/people.js'
import {finest} from '../../engine/lod.js'
import {guides} from './motion.js'
import {logo} from './artwork.js'
const pi=Math.PI,V=(...v)=>new T.Vector3(...v)
export const cabinHarness={
 gripCentre:d=>V(d*.202,-.38,.411),
 gripAxis:()=>V(0,-.967,-.255),
 bar:{r:.025}
}
// Batch the rigid shell and each independently hinged restraint separately.
// Materials are shared across all six vehicles.
export function cabinKit({canvasTex,label,seatZ,seatX,W,CAR_H:H,CAR_D:D}){
 const mat=(color,metalness=.3,roughness=.5,opts={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opts})
 const alloy=mat(0xd1d3ce,.53,.41),silver=mat(0xe4ebea,.75,.32),frame=mat(0xe6e6df,.24,.49)
 const black=mat(0x14181c,.05,.46),trim=mat(0x252a31,.21,.55),tire=mat(0x262322,.01,.8)
 const backPaint=mat(0x1c1f22,.35,.5),stainless=mat(0xa9afb1,.72,.34)
 const steel=mat(0x666b6d,.66,.43),rust=mat(0x775340,.38,.79)
 // Mirror the wrap and the angle of the print, leaving the lettering legible.
 const wrap=far=>mat(0xffffff,.23,.41,{map:canvasTex(768,1024,(g,w,h)=>{
  g.save()
  if(far){g.translate(w,0);g.scale(-1,1)}
  const grad=g.createLinearGradient(0,0,w,h)
  // Teal body, as on the cars in the park videos.
  grad.addColorStop(0,'#0d4f53');grad.addColorStop(.5,'#178f92');grad.addColorStop(1,'#2bb7b8')
  g.fillStyle=grad;g.fillRect(0,0,w,h)
  g.strokeStyle='#5fd3d2';g.lineWidth=8;g.beginPath();g.moveTo(128,h);g.lineTo(128,44);g.stroke()
  for(let i=0;i<12;i++){
   g.fillStyle=i%2?'#9fe6e3':'#2a9fa2'
   g.beginPath();g.moveTo(86+i*9,520);g.lineTo(102+i*8,47+i*22);g.lineTo(119+i*7,480);g.fill()
  }
  // Thin drip trails below rivets and abrasion along the shoe line.
  for(let i=0;i<24;i++){
   g.fillStyle='rgba(3,37,42,.12)';g.fillRect(34+i*29,960+(i*13)%33,2,56)
   g.fillStyle='rgba(205,230,228,.18)';g.fillRect(25+(i*179)%683,985+(i*23)%33,8+i,1.4)
  }
  g.restore()
  if(far){g.translate(192,569);g.rotate(.765)}
  else{g.translate(217,914);g.rotate(-.765)}
  logo(g,0,0,493,111,'car')
 })})
 const farPaint=wrap(true),sidePaint=wrap(false)
 const outline=new T.Shape()
 outline.moveTo(-.055,0);outline.lineTo(1.4,0);outline.lineTo(.814,H-.132);outline.lineTo(-.055,H-.132);outline.closePath()
 const hole=new T.Path()
 hole.moveTo(.17,1.7);hole.bezierCurveTo(.17,1.96,.58,2.02,.68,1.77)
 hole.lineTo(1.015,.69);hole.bezierCurveTo(1.065,.48,.816,.403,.715,.576)
 hole.lineTo(.212,1.42);hole.quadraticCurveTo(.17,1.5,.17,1.7)
 outline.holes.push(hole)
 const flank=new T.ExtrudeGeometry(outline,{depth:.045,bevelEnabled:true,bevelSize:.009,bevelThickness:.006,bevelSegments:2})
 const skin=new T.ShapeGeometry(outline,20)
 const header=canvasTex(1024,148,(g,w,h)=>{
  const grad=g.createLinearGradient(0,0,0,h)
  grad.addColorStop(0,'#2f86c2');grad.addColorStop(1,'#7fc0e6');g.fillStyle=grad;g.fillRect(0,0,w,h)
  g.textAlign='center';g.font='bold italic 118px Arial Black,Arial,sans-serif';g.strokeStyle='#1b4f86';g.lineWidth=12;g.strokeText('Dorney Park',w/2,116)
  g.fillStyle='#ffffff';g.fillText('Dorney Park',w/2,116)
 })
 const banner=mat(0xffffff,.08,.48,{map:header})
 const panel=new T.Group(),pad=new T.Group()
 const push=(parent,geo,material,x=0,y=0,z=0)=>{
  const m=new T.Mesh(geo,material);m.position.set(x,y,z);parent.add(m);return m
 }
 const block=(m,x,y,z,w,h,d,r=0,p=panel)=>push(p,r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z)
 function pin(m,x,y,z,r,d,axis='z',n=12,p=panel){
  const o=push(p,new T.CylinderGeometry(r,r,d,n),m,x,y,z)
  if(axis==='z')o.rotation.x=pi/2
  if(axis==='x')o.rotation.z=pi/2
  return o
 }
 function tube(p,m,points,r,n=20){
  const path=new T.CatmullRomCurve3(points.map(v=>V(...v)))
  push(p,new T.TubeGeometry(path,n,r,10,false),m)
 }
 function pack(group){
  group.updateMatrixWorld(true)
  const all=new Map()
  for(const m of group.children){
   let geo=m.geometry.clone().applyMatrix4(m.matrixWorld)
   if(!all.has(m.material))all.set(m.material,[])
   all.get(m.material).push(geo.index?geo.toNonIndexed():geo)
  }
  const combined=new T.Group()
  for(const [material,geos] of all){
   const mesh=push(combined,mergeGeometries(geos),material)
   mesh.castShadow=mesh.receiveShadow=true
  }
  return combined
 }
 // Backplate, roof lip, underframe and perforated kick plate.
 // Brushed stainless back plate with stiffeners (on-ride footage), between
 // black corner posts (station footage).
 block(stainless,-.085,H/2,0,.25,H,3.29,.02)
 block(alloy,.44,H-.136,0,1.02,.067,3.34,.016)
 block(silver,.943,H-.153,0,.046,.105,3.35,.009)
 block(steel,.27,H-.238,0,.38,.12,3.23)
 block(black,.11,1.32,0,.075,1.26,3.05)
 push(panel,new T.PlaneGeometry(3.08,.345),banner,.188,2.035,0).rotation.y=pi/2
 for(const x of [.03,.76,1.45,D-.025])block(alloy,x,-.014,0,.067,.1,3.35)
 for(const z of [-1.61,-.78,0,.78,1.61])block(steel,.76,-.052,z,1.81,.074,.067)
 for(let x=.075;x<D;x+=.049)block(alloy,x,.021,0,.022,.035,3.3)
 for(let z=-1.6;z<=1.61;z+=.12)block(steel,.86,.014,z,1.61,.023,.019)
 for(const y of [.08,.367,.665])block(alloy,D-.115+y*.16,y,0,.052,.054,3.33,.007)
 for(let z=-1.63;z<1.65;z+=.043)block(silver,D-.061,.36,z,.022,.594,.013).rotation.z=-.16
 for(const z of [-1.63,0,1.63])block(alloy,D-.06,.365,z,.07,.643,.055).rotation.z=-.16
 for(const z of [-fin.offset,fin.offset])block(stainless,-fin.depth,(fin.near+fin.far)/2,z,.34,fin.far-fin.near,fin.thickness)
 for(const x of [.35,1.35]){block(steel,x,-.125,0,.36,.14,.26);pin(tire,x,-.188,0,.117,.12)}
 for(const d of [-1,1]){
  const z=d*W
  push(panel,flank,alloy,0,0,z-.022)
  const face=skin.clone(),{uv,position}=face.attributes
  for(let j=0;j<uv.count;j++){
   const u=(position.getX(j)+.055)/1.455
   uv.setXY(j,d>0?u:1-u,position.getY(j)/(H-.132))
  }
  if(d<0){
   const ix=face.index.array
   for(let i=0;i<ix.length;i+=3)[ix[i+1],ix[i+2]]=[ix[i+2],ix[i+1]]
   face.computeVertexNormals()
  }
  push(panel,face,d>0?farPaint:sidePaint,0,0,z+.032*d)
  for(const a of [-1,1]){
   tube(panel,black,hole.getPoints(8).map(v=>[v.x,v.y,z+a*.03]),.019,52)
   for(let j=0;j<16;j++){
    const y=.075+j*.14
    for(const x of [.012,1.335-y*.256])pin(steel,x,y,z+a*.035,.009,.012,'z',6)
   }
  }
  block(backPaint,-.215,1.19,z,.326,2.4,.09)
  block(backPaint,-.21,1.19,z+d*.05,.282,2.4,.018)
  for(let i=0;i<19;i++)pin(steel,-.305,.05+i*.125,z+d*.063,.008,.009,'z',6)
  for(const y of [guides.lower,guides.upper]){
   block(steel,-.3,y,d*1.463,.17,.34,.348)
   pin(tire,-.225,y,d*1.45,.114,.144)
   pin(tire,-.68,y,d*1.45,.103,.122)
   pin(tire,-.45,y,d*1.688,.094,.074,'x')
   pin(steel,-.233,y,z+d*.105,.116,.105,'z',24)
   pin(silver,-.233,y,z+d*.165,.11,.022,'z',28)
   pin(black,-.233,y,z+d*.18,.046,.012)
   pin(steel,-.233,y,z+d*.191,.029,.014,'z',6)

  }
  for(const y of [.44,1.913]){
   block(rust,-.216,y,z+d*.071,.314,.31,.023)
   block(frame,-.216,y,z+d*.086,.28,.282,.014)
   for(const a of [-1,1])for(const b of [-1,1])pin(steel,-.216+.125*a,y+b*.122,z+d*.101,.009,.012,'z',6)
  }
  block(alloy,.68,.067,z,1.91,.112,.078)
  block(alloy,1.076,1.144,z,.044,2.33,.073).rotation.z=.251
  block(alloy,1.516,.343,z,.24,.653,.046).rotation.z=-.18
 }
 // Steel target plate on the back for the station's car-in-position prox.
 block(steel,-.06,.62,-1.63,.03,.18,.12)
 for(let i=0;i<4;i++){
  const z=seatZ(i)
  block(steel,.3,1.1,z,.32,1.43,.42,.04)
  block(black,seatX+.097,1.316,z,.191,1.139,.43,.091)
  block(black,seatX+.295,.755,z,.598,.192,.609,.088)
  for(const d of [-1,1]){
   block(black,seatX+.305,.833,z+.263*d,.535,.188,.108,.052)
   pin(steel,seatX+.105,1.69,z+d*.21,.062,.137)
   tube(panel,trim,[[.177,1.887,z+d*.133],[.225,1.82,z+d*.13],[.338,1.667,z+d*.19]],.012,6)
  }
  block(alloy,.49,.512,z,.76,.105,.526)
  block(steel,.987,.188,z,.32,.302,.56)
  block(trim,1.021,.34,z,.387,.043,.59,.018)
 }
 // Single padded hoop, separate left and right pivot sleeves. Its hand axis
 // differs from the straight exposed grips on the S&S ride.
 for(const d of [-1,1]){
  const x=d*.202
  // Thick upholstery above the hands tapers to a narrower moulded grip.
  tube(pad,black,[[x,0,0],[x,.018,.177],[x,-.032,.339],[x,-.126,.434],[x,-.255,.444]],.047)
  tube(pad,black,[[x,-.235,.449],[x,-.38,.411],[x,-.52,.375]],.025,10)
  tube(pad,black,[[x,-.501,.38],[x,-.544,.37],[d*.155,-.59,.36],[d*.07,-.61,.354]],.043,10)
  for(const y of [-.258,-.503])pin(trim,x,y,.411+(y+.38)*.26,.037,.032,'y',16,pad).rotation.x=.253
  pin(steel,x,.01,.123,.05,.072,'z',18,pad)
  pin(silver,x,.01,.158,.051,.012,'z',16,pad)
 }
 block(black,0,-.605,.357,.313,.109,.121,.052,pad)
 // Rider notices on the inside of the front railing, as in the on-ride
 // videos: yellow, Demon Drop logo tags, two lines of instruction.
 const notice=mat(0xffffff,0,.6,{map:canvasTex(640,224,(g,w,h)=>{
  g.fillStyle='#6b1d10';g.fillRect(0,0,w,h);g.fillStyle='#f4c430';g.fillRect(8,8,w-16,h-16)
  for(const x of [16,w-136]){g.fillStyle='#1a1a1a';g.fillRect(x,20,120,52);logo(g,x+4,24,112,44,'car')}
  g.fillStyle='#8a1d12';g.textAlign='center';g.font='bold 62px Arial Black,Arial,sans-serif';g.fillText('ATTENTION!',w/2,72)
  g.fillStyle='#1a1a1a';g.font='bold 36px Arial,sans-serif';g.fillText('Sit Upright In Seat At All Times',w/2,136);g.fillText('Keep Head and Shoulders Against Seat',w/2,186)
 })})
 for(const z of [-.82,.82]){const n=push(panel,new T.PlaneGeometry(.52,.18),notice,D-.1,.5,z);n.rotation.y=-pi/2}
 // DO NOT TOUCH stickers on the back plate.
 const touch=mat(0xffffff,0,.55,{map:canvasTex(256,192,(g,w,h)=>{
  g.fillStyle='#f4f2ec';g.fillRect(0,0,w,h);g.fillStyle='#c4161c';g.fillRect(14,14,w-28,h-28)
  g.fillStyle='#ffffff';g.textAlign='center';g.font='bold 62px Arial Black,Arial,sans-serif';g.fillText('DO NOT',w/2,88);g.fillText('TOUCH',w/2,156)
 })})
 for(const z of [-.62,.62]){const n=push(panel,new T.PlaneGeometry(.16,.12),touch,-.213,1.05,z);n.rotation.y=-pi/2}
 const hubGeo=new T.CircleGeometry(.13,28)
 const hubMat=mat(0xffffff,.5,.4,{map:canvasTex(128,128,(g,w,h)=>{
  g.fillStyle='#1b1d1f';g.beginPath();g.arc(64,64,63,0,2*pi);g.fill()
  g.fillStyle='#c9ccc8';g.beginPath();g.arc(64,64,52,0,2*pi);g.fill()
  g.strokeStyle='#6d7174';g.lineWidth=7;for(let a=0;a<6;a++){g.beginPath();g.moveTo(64,64);g.lineTo(64+48*Math.cos(a*pi/3),64+48*Math.sin(a*pi/3));g.stroke()}
  g.fillStyle='#3a3e41';g.beginPath();g.arc(64,64,14,0,2*pi);g.fill()
 }),transparent:true})
 // Side hub apertures rotate with each running roller.
 const hub=new T.Group()
 for(let i=0;i<12;i++)push(hub,new T.CircleGeometry(.012,8),trim,.08*Math.cos(pi*i/6),.08*Math.sin(pi*i/6),0)
 const perforations=pack(hub)
 const rigid=pack(panel),hoop=pack(pad)
 return id=>{
  const car=rigid.clone(),rollers=[]
  for(const side of [-1,1])for(const y of [guides.lower,guides.upper]){
   const hub=perforations.clone()
   hub.position.set(-.233,y,side*(W+.184))
   if(side<0)hub.rotation.y=pi
   car.add(hub);rollers.push(hub)
  }
  for(const d of [-1,1]){
   const no=label(String(id+1),.254,.248,{bg:'#ece9dd',fg:'#201b18',font:'serif'})
   no.position.set(-.216,1.913,(W+.1)*d);if(d<0)no.rotation.y=pi;car.add(no)
  }
  // Car number plates high on the back posts, under the round guide-wheel
  // hubs, readable from behind as in the station footage.
  for(const d of [-1,1]){
   const no=label(String(id+1),.2,.2,{bg:'#ece9dd',fg:'#201b18',font:'serif'})
   no.position.set(-.215,1.86,(W-.44)*d);no.rotation.y=-pi/2;car.add(no)
   const h=new T.Mesh(hubGeo,hubMat);h.position.set(-.22,2.14,(W-.44)*d);h.rotation.y=-pi/2;car.add(h)
  }
  // Seat numbers on the headrests, 1 to 4 across the car.
  for(let i=0;i<4;i++){const n=label(String(i+1),.09,.09,{bg:'#f2efe4',fg:'#15181c',font:'Arial Black, sans-serif'});n.position.set(seatX+.2,1.86,seatZ(i));n.rotation.y=pi/2;car.add(n)}
  const seats=Array.from({length:4},(_,i)=>{
   const g=new T.Group();g.position.set(seatX,0,seatZ(i));g.rotation.y=pi/2;car.add(g)
   const arm=hoop.clone();arm.position.set(0,1.69,.105);g.add(arm)
   const fig=new Person(lookFor(id*4+i)),passenger=new T.Group()
   passenger.add(fig.root);g.add(passenger);fig.mesh.visible=false
   return {arm,fig,passenger}
  })
  return {car,seats,rollers}
 }
}

// Cut only the head and neck out of the selected rider's own view.
// Preserve skinning and all arm, hand and lap geometry. Never edit a
// shared character index buffer or the other occupants lose heads too.
const firstPerson=new WeakMap()
export function riderBody(fig){
 const src=fig.mesh.geometry
 if(firstPerson.has(src))return firstPerson.get(src)
 const g=new T.BufferGeometry()
 for(const [key,a] of Object.entries(src.attributes))g.setAttribute(key,a)
 const ix=finest(src),bones=src.attributes.skinIndex,weights=src.attributes.skinWeight
 const remove=new Uint8Array(bones.count),keep=[]
 const neck=fig.mesh.skeleton.bones.findIndex(b=>b.name==='neck')
 const head=fig.mesh.skeleton.bones.findIndex(b=>b.name==='head')
 for(let i=0;i<bones.count;i++)for(let j=0;j<4;j++){
  const bone=bones.array[i*4+j]
  if((bone===head||bone===neck)&&weights.array[i*4+j]>35)remove[i]=1
 }
 for(let j=0;j<ix.length;j+=3)if(!remove[ix[j]]&&!remove[ix[j+1]]&&!remove[ix[j+2]])keep.push(ix[j],ix[j+1],ix[j+2])
 g.setIndex(keep)
 firstPerson.set(src,g)
 return g
}
