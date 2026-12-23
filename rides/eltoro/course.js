// El Toro's track as one closed curve, laid out from the measured shape in
// survey.js: tables of the rails, the direction and the train's own up every
// quarter of a meter. DOM-free.
import {heart,up,heartline,land} from './survey.js'
export {heartline}
const N=heart.length
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const along=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],unit=a=>{const l=Math.hypot(...a);return [a[0]/l,a[1]/l,a[2]/l]}
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// The six weights of a uniform quintic B-spline, by how far (0–1) into a span.
function weights(f){
 let n=[1]
 for(let p=1;p<=5;p++)n=Array.from({length:p+1},(_,i)=>(i?n[i-1]*(f+p-i)/p:0)+(i<p?n[i]*(i+1-f)/p:0))
 return n
}
const curve=(points,u)=>{
 const a=((u%N)+N)%N,j=Math.floor(a),w=weights(a-j),q=[0,0,0]
 for(let i=0;i<6;i++){const p=points[(j-5+i+N)%N];q[0]+=w[i]*p[0];q[1]+=w[i]*p[1];q[2]+=w[i]*p[2]}
 return q
}
const fine=N*12
const raw=Array.from({length:fine},(_,i)=>({h:curve(heart,i/12),u:curve(up,i/12)}))
raw.forEach((q,i)=>{const t=unit(sub(raw[(i+1)%fine].h,raw[(i+fine-1)%fine].h));q.up=unit(along(q.u,t,-dot(q.u,t)));q.r=along(q.h,q.up,-heartline)})
const run=[0];for(let i=0;i<fine;i++)run.push(run[i]+Math.hypot(...sub(raw[(i+1)%fine].r,raw[i].r)))
// Once round along the rails.
export const L=run[fine]
const M=Math.round(L*4),step=L/M,P=[],U=[]
for(let i=0,j=0;i<M;i++){
 const x=i*step;while(run[j+1]<x)j++
 const w=(x-run[j])/(run[j+1]-run[j]),a=raw[j],b=raw[(j+1)%fine]
 P.push(along(a.r,sub(b.r,a.r),w));U.push(along(a.up,sub(b.up,a.up),w))
}
const T=P.map((p,i)=>unit(sub(P[(i+1)%M],P[(i+M-1)%M])))
U.forEach((u,i)=>{U[i]=unit(along(u,T[i],-dot(u,T[i])))})
export const wrap=s=>((s%L)+L)%L
// The track's frame at s: middle between the rails, direction, up.
export function frame(s){
 const x=wrap(s)/step,i=Math.min(M-1,Math.floor(x)),k=(i+1)%M,w=x-i,w2=w*w,w3=w2*w
 const a=2*w3-3*w2+1,b=(w3-2*w2+w)*step,c=3*w2-2*w3,e=(w3-w2)*step,p=[0,0,0],t=[0,0,0],u=[0,0,0]
 for(let n=0;n<3;n++){p[n]=a*P[i][n]+b*T[i][n]+c*P[k][n]+e*T[k][n];t[n]=T[i][n]*(1-w)+T[k][n]*w;u[n]=U[i][n]*(1-w)+U[k][n]*w}
 const d=unit(t);return {p,t:d,u:unit(along(u,d,-dot(u,d)))}
}
// Height of the riders' own mass, a meter over the rails, and how steeply it
// climbs per meter of rail.
const mass=P.map((p,i)=>p[1]+U[i][1]*1)
export function rise(s){const x=wrap(s)/step-.5+M,i=Math.floor(x),w=x-i,g=n=>(mass[(n+1)%M]-mass[n%M])/step;return g(i)*(1-w)+g(i+1)*w}
// ---- The ground.
const bytes=(()=>{
 const code='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',s=land.data,out=new Uint8Array(land.nx*land.nz)
 let n=0,b=0,k=0
 for(const c of s){if(c==='=')break;b=b<<6|code.indexOf(c);k+=6;if(k>=8){k-=8;out[n++]=b>>k&255;b&=(1<<k)-1}}
 return out
})()
const cell=(i,j)=>land.low+land.unit*bytes[Math.max(0,Math.min(land.nz-1,j))*land.nx+Math.max(0,Math.min(land.nx-1,i))]
export const landAt=(i,j)=>cell(i,j)
export function ground(x,z){
 const a=(x-land.x0)/land.step,b=(z-land.z0)/land.step,i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j
 return (cell(i,j)*(1-u)+cell(i+1,j)*u)*(1-v)+(cell(i,j+1)*(1-u)+cell(i+1,j+1)*u)*v
}
