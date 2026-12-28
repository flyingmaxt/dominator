// One of Ka's seats and its restraint. Intamin, 2005: a tall shell with teal
// sides on a dark blue column, a bright green housing round the headrest with
// the restraint's axle through it, and an orange restraint in one piece: a
// tube from the axle out beside the rider, down to the hip and across the lap
// as a wide U, two soft orange straps over the shoulders that meet in a steel
// plate on the chest, and a belt from between the legs up to that plate. No
// teeth: cylinders hold it, valves shut them.
//
// Sizes: off the photographs of the front with its test dummies, the front on
// the hill, the train from behind and from the side at the top, scaled by the
// seats' pitch of .76 m and the rows' of .98 m, and the height of the headrest
// and the axle off the one of the station's inside (REALISM.md).
//
// The car's axes: x forward from its middle, y up from the top of the rails,
// z to the right. The seat's: x across to the rider's left, y up, z forward,
// leaning back with the seat; the restraint turns about hinge.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {loft,chaikin,pipe,crisp,place} from '../../engine/shapes.js'
import {kit} from './paint.js'
import {seatZ,rowIn} from './track.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
export const RAKE=.27
export const pan={top:.885,back:.196,pivot:[.885,.3],lip:{y:.878,z:.62,r:.045},beam:.63,floor:.62}
const cr=Math.cos(RAKE),sr=Math.sin(RAKE)
export const lean=([y,z])=>{const a=y-pan.pivot[0],b=z-pan.pivot[1];return [pan.pivot[0]+a*cr+b*sr,pan.pivot[1]+b*cr-a*sr]}
// Where the rows stand in a car (the last car has the front one only) and the
// pan's height over the rails.
export const panY=.6,floorY=.165
export const seatX=-.33,seatY=panY-pan.top
export const seatAt=(x,y,z)=>new T.Matrix4().makeRotationY(pi/2).setPosition(x+seatX,y+seatY,z).multiply(new T.Matrix4().makeTranslation(0,pan.pivot[0],pan.pivot[1])).multiply(new T.Matrix4().makeRotationX(-RAKE)).multiply(new T.Matrix4().makeTranslation(0,-pan.pivot[0],-pan.pivot[1]))
export const seatMatrix=j=>seatAt(rowIn(Math.floor(j/2)),0,seatZ(j%2))
// Seat x toward the middle of the train.
export const inward=j=>j%2?1:-1
// ---- The restraint: h 1 down on a thin lap, 0 up over the rider's head.
export const hinge=V(0,1.542,.05),openTurn=1.56
export const turnOf=x=>(x.h-1)*openTurn-(x.pull||0)*.03
// The lap bar's middle about the hinge, closed; half: its straight part.
export const bar={y:-.49,z:.435,r:.043,half:.235,wide:.322}
export const grip={r:.0095,centre:(d,u=.5)=>V(d*mix(.13,.2,u),bar.y+.098,bar.z-.012),axis:d=>V(d,0,0)}

const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z,s=2)=>new RoundedBoxGeometry(w,h,d,s,r).translate(x,y,z)

// ---- The shell. Rows of the back: height, half width of the pad, its front,
// how far the sides stand forward of it and their half width.
const rows=[[.87,.205,.2,.12,.262],[.95,.205,.198,.125,.268],[1.05,.2,.196,.12,.266],[1.15,.19,.195,.1,.254],[1.27,.175,.194,.07,.236],[1.38,.158,.192,.04,.212],[1.47,.146,.19,.02,.188],[1.52,.14,.186,.004,.172]]
function back(k,M){
 // The sides: teal, wrapped round from behind.
 k.add('teal',loft(rows.map(([y,w,f,b,o])=>chaikin([[-o*.7,f-.17],[o*.7,f-.17],[o,f-.09],[o,f+b*.3],[w+.03,f+b*.42],[w+.004,f-.01],[-w-.004,f-.01],[-w-.03,f+b*.42],[-o,f+b*.3],[-o,f-.09]],1).map(([x,z])=>[x,y,z]))),M)
 // Dark cushions along their front edges, in beside the rider.
 for(const s of [-1,1])k.add('pad',loft(rows.map(([y,w,f,b,o])=>chaikin([[w-.02,f-.02],[o+.003,f+b*.1],[o+.004,f+b*.7],[o-.016,f+b],[w+.014,f+b*.9],[w,f+.01]],1).map(([x,z])=>[s*x,y,z]))),M)
 // The pad: one long dark blue cushion up to the top of the headrest.
 const line=[[.9,.2],[1.02,.203],[1.18,.2],[1.37,.197],[1.56,.193],[1.73,.183],[1.82,.16],[1.852,.12]],curve=new T.CatmullRomCurve3(line.map(([y,z])=>V(0,y,z)),false,'centripetal'),rings=[]
 const half=y=>y<1.5?mix(.2,.136,smooth((y-1.02)/.48)):mix(.136,.112,smooth((y-1.66)/.18))
 for(let i=0;i<=30;i++){const t=i/30,p=curve.getPoint(t),g=curve.getTangent(t),ny=-g.z,nz=g.y,w=half(p.y),th=.026*Math.sqrt(clamp(Math.min(t,(1-t)*1.6)*18+.1));rings.push(chaikin([[-w,-.03],[w,-.03],[w,.3*th],[w*.88,th],[-w*.88,th],[-w,.3*th]],2).map(([x,o])=>[x,p.y+ny*o,p.z+nz*o]))}
 k.add('pad',loft(rings),M)
 for(const t of [.42,.7]){const p=curve.getPoint(t),g=curve.getTangent(t);k.add('seam',box(2*half(p.y)*.86,.003,.002,0,0,0),new T.Matrix4().copy(M).multiply(place(0,p.y-g.z*.0263,p.z+g.y*.0263)))}
 // The column behind it, down to the floor, a joint and bolts on it.
 k.add('navy',chip(.225,.98,.1,.014,0,1.06,.0),M);for(const x of [-.119,.119])for(const y of [.72,.9,1.08,1.22])k.add('hole',chip(.006,.05,.03,.002,x,y,.0),M)
}
// The green housing: round over the top, its sides forward past the pad.
function headrest(k,M){
 const line=[[1.485,-.052,.075,.142],[1.515,-.066,.12,.147],[1.59,-.074,.165,.15],[1.7,-.074,.19,.15],[1.785,-.062,.193,.146],[1.843,-.035,.186,.138],[1.88,.0,.17,.122],[1.898,.04,.145,.098],[1.903,.07,.12,.07]]
 k.add('lime',loft(line.map(([y,a,b,w])=>chaikin([[-w,a+.03],[-w+.03,a],[w-.03,a],[w,a+.03],[w,b-.012],[w-.014,b],[-w+.014,b],[-w,b-.012]],1).map(([x,z])=>[x,y,z]))),M)
 // The axle through it: a steel boss each side with a red cap in it.
 for(const s of [-1,1]){k.add('steel',rod(.041,.03,'x',s*.162,hinge.y,hinge.z,26),M);k.add('chrome',rod(.034,.036,'x',s*.186,hinge.y,hinge.z,24),M);k.add('red',rod(.015,.004,'x',s*.2055,hinge.y,hinge.z,16),M);for(let i=0;i<4;i++){const a=i*pi/2+.5;k.add('bolt',rod(.0055,.006,'x',s*.205,hinge.y+Math.sin(a)*.025,hinge.z+Math.cos(a)*.025,6),M)}}
 for(const s of [-1,1])k.add('hole',rod(.009,.004,'z',s*.09,1.55,-.0695,10),M)
 // The handle on its back.
 k.add('arm',pipe([[-.06,1.62,-.07],[-.058,1.62,-.092],[.0,1.62,-.098],[.058,1.62,-.092],[.06,1.62,-.07]],.006,18,8),M)
}
// z, half width, trough, outer edge, middle, underside
const panRows=[[.17,.262,.9,.985,.905,.8],[.24,.266,.888,1.0,.892,.79],[.32,.268,.884,1.0,.89,.785],[.4,.268,.883,.985,.897,.78],[.47,.266,.885,.958,.918,.78],[.54,.262,.89,.934,.944,.78],[.6,.256,.895,.918,.95,.79],[.635,.25,.89,.905,.93,.8],[.655,.244,.87,.88,.895,.815],[.662,.24,.845,.85,.86,.82]]
function bowl(k,M){
 k.add('navy',loft(panRows.map(([z,w,t,e,m,b])=>{const h=[[w-.03,mix(t,e,.75)],[w-.012,e],[w,e-.014],[w,b+.02],[w-.02,b]];return [...h,...h.slice().reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x,y,z])})),M)
 k.add('pad',loft(panRows.map(([z,w,t,e,m,b])=>{const h=[[0,m],[.03,mix(m,t,.15)],[.07,mix(m,t,.8)],[.125,t],[.18,mix(t,e,.2)],[w-.034,mix(t,e,.72)],[w-.036,b+.012]];return [...h,...h.slice(1).reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x,y,z])})),M)
}
// Everything of a seat that stays, in the car's axes.
export function seatKit(j){
 const k=kit(),M=seatMatrix(j);back(k,M);headrest(k,M);bowl(k,M)
 // The seat's box down to the car's floor, dark blue, teal wedges beside it.
 const x=rowIn(Math.floor(j/2))+seatX,z=seatZ(j%2)
 k.add('navy',crisp(loft([[floorY-.02,.12,.44],[.4,.1,.5],[.5,.08,.56]].map(([y,a,b])=>[[x+a,y,z-.21],[x+b,y,z-.21],[x+b,y,z+.21],[x+a,y,z+.21]])),40))
 for(const s of [-1,1])k.add('teal',crisp(loft([[floorY-.02,.02,.4],[.45,.06,.46],[.6,.1,.4]].map(([y,a,b])=>[[x+a,y,z+s*.212],[x+b,y,z+s*.212],[x+b,y,z+s*.25],[x+a,y,z+s*.25]])),40))
 return k
}
// ---- The restraint, closed, about its hinge. side: seat x toward the middle
// of the train, where its tube comes down.
const S=s=>([x,y,z])=>[s*x,y,z]
export const plateAt=V(0,-.33,.42)
export function restraintKit(side){
 const k=kit(),q=S(side),{y,z,r,half,wide}=bar
 // The bend from the axle out and down, the thicker sleeve under it.
 k.add('orange',pipe([[.2,0,0],[.255,.004,.004],[.302,-.012,.012],[.322,-.06,.024],[.326,-.14,.035],[.326,-.24,.05]].map(q),.0265,34,14))
 k.add('orange',pipe([[.326,-.205,.045],[.326,-.215,.0465],[.326,-.34,.062],[.326,-.45,.1],[.325,y,.19],[.322,y,.3],[.31,y,.375],[.27,y,z-.012],[half-.02,y,z]].map(q),t=>t<.02?.031:.04,40,16))
 // Across the lap and back along the outer hip, its end round.
 const end=[[half+.0,y,z],[0,y,z],[-half,y,z],[-.288,y,z-.018],[-.318,y,z-.075],[-wide,y,z-.16],[-wide,y+.004,z-.235],[-wide,y+.006,z-.262]]
 k.add('orange',pipe(end.map(q),t=>r*(t>.975?Math.sqrt(Math.max(.06,1-((t-.975)/.025)**2)):1),66,18));k.add('steel',rod(.009,.006,'z',side*-wide,y+.006,z-.266,10))
 // The lower part of the straps: from the plate down to two bolts on the bar.
 for(const s of [-1,1]){
  const a=[[s*.026,plateAt.y-.03,plateAt.z+.0],[s*.036,mix(plateAt.y,y,.55),mix(plateAt.z,z,.5)+.03],[s*.05,y+.04,z+.036],[s*.052,y-.004,z+.043]]
  k.add('strap',ribbon(a,.034,.014));k.add('bolt',rod(.012,.01,'z',s*.052,y+.006,z+.052,8))
  // The black handles over the bar.
  k.add('arm',pipe([[s*.105,y+.03,z-.004],[s*.105,y+.08,z-.01],[s*.122,y+.098,z-.012],[s*.165,y+.1,z-.012],[s*.208,y+.098,z-.012],[s*.225,y+.08,z-.01],[s*.225,y+.03,z-.004]],grip.r,34,10))
 }
 // The plate with its latch.
 const M=place(plateAt.x,plateAt.y,plateAt.z+.012,-.5);k.add('steel',chip(.078,.084,.007,.003,0,0,0),M);k.add('strap',chip(.092,.062,.012,.005,0,-.002,-.007),M);k.add('chrome',chip(.03,.036,.012,.004,0,.004,.007),M);for(const a of [-1,1])for(const b of [-1,1])k.add('bolt',rod(.007,.009,'z',a*.028,b*.03,.005,6),M);k.add('iron',chip(.036,.018,.014,.003,0,-.036,.005),M)
 return k
}
// A flat band along points, w wide across the seat, th thick.
function ribbon(pts,w,th,n=16){
 const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),rings=[],X=V(1,0,0)
 for(let i=0;i<=n;i++){const p=c.getPoint(i/n),t=c.getTangent(i/n),a=X.clone().addScaledVector(t,-t.x).normalize(),b=t.clone().cross(a).normalize();rings.push(chaikin([[-w,-th],[w,-th],[w,th],[-w,th]],1).map(([u,v])=>p.clone().addScaledVector(a,u/2).addScaledVector(b,v/2).toArray()))}
 return loft(rings)
}
// ---- The straps over the shoulders, about the hinge, closed, from the axle's
// boss to the plate. up: how far these shoulders lift them; out: the chest.
export const strap={half:.031,thick:.01,line:(s,up=0,out=0)=>[[s*.142,.012,.03],[s*.142,-.006+up*.55,.09],[s*.143,-.028+up,.18],[s*.146,-.078+up*.8,.268+out*.4],[s*.148,-.168+up*.3,.345+out],[s*.108,-.256,.398+out*.6],[s*.04,-.316,.418]]}
// ---- The belt: its tongue hangs from the plate, its buckle comes up from
// between the legs. In the seat's axes, the restraint closed.
const p0=[hinge.y+plateAt.y-.045,hinge.z+plateAt.z+.016],by=hinge.y+bar.y,bz=hinge.z+bar.z
export const belt={half:.022,
 shut:[[0,...p0],[0,by+.06,bz+.05],[0,by+.005,bz+.064],[0,by-.055,bz+.055],[0,by-.075,bz+.046]],
 low:[[0,.915,.5],[0,.94,.525],[0,by-.09,bz+.04]],lowRest:[[0,.915,.5],[0,.95,.55],[0,.945,.625]]}
export const buckleAt=V(0,by-.082,bz+.046)
