// First-person station movement, independent of the simulation time multiplier.
import {station,loadFence} from './sim.js'
const bo=station.booth,doorX=bo.x-bo.w/2
export const atDesk=p=>Math.abs(p.x-bo.x)<1&&p.z>=bo.z-.45&&p.z<=bo.z+.94
export const inDoor=p=>Math.abs(p.x-doorX)<.94&&p.z>3.02
function clear(side,x,z){
 if(side===-1){
  if(z>3.76||x>bo.x+bo.w/2-.23||x>=doorX-.34&&z<1.65)return false
  if(Math.abs(x-bo.x)<.82&&z<2.37)return false
  if(x>=doorX+.2)return true
  if(x>doorX-.2)return z>=3.36&&z<=3.71
  if(x>doorX-.34)return true
 }
 const k=station.areas[side<0?1:side]
 if(x<k.x0+.19||x>(side===0?station.front-.31:doorX-.2))return false
 const lateral=side===0?-z:z
 if(x<k.x1+.18)return lateral>=1.89&&lateral<=2.77
 if(lateral<.85)return false
 if(side===0)return z>=(x<loadFence[1][0]-.19?loadFence[0][1]:station.gateZ)+.19
 if(z>3.29)return false
 if(z>2.59&&station.shelves.some(a=>Math.abs(a-x)<1.39))return false
 if(z>2.54&&[2.78,-8.45].some(a=>Math.abs(a-x)<.39))return false
 return true
}

export function walk(s,yaw,forward,right,dt,fast=false){
 if(!s.player)return
 const side=s.playerSide,c=side<0?s.boothOp:s.crews[side]
 const length=Math.hypot(forward,right)
 if(length||!c.action)c.heading=yaw
 if(!length){if(!c.action)c.moving=false;return}
 if(side>=0){
  c.action=null;c.goal=null;c.state='walking';s.signal(side,'none');s.enabled=false
 }
 const speed=(fast?3.35:1.76)*dt/length
 const dx=(Math.sin(yaw)*forward-Math.cos(yaw)*right)*speed
 const dz=(Math.cos(yaw)*forward+Math.sin(yaw)*right)*speed
 const n=Math.ceil(Math.hypot(dx,dz)/.04),x=c.x,z=c.z
 for(let i=0;i<n;i++){
  const next=c.x+dx/n,edge=station.areas[side]?.x1
  const blocked=side>=0&&!s.staffReleased&&(c.x<=edge?next>edge-.13&&next>c.x:next<edge+.13&&next<c.x)
  if(!blocked&&clear(side,next,c.z))c.x=next
  if(clear(side,c.x,c.z+dz/n))c.z+=dz/n
 }
 c.moving=Math.hypot(c.x-x,c.z-z)>.0001
}
