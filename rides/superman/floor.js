// The floor of Superman's station in three.js: one deck of diamond plate over
// the whole width between the platform's curbs, level with them for loading
// and .3 m lower while seats tilt and trains move, when it lies level with the
// plate in front from which a short ramp goes down to the red walkway (the
// player's front-row video, where its seams and bolts show, and the scan). What it rides on, frames with scissor legs and a cylinder each,
// is under the plates and an estimate.
import * as T from 'three'
import {P,floorDrop} from './track.js'
import {station} from './platform.js'
import {prep,bx,cy} from '../../engine/along.js'

const {front,rear,edge}=station,w=edge-.02,legs=[-6.6,-1.5,3.6,8.7]
const low=.16,span=1.7              // the legs' feet and how long one is
export function makeFloor(root,S){
 const {M,dark,zinc,plateG,canvasTex,rnd}=S,group=new T.Group();root.add(group)
 const deck=new T.Group();deck.userData.keep=true;group.add(deck)
 const steel=M(0x4d5356,.55,.5,null),blackM=M(0x1d2022,.6,.35,null),rod=M(0xc9ced1,.22,.95,null)
 // The plates, worn darker down the middle where everybody walks.
 const wear=canvasTex(1024,256,(g,W,H)=>{g.fillStyle='#8f9395';g.fillRect(0,0,W,H);for(let i=0;i<900;i++){g.fillStyle=rnd()<.6?`rgba(44,46,48,${rnd()*.09})`:`rgba(206,210,212,${rnd()*.09})`;g.beginPath();g.ellipse(rnd()*W,rnd()*H,6+rnd()*60,4+rnd()*22,rnd()*3,0,7);g.fill()}
  // The plate's pattern is far finer than this; seams and bolts are not.
  g.strokeStyle='rgba(18,20,21,.85)';g.lineWidth=2;const l=front-rear,X=x=>(x-rear)/l*W,Z=z=>(z+w)/(2*w)*H
  const cuts=[];for(let x=rear+1.9;x<front-1;x+=2.13)cuts.push(x);for(const x of cuts){g.beginPath();g.moveTo(X(x),0);g.lineTo(X(x),H);g.stroke()}
  cuts.forEach((x,i)=>{for(const z of i%2?[-.55]:[.6]){g.beginPath();g.moveTo(X(x),Z(z));g.lineTo(X(cuts[i+1]??front),Z(z));g.stroke()}})
  for(const x of cuts)for(const d of [-.07,.07])for(let z=-1.5;z<1.6;z+=.6){g.fillStyle='rgba(24,25,26,.9)';g.beginPath();g.ellipse(X(x+d),Z(z),1.1,2.6,0,0,7);g.fill()}
 })
 const plateM=plateG.clone();plateM.map=S.diamond('#a19d95','#7b7770','#c4c0b8');plateM.roughness=.5;plateM.metalness=.12
 // One material can't carry two scales of texture on one set of coordinates:
 // the wear goes on as light and dark over the pattern.
 plateM.onBeforeCompile=s=>{s.uniforms.wear={value:wear};s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vWear;').replace('#include <begin_vertex>',`#include <begin_vertex>\nvWear=vec2((position.x-(${rear.toFixed(3)}))/${(front-rear).toFixed(3)},(position.z+${w.toFixed(3)})/${(2*w).toFixed(3)});`)
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vWear;uniform sampler2D wear;').replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=1.75*texture2D(wear,vWear).rgb;')}
 plateM.customProgramCacheKey=()=>'superman-floor'
 const g=new T.BoxGeometry(front-rear-.03,.012,2*w),p=g.attributes.position,uv=g.attributes.uv;g.translate((front+rear)/2,-.006,0);for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/.4,p.getZ(i)/.4)
 const top=new T.Mesh(g,plateM);top.receiveShadow=true;top.castShadow=true;deck.add(top)
 const under=[];for(const z of [-1.55,-.62,.62,1.55])under.push(bx(front-rear-.1,.14,.08,(front+rear)/2,-.085,z));for(let x=rear+.4;x<front;x+=1.28)under.push(bx(.06,.1,2*w-.1,x,-.065,0))
 const f=new T.Mesh(prep(under),steel);f.castShadow=true;deck.add(f)
 const shoes=new T.Mesh(prep(legs.flatMap(x=>[-1,1].flatMap(k=>[bx(1.9,.06,.09,x,-.185,k*1.15)]))),blackM);deck.add(shoes)
 // Legs crossing about a pin, and the cylinder that spreads them.
 const legG=[1,-1].map(d=>prep([-1,1].flatMap(k=>[bx(span,.09,.03,0,0,k*(1.15+d*.022)),cy(.035,.06,'z',-span/2,0,k*1.15,12),cy(.035,.06,'z',span/2,0,k*1.15,12)]))),movers=[]
 for(const x of legs){
  const a=[0,1].map(i=>{const o=new T.Mesh(legG[i],steel);o.userData.keep=true;group.add(o);return o})
  const barrel=new T.Mesh(cy(.06,.8,'x',.4,0,0,16),blackM),ram=new T.Mesh(cy(.032,.9,'x',-.45,0,0,14),rod);for(const o of [barrel,ram]){o.userData.keep=true;group.add(o)}
  const base=new T.Mesh(prep([bx(2.1,.05,.12,x,low-.06,-1.15),bx(2.1,.05,.12,x,low-.06,1.15),bx(.12,.05,2.4,x-.9,low-.06,0),bx(.12,.05,2.4,x+.9,low-.06,0)]),blackM);group.add(base)
  movers.push({x,a,barrel,ram})
 }
 // Stands under the legs, as the pit is deeper than they reach.
 const lift=P-floorDrop-1.5;group.children.filter(o=>o.geometry&&!o.userData.keep).forEach(o=>o.position.y=lift)
 for(const x of legs)for(const k of [-1,1])for(const d of [-.85,.85]){const o=new T.Mesh(bx(.12,lift+low-.1,.12,x+d,(lift+low-.1)/2,k*1.15),steel);group.add(o)}
 let was=-1
 function update(s){
  const u=s.floor??1;if(u===was)return;was=u;const y=P-.002-floorDrop*(1-u);deck.position.y=y
  const y0=lift+low,y1=y-.2,h=y1-y0,a=Math.asin(Math.min(.98,h/span)),c=span*Math.cos(a)
  for(const m of movers){
   m.a.forEach((o,i)=>{o.position.set(m.x,(y0+y1)/2,0);o.rotation.z=i?-a:a})
   const p=[m.x-c/2+.1,y0+.05],q=[m.x+c*.16,y0+h*.66],r=Math.atan2(q[1]-p[1],q[0]-p[0]);m.barrel.position.set(p[0],p[1],0);m.barrel.rotation.z=r;m.ram.position.set(q[0],q[1],0);m.ram.rotation.z=r
  }
 }
 return {group,deck,update}
}
