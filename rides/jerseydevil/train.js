// Jersey Devil Coaster's trains: four of twelve cars, one guest to a car,
// each standing on a wheel carrier at its rear and hung on the next one's at
// its front (RMC Raptor, 2021). Folded red sheet, black tubes, a trapezoid
// shield ahead of the knees, foot plates either side of the rail; a devil's
// face on the first car. The seats and lap bars are seat.js, the face
// devil.js, and how all of it was measured is told in seat.js. The carriers
// are half hidden in every picture: the wheels are where the video shows
// them, the castings that hold them drawn to fit (REALISM.md).
import * as T from 'three'
import {levelled} from '../../engine/lod.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {loft,chaikin,pipe,crisp,mirrored} from '../../engine/shapes.js'
import {CARS,PITCH,beam as rail} from './track.js'
import {kit,paintwork} from './paint.js'
import {K,own,both,cut,seatKit,restraintKit,seatMatrix,hinge,angle,strap,toCar} from './seat.js'
import {drape} from './fit.js'
import {devil} from './devil.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
// A flat piece of sheet on any corners (in turn, convex), t thick.
function sheet(pts,t=.006){
 const p=pts.map(q=>V(...q)),n=V();p.forEach((a,i)=>n.add(a.clone().cross(p[(i+1)%p.length])));n.normalize()
 const a=p.map(q=>q.clone().addScaledVector(n,t/2)),b=p.map(q=>q.clone().addScaledVector(n,-t/2)),pos=[],tri=(x,y,z)=>{for(const q of [x,y,z])pos.push(q.x,q.y,q.z)}
 for(let i=1;i<p.length-1;i++){tri(a[0],a[i],a[i+1]);tri(b[0],b[i+1],b[i])}
 p.forEach((_,i)=>{const j=(i+1)%p.length;tri(a[i],b[i],b[j]);tri(a[i],b[j],a[j])})
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g
}
// A bolt's head on a surface: its place and the way out.
const bolt=(x,y,z,nx,ny,nz,r=.0125)=>rod(r,.014,'y',0,0,0,8,r*.8).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),V(nx,ny,nz).normalize())).translate(x,y,z)

// ---- The wheels, in the car's axes: a carrier a car, under the seat's back;
// the first car has a second one under the devil's chin.
export const carrier=-PITCH/2,chin=.43
export const wheels={run:{r:.082,w:.05,x:.125,z:.142},under:{r:.08,w:.036,x:.125,z:.18},guide:{r:.052,w:.046,x:.057,y:-.046}}
const guideZ=rail.w/2+wheels.guide.r,underY=-rail.lip-.006-wheels.under.r
function carrierKit(k,x0){
 const M=new T.Matrix4().makeTranslation(x0,0,0),two=(p,g)=>both(k,p,g,M),{run,under,guide}=wheels
 // Two wheels on one link, its waist narrow.
 const link=(x,y,z0,z1)=>crisp(cut(chaikin([[-x-.045,y-.02],[-x-.02,y-.045],[-x+.03,y-.04],[-.04,y-.03],[.04,y-.03],[x-.03,y-.04],[x+.02,y-.045],[x+.045,y-.02],[x+.045,y+.02],[x+.02,y+.045],[x-.03,y+.04],[.05,y+.03],[-.05,y+.03],[-x+.03,y+.04],[-x-.02,y+.045],[-x-.045,y+.02]],1),z0,z1),30)
 // Over the rail: the axle housing across it, a link either side with the two
 // runners, the casting that goes out round the guide wheels and in again.
 k.add('iron',box(.1,.07,.42,0,.205,0),M);k.add('iron',rod(.045,.46,'z',0,.205,0,18),M)
 two('iron',link(run.x,run.r,.17,.19));two('iron',link(run.x,run.r,.092,.108))
 two('iron',crisp(cut([[-.052,.22],[.052,.22],[.045,.06],[.05,-.004],[-.05,-.004],[-.045,.06]],.19,.25),30))
 two('iron',box(.22,.016,.13,0,.002,.25));two('iron',box(.22,.016,.13,0,-.092,.25));two('iron',box(.13,.1,.018,0,-.045,.316))
 two('iron',crisp(cut([[-.05,-.09],[.05,-.09],[.042,-.13],[.045,underY-.03],[-.045,underY-.03],[-.042,-.13]],.206,.262),30));two('iron',link(under.x,underY,.2,.22))
 for(const s of [-1,1]){
  two('plate',rod(.03,.012,'z',s*run.x,run.r,.194,18));two('bolt',rod(.016,.018,'z',s*run.x,run.r,.2,6))
  two('plate',rod(.03,.012,'z',s*under.x,underY,.224,18));two('bolt',rod(.016,.018,'z',s*under.x,underY,.23,6))
  two('bolt',rod(.012,.014,'y',s*guide.x,.014,guideZ,6));two('bolt',rod(.011,.012,'z',s*.04,-.045,.328,6));two('bolt',rod(.011,.012,'z',s*.028,.12,.253,6));two('bolt',rod(.011,.012,'z',s*.026,-.14,.264,6))
 }
 two('bolt',rod(.022,.016,'z',0,.205,.236,6))
}

// ---- What every car has, photo axes.
export const shield={x:.762,top:.755}
const outline=[[.0,.688],[.055,.69],[.098,.708],[.118,.742],[.15,.756],[.196,.742],[.222,.7],[.46,.25],[.468,.21],[.468,.02],[.45,-.02],[.2,-.028],[.176,-.012],[.026,.246],[0,.262]]
function bodyKit(last){
 const k=kit(),add=(p,g)=>k.add(p,g,own),two=(p,g)=>both(k,p,g)
 k.join(seatKit());carrierKit(k,carrier)
 // ---- The shield: one cut sheet across the car, a hand hole under the tube,
 // its lower edge turned in, a slot with a bolt either side of the middle.
 {const pts=[...outline.map(([z,y])=>[-z,y]).reverse(),...outline.slice(1)],g=cut(pts,-.004,.004).applyMatrix4(new T.Matrix4().makeRotationY(-pi/2).setPosition(shield.x,0,0));add('red',g)}
 two('fold',sheet([[shield.x+.002,-.026,.2],[shield.x+.03,-.034,.2],[shield.x+.03,-.03,.45],[shield.x+.002,-.022,.45]]))
 add('redDark',box(.004,.16,.024,shield.x+.0045,.56,.006));for(const w of [-1,1])add('fold',box(.006,.16,.0035,shield.x+.006,.56,.006+w*.0135));add('bolt',bolt(shield.x+.009,.63,.006,1,0,0))
 // Five black claws of the ride's logo beside it.
 for(let i=0;i<5;i++){const z=-.07-.03*i,y=.485+.012*i,h=.062-.004*Math.abs(i-2);add('horn',new T.ShapeGeometry(new T.Shape(chaikin([[-.011,0],[.009,.004],[.007,h*.5],[.018,h],[-.004,h*.66],[-.013,h*.3]],2).map(p=>new T.Vector2(...p)))).rotateY(pi/2).translate(shield.x+.0052,y,z))}
 // ---- The tube round it, to hold on to and to climb in by: up from the
 // plates, bent in over the clamps, across the top.
 const half=[[.752,.05,.548],[.764,.15,.54],[.776,.222,.518],[.772,.45,.383],[.766,.68,.245],[.764,.745,.196],[.762,.776,.135]]
 add('grab',pipe([...half,[.762,.778,0],...half.map(([x,y,z])=>[x,y,-z]).reverse()],.0205,110,12))
 const lug=(x,y,z,nz,ny)=>{two('clamp',crisp(rod(.031,.034,'y',0,0,0,16).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),V(0,ny,nz).normalize())).translate(x,y,z)));two('clamp',box(.05,.034,.05,x-.005,y,z+.02));two('bolt',bolt(x+.005,y,z+.047,0,0,1,.011));two('clamp',rod(.012,.1,'z',x+.008,y-.004,z-.045,10));two('bolt',rod(.018,.014,'z',x+.008,y-.004,z-.07,8))}
 lug(.754,.056,.546,0,1);lug(.776,.224,.516,-.5,.85);lug(.767,.672,.25,-.5,.85)
 // ---- The side arms: a box with the car's number, a fold falling to the
 // plate, a gusset with four bolts, the plate itself.
 two('fold',crisp(loft([[-.202,.277,.177],[.158,.273,.172]].map(([x,t,b],i)=>[[t,.53],[t+.003,.522],[t+.003,.42],[b,.42],[b,.53]].map(([y,z])=>[x-(y<.2?i*.05:0),y,z]))),25))
 two('hole',sheet([[.16,.27,.526],[.112,.174,.526],[.12,.174,.45],[.168,.27,.45]],.004))
 const kt=[.17,.273,.53],kb=[.12,.172,.53],ft=[.396,.072,.53],fb=[.402,-.018,.53],inn=[.4,.212,.42],back=[.19,.274,.41],gi=[.545,.168,.345],gb=[.53,-.012,.345]
 two('fold',sheet([kb,fb,ft,kt]));two('red',sheet([kt,ft,inn,back]));two('red',sheet([ft,fb,gb,gi,inn]))
 two('hole',sheet([[.4,.078,.527],[.425,.084,.508],[.432,.099,.5],[.41,.1,.516]],.008))
 {const n=V(...gb).sub(V(...fb)).cross(V(...gi).sub(V(...fb))).normalize();if(n.z<0)n.negate();for(const [a,b] of [[.2,.26],[.2,.62],[.3,.9],[.52,.92]]){const p=V(...fb).lerp(V(...gb),a).lerp(V(...ft).lerp(V(...inn),mix(a,.75,.3)).lerp(V(...gi),a*.6),b);two('bolt',bolt(p.x+n.x*.006,p.y+n.y*.006,p.z+n.z*.006,n.x,n.y,n.z))}}
 // Bare edges on the fold, the anti-slip plate and its countersunk screws.
 two('rubbed',pipe([[.12,.173,.533],[.26,.084,.533],[.402,-.016,.533]],.0024,6,6))
 for(const x of [.422,.75])for(const z of [.365,.518])two('bolt',rod(.006,.004,'y',x,-.006,z,8))
 // The plate for the foot, its edges turned up a finger's width.
 two('red',box(.375,.01,.2,.592,-.012,.44));two('fold',box(.375,.03,.006,.592,-.004,.538));two('fold',box(.006,.03,.2,.778,-.004,.44))
 for(let i=0;i<6;i++){
  two('tread',box(.022,.004,.15,.452+i*.052,-.005,.435))
  two('rubbed',box(.002,.001,.113,.445+i*.052,-.0029,.435))
 }
 two('red',sheet([[.53,-.012,.342],[.778,-.012,.342],[.764,.19,.336],[.545,.168,.342]]))
 // ---- Inside: the floor under the saddle, the black frame down to the
 // carrier, the bar to the next one.
 add('redDark',box(.46,.008,.66,.42,.166,0));two('iron',box(.33,.17,.012,.0,.17,.3))
 add('iron',loft([[-.13,.05,.3,.27],[.02,-.01,.33,.29],[.2,-.05,.26,.27],[.34,-.05,.17,.24]].map(([x,b,t,w])=>[[t,-w],[t,w],[b,w*.72],[b,-w*.72]].map(([y,z])=>[x,y,z]))))
 add('iron',loft([[-.16,-.12,.0,.1],[.3,-.13,-.02,.085],[.8,-.13,-.04,.06],[1.12,-.12,-.045,.05]].map(([x,b,t,w])=>chaikin([[t,-w],[t,w],[b,w],[b,-w]],1).map(([y,z])=>[x,y,z]))))
 add('iron',rod(.034,.15,'z',1.2,-.09,0,16));add('plate',rod(.017,.19,'z',1.2,-.09,0,10));add('iron',box(.12,.05,.05,1.14,-.085,0))
 add('iron',box(.11,.1,.2,-.03,-.03,0));two('copper',box(.09,.055,.012,.02,.06,.262))
 two('tube',pipe([[.02,.056,.246],[.12,.032,.247],[.157,.072,.244],[.15,.17,.24],[.125,.202,.3]],.008,12,7))
 for(const x of [-.011,.05])two('bolt',rod(.006,.005,'z',x,.06,.269,6))
 two('iron',box(.13,.09,.03,.02,.06,.245))
 // Air bags of the brake shoes and the hook for the chain, under the spine.
 add('iron',box(.09,.09,.03,.33,-.17,0));add('rubbed',crisp(cut([[.29,-.2],[.38,-.2],[.4,-.27],[.375,-.29],[.35,-.25],[.3,-.24]],-.013,.013)))
 // The two dogs for the rack of the lift behind it, the plate the brakes in
 // the rail take hold of, the flag for the switches, the cable round the joint.
 add('iron',box(.09,.05,.17,.53,-.145,0));add('plate',rod(.008,.19,'z',.53,-.16,0,10));for(const z of [.05,-.05])add('rubbed',crisp(cut([[.5,-.15],[.55,-.15],[.565,-.2],[.62,-.245],[.6,-.262],[.53,-.225]],z-.008,z+.008)))
 for(const x of [.7,1.0])add('iron',box(.035,.05,.06,x,-.145,0));add('plate',box(.42,.012,.1,.85,-.175,0));for(const x of [.7,1.0])two('bolt',bolt(x,-.183,.032,0,-1,0))
 two('iron',box(.03,.03,.12,.72,-.135,.09));two('plate',box(.09,.09,.006,.72,-.165,.152));two('bolt',rod(.006,.006,'z',.72,-.14,.158,6))
 two('rubbed',pipe([[1.08,-.085,.05],[1.12,-.14,.075],[1.2,-.16,.08],[1.28,-.14,.075],[1.32,-.09,.05]],.006,14,6))
 if(last)add('iron',box(.02,.14,.24,-.215,.0,0))
 return k
}
// ---- What is drawn from one picture, 1024 by 512: the cars' numbers.
function picture(canvasTex){
 return canvasTex(1024,512,(g,W,H)=>{
  for(let t=0;t<4;t++)for(let c=0;c<12;c++){const x=(c%8)*128,y=(t*2+(c>>3))*42;g.fillStyle='#c8202a';g.fillRect(x,y,128,42);g.fillStyle='#dd5b52';g.beginPath();g.roundRect(x+8,y+4,112,34,9);g.fill();g.fillStyle='#fbf3ee';g.font='bold 31px "Arial Narrow", Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText((t+1)+'-'+(c+1),x+64,y+22)}
 })
}
const quad=(q,x,y,w,h)=>{const g=new T.BufferGeometry(),c=[[0,0],[1,0],[1,1],[0,1]].map(([p,s])=>[(x+p*w)/1024,1-(y+h-s*h)/512]),i=[0,1,2,0,2,3];g.setAttribute('position',new T.Float32BufferAttribute(i.flatMap(k=>q[k]),3));g.setAttribute('uv',new T.Float32BufferAttribute(i.flatMap(k=>c[k]),2));g.computeVertexNormals();return g}
function labels(t,c){
 const list=[],z=.5325,x=(c%8)*128,y=(t*2+(c>>3))*42
 for(const s of [-1,1]){const a=[-.196,.187,s*z],b=[-.062,.1845,s*z],d=[-.062,.264,s*z],e=[-.196,.2665,s*z];list.push(s>0?quad([a,b,d,e],x,y,128,42):quad([b,a,e,d],x,y,128,42))}
 return mergeGeometries(list).applyMatrix4(own)
}

export function makeTrains({world,canvasTex}){
 const mat=paintwork(),far=[9,24],cells=[.02,.055],picM=new T.MeshStandardMaterial({map:picture(canvasTex),roughness:.34,metalness:.03,envMapIntensity:.9})
 const plain=bodyKit(false),first=bodyKit(false);devil(first);carrierKit(first,chin)
 const bodyG=plain.build(cells),firstG=first.build(cells),barG=restraintKit().build(cells),seatM=seatMatrix()
 const wheelG=(()=>{const k=kit(),spin=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),26).rotateX(pi/2),make=paint=>{const k=kit();k.add(paint,spin([[.76,-.5],[.95,-.5],[1,-.36],[1,.36],[.95,.5],[.76,.5]]));k.add('iron',spin([[.001,-.36],[.34,-.36],[.4,-.16],[.64,-.16],[.7,-.44],[.76,-.44],[.76,.44],[.7,.44],[.64,.16],[.4,.16],[.34,.36],[.001,.36]]));for(const s of [-1,1])k.add('hub',rod(.3,.06,'z',0,0,s*.37,18));for(let i=0;i<6;i++){const a=i*pi/3;for(const s of [-1,1])k.add('bolt',box(.09,.09,.09,.5*Math.cos(a),.5*Math.sin(a),s*.2))}return k.build([.2,.5])};return [make('white'),make('cream')]})()
 // Every wheel of a train: its car, place, size and which way it turns.
 const local=[[],[]];for(let c=0;c<CARS;c++)for(const x0 of c?[carrier]:[carrier,chin])for(const s of [-1,1])for(const e of [-1,1]){const {run,under,guide}=wheels
  local[0].push({c,r:run.r,dir:-1,m:new T.Matrix4().makeTranslation(x0+e*run.x,run.r,s*run.z),q:V(run.r,run.r,run.w)})
  local[0].push({c,r:under.r,dir:1,m:new T.Matrix4().makeTranslation(x0+e*under.x,underY,s*under.z),q:V(under.r,under.r,under.w)})
  local[1].push({c,r:guide.r,dir:s,m:new T.Matrix4().makeRotationX(-pi/2).setPosition(x0+e*guide.x,guide.y,s*guideZ),q:V(guide.r,guide.r,guide.w)})}
 // ---- The straps of a train: ribbons in one mesh, taut from the headrest
 // over the shoulders to the bar, the first hand's breadth in a stiff sleeve.
 const N=26,ring=8,per=(N+1)*ring,strapM=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.02}),reach=new T.Sphere(V(),12)
 function strapG(){
  const g=new T.BufferGeometry(),n=CARS*2*per,idx=[],col=[]
  for(const a of ['position','normal'])g.setAttribute(a,new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage))
  for(let q=0;q<CARS*2;q++)for(let i=0;i<=N;i++){for(let j=0;j<ring;j++){const v=i<6?.03:j===1||j===4?.056:j===2||j===3?.016:.024;col.push(v,v,v*1.1)}if(i<N)for(let j=0;j<ring;j++){const a=q*per+i*ring+j,b=q*per+i*ring+(j+1)%ring;idx.push(a,b,a+ring,b,b+ring,a+ring)}}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.boundingSphere=reach;return g
 }
 const corner=[[-1,.7],[-.9,1],[-.82,1],[.82,1],[.9,1],[1,.7],[1,-1],[-1,-1]],P=V(),Q=V(),tan=V(),nrm=V(),sideV=V(),half=seatM.clone()
 // Both straps of a seat for a turn of its bar, in the car's axes.
 function layStraps(pos,nor,turn,trunk){
  const c=Math.cos(turn),s=Math.sin(turn);let v=0
  for(const d of [1,-1]){
   const [x0,y0,z0]=strap.from(d),[x1,ty,tz]=strap.to(d),y1=ty*c-tz*s+hinge.y,z1=ty*s+tz*c+hinge.z,way=drape([z0,y0],[z1,y1],trunk),len=[0];for(let i=1;i<way.length;i++)len.push(len[i-1]+Math.hypot(way[i][0]-way[i-1][0],way[i][1]-way[i-1][1]))
   const all=len[len.length-1]||1,on=q=>{let i=1;while(i<len.length-1&&q>len[i])i++;const f=clamp((q-len[i-1])/(len[i]-len[i-1]||1));return [mix(way[i-1][0],way[i][0],f),mix(way[i-1][1],way[i][1],f)]}
   for(let i=0;i<=N;i++){
    // The sleeve takes the first six rings.
    const q=i<6?i/5*Math.min(strap.sleeve,all*.4):mix(Math.min(strap.sleeve,all*.4)+.002,all,(i-6)/(N-6)),[z,y]=on(q),[za,ya]=on(Math.max(0,q-.03)),[zb,yb]=on(Math.min(all,q+.03)),l=Math.hypot(zb-za,yb-ya)||1,ty=(yb-ya)/l,tz=(zb-za)/l
    const x=mix(x0,x1,q/all),w=i<6?.0185:strap.half,t=i<6?.0125:.0016
    // Its face turns forward: the way out from the body.
    for(let j=0;j<ring;j++){const [a,b]=corner[j];P.set(x+a*w,y-tz*b*t*-1,z+ty*b*t*-1).applyMatrix4(half);Q.set(a*.25,tz*b,-ty*b).normalize().transformDirection(half);pos[v*3]=P.x;pos[v*3+1]=P.y;pos[v*3+2]=P.z;nor[v*3]=Q.x;nor[v*3+1]=Q.y;nor[v*3+2]=Q.z;v++}
   }
  }
 }
 const c0=V(),m=new T.Matrix4(),turned=new T.Matrix4(),size=new T.Matrix4(),rel=Array.from({length:CARS},()=>new T.Matrix4())
 return [0,1,2,3].map(ti=>{
  const cars=[],group=new T.Group();world.add(group)
  const many=(g,mt,n,d,shadow=true)=>{const o=new T.InstancedMesh(g,mt,n);if(d)levelled(o,d);o.castShadow=o.receiveShadow=shadow;o.boundingSphere=reach;o.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(o);return o}
  const front=levelled(new T.Mesh(firstG,mat),far);front.castShadow=front.receiveShadow=true;front.matrixAutoUpdate=false;group.add(front)
  const bodies=many(bodyG,mat,CARS-1,far),bars=many(barG,mat,CARS,far),rims=wheelG.map((g,i)=>many(g,mat,local[i].length,[12,30]))
  // The numbers: all of a train in one mesh that follows its cars.
  const labG=mergeGeometries(Array.from({length:CARS},(_,c)=>labels(ti,c))),labRest=labG.clone(),lab=new T.Mesh(labG,picM);labG.boundingSphere=reach;lab.receiveShadow=true;group.add(lab)
  const web=new T.Mesh(strapG(),strapM);web.castShadow=true;web.receiveShadow=true;group.add(web)
  const laid=Array.from({length:CARS},()=>({pos:new Float32Array(2*per*3),nor:new Float32Array(2*per*3),turn:null,trunk:null}))
  for(let c=0;c<CARS;c++){
   const car=new T.Group();car.matrixAutoUpdate=false;world.add(car)
   const seat=new T.Group();seatM.decompose(seat.position,seat.quaternion,seat.scale);car.add(seat)
   const mine=laid[c];mine.barM=new T.Matrix4()
   cars.push({car,parts:{},seats:[{seat,pose(turn,x,fit){
    const trunk=x?.p&&turn>-1?fit?.trunk??null:null
    if(mine.turn===turn&&mine.trunk===trunk)return
    mine.turn=turn;mine.trunk=trunk;mine.moved=true
    mine.barM.copy(seatM).multiply(turned.makeRotationX(angle(turn)).setPosition(hinge))
    layStraps(mine.pos,mine.nor,turn,trunk)
   }}]})
  }
  let was=null;const n3=new T.Matrix3()
  const move=(src,dst,k,at,n,w)=>{const e=rel[k].elements;for(let i=0;i<n;i++){const x=src[3*i],y=src[3*i+1],z=src[3*i+2],j=3*(at+i);dst[j]=e[0]*x+e[4]*y+e[8]*z+w*e[12];dst[j+1]=e[1]*x+e[5]*y+e[9]*z+w*e[13];dst[j+2]=e[2]*x+e[6]*y+e[10]*z+w*e[14]}}
  cars.gear={group,update(list,s,near=true,spin=null){
   // spin: how far each car's wheels were turned by hand in the storage building.
   const own=spin?spin.reduce((a,b)=>a+b,0):0
   const key=list.reduce((a,q)=>{const e=q.car.matrix.elements;return a+e[12]*3+e[13]*7+e[14]*11},s)+own*13,still=key===was
   if(!still){
    was=key;c0.setFromMatrixPosition(list[5].car.matrix);group.position.copy(c0)
    list.forEach((q,c)=>{const r=rel[c].copy(q.car.matrix);r.elements[12]-=c0.x;r.elements[13]-=c0.y;r.elements[14]-=c0.z;if(c)bodies.setMatrixAt(c-1,r);else front.matrix.copy(r)})
    cars.rel=rel.map(r=>r.clone())
    bodies.instanceMatrix.needsUpdate=true
    local.forEach((l,w)=>{l.forEach((q,i)=>{turned.makeRotationZ(q.dir*(s/q.r+(spin?.[q.c]??0)));size.makeScale(q.q.x,q.q.y,q.q.z);rims[w].setMatrixAt(i,m.copy(rel[q.c]).multiply(q.m).multiply(turned).multiply(size))});rims[w].instanceMatrix.needsUpdate=true})
    const a=labRest.attributes,b=labG.attributes,n=a.position.count/CARS;for(let c=0;c<CARS;c++){move(a.position.array.subarray(c*n*3),b.position.array,c,c*n,n,1);move(a.normal.array.subarray(c*n*3),b.normal.array,c,c*n,n,0)}
    b.position.needsUpdate=b.normal.needsUpdate=true
   }else if(cars.rel)cars.rel.forEach((r,c)=>rel[c].copy(r))
   let any=false;const p=web.geometry.attributes;web.visible=near
   laid.forEach((q,c)=>{
    if(!q.barM||q.turn==null)return
    if(!still||q.moved){bars.setMatrixAt(c,m.copy(rel[c]).multiply(q.barM));any=true}
    if(near&&(!still||q.moved||q.stale)){move(q.pos,p.position.array,c,c*2*per,2*per,1);move(q.nor,p.normal.array,c,c*2*per,2*per,0);q.stale=false;p.position.needsUpdate=p.normal.needsUpdate=true}
    else if(!near)q.stale=true
    q.moved=false
   })
   if(any)bars.instanceMatrix.needsUpdate=true
  }}
  return cars
 })
}
