// What runs up the lift on either side of the rail, in three.js. To a rider's
// right the stairs: two deep black channels, level treads of bent plate with
// open risers and noses worn bright, a galvanized pipe handrail outside them,
// conduits, speakers and caged lamps. To the left arms that rise toward their
// tips with chain link on top, held by two thin cables.
//
// Solved from the player's front-seat video (26 s) with the lens found in the
// station, and counted along the whole lift there; the arms' spacing of 1.63 m
// fits the rail's published width, 2 in chain link and the cars in the video
// from outside. How the pieces meet under the rail cannot be seen, so that is
// an estimate. outside.js has the numbers that feet and hands need as well.
import * as T from 'three'
import {P,crestS} from './track.js'
import {station} from './platform.js'
import {liftFoot,liftWay as W} from './outside.js'
import {prep,bx,cy} from '../../engine/along.js'
import {blackBox,enclosure,jarLamp} from './nema.js'

// Arms and handrail posts stand in line, counted down from the flight of
// treads on the left just before the top.
const last=crestS-9.75,arms=Array.from({length:30},(_,i)=>last-W.post*(29-i)),flight=[crestS-8.4,crestS-6.3],top=[crestS-2.75,crestS-1.45]
const tilt=.373,lift=y=>-.27+Math.tan(tilt)*-(y+1.47)      // an arm's upper face, by how far out

export function buildLiftSide({root,small,S,many,cable}){
 const {M,B,beam,offs,frameAt,seat,merged,ribbon,sweep,rect,blackM,zinc,netM}=S
 const one=new T.Vector3(1,1,1),pipeM=M(0x9b9388,.55,.45,null),worn=M(0x9aa0a5,.32,.8,null),plate=M(0x17191d,.46,.4,null)
 const at=s=>{const f=frameAt(s);return new T.Matrix4().compose(f.p,new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.t,f.n,f.b)),one)}
 const over=crestS+8.6,x0=station.front+.03,foot=offs(liftFoot,-W.drop)
 // ---- The stairs. Both channels turn their flanges away from the treads.
 const channels=(a,b,k)=>{for(const [web,lip] of [[W.in,W.in-.06],[W.out,W.out+.06]]){
  const d=Math.sign(lip-web),l=[[-.5,web],[-.5,lip],[-.512,lip],[-.512,web+d*.01],[-.788,web+d*.01],[-.788,lip],[-.8,lip],[-.8,web]].map(([y,z])=>[y,z*k]);root.add(sweep(a,b,d*k>0?l:l.reverse(),blackM,{step:1.2}))}}
 channels(liftFoot-.05,over,1)
 // One tread: a plate with its front edge bent down, bright along the nose.
 // Its origin is the nose's upper edge.
 const w=W.out-W.in,z=(W.in+W.out)/2,tread=prep([bx(.25,.006,w,.125,-.003),bx(.006,.05,w,.003,-.025),bx(.006,.035,w,.247,-.018),bx(.2,.045,.006,.12,-.024,w/2-.004),bx(.2,.045,.006,.12,-.024,-w/2+.004)]),nose=prep([bx(.034,.003,w-.004,.016,.0012),bx(.003,.024,w-.004,-.0012,-.011)])
 // The noses' line, a tread at every step along it.
 const steps=(a,b)=>{const l=[];let p=offs(a,-W.drop),run=0;for(let s=a;s<b;s+=.02){const q=offs(s,-W.drop);run+=q.distanceTo(p);p=q;if(!l.length||run>=W.tread){l.push(q);run=0}}return l}
 const right=steps(liftFoot,crestS+.3),left=steps(...flight),put=(p,z)=>new T.Matrix4().makeTranslation(p.x,p.y,z)
 const all=[...right.map(p=>put(p,z)),...left.map(p=>put(p,-z))];many(tread,plate,all,{tile:25});many(nose,worn,all,{shadow:false,tile:25})
 // Level on from the platform: plates on the same two channels, legs.
 {
  const x1=foot.x,n=Math.round((x1-x0)/.62)
  for(const q of [W.in-.03,W.out+.03])B(root,blackM,(x0+x1)/2,P-.15,q,x1-x0,.29,.06)
  for(let i=0;i<n;i++){const d=(x1-x0)/n;B(root,plate,x0+d*(i+.5),P-.004,z,d-.012,.008,w)}
  for(const x of [x0+.12,x1-.3])for(const q of [W.in-.03,W.out+.03])beam(root,blackM,[x,0,q],[x,P-.29,q],.09,.09)
 }
 // ---- The handrail: posts on the outer channel, square to the slope, two
 // pipes through slip-on fittings.
 const high=s=>W.high*frameAt(s).n.y,rail=(s,k)=>offs(s,-W.drop+high(s)*k,W.rail)
 const posts=arms.filter(s=>s>liftFoot+.4);for(let s=last+W.post;s<over;s+=W.post)posts.push(s)
 const fit=[],fitting=prep([cy(.034,.1,'x',0,0,0,14),cy(.034,.09,'y',0,-.03,0,14)]),cross=prep([cy(.034,.1,'x',0,0,0,14),cy(.034,.1,'y',0,0,0,14)])
 const join=(s,k)=>{const m=at(s);m.setPosition(rail(s,k));return m}
 for(const s of posts){beam(small,pipeM,offs(s,-W.drop-.06,W.rail),rail(s,1),.048,.048,{round:true});fit.push(s)}
 for(const s of posts){const g=seat(s,small);merged([bx(.09,.07,.07,0,-W.drop-.04,W.rail-.035),cy(.036,.06,'y',0,-W.drop-.02,W.rail,14)],zinc,g,false)}
 const flat=[];for(let x=x0+.05;x<foot.x-.5;x+=(foot.x-x0-.05)/2)flat.push(x)
 for(const x of flat)beam(small,pipeM,[x,P-.2,W.rail],[x,P+W.high,W.rail],.048,.048,{round:true})
 for(const k of [1,.52]){
  const l=flat.map(x=>new T.Vector3(x,P+W.high*k,W.rail));for(let s=liftFoot;s<over;s+=s>50&&s<crestS-5?3.26:.5)l.push(rail(s,k));l.push(rail(over,k))
  for(let i=1;i<l.length;i++)beam(small,pipeM,l[i-1],l[i],.044,.044,{round:true})
  many(k===1?fitting:cross,pipeM,[...fit.map(s=>join(s,k)),...flat.map(x=>put(new T.Vector3(x,P+W.high*k,0),W.rail))],{parent:small,shadow:false,tile:30})
 }
 // Conduits clipped to the outside of the outer channel.
 {
  const pipe=(y,q,r)=>Array.from({length:8},(_,i)=>[y+r*Math.cos(i*Math.PI/4),q+r*Math.sin(i*Math.PI/4)])
  for(const [y,q,r] of [[-.54,1.222,.017],[-.585,1.222,.02],[-.635,1.219,.014]])root.add(sweep(liftFoot-.2,crestS-1,pipe(y,q,r),zinc,{step:2.4,shadow:false}))
  const clip=[];for(let s=liftFoot+.8;s<crestS-1;s+=W.post/1.5)clip.push(at(s));many(prep([bx(.04,.18,.012,0,-.585,1.244),cy(.026,.07,'x',.3,-.585,1.222,10)]),zinc,clip,{parent:small,shadow:false,tile:30})
 }
 // Speakers in strut frames outside it, a caged lamp under the middle pipe two
 // posts on from each; one more speaker past the phone. The first has a gray
 // junction box and a floodlight by it.
 const speaker=s=>{const g=seat(s,small);g.translateY(-W.drop+high(s)-.2);g.translateZ(W.rail+.29);g.scale.setScalar(1.12);blackBox(g,0,0,0);return g}
 for(let i=0;i<posts.length&&posts[i]<crestS-5;i+=4){speaker(posts[i]+.55);const s=(posts[i+2]??crestS)-.14;if(s<crestS-5){const g=seat(s,small);g.translateY(-W.drop+high(s)*.52-.2);g.translateZ(W.rail);jarLamp(g,0,0,0)}}
 speaker(crestS-.9)
 {
  const s=posts[0]-.25,g=seat(s,small);g.translateY(-W.drop+.42);g.translateZ(W.rail+.14);enclosure(g,.3,.36,.16,{lock:[[.11,0]]})
  const f=seat(posts[0]+.95,small);f.translateY(-W.drop+high(s)+.1);f.translateZ(W.rail+.05);merged([bx(.05,.14,.2),bx(.03,.12,.03,0,-.12)],zinc,f)
 }
 // ---- The arms, with one beam under the rail and short ones that carry the
 // stairs and stand out past them.
 {
  const long=1.22/Math.cos(tilt),I=(l,wide=.15,deep=.17)=>[bx(wide,.012,l,0,-.006,0),bx(.01,deep-.02,l,0,-deep/2,0),bx(wide,.012,l,0,-deep+.006,0)]
  const slant=I(long).map(g=>g.rotateX(tilt).translate(0,lift(-.86),-.86)),bolt=q=>[new T.TorusGeometry(.024,.006,8,18).translate(0,lift(q)+.075,q),cy(.007,.06,'y',0,lift(q)+.022,q,8)]
  const beamUnder=I(1.15).map(g=>g.translate(0,-.8,.875)),hanger=[bx(.15,.44,.016,0,-.58,-.2),bx(.15,.44,.016,0,-.58,.2),bx(.12,.1,.42,0,-.76,0),...[-.05,.05].flatMap(x=>[-.42,-.5].map(y=>cy(.012,.03,'z',x,y,-.215,6)))]
  many(prep([...slant,...hanger]),blackM,[...arms,...top].map(at),{parent:root});many(prep(beamUnder),blackM,[...arms,...posts.filter(s=>s>last+.1&&s<crestS+.5)].map(at),{parent:root})
  many(prep([...bolt(-1.27),...bolt(-.42)]),zinc,[...arms,...top].map(at),{parent:small,shadow:false,tile:30})
  // Along under them, from arm to arm.
  root.add(sweep(arms[0],last,rect(lift(-.5)-.12,lift(-.5)-.02,-.53,-.46),blackM,{step:3}))
 }
 // The fabric lies on them and runs out past their tips.
 for(const [a,b] of [[arms[0]-.12,last+.14],[top[0]-.1,top[1]+.1]]){
  root.add(ribbon(a,b,s=>offs(s,lift(-1.72)+.02,-1.72),s=>offs(s,lift(-.3)+.02,-.3),netM,{step:1.4,across:.431,along:.431,shadow:false}))
  for(const q of [-1.27,-.42]){const y=lift(q)+.075;root.add(sweep(a,b,[[y-.004,q],[y+.004,q+.005],[y+.004,q-.005]],cable,{step:2.8,shadow:false}))}
 }
 // ---- To the left near the top a short flight of its own, its handrail
 // closed at the lower end.
 {
  const [a,b]=flight;channels(a-.05,b+.12,-1)
  for(const k of [1,.52]){let q=null;for(const [s,e] of [[a-.1,W.in+.2],[a-.1,W.rail],[(a+b)/2,W.rail],[b+.1,W.rail]]){const p=offs(s,-W.drop+high(s)*k,-e);if(q)beam(small,pipeM,q,p,.044,.044,{round:true});q=p}}
  for(const [s,e] of [[a-.1,W.in+.2],[a-.1,W.rail],[(a+b)/2,W.rail],[b+.1,W.rail]])beam(small,pipeM,offs(s,-W.drop-.06,-e),offs(s,-W.drop+high(s),-e),.048,.048,{round:true})
 }
 // ---- Past the crest: black plates down the first of the drop on both sides.
 {
  const m=[],mid=(W.in+W.out)/2;for(let s=crestS+.85;s<over;s+=.98)m.push(at(s))
  many(prep([bx(.9,.03,w,0,-W.drop,mid),bx(.9,.03,w,0,-W.drop,-mid),bx(.08,.18,2.5,0,-.9,0)]),blackM,m,{parent:root});channels(crestS+.4,over,-1)
  const l=[];for(let s=crestS+.4;s<=over;s+=1.02)l.push(s)
  for(const k of [1,.52])for(let i=1;i<l.length;i++)beam(small,pipeM,offs(l[i-1],-W.drop+.95*k,-W.rail),offs(l[i],-W.drop+.95*k,-W.rail),.044,.044,{round:true})
  for(const s of l.filter((_,i)=>i%2===0))beam(small,pipeM,offs(s,-W.drop-.06,-W.rail),offs(s,-W.drop+.95,-W.rail),.048,.048,{round:true})
  // Floodlights on their posts at the very top.
  const f=frameAt(crestS-.3).p;for(const k of [1,-1]){beam(small,pipeM,[f.x,f.y-W.drop,k*1.32],[f.x,f.y+1.1,k*1.32],.05,.05,{round:true});B(small,M(0xcfd3d5,.4,.4,null),f.x,f.y+1.2,k*1.32,.12,.26,.36)}
 }
}
