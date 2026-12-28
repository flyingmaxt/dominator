// Jersey Devil Coaster in three.js: puts the ride together from trackwork.js
// (the rail, lift, brakes, walkways, transfer table), supports.js, station.js,
// booth.js, panel.js, train.js, grounds.js and cast.js, and has the cameras,
// the light and what the pointer can touch. What each part is built from
// stands in its own file.
import * as T from 'three'
import {skyMaterial,environment,pipeline,followShadow} from '../../engine/look.js'
import {stage} from '../../engine/stage.js'
import {refresh,untangle} from '../../engine/still.js'
import {everybody,setUniform} from '../../engine/appearance.js'
import {preloadPeopleTextures} from '../../engine/people.js'
import {frame,wrap,carFrame,CARS,P,RAIL,half,sAt,crestS,chainStart,table,bay} from './track.js'
import {station,seatX,sit} from './platform.js'
import {trackwork} from './trackwork.js'
import {walk,spots} from './outside.js'
import {makeFieldPanels} from './fieldpanels.js'
import {buildStation} from './station.js'
import {makeBooth} from './booth.js'
import {makeLocks} from './lockgear.js'
import {makePowerRoom} from './powerroom.js'
import {makePanel} from './panel.js'
import {grounds} from './grounds.js'
import {makeTrains} from './train.js'
import {seatMatrix} from './seat.js'
import {closedOn} from './fit.js'
import {makeCast} from './cast.js'
import {makeUnloadBox} from './unloadbox.js'
import {makeLever} from './lever.js'
import {makeWorkshop} from './workshop.js'
import {makeGateworks} from './gateworks.js'
import {makeOwnhands,keepSight} from '../../engine/ownhands.js'
import {gateById} from './fences.js'
import {eyesFor,pointById,placeOf,shop} from './defects.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const views=['booth','mech','platform','station','lift','top','block','brakes','transfer','power','offride','pov','follow']
export const viewNames={booth:'Booth',mech:'Maintenance',platform:'Platform',station:'Station',lift:'Lift',top:'Top of the lift',block:'Block brake',brakes:'Final brakes',transfer:'Transfer table',power:'Power room',offride:'Off-ride',pov:'Seat POV',follow:'Follow'}
// Under the station's roof.
const roof={...station.roof,top:P+station.roof.ridge}
// The sun over the park (40.1 north; 20 degrees of declination: late July) in
// the ride's axes: the station runs toward 286 degrees on the compass, the
// unload side looks 16 degrees east of north.
const lat=40.14*pi/180,tilt=20*pi/180,along=[-.963,.2697],across=[.2697,.963]
function sunAt(hour,out){
 const h=(hour-13.05)*pi/12,e=-Math.cos(tilt)*Math.sin(h),n=Math.cos(lat)*Math.sin(tilt)-Math.sin(lat)*Math.cos(tilt)*Math.cos(h),u=Math.sin(lat)*Math.sin(tilt)+Math.cos(lat)*Math.cos(tilt)*Math.cos(h)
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
 const cam=new T.PerspectiveCamera(60,1,.08,1500)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0018)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.4);sun.castShadow=true;scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048)
 const fill=new T.HemisphereLight(0xe0e9f8,0x857a62,.45);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(900,48,24),skyMaterial());sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)
 const post=pipeline(renderer,scene,cam,{quality}),lod={get level(){return post.level},frame:0}
 const world=new T.Group();scene.add(world)

 // ---- The ride and what it stands in.
 const st=stage(),{canvasTex}=st
 const tw=trackwork(world,st),stn=buildStation(world,st,tw),land=grounds(world,st,stn)
 const panel=makePanel(),box=makeUnloadBox(world),lever=makeLever(world),fields=makeFieldPanels(world,tw.sled),booth=makeBooth({S:stn,world,panel}),locks=makeLocks({world,M:st.M,canvasTex,panel})
 const plant=makePowerRoom({world,S:stn}),{cabs,room}=plant
 const trains=makeTrains({world,canvasTex})
 const gateworks=makeGateworks({world,st,S:stn}),workshop=makeWorkshop({world,cam,S:st,trains}),ownhands=makeOwnhands({world,cam,S:st,gateworks,gateById,placeOf,pointById})
 // The crew as in the off-ride video: blue polos, khaki shorts.
 setUniform('crew',{shirt:[38,86,168],tag:[236,236,230]})
 const cast=makeCast({world,cam,post:lod,panel,micTop:booth.micTop,cabinet:id=>cabs.handle(id)})
 // Light under the roof when it is dark outside.
 const evening=[-10.5,-1,9].map(x=>{const l=new T.PointLight(0xf2f0ff,0,19,1.3);l.position.set(x,P+3.5,.4);world.add(l);return l})
 untangle(scene)

 // ---- Cameras.
 const debugCam={free:null},look={yaw:0,pitch:0,dist:1}
 const lean={x:0,z:0};let eyeUp=1.66,frameMs=16,mode='booth',width=0,height=0,lastScale=0,last=performance.now(),seatPick=0,steady=false,followTrain=0
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height&&lastScale===post.scale())return
  lastScale=post.scale();width=w;height=h
  const ratio=post.scale()*Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 const tmpM=new T.Matrix4(),X=V(),Y=V(),Z=V(0,0,1)
 // Each car stands on its own wheels and those of the car behind it.
 const axle=half/CARS
 function carMatrix(t,k){
  const at=o=>carFrame(o?{s:t.s+o}:t,k),off=!!(t.lane||t.back),a=off?null:at(-axle).p,b=off?null:at(axle).p,{p,t:g,u}=at(0)
  if(off)X.set(...g);else X.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
  Y.set(...u);Z.crossVectors(X,Y).normalize();Y.crossVectors(Z,X)
  return tmpM.makeBasis(X,Y,Z).setPosition(off?p[0]:(a[0]+b[0])/2,off?p[1]:(a[1]+b[1])/2,off?p[2]:(a[2]+b[2])/2)
 }
 const lens=(fov,dist)=>Math.min(100,fov*dist**.4)
 const riderEye=V(0,1.62,.3)
 // Beside the track at s: out meters to the rider's right, high above the rails.
 const beside=(s,out,high)=>{const {p,t}=frame(s),l=Math.hypot(t[0],t[2]);return {e:V(p[0]-t[2]/l*out,p[1]+high,p[2]+t[0]/l*out),h:Math.atan2(t[0],t[2])}}
 function camera(s,role){
  look.fov=0;cam.fov=60;cam.up.set(0,1,0)
  if(debugCam.free){const f=debugCam.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);cam.fov=f[6]||50;cam.updateProjectionMatrix();return}
  const aim=(e,yaw,pitch,fov)=>{
   cam.position.copy(e);look.fov=fov
   const y=look.heading=yaw+look.yaw,p=look.tilt=Math.max(-1.45,Math.min(1.45,pitch+look.pitch))
   cam.lookAt(e.x+Math.sin(y)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(y)*Math.cos(p));cam.fov=lens(fov,look.dist)
  }
  const toward=(e,q,fov)=>aim(e,Math.atan2(q.x-e.x,q.z-e.z),Math.atan2(q.y-e.y,Math.hypot(q.x-e.x,q.z-e.z)),fov)
  // Down on a knee for what is low, and the head as close to the work as an
  // arm is long.
  const bend=o=>{
   const g=s.wrench?s.gauge:null,d=g?.d,p=d?pointById[d.p]:g?.p,i=d?p.items.find(i=>i.id===d.item):g?.item,busy=i&&(s.gripping||s.turning||g?.q),hands=i&&(s.gripping||s.turning),y=o.y??0,ease=steady?1:1-Math.exp(-Math.min(200,frameMs)/260)
   const k=g?.kind==='gate'&&s.unlocking?g.g.lockAt:null,w=k??(busy?placeOf(s,p,i):null),want=k?1.52:busy?eyesFor(i,w,y):1.66,dx=w?w.x-o.x:0,dz=w?w.z-o.z:0,far=Math.hypot(dx,dz)||1,near=hands||k?Math.min(.75,Math.max(0,far-Math.sqrt(Math.max(.04,.36-(y+want-w.y)**2)))):0
   const was=V(o.x+lean.x,y+eyeUp,o.z+lean.z);eyeUp+=(want-eyeUp)*ease;lean.x+=(dx/far*near-lean.x)*ease;lean.z+=(dz/far*near-lean.z)*ease
   const e=V(o.x+lean.x,y+eyeUp,o.z+lean.z);if(w)keepSight(look,w,was,e);return e
  }
  if(mode==='booth'){
   // The operator's own eyes, at the panel, in the booth or out on foot.
   const o=s.op,d=station.console,off=smooth((Math.hypot(o.x-d.x,o.z-d.z)-.12)/1.3),e=bend(o)
   e.z+=.07*(1-off);aim(e,0,-.6+.52*off,80)
  }else if(mode==='mech')aim(bend(s.fitter),0,-.12,78)
  else if(mode==='platform'){
   const me=s.crews[Math.max(0,s.playerCrew)];aim(V(me.x,(me.y??P)+1.64,me.z),me.side?pi:0,-.3,76)
  }else if(mode==='station')aim(V(station.rear+1.1,P+2.35,2.55),pi/2+.22,-.2,74)
  else if(mode==='lift'){const q=frame(chainStart-3);toward(V(q.p[0]-1.4,q.p[1]+2.2,q.p[2]-3.4),V(...frame(chainStart+24).p),66)}
  else if(mode==='top'){const q=frame(crestS-3);aim(V(q.p[0]-6.4,q.p[1]+1.75,q.p[2]+3.1),pi/2+.42,-.24,70)}
  else if(mode==='block'){const q=beside(601.2,(walk.in+walk.out)/2+.2,1.62);aim(q.e,q.h+.16,-.2,72)}
  else if(mode==='brakes'){const q=beside(838.4,(walk.in+walk.out)/2+.25,1.62);aim(q.e,q.h+.1,-.2,72)}
  else if(mode==='transfer')toward(V(-14.4,RAIL+3.1,6.6),V(-28.5,RAIL-.5,3.4),70)
  else if(mode==='power')aim(V(room.x0+.75,room.floor+1.66,room.z0+.75),pi/2-.42,-.14,74)
  else if(mode==='offride'){
   const r=92*look.dist,a=-.42+look.yaw,c=V(47,13,-3)
   cam.fov=60;cam.position.set(c.x+Math.sin(a)*r,31+look.pitch*80,c.z+Math.cos(a)*r);cam.position.y=Math.max(cam.position.y,1.7);cam.lookAt(c)
  }else if(mode==='pov'){
   const t=s.trains[followTrain],m=carMatrix(t,seatPick).clone(),eye=riderEye.clone().applyMatrix4(seatMatrix()).applyMatrix4(m)
   // The pitch of the chain dogs drives the small motion of the head
   // against the seat. It dies away when the chain stops.
   const bump=steady?0:t.phase==='lift'?Math.min(1,t.v/1.5)*Math.sin(2*pi*t.s/.39):0
   eye.addScaledVector(Y,bump*.002)
   const dir=X.clone().applyAxisAngle(Y,look.yaw).applyAxisAngle(Z,look.pitch-.1+.002*bump)
   cam.position.copy(eye);cam.up.copy(Y);cam.lookAt(eye.add(dir));cam.fov=84*look.dist**.3;cam.updateProjectionMatrix();return
  }else{
   // Behind the train and above it, on the way it has just come. Dragging
   // swings the view.
   const t=s.trains[followTrain],r=(17+4*look.dist)*look.dist**.5,back=frame(wrap(t.s-r)),mid=carFrame(t,3),e=t.lane||t.back?V(mid.p[0]-r,mid.p[1]+4,mid.p[2]+3):V(...back.p).addScaledVector(V(...back.u),2.7+1.2*look.dist)
   const c=V(...mid.p).addScaledVector(V(...mid.u),1),d=c.clone().sub(e),yaw=Math.atan2(d.x,d.z)+look.yaw,pitch=Math.max(-1.4,Math.min(1.4,Math.atan2(d.y,Math.hypot(d.x,d.z))+look.pitch))
   e.y=Math.max(e.y,1);cam.position.copy(e);cam.lookAt(e.x+Math.sin(yaw)*Math.cos(pitch),e.y+Math.sin(pitch),e.z+Math.cos(yaw)*Math.cos(pitch));cam.fov=66
  }
  cam.up.set(0,1,0);cam.updateProjectionMatrix()
 }

 // ---- Drawing.
 let within=false,shadowDue=false,shadowMode='',adapt=1
 const focus=V()
 function draw(s,role,ui={}){
  resize()
  const now=performance.now(),ms=now-last,t=s.time;last=now;frameMs=ms;lod.frame++
  camera(s,role)
  // The eye opens up under the roof, as the cameras do.
  {
   const c=cam.position,d=Math.max(roof.x0-c.x,c.x-roof.x1,roof.z0-c.z,c.z-roof.z1,c.y-roof.top,0),want=1+.42*Math.max(0,1-d/4)
   adapt+=(want-adapt)*(steady||ms>900?1:1-Math.exp(-ms/450));renderer.toneMappingExposure=adapt
  }
  // Sun and sky.
  const day=s.daylight??1,storm=!!s.weatherHold,flash=steady?0:Math.max(0,1-(t-(s.flashAt??-9))*3),sunlight=sky.material.uniforms.sun.value
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  sunAt(s.hour??12,sunlight)
  sun.color.setRGB(1,.6+.32*day,.36+.47*day);sun.intensity=day*(storm?.65:1.6+1.88*sunlight.y);fill.intensity=.3+.78*day+flash*1.9
  scene.fog.color.setRGB(.038+.51*day,.061+.612*day,.104+.7*day)
  stn.glow.emissiveIntensity=day<.6?2.6:1.1
  for(const l of evening)l.intensity=(1-day)*11
  // In the power room one of those lamps hangs from its ceiling.
  {const down=cabs.update(s,cam,ms),l=evening[0];if(down){l.position.set(Math.max(room.x0+1,Math.min(room.x1-1,cam.position.x)),room.ceil-.25,-4.1);l.intensity=1.7}else l.position.set(-10.5,P+3.5,.4)
   // In the storage building the other two hang over its walkways.
   const inn=workshop.inside(cam.position);if(inn!==within){within=inn;evening[1].position.set(...inn?[-35.5,4.6,5.6]:[-1,P+3.5,.4]);evening[2].position.set(...inn?[-43.5,4.6,7.7]:[9,P+3.5,.4])}
   if(inn)evening[1].intensity=evening[2].intensity=9}
  land.lamps.emissiveIntensity=day<.6?3.2:0
  land.ripple.offset.set(t*.012%1,t*.007%1);land.doors.update(s)
  // The ride's own machinery, the platform.
  tw.update(s);stn.update(s,Math.min(.1,ms/1000));box.update(s,1-Math.exp(-ms/45));fields.update(s,1-Math.exp(-ms/45));booth.lampM.emissiveIntensity=day<.6?1.6:.5
  // Trains and riders.
  const detail=[1,1.2,1.5,1.85][lod.level]
  cast.begin()
  s.trains.forEach((tr,ti)=>{
   const cars=trains[ti],busy=cast.busy(s,tr);let near=1e9
   cars.forEach((c,k)=>{
    const m=carMatrix(tr,k),sc=c.seats[0]
    c.car.matrix.copy(m);c.car.matrixWorldNeedsUpdate=true
    const far=cam.position.distanceTo(focus.set(m.elements[12],m.elements[13],m.elements[14]))*detail
    near=Math.min(near,far)
    const x=tr.seats[k],p=x.p,on=p&&far<=110&&p.state!=='leave'&&p.state!=='board',fit=p&&far<=110?cast.fit(p,t,!on):null
    const turn=closedOn(x,fit);sc.turned=turn;sc.pose(turn,x,fit)
    if(on)cast.rider(p,x,k,sc.seat,turn,fit,tr,t,far,!(mode==='pov'&&ti===followTrain&&k===seatPick),busy)
   })
   cars.gear.update(cars,tr.s-(tr.back||0),near<60,workshop.spin(ti))
  })
  cast.endRiders()
  cast.draw(s,t,{mode,trains,ui});lever.update(s,cast.tool,mode==='booth'||mode==='platform'?cam:null)
  gateworks.update(s,cam);workshop.update(s,{ms,mode,torch:ui.torch,lit:ownhands.update(s,{ms,mode,torch:ui.torch,at:mode===(s.role==='operator'?'booth':s.role==='maintenance'?'mech':'platform')})})
  // In the operator's hand while they speak.
  booth.mic.visible=!(s.pa&&t-s.pa.at<1);locks.update(s);plant.locks.update(s,cam,ms)
  panel.update(s,ui)
  sky.position.copy(cam.position)
  if(mode==='follow'){const {p}=carFrame(s.trains[followTrain],3);followShadow(sun,V(...p),46)}
  else if(mode==='offride')followShadow(sun,V(48,8,-3),118)
  else if(mode==='lift'||mode==='top'||mode==='pov'||mode==='block')followShadow(sun,V(cam.position.x,cam.position.y,cam.position.z),48)
  else followShadow(sun,V(cam.position.x,cam.position.y,cam.position.z),mode==='brakes'||mode==='transfer'?34:25)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,170)
  // The sun's shadows every second frame, unless the view itself is racing
  // along or has just changed.
  shadowDue=mode!==shadowMode||mode==='follow'||mode==='pov'||steady||!shadowDue;shadowMode=mode
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=shadowDue
  refresh(scene);post.render(ms,now/1000)
 }

 // ---- What the attendant's pointer is on: the nearest button, seat or guest.
 const proj=V()
 function pickPlatform(s,nx,ny){
  const me=s.crews[s.playerCrew];if(!me||mode!=='platform')return null
  let best=null,bd=.09
  const tryAt=(x,y,z,hit)=>{
   proj.set(x,y,z);if(proj.distanceTo(cam.position)>6)return
   proj.project(cam);if(proj.z>1)return
   const d=Math.hypot(proj.x-nx,(proj.y-ny)/cam.aspect);if(d<bd){bd=d;best=hit}
  }
  for(const t of s.platformTrains)for(let k=0;k<CARS;k++){
   const x=t.seats[k],X=seatX(t,k)+sit,kind=s.handWork(me,x)
   tryAt(X,RAIL+1.15,0,{kind,k,train:t.id});tryAt(X,RAIL+.7,me.side?.2:-.2,{kind,k,train:t.id})
  }
  for(const w of s.walkers)if(w.state==='gate'||w.state==='board'&&w.stage<2)tryAt(w.x,P+1.25,w.z,{kind:'measure',k:w.id})
  return best
 }

 return {
  draw,cam,renderer,panel,
  setMode(m){mode=m;look.yaw=look.pitch=0;look.dist=1},
  get mode(){return mode},
  get heading(){return look.heading??0},
  warm:()=>everybody(),
  setSeat(i){seatPick=i},setTrain(i){followTrain=i},
  set steady(on){steady=on},
  // Zoomed in, the same drag turns the view less.
  drag(dx,dy){const k=look.fov?cam.fov/look.fov:1;look.yaw-=dx*.004*k;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch-dy*.003*k))},
  // Toward the pointer (nx, ny from -1 to 1): what is under it stays there.
  zoom(k,nx=0,ny=0){
   const was=look.dist;look.dist=Math.max(look.fov?.01:.07,Math.min(2.5,was*k))
   if(!look.fov)return
   const rays=d=>{const h=Math.tan(lens(look.fov,d)*pi/360);return [nx*h*cam.aspect,ny*h]},y=look.heading,p=look.tilt,[a,b]=rays(was),[c,d]=rays(look.dist)
   const flat=(v,p)=>Math.cos(p)-v*Math.sin(p),azimuth=y-Math.atan2(a,flat(b,p)),rise=(Math.sin(p)+b*Math.cos(p))/Math.hypot(1,a,b)
   const p1=Math.asin(Math.max(-1,Math.min(1,rise*Math.hypot(1,c,d)/Math.hypot(1,d))))-Math.atan(d),y1=azimuth+Math.atan2(c,flat(d,p1))
   const lean=Math.max(-1.2,Math.min(1.2,look.pitch+p1-p))-look.pitch;look.pitch+=lean;look.tilt+=lean
   const turn=Math.atan2(Math.sin(y1-y),Math.cos(y1-y));look.yaw+=turn;look.heading+=turn
  },
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode},
  pick(nx,ny,page){return mode==='booth'?panel.pick(nx,ny,cam,page):null},
  // In the power room: a cabinet's switch or door, what is behind the PLC's, and
  // the LOCKOUT with its holder.
  pickCabinet(nx,ny){return mode==='booth'||mode==='mech'||mode==='power'?cabs.pick(nx,ny,cam):null},
  cabinetLatch:(id,open)=>cabs.latch(id,open),
  readCabinet(nx,ny,s){return mode==='booth'||mode==='mech'||mode==='power'?cabs.read(nx,ny,cam,s):null},
  pickLock(nx,ny){return mode==='booth'||mode==='mech'?plant.locks.pick(nx,ny,cam):null},
  cabinetHandle:id=>cabs.handle(id),
  pickThing(nx,ny){return mode==='booth'?booth.pick(nx,ny,cam):null},
  pickPlatform,
  // A button of the unload side's box, for whoever stands at it.
  pickBox(nx,ny){return mode==='booth'||mode==='platform'?box.pick(nx,ny,cam):null},
  // One of the panels out on the ride, for whoever stands at it: {where,op}.
  // Turned to a heading, level with the eyes at 0.
  // A step (k, 0 to 1) toward looking that way.
  lead(yaw,pitch,k){const d=yaw-look.heading;look.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*k;look.pitch+=(pitch-look.tilt)*k},
  get eye(){return mode==='mech'||mode==='booth'?eyeUp:1.66},
  lean,
  turnBy(a){look.yaw+=a},
  turnTo(yaw,pitch=0,dist=1){eyeUp=1.66;lean.x=lean.z=0;look.yaw=yaw;look.pitch=pitch+.08;look.dist=dist},
  pickField(nx,ny){return mode==='booth'?fields.pick(nx,ny,cam):null},
  debug:{fields,spots,seatX,post,trains,scene,world,cam:debugCam,look,renderer,land,tw,stn,booth,plant,workshop,gateworks,ownhands,T}
 }
}
