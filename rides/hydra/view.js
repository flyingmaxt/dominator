// Hydra in three.js: puts the ride together from trackwork.js (track, brakes,
// lift, columns), station.js, booth.js, panel.js, boxes.js, fieldpanels.js,
// train.js, grounds.js and cast.js, and has the cameras, the light and what
// the pointer can touch. What each part is built from stands in its own file.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {skyMaterial,environment,pipeline,followShadow} from '../../engine/look.js'
import {stage} from '../../engine/stage.js'
import {fuse} from '../../engine/lod.js'
import {refresh,untangle} from '../../engine/still.js'
import {everybody,setUniform} from '../../engine/appearance.js'
import {preloadPeopleTextures} from '../../engine/people.js'
import {switchRoom} from '../iron-menace/cabinets.js'
import {plcCabinet} from '../../engine/plccabinet.js'
import * as io from './io.js'
import {makeEvacGear} from '../iron-menace/evacgear.js'
import {makeLockGear} from '../iron-menace/lockgear.js'
import {cabinets,room,upTime,lowAir} from './power.js'
import {points as lockPoints,hung} from './lockout.js'
import {charger} from './evac.js'
import {at,frame,wrap,ground,P,RAIL,CARS,SEATS,seatZ,rowX,carS,marks,speeds,tableZ,crestS} from './track.js'
import {fieldSpots,landing,landingY,liftPlace,liftPlane,deckAt,upHeading} from './footway.js'
import {station} from './platform.js'
import {trackwork} from './trackwork.js'
import {buildStation} from './station.js'
import {makeBooth} from './booth.js'
import {makePanel} from './panel.js'
import {makeBoxes,buttonAt} from './boxes.js'
import {makeFieldPanels} from './fieldpanels.js'
import {grounds} from './grounds.js'
import {makeTrains,railY} from './train.js'
import {seatMatrix} from './seat.js'
import {closedOn} from './fit.js'
import {makeCast,socketAt,dress} from './cast.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const views=['booth','platform','station','lift','top','brakes','power','transfer','br2','br1','liftPanel','offride','pov','follow']
export const viewNames={booth:'Booth',platform:'Platform',station:'Station',lift:'Lift',top:'Top of the lift',brakes:'Brake run',power:'Cabinets',transfer:'Transfer panel',br2:'Safety brake panel',br1:'Service brake panel',liftPanel:'Lift panel',offride:'Off-ride',pov:'Seat POV',follow:'Follow'}
// The view from in front of each panel out on the ride, by the panel's id.
export const panelViews={transfer:'transfer',br2:'br2',br1:'br1',lift:'liftPanel'}
// Under the station's roofs.
const roof={x0:-8.3,x1:9.6,z0:-10.8,z1:9,top:RAIL+7.6}
// The sun over the park (40.6 north; 20 degrees of declination: late July)
// in the ride's axes: the station runs toward 214 degrees on the compass.
const lat=40.58*pi/180,tilt=20*pi/180,along=[-.55945,-.82886],across=[-.82886,.55945]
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
 const cam=new T.PerspectiveCamera(60,1,.08,1200)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0021)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.4);sun.castShadow=true;scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048)
 const fill=new T.HemisphereLight(0xcfe3ff,0x5f6a4c,.45);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(700,48,24),skyMaterial());sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)
 const post=pipeline(renderer,scene,cam,{quality}),lod={get level(){return post.level},frame:0}
 const world=new T.Group();scene.add(world)

 // ---- The ride and what it stands in.
 const st=stage(),{M,B,beam,canvasTex}=st
 const tw=trackwork(world,st),stn=buildStation(world,st,tw),land=grounds(world,st,tw)
 const panel=makePanel(),booth=makeBooth({S:stn,world,scene,renderer,panel,sky,cam}),{cctv}=booth
 const boxes=makeBoxes(world),fields=makeFieldPanels(world,tw.section)
 // The PLC cabinet stands open while maintenance has its fan or a module out.
 const control={build:size=>plcCabinet({...size,...io,feed:s=>s.supply.main&&s.supply.plc,running:s=>s.supply.ready.plc===1}),ajar:(s,ppl)=>!!s.fault('cabinet')&&ppl.some((p,i)=>i&&p&&(p.y??9)<1&&cabs.inside({x:p.x,y:1,z:p.z}))}
 const cabs=switchRoom({world,M,B,beam,canvasTex,fuse,plant:{cabinets,room,upTime,lowAir,speeds,control}})
 const trains=makeTrains({world,canvasTex})
 // Hydra's crew in the player's photo: red polos with a green name tag.
 setUniform('crew',{shirt:[200,42,30],tag:[20,122,58]})
 const cast=makeCast({world,cam,post:lod,panel,cabinet:id=>cabs.handle(id),deskMic:cctv.micTop})
 const gear=makeEvacGear({world,M,cam,canvasTex,ride:{CARS,charger,socketAt,dress}})
 const locks=makeLockGear({world,M,canvasTex,lock:{points:lockPoints,hung,room}})
 // What the guests leave in the cubbies: two to a shelf, train 1's on the
 // side toward the front.
 const shelves=[.82,.47,1.16,.12],bagM=[0x283a5a,0x5a2830,0x2f4a2a,0x4a3a28,0x222222].map(c=>M(c,.8,.05,null)),phoneM=M(0x141517,.25,.4,null)
 const bagG=new RoundedBoxGeometry(.19,.2,.24,2,.05),phoneG=new RoundedBoxGeometry(.076,.012,.158,2,.005),bags=[]
 for(const q of station.cubbies){const w=(q.x1-q.x0)/2;bags.push([1,0].map(k=>shelves.flatMap((y,j)=>[-.5,.5].map((d,i)=>{const m=new T.Mesh(bagG,bagM[(i+j*3+bags.length)%5]);m.position.set(q.x0+w*(k+.5)+d*.2,P+y,q.z+q.d*.48);m.rotation.y=(i*7+j*5+bags.length*3)%9*.07-.28;m.castShadow=true;m.visible=false;world.add(m);return m}))))}
 // Light under the roof when it is dark outside.
 const evening=[-4.5,4.5].map(x=>{const l=new T.PointLight(0xfff1d8,0,17,1.3);l.position.set(x,RAIL+6.2,.2);world.add(l);return l})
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
 const tmpM=new T.Matrix4(),X=V(),Y=V(),Z=V(0,0,1),up=V(0,1,0)
 // Each car hangs between its two axles, a little over a meter apart.
 function carMatrix(t,k,off){
  const s=carS(t.s)[k],a=frame(s-.55).p,b=frame(s+.55).p,{p,u}=frame(s)
  X.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();Y.set(...u);Z.crossVectors(X,Y).normalize();Y.crossVectors(Z,X)
  return tmpM.makeBasis(X,Y,Z).setPosition(p[0]-Y.x*railY+off.x,p[1]-Y.y*railY,p[2]-Y.z*railY+off.z)
 }
 // Where a train is drawn: with the transfer section it moves sideways off
 // the ride, then back along the storage track.
 const home={x:0,z:0}
 function trainOffset(s,t){const q=s.besides(t);return q?{x:q.x-at(wrap(t.s)).x,z:q.z}:home}
 const lens=(fov,dist)=>Math.min(100,fov*dist**.4)
 const riderEye=V(0,1.665,.35)
 function camera(s,role){
  look.fov=0;cam.fov=60;cam.up.set(0,1,0)
  if(debugCam.free){const f=debugCam.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);cam.fov=f[6]||50;cam.updateProjectionMatrix();return}
  const aim=(e,yaw,pitch,fov)=>{
   cam.position.copy(e);look.fov=fov
   const y=look.heading=yaw+look.yaw,p=look.tilt=Math.max(-1.45,Math.min(1.45,pitch+look.pitch))
   cam.lookAt(e.x+Math.sin(y)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(y)*Math.cos(p));cam.fov=lens(fov,look.dist)
  }
  const wall=Object.keys(panelViews).find(k=>panelViews[k]===mode)
  if(mode==='booth'){
   // The operator's own eyes, at the desk or out on foot.
   const o=s.op,d=station.console,off=smooth((Math.hypot(Math.max(0,Math.abs(o.x-d.x)-.3),o.z-d.z)-.15)/1.5)
   aim(V(o.x,o.y+1.66,o.z+.1*(1-off)),pi+.2,-.42+.34*off,78)
  }else if(mode==='platform'){
   const me=s.crews[Math.max(0,s.playerCrew)];aim(V(me.x,(me.y??P)+1.64,me.z),me.side?pi:0,-.2,74)
  }else if(mode==='station')aim(V(station.rear+.5,P+2.1,-5.1),pi/2-.6,-.15,74)
  else if(mode==='lift'){const q=liftPlace(landing.s0-6,-4.4);aim(V(q.x,landingY+2.3,q.z),upHeading-.12,.2,70)}
  else if(mode==='top'){const q=liftPlace(crestS-9,1.95);aim(V(q.x,liftPlane(crestS-9)+1.75,q.z),upHeading-.1,-.08,72)}
  else if(mode==='brakes')aim(V(-22.9,deckAt(-23)+2.6,3.1),-pi/2-.2,-.2,68)
  else if(wall){
   // Standing at the panel; the transfer section takes whoever is on it along.
   const q=fieldSpots[wall];aim(V(q.stand.x,(wall==='lift'?landingY:deckAt(q.stand.x))+1.62,q.stand.z+(wall==='transfer'?tableZ*s.table.pos:0)),q.face,-.4,66)
  }else if(mode==='power'){
   const o=s.op,own=role==='operator'&&o.y<1&&cabs.inside(o)
   if(own)aim(V(o.x,o.y+1.62,o.z+.2),pi,-.22,74);else aim(V(room.x1-1.2,room.floor+1.62,5.35),-pi/2-.55,-.12,72)
  }else if(mode==='offride'){
   const r=118*look.dist,a=2.7+look.yaw
   cam.fov=50;cam.position.set(Math.sin(a)*r+12,34+look.pitch*60,Math.cos(a)*r+4);cam.lookAt(14,8,4)
  }else if(mode==='pov'){
   const t=s.trains[followTrain],m=carMatrix(t,0,trainOffset(s,t)).clone(),eye=riderEye.clone().applyMatrix4(seatMatrix(seatZ(seatPick))).applyMatrix4(m)
   const dir=X.clone().applyAxisAngle(Y,look.yaw).applyAxisAngle(Z,look.pitch-.04)
   cam.position.copy(eye);cam.up.copy(Y);cam.lookAt(eye.add(dir));cam.fov=84*look.dist**.3;cam.updateProjectionMatrix();return
  }else{
   const t=s.trains[followTrain],{p}=frame(carS(t.s)[1]),off=trainOffset(s,t),c=V(p[0]+off.x,p[1],p[2]+off.z)
   const a=look.yaw+2.55,r=25*look.dist
   cam.position.set(c.x+Math.cos(a)*r,c.y+6.5*look.dist+look.pitch*25,c.z-Math.sin(a)*r);cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+1.7);cam.lookAt(c)
  }
  cam.up.set(0,1,0);cam.updateProjectionMatrix()
 }

 // ---- Drawing.
 let shadowDue=false,shadowMode='',adapt=1
 const focus=V(),lampHome=booth.lamp.position.clone(),night=new Set([stn.glow])
 function draw(s,role,ui={}){
  resize()
  const now=performance.now(),ms=now-last,t=s.time;last=now
  camera(s,role)
  // The eye opens up under the roof, as the cameras do.
  {
   const c=cam.position,d=Math.max(roof.x0-c.x,c.x-roof.x1,roof.z0-c.z,c.z-roof.z1,c.y-roof.top,0),want=1+(mode==='booth'?0:.2)*Math.max(0,1-d/3)
   adapt+=(want-adapt)*(steady||ms>900?1:1-Math.exp(-ms/450));renderer.toneMappingExposure=adapt
  }
  // Sun and sky.
  const day=s.daylight??1,storm=!!s.weatherHold,flash=steady?0:Math.max(0,1-(t-(s.flashAt??-9))*3),sunlight=sky.material.uniforms.sun.value
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  sunAt(s.hour??12,sunlight)
  sun.color.setRGB(1,.6+.32*day,.36+.47*day);sun.intensity=day*(storm?.65:1.6+1.88*sunlight.y);fill.intensity=.3+.74*day+flash*1.9
  scene.fog.color.setRGB(.038+.51*day,.061+.612*day,.104+.7*day)
  for(const m of night)m.emissiveIntensity=day<.6?2.6:1.1
  for(const l of evening)l.intensity=(s.desk.power||!s.dark?1:.2)*(1-day)*9
  // The ride's own machinery, the platform, the booth and the panels.
  const mix=1-Math.exp(-ms/45)
  tw.update(s);stn.update(s);booth.update(s,day);fields.update(s,mix)
  {
   const blink=Math.floor(t*2.5)%2===0
   for(const [id,q] of Object.entries(boxes))q.set(s.panels[id],!s.gremlins.lamps[id]&&(s.enables[id]||s.enableWanted(id)&&blink),mix)
  }
  // Trains and riders.
  const detail=[1,1.2,1.5,1.85][lod.level]
  cast.begin()
  s.trains.forEach((tr,ti)=>{
   const cars=trains[ti],off=trainOffset(s,tr),busy=cast.busy(s,tr)
   cars.forEach((c,k)=>{
    const m=carMatrix(tr,k,off)
    c.car.matrix.copy(m);c.car.matrixWorldNeedsUpdate=true
    const far=cam.position.distanceTo(focus.set(m.elements[12],m.elements[13],m.elements[14]))*detail
    c.seats.forEach((sc,i)=>{
     const x=tr.seats[k*SEATS+i],p=x.p,on=p&&far<=110&&p.state!=='leave'&&p.state!=='board',fit=p&&far<=110?cast.fit(p,t,!on):null
     const turn=closedOn(x,fit);sc.turned=turn;sc.pose(turn,x)
     if(on)cast.rider(p,x,k*SEATS+i,sc.seat,turn,fit,tr,t,far,!(mode==='pov'&&ti===followTrain&&k===0&&i===seatPick),busy)
    })
   })
   cars.gear.update(cars,tr.s+off.x)
  })
  cast.endRiders()
  cast.draw(s,t,{mode,trains,ui,eyes:mode==='booth'||mode==='power'&&role==='operator'&&s.op.y<1&&cabs.inside(s.op)})
  {
   // The booth's lamp lights the room under it while the camera is in there.
   const down=cabs.update(s,cam,ms,[s.op,cast.fieldAt])
   if(down){booth.lamp.position.set(Math.max(room.x0+1,Math.min(room.x1-1,cam.position.x)),room.ceil-.25,4.35);booth.lamp.intensity=1.7}else booth.lamp.position.copy(lampHome)
  }
  {
   const e=s.packWork??s.evac,by=s.packWork?.by,mine=by==='op'?mode==='booth':by!=null&&by===s.playerCrew&&mode==='platform'
   gear.update(s,{cars:e&&trains[e.train],hand:()=>cast.pack.on?cast.pack:null,mine,t})
  }
  for(const row of bags)for(const half of row)for(const m of half)m.visible=false
  {const n={};for(const b of s.binItems){const r=b.row??0,h=b.train??0,k=n[r+'.'+h]=(n[r+'.'+h]??-1)+1,m=bags[r]?.[h]?.[k];if(m){const small=b.item==='phone';m.visible=true;m.geometry=small?phoneG:bagG;m.material=small?phoneM:bagM[(r*3+k+h)%5];m.position.y=P+shelves[k>>1]+(small?.014:.108)}}}
  panel.update(s,ui);cctv.update(s);locks.update(s,cam,ms)
  sky.position.copy(cam.position)
  if(mode==='follow'){const {p}=frame(carS(s.trains[followTrain].s)[1]);followShadow(sun,V(...p),60)}
  else if(mode==='offride')followShadow(sun,V(10,4,4),95)
  else if(mode==='lift'||mode==='top')followShadow(sun,V(cam.position.x+Math.sin(upHeading)*20,cam.position.y,cam.position.z+Math.cos(upHeading)*20),46)
  else followShadow(sun,V(cam.position.x-2,cam.position.y,cam.position.z),26)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,160)
  // The sun's shadows every second frame, unless the view itself is racing
  // along or has just changed.
  shadowDue=mode!==shadowMode||mode==='follow'||mode==='pov'||steady||!shadowDue;shadowMode=mode
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=shadowDue
  refresh(scene);post.render(ms,now/1000)
 }

 // ---- What the attendant's pointer is on: the nearest button, seat or guest.
 const proj=V(),seatTop=i=>V(0,1.2,.38).applyMatrix4(seatMatrix(seatZ(i)))
 function pickPlatform(s,nx,ny){
  const me=s.crews[s.playerCrew];if(!me||mode!=='platform')return null
  let best=null,bd=.07
  const tryAt=(x,y,z,hit)=>{
   proj.set(x,y,z);if(proj.distanceTo(cam.position)>9)return
   proj.project(cam);if(proj.z>1)return
   const d=Math.hypot(proj.x-nx,(proj.y-ny)/cam.aspect);if(d<bd){bd=d;best=hit}
  }
  for(const [id,P0] of Object.entries(station.panels))for(const button of ['estop','enable','airGates']){
   if(button!=='enable'&&!P0[button]||button!=='estop'&&id!==me.panel)continue
   const q=buttonAt(P0,button);tryAt(q.x,q.y,q.z,{kind:'panel',k:{id,button}})
  }
  const train=s.stationTrain,shut=s.shutSeats
  if(train)for(let k=0;k<CARS*SEATS;k++){
   const x=train.seats[k],mine=s.seatsFor(me).includes(k),kind=mine?s.jammed(x)?'belt':x.dirty&&!x.p?'clean':shut.includes(k)?'open':'check':null
   if(kind){const q=seatTop(k%SEATS);tryAt(rowX(Math.floor(k/SEATS))+q.x,RAIL-railY+q.y,q.z,{kind,k})}
  }
  s.lanes.forEach((l,r)=>{for(const w of l.slice(0,SEATS+2))tryAt(w.x,P+1.25,w.z,{kind:'measure',k:{r,id:w.id}})})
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
  // The eyes toward a point, a share k of the way there; returns what is left.
  face(p,k){
   if(!look.fov)return 0
   const dx=p.x-cam.position.x,dz=p.z-cam.position.z,y=Math.atan2(dx,dz)-look.heading,d=Math.atan2(Math.sin(y),Math.cos(y)),h=Math.atan2(p.y-cam.position.y,Math.hypot(dx,dz))-look.tilt
   look.yaw+=d*k;look.heading+=d*k;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch+h*k));look.tilt+=h*k
   return Math.abs(d)*(1-k)
  },
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode},
  pick(nx,ny,page){return mode==='booth'?panel.pick(nx,ny,cam,page):null},
  readCabinet(nx,ny,s){return mode==='power'||mode==='booth'?cabs.read(nx,ny,cam,s):null},
  pickCabinet(nx,ny){return mode==='power'||mode==='booth'?cabs.pick(nx,ny,cam):null},
  pickLock(nx,ny){return ['booth','power','platform'].includes(mode)?locks.pick(nx,ny,cam):null},
  // An operator of the panel out on the ride the player stands at.
  pickWall(id,nx,ny){if(mode!==panelViews[id]&&mode!=='booth')return null;const q=fields.pick(nx,ny,cam);return q?.where===id&&q.d<1.6?q.op:null},
  lightAt:booth.light.at,
  pickMonitor(nx,ny){return mode==='booth'?cctv.pick(nx,ny)??cctv.pickThing(nx,ny):null},
  toggleMonitor(i){cctv.toggle(i)},
  pickPlatform,
  debug:{post,trains,scene,world,cam:debugCam,look,renderer,land,tw,stn,booth}
 }
}
