// A booth's counters and camera monitor: a plain wood desk either side of
// the console, and on the right a computer monitor with four pictures. The
// feeds are real second views of the scene, drawn one at a time at a
// camera's own slow rate. Which ride's it is comes in as place: P the deck's
// height, station its console and desks, name for the log, cams the four
// cameras {name, eye, aim, fov} and keys the panel's keys that lie on the
// desk while they are not in their switches; hang, when the monitor hangs
// from the ceiling instead: {x,y,z} its middle, turn, tilt and the ceiling's
// height; wall, when the counter hangs on the wall behind it instead of
// standing on wood legs. Everything is laid out in g's own axes.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {keyShape,keyCover,keyTint} from './hardware.js'
import {refresh} from '../../engine/still.js'

const V=(...a)=>new T.Vector3(...a)
export function boothDesk({g,world,scene,renderer,B,M,canvasTex,booth,sky,cam,more=[],place:{P,station,name,cams,keys:panelKeys,hang,wall}}){
 const {x0,x1}=booth,con=station.console,{left,right}=station.desks
 // ---- Wood: planks with a clear coat gone dull, two-by-four legs.
 const grain=canvasTex(512,128,(c,w,h)=>{
  c.fillStyle='#a97c4c';c.fillRect(0,0,w,h)
  for(let k=0;k<4;k++){c.fillStyle=['#ad8050','#a2743f','#b18556','#a67947'][k];c.fillRect(0,k*32,w,31)
   for(let i=0;i<26;i++){const y=k*32+Math.random()*31;c.strokeStyle=`rgba(94,58,24,${.08+Math.random()*.2})`;c.lineWidth=.6+Math.random()*1.3;c.beginPath();c.moveTo(0,y);for(let x=0;x<=w;x+=32)c.lineTo(x,y+Math.sin(x*.012+i)*2.4);c.stroke()}
   for(let i=0;i<2;i++){c.fillStyle='rgba(80,46,18,.55)';c.beginPath();c.ellipse(Math.random()*w,k*32+8+Math.random()*16,5,2.6,0,0,7);c.fill()}
   c.fillStyle='rgba(50,28,10,.75)';c.fillRect(0,k*32+31,w,1)}
 },true)
 const wood=new T.MeshStandardMaterial({map:grain,roughness:.58}),post=M(0xb58a58,.75,0,null),black=M(0x17181a,.5,.2,null),grey=M(0x3a3d40,.5,.3,null)
 const slab=(a,b,y,z,d,t=.034)=>{const o=new T.Mesh(new T.BoxGeometry(b-a,t,d),wood);o.position.set((a+b)/2,y,z);o.castShadow=o.receiveShadow=true;const uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(b-a)/1.1,uv.getY(i)*(i>=8&&i<16?1:.1));g.add(o);return o}
 // The other kind: a grey laminate top with a black edge on steel brackets.
 const hung=(a,b,z0,z1)=>{
  const top=P+.86,z=(z0+z1)/2,d=z1-z0,lam=M(0x4b4f53,.42,.08,null),edge=M(0x151719,.6,.05,null),steel=M(0x26292c,.5,.45,null)
  B(g,lam,(a+b)/2,top,z,b-a,.034,d);B(g,edge,(a+b)/2,top,z1+.0015,b-a,.036,.003);B(g,lam,(a+b)/2,top+.057,z0+.009,b-a,.08,.018)
  for(const x of [a+.12,b-.12]){
   B(g,steel,x,top-.03,z,.04,.026,d-.06);B(g,steel,x,top-.17,z0+.014,.04,.3,.028)
   const l=Math.hypot(.24,d-.12),o=B(g,steel,x,top-.16,z0+.02+(d-.12)/2,.03,.024,l);o.rotation.x=-Math.atan2(.24,d-.12)
   for(const y of [.06,.27])B(g,0xb9bcbe,x,top-y,z0+.03,.014,.014,.006,{shadow:false})
  }
 }
 const top=P+.86,sides=[left,right].map(q=>[q.x0,q.x1])
 for(const {x0:a,x1:b,z0,z1} of [left,right]){
  const z=(z0+z1)/2,d=z1-z0,k=d/2-.035
  if(wall){hung(a,b,z0,z1);continue}
  slab(a,b,top,z,d);slab(a+.03,b-.03,P+.3,z,d-.1,.02)
  for(const s of [k,-k])B(g,post,(a+b)/2,top-.055,z+s,b-a-.02,.075,.036)
  for(const x of [a+.03,b-.03])for(const s of [k-.012,.012-k])B(g,post,x,(P+top-.017)/2,z+s,.042,top-P-.034,.07)
 }
 const z=(right.z0+right.z1)/2
 // ---- Left: the phone, the log on a clipboard and, beside the console, the
 // microphone for announcements: a gooseneck on a weighted base (its place and
 // make are estimates).
 const things=[...more],keys={},micTop=V()
 {
  const [a]=sides[0],y=top+.017
  const phone=new T.Group();phone.position.set(a+.128,y,left.z0+.115);phone.rotation.y=.12;g.add(phone)
  const body=new T.Mesh(new RoundedBoxGeometry(.17,.045,.2,3,.012),black);body.position.y=.028;body.rotation.x=.16;phone.add(body)
  const ear=new T.Mesh(new RoundedBoxGeometry(.05,.04,.2,3,.014),black);ear.position.set(-.055,.066,0);ear.rotation.x=.16;phone.add(ear)
  for(let r=0;r<4;r++)for(let k=0;k<3;k++)B(phone,0xc9cbc8,.012+k*.022,.056-.0036*(r*2-3),-.03+r*.022,.014,.006,.012,{shadow:false})
  things.push({g:phone,hit:{kind:'phone',label:'Phone'},r:.17})
  {
   const m=new T.Group();m.position.set(sides[0][1]-.075,y,left.z0+.2);g.add(m)
   const base=new T.Mesh(new RoundedBoxGeometry(.105,.034,.15,3,.01),black);base.position.y=.017;base.castShadow=true;m.add(base)
   const bar=new T.Mesh(new RoundedBoxGeometry(.066,.012,.034,2,.005),M(0xb9bcbe,.4,.4,null));bar.position.set(0,.037,.04);m.add(bar)
   const neck=new T.CatmullRomCurve3([V(0,.03,-.045),V(0,.16,-.06),V(.012,.27,-.015),V(.03,.325,.075)]),n=new T.Mesh(new T.TubeGeometry(neck,24,.0055,8),black);n.castShadow=true;m.add(n)
   const cap=new T.Mesh(new T.CapsuleGeometry(.0135,.03,6,14),M(0x101112,.95,0,null));cap.position.set(.034,.332,.095);cap.quaternion.setFromUnitVectors(V(0,1,0),V(.1,.3,.95).normalize());cap.castShadow=true;m.add(cap)
   things.push({g:m,hit:{kind:'mic',label:'Microphone'},r:.2,up:.15});m.localToWorld(micTop.set(0,.05,.04))
  }
  // The panel's keys, one to a switch in its own colored cover, lie
  // beside the console while they are not in their switches.
  const kg=keyShape().scale(.00118,.00118,.00118).rotateX(-Math.PI/2),cg=keyCover().scale(.00118,.00118,.00118).rotateX(-Math.PI/2),brass=M(0xc9a64a,.3,.75,null)
  for(const [id,name,dx,dz,turned] of panelKeys){
   const k=new T.Group();k.userData.keep=true;k.position.set(sides[1][0]+dx,y,right.z1-dz);k.rotation.y=turned;g.add(k);keys[id]=k
   for(const [q,m] of [[kg,brass],[cg,M(keyTint[id],.5,0,null)]]){const o=new T.Mesh(q,m);o.position.y=.0021;k.add(o)}
   for(const o of k.children)o.castShadow=true
   things.push({g:k,hit:{kind:'key',id,label:name+' · put it in the panel'},r:.06,up:.005})
  }
  const log=canvasTex(180,240,(c,w,h)=>{c.fillStyle='#f3f1e9';c.fillRect(0,0,w,h);c.fillStyle='#222';c.font='bold 13px Arial';c.textAlign='center';c.fillText(name.toUpperCase(),w/2,20);c.font='10px Arial';c.fillText('OPERATOR LOG',w/2,34);c.strokeStyle='#9aa';for(let y=48;y<h-8;y+=14){c.beginPath();c.moveTo(10,y);c.lineTo(w-10,y);c.stroke()}for(const x of [48,120]){c.beginPath();c.moveTo(x,42);c.lineTo(x,h-10);c.stroke()}c.strokeStyle='#26418f';for(let y=58;y<150;y+=14){c.beginPath();for(let x=14;x<w-20;x+=5)c.lineTo(x,y-3+Math.random()*5-2);c.stroke()}})
  const board=new T.Group();board.position.set(a+.13,y,left.z1-.09);board.rotation.y=Math.PI/2-.06;board.scale.setScalar(.72);g.add(board)
  B(board,0x6b4a2c,0,.004,0,.23,.006,.32);const sheet=new T.Mesh(new T.PlaneGeometry(.21,.28),new T.MeshStandardMaterial({map:log,roughness:.9}));sheet.rotation.x=-Math.PI/2;sheet.position.set(0,.0085,.012);board.add(sheet);B(board,0xb9bcbe,0,.014,-.15,.1,.016,.03)
 }
 // ---- Right: the monitor, keyboard and mouse.
 const [r0,r1]=sides[1],mon=new T.Group();mon.position.set((r0+r1)/2+.02,top+.017,z-.08);g.add(mon)
 mon.rotation.y=Math.atan2(con.x-mon.position.x,con.z+.1-mon.position.z)*.8
 const Wm=.55,Hm=.315,my=hang?0:.3
 if(hang){mon.position.set(hang.x,hang.y,hang.z);mon.rotation.y=hang.turn}
 else{B(mon,black,0,.006,-.02,.24,.012,.17);B(mon,black,0,.13,-.05,.06,.25,.03)}
 const head=new T.Group();head.position.set(0,my,0);head.rotation.x=hang?hang.tilt:-.1;head.userData.keep=true;mon.add(head)
 const shell=new T.Mesh(new RoundedBoxGeometry(Wm+.026,Hm+.034,.04,3,.008),black);shell.position.set(0,-.004,-.022);shell.castShadow=true;head.add(shell)
 if(hang){
  // An old set's deep housing, tapered to the back, in a yoke on a pole.
  const back=new T.Mesh(new T.CylinderGeometry(.17,.42,.27,4,1).rotateY(Math.PI/4).rotateX(-Math.PI/2),black);back.scale.set((Wm+.02)/.594,(Hm+.03)/.594,1);back.position.z=-.176;back.castShadow=true;head.add(back)
  const pole=new T.Mesh(new T.CylinderGeometry(.018,.018,1,14),grey),l=hang.ceil-hang.y-Hm/2-.02;pole.scale.y=l;pole.position.set(0,Hm/2+.02+l/2,-.12);mon.add(pole);B(mon,grey,0,hang.ceil-hang.y-.006,-.12,.13,.012,.13);B(mon,grey,0,Hm/2+.022,-.12,.2,.012,.05)
 }else{
  // A little to the right of the monitor, for the keys' sake; a short board,
  // clear of the locks on the LOCKOUT switch (lockgear.js).
  const desk=new T.Group(),q=mon.rotation.y;desk.position.set(.05*Math.cos(q),0,.05*Math.sin(q));mon.add(desk)
  const kb=new T.Mesh(new RoundedBoxGeometry(.32,.018,.14,2,.006),grey);kb.position.set(-.02,.011,.21);desk.add(kb)
  for(let r=0;r<5;r++)B(desk,0x222426,-.02,.022,.16+r*.024,.3,.005,.018,{shadow:false})
  const mouse=new T.Mesh(new T.SphereGeometry(.03,14,8),black);mouse.scale.set(1,.55,1.7);mouse.position.set(.2,.012,.2);desk.add(mouse)
 }
 // ---- The feeds.
 const FW=384,FH=216,lens=new T.PerspectiveCamera(50,FW/FH,.15,260);lens.userData.far=3
 const feeds=cams.map((c,i)=>{
  const target=new T.WebGLRenderTarget(FW,FH,{samples:0});target.texture.colorSpace=T.SRGBColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(Wm/2-.002,Hm/2-.002),new T.MeshBasicMaterial({map:target.texture,toneMapped:false}));head.add(mesh)
  // In a headset the pictures come tone mapped and in display values already.
  const vrTarget=new T.WebGLRenderTarget(FW,FH,{samples:0});vrTarget.isXRRenderTarget=true;vrTarget.texture.colorSpace=T.SRGBColorSpace;vrTarget.texture.internalFormat='RGBA8'
  const flatMat=mesh.material,vrMat=new T.MeshBasicMaterial({map:vrTarget.texture,toneMapped:false})
  vrMat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=mix(pow(diffuseColor.rgb*.9478672986+.0521327014,vec3(2.4)),diffuseColor.rgb*.0773993808,vec3(lessThanEqual(diffuseColor.rgb,vec3(.04045))));')}
  return {...c,target,vrTarget,flatMat,vrMat,mesh,drawn:-9,i}
 })
 const osd=document.createElement('canvas');osd.width=1024;osd.height=576
 const osdTex=new T.CanvasTexture(osd);osdTex.colorSpace=T.SRGBColorSpace
 const over=new T.Mesh(new T.PlaneGeometry(Wm,Hm),new T.MeshBasicMaterial({map:osdTex,transparent:true,toneMapped:false,depthWrite:false}));over.position.z=.0022;head.add(over)
 let full=-1,stamp='',next=0,turn=0
 function layout(){
  for(const f of feeds){
   const big=full===f.i;f.mesh.visible=full<0||big
   f.mesh.scale.setScalar(big?2:1);f.mesh.position.set(big?0:(f.i%2?1:-1)*Wm/4,big?0:(f.i<2?1:-1)*Hm/4,.0008)
  }
 }
 layout()
 const clock=s=>{const h=s.hour??12,q=Math.floor(h*3600);return [Math.floor(q/3600)%24,Math.floor(q/60)%60,q%60].map(n=>String(n).padStart(2,'0')).join(':')}
 function captions(s,lost){
  const key=clock(s)+full+lost;if(key===stamp)return;stamp=key
  const c=osd.getContext('2d'),W=1024,H=576;c.clearRect(0,0,W,H)
  c.textBaseline='alphabetic';c.shadowColor='#000';c.shadowBlur=4
  for(const f of feeds){
   if(full>=0&&full!==f.i)continue
   const x=full<0&&f.i%2?W/2:0,y=full<0&&f.i>1?H/2:0,w=full<0?W/2:W,h=full<0?H/2:H
   if(lost===f.i){c.shadowBlur=0;c.fillStyle='#10131a';c.fillRect(x+2,y+2,w-4,h-4);c.fillStyle='#d8dde2';c.font='bold 30px Consolas, monospace';c.textAlign='center';c.fillText('NO VIDEO',x+w/2,y+h/2);c.shadowBlur=4}
   c.fillStyle='#fff';c.font='bold 22px Consolas, monospace';c.textAlign='left';c.fillText('CAM '+(f.i+1)+'  '+f.name,x+14,y+h-16);c.textAlign='right';c.fillText(stamp.slice(0,8),x+w-14,y+30)
  }
  c.shadowBlur=0;if(full<0){c.fillStyle='#000';c.fillRect(W/2-2,0,4,H);c.fillRect(0,H/2-2,W,4)}
  osdTex.needsUpdate=true
 }
 const seen=V(),from=V()
 // slow: milliseconds between pictures in a headset, 0 on the flat screen;
 // single: the headset's own way of drawing one.
 function update(s,slow=0,single=null){
  for(const f of feeds)f.mesh.material=single?f.vrMat:f.flatMat
  // In an evacuation the PANEL POWER key goes along in the operator's pocket.
  for(const id in keys)keys[id].visible=!s.desk.keys[id]&&!(id==='panelPower'&&s.evac)
  // Only while someone is close enough to read it and looking its way.
  over.getWorldPosition(seen);from.copy(seen).sub(cam.position);const d=from.length()
  const live=d<4.5&&from.dot(cam.getWorldDirection(V()))>d*.45     // the cameras are not on the panel's key
  head.visible=true;over.visible=true
  if(!live)return
  const lost=s.gremlins?.camera?s.gremlins.camera.n:-1
  captions(s,lost)
  const now=performance.now();if(now<next)return
  next=now+(slow||(full<0?55:90))
  let f=full<0?feeds[turn++%4]:feeds[full];if(f.i===lost)return
  lens.position.copy(f.eye);lens.lookAt(f.aim);lens.fov=f.fov;lens.updateProjectionMatrix()
  sky.position.copy(lens.position);lens.updateMatrixWorld();refresh(scene)
  const xr=renderer.xr.enabled;renderer.xr.enabled=false
  const auto=renderer.shadowMap.autoUpdate,due=renderer.shadowMap.needsUpdate,was=renderer.getRenderTarget(),hide=[head,g.userData.consoleTop].filter(o=>o?.visible)
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false
  for(const o of hide)o.visible=false
  if(single)single(lens,f.vrTarget)
  else{renderer.setRenderTarget(f.target);renderer.render(scene,lens);renderer.setRenderTarget(was)}
  renderer.xr.enabled=xr
  for(const o of hide)o.visible=true
  renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=due
  sky.position.copy(cam.position)
 }
 const ray=new T.Raycaster(),ndc=new T.Vector2()
 // The microphone or the phone under the pointer.
 const spot=V()
 function pickThing(nx,ny){
  let best=null,bd=1
  for(const q of things){if(!q.g.visible)continue;q.g.getWorldPosition(spot);spot.y+=q.up??.03;const d=spot.distanceTo(cam.position);if(d>2.6)continue;spot.project(cam);if(spot.z>1)continue
   const k=Math.hypot((spot.x-nx)*cam.aspect,spot.y-ny)*d*Math.tan(cam.fov*Math.PI/360)/q.r*1.6;if(k<bd){bd=k;best=q.hit}}
  return best
 }
 // Click a picture for the whole screen, and again for all four.
 function pick(nx,ny){
  ray.setFromCamera(ndc.set(nx,ny),cam);const h=ray.intersectObject(over,false)[0]
  if(!h||h.distance>4)return null
  const i=(h.uv.x>.5?1:0)+(h.uv.y<.5?2:0)
  return {kind:'cctv',i,label:full<0?'Camera '+(i+1)+' · '+cams[i].name.toLowerCase()+' · full screen':'All four cameras'}
 }
 function toggle(i){full=full<0?i:-1;stamp='';layout()}
 // Small bullet cameras where the outdoor views come from.
 for(const c of cams.slice(0,2)){
  const o=new T.Group();o.position.copy(c.eye);o.lookAt(c.aim);world.add(o)
  const b=new T.Mesh(new T.CylinderGeometry(.045,.045,.2,14),M(0xe4e5e2,.45,.1,null));b.rotation.x=Math.PI/2;b.position.z=-.16;o.add(b);B(o,0xe4e5e2,0,.055,-.12,.11,.012,.26)
 }
 return {head,update,pick,pickThing,toggle,cams,micTop}
}
