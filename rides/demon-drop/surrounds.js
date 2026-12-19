// Scenery in the tower photographs. Only the silhouette of the neighbouring
// coaster is modelled here. It is scenery and has no effect on park capacity.
export function surrounds(world,{B,beam,slab,flora,concrete}){
 for(const [i,[x,z,h]] of [[-14,-7,11],[-10,4,9],[-7,14,13],[4,11,9],[12,12,8],
  [18,10,10],[27,13,12],[37,11,9],[47,12,10],[57,6,10],[59,-7,8],[-3,-17,9],
  [6,-21,8],[15,-20,10],[23,-24,10],[39,-19,8],[50,-21,10]].entries())flora.tree(x,0,z,h,i%5)
 for(let i=0;i<14;i++)flora.bush(2+i*2,.62,8,1.45,.87,1.13)
 slab(-10,4,4,9);slab(-11,65,16,19)
 // Corrugated utility shed, shallow pitched roof, fascia and vent.
 const blue=0x277792,roof=0x465162
 B(world,blue,-2,1.46,7.5,6,2.92,4)
 for(let i=0;i<=40;i++)B(world,0x346c86,-5+i*.15,1.46,5.493,.046,2.9,.035)
 for(const d of [-1,1]){
  B(world,roof,-2,3.183,7.5+d*1.113,6.54,.143,2.335).rotation.x=d*.303
  for(let j=0;j<12;j++)B(world,0x3d4855,-2,3.615-j*.059,7.5+d*j*.189,6.55,.032,.036)
  B(world,0x22617b,-2,2.93,7.5+d*1,6,.64,2).rotation.x=d*.303
 }
 B(world,0x264055,1.02,1.18,7.48,.064,2.36,1.38)
 B(world,0xadb4b4,1.07,1.15,7.96,.05,.093,.18)
 for(let i=0;i<8;i++)B(world,0x334455,1.067,1.67+i*.055,7.48,.062,.032,.77)
 // Approximate midway beyond the photographed structure. Keep the
 // through path and the return camera clear of roofs and tree crowns.
 slab(35,114,-15,-10);slab(65,72,-46,54)
 for(const x of [37,44,51,58]){
  for(const z of [-15.4,-10.7]){
   for(const dx of [-.76,.76])B(world,0x26383c,x+dx,.25,z,.095,.48,.43)
   for(let i=0;i<4;i++)B(world,0x996d45,x,.5,z+i*.105,1.84,.042,.085)
  }
  beam(world,0x2f3943,[x,0,-15.6],[x,3.25,-15.6],.073,.073,{round:true})
  beam(world,0x2f3943,[x,3.25,-15.6],[x,3.25,-15],.062,.062,{round:true})
  B(world,0xe7ebe1,x,3.14,-15,.36,.19,.36)
 }
 for(const [index,[x,z,w,d]] of [[39,-24,12,8],[57,-24,11,8],[83,-22,13,10],[83,5,14,13],[94,35,24,16],[104,-4,15,13],[24,47,18,10],[8,56,13,16],[-13,36,20,14],[-28,-20,14,16]].entries()){
  const h=3.4+index%3
  B(world,[0xd3c3a7,0x9bb4ba,0xcab298][index%3],x,h/2,z,w,h,d)
  for(const sign of [-1,1]){
   B(world,index%2?0x485866:0x784b44,x,h+d*.068,z+sign*d*.25,w+.65,.14,d*.54+.24).rotation.x=sign*.265
   for(let k=0;k<12;k++){
    const u=x+w*((k+.5)/12-.5)
    B(world,k%2?0xbe3735:0xece3d8,u,2.65,z+sign*(d*.5+.6),w/12,.1,1.42).rotation.x=.33*sign
    if(k%2)B(world,0x2f4756,u,1.35,z+sign*(d*.5+.015),w/13,1.85,.07)
   }
  }
  B(world,0x758490,x+.75,h+d*.15,z,1.8,.58,1.16)
 }
 for(let i=0;i<48;i++){
  const a=i*2.4
  flora.tree(24+Math.cos(a)*(86+i%4*9),0,Math.sin(a)*(62+i%5*8),9+i%7,i%5)
 }
 // Dark slatted bins near the pavilion and the exit walkway.
 for(const [x,z] of [[33.9,-14],[23.8,5.6],[5.3,-7]]){
  for(let i=0;i<16;i++){
   const a=i*Math.PI/8
   B(world,0x27343a,x+.31*Math.cos(a),.44,z+.31*Math.sin(a),.055,.86,.096).rotation.y=-a
  }
  B(world,0x46515a,x,.86,z,.65,.065,.65)
  B(world,0x161f22,x,.898,z,.38,.018,.26)
 }
 // Paired tubular rails on red cross ties above pale round supports.
 const path=t=>[t*120-45,10.5+5.9*Math.sin(t*10)+1.75*Math.cos(t*17),27+6*Math.cos(t*8)]
 const round={round:true,r:.58,m:.3,shadow:false}
 for(let i=0;i<160;i++){
  const [x,y,z]=path(i/160),[u,v,w]=path((i+1)/160)
  for(const d of [-.64,.64])beam(world,0xb82828,[x,y,z+d],[u,v,w+d],.085,.085,round)
  beam(world,0x902a27,[x,y-.48,z],[u,v-.48,w],.229,.229,round)
  beam(world,0xad3326,[x,y-.075,z-.72],[x,y-.075,z+.72],.125,.125)
  B(world,0x963129,x,y-.28,z,.13,.4,.178)
  if(i%9===0){
   beam(world,0xeee7da,[x,0,z],[x,y-.6,z],.34,.34,round)
   B(world,concrete,x,.32,z,1.27,.64,1.27)
   if(y>12)beam(world,0xe5e2d8,[x,.12,z+4],[x,y*.8,z],.205,.205,round)
  }
 }
}
