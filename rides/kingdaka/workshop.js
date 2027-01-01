// Inside the shed beside Kingda Ka's storage tracks, in three.js: the workshop
// with the racks of spare parts, the bench, a press and the parts washer.
// Somebody works there in photographs of the shed's open door; what stands in
// it is drawn, not measured (REALISM.md).
import * as T from 'three'
import {shop} from './outside.js'
import {partIds,parts,binOf} from './defects.js'
import {ground} from './track.js'
import {cy,tube} from '../../engine/along.js'
import {indoors} from '../../engine/shade.js'
import {partsRack,workbench} from '../../engine/workroom.js'

const pi=Math.PI
export function makeWorkshop({world,S}){
 const {M,B,beam,canvasTex,batch,rubber,concrete,yellow,zinc}=S,low=new T.Group();world.add(low)
 const {x0,x1,z0,z1,low:y,head,door}=shop,t=.1,a=x0+t,b=x1-t,c=z0+t,d=z1-t,mx=(a+b)/2,mz=(c+d)/2,w=b-a,l=d-c
 const steel=M(0xaeb3b5,.35,.75,null),plastic=M(0x15171a,.6,.1,null),red=M(0xb3261d,.45,.15,null),blue=M(0x2a5ea8,.45,.15,null),lampM=new T.MeshStandardMaterial({color:0xffffff,emissive:0xf4f7ff,emissiveIntensity:1.6})
 const kit={...S,redS:red,redD:M(0x8d1712,.5,.15,null),blueS:blue}
 const board=(W,H,px,draw,x,h,z,ry)=>{const o=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshStandardMaterial({map:canvasTex(px,Math.round(px*H/W),draw),roughness:.6}));o.position.set(x,h,z);o.rotation.y=ry;low.add(o)}
 // ---- Floor, lining of plywood, ceiling with its joists, lamps.
 B(low,concrete,(x0+x1)/2,y-.3,(z0+z1)/2,x1-x0+.1,.56,z1-z0+.1);B(low,M(0x7d8286,.7,.02),mx,y-.012,mz,w,.024,l)
 const ply=canvasTex(512,256,(g,W,H)=>{g.fillStyle='#d8d3c4';g.fillRect(0,0,W,H);for(let i=0;i<260;i++){g.fillStyle=`rgba(${120+i%40},${100+i%30},70,.06)`;g.fillRect((i*71)%W,0,2+i%4,H)}g.fillStyle='#9d9784';for(const x of [0,256])g.fillRect(x,0,3,H);g.fillRect(0,H-30,W,30)},true),line=(W,x,z,ry)=>{const m=new T.PlaneGeometry(W,head),uv=m.attributes.uv;for(let i=0;i<4;i++)uv.setX(i,uv.getX(i)*W/2.44);const o=new T.Mesh(m,lining);o.position.set(x,y+head/2,z);o.rotation.y=ry;o.receiveShadow=true;low.add(o)},lining=new T.MeshStandardMaterial({map:ply,roughness:.85})
 line(w,mx,c+.006,0);line(w,mx,d-.006,pi);line(l,b-.006,mz,-pi/2)
 {const n=door.z-door.w/2-.06,m=door.z+door.w/2+.06;line(n-c,a+.006,(c+n)/2,pi/2);line(d-m,a+.006,(m+d)/2,pi/2);const o=new T.Mesh(new T.PlaneGeometry(m-n,head-door.h-.06),lining);o.position.set(a+.006,y+(head+door.h+.06)/2,door.z);o.rotation.y=pi/2;low.add(o)}
 B(low,M(0xcfcabb,.9,0,null),mx,y+head+.03,mz,w,.05,l);for(let x=a+.6;x<b;x+=1.22)B(low,M(0xa58d63,.85,0,null),x,y+head-.07,mz,.05,.15,l,{shadow:false})
 for(const x of [46.6,49.9,53.2,56.5]){const o=B(low,lampM,x,y+head-.2,mz+.2,1.2,.05,.14,{shadow:false});o.userData.keep=true;B(low,zinc,x,y+head-.16,mz+.2,1.24,.03,.2)}
 // Lines on the floor: the way through, and the press's.
 for(const z of [-13.18,-11.32])B(low,yellow,(46.2+55.6)/2,y+.002,z,9.4,.004,.06,{shadow:false})
 // ---- The racks along the back wall, bench and tools along the front one.
 {const [q0,q1,p0,p1]=shop.shelves[0],h=partsRack({S,low,x0:q1,x1:q0,z:(p0+p1)/2,y,cols:18,stores:{parts,partIds,binOf}})
  // On top of them what is too big for a bin.
  const r=(p0+p1)/2;for(let i=0;i<4;i++){const x=q0+.5+i*.75;low.add(new T.Mesh(new T.TorusGeometry(.2,.085,12,30).rotateX(pi/2).translate(x,y+h-.02,r),rubber),new T.Mesh(cy(.13,.14,'y',x,y+h-.02,r,20),yellow))}
  for(let i=0;i<2;i++){const x=q0+4+i*.75;B(low,red,x,y+h+.02,r,.5,.3,.3);low.add(new T.Mesh(cy(.11,.34,'x',x+.02,y+h+.1,r,18),red),new T.Mesh(cy(.05,.16,'x',x+.32,y+h+.1,r,14),steel))}
  for(let i=0;i<3;i++)low.add(new T.Mesh(new T.TorusGeometry(.17,.016,8,30).rotateX(pi/2).translate(q0+5.9+i*.42,y+h-.06+.02*i,r),plastic));B(low,M(0xb99a6b,.9,0,null),q1-.7,y+h+.06,r,.7,.34,.42)}
 {const [q0,q1,p0,p1]=shop.bench,g=new T.Group();g.position.set((q0+q1)/2,y,(p0+p1)/2+.02);g.rotation.y=pi/2;low.add(g);workbench({S:kit,g,l:q1-q0-.3});
  // On it: a grinder, a drill press, work in hand: one of the launch hooks.
  const top=y+.95,z=(p0+p1)/2;B(low,M(0x6a7278,.5,.3,null),q0+.5,top+.1,z,.26,.2,.18);for(const k of [-1,1])low.add(new T.Mesh(cy(.085,.03,'x',q0+.5+k*.19,top+.12,z-.02,22),M(0x8a8f93,.9,.05,null)));B(low,steel,q0+1.25,top+.02,z,.3,.04,.36);low.add(new T.Mesh(cy(.03,.75,'y',q0+1.25,top+.38,z+.12,16),steel));B(low,blue,q0+1.25,top+.64,z,.2,.26,.42);low.add(new T.Mesh(cy(.016,.2,'y',q0+1.25,top+.42,z-.1,10),steel))
  B(low,M(0x4a5054,.4,.6,null),q0+2.9,top+.05,z-.05,.42,.1,.12);B(low,M(0x4a5054,.4,.6,null),q0+3.08,top+.14,z-.05,.08,.2,.12);B(low,M(0xc9c4b0,.9,0,null),q0+2.95,top+.004,z-.03,.7,.008,.46,{shadow:false})}
 // ---- Tool chest on wheels, the press, the parts washer.
 {const [q0,q1,p0,p1]=shop.chest,x=(q0+q1)/2,z=(p0+p1)/2,W=q1-q0-.1,D=p1-p0-.06;B(low,red,x,y+.6,z,W,.96,D);B(low,plastic,x,y+1.095,z,W+.02,.03,D+.02);B(low,red,x,y+1.33,z+.06,W-.1,.44,D-.16)
  for(let i=0;i<5;i++)for(const k of [-1,1]){B(low,kit.redD,x+k*W/4,y+.24+i*.17,z-D/2-.006,W/2-.05,.15,.012,{shadow:false});B(low,steel,x+k*W/4,y+.29+i*.17,z-D/2-.018,W/2-.12,.016,.016,{shadow:false})}for(let i=0;i<3;i++)B(low,steel,x,y+1.2+i*.13,z-D/2+.13,W-.3,.014,.016,{shadow:false});for(const e of [-1,1])for(const k of [-1,1])low.add(new T.Mesh(cy(.06,.04,'z',x+e*(W/2-.1),y+.06,z+k*(D/2-.08),16),rubber))}
 {const [q0,q1,p0,p1]=shop.press,x=(q0+q1)/2,z=(p0+p1)/2;for(const e of [-1,1]){B(low,blue,x+e*.42,y+.95,z,.12,1.9,.16);B(low,blue,x+e*.42,y+.03,z,.14,.06,.74)}for(const h of [.82,1.84])for(const k of [-1,1])B(low,blue,x,y+h,z+k*.07,.96,.16,.03);low.add(new T.Mesh(cy(.07,.42,'y',x,y+1.56,z,20),red),new T.Mesh(cy(.035,.3,'y',x,y+1.25,z,16),steel),new T.Mesh(cy(.045,.014,'z',x+.42,y+1.5,z+.1,22),steel),new T.Mesh(tube([[x+.1,y+1.7,z+.05],[x+.3,y+1.75,z+.12],[x+.42,y+1.52,z+.1]],.01,{seg:6,n:12}),plastic));B(low,steel,x,y+.925,z,.3,.05,.2)}
 {const [q0,q1,p0,p1]=shop.washer,x=(q0+q1)/2,z=(p0+p1)/2,W=q1-q0-.1,D=p1-p0-.1;B(low,red,x,y+.86,z,W,.3,D);B(low,M(0x3a3f42,.8,.05,null),x,y+1.005,z,W-.1,.012,D-.1,{shadow:false});for(const e of [-1,1])for(const k of [-1,1])beam(low,steel,[x+e*(W/2-.06),y,z+k*(D/2-.06)],[x+e*(W/2-.06),y+.75,z+k*(D/2-.06)],.04,.04);B(low,red,x,y+1.34,z+D/2-.01,W,.68,.03);low.add(new T.Mesh(cy(.2,.62,'y',x,y+.33,z,24),blue),new T.Mesh(tube([[x+.3,y+1.02,z+.18],[x+.32,y+1.3,z+.16],[x+.2,y+1.34,z+.02],[x+.12,y+1.2,z-.04]],.009,{seg:6,n:16}),steel))}
 // ---- On the walls and by the door: drums, extinguisher, first aid, the day's
 // work on a board, a chain hoist on its beam.
 for(const [x,z,k] of [[45.05,-13.55,blue],[45.65,-13.62,red]]){low.add(new T.Mesh(cy(.27,.84,'y',x,y+.42,z,26),k));for(const h of [.28,.56,.84])low.add(new T.Mesh(cy(.279,.02,'y',x,y+h,z,26),k))}
 {const z=d-.12,x=45.1;low.add(new T.Mesh(cy(.075,.42,'y',x,y+1,z,20),red),new T.Mesh(cy(.03,.08,'y',x,y+1.25,z,14),plastic),new T.Mesh(tube([[x,y+1.26,z],[x+.1,y+1.2,z-.02],[x+.1,y+.9,z-.02]],.011,{seg:6,n:12}),plastic))}
 board(.3,.24,128,(g,W,H)=>{g.fillStyle='#e9ece9';g.fillRect(0,0,W,H);g.fillStyle='#1c8a3a';g.fillRect(W/2-10,14,20,H-28);g.fillRect(W/2-32,H/2-10,64,20)},45.6,y+1.55,d-.02,pi)
 board(1.7,1.06,768,(g,W,H)=>{g.fillStyle='#f4f5f3';g.fillRect(0,0,W,H);g.strokeStyle='#8a9094';g.lineWidth=10;g.strokeRect(5,5,W-10,H-10);g.fillStyle='#1c6b36';g.font='800 40px Arial';g.fillText('KINGDA KA · DAILY',30,64);g.font='600 26px Arial';g.fillStyle='#1b1b1b';['Switches, transfer track, pins','Station tracks, gates, platform','Launch track: catch car, brakes','End pulley, cable, winch, oil','Brake run, turn, tires','Top of the tower, wind gauge','Trains: wheels, hook, lap bars','Electrical room, compressor','Sign the sheet, call Park Ops'].forEach((t,i)=>{g.strokeStyle='#1b1b1b';g.lineWidth=3;g.strokeRect(34,92+i*41,24,24);g.fillText(t,76,113+i*41)})},b-.02,y+1.62,mz+.2,-pi/2)
 B(low,zinc,54.95,y+head-.26,mz,.09,.14,l-.1);B(low,yellow,54.95,y+head-.44,mz-.4,.2,.2,.24);for(const k of [-.03,.03])beam(low,steel,[54.95+k,y+head-.5,mz-.4],[54.95+k,y+1.5,mz-.4],.012,.012,{round:true});low.add(new T.Mesh(new T.TorusGeometry(.045,.012,8,20,4.6).translate(54.95,y+1.44,mz-.4),steel))
 // A step of steel grating outside, where the ground lies lower.
 {const g=ground(x0-.5,door.z);if(y-g>.05)B(low,zinc,x0-.36,(y+g)/2-.03,door.z,.7,Math.max(.05,y-g-.02),door.w+.3)}
 batch(low);indoors([lampM]).shade(low,.36,.34)
 const store=p=>p.y<y+head&&p.y>y-.3&&p.x>a&&p.x<b&&p.z>c&&p.z<d
 return {store}
}
