// El Toro in three.js: puts the ride together from trackwork.js (track, lift,
// winch, brakes, walkways, the wood under them in structure.js), station.js,
// booth.js, panel.js, boxes.js, train.js, grounds.js and cast.js, and has the
// cameras, the light and what the pointer can touch. What each part is built
// from stands in its own file.
import * as T from 'three'
import {skyMaterial,environment,pipeline,followShadow} from '../../engine/look.js'
import {stage} from '../../engine/stage.js'
import {refresh,untangle} from '../../engine/still.js'
import {everybody,setUniform} from '../../engine/appearance.js'
import {preloadPeopleTextures} from '../../engine/people.js'
import {frame,wrap,ground,P,RAIL,CARS,ROWS,PERCAR,SEATS,rowX,seatZ,carS,sAt,crestS,catchHome} from './track.js'
import {station} from './platform.js'
import {trackwork} from './trackwork.js'
import {buildStation} from './station.js'
import {makeBooth} from './booth.js'
import {makePanel} from './panel.js'
import {makeBoxes,buttonAt} from './boxes.js'
import {grounds} from './grounds.js'
import {makeTrains} from './train.js'
import {seatMatrix} from './seat.js'
import {closedOn} from './fit.js'
import {makeCast} from './cast.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI,perCar=PERCAR*SEATS
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const views=['booth','platform','station','lift','winch','top','brakes','offride','pov','follow']
export const viewNames={booth:'Booth',platform:'Platform',station:'Station',lift:'Lift',winch:'Winch',top:'Top of the lift',brakes:'Brakes',offride:'Off-ride',pov:'Seat POV',follow:'Follow'}
// Under the station's roof.
const roof={x0:station.rear,x1:station.front,z0:station.left,z1:station.right,top:P+5.3}
// The sun over the park (40.1 north; 20 degrees of declination: late July) in
// the ride's axes: the station runs toward 221 degrees on the compass.
const lat=40.14*pi/180,tilt=20*pi/180,along=[-.65175,-.75843],across=[-.75843,.65175]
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
 const panel=makePanel(),booth=makeBooth({S:stn,world,panel}),boxes=makeBoxes(world)
 const trains=makeTrains({world,canvasTex})
 // The crew as in a video of the ride's operator: blue polos, khaki shorts.
 setUniform('crew',{shirt:[38,86,168],tag:[236,236,230]})
 const house=tw.winch.position;tw.winch.updateWorldMatrix(true,false)
 const inHouse=tw.winch.localToWorld(V(1.7,.26,-1.35)),turn=V(1,0,0).transformDirection(tw.winch.matrixWorld),winchAt={x:inHouse.x,y:inHouse.y,z:inHouse.z,h:Math.atan2(turn.x,turn.z)}
 const cast=makeCast({world,cam,post:lod,panel,micTop:booth.micTop,winchAt})
 // Light under the roof when it is dark outside.
 const evening=[-9.5,-1.5,7.5].map(x=>{const l=new T.PointLight(0xffe9c8,0,19,1.3);l.position.set(x,P+4.3,1.2);world.add(l);return l})
 untangle(scene)

 // ---- Cameras.
 const debugCam={free:null},look={yaw:0,pitch:0,dist:1}
 let mode='booth',width=0,height=0,lastScale=0,last=performance.now(),seatPick=1,steady=false,followTrain=0
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height&&lastScale===post.scale())return
  lastScale=post.scale();width=w;height=h
  const ratio=post.scale()*Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 const tmpM=new T.Matrix4(),X=V(),Y=V(),Z=V(0,0,1)
 // Each car stands on its two axles.
 function carMatrix(t,k){
  const s=carS(t.s)[k],a=frame(s-.97).p,b=frame(s+.97).p,{u}=frame(s)
  X.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();Y.set(...u);Z.crossVectors(X,Y).normalize();Y.crossVectors(Z,X)
  return tmpM.makeBasis(X,Y,Z).setPosition((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2)
 }
 const lens=(fov,dist)=>Math.min(100,fov*dist**.4)
 const riderEye=V(0,1.68,.33)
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
  if(mode==='booth'){
   // The operator's own eyes, at the panel, at the desk or out on foot.
   const o=s.op,d=station.console,off=smooth((Math.hypot(Math.max(0,o.x-station.desk.x,d.x-o.x),o.z-d.z)-.15)/1.5)
   aim(V(o.x,o.y+1.66,o.z+.1*(1-off)),-.34*(1-off),-.5+.42*off,80)
  }else if(mode==='platform'){
   const me=s.crews[Math.max(0,s.playerCrew)];aim(V(me.x,(me.y??P)+1.64,me.z),me.side?0:pi,-.24,76)
  }else if(mode==='station')aim(V(station.rear+1.3,P+2.5,4.9),pi/2+.3,-.16,76)
  else if(mode==='lift'){const q=beside(catchHome-16,-4.6,2.4);toward(q.e,V(...frame(catchHome+14).p),68)}
  else if(mode==='winch')toward(V(house.x+5.4,house.y+2.5,house.z-4.2),V(house.x-.4,house.y+1.1,house.z),64)
  else if(mode==='top'){const q=beside(crestS-9,-1.45,1.55);aim(q.e,q.h,-.05,72)}
  else if(mode==='brakes'){const q=beside(sAt(-38),-3.1,3.1);aim(q.e,q.h-.12,-.24,68)}
  else if(mode==='offride'){
   const r=170*look.dist,a=2.55+look.yaw
   cam.fov=48;cam.position.set(18+Math.sin(a)*r,46+look.pitch*80,-14+Math.cos(a)*r);cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+1.7);cam.lookAt(18,18,-14)
  }else if(mode==='pov'){
   const t=s.trains[followTrain],m=carMatrix(t,Math.floor(seatPick/perCar)).clone(),eye=riderEye.clone().applyMatrix4(seatMatrix(seatPick%perCar)).applyMatrix4(m)
   const dir=X.clone().applyAxisAngle(Y,look.yaw).applyAxisAngle(Z,look.pitch-.05)
   cam.position.copy(eye);cam.up.copy(Y);cam.lookAt(eye.add(dir));cam.fov=84*look.dist**.3;cam.updateProjectionMatrix();return
  }else{
   // Behind the train and a little above it, on the way it has just come: the
   // one line through the timber that is always free. Dragging swings the view.
   const t=s.trains[followTrain],r=(24+4*look.dist)*look.dist**.5,back=frame(wrap(carS(t.s)[CARS-1]-r+14)),mid=frame(wrap(carS(t.s)[1])),e=V(...back.p).addScaledVector(V(...back.u),2.5+1.1*look.dist)
   const c=V(...mid.p).addScaledVector(V(...mid.u),1),d=c.clone().sub(e),yaw=Math.atan2(d.x,d.z)+look.yaw,pitch=Math.max(-1.4,Math.min(1.4,Math.atan2(d.y,Math.hypot(d.x,d.z))+look.pitch))
   cam.position.copy(e);cam.lookAt(e.x+Math.sin(yaw)*Math.cos(pitch),e.y+Math.sin(pitch),e.z+Math.cos(yaw)*Math.cos(pitch));cam.fov=66
  }
  cam.up.set(0,1,0);cam.updateProjectionMatrix()
 }

 // ---- Drawing.
 let shadowDue=false,shadowMode='',adapt=1
 const focus=V()
 function draw(s,role,ui={}){
  resize()
  const now=performance.now(),ms=now-last,t=s.time;last=now;lod.frame++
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
  land.lamps.emissiveIntensity=day<.6?3.2:0
  land.ripple.offset.set(t*.012%1,t*.007%1)
  // The ride's own machinery, the platform, the booth and the box.
  const mix=1-Math.exp(-ms/45)
  tw.update(s);stn.update(s)
  {const blink=Math.floor(t*2.5)%2===0;for(const [id,q] of Object.entries(boxes))q.set(s.panels[id].enable,s.desk.power&&(s.enables[id]||s.enableWanted(id)&&blink),mix)}
  // Trains and riders.
  const detail=[1,1.2,1.5,1.85][lod.level]
  cast.begin()
  s.trains.forEach((tr,ti)=>{
   const cars=trains[ti],busy=cast.busy(s,tr)
   cars.forEach((c,k)=>{
    const m=carMatrix(tr,k)
    c.car.matrix.copy(m);c.car.matrixWorldNeedsUpdate=true
    const far=cam.position.distanceTo(focus.set(m.elements[12],m.elements[13],m.elements[14]))*detail
    c.seats.forEach((sc,i)=>{
     const n=k*perCar+i,x=tr.seats[n],p=x.p,on=p&&far<=110&&p.state!=='leave'&&p.state!=='board',fit=p&&far<=110?cast.fit(p,t,!on):null
     const turn=closedOn(x,fit);sc.turned=turn;sc.pose(turn,x)
     if(on)cast.rider(p,x,n,sc.seat,turn,fit,tr,t,far,!(mode==='pov'&&ti===followTrain&&n===seatPick),busy)
    })
   })
   cars.gear.update(cars,tr.s)
  })
  cast.endRiders()
  cast.draw(s,t,{mode,trains,ui})
  // In the operator's hand while they speak.
  booth.mic.visible=!(s.pa&&t-s.pa.at<1)
  panel.update(s,ui)
  sky.position.copy(cam.position)
  if(mode==='follow'){const {p}=frame(carS(s.trains[followTrain].s)[2]);followShadow(sun,V(...p),60)}
  else if(mode==='offride')followShadow(sun,V(10,8,-10),130)
  else if(mode==='lift'||mode==='top'||mode==='pov')followShadow(sun,V(cam.position.x,cam.position.y,cam.position.z),48)
  else followShadow(sun,V(cam.position.x,cam.position.y,cam.position.z),mode==='brakes'||mode==='winch'?34:25)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,170)
  // The sun's shadows every second frame, unless the view itself is racing
  // along or has just changed.
  shadowDue=mode!==shadowMode||mode==='follow'||mode==='pov'||steady||!shadowDue;shadowMode=mode
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=shadowDue
  refresh(scene);post.render(ms,now/1000)
 }

 // ---- What the attendant's pointer is on: the nearest button, seat or guest.
 const proj=V(),seatTop=i=>V(0,1.25,.4).applyMatrix4(seatMatrix(i))
 function pickPlatform(s,nx,ny){
  const me=s.crews[s.playerCrew];if(!me||mode!=='platform')return null
  let best=null,bd=.07
  const tryAt=(x,y,z,hit)=>{
   proj.set(x,y,z);if(proj.distanceTo(cam.position)>9)return
   proj.project(cam);if(proj.z>1)return
   const d=Math.hypot(proj.x-nx,(proj.y-ny)/cam.aspect);if(d<bd){bd=d;best=hit}
  }
  if(boxes[me.post]){const {p}=buttonAt(me.post);tryAt(p.x,p.y,p.z,{kind:'panel',k:{id:me.post}})}
  const train=s.stationTrain
  if(train)for(let k=0;k<ROWS*SEATS;k++){
   const x=train.seats[k],mine=(k%SEATS?0:1)===me.side,kind=mine?s.jammed(x)?'belt':x.dirty&&!x.p?'clean':'check':null
   if(kind){const q=seatTop(k%perCar);tryAt(q.x+(2.5-Math.floor(k/perCar))*2.917,RAIL+q.y,q.z,{kind,k})}
  }
  if(!me.side)s.lanes.forEach((l,r)=>{for(const w of l.slice(0,SEATS))tryAt(w.x,P+1.25,w.z,{kind:'measure',k:{r,id:w.id}})})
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
  pickThing(nx,ny){return mode==='booth'?booth.pick(nx,ny,cam):null},
  pickPlatform,
  debug:{post,trains,scene,world,cam:debugCam,look,renderer,land,tw,stn,booth,T}
 }
}
