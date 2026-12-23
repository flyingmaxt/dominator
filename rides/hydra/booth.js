// What stands inside Hydra's operator booth: the panel in its enclosure
// along the pane toward the track, a grey counter hung on the front wall with the
// phone, the microphone, the log and the keys, a monitor hung from the
// ceiling in the front corner by the track, one overhead light and its switch
// beside the door, a chair. The monitor's place is from the player's front-row video,
// where its dark housing shows through the glass twice; the rest of the
// layout is an estimate (REALISM.md). The shell is in station.js, the LOCKOUT
// switch and the battery pack on the rear wall in lockgear.js and evacgear.js.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {P,RAIL,frame} from './track.js'
import {station} from './platform.js'
import {glass} from './station.js'
import {W,H} from './desk.js'
import {margin} from './panel.js'
import {boothDesk} from '../iron-menace/boothdesk.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
const b=station.booth,{console:con,desks:{counter}}=station,ceil=glass.head+.03
// Where each camera hangs and its lens are estimates.
const lift=frame(192).p
const cams=[
 {name:'LIFT',eye:V(20.5,P+4.2,9.6),aim:V(lift[0]-4,lift[1]+3,lift[2]),fov:58},
 {name:'BRAKE RUN',eye:V(-8.7,P+3.4,4.6),aim:V(-34,RAIL+.9,0),fov:52},
 {name:'STATION LOAD',eye:V(station.front-.4,P+2.9,-5.2),aim:V(-1.4,P+.6,-1.4),fov:74},
 {name:'STATION UNLOAD',eye:V(-6.6,P+2.9,5),aim:V(1.2,P+.6,.4),fov:74}
]
const keys=[['mode','OPERATION MODE key',.075,.085,.35],['transferKey','TRANSFER MODE key',.155,.095,.2],['bypass','MAINTENANCE BYPASS key',.235,.08,.3],['panelPower','CONTROL POWER key',.315,.092,.55]]
// The light switch, on the rear wall between the lockout holder and the door.
export const lightSpot={x:b.x0+.45,z:5.35}
export function makeBooth({S,world,scene,renderer,panel,sky,cam}){
 const {M,B,beam,canvasTex,shell,shady,inside}=S,g=new T.Group();world.add(g);g.userData.keep=true
 const {x0,x1,z0,z1}=b
 // ---- The console: one closed grey enclosure under the pane, its
 // sides cut to the panel's own slope and the panel set flush into its top
 // inside a folded rim. Its upper edge meets the window's sill, level with it
 // (the player), its left side the wall. Built facing local -z.
 const desk=new T.Group();desk.position.set(con.x,0,con.back);g.add(desk)
 const cab=M(0x8b8f91,.62,.2,null),shade=M(0x202224,.7,.2,null),metal=M(0xa9adb0,.35,.8,null),pitch=.43
 // Bigger than the panel's own measured size, to fill its place (the player).
 const big=1.42,wide=(W+2*margin.x)/1000*big+.006,panelH=(H+2*margin.y)*big,half=panelH/2000+.006
 // The middle of the panel, from where its upper rim has to end.
 const my=glass.sill-P-half*Math.sin(pitch)-.005*Math.cos(pitch),mz=z0+.125-con.back+half*Math.cos(pitch)-.005*Math.sin(pitch)
 const top=new T.Group();top.position.set(0,P+my,mz);desk.add(top);top.rotation.x=-(pi/2-pitch)
 {
  const on=(v,w)=>[mz-v*Math.cos(pitch)+w*Math.sin(pitch),my+v*Math.sin(pitch)+w*Math.cos(pitch)]
  const low=on(-half,-.017),high=on(half,-.017)
  const side=new T.Shape([[high[0],0],[low[0]-.06,0],[low[0]-.06,.075],[low[0],.075],low,high].map(([z,y])=>new T.Vector2(-z,y)))
  const body=new T.Mesh(new T.ExtrudeGeometry(side,{depth:wide-.006,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelOffset:-.003,bevelSegments:2}).rotateY(pi/2),cab)
  body.position.set(-(wide-.006)/2,P,0);body.castShadow=body.receiveShadow=true;desk.add(body)
  const rimD=.022,mid=-.017+rimD/2
  for(const v of [-half+.003,half-.003]){const [z,y]=on(v,mid),o=B(desk,cab,0,P+y,z,wide,rimD,.006);o.rotation.x=pitch}
  for(const x of [-1,1]){const [z,y]=on(0,mid),o=B(desk,cab,x*(wide/2-.0015),P+y,z,.003,rimD,2*half);o.rotation.x=pitch}
  // Two doors on the operator's side, louvers, a kick space in shadow.
  const f=low[0]+.0012,h0=.095,h1=low[1]-.03,e=wide/2-.02
  for(const x of [-e,0,e])B(desk,shade,x,P+(h0+h1)/2,f,.004,h1-h0,.002)
  for(const y of [h0,h1])B(desk,shade,0,P+y,f,2*e+.004,.004,.002)
  B(desk,shade,0,P+.037,low[0]-.057,wide-.01,.072,.004)
  for(const x of [-e+.015,e-.015])for(const y of [.2,h1-.11]){const o=new T.Mesh(new T.CylinderGeometry(.007,.007,.07,10),metal);o.position.set(x,P+y,f+.004);desk.add(o)}
  for(const x of [-.035,.035])B(desk,0xb9bcbc,x,P+h1*.62,f+.006,.022,.075,.012)
  for(const x of [-.19,.19])for(let k=0;k<6;k++)B(desk,shade,x,P+.17+k*.02,f,.17,.006,.003)
  for(const x of [-.24,-.18])beam(desk,metal,[x,P+.02,high[0]-.012],[x,P+.5,high[0]-.012],.02,.02,{round:true})
 }
 top.add(panel.mount);panel.mount.scale.setScalar(.001*big);top.updateWorldMatrix(true,true);panel.settle()
 top.userData.keep=true
 // ---- One plain light on the ceiling and its switch.
 const light={at:V(x0+.106,P+1.18,5.45),hit:{kind:'light',label:''},glow:new T.MeshStandardMaterial({color:0xf2f1ea,emissive:0xfff3dc,emissiveIntensity:1,roughness:.5})}
 {
  const x=(x0+x1)/2-.1,z=(z0+z1)/2+.35,white=M(0xe6e6e0,.5,.1,null),y=ceil
  B(g,white,x,y-.012,z,1.06,.024,.2);const o=new T.Mesh(new RoundedBoxGeometry(1.02,.055,.17,3,.022),light.glow);o.position.set(x,y-.033,z);g.add(o);for(const s of [-1,1])B(g,white,x+s*.52,y-.033,z,.014,.062,.18)
  const plate=light.plate=new T.Group();plate.position.copy(light.at);g.add(plate)
  const face=new T.Mesh(new RoundedBoxGeometry(.007,.115,.072,2,.003),M(0xf0eee6,.35,.05,null));face.position.x=.0035;plate.add(face)
  B(plate,0x2a2b2c,.0075,0,0,.0012,.028,.013,{shadow:false});for(const y of [-.03,.03])B(plate,0xb9bcbe,.0075,y,0,.0016,.006,.006,{shadow:false})
  beam(g,M(0xc3c6c6,.45,.6,null),[light.at.x+.004,light.at.y+.055,light.at.z],[light.at.x+.004,ceil,light.at.z],.016,.016,{round:true})
  const lever=light.lever=new T.Group();lever.position.x=.006;plate.add(lever);const t=new T.Mesh(new RoundedBoxGeometry(.022,.0105,.0095,2,.003),M(0xf4f2ea,.3,.05,null));t.position.x=.009;lever.add(t)
 }
 const lamp=new T.PointLight(0xfff3e2,1,5,1.5);lamp.position.set((x0+x1)/2-.1,P+2.45,(z0+z1)/2+.35);g.add(lamp)
 // ---- The counter along the front wall: built along x like the other ride's and
 // turned to face the front (x there runs toward the door).
 const turned=new T.Group();turned.rotation.y=-pi/2;g.add(turned)
 const mid=counter.z0+.8,run=(a,c)=>({x0:a,x1:c,z0:-counter.x1,z1:-counter.x0})
 const eye={x:con.x,y:P+1.62,z:con.z},hung={x:8.17,y:P+2.4,z:3.3},dx=eye.x-hung.x,dz=eye.z-hung.z
 turned.userData.consoleTop=top
 const cctv=boothDesk({g:turned,world,scene,renderer,B,M,canvasTex,booth:b,sky,cam,more:[{g:light.plate,hit:light.hit,r:.09,up:0}],
  place:{P,name:'Hydra',cams,keys,wall:true,station:{console:{x:con.z,z:-con.x},desks:{left:run(counter.z0,mid),right:run(mid,counter.z1)}},
   hang:{x:hung.z,y:hung.y,z:-hung.x,turn:Math.atan2(dx,dz)+pi/2,tilt:Math.atan2(hung.y-eye.y,Math.hypot(dx,dz)),ceil}}})
 // On the counter the binder with the ride's manual and a cup of pens.
 {
  const y=P+.877;B(turned,0x24408c,counter.z1-.2,y+.03,-counter.x1+.17,.27,.055,.3);B(turned,0xf1efe8,counter.z1-.2,y+.031,-counter.x1+.175,.262,.045,.296);B(turned,0x24408c,counter.z1-.2,y+.0595,-counter.x1+.17,.27,.004,.3)
  const cup=new T.Mesh(new T.CylinderGeometry(.036,.032,.1,18),M(0x1d2022,.5,.1,null));cup.position.set(counter.z1-.43,y+.05,-counter.x1+.08);turned.add(cup);[[.01,.2,0x1b3fa0],[-.012,-.15,0x141414],[.004,-.02,0xb3141a]].forEach(([d,r,c])=>{const p=beam(turned,c,[cup.position.x+d,y+.02,cup.position.z],[cup.position.x+d+r*.12,y+.155,cup.position.z+.01],.008,.008,{round:true});p.castShadow=false})
 }
 // The operator's chair, half under the counter: a grey padded seat and back
 // on a gas lift, five legs on casters.
 {
  const c=station.desks.chair,ch=new T.Group();ch.position.set((c.x0+c.x1)/2,P,(c.z0+c.z1)/2);ch.rotation.y=pi/2-.22;g.add(ch)
  const pad=M(0x25282b,.85,0,null),frame=M(0x111214,.5,.2,null),chrome=M(0xb9bdc1,.25,.9,null)
  const rb=(m,x,y,z,w,h,d,r,rx=0)=>{const o=new T.Mesh(new RoundedBoxGeometry(w,h,d,4,r),m);o.position.set(x,y,z);o.rotation.x=rx;o.castShadow=o.receiveShadow=true;ch.add(o);return o}
  // Local +z is where the sitter looks.
  rb(pad,0,.515,.01,.44,.075,.42,.034);rb(frame,0,.468,0,.36,.03,.34,.012);rb(pad,0,.83,-.215,.4,.36,.065,.03,-.12);rb(frame,0,.81,-.25,.3,.24,.02,.008,-.12)
  beam(ch,frame,[0,.46,-.12],[0,.45,-.255],.05,.014);beam(ch,frame,[0,.45,-.255],[0,.74,-.268],.05,.014)
  beam(ch,chrome,[0,.2,0],[0,.46,0],.028,.028,{round:true});beam(ch,frame,[0,.09,0],[0,.28,0],.05,.05,{round:true});beam(ch,frame,[.06,.44,.02],[.2,.45,.03],.01,.01,{round:true})
  for(let i=0;i<5;i++){const a=i*pi*.4+.3,x=Math.sin(a)*.25,z=Math.cos(a)*.25;beam(ch,frame,[0,.115,0],[x,.075,z],.04,.026);for(const d of [-.014,.014]){const o=new T.Mesh(new T.CylinderGeometry(.026,.026,.016,16),M(0x0c0d0e,.7,0,null));o.rotation.set(pi/2,0,a+.6,'YXZ');o.position.set(x+Math.cos(a+.6)*d,.027,z-Math.sin(a+.6)*d);ch.add(o)}}
 }
 // ---- The sky's light reaches everything alike; under this roof only part of
 // it does.
 const own=new Map(),px=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);px.needsUpdate=true
 {
  const dim=m=>{if(!m.isMeshStandardMaterial||m.transparent||m===light.glow||m.emissiveMap)return m;let c=own.get(m);if(!c){c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.aoMap=px;own.set(m,c)}return c}
  g.traverse(o=>{for(let q=o;q;q=q.parent)if(q===panel.mount||q===cctv.head)return;if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(dim):dim(o.material)})
  for(const m of [...panel.own,...inside]){m.aoMap=px;own.set(m,m)}
 }
 // day: 0 night to 1; dark: the park's power for the ride's lights is off.
 function update(s,day){
  const on=s.boothLight
  for(const m of own.values())m.aoMapIntensity=.9-.42*day
  lamp.intensity=on?1.2:0;light.glow.emissiveIntensity=on?1:0;light.lever.rotation.z=on?.5:-.5
  light.hit.label='Light switch · '+(on?'turn the light off':'turn the light on')
 }
 return {g,top,cctv,light,lamp,update}
}
