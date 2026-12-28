// Superman's trains: eight cars of one row, four across, hung under the rails.
// Each car's row tilts as one between sitting and flying (B&M, 2003). The row
// itself is seat.js; here is what stays with the rails: the wheels and their
// carriers, the beam from car to car, the plates with the big pins, and the
// arms, links and cylinders that move with the tilt.
//
// Car space: x forward from the row's middle, y up from the middle of the
// rails, z to a rider's right. The wheel carriers' far sides and the beam
// above the seats show only in part in the videos and follow the maker's
// inverted trains (REALISM.md).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {levelled} from '../../engine/lod.js'
import {loft,chaikin,pipe,crisp,place,mirrored,through} from '../../engine/shapes.js'
import {paintwork} from '../hydra/paint.js'
import {CARS,SEATS,seatZ,CAR} from './track.js'
import {gauge,railR} from './steel.js'
import {kit,pin,pinZ,hinge,swing,linkage,tiltPoint,ram,armTop,linkLength,rowKit,harnessKit,vests,flapKit,flapHinge,flapOpen,seatMatrix,axle,roller} from './seat.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
const side=(pts,t,z,b=0)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:t-2*b,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2}).translate(0,0,z-t/2+b)
const arc=(x,y,r,a0,a1,n=8)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [x+r*Math.cos(a),y+r*Math.sin(a)]})

// ---- The wheels round a rail, seen square from the side in the off-ride video
// (29 s): two on top that carry the train and two under it, all four of one
// size, and two dark ones lying flat outside. One set of six a side to a car.
export const wheels={load:{r:.15,w:.085,x:[-.235,.235],y:railR+.15},guide:{r:.11,w:.07,x:[-.2,.2]},stop:{r:.15,w:.085,x:[-.235,.235],y:-railR-.15}}
export const axleX=pin.x-.5
const wheelZ=gauge+.02
function carrier(k,x0){
 const L=kit(),{load,guide,stop}=wheels,z=wheelZ+load.w/2+.024,out=gauge+railR+guide.r
 // A slate-blue frame outside the wheels: the column with its rib, tapered
 // arms out to the four axles.
 L.add('carrier',crisp(side([[-.085,.345],[.085,.345],[.075,.12],[.05,-.02],[.075,-.14],[.085,-.37],[-.085,-.37],[-.075,-.14],[-.05,-.02],[-.075,.12]],.045,z+.012,.004),40))
 L.add('carrier',crisp(side([[-.02,.3],[.03,.3],[.03,-.33],[-.02,-.33]],.13,z+.09,.004),40));L.add('carrier',box(.17,.05,.12,0,.32,z+.05))
 for(const w of [load,stop])for(const s of [-1,1]){
  const u=Math.sign(w.y)
  L.add('carrier',crisp(side([...arc(s*.235,w.y,.044,s>0?-pi/2:pi/2,s>0?pi/2:1.5*pi,8),...(s>0?[[.06,w.y+.085],[.06,w.y-.1]]:[[-.06,w.y-.1],[-.06,w.y+.085]])],.032,z+.006,.004),40))
  L.add('silver',rod(.03,.02,'z',s*.235,w.y,z+.03,6));L.add('bolt',rod(.016,.036,'z',s*.235,w.y,z+.035,10));L.add('bolt',rod(.013,.02,'z',s*.1,w.y-u*.055,z+.026,8))
 }
 // The guide wheels between two dark plates, held in silver clevises.
 for(const s of [-1,1]){for(const y of [.052,-.052])L.add('plate',chip(.2,.014,.15,.004,s*.13,y,out-.035));L.add('zinc',box(.018,.1,.13,s*.066,0,out-.02));L.add('bolt',rod(.02,.14,'y',s*.2,0,out,8))}
 // Under the rail and in to the tube that joins both sides.
 L.add('carrier',box(.13,.12,.11,0,-.4,z-.03))
 const m=new T.Matrix4().makeTranslation(x0,0,0);for(const g of L.list){const a=g.clone().applyMatrix4(m);k.list.push(a,mirrored(a))}
}
// ---- What each car hangs its row on. Numbers from the pin. It all has to fit
// between the rails above and the shell, which in flight lies level some 8 cm
// under the pins.
const at=new T.Matrix4().makeTranslation(pin.x,pin.y,0),strutZ=1.2
const gearX=-1.02      // the gears at the back of the rear cross beam
function chassis(k,lead,last,extra=''){
 const L=kit(),C=kit()
 // The side plate with the car's number: it carries the pin and reaches down
 // to the shell's hinge.
 L.add('silver',crisp(side([[-.744,.123],[-.55,-.071],[-.089,-.071],[-.061,-.09],[-.03,-.2],...arc(hinge.x,hinge.y,.056,-pi,0,8),[.074,-.069],[.075,.02],[.05,.075],[-.006,.09],[-.116,.1]],.028,strutZ,.003),34))
 L.add('silver',rod(.075,.14,'z',0,0,strutZ-.075,24));L.add('steel',rod(.04,.16,'z',0,0,strutZ+.02,20));L.add('steel',rod(.042,.05,'z',hinge.x,hinge.y,strutZ-.0,20));L.add('hole',rod(.018,.054,'z',hinge.x,hinge.y,strutZ,6))
 // The cylinder's cast mount, its bolts, and the pin through it.
 for(const o of [-.052,.052])L.add('silver',crisp(side([[-1.028,.315],[-.943,.337],[-.79,.322],[-.752,.29],[-.756,.232],[-.856,.173],[-.966,.25]],.018,pinZ+o,.003),34))
 for(const [x,y] of [[-.985,.3],[-.92,.305],[-.945,.262],[-.875,.21]])L.add('bolt',rod(.014,.136,'z',x,y,pinZ,8))
 L.add('steel',rod(.026,.14,'z',ram.x,ram.y,pinZ,16));L.add('silver',box(.12,.1,.12,-.95,.25,pinZ-.045))
 // Behind link and arm the end of the blue cover.
 L.add('blue',crisp(side([[-.942,.171],[-.923,-.05],[-.558,-.055],[-.45,-.02],[-.743,.103],[-.832,.161]],.3,1.0,.012),36))
 for(const g of L.list){const a=g.clone().applyMatrix4(at);k.list.push(a,mirrored(a))}
 // The beam from pin to pin, the tube between the wheel carriers and the beam
 // the cylinders push against.
 C.add('silver',chip(.125,.165,2*strutZ-.06,.01,0,.018,0));C.add('carrier',rod(.055,1.62,'z',-.5,.05,0,20));C.add('silver',chip(.11,.13,2*pinZ-.16,.01,gearX+.045,.24,0))
 for(const z of [-.98,.98])C.add('silver',box(.94,.07,.05,-.5,.075,z))
 // Behind it the small gears that draw the chassis pins by hand, with the
 // hexagon for maintenance's crank (the operators' video of the sister ride).
 for(const s of [-1,1]){C.add('zinc',chip(.09,.15,.16,.012,gearX-.045,.24,s*.5));C.add('steel',rod(.042,.03,'x',gearX-.095,.24,s*.5,22));C.add('hole',rod(.032,.004,'x',gearX-.111,.24,s*.5,6));for(const y of [.185,.295])for(const z of [.44,.56])C.add('bolt',rod(.01,.01,'x',gearX-.093,y,s*z,6))}
 // The beam along to the car behind and its joint, on it the fin that brakes
 // and drive tires close on.
 C.add('silver',chip(last?1.1:CAR-.32,.16,.2,.01,last?-.5:-(CAR-.32)/2+.02,.3,0));C.add('steel',box(last?1.2:CAR-.5,.165,.012,last?-.5:-(CAR-.5)/2,.46,0))
 for(let x=last?-1:-(CAR-.7);x<.0;x+=.42)C.add('steel',box(.1,.012,.13,x,.386,0))
 if(!last){C.add('zinc',chip(.2,.13,.15,.02,-CAR+.33,.3,0));C.add('steel',rod(.045,.24,'y',-CAR+.29,.3,0,18));C.add('zinc',box(.12,.04,.26,-CAR+.24,.385,0));C.add('zinc',box(.12,.04,.26,-CAR+.24,.215,0))}
 // Along the couplings a steel cable each side, clamped to both beams.
 if(!last)for(const s of [-1,1]){C.add('steel',pipe([[-CAR+.62,.27,s*.115],[-CAR+.5,.235,s*.15],[-CAR+.3,.2,s*.165],[-CAR+.1,.235,s*.15],[-CAR-.02,.27,s*.115]],.008,20,6));for(const x of [-CAR+.62,-CAR-.02])C.add('zinc',chip(.05,.045,.03,.005,x,.27,s*.112))}
 // The chain dog: a hooked steel plate each side of the beam on one pin, a
 // spring under its tail. The anti-rollback dogs: two a side, one behind the
 // other. The flag the switches see. All on the open stretch of the beam
 // behind the gears, folded below the fin that brakes and tires close on;
 // where they sit is the usual build, not read off a picture.
 if(extra==='dog')for(const s of [-1,1]){C.add('carrier',crisp(side([[-1.68,.255],[-1.36,.235],[-1.29,.25],[-1.28,.31],[-1.34,.34],[-1.5,.325],[-1.57,.335],[-1.6,.372],[-1.65,.372],[-1.68,.32]],.024,s*.125,.003),30));C.add('bolt',rod(.022,.05,'z',-1.33,.288,s*.135,6));C.add('steel',pipe(Array.from({length:49},(_,i)=>{const a=i*pi/4;return [-1.6+.016*Math.cos(a),.252-i*.0014,s*.125+.016*Math.sin(a)]}),.0032,96,5));C.add('zinc',box(.07,.012,.06,-1.6,.179,s*.125))}
 if(extra==='anti')for(const s of [-1,1])for(const x of [-1.42,-1.72]){C.add('carrier',crisp(side([[x-.13,.33],[x-.02,.265],[x+.05,.255],[x+.09,.285],[x+.08,.335],[x-.02,.335],[x-.11,.374],[x-.14,.365]],.022,s*.125,.003),30));C.add('bolt',rod(.02,.05,'z',x+.045,.297,s*.135,6));C.add('zinc',rod(.013,.05,'z',x-.07,.27,s*.128,12))}
 if(extra==='flag')for(const s of [-1,1]){C.add('carrier',box(.05,.03,.26,-1.45,.24,s*.22));C.add('zinc',box(.26,.12,.008,-1.45,.305,s*.345));for(const x of [-1.52,-1.38])C.add('bolt',rod(.009,.014,'z',x,.26,s*.35,6))}
 // Hydraulic pump and valve block on the cover between the wheels, their
 // hoses back to the cylinders.
 C.add('zinc',chip(.4,.16,.3,.015,-.5,.35,.36));C.add('plate',chip(.3,.14,.24,.012,-.48,.34,-.36))
 for(const s of [-1,1])C.add('hose',pipe([[-.7,.34,s*.4],[-.86,.34,s*.46],[-.99,.335,s*.62],[-1.0,.335,s*.95],[-.96,.36,s*1.12],[-.86,.35,s*1.2]],.014,24,6))
 // The blue cover: raised between the wheels, low under them. Ahead of them it
 // stands as wide as it is behind, its top edge runs in from both shoulders to
 // the middle, and from there it falls away hollow to a lip that reaches
 // furthest in the middle. Under that a red wedge on the beam.
 const hump=[[-.94,.8,-.03,.045,.13],[-.84,.83,-.035,.055,.25],[-.3,.83,-.03,.055,.28],[-.14,.83,.0,.06,.28],[-.085,.83,.03,.065,.27]]
 C.add('blue',crisp(loft(hump.map(([x,w,b,t,c])=>[[-w,b],[w,b],[w,t],[.6,t],[.53,c],[-.53,c],[-.6,t],[-w,t]].map(([z,y])=>[x,y,z]))),40))
 const at3=through([[0,.42,.168,.62,.03],[.12,.37,.172,.622,.02],[.3,.2,.186,.6,-.003],[.5,.11,.192,.555,-.03],[.6,.075,.192,.47,.0],[.7,.04,.192,.344,.032],[.79,.0,.186,.2,.052],[.83,-.04,.13,.03,.075]])
 const ring=z=>{const [xc,yc,xl,yl]=at3(Math.abs(z)),r=[[-.09,yl+.03],[-.09,yc+.05*Math.max(0,1-Math.abs(z)/.7)]];for(let i=0;i<=8;i++){const t=i/8;r.push([mix(xc,xl,t),mix(yc,yl,t)-.028*Math.sin(pi*t**.8)*(yc-yl)/.16])}r.push([xl-.02,yl-.012],[mix(-.09,xl,.6),yl-.004]);return r.map(([x,y])=>[x,y,z])}
 const zs=[0,.06,.12,.2,.3,.4,.5,.55,.6,.65,.7,.75,.79,.815,.83];C.add('blue',crisp(loft([...zs.slice(1).reverse().map(z=>-z),...zs].map(ring)),38))
 C.add('red',crisp(side([[.062,.1],[.062,-.06],[.12,-.06],[.36,.0],[.36,.03]],.19,0,.004),30));for(const z of [-.04,.04])C.add('bolt',rod(.012,.012,'y',.33,-.004,z,6))
 // The cable's black hose down to the row, close to the hinge.
 C.add('hose',pipe([[.2,.11,-.86],[.27,.03,-.86],[.25,-.08,-.86],[.15,-.17,-.86],[.05,-.19,-.86]],t=>.021+.003*Math.sin(t*150),60,8))
 if(lead){
  // The front car's nose: the bumper on its blue block, the optical link's eye.
  C.add('blue',crisp(side([[.25,.13],[.29,.2],[.305,.262],[.33,.275],[.37,.272],[.4,.24],[.42,.16],[.47,.08],[.47,.04]],.2,0,.014),34));C.add('rubber',rod(.084,.17,'x',.485,.155,0,30,.08));C.add('rubber',rod(.088,.02,'x',.42,.155,0,30))
  C.add('silver',chip(.3,.1,.18,.01,.06,.27,0));C.add('plate',chip(.05,.05,.08,.008,.285,.235,.0));C.add('hole',rod(.016,.01,'x',.312,.235,0,14))
 }
 if(last){C.add('rubber',rod(.09,.1,'x',-1.12,.3,0,28));C.add('zinc',box(.03,.18,.24,-1.06,.3,0))}
 for(const g of C.list)k.list.push(g.clone().applyMatrix4(at))
 carrier(k,axleX)
}
// ---- The parts that turn with the tilt, a pair each, about their own pivots.
function movers(){
 const pair=f=>{const L=kit(),k=kit();f(L);for(const g of L.list)k.list.push(g,mirrored(g));return k.build([.02,.05])}
 const [tx,ty]=armTop
 return {
  // The arm, about the big pin, as it stands with the seats down: down to the
  // link, up to the cylinder's rod and the horn.
  arm:pair(L=>{
   L.add('silver',crisp(side([[-.268,-.817],[-.29,-.769],[-.27,-.528],[-.249,-.254],[-.255,-.114],[-.315,-.055],[-.312,-.01],[-.267,.083],[-.217,.111],[-.095,.152],[.016,.225],[.06,.29],[.11,.306],[.155,.28],[.16,.235],[.115,.165],[.086,.087],[.066,-.006],[-.006,-.092],[-.197,-.727],[-.205,-.8],[-.235,-.822]],.036,pinZ,.005),34))
   L.add('silver',crisp(side([[-.24,-.2],[-.16,-.13],[-.03,-.06],[.03,.02],[.04,.1],[-.06,.12],[-.2,.06],[-.235,-.06]],.06,pinZ,.004),34))
   // Its horn carries the roller that runs in the station's channel.
   L.add('steel',rod(.026,roller.z-pinZ,'z',roller.x,roller.y,(roller.z+pinZ)/2,16));L.add('steel',rod(.045,.03,'z',roller.x,roller.y,pinZ+.03,18));L.add('rubber',rod(roller.r,.056,'z',roller.x,roller.y,roller.z,26));L.add('hub',rod(.045,.06,'z',roller.x,roller.y,roller.z,20));L.add('hole',rod(.016,.064,'z',roller.x,roller.y,roller.z,12))
   L.add('steel',rod(.056,.022,'z',0,0,pinZ+.036,26));for(let i=0;i<3;i++)L.add('bolt',rod(.012,.014,'z',.022*Math.cos(i*2*pi/3+.4),.022*Math.sin(i*2*pi/3+.4),pinZ+.05,8))
   L.add('steel',rod(.026,.075,'z',...ram.on,pinZ,16));L.add('bolt',rod(.016,.09,'z',...ram.on,pinZ,6));L.add('steel',rod(.03,.012,'z',tx,ty,pinZ+.05,18));L.add('bolt',rod(.016,.02,'z',tx,ty,pinZ+.058,6))
  }),
  // The link, from its upper pivot along +x.
  link:pair(L=>{for(const o of [-.038,.038])L.add('silver',crisp(side([...arc(0,0,.038,.5*pi,1.5*pi),...arc(linkLength,0,.036,-.5*pi,.5*pi)],.014,pinZ+o,.002),34));L.add('silver',box(linkLength-.13,.045,.06,linkLength/2,0,pinZ));L.add('steel',rod(.03,.095,'z',linkLength,0,pinZ,18))}),
  // The cylinder from its rear mount along +x, and its rod from the front end back.
  barrel:pair(L=>{L.add('silver',rod(.047,.41,'x',.25,0,pinZ,24));L.add('steel',rod(.05,.03,'x',.45,0,pinZ,24));L.add('silver',rod(.042,.03,'z',0,0,pinZ,18));L.add('silver',box(.07,.05,.045,.03,0,pinZ));L.add('zinc',pipe([[.08,.045,pinZ],[.1,.066,pinZ],[.38,.066,pinZ],[.41,.045,pinZ]],.007,12,6))}),
  rod:pair(L=>{L.add('chrome',rod(.019,.27,'x',-.155,0,pinZ,14));L.add('steel',rod(.036,.032,'z',0,0,pinZ,18));L.add('steel',box(.05,.04,.032,-.04,0,pinZ))})
 }
}
function wheelSet(){
 const of=(rim,hub,n)=>{const k=kit(),spin=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),28).rotateX(pi/2)
  k.add(rim,spin([[.8,-.5],[.95,-.5],[1,-.38],[1,.38],[.95,.5],[.8,.5]]));k.add(hub,spin([[.001,-.34],[.3,-.34],[.34,-.2],[.7,-.2],[.78,-.47],[.8,-.47],[.8,.47],[.78,.47],[.7,.2],[.34,.2],[.3,.34],[.001,.34]]))
  for(let i=0;i<n;i++){const a=i*2*pi/n;for(const s of [-1,1])k.add('hole',rod(n>8?.055:.09,.02,'z',.55*Math.cos(a),.55*Math.sin(a),s*.2,8))}
  return k.build([.2,.5])}
 return {tread:of('tread','hub',12),dark:of('rubber','plate',5)}
}
// The number on each car's plates.
function numbers(canvasTex,train){
 const tex=canvasTex(512,128,(c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle='#17181a';c.textAlign='center';c.textBaseline='middle';c.font='bold 44px Arial';for(let i=0;i<CARS;i++)c.fillText(train+'-'+(i+1),64+128*(i%4),32+64*(i>>2))})
 const m=new T.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.05,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 return {m,car(i){const l=[];for(const s of [-1,1]){const g=new T.PlaneGeometry(.13,.065),u=g.attributes.uv;for(let j=0;j<4;j++)u.setXY(j,(128*(i%4)+128*u.getX(j))/512,1-(64*(i>>2)+64*(1-u.getY(j)))/128);if(s<0)g.rotateY(pi);l.push(g.translate(pin.x-.47,pin.y-.036,s*(strutZ+.0155)))}return mergeGeometries(l)}}
}

export function makeTrains({world,canvasTex}){
 const mat=paintwork(),far=[10,24],cells=[.02,.05]
 const row=rowKit().build(cells),frames=[[1,0],[0,0],[0,1],[0,0,'dog'],[0,0,'anti'],[0,0,'flag']].map(([a,b,c])=>{const k=kit();chassis(k,a,b,c);return k.build(cells)}),bar=harnessKit().build(cells),flaps=[-1,1].map(d=>flapKit(d).build(cells)),mv=movers(),ws=wheelSet()
 const hoseM=new T.MeshStandardMaterial({color:0x101112,roughness:.85}),vestM=new T.MeshStandardMaterial({color:0x26282b,roughness:.62})
 // Black cable chains behind the hood, from the frame to the shell: drawn
 // again when the row tilts.
 const N=12,R=6
 function chain(){const g=new T.BufferGeometry(),n=(N+1)*R,idx=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(2*n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(2*n*3),3))
  for(let c=0;c<2;c++)for(let i=0;i<N;i++)for(let j=0;j<R;j++){const a=c*n+i*R+j,b=c*n+i*R+(j+1)%R;idx.push(a,b,a+R,b,b+R,a+R)}g.setIndex(idx);g.boundingSphere=new T.Sphere(V(pin.x,pin.y,0),1.6);return g}
 const curve=new T.CatmullRomCurve3([V(),V(),V(),V()],false,'centripetal'),p=V(),t=V()
 function drape(g,a){
  const P=g.attributes.position,Q=g.attributes.normal,e=tiltPoint([-.1,-.32],a),q=curve.points,u=a/swing
  q[0].set(pin.x-.3,pin.y-.02,0);q[3].set(pin.x+e[0],pin.y+e[1],0);q[1].set(pin.x-.31+.05*u,pin.y-.11+.055*u,0);q[2].set(q[3].x-.12,q[3].y-.03*(1-u)+.012,0);curve.updateArcLengths()
  for(let c=0;c<2;c++)for(let i=0;i<=N;i++){curve.getPointAt(i/N,p);curve.getTangentAt(i/N,t);for(let j=0;j<R;j++){const b=2*pi*j/R,o=Math.cos(b),z=Math.sin(b),k=(c*(N+1)+i)*R+j;P.setXYZ(k,p.x-t.y*o*.022,p.y+t.x*o*.022,(c?-1:1)*.86+z*.03);Q.setXYZ(k,-t.y*o,t.x*o,z)}}
  P.needsUpdate=Q.needsUpdate=true
 }
 const local=[]
 for(let k=0;k<CARS;k++)for(const s of [-1,1])for(const e of [0,1]){
  const {load,guide,stop}=wheels,x0=axleX
  local.push({k,r:load.r,dir:-1,m:new T.Matrix4().makeTranslation(x0+load.x[e],load.y,s*wheelZ),scale:V(load.r,load.r,load.w)})
  local.push({k,r:stop.r,dir:1,m:new T.Matrix4().makeTranslation(x0+stop.x[e],stop.y,s*wheelZ),scale:V(stop.r,stop.r,stop.w)})
  local.push({k,r:guide.r,dir:s,flat:true,m:new T.Matrix4().makeRotationX(-pi/2).setPosition(x0+guide.x[e],0,s*(gauge+railR+guide.r)),scale:V(guide.r,guide.r,guide.w)})
 }
 const turned=new T.Matrix4(),size=new T.Matrix4(),res=new T.Matrix4(),c0=V()
 const fleet=(g,n,far)=>{const o=levelled(new T.InstancedMesh(g,mat,n),far);o.castShadow=o.receiveShadow=true;o.boundingSphere=new T.Sphere(V(),13);world.add(o);return o}
 // What is drawn once for the whole train: wheels, arms, links, cylinders.
 function gear(){
  const sets=[[ws.tread,local.filter(l=>!l.flat)],[ws.dark,local.filter(l=>l.flat)]].map(([g,l])=>[fleet(g,l.length,[16,34]),l])
  const parts=Object.fromEntries(Object.entries(mv).map(([k,g])=>[k,fleet(g,CARS,[14,30])]));let was=null
  const put=(o,i,car,x,y,a)=>{turned.makeRotationZ(a).setPosition(pin.x+x,pin.y+y,0);res.copy(car).multiply(turned);res.elements[12]-=c0.x;res.elements[13]-=c0.y;res.elements[14]-=c0.z;o.setMatrixAt(i,res)}
  return {wheels:sets.map(q=>q[0]),parts,update(cars,s,spin=null){
   // spin: how far each car's wheels were turned by hand in the shed.
   const own=spin?spin.reduce((a,b)=>a+b,0):0,key=cars.reduce((a,c)=>{const m=c.car.matrix.elements;return a+m[12]*3+m[13]*7+m[14]*11+m[0]+c.tilt*17.3},s)+own*13;if(key===was)return;was=key
   c0.setFromMatrixPosition(cars[4].car.matrix)
   for(const [o,list] of sets){list.forEach((l,i)=>{turned.makeRotationZ(l.dir*(s/l.r+(spin?.[l.k]??0)));size.makeScale(l.scale.x,l.scale.y,l.scale.z);res.copy(cars[l.k].car.matrix).multiply(l.m).multiply(turned).multiply(size);res.elements[12]-=c0.x;res.elements[13]-=c0.y;res.elements[14]-=c0.z;o.setMatrixAt(i,res)});o.instanceMatrix.needsUpdate=true;o.position.copy(c0)}
   cars.forEach((c,i)=>{const q=c.links,m=c.car.matrix;put(parts.arm,i,m,0,0,q.arm);put(parts.link,i,m,...q.top,q.link);put(parts.barrel,i,m,ram.x,ram.y,q.ram);put(parts.rod,i,m,ram.x+q.reach*Math.cos(q.ram),ram.y+q.reach*Math.sin(q.ram),q.ram)})
   for(const o of Object.values(parts)){o.instanceMatrix.needsUpdate=true;o.position.copy(c0)}
  }}
 }
 const shut=new T.Matrix4()
 return [0,1].map(ti=>{
  const cars=[],signs=numbers(canvasTex,ti+1)
  for(let r=0;r<CARS;r++){
   const car=new T.Group();car.matrixAutoUpdate=false;world.add(car)
   const fixed=levelled(new T.Mesh(frames[!r?0:r===CARS-1?2:{2:3,3:4,6:5}[r]??1],mat),far);fixed.castShadow=fixed.receiveShadow=true;car.add(fixed)
   const d=new T.Mesh(signs.car(r),signs.m);d.receiveShadow=true;d.userData.noAO=true;car.add(d)
   const cable=new T.Mesh(chain(),hoseM);cable.castShadow=true;car.add(cable)
   // Everything that tilts hangs in here, still in the car's axes.
   const turn=new T.Group(),cradle=new T.Group();turn.position.set(pin.x+hinge.x,pin.y+hinge.y,0);cradle.position.copy(turn.position).negate();turn.add(cradle);car.add(turn)
   const body=levelled(new T.Mesh(row,mat),far);body.castShadow=body.receiveShadow=true;cradle.add(body)
   const reach=new T.Sphere(V(pin.x+.4,pin.y-.7,0),1.9),many=(g,n)=>{const o=levelled(new T.InstancedMesh(g,mat,n),far);o.castShadow=o.receiveShadow=true;o.boundingSphere=reach;cradle.add(o);return o}
   const vest=vests(),cloth=new T.Mesh(vest.geometry,vestM);cloth.castShadow=cloth.receiveShadow=true;cradle.add(cloth)
   const bars=many(bar,SEATS),leg=flaps.map(g=>many(g,SEATS)),seats=[]
   for(let i=0;i<SEATS;i++){
    const seat=new T.Group(),M=seatMatrix(seatZ(i));M.decompose(seat.position,seat.quaternion,seat.scale);cradle.add(seat);let was=null,fw=null,worn=null
    seats.push({seat,pose(turn,x,own=null){
     if(turn!==was||own!==worn){was=turn;worn=own;bars.setMatrixAt(i,shut.copy(M).multiply(place(axle.x,axle.y,axle.z,turn)));bars.instanceMatrix.needsUpdate=true;vest.hang(i,turn,own)}
     const f=x.flap??1;if(f!==fw){fw=f;[-1,1].forEach((d,j)=>{const h=flapHinge(d);leg[j].setMatrixAt(i,shut.copy(M).multiply(place(h.x,h.y,h.z,0,d*(1-f)*flapOpen)));leg[j].instanceMatrix.needsUpdate=true})}
    }})
   }
   const c={car,seats,cradle,tilt:-1,links:linkage(0),parts:{body,bars,cloth,signs:d,fixed,flaps:leg},lie(u){if(u===c.tilt)return;c.tilt=u;const a=u*swing;turn.rotation.z=-a;c.links=linkage(a);drape(cable.geometry,a)}}
   c.lie(0);cars.push(c)
  }
  cars.gear=gear()
  return cars
 })
}
