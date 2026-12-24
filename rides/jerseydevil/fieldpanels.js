// The four panels out on the ride in three.js, as in the player's back-seat
// video: brushed stainless enclosures with Allen-Bradley 800T operators (a
// lit red mushroom, black buttons deep in pierced chrome guards, tall pilots,
// black selectors), engraved plates, a yellow and red rotary disconnect on
// the block brake's, all on slotted strut and two fat gray conduits. Where each operator sits on its door is
// measured; what the plates say, see equipment.js. Millimeters on the door:
// x its user's right, y up, z toward them. Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hardwareSet,light} from '../iron-menace/hardware.js'
import {pickOn} from '../iron-menace/enclosure.js'
import {prep,bx,cy,tube} from '../../engine/along.js'
import {fieldPanels} from './equipment.js'
import {box,spots,walk,liftWay} from './outside.js'
import {enclosure,channel,strut,pvc,gasket} from './nema.js'

const pi=Math.PI,W=box.w*1000,H=box.h*1000,onDoor=(u,v)=>[(u-.5)*W,(.5-v)*H]
// Where on each door [share from the left, from the top]: the operators, and
// the plates with their size.
const small={estop:[.485,.21],forward:[.48,.36],plates:[['estop',.48,.1,95,42],['forward',.5,.458,64,34]]}
const places={
 lift:small,brakes:small,
 block:{...small,disconnect:[.7,.735],plates:[...small.plates,['disconnect',.69,.625,66,28]]},
 transfer:{
  estop:[.325,.33],ready:[.475,.33],locked:[.625,.33],forward:[.325,.485],reverse:[.625,.485],bay:[.325,.645],dest:[.475,.645],move:[.625,.645],
  plates:[['estop',.325,.252,88,38],['ready',.475,.252,88,38],['locked',.625,.252,88,38],['forward',.325,.408,88,38],['reverse',.625,.408,88,38],['bay',.325,.566,88,38],['dest',.475,.566,88,38],['move',.625,.566,88,38]]
 }
}
// ---- The engraved plates, all in one picture.
let sheet=null
function plates(){
 if(sheet)return sheet
 const k=9,w=2048,c=document.createElement('canvas');c.width=w;c.height=2048;const g=c.getContext('2d'),at={};let x=0,y=0,row=0;g.textAlign='center';g.textBaseline='middle'
 for(const [id,p] of Object.entries(places))for(const [op,,,pw,ph] of p.plates){
  const key=op+pw;if(at[key])continue
  const a=pw*k,b=ph*k;if(x+a>w){x=0;y+=row+8;row=0}
  const yellow=op==='estop',lines=op==='bay'?null:fieldPanels[id].ops.find(o=>o.id===op).label.split('\n')
  g.fillStyle=yellow?'#f4c80e':'#f1f1ec';g.fillRect(x,y,a,b);g.strokeStyle=yellow?'#c79f00':'#c9cac4';g.lineWidth=7;g.strokeRect(x+3,y+3,a-6,b-6);g.fillStyle='#17181a'
  const type=(t,px,py,size,room)=>{g.font='bold '+size*k+'px Arial';g.fillText(t,px,py,room)}
  if(lines){const size=yellow?11.5:pw<70?6.4:lines.length>1?8.4:8.8;lines.forEach((t,i)=>type(t,x+a/2,y+b/2+(i-(lines.length-1)/2)*size*1.42*k+.4*k,size,a-6*k))}
  // One word in each corner: the selector points at them.
  else [['BAY 2',0,0],['BAY 3',1,0],['BAY 1',0,1],['BAY 4',1,1]].forEach(([t,i,j])=>type(t,x+a*(i?.76:.24),y+b*(j?.72:.3),8.2))
  at[key]=[x/w,1-(y+b)/2048,(x+a)/w,1-y/2048];x+=a+8;row=Math.max(row,b)
 }
 // The disconnect's yellow dial.
 {const a=70*k;if(x+a>w){x=0;y+=row+8}g.fillStyle='#f2c40c';g.fillRect(x,y,a,a);g.fillStyle='#17181a';g.font='bold '+8.5*k+'px Arial';g.fillText('ON',x+a/2,y+6.4*k);g.save();g.translate(x+6.4*k,y+a/2);g.rotate(-pi/2);g.fillText('OFF',0,0);g.restore();at.dial=[x/w,1-(y+a)/2048,(x+a)/w,1-y/2048]}
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 return sheet={mat:new T.MeshStandardMaterial({map,roughness:.42}),at}
}
const quad=([u0,v0,u1,v1],x,y,w,h,z)=>{const g=new T.PlaneGeometry(w,h).toNonIndexed(),q=g.attributes.uv;for(let i=0;i<q.count;i++)q.setXY(i,u0+(u1-u0)*q.getX(i),v0+(v1-v0)*q.getY(i));return g.translate(x,y,z)}
const angles={bay:{1:pi*.75,2:pi*.25,3:-pi*.25,4:-pi*.75},dest:{storage:pi/4,run:-pi/4},disconnect:{true:0,false:pi/2}}
// Where an operator is in the world, for a hand on it.
export function fieldButton(where,id,shift=0){const p=spots[where],[x,y]=onDoor(...places[where][id]),r=p.heading+pi,z=.036;return {x:p.door.x+x/1e3*Math.cos(r)+z*Math.sin(r),y:p.door.y+y/1e3,z:p.door.z-x/1e3*Math.sin(r)+z*Math.cos(r)+shift}}
function makeOne(id){
 const p=spots[id],g=new T.Group(),q=places[id],ops=fieldPanels[id].ops;g.position.set(p.door.x,p.door.y,p.door.z);g.rotation.y=p.heading+pi
 const mesh=(list,m,shadow=true)=>{const o=new T.Mesh(prep(list),m);o.castShadow=shadow;o.receiveShadow=true;g.add(o);return o}
 enclosure(g,box.w,box.h,box.d,{lock:[[box.w*.38,-.003]]})
 // ---- What carries it: a strut post up its back and one short one, a strut
 // under it, two conduits down behind the handrail, a brace, threaded rods
 // clamped to the rail in front.
 const foot=-box.h/2,floor=-box.up,back=-box.d-.024,rail=(id==='lift'?liftWay.high:1.09)-box.up,ahead=id==='lift'?box.lift-liftWay.rail:box.out-walk.out-.05
 channel(g,floor-.42,box.h/2-.01,.2,back);channel(g,floor-.42,foot+.05,-.2,back);channel(g,-.33,.33,foot-.024,-.13,{along:'x'})
 for(const x of [-.105,.012]){mesh([cy(.049,-foot+floor<0?1.62:1.6,'y',x,foot-.03-.8,-.1,22),cy(.056,.075,'y',x,foot-.05,-.1,22),cy(.056,.09,'y',x,foot-.86,-.1,22)],pvc());mesh([tube([[x,foot-1.6,-.1],[x,foot-1.78,-.08],[x,foot-1.88,.06],[x,foot-1.9,.45]],.049,{seg:14,n:18})],pvc())}
 // The brace leans from the post's foot to the box, flat and slotted.
 {const o=new T.Group();o.position.set(.115,foot-.62,-.155);o.rotation.z=-.13;g.add(o);const b=new T.Mesh(bx(.041,1.2,.005),strut());b.castShadow=true;o.add(b);const h=new T.Mesh(prep(Array.from({length:22},(_,i)=>bx(.0135,.028,.006,0,-.55+i*.0508,0))),gasket());o.add(h)}
 // The rail's own height over the floor is the walkway's; clamps round it.
 for(const x of [-.23,.235]){mesh([cy(.0055,ahead+.26,'z',x<0?-.2:.2,rail+.035,(ahead-.26)/2,8)],strut(),false);mesh([bx(.034,.062,.012,x<0?-.2:.2,rail+.02,ahead-.032),bx(.034,.062,.012,x<0?-.2:.2,rail+.02,ahead+.034),cy(.011,.012,'z',x<0?-.2:.2,rail+.035,ahead+.045,6)],strut(),false)}
 // ---- The door: plates, operators.
 const face=new T.Group();face.scale.setScalar(.001);g.add(face)
 const {mat,at}=plates(),slab=[],print=[]
 for(const [op,u,v,w,h] of q.plates){const [x,y]=onDoor(u,v);slab.push(bx(w,h,1.5,x,y,.75));print.push(quad(at[op+w],x,y,w,h,1.6))}
 const set=hardwareSet(face),made=ops.map(op=>{
  const [x,y]=onDoor(...q[op.id]);if(op.kind!=='disconnect')return set.add(op,x,y,'grey')
  // The rotary handle: a red knob with a grip across it on a yellow plate.
  print.push(quad(at.dial,x,y,70,70,6.1));const plate=new T.Mesh(new RoundedBoxGeometry(70,70,6,2,2.4).translate(x,y,3),new T.MeshStandardMaterial({color:0xf2c40c,roughness:.45}));plate.castShadow=true;face.add(plate)
  const red=new T.MeshPhysicalMaterial({color:0xb5151b,roughness:.38,clearcoat:.4,clearcoatRoughness:.3}),head=new T.Group();head.position.set(x,y,6);face.add(head)
  const knob=new T.Mesh(prep([new T.LatheGeometry([[25,0],[25,8],[23.5,10],[17,11],[0,11]].map(([r,z])=>new T.Vector2(r,z)),40).rotateX(pi/2),new RoundedBoxGeometry(15,49,20,3,4).translate(0,0,17)]),red);knob.castShadow=true;head.add(knob)
  const line=new T.Mesh(bx(3,15,.6,0,15,27.2),new T.MeshStandardMaterial({color:0xf2f2ee,roughness:.5}));head.add(line);return {head,sel:true}
 });set.finish()
 {const o=new T.Mesh(prep(slab),new T.MeshStandardMaterial({color:0xe9e9e3,roughness:.5}));o.receiveShadow=true;face.add(o);const t=new T.Mesh(prep(print),mat);t.receiveShadow=true;face.add(t)}
 return {id,g,made,ops,face,where:ops.map(op=>{const [x,y]=onDoor(...q[op.id]);return [op,x,y,op.kind==='disconnect'?46:38]})}
}
// panels.update(s,dt mix); pick(x,y,cam) -> {where,op,d}. The transfer panel
// rides on the table (sled).
export function makeFieldPanels(world,sled){
 const all=Object.fromEntries(Object.keys(fieldPanels).map(id=>[id,makeOne(id)])),v=new T.Vector3()
 for(const p of Object.values(all)){p.g.userData.keep=true;(p.id==='transfer'?sled:world).add(p.g)}
 return {
  all,
  update(s,mix=1){
   const lamps=s.transferLamps,blink=s.time%1<.5
   for(const p of Object.values(all)){
    const q=s.at(p.id)
    p.made.forEach((op,i)=>{
     const c=p.ops[i]
     if(op.sel){op.head.rotation.z+=(angles[c.id][String(q[c.id])]-op.head.rotation.z)*mix;return}
     if(c.kind==='pilot'){light(op,lamps[c.id]);return}
     op.head.position.z+=((q[c.id]?op.travel:0)-op.head.position.z)*mix
     if(c.id==='estop')light(op,s.desk.power&&q.estop&&blink)
     else if(c.id==='move')light(op,lamps.move==='on'||lamps.move==='flash'&&blink)
    })
   }
  },
  pick(x,y,cam){let best=null;for(const p of Object.values(all)){const d=p.g.getWorldPosition(v).distanceTo(cam.position);if(d>1.7||best&&d>=best.d)continue;const op=pickOn(p.face,p.where,x,y,cam);if(op)best={where:p.id,op,d}}return best}
 }
}
