// Fabricated members and stair flights. Static pieces go through view.batch.
import * as T from 'three'
import {logo} from './artwork.js'
const pi=Math.PI,V=(...v)=>new T.Vector3(...v)
export function structure({B,beam,M,wheel,canvasTex,towerC,trackC,galv,metal,concrete}){
 const edge=0x3bbdc0,deep=0x147a7e,joint=0x1c9497,steel=0x555a60
 const bolt=M(0x879298,.43,.59,metal),hex=new T.CylinderGeometry(1,1,1,6)
 const line=(p,c,a,b,r=.021)=>beam(p,c,a,b,r,r,{round:true,shadow:false})
 const nut=(p,x,y,z,r=.016,dir='z')=>{
  const o=new T.Mesh(hex,bolt);o.position.set(x,y,z);o.scale.set(r,r,r)
  if(dir==='z')o.rotation.x=pi/2
  if(dir==='x')o.rotation.z=pi/2
  p.add(o)
 }
 function flange(p,a,b,w,d,color=towerC,normal=[0,0,1]){
  const v=V(...b).sub(V(...a)),mid=V(...b).lerp(V(...a),.5)
  const l=v.length(),u=v.normalize(),x=u.clone().cross(V(...normal)).normalize(),z=x.clone().cross(u)
  const g=new T.Group();p.add(g);g.position.copy(mid);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,u,z))
  B(g,color,0,0,0,w,l,d*.14)
  for(const s of [-1,1])B(g,color,s*w*.445,0,0,w*.11,l,d)
 }
 function handrail(p,x,y,z,X,Y,Z,col=edge){
  const len=Math.hypot(x-X,z-Z),n=Math.ceil(len/1.35)
  for(const h of [.5,1.02])line(p,col,[x,y+h,z],[X,Y+h,Z],.026)
  for(let j=0;j<=n;j++){
   const f=j/n,u=x+(X-x)*f,v=y+(Y-y)*f,w=z+(Z-z)*f
   line(p,col,[u,v,w],[u,v+1.025,w],.024)
  }
 }
 function crown(p,{x0,x1,z0,deckY,H,levels,top,dropX,liftX}){
  const mid=(x0+x1)/2
  for(const x of [x0,x1])for(const d of [-1,1]){
   const z=d*z0
   for(const y of levels){
    B(p,joint,x,y,z+d*.194,.39,.48,.035)
    B(p,edge,x,y+.187,z+d*.218,.388,.045,.025)
    for(const u of [-.117,.117])for(const v of [-.147,.147])nut(p,x+u,y+v,z+d*.217,.022)
   }
   B(p,deep,x,.543,z,.53,.094,.55)
   for(const u of [-1,1])for(const v of [-1,1])nut(p,x+u*.23,.603,z+v*.219,.039,'y')
  }
  for(let i=1;i<levels.length;i++){
   const a=levels[i-1]+.086,b=levels[i]-.086
   for(const d of [-1,1]){
    flange(p,[x0,a,z0*d],[x1,b,z0*d],.126,.098)
    flange(p,[x0,b,(z0+.095)*d],[x1,a,(z0+.095)*d],.126,.09)
    flange(p,[x0,levels[i],z0*d],[x1,levels[i],z0*d],.225,.172)
    flange(p,[x0,a,z0*d],[x0,b,-z0*d],.13,.1,towerC,[1,0,0])
    if(i>1&&i<levels.length-1)flange(p,[x1,a,z0*d],[x1,b,-z0*d],.12,.102,deep,[1,0,0])
    if(i%2)B(p,edge,mid,(a+b)/2,d*(z0+.16),.22,.22,.024)
   }
   for(const x of [x0,x1])flange(p,[x,levels[i],-z0],[x,levels[i],z0],.21,.19,towerC,[1,0,0])
  }
  // Keep the lower car envelope clear. Short knees brace the portal
  // outside the 3.32 m cabin instead of an X across the incoming track.
  for(const sign of [-1,1]){
   flange(p,[x1,2.62,z0*sign],[x1,3.55,1.65*sign],.15,.13,deep,[1,0,0])
   for(let y=1.1;y<top-.3;y+=.72){
    B(p,steel,x0+.37,y,sign*1.78,.13,.14,.12)
    B(p,galv,x0+.33,y+.076,sign*1.78,.2,.027,.14)
   }
  }
  for(const z of [-1.97,1.97]){
   B(p,deep,mid,H/2,z,.14,H,.14)
   for(const u of [-.08,0,.08])line(p,galv,[x0+.32,.45,z+u],[x0+.32,deckY,z+u],.033)
   for(const y of levels)B(p,joint,x0+.15,y,z,.51,.065,.38)
  }
  // Open grated runs, reversing at projecting landings on the right face.
  const mesh=canvasTex(256,128,(g,w,h)=>{
   g.fillStyle='#9eb4b9'
   for(let i=0;i<w;i+=8)g.fillRect(i,0,3,h)
   for(let i=0;i<h;i+=28)g.fillRect(0,i,w,4)
  })
  mesh.wrapS=mesh.wrapT=T.RepeatWrapping;mesh.repeat.set(1.4,1)
  const grate=new T.MeshStandardMaterial({color:0x6cc3c5,map:mesh,roughness:.58,metalness:.38,alphaTest:.36,side:T.DoubleSide})
  const z=-z0-.79,n=8,h=(top-.46)/n,L=x0-.32,R=x1+.32
  for(let i=0;i<=n;i++){
   const y=.46+h*i,d=i%2?1:-1,x=d>0?R:L,u=x+d*.602
   B(p,grate,u,y,z,1.25,.062,1.19)
   B(p,deep,u,y-.095,z,1.15,.12,.11)
   // Drain slots and riser brackets at the exposed landing ends.
   for(const side of [-1,1])nut(p,u+d*.54,y-.1,z+side*.6,.034)
   for(const side of [-1,1]){
    B(p,towerC,u,y-.115,z+side*.55,1.29,.18,.086)
    beam(p,deep,[d>0?x1:x0,y-1.11,-z0],[u,y-.172,z+side*.54],.105,.095)
    handrail(p,x,y,z+side*.55,x+1.2*d,y,z+side*.55)
   }
   handrail(p,x+1.2*d,y,z-.55,x+1.2*d,y,z+.55)
   if(i===n)break
   const X=d>0?L:R
   for(const a of [-.525,.525]){
    flange(p,[x,y-.085,z+a],[X,y+h-.085,z+a],.18,.078)
    handrail(p,x,y,z+a,X,y+h,z+a)
   }
   for(let k=0;k<21;k++){
    const t=(k+.5)/21
    B(p,edge,x+(X-x)*t,y+h*t,z,.22,.044,1.05)
    B(p,deep,x+(X-x)*t+d*.102,y+h*t-.032,z,.028,.048,1.05)
   }
  }
  // Cantilevered release bay. The lip is beyond the footboard. A clear
  // opening runs from the vertical guides right out to this crossmember.
  const nose=dropX+2.18,back=x0-.85,span=nose-back
  flange(p,[nose,top-.22,-2.94],[nose,top-.22,2.94],.31,.21,deep,[1,0,0])
  B(p,edge,nose,top-.04,0,.162,.075,5.9)
  B(p,steel,nose,top+.32,0,.115,.084,3.78)
  B(p,joint,nose+.088,top+.16,0,.032,.37,.48)
  for(const d of [-1,1]){
   const z=d*2.38
   B(p,grate,back+span/2,top-.058,z,span,.07,1.03)
   for(const v of [d*1.88,d*2.86])flange(p,[back,top-.22,v],[nose,top-.22,v],.29,.128)
   handrail(p,back,top,d*2.86,nose,top,d*2.86)
   handrail(p,nose,top,d*2.86,nose,top,d*1.88)
   for(let i=0;i<=6;i++)B(p,deep,back+i*span/6,top-.21,z,.105,.19,1.07)
   flange(p,[x1,top-1.78,z],[nose-.28,top-.32,z],.163,.14,deep)
   flange(p,[x1,deckY-.2,z],[dropX+.62,top+2.33,z],.163,.14)
   B(p,joint,nose,top-.19,z+d*.56,.34,.34,.04)
   for(const u of [-.11,.11])for(const v of [-.094,.094])nut(p,nose+u,top-.19+v,z+d*.59,.019)
   B(p,steel,nose,top+.17,d*1.89,.087,.36,.09)
   B(p,deep,dropX-.21,top+2.8,d*1.87,.45,.4,.47)
   flange(p,[dropX-.21,deckY-.07,0],[dropX-.21,top+2.69,d*1.94],.16,.14,deep,[1,0,0])
   for(const x of [x0,x1,dropX+.62]){
    B(p,towerC,x,(deckY+top)/2,z,.17,deckY-top,.19)
    B(p,steel,x,top+2.68,z*.74,.4,.29,.39)
   }
   flange(p,[x0,top+2.66,z*.63],[dropX+.72,top+2.66,z*.63],.188,.198,deep)
   for(let x=liftX;x<dropX+.4;x+=.38)wheel(p,steel,x,top+2.585,z*.604,.093,.132)
   B(p,steel,mid,deckY+.37,d*.82,1.85,.71,.64)
   for(const u of [-1,1])wheel(p,galv,mid+u*.82,deckY+.64,d*.82,.42,.38,'x')
  }
  const length=x1-x0+1.42,width=2*z0+.47
  const panel=canvasTex(1200,360,(g,w,h)=>{
   g.fillStyle='#113e55';g.fillRect(0,0,w,h)
   for(let i=0;i<w;i+=16){g.fillStyle='#286780';g.fillRect(i,0,8,h);g.fillStyle='#0b2b42';g.fillRect(i+9,0,4,h)}
   logo(g,40,38,1120,288)
  })
  const trim=M(deep,.44,.34)
  B(p,trim,mid,39.66,0,length+.19,.105,width+.17)
  for(const d of [-1,1]){
   B(p,towerC,mid,38.94,d*width*.5,length,1.46,.084)
   for(let x=-length/2;x<length/2;x+=.103)B(p,deep,mid+x,38.94,d*(width*.5+.056),.049,1.45,.046)
   const sign=new T.Mesh(new T.PlaneGeometry(width,1.48),new T.MeshStandardMaterial({map:panel,roughness:.51,emissiveMap:panel,emissive:0x666666}))
   sign.position.set(mid+d*length/2,38.95,0);sign.rotation.y=pi/2*d;p.add(sign)
   for(const s of [-1,1]){
    const x=mid+d*(length/2-.15),z=s*(width/2-.13)
    B(p,towerC,x,37.83,z,.164,3.65,.164)
    beam(p,deep,[x,deckY,z],[x-d*1.65,38.33,z],.113,.124)
    B(p,steel,x,deckY-.14,z,.331,.163,.32)
    B(p,new T.MeshStandardMaterial({emissive:0xffebce}),x,deckY-.24,z,.3,.041,.26)
   }
  }
  return {grate}
 }
 return {crown,nut,flange,handrail,line}
}
