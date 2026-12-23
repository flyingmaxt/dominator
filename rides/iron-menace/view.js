// Iron Menace in three.js: the station, the chain lift with its holding
// brake, the final brake run, the transfer track behind the station with its
// panel, the maintenance bay and the two trains (trackwork.js,
// transferpanel.js, bay.js); the 95° drop and the whole course back to the
// brakes with its supports (coursework.js); and what stands around it
// (surroundings.js).
//
// From photographs and video stills (sources in REALISM.md): rust-orange
// B&M box-spine track on dark charcoal tubular supports; galvanised catwalk
// stairs both sides of the lift with lantern lamp posts; a long, low gable
// station with a rusty corrugated roof and wide eaves, weathered boards and
// rust-streaked white sheet, multi-pane factory windows; inside, dark red steel roof
// trusses, Edison pendant lamps, ceiling fans and red and amber spotlight
// clusters; dark red pipe-rail row corrals on the load side; green
// corrugated walls with dark red bracing, wooden cubbies and a yellow EXIT
// sign on the exit side; the booth with a glass door on the exit side at the
// lift end; a grey diamond-plate floor with hinged plates and drive tyres
// between the rails; a black smokestack and a white air receiver beside the
// station. The front of the platform: a two-leaf green perforated gate with
// rider instruction signs, hung on short fat drums, the floor in
// pieces that fold under the concrete (the player's photo and description).
// The booth's console under its flat window facing the lift, a grey 800T
// panel on the wall in each corner, the train check screen hung over the
// back unload panel. Cars: black seats with red sculpted back shells, black vests with
// orange grips and a yellow lap piece, yellow floor trays and chassis.
// Dimensions not given by the published figures are estimates.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {skyMaterial,environment,grassTexture,pavingTexture,worldMapped,weather,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {switchRoom} from './cabinets.js'
import {cabinets,room,upTime,lowAir} from './power.js'
import {points as lockPoints,hung} from './lockout.js'
import {charger} from './evac.js'
import {fuse} from '../../engine/lod.js'
import {refresh,untangle} from '../../engine/still.js'
import {everybody} from '../../engine/appearance.js'
import {headset,headsetContext} from '../../engine/headset.js'
import {makeWallPanel,panelAt,pressSpot} from './wallpanels.js'
import {preloadPeopleTextures} from '../../engine/people.js'
import {at,sAt,frame,P,RAIL,CAR,CARS,SEATS,seatZ,rowOffset,carS,marks,zones,brakeY,startX,lipS,chainEnd,speeds} from './track.js'
import {transferTravel,storeTravel} from './equipment.js'
import {station,levelAt} from './platform.js'
import {stairs,channel} from './stairs.js'
import {floorParts} from './sim.js'
import {yard} from './queue.js'
import {makePanel} from './panel.js'
import {H as panelH} from './desk.js'
import {surroundings,railwayAt,inBuilding} from './surroundings.js'
import {coursework,onCourse} from './coursework.js'
import {trackwork,deckY} from './trackwork.js'
import {maintenanceBay} from './bay.js'
import {makeTransferPanel} from './transferpanel.js'
import {makeLiftPanel} from './liftpanel.js'
import {makeEvacGear} from './evacgear.js'
import {makeLockGear} from './lockgear.js'
import {makeTrains} from './train.js'
import {closedOn,bibAt} from './fit.js'
import {makeCast} from './cast.js'
import {boothDesk} from './cctv.js'
import {drawCheck} from './checkscreen.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const views=['booth','platform','transfer','power','station','lift','hold','crest','brakes','bay','offride','pov','follow']
export const viewNames={booth:'Booth',platform:'Platform',station:'Station',lift:'Lift',hold:'The edge',crest:'Lift panel',brakes:'Brake run',transfer:'Transfer panel',power:'Cabinets',bay:'Maintenance bay',offride:'Off-ride',pov:'Seat POV',follow:'Follow'}
// Layout (metres), measured in the player's walk round the open station
// (f60X7NhdKTY; platform.js): a low shed 7.7 m along the track, its track
// openings 6.6 m (brake-run face) and 7.6 m wide (lift face) with their beams
// 2.85 m and 3.3 m over the platform, a shallow roof. head is the lift face's
// beam, over the yellow line, headR the brake-run face's; eave is at the walls.
export const building={x0:station.rear,x1:station.front,z0:-8.9,z1:6.9,head:P+3.3,headR:P+2.85,eave:P+3.45,ridge:P+4.55}
export const bay={x0:-3.9,x1:10.2,z0:6.9,z1:18.3,eave:P+3,ridge:P+4.05}
// The booth stands at the lift end of the platform, its corner behind the red
// column. door: its opening on the station side.
export const booth={x0:4.13,x1:7.25,z0:4.15,z1:5.95,door:{z0:4.8,z1:5.62}}
export const storageZ=transferTravel // storage track in the maintenance bay
// The transfer panel's middle, over the exit-side handrail (the photograph).
export const transferSpot={x:-7.1,y:deckY+1.33,z:3.52}
const gauge=.6,railR=.085           // running rails each side of centre; tube radius
const floorLocal=.55               // car floor above the rails
const seatY=floorLocal+.57-.88     // seat space origin in car space (pan top about .59 above the floor)
const seatX=-.36                   // seat back in car space
// The row's crossbeam in car space: front and rear edges, half length, bottom and top.
const beamF=seatX+.7,beamR=seatX-.08,beamEnd=1.915,beamY0=floorLocal+.07,beamY1=floorLocal+.23
// Middle of the attendant panels over the deck, clear of the corral rails.
const pit=station.edge             // the platform edges either side of the train
const pitLow=1.03                  // under the slab the walls stand back for the wheel carriers

export function view(canvas){
 preloadPeopleTextures()
 const renderer=new T.WebGLRenderer({canvas,context:headsetContext(canvas,{powerPreference:'high-performance'}),antialias:false,powerPreference:'high-performance',stencil:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0
 let quality=new URLSearchParams(location.search).get('quality')
 try{quality??=localStorage.getItem('dominator-graphics')}catch{}
 const scene=new T.Scene();scene.matrixWorldAutoUpdate=false     // engine/still.js
 const cam=new T.PerspectiveCamera(60,1,.1,1200)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0021)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.4);sun.castShadow=true;scene.add(sun,sun.target)
 sun.shadow.mapSize.set(2048,2048);sun.shadow.getFrustum().least=.1     // in a headset, smaller things cast none
 const fill=new T.HemisphereLight(0xcfe3ff,0x5f6a4c,.45);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(700,48,24),skyMaterial());sky.renderOrder=-1;sky.frustumCulled=false;scene.add(sky)
 const post=pipeline(renderer,scene,cam,{quality})
 const world=new T.Group();scene.add(world)
 // The headset, when there is one: engine/headset.js. lod.level is how much
 // detail there is time for on whichever picture is being drawn.
 const vr=headset(renderer,scene),lod={get level(){return vr.on?Math.min(3,1+vr.level):post.level},frame:0}
 // Changing graphics cards loses what was only ever drawn there.
 vr.use({restored(){scene.environment=environment(renderer);renderer.shadowMap.needsUpdate=true}})

 let boothLamp=null
 // The booth's light and its switch, under the sill beside the door.
 const boothLight={at:new T.Vector3(booth.x0+.061,P+.84,booth.door.z0-.13),hit:{kind:'light',label:''},shady:new Map()}
 // ---- Materials and primitives.
 const paint={scale:.9,amount:.06,streak:.2,rough:.12,grime:[.45,.4,.34]}
 const mats=new Map()
 function M(c,r=.55,m=.25,prof=paint){
  const k=c+'|'+r+'|'+m+'|'+!!prof
  if(!mats.has(k)){const mat=new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});if(prof)weather(mat,{...prof,seed:c%13});mats.set(k,mat)}
  return mats.get(k)
 }
 const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(.5,.5,1,14),cyl8=new T.CylinderGeometry(.5,.5,1,8)
 function B(p,c,x,y,z,w,h,d,{shadow=true}={}){
  const o=new T.Mesh(box,typeof c==='object'?c:M(c));o.position.set(x,y,z);o.scale.set(w,h,d)
  o.castShadow=shadow&&Math.min(w,h,d)>.05;o.receiveShadow=true;p.add(o);return o
 }
 const up=V(0,1,0),tA=V(),tB=V()
 function beam(p,c,a,b,w=.2,d=w,{round=false,shadow=true}={}){
  tA.set(...a);tB.set(...b)
  const dir=tB.clone().sub(tA),len=dir.length()
  const o=new T.Mesh(round?cyl:box,typeof c==='object'?c:M(c))
  o.scale.set(w,len,d);o.position.copy(tA).add(tB).multiplyScalar(.5)
  o.quaternion.setFromUnitVectors(up,dir.normalize())
  o.castShadow=shadow&&Math.min(w,d)>.05;o.receiveShadow=true;p.add(o);return o
 }
 function canvasTex(w,h,draw,repeat=false){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }
 function batch(root){
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert(),buckets=new Map()
  const visit=p=>{for(const m of [...p.children]){if(m.isInstancedMesh||m.userData.keep)continue;if(m.isMesh){const k=m.geometry.uuid+m.material.uuid;if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(m)}else visit(m)}}
  visit(root)
  for(const list of buckets.values()){
   if(list.length<3)continue
   const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
   m.castShadow=list.some(o=>o.castShadow);m.receiveShadow=true
   list.forEach((o,i)=>{m.setMatrixAt(i,inverse.clone().multiply(o.matrixWorld));o.removeFromParent()})
   m.computeBoundingSphere();root.add(m)
  }
  fuse(root)
 }
 let seed=19
 const rnd=()=>(seed=seed*16807%2147483647)/2147483647
 // Textures painted once.
 const woodTex=canvasTex(512,512,(g,w,h)=>{
  // Weathered vertical boards: grey-brown, uneven, nail lines.
  for(let x=0;x<w;x+=32){
   const v=104+rnd()*46|0
   g.fillStyle=`rgb(${v+8},${v+2},${v-8})`;g.fillRect(x,0,32,h)
   for(let i=0;i<70;i++){g.fillStyle=`rgba(${40+rnd()*40|0},${30+rnd()*30|0},20,.25)`;g.fillRect(x+rnd()*32,rnd()*h,1+rnd()*2,20+rnd()*90)}
   g.fillStyle='#1d140c';g.fillRect(x,0,2,h)
   for(let y=20;y<h;y+=128){g.fillStyle='#2a1d12';g.fillRect(x+8,y,3,3);g.fillRect(x+22,y,3,3)}
  }
 },true)
 const rustRoof=canvasTex(256,256,(g,w,h)=>{
  for(let x=0;x<w;x++){const k=.5+.5*Math.sin(x/w*pi*2*8);const v=k*30;g.fillStyle=`rgb(${78+v|0},${64+v*.8|0},${56+v*.7|0})`;g.fillRect(x,0,1,h)}
  for(let i=0;i<700;i++){g.fillStyle=`rgba(${92+rnd()*40|0},${50+rnd()*20|0},${30},${.1+rnd()*.2})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*10,6+rnd()*40)}
 },true)
 const greenCorr=canvasTex(256,256,(g,w,h)=>{
  for(let x=0;x<w;x++){const k=.5+.5*Math.sin(x/w*pi*2*12);const v=k*58;g.fillStyle=`rgb(${80+v*.8|0},${112+v|0},${80+v*.78|0})`;g.fillRect(x,0,1,h)}
  // Streaks run down with the ribs and wrap round, so that no edge shows.
  for(let i=0;i<420;i++){const v=rnd(),x=rnd()*w,y=rnd()*h,l=20+rnd()*150;g.fillStyle=v<.55?`rgba(92,66,40,${.03+rnd()*.09})`:`rgba(196,206,176,${.03+rnd()*.08})`;for(const d of [0,-h])g.fillRect(x,y+d,.8+rnd()*1.6,l)}
 },true)
 const diamondTex=canvasTex(256,256,(g,w,h)=>{
  g.fillStyle='#8a8d8f';g.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=16)for(let x=(y/16%2)*8;x<w;x+=16){g.save();g.translate(x,y);g.rotate(pi/4);g.fillStyle='#a6a9ab';g.fillRect(-1.5,-5,3,10);g.fillStyle='#6b6e70';g.fillRect(-1.5,4,3,1.5);g.restore()}
  for(let i=0;i<300;i++){g.fillStyle=`rgba(40,38,34,${.05+rnd()*.1})`;g.fillRect(rnd()*w,rnd()*h,4+rnd()*20,4+rnd()*20)}
 },true)
 const windowTex=canvasTex(256,256,(g,w,h)=>{
  // Multi-pane steel factory sash: dark frames, grimy glass.
  g.fillStyle='#d6d3c8';g.fillRect(0,0,w,h)
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
   const v=110+rnd()*50|0
   g.fillStyle=`rgb(${v-50},${v-34},${v-24})`;g.fillRect(8+x*61,8+y*61,53,53)
   g.fillStyle=`rgba(255,255,255,${.05+rnd()*.12})`;g.fillRect(10+x*61,10+y*61,20,48)
  }
 })
 // The brake-run face (the player's photograph): old white-painted sheet in
 // narrow ribs, streaked and patched with rust; windows of odd panes, blue,
 // amber, lilac and grey in brown steel.
 const rustWhite=canvasTex(1024,1024,(g,w,h)=>{
  const n=30,p=w/n
  // One coat of old off-white over the ribs, chalky in places.
  g.fillStyle='#cfcabd';g.fillRect(0,0,w,h)
  for(let i=0;i<60;i++){const x=rnd()*w,y=rnd()*h,q=60+rnd()*160,gr=g.createRadialGradient(x,y,0,x,y,q),v=rnd()<.5?'150,142,126':'226,222,212';gr.addColorStop(0,`rgba(${v},.3)`);gr.addColorStop(1,`rgba(${v},0)`);g.fillStyle=gr;for(const dx of [-w,0,w])for(const dy of [-h,0,h]){g.save();g.translate(dx,dy);g.fillRect(x-q,y-q,2*q,2*q);g.restore()}}
  // Rust: bleeding down the ribs from laps and fixings, whole ribs gone in places.
  for(let i=0;i<n;i++){
   const worn=rnd()*rnd()
   for(let k=0,m=2+worn*9;k<m;k++){
    const y=rnd()*h,l=70+rnd()*rnd()*520,c=rnd()<.55?[132,72,40]:rnd()<.5?[96,58,42]:[164,104,62],al=.1+rnd()*rnd()*.55,x=i*p+rnd()*p*.4,ww=p*(.3+rnd()*.6)
    const gr=g.createLinearGradient(0,y,0,y+l);gr.addColorStop(0,`rgba(${c},0)`);gr.addColorStop(.06,`rgba(${c},${al})`);gr.addColorStop(.4,`rgba(${c},${al*.7})`);gr.addColorStop(1,`rgba(${c},0)`)
    g.fillStyle=gr;for(const dy of [0,-h]){g.save();g.translate(0,dy);g.fillRect(x,y,ww,l);g.fillRect(x+ww*.25,y,ww*.5,l);g.restore()}
   }
  }
  // Pitting and flakes, fine and soft.
  for(let i=0;i<9000;i++){const d=rnd()<.7;g.fillStyle=`rgba(${d?'84,52,36':'236,232,222'},${.05+rnd()*.2})`;const q=.6+rnd()*1.6;g.beginPath();g.ellipse(rnd()*w,rnd()*h,q,q*(1+rnd()*3),0,0,pi*2);g.fill()}
  // The ribs' light and shade over it all.
  for(let i=0;i<n;i++)for(let x=0;x<p;x++){const k=Math.sin((x+.5)/p*pi);g.fillStyle=k>.7?`rgba(255,253,246,${(k-.7)*.32})`:`rgba(30,24,20,${(.7-k)*.62})`;g.fillRect(i*p+x,0,1.4,h)}
 },true)
 const stainedTex=canvasTex(512,512,(g,w,h)=>{
  const tones=[[128,124,118],[140,130,124],[112,110,108],[150,140,120],[172,158,112],[98,106,124],[84,98,128],[130,118,128],[118,124,120],[158,148,126],[104,112,118],[122,116,112],[136,130,122]]
  g.fillStyle='#4a3b30';g.fillRect(0,0,w,h)
  for(let y=0;y<4;y++)for(let x=0;x<4;x++){
   const c=tones[rnd()*tones.length|0],px=x*128+6,py=y*128+6
   g.fillStyle=`rgb(${c})`;g.fillRect(px,py,116,116)
   for(let k=0;k<26;k++){const a=rnd()*.14,v=rnd()<.5?255:30;g.fillStyle=`rgba(${v},${v},${v},${a})`;g.beginPath();g.ellipse(px+rnd()*116,py+rnd()*116,8+rnd()*34,6+rnd()*22,rnd()*3,0,pi*2);g.save();g.clip();g.fillRect(px,py,116,116);g.restore()}
  }
 })
 const chassisGrey=M(0x7d8183,.5,.6,null)
 const steelRed=M(0x5f2621,.68,.15),charcoal=M(0x2f3133,.55,.45)
 const wood=weather(new T.MeshStandardMaterial({map:woodTex,roughness:.92}),{scale:.4,amount:.1,grime:[.3,.25,.2],seed:4})
 const deck=new T.MeshStandardMaterial({map:diamondTex,roughness:.55,metalness:.6})
 // The platform's concrete (the front-row videos): warm grey, blotched and
 // water-stained, scuffed pale where people walk, with hairline cracks.
 const floorTex=canvasTex(1024,1024,(g,w,h)=>{
  g.fillStyle='#8d847a';g.fillRect(0,0,w,h)
  const blot=(x,y,q,c,a)=>{for(const dx of [-w,0,w])for(const dy of [-h,0,h]){if(x+dx<-q||x+dx>w+q||y+dy<-q||y+dy>h+q)continue;const gr=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,q);gr.addColorStop(0,`rgba(${c},${a})`);gr.addColorStop(.6,`rgba(${c},${a*.55})`);gr.addColorStop(1,`rgba(${c},0)`);g.fillStyle=gr;g.fillRect(x+dx-q,y+dy-q,2*q,2*q)}}
  for(let i=0;i<90;i++)blot(rnd()*w,rnd()*h,50+rnd()*190,rnd()<.5?'74,64,56':'172,162,148',.1+rnd()*.16)
  for(let i=0;i<70;i++)blot(rnd()*w,rnd()*h,8+rnd()*34,rnd()<.7?'58,48,42':'120,78,56',.08+rnd()*.2)
  for(let i=0;i<26000;i++){const v=rnd();g.fillStyle=v<.5?`rgba(50,44,40,${.04+rnd()*.12})`:`rgba(214,206,194,${.03+rnd()*.1})`;const q=.6+rnd()*1.7;g.fillRect(rnd()*w,rnd()*h,q,q)}
  g.lineCap='round'
  for(let i=0;i<9;i++){let x=rnd()*w,y=rnd()*h,a=rnd()*7;g.strokeStyle=`rgba(48,40,36,${.25+rnd()*.25})`;g.lineWidth=.8+rnd();g.beginPath();g.moveTo(x,y);for(let k=0;k<14;k++){a+=(rnd()-.5)*.9;x+=Math.cos(a)*22;y+=Math.sin(a)*22;g.lineTo(x,y)}g.stroke()}
 },true)
 // Under the roof the sky lights little: interior surfaces take less of it.
 const painted=worldMapped(new T.MeshStandardMaterial({map:floorTex,roughness:.78,metalness:.02,envMapIntensity:.4}),3.6)
 const bareSteel=weather(new T.MeshStandardMaterial({color:0x8f8983,roughness:.42,metalness:.55,envMapIntensity:.6}),{scale:.8,amount:.16,streak:.1,rough:.2,grime:[.36,.3,.26],seed:9})
 const yellow=M(0xf0b61c,.45,.2),black=M(0x141518,.6,.1,null),red=M(0xc8121d,.42,.1,null)

 // ---- Ground: grass, paths, the queue yard and gravel under the track.
 const lawn=weather(worldMapped(new T.MeshStandardMaterial({map:grassTexture(),color:0xc9d3a8,roughness:.97,envMapIntensity:.5}),2.6),{scale:.09,amount:.1,macro:.28,rough:.04,grime:[.62,.56,.36],seed:3})
 // Ground layers lie within a few centimetres of each other: push each one
 // back in depth so that the upper always wins, however far away.
 const under=(m,k)=>{m.polygonOffset=true;m.polygonOffsetFactor=k;m.polygonOffsetUnits=k*24;return m}
 under(lawn,4)
 const ground=new T.Mesh(new T.PlaneGeometry(1600,1600),lawn);ground.rotation.x=-pi/2;ground.receiveShadow=true;world.add(ground)
 const paving=weather(worldMapped(new T.MeshStandardMaterial({map:pavingTexture('#c9c2b4'),color:0xc9c5bd,roughness:.9}),2.4),{scale:.22,amount:.1,macro:.14,rough:.08,grime:[.5,.46,.4],seed:5})
 const gravelTex=canvasTex(256,256,(g)=>{g.fillStyle='#6a6964';g.fillRect(0,0,256,256);for(let i=0;i<11000;i++){const v=55+rnd()*115|0;g.fillStyle=`rgb(${v},${v-3},${v-8})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*2.5,1+rnd()*2.5)}},true)
 const redGravel=worldMapped(new T.MeshStandardMaterial({map:gravelTex,color:0xc7a08c,roughness:1}),1.6)
 const gravel=worldMapped(new T.MeshStandardMaterial({map:gravelTex,roughness:1}),1.4)
 const slab=(x0,x1,z0,z1,y=.012,mat=paving)=>{const o=new T.Mesh(new T.BoxGeometry(x1-x0,.04,z1-z0),mat);o.position.set((x0+x1)/2,y,(z0+z1)/2);o.receiveShadow=true;world.add(o);return o}
 {const mulchTex=canvasTex(256,256,(g)=>{g.fillStyle='#4a3b2f';g.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const v=44+rnd()*66|0;g.fillStyle=`rgb(${v+10|0},${v*.86|0},${v*.68|0})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*5,1+rnd()*2)}},true)
  const mulch=worldMapped(new T.MeshStandardMaterial({map:mulchTex,roughness:1}),2)
  slab(-24,17.6,-19.6,18.7,.008,under(mulch,3));slab(-34,-24,-19.6,-4.4,.008,mulch)
  // Pale wood chips past the pit (the view over the edge).
  const chipTex=canvasTex(256,256,(g)=>{g.fillStyle='#b0905c';g.fillRect(0,0,256,256);for(let i=0;i<9000;i++){const v=120+rnd()*110|0;g.fillStyle=`rgb(${v+14|0},${v*.86|0},${v*.58|0})`;g.fillRect(rnd()*256,rnd()*256,1+rnd()*5,1+rnd()*2)}},true)
  slab(104.5,118,-5.4,5.2,.012,under(worldMapped(new T.MeshStandardMaterial({map:chipTex,roughness:1}),2),2.5))}
 under(paving,2);under(gravel,1)
 slab(startX-8,-14,-4,4,.02,gravel);slab(11,44,-3.4,3.4,.02,gravel)
 slab(yard.far-8,building.x0,-18,-7.5);slab(-14.4,-3.6,-9.5,-3.3)  // queue yard and the entry stairs
 slab(10.6,17.6,5,24)                               // exit path from the exit stairs, in front of the bay
 slab(7,10.7,18.1,19.2);slab(7.5,10.7,3.2,7)         // to the bay's steps and to the electrical room
 slab(-60,-34,-18,-4.4)                             // plaza in front of the entrance
 slab(60,127,8.4,11.6,.014,redGravel)               // the service road beside the run-out
 slab(58,114,-24,-18.4,.012,under(worldMapped(new T.MeshStandardMaterial({map:pavingTexture('#8f8b84'),color:0xb4b0aa,roughness:.92}),2.4),2))                             // the park's path past the sign
 const flora=foliage(),clear=(x,z,r)=>!onCourse(x,z,r)&&railwayAt(x,z)>r+1&&!inBuilding(x,z,r)
 surroundings({world,M,B,beam,batch,ballast:gravel})
 for(let i=0;i<60;i++){const a=i*2.39,r=95+(i*37)%80;const x=Math.cos(a)*r-10,z=Math.sin(a)*r*.8;if(clear(x,z,5))flora.tree(x,0,z,8+(i*13)%7,i%5)}
 for(const [x,z] of [[-50,22],[-44,-26],[-8,-24],[18,-16],[24,18],[40,-14],[52,16],[-70,18],[-86,-14],[-100,12]])if(clear(x,z,4))flora.tree(x,0,z,7+Math.abs(x)%5,(x+90)%5)
 // The woods the video shows: left of the park's path, along the road, and
 // round the outside of the last turn.
 for(const [n,x0,z0,x1,z1,deep] of [[34,36,-31,116,-34,16],[26,-112,29,56,36,3],[22,-114,4,-112,-40,14],[14,-108,-40,-84,-46,12],[10,-20,27,40,30,3]])for(let i=0;i<n;i++){
  const f=(i+.5)/n,j=((i*37)%23)/23,x=x0+(x1-x0)*f+((i*13)%7-3),z=z0+(z1-z0)*f+Math.sign(z0)*deep*j
  if(clear(x,z,3.4))flora.tree(x,0,z,7.5+((i*29)%11)/11*5,i%5)
 }
 for(let i=0;i<120;i++){const t=i/120*pi*2;flora.crown(Math.cos(t)*260,-14,Math.sin(t)*220,34,30,30,260,14,[.62,.8,.52])}
 for(let i=0;i<12;i++)flora.bush(-50+i*2.2,.5,-19.5,1.4,.8,1)
 flora.build(world,{tile:50})

 // ---- The track, its equipment, the decks and the lift: trackwork.js.
 const tw=trackwork({world,M,B,beam,batch,canvasTex,weather})
 const lanterns=tw.lanterns
 // The transfer panel rides with the section; its operator on the deck.
 const tpanel=makeTransferPanel()
 tpanel.root.scale.setScalar(.001);tpanel.root.rotation.y=pi;tpanel.root.position.set(transferSpot.x,transferSpot.y,transferSpot.z);tw.section.add(tpanel.root);fuse(tpanel.root)
 // The lift panel at the top, outside the exit-side rail.
 const lpanel=makeLiftPanel(),liftSpot=tw.liftSpot
 lpanel.root.scale.setScalar(.001);lpanel.root.rotation.y=pi;lpanel.root.position.set(liftSpot.x,liftSpot.y,liftSpot.z);world.add(lpanel.root);fuse(lpanel.root)

 // ---- Station: a low shed across the track. Its size is the OpenStreetMap
 // footprint; the stills give the rest: the ridge across the track with the
 // eaves over the brake-run and lift faces, weathered boards and multi-pane
 // windows either side of the track openings and a rusty corrugated roof;
 // inside, a black roof underside on dark red steel, Edison pendants, red
 // and amber spot clusters over the track, ceiling fans, the row corrals on
 // the load side and the green corrugated exit wall with red bracing, the
 // maintenance bay behind it.
 const stationGroup=new T.Group();world.add(stationGroup)
 // The station's lamps turn red while a train is sent (strong in video b).
 const washLights=[],lampWarm=new T.Color(0xffc887),lampRed=new T.Color(0xff3a20)
 let wash=0
 const {x0:sx0,x1:sx1,z0:sz0,z1:sz1,head,headR,eave,ridge}=building,slen=sx1-sx0,mx=(sx0+sx1)/2,half=slen/2
 const wz=sz1-.09                      // the face of the exit wall, which is the maintenance bay's
 const {hingeZ,line}=station           // the front gate's hinge posts, either side; the front line
 const pitWall=2.42                    // the pit's walls under the front decks
 const openA=-3.75,openB=3.75          // the opening on the lift face
 const rearA=-3.3,rearB=3.3            // the one on the brake-run face
 const loadWall=-5.9                   // the lift face's wall ends here on the load side; the queue is open beyond
 const rearWall=-5.9                   // and the brake-run face's
 const ceilM=M(0x141414,.9,.1,null),fascia=M(0x3a2418,.8,.2,null),sash=M(0xd2cfc4,.6,.1,null),plinth=M(0x8b8579,.9,0,null)
 const greenBoard=worldMapped(new T.MeshStandardMaterial({map:woodTex,color:0x9cc29c,roughness:.9}),3)
 worldMapped(wood,3)
 const winM=new T.MeshStandardMaterial({map:windowTex,roughness:.25,metalness:.2,emissive:0x405058,emissiveIntensity:.15})
 const stainM=new T.MeshStandardMaterial({map:stainedTex,roughness:.3,metalness:.1,emissive:0xffffff,emissiveMap:stainedTex,emissiveIntensity:.08}),stainSash=M(0x57463a,.7,.2,null)
 // The panes of the alcove windows, top row first, seen from inside with the
 // track to the right: what is left of the paint, and how bright the daylight
 // stands in the middle (the player's photograph).
 const panePaint=canvasTex(640,672,(c,w,h)=>{
  const [grey,blue,amber,lilac,pale]=['150,146,142','44,88,186','206,136,16','162,146,146','186,192,166']
  const panes=[[[grey,.5,blue],[lilac,.35],[blue,.6,'96,140,214'],[grey,.9,amber],[pale,1]],
   [[grey,.4],[lilac,.4,amber],[grey,.75],[pale,.95],[pale,1]],
   [[grey,.4],[lilac,.35],[pale,.7,blue],[pale,.75],[pale,1]],
   [[grey,.4,amber],[lilac,.4],[pale,.55],[pale,.6],[pale,.6,blue]]]
  panes.forEach((row,j)=>row.forEach(([base,lit,edge],i)=>{
   const x=i*w/5,y=j*h/4,pw=w/5,ph=h/4
   c.save();c.beginPath();c.rect(x,y,pw,ph);c.clip()
   c.fillStyle=`rgb(${base})`;c.fillRect(x,y,pw,ph)
   // Runs down the old paint.
   for(let k=0;k<16;k++){const v=rnd()<.5?'255,252,244':'96,88,84';c.fillStyle=`rgba(${v},${.04+rnd()*.12})`;c.fillRect(x+rnd()*pw,y,1+rnd()*5,ph)}
   if(edge)for(let k=0;k<90;k++){const a=rnd()*pi*2,f=.82+rnd()*.34,q=3+rnd()*12;c.fillStyle=`rgba(${edge},${.35+rnd()*.5})`;c.beginPath();c.ellipse(x+pw/2+Math.cos(a)*pw/2*f*1.12,y+ph/2+Math.sin(a)*ph/2*f*1.12,q,q*1.3,rnd()*3,0,pi*2);c.fill()}
   // Daylight where it has come away.
   const n=lit*lit*46|0;for(let k=0;k<n;k++){const a=rnd()*pi*2,f=Math.sqrt(rnd())*(.35+.55*lit),q=6+rnd()*17;c.fillStyle=`rgba(255,255,252,${.05+lit*.17})`;c.beginPath();c.ellipse(x+pw/2+Math.cos(a)*pw/2*f,y+ph/2+Math.sin(a)*ph/2*f,q,q*(1+rnd()*.7),rnd()*3,0,pi*2);c.fill()}
   for(let k=0;k<14;k++){c.fillStyle=`rgba(70,62,56,${.06+rnd()*.16})`;const e=rnd()*4|0,r=rnd();c.beginPath();c.ellipse(x+(e<2?r*pw:e===2?0:pw),y+(e>1?r*ph:e?0:ph),3+rnd()*12,2+rnd()*8,rnd()*3,0,pi*2);c.fill()}
   c.restore()
  }))
 })
 const paneIn=new T.MeshStandardMaterial({map:panePaint,roughness:.35,metalness:.05,emissive:0xffffff,emissiveMap:panePaint,emissiveIntensity:.4})
 const paneOut=new T.MeshStandardMaterial({map:panePaint,color:0xb9bcc0,roughness:.3,metalness:.1,emissive:0xffffff,emissiveMap:panePaint,emissiveIntensity:.06})
 const sashM=M(0x3b1f1b,.6,.25,null),boardM=M(0x5c5540,.85,.05,null)
 const corrM=worldMapped(new T.MeshStandardMaterial({map:rustWhite,roughness:.72,metalness:.2}),2.1)
 const greySheet=canvasTex(128,128,(c,w,h)=>{for(let x=0;x<w;x++){const v=(.5+.5*Math.sin(x/w*pi*2*8))*40;c.fillStyle=`rgb(${128+v|0},${132+v|0},${134+v|0})`;c.fillRect(x,0,1,h)}for(let i=0;i<120;i++){c.fillStyle=`rgba(70,72,72,${.03+rnd()*.06})`;c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,6+rnd()*40)}},true)
 const greenM=worldMapped(new T.MeshStandardMaterial({map:greenCorr,roughness:.6,metalness:.3}),1.5)
 const rustM=worldMapped(new T.MeshStandardMaterial({map:rustRoof,roughness:.8,metalness:.2}),2.1)
 // Wall builders: a wall in the plane x=const (along z) or z=const (along
 // x), filled round its openings; an opening with win set gets a
 // multi-pane steel sash.
 function wallPart(g,m,cx,cy,cz,w,h,d){const o=new T.Mesh(box,m);o.position.set(cx,cy,cz);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;g.add(o);return o}
 function windowPanes(g,alongX,c,a0,a1,y0,y1,winM,sash){
  const n=Math.max(1,Math.round((a1-a0)/1.05)),w=(a1-a0)/n
  for(let i=0;i<n;i++)for(const s of [-1,1]){
   const p=new T.Mesh(new T.PlaneGeometry(w,y1-y0),winM),m=a0+(i+.5)*w
   if(alongX){p.position.set(m,(y0+y1)/2,c+s*.065);if(s<0)p.rotation.y=pi}
   else{p.position.set(c+s*.065,(y0+y1)/2,m);p.rotation.y=s*pi/2}
   g.add(p)
  }
  const bar=(m,y,l,vert)=>alongX?B(g,sash,m,y,c,vert?.06:l,vert?l:.06,.16):B(g,sash,c,y,m,.16,vert?l:.06,vert?.06:l)
  bar((a0+a1)/2,y0,a1-a0+.08);bar((a0+a1)/2,y1,a1-a0+.08)
  for(let i=0;i<=n;i++)bar(a0+i*w,(y0+y1)/2,y1-y0,true)
 }
 // The window in each alcove of the load side, after the player's photograph:
 // five panes by four in brown steel, the outer columns set off by heavier
 // bars, the old glass painted over and flaking from the middle of the panes.
 function sashWindow(g,c,a0,a1,y0,y1,inside){
  const w=a1-a0,h=y1-y0,m=(a0+a1)/2,my=(y0+y1)/2
  for(const s of [-1,1]){
   const geo=new T.PlaneGeometry(w,h),own=s===inside
   // Both faces show the same panes.
   if(!own){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,1-uv.getX(i))}
   const p=new T.Mesh(geo,own?paneIn:paneOut);p.position.set(c+s*.02,my,m);p.rotation.y=s*pi/2;g.add(p)
  }
  const up=(z,t,d)=>B(g,sashM,c,my,z,d,h,t),over=(y,t,d)=>B(g,sashM,c,y,m,d,t,w)
  for(let i=0;i<=5;i++)up(a0+w*i/5,i%5===0?.055:i===1||i===4?.05:.02,i%5===0?.17:i===1||i===4?.09:.07)
  for(let j=0;j<=4;j++)over(y0+h*j/4,j%4===0?.055:.02,j%4===0?.17:.065)
  // The boards round it on the inside.
  const x=c+inside*.095,b=.1;for(const z of [a0-b/2-.02,a1+b/2+.02])B(g,boardM,x,my,z,.03,h+2*b+.04,b);for(const y of [y0-b/2-.02,y1+b/2+.02])B(g,boardM,x,y,m,.03,b,w+.04)
 }
 function wall(g,alongX,c,a0,a1,y0,y1,holes=[],m=wood,t=.12){
  const part=(p,q,u,v)=>alongX?wallPart(g,m,(p+q)/2,(u+v)/2,c,q-p,v-u,t):wallPart(g,m,c,(u+v)/2,(p+q)/2,t,v-u,q-p)
  let a=a0
  for(const h of [...holes].sort((p,q)=>p.a0-q.a0)){
   if(h.a0>a+.01)part(a,h.a0,y0,y1)
   if(h.y0>y0+.01)part(h.a0,h.a1,y0,h.y0)
   if(h.y1<y1-.01)part(h.a0,h.a1,h.y1,y1)
   if(h.inside)sashWindow(g,c,h.a0,h.a1,h.y0,h.y1,h.inside)
   else if(h.win)windowPanes(g,alongX,c,h.a0,h.a1,h.y0,h.y1,h.stain?stainM:winM,h.stain?stainSash:sash)
   a=h.a1
  }
  if(a1>a+.01)part(a,a1,y0,y1)
 }
 // A gable triangle in the plane z=const.
 function gable(g,m,z,x0,x1,y0,y1){
  const s=new T.Shape([new T.Vector2(x0,0),new T.Vector2(x1,0),new T.Vector2((x0+x1)/2,y1-y0)])
  const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.1,bevelEnabled:false}),m);o.position.set(0,y0,z-.05);o.castShadow=o.receiveShadow=true;g.add(o);return o
 }
 {
  const g=stationGroup,deckTop=P
  // Platforms either side of the track channel, a story up on dark red steel
  // with only the electrical room under them (f60X7NhdKTY). The platform
  // edges are .92 m from the centre, so the two outer seats each side stand
  // over the concrete and the middle three over the channel.
  const slabAt=(x0,x1,z0,z1)=>{
   const o=new T.Mesh(new T.BoxGeometry(x1-x0,.3,z1-z0),painted);o.position.set((x0+x1)/2,deckTop-.15,(z0+z1)/2);o.castShadow=o.receiveShadow=true;g.add(o)
  }
  slabAt(sx0,sx1,sz0,-pit);slabAt(sx0,sx1,pit,sz1)
  // In front on the exit side: the booth's floor and the exit landing.
  const R=room,xe=station.stairs.exit.top[0];slabAt(sx1,xe,R.z0-.1,sz1)
  // The electrical room's own block walls and roof, at grade under the booth.
  {
   const d=R.door,head=1.92,top=R.ceil+.16,bw=(x0,x1,z0,z1,y0=0)=>B(g,plinth,(x0+x1)/2,(y0+top)/2,(z0+z1)/2,x1-x0,top-y0,z1-z0)
   bw(R.x0-.12,R.wall,R.z0-.12,R.z0);bw(R.x0-.12,R.wall,R.z1,R.z1+.12);bw(R.x0-.12,R.x0,R.z0,R.z1)
   bw(R.x1,R.wall,R.z0,d.z0);bw(R.x1,R.wall,d.z1,R.z1);bw(R.x1,R.wall,d.z0,d.z1,head)
   B(g,plinth,(R.x0+R.wall)/2,R.ceil+.09,(R.z0+R.z1)/2,R.wall-R.x0+.5,.16,R.z1-R.z0+.5)
  }
  // The steel: posts on footings, a beam along each row of them, joists under
  // the slab, braces in the outer bays.
  {
   const under=new T.Group();g.add(under)
   const foot=M(0xb9b4aa,.9,0,null),beamY=deckTop-.3
   const post=(x,z,top=beamY,m=steelRed)=>{B(under,m,x,top/2,z,.2,top,.2);B(under,foot,x,.12,z,.7,.24,.7);B(under,charcoal,x,.26,z,.36,.03,.36)}
   const xs=[sx0+.2,.45,sx1-.2],rows=[sz0+.15,-5.9,-3.1,-pitLow-.2,pitLow+.2,3.12,R.z1+.3,sz1-.1]
   for(const z of rows){
    const far=z>3&&z<6.5?xe-.12:sx1
    B(under,steelRed,(sx0+far)/2,beamY-.2,z,far-sx0,.4,.18)
    for(const x of [...xs,...(far>sx1?[far]:[])])post(x,z,beamY-.38)
   }
   for(let x=sx0+.2;x<=sx1;x+=1.24)for(const [a,b] of [[sz0,-pit],[pit,sz1]])B(under,steelRed,x,beamY-.11,(a+b)/2,.12,.22,b-a)
   for(const x of [sx1+.9,sx1+1.9,xe-.12])B(under,steelRed,x,beamY-.11,(R.z0+sz1)/2,.12,.22,sz1-R.z0)
   for(const x of [xs[0],xs[2]])for(const [a,b] of [[rows[0],rows[1]],[rows[1],rows[2]]]){beam(under,steelRed,[x,.4,a],[x,beamY-.45,b],.1,.1);beam(under,steelRed,[x,.4,b],[x,beamY-.45,a],.1,.1)}
   for(const z of [rows[0]])for(let i=0;i<2;i++){beam(under,steelRed,[xs[i],.4,z],[xs[i+1],beamY-.45,z],.1,.1);beam(under,steelRed,[xs[i+1],.4,z],[xs[i],beamY-.45,z],.1,.1)}
   // Under the channel and the front decks.
   for(const x of [sx0+.4,.45,sx1-.4]){B(under,charcoal,x,channel-.14,0,.2,.28,2*pitLow+.7)}
   for(const x of [sx1+1.4,sx1+3.6,sx1+6]){B(under,charcoal,x,channel-.14,0,.2,.28,2*pitWall+.3);for(const z of [-pitWall+.1,pitWall-.1])post(x,z,channel-.28,charcoal)}
  }
  worldMapped(deck,1.2)
  // Along both sides of the channel a band of worn steel plate with a dark
  // red angle behind it; yellow lines run across the platform at its front
  // and rear edges, none beside the train (the front-row videos).
  const angleRed=M(0x54302a,.7,.3),band=.42
  for(const side of [-1,1]){
   B(g,bareSteel,mx,deckTop+.003,side*(pit+band/2),slen,.01,band,{shadow:false});B(g,bareSteel,mx,deckTop-.07,side*(pit-.004),slen,.15,.012,{shadow:false})
   B(g,angleRed,mx,deckTop+.005,side*(pit+band+.03),slen,.014,.06,{shadow:false})
   for(let x=sx0+1.53;x<sx1;x+=1.53)B(g,0x2c2522,x,deckTop+.0085,side*(pit+band/2),.008,.002,band,{shadow:false})
   const zz=side<0?[-(pit+band+.06),x=>x<0?rearA:openA-.2]:[pit+band+.06,x=>x<0?rearB:openB]
   for(const x of [sx0+.05,line])B(g,yellow,x,deckTop+.004,(zz[0]+zz[1](x))/2,.075,.01,Math.abs(zz[1](x)-zz[0]),{shadow:false})
   // Round covers and patched anchor holes in the slab.
   for(const [x,z] of [[2.35,2.6],[2.36,1.86],[3.34,1.86],[3.34,2.6]]){const o=new T.Mesh(new T.CylinderGeometry(.13,.13,.006,24),bareSteel);o.position.set(x,deckTop+.002,side*z);o.receiveShadow=true;g.add(o)}
  }
  // The channel under the train: a trough of its own between the platforms.
  B(g,0x4a4844,mx,channel+.05,0,slen,.1,pitLow*2+.24)
  for(const side of [-1,1])B(g,plinth,mx,(channel+deckTop-.3)/2,side*(pitLow+.06),slen,deckTop-.3-channel,.12)
  // The pit goes on under the front decks to the foot of the lift: stained
  // concrete with a trench drain, pipes along its walls (the front-row videos).
  {
   const pitM=M(0x2b2826,.95,.02),x0=sx1-.02,x1=11.5,l=x1-x0,m=(x0+x1)/2
   B(g,pitM,m,channel+.05,0,l,.1,pitWall*2+.1);B(g,pitM,x1,channel+.3,0,.12,.6,pitWall*2+.1)
   for(const side of [-1,1]){
    B(g,pitM,m,channel+.55,side*(pitWall+.02),l,1.1,.12)
    beam(g,M(0x54504b,.6,.4,null),[x0,channel+.62,side*(pitWall-.1)],[x1,channel+.62,side*(pitWall-.1)],.07,.07,{round:true})
    beam(g,M(0x8a5a2a,.6,.4,null),[x0,channel+.8,side*(pitWall-.09)],[x1,channel+.8,side*(pitWall-.09)],.04,.04,{round:true})
   }
   B(g,0x141210,m,channel+.105,.75,l,.006,.22,{shadow:false})
  }
  // Red LED bars under both platform edges light the channel (both videos).
  {
   const led=new T.MeshStandardMaterial({color:0xff2a14,emissive:0xff1c0a,emissiveIntensity:2.6})
   for(const side of [-1,1])for(const x of [-2.5,-.4,1.7]){const o=B(g,led,x,deckTop-.314,side*(pit+.03),1,.022,.02,{shadow:false});o.userData.keep=true}
   const l=new T.PointLight(0xff2a16,2,5,1.6);l.position.set(0,deckTop-.75,0);g.add(l)
  }
  // Steel: dark red I-section columns at the openings and along the walls,
  // girders across the track over both faces and the middle, rafters up
  // to the ridge, beams along the track carrying the lights, and diagonal
  // ties over the track (WCkLjKc522o).
  const frame=new T.Group();g.add(frame)
  const tieY=head+.12
  // The column in front of the booth carries the front unload panel.
  for(const [x,z,h] of [[sx0+.19,rearA-.17,headR],[sx0+.19,rearB+.17,headR],[sx0+.1,sz0+.1,headR],[sx0+.1,rearWall,headR],[sx0+.1,sz1-.1,headR],[line,openB+.1,head],[sx1-.1,sz0+.1,head],[sx1-.1,loadWall,head],[3.4,sz1-.14,head]])B(frame,steelRed,x,(deckTop+h)/2+.08,z,.2,h-deckTop+.16,.2)
  B(frame,steelRed,mx,(deckTop+tieY)/2,sz0+.1,.2,tieY-deckTop,.2)
  B(frame,steelRed,sx0+.1,headR+.18,(sz0+sz1)/2,.16,.36,sz1-sz0);B(frame,steelRed,line,head+.13,(sz0+sz1)/2,.2,.26,sz1-sz0)
  B(frame,steelRed,mx,tieY,(sz0+sz1)/2,.14,.18,sz1-sz0)
  for(const z of [sz0+.1,-7.4,-5.9,-4.2,-1.4,1.4,3.6,5.2,sz1-.1])for(const x of [sx0,sx1])beam(frame,steelRed,[x,eave-.04,z],[mx,ridge-.1,z],.13,.08)
  for(const z of [-2.2,0,2.2,-4.6,-7.4,3.9])beam(frame,steelRed,[sx0,tieY+.02,z],[sx1,tieY+.02,z],.12,.08)
  for(const x of [sx0+.1,line])for(const z of [-openB,openB])beam(frame,steelRed,[x,tieY+.02,z],[mx,tieY+.02,0],.08,.08)
  // Lattice trusses across the track under the roof at the middle and the
  // quarter points (WCkLjKc522o sd3).
  for(const x of [mx-1.95,mx,mx+1.95]){
   const top=ridge-.16-(ridge-eave)*Math.abs(x-mx)/half,bot=tieY+.1
   beam(frame,steelRed,[x,top,sz0+.2],[x,top,sz1-.2],.1,.12)
   if(x!==mx)beam(frame,steelRed,[x,bot,sz0+.2],[x,bot,sz1-.2],.1,.12)
   const n=Math.round((sz1-sz0-.4)/1.15)
   for(let i=0;i<=n;i++){
    const z=sz0+.2+i*(sz1-sz0-.4)/n
    beam(frame,steelRed,[x,bot,z],[x,top,z],.06,.06)
    if(i<n){const z2=sz0+.2+(i+1)*(sz1-sz0-.4)/n;beam(frame,steelRed,i%2?[x,bot,z]:[x,top,z],i%2?[x,top,z2]:[x,bot,z2],.05,.05)}
   }
  }
  batch(frame)

  // The roof: rusty corrugated over a black underside, wide eaves over the
  // faces, the ribs running down the slope; the load gable overhangs.
  // The station's ridge runs into the bay's roof slope (HEYCHtg8K3o).
  const over=1.1,rise=ridge-eave,zr0=sz0-.6,pitch=(bay.ridge-bay.eave)/(bay.z1-bay.z0)*2,zr1=Math.min((bay.z0+bay.z1)/2,sz1+(ridge-bay.eave)/pitch),zValley=sz1+(ridge-rise*(half+over)/half-bay.eave)/pitch
  const rustAcross=rustRoof.clone();rustAcross.center.set(.5,.5);rustAcross.rotation=pi/2;rustAcross.repeat.set(10,2);rustAcross.needsUpdate=true
  const roofTop=new T.MeshStandardMaterial({map:rustAcross,color:new T.Color(1.75,1.6,1.5),roughness:.75,metalness:.35})
  for(const side of [-1,1]){
   const run=half+over,drop=rise*run/half,l=Math.hypot(run,drop)
   const rg=new T.BoxGeometry(l,.07,zr1-zr0),pp=rg.attributes.position
   // Over the bay the slope is cut back along its valley with the bay's roof.
   for(let i=0;i<pp.count;i++)if(pp.getZ(i)>0){const f=.5+side*pp.getX(i)/l;pp.setZ(i,(zr1+zr0)/-2+zr1+(zValley-zr1)*f)}
   rg.computeVertexNormals()
   const roof=new T.Mesh(rg,[fascia,fascia,roofTop,ceilM,fascia,fascia])
   roof.position.set(mx+side*run/2,ridge+.06-drop/2,(zr0+zr1)/2);roof.rotation.z=-side*Math.atan2(rise,half)
   roof.castShadow=true;roof.receiveShadow=true;g.add(roof)
   B(g,fascia,mx+side*(run+.02),ridge+.02-drop-.06,(zr0+zValley)/2,.05,.22,zValley-zr0)
   // A gutter along it, a downpipe at the corner by the track (the photograph).
   if(side<0){beam(g,M(0x5d5046,.6,.4,null),[mx-run-.1,ridge-drop-.1,zr0],[mx-run-.1,ridge-drop-.1,zValley],.13,.13,{round:true});beam(g,M(0x5d5046,.6,.4,null),[mx-run-.05,ridge-drop-.15,rearB+.2],[sx0-.12,headR-.1,rearB+.2],.08,.08,{round:true});beam(g,M(0x5d5046,.6,.4,null),[sx0-.12,headR-.07,rearB+.2],[sx0-.12,P-.2,rearB+.2],.08,.08,{round:true})}
  }
  B(g,0x5a3020,mx,ridge+.13,(zr0+zr1)/2,.42,.1,zr1-zr0)

  // The brake-run face: the track opening, multi-pane windows either side
  // (HEYCHtg8K3o), the queue's way in at the load corner.
  // The load corner is open under the eave, posts and rails round the top
  // of the queue's stairs (HEYCHtg8K3o sd3, J1QJ0syxH4E sd3).
  const win=station.window,winAt=a1=>({a0:a1-win.w,a1,y0:deckTop+win.y0,y1:deckTop+win.y1}),rearWin=winAt(station.panels.backLoad.at.z+.11),frontWin=winAt(station.panels.frontLoad.at.z+.11)
  wall(g,false,sx0,sz0,sz1,deckTop,eave,[
   {a0:rearA,a1:rearB,y0:deckTop,y1:headR},
   {a0:sz0+.1,a1:rearWall,y0:deckTop,y1:headR},
   {...rearWin,inside:1},
   {a0:3.95,a1:5.95,y0:deckTop+1.33,y1:deckTop+2.55,win:true,stain:true}],corrM)
  // Inside, the same green sheet as the exit wall.
  for(const [a,b,hole] of [[rearWall,rearA,rearWin],[rearB,wz,{a0:3.95,a1:5.95,y0:deckTop+1.33,y1:deckTop+2.55}]])wall(g,false,sx0+.075,a,b,deckTop,headR,[hole],greenM,.03)
  // The red lintel beam right across under the eave, and the short panels of
  // rusty red rail either side where the deck meets the platform.
  B(g,steelRed,sx0-.12,headR+.17,(sz0+sz1)/2,.2,.36,sz1-sz0+.1)
  for(const [z,d] of [[rearA+.08,-1],[rearB-.08,1]]){
   const rr=M(0x8c2f22,.75,.2);for(const h of [.1,1.12])beam(g,rr,[sx0-.56,P+h-.06,z],[sx0+.02,P+h-.06,z],.07,.07);for(const x of [sx0-.56,sx0-.02])beam(g,rr,[x,P-.15,z],[x,P+1.1,z],.07,.07)
   for(let k=1;k<4;k++)beam(g,rr,[sx0-.56+k*.135,P,z],[sx0-.56+k*.135,P+1.05,z],.018,.018)
  }
  for(const z of [sz0+.1,-7.4,rearWall])B(g,fascia,sx0,(deckTop+headR)/2,z,.16,headR-deckTop,.16)
  {const rl=M(0x6b4a30,.8,.05,null);for(const h of [.5,1.02])beam(g,rl,[sx0,deckTop+h,-7.72],[sx0,deckTop+h,rearWall],.06,.08)}
  // The lift face: rusty sheet with a window by the corner post, green
  // inside (J1QJ0syxH4E, f60X7NhdKTY), the queue lanes open behind posts and
  // rails, the booth and the exit passage on the exit side.
  wall(g,false,sx1,sz0,openA,deckTop,eave,[
   {...frontWin,inside:-1},
   {a0:sz0+.15,a1:loadWall,y0:deckTop+.1,y1:head}],corrM)
  wall(g,false,sx1-.075,loadWall,openA,deckTop,head,[frontWin],greenM,.03)
  // A pale trim closes the wall at the opening; a red brace comes down on it
  // from the roof (the player's photograph).
  B(g,M(0xb9cdb4,.6,.1,null),sx1-.03,(deckTop+head)/2,openA-.02,.2,head-deckTop,.07)
  beam(g,steelRed,[sx1-.12,deckTop+2.46,-3.95],[sx1-1.05,head+.06,-3.95],.09,.06)
  // The small plate on the wall under the window; it cannot be read.
  {const o=new T.Mesh(new T.PlaneGeometry(.11,.075),new T.MeshStandardMaterial({roughness:.6,map:canvasTex(88,60,(c,w,h)=>{c.fillStyle='#e6e1d8';c.fillRect(0,0,w,h);c.fillStyle='#b3201c';c.fillRect(20,12,48,12);c.fillRect(14,34,60,12)})}));o.position.set(sx1-.092,deckTop+.94,-4.7);o.rotation.y=-pi/2;g.add(o)}
  for(const z of [loadWall-.02,-7.85])B(g,fascia,sx1,(deckTop+head)/2,z,.14,head-deckTop,.14)
  {const rl=M(0x6b4a30,.8,.05,null);for(const h of [.5,1.02])beam(g,rl,[sx1,deckTop+h,sz0+.1],[sx1,deckTop+h,loadWall],.06,.08)}
  wall(g,false,line,openA,sz1,head+.2,eave)
  // Under the deck it is open but for a skirt of boards and some weathered
  // sheets beside the channel (f60X7NhdKTY).
  for(const [a,b] of [[sz0,-pitLow],[pitLow,sz1]])wall(g,false,sx1,a,b,deckTop-.62,deckTop,[],wood)
  wall(g,false,sx0,-2.9,-pitLow-.1,1.2,deckTop-.4,[],corrM);wall(g,false,sx1,-pitWall-.6,-pitLow,channel-.3,deckTop-.6,[],wood);wall(g,false,sx1,pitLow,pitWall+.6,channel-.3,deckTop-.6,[],wood)
  for(const [a,b] of [[sz0,-pit],[pit,sz1]])B(g,steelRed,sx0-.02,deckTop-.24,(a+b)/2,.2,.3,b-a)
  // The load side's outer wall: boards to rail height, open above to the
  // header, the gable over it.
  wall(g,true,sz0,sx0,sx1,deckTop-.9,eave,[{a0:sx0+.25,a1:sx1-.25,y0:deckTop+1.05,y1:deckTop+2.4}])
  for(let x=sx0+2.4;x<sx1-1;x+=2.4)B(g,fascia,x,deckTop+1.72,sz0,.14,1.36,.14)
  gable(g,wood,sz0,sx0,sx1,eave,ridge)
  // The exit wall is the maintenance bay's own (the player): green corrugated
  // back from the red column at the lift end, bare rusty sheet ahead of it,
  // running on behind the booth and along the steps; two red braces come down
  // it to a channel by the big black pipe (WCkLjKc522o, the player's pictures).
  wall(g,true,sz1,bay.x0,bay.x1,deckTop-2.1,bay.eave,[],corrM,.16)
  gable(g,wood,sz1,sx0,sx1,eave,ridge)
  wall(g,true,wz,sx0+.06,3.4,deckTop,eave,[],greenM,.02);gable(g,greenM,wz-.045,sx0,sx1,eave,ridge)
  wall(g,true,wz,3.4,bay.x1,deckTop-.3,bay.eave,[],rustM,.02);wall(g,true,sz1,bay.x1,bay.x1+.95,deckTop-2.1,bay.eave,[],rustM,.12)
  beam(g,steelRed,[3.25,deckTop+3.05,wz-.06],[.62,deckTop+.14,wz-.06],.12,.08)
  beam(g,steelRed,[-2.95,deckTop+3.05,wz-.06],[-.05,deckTop+.14,wz-.06],.12,.08)
  B(g,steelRed,.29,deckTop+.08,wz-.05,1,.14,.1)
  // The yellow hazard-striped sign on it past the booth, seen through the
  // booth's glass (WCkLjKc522o); its wording from fUb_ZEUoEv4.
  {
   const cond=canvasTex(520,370,(c,w,h)=>{
    c.fillStyle='#d9b32c';c.fillRect(0,0,w,h);c.strokeStyle=c.fillStyle='#241d0a';c.lineWidth=5;c.strokeRect(17,17,w-34,h-34)
    c.save();c.beginPath();c.rect(17,17,w-34,62);c.clip()
    for(let x=-30;x<w;x+=40){c.beginPath();c.moveTo(x,79);c.lineTo(x+21,79);c.lineTo(x+53,17);c.lineTo(x+32,17);c.fill()}
    c.restore();for(const y of [79,248])c.fillRect(17,y-2,w-34,5)
    c.textAlign='center';c.textBaseline='middle'
    for(const [t,size,y,wide] of [['THIS PROPERTY IS',46,112,360],['CONDEMNED',92,188,456],['BY THE AUTHORITY OF THE',32,281,440],['POLICE DEPARTMENT',36,323,440]]){c.font='bold '+size+'px Arial';c.fillText(t,w/2,y,wide)}
   })
   const pm=new T.Mesh(new T.PlaneGeometry(.96,.68),new T.MeshStandardMaterial({map:cond,roughness:.6}));pm.position.set(9.5,deckTop+1.15,sz1-.066);pm.rotation.y=pi;g.add(pm)
  }
  // Two white dome cameras under the rear beam (both videos).
  {
   const white=M(0xe8e8e4,.4,.05,null),smoke=new T.MeshStandardMaterial({color:0x15161a,roughness:.08,metalness:.3})
   for(const z of [-2.14,1.2]){
    const c=new T.Mesh(new T.CylinderGeometry(.07,.075,.07,20),white);c.position.set(sx0-.2,headR-.1,z);g.add(c)
    const d=new T.Mesh(new T.SphereGeometry(.058,18,10,0,pi*2,pi/2,pi/2),smoke);d.position.set(sx0-.2,headR-.133,z);g.add(d)
    beam(g,white,[sx0-.2,headR-.07,z],[sx0-.2,headR+.02,z],.03,.03,{round:true})
   }
  }
 }
 const fans=[]
 {
  // Lights, where the player's front-row video shows them: three rows of
  // caged pendants, a string of LED spots along the load side facing the
  // brake run with three more beside it, dark three-blade fans, white
  // ceiling domes and the lit exit signs.
  // (Heights from the lift face's beam down.)
  const g=stationGroup,U=head-2.64,deckTop=U
  const bulbM=new T.MeshStandardMaterial({color:0xffe2a8,emissive:0xffa940,emissiveIntensity:2.2,roughness:.3})
  const cage=M(0x1c1c1c,.5,.6,null)
  // Shallow dish shades, dark outside and lit warm underneath (the videos).
  const shadeM=M(0x2a2c2a,.45,.5,null),dishIn=new T.MeshStandardMaterial({color:0xf0dcb8,emissive:0xffb45a,emissiveIntensity:.55,roughness:.5,side:T.BackSide})
  const dish=new T.LatheGeometry([[.02,.13],[.05,.12],[.07,.075],[.16,.055],[.23,.01],[.245,-.012]].map(([a,b])=>new T.Vector2(a,b)).reverse(),28)
  for(const x of [sx0+1.8,sx0+4.1,sx0+6.3])for(const z of [-5.6,-3.1,-1,2.05,4.5]){
   const top=eave+(ridge-eave)*(1-Math.abs(x-mx)/half)
   beam(g,cage,[x,top,z],[x,deckTop+2.44,z],.012,.012)
   const b=new T.Mesh(new T.SphereGeometry(.06,10,8),bulbM);b.position.set(x,deckTop+2.32,z);b.scale.y=1.4;g.add(b)
   const sh=new T.Mesh(dish,shadeM);sh.position.set(x,deckTop+2.35,z);g.add(sh);const under=new T.Mesh(dish,dishIn);under.position.set(x,deckTop+2.344,z);g.add(under)
  }
  // An LED spot: a round of orange-red diodes in a short black can.
  const ledTex=canvasTex(128,128,(c,w,h)=>{
   c.fillStyle='#160504';c.fillRect(0,0,w,h)
   for(const [n,r] of [[1,0],[6,21],[12,42]])for(let k=0;k<n;k++){const a=k/n*pi*2,x=w/2+Math.cos(a)*r,y=h/2+Math.sin(a)*r,q=c.createRadialGradient(x,y,0,x,y,11);q.addColorStop(0,'#fff0d0');q.addColorStop(.35,'#ff7a30');q.addColorStop(1,'#a0100400');c.fillStyle=q;c.beginPath();c.arc(x,y,11,0,pi*2);c.fill()}
  })
  const spotM=new T.MeshStandardMaterial({map:ledTex,emissive:0xffffff,emissiveMap:ledTex,emissiveIntensity:2.4,roughness:.4})
  const canG=new T.CylinderGeometry(.095,.08,.16,18).rotateZ(pi/2),discG=new T.CircleGeometry(.085,20).rotateY(-pi/2)
  for(const [i,[dx,z]] of [[2.9,-3.45],[3.4,-3.35],[4.3,-3.2],[4.85,-3.15],[5.35,-3.1],[5.8,-3.05],[6.75,-2.98],[7.3,-2.98],[7.5,-4.3],[9.1,-6.6],[7.1,2.95]].entries()){
   const s=new T.Group();s.position.set(sx0+dx*.81,U+2.46,z);s.rotation.set(0,[.1,-.5,1.1,.3,-.2,.15,1.2,.4,0,.2,-.1][i],.3,'YXZ');g.add(s)
   const can=new T.Mesh(canG,cage);s.add(can);const d=new T.Mesh(discG,spotM);d.position.x=-.082;s.add(d)
   for(const e of [-1,1])beam(s,cage,[0,0,e*.1],[0,.17,e*.1],.012,.02);beam(s,cage,[0,.17,-.1],[0,.17,.1],.02,.012)
   beam(g,cage,[sx0+dx*.81,U+2.6,z],[sx0+dx*.81,U+2.8,z],.02,.02)
  }
  beam(g,cage,[sx0+2.1,U+2.79,-3.45],[sx0+6.15,U+2.79,-2.96],.05,.05,{round:true})
  const domeW=M(0xd9dad6,.5,.05,null)
  for(const [dx,z] of [[3.3,3.5],[3.4,-5]]){const o=new T.Mesh(new T.CylinderGeometry(.13,.1,.07,24),domeW);o.position.set(sx0+dx,U+2.32,z);g.add(o);beam(g,cage,[sx0+dx,U+2.35,z],[sx0+dx,U+2.8,z],.02,.02)}
  // Lit exit signs, one to the way out and one to the entry stairs.
  const exTex=canvasTex(256,150,(c,w,h)=>{c.fillStyle='#f3f1ec';c.fillRect(0,0,w,h);c.fillStyle='#d8261c';c.font='bold 96px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('EXIT',w/2,h/2+5)}),exM=new T.MeshStandardMaterial({map:exTex,emissive:0xffffff,emissiveMap:exTex,emissiveIntensity:.8})
  for(const [x,z] of [[.8,4.8],[sx1-.3,-6.4]]){const o=new T.Mesh(new T.BoxGeometry(.05,.2,.34),[exM,exM,domeW,domeW,domeW,domeW]);o.position.set(x,U+2.36,z);g.add(o);beam(g,cage,[x,U+2.46,z],[x,U+2.85,z],.02,.02)}
  for(const [x,z] of [[sx0+2.5,-2.1],[sx0+4.6,-1.8],[sx0+3.5,3.2]]){
   const fan=new T.Group();fan.position.set(x,U+2.62,z);g.add(fan)
   beam(fan,cage,[0,.5,0],[0,0,0],.04,.04)
   const hub=new T.Mesh(new T.CylinderGeometry(.12,.12,.16,12),cage);fan.add(hub)
   const blades=new T.Group();fan.add(blades)
   for(let k=0;k<3;k++){const b=new T.Mesh(box,M(0x1e1c1b,.6,.2,null));b.scale.set(.62,.012,.16);b.position.set(Math.cos(k/3*pi*2)*.37,-.04,Math.sin(k/3*pi*2)*.37);b.rotation.set(.16,-k/3*pi*2,0,'YXZ');blades.add(b)}
   blades.userData.keep=true;fans.push(blades)
  }
  for(const x of [sx0+2.4,sx1-2.2])for(const z of [-3.6,3.2]){const lamp=new T.PointLight(0xffc887,4.5,8,1.6);lamp.position.set(x,deckTop+2.1,z);g.add(lamp);washLights.push(lamp)}
 }

 // ---- Corrals and gates (load side), dark red pipe rails, and the last
 // of the queue behind them in three lanes.
 const gates=[]
 {
  const g=new T.Group();stationGroup.add(g)
  // Square-tube panels with upright pickets, the red paint chipped to grey
  // and primer (both videos).
  const chipTex=canvasTex(256,256,(c,w,h)=>{
   c.fillStyle='#6d2620';c.fillRect(0,0,w,h)
   for(let i=0;i<900;i++){const v=rnd();c.fillStyle=v<.5?`rgba(58,24,20,${.2+rnd()*.4})`:v<.8?`rgba(142,64,52,${.1+rnd()*.25})`:`rgba(168,146,136,${.12+rnd()*.3})`;c.beginPath();c.ellipse(rnd()*w,rnd()*h,.6+rnd()*rnd()*4,.6+rnd()*rnd()*6,rnd()*3,0,pi*2);c.fill()}
  },true)
  const rail=worldMapped(new T.MeshStandardMaterial({map:chipTex,roughness:.6,metalness:.2,envMapIntensity:.55}),.7)
  const pipe=(a,b,r=.024)=>beam(g,rail,a,b,r*2,r*2)
  // A fat round top rail between posts with rounded heads (f60X7NhdKTY).
  const knob=new T.SphereGeometry(.04,12,8)
  const fence=(x0,z0,x1,z1,step=1.3)=>{
   const at=(f,h)=>[x0+(x1-x0)*f,P+h,z0+(z1-z0)*f],l=Math.hypot(x1-x0,z1-z0)
   beam(g,rail,at(0,1.04),at(1,1.04),.066,.066,{round:true});pipe(at(0,.12),at(1,.12),.022)
   const n=Math.max(1,Math.round(l/step)),m=Math.round(l/.125)
   for(let i=0;i<=n;i++){beam(g,rail,at(i/n,0),at(i/n,1.07),.08,.08,{round:true});const o=new T.Mesh(knob,rail);o.position.set(...at(i/n,1.07));o.scale.y=.5;g.add(o)}
   for(let i=1;i<m;i++)pipe(at(i/m,.12),at(i/m,1.04),.0095)
  }
  // The black plate on each gate's queue side with a yellow label, black
  // bars and a grey field; its words cannot be read.
  const label=canvasTex(180,360,(c,w,h)=>{
   c.fillStyle='#e2c21a';c.fillRect(0,0,w,h);c.fillStyle='#17150e'
   for(const y of [18,h-74])for(let k=0;k<6;k++){c.save();c.translate(20+k*25,y);c.transform(1,0,-.25,1,0,0);c.fillRect(8,0,9,56);c.restore()}
   c.fillStyle='#8c8f8d';c.fillRect(16,92,w-32,h-184);c.strokeStyle='#17150e';c.lineWidth=7;c.strokeRect(16,92,w-32,h-184)
   c.fillStyle='#17150e';for(let k=0;k<7;k++)c.fillRect(32,116+k*21,(k%3===2?.55:1)*(w-64),7)
  }),labelM=new T.MeshStandardMaterial({map:label,roughness:.55}),plateM=M(0x25282b,.55,.35,null)
  const y=P
  for(let r=0;r<CARS;r++){
   const x=station.gate(r),half=station.gateW/2
   // One divider to a row, back from its gate's hinge post (f60X7NhdKTY).
   fence(x-half,station.gateZ-.05,x-half,station.cornerZ,1.25)
   // Gate: a pipe-frame leaf hinged on the far post, opening toward the train.
   const gate=new T.Group();gate.position.set(x-half,y,station.gateZ);g.add(gate)
   const leaf=(a,b,w=.042)=>{const o=beam(gate,rail,a,b,w,w);o.userData.keep=true}
   leaf([0,.12,0],[half*2-.04,.12,0]);leaf([0,1.0,0],[half*2-.04,1.0,0]);leaf([0,.12,0],[0,1.0,0]);leaf([half*2-.04,.12,0],[half*2-.04,1.0,0])
   for(let k=1;k<7;k++)leaf([k*.117,.12,0],[k*.117,1.0,0],.019)
   B(gate,plateM,half-.02,.62,-.03,.35,.7,.015).userData.keep=true;{const o=new T.Mesh(new T.PlaneGeometry(.28,.58),labelM);o.position.set(half-.02,.62,-.0385);o.rotation.y=pi;gate.add(o)}
   gates.push(gate)
   // Air gate: a pneumatic rotary actuator on the hinge post, its air line
   // down the post.
   beam(g,M(0x9a9da0,.4,.6,null),[x-half,P+1.05,station.gateZ],[x-half,P+1.24,station.gateZ],.075,.075,{round:true})
   B(g,0x1a1a1a,x-half,P+1.255,station.gateZ,.09,.02,.09)
   beam(g,M(0x1f3f8a,.6,.1,null),[x-half+.05,P+1.12,station.gateZ+.03],[x-half+.05,P,station.gateZ+.03],.012,.012,{round:true})
  }
  // The fence along the platform between corrals.
  const xs=[...Array(CARS).keys()].map(r=>station.gate(r)).sort((a,b)=>a-b)
  // Past the front row's gate its queue's fence runs straight back (the
  // player's photograph), as the divider behind the rear row's gate does.
  // That leaves the attendants an alcove at either end, open across a red
  // line, a rubber mat in it.
  const hw=station.gateW/2,endX=xs[CARS-1]+hw
  xs.slice(0,-1).forEach((x,i)=>fence(x+hw,station.gateZ,xs[i+1]-hw,station.gateZ,1))
  fence(endX,station.gateZ,endX,station.cornerZ,1.25)
  {
   const lineM=M(0xb8262a,.75,0,null),yellow=M(0xd9a520,.75,0,null),mat=M(0x1c1d1e,.95,0,null)
   const line=(m,xa,za,xb,zb,w)=>{B(g,m,(xa+xb)/2,P+.004,(za+zb)/2,Math.hypot(xb-xa,zb-za),.004,w,{shadow:false}).rotation.y=-Math.atan2(zb-za,xb-xa)}
   line(lineM,endX+.05,station.gateZ+.02,sx1-.1,openA-.03,.05);line(lineM,xs[0]-hw-.05,station.gateZ+.02,sx0+.3,rearA-.2,.05)
   line(yellow,xs[0]-hw+.05,station.waitZ,endX-.05,station.waitZ,.06)
   for(const [x,z,a] of [[3.53,-4.42,.1],[-2.58,-4.12,-.06]])B(g,mat,x,P+.007,z,.74,.012,.78,{shadow:false}).rotation.y=a
  }
  // The walkway behind the corrals and the two queue lanes: the head is at
  // the rear end of the inner lane.
  const [l0,l1]=station.lanes,[qr,qf]=station.laneX
  fence(qr+.5,(station.walkZ+l0)/2,sx1-.15,(station.walkZ+l0)/2)
  fence(sx0+.15,(l0+l1)/2,qf-.45,(l0+l1)/2)
  for(let k=0;k<CARS;k++){const a=xs[k]+hw,b=k<CARS-1?xs[k+1]-hw:sx1-.15;fence(a,station.cornerZ,b,station.cornerZ,1.2)}
  fence(sx0+.15,station.cornerZ,xs[0]-hw,station.cornerZ,1.2)
  batch(g)
 }

 // ---- Exit side (both videos, f60X7NhdKTY): low cubbies of rusty brown
 // steel, two bays by four, standing on the platform; a dark red picket
 // fence close behind them with the gate and its EXIT placard; the walk out
 // behind it; on the green wall the arrow sign, a shelf of foundry props, a
 // DANGER cabinet, a fire alarm and a big black pipe.
 const cubbySlots=[]
 const exitGates=station.exitGates.map(q=>({...q,g:new T.Group(),open:0}))
 {
  const g=new T.Group();stationGroup.add(g)
  const rustSteel=worldMapped(new T.MeshStandardMaterial({map:canvasTex(256,256,(c,w,h)=>{
   // Painted brown sheet gone olive, with soft clouds of rust, a few runs
   // and fine specks (the player's close pictures).
   c.fillStyle='#50483a';c.fillRect(0,0,w,h)
   const cloud=(x,y,r,q,a)=>{for(const u of [-w,0,w])for(const v of [-h,0,h]){const s=c.createRadialGradient(x+u,y+v,0,x+u,y+v,r);s.addColorStop(0,`rgba(${q},${a})`);s.addColorStop(1,`rgba(${q},0)`);c.fillStyle=s;c.fillRect(x+u-r,y+v-r,2*r,2*r)}}
   for(let i=0;i<34;i++){const v=rnd();cloud(rnd()*w,rnd()*h,24+rnd()*60,v<.4?'104,64,40':v<.7?'92,86,66':'58,46,34',.12+rnd()*.2)}
   for(let i=0;i<26;i++)cloud(rnd()*w,rnd()*h,3+rnd()*8,'138,78,42',.1+rnd()*.2)
   for(let i=0;i<240;i++){c.fillStyle=rnd()<.5?'rgba(34,28,20,.16)':'rgba(150,120,84,.14)';c.fillRect(rnd()*w,rnd()*h,1+rnd()*1.5,1+rnd()*1.5)}
  },true),roughness:.7,metalness:.25}),1.1),rim=M(0x6e4936,.7,.2)
  const h=1.25
  station.cubbies.forEach(({x0,x1,z,d},row)=>{
   const w=x1-x0,mx=(x0+x1)/2,zc=z+d/2
   B(g,rustSteel,mx,P+h/2,z+d-.01,w,h,.02);for(const x of [x0,x1])B(g,rustSteel,x+(x===x0?.01:-.01),P+h/2,zc,.02,h,d)
   for(const x of [mx])B(g,rustSteel,x,P+h/2,zc,.012,h,d-.02)
   for(let k=0;k<=4;k++){B(g,rustSteel,mx,P+.03+k*(h-.04)/4,zc,w,.014,d-.01);B(g,rim,mx,P+.03+k*(h-.04)/4,z,w,.05,.035)}
   for(const x of [x0+.02,mx,x1-.02])B(g,rim,x,P+h/2,z,.045,h,.036)
   for(let r=3;r>=0;r--)for(let c=0;c<2;c++)cubbySlots.push({row,x:x0+(c+.5)*w/2,y:P+.045+r*(h-.04)/4,z:zc-.03})
  })
  // The fence behind them, the same panels as the corrals, back at an angle
  // to the opening's post at the rear.
  const red=M(0x673029,.65,.2,null),pipe=(a,b,r=.024)=>beam(g,red,a,b,r*2,r*2)
  const fence=(xa,za,xb,zb,step=1.3)=>{
   const at=(f,y)=>[xa+(xb-xa)*f,P+y,za+(zb-za)*f],l=Math.hypot(xb-xa,zb-za),n=Math.max(1,Math.round(l/step)),m=Math.round(l/.125)
   for(const y of [.12,1.04])pipe(at(0,y),at(1,y),.022);for(let i=0;i<=n;i++)pipe(at(i/n,0),at(i/n,1.1),.028);for(let i=1;i<m;i++)pipe(at(i/m,.12),at(i/m,1.04),.0095)
  }
  const fz=station.fenceZ,[g1,g2]=station.exitGates,j=station.jog,side=(q,k)=>q.x+k*q.w/2
  // From the rear wall behind the cubbies and between the gates, then back
  // and across to the booth's back corner.
  fence(sx0+.1,fz,side(g2,-1),fz);fence(side(g2,1),fz,side(g1,-1),fz);fence(side(g1,1),fz,j.x,fz);fence(j.x,fz,j.x,j.z);fence(j.x,j.z,booth.x0-.09,j.z)
  // Red lines on the floor from the column to the first cubby, in dashes, and
  // from the last one to the opening's post.
  {
   const lineM=M(0xc2262c,.7,0,null),line=(xa,za,xb,zb,f0=0,f1=1)=>{const o=B(g,lineM,xa+(xb-xa)*(f0+f1)/2,P+.004,za+(zb-za)*(f0+f1)/2,Math.hypot(xb-xa,zb-za)*(f1-f0),.004,.055,{shadow:false});o.rotation.y=-Math.atan2(zb-za,xb-xa)}
   for(const [f0,f1] of [[.02,.2],[.32,.42],[.5,.56],[.66,.98]])line(station.line-.12,3.95,1.9,3.98,f0,f1)
   line(-2.3,4.14,sx0+.3,4.14)
  }
  // The shelf of props in two lengths either side of the pipe.
  const shelfM=M(0x2a2522,.7,.3,null),y=P+2,sa=.8,sb=-.88
  for(const [a,b] of [[sa,sb],[-1.2,-1.84]]){B(g,shelfM,(a+b)/2,y,wz-.17,a-b,.045,.32);for(const x of [a-.1,(a+b)/2,b+.1])beam(g,shelfM,[x,y-.02,wz-.31],[x,y-.26,wz-.03],.03,.03)}
  const brass=M(0x7d6130,.45,.6,null),iron=M(0x24211f,.6,.5,null),crate=M(0x5b4128,.85,.05,null),pipeM=M(0x2c3034,.42,.65,null)
  B(g,iron,sa-.52,y+.1,wz-.17,.34,.16,.2);B(g,crate,-.7,y+.2,wz-.17,.32,.36,.24);B(g,iron,-1.52,y+.09,wz-.17,.5,.14,.22)
  for(const [dx,r,m] of [[.86,.14,brass],[1.08,.11,iron],[1.28,.12,brass]]){const o=new T.Mesh(new T.SphereGeometry(r,16,8,0,pi*2,0,pi/2),m);o.scale.y=.75;o.position.set(sa-dx,y+.02,wz-.17);g.add(o)}
  // The pipe: down from the roof, across through a valve, down to the floor.
  {
   const z=wz-.2,x0=.14,x1=-1.04,h1=P+1.2,r=.095,tube=(a,b,q=r)=>beam(g,pipeM,a,b,q*2,q*2,{round:true})
   tube([x1,P+3.9,z],[x1,h1,z]);tube([x1,h1,z],[x0,h1,z]);tube([x0,h1,z],[x0,P,z])
   for(const x of [x0,x1]){const o=new T.Mesh(new T.SphereGeometry(r*1.12,18,12),pipeM);o.position.set(x,h1,z);o.castShadow=true;g.add(o)}
   for(const [a,b] of [[[x0,P,z],[x0,P+.05,z]],[[x0,P+.74,z],[x0,P+.8,z]],[[x1,h1+.22,z],[x1,h1+.27,z]],[[x1,P+2.1,z],[x1,P+2.15,z]],[[-.1,h1,z],[-.05,h1,z]],[[-.29,h1,z],[-.24,h1,z]],[[-.69,h1,z],[-.64,h1,z]],[[-.88,h1,z],[-.83,h1,z]]])tube(a,b,r*1.45)
   const v=new T.Mesh(new T.SphereGeometry(.15,18,12),pipeM);v.position.set(-.47,h1,z);v.scale.x=1.1;g.add(v);tube([-.47,h1,z],[-.47,h1+.24,z],.035)
   const w=new T.Mesh(new T.TorusGeometry(.12,.013,8,24).rotateX(pi/2),pipeM);w.position.set(-.47,h1+.25,z);g.add(w);for(const k of [0,1])beam(g,pipeM,[-.47-.12*(1-k),h1+.25,z-.12*k],[-.47+.12*(1-k),h1+.25,z+.12*k],.016,.016)
  }
  // Along the wall: the trash can, the crate of McTavish Steel, the hose in
  // the rear corner with its valve and sign.
  {
   const can=M(0x25282c,.55,.05,null),bx=-1.6,bz=wz-.34
   B(g,can,bx,P+.03,bz,.62,.06,.6);B(g,can,bx,P+.48,bz,.54,.86,.52);B(g,can,bx,P+1.13,bz,.56,.08,.54);for(const k of [-1,1])B(g,can,bx+k*.255,P+1,bz,.03,.2,.5);B(g,can,bx,P+1,bz+.24,.5,.2,.03);B(g,M(0x0b0c0d,.9,0,null),bx,P+.93,bz,.48,.02,.46,{shadow:false})
   const crateTex=canvasTex(512,220,(c,w,h)=>{
    c.fillStyle='#4b4a46';c.fillRect(0,0,w,h);for(let i=0;i<240;i++){c.fillStyle=`rgba(${rnd()<.5?'24,23,21':'120,116,104'},${.05+rnd()*.14})`;c.fillRect(rnd()*w,rnd()*h,20+rnd()*120,1+rnd()*2)}
    c.fillStyle='#232220';for(const y of [0,74,148,h-3])c.fillRect(0,y,w,3);c.lineWidth=5;c.strokeStyle='#1d1c1a';c.beginPath();c.arc(118,h/2,62,0,pi*2);c.stroke()
    c.fillStyle='#1b1a18';c.textAlign='center';c.textBaseline='middle';c.font='bold 96px Georgia';c.fillText('M',118,h/2+4);c.font='bold 52px Georgia';c.fillText('McTAVISH',340,h/2-26,280);c.fillText('STEEL',340,h/2+34,190)
   }),cm=M(0x4b4a46,.85,.05,null),o=new T.Mesh(new T.BoxGeometry(1,.4,.42),[cm,cm,cm,cm,cm,new T.MeshStandardMaterial({map:crateTex,roughness:.85})])
   o.position.set(-2.68,P+.2,wz-.25);o.castShadow=o.receiveShadow=true;g.add(o);for(const x of [-3.01,-2.68,-2.35])B(g,iron,x,P+.41,wz-.25,.05,.02,.42)
   const hose=M(0x1f7a55,.5,.05,null);for(let k=0;k<6;k++){const t=new T.Mesh(new T.TorusGeometry(.2+.018*(k%3),.0125,8,30).rotateY(pi/2),hose);t.position.set(sx0+.12+k*.017,P+.86+(k%2)*.02,6.3+(k%3)*.012);t.scale.y=1.18;g.add(t)}
   B(g,iron,sx0+.14,P+1.1,6.3,.14,.04,.1);beam(g,hose,[sx0+.14,P+.62,6.08],[sx0+.3,P+.02,5.9],.026,.026,{round:true})
   beam(g,M(0x8c2a20,.6,.2,null),[-2.08,P+1.24,wz-.05],[-2.08,P,wz-.05],.04,.04,{round:true});B(g,M(0xb3121a,.4,.2,null),-2.08,P+1.26,wz-.09,.07,.05,.07);B(g,0xf1efe8,-2.08,P+1.42,wz-.02,.17,.12,.01)
  }
  batch(g)
  // The arrow sign: outlined letters on old cream paint, the point toward
  // the way out at the lift end.
  const exitTex=canvasTex(1024,216,(c,w,h)=>{
   c.clearRect(0,0,w,h);const body=()=>{c.beginPath();c.moveTo(14,h/2);c.lineTo(120,12);c.lineTo(w-14,12);c.lineTo(w-14,h-12);c.lineTo(120,h-12);c.closePath()}
   body();c.fillStyle='#cdb67c';c.fill();c.lineWidth=16;c.strokeStyle='#5a4424';c.stroke()
   c.save();body();c.clip();for(let i=0;i<260;i++){c.fillStyle=`rgba(90,64,30,${.05+rnd()*.16})`;c.beginPath();c.ellipse(rnd()*w,rnd()*h,3+rnd()*30,2+rnd()*9,rnd()*3,0,pi*2);c.fill()}c.restore()
   c.font='bold 168px Arial';c.textAlign='center';c.textBaseline='middle';c.lineWidth=20;c.strokeStyle='#4a3216';c.strokeText('EXIT',w/2+20,h/2+8);c.fillStyle='#e8b52c';c.fillText('EXIT',w/2+20,h/2+8)
   c.fillStyle='#e8b52c';c.strokeStyle='#4a3216';c.lineWidth=8;c.fillRect(w-112,34,58,h-68);c.strokeRect(w-112,34,58,h-68)
   c.beginPath();c.moveTo(52,h/2);c.lineTo(136,52);c.lineTo(136,h-52);c.closePath();c.fill();c.stroke()
  })
  const sign=new T.Mesh(new T.PlaneGeometry(1.65,.4),new T.MeshStandardMaterial({map:exitTex,transparent:true,alphaTest:.4,roughness:.7}))
  sign.position.set(1.94,P+2.55,wz-.13);sign.rotation.set(0,pi,.05);g.add(sign)
  B(g,M(0xb3121a,.4,.2,null),1,P+2.2,wz-.05,.12,.16,.06)
  const danger=canvasTex(512,150,(c,w,h)=>{c.fillStyle='#efece6';c.fillRect(0,0,w,h);c.strokeStyle='#a52226';c.lineWidth=12;c.strokeRect(6,6,w-12,h-12);c.fillStyle='#a52226';c.font='bold 92px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('DANGER',w/2,h/2+5,w-50)})
  // On a weathered grey cabinet with a switch on its door.
  B(g,M(0x9a9c93,.7,.2,null),-2.54,P+1.62,wz-.11,.68,.94,.2);B(g,0x3a3c3b,-2.66,P+1.46,wz-.225,.13,.2,.03);B(g,0x8b8d86,-2.54,P+1.62,wz-.2135,.62,.88,.004)
  for(const x of [-2.36,-2.72])beam(g,M(0x8f9496,.45,.6,null),[x,P+2.08,wz-.09],[x,P+3.4,wz-.09],.04,.04,{round:true})
  const dm=new T.Mesh(new T.PlaneGeometry(.56,.165),new T.MeshStandardMaterial({map:danger,roughness:.6}));dm.position.set(-2.54,P+1.94,wz-.218);dm.rotation.y=pi;g.add(dm)
  // The gate: a pipe leaf with a small black EXIT placard, swung open into
  // the walk behind while guests are leaving.
  const rail=M(0x673029,.65,.2,null)
  for(const {x:gx,w:gw,g:exitGate} of exitGates){
  const leaf=(a,b,r=.042)=>beam(exitGate,rail,a,b,r,r)
  exitGate.position.set(gx-gw/2+.05,P,fz);g.add(exitGate)
  leaf([0,.12,0],[gw-.1,.12,0]);leaf([0,1.04,0],[gw-.1,1.04,0]);leaf([0,.12,0],[0,1.04,0]);leaf([gw-.1,.12,0],[gw-.1,1.04,0])
  for(let k=1;k<8;k++)leaf([k*(gw-.1)/8,.12,0],[k*(gw-.1)/8,1.04,0],.019)
  }
  const plate=canvasTex(256,96,(c,w,h)=>{c.fillStyle='#151515';c.fillRect(0,0,w,h);c.strokeStyle='#ddd';c.lineWidth=5;c.strokeRect(5,5,w-10,h-10);c.fillStyle='#f2f2f2';c.font='bold 62px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('EXIT',w/2,h/2+3)})
  const plateM=new T.MeshStandardMaterial({map:plate,roughness:.5});for(const {w:gw,g:exitGate} of exitGates){const pm=new T.Mesh(new T.PlaneGeometry(.36,.14),plateM);pm.position.set((gw-.1)/2,.86,-.03);pm.rotation.y=pi;exitGate.add(pm)}
 }

 // ---- The booth, in front of the exit platform beside the lift entrance:
 // pale green corrugated steel below and above a tall clear window, a light
 // metal sill ledge and a silver strip at the window head, one thin black
 // joint in the glass and a single pane round the corner facing the lift,
 // caged amber lanterns under the sill and a yellow CONDEMNED sign low in
 // the glass (the player, the player's front-row photo and videos); the
 // grey framed glass door at the track end of the platform side
 // (R41mXtTJV4E). The big window faces the lift track, its glass straight
 // up and down (the player). The console stands under that window (the
 // player), so the operator faces the track and the lift and turns to see
 // the platform through the door.
 const panel=makePanel()
 let cctv
 {
  const g=new T.Group();stationGroup.add(g)
  const {x0,x1,z0,z1}=booth,h=2.55
  const glass=new T.MeshStandardMaterial({color:0x7f949a,roughness:.06,metalness:.1,transparent:true,opacity:.1,depthWrite:false})
  const pane=(x,z,w,d,y0,y1)=>{const o=new T.Mesh(new T.BoxGeometry(w,y1-y0,d),glass);o.position.set(x,(y0+y1)/2,z);g.add(o)}
  const {z0:dz0,z1:dz1}=booth.door
  // Paler than the shed's walls: weathered mint, streaked with rust.
  const mint=canvasTex(256,256,(c,w,h)=>{
   for(let x=0;x<w;x++){const k=.5+.5*Math.sin(x/w*pi*2*10),v=k*62;c.fillStyle=`rgb(${100+v|0},${134+v|0},${104+v|0})`;c.fillRect(x,0,1,h)}
   for(let i=0;i<260;i++){c.fillStyle=`rgba(112,84,52,${.04+rnd()*.09})`;c.fillRect(rnd()*w,rnd()*h,1+rnd()*3,8+rnd()*50)}
  },true)
  const winTop=2.3
  const clad=worldMapped(new T.MeshStandardMaterial({map:mint,roughness:.6,metalness:.1}),.95)
  const silver=M(0xc9ccca,.4,.55,null),brown=M(0x4a2f22,.75,.1,null)
  // Glass all round over a sill (the player; WCkLjKc522o 115 to 121 s). On
  // the station side it goes on round both corners and up to the frame of the
  // door, which is as high as the glass (the player; f60X7NhdKTY).
  const y0=P+1,y1=P+winTop,side=[[z0,dz0],[dz1,z1]],joint=(x0+x1)/2
  wall(g,false,x0,z0+.06,z1-.06,P,P+h,[{a0:z0+.06,a1:dz0,y0,y1},{a0:dz0,a1:dz1,y0:P,y1},{a0:dz1,a1:z1-.06,y0,y1}],clad)
  // The track window is two panes with one thin black joint between them. At
  // every corner the panes meet edge to edge with no post, and the lift side
  // is a single one (the player; fUb_ZEUoEv4 and WCkLjKc522o).
  for(const z of [z0,z1])wall(g,true,z,x0-.06,x1+.06,P,P+h,[{a0:x0-.06,a1:x1+.06,y0,y1}],clad)
  wall(g,false,x1,z0+.06,z1-.06,P,P+h,[{a0:z0+.06,a1:z1-.06,y0,y1}],clad)
  {
   for(const [a,b] of side)pane(x0,(a+b)/2,.014,b-a-.007,y0,y1)
   pane((x0+joint)/2,z0,joint-x0,.014,y0,y1);pane((joint+x1)/2,z0,x1-joint,.014,y0,y1)
   pane(x1,(z0+z1)/2,.014,z1-z0-.014,y0,y1);pane((x0+x1)/2,z1,x1-x0,.014,y0,y1)
   const black=M(0x0c0d0e,.55,0,null),up=(x,z,w,d)=>B(g,black,x,(y0+y1)/2,z,w,winTop-1,d)
   up(joint,z0,.022,.026)
   // Black beads round the glass under a silver strip at its head, and the
   // two-step sill ledge; all of it runs round the corners.
   for(const [z,k] of [[z0,-1],[z1,1]]){
    up(x1+.001,z+k*.001,.016,.016);up(x0-.001,z+k*.001,.016,.016)
    for(const y of [y1-.007,y0+.007])B(g,black,(x0+x1)/2,y,z,x1-x0,.014,.03)
    B(g,silver,(x0+x1)/2,y1+.02,z+k*.04,x1-x0+.22,.06,.14)
    B(g,silver,(x0+x1)/2,P+.965,z+k*.07,x1-x0+.28,.07,.24);B(g,silver,(x0+x1)/2,P+.915,z+k*.055,x1-x0+.23,.04,.19)
   }
   // On the station side the strip runs on over the door, the ledge up to it.
   B(g,silver,x0-.05,y1+.02,(z0+z1)/2,.12,.06,z1-z0-.06)
   side.forEach(([a,b],i)=>{
    const [c,d]=i?[a,b-.05]:[a+.05,b]
    for(const y of [y1-.007,y0+.007])B(g,black,x0,y,(a+b)/2,.03,.014,b-a)
    B(g,silver,x0-.05,P+.965,(c+d)/2,.18,.07,d-c);B(g,silver,x0-.04,P+.915,(c+d)/2,.15,.04,d-c)
   })
   for(const y of [y1-.007,y0+.007])B(g,black,x1,y,(z0+z1)/2,.03,.014,z1-z0)
   B(g,silver,x1+.05,y1+.02,(z0+z1)/2,.12,.06,z1-z0-.06);B(g,silver,x1+.05,P+.965,(z0+z1)/2,.18,.07,z1-z0-.1);B(g,silver,x1+.04,P+.915,(z0+z1)/2,.15,.04,z1-z0-.09)
   // Caged amber lanterns on wall brackets under the sill at the corners.
   for(const x of [x0+.22,x1-.22]){
    const l=new T.Group();l.position.set(x,P+.62,z0-.2);g.add(l)
    B(l,charcoal,0,.16,.09,.12,.12,.05);beam(l,charcoal,[0,.19,.09],[0,.19,0],.035,.035,{round:true})
    const hood=new T.Mesh(new T.CylinderGeometry(.045,.085,.07,14),charcoal);hood.position.y=.15;l.add(hood)
    for(let k=0;k<6;k++){const a=k*pi/3;beam(l,charcoal,[.07*Math.cos(a),.12,.07*Math.sin(a)],[.055*Math.cos(a),-.1,.055*Math.sin(a)],.009,.009)}
    const ring=new T.Mesh(new T.TorusGeometry(.064,.006,6,18),charcoal);ring.rotation.x=pi/2;l.add(ring)
    const glow=new T.Mesh(new T.CapsuleGeometry(.045,.1,4,12),new T.MeshStandardMaterial({color:0xffdc9a,emissive:0xffa030,emissiveIntensity:0,roughness:.3}));glow.position.y=.02;l.add(glow);lanterns.push(glow.material)
   }
  }
  // The floor stands on a dark recess (the player's pictures).
  B(g,0x141515,x0-.062,P+.05,(dz1+z1)/2,.012,.1,z1-dz1-.08,{shadow:false});B(g,0x141515,x0-.062,P+.05,(z0+.1+dz0)/2,.012,.1,dz0-z0-.12,{shadow:false})
  // A roof over the booth and the exit landing beside it.
  B(g,brown,(x0+station.stairs.exit.top[0])/2+.05,P+h+.06,(z0+sz1)/2-.25,station.stairs.exit.top[0]-x0+.5,.12,sz1-z0+.7)
  B(g,0x2f2f2f,(x0+station.stairs.exit.top[0])/2+.05,P+h+.2,(z0+sz1)/2-.25,station.stairs.exit.top[0]-x0+.6,.16,sz1-z0+.8)
  // One plain overhead light (the player), a shallow diffuser on the ceiling,
  // and its switch on the wall by the door, on the side the door opens.
  {
   const x=(x0+x1)/2,z=(z0+z1)/2+.1,white=M(0xe6e6e0,.5,.1,null)
   boothLight.glow=new T.MeshStandardMaterial({color:0xf2f1ea,emissive:0xfff3dc,emissiveIntensity:1,roughness:.5})
   B(g,0xb9b8ae,x,P+h-.006,(z0+z1)/2,x1-x0-.12,.012,z1-z0-.12,{shadow:false});B(g,white,x,P+h-.024,z,1.26,.024,.2);const o=new T.Mesh(new RoundedBoxGeometry(1.22,.055,.17,3,.022),boothLight.glow);o.position.set(x,P+h-.045,z);o.userData.keep=true;g.add(o)
   for(const s of [-1,1])B(g,white,x+s*.62,P+h-.045,z,.014,.062,.18)
   const sw=boothLight.at,plate=new T.Group();plate.position.set(sw.x,sw.y,sw.z);g.add(plate)
   const face=new T.Mesh(new RoundedBoxGeometry(.007,.115,.072,2,.003),M(0xf0eee6,.35,.05,null));face.position.x=.0035;plate.add(face)
   B(plate,0x2a2b2c,.0075,0,0,.0012,.028,.013,{shadow:false});for(const y of [-.03,.03])B(plate,0xb9bcbe,.0075,y,0,.0016,.006,.006,{shadow:false})
   beam(g,M(0xc3c6c6,.45,.6,null),[sw.x+.004,sw.y+.055,sw.z],[sw.x+.004,P+1,sw.z],.016,.016,{round:true})
   const lever=boothLight.lever=new T.Group();lever.position.x=.006;lever.userData.keep=true;plate.add(lever);const t=new T.Mesh(new RoundedBoxGeometry(.022,.0105,.0095,2,.003),M(0xf4f2ea,.3,.05,null));t.position.x=.009;lever.add(t)
   boothLight.plate=plate
  }
  // On the wall below the back window the extinguisher and a framed notice.
  {
   const red=M(0xb3141a,.35,.1,null),ex=new T.Mesh(new T.CapsuleGeometry(.062,.3,6,18),red);ex.position.set(x0+.3,P+.46,z1-.15);ex.castShadow=true;g.add(ex);B(g,charcoal,x0+.3,P+.7,z1-.15,.045,.07,.09);B(g,0xd8d6cc,x0+.3,P+.5,z1-.086,.08,.12,.004)
   B(g,0x232527,x0+.62,P+.7,z1-.07,.25,.32,.014);B(g,0xf0eee6,x0+.62,P+.7,z1-.079,.21,.28,.004)
  }
  // The glass door with a green light over it. A steel frame lines the
  // opening and the door fills it, hung just inside the platform face. It is
  // hinged on the side away from the track and swings out over the platform
  // until it stands along the end of the cubby, clear of the attendant panel
  // and the column at the corner (the hinge side is an estimate).
  const frameM=M(0x8c9093,.4,.7,null),jamb=M(0x6f7376,.45,.6,null),wide=dz1-dz0-.1
  for(const z of [dz0+.02,dz1-.02])B(g,jamb,x0,P+winTop/2,z,.13,winTop,.04)
  B(g,jamb,x0,y1-.02,(dz0+dz1)/2,.13,.04,dz1-dz0-.08)
  B(g,frameM,x0,P+.006,(dz0+dz1)/2,.16,.012,dz1-dz0-.08)
  const door=new T.Group();door.position.set(x0-.035,P+.016,dz1-.05);g.add(door)
  for(const [y,h2] of [[.06,.12],[1,.07],[winTop-.1,.08]])B(door,frameM,0,y,-wide/2,.04,h2,wide).userData.keep=true
  for(const z of [-.03,.03-wide])B(door,frameM,0,(winTop-.06)/2,z,.04,winTop-.06,.06).userData.keep=true
  for(const y of [.25,1.12,2]){const h2=new T.Mesh(new T.CylinderGeometry(.012,.012,.1,10),jamb);h2.position.set(-.024,y,.004);h2.userData.keep=true;door.add(h2)}
  // A pull either side, and the closer's arm at the head.
  for(const x of [-.045,.045]){
   const h2=beam(door,jamb,[x,.95,.075-wide],[x,1.13,.075-wide],.018,.018,{round:true});h2.userData.keep=true
   for(const y of [.96,1.12]){const o=beam(door,jamb,[x,y,.075-wide],[0,y,.075-wide],.012,.012,{round:true});o.userData.keep=true}
  }
  for(const [y,h2] of [[.565,.82],[(winTop+.895)/2,winTop-1.165]]){const dg=new T.Mesh(new T.BoxGeometry(.012,h2,wide-.1),glass);dg.position.set(0,y,-wide/2);door.add(dg)}
  const status=new T.Mesh(new T.SphereGeometry(.05,10,8),new T.MeshStandardMaterial({color:0x33ff66,emissive:0x22ff55,emissiveIntensity:2}));status.position.set(x0-.07,P+2.42,(dz0+dz1)/2);g.add(status)
  g.userData.door=door
  // The console: one closed light grey enclosure under the track window, its
  // sides cut to the panel's own slope and the panel set flush into its top
  // inside a folded rim. Built facing local -z, the operator standing on its
  // +z side; its back stands clear of the glass.
  const desk=new T.Group();desk.position.set(station.console.x,0,station.console.z-.58);g.add(desk)
  const cab=M(0xd0d2d1,.5,.35,null),shade=M(0x202224,.7,.2,null),wideC=1.006,pitchC=.43,metal=M(0xa9adb0,.35,.8,null)
  const top=new T.Group();top.position.set(0,P+.98,.02);desk.add(top);top.rotation.x=-(pi/2-pitchC)
  {
   // A point on the slope: v metres up it from the panel's middle, w off it.
   const on=(v,w)=>[.02-v*Math.cos(pitchC)+w*Math.sin(pitchC),.98+v*Math.sin(pitchC)+w*Math.cos(pitchC)]
   const half=(panelH+10)/2000+.008,low=on(-half,-.017),high=on(half,-.017)
   const side=new T.Shape([[high[0],0],[low[0]-.06,0],[low[0]-.06,.075],[low[0],.075],low,high].map(([z,y])=>new T.Vector2(-z,y)))
   const body=new T.Mesh(new T.ExtrudeGeometry(side,{depth:wideC-.006,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelOffset:-.003,bevelSegments:2}).rotateY(pi/2),cab)
   body.position.set(-(wideC-.006)/2,P,0);body.castShadow=body.receiveShadow=true;desk.add(body)
   // The rim: a folded edge standing round the panel, square to the slope.
   const rimD=.022,mid=-.017+rimD/2
   for(const v of [-half+.003,half-.003]){const [z,y]=on(v,mid);const o=B(desk,cab,0,P+y,z,wideC,rimD,.006);o.rotation.x=pitchC}
   for(const x of [-1,1]){const [z,y]=on(0,mid);const o=B(desk,cab,x*(wideC/2-.0015),P+y,z,.003,rimD,2*half);o.rotation.x=pitchC}
   // Two doors on the operator's side: seams, hinges, a latch, louvers; the
   // kick space below in shadow.
   const f=low[0]+.0012,h0=.095,h1=low[1]-.03
   for(const x of [-.485,0,.485])B(desk,shade,x,P+(h0+h1)/2,f,.004,h1-h0,.002)
   for(const y of [h0,h1])B(desk,shade,0,P+y,f,.974,.004,.002)
   B(desk,shade,0,P+.037,low[0]-.057,wideC-.01,.072,.004)
   for(const x of [-.47,.47])for(const y of [.2,.68]){const o=new T.Mesh(new T.CylinderGeometry(.007,.007,.07,10),metal);o.position.set(x,P+y,f+.004);desk.add(o)}
   for(const x of [-.035,.035])B(desk,0xb9bcbc,x,P+.52,f+.006,.022,.075,.012)
   for(const x of [-.25,.25])for(let k=0;k<6;k++)B(desk,shade,x,P+.17+k*.02,f,.2,.006,.003)
   // Conduit from the back of the enclosure down to the floor.
   for(const x of [-.3,-.24])beam(desk,metal,[x,P+.02,high[0]-.012],[x,P+.5,high[0]-.012],.02,.02,{round:true})
  }
  top.add(panel.mount);panel.mount.scale.setScalar(.001);top.updateWorldMatrix(true,true);panel.settle()
  g.userData.consoleTop=top;top.userData.keep=true
  cctv=boothDesk({g,world,scene,renderer,B,M,canvasTex,booth,sky,cam,more:[{g:boothLight.plate,hit:boothLight.hit,r:.09,up:0}]})
  const lamp=boothLamp=new T.PointLight(0xfff3e2,1,5,1.5);lamp.position.set((x0+x1)/2,P+2.36,(z0+z1)/2+.1);g.add(lamp);boothLamp.userData.home=lamp.position.clone()
  // The sky's light reaches everything in the scene alike; under this roof
  // only part of it does.
  {
   const px=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);px.needsUpdate=true
   const shady=boothLight.shady,dim=m=>{
    if(!m.isMeshStandardMaterial||m.transparent||m===boothLight.glow||m.emissiveMap||lanterns.includes(m))return m
    let c=shady.get(m);if(!c){c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.aoMap=px;shady.set(m,c)}
    return c
   }
   g.traverse(o=>{for(let q=o;q;q=q.parent)if(q===panel.mount||q===cctv.head||q===status)return;if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(dim):dim(o.material)})
   for(const m of panel.own){m.aoMap=px;shady.set(m,m)}
  }
 }
 // ---- The front of the platform (the player; Wikipedia, Dive Coaster): a
 // two-leaf gate across the track in front of the front row, and between
 // them the moving floor: one bare diamond-plate leaf from each side. Up,
 // the leaves meet over the middle of the track, level with the concrete,
 // so the whole track is covered to walk on. Retracting, each leaf's outer
 // edge folds down below the concrete, its inner edge staying up beside the
 // track spine (the player's front-row photo catches them there); then the
 // leaf slides out under the concrete and the gate opens. Each gate leaf
 // swings forward toward the lift on a hinge at its outer end and lies along
 // the track (open in WCkLjKc522o sd1, shut in the player's photo). They are
 // dark green perforated sheet between heavy rusted round rails, with the
 // rider instruction sign at the outer end. Rows 2 and 3 stand on the trays
 // behind the car in front, so this is the only floor that moves. Hinge
 // positions, sizes and the leaf's drop are estimates.
 const leaves=[],gateLeaves=[]
 const gateX=station.gateX
 const leafD=pit-.01,leafY=P-.0225,leafDrop=.4
 // Where a leaf is: fold 1 level, 0 outer edge down; slide 1 in, 0 under
 // the concrete. It keeps its folded angle the whole way out (the player),
 // sliding along its own plane, so it always crosses the platform edge at
 // the same height, under the slab (.3 thick) and over the rails.
 const leafTilt=Math.asin(leafDrop/leafD),leafOut=(pit+.03)/Math.cos(leafTilt)
 function placeLeaf(f,fold,slide){
  const out=smooth(1-slide)*leafOut
  f.leaf.position.set(f.x,leafY-out*Math.sin(leafTilt),f.side*(.0015+out*Math.cos(leafTilt)))
  f.leaf.rotation.x=f.side*Math.asin(leafDrop*(1-smooth(fold))/leafD)
 }
 {
  const x0=rowOffset(0)+beamF+.03,x1=gateX+.05,w=x1-x0,d=leafD
  const g=new T.Group();stationGroup.add(g)
  // Bare galvanised diamond plate, brighter than the shed's deck.
  const leafM=worldMapped(new T.MeshStandardMaterial({map:diamondTex,color:new T.Color(1.7,1.62,1.5),roughness:.6,metalness:.2,envMapIntensity:.5}),.7)
  const recess=M(0x0c0c0d,.95,0,null)
  for(const side of [-1,1]){
   // Origin at the inner edge, on the middle of the track.
   const leaf=new T.Group();leaf.userData.keep=true;stationGroup.add(leaf)
   const plate=new T.Mesh(new T.BoxGeometry(w,.045,d),leafM);plate.position.set(0,0,side*d/2);plate.castShadow=plate.receiveShadow=true;leaf.add(plate)
   // Its frame, underneath: angles along the edges and two cross bearers.
   for(const z of [.05,d-.05])B(leaf,chassisGrey,0,-.045,side*z,w-.04,.05,.04)
   for(const x of [-w/2+.05,0,w/2-.05])B(leaf,chassisGrey,x,-.045,side*d/2,.04,.05,d-.06)
   leaves.push({leaf,side,x:(x0+x1)/2})
   // The slot it slides into under the slab, and the arms' grey brackets.
   B(g,recess,(x0+x1)/2,P-.52,side*(pitLow-.004),w+.06,.2,.02,{shadow:false})
   for(const x of [x0+.12,x1-.12]){B(g,chassisGrey,x,P-.62,side*(pitLow-.03),.09,.2,.06);B(g,chassisGrey,x,P-.7,side*(pitLow-.05),.05,.05,.1)}
  }
 }
 {
  const g=new T.Group();stationGroup.add(g)
  // Perforated sheet: a staggered pattern .118 m across and .053 m up
  // (scaled off the player's photo); hole is the diameter in metres.
  const perf=hole=>canvasTex(256,230,(c,w,h)=>{
   c.fillStyle='#ffffff';c.fillRect(0,0,w,h)
   c.fillStyle='#000000'
   const r=hole/2/.118*w
   for(const [x,y] of [[0,0],[1,0],[0,1],[1,1],[.5,.5]]){c.beginPath();c.arc(x*w,y*h,r,0,pi*2);c.fill()}
  },true)
  const sheet=hole=>new T.MeshStandardMaterial({color:0x7e8a68,alphaMap:perf(hole),alphaTest:.5,side:T.DoubleSide,roughness:.65,metalness:.3})
  const upperM=sheet(.03),lowerM=sheet(.022)
  const patina=canvasTex(256,256,(c,w,h)=>{
   c.fillStyle='#7d8570';c.fillRect(0,0,w,h)
   for(let i=0;i<1500;i++){const v=rnd();c.fillStyle=v<.5?`rgba(104,124,96,${.12+rnd()*.28})`:v<.8?`rgba(112,80,54,${.08+rnd()*.24})`:`rgba(166,170,150,${.1+rnd()*.24})`;c.beginPath();c.ellipse(rnd()*w,rnd()*h,1+rnd()*8,1+rnd()*8,rnd()*3,0,pi*2);c.fill()}
  },true)
  const tube=worldMapped(new T.MeshStandardMaterial({map:patina,roughness:.6,metalness:.35,envMapIntensity:.6}),.6)
  const sign=canvasTex(512,240,(c,w,h)=>{
   c.fillStyle='#f4f1ea';c.fillRect(0,0,w,h)
   for(const y of [10,h-34]){c.fillStyle='#ffffff';c.fillRect(8,y,w-16,24);c.fillStyle='#c8141c';for(let x=4;x<w;x+=30){c.beginPath();c.moveTo(x,y+24);c.lineTo(x+14,y+24);c.lineTo(x+26,y);c.lineTo(x+12,y);c.fill()}}
   c.fillStyle='#161616';c.font='italic bold 18.5px Georgia'
   const lines=['• Remain seated facing forward in an upright position with','your back and shoulders against the seat back and your','head against the head rest. Hold on until the ride comes','to a complete stop.','• Keep all parts of your body inside the train at all times.']
   lines.forEach((t,i)=>c.fillText(t,18,58+i*24))
   c.strokeStyle='#161616';c.lineWidth=2;c.beginPath();c.arc(w/2,h-51,14,0,pi*2);c.stroke()
   c.beginPath();for(let k=0;k<10;k++){const a=-pi/2+k*pi/5,r=k%2?5:12;c.lineTo(w/2+Math.cos(a)*r,h-51+Math.sin(a)*r)}c.closePath();c.fill()
  })
  const signM=new T.MeshStandardMaterial({map:sign,roughness:.55})
  // What the leaves turn on: a short, fat steel drum, rusted, capped just
  // above the top rail and bolted to a low plinth with cut corners, two
  // yellow guards on the floor in front of it. No lamps on the gate
  // (WCkLjKc522o 119 to 121 s; the player). Scaled off the rails.
  const drumZ=hingeZ+.04,drumR=.14,drumTop=1.2,baseH=.15
  const rust=worldMapped(new T.MeshStandardMaterial({map:canvasTex(256,256,(c,w,h)=>{
   c.fillStyle='#86897b';c.fillRect(0,0,w,h)
   // Broad soft stains of rust over grey green steel, then fine specks.
   const stain=(x,y,r,q)=>{const s=c.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,`rgba(${q[0]},${q[1]},${q[2]},${q[3]})`);s.addColorStop(1,`rgba(${q[0]},${q[1]},${q[2]},0)`);c.fillStyle=s;for(const a of [-w,0,w])for(const b of [-h,0,h]){c.setTransform(1,0,0,1,a,b);c.fillRect(x-r,y-r,2*r,2*r)}c.setTransform(1,0,0,1,0,0)}
   for(let i=0;i<46;i++){const v=rnd();stain(rnd()*w,rnd()*h,14+rnd()*46,v<.55?[126,74,46,.18+rnd()*.3]:v<.85?[98,112,92,.25+rnd()*.3]:[74,58,46,.2+rnd()*.2])}
   for(let i=0;i<500;i++){c.fillStyle=rnd()<.6?`rgba(110,60,34,${.08+rnd()*.2})`:`rgba(190,192,178,${.06+rnd()*.14})`;c.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}
  },true),roughness:.46,metalness:.55,envMapIntensity:.85}),.7)
  const plinthShape=new T.Shape();{const a=.24,b=.15;[[a,b],[b,a],[-b,a],[-a,b],[-a,-b],[-b,-a],[b,-a],[a,-b]].forEach(([x,y],i)=>plinthShape[i?'lineTo':'moveTo'](x,y));plinthShape.closePath()}
  const plinthG=new T.ExtrudeGeometry(plinthShape,{depth:baseH-.012,bevelEnabled:true,bevelThickness:.006,bevelSize:.006,bevelOffset:-.006,bevelSegments:2}).rotateX(-pi/2).translate(0,.006,0)
  const guardM=M(0xe0a51a,.5,.15,null)
  for(const side of [-1,1]){
   const put=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(gateX+x,P+y,side*drumZ+z);o.castShadow=o.receiveShadow=true;g.add(o);return o}
   put(plinthG,rust,0,0,0);put(new T.CylinderGeometry(drumR,drumR,drumTop-baseH,40),rust,0,(drumTop+baseH)/2,0)
   put(new T.CylinderGeometry(drumR+.004,drumR+.004,.012,40),rust,0,drumTop+.004,0);put(new T.TorusGeometry(drumR+.004,.008,6,40).rotateX(pi/2),rust,0,baseH+.004,0)
   for(let k=0;k<8;k++){const a=(k+.5)*pi/4;put(new T.CylinderGeometry(.011,.011,.016,6),rust,.205*Math.cos(a),baseH+.008,.205*Math.sin(a))}
   for(const z of [-.17,.17]){const at=(w,h2,d,x,y)=>B(g,guardM,gateX-.29+x,P+y,side*drumZ+z,w,h2,d);at(.07,.012,.26,0,.056);for(const s of [-1,1])B(g,guardM,gateX-.29,P+.028,side*drumZ+z+s*.121,.07,.056,.018);at(.012,.03,.26,.029,.036)}
   // The leaf, built from its hinge toward the middle of the track.
   const leaf=new T.Group();leaf.position.set(gateX,P,side*drumZ);g.add(leaf)
   const L1=drumZ-.025,dz=-side,in0=drumR-.02
   const z=f=>dz*f
   const pipe=(a,b,r=.022)=>{const o=beam(leaf,tube,a,b,r*2,r*2,{round:true});o.userData.keep=true}
   // Two heavy pipes carry the sheet, open at the free end (the videos).
   pipe([0,.4,z(in0)],[0,.4,z(L1)],.05);pipe([0,1.06,z(in0)],[0,1.06,z(L1)],.055)
   for(const y of [.4,1.06]){const cap=new T.Mesh(new T.SphereGeometry(y<1?.05:.055,14,8),tube);cap.position.set(0,y,z(L1));cap.scale.z=.35;leaf.add(cap)}
   // Folded ribs down the sheet, both faces.
   for(let k=0;k<8;k++){const f=.52+k*(L1-.64)/7;const o=B(leaf,tube,0,.715,z(f),.03,.54,.022,{shadow:false});o.userData.keep=true}
   for(const y of [.09,.355]){const o=B(leaf,tube,0,y,z((L1+.2)/2),.02,.02,L1-.2,{shadow:false});o.userData.keep=true}
   const panelAt=(m,y0,y1)=>{const l=L1-.2,o=new T.Mesh(new T.PlaneGeometry(l,y1-y0),m);o.position.set(0,(y0+y1)/2,z((L1+.2)/2));o.rotation.y=pi/2;o.userData.keep=true;m.alphaMap.repeat.set(l/.118,(y1-y0)/.106);leaf.add(o)}
   panelAt(upperM,.44,.985);panelAt(lowerM,.1,.36)
   // At the hinge the upper sheet ends in a half round, bolted along its
   // edge to a plain plate that fills the corner to the drum.
   {
    const h0=.42,h1=1.03,mid=(h0+h1)/2,arc=Array.from({length:21},(_,i)=>{const a=-pi/2+i/20*pi;return [.45-.24*Math.cos(a),mid+(h1-h0)/2*Math.sin(a)]})
    const s=new T.Shape();[[in0,h0],...arc,[in0,h1]].forEach(([f,y],i)=>s[i?'lineTo':'moveTo'](dz*f,y));s.closePath()
    const o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false}).translate(0,0,-.006).rotateY(-pi/2),tube);o.castShadow=o.receiveShadow=true;o.userData.keep=true;leaf.add(o)
    for(let i=1;i<20;i+=2)for(const x of [-.009,.009]){const b=new T.Mesh(new T.SphereGeometry(.009,8,6),tube);b.position.set(x,arc[i][1],dz*(arc[i][0]-.022));b.userData.keep=true;leaf.add(b)}
   }
   // The short stand-offs that carry the sheet off the rails.
   for(let k=0;k<5;k++){const f=.5+k*(L1-.65)/4;pipe([0,.98,z(f)],[0,1.03,z(f)],.016);pipe([0,.36,z(f)],[0,.45,z(f)],.012)}
   const sg=new T.Mesh(new T.PlaneGeometry(1.12,.525),signM);sg.position.set(-.024,.72,z(L1*.56));sg.rotation.y=-pi/2;leaf.add(sg)
   gateLeaves.push({leaf,side})
  }
  // Ahead of the yellow line the concrete is covered with plate.
  for(const [a,b] of [[openA+.05,-(pit+.42)],[pit+.42,booth.z0-.09]])B(g,deck,(line+.14+building.x1)/2,P+.004,(a+b)/2,building.x1-line-.14,.012,b-a,{shadow:false})
 }
 // ---- The contact plates in the platform's edges (the player: they give the
 // train the current that opens its restraints; f60X7NhdKTY): a white plate
 // bolted to the steel band under the rear end of every car, either side,
 // with a no-step sign, and on its inner half the two sprung contact strips
 // that the shoes under the car come down on.
 {
  const g=new T.Group();stationGroup.add(g)
  const face=canvasTex(320,170,(c,w,h)=>{
   c.fillStyle='#e9e8e2';c.fillRect(0,0,w,h);for(let i=0;i<220;i++){c.fillStyle=`rgba(90,84,74,${.03+rnd()*.1})`;c.fillRect(rnd()*w,rnd()*h,2+rnd()*22,1+rnd()*2)}
   c.fillStyle='#8a8d8e';for(const x of [16,w-16])for(const y of [16,h-16]){c.beginPath();c.arc(x,y,7,0,pi*2);c.fill()}
   // A shoe in a red ring with a bar through it, and the words.
   c.fillStyle='#1c1c1c';c.beginPath();c.moveTo(70,62);c.lineTo(92,62);c.lineTo(96,84);c.lineTo(124,94);c.lineTo(124,104);c.lineTo(68,104);c.closePath();c.fill()
   c.strokeStyle='#c8121d';c.lineWidth=9;c.beginPath();c.arc(96,84,44,0,pi*2);c.moveTo(65,53);c.lineTo(127,115);c.stroke()
   c.fillStyle='#1c1c1c';c.textAlign='left';c.textBaseline='middle';c.font='bold 34px Arial';c.fillText('NO STEP',160,64);c.font='bold 17px Arial';c.fillText('ELECTRICAL',160,96);c.fillText('CONTACT',160,117)
  }),faceM=new T.MeshStandardMaterial({map:face,color:0xc9c7c0,roughness:.75}),edge=M(0xd9d8d2,.5,.2,null),spring=M(0xb9874c,.32,.85,null),base=M(0x202326,.7,.05,null)
  for(let r=0;r<CARS;r++)for(const side of [-1,1]){
   const q=new T.Group();q.position.set(station.contact(r),P+.012,side*station.contactZ);q.rotation.y=side>0?0:pi;g.add(q)
   B(q,edge,0,.002,.045,.32,.008,.19,{shadow:false});const o=new T.Mesh(new T.PlaneGeometry(.31,.165),faceM);o.rotation.x=-pi/2;o.position.set(0,.0066,.055);q.add(o)
   B(q,base,0,.008,-.12,.3,.016,.12,{shadow:false})
   for(const z of [-.15,-.09]){B(q,spring,0,.034,z,.17,.005,.028,{shadow:false});for(const k of [-1,1]){const b=B(q,spring,k*.105,.024,z,.052,.005,.028,{shadow:false});b.rotation.z=-k*.4}}
  }
 }

 // ---- The attendant panels, one on the wall in each corner (wallpanels.js).
 const panelParts={},small=[]
 for(const [id,P0] of Object.entries(station.panels)){
  const q=panelParts[id]=makeWallPanel(P0)
  q.g.position.set(P0.at.x,P+panelAt(P0),P0.at.z);q.g.rotation.y=id.startsWith('front')?-pi/2:pi/2
  stationGroup.add(q.g);small.push({g:q.near,within:18})
 }
 // ---- The train check screen, high at the back of the exit side above its
 // panel (the player; WCkLjKc522o sd3 shows it from the platform): a flat
 // screen in a thin black frame, hung from the roof steel and tilted down.
 const checkScreen={canvas:document.createElement('canvas'),next:0}
 {
  checkScreen.canvas.width=1024;checkScreen.canvas.height=768
  checkScreen.tex=new T.CanvasTexture(checkScreen.canvas);checkScreen.tex.colorSpace=T.SRGBColorSpace;checkScreen.tex.anisotropy=8
  const P0=station.panels.backUnload,w=.72,h=.54
  // Clear of the window below.
  const tv=new T.Group();tv.position.set(P0.at.x+.42,P+2.62,P0.at.z+.12);tv.rotation.set(0,pi/2,0);stationGroup.add(tv)
  const tilt=new T.Group();tilt.rotation.x=.2;tv.add(tilt)
  const black=M(0x0d0e10,.45,.35,null)
  B(tilt,black,0,0,-.024,w+.028,h+.028,.03);B(tilt,black,0,-.02,-.05,w*.6,h*.55,.03)
  const scr=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:checkScreen.tex,toneMapped:false}));scr.position.z=-.0075;tilt.add(scr)
  const poleM=M(0x2a2b2d,.5,.5,null)
  beam(tv,poleM,[0,.12,-.1],[0,1.08,-.1],.05,.05,{round:true})
  B(tilt,poleM,0,.06,-.085,.2,.2,.03)
 }
 function paintCheck(s){
  drawCheck(checkScreen.canvas.getContext('2d'),checkScreen.canvas.width,checkScreen.canvas.height,s)
  checkScreen.tex.needsUpdate=true
 }
 // ---- Stairs (stairs.js): the queue's up to the rear load corner, the
 // exit's down behind the booth.
 // One flight: treads over stringers, posts and rails either side. pickets:
 // upright bars under the rail; plank: boarded sides; mid: a rail in the middle.
 function flight(g,q,{tread,stringer,rail,riserM=null,pickets=false,plank=null,mid=false,sides=[-1,1],bulbs=null}){
  const L=(q.n-1)*q.g,at=(a,b,y)=>[q.x+q.dx*a-q.dz*b,y,q.z+q.dz*a+q.dx*b],nose=a=>q.y+q.h*(a/q.g+1),w=q.w/2
  const slab=(m,a,y,l,h,d,o)=>{const p=at(a,0,y);return B(g,m,p[0],p[1],p[2],q.dx?l:d,h,q.dx?d:l,o)}
  for(let i=1;i<q.n;i++)slab(tread,(i-.5)*q.g+.01,q.y+i*q.h-.02,q.g+.03,.04,q.w-.08)
  if(riserM)for(let i=0;i<q.n;i++)slab(riserM,i*q.g+.025,q.y+(i+.5)*q.h-.02,.012,q.h-.03,q.w-.08,{shadow:false})
  for(const s of [-1,1])beam(g,stringer,at(-.12,s*(w-.02),Math.max(q.y-.02,nose(-.12)-.32)),at(L+.04,s*(w-.02),nose(L)-.2),.05,.27)
  for(const s of mid?[...sides,0]:sides){
   const b=s*(w-.02),n=Math.max(1,Math.round(L/1.15))
   for(let k=0;k<=n;k++){const c=L*k/n;beam(g,rail,at(c,b,nose(c)-.25),at(c,b,nose(c)+.96),.05,.05)}
   for(const h of plank?[.96]:pickets?[.1,.96]:[.48,.96])beam(g,rail,at(0,b,nose(0)+h),at(L,b,nose(L)+h),h>.9?.06:.04,h>.9?.06:.04,{round:true})
   if(pickets)for(let c=.14;c<L;c+=.14)beam(g,rail,at(c,b,nose(c)+.1),at(c,b,nose(c)+.94),.016,.016)
   if(plank)for(const [h,t] of [[.17,.3],[.48,.3],[.79,.3]])beam(g,plank,at(-.02,b-s*.035,nose(0)+h),at(L+.02,b-s*.035,nose(L)+h),.03,t)
   if(bulbs&&s)for(let k=0;k<=q.n;k++){const c=L*k/q.n,o=new T.Mesh(bulbs[0],bulbs[1]);o.position.set(...at(c,b,nose(c)+1.02+.22*Math.abs(Math.cos(k*pi/6))));g.add(o)}
  }
 }
 {
  const g=new T.Group();world.add(g)
  const railRed=M(0x7a2a24,.55,.3,null),tread=M(0x8f918c,.75,.3,null),dark=M(0x242322,.9,.1,null),galv=M(0xa3a8aa,.45,.6,null),concrete=M(0xb9b4aa,.9,0,null)
  const bulbs=[new T.SphereGeometry(.035,8,6),new T.MeshStandardMaterial({color:0xfff0c8,emissive:0xffc060,emissiveIntensity:2.4})]
  const {load,exit}=stairs,[low,high]=load.flights,[mid,top]=load.landings
  // The queue's: two lanes on red steel up to the landing under the rear
  // window, then away from the track between boarded sides.
  flight(g,low,{tread,stringer:steelRed,rail:railRed,riserM:dark,mid:true,bulbs})
  flight(g,high,{tread,stringer:steelRed,rail:railRed,riserM:dark,plank:wood})
  // A floor on beams and posts; rails along the open edges [x0,z0,x1,z1].
  const floor=(l,rails,posts)=>{
   const mx=(l.x0+l.x1)/2,mz=(l.z0+l.z1)/2;B(g,deck,mx,l.y-.03,mz,l.x1-l.x0,.06,l.z1-l.z0)
   for(const z of [l.z0+.05,l.z1-.05])B(g,steelRed,mx,l.y-.19,z,l.x1-l.x0,.26,.1);for(const x of [l.x0+.05,l.x1-.05])B(g,steelRed,x,l.y-.19,mz,.1,.26,l.z1-l.z0)
   for(const [x,z] of posts){B(g,steelRed,x,(l.y-.3)/2,z,.14,l.y-.3,.14);B(g,concrete,x,.07,z,.5,.14,.5)}
   for(const [x0,z0,x1,z1,m] of rails){
    const len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(len/1.2))
    for(let k=0;k<=n;k++)beam(g,railRed,[x0+(x1-x0)*k/n,l.y-.2,z0+(z1-z0)*k/n],[x0+(x1-x0)*k/n,l.y+1.07,z0+(z1-z0)*k/n],.05,.05)
    for(const h of m?[1.07]:[.12,1.07])beam(g,railRed,[x0,l.y+h,z0],[x1,l.y+h,z1],.06,.06,{round:true})
    if(m)for(const h of [.2,.52,.84])beam(g,m,[x0,l.y+h,z0],[x1,l.y+h,z1],.03,.3)
    else for(let c=.14;c<len;c+=.14)beam(g,railRed,[x0+(x1-x0)*c/len,l.y+.12,z0+(z1-z0)*c/len],[x0+(x1-x0)*c/len,l.y+1.05,z0+(z1-z0)*c/len],.016,.016)
   }
  }
  const hx=high.x-high.w/2
  floor(mid,[[mid.x0+.04,mid.z1-.04,mid.x1-.04,mid.z1-.04]],[[mid.x0+.1,mid.z1-.1],[mid.x0+.1,mid.z0+.1],[mid.x1-.12,mid.z1-.1],[mid.x1-.12,mid.z0+.1]])
  floor(top,[[top.x0+.04,top.z0+.05,top.x0+.04,top.z1-.04,wood],[top.x0+.04,top.z0+.05,top.x1,top.z0+.05,wood],[top.x0+.04,top.z1-.04,hx,top.z1-.04,wood]],[[top.x0+.1,top.z0+.1],[top.x0+.1,top.z1-.1],[top.x1-.12,top.z0+.1]])
  B(g,concrete,low.x-.5,.02,low.z,1.3,.05,low.w+.5)
  // White-shaded lamps on goosenecks by the foot of the stairs (4:35).
  const black=M(0x1b1a1a,.6,.3,null),shade=new T.CylinderGeometry(.05,.2,.13,18,1,true),white=new T.MeshStandardMaterial({color:0xf2f0ea,roughness:.5,side:T.DoubleSide})
  for(const [x,z,s] of [[-12.6,-6.9,1],[-11,-3.55,-1],[-7.4,-6.5,-1],[-13.6,-3.9,1]]){
   beam(g,black,[x,0,z],[x,3.5,z],.08,.08,{round:true});B(g,black,x,.25,z,.18,.5,.18)
   const c=new T.CatmullRomCurve3([[0,3.5],[.05,3.8],[.3,3.98],[.55,3.86],[.6,3.7]].map(([a,y])=>new T.Vector3(x,y,z+s*a)));g.add(new T.Mesh(new T.TubeGeometry(c,14,.022,6),black))
   const o=new T.Mesh(shade,white);o.position.set(x,3.64,z+s*.6);g.add(o);const l=new T.Mesh(bulbs[0],bulbs[1]);l.position.set(x,3.59,z+s*.6);g.add(l)
  }
  // The exit's: one long run between picket rails, a grey sheet wall along
  // it on the side of the lift (4:09).
  for(const q of exit.flights)flight(g,q,{tread,stringer:galv,rail:railRed,riserM:dark,pickets:true})
  for(const l of exit.landings)floor(l,[[l.x0,l.z0+.03,l.x1,l.z0+.03],[l.x0,l.z1-.03,l.x1,l.z1-.03]],[[l.x0+.08,l.z0+.08],[l.x0+.08,l.z1-.08],[l.x1-.08,l.z0+.08],[l.x1-.08,l.z1-.08]])
  {const f=exit.flights[0],x0=f.x-19*f.g+.3,x1=x0+4.9,sheet=worldMapped(new T.MeshStandardMaterial({map:greySheet,roughness:.5,metalness:.45}),1.6)
   wall(g,true,exit.landings[0].z0-.09,x0,x1,1.1,P+1.25,[],sheet,.05);for(const x of [x0,(x0+x1)/2,x1])B(g,steelRed,x,(P+1.3)/2,exit.landings[0].z0-.15,.1,P+1.3,.08)}
  B(g,concrete,exit.flights[1].x+.45,.02,6.35,1.2,.05,1.5)
  batch(g)
 }

 // ---- The maintenance bay beside the station on the exit side (the larger
 // part of the footprint; a wall between them): bay.js.
 const shop=maintenanceBay({world,M,B,beam,batch,canvasTex,bay,storageZ,rustRoof,rustWhite,wall,wood,fascia,ceilM,steelRed,charcoal,deck,tw,flight})

 // ---- Theming and the queue.
 {
  const g=new T.Group();world.add(g)
  // The black smokestack in front of the load side by the lift (seen over
  // the roof from the brake run and in front of the station from the lift),
  // and the white air receiver at the rear load corner (HEYCHtg8K3o).
  const sk=[10,-10.2]
  const stack=new T.Mesh(new T.CylinderGeometry(.36,.46,17,20),M(0x1c1c1d,.7,.4));stack.position.set(sk[0],8.5,sk[1]);stack.castShadow=true;g.add(stack)
  for(const y of [3,7,11,15]){const band=new T.Mesh(new T.CylinderGeometry(.49-y*.0065,.49-y*.0065,.14,20),M(0x2b2b2c,.6,.6));band.position.set(sk[0],y,sk[1]);g.add(band)}
  B(g,0x5b3a2c,sk[0],.6,sk[1],1.4,1.2,1.4)
  const tk=[-6.4,-10.35]
  const tank=new T.Mesh(new T.CapsuleGeometry(.72,3.6,8,24),M(0xe8e9e6,.4,.3));tank.position.set(tk[0],3.2,tk[1]);tank.castShadow=true;g.add(tank)
  for(const a of [0,2.1,4.2])beam(g,charcoal,[tk[0]+Math.cos(a)*.65,0,tk[1]+Math.sin(a)*.65],[tk[0]+Math.cos(a)*.58,1.4,tk[1]+Math.sin(a)*.58],.07,.07)
  // Queue switchbacks: dark pipe rails either side of each run.
  const rail=M(0x2a2523,.5,.5,null),{near,far,top,width,runs}=yard
  for(let i=0;i<=runs;i++){
   const z=top+width/2-i*width
   // Open where the line turns into the next run, and where it leaves for the
   // stairs; closed across the outside of each turn.
   const gap=i>=runs?0:i%2?1:-1,a=far-.6+(gap>0?1.3:0),b=near+.6-(gap<0?1.3:0),n=Math.round((b-a)/2.4)
   for(const h of [.45,.95])beam(g,rail,[a,h,z],[b,h,z],.045,.045,{round:true})
   for(let k=0;k<=n;k++){const x=a+(b-a)*k/n;beam(g,rail,[x,0,z],[x,1,z],.06,.06,{round:true})}
   if(gap){const x=gap>0?far-.6:near+.6;for(const h of [.45,.95])beam(g,rail,[x,h,z+(i?width:0)],[x,h,z-width],.045,.045,{round:true})}
  }
  // The brick entrance sign and the McTavish Steel arch over the entry.
  const brick=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#5b2a1e';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=16)for(let x=(y/16%2)*16;x<w;x+=32){const v=120+rnd()*60|0;c.fillStyle=`rgb(${v},${v*.42|0},${v*.3|0})`;c.fillRect(x+1,y+1,30,14)}},true)
  const brickM=new T.MeshStandardMaterial({map:brick,roughness:.85});brick.repeat.set(2,1)
  const sign=new T.Group();sign.position.set(-44,0,-20.6);g.add(sign)
  const wall=new T.Mesh(new T.BoxGeometry(7,2.4,.8),brickM);wall.position.y=1.2;wall.castShadow=true;sign.add(wall)
  const letters=canvasTex(1024,200,(c,w,h)=>{c.fillStyle='#0000';c.clearRect(0,0,w,h);c.font='bold 150px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#b44a1d';c.strokeStyle='#2a1208';c.lineWidth=10;c.strokeText('IRON MENACE',w/2,h/2);c.fillText('IRON MENACE',w/2,h/2)})
  const lm=new T.Mesh(new T.PlaneGeometry(6.6,1.3),new T.MeshStandardMaterial({map:letters,transparent:true,roughness:.4,metalness:.6}));lm.position.set(0,2.95,.05);sign.add(lm)
  const lm2=lm.clone();lm2.rotation.y=pi;lm2.position.z=-.05;sign.add(lm2)
  const archTex=canvasTex(1024,160,(c,w,h)=>{c.fillStyle='#1d1b1a';c.fillRect(0,0,w,h);c.fillStyle='#d8d0c0';c.font='bold 110px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText('McTAVISH STEEL',w/2,h/2+6)})
  const arch=new T.Group();arch.position.set(yard.far-5,0,-12.6);g.add(arch)
  for(const z of [-2.6,2.6])beam(arch,M(0x2a2523,.5,.5),[0,0,z],[0,4.6,z],.3,.3)
  const bar=new T.Mesh(new T.BoxGeometry(.25,.9,6),[charcoal,charcoal,charcoal,charcoal,new T.MeshStandardMaterial({map:archTex}),new T.MeshStandardMaterial({map:archTex})]);bar.position.y=4.5;bar.rotation.y=pi/2*0;arch.add(bar)
  bar.material[4].map.center.set(.5,.5)
  batch(g)
 }

 // The electrical room under the booth: cabinets.js.
 const cabs=switchRoom({world,M,B,beam,canvasTex,fuse,plant:{cabinets,room,upTime,lowAir,speeds}})

 // What stands still in the station, joined by material; each gate and door
 // leaf by itself.
 const door=stationGroup.children.find(c=>c.userData.door).userData.door
 for(const g of [...gates,...exitGates.map(q=>q.g),door,...gateLeaves.map(q=>q.leaf),...leaves.map(q=>q.leaf)]){fuse(g,{all:true});g.userData.keep=true}
 for(const g of [...stationGroup.children])if(g.isGroup&&!g.userData.keep)fuse(g)
 fuse(stationGroup,{deep:false})

 // ---- The course beyond the drop: coursework.js.
 const cw=coursework({world,M,B,beam,batch,canvasTex,tw})

 // ---- The trains: train.js.
 const trains=makeTrains({world,M,B,beam,canvasTex,diamondTex,black,station,dims:{seatX,seatY,floorLocal,beamF,beamR,beamEnd,beamY0,beamY1,gauge,railR}})

 // ---- People.
 const cast=makeCast({world,cam,post:lod,panel,transfer:{...transferSpot,deck:deckY,spot:id=>tpanel.spot(id),shift:s=>storageZ*s.table.pos},crest:{...liftSpot,deck:tw.topY,spot:id=>lpanel.spot(id)},cabinet:id=>cabs.handle(id),deskMic:cctv.micTop})
 // ---- What an evacuation needs: evacgear.js.
 const gear=makeEvacGear({world,M,cam,canvasTex,ride:{CARS,charger}})
 // ---- The LOCKOUT switches and what hangs on them: lockgear.js.
 const locks=makeLockGear({world,M,canvasTex,lock:{points:lockPoints,hung,room,desk:station.desks.console}})

 untangle(scene)

 // ---- Camera.
 const debugCam={free:null}
 const look={yaw:0,pitch:0,dist:1}
 let mode='booth',width=0,height=0,lastScale=0,last=performance.now(),seatPick=3,steady=false,followTrain=0
 function resize(){
  if(vr.on){width=0;return}
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(w===width&&h===height&&lastScale===post.scale())return
  lastScale=post.scale();width=w;height=h
  const ratio=post.scale()*Math.min(1.75,devicePixelRatio,Math.sqrt(1700000/(w*h)))
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h;cam.updateProjectionMatrix()
 }
 const tmpM=new T.Matrix4(),X=V(),Y=V(),Z=V(0,0,1),seatQ=new T.Quaternion(),tilted=new T.Quaternion()
 function carMatrix(t,k){
  const s=carS(t.s)[k],a=frame(s-1).p,b=frame(s+1).p,{p,u}=frame(s)
  X.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();Y.set(...u);Z.crossVectors(X,Y).normalize();Y.crossVectors(Z,X)
  return tmpM.makeBasis(X,Y,Z).setPosition(...p)
 }
 // Where a train is drawn: with the transfer section it moves sideways off
 // the ride, then forward onto the storage track.
 function trainOffset(s,t){
  if(t.phase==='br2Hold')return {z:storageZ*s.table.pos,x:0}
  if(t.phase==='shunt'||t.phase==='storage')return {z:storageZ,x:storeTravel*(t.st??1)}
  return {z:0,x:0}
 }
 const lens=(fov,dist)=>Math.min(100,fov*dist**.4)
 function camera(s,role){
  look.fov=0
  cam.fov=60;cam.up.set(0,1,0)
  if(debugCam.free){const f=debugCam.free;cam.position.set(f[0],f[1],f[2]);cam.lookAt(f[3],f[4],f[5]);cam.fov=f[6]||50;cam.updateProjectionMatrix();return}
  const aim=(e,yaw,pitch,fov)=>{
   cam.position.copy(e);look.fov=fov
   const y=look.heading=yaw+look.yaw,p=look.tilt=Math.max(-1.45,Math.min(1.45,pitch+look.pitch))
   cam.lookAt(e.x+Math.sin(y)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(y)*Math.cos(p))
   cam.fov=lens(fov,look.dist)
  }
  if(mode==='booth'){
   // The operator's own eyes, at the desk or out on foot.
   const o=s.op,d=station.console,off=smooth((Math.hypot(Math.max(0,Math.abs(o.x-d.x)-.3),o.z-d.z)-.15)/1.5)
   // Eyes a hand's breadth back at the desk; they drift there on the way in.
   aim(V(o.x,o.y+1.66,o.z+.13*(1-off)),pi+.26,-.43+.35*off,76)
  }else if(mode==='platform'){
   const me=s.crews[Math.max(0,s.playerCrew)]
   aim(V(me.x,(me.y??P)+1.64,me.z),me.side?pi:0,-.2,74)
  }else if(mode==='station'){
   aim(V(station.rear+.45,P+2.05,-5.3),pi/2-.72,-.17,74)
  }else if(mode==='lift'){
   const q=at(zones.chain[0]+36)
   aim(V(q.x-1.5,q.y+2.1,2.7),-pi/2-.12,-.5,66)
  }else if(mode==='hold'){
   aim(V(at(lipS).x-6.6,tw.topY+1.75,-2.7),pi/2-.42,-.3,72)
  }else if(mode==='brakes'){
   aim(V(-23.2,deckY+2.6,3.1),-pi/2-.3,-.22,68)
  }else if(mode==='transfer'){
   // Standing on the section's deck at the panel; it rides across too.
   aim(V(transferSpot.x-.34,deckY+1.62,2.3+storageZ*s.table.pos),.02,-.24,66)
  }else if(mode==='crest'){
   // Standing on the crest deck at the lift panel.
   aim(V(liftSpot.x-.12,tw.topY+1.62,2.62),.02,-.4,68)
  }else if(mode==='power'){
   // In front of the cabinets: the operator's own eyes, or from the door.
   const o=s.op,own=role==='operator'&&o.y<1&&cabs.inside(o)
   if(own)aim(V(o.x,o.y+1.62,o.z+.2),pi,-.22,74);else aim(V(6.25,room.floor+1.62,5.35),-pi/2-.55,-.12,72)
  }else if(mode==='bay'){
   aim(V(bay.x1-.9,deckY+2.5,bay.z1-1.5),-pi/2-.62,-.3,74)
  }else if(mode==='offride'){
   cam.fov=50
   const r=128*look.dist,a=.42+look.yaw
   cam.position.set(Math.sin(a)*r+12,30+look.pitch*60,Math.cos(a)*r)
   cam.lookAt(14,21,0)
  }else if(mode==='pov'){
   const t=s.trains[followTrain]
   const m=carMatrix(t,0).clone(),off=trainOffset(s,t)
   m.elements[12]+=off.x;m.elements[14]+=off.z
   const eye=V(seatX+.15,seatY+1.69,seatZ(seatPick)).applyMatrix4(m)
   const fwd=X.clone(),upv=Y.clone()
   const dir=fwd.clone().applyAxisAngle(upv,look.yaw).applyAxisAngle(Z,look.pitch+.08)
   seatQ.setFromAxisAngle(up,look.yaw).premultiply(tilted.setFromRotationMatrix(tmpM.makeBasis(Z,Y,X.clone().negate())))
   cam.position.copy(eye);cam.up.copy(upv);cam.lookAt(eye.clone().add(dir));cam.fov=84*look.dist**.3
   cam.updateProjectionMatrix();return
  }else{
   const t=s.trains[followTrain],{p}=frame(carS(t.s)[1]),off=trainOffset(s,t)
   const back=V(-Math.cos(look.yaw)*22*look.dist,6+look.pitch*25,Math.sin(look.yaw)*22*look.dist+14*look.dist)
   const c=V(p[0]+off.x,p[1],p[2]+off.z)
   cam.position.copy(c).add(back);cam.lookAt(c)
  }
  cam.up.set(0,1,0)
  cam.updateProjectionMatrix()
 }

 // ---- Drawing.
 let snapAt=0,doorOpen=0,shadowDue=false,shadowMode=''
 const focus=V(),ridgeTop=building.ridge
 let adapt=1
 function draw(s,role,ui={}){
  resize()
  const now=performance.now(),ms=now-last;last=now;lod.frame=vr.on?lod.frame+1:0
  const t=s.time
  camera(s,role)
  if(vr.on)vr.follow(cam,mode==='pov'&&!debugCam.free?seatQ:null)
  // The eye opens up under the station roof, as the cameras do.
  {
   const c=cam.position,d=Math.max(building.x0-3.5-c.x,c.x-building.x1-3,building.z0-c.z,c.z-building.z1,c.y-ridgeTop,0),want=1+(mode==='booth'?.05:.8)*Math.max(0,1-d/3)
   adapt+=(want-adapt)*(steady||ms>900?1:1-Math.exp(-ms/450));renderer.toneMappingExposure=adapt
  }
  // Sun and sky.
  const day=s.daylight??1,storm=!!s.weatherHold,flash=steady?0:Math.max(0,1-(t-(s.flashAt??-9))*3)
  sky.material.uniforms.daylight.value=day*(storm?.55:1);sky.material.uniforms.rain.value=storm?1:0;sky.material.uniforms.time.value=t
  const solar=pi*((s.hour??12)-5.5)/15,sunlight=sky.material.uniforms.sun.value
  sunlight.set(-Math.cos(solar),Math.max(.06,.91*Math.sin(solar)),.43).normalize()
  sun.color.setRGB(1,.6+.32*day,.36+.47*day)
  sun.intensity=day*(storm?.65:1.6+1.88*sunlight.y);fill.intensity=.3+.74*day+flash*1.9
  scene.fog.color.setRGB(.038+.51*day,.061+.612*day,.104+.7*day)
  for(const l of lanterns)l.emissiveIntensity=day<.6?2.4:.15
  // Moving machinery.
  tw.update(s);tpanel.update(s);lpanel.update(s);shop.update(s)
  for(const f of fans)f.rotation.y+=ms/1000*3
  {
   wash+=((s.sequence||s.clearing?1:0)-wash)*(1-Math.exp(-ms/500))
   for(const l of washLights){l.color.copy(lampWarm).lerp(lampRed,wash);l.intensity=4.5+4.5*wash}
  }
  // The front platform: each leaf's outer edge folds down, the leaf slides
  // under the concrete, then the gate leaves swing forward.
  {
   const part=floorParts(s.floor)
   for(const f of leaves)placeLeaf(f,part.fold,part.slide)
   for(const g of gateLeaves)g.leaf.rotation.y=g.side*(1-smooth(part.gate))*pi/2*-1
  }
  // The attendant panels: E-stops in or out, ENABLE lamps, the air gate switch.
  {
   const blink=Math.floor(t*2.5)%2===0,lit=s.enables
   for(const [id,pp] of Object.entries(panelParts)){
    // ENABLE flashes once every restraint is verified, steady while held.
    pp.set(s.panels[id],!s.gremlins.lamps[id]&&(lit[id]||s.enableWanted(id)&&blink),1-Math.exp(-ms/45))
   }
   if(now>checkScreen.next){checkScreen.next=now+250;paintCheck(s)}
  }
  // Gates.
  gates.forEach((g,i)=>g.rotation.y=-smooth(s.gates[i])*1.5)
  // Trains.
  const detail=[1,1.2,1.5,1.85][lod.level]
  cast.begin()
  s.trains.forEach((tr,ti)=>{
   const cars=trains[ti],off=trainOffset(s,tr),busy=cast.busy(s,tr)
   cars.forEach((c,k)=>{
    const m=carMatrix(tr,k)
    m.elements[12]+=off.x;m.elements[14]+=off.z
    c.car.matrix.copy(m);c.car.matrixWorldNeedsUpdate=true
    c.seats.forEach((sc,i)=>{
     const x=tr.seats[k*SEATS+i],p=x.p
     // The restraint (h 0 up, 1 down) and the belt.
     // It comes down on the rider's own body, and the bib lies on it.
     const far=cam.position.distanceTo(focus.set(m.elements[12],m.elements[13],m.elements[14]))*detail
     const on=p&&far<=110&&p.state!=='leave'&&p.state!=='board',fit=p&&far<=110?cast.fit(p,t,!on):null
     const turn=closedOn(x,fit),b=bibAt(fit,turn)
     sc.turned=turn;sc.pose(turn,x);sc.bib(b.knots,b.wide)
     if(!on)return
     cast.rider(p,x,k*SEATS+i,sc.seat,turn,fit,tr,t,far,!(mode==='pov'&&ti===followTrain&&k===0&&i===seatPick),busy)
    })
   })
   // Wheels turn with the track run over; the dogs lie folded except where
   // the chain or the anti-rollback rack is under them.
   const cs=carS(tr.s),flat=off.x||off.z
   cars.gear.update(cars,tr.s,g=>{const x=cs[g.k]+g.x;return !flat&&(g.chain?x>zones.chain[0]&&x<chainEnd-.1:x>tw.rack[0]&&x<tw.rack[1])},ms/1000)
  })
  cast.endRiders()
  // The exit gates in the fence swing away from people walking out.
  {
   for(const e of exitGates){
    const by=[...s.walkers,s.op,...s.crews].some(p=>Math.abs(p.x-e.x)<.75&&p.z>station.fenceZ-1&&p.z<station.fenceZ+.7)
    e.open+=((by?1:0)-e.open)*(1-Math.exp(-ms/(by?160:420)));e.g.rotation.y=-1.35*smooth(e.open)
   }
   // The booth door swings out ahead of whoever comes to it from either side.
   const through=[s.op,...s.crews].some(q=>Math.abs((q.y??P)-P)<.5&&Math.abs(q.x-booth.x0)<1.35&&Math.abs(q.z-(booth.door.z0+booth.door.z1)/2)<.7)
   doorOpen+=((through?1:0)-doorOpen)*(1-Math.exp(-ms/(through?130:420)));door.rotation.y=1.5*smooth(doorOpen)
   }
  cast.draw(s,t,{mode,trains,ui,eyes:mode==='booth'||mode==='power'&&role==='operator'&&s.op.y<1&&cabs.inside(s.op)})
  {
   // The booth's lamp lights the room under it while the camera is in there.
   const down=cabs.update(s,cam,ms,[s.op,cast.fieldAt]),h=boothLamp.userData.home
   if(down)boothLamp.position.set(Math.max(room.x0+1,Math.min(room.x1-1,cam.position.x)),room.ceil-.25,4.35);else boothLamp.position.copy(h)
   const on=s.boothLight
   for(const m of boothLight.shady.values())m.aoMapIntensity=.92-.4*day
   boothLamp.intensity=down?1.7:on?1.35:0;boothLight.glow.emissiveIntensity=on?1:0;boothLight.lever.rotation.z=on?.5:-.5;boothLight.hit.label='Light switch · '+(on?'turn the light off':'turn the light on')
  }
  {
   const e=s.packWork??s.evac,by=s.packWork?.by,mine=by==='op'?mode==='booth':by!=null&&by===s.playerCrew&&mode==='platform'
   gear.update(s,{cars:e&&trains[e.train],hand:()=>cast.pack.on?cast.pack:null,mine,t})
  }
  // Cubbies: guests' bags.
  bags.forEach(m=>{m.visible=false})
  {const n=[0,0,0];for(const b of s.binItems){const r=b.row??0,k=n[r]++;if(k<8)bags[cubbySlots.findIndex((q,i)=>q.row===r&&i%8===k)].visible=true}}
  // In a headset the slow jobs take turns, one to a picture: shadows, the
  // monitor, the operator's screen (only while it is being looked at).
  if(vr.on){
   const near=mode==='booth'&&focus.copy(panel.mount.getWorldPosition(focus)).sub(cam.position).dot(cam.getWorldDirection(flatN))>.25*focus.length()
   panel.update(s,ui,near?300:3000,vr.turn===2)
  }else panel.update(s,ui)
  if(!vr.on||vr.turn===1)cctv.update(s,vr.on?200+100*vr.level:0,vr.on?vr.single:null);locks.update(s,cam,ms)
  sky.position.copy(cam.position)
  const wide=mode==='offride'||mode==='follow'||mode==='hold'||mode==='lift'
  if(mode==='follow'){const {p}=frame(carS(s.trains[followTrain].s)[1]);followShadow(sun,V(p[0],Math.max(6,p[1]*.6),p[2]),62)}
  else followShadow(sun,wide?V(cam.position.x*.3,10,0):V(cam.position.x-2,cam.position.y,cam.position.z),wide?90:26)
  sun.position.copy(sun.target.position).addScaledVector(sunlight,160)
  // The sun's shadows every second frame, unless the view itself is racing
  // along or has just changed.
  shadowDue=mode!==shadowMode||(vr.on?vr.turn===0:mode==='follow'||mode==='pov'||steady||!shadowDue);shadowMode=mode
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=shadowDue
  // Buttons and engraving nobody could make out from here.
  for(const q of small)q.g.visible=cam.position.distanceTo(q.g.getWorldPosition(focus))<q.within
  if(vr.on){vr.aim(cam,ui.aim?.text??'',sight(ui.aim?.kind));refresh(scene);vr.render()}else{refresh(scene);post.render(ms,now/1000)}
 }
 // Bags in the cubbies, one per stored item.
 const bags=cubbySlots.map((q,i)=>{
  const m=new T.Mesh(new RoundedBoxGeometry(.26,.18,.22,2,.04),M([0x283a5a,0x5a2830,0x2f4a2a,0x4a3a28,0x222222][i%5],.8,.05,null))
  m.position.set(q.x,q.y+.1,q.z);m.visible=false;stationGroup.add(m);return m
 })
 // Metres along the view to the plane of a flat thing.
 const gaze=V(),flatN=V()
 function planeAt(o){
  o.getWorldPosition(focus);flatN.set(0,0,1).transformDirection(o.matrixWorld);cam.getWorldDirection(gaze)
  const k=gaze.dot(flatN),d=k?focus.sub(cam.position).dot(flatN)/k:1;return d>.15&&d<4?d:1
 }
 // How far away what stands in the middle of the view is.
 const sight=kind=>kind==='desk'?planeAt(panel.root):kind==='cctv'?planeAt(cctv.head):['wall','cabinet','lock'].includes(kind)?.62:1.6
 // Pointer picking for the attendant: the nearest gate or seat on screen.
 const proj=V()
 function pickPlatform(s,nx,ny){
  const me=s.crews[s.playerCrew]
  if(!me||mode!=='platform')return null
  let best=null,bd=.07
  const tryAt=(x,y,z,hit)=>{
   proj.set(x,y,z)
   if(proj.distanceTo(cam.position)>9)return
   proj.project(cam);if(proj.z>1)return
   const d=Math.hypot(proj.x-nx,(proj.y-ny)/cam.aspect*1)
   if(d<bd){bd=d;best=hit}
  }
  for(const [id,P0] of Object.entries(station.panels)){
   const out=id.startsWith('front')?-1:1,b=k=>{const q=pressSpot(P0,k);return [P0.at.x+out*q.z,P+panelAt(P0)+q.y,P0.at.z]}
   for(const button of ['estop','stationStop'])tryAt(...b(button),{kind:'panel',k:{id,button}})
   if(id===me.panel)tryAt(...b('enable'),{kind:'panel',k:{id,button:'enable'}})
   if(P0.airGates&&id===me.panel)tryAt(...b('airGates'),{kind:'panel',k:{id,button:'airGates'}})
  }
  const st=s.stationTrain
  const shut=s.shutSeats
  if(st)for(let k=0;k<CARS*SEATS;k++){
   const x=st.seats[k],mine=s.seatsFor(me).includes(k),kind=mine?s.jammed(x)?'belt':x.dirty&&!x.p?'clean':shut.includes(k)?'open':'check':null
   if(kind)tryAt(rowOffset(Math.floor(k/SEATS))+seatX+.25,P+1.17,seatZ(k%SEATS),{kind,k})
  }
  s.lanes.forEach((l,r)=>{for(const w of l.slice(0,SEATS+2))tryAt(w.x,P+1.25,w.z,{kind:'measure',k:{r,id:w.id}})})
  return best
 }

 return {
  draw,cam,renderer,panel,
  setMode(m){mode=m;look.yaw=look.pitch=0;look.dist=1},
  get mode(){return mode},
  get heading(){return vr.on?vr.heading:look.heading??0},
  vr,
  // The body turned by so much (left is positive), for a headset.
  turn(a){look.yaw+=a},
  // Its shaders, before the first frame.
  warm:async()=>{await everybody();await vr.warm(cam)},
  walk:{stairX:tw.stairX,stairY:tw.stairY},
  setSeat(i){seatPick=i},
  setTrain(i){followTrain=i},
  set steady(on){steady=on},
  // Zoomed in, the same drag turns the view less.
  drag(dx,dy){const k=look.fov?cam.fov/look.fov:1;look.yaw-=dx*.004*k;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch-dy*.003*k))},
  // Toward the pointer (nx, ny from -1 to 1): what is under it stays there.
  zoom(k,nx=0,ny=0){
   if(vr.on&&look.fov)return
   const was=look.dist;look.dist=Math.max(look.fov?.01:.07,Math.min(2.5,was*k))
   if(!look.fov)return
   // The pointer's ray at the old zoom, then the heading and tilt that put it
   // back under the pointer at the new one.
   const at=d=>{const h=Math.tan(lens(look.fov,d)*pi/360);return [nx*h*cam.aspect,ny*h]},y=look.heading,p=look.tilt,[a,b]=at(was),[c,d]=at(look.dist)
   const flat=(v,p)=>Math.cos(p)-v*Math.sin(p),azimuth=y-Math.atan2(a,flat(b,p)),rise=(Math.sin(p)+b*Math.cos(p))/Math.hypot(1,a,b)
   const p1=Math.asin(Math.max(-1,Math.min(1,rise*Math.hypot(1,c,d)/Math.hypot(1,d))))-Math.atan(d),y1=azimuth+Math.atan2(c,flat(d,p1))
   const tilt=Math.max(-1.2,Math.min(1.2,look.pitch+p1-p))-look.pitch;look.pitch+=tilt;look.tilt+=tilt
   const turn=Math.atan2(Math.sin(y1-y),Math.cos(y1-y));look.yaw+=turn;look.heading+=turn
  },
  // The eyes toward a point, a share k of the way there; returns what is left.
  // In a headset the head does that: only the body turns, at once, and only
  // for something well to the side.
  face(p,k){
   const dx=p.x-cam.position.x,dz=p.z-cam.position.z
   if(vr.on){
    const a=Math.atan2(dx,dz)-vr.heading,d=Math.atan2(Math.sin(a),Math.cos(a)),now=performance.now()
    if(Math.abs(d)>.8&&now-snapAt>900){snapAt=now;look.yaw+=Math.round(d/(pi/6))*pi/6}
    return 0
   }
   if(!look.fov)return 0
   const y=Math.atan2(dx,dz)-look.heading,d=Math.atan2(Math.sin(y),Math.cos(y)),h=Math.atan2(p.y-cam.position.y,Math.hypot(dx,dz))-look.tilt
   look.yaw+=d*k;look.heading+=d*k;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch+h*k));look.tilt+=h*k
   return Math.abs(d)*(1-k)
  },
  setQuality(q){post.setMode(q)},
  get quality(){return post.mode},
  // The desk under the pointer (operator, booth view).
  pick(nx,ny,page){if(mode!=='booth')return null;return panel.pick(nx,ny,cam,page,vr.on)},
  // The operator of a maintenance panel under the pointer.
  pickCabinet(nx,ny){return mode==='power'||mode==='booth'?cabs.pick(nx,ny,cam):null},
  // The LOCKOUT switches and their holders.
  pickLock(nx,ny){return ['booth','power','platform'].includes(mode)?locks.pick(nx,ny,cam):null},
  pickWall(id,nx,ny){return mode===id||mode==='booth'?(id==='crest'?lpanel:tpanel).pick(nx,ny,cam):null},
  liftSpot,
  lightAt:boothLight.at,
  pickMonitor(nx,ny){return mode==='booth'?cctv.pick(nx,ny)??cctv.pickThing(nx,ny):null},
  toggleMonitor(i){cctv.toggle(i)},
  pickPlatform,
  debug:{post,trains,scene,world,cam:debugCam,look}
 }
}
