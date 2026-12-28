// Superman in three.js: puts the ride together from trackwork.js (track,
// brakes, lift, supports), station.js, booth.js, panel.js, boxes.js,
// fieldpanels.js, train.js, grounds.js, gateworks.js, workshop.js, relkeys.js,
// lupworks.js and cast.js, and has the cameras, the light and what the pointer
// can touch. What each part is built from stands in its own file.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {skyMaterial,environment,pipeline,followShadow} from '../../engine/look.js'
import {stage} from '../../engine/stage.js'
import {prep} from '../../engine/along.js'
import {refresh,untangle} from '../../engine/still.js'
import {everybody,setUniform} from '../../engine/appearance.js'
import {preloadPeopleTextures} from '../../engine/people.js'
import {makePowerRoom} from './powerroom.js'
import {makeLockGear} from '../iron-menace/lockgear.js'
import {room} from './power.js'
import {points as lockPoints,hung} from './lockout.js'
import {at,frame,wrap,ground,P,RAIL,CARS,SEATS,seatZ,rowX,carS,speeds,crestS,sAt} from './track.js'
import {fieldSpots,liftPlace,footAt,stairFoot,topS} from './footway.js'
import {station,crewSeats} from './platform.js'
import {stool,seatedBy} from './stool.js'
import {trackwork} from './trackwork.js'
import {buildStation} from './station.js'
import {makeBooth} from './booth.js'
import {makePanel} from './panel.js'
import {makeBoxes,buttonAt} from './boxes.js'
import {makeFieldPanels} from './fieldpanels.js'
import {makeKeys} from './relkeys.js'
import {makeLup} from './lupworks.js'
import {grounds} from './grounds.js'
import {makeTrains} from './train.js'
import {seatMatrix} from './seat.js'
import {closedOn} from './fit.js'
import {makeCast,liftHeading} from './cast.js'
import {makeGateworks} from './gateworks.js'
import {makeWorkshop} from './workshop.js'
import {makeOwnhands,keepSight} from '../../engine/ownhands.js'
import {gateById} from './fences.js'
import {placeOf,pointById,eyesFor} from './defects.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const views=['booth','mech','platform','station','lift','top','brakes','power','transfer','liftPanel','offride','pov','follow']
export const viewNames={booth:'Booth',mech:'Maintenance',platform:'Platform',station:'Station',lift:'Lift',top:'Top of the lift',brakes:'Safety brake',power:'Cabinets',transfer:'Transfer panel',liftPanel:'Lift panel',offride:'Off-ride',pov:'Seat POV',follow:'Follow'}
// The view from in front of each panel out on the ride, by the panel's id.
export const panelViews={transfer:'transfer',lift:'liftPanel'}
// Under the station's roof.
const roof={x0:station.rear,x1:station.front,z0:-8,z1:8.2,top:P+9}
// The sun over the park (40.14 north; 20 degrees of declination: late July)
// in the ride's axes: the station runs toward 12 degrees on the compass.
const lat=40.14*pi/180,tilt=20*pi/180,along=[.21055,.97758],across=[.97758,-.21055]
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
 const tw=trackwork(world,st),land=grounds(world,st,tw.S),trains=makeTrains({world,canvasTex}),stn=buildStation(world,st)
 const panel=makePanel(),booth=makeBooth({S:stn,world,scene,renderer,panel,sky,cam}),{cctv}=booth
 const boxes=makeBoxes(world),fields=makeFieldPanels(world)
 const plant=makePowerRoom({world,S:st}),{cabs}=plant
 // The crew in the operators' video: royal blue polos, khaki shorts.
 setUniform('crew',{shirt:[28,62,150],tag:[236,238,240]})
 const cast=makeCast({world,cam,post:lod,panel,cabinet:id=>cabs.handle(id),deskMic:cctv.micTop})
 const gear=makeKeys({world,M,cam,canvasTex}),lupW=makeLup({world,M,canvasTex,S:tw.S,rail:tw.innerRail})
 const gateworks=makeGateworks({world,st,S:tw.S}),workshop=makeWorkshop({world,cam,S:tw.S}),ownhands=makeOwnhands({world,cam,S:st,gateworks,gateById,placeOf,pointById})
 const locks=makeLockGear({world,M,canvasTex,lock:{points:{booth:lockPoints.booth},hung,room}})
 // What the guests put down on the exit platform: bags, shoes, phones.
 const bagM=[0x283a5a,0x5a2830,0x2f4a2a,0x4a3a28,0x222222].map(c=>M(c,.8,.05,null)),phoneM=M(0x141517,.25,.4,null),shoeM=[0xe6e4df,0x24262a,0x8c6a4a,0x34507c].map(c=>M(c,.75,.02,null))
 const bagG=new RoundedBoxGeometry(.24,.2,.15,2,.05),phoneG=new RoundedBoxGeometry(.076,.012,.158,2,.005)
 const shoeG=(()=>{const list=[-.055,.055].map(x=>new RoundedBoxGeometry(.085,.055,.25,3,.026).translate(x,0,x*.2));return prep(list)})()
 const things=Array.from({length:40},()=>{const m=new T.Mesh(bagG,bagM[0]);m.castShadow=true;m.visible=false;world.add(m);return m})
 // Light under the roof when it is dark outside.
 const evening=[-4.5,4.5].map(x=>{const l=new T.PointLight(0xfff1d8,0,17,1.3);l.position.set(x,P+4.6,.2);world.add(l);return l})
 untangle(scene)
 // What the models ask of the ride, in their own words.
 let now0=null
 const works={get time(){return now0.time},get table(){return now0.table},get chainV(){return now0.chainV},brakeShut:id=>now0.brakeShut(id),tyreV:id=>now0.tyreV(id),sensed:id=>now0.isMade(id)}
 const flying=Array(CARS).fill(1),deck={get floor(){return now0.floor},get gates(){return now0.rowGates},get lift(){return now0.stationTrain?.up??flying},get time(){return now0.time}}

 // ---- Cameras.
 // turn: a heading and a tilt the eyes go to with the next picture.
 const debugCam={free:null},look={yaw:0,pitch:0,dist:1,turn:null}
 // Whoever does maintenance: the height of their eyes over the floor, how far
 // they lean, the ladder they stand on.
 const lean={x:0,z:0};let eyeUp=1.66,frameMs=16,climb=null
 let mode='booth',width=0,height=0,lastScale=0,last=performance.now(),seatPick=1,steady=false,followTrain=0
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height&&lastScale===post.scale())return
  lastScale=post.scale();width=w;height=h
  const ratio=post.scale()*Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 // How far the player bows under the seats on the platform, easing.
 let bowed=0
 const bow=(s,me)=>{const to=s.evac&&s.stoopAt?s.stoopAt(me):0;bowed+=(to-bowed)*.12;return Math.max(to>.98?.8*bowed:0,bowed)}
 const tmpM=new T.Matrix4(),X=V(),Y=V(),Z=V(0,0,1)
 // A car's origin is the middle of the rails, its y toward the spine; it runs
 // on two axles close together, so its own frame of the track will do.
 function carMatrix(t,k,off){
  const {p,t:f,u}=frame(carS(t.s)[k]);X.set(...f);Y.set(...u);Z.crossVectors(X,Y)
  return tmpM.makeBasis(X,Y,Z).setPosition(p[0]+off.x,p[1],p[2]+off.z)
 }
 // Where a train is drawn: with the transfer table it moves sideways off the
 // ride, then back along the storage track.
 const home={x:0,z:0}
 function trainOffset(s,t){const q=s.besides(t);return q?{x:q.x-at(wrap(t.s)).x,z:q.z}:home}
 const lens=(fov,dist)=>Math.min(100,fov*dist**.4)
 // Down on a knee for what is low, up on a platform ladder for what hangs from
 // the spine, and the head as close to the work as an arm is long.
 function bend(s,o){
  const g=s.wrench?s.gauge:null,d=g?.d,p=d?pointById[d.p]:g?.p,i=d?p.items.find(i=>i.id===d.item):g?.item,busy=i&&(s.gripping||s.turning||g?.q),hands=i&&(s.gripping||s.turning),y=o.y??0
  const k=g?.kind==='gate'&&s.unlocking?g.g.lockAt:null,w=k??(busy?placeOf(s,p,i):null),want=k?1.52:busy?eyesFor(i,w,y):1.66,up=want>1.75||eyeUp>1.75,ease=steady?1:1-Math.exp(-Math.min(200,frameMs)/(up?420:260))
  const dx=w?w.x-o.x:0,dz=w?w.z-o.z:0,far=Math.hypot(dx,dz)||1,near=hands||k?Math.min(want>1.75?.45:.75,Math.max(0,far-Math.sqrt(Math.max(.04,.36-(y+want-w.y)**2)))):0
  const was=V(o.x+lean.x,y+eyeUp,o.z+lean.z)
  climb=want>1.75?{x:o.x,y,z:o.z,h:want-1.6,a:Math.atan2(dx,dz)}:eyeUp>1.75?climb:null
  eyeUp+=(want-eyeUp)*ease;lean.x+=(dx/far*near-lean.x)*ease;lean.z+=(dz/far*near-lean.z)*ease
  const e=V(o.x+lean.x,y+eyeUp,o.z+lean.z);if(w&&!look.turn)keepSight(look,w,was,e);return e
 }
 const riderEye=V(0,1.665,.35)
 function camera(s,role){
  look.fov=0;cam.fov=60;cam.up.set(0,1,0)
  if(debugCam.free){const f=debugCam.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);cam.fov=f[6]||50;cam.updateProjectionMatrix();return}
  const aim=(e,yaw,pitch,fov)=>{
   cam.position.copy(e);look.fov=fov
   if(look.turn){look.yaw=look.turn.yaw-yaw;look.pitch=look.turn.pitch-pitch;look.turn=null}
   const y=look.heading=yaw+look.yaw,p=look.tilt=Math.max(-1.45,Math.min(1.45,pitch+look.pitch))
   cam.lookAt(e.x+Math.sin(y)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(y)*Math.cos(p));cam.fov=lens(fov,look.dist)
  }
  const wall=Object.keys(panelViews).find(k=>panelViews[k]===mode)
  if(mode==='booth'){
   // The operator's own eyes, at the desk or out on foot.
   const o=s.op,d=station.console,off=smooth((Math.hypot(o.x-d.x,Math.max(0,Math.abs(o.z-d.z)-.3))-.15)/1.5)
   const sat=seatedBy(s),e=bend(s,o);aim(V(e.x+.1*(1-off)+sat*.06,e.y-stool.low*sat,e.z),d.face+.2,-.4+.32*off,78)
  }else if(mode==='mech')aim(bend(s,s.fitter),0,-.12,78)
  else if(mode==='platform'){
   const me=s.crews[Math.max(0,s.playerCrew)];aim(V(me.x,(me.y??P)+1.64-.68*Math.max(smooth(me.down??0),bow(s,me)),me.z),me.side?0:pi,-.2,74)
  }else if(mode==='station')aim(V(station.rear+.7,P+2.1,-5.1),pi/2-.6,-.15,74)
  else if(mode==='lift'){const q=liftPlace(stairFoot-3,-6.2);aim(V(q.x,Math.max(ground(q.x,q.z),0)+5.6,q.z),liftHeading-.14,.24,70)}
  else if(mode==='top'){const q=liftPlace(crestS-9,-2.3);aim(V(q.x,footAt(q.x,q.z)+1.75,q.z),liftHeading-.12,-.06,72)}
  else if(mode==='brakes')aim(V(-29.4,P+2.5,1.9),-pi/2-.14,-.03,70)
  else if(wall){const q=fieldSpots[wall].stand;aim(V(q.x,footAt(q.x,q.z)+1.62,q.z),fieldSpots[wall].face,-.27,wall==='lift'?40:58)}
  else if(mode==='power'){
   const o=s.op,own=role==='operator'&&o.y<1&&cabs.inside(o)
   if(own)aim(V(o.x,o.y+1.62,o.z+.2),pi,-.22,74);else aim(V(room.x1-1.2,room.floor+1.62,5.35),-pi/2-.55,-.12,72)
  }else if(mode==='offride'){
   const r=112*look.dist,a=.62+look.yaw
   cam.fov=50;cam.position.set(Math.sin(a)*r-36,38+look.pitch*60,Math.cos(a)*r+44);cam.position.y=Math.max(cam.position.y,2);cam.lookAt(-38,12,44)
  }else if(mode==='pov'){
   const t=s.trains[followTrain],c=trains[followTrain][0],q=c.seats[seatPick]
   c.car.matrix.copy(carMatrix(t,0,trainOffset(s,t)));c.lie(t.up[0]);c.car.updateMatrixWorld(true)
   const eye=riderEye.clone().applyMatrix4(q.seat.matrixWorld),dir=X.clone().applyAxisAngle(Y,look.yaw).applyAxisAngle(Z,look.pitch-.04)
   cam.position.copy(eye);cam.up.copy(Y);cam.lookAt(eye.add(dir));cam.fov=84*look.dist**.3;cam.updateProjectionMatrix();return
  }else{
   const t=s.trains[followTrain],{p}=frame(carS(t.s)[1]),off=trainOffset(s,t),c=V(p[0]+off.x,p[1]-1,p[2]+off.z)
   const a=look.yaw+2.55,r=25*look.dist
   cam.position.set(c.x+Math.cos(a)*r,c.y+6.5*look.dist+look.pitch*25,c.z-Math.sin(a)*r);cam.position.y=Math.max(cam.position.y,ground(cam.position.x,cam.position.z)+1.7);cam.lookAt(c)
  }
  cam.up.set(0,1,0);cam.updateProjectionMatrix()
 }

 // ---- Drawing.
 let shadowDue=false,shadowMode='',adapt=1,within=false
 const focus=V(),lampHome=booth.lamp.position.clone(),night=new Set([stn.glow])
 function draw(s,role,ui={}){
  now0=s;resize()
  const now=performance.now(),ms=now-last,t=s.time;last=now;frameMs=ms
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
  // In the storage shed they light that instead.
  {const inn=workshop.inside(cam.position);if(inn!==within){within=inn;evening[0].position.set(...inn?[-38,8.6,-6.7]:[-4.5,P+4.6,.2]);evening[1].position.set(...inn?[-48,8.6,-6.7]:[4.5,P+4.6,.2])}}
  for(const l of evening)l.intensity=(s.desk.power||!s.dark?1:.2)*(1-day)*9
  // The ride's own machinery, the platform, the booth and the panels.
  const mix=1-Math.exp(-ms/45)
  tw.update(works);stn.update(deck);booth.update(s,day);fields.update(s,mix)
  {
   const blink=Math.floor(t*2.5)%2===0
   for(const [id,q] of Object.entries(boxes))q.set(s.panels[id],!s.gremlins.lamps[id]&&(s.enables[id]||s.enableWanted(id)&&blink),mix)
  }
  // Trains and riders.
  const detail=[1,1.2,1.5,1.85][lod.level],pack=s.packWork
  cast.pack.kind=pack?.kind??null
  cast.begin()
  s.trains.forEach((tr,ti)=>{
   const cars=trains[ti],off=trainOffset(s,tr),busy=cast.busy(s,tr)
   cars.forEach((c,k)=>{
    const m=carMatrix(tr,k,off)
    c.car.matrix.copy(m);c.car.matrixWorldNeedsUpdate=true;c.lie(tr.up[k])
    const far=cam.position.distanceTo(focus.set(m.elements[12],m.elements[13],m.elements[14]))*detail
    c.seats.forEach((sc,i)=>{
     const x=tr.seats[k*SEATS+i],p=x.p,on=p&&far<=110&&p.state!=='leave'&&p.state!=='board',fit=p&&far<=110?cast.fit(p,t,!on):null
     const turn=closedOn(x,fit);sc.turned=turn;sc.pose(turn,x,fit?.vest)
     if(on)cast.rider(p,x,k*SEATS+i,sc.seat,turn,fit,tr,t,far,!(mode==='pov'&&ti===followTrain&&k===0&&i===seatPick),busy)
    })
   })
   cars.gear.update(cars,tr.s+off.x,workshop.spin(ti))
  })
  cast.endRiders()
  cast.draw(s,t,{mode,trains,ui,eyes:mode==='booth'||mode==='power'&&role==='operator'&&s.op.y<1&&cabs.inside(s.op)})
  {
   // The booth's lamp lights the room under it while the camera is in there.
   const down=cabs.update(s,cam,ms)
   if(down){booth.lamp.position.set(Math.max(room.x0+1,Math.min(room.x1-1,cam.position.x)),room.ceil-.25,4.95);booth.lamp.intensity=1.7}
   else if(workshop.store(cam.position)){booth.lamp.position.set(-34.6,2.6,-4.7);booth.lamp.intensity=1.1}else booth.lamp.position.copy(lampHome)
  }
  {
   const e=pack??s.evac,by=pack?.by,mine=by==='op'?mode==='booth':by!=null&&by===s.playerCrew&&mode==='platform'
   gear.update(s,{pack:cast.pack,mine});lupW.update(s)
  }
  {
   const n={};let i=0
   for(const m of things)m.visible=false
   for(const b of s.binItems){
    const m=things[i++];if(!m)break
    const r=b.row??0,k=n[r]=(n[r]??-1)+1,q=station.item(r,k),what=b.item==='phone'?'phone':b.item==='shoes'?'shoes':'bag';m.visible=true
    m.geometry=what==='phone'?phoneG:what==='shoes'?shoeG:bagG;m.material=what==='phone'?phoneM:what==='shoes'?shoeM[(r+k)%4]:bagM[(r*3+k)%5]
    m.position.set(q.x,P+(what==='phone'?.007:what==='shoes'?.028:.1),q.z);m.rotation.y=(r*7+k*5)%9*.12-.4
   }
  }
  gateworks.update(s,cam);workshop.update(s,{ms,mode,torch:ui.torch,climb,lit:ownhands.update(s,{ms,mode,torch:ui.torch,at:mode===(role==='operator'?'booth':role==='maintenance'?'mech':'platform')})})
  panel.update(s,ui);cctv.update(s);locks.update(s,cam,ms);plant.locks.update(s,cam,ms)
  sky.position.copy(cam.position)
  if(mode==='follow'){const {p}=frame(carS(s.trains[followTrain].s)[1]);followShadow(sun,V(...p),60)}
  else if(mode==='offride')followShadow(sun,V(-34,4,46),95)
  else if(mode==='lift'||mode==='top')followShadow(sun,V(cam.position.x+Math.sin(liftHeading)*20,cam.position.y,cam.position.z+Math.cos(liftHeading)*20),46)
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
  const train=s.stationTrain
  if(train&&!train.v)for(const k of crewSeats(me)){
   const x=train.seats[k],q=seatTop(k%SEATS)
   tryAt(rowX(Math.floor(k/SEATS))+q.x,RAIL+q.y,q.z,{kind:x.called&&x.pin<2?'pull':x.dirty&&!x.p?'clean':'check',k})
  }
  s.lanes.forEach((l,r)=>{for(const w of l.slice(0,SEATS+2))tryAt(w.x,P+1.25,w.z,{kind:'measure',k:{r,id:w.id}})})
  return best
 }

 return {
  draw,cam,renderer,panel,
  setMode(m){mode=m;look.yaw=look.pitch=0;look.dist=1;look.turn=null},
  turnTo(yaw,pitch=0){eyeUp=1.66;lean.x=lean.z=0;look.turn={yaw,pitch};look.heading=yaw;look.tilt=pitch},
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
  // Turned to a heading, level with the eyes at 0; a step (k, 0 to 1) that way.
  lead(yaw,pitch,k){const d=yaw-look.heading;look.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*k;look.pitch+=(pitch-look.tilt)*k},
  get eye(){return mode==='mech'||mode==='booth'?eyeUp:1.66},lean,
  // The eyes toward a point, a share k of the way there; returns what is left.
  face(p,k){
   if(!look.fov)return 0
   const dx=p.x-cam.position.x,dz=p.z-cam.position.z,y=Math.atan2(dx,dz)-look.heading,d=Math.atan2(Math.sin(y),Math.cos(y)),h=Math.atan2(p.y-cam.position.y,Math.hypot(dx,dz))-look.tilt
   look.yaw+=d*k;look.heading+=d*k;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch+h*k));look.tilt+=h*k
   return Math.abs(d)*(1-k)
  },
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode},
  pick(nx,ny,page,ui){return mode==='booth'?panel.pick(nx,ny,cam,page,false,ui):null},
  readCabinet(nx,ny,s){return ['power','booth','mech'].includes(mode)?cabs.read(nx,ny,cam,s):null},
  pickCabinet(nx,ny){return ['power','booth','mech'].includes(mode)?cabs.pick(nx,ny,cam):null},
  pickLock(nx,ny){return ['booth','power','platform','mech'].includes(mode)?locks.pick(nx,ny,cam)??plant.locks.pick(nx,ny,cam):null},
  cabinetLatch:(id,open)=>cabs.latch(id,open),cabinetHandle:id=>cabs.handle(id),
  // An operator of the panel out on the ride the player stands at.
  pickWall(id,nx,ny){if(mode!==panelViews[id]&&mode!=='booth')return null;const q=fields.pick(nx,ny,cam);return q?.where===id&&q.d<1.6?q.op:null},
  lightAt:booth.lightAt,
  pickMonitor(nx,ny){return mode==='booth'?cctv.pick(nx,ny)??cctv.pickThing(nx,ny):null},
  toggleMonitor(i){cctv.toggle(i)},
  pickPlatform,
  debug:{post,trains,scene,world,cam:debugCam,look,renderer,land,tw,stn,booth,cast,plant,workshop,gateworks,ownhands,T}
 }
}
