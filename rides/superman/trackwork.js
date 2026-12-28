// Superman's track and everything on it, in three.js: rails, box spine and
// ties for the whole lap, the lift with its chain, frames, stairs and drive,
// the brakes, drive tires and proximity switches, the walkways under the
// brakes and the turn, the transfer track in its frame, the storage tracks and
// the shed, and the blue columns.
//
// Rails, spine, frames, walkways and the lift's stairs stand where the laser
// scan has them (track.js); how they look is read off the player's front-row
// and off-ride videos. The machinery on the spine is only seen in passing:
// the calipers, tires and the transfer track's drive follow the usual build
// of this maker and are estimates in their details (REALISM.md).
import * as T from 'three'
import {L,frame,ground,sAt,RAIL,joints,lanes,shed,xferFrame,clamps,tyreSets,sensors,chainStart,chainEnd,crestS,liftPortals,liftFrames,crestFrame,liftWalk,liftDrive,liftTop,stairFoot,walks,ramp,brakePortals,spineUp} from './track.js'
import {supports} from './supports.js'
import {svcStairs} from './outside.js'
import {shop} from './shed.js'
import {treadRise} from './footway.js'
import {steel,gauge,railR,spine} from './steel.js'
import {prep,bx,cy,tube,extrude} from '../../engine/along.js'
import {V} from '../../engine/stage.js'

const pi=Math.PI,one=V(1,1,1)
export function trackwork(world,st){
 const S=steel(st),{M,B,beam,batch,canvasTex,frameAt,offs,facing,seat,merged,ribbon,sweep,rect,railing,bar,redM,redS,redD,blueM,blueS,blueD,chrome,zinc,grey,alu,rubber,dark,cable,concrete,white,yellow,rust,railM,walkM,plateG,grateM,shedM,roofM,paint}=S
 const root=new T.Group(),table=new T.Group();table.userData.keep=true;world.add(root,table);const onTable=new T.Group();table.add(onTable)
 const [sA,sB]=joints.map(sAt),own=s=>s>sA&&s<sB?onTable:root
 const turnOf=f=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.t,f.n,f.b))
 // On the spine, wherever that is over the rails; its underside and top there.
 const on=(s,x=0,y=0,z=0)=>at(s,x,y+spineUp(s),z),under=s=>spine.lo+spineUp(s),over=s=>spine.hi+spineUp(s),TOP=RAIL+over(sAt(-20)),LOW=RAIL+under(sAt(-20))
 const at=(s,x=0,y=0,z=0)=>{const f=frameAt(s);return new T.Matrix4().compose(f.p.addScaledVector(f.t,x).addScaledVector(f.n,y).addScaledVector(f.b,z),turnOf(f),one)}
 // Like things as instances, a draw for each stretch of ground so that only
 // those in view are drawn.
 function many(geometry,mat,list,{parent=root,shadow=true,tile=50}={}){
  const tiles=new Map(),where=[];list.forEach((m,i)=>{const k=Math.floor(m.elements[12]/tile)+','+Math.floor(m.elements[14]/tile);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push({m,i})})
  for(const l of tiles.values()){const o=new T.InstancedMesh(geometry,mat,l.length);o.castShadow=shadow;o.receiveShadow=true;l.forEach(({m,i},k)=>{o.setMatrixAt(k,m);where[i]={mesh:o,k,m,i}});o.computeBoundingSphere();o.userData.keep=true;parent.add(o)}
  return where
 }
 const innerRail={hide(){}}
 // ---- Rails and spine. The spine is open underneath along the lift, where
 // the chain runs.
 const box=s=>rect(under(s),over(s),-spine.w,spine.w),slot=.085
 const open=s=>{const a=under(s),b=over(s);return [[b,-spine.w],[b,spine.w],[a,spine.w],[a,slot],[a+.235,slot],[a+.235,-slot],[a,-slot],[a,-spine.w]]}
 const lay=(p,a,b,{step=.6,shape=box}={})=>{for(let s=a;s<b-.05;){const e=b-s<44?b:s+32;for(const k of [-1,1])p.add(bar(s,e,railR,0,k*gauge,railM,{step,twist:k>0?0:pi}));p.add(sweep(s,e,shape,redM,{step,along:3,across:1}));s=e}}
 lay(root,0,sA-.015,{step:2});lay(table,sA+.015,sB-.015,{step:20});lay(root,sB+.015,62,{step:20});lay(root,62,chainStart);lay(root,chainStart,chainEnd,{shape:open,step:.8});lay(root,chainEnd,L)
 // Ties: a plate across under the spine that runs out to both rails, arched
 // underneath, its shoulders up the spine's sides.
 const wing=[[gauge-.03,.1],[.46,.2],[.36,.38],[spine.w,.42],[spine.w,spine.lo],[-spine.w,spine.lo],[-spine.w,.42],[-.36,.38],[-.46,.2],[-gauge+.03,.1],[-gauge+.03,-.06],[-.47,.045],[-.3,.115],[0,.14],[.3,.115],[.47,.045],[gauge-.03,-.06]]
 // Where the spine stands higher the plate is drawn up with it (level by level).
 const drawn=(pts,h)=>pts.map(([x,y])=>[x,y+h*(Math.abs(x)>.6?0:Math.abs(x)>.4?.7:y<.15?.9:1)]),LV=.07,level=s=>Math.round(spineUp(s)/LV)
 const tieG=h=>extrude(drawn(wing,h*LV),.026).rotateY(pi/2).translate(-.013,0,0)
 // On the lift each half stands beside the slot.
 const halfW=[[gauge-.03,.1],[.46,.2],[.36,.38],[spine.w,.42],[spine.w,spine.lo],[.11,spine.lo],[.11,.12],[.3,.105],[.47,.04],[gauge-.03,-.06]]
 const liftTieG=h=>{const q=drawn(halfW,h*LV);return prep([extrude(q,.026),extrude(q.map(([x,y])=>[-x,y]).reverse(),.026)]).rotateY(pi/2).translate(-.013,0,0)}
 // Two lengths bolted together: end plates round the spine and their bolts.
 const seams=[];for(let s=chainEnd+6;s<L-4;s+=11.6)seams.push(s);for(let s=chainStart+7;s<chainEnd-3;s+=11.6)seams.push(s);seams.push(3,14.6,66,75.5)
 {
  const list=[new Map(),new Map(),new Map()],put=(i,s)=>{const h=level(s),m=list[i];if(!m.has(h))m.set(h,[]);m.get(h).push(at(s))},busy=s=>seams.some(q=>Math.abs(q-s)<.5)||[...clamps,...tyreSets].some(c=>Math.abs(c.s-s)<.3)
  for(let s=.6;s<L-.3;s+=1.16)if(!busy(s)&&Math.abs(s-sA)>.3&&Math.abs(s-sB)>.3)put(s>chainStart&&s<chainEnd?1:own(s)===onTable?2:0,s)
  for(const s of seams)for(const d of [-.05,.05])put(s>chainStart&&s<chainEnd?1:0,s+d);for(const s of [sA,sB]){const k=.06;put(0,s===sA?s-k:s+k);put(2,s===sA?s+k:s-k)}
  list.forEach((l,i)=>{for(const [h,q] of l)many(i===1?liftTieG(h):tieG(h),redS,q,{parent:i===2?table:root})})
  const lip=prep([-.016,.016].flatMap(x=>[bx(.026,.07,.78,x,spine.hi+.035),bx(.026,.55,.08,x,.46,.35),bx(.026,.55,.08,x,.46,-.35)])),bolts=prep([...[-.3,-.1,.1,.3].map(z=>cy(.02,.12,'x',0,spine.hi+.04,z,6)),...[-1,1].flatMap(k=>[.3,.48,.66].map(y=>cy(.02,.12,'x',0,y,k*.36,6)))])
  const m=seams.map(s=>on(s));many(lip,redS,m);many(bolts,zinc,m,{shadow:false})
 }
 // ---- Round steel: bars with bolted flanges, elbows, footings.
 const bars=[],elbows=[],rings=[],feet=[],up=V(0,1,0)
 const pole=(a,b,r,{joint=true,cap=true}={})=>{
  a=Array.isArray(a)?V(...a):a;b=Array.isArray(b)?V(...b):b
  const d=b.clone().sub(a),l=d.length();if(l<.01)return;d.divideScalar(l);const q=new T.Quaternion().setFromUnitVectors(up,d)
  bars.push(new T.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),q,V(r,l,r)));if(cap)elbows.push(new T.Matrix4().compose(a.clone(),q,V(r,r,r)))
  if(joint&&l>6)for(const k of l>19?[.3,.66]:[.52])rings.push(new T.Matrix4().compose(a.clone().addScaledVector(d,l*k),q.clone(),V(r/.25,1,r/.25)))
  return q
 }
 const foot=(x,z,r)=>{const y=ground(x,z);feet.push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion(),V(r/.25,1,r/.25)));return V(x,y+.42,z)}
 // The course's columns: from a saddle over the spine; an arm out to the leg
 // where that passes beside the track.
 {
  const saddles=[]
  for(const c of supports){
   const f=frameAt(c.s),top=f.p.clone().addScaledVector(f.n,over(c.s)+.16);saddles.push(on(c.s))
   for(const [x,y,z,fx,fz] of c.legs){const h=V(x,y,z),r=c.d/2,b=foot(fx,fz,r);if(h.distanceTo(top)>.5)pole(top,h,r*.95,{joint:false});pole(h,b,r)}
  }
  many(prep([bx(.7,.04,.66,0,spine.hi+.02),bx(.5,.16,.05,0,spine.hi+.1,.2),bx(.5,.16,.05,0,spine.hi+.1,-.2),bx(.05,.16,.5,0,spine.hi+.1,0)]),redS,saddles)
 }
 // A frame over the track: two legs, a bar across over the spine, mitered
 // corners. lean: how far the legs run out per meter down.
 const portal=(s,{half=2.75,bar:up1=1.2,r=.23,lean=.1,brace=false,low=0,wall=0}={})=>{
  const f=frameAt(s),side=V(f.b.x,0,f.b.z).normalize(),c=f.p.clone(),h0=spineUp(s),top=up1+h0;c.y+=top;if(low)low-=h0
  const head=k=>c.clone().addScaledVector(side,k<0&&wall?-wall:k*half),ends=[]
  pole(head(-1),head(1),r*.95,{joint:false});elbows.push(new T.Matrix4().compose(head(1),new T.Quaternion(),V(r,r,r)))
  for(const k of wall?[1]:[-1,1]){const h=head(k),g0=ground(h.x,h.z),run=(h.y-g0)*lean,b=foot(h.x+side.x*k*run,h.z+side.z*k*run,r);pole(h,b,r);ends.push([h,b])}
  // Flanges where the saddle takes the bar.
  for(const k of [-.55,.55])rings.push(new T.Matrix4().compose(c.clone().addScaledVector(side,k),new T.Quaternion().setFromUnitVectors(up,side),V(r/.27,1,r/.27)))
  many(prep([bx(.44,top-over(s)-.05,.34,0,(top+over(s))/2-.02),bx(.6,.04,.6,0,over(s)+.02)]),redS,[at(s)])
  const on=(e,y)=>{const [h,b]=e,k=(h.y-y)/(h.y-b.y);return h.clone().lerp(b,Math.max(0,Math.min(1,k)))}
  if(low&&!wall){const y=f.p.y-low;pole(on(ends[0],y),on(ends[1],y),r*.7,{joint:false,cap:false})}
  if(brace)pole(on(ends[1],ground(c.x,c.z)+1.2),on(ends[0],Math.max(3,f.p.y-low-4.2)),r*.62,{cap:false})
  return ends
 }
 portal(liftPortals[0],{half:2.6,bar:1.8,lean:.02})
 for(const s of liftPortals.slice(1)){
  const F=liftFrames[s],f=frameAt(s),side=V(f.b.x,0,f.b.z).normalize(),up1=1.2,top=up1+spineUp(s),p=(k,y)=>f.p.clone().addScaledVector(side,k).setY(y),yt=f.p.y-F.tube,r=F.r
  const heads=F.head.map(k=>p(k,f.p.y+top)),knees=F.knee.map(k=>p(k,yt));pole(heads[0],heads[1],r*.95,{joint:false});elbows.push(new T.Matrix4().compose(heads[1],new T.Quaternion(),V(r,r,r)))
  for(const k of [-.55,.55])rings.push(new T.Matrix4().compose(p(k,f.p.y+top),new T.Quaternion().setFromUnitVectors(up,side),V(r/.27,1,r/.27)))
  many(prep([bx(.44,top-over(s)-.05,.34,0,(top+over(s))/2-.02),bx(.6,.04,.6,0,over(s)+.02)]),redS,[at(s)])
  pole(knees[0],knees[1],r*.72,{joint:false,cap:false})
  const feet2=F.foot.map((k,i)=>{const g=p(k,0),b=foot(g.x,g.z,r);pole(heads[i],knees[i],r,{joint:false});pole(knees[i],b,r);return b})
  const k=(yt-F.brace)/(yt-feet2[0].y);if(F.brace<yt+.6)pole(knees[0].clone().lerp(feet2[0],Math.max(0,k)),feet2[1].clone().add(V(0,.35,0)).addScaledVector(side,-r),r*.62,{cap:false})
 }
 for(const s of brakePortals)portal(s,{half:2.35,bar:1.05,lean:s<100?.04:.09,low:3.35,r:.17,wall:s<22?-shed.z1-.05:0})
 // The turn after the station: a column inside it with a bent arm over the
 // spine, one outside where it straightens out.
 for(const [s,k,out] of [[73.5,1,2.75],[79.8,-1,2.6]]){const f=frameAt(s),h=f.p.clone().addScaledVector(f.b,k*out);h.y=f.p.y+1.75;const t=f.p.clone().addScaledVector(f.n,1.2);pole(t,V(h.x,h.y,h.z),.22,{joint:false});pole(h,foot(h.x,h.z,.24),.24);many(prep([bx(.44,.5,.34,0,1),bx(.6,.04,.6,0,spine.hi+.02)]),redS,[on(s)])}
 // Over the first drop, behind the crest.
 {const f=frameAt(164),t=f.p.clone().addScaledVector(f.n,1.15),h=f.p.clone().addScaledVector(f.b,2.6).setY(f.p.y+2.2);pole(t,h,.28,{joint:false});for(const [x,z] of [[h.x+8.1,h.z+5.2],[h.x-1.6,h.z-9.6],[h.x+2.5,h.z-2.2]])pole(h,foot(x,z,.28),.28)}
 {
  const barG=new T.CylinderGeometry(1,1,1,18,1,true),ballG=new T.SphereGeometry(1,16,10)
  many(barG,blueM,bars);many(ballG,blueM,elbows,{shadow:false})
  many(prep([cy(.34,.045,'y',0,-.027,0,20),cy(.34,.045,'y',0,.027,0,20),...Array.from({length:12},(_,i)=>cy(.018,.15,'y',Math.cos(i*pi/6)*.3,0,Math.sin(i*pi/6)*.3,6))]),blueS,rings)
  many(prep([bx(1.35,.9,1.35,0,-.12,0)]),concrete,feet)
  many(prep([bx(.86,.05,.86,0,.355,0),...[-.34,.34].flatMap(x=>[-.34,.34].map(z=>cy(.028,.13,'y',x,.42,z,6))),...Array.from({length:8},(_,i)=>bx(.16,.26,.016,.32,.49,0).rotateY(i*pi/4))]),blueS,feet)
 }

 // ---- The lift: the chain in its slot, driven at the foot; beside it two red
 // girders, the left one with a stairway on its outside.
 const chainTex=canvasTex(64,128,(g,a,h)=>{g.fillStyle='#0c0d0e';g.fillRect(0,0,a,h);for(const y of [0,64]){g.fillStyle='#5d6266';g.fillRect(14,y+6,12,52);g.fillRect(38,y+6,12,52);g.fillStyle='#aab0b4';g.fillRect(16,y+8,4,48);g.fillRect(40,y+8,4,48);g.fillStyle='#777d81';g.fillRect(26,y+22,12,20)}},true)
 const chainM=new T.MeshStandardMaterial({map:chainTex,roughness:.36,metalness:.7,side:T.DoubleSide})
 const chain=ribbon(chainStart+.4,chainEnd-.3,s=>offs(s,under(s)+.05,-slot+.012),s=>offs(s,under(s)+.05,slot-.012),chainM,{step:1.2,along:.3048,across:1,shadow:false})
 {const u=chain.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,i%2)}
 root.add(chain)
 {
  for(const [s,r] of [[chainStart+.1,.36],[chainEnd,.3]]){const g=seat(s,root),y=under(s)+.05+r*.6;merged([cy(r,.05,'z',0,y,0,28),cy(r*.3,.3,'z',0,y,0,16)],dark,g);B(g,redS,0,y,.2,.5,.3,.03);B(g,redS,0,y,-.2,.5,.3,.03)}
  const {z0,z1,tread,beam:[b0,b1]}=liftWalk,a=87.3,b=159.4,m=new T.Matrix4(),q=new T.Quaternion(),still=new T.Quaternion()
  // The sun has bleached the girders and the walkway's steel, not the track.
  const oldM=paint(0xb8434b,{roughness:.62,metalness:.05},{seed:11,amount:.09}),oldS=M(0xb23c45,.6,.05,null)
  // Rolled girders: flanges and web. gc: their middles.
  const gw=.36,gh=.38,gc=[-1.97,(b0+b1)/2],ibeam=(s,c,w)=>{const t=liftTop(s),l=t-gh;return [[t,c-w],[t,c+w],[t-.03,c+w],[t-.03,c+.014],[l+.03,c+.014],[l+.03,c+w],[l,c+w],[l,c-w],[l+.03,c-w],[l+.03,c-.014],[t-.03,c-.014],[t-.03,c-w]]}
  for(const [c,w] of [[gc[0],gw/2],[gc[1],(b1-b0)/2]])root.add(sweep(a,b,s=>ibeam(s,c,w),oldM,{step:1.4,along:3,across:1}))
  // The stairs' outer stringer: a channel, its web up beside the treads.
  root.add(sweep(a,b,s=>{const t=liftTop(s);return [[t+.17,z0-.03],[t+.17,z0],[t-.21,z0],[t-.21,z0-.03]]},oldM,{step:1.4,along:3,across:1}),sweep(a,b,s=>{const t=liftTop(s);return [[t+.17,z0-.1],[t+.17,z0-.03],[t+.145,z0-.03],[t+.145,z0-.1]]},oldM,{step:1.4,along:3,across:1}),sweep(a,b,s=>{const t=liftTop(s);return [[t-.185,z0-.1],[t-.185,z0-.03],[t-.21,z0-.03],[t-.21,z0-.1]]},oldM,{step:1.4,along:3,across:1}))
  // The rack the evacuation platform climbs on, under the left girder's inner
  // edge.
  const teeth=[];for(let s=88.4;s<b-.4;s+=.1)teeth.push(at(s,0,liftTop(s)-gh-.03,gc[0]+gw/2-.05));many(bx(.05,.06,.07),oldS,teeth,{shadow:false});root.add(sweep(88.3,b-.3,s=>{const t=liftTop(s)-gh;return rect(t-.012,t+.002,gc[0]+gw/2-.09,gc[0]+gw/2-.01)},oldM,{step:1.4,along:3,across:1}))
  // Treads: steel gratings hung between them, one rise apart.
  const inner=gc[0]-gw/2,zm=(z0+inner)/2,wide=inner-z0,treads=[],ends=[]
  let last=walks.turn.y;for(let s=stairFoot-.2;s<b;s+=.02){const f=frame(s),e=f.t[1],p=offs(s,liftTop(s)+tread,zm);if(Math.abs(e)<=.13)last=p.y;else if(Math.abs(p.y-last)>=treadRise-.004){last=p.y;const h=Math.atan2(-f.t[2],f.t[0]);treads.push(m.clone().compose(p.setY(p.y-.018),q.clone().setFromAxisAngle(up,h),one))}}
  many(bx(.27,.032,wide-.02),grateM,treads,{shadow:false});many(prep([bx(.022,.06,wide,.13,-.012),bx(.022,.05,wide,-.13,-.016),bx(.27,.06,.01,0,-.014,wide/2-.006),bx(.27,.06,.01,0,-.014,-wide/2+.006)]),zinc,treads,{shadow:false})
  // Where it is flat over the top: red plate.
  let run=null;for(let s=140;s<=b;s+=.5){const flat=Math.abs(frame(s).t[1])<=.135;if(flat&&run==null)run=s;if((!flat||s+.5>b)&&run!=null){root.add(ribbon(run-.3,s+.2,k=>offs(k,liftTop(k)+tread,z0),k=>offs(k,liftTop(k)+tread,inner),walkM,{step:.6,along:2.4,across:1.2}));run=null}}
  // Angles crossing underneath, from one side of the stairs to the other.
  const lace=[],rod=(l,p,e,r)=>{const d=e.clone().sub(p),n=d.length();l.push(m.clone().compose(p.clone().add(e).multiplyScalar(.5),q.clone().setFromUnitVectors(up,d.divideScalar(n)),V(r,n,r)))}
  for(let s=a+1,k=0;s<b-1.2;s+=1.2,k++){const y=e=>liftTop(e)-.2;rod(lace,offs(s,y(s),k%2?z0:inner+.05),offs(s+1.2,y(s+1.2),k%2?inner+.05:z0),.026);if(k%2)rod(lace,offs(s,y(s),z0),offs(s,y(s),inner+.05),.026)}
  many(new T.CylinderGeometry(1,1,1,6),oldS,lace,{shadow:false})
  // Handrails: on the track's side flat gray posts on the girder and white
  // pipe, on the outside red.
  const step=1.72,rail=[[inner+.05,[.3,.58,.86,1.13],white],[z0-.06,[.3,.58,.86,1.13],oldS]]
  for(const [z,hs,mat] of rail){
   const pipes=[],posts=[],place=s=>offs(s,liftTop(s),z),from=[];let was=null;for(let s=a+.7;s<b;s+=step){const p=place(s),h=Math.atan2(-frame(s).t[2],frame(s).t[0]);from.push(s);posts.push(m.clone().compose(p,q.clone().setFromAxisAngle(up,h),one));if(was)for(const y of hs)rod(pipes,was.clone().setY(was.y+y+tread),p.clone().setY(p.y+y+tread),y>1?.026:.021);was=p}
   const o=many(new T.CylinderGeometry(1,1,1,8,1,true),mat,pipes),p=many(mat===white?prep([bx(.1,1.24,.014,0,.64,-.028),bx(.1,1.24,.014,0,.64,.028),bx(.2,.02,.12,0,.012,0)]):prep([cy(.024,1.5,'y',0,.53,0,8)]),mat===white?alu:oldS,posts)
   // The track side's sections lift out where the platform stands (the
   // operators' video). hide([a,b]): those between two places on the track.
   if(mat===white){
    const none=new T.Matrix4().makeScale(0,0,0),parts=[...o.map(q=>({...q,s:from[Math.floor(q.i/hs.length)]+step/2,one:true})),...p.map(q=>({...q,s:from[q.i]}))];let was=''
    innerRail.hide=r=>{const k=r?parts.map(q=>+(q.s>r[0]&&q.s<r[1])).join(''):'';if(k===was)return;was=k;for(const q of parts)if(q.off!==!!(r&&q.s>r[0]&&q.s<r[1])){q.off=!q.off;q.mesh.setMatrixAt(q.k,q.off?none:q.m);q.mesh.instanceMatrix.needsUpdate=true}}
    for(const q of parts)q.off=false
   }
  }
  // Across the end of the walkway, in front of the platform's place: a red box
  // beam, its right two thirds higher.
  {const f=frameAt(88.3),h=Math.atan2(-f.t.z,f.t.x);for(const [k0,k1,y1] of [[-1.78,-.72,.24],[-.72,2.42,.34]]){const c=offs(88.3,-2.6,(k0+k1)/2),o=new T.Mesh(new T.BoxGeometry(.46,y1+.12,k1-k0-.006),oldM);o.position.copy(c).setY(walks.turn.y+(y1-.12)/2);o.rotation.y=h;o.castShadow=o.receiveShadow=true;root.add(o)}}
  // Lamps on the outer rail.
  const lampG=prep([cy(.055,.2,'y',0,1.52,0,12),cy(.075,.05,'y',0,1.65,0,12),cy(.018,.3,'y',0,1.3,0,8)]);const lamps=[];for(let s=a+3;s<b;s+=10.2)lamps.push(new T.Matrix4().compose(offs(s,liftTop(s),z0-.1),still,one));many(lampG,white,lamps,{shadow:false})
  // Blue brackets from the frames' tubes up to the girders.
  for(const s0 of liftPortals){const F=liftFrames[s0];if(!F)continue;const c=frameAt(s0),y=c.p.y-F.tube,side=V(c.b.x,0,c.b.z).normalize(),fw=V(c.t.x,0,c.t.z).normalize()
   for(const [k,c0] of [[-2.0,gc[0]],[gc[1],gc[1]]]){
    // Where the girder passes over the tube.
    let s1=s0-3;for(let s=s0-3;s<s0+3;s+=.05)if(Math.abs(offs(s,liftTop(s)-gh,c0).sub(c.p).dot(fw))<Math.abs(offs(s1,liftTop(s1)-gh,c0).sub(c.p).dot(fw)))s1=s
    const h=offs(s1,liftTop(s1)-gh,c0),foot=c.p.clone().addScaledVector(side,k).setY(y);if(h.y-y>.12)pole(foot,h,.12,{joint:false,cap:false})}
   for(const k of [-1.55,1.5])rings.push(new T.Matrix4().compose(c.p.clone().addScaledVector(side,k).setY(y),new T.Quaternion().setFromUnitVectors(up,side),V(F.r*.72/.27,1,F.r*.72/.27)))
  }
  // The platform at the top of the drop, in its red frame, and the drive.
  const f=frameAt(crestFrame),side=V(f.b.x,0,f.b.z).normalize(),fw=V(f.t.x,0,f.t.z).normalize(),y0=f.p.y-2.88,pt=(k,h,d=0)=>f.p.clone().addScaledVector(side,k).addScaledVector(fw,d).setY(y0+h)
  for(const d of [-1.5,1.5]){beam(root,redM,pt(-2.55,0,d),pt(-2.55,4.35,d),.24);beam(root,redM,pt(2.35,0,d),pt(2.35,4.35,d),.24);beam(root,redM,pt(-2.65,4.35,d),pt(2.45,4.35,d),.24)}
  for(const k of [-2.55,2.35]){beam(root,redM,pt(k,4.35,-1.5),pt(k,4.35,1.5),.2);beam(root,redM,pt(k,0,-1.6),pt(k,0,1.6),.26)}
  for(const [k0,k1] of [[-3.6,-1.75]]){const c=pt((k0+k1)/2,.1);const o=new T.Mesh(new T.BoxGeometry(3.4,.05,k1-k0),plateG);o.position.copy(c);o.rotation.y=Math.atan2(-fw.z,fw.x);o.castShadow=o.receiveShadow=true;root.add(o)
   railing(root,[pt(k0,.1,-1.7),pt(k0,.1,1.7),pt(k1,.1,1.7)].map(p=>p.toArray()),{mat:redS,mid:[.38,.73],h:1.08})
   const u=pt(-2.9,5.0),top=new T.Mesh(new T.BoxGeometry(3.4,.05,1.5),plateG);top.position.copy(u);top.rotation.y=o.rotation.y;root.add(top);railing(root,[pt(-3.6,5.02,-1.7),pt(-3.6,5.02,1.7),pt(-2.2,5.02,1.7),pt(-2.2,5.02,-1.7),pt(-3.6,5.02,-1.7)].map(p=>p.toArray()),{mat:redS,mid:[.38,.73],h:1.08})
   for(const d of [-.24,.24])beam(root,redS,pt(-3.62,.1,d-1),pt(-3.62,6.1,d-1),.045,.045,{round:true});for(let h=.4;h<6;h+=.3)beam(root,redS,pt(-3.62,h,-1.24),pt(-3.62,h,-.76),.028,.028,{round:true})
  }
// The drive: over the spine at the foot, on a platform of its own with a
  // ladder up from the walkway: an orange gearbox between plates, gray motors.
  {
   const f=frameAt(liftDrive.s),fw=V(f.t.x,0,f.t.z).normalize(),side=V(f.b.x,0,f.b.z).normalize(),g=new T.Group(),fl=liftDrive.y,l=3.5,orange=M(0xb5512a,.62,.25),O=(x,y,z,w,h,d)=>bx(w,h,d,x,y,z)
   g.position.copy(f.p).setY(fl);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(fw,up,side));root.add(g)
   for(const [k0,k1] of [[-1.4,-.52],[.52,1.75]]){B(g,walkM,.1,-.03,(k0+k1)/2,l,.06,k1-k0);for(const x of [-1.6,-.5,.7,1.8])B(g,redS,x,-.12,(k0+k1)/2,.1,.14,k1-k0);for(const k of [k0,k1])B(g,redS,.1,-.12,k,l,.2,.06)}
   const v=(x,z)=>[x,0,z].map((e,i)=>i===1?0:e),rl=pts=>railing(g,pts,{mat:redS,mid:[.38,.73],h:1.08});rl([v(1.85,-1.38),v(-1.65,-1.38),v(-1.65,1.73),v(-1.05,1.73)]);rl([v(-.45,1.73),v(1.85,1.73),v(1.85,.6)])
   for(const k of [-.21,.21]){beam(g,redS,[-.75+k,-3.78,1.9],[-.75+k,1.1,1.9],.05,.05,{round:true});for(const h of [-3.3,-1.2])beam(g,redS,[-.75+k,h,1.9],[-.75+k,h,2.05],.04,.04,{round:true})}
   for(let h=-3.5;h<.1;h+=.3)beam(g,redS,[-.96,h,1.9],[-.54,h,1.9],.026,.026,{round:true})
   // The case is cast in two halves, bolted together along a flange at the
   // height of the shafts; its top follows the big wheel inside.
   const arc=(x,y,r,a,b,n=14)=>Array.from({length:n+1},(_,i)=>{const w=a+(b-a)*i/n;return [x+r*Math.cos(w),y+r*Math.sin(w)]}),cast=(pts,d,e=.035)=>extrude(pts,d-2*e,{bevelEnabled:true,bevelThickness:e,bevelSize:e,bevelOffset:-e,bevelSegments:3}).translate(0,0,-d/2+e)
   const split=1.06,ring=(x,y,z,r,n,s=.013)=>Array.from({length:n},(_,i)=>cy(s,.026,'z',x+r*Math.cos(i*2*pi/n+.3),y+r*Math.sin(i*2*pi/n+.3),z,6))
   merged([cast([[-.98,.12],[.3,.12],[.34,.5],[.34,split],[-1,split],[-1,.5]],.6),cast([[.34,split],...arc(.06,split,.3,.12,1.35,6),...arc(-.42,split,.56,1.18,3.02,16),[-1,split]],.56),
    bx(1.44,.034,.72,-.33,split-.02,0),bx(1.44,.034,.72,-.33,split+.02,0),bx(1.5,.07,.8,-.34,.1,0),
    ...[-1,1].flatMap(k=>[cy(.2,.08,'z',-.42,split,k*.33,30),cy(.15,.12,'z',-.42,split,k*.35,30),cy(.12,.09,'z',.06,split,k*.33,24),cy(.09,.12,'z',.06,split,k*.35,24),...[-.8,-.42,-.05,.22].map(x=>bx(.026,.72,.07,x,.6,k*.315)),cy(.13,.24,'z',-.05,.4,k*.4,26)]),
    bx(.34,.05,.3,-.42,split+.555,0),...[-.86,.2].flatMap(x=>[bx(.026,.1,.12,x,split+(x<0?.42:.33),0)])],orange,g)
   merged([...[-1,1].flatMap(k=>[...ring(-.42,split,k*.38,.172,10),...ring(.06,split,k*.38,.1,8),...[-.98,-.72,-.12,.32].flatMap(x=>[cy(.017,.11,'y',x,split,k*.33,6)]),cy(.045,.5,'z',-.42,split,k*.62,18),cy(.032,.14,'z',.06,split,k*.44,14)]),...Array.from({length:4},(_,i)=>cy(.012,.03,'y',-.55+(i%2)*.26,split+.585,-.11+(i>>1)*.22,6))],grey,g)
   // Breather, dipstick, sight glass and drain; the oil line round the end.
   merged([cy(.022,.1,'y',-.36,split+.62,0,12),cy(.035,.04,'y',-.36,split+.68,0,14),cy(.01,.2,'y',.24,split+.38,.12,8),cy(.036,.014,'z',-.86,.66,.33,18),cy(.02,.05,'x',.35,.2,.16,10),cy(.036,.014,'z',-.86,.66,-.33,18)],dark,g)
   merged([tube([[.34,.24,-.2],[.46,.26,-.24],[.5,.6,-.26],[.44,split+.1,-.24],[.3,split+.2,-.16]],.014,{seg:18,n:8}),tube([[-1,.36,.16],[-1.12,.38,.16],[-1.14,.9,.14],[-1.06,split+.24,.08],[-.9,split+.3,0]],.014,{seg:18,n:8})],dark,g)
   merged([...[-1,1].flatMap(k=>[cy(.24,.62,'x',.75,.36,k*.95,24),cy(.2,.12,'x',1.12,.36,k*.95,20),O(.7,.64,k*.95,.22,.14,.24),O(.75,.07,k*.95,.6,.1,.42)]),...Array.from({length:7},(_,i)=>cy(.255,.018,'x',.51+i*.08,.36,.95,24)),...Array.from({length:7},(_,i)=>cy(.255,.018,'x',.51+i*.08,.36,-.95,24))],grey,g)
   // The motors drive in from either side through a bevel stage; a brake disc
   // on each shaft, half under its guard.
   merged([-1,1].flatMap(k=>[cast([[-.26,.16],[.14,.16],[.18,.24],[.18,.5],[.1,.58],[-.2,.58],[-.28,.5],[-.28,.24]],.36,.03).translate(0,0,k*.72),cy(.15,.1,'x',.22,.36,k*.95,24),cy(.11,.12,'x',.2,.36,k*.95,20),cy(.16,.1,'z',-.05,.37,k*.52,24),bx(.1,.3,.3,.02,.36,k*.95)]),orange,g)
   merged([-1,1].flatMap(k=>[cy(.055,.2,'x',.36,.36,k*.95,14),cy(.1,.05,'x',.41,.36,k*.95,20)]),dark,g)
   merged([-1,1].flatMap(k=>[cy(.17,.016,'x',.33,.36,k*.95,30)]),zinc,g)
   merged([-1,1].flatMap(k=>[bx(.13,.13,.38,.345,.5,k*.95),bx(.13,.3,.03,.345,.4,k*.95+.19),bx(.13,.3,.03,.345,.4,k*.95-.19)]),yellow,g)
   B(g,yellow,2.15,.75,.32,.3,.2,.24);B(g,grey,-1.4,.6,-1.1,.35,.7,.25)
  }
 }

 // ---- Brakes: calipers under the spine that close on the fin on top of the
 // train: two red beams with bolted linings, silver bellows behind them.
 const pads=[]
 {
  const body=[],bell=[],hose=[];for(const x of [-.95,-.32,.32,.95])for(const k of [-1,1]){body.push(bx(.05,.3,.24,x,.05,k*.31),bx(.3,.05,.2,x,.16,k*.27));bell.push(cy(.085,.09,'z',x,-.02,k*.215,18),cy(.095,.02,'z',x,-.02,k*.265,18));hose.push(tube([[x,.1,k*.33],[x+.1,.17,k*.42],[x+.3,.24,k*.36]],.011,{seg:5,n:8}))}
  body.push(bx(2.3,.05,.12,0,.165,.38),bx(2.3,.05,.12,0,.165,-.38))
  // Between two of these units and the spine: a plate and its hangers.
  const hangers=h=>[bx(2.1,.03,.7,0,h-.015,0),...[-.95,-.32,.32,.95].flatMap(x=>[-1,1].flatMap(k=>[bx(.03,h-.14,.2,x,(h+.14)/2,k*.27),bx(.16,h-.17,.02,x,(h+.17)/2,k*.31)]))]
  const beamG=prep([bx(2.3,.13,.045,0,-.02,.085),...[-1.12,0,1.12].map(x=>bx(.02,.12,.06,x,-.02,.1))]),lin=bx(2.26,.12,.018,0,-.02,.05),linM=M(0x8d6a43,.85,.02,null)
  for(const c of clamps){
   const g=seat(c.s,root),pair=[];merged([...body,...hangers(under(c.s))],redS,g);merged(bell,zinc,g);merged(hose,cable,g,false)
   for(const k of [-1,1]){const pad=new T.Group();pad.userData.keep=true;pad.rotation.y=k<0?pi:0;g.add(pad);const b=new T.Mesh(beamG,redS),l=new T.Mesh(lin,linM);b.castShadow=true;pad.add(b,l);pair.push({pad,k})}
   pads.push({c,pair})
  }
  // The air line along the spine with a valve box at each unit.
  for(const [a,b] of [[782,816],[.4,20]]){for(const [z,d] of [[.36,.03],[.42,.02],[-.37,.024]])root.add(bar(a,b,d,s=>.55+spineUp(s),z,z<0?dark:zinc,{step:2.5,seg:7}))}
  for(const k of [-1,1])many(prep([bx(.34,.26,.14,.2,.52,k*.48),cy(.03,.12,'y',.1,.7,k*.48,10),cy(.03,.12,'y',.3,.7,k*.48,10)]),grey,clamps.filter(c=>(k>0)===c.id.startsWith('SF')).map(c=>on(c.s)))
  many(prep([cy(.13,.8,'x',-.2,1.08,0,18),bx(.3,.05,.3,-.4,.94,0),bx(.3,.05,.3,.1,.94,0)]),blueS,clamps.filter((c,i)=>i%3===1).map(c=>on(c.s)))
 }
 // ---- Drive tires: a pair to a set, lying flat, pinching the fin from both
 // sides, their gearmotors up beside the spine.
 const tyreR=.2,tyreZ=.235,tyres=[]
 const tread=new T.LatheGeometry([[.11,-.05],[.175,-.056],[.194,-.048],[tyreR,-.036],[tyreR,.036],[.194,.048],[.175,.056],[.11,.05]].map(p=>new T.Vector2(...p)),30),hub=prep([cy(.112,.06,'y',0,0,0,22),cy(.05,.13,'y',0,.03,0,14),...Array.from({length:5},(_,i)=>cy(.013,.08,'y',Math.cos(i*1.2566)*.075,-.005,Math.sin(i*1.2566)*.075,6))])
 {
  // h: the plate's height, under the spine; the shafts come down from it.
  const motor=(k,h)=>prep([bx(.26,.24,.26,0,h+.115,k*.52),cy(.105,.42,'y',0,h+.455,k*.52,20),cy(.115,.05,'y',0,h+.675,k*.52,20),bx(.12,.1,.09,.13,h+.395,k*.52),cy(.04,h+.075,'y',0,(h-.025)/2,k*tyreZ,12),cy(.07,.12,'y',0,h-.075,k*tyreZ,16),bx(.3,.05,.44,0,h-.015,k*.42)])
  for(const d of tyreSets){const h=Math.max(.225,under(d.s)-.02),l=[at(d.s)],parent=d.table?table:root;many(prep([motor(1,h),motor(-1,h)]),blueD,l,{parent});many(bx(.62,.035,1.34,0,h,0),redS,l,{parent})}
  for(const [i,d] of tyreSets.entries())for(const k of [-1,1]){const f=frameAt(d.s);tyres.push({d,i,k,p:f.p.clone().addScaledVector(f.b,k*tyreZ).addScaledVector(f.n,-.015),q:turnOf(f),a:0})}
 }
 const treadMesh=new T.InstancedMesh(tread,rubber,tyres.length),hubMesh=new T.InstancedMesh(hub,yellow,tyres.length);for(const o of [treadMesh,hubMesh]){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;o.userData.keep=true;root.add(o)}
 // ---- Proximity switches on brackets at the rails, each with its lamp.
 const leds=[]
 {
  const body=prep([bx(.13,.055,.055),cy(.02,.05,'x',.085,0,0,10)]),arm=h=>prep([bx(.05,h,.02,-.02,.02+h/2,0),bx(.05,.02,.16,-.02,.02+h,-.06)])
  for(const e of sensors){
   const p=e.table?onTable:root,f=frameAt(e.s),z=Math.sign(e.z)*(gauge-.24),k=new T.Group();k.position.copy(f.p).addScaledVector(f.b,z).addScaledVector(f.n,-.02);facing(k,f);p.add(k)
   const o=new T.Mesh(body,M(0x2a63b8,.45,.05,null));o.castShadow=true;k.add(o,new T.Mesh(arm(Math.max(.2,under(e.s)-.03)),redS),new T.Mesh(tube([[-.06,.01,0],[-.13,.03,.01],[-.16,.14,.02],[-.1,.3,.02]],.006,{seg:5,n:10}),cable))
   const l=new T.Mesh(new T.SphereGeometry(.011,8,6),new T.MeshBasicMaterial({color:0x2a1005,toneMapped:false}));l.position.set(-.02,.034,Math.sign(e.z)*-.02);l.userData.keep=true;k.add(l);leds.push({e,l})
  }
 }

 // ---- Walkways: plates under the brakes, the transfer track and the turn,
 // on beams between the frames, a red railing of three bars either side.
 const slab=(a,b,w,y,{step=1.2}={})=>{
  // y: under the rails when negative, else a level height.
  const q=(s,z,d=0)=>{const f=frameAt(s),p=f.p.clone().addScaledVector(f.h,z);p.y=(y<0?f.p.y+y:y)+d;return p},e=typeof w==='function'?w:k=>()=>k*w,l=e(-1),r=e(1)
  root.add(ribbon(a,b,s=>q(s,l(s)),s=>q(s,r(s)),walkM,{step,along:2.4,across:1.2}),ribbon(a,b,s=>q(s,r(s),-.09),s=>q(s,l(s),-.09),redD,{step,shadow:false}))
  for(const [k,z] of [[-1,l],[1,r]])root.add(ribbon(a,b,s=>q(s,z(s),k>0?-.24:.05),s=>q(s,z(s),k>0?.05:-.24),redS,{step}),ribbon(a,b,s=>q(s,z(s)-k*.03,k>0?.05:-.24),s=>q(s,z(s)-k*.03,k>0?-.24:.05),redS,{step}))
  return {q,l,r}
 }
 const fence=(q,z,a,b,{post=1.6,mat=redS,hs=[.38,.73,1.08],step=1.2}={})=>{
  const n=Math.max(1,Math.round((b-a)/step));for(let i=0;i<n;i++)for(const h of hs)beam(root,mat,q(a+(b-a)*i/n,z(a+(b-a)*i/n),h),q(a+(b-a)*(i+1)/n,z(a+(b-a)*(i+1)/n),h),h>1?.052:.042,h>1?.052:.042,{round:true})
  const m=Math.max(1,Math.round((b-a)/post));for(let i=0;i<=m;i++){const s=a+(b-a)*i/m;beam(root,mat,q(s,z(s),-.2),q(s,z(s),Math.max(...hs)),.05,.05,{round:true})}
 }
 const joists=(q,a,b,l,r,every=2.4)=>{for(let s=a+.2;s<b;s+=every)beam(root,redD,q(s,l(s),-.18),q(s,r(s),-.18),.12,.16)}
 for(const [a,b,near] of [[...walks.sv,walks.brake.w],[walks.sf[0],L,walks.brake.w],[0,walks.sf[1]-2.4,walks.beside],[walks.sf[1]-2.4,walks.sf[1],walks.brake.w]]){const {q,l,r}=slab(a,b,k=>()=>k<0?-near:walks.brake.w,walks.brake.y),i=k=>s=>k<0?-near+.04:walks.brake.w-.04;for(const k of [-1,1])if(k>0&&a===walks.sv[0]){fence(q,i(k),a,svcStairs.s);fence(q,i(k),svcStairs.s+svcStairs.top,b)}else fence(q,i(k),a,b);for(const z of [-Math.min(1.5,near-.1),1.5])root.add(sweep(a,b,rect(walks.brake.y-.42,walks.brake.y-.2,z-.08,z+.08),redM,{step:2,along:3,across:1}));joists(q,a,b,l,r)}
 // Across the end of each.
 for(const s of [walks.sv[1]]){for(const h of [.38,.73,1.08]){const f=frameAt(s),e=k=>{const p=f.p.clone().addScaledVector(f.h,k*(walks.brake.w-.04));p.y+=walks.brake.y+h;return p};beam(root,redS,e(-1),e(1),.045,.045,{round:true})}}
 {
  // Under the transfer track, level: the train swings away over it to the
  // exit side, so the rail there is a chain.
  const [a,b]=walks.back,{q,l,r}=slab(a,b,walks.transfer.w,walks.transfer.y,{step:4});fence(q,s=>walks.transfer.w-.04,a,b);joists(q,a,b,l,r)
  for(const k of [-1.7,0,1.7])beam(root,redM,q(a,k,-.36),q(b,k,-.36),.16,.24)
  for(let s=a;s<=b+.1;s+=(b-a)/6){beam(root,redS,q(s,-walks.transfer.w+.04,-.1),q(s,-walks.transfer.w+.04,1.08),.05,.05,{round:true})}
  for(let i=0;i<6;i++)for(const h of [.6,1.03]){const s=a+(b-a)*i/6,e=a+(b-a)*(i+1)/6,m=q((s+e)/2,-walks.transfer.w+.04,h-.07);beam(root,yellow,q(s,-walks.transfer.w+.04,h),m,.018,.018,{round:true});beam(root,yellow,m,q(e,-walks.transfer.w+.04,h),.018,.018,{round:true})}
  for(let x=-28;x<-10;x+=5.6)for(const z of [-1.7,1.7])pole([x,walks.transfer.y-.5,z],foot(x,z,.13),.13,{joint:false,cap:false})
 }
 {
  // In front of the station, following the turn: wide at the outside, cut
  // straight across where the station begins, and out to both girders at the
  // foot of the lift.
  const edgeOf=(s,k)=>walks.turn.w+(k<0?.74:.2)*Math.max(0,Math.min(1,(s-82.5)/3.6))
  const [a,b]=walks.front,{q,l,r}=slab(a,b,k=>s=>k*edgeOf(s,k),walks.turn.y,{step:.9});for(const k of [-1,1])fence(q,s=>k*(edgeOf(s,k)-.04),a+.4,b,{hs:[.3,.57,.84,1.1],step:.9});joists(q,a,b,l,r,2)
  // Across the end, between the stairs and the right girder: a red box.
  beam(root,redM,q(b-.17,-1.82,.15),q(b-.17,2.5,.15),.34,.34);beam(root,redS,q(b-.17,-.7,.335),q(b-.17,2.5,.335),.5,.02)
  for(const [s,z] of [[67.5,-1.6],[67.5,1.6],[73,-1.7],[73,1.5],[79,-1.7],[79,1.6],[85,-1.7],[85,1.7]]){const p=q(s,z);pole([p.x,p.y-.3,p.z],foot(p.x,p.z,.13),.13,{joint:false,cap:false})}
  // The way down to them from the lowered floor, in front and behind.
  for(const [x0,x1,x2,y] of [[...ramp.front,walks.turn.y],[...ramp.rear,walks.transfer.y]]){
   const g=new T.BufferGeometry(),w=2.1,p=[[x0,ramp.y],[x1,ramp.y],[x2,y]],pos=[],uv=[];for(let i=0;i<2;i++){const [a,b]=[p[i],p[i+1]],q=x2>x0?[[a,-w],[a,w],[b,-w],[b,-w],[a,w],[b,w]]:[[a,-w],[b,-w],[a,w],[b,-w],[b,w],[a,w]];for(const [c,z] of q){pos.push(c[0],c[1],z);uv.push(z/1.2,c[0]/1.2)}}
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const o=new T.Mesh(g,walkM);o.receiveShadow=true;root.add(o)
   const l=Math.hypot(x2-x1,ramp.y-y),k=Math.sign(x2-x0);for(const z of [-w,w]){const s=new T.Shape([[x0,ramp.y+.02],[x1,ramp.y+.02],[x2,y+.02],[x2,y-.24],[x0,y-.24]].map(q=>new T.Vector2(...q)));const m=new T.Mesh(new T.ExtrudeGeometry(s,{depth:.03,bevelEnabled:false}).translate(0,0,z-.015),redS);m.castShadow=true;root.add(m)}
  }
 }

 // ---- The transfer track's frame: blue columns, beams across that carry the
 // section on trolleys, a diagonal in plan (measured), and its drive.
 const trolleys=[],pins=[],xf=xferFrame
 {
  const X=[xf.x0,(xf.x0+xf.x1)/2,xf.x1],y=xf.top,box=(a,b,w=.3,h=.42)=>beam(root,blueM,a,b,w,h)
  for(const x of X){
   for(const z of [xf.z0,-6.6,xf.z1])if(z!==-6.6||x!==X[1]){const g=ground(x,z);beam(root,blueM,[x,g+.3,z],[x,y,z],.36,.36);B(root,concrete,x,g+.1,z,1.1,.5,1.1);B(root,blueS,x,g+.37,z,.6,.04,.6)}
   box([x,y-.21,xf.z0-.18],[x,y-.21,xf.z1+.18])
   // The runway under it.
   for(const h of [-.62,-.86])B(root,blueS,x,y+h,(xf.z0+xf.z1)/2,.24,.03,xf.z1-xf.z0);B(root,blueS,x,y-.74,(xf.z0+xf.z1)/2,.03,.24,xf.z1-xf.z0);B(root,blueS,x,y-.52,(xf.z0+xf.z1)/2,.1,.2,xf.z1-xf.z0)
  }
  for(const z of [xf.z0,xf.z1])box([xf.x0-.18,y-.21,z],[xf.x1+.18,y-.21,z]);beam(root,blueM,[xf.x0,y-.2,-9.6],[xf.x1,y-.2,-2.6],.22,.26);beam(root,blueM,[xf.x0,ground(xf.x0,xf.z0)+.8,xf.z0],[X[1],y-.5,xf.z0],.2,.2)
  // On the section: a girder over the spine and the trolleys.
  const half=(xf.x1-xf.x0)/2+.7;B(table,redM,(xf.x0+xf.x1)/2,TOP+.28,0,2*half,.34,.3);for(const x of X){B(table,redS,x,TOP+.05,0,.5,.12,.6);B(table,redS,x,y-1.03,0,.5,.12,1.9);for(const z of [-.75,.75])for(const k of [-1,1]){const w=new T.Mesh(new T.CylinderGeometry(.085,.085,.05,16).rotateZ(pi/2),dark);w.position.set(x+k*.09,y-.77,z);table.add(w);trolleys.push(w)}for(const z of [-.75,.75]){B(table,redS,x-.16,y-.88,z,.03,.4,.22);B(table,redS,x+.16,y-.88,z,.03,.4,.22)}}
  merged([bx(.4,.34,.4,X[1]+.5,y-1.0,-.4),cy(.14,.5,'z',X[1]+.5,y-.95,.05,18)],blueD,table);merged([cy(.115,.03,'x',X[1]+.5,y-.985,.24,20),cy(.03,.3,'x',X[1]+.4,y-.985,.24,14),bx(.26,.24,.2,X[1]+.24,y-.95,.2)],grey,table)
  // Pins that hold the section in line, one at each joint.
  for(const x of joints){const k=x<-20?-1:1;B(root,yellow,x+k*.34,TOP+.2,0,.44,.18,.22);B(table,redS,x-k*.32,TOP+.2,0,.2,.15,.19);const pin=new T.Mesh(cy(.045,.5,'x',0,0,0,18),zinc);pin.castShadow=true;pin.position.set(0,TOP+.2,0);pin.userData.keep=true;table.add(pin);pins.push({pin,x,k})}
 }
 // ---- The storage tracks and the shed over them.
 {
  const end=shed.x0+.9,l=joints[0]-end;for(const z of lanes){const p=new T.Group();p.position.z=z;root.add(p)
   for(const k of [-1,1]){const r=new T.Mesh(new T.CylinderGeometry(railR,railR,l,12).rotateZ(pi/2),railM);r.position.set((end+joints[0])/2-.01,RAIL,k*gauge);r.castShadow=true;p.add(r)}
   B(p,redM,(end+joints[0])/2-.01,(LOW+TOP)/2,0,l,TOP-LOW,2*spine.w);for(const k of [-1,1])B(p,yellow,end+.1,RAIL-.1,k*gauge,.3,.3,.3)
   many(tieG(level(sAt(-20))),redS,Array.from({length:Math.floor(l/1.16)},(_,i)=>new T.Matrix4().makeTranslation(joints[0]-.1-i*1.16,RAIL,z)))
   for(const x of [shed.x1-.3,-38,-44,-50])B(p,blueS,x,TOP+.15,0,.24,.3,1.1)}
  const {x0,x1,z0,z1,top}=shed,wall=(x,y,z,w,h,d,mat=shedM)=>{const g=new T.BoxGeometry(w,h,d),u=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*(Math.abs(n.getX(i))>.5?d:w)/1.6,u.getY(i)*(Math.abs(n.getY(i))>.5?d:h)/1.6);const o=new T.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;root.add(o)}
  const plinth=M(0x5d5a58,.9,0),gy=.1,mid=2.9
  for(const [z,k] of [[z0,-1],[z1,1]]){wall((x0+x1)/2,(top+mid)/2,z,x1-x0,top-mid,.12);wall((x0+x1)/2,(mid+gy)/2-.2,z,x1-x0,mid-gy+.4,.2,plinth)}
  wall(x0,(top+mid)/2,(z0+z1)/2,.12,top-mid,z1-z0);wall(x0,(mid+gy)/2-.2,(z0+z1)/2,.2,mid-gy+.4,z1-z0,plinth)
  // The front of the plinth, with the door of the store under the floor.
  {const {z,w,h}=shop.door,a=z-w/2-.02,b=z+w/2+.02,y0=gy-.4,y1=mid+.8,hi=shop.low+h+.02;for(const [p,q,u,v] of [[z0,a,y0,y1],[b,z1,y0,y1],[a,b,hi,y1],[a,b,y0,shop.low]])wall(x1,(u+v)/2,(p+q)/2,.2,v-u,q-p,plinth)}
  wall(x1,top-.35,(z0+z1)/2,.12,.7,z1-z0)
  B(root,M(0x6b6a68,.7,.2),(x0+x1)/2,top+.06,(z0+z1)/2,x1-x0+.5,.14,z1-z0+.5);B(root,redS,(x0+x1)/2,mid,z1+.09,x1-x0,.2,.04);B(root,redS,x1+.09,mid+.9,(z0+z1)/2,.04,.2,z1-z0)
  B(root,M(0x8d8b86,.9,0),(x0+x1)/2,3.6,(z0+z1)/2,x1-x0-.3,.16,z1-z0-.3)
  for(const z of [z0+.1,(z0+z1)/2,z1-.1])beam(root,blueS,[x1,mid+.6,z],[x1,top-.5,z],.22,.22)
  for(const x of [-36,-43,-50])for(const z of [-3.2,-10.2]){const o=B(root,new T.MeshStandardMaterial({color:0xffffff,emissive:0xf4f7ff,emissiveIntensity:.9}),x,top-.5,z,1.2,.06,.16,{shadow:false});o.userData.keep=true}
 }
 batch(root);batch(onTable)

 // ---- What moves.
 let chainRun=0;const m4=new T.Matrix4(),spin=new T.Quaternion(),pos=V(),was={t:0}
 return {S,root,innerRail,table,onTable,portal,pole,nearTable:own,
  update(s){
   const dt=Math.max(0,Math.min(.25,s.time-was.t));was.t=s.time
   const off=s.table?.z??0;table.position.z=off
   chainRun=(chainRun+(s.chainV??0)*dt)%.3048;chainTex.offset.y=-chainRun/.3048
   for(const w of trolleys)w.rotation.x=off/.085
   // Home at 0: driven through both tracks' ends; drawn back while it travels.
   const home=Math.abs(off)<.004?1:0;for(const p of pins){p.out=(p.out??home)+(home-(p.out??home))*Math.min(1,dt*3);p.pin.position.x=p.x-p.k*(.3-.24*p.out)}
   for(const {c,pair} of pads){const shut=s.brakeShut?.(c.brake)??1;for(const {pad,k} of pair)pad.position.z=k*(1-shut)*.035}
   tyres.forEach((t,i)=>{t.a+=(s.tyreV?.(t.d.id)??0)*dt/tyreR;spin.setFromAxisAngle(up,-t.k*t.a);pos.copy(t.p);if(t.d.table)pos.z+=off;m4.compose(pos,t.q.clone().multiply(spin),one);treadMesh.setMatrixAt(i,m4);hubMesh.setMatrixAt(i,m4)});treadMesh.instanceMatrix.needsUpdate=hubMesh.instanceMatrix.needsUpdate=true
   for(const {e,l} of leds)l.material.color.setHex(s.sensed?.(e.id)?0xffa020:0x2a1005)
  }
 }
}
