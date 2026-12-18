// Demon Drop in three.js: the tower, drop track, brake run, return track,
// station, queue, cars, riders and crew. The layout is a schematic of the
// sequence the sources describe, not a survey of the Dorney installation.
import * as T from 'three'
import {SUN,skyMaterial,environment,grassTexture,pavingTexture,worldMapped,weather,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {Person,walkPose,standPose,crewPose,lookFor,crewVariant} from '../../engine/people.js'
import {poseRider} from '../../engine/rider-pose.js'
import {geo,carPose,SEATS} from './sim.js'
import {path as queuePath} from './queue.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const lerp=(a,b,t)=>a+(b-a)*t
export const seatZ=i=>(1.5-i)*.74
// Car frame: origin on the track line at the floor, +x the way riders face.
const seatX=.36,floorAt=0
export const spots={entry:[9.3,-3.5],exit:[9.3,3.6],console:[11.6,3.1],crew:[10.1,-2.3],front:8.45}

export function view(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
 let quality=new URLSearchParams(location.search).get('quality')
 try{quality??=localStorage.getItem('dominator-graphics')}catch{}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.05,700)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0032)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.4);sun.castShadow=true;scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048)
 const fill=new T.HemisphereLight(0xcfe3ff,0x5f6a4c,.4);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(480,48,24),skyMaterial());sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)
 const post=pipeline(renderer,scene,cam,{quality})
 const flash=new T.PointLight(0xdfe8ff,0,0,0);flash.position.set(-40,120,-60);scene.add(flash)

 const mats=new Map()
 const M=(c,r=.6,m=0)=>{const k=c+'|'+r+'|'+m;if(!mats.has(k))mats.set(k,typeof c==='object'?c:new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}));return mats.get(k)}
 const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(1,1,1,14)
 function B(p,c,x,y,z,w,h,d,{r=.6,m=0,shadow=true}={}){const o=new T.Mesh(box,M(c,r,m));o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=shadow&&Math.min(w,h,d)>.05;o.receiveShadow=true;p.add(o);return o}
 // A straight member between two points.
 function rod(p,c,r,a,b,{m=.3,shadow=true}={}){
  a=V(...a);b=V(...b);const d=b.clone().sub(a),o=new T.Mesh(cyl,M(c,.5,m))
  o.scale.set(r,d.length(),r);o.position.copy(a).add(b).multiplyScalar(.5)
  o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.castShadow=shadow&&r>.05;o.receiveShadow=true;p.add(o);return o
 }
 function label(text,w,h,bg='#14161c',fg='#e93b2f'){
  const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w)
  const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)
  g.fillStyle=fg;g.font='bold '+Math.round(c.height*.62)+'px Impact, Arial Black, sans-serif';g.textAlign='center';g.textBaseline='middle'
  g.fillText(text,c.width/2,c.height*.54)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.6}))
 }
 const world=new T.Group();scene.add(world)

 // ---- Ground, paths and planting.
 const lawn=weather(worldMapped(new T.MeshStandardMaterial({map:grassTexture(),color:0xc9d3a8,roughness:.97,envMapIntensity:.5}),2.6),{scale:.09,amount:.1,macro:.28,rough:.04,grime:[.62,.56,.36],seed:3})
 const ground=new T.Mesh(new T.PlaneGeometry(900,900),lawn);ground.rotation.x=-pi/2;ground.receiveShadow=true;world.add(ground)
 const paving=weather(worldMapped(new T.MeshStandardMaterial({map:pavingTexture('#efebe3'),roughness:.9}),2.4),{scale:.22,amount:.09,macro:.14,rough:.08,grime:[.5,.46,.4],seed:5})
 const slab=(x0,x1,z0,z1,y=.01)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,.04,z1-z0),paving);o.position.set((x0+x1)/2,y,(z0+z1)/2);o.receiveShadow=true;world.add(o);return o}
 slab(-4,56,-13,6)
 slab(30,90,-13.5,-8.5)
 const flora=foliage()
 for(let i=0;i<26;i++){const a=i*2.39,r=60+(i*37)%40;flora.tree(Math.cos(a)*r+20,0,Math.sin(a)*r,8+(i*13)%7,i%5)}
 for(let i=0;i<9;i++)flora.bush(4+i*5.5,.4,8.6,1.6,.7,1.1)
 for(let i=0;i<90;i++){const t=i/90*pi*2;flora.crown(Math.cos(t)*170+20,-14,Math.sin(t)*170,34,30,30,260,14,[.62,.8,.52])}
 const sway=flora.build(world)

 // ---- The tower: an open steel frame around the lift and drop tracks.
 const navy=0x1c2440,red=0xc8252c,steel=0x8d9aa5,dark=0x20252c,yellow=0xf2c230
 const tower=new T.Group();world.add(tower)
 const TX=[-2.7,2.3],TZ=[-2.5,2.5],TH=40
 for(const x of TX)for(const z of TZ)B(tower,navy,x,TH/2,z,.36,TH,.36,{m:.2})
 for(let y=0;y<=TH;y+=4){
  for(const z of TZ)B(tower,navy,(TX[0]+TX[1])/2,y+.1,z,TX[1]-TX[0],.22,.22)
  for(const x of TX)B(tower,navy,x,y+.1,0,.22,.22,TZ[1]-TZ[0])
  if(y<TH)for(const z of TZ){rod(tower,navy,.07,[TX[0],y,z],[TX[1],y+4,z]);rod(tower,navy,.07,[TX[1],y,z],[TX[0],y+4,z])}
  if(y<TH)for(const x of [TX[0]]){rod(tower,navy,.07,[x,y,TZ[0]],[x,y+4,TZ[1]]);rod(tower,navy,.07,[x,y,TZ[1]],[x,y+4,TZ[0]])}
 }
 // Machine house and sign at the top.
 B(tower,0x2b3350,(TX[0]+TX[1])/2-.3,TH+1.6,0,5.6,3.2,5.6)
 B(tower,red,(TX[0]+TX[1])/2-.3,TH+3.35,0,5.9,.3,5.9)
 const sign=label('DEMON DROP',5.2,1.3);sign.position.set(TX[1]+.52,TH+1.6,0);sign.rotation.y=pi/2;tower.add(sign)
 const sign2=label('DEMON DROP',5.2,1.3);sign2.position.set(-.3,TH+1.6,TZ[1]+.33);tower.add(sign2)
 // Lift rails (rear) and drop rails (front), on the track line the car's back rides.
 const railZ=[-1.45,1.45]
 for(const z of railZ){
  B(tower,steel,geo.liftX-.12,geo.top/2+.4,z,.16,geo.top+.8,.2,{m:.5,r:.35})
  B(tower,steel,geo.dropX-.12,geo.top-geo.fall/2,z,.16,geo.fall,.2,{m:.5,r:.35})
  // Top transfer: the short horizontal track the car slides along to hang over the drop.
  B(tower,steel,(geo.liftX+geo.dropX)/2,geo.top-.1,z,geo.dropX-geo.liftX+.4,.16,.2,{m:.5,r:.35})
 }
 // Lift chain housing.
 B(tower,dark,geo.liftX-.45,geo.top/2,0,.3,geo.top,.5)

 // ---- Pull-out curve and brake run, then the return under it.
 const track=new T.Group();world.add(track)
 const curvePts=[]
 for(let i=0;i<=40;i++){const a=i/40*pi/2;curvePts.push([geo.dropX+geo.R-geo.R*Math.cos(a)-.12,geo.top-geo.fall-geo.R*Math.sin(a)-.12])}
 for(const z of railZ)for(let i=0;i<40;i++)rod(track,steel,.1,[curvePts[i][0],curvePts[i][1],z],[curvePts[i+1][0],curvePts[i+1][1],z],{m:.5})
 for(let i=4;i<40;i+=4){const [x,y]=curvePts[i];for(const z of railZ)rod(track,navy,.13,[x,0,z*1.25],[x,y,z]);B(track,navy,x,y-.15,0,.2,.2,3.2)}
 const runY=geo.runY-.12
 for(const z of railZ)B(track,steel,(geo.runStart+geo.runEnd)/2,runY,z,geo.runEnd-geo.runStart,.18,.2,{m:.5,r:.35})
 // Brake fins are on the car; the calipers line the brake zone.
 for(let x=geo.brakeFrom;x<geo.stopAt;x+=1.6)for(const z of [-1.85,1.85])B(track,yellow,x,runY+.55,z,1.2,.5,.12)
 for(let x=geo.runStart+1;x<=geo.runEnd;x+=4){for(const z of [-2.15,2.15]){B(track,navy,x,(runY-.1)/2+1.2,z,.24,runY-.1-2.4+.01,.24);B(track,navy,x,1.2,z,.24,2.4,.24)}B(track,navy,x,runY-.2,0,.24,.24,4.5)}
 // Drive wheels at the end of the runout.
 for(let k=0;k<4;k++)for(const z of [-1.7,1.7]){const w=new T.Mesh(cyl,M(0x222222,.8));w.scale.set(.32,.12,.32);w.rotation.x=pi/2;w.position.set(geo.stopAt+k*1.3,runY+.25,z);track.add(w)}
 // Righting section: a frame at the end that lowers and turns the car upright.
 const rightFrame=new T.Group();track.add(rightFrame)
 for(const z of [-2.3,2.3]){B(rightFrame,navy,geo.runEnd+.9,2.6,z,.3,5.2,.3);B(rightFrame,navy,geo.runEnd-.6,2.6,z,.3,5.2,.3)}
 B(rightFrame,navy,geo.runEnd+.15,5.3,0,1.8,.3,4.9)
 // Return and transfer rails at ground level.
 for(const z of railZ)B(track,steel,(geo.liftX+geo.runEnd)/2,geo.lowY-.1,z,geo.runEnd-geo.liftX+1,.14,.2,{m:.5,r:.35})

 // ---- Station: platform, canopy, gates, operator console and the queue.
 const station=new T.Group();world.add(station)
 B(station,0x9aa1a7,10.4,geo.lowY/2,0,3.7,geo.lowY,7.6,{r:.85})
 B(station,0x8a9197,6.9,geo.lowY/2,-3.4,2.4,geo.lowY,1.2,{r:.85})
 B(station,0x8a9197,6.9,geo.lowY/2,3.4,2.4,geo.lowY,1.2,{r:.85})
 // Yellow edge line where the car stops.
 B(station,yellow,8.62,geo.lowY+.005,0,.1,.01,6.4,{shadow:false})
 for(let i=0;i<SEATS;i++){const n=label(String(i+1),.4,.4,'#1b2130','#ffd23d');n.rotation.x=-pi/2;n.position.set(8.95,geo.lowY+.012,seatZ(i));station.add(n)}
 const canopy=new T.Group();station.add(canopy)
 for(const [x,z] of [[12.1,-3.7],[12.1,3.7],[8.95,-3.7],[8.95,3.7]])B(canopy,0xe6e3dc,x,1.8+geo.lowY,z,.16,3.6,.16)
 B(canopy,red,10.5,3.75,0,4.2,.18,8.2)
 // Fences with gates at entry and exit.
 const rail=(x0,z0,x1,z1)=>{for(const h of [.5,1.05])rod(station,0xdedede,.03,[x0,geo.lowY+h,z0],[x1,geo.lowY+h,z1],{shadow:false})}
 rail(12.25,-3.8,12.25,3.8);rail(8.7,-3.8,8.9,-3.8);rail(9.9,-3.8,12.25,-3.8);rail(8.7,3.8,8.9,3.8);rail(9.9,3.8,12.25,3.8)
 const gates={}
 for(const [k,z] of [['entry',-3.8],['exit',3.8]]){
  const g=new T.Group();g.position.set(8.9,geo.lowY,z);station.add(g)
  for(const h of [.15,.55,1.05])rod(g,k==='entry'?0x2f8f5b:0x2e5fa8,.03,[0,h,0],[1,h,0],{shadow:false})
  rod(g,0x777777,.04,[0,0,0],[0,1.1,0])
  gates[k]=g
 }
 // Operator console on the platform, facing the car.
 const desk=new T.Group();desk.position.set(...[spots.console[0],geo.lowY,spots.console[1]]);station.add(desk)
 B(desk,0x2c3138,0,.5,0,.5,1,.8)
 const top=B(desk,0x3a4048,-.04,1.05,0,.62,.08,.9);top.rotation.z=.32
 const lamps=[]
 for(let i=0;i<7;i++){const l=new T.Mesh(new T.CylinderGeometry(.035,.035,.03,12),new T.MeshStandardMaterial({color:0x333333,emissive:0x000000}));l.position.set(-.06,1.1+.012,-.3+i*.1);l.rotation.z=.32;desk.add(l);lamps.push(l)}
 // Height marker at the entry.
 const marker=new T.Group();marker.position.set(9.6,geo.lowY,-4.4);station.add(marker)
 B(marker,0xffffff,0,.62,0,.12,1.24,.12)
 B(marker,red,0,48*.0254,.12,.5,.04,.06)
 // Queue rails along the route.
 for(let d=1;d<queuePath.total;d+=1.1){
  const p=queuePath.at(d),q=queuePath.at(d+1.1),nx=Math.cos(p.heading)*.58,nz=-Math.sin(p.heading)*.58
  for(const s of [-1,1]){rod(world,0xb8bcc2,.025,[p.x+nx*s,.95,p.z+nz*s],[q.x+Math.cos(q.heading)*.58*s,.95,q.z-Math.sin(q.heading)*.58*s],{shadow:false})
   if(Math.round(d/1.1)%2===0)rod(world,0x8d9196,.03,[p.x+nx*s,0,p.z+nz*s],[p.x+nx*s,.97,p.z+nz*s],{shadow:false})}
 }
 const entrance=label('DEMON DROP',3.6,.9);entrance.position.set(29,3.1,-11);entrance.rotation.y=-pi/2;world.add(entrance)
 B(world,navy,29,1.4,-12.4,.2,2.9,.2);B(world,navy,29,1.4,-9.6,.2,2.9,.2)

 // ---- Cars: a steel cage with four harness seats, brake fins on the sides.
 const harnessGeo=(()=>{
  const parts=[]
  for(const x of [-.208,.208]){
   const path=new T.CatmullRomCurve3([[x,0,0],[x,.024,.235],[x,-.08,.365],[x,-.35,.427],[x*.8,-.595,.46],[x*.43,-.625,.474]].map(v=>V(...v)))
   parts.push(new T.TubeGeometry(path,16,.07,10,false))
  }
  return parts
 })()
 function makeCar(id){
  const car=new T.Group(),body=new T.Group();car.add(body)
  const frame=0x30343b
  B(body,frame,.95,.04,0,1.55,.08,3.3,{m:.4})
  B(body,frame,.12,1.2,0,.14,2.4,3.4,{m:.4})
  B(body,frame,.95,2.42,0,1.55,.08,3.3,{m:.4})
  for(const z of [-1.62,1.62])for(const x of [.2,1.66])B(body,frame,x,1.22,z,.08,2.36,.08,{m:.4})
  for(const z of [-1.62,1.62])B(body,frame,.93,1.22,z,1.5,.06,.06,{m:.4})
  // Brake fins: plates along the car's back on each side.
  for(const z of [-1.86,1.86])B(body,0xbfc4c8,.18,1.2,z,.2,2.3,.04,{m:.7,r:.3})
  // Guide wheels on the track line.
  for(const y of [.3,2.1])for(const z of railZ){const w=new T.Mesh(cyl,M(0x15171a,.8));w.scale.set(.13,.08,.13);w.rotation.x=pi/2;w.position.set(.0,y,z);body.add(w)}
  const num=label(String(id+1),.34,.34,'#1b2130','#ffd23d');num.position.set(.2,2.2,1.67);body.add(num)
  const seats=[]
  for(let i=0;i<SEATS;i++){
   const s=new T.Group();s.position.set(seatX,floorAt,seatZ(i));s.rotation.y=pi/2;body.add(s)
   B(s,0x1a2433,0,1.22,0,.58,1.3,.2,{r:.7})
   B(s,0x101820,0,.78,.27,.56,.12,.52,{r:.7})
   B(s,0x101820,0,1.72,.16,.38,.34,.14,{r:.7})
   B(s,frame,0,.42,.62,.56,.05,.3,{m:.4})
   const arm=new T.Group();arm.position.set(0,1.69,.105);s.add(arm)
   for(const g of harnessGeo){const m=new T.Mesh(g,M(0x23262e,.55));m.castShadow=true;arm.add(m)}
   B(arm,0x23262e,0,-.624,.476,.34,.15,.15)
   const fig=new Person(lookFor(id*4+i));fig.root.position.z=.29;s.add(fig.root);fig.mesh.visible=false
   seats.push({group:s,arm,fig})
  }
  world.add(car)
  return {car,seats}
 }
 const cars=[]
 const ensureCars=n=>{while(cars.length<n)cars.push(makeCar(cars.length))}

 // ---- People off the ride: the queue, guests walking to and from seats, crew.
 const pool=[],used=new Set()
 function person(key,variant){
  let f=pool.find(x=>x.key===key)
  if(!f){f=pool.find(x=>!used.has(x)&&x.free);if(!f){f={fig:new Person(variant)};world.add(f.fig.root);pool.push(f)}f.key=key;f.free=false}
  used.add(f);f.fig.setVariant(variant);f.fig.root.visible=true
  return f.fig
 }
 const crewFig=new Person(crewVariant('crew'));world.add(crewFig.root)
 const opFig=new Person(crewVariant('crew')+1);world.add(opFig.root)

 // ---- Weather.
 const streaks=new Float32Array(2400*6)
 for(let i=0;i<streaks.length;i+=6){const x=60*Math.sin(137.26*i),y=(i*.179)%70,z=55*Math.cos(12.397*i);streaks.set([x,y,z,x+.038,y-.21,z+.016],i)}
 const drops=new T.BufferGeometry();drops.setAttribute('position',new T.BufferAttribute(streaks,3))
 const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xd7edf9,transparent:true,opacity:.36,depthWrite:false}))
 rain.frustumCulled=false;rain.visible=false;scene.add(rain)

 // ---- Camera.
 const look={yaw:0,pitch:0,dist:1}
 let mode='post',rideCar=null,width=0,height=0,last=performance.now()
 const tmp=new T.Vector3(),tmpQ=new T.Quaternion()
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height)return
  width=w;height=h
  const ratio=Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 function seatWorld(c,i,out){const cp=carPose(c);const local=V(seatX+.32,1.62,seatZ(i));local.applyAxisAngle(V(0,0,1),cp.tilt);return out.set(cp.x+local.x,cp.y+local.y,local.z)}
 function camera(s,role){
  if(mode==='tower'){
   const a=-.9+look.yaw,r=62*look.dist
   cam.position.set(22+Math.cos(a)*r,10+r*.25+look.pitch*30,Math.sin(a)*r)
   cam.lookAt(18,13,0);cam.fov=45
  }else if(mode==='ride'){
   // From the outside seat of the car furthest along its ride.
   const order=['drop','top','lift','transfer']
   const c=order.map(k=>s.cars.find(c=>c.sec===k)).find(Boolean)||s.station||s.cars[0]
   rideCar=c
   const cp=carPose(c),i=0
   const local=V(seatX+.28,1.62,seatZ(i)-.05).applyAxisAngle(V(0,0,1),cp.tilt)
   cam.position.set(cp.x+local.x,cp.y+local.y,local.z)
   const fwd=V(1,-.12+look.pitch,look.yaw*-1).normalize().applyAxisAngle(V(0,0,1),cp.tilt)
   cam.lookAt(cam.position.clone().add(fwd));cam.fov=68
  }else{
   const op=role==='operator'
   const eye=op?V(spots.console[0]+.75,geo.lowY+1.62,spots.console[1]+.25):V(11.1,geo.lowY+1.66,-.4)
   cam.position.copy(eye)
   // Both posts face the car at the platform.
   const yaw=(op?-2.12:-1.5)+look.yaw,pitch=(op?-.02:-.1)+look.pitch
   cam.lookAt(eye.x+Math.sin(yaw)*Math.cos(pitch),eye.y+Math.sin(pitch),eye.z+Math.cos(yaw)*Math.cos(pitch))
   cam.fov=cam.aspect<1?78:58
  }
  cam.updateProjectionMatrix()
 }

 // ---- Draw a frame from the simulation state.
 function draw(s,role){
  resize()
  const now=performance.now(),ms=now-last;last=now
  const t=s.time
  ensureCars(s.cars.length)
  // Sun, sky and weather.
  const day=s.daylight??1,storm=!!s.weatherHold||s.weather==='rain'||s.weather==='storm'&&!!s.storm&&t>s.storm.strikes[0]-200
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  sun.intensity=3.4*day*(storm?.25:1);fill.intensity=.18+.25*day
  scene.fog.density=storm?.006:.0032
  rain.visible=storm&&(s.weather==='rain'||!!s.weatherHold);rain.position.copy(cam.position)
  if(rain.visible){const a=drops.attributes.position;for(let i=1;i<a.array.length;i+=3)a.array[i]=((a.array[i]-ms*.022)%70+70)%70;a.needsUpdate=true}
  const since=t-(s.flashAt??-99);flash.intensity=since<.35?6e4*(1-since/.35):0
  followShadow(sun,V(14,4,-2),46)
  sway(t)
  // Cars.
  s.cars.forEach((c,k)=>{
   const v=cars[k],cp=carPose(c)
   v.car.position.set(cp.x,cp.y,0);v.car.rotation.z=cp.tilt
   const atStation=c.sec==='station'
   c.seats.forEach((x,i)=>{
    const seat=v.seats[i]
    seat.arm.rotation.x=(x.bar-1)*1.34
    // In the Ride view you are the guest in seat 1 of the car you follow.
    const show=!!x.p&&(!atStation||x.sit>.72&&x.leave<.32)&&!(mode==='ride'&&c===rideCar&&i===0)
    seat.fig.mesh.visible=show;seat.fig.root.visible=show
    if(!show)return
    const w=atStation?(x.leave>0?smooth(x.leave/.32):1-smooth((x.sit-.72)/.28)):0
    const g=c.sec==='drop'&&c.d<geo.fall?0:1
    poseRider(seat.fig,{walk:w,ticket:x.p.id,p:x.p,t,bar:x.bar,slot:{bar:x.bar,reach:0,thread:0,belt:1},g,lean:0,look:c.sec==='top'?-.35:0,
     prop:x.p.item&&!x.p.stored&&atStation?x.p.item:null,hidden:false,moving:false})
   })
  })
  // Queue.
  used.clear()
  const line=s.line,all=[...line.people.map(p=>[p,line.path.at(p.d)]),...line.fast.map((p,i)=>[p,line.fastSpot(p.d)])]
  for(const [p,at] of all){
   if(Math.hypot(at.x-cam.position.x,at.z-cam.position.z)>70)continue
   const fig=person('q'+p.id,lookFor(p.id,p))
   fig.root.position.set(at.x,0,at.z);fig.root.rotation.y=at.heading
   fig.hold(null)
   if(p.v>.15)walkPose(fig,(p.walk=(p.walk||0)+ms*.001*p.v*5.4),Math.min(1,p.v/1.2))
   else standPose(fig,t,p.id)
  }
  // Guests walking from the entry gate to a seat, and from a seat to the exit.
  const st=s.station
  if(st)st.seats.forEach((x,i)=>{
   if(!x.p)return
   const front=[spots.front,seatZ(i)]
   let from,to,u
   if(!x.p.rode&&x.sit<.72){from=s.marker?.p===x.p?[9.55,-4.6]:spots.entry;to=front;u=s.marker?.p===x.p?0:x.sit/.72}
   else if(x.leave>.32){from=front;to=spots.exit;u=(x.leave-.32)/.68}
   else return
   const fig=person('w'+x.p.id,lookFor(x.p.id,x.p))
   const px=lerp(from[0],to[0],u),pz=lerp(from[1],to[1],u)
   fig.root.position.set(px,geo.lowY*smooth((px-8.65)*4)*(Math.abs(pz)<3.8?1:0),pz)
   fig.root.rotation.y=Math.atan2(to[0]-from[0],to[1]-from[1])
   fig.hold(x.p.item&&!x.p.stored?x.p.item:null)
   if(u>0&&u<1)walkPose(fig,u*7*5.4,.8)
   else standPose(fig,t,x.p.id,{look:-.3})
  })
  for(const f of pool)if(!used.has(f)){f.fig.root.visible=false;f.free=true;f.key=null}
  // Crew: the attendant on the platform, the operator at the console.
  const crew=s.crew,checking=crew.seat>=0&&s.station
  const cx=checking?spots.front+.25:spots.crew[0],cz=checking?seatZ(crew.seat):spots.crew[1]
  crewFig.root.visible=role!=='attendant'||mode!=='post'
  crewFig.root.position.set(cx,geo.lowY,cz);crewFig.root.rotation.y=checking?-pi/2:pi*1.15
  const sig=t-s.signalAt<2.4?s.signal:''
  crewPose(crewFig,{x:cx,z:cz,angle:0,reach:checking?.8:0,signal:sig==='fist'?'lock':sig==='clear'?'clear':sig==='stop'?'stop':'',signalT:t-s.signalAt,seat:-1},t)
  opFig.root.visible=role!=='operator'||mode!=='post'
  opFig.root.position.set(spots.console[0]+.55,geo.lowY,spots.console[1]+.1);opFig.root.rotation.y=-pi/2-.25
  crewPose(opFig,{reach:t-s.commandAt<.6?.7:.25,seat:-1},t)
  // Gates and console lamps.
  gates.entry.rotation.y=s.entry?-1.2:0;gates.exit.rotation.y=s.exit?1.2:0
  const lit=s.lampStates||[]
  lamps.forEach((l,i)=>{const on=lit[i];l.material.emissive.setHex(on?[0xff3020,0x2070ff,0x30ff60,0x30ff60,0xffd030,0xffd030,0x30ff60][i]:0);l.material.emissiveIntensity=on?2:0})
  camera(s,role)
  post.render(ms,now/1000)
 }
 return {
  draw,renderer,scene,cam,
  setMode(m){mode=m;look.yaw=look.pitch=0;look.dist=1},
  get mode(){return mode},
  drag(dx,dy){look.yaw-=dx*.004;look.pitch=Math.max(-.9,Math.min(.9,look.pitch-dy*.003))},
  zoom(k){look.dist=Math.max(.35,Math.min(2.2,look.dist*k))},
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode}
 }
}
