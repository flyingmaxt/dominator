// What stands around the ride: the Zephyr Railroad, the neighbouring buildings,
// the roads outside the fence. Plans from OpenStreetMap (ODbL) turned into the
// ride's own axes; heights where the map has them, about 4 m otherwise; colors
// from the player's front-row video. The map draws the railway through the
// maintenance bay; the video shows it passing just outside, so it does here.
import * as T from 'three'
import {mapX} from './course.js'
const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
const line=[[220,55.5],[198,54.7],[173,53.7],[148.6,51.3],[126.5,49],[112,47.2],[97.7,44.3],[92.4,41.8],[85.6,38.8],[80.3,35.6],[75,30.7],[69.2,25.9],[59.2,20.9],[47,18.6],[33.8,18.4],[22,19.2],[10,20.1],[-4,19.9],[-13,18],[-24.5,13.2],[-32.4,10.6],[-38.5,8.8],[-45.4,5.3],[-52.1,1.5],[-57.1,-1.6],[-61.6,-5.2],[-65,-8.9],[-67.8,-13],[-72.2,-20.3],[-75.3,-30.3],[-75,-38.3],[-71.2,-53.2],[-61.4,-71.1],[-50,-83.3],[-35.6,-87.9],[-12.7,-81.5],[26,-67],[63.9,-53.6],[98.2,-42.8],[126.8,-35.3],[163,-23.8],[213,-8.3]]
const railway=new T.CatmullRomCurve3(line.map(([x,z])=>V(x+mapX,0,z)),false,'centripetal')
// Distance from the railway's middle, for anything that wants to stand there.
const near=Array.from({length:900},(_,i)=>railway.getPoint(i/899))
export const railwayAt=(x,z)=>Math.sqrt(near.reduce((n,p)=>Math.min(n,(p.x-x)**2+(p.z-z)**2),1e9))
// [footprint, height, wall, roof]
const blue=0x5d7a80,shingle=0x4a413c,grey=0x6d6f70,timber=0x6a5646,tan=0xa39a86
export const buildings=[
 [[[29.9,-2.8],[34.6,-2.8],[34.6,6.5],[30,6.5]],3.4,timber,grey],[[[34.6,-2.1],[38.3,-1.3],[38.3,1.2],[34.6,1.2]],2.7,timber,grey],
 [[[-19.9,-41.7],[-34.5,-46.9],[-38.1,-36.7],[-37.1,-36.3],[-39.8,-28.5],[-41.4,-29.1],[-43.9,-22.2],[-37.6,-19.9],[-29.4,-18.9],[-25.7,-26],[-25.2,-27.3],[-31.9,-29.6],[-30.4,-33.8],[-23.6,-31.4],[-21.6,-36.9]],4.2,blue,shingle],
 [[[-9.2,-19.9],[-19.5,-23.6],[-22.5,-15],[-12.2,-11.3]],3.4,blue,shingle],
 [[[121.9,-24.4],[117.5,-10.2],[136.5,-1.2],[137.1,-2.6],[145.7,.5],[149.5,-12.3],[151.1,-17.5],[140.6,-21.9],[139.4,-17.6]],3.6,tan,grey],
 [[[113,11.9],[105.4,10],[103,19.6],[107.8,20.8],[105.9,28.5],[113,30.2],[116.3,16.9],[112.1,15.8]],3.4,tan,shingle],
 [[[144,34.1],[108.1,31],[107.7,35.5],[116.7,36.7],[116.7,40.8],[125.7,41.5],[125.3,45.5],[128.8,46],[129.5,41.9],[143,43.5]],3.6,0x2f7f7c,grey],
 [[[-62.2,-55.8],[-67.4,-57.5],[-73.2,-39.8],[-68,-38]],3.8,tan,shingle],[[[-19.2,-58.8],[-20.6,-55],[-10.2,-51.1],[-5.6,-63.4],[-14.9,-66.8]],3.8,tan,shingle],
].map(([f,...q])=>[f.map(([x,z])=>[x+mapX,z]),...q])
export function inBuilding(x,z,m=0){
 return buildings.some(([f])=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j];const t=Math.max(0,Math.min(1,((x-a)*(p-a)+(z-b)*(q-b))/((p-a)**2+(q-b)**2)));if(m&&Math.hypot(a+(p-a)*t-x,b+(q-b)*t-z)<m)return true;if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c})
}
export function surroundings({world,M,B,beam,batch,ballast}){
 const asphalt=M(0x55575a,.95,0,null)
 // A flat ribbon along a line.
 const ribbon=(at,n,half,y,mat)=>{
  const pos=[],idx=[],nor=[]
  for(let i=0;i<=n;i++){const p=at(i/n),q=at(Math.min(1,(i+.5)/n)),r=at(Math.max(0,(i-.5)/n)),d=q.clone().sub(r).normalize();for(const k of [-1,1]){pos.push(p.x-d.z*half*k,y,p.z+d.x*half*k);nor.push(0,1,0)}}
  for(let i=0;i<n;i++){const o=2*i;idx.push(o,o+1,o+2,o+1,o+3,o+2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(pos.flatMap((v,i)=>i%3===1?[]:[v]),2));g.setIndex(idx);g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.receiveShadow=true;world.add(m);return m
 }
 // ---- The Zephyr Railroad: two-foot gauge on ties and grey ballast.
 {
  const len=railway.getLength(),at=u=>railway.getPointAt(u),steel=M(0x7d7671,.45,.7,null),wood=M(0x4a3c31,.95,0,null)
  railway.arcLengthDivisions=1200;railway.updateArcLengths()
  ribbon(at,420,1.15,.045,ballast)
  const n=Math.floor(330/.62),from=66/len,tie=new T.InstancedMesh(new T.BoxGeometry(.17,.1,1.25),wood,n),m=new T.Matrix4(),q=new T.Quaternion(),o=V(1,1,1);tie.receiveShadow=true
  for(let i=0;i<n;i++){const u=from+i*.62/len,p=at(u),d=railway.getTangentAt(u);m.compose(V(p.x,.08,p.z),q.setFromAxisAngle(V(0,1,0),-Math.atan2(d.z,d.x)),o);tie.setMatrixAt(i,m)}
  world.add(tie)
  const s=new T.Shape([[-.03,0],[.03,0],[.03,.1],[-.03,.1]].map(p=>new T.Vector2(...p)))
  for(const side of [-1,1]){
   const pts=Array.from({length:261},(_,i)=>{const p=at(i/260),d=railway.getTangentAt(i/260);return V(p.x-d.z*.305*side,.17,p.z+d.x*.305*side)})
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),900,.035,5);const r=new T.Mesh(g,steel);r.receiveShadow=true;world.add(r)
  }
 }
 // ---- Roads outside the park's fence.
 const road=(pts,half)=>{const c=new T.CatmullRomCurve3(pts.map(([x,z])=>V(x+mapX,0,z)),false,'centripetal');ribbon(u=>c.getPoint(u),160,half,.03,asphalt)}
 road([[190,60],[136,56],[12,45.4],[-19,41],[-40.4,40.8],[-90,34.8],[-138,29.2],[-166,22.7],[-185,14.3],[-206,-13.7]],3.4)
 // ---- Buildings: plain walls, a roof with an overhang.
 for(const [f,h,wall,roof] of buildings){
  const g=new T.Group();world.add(g)
  const cx=f.reduce((n,p)=>n+p[0],0)/f.length,cz=f.reduce((n,p)=>n+p[1],0)/f.length
  const shape=k=>new T.Shape(f.map(([x,z])=>{const d=Math.hypot(x-cx,z-cz)||1;return new T.Vector2(x+(x-cx)/d*k,-(z+(z-cz)/d*k))}))
  const body=new T.Mesh(new T.ExtrudeGeometry(shape(0),{depth:h,bevelEnabled:false}).rotateX(-pi/2),M(wall,.85,.02));body.castShadow=body.receiveShadow=true;g.add(body)
  const top=new T.Mesh(new T.ExtrudeGeometry(shape(.55),{depth:.12,bevelEnabled:true,bevelThickness:.9,bevelSize:-2,bevelOffset:0,bevelSegments:1}).rotateX(-pi/2),M(roof,.9,.02));top.position.y=h+.9;top.castShadow=top.receiveShadow=true;g.add(top)
 }
}
