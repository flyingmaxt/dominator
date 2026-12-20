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
// The harness hinge in seat space, and the grips the riders hold.
export const hinge=V(0,1.48,.105)
export const harnessPose={hinge,gripCentre:d=>V(.208*d,-.207,.524),gripAxis:()=>V(0,-.89,.45),tongue:threadPath}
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
  // A slim waist below the thick shoulder pad, then a rolled lap end.
  const path=new T.CatmullRomCurve3([[.2,0,0],[.203,.047,.176],[.205,.021,.32],[.203,-.056,.41],[.19,-.172,.425],[.179,-.273,.452],[.161,-.342,.42]].map(([x,y,z])=>V(d*x,y,z)))
  const geo=new T.TubeGeometry(path,24,1,12),pos=geo.attributes.position
  for(let i=0;i<pos.count;i++){
   const t=Math.floor(i/13)/24,q=path.getPointAt(t),n=V().fromBufferAttribute(pos,i).sub(q)
   const bulge=Math.exp(-((t-.28)**2)/.055)
   pos.setXYZ(i,q.x+n.x*(.052+.035*bulge),q.y+n.y*(.043+.051*bulge),q.z+n.z*(.05+.044*bulge))
  }
  geo.computeVertexNormals();put(bar,geo,orange)
  pin(bar,vinyl,d*.221,0,0,.062,.14)
  tube(bar,steel,d*.208,[[.415,-.096],[.472,-.105],[.496,-.153],[.551,-.262],[.545,-.284],[.449,-.299]],.013)
 }
 pad(bar,orange,0,-.336,.423,.403,.105,.115,.05)
 pad(bar,black,0,-.375,.436,.128,.055,.106,.02)
 bake(body);bake(bar)
 // Only the outer rim of each pair has a belt. The tongue travels
 // with the orange restraint and the loose buckle falls back on the pan.
 const nylon=new T.MeshStandardMaterial({color:0x17161b,roughness:.92})
 const web=new T.BoxGeometry(.009,1,.052)
 const clasp=new RoundedBoxGeometry(.022,.061,.066,2,.007)
 const trim=new RoundedBoxGeometry(.027,.014,.072,2,.004)
 function belt(side,harness){
  const root=new T.Group();root.userData.keep=true
  const anchor=V(side*.309,.897,.412),end=V(),bend=V(),axis=V(0,1,0),dir=V()
  const piece=(geo,parent=root,mat=steel)=>{
   const o=new T.Mesh(geo,mat);parent.add(o);o.castShadow=o.receiveShadow=true;return o
  }
  const tongue=piece(trim,harness)
  tongue.position.set(side*.204,-.367,.438)
  const bracket=piece(clasp);bracket.position.copy(anchor)
  bracket.rotation.x=.32
  const strap=[piece(web,root,nylon),piece(web,root,nylon)]
  const socket=piece(clasp),lip=piece(trim)
  let last
  function set(t){
   if(last===t)return
   last=t
   end.set(side*(.319-.115*t),.883+.217*t,.598-.055*t)
   bend.lerpVectors(anchor,end,.55)
   bend.x+=side*.022*(1-t);bend.y+=.05*(1-t)
   for(let j=0;j<2;j++){
    const o=strap[j],a=j?bend:anchor,b=j?end:bend
    dir.subVectors(b,a)
    o.scale.y=dir.length()+.004
    o.position.lerpVectors(a,b,.5)
    o.quaternion.setFromUnitVectors(axis,dir.normalize())
   }
   socket.position.copy(end).addScaledVector(dir,-.018)
   socket.quaternion.copy(strap[1].quaternion)
   lip.position.copy(end).addScaledVector(dir,-.044)
   lip.quaternion.copy(socket.quaternion)
  }
  set(0)
  return {root,set}
 }
 return {body,bar,belt}
}
