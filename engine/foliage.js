// Broadleaf trees and hedges built from alpha-tested leaf cards. Card normals
// point out from each crown's centre, so a crown shades like a soft volume while
// its silhouette and shadow stay ragged. Everything merges into two draw calls.
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {weather} from './look.js'
import {sound} from './finite.js'

function leafTexture(){
 const el=document.createElement('canvas');el.width=el.height=512
 const c=el.getContext('2d')
 let s=3;const r=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
 c.strokeStyle='rgba(74,56,38,.9)';c.lineWidth=3
 for(let i=0;i<7;i++){
  const a=r()*Math.PI*2;c.beginPath();c.moveTo(256,256)
  c.quadraticCurveTo(256+Math.cos(a+.4)*120,256+Math.sin(a+.4)*120,256+Math.cos(a)*215,256+Math.sin(a)*215);c.stroke()
 }
 for(let i=0;i<230;i++){
  const a=r()*Math.PI*2,d=Math.sqrt(r())*205,x=256+Math.cos(a)*d,y=256+Math.sin(a)*d
  const len=26+r()*26,wid=len*(.42+r()*.18),rot=a+(r()-.5)*1.6
  const lit=24+r()*26+(1-d/205)*-6
  c.save();c.translate(x,y);c.rotate(rot)
  c.fillStyle=`hsl(${86+r()*26},${38+r()*22}%,${lit}%)`
  c.beginPath();c.moveTo(-len/2,0);c.quadraticCurveTo(0,-wid,len/2,0);c.quadraticCurveTo(0,wid,-len/2,0);c.fill()
  c.strokeStyle=`hsla(${80+r()*20},40%,${lit+16}%,.5)`;c.lineWidth=1.1
  c.beginPath();c.moveTo(-len/2,0);c.lineTo(len/2,0);c.stroke()
  c.restore()
 }
 const map=new T.CanvasTexture(el)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

export function foliage(){
 let seed=91;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const P=[],N=[],U=[],C=[],I=[],wood=[]
 const t1=new T.Vector3(),t2=new T.Vector3(),q=new T.Vector3()
 function card(x,y,z,nx,ny,nz,size,r,g,b){
  q.set(rnd()*2-1,rnd()*2-1,rnd()*2-1).normalize()
  t1.set(0,1,0).cross(q);if(t1.lengthSq()<.01)t1.set(1,0,0);t1.normalize()
  t2.crossVectors(q,t1)
  const base=P.length/3,h=size/2
  for(const [a,b2,u,v] of [[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]]){
   P.push(x+(t1.x*a+t2.x*b2)*h,y+(t1.y*a+t2.y*b2)*h,z+(t1.z*a+t2.z*b2)*h)
   N.push(nx,ny,nz);U.push(u,v);C.push(r,g,b)
  }
  I.push(base,base+1,base+2,base,base+2,base+3)
 }
 // An ellipsoidal clump. Cards near the core are darker, as is the underside.
 function crown(cx,cy,cz,rx,ry,rz,count,size,tint=[.62,.78,.42]){
  for(let i=0;i<count;i++){
   const u=rnd()*2-1,th=rnd()*Math.PI*2,s=Math.sqrt(1-u*u)
   const dx=s*Math.cos(th),dy=u,dz=s*Math.sin(th)
   const depth=.5+.5*Math.cbrt(rnd())
   const x=cx+dx*rx*depth,y=cy+dy*ry*depth,z=cz+dz*rz*depth
   let nx=dx/rx,ny=dy/ry+.35/ry,nz=dz/rz;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l
   const shade=(.42+.58*depth*depth)*(.78+.22*(dy*.5+.5))*(.86+.28*rnd())
   card(x,y,z,nx,ny,nz,size*(.72+.56*rnd()),tint[0]*shade,tint[1]*shade,tint[2]*shade)
  }
 }
 function limb(a,b,r0,r1){
  const dir=new T.Vector3().subVectors(b,a),len=dir.length()
  const geo=new T.CylinderGeometry(r1,r0,len,7,1,true).translate(0,len/2,0)
  geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()))
  wood.push(geo.translate(a.x,a.y,a.z))
 }
 const tints=[[.8,1,.5],[.7,.94,.46],[.88,1.02,.54],[.66,.86,.5],[.92,.98,.5]]
 // Deciduous shade tree, h metres tall, base at y.
 function tree(x,y,z,h,k=Math.floor(rnd()*5)){
  const tint=tints[k%tints.length],lean=new T.Vector3((rnd()-.5)*.08*h,0,(rnd()-.5)*.08*h)
  const top=new T.Vector3(x,y+h*.62,z).add(lean),r=Math.max(.11,h*.03)
  limb(new T.Vector3(x,y-.1,z),top,r,r*.62)
  const cx=top.x,cy=y+h*.68,cz=top.z,R=h*.34
  for(let j=0;j<4;j++){
   const a=j*1.7+rnd(),o=new T.Vector3(cx+Math.cos(a)*R*.62,cy+(rnd()-.3)*R*.5,cz+Math.sin(a)*R*.62)
   limb(new T.Vector3(cx,y+h*(.45+.08*j),cz),o,r*.5,r*.18)
   crown(o.x,o.y,o.z,R*.62,R*.52,R*.62,34,h*.2,tint)
  }
  crown(cx,cy+R*.2,cz,R,R*.82,R,70,h*.22,tint)
 }
 // Pitch pine: a tall bare trunk and ragged dark tufts, thicker toward the top;
 // low: branched down to the ground, as they grow in the open.
 function pine(x,y,z,h,low=false){
  const top=new T.Vector3(x+(rnd()-.5)*.05*h,y+h*.97,z+(rnd()-.5)*.05*h),r=Math.max(.1,h*.017),from=low?.1:.42
  limb(new T.Vector3(x,y-.1,z),top,r,r*.25)
  const n=low?9:7
  for(let i=0;i<n;i++){
   const u=i/(n-1),k=from+(1-from)*u*.97,R=h*(low?.2:.17)*(1-.86*u)*(.85+.3*rnd())+.25,a=i*2.4+rnd(),cx=x+(top.x-x)*k,cz=z+(top.z-z)*k,v=.78+.2*u
   crown(cx+Math.cos(a)*R*.22,y+h*k,cz+Math.sin(a)*R*.22,R,h*.075+.2,R,low?26:20,h*.1+.55,[.42*v,.62*v,.4*v])
  }
 }
 // Low clipped shrub or hedge run.
 function bush(x,y,z,rx,ry,rz,tint=[.66,.88,.46]){
  // Enough cards to cover the ellipsoid about three times over.
  const size=Math.max(.3,Math.min(rx,ry,rz)*.95),area=4*Math.PI*(rx*ry+ry*rz+rx*rz)/3
  crown(x,y,z,rx,ry,rz,Math.max(14,Math.min(160,Math.round(area*3/(size*size)))),size,tint)
 }
 // tile: split the leaves into squares this wide, so only the ones in view (or
 // in the sun's shadow) are drawn.
 function build(parent,{tile=0}={}){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(P,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(N,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(U,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(C,3))
  geo.setIndex(I);geo.computeBoundingSphere()
  const map=leafTexture(),time={value:0}
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.82,metalness:0,alphaToCoverage:true,envMapIntensity:.6})
  mat.onBeforeCompile=sh=>{
   sh.uniforms.uWind=time
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;').replace('#include <begin_vertex>',`#include <begin_vertex>
   float sway=sin(uWind*1.35+position.x*.31+position.z*.23)*.05+sin(uWind*3.7+position.y*1.9+position.x)*.018;
   transformed.x+=sway*max(position.y,0.)*.12;transformed.z+=sway*.6*max(position.y,0.)*.12;`)
   // Keep the crown-shaped normals on both faces and sharpen alpha for coverage.
   sh.fragmentShader=sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.0;')
    .replace('#include <alphatest_fragment>','diffuseColor.a=clamp((diffuseColor.a-.42)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);\nif(diffuseColor.a<.02)discard;')
    .replace('#include <opaque_fragment>',sound('outgoingLight','diffuseColor.rgb*.3')+'gl_FragColor=vec4(outgoingLight,diffuseColor.a);')
  }
  mat.customProgramCacheKey=()=>'leaves'
  const shade=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.45,side:T.DoubleSide})
  const add=g=>{const leaves=new T.Mesh(g,mat);leaves.castShadow=leaves.receiveShadow=true;leaves.userData.noAO=true;leaves.customDepthMaterial=shade;parent.add(leaves)}
  if(!tile)add(geo)
  else{
   const squares=new Map()
   for(let i=0;i<I.length;i+=6){
    const p=I[i]*3,k=Math.floor(P[p]/tile)+','+Math.floor(P[p+2]/tile)
    if(!squares.has(k))squares.set(k,[]);squares.get(k).push(...I.slice(i,i+6))
   }
   for(const ix of squares.values()){
    const g=new T.BufferGeometry(),b=new T.Box3(),v=new T.Vector3()
    for(const [k,a] of Object.entries(geo.attributes))g.setAttribute(k,a)
    g.setIndex(ix);for(const i of ix)b.expandByPoint(v.set(P[i*3],P[i*3+1],P[i*3+2]))
    g.boundingBox=b;g.boundingSphere=b.getBoundingSphere(new T.Sphere());add(g)
   }
  }
  const trunks=new T.Mesh(mergeGeometries(wood),weather(new T.MeshStandardMaterial({color:0x4f3d2f,roughness:.95}),{scale:2.5,amount:.18,streak:.2,rough:.05}))
  trunks.castShadow=trunks.receiveShadow=true
  parent.add(trunks)
  return t=>{time.value=t}
 }
 return {tree,pine,bush,crown,build,rnd}
}
