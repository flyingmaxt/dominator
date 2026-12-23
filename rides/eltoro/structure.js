// El Toro's wooden structure, timber by timber: 436 bents where the laser scan
// has them, each with two posts, cross timbers every 2.5 m, bracing and the
// stepped braces beside it, tied together along the track; and the track on
// top: glued-up rails with a steel strap, ledgers, plank walkways with cleats,
// stairs up the lift and handrails either side.
//
// The bents' places, widths, levels and braces are measured (timber.js). The
// pattern of the diagonals and the sizes of the timbers are read off the
// player's front-row videos. DOM-free: boards() only does arithmetic.
import {frame,ground,L,wrap,rail,sAt,liftFoot,crestS,RAIL} from './track.js'
import {bents} from './timber.js'

export const deep=.3                  // of the rails, plank on plank
export const walkTop=-.2,ledgerTop=-.3
const gap=(a,b)=>{const d=Math.abs(wrap(a)-wrap(b));return Math.min(d,L-d)}
// Inside the station and on the switch the track lies on their own floors.
export const house=[sAt(-16.6),sAt(13.4)]
const inHouse=(x,z,y,r=0)=>x>-16.7-r&&x<14.4+r&&z>-3.5-r&&z<6.1+r&&y<11.5
// ---- Where trains and people on the walkways are: nothing may stand there.
const cell=3,hash=new Map(),lap=[]
for(let i=0;i<L*2;i++){
 const s=i/2,{p,t,u}=frame(s),b=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]],o={s,p,t,u,b};lap.push(o)
 const k=Math.floor(p[0]/cell)+','+Math.floor(p[2]/cell);if(!hash.has(k))hash.set(k,[]);hash.get(k).push(o)
}
export const trackNear=(x,z)=>{const i=Math.floor(x/cell),j=Math.floor(z/cell),o=[];for(let a=-1;a<2;a++)for(let c=-1;c<2;c++){const q=hash.get((i+a)+','+(j+c));if(q)o.push(...q)}return o}
// How a point lies to the nearest track: true where a train or a rider's arm
// could be. own: the place its timber belongs to, whose floor counts too.
export function inTheWay(x,y,z,own=null,side=1.32,over=2.75){
 for(const o of trackNear(x,z)){
  const dx=x-o.p[0],dy=y-o.p[1],dz=z-o.p[2],a=dx*o.t[0]+dy*o.t[1]+dz*o.t[2];if(Math.abs(a)>.3)continue
  const b=dx*o.b[0]+dy*o.b[1]+dz*o.b[2],n=dx*o.u[0]+dy*o.u[1]+dz*o.u[2],mine=own!==null&&gap(own,o.s)<9
  if(Math.abs(b)<(mine?1.1:side)&&n>(mine?-.02:-.62)&&n<over)return true
 }
 return false
}
// ---- One bent: its line across the track and what its posts reach.
export const bentAt=k=>{
 const s=bents.s[k],{p,t,u}=frame(s),l=Math.hypot(t[0],t[2]),h=[-t[2]/l,t[0]/l],b=[t[1]*u[2]-t[2]*u[1],t[2]*u[0]-t[0]*u[2],t[0]*u[1]-t[1]*u[0]],flat=Math.max(.45,b[0]*h[0]+b[2]*h[1])
 const place=lat=>[p[0]+h[0]*lat,p[2]+h[1]*lat],left=bents.left[k],right=bents.right[k]
 // The ledger's underside where the posts meet it, on the banked track.
 const top=lat=>p[1]+b[1]*(lat/flat)+u[1]*(ledgerTop-.29)
 return {k,s,p,t,u,b,h,flat,left,right,place,top,level:bents.level[k],brace:[bents.braceL[k],bents.braceR[k]]}
}
const steps=[3.05,2.25,2.2]
// The columns of a bent from the outside left to the outside right, each with
// its foot and its top.
export function columns(q){
 const out=[],col=(lat,top)=>{const [x,z]=q.place(lat);return {lat,x,z,y0:ground(x,z)-.12,y1:top}}
 const main=[col(q.left,q.top(q.left)),col(q.right,q.top(q.right))]
 for(const [i,sg] of [[0,-1],[1,1]]){
  let lat=i?q.right:q.left,n=q.brace[i];const list=[]
  for(let j=0;j<3&&n>=2;j++,n-=4){lat+=sg*steps[j];list.push({...col(lat,q.level+(n-1)*2.5+.12),n})}
  out[i]=list
 }
 return [...out[0].reverse(),main[0],main[1],...out[1]].map((c,i,a)=>({...c,main:c===main[0]||c===main[1],inner:i>=out[0].length+1}))
}
// Every timber of the structure under the track: [ax,ay,az, bx,by,bz, width,
// depth, kind]. kinds: 0 post, 1 cross timber, 2 brace, 3 tie along the track,
// 4 long brace, 5 footing.
export function boards(){
 const out=[],n=bents.s.length
 // Cut away what would be in a train's way, or in the station.
 const add=(a,b,w,d,kind,own)=>{
  const l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);if(l<.15)return
  const m=Math.max(2,Math.ceil(l/.45)),ok=[];let bad=0
  for(let i=0;i<=m;i++){const f=i/m,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,z=a[2]+(b[2]-a[2])*f,no=inHouse(x,z,y)||inTheWay(x,y,z,own);ok.push(!no);bad+=no}
  if(!bad){out.push([...a,...b,w,d,kind]);return}
  if(kind===2||kind===4)return                    // a brace is left out whole
  let i=0;while(i<=m){if(!ok[i]){i++;continue}let j=i;while(j<m&&ok[j+1])j++;if((j-i)/m*l>.5){const f=i/m,g=j/m;out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f,a[0]+(b[0]-a[0])*g,a[1]+(b[1]-a[1])*g,a[2]+(b[2]-a[2])*g,w,d,kind])}i=j+1}
 }
 const all=Array.from({length:n},(_,k)=>{const q=bentAt(k),skip=q.s>house[0]-.3&&q.s<house[1]+.3;return skip?null:{q,cols:columns(q)}})
 all.forEach((A,k)=>{
  if(!A)return
  const {q,cols}=A,hx=q.h[0],hz=q.h[1],tall=q.p[1]-ground(q.p[0],q.p[2])
  // Posts, on footings.
  for(const c of cols){const w=tall>18?.19:.15;add([c.x,c.y0,c.z],[c.x,c.y1,c.z],w,w,0,q.s);const y=c.y0+.12;if(!inHouse(c.x,c.z,y))out.push([c.x,y-.4,c.z,c.x,y+.1,c.z,.42,.42,5])}
  // Cross timbers on every level the columns either side of a bay reach, and
  // a brace in each bay.
  const lv=[];for(let y=q.level;y<Math.max(...cols.map(c=>c.y1))-.35;y+=2.5)lv.push(y)
  lv.forEach((y,j)=>{
   const on=cols.filter(c=>c.y1>y-.05&&c.y0<y-.3);if(on.length>1){const a=on[0],b=on.at(-1),e=.16;add([a.x-hx*e,y,a.z-hz*e],[b.x+hx*e,y,b.z+hz*e],.06,.24,1,q.s)}
   for(let i=1;i<cols.length;i++){
    const a=cols[i-1],b=cols[i],y0=j?y-2.5:Math.max(a.y0,b.y0)+.3,m=a.main&&b.main;if(a.y1<y-.05||b.y1<y-.05||y-y0<1)continue
    // The main bay is braced one way and the other in turn; the outer bays
    // lean in to the track.
    const f=m?(j+k)%2:b.inner?1:0;if(m&&tall<5&&k%2)continue
    add(...(f?[[a.x,y,a.z],[b.x,y0,b.z]]:[[a.x,y0,a.z],[b.x,y,b.z]]),.05,.19,2,q.s)
   }
  })
  // From the top of each outer column up to the next one in.
  cols.forEach((c,i)=>{if(c.main)return;const to=cols[c.lat<0?i+1:i-1];if(!to)return;const y=Math.min(to.y1-.1,c.y1+2.05);add([c.x,c.y1-.1,c.z],[to.x,y,to.z],.06,.24,2,q.s)})
  // The last bay up to the ledger.
  {const a=cols.find(c=>c.main),b=cols.findLast(c=>c.main),y=lv.length?lv.at(-1):a.y0+.3,g=Math.min(a.y1,b.y1);if(g-y>.9)add(...(k%2?[[a.x,y,a.z],[b.x,g-.1,b.z]]:[[a.x,g-.1,a.z],[b.x,y,b.z]]),.05,.19,2,q.s)}
  // ---- Ties along the track to the next bent, on every column line.
  const N=all[(k+1)%n];if(!N||gap(N.q.s,q.s)>6)return
  const line=(c,i)=>{const m=cols.filter(o=>o.main),nm=N.cols.filter(o=>o.main);if(c.main)return nm[m.indexOf(c)];const side=c.lat<m[0].lat?'l':'r',mine=cols.filter(o=>!o.main&&(side==='l'?o.lat<m[0].lat:o.lat>m[1].lat)),his=N.cols.filter(o=>!o.main&&(side==='l'?o.lat<nm[0].lat:o.lat>nm[1].lat));if(side==='l'){mine.reverse();his.reverse()}return his[mine.indexOf(c)]}
  for(const c of cols){
   const d=line(c);if(!d)continue
   lv.forEach((y,j)=>{
    const y1=N.q.level+Math.round((y-N.q.level)/2.5)*2.5;if(c.y1<y||d.y1<y1||d.y0>y1-.2||c.y0>y-.2)return
    const out=Math.sign(c.lat)*.1;add([c.x+hx*out,y,c.z+hz*out],[d.x+N.q.h[0]*out,y1,d.z+N.q.h[1]*out],.06,.2,3,q.s)
    // Long braces: a rising pair in every fourth and fifth bay.
    const w=(k+3*j)%8;if(w<2&&j&&(c.main||tall>12)){const lo=y-2.5,lo1=y1-2.5;if(lo>c.y0&&lo1>d.y0)add(...(w?[[c.x,y,c.z],[d.x,lo1,d.z]]:[[c.x,lo,c.z],[d.x,y1,d.z]]),.05,.17,4,q.s)}
   })
  }
 })
 return out
}
