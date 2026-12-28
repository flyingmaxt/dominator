// Fences round a ride, the gates in them and what stands on the ground, for any
// ride: where each gate, its hinge, its lock and whoever is at it stand, the
// fence's pieces between the gates, and how deep somebody stands in anything
// out there. DOM-free. gates.js opens and locks them, gateworks.js builds them.
const {hypot,min,max,floor,cos,sin,PI}=Math
export const heights={mesh:1.86,stockade:1.95,cedar:1.95,picket:1.04}
// ---- Gates. at: middle of the opening; turn: which way the closed leaf runs
// from its hinge (0 along +x); w; opens: to the closed side (in) or away from
// it; y: the floor there;
// lock: 'prosafe' takes a trapped key and keeps it while the gate is open;
// 'guard' a bolt with a key switch that lets go only while trains cannot be
// sent; 'padlock' and 'door' for the keys on the ring. inside: a point on the
// side that is kept closed. both: a chain that is reached from either side.
export const gate=(id,name,lock,o)=>({id,name,lock,y:0,w:1.1,opens:'in',leaves:1,...o})
export function setGates(fences,gates){
 // Those in a fence stand square in it.
 for(const g of gates)if(g.fence){
  const l=fences[g.fence].pts;let best=null
  for(let i=1;i<l.length;i++){const [ax,az]=l[i-1],[bx,bz]=l[i],n=hypot(bx-ax,bz-az),z=g.at[1],u=z==null?(g.at[0]-ax)/(bx-ax):((g.at[0]-ax)*(bx-ax)+(z-az)*(bz-az))/n/n;if(!(u>=0&&u<=1))continue
   const x=ax+(bx-ax)*u,q=az+(bz-az)*u,d=z==null?0:hypot(x-g.at[0],q-z);if(!best||d<best.d)best={d,x,z:q,i,u,l:n,a:Math.atan2(bz-az,bx-ax)}}
  g.at=[best.x,best.z];g.seg=best.i;g.u=best.u;g.span=[best.u-g.w/2/best.l,best.u+g.w/2/best.l]
  const near=(a,b)=>Math.cos(a-b)>0;g.turn=near(-g.turn,best.a)?-best.a:-best.a+PI
  if(g.from==='inside')g.inside=[best.x,best.z+1.2]
 }
 // ax: the way from the hinge to the latch, in plan.
 for(const g of gates){g.ax=[cos(g.turn),-sin(g.turn)];g.hinge=[g.at[0]-g.ax[0]*g.w/2,g.at[1]-g.ax[1]*g.w/2];g.latch=[g.at[0]+g.ax[0]*g.w/2,g.at[1]+g.ax[1]*g.w/2]
  // Across the opening, towards the inside.
  const n=[-g.ax[1],g.ax[0]],k=(g.inside[0]-g.at[0])*n[0]+(g.inside[1]-g.at[1])*n[1]<0?-1:1;g.in=[n[0]*k,n[1]*k]
  g.swing=1.58;{const a=g.turn+g.swing,k=(cos(a)*g.in[0]-sin(a)*g.in[1])*(g.opens==='in'?1:-1);if(k<0)g.swing=-g.swing}
  // Where the lock is and where somebody at it stands.
  const out=g.from==='inside'?1:-1,m=g.leaves>1?g.at:g.latch,b=g.leaves>1?0:.06
  g.lockAt={x:m[0]-g.ax[0]*b+g.in[0]*out*.07,y:g.y+1.04,z:m[1]-g.ax[1]*b+g.in[1]*out*.07}
  g.stand={x:m[0]-g.ax[0]*.3+g.in[0]*out*.57,y:g.y,z:m[1]-g.ax[1]*.3+g.in[1]*out*.57,heading:Math.atan2(-g.in[0]*out,-g.in[1]*out)}}
 return gates
}
export const sideOf=(g,x,z)=>(x-g.at[0])*g.in[0]+(z-g.at[1])*g.in[1]          // meters past the gate, inside is positive
// The leaves as lines on the ground, u from 0 shut to 1 open.
export function leavesOf(g,u){
 const one=(h,a,w)=>{const c=[cos(a),-sin(a)];return [h[0],h[1],h[0]+c[0]*w,h[1]+c[1]*w]}
 if(g.leaves<2)return [one(g.hinge,g.turn+g.swing*u,g.w)]
 return [one(g.hinge,g.turn+g.swing*u,g.w/2),one(g.latch,g.turn+PI-g.swing*u,g.w/2)]
}
// A fence's pieces between its gates.
export const piecesOf=(fences,gates)=>id=>{
 const l=fences[id].pts,mine=gates.filter(g=>g.fence===id),out=[];let run=[l[0]]
 for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],at=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]
  for(const g of mine.filter(g=>g.seg===i).sort((p,q)=>p.u-q.u)){run.push(at(g.span[0]));out.push(run);run=[at(g.span[1])]}
  run.push(b)}
 out.push(run);return out
}
// How far x, z is from a line [ax, az, bx, bz].
export const offLine=(x,z,[ax,az,bx,bz])=>{const dx=bx-ax,dz=bz-az,n=dx*dx+dz*dz,t=n?max(0,min(1,((x-ax)*dx+(z-az)*dz)/n)):0;return hypot(x-ax-t*dx,z-az-t*dz)}
// Whether x, z lies inside a ring of points.
export const within=(f,x,z)=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j];if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c}
// ---- What stands on the ground, as lines [ax, az, bx, bz, half thickness] and
// boxes [x0, x1, z0, z1], in cells of 2 m.
export function makeField(){
 const cell=2,grid=new Map(),key=(i,j)=>i*4096+j
 const put=(o,x0,x1,z0,z1)=>{for(let i=floor((x0-.6)/cell);i<=floor((x1+.6)/cell);i++)for(let j=floor((z0-.6)/cell);j<=floor((z1+.6)/cell);j++){const k=key(i,j);(grid.get(k)??grid.set(k,[]).get(k)).push(o)}}
 const line=(ax,az,bx,bz,r)=>put({l:[ax,az,bx,bz],r},min(ax,bx)-r,max(ax,bx)+r,min(az,bz)-r,max(az,bz)+r)
 const block=(x0,x1,z0,z1)=>put({b:[x0,x1,z0,z1]},x0,x1,z0,z1)
 // Columns up to over a head: tubes [ax,ay,az,bx,by,bz,r] whose lower end is
 // under two meters above what they stand on (floor).
 const tube=([ax,ay,az,bx,by,bz,r],ground=0)=>{const [x0,y0,z0,x1,y1,z1]=ay<by?[ax,ay,az,bx,by,bz]:[bx,by,bz,ax,ay,az],top=ground+2;if(y0>top)return;const u=y1>top?(top-y0)/(y1-y0):1;line(x0,z0,x0+(x1-x0)*u,z0+(z1-z0)*u,r)}
 // How deep somebody of half a width r stands in anything at x, z: 0 when clear.
 const deepIn=(x,z,r=.2)=>{let d=0;for(const o of grid.get(key(floor(x/cell),floor(z/cell)))??[]){if(o.l)d=max(d,o.r+r-offLine(x,z,o.l));else{const [a,b,c,e]=o.b;d=max(d,min(x-a+r,b+r-x,z-c+r,e+r-z))}}return d}
 return {line,block,tube,deepIn}
}
