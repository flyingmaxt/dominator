// Station details reconstructed from the front-seat and off-ride films.
// x follows the train, positive z is the exit side. Keep moving gates and
// stored articles out of the fixed structure's instancing pass.
import * as T from 'three'
import {floorY as F,railY as Y} from './track.js'
import {station as S,ROWS,rowX} from './sim.js'

export const girderEnd=16
export function platform(st,{B,M,beam,canvasTex,trackM,aquaM,silver,paving,darkSteel}){
 const pi=Math.PI,orange=M(0xf58817,.42,.25),ink=M(0x26272c,.6,.2)
 const roof=5.73,edge=S.railZ,lip=F+.105,white=M(0xe9e9e4,.67,.16)
 const light=new T.MeshStandardMaterial({color:0xfff9e4,emissive:0xfff5d7,emissiveIntensity:1.2})
 const post=(x,z,y,c=aquaM)=>{
  B(st,c,x,y/2,z,.445,y,.44)
  for(const dz of [-.224,.224])B(st,c,x,y/2,z+dz,.49,y,.034)
  B(st,c,x,F+.045,z,.54,.09,.55)
  B(st,paving,x,F/2,z,.62,F,.63)
 }
 function sign(p,x,y,z,w,h,lines,bg='#e7e3d8',text='#252528',angle=0){
  const t=canvasTex(512,128,(g,W,H)=>{
   g.fillStyle=bg;g.fillRect(0,0,W,H);g.strokeStyle=text;g.lineWidth=4;g.strokeRect(5,5,W-10,H-10)
   g.fillStyle=text;g.font='bold '+(83/lines.length)+'px Arial';g.textAlign='center';g.textBaseline='middle'
   lines.forEach((l,i)=>g.fillText(l,W/2,(i+.5)*H/lines.length,W-32))
  })
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.6}))
  m.position.set(x,y,z);m.rotation.y=angle;p.add(m)
 }
 // Two full-depth Warren webs with a common stiffened box. The wheel
 // packs wrap the rail below the lower flange, clear of the webs.
 const L=girderEnd,base=Y+.85,top=Y+2.73
 B(st,trackM,0,Y+.59,0,2*L,.48,1.24)
 for(const dy of [.355,.836])B(st,trackM,0,Y+dy,0,2*L,.051,1.49)
 for(const d of [-1,1]){
  const z=d*.525
  for(const y of [base,top])B(st,trackM,0,y,z,L*2,.16,.18)
  for(let i=0;i<=20;i++){
   const x=-L+1.6*i
   B(st,trackM,x,(base+top)/2,z,.11,top-base,.12)
   if(i<20)beam(st,trackM,[x,i%2?top:base,z],[x+1.6,i%2?base:top,z],.16,.15)
   if(i%2===0)B(st,trackM,x,top,0,.17,.17,1.1)
  }
  for(let i=0;i<128;i++){
   const x=-L+.125+i*.25
   B(st,trackM,x,Y+.59,d*.681,.023,.45,.13)
   B(st,silver,x,Y+.805,d*.75,.038,.034,.018)
  }
  for(let x=-L+.5;x<L;x+=1){
   B(st,trackM,x,Y+.16,d*.38,.125,.35,.13)
   B(st,trackM,x,Y,d*.448,.13,.07,.165)
  }
  // Outside the fascia the beam continues to a yellow portal.
  for(const z of [-2.8,2.8])post(d*(L-.4),z,top+.1,trackM)
  B(st,trackM,d*(L-.4),top,0,.33,.34,6.13)
  B(st,darkSteel,d*(L-.4),top+.44,2.8,.08,.68,.08)
  B(st,ink,d*(L-.4),top+.75,2.8,.2,.35,.6)
  B(st,light,d*(L-.4)-d*.105,top+.75,2.8,.02,.29,.53)
 }
 // Roof wings, underside joists, service trays and strip lights.
 for(const d of [-1,1]){
  const near=.78,far=d>0?5.1:5.75,z=d*(near+far)/2
  B(st,M(0xb6babc,.74,.2),.42,roof,z,26.5,.14,far-near)
  B(st,white,.42,roof,d*far,26.55,.36,.105)
  for(const x of [-12.8,13.64])B(st,white,x,roof,z,.115,.37,far-near)
  for(let u=1;u<far;u+=.55)B(st,darkSteel,.42,roof-.125,d*u,26.48,.13,.056)
  for(const x of [-12.1,-6.9,-1.7,3.5,8.7,13.3]){
   post(x,d>0?4.32:-4.58,roof-.07)
   B(st,darkSteel,x,roof-.292,z,.16,.37,far-near)
   B(st,darkSteel,x,roof-.302,d*.69,.25,.388,.24)
   B(st,trackM,x,(base+top)/2,d*.525,.148,top-base,.14)
   B(st,darkSteel,x,roof-.45,z,.31,.06,far-near)
   B(st,darkSteel,x,roof-.54,d*2.6,1.38,.13,.43)
   for(const shift of [-.1,.1])B(st,light,x,roof-.612,d*2.6+shift,1.29,.034,.066)
  }
  for(const dz of [1.92,2.27])B(st,darkSteel,.42,roof-.54,d*dz,26.4,.115,.046)
  for(let x=-12.5;x<13.6;x+=.23)B(st,darkSteel,x,roof-.585,d*2.095,.04,.04,.38)
  for(let i=0;i<3;i++)B(st,ink,.42,roof-.546,d*(1.985+i*.105),26.36,.058,.07)
 }
 // Orange arched canopy and triangulated side uprights visible from the midway.
 const arch=(a,y=0)=>[roof+.47+1.56*Math.cos(a)+y,-.3+5.27*Math.sin(a)]
 const verts=[],idx=[]
 for(let i=0;i<=24;i++){
  const j=2*i
  for(const x of [-12.7,13.54])verts.push(x,...arch(i*pi/24-pi/2,.075))
  if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
 }
 const skin=new T.BufferGeometry()
 skin.setAttribute('position',new T.Float32BufferAttribute(verts,3));skin.setIndex(idx);skin.computeVertexNormals()
 st.add(new T.Mesh(skin,new T.MeshStandardMaterial({color:0xaf7350,transparent:true,opacity:.72,side:T.DoubleSide,roughness:.79})))
 for(let n=0;n<=5;n++){
  const x=-12.7+n*5.248
  for(let j=0;j<16;j++){
   const a=-pi/2+j*pi/16,b=a+pi/16
   for(const y of [0,-.32])beam(st,orange,[x,...arch(a,y)],[x,...arch(b,y)],.086)
   beam(st,orange,[x,...arch(a,j%2?0:-.32)],[x,...arch(b,j%2?-.32:0)],.047)
  }
  for(const z of [-5.57,4.97]){
   B(st,orange,x,roof+.33,z,.1,.55,.1)
   if(n===5)continue
   if(z>0&&Math.abs(x+2.624-S.exitGate[0])<1.6)continue
   for(const dx of [-1.38,1.38])beam(st,orange,[x+2.624,1.48,z],[x+2.624+dx,roof+.53,z],.121)
   B(st,orange,x+2.624,3.64,z,.138,6.85,.138)
   B(st,orange,x+2.624,7.66,z,.058,1.53,.058)
   B(st,0xdc2462,x+3.02,8.19,z,.76,.36,.016)
  }
 }
 // Stainless row gates and kick plates. Each leaf hinges at its lane divider.
 const gates=[],gate=S.gateZ
 B(st,paving,-.1,F+.03,-3.76,18.55,.06,3.72)
 for(let r=0;r<ROWS;r++){
  const x=rowX(r)+.3
  const g=new T.Group();g.userData.keep=true;g.position.set(x+.55,F+.06,gate);st.add(g);gates.push(g)
  for(const y of [.235,1.02])B(g,silver,-.533,y,0,1.04,.066,.044)
  for(let i=0;i<9;i++)B(g,silver,-.045-i*.124,.627,0,.035,.784,.033)
  B(g,silver,-.533,.18,0,1.04,.163,.046)
  for(const y of [.35,.94])B(g,ink,-.039,y,0,.057,.1,.065)
  for(const dx of r===ROWS-1?[.55,-.56]:[.55]){
   for(const z of [gate,-3.31]){
    B(st,silver,x+dx,F+.63,z,.068,1.14,.071)
    B(st,silver,x+dx,F+.116,z,.13,.113,.14)
   }
   for(const y of [.53,1.18])beam(st,silver,[x+dx,F+y,gate],[x+dx,F+y,-3.31],.05,.05,{round:true})
  }
 }
 for(const x of [-5,0,5]){
  for(const dx of [-1.1,1.1])B(st,ink,x+dx,3.85,-2,.019,1.87,.019)
  sign(st,x,2.952,-2,2.55,.423,['STORE ALL LOOSE ITEMS IN THE','STORAGE BINS ON THE EXIT SIDE'],'#f0ede5','#201e1d',pi)
 }
 sign(st,10.31,1.99,-2.289,1.55,.42,['CORRECT RIDING POSITION'])
 B(st,white,0,F+.005,gate+.21,18.23,.01,.063)
 B(st,white,S.front-.81,F+.005,-.4,.09,.012,3.65)
 // Curb, railings and two leaves at the exit.
 const [ex,ez]=S.exitGate
 B(st,paving,.1,F+.05,3.506,25.7,.11,1.99)
 const rail=(a,b,z,y=lip)=>{
  for(const h of [.12,1.08])B(st,orange,(a+b)/2,y+h,z,b-a,.05,.046)
  const n=Math.ceil((b-a)/1.5)
  for(let j=0;j<=n*12;j++){
   const big=j%12===0,w=big?.063:.022
   B(st,orange,a+j*(b-a)/(n*12),y+.55,z,w,big?1.11:.95,w)
  }
 }
 rail(-12.6,ex-1.05,edge);rail(ex+1.05,10.18,edge)
 for(const d of [-1,1]){
  const x=ex+d*1.265
  post(x,edge,roof-.32,orange)
  B(st,ink,x,roof-.61,edge-.28,.46,.184,.36)
  B(st,light,x,roof-.714,edge-.28,.374,.029,.296)
 }
 for(const x of [-8.45,3.28]){
  post(x,3.08,roof-.32)
  sign(st,x,2.12,2.825,.42,.192,['REMAIN SEATED'],'#e9e9e1','#202222',pi)
 }
 const exits=[]
 for(const d of [-1,1]){
  const g=new T.Group();g.userData.keep=true;g.position.set(ex+d*1.05,lip,ez);st.add(g);exits.push(g)
  B(g,orange,-d*.518,.6,0,1.025,.988,.055)
  sign(g,-d*.518,.729,-.031,.648,.21,['EXIT'],'#322f29','#fff3cd',pi)
  for(const y of [.28,.98])B(g,silver,-d*.055,y,0,.102,.096,.072)
 }
 // Free-standing double shelves. Dark backs give the cells real depth.
 const bags=[]
 for(const x of S.shelves){
  const z=S.binZ
  B(st,M(0x55514b,.8,.2),x,lip+1.13,z+.198,2.4,.64,.027)
  for(const dx of [-1.14,1.14]){
   B(st,silver,x+dx,lip+.416,z,.048,.831,.05)
   B(st,silver,x+dx,lip+.021,z,.1,.042,.483)
  }
  for(let i=0;i<=10;i++)B(st,silver,x-1.2+i*.24,lip+1.13,z,.022,.65,.41)
  for(let j=0;j<3;j++)B(st,silver,x,lip+.81+j*.32,z,2.434,.028,.424)
  for(let i=0;i<10;i++){
   const bag=B(st,[0x394654,0x852742,0x40362b,0x232124][i%4],x-1.08+i*.24,lip+.927+.32*(i%2),z,.18,.19,.29)
   bag.userData.keep=true;bags.push(bag)
  }
 }
 // Exit ramp and its handrails, level at the top, falling toward the midway.
 for(const d of [-1,1]){
  const x=ex+1.19*d
  for(let i=0;i<=30;i++)B(st,orange,x,lip+.535-i*.01,4.48+i*.145,.031,1.07,.031)
  for(const h of [.14,1.06])beam(st,orange,[x,lip+h,4.48],[x,lip+h-.3,8.83],.058)
 }
 B(st,paving,ex,lip-.218,6.65,2.49,.13,4.39).rotation.x=.069
 // Track-side safety fence, with posts and a warning facing the midway.
 for(const d of [-1,1]){
  for(const h of [.18,1.48])B(st,ink,d*20,h,2.455,12.79,.042,.044)
  for(let i=0;i<=96;i++)B(st,ink,d*(13.65+i*.132),.83,2.455,.023,1.66,.023)
  sign(st,d*17,1.13,2.426,.824,.422,['DANGER','KEEP OUT'],'#fcf5ea','#b31616',pi)
 }
 // Midway scenery visible through the open side of the station.
 const wood=M(0x925c40,.82,.03),tin=M(0x605650,.68,.32)
 for(const [x,z] of [[-6,17],[13,22]]){
  B(st,wood,x,1.7,z,8,3.4,5)
  for(let i=0;i<40;i++)B(st,0x634637,x-3.9+i*.2,1.7,z-2.51,.025,3.4,.034)
  for(const d of [-1,1])B(st,tin,x,3.91,z+d*1.38,8.6,.153,3.04).rotation.x=d*.404
  for(const dx of [-2.8,0,2.8]){
   B(st,white,x+dx,1.76,z-2.535,1.95,1.43,.096)
   B(st,ink,x+dx,1.76,z-2.6,1.8,1.27,.094)
  }
 }
 for(const x of [-2.1,1.7]){
  const red=M(0x943e32,.52,.27)
  beam(st,red,[x,0,24],[x,7.2,24],3.35,3.35,{round:true})
  for(let i=0;i<=26;i++)beam(st,tin,[x,.28*i,24],[x,.28*i+.038,24],3.4,3.4,{round:true})
  const cap=new T.Mesh(new T.ConeGeometry(1.87,1.2,16),tin);cap.position.set(x,7.82,24);st.add(cap)
 }
 return {gates,exits,bags}
}
