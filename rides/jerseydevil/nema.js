// The electrical enclosures on Jersey Devil Coaster in three.js: brushed
// stainless steel boxes with a folded door, a black gasket behind it, hinges
// at its user's left and a black quarter-turn lock, as in the player's
// back-seat video. Meters, the middle of the door's face at the origin, the
// box behind it (z down), x to its user's right. Needs the DOM (canvas).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {prep,bx,cy} from '../../engine/along.js'

const once=new Map(),keep=(k,f)=>{if(!once.has(k))once.set(k,f());return once.get(k)}
// A number 4 finish: fine lines up and down, a little uneven.
function brushed(lo,hi,seed){
 const n=512,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),d=g.createImageData(n,n);let q=seed;const rnd=()=>(q=q*16807%2147483647)/2147483647
 const line=Array.from({length:n},()=>rnd()),wide=Array.from({length:17},()=>rnd())
 for(let x=0;x<n;x++){
  const w=x/n*16,i=Math.floor(w),k=w-i,soft=wide[i]*(1-k)+wide[(i+1)%16]*k;let run=rnd(),left=0
  for(let y=0;y<n;y++){if(left--<=0){run=rnd();left=20+rnd()*120}const v=lo+(hi-lo)*Math.max(0,Math.min(1,.34*line[x]+.2*run+.46*soft)),o=4*(y*n+x);d.data[o]=d.data[o+1]=d.data[o+2]=v;d.data[o+3]=255}
 }
 g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t
}
export const stainless=()=>keep('steel',()=>{const map=brushed(214,240,77);map.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({color:0xe4e6e6,map,roughnessMap:brushed(128,188,9),roughness:.5,metalness:.86,envMapIntensity:1.15})})
export const gasket=()=>keep('gasket',()=>new T.MeshStandardMaterial({color:0x0c0d0e,roughness:.92}))
export const plastic=()=>keep('plastic',()=>new T.MeshStandardMaterial({color:0x17181a,roughness:.5,metalness:.05}))
export const tape=()=>keep('tape',()=>new T.MeshStandardMaterial({color:0x2a62c8,roughness:.7}))
export const pvc=()=>keep('pvc',()=>new T.MeshStandardMaterial({color:0x969c9f,roughness:.55,metalness:.02}))
export const strut=()=>keep('strut',()=>new T.MeshStandardMaterial({color:0xb4b9ba,roughness:.42,metalness:.75}))
export const fiberglass=()=>keep('fiberglass',()=>new T.MeshStandardMaterial({color:0x9ea4a6,roughness:.62,metalness:.02}))
const round=(w,h,d,r,x=0,y=0,z=0)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
const mesh=(list,mat,parent,shadow=true)=>{const o=new T.Mesh(prep(list),mat);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
// lock: where on the door [right, up] in meters from its middle, or a list.
export function enclosure(parent,w,h,d,{lock=[[w*.38,0]],mark=false,screws=false}={}){
 const door=.019,gap=.0045
 mesh([round(w,h,d-door-gap,.005,0,0,-door-gap-(d-door-gap)/2),round(w+.004,h+.004,door,.0045,0,0,-door/2)],stainless(),parent)
 mesh([bx(w-.014,h-.014,gap+.006,0,0,-door-gap/2)],gasket(),parent,false)
 if(screws)mesh([-1,1].flatMap(x=>[-1,1].map(y=>cy(.0036,.0032,'z',x*(w/2-.0075),y*(h/2-.0075),.001,12))),strut(),parent,false)
 else{
  const pins=h>.5?[-.36,.36]:[-.3,.3];mesh(pins.map(k=>cy(.0062,.062,'y',-w/2-.005,h*k,-door-.002,10)),strut(),parent,false)
  const dark=[];for(const [x,y] of lock)dark.push(cy(.0145,.007,'z',x,y,.0035,20),cy(.0105,.003,'z',x,y,.0085,16));mesh(dark,plastic(),parent,false)
  mesh(lock.map(([x,y])=>bx(.013,.0024,.0008,x,y,.0104)),strut(),parent,false)
 }
 if(mark)mesh([bx(w*.34,.03,.0008,w*.05,-h*.4,.0006)],tape(),parent,false)
}
// Slotted strut channel along y from a to b at x, z, its slots toward +z.
export function channel(parent,a,b,x,z,{along='y',w=.041}={}){
 const l=b-a,m=(a+b)/2,slots=[];for(let q=a+.05;q<b-.03;q+=.0508)slots.push(along==='y'?bx(.0135,.028,.0012,x,q,z+w/2):bx(.028,.0135,.0012,q,x,z+w/2))
 mesh([along==='y'?bx(w,l,w,x,m,z):bx(l,w,w,m,x,z)],strut(),parent);mesh(slots,gasket(),parent,false)
}
// The outdoor phones: gray fiberglass, rounded all over, two latches at the
// side, two lugs on top, PHONE and a handset in black.
const phoneFace=()=>keep('phone',()=>{
 const c=document.createElement('canvas');c.width=320;c.height=200;const g=c.getContext('2d');g.fillStyle='#16181a';g.textAlign='center';g.font='900 74px Arial';g.fillText('PHONE',160,186)
 g.lineWidth=26;g.lineCap='round';g.strokeStyle='#16181a';g.beginPath();g.arc(160,118,72,Math.PI*1.18,Math.PI*1.82);g.stroke();for(const x of [-1,1]){g.save();g.translate(160+x*66,82);g.rotate(x*.35);g.beginPath();g.roundRect(-23,-10,46,42,9);g.fill();g.restore()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return new T.MeshStandardMaterial({map:t,alphaTest:.5,roughness:.6})
})
export function phoneBox(parent){
 mesh([round(.29,.37,.1,.028,0,0,-.05),round(.285,.365,.135,.03,0,0,-.17),cy(.016,.05,'y',-.09,.2,-.17,12),cy(.016,.05,'y',.09,.2,-.17,12)],fiberglass(),parent);mesh([bx(.272,.352,.012,0,0,-.103)],gasket(),parent,false)
 mesh([bx(.012,.05,.05,.147,.1,-.1),bx(.012,.05,.05,.147,-.1,-.1)],strut(),parent,false);const o=new T.Mesh(new T.PlaneGeometry(.17,.106),phoneFace());o.position.set(0,.03,.0008);parent.add(o)
}
// The black covered boxes in their frames beside the rail.
export function blackBox(parent,x,y,z,{under=false}={}){
 mesh([round(.36,.3,.3,.02,x,y,z),round(.4,.07,.34,.016,x,y+.16,z),round(.12,.03,.02,.006,x,y+.13,z-.18)],plastic(),parent)
 mesh([bx(.03,.03,.44,x-.21,y+.1,z-.06),bx(.03,.03,.44,x+.21,y+.1,z-.06),bx(.45,.03,.03,x,y+.1,z+.17),bx(.03,.42,.03,x-.21,y-.07,z+.17),bx(.03,.42,.03,x+.21,y-.07,z+.17),bx(.45,.03,.32,x,y-.17,z)],strut(),parent)
 if(under)mesh([round(.13,.17,.09,.008,x+.05,y-.3,z)],fiberglass(),parent)
}
// A caged jelly-jar lamp on the handrail.
const glass=()=>keep('glass',()=>new T.MeshStandardMaterial({color:0xf3efe2,roughness:.2,emissive:0xffe9b8,emissiveIntensity:.12}))
export function jarLamp(parent,x,y,z){
 mesh([cy(.048,.04,'y',x,y,z,18),cy(.03,.05,'y',x,y-.04,z,14),...[0,1,2,3].map(i=>cy(.0025,.13,'y',x+.047*Math.cos(i*1.571),y+.08,z+.047*Math.sin(i*1.571),6)),new T.TorusGeometry(.047,.0028,6,20).rotateX(Math.PI/2).translate(x,y+.09,z)],strut(),parent,false);mesh([cy(.036,.11,'y',x,y+.075,z,16,.038),new T.SphereGeometry(.036,14,8,0,Math.PI*2,0,Math.PI/2).translate(x,y+.13,z)],glass(),parent,false)
}
