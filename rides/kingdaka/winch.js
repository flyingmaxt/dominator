// The hall under the foot of the pull-up with the launch's winch: outline and
// eaves from the laser scan, the inside off a photograph taken in it (the red
// oil tank with its round covers, the ring of hydraulic motors on the drum
// with their black hoses, steel frames, white insulation). How many motors it
// has, where drum, accumulators and door stand in the hall: estimates.
import * as T from 'three'
import {ground} from './course.js'
import {floorY} from './towerplan.js'
import {launch} from './track.js'
import {winchHall} from './scene.js'
import {V} from '../../engine/stage.js'
import {hall as plan} from './outside.js'
import {prep,bx,cy} from '../../engine/along.js'
import {pipe} from '../../engine/shapes.js'

const pi=Math.PI,{sin,cos}=Math
export const drum={x:303,z:-1.2,r:1.05,half:1.35,up:2.35}
const {x0,x1,z0,z1,eave,ridge}=winchHall,xm=(x0+x1)/2,zm=(z0+z1)/2
// Where its lamps' light comes from (the view has the lights).
export const lightsAt=[[xm,5.6,5.5],[xm,5.6,-6]],within=(p,m=0)=>p.x>x0-m&&p.x<x1+m&&p.z>z0-m&&p.z<z1+m&&p.y<ridge+1
export {floorY}
// Where the ropes leave the hall toward the launch track.
export const cableOut=[1,-1].map(e=>[x0-.1,floorY+1.2+e*.22,drum.z*.4])
export function winch(world,st,S){
 const {M,B,beam,canvasTex,batch}=st,{concrete,dark,zinc,greenS,yellow}=S,F=floorY
 const hall=new T.Group();world.add(hall)
 const red=M(0xc02018,.38,.12),redD=M(0x8d1712,.42,.12),steelG=M(0x4a5358,.55,.35),black=M(0x121314,.6,.05),chrome=M(0xc9cdd0,.22,.95),brass=M(0xb99a45,.35,.8),white=M(0xe9e9e4,.6,.02),pedestal=M(0xc9d3dc,.7,.02)
 // ---- The shell: tan ribbed steel outside, white insulation inside.
 const ribs=(a,b)=>canvasTex(128,128,(g,w,h)=>{g.fillStyle=a;g.fillRect(0,0,w,h);for(let i=0;i<4;i++){g.fillStyle=b;g.fillRect(i*32,0,4,h);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(i*32+4,0,3,h)}},true)
 const wrap=(t,a,b)=>{const q=t.clone();q.repeat.set(a,b);q.needsUpdate=true;return q}
 const wallT=ribs('#b8a57f','#8d7c5c'),roofT=ribs('#2f6b4c','#1f4a34'),softT=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#e6e6e0';g.fillRect(0,0,w,h);g.strokeStyle='#cfcfc6';g.lineWidth=1.5;for(let i=0;i<4;i++){g.beginPath();g.moveTo(0,i*32);g.lineTo(w,i*32+9);g.stroke()}},true)
 // openings: [middle, width, height], from left to right.
 const wall=(w,h,x,y,z,turn,...openings)=>{
  const make=(map,color,off,flip)=>{const m=new T.MeshStandardMaterial({map:wrap(map,w/2.4,h/2.4),color,roughness:.7,metalness:.05}),g=new T.Group();g.position.set(x,y,z);g.rotation.y=turn;hall.add(g);const parts=[];let from=-w/2;for(const [m,l,top] of openings){parts.push([from,m-l/2,0,h],[m-l/2,m+l/2,top,h]);from=m+l/2}parts.push([from,w/2,0,h])
   for(const [a,b,c,d] of parts){const p=new T.PlaneGeometry(b-a,d-c),uv=p.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(a+w/2+uv.getX(i)*(b-a))/w,(c+uv.getY(i)*(d-c))/h);if(flip)p.rotateY(pi);const o=new T.Mesh(p,m);o.position.set((a+b)/2,(c+d)/2,off);o.castShadow=!flip;o.receiveShadow=true;g.add(o)}}
  make(wallT,0xffffff,.09,false);make(softT,0xffffff,-.09,true)
 }
 const H=eave-.12,W=x1-x0,D=z1-z0
 wall(D,H,x0,F,zm,-pi/2,[4.2,3.6,3.9],[plan.door.z-zm,plan.door.w,plan.door.h]);wall(D,H,x1,F,zm,pi/2);wall(W,H,xm,F,z0,pi);wall(W,H,xm,F,z1,0,[2.6,3.6,3.9])
 for(const e of [-1,1]){const l=Math.hypot(W/2+.3,ridge-eave),a=Math.atan2(ridge-eave,W/2+.3),o=new T.Mesh(new T.BoxGeometry(l,.08,D+.6),[M(0x2c6146,.5,.2),M(0x2c6146,.5,.2),new T.MeshStandardMaterial({map:wrap(roofT,D/2.4,1),roughness:.5,metalness:.2}),white,M(0x2c6146,.5,.2),M(0x2c6146,.5,.2)]);o.position.set(xm+e*(W/4+.15),F+H+(ridge-eave)/2+.02,zm);o.rotation.z=-e*a;o.castShadow=o.receiveShadow=true;hall.add(o)}
 for(const z of [z0,z1]){const s=new T.Shape([[-W/2,0],[W/2,0],[0,ridge-eave]].map(p=>new T.Vector2(...p))),o=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.12,bevelEnabled:false}),M(0xb8a57f,.7,.05));o.position.set(xm,F+H,z-.06);hall.add(o)}
 // Frames and purlins, lamps, the roll-up doors standing open.
 for(let i=0;i<=5;i++){const z=z0+.35+i*(D-.7)/5;for(const x of [x0+.3,x1-.3])B(hall,steelG,x,F+H/2,z,.3,H,.18);for(const e of [-1,1])beam(hall,steelG,[xm+e*(W/2-.3),F+H-.22,z],[xm,F+ridge-.45,z],.18,.34)}
 for(let i=1;i<6;i++)for(const e of [-1,1])beam(hall,steelG,[xm+e*i*W/12,F+H-.02+(ridge-eave)*(1-i/6),z0+.2],[xm+e*i*W/12,F+H-.02+(ridge-eave)*(1-i/6),z1-.2],.08,.12)
 for(const y of [2.4,4.6]){for(const x of [x0+.18,x1-.18])beam(hall,steelG,[x,F+y,z0+.2],[x,F+y,z1-.2],.08,.14)}
 // Wire mesh on frames behind both open doors: the air gets in, nobody else.
 // A step of concrete in front of the door for people.
 {
  const wire=st.link('#9aa0a2','#3a3e40'),top=3.9,w=3.6;for(const [x,z,t] of [[x0+.16,zm+4.2,pi/2],[xm+2.6,z1-.16,0]]){const g=new T.Group();g.position.set(x,F,z);g.rotation.y=t;hall.add(g);const p=new T.PlaneGeometry(w,top),uv=p.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.3,uv.getY(i)*top/.3);const o=new T.Mesh(p,wire);o.position.set(0,top/2,0);o.userData.keep=true;g.add(o)
   for(let i=0;i<=3;i++)B(g,steelG,(i/3-.5)*w,top/2,.03,.05,top,.05);for(const y of [.05,top/2,top-.03])B(g,steelG,0,y,.03,w,.05,.05)}
  B(hall,M(0xb4b0a6,.9,0),x0-.27,F-.35,plan.door.z,.36,.4,1.3);B(hall,M(0xb4b0a6,.9,0),x0-.02,F-.2,plan.door.z,.3,.4,1.1)
 }
 const glow=new T.MeshStandardMaterial({color:0xfff3d6,emissive:0xffe2ac,emissiveIntensity:1.6})
 for(const x of [xm-3,xm+3])for(const z of [-8.5,-1,6.5]){const o=new T.Mesh(new T.CylinderGeometry(.09,.24,.3,16,1,true),M(0xbfc4c6,.4,.6));o.position.set(x,F+6.35,z);hall.add(o);const b=new T.Mesh(new T.SphereGeometry(.12,14,10),glow);b.position.set(x,F+6.28,z);b.userData.keep=true;hall.add(b);beam(hall,dark,[x,F+6.5,z],[x,F+7.4,z],.02,.02)}
 for(const [x,z,t] of [[x0-.02,zm+4.2,0],[xm+2.6,z1+.02,pi/2]]){const g=new T.Group();g.position.set(x,F,z);g.rotation.y=t;hall.add(g);const o=new T.Mesh(cy(.26,3.7,'z',.3,4.15,0,20),M(0x9aa0a2,.45,.5));g.add(o);for(const e of [-1,1])B(g,yellow,-.45,.5,e*2.05,.12,1,.12)}
 B(hall,concrete,xm,F-.7,zm,W+.7,1.4,D+.7)
 // ---- The tank: three red boxes with round white covers, what stands on it.
 {
  const x=299,g=new T.Group();hall.add(g)
  for(let i=0;i<3;i++){const z=-10.6+i*3;B(g,red,x,F+1.02,z,1.5,1.15,2.86);B(g,redD,x,F+1.63,z,1.62,.07,2.98);for(const e of [-.72,.72]){g.add(new T.Mesh(cy(.33,.05,'x',x-.77,F+1.02,z+e,30),white),new T.Mesh(cy(.36,.03,'x',x-.755,F+1.02,z+e,30),redD));for(let k=0;k<12;k++){const a=k*pi/6;g.add(new T.Mesh(cy(.014,.03,'x',x-.8,F+1.02+sin(a)*.29,z+e+cos(a)*.29,6),chrome))}}
   for(let k=0;k<5;k++){const q=z-1.15+k*.57;g.add(new T.Mesh(cy(.075,.34,'y',x+.35,F+1.84,q,14),white),new T.Mesh(cy(.05,.2,'y',x-.2,F+1.76,q,12),chrome),new T.Mesh(cy(.09,.04,'y',x-.2,F+1.88,q,14),chrome))}}
  B(g,pedestal,x,F+.22,-7.6,1.9,.44,9.3)
  for(const z of [-11.7,-10,-8.3,-4.9]){const q=pipe([[x-.8,F+.62,z],[x-1.25,F+.62,z],[x-1.6,F+.5,z],[x-1.7,F+.1,z]],.14,20,14);g.add(new T.Mesh(q,z>-6?red:black));g.add(new T.Mesh(cy(.19,.06,'x',x-1.02,F+.62,z,20),red))}
  beam(g,red,[x-1.75,F+.12,-12.4],[x-1.75,F+.12,-1.6],.24,.24,{round:true})
 }
 // ---- The drum on its frame, a wheel of motors at either end.
 const {x,z,r,half,up}=drum,cy0=F+up,turning=new T.Group();turning.position.set(x,cy0,z);turning.userData.keep=true;hall.add(turning)
 {
  const cable=M(0x3b3f42,.45,.7),parts=[];for(let i=0;i<40;i++)parts.push(new T.TorusGeometry(r+.012,.021,6,56).translate(0,0,-half+.12+i*(2*half-.24)/39))
  turning.add(new T.Mesh(cy(r,2*half,'z',0,0,0,56),M(0x565c60,.4,.7)),new T.Mesh(prep(parts),cable));for(const e of [-1,1])turning.add(new T.Mesh(cy(r+.16,.07,'z',0,0,e*half,56),steelG))
  for(const e of [-1,1])for(let k=0;k<8;k++){const a=k*pi/4;turning.add(new T.Mesh(cy(.05,.06,'z',cos(a)*(r+.02),sin(a)*(r+.02),e*(half+.05),8),chrome))}
 }
 for(const e of [-1,1]){
  const zz=z+e*(half+.62),g=new T.Group();g.position.set(x,cy0,zz);hall.add(g)
  B(hall,steelG,x,F+up/2-.35,zz-e*.33,1.7,up-.7,.16);B(hall,pedestal,x,F+.16,zz-e*.3,2.6,.32,1.1);for(const k of [-1,1])beam(hall,steelG,[x+k*1.15,F+.3,zz-e*.33],[x+k*.5,cy0-.35,zz-e*.33],.16,.16)
  g.add(new T.Mesh(cy(1.32,.12,'z',0,0,-e*.14,56),redD),new T.Mesh(cy(.42,.5,'z',0,0,e*.1,36),greenS),new T.Mesh(cy(.2,.62,'z',0,0,e*.14,24),chrome))
  for(let k=0;k<16;k++){const a=k*pi/8+.1,ring=k%2?.98:1.12,c=cos(a)*ring,s=sin(a)*ring;g.add(new T.Mesh(cy(.135,.34,'z',c,s,e*.1,18),red),new T.Mesh(cy(.095,.16,'z',c,s,e*.34,14),brass));for(const d of [-.07,.07])g.add(new T.Mesh(cy(.032,.09,'z',c-sin(a)*d,s+cos(a)*d,e*.45,10),chrome))}
  // Hoses out from every motor and down to the manifold on the floor.
  const hoses=[];for(let k=0;k<16;k++){const a=k*pi/8+.1,ring=k%2?.98:1.12,c=cos(a),s=sin(a),R=1.75+.22*(k%3),d=c>=0?1:-1,q=[[c*ring,s*ring,e*.48],[c*(ring+.25),s*(ring+.25),e*.75],[c*R,s*R*.9+.12,e*.8],[d*(1.9+.12*(k%4)),Math.min(.3,s)*.7,e*(.7-.04*(k%5))],[d*(1.75+.1*(k%4)),-up*.55,e*(.55-.05*(k%6))],[d*(1.5+.12*(k%4)),-up+.45,e*(.4-.06*(k%6))]];hoses.push(pipe(q,.042,26,8))}
  g.add(new T.Mesh(prep(hoses),black));for(const k of [-1,1])B(g,red,k*1.72,-up+.3,e*.2,.62,.36,.9)
 }
 // The cable out through the wall toward the launch track.
 for(const e of [-1,1])beam(hall,dark,[x-.2,cy0+e*r*.98,z],[x0-.1,F+1.2+e*.22,z*.4],.036,.036,{round:true})
 B(hall,black,x0-.1,F+1.2,z*.4,.12,1,.5)
 // ---- Accumulators along the back wall, with their nitrogen bottles.
 for(let i=0;i<8;i++){const q=z0+1.15+i*.92,X=x1-1.1;hall.add(new T.Mesh(cy(.33,3.3,'y',X,F+2.1,q,24),i%4===3?greenS:red));const cap=new T.Mesh(new T.SphereGeometry(.33,24,10,0,2*pi,0,pi/2),i%4===3?greenS:red);cap.position.set(X,F+3.75,q);hall.add(cap,new T.Mesh(cy(.06,.4,'y',X,F+4.2,q,12),chrome));B(hall,steelG,X,F+.25,q,.6,.5,.6)}
 beam(hall,red,[x1-1.1,F+4.4,z0+1],[x1-1.1,F+4.4,z0+7.8],.09,.09,{round:true})
 // A control cabinet, a trash can, reels and a ladder along the side.
 for(let i=0;i<4;i++){B(hall,M(0xb5bab8,.5,.3),x0+.75,F+1.05,z0+1.3+i*.86,.55,2.1,.84);B(hall,dark,x0+1.03,F+1.5,z0+1.6+i*.86,.02,.14,.05);hall.add(new T.Mesh(cy(.02,.03,'x',x0+1.04,F+1.8,z0+1.2+i*.86,10),i%2?greenS:red))}
 hall.add(new T.Mesh(cy(.28,.75,'y',297.2,F+.38,5.4,20,.24),M(0x6d7478,.6,.2)),new T.Mesh(cy(.3,.4,'z',306.8,F+.31,8.2,22),black),new T.Mesh(cy(.22,.42,'z',306.8,F+.31,8.2,20),brass));B(hall,M(0x7a4a2a,.8,.02),305.6,F+.45,10.9,2.4,.9,.8)
 for(const e of [-.22,.22])beam(hall,yellow,[297,F,11.6+e*.2],[297.4+e,F+2.4,12.2],.06,.03)
 batch(hall)
 // A white nitrogen tank on legs outside.
 {const g=new T.Group(),X=310.8,Z=8,y=ground(X,Z);world.add(g);g.add(new T.Mesh(cy(.95,3.8,'y',X,y+3,Z,32),white));for(const e of [0,1]){const o=new T.Mesh(new T.SphereGeometry(.95,32,12,0,2*pi,0,pi/2),white);o.scale.y=.45;o.rotation.x=e*pi;o.position.set(X,y+(e?1.1:4.9),Z);g.add(o)}for(let i=0;i<4;i++){const a=i*pi/2+.6;beam(g,white,[X+cos(a)*.7,y-.1,Z+sin(a)*.7],[X+cos(a)*.7,y+1.4,Z+sin(a)*.7],.1,.1)}B(g,concrete,X,y+.05,Z,2.8,.24,2.8);B(g,zinc,X-1.1,y+1,Z,.3,.8,.6);batch(g)}
 return {hall,glow,update(s){turning.rotation.z=(launch.home-s.catch.s)/r}}
}
