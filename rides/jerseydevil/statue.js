// The red devil on the dark rock beside the lift, in three.js, after the
// player's two videos: crouched with its hands between its feet, ram's horns,
// wings up behind it. Local axes: x where it looks, y up, z its right.
import * as T from 'three'
import {prep} from '../../engine/along.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI
// A limb: a smooth tube through points, each with its own radius [x,y,z,r].
function limb(points,{seg=10,n=0,ribs=0}={}){
 const c=new T.CatmullRomCurve3(points.map(p=>V(p[0],p[1],p[2])),false,'centripetal'),m=n||points.length*5,f=c.computeFrenetFrames(m,false),pos=[],idx=[]
 const radius=u=>{const k=u*(points.length-1),i=Math.min(points.length-2,Math.floor(k)),q=k-i,s=q*q*(3-2*q);return points[i][3]*(1-s)+points[i+1][3]*s}
 for(let i=0;i<=m;i++){const u=i/m,p=c.getPoint(u),r=radius(u)*(ribs?1-.16*Math.abs(Math.sin(u*ribs*pi)):1);for(let j=0;j<=seg;j++){const a=j/seg*2*pi,q=p.clone().addScaledVector(f.normals[i],Math.cos(a)*r).addScaledVector(f.binormals[i],Math.sin(a)*r);pos.push(q.x,q.y,q.z)}}
 for(let i=0;i<m;i++)for(let j=0;j<seg;j++){const o=i*(seg+1)+j;idx.push(o,o+1,o+seg+1,o+1,o+seg+2,o+seg+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g
}
const ball=(x,y,z,a,b=a,c=a)=>new T.SphereGeometry(1,16,12).scale(a,b,c).translate(x,y,z)
const both=f=>[f(1),f(-1)].flat()
export function makeStatue({M}){
 const g=new T.Group(),red=M(0xb01219,.26,.08,null),deep=M(0x6d0b10,.34,.08,null),black=M(0x1b1c20,.38,.12,null),teeth=M(0xe9e2cc,.4,0,null),rock=M(0x2f2f31,.72,.08)
 const add=(list,mat)=>{const o=new T.Mesh(prep(list.map(q=>{q=q.index?q.toNonIndexed():q;if(!q.attributes.uv)q.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count*2),2));return q})),mat);o.castShadow=o.receiveShadow=true;g.add(o);return o}
 add([
  // Trunk, neck and head; brow, cheeks, snout and lower jaw.
  limb([[-.42,.62,0,.24],[-.3,.95,0,.3],[-.02,1.35,0,.37],[.24,1.66,0,.34],[.5,1.86,0,.19]],{seg:14}),
  ball(.14,1.62,.26,.24,.2,.24),ball(.14,1.62,-.26,.24,.2,.24),ball(.27,1.42,.15,.17,.19,.17),ball(.27,1.42,-.15,.17,.19,.17),
  ball(.74,2,0,.25,.24,.2),ball(.9,2.06,0,.14,.07,.19),ball(.95,1.93,0,.1,.07,.09),ball(.89,1.88,.1,.09,.07,.07),ball(.89,1.88,-.1,.09,.07,.07),limb([[.7,1.86,0,.12],[.85,1.74,0,.1],[1.02,1.72,0,.05]]),
  ...both(k=>[limb([[.66,2,k*.17,.07],[.56,2.06,k*.36,.05],[.5,2.12,k*.52,.008]]),
   // Legs drawn up, feet with claws; arms down to the rock between them.
   limb([[-.34,.72,k*.18,.25],[.12,.96,k*.42,.24],[.68,1.04,k*.56,.16],[.52,.62,k*.55,.15],[.26,.2,k*.52,.09],[.4,.08,k*.54,.09],[.78,.05,k*.6,.05]],{seg:12}),
   limb([[.14,1.68,k*.34,.16],[.12,1.42,k*.58,.14],[.2,1.1,k*.6,.12],[.42,.62,k*.4,.11],[.66,.2,k*.24,.07],[.8,.07,k*.22,.08]],{seg:12}),
   ...[-.1,0,.1].map(q=>limb([[.8,.08,k*.22+q*.7,.04],[.94,.07,k*.22+q,.03],[1.02,.01,k*.22+q*1.2,.01]],{seg:6})),
   // The wing's arm and fingers.
   limb([[-.08,1.62,k*.22,.13],[-.46,1.95,k*.6,.1],[-.72,2.62,k*.86,.085],[-.66,3.28,k*1,.075],[-.6,3.42,k*1.02,.085],[-.32,3.66,k*1.08,.035]],{seg:9}),
   ...[[-1.32,2.2,1.62,.6],[-1.2,1.3,1.5,.55],[-.92,.62,1.02,.5]].map(([x,y,z])=>limb([[-.65,3.34,k*1.01,.06],[(x-.65)/2-.16,(y+3.3)/2+.1,k*((z+1)/2+.1),.045],[x,y,k*z,.018]],{seg:7}))]),
  limb([[-.46,.6,0,.13],[-.9,.24,.1,.09],[-1.2,-.22,.34,.06],[-1.05,-.62,.62,.045],[-.7,-.8,.8,.03]],{seg:8})
 ],red)
 // Skin between the fingers, sagging in, scalloped along its edge.
 {
  const parts=[];for(const k of [-1,1]){const root=[-.12,1.5,.2],tips=[[-1.32,2.2,1.62],[-1.2,1.3,1.5],[-.92,.62,1.02],[-.34,.8,.3]],w=[-.65,3.34,1.01]
   tips.slice(0,-1).forEach((a,i)=>{const b=tips[i+1],o=i===2?[-.3,1.72,.42]:w,n=7,pos=[],idx=[];for(let r=0;r<=n;r++)for(let q=0;q<=n;q++){const u=r/n,v=q/n,dip=1-.22*Math.sin(v*pi)*u,e=[0,1,2].map(j=>o[j]*(i===2?(1-v):1)+(i===2?v*root[j]:0)),t=[0,1,2].map(j=>a[j]*(1-v)+b[j]*v);const p=[0,1,2].map(j=>e[j]+(t[j]-e[j])*u*dip);pos.push(p[0]+.07*Math.sin(u*pi)*Math.sin(v*pi),p[1],k*p[2]);if(r<n&&q<n){const c=r*(n+1)+q;idx.push(c,c+1,c+n+1,c+1,c+n+2,c+n+1)}}
    const m=new T.BufferGeometry();m.setAttribute('position',new T.Float32BufferAttribute(pos,3));m.setIndex(idx);m.computeVertexNormals();parts.push(m)})}
  const skin=deep.clone();skin.side=T.DoubleSide;skin.color.set(0x3b090c);skin.roughness=.42;add(parts,skin)
 }
 add(both(k=>[limb([[.6,2.16,k*.12,.085],[.4,2.36,k*.26,.095],[.14,2.28,k*.42,.085],[.08,2.02,k*.52,.07],[.26,1.84,k*.6,.052],[.46,1.9,k*.66,.03],[.5,2.02,k*.68,.008]],{seg:10,n:44,ribs:22}),ball(.93,2.0,k*.09,.028),
  ...[-.1,0,.1].map(q=>limb([[.76,.06,k*.6+q,.028],[.9,.04,k*.6+q*1.3,.006]],{seg:6}))]).concat([ball(.9,1.79,0,.1,.035,.075)]),black)
 add([-.07,-.035,0,.035,.07].flatMap(z=>[new T.ConeGeometry(.013,.05,5).rotateX(pi).translate(.965-Math.abs(z)*.5,1.855,z),new T.ConeGeometry(.012,.045,5).translate(.99-Math.abs(z)*.5,1.79,z)]),teeth)
 // The rock under it, split into ledges.
 {
  const n=26,m=12,pos=[],idx=[],h=1.75,noise=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)}
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=i/n*2*pi,k=i%n,u=j/m,r=(1.5-.62*u**1.3)*(.86+.2*noise(k>>1,j>>1)+.14*noise(k,j))*(j===m?.55:1);pos.push(Math.cos(a)*r*1.12+.12,-u*0-h*(1-u)+(j&&j<m?.12*(noise(k,j+9)-.5):0)+.02,Math.sin(a)*r)}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const o=j*(n+1)+i;idx.push(o,o+n+1,o+1,o+1,o+n+1,o+n+2)}const top=pos.length/3;pos.push(.12,.05,0);for(let i=0;i<n;i++)idx.push(m*(n+1)+i,top,m*(n+1)+i+1)
  let s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(pos,3));s.setIndex(idx);s=s.toNonIndexed();s.computeVertexNormals();add([s],rock)
 }
 return g
}
