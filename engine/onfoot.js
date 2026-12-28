// The player on foot: one step at a time over rectangles in plan that touch
// where one leads to the next, each already leaving room for the walker's
// shoulders. DOM-free.
// areas(s): the rectangles {x0,x1,z0,z1,no}; no: why it is closed right now.
// solids(s,me): what stands in the way {x,z,hx,hz}: half its size.
// level(x,z): the floor's height. wall(ax,az,bx,bz): true if a wall is between.
const within=(a,x,z)=>x>=a.x0-1e-9&&x<=a.x1+1e-9&&z>=a.z0-1e-9&&z<=a.z1+1e-9
export const box=(x0,x1,z0,z1,o={})=>({x0,x1,z0,z1,...o})
export function onFoot({areas,level,solids=()=>[],wall=()=>false,body=.19,start=0}){
 const deepIn=(list,x,z)=>list.reduce((d,c)=>Math.max(d,Math.min(c.hx+body-Math.abs(x-c.x),c.hz+body-Math.abs(z-c.z))),0)
 const footing=(s,x,z)=>areas(s).some(a=>within(a,x,z))?level(x,z):null
 // One step of dx, dz for me {x,z,y}: straight on, sliding along whatever is
 // in the way, or past it when the way is within reach. Returns why not, if a
 // closed area is what stopped it.
 function step(s,me,dx,dz,others=[]){
  const list=areas(s),y=me.y??start,here=list.filter(a=>within(a,me.x,me.z)),inside=here.length>0&&here.every(a=>a.no),things=solids(s,me),deep=deepIn(things,me.x,me.z)
  let why=null
  const floor=(x,z)=>{
   const c=deepIn(things,x,z);if(c>1e-9&&c>=deep||wall(me.x,me.z,x,z))return null
   const hits=list.filter(a=>within(a,x,z));if(!hits.some(a=>!a.no||inside)){why??=hits.find(a=>a.no)?.no??null;return null}
   const h=level(x,z);return Math.abs(h-y)<.5?h:null
  }
  const to=(x,z)=>{const h=floor(x,z);if(h==null)return false;me.x=x;me.z=z;me.y=h;return true}
  const len=Math.hypot(dx,dz);if(!len)return null
  for(const p of others){
   const rx=me.x+dx-p.x,rz=me.z+dz-p.z,d=Math.hypot(rx,rz)
   if(d>=.46||Math.abs((p.y??start)-y)>1||rx*dx+rz*dz>0&&d>Math.hypot(me.x-p.x,me.z-p.z))continue
   const k=d>.01?.46/d:1,sx=p.x+rx*k-me.x,sz=p.z+rz*k-me.z,q=Math.min(1,len*1.2/(Math.hypot(sx,sz)||1));let tx=sx*q,tz=sz*q
   if(Math.hypot(tx,tz)<len*.15){tx=-dz;tz=dx}
   to(me.x+tx,me.z+tz)||to(me.x+dz,me.z-dx);return null
  }
  if(to(me.x+dx,me.z+dz))return null
  const first=why
  for(const [ax,az] of Math.abs(dx)>Math.abs(dz)?[[dx,0],[0,dz]]:[[0,dz],[dx,0]])if(Math.hypot(ax,az)>.4*len&&to(me.x+ax,me.z+az))return null
  const ux=dx/len,uz=dz/len
  for(let k=.05;k<.61;k+=.05)for(const d of [1,-1]){
   const nx=-uz*d,nz=ux*d;if(floor(me.x+nx*k,me.z+nz*k)==null||floor(me.x+nx*k+ux*.12,me.z+nz*k+uz*.12)==null)continue
   const q=Math.min(k,len);if(to(me.x+nx*q,me.z+nz*q))return null
  }
  for(const [ax,az] of [[dx,0],[0,dz]])if((ax||az)&&to(me.x+ax,me.z+az))return first
  return first??why
 }
 return {step,footing}
}
