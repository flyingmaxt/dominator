// The launch track in three.js, from the piece behind the transfer track to
// where the pull-up begins: a pair of posts every meter with the rails on
// brackets outside them, two box beams between the posts, and in the trough
// between the beams the catch car with its ropes. In the gaps between beam
// and post stand the brake fins, which go down for a launch.
//
// Measured in a photograph taken from the front bridge in 2006 with a 200 mm
// lens, its camera solved from the rails and the storage track beside them:
// posts 1.00 m apart, .31 from the middle; beams from .10 to .235, .05 over
// the rails' tops; the trough .20 wide; fins .87 m long at .26, .15 to .19
// over the rails when up; the catch car 6.3 m long and as wide as the trough,
// its red head 45.03 to 45.78 along the ride's axis when home; the buffers,
// the air pipe and its straps (every 2 m), lamps every 6 m and the railing's
// height. From the scan of 2018: this cross-section runs all the way to the
// pull-up, with walkways on both sides 1.05 m under the rails. Estimates: the
// depth of beams and trough, where the paint changes after the first time, the
// valves' and the ropes' run, and what carries it beyond the first 45 m.
import * as T from 'three'
import {bx,cy,prep,extrude,tube} from '../../engine/along.js'
import {gauge,railR,many} from './steel.js'
import {sAt,ground,joints,bays,finSet,launchFins,launch} from './track.js'
import {cableOut} from './winch.js'

const V=(...a)=>new T.Vector3(...a),sides=[-1,1]
export const post={z:.31,w:.104,d:.12,foot:-1.1},walk={y:-1.05,left:[-.52,-1.38],right:[.66,1.66]}
// Green and turquoise by turns, as in the photographs of 2005 and 2006.
const paints=[[43.3,54.1,1],[54.1,63.4,0],[63.4,72.5,1],[72.5,81.6,0],[81.6,250.05,1]]
const last=bays.from+bays.n*bays.pitch

export function launchTrack(root,yard,st,S){
 const {B,beam,M}=st,{frameAt,offs,bar,sweep,rect,seat}=S,{greenM,greenS,tealM,tealS,navyM,navyS,chrome,zinc,dark,cable,concrete,railM,railT,rubber}=S
 const {blocks}=many(frameAt)
 const iron=S.paint(0x6b4632,{roughness:.72,metalness:.35},{scale:2.2,amount:.2,grime:[.5,.4,.34],seed:9}),red=S.paint(0xa8322b,{roughness:.55,metalness:.15},{scale:3,amount:.16,seed:2}),pit=M(0x17130f,.8,.2,null),black=M(0x101114,.62,.05,null),brown=M(0x6a4a3c,.6,.3,null),plate=M(0x8b9192,.5,.45,null),clamp=M(0xb3b7b4,.5,.3,null),box=M(0xbfc0b8,.55,.15,null),brass=M(0x9a8a5c,.4,.75,null),white=M(0xe9e9e6,.42,.05,null),cream=M(0xd9d3b8,.55,.02,null)
 const at=i=>bays.from+i*bays.pitch,all=Array.from({length:bays.n+1},(_,i)=>at(i)),mid=all.slice(0,-1).map(s=>s+bays.pitch/2)
 const green=s=>paints.find(([a,b])=>s<sAt(b))?.[2]??1,shades=[[1,greenM],[0,tealM]]
 const small=[]                                 // rows of small things, drawn only from near
 const detail=(mat,g,list,far,o={})=>{for(const m of blocks(root,mat,null,list.map(s=>Array.isArray(s)?s:[s,0,0,0]),{geometry:g,shadow:false,tile:20,...o}))small.push({m,far,c:m.boundingSphere.center,r:m.boundingSphere.radius})}

 // ---- Posts with their brackets and a tube across their feet; beams.
 const two=f=>prep(sides.flatMap(f))
 const frameG=prep([two(k=>[bx(post.d,1.17,post.w,0,-.535,k*post.z),bx(.12,.2,.07,0,-.13,k*.385),bx(.14,.03,post.w+.03,0,-1.03,k*post.z)]),cy(.05,.98,'z',0,-1.04,.05,9)])
 const beamG=two(k=>{const side=k<0?[[.1,-.3],[.1,.05],[.205,.05],[.235,.02],[.235,-.3]]:[[-.235,-.3],[-.235,.02],[-.205,.05],[-.1,.05],[-.1,-.3]],l=bays.pitch-.014;return [extrude(side,l).translate(0,0,-l/2).rotateY(Math.PI/2)]})
 for(const [on,mat] of shades){blocks(root,mat,null,all.filter(s=>green(s)===on).map(s=>[s,0,0,0]),{geometry:frameG});blocks(root,mat,null,mid.filter(s=>green(s)===on).map(s=>[s,0,0,0]),{geometry:beamG})}
 for(const [x0,x1,g] of paints){const a=sAt(x0),b=sAt(x1),mat=g?greenM:tealM
  for(const k of sides){root.add(bar(a,b,railR,-railR,k*gauge,g?railM:railT,{step:2.5,seg:12}),sweep(Math.max(a,bays.from-.3),b,rect(-1.14,-1.06,k*post.z-.05,k*post.z+.05),mat,{step:5}))}
  root.add(bar(Math.max(a,bays.from+.4),b,.085,-.93,.53,mat,{step:5,seg:12}))
 }
 // Clamps across from beam to post, covers over some of the joints, straps.
 detail(clamp,prep([two(k=>[bx(.036,.012,.19,0,.057,k*.265),bx(.085,.014,.075,0,.057,k*.19),bx(.06,.014,.045,0,.057,k*.34)]),two(k=>[cy(.009,.012,'y',-.022,.07,k*.19,5),cy(.009,.012,'y',.022,.07,k*.19,5),cy(.009,.012,'y',0,.07,k*.34,5)])]),all,62)
 for(const [on,mat] of shades)detail(mat,two(k=>[bx(.5,.012,.1,0,.056,k*.16)]),mid.filter((s,i)=>i%5===1&&green(s)===on),90)
 detail(brass,cy(.1,.03,'x',0,-.93,.53,14),all.filter((_,i)=>i%2),90)

 // ---- The trough.
 {
  const a=bays.from-.35,b=last
  for(const k of sides)root.add(sweep(a,b,rect(-.27,.03,k*.093-.006,k*.093+.006),black,{step:8}),sweep(a,b,rect(-.25,-.205,k*.045-.011,k*.045+.011),iron,{step:8}))
  root.add(sweep(a,b,rect(-.275,-.25,-.1,.1),pit,{step:8}))
  detail(pit,bx(.014,.05,.17,0,-.225,0),mid,70)
  // Under it, the rope's way back.
  for(const k of sides)root.add(bar(a,b,.014,-.72,k*.1,cable,{step:8,seg:6}))
  detail(dark,prep([cy(.07,.3,'z',0,-.79,0,12),two(k=>[bx(.06,.12,.02,0,-.83,k*.17)])]),all.filter((_,i)=>i%6===2),60)
 }
 // ---- The brakes: a plate in a foot with a row of bolts, in each gap. One
 // valve moves eight pairs, so they are one group each.
 const groups=Array.from({length:finSet.n},()=>{const g=new T.Group();root.add(g);return g})
 const finG=two(k=>[bx(.87,.222,.011,0,.052,k*.255)]),footG=two(k=>[bx(.85,.055,.03,0,-.035,k*.278)]),boltG=two(k=>Array.from({length:8},(_,i)=>cy(.011,.034,'y',-.37+i*.1057,.004,k*.279,5)))
 const bolts=groups.map((g,n)=>{
  const list=Array.from({length:8},(_,i)=>[mid[7+8*n+i],0,0,0]);blocks(g,plate,null,list,{geometry:finG,tile:1e9});blocks(g,dark,null,list,{geometry:footG,tile:1e9,shadow:false})
  const [m]=blocks(g,chrome,null,list,{geometry:boltG,tile:1e9,shadow:false});small.push({m,far:48,c:m.boundingSphere.center,r:m.boundingSphere.radius});return m
 })
 const fins=mid.slice(7,7+8*finSet.n)
 detail(brown,two(k=>[bx(.012,.25,.05,.42,-.05,k*.325)]),fins,60)
 detail(dark,two(k=>[cy(.03,.3,'y',0,-.52,k*.26,10),cy(.012,.2,'y',0,-.3,k*.26,6),bx(.09,.04,.1,0,-.69,k*.28)]),fins,80)
 // Air to every cylinder: a hose up each post from the pipe, a duct beside it.
 detail(black,prep([tube([[.07,-.88,.47],[.085,-.79,.395],[.03,-.66,.376],[.09,-.5,.376],[.05,-.34,.376],[.12,-.24,.37],[.3,-.34,.34],[.5,-.5,.29]],.0095,{seg:5,n:12}),...[-.25,-.47,-.69,-.9].map(y=>bx(post.d+.012,.011,post.w+.012,0,y,post.z))]),fins.map((_,i)=>at(7+i)),70)
 detail(clamp,bx(.03,.86,.022,.078,-.56,post.z+.03),all.filter((_,i)=>i>2),80)

 // ---- At the launch position: pads either side of the catch car's head, two
 // buffers, the ramp over the rope's pulley, boxes and the sensor bar.
 {
  const g=seat(launch.home,root),put=(list,mat,shadow=true)=>{const m=new T.Mesh(prep(list),mat);m.castShadow=shadow;m.receiveShadow=true;g.add(m)}
  put([two(k=>[bx(.85,.036,.1,-.3,.068,k*.165)])],black)
  put([two(k=>[bx(.85,.004,.022,-.3,.088,k*.143)])],brown,false);put([two(k=>[-.66,-.3,.06].map(x=>cy(.012,.01,'y',x,.088,k*.188,8)))],chrome,false)
  put([two(k=>[bx(.035,.2,.17,-.66,-.06,k*.17)]),two(k=>[cy(.06,.1,'x',-.72,-.07,k*.17,18)])],dark);put([two(k=>[cy(.05,.72,'x',-1.04,-.07,k*.17,20)])],plate)
  put([two(k=>[bx(.07,.02,.07,-.62,.062,k*.19)])],plate)
  put([extrude([[-2.05,-.5],[-2.05,-.3],[-1.5,-.015],[-1.42,-.015],[-1.42,-.5]],.13).translate(0,0,-.11),two(k=>[bx(.36,.3,.2,-2.3,-.15,k*.29)]),two(k=>[bx(1.7,.09,.05,-1.5,-.42,k*.2)])],greenS)
  put([cy(.19,.05,'z',-1.72,-.3,.06,26)],dark);put([two(k=>[bx(.07,.07,.05,-2.08,-.05,-.2+k*.045)]),bx(.02,.3,.03,-2.08,-.2,-.25)],tealS)
  put([tube([[-2.05,-.06,-.2],[-1.95,-.2,-.27],[-1.9,-.5,-.25]],.012,{seg:5,n:10})],black,false)
  const boxes=[1,1.55,2.1,2.65];put(boxes.map(x=>bx(.34,.42,.085,x,-.87,.405)),box);put(boxes.map(x=>bx(.3,.012,.05,x,-.655,.405)),brown,false);put(boxes.map(x=>bx(.05,.014,.008,x+.1,-.75,.45)),chrome,false)
  put([bx(2.1,.05,.035,1.8,-.58,.395)],zinc);put([bx(1.1,.055,.05,2.1,-.36,.395)],M(0x5a5f64,.5,.5,null))
 }
 // ---- Walkways, and the railing of flat steel along them.
 const grid=new T.MeshStandardMaterial({map:st.canvasTex(256,256,(g,w,h)=>{g.fillStyle='#8f8c7e';g.fillRect(0,0,w,h);for(let i=0;i<16;i++)for(let j=0;j<16;j++){g.fillStyle=`rgba(${84+(i*7+j*13)%17},80,70,.5)`;g.fillRect(i*16+5,j*16+5,8,8);g.fillStyle='rgba(190,187,172,.45)';g.fillRect(i*16+3,j*16+2,11,2)}},true),roughness:.86,metalness:0})
 {
  const a=sAt(45.2),b=sAt(251)
  for(const [z0,z1,end] of [[...walk.left,-1.42],[...walk.right,1.7]]){
   const lo=Math.min(z0,z1),hi=Math.max(z0,z1)
   for(let s=a;s<b-.1;s+=52){const e=Math.min(b,s+52),top=S.ribbon(s,e,s=>offs(s,walk.y,lo),s=>offs(s,walk.y,hi),grid,{step:13,across:.64,along:.64});yard.add(top,sweep(s,e,rect(walk.y-.05,walk.y-.006,lo,hi),zinc,{step:13}))}
   const e=Math.sign(end)*.03;for(const y of [-.066,-.557])yard.add(sweep(a,b,rect(y-.06,y,end-.008,end+.008),navyS,{step:8}),sweep(a,b,rect(y-.01,y,end-e-.038,end-e+.038),navyS,{step:8}))
   blocks(yard,navyS,[.045,1.1,.06],Array.from({length:Math.floor((b-a)/1.5)+1},(_,i)=>[a+i*1.5,0,-.6,end]))
   blocks(yard,tealS,[.07,.1,hi-lo+.16],Array.from({length:Math.floor((b-a)/2)+1},(_,i)=>[a+i*2,0,-1.14,(lo+hi)/2]),{shadow:false})
  }
  // Seams of the gratings.
  detail(dark,bx(.012,.004,1,0,walk.y+.003,1.16),Array.from({length:68},(_,i)=>a+1.5+i*3),70)
 }
 // Lamps in white cages along the left railing, loudspeakers between them.
 const glow=new T.MeshStandardMaterial({color:0xf2f0e6,roughness:.3,emissive:0xffe2b0,emissiveIntensity:0}),lampsAt=Array.from({length:34},(_,i)=>sAt(46.37)+i*6.02)
 const cage=prep([cy(.07,.07,'z',0,-.3,-1.365,14),cy(.022,.16,'z',0,-.27,-1.28,8),cy(.052,.05,'y',0,-.3,-1.19,12),...[-.36,-.41,-.46].map(y=>new T.TorusGeometry(.05,.006,5,14).rotateX(Math.PI/2).translate(0,y,-1.19)),...[0,1,2,3].map(i=>bx(.008,.15,.008,.05*Math.cos(i*Math.PI/2),-.4,-1.19+.05*Math.sin(i*Math.PI/2)))])
 detail(white,cage,lampsAt,150);detail(glow,cy(.036,.13,'y',0,-.395,-1.19,10),lampsAt,400)
 for(const x of [45.5,59.76,102,146]){
  const g=seat(sAt(x),yard),horn=new T.Group();horn.position.set(0,-.43,-1.26);horn.rotation.y=Math.PI+.35;g.add(horn)
  horn.add(new T.Mesh(prep([bx(.02,.2,.28,.02,0,0),bx(.16,.012,.29,.1,.1,0),bx(.16,.012,.29,.1,-.1,0),bx(.16,.2,.012,.1,0,.14),bx(.16,.2,.012,.1,0,-.14),bx(.16,.11,.13,-.07,0,0)]),cream),new T.Mesh(cy(.045,.03,'x',.045,0,0,18),white),new T.Mesh(cy(.034,.034,'x',.047,0,0,18),M(0x3a5fb0,.4,.1,null)))
 }

 // ---- What it stands on: blocks of concrete with a steel bearer on them,
 // further up, where it is higher, columns on the same blocks.
 for(let x=46.4;x<250;x+=x<90?4.6:7.4){
  const p=frameAt(sAt(x)).p,y=p.y-1.17,g=ground(x,0),low=x<90
  B(yard,low?dark:navyS,x,y-.08,0,.32,.16,2.3)
  if(low)B(yard,concrete,x,(y-.16+g-.3)/2,0,1.05,y-.16-g+.3,1.75)
  else{for(const z of [-.7,.7]){const h=y-.16-g-.2,c=new T.Mesh(cy(.11,h,'y',x,y-.16-h/2,z,16),navyM);c.castShadow=c.receiveShadow=true;yard.add(c);B(yard,concrete,x,g+.02,z,.8,.5,.8)}
   for(const e of sides)beam(yard,navyS,[x,g+.5,-.7*e],[x,y-.4,.7*e],.09,.09,{round:true})}
 }
 // The tank the brakes' air comes from.
 {
  const X=50,Z=3.35,g=ground(X,Z),y=g+1.22,tank=S.paint(0x8e9293,{roughness:.55,metalness:.1},{scale:1.1,amount:.14,streak:.3,seed:5});B(yard,concrete,X,g+.13,Z,5.1,.66,1.75)
  const body=prep([cy(.62,3.7,'x',X,y,Z,34),...sides.map(k=>new T.SphereGeometry(.62,34,12,0,Math.PI*2,0,Math.PI/2).scale(1,.42,1).rotateZ(-k*Math.PI/2).translate(X+k*1.85,y,Z))]),t=new T.Mesh(body,tank);t.castShadow=t.receiveShadow=true;yard.add(t)
  for(const k of sides)B(yard,tank,X+k*1.2,y-.55,Z,.16,.3,1)
  B(yard,zinc,X+2.35,y+.1,Z+.15,.05,.22,.16);yard.add(new T.Mesh(prep([cy(.04,.24,'y',X-.5,y+.7,Z,12),cy(.06,.1,'y',X-.5,y+.86,Z,12)]),brass))
  const p=offs(sAt(X+1),-1,.53),low=p.y-.34;for(const [a,b] of [[[X+1,y-.3,Z-.5],[X+1,low,Z-1.2]],[[X+1,low,Z-1.2],[X+1,low,.62]],[[X+1,low,.62],[X+1,p.y,.53]]])beam(yard,greenS,a,b,.09,.09,{round:true})
 }

 // ---- Ropes: from the catch car's front over a pulley at the top end and
 // down to the winch; from its back over the pulley behind the launch position
 // and home under the track.
 const pulley=last-1.2
 {
  const g=seat(pulley,yard);g.add(new T.Mesh(prep([cy(.3,.05,'z',0,-.48,-.04,30),cy(.3,.05,'z',0,-.48,.04,30),cy(.1,.34,'z',0,-.48,0,18)]),zinc),new T.Mesh(two(k=>[bx(.26,.62,.03,0,-.5,k*.16)]),greenS))
  const from=offs(pulley+.28,-.55);for(const [i,q] of cableOut.entries())beam(yard,cable,from.clone().add(V(0,0,i?.05:-.05)),q,.03,.03,{round:true})
 }
 const ropeG=new T.CylinderGeometry(1,1,1,6,1,true),up=V(0,1,0),d=V(),q=new T.Quaternion()
 const ropes=[-1,1,0].map(k=>{const m=new T.Mesh(ropeG,cable);m.matrixAutoUpdate=false;m.frustumCulled=false;root.add(m);return {m,k}})
 const stretch=({m},a,b,r)=>{d.subVectors(b,a);const l=d.length();q.setFromUnitVectors(up,d.divideScalar(l));m.matrix.compose(a.clone().add(b).multiplyScalar(.5),q,V(r,l,r));m.matrixWorldNeedsUpdate=true}

 // ---- The catch car: x forward from the middle of its red head.
 const car=new T.Group();car.matrixAutoUpdate=false;root.add(car)
 {
  const put=(list,mat,shadow=true)=>{const m=new T.Mesh(prep(list),mat);m.castShadow=shadow;m.receiveShadow=true;car.add(m)}
  // The head, with the pocket the train's hook drops into.
  put([two(k=>[bx(.75,.15,.06,0,-.055,k*.067)]),bx(.235,.15,.076,-.2575,-.055,0),bx(.065,.15,.076,.3425,-.055,0)],red)
  put([bx(.055,.17,.19,-.4,-.07,0),bx(.06,.1,.05,-.445,-.075,0),bx(.03,.05,.19,.39,-.03,0)],iron);put([two(k=>[bx(.006,.11,.03,-.43,-.085,k*.055)]),bx(.44,.01,.07,.09,-.125,0)],pit,false)
  put([bx(.24,.03,.032,.2,-.025,0,.1),bx(.03,.03,.075,.3,-.005,0)],zinc)
  // The sled behind it, a toothed strip along the middle, its wide front end.
  put([bx(3.85,.05,.19,2.3,-.035,0),bx(1.68,.06,.194,5.04,-.03,0),two(k=>[bx(5.5,.1,.03,3.1,-.1,k*.075)])],iron);put([bx(3.8,.014,.05,2.29,-.004,0)],clamp);put(Array.from({length:42},(_,i)=>bx(.02,.004,.052,.45+i*.0895,.004,0)),M(0x6f7476,.5,.5,null),false)
  put([two(k=>[1,2.6,4.2,5.6].map(x=>cy(.035,.02,'z',x,-.165,k*.082,12)))],zinc,false)
 }
 let carAt=null,finKey=''
 function update(s,eye){
  const c=s.catch.s
  if(c!==carAt){
   carAt=c;const f=frameAt(c);car.matrix.makeBasis(f.t,f.n,f.b).setPosition(f.p);car.matrixWorldNeedsUpdate=true
   for(const r of ropes)r.k?stretch(r,offs(c+5.8,-.16,r.k*.03),offs(pulley,-.18,r.k*.04),.013):stretch(r,offs(bays.from-1.3,-.1,0),offs(c-.45,-.085,0),.017)
  }
  const key=s.finSets.map(v=>v.toFixed(3)).join()
  if(key!==finKey){finKey=key;groups.forEach((g,i)=>{g.position.y=(s.finSets[i]-1)*.27;g.updateMatrix()})}
  if(eye)for(const {m,far,c,r} of small)m.visible=c.distanceTo(eye)-r<far
 }
 return {update,glow,car,groups}
}
