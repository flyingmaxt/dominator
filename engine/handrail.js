// A hand on a stair's rail: for somebody who walks along one, which hand
// reaches it and how it holds. DOM-free but for three.js' vectors.
import * as T from 'three'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
// A rail straight in plan from one end to the other; top(u) is the height of
// its middle, u meters from the first end.
export const railFrom=(x0,z0,x1,z1,top)=>{const l=Math.hypot(x1-x0,z1-z0);return {x:x0,z:z0,ex:(x1-x0)/l,ez:(z1-z0)/l,l,top}}
// f: the figure; x, y, z: where it stands; ahead: how far in front of it the
// hand reaches. r: how thick the rails are.
export const handrails=(rails,r=.023)=>(f,x,y,z,heading,ahead)=>{
 const sc=f.root.scale,fx=Math.sin(heading),fz=Math.cos(heading),px=x+fx*ahead,pz=z+fz*ahead
 let best=null
 for(const q of rails){
  const dx=px-q.x,dz=pz-q.z,u=dx*q.ex+dz*q.ez;if(u<-.1||u>q.l+.1)continue
  const along=fx*q.ex+fz*q.ez;if(Math.abs(along)<.85)continue
  const nx=u*q.ex-dx,nz=u*q.ez-dz,left=nx*fz-nz*fx,off=Math.abs(left);if(off>.62||best&&off>=best.off)continue
  const top=q.top(u);if(Math.abs(top-1.05-y)>.55)continue
  best={off,d:left>0?1:-1,top,rise:(q.top(Math.min(q.l,u+.25))-q.top(Math.max(0,u-.25)))/.5*Math.sign(along)}
 }
 if(!best)return null
 const {off,d,top,rise}=best,n=Math.hypot(1,rise),axis=V(0,rise/n,1/n)
 return {k:d>0?'L':'R',arm:{hand:V(d*off/sc.x,(top-.005-y)/sc.y,ahead/sc.z),bar:{r,slant:.1,free:.7,scale:(sc.x+sc.y+sc.z)/3},pinky:axis.clone().negate(),palm:V(0,-axis.z,axis.y),elbow:V(d*.7,-.7,-.5),fingers:'grip'}}
}
