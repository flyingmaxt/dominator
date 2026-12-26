// One of Jersey Devil Coaster's seats and its restraint. RMC Raptor, 2021: a
// single file seat ridden like a saddle, a molded headrest, bolsters at the
// waist, feet on plates either side of the rail. The lap bar hangs from both
// sides of the headrest: two bent tubes that come out of the seat back and
// swing from over the guest's head forward and down to the hips, where a clamp
// on each runs along a white scale; from the clamps a thicker tube carries the
// pad across the thighs with an upright loop to hold. Two straps out of the
// headrest run over the shoulders to the pad. No seat belt.
//
// Sizes: measured in the player's 4K off-ride video. Its camera stands still
// from t=144 to 157 s while the train rolls through the station, so it could
// be solved from the train itself; every point below was then read off the
// pictures in "photo" axes: x forward from the headrest's front, y up from the
// foot plates' underside, z to the right, for cars 1.25 m apart. The cars are
// PITCH apart here, so all of it shrinks by that much (REALISM.md).
//
// The car's axes: x forward from its middle, y up from the top of the rail, z
// to the right. The seat's: x across to the rider's left, y up, z forward,
// leaning back with the seat back; the bar turns about hinge.
import * as T from 'three'
import {loft,chaikin,pipe,patch,crisp,place,mirrored} from '../../engine/shapes.js'
import {kit} from './paint.js'
import {PITCH} from './track.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
// Photo axes to the car's.
export const K=PITCH/1.25,at0={x:-.57,y:.298}
export const own=new T.Matrix4().makeScale(K,K,K).setPosition(at0.x,at0.y,0)
export const toCar=(x,y,z=0)=>[K*x+at0.x,K*y+at0.y,K*z]

export const RAKE=.25
const cr=Math.cos(RAKE),sr=Math.sin(RAKE),pivot=[.885,.3]
export const lean=([y,z])=>{const a=y-pivot[0],b=z-pivot[1];return [pivot[0]+a*cr+b*sr,pivot[1]+b*cr-a*sr]}
export const unlean=([y,z])=>{const a=y-pivot[0],b=z-pivot[1];return [pivot[0]+a*cr-b*sr,pivot[1]+b*cr+a*sr]}
// Where the seat stands in its car.
export const seatX=-.681,seatY=-.2174
export const seatMatrix=()=>new T.Matrix4().makeRotationY(pi/2).setPosition(seatX,seatY,0).multiply(new T.Matrix4().makeTranslation(0,...pivot)).multiply(new T.Matrix4().makeRotationX(-RAKE)).multiply(new T.Matrix4().makeTranslation(0,-pivot[0],-pivot[1]))
// A photo point in the seat's side plane, [y, z].
export const toSeat=(x,y)=>unlean([K*y+at0.y-seatY,K*x+at0.x-seatX])
const lip=toSeat(.35,.35)
export const pan={top:.885,back:.196,pivot,lip:{y:lip[0],z:lip[1],r:.04},beam:.6,floor:.3}
// The top of the plates the feet stand on, in the level seat's axes, and how
// far apart the feet are there.
export const plates={y:K*.012+at0.y-seatY,z0:K*.43+at0.x-seatX,z1:K*.74+at0.x-seatX,half:K*.43}

// ---- The bar. h 1: down on a guest of middling size; 0: open over the head.
const h0=toSeat(-.03,.915)
export const hinge=V(0,h0[0],h0[1])
export const openTurn=1.861,most=.255
export const turnOf=x=>(x.h-1)*openTurn-(x.pull||0)*.035
export const angle=turn=>turn
// A photo point of the open bar, on the closed bar about its hinge.
const co=Math.cos(openTurn),so=Math.sin(openTurn)
export const shut=(x,y,z=0)=>{const [a,b]=toSeat(x,y),p=a-hinge.y,q=b-hinge.z;return [-K*z,p*co-q*so,p*so+q*co]}
const wing=[[.262,1.575,.4],[.25,1.583,.33],[.262,1.535,.2]]
const mid=[.213,1.5]
// The pad's middle, which way its soft side faces and which way it lies along
// the thighs, closed.
const m0=shut(...mid),m1=shut(mid[0]+1,mid[1]),m2=shut(mid[0],mid[1]+1)
export const bar={y:m0[1],z:m0[2],n:[(m1[1]-m0[1])/K,(m1[2]-m0[2])/K],t:[(m2[1]-m0[1])/K,(m2[2]-m0[2])/K],thick:.05,long:.078,half:.165}
const w0=shut(...wing[2]),w1=shut(...wing[1])
export const grip={r:.021,centre:(d,u=.5)=>V(d*mix(.2,.29,u),mix(w0[1],w1[1],mix(.1,.75,u)),mix(w0[2],w1[2],mix(.1,.75,u))),axis:d=>V(d,0,0)}

const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
// A flat cut plate, its outline in x and y, from z0 to z1.
export const cut=(pts,z0,z1)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:z1-z0,bevelEnabled:false}).translate(0,0,z0)
const soft=(pts,z0,z1,b)=>new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:z1-z0-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:3}).translate(0,0,z0+b)
// On both sides of the car.
export const both=(k,paint,g,m=own)=>{k.add(paint,g,m);k.add(paint,mirrored(g),m)}

// The bolster's front edge.
const edge=[[-.045,.8],[.02,.768],[.1,.715],[.17,.65],[.235,.585],[.276,.525],[.286,.46],[.264,.39],[.226,.335]]
export function seatKit(){
 const k=kit()
 // ---- The red shell behind, its edges turned forward.
 const rows=[[1.05,-.092,.222],[1.04,-.103,.24],[1.01,-.107,.25],[.93,-.113,.252],[.84,-.114,.25],[.74,-.082,.245],[.64,-.044,.232],[.55,-.004,.212],[.457,.033,.192],[.36,.058,.182],[.27,.074,.18]]
 k.add('red',crisp(loft(rows.map(([y,x,w])=>{const f=y>.8?x+.075:Math.min(x+.075,-.05+(.8-y)*.273);return chaikin([[f,-w],[x+.01,-w],[x,-w+.02],[x,w-.02],[x+.01,w],[f,w]],1).map(([p,q])=>[p,y,q])})),40),own)
 for(const z of [-.098,0,.098])k.add('bolt',rod(.0095,.012,'x',-.114,.962,z,8),own)
 // ---- The headrest: one molding, its middle raised between two creases, the
 // top arched, a socket for each strap.
 const face=(z,w)=>{const a=Math.abs(z);return a<.062?.014:a<.07?.002:a>w-.045?.004-.034*((a-w+.045)/.045)**2:.004}
 const heads=[[.797,.243,-.004],[.801,.246,0],[.88,.245,.002],[.96,.238,.002],[1.005,.23,0],[1.032,.217,-.004],[1.052,.19,-.01],[1.07,.15,-.02],[1.083,.1,-.032],[1.09,.04,-.05]]
 k.add('pad',crisp(loft(heads.map(([y,w,f],i)=>{const zs=[-1,-.985,-.93,-.86,-.72,-.5,-.292,-.25,0,.25,.292,.5,.72,.86,.93,.985,1].map(q=>Math.abs(q)<.3?Math.sign(q)*Math.min(w,Math.abs(q)>.27?.0705:Math.abs(q)>.1?.0615:0):q*w),b=mix(-.095,-.075,i/9);return [...zs.map(z=>[f+face(z,w),y,z]),[b,y,w*.97],[b,y,-w*.97]]})),28),own)
 k.add('seam',new T.BoxGeometry(.09,.006,.486).translate(-.045,.796,0),own)
 for(const s of [-1,1]){k.add('hole',new T.SphereGeometry(.031,16,10).scale(.42,1,1).translate(.004,1.012,s*.151),own);k.add('tube',new T.TorusGeometry(.031,.007,8,20).rotateY(pi/2).translate(.007,1.012,s*.151),own);k.add('molded',new T.SphereGeometry(.022,14,10).translate(.01,1.014,s*.151),own)}
 // ---- The back pad down to the saddle.
 const pads=[[.793,.243],[.7,.24],[.6,.226],[.5,.206],[.4,.186],[.31,.172]]
 k.add('pad',crisp(loft(pads.map(([y,w])=>{const x=-.022+(.8-y)*.273;return [[x-.03,-w],[x-.004,-w],[x,-w+.012],[x,w-.012],[x-.004,w],[x-.03,w]].map(([p,q])=>[p,y,q])})),30),own)
 // ---- The sides: a red plate up the headrest, the wing with its bolster.
 both(k,'red',cut([[-.107,1.035],[-.114,.93],[-.114,.84],[-.085,.75],[-.05,.65],[.02,.65],[-.03,.79],[-.022,1.035]],.246,.256))
 both(k,'fold',cut([[-.078,.7],[-.044,.635],[-.004,.55],[.033,.457],[.052,.33],[.198,.33],[.236,.395],[.256,.46],[.247,.515],[.21,.572],[.148,.632],[.08,.695],[.005,.745],[-.04,.772]],.254,.264))
 both(k,'pad',crisp(cut([...edge,[.05,.33],[.03,.46],[-.02,.6],[-.06,.7]],.212,.253),20))
 {const c=new T.CatmullRomCurve3(edge.map(([x,y])=>V(x,y,0)),false,'centripetal'),rings=[];for(let i=0;i<=34;i++){const t=i/34,p=c.getPoint(t),g=c.getTangent(t),e=Math.sqrt(clamp(Math.min(t,1-t)*16+.3)),nx=-g.y,ny=g.x;rings.push(chaikin([[-.036,.205],[.004,.205],[.013,.214],[.013,.256],[.004,.269],[-.036,.269]],2).map(([o,z])=>[p.x+nx*o*e,p.y+ny*o*e,.237+(z-.237)*e]))}
 both(k,'foam',loft(rings))}
 // Rolled perimeter and molded piping on the side bolster.
 both(k,'seam',pipe(edge.map(([x,y])=>[x,y,.268]),.0036,24,7))
 both(k,'redDark',pipe(rows.slice(1,-1).map(([y,x,w])=>[x+.013,y,w]),.0055,22,7))
 for(const [z,r,len,paint] of [[.257,.044,.022,'iron'],[.27,.035,.009,'plate'],[.277,.022,.009,'clamp'],[.284,.012,.01,'bolt']])
  both(k,paint,rod(r,len,'z',-.03,.915,z,paint==='bolt'?6:20))
 // The wing's inner side: two flat pads that meet in a crease.
 both(k,'pad',patch((u,v)=>{const x0=mix(-.03,.07,v),x1=mix(.105,.24,v),y0=mix(.79,.36,v);return u<.5?[mix(x0,x1*.8,u*2),y0-u*.04*(1-v),mix(.208,.19,u*2)]:[mix(x1*.8,Math.min(.27,x1+.05),u*2-1),y0-.02-(u-.5)*.09*(1-v),mix(.19,.212,u*2-1)]},8,6))
 both(k,'bolt',rod(.009,.012,'z',-.082,.76,.258,8));both(k,'bolt',rod(.009,.012,'z',-.01,.615,.266,8))
 // ---- The saddle: a pad that climbs from the seat back over a hump and
 // rolls down its front, on a red molding.
 const line=[[.085,.322],[.12,.35],[.158,.398],[.2,.432],[.255,.459],[.31,.468],[.355,.458],[.385,.432],[.394,.402]],c=new T.CatmullRomCurve3(line.map(([x,y])=>V(x,y,0)),false,'centripetal'),rings=[]
 for(let i=0;i<=28;i++){const t=i/28,p=c.getPoint(t),g=c.getTangent(t),nx=-g.y,ny=g.x,w=mix(.158,.13,smooth(t*1.5)),e=Math.sqrt(clamp(Math.min(t*1.4,1-t)*18+.1)),h=.05;rings.push(chaikin([[-w,-h],[w,-h],[w,-.018],[w*.86,0],[w*.4,.003],[-w*.4,.003],[-w*.86,0],[-w,-.018]],2).map(([z,o])=>[p.x+nx*(o*e-(1-e)*.02),p.y+ny*(o*e-(1-e)*.02),z]))}
 k.add('foam',loft(rings),own)
 k.add('red',soft([[.1,.27],[.12,.32],[.2,.4],[.27,.428],[.33,.428],[.372,.4],[.386,.37],[.39,.205],[.36,.17],[.16,.17]],-.124,.124,.014),own)
 k.add('pad',crisp(loft([[.2,.09],[.21,.1],[.36,.1],[.375,.09]].map(([y,w])=>[[.385,-w],[.4,-w+.008],[.4,w-.008],[.385,w]].map(([x,z])=>[x,y,z])))),own)
 both(k,'hole',rod(.013,.004,'z',.335,.235,.124,14).scale(1,1.0,1));both(k,'hole',rod(.009,.004,'z',.27,.225,.124,12))
 for(const [x,y] of [[.2,.21],[.24,.36],[.33,.38],[.36,.3]])both(k,'bolt',rod(.006,.008,'z',x,y,.125,6))
 // ---- What the bar's clamps meet at the hips: a white scale with holes, a
 // drum, a plate with bolts.
 const arc=[[-.168,.351],[-.092,.346],[-.015,.362],[.067,.389],[.137,.42]],up=arc.map(([x,y],i)=>{const a=arc[Math.max(0,i-1)],b=arc[Math.min(4,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [x-(b[1]-a[1])/l*.017,y+(b[0]-a[0])/l*.017]}),dn=arc.map(([x,y],i)=>[2*x-up[i][0],2*y-up[i][1]])
 both(k,'scale',cut([...dn,...up.reverse()],.346,.356))
 arc.forEach(([x,y],i)=>both(k,'hole',rod(.0055,.002,'z',x+(i?0:.012),y,.3565,8)))
 both(k,'iron',cut(chaikin([[-.16,.33],[-.09,.32],[-.01,.336],[.07,.364],[.13,.392],[.19,.425],[.235,.425],[.262,.38],[.262,.31],[.2,.262],[.0,.235],[-.155,.255]],1),.29,.349))
 both(k,'iron',rod(.05,.1,'z',.215,.385,.305,20))
 const bar2=[[-.012,.262],[.012,.252],[.18,.306],[.2,.33],[.19,.352],[.168,.355],[0,.3],[-.016,.284]]
 both(k,'plate',cut(bar2,.349,.36));for(const [x,y,r] of [[.006,.277,.011],[.172,.331,.013],[.09,.303,.006]])both(k,r>.01?'bolt':'hole',rod(r,r>.01?.02:.0225,'z',x,y,.36,r>.01?6:10))
 return k
}

// ---- The bar, closed, about its hinge in the seat's axes. Drawn from the
// photo points of the open one.
const turned=new T.Matrix4().makeRotationX(openTurn),openM=(()=>{// photo axes to the open bar's, about the hinge
 const m=new T.Matrix4(),o=toSeat(0,0),x=toSeat(1,0),y=toSeat(0,1)
 return m.set(0,0,-K,0, x[0]-o[0],y[0]-o[0],0,o[0]-hinge.y, x[1]-o[1],y[1]-o[1],0,o[1]-hinge.z, 0,0,0,1)})()
export const barM=turned.clone().multiply(openM)
export function restraintKit(){
 const k=kit(),add=(p,g)=>k.add(p,g,barM),two=(p,g)=>both(k,p,g,barM)
 // The arms out of the seat back, bent forward.
 two('tube',pipe([[-.03,.915,.2],[-.031,.916,.28],[-.035,.922,.345],[-.026,.942,.392],[-.004,.98,.411],[.05,1.012,.409],[.226,1.1,.391],[.375,1.178,.374]],.0175,44,12))
 two('tube',rod(.027,.022,'z',-.03,.915,.262,18))
 // The clamp: a lug with two bolts, the block that rides the scale, the
 // locking cylinder beside the tube.
 const M=new T.Matrix4().makeRotationZ(.36).setPosition(.398,1.19,0),put=g=>g.applyMatrix4(M)
 two('molded',put(crisp(loft([[-.03,.6],[-.024,.95],[-.01,1],[.02,1],[.032,.9],[.036,.55]].map(([z,q])=>chaikin([[-.052*q,-.05*q],[.03*q,-.062*q],[.062*q,-.02*q],[.05*q,.06*q],[-.02*q,.075*q],[-.058*q,.03*q]],2).map(([x,y])=>[x,y,.372+z]))),44)))
 two('plate',put(cut([[-.045,.01],[.0,-.012],[.018,.0],[.012,.085],[-.03,.092],[-.048,.05]],.4,.409)))
 for(const [x,y,r] of [[-.02,-.028,.014],[.03,.022,.012]]){two('bolt',put(rod(r,.018,'z',x,y,.412,6)));two('bolt',put(rod(r*1.5,.004,'z',x,y,.409,16)))}
 two('iron',put(rod(.026,.125,'y',.088,.045,.372,16)));two('plate',put(rod(.02,.03,'y',.088,-.03,.372,14)));two('molded',put(new T.BoxGeometry(.06,.034,.04).translate(.05,.05,.372)))
 // Cylinder end fittings move with the bar. The short ribbed boot covers the rod.
 for(let i=0;i<6;i++)two('rubbed',put(rod(.027,.004,'y',.088,.053+i*.008,.372,14)))
 two('bolt',put(rod(.014,.027,'y',.088,.116,.372,6)))
 two('iron',put(pipe([[.088,.128,.372],[.064,.154,.372],[.025,.155,.373],[-.027,.117,.383]],.0045,12,7)))
 // The thicker tube to the pad, a cap on its end.
 two('tube',pipe([[.392,1.205,.374],[.36,1.31,.382],[.326,1.42,.39],[.262,1.568,.404]],.0265,20,14))
 two('molded',pipe([[.268,1.553,.403],[.258,1.578,.405],[.25,1.596,.406]],t=>.034*Math.sqrt(clamp(Math.min(t,1-t)*9+.45)),8,16))
 // The crosspiece: a molded arm that dips in from each cap, the pad between.
 two('molded',loft([[.262,1.575,.405,.024,.026],[.254,1.584,.36,.021,.024],[.25,1.58,.32,.02,.024],[.256,1.552,.24,.021,.026],[.255,1.53,.19,.026,.034],[.235,1.51,.15,.036,.055]].map(([x,y,z,a,b])=>Array.from({length:16},(_,i)=>{const q=i/16*2*pi,c=Math.cos(q),s=Math.sin(q);return [x+Math.sign(c)*Math.abs(c)**.75*a,y+Math.sign(s)*Math.abs(s)**.75*b,z]}))))
 add('molded',loft([[-.182,.42],[-.174,.72],[-.152,.95],[-.11,1.05],[-.05,1],[0,.97],[.05,1],[.11,1.05],[.152,.95],[.174,.72],[.182,.42]].map(([z,q])=>{const m=1-smooth((Math.abs(z)-.03)/.09),t=.05*q,h=.078*q;return chaikin([[t*.9,-h*.7],[t,-h*.2],[t,h*.3],[t*.7,h*.85],[0,h],[-t*(.8+.25*m),h*(.72+.2*m)],[-t*(1+.25*m),h*.1],[-t,-h*.6],[-t*.5,-h]],2).map(([x,y])=>[mid[0]+x,mid[1]+y,z])})))
 for(const z of [-.052,.052])add('seam',new T.BoxGeometry(.004,.1,.003).translate(mid[0]+.0475,mid[1],z))
 // Bonded edge at the ends of the thigh pad.
 two('seam',pipe([[.172,1.46,.148],[.167,1.53,.148],[.201,1.575,.148],[.246,1.56,.148],[.261,1.51,.148],[.252,1.448,.148],[.208,1.427,.148],[.172,1.46,.148]],.003,24,6))
 // The loop to hold.
 add('tube',pipe([[.165,1.55,.082],[.118,1.62,.08],[.08,1.71,.074],[.066,1.775,.063],[.071,1.813,.036],[.076,1.823,0],[.071,1.813,-.036],[.066,1.775,-.063],[.08,1.71,-.074],[.118,1.62,-.08],[.165,1.55,-.082]],.0125,46,10))
 return k
}
// ---- The straps: from the headrest's sockets to the pad's upper side. In the
// seat's axes, [x, y, z], d 1 the rider's left.
const s0=toSeat(.012,1.014)
export const strap={half:.0225,sleeve:.15,from:d=>[d*.151*K,s0[0],s0[1]],to:d=>{const [,y,z]=shut(.158,1.475);return [d*.098,y,z]}}
