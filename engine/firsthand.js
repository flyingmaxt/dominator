// The player's own arms and hands, seen from their eyes: a crew member's arms
// with every finger, in work gloves if wanted, holding what they are given.
// They hang below the picture until there is something to hold. The gloves are
// drawn over the body's own hands: gray knit, a black dipped palm and a ribbed
// cuff with a colored hem (made up, after common ones).
import * as T from 'three'
import {Person} from './people.js'
import {finest} from './lod.js'

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),min=Math.min,smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const cuff=.072
// Loop's subdivision of a welded skin, so that a finger close to the eyes is
// round. vs: {p:[x,y,z], w:Map(bone→weight)}.
function subdivide(vs,tris){
 const edge=new Map(),key=(a,b)=>a<b?a*1e5+b:b*1e5+a,near=vs.map(()=>new Set()),rim=vs.map(()=>[])
 for(const [a,b,c] of tris)for(const [i,j,k] of [[a,b,c],[b,c,a],[c,a,b]]){const e=key(i,j);(edge.get(e)??edge.set(e,{i,j,far:[]}).get(e)).far.push(k);near[i].add(j);near[j].add(i)}
 for(const e of edge.values())if(e.far.length===1){rim[e.i].push(e.j);rim[e.j].push(e.i)}
 const mix=l=>{const p=[0,0,0],w=new Map();for(const [v,k] of l){for(let c=0;c<3;c++)p[c]+=v.p[c]*k;for(const [b,x] of v.w)w.set(b,(w.get(b)??0)+x*k)}return {p,w}}
 const out=vs.map((v,i)=>{
  if(rim[i].length)return {p:v.p.map((x,c)=>.75*x+.125*(vs[rim[i][0]].p[c]+(vs[rim[i][1]]??v).p[c])),w:v.w}
  const l=[...near[i]],n=l.length;if(!n)return v;const b=n===3?3/16:3/(8*n);return {p:v.p.map((x,c)=>x*(1-n*b)+b*l.reduce((s,j)=>s+vs[j].p[c],0)),w:v.w}
 })
 for(const e of edge.values()){e.at=out.length;out.push(e.far.length===2?mix([[vs[e.i],.375],[vs[e.j],.375],[vs[e.far[0]],.125],[vs[e.far[1]],.125]]):mix([[vs[e.i],.5],[vs[e.j],.5]]))}
 const at=(a,b)=>edge.get(key(a,b)).at
 return [out,tris.flatMap(([a,b,c])=>{const x=at(a,b),y=at(b,c),z=at(c,a);return [[a,x,z],[b,y,x],[c,z,y],[x,y,z]]})]
}
const gloveMaterial=({back=0x60676b,palm=0x15171a,hem=0xc4431a}={})=>{
 const m=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,metalness:0,side:T.DoubleSide}),lin=c=>{const q=new T.Color(c);return `vec3(${q.r.toFixed(4)},${q.g.toFixed(4)},${q.b.toFixed(4)})`}
 m.onBeforeCompile=sh=>{
  sh.vertexShader='attribute vec3 rest;attribute vec2 coat;varying vec3 vRest;varying vec2 vCoat;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=rest;vCoat=coat;')
  sh.fragmentShader=`varying vec3 vRest;varying vec2 vCoat;
  float h1(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float dip,ribs,edgeOf,relief;
  // Height of the cloth or the coating, mm.
  float knit(vec3 p){
   float fade=1.-smoothstep(.25,.75,fwidth(p.x)+fwidth(p.y));
   float row=p.x*3.6,col=p.y*3.1;float v=abs(fract(col+.5*0.)-.5);return .13*fade*(sin(row*2.+v*7.)*.5+.5)*(1.-pow(abs(fract(col)*2.-1.),4.));
  }
  float height(vec3 p){
   float crinkle=.34*ns(p*.42)+.15*ns(p*1.05),ang=atan(p.z,p.y),rib=.34*(sin(ang*46.)*.5+.5)*(1.-smoothstep(.8,2.2,fwidth(p.y)*46./30.+fwidth(p.z)*46./30.));
   float fold=.5*ns(vec3(p.x*.16,p.y*.05,p.z*.05));
   return mix(mix(knit(p)+fold,rib+.2*ns(p*.3),ribs),crinkle+.25,dip);
  }\n`+sh.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
   {vec3 p=vRest;float rag=(ns(p*.5)-.5)*.22;dip=smoothstep(-.05,.05,vCoat.x+rag);if(p.x<-${(cuff*1000).toFixed(1)})discard;ribs=1.-smoothstep(-14.,-6.,p.x);edgeOf=smoothstep(-${((cuff-.0085)*1000).toFixed(1)},-${((cuff-.0095)*1000).toFixed(1)},p.x);dip*=1.-ribs;
   float speck=.8+.42*ns(p*2.3)*(1.-smoothstep(.3,1.2,fwidth(p.x)))+.1*ns(p*.2);
   vec3 cloth=${lin(back)}*speck;cloth*=mix(1.,.78,ribs*(.5-.5*sin(atan(p.z,p.y)*46.)*(1.-smoothstep(.8,2.2,(fwidth(p.y)+fwidth(p.z))*1.5))));
   float dirt=ns(p*.09+7.);cloth*=mix(.62,1.06,dirt);
   vec3 coat=${lin(palm)}*(.85+.5*ns(p*.13))+vec3(.012,.011,.009)*smoothstep(.55,.85,ns(p*.07+3.));
   diffuseColor.rgb=mix(cloth,coat,dip);diffuseColor.rgb=mix(${lin(hem)}*(.8+.3*speck),diffuseColor.rgb,edgeOf);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.95,.5+.12*ns(vRest*.3),dip);')
   .replace('#include <normal_fragment_maps>',`{vec3 dpx=dFdx(-vViewPosition),dpy=dFdy(-vViewPosition);float h=height(vRest)*.001,hx=dFdx(h),hy=dFdy(h);
    vec3 r1=cross(dpy,normal),r2=cross(normal,dpx);float det=dot(dpx,r1)*faceDirection;vec3 grad=sign(det)*(hx*r1+hy*r2);normal=normalize(abs(det)*normal-.8*clamp(grad,-abs(det)*1.2,abs(det)*1.2));}`)
 }
 m.customProgramCacheKey=()=>'glove'+back+palm+hem
 return m
}
export class FirstHands{
 constructor({variant,gloves=null,sleeve=null}={}){
  const p=this.person=new Person(variant);this.root=new T.Group();this.root.add(p.root);this.up={L:0,R:0};this.shift=V()
  const mesh=p.mesh,src=mesh.geometry,ix=finest(src),P=src.attributes.position,N=src.attributes.normal,I=src.attributes.skinIndex,W=src.attributes.skinWeight,bones=mesh.skeleton.bones.map(b=>b.name)
  // Which bones belong to an arm, and the way along each forearm.
  const of=b=>{const n=bones[b],s=n.slice(-1);return !/\.[LR]$/.test(n)?null:/^(hand|f\d|thumb)/.test(n)?[s,'hand']:/^(forearm|radius)/.test(n)?[s,'fore']:/^upperarm/.test(n)?[s,'up']:null},kind=bones.map((_,b)=>of(b))
  const frame={};for(const s of ['L','R']){const w=p.at('hand.'+s),e=p.at('forearm.'+s),q=p.palm[s];frame[s]={w,axis:e.clone().sub(w).normalize(),x:q.fdir,y:q.pinky.clone().addScaledVector(q.fdir,-q.pinky.dot(q.fdir)).normalize(),z:q.normal,len:e.distanceTo(w)}}
  const v=V(),info=i=>{let hand=0,fore=0,up=0,side=null;for(let c=0;c<4;c++){const w=W.getComponent(i,c),k=w&&kind[I.getComponent(i,c)];if(!k)continue;side=k[0];if(k[1]==='hand')hand+=w;else if(k[1]==='fore')fore+=w;else up+=w}
   if(!side||hand+fore+up<.5)return null;const f=frame[side];v.fromBufferAttribute(P,i).sub(f.w);return {side,hand,fore,up,u:v.dot(f.axis)}},all=Array.from({length:P.count},(_,i)=>info(i))
  const covered=q=>gloves&&(q.hand>.35||q.u<cuff+.05),arm=[],hand=[]
  for(let i=0;i<ix.length;i+=3){const t=[ix[i],ix[i+1],ix[i+2]],q=t.map(i=>all[i]);if(q.some(q=>!q))continue
   if(q.every(covered))hand.push(t);if(!gloves||q.every(q=>q.u>.018&&q.hand<.35)&&q.some(q=>q.u>cuff-.02))if(true)arm.push(...t)}
  const g=new T.BufferGeometry();for(const [k,a] of Object.entries(src.attributes))g.setAttribute(k,a);g.setIndex(arm)
  // Inside the glove's cuff the sleeve lies close to the arm.
  if(gloves){const a=P.clone(),c=V();all.forEach((q,i)=>{if(!q||q.u>cuff+.004||q.hand>.5)return;const f=frame[q.side];v.fromBufferAttribute(P,i);c.copy(f.w).addScaledVector(f.axis,q.u);v.lerp(c,.24);a.setXYZ(i,v.x,v.y,v.z)});g.setAttribute('position',a)}
  p.surface(g,sleeve??mesh.material);mesh.castShadow=false;mesh.receiveShadow=true;mesh.frustumCulled=false;p.lids=null
  if(gloves){
   // Welded, so that no seam of the picture opens.
   const at=new Map(),vs=[],ids=new Map(),id=i=>{if(ids.has(i))return ids.get(i);const k=[P.getX(i),P.getY(i),P.getZ(i)].map(x=>Math.round(x*2e4)).join();let n=at.get(k);if(n==null){n=vs.length;at.set(k,n);const w=new Map();for(let c=0;c<4;c++){const x=W.getComponent(i,c);if(x)w.set(I.getComponent(i,c),x)}vs.push({p:[P.getX(i),P.getY(i),P.getZ(i)],w,side:all[i].side})}ids.set(i,n);return n}
   let tris=hand.map(t=>t.map(id)).filter(([a,b,c])=>a!==b&&b!==c&&c!==a),list=vs
   ;[list,tris]=subdivide(list,tris)
   const n=list.length,pos=new Float32Array(n*3),geo=new T.BufferGeometry();list.forEach((q,i)=>pos.set(q.p,3*i));geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex(tris.flat());geo.computeVertexNormals()
   const nn=geo.attributes.normal,rest=new Float32Array(n*3),coat=new Float32Array(n*2),si=new Uint16Array(n*4),sw=new Float32Array(n*4),d=V(),m=V()
   list.forEach((q,i)=>{
    const l=[...q.w].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=l.reduce((s,a)=>s+a[1],0);l.forEach(([b,w],c)=>{si[4*i+c]=b;sw[4*i+c]=w/sum})
    const side=bones[l[0][0]].slice(-1),f=frame[side];d.fromArray(q.p).sub(f.w);m.fromBufferAttribute(nn,i);const u=d.dot(f.axis),thumb=l.reduce((s,[b,w])=>s+(/^thumb/.test(bones[b])?w/sum:0),0),tip=l.reduce((s,[b,w])=>s+(/^(f\dd|thumbd)/.test(bones[b])?w/sum:0),0)
    rest[3*i]=u>0?-u*1000:d.dot(f.x)*1000;rest[3*i+1]=d.dot(f.y)*1000;rest[3*i+2]=d.dot(f.z)*1000
    coat[2*i]=m.dot(f.z)*(1-.4*thumb)+m.dot(f.y)*-.5*thumb+.16+.75*tip;coat[2*i+1]=tip
    // Thicker at the palm, loose at the cuff.
    const out=.0019+.0005*smooth(m.dot(f.z))+.0032*smooth((u-.012)/.05);pos[3*i]+=m.x*out;pos[3*i+1]+=m.y*out;pos[3*i+2]+=m.z*out
   })
   geo.setAttribute('rest',new T.BufferAttribute(rest,3));geo.setAttribute('coat',new T.BufferAttribute(coat,2));geo.setAttribute('skinIndex',new T.BufferAttribute(si,4));geo.setAttribute('skinWeight',new T.BufferAttribute(sw,4));geo.computeVertexNormals()
   const o=this.gloves=new T.SkinnedMesh(geo,gloveMaterial(gloves===true?{}:gloves));o.bind(mesh.skeleton,mesh.bindMatrix);o.frustumCulled=false;o.receiveShadow=true;p.root.add(o)
  }
  this.eye=V(0,p.height*.937,.085);this.pinchAt={}
 }
 // Where thumb and forefinger meet, from the wrist in the hand's own frame.
 pinch(s,fingers){
  const p=this.person,k=s+fingers.key;if(this.pinchAt[k])return this.pinchAt[k]
  p.pose({arms:{[s]:{hand:V((s==='L'?1:-1)*.2,1.2,.35),fdir:V(0,0,1),palm:V(0,-1,0),fingers}}})
  const h=p.bone('hand.'+s),a=p.joint('hand.'+s),q=p.q[p.bones.indexOf(h)].clone().invert(),tip=n=>{const b=p.joint(n+'d.'+s),c=p.joint((n==='thumb'?'thumbtip':n+'t')+'.'+s);return b.clone().add(b.clone().sub(c).multiplyScalar(.62))}
  return this.pinchAt[k]=tip('f2').lerp(tip('thumb'),.5).sub(a).applyQuaternion(q)
 }
 // Both arms this frame. For a hand: {at, axis, palm, r} round something r
 // thick, axis toward the little finger; {at, fdir, palm, fingers} laid on; or
 // {at, fdir, palm, pinch} with the thing between thumb and forefinger. All of
 // it in the world. Without: that arm goes down.
 pose(cam,hands,dt,{t=0,tilt=.86}={}){
  const p=this.person,e=new T.Euler().setFromQuaternion(cam.quaternion,'YXZ'),q=new T.Quaternion().setFromEuler(new T.Euler(-e.x*tilt,e.y+Math.PI,0,'YXZ')),inv=q.clone().invert(),want=V(),arms={},loc=v=>v.clone().sub(this.root.position).applyQuaternion(inv),dir=v=>v.clone().normalize().applyQuaternion(inv)
  this.root.quaternion.copy(q);const base=cam.position.clone().sub(this.eye.clone().applyQuaternion(q));this.root.position.copy(base)
  let any=false
  for(const s of ['L','R']){
   const h=hands?.[s]??null;if(h)(this.last??={})[s]=h
   this.up[s]+=((h?1:0)-this.up[s])*(1-Math.exp(-dt/(h?.085:.12)));if(!h&&this.up[s]<.02)this.up[s]=0;if(this.up[s])any=true
  }
  this.root.visible=any;if(!any)return
  // An arm too short: the shoulders come forward, as somebody leans in.
  for(const s of ['L','R']){const h=hands?.[s];if(!h)continue;const a=loc(h.at),sh=p.rest[p.bones.indexOf(p.bone('upperarm.'+s))],d=a.sub(sh),l=d.length(),max=(p.len['upperarm.'+s]+p.len['forearm.'+s])*.95+(h.r!=null?.03:.02);if(l>max)want.add(d.multiplyScalar(min((l-max)/l,.13/l)))}
  this.shift.lerp(want,1-Math.exp(-dt/.07));this.root.position.add(this.shift.clone().applyQuaternion(q))
  for(const s of ['L','R']){
   const d=s==='L'?1:-1,u=this.up[s],h=hands?.[s]??this.last?.[s];if(!u||!h)continue
   const low=V(d*.24,p.height*.5,.05),elbow=h.elbow?dir(h.elbow):V(d*.5,-1,-.25),mix=smooth(u)
   if(h.r!=null)arms[s]={hand:loc(h.at),from:low,mix,pinky:dir(h.axis),palm:dir(h.palm),bar:{r:h.r,slant:h.slant??.1,free:h.free??.35},close:h.close??1,elbow,fingers:h.fingers??'grip',forward:.12*mix,rest:{fdir:V(-d*.1,-1,.3),palm:V(-d,0,-.3)}}
   else{
    const f=dir(h.fdir),n=dir(h.palm),fingers=h.pinch??h.fingers??'relaxed',at=loc(h.at);if(h.pinch)at.sub(this.pinch(s,h.pinch).clone().applyQuaternion(p.handTurn(s,f,n,new T.Quaternion(),'fdir')))
    arms[s]={hand:at.lerp(low,1-mix),fdir:f,palm:n,elbow,fingers,forward:.12*mix}
   }
  }
  p.pose({arms});this.root.updateMatrixWorld(true)
 }
}
// Finger shapes for small things.
export const pinches={
 key:{key:'key',f:.92,t:.92,d:.42,th:.16,tt:.32,td:.2,ad:.7,oppose:.42},
 pen:{key:'pen',f:.78,t:.62,d:.34,th:.2,tt:.36,td:.24,ad:.6,oppose:.5},
 thin:{key:'thin',f:.7,t:.5,d:.24,th:.2,tt:.2,td:.12,ad:.5,oppose:.42}
}
