// A grey wall enclosure with 800T operators on its door: what the transfer
// panel and the lift panel share. Millimetres, x right, y up, z out of the
// door. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet} from './hardware.js'

const green='#05604c',yellow='#e6b800'
export const grey=new T.MeshStandardMaterial({color:0xdadddd,roughness:.42,metalness:.25})
const darkM=new T.MeshStandardMaterial({color:0x303336,roughness:.5,metalness:.3})
export function enclosure(root,box,x0=0,y0=0,z0=0,steel=grey){
 const add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x0+x,y0+y,z0+z);o.castShadow=o.receiveShadow=true;root.add(o);return o}
 add(new RoundedBoxGeometry(box.w,box.h,box.d-24,3,6),steel,0,0,-box.d/2-8)
 add(new RoundedBoxGeometry(box.w-6,box.h-6,20,3,5),steel,0,0,-10)
 // The rain lip over the door and the wall lugs.
 add(new RoundedBoxGeometry(box.w+14,8,box.d+18,2,3),steel,0,box.h/2+3,-box.d/2+4)
 const label=(w,h,draw,x,y)=>{const c=document.createElement('canvas');c.width=w*6;c.height=h*6;const q=c.getContext('2d');q.scale(6,6);draw(q,w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const o=add(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.5}),x,y,.9);o.castShadow=false}
 // A white nameplate, one line or two.
 const plate=(w,h,lines,x,y,size=8)=>label(w,h,(q,w,h)=>{q.fillStyle='#f3f3ef';q.fillRect(0,0,w,h);q.strokeStyle='#9a9a94';q.lineWidth=.6;q.strokeRect(.6,.6,w-1.2,h-1.2);q.fillStyle='#20201e';q.font='bold '+size+'px Arial';q.textAlign='center';q.textBaseline='middle';lines.forEach((t,i)=>q.fillText(t,w/2,h/2+(i-(lines.length-1)/2)*size*1.25+.5))},x,y)
 // Quarter-turn lock.
 const lock=(x,y)=>{add(new T.CylinderGeometry(12,13,8,24).rotateX(Math.PI/2),darkM,x,y,3);add(new T.BoxGeometry(3,13,3),steel,x,y,7)}
 return {add,label,plate,lock}
}
// The operators on their coloured squares: ops as in equipment.js, `cells`
// {column, row, yellow?}, x and y the first column and row's centre.
export function operators(root,add,ops,{grid=98,x,y,cells,cols,rows}){
 const xy=c=>[x+c.col*grid,y-c.row*grid]
 const k=3,canvas=document.createElement('canvas');canvas.width=cols*grid*k;canvas.height=rows*grid*k
 const g=canvas.getContext('2d');g.scale(k,k)
 for(const [c,r,hot] of cells){g.fillStyle=hot?yellow:green;g.fillRect(c*grid,r*grid,grid+.5,grid+.5)}
 g.strokeStyle='#00000055';g.lineWidth=.8
 for(const [c,r] of cells)g.strokeRect(c*grid+.5,r*grid+.5,grid-1,grid-1)
 g.textAlign='center';g.textBaseline='middle'
 for(const c of ops){
  const px=(c.col+.5)*grid,py=(c.row+.5)*grid
  const sh=g.createRadialGradient(px,py,12,px,py,36);sh.addColorStop(0,'#00000080');sh.addColorStop(1,'#00000000');g.fillStyle=sh;g.fillRect(px-40,py-40,80,80)
  g.fillStyle=c.id==='estop'?'#241f05':'#f0f5f2';g.font='bold 8px Arial'
  if(c.kind==='sel'){const [a,b]=c.label.split(/\s+/);g.fillText(a,px-29,py-34);g.fillText(b,px+24,py-34)}
  else{const l=c.label.split('\n');l.forEach((t,i)=>g.fillText(t,px,py-(l.length>1?41:38)+i*9.5))}
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 add(new T.PlaneGeometry(cols*grid,rows*grid),new T.MeshStandardMaterial({map,alphaTest:.5,roughness:.55}),x+(cols-1)/2*grid,y-(rows-1)/2*grid,.7).castShadow=false
 const set=hardwareSet(root),made=ops.map(c=>set.add(c.kind==='mush'?{...c,shroud:true}:c,...xy(c),c.id==='estop'?'yellow':'green'))
 set.finish()
 return {made,xy}
}
// The operator under a point (normalised device coordinates): the one hit,
// or the nearest within reach of the point on the door. `where` is a list of
// [operator, x, y, radius].
const ray=new T.Raycaster()
export function pickOn(root,where,x,y,cam){
 ray.setFromCamera(new T.Vector2(x,y),cam)
 const h=ray.intersectObject(root,true)[0]
 if(!h)return null
 const p=root.worldToLocal(h.point.clone())
 let best=null,bd=1
 for(const [c,cx,cy,r] of where){const d=Math.hypot(p.x-cx,p.y-cy)/r;if(d<bd){bd=d;best=c}}
 return best&&best.kind!=='pilot'?best:null
}
