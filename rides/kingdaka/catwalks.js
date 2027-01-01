// What only the crew walks on at Kingda Ka, in three.js: the steps off the ends
// of the platform, those up to the walkways along the launch track, the walkway
// beside the brake run and round the turn, the platform between the storage
// tracks, the landing at the top of the tower and the hoist up its mast. Where
// all of it is, and what of it is an estimate, is outside.js.
import * as T from 'three'
import {ends,launchSteps,brakeWalk,bay,crest,hoist,deckTop,aisle,aisleY} from './outside.js'
import {mast} from './towerplan.js'
import {ground} from './track.js'
import {bx,cy,prep} from '../../engine/along.js'

const pi=Math.PI,{max,min,hypot,round,abs}=Math
export function makeCatwalks({world,st,S}){
 const {M,B,beam,canvasTex,batch}=st,{zinc,yellow,concrete,navyS,tealS,dark}=S,root=new T.Group();world.add(root)
 const steel=M(0xaeb3b5,.35,.75,null),hand=yellow
 // ---- Grating: bars with holes between them, its holes as big everywhere.
 const grate=new T.MeshStandardMaterial({map:canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#a4aaac';for(let i=0;i<8;i++)g.fillRect(0,i*16,w,4);g.fillStyle='#8b9193';for(let i=0;i<3;i++)g.fillRect(i*42+4,0,5,h)},true),alphaTest:.4,side:T.DoubleSide,roughness:.45,metalness:.6})
 const plates=new Map(),plate=(pts,key=0)=>{const [a,b,c,d]=pts,q=plates.get(key)??(plates.set(key,{pos:[],uv:[],idx:[]}),plates.get(key)),n=q.pos.length/3,u=hypot(b[0]-a[0],b[2]-a[2])/.32,v=hypot(d[0]-a[0],d[2]-a[2])/.32;q.pos.push(...a,...b,...c,...d);q.uv.push(0,0,u,0,u,v,0,v);q.idx.push(n,n+1,n+2,n,n+2,n+3)}
 const floor=(x0,x1,z0,z1,y,key)=>plate([[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1]],key)
 // A railing: two rails on posts, with a board at the feet.
 const rail=(pts,{mat=hand,toe=true}={})=>{
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],l=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),n=max(1,round(l/1.4));for(const h of [.55,1.06])beam(root,mat,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],h>1?.042:.032,h>1?.042:.032,{round:true});if(toe)beam(root,mat,[a[0],a[1]+.06,a[2]],[b[0],b[1]+.06,b[2]],.008,.1)
   for(let k=i===1?0:1;k<=n;k++){const t=k/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];beam(root,mat,[p[0],p[1]-.08,p[2]],[p[0],p[1]+1.06,p[2]],.038,.038,{round:true})}}
 }
 // Straight stairs (outside.js, flight): strings, open treads, a rail on the
 // sides asked for, on a block of concrete.
 const steps=(f,{sides=[-1,1],key=0,base=true}={})=>{
  const {foot,top,w,n,h,g,ux,uz}=f,at=(u,v,y)=>[foot[0]+ux*u+uz*v,y,foot[1]+uz*u-ux*v],l=n*g,hw=w/2
  for(const k of [-1,1])beam(root,zinc,at(.02,k*hw,foot[2]+.02),at(l,k*hw,top[2]-.1),.014,.22)
  for(let i=1;i<=n;i++){const y=foot[2]+i*h;plate([at((i-1)*g-.01,-hw,y),at(i*g,-hw,y),at(i*g,hw,y),at((i-1)*g-.01,hw,y)],key);beam(root,hand,at((i-1)*g-.005,-hw+.01,y-.018),at((i-1)*g-.005,hw-.01,y-.018),.014,.036,{shadow:false})}
  for(const k of sides){const a=at(.1,k*(hw-.02),foot[2]+h*.4),b=at(l,k*(hw-.02),top[2]);for(const e of [.55,1.06])beam(root,hand,[a[0],a[1]+e,a[2]],[b[0],b[1]+e,b[2]],e>1?.042:.032,e>1?.042:.032,{round:true});const m=max(1,round(l/1.3));for(let i=0;i<=m;i++){const t=i/m;beam(root,hand,[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-.1,a[2]+(b[2]-a[2])*t],[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+1.06,a[2]+(b[2]-a[2])*t],.036,.036,{round:true})}}
  if(base){const [x,,z]=at(.05,0,0);B(root,concrete,x,foot[2]-.16,z,abs(ux)>.5?.7:w+.3,.3,abs(ux)>.5?w+.3:.7)}
 }
 const leg=(x,z,y,r=.1,mat=navyS)=>{const g=ground(x,z);beam(root,mat,[x,g+.1,z],[x,y,z],r,r);B(root,concrete,x,g+.03,z,.42,.26,.42);B(root,mat,x,g+.17,z,.24,.02,.24)}
 // ---- Off the ends of the platform: a landing behind the gates, the steps
 // down its middle between the two tracks.
 for(const k of ['front','rear']){
  const {x0,x1,z,y,stairs}=ends[k],out=k==='front'?x1-.02:x0+.02,hw=stairs.w/2
  floor(x0,x1,-z,z,y-.004,k);for(const q of [x0+.03,x1-.03])beam(root,navyS,[q,y-.1,-z],[q,y-.1,z],.06,.18);for(const q of [-z,-z/2,-hw-.02,hw+.02,z/2,z])beam(root,navyS,[x0,y-.1,q],[x1,y-.1,q],.06,.14)
  for(const e of [-1,1]){rail([[out,y,e*hw],[out,y,e*z],[k==='front'?x0+.05:x1-.05,y,e*z]]);leg(out,e*(z-.12),y-.18);leg(out,e*(hw+.1),y-.18)}
  steps(stairs,{key:k})
 }
 // ---- Up to the walkways along the launch track, and a rail across their far end.
 steps(launchSteps.left,{sides:[1]});steps(launchSteps.right,{sides:[-1]})
 {const y=aisleY(aisle.x1);for(const [a,b] of [aisle.left,aisle.right])rail([[aisle.x1-.02,y,a+.03],[aisle.x1-.02,y,b-.03]],{mat:navyS})}
 // ---- Beside the brake run and round the inside of the turn, hung from the
 // track on brackets, its railing on the side away from the trains.
 {
  const l=brakeWalk.line,hw=brakeWalk.half,N=l.map((q,i)=>{const a=l[max(0,i-1)],b=l[min(l.length-1,i+1)],n=hypot(b.x-a.x,b.z-a.z);return [-(b.z-a.z)/n,(b.x-a.x)/n]}),at=(i,v,d=0)=>[l[i].x+N[i][0]*v,l[i].y+d,l[i].z+N[i][1]*v]
  for(let i=1;i<l.length;i++){const k='w'+Math.floor(i/40);plate([at(i-1,-hw),at(i,-hw),at(i,hw),at(i-1,hw)],k)}
  const S1=4;for(let i=0;i+1<l.length;i+=S1){const j=min(l.length-1,i+S1);for(const v of [-hw,hw])beam(root,navyS,at(i,v,-.09),at(j,v,-.09),.05,.16);for(const h of [.55,1.06])beam(root,hand,at(i,-hw+.02,h),at(j,-hw+.02,h),h>1?.042:.032,h>1?.042:.032,{round:true});beam(root,hand,at(i,-hw+.02,.05),at(j,-hw+.02,.05),.008,.1)}
  for(let i=0;i<l.length;i+=3)beam(root,hand,at(i,-hw+.02,-.1),at(i,-hw+.02,1.06),.038,.038,{round:true})
  // Brackets: across under the walkway to the track's tube, and a strut.
  for(let i=3;i<l.length;i+=6){beam(root,navyS,at(i,-hw,-.2),at(i,1.2,-.02),.07,.1);beam(root,navyS,at(i,-hw+.08,-.25),at(i,1.18,-.3),.05,.05)}
  rail([at(0,-hw+.02),at(0,hw-.02)]);steps(brakeWalk.steps,{key:'foot'})
 }
 // ---- Between the storage tracks, at the height of the trains' floors.
 {
  const {x0,x1,z0,z1,z,y,stairs}=bay;for(let x=x0;x<x1-.01;x+=5.9)floor(x,min(x1,x+5.9),z0,z1,y-.004,'bay'+round(x))
  for(const q of [z0+.02,z1-.02]){beam(root,navyS,[x0,y-.1,q],[x1,y-.1,q],.05,.18);B(root,hand,(x0+x1)/2,y-.05,q+(q<z?-.03:.03),x1-x0,.09,.008,{shadow:false})}
  for(let x=x0+.2;x<x1;x+=2.9){beam(root,navyS,[x,y-.12,z0],[x,y-.12,z1],.06,.12);for(const q of [z0+.25,z1-.25])leg(x,q,y-.18,.08)}
  rail([[x0+.02,y,z0+.05],[x0+.02,y,z1-.05]]);for(const e of [-1,1])rail([[x1-.02,y,z+e*stairs.w/2],[x1-.02,y,z+e*(z1-z0)/2-e*.05]]);steps(stairs,{key:'bay'})
 }
 // ---- The top of the tower: a landing beside the rails on the steel under it,
 // open toward the track behind a bar, the hoist's stop in its other side.
 {
  const {y,x0,x1,z0,z1,gateZ}=crest,w=hoist.half+.06,base=deckTop.y+.02
  floor(x0,x1,z0,z1,y-.004,'crest');for(const q of [x0+.04,x1-.04])beam(root,navyS,[q,y-.12,z0],[q,y-.12,z1],.1,.22);for(let q=z0;q<=z1+.01;q+=(z1-z0)/5)beam(root,navyS,[x0,y-.13,q],[x1,y-.13,q],.07,.16)
  rail([[x0+.05,y,z0+.03],[x1-.03,y,z0+.03],[x1-.03,y,gateZ-w]]);rail([[x1-.03,y,gateZ+w],[x1-.03,y,z1-.03],[x0+.05,y,z1-.03]])
  rail([[x0+.05,y,z0+.03],[x0+.05,y,z1-.03]])
  // Columns down to the deck under it, crossed.
  for(const q of [z0+.3,z1-.3]){for(const x of [x0+.35,x1-.2])beam(root,tealS,[x,base,q],[x,y-.2,q],.14,.14);for(let k=0;k<3;k++){const a=base+k*(y-base-.3)/3,b=base+(k+1)*(y-base-.3)/3;beam(root,tealS,[x0+.35,k%2?b:a,q],[x1-.2,k%2?a:b,q],.06,.06);beam(root,tealS,[x0+.35,b,q],[x1-.2,b,q],.07,.07)}}
  for(const x of [x0+.35,x1-.2])for(let k=0;k<3;k++){const a=base+k*(y-base-.3)/3,b=base+(k+1)*(y-base-.3)/3;if(x<x0+1)beam(root,tealS,[x,k%2?b:a,z0+.3],[x,k%2?a:b,z1-.3],.06,.06);beam(root,tealS,[x,b,z0+.3],[x,b,z1-.3],.07,.07)}
 }
 // ---- The hoist: two guide rails with a rack on the mast's front, a car of
 // mesh with a gate toward the cage below and one toward the landing above.
 const car=new T.Group(),gates=[];car.userData.keep=true;world.add(car)
 {
  const {x,z,half:h,low,high}=hoist,front=mast.z+mast.w/2,end=high+3.6,gz=z-h-.08
  for(const e of [-1,1]){beam(root,steel,[x+e*.3,low,gz],[x+e*.3,end,gz],.07,.05);for(let y=low+.6;y<end;y+=2.9)beam(root,zinc,[x+e*.3,y,gz-.02],[x+e*.3,y,front],.05,.05,{shadow:false})}
  beam(root,dark,[x+.3,low,gz+.045],[x+.3,end,gz+.045],.03,.03)
  // Over the top: the wheel the counterweight's rope runs over, on two beams.
  for(const e of [-1,1]){beam(root,tealS,[x+e*.14,high+2.9,z+.35],[x+e*.14,high+2.9,front-.2],.06,.16);beam(root,tealS,[x+e*.14,high+2.85,z+.3],[x+e*.14,high+1.5,gz],.05,.05)}
  root.add(new T.Mesh(cy(.27,.05,'x',x,high+3.02,z,34),steel),new T.Mesh(cy(.2,.07,'x',x,high+3.02,z,30),dark),new T.Mesh(cy(.03,.34,'x',x,high+3.02,z,14),steel))
  for(const e of [-1,1])B(root,M(0x3f6f9f,.45,.3,null),x+e*.11,high+3.02,z,.05,.12,.12)
  // The car. Zero at its floor, in its middle.
  const coal=M(0x2a2d30,.5,.35,null),red=M(0xb3261d,.45,.15,null),mesh=st.link('#9aa0a2','#33373a'),H=2.25
  const wall=(w,y0,y1,px,pz,ry,p=car)=>{const g=new T.PlaneGeometry(w,y1-y0),uv=g.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*w/.3,uv.getY(i)*(y1-y0)/.3);const o=new T.Mesh(g,mesh);o.position.set(px,(y0+y1)/2,pz);o.rotation.y=ry;o.userData.keep=true;p.add(o)}
  B(car,S.plateG,0,-.02,0,2*h,.04,2*h);B(car,coal,0,-.08,0,2*h,.1,2*h);B(car,coal,0,H+.03,0,2*h,.05,2*h)
  for(const a of [-1,1])for(const b of [-1,1])beam(car,red,[a*(h-.02),0,b*(h-.02)],[a*(h-.02),H,b*(h-.02)],.045,.045)
  wall(2*h,0,H,h-.02,0,pi/2);wall(2*h,0,H,0,-h+.02,0);for(const y of [.5,1.05]){beam(car,red,[h-.02,y,-h],[h-.02,y,h],.035,.035);beam(car,red,[-h,y,-h+.02],[h,y,-h+.02],.035,.035)}
  wall(2*h,H-.3,H,0,h-.02,0);wall(2*h,H-.3,H,-h+.02,0,pi/2)
  // Shoes on the guides, the drive on the roof, the box with its two buttons.
  for(const y of [.3,2])for(const e of [-1,1])B(car,steel,e*.3,y,-h-.06,.14,.2,.1);B(car,M(0xd79a1c,.45,.2,null),.1,H+.24,-.16,.44,.36,.34);car.add(new T.Mesh(cy(.11,.34,'x',-.26,H+.24,-.16,18),M(0x3f6f9f,.45,.3,null)))
  B(car,M(0xe2b21a,.5,.1,null),h-.07,1.18,-.2,.07,.34,.15);for(const [y,c] of [[1.27,0x18a24a],[1.18,0x1a1d20],[1.08,0xc4161c]])car.add(new T.Mesh(cy(y<1.1?.026:.018,.03,'x',h-.115,y,-.2,18),M(c,.45,.1,null)))
  const lamp=new T.Mesh(new T.BoxGeometry(.3,.03,.1),new T.MeshStandardMaterial({color:0xffffff,emissive:0xfff3d6,emissiveIntensity:1.5}));lamp.position.set(0,H-.02,.1);car.add(lamp)
  batch(car,{keep:true})
  // Its two gates: a leaf of bars, each sliding up out of the way at its stop.
  for(const [ry,px,pz] of [[0,0,h-.02],[pi/2,-h+.02,0]]){const g=new T.Group(),f=new T.Group();g.position.set(px,0,pz);g.rotation.y=ry;car.add(g);g.add(f);const parts=[];for(let i=0;i<=7;i++)parts.push(bx(.014,1.1,.014,(i/7-.5)*(2*h-.1),.62,0));for(const y of [.08,.62,1.16])parts.push(bx(2*h-.06,.03,.025,0,y,0));const o=new T.Mesh(prep(parts),yellow);o.castShadow=true;f.add(o);gates.push(f)}
  car.position.set(x,low,z)
 }
 for(const q of plates.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.uv,2));g.setIndex(q.idx);g.computeVertexNormals();const o=new T.Mesh(g,grate);o.castShadow=o.receiveShadow=true;o.userData.keep=true;root.add(o)}
 batch(root)
 let up=[1,0]
 return {
  update(s,ms){
   const H=s.hoist,still=!H.v,at=[still&&abs(H.y-hoist.low)<.02?1:0,still&&(abs(H.y-hoist.high)<.02||abs(H.y-deckTop.y)<.02)?1:0];car.position.y=H.y
   up=up.map((u,i)=>u+(at[i]-u)*(1-Math.exp(-ms/170)));gates.forEach((g,i)=>{g.position.y=1.02*up[i]})
  }
 }
}
