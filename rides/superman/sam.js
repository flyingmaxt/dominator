// The SAM ("swing arm mechanism") over Superman's station in three.js: the
// machine that swings the seats of a standing train up and down.
//
// Seen in the player's off-ride video, on the load side, seats up and seats
// down in one arrival, and in a photograph along the same maker's machine in
// the sister ride's station: beside the train on either side hangs a red
// channel, open toward it, in which a roller on every car's arm runs; it is
// down while seats are up and some 35 cm higher while they are down. To every
// car a red post stands on the channel, bolted down through stacked plates,
// and slides on a guide along a fixed post, which hangs from an arm off the
// track's spine; from the post's head a black link goes up to a crank on a
// shaft that crosses over the spine. The channels are jointed at every post
// and flared at their ends; between the posts hang the LOW CLEARANCE signs.
// What turns the shafts can't be seen: a cylinder on the spine to each is an
// estimate.
import * as T from 'three'
import {CARS,rowX,RAIL,sAt,spineUp} from './track.js'
import {linkage,swing,pin,roller} from './seat.js'
import {spine} from './steel.js'
import {prep,bx,cy,extrude,tube} from '../../engine/along.js'

const pi=Math.PI
// From a car's middle to its post; heights from the ground; z of the channel,
// the moving post and the fixed one.
export const post=.47,beamZ=1.66,sliderZ=1.66,fixedZ=1.45,half=.095,postH=1.02
const DECK=RAIL+spineUp(sAt(0))                       // the spine's own height is measured from here
const shaftY=DECK+spine.hi+.24,crankR=.3,back=.27        // the shafts, their cranks, how far behind the posts
// The channel's middle over the ground while a car's seats are u of the way up.
export function beamY(u){const a=linkage(u*swing).arm;return RAIL+pin.y+roller.x*Math.sin(a)+roller.y*Math.cos(a)}
const high=beamY(0),deep=beamY(1),stroke=high-deep
const headAt=y=>y+half+postH                          // the clevis on top of a moving post
const linkL=shaftY+stroke/2-headAt(high)              // the links' length: the crank level half way
export function makeSam(root,S){
 const {M,redM,redS,redD,zinc,dark,grey,canvasTex,batch}=S,group=new T.Group();root.add(group)
 const blackM=M(0x16181a,.5,.3,null),steel=M(0xb4b8ba,.3,.85,null),still=new T.Group();group.add(still)
 const X=r=>rowX(r)+post,k2=[-1,1]
 const add=(g,m,p=still)=>{const o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;p.add(o);return o}
 // ---- What stands still, a set to every car.
 const fy1=shaftY-.32,fy0=headAt(high)-.98,reds=[],darks=[],zincs=[],greys=[],hoses=[]
 for(let r=0;r<CARS;r++){
  const x=X(r)
  for(const k of k2){
   // The arm off the spine with its gusset, and the fixed post under it.
   reds.push(bx(.2,.2,fixedZ-spine.w+.1,x,fy1+.02,k*(spine.w+fixedZ+.1)/2),bx(.16,fy1-fy0,.13,x,(fy0+fy1)/2,k*fixedZ),bx(.24,.03,.24,x,fy1-.1,k*fixedZ))
   reds.push(extrude([[0,0],[.34,0],[0,-.34]].map(([a,b])=>[-k*a,b]),.02).rotateY(pi/2).translate(x-.01,fy1-.08,k*(fixedZ-.06)))
   zincs.push(bx(.05,.46,.3,x,DECK+(spine.lo+spine.hi)/2+.02,k*(spine.w+.012)));for(const y of [-.16,0,.16])for(const d of [-.07,.07])zincs.push(cy(.016,.03,'z',x+d,DECK+(spine.lo+spine.hi)/2+y+.04,k*(spine.w+.03),6))
   // The guide: two rods down the post's outer face, blocks at their ends.
   for(const d of [-.045,.045])darks.push(cy(.014,fy1-fy0-.16,'y',x+d,(fy0+fy1)/2-.03,k*(fixedZ+.085),10));for(const y of [fy0+.06,fy1-.16])zincs.push(bx(.15,.06,.05,x,y,k*(fixedZ+.085)))
   // The shaft's bearing on the arm.
   const bxX=x-back;reds.push(bx(.36,.05,.2,x-back/2,fy1+.13,k*1.33),bx(.14,shaftY-fy1-.1,.05,bxX,(shaftY+fy1+.1)/2,k*1.33));darks.push(cy(.09,.08,'z',bxX,shaftY,k*1.33,18))
   // Gray box with its lamp, a proximity switch at either end of the way.
   greys.push(bx(.13,.18,.09,x-.02,fy1-.34,k*(fixedZ-.12)));for(const y of [headAt(high)-.05,headAt(deep)-.05])zincs.push(bx(.05,.035,.03,x-.1,y,k*(fixedZ+.05)));
   hoses.push(tube([[x-.02,fy1-.26,k*(fixedZ-.12)],[x-.04,fy1+.02,k*(fixedZ-.22)],[x-.06,fy1+.26,k*.8],[x-.08,shaftY-.06,k*(spine.w+.06)]],.013,{seg:6}),tube([[x+.07,fy1-.3,k*(fixedZ-.09)],[x+.12,fy1-.05,k*(fixedZ-.25)],[x+.12,DECK+.5,k*.6],[x+.1,DECK+.46,k*(spine.w+.03)]],.018,{seg:6}))
  }
  // Above the spine: the cylinder's bracket and a gear box of plates.
  reds.push(bx(.3,.03,.4,x-back-.95,DECK+spine.hi+.02,0),bx(.03,.18,.05,x-back-.95,DECK+spine.hi+.1,.05),bx(.03,.18,.05,x-back-.95,DECK+spine.hi+.1,-.05))
 }
 for(const [l,m] of [[reds,redM],[darks,blackM],[zincs,steel],[greys,grey],[hoses,dark]])add(prep(l),m)
 // Along the spine's shoulders the hydraulic pipes.
 const X0=X(CARS-1)-1.2,X1=X(0)+.4;add(prep([[.2,spine.hi+.03],[.26,spine.hi+.03],[-.22,spine.hi+.03]].map(([z,y])=>cy(.021,X1-X0,'x',(X0+X1)/2,DECK+y,z,10))),steel)

 // ---- What moves, about the channel's middle at post r: the channel from the
 // post behind to this one, the post on it, both sides in one.
 const prof=[[beamZ+half,-half],[beamZ+half,half],[beamZ-half,half],[beamZ-half,half-.013],[beamZ+half-.013,half-.013],[beamZ+half-.013,-half+.013],[beamZ-half,-half+.013],[beamZ-half,-half]]
 const channel=(a,b,k)=>extrude(prof.map(([z,y])=>[-k*z,y]),b-a).rotateY(pi/2).translate(a,0,0)
 const flare=(a,b,k)=>{const g=channel(0,Math.abs(b-a),k),p=g.attributes.position;for(let i=0;i<p.count;i++){const q=p.getX(i)/Math.abs(b-a),y=p.getY(i);p.setXYZ(i,a+(b-a)*q,y+Math.sign(y)*.1*q*q,p.getZ(i)+k*.03*q*q)}g.computeVertexNormals();if(b<a){const n=g.attributes;for(let i=0;i<p.count;i+=3)for(const at of [n.position,n.normal,n.uv]){const s=at.itemSize;for(let c=0;c<s;c++){const t=at.array[(i+1)*s+c];at.array[(i+1)*s+c]=at.array[(i+2)*s+c];at.array[(i+2)*s+c]=t}}g.computeVertexNormals()}return g}
 const signTex=canvasTex(732,240,(g,w,h)=>{g.fillStyle='#f3f3f0';g.fillRect(0,0,w,h);g.strokeStyle='#b9bcbc';g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);g.fillStyle='#c31d28';g.font='bold 74px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('LOW CLEARANCE',w/2,h/2+4,520);for(const x of [58,w-58]){g.fillRect(x-11,66,22,64);g.beginPath();g.moveTo(x-32,124);g.lineTo(x+32,124);g.lineTo(x,176);g.fill()}}),signM=new T.MeshStandardMaterial({map:signTex,roughness:.4})
 const beamsRed=(r)=>{const l=[];for(const k of k2){const a=r===CARS-1?-1.1:-2.56+.006;l.push(channel(a,-.006,k),bx(.15,postH-.03,.13,0,half+postH/2+.01,k*sliderZ),bx(.4,.022,.2,0,half+.032,k*sliderZ));if(r===CARS-1)l.push(flare(a,a-.36,k));if(!r)l.push(channel(.006,.6,k),flare(.6,.97,k))}return prep(l)}
 const beamsDark=prep(k2.flatMap(k=>[bx(.15,.024,.19,-.13,half+.012,k*sliderZ),bx(.15,.024,.19,.13,half+.012,k*sliderZ),bx(.13,.022,.18,-.135,half+.054,k*sliderZ),bx(.13,.022,.18,.135,half+.054,k*sliderZ),bx(.012,2*half-.004,.01,0,0,k*(beamZ+half-.003))]))
 const beamsZinc=prep(k2.flatMap(k=>[...[-.17,-.1,.1,.17].flatMap(x=>[-.055,.055].map(z=>cy(.013,.03,'y',x,half+.075,k*sliderZ+z,6))),...[.3,.72].map(y=>bx(.17,.07,.05,0,half+y,k*(sliderZ-.09))),bx(.04,.09,.02,0,half+postH+.01,k*(sliderZ-.035)),bx(.04,.09,.02,0,half+postH+.01,k*(sliderZ+.035)),cy(.016,.12,'z',0,half+postH+.02,k*sliderZ,10)]))
 const signs=prep(k2.map(k=>new T.PlaneGeometry(.61,.165).rotateY(k>0?0:pi).translate(-post-.3,.002,k*(beamZ+half+.002))))
 const cars=Array.from({length:CARS},(_,r)=>{
  const beam=new T.Group(),shaft=new T.Group(),links=new T.Group(),barrel=new T.Group(),ram=new T.Group();for(const g of [beam,shaft,links,barrel,ram]){g.userData.keep=true;group.add(g)}
  add(beamsRed(r),redM,beam);add(beamsDark,blackM,beam);add(beamsZinc,steel,beam);const sg=add(signs,signM,beam);sg.castShadow=false
  // The shaft: a tube with a crank and a curved plate at each end, a lever in
  // the middle for the cylinder.
  const plateG=k=>extrude([[-.08,-.075],[crankR+.05,-.05],[crankR+.05,.05],[.1,.09],[.03,.16],[-.02,.27],[-.1,.33],[-.19,.31],[-.26,.22],[-.29,.1],[-.27,-.02],[-.2,-.07]],.03).translate(0,0,k*sliderZ-.015-k*.07)
  add(prep([cy(.055,2*sliderZ-.12,'z',0,0,0,18),...k2.map(plateG),extrude([[-.07,-.06],[.07,-.06],[.04,.27],[-.04,.27]],.04).translate(0,0,-.02)]),redM,shaft);add(prep([...k2.map(k=>cy(.022,.13,'z',crankR,0,k*(sliderZ-.02),12)),cy(.02,.12,'z',0,.23,0,10)]),steel,shaft)
  // The links, from the cranks' pins down.
  add(prep(k2.flatMap(k=>[cy(.036,linkL*.62,'y',0,-linkL*.36,k*sliderZ,16),cy(.03,.05,'z',0,0,k*sliderZ,14)])),blackM,links);add(prep(k2.flatMap(k=>[cy(.017,linkL*.34,'y',0,-linkL*.82,k*sliderZ,10),cy(.028,.05,'z',0,-linkL,k*sliderZ,14)])),steel,links)
  add(cy(.05,.62,'x',.31,0,0,16),blackM,barrel);add(cy(.024,.5,'x',-.25,0,0,12),steel,ram)
  return {beam,shaft,links,barrel,ram,x:X(r),was:-1}
 })
 function update(s){
  cars.forEach((c,r)=>{
   const u=s.lift?.[r]??1;if(u===c.was)return;c.was=u
   const y=beamY(u),head=headAt(y)+.02,sx=c.x-back,py=head+linkL,a=Math.asin(Math.max(-1,Math.min(1,(py-shaftY)/crankR))),px=sx+crankR*Math.cos(a)
   c.beam.position.set(c.x,y,0);c.shaft.position.set(sx,shaftY,0);c.shaft.rotation.z=a
   c.links.position.set(px,shaftY+crankR*Math.sin(a),0);c.links.rotation.z=Math.atan2(c.x-px,linkL)
   const q=[sx-.23*Math.sin(a),shaftY+.23*Math.cos(a)],p=[sx-.95,DECK+spine.hi+.15],t=Math.atan2(q[1]-p[1],q[0]-p[0]);c.barrel.position.set(...p,0);c.barrel.rotation.z=t;c.ram.position.set(...q,0);c.ram.rotation.z=t
  })
 }
 return {root:group,update}
}
