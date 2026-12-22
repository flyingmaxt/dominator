// Finds places for the course's supports and writes supports.js.
//   node tools/iron-course/supports.mjs
import * as t from '../../rides/iron-menace/track.js'
import fs from 'node:fs'
const D=new URL('./',import.meta.url).pathname,R=D+'../../rides/iron-menace/'
const X0=-130,Y0=-2,Z0=-60,h=.4,nx=680,ny=150,nz=300,env=new Uint8Array(nx*ny*nz),str=new Int16Array(nx*ny*nz)
const cell=(x,y,z)=>{const i=Math.round((x-X0)/h),j=Math.round((y-Y0)/h),k=Math.round((z-Z0)/h);return i<0||j<0||k<0||i>=nx||j>=ny||k>=nz?-1:(i*ny+j)*nz+k}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const HW=2.9,TOP=3.2
for(let s=0;s<t.L;s+=.3){const f=t.frame(s),b=cross(f.t,f.u);const put=(g,n,z,v)=>{const c=cell(f.p[0]+f.u[0]*n+b[0]*z,f.p[1]+f.u[1]*n+b[1]*z,f.p[2]+f.u[2]*n+b[2]*z);if(c>=0)g[c]=v}
 for(let n=-.5;n<=TOP+.3;n+=.3)for(let z=-HW-.3;z<=HW+.31;z+=.3)put(env,n,z,1)
 for(let n=-1.5;n<=.2;n+=.3)for(let z=-1.2;z<=1.21;z+=.3)put(str,n,z,Math.round(s)+1)}
// Boxes legs keep out of, and ground feet keep off.
const boxes=[[-7,15.6,-9.6,18.7,6.6],[-50,-6,-18.5,-4.3,3.6],[-70.5,-5,-4.6,4.8,8.5],[-15.6,-6,-4.6,18.6,4.2]]
const noFeet=[...boxes.map(b=>b.slice(0,4)),[10.9,14.8,5,26],[-60.5,-33.5,-18.5,-4.2],[92.3,103.6,-5.5,7.3],[60,127,8,12]]
const rl=JSON.parse(fs.readFileSync(D+'near.json'))
const nearRail=(x,z)=>rl.rail.some(([a,b])=>Math.hypot(a-x,b-z)<2)
const inB=(x,z,m)=>rl.b.some(([f])=>{let c=false;for(let i=0,j=f.length-1;i<f.length;j=i++){const [a,b]=f[i],[p,q]=f[j];const u=Math.max(0,Math.min(1,((x-a)*(p-a)+(z-b)*(q-b))/((p-a)**2+(q-b)**2)));if(Math.hypot(a+(p-a)*u-x,b+(q-b)*u-z)<m)return true;if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c})
const placed=[] // [a,b,r,site]
const skip={};const segd=(p1,q1,p2,q2)=>{ // distance between segments
 const s=(a,b)=>a.map((x,i)=>x-b[i]),d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],c01=x=>Math.max(0,Math.min(1,x))
 const d1=s(q1,p1),d2=s(q2,p2),r=s(p1,p2),a=d(d1,d1),e=d(d2,d2),f=d(d2,r),c=d(d1,r),b=d(d1,d2),den=a*e-b*b
 let u=den>1e-9?c01((b*f-c*e)/den):0,v=(b*u+f)/e;if(v<0){v=0;u=c01(-c/a)}else if(v>1){v=1;u=c01((b-c)/a)}
 return Math.hypot(...p1.map((x,i)=>x+d1[i]*u-p2[i]-d2[i]*v))
}
const add=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k),len=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
// The lift and its stairs.
const liftY=x=>{if(x<t.liftFoot-1||x>t.at(t.lipS).x+1.5)return null;let y=t.at(t.sAt(x)).y;return y}
function clear(a,b,site,r,why){
 const l=len(a,b),n=Math.ceil(l/.3)
 for(let i=0;i<=n;i++){
  const q=a.map((x,k)=>x+(b[k]-x)*i/n),c=cell(...q)
  if(c>=0){if(env[c])return why&&(why.v='env '+q.map(x=>x.toFixed(1))),false;const o=str[c];if(o&&Math.abs(o-1-site)>7)return why&&(why.v='track '+(o-1)),false}
  for(const [x0,x1,z0,z1,top] of boxes)if(site>200&&q[0]>x0&&q[0]<x1&&q[2]>z0&&q[2]<z1&&q[1]<top)return false
  if(site>200&&q[1]<5&&inB(q[0],q[2],.5))return false
  const y=site>200?liftY(q[0]):null;if(y!=null&&Math.abs(q[2])<4&&q[1]>y-2.4&&q[1]<y+3.6)return false
 }
 for(const [p,q,r2,s2] of placed)if(s2!==site&&segd(a,b,p,q)<r+r2+.25)return false
 return true
}
const footOK=(x,z,site)=>!nearRail(x,z)&&!inB(x,z,1)&&!noFeet.some(b=>x>b[0]-.5&&x<b[1]+.5&&z>b[2]-.5&&z<b[3]+.5)&&!placed.some(([p,q,r,s2])=>s2!==site&&Math.hypot(q[0]-x,q[2]-z)<2.2)
const thick=y=>y<7?.41:y<14?.51:y<24?.61:.71
// The lift's own legs as trackwork builds them.
export const lift=JSON.parse(fs.readFileSync(D+'lift.json'))
for(const [x,far,near,r,x1] of lift){const q=t.at(t.sAt(x)),n=[-Math.sin(q.a),Math.cos(q.a)],top=[q.x-n[0]*1.02,q.y-n[1]*1.02]
 for(const [side,foot] of [[-1,far],[1,near]]){const a=[top[0],top[1]-.25,side*.5],b=[top[0]+x1,.2,side*foot],why={};if(!clear(a,b,t.sAt(x)+4,r,why))console.log('LIFT LEG HITS',x,side,why.v,(why.d||0));placed.push([a,b,r,t.sAt(x)+4])}
 if(process.argv[2]==='lift')for(const side of [-1,1]){const ok=[];for(let z=1.2;z<11;z+=.3)for(const dx of [0]){const a=[top[0],top[1]-.25,side*.5],b=[top[0]+dx,.2,side*z];if(clear(a,b,t.sAt(x)+4,r))ok.push(z.toFixed(1))}console.log(x,side,ok.join(' '))}
}
if(process.argv[2]==='lift')process.exit()
const out=[]
function best(site){
 const f=t.frame(site),b=cross(f.t,f.u),A=add(f.p,f.u,-1.02),H=A[1],r=thick(H)/2,down=f.u[1]
 const nodes=[{n:[A],arm:[]}]
 // Over the top the arms reach out past the cars before the legs go down.
 if(down<.45){
  const K=k=>add(add(A,b,k*(HW+.75)),f.u,-.45)
  nodes.push({n:[K(1),K(-1)],arm:[[add(A,f.u,-.3),K(1)],[add(A,f.u,-.3),K(-1)]],c:6})
  for(const k of [1,-1])nodes.push({n:[K(k)],arm:[[add(A,f.u,-.3),K(k)]],c:4})
 }
 let win=null
 for(const nd of nodes){
  if(!nd.arm.every(([p,q])=>clear(p,q,site,.3)))continue
  const legs=nd.n.map(N=>{
   const l=[];for(const rho of [0,.08,.16,.26,.38,.5,.64])for(let k=0;k<(rho?20:1);k++){
    const a=k/20*2*Math.PI,x=N[0]+Math.cos(a)*rho*N[1],z=N[2]+Math.sin(a)*rho*N[1],F=[x,.3,z]
    if(!footOK(x,z,site)||!clear(N,F,site,r))continue
    l.push({N,F,rho,dx:Math.cos(a)*rho,dz:Math.sin(a)*rho})
   }
   return l
  })
  const consider=(set,extra)=>{
   // Balance: the feet's middle near under the track; spread across it.
   const cx=set.reduce((n,l)=>n+l.F[0],0)/set.length-A[0],cz=set.reduce((n,l)=>n+l.F[2],0)/set.length-A[2],off=Math.hypot(cx,cz)/H
   let c=extra+(nd.c||0)*.05+off*2.2+set.reduce((n,l)=>n+l.rho*l.rho*2+.25,0)
   if(set.length>1){const sp=len(set[0].F,set[1].F)/H;c+=Math.max(0,.34-sp)*4+Math.max(0,sp-.7)*1.5
    // Legs of a pair splay across the track rather than along it.
    const d=[set[0].F[0]-set[1].F[0],set[0].F[2]-set[1].F[2]],hx=Math.hypot(f.t[0],f.t[2]),al=Math.abs(d[0]*f.t[0]+d[1]*f.t[2])/(Math.hypot(...d)*Math.max(hx,.3));c+=al*.35*hx}
   if(!win||c<win.c)win={c,site,A,H,arm:nd.arm,legs:set.map(l=>[l.N,l.F]),r,up:down}
  }
  if(nd.n.length===2){for(const p of legs[0])for(const q of legs[1])consider([p,q],0)}
  else{
   for(const p of legs[0])if(H<9)consider([p],.12+p.rho*3+(H>4?Math.max(0,.75-down)*1.6:0))
   for(let i=0;i<legs[0].length;i++)for(let j=i+1;j<legs[0].length;j++)consider([legs[0][i],legs[0][j]],0)
  }
 }
 return win
}
const nominal=[];for(let s=197;s<t.L-3;){nominal.push(s);const y=t.frame(s).p[1];s+=y<8?9.5:y<20?11:12.5}
for(const s0 of nominal){
 let w=null;for(const d of [0,1,-1,2,-2,3,-3,4,-4]){const x=best(s0+d);if(x&&(!w||x.c+.06*Math.abs(d)<w.c)){w=x;w.c+=.06*Math.abs(d)}}
 if(!w){console.log('NONE at',s0,t.frame(s0).p.map(x=>x.toFixed(1)).join(','),'up',t.frame(s0).u[1].toFixed(2));continue}
 for(const [a,b] of w.legs)placed.push([a,b,w.r,w.site]);for(const [a,b] of w.arm)placed.push([a,b,.25,w.site])
 out.push(w)
}
// Tall pairs are tied across, where the course leaves room.
for(const w of out){
 w.ties=[];if(w.legs.length<2||w.H<13)continue
 for(const f of w.H>27?[.3,.62]:[.48]){const q=w.legs.map(([a,b])=>a.map((x,i)=>b[i]+(x-b[i])*f));if(len(q[0],q[1])>1&&clear(q[0],q[1],w.site,.18))w.ties.push(q)}
}
for(const w of out)console.log(w.site.toFixed(0),'h',w.H.toFixed(1),'up',w.up.toFixed(2),'cost',w.c.toFixed(2),'arms',w.arm.length,'ties',w.ties.length,'feet',w.legs.map(l=>l[1][0].toFixed(0)+','+l[1][2].toFixed(0)).join(' '))
const n2=v=>{const s=v.toFixed(2).replace(/\.?0+$/,'');return s==='-0'?'0':s.replace(/^(-?)0\./,'$1.')},P=q=>q.map(n2).join(',')
const rows=out.map(w=>` {s:${Math.round(w.site)},d:${n2(w.r*2)},legs:[${w.legs.map(([a,b])=>'['+P(a)+','+P([b[0],b[2]])+']').join(',')}]${w.arm.length?',arms:['+w.arm.map(([a,b])=>'['+P(a)+','+P(b)+']').join(',')+']':''}${w.ties.length?',ties:['+w.ties.map(([a,b])=>'['+P(a)+','+P(b)+']').join(',')+']':''}}`)
fs.writeFileSync(R+'supports.js',`// Where the course's supports stand: round columns from the box spine down to
// concrete footings. Found by a search, not surveyed: singles under the low
// level track, pairs splayed across it where it is high or banked, arms out
// past the cars where the train hangs below the track, each one kept clear of
// every train on the circuit (2.9 m either side, 3.2 m over the rails), the
// lift, the station and the paths. iron-menace-tests.mjs checks that again.
//  s: place along the track; d: diameter; legs: [x,y,z of the top, x,z of the
//  foot]; arms and ties: [x,y,z, x,y,z].
export const supports=[
${rows.join(',\n')}
]
`)
console.log(out.length,'supports',fs.statSync(R+'supports.js').size,'bytes')
