// The big shields on Superman's station, in three.js, traced from a photo of
// the one on its front wall: a red pentagon standing off the wall with its
// yellow fields painted on. shield(st) gives a function that makes one, w
// wide, its middle at the origin, facing +z.
import * as T from 'three'

const edge=[[.18,0],[.82,0],[1,.15],[.52,.7],[0,.165]]
// Corners stay corners; [x,y,1] is rounded over.
const fields=[
 [[.117,.167],[.167,.117],[.211,.072],[.256,.067],[.194,.133],[.156,.206]],
 [[.322,.133,1],[.383,.072,1],[.483,.05,1],[.572,.057,1],[.628,.106,1],[.656,.167],[.806,.167],[.822,.083],[.906,.133],[.811,.244],[.772,.206,1],[.672,.186,1],[.517,.181,1],[.394,.17,1]],
 [[.683,.056],[.728,.056],[.719,.094]],
 [[.267,.317],[.406,.333,1],[.583,.333,1],[.69,.35,1],[.683,.378,1],[.583,.406,1],[.506,.406],[.461,.361,1],[.383,.361,1],[.322,.383]],
 [[.439,.483],[.622,.472],[.522,.578]]
]
export function shield(st){
 const W=1024,H=720,k=W
 const map=st.canvasTex(W,H,(g,w,h)=>{
  g.fillStyle='#c4202b';g.fillRect(0,0,w,h)
  for(const f of fields)for(const [dx,dy,c] of [[-5,-5,'#7d1019'],[0,0,'#e6c94b']]){
   g.fillStyle=c;g.beginPath();const n=f.length,at=i=>f[(i+n)%n],m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2]
   const p=([x,y])=>[x*k+dx,y*k+dy]
   g.moveTo(...p(at(0)[2]?m(at(-1),at(0)):at(0)))
   for(let i=0;i<n;i++){const a=at(i),b=at(i+1);if(a[2])g.quadraticCurveTo(...p(a),...p(b[2]?m(a,b):b));else g.lineTo(...p(b[2]?m(a,b):b))}
   g.closePath();g.fill()
  }
 })
 const face=new T.MeshStandardMaterial({map,roughness:.42,metalness:.05}),side=new T.MeshStandardMaterial({color:0x9c1a24,roughness:.5}),rim=new T.MeshStandardMaterial({color:0xd9dcdc,roughness:.5})
 const shape=(o=0)=>new T.Shape(edge.map(([x,y])=>{const dx=x-.5,dy=.3-y,l=Math.hypot(dx,dy);return new T.Vector2(dx*(1+o/l),dy*(1+o/l))}))
 const body=new T.ExtrudeGeometry(shape(),{depth:.05,bevelEnabled:false}),back=new T.ExtrudeGeometry(shape(.022),{depth:.012,bevelEnabled:false}),front=new T.ShapeGeometry(shape()).translate(0,0,.0505)
 {const u=front.attributes.uv,p=front.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)+.5,1-(.3-p.getY(i))*W/H)}
 return w=>{const g=new T.Group();for(const [a,m] of [[body,side],[back,rim],[front,face]]){const o=new T.Mesh(a,m);o.castShadow=a!==front;o.receiveShadow=true;g.add(o)}g.scale.setScalar(w);return g}
}
