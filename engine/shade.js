// The sky's light reaches everything in a three.js scene alike; under a roof
// only part of it does, and what the sunlit ground around throws back comes in
// from all sides, warmer. indoors() gives a ride's station that: shade(o)
// swaps every material under o for a copy that takes k of the sky's light and
// gives back a little of its own color.
import * as T from 'three'
export function indoors(open=[]){
 const bounce=new T.Color(1,.9,.76),px=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);px.needsUpdate=true
 const own=new Map(),done=new Set(open)
 function shade(o,k=.3,back=.3){
  const dim=m=>{
   if(!m.isMeshStandardMaterial||m.transparent||m.emissiveMap||done.has(m))return m
   let c=own.get(m)
   if(!c){
    c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;c.aoMap=px;c.aoMapIntensity=k
    if(!c.emissive.getHex()){c.emissive.copy(c.color).multiply(bounce).multiplyScalar(back*(1-.8*c.metalness));c.emissiveMap=c.map}
    own.set(m,c);done.add(c)
   }
   return c
  }
  o.traverse(q=>{if(q.isMesh&&!q.userData.sky)q.material=Array.isArray(q.material)?q.material.map(dim):dim(q.material)})
 }
 return {shade,own,px}
}
