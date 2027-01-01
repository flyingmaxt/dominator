// Maintenance's hand tools as they look from the player's own eyes, and how the gloved hands hold each. Common tools in their
// usual sizes, drawn (REALISM.md); none is a make or a model.
//
// A tool's own space, in meters: its tip or jaw at the origin, x to the right,
// y up, z back toward the player. A hand: at and axis (toward its little
// finger) round something r thick; or fdir with fingers or a pinch.
import * as T from 'three'
import {bx,cy,extrude,prep,tube} from './along.js'
import {pinches} from './firsthand.js'

const pi=Math.PI,{sin,cos,max,min,abs,round}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)}
const unit=a=>{const l=Math.hypot(...a);return a.map(x=>x/l)},on=(a,d,k)=>a.map((x,i)=>x+d[i]*k)
// A turned part: [distance along z, radius] from the tip back.
const turned=(p,seg=28)=>new T.LatheGeometry(p.map(([z,r])=>new T.Vector2(max(r,.0002),z)),seg).rotateX(pi/2)
// The same along any direction from a point.
const along=(geo,at,d)=>geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),V(...unit(d)))).translate(...at)
const soft=(pts,depth,b=.0015,o={})=>extrude(pts,depth,{bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:3,curveSegments:10,...o})
const round4=(w,h,r)=>{const p=[];for(const [x,y,a] of [[w/2-r,h/2-r,0],[-w/2+r,h/2-r,1],[-w/2+r,-h/2+r,2],[w/2-r,-h/2+r,3]])for(let i=0;i<=5;i++){const q=(a+i/5)*pi/2;p.push([x+cos(q)*r,y+sin(q)*r])}return p}
// The way a right hand comes from below: fingers up and in, away from the eyes.
const up=[-.42,.62,-.66]

export function makeHandtools({M,canvasTex}){
 const mat={chrome:M(0xc3c8ca,.2,.95,null),steel:M(0x8f9698,.38,.85,null),black:M(0x141618,.62,.08,null),rubber:M(0x1c1e20,.92,.0,null),red:M(0xa81c17,.42,.06,null),blue:M(0x1d5aa5,.4,.1,null),yellow:M(0xdea30f,.5,.06,null),orange:M(0xd2560f,.5,.05,null),wood:M(0xb98549,.55,.0,null),brass:M(0xb8923f,.3,.8,null),white:M(0xeceae2,.55,.02,null),cloth:M(0xb7413a,.98,.0,null),green:M(0x2f7f3a,.5,.05,null)}
 mat.lens=new T.MeshBasicMaterial({color:0xfff6df});mat.dot=new T.MeshBasicMaterial({color:0xff2418});mat.spark=new T.MeshBasicMaterial({color:0xffc46a})
 // A picture on a small face: [x,y,z] its middle, looking along +z.
 const label=(w,h,paint,px=420)=>{const t=canvasTex(px,round(px*h/w),paint);return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.45}))}
 // A reading on the tool's own face, painted again when it changes.
 function screen(w,h,dial=false){
  const c=document.createElement('canvas');c.width=256;c.height=dial?256:round(256*h/w);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  const o=new T.Mesh(dial?new T.CircleGeometry(w/2,40):new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.25,emissive:0xffffff,emissiveMap:t,emissiveIntensity:dial?.08:.22}));let was=null
  o.show=(text,share)=>{
   const k=text+round(share*80);if(k===was)return;was=k;const q=c.getContext('2d'),W=c.width,H=c.height
   if(dial){
    q.fillStyle='#f4f2ea';q.fillRect(0,0,W,H);q.strokeStyle='#1a1a1a';for(let i=0;i<=30;i++){const a=.75*pi+i*.05*pi,l=i%5?10:20;q.lineWidth=i%5?2:4;q.beginPath();q.moveTo(W/2+cos(a)*(112-l),H/2+sin(a)*(112-l));q.lineTo(W/2+cos(a)*112,H/2+sin(a)*112);q.stroke()}
    q.fillStyle='#1a1a1a';q.font='700 30px Arial';q.textAlign='center';q.fillText(text,W/2,H*.83);q.font='600 15px Arial';q.fillText('bar',W/2,H*.68)
    const a=.75*pi+max(0,min(1,share))*1.5*pi;q.strokeStyle='#b3161b';q.lineWidth=6;q.beginPath();q.moveTo(W/2-cos(a)*22,H/2-sin(a)*22);q.lineTo(W/2+cos(a)*98,H/2+sin(a)*98);q.stroke();q.fillStyle='#1a1a1a';q.beginPath();q.arc(W/2,H/2,9,0,7);q.fill()
   }else{q.fillStyle='#b6c1a3';q.fillRect(0,0,W,H);q.fillStyle='#8f9b7e';q.font='700 '+round(H*.7)+'px Menlo,Consolas,monospace';q.textAlign='right';q.fillStyle='#14170e';q.fillText(text,W-12,H*.76,W-20)}
   t.needsUpdate=true
  }
  return o
 }
 const kit=()=>{const g=new T.Group(),by=new Map(),k={g,add(m,...geos){(by.get(m)??by.set(m,[]).get(m)).push(...geos);return k},put(o,x=0,y=0,z=0,rx=0,ry=0,rz=0){o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o},
  done(){for(const [m,l] of by){const o=new T.Mesh(prep(l),mat[m]??m);o.castShadow=false;o.receiveShadow=true;g.add(o)}return g}};return k}
 const nut=(r,l,z=0)=>new T.CylinderGeometry(r,r,l,6).rotateX(pi/2).translate(0,0,z)
 const R={palm:[-1,.05,-.3]},defs={
  // Combination wrench, 250 mm: its ring on the nut, the shank to the lower right.
  wrench(){
   const d=unit([.62,-.76,.2]),k=kit(),q=new T.Quaternion().setFromUnitVectors(V(0,-1,0),V(...d)),face=g=>g.applyQuaternion(q)
   const ring=new T.Shape();ring.absarc(0,0,.0165,0,2*pi,false);const hole=new T.Path();hole.absarc(0,0,.0105,0,2*pi,true);ring.holes.push(hole)
   k.add('chrome',face(new T.ExtrudeGeometry(ring,{depth:.009,bevelEnabled:true,bevelSize:.0012,bevelThickness:.0012,bevelSegments:2,curveSegments:24}).translate(0,0,-.0045)),
    face(soft([[-.0065,-.012],[.0065,-.012],[.0052,-.04],[.0056,-.17],[.0085,-.2],[-.0085,-.2],[-.0056,-.17],[-.0052,-.04]],.0052,.0014).translate(0,0,-.0026)),
    face(soft([[-.0085,-.196],[.0085,-.196],[.0185,-.212],[.0195,-.23],[.0115,-.246],[.0095,-.226],[-.0095,-.226],[-.0115,-.246],[-.0195,-.23],[-.0185,-.212]],.0075,.001).translate(0,0,-.00375)))
   k.add('steel',nut(.0112,.0085,-.001),cy(.006,.02,'z',0,0,.004,14))
   return {g:k.done(),away:0,rest:[.13,-.13,-.46],hands:()=>({R:{at:on([0,0,0],d,.165),axis:d,r:.0115,...R}}),move:t=>({r:[0,0,-.42+.46*sweep(t,.9)]})}
  },
  // Click torque wrench, half-inch drive, 450 mm, both hands.
  torque(){
   const d=unit([.7,-.5,.36]),k=kit()
   k.add('chrome',along(turned([[.018,.0005],[.018,.0135],[.05,.0115],[.052,.0088],[.3,.0088],[.302,.0118],[.312,.0118]]),[0,0,.048],d),along(turned([[-.02,.001],[-.019,.02],[.012,.021],[.015,.018],[.016,.001]]),[0,0,.048],[0,0,1]))
   k.add('black',along(turned([[.312,.012],[.315,.0142],[.44,.0142],[.446,.012],[.447,.001]]),[0,0,.048],d));for(let i=0;i<9;i++)k.add('black',along(new T.TorusGeometry(.0142,.0011,6,24).translate(0,0,.33+.012*i),[0,0,.048],d))
   k.add('steel',turned([[-.004,.001],[-.004,.0135],[.026,.0135],[.03,.011],[.034,.0095],[.034,.001]],24),nut(.0118,.01,-.002))
   return {g:k.done(),away:0,rest:[.05,-.12,-.5],hands:()=>({R:{at:on([0,0,.048],d,.385),axis:d,r:.0145,...R},L:{at:on([0,0,.048],d,.255),axis:d.map(x=>-x),palm:[.2,.1,-1],r:.0095}}),move:t=>({r:[0,0,-.32+.4*sweep(t,1.5)]})}
  },
  // Cordless impact wrench with a socket.
  impact(){
   const k=kit(),z0=.03
   k.add('steel',turned([[0,.001],[0,.0135],[z0+.012,.0135],[z0+.014,.011],[z0+.03,.0105],[z0+.03,.001]],24),nut(.0105,.008,-.003));k.add('black',turned([[z0+.026,.012],[z0+.027,.0155],[z0+.04,.018],[z0+.05,.0225],[z0+.09,.028],[z0+.092,.028]],30))
   k.add('blue',turned([[z0+.09,.0285],[z0+.1,.0315],[z0+.17,.0325],[z0+.178,.03]],30));k.add('black',turned([[z0+.176,.0325],[z0+.182,.0335],[z0+.2,.0325],[z0+.21,.024],[z0+.212,.001]],30))
   const p=[[-.02,.02],[.02,.02],[.0195,-.012],[.0165,-.03],[.0175,-.07],[.021,-.1],[-.02,-.1],[-.0185,-.07],[-.0185,-.035],[-.021,-.012]].map(([x,y])=>[x,y])
   k.add('blue',soft(p,.026,.005).translate(0,0,-.013).rotateY(pi/2).rotateX(.16).translate(0,-.02,z0+.13));k.add('rubber',soft([[-.0125,-.01],[.021,-.01],[.0185,-.09],[-.0165,-.09]],.03,.003).translate(0,0,-.015).rotateY(pi/2).rotateX(.16).translate(0,-.026,z0+.133))
   k.add('red',soft([[-.004,-.004],[.006,-.004],[.004,-.026],[-.004,-.028]],.012,.002).translate(0,0,-.006).rotateY(pi/2).translate(0,-.03,z0+.103))
   k.add('black',soft(round4(.062,.1,.012),.034,.003).rotateX(pi/2).translate(0,-.128,z0+.128),soft(round4(.066,.104,.013),.008,.002).rotateX(pi/2).translate(0,-.118,z0+.128));k.add('blue',bx(.0665,.006,.06,0,-.15,z0+.128))
   k.add('steel',bx(.004,.03,.014,.037,-.115,z0+.14))
   const dn=unit([0,-1,.16]);return {g:k.done(),away:0,low:[.42,.2],rest:[.13,-.09,-.5],hands:()=>({R:{at:[0,-.063,z0+.139],axis:dn,palm:[-.55,0,-.85],r:.02,slant:.05},L:{at:[-.03,-.128,z0+.105],fdir:[.62,.3,-.7],palm:[.55,.55,.1],fingers:{f:.4,t:.5,d:.3,th:.1,tt:.2,td:.1,ad:.6}}}),move:(t,u)=>({r:[.004*sin(t*171)*u,.004*sin(t*147)*u,.012*sin(t*160)*u],p:[0,0,.0016*sin(t*190)*u]})}
  },
  // Angle grinder, laid on like for dressing a face: the lower rim of the disc
  // at the origin, the guard over its top, the body to the right hand, the side
  // handle to the left one.
  grind(){
   const k=kit(),n=unit([0,-.3,.95]),c=on([0,.0558,.0177],n,.0005),b=unit([.9,-.42,-.13]),s=unit([-.95,.24,.08]),h=on(c,n,.032)
   const disc=along(turned([[-.0015,.001],[-.0015,.0585],[.0015,.0585],[.0015,.001]],44),c,n);k.add('rubber',disc);k.add('steel',along(turned([[-.006,.001],[-.006,.014],[.007,.016],[.007,.001]],24),c,n))
   const shell=new T.CylinderGeometry(.064,.064,.026,34,1,true,pi/2-.35,pi+.7).rotateX(pi/2),inside=shell.clone().scale(-1,1,1),back=new T.RingGeometry(.018,.064,34,1,-.35,pi+.7);k.add('steel',along(inside,on(c,n,.003),n),along(shell,on(c,n,.003),n),along(back,on(c,n,.016),n))
   k.add('black',along(turned([[.008,.001],[.008,.022],[.02,.0265],[.046,.025],[.056,.016],[.057,.001]],28),c,n))
   k.add('steel',along(turned([[.0,.001],[.0,.022],[.05,.0245],[.052,.001]],28),h,b));k.add('yellow',along(turned([[.048,.0255],[.058,.0285],[.15,.0295],[.16,.028]],30),h,b));k.add('black',along(turned([[.158,.028],[.162,.0245],[.25,.0235],[.262,.028],[.28,.0265],[.284,.001]],30),h,b))
   const g=on(h,s,.02);k.add('steel',along(turned([[0,.001],[0,.006],[.03,.006],[.03,.001]],14),g,s));k.add('rubber',along(turned([[.026,.012],[.03,.0165],[.05,.0145],[.11,.0155],[.128,.0175],[.13,.001]],22),g,s))
   const a=on(h,b,.28);k.add('rubber',new T.TubeGeometry(new T.CatmullRomCurve3([V(...a),V(a[0]+.05,a[1]-.05,a[2]+.03),V(a[0]+.08,a[1]-.2,a[2]+.12),V(a[0]+.02,a[1]-.5,a[2]+.2)]),26,.0055,10))
   // Off the lower rim, away to the left and down.
   const spark=new T.Group();for(let i=0;i<26;i++){const d=unit([-1,-.28-.09*(i%7),.04+.05*(i%5)]),l=.02+.018*(i%4);spark.add(new T.Mesh(along(new T.BoxGeometry(.0009,.0009,l),on([0,.001,.002],d,.012+.0085*i),d),mat.spark))}k.put(spark)
   return {g:k.done(),away:0,low:[.05,.06],rest:[.04,-.17,-.5],hands:()=>({R:{at:on(h,b,.205),axis:b,palm:[-.1,-.25,-1],r:.0215},L:{at:on(g,s,.08),axis:s,palm:[.1,-.25,-1],r:.0145}}),
    move:(t,u)=>{spark.visible=u>.6;spark.scale.set(.75+.35*abs(sin(t*37)),.8+.5*abs(sin(t*29)),1);return {p:[.025*sin(t*1.9)*u,0,0],r:[.002*sin(t*171)*u,.002*sin(t*149)*u,0]}}}
  },
  // Stick welder: a rod in its holder, the cable over the forearm, and the arc.
  weld(){
   const d=unit([.46,-.3,.83]),k=kit(),z=.24
   k.add('steel',along(cy(.0016,z,'z',0,0,z/2+.004,10),[0,0,0],d));k.add('brass',along(turned([[z-.012,.001],[z-.012,.008],[z+.02,.0105],[z+.022,.001]],20),[0,0,0],d))
   k.add('red',along(turned([[z+.016,.011],[z+.02,.0155],[z+.05,.0165],[z+.055,.0135]],24),[0,0,0],d));k.add('black',along(turned([[z+.052,.0135],[z+.06,.0155],[z+.16,.0145],[z+.175,.0165],[z+.18,.009]],24),[0,0,0],d))
   const a=on([0,0,0],d,z+.17);k.add('rubber',new T.TubeGeometry(new T.CatmullRomCurve3([V(...a),V(a[0]+.05,a[1]-.05,a[2]+.08),V(a[0]+.07,a[1]-.22,a[2]+.16),V(a[0]+.02,a[1]-.5,a[2]+.2)]),26,.0075,10))
   const arc=new T.Group(),glow=(r,o)=>{const m=new T.Mesh(new T.CircleGeometry(r,26),new T.MeshBasicMaterial({color:0xdcebff,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));m.position.z=.006+r*.1;arc.add(m)};for(const [r,o] of [[.006,1],[.016,.6],[.045,.26],[.11,.09]])glow(r,o);k.put(arc)
   return {g:k.done(),away:0,low:[.05,.1],rest:[.12,-.13,-.48],hands:()=>({R:{at:on([0,0,0],d,z+.11),axis:d,r:.0155,...R}}),move:(t,u)=>{arc.visible=u>.8;arc.scale.setScalar(.75+.3*sin(t*61)*sin(t*23)+.12*sin(t*97));return {p:[.022*sin(t*.55)*u,.0015*sin(t*6)*u,0]}}}
  },
  // Ball-peen hammer: the face at the origin, struck down and away.
  hammer(){
   const d=unit([.3,-.42,.86]),k=kit(),h=unit([.1,.86,.5]),c=on([0,0,0],h,.052)
   k.add('steel',along(turned([[0,.001],[0,.0135],[.002,.0152],[.018,.0152],[.024,.0112],[.034,.0112],[.038,.0152],[.066,.0152],[.074,.0102],[.08,.0102],[.084,.0135],[.092,.0146],[.1,.0125],[.106,.007],[.108,.001]]),[0,0,0],h))
   k.add('wood',along(turned([[-.022,.001],[-.021,.008],[.02,.0085],[.06,.0095],[.12,.0112],[.19,.0148],[.26,.0165],[.31,.0158],[.325,.0142],[.33,.009],[.331,.001]],20).scale(.78,1,1),c,d))
   const at=on(c,d,.25);return {g:k.done(),away:0,rest:[.1,-.05,-.5],pivot:at,hands:()=>({R:{at,axis:d,palm:[-1,.1,.15],r:.0155}}),move:(t,u)=>{const x=t*1.5%1,a=x<.62?smooth(x/.62)*.85:.85*(1-((x-.62)/.16)**2);return {r:[max(0,x<.78?a:0)*u,0,0],about:at}}}
  },
  // Wire brush, wooden shoe handle.
  brush(){
   const d=unit([.86,-.42,.3]),k=kit(),lie=new T.Matrix4().makeBasis(V(0,0,1).cross(V(...d)).normalize(),V(...d).cross(V(0,0,1).cross(V(...d))).normalize(),V(...d)),turn=g=>g.applyMatrix4(lie);k.add('wood',turn(soft([[-.011,-.02],[.011,-.02],[.0125,.05],[.0115,.11],[.013,.16],[.0145,.21],[.012,.245],[0,.252],[-.012,.245],[-.0145,.21],[-.013,.16],[-.0115,.11],[-.0125,.05]],.013,.003).rotateX(pi/2).translate(0,.034,0)))
   const l=[];for(let i=0;i<24;i++)for(let j=0;j<4;j++)for(let n=0;n<2;n++){const a=(i*37+j*11+n*5)%7/7-.5,b=(i*13+j*29+n*3)%5/5-.5;l.push(new T.CylinderGeometry(.0008,.0008,.029,3).rotateX(a*.22).rotateZ(b*.22).translate((j-1.5)*.0048+b*.002,.0075,-.014+i*.0043+a*.002))}k.add('brass',turn(prep(l)))
   const at=V(0,.028,.18).applyMatrix4(lie).toArray();return {g:k.done(),away:0,rest:[.08,-.12,-.42],hands:()=>({R:{at,axis:d,palm:[-.2,.1,-1],r:.0145}}),move:(t,u)=>({p:on([0,.012*sin(t*2.3)*u,0],d,.034*sin(t*14)*u)})}
  },
  // Spray can with its straw.
  spray(){
   const k=kit(),z=.17,x0=.07,y0=-.055,b=(p,m)=>k.add(m,new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(max(r,.0002),y)),34).translate(x0,y0,z))
   b([[0,-.172],[.03,-.172],[.0325,-.17],[.0325,-.166]],'steel');b([[.0322,-.028],[.031,-.02],[.02,-.009],[.0145,-.006],[.0145,.0]],'steel');b([[.0148,-.006],[.0152,.0],[.012,.006],[0,.006]],'white')
   const w=.1445,paint=c=>{c.fillStyle='#174f96';c.fillRect(0,0,840,560);c.fillStyle='#e9b411';c.fillRect(0,96,840,120);c.fillStyle='#12161c';c.font='900 78px Arial';c.textAlign='center';for(const x of [210,630]){c.fillText('CLEANER',x,184);c.fillStyle='#fff';c.font='700 34px Arial';c.fillText('BRAKE & PARTS',x,280);c.font='600 22px Arial';c.fillText('NON-CHLORINATED',x,322);c.fillText('500 ml',x,520);c.strokeStyle='#fff';c.lineWidth=3;c.strokeRect(x-96,360,62,62);c.fillStyle='#fff';c.fillRect(x-20,364,120,5);c.fillRect(x-20,382,104,5);c.fillRect(x-20,400,112,5);c.fillStyle='#12161c';c.font='900 78px Arial'}}
   const body=new T.Mesh(new T.CylinderGeometry(.0324,.0324,.138,40,1,true),new T.MeshStandardMaterial({map:canvasTex(840,560,paint),roughness:.3,metalness:.25}));void w;k.put(body,x0,y0-.097,z,0,pi*.5)
   const s=unit([x0,y0+.017,z]);k.add('red',cy(.0055,.012,'y',x0,y0+.011,z,16),bx(.0105,.01,.013,x0,y0+.017,z+.001),along(turned([[0,.0012],[.185,.0012]],8),[0,0,0],s));const fog=new T.Mesh(new T.ConeGeometry(.03,.09,16,1,true).rotateX(pi/2).translate(0,0,.0),new T.MeshBasicMaterial({color:0xe8eef2,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide}));k.put(fog,0,0,-.045)
   return {g:k.done(),away:.1,rest:[.11,-.02,-.56],hands:()=>({R:{at:[x0,y0-.062,z],axis:[0,-1,0],palm:[-.62,0,-.78],r:.0335,slant:0}}),move:(t,u)=>{fog.visible=u>.6&&t%1.1<.75;return {r:[.05*sin(t*2.1)*u,.07*sin(t*3.1)*u,0]}}}
  },
  // Lever grease gun: the left hand on the barrel, the right on the lever.
  grease(){
   const d=unit([.3,-.1,.95]),k=kit(),a=[-.05,-.03,.2];k.add('steel',tube([[0,0,0],[0,0,.03],[-.012,-.004,.08],[-.04,-.02,.14],[-.05,-.03,.19]],.0042,{seg:10,n:26}));k.add('brass',turned([[-.006,.001],[-.006,.007],[.018,.0075],[.02,.0055],[.03,.0052]],16))
   k.add('red',along(turned([[-.012,.001],[-.012,.02],[.022,.022],[.024,.029],[.03,.0295],[.24,.0295],[.248,.0285],[.25,.001]],32),a,d));k.add('steel',along(turned([[-.004,.001],[-.004,.0125],[.034,.0125],[.038,.0105],[.039,.001]],20),a,[.86,.5,0]),along(turned([[.25,.004],[.31,.004]],10),a,d),along(turned([[.02,.0302],[.028,.0302]],32),a,d),along(turned([[.236,.0302],[.246,.0302]],32),a,d));k.add('steel',along(new T.TorusGeometry(.011,.003,8,18),on(a,d,.317),d))
   const lever=new T.Group(),hinge=on(a,[.86,.5,0],.036),q=kit();q.add('steel',along(turned([[0,.0045],[.09,.0055],[.1,.0055]],12),[0,0,0],d));q.add('rubber',along(turned([[.09,.001],[.09,.0092],[.22,.0098],[.226,.007],[.227,.001]],20),[0,0,0],d));lever.add(q.done());k.g.add(lever);lever.position.set(...hinge)
   const g=k.done();let turn=0;const ax=V(...d).cross(V(.86,.5,0)).normalize()
   return {g,away:0,low:[.55,.06],rest:[-.02,-.07,-.55],hands:()=>{const e=V(...d).multiplyScalar(.165).applyAxisAngle(ax,turn).add(lever.position),x=V(...d).applyAxisAngle(ax,turn);return {L:{at:on(a,d,.12),axis:d,palm:[.35,.95,0],r:.0305,slant:0},R:{at:e.toArray(),axis:x.toArray().map(x=>-x),palm:[-.8,-.6,0],r:.0098}}},move:(t,u)=>{turn=.12+(.26+.24*sin(t*4.6))*u;lever.quaternion.setFromAxisAngle(ax,turn);return {}}}
  },
  // Air blow gun on a coiled hose.
  air(){
   const k=kit();k.add('brass',turned([[0,.0012],[.002,.0028],[.12,.0034],[.124,.006],[.135,.0065]],14));k.add('chrome',turned([[.132,.0085],[.136,.0125],[.19,.0135],[.196,.012],[.198,.001]],22))
   const dn=unit([0,-1,.22]);k.add('black',along(turned([[-.01,.012],[.0,.0145],[.03,.0135],[.09,.0135],[.1,.012],[.102,.001]],20),[0,-.004,.172],dn));k.add('chrome',soft([[-.003,.004],[.004,.004],[.006,-.02],[.004,-.062],[-.001,-.064],[-.001,-.02]],.009,.001).translate(0,0,-.0045).rotateY(pi/2).translate(0,-.006,.15))
   k.add('brass',along(turned([[.1,.008],[.125,.008],[.127,.006]],6),[0,-.004,.172],dn));const p=[];for(let i=0;i<=90;i++){const a=i*.62;p.push([.016+.0015*i+cos(a)*.017,-.14-.0036*i,.2+.0012*i+sin(a)*.017])}k.add('blue',tube([[0,-.128,.2],...p],.0042,{seg:7,n:340}))
   return {g:k.done(),away:.09,low:[.4,.22],rest:[.13,-.08,-.5],hands:()=>({R:{at:[0,-.052,.184],axis:dn,palm:[-.55,0,-.85],r:.0165}}),move:(t,u)=>({r:[.12*sin(t*2.6)*u,.16*sin(t*1.9)*u,0]})}
  },
  // Bare gloved hands: one takes hold and turns, the other steadies.
  hands(){return {g:new T.Group(),away:0,rest:[.02,-.24,-.46],both:.2,hands:(t,u)=>{const a=.5*sin(t*3.4)*u,b=.012*sin(t*3.4+.6)*u;return {
   R:{at:[.012+.004*cos(a),-.004,.012+b*.3],fdir:[-.35+.22*a,.55,-.75],palm:[-.8,-.32-.5*a,-.1],pinch:pinches.thin},
   L:{at:[-.098,-.066,.07],fdir:[.52,.62,-.62],palm:[.62,.1,-.75],fingers:{f:.3+.05*sin(t*2),t:.42,d:.26,th:.05,tt:.16,td:.1,ad:.4}}}}}},
  // Both hands on the lap bar, pulling.
  bar(){return {g:new T.Group(),away:0,rest:[0,-.22,-.45],hands:()=>({R:{at:[.075,0,0],axis:[1,-.12,.1],palm:[0,-.75,-.66],r:.017},L:{at:[-.075,0,0],axis:[-1,-.12,.1],palm:[0,-.75,-.66],r:.017}}),move:(t,u)=>({p:[0,.012*sin(t*5)*u,.008*cos(t*5)*u]})}},
  // An open hand turns a wheel by its rim.
  spin(){return {g:new T.Group(),away:0,rest:[.06,-.24,-.44],hands:(t,u)=>{const x=t*1.4%1,a=x<.6?x/.6:1-(x-.6)/.4,off=x<.6?0:.03*sin((x-.6)/.4*pi);return {R:{at:[.05,.085-.13*a*u-.09,.1+off],fdir:[-.35,.82-.3*a,-.5],palm:[-.35,-.25,-.9],fingers:{f:.2,t:.25,d:.12,th:-.05,tt:.1,td:.05,ad:.4}}}}}},
  // Aluminum flashlight.
  light(){
   const k=kit(),z=.12;k.add('black',turned([[z,.0185],[z+.001,.0208],[z+.03,.0208],[z+.045,.0145],[z+.05,.0132],[z+.14,.0132],[z+.142,.0145],[z+.158,.0145],[z+.16,.012],[z+.161,.001]],34));for(let i=0;i<14;i++)k.add('black',new T.TorusGeometry(.0132,.0007,5,26).translate(0,0,z+.06+.0052*i));k.add('steel',turned([[z+.004,.001],[z+.003,.0185]],30));k.add('rubber',cy(.0055,.004,'z',0,0,z+.162,16))
   k.put(new T.Mesh(new T.CircleGeometry(.0165,30).rotateY(pi),mat.lens),0,0,z+.0025);k.put(new T.Mesh(new T.RingGeometry(.0165,.0208,30),mat.steel),0,0,z)
   return {g:k.done(),away:.14,low:[.42,.3],rest:[.15,-.12,-.55],light:true,hands:()=>({R:{at:[0,0,z+.1],axis:[0,0,1],palm:[-.12,1,0],r:.0135}}),move:(t,u)=>({r:[.07*sin(t*1.3)*u,.1*sin(t*.9)*u,0]})}
  },
  // Paint marker for torque marks.
  paint(){
   const d=unit([.42,.12,.9]),k=kit();k.add('yellow',along(turned([[-.001,.001],[0,.002],[.008,.0026],[.01,.0052],[.02,.006]],14),[0,0,0],d));k.add('white',along(turned([[.02,.0062],[.022,.0084],[.118,.0084],[.122,.007],[.123,.001]],20),[0,0,0],d))
   k.add('yellow',along(turned([[.1,.0086],[.112,.0086]],20),[0,0,0],d));return {g:k.done(),away:0,rest:[.1,-.13,-.42],hands:()=>({R:{at:on([0,0,0],d,.036),fdir:[-.62,.3,-.72],palm:[-.5,-.86,.1],pinch:pinches.pen}}),move:(t,u)=>({p:[.03*sin(t*2.6)*u,-.012*sin(t*2.6)*u,.006*max(0,cos(t*2.6))*u]})}
  },
  // Tire inflator with its gauge.
  inflate(){
   const k=kit(),dn=unit([.18,-.8,.58]),c=[.13,-.05,.15];k.add('brass',turned([[-.01,.001],[-.01,.006],[.02,.0066],[.022,.0048],[.034,.0048]],16));k.add('rubber',tube([[0,0,.03],[.004,.01,.07],[.05,.02,.12],[.1,-.005,.145],c],.0045,{seg:8,n:32}))
   k.add('chrome',along(turned([[-.022,.001],[-.022,.0125],[.03,.0135],[.032,.0125]],22),c,dn));k.add('black',along(turned([[.03,.013],[.034,.0155],[.125,.0155],[.13,.012],[.131,.001]],22),c,dn));k.add('chrome',along(soft([[-.0045,0],[.0045,0],[.0045,.105],[-.0045,.108]],.002,.0008).rotateX(pi/2).translate(0,.022,.018),c,dn))
   k.add('rubber',tube([on(c,dn,.13),on(c,dn,.17),[.2,-.32,.27],[.24,-.62,.3]],.0055,{seg:8,n:30}));const f=[c[0]-.012,c[1]+.046,c[2]+.004];k.add('chrome',along(turned([[-.02,.001],[-.02,.03],[-.001,.0325],[.002,.0325],[.002,.0298]],36),f,[0,.25,1]));k.add('brass',along(turned([[0,.005],[.03,.005]],12),c,[-.2,1,0]))
   const s=k.put(screen(.0596,.0596,true),...on(f,unit([0,.25,1]),.0012),-Math.atan(.25));return {g:k.done(),show:s.show,away:0,rest:[-.02,-.03,-.44],hands:()=>({R:{at:on(c,dn,.08),axis:dn,palm:[-.7,.1,-.7],r:.0165},L:{at:[-.004,-.002,.012],fdir:[.55,.5,-.68],palm:[.6,-.5,-.3],pinch:pinches.thin}})}
  },
  // Dial pressure gauge pressed on by hand.
  pressure(){
   const k=kit(),d=unit([.26,-.4,.88]),c=on([0,0,0],d,.13);k.add('brass',along(turned([[-.008,.001],[-.008,.0062],[.02,.007],[.022,.0052],[.1,.0052]],16),[0,0,0],d));k.add('rubber',along(turned([[.04,.0055],[.042,.0098],[.096,.0098],[.098,.0055]],18),[0,0,0],d));const n=unit([-.05,.55,.83]);k.add('rubber',along(turned([[-.022,.001],[-.022,.033],[-.018,.0365],[.002,.0365],[.004,.0325]],38),on(c,[0,1,0],.012),n))
   const f=screen(.065,.065,true);f.position.set(...on(on(c,[0,1,0],.012),n,.0032));f.quaternion.setFromUnitVectors(V(0,0,1),V(...n));k.g.add(f);return {g:k.done(),show:f.show,away:0,low:[.3,.2],rest:[.09,-.1,-.42],hands:()=>({R:{at:on([0,0,0],d,.07),axis:d,palm:[-.25,.95,.1],r:.0102}}),move:(t,u)=>({p:[0,0,-.003*u]})}
  },
  // Pump oiler: a can with a long spout and a thumb lever.
  oiler(){
   const k=kit(),c=[.13,-.12,.17],b=(p,m)=>k.add(m,new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(max(r,.0002),y)),32).translate(...c));b([[0,-.07],[.04,-.07],[.0425,-.066],[.0425,-.01],[.039,.004],[.022,.016],[.016,.02],[.016,.032],[.012,.036],[0,.036]],'red');b([[.0428,-.052],[.0432,-.05],[.0428,-.048]],'steel')
   k.add('steel',tube([[0,0,0],[.02,-.004,.026],[.07,-.03,.09],[.12,-.07,.158],[c[0],c[1]+.034,c[2]]],.0024,{seg:8,n:30}));k.add('steel',soft([[-.005,0],[.005,0],[.006,.05],[-.006,.05]],.0025,.0008).rotateX(-1.05).translate(c[0]+.002,c[1]+.03,c[2]+.012),along(turned([[.0,.007],[.08,.0068]],14),[c[0]+.012,c[1]+.02,c[2]+.03],[.25,-1,.45]))
   const h=unit([.25,-1,.45]),drop=new T.Mesh(new T.SphereGeometry(.0024,10,8),new T.MeshStandardMaterial({color:0x7a4a10,roughness:.05,transparent:true,opacity:.85}));k.g.add(drop);return {g:k.done(),away:.03,rest:[.02,.02,-.5],hands:()=>({R:{at:on([c[0]+.012,c[1]+.02,c[2]+.03],h,.045),axis:h,palm:[-.7,0,-.7],r:.0085,close:.92}}),move:(t,u)=>{const x=t*1.7%1;drop.visible=u>.6;drop.position.set(-.002,-.004-.05*x*x,-.002);return {r:[.03*sin(t*10.7)*u,0,0]}}}
  },
  // The jack's lever, pumped with both hands.
  jack(){
   const d=unit([.12,-.1,1]),k=kit();k.add('red',along(turned([[-.02,.012],[.05,.013],[.052,.0105]],20),[0,0,0],d));k.add('chrome',along(turned([[.05,.0105],[.33,.0105]],20),[0,0,0],d));k.add('rubber',along(turned([[.29,.0106],[.292,.0145],[.5,.0145],[.506,.012],[.507,.001]],22),[0,0,0],d))
   return {g:k.done(),away:0,low:[.62,.08],rest:[-.02,-.1,-.74],hands:()=>({R:{at:on([0,0,0],d,.33),axis:d.map(x=>-x),palm:[-.6,-.8,0],r:.0148},L:{at:on([0,0,0],d,.44),axis:d.map(x=>-x),palm:[.6,-.8,0],r:.0148}}),move:(t,u)=>({r:[-(.1+.17*sin(t*4.4))*u,0,0]})}
  },
  // A shop rag under a flat hand.
  rag(){
   const g=new T.Group(),geo=new T.PlaneGeometry(.2,.17,26,22),p=geo.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),r=Math.hypot(x*.9,y*1.1);p.setXYZ(i,x*(1-.8*r)+.004*sin(y*90),y*(1-.8*r)+.004*sin(x*80),.006+.006*sin(x*70+y*20)*sin(y*60-x*24)-(r>.05?(r-.05)*-.45:0)+.004*sin(x*140)*cos(y*120))}geo.computeVertexNormals();const o=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xa83a34,roughness:.98,side:T.DoubleSide}));o.receiveShadow=true;g.add(o)
   return {g,away:0,rest:[.1,-.2,-.42],hands:()=>({R:{at:[.03,-.105,.052],fdir:[-.2,.95,-.28],palm:[-.05,-.15,-1],fingers:{f:.14,t:.16,d:.1,th:.1,tt:.12,td:.06,ad:.5}}}),move:(t,u)=>({p:[.05*sin(t*5)*u,.026*sin(t*10)*u,0]})}
  },
  // Steel rule, 300 mm, its zero at the work.
  ruler(){
   const d=unit([.42,-.9,.06]),g=new T.Group(),geo=new T.BoxGeometry(.026,.3,.001),t=canvasTex(104,1200,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,0);q.addColorStop(0,'#c9cdce');q.addColorStop(.5,'#dfe2e2');q.addColorStop(1,'#bfc4c5');c.fillStyle=q;c.fillRect(0,0,w,h);c.fillStyle='#15171a';for(let i=0;i<=300;i++){const y=i*4;c.fillRect(0,y,i%10?i%5?16:24:36,1.5);c.fillRect(w-(i%10?i%5?12:20:30),y,40,1.2)}c.font='700 25px Arial';c.textAlign='center';for(let i=1;i<30;i++)c.fillText(String(i*10),w/2,i*40+9)})
   const m=new T.MeshStandardMaterial({map:t,roughness:.3,metalness:.55}),o=new T.Mesh(geo,[mat.steel,mat.steel,mat.steel,mat.steel,m,m]);o.quaternion.setFromUnitVectors(V(0,-1,0),V(...d));o.position.set(...on([0,0,0],d,.15));o.receiveShadow=true;g.add(o)
   return {g,away:0,rest:[-.02,.02,-.42],hands:()=>({R:{at:on([.006,0,0],d,.215),fdir:up,palm:[-.82,-.3,.4],pinch:pinches.thin}}),move:(t,u)=>({p:[.002*sin(t*2)*u,.002*sin(t*1.4)*u,0]})}
  },
  // Feeler gauge: a fan of blades, one of them in the gap.
  feeler(){
   const d=unit([.4,-.34,.85]),k=kit(),place=g=>g.applyMatrix4(new T.Matrix4().makeBasis(V(...d).cross(V(0,1,0)).normalize().negate(),V(...d).cross(V(0,1,0)).cross(V(...d)).normalize().negate(),V(...d)));const blade=(w,l,a,i)=>place(soft([[-w/2,0],[w/2,0],[w/2,-l],[w*.3,-l-.003],[-w*.3,-l-.003],[-w/2,-l]],.00025,.0001).rotateX(pi/2).rotateY(a).translate(0,.0008*i,.112))
   k.add('steel',blade(.0125,.108,0,0),...[.34,.6,.84,1.05].map((a,i)=>blade(.0125,.088,-a,i+1)));k.add('chrome',place(soft([[-.0085,-.012],[.0085,-.012],[.0085,.085],[0,.092],[-.0085,.085]],.0012,.0006).rotateX(pi/2).translate(0,-.0022,.112)),place(soft([[-.0085,-.012],[.0085,-.012],[.0085,.085],[0,.092],[-.0085,.085]],.0012,.0006).rotateX(pi/2).translate(0,.0076,.112)));k.add('brass',place(cy(.0055,.0145,'y',0,.0022,.112,18)))
   return {g:k.done(),away:0,rest:[.09,-.13,-.44],hands:()=>({R:{at:on([0,0,0],d,.155),fdir:[-.6,.28,-.75],palm:[-.55,-.82,0],pinch:pinches.key}}),move:(t,u)=>({p:[.0,.0,.014*sin(t*2.4)*u]})}
  },
  // Digital caliper: jaws at the work, the display toward the eyes.
  caliper(){
   const k=kit();k.add('steel',bx(.225,.0165,.0036,.108,.0,0),soft([[-.004,.0082],[-.004,-.028],[-.0005,-.041],[.0,-.041],[.0,.0082]].map(([x,y])=>[x-.0002,y]),.0036,.0004).translate(0,0,-.0018),soft([[-.004,.0082],[-.0015,.024],[-.0002,.024],[0,.0082]],.0018,.0003).translate(0,0,.0004))
   const slide=new T.Group(),q=kit();q.add('steel',soft([[0,.0082],[0,-.041],[.0006,-.041],[.0045,-.028],[.012,-.0095],[.012,.0082]],.0038,.0004).translate(0,0,-.0019),soft([[.0002,.0082],[.0002,.024],[.0016,.024],[.005,.0082]],.0018,.0003));q.add('black',soft(round4(.074,.0335,.004),.0085,.0016).translate(.044,-.0005,.0005),cy(.0055,.012,'z',.066,-.019,.003,20));for(let i=0;i<3;i++)q.add(i?'steel':'orange',cy(.0026,.0016,'z',.022+.012*i,-.0115,.0112,14));const s=q.put(screen(.046,.0155),.04,.0045,.0109);slide.add(q.done());k.g.add(slide)
   return {g:k.done(),show:s.show,away:.004,rest:[-.05,-.07,-.36],hands:(t,u)=>({R:{at:[.07+.006*sin(t*2.6)*u,-.0125,.001],fdir:[-.42,.72,-.52],palm:[-.62,.0,.72],pinch:pinches.thin},L:{at:[-.004,-.012,.002],fdir:[.62,.56,-.55],palm:[.3,-.5,-.7],pinch:pinches.thin}}),move:(t,u)=>{slide.position.x=.012+.006*sin(t*2.6)*u;return {}}}
  },
  // Multimeter in the left hand, the red probe in the right, black on a clip.
  meter(){
   const k=kit(),m=new T.Group(),q=kit();q.add('yellow',soft(round4(.086,.172,.014),.03,.004).translate(0,0,-.02));q.add('black',soft(round4(.074,.16,.01),.006,.002).translate(0,0,.012));q.add('steel',cy(.0008,.0008,'z',0,0,0,6));q.add('black',cy(.0205,.007,'z',0,-.018,.0235,34),bx(.005,.038,.006,0,-.018,.028));q.add('white',bx(.0016,.012,.001,0,-.006,.0315))
   for(const [x,c] of [[-.024,'black'],[0,'black'],[.024,'red']])q.add(c,turned([[-.016,.004],[-.006,.0058],[0,.0066]],18).translate(x,-.0665,.026));const s=q.put(screen(.056,.03),0,.047,.0205);const f=label(.066,.056,(c,w,h)=>{c.fillStyle='#17191b';c.fillRect(0,0,w,h);c.fillStyle='#e9e7df';c.font='700 34px Arial';c.textAlign='center';['OFF','V~','V⎓','mV','Ω','⯈','A'].forEach((x,i)=>{const a=pi*.95+i/6*pi*1.1;c.fillText(x,w/2+cos(a)*w*.43,h*.56+sin(a)*h*.42)})});q.put(f,0,-.018,.0202);m.add(q.done());m.position.set(-.205,-.085,.12);m.rotation.set(-.5,.38,.08);k.g.add(m);m.updateMatrix()
   const d=unit([.38,.1,.92]),port=(x)=>V(x,-.072,.03).applyMatrix4(m.matrix).toArray();k.add('steel',along(turned([[-.002,.0003],[0,.0009],[.016,.0011]],10),[0,0,0],d));k.add('red',along(turned([[.016,.0022],[.026,.0036],[.03,.0065],[.034,.0045],[.09,.0052],[.12,.0042],[.124,.002]],18),[0,0,0],d),tube([on([0,0,0],d,.122),on([0,-.02,.0],d,.17),[.02,-.21,.2],[-.1,-.23,.19],port(.024)],.0021,{seg:7,n:46}))
   k.add('black',tube([[-.045,-.03,-.004],[-.06,-.09,.03],[-.12,-.2,.1],[-.19,-.215,.15],port(0)],.0021,{seg:7,n:40}),along(turned([[-.012,.002],[-.01,.0035],[.02,.0055],[.03,.0035]],14),[-.045,-.018,-.006],[-.3,-.8,.4]));const e=V(-.004,-.012,-.006).applyMatrix4(m.matrix).toArray(),ax=V(0,-1,0).transformDirection(m.matrix).toArray(),pl=V(.85,0,.5).transformDirection(m.matrix).toArray()
   return {g:k.done(),show:s.show,away:.002,rest:[.05,-.07,-.42],hands:()=>({R:{at:on([0,0,0],d,.052),fdir:[-.62,.3,-.72],palm:[-.5,-.86,.1],pinch:pinches.pen},L:{at:e,axis:ax,palm:pl,r:.036,slant:0,close:.96}}),move:(t,u)=>({p:[.0,.0,.0035*max(0,sin(t*3))*u]})}
  },
  // Infrared thermometer: a pistol with a red dot on the work.
  thermo(){
   const k=kit(),z=.26,dn=unit([0,-1,.3]);k.add('yellow',soft([[-.052,-.016],[.036,-.022],[.05,-.012],[.05,.018],[.036,.028],[-.04,.024],[-.055,.014]],.034,.005).translate(0,0,-.017).rotateY(-pi/2).translate(0,.0,z+.05));k.add('black',turned([[z-.012,.001],[z-.004,.009],[z-.012,.011],[z-.012,.0145],[z+.012,.0155]],26));k.add('black',along(soft(round4(.029,.04,.009),.1,.003),[0,-.012,z+.062],dn),bx(.036,.012,.05,0,-.012,z+.06));k.add('red',soft([[-.003,0],[.004,0],[.003,-.024],[-.003,-.026]],.01,.0015).translate(0,0,-.005).rotateY(pi/2).translate(0,-.022,z+.034))
   const s=k.put(screen(.03,.022),0,.008,z+.1064,0);k.add('black',soft(round4(.036,.03,.004),.002,.001).translate(0,.008,z+.1025));const dot=k.put(new T.Mesh(new T.SphereGeometry(.0028,10,8),mat.dot),0,.0,.004)
   return {g:k.done(),show:s.show,away:.0,low:[.12,.24],rest:[.12,-.05,-.72],hands:()=>({R:{at:on([0,-.012,z+.062],dn,.055),axis:dn,palm:[-.55,0,-.85],r:.019}}),move:(t,u)=>{dot.visible=u>.4;return {r:[.012*sin(t*2)*u,.016*sin(t*1.5)*u,0]}}}
  }
 }
 // Ratcheting: slow the way that turns, quick back.
 function sweep(t,l){const x=t/l%1;return x<.68?smooth(x/.68):1-smooth((x-.68)/.32)}
 const built={}
 return {has:id=>id in defs,ids:Object.keys(defs),get(id){if(!built[id]){const b=built[id]=defs[id]();b.g.visible=false;b.id=id}return built[id]},mat}
}
// Which of them a step is done with: a wipe takes a rag, a jack its lever.
export function toolFor(step,tool,type){
 if(!step)return tool==='pressure'?'pressure':tool
 const text=step.text??'';if(/^Wipe/.test(text))return 'rag'
 if(tool==='pump')return /[Jj]ack|down/.test(text)?'jack':type==='tire'?'inflate':'oiler'
 return tool??'hands'
}
