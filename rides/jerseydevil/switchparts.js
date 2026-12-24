// What the power room and its cabinets are put together from, in three.js:
// solids by the finish they have, painted labels on one picture, and the parts
// an electrician buys: wire duct, rail, breakers, contactors, fuses, drives.
// Meters, x right, y up, z out toward whoever stands in front. Needs the DOM.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const pi=Math.PI
let seed=91
export const rnd=()=>(seed=seed*16807%2147483647)/2147483647
// Heights to a normal map, both ways repeating.
export function relief(n,strength,height){
 const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=height(x,y)
 const d=new Uint8Array(n*n*4)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const a=(h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n])*strength,b=(h[(y+1)%n*n+x]-h[(y+n-1)%n*n+x])*strength,l=Math.hypot(a,b,1),i=4*(y*n+x)
  d[i]=127.5-127.5*a/l;d[i+1]=127.5-127.5*b/l;d[i+2]=127.5+127.5/l;d[i+3]=255
 }
 const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t
}
// Soft unevenness that repeats after n points, c points to a bump.
export function lumps(n,c){
 const m=Math.round(n/c),g=Array.from({length:m*m},rnd),s=t=>t*t*(3-2*t)
 return (x,y)=>{const u=x/n*m,v=y/n*m,i=Math.floor(u),j=Math.floor(v),a=s(u-i),b=s(v-j),q=(p,r)=>g[(r%m)*m+p%m];return (q(i,j)*(1-a)+q(i+1,j)*a)*(1-b)+(q(i,j+1)*(1-a)+q(i+1,j+1)*a)*b}
}
// ---- Labels: all on one picture, px dots to the millimeter.
export const text=(g,t,x,y,size,color='#111',align='center',weight='bold',max=0)=>{
 g.fillStyle=color;g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+size+'px Arial'
 while(max&&size>4&&g.measureText(t).width>max)g.font=weight+' '+(size-=.5)+'px Arial'
 g.fillText(t,x,y)
}
export function atlas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
 // Prints of about the same height share a shelf.
 const shelves=[],kept=new Map();let below=2
 return {
  material:new T.MeshStandardMaterial({map:t,roughness:.5}),
  // A flat piece fw x fh meters; the same key again is the same print.
  plane(fw,fh,px,draw,key){
   const W=Math.ceil(fw*1e3*px),H=Math.ceil(fh*1e3*px);let at=key&&kept.get(key)
   if(!at){
    let s=shelves.filter(s=>H<=s.h&&H>s.h*.62&&s.x+W+2<=w).sort((a,b)=>a.h-b.h)[0]
    if(!s){s={x:2,y:below,h:Math.ceil(H*1.06)};below+=s.h+3;if(below>h)throw Error('Label picture full: '+W+' x '+H);shelves.push(s)}
    const {x,y}=s
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,W,H);g.clip();draw(g,W,H,px);g.restore()
    at=[(x+.5)/w,(x+W-.5)/w,1-(y+H-.5)/h,1-(y+.5)/h];s.x+=W+3;if(key)kept.set(key,at);t.needsUpdate=true
   }
   const p=new T.PlaneGeometry(fw,fh),uv=p.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)?at[1]:at[0],uv.getY(i)?at[3]:at[2]);return p
  }
 }
}
// ---- The finishes. paint: powder coat with its orange peel; plain: plastics
// and rubber; metal: plated and bare; clear: polycarbonate.
export function finishes(){
 const peel=lumps(256,5),slow=lumps(256,17),skin=relief(256,1.5,(x,y)=>peel(x,y)*.7+slow(x,y))
 return {
  paint:new T.MeshStandardMaterial({vertexColors:true,roughness:.36,metalness:0,normalMap:skin,normalScale:new T.Vector2(.16,.16)}),
  plain:new T.MeshStandardMaterial({vertexColors:true,roughness:.6}),
  metal:new T.MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.85}),
  zinc:new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.6}),
  clear:new T.MeshStandardMaterial({color:0xf2f7f8,roughness:.06,transparent:true,opacity:.1,depthWrite:false})
 }
}
const once=new Map(),shape=(k,f)=>{if(!once.has(k))once.set(k,f());return once.get(k)}
// A heap of solids that ends up as one mesh to a finish under parent.
export function kit(parent,skin,sheet){
 const lists={},c=new T.Color()
 const put=(s,color,g)=>{
  g=g.index?g.toNonIndexed():g;for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k)
  const p=g.attributes.position,n=p.count,a=new Float32Array(n*3);c.set(color);for(let i=0;i<n;i++)a.set([c.r,c.g,c.b],i*3)
  if(s==='paint'){const q=g.attributes.normal,uv=new Float32Array(n*2);for(let i=0;i<n;i++){const X=Math.abs(q.getX(i)),Y=Math.abs(q.getY(i)),Z=Math.abs(q.getZ(i));uv[2*i]=(Z>=X&&Z>=Y||Y>=X?p.getX(i):p.getZ(i))/.11;uv[2*i+1]=(Y>X&&Y>Z?p.getZ(i):p.getY(i))/.11}g.setAttribute('uv',new T.BufferAttribute(uv,2))}
  else if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
  g.setAttribute('color',new T.BufferAttribute(a,3));(lists[s]??=[]).push(g);return g
 }
 const k={
  put,
  box:(s,color,x,y,z,w,h,d,r=0)=>put(s,color,(r?new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2.01,h/2.01,d/2.01)):new T.BoxGeometry(w,h,d)).translate(x,y,z)),
  cyl(s,color,axis,x,y,z,r,l,seg=16,r2=r){const g=new T.CylinderGeometry(r2,r,l,seg);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return put(s,color,g.translate(x,y,z))},
  // Round about z, [radius, height] from the back to the front.
  turn:(s,color,x,y,z,pts,seg=28)=>put(s,color,new T.LatheGeometry(pts.map(q=>new T.Vector2(...q)),seg).rotateX(pi/2).translate(x,y,z)),
  // A cable through its points, sagging into its bends.
  wire(color,pts,r,{seg=r<.003?5:8,s='plain',n=pts.length*5}={}){return put(s,color,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal'),n,r,seg,false))},
  // A stiff wire with square bends: cheap, for the many.
  lead(color,pts,r){for(let i=1;i<pts.length;i++){const a=new T.Vector3(...pts[i-1]),b=new T.Vector3(...pts[i]),l=a.distanceTo(b);if(l<1e-4)continue;put('plain',color,new T.CylinderGeometry(r,r,l+r,5,1,true).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())).translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2))}},
  face(x,y,z,w,h,px,draw,{ry=0,rx=0,key}={}){const g=sheet.plane(w,h,px,draw,key);if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);return put('print',0xffffff,g.translate(x,y,z))},
  // A label's plate of engraved black plastic, screwed on.
  tag(t,x,y,z,w,h=.05,o={}){
   k.box('plain',o.back??0x141618,x,y,z+.0008,w,h,.0016,.0007)
   k.face(x,y,z+.0018,w-.002,h-.002,2.4,(g,W,H)=>{const [bg,fg]=o.colors??['#16181a','#f3f3ee'];g.fillStyle=bg;g.fillRect(0,0,W,H);const n=[].concat(t);n.forEach((q,i)=>text(g,q,W/2,H*(i+.54)/n.length,H*(o.size??.52)/n.length,fg,'center','bold',W*.84));if(h>.03)for(const q of [.035,.965]){g.fillStyle='#8d9294';g.beginPath();g.arc(W*q,H/2,H*.07,0,2*pi);g.fill();g.fillStyle='#33383a';g.fillRect(W*q-H*.055,H/2-H*.012,H*.11,H*.024)}},{key:'tag'+t+w+h})
  },
  done({shadow=false}={}){
   const out={}
   for(const [s,list] of Object.entries(lists)){const o=new T.Mesh(mergeGeometries(list),s==='print'?sheet.material:skin[s]);o.castShadow=shadow&&s!=='clear'&&s!=='print';o.receiveShadow=s!=='clear';if(s==='clear')o.renderOrder=3;o.userData.keep=true;parent.add(o);out[s]=o;delete lists[s]}
   return out
  }
 }
 return k
}
// ---- What is screwed onto a back plate. b: the plate's front in z.
const black=0x1b1d1f,grey=0xb3b8b8
export const phases=[0x7a4a22,0xd9762b,0xe0c02a]         // brown, orange, yellow: 480 volts
// Slotted wire duct from x0 to x1 (or y0 to y1, upright) with its cover on.
export function duct(k,b,x,y,l,w,{up=false,d=.062}={}){
 const [W,H]=up?[w,l]:[l,w];k.box('plain',grey,x,y,b+d/2,W,H,d);k.box('plain',0xc2c7c6,x,y,b+d+.0015,W+.0015,H+.0015,.0045,.0012)
 const n=Math.floor(l/.02);for(let i=0;i<n;i++){const q=-l/2+(i+.5)*l/n;for(const s of [-1,1])up?k.box('plain',0x737979,x+s*(w/2+.0003),y+q,b+d*.5,.0008,.007,d*.72):k.box('plain',0x737979,x+q,y+s*(w/2+.0003),b+d*.5,.007,.0008,d*.72)}
}
export function rail(k,b,x0,x1,y){const m=(x0+x1)/2,w=x1-x0;k.box('zinc',0xc3c8ca,m,y,b+.0035,w,.027,.007);for(const s of [-1,1])k.box('zinc',0xced3d5,m,y+s*.0155,b+.0068,w,.004,.0014)}
const screws=(g,W,H,n,y,r)=>{for(let i=0;i<n;i++){const x=W*(i+.5)/n;g.fillStyle='#8c9294';g.beginPath();g.arc(x,y,r,0,2*pi);g.fill();g.fillStyle='#3a3f41';g.fillRect(x-r*.72,y-r*.14,r*1.44,r*.28)}}
// A 100-C contactor; n 1.4: a bigger frame. Returns where its yoke moves.
export function contactor(k,b,x,y,tag,n=1){
 const w=.045*n,h=.081*n,d=.08*n
 k.box('plain',black,x,y,b+d/2,w,h,d,.003);k.box('plain',0xd4d6d2,x,y,b+d+.003*n,w*.8,h*.5,.012*n,.002)
 k.face(x,y,b+d+.009*n+.0003,w*.78,h*.48,5,(g,W,H)=>{g.fillStyle='#d6d8d4';g.fillRect(0,0,W,H);text(g,'Allen-Bradley',W/2,H*.13,H*.12,'#a5161b');text(g,tag,W/2,H*.33,H*.17);g.fillStyle='#1b1d1f';g.fillRect(W*.34,H*.46,W*.32,H*.28);text(g,'100-C',W/2,H*.87,H*.12,'#333')},{key:'100C'+tag})
 for(const s of [-1,1])k.face(x,y+s*h*.38,b+d+.0004,w*.92,h*.18,3,(g,W,H)=>{g.fillStyle='#1b1d1f';g.fillRect(0,0,W,H);screws(g,W,H,3,H/2,H*.33)},{key:'3screws'})
 return [x,y-h*.02,b+d+.0095*n]
}
// A 140M motor protector with its little rotary handle.
export function protector(k,b,x,y,tag){
 k.box('plain',black,x,y,b+.04,.045,.09,.08,.003);k.box('plain',0x2b2e31,x,y,b+.083,.044,.046,.008,.002)
 k.face(x,y,b+.0873,.043,.044,5,(g,W,H)=>{g.fillStyle='#2b2e31';g.fillRect(0,0,W,H);text(g,tag,W/2,H*.12,H*.15,'#fff');text(g,'I',W*.2,H*.42,H*.15,'#fff');text(g,'O',W*.2,H*.72,H*.15,'#fff');g.fillStyle='#c9ccca';g.beginPath();g.arc(W*.8,H*.72,H*.12,0,2*pi);g.fill();g.fillStyle='#333';g.fillRect(W*.7,H*.7,W*.2,H*.04)},{key:'140M'+tag})
 k.cyl('plain',black,'z',x,y+.0005,b+.0905,.0095,.008,18);k.box('plain',0x111213,x,y+.0005,b+.0965,.0045,.0185,.006,.001)
 for(const s of [-1,1])k.face(x,y+s*.034,b+.0804,.042,.015,3,(g,W,H)=>{g.fillStyle='#1b1d1f';g.fillRect(0,0,W,H);screws(g,W,H,3,H/2,H*.33)},{key:'3screws'})
}
// Three class J fuses in their open block. big: 200 A and up.
export function fuses(k,b,x,y,tag,big=1){
 const g3=.044*big,h=.11*big,r=.0125*big
 k.box('plain',black,x,y,b+.012,g3*3,h*1.28,.024,.003)
 for(let i=0;i<3;i++){
  const X=x+(i-1)*g3;k.cyl('plain',0xe9e2cd,'y',X,y,b+.026+r,r,h*.62,18);for(const s of [-1,1]){k.cyl('metal',0xb9a06a,'y',X,y+s*h*.36,b+.026+r,r*.98,h*.16,18);k.box('metal',0xc9a35a,X,y+s*h*.5,b+.026+r*.6,r*1.1,h*.16,.004);k.cyl('metal',0xc4c8ca,'z',X,y+s*h*.55,b+.036+r*.6,r*.42,.008,6)}
  k.face(X,y,b+.0262+2*r,r*1.2,h*.42,4,(g,W,H)=>{g.fillStyle='#e9e2cd';g.fillRect(0,0,W,H);g.save();g.translate(W/2,H/2);g.rotate(-pi/2);text(g,'CLASS J  600 V',0,0,W*.42,'#a5161b');g.restore()},{key:'fuse'+big})
  if(i)k.box('plain',black,x+(i-1.5)*g3,y,b+.024+r*.9,.003,h*1.2,r*1.9)
 }
 k.face(x,y-h*.72,b+.0125,.05,.014,4,(g,W,H)=>{g.fillStyle='#fbfbf6';g.fillRect(0,0,W,H);text(g,tag,W/2,H*.54,H*.72)},{key:'ftag'+tag})
}
// Terminals side by side on their rail, the greens for ground.
export function terminals(k,b,x0,x1,y,from=1,h=.05){
 const w=x1-x0,n=Math.floor(w/.0062),m=(x0+x1)/2;rail(k,b,x0-.01,x1+.01,y);k.box('plain',0xbfc3c0,m,y,b+.026,w,h,.038)
 k.face(m,y,b+.0454,w,h,2.4,(g,W,H)=>{for(let i=0;i<n;i++){const a=i*W/n,q=W/n;g.fillStyle='#6e7476';g.fillRect(a,0,q,H);g.fillStyle=i%10===9?'#4c9a48':i%10===8?'#5a86c9':'#c4c8c5';g.fillRect(a+.6,0,q-1.2,H);screws(g,0,0,0,0,0);for(const e of [.2,.8]){g.fillStyle='#868c8e';g.beginPath();g.arc(a+q/2,H*e,q*.32,0,2*pi);g.fill();g.fillStyle='#33383a';g.fillRect(a+q*.24,H*e-.8,q*.52,1.6)}g.fillStyle='#fbfbf6';g.fillRect(a+1.2,H*.38,q-2.4,H*.24);if(!(i%5)){g.save();g.translate(a+q/2,H/2);g.rotate(-pi/2);text(g,String(from+i),0,.5,q*.62);g.restore()}}})
 return i=>x0+(i+.5)*w/n
}
export function groundBar(k,b,x,y,w,n=10){k.box('metal',0xc07a45,x,y,b+.02,w,.022,.006);for(let i=0;i<n;i++){const a=x-w/2+(i+.5)*w/n;k.cyl('metal',0xc9cdcf,'z',a,y,b+.026,.0048,.006,6);k.lead(0x2e8b3a,[[a,y,b+.029],[a,y-.03,b+.032],[a+.004,y-.07,b+.02]],.002)}for(const s of [-1,1])k.cyl('plain',0xb3372b,'z',x+s*w*.46,y,b+.009,.009,.018,10)}
// A power supply or anything else in a finned gray case with print on it.
export function module(k,b,x,y,w,h,d,lines,{color=0xc6cacb,ink='#222',px=3.2}={}){
 k.box(color===black?'plain':'zinc',color,x,y,b+d/2,w,h,d,.0015);const c=new T.Color(color).getStyle()
 k.face(x,y,b+d+.0004,w-.002,h-.002,px,(g,W,H)=>{g.fillStyle=c;g.fillRect(0,0,W,H);g.fillStyle='#24272a';g.fillRect(0,0,W,H*.13);g.fillRect(0,H*.87,W,H*.13);const n=Math.max(2,Math.round(W/22));screws(g,W,H,n,H*.065,H*.035);screws(g,W,H,n,H*.935,H*.035);lines.forEach((t,i)=>text(g,t,W/2,H*(.26+i*.12),Math.min(H*.085,W*.2),i?ink:'#a5161b','center','bold',W*.9))},{key:'mod'+lines+w})
}
// A small drive with its red digits (drawn by the ride) and its keys.
export function smallDrive(k,b,x,y,name,size=[.096,.2,.15]){
 const [w,h,d]=size;k.box('plain',0x24272a,x,y,b+d/2,w,h,d,.004);k.box('plain',0x2f3337,x,y+h*.12,b+d+.003,w*.94,h*.62,.008,.003)
 for(let i=0;i<9;i++)k.box('plain',0x101213,x+(i-4)*w*.095,y+h*.494,b+d*.5,w*.05,.004,d*.7)
 for(const s of [-1,1])k.box('metal',0x9da3a6,x+s*w*.505,y,b+d*.42,.003,h*.9,d*.7)
 k.face(x,y+h*.12,b+d+.0073,w*.9,h*.58,4.2,(g,W,H)=>{
  g.fillStyle='#30343a';g.fillRect(0,0,W,H);text(g,'Allen-Bradley',W/2,H*.065,H*.06,'#e4e6e6');g.fillStyle='#100404';g.fillRect(W*.08,H*.13,W*.84,H*.25)
  for(let i=0;i<4;i++){g.fillStyle='#565c61';g.beginPath();g.arc(W*(.2+i*.2),H*.49,H*.048,0,2*pi);g.fill();text(g,['Esc','Sel','▲','▼'][i],W*(.2+i*.2),H*.49,H*.036,'#fff')}
  g.fillStyle='#2f9e4f';g.beginPath();g.arc(W*.24,H*.64,H*.07,0,2*pi);g.fill();text(g,'I',W*.24,H*.64,H*.08,'#fff');g.fillStyle='#b3201c';g.beginPath();g.arc(W*.76,H*.64,H*.07,0,2*pi);g.fill();text(g,'O',W*.76,H*.64,H*.08,'#fff');g.fillStyle='#3d4247';g.beginPath();g.arc(W*.5,H*.64,H*.085,0,2*pi);g.fill();g.fillStyle='#8a9095';g.fillRect(W*.5-1,H*.565,2,H*.07)
  text(g,'PowerFlex 525',W/2,H*.8,H*.062,'#e4e6e6');g.fillStyle='#fbfbf6';g.fillRect(W*.12,H*.87,W*.76,H*.1);text(g,name,W/2,H*.923,H*.075,'#111','center','bold',W*.72)
 },{key:'525'+name})
 k.face(x,y-h*.34,b+d+.0004,w*.88,h*.24,3,(g,W,H)=>{g.fillStyle='#24272a';g.fillRect(0,0,W,H);text(g,'⚠ WAIT 3 MINUTES',W/2,H*.3,H*.17,'#e8a11a','center','bold',W*.9);text(g,'AFTER POWER OFF',W/2,H*.55,H*.14,'#d8dada','center','bold',W*.9);for(let i=0;i<8;i++){g.fillStyle='#0e0f10';g.fillRect(W*(.08+i*.108),H*.76,W*.07,H*.24)}},{key:'525w'})
 return [x,y+h*.12+h*.58*.245,b+d+.0078,w*.9*.8,h*.58*.21]
}
