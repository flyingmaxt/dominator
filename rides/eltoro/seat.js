// One of El Toro's seats and its lap bar. Intamin, 2006: a dark red fiberglass
// shell with a black pad down its back, a pad on an arm beside the rider's
// shoulder, chrome handles, a seat belt, and an orange bar on two bent black
// arms that swings from the floor in front back over the lap. No teeth: the
// bars are held by cylinders, shut by valves.
//
// Sizes: the seats' pitch, rows and heights from the player's 2006 photograph
// with its camera solved, the rest off the second front-row video's view of
// row 1 from the side, scaled by those (REALISM.md).
//
// The car's axes: x forward from its middle, y up from the top of the rails,
// z to the right. The seat's: x across to the rider's left, y up, z forward,
// leaning back with the seat; the bar turns about hinge.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {loft,chaikin,pipe,patch,crisp,place,through,facing} from '../../engine/shapes.js'
import {kit} from './paint.js'
import {PITCH,STEP,PERCAR,seatZ} from './track.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
export const RAKE=.2
export const pan={top:.885,back:.196,pivot:[.885,.3],lip:{y:.884,z:.6,r:.045},beam:.6,floor:.6}
const cr=Math.cos(RAKE),sr=Math.sin(RAKE)
export const lean=([y,z])=>{const a=y-pan.pivot[0],b=z-pan.pivot[1];return [pan.pivot[0]+a*cr+b*sr,pan.pivot[1]+b*cr-a*sr]}
export const unlean=([y,z])=>{const a=y-pan.pivot[0],b=z-pan.pivot[1];return [pan.pivot[0]+a*cr-b*sr,pan.pivot[1]+b*cr+a*sr]}
// Where the rows stand in a car, how much higher each is than the one ahead,
// and the height of the pan over the rails.
export const rowIn=r=>(1-r)*PITCH-.27,up=r=>STEP*r
export const panY=.31,floorY=-.02
export const seatX=-.286,seatY=panY-pan.top
// Seat to car: seat j of a car's six, two to a row.
export const seatAt=(x,y,z)=>new T.Matrix4().makeRotationY(pi/2).setPosition(x+seatX,y+seatY,z).multiply(new T.Matrix4().makeTranslation(0,pan.pivot[0],pan.pivot[1])).multiply(new T.Matrix4().makeRotationX(-RAKE)).multiply(new T.Matrix4().makeTranslation(0,-pan.pivot[0],-pan.pivot[1]))
export const seatMatrix=j=>{const r=Math.floor(j/2);return seatAt(rowIn(r),up(r),seatZ(j%2))}
// ---- The bar. Its hinge is at the floor under the back of the row ahead; h 1
// down on a thin lap, 0 up against what is in front of it.
const toSeat=(x,y)=>unlean([y-seatY,x-seatX])
const h0=toSeat(.6,.06)
export const hinge=V(0,h0[0],h0[1])
export const openTurn=.86
export const turnOf=x=>(x.h-1)*openTurn-(x.pull||0)*.03
// Its turn about the axis across the seat: down is backward.
export const angle=turn=>-turn
const c0=[1.1,.43]                       // the pad's middle, closed
export const bar={y:c0[0]-hinge.y,z:c0[1]-hinge.z,half:.225,r:.045}
export const grip={r:.036,centre:(d,u=.5)=>V(d*mix(.075,.165,u),bar.y+.004,bar.z),axis:d=>V(d,0,0)}

const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z,s=2)=>new RoundedBoxGeometry(w,h,d,s,r).translate(x,y,z)

// ---- The shell, in the seat's axes: a back that widens toward the hips, its
// edges standing forward round the pad, and a pan with two troughs that runs
// up to the front between the thighs. side: +1 or -1, where the armrest is.
const backRows=[[.845,.292,.2,.075,.05],[.93,.29,.198,.075,.06],[1.02,.27,.197,.075,.06],[1.12,.243,.194,.075,.052],[1.22,.219,.192,.075,.045],[1.32,.202,.19,.075,.04],[1.4,.192,.189,.072,.036],[1.445,.182,.188,.066,.026],[1.462,.165,.182,.05,.01]]
function back(k,M){
 // y, half width, front, thickness, how far the edges stand forward.
 k.add('shell',loft(backRows.map(([y,w,f,t,b])=>chaikin([[-w*.86,f-t],[w*.86,f-t],[w,f-t+.02],[w,f+b*.7],[w*.9,f+b],[w*.74,f+b*.55],[w*.66,f],[-w*.66,f],[-w*.74,f+b*.55],[-w*.9,f+b],[-w,f+b*.7],[-w,f-t+.02]],2).map(([x,z])=>[x,y,z]))),M)
 // The pad: up the middle, over the top and a little down behind.
 const line=[[.93,.2],[1.05,.2],[1.2,.197],[1.34,.195],[1.43,.193],[1.468,.176],[1.476,.15],[1.462,.118],[1.41,.108]],curve=new T.CatmullRomCurve3(line.map(([y,z])=>V(0,y,z)),false,'centripetal'),rings=[]
 for(let i=0;i<=26;i++){const t=i/26,p=curve.getPoint(t),g=curve.getTangent(t),ny=-g.z,nz=g.y,w=mix(.152,.13,smooth(t*1.5)),th=.022*Math.sqrt(clamp(Math.min(t,1-t)*22+.12));rings.push(chaikin([[-w,-.012],[w,-.012],[w,.35*th],[w*.9,th],[-w*.9,th],[-w,.35*th]],2).map(([x,o])=>[x,p.y+ny*o,p.z+nz*o]))}
 k.add('pad',loft(rings),M)
 // Its seams.
 for(const t of [.36,.66]){const p=curve.getPoint(t),g=curve.getTangent(t);k.add('hole',box(.285,.003,.002,0,0,0),new T.Matrix4().copy(M).multiply(place(0,p.y-g.z*.0222,p.z+g.y*.0222)))}
}
// z, half width, trough, outer edge, middle, underside
const panRows=[[.17,.28,.9,.965,.905,.84],[.21,.286,.889,.95,.893,.83],[.27,.29,.884,.94,.889,.826],[.34,.292,.883,.932,.89,.824],[.42,.293,.883,.927,.9,.824],[.49,.293,.886,.925,.925,.824],[.55,.293,.893,.924,.948,.824],[.595,.292,.902,.922,.948,.824],[.625,.29,.901,.914,.93,.822],[.642,.287,.888,.895,.9,.82],[.648,.284,.862,.866,.866,.82]]
function bowl(k,M){
 k.add('shell',loft(panRows.map(([z,w,t,e,m,b])=>{const half=[[0,m],[.035,mix(m,t,.12)],[.075,mix(m,t,.75)],[.13,t],[.19,mix(t,e,.18)],[.235,mix(t,e,.62)],[w-.02,e],[w,e-.014],[w,b+.02],[w-.02,b]];return [...half,...half.slice(1).reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x,y,z])})),M)
 // The front of the shell down to the floor.
 k.add('shellDark',patch((u,v)=>[mix(-.284,.284,u),mix(.862,.72,v),mix(.648,.6,v)],2,2),M)
}
// The handle beside a rider: chrome, a flange at each end.
const handle=(k,M,a,b)=>{const [x0,y0,z0]=a,[x1,y1,z1]=b;k.add('chrome',pipe([[x0,y0,z0],[x0,y0+.012,z0+.05],[mix(x0,x1,.4),mix(y0,y1,.12)+.02,mix(z0,z1,.55)],[mix(x0,x1,.8),mix(y0,y1,.45)+.02,mix(z0,z1,.92)],[x1,y1+.05,z1+.006],[x1,y1,z1]],.0125,26,10),M)
 k.add('chrome',chip(.05,.07,.008,.003,x0,y0,z0),M);k.add('chrome',chip(.05,.008,.075,.003,x1,y1+.002,z1),M);for(const s of [-1,1]){k.add('bolt',rod(.007,.01,'z',x0,y0+s*.025,z0+.006,6),M);k.add('bolt',rod(.007,.01,'y',x1,y1+.008,z1+s*.028,6),M)}}

// Everything of a seat that stays, in the car's axes. side: 0 the unload side
// of the train, 1 the load side; out: seat x toward the outside.
export function seatKit(j){
 const k=kit(),M=seatMatrix(j),out=j%2?-1:1
 back(k,M);bowl(k,M)
 // The upper part of the shell's side: the armrest the handle grows from.
 const arm=(x,w,h)=>loft([[.12,1.13*h+.885*(1-h)],[.2,1.13*h+.885*(1-h)],[.3,1.115*h+.885*(1-h)],[.38,1.06*h+.885*(1-h)],[.46,.97],[.5,.93]].map(([z,y])=>chaikin([[x-w,.86],[x+w,.86],[x+w,y-.014],[x+w*.6,y],[x-w*.6,y],[x-w,y-.014]],1).map(([a,b])=>[a,b,z])))
 k.add('shell',arm(out*.262,.034,1),M)
 handle(k,M,[out*.262,1.062,.372],[out*.268,.93,.575])
 // The half console between the two seats, its handle on the middle line.
 k.add('shell',arm(-out*.302,.022,.86),M)
 if(!(j%2))handle(k,M,[-.321,1.03,.36],[-.321,.935,.57])
 // The pad beside the shoulder, on a gray bracket from the shell's back.
 {const y=1.265,x=out*.268;k.add('pad',crisp(loft([[.155,.6],[.17,.92],[.2,1],[.44,1],[.475,.93],[.492,.6]].map(([z,q])=>chaikin([[-.03*q,-.046*q],[.03*q,-.046*q],[.03*q,.046*q],[-.03*q,.046*q]],2).map(([a,b])=>[x+a,y+b,z]))),40),M);k.add('frame',chip(.012,.085,.1,.004,x-out*.036,y,.16),M);k.add('frame',chip(.06,.085,.014,.004,x-out*.01,y,.112),M);for(const s of [-1,1])k.add('bolt',rod(.007,.01,'z',x,y+s*.025,.103,6),M)}
 // The slots the belt comes out of.
 for(const s of [-1,1])k.add('hole',box(.003,.05,.03,0,0,0),new T.Matrix4().copy(M).multiply(place(s*.2355,.955,.31,0,0,-s*.5)))
 return k
}

// ---- The bar, closed, about its hinge in the seat's axes.
const A=([x,y,z])=>[x,y,z]
export function restraintKit(){
 const k=kit(),{y,z,half}=bar
 // The pad: a flattened roll, thicker toward its ends.
 const xs=[-half,-half+.006,-half+.02,-.17,-.13,-.07,0,.07,.13,.17,half-.02,half-.006,half]
 k.add('orange',loft(xs.map(x=>{const e=Math.abs(x)/half,s=e>.97?.62:e>.945?.86:1,w=mix(.043,.054,smooth((e-.35)/.45))*s,h=mix(.034,.043,smooth((e-.35)/.45))*s,r=[];for(let i=0;i<20;i++){const a=i/20*2*pi,c=Math.cos(a),q=Math.sin(a);const u=Math.sign(c)*Math.abs(c)**.8*w,v=Math.sign(q)*Math.abs(q)**.8*h;r.push([x,y+v*.8-u*.6,z+u*.8+v*.6])}return r})))
 // Two arms, bent out round the knees.
 for(const s of [-1,1]){
  k.add('arm',pipe([[s*(half-.035),y-.02,z+.012],[s*(half-.012),y-.06,z+.045],[s*.236,y*.8,z*.74],[s*.24,y*.56,z*.45],[s*.238,y*.32,z*.17],[s*.236,y*.13,z*.03],[s*.234,0,0]].map(A),.0165,34,10))
  k.add('arm',rod(.03,.05,'x',s*.234,0,0,18));k.add('steel',rod(.013,.06,'x',s*.234,0,0,12))
 }
 k.add('iron',rod(.02,.42,'x',0,0,0,14))
 return k
}

// ---- The belt, across the lap from the middle of the train to the outside,
// where its buckle is; undone it hangs over the pan's edge. Points in the
// seat's axes; out: seat x toward the outside of the train.
export const belt={half:.022,
 shut:out=>[[-out*.236,.955,.315],[-out*.205,1.0,.35],[-out*.1,1.03,.372],[out*.03,1.034,.375],[out*.13,1.018,.365]],
 rest:out=>[[-out*.236,.955,.315],[-out*.215,.99,.385],[-out*.16,.955,.45],[-out*.12,.925,.53],[-out*.1,.94,.6]],
 stub:out=>[[out*.236,.955,.315],[out*.2,.996,.348],[out*.145,1.016,.363]],stubRest:out=>[[out*.236,.955,.315],[out*.215,.985,.38],[out*.18,.965,.44]]}
export const buckleAt=out=>V(out*.14,1.018,.365)
