// Station details reconstructed from the front-seat and off-ride films.
// x follows the train, positive z is the exit side. Keep moving gates and
// stored articles out of the fixed structure's instancing pass.
import * as T from 'three'
import {floorY as F,railY as Y,geo} from './track.js'
import {station as S,ROWS,gateX,loadFence} from './sim.js'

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
 // Behind the rear stator the view opens through cross-bracing.
 const rear=geo.limFrom,mid=(rear+L)/2
 B(st,trackM,mid,Y+.59,0,L-rear,.48,1.24)
 for(const dy of [.355,.836])B(st,trackM,mid,Y+dy,0,L-rear,.051,1.49)
 for(const d of [-1,1]){
  B(st,trackM,(-L+rear)/2,Y+.35,d*.374,L+rear,.109,.128)
  for(let j=0;j<8;j++){
   const dx=(L+rear)/8,x=-L+j*dx
   beam(st,trackM,[x,Y+.35,d*.374],[x+dx,Y+.35,-d*.374],.067)
   beam(st,trackM,[x,Y+.35,d*.374],[x+dx,Y+.85,d*.525],.078)
  }
 }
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
   if(x<rear)continue
   B(st,trackM,x,Y+.59,d*.681,.023,.45,.13)
   B(st,silver,x,Y+.805,d*.75,.038,.034,.018)
  }
  for(let x=-L+.5;x<L;x+=1){
   B(st,trackM,x,Y+.16,d*.38,.125,.35,.13)
   B(st,trackM,x,Y,d*.448,.13,.07,.165)
  }
  // Outside the fascia the beam continues to a yellow portal.
  for(const z of [-2.8,2.8])post(d*(L-.4),z,top+.1,d<0?aquaM:trackM)
  B(st,trackM,d*(L-.4),top,0,.33,.34,6.13)
  B(st,darkSteel,d*(L-.4),top+.44,2.8,.08,.68,.08)
  B(st,ink,d*(L-.4),top+.75,2.8,.2,.35,.6)
  B(st,light,d*(L-.4)-d*.105,top+.75,2.8,.02,.29,.53)
 }
 const startX=S.rear-.05,endX=S.front+.05,roofLen=endX-startX,midX=(startX+endX)/2
 // Roof wings, underside joists, service trays and strip lights.
 for(const d of [-1,1]){
  const near=.78,far=2.47,z=d*(near+far)/2
  B(st,M(0xb6babc,.74,.2),midX,roof,z,roofLen,.14,far-near)
  for(const dz of [1.87,1.94,2.01]){
   beam(st,darkSteel,[startX,roof-.28,d*dz],[endX,roof-.28,d*dz],.04,.04,{round:true})
   for(let u=startX+.2;u<endX;u+=1.35)B(st,silver,u,roof-.31,d*dz,.042,.03,.081)
  }
  B(st,white,midX,roof,d*far,roofLen+.05,.36,.105)
  for(const x of [startX,endX])B(st,white,x,roof,z,.115,.37,far-near)
  for(let u=1;u<far;u+=.55)B(st,darkSteel,midX,roof-.125,d*u,roofLen,.13,.056)
  for(const x of [-12.1,-6.9,-1.7,3.5,8.7,13.3]){
   B(st,darkSteel,x,roof-.292,z,.16,.37,far-near)
   B(st,darkSteel,x,roof-.302,d*.69,.25,.388,.24)
   B(st,trackM,x,(base+top)/2,d*.525,.148,top-base,.14)
   B(st,darkSteel,x,roof-.45,z,.31,.06,far-near)
   B(st,darkSteel,x,roof-.54,d*1.45,1.38,.13,.43)
   for(const shift of [-.1,.1])B(st,light,x,roof-.612,d*1.45+shift,1.29,.034,.066)
  }
  for(const dz of [1.92,2.27])B(st,darkSteel,midX,roof-.54,d*dz,roofLen,.115,.046)
  for(let x=startX+.2;x<endX;x+=.23)B(st,darkSteel,x,roof-.585,d*2.095,.04,.04,.38)
  for(let i=0;i<3;i++)B(st,ink,midX,roof-.546,d*(1.985+i*.105),roofLen,.058,.07)
 }
 // Orange arched canopy and triangulated side uprights visible from the midway.
 const arch=(a,y=0)=>[roof+.47+1.56*Math.cos(a)+y,-.3+5.27*Math.sin(a)]
 const verts=[],idx=[]
 for(let i=0;i<=24;i++){
  const j=2*i
  for(const x of [startX,endX])verts.push(x,...arch(i*pi/24-pi/2,.075))
  if(i)idx.push(j-2,j-1,j,j,j-1,j+1)
 }
 const skin=new T.BufferGeometry()
 skin.setAttribute('position',new T.Float32BufferAttribute(verts,3));skin.setIndex(idx);skin.computeVertexNormals()
 st.add(new T.Mesh(skin,new T.MeshStandardMaterial({color:0xb1a4a9,side:T.DoubleSide,roughness:.79})))
 // Pendant lamps hang under the canvas beyond the steel service deck.
 const shade=new T.CylinderGeometry(.076,.214,.168,16)
 for(const z of [-4.48,3.92]){
  B(st,orange,midX,7.045,z,roofLen,.093,.087)
  for(let x=startX+roofLen/10;x<endX;x+=roofLen/5){
   B(st,ink,x,6.13,z,.021,1.88,.021)
   const dome=new T.Mesh(shade,white);dome.position.set(x,5.14,z);st.add(dome)
   beam(st,light,[x,5.039,z],[x,5.06,z],.375,.375,{round:true})
  }
 }
 for(let n=0;n<=5;n++){
  const x=startX+n*roofLen/5
  for(let j=0;j<16;j++){
   const a=-pi/2+j*pi/16,b=a+pi/16
   for(const y of [0,-.32])beam(st,orange,[x,...arch(a,y)],[x,...arch(b,y)],.086)
   beam(st,orange,[x,...arch(a,j%2?0:-.32)],[x,...arch(b,j%2?-.32:0)],.047)
  }
  for(const z of [-5.57,4.97]){
   if(n===0)B(st,orange,midX,roof+.49,z,roofLen,.123,.12)
   B(st,orange,x,roof+.33,z,.1,.55,.1)
   if(n===5)continue
   if(z>0&&x+roofLen/10>2)continue
   for(const dx of [-1.38,1.38])beam(st,orange,[x+roofLen/10,1.48,z],[x+roofLen/10+dx,roof+.53,z],.121)
   B(st,orange,x+roofLen/10,3.64,z,.138,6.85,.138)
   B(st,orange,x+roofLen/10,7.66,z,.058,1.53,.058)
   B(st,0xdc2462,x+roofLen/10+.4,8.19,z,.76,.36,.016)
  }
 }
 for(const x of [2.91,12.8]){
  B(st,orange,x,3.11,5.89,.112,6.18,.127)
  beam(st,orange,[x,3.61,5.89],[x,roof+.5,4.97],.13)
  B(st,orange,x,roof+.49,5.42,.112,.12,1.04)
 }
 // Stainless row gates and kick plates. Each leaf hinges at its lane divider.
 const gates=[],gate=S.gateZ
 const span=S.laneEnd-S.laneStart,centre=(S.laneStart+S.laneEnd)/2
 const half=S.laneWidth/2,width=S.laneWidth-.08,bays=Math.ceil((width-.06)/.124)
 B(st,paving,centre,F+.03,-3.76,span+.16,.06,3.72)
 for(let r=0;r<ROWS;r++){
  const x=gateX(r)
  const g=new T.Group();g.userData.keep=true;g.position.set(x+half,F+.06,gate);st.add(g);gates.push(g)
  for(const y of [.235,1.02])B(g,silver,-half,y,0,width,.066,.044)
  for(let i=0;i<=bays;i++)B(g,silver,-.07-i*(width-.06)/bays,.627,0,.035,.784,.033)
  B(g,silver,-half,.18,0,width,.163,.046)
  // The armature and magnet meet beside the next lane's hinge post.
  const catchX=x-half+.107
  // Keeper screws, closer spindle and torsion spring at each hinge.
  for(const dy of [-.067,.067])B(g,ink,catchX-g.position.x,.862+dy,.036,.017,.017,.009)
  for(let j=0;j<9;j++)beam(st,j%2?silver:darkSteel,[x+half,F+.375+j*.015,gate],[x+half,F+.388+j*.015,gate],.088,.088,{round:true})
  B(st,darkSteel,x+half,F+.065,gate,.174,.016,.169)
  for(const dx of [-.058,.058])B(st,silver,x+half+dx,F+.078,gate+.058,.028,.014,.028)
  B(st,ink,catchX,F+.68,gate-.073,.021,.35,.021)
  B(st,ink,x-half+.054,F+.506,gate-.073,.123,.019,.021)
  B(st,ink,catchX,F+.922,gate-.059,.128,.198,.071)
  B(g,silver,catchX-g.position.x,.862,.005,.107,.187,.055)
  beam(st,silver,[x+half,F+.55,gate],[x+half,F+.87,gate],.097,.097,{round:true})
  sign(g,-width+.13,.662,.023,.196,.125,[String(r+1)],'#193744','#f4f6f8')
  for(const y of [.35,.94])B(g,ink,-.055,y,0,.057,.1,.065)
  for(const dx of r===ROWS-1?[half,-half]:[half]){
   for(const z of [gate,-3.31]){
    B(st,silver,x+dx,F+.63,z,.068,1.14,.071)
    B(st,silver,x+dx,F+.116,z,.13,.113,.14)
   }
   for(const y of [.53,1.18])beam(st,silver,[x+dx,F+y,gate],[x+dx,F+y,-3.31],.05,.05,{round:true})
  }
 }
 // Finish the queue barrier without closing the opening in front of
 // the load attendant. The short return meets the existing lane divider.
 const [[x0,z0],[x1]]=loadFence
 const spans=Math.ceil((x1-x0)/1.55)
 for(let j=0;j<=spans;j++){
  const x=x0+(x1-x0)*j/spans
  if(j){
   B(st,silver,x,F+.596,z0,.064,1.19,.064)
   B(st,silver,x,F+.06,z0,.131,.12,.128)
  }
  if(j===spans)break
  const dx=(x1-x0)/spans
  for(const h of [.181,1.053])beam(st,silver,[x,F+h,z0],[x+dx,F+h,z0],.052,.052,{round:true})
  const count=Math.ceil(dx/.122)
  for(let i=1;i<count;i++)B(st,silver,x+i*dx/count,F+.616,z0,.024,.87,.027)
 }
 // Infill the end of the last lane under its stainless handrail.
 for(let i=1;i<9;i++)B(st,silver,x1,F+.67,z0+(gate-z0)*i/9,.023,1.009,.023)
 B(st,silver,x1,F+.166,(z0+gate)/2,.042,.046,gate-z0)
 for(const x of [-5,0,5]){
  for(const dx of [-1.1,1.1])B(st,ink,x+dx,3.85,-2,.019,1.87,.019)
  sign(st,x,2.952,-2,2.55,.423,['STORE ALL LOOSE ITEMS IN THE','STORAGE BINS ON THE EXIT SIDE'],'#f0ede5','#201e1d',pi)
 }
 sign(st,S.block.x0+.65,2.09,-2.289,.56,.26,['CORRECT RIDING POSITION'])
 B(st,white,centre,F+.005,gate+.21,span,.01,.063)
 B(st,white,S.front-.81,F+.005,-.4,.09,.012,3.65)
 // Curb, railings and two leaves at the exit.
 const [ex,ez]=S.exitGate
 const door=S.booth.x-S.booth.w/2
 B(st,paving,(S.rear+S.front)/2,F+.05,3.506,S.front-S.rear,.11,1.99)
 const rail=(a,b,z,y=lip)=>{
  for(const h of [.12,1.08])B(st,orange,(a+b)/2,y+h,z,b-a,.05,.046)
  const n=Math.ceil((b-a)/1.5)
  for(let j=0;j<=n*12;j++){
   const big=j%12===0,w=big?.063:.022
   B(st,orange,a+j*(b-a)/(n*12),y+.55,z,w,big?1.11:.95,w)
  }
 }
 rail(S.rear+.15,ex-1.05,edge);rail(ex+1.05,door-.045,edge)
 post(ex,edge,roof+.47,orange)
 B(st,orange,ex,roof+.42,3.72,.19,.19,2.66)
 for(const d of [-1,1]){
  const x=ex+d*1.265
  B(st,orange,x,lip+.62,edge,.112,1.24,.1)
  B(st,ink,ex+d*.45,roof+.22,edge,.46,.184,.36)
  B(st,light,ex+d*.45,roof+.116,edge,.374,.029,.296)
 }
 for(const x of [-8.45,2.78]){
  post(x,2.91,roof-.28)
  B(st,aquaM,x,roof-.19,2.52,.42,.32,1.28)
  sign(st,x,2.12,2.655,.42,.192,['REMAIN SEATED'],'#e9e9e1','#202222',pi)
 }
 const exits=[]
 for(const d of [-1,1]){
  const g=new T.Group();g.userData.keep=true;g.position.set(ex+d*1.05,lip,ez);st.add(g);exits.push(g)
  B(g,orange,-d*.415,.6,0,.806,.988,.055)
  B(st,ink,ex+d*.216,lip+.95,ez+.062,.109,.184,.09)
  B(g,silver,-d*.76,.95,0,.105,.178,.081)
  sign(g,-d*.415,.729,-.031,.513,.193,['EXIT'],'#322f29','#fff3cd',pi)
  for(const y of [.28,.98])B(g,silver,-d*.055,y,0,.102,.096,.072)
 }
 // Free-standing double shelves. Dark backs give the cells real depth.
 const bags=[]
 for(const x of S.shelves){
  const z=S.binZ
  B(st,M(0x26221f,.8,.13),x,lip+1.13,z+.198,2.4,.64,.027)
  for(const dx of [-1.14,1.14]){
   B(st,silver,x+dx,lip+.416,z,.048,.831,.05)
   B(st,silver,x+dx,lip+.021,z,.1,.042,.483)
  }
  for(let i=0;i<=10;i++)B(st,silver,x-1.2+i*.24,lip+1.13,z,.022,.65,.41)
  for(let j=0;j<3;j++)B(st,silver,x,lip+.81+j*.32,z,2.434,.028,.424)
  for(let i=0;i<10;i++){
   const slot=S.shelves.indexOf(x)*10+i
   sign(st,x-1.08+i*.24,lip+.81+.32*(i%2),z-.217,.085,.03,[String(slot+1)],'#f2eaaf','#29251f',pi)
   const bag=B(st,[0x394654,0x852742,0x40362b,0x232124][i%4],x-1.08+i*.24,lip+.927+.32*(i%2),z,.18,.19,.29)
   bag.userData.keep=true;bags.push(bag)
  }
 }
 // Orange ramp runs alongside the booth, with a flat landing at the
 // two gates and a clear turn around the centre post.
 B(st,paving,4.44,lip-.066,5.2,3.12,.13,1.44)
 B(st,paving,9.25,lip-.216,5.2,6.51,.13,1.44).rotation.z=-Math.atan2(.3,6.5)
 rail(2.9,6,5.87)
 for(const z of [4.53,5.87]){
  for(let i=0;i<=54;i++)B(st,orange,6+i*6.5/54,lip+.54-i*.3/54,z,.024,1.08,.024)
  for(const h of [.14,1.06])beam(st,orange,[6,lip+h,z],[12.5,lip+h-.3,z],.058)
 }
 for(const h of [.14,1.06])B(st,orange,2.91,lip+h,4.742,.051,.051,2.28)
 for(let i=0;i<19;i++)B(st,orange,2.91,lip+.54,3.63+i*.122,.026,1.08,.026)
 // Blue lidded container beside the operator's window.
 B(st,0x245997,door-.475,lip+.56,3.91,.64,1.12,.53)
 B(st,0x214775,door-.475,lip+1.22,3.91,.68,.36,.56).rotation.x=-.23
 B(st,ink,door-.475,lip+1.21,3.61,.45,.15,.04)
 // Track-side safety fence, with posts and a warning facing the midway.
 for(const d of [-1,1]){
  const start=d>0?S.front:-S.rear,end=26.41
  for(const h of [.18,1.48])B(st,ink,d*(start+end)/2,h,2.455,end-start,.042,.044)
  for(let i=0;i<=110;i++)B(st,ink,d*(start+i*(end-start)/110),.83,2.455,.023,1.66,.023)
  sign(st,d*17,1.13,2.426,.824,.422,['DANGER','KEEP OUT'],'#fcf5ea','#b31616',pi)
 }
 // Station utilities. The POV shows a surface-mounted box with
 // parallel drops on the block wall and a steel edge at the threshold.
 for(const [x,z] of [[S.front-.07,-2.05],[S.front-.07,1.29],[S.rear+.11,-1.52],[S.rear+.11,1.52]]){
  B(st,aquaM,x,F+2.46,z,.233,4.92,.25)
  B(st,silver,x,F+.009,z,.43,.018,.416)
  for(const dx of [-.165,.165])for(const dz of [-.16,.16])B(st,darkSteel,x+dx,F+.025,z+dz,.035,.02,.035)
  for(const dz of [-.127,.127])B(st,aquaM,x,F+2.45,z+dz,.29,4.9,.021)
  for(const y of [.37,1.78,3.12])B(st,darkSteel,x,F+y,z,.266,.038,.29)
 }
 const boxX=S.block.x0+.82
 B(st,silver,boxX,F+.504,-2.185,1.51,.159,.196)
 B(st,darkSteel,boxX,F+.418,-2.18,1.46,.012,.17)
 for(let i=0;i<11;i++){
  const x=boxX-.674+i*.134
  beam(st,silver,[x,F,-2.191],[x,F+.415,-2.191],.044,.044,{round:true})
  B(st,ink,x,F+.39,-2.19,.057,.027,.057)
  B(st,darkSteel,x,F+.503,-2.084,.013,.013,.009)
 }
 // Tray supports, service disconnects and cable glands on the outside
 // of the platform. Keep the aisle, magnetic leaves and sightlines open.
 for(const x of [-10.8,-5.25,.18,5.56]){
  const z=-5.33
  for(const dx of [-.074,0,.074]){
   beam(st,silver,[x+dx,1.65,z],[x+dx,5.31,z],.041,.041,{round:true})
   beam(st,silver,[x+dx,5.31,z],[x+dx,5.43,-1.97],.041,.041,{round:true})
   for(const y of [1.69,2.62,4.51,5.28])B(st,darkSteel,x+dx,y,z,.055,.038,.058)
  }
  B(st,darkSteel,x,1.25,z,.56,.851,.29)
  B(st,silver,x,1.25,z+.16,.529,.821,.042)
  B(st,ink,x+.18,1.25,z+.2,.03,.124,.053)
  sign(st,x,1.445,z+.185,.295,.113,['CAUTION','ELECTRICAL'],'#ffcb32','#171717')
  for(const y of [1.01,1.5])B(st,ink,x-.25,y,z+.172,.041,.088,.054)
 }
 // A recessed drainage channel follows the toe of the unload curb.
 const grate=M(0x65676a,.66,.47)
 for(let x=-11.5;x<10.4;x+=1.15){
  B(st,ink,x,F+.002,2.436,1.14,.004,.115)
  for(let j=-9;j<=9;j++)B(st,grate,x+j*.058,F+.006,2.436,.039,.006,.112)
  for(const z of [2.38,2.492])B(st,grate,x,F+.005,z,1.14,.008,.01)
 }
 for(const z of [-1.7,1.7]){
  B(st,ink,S.rear+.55,F+.002,z,.012,.004,1.16)
  B(st,ink,S.front-.52,F+.002,z,.012,.004,1.15)
 }
 // Fine perforations in the grey two-level storage racks.
 const screen=canvasTex(128,128,(ctx,w,h)=>{
  ctx.fillStyle='#3f4143';ctx.fillRect(0,0,w,h)
  for(let j=0;j<h;j+=8)for(let i=0;i<w;i+=8){
   ctx.fillStyle='#222427';ctx.beginPath();ctx.arc(i+(j%16?2:6),j+4,2.35,0,pi*2);ctx.fill()
  }
 })
 screen.wrapS=screen.wrapT=T.RepeatWrapping;screen.repeat.set(6,2)
 const meshM=new T.MeshStandardMaterial({map:screen,roughness:.71})
 for(const x of S.shelves){
  B(st,meshM,x,lip+1.134,S.binZ+.181,2.39,.637,.008)
  for(const y of [.81,1.13,1.45])for(let n=0;n<=10;n++)
   B(st,darkSteel,x-1.2+.24*n,lip+y,S.binZ-.216,.01,.01,.009)
 }
 // Midway scenery visible through the open side of the station.
 const wood=M(0x925c40,.82,.03),tin=M(0x605650,.68,.32)
 for(const [x,z] of [[-6,17],[13,22]]){
  B(st,wood,x,1.7,z,8,3.4,5)
  for(let i=0;i<40;i++)B(st,0x634637,x-3.9+i*.2,1.7,z-2.51,.025,3.4,.034)
  for(const d of [-1,1])B(st,tin,x,3.91,z+d*1.38,8.6,.153,3.04).rotation.x=d*.404
  sign(st,x,2.922,z-2.536,4.73,.58,[x<0?'DORNEY PARK':'REFRESHMENTS'],'#243c48','#f7ede1',pi)
  for(const dx of [-2.8,0,2.8]){
   B(st,tin,x+dx,1.084,z-2.819,2.084,.078,.639)
   for(let k=0;k<9;k++)B(st,k%2?white:orange,x+dx-.96+k*.24,2.57,z-2.885,.239,.043,.786).rotation.x=-.26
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
