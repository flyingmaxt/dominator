// One shape many times over: laid out in square tiles, so that what is out of
// sight is not drawn. And the parked cars that every lot is full of.
import * as T from 'three'
import {prep,bx,cy,extrude} from './along.js'
const pi=Math.PI,one=new T.Vector3(1,1,1),up=new T.Vector3(0,1,0)
export const placed=(x,y,z,yaw=0,s=one)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(up,yaw),s)
export function many(parent,geometry,mat,list,{shadow=true,tile=45,colors}={}){
 const tiles=new Map();list.forEach((m,i)=>{const k=Math.floor(m.elements[12]/tile)+','+Math.floor(m.elements[14]/tile);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(i)})
 for(const l of tiles.values()){const o=new T.InstancedMesh(geometry,mat,l.length);o.castShadow=shadow;o.receiveShadow=true;l.forEach((k,i)=>{o.setMatrixAt(i,list[k]);if(colors)o.setColorAt(i,colors[k])});o.computeBoundingSphere();o.userData.keep=true;parent.add(o)}
}
// spots: [x, y, z, yaw] of cars standing along x.
const side=[[-2.2,.3],[-2.24,.62],[-2.12,.86],[-1.3,.94],[-.78,1.38],[.62,1.43],[1.32,1.02],[2.05,.92],[2.24,.7],[2.26,.32]]
const paints=[0xf2f2f0,0x1c1d20,0x8d9296,0x5c6166,0xb8bcbf,0x7a1d1f,0x23395e,0x2f3336,0xd8d4c8,0x3c5a48]
export function cars(parent,{M,rnd},spots,{tile=70}={}){
 const g=[extrude(side,1.74).translate(0,0,-.87)];for(const x of [-1.38,1.4])for(const z of [-.78,.78])g.push(cy(.32,.2,'z',x,.32,z,12))
 const win=[extrude([[-1.16,.95],[-.74,1.33],[-.02,1.36],[-.02,.95]],1.76).translate(0,0,-.88),extrude([[.04,.95],[.04,1.36],[.58,1.38],[1.16,1.0]],1.76).translate(0,0,-.88),bx(.02,.5,1.5,-1.05,1.13,0)]
 const C=paints.map(c=>new T.Color(c)),m=spots.map(([x,y,z,yaw])=>placed(x,y,z,yaw+(rnd()<.5?0:pi),new T.Vector3(1+rnd()*.12,1+rnd()*.24,1))),colors=spots.map(()=>C[Math.floor(rnd()*rnd()*1.6*C.length)%C.length])
 many(parent,prep(g),M(0xffffff,.32,.35,null),m,{colors,tile});many(parent,prep(win),M(0x14181c,.12,.2,null),m,{shadow:false,tile})
}
