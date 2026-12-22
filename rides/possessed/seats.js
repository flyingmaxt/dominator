// Possessed seat coordinates match engine/rider-pose. +Z is forward.
// Section outlines below are (forward, height), in metres. The off-ride
// close-up at 10 s shows the stepped shell, curved rim and separate pan.
// Proportions follow the seated rider in row 14 at 12.5 s (mKlszrH1-AQ):
// the grey domes and the harness hinge sit at shoulder height, beside the
// jaw, and the top of the back stops just below the rider's head.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {tongue as threadPath} from '../../engine/rider-pose.js'

const V=(...p)=>new T.Vector3(...p),half=Math.PI/2
// The harness hinge in seat space, and the grips the riders hold. The bar
// is modelled fully down, as it closes on an empty seat; a rider stops it
// higher, on the lap (the view turns it up by the rider's stop angle).
export const hinge=V(0,1.48,.105)
// The centre of each harness leg, either side of the seat's centreline.
export const legX=.155
// Riders straddle the horn at the front of the pan, knees a little apart.
export const harnessPose={hinge,gripCentre:d=>V(legX*d,-.3,.487),gripAxis:()=>V(0,-.99,.1),tongue:threadPath,bar:{r:.013,palm:.2},feet:.21,splay:.36}
// The webbing hangs from a fitting on the outer face of each leg and clips
// into the rear steel bracket on the pan (off-ride close-ups at 10.6 and
// 100 s, and the player's Wicked Twister photo).
export const beltAnchor=d=>V(.224*d,-.405,.398)
export const beltReceiver=d=>V(.276*d,.912,.407)
const plum=0x491438,vinyl=0x672167,rim=0x883ca0,black=0x24152a,frame=0xc51e54,orange=0xff7709
// Bake one stationary bucket and one moving restraint. All 28 seats share
// the geometry, including the separate steel surfaces.
export function seatKit(){
 const body=new T.Group(),bar=new T.Group()
 const steel=new T.MeshStandardMaterial({color:0xc5c5bf,metalness:.72,roughness:.29})
 const plastic=new T.MeshStandardMaterial({vertexColors:true,metalness:.08,roughness:.34})
 function put(p,g,c,x=0,y=0,z=0){
  if(c!==steel){
   const col=new T.Color(c),rgb=new Float32Array(g.attributes.position.count*3)
   for(let i=0;i<rgb.length;i+=3)col.toArray(rgb,i)
   g.setAttribute('color',new T.BufferAttribute(rgb,3))
  }
  g.translate(x,y,z)
  p.add(new T.Mesh(g,c===steel?steel:plastic))
 }
 function bake(p){
  for(const mat of [plastic,steel]){
   const list=p.children.filter(o=>o.material===mat)
   const m=new T.Mesh(mergeGeometries(list.map(o=>o.geometry.index?o.geometry.toNonIndexed():o.geometry)),mat)
   m.castShadow=m.receiveShadow=true
   p.remove(...list);p.add(m)
  }
 }
 const pad=(p,c,x,y,z,w,h,l,r,tilt=0)=>put(p,new RoundedBoxGeometry(w,h,l,2,r).rotateX(tilt),c,x,y,z)
 const pin=(p,c,x,y,z,r,len)=>put(p,new T.CylinderGeometry(r,r,len,18).rotateZ(half),c,x,y,z)
 function profile(c,points,x,w,b){
  const sh=new T.Shape(points.map(([z,y])=>new T.Vector2(-z,y)))
  const g=new T.ExtrudeGeometry(sh,{depth:w,bevelSize:b,bevelThickness:b,bevelSegments:3})
  put(body,g.rotateY(half),c,x-w/2)
 }
 function tube(p,c,x,path,r){
  const curve=new T.CatmullRomCurve3(path.map(([z,y])=>V(x,y,z)))
  put(p,new T.TubeGeometry(curve,20,r,8),c)
 }
 profile(plum,[[-.055,.78],[.02,.67],[.16,.67],[.25,.79],[.23,1.1],[.14,1.321],[.14,1.6],[.05,1.68],[-.065,1.59]],0,.46,.044)
 pad(body,vinyl,0,1.18,.121,.5,.65,.159,.077,-.12)
 pad(body,vinyl,0,1.593,.096,.386,.324,.185,.09,-.08)
 pad(body,black,0,.745,.392,.48,.13,.51,.06,-.1)
 pad(body,vinyl,0,.844,.392,.51,.108,.54,.053,-.085)
 // The crotch horn: the front of the pan rises between the thighs, with a
 // leg well either side (the player's Wicked Twister photo; the off-ride
 // frame at 10 s shows it beyond the near rim).
 {
  const sh=new T.Shape([[.49,.86],[.54,.875],[.58,.9],[.615,.925],[.635,.93],[.645,.915],[.645,.875],[.62,.84],[.49,.83]].map(([z,y])=>new T.Vector2(-z,y)))
  const g=new T.ExtrudeGeometry(sh,{depth:.1,bevelSize:.045,bevelThickness:.045,bevelSegments:6,curveSegments:8})
  put(body,g.rotateY(half),vinyl,-.05)
 }
 pin(body,frame,0,.63,.23,.024,.56)
 pin(body,frame,0,.63,.57,.024,.56)
 pin(body,steel,0,hinge.y,hinge.z,.064,.656)
 for(const d of [-1,1]){
  const x=d*.264
  profile(plum,[[.02,1.69],[.166,1.65],[.205,1.437],[.288,1.291],[.16,1.156],[.151,.991],[.076,.947],[.007,1.04],[-.035,1.51]],x,.054,.022)
  tube(body,rim,d*.292,[[.052,1.711],[.172,1.652],[.206,1.419],[.338,1.272],[.249,1.134],[.252,.98],[.385,.908],[.602,.931],[.69,.861],[.656,.731]],.036)
  tube(body,plum,x,[[.612,.62],[.653,.781],[.598,.857],[.42,.835],[.174,.778],[.159,.682],[.201,.61]],.028)
  pad(body,black,x,.907,.511,.062,.028,.235,.009,-.08)
  for(const z of [.407,.596])pad(body,steel,x,.878,z,.081,.082,.05,.009,.24)
  // Hinge carrier, bright inspection plate and the two clamp studs.
  const hy=hinge.y,hz=hinge.z
  pad(body,frame,d*.292,hy-.18,hz,.115,.172,.255,.021)
  pad(body,steel,d*.303,hy-.08,hz,.082,.078,.234,.012)
  for(const z of [.036,.174])pin(body,steel,d*.348,hy-.088,z,.015,.018)
  pin(body,black,d*.316,hy,hz,.121,.062)
  put(body,new T.SphereGeometry(1,16,10).scale(.055,.113,.113),steel,d*.338,hy,hz)
  pin(body,black,d*.392,hy,hz,.015,.008)
  pin(body,steel,d*.397,hy,hz,.007,.009)
  for(const y of [hy-.247,hy-.144])pin(body,steel,d*.35,y,.168,.011,.012)
  pin(body,steel,d*.286,1.248,.205,.024,.065)
  // Fixed crimp, hose and actuator sleeve behind the hinge plate.
  // The linkage is illustrative. The shell obscures it in the footage.
  tube(body,black,d*.281,[[-.033,.988],[-.082,1.057],[-.088,1.185],[-.045,1.225],[.021,1.209]],.012)
  pin(body,steel,d*.281,1.2,.025,.023,.04)
  pin(bar,vinyl,d*.221,0,0,.062,.14)
  // Silver grip loop on the front face of each leg.
  tube(bar,steel,d*legX,[[.41,-.165],[.462,-.18],[.487,-.24],[.487,-.36],[.462,-.425],[.41,-.42]],.013)
 }
 // One moulded orange yoke, after the player's photo of the same Intamin
 // seat and harness on Wicked Twister. The off-ride close-ups (10.6 s side,
 // 53 s front) give the length.
 //   - A broad pad over each shoulder, then a straight leg about 12 cm wide
 //     down the chest, with a steel grip on its front face.
 //   - The legs, about 19 cm apart, join in one thick U across the lap.
 //   - A rounded crotch lobe hangs from the bottom of the U; it sits behind
 //     the raised horn at the front of the pan.
 // Outline (forward, up) from the hinge, fully down on an empty seat; the
 // leg ends are hidden inside the U.
 const leg=[[-.05,-.06],[-.065,.02],[-.03,.085],[.06,.11],[.2,.115],[.32,.104],[.385,.08],[.415,.03],[.424,-.04],
  [.426,-.17],[.424,-.31],[.42,-.4],[.41,-.44],[.38,-.46],[.3,-.46],[.278,-.44],[.271,-.41],
  [.27,-.25],[.275,-.12],[.258,-.06],[.215,-.036],[.12,-.03],[.04,-.045]]
 for(const d of [-1,1]){
  const sh=new T.Shape(leg.map(([z,y])=>new T.Vector2(-z,y)))
  const g=new T.ExtrudeGeometry(sh,{depth:.06,bevelSize:.03,bevelThickness:.03,bevelOffset:-.03,bevelSegments:4,curveSegments:6})
  put(bar,g.rotateY(half),orange,d*legX-.03)
 }
 // The U across the lap, seen from the front. Its outer edge continues
 // the legs' outer faces, and the slot between the legs closes in a round
 // above it. The round lobe is about 18 cm wide and hangs 6 cm below the U.
 const u=new T.Shape(),k=56,lobe=x=>Math.abs(x)<.09?-.47-.09*Math.sqrt(1-(x/.09)**2):0
 const arc=(r,h,i)=>{const x=-r*Math.cos(Math.PI*i/k);return [x,Math.min(-.36-h*Math.sin(Math.PI*i/k),lobe(x))]}
 u.moveTo(-.215,-.3)
 for(let i=0;i<=k;i++)u.lineTo(...arc(.215,.14,i))
 u.lineTo(.215,-.3);u.lineTo(.095,-.3)
 for(let i=k;i>=0;i--)u.lineTo(-.095*Math.cos(Math.PI*i/k),-.36-.06*Math.sin(Math.PI*i/k))
 u.lineTo(-.095,-.3)
 const lap=new T.ExtrudeGeometry(u,{depth:.092,bevelSize:.03,bevelThickness:.03,bevelOffset:-.03,bevelSegments:4,curveSegments:6})
 put(bar,lap,orange,0,0,.304)
 bake(body);bake(bar)
 // Only the outer rim of each pair has a belt. The webbing hangs from the
 // harness leg; its tongue clips into a receiver on the rear pan bracket.
 // A rider buckles it after pulling the harness down; the attendant yanks
 // it to prove it. set(t, yank): t 0 hanging, 1 latched; yank 0..1.
 const nylon=new T.MeshStandardMaterial({color:0x17161b,roughness:.92})
 const sections=12
 const ribbonMaterial=nylon.clone()
 ribbonMaterial.side=T.DoubleSide
 const rod=new T.CylinderGeometry(.012,.012,1,12)
 const red=new T.MeshStandardMaterial({color:0xb72323,roughness:.47})
 const release=new RoundedBoxGeometry(.009,.024,.039,1,.003)
 const clasp=new RoundedBoxGeometry(.026,.058,.064,2,.007)
 const trim=new RoundedBoxGeometry(.022,.07,.05,2,.005)
 function belt(side,harness){
  const root=new T.Group();root.userData.keep=true
  const anchorLocal=beltAnchor(side),receiver=beltReceiver(side)
  const anchor=V(),end=V(),bend=V(),hang=V(),axis=V(0,1,0),dir=V(),X=V(1,0,0)
  const piece=(geo,parent=root,mat=steel)=>{
   const o=new T.Mesh(geo,mat);parent.add(o);o.castShadow=o.receiveShadow=true;return o
  }
  // The receiver block on the bracket, and the loop sewn to the harness.
  const socket=piece(clasp,root,nylon);socket.position.copy(receiver).add(V(0,.02,0));socket.rotation.x=.24
  const loop=piece(trim,harness);loop.position.copy(anchorLocal)
  const pushrod=piece(rod)
  const button=piece(release,root,red)
  button.position.copy(socket.position);button.position.x+=side*.015
  // A continuous flat ribbon. Share its midpoint with the attendant IK.
  const strip=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array((sections+1)*6),3)
  points.setUsage(T.DynamicDrawUsage)
  const indices=[]
  for(let i=0;i<sections;i++){
   const j=2*i;indices.push(j,j+1,j+2,j+2,j+1,j+3)
  }
  strip.setAttribute('position',points);strip.setIndex(indices)
  const web=piece(strip,root,ribbonMaterial)
  const centre=V(),tangent=V(),edge=V(),offset=V()
  const pin=V(side*.28,1.2,.025),cam=V()
  const tongue=piece(trim)
  let last=''
  function set(t,yank=0,issue=null){
   const key=t+','+yank+','+issue+','+harness.rotation.x
   if(last===key)return
   last=key
   anchor.copy(anchorLocal).applyAxisAngle(X,harness.rotation.x).add(harness.position)
   cam.set(side*.28,.066,-.03).applyAxisAngle(X,harness.rotation.x).add(harness.position)
   dir.subVectors(cam,pin)
   pushrod.position.lerpVectors(pin,cam,.5)
   pushrod.scale.y=dir.length();pushrod.quaternion.setFromUnitVectors(axis,dir.normalize())
   hang.copy(anchor).add(V(side*.012,-.27,-.03))
   end.lerpVectors(hang,receiver,t)
   end.y+=.06*Math.sin(Math.PI*t)
   bend.lerpVectors(anchor,end,.5)
   // Gravity bows the slack. An outward pull takes it up and seats
   // the tongue against the latch. Loose and trapped belts stay visible.
   bend.x+=side*(.014+.056*yank+.041*(1-t))
   bend.y+=.031*yank-.035*(1-t)
   if(issue==='loose')bend.z+=.105*t
   if(issue==='trapped')bend.x-=side*.08*t
   offset.lerpVectors(anchor,end,.5).sub(bend).negate()
   dir.subVectors(end,anchor)
   for(let i=0;i<=sections;i++){
    const u=i/sections
    centre.lerpVectors(anchor,end,u).addScaledVector(offset,4*u*(1-u))
    tangent.copy(dir).addScaledVector(offset,4-8*u).normalize()
    edge.crossVectors(X,tangent).normalize().multiplyScalar(.023)
    if(issue==='twisted')edge.applyAxisAngle(tangent,Math.PI*t*u)
    points.setXYZ(i*2,centre.x-edge.x,centre.y-edge.y,centre.z-edge.z)
    points.setXYZ(i*2+1,centre.x+edge.x,centre.y+edge.y,centre.z+edge.z)
   }
   points.needsUpdate=true;strip.computeVertexNormals();strip.computeBoundingSphere()
   tongue.position.copy(end).addScaledVector(tangent,-.018)
   tongue.quaternion.setFromUnitVectors(axis,tangent.negate())
  }
  set(0)
  return {root,set,anchor,end,bend}
 }
 return {body,bar,belt}
}
