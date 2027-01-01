// Ka in three.js: puts the ride together from trackwork.js (track, switches,
// brakes, launch), tower.js, station.js, booth.js, panel.js, boxes.js,
// train.js, grounds.js with winch.js, and cast.js; for maintenance from
// gateworks.js, catwalks.js, hardware.js, workshop.js and powerroom.js; and has
// the cameras, the light and what the pointer can touch. What each part is built from stands
// in its own file.
import * as T from 'three'
import {skyMaterial,environment,pipeline,followShadow} from '../../engine/look.js'
import {stage} from '../../engine/stage.js'
import {refresh,untangle} from '../../engine/still.js'
import {everybody,setUniform} from '../../engine/appearance.js'
import {preloadPeopleTextures} from '../../engine/people.js'
import {makeEyes,makeStoop} from '../../engine/eyes.js'
import {makeOwnhands,keepSight} from '../../engine/ownhands.js'
import {makeMarks} from '../../engine/marks.js'
import {stepladder} from '../../engine/workroom.js'
import {motionBlur} from '../../engine/motion.js'
import {riderHead,tremble} from '../../engine/ridecam.js'
import {frame,ground,wrap,felt,carOffset,P,RAIL,CARS,SEATS,carS,storage,launch,top,hillTop,marks,sAt,docks} from './track.js'
import {station,seatsOf,rowX,HIGH} from './layout.js'
import {trackwork} from './trackwork.js'
import {tower} from './tower.js'
import {buildStation} from './station.js'
import {makeBooth,boothReflections} from './booth.js'
import {makePanel} from './panel.js'
import {makeBoxes,buttonAt} from './boxes.js'
import {panelButtons} from './platform.js'
import {grounds} from './grounds.js'
import {floorY,lightsAt,within as inHall} from './winch.js'
import {makeTrains,axle} from './train.js'
import {seatMatrix} from './seat.js'
import {closedOn} from './fit.js'
import {makeCast} from './cast.js'
import {makeGateworks} from './gateworks.js'
import {makeCatwalks} from './catwalks.js'
import {makeHardware} from './hardware.js'
import {makeWorkshop} from './workshop.js'
import {makePowerRoom} from './powerroom.js'
import {makeLockGear} from '../iron-menace/lockgear.js'
import {points as lockPoints,hung} from './lockout.js'
import {gateById} from './fences.js'
import {placeOf,pointById,eyesFor} from './defects.js'
import {room,shop} from './outside.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI,perCar=4
export const views=['booth','mech','platform','station','launch','winch','power','top','brakes','offride','pov','follow']
export const viewNames={booth:'Booth',mech:'Maintenance',platform:'Platform',station:'Station',launch:'Launch',winch:'Winch',power:'Cabinets',top:'Top of the tower',brakes:'Brakes',offride:'Off-ride',pov:'Seat POV',follow:'Follow'}
const {roof}=station,wide=roof.half
// The sun over the park (40.14 north; 20 degrees of declination: late July) in
// the ride's axes: it launches toward 61.7 degrees on the compass.
const lat=40.14*pi/180,tilt=20*pi/180,along=[.88056,.47393],across=[.47393,-.88056]
function sunAt(hour,out){
 const h=(hour-13.07)*pi/12,e=-Math.cos(tilt)*Math.sin(h),n=Math.cos(lat)*Math.sin(tilt)-Math.sin(lat)*Math.cos(tilt)*Math.cos(h),u=Math.sin(lat)*Math.sin(tilt)+Math.cos(lat)*Math.cos(tilt)*Math.cos(h)
 return out.set(e*along[0]+n*along[1],Math.max(.07,u),e*across[0]+n*across[1]).normalize()
}

export function view(canvas){
 preloadPeopleTextures()
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1
 let quality=new URLSearchParams(location.search).get('quality')
 try{quality??=localStorage.getItem('dominator-graphics')}catch{}
 const scene=new T.Scene();scene.matrixWorldAutoUpdate=false     // engine/still.js
 const cam=new T.PerspectiveCamera(60,1,.08,1900)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0013)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.4);sun.castShadow=true;scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048)
 const fill=new T.HemisphereLight(0xdfe9f8,0x7d765e,.45);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(1300,48,24),skyMaterial());sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)
 const blur=motionBlur(cam),post=pipeline(renderer,scene,cam,{quality,motion:blur}),lod={get level(){return post.level},frame:0}
 const world=new T.Group();scene.add(world)

 // ---- The ride and what it stands in.
 const st=stage(),{canvasTex}=st
 const tw=trackwork(world,st);tower(world,st,tw.S)
 const stn=buildStation(world,st,tw.S),land=grounds(world,st,tw.S)
 const panel=makePanel(),booth=makeBooth({S:tw.S,world,panel,stn}),boxes=makeBoxes(world)
 booth.reflect(boothReflections(renderer))
 const trains=makeTrains({world,canvasTex})
 // The crew: royal blue polos, khaki shorts, as at the park's other coasters.
 setUniform('crew',{shirt:[28,62,150],tag:[236,238,240]})
 const plant=makePowerRoom({world,S:st}),{cabs}=plant
 const cast=makeCast({world,cam,post:lod,panel,micTop:booth.micTop,cabinet:id=>cabs.handle(id)})
 // What maintenance walks on, unlocks and works at.
 const gateworks=makeGateworks({world,st,S:tw.S}),catwalks=makeCatwalks({world,st,S:tw.S}),hardware=makeHardware({world,S:tw.S}),workshop=makeWorkshop({world,S:tw.S})
 const marksL=makeMarks({world,cam,S:st,placeOf,pointById,inRoom:p=>cabs.inside(p)||workshop.store(p)||inHall(p),shown:()=>true,trains:4,wheels:CARS}),ladder=stepladder({world,S:tw.S})
 const ownhands=makeOwnhands({world,cam,S:st,gateworks,gateById,placeOf,pointById})
 const locks=makeLockGear({world,M:st.M,canvasTex,lock:{points:{booth:lockPoints.booth},hung,room}})
 // Light under the roof when it is dark outside; in the winch's hall always.
 const evening=[-6.5,6.5].map(x=>{const l=new T.PointLight(0xffe9c8,0,20,1.3);l.userData.home=[x,P+4.6,0];l.position.set(...l.userData.home);world.add(l);return l})
 untangle(scene)

 // ---- Cameras.
 const debugCam={free:null},eyes=makeEyes(cam),{look,aim}=eyes
 // Whoever does maintenance: how high their eyes are, how far they lean.
 const stoop=makeStoop({look,placeOf,pointById,eyesFor,keepSight});let frameMs=16
 let mode='booth',width=0,height=0,lastScale=0,last=performance.now(),seatPick=1,steady=false,moving=true,followTrain=0
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height&&lastScale===post.scale())return
  lastScale=post.scale();width=w;height=h
  const ratio=post.scale()*Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 const tmpV=V(),tmpM=new T.Matrix4(),X=V(),Y=V(),Z=V(0,0,1)
 // Each car stands on its two axles; a train on its way to or from storage, or
 // in it, on that track.
 const aside=t=>t.phase==='storage'||t.phase==='shunt'&&t.off
 function carMatrix(t,k){
  const s=carS(t.s)[k]
  if(aside(t))return tmpM.makeTranslation(frame(s).p[0],1.43,t.phase==='storage'?storage.z[t.lane]:t.off)
  const a=frame(s+axle.rear,t.side).p,b=frame(s+axle.front,t.side).p,{u}=frame(s,t.side),q=-axle.rear/(axle.front-axle.rear)
  X.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();Y.set(...u);Z.crossVectors(X,Y).normalize();Y.crossVectors(Z,X)
  return tmpM.makeBasis(X,Y,Z).setPosition(a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q)
 }
 const riderEye=V(0,1.66,.34)
 // What the ride does to a camera: pushes a rider's head about, and shakes
 // one beside the track while a train goes past.
 const head=riderHead(),wasAt={time:0,v:0,train:-1,pull:0}
 let sway=null,rumble=0
 function feel(s){
  const t=s.trains[followTrain],dt=s.time-wasAt.time,same=wasAt.train===followTrain&&dt>0&&dt<1.5
  if(same)wasAt.pull+=((t.v-wasAt.v)/dt-wasAt.pull)*(1-Math.exp(-dt/.06));else if(wasAt.train!==followTrain){wasAt.pull=0;head.rest()}
  Object.assign(wasAt,{time:s.time,v:t.v,train:followTrain})
  const on=moving&&!steady,k=Math.min(1,Math.abs(t.v)/57)
  sway=on?head.step(same?dt:0,felt(carS(t.s)[Math.floor(seatPick/perCar)],t.v,wasAt.pull),k**1.2*(t.phase==='run'?1.35:t.phase==='brakes'?1.2:1),s.time):null
  rumble=0
  if(on&&['launch','brakes','top','platform','station'].includes(mode))for(const o of s.trains)if(Math.abs(o.v)>9){const d=cam.position.distanceTo(tmpV.set(...frame(o.s,o.side).p));rumble=Math.max(rumble,Math.min(1,Math.abs(o.v)/50)*Math.max(0,1-d/26)**1.5)}
 }
 const over=(x,z,h)=>V(x,ground(x,z)+h,z)
 function camera(s,role){
  look.fov=0;cam.fov=60;cam.up.set(0,1,0)
  if(debugCam.free){const f=debugCam.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);cam.fov=f[6]||50;cam.updateProjectionMatrix();return}
  if(mode==='booth'){
   // The operator's own eyes, at the panel or out on foot.
   const o=s.op,off=Math.min(1,Math.max(0,Math.hypot(o.x-station.console.x,o.z-station.console.z)-.15)/1.5),e=stoop.eyes(s,o,frameMs,steady);aim(V(e.x+.1*(1-off),e.y,e.z),station.console.face,-.56+.46*off,78)
  }else if(mode==='mech')aim(stoop.eyes(s,s.fitter,frameMs,steady),0,-.12,78)
  else if(mode==='power'){
   const o=s.op,own=role==='operator'&&cabs.inside(o)
   if(own)aim(V(o.x,o.y+1.62,o.z-.15),0,-.18,74);else aim(V(room.x0+.5,room.floor+1.66,room.z0+.55),.98,-.12,74)
  }else if(mode==='platform'){
   const me=s.crews[Math.max(0,s.playerCrew)],D=docks[me.dock];aim(V(me.x,(me.y??P)+1.62-.68*(me.down??0),me.z),(me.post==='panel')===(D.side>0)?0:pi,-.24,74)
  }else if(mode==='station')aim(V(-11.6,P+2.5,-3.2),pi/2-.32,-.16,76)
  else if(mode==='launch')aim(over(63,8.6,2.1),-2.05,-.01,66)
  else if(mode==='winch')aim(V(297.6,floorY+2,9.6),2.55,-.08,74)
  else if(mode==='top'){const {p}=frame(top);aim(V(p[0]+5.5,p[1]+3.4,p[2]+8.5),-pi*.62,-.24,68)}
  else if(mode==='brakes')aim(V(27,13.2,-23.4),pi/2-.1,.12,66)
  else if(mode==='offride'){
   // Over the trees, the whole tower and the launch in one picture.
   const r=225*look.dist,a=-.3+look.yaw
   cam.fov=52;cam.position.set(238+Math.sin(a)*r,72+look.pitch*110,-8+Math.cos(a)*r);cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+2);cam.lookAt(238,58,-8)
  }else if(mode==='pov'){
   const t=s.trains[followTrain],m=carMatrix(t,Math.floor(seatPick/perCar)).clone(),eye=riderEye.clone().applyMatrix4(seatMatrix(seatPick%perCar)).applyMatrix4(m)
   const dir=X.clone().applyAxisAngle(Y,look.yaw).applyAxisAngle(Z,look.pitch-.04+(sway?.nod??0));if(sway)dir.applyAxisAngle(Y,sway.turn)
   if(sway){eye.addScaledVector(X,sway.p[0]).addScaledVector(Y,sway.p[1]).addScaledVector(Z,sway.p[2]);Y.applyAxisAngle(X,sway.lean)}
   cam.position.copy(eye);cam.up.copy(Y);cam.lookAt(eye.add(dir));cam.fov=84*look.dist**.3;cam.updateProjectionMatrix();return
  }else{
   // Beside the train, a little behind it; dragging goes round it.
   const t=s.trains[followTrain],m=carMatrix(t,2),c=V().setFromMatrixPosition(m),a=look.yaw+2.5,r=17*look.dist
   cam.position.set(c.x+Math.cos(a)*r,c.y+4.6*look.dist+look.pitch*20,c.z-Math.sin(a)*r);cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+1.7);cam.lookAt(c);cam.fov=64
  }
  cam.up.set(0,1,0);cam.updateProjectionMatrix()
 }

 // ---- Drawing.
 let shadowDue=false,shadowMode='',adapt=1
 const focus=V(),wasPressed=boxes.map(()=>null)
 function draw(s,role,ui={}){
  resize()
  const now=performance.now(),ms=now-last,t=s.time;last=now;frameMs=ms;lod.frame++
  feel(s);camera(s,role)
  if(rumble){const k=.004*rumble;cam.rotateX(k*tremble(t,1));cam.rotateY(.7*k*tremble(t,2));cam.rotateZ(.8*k*tremble(t,3))}
  const c=cam.position,hall=inHall(c)
  // The eye opens up under the roof, as the cameras do.
  {
   const d=Math.max(roof.x0-c.x,c.x-roof.x1,-wide-c.z,c.z-wide,c.y-roof.ridge,0),want=1+(mode==='booth'&&s.op.y>HIGH-.3?.1:.36)*Math.max(0,1-d/4)
   adapt+=(want-adapt)*(steady||ms>900?1:1-Math.exp(-ms/450));renderer.toneMappingExposure=adapt
  }
  // Sun and sky.
  const day=s.daylight??1,storm=!!s.weatherHold,flash=steady?0:Math.max(0,1-(t-(s.flashAt??-9))*3),sunlight=sky.material.uniforms.sun.value
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  sunAt(s.hour??12,sunlight)
  sun.color.setRGB(1,.6+.32*day,.36+.47*day);sun.intensity=day*(storm?.65:1.6+1.88*sunlight.y);fill.intensity=.3+.78*day+flash*1.9
  scene.fog.color.setRGB(.038+.51*day,.061+.612*day,.104+.7*day)
  stn.glow.emissiveIntensity=day<.6?2.6:1.1
  const store=workshop.store(c)
  evening.forEach((l,i)=>{if(store){l.position.set(i?shop.x1-3.4:shop.x0+3.4,shop.low+2.3,(shop.z0+shop.z1)/2);l.intensity=3.4;return}const at=hall?[lightsAt[i][0],floorY+lightsAt[i][1],lightsAt[i][2]]:l.userData.home;l.position.set(...at);l.intensity=hall?22:(1-day)*12})
  land.lamps.emissiveIntensity=tw.glow.emissiveIntensity=day<.6?3.2:0
  // The ride's own machinery, the platforms, the station panels.
  const mix=1-Math.exp(-ms/45),dt=Math.min(.1,ms/1000)
  tw.update(s,ui.still?0:dt,c);stn.update(s,ui.still?0:dt);land.hall.update(s)
  const beat=t*1.7%1<.5
  boxes.forEach((b,i)=>{const D=s.docks[i],q=D.touched&&t-D.touched.at<.35?D.touched.id:null;wasPressed[i]=q;b.set(s.dockLamps(D),D,q,mix,beat)})
  // Trains and riders.
  const detail=[1,1.2,1.5,1.85][lod.level]
  cast.begin()
  s.trains.forEach((tr,ti)=>{
   const cars=trains[ti],busy=cast.busy(s,tr)
   cars.forEach((q,k)=>{
    const m=carMatrix(tr,k)
    q.car.matrix.copy(m);q.car.matrixWorldNeedsUpdate=true
    const far=c.distanceTo(focus.setFromMatrixPosition(m))*detail
    q.seats.forEach((sc,i)=>{
     const n=k*perCar+i,x=tr.seats[n],p=x.p,on=p&&far<=110&&p.state!=='leave'&&p.state!=='board',fit=p&&far<=110?cast.fit(p,t,!on):null
     const turn=closedOn(x,fit);sc.turned=turn;if(far<160||sc.shown!==turn){sc.shown=turn;sc.pose(turn,x,fit)}
     if(on)cast.rider(p,x,n,sc.seat,turn,fit,tr,t,far,!(mode==='pov'&&ti===followTrain&&n===seatPick),busy)
    })
   })
   cars.gear.update(cars,tr.s,marksL.spin(ti))
  })
  cast.endRiders()
  cast.draw(s,t,{mode,trains,ui,eyes:mode==='booth'||mode==='power'&&role==='operator'&&cabs.inside(s.op)})
  cabs.update(s,cam,ms);gateworks.update(s,cam);catwalks.update(s,ms);hardware.update(s,ms);ladder(stoop.climb)
  marksL.update(s,{ms,mode,torch:ui.torch,lit:ownhands.update(s,{ms,mode,torch:ui.torch,at:mode===(role==='operator'?'booth':role==='maintenance'?'mech':'platform')})})
  locks.update(s,cam,ms);plant.locks.update(s,cam,ms)
  // In the operator's hand while they speak.
  booth.mic.visible=!(s.pa&&t-s.pa.at<1)
  panel.update(s,ui)
  sky.position.copy(c)
  if(mode==='follow'){followShadow(sun,focus.setFromMatrixPosition(trains[followTrain][2].car.matrix),50)}
  else if(mode==='offride')followShadow(sun,V(200,20,-6),200)
  else followShadow(sun,c,{pov:46,top:40,launch:60,brakes:44,winch:30}[mode]??26)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,220)
  // The sun's shadows every second frame, unless the view itself is racing
  // along or has just changed.
  shadowDue=mode!==shadowMode||mode==='follow'||mode==='pov'||steady||!shadowDue;shadowMode=mode
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=shadowDue
  refresh(scene)
  // The train somebody sits in or follows, else the nearest that moves.
  {
   const ride=mode==='pov'||mode==='follow',on=moving&&!steady&&!ui.still&&!['booth','platform','winch'].includes(mode)
   let k=followTrain,near=90;if(!ride){k=-1;s.trains.forEach((o,i)=>{const d=c.distanceTo(focus.setFromMatrixPosition(trains[i][2].car.matrix));if(Math.abs(o.v)>2&&d<near){near=d;k=i}})}
   blur.frame(ms,{on,key:mode+k+(mode==='pov'?seatPick:''),cars:k<0?[]:trains[k].map((q,i)=>({m:q.car.matrix,from:i===CARS-1?-2.1:-1.13,to:i?1.13:2.7}))})
  }
  post.render(ms,now/1000)
 }

 // ---- What the player on a platform points at: a button of their panel or a
 // seat on their side of the train.
 const proj=V(),seatTop=i=>V(0,1.12,.42).applyMatrix4(seatMatrix(i))
 function pickPlatform(s,nx,ny){
  const me=s.crews[s.playerCrew];if(!me||mode!=='platform')return null
  let best=null,bd=.07
  const tryAt=(p,hit,most=.07)=>{
   proj.copy(p);const far=proj.distanceTo(c0);if(far>9)return
   proj.project(cam);if(proj.z>1)return
   const d=Math.hypot(proj.x-nx,(proj.y-ny)/cam.aspect);if(d<Math.min(bd,most)){bd=d;best=hit}
  },c0=cam.position,D=s.docks[me.dock]
  if(me.post==='panel')for(const b of panelButtons){const {p}=buttonAt(D.id,b);tryAt(p,{kind:'panel',k:b},Math.min(.07,.045/Math.max(.35,p.distanceTo(c0))))}
  if(best)return best
  const t=D.train
  if(t)for(const k of seatsOf(D,me.post)){const x=t.seats[k],q=seatTop(k%perCar);tryAt(V(D.x+q.x+carOffset(Math.floor(k/perCar)),RAIL+q.y,D.side*5.6+q.z),{kind:x.dirty&&!x.p?'clean':'check',k})}
  return best
 }

 return {
  draw,cam,renderer,panel,
  setMode(m){mode=m;eyes.reset()},
  turnTo(yaw,pitch=0){stoop.reset();eyes.turnTo(yaw,pitch)},lead:eyes.lead,face:eyes.face,
  get eye(){return mode==='mech'||mode==='booth'?stoop.eye:1.66},lean:stoop.lean,
  get mode(){return mode},
  get heading(){return look.heading??0},
  warm:()=>everybody(),
  setSeat(i){seatPick=i},setTrain(i){followTrain=i},
  set steady(on){steady=on},
  // Motion blur and camera shake.
  set moving(on){moving=on},get moving(){return moving},
  drag:eyes.drag,zoom:eyes.zoom,
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode},
  pick(nx,ny){return mode==='booth'?panel.pick(nx,ny,cam):null},
  pickThing(nx,ny){return mode==='booth'?booth.pick(nx,ny,cam):null},
  pickPlatform,
  readCabinet(nx,ny,s){return ['power','booth','mech'].includes(mode)?cabs.read(nx,ny,cam,s):null},
  pickCabinet(nx,ny){return ['power','booth','mech'].includes(mode)?cabs.pick(nx,ny,cam):null},
  pickLock(nx,ny){return ['booth','power','mech'].includes(mode)?locks.pick(nx,ny,cam)??plant.locks.pick(nx,ny,cam):null},
  cabinetLatch:(id,open)=>cabs.latch(id,open),cabinetHandle:id=>cabs.handle(id),
  debug:{post,trains,scene,world,cam:debugCam,look,renderer,land,tw,stn,booth,cast,cabs,gateworks,catwalks,hardware,workshop,marks:marksL,T}
 }
}
