// Independent, per-seat proof of the two gestures. Input is normalized to
// screen height, separate from the small travel of a latched restraint.
export const bit={bar:1,belt:2}
export function measure(part,dx,dy,h){
 const distance=Math.max(38,Math.min(92,h*.105))
 const travel=part==='bar'?Math.max(0,-dy):Math.hypot(dx,Math.max(0,dy))
 return {amount:Math.min(1,travel/distance),side:part==='belt'?Math.max(-1,Math.min(1,dx/distance)):0}
}
export function inspectionState(){
 return {checks:new Uint8Array(12),pull:null,recoil:null}
}
export function pullPose(s){
 if(s.pull)return s.pull
 const p=s.recoil
 if(!p)return null
 const t=s.time-p.end
 if(t>.24)return null
 const decay=p.fix?1-Math.min(1,t/.24):Math.exp(-21*t)*Math.cos(t*29)
 return {...p,amount:p.amount*decay,side:p.side*decay,release:t/.24}
}

// Follow the actual projected stroke from the grabbed hardware. The catch
// tolerates a small offset and snaps the last few millimetres into place.
export function fitGesture(fix,dx,dy,path){
 const lower=fix==='lower'
 const travel=Math.max(36,Math.abs(path.y))
 const fraction=(lower?dy:-dy)/travel
 const side=lower?0:Math.max(-1,Math.min(1,(dx-path.x*Math.min(1,Math.max(0,fraction)))/Math.max(59,.53*travel)))
 return {amount:Math.max(0,Math.min(1,fraction/(lower?.83:.84))),side:Math.abs(side)<.27?0:side}
}
