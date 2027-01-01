// Ka's track as one closed curve, laid out from the measured shape in
// survey.js: tables of the rails' middle, the direction and the way up every
// quarter of a meter. The lap runs through the right station; the left one is
// its mirror image across the launch's own plane (z 0). DOM-free.
import {heart,up,land} from './survey.js'
const N=heart.length
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const along=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],unit=a=>{const l=Math.hypot(...a);return [a[0]/l,a[1]/l,a[2]/l]}
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
// The four weights of a uniform cubic B-spline, by how far (0-1) into a span.
const curve=(points,u)=>{
 const a=((u%N)+N)%N,j=Math.floor(a),w=a-j,q=[0,0,0]
 const b=[(1-w)**3/6,(3*w**3-6*w*w+4)/6,(-3*w**3+3*w*w+3*w+1)/6,w**3/6]
 for(let i=0;i<4;i++){const p=points[(j+i-1+N)%N];q[0]+=b[i]*p[0];q[1]+=b[i]*p[1];q[2]+=b[i]*p[2]}
 return q
}
const fine=N*12
const raw=Array.from({length:fine},(_,i)=>({r:curve(heart,i/12),u:curve(up,i/12)}))
raw.forEach((q,i)=>{const t=unit(sub(raw[(i+1)%fine].r,raw[(i+fine-1)%fine].r));q.up=unit(along(q.u,t,-dot(q.u,t)))})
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
// Where the two station tracks run apart, between the two switches.
export const forkEnd=(()=>{let i=0;while(P[i][0]<24)i++;return i*step})()
// The track's frame at s: middle between the rails, direction, up; side -1
// for the left station.
export function frame(s,side=1){
 s=wrap(s)
 const x=s/step,i=Math.min(M-1,Math.floor(x)),k=(i+1)%M,w=x-i,w2=w*w,w3=w2*w
 const a=2*w3-3*w2+1,b=(w3-2*w2+w)*step,c=3*w2-2*w3,e=(w3-w2)*step,p=[0,0,0],t=[0,0,0],u=[0,0,0]
 for(let n=0;n<3;n++){p[n]=a*P[i][n]+b*T[i][n]+c*P[k][n]+e*T[k][n];t[n]=T[i][n]*(1-w)+T[k][n]*w;u[n]=U[i][n]*(1-w)+U[k][n]*w}
 const d=unit(t),q=unit(along(u,d,-dot(u,d)))
 if(side<0&&s<forkEnd){p[2]=-p[2];d[2]=-d[2];q[2]=-q[2]}
 return {p,t:d,u:q}
}
// Height of the riders' and the train's mass, a little over the rails, how
// steeply it climbs per meter of rail, and the track's own curvature (1/m).
export const mass=.75
const high=P.map((p,i)=>p[1]+U[i][1]*mass)
const mix=(g,s)=>{const x=wrap(s)/step-.5+M,i=Math.floor(x),w=x-i;return g(i)*(1-w)+g(i+1)*w}
export const rise=s=>mix(n=>(high[(n+1)%M]-high[n%M])/step,s)
const bend=T.map((t,i)=>{const a=T[(i+M-2)%M],b=T[(i+2)%M];return along(sub(b,a),[0,0,0],0).map(v=>v/(4*step))})
// What presses the train on its rails at speed v, in m/s²: its own weight and
// what the curve adds, across the track.
export function press(s,v){
 const i=Math.round(wrap(s)/step)%M,k=bend[i],t=T[i],f=[k[0]*v*v,k[1]*v*v+9.81,k[2]*v*v],d=dot(f,t)
 return Math.hypot(f[0]-d*t[0],f[1]-d*t[1],f[2]-d*t[2])
}
// What a rider on that place feels, in g, along the track, up from it and to
// the right: at speed v, gaining a m/s² from what drives or brakes the train
// and from the slope.
export function felt(s,v,a=0){
 const i=Math.round(wrap(s)/step)%M,k=bend[i],{t,u}=frame(s),f=[0,1,2].map(j=>(k[j]*v*v+t[j]*a+(j===1?9.81:0))/9.81),b=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]]
 return [dot(f,t),dot(f,u),dot(f,b)]
}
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
