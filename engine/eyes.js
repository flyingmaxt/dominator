// Looking around with a camera that stands somewhere: dragging turns the
// view, the wheel zooms toward the pointer. The view asks aim() once a
// picture, from the place and toward the heading its mode starts with.
import * as T from 'three'
const pi=Math.PI
export function makeEyes(cam){
 // turn: a heading and a tilt the eyes go to with the next picture.
 const look={yaw:0,pitch:0,dist:1,fov:0,heading:0,tilt:0,turn:null},lens=(fov,dist)=>Math.min(100,fov*dist**.4)
 return {
  look,
  aim(e,yaw,pitch,fov){
   cam.position.copy(e);look.fov=fov
   if(look.turn){look.yaw=look.turn.yaw-yaw;look.pitch=look.turn.pitch-pitch;look.turn=null}
   const y=look.heading=yaw+look.yaw,p=look.tilt=Math.max(-1.45,Math.min(1.45,pitch+look.pitch))
   cam.lookAt(e.x+Math.sin(y)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(y)*Math.cos(p));cam.fov=lens(fov,look.dist)
  },
  reset(){look.yaw=look.pitch=0;look.dist=1;look.turn=null},
  turnTo(yaw,pitch=0){look.turn={yaw,pitch};look.heading=yaw;look.tilt=pitch},
  // Turned to a heading, level with the eyes at 0; a step (k, 0 to 1) that way.
  lead(yaw,pitch,k){const d=yaw-look.heading;look.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*k;look.pitch+=(pitch-look.tilt)*k},
  // The eyes toward a point, a share k of the way there; returns what is left.
  face(p,k){
   if(!look.fov)return 0
   const dx=p.x-cam.position.x,dz=p.z-cam.position.z,y=Math.atan2(dx,dz)-look.heading,d=Math.atan2(Math.sin(y),Math.cos(y)),h=Math.atan2(p.y-cam.position.y,Math.hypot(dx,dz))-look.tilt
   look.yaw+=d*k;look.heading+=d*k;look.pitch=Math.max(-1.2,Math.min(1.2,look.pitch+h*k));look.tilt+=h*k
   return Math.abs(d)*(1-k)
  },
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
  }
 }
}
// The height of a mechanic's eyes: down on a knee for what is low, up on a
// platform ladder for what is high, the head as close to the work as an arm is
// long. placeOf, pointById, eyesFor are the ride's (defects.js).
export function makeStoop({look,placeOf,pointById,eyesFor,keepSight,stand=1.66}){
 const lean={x:0,z:0},V=(x,y,z)=>new T.Vector3(x,y,z);let eyeUp=stand,climb=null
 return {
  lean,get eye(){return eyeUp},get climb(){return climb},
  reset(){eyeUp=stand;lean.x=lean.z=0},
  // Where the eyes of whoever stands at o are, ms after the last picture.
  eyes(s,o,ms,steady=false){
   const g=s.wrench?s.gauge:null,d=g?.d,p=d?pointById[d.p]:g?.p,i=d?p.items.find(i=>i.id===d.item):g?.item,busy=i&&(s.gripping||s.turning||g?.q),hands=i&&(s.gripping||s.turning),y=o.y??0
   const k=g?.kind==='gate'&&s.unlocking?g.g.lockAt:null,w=k??(busy?placeOf(s,p,i):null),want=k?1.52:busy?eyesFor(i,w,y):stand,up=want>1.75||eyeUp>1.75,ease=steady?1:1-Math.exp(-Math.min(200,ms)/(up?420:260))
   const dx=w?w.x-o.x:0,dz=w?w.z-o.z:0,far=Math.hypot(dx,dz)||1,near=hands||k?Math.min(want>1.75?.45:.75,Math.max(0,far-Math.sqrt(Math.max(.04,.36-(y+want-w.y)**2)))):0
   const was=V(o.x+lean.x,y+eyeUp,o.z+lean.z)
   climb=want>1.75?{x:o.x,y,z:o.z,h:want-1.6,a:Math.atan2(dx,dz)}:eyeUp>1.75?climb:null
   eyeUp+=(want-eyeUp)*ease;lean.x+=(dx/far*near-lean.x)*ease;lean.z+=(dz/far*near-lean.z)*ease
   const e=V(o.x+lean.x,y+eyeUp,o.z+lean.z);if(w&&!look.turn)keepSight(look,w,was,e);return e
  }
 }
}
