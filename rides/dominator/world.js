import {pullPose} from './inspection.js'
import {limit,spacing} from './queue.js'
import {site} from './site.js'
import {createDesk,attendantPanel} from './desk.js'
import {layout,starts,rows,pos,passengerRoute,dist,crewZone} from './platform.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {smooth} from './sim.js'
import {SUN,skyMaterial,environment,weather,grassTexture,pavingTexture,worldMapped,pipeline,followShadow} from '../../engine/look.js'
import {foliage} from '../../engine/foliage.js'
import {Person,walkPose,standPose,crewPose,lookFor,crewVariant} from '../../engine/people.js'
import {poseRider,tongue} from '../../engine/rider-pose.js'
import {walkoffProgress} from './riders.js'
const pi=Math.PI, tau=2*pi, white=0xeff2ed, navy=0x123159, steel=0x8d9eaa, dark=0x18212b, red=0xef3317, gold=0xffb50b
const V=(...a)=>new T.Vector3(...a)
export function world(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
 let quality=new URLSearchParams(location.search).get('quality')
 try{quality??=localStorage.getItem('dominator-graphics')}catch{}
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.045,660)
 scene.background=new T.Color(0xb9d2e8);scene.fog=new T.FogExp2(0xc3d6e8,.0029)
 scene.environment=environment(renderer)
 const sun=new T.DirectionalLight(0xfff0dc,3.5)
 sun.castShadow=true;sun.position.copy(SUN).multiplyScalar(60);scene.add(sun,sun.target)
 const big=renderer.capabilities.maxTextureSize>=8192&&!/Mobi|Android/i.test(navigator.userAgent)&&quality!=='fast'
 sun.shadow.mapSize.set(big?4096:2048,big?4096:2048);sun.shadow.normalBias=.012;sun.shadow.bias=-.0001;sun.shadow.radius=2.2
 const fill=new T.HemisphereLight(0xcfe3ff,0x5f6a4c,.38);scene.add(fill)
 const sky=new T.Mesh(new T.SphereGeometry(470,48,24),skyMaterial())
 sky.renderOrder=-1;sky.frustumCulled=false
 scene.add(sky)
 const streaks=new Float32Array(3200*6)
 for(let i=0;i<streaks.length;i+=6){
  const x=50*Math.sin(137.26*i),y=(i*.179)%76,z=45*Math.cos(12.397*i)
  streaks.set([x,y,z,x+.038,y-.21,z+.016],i)
 }
 const drops=new T.BufferGeometry()
 drops.setAttribute('position',new T.BufferAttribute(streaks,3))
 const rain=new T.LineSegments(drops,new T.LineBasicMaterial({color:0xd7edf9,transparent:true,opacity:.38,depthWrite:false}))
 rain.frustumCulled=false;rain.visible=false;scene.add(rain)
 const post=pipeline(renderer,scene,cam,{quality})
 const flora=foliage()
 function bushAt(parent,x,y,z,rx,ry,rz,tint){
  parent.updateWorldMatrix(true,false)
  const p=parent.localToWorld(V(x,y,z));flora.bush(p.x,p.y,p.z,rx,ry,rz,tint)
 }
 function treeAt(parent,x,y,z,h){
  parent.updateWorldMatrix(true,false)
  const p=parent.localToWorld(V(x,y,z));flora.tree(p.x,p.y,p.z,h)
 }
 let seed=39;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const place=(p,obj,x=0,y=0,z=0)=>{p.add(obj);obj.position.set(x,y,z);return obj}
 const group=(p,...pos)=>place(p,new T.Group(),...pos)
 const remote=group(scene)
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,16,12),pipe=new T.CylinderGeometry(1,1,1,18),leaf=new T.DodecahedronGeometry(1,1)
 const materials=new Map()
 // Lathe-turned body parts: unit width and height, scaled per figure like the boxes they replace.
 const lathe=(pts,seg=20)=>new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y-.5)),seg)
 function mesh(p,geo,c,x,y,z,w=1,h=1,d=1){
  if(!materials.has(c))materials.set(c,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:c===steel?.32:.64,metalness:c===steel?.42:.05}))
  const m=place(p,new T.Mesh(geo,materials.get(c)),x,y,z);m.scale.set(w,h,d);m.castShadow=m.receiveShadow=true;return m
 }
 const box=(p,c,...a)=>mesh(p,cube,c,...a)
 const ball=(p,c,...a)=>mesh(p,sphere,c,...a)
 const cyl=(p,c,x,y,z,r,h)=>mesh(p,pipe,c,x,y,z,r,h,r)
 const rounds={}
 function pad(p,c,x,y,z,w,h,d,r=.05){
  const k=[w,h,d,r].join();return mesh(p,rounds[k]??=new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
 }
 function rod(p,c,r,a,b,square=false){
  const u=V(...a),v=V(...b),dir=v.clone().sub(u),mid=u.lerp(v,.5)
  let obj=mesh(p,square?cube:pipe,c,...mid.toArray(),r,dir.length(),r)
  obj.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return obj
 }
 function decal(draw,w=1024,h=256){
  let el=document.createElement('canvas');el.width=w;el.height=h
  let ctx=el.getContext('2d');draw(ctx,w,h)
  let map=new T.CanvasTexture(el);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace
  return new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.58})
 }
 const hazard=decal((c,w,h)=>{c.fillStyle='#ffc21e';c.fillRect(0,0,w,h);c.fillStyle='#1e2732';c.transform(1,0,-.6,1,0,0);for(let i=0;i<18;i++)c.fillRect(i*64,0,32,h)},1024,64)
 const textMat=(str,bg,fg)=>decal((c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.font='bold 145px Arial';c.textAlign='center';c.fillStyle=fg;c.fillText(str,w/2,180,w-70)})
 const parkMat=decal((c,w,h)=>{
 c.clearRect(0,0,w,h);c.fillStyle='#183986';c.strokeStyle='white';c.lineWidth=8;c.font='bold 180px Georgia';c.textAlign='center'
 for(let [name,y] of [['Dorney',165],['Park',339]]){c.strokeText(name,w/2,y);c.fillText(name,w/2,y)}
 },710,370);parkMat.side=T.FrontSide;parkMat.alphaTest=.46
 const face=(p,mat,x,y,z,w,h)=>mesh(p,new T.PlaneGeometry(w,h),mat,x,y,z)
 const side=(p,i)=>{let g=group(p);g.rotation.y=i*pi/2;return g}
 // Baked speckle and trowel streaks stay fixed to the concrete as the player moves.
 const concrete=decal((c,w,h)=>{
  c.fillStyle='#c1c3c1';c.fillRect(0,0,w,h)
  for(let k=0;k<35000;k++){
   c.fillStyle=k%3?'rgba(46,38,28,.070)':'rgba(255,254,238,.20)'
   c.fillRect(rand()*w,rand()*h,.6+rand()*1.6,.5+rand()*1.2)
  }
  for(let j=0;j<130;j++){
   c.fillStyle='rgba(96,77,46,.034)';c.fillRect(rand()*w,rand()*h,12+rand()*100,1.15)
  }
 },512,512)
 concrete.map.wrapS=concrete.map.wrapT=T.RepeatWrapping;concrete.map.repeat.set(6,6);concrete.roughness=.91
 // Queue guests and midway traffic: skinned people pooled per body variant, so a
 // ticket keeps the same person from the line to the car and back out.
 function crowd(){
  const pool=new Map(),used=new Map()
  function take(k){
   let list=pool.get(k);if(!list)pool.set(k,list=[])
   const n=used.get(k)||0;used.set(k,n+1)
   if(n<list.length)return list[n]
   const fig=new Person(k);scene.add(fig.root);list.push(fig);return fig
  }
  let frame=0
  return (states,eye)=>{
   used.clear();frame++
   const time=states[0].time
   const passers=Array.from({length:22},(_,i)=>{
    const direction=i%2?1:-1,progress=(time*(1.07+.17*(i%3))+i*17.3)%66-33
    return {id:2000+i,d:-progress,v:1.12,spot:{x:progress*direction,z:13.3+.67*(i%4),heading:direction*pi/2}}
   })
   for(const s of states)for(const person of [...s.line.people,...s.line.fast.map(p=>({...p,spot:s.line.fastSpot(p.d)})),...(s.drop?[]:passers)]){
    if(s.line.hideFront&&person===s.line.people[0])continue
    const {id,d,v}=person,{x,z,heading}=person.spot||s.line.path.at(d),t=s.time
    const ticket=id+(s.drop?17:0),fig=take(lookFor(ticket,person))
    fig.root.visible=true
    fig.root.position.set(x,-.235,z);fig.root.rotation.y=heading
    // Distant guests: no shadow pass, and their pose is refreshed at a third
    // of the frame rate. The skeleton solve is the crowd's main CPU cost.
    const far=Math.hypot(x-eye.x,z-eye.z)
    if(fig.mesh)fig.mesh.castShadow=far<26
    if(far>34&&(frame+ticket)%3&&fig.posed)continue
    fig.posed=true
    const speed=Math.min(1,v/1.22)
    // Some of the line passes the wait on a phone.
    const phone=!speed&&ticket%5===1
    fig.hold(phone?'phone':person.item&&person.item!=='pocket phone'&&person.item!=='hat'?person.item:null)
    fig.transitionTo(speed>.05?'walk':phone?'phone':'stand',t,ticket)
    if(speed>.05)walkPose(fig,-d*5.4,speed)
    else standPose(fig,t,id,phone?{look:0,nod:.42,arms:{R:{hand:V(-.09,fig.rest[3].y-.2,.3),elbow:V(-.6,-.7,-.3),fingers:'phone',fdir:V(.35,.9,.3),palm:V(.6,.22,-1)},L:{swing:.02,out:.02}}}:{})
   }
   for(const [k,list] of pool)for(let i=used.get(k)||0;i<list.length;i++)list[i].root.visible=false
  }
 }
 // Webbing is pinned to the seat at one end and to the bar at the other.
 const webbing=decal((c,w,h)=>{
  c.fillStyle='#ecaa15';c.fillRect(0,0,w,h)
  for(let x=0;x<w;x+=4){
   c.fillStyle=x%8?'#70421636':'#fff4c243'
   c.fillRect(x,0,2,h)
  }
  for(let y=0;y<h;y+=4){
   c.fillStyle=y%8?'#291b002e':'#fff6be30'
   c.fillRect(0,y,w,2)
  }
  for(let x of [6,w-9])for(let y=1;y<h;y+=12){
   c.fillStyle='#ffea9b';c.fillRect(x,y,3,8)
  }
 },128,512)
 webbing.side=T.DoubleSide;webbing.roughness=.94
 const hitMat=new T.MeshBasicMaterial({visible:false})
 function tower(drop){
 const inspectionTargets=[]
 function grip(parent,i,part,x,y,z,w,h,d){
  const m=box(parent,hitMat,x,y,z,w,h,d)
  m.userData={i,part};m.castShadow=false
  inspectionTargets.push(m);return m
 }
 const x0=drop?5.32:-5.32,base=group(scene,x0,0,0),car=group(scene,x0,0,0),color=drop?0x098e89:0xc81c2c,paint=drop?'#078681':'#c31428'
 const banner=decal((c,w,h)=>{
  c.fillStyle=paint;c.fillRect(0,0,w,h)
  for(let i=0;i<95;i++){c.fillStyle='rgba(255,255,255,.046)';c.fillRect(0,Math.random()*h,w,2)}
  for(let off of [-134,134]){
   c.save();c.translate(w/2+off,h/2);if(drop)c.rotate(pi)
   c.beginPath();c.moveTo(-72,254);c.lineTo(-72,-114);c.lineTo(-141,-114);c.lineTo(0,-268);c.lineTo(141,-114);c.lineTo(72,-114);c.lineTo(72,254);c.closePath()
   c.fillStyle='#ffdf0a';c.fill();c.restore()
  }
  c.translate(w/2,h/2);c.rotate(-.06);c.font='italic 1000 130px Arial';c.textAlign='center';c.lineJoin='round'
  for(let [t,l] of [['#fff',27],['#0c287d',19]]){c.strokeStyle=t;c.lineWidth=l;c.strokeText('DOMINATOR',0,45,910)}
  c.fillStyle='#fff';c.fillText('DOMINATOR',0,45,910)
 },1024,676)
 const corner=decal((c,w,h)=>{
  c.fillStyle=paint;c.fillRect(0,0,w,h);c.fillStyle='white';c.font='bold 86px Georgia';c.textAlign='center'
  c.fillText('Dorney',w/2,273);c.fillText('Park',w/2,358)
  c.strokeStyle='white';c.lineWidth=7;c.strokeRect(135,60,131,125);c.beginPath();c.moveTo(143,166);c.bezierCurveTo(204,-30,215,211,262,132);c.stroke()
 },400,460)
 // Central cylinders, cables, continuous guide rails, repeating steel bays.
 cyl(base,color,0,29,0,.417,58)
 let controls,loadGate,pedestal,hardware,button
 const bars=[],riders=[],gates=[],belts=[],rams=[],sheaves=[]
 const targets=[],target=(p,k,x,y,z,w,h,d)=>{
  let m=box(p,new T.MeshBasicMaterial({visible:false}),x,y,z,w,h,d)
  m.userData.key=k;m.castShadow=false;targets.push(m)
 }
 const zone=crewZone(drop)
 for(let i=0;i<4;i++){
  let a=side(base,i),b=side(car,i)
  cyl(a,white,.73,29,.73,.112,58);cyl(a,0xffcb26,0,29,.565,.135,58)
  cyl(a,steel,.86,29,.86,.047,58);cyl(a,dark,.35,29,.82,.018,58)
  for(let j=0;j<29;j++){
   let y=j*2
   box(a,white,0,y+.08,.73,1.55,.105,.095)
   rod(a,white,.093,[-.73,y+(j%2?2:0),.73],[.73,y+(j%2?0:2),.73],true)
   box(a,0xabbac5,.73,y+.08,.73,.26,.18,.26)
  }
  box(a,white,0,57.9,.88,1.94,.31,.21)
  for(let x of [-.35,.35]){
   const pulley=group(a,x,57.47,.68)
   sheaves.push(pulley)
   cyl(pulley,steel,0,0,0,.295,.125).rotation.z=pi/2
   box(pulley,gold,.067,.16,0,.012,.23,.042)
   cyl(a,dark,x,28.7,.972,.013,57.4)
   cyl(a,dark,x,28.7,.388,.013,57.4)
  }
  // One telescoping support per face. The number and placement are illustrative.
  const ram=group(a,0,0,1.41);rams.push(ram)
  cyl(a,navy,0,.148,1.41,.146,.295)
  cyl(a,steel,0,.29,1.41,.16,.043)
  cyl(ram,steel,0,.312,0,.089,.2)
  cyl(ram,dark,0,.412,0,.14,.031)
  box(b,steel,0,.455,1.41,.37,.055,.38)
  for(const u of [-.12,.12])cyl(a,steel,u,.042,1.41,.026,.084)
  const wide=i%2===0,half=wide?1.43:.802,dep=wide?1.27:1.54
  const shell=group(b,0,0,dep-1.27)
  shell.scale.x=half/1.14
  box(shell,white,0,1.77,1.048,2.27,2.73,.24)
  box(shell,white,0,2.91,1.48,2.3,1.72,.08)
  face(shell,banner,0,2.91,1.525,2.23,1.64)
  box(shell,white,0,.567,1.23,2.29,.28,.38)
  let edge=group(b,wide?1.608:1.152,2.91,wide?1.152:1.608);edge.rotation.y=wide?1.12:.45;edge.scale.x=1.46
  box(edge,white,0,-.54,0,.562,2.74,.064);face(edge,corner,0,0,.034,.516,1.635)
  box(edge,color,0,-1.29,.038,.483,.815,.012)
  for(let u of [-1.133,1.133]){
   box(shell,white,u,2.22,1.526,.052,3.1,.06)
   rod(shell,white,.022,[u,3.7,1.51],[u,4.33,1.51])
   rod(shell,white,.023,[u,3.81,1.51],[u,4.3,1.8])
   for(let y of [2.12,2.75,3.36,3.646])cyl(shell,dark,u,y,1.56,.017,.012).rotation.x=pi/2
  }
  for(let h of [3.76,4.32])rod(shell,white,.024,[-1.14,h,1.51],[1.14,h,1.51])
  for(let u of [-.8,.8]){
   cyl(shell,dark,u,3.92,1.14,.122,.155).rotation.z=pi/2
   box(shell,steel,u,3.762,1.02,.18,.41,.159)
  }
  for(let x of [-1.13,1.13]){
   box(shell,steel,x,1.37,1.185,.1,1.96,.12)
   for(let y of [.56,1.94,2.39])cyl(shell,dark,x,y,1.25,.056,.04).rotation.x=pi/2
   for(let y of [.81,1.77])cyl(shell,steel,x,y,1.25,.09,.08).rotation.x=pi/2
  }
  for(let j=0;j<rows[i];j++){
   let id=starts[i]+j,l=layout[id],seat=group(b,l.u,0,l.depth)
   const belt=group(seat,0,.763,.659);belts.push(belt)
   const strip=new T.PlaneGeometry(.064,.205,1,16)
   const strap=mesh(belt,strip,webbing,0,0,0)
   strap.frustumCulled=false
   const buckle=group(belt,0,.211,.018)
   pad(belt,0x202023,0,.008,0,.095,.036,.041,.006)
   pad(buckle,steel,0,-.004,0,.099,.067,.042,.009)
   pad(buckle,0x25262a,0,-.004,.023,.088,.052,.014,.004)
   pad(buckle,0xa4291e,0,.002,.033,.059,.027,.01,.004)
   for(const d of [-1,1])cyl(buckle,steel,d*.038,-.021,.032,.004,.006).rotation.x=pi/2
   // Tongue and release hardware remain readable from both directions.
   box(buckle,steel,0,.043,-.005,.045,.043,.008)
   box(buckle,0x141618,0,.052,-.01,.024,.012,.004)
   pad(buckle,dark,0,-.003,-.023,.075,.038,.006,.003)
   for(const d of [-1,1])cyl(buckle,steel,d*.027,-.003,-.029,.006,.008).rotation.x=pi/2
   const target=grip(belt,id,'belt',0,.116,.018,.129,.256,.12)
   const attr=strip.attributes.position
   let last=-1
   belt.userData.buckle=buckle
   belt.userData.deform=(load,side,bar,q,offset)=>{
    if(!load&&!bar&&!offset&&last===q)return
    last=!load&&!bar&&!offset?q:-1
    const lift=.57*bar,out=.63*bar
    const end=tongue(q,offset)
    end.y+=lift;end.z+=out
    buckle.position.copy(end)
    buckle.rotation.x=-(1-q)*2.92
    target.position.set(end.x,end.y*.57,end.z*.77)
    target.scale.y=q===1?1:.92
    for(let j=0;j<=16;j++){
     const t=1-j/16,flex=Math.sin(Math.PI*t),bend=flex*flex
     const u=end.x*t+side*.039*load*bend,v=end.y*t-.018*load*bend
     const z=end.z*t+(.012+.063*Math.sin(pi*q))*flex+.054*load*bend
     for(let k=0;k<2;k++)attr.setXYZ(j*2+k,u+(k-.5)*.064,v,z)
    }
    attr.needsUpdate=true;strip.computeVertexNormals()
   }

   pad(seat,dark,0,1.28,-.005,.626,1.37,.24,.09)
   pad(seat,0x1d2530,0,1.35,.102,.53,1.04,.178,.08).rotation.x=-.095
   pad(seat,0x0e1a28,0,1.74,.161,.395,.36,.137,.06)
   pad(seat,dark,0,.704,.267,.596,.2,.65,.08)
   pad(seat,0x121722,0,.797,.306,.54,.115,.554,.054)
   for(let x of [-.265,.265]){
    pad(seat,dark,x,1.18,.14,.103,.88,.31)
    pad(seat,dark,x,.839,.33,.101,.19,.55)
    cyl(seat,steel,x,1.71,.082,.085,.09).rotation.z=pi/2
   }
   let arm=group(seat,0,1.69,.105);bars.push(arm)
   grip(arm,id,'bar',0,-.62,.501,.374,.164,.191)
   for(let x of [-.208,.208]){
    grip(arm,id,'bar',x,-.349,.491,.163,.503,.209)
    grip(arm,id,'bar',x,-.06,.303,.16,.2,.247)
    const path=new T.CatmullRomCurve3([[x,0,0],[x,.024,.235],[x,-.08,.365],[x,-.35,.427],[x*.8,-.595,.46],[x*.43,-.625,.474]].map(v=>V(...v)))
    mesh(arm,new T.TubeGeometry(path,22,.074,12,false),0x242733,0,0,0)
    rod(arm,steel,.022,[x,-.234,.49],[x,-.444,.558])
    for(const y of [-.234,-.444])rod(arm,steel,.023,[x,y,.43],[x,y,y<-.3?.56:.5])
   }
   pad(arm,0x252931,0,-.624,.476,.34,.15,.151)
   pad(arm,dark,0,-.632,.56,.119,.102,.039,.012)
   pad(arm,steel,0,-.649,.582,.109,.059,.02,.007)
   pad(arm,0x07090a,0,-.658,.596,.077,.022,.011,.002)
   for(let x of [-.05,.05])box(arm,0xffbf22,x,-.659,.597,.009,.032,.008)
   for(let d of [-1,1]){
    cyl(arm,steel,d*.11,-.62,.552,.012,.015).rotation.x=pi/2
    box(seat,steel,d*.195,.571,.207,.052,.091,.599)
    cyl(seat,steel,d*.19,.59,.548,.017,.03).rotation.x=pi/2
   }
   const tag=decal(c=>{c.fillStyle='#17202b';c.fillRect(0,0,256,128);c.fillStyle='#f7faff';c.font='bold 90px Arial';c.textAlign='center';c.fillText(String(id+1).padStart(2,'0'),128,99)},256,128)
   face(seat,tag,0,.61,.601,.28,.099)
   let r=group(seat);riders.push(r);r.userData.entry=passengerRoute(drop,false,l);r.userData.exit=passengerRoute(drop,true,l)
   const fig=new Person(lookFor(id));fig.root.position.z=.29;r.add(fig.root);r.userData.person=fig
  }
  // Platform in four sections with hinged entry gates and perimeter rails.
  function fence(p,x,z,len,tint=steel){
   for(let h of [.15,.9,1.08])rod(p,tint,.032,[x-len/2,h,z],[x+len/2,h,z])
   for(let j=0;j<=Math.round(len/.135);j++){let u=x-len/2+len*j/Math.round(len/.135);cyl(p,tint,u,.526,z,j===0||j===Math.round(len/.135)?.042:.013,1.052)}
  }
  // Separate entry and exit leaves. The load switch stays fixed to the latch post.
  const outer=drop?1:-1
  const rail=(lo,hi)=>{if(hi-lo>.025)fence(a,(lo+hi)/2,4.94,hi-lo,white)}
  function leafGate(lo,hi,type,sign){
   const len=hi-lo,g=group(a,sign===1?lo:hi,0,4.94)
   fence(g,sign*len/2,0,len-.055,white)
   box(g,white,sign*len/2,1.106,0,len,.047,.066)
   const card=textMat(type==='in'?'BOARDING':type==='out'?'EXIT':'STAFF',type==='out'?'#126342':paint,'#fff')
   for(let d of [-1,1])face(g,card,sign*len/2,.767,.044*d,Math.min(1.12,len-.1),.27).rotation.y=d===1?0:pi
   for(let h of [.2,.87]){
    cyl(g,steel,0,h,0,.071,.146)
    cyl(g,dark,0,h+.08,0,.049,.022)
   }
   if(type==='staff')box(g,steel,sign*(len-.14),.977,.06,.165,.038,.056)
   gates.push([g,sign,type])
  }
  if(i===(drop?1:2)){
   // Height marker at the stationary side of the entrance.
   const gauge=group(a,1.18,0,4.94)
   box(gauge,navy,0,.76,0,.12,1.52,.082)
   const marker=textMat('48 IN  MINIMUM','#f5c543','#192e47')
   for(const d of [-1,1]){
    face(gauge,marker,0,1.4,.046*d,.54,.155).rotation.y=d===1?0:pi
    box(gauge,gold,0,1.2192,.045*d,.24,.021,.012)
    for(let n=0;n<7;n++)box(gauge,white,0,1.2192-.0254*(n+1),.045*d,n%2?.044:.078,.006,.01)
   }
   // The load gate and, beside it, the crew's own gate into their safe zone.
   const z0=zone.gate.u-zone.gate.half,z1=zone.gate.u+zone.gate.half
   if(zone.dir>0){rail(-4.94,z0);rail(z1,-.64);rail(1.04,4.94)}
   else{rail(-4.94,-.64);rail(1.04,z0);rail(z1,4.94)}
   leafGate(-.64,1.04,'in',-1)
   const gate=gates.at(-1)[0]
   for(let u of [-.64,1.04]){let lane=group(a,u,-.11,5.68);lane.rotation.y=pi/2;fence(lane,0,0,1.49,white)}
   box(a,steel,.2,-.106,5.9,1.74,.055,2.16).rotation.x=.115
   // Tubular grip and strike plate on the moving gate.
   for(let u of [-1.49,-.31]){
    for(let h of [.78,1.04])rod(gate,steel,.023,[u,h,0],[u,h,-.118])
    cyl(gate,0x243038,u,.91,-.118,.029,.28)
    for(let h of [.81,1.01])cyl(gate,gold,u,h,-.118,.031,.036)
   }
   pad(gate,steel,-1.605,.985,-.036,.125,.217,.069,.012)
   box(a,dark,-.688,.982,4.94,.131,.258,.146)
   box(a,steel,-.626,.982,4.94,.015,.202,.12)
   loadGate=gate
   target(gate,'swing',-.837,.73,0,1.65,.93,.245)
   for(let j of [-1,1])box(a,gold,-.74+j*.38,.011,3.86,.043,.012,.79)
   for(let j of [-1,1])box(a,gold,-.74,.011,3.86+j*.38,.79,.012,.043)
   face(a,textMat('LOAD','#33413c','white'),-.74,.019,3.86,.57,.165).rotation.x=-pi/2
   leafGate(z0,z1,'staff',-zone.dir)
   // The safe zone: a fenced stand beside the load gate, outside the
   // restricted area. Grating deck, side rails and the attendant pedestal.
   const wide=zone.hi-zone.lo,mid=(zone.hi+zone.lo)/2,deep=zone.back-4.94
   box(a,0x55616a,mid,-.03,4.94+deep/2,wide,.06,deep)
   for(let j=0;j<12;j++)box(a,0x434d54,mid,.002,5+j*deep/12,wide-.04,.004,.012)
   for(const u of [zone.lo,zone.hi]){const r=group(a,u,0,4.94+deep/2);r.rotation.y=pi/2;fence(r,0,0,deep,white)}
   {const t=face(a,textMat('SAFE ZONE','#1e5a3a','#ffffff'),mid,.006,5.82,.62,.16);t.rotation.x=-pi/2;t.rotation.z=pi}
   pedestal=group(a,zone.panel.u,0,zone.panel.r)
   const panel=group(pedestal,0,1.08,0);panel.rotation.x=-.205
   box(pedestal,steel,0,.51,0,.105,1.01,.104)
   box(pedestal,dark,0,.035,0,.22,.063,.22)
   pad(panel,0x33424e,0,0,0,.456,.436,.154,.024)
   pad(panel,0xb1b6b5,0,0,.074,.439,.419,.026,.017)
   for(let x of [-.193,.193])for(let y of [-.185,.185]){
    const m=cyl(panel,steel,x,y,.09,.012,.006);m.rotation.x=pi/2
    box(panel,dark,x,y,.094,.013,.002,.001).rotation.z=.54
   }
   // Same Allen-Bradley 800T style hardware as the booth console.
   hardware=attendantPanel({group,mesh,pad,box,face},panel)
   ;[['LOAD GATE','magnet',-.14],['UNLOAD GATE','exitMagnet',0],['ENABLE','signal',.14]].forEach(([name,key,x])=>{
    face(panel,textMat(name,'#1a2736','#ffffff'),x,-.146,.089,.13,.046)
    target(panel,key,x,-.039,.136,.13,.301,.091)
    if(key!=='signal')face(panel,textMat('UNLK   LOCK','#b1b6b5','#0c1922'),x,.052,.09,.125,.036)
   })
   face(panel,textMat('ATTENDANT','#172332','#fff'),0,.172,.09,.236,.05)
   button=group(panel,.14,-.038,.13)
  }else if(i===0){
   // Booth side: the unload gate.
   const center=outer*3.41
   rail(-4.94,center-.91);rail(center+.91,4.94)
   leafGate(center-.91,center+.91,'out',outer)
   const exitLeaf=gates.at(-1)[0]
   target(exitLeaf,'exitSwing',outer*.91,.73,0,1.65,.93,.245)
   box(a,dark,outer*4.38,.982,4.94,.131,.258,.146)
   box(a,steel,center,-.104,5.94,1.92,.05,2.21).rotation.x=.11
  }else rail(-4.94,4.94)
  box(a,0xe4ae27,0,.008,2.73,5.5,.012,.063)
  if(i===3)controls={ctrl:pedestal,targets,gate:loadGate,button,update(s){hardware.update(s)}}
  for(let j=0;j<9;j++)box(a,0x949ca0,(j-4)*1.13,.003,0,.012,.004,9.88)
 }
 // Both consoles share a single glazed room. Rotate each station around
 // its desk, preserving the walkable coordinates used for the controls.
 const booth=group(base)
 booth.rotation.y=drop?-.57:.19
 booth.position.copy(V(drop?2.14:-2.46,0,6.99).sub(V(x0,0,0)).sub(V(1.17,0,.59).applyQuaternion(booth.quaternion)))
 box(booth,0x29343a,1.04,.013,1.64,2.09,.018,1.49)
 for(let i=0;i<47;i++)box(booth,0x444f54,1.04,.026,.92+i*.031,2.09,.009,.009)
 const desk=createDesk(booth,drop,{group,box,pad,mesh,face,batch,cyl,rod,ball})
 const operator=attendant(booth)
 operator.pose({x:1.32,z:1.43,angle:pi+.185,swing:0,wave:0,reach:.49},0)
 cyl(base,dark,0,60.5,0,.09,.54);ball(base,red,0,60.84,0,.15,.16,.15)
 box(base,dark,0,.034,0,2.6,.068,2.6)
 for(let i=0;i<4;i++){let p=side(base,i);box(p,steel,0,.116,1.16,2.55,.21,.18)
  for(let x of [-.91,.91]){cyl(p,dark,x,.227,1.14,.095,.188);cyl(p,steel,x,.31,1.14,.07,.055)}
 }
 box(base,concrete,0,-.19,0,10,.38,10)
 box(base,0x8b979d,0,-.34,0,10.64,.2,15)
 for(let x of [-3.65,3.65]){
  let b=group(base,x,0,-4.85)
  cyl(b,steel,0,1.77,0,.045,3.54);cyl(b,dark,0,3.44,0,.21,.092);ball(b,white,0,3.36,0,.18,.1,.18)
 }
 // CCTV camera for the booth monitor, bracketed to the far corner pole on the
 // side the booth cannot see, aimed down across the hidden seats.
 {const h=drop?1:-1,pole={x:h*3.65,z:-4.85},aim={x:h*.85,y:.75,z:-.95}
  const yaw=Math.atan2(aim.x-pole.x,aim.z-pole.z),f={x:Math.sin(yaw),z:Math.cos(yaw)}
  const mount=group(base,pole.x,2.95,pole.z);mount.rotation.y=yaw
  box(mount,steel,0,.02,.09,.05,.04,.18)
  const head=group(mount,0,-.02,.2);head.rotation.x=.42
  box(head,0xe9ecee,0,0,0,.12,.11,.28);box(head,dark,0,0,.145,.1,.09,.012)
  box(head,0xe9ecee,0,.07,.02,.15,.012,.32)
  const eye=V(x0+pole.x+f.x*.36,2.86,pole.z+f.z*.36)
  cctv[drop?1:0]={eye,aim:V(x0+aim.x,aim.y,aim.z)}}
 const worker=attendant(base),tech=attendant(base,true)
 const fixture=new T.MeshStandardMaterial({color:0xf2eee1,emissive:0xffedc5})
 // The desk work light is an unseen source: a visible fixture here would sit in the raked glass and block the view up the tower.
 const work=place(booth,new T.PointLight(0xffedd0,4.8,3.45,1.8),1.15,2.34,.62)
 const deckLamp=place(base,new T.PointLight(0xfff1dc,0,11,1.6),0,4,2.95)
 const beacon=new T.MeshBasicMaterial({color:0xff3225})
 ball(base,beacon,0,60.88,0,.17,.17,.17)
 const closure=group(base,drop?2.6:-1.12,1.27,drop?-.73:-5.08)
 if(drop){closure.position.x=5.08;closure.rotation.y=-pi/2}
 face(closure,textMat('QUEUE CLOSED','#a31e2a','#ffffff'),0,0,0,1.52,.35)
 const bin=group(base,drop?4.55:-4.55,0,2.42)
 bin.rotation.y=drop?-pi/2:pi/2
 box(bin,0x234467,0,.64,0,1.59,1.28,.35)
 for(let row=0;row<3;row++)for(let col=0;col<4;col++)box(bin,0x112638,col*.39-.585,.24+row*.34,.18,.364,.31,.03)
 face(bin,textMat('LOOSE ITEMS','#f8db77','#17303c'),0,1.19,.18,1.3,.14)
 const bags=Array.from({length:12},(_,i)=>pad(bin,[red,gold,0x449a99][i%3],(i%4)*.39-.585,.207+Math.floor(i/4)*.34,.213,.245,.2,.134,.034))
 // Conduit, terminal enclosure and engraved station tag outside the sweep of the gates.
 const service=group(base,drop?-3.58:3.58,0,4.8)
 service.rotation.y=pi
 box(service,0x707e83,0,.86,0,.72,1.1,.25)
 box(service,0xb6bfc1,0,.87,.13,.67,1.02,.032)
 for(let i=0;i<4;i++)cyl(service,steel,-.23+i*.15,.17,0,.023,.34)
 box(service,dark,.21,.85,.17,.033,.15,.041)
 face(service,textMat(drop?'T2   /   TURBO':'T1   /   SHOT','#18344d','#fff'),0,1.22,.152,.53,.1)
 face(service,hazard,0,.46,.152,.58,.046)
 const phone=group(booth,.28,1.04,.39)
 phone.rotation.y=.35
 pad(phone,dark,0,0,0,.173,.24,.09,.02)
 for(let j=0;j<12;j++)box(phone,steel,.006+j%3*.02,.034-Math.floor(j/3)*.024,.053,.015,.017,.01)
 pad(phone,navy,-.052,0,.092,.046,.22,.049,.019)
 for(let d of [-1,1])pad(phone,dark,-.052,d*.086,.071,.065,.058,.083,.017)
 face(phone,textMat('MAINT','#eeeeee','#202020'),.024,.088,.052,.081,.023)
 const handset=box(phone,hitMat,0,0,.086,.19,.27,.12)
 desk.handset=handset

 batch(booth,[desk.root,operator,handset]);batch(base,[booth,...bags,worker,tech,closure,...rams,...sheaves,controls.ctrl,...gates.map(a=>a[0])]);batch(car,[...bars,...riders,...belts])
 for(let [gate] of gates)batch(gate)
 for(let a of bars)batch(a,inspectionTargets)
 return {x0,base,walkers:[],car,tech,bags,rams,sheaves,work,fixture,deckLamp,closure,bars,riders,gates,worker,booth,belts,desk,operator,controls,inspectionTargets}
 }
 // Crew in uniform: navy polo and khakis on the platform and in the booth, orange for maintenance.
 let crewCount=0
 function attendant(root,maintenance=false){
  const crew=crewVariant('crew'),fig=new Person(maintenance?crewVariant('maint'):crew+(crewCount++%2))
  root.add(fig.root)
  const g=fig.root
  g.person=fig
  g.pose=(p,t)=>{g.position.set(p.x,0,p.z);g.rotation.y=p.angle;crewPose(fig,p,t)}
  return g
 }

 const cctv=[]
 const stations=[tower(false),tower(true)],drawCrowd=crowd()
 // A straight-on view of the same instrument assembly for the camera layout.
 const panelCanvas=document.getElementById('terminal')
 const panelCam=new T.OrthographicCamera(-.615,.615,.456,-.456,.01,2)
 let detailRenderer,detailEnv,detailStamp=-1,priorSide=-1
 stations.forEach((st,i)=>st.desk.frame.traverse(o=>o.layers.enable(i+1)))
 for(const o of scene.children)if(o.isLight)o.layers.enableAll()
 function panelView(s,i){
  if(!panelCanvas.clientWidth)return
  if(!detailRenderer){
   detailRenderer=new T.WebGLRenderer({canvas:panelCanvas,antialias:true})
   detailRenderer.toneMapping=T.ACESFilmicToneMapping;detailRenderer.toneMappingExposure=renderer.toneMappingExposure
   detailEnv=environment(detailRenderer)
  }
  const size=Math.round(panelCanvas.clientWidth*Math.max(1.65,Math.min(2,devicePixelRatio)))
  if(size===panelCanvas.width&&s.time>=detailStamp&&s.time-detailStamp<.05&&priorSide===i)return
  if(size!==panelCanvas.width)detailRenderer.setSize(size,Math.round(size*.742),false)
  priorSide=i;detailStamp=s.time
  const frame=stations[i].desk.frame
  panelCam.layers.set(i+1)
  frame.getWorldQuaternion(panelCam.quaternion)
  panelCam.position.copy(frame.localToWorld(V(0,0,1050)))
  const env=scene.environment;scene.environment=detailEnv
  detailRenderer.render(scene,panelCam)
  scene.environment=env
 }
 // A real second camera, rendered independently at monitor cadence. Keep this
 // pass out of the shadow update and never sample the active render target.
 const feedCamera=new T.PerspectiveCamera(44,1.6,.12,420)
 const buffer=new T.WebGLRenderTarget(480,300,{depthBuffer:true})
 buffer.texture.colorSpace=T.SRGBColorSpace
 let feedTime=-1,feedSide=-1
 function liveFeed(s,k,player){
  const st=stations[k],other=stations[1-k]
  const monitor=st.desk.monitor
  if(!player||!s.power||player.z<4.6||Math.cos(player.yaw-.5)<-.15){return}
  if(!monitor.material.map){monitor.material.map=buffer.texture;monitor.material.needsUpdate=true}
  if(s.time>=feedTime&&s.time-feedTime<(s.height>0?.066:.12)&&feedSide===k)return
  feedTime=s.time;feedSide=k
  // Fixed CCTV camera on the far corner light pole, aimed down at the seats
  // the booth cannot see past the car. It does not follow the ride.
  const c=cctv[k]
  feedCamera.position.copy(c.eye);feedCamera.lookAt(c.aim)
  const was=other.desk.root.visible
  st.desk.root.visible=other.desk.root.visible=false
  sky.position.copy(feedCamera.position)
  const auto=renderer.shadowMap.autoUpdate,due=renderer.shadowMap.needsUpdate
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false
  renderer.setRenderTarget(buffer);renderer.render(scene,feedCamera);renderer.setRenderTarget(null)
  renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=due
  other.desk.root.visible=was;st.desk.root.visible=true
 }
 const lawn=weather(worldMapped(new T.MeshStandardMaterial({map:grassTexture(),color:0xc9d3a8,roughness:.97,envMapIntensity:.5}),2.6),{scale:.09,amount:.1,macro:.28,rough:.04,grime:[.62,.56,.36],seed:3})
 box(remote,lawn,0,-.53,0,520,.5,520)
 for(let i=0;i<4;i++){
  let p=side(remote,i);box(p,0xc6bfb1,0,-.286,27,5,.02,36)
  for(let j=0;j<4;j++){
   if(i===1||i===2)continue
   const post=group(p,(j%2?1:-1)*13,0,10+j*6)
   cyl(post,steel,0,2.6,0,.065,5.8);box(post,dark,0,5.54,0,.72,.134,.42)
   box(post,white,0,5.467,0,.62,.027,.36)
  }
 }
 // Soft contact shadows and a paved loop through the exhibits.
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128
 let ctx=shadowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64)
 gradient.addColorStop(0,'rgba(8,18,28,.61)');gradient.addColorStop(.59,'rgba(11,20,31,.35)');gradient.addColorStop(1,'rgba(17,27,33,0)')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
 const contact=new T.MeshBasicMaterial({transparent:true,opacity:.5,map:new T.CanvasTexture(shadowCanvas),depthWrite:false})
 const disk=new T.PlaneGeometry()
 function shade(p,x,y,z,w,d){let m=mesh(p,disk,contact,x,y,z,w,d,1);m.rotation.x=-pi/2;m.castShadow=false;return m}
 for(let x of [-5.32,5.32])shade(remote,x,.007,0,5.8,5.8)
 mesh(remote,new T.RingGeometry(41,44,128),0xc8bead,0,-.264,0).rotation.x=-pi/2
 mesh(remote,new T.RingGeometry(40.76,44.24,128),0x887b64,0,-.273,0).rotation.x=-pi/2
 for(let i=0;i<4;i++){
  let p=side(remote,i)
  for(let j=0;j<3;j++){
   if(i===1||i===2)continue
   let z=14+j*9;box(p,0xd6d7c9,3.8,.025,z,1.4,.53,3.5)
   for(let k=0;k<3;k++)bushAt(p,3.8,.55,z+(1.1*k-1.1),.62,.42,.66)
   shade(p,4,-.246,z,3.2,5)
  }
 }
 // Rear leg and triangular crown
 const rear=group(remote,0,0,-9.215)
 for(let i=0;i<4;i++){
  let p=side(rear,i)
  box(p,white,.8,30,.8,.157,60,.157)
  for(let j=0;j<29;j++){
   box(p,white,0,j*2,.8,1.6,.085,.096)
   rod(p,white,.092,[-.8,2*j+(j%2?2:0),.8],[.8,2*j+(j%2?0:2),.8],true)
  }
 }
 for(let [x,z,rot] of [[0,0,0],[2.66,-4.607,2*pi/3],[-2.66,-4.607,-2*pi/3]]){
  let p=group(remote,x,0,z);p.rotation.y=rot
  for(let h of [58.18,60.45]){
   box(p,white,0,h,0,12.54,.23,2.05)
   for(let j=-6;j<=6;j+=2){
    box(p,white,j,h+.33,1,.061,.7,.062)
    box(p,white,j,h+.33,-1,.061,.7,.062)
   }
   for(let u of [-1,1])box(p,white,0,h+.646,u,12.07,.051,.05)
  }
  for(let j=-6;j<=6;j+=2){
   box(p,white,j,59.31,.9,.137,2.3,.155)
   if(j<6)rod(p,white,.083,[j,58.18,.9],[j+2,60.41,.9],true)
  }
  face(p,parkMat,0,59.31,1.12,4.72,2.13)
 }
 const roofs=group(scene)
 site(remote,{box,cyl,rod,group,face,textMat,mesh,pad,ball,rand,shade,decal,roofs,bushAt,treeAt})
 // Approximate landmark offsets from OpenStreetMap, rotated into the station frame.
 // Track elevations, intermediate valleys and trains are artistic reconstructions.
 function parkPoint(e,n,y){return V(.75*(e+4)+.66*(n+2),y,.66*(e+4)-.75*(n+2))}
 const trains=[]
 function skyline(nodes,paint,spine){
  const curve=new T.CatmullRomCurve3(nodes.map(args=>parkPoint(...args)),true)
  const length=curve.getLength(),samples=Math.ceil(length/2)
  for(let u of [-.59,.59,0]){
   const path=new T.CatmullRomCurve3(curve.getSpacedPoints(samples).slice(0,-1).map((v,i)=>{const t=curve.getTangentAt(i/samples);return v.add(V(t.z*u,u?0:-.51,-t.x*u))}),true)
   mesh(remote,new T.TubeGeometry(path,samples,u?.087:.211,5,true),paint,0,0,0)
  }
  for(let i=0;i<samples;i++){
   const p=curve.getPointAt(i/samples),t=curve.getTangentAt(i/samples)
   rod(remote,paint,.12,[p.x+t.z*.71,p.y,p.z-t.x*.71],[p.x-t.z*.71,p.y,p.z+t.x*.71],true)
   if(i%4===0)for(let j of [-1,1])rod(remote,spine,.205,[p.x+j*1.66*t.z,-.28,p.z-j*1.66*t.x],[p.x,p.y-.5,p.z])
  }
  for(let i=0;i<6;i++){
   const wagon=group(scene)
   box(wagon,gold,0,.52,0,1.68,.9,2.22)
   for(const u of [-.43,.43])box(wagon,dark,u,1.2,-.32,.57,.87,.38)
   trains.push({wagon,curve,offset:i*2.48/length,length})
  }
 }
 skyline([[-153,25,4],[-126,47,5],[-63,105,61],[-17,143,4],[55,199,37],[89,211,6],[105,192,22],[88,184,10],[40,186,4],[-7,158,30],[-49,122,4],[-88,88,20],[-107,72,4],[-125,54,13],[-150,38,4]],0xc5232d,0x9ca4ad)
 skyline([[143,142,6],[115,115,29],[88,89,3],[102,70,20],[121,93,6],[104,106,14],[127,122,7]],0x5b9757,0x5b4779)
 const demon=group(remote);demon.position.copy(parkPoint(8,110,0));demon.rotation.y=-1.21
 for(const x of [-2,2])for(const z of [-2,2]){
  box(demon,steel,x,19,z,.36,38,.36)
  for(let j=0;j<9;j++)rod(demon,steel,.15,[x,4*j,z],[-x,4*j+4,z])
 }
 box(demon,0x3d607b,0,37,0,5.5,1.8,5.5)
 for(const x of [-1,1]){
  rod(demon,steel,.18,[x,35,2.4],[x,8,2.4])
  rod(demon,steel,.18,[x,8,2.4],[x,2,9])
  rod(demon,steel,.18,[x,2,9],[x,2,32])
 }
 for(const [e,n,w,d,roof] of [[-2,31,15,12,0x394e62],[42,9,11,7,0xb33b29],[-24,-31,28,19,0x557b75],[56,-4,19,18,0xc89454],[-65,-3,11,21,0x3f745e],[27,-75,19,16,0xbd6047]]){
  const house=group(remote);house.position.copy(parkPoint(e,n,0))
  house.rotation.y=.62
  box(house,0xe0d4b6,0,2,0,w,4,d)
  box(house,roof,0,4.2,0,w+1,.6,d+1)
  for(let j=-w/2+1;j<w/2;j+=2)box(house,0x385464,j,1.96,d/2,1.4,2,.18)
 }
 const wheelStand=group(remote),wheel=group(scene),pods=[]
 wheelStand.position.copy(parkPoint(85,-130,0));wheel.position.copy(parkPoint(85,-130,14.9))
 wheelStand.rotation.y=wheel.rotation.y=.41
 for(let j of [-1,1])for(let u of [-1,1])rod(wheelStand,white,.31,[u*6,0,j*3.6],[0,14.9,j*1.8])
 cyl(wheelStand,steel,0,14.9,0,.63,4.4).rotation.x=pi/2
 for(let j of [-1,1])for(let r of [12.9,11.83,5.9])mesh(wheel,new T.TorusGeometry(r,.105,6,72),white,0,0,j*1.25)
 for(let i=0;i<24;i++){
  let a=i*tau/24,x=Math.sin(a)*12.88,y=Math.cos(a)*12.88
  for(let j of [-1,1])rod(wheel,white,.055,[0,0,j*1.25],[x,y,j*1.25])
  let p=group(wheel,x,y,0);pods.push(p)
  for(let j of [-1,1])cyl(p,steel,0,-.81,j*.98,.041,1.76)
  box(p,[0xe83529,0x1c8aaf,0xfbc02c,0x1e9c55][i%4],0,-1.59,0,1.71,.861,1.98);box(p,white,0,-.32,0,1.86,.155,2.13)
 }
 batch(wheel,pods,false)
 for(let i=0;i<330;i++){
  let t=rand()*tau,r=17+rand()*76,x=Math.cos(t)*r,z=Math.sin(t)*r
  if(x>1&&x<33&&z>-24&&z<11||(r>39&&r<45)||Math.abs(x)<3||Math.abs(z)<3||z<-11&&z>-31&&x>-10&&x<18||x<-13&&x>-36&&z<0&&z>-18)continue
  let h=rand()*5+3;shade(remote,x+h*.38,-.257,z-h*.27,h*1.22,h*.94)
  for(let k=0;k<8;k++)rand()
  flora.tree(x,-.27,z,h*1.32,i%5)
 }
 for(let j=0;j<12;j++){
  let a=j*2.4,r=176+j*2.5
  let p=group(remote,r*Math.cos(a),0,r*Math.sin(a));p.rotation.y=-a
  let h=5+j%4
  box(p,0xb6b7b5,0,h/2,0,10,h,18);box(p,white,0,h,0,10.36,.38,18.36)
  box(p,navy,0,h-1.2,0,10.1,1.42,18.1);box(p,steel,1.9,h+.52,-3,3.1,1.2,5)
  shade(p,0,-.25,0,20,31)
 }
 for(let k=0;k<50;k++){
  let t=rand()*tau
  const tall=19+rand()*24
  flora.crown(Math.cos(t)*158,-16,Math.sin(t)*158,36,tall,33,320,15,[.62,.8,.52])
 }
 // Batch repeated parts for the GPU, keeping hinged groups independent.
 function batch(root,exclude=[],shadow=true){
  root.updateWorldMatrix(true,true)
  let inverse=root.matrixWorld.clone().invert(),buckets=new Map()
  function visit(p){for(let m of p.children){if(exclude.includes(m))continue;if(m.isMesh){
   let key=m.geometry.uuid+m.material.uuid
   if(!buckets.has(key))buckets.set(key,[])
   buckets.get(key).push(m)
  }else visit(m)}}
  visit(root)
  for(const list of buckets.values()){
   if(list.length<2)continue
   let m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
   m.castShadow=m.receiveShadow=shadow
   list.forEach((obj,i)=>{m.setMatrixAt(i,inverse.clone().multiply(obj.matrixWorld));obj.removeFromParent()})
   root.add(m)
  }
 }
 // A view-model for the hand tugging the webbing and gripping a bar.
 const inspector=new Person(crewVariant('crew')),hand=inspector.root
 inspector.armOnly();scene.add(hand);hand.visible=false
 const point=V()
 function handPose(s,st){
  const grip=pullPose(s)
  hand.visible=!!grip
  if(!grip)return
  const {i,part,amount,side,point,release=0}=grip
  const p=layout[i],bar=part==='bar',a=p.side*pi/2
  const hold=bar?st.bars[i]:st.belts[i]
  const pos=bar?V(...(point||[.15,-.59,.556])):grip.fix?hold.userData.buckle.position.clone():V(.039*side*amount,.105-.018*amount,.054*amount+.019)
  if(!bar)pos.z+=grip.fix?.03:.014
  hold.localToWorld(pos)
  const v=smooth((s.time-grip.start)/.16)*(1-smooth(release))
  const w=s.body
  pos.x+=(w.x+st.x0-pos.x)*(1-v)*.65
  pos.z+=(w.z-pos.z)*(1-v)*.65
  pos.y-=.43*(1-v)
  const vertical=bar&&point&&Math.abs(point[0])>.14&&point[1]>-.55
  const curl=smooth((v-.38)/.62)
  hand.rotation.y=a+pi
  hand.position.copy(pos)
  const start=V(.26,-.46,.065).applyQuaternion(cam.quaternion).add(cam.position)
  inspector.inspectArm(hand.worldToLocal(start),vertical,curl,bar)
 }
 
 // Weather the flat-coloured steel, paint and paving so no surface reads as plastic.
 const wetPaths=[],paving=pavingTexture('#f1eee8')
 const paint={scale:.9,amount:.045,streak:.2,rough:.12,grime:[.56,.52,.45]}
 const metal={scale:1.6,amount:.09,streak:.08,rough:.2,grime:[.4,.37,.33]}
 const profiles=new Map([
  [white,paint],[0xecefe9,paint],[steel,metal],[0x94a1aa,metal],[0xabbac5,metal],[0x99a5ae,metal],[0x8b979d,metal],
  [0xc81c2c,{...paint,amount:.05,streak:.14}],[0x098e89,{...paint,amount:.05,streak:.14}],[0xffcb26,{...paint,streak:.12}],
  [0xed3325,{...paint,streak:.1}],[0xcc3820,{...paint,streak:.1}],[0xe4ae27,{...paint,scale:3,amount:.12}],
  [0xb6b7b5,{scale:.45,amount:.08,streak:.3,rough:.08,grime:[.45,.43,.4]}],[navy,{scale:.6,amount:.05,streak:.15,rough:.1}],
  [0xb1bac3,{scale:.8,amount:.05,streak:.2}],[0x676f73,{scale:1.2,amount:.08}],[0x29343a,{scale:1.5,amount:.08}],
  [dark,{scale:1.2,amount:.06,rough:.12}]
 ])
 for(const c of [0xc6bfb1,0xc8bead,0x887b64,0xd6d7c9,0xbebbb1,0xc5bfb4,0xbbb6ac,0xbab7af,0x979587,0xe3ded2,0xa39f8f,0xc6bfb1])profiles.set(c,'paving')
 for(const [c,m] of materials){
  const prof=profiles.get(c)
  if(!prof||!m.isMeshStandardMaterial)continue
  if(prof==='paving'){
   wetPaths.push(m);m.map=paving;m.roughness=.93;m.envMapIntensity=.6
   weather(worldMapped(m,2.4),{scale:.22,amount:.09,macro:.14,rough:.08,grime:[.5,.46,.4],seed:c%7})
  }else weather(m,{...prof,seed:c%11})
 }
 weather(concrete,{scale:.5,amount:.08,macro:.12,rough:.06,grime:[.5,.47,.42]})
 const sway=flora.build(remote)
 let breeze=0,lastBreeze=0
 batch(remote,[],true)
 // Parts smaller than a fist (bolts, lamps, labels, fasteners) cast no visible
 // shadow at the sun's map resolution but cost a draw call each in the shadow
 // pass. People and anything they wear keep casting.
 {
  const m=new T.Matrix4(),q=new T.Quaternion(),p=V(),s=V()
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
   if(!o.isMesh||!o.castShadow||o.isSkinnedMesh)return
   const g=o.geometry
   if(!g.boundingSphere)g.computeBoundingSphere()
   let k=0
   if(o.isInstancedMesh)for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.decompose(p,q,s);k=Math.max(k,s.x,s.y,s.z)}
   else k=1
   o.matrixWorld.decompose(p,q,s)
   if(g.boundingSphere.radius*k*Math.max(s.x,s.y,s.z)<.06)o.castShadow=false
  })
 }
 let angle=0,elev=0,zoom=1,mode='operator',width=0,height=0,drag,active=0,sizeScale=1,lastFrame=0
 const ahead=V(),focus=V(),lastEye=V()
 let shadowFrame=0
 const reset=()=>{angle=mode==='follow'?(stations[active].x0>0?.55:-.55):mode==='tower'?.26:0;elev=mode==='rider'?.24:mode==='operator'||mode==='booth'?0:.103;zoom=1}
 canvas.onpointerdown=e=>{if(mode==="walk")return;canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,angle,elev]}
 canvas.onlostpointercapture=()=>drag=null
 canvas.onpointermove=e=>{if(drag){
  let d=(e.clientX-drag[0])*.005,q=(e.clientY-drag[1])*.004
  angle=drag[2]-d
  if(mode==='operator'||mode==='booth')angle=T.MathUtils.clamp(angle,-1.14,1.14)
  elev=T.MathUtils.clamp(drag[3]+(mode==='rider'?-q:q),mode==='rider'?-.7:mode==='operator'||mode==='booth'?-.46:.012,mode==='operator'||mode==='booth'?1.47:mode==='tower'?.42:1.12)
 }}
 canvas.ondblclick=()=>{if(mode!=='walk')reset()}
 canvas.onwheel=e=>{if(innerWidth<790||mode==='walk')return;e.preventDefault();zoom=T.MathUtils.clamp(zoom*Math.exp(.001*e.deltaY),.74,1.3)}
 const ray=new T.Raycaster()
 return {
  debug:{post,renderer,sun,scene,cam},
  graphics(m){if(m)post.setMode(m);return post.mode},
  pick(x,y,att,inspect=false){
   const r=canvas.getBoundingClientRect()
   ray.setFromCamera({x:2*(x-r.x)/r.width-1,y:1-2*(y-r.y)/r.height},cam)
   if(inspect){
    const hit=ray.intersectObjects(stations[active].inspectionTargets,false)[0]
    if(!hit||hit.distance>2.1)return null
    const {i,part}=hit.object.userData
    const point=hit.object.parent.worldToLocal(hit.point.clone()).toArray()
    return {key:part,i,point}
   }
   if(att){
    const r=ray.intersectObjects(stations[active].controls.targets,false)[0]
    if(!r||r.distance>3.5)return null
    const key=r.object.userData.key
    return {key,label:{magnet:'LOAD GATE magnet · M',exitMagnet:'UNLOAD GATE magnet · U',signal:'Hold ENABLE · C',swing:'Grab and drag the load gate',exitSwing:'Unload gate · hold G'}[key]}
   }
   const desk=stations[active].desk
   if(ray.intersectObject(desk.handset,false)[0]?.distance<2.35)return {key:'phone',label:'Call maintenance · T'}
   return desk.hit(ray)
  },
  travel(i,fix,where){
   const st=stations[active],bar=st.bars[i],belt=st.belts[i]
   const start=fix==='lower'?bar.localToWorld(V(...where)):belt.localToWorld(V(...where))
   const end=fix==='lower'?bar.parent.localToWorld(V(...where).add(bar.position)):belt.localToWorld(V(0,.263,.036))
   start.project(cam);end.project(cam)
   return {x:(end.x-start.x)*width*.5,y:(start.y-end.y)*height*.5}
  },
  gateArc(){
   const gate=stations[active].controls.gate
   const rect=canvas.getBoundingClientRect()
   return Array.from({length:49},(_,i)=>{
    const grip=V(-1.49,.91,-.118).applyAxisAngle(V(0,1,0),1.55*i/48).add(gate.position)
    gate.parent.localToWorld(grip).project(cam)
    return {x:(grip.x+1)*rect.width/2,y:(1-grip.y)*rect.height/2}
   })
  },
  project(p){
   point.set(stations[active].x0+p.x,.645,p.z).applyMatrix4(cam.matrixWorldInverse)
   if(point.z>-.05)return null
   point.applyMatrix4(cam.projectionMatrix)
   return {x:(point.x*.5+.5)*width,y:(.5-point.y*.5)*height}
  },stations,camera(key){mode=key;reset()},select(i){active=i;reset()},draw(states,look,player,hardware){
  let w=canvas.clientWidth,h=canvas.clientHeight
  const scale=post.scale()
  if(w!==width||h!==height||scale!==sizeScale){width=w;height=h;sizeScale=scale;const ratio=Math.min(1.8,devicePixelRatio,Math.sqrt(1650000/(w*h)))*scale;renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);post.setSize(w,h,ratio);cam.aspect=w/h}
  const sim=states[active],x=stations[active].x0,y=sim.height,t=sim.time
  const followGuest=mode==='rider'&&hardware.seat===-1
  const seatIndex=followGuest?sim.places?.[0]??0:hardware.seat
  const inLine=followGuest&&!sim.places
  sim.line.hideFront=inLine;states[1-active].line.hideFront=false
  drawCrowd(states,cam.position)
  roofs.visible=mode!=='queue'&&mode!=='line'
  for(const {wagon,curve,offset,length} of trains){
   const u=(t*12/length+1-offset)%1
   wagon.position.copy(curve.getPointAt(u));wagon.lookAt(curve.getPointAt((u+.001)%1))
  }
  wheel.rotation.z=t*.048;pods.forEach(p=>p.rotation.z=-t*.048)
  const daylight=sim.daylight??1,hour=sim.hour??11
  SUN.set(-Math.cos((hour-7)*.23),.14+.88*daylight,.54).normalize()
  sky.material.uniforms.sun.value.copy(SUN)
  sky.material.uniforms.daylight.value=daylight
  // A storm day is overcast from the start, raining while the cell passes.
  const cell=sim.storm,raining=!!cell&&t>cell.strikes[0]-150&&t<cell.strikes.at(-1)+420
  const wet=sim.weather==='rain'||raining
  sky.material.uniforms.rain.value=wet?1:cell?.6:0
  scene.fog.density=wet?.0095:.0029
  rain.visible=wet
  if(wet){
   const pos=drops.attributes.position
   for(let i=0;i<streaks.length;i+=6){
    const y=((i*.179-t*12)%76+76)%76
    const x=50*Math.sin(137.26*i)-.18*y
    pos.setXY(i/3,x,y);pos.setXY(i/3+1,x+.038,y-.21)
   }
   pos.needsUpdate=true
  }
  for(const m of wetPaths){m.roughness=wet?.32:.93;m.envMapIntensity=wet?1.3:.6}
  sun.intensity=.12+(wet?.42:3.38)*daylight;sun.color.setRGB(1,.65+.23*daylight,.41+.38*daylight)
  fill.intensity=.16+.22*daylight
  // Lightning: a brief double flash lighting the whole scene.
  const since=sim.flashAt!=null?t-sim.flashAt:9
  if(since<.45)fill.intensity+=6*Math.max(0,1-since/.12)+4*Math.max(0,1-Math.abs(since-.27)/.08)
  scene.fog.color.setRGB(.028+.52*daylight,.05+.61*daylight,.097+.70*daylight)
  if(t<lastBreeze){breeze=0;lastBreeze=0}
  breeze+=(t-lastBreeze)*(.66+Math.min(2,sim.wind/24));lastBreeze=t
  sky.material.uniforms.time.value=breeze;sway(breeze)
  stations.forEach(({car,gates,bars,riders,worker,booth,belts,desk,operator,controls},k)=>{
   let s=states[k],p=s.crew
   const {work,fixture,deckLamp,tech,rams,sheaves,closure,bags}=stations[k]
   bags.forEach((bag,i)=>bag.visible=i<s.binItems.length||!!s.passengers[i]?.bag&&i<s.count)
   work.intensity=s.lights?4.8:0;fixture.emissiveIntensity=s.lights?2:0
   deckLamp.intensity=18*(1-daylight)
   closure.visible=s.closed||s.closing||s.opening
   for(const [index,ram] of rams.entries()){
    const stroke=s.pneumatics.posts[index]??s.posts
    const shaft=ram.children[0]
    shaft.scale.y=.2+stroke;shaft.position.y=.312+stroke*.5
    ram.children[1].position.y=.412+stroke
   }
   for(const wheel of sheaves)wheel.rotation.x=-s.height/.295
   tech.visible=!!s.tech
   if(s.tech){
    const moving=s.tech.stage==='enroute',onSite=1-smooth((s.tech.until-t)/13)
    const working=s.tech.stage==='working'
    const path=moving?onSite:1,side=k?1:-1
    const [gx,gz,heading]=({'Booth':[-3.1*side,4.1,-side*.42],'Air plant':[-3.58*side,4.13,0],Carriage:[1.35*side,2.72,pi+.5*side],Platform:[s.post.x,s.post.z,s.post.angle]})[s.shop.zone]||[3.45*side,3.2,-side*2.34]
    const target=moving?[side*(7.7-4.25*path),7.2-4*path]:[gx,gz]
    const f=s.tech.render??={x:target[0],z:target[1],at:t}
    const dx=target[0]-f.x,dz=target[1]-f.z,d=Math.hypot(dx,dz),u=Math.min(1,(t-f.at)*1.65/(d||1))
    f.x+=dx*u;f.z+=dz*u;f.at=t
    tech.pose({x:f.x,z:f.z,angle:d>.06?Math.atan2(dx,dz):heading,swing:moving||d>.06?Math.sin(t*7):0,stride:1,reach:working?.55+.32*Math.sin(t*3):s.tech.stage==='inspecting'?.45:0,wave:0},t)
   }
   // A hand signal is given facing the booth window, standing upright.
   if(p.signal||p.press){
    const at=booth.getWorldPosition(V()).sub(stations[k].base.position)
    p={...p,reach:0,angle:Math.atan2(at.x-p.x,at.z-p.z)}
   }
   // Let the feet turn into a new task without snapping through a half-turn.
   // Choose the pressing hand in the final stance so it never switches sides.
   const delta=s.time-worker.lastPoseTime,angle=p.angle
   worker.lastPoseTime=s.time
   if(delta>=0&&delta<.45){
    const diff=angle-worker.rotation.y
    p={...p,angle:worker.rotation.y+T.MathUtils.clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-7*delta,7*delta)}
   }
   // Holding ENABLE: one hand on the button, wherever the crew is facing.
   if(p.press&&controls.button){
    worker.position.set(p.x,0,p.z);worker.rotation.y=p.angle;worker.updateWorldMatrix(true,false)
    controls.button.updateWorldMatrix(true,false)
    const pressAt=worker.worldToLocal(controls.button.getWorldPosition(V()))
    const left=pressAt.clone().applyAxisAngle(V(0,1,0),p.angle-angle).x>=0
    p={...p,pressAt,pressSide:left?'L':'R'}
   }
   worker.pose(p,s.time);worker.visible=s.runningDesk
   controls.update(s)
   operator.visible=s.role!=='operator'
   if(operator.visible){
    const interacting=s.time-s.commandTime<.45||s.hold>0||['locking','unlocking','weighing'].includes(s.phase)&&s.t<.65
    operator.pose({x:1.32,z:1.43,angle:pi+.185+(interacting?({weigh:.3,bars:.5,boost:-.33}[s.lastCommand]||0):Math.sin(t*.58)*.18),swing:0,wave:0,reach:interacting?.82:.28+.06*Math.sin(t)},t)
   }
   booth.visible=true;desk.root.visible=true
   desk.update(s,states,k===active?hardware:null)
   car.position.y=s.height+s.pneumatics.vibration
   gates.forEach(([obj,sign,type])=>obj.rotation.y=-sign*(type==='in'?s.entrance:type==='out'?s.exit:s.opGate)*1.55)
   const grip=pullPose(s)
   bars.forEach((arm,i)=>{
    const hand=grip?.i===i?grip:null
    const slot=s.bankSeats[i],fix=hand?.fix
    const raw=slot.bar+(fix==='lower'?(1-slot.bar)*hand.amount:0)
    const close=raw*(1-(slot.fit||0))
    const clip=slot.belt+(fix==='buckle'?(1-slot.belt)*hand.amount*(Math.abs(hand.side)>.28?.86:1):0)
    const bar=hand?.part==='bar'&&!fix?hand.amount*.046:p.seat===i?.041*p.barPull:0
    arm.rotation.x=(close-1)*1.34-bar
    const belt=belts[i]
    belt.userData.deform(hand?.part==='belt'&&!fix?hand.amount:p.seat===i?p.beltPull:0,hand?.side||0,bar+(slot.fit||0)*close,clip,fix==='buckle'?hand.side:0)
    const rank=s.ranks?.[i]??i,access=s.access&&rank===s.group-1
    let r=riders[i],q=rank<0?0:Math.min(1,Math.max(0,s.count-rank)),walk=1-smooth(q),step=Math.sin(q*4)*walk
    const exiting=s.phase==='exiting',boarding=s.phase==='boarding',l=layout[i],path=exiting||access?r.userData.exit:r.userData.entry
    let moving=false,along=1
    const occupied=rank>=0&&rank<s.group,queued=boarding&&occupied&&!access&&s.t<rank*1.02
    const ticket=s.passengers[rank]?.id??i
    const guest=s.passengers[rank]
    let phase=0
    const waitDistance=queued?Math.min(rank*spacing,Math.max(0,(rank*1.02-(boarding?s.t:0))*1.97)):0
    if((boarding||exiting)&&occupied){
     let t=s.t-(exiting?s.group-rank-1:rank)*1.02
     const len=path.total/1.97
     if(exiting){q=1-smooth(t/.8);along=1-T.MathUtils.clamp((t-.8)/len,0,1)}
     else{along=T.MathUtils.clamp(t/len,0,1);q=smooth((t-len)/.8)}
     moving=along<1&&along>0;walk=1-q;phase=along*path.total*5.4;step=Math.sin(phase)*walk
    }
    if(queued){
     q=0;walk=1;along=0;moving=waitDistance<rank*spacing;phase=-waitDistance*5.4;step=moving?Math.sin(phase):0
    }
    r.visible=(queued||q>0||moving||along===1&&occupied&&(boarding||exiting))
    const position=queued?s.line.path.at(waitDistance):path.at(along),a=l.side*pi/2
    if(queued)position.x-=stations[k].x0
    const shifting=s.faults.some(f=>f.id==='weigh'&&f.cause==='rider'&&f.active)&&rank===0
    const lean=(guest?.fear||0)*.021*Math.sin(t*3.9+ticket)+(shifting?.12*Math.sin(t*4):0)+.01*Math.sin(s.time*2.51+ticket*1.73)+.026*Math.tanh(s.g-1)+slot.thread*.3+slot.reach*.06
    // What this guest has in hand: a loose article until it goes in the bin, or the
    // phone or hat that comes out after the all-clear.
    const issue=guest&&s.issues?.find(g=>g.p===guest&&g.kind==='late'&&['out','stop','rode'].includes(g.stage)&&g.what!=='belt')
    const loose=guest?.item&&!['pocket phone','hat'].includes(guest.item)?guest.item:null
    if(r.visible)poseRider(r.userData.person,{turn:arm.rotation.x,g:s.g,p:guest,ticket:ticket+(s.drop?17:0),walk,phase,moving,t:s.time,bar:close,slot,lean,hidden:mode==='rider'&&k===active&&i===seatIndex,
     look:walk<.5?(.2+.3*(guest?.excitement??.5))*Math.sin(s.time*.29+ticket*2.3)*(1-Math.min(1,Math.abs(s.v)/4)):0,prop:issue?(issue.what==='phone'?'phone':'hat'):loose,raise:!!issue&&walk<.5})
    let theta=position.heading-a+(access&&boarding?pi:0)
    r.rotation.y=walk*(1-smooth((along-.88)/.12))*Math.atan2(Math.sin(theta),Math.cos(theta))
    r.position.z=walk*(position.x*Math.sin(a)+position.z*Math.cos(a)-l.depth)-.29*(Math.cos(r.rotation.y)-q)
    r.position.y=walk*(.062-.235*smooth((Math.max(Math.abs(position.x),Math.abs(position.z))-4.88)/1.98))
    r.position.x=walk*(position.x*Math.cos(a)-position.z*Math.sin(a)-l.u)-.29*Math.sin(r.rotation.y)
   })
   // Guests taken off the ride walk out through the exit gate on their own.
   const {walkers,base}=stations[k]
   s.walkoffs.forEach((w,j)=>{
    let fig=walkers[j]
    if(!fig){fig=walkers[j]=new Person(0);base.add(fig.root)}
    const route=passengerRoute(s.drop,true,layout[w.seat]),u=walkoffProgress(s,w),at=route.at(1-u)
    fig.setVariant(lookFor(w.p.id+(s.drop?17:0),w.p))
    fig.root.visible=true
    fig.root.position.set(at.x,-.235*smooth((Math.max(Math.abs(at.x),Math.abs(at.z))-4.88)/1.98),at.z)
    fig.root.rotation.y=at.heading
    fig.hold(w.p.item&&!['pocket phone','hat'].includes(w.p.item)?w.p.item:null)
    if(u>0&&u<1)walkPose(fig,u*route.total*5.4,.85,{lean:.05})
    else standPose(fig,s.time,w.p.id,{look:-.4})
    fig.root.visible=u<1
   })
   for(let j=s.walkoffs.length;j<walkers.length;j++)walkers[j].root.visible=false
  })
  cam.fov=41
  if(player){
   const a=player,f=a.forward
   const lean=a.holding?smooth(a.progress/.24)*smooth((1-a.progress)/.2):0
   const atDesk=smooth((a.z-5.6)/.72)
   const panelFov=Math.min(118,2*Math.atan(Math.max(.727,.949/cam.aspect))*180/pi)
   cam.fov=((cam.aspect<1?85:68)*(1-atDesk)+panelFov*atDesk-lean*4)*a.zoom
   const offset=lean*Math.min(.27,Math.max(0,dist(a,layout[a.pressId]||a)-.66))
   cam.position.set(x+a.x+f.x*offset,1.655+a.bob-.12*lean,a.z+f.z*offset)
   const gaze=V(x+a.x+f.x,1.655+a.bob-Math.tan(a.pitch)-.083*lean,a.z+f.z)
   if(sim.runningDesk){
    const cabin=stations[active].booth
    for(const v of [cam.position,gaze])cabin.localToWorld(v.sub(V(x,0,5.1)))
   }
   cam.lookAt(gaze)
  }else if(mode==='line'){
   const line=sim.line
   const lead=line.path.at(line.front)
   const aim=V(lead.x,.48,lead.z)
   const yaw=angle+.42,pitch=T.MathUtils.clamp(1.02+elev,.42,1.52)
   cam.fov=49
   cam.position.copy(aim).add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(16*zoom*Math.max(1,.92/cam.aspect)))
   cam.lookAt(aim)
  }else if(mode==='queue'){
   const pitch=T.MathUtils.clamp(.89+elev,.22,1.5),a=angle+1.19
   const center=V(8,0,-5)
   cam.position.copy(center).add(V(Math.sin(a)*Math.cos(pitch),Math.sin(pitch),Math.cos(a)*Math.cos(pitch)).multiplyScalar(43*zoom*Math.max(1,1.48/cam.aspect)))
   cam.lookAt(center)
  }else if(mode==='booth'){
   // Look across the platforms from the observation window.
   const pitch=look?Math.atan2(y+.21,5.4):elev+.04
   const lean=smooth((pitch-.15)/.8),eye=6.52-.65*lean
   cam.fov=Math.min(88,57*Math.max(1,1.17/cam.aspect))*zoom
   cam.position.set(x*.64,1.66,eye)
   cam.lookAt(x*.64+Math.sin(angle+x*.054),1.66+Math.tan(pitch),eye-Math.cos(angle+x*.054))
  }else if(mode==='operator'){
   cam.position.set(0,1.73,7.38)
   let a=Math.atan2(x,7.38)+angle
   cam.fov=Math.min(79,44*Math.max(1,1.24/cam.aspect))*zoom
   cam.lookAt(Math.sin(a)*10,2.02+10*Math.tan(look?Math.atan(y/9.1):elev),7.38-Math.cos(a)*10)
  }else if(mode==='rider'){
   const seat=layout[seatIndex??1]
   let a=seat.side*pi/2+angle
   const eye=pos(seat.side,seat.u,seat.depth+.439)
   cam.fov=(82+(hardware.steady?0:4*Math.min(1,Math.abs(sim.v)/22)))*zoom
   cam.position.set(x+eye.x,y+1.65-(hardware.steady?0:.031*Math.tanh(sim.g-1)),eye.z)
   if(inLine){
    const pt=sim.line.path.at(sim.line.front)
    cam.position.set(pt.x,1.46,pt.z);a=pt.heading+angle
   }else if(followGuest&&['boarding','exiting','resetting'].includes(sim.phase)){
    const out=sim.phase!=='boarding',path=passengerRoute(sim.drop,out,seat)
    const elapsed=sim.phase==='resetting'?Infinity:sim.t-(out?(sim.group-1)*1.02+.8:0)
    const u=Math.min(1,Math.max(0,elapsed*1.97/path.total))
    const pt=path.at(out?1-u:u)
    const blend=out?smooth(u*6):1-smooth((u-.84)/.16)
    a+=Math.atan2(Math.sin(pt.heading-a+angle),Math.cos(pt.heading-a+angle))*blend
    cam.position.lerp(V(x+pt.x,1.59,pt.z),blend)
   }
   cam.lookAt(cam.position.x+Math.sin(a)*10,cam.position.y-10*Math.tan(elev),cam.position.z+Math.cos(a)*10)
  }else if(mode==='crew'){
   let p=sim.shop.player&&sim.tech?.render||sim.crew,theta=Math.atan2(p.x,p.z)+angle+.715
   cam.fov=44;cam.position.set(x+Math.sin(theta)*5.81*zoom,1.84+elev*3,Math.cos(theta)*5.81*zoom)
   if(sim.shop.player&&sim.tech?.render){
    // Approach from outside the carriage, framing the technician to the
    // right of the service book. Never place the lens inside a seat.
    const bearing=Math.atan2(p.x,p.z)+.72+angle
    const distance=3.05*Math.max(.74,zoom)
    cam.position.set(x+p.x+distance*Math.sin(bearing),2.15+elev,p.z+distance*Math.cos(bearing))
    cam.lookAt(x+p.x,1.03,p.z)
    cam.rotateY(.17)
   }else cam.lookAt(x+p.x*.88,1.10,p.z*.88)
  }else{
   const wide=mode==='tower',focus=wide?V(0,30,-2):V(x,y+2,0)
   let dist=wide?106*zoom:(9.2+smooth(y/19)*4.25)*Math.max(1,1.12/cam.aspect)*zoom
   let a=wide?elev+.039:elev+smooth(y/26)*.31
   cam.position.copy(focus).add(V(Math.sin(angle)*Math.cos(a),Math.sin(a),Math.cos(angle)*Math.cos(a)).multiplyScalar(dist))
   cam.lookAt(focus)
  }
  // Keep orbiting cameras out of the operations building.
  if(!player&&!(sim.shop.player&&sim.tech)&&['follow','crew'].includes(mode)&&cam.position.x>-4.85&&cam.position.x<4.55&&cam.position.z>6.05&&cam.position.z<9.85&&cam.position.y<3.4){
   cam.position.y=3.4;cam.lookAt(mode==='crew'?V(x+sim.crew.x*.88,1.1,sim.crew.z*.88):V(x,y+2,0))
  }
  // Pneumatic launch shock, high-speed buffeting and a station thump through the floor.
  const jolt=Math.min(1,Math.abs(sim.g-1)/3),buzz=Math.min(1,Math.abs(sim.v)/22)
  const thump=(sim.phase==='flight'||sim.phase==='bounce'&&sim.drop)&&sim.t<.5?1-sim.t/.5:0
  const amp=player||mode==='operator'||mode==='booth'?.0035*thump:mode==='rider'?.009*jolt+.004*buzz:mode==='tower'?.015*jolt:.012*jolt+.004*buzz
  if(!hardware.steady&&amp>1e-5){
   const q=sim.time
   cam.position.x+=amp*(Math.sin(q*37.1)+.6*Math.sin(q*53.7+1.3))
   cam.position.y+=amp*(Math.sin(q*41.3+.7)+.5*Math.sin(q*67.1))
   cam.position.z+=amp*(Math.sin(q*31.9+2.1)+.4*Math.sin(q*71.3))
   if(mode==='rider')cam.rotateZ(amp*1.4*Math.sin(q*29.3))
  }
  if(!hardware.steady&&sim.nodAt!=null&&sim.role==='operator'&&t-sim.nodAt<.55&&(player||mode==='operator'||mode==='booth'))cam.rotateX(-.064*Math.sin(pi*(t-sim.nodAt)/.55))
  handPose(sim,stations[active])
  cam.updateProjectionMatrix();liveFeed(sim,active,player);sky.position.copy(cam.position)
  // Shadow coverage follows the view: tight at the platform, park-wide from the tower camera.
  cam.getWorldDirection(ahead)
  if(player){const r=sim.runningDesk?15:11;focus.copy(cam.position).addScaledVector(ahead,r*.55).setY(.5);followShadow(sun,focus,r)}
  else if(mode==='tower')followShadow(sun,focus.set(0,0,-6),78)
  else if(mode==='queue')followShadow(sun,focus.set(8,0,-5),34)
  else if(mode==='line')followShadow(sun,focus.copy(cam.position).addScaledVector(ahead,16).setY(0),22)
  else if(mode==='operator'||mode==='booth')followShadow(sun,focus.set(x*.55,y*.3,1.5),18+y*.35)
  else if(mode==='crew')followShadow(sun,focus.set(x,0,1.5),12)
  else followShadow(sun,focus.set(x,y*.5,0),13+y*.5)
  const now=performance.now(),ms=lastFrame?now-lastFrame:0;lastFrame=now
  // The shadow map is the largest pass. Refresh it every frame while the car
  // moves or the shadow frustum shifts, otherwise at half rate: walking people
  // and gates stay smooth enough.
  shadowFrame++
  renderer.shadowMap.needsUpdate=Math.abs(sim.v)>.3||sim.height>.05||shadowFrame%2===0||!sun.position.equals(lastEye)
  lastEye.copy(sun.position)
  renderer.shadowMap.autoUpdate=false
  post.render(ms,now/1000)
  if(!player&&sim.role==='operator')panelView(sim,active)
 }}
}
