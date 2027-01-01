// The paints Ka's steel and station share, in three.js, and building along its
// track. Colors are read off photographs of 2005 to 2020: bright green rails
// and lattice on the course, turquoise on the flat ladder track, the storage
// tracks and the tower, dark blue columns under the return hill.
import * as T from 'three'
import {worldMapped} from '../../engine/look.js'
import {along} from '../../engine/along.js'
import {frame} from './track.js'

// Fitted to the scan's returns: rails 1.2 m apart, two lower tubes .84 m apart
// and .97 m under the rails' tops. All up from the top of the rails.
export const gauge=.46,railR=.072,chord={z:.36,y:-.97,r:.062}
export function steel(st){
 const {M,canvasTex,diamond,link,weather,rnd}=st
 const paint=(color,o={},w={})=>weather(new T.MeshStandardMaterial({color,roughness:.4,metalness:.12,...o}),{scale:.6,amount:.05,streak:.12,rough:.1,grime:[.2,.24,.18],seed:7,...w})
 const greenM=paint(0x2fb540,{roughness:.36}),greenS=M(0x2fb540,.38,.1,null),greenD=M(0x1f7f33,.5,.12,null)
 const tealM=paint(0x1c9a94,{roughness:.42},{seed:4,grime:[.2,.24,.26]}),tealS=M(0x239c97,.42,.12,null),tealD=M(0x14706c,.5,.15,null)
 const navyM=paint(0x263a55,{roughness:.42},{seed:3,grime:[.3,.32,.34]}),navyS=M(0x263a55,.45,.12,null)
 const chrome=M(0xd4d8da,.2,.95,null),zinc=M(0xaeb3b5,.42,.7,null),grey=M(0x9ba1a4,.45,.35,null),alu=M(0xb9bdbf,.38,.75,null),rubber=M(0x141516,.9,.02,null),dark=M(0x202326,.55,.4,null),cable=M(0x1a1c1f,.55,.35,null),concrete=M(0xbab6ac,.92,0),white=M(0xe8eae9,.45,.05,null),yellow=M(0xe5b413,.5,.05,null),rust=M(0x6f4a35,.75,.2,null)
 // A rail: its paint, and the brown and bright band where the wheels run, on
 // top, outside and underneath.
 const rail=(paint,worn)=>new T.MeshStandardMaterial({map:canvasTex(256,64,(g,w,h)=>{
  g.fillStyle=paint;g.fillRect(0,0,w,h)
  for(const [u,d] of [[0,.07],[.25,.13],[.5,.07],[.75,.07],[1,.07]]){const q=g.createLinearGradient((u-d)*w,0,(u+d)*w,0);for(const [k,c] of [[0,'0)'],[.22,'.92)'],[.5,'1)'],[.78,'.92)'],[1,'0)']])q.addColorStop(k,`rgba(${worn},${c}`);g.fillStyle=q;g.fillRect((u-d)*w,0,2*d*w,h)}
  for(let i=0;i<90;i++){g.fillStyle=`rgba(${rnd()<.5?'60,38,26':'176,160,146'},${.08+rnd()*.2})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*8,4+rnd()*20)}
 },true),roughness:.34,metalness:.3})
 const railM=rail('#2fb540','104,72,54'),railT=rail('#239c97','92,86,80')
 const plateG=new T.MeshStandardMaterial({map:diamond('#7f8386','#565a5d','#b3b8ba'),roughness:.46,metalness:.5,envMapIntensity:.8})
 const grateM=worldMapped(new T.MeshStandardMaterial({map:canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<16;i++){g.fillStyle='#74797c';g.fillRect(0,i*16,w,6);g.fillStyle='#a7adb0';g.fillRect(0,i*16,w,2)}for(let i=0;i<4;i++){g.fillStyle='#6b7073';g.fillRect(i*64,0,6,h)}},true),transparent:true,alphaTest:.35,side:T.DoubleSide,roughness:.5,metalness:.6}),.5)
 return {...along(st,frame),left:along(st,s=>frame(s,-1)),paint,greenM,greenS,greenD,tealM,tealS,tealD,navyM,navyS,chrome,zinc,grey,alu,rubber,dark,cable,concrete,white,yellow,rust,railM,railT,plateG,grateM,netM:link('#8f9698','#33373a',.8)}
}
// Many alike, along the track, in stretches so that what is behind the camera
// is left out: cylinders from a to b, and boxes or shapes that sit on the rail.
const rodG=new T.CylinderGeometry(1,1,1,6,1,true),up=new T.Vector3(0,1,0)
export function many(frameAt){
 const q=new T.Quaternion(),d=new T.Vector3()
 const rows=(p,g,mat,tiles,shadow)=>[...tiles.values()].map(l=>{const o=new T.InstancedMesh(g,mat,l.length);l.forEach((m,i)=>o.setMatrixAt(i,m));o.castShadow=shadow;o.receiveShadow=true;o.computeBoundingSphere();p.add(o);return o})
 const into=(tiles,k,m)=>{if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(m)}
 return {
  rods(p,mat,shadow=true){const tiles=new Map();return {
   add(a,b,r,key){d.subVectors(b,a);const l=d.length();q.setFromUnitVectors(up,d.divideScalar(l));into(tiles,key,new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q.clone(),new T.Vector3(r,l,r)))},
   done:()=>rows(p,rodG,mat,tiles,shadow)
  }},
  // list of [s, along, up, across], and the boxes' size or one shape for all.
  blocks(p,mat,size,list,{path=frameAt,shadow=true,geometry=null,tile=60}={}){
   const tiles=new Map(),m=new T.Matrix4()
   for(const [s,dx,dn,dz] of list){const f=path(s);into(tiles,Math.floor(s/tile),new T.Matrix4().makeBasis(f.t,f.n,f.b).setPosition(f.p.clone().addScaledVector(f.t,dx).addScaledVector(f.n,dn).addScaledVector(f.b,dz)).multiply(m.makeScale(...(geometry?[1,1,1]:size))))}
   return rows(p,geometry||new T.BoxGeometry(1,1,1),mat,tiles,shadow)
  }
 }
}
