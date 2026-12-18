import {lotPoint} from './queue.js'
import {feeder} from './platform.js'
// Local metres, +Z towards the operator building. The five main canopy centres
// and two smaller shelters are fitted to the PEMA orthoimagery. Hidden runs
// under the fabric and connections to the gates are reconstructed.
import * as T from 'three'
export function site(p,{box,cyl,rod,group,face,textMat,mesh,pad,ball,rand,shade,decal,roofs,bushAt=()=>{},treeAt=()=>{}}){
 const white=0xecefe9,dark=0x283646,chrome=0x94a1aa,red=0xcb3841,teal=0x119b97,pi=Math.PI
 const room=group(p,-.16,0,7.94)
 box(room,0x676f73,0,-.157,0,8.94,.32,3.44)
 // The roof stops short of the front wall. Raked glazing runs from the window
 // head up and back over both desks, so the operators can follow the car to the top.
 const rake=-.36,head=1.95,top=2.9,run=rake+1.68,slope=Math.atan2(top-head,run),span=Math.hypot(top-head,run)
 box(room,0x263344,0,2.95,(rake+1.955)/2,9.46,.26,1.955-rake)
 box(room,white,0,2.776,(rake+1.935)/2,9.39,.115,1.935-rake)
 box(room,dark,0,2.93,rake,9.46,.32,.16)
 box(room,0xb1bac3,0,1.38,1.69,8.92,2.76,.12)
 for(let i=-12;i<=12;i++)box(room,0x465366,i*.358,3.09,(rake+1.9)/2,.027,.036,1.9-rake)
 const glass=new T.MeshPhysicalMaterial({color:0xbcdce7,opacity:.073,roughness:.06,transparent:true,depthWrite:false})
 const profile=new T.Shape()
 profile.moveTo(-1.715,0);profile.lineTo(1.715,0);profile.lineTo(1.715,2.83);profile.lineTo(rake,2.83);profile.lineTo(-1.715,head-.02);profile.closePath()
 const wall=new T.ExtrudeGeometry(profile,{depth:.096,bevelEnabled:false}).rotateY(-pi/2).translate(.048,0,0)
 for(let side of [-1,1]){
  mesh(room,wall,white,4.42*side,0,0)
  box(room,0x48545d,4.355*side,1.23,.47,.05,2.46,1.1)
  box(room,chrome,4.31*side,1.08,.79,.07,.068,.26)
  box(room,0x47525c,side*2.28,2.67,.38,.42,.09,1.3)
  box(room,new T.MeshBasicMaterial({color:0xfff9e8}),side*2.28,2.614,.38,.37,.023,1.24)
 }
 box(room,0xced8dd,0,.45,-1.68,8.88,.9,.106)
 box(room,dark,0,.92,-1.68,8.89,.06,.169)
 box(room,0x374352,0,.063,-1.68,8.93,.126,.131)
 box(room,glass,0,1.45,-1.685,8.82,1,.012).castShadow=false
 const raked=box(room,glass,0,(head+top)/2,(rake-1.68)/2,8.82,.012,span);raked.rotation.x=-slope;raked.castShadow=false
 box(room,white,0,head,-1.68,8.9,.075,.12)
 for(let x of [-4.4,-2.62,-.94,.94,2.62,4.4]){
  box(room,white,x,1.45,-1.68,.072,1,.113)
  box(room,white,x,(head+top)/2,(rake-1.68)/2,.064,.08,span).rotation.x=-slope
 }
 for(let i=-36;i<=36;i++)box(room,white,i*.12,.5,-1.744,.025,.74,.022)
 const board=group(room,0,3.36,rake+.1)
 box(board,dark,0,0,.03,1.98,.5,.05)
 for(const x of [-.7,.7])box(board,dark,x,-.21,.05,.05,.32,.05)
 face(board,textMat('RIDE OPERATIONS','#142f4f','#fff'),0,0,-.004,1.86,.41).rotation.y=pi
 box(room,dark,0,.48,.82,.81,.96,.66)
 box(room,chrome,0,.99,.82,.87,.069,.72)
 for(let j=0;j<5;j++)box(room,chrome,0,.135+j*.18,.481,.695,.02,.042)
 box(p,0xbebbb1,0,-.351,0,32,.21,31)
 // Rotated paved apron, bordering hedge and queue switchbacks
 const a=.997,c=Math.cos(a),s=Math.sin(a)
 const pt=lotPoint
 const lot=group(p,15.7,-.235,-7.9);lot.rotation.y=-a
 box(lot,0xc5bfb4,0,-.085,-1.64,20.3,.17,10.64)
 for(let j=-4;j<=4;j++)box(lot,0x979587,j*2.21,.002,-1.6,.015,.007,10.52)
 for(let j=0;j<44;j++){
  const u=-7.2+j*.402
  bushAt(lot,u,.38,2.66,.34,.3+rand()*.12,.33)
  box(lot,0xa39f8f,u,.066,2.66,.41,.15,.8)
 }
 box(lot,0xbbb6ac,14.13,-.092,-2.96,8.1,.17,8.04)
 box(p,0xbebbb1,9,-.327,-17.85,9.67,.17,4.76)
 box(lot,0xbab7af,-5.56,-.10,4.26,9.96,.17,2.12)
 // The approach begins under two shaded openings at the edge of the midway.
 box(lot,dark,16.58,2.95,-3.04,2.96,.22,7.98)
 box(lot,white,16.58,2.79,-3.04,2.88,.1,7.9)
 box(lot,0x334451,17.98,1.39,-3.04,.14,2.8,7.9)
 for(const v of [-6.84,-3.07,.72]){
  box(lot,0xe3ded2,16.53,1.39,v,2.75,2.78,.28)
  for(let j=0;j<4;j++)bushAt(lot,14.96-j*.54,.62,v,.44,.6,.46)
 }
 function awning(x,z,yaw,color,half=1.86){
  const q=group(p,x,-.233,z);q.rotation.y=yaw
  const top=group(roofs,x,-.233,z);top.rotation.y=yaw
  shade(p,x,-.223,z,half*2.9,half*2.9)
  const fabric=decal((ctx,w,h)=>{
   for(let i=0;i<14;i++){ctx.fillStyle=i%2?'#f6f5e9':color===red?'#c73340':'#0da09e';ctx.fillRect(i*w/14,0,w/14+1,h)}
   for(let i=0;i<24;i++){ctx.fillStyle='rgba(0,0,0,.046)';ctx.fillRect(0,h-i, w,1)}
  },448,224)
  for(let k=0;k<4;k++){
   const edge=group(q);edge.rotation.y=k*pi/2
   cyl(edge,white,half-.045,1.49,half-.045,.05,2.98)
   cyl(edge,chrome,half-.045,.1,half-.045,.083,.2)
   rod(edge,white,.039,[-half,2.9,half],[half,2.9,half])
   rod(edge,white,.037,[half,2.91,half],[0,3.96,0])
   rod(edge,white,.029,[half,2.19,half],[half-.72,2.9,half])
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute([-half,3,half,half,3,half,0,4.08,0],3))
   geo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));geo.computeVertexNormals()
   const roof=group(top);roof.rotation.y=edge.rotation.y
   mesh(roof,geo,fabric)
   face(roof,fabric,0,2.9,half+.008,half*2,.21)
  }
  ball(top,white,0,4.094,0,.07,.065,.07)
 }
 for(const u of [-2.27,4.2])awning(...pt(u,-3.84),-a,red)
 for(const u of [-5.9,0,5.8])awning(...pt(u,.01),-a,teal)
 awning(12.47,2.79,-.32,red,1.71)
 awning(11.61,7.04,-.32,teal,1.69)
 function rail(points){
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[xx,zz]=points[i],n=Math.ceil(Math.hypot(xx-x,zz-z)/1.86)
   for(let j=0;j<=n;j++)cyl(p,white,x+(xx-x)*j/n,.295,z+(zz-z)*j/n,.036,1.076)
   for(let h of [-.04,.416,.834])rod(p,white,.034,[x,h,z],[xx,h,zz])
  }
 }
 for(let x of [-8.73,8.73]){
  for(let d of [-1,1])rail([[x+d*.91,6.05],[x+d*.91,9.45]])
  const exit=group(p,x-.92,0,8.16)
  cyl(exit,white,0,.95,0,.035,2.35)
  face(exit,textMat('ALTERNATE ACCESS','#114e83','white'),0,1.52,0,1.32,.23)
  face(exit,textMat('EXIT','#106849','white'),0,1.85,0,.85,.26).rotation.y=pi
 }
 for(let v of [-3.84,.01]){
  for(let j=0;j<4;j++){
   const z=v+(j-1.5)*1.16
   rail([pt(j===1?-6.86:-8.1,z),pt(j===2?6.89:8.1,z)])
  }
  rail([pt(-8.1,v-1.74),pt(-8.1,v+.58)])
  rail([pt(8.1,v-.58),pt(8.1,v+1.74)])
 }
 for(const drop of [false,true]){
  const lane=feeder(drop)
  const angles=lane.slice(1).map(([x,z],i)=>Math.atan2(z-lane[i][1],x-lane[i][0]))
  angles.unshift(angles[0]);angles.push(a)
  for(const d of [-1,1]){
   const edge=lane.map(([x,z],i)=>{
    if(i===lane.length-1)return [x-d*s*.58,z+d*c*.58]
    const near=angles[i],far=angles[i+1],scale=d*(i===0?.84:i===lane.length-1?.58:.71)/(1+Math.cos(far-near))
    return [x-(Math.sin(near)+Math.sin(far))*scale,z+(Math.cos(near)+Math.cos(far))*scale]
   })
   rail(edge)
  }
 }
 for(let i=0;i<48;i++){
  const x=-9+i*.29
  bushAt(p,x,.28,-10.85,.38,.48+rand()*.22,.55)
 }
 for(let x of [-10,-6,1]){
  treeAt(p,x,-.32,-12,7.4)
 }
 // Broad entrance truss viewed from the midway
 const sign=group(lot,8.9,0,-1.86);sign.rotation.y=pi/2
 for(let d of [-1,1]){
  for(let z of [-.24,.24])cyl(sign,white,d*4.16,1.94,z,.081,3.88)
  for(let j=0;j<8;j++)rod(sign,white,.033,[d*4.16,j*.46,(j%2?1:-1)*.24],[d*4.16,(j+1)*.46,(j%2?-1:1)*.24])
  for(let h of [2.92,3.88])rod(sign,white,.079,[-4.27,h,d*.24],[4.27,h,d*.24])
  face(sign,textMat(d<0?'↓  TURBO DROP':'SPACE SHOT  ↑',d<0?'#057e7c':'#c72231','#fff'),d*2.12,2.6,.22,3.38,.524)
 }
 for(let j=0;j<14;j++)rod(sign,white,.044,[-4.2+.6*j,j%2?3.88:2.92,.22],[-3.6+.6*j,j%2?2.92:3.88,.22])
 const logo=decal((ctx,w,h)=>{
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)
  ctx.strokeStyle='#e8ad22';ctx.lineWidth=15;ctx.strokeRect(5,5,w-10,h-10)
  ctx.textAlign='center';ctx.font='italic 1000 157px Arial';ctx.fillStyle='#173a8c';ctx.fillText('DOMINATOR',w/2,184,1080)
  ctx.fillStyle='#018981';ctx.fillText('↓',132,174);ctx.fillStyle='#ca293b';ctx.fillText('↑',w-132,174)
 },1536,256)
 const rule=group(sign,0,0,.34)
 cyl(rule,white,0,.95,0,.043,1.9)
 box(rule,0xefbd43,0,1.219,0,.64,.055,.07)
 face(rule,textMat('48 IN MINIMUM','#0c324b','white'),0,1.44,.05,1.2,.27)
 face(rule,textMat('SECURE LOOSE ITEMS','#0c324b','white'),0,1.74,.05,1.2,.21)
 face(sign,logo,0,3.49,.33,7.75,1.18)
}
