// The paints Superman's steel, walkways and station share, in three.js, and
// the shapes the track is made of; what runs along it comes from
// engine/along.js. Colors are read off the player's two videos in the sun.
import * as T from 'three'
import {along} from '../../engine/along.js'
import {frame} from './track.js'

const pi=Math.PI
// Fitted to some 9,900 returns of the laser scan: the rails 1.3 m apart, the
// box spine above them, as along the course (track.js, spineUp: how much higher
// it stands elsewhere). All up from the middle between the rails. The rails'
// thickness: against the wheels in the off-ride video.
export const gauge=.65,railR=.085
export const spine={w:.31,lo:.185,hi:.735}
export function steel(st){
 const {M,canvasTex,diamond,link,weather,rnd}=st
 const paint=(color,o={},w={})=>weather(new T.MeshStandardMaterial({color,roughness:.4,metalness:.12,...o}),{scale:.6,amount:.05,streak:.12,rough:.1,grime:[.36,.22,.2],seed:7,...w})
 const redM=paint(0xcf1f28),redS=M(0xcf1f28,.42,.12,null),redD=M(0x9c1a22,.5,.12,null)
 const blueM=paint(0x1c56bd,{roughness:.36},{seed:4,grime:[.2,.24,.32]}),blueS=M(0x1c56bd,.4,.12,null),blueD=M(0x163f7e,.45,.15,null)
 const slateM=paint(0x36506b,{roughness:.5},{seed:3,grime:[.3,.32,.34]}),slateS=M(0x36506b,.5,.12,null)
 const chrome=M(0xd4d8da,.2,.95,null),zinc=M(0xaeb3b5,.4,.7,null),grey=M(0x9ba1a4,.45,.35,null),alu=M(0xb9bdbf,.38,.75,null),rubber=M(0x141516,.9,.02,null),dark=M(0x202326,.55,.4,null),cable=M(0x15171a,.6,.1,null),concrete=M(0xbab6ac,.92,0),white=M(0xe8eae9,.45,.05,null),yellow=M(0xe5b413,.5,.05,null),rust=M(0x6f4a35,.75,.2,null)
 // The rails: red, rubbed dark and bright where the wheels go: outside,
 // underneath and on top.
 const railTex=canvasTex(256,4,(g,w,h)=>{
  g.fillStyle='#cf1f28';g.fillRect(0,0,w,h)
  for(const [u,d] of [[.25,.1],[.5,.08],[.75,.1]]){const q=g.createLinearGradient((u-d)*w,0,(u+d)*w,0);for(const [k,c] of [[0,'rgba(120,30,34,0)'],[.25,'rgba(122,40,42,.9)'],[.5,'rgba(176,110,108,1)'],[.75,'rgba(122,40,42,.9)'],[1,'rgba(120,30,34,0)']])q.addColorStop(k,c);g.fillStyle=q;g.fillRect((u-d)*w,0,2*d*w,h)}
 })
 const railM=new T.MeshStandardMaterial({map:railTex,roughness:.3,metalness:.25})
 // The walkways' plates: red gone pink in the sun, grimy where people walk,
 // a seam every 2.4 m. One tile is a sheet 1.2 m wide.
 const walkTex=canvasTex(512,1024,(g,w,h)=>{
  g.fillStyle='#c25c5c';g.fillRect(0,0,w,h)
  for(let i=0;i<1500;i++){const v=rnd();g.fillStyle=v<.5?`rgba(150,52,58,${rnd()*.13})`:`rgba(232,150,150,${rnd()*.12})`;g.fillRect(rnd()*w,rnd()*h,2+rnd()*26,2+rnd()*50)}
  for(let i=0;i<26;i++){const x=rnd()*w,y=rnd()*h,r=8+rnd()*rnd()*60;g.fillStyle=`rgba(${rnd()<.6?'122,88,82':'104,96,84'},${.1+rnd()*.22})`;for(let k=0;k<9;k++){g.beginPath();g.ellipse(x+(rnd()-.5)*r*1.6,y+(rnd()-.5)*r*2.2,r*(.15+rnd()*.35),r*(.1+rnd()*.3),rnd()*3,0,7);g.fill()}}
  for(let i=0;i<60;i++){g.fillStyle=`rgba(120,24,34,${.15+rnd()*.25})`;g.beginPath();g.arc(rnd()*w,rnd()*h,2+rnd()*9,0,7);g.fill()}
  g.fillStyle='rgba(70,18,24,.8)';g.fillRect(0,0,w,3);g.fillRect(0,0,2.5,h)
 },true)
 const walkM=new T.MeshStandardMaterial({map:walkTex,roughness:.72,metalness:.05,envMapIntensity:.6})
 const plateG=new T.MeshStandardMaterial({map:diamond('#7f8386','#565a5d','#b3b8ba'),roughness:.46,metalness:.5,envMapIntensity:.8})
 const grateM=new T.MeshStandardMaterial({map:canvasTex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<16;i++){g.fillStyle='#74797c';g.fillRect(0,i*16,w,6);g.fillStyle='#a7adb0';g.fillRect(0,i*16,w,2)}for(let i=0;i<4;i++){g.fillStyle='#6b7073';g.fillRect(i*64,0,6,h)}},true),transparent:true,alphaTest:.35,side:T.DoubleSide,roughness:.5,metalness:.5})
 // Ribbed metal walls: the station's gables and the storage shed.
 const ribs=(base,shade,light,n=6)=>canvasTex(256,64,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);const d=w/n;for(let i=0;i<n;i++){g.fillStyle=light;g.fillRect(i*d+d*.18,0,d*.1,h);g.fillStyle=shade;g.fillRect(i*d+d*.4,0,d*.12,h);g.fillRect(i*d+d*.02,0,d*.05,h)}},true)
 const gableM=new T.MeshStandardMaterial({map:ribs('#cfd6d6','#a4adaf','#e6ebea'),roughness:.55,metalness:.15}),shedM=new T.MeshStandardMaterial({map:ribs('#a9a6a0','#827f7a','#c0bdb6'),roughness:.6,metalness:.2}),roofM=new T.MeshStandardMaterial({map:ribs('#2f526f','#213c53','#446a88',4),roughness:.45,metalness:.3})
 const netM=link('#8f9698','#33373a',.8)
 const A=along(st,frame),{frameAt}=A
 // A round bar along the track, dn up and dz across from the middle.
 function bar(a,b,r,dn,dz,mat,{step=.5,seg=10,twist=0}={}){
  const n=Math.max(1,Math.ceil((b-a)/step)),pos=[],nor=[],uv=[],idx=[]
  for(let i=0;i<=n;i++){const s=a+(b-a)*i/n,f=frameAt(s),z=typeof dz==='function'?dz(s):dz,y=typeof dn==='function'?dn(s):dn
   for(let j=0;j<=seg;j++){const q=j/seg*pi*2+twist,c=Math.cos(q),e=Math.sin(q),nx=f.b.x*c+f.n.x*e,ny=f.b.y*c+f.n.y*e,nz=f.b.z*c+f.n.z*e;pos.push(f.p.x+f.n.x*y+f.b.x*z+nx*r,f.p.y+f.n.y*y+f.b.y*z+ny*r,f.p.z+f.n.z*y+f.b.z*z+nz*r);nor.push(nx,ny,nz);uv.push(j/seg,(s-a)/2)}}
  for(let i=0;i<n;i++)for(let j=0;j<seg;j++){const o=i*(seg+1)+j,q=o+seg+1;idx.push(o,o+1,q,o+1,q+1,q)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx)
  const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;m.userData.keep=true;return m
 }
 return {...A,bar,paint,redM,redS,redD,blueM,blueS,blueD,slateM,slateS,chrome,zinc,grey,alu,rubber,dark,cable,concrete,white,yellow,rust,railM,walkM,plateG,grateM,gableM,shedM,roofM,netM}
}
