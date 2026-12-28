// What stands inside Superman's operator booth: the console across its open
// side, so that the operator looks down the platform over it (the player); it
// is built after the photographs of the sister ride's (chipped off-white sheet
// steel, its top sloping toward the operator, two doors with one latch, a
// narrower body) with the gray speaker box on a post of its own to the
// operator's left; under the pane toward the track a counter with the phone,
// the microphone and the keys; a monitor hung from the ceiling in the corner
// between the two; across from it a shelf with the manual and a fan; a stool
// under the counter, which the operator pulls up to the panel (stool.js);
// one light and its switch on the post at the way in. How Great Adventure's
// booth is laid out inside is an estimate (REALISM.md). The shell is in
// station.js, the LOCKOUT switch in lockgear.js, the release keys in
// relkeys.js.
//
// Everything stands in a group turned to face the way the operator does: x to
// their left (the world's z), y up, z ahead of them (against the world's x).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {P,RAIL,at} from './track.js'
import {station} from './platform.js'
import {glass} from './station.js'
import {sheet,audioBox,midX} from './desk.js'
import {stool,stoolAt} from './stool.js'
import {boothDesk} from '../iron-menace/boothdesk.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a)
const own=q=>({x0:q.z0,x1:q.z1,z0:-q.x1,z1:-q.x0}),b=own(station.booth),counter=own(station.desks.counter),shelf=own(station.desks.shelf),con={x:station.console.z,z:-station.console.x},ceil=glass.head+.04
// Where each camera hangs and its lens are estimates.
const lift=at(120),brake=at(799)
const cams=[
 {name:'LIFT',eye:V(24.6,P+5.4,14),aim:V(lift.x,lift.y-2,lift.z),fov:52},
 {name:'BRAKE RUN',eye:V(-41,brake.y+3.6,36.6),aim:V(brake.x-6,brake.y+.6,brake.z-3),fov:58},
 {name:'STATION LOAD',eye:V(station.front-.4,P+3.1,2.9),aim:V(-1.4,P+.6,1.4),fov:74},
 {name:'STATION UNLOAD',eye:V(station.rear+.4,P+3.1,-4.6),aim:V(1.2,P+.6,-.6),fov:74}
]
const keys=[['mode','OPERATION key',.06,.085,.35],['transferKey','TRANSFER key',.135,.1,.2],['bypass','MAINTENANCE key',.21,.08,.3],['trainBypass','TRAIN ERROR BYPASS key',.285,.105,.45],['panelPower','PANEL key',.36,.09,.55]]
export const lightSpot={x:station.booth.x0+.32,z:station.booth.z0+.62}
let seed=313;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
export function makeBooth({S,world,scene,renderer,panel,sky,cam}){
 const {M,B,beam,canvasTex,inside}=S,g=new T.Group();g.rotation.y=-pi/2;world.add(g);g.userData.keep=true
 const {x0,x1,z0,z1}=b
 // ---- The console. Built facing its own +z, its back at 0; turned to face the
 // operator. Its upper edge is as high as the sills beside it.
 const desk=new T.Group();desk.position.set(con.x,0,z1-.03);desk.rotation.y=pi;g.add(desk)
 const paint=M(0xcfc8ba,.52,.06,null),shade=M(0x25272a,.75,.1,null),metal=M(0xa9adb0,.35,.8,null),gray=M(0x878f93,.55,.25,null),pitch=.36
 const wide=(sheet.x1-sheet.x0)/1e3,mid=(sheet.x0+sheet.x1)/2e3-midX/1e3,up=sheet.y1/1e3+.004,low=-sheet.y0/1e3+.004
 const top=new T.Group();top.position.set(-midX/1e3,glass.sill-.052-up*Math.sin(pitch),.012+up*Math.cos(pitch));desk.add(top);top.rotation.x=-(pi/2-pitch)
 // A point of the slope in the console's own y and z: v up along it, w off it.
 const on=(v,w)=>[top.position.y+v*Math.sin(pitch)+w*Math.cos(pitch),top.position.z-v*Math.cos(pitch)+w*Math.sin(pitch)]
 {
  // A section across it, drawn from the side and pulled along x.
  const along=(pts,x,w,m,bevel=.003)=>{const s=new T.Shape(pts.map(([y,z])=>new T.Vector2(-z,y))),o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:w-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2}).rotateY(pi/2),m);o.position.x=x-w/2+bevel;o.castShadow=o.receiveShadow=true;desk.add(o);return o}
  // The lid: the plate's own steel, folded down at the front, back and sides.
  const hi=on(up,-.006),lo=on(-low,-.006),lip=lo[0]-.085,backLip=hi[0]-.2
  along([[backLip,hi[1]],[lip,lo[1]-.012],[lip,lo[1]],lo,hi],mid,wide+.012,paint)
  // Chips in the paint along the folds, down to the primer and rust.
  const chips=canvasTex(1024,96,(c,w,h)=>{c.clearRect(0,0,w,h);for(let i=0;i<26;i++){const e=rnd()<.7,x=rnd()*w,y=e?rnd()*7:rnd()*h,r=2+rnd()*rnd()*16;c.fillStyle='rgba(222,214,200,.9)';c.beginPath();c.ellipse(x,y,r+2.4,(r+2.4)*.4,0,0,7);c.fill();c.fillStyle=rnd()<.5?'#3a2119':'#241a17';c.beginPath();c.ellipse(x,y,r,r*.34,rnd()*.4-.2,0,7);c.fill()}})
  const cm=new T.MeshStandardMaterial({map:chips,transparent:true,roughness:.8,depthWrite:false}),cp=new T.Mesh(new T.PlaneGeometry(wide,.085),cm);cp.position.set(mid,lo[0]-.044,lo[1]+.0012);desk.add(cp)
  // The body: narrower, set back under the lid, on a kick space in shadow.
  const bw=wide-.11,bz=lo[1]-.06,h0=.085,h1=lip+.03
  along([[P+h0,.02],[P+h0,bz],[h1,bz],[h1+.1,.02]],mid,bw,paint);B(desk,shade,mid,P+h0/2,.02+(bz-.05)/2,bw-.03,h0,bz-.05)
  const f=bz+.0012,H=h1-P-h0
  for(const x of [-bw/2+.028,0,bw/2-.028])B(desk,shade,mid+x,P+h0+H/2,f,.0035,H-.05,.002)
  for(const y of [h0+.025,h0+H-.027])B(desk,shade,mid,P+y,f,bw-.053,.0035,.002)
  for(const x of [-bw/2+.022,bw/2-.022])for(const y of [h0+.12,h0+H-.13]){const o=new T.Mesh(new T.CylinderGeometry(.006,.006,.06,10),metal);o.position.set(mid+x,P+y,f+.003);desk.add(o)}
  // The latch of the right door: a plate with a flush paddle.
  B(desk,paint,mid+.036,P+h0+H-.13,f+.002,.036,.062,.005);B(desk,metal,mid+.036,P+h0+H-.122,f+.006,.02,.03,.004);B(desk,shade,mid+.036,P+h0+H-.148,f+.005,.01,.01,.002)
  for(const x of [-.3,.3])for(let k=0;k<5;k++)B(desk,shade,mid+x,P+.2+k*.018,f,.15,.005,.003)
  // The speaker box's post and foot, its lead over to the desk.
  const bxm=(audioBox.x0+audioBox.x1)/2e3-midX/1e3,by=(audioBox.y0+audioBox.y1)/2e3,[py,pz]=on(by,-.07)
  B(desk,gray,bxm,(P+.012+py)/2,pz,.06,py-P-.012,.06);B(desk,gray,bxm,P+.006,pz,.2,.012,.24);for(const x of [-.08,.08])for(const z of [-.09,.09])B(desk,metal,bxm+x,P+.016,pz+z,.018,.01,.018)
  const [cy,cz]=on(by-.06,-.05),lead=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(bxm,cy-.02,cz),V(bxm+.05,cy-.14,cz),V(bxm+.12,cy-.2,cz-.02),V(mid-bw/2+.004,cy-.17,cz-.04)]),24,.009,8),shade);lead.castShadow=true;desk.add(lead)
  // The desk's own supply comes up out of the floor behind it.
  for(const x of [.2,.28])beam(desk,metal,[mid+x,P+.02,.012],[mid+x,P+.5,.012],.022,.022,{round:true})
 }
 top.add(panel.mount);panel.mount.scale.setScalar(.001);top.updateWorldMatrix(true,true);panel.settle()
 top.userData.keep=true
 // A mat to stand on.
 {const o=new T.Mesh(new RoundedBoxGeometry(1,.014,.56,2,.006),M(0x17191b,.95,0,null));o.position.set(con.x+.03,P+.015,con.z);o.receiveShadow=true;g.add(o);for(let i=0;i<9;i++)B(g,0x222528,con.x+.03,P+.0225,con.z-.22+i*.055,.95,.002,.018,{shadow:false})}
 // ---- One plain light on the ceiling and its switch, on the door post.
 const light={at:V(x0+.077,P+1.16,z1-.036),hit:{kind:'light',label:''},glow:new T.MeshStandardMaterial({color:0xf2f1ea,emissive:0xfff3dc,emissiveIntensity:1,roughness:.5})}
 {
  const x=(x0+x1)/2,z=(z0+z1)/2,white=M(0xe6e6e0,.5,.1,null),y=ceil
  B(g,white,x,y-.012,z,1.06,.024,.2);const o=new T.Mesh(new RoundedBoxGeometry(1.02,.05,.17,3,.02),light.glow);o.position.set(x,y-.032,z);g.add(o);for(const s of [-1,1])B(g,white,x+s*.52,y-.032,z,.014,.056,.18)
  const plate=light.plate=new T.Group();plate.position.copy(light.at);g.add(plate)
  const box=new T.Mesh(new RoundedBoxGeometry(.03,.112,.056,2,.004),M(0xc3c6c6,.45,.5,null));box.position.x=-.013;plate.add(box)
  const face=new T.Mesh(new RoundedBoxGeometry(.006,.108,.054,2,.002),M(0xe9e2cd,.4,.05,null));face.position.x=.004;plate.add(face)
  B(plate,0x2a2b2c,.0075,0,0,.0012,.028,.013,{shadow:false});for(const h of [-.03,.03])B(plate,0xb9bcbe,.0075,h,0,.0016,.006,.006,{shadow:false})
  beam(g,M(0xc3c6c6,.45,.6,null),[light.at.x-.012,light.at.y+.055,light.at.z],[light.at.x-.012,ceil,light.at.z],.016,.016,{round:true})
  const lever=light.lever=new T.Group();lever.position.x=.006;plate.add(lever);const t=new T.Mesh(new RoundedBoxGeometry(.022,.0105,.0095,2,.003),M(0xf4f2ea,.3,.05,null));t.position.x=.009;lever.add(t)
 }
 // In the world's axes: view.js takes it down to the electrical room.
 const lamp=new T.PointLight(0xfff3e2,1,5,1.5);lamp.position.set(-(z0+z1)/2,ceil-.14,(x0+x1)/2);world.add(lamp)
 // ---- The stool: a round pad on four legs with a ring for the feet. Its own
 // middle is the pad's.
 const seat=new T.Group(),seatHit={kind:'stool',label:''};g.add(seat)
 {
  const pad=M(0x25282b,.8,0,null),chrome=M(0xb9bdc1,.25,.9,null),y=-stool.top,r=stool.r
  const s=new T.Shape([[0,-.05],[r-.012,-.05],[r,-.038],[r,-.014],[r-.02,0],[0,.004]].map(p=>new T.Vector2(...p))),o=new T.Mesh(new T.LatheGeometry(s.getPoints(),36),pad);o.castShadow=o.receiveShadow=true;seat.add(o)
  const rim=new T.Mesh(new T.TorusGeometry(r-.004,.006,8,40).rotateX(pi/2),chrome);rim.position.y=-.046;seat.add(rim)
  const foot=new T.Mesh(new T.TorusGeometry(.148,.009,8,36).rotateX(pi/2),chrome);foot.position.y=y+.25;foot.castShadow=true;seat.add(foot)
  for(let i=0;i<4;i++){const a=pi/4+i*pi/2,c=Math.cos(a),q=Math.sin(a);beam(seat,chrome,[c*.1,-.05,q*.1],[c*.178,y+.012,q*.178],.021,.021,{round:true});B(seat,0x17191b,c*.178,y+.008,q*.178,.03,.016,.03)}
 }
 // ---- The counter under the pane toward the track: built along x like the
 // other ride's and turned to face it (x there runs toward the desk).
 const turned=new T.Group();turned.rotation.y=-pi/2;g.add(turned)
 const half=counter.z1-.44,run=(a,c)=>({x0:a,x1:c,z0:-counter.x1,z1:-counter.x0})
 const eye={x:con.x,y:P+1.62,z:con.z},hung={x:x1-.42,y:ceil-.21,z:z1-.38},dx=eye.x-hung.x,dz=eye.z-hung.z
 turned.userData.consoleTop=top
 const cctv=boothDesk({g:turned,world,scene,renderer,B,M,canvasTex,booth:b,sky,cam,more:[{g:light.plate,hit:light.hit,r:.09,up:0},{g:seat,hit:seatHit,r:.16,up:0}],
  place:{P,name:'Superman',cams,keys,wall:true,station:{console:{x:con.z,z:-con.x},desks:{left:run(counter.z0,half),right:run(half,counter.z1)}},
   hang:{x:hung.z,y:hung.y,z:-hung.x,turn:Math.atan2(dx,dz)+pi/2,tilt:Math.atan2(hung.y-eye.y,Math.hypot(dx,dz)),ceil}}})
 // ---- The shelf across from it, on brackets: the binder with the ride's manual,
 // a cup of pens and a small fan; x along it, its wall at low z.
 const across=new T.Group();across.rotation.y=pi/2;g.add(across)
 {
  const y=P+.877,a=-shelf.z1,c=-shelf.z0,x=(shelf.x0+shelf.x1)/2,z=a+.36,lam=M(0x4b4f53,.42,.08,null),steel=M(0x26292c,.5,.45,null)
  B(across,lam,(a+c)/2,y-.017,x,c-a,.034,shelf.x1-shelf.x0);for(const k of [a+.12,c-.12]){B(across,steel,k,y-.05,x,.04,.026,.26);B(across,steel,k,y-.18,shelf.x0+.014,.04,.28,.028)}
  B(across,0x1d3f8f,z,y+.03,x,.27,.055,.3);B(across,0xf1efe8,z,y+.031,x+.005,.262,.045,.296);B(across,0x1d3f8f,z,y+.0595,x,.27,.004,.3);B(across,0xc0202a,z,y+.0622,x-.03,.16,.0008,.09)
  const cup=new T.Mesh(new T.CylinderGeometry(.036,.032,.1,18),M(0x1d2022,.5,.1,null));cup.position.set(z+.22,y+.05,shelf.x0+.08);across.add(cup);[[.01,.2,0x1b3fa0],[-.012,-.15,0x141414],[.004,-.02,0xb3141a]].forEach(([d,r,c])=>{const p=beam(across,c,[cup.position.x+d,y+.02,cup.position.z],[cup.position.x+d+r*.12,y+.155,cup.position.z+.01],.008,.008,{round:true});p.castShadow=false})
  const fan=new T.Group();fan.position.set(z+.46,y,shelf.x0+.13);fan.rotation.y=-.35;across.add(fan)
  const black=M(0x17191b,.5,.3,null),wire=M(0x4a4e51,.4,.7,null)
  const foot=new T.Mesh(new T.CylinderGeometry(.062,.07,.018,28),black);foot.position.y=.009;fan.add(foot);beam(fan,black,[0,.01,-.01],[0,.12,-.02],.018,.018,{round:true})
  const head=new T.Group();head.position.set(0,.18,0);head.rotation.x=-.12;fan.add(head);const motor=new T.Mesh(new T.CylinderGeometry(.03,.038,.06,20).rotateX(pi/2),black);motor.position.z=-.045;head.add(motor)
  for(const [r,d] of [[.1,.02],[.1,-.012],[.075,.028],[.05,.032],[.025,.034]]){const o=new T.Mesh(new T.TorusGeometry(r,.0016,6,36),wire);o.position.z=d;head.add(o)}
  for(let i=0;i<14;i++){const a=i*2*pi/14,c=Math.cos(a),q=Math.sin(a);beam(head,wire,[c*.012,q*.012,.034],[c*.1,q*.1,.02],.0018,.0018,{shadow:false});beam(head,wire,[c*.1,q*.1,.02],[c*.1,q*.1,-.012],.0018,.0018,{shadow:false})}
  const blades=light.blades=new T.Group();head.add(blades);for(let i=0;i<4;i++){const o=new T.Mesh(new T.CircleGeometry(.05,18),new T.MeshStandardMaterial({color:0x55595c,roughness:.4,metalness:.4,side:T.DoubleSide}));o.scale.y=.62;const k=new T.Group();k.rotation.z=i*pi/2;o.position.x=.044;o.rotation.x=.5;k.add(o);blades.add(k)}
 }
 // ---- The sky's light reaches everything alike; under this roof only part of
 // it does.
 const lit=new Map(),px=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);px.needsUpdate=true
 {
  const dim=m=>{if(!m.isMeshStandardMaterial||m.transparent||m===light.glow||m.emissiveMap)return m;let c=lit.get(m);if(!c){c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.aoMap=px;lit.set(m,c)}return c}
  g.traverse(o=>{for(let q=o;q;q=q.parent)if(q===panel.mount||q===cctv.head)return;if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(dim):dim(o.material)})
  for(const m of [...panel.own,...inside]){m.aoMap=px;lit.set(m,m)}
 }
 // day: 0 night to 1.
 function update(s,day){
  const on=s.boothLight
  for(const m of lit.values())m.aoMapIntensity=.9-.42*day
  lamp.intensity=on?1.2:0;light.glow.emissiveIntensity=on?1:0;light.lever.rotation.z=on?.5:-.5
  light.hit.label='Light switch · '+(on?'turn the light off':'turn the light on')
  {const q=stoolAt(s);seat.position.set(q.z,P+stool.top,-q.x);seat.rotation.y=.3+1.1*(s.op.sit??0);seatHit.label=s.op.sits?'Stool · stand up':'Stool · sit down at the panel'}
  light.blades.rotation.z=(s.time*31)%(2*pi)
 }
 return {g,top,cctv,light,lamp,lightAt:V(-light.at.z,light.at.y,light.at.x),update}
}
