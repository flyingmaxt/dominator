// El Toro's trains: two of six cars, three rows of two (Intamin, 2006). Dark
// wood in gray steel frames, bright tread plate on the sills between the rows,
// a bull's head on the nose. The seats and lap bars are seat.js.
//
// Car space: x forward from the car's middle, y up from the top of the rails,
// z to the right. The sides are read off the second front-row video's views of
// the parked train, scaled by the rows and heights measured in the 2006
// photograph; the wheels and what hangs below the frames are hidden in every
// picture and follow the maker's other wooden coasters (REALISM.md).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {levelled} from '../../engine/lod.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {loft,chaikin,pipe,patch,crisp,place,facing,mirrored} from '../../engine/shapes.js'
import {CARS,CAR,PERCAR,SEATS,PITCH,seatZ,hook} from './track.js'
import {kit,paintwork} from './paint.js'
import {prep} from './wood.js'
import {seatKit,restraintKit,seatMatrix,rowIn,up,hinge,belt,floorY,angle,panY} from './seat.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
const extruded=(pts,t,z)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:t,bevelEnabled:false}).translate(0,0,z-t/2)

export const wide=.752,railY=0,seatsPerCar=PERCAR*SEATS
export const low=.05,sill=.26,tubTop=r=>.335+up(r),armTop=r=>.6+up(r)
const strip=.03                          // the frames' flat bars
const nose={x0:1.235,x1:1.415,top:.655,half:.69}
// The wheels: on the straps, against the rails' outside, under their edges.
export const wheels={load:{r:.14,w:.07,x:[-1,.93],z:.645},guide:{r:.075,w:.05,x:[-1,.93],y:-.16,z:.8},stop:{r:.075,w:.05,x:[-1,.93],y:-.385,z:.665}}

// ---- What is drawn from one picture: wood, tread plate, letters. A sheet of
// 1024 with its parts at fixed places; [x, y, w, h].
const sheet={wood:[0,0,512,512],plate:[512,0,512,512],crimson:[0,512,512,512],oval:[512,512,512,512]}
function picture(canvasTex){
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 return canvasTex(1024,1024,(g,W,H)=>{
  g.fillStyle='#2b1c17';g.fillRect(0,0,512,512)
  for(let i=0;i<4;i++){const y=i*128,v=.85+rnd()*.35;g.fillStyle=`rgb(${43*v|0},${28*v|0},${23*v|0})`;g.fillRect(0,y,512,128);for(let k=0;k<120;k++){g.fillStyle=`rgba(${rnd()<.55?'12,7,5':'96,66,52'},${.08+rnd()*.22})`;g.fillRect(rnd()*512-60,y+rnd()*128,60+rnd()*300,.8+rnd()*1.8)}g.fillStyle='rgba(6,3,2,.9)';g.fillRect(0,y,512,3)}
  const tread=(x0,y0,base,lo,hi)=>{g.fillStyle=base;g.fillRect(x0,y0,512,512);for(let y=0;y<16;y++)for(let x=0;x<16;x++){g.save();g.translate(x0+x*32+16,y0+y*32+16);g.rotate((x+y)%2?.785:-.785);g.fillStyle=lo;g.fillRect(-11,-3,24,9);g.fillStyle=hi;g.fillRect(-12,-4,24,7);g.restore()}for(let i=0;i<60;i++){g.fillStyle=`rgba(${rnd()<.5?'255,255,255':'20,20,20'},${rnd()*.06})`;const s=20+rnd()*90;g.fillRect(x0+rnd()*(512-s),y0+rnd()*(512-s),s,s)}}
  tread(512,0,'#a9adb0','#6d7275','#dfe3e5');tread(0,512,'#5a1220','#360810','#823036')
  g.fillStyle='#000';g.fillRect(512,512,512,512)
  // Four ovals: train and car on white.
  for(let i=0;i<12;i++){const x=512+(i%4)*128+64,y=512+(i>>2)*170+85;g.fillStyle='#17181a';g.beginPath();g.ellipse(x,y,56,80,0,0,7);g.fill();g.fillStyle='#eeefea';g.beginPath();g.ellipse(x,y,51,75,0,0,7);g.fill();g.fillStyle='#17181a';g.textAlign='center';g.font='bold 62px Georgia';g.fillText(i<6?'A':'B',x,y-6);g.fillText(i%6+1,x,y+52)}
 })
}
// A quad on four corners: bottom left, bottom right, top right, top left, as
// seen from outside, over a part of the sheet; u0..v1 in meters of the part.
const quad=(q,[x,y,w,h],u=1,v=1,[a,b]=[0,0])=>{const g=new T.BufferGeometry(),c=[[a,b],[a+u,b],[a+u,b+v],[a,b+v]].map(([p,s])=>[(x+p*w)/1024,1-(y+h-s*h)/1024]),i=[0,1,2,0,2,3];g.setAttribute('position',new T.Float32BufferAttribute(i.flatMap(k=>q[k]),3));g.setAttribute('uv',new T.Float32BufferAttribute(i.flatMap(k=>c[k]),2));g.computeVertexNormals();return g}

// ---- One side of a car. A framed panel lies in a plane z: outline points
// [x,y] counter-clockwise seen from outside, bars along its edges, wood
// between, rivets at the corners and halfway; d: the diagonal's ends.
function panel(k,pics,s,z,pts,d=null,{bars=strip,t=.014}={}){
 const flat=(a,b,w,o=0)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l*w/2,ny=dx/l*w/2;return extruded([[a[0]+nx,a[1]+ny],[a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],[b[0]+nx,b[1]+ny]],t+o,s*(z-t/2+o/2))}
 const n=pts.length,cx=pts.reduce((a,p)=>a+p[0],0)/n,cy=pts.reduce((a,p)=>a+p[1],0)/n
 const inset=pts.map((p,i)=>{const a=pts[(i+n-1)%n],b=pts[(i+1)%n];const e=(u,v)=>{const dx=v[0]-u[0],dy=v[1]-u[1],l=Math.hypot(dx,dy);return [-dy/l,dx/l,dx/l,dy/l]},[ax,ay]=e(a,p),[bx,by]=e(p,b),c=1+ax*bx+ay*by;return [p[0]+(ax+bx)/c*bars/2,p[1]+(ay+by)/c*bars/2]})
 for(let i=0;i<n;i++){const a=inset[i],b=inset[(i+1)%n];k.add('frame',flat(a,b,bars));const l=Math.hypot(b[0]-a[0],b[1]-a[1]),m=l>.4?2:1;for(let j=0;j<=m;j++){if(j===m)continue;const q=j/m;k.add('rivet',rod(.0065,.006,'z',mix(a[0],b[0],q),mix(a[1],b[1],q),s*(z+.001),8))}}
 if(d){k.add('frame',flat(d[0],d[1],bars*.9,-.002));for(const q of [.3,.7])k.add('rivet',rod(.0065,.006,'z',mix(d[0][0],d[1][0],q),mix(d[0][1],d[1][1],q),s*(z-.001),8))}
 // The wood: as one fan over the outline.
 const g=new T.BufferGeometry(),pos=[],uv=[],w=z-.006,[ux,uy,uw,uh]=sheet.wood,at=(p)=>{pos.push(p[0],p[1],s*w);uv.push((ux+clamp((p[0]-cx)/.9+.5,.01,.99)*uw)/1024,1-(uy+uh-clamp((p[1]-low)/.62,.01,.99)*uh)/1024)}
 for(let i=0;i<n;i++){const a=pts[i],b=pts[(i+1)%n];at([cx,cy]);s>0?(at(a),at(b)):(at(b),at(a))}
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();pics.push(g)
}
function sides(k,pics,ci){
 const rear=-CAR/2+.035
 for(const s of [-1,1]){
  for(let r=0;r<PERCAR;r++){
   const x=rowIn(r),a=Math.max(rear,x-.25),b=x+.324,t=tubTop(r),z=wide,flip=pts=>pts
   // The tub beside the seat, the strap across it falling to the front.
   panel(k,pics,s,z,flip([[a,low],[b,low],[b,t],[a,t]]),[[a+.03,t-.03],[b-.03,low+.03]])
   k.add('dull',box(b-a,t-low-.01,.012,(a+b)/2,(t+low)/2,s*(z-.022)))
   // Its rounded top and its ends.
   k.add('frame',crisp(loft([a,b].map(x1=>chaikin([[t-.008,z-.002],[t+.02,z-.012],[t+.024,z-.06],[t+.02,z-.13],[t-.03,z-.14],[t-.03,z-.004]],1).map(([y,q])=>[x1,y,s*q]))),40))
   for(const [xe,d] of [[a+.006,-1],[b-.006,1]])k.add('dull',box(.012,t-low,.13,xe,(t+low)/2,s*(z-.075)))
   // The armrest: a frame that falls away to the front.
   const h=armTop(r);panel(k,pics,s,z-.045,[[a+.01,t+.02],[x+.215,t+.02],[x+.045,h],[a+.03,h]],null,{bars:.026,t:.012})
   k.add('shell',crisp(loft([[a+.03,h],[x+.045,h],[x+.215,t+.03]].map(([x1,y])=>[[y-.05,z-.06],[y+.004,z-.052],[y+.004,z-.13],[y-.05,z-.13]].map(([y1,q])=>[x1,y1,s*q]))),40))
   // The sill in front: tread plate, a low panel under it.
   const c=r?rowIn(r-1)-.25:nose.x0-.02,y=sill+.02*r
   panel(k,pics,s,z,[[b,low],[c,low],[c,y],[b,y]],null)
   k.add('dull',box(c-b,.02,.15,(b+c)/2,y-.012,s*(z-.076)))
   const e=[[b,y+.001,s*z],[c,y+.001,s*z],[c,y+.001,s*(z-.16)],[b,y+.001,s*(z-.16)]];pics.push(facing(quad(e,sheet.plate,(c-b)/.62,.26,[.05,.1]),[0,1,0]))
   k.add('frame',box(c-b,.03,.012,(b+c)/2,y-.014,s*(z-.162)))
  }
  // Under it all the lower edge, turned in.
  k.add('dull',crisp(loft([rear,nose.x0+.05].map(x=>[[low+.002,wide-.002],[low-.03,wide-.05],[low-.035,wide-.16],[low+.002,wide-.16]].map(([y,z])=>[x,y,s*z])))))
 }
}
// The floor between the tubs, a step in it at every row, and the panel behind
// the last one.
function inside(k,pics){
 for(let r=0;r<PERCAR;r++){
  const b=rowIn(r)+.3,c=r?rowIn(r-1)-.24:nose.x0-.03,y=floorY+.02*r+.02,z=wide-.165
  pics.push(facing(quad([[b-.1,y,z],[c,y,z],[c,y,-z],[b-.1,y,-z]],sheet.crimson,.6,.98,[.01,.01]),[0,1,0]))
  k.add('shellDark',box(c-b+.1,.03,2*z,(b-.1+c)/2,y-.018,0))
  for(const s of [-1,1])k.add('shellDark',box(c-b,sill+.02*r-y,.012,(b+c)/2,(sill+.02*r+y)/2,s*(z+.002)))
  // Under and behind each row the shell closes off the space to the next.
  const x=rowIn(r)-.262;k.add('shell',crisp(loft([[y-.02,x+.1],[panY+up(r)-.06,x+.06],[panY+up(r)+.1,x+.015]].map(([h,q])=>[[q,h,-.6],[q+.03,h,-.6],[q+.03,h,.6],[q,h,.6]]))))
 }
}
// ---- Under the floor: the car's two side members, the axles, the fin the
// brakes close on, the flat bars the drive tires press on, the coupling.
function chassis(k,front,last){
 for(const s of [-1,1]){k.add('iron',box(CAR-.1,.09,.06,-.02,-.075,s*.34));for(const x of wheels.load.x){k.add('iron',box(.2,.12,.16,x,-.03,s*.44));k.add('iron',box(.16,.05,.34,x,-.05,s*.66).translate(0,0,s*.0));k.add('iron',box(.13,.34,.03,x,-.22,s*.845));k.add('iron',box(.11,.03,.2,x,-.4,s*.76));k.add('bolt',rod(.02,.02,'z',x,wheels.load.r,s*.69,8))}}
 for(const x of [-1.1,-.45,.25,.95])k.add('iron',box(.08,.07,.74,x,-.085,0))
 k.add('fin',box(CAR-.03,.13,.012,0,-.12,.27));k.add('iron',box(CAR-.2,.03,.05,0,-.05,.27))
 k.add('fin',box(CAR-.03,.012,.17,0,.0+-.018,-.22))
 k.add('iron',rod(.028,.34,'x',-CAR/2-.02,-.08,0,14));k.add('iron',chip(.12,.1,.12,.012,-CAR/2+.08,-.08,0))
 if(front){const x=1.4585-.2-.0,h=1.2585;k.add('iron',box(.16,.05,.1,h-.02,-.1,0));k.add('steel',extruded([[-.04,0],[.05,0],[.05,-.03],[.012,-.075],[-.03,-.09],[-.01,-.05],[-.04,-.03]],.045,0).translate(h-.02,-.1,0));k.add('iron',box(.24,.12,.14,1.36,-.06,0));for(const y of [-.03,.03])for(const z of [-.05,.05])k.add('bolt',rod(.011,.012,'x',1.482,-.06+y,z,6))
  // The amber lamp under the nose.
  k.add('iron',rod(.08,.05,'x',1.5,-.055,0,24));k.add('lamp',rod(.073,.02,'x',1.532,-.055,0,24,.068))}
}
// ---- The front of a car: a box across it, dark pads toward the riders; on
// the first car the nose with the bull on it, its lower corners cut.
function bulkhead(k,pics,front,n){
 const {x0,x1,top,half}=nose,h=front?top:.5,x=front?x1:x0+.09
 // Across the front: one framed panel with two straps; panel() builds along x,
 // so it is made there and turned.
 {const q=kit(),pic=[],w=half,y0=low+.02;panel(q,pic,1,0,[[-w,y0],[w,y0],[w,h],[-w,h]],null,{bars:.036})
  if(front)for(const s of [-1,1]){const a=[s*(w-.03),s>0?y0+.04:h-.04],b=[s*.08,s>0?.36:.44];const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l*.016,ny=dx/l*.016;q.add('frame',extruded([[a[0]+nx,a[1]+ny],[a[0]-nx,a[1]-ny],[b[0]-nx,b[1]-ny],[b[0]+nx,b[1]+ny]],.01,-.004))}
  const M=new T.Matrix4().makeRotationY(pi/2).setPosition(x,0,0);k.join(q,M);for(const g of pic)pics.push(g.applyMatrix4(M))}
 for(const s of [-1,1]){
  panel(k,pics,s,half,[[x0,low+.02],[x,low+.02],[x,h],[x0,h]],null,{bars:.026});k.add('dull',box(x-x0,h-low-.03,.01,(x+x0)/2,(h+low)/2,s*(half-.02)))
  if(front){
   // The lower corner: as wide as the sides, cut toward the front, the train's
   // letter and the car's number on it.
   const y0=low,y1=sill+.05,a=[x0-.02,wide],b=[x0+.06,wide],c=[x1-.01,half-.0],P=([p,q],y)=>[p,y,s*q]
   for(const [u,v] of [[a,b],[b,c]]){k.add('frame',facing(patch((i,j)=>P([mix(u[0],v[0],i),mix(u[1],v[1],i)],mix(y0,y1,j)),2,2),[.3,0,s]))}
   k.add('frame',facing(patch((i,j)=>{const e=[mix(a[0],c[0],i),mix(i<.45?wide:mix(wide,half,(i-.45)/.55),half-.02,j)];return P(e,y1)},4,1),[0,1,0]))
   const o=.004,on=(i,y)=>P([mix(b[0],c[0],i)+o*.4,mix(b[1],c[1],i)+o],y),[px,py]=[512+(n%4)*128+4,512+(n>>2)*170+2]
   const qd=s>0?[on(.12,y0+.045),on(.88,y0+.045),on(.88,y1-.03),on(.12,y1-.03)]:[on(.88,y0+.045),on(.12,y0+.045),on(.12,y1-.03),on(.88,y1-.03)];pics.push(quad(qd,[px,py,120,166]))
  }
 }
 // The top: gray, a ribbed dark strip along it.
 k.add('frame',chip(x-x0+.01,.028,2*half+.01,.006,(x+x0)/2,h+.006,0));if(front){k.add('dull',box(.09,.004,2*half-.1,(x+x0)/2,h+.0215,0));for(let i=0;i<4;i++)k.add('frame',box(.006,.004,2*half-.1,(x+x0)/2-.036+i*.024,h+.024,0))}
 // Toward row 1: black pads with bolts, bowed over the knees.
 for(const s of [-1,1]){const zc=s*.325;k.add('kick',crisp(loft([[floorY+.05,.0],[floorY+.12,.03],[.2,.045],[.34,.04],[h-.1,.03],[h-.04,.006]].map(([y,o])=>chaikin([[x0+.01,-.3],[x0-o*.6,-.3],[x0-o-.012,-.24],[x0-o-.012,.24],[x0-o*.6,.3],[x0+.01,.3]],1).map(([p,q])=>[p,y,zc+q]))),50))
  for(const y of [.1,.27,.44])for(const z of [-.24,0,.24])if(y<h-.06)k.add('bolt',rod(.0085,.012,'x',x0-.052,y,zc+z,8))}
}
// The bull: a long dark head, brass over the brow and muzzle, cream horns out
// to the sides and up above the nose's top.
function bull(k){
 const L=kit(),x0=nose.x1
 // Down the face from the poll: y, how far it stands out, half width, depth.
 const rows=[[.655,.05,.05,.04],[.63,.1,.1,.09],[.59,.135,.128,.12],[.545,.155,.13,.14],[.5,.168,.112,.15],[.45,.182,.09,.155],[.4,.196,.078,.155],[.355,.206,.079,.15],[.315,.208,.084,.14],[.285,.196,.078,.12],[.265,.165,.055,.08]]
 k.add('bull',loft(rows.map(([y,o,w,d])=>chaikin([[o,-w*.45],[o,w*.45],[o-.02,w*.86],[o-d*.45,w],[o-d,w*.8],[o-d,-w*.8],[o-d*.45,-w],[o-.02,-w*.86]],2).map(([x,z])=>[x0+x,y,z]))))
 k.add('gold',loft([[.618,.112,.006],[.6,.136,.022],[.55,.162,.032],[.48,.183,.025],[.41,.203,.021],[.37,.21,.024],[.35,.206,.008]].map(([y,o,w])=>chaikin([[o,-w],[o+.004,0],[o,w],[o-.04,w*1.2],[o-.04,-w*1.2]],2).map(([x,z])=>[x0+x,y,z]))))
 for(const s of [-1,1]){
  const S=pts=>pts.map(([x,y,z])=>[x0+x,y,s*z])
  k.add('horn',pipe(S([[.07,.6,.1],[.085,.615,.2],[.12,.625,.3],[.165,.66,.385],[.19,.73,.425],[.18,.8,.415]]),t=>mix(.047,.012,t**.85),34,14))
  k.add('gold',pipe(S([[.06,.6,.085],[.085,.612,.17]]),t=>mix(.044,.05,Math.sin(pi*clamp(t)))+.002,10,14))
  // Ear, brow, eye, nostril.
  k.add('bull',pipe(S([[.06,.545,.11],[.075,.53,.19],[.08,.5,.255]]),t=>.034*Math.sin(pi*clamp(.18+.8*t))+.003,14,8))
  k.add('gold',pipe(S([[.14,.56,.03],[.157,.566,.07],[.125,.545,.12]]),.016,10,8));k.add('eye',new T.SphereGeometry(.013,14,10).translate(x0+.135,.524,s*.088))
  k.add('hole',new T.SphereGeometry(.017,12,8).scale(.6,1,1).translate(x0+.204,.325,s*.044));k.add('gold',pipe(S([[.198,.348,.03],[.206,.352,.056],[.19,.32,.076]]),.01,10,8))
 }
 k.add('steel',new T.TorusGeometry(.034,.006,8,26).rotateY(pi/2).rotateZ(.25).translate(x0+.212,.278,0))
}

export function makeTrains({world,canvasTex}){
 const mat=paintwork(),far=[11,26],cells=[.022,.055],picM=new T.MeshStandardMaterial({map:picture(canvasTex),roughness:.42,metalness:.18,envMapIntensity:.8})
 const seats=kit();for(let j=0;j<seatsPerCar;j++)seats.join(seatKit(j))
 const kinds=['front','middle','last'].map(q=>{const k=kit(),pics=[];sides(k,pics);inside(k,pics);chassis(k,q==='front',q==='last');k.join(seats);return {k,pics,front:q==='front'}})
 const built=kinds.map(({k,pics,front})=>({front,pics,k}))
 for(const b of built)if(!b.front)bulkhead(b.k,b.pics,false,0)
 // The nose has the train's own letter: only the picture differs.
 const noses=[0,1].map(ti=>{const pics=[...built[0].pics],k=kit();bulkhead(k,pics,true,ti*6);if(!ti){built[0].k.join(k);bull(built[0].k)}return pics})
 const geo=built.map(b=>b.k.build(cells)),picG=built.map((b,i)=>i?mergeGeometries(b.pics):null),noseG=noses.map(p=>mergeGeometries(p)),barG=restraintKit().build(cells)
 // ---- The belts of a car: a strap and a stub a seat, drawn again when one
 // moves. q: 0 undone, 1 in its buckle; fat: how far a lap lifts it.
 const RIB=14,STUB=6,curve=new T.CatmullRomCurve3(Array.from({length:5},()=>V()),false,'centripetal'),short=new T.CatmullRomCurve3(Array.from({length:3},()=>V()),false,'centripetal'),tmp=V(),tan=V(),nrm=V(),sideV=V(),lift3=V()
 const strapM=new T.MeshStandardMaterial({vertexColors:true,roughness:.8,metalness:.05}),steelM=new T.MeshStandardMaterial({color:0x1b1c1e,roughness:.4,metalness:.4})
 const buckleG=prep([new RoundedBoxGeometry(.075,.022,.05,2,.005),box(.028,.004,.03,-.045,.004,0)])
 function makeBelts(car,reach){
  const one=(RIB+1+STUB+1)*4,g=new T.BufferGeometry(),idx=[],col=[]
  for(const a of ['position','normal'])g.setAttribute(a,new T.BufferAttribute(new Float32Array(seatsPerCar*one*3),3))
  for(let k=0;k<seatsPerCar;k++){let v=k*one;for(const n of [RIB,STUB]){for(let i=0;i<=n;i++){const red=n===RIB&&i>=RIB-1;for(let j=0;j<4;j++)red?col.push(.42,.02,.03):col.push(.022,.022,.024);if(i<n){const a=v+i*4;idx.push(a,a+4,a+1,a+1,a+4,a+5,a+2,a+3,a+6,a+3,a+7,a+6)}}v+=(n+1)*4}}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.boundingSphere=reach
  const web=new T.Mesh(g,strapM),tongues=new T.InstancedMesh(buckleG,steelM,seatsPerCar);web.castShadow=true;tongues.boundingSphere=reach;car.add(web,tongues)
  return Array.from({length:seatsPerCar},(_,k)=>({web,tongues,k,from:k*one,key:'',out:k%2?-1:1,M:seatMatrix(k)}))
 }
 function poseBelt(b,q,tug,fat){
  const key=q.toFixed(3)+tug.toFixed(3)+fat.toFixed(3);if(b.key===key)return;b.key=key
  const e=smooth(q),lift=Math.sin(pi*e),P=b.web.geometry.attributes.position,N=b.web.geometry.attributes.normal,shut=belt.shut(b.out),rest=belt.rest(b.out),s1=belt.stub(b.out),s0=belt.stubRest(b.out)
  curve.points.forEach((p,i)=>{p.set(...rest[i]).lerp(tmp.set(...shut[i]),e);if(i>1){p.y+=.1*lift*(i-1)/3+(tug*.05+fat*.55)*e*(i<4?1:.6);p.z+=fat*.5*e}else if(i)p.y+=fat*.3*e})
  short.points.forEach((p,i)=>{p.set(...s0[i]).lerp(tmp.set(...s1[i]),e);if(i){p.y+=(tug*.03+fat*.35)*e;p.z+=fat*.3*e}})
  curve.updateArcLengths();short.updateArcLengths();let v=b.from
  for(const [c,n] of [[curve,RIB],[short,STUB]])for(let i=0;i<=n;i++){
   c.getPoint(i/n,tmp);c.getTangent(i/n,tan)
   // Its width lies level along the thigh; its face away from the lap.
   sideV.set(0,-.22,.975).addScaledVector(tan,-tan.dot(sideV)).normalize();nrm.crossVectors(tan,sideV).normalize();if(nrm.y<0)nrm.negate();sideV.crossVectors(nrm,tan).normalize()
   for(let k=0;k<4;k++){const f=k<2?1:-1,w=k%2?1:-1;lift3.copy(tmp).addScaledVector(nrm,f*.0015).addScaledVector(sideV,w*belt.half).applyMatrix4(b.M);P.setXYZ(v,lift3.x,lift3.y,lift3.z);lift3.copy(nrm).multiplyScalar(f).transformDirection(b.M);N.setXYZ(v,lift3.x,lift3.y,lift3.z);v++}
  }
  P.needsUpdate=N.needsUpdate=true
  short.getPoint(1,tmp);short.getTangent(1,tan);tan.normalize();sideV.set(0,-.22,.975).addScaledVector(tan,-tan.dot(sideV)).normalize();nrm.crossVectors(sideV,tan);if(nrm.y<0){nrm.negate();sideV.negate()}
  b.tongues.setMatrixAt(b.k,new T.Matrix4().makeBasis(tan.clone().negate(),nrm,sideV.clone().negate()).setPosition(tmp).premultiply(b.M));b.tongues.instanceMatrix.needsUpdate=true
 }
 // ---- The wheels.
 const wheelG=(()=>{const k=kit(),spin=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),26).rotateX(pi/2);k.add('tread',spin([[.82,-.5],[.96,-.5],[1,-.38],[1,.38],[.96,.5],[.82,.5]]));k.add('hub',spin([[.001,-.4],[.3,-.4],[.36,-.2],[.72,-.2],[.8,-.47],[.82,-.47],[.82,.47],[.8,.47],[.72,.2],[.36,.2],[.3,.4],[.001,.4]]));for(let i=0;i<6;i++){const a=i*pi/3;for(const s of [-1,1])k.add('bolt',box(.06,.06,.06,.22*Math.cos(a),.22*Math.sin(a),s*.42))}return k.build([.2,.5])})()
 const local=[];for(let k=0;k<CARS;k++)for(const s of [-1,1])for(const e of [0,1]){const {load,guide,stop}=wheels
  local.push({k,r:load.r,dir:-1,m:new T.Matrix4().makeTranslation(load.x[e],load.r,s*load.z),scale:V(load.r,load.r,load.w)})
  local.push({k,r:stop.r,dir:1,m:new T.Matrix4().makeTranslation(stop.x[e],stop.y,s*stop.z),scale:V(stop.r,stop.r,stop.w)})
  local.push({k,r:guide.r,dir:s,m:new T.Matrix4().makeRotationX(-pi/2).setPosition(guide.x[e],guide.y,s*guide.z),scale:V(guide.r,guide.r,guide.w)})}
 const c0=V(),turned=new T.Matrix4(),size=new T.Matrix4(),res=new T.Matrix4()
 function gear(){
  const o=levelled(new T.InstancedMesh(wheelG,mat,local.length),[16,34]);o.castShadow=o.receiveShadow=true;o.boundingSphere=new T.Sphere(V(),12);world.add(o);let was=null
  return {update(cars,s){
   const e=cars.map(c=>c.car.matrix.elements),key=e.reduce((a,m)=>a+m[12]*3+m[13]*7+m[14]*11,s);if(key===was)return;was=key
   c0.setFromMatrixPosition(cars[3].car.matrix)
   local.forEach((l,i)=>{turned.makeRotationZ(l.dir*s/l.r);size.makeScale(l.scale.x,l.scale.y,l.scale.z);res.copy(cars[l.k].car.matrix).multiply(l.m).multiply(turned).multiply(size);res.elements[12]-=c0.x;res.elements[13]-=c0.y;res.elements[14]-=c0.z;o.setMatrixAt(i,res)})
   o.instanceMatrix.needsUpdate=true;o.position.copy(c0)
  }}
 }
 const bm=new T.Matrix4()
 return [0,1].map(ti=>{
  const cars=[]
  for(let c=0;c<CARS;c++){
   const car=new T.Group();car.matrixAutoUpdate=false;world.add(car);const kind=!c?0:c===CARS-1?2:1
   const o=levelled(new T.Mesh(geo[kind],mat),far);o.castShadow=o.receiveShadow=true;car.add(o)
   const d=new T.Mesh(kind?picG[kind]:noseG[ti],picM);d.receiveShadow=true;d.castShadow=true;car.add(d)
   const reach=new T.Sphere(V(0,.5,0),1.9),bars=levelled(new T.InstancedMesh(barG,mat,seatsPerCar),far);bars.castShadow=bars.receiveShadow=true;bars.boundingSphere=reach;car.add(bars)
   const belts=makeBelts(car,reach),list=[]
   for(let i=0;i<seatsPerCar;i++){
    const seat=new T.Group(),M=seatMatrix(i);M.decompose(seat.position,seat.quaternion,seat.scale);car.add(seat);let was=null
    list.push({seat,pose(turn,x){
     if(turn!==was){was=turn;bars.setMatrixAt(i,bm.copy(M).multiply(place(hinge.x,hinge.y,hinge.z,angle(turn))));bars.instanceMatrix.needsUpdate=true}
     poseBelt(belts[i],x.belt??(x.buckled?1:0),x.tug||0,x.p?clamp((1-(x.p.stop??1))*.35,0,.09):0)
    }})
   }
   cars.push({car,seats:list,parts:{body:o,bars,pic:d}})
  }
  cars.gear=gear()
  return cars
 })
}
