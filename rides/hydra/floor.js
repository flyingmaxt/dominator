// Hydra's station floor and front gate in three.js, driven by the
// simulator's one stroke (floorParts in sim.js): first the whole floor drops
// clear of the platform's edge, then each side swings down and out about a
// low shaft beside the rail until its plates stand under the platform, and
// the front gate's leaves swing forward, away from the train.
//
// What shows in the player's front-row video with the floor away: along each
// side one long flat dark beam between rail and platform; beside it, one to
// a row, the inner edges of the plates standing almost upright, a bright
// strip and a black rubber bumper along each; struts down to brackets beside
// the rail; the front row's pair longer, up to the gate. With the floor up
// (the player's photographs, measured with the camera worked out) the plates
// lie some 10 cm below the platform's edge; behind each row their edge stands
// well clear of its painted tail and comes forward at a slant beside the
// platform, with a plain grey margin; across the front of the front row's
// plates stands a lip. How far each part moves, the
// shaft's place and the cylinders are worked out from where the plates end
// up and what they have to clear.
import * as T from 'three'
import {rowX,RAIL,P,CARS,tyreSets,sAt} from './track.js'
import {station} from './platform.js'
import {floorParts} from './sim.js'
import {bx,cy,extrude,prep,tube} from './steel.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI,smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
// Across the track and up from the rails, with the floor dropped: the shaft
// each side turns about; how far it drops and turns.
const shaft={z:.63,y:-.54},drop=.09,under=.09,turn=81*pi/180   // under: how far below the platform's edge they lie
// A row's plates run from just ahead of its seats to the car in front, from
// the train's middle beam to the platform's edge.
export const plate={x0:.2,x1:.93,z0:.3,z1:1.36,slant:{x:1.2,z:1.1}}
const stationS=sAt(0)
const frontEnd=7.52                // the front row's reach past the gate line
export function makeFloor(root,S){
 const {M,B,beam,plateS,dark,chrome,zinc,grey,batch}=S,top=P-RAIL-under-drop
 const black=M(0x1d2022,.6,.35,null),rod=M(0xc9ced1,.22,.95,null)
 const tile=g=>{const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++)Math.abs(n.getY(i))>.5?uv.setXY(i,p.getX(i)/.4,p.getZ(i)/.4):uv.setXY(i,(p.getX(i)+p.getZ(i))/.4,p.getY(i)/.4);return g}
 const sides=[-1,1].map(k=>{
  const base=new T.Group(),swing=new T.Group(),barrel=new T.Group(),piston=new T.Group();for(const g of [base,swing,barrel,piston]){g.userData.keep=true;root.add(g)}
  // In the swinging group the origin is the shaft: y up, z out from it.
  const Y=y=>y-shaft.y,Z=z=>k*(z-shaft.z)
  const plates=[],lips=[],arms=[],shafts=[],lugs=[],strips=[],bumpers=[],margins=[]
  for(let r=0;r<CARS;r++){
   const x0=rowX(r)+plate.x0,xs=r?rowX(r)+plate.slant.x:frontEnd,x1=r?rowX(r)+plate.x1:frontEnd,w=x1-x0,mx=(x0+x1)/2,z0=plate.z0,z1=plate.z1
   // The front pair closes over the middle of the track ahead of the train.
   const nose=rowX(0)+.62,shape=r?[[x0,z0],[x1,z0],[x1,plate.slant.z],[xs,z1],[x0,z1]]:[[x0,z0],[nose,z0],[nose,.012],[x1,.012],[x1,z1],[x0,z1]]
   const g=extrude(shape.map(([x,z])=>[x,-k*(z-shaft.z)]),.03).rotateX(-pi/2).translate(0,Y(top)-.03,0);plates.push(tile(g))
   // Dark frame underneath; across the front of the front pair an upturned
   // lip with cut corners.
   for(const z of [z0+.04,z1-.05])arms.push(bx(w-.04,.05,.045,mx,Y(top)-.055,Z(z)))
   for(const x of [x0+.03,x1-.03])arms.push(bx(.045,.03,z1-z0-.06,x,Y(top)-.045,Z((z0+z1)/2)))
   if(!r)lips.push(extrude([[z0+.02,0],[z1-.02,0],[z1-.02,.08],[z1-.1,.16],[z0+.1,.16],[z0+.02,.08]].map(([z,y])=>[k*(z-shaft.z),y]),.012).rotateY(-pi/2).translate(x1-.004,Y(top),0))
   else{
    // The plain margin along the edge behind the row ahead, and its skirt.
    const e=[[x1,z0],[x1,plate.slant.z],[xs,z1]],inn=[[x1-.055,z0],[x1-.055,plate.slant.z+.022],[xs-.075,z1]]
    margins.push(extrude([...e,...inn.slice().reverse()].map(([x,z])=>[x,-k*(z-shaft.z)]),.0025).rotateX(-pi/2).translate(0,Y(top),0))
    for(const [[xa,za],[xb,zb]] of [[e[0],e[1]],[e[1],e[2]]]){const l=Math.hypot(xb-xa,zb-za),g=new T.BoxGeometry(l,.085,.006).rotateY(-Math.atan2(k*(zb-za),xb-xa)).translate((xa+xb)/2,Y(top)-.041,k*((za+zb)/2-shaft.z));margins.push(g)}
   }
   // Along the inner edge, toward the train's beam: the strip, the bumper
   // bolted to it.
   strips.push(bx(w-.02,.075,.008,mx,Y(top)-.03,Z(z0-.005)));bumpers.push(cy(.017,w-.06,'x',mx,Y(top)-.012,Z(z0-.02),10));for(const q of [-.38,0,.38])strips.push(bx(.018,.03,.014,mx+q*w,Y(top)-.012,Z(z0-.034)))
   if(!r)lips.push(extrude([[-.02,0],[z0+.03,0],[z0+.03,.16],[-.02,.16]].map(([z,y])=>[k*(z-shaft.z),y]),.012).rotateY(-pi/2).translate(x1-.004,Y(top),0))
   // Two arms a plate: out from the shaft under the beam, up to its frame.
   for(const x of [x0+.16,x1-.16]){
    const pts=[[.63,-.6],[1.3,-.6],[1.34,-.56],[1.34,.13],[1.28,.13],[1.28,-.5],[1.24,-.53],[.63,-.48]].map(([z,y])=>[k*(z-shaft.z),y-shaft.y])
    arms.push(extrude(pts,.02).rotateY(-pi/2).translate(x+.01,0,0));lugs.push(cy(.055,.09,'x',x,0,0,14))
   }
   shafts.push(cy(.032,w-.1,'x',mx,0,0,12))
  }
  const add=(p,list,m)=>{const o=new T.Mesh(prep(list),m);o.castShadow=o.receiveShadow=true;p.add(o);return o}
  add(swing,plates,plateS);add(swing,lips,black);add(swing,margins,M(0xa3a6a7,.42,.6,null));add(swing,arms,black);add(swing,lugs,grey);add(swing,shafts,rod);add(swing,strips,zinc);add(swing,bumpers,S.rubber)
  // The long beam, straight up and down only: a flat channel, struts from it
  // to the shaft's brackets beside the rail.
  {
   const list=[],bright=[],x0=station.rear+.2,x1=frontEnd,mx=(x0+x1)/2,l=x1-x0
   list.push(bx(l,.014,.19,mx,-.137,k*1.1),bx(l,.07,.012,mx,-.17,k*1.19),bx(l,.07,.012,mx,-.17,k*1.01))
   for(let r=0;r<CARS;r++)for(const dx of [.44,.96]){const x=rowX(r)+dx;list.push(bx(.07,.05,.2,x,-.68,k*.7),bx(.07,.22,.03,x,-.6,k*.6));const s=new T.CylinderGeometry(.016,.016,Math.hypot(.36,.5),10).rotateX(-k*Math.atan2(.36,.5)*-1).translate(x,-.42,k*.91);bright.push(s)}
   add(base,list,black);add(base,bright,rod)
  }
  // Cylinders, one to a row, from a bracket on the ground side to an arm.
  const foot={z:.8,y:-1.75},eye={z:.93-shaft.z,y:-.5-shaft.y}
  add(barrel,Array.from({length:CARS},(_,r)=>cy(.042,.76,'y',rowX(r)+.7,.4,0,14)),grey);add(barrel,Array.from({length:CARS},(_,r)=>cy(.05,.05,'y',rowX(r)+.7,.78,0,14)),black)
  add(piston,Array.from({length:CARS},(_,r)=>cy(.018,.6,'y',rowX(r)+.7,-.3,0,10)),rod);add(piston,Array.from({length:CARS},(_,r)=>cy(.034,.05,'x',rowX(r)+.7,0,0,12)),black)
  for(let r=0;r<CARS;r++)B(root,black,rowX(r)+.7,RAIL+foot.y-.02,k*foot.z,.13,.12,.05)
  B(root,black,(station.rear+frontEnd)/2,RAIL+foot.y-.13,k*foot.z,frontEnd-station.rear-.6,.1,.1);for(let x=station.rear+.5;x<7.6;x+=2.55)B(root,black,x,(RAIL+foot.y-.18)/2,k*foot.z,.09,RAIL+foot.y-.18,.09)
  barrel.position.set(0,RAIL+foot.y,k*foot.z)
  return {k,base,swing,barrel,piston,foot,eye}
 })
 // Under the platform's edge on each row the grey boxes of the valves.
 for(const k of [-1,1])for(let r=0;r<CARS;r+=2)B(root,grey,rowX(r)-.2,RAIL-.62,k*1.72,.26,.34,.1)
 // Diamond plate over the spine, a strip either side of an open slot, cut
 // out round the drive tires; at the front end a wider one beside each rail.
 {
  const holes=tyreSets.map(q=>q.s-stationS).filter(x=>x>station.rear&&x<station.front).sort((a,b)=>a-b),y=RAIL-.065
  let from=station.rear+.3
  for(const x of [...holes,null]){const to=x==null?7.59:x-.53;if(to-from>.15)for(const k of [-1,1]){S.plate(root,from,to,Math.min(k*.12,k*.53),Math.max(k*.12,k*.53),y,.012);for(const z of [.135,.515])B(root,S.greenM??dark,(from+to)/2,y-.03,k*z,to-from,.05,.02)};if(x!=null)from=x+.53}
  for(const k of [-1,1])S.plate(root,7.62,station.front+.05,Math.min(k*.8,k*1.4),Math.max(k*.8,k*1.4),RAIL-.1,.02)
 }
 // ---- The front gate. To each side a stainless tube that comes up from a
 // black foot, turns on it and bends over into the top rail; two more rails
 // mitred onto it; a plastic ring on each. Beside the post a grey frame with
 // mesh in it, and at its foot the switch box with its cable.
 const steelM=M(0xb9bdbf,.27,.9,null),leaves=[],ringM=M(0xd9dcd6,.5,.02,null),frameG=M(0x8c969c,.45,.4,null),boxM=M(0x8fa3b1,.5,.1,null)
 station.posts.forEach((z,i)=>{
  const k=i?1:-1,x=station.gateX,h=[.36,.72,1.08],reach=Math.abs(z)-.03
  B(root,black,x,P+.008,z,.24,.016,.24);root.add(new T.Mesh(prep([-1,1].flatMap(a=>[-1,1].map(b=>cy(.013,.035,'y',x+a*.09,P+.025,z+b*.09,6)))),zinc),new T.Mesh(cy(.056,.05,'y',x,P+.035,z),black))
  const leaf=new T.Group();leaf.position.set(x,P,z);leaf.userData.keep=true;root.add(leaf)
  // Built open, along x; closed it turns across the track.
  const tubes=[new T.TubeGeometry(new T.CatmullRomCurve3([[0,.05,0],[0,h[2]-.2,0],[0,h[2]-.1,0],[.03,h[2]-.03,0],[.1,h[2],0],[.2,h[2],0],[reach*.6,h[2],0],[reach,h[2],0]].map(p=>V(...p)),false,'catmullrom',.2),44,.043,14),...h.slice(0,2).map(y=>cy(.036,reach,'x',reach/2,y,0,16))]
  const o=new T.Mesh(prep(tubes),steelM);o.castShadow=true;leaf.add(o);const g=new T.Mesh(prep(h.map((y,j)=>cy(j===2?.0465:.0395,.045,'x',.72,y,0,18))),ringM);leaf.add(g);for(const y of h)B(leaf,dark,reach+.001,y,0,.002,.05,.05,{shadow:false})
  leaves.push({leaf,k})
  // The mesh frame beyond the post and the box.
  const z0=z+k*.13,z1=z+k*(i?.8:.5),zm=(z0+z1)/2;for(const q of [z0,z1])B(root,frameG,x+.02,P+.54,q,.05,1.08,.012);for(const y of [.03,1.075])B(root,frameG,x+.02,P+y,zm,.05,.012,Math.abs(z1-z0))
  const m=S.link('#9aa3a8','#4a5154',.18),e=new T.Mesh(new T.PlaneGeometry(Math.abs(z1-z0),1.04),m),uv=e.geometry.attributes.uv;for(let q=0;q<4;q++)uv.setXY(q,uv.getX(q)*Math.abs(z1-z0)/.12,uv.getY(q)*1.04/.12);e.position.set(x+.02,P+.555,zm);e.rotation.y=pi/2;root.add(e)
  B(root,boxM,x-.1,P+.075,z+k*.52,.13,.11,.16);B(root,grey,x-.1,P+.012,z+k*.52,.17,.012,.2);root.add(new T.Mesh(tube([[x-.1,P+.06,z+k*.43],[x-.04,P+.03,z+k*.32],[x+.09,P+.02,z+k*.24],[x+.13,P+.02,z+k*.05],[x+.07,P+.03,z-k*.07],[x+.02,P+.05,z-k*.02]],.0125,{seg:7,n:26}),black))
  if(!i){
   // On the load side a fire extinguisher under its red cover (the player's photograph).
   const g=new T.Group();g.position.set(x-.22,P,z-.42);root.add(g)
   const red=M(0xd23a1c,.62,.02,null),o=new T.Mesh(new T.LatheGeometry([[.001,1.02],[.045,1.015],[.07,.985],[.085,.93],[.088,.82],[.1,.5],[.108,.3],[.1,.285]].map(p=>new T.Vector2(...p)),20),red);o.castShadow=true;g.add(o)
   const label=S.canvasTex(256,384,(c,w,h)=>{c.fillStyle='#d23a1c';c.fillRect(0,0,w,h);c.fillStyle='#141414';c.fillRect(28,40,w-56,h-80);c.fillStyle='#f2efe6';c.font='bold 38px Arial';c.textAlign='center';['FIRE','EXTIN-','GUISHER'].forEach((t,i)=>c.fillText(t,w/2,92+i*42));c.fillRect(w/2-24,206,48,78);c.fillRect(w/2-9,190,18,20);c.fillRect(w/2-30,186,46,8);c.font='bold 26px Arial';c.fillText('KEEP CLEAR',w/2,322)})
   const s=new T.Mesh(new T.CylinderGeometry(.0905,.1005,.32,18,1,true,-.62,1.24),new T.MeshStandardMaterial({map:label,roughness:.6}));s.position.y=.655;s.rotation.y=-pi/2;g.add(s)
   const tank=new T.Mesh(cy(.062,.34,'y',0,.25,0,18),M(0xb3241a,.4,.1,null));g.add(tank);B(g,dark,.09,.42,0,.05,.07,.1)
  }
 })
 // ---- To each row, on both sides, the contacts that bring the train the
 // power to open its restraints: three sprung silver strips on a teal block
 // that touch the plate under its white strip.
 {
  const strip=[[0,-.2],[.012,-.13],[-.004,-.09],[.008,-.045],[-.006,-.012],[.004,-.002]],fingers=[],blocks=[],arms=[]
  for(let r=0;r<CARS;r++)for(const k of [-1,1])for(const x of [-.06,0,.065]){
   const c=station.contact(r);strip.forEach(([q,y],i)=>{if(!i)return;const [q0,y0]=strip[i-1],l=Math.hypot(q-q0,y-y0);fingers.push(new T.BoxGeometry(i<3?.034:.022,l+.002,.003).rotateX(Math.atan2(q-q0,y-y0)).translate(c+x,P-.012+(y+y0)/2,k*(1.115+(q+q0)/2)))})
   if(!x){blocks.push(bx(.24,.075,.09,c,P-.23,k*1.125));arms.push(bx(.05,.05,.42,c,P-.285,k*1.3),bx(.2,.012,.12,c,P-.273,k*1.13));for(const q of [-.06,0,.065])arms.push(cy(.007,.02,'y',c+q,P-.185,k*1.14,8))}
  }
  S.merged(fingers,zinc,root);S.merged(blocks,S.teal,root);S.merged(arms,grey,root)
 }
 let was=null
 function update(s){
  if(was===s.floor)return;was=s.floor
  const p=floorParts(s.floor),up=smooth(p.drop)*drop,a=(1-smooth(p.swing))*turn,c=Math.cos(a),q=Math.sin(a)
  for(const {k,base,swing,barrel,piston,foot,eye} of sides){
   base.position.y=RAIL+up;swing.position.set(0,RAIL+shaft.y+up,k*shaft.z);swing.rotation.x=k*a
   // The cylinder follows its eye on the arm.
   const z=shaft.z+eye.z*c+eye.y*q,y=shaft.y+up-eye.z*q+eye.y*c,lean=Math.atan2(z-foot.z,y-foot.y)
   barrel.rotation.x=k*lean;piston.position.set(0,RAIL+y,k*z);piston.rotation.x=k*lean
  }
  for(const {leaf,k} of leaves)leaf.rotation.y=k*smooth(p.gate)*pi/2
 }
 return {update,leaves,sides}
}
