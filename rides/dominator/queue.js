// The Dominator's two queues: routes from the lot to each tower's load gate.
import {Line as BaseLine,route,spacing,limit} from '../../engine/line.js'
import {feeder} from './platform.js'
export {spacing,limit}
export function lotPoint(u,v){
 const c=Math.cos(.997),s=Math.sin(.997)
 return [15.7+c*u-s*v,-7.9+s*u+c*v]
}
function path(drop){
 const v=drop?.01:-3.84
 const nodes=[drop?[12.16,-.19]:[-5.51,-6.84],...feeder(drop).slice(1),
  ...[[7.5,v+1.16],[7.5,v],[-7.5,v],[-7.5,v-1.16],[9.65,v-1.16],[13,v-1.16],[17,v-1.16]].map(p=>lotPoint(...p))]
 // The two hairpins in the lot have a 1.16 m lane pitch.
 return route(nodes,(i,n)=>i>=n-7?.575:.64)
}
export const paths=[path(false),path(true)]
export class Line extends BaseLine{
 constructor(drop){
  super(paths[Number(drop)],{fastSide:drop?-1.05:1.05})
  this.drop=drop;this.phase=drop?.8:0
 }
 // Keep the next group behind the last admitted guest until they move off.
 holdBack(boarding,n){
  return boarding==null?0:Math.min(n*spacing,Math.max(0,(n-1)*1.02*1.97+spacing-boarding*1.97))
 }
}
