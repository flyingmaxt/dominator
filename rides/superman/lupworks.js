// The silver platform at the foot of the lift that brings the crew up under a
// stranded train, and the step on wheels for the safety brake, in three.js
// (lup.js says where everything is, evac.js moves them).
//
// The platform after the player's front-row video (13 to 15 s) and the
// operators' video of the sister ride: a deck of light gray panels in ribbed
// frames between the lift's girders, a strip of diamond plate along the
// stairs' side, a white arm that leans out over the stairs with a box and four
// levers on top, a framed guard on the far side with two white handrails, a
// pinion in the rack under the left girder. The level step that is put up on it
// for the riders' feet and the step on wheels are not in any picture: their
// shape is worked out from where the feet come down (REALISM.md).
import * as T from 'three'
import {bx,cy,tube,prep,extrude} from '../../engine/along.js'
import {lup,cart,levers,push,boxes,boxW,depth,duck,deckPlane,stepFor} from './lup.js'
import {frame,carS,walks} from './track.js'
import {underTrack,rearY} from './footway.js'

const pi=Math.PI,V=(...a)=>new T.Vector3(...a),up=V(0,1,0)
export function makeLup({world,M,canvasTex,S,rail}){
 const {zinc,alu,dark,rubber,plateG,yellow}=S
 const paint=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#d3d4d0';g.fillRect(0,0,w,h);let n=7;const r=()=>(n=(n*16807)%2147483647)/2147483647;for(let i=0;i<260;i++){g.fillStyle=r()<.55?`rgba(120,118,110,${r()*.1})`:`rgba(250,250,246,${r()*.14})`;g.fillRect(r()*w,r()*h,2+r()*30,1+r()*9)}for(let i=0;i<16;i++){g.fillStyle=`rgba(116,92,72,${.1+r()*.2})`;const x=r()*w,y=r()*h;g.fillRect(x,y,1+r()*3,6+r()*26)}},true)
 const panelM=new T.MeshStandardMaterial({map:paint,roughness:.55,metalness:.12,color:0xe9e9e6}),ribM=M(0xd9dad6,.5,.12,null),whiteM=M(0xe6e6e0,.46,.08,null),grayM=M(0x8d9396,.5,.35,null),amberM=M(0xd8c79c,.55,.05,null),knobM=M(0x15171a,.5,.1,null),redM=M(0xbf1a1f,.4,.1,null)
 const add=(to,list,mat,shadow=true)=>{const m=new T.Mesh(prep(list),mat);m.castShadow=shadow;m.receiveShadow=true;to.add(m);return m}
 // ---- The deck and what is fixed to it. x along the slope, y off the deck, z
 // to a rider's right.
 const root=new T.Group();root.userData.keep=true;root.matrixAutoUpdate=false;world.add(root)
 const H=lup.half,[z0,z1]=lup.lat,strip=z0+.3
 {
  const cross=[-H+.04,-.86,-.36,.16,.74,H-.04],z=(strip+z1)/2,wide=z1-strip
  add(root,[bx(2*H,.02,wide,0,-.012,z)],panelM)
  // Frames: ribs across, a pair of long ones, an edge all round.
  add(root,[...cross.map(x=>bx(.07,.035,wide,x,.012,z)),...[strip+.02,z1-.03].map(q=>bx(2*H,.05,.05,0,.004,q)),bx(.86,.03,.05,.45,.01,-.34),bx(.86,.03,.05,.45,.01,.83),bx(.5,.03,.05,-1.1,.01,.5),bx(2*H,.13,.05,0,-.1,strip+.05),bx(2*H,.13,.05,0,-.1,z1-.05),...cross.map(x=>bx(.06,.11,wide-.1,x,-.085,z))],ribM)
  // Lifting eyes and hinges on the panels.
  add(root,[...[[-.6,-.7],[-.6,1.2],[.45,-.75],[.45,.3],[.45,1.3]].map(([x,q])=>cy(.022,.006,'y',x,.002,q,14)),...cross.slice(1,5).flatMap(x=>[-.9,.1,1.3].map(q=>cy(.014,.12,'z',x+.045,.022,q,8)))],zinc,false)
  // The strip of diamond plate beside the stairs, its raised corner.
  add(root,[bx(2*H,.018,strip-z0,0,-.004,(z0+strip)/2)],plateG);add(root,[extrude([[.55,0],[1.36,0],[1.36,.05],[1.18,.115],[.98,.13],[.76,.1]],.24).translate(0,0,z0+.03)],ribM)
  // Guide wheels on the girders and the drive under the lower end: a motor
  // with its gearbox, the pinion in the rack.
  for(const x of [-1.05,1.05]){add(root,[bx(.2,.05,.34,x,-.03,z0-.04),bx(.2,.05,.4,x,-.03,z1+.1)],ribM);add(root,[cy(.055,.05,'z',x,.075,z0-.12,18),cy(.055,.05,'z',x,.075,z1+.2,18)],rubber,false);add(root,[bx(.13,.14,.012,x,.05,z0-.08),bx(.13,.14,.012,x,.05,z1+.16)],ribM)}
  add(root,[bx(.46,.26,.4,-.95,-.33,z0+.5),cy(.12,.44,'z',-.95,-.33,z0+.95,22),cy(.15,.05,'z',-.95,-.33,z0+1.18,22),bx(.6,.05,.95,-.95,-.19,z0+.75)],grayM);add(root,[cy(.035,.42,'z',-.95,-.4,z0+.12,12)],dark,false)
  // Hoses from the drive to the levers.
  add(root,[tube([[-1.0,-.3,z0+.75],[-1.2,-.22,z0+.42],[-1.33,.02,z0+.3],[-1.34,.12,z0+.3]],.013,{n:14}),tube([[-1.04,-.3,z0+.8],[-1.26,-.2,z0+.46],[-1.36,.02,z0+.34],[-1.36,.12,z0+.34]],.013,{n:14})],rubber,false)
 }
 const teeth=18,gear=new T.Group();gear.position.set(-.95,-.4,z0-.06);root.add(gear)
 add(gear,[cy(.075,.055,'z',0,0,0,24),...Array.from({length:teeth},(_,i)=>bx(.024,.03,.055,.083,0,0).rotateZ(i/teeth*2*pi))],dark,false)
 // ---- What stands on it, upright whatever the slope: x ahead, level.
 const stand=new T.Group();stand.userData.keep=true;stand.matrixAutoUpdate=false;world.add(stand)
 const lay=new T.Vector3(),deckAt=(d,lat,h=0)=>[d*cosine,d*sine+h,lat];let sine=.5,cosine=.866,stick=[]
 const arm=new T.Group(),guard=new T.Group();stand.add(arm,guard)
 {
  // The leaning arm: a white box section, its foot in a gray pan, the box on
  // top and its levers.
  const top=[levers.d*.866,levers.h,levers.lat],foot=[levers.d*.866+.02,.02,levers.lat+.42]
  const a=V(...foot),b=V(...top),m=new T.Mesh(new T.BoxGeometry(.1,a.distanceTo(b),.12),whiteM);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());m.castShadow=true;arm.add(m)
  add(arm,[bx(.22,.2,.24,foot[0]+.02,.12,foot[2]+.03),bx(.26,.015,.34,foot[0],.01,foot[2])],whiteM)
  add(arm,[bx(.34,.17,.2,top[0]+.02,top[1]-.01,top[2]),bx(.36,.014,.22,top[0]+.02,top[1]+.08,top[2])],whiteM)
  add(arm,[bx(.3,.012,.07,top[0]+.02,top[1]+.092,top[2])],dark,false)
  stick=[...Array(levers.n).keys()].map(i=>{const g=new T.Group();g.position.set(top[0]-.1+.08*i,top[1]+.09,top[2]);arm.add(g);add(g,[cy(.006,.13,'y',0,.065,0,8)],zinc,false);add(g,[new T.SphereGeometry(.0165,12,9).translate(0,.14,0)],i===levers.n-1?redM:knobM,false);return g})
  add(arm,[tube([[foot[0]+.06,.2,foot[2]],[foot[0]+.09,.5,foot[2]-.2],[top[0]+.07,top[1]-.09,top[2]+.04]],.011,{n:14})],rubber,false)
 }
 // The guard on the far side, on the slope with the deck; two white rails.
 {
  const far=new T.Group();root.add(far);const w=.92,h=.86,x=.62,z=z1+.02
  add(far,[bx(w,.045,.045,x,.08,z),bx(w,.045,.045,x,.08+h,z),bx(.045,h,.045,x-w/2+.02,.08+h/2,z),bx(.045,h,.045,x+w/2-.02,.08+h/2,z)],whiteM);add(far,[bx(w-.05,h-.05,.012,x,.08+h/2,z)],amberM)
  const pipe=(l,r=.021)=>{const o=[];for(let i=1;i<l.length;i++){const a=V(...l[i-1]),b=V(...l[i]);o.push(new T.CylinderGeometry(r,r,a.distanceTo(b),10).applyMatrix4(new T.Matrix4().compose(a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(up,b.clone().sub(a).normalize()),V(1,1,1))))}return o}
  add(far,[...pipe([[-1.3,.03,z],[-1.12,.95,z],[-.04,.95,z],[.12,.5,z]]),...pipe([[-1.21,.5,z],[.1,.5,z]]),...pipe([[-.6,.03,z],[-.6,.95,z]]),...pipe([[1.14,.92,z],[1.3,.03,z]])],whiteM)
 }
 // ---- A step for the riders' feet: a plate on two rows of legs, its edges
 // yellow, boxes going down at its end. site: how many, which way.
 function makeStep(site){
  const g=new T.Group(),sg=site==='lift'?-1:1,end=site==='lift'?lup.lat[0]:1.27,a=Math.min(-sg*1.27,end),b=Math.max(-sg*1.27,end),[x0,x1]=depth,x=(x0+x1)/2,w=x1-x0,top=new T.Group();g.add(top)
  add(top,[bx(w,.02,b-a,x,-.01,(a+b)/2)],plateG);add(top,[bx(.03,.022,b-a,x0+.015,-.0095,(a+b)/2),bx(.03,.022,b-a,x1-.015,-.0095,(a+b)/2)],yellow,false)
  add(top,[bx(.05,.07,b-a,x0+.03,-.055,(a+b)/2),bx(.05,.07,b-a,x1-.03,-.055,(a+b)/2),...[a+.03,(a+b)/2,b-.03].map(z=>bx(w-.1,.06,.045,x,-.05,z))],alu)
  const feet=[a+.12,(a+b)/2,b-.12].flatMap(z=>[x0+.05,x1-.05].map(q=>[q,z])),legs=feet.map(([q,z])=>{const o=new T.Mesh(new T.CylinderGeometry(.021,.021,1,12),zinc);o.castShadow=true;o.position.set(q,0,z);g.add(o);const p=new T.Mesh(new T.CylinderGeometry(.045,.05,.015,14),rubber);p.position.set(q,0,z);g.add(p);return {o,p,q,z}})
  const ties=[[0,4],[1,5]].map(l=>{const o=new T.Mesh(new T.CylinderGeometry(.011,.011,1,8),zinc);g.add(o);return {o,l}})
  const n=site==='lift'?3:2,down=Array.from({length:n},(_,i)=>{const o=new T.Group(),lid=new T.Mesh(new T.BoxGeometry(.6,.022,boxW),plateG),edge=new T.Mesh(new T.BoxGeometry(.6,.023,.028),yellow),body=new T.Mesh(new T.BoxGeometry(.58,1,boxW-.012),alu);lid.castShadow=body.castShadow=true;lid.receiveShadow=body.receiveShadow=true;edge.position.set(0,.0005,sg*(boxW/2-.014));o.add(lid,edge,body);g.add(o);return {o,body}})
  // A handrail beside the boxes, on the side away from the riders' heads.
  const hold=new T.Group();g.add(hold)
  return {g,top,legs,ties,down,hold,sg,
   // u: 0 folded down on its floor, 1 up; h: its height; slope: of the floor;
   // lows: the boxes' [across, height].
   set(u,h,slope,lows,floor=0){
    const e=u*u*(3-2*u),y=.05+(h-.05)*e,tip=(1-e)*slope,fl=q=>q*Math.tan(slope)+floor
    top.position.set(0,y,0);top.rotation.z=tip
    for(const {o,p,q,z} of legs){const t=y-.03+q*Math.tan(tip),b=fl(q);o.visible=p.visible=t-b>.05;o.scale.y=Math.max(.01,t-b);o.position.set(q,(t+b)/2,z);p.position.set(q,b+.008,z)}
    for(const {o,l} of ties){const [a,b]=l.map(i=>legs[i]),p=V(a.q,fl(a.q)+.06,a.z),r=V(b.q,y-.08,b.z);o.visible=e>.6;if(o.visible){o.position.copy(p).lerp(r,.5);o.scale.y=p.distanceTo(r);o.quaternion.setFromUnitVectors(up,r.sub(p).normalize())}}
    lows.forEach(([z,t],i)=>{const {o,body}=down[i],zf=z*e+(1-e)*(lup.lat[0]+.16),yt=t*e+(1-e)*(.05+.026*i),b=fl(duck)+(site==='lift'?.09*e:0);o.position.set(duck,yt,zf);o.rotation.z=tip;const l=Math.max(.02,yt-b-.01);body.scale.y=l;body.position.y=-l/2-.01})
    hold.visible=e>.97
   },
   rail(lows,h,slope){
    while(hold.children.length)hold.remove(hold.children[0])
    const x=depth[1]+.06,z=[end-sg*.1,lows.at(-1)[0]],t=[h,lows.at(-1)[1]],mk=(p,q,r)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,p.distanceTo(q),10),whiteM);o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());o.castShadow=true;hold.add(o)}
    const a=V(x,t[0]+.92,z[0]),b=V(x,t[1]+.92,z[1]);mk(V(x,x*Math.tan(slope),z[0]),a,.019);mk(V(x,x*Math.tan(slope)+.1,z[1]),b,.019);mk(a,b,.021);mk(a.clone().setY(a.y-.45),b.clone().setY(b.y-.45),.016)
   }}
 }
 const step=makeStep('lift');stand.add(step.g)
 // ---- The step on wheels: the same on a frame with four casters, a handle at
 // its rear end.
 const wheels=new T.Group();wheels.userData.keep=true;world.add(wheels);const roll=makeStep('brakes');wheels.add(roll.g)
 const turning=[]
 {
  const [x0,x1]=depth,fr=[];for(const x of [x0+.05,x1-.05])fr.push(bx(.045,.045,2.5,x,.16,.0));for(const z of [-1.22,0,1.22])fr.push(bx(x1-x0-.1,.04,.045,(x0+x1)/2,.16,z));add(wheels,fr,alu)
  for(const x of [x0+.05,x1-.05])for(const z of [-1.15,1.15]){const c=new T.Group();c.position.set(x,.07,z);wheels.add(c);add(c,[cy(.07,.035,'z',0,0,0,20)],rubber);add(c,[cy(.025,.045,'z',0,0,0,12)],zinc,false);add(wheels,[bx(.05,.09,.06,x,.115,z)],zinc,false);turning.push(c)}
  const d=push.d,z=push.lat;add(wheels,[cy(.018,.5,'z',d,push.h,z,12),cy(.018,push.h-.12,'y',d,push.h/2+.06,z-.24,12),cy(.018,push.h-.12,'y',d,push.h/2+.06,z+.24,12),cy(.014,.48,'z',d,.45,z,10)],whiteM);add(wheels,[cy(.022,.16,'z',d,push.h,z-.13,12),cy(.022,.16,'z',d,push.h,z+.13,12)],rubber,false)
 }
 // ---- The red box beam across the end of the walkway, in front of the
 // platform when it is parked, is part of the track's steel (trackwork.js).
 const m=new T.Matrix4(),X=V(),Y=V(),Z=V();let seen='',seenC='',spinA=0,lastS=lup.home,lastC=cart.home
 function update(s){
  const e=s.evac,q=s.lup;if(!q)return
  const lift=e?.site==='lift',r=lift?s.evacRow:null,u=lift?e.board!=null?1:e.up??0:0
  // With the step up, or going up, it stands where row r needs it; else flat.
  const T0=lift?s.evacTrain:null,rowS=T0&&r!=null?carS(T0.s)[r]:q.s+1.65,need=stepFor('lift',rowS),d=need.d+(rowS-q.s),k=[q.s,u,d,need.h].map(v=>v.toFixed(3)).join()
  if(k!==seen){
   seen=k;const p=deckPlane(q.s),hz=Math.hypot(p.t[0],p.t[2]);sine=p.t[1];cosine=hz;const slope=Math.asin(sine)
   X.set(...p.t);Z.set(p.h[0],0,p.h[1]);Y.crossVectors(Z,X);root.matrix.makeBasis(X,Y,Z).setPosition(...p.o);root.matrixWorldNeedsUpdate=true
   X.set(p.t[0]/hz,0,p.t[2]/hz);stand.matrix.makeBasis(X,up,Z).setPosition(...p.o);stand.matrixWorldNeedsUpdate=true
   arm.position.set(0,(levers.d)*sine,0)
   const at=u>0?d:-.35;step.g.position.set(at*cosine,at*sine,0)
   const low=boxes('lift',q.s,need.h);step.set(u,need.h,slope,low);if(u>.97)step.rail(low,need.h,slope)
   spinA-=(q.s-lastS)/.083;gear.rotation.z=spinA;lastS=q.s
   rail?.hide(lift&&q.s!==lup.home?[q.s-H-.45,q.s+H+.6]:null)
  }
  const v=lift?Math.sign(q.v||0):0;stick.forEach((g,i)=>g.rotation.z=i===1?-.38*v:0)
  // The step on wheels.
  const c=s.cart,kc=c.s.toFixed(3)
  if(kc!==seenC){
   seenC=kc;const p=underTrack(c.s,0),f=frame(c.s).t,h=stepFor('brakes',c.s).h;wheels.position.set(p.x,rearY(p.x),p.z);wheels.rotation.y=Math.atan2(-f[2],f[0])
   const low=boxes('brakes',c.s,h);roll.set(1,h,0,low,.18);for(const {body,o} of roll.down){body.scale.y=o.position.y-.16;body.position.y=-body.scale.y/2-.01}
   roll.rail(low,h,0);for(const w of turning)w.rotation.z-=(c.s-lastC)/.07;lastC=c.s
  }
 }
 return {update,root,stand,wheels}
}
