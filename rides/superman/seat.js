// One row of Superman's train as far as it tilts: the molded shell behind the
// four seats, the seats, the arms between them, the harness and the flaps
// round the legs. B&M flying coaster, 2003.
//
// Sizes: frames of the player's off-ride video, one with the seats down (9 s),
// one with a train flying past square to the camera (29 s). Their cameras were
// worked out from the parts that repeat every 2.56 m along the train and from
// the row of headrests; what shows in both, the link's lug, the outer armrest
// and the shell's foot, gives the hinge and the tilt: 88 degrees, the riders
// flat under the track (REALISM.md).
//
// Sets of axes. The car's: x forward from the row's middle, y up from the
// middle of the rails, z to a rider's right, the seats standing upright. Most
// numbers here are first [ahead of the big pin, above it]. A seat's: x across,
// y up from the raised floor, z ahead of the pin, leaning back with the seat.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {loft,chaikin,pipe,patch,crisp,place,through,facing,mirrored} from '../../engine/shapes.js'
import {kitOf} from '../hydra/paint.js'
import {RAIL,P,SEATS,SEAT,seatZ} from './track.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
export const kit=kitOf({
 red:[0xc9101f,.3,.02,.8],redD:[0x7c0a12,.42,.02,.4],yellow:[0xe39a02,.34,.02,.5],blue:[0x0d3fa0,.32,.03,.7],blueD:[0x0a2e78,.4,.03,.4],
 silver:[0xcdd0d2,.42,.35,.25],steel:[0xaeb3b6,.34,.85,0],chrome:[0xdadde0,.16,1,0],shell:[0xd3d3cf,.5,.05,.2],zinc:[0x8f979b,.5,.6,0],
 rubber:[0x17181a,.6,.02,.05],vest:[0x2c2e31,.72,.02,0],hose:[0x101112,.8,0,0],bronze:[0x6b563a,.45,.5,0],gold:[0xd9a63a,.35,.8,0],bolt:[0x9a9ea0,.38,.8,0],hole:[0x060607,.95,0,0],carrier:[0x59646f,.5,.3,.1],tread:[0xb3b2a9,.5,.02,.15],hub:[0xc9ced0,.36,.5,.1],plate:[0x3a3c3e,.5,.5,0]
})

// ---- Where things are. The big pin, the shell's own hinge and the arm.
export const pin={x:-.3,y:P-RAIL+1.87},pinZ=1.25
export const swing=1.54                             // sitting to flying
export const hinge={x:.03,y:-.2}                    // of the shell, from the pin
const lug0=[-.054,-1.021],top0=[-.235,-.775],armL=Math.hypot(...top0),linkL=Math.hypot(top0[0]-lug0[0],top0[1]-lug0[1])
const spin=([x,y],a)=>[hinge.x+(x-hinge.x)*Math.cos(a)+(y-hinge.y)*Math.sin(a),hinge.y-(x-hinge.x)*Math.sin(a)+(y-hinge.y)*Math.cos(a)]
export const tiltPoint=spin
export const ram={x:-.805,y:.26,on:[-.279,-.049]}      // the cylinder's rear mount, its lug on the arm
// The linkage at a tilt: how far the arm has turned, where its lower pivot
// and the shell's lug are, the link's and the cylinder's angles.
export function linkage(a){
 const g=spin(lug0,a),d=Math.hypot(...g),u=(armL*armL-linkL*linkL+d*d)/(2*d),h=Math.sqrt(Math.max(0,armL*armL-u*u)),ex=g[0]/d,ey=g[1]/d,t=[ex*u+ey*h,ey*u-ex*h]
 const arm=Math.atan2(t[1],t[0])-Math.atan2(top0[1],top0[0]),turn=arm>0?arm-2*pi:arm,c=Math.cos(turn),s=Math.sin(turn)
 const rod=[ram.on[0]*c-ram.on[1]*s,ram.on[0]*s+ram.on[1]*c]
 return {arm:turn,top:t,lug:g,link:Math.atan2(g[1]-t[1],g[0]-t[0]),ram:Math.atan2(rod[1]-ram.y,rod[0]-ram.x),reach:Math.hypot(rod[0]-ram.x,rod[1]-ram.y)}
}
export const linkLength=linkL,armTop=top0
// The roller on the arm that runs in the station's channel (sam.js), from the
// big pin with the seats down; z: across, in the channel.
export const roller={x:.11,y:.25,z:1.41,r:.075}

// ---- Seat space.
export const RAKE=.2
export const pan={top:.585,back:.31,pivot:[.585,.45],lip:{y:.565,z:.6,r:.04},beam:.62,floor:.45}
const cr=Math.cos(RAKE),sr=Math.sin(RAKE)
export const lean=([y,z])=>{const a=y-pan.pivot[0],b=z-pan.pivot[1];return [pan.pivot[0]+a*cr+b*sr,pan.pivot[1]+b*cr-a*sr]}
// From level [ahead of the pin, above the floor] into the seat's [y,z].
export const raked=([x,y])=>{const a=y-pan.pivot[0],b=x-pan.pivot[1];return [pan.pivot[0]+a*cr-b*sr,pan.pivot[1]+b*cr+a*sr]}
const floorY=P-RAIL
export const seatMatrix=(z=0)=>new T.Matrix4().makeRotationY(pi/2).setPosition(pin.x,floorY,z).multiply(new T.Matrix4().makeTranslation(0,pan.pivot[0],pan.pivot[1])).multiply(new T.Matrix4().makeRotationX(-RAKE)).multiply(new T.Matrix4().makeTranslation(0,-pan.pivot[0],-pan.pivot[1]))
const h0=raked([.114,1.561])
export const axle=V(0,h0[0],h0[1])                    // the harness turns about this, under the hood
export const openTurn=.95
export const turnOf=x=>(x.h-1)*openTurn-(x.pull||0)*.03

// The two locks the release keys go into, one over the other in either end of
// the plate over the lap: across, ahead of the pin, over the floor.
export const lockAt={x:.228,pin:[.762,1.002],vest:[.77,.954]}

const slab=(pts,depth,bevel=0)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2});return g.translate(0,0,-depth/2+bevel)}
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
const line=(keys,x)=>{let i=0;while(i<keys.length-2&&x>keys[i+1][0])i++;const [a,p]=keys[i],[b,q]=keys[i+1];return mix(p,q,clamp((x-a)/(b-a)))}

// ---- The shell, from the pin: its front follows the seats' lean; at either
// end a wing reaches out past the arm, yellow in front with a red visor on top.
// The edges of hood and wing are measured where the same edge shows from two
// sides, seated at 9.5 s and flying toward the camera at 193 s.
const inner=1.17,outer=1.584
const edge=y=>line([[-1.29,1.507],[-.96,1.517],[-.69,1.528],[-.47,1.561],[-.37,1.572],[-.2,outer]],y),warp=(z,y)=>z<inner?z:inner+(z-inner)*(edge(y)-inner)/(outer-inner)
const wingIn=through([[-1.42,.245],[-1.087,.18],[-.959,.155],[-.703,.113],[-.5,.08],[-.41,.078],[-.3,.092],[-.2,.14]]),wingOut=through([[-1.42,.279],[-1.11,.279],[-.96,.267],[-.82,.244],[-.69,.216],[-.55,.198],[-.4,.204],[-.28,.232],[-.2,.25]])
const front=(y,z)=>{const a=Math.abs(z);return a<=inner?.06+.204*(-.47-y):mix(wingIn(y)[0],wingOut(y)[0],clamp((a-inner)/(outer-inner))**1.25)}
const foot=through([[1.17,-1.3],[1.24,-1.365],[1.32,-1.391],[1.372,-1.37],[1.464,-1.315],[1.507,-1.287]])
const bottom=z=>{const a=Math.abs(z);return a<=inner?-1.27:foot(warp(a,-1.3))[0]}
// Where the hood's yellow ends on top, [x, y] by z, swept forward to the ends;
// from there the visor rises to its own edge and leans over the riders.
const crestAt=through([[0,-.092,-.13],[.15,-.069,-.138],[.33,-.04,-.15],[.5,-.013,-.157],[.66,.004,-.164],[.78,.022,-.171],[.87,.05,-.177],[.95,.084,-.182],[1.05,.113,-.195],[1.17,.137,-.209],[1.3,.16,-.231],[1.46,.208,-.26],[outer,.236,-.28]])
const visorAt=through([[.6,.0,-.158],[.7,.009,-.16],[.8,.03,-.148],[.87,.055,-.125],[.95,.077,-.1],[1.05,.122,-.076],[1.17,.169,-.056],[1.3,.195,-.047],[1.38,.209,-.061],[1.46,.208,-.112],[1.52,.209,-.15],[outer,.213,-.19]])
// The lower edge of the hood: up over each headrest, down in a point either
// side of it, then round the holes the harness comes out of.
const lip=z=>{const d=Math.abs(z);if(d>1.168)return -.35;const r=Math.abs(d-.99+(d<.66?SEAT:0));return line([[.092,-.28],[.104,-.31],[.116,-.4],[.125,-.42],[.135,-.415],[.145,-.35],[.155,-.325],[.19,-.322],[.205,-.34],[.215,-.35]],r)}
// Over the top, u 0 at the front edge, .6 on the crest, 1 behind. Its back is
// flat and leans forward at the top: flying it lies close under the beam
// between the pins.
function hood(z,u){
 const [xc,c]=crestAt(Math.abs(z)),y0=lip(z),x0=.105+.02*smooth((Math.abs(z)-.9)/.25),xr=Math.min(-.085,xc-.03),yr=-.32
 if(u<.6){const t=u/.6,a=t*pi/2;return [mix(mix(xc,x0,Math.cos(a)**.75),mix(x0,xc,t),.4),mix(mix(y0,c,Math.sin(a)),mix(y0,c,t),.4),z]}
 const t=(u-.6)/.4*pi/2;return [mix(xc,xr,Math.sin(t)),mix(yr,c,Math.cos(t)),z]
}
// The back's line from the side; near the ends the shell thins to its skin.
const backLine=[[-1.32,-.01],[-1.24,-.09],[-1.157,-.119],[-.864,-.133],[-.55,-.118],[-.32,-.09]]
const backX=(y,z)=>mix(line(backLine,y),front(y,z)-.05,smooth((Math.abs(z)-1.08)/.12))
function rear(z,v){                                  // v 0 at the hood, 1 at the bottom
 const h=hood(z,1),y=mix(h[1],bottom(z),v),x=mix(h[0],backX(y,z),smooth(v/.16)),d=Math.abs(z)
 // Two shallow scoops a side, as deep as they show from behind.
 let o=0;for(const [c,yc] of [[.33,-.72],[.62,-.78]]){const e=((d-c)/.085)**2+((y-yc)/.2)**2;if(e<1)o-=.035*(1-e)}
 return [x+o,y,z]
}
const zs=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n))
function shell(k){
 const L=kit(),grid=(paint,z0,z1,nz,f,nv,out)=>L.add(paint,crisp(facing(patch((u,v)=>f(mix(z0,z1,u),v),nz,nv),out),50))
 // The inner wall behind the seats, the yellow hood with its lip.
 grid('redD',0,inner,6,(z,v)=>{const y=mix(-1.27,-.33,v);return [front(y,z),y,z]},4,[1,0,0])
 grid('yellow',0,1.174,150,(z,u)=>hood(z,u*.6),14,[1,.5,0])
 const low=z=>.24*Math.cos(clamp(z/.62)*pi/2)**1.4
 grid('yellow',0,1.174,150,(z,v)=>{const p=hood(z,0);return [p[0]-.03*v,p[1]+.004*v,z]},1,[0,-1,0])
 grid('yellow',0,.62,16,(z,u)=>hood(z,mix(.6,1,u)),6,[-1,.5,0]);grid('red',.62,inner,16,(z,u)=>hood(z,mix(.6,1,u)),6,[-1,.5,0])
 // The holes over the shoulders.
 for(let i=0;i<SEATS;i++)for(const d of [-1,1]){const z=seatZ(i)+d*.172;if(z>0)L.add('hole',box(.07,.07,.04,.07,-.35,z))}
 // The wing: a skin of its own past the arm, the visor over it running in to
 // the hood; on its front the yellow face, red in the lower outer corner.
 const skin=(y,z)=>{const [xc,b]=crestAt(z),[xt,t]=visorAt(z);if(y<=b)return z<inner?xc:front(y,z);const s=clamp((y-b)/Math.max(.004,t-b)),x0=z<inner?xc:front(b,z);return mix(x0,xt,s)+.012*Math.sin(pi*s)*smooth((t-b)/.05)}
 const ring=(z,y0,th)=>{const t=Math.max(crestAt(z)[1]+.004,visorAt(z)[1]),n=24,f=[];for(let i=0;i<=n;i++){const y=mix(y0,t,1-(1-i/n)**1.35);f.push([skin(y,z),y])}
  const r=f.slice(0,-1).map(([x,y])=>[x-th*(1-.5*clamp((y-t+.03)/.03)**2),y]).reverse();return [...f,...r].map(([x,y])=>[x,y,warp(z,y)])}
 L.add('red',crisp(loft([.6,.7,.78,.84,.9,.95,1.0,1.05,1.11,1.172].map(z=>ring(z,crestAt(z)[1]-.004,.045))),40))
 L.add('red',crisp(loft([[inner,1],[1.22,1],[1.27,1],[1.32,1],[1.37,1],[1.42,.9],[1.47,.7],[1.51,.45],[1.545,.28],[1.568,.18],[outer,.1]].map(([z,k])=>ring(z,bottom(z),.055*k))),40))
 L.add('yellow',crisp(facing(patch((u,v)=>{const z=mix(inner+.001,outer-.003,u),y=mix(line([[1.17,-1.31],[1.295,-1.2],[outer,-.8]],z),crestAt(z)[1],v);return [skin(y,z)+.003,y,warp(z,y)]},14,36),[1,0,0]),50))
 // Its side: from the wing's front edge a wall runs back outside arm and link,
 // flared out toward the front; its rear edge leaves the arm its room. On it,
 // at the front edge, the yellow field with the blue line. Outline from the
 // train flying past square to the camera (29 s).
 {
  const zE=y=>y<-.2?edge(y):line([[-.19,1.58],[-.15,1.52],[-.112,1.46],[-.061,1.38]],y)-.004,low=-1.287,high=-.075
  const xb=y=>line([[-1.29,.035],[-1.25,-.008],[-1.06,-.015],[-1.0,-.056],[-.82,-.092],[-.61,-.108],[-.45,-.025],[-.26,.068],[-.16,.112],[-.075,.15]],y),xf=y=>skin(y,Math.min(outer,zE(y)+.004))
  const wall=(x,y,d=0)=>{const e=zE(y),z0=Math.min(1.315,e-.02),t=clamp((x-xb(y))/(xf(y)-xb(y)));return [x,y,mix(z0,e+.004,.82*t+.18*t**3)-d]}
  const by=y=>{const f=xf(y);return y<-.7||y>-.2?f:Math.min(f,line([[-.7,.215],[-.63,.162],[-.469,.102],[-.345,.078],[-.259,.105],[-.2,.217]],y))},yy=y=>{const f=xf(y);return y<-.71||y>-.23?f:Math.min(f,line([[-.71,.21],[-.55,.14],[-.386,.112],[-.302,.118],[-.266,.158],[-.23,.225]],y))}
  const part=(paint,a,b,n,d=0,o=1)=>L.add(paint,crisp(facing(patch((u,v)=>{const y=mix(low,high,v);return wall(mix(a(y),b(y),u),y,d)},n,64),[0,0,o]),50))
  part('red',xb,by,14);part('blue',by,yy,4);part('yellow',yy,xf,6);part('redD',xb,xf,14,.016,-1)
  L.add('red',facing(patch((u,v)=>{const y=mix(low,high,v),p=wall(xb(y),y,.016*u);return p},1,64),[-1,0,0]))
 }
 grid('red',0,.62,30,(z,v)=>rear(z,mix(low(z),1,v)),16,[-1,0,0]);grid('yellow',0,.62,30,(z,v)=>rear(z,v*low(z)),5,[-1,0,0]);grid('red',.62,inner,24,(z,v)=>rear(z,v),16,[-1,0,0])
 L.add('red',facing(patch((u,v)=>{const p=rear(inner,v);return [mix(p[0],front(p[1],inner)-.02,u),p[1],inner-.001]},2,16),[0,0,1]))
 // The white strip under the back, the seams and their bolts.
 L.add('shell',facing(patch((u,v)=>{const z=mix(0,1.16,u),y=mix(-1.31,-1.19,v);return [backX(y,z)-.008,y,z]},8,1),[-1,0,0]))
 L.add('shell',facing(patch((u,v)=>{const z=mix(0,1.16,u);return [mix(backX(-1.31,z)-.008,front(-1.31,z)+.01,v),mix(-1.31,-1.27,v),z]},8,1),[0,-1,0]))
 for(const z of [.13,.5,.87,1.1])L.add('bolt',rod(.012,.012,'x',backX(-1.25,z)-.012,-1.25,z,6))
 for(const [y,z] of [[-.42,.05],[-.42,.45],[-.42,.85],[-.75,.05],[-1.05,.05],[-1.1,.6],[-1.1,1.0],[-.55,1.05],[-.8,1.08]]){const v=clamp((y-hood(z,1)[1])/(bottom(z)-hood(z,1)[1])),p=rear(z,v);L.add('bolt',rod(.0095,.008,'x',p[0]-.003,y,z,8))}
 for(const y of [-.42,-.68,-.96,-1.16])for(const z of [1.2,1.13])L.add('bolt',rod(.011,.008,'x',front(y,z)+.003,y,z,10))
 // Bolts on the hood between the seats.
 for(const z of [.045,.6,.715]){const p=hood(z,.09);L.add('bolt',rod(.011,.01,'x',p[0]+.002,p[1],z,10))}
 // The bracket on its back the link takes hold of, and the locking lug lower in.
 L.add('silver',crisp(slab([[lug0[0]-.045,lug0[1]+.02],[lug0[0],lug0[1]+.05],[lug0[0]+.055,lug0[1]+.03],[.085,-1.2],[.1,-1.36],[.05,-1.36],[-.01,-1.2]],.035,.005)),place(0,0,pinZ))
 L.add('steel',rod(.032,.05,'z',...lug0,pinZ,18));L.add('bolt',rod(.02,.062,'z',...lug0,pinZ,6))
 L.add('zinc',box(.09,.1,.05,backX(-1.13,.93)-.02,-1.13,.93));L.add('steel',rod(.035,.08,'z',backX(-1.13,.93)-.06,-1.12,.93,18))
 // The white cheek it is hung by, on its hinge.
 L.add('silver',crisp(slab([[-.03,-.56],[-.085,-.4],[-.02,-.17],[.0,-.15],[.06,-.15],[.085,-.18],[.07,-.3]],.03,.004)),place(0,0,1.165));L.add('steel',rod(.034,.1,'z',hinge.x,hinge.y,1.185,18));L.add('bolt',rod(.02,.115,'z',hinge.x,hinge.y,1.187,6))
 // A split down the middle of its back.
 L.add('hole',facing(patch((u,v)=>{const p=rear(.004*u,v);p[0]-=.0015;return p},1,12),[-1,0,0]))
 for(const g of L.list){const m=new T.Matrix4().makeTranslation(pin.x,pin.y,0),a=g.clone().applyMatrix4(m);k.list.push(a,mirrored(a))}
}

// ---- A seat, in its own axes; back() takes [level x, y above the floor].
const q=(x,y)=>raked([x,y])
function cushions(k,M){
 // The back: half width, how far its sides stand forward, from the pan up to
 // the headrest; the wide part ends at the shoulders.
 const rows=[[.56,.2,.0,.02],[.66,.205,.0,.05],[.8,.21,.0,.06],[.95,.212,.0,.062],[1.1,.212,.0,.06],[1.24,.208,.002,.055],[1.31,.195,.004,.04],[1.345,.165,.004,.02],[1.36,.125,.002,.008],[1.42,.112,.002,.006],[1.52,.103,.004,.006],[1.6,.092,.006,.006],[1.635,.076,.0,.004],[1.65,.05,-.015,.0]]
 k.add('blue',loft(rows.map(([y,w,f,b])=>{const z=pan.back+f;return chaikin([[-w*.7,z],[w*.7,z],[w*.92,z+b],[w,z+b*.8],[w,z-.07],[-w,z-.07],[-w,z+b*.8],[-w*.92,z+b]]).map(([x,zz])=>[x,y,zz])})),M)
 // The pan: short, two troughs, its front rounded over; a gray skin beneath.
 const pr=[[.3,.2,.6,.55],[.33,.212,.588,.52],[.4,.216,.583,.505],[.5,.216,.583,.5],[.56,.214,.584,.505],[.6,.21,.578,.515],[.625,.2,.562,.53],[.632,.19,.548,.538]]
 k.add('blue',loft(pr.map(([z,w,t,b])=>{const h=[[.02,t+.012],[.3*w,t+.002],[.62*w,t],[.88*w,t+.014],[w,t+.004],[w,b]];return chaikin([...h,...h.map(([x,y])=>[-x,y]).reverse()],1).map(([x,y])=>[x,y,z])})),M)
 k.add('shell',loft([[.27,.16,.52,.46],[.4,.18,.51,.455],[.52,.18,.508,.46],[.61,.16,.515,.48]].map(([z,w,t,b])=>chaikin([[-w,t],[w,t],[w*.9,b],[-w*.9,b]],1).map(([x,y])=>[x,y,z]))),M)
 // The arm under it, from the shell's foot down to the post between the shins:
 // a silver box, along its back a yellow cover. [ahead, inner, outer edge, half width]
 const keel=[[[.075,.625],[-.005,.6],.075],[[.096,.61],[.008,.578],.075],[[.204,.51],[.053,.421],.072],[[.33,.469],[.17,.357],.068],[[.447,.428],[.327,.336],.064],[[.584,.371],[.52,.313],.058],[[.7,.31],[.69,.254],.052]]
 const on=(a,x,y)=>{const r=q(x,y);return [a,r[0],r[1]]}
 k.add('silver',crisp(loft(keel.map(([i,o,w])=>[on(-w,...i),on(w,...i),on(w,...o),on(-w,...o)])),30),M)
 k.add('yellow',crisp(loft(keel.map(([i,o,w],n)=>{const d=[i[0]-o[0],i[1]-o[1]],m=Math.hypot(...d),b=[.012,.03,.034,.034,.03,.026,.012][n],p=(a,u)=>on(a,o[0]+d[0]/m*u,o[1]+d[1]/m*u);return chaikin([p(-w-.006,.014),p(w+.006,.014),p(w*.9,-b*.55),p(w*.45,-b),p(-w*.45,-b),p(-w*.9,-b*.55)],1)})),40),M)
 for(const s of [-1,1])for(const [x,y] of [[.62,.33],[.655,.3]]){const c=on(s*.056,x,y);k.add('bolt',rod(.009,.008,'x',...c,8),M)}
 k.add('blue',crisp(loft([[.6,.5,.045,.05],[.66,.47,.043,.055],[.72,.42,.04,.055],[.755,.35,.036,.05],[.765,.29,.032,.045]].map(([x,y,w,d])=>chaikin([[-w,-d/2],[w,-d/2],[w,d/2],[-w,d/2]],1).map(([a,b])=>{const r=q(x+b,y+b*.3);return [a,r[0],r[1]]}))),40),M)
 // The kick lever: a slotted plate hanging ahead of the post, turned with it.
 const lv=q(.8,.3);k.add('steel',chip(.03,.15,.006,.002,.0,lv[0]-.03,lv[1]+.02),M);k.add('hole',box(.008,.08,.008,0,lv[0]-.045,lv[1]+.02),M)
}
// The arms between the seats and outside them: a white box bent up along the
// thighs with its nose cut off at the corners, wide between two seats and slim
// outside, bronze plates with gold bolts on the nose. The pad on the wide ones
// rises to a ridge for either rider's elbow; the outer ones have a flat strip.
const armSide=[[.2,-1.2],[.55,-1.142],[.592,-1.118],[.79,-.935],[.838,-.9],[.838,-.872],[.795,-.842],[.735,-.842],[.555,-.99],[.5,-1.008],[.2,-1.03]]
export const armHalf={mid:.085,end:.042}
function arms(k){
 const M=new T.Matrix4().makeTranslation(pin.x,pin.y,0)
 for(let i=0;i<=SEATS;i++){
  const z=(i-SEATS/2)*SEAT,end=i===0||i===SEATS,zz=end?Math.sign(z)*1.262:z,w=end?armHalf.end:armHalf.mid,A=place(0,0,zz).premultiply(M)
  k.add('silver',crisp(slab(armSide,2*w,.004),30),A)
  // The plates over the nose's sides, the bolts along the lower edge.
  const nose=[[.7,-1.012],[.785,-.932],[.832,-.898],[.832,-.876],[.792,-.848],[.752,-.848],[.7,-.9]]
  for(const s of [-1,1]){if(!end)k.add('bronze',crisp(slab(nose,.005,.001),30),place(0,0,s*(w+.0015)).premultiply(A))
   for(let j=0;j<6;j++){const u=j/5;if(!end||s*zz<0)k.add('gold',rod(.0075,.01,'z',mix(.61,.77,u),mix(-1.088,-.94,u),s*(w+.003),8),A)}
   k.add('steel',rod(.011,.008,'z',.775,-.885,s*(w+.004),10),A)}
  if(end)k.add('bronze',crisp(slab([[.79,-.935],[.838,-.9],[.838,-.872],[.795,-.842],[.768,-.842],[.768,-.955]],2*w+.008,.002),30),A)
  if(end){
   k.add('blue',crisp(slab([[.44,-1.011],[.55,-.99],[.73,-.842],[.72,-.815],[.7,-.812],[.545,-.945],[.45,-.975]],.074,.01),40),A)
  }else{
   // [ahead, base, height over it, half width]
   const pad=[[.49,-1.006,.02,.07],[.51,-1.004,.07,.088],[.55,-.99,.115,.1],[.6,-.95,.148,.106],[.655,-.905,.15,.107],[.71,-.862,.118,.106],[.755,-.845,.1,.103],[.79,-.842,.075,.095],[.806,-.844,.03,.08]]
   k.add('blue',loft(pad.map(([x,y,h,p])=>{
    const top=u=>y+h*(1-.34*Math.exp(-((u/.42)**2))-.42*Math.abs(u)**7),q=[-1,-.94,-.82,-.66,-.5,-.34,-.17,0,.17,.34,.5,.66,.82,.94,1]
    return [[x,y-.004,-p*.93],...q.map(u=>[x,top(u),u*p]),[x,y-.004,p*.93]]
   })),A)
  }
  // The steel flange it is bolted to the shell with.
  k.add('steel',box(.014,.2,w*2+.03,.205,-1.115,0),A)
 }
}
// Either side of each back, on the shell's wall: the block the vest hangs from.
export const vestHook={x:.15,l:.1,y:1.4}
function hooks(k){
 for(let i=0;i<SEATS;i++)for(const d of [-1,1]){const M=place(pin.x,floorY,seatZ(i)+d*vestHook.x);k.add('rubber',chip(.05,.085,.07,.008,vestHook.l,vestHook.y,0),M);k.add('bolt',rod(.009,.006,'x',vestHook.l+.027,vestHook.y+.02,0,8),M)}
}
export function rowKit(){
 const k=kit();shell(k);arms(k);hooks(k)
 for(let i=0;i<SEATS;i++)cushions(k,seatMatrix(seatZ(i)))
 return k
}

// ---- The harness, closed, in the seat's axes about its axle. Measured in the
// off-ride video: from the side at 9.5 s, with the camera worked out there, and
// square from the front on the lift at 193 s. Two slim tubes come out of the
// hood close beside the headrest, flare out round the shoulders, bend down over
// the chest and draw in again to the yellow plate over the lap; padded from
// the flare to below the hands, bare silver either side of that.
const hl=([x,l,y])=>{const r=q(l,y);return [x,r[0]-axle.y,r[1]-axle.z]}      // across, ahead of the pin, over the floor
const tube=[[.158,.114,1.561],[.172,.15,1.531],[.23,.205,1.496],[.252,.27,1.468],[.25,.33,1.446],[.237,.41,1.414],[.215,.492,1.384],[.197,.56,1.354],[.188,.6,1.326],[.182,.63,1.285],[.178,.651,1.238],[.175,.668,1.19],[.172,.686,1.142],[.17,.712,1.09],[.17,.738,1.045]]
const tubeCurve=new T.CatmullRomCurve3(tube.map(p=>V(...hl(p))),false,'centripetal')
const padded=[.115,.835],held=[.64,.8]
export const grip={r:.0265,centre:(d,u=.5)=>{const p=tubeCurve.getPointAt(mix(...held,u));p.x*=d;return p},axis:(d,u=.5)=>{const p=tubeCurve.getTangentAt(mix(...held,u));p.x*=d;return p.normalize()}}
// The lap plate's outline from the side, level. Its top runs on back between the
// tubes, narrower, to meet the vest.
export const lapLine=[[.684,1.028],[.7,1.062],[.724,1.08],[.76,1.066],[.8,1.034],[.818,.995],[.832,.95],[.832,.922],[.81,.904],[.768,.902],[.728,.93],[.696,.975]]
export const lapHalf=.228
const lapTop=[[.64,1.012],[.655,1.034],[.7,1.066],[.735,1.078],[.735,1.05],[.69,1.03],[.655,1.008]]
// The vest: one sheet of rubber, a strap over either shoulder and a bib below
// the neck. Its straps hang on the hooks beside the back and stay there when
// the harness goes up; its foot is on the lap plate. Down its middle line:
// [ahead, over the floor], [inner, outer edge], how far the harness takes it.
const sheet=[[[.13,1.405],[.112,.19],0],[[.2,1.385],[.108,.192],.06],[[.28,1.345],[.1,.193],.3],[[.35,1.29],[.092,.193],.6],[[.405,1.225],[.088,.192],.85],[[.445,1.16],[.086,.19],1],[[.475,1.105],[.074,.188],1],[[.492,1.075],[.05,.186],1],[[.507,1.052],[0,.185],1],[[.55,1.01],[0,.18],1],[[.61,.99],[0,.175],1],[[.67,1.0],[0,.172],1],[[.71,1.03],[0,.17],1]]
const sheetAt=sheet.map(([p])=>q(...p))                                   // seat's [y,z]
export const vestFrom=2,vestPieces=sheet.slice(vestFrom,11).map(([,[a,b],take],i)=>{const n=i+vestFrom,p=sheetAt[n-1],m=sheetAt[n],o=sheetAt[n+1],dy=o[0]-p[0],dz=o[1]-p[1],l=Math.hypot(dy,dz);return {take,x:(a+b)/2,w:(b-a)/2,y:m[0],z:m[1],ty:dy/l,tz:dz/l,ny:-dz/l,nz:dy/l,half:l/2}})
// One side's cross section: across from the inner (0) to the outer edge (1),
// how thick; its rims are fuller than the sheet between them.
const ring=[[0,.005],[.0,.011],[.06,.013],[.14,.007],[.5,.006],[.86,.007],[.94,.013],[1,.011],[1,.005],[1,-.005],[.94,-.008],[.5,-.006],[.06,-.008],[0,-.005]]
export function vests(){
 const R=ring.length,U=26,side=(U+1)*R,one=2*side,n=SEATS*one,g=new T.BufferGeometry(),idx=[]
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(3*n),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(3*n),3))
 for(let s=0;s<SEATS;s++)for(let e=0;e<2;e++){const o=s*one+e*side;for(let i=0;i<U;i++)for(let j=0;j<R;j++){const a=o+i*R+j,b=o+i*R+(j+1)%R;idx.push(...(e?[a,a+R,b,b,a+R,b+R]:[a,b,a+R,b,b+R,a+R]))}}
 g.setIndex(idx);g.boundingSphere=new T.Sphere(V(pin.x+.4,pin.y-.7,0),1.9)
 const at=(u,f)=>{const x=u*(sheet.length-1),i=Math.min(sheet.length-2,Math.floor(x)),t=x-i,a=f(Math.max(0,i-1)),b=f(i),c=f(i+1),d=f(Math.min(sheet.length-1,i+2));return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-3*c+d-a)*t**3)}
 const line=Array.from({length:U+1},(_,i)=>{const u=i/U;return {y:at(u,k=>sheetAt[k][0])-axle.y,z:at(u,k=>sheetAt[k][1])-axle.z,a:Math.max(0,at(u,k=>sheet[k][1][0])),b:at(u,k=>sheet[k][1][1]),w:clamp(at(u,k=>sheet[k][2])),bulge:own=>at(u,k=>own[k]??0)}})
 const P=g.attributes.position,Q=g.attributes.normal,v=V(),m=V(),frames=Array.from({length:SEATS},(_,i)=>seatMatrix(seatZ(i)))
 // own: how far this rider's chest pushes each of its stations out (fit.js).
 return {geometry:g,hang(s,turn,own=null){
  const c=line.map(p=>{const t=turn*p.w,co=Math.cos(t),si=Math.sin(t);return [p.y*co-p.z*si,p.y*si+p.z*co]})
  if(own){const on=clamp(1+turn/.5);line.forEach((p,i)=>{const b=p.bulge(own)*on,q0=c[Math.max(0,i-1)],q1=c[Math.min(U,i+1)],dy=q1[0]-q0[0],dz=q1[1]-q0[1],l=Math.hypot(dy,dz)||1;p.out=[dz/l*b,-dy/l*b]});line.forEach((p,i)=>{c[i][0]+=p.out[0];c[i][1]+=p.out[1]})}
  for(let i=0;i<=U;i++){
   const p=c[Math.max(0,i-1)],r=c[Math.min(U,i+1)],dy=r[0]-p[0],dz=r[1]-p[1],l=Math.hypot(dy,dz)||1,ny=-dz/l,nz=dy/l,{a,b}=line[i]
   for(let j=0;j<R;j++){
    const [e,h]=ring[j],[e0,h0]=ring[(j+R-1)%R],[e1,h1]=ring[(j+1)%R],W=b-a,sx=(e1-e0)*W,sh=h1-h0,sl=Math.hypot(sx,sh)||1,x=a+e*W,nx=-sh/sl,nn=sx/sl
    // The outer side of the sheet faces away from the chest.
    for(const d of [0,1]){const k=s*one+d*side+i*R+j,f=d?-1:1;v.set(f*x,c[i][0]-ny*h+axle.y,c[i][1]-nz*h+axle.z).applyMatrix4(frames[s]);m.set(f*nx,-ny*nn,-nz*nn).transformDirection(frames[s]);P.setXYZ(k,v.x,v.y,v.z);Q.setXYZ(k,m.x,m.y,m.z)}
   }
  }
  P.needsUpdate=Q.needsUpdate=true
 }}
}
export function harnessKit(){
 const k=kit()
 for(const d of [-1,1]){
  const at=(a,b,n)=>Array.from({length:n+1},(_,i)=>{const p=tubeCurve.getPointAt(mix(a,b,i/n));return [d*p.x,p.y,p.z]}),[p0,p1]=padded
  k.add('chrome',pipe(at(0,p0+.03,8),.0135,10,10));k.add('rubber',pipe(at(p0,p1,34),t=>t<.012||t>.988?.021:.0265,46,12));k.add('rubber',pipe(at(p1-.012,p1+.012,2),.028,2,14));k.add('steel',pipe(at(p1,1,6),.0125,8,12))
  // The pivot under the hood.
  k.add('steel',rod(.02,.04,'x',d*.158,0,0,14))
 }
 // The plate: a saddle over the lap. Its middle stands out as a drum with a
 // rim either side; the ends beyond are set in, cut out over the thighs. Two
 // creases run from its upper corners down to the middle of its front edge;
 // the mesh follows them, so they come out straight.
 const cols=[0,.25,.5,.75,.92,1,1.08,1.3,1.6,1.85,2,2.03,2.1,2.35,2.6,2.8,3,3.2,3.45,3.7,3.87,3.95,4],across=[...cols.slice(1).reverse().map(a=>-a),...cols],plate=chaikin(lapLine,1),c=[.76,.99]
 k.add('yellow',crisp(loft(across.map(v=>{
  const b=Math.abs(v)
  return plate.map(([l,y])=>{
   // How far down its front this point is (0 the top edge, 1 the bottom), where the crease is.
   const f=clamp((1.05-y)/.125),fr=smooth((l-.765)/.035),ridge=mix(.5,.05,f*fr),a=b<=1?b*ridge:b<=2?mix(ridge,.54,b-1):mix(.55,1,(b-2)/2)
   const set=b>2?.87:1,end=set*(1-.22*clamp((a-.9)/.1)**2.4),arch=b>2?.03*Math.exp(-(((a-.76)/.16)**2))*smooth((.965-y)/.05):0
   const deep=b<1?-.016*(1-b)*(1-.35*f):b<=2?.007*(1-Math.abs(b-1.12)/.88):0
   return hl([Math.sign(v)*a*lapHalf,c[0]+(l-c[0])*end+fr*deep,c[1]+(y-c[1])*end+arch])
  })})),30))
 k.add('yellow',crisp(loft([-1,-.96,-.5,0,.5,.96,1].map(u=>lapTop.map(([l,y])=>hl([u*.155,l+(Math.abs(u)>.98?.01*(l<.7?1:0):0),y-.012*(1-u*u)])))),40))
 for(const d of [-1,1]){const g=hl([d*lapHalf*.8,.816,.975]);k.add('hole',new T.SphereGeometry(.008,8,6),place(...g))}
 {const g=hl([0,.806,.985]);k.add('hole',chip(.012,.034,.012,.004,0,0,0),place(g[0],g[1],g[2],-.35))}
 for(const d of [-1,1])k.add('steel',rod(.019,.02,'y',0,0,0,14),place(...hl([d*.17,.735,1.06]),.5))
 for(const d of [-1,1])for(const [l,y] of [lockAt.pin,lockAt.vest]){const g=hl([d*lockAt.x,l,y]);k.add('steel',rod(.013,.008,'x',...g,16));k.add('hole',chip(.009,.015,.004,.0015,0,0,0),place(...g))}
 return k
}

// ---- A leg's flap, d 1 the rider's left (seat x+): it turns about the post,
// a red pad behind the calf and round its outside, two chrome loops across
// the shin in front. In the seat's axes about its own hinge.
const calfAt=[.845,.47]
export const calf={x:.125,at:q(...calfAt)}
export const flapHinge=d=>{const r=q(.77,.42);return V(d*.03,r[0],r[1])}
export const flapOpen=1.15
export function flapKit(d){
 const k=kit(),h=flapHinge(d),c=calf.at,X=x=>d*x-h.x
 // Round the calf in plan: x out, z forward, from behind the shin outward.
 const plan=[[.035,-.02],[.075,-.06],[.13,-.075],[.185,-.055],[.21,-.005],[.21,.045]].map(([x,z])=>[x,c[1]-h.z+z])
 const cv=new T.CatmullRomCurve3(plan.map(([x,z])=>V(x,0,z)),false,'centripetal'),y0=c[0]-h.y
 k.add('red',crisp(loft(Array.from({length:13},(_,i)=>{const t=i/12,p=cv.getPointAt(t),g=cv.getTangentAt(t),n=V(g.z,0,-g.x),H=mix(.045,.075,smooth(t*2)),th=.016;return chaikin([[-H,-th],[H,-th],[H,th],[-H,th]],1).map(([y,o])=>[X(p.x+n.x*o)*1,y0-.01+y-.02*(1-t),p.z+n.z*o])})),40))
 const loop=[[.206,.02],[.222,.075],[.21,.125],[.165,.15],[.115,.152],[.08,.14]].map(([x,z])=>[X(x),c[1]-h.z+z])
 for(const e of [-1,1])k.add('chrome',pipe(loop.map(([x,z],i)=>[x,y0-.01+e*.05*(i===loop.length-1?.9:1),z]),.008,16,8))
 {const [x,z]=loop[loop.length-1];k.add('chrome',pipe([[x,y0-.06,z],[x-d*.018,y0-.045,z-.004],[x-d*.022,y0-.01,z-.005],[x-d*.018,y0+.025,z-.004],[x,y0+.04,z]],.008,8,8))}
 k.add('steel',rod(.02,.09,'y',0,0,0,12));k.add('red',box(.05,.05,.03,X(.045)*.6,y0-.04,c[1]-h.z-.035))
 return k
}
