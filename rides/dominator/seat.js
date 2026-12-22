// All coordinates are metres. The shell belongs to the car, the shoulder and
// lap pads rotate about the shaft, and the loose tongue travels with the belt.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const power=(a,k)=>Math.sign(a)*Math.pow(Math.abs(a),k)

// The rotating bar, its grip hit area and both palm targets share one axis.
export const gripAxis=()=>V(0,-.995,.1)
export const gripCentre=(side,offset=0)=>V(side*.197,-.415,.49).addScaledVector(gripAxis(),offset)

export function tongue(q,side=0){
 return V(side*.106,-.155+.391*q,.074-.009*q+.172*Math.sin(pi*q))
}
export const harness={gripCentre,gripAxis,tongue,bar:{r:.019}}

// Rounded mould sections. Each ring has a centre, two half axes and a
// roundness exponent. Duplicate the UV seam but share the smoothed normals.
function mould(rows,n=24){
 const geo=new T.BufferGeometry(),points=[],uv=[],index=[]
 let length=0
 for(let i=0;i<rows.length;i++){
  const [centre,u,v,k=.6]=rows[i]
  if(i)length+=centre.distanceTo(rows[i-1][0])
  for(let j=0;j<=n;j++){
   const a=(j%n)*pi*2/n
   const p=centre.clone().addScaledVector(u,power(Math.cos(a),k)).addScaledVector(v,power(Math.sin(a),k))
   points.push(...p.toArray())
   uv.push(j/n*4,length*6)
   if(i&&j<n){
    const b=i*(n+1)+j,h=b-n-1
    index.push(h,h+1,b,b,h+1,b+1)
   }
  }
 }
 const last=(rows.length-1)*(n+1)
 for(let j=1;j<n-1;j++)index.push(0,j+1,j,last,last+j,last+j+1)
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(index);geo.computeVertexNormals()
 const normals=geo.attributes.normal
 for(let i=0;i<=last;i+=n+1){
  const a=V().fromBufferAttribute(normals,i).add(V().fromBufferAttribute(normals,i+n)).normalize()
  for(const j of [i,i+n])normals.setXYZ(j,a.x,a.y,a.z)
 }
 return geo
}
// Mirror a series of sections about the belt centreline.
function cushion(rows){
 return mould([...rows.slice(1).reverse().map(([x,...r])=>[-x,...r]),...rows]
  .map(([x,y,z,h,d,k])=>[V(x,y,z),V(0,h,0),V(0,0,d),k]))
}
function grain(){
 const data=new Uint8Array(128**2)
 let seed=1831
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  data[i]=seed>>>24
 }
 const t=new T.DataTexture(data,128,128,T.RedFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
 return t
}

// Merge once per finish and moving part. All 24 positions reuse these meshes.
export function seatKit(){
 const finish=(color,roughness,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra})
 const rubber=finish(0x19191b,.46,0,{bumpMap:grain(),bumpScale:.00032})
 const coat=finish(0xe4e4df,.52,.13),inox=finish(0xb2b6b8,.29,.8)
 const black=finish(0x171819,.39,.46)
 const fixed=new Map(),moving=new Map(),clip=new Map()
 let pieces=fixed
 function put(mat,geo,x=0,y=0,z=0){
  if(!pieces.has(mat))pieces.set(mat,[])
  pieces.get(mat).push(geo.translate(x,y,z))
 }
 function block(mat,x,y,z,w,h,d,r=0){
  put(mat,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z)
 }
 function pin(mat,r,a,b,sides=16){
  const delta=b.clone().sub(a),mid=a.clone().lerp(b,.5)
  const g=new T.CylinderGeometry(r,r,delta.length(),sides)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),delta.normalize()))
  put(mat,g,...mid.toArray())
 }
 // White gondola skin, narrow head strip and a scooped seat pan. The
 // side cheeks rise above the thigh pockets and roll into the front lip.
 block(coat,0,1.316,-.046,.702,1.444,.126,.012)
 block(black,0,1.366,.04,.246,1.23,.056,.012)
 block(rubber,0,1.366,.111,.234,1.214,.147,.037)
 put(rubber,cushion([
  [0,.775,.335,.104,.308,.42],[.056,.772,.335,.099,.305,.44],
  [.127,.762,.328,.093,.296,.45],[.185,.765,.326,.093,.292,.5],
  [.214,.78,.323,.105,.287,.5],[.234,.808,.32,.131,.281,.47],
  [.257,.83,.316,.151,.274,.46],[.28,.838,.314,.156,.265,.46],
  [.298,.839,.312,.15,.255,.44],[.309,.838,.31,.136,.244,.44],
  [.313,.838,.31,.115,.222,.44]
 ]))
 block(coat,0,.647,.309,.633,.04,.607,.012)
 block(black,0,.678,.32,.612,.024,.559,.009)
 block(black,0,.767,.641,.102,.047,.051,.01)
 for(const d of [-1,1]){
  const x=.197*d
  block(inox,x,1.665,.035,.094,.237,.038,.009)
  block(black,x,1.69,.08,.084,.095,.102,.01)
  pin(inox,.041,V(x-.076,1.69,.105),V(x+.076,1.69,.105))
  pin(black,.026,V(x+d*.076,1.69,.105),V(x+d*.081,1.69,.105))
  pin(inox,.016,V(x+d*.08,1.69,.105),V(x+d*.092,1.69,.105),6)
  for(const y of [1.577,1.754])pin(inox,.011,V(x,y,.053),V(x,y,.065),6)
  block(coat,d*.191,.587,.279,.052,.089,.51,.005)
  pin(inox,.014,V(d*.191,.588,.532),V(d*.191,.588,.544),6)
 }
 pieces=moving
 // The pad bends over the shoulder, broadens and narrows into the bare
 // tubular grip. Angle is the local tilt of the section, in degrees.
 for(const d of [-1,1]){
  const x=d*.197
  const arc=[
   [0,0,0,.047,.038],[-.002,.056,-3,.049,.043],[-.012,.15,-8,.052,.057],
   [-.026,.225,-12,.063,.066],[-.04,.285,-18,.067,.075],
   [-.06,.339,-28,.07,.079],[-.087,.383,-41,.071,.08],
   [-.123,.418,-55,.07,.079],[-.169,.443,-67,.067,.073],
   [-.218,.459,-75,.061,.065],[-.267,.471,-80,.056,.059],
   [-.302,.477,-82,.053,.053],[-.316,.479,-83,.052,.05],
   [-.324,.48,-83,.048,.046],[-.326,.481,-83,.038,.037]
  ]
  put(rubber,mould(arc.map(([y,z,a,w,h])=>[V(x,y,z),V(w,0,0),V(0,h*Math.cos(a*pi/180),-h*Math.sin(a*pi/180)),.71])))
  const grip=t=>gripCentre(d,t)
  pin(inox,.019,grip(-.11),grip(.175),24)
  pin(black,.027,grip(-.094),grip(-.084))
  pin(black,.029,grip(.106),grip(.17))
  pin(inox,.025,grip(.101),grip(.11))
 }
 // Thick outer ends, relieved underside over each leg and a raised middle
 // bolster. The padded sides extend back under the rider's elbows.
 put(rubber,cushion([
  [0,-.59,.498,.12,.119,.51],[.058,-.593,.499,.119,.115,.51],
  [.084,-.603,.499,.101,.112,.55],[.128,-.616,.496,.083,.107,.65],
  [.18,-.621,.495,.081,.105,.6],[.236,-.624,.49,.088,.111,.56],
  [.278,-.621,.488,.087,.108,.59],[.294,-.62,.488,.078,.1,.65],
  [.302,-.62,.488,.06,.08,.7],[.304,-.62,.488,.04,.058,.7]
 ]))
 for(const d of [-1,1]){
  block(rubber,d*.263,-.62,.324,.092,.148,.328,.038)
  pin(black,.018,V(d*.273,-.62,.184),V(d*.312,-.62,.184))
 }
 // Stainless belt receiver, return lip, slot and two countersunk screws.
 block(black,0,-.626,.612,.151,.109,.049,.019)
 block(inox,0,-.61,.634,.143,.052,.033,.008)
 block(inox,0,-.59,.645,.164,.017,.061,.008)
 block(black,0,-.639,.643,.081,.014,.019,.004)
 for(const d of [-1,1])pin(black,.005,V(d*.058,-.611,.646),V(d*.058,-.611,.652))
 pieces=clip
 block(inox,0,-.004,.032,.101,.061,.024,.007)
 block(black,0,-.017,.045,.075,.012,.004)
 block(inox,0,.038,.021,.048,.039,.009,.003)
 block(black,0,.047,.026,.022,.01,.002)
 block(black,0,-.005,.008,.083,.048,.027,.006)
 block(inox,0,-.007,-.006,.086,.038,.006,.002)
 for(const d of [-1,1])pin(black,.004,V(d*.039,.006,.043),V(d*.039,.006,.047))
 function combine(parts){
  return [...parts].map(([m,gs])=>[m,mergeGeometries(gs.map(g=>g.index?g.toNonIndexed():g))])
 }
 const sets=[fixed,moving,clip].map(combine)
 return (seat,arm,buckle)=>{
  for(const [i,parent] of [seat,arm,buckle].entries())for(const [mat,g] of sets[i]){
   const m=new T.Mesh(g,mat)
   m.castShadow=m.receiveShadow=true;parent.add(m)
  }
 }
}
