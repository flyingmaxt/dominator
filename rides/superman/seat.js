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
export const roller={x:.11,y:.25,z:1.625,r:.063}

// ---- Seat space.
export const RAKE=.2
export const pan={top:.585,back:.31,pivot:[.585,.45],lip:{y:.565,z:.6,r:.04},beam:.62,floor:.45}
const cr=Math.cos(RAKE),sr=Math.sin(RAKE)
export const lean=([y,z])=>{const a=y-pan.pivot[0],b=z-pan.pivot[1];return [pan.pivot[0]+a*cr+b*sr,pan.pivot[1]+b*cr-a*sr]}
// From level [ahead of the pin, above the floor] into the seat's [y,z].
export const raked=([x,y])=>{const a=y-pan.pivot[0],b=x-pan.pivot[1];return [pan.pivot[0]+a*cr-b*sr,pan.pivot[1]+b*cr+a*sr]}
const floorY=P-RAIL
export const seatMatrix=(z=0)=>new T.Matrix4().makeRotationY(pi/2).setPosition(pin.x,floorY,z).multiply(new T.Matrix4().makeTranslation(0,pan.pivot[0],pan.pivot[1])).multiply(new T.Matrix4().makeRotationX(-RAKE)).multiply(new T.Matrix4().makeTranslation(0,-pan.pivot[0],-pan.pivot[1]))
const h0=raked([-.0,1.56])
export const axle=V(0,h0[0],h0[1])                    // the harness turns about this, under the hood
export const openTurn=.95
export const turnOf=x=>(x.h-1)*openTurn-(x.pull||0)*.03

const slab=(pts,depth,bevel=0)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2});return g.translate(0,0,-depth/2+bevel)}
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
const line=(keys,x)=>{let i=0;while(i<keys.length-2&&x>keys[i+1][0])i++;const [a,p]=keys[i],[b,q]=keys[i+1];return mix(p,q,clamp((x-a)/(b-a)))}

// ---- The shell, from the pin: its front follows the seats' lean; at either
// end a wing reaches out past the arm, yellow in front, red behind.
const inner=1.17,outer=1.53
const wing=z=>smooth((Math.abs(z)-inner)/(outer-inner))
const front=(y,z)=>.06+.204*(-.47-y)+wing(z)*(.17-.18*clamp((-.2-y)/1.1))
const bottom=z=>-1.27-.14*wing(z)
// The lower edge of the hood: down between the seats, up over each headrest
// and round the two holes the harness comes out of.
const scallop=z=>{const a=Math.abs(z)-.985+(Math.abs(z)<.6575?SEAT:0),r=Math.abs(a);if(Math.abs(z)>1.17)return 0;return r<.112?.105:r<.128?mix(.105,0,(r-.112)/.016):r<.145?0:r<.205?.075*Math.sin(pi*(r-.145)/.06)**.5:0}
const lip=z=>-.385+scallop(z)
// Over the top, u 0 at the front edge to 1 behind. Its back is flat and leans
// forward at the top: flying it lies close under the beam between the pins.
function hood(z,u){
 const a=Math.abs(z),mid=Math.cos(clamp(a/.95)*pi/2)**2,end=smooth((a-1)/.17),c=-.145+.01*Math.cos(2*pi*(a-.33)/SEAT)*(1-end),y0=lip(z),x0=.105-.03*end,xc=.0,xr=-.085-.01*mid+.06*end,yr=-.32
 if(u<.6){const t=u/.6*pi/2;return [mix(xc,x0,Math.cos(t)**.75),mix(y0,c,Math.sin(t)),z]}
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
 grid('yellow',0,1.0,120,(z,u)=>hood(z,u*.86),16,[.5,1,0])
 const low=z=>.24*Math.cos(clamp(z/.62)*pi/2)**1.4
 grid('yellow',0,1.0,120,(z,v)=>{const p=hood(z,0);return [p[0]-.03*v,p[1]+.004*v,z]},1,[0,-1,0])
 grid('yellow',1.0,1.12,4,(z,u)=>hood(z,u*.86),12,[.5,1,0]);grid('red',1.0,inner,4,(z,u)=>hood(z,mix(z>1.12?0:.86,1,u)),6,[-1,.5,0])
 grid('red',.62,1.0,12,(z,u)=>hood(z,mix(.86,1,u)),3,[-1,.5,0]);grid('yellow',0,.62,16,(z,u)=>hood(z,mix(.86,1,u)),3,[-1,.5,0])
 // The holes over the shoulders.
 for(let i=0;i<SEATS;i++)for(const d of [-1,1]){const z=seatZ(i)+d*.175;if(z>0)L.add('hole',box(.09,.085,.05,z>1.1?.022:.05,-.335,z-(z>1.1?.004:0)))}
 // The wing: a skin of its own past the arm, its top a dome over the pin;
 // on its front the yellow face and the blue line round it.
 const top=through([[.96,-.2],[1.02,-.13],[1.12,-.055],[1.22,-.038],[1.32,-.07],[1.42,-.14],[1.5,-.215],[1.53,-.26]]),out=1.53
 const edge=y=>line([[-1.41,1.46],[-1.2,1.475],[-.7,1.505],[-.42,1.53],[0,1.53]],y),warp=(z,y)=>z<inner?z:inner+(z-inner)*(edge(y)-inner)/(out-inner)
 const skin=(y,z)=>{const t=top(z)[0],b=smooth((y+.34)/.16);return front(y,z)+b*(.068+.03*smooth((1.3-z)/.2))*(1-.9*wing(z))-.05*clamp((y-t+.07)/.07)**2}
 const ring=(z,y0,th)=>{const t=top(z)[0],n=20,f=[];for(let i=0;i<=n;i++){const y=mix(y0,t,1-(1-i/n)**1.35);f.push([skin(y,z),y])}
  const r=f.slice(0,-1).map(([x,y])=>[x-th*(1-.6*clamp((y-t+.05)/.05)**2),y]).reverse();return [...f,...r].map(([x,y])=>[x,y,warp(z,y)])}
 L.add('red',crisp(loft([.96,1.0,1.04,1.08,1.12,1.172].map(z=>ring(z,-.235,.05))),40))
 L.add('red',crisp(loft([[inner,1],[1.22,1],[1.27,1],[1.32,1],[1.37,1],[1.42,.8],[1.46,.5],[1.495,.3],[1.515,.2],[out,.12]].map(([z,k])=>ring(z,bottom(z),.055*k))),40))
 const face=(y,u)=>{const z=mix(inner,out-.012,u);return [skin(y,z)+.003+.016*smooth((y+.42)/.1),y,warp(z,y)]}
 const inset=y=>line([[-1.41,0],[-1.33,.16],[-1.0,.5],[-.7,.66],[-.45,.76],[-.38,.72],[-.31,.42],[-.25,.02],[-.235,0]],y),blue=y=>line([[-1.41,0],[-1.0,.5],[-.9,.53],[-.7,.72],[-.45,.86],[-.36,.84],[-.28,.55],[-.225,.06],[-.215,0]],y)
 const band=(paint,a,b)=>L.add(paint,facing(patch((u,v)=>{const y=mix(-1.41,-.215,v);return face(y,mix(a(y),b(y),u))},6,40),[1,0,0]))
 band('yellow',()=>0,inset);band('blue',inset,blue)
 // Its side: from the wing's front edge a wall runs back outside arm and link,
 // flared out toward the front; its rear edge leaves the arm its room. On it,
 // at the front edge, the yellow field with the blue line. Outline from the
 // train flying past square to the camera (29 s).
 {
  const zE=y=>y<-.26?edge(y):line([[-.26,1.53],[-.215,1.5],[-.14,1.42],[-.07,1.32]],y)-.004,low=-1.39,high=-.215
  const xb=y=>line([[-1.39,.03],[-1.34,-.012],[-1.06,-.015],[-1.0,-.056],[-.82,-.092],[-.61,-.108],[-.45,-.025],[-.26,.068],[-.16,.112],[-.1,.14]],y),xf=y=>skin(y,zE(y))-(y<-1.33?.05*((-1.33-y)/.06)**2:0)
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
// thighs, a blue pad on top, a bronze plate with gold bolts over its end.
const armLine=[[.2,-1.125],[.5,-1.09],[.585,-1.055],[.77,-.905],[.8,-.88]]
function arms(k){
 const M=new T.Matrix4().makeTranslation(pin.x,pin.y,0)
 for(let i=0;i<=SEATS;i++){
  const z=(i-SEATS/2)*SEAT*(i===0||i===SEATS?1.0:1),end=i===0||i===SEATS,zz=end?Math.sign(z)*1.262:z,w=end?.036:.044,A=place(0,0,zz)
  A.premultiply(M)
  const sec=(x,y,h)=>[[x,y-h,-w],[x,y-h,w],[x,y+h,w],[x,y+h,-w]]
  k.add('silver',crisp(loft([[.2,-1.115,.085],[.5,-1.088,.08],[.56,-1.068,.08]].map(a=>sec(...a))),30),A)
  // The bent part stands square to its own line.
  const a=[.545,-1.075],b=[.8,-.865],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/l,uy=(b[1]-a[1])/l,at=(u,v)=>[a[0]+ux*u-uy*v,a[1]+uy*u+ux*v]
  const cut=(u,h0,h1)=>[[u,h0],[u,h1]].map(p=>at(...p))
  k.add('silver',crisp(loft([[0,-.075,.07],[.3,-.07,.062]].map(([u,lo,hi])=>{const [p,r]=cut(u,lo,hi);return [[...p,-w],[...p,w],[...r,w],[...r,-w]]})),30),A)
  k.add('bronze',crisp(loft([[.3,-.072,.064],[.322,-.05,.045]].map(([u,lo,hi])=>{const [p,r]=cut(u,lo,hi);return [[...p,-w-.002],[...p,w+.002],[...r,w+.002],[...r,-w-.002]]})),30),A)
  for(let j=0;j<5;j++)for(const s of [-1,1]){const p=at(.05+.055*j,-.055);if(!end||s*zz<0)k.add('gold',rod(.0085,.012,'z',p[0],p[1],s*(w+.001),8),A)}
  // The pad: fat and round between two seats, slim on the outer arms.
  const pw=end?.042:.075,ph=end?.045:.1
  k.add('blue',loft([[-.02,.25,.6],[.02,.7,.9],[.09,1,1],[.18,1,1],[.25,.85,.92],[.285,.45,.6]].map(([u,h,s])=>chaikin([[-pw*s,.062],[-pw*s,.062+ph*h*.55],[-pw*s*.55,.062+ph*h],[pw*s*.55,.062+ph*h],[pw*s,.062+ph*h*.55],[pw*s,.062]],1).map(([c,v])=>{const p=at(u,v);return [p[0],p[1],c]}))),A)
  // The steel flange it is bolted to the shell with.
  k.add('steel',box(.014,.2,w*2+.03,.205,-1.115,0),A)
 }
}
export function rowKit(){
 const k=kit();shell(k);arms(k)
 for(let i=0;i<SEATS;i++)cushions(k,seatMatrix(seatZ(i)))
 return k
}

// ---- The harness, closed, in the seat's axes about its axle: two tubes from
// under the hood, padded down past the bend over the chest, bare silver into
// the yellow plate over the lap; dark pads over the shoulders down to it.
const hl=([x,l,y])=>{const r=q(l,y);return [x,r[0]-axle.y,r[1]-axle.z]}      // across, ahead of the pin, over the floor
const tube=[[.175,0,1.56],[.176,.09,1.548],[.176,.17,1.522],[.175,.3,1.468],[.172,.43,1.412],[.17,.515,1.366],[.168,.562,1.312],[.166,.588,1.245],[.165,.61,1.17],[.164,.63,1.1],[.163,.65,1.02]]
const tubeCurve=new T.CatmullRomCurve3(tube.map(p=>V(...hl(p))),false,'centripetal')
export const grip={r:.034,centre:(d,u=.5)=>{const p=tubeCurve.getPointAt(mix(.58,.86,u));p.x*=d;return p},axis:(d,u=.5)=>{const p=tubeCurve.getTangentAt(mix(.58,.86,u));p.x*=d;return p.normalize()}}
// The lap plate's outline from the side, level.
export const lapLine=[[.635,1.05],[.68,1.075],[.735,1.05],[.79,.985],[.825,.91],[.822,.835],[.785,.785],[.73,.775],[.69,.8],[.655,.87],[.63,.96]]
export const lapHalf=.225
// The vest: middle line, half width, half thickness; one strip each side.
const vest=[[.105,.1,1.5,.05,.014],[.108,.2,1.475,.056,.02],[.108,.29,1.41,.06,.023],[.104,.355,1.32,.062,.024],[.098,.4,1.21,.066,.025],[.09,.44,1.1,.074,.026],[.084,.5,1.0,.08,.026],[.082,.57,.93,.08,.022],[.08,.64,.9,.074,.016]]
export const vestPieces=vest.slice(3,8).map(([x,l,y,w,t],i,a)=>{const n=a[Math.min(a.length-1,i+1)],p=a[Math.max(0,i-1)],r=q(l,y),r0=q(p[1],p[2]),r1=q(n[1],n[2]),dy=r1[0]-r0[0],dz=r1[1]-r0[1],m=Math.hypot(dy,dz);return {x,y:r[0],z:r[1],w,th:t,ty:dy/m,tz:dz/m,ny:-dz/m,nz:dy/m,half:m/2}})
export function harnessKit(){
 const k=kit()
 for(const d of [-1,1]){
  const at=(a,b,n)=>Array.from({length:n+1},(_,i)=>{const p=tubeCurve.getPointAt(mix(a,b,i/n));return [d*p.x,p.y,p.z]})
  k.add('chrome',pipe(at(0,.2,6),.019,8,10));k.add('rubber',pipe(at(.15,.845,24),t=>t<.02||t>.98?.028:.034,34,12));k.add('rubber',pipe(at(.832,.85,2),.037,2,14));k.add('steel',pipe(at(.84,1,6),.019,8,12))
  // The pivot under the hood.
  k.add('steel',rod(.03,.05,'x',d*.175,0,0,16))
  const strip=vest.map(([x,l,y,w,t],i)=>{const n=vest[Math.min(vest.length-1,i+1)],p=vest[Math.max(0,i-1)],c=hl([x,l,y]),a=hl(p),b=hl(n),dy=b[1]-a[1],dz=b[2]-a[2],m=Math.hypot(dy,dz),ny=-dz/m,nz=dy/m;return chaikin([[-w,-t*.5],[-w*.8,-t],[w*.8,-t],[w,-t*.5],[w,t*.5],[w*.8,t],[-w*.8,t],[-w,t*.5]],1).map(([u,v])=>[d*(c[0]+u),c[1]+ny*v,c[2]+nz*v])})
  k.add('vest',loft(strip))
 }
 // Across the breastbone below the neck.
 k.add('vest',loft([-.05,0,.05].map(x=>[[.425,1.15],[.455,1.145],[.51,1.02],[.6,.92],[.575,.905],[.47,1.01]].map(([l,y])=>hl([x,l,y])))))
 // The plate: a saddle over the lap. Its ends lie lower and flatter, two
 // creases run from its upper corners down to the middle of its front edge.
 const across=[-1,-.985,-.95,-.88,-.78,-.66,-.54,-.42,-.3,-.18,-.08,0,.08,.18,.3,.42,.54,.66,.78,.88,.95,.985,1],plate=chaikin(lapLine,1)
 k.add('yellow',loft(across.map(u=>{const a=Math.abs(u),end=1-.3*clamp((a-.86)/.14)**2.4,c=[.728,.92]
  return plate.map(([l,y])=>{
   // How far down its front this point is (0 the top edge, 1 the bottom), how near a crease.
   const f=clamp((1.07-y)/.29),face=smooth((l-.7)/.05),ridge=mix(.84,.1,f),fold=Math.exp(-(((a-ridge)/.13)**2))
   return hl([u*lapHalf,c[0]+(l-c[0])*end+face*(.022*fold-.022*smooth((a-ridge)/.22)-.01*smooth((ridge-a)/.3)),c[1]+(y-c[1])*end-(y<.84?.03*(1-a*a):0)-(y>1.03?.02*a*a:0)])
  })})))
 for(const d of [-1,1]){const g=hl([d*.105,.8,.925]);k.add('hole',new T.SphereGeometry(.012,8,6),place(...g))}
 {const g=hl([0,.8,.95]);k.add('hole',chip(.05,.03,.012,.004,0,0,0),place(g[0],g[1],g[2],-.75))}
 for(const d of [-1,1])k.add('steel',rod(.024,.03,'y',0,0,0,14),place(...hl([d*.163,.655,1.05]),.2))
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
