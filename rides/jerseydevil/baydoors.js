// The roll-up doors on the front of Jersey Devil Coaster's four storage bays
// in three.js: dark slats in steel guides, rolled onto a drum behind the wall
// over the opening, a rubber foot in two halves with the rail between them.
// The player says every bay has one; in their front-seat video the four stand
// shut, dark, with the ends of the rails in front of them. The slats, guides
// and the drum are as on any such door.
import * as T from 'three'
import {bay,table,RAIL} from './track.js'

const slat=.095,cut={w:.27,top:RAIL+.055}          // the opening left for the rail: half its width, its top
export function makeBayDoors(works,{M,B}){
 const {y0,y1,w}=bay.door,x=bay.x-.11,n=Math.ceil((y1-y0)/slat),steel=M(0x6d7276,.4,.7,null),rubber=M(0x121314,.9,.02,null),curtain=M(0x35322f,.46,.45,null)
 for(const z of table.lanes){
  for(const k of [-1,1])B(works,steel,x,(y0+y1)/2,z+k*(w/2-.02),.09,y1-y0,.05)
  B(works,steel,x-.02,y1-.03,z,.13,.05,w)                                        // the lintel the curtain comes down from
  // A push button for it inside, a lamp over the opening outside.
  B(works,M(0xc9cdcf,.5,.3,null),bay.x-.16,3.7,z+w/2+.12,.06,.2,.12)
 }
 // Each slat in up to three pieces: either side of the rail and over it.
 const parts=[];table.lanes.forEach((z,d)=>{for(let i=0;i<n;i++){const s=w/2-.05-cut.w;for(const k of [-1,1])parts.push({d,i,z:z+k*(cut.w+s/2),w:s,over:false});parts.push({d,i,z,w:cut.w*2+.002,over:true})}for(const k of [-1,1])parts.push({d,i:-1,z:z+k*(w/4+cut.w/2-.025),w:w/2-.05-cut.w,foot:true})})
 const g=new T.BoxGeometry(1,1,1),mesh=new T.InstancedMesh(g,curtain,parts.length),feet=new T.InstancedMesh(g,rubber,parts.length);for(const o of [mesh,feet]){o.castShadow=o.receiveShadow=true;o.userData.keep=true;o.frustumCulled=false;works.add(o)}
 const m=new T.Matrix4(),none=new T.Matrix4().makeScale(0,0,0),seen=table.lanes.map(()=>-1)
 function update(s){
  if(s.doors.every((q,i)=>q.open===seen[i]))return
  s.doors.forEach((q,i)=>seen[i]=q.open)
  parts.forEach((p,k)=>{
   const up=seen[p.d]*(y1-y0),lo=y0+up+p.i*slat,bottom=p.over?Math.max(lo,y0+up,Math.min(cut.top+up,y1)):lo,hi=Math.min(y1,lo+slat-.006)
   if(p.foot){const y=y0+up-.012;feet.setMatrixAt(k,y<y1?m.makeScale(.05,.05,p.w).setPosition(x+.004,y+.025,p.z):none);mesh.setMatrixAt(k,none);return}
   feet.setMatrixAt(k,none);mesh.setMatrixAt(k,hi-bottom>.004?m.makeScale(p.i%2?.022:.018,hi-bottom,p.w).setPosition(x,(hi+bottom)/2,p.z):none)
  })
  mesh.instanceMatrix.needsUpdate=feet.instanceMatrix.needsUpdate=true
 }
 return {update}
}
