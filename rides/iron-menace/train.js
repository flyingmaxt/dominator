// Iron Menace's trains: three cars a train, seven across (B&M dive). The
// red seat shells, the seats, the vest restraints, the seat belts, the
// yellow wings behind each row, the beams and the chassis.
//
// Seat space: x across, y up, z forward; a car's x is seat z. Everything
// round the rider is sized from the seated figures themselves (median head
// top 1.81, chin 1.6, shoulder joints 1.45, chest front .43, thighs' top
// about 1.03) against:
//  - the factory photograph of the train without its shells (the player):
//    headrest, vest, horns, lap piece, belt, seat pan, in proportion to the
//    .62 m seat pitch;
//  - bkBCe42T1CA: the shells square from behind, in proportion to the pitch;
//  - J1QJ0syxH4E: a row in the station from the side: uprights, wings, the
//    beam end with its number and casters;
//  - ZDuOJEw0tTU, wIQmsd4EAXk: riders in the restraints.
// Depths that no picture shows square on are estimates.
import * as T from 'three'
import {sockets} from './evacgear.js'
import {makeChassis} from './chassis.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {indexed,addLevels,levelled,fuse} from '../../engine/lod.js'
import {CARS,SEATS,seatZ,CAR,P,RAIL} from './track.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t

// ---- Shapes.
const cen=r=>{const c=V();for(const p of r)c.add(V(...p));return c.divideScalar(r.length)}
// A skin through sections of the same point count, capped at both ends.
function loft(rings){
 const n=rings[0].length,pos=[],idx=[],at=i=>V(pos[3*i],pos[3*i+1],pos[3*i+2])
 const face=(tri,out)=>{const [a,b,c]=tri.map(at);if(b.clone().sub(a).cross(c.clone().sub(a)).dot(out)<0)tri.reverse();idx.push(...tri)}
 for(const r of rings)for(const p of r)pos.push(p[0],p[1],p[2])
 const h=Math.floor(rings.length/2),mid=rings[h],c0=cen(mid),axis=cen(rings[Math.min(rings.length-1,h+1)]).sub(cen(rings[Math.max(0,h-1)])),area=V()
 mid.forEach((p,j)=>area.add(V(...p).sub(c0).cross(V(...mid[(j+1)%n]).sub(c0))))
 const flip=area.dot(axis)<0
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;if(flip)idx.push(a,a+n,b,b,a+n,b+n);else idx.push(a,b,a+n,b,b+n,a+n)}
 for(const [ri,nb] of [[0,1],[rings.length-1,rings.length-2]]){
  const r=rings[ri],out=cen(r).sub(cen(rings[nb])),base=pos.length/3
  for(const p of r)pos.push(...p)
  const c=cen(r);pos.push(c.x,c.y,c.z);for(let j=0;j<n;j++)face([base+n,base+j,base+(j+1)%n],out)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
// Round off a closed polygon's corners.
const chaikin=(pts,times=2)=>{for(let k=0;k<times;k++){const o=[];pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];o.push(p.map((v,j)=>.75*v+.25*q[j]),p.map((v,j)=>.25*v+.75*q[j]))});pts=o}return pts}
// A tube along a curve with radius r(t), its ends closed.
function pipe(pts,r,seg=32,rs=10){
 const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),fr=curve.computeFrenetFrames(seg,false),rings=[]
 for(let i=0;i<=seg;i++){
  const t=i/seg,p=curve.getPointAt(t),N=fr.normals[i],B=fr.binormals[i],rad=typeof r==='function'?r(t):r,ring=[]
  for(let j=0;j<rs;j++){const a=2*pi*j/rs;ring.push([p.x+rad*(Math.cos(a)*N.x+Math.sin(a)*B.x),p.y+rad*(Math.cos(a)*N.y+Math.sin(a)*B.y),p.z+rad*(Math.cos(a)*N.z+Math.sin(a)*B.z)])}
  rings.push(ring)
 }
 return loft(rings)
}
// A surface patch: f(u,v) for u and v from 0 to 1.
function patch(f,nu,nv){
 const pos=[],idx=[]
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...f(i/nu,j/nv))
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
// One geometry out of many: [geometry, matrix].
function merged(parts){
 return mergeGeometries(parts.map(([g,m])=>{
  const q=g.index?g.toNonIndexed():g.clone()
  for(const k of Object.keys(q.attributes))if(k!=='position'&&k!=='normal')q.deleteAttribute(k)
  if(m)q.applyMatrix4(m)
  return q
 }))
}
const crisp=(g,deg=34)=>toCreasedNormals(g,deg*pi/180)
const place=(x,y,z,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz))

// ---- The red shell. Outline measured off the shell square from behind
// (1,580 px a metre by the seat pitch): .40 m across the shoulders, .16
// under the top; the hood .146 wide; the shoulder facets end at a chevron
// .46 down at the sides rising to the two holes; the panel below narrows to
// .23 with a blunt point .74 down. The hood runs down as a spine that
// tapers between the holes, a groove either side of it.
const F=.1,shellTop=1.8
const hoodW=y=>y>1.735?.073*Math.pow(Math.max(0,1-((y-1.735)/.066)**3),1/3):y>1.5?.073:mix(.018,.073,(y-1.385)/.115)
const hoodD=y=>y>1.7?.158*Math.sqrt(Math.max(.06,1-((y-1.7)/.103)**2)):y>1.5?mix(.166,.158,(y-1.5)/.2):mix(.174,.166,(y-1.385)/.115)
const facet=(u,v)=>{
 const e=v**1.1,x=mix(mix(.074,.198,u),mix(.058,.156,u),v),y=mix(mix(1.618,1.604,u),mix(1.396,1.345,u),v)-(1-v)**8*.022*u**7
 return [x,y,mix(mix(.052,.034,u),mix(.152,.113,u),e)+.009*Math.sin(pi*u)*Math.sin(pi*clamp(v*1.1))]
}
const lower=(u,v)=>{
 const a=u<.36?[mix(0,.058,u/.36),mix(1.384,1.396,u/.36),mix(.17,.152,u/.36)]:[mix(.058,.156,(u-.36)/.64),mix(1.396,1.345,(u-.36)/.64),mix(.152,.113,(u-.36)/.64)]
 const b=[.114*u,1.06+.046*u**.8,mix(.064,.036,u)]
 // Creases from the chevron down to the point and a keel on the middle.
 const ridge=.011*Math.max(0,1-Math.abs(u-.8*(1-v))/.13)*smooth(v*5)*(1-v**6),keel=.008*Math.max(0,1-u/.1)*smooth(v*3)
 return [mix(a[0],b[0],v),mix(a[1],b[1],v),mix(a[2],b[2],v**1.15)+ridge+keel]
}
function shellGeometry(){
 const parts=[],out=([x,y,d],s)=>[s*x,y,F-d]
 for(const s of [-1,1]){
  const add=(f,nu,nv)=>parts.push([patch((u,v)=>out(f(u,v),s),nu,nv)])
  // Hood: over the top and down the back, then its side walls forward
  // round the headrest.
  const hy=v=>v<.35?shellTop-.001-.099*(v/.35)**2:mix(1.7,1.385,(v-.35)/.65)
  add((u,v)=>{const y=hy(v),w=hoodW(y),d=hoodD(y);return [w*u,y,d-d*.2*u**2.4+.005*Math.max(0,1-u*5)]},9,30)
  add((u,v)=>{const y=hy(v),w=hoodW(y),d=hoodD(y)*.8;return [w+.004*Math.sin(pi*u*.5),y,mix(d,mix(.03,-.058,smooth((y-1.6)/.07)),u)]},5,30)
  add(facet,10,14)
  add((u,v)=>{const p=facet(u,0);return [p[0],p[1]+.006*Math.sin(pi*v*.5),mix(p[2],-.035,v)]},10,4)       // shoulder tops
  add((u,v)=>{const p=facet(1,v);return [p[0]+.012*Math.sin(pi*u*.5),p[1],mix(p[2],-.05,u)]},4,14)      // sides
  add((u,v)=>{const p=facet(0,v);return [p[0],p[1],mix(p[2],.1,u)]},2,14)                               // the groove's outer wall
  add((u,v)=>{const y=mix(1.5,1.387,v);return [mix(hoodW(y),.066,u),y,.108]},2,6)                       // and its floor
  add(lower,18,16)
  add((u,v)=>{const p=lower(1,v);return [p[0]+.01*Math.sin(pi*u*.5),p[1],mix(p[2],mix(-.045,0,v),u)]},4,12)
  add((u,v)=>{const p=lower(u,1);return [p[0],p[1],mix(p[2],0,v)]},10,2)
 }
 return crisp(merged(parts),30)
}

// ---- The seat: one black moulding. A narrow contoured back whose side
// bolsters come forward at the hips, a tall flat-faced headrest, a bowl of
// a pan with raised sides, and the wide lip under the knees whose ends
// sweep up and forward.
function seatBack(){
 // y, half width, front z, thickness, how far the bolsters stand forward:
 // deep beside the ribs, a waist, then flaring out into the pan's sides.
 const rows=[[.84,.252,.21,.11,.15],[.95,.25,.2,.11,.135],[1.04,.242,.193,.11,.085],[1.12,.234,.188,.11,.045],[1.2,.228,.182,.115,.04],[1.32,.222,.177,.12,.05],[1.42,.208,.174,.12,.045],[1.47,.19,.172,.11,.024],[1.505,.158,.17,.1,.008],[1.54,.113,.168,.108,0],[1.62,.105,.168,.112,0],[1.7,.099,.166,.112,0],[1.76,.09,.163,.108,0],[1.79,.08,.159,.1,0],[1.808,.06,.153,.086,0],[1.815,.034,.146,.066,0]]
 return loft(rows.map(([y,w,f,t,b])=>chaikin([[-w,f-t],[w,f-t],[w,f+b],[w*.86,f+b*.95],[w*.66,f-.004+(y>1.52?.003:0)],[-w*.66,f-.004+(y>1.52?.003:0)],[-w*.86,f+b*.95],[-w,f+b]]).map(([x,z])=>[x,y,z])))
}
// The pan: a deep bucket whose sides stand as high as the lap piece and end
// in blunt noses either side of it (the factory photograph; the end seats
// from the side in J1QJ0syxH4E).
export const RAKE=.24
export const pan={top:.885,back:.196,pivot:[.885,.3],lip:{y:.852,z:.592,r:.045},beam:.7}
function seatPan(){
 // z, half width, top of the pan, top of the sides, underside
 const rows=[[.1,.2,.892,1.03,.79],[.19,.252,.888,1.062,.775],[.3,.266,.884,1.052,.77],[.42,.268,.881,1.04,.772],[.52,.266,.876,1.03,.78],[.575,.262,.868,1.018,.79],[.61,.252,.855,.99,.806],[.628,.238,.842,.95,.822]]
 return loft(rows.map(([z,w,top,side,bot])=>chaikin([[-w*.86,bot],[w*.86,bot],[w,mix(bot,side,.4)],[w,side],[w*.84,side],[w*.74,top+.02],[w*.4,top],[0,top],[-w*.4,top],[-w*.74,top+.02],[-w*.84,side],[-w,side],[-w,mix(bot,side,.4)]]).map(([x,y])=>[x,y,z])))
}
// The guard under the knees: a wide curved panel, its rounded front edge low
// in the middle and its ends swept up and forward, running back and down
// under the pan.
function seatLip(){
 const us=[];for(let k=0;k<=30;k++)us.push(-1+k/15)
 return loft(us.map(u=>{
  const a=Math.abs(u),r=a>.55?mix(1,.34,((a-.55)/.45)**1.5):1,y=.82+.135*a**2,z=.588+.115*a**2.2,x=.278*u,long=mix(.36,.42,a),dy=-.2,ring=[]
  // Round the nose, then the two faces back to a thin edge.
  for(let k=0;k<=8;k++){const t=-pi/2+pi*k/8;ring.push([x*1,y+.04*r*Math.sin(t),z+.045*r*Math.cos(t)])}
  for(const [q,h] of [[.3,.032],[.65,.02],[1,.009]])ring.push([x*(1-.12*q),y+dy*long*q+h*r-.045*q*(1-a),z-long*q])
  for(const [q,h] of [[1,-.009],[.65,-.022],[.3,-.034]])ring.push([x*(1-.12*q),y+dy*long*q+h*r-.045*q*(1-a),z-long*q])
  return ring
 }))
}

// ---- The restraint, closed on a rider. It turns about an axle through the
// black blocks either side of the hood. An orange tube comes out of each
// block and round forward; black padded horns run over the shoulders,
// elbow down at chin height and lean inward down the chest; short orange
// tubes carry them into the yellow lap piece, whose middle lobe reaches
// down between the legs, a black buckle with a silver bar on top. A dark
// grey bib with a deep round neck runs from the lap piece up between the
// horns and over the shoulders.
export const hinge=V(0,1.655,.03)
const hl=([x,y,z])=>[x,y-hinge.y,z-hinge.z]
// The way of the tube from the axle: straight forward and down to an elbow in
// front of the chest, then down and a little back into the lap piece. Lengths
// and slopes off the end seats from the side (J1QJ0syxH4E, two rows at two
// angles), widths off the factory photograph.
const hornPts=[[.246,1.572,.25],[.249,1.53,.365],[.25,1.488,.48],[.249,1.456,.55],[.243,1.41,.589],[.231,1.35,.597],[.214,1.285,.586],[.196,1.222,.57]].map(hl)
export const hornCurve=new T.CatmullRomCurve3(hornPts.map(p=>V(...p)),false,'centripetal')
const uTop=1.38,uLow=1.24,neck=.1
const neckHalf=y=>y<=uLow?0:y>=uTop?neck:neck*Math.sqrt(1-((uTop-y)/(uTop-uLow))**2)
// Its path up the chest and over the shoulder: y, z, outer half width. Each
// seat's own path comes from fit.js; this one is where its shape is cut.
const bibPath=[[1.075,.45,.13],[1.12,.457,.146],[1.18,.464,.164],[1.24,.467,.18],[1.3,.466,.193],[1.36,.459,.203],[1.42,.445,.209],[1.465,.422,.209],[1.502,.385,.206],[1.526,.335,.2],[1.537,.28,.194],[1.54,.225,.188],[1.537,.175,.183]]
export const bibRest={foot:[1.075-hinge.y,.45-hinge.z]}
// Where its two ends are bolted to the seat, either side of the headrest just
// under the axle (the player; the factory photograph): [y, z], fixed.
export const bibTop=[1.556,.142],bibOut=[.34,.94]
// A bib as its place along the path (f, 0 to 1), across (x) and off it: attributes
// for the shader below, which lays it along a seat's own path.
function bib(){
 // Rows along it, closer together round the bottom of the neck.
 const curve=new T.CatmullRomCurve3(bibPath.map(([y,z,w])=>V(w,y,z))),rows=[],at0=y=>{let a=0,b=.6;for(let k=0;k<30;k++){const m=(a+b)/2;if(curve.getPointAt(m).y<y)a=m;else b=m}return a}
 const fs=[...Array(47).keys()].map(i=>i/46).filter(f=>f<at0(uLow-.004)||f>at0(uLow+.024)).concat([-.003,0,.0008,.003,.007,.0125,.02].map(d=>at0(uLow+d))).sort((a,b)=>a-b),N=fs.length-1
 fs.forEach(f=>{const p=curve.getPointAt(f);rows.push({y:p.y,xo:p.x,f})})
 let past=false;for(const r of rows){if(r.y>=uTop)past=true;r.xi=past?neck:neckHalf(r.y)}
 const len=curve.getLength(),S=[0,.025,.08,.18,.32,.5,.68,.82,.92,.975,1],K=S.length,pos=[],idx=[]
 // x across, f along, o off the path.
 const point=(r,x,front)=>{
  const a=Math.abs(x),end=Math.min(r.f,1-r.f)*len
  const edge=Math.min(r.xo-a,end,r.xi>0?a-r.xi:r.f<.5&&a<.05?Math.hypot(uLow-r.y,a*.35):1),t=.029*Math.sqrt(1-(1-clamp(edge/.02))**2)
  return [x,front?.0145+t/2:.0145-t/2,r.f]
 }
 for(const front of [true,false])for(const r of rows)for(const s of [-1,1])for(const q of s<0?[...S].reverse():S)pos.push(point(r,s*mix(r.xi,r.xo,q),front))
 const W=2*K,at=(f,i,j)=>(f?0:(N+1)*W)+i*W+j
 for(let i=0;i<N;i++)for(let j=0;j<W-1;j++){
  if(j===K-1&&(rows[i].xi>0||rows[i+1].xi>0))continue
  idx.push(at(1,i,j),at(1,i,j+1),at(1,i+1,j),at(1,i,j+1),at(1,i+1,j+1),at(1,i+1,j));idx.push(at(0,i,j),at(0,i+1,j),at(0,i,j+1),at(0,i,j+1),at(0,i+1,j),at(0,i+1,j+1))
 }
 // A pressed seam inside the edge of the neck.
 const seam=[]
 for(const d of [-1,1]){const half=rows.filter(r=>r.xi>.03&&r.y<1.53&&r.f<.75).map(r=>{const p=point(r,d*(r.xi+.024),true);return [p[0],p[1]+.0005,p[2]*len]});seam.push(d<0?half.reverse():half)}
 const low=rows.filter(r=>r.y<uLow).pop(),pl=point({...low,y:low.y-.018,f:low.f-.018/len},0,true);pl[2]*=len
 const flat=(P,I)=>{
  // Flat: x, off, along in metres, for its normals and its coarser levels.
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P.flatMap(p=>[p[0],p[1],p[2]*len]),3));g.setIndex(I);g.computeVertexNormals();return g
 }
 return {body:flat(pos,idx),seam:pipe([...seam[0],pl,...seam[1]],.0022,60,5),len}
}
const bibCut=bib()
// Lays the cut along a seat's path: a small table, a line a seat, of the
// path's knots. Shared by the picture and the shadow.
export const KNOTS=48
const bibShader=`
uniform sampler2D bibWay;
void bibAt(vec3 q,vec3 n,out vec3 p,out vec3 m){
 float u=clamp(q.z/${bibCut.len.toFixed(4)},0.,1.)*${KNOTS-1}.;int i=int(min(floor(u),${KNOTS-2}.));float t=u-float(i),e=1.-smoothstep(.84,1.,q.z/${bibCut.len.toFixed(4)});
 vec4 a=texelFetch(bibWay,ivec2(max(i-1,0),gl_InstanceID),0),b=texelFetch(bibWay,ivec2(i,gl_InstanceID),0),c=texelFetch(bibWay,ivec2(i+1,gl_InstanceID),0),d=texelFetch(bibWay,ivec2(min(i+2,${KNOTS-1}),gl_InstanceID),0);
 vec2 g=normalize(mix(normalize(c.xy-a.xy+1e-6),normalize(d.xy-b.xy+1e-6),t)),o=vec2(-g.y,g.x),w=mix(b.xy,c.xy,t);
 float x=q.x*mix(b.z,c.z,t),k=clamp(o.y*2.,0.,1.);
 p=vec3(x,w.x+o.x*q.y-(1.-k)*.22*max(0.,abs(x)-.1)*e,w.y+o.y*q.y-.85*x*x*k*e);
 m=normalize(vec3(n.x+1.7*x*k*n.y,o.x*n.y+g.x*n.z,o.y*n.y+g.y*n.z));
}
`
// The same on the paper side of things: a point of the cut laid along knots
// [y,z,...], for the tests.
export function bibPoint(q,knots,wideAt){
 const u=clamp(q[2]/bibCut.len)*(KNOTS-1),i=Math.min(Math.floor(u),KNOTS-2),t=u-i,K=k=>{k=clamp(k,0,KNOTS-1);return [knots[2*k],knots[2*k+1]]},dir=(a,b)=>{const y=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(y,z)||1;return [y/l,z/l]}
 const e=dir(K(i-1),K(i+1)),f=dir(K(i),K(i+2));let gy=mix(e[0],f[0],t),gz=mix(e[1],f[1],t);const l=Math.hypot(gy,gz);gy/=l;gz/=l
 const b=K(i),c=K(i+1),x=q[0]*wideAt(q[2]/bibCut.len),k=clamp(gy*2),loose=1-smooth((q[2]/bibCut.len-.84)/.16)
 return [x,mix(b[0],c[0],t)-gz*q[1]-(1-k)*.22*Math.max(0,Math.abs(x)-.1)*loose,mix(b[1],c[1],t)+gy*q[1]-.85*x*x*k*loose]
}
// As wide as the rider on the way, never at its ends.
export const bibWide=(f,wide)=>mix(1,wide,smooth((f-.12)/.4)*(1-smooth((f-.78)/.2)))
export const bibMesh=bibCut.body
function bibbed(mat,way){
 mat.onBeforeCompile=sh=>{
  sh.uniforms.bibWay={value:way}
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+bibShader)
   .replace('#include <beginnormal_vertex>','vec3 bibP,bibN;bibAt(position,normal,bibP,bibN);vec3 objectNormal=bibN;')
   .replace('#include <begin_vertex>',(sh.vertexShader.includes('#include <beginnormal_vertex>')&&!mat.isMeshDepthMaterial?'':'vec3 bibP,bibN;bibAt(position,vec3(0.,1.,0.),bibP,bibN);')+'vec3 transformed=bibP;')
 }
 mat.customProgramCacheKey=()=>'bib'+mat.type;return mat
}
const bump=(u,c,w)=>Math.exp(-(((u-c)/w)**2))
function lapPiece(){
 const xs=[];for(let k=0;k<=44;k++){const f=k/22-1;xs.push(.206*Math.sign(f)*Math.abs(f)**.9)}
 return crisp(loft(xs.map(x=>{
  const u=Math.abs(x),end=smooth((u-.185)/.021)
  const top=1.112+.016*bump(u,.13,.038)-.016*smooth((u-.15)/.055),zb=.438
  const zf=.55-.012*bump(u,.115,.045)+.066*bump(u,0,.05)-.012*end
  const yf=1.082-.022*bump(u,0,.055)-.006*smooth((u-.15)/.05)
  const yl=1.026+.014*bump(u,.115,.05)-.04*bump(u,0,.045),bot=1.038+.016*bump(u,.12,.05)-.03*bump(u,0,.05)
  const ring=chaikin([[zb,bot],[zb,top-.012],[zb+.014,top],[zf-.05,mix(top,yf,.35)],[zf-.014,yf],[zf,yf-.016],[zf-.004,yl+.012],[zf-.02,yl],[zb+.05,bot]],1)
  const c=[(zb+zf)/2,(top+yl)/2],s=1-.34*end**2
  return ring.map(([z,y])=>hl([x,mix(c[1],y,s),mix(c[0],z,s)]))
 })),36)
}
// Its room, for fitting a body under it (the restraint at turn 0).
export const lap={half:.2,back:.44,front:.55,top:1.112,under:x=>1.03+.016*bump(x,.12,.05)-.03*bump(x,0,.05)}
// The belt's way over the lap piece, in vest space: the buckle's mouth, the
// lobe's front edge and its foot.
const beltOver=[[0,1.11,.552],[0,1.074,.606],[0,1.03,.618]].map(p=>V(...hl(p)))
const bracket=V(0,.834,.648),beltRest=[V(0,.876,.622),V(0,.893,.56),V(0,.892,.5)]
const buckleAt=V(...hl([0,1.114,.512]))

// Fully open the restraint stands about 97 degrees up from closed (measured
// against open restraints on Yukon Striker's empty train, 5EGYibfCYCw).
const axisX=V(1,0,0)
export const vestOpen=1.7
// The horns down the chest, where hands go round them: u 0 at the elbow, 1 at
// the lower end.
const hornAt=(d,u)=>hornCurve.getPointAt(mix(.56,.93,clamp(u))).multiply(V(d,1,1))
export const horn={r:.034,at:hornAt,axis:(d,u=.5)=>hornAt(d,Math.min(1,u+.1)).sub(hornAt(d,Math.max(0,u-.1))).normalize()}
// hip and foot, [y, z], are those of a body of average size; fit.js has
// each rider's own.
export const harness={hinge,hip:[.966,.29],foot:[.55,.83],feet:.125,splay:.1,rake:RAKE,lane:.31,
 bar:{r:horn.r,slant:.12,palm:.72},gripCentre:(d,u=.55)=>hornAt(d,u),gripAxis:(d,u=.55)=>horn.axis(d||1,u)}
// Where an attendant takes hold, in seat space: a horn (side d) low down, and
// the belt in the clear between the seat's lip and the lap piece. at: a point
// on it, axis: down along it.
export function holdPoints(turn,d,tug=0){
 const foot=beltOver[2].clone().applyAxisAngle(axisX,turn).add(hinge),belt=bracket.clone().lerp(foot,.6)
 belt.z+=.01+tug*.04
 return {horn:{at:hornAt(d,.74).applyAxisAngle(axisX,turn).add(hinge),axis:horn.axis(d,.74).applyAxisAngle(axisX,turn),r:horn.r},belt:{at:belt,axis:bracket.clone().sub(foot).normalize(),r:.011}}
}
// How far a restraint is turned: its travel h is 0 open and about 1 on an
// average chest, less on a broad one and up to 1.135 on an empty seat.
export const vestTurn=x=>(x.h-1)*vestOpen-(x.pull||0)*.035

export function makeTrains({world,M,B,beam,canvasTex,diamondTex,black,station,dims}){
 const {seatX,seatY,floorLocal,beamF,beamR,beamEnd,beamY0,beamY1,gauge,railR}=dims
 // ---- Materials.
 const seatM=M(0x17181a,.55,.06,null),padM=M(0x131415,.46,.05,null),vestM=M(0x3d4144,.82,.02,null),seamM=M(0x1f2123,.8,.02,null)
 const orangeM=new T.MeshPhysicalMaterial({color:0xf2540e,roughness:.3,clearcoat:.5,clearcoatRoughness:.2}),lapM=new T.MeshPhysicalMaterial({color:0xf0a80c,roughness:.42,clearcoat:.2,clearcoatRoughness:.4})
 const shellM=new T.MeshPhysicalMaterial({color:0xd61a18,roughness:.34,metalness:0,clearcoat:.4,clearcoatRoughness:.25,envMapIntensity:.7,side:T.DoubleSide})
 const wingM=new T.MeshPhysicalMaterial({color:0xf2a008,roughness:.38,clearcoat:.35,clearcoatRoughness:.3,envMapIntensity:.7,side:T.DoubleSide})
 const metalM=M(0xb8bcc0,.3,.9,null),frameM=M(0x25282b,.5,.35,null),webM=M(0x3a3e42,.5,.4,null),barM=M(0x4a5257,.4,.5,null),tipM=new T.MeshPhysicalMaterial({color:0xea4a10,roughness:.34,clearcoat:.4})

 // ---- A row of seats: everything that does not move, merged by material.
 const seatFoot=beamY1-seatY
 const row=new Map(),levelOf=i=>new T.Matrix4().makeRotationY(pi/2).setPosition(seatX,seatY,seatZ(i)),leanBack=place(0,pan.pivot[0],pan.pivot[1],-RAKE).multiply(place(0,-pan.pivot[0],-pan.pivot[1])),seatOf=i=>levelOf(i).multiply(leanBack)
 const fixed=(m,g,matrix,of=seatOf)=>{
  if(!row.has(m))row.set(m,[])
  for(let i=0;i<SEATS;i++)row.get(m).push([g,matrix?of(i).multiply(matrix):of(i)])
 }
 {
  fixed(seatM,merged([[seatBack()],[seatPan()]]));fixed(padM,seatLip())
  fixed(shellM,shellGeometry())
  // The hood's dark front rim, and the dark openings the axle comes out of.
  const rim=[];for(let y=1.665;y<1.735;y+=.02)rim.push([-hoodW(y)-.003,y,F+.058]);for(let k=0;k<=14;k++){const y=1.735+.064*Math.sin(pi*k/14);rim.push([(k<7?-1:1)*hoodW(y)-(k===7?hoodW(y):0),y,F+.058])}for(let y=1.725;y>1.66;y-=.02)rim.push([hoodW(y)+.003,y,F+.058])
  fixed(padM,pipe(rim,.0065,54,6))
  const eye=new T.Shape();eye.moveTo(-.036,0);eye.lineTo(.036,0);eye.lineTo(.036,.03);eye.absellipse(0,.03,.036,.05,0,pi);eye.lineTo(-.036,0)
  const eyeG=new T.ExtrudeGeometry(eye,{depth:.002,bevelEnabled:false,curveSegments:14})
  for(const d of [-1,1]){
   fixed(padM,eyeG,place(d*.0775-.001,1.662,.05,0,pi/2,0))
   fixed(padM,new RoundedBoxGeometry(.052,.058,.07,2,.01),place(d*.1,hinge.y,hinge.z))
   fixed(metalM,new T.CylinderGeometry(.013,.013,.01,12),place(d*.1,hinge.y,hinge.z-.036,pi/2))
   fixed(black,new T.CylinderGeometry(.0165,.0165,.02,16),place(d*.025,1.366,F-.166,pi/2-.25))
   // The upright: a deep plate each side from the beam to the axle, leaning
   // back with the seat, a line of bolts down its outside, on a foot plate;
   // a short arm carries the pan.
   const foot=seatFoot-.06,up=new T.Shape([[-.045,foot],[.085,foot],[.082,1.3],[.06,1.6],[0,1.6],[-.045,1.3]].map(([z,y])=>new T.Vector2(-z,y)))
   fixed(frameM,new T.ExtrudeGeometry(up,{depth:.03,bevelEnabled:false}).rotateY(pi/2),place(d*.137-.015,0,0))
   for(const y of [.58,.66,.8,.94,1.08,1.2])fixed(metalM,new T.CylinderGeometry(.007,.007,.006,8),place(d*.154,y,.045,0,0,pi/2))
   fixed(frameM,new T.BoxGeometry(.095,.016,.26),place(d*.135,seatFoot+.008,.1),levelOf)
   for(const z of [0,.2])fixed(metalM,new T.CylinderGeometry(.009,.009,.012,8),place(d*.165,seatFoot+.022,z),levelOf)
   const arm=new T.Shape([[.07,.78],[.07,.66],[.3,.735],[.34,.78]].map(([z,y])=>new T.Vector2(-z,y)))
   fixed(frameM,new T.ExtrudeGeometry(arm,{depth:.02,bevelEnabled:false}).rotateY(pi/2),place(d*.15-.01,0,0))
   // The braced plate from the beam up to the guard, with its cut-outs.
   const pl=new T.Shape([[.12,seatFoot],[.4,seatFoot],[.47,seatFoot+.05],[.69,.86],[.62,.86],[.5,.79],[.14,.74]].map(([z,y])=>new T.Vector2(-z,y)))
   pl.holes.push(new T.Path([[.19,seatFoot+.05],[.33,seatFoot+.05],[.35,.69],[.2,.665]].map(([z,y])=>new T.Vector2(-z,y))),new T.Path([[.41,seatFoot+.075],[.455,seatFoot+.095],[.585,.785],[.545,.77],[.43,.7]].map(([z,y])=>new T.Vector2(-z,y))))
   fixed(frameM,new T.ExtrudeGeometry(pl,{depth:.016,bevelEnabled:false}).rotateY(pi/2),place(d*.13-.008,0,0),levelOf)
  }
  fixed(metalM,new T.CylinderGeometry(.008,.008,.006,10),place(0,1.265,F-.148,pi/2-.2))
  // Its recessed back plate: a long rounded slot low down, two bolted
  // covers above (video a, square from behind).
  {
   const foot=seatFoot-.06,h=1.2-foot,web=new T.Shape([[-.106,0],[.106,0],[.106,h],[-.106,h]].map(([x,y])=>new T.Vector2(x,y))),slot=new T.Path()
   slot.absarc(0,.17,.03,pi,0);slot.absarc(0,.07,.03,0,pi,true);web.holes.push(slot)
   fixed(webM,new T.ExtrudeGeometry(web,{depth:.012,bevelEnabled:false}),place(0,foot,-.022))
   for(const [y,hh] of [[.31,.1],[.46,.13]]){fixed(frameM,new T.BoxGeometry(.15,hh,.014),place(0,foot+y,-.029));for(const sx of [-.06,.06])fixed(metalM,new T.CylinderGeometry(.007,.007,.008,8),place(sx,foot+y+hh/2-.02,-.038,pi/2))}
  }
  // Where the vest is bolted on, either side of the headrest: a bracket off
  // the back, a clamping bar over the end of the vest and its two bolts.
  for(const d of [-1,1]){
   const [oy,oz]=bibOut,off=(a,n)=>[d*.142,bibTop[0]+oy*a+oz*n,bibTop[1]+oz*a-oy*n],tilt=-Math.atan2(oy,oz),bolt=off(.017,.0385)
   fixed(frameM,new T.BoxGeometry(.09,.006,.04),place(...off(.01,-.003),tilt));fixed(frameM,new T.BoxGeometry(.05,.02,.09),place(d*.142,bibTop[0]-.02,bibTop[1]-.045,.12))
   fixed(frameM,new RoundedBoxGeometry(.092,.008,.024,2,.003),place(...off(.017,.031),tilt))
   for(const e of [-.03,.03])fixed(metalM,new T.CylinderGeometry(.0065,.0065,.007,8),place(bolt[0]+e,bolt[1],bolt[2],tilt))
  }
  for(const [y,z] of [[.755,.3],[.7,.04]])fixed(frameM,new T.CylinderGeometry(.018,.018,.25,10),place(0,y,z,0,0,pi/2))
  // The belt's anchor on the lip: a silver bracket and its clamp plate.
  const br=new T.Shape([[-.028,.014],[.028,.014],[.012,-.03],[-.012,-.03]].map(([x,y])=>new T.Vector2(x,y)))
  br.holes.push(new T.Path([[-.02,.008],[.02,.008],[.018,0],[-.018,0]].map(([x,y])=>new T.Vector2(x,y))))
  fixed(metalM,new T.ExtrudeGeometry(br,{depth:.004,bevelEnabled:false}),place(0,bracket.y-.004,bracket.z-.002,-.2))
  fixed(padM,new RoundedBoxGeometry(.058,.03,.075,2,.008),place(0,.853,.6,.35))
 }
 // Grab bars between neighbouring seats, behind the backs.
 const barG=pipe([[.2,1.262,.05],[.212,1.245,-.012],[.25,1.236,-.03],[.31,1.234,-.032],[.37,1.236,-.03],[.408,1.245,-.012],[.42,1.262,.05]],.0125,26,8)
 row.set(barM,[]);for(let i=0;i<SEATS-1;i++)row.get(barM).push([barG,seatOf(i+1)])
 // Coarser versions serve from 11 and 28 m, and for shadows.
 const cells=[.02,.055],far=[11,28],fine=parts=>addLevels(indexed(merged(parts)),cells)
 const rowGeo=[...row].map(([m,parts])=>[m,fine(parts)])

 // ---- The restraint, merged by material.
 const vest=new Map(),part=(m,g,matrix)=>{if(!vest.has(m))vest.set(m,[]);vest.get(m).push([g,matrix])}
 for(const d of [-1,1]){
  part(orangeM,pipe([[.085,1.655,.03],[.13,1.656,.032],[.178,1.65,.048],[.217,1.634,.092],[.236,1.612,.155],[.244,1.585,.22],[.247,1.565,.27]].map(([x,y,z])=>hl([d*x,y,z])),.0225,26,12))
  part(orangeM,pipe([[.201,1.24,.575],[.165,1.15,.545],[.133,1.085,.515]].map(([x,y,z])=>hl([d*x,y,z])),.0235,8,12))
  part(padM,pipe(hornPts.map(([x,y,z])=>[d*x,y,z]),t=>.034-.004*(1-smooth(t/.012))-.004*(1-smooth((1-t)/.012)),44,14))
 }
 part(lapM,lapPiece())
 part(padM,new RoundedBoxGeometry(.066,.032,.074,3,.009),place(buckleAt.x,buckleAt.y,buckleAt.z,.3))
 part(padM,new RoundedBoxGeometry(.046,.01,.04,2,.004),place(buckleAt.x,buckleAt.y+.019,buckleAt.z-.006,.3))
 part(metalM,new T.CylinderGeometry(.006,.006,.056,10),place(buckleAt.x,buckleAt.y-.002,buckleAt.z+.04,0,0,pi/2))
 const vestGeo=[...vest].map(([m,parts])=>[m,fine(parts)])
 // The bib and its seam, cut flat; each car lays them along its seven paths.
 const bibGeo=[[vestM,bibCut.body],[seamM,bibCut.seam]].map(([m,g])=>[m,fine([[g]])])
 function makeBibs(car,reach){
  const data=new Float32Array(KNOTS*SEATS*4),way=new T.DataTexture(data,KNOTS,SEATS,T.RGBAFormat,T.FloatType)
  const depth=bibbed(new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}),way)
  const all=bibGeo.map(([m,g])=>{const o=levelled(new T.InstancedMesh(g,bibbed(m.clone(),way),SEATS),far);o.castShadow=o.receiveShadow=true;o.customDepthMaterial=depth;o.boundingSphere=reach;car.add(o);return o})
  return {all,lay(i,knots,wide){
   for(let k=0;k<KNOTS;k++){const a=4*(i*KNOTS+k);data[a]=knots[2*k];data[a+1]=knots[2*k+1];data[a+2]=bibWide(k/(KNOTS-1),wide)}
   way.needsUpdate=true
  }}
 }

 // ---- The belt: webbing from the bracket to its tongue, redrawn when it
 // or the restraint moves. pose: q 0 lying on the seat, 1 in the buckle.
 const RIB=16,half=.0235,cosR=Math.cos(RAKE),sinR=Math.sin(RAKE),axis=V(1,0,0),curve=new T.CatmullRomCurve3([V(),V(),V(),V(),V()],false,'centripetal'),tmp=V(),tan=V()
 // A car's seven belts are one shape, in the car's own axes (a seat faces
 // +x: its z is the car's x, its x the car's -z).
 function makeBelts(car,reach){
  const g=new T.BufferGeometry(),idx=[],n=(RIB+1)*4
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(SEATS*n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(SEATS*n*3),3))
  for(let k=0;k<SEATS;k++)for(let i=0;i<RIB;i++){const a=k*n+i*4;idx.push(a,a+1,a+4,a+1,a+5,a+4,a+2,a+6,a+3,a+3,a+6,a+7)}
  g.setIndex(idx);g.boundingSphere=reach
  const web=new T.Mesh(g,seatM);web.castShadow=true
  const tongues=new T.InstancedMesh(tongueG,metalM,SEATS);tongues.boundingSphere=reach
  car.add(web,tongues)
  return Array.from({length:SEATS},(_,k)=>({web,tongues,k,from:k*n,key:''}))
 }
 const tongueG=merged([[new T.BoxGeometry(.05,.012,.03),place(0,0,-.004)],[new T.BoxGeometry(.034,.004,.034),place(0,0,.026)]])
 function poseBelt(b,q,turn,tug){
  const key=q.toFixed(3)+turn.toFixed(4)+tug.toFixed(3)
  if(b.key===key)return
  b.key=key
  const p=curve.points,over=beltOver.map(o=>o.clone().applyAxisAngle(axis,turn).add(hinge)),e=smooth(q),arc=Math.sin(pi*e)
  p[0].copy(bracket)
  p[4].copy(beltRest[2]).lerp(over[0],e);p[3].copy(beltRest[1]).lerp(over[1],e);p[2].copy(beltRest[0]).lerp(over[2],e);p[1].copy(bracket).lerp(p[2],.45)
  p[1].z+=.012*e;for(const [k,f] of [[4,.12],[3,.12],[2,.08],[1,.03]])p[k].z+=f*arc
  p[4].y+=.05*arc;p[1].z+=tug*.03;p[2].z+=tug*.045;p[3].z+=tug*.03
  curve.updateArcLengths()
  const P=b.web.geometry.attributes.position,Nn=b.web.geometry.attributes.normal,z0=seatZ(b.k)
  for(let i=0;i<=RIB;i++){
   curve.getPoint(i/RIB,tmp);curve.getTangent(i/RIB,tan)
   const ny=-tan.z,nz=tan.y,l=Math.hypot(ny,nz)||1,oy=ny/l*.0022,oz=nz/l*.0022
   for(let k=0;k<4;k++){const f=k<2?1:-1,j=b.from+i*4+k;const y=tmp.y+f*oy-pan.pivot[0],z=tmp.z+f*oz-pan.pivot[1];P.setXYZ(j,seatX+pan.pivot[1]+z*cosR-y*sinR,seatY+pan.pivot[0]+y*cosR+z*sinR,z0-(k%2?half:-half));Nn.setXYZ(j,f*(nz*cosR-ny*sinR)/l,f*(ny*cosR+nz*sinR)/l,0)}
  }
  P.needsUpdate=Nn.needsUpdate=true
  curve.getPoint(1,tmp);curve.getTangent(1,tan)
  b.tongues.setMatrixAt(b.k,seatOf(b.k).multiply(place(tmp.x,tmp.y,tmp.z,Math.atan2(-tan.y,tan.z))));b.tongues.instanceMatrix.needsUpdate=true
 }

 // ---- The yellow wing behind each side of a row: a sharp-edged sheet, low
 // by the caster and rising toward the middle, an upper and a lower
 // trailing edge with a notch between them.
 const wingRows=[[1.88,.085,.012,.1,.1,.05],[1.76,.12,.03,.17,.15,.045],[1.55,.18,.05,.24,.2,.045],[1.17,.265,.075,.33,.26,.05],[.8,.345,.09,.43,.33,.06],[.45,.39,.085,.47,.37,.065],[.26,.4,.07,.4,.33,.07],[.17,.4,.05,.28,.24,.08]]
 const wingG=merged([-1,1].map(side=>[crisp(loft(wingRows.map(([z,top,drop,d,d2,low])=>{
  const mid=mix(low,top-drop,.45)
  return [[0,top],[-d,top-drop],[-d+.012,top-drop-.018],[-d2*.74,mid+.012],[-d2,low+.028],[-d2+.01,low],[-.02,low],[0,low]].map(([x,y])=>[x,y,side*z])
 })),24)]))
 // The orange and yellow flash along the beam end.
 const flash=(pts,m)=>[m,new T.ExtrudeGeometry(new T.Shape(pts.map(([x,y])=>new T.Vector2(x,y))),{depth:.05,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelSegments:2})]
 const flashes=[flash([[.2,.1],[.08,.135],[-.1,.15],[-.02,.06],[.1,.065]],tipM),flash([[-.105,.15],[-.27,.155],[-.33,.13],[-.22,.03],[-.028,.055]],wingM)]
 const tailG=merged([-1,1].map(side=>{
  // The last car's tail: z, top, bottom, how far back the belly stands.
  const rows=[[.17,.19,-.2,.2],[.4,.19,-.21,.23],[.62,.19,-.19,.25],[.66,.19,-.15,.25],[.95,.19,-.11,.24],[1.15,.19,.012,.225],[1.25,.19,.014,.21],[1.5,.19,.02,.17],[1.65,.2,.09,.13],[1.75,.225,.14,.1],[1.83,.28,.2,.07]],x=beamR-.005
  return [crisp(loft(rows.map(([z,top,bot,d])=>{const h=top-bot;return chaikin([[x,top],[x-d*.55,top-.01],[x-d*.95,top-.24*h],[x-d,top-.42*h],[x-d*.72,top-.55*h],[x-d*.8,bot+.12*h],[x-d*.35,bot],[x,bot]],1).map(([a,b])=>[a,floorLocal+b,side*z])})),24)]
 }))
 // The floor the next row stands on to board, over the track channel only
 // (the wing seats stand over the platform): dark steel sheets.
 const aisleA=seatX-.1,aisleB=beamF-CAR+.03
 const aisleY=P-RAIL,aisleG=new T.BoxGeometry(aisleA-aisleB,.035,2*station.edge-.06)
 const aisleM=new T.MeshStandardMaterial({map:diamondTex,color:0x4d4843,roughness:.6,metalness:.5})
 // Rider instruction decals on the wings; the wording cannot be read in the
 // footage, so only the layout is drawn.
 const decalM=new T.MeshStandardMaterial({map:canvasTex(128,160,(c,w,h)=>{c.fillStyle='#f4f1ea';c.fillRect(0,0,w,h);c.fillStyle='#c8141c';c.fillRect(0,0,w,34);c.fillStyle='#e8a015';c.fillRect(6,40,w-12,40);c.fillStyle='#1a1a1a';for(let i=0;i<3;i++){c.fillRect(8+i*40,90,30,28);c.fillRect(8+i*40,126,30,4);c.fillRect(8+i*40,136,24,4)}}),roughness:.6}),decalG=new T.PlaneGeometry(.2,.25)

 // ---- Under each row (the factory photograph, IV1eA1UZgDc sd1,
 // zhYsaonrPFs sd3, f60X7NhdKTY sd3): a gloss box beam the width of the car
 // carries the seats, its front corners cut back; below it a keel narrows
 // down and back to the black chassis on the spine. The front car's beam
 // carries red stripes and the ride name.
 const rowBeamGeo=(()=>{
  const sh=new T.Shape([[beamR,-beamEnd],[seatX+.3,-beamEnd],[beamF,-1.64],[beamF,1.64],[seatX+.3,beamEnd],[beamR,beamEnd]].map(([x,z])=>new T.Vector2(x,z)))
  const g=new T.ExtrudeGeometry(sh,{depth:beamY1-beamY0-.03,bevelEnabled:true,bevelThickness:.015,bevelSize:.015,bevelSegments:2})
  g.rotateX(-pi/2);g.translate(0,beamY0+.015,0);return g
 })()
 // The rows stand high: the casters roll clear of the platform (f60X7NhdKTY).
 // Below it the box goes on down between the platform edges.
 const keelGeo=(()=>{
  const lo=.445,sh=new T.Shape([[-1.64,beamY0+.02],[-1.64,beamY0-.002],[-.812,floorLocal+.008],[-.8,lo+.05],[-.73,lo],[.73,lo],[.8,lo+.05],[.812,floorLocal+.008],[1.64,beamY0-.002],[1.64,beamY0+.02]].map(p=>new T.Vector2(...p)))
  const g=new T.ExtrudeGeometry(sh,{depth:beamF-beamR-.06,bevelEnabled:false}).rotateY(pi/2).translate(beamR+.05,0,0),p=g.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)<floorLocal-.02)p.setX(i,p.getX(i)>seatX+.1?p.getX(i)-.05:p.getX(i)+.05)
  g.computeVertexNormals();return g
 })()
 const rowBeamM=new T.MeshPhysicalMaterial({color:0x33161a,roughness:.38,metalness:.1,clearcoat:.5,clearcoatRoughness:.3,envMapIntensity:.7})
 const chassisM=M(0x1b1c1f,.5,.5,null),wHubM=M(0x8d9196,.35,.8,null)
 const chassis=makeChassis({world,M,dims,mats:{chassisM,bodyM:new T.MeshPhysicalMaterial({color:0x23282b,roughness:.34,metalness:.15,clearcoat:.5,clearcoatRoughness:.25,envMapIntensity:.8})}})
 const wHubGeo=new T.CylinderGeometry(.05,.05,.1,10)
 const casterM=M(0xd8d2c4,.45,.1,null),casterG=new T.CylinderGeometry(.052,.052,.036,20)
 const noseTex=canvasTex(1024,64,(c,w,h)=>{
  c.fillStyle='#33161a';c.fillRect(0,0,w,h)
  // Five red bars and two dots either side of the name, all within the
  // middle third (_WIUT2pdZ40, f60X7NhdKTY).
  c.fillStyle='#c4252a'
  for(const k of [-1,1]){
   for(let i=0;i<5;i++){const x=w/2+k*(124+i*20);c.beginPath();c.roundRect(x-5,7,10,h-14,5);c.fill()}
   for(let i=0;i<2;i++){c.beginPath();c.arc(w/2+k*(84+i*18),14,5,0,2*pi);c.fill()}
  }
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#8f3034';c.font='bold 15px Georgia';c.fillText('IRON',w/2,13);c.font='bold 34px Georgia';c.fillText('MENACE',w/2,41)
 })
 const noseM=new T.MeshPhysicalMaterial({map:noseTex,roughness:.4,metalness:.1,clearcoat:.4,clearcoatRoughness:.35,envMapIntensity:.6})
 // The beam's end (f60X7NhdKTY sd3): a black plate with the car's number in
 // white at its front (2.1 is train 2, car 1), two holes, and along its foot
 // three flat black guide rollers in slots between the casters.
 const plateM=n=>new T.MeshStandardMaterial({map:canvasTex(128,64,(c,w,h)=>{c.fillStyle='#17181a';c.fillRect(0,0,w,h);c.fillStyle='#e9e9e4';c.font='bold 54px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(n,w/2,h/2+3)}),roughness:.5,metalness:.2})
 const rollerM=M(0x101112,.75,.02,null),slotM=M(0x050606,.95,0,null)
 return [0,1].map(ti=>{
  const cars=[]
  for(let k=0;k<CARS;k++){
   const car=new T.Group();world.add(car)
   car.matrixAutoUpdate=false
   // The running gear under it: chassis.js.
   for(const o of chassis.car(k))car.add(o)
   {const rb=new T.Mesh(rowBeamGeo,rowBeamM),kl=new T.Mesh(keelGeo,rowBeamM);rb.castShadow=kl.castShadow=true;rb.receiveShadow=true;car.add(rb,kl)}
   if(k===0){const n=new T.Mesh(new T.PlaneGeometry(3.28,beamY1-beamY0-.02),noseM);n.position.set(beamF+.016,(beamY0+beamY1)/2,0);n.rotation.y=pi/2;car.add(n)}
   // The beam ends: number plate, casters front and rear, the flash.
   const pm=plateM((ti+1)+'.'+(k+1))
   for(const side of [-1,1]){
    B(car,chassisM,seatX+.1,(beamY0+beamY1)/2-.005,side*(beamEnd+.02),.4,.17,.03)
    const n=new T.Mesh(new T.PlaneGeometry(.08,.04),pm);n.position.set(seatX+.215,beamY1-.045,side*(beamEnd+.0365));n.rotation.y=side<0?pi:0;car.add(n)
    for(const [x,y] of [[.235,.072],[-.02,.07]]){const o=new T.Mesh(new T.CircleGeometry(.009,12),slotM);o.position.set(seatX+x,beamY0+y,side*(beamEnd+.0362));o.rotation.y=side<0?pi:0;car.add(o)}
    for(const [x,r] of [[.24,.034],[.13,.043],[.015,.034]]){
     B(car,slotM,seatX+x,beamY0+.03,side*(beamEnd+.0355),r*2.15,.042,.002)
     const o=new T.Mesh(new T.CylinderGeometry(r,r,.026,18),rollerM);o.position.set(seatX+x,beamY0+.029,side*(beamEnd+.042-r*.62));car.add(o)
    }
    for(const x of [seatX-.1,seatX+.3]){
     B(car,chassisM,x,floorLocal+.085,side*(beamEnd-.05),.05,.07,.055)
     const c=new T.Mesh(casterG,casterM);c.rotation.x=pi/2;c.position.set(x,floorLocal+.054,side*(beamEnd-.05));car.add(c)
     const h=new T.Mesh(wHubGeo,metalM);h.rotation.x=pi/2;h.scale.set(.32,.46,.32);h.position.copy(c.position);car.add(h)
    }
    for(const [m,g] of flashes){const o=new T.Mesh(g,m);o.position.set(seatX-.045,floorLocal+.09,side>0?beamEnd-.01:-beamEnd-.04);o.castShadow=true;car.add(o)}
   }
   if(k<CARS-1){
    const w=new T.Mesh(wingG,wingM);w.position.set(seatX-.1,floorLocal,0);w.castShadow=w.receiveShadow=true;car.add(w)
    for(const side of [-1,1]){
     const dc=new T.Mesh(decalG,decalM);dc.position.set(seatX-.1-.17,floorLocal+.276,side*1.02);dc.rotation.order='YXZ';dc.rotation.set(-(pi/2-.24),-pi/2,side*.17);car.add(dc)
     B(car,chassisM,(aisleA+aisleB)/2,aisleY-.03,side*(station.edge-.12),aisleA-aisleB,.07,.08)
    }
    const pl=new T.Mesh(aisleG,aisleM);pl.position.set((aisleA+aisleB)/2,aisleY-.0185,0);pl.receiveShadow=true;car.add(pl)
   }else{
    const o=new T.Mesh(tailG,wingM);o.castShadow=o.receiveShadow=true;car.add(o)
    B(car,chassisM,beamR-.1,floorLocal+.02,0,.16,.46,.24);B(car,chassisM,beamR-.12,floorLocal-.32,0,.2,.2,.5)
    for(const side of [-1,1]){const b=new T.Mesh(new T.CylinderGeometry(.06,.07,.14,18),chassisM);b.rotation.z=pi/2;b.position.set(beamR-.24,floorLocal-.32,side*.09);car.add(b)}
   }
   for(const o of sockets(M))car.add(o)                 // for the battery pack: evacgear.js
   fuse(car)
   for(const [m,g] of rowGeo){const o=levelled(new T.Mesh(g,m),far);o.castShadow=o.receiveShadow=true;car.add(o)}
   const reach=new T.Sphere(V(seatX,seatY+1.1,0),2.7),belts=makeBelts(car,reach)
   const vests=vestGeo.map(([m,g])=>{const o=levelled(new T.InstancedMesh(g,m,SEATS),far);o.castShadow=o.receiveShadow=true;o.boundingSphere=reach;car.add(o);return o}),bibs=makeBibs(car,reach)
   vests.push(...bibs.all)
   const seats=[]
   for(let i=0;i<SEATS;i++){
    const seat=new T.Group();seatOf(i).decompose(seat.position,seat.quaternion,seat.scale);car.add(seat)
    let was=null,laid=null
    // body: how the rider's own body shapes it (fit.js), or nothing.
    seats.push({seat,bib(knots,wide){if(laid!==knots){laid=knots;bibs.lay(i,knots,wide)}},pose(turn,x){
     if(turn!==was){was=turn;const m=seatOf(i).multiply(place(hinge.x,hinge.y,hinge.z,turn));for(const o of vests){o.setMatrixAt(i,m);o.instanceMatrix.needsUpdate=true}}
     poseBelt(belts[i],x.belt??(x.buckled?1:0),turn,x.tug||0)
    }})
   }
   cars.push({car,seats})
  }
  // Its wheels, and the dogs over the chain and the rack.
  cars.gear=chassis.gear()
  return cars
 })
}
