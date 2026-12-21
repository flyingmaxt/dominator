// Fixed station approach. Use the same pavement limits as the guest route.
import * as T from 'three'
import {station} from './sim.js'
import {yard,apron,queueY} from './queue.js'
export function buildApproach(st,{B,M,beam,paving,silver}){
 const {cross,back,near,edge,width,runs}=yard
 const orange=M(0xf99021,.49,.24),iron=M(0x202128,.58,.37),white=M(0xd9d7ce)
 function rail(x,z,u,v,mat){
  const a=queueY(x,z),b=queueY(u,v),l=Math.hypot(u-x,v-z)
  const round=mat===silver,black=mat===iron,h=black?1.68:1.045
  for(const y of round?[.39,.72,h]:[.16,black?h-.16:h]){
   beam(st,mat,[x,y+a,z],[u,y+b,v],.043,.043,{round})
  }
  const n=Math.ceil(l/1.82),step=round?1:Math.ceil(l/n/.126)
  for(let i=0;i<=n*step;i++){
   const t=i/(n*step),bx=x+(u-x)*t,bz=z+(v-z)*t,by=a+t*(b-a)
   const big=i%step===0,w=big?.052:.021
   const height=h+(big&&black?.1:0)
   beam(st,mat,[bx,by+(big||black?0:.15),bz],[bx,by+height,bz],w,w,{round})
   if(big)B(st,mat,bx,by+.021,bz,.102,.042,.102)
  }
 }
 // Level return lanes. Dividers stop one lane short on alternating
 // ends. A continuous handrail across these gaps would block the turn.
 const left=back-.64,right=near+.64,far=edge+width*runs
 B(st,paving,(left+right)/2,-.04,(edge+far)/2,right-left,.14,far-edge)
 for(let i=0;i<=runs;i++){
  const z=edge+i*width
  const skipLeft=i>0&&i%2===0,skipRight=i%2===1
  rail(left+(skipLeft?width:0),z,right-(skipRight?width:0),z,silver)
 }
 rail(right,edge,right,far,silver)
 rail(left,edge+width,left,far-width,silver)
 B(st,paving,left+3,-.04,far+1.46,6,.14,2.92)
 rail(left,far-width,left,far+2.42,iron)
 rail(left,far+2.42,left+5.72,far+2.42,iron)
 rail(left+width,far,left+5.63,far,iron)
 // Covered turn beneath the elevated rear track and its narrow metal roof.
 const zMid=edge+width*.5
 B(st,paving,(cross+left)/2,-.04,zMid,left-cross,.14,width)
 B(st,paving,cross,-.04,0,1.82,.14,14.26)
 for(const d of [-1,1]){
  rail(cross+.83*d,-6.38+.65*d,cross+.83*d,zMid-width*.5*d,iron)
  rail(cross+.83*d,zMid-width*.5*d,left,zMid-width*.5*d,silver)
  for(let i=-6;i<=6;i+=3)B(st,iron,cross+d*.825,1.54,i,.074,3.08,.074)
  B(st,white,cross+d*.59,3.19,0,1.25,.083,14.51).rotation.z=-d*.16
  for(let i=-7;i<=7;i+=.17)B(st,white,cross+d*.59,3.235,i,1.25,.035,.03).rotation.z=-d*.16
 }
 B(st,white,cross+2,3.035,0,2.2,.123,4.4)
 // Orange pickets from the covered turn up the ramp to the back row.
 B(st,paving,(cross-23)/2,-.04,-6.38,-23-cross,.14,1.65)
 B(st,paving,-21.5,-.044,-5.31,4.12,.14,3.91)
 const run=apron+20
 B(st,paving,-20+run/2,.068,-4.225,Math.hypot(run,.22),.144,2.37).rotation.z=Math.atan2(.22,run)
 for(const d of [-1,1]){
  rail(cross+.83*d,-6.38+.65*d,-23,-6.38+.65*d,orange)
  rail(-23,-6.38+.65*d,-20,-4.225+d*1.125,orange)
  rail(-20,-4.225+d*1.125,apron,-4.225+d*1.125,orange)
 }
 const load=station.areas[0]
 rail(apron,-3.1,load.x0,load.z0,orange)
 rail(-20,-4.225,apron,-4.225,silver)
 rail(apron,-5.35,station.block.x0,-5.35,orange)
 // Rear gravel enclosure and exterior switchback boundary.
 for(const d of [-1,1]){
  rail(-26.41,2.455*d,-28,3.07*d,iron)
  rail(-28,3.07*d,-44.72,3.07*d,iron)
  rail(-44.72,3.07*d,-44.72,0,iron)
 }
 rail(left+6,far+.42,right+.42,far+.42,iron)
 rail(right+.42,far+.42,right+.42,4.45,iron)
 rail(left,edge-.35,right,edge-.35,iron)
 // Two outward-facing monitors on black poles at the return.
 for(const d of [-1,1]){
  const z=d*2.86
  B(st,iron,-19,1.53,z,.088,3.06,.088)
  B(st,iron,-19,2.68,z,1.38,.82,.112)
  B(st,0x384047,-19,2.68,z+d*.06,1.29,.732,.018)
  B(st,iron,-19,2.61,z-d*.126,.52,.47,.154)
 }
 // Service lane outside the rear return. POV at 28.6 s shows the
 // screened fence, curb, cones and pole lights along the queue.
 const road=M(0x484a4e,.94,.02),screen=M(0x28413f,.86,.03)
 B(st,road,-33,-.036,-11.88,39,.101,4.62)
 B(st,white,-33,.024,-9.55,39,.098,.163)
 B(st,screen,-33,.93,-9.4,36,1.82,.035)
 for(let x=-51;x<=-15;x+=2.25){
  B(st,iron,x,.97,-9.4,.063,1.94,.069)
  const cone=new T.Mesh(new T.CylinderGeometry(.033,.154,.55,12),orange)
  cone.position.set(x,.315,-10.42);st.add(cone)
  B(st,iron,x,.037,-10.42,.369,.048,.369)
  beam(st,white,[x,.334,-10.42],[x,.409,-10.42],.176,.176,{round:true})
 }
 B(st,orange,-33,.021,-10.42,36,.008,.055)
 for(const x of [-39,-29,-19]){
  for(const z of [5.24,13.53]){
   B(st,iron,x,2.12,z,.075,4.24,.075)
   B(st,iron,x,4.28,z,.32,.141,.426)
   B(st,white,x,4.2,z,.28,.022,.39)
  }
 }
 // Alternating canvas wedges on the round shade beyond the return
 // roof and the curving miniature railway in the rear POV at 32 s.
 B(st,paving,-52,-.055,0,11,.151,18)
 beam(st,iron,[-53,0,1],[-53,3.9,1],.132,.132,{round:true})
 const red=M(0xb93621,.67,.06),stone=M(0x827b72,.96,.01)
 for(let i=0;i<16;i++){
  const wedge=new T.Mesh(new T.ConeGeometry(2.58,1.29,3,1,true,i*Math.PI/8,Math.PI/8),i%2?orange:red)
  wedge.position.set(-53,3.35,1);st.add(wedge)
 }
 const at=(u,r,h)=>[-44+r*Math.cos(u),h,r*Math.sin(u)]
 for(let i=0;i<100;i++){
  const a=1.72+i*.019,b=a+.019
  const [x,y,z]=at((a+b)/2,13.35,.034)
  B(st,stone,x,y,z,1.24,.086,.28).rotation.y=-(a+b)/2
  beam(st,iron,at(a,12.86,.093),at(a,13.84,.093),.088,.062)
  for(const r of [13.01,13.69])beam(st,silver,at(a,r,.146),at(b,r,.146),.051)
 }
 // A row of fabric banners next to the midway.
 for(let i=0;i<6;i++){
  const x=-33+i*4.25,z=12.55
  beam(st,silver,[x,0,z],[x,5.3,z],.068,.068,{round:true})
  const cloth=new T.PlaneGeometry(.78,2.16,8,8),pos=cloth.attributes.position
  for(let j=0;j<pos.count;j++){
   const u=pos.getX(j)+.39,y=pos.getY(j)
   pos.setXYZ(j,u,y-u*.21,u*.27*Math.sin(7*u+y))
  }
  cloth.computeVertexNormals()
  const banner=new T.Mesh(cloth,new T.MeshStandardMaterial({color:[0xf79418,0x1493c8,0xffd333][i%3],side:T.DoubleSide}))
  banner.position.set(x,4,z);st.add(banner)
 }
}
