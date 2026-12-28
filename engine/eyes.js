// Looking around with a camera that stands somewhere: dragging turns the
// view, the wheel zooms toward the pointer. The view asks aim() once a
// picture, from the place and toward the heading its mode starts with.
const pi=Math.PI
export function makeEyes(cam){
 const look={yaw:0,pitch:0,dist:1,fov:0,heading:0,tilt:0},lens=(fov,dist)=>Math.min(100,fov*dist**.4)
 return {
  look,
  aim(e,yaw,pitch,fov){
   cam.position.copy(e);look.fov=fov
   const y=look.heading=yaw+look.yaw,p=look.tilt=Math.max(-1.45,Math.min(1.45,pitch+look.pitch))
   cam.lookAt(e.x+Math.sin(y)*Math.cos(p),e.y+Math.sin(p),e.z+Math.cos(y)*Math.cos(p));cam.fov=lens(fov,look.dist)
  },
  reset(){look.yaw=look.pitch=0;look.dist=1},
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
