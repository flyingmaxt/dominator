// Ka's four trains: green, dark blue, teal and orange, each of four cars with
// two rows of two and a last one with a single row before its long rounded
// tail. The seats and restraints are seat.js.
//
// Car space: x forward from the car's middle, y up from the top of the rails,
// z to the right. Bodies, nose, tail, sills and the one bogie at the rear of
// every car (the first has another in front) are off the photographs; the
// chassis behind the side panels is not seen in any and is an estimate, and
// so are the colors on the teal train's nose.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {levelled} from '../../engine/lod.js'
import {loft,chaikin,patch,crisp,facing} from '../../engine/shapes.js'
import {CARS,carOffset,rowIn} from './track.js'
import {gauge,railR} from './steel.js'
import {kit,kits,paintwork} from './paint.js'
import {prep} from '../../engine/along.js'
import {seatKit,restraintKit,seatMatrix,inward,hinge,strap,belt,floorY} from './seat.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
export const seatsIn=c=>c===CARS-1?2:4
export const sill=.665,wide=.81,inside=.6
const rear=-.955,front=.93,low=.15
// Where the bogies stand along a car.
export const axle={rear:-.79,front:.97}
export const wheels={load:{r:.105,w:.07},guide:{r:.105,w:.062,y:-railR,z:gauge+railR+.105},stop:{r:.06,w:.05,y:-2*railR-.062}}

// ---- What is drawn: a sheet with the side panel, tread plate and the
// headrest's sticker; and for each train the skin of its nose.
const sheet={side:[0,0,1024,256],tread:[0,256,512,256],sticker:[512,256,512,256]}
function drawn(canvasTex){
 let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 return canvasTex(1024,512,(g)=>{
  // Teal frame, a sun at each end, tiger stripes between on orange-brown.
  g.fillStyle='#0f5f66';g.fillRect(0,0,1024,256);g.strokeStyle='#c98a32';g.lineWidth=8;g.strokeRect(10,10,1004,236);g.lineWidth=3;g.strokeRect(24,24,976,208)
  for(const x of [92,932]){g.save();g.translate(x,128);g.fillStyle='#c98a32';for(let i=0;i<16;i++){g.rotate(pi/8);g.beginPath();g.moveTo(-9,-34);g.lineTo(0,-70);g.lineTo(9,-34);g.fill()}g.beginPath();g.arc(0,0,34,0,7);g.fill();g.fillStyle='#0f5f66';g.beginPath();g.arc(0,0,22,0,7);g.fill();g.fillStyle='#e2ac4a';g.beginPath();g.arc(0,0,12,0,7);g.fill();g.restore()}
  g.save();g.beginPath();g.rect(166,38,692,180);g.clip();g.fillStyle='#b9702a';g.fillRect(166,38,692,180)
  for(let x=160;x<880;x+=23){const w=8+rnd()*8,a=(rnd()-.5)*22,b=(rnd()-.5)*18;g.fillStyle=rnd()<.8?'#2b1a10':'#4a2c14';g.beginPath();g.moveTo(x,34);g.bezierCurveTo(x+a,90,x+b,150,x+a*.6,222);g.lineTo(x+a*.6+w*.5,222);g.bezierCurveTo(x+b+w*1.5,150,x+a+w*1.3,90,x+w,34);g.fill()}
  g.restore();g.strokeStyle='#d79b45';g.lineWidth=5;g.strokeRect(166,38,692,180)
  // Silver tread plate, worn darker along its middle.
  g.fillStyle='#a9adb0';g.fillRect(0,256,512,256);for(let y=0;y<8;y++)for(let x=0;x<16;x++){g.save();g.translate(x*32+16,256+y*32+16);g.rotate((x+y)%2?.785:-.785);g.fillStyle='#6d7275';g.fillRect(-11,-3,24,9);g.fillStyle='#dfe3e5';g.fillRect(-12,-4,24,7);g.restore()}
  for(let i=0;i<40;i++){g.fillStyle=`rgba(30,30,30,${rnd()*.07})`;g.fillRect(rnd()*512,320+rnd()*110,60+rnd()*160,14)}
  g.fillStyle='#f3f3ef';g.fillRect(512,256,512,256);g.fillStyle='#17181a';g.fillRect(512,256,512,44);g.fillRect(526,316,92,120);g.fillStyle='#f3f3ef';g.beginPath();g.arc(572,350,18,0,7);g.fill();g.fillRect(556,368,34,56);g.fillStyle='#fff';g.font='bold 34px Arial';g.textAlign='center';g.fillText('WARNING',768,291);g.fillStyle='#444';for(let i=0;i<8;i++)g.fillRect(640,322+i*21,340-(i*67%110),9)
 })
}
// u across the nose from its left edge over the top, v from the seats forward.
const noses=[['#0c2f5e','#17a5a6','#18b030'],['#2fb045','#1a7fb0','#0f3767'],['#0c2c55','#46c23a','#1a96ab'],['#0c2c55','#17a5a6','#ea5f12']]
const noseTex=(canvasTex,[panel,rim,body])=>canvasTex(1024,1024,(g,W,H)=>{
 g.fillStyle=body;g.fillRect(0,0,W,H)
 const bell=(o)=>{g.beginPath();g.moveTo(W*(.235-o),-10);g.bezierCurveTo(W*(.215-o),H*.2,W*(.29-o),H*.34,W*(.36-o),H*.44);g.bezierCurveTo(W*(.42-o),H*.55,W*(.455-o),H*.68,W*(.462-o),H*1.02);g.lineTo(W*(.538+o),H*1.02);g.bezierCurveTo(W*(.545+o),H*.68,W*(.58+o),H*.55,W*(.64+o),H*.44);g.bezierCurveTo(W*(.71+o),H*.34,W*(.785+o),H*.2,W*(.765+o),-10);g.closePath()}
 bell(.03);g.fillStyle=rim;g.fill();bell(0);g.fillStyle=panel;g.fill()
 // Claw marks under the name.
 g.save();g.translate(W/2,H*.2);g.strokeStyle='#ee7a1c';g.lineCap='round'
 for(const [x,y,l] of [[-150,34,170],[-60,42,215],[40,38,230],[150,16,120]]){g.lineWidth=5;g.beginPath();g.moveTo(x-l*.46,y+40);g.quadraticCurveTo(x,y+4,x+l*.55,y-64);g.stroke();g.lineWidth=2;g.beginPath();g.moveTo(x-l*.4,y+54);g.quadraticCurveTo(x+8,y+16,x+l*.6,y-52);g.stroke()}
 g.transform(1,0,-.12,1,0,0);g.font='italic 900 92px "Trebuchet MS", Impact, sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.strokeStyle='#1a0f06';g.lineWidth=16;g.strokeText('kingda ka',0,0,430);const q=g.createLinearGradient(0,-40,0,40);q.addColorStop(0,'#ffe89a');q.addColorStop(1,'#e8a51e');g.fillStyle=q;g.fillText('kingda ka',0,0,430);g.restore()
 g.fillStyle='#8c9296';for(const [x,y] of [[.36,.045],[.64,.045],[.33,.3],[.67,.3],[.5,.33]]){g.beginPath();g.arc(W*x,H*y,7,0,7);g.fill()}
})
// A quad on four corners over a part of the sheet: bottom left, bottom right,
// top right, top left, as seen from outside.
const quad=(q,[x,y,w,h],[u0,u1,v0,v1]=[0,1,0,1])=>{const g=new T.BufferGeometry(),c=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([p,s])=>[(x+p*w)/1024,1-(y+h-s*h)/512]),i=[0,1,2,0,2,3];g.setAttribute('position',new T.Float32BufferAttribute(i.flatMap(k=>q[k]),3));g.setAttribute('uv',new T.Float32BufferAttribute(i.flatMap(k=>c[k]),2));g.computeVertexNormals();return g}

// ---- The nose: sections across it, boxy at the seats, rounder forward.
const nose={x0:.93,x1:2.45,top:.735,half:.665,bottom:.055}
const noseAt=t=>({W:nose.half*(1+.06*Math.sin(pi*t*.8))*(1-t**7)**(1/2.6),H:nose.bottom+(nose.top-nose.bottom)*(1-.3*t**1.6)*(1-t**5.5)**(1/2.3),n:mix(5.5,3.6,t)})
const noseP=(u,t,o=0)=>{const {W,H,n}=noseAt(t),a=pi*(1-u),c=Math.cos(a),s=Math.sin(a);return [mix(nose.x0,nose.x1,t)+o*t,nose.bottom+(H-nose.bottom)*Math.abs(s)**(2/n)+o*s,Math.sign(c)*Math.abs(c)**(2/n)*W+o*c]}
function noseSkin(){
 // Even steps along the skin, so that the picture is not stretched.
 const NU=48,NV=30,us=[],pos=[],uv=[],idx=[];{const n=400,l=[0];for(let i=1;i<=n;i++){const a=noseP((i-1)/n,.25),b=noseP(i/n,.25);l.push(l[i-1]+Math.hypot(a[1]-b[1],a[2]-b[2]))}for(let k=0;k<=NU;k++){const w=l[n]*k/NU;let i=1;while(i<n&&l[i]<w)i++;us.push((i-1+(w-l[i-1])/(l[i]-l[i-1]||1))/n)}}
 for(let j=0;j<=NV;j++){const t=.999*(1-(1-j/NV)**1.7);for(let i=0;i<=NU;i++){pos.push(...noseP(us[i],t));uv.push(1-i/NU,(1-t)**.8)}}
 for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i,b=a+1,c=a+NU+1,d=c+1;idx.push(a,b,c,b,d,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return facing(g,null,[1.2,.1,0])
}
function noseKit(k){
 // Its rim toward the seats, its inside, the opening for the lamp, slots.
 const e=t=>Array.from({length:33},(_,i)=>noseP(i/32,t))
 k.add('iron',facing(patch((u,v)=>{const [x,y,z]=noseP(u,.02);return [x,mix(y,nose.bottom+.02,v),z*mix(1,.98,v)]},32,1),[-1,0,0]))
 const x=2.35,y=.18;k.add('hole',rod(.1,.16,'x',x,y,0,30,.094));k.add('lamp',rod(.07,.03,'x',x+.083,y,0,30,.066));k.add('iron',rod(.082,.02,'x',x+.076,y,0,30));for(let i=0;i<19;i++){const a=i*2.4,r=.0135*Math.sqrt(i);k.add('lamp',rod(.0075,.008,'x',x+.1,y+Math.sin(a)*r,Math.cos(a)*r,8))}
 for(const s of [-1,1])k.add('hole',box(.3,.14,.045,2.3,.11,s*.265))
 k.add('dark',box(1.3,.02,1.1,1.58,nose.bottom-.0,0));k.add('dark',box(.18,.02,.7,2.25,nose.bottom,0))
}
// ---- The tail: a long lid behind the last seats, round at its end, open
// below in the middle.
const tail={x0:-.05,x1:-1.65,top:.675,half:.745,bottom:.13}
function tailKit(k){
 const at=(u,t)=>{const x=mix(tail.x0,tail.x1,t),W=mix(inside-.01,tail.half,smooth((-.8-x)/.12))*(1-t**7)**(1/3),H=tail.bottom+(tail.top-tail.bottom)*(.985-.05*t)*(1-Math.max(0,(t-.35)/.65)**3)**(1/2.6),n=mix(7,3.4,smooth(t*1.2)),a=pi*u,c=Math.cos(a),s=Math.sin(a);return [x,tail.bottom+(H-tail.bottom)*Math.abs(s)**(2/n),Math.sign(c)*Math.abs(c)**(2/n)*W]}
 k.add('body',facing(patch((u,v)=>at(u,.999*(1-(1-v)**1.6)),40,26),null,[-.7,.1,0]))
 k.add('hole',box(.2,.24,.4,-1.55,.22,0));k.add('iron',box(.04,.17,.16,-1.64,.23,0));k.add('dark',box(1.35,.02,1.2,-.77,tail.bottom+.005,0))
 for(const s of [-1,1])for(let i=0;i<5;i++)k.add('bolt',rod(.011,.006,'y',-.6-i*.13,at(.5-s*.13,(.55+i*.13)/1.6)[1]+.002,s*.24,10))
 for(let i=0;i<7;i++)k.add('bolt',rod(.011,.006,'y',-.52,at(.5,.33)[1]+.002,-.54+i*.18,10))
}
// ---- Sides, floor and what carries them. last: the car with one row.
function hull(k,pics,ci){
 const last=ci===CARS-1,a=last?-.9:rear,b=front
 for(const s of [-1,1]){
  // The sill: a box standing out over the side, its front end cut back.
  const ring=(x,w,h)=>chaikin([[sill,s*(inside+.01)],[sill,s*(w-.012)],[sill-.02,s*w],[sill-h+.03,s*w],[sill-h,s*(w-.05)],[sill-h,s*(inside+.01)]],1).map(([y,z])=>[x,y,z])
  k.add('body',crisp(loft([ring(a,wide-.03,.15),ring(a+.05,wide,.2),ring(b-.11,wide,.2),ring(b-.03,wide-.01,.18),ring(b,wide-.05,.13)]),42))
  k.add('body',box(b-a-.03,.33,.03,(a+b)/2,.31,s*.735));k.add('body',box(b-a-.03,.03,.14,(a+b)/2,low+.012,s*.68))
  for(const x of [a+.02,b-.02])k.add('body',box(.03,.34,.14,x,.315,s*.68))
  const z=s*.7515,x0=a+.1,x1=b-.1,q=s>0?[[x0,.17,z],[x1,.17,z],[x1,.45,z],[x0,.45,z]]:[[x1,.17,z],[x0,.17,z],[x0,.45,z],[x1,.45,z]];pics.push(facing(quad(q,sheet.side),[0,0,s]))
  const y=sill+.0025,e=[[a+.06,y,s*(wide-.025)],[b-.13,y,s*(wide-.025)],[b-.13,y,s*(inside+.045)],[a+.06,y,s*(inside+.045)]];pics.push(facing(quad(e,sheet.tread,[0,1,.05,.55]),[0,1,0]))
  for(let i=0;i<4;i++)k.add('bolt',rod(.008,.005,'y',mix(a+.1,b-.2,i/3),sill+.003,s*(inside+.022),8))
  // The inner wall down to the floor.
  k.add('navy',box(b-a,sill-floorY-.02,.014,(a+b)/2,(sill+floorY)/2,s*(inside+.004)))
 }
 k.add('floor',box(b-a,.024,2*inside+.02,(a+b)/2,floorY-.012,0));k.add('iron',box(b-a-.06,.05,1.42,(a+b)/2,low-.0,0))
 // Behind another car it reaches on toward that one, under the front row's toes.
 if(ci){k.add('floor',box(.13,.024,2*inside-.1,b+.06,floorY-.012,0));k.add('navy',chip(.035,.07,2*inside-.08,.012,b+.125,floorY-.008,0));for(const z of [-.5,0,.5])k.add('iron',box(.12,.05,.04,b+.05,floorY-.05,z))}
 for(let r=0;r<(last?1:2);r++)for(const z of [-.38,.38])for(const o of [-.09,.09])k.add('dark',box(.24,.006,.05,rowIn(r)+.42,floorY+.003,z+o))
 // Between the seats of a row: the console the two tubes come down beside.
 for(let r=0;r<(last?1:2);r++)k.add('teal',crisp(loft([[floorY,-.32,.06],[.56,-.3,.02],[.66,-.26,-.06]].map(([y,p,q])=>[[rowIn(r)+p,y,-.055],[rowIn(r)+q,y,-.055],[rowIn(r)+q,y,.055],[rowIn(r)+p,y,.055]])),40))
 // The frame under it: two long members, a cross tube over each bogie, the
 // plates that the brakes' fins pass between, the hook of the catch car.
 for(const s of [-1,1]){k.add('iron',box(1.9,.1,.05,0,.085,s*.365));for(const e of [-1,1])k.add('fin',box(1.8,.12,.014,0,.06,s*.265+e*.024))}
 const bogies=[axle.rear,...ci?[]:[axle.front]]
 for(const x of bogies){
  k.add('iron',rod(.05,1.2,'z',x,.12,0,18))
  for(const s of [-1,1]){k.add('blue',crisp(loft([[.19,.12],[.14,.17],[.02,.19],[-.1,.15]].map(([y,d])=>[[x-d,y,s*(gauge+.1)],[x+d,y,s*(gauge+.1)],[x+d,y,s*(gauge+.14)],[x-d,y,s*(gauge+.14)]])),40));k.add('navy',chip(.44,.05,.13,.012,x,-.012,s*(gauge+.2)));k.add('iron',chip(.3,.05,.12,.012,x,-.145,s*(gauge+.18)));k.add('iron',box(.09,.24,.045,x,-.12,s*(gauge+.12)));k.add('iron',box(.09,.045,.16,x,-.265,s*(gauge+.05)))
   for(const e of [-1,1])k.add('bolt',rod(.03,.05,'y',x+e*.14,.025,s*(gauge+railR+.105),6))}
 }
 if(!last){k.add('iron',rod(.045,.3,'x',rear-.06,.1,0,14));k.add('steel',rod(.03,.1,'y',rear-.05,.1,0,12))}
 if(ci===2){k.add('iron',chip(.36,.12,.16,.02,.25,.01,0));k.add('steel',chip(.1,.13,.05,.012,.33,-.045,0))}
}
export function makeTrains({world,canvasTex}){
 const mat=paintwork(),far=[13,32],cells=[.022,.055],picM=new T.MeshStandardMaterial({map:drawn(canvasTex),roughness:.45,metalness:.15,envMapIntensity:.8})
 // Shared by all: seats. By color: everything else. The dynamic parts twice,
 // since the tube of a restraint is on the side of the train's middle.
 const seatG=[4,2].map(n=>{const k=kit();for(let j=0;j<n;j++)k.join(seatKit(j));return k.build(cells)}),barG=[0,1].map(j=>restraintKit(inward(j)).build(cells))
 const bodies=kits.map(make=>[0,1,2,CARS-1].map(ci=>{const k=make(),pics=[];hull(k,pics,ci);if(!ci)noseKit(k);if(ci===CARS-1)tailKit(k);return {g:k.build(cells),pics}}))
 // The stickers on the headrests go with the pictures.
 const picG=[0,1,2,3].map(i=>{const list=[...bodies[0][i].pics],n=i===3?2:4;for(let j=0;j<n;j++){const M=seatMatrix(j),q=[[.075,1.475,-.0745],[-.075,1.475,-.0745],[-.075,1.55,-.0725],[.075,1.55,-.0725]];list.push(quad(q,sheet.sticker).applyMatrix4(M))}return mergeGeometries(list)})
 const noseG=noseSkin(),noseM=noses.map(c=>new T.MeshPhysicalMaterial({map:noseTex(canvasTex,c),roughness:.3,clearcoat:.75,clearcoatRoughness:.12}))
 // ---- What bends: two straps, a belt in two parts for each seat, one mesh a
 // car, drawn again when one of them moves.
 const SR=18,BR=12,LR=5,tmp=V(),tan=V(),nrm=V(),side=V(),pt=V(),X=V(1,0,0)
 const softM=new T.MeshStandardMaterial({vertexColors:true,roughness:.6,metalness:.03}),buckleM=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.2})
 const paintOf=(g,c)=>{const n=g.attributes.position.count,a=new Float32Array(3*n),q=new T.Color(c);for(let i=0;i<n;i++)q.toArray(a,3*i);g.setAttribute('color',new T.BufferAttribute(a,3));return g}
 const buckleG=prep([paintOf(new RoundedBoxGeometry(.052,.07,.024,2,.005),0xb0151a),paintOf(box(.03,.02,.026,0,.018,.0),0x2a2c30)]),parts=[[SR,strap.half,strap.thick],[SR,strap.half,strap.thick],[BR,belt.half,.0016],[LR,belt.half,.0016]],one=parts.reduce((a,[n])=>a+(n+1)*8,0)
 const curves=[7,7,5,3].map(n=>new T.CatmullRomCurve3(Array.from({length:n},()=>V()),false,'centripetal'))
 function makeSoft(car,n,reach){
  const g=new T.BufferGeometry(),idx=[],col=[],c1=new T.Color(0xee5f16),c2=new T.Color(0x0d0e10)
  for(const a of ['position','normal'])g.setAttribute(a,new T.BufferAttribute(new Float32Array(n*one*3),3))
  for(let k=0;k<n;k++){let v=k*one;parts.forEach(([m],p)=>{for(let i=0;i<=m;i++){for(let j=0;j<8;j++)(p<2?c1:c2).toArray(col,col.length);if(i<m)for(const f of [0,2,4,6]){const a=v+i*8+f;idx.push(a,a+8,a+1,a+1,a+8,a+9)}}v+=(m+1)*8})}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.boundingSphere=reach
  const web=new T.Mesh(g,softM),buckles=new T.InstancedMesh(buckleG,buckleM,n);web.castShadow=true;buckles.boundingSphere=reach;car.add(web,buckles);softM.side=T.DoubleSide
  return Array.from({length:n},(_,k)=>({web,buckles,k,key:'',M:seatMatrix(k)}))
 }
 const HM=new T.Matrix4(),HI=new T.Matrix4()
 function poseSoft(b,turn,q,tug,up,out){
  const key=turn.toFixed(3)+q.toFixed(3)+tug.toFixed(3)+up.toFixed(3)+out.toFixed(3);if(b.key===key)return;b.key=key
  const e=smooth(q),near=smooth((turn+.5)/.45),P=b.web.geometry.attributes.position,N=b.web.geometry.attributes.normal;let v=b.k*one
  HM.makeRotationX(turn).setPosition(hinge);HI.copy(HM).multiply(new T.Matrix4().makeTranslation(-hinge.x,-hinge.y,-hinge.z))
  for(const [i,s] of [[0,1],[1,-1]]){const l=strap.line(s,up*near,out*near);curves[i].points.forEach((p,j)=>p.set(...l[j]).applyMatrix4(HM))}
  // The belt's upper part hangs from the plate; in the buckle it is drawn down.
  const top=pt.set(...belt.shut[0]).applyMatrix4(HI).clone();curves[2].points.forEach((p,j)=>{const w=j/4;p.set(top.x+.01*Math.sin(w*3),top.y-.26*w,top.z+.012*Math.sin(w*4));tmp.set(...belt.shut[j]);if(j&&j<4)tmp.z+=.012*Math.sin(w*pi)+tug*.05*w;p.lerp(tmp,e*near)})
  curves[3].points.forEach((p,j)=>p.set(...belt.lowRest[j]).lerp(tmp.set(...belt.low[j]),e*near))
  parts.forEach(([n,w,th],pi_)=>{const c=curves[pi_];c.updateArcLengths();for(let i=0;i<=n;i++){
   c.getPoint(i/n,tmp);c.getTangent(i/n,tan);side.copy(X).addScaledVector(tan,-tan.x).normalize();nrm.crossVectors(tan,side).normalize()
   // Four faces: front, right, back, left, two points each.
   const h=th/2,ends=[[-w,h,0,1],[w,h,0,1],[w,h,1,0],[w,-h,1,0],[w,-h,0,-1],[-w,-h,0,-1],[-w,-h,-1,0],[-w,h,-1,0]]
   for(const [a,d,na,nd] of ends){pt.copy(tmp).addScaledVector(side,a).addScaledVector(nrm,d).applyMatrix4(b.M);P.setXYZ(v,pt.x,pt.y,pt.z);pt.set(0,0,0).addScaledVector(side,na).addScaledVector(nrm,nd).transformDirection(b.M);N.setXYZ(v,pt.x,pt.y,pt.z);v++}
  }})
  P.needsUpdate=N.needsUpdate=true
  curves[3].getPoint(1,tmp);curves[3].getTangent(1,tan);tan.normalize();side.copy(X);nrm.crossVectors(side,tan).normalize();b.buckles.setMatrixAt(b.k,new T.Matrix4().makeBasis(side,tan,nrm).setPosition(tmp).premultiply(b.M));b.buckles.instanceMatrix.needsUpdate=true
 }
 // ---- The wheels: on the rails, against their outsides, under them.
 const wheelG=(()=>{const k=kit(),spin=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),28).rotateX(pi/2);k.add('tread',spin([[.8,-.5],[.96,-.5],[1,-.36],[1,.36],[.96,.5],[.8,.5]]));k.add('hub',spin([[.001,-.42],[.3,-.42],[.36,-.2],[.7,-.2],[.78,-.47],[.8,-.47],[.8,.47],[.78,.47],[.7,.2],[.36,.2],[.3,.42],[.001,.42]]));for(let i=0;i<6;i++){const a=i*pi/3;for(const s of [-1,1])k.add('bolt',box(.06,.06,.06,.22*Math.cos(a),.22*Math.sin(a),s*.44))}return k.build([.08,.2])})()
 const local=[];for(let c=0;c<CARS;c++)for(const x0 of [axle.rear,...c?[]:[axle.front]])for(const s of [-1,1])for(const e of [-1,1]){const {load,guide,stop}=wheels,x=x0+e*.13
  local.push({k:c,r:load.r,dir:-1,m:new T.Matrix4().makeTranslation(x,load.r,s*gauge),scale:V(load.r,load.r,load.w)})
  local.push({k:c,r:guide.r,dir:s,m:new T.Matrix4().makeRotationX(-pi/2).setPosition(x,guide.y,s*guide.z),scale:V(guide.r,guide.r,guide.w)})
  local.push({k:c,r:stop.r,dir:1,m:new T.Matrix4().makeTranslation(x,stop.y,s*gauge),scale:V(stop.r,stop.r,stop.w)})}
 const c0=V(),turned=new T.Matrix4(),size=new T.Matrix4(),res=new T.Matrix4()
 function gear(){
  const o=levelled(new T.InstancedMesh(wheelG,mat,local.length),[16,34]);o.castShadow=o.receiveShadow=true;o.boundingSphere=new T.Sphere(V(),10);world.add(o);let was=null
  // spin: how far each car's wheels were turned by hand in storage.
  return {o,update(cars,s,spin=null){
   const e=cars.map(c=>c.car.matrix.elements),key=e.reduce((a,m)=>a+m[12]*3+m[13]*7+m[14]*11,s)+(spin?spin.reduce((a,b)=>a+b,0)*13:0);if(key===was)return;was=key
   c0.setFromMatrixPosition(cars[2].car.matrix)
   local.forEach((l,i)=>{turned.makeRotationZ(l.dir*(s/l.r+(spin?.[l.k]??0)));size.makeScale(l.scale.x,l.scale.y,l.scale.z);res.copy(cars[l.k].car.matrix).multiply(l.m).multiply(turned).multiply(size);res.elements[12]-=c0.x;res.elements[13]-=c0.y;res.elements[14]-=c0.z;o.setMatrixAt(i,res)})
   o.instanceMatrix.needsUpdate=true;o.position.copy(c0)
  }}
 }
 const bm=new T.Matrix4()
 return kits.map((_,ti)=>{
  const cars=[]
  for(let c=0;c<CARS;c++){
   const car=new T.Group();car.matrixAutoUpdate=false;world.add(car);const n=seatsIn(c),kind=!c?0:c===CARS-1?3:c===2?2:1
   const put=(g,m)=>{const o=levelled(new T.Mesh(g,m),far);o.castShadow=o.receiveShadow=true;car.add(o);return o}
   const body=put(bodies[ti][kind].g,mat),seatsM=put(seatG[n===2?1:0],mat),pic=new T.Mesh(picG[kind],picM);pic.receiveShadow=true;car.add(pic)
   if(!c){const o=new T.Mesh(noseG,noseM[ti]);o.castShadow=o.receiveShadow=true;car.add(o)}
   const reach=new T.Sphere(V(0,.8,0),1.9),bars=barG.map(g=>{const o=levelled(new T.InstancedMesh(g,mat,n/2),far);o.castShadow=o.receiveShadow=true;o.boundingSphere=reach;car.add(o);return o})
   const soft=makeSoft(car,n,reach),list=[]
   for(let i=0;i<n;i++){
    const seat=new T.Group(),M=seatMatrix(i);M.decompose(seat.position,seat.quaternion,seat.scale);car.add(seat);let was=null
    list.push({seat,pose(turn,x,fit){
     if(turn!==was){was=turn;const o=bars[i%2];o.setMatrixAt(i>>1,bm.copy(M).multiply(HM.makeRotationX(turn).setPosition(hinge)));o.instanceMatrix.needsUpdate=true}
     poseSoft(soft[i],turn,x.belt??(x.buckled?1:0),x.tug||0,fit?.up??-.03,fit?.out??-.04)
    }})
   }
   cars.push({car,seats:list,parts:{body,seatsM,bars,pic},at:carOffset(c)})
  }
  cars.gear=gear()
  return cars
 })
}
