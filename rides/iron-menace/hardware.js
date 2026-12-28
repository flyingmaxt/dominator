// The operators on Iron Menace's console, modelled in millimetres from the
// photograph of the installed desk (z up from the plate, y toward the top of
// the desk): Allen-Bradley 800T style 30 mm hardware with faceted nuts,
// mirror-chrome pierced guards, ridged lenses, tall pilot caps, a push-pull
// E-STOP with a silver head, keyed selectors with one key each (the player),
// and black palm buttons under tilted yellow hoods. The photo's camera was
// solved from the 30 mm parts; heights and diameters were fitted to it.
// Needs the DOM (canvas textures).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI,tau=2*pi
// ---- Reflections. Chrome is a mirror, so it is given what the photo's shows:
// the painted plate below it, a dark band at the horizon, the booth above
// with its bright window. The map is in the desk's own frame; `frame` turns
// world directions into it (the console in the booth is tilted).
export const frame={value:new T.Matrix3()}
function surroundings(rgb){
 const w=512,h=256,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 const g=canvas.getContext('2d'),image=g.createImageData(w,h),d=image.data
 const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const lat=(.5-(j+.5)/h)*pi,lon=((i+.5)/w-.5)*tau,x=Math.cos(lat)*Math.cos(lon),y=Math.sin(lat),z=Math.cos(lat)*Math.sin(lon)
  let c
  if(z<0){
   // The plate, bright close by and falling off toward the horizon.
   const k=.35+.75*step(-.02,-.75,z);c=rgb.map(v=>v*k)
  }else{
   const window=step(.25,.42,y)*step(.95,.8,y)*step(-.8,-.62,x)*step(.86,.68,x)
   const mullion=Math.min(1,Math.abs(x+.12)*22),side=step(.55,.75,x)*step(.3,.1,Math.abs(y+.1))
   const body=step(-.1,-.45,y)*step(.6,.3,Math.abs(x))
   let v=(92+92*step(.2,.9,z)+22*Math.sin(6*x+3*y+1)+16*Math.sin(11*y-4*x))+185*window*mullion+120*side-70*body
   v*=.22+.78*step(.02,.25,z)
   c=[v,v*1.01,v*1.04]
  }
  const o=(j*w+i)*4;d[o]=c[0];d[o+1]=c[1];d[o+2]=c[2];d[o+3]=255
 }
 g.putImageData(image,0,0)
 const t=new T.CanvasTexture(canvas);t.mapping=T.EquirectangularReflectionMapping;t.colorSpace=T.SRGBColorSpace
 return t
}
const plate={green:[12,98,78],red:[222,20,40],yellow:[238,196,24],grey:[150,154,156]}
const worlds={}
const world=k=>worlds[k]??=surroundings(plate[k])
// A standard material that reflects the surroundings of one plate.
function shiny(k,props,intensity=1.5){
 const m=new T.MeshStandardMaterial({envMap:world(k),envMapIntensity:intensity,...props})
 m.onBeforeCompile=s=>{
  s.uniforms.deskFrame=frame
  s.fragmentShader=s.fragmentShader.replace('#include <envmap_physical_pars_fragment>','uniform mat3 deskFrame;\n'+T.ShaderChunk.envmap_physical_pars_fragment.replaceAll('inverseTransformDirection(','deskFrame * inverseTransformDirection('))
 }
 return m
}
const cache=new Map()
const once=(key,make)=>{if(!cache.has(key))cache.set(key,make());return cache.get(key)}
const chrome=k=>once('chrome'+k,()=>shiny(k,{color:0xf6f7f9,metalness:1,roughness:.11},1.02))
const satin=k=>once('satin'+k,()=>shiny(k,{color:0xc6c7cb,metalness:.8,roughness:.34},1))
const black=k=>once('black'+k,()=>shiny(k,{color:0x101114,metalness:0,roughness:.36},.9))
const dark=()=>once('dark',()=>new T.MeshBasicMaterial({color:0x060607}))
const brass=k=>once('brass'+k,()=>shiny(k,{color:0xc9c9c6,metalness:1,roughness:.16},.95))
const hood=()=>once('hood',()=>shiny('green',{color:0xf4c10c,metalness:0,roughness:.42},.55))

// Lens colours: the unlit plastic, its deep edge, and the light through it.
const tint={
 green:{body:'#08520f',edge:'#021a05',lit:'#3cff58',hot:'#eaffdf'},
 red:{body:'#660a10',edge:'#2b0206',lit:'#ff3324',hot:'#ffd9c8'},
 amber:{body:'#b2350a',edge:'#5a0d02',lit:'#ff9416',hot:'#fff0b8'},
 blue:{body:'#17338f',edge:'#070f3a',lit:'#4f8dff',hot:'#e6f1ff'},
 black:{body:'#1a1b1d',edge:'#050506',lit:'#1a1b1d',hot:'#1a1b1d'},
 clear:{body:'#a5aaa9',edge:'#3d4344',lit:'#fff6dc',hot:'#ffffff'}
}
function radial(stops,n=256,extra){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=n
 const c=canvas.getContext('2d'),g=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2)
 for(const [t,color] of stops)g.addColorStop(t,color)
 c.fillStyle=g;c.fillRect(0,0,n,n);extra?.(c,n)
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 return t
}
function lensPair(k,color,filament){
 return once('lens'+k+color+!!filament,()=>{
  const c=tint[color],base=radial([[0,c.body],[.55,c.body],[1,c.edge]])
  // Lit: the lamp's glow behind the prisms; the pilot shows its filament.
  const glow=radial([[0,c.hot],[.22,c.lit],[.75,c.lit],[1,c.edge]],256,filament?(g,n)=>{
   g.translate(n/2,n/2);g.rotate(-.5);g.globalCompositeOperation='lighter'
   for(const [a,b] of [[.05,.3],[.16,.12]]){const s=g.createRadialGradient(0,0,0,0,0,1);s.addColorStop(0,'#ffffff');s.addColorStop(1,'#ffffff00');g.save();g.scale(n*a,n*b);g.fillStyle=s;g.beginPath();g.arc(0,0,1,0,tau);g.fill();g.restore()}
  }:null)
  const props={map:base,metalness:0,roughness:.24}
  return [shiny(k,props,.32),shiny(k,{...props,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:1.05},.25)]
 })
}
// The wide clear mushroom of the attendants' ENABLE (the player's photograph
// of an 800T one): behind its plastic the dark ribs and boss of the head, with
// light caught between them; lit, the lamp fills it from the middle.
const headR=28.5
const mushPair=k=>once('mush57'+k,()=>{
 // The boss reaches three quarters of the way out; four broad ribs cross it,
 // and light gathers in the panes beside them.
 const inside=(g,n,lit)=>{
  const c=n/2;g.translate(c,c);g.filter='blur('+n/130+'px)'
  const ring=(r0,r1,a0,a1,style)=>{g.fillStyle=style;g.beginPath();g.arc(0,0,c*r1,a0,a1);g.arc(0,0,c*r0,a1,a0,true);g.fill()}
  for(let i=0;i<4;i++){
   const a=.35+i*tau/4+(i%2)*.16,m=tau/4
   ring(.5,.76,a+.16,a+m*.55,lit?'#a6ffb0a0':i%2?'#1c8f5a80':'#2bb87698')
   ring(.5,.77,a-.15,a+.15,lit?'#0b7a2cc0':'#041d13e0')
   ring(.66,.75,a+.17,a+.34,lit?'#f2fff0c0':'#7dffc4c0');ring(.8,.84,a+.1,a+.42,lit?'#c8ffd0a0':'#3fd08e90')
  }
  g.lineWidth=n*.012;g.strokeStyle=lit?'#0b7a2c90':'#042417c0';g.beginPath();g.arc(0,0,c*.77,0,tau);g.stroke()
 }
 const map=radial([[0,'#0a3a22'],[.5,'#07301e'],[.56,'#0a4a2e'],[.76,'#0b5133'],[.8,'#0d6340'],[.94,'#0b5535'],[1,'#063322']],384,(g,n)=>inside(g,n,false))
 const glow=radial([[0,'#eaffdf'],[.3,'#8dff9c'],[.5,'#46ee62'],[.78,'#1cc443'],[1,'#0a7a28']],384,(g,n)=>inside(g,n,true))
 const p={metalness:0,roughness:.3,map}
 return [shiny(k,p,.22),shiny(k,{...p,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:.95},.2)]
})
// Its middle lens: fine rings moulded into the inner part.
const eyePair=k=>once('eye57'+k,()=>{
 const rings=lit=>(g,n)=>{const c=n/2;g.lineWidth=n*.008;for(let r=.06;r<.6;r+=.055){g.strokeStyle=lit?'#f4fff0a0':'#3f9a6cb0';g.beginPath();g.arc(c,c,c*r,0,tau);g.stroke();g.strokeStyle=lit?'#1fae3c80':'#03150cc0';g.beginPath();g.arc(c,c,c*(r+.027),0,tau);g.stroke()}}
 const map=radial([[0,'#155c3a'],[.58,'#0f4a2d'],[.66,'#0a3320'],[.94,'#0a3320'],[1,'#041a10']],256,rings(false))
 const glow=radial([[0,'#ffffff'],[.3,'#c9ffc4'],[.62,'#4dff66'],[.9,'#22c846'],[1,'#0a6a24']],256,rings(true))
 const p={metalness:0,roughness:.16,map}
 return [shiny(k,p,.55),shiny(k,{...p,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:1.05},.35)]
})
const clearHead=(k,lit)=>once('clear57'+k+lit,()=>shiny(k,{color:lit?0x2fd45a:0x07593a,...lit?{emissive:0x1fd048,emissiveIntensity:.3}:{},metalness:0,roughness:.07,transparent:true,opacity:lit?.34:.42,depthWrite:false},1.05))
// Hydra's green mushroom (the player's photograph of one): a smooth domed
// mushroom of clear green plastic, 40 mm across, on a satin bell. Behind the
// plastic the head's middle shows as dark rings.
const domeR=20
const domePair=k=>once('dome'+k,()=>{
 const rings=lit=>(g,n)=>{const c=n/2,ring=(r,w,s)=>{g.lineWidth=w*n;g.strokeStyle=s;g.beginPath();g.arc(c,c,c*r,0,tau);g.stroke()}
  ring(.6,.02,lit?'#c9ffc8':'#6fb576');ring(.565,.014,lit?'#1b9a35':'#0c2a12');ring(.46,.016,lit?'#d8ffd6':'#4d8a53');ring(.43,.012,lit?'#1b9a35':'#081c0c')}
 const map=radial([[0,'#0f2a14'],[.4,'#123217'],[.44,'#17401d'],[.58,'#1c5325'],[.63,'#23712f'],[.86,'#2a8238'],[1,'#1a5c26']],384,rings(false))
 const glow=radial([[0,'#f2ffe9'],[.35,'#a9ffac'],[.6,'#56f06b'],[.85,'#25cf49'],[1,'#0e8a2c']],384,rings(true))
 const p={metalness:0,roughness:.35,map}
 return [shiny(k,p,.2),shiny(k,{...p,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:1},.2)]
})
const domeShell=(k,lit)=>once('domeShell'+k+lit,()=>shiny(k,{color:lit?0x35e05c:0x1c7a30,...lit?{emissive:0x1fd048,emissiveIntensity:.3}:{},metalness:0,roughness:.05,transparent:true,opacity:lit?.36:.46,depthWrite:false},1.15))
// The flush cap's face and the coloured shine inside a guard.
const inner=(k,color)=>once('inner'+k+color,()=>shiny(k,{color:new T.Color(tint[color].body).lerp(new T.Color(0x8d9296),.45),metalness:.85,roughness:.3},.8))
const shell=(k,color)=>once('shell'+k+color,()=>shiny(k,{color:tint[color].body,metalness:0,roughness:.05,transparent:true,opacity:.42,depthWrite:false},.9))
const shellLit=(k,color)=>once('shellLit'+k+color,()=>shiny(k,{color:tint[color].body,emissive:tint[color].lit,emissiveIntensity:.4,metalness:0,roughness:.05,transparent:true,opacity:.42,depthWrite:false},.9))

// ---- Geometry, z up.
const lathe=(pts,seg=64)=>new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),seg).rotateX(pi/2)
const box=(w,h,d,r=1)=>new RoundedBoxGeometry(w,h,d,3,r)
const put=(g,x=0,y=0,z=0)=>g.translate(x,y,z)
// The locking nut: eight flats with chamfered corners, on a thin washer.
function nut(){
 const flats=18.9,s=new T.Shape()
 for(let i=0;i<8;i++){const a=(i+.5)*pi/4,r=flats/Math.cos(pi/8);s[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}
 s.closePath()
 const hole=new T.Path();hole.absarc(0,0,15.2,0,tau,true);s.holes.push(hole)
 return put(new T.ExtrudeGeometry(s,{depth:3.6,bevelEnabled:true,bevelThickness:.9,bevelSize:.9,bevelOffset:-.9,bevelSegments:3,curveSegments:40}),0,0,1.7)
}
// The round satin bushing under the wide mushroom, a hexagon at its foot.
function hexFoot(){
 const flats=18.4,s=new T.Shape();for(let i=0;i<6;i++){const a=(i+.2)*pi/3,r=flats/Math.cos(pi/6);s[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}
 s.closePath()
 return put(new T.ExtrudeGeometry(s,{depth:5.4,bevelEnabled:true,bevelThickness:1,bevelSize:1.3,bevelOffset:-1.3,bevelSegments:2}),0,0,5.2)
}
// The attendant panels' STATION STOP and E-STOP (the player's photograph of
// one): a thick black rubber ring and a plain steel hexagon.
function hexNut(){
 const flats=19.4,s=new T.Shape();for(let i=0;i<6;i++){const a=(i+.35)*pi/3,r=flats/Math.cos(pi/6);s[i?'lineTo':'moveTo'](r*Math.cos(a),r*Math.sin(a))}
 s.closePath()
 const hole=new T.Path();hole.absarc(0,0,14.8,0,tau,true);s.holes.push(hole)
 return put(new T.ExtrudeGeometry(s,{depth:4.4,bevelEnabled:true,bevelThickness:1.1,bevelSize:1.5,bevelOffset:-1.5,bevelSegments:3,curveSegments:40}),0,0,5.4)
}
// The rounded bezel above the nut.
const collar=(top=9.6)=>lathe([[17.4,6],[17.6,6.8],[17.6,top-1.4],[17,top-.4],[16,top],[13,top]])
// The extended guard: a chrome tube with six finger ports and a rolled lip.
function guardTube(){
 const R=15.7,wall=1.25,w=tau*R/6,z0=8,z1=36.2,s=new T.Shape()
 s.moveTo(0,z0)
 for(let i=1;i<=10;i++)s.lineTo(i*w/10,z0)
 for(let i=10;i>=0;i--)s.lineTo(i*w/10,z1)
 s.closePath()
 const port=new T.Path();port.absellipse(w/2,21.5,4.7,4.3,0,tau,true);s.holes.push(port)
 const g=new T.ExtrudeGeometry(s,{depth:wall,curveSegments:20,bevelEnabled:false})
 const p=g.attributes.position,n=g.attributes.normal,sides=[[[],[]],[[],[]]]
 for(let j=0;j<6;j++)for(let i=0;i<p.count;i+=3){
  // Skip the seams between the six panels.
  if([0,1,2].every(k=>Math.abs(n.getX(i+k))>.999&&(p.getX(i+k)<.001||p.getX(i+k)>w-.001)))continue
  const [pos,nor]=sides[n.getZ(i)<-.9?1:0]
  for(let k=0;k<3;k++){
   const a=p.getX(i+k)/R+j*pi/3,r=R+p.getZ(i+k),sn=Math.sin(a),cs=Math.cos(a)
   pos.push(r*sn,-r*cs,p.getY(i+k))
   nor.push(n.getX(i+k)*cs+n.getZ(i+k)*sn,n.getX(i+k)*sn-n.getZ(i+k)*cs,n.getY(i+k))
  }
 }
 const [outside,inside]=sides.map(([pos,nor])=>{const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('normal',new T.Float32BufferAttribute(nor,3));return b})
 return {outside,inside,lip:lathe([[15.5,35.6],[15.4,36.9],[16,37.7],[16.9,37.8],[17.5,37],[17.4,36],[16.9,35.5]])}
}
// A ridged lens face: moulded concentric prisms. Its texture is planar.
function ridged(r,z,ridge=.9,amp=.17){
 const pts=[];for(let x=r;x>0;x-=ridge/4)pts.push([x,z+amp*Math.sin(x/ridge*tau)*Math.min(1,(r-x)/ridge)+.6*(1-(x/r)**2)])
 pts.push([0,z+.6]);return planar(lathe(pts,56),r)
}
function planar(g,r){
 const p=g.attributes.position,uv=g.attributes.uv
 for(let i=0;i<p.count;i++)uv.setXY(i,.5+p.getX(i)/r/2,.5+p.getY(i)/r/2)
 return g
}
// A flat steel key: rounded six-sided bow with its hole, shoulder and cut blade.
export function keyShape(){
 const s=new T.Shape(),r=12.5
 s.moveTo(3.6,-10.5)
 for(const [x,y] of [[10.4,-6.5],[r,0],[9.4,8.4],[4.6,r],[-4.6,r],[-9.4,8.4],[-r,0],[-10.4,-6.5],[-3.6,-10.5]])s.lineTo(x,y)
 for(const [x,y] of [[-3.6,-34],[-1.6,-37],[1,-37],[2.6,-34.5],[1.7,-32],[2.9,-29.5],[1.9,-27],[3,-24.5],[2,-22],[3.2,-19.5],[3.6,-17]])s.lineTo(x,y)
 s.closePath()
 const hole=new T.Path();hole.absellipse(0,6.2,2.7,2.2,0,tau,true);s.holes.push(hole)
 return put(new T.ExtrudeGeometry(s,{depth:1.3,bevelEnabled:true,bevelSize:.45,bevelThickness:.35,bevelSegments:2,curveSegments:14}),0,0,-.65)
}
// The colored vinyl cover round its bow that tells one key from another: the
// same key with the same cover lies on the desk or stands in its switch.
export const keyTint={mode:0xc4222b,bypass:0xe3b41c,panelPower:0x2456a6,transferKey:0x2f7d3a,trainBypass:0x7a3f9a}
export function keyCover(){
 const s=new T.Shape(),r=14
 s.moveTo(4.6,-9.6);for(const [x,y] of [[11.6,-7.2],[r,0],[10.6,9.4],[5.2,r],[-5.2,r],[-10.6,9.4],[-r,0],[-11.6,-7.2],[-4.6,-9.6]])s.lineTo(x,y)
 const hole=new T.Path();hole.absellipse(0,3.4,7.4,6.6,0,tau,true);s.holes.push(hole)
 return put(new T.ExtrudeGeometry(s,{depth:2.2,bevelEnabled:true,bevelSize:.6,bevelThickness:.6,bevelOffset:-.3,bevelSegments:2,curveSegments:16}),0,0,-1.1)
}
// The hood: a flat strap bent up over the button, its feet at the front and
// its crown set back, open toward the operator.
export const hoodSize={foot:54,wide:74,height:66,front:-24,back:22,depth:30}
function strap(){
 const {foot,wide,height,front,back:lean,depth}=hoodSize,path=[],thick=3.4
 // Right half from the foot to the middle of the crown, then mirrored.
 const half=[[foot,0],[foot+4,10],[wide-7.5,28],[wide-1.4,41]]
 for(let i=0;i<=10;i++){const a=i/10*pi/2,r=17.5;half.push([wide-r+r*Math.cos(a),height-1.5-r+r*Math.sin(a)])}
 half.push([wide-32,height-.6],[wide-50,height],[0,height+.3])
 const curve=new T.CatmullRomCurve3([...half,...half.slice(0,-1).reverse().map(([x,h])=>[-x,h])].map(([x,h])=>new T.Vector3(x,0,h)),false,'centripetal')
 const N=96
 for(let i=0;i<=N;i++){const p=curve.getPointAt(i/N),t=curve.getTangentAt(i/N);path.push([p.x,p.z,t.z,-t.x])}
 // Section: across the strap (u) and through it (n), round-edged.
 const sec=[],r=thick/2
 for(let i=0;i<=8;i++){const a=-pi/2+i/8*pi;sec.push([depth/2-r+r*Math.cos(a),r*Math.sin(a)])}
 for(let i=0;i<=8;i++){const a=pi/2+i/8*pi;sec.push([-depth/2+r+r*Math.cos(a),r*Math.sin(a)])}
 const M=sec.length,pos=[],idx=[]
 for(const [x,h,nx,nh] of path)for(const [u,n] of sec)pos.push(x+nx*n,front+depth/2+lean*h/height+u,h+nh*n)
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;idx.push(a,b,a+M,b,b+M,a+M)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
 return g
}
// The button under it: a black block about 60 mm wide and 39 mm tall (both
// measured; its depth is hidden by the hood), its top crowned.
function palm(){
 const g=new RoundedBoxGeometry(61,50,36,6,6),p=g.attributes.position
 for(let i=0;i<p.count;i++)if(p.getZ(i)>0)p.setZ(i,p.getZ(i)-3*(p.getX(i)/30.5)**2)
 g.computeVertexNormals();return put(g,0,1.4,21.4)
}

// ---- Assembly. Fixed parts are merged by material over the whole desk;
// each moving head is its own group.
export function hardwareSet(root){
 const fixed=new Map()
 const plain=g=>{const o=g.index?g.toNonIndexed():g;for(const k of Object.keys(o.attributes))if(!['position','normal','uv'].includes(k))o.deleteAttribute(k);if(!o.attributes.uv)o.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(o.attributes.position.count*2),2));return o}
 const shapes=new Map(),shape=(k,make)=>{if(!shapes.has(k))shapes.set(k,make());return shapes.get(k)}
 function add(c,x,y,k){
  const still=(m,g)=>{if(!fixed.has(m))fixed.set(m,[]);fixed.get(m).push(plain(g.clone()).translate(x,y,0))}
  const head=new T.Group();head.position.set(x,y,0);root.add(head);head.userData.control=c;head.userData.keep=true
  const part=(m,g)=>{const o=new T.Mesh(g,m);head.add(o);return o}
  const op={head,travel:0,lamps:[]}
  const lamp=(mesh,off,on)=>op.lamps.push({mesh,off,on})
  if(c.kind==='guard'){
   still(hood(),shape('strap',strap))
   still(hood(),shape('foot',()=>put(box(2*hoodSize.foot-1,48,4,1.4),0,.4,2)))
   part(once('palm',()=>shiny('green',{color:0x141416,metalness:0,roughness:.42},.75)),shape('palm',palm))
   op.travel=-2;return op
  }
  // The attendants' ENABLE, part by part from the panel up as in the photograph.
  if(c.kind==='wide'){
   still(once('rubber',()=>new T.MeshStandardMaterial({color:0x15171b,roughness:.62})),shape('wideGasket',()=>lathe([[23.6,0],[23.8,1.4],[23.2,2.9],[21.6,3.3],[16,3.3]])))
   still(satin(k),shape('wideWasher',()=>lathe([[21.4,3.2],[21.4,4.2],[16,4.2]])));still(satin(k),shape('hexFoot',hexFoot))
   still(satin(k),shape('wideBush',()=>lathe([[17.6,11],[17.6,19.6],[17.1,20.8],[16.2,21.4],[14.6,21.5],[14.4,18]])))
   part(black(k),shape('wideStem',()=>lathe([[14,9],[14,24.6],[15.6,25.6],[15.6,27.2]])))
   const [off,on]=mushPair(k),[eyeOff,eyeOn]=eyePair(k),plain=clearHead(k,false),lit=clearHead(k,true)
   lamp(part(off,shape('wideInside',()=>planar(mergeGeometries([lathe([[12,26.6],[24.6,26.8],[27.2,28],[27.6,28.8]]),lathe([[27.6,28.8],[22,30.2],[13,31.8],[0,31.8]])]),headR))),off,on)
   lamp(part(eyeOff,shape('wideEye',()=>planar(lathe([[14.7,31],[14.7,36.2],[14.4,36.8],[13.6,37.1],[8.6,37.2],[0,37.4]],72),14.7))),eyeOff,eyeOn)
   lamp(part(plain,shape('wideHead',()=>lathe([[13,26],[25.6,26.1],[27.6,26.7],[28.4,28],[headR,29.2],[28.2,30.3],[27.2,31],[24,31.9],[20,32.9],[16.6,33.7],[14.8,34]],88))),plain,lit)
   op.travel=-6;return op
  }
// jumbo: the same head at the 57 mm of Hydra's ADVANCE & DISPATCH.
  if(c.kind==='dome'){
   const w=c.jumbo?headR/domeR:1,e=c.jumbo?1.25:1,n=c.jumbo?'Jumbo':'',at=(pts,seg)=>lathe(pts.map(([r,h])=>[r*w,h*e]),seg)
   still(once('rubber',()=>new T.MeshStandardMaterial({color:0x15171b,roughness:.62})),shape('domeSeal'+n,()=>at([[15.6,0],[15.7,1],[15,1.8],[12,2]])))
   still(satin(k),shape('domeBell'+n,()=>at([[14.9,1.2],[15,3],[14.6,9],[14.1,14],[13.4,16.4],[12.2,17]])))
   part(once('domeStem',()=>shiny(k,{color:0x0d2a14,metalness:0,roughness:.4},.4)),shape('domeStem'+n,()=>at([[11.6,9],[11.8,17],[13.6,20]])))
   const [off,on]=domePair(k),plain=domeShell(k,false),lit=domeShell(k,true)
   lamp(part(off,shape('domeInside'+n,()=>planar(at([[13.4,19.6],[17.6,21.4],[18.3,22.8],[17.6,23.8],[12,24.8],[0,25.6]],72),18.3*w))),off,on)
   lamp(part(plain,shape('domeHead'+n,()=>at([[12.4,17],[14.4,18.4],[17.6,20.2],[19.5,21.6],[domeR,23],[19.8,24.3],[18.6,25.4],[15,26.7],[10,27.7],[5,28.2],[0,28.4]],96))),plain,lit)
   op.travel=-5;return op
  }
  if(c.hex){
   still(once('rubber',()=>new T.MeshStandardMaterial({color:0x15171b,roughness:.62})),shape('ring22',()=>lathe([[21.8,0],[22.2,1],[22.2,3.4],[21.5,4.3],[15,4.4]])))
   still(satin(k),shape('hexNut',hexNut))
  }else{
   still(dark(),shape('gasket',()=>lathe([[19.6,0],[19.6,1.2],[15,1.6]])))
   still(chrome(k),shape('nut',nut))
  }
  if(c.kind==='pb'){
   const tube=shape('tube',guardTube)
   // long: the longer guard of Jersey Devil Coaster's panel.
   const tall=g=>c.long?g.clone().translate(0,0,-8).scale(1,1,c.long).translate(0,0,8):g
   still(chrome(k),shape('collar',()=>collar()))
   still(chrome(k),tall(tube.outside));still(chrome(k),tall(tube.lip));still(inner(k,c.color),tall(tube.inside));if(c.long)head.scale.z=c.long
   part(black(k),shape('stem',()=>lathe([[14.6,9],[14.6,24.6],[14.1,25.6],[13,26]])))
   const [off,on]=lensPair(k,c.color),face=part(off,shape('lens',()=>ridged(13.1,25.6)));lamp(face,off,on)
   op.travel=-5;return op
  }
  if(c.kind==='flush'){
   still(chrome(k),shape('flushRing',()=>lathe([[17.4,6],[17.6,7],[17.6,11],[16.9,12.4],[15.6,12.9],[14.6,12.5],[14.4,8]])))
   part(black(k),shape('flushCap',()=>mergeGeometries([lathe([[14.1,8],[14.1,11.6],[13.6,12.3],[12.8,12.5]]),ridged(12.8,12.4,1.9,.13)])))
   op.travel=-3.5;return op
  }
  if(c.kind==='pilot'){
   still(chrome(k),shape('pilotRing',()=>lathe([[17.4,6],[17.6,7],[17.4,9.4],[16.4,10.6],[14.9,10.8]])))
   // A ridged core inside a tall clear coloured cap.
   const [off,on]=lensPair(k,c.color,true)
   lamp(part(off,shape('pilotCore',()=>ridged(12.6,28.2,1.5,.3))),off,on)
   lamp(part(off,shape('pilotSkirt',()=>planar(lathe([[14.6,9],[14.5,24],[12.6,28.2]]),21))),off,on)
   lamp(part(shell(k,c.color),shape('pilotCap',()=>lathe([[15.8,9.5],[15.7,25],[15.3,28.6],[14.1,30.9],[12,32],[0,32.4]]))),shell(k,c.color),shellLit(k,c.color))
   return op
  }
  // A big ribbed dome (Kingda Ka's pilots): a ring of upright ribs round the
  // lamp, a smooth cap over it.
  if(c.kind==='ribbed'){
   still(chrome(k),shape('pilotRing',()=>lathe([[17.4,6],[17.6,7],[17.4,9.4],[16.4,10.6],[14.9,10.8]])))
   const [off,on]=lensPair(k,c.color,true),ribs=(g,a)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const z=p.getZ(i),w=Math.max(0,Math.min(1,(z-10)/2,(29.5-z)/4));if(!w)continue;const t=Math.atan2(p.getY(i),p.getX(i)),r=Math.hypot(p.getX(i),p.getY(i)),q=r+a*w*Math.cos(t*30);p.setX(i,Math.cos(t)*q);p.setY(i,Math.sin(t)*q)}g.computeVertexNormals();return g}
   lamp(part(off,shape('ribCore',()=>planar(lathe([[14.4,9],[14.4,23],[12.6,27.4],[8,30],[0,30.8]]),16))),off,on)
   lamp(part(shell(k,c.color),shape('ribCap',()=>ribs(lathe([[17.6,9.4],[18.6,11],[18.5,18],[18.1,24],[17,28],[14.6,31.4],[10.6,33.8],[5.6,35],[0,35.4]],180),.55))),shell(k,c.color),shellLit(k,c.color))
   return op
  }
  // A lit selector: a lever of clear green plastic on a dished lens, inside a
  // low chrome guard (El Toro's STATION ENTRANCE GATES).
  if(c.kind==='glow'){
   still(chrome(k),shape('collar',()=>collar()));still(chrome(k),shape('glowRing',()=>lathe([[17.3,9],[17.6,10],[17.6,19],[17.2,20.4],[16.2,20.8],[15.4,20.2],[15.2,9.5]])))
   const [off,on]=lensPair(k,c.color)
   lamp(part(off,shape('glowDish',()=>ridged(14.6,15.5,1.6,.24))),off,on)
   lamp(part(shell(k,c.color),shape('glowLever',()=>put(box(9.5,29,14,3),0,0,24))),shell(k,c.color),shellLit(k,c.color))
   lamp(part(off,shape('glowCore',()=>planar(put(box(4.5,25,9,1.4),0,0,23),15))),off,on)
   part(once('pointer',()=>new T.MeshStandardMaterial({color:0xf2f2ee,roughness:.5})),shape('glowLine',()=>put(box(1.8,10,.6,.2),0,8.5,31)))
   op.sel=true;return op
  }
  // A black two-position selector: a knurled skirt, a lever knob, a white line.
  if(c.kind==='sel'){
   still(chrome(k),shape('collar',()=>collar()))
   part(black(k),shape('knobSkirt',()=>lathe([[14.8,9],[14.8,15],[13.8,16.4],[0,16.6]])))
   part(black(k),shape('knobLever',()=>put(box(11.5,31,17,2.6),0,1.5,23)))
   part(once('pointer',()=>new T.MeshStandardMaterial({color:0xf2f2ee,roughness:.5})),shape('knobLine',()=>put(box(2.2,13,.8,.3),0,9.4,31.6)))
   op.sel=true;return op
  }
  // An illuminated push-pull mushroom of clear red plastic, 44 mm across, its
  // lens standing up in the middle (Jersey Devil Coaster's stops).
  if(c.kind==='ruby'){
   still(chrome(k),shape('collar',()=>collar()));still(satin(k),shape('rubyBush',()=>lathe([[15.4,9],[15.2,15],[14.4,16.2],[12,16.4]])))
   part(satin(k),shape('rubyStem',()=>lathe([[11.4,9],[11.6,21],[12.6,23]])))
   const [off,on]=lensPair(k,'red'),ringed=c.ring?once('rubyRing'+c.ring,()=>shiny(k,{color:0xffffff,metalness:0,roughness:.3,map:radial([[0,'#4a070c'],[.5,'#5d0a10'],[.62,'#8a0f18'],[1,'#6a0b12']],512,(g,n)=>{g.translate(n/2,n/2);g.fillStyle='#e8c9c6';g.font='bold '+n*.085+'px Arial';g.textAlign='center';g.textBaseline='middle';const t=(c.ring+' ').repeat(4);for(let i=0;i<t.length;i++){g.save();g.rotate(i/t.length*tau);g.fillText(t[i],0,-n*.37);g.restore()}})},.4)):off
   lamp(part(ringed,shape('rubyBody',()=>planar(lathe([[11,22],[17.5,24],[20.2,26.6],[20.4,28.6],[19.4,30],[15,31.4],[12.4,31.8]],64),20.4))),ringed,on)
   lamp(part(off,shape('rubyEye',()=>ridged(12.2,36.4,1.7,.2))),off,on)
   lamp(part(shell(k,'red'),shape('rubyShell',()=>lathe([[11.6,20.6],[17.6,22.4],[21,24.6],[22.2,27.4],[22,30],[20.4,32],[16.6,33.8],[13.8,35.4],[13.2,37.4],[12.4,38.6],[0,39.2]],72))),shell(k,'red'),shellLit(k,'red'))
   op.travel=-7;return op
  }
  // A plain red push-pull mushroom over a bright ring (Hydra's field panels).
  if(c.kind==='mush'&&c.red){
   still(satin(k),shape('redRing',()=>lathe([[21.5,0],[21.8,2],[21.4,9],[20.4,11],[17,11.4],[14,11.2]])))
   part(once('redHead',()=>new T.MeshPhysicalMaterial({color:0x9c1218,roughness:.32,metalness:0,clearcoat:.5,clearcoatRoughness:.3})),shape('redHead',()=>lathe([[13,9],[13.4,18],[16.4,20.6],[20.4,22],[21.2,24],[21.2,31],[20.2,33.4],[17,35],[10,36.2],[0,36.6]])))
   op.travel=-7;return op
  }
  if(c.kind==='mush'){
   still(c.hex?satin(k):chrome(k),c.hex?shape('hexCollar',()=>lathe([[16.6,10],[16.6,13.4],[15.8,14.4],[12,14.6]])):shape('collar',()=>collar()))
   still(chrome(k),shape('estopBush',()=>lathe([[15.4,9],[15.2,12.5],[14.4,13.6],[12,13.8]])))
   part(once('neck',()=>shiny(k,{color:0x6c0d0a,metalness:0,roughness:.14,emissive:0x2a0402,emissiveIntensity:.25},.8)),shape('neck',()=>lathe([[12.2,6],[12.4,24],[13.4,28],[14.5,29.5]])))
   // The aluminum head, a thick disk with round shoulders and a broad face
   // rising a little to the lens, which sits just below it: dark red, with
   // fine rings (the player's photograph).
   part(satin(k),shape('estopHead',()=>lathe([[13,28.2],[17.8,28.4],[19.7,29.3],[20.7,31.2],[20.8,33.4],[20.2,35.3],[18.8,36.8],[16.8,37.7],[13.6,38.6],[10.6,39.2],[9.9,39],[9.6,38.2]])))
   part(once('estopLens'+k,()=>shiny(k,{color:0xa8a0a0,metalness:0,roughness:.2,map:radial([[0,'#d8343c'],[.1,'#8c1019'],[.34,'#8a0f18'],[.7,'#5c0a10'],[1,'#30060a']],256,(g,n)=>{const c=n/2;for(let r=.1;r<.95;r+=.135){g.lineWidth=n*.013;g.strokeStyle='#e0525ab0';g.beginPath();g.arc(c,c,c*r,0,tau);g.stroke();g.strokeStyle='#26030890';g.beginPath();g.arc(c,c,c*(r+.045),0,tau);g.stroke()}})},.5)),shape('estopLens',()=>ridged(9.8,38.1,1.35,.14)))
   // A pale shroud round the head, open at the sides (the transfer panel).
   if(c.shroud)still(once('shroud',()=>new T.MeshStandardMaterial({color:0xdcd9cf,roughness:.5,metalness:.1})),shape('shroud',()=>{const ring=(a,l)=>new T.LatheGeometry([[24,2],[24,33],[25,34.5],[27,34.5],[28,33],[28,2]].map(([r,h])=>new T.Vector2(r,h)),24,a,l).rotateX(pi/2).toNonIndexed();return mergeGeometries([ring(.45,pi-.9),ring(pi+.45,pi-.9),lathe([[28,0],[28,5],[24,5],[21,3]]).toNonIndexed()])}))
   op.travel=-7;return op
  }
  // Keyed selector: a stepped cylinder and its one key standing in it, which
  // turns with it and comes out.
  still(chrome(k),shape('keyBody',()=>lathe([[17.4,6],[17.6,7],[17.4,9],[16,9.6],[16,12],[15.4,12.8],[14.4,13],[14.4,16.4],[13.6,17.4],[10.6,17.6],[10.4,16.8]])))
  // tall: a longer satin barrel, as on Jersey Devil Coaster's panel.
  if(c.tall){still(satin(k),shape('keyBarrel',()=>lathe([[14.2,12],[14.2,29],[13.4,30.4],[10.6,30.8],[10.4,29.6]])));head.position.z=13.2}
  part(satin(k),shape('plug',()=>lathe([[10.3,12],[10.3,17],[9.6,17.4],[0,17.4]])))
  part(dark(),shape('slot',()=>put(new T.BoxGeometry(2.4,13,.3),0,0,17.5)))
  part(once('pointer',()=>new T.MeshStandardMaterial({color:0xf2f2ee,roughness:.5})),shape('index',()=>put(box(1.8,4.6,.5,.2),0,12.2,17.7)))
  // Blade down in the plug: the bow stands up, edge-on from above.
  const stand=g=>g.rotateX(pi/2).rotateZ(pi/2).translate(0,0,30)
  op.key=[part(c.tall?satin(k):brass(k),shape('keyIn',()=>stand(keyShape()))),...c.tall?[]:[part(once('keyCover'+c.id,()=>new T.MeshStandardMaterial({color:keyTint[c.id]??0x222426,roughness:.5})),shape('keyCoverIn',()=>stand(keyCover())))]]
  op.sel=true;return op
 }
 function finish(){
  for(const [m,list] of fixed){const o=new T.Mesh(mergeGeometries(list),m);o.userData.fixed=true;root.add(o)}
  fixed.clear()
 }
 return {add,finish}
}
export function light(op,on){for(const l of op.lamps)l.mesh.material=on?l.on:l.off}
