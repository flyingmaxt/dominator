// How a person looks up close and what they wear: the large pictures with their
// relief, the color of the clothes, and what the face does. The body is the one
// from people.js, with the shapes of its face on top.
import * as T from 'three'
import {variants,bodyMaterial,nearGeometry,picture,farPicture} from './people.js'
import {portraits} from '../people/portraits-data.js'

const models=[],outfits=new Map(),worn=new WeakMap()
// Unpacking a body and decoding its pictures takes a moment. Do them one by one
// while the start menu is up, not when the player first walks up to someone.
let warming=typeof document==='undefined'
function warm(k=0){
 warming=true
 if(k<variants.length){model(k);setTimeout(warm,60,k+1)}
}
// The rest of them now, for a view that cannot do with a pause later on (a headset).
export async function everybody(){
 for(const k of variants.keys()){model(k);await new Promise(r=>setTimeout(r))}
 await Promise.all(models.map(async m=>{for(let i=0;i<200&&!(m.map.image&&m.relief.image);i++)await new Promise(r=>setTimeout(r,20))}))
}
// The large pictures of people nobody has been near for a while leave the
// graphics card; they come back from the decoded picture when needed.
const KEEP=16
let clock=0,swept=0
function sweep(){
 if(clock-swept<4000)return
 swept=clock
 const live=models.filter(m=>m?.used).sort((a,b)=>b.used-a.used)
 for(const m of live.slice(KEEP))if(clock-m.used>9000){m.map.dispose();m.relief.dispose();m.used=0}
}
const model=k=>models[k]??={geometry:nearGeometry(k),map:picture(portraits[k].atlas),relief:picture(portraits[k].relief,false)}

const rgb=c=>c.map(x=>x/255)
// Colors for plain clothes. None is close to a crew's or maintenance's, so
// uniforms stand out in a crowd.
const shirts=[[228,228,222],[44,45,50],[84,87,93],[150,153,158],[46,56,88],[112,36,46],[58,98,72],[104,108,72],[56,122,126],[142,178,204],[196,160,74],[212,148,164],[104,82,140],[190,172,144]].map(rgb)
const pants=[[70,88,116],[42,52,72],[46,46,50],[110,112,116],[176,158,122],[96,98,74]].map(rgb)
const mixed=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return (n^n>>>15)>>>0}
// 0: as photographed. Some keep their own, the rest wear another color.
export const shirtOf=(id,k)=>{const n=mixed(id*2654435761+11|0)%(shirts.length+6);return variants[k].dye[0]&&n<shirts.length?n+1:0}
export const pantsOf=(id,k)=>{const n=mixed(id*2246822519+5|0)%(pants.length+4);return variants[k].dye[1]&&n<pants.length?n+1:0}
// What the crew of a ride wears: shirt, pants and name tag, colors 0..255.
const uniforms={}
export function setUniform(role,colors){uniforms[role]=colors&&Object.fromEntries(Object.entries(colors).map(([k,c])=>[k,c&&rgb(c)]))}
function outfit(k,near,shirt,trousers,tag,key){
 const name=k+(near?'n':'f')+key
 if(!outfits.has(name)){
  const was=variants[k].dye.map(c=>c&&rgb(c)),dye={shirt:shirt&&was[0]&&[was[0],shirt],pants:trousers&&was[1]&&[was[1],trousers],tag}
  outfits.set(name,bodyMaterial(near?models[k].map:farPicture(k),near?models[k].relief:null,dye.shirt||dye.pants||dye.tag?dye:null))
 }
 return outfits.get(name)
}
export function dress(f,id,distance=0){
 if(!warming){warming=true;setTimeout(warm,300)}
 const prev=worn.get(f.mesh),k=f.variant
 // Hysteresis avoids flickering between resolutions while walking the platform.
 const m=distance<(prev?.near?8:6.5)?model(k):null
 if(m&&typeof performance!=='undefined'){clock=performance.now();m.used=clock;sweep()}
 // Keep the crowd surface until the pictures have decoded. The isolated
 // inspection arm is cut once during startup and needs its final mesh.
 const near=!!m&&(distance===0||!!(m.map.image&&m.relief.image)),role=variants[k].role,own=role!=='guest'&&uniforms[role]
 const key=own?role+JSON.stringify(own):id==null?'':shirtOf(id,k)+'/'+pantsOf(id,k)
 if(prev?.near===near&&prev.key===key)return
 const a=!own&&key?shirtOf(id,k):0,b=!own&&key?pantsOf(id,k):0
 f.surface(near?m.geometry:undefined,outfit(k,near,own?own.shirt:shirts[a-1],own?own.pants:pants[b-1],own?.tag,key))
 worn.set(f.mesh,{near,key})
}

// The blink is driven by the shared pose. The rest of the face goes its own way
// on each person: chat moves the lips, load presses, light lifts the stomach,
// and a drop is what people shout on.
const wave=(n,seed)=>{n=mixed(Math.floor(n)*7919+seed*104729|0);return n/4294967296}
export function react(f,p,time,chat=0,load=0,light=0){
 const face=f.mesh.morphTargetInfluences
 if(!face)return
 const id=p.id??0,joy=p.excitement??.5,fear=p.fear??.5
 const idle=.3+.2*Math.sin(time*.6+id*1.9)
 const worry=Math.min(1,fear*(.05+.8*load+.6*light))
 const talk=chat*(.5+.5*Math.sin(time*(8.3+id%3)+3*Math.sin(time*2.7+id)))*(Math.sin(time*.9+id)>-.45?1:.15)
 // Everybody shouts for a while, then draws breath.
 const loud=Math.max(0,Math.min(1,(light-.3)*2.4))*(.45+.55*Math.max(joy,fear)),breath=.72+.28*Math.sin(time*2.2+id*1.7)
 const shout=wave(id,3)<.18?.15*loud:loud*breath
 face[1]=Math.max(.001,Math.min(1,joy*(idle+light*.8+(p.rode?.4:0))+chat*.35)*(1-worry))
 face[2]=Math.max(.001,worry)
 face[3]=Math.max(.001,Math.min(1,shout*.9+talk*.42))
 // The eyes go from one thing to the next, not steadily.
 const pace=.55+.5*wave(id,9),n=time*pace+wave(id,2)*9
 face[4]=light>.4?0:(wave(n,id)-.5)*1.1*(wave(n+.5,id+1)<.6?1:.2)
}
// Somebody at work: calm, eyes about.
export const attend=(f,t,chat=0)=>react(f,{id:f.variant+3,excitement:.45,fear:0},t,chat)

// Measure in world space so moving cars, rotating cabins and translated
// station groups all use the same distance limits.
export function wardrobe(camera,post){
 const point=new T.Vector3()
 return (f,guest,t,g=1)=>{
  const root=f.root
  root.updateWorldMatrix(true,false)
  point.set(0,1.32,0).applyMatrix4(root.matrixWorld)
  dress(f,guest?.id,point.distanceTo(camera.position)*[1,1.2,1.5,1.85][post.level])
  if(guest)react(f,guest,t,0,Math.max(0,Math.min(1,(g-1)/2)),Math.max(0,Math.min(1,1-g)))
  else attend(f,t)
 }
}
