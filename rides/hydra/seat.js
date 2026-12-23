// One of Hydra's seats and its restraint. B&M floorless, 2005: a black
// moulded seat with a tall headrest and hip pads, behind it a lime shell
// round the pivot, on a plum upright with a pink and a green band; a magenta
// horseshoe over the shoulders with two chrome handles, and a belt from the
// front of the seat up over a pommel to a buckle on its lap bar.
//
// Sizes: the player's photographs and a third taken from the front load
// corner, whose camera was worked out from the platform, the rails and the
// white strip under each row; what the pictures show only at an angle comes
// from that one, the widths from the front-row video's view square from
// behind (REALISM.md).
//
// Two sets of axes. The car's: x forward from the row's middle, y up from the
// top of the rails, z to the right. The seat's: x across, y up, z forward,
// leaning back with the seat; its restraint turns about hinge.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {loft,chaikin,pipe,patch,crisp,place,through,facing} from '../../engine/shapes.js'
import {kit} from './paint.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
export const RAKE=.17
export const pivot={x:-.626,y:1.68}                // the restraint's axle in the car
export const hinge=V(0,1.495,.03)                  // and in the seat
export const pan={top:.885,back:.196,pivot:[.885,.3],lip:{y:.826,z:.625,r:.045},beam:.665,floor:.6}
const cr=Math.cos(RAKE),sr=Math.sin(RAKE)
// Seat to car, level first: the seat leans back about a point in the pan.
export const lean=([y,z])=>{const a=y-pan.pivot[0],b=z-pan.pivot[1];return [pan.pivot[0]+a*cr+b*sr,pan.pivot[1]+b*cr-a*sr]}
const h0=lean([hinge.y,hinge.z])
export const seatY=pivot.y-h0[0],seatX=pivot.x-h0[1]
export const seatMatrix=(z=0)=>new T.Matrix4().makeRotationY(pi/2).setPosition(seatX,seatY,z).multiply(new T.Matrix4().makeTranslation(0,pan.pivot[0],pan.pivot[1])).multiply(new T.Matrix4().makeRotationX(-RAKE)).multiply(new T.Matrix4().makeTranslation(0,-pan.pivot[0],-pan.pivot[1]))
// How far it opens, and its turn: h 1 closed on the seat, 0 open; pull: tugged at.
export const openTurn=1.28
export const turnOf=x=>(x.h-1)*openTurn-(x.pull||0)*.035

const H=(x,y)=>[pivot.x+x,pivot.y+y]
const slab=(pts,depth,bevel=0)=>{const g=new T.ExtrudeGeometry(new T.Shape(pts.map(p=>new T.Vector2(...p))),{depth:depth-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2});return g.translate(0,0,-depth/2+bevel)}
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)

// ---- The lime shell: up from the pivot: rear edge, front edge, half width
// at the front edge, half width of the hood that runs down its back.
const shellAt=through([[-.3,-.004,.196,.222,.112],[-.26,-.02,.188,.224,.12],[-.2,-.055,.176,.21,.124],[-.15,-.084,.166,.178,.126],[-.09,-.112,.152,.15,.127],[-.04,-.128,.136,.134,.127],[.03,-.136,.112,.127,.126],[.1,-.118,.09,.125,.125],[.16,-.08,.078,.12,.12],[.205,-.038,.077,.107,.107],[.232,.012,.082,.084,.084],[.243,.045,.085,.046,.046]])
// Below the pivot its sides swing out to a skirt as wide as the seat.
const bulge=y=>mix(.8,.3,smooth((-.1-y)/.12))
function shell(k){
 const ys=[-.3,-.292,-.28,-.26,-.235,-.21,-.185,-.16,-.135,-.11,-.085,-.06,-.03,0,.03,.065,.1,.13,.16,.185,.205,.22,.232,.24,.243]
 const ring=y=>{
  const [r,f,w,hw]=shellAt(y),low=smooth((-.12-y)/.17),half=[[0,r-.012],[.018,r-.0115],[.0245,r-.0085],[.031,r-.0085],[.0375,r-.011],[.55*hw,r-.009],[.8*hw,r],[.93*hw,r+.013],[hw,r+.036]]
  for(const u of [.1,.3,.6,.92])half.push([mix(hw,w,u**bulge(y)),mix(r+.036,f,u)])
  half.push([w,f],[w-.012,f+.002],[w-.02,f-.012])
  // Its lower edge: a little higher in front than behind.
  const at=([z,x])=>[pivot.x+x,pivot.y+y+low*.012*clamp((x-r)/(f-r)),z]
  return [...half.map(at),...half.slice(1).reverse().map(([z,x])=>at([z,x])).map(([x,y1,z])=>[x,y1,-z])]
 }
 k.add('lime',crisp(loft(ys.map(ring)),42))
 // The two holes at the pivot's height, a bolt near the top, and the small
 // recess low on either side.
 const back=(y,z)=>shellAt(y)[0]-.0125+.25*z*z
 const spot=(y,z,a,b)=>k.add('hole',new T.CircleGeometry(1,14).rotateY(-pi/2),place(pivot.x+back(y,z)-.0015,pivot.y+y,z,0,0,0,1,b,a))
 spot(0,-.087,.0065,.026);spot(-.002,0,.007,.012);spot(.19,0,.004,.004)
 for(const s of [-1,1]){
  const on=(y,u)=>{const [r,f,w,hw]=shellAt(y);return [pivot.x+mix(r+.036,f,u)-.001,pivot.y+y+.02,s*(mix(hw,w,u**bulge(y))+.0025)]}
  k.add('groove',facing(patch((u,v)=>on(mix(-.21,-.178,v),mix(.3,mix(.62,.72,v),u)),3,2),[0,0,s]))
  k.add('hole',facing(patch((u,v)=>{const p=on(mix(-.187,-.178,v),mix(.31,.7,u));p[2]+=s*.0012;return p},3,1),[0,0,s]))
 }
 // The axle through it, a flange at each end.
 for(const s of [-1,1]){k.add('pivot',rod(.0275,.09,'z',pivot.x,pivot.y,s*.16,20));k.add('pivot',rod(.036,.01,'z',pivot.x,pivot.y,s*.186,20));k.add('pivot',rod(.034,.012,'z',pivot.x,pivot.y,s*.13,20))}
}

// ---- The black seat, in its own axes. Back: up, half width, front, how
// thick, how far its sides stand forward, where they end behind.
function back(k,M){
 const rows=[[.84,.2,.21,.03,.02,.2],[.9,.246,.205,.05,.04,.196],[.98,.25,.2,.06,.048,.2],[1.05,.248,.196,.07,.05,.202],[1.14,.242,.19,.08,.058,.194],[1.23,.236,.184,.08,.064,.187],[1.31,.23,.18,.08,.06,.18],[1.38,.222,.177,.09,.068,.172],[1.43,.206,.178,.1,.06,.166],[1.47,.17,.182,.105,.022,.14],[1.505,.14,.19,.115,.002,.13],[1.54,.134,.2,.125,0,.13],[1.6,.131,.205,.132,0,.13],[1.66,.124,.203,.132,0,.13],[1.7,.11,.197,.126,0,.125],[1.725,.087,.187,.11,0,.12],[1.74,.06,.175,.09,0,.12],[1.746,.034,.162,.06,0,.12]]
 k.add('seat',loft(rows.map(([y,w,f,t,b,q])=>{const top=y>1.48,in_=top?.84:.72;return chaikin([[-w*in_,f-t],[w*in_,f-t],[w*(top?.97:.95),q-(top?0:.012)],[w,top?f-.03:q+.012],[w,f+(top?-.022:b)],[w*.86,f+(top?-.004:b*.95)],[w*.68,f-.002],[-w*.68,f-.002],[-w*.86,f+(top?-.004:b*.95)],[-w,f+(top?-.022:b)],[-w,top?f-.03:q+.012],[-w*(top?.97:.95),q-(top?0:.012)]]).map(([x,z])=>[x,y,z])})),M)
 // The headrest's raised face, and the seam round it.
 k.add('pad',loft([[1.5,.07,.006],[1.53,.088,.014],[1.6,.093,.018],[1.67,.086,.016],[1.71,.066,.01],[1.728,.04,.003]].map(([y,w,o])=>chaikin([[-w,.17],[w,.17],[w*.95,.197+o*.6],[w*.5,.2+o],[-w*.5,.2+o],[-w*.95,.197+o*.6]]).map(([x,z])=>[x,y,z]))),M)
}
// The pan: two troughs for the thighs, a ridge between them; its outer edges
// rise to a blunt nose in front and fall away behind, where the hips sit over
// them; seen from behind it is a round bowl.
// z, half width, trough, outer edge, underside, the ridge
const panRows=[[.245,.2,.872,.862,.846,.876],[.262,.236,.882,.846,.822,.884],[.285,.252,.884,.832,.784,.884],[.32,.262,.882,.816,.747,.884],[.37,.268,.88,.806,.727,.884],[.43,.272,.877,.822,.72,.886],[.5,.272,.874,.857,.727,.888],[.57,.272,.867,.9,.736,.891],[.63,.269,.857,.926,.744,.893],[.68,.263,.838,.936,.757,.885],[.715,.255,.816,.922,.772,.868],[.738,.243,.808,.892,.79,.846],[.752,.229,.822,.866,.812,.842],[.758,.21,.832,.852,.83,.84]]
function bowl(k,M){
 k.add('seat',loft(panRows.map(([z,w,t,side,bot,mid])=>{
  const lip=Math.min(side,t+.012),half=[[.022,mid],[.24*w,mix(mid,t,.7)],[.5*w,t],[.74*w,mix(lip,t,.6)],[.88*w,mix(side,lip,.25)],[.955*w,side],[w,side-.01],[w,mix(bot,side,.6)],[.955*w,mix(bot,side,.3)],[.84*w,mix(bot,side,.1)],[.6*w,bot+.003],[.3*w,bot]]
  return chaikin([...half,...half.map(([x,y])=>[-x,y]).reverse()],1).map(([x,y])=>[x,y,z])
 })),M)
 // The pommel between the legs: two lobes, the belt in the groove between.
 for(const s of [-1,1])k.add('seat',loft([[.84,.05,.755,.6],[.9,.052,.758,.618],[.95,.05,.754,.632],[.99,.045,.746,.643],[1.02,.037,.735,.653],[1.038,.026,.722,.667],[1.043,.012,.706,.683]].map(([y,w,f,b])=>chaikin([[.004,b],[w,b+.02],[w,f-.02],[.008,f]],2).map(([x,z])=>[s*x,y,z]))),M)
 k.add('seat',box(.024,.15,.1,0,.945,.69),M)
 // The pads beside the hips: level on top, blunt in front, running down
 // into the pan behind.
 for(const s of [-1,1]){
  const g=slab(chaikin([[.232,1.04],[.29,1.05],[.42,1.062],[.6,1.071],[.607,1.03],[.585,.978],[.54,.957],[.42,.922],[.3,.884],[.25,.868],[.232,.885]],1),.058,.012)   // z forward, y up
  k.add('seat',g,new T.Matrix4().copy(M).multiply(place(s*.243,0,0)).multiply(new T.Matrix4().makeBasis(V(0,0,1),V(0,1,0),V(-1,0,0))))
 }
}

// ---- What carries it: the plum upright with its bands, the panels and the
// bar behind the seat, and the arm out under the pan.
function frame(k){
 const post=through([[-.86,.122,.27],[-.84,.119,.256],[-.773,.107,.226],[-.717,.097,.206],[-.629,.076,.178],[-.509,.044,.158],[-.4,.022,.141],[-.319,.004,.128],[-.25,-.006,.118]]),hw=.0585
 const stretch=(paint,y0,y1,n,o=0)=>k.add(paint,crisp(loft(Array.from({length:n+1},(_,i)=>{const y=mix(y0,y1,i/n),[r,f]=post(y),c=.01;return [[r-o,-hw+c],[r+c-o,-hw-o],[f-c,-hw-o],[f+o,-hw+c],[f+o,hw-c],[f-c,hw+o],[r+c-o,hw+o],[r-o,hw-c]].map(([x,z])=>[pivot.x+x,pivot.y+y,z])})),30))
 stretch('plum',-.85,-.43,10);stretch('green',-.43,-.375,2,.0012);stretch('pink',-.375,-.28,2,.0012);stretch('plum',-.28,-.25,2)
 // Its foot, bolted to the deck.
 const [fx,fy]=H(.212,-.838);k.add('plum',chip(.23,.014,.19,.005,fx,fy,0));for(const x of [-.085,.085])for(const z of [-.076,.076]){k.add('bolt',rod(.0135,.012,'y',fx+x,fy+.012,z,6));k.add('steel',rod(.018,.004,'y',fx+x,fy+.008,z,14))}
 // Panels beside the upright, following the seat's back, and the bar.
 for(const s of [-1,1]){
  k.add('plum',crisp(loft([[-.26,.17,.1,.17],[-.31,.196,.098,.18],[-.38,.212,.1,.2],[-.46,.212,.11,.215],[-.53,.206,.126,.23],[-.572,.19,.145,.24]].map(([y,z,x,x1])=>[[x,.04],[x,z-.018],[x+.024,z],[x1,z],[x1,.04]].map(([a,b])=>[pivot.x+a,pivot.y+y,s*b]))),30))
  k.add('plum',crisp(loft([.05,.17,.272].map(z=>{const y=-.556+.27*(z-.05),x=.066+.1*z;return [[x,y-.03],[x+.03,y-.036],[x+.06,y-.03],[x+.06,y+.024],[x+.012,y+.03],[x,y+.02]].map(([a,b])=>[pivot.x+a,pivot.y+b,s*z])})),30))
  k.add('bolt',rod(.008,.012,'x',...H(.07,-.542),s*.1,6));k.add('bolt',rod(.008,.012,'x',...H(.082,-.512),s*.2,6))
 }
 // The arm under the pan: forward from the upright, down to the deck, with a
 // bolted flange either side.
 k.add('plum',crisp(loft([[.815,-.572,-.586,.08],[.76,-.586,-.625,.085],[.66,-.63,-.7,.085],[.55,-.69,-.765,.085],[.47,-.728,-.812,.085],[.41,-.735,-.846,.08],[.3,-.72,-.846,.07],[.2,-.64,-.846,.056]].map(([x,t,b,w])=>[[t,-w+.01],[t-.012,-w],[b,-w],[b,w],[t-.012,w],[t,w-.01]].map(([y,z])=>[...H(x,y),z]))),30))
 const [ex,ey]=H(.4,-.838);k.add('plum',chip(.14,.014,.4,.005,ex,ey,0));for(const s of [-1,1]){k.add('steel',rod(.021,.004,'y',ex+.02,ey+.009,s*.176,16));k.add('bolt',rod(.0145,.014,'y',ex+.02,ey+.014,s*.176,6))}
 // The belt's silver bracket under the front.
 k.add('steel',box(.012,.05,.05,...H(.79,-.612),0));k.add('steel',box(.004,.022,.03,...H(.797,-.612),0));for(const z of [-.017,.017])k.add('bolt',rod(.006,.008,'x',...H(.8,-.625),z,6))
}

// Everything of a seat that never moves, in the car's axes with its middle at z 0.
export function seatKit(){
 const k=kit(),M=seatMatrix()
 shell(k);back(k,M);bowl(k,M);frame(k)
 return k
}

// ---- The restraint, closed, in the seat's axes about its hinge.
const hl=([x,y,z])=>[x,y-hinge.y,z-hinge.z]
// Down a leg: y, z, across, half thickness in the side view, half width.
const leg=[[1.512,.118,.172,.052,.045],[1.527,.142,.173,.068,.053],[1.545,.19,.173,.078,.056],[1.551,.26,.172,.08,.057],[1.526,.332,.17,.076,.057],[1.462,.394,.167,.066,.056],[1.376,.434,.163,.058,.055],[1.28,.455,.158,.056,.055],[1.19,.467,.15,.058,.057],[1.105,.484,.137,.061,.06],[1.035,.507,.118,.058,.06],[.995,.522,.1,.047,.052]]
const legCurve=new T.CatmullRomCurve3(leg.map(([y,z,x])=>V(x,y,z)),false,'centripetal')
const lengths=(()=>{const n=300,l=[0];let p=legCurve.getPoint(0);for(let i=1;i<=n;i++){const q=legCurve.getPoint(i/n);l.push(l[i-1]+p.distanceTo(q));p=q}return u=>{const i=clamp(u)*n,a=Math.floor(i);return mix(l[a],l[Math.min(n,a+1)],i-a)}})()
const sizeAt=through(leg.map((q,i)=>[i/(leg.length-1),q[3],q[4]]))
// A point of a leg's skin: t along it, a round it (0 out over the chest, a
// quarter turn on: outward).
function legSkin(t,a,d,off=0){
 const p=legCurve.getPoint(t),g=legCurve.getTangent(t),n=V(0,g.z,-g.y).normalize(),[th,w]=sizeAt(t),c=Math.cos(a),s=Math.sin(a),e=2/2.7
 const y=Math.sign(c)*Math.abs(c)**e*(th+off),x=Math.sign(s)*Math.abs(s)**e*(w+off)
 return [d*(p.x+x),p.y-n.y*y,p.z-n.z*y]
}
// The sign of the leg's own normal: over the shoulder it must point up.
const upward=(()=>{const g=legCurve.getTangent(.27);return -V(0,g.z,-g.y).normalize().y>0?1:-1})()
const skin=(t,a,d,off)=>legSkin(t,upward>0?a:a+pi,d,off).map((v,i)=>v)
// The front of the legs as a row of short pieces, for what lies under them
// (fit.js): middle, the way out over the chest [y,z], half thickness and width.
export const legPieces=Array.from({length:17},(_,i)=>{const t=.46+.034*i,p=legCurve.getPoint(t),g=legCurve.getTangent(t),n=V(0,g.z,-g.y).normalize(),[th,w]=sizeAt(t);return {x:p.x,y:p.y,z:p.z,ny:n.y,nz:n.z,ty:g.y,tz:g.z,th,w}})
export const lapBar={half:.2,back:.452,front:.585,top:1.062,low:.952}
export const buckleAt=V(...hl([0,1.078,.512]))
// The handles: a bent chrome tube on the outside of each leg's front.
const handle=[[.178,1.347,.44],[.186,1.347,.5],[.189,1.342,.553],[.19,1.312,.583],[.19,1.25,.592],[.189,1.188,.58],[.186,1.156,.55],[.18,1.15,.5],[.172,1.152,.44]]
const gripLine=new T.CatmullRomCurve3(handle.map(p=>V(...hl(p))),false,'centripetal')
export const grip={r:.0118,centre:(d,u=.5)=>{const p=gripLine.getPointAt(u);p.x*=d;return p},axis:(d,u=.5)=>{const p=gripLine.getTangentAt(u);p.x*=d;return p.normalize()}}
export function restraintKit(){
 const k=kit()
 for(const d of [-1,1]){
  const rings=[],N=40,m=18
  for(let i=0;i<=N;i++){const t=i/N,r=[];for(let j=0;j<m;j++)r.push(hl(skin(t,2*pi*j/m,d)));rings.push(r)}
  // Round both ends off.
  const shrink=(r,f,push)=>{const c=r.reduce((a,p)=>a.map((v,i)=>v+p[i]/m),[0,0,0]);return r.map(p=>p.map((v,i)=>c[i]+(v-c[i])*f+push[i]))}
  const g0=legCurve.getTangent(0),g1=legCurve.getTangent(1)
  const all=[shrink(rings[0],.55,[0,-g0.y*.02,-g0.z*.02]),shrink(rings[0],.86,[0,-g0.y*.012,-g0.z*.012]),...rings,shrink(rings[N],.8,[0,g1.y*.012,g1.z*.012])]
  k.add('magenta',loft(all))
  // Ribs across the padding beside the neck, over the shoulder.
  for(let i=0;i<13;i++){
   const t=.17+i*.0245,pts=[];for(let j=0;j<=6;j++){const a=-upward*(.27*pi+.68*pi*j/6);pts.push(hl(skin(t,a,d,j%6?.0005:-.006)))}
   k.add('magenta',pipe(pts,.0062,8,5))
  }
  // The pivot arm: a light-green lug from the leg's end back to the axle.
  const lug=[[.128,.088],[.07,.062],[.018,.036],[-.012,.034],[-.031,.018],[-.036,0],[-.031,-.018],[-.012,-.034],[.018,-.036],[.07,-.047],[.12,-.058]]
  k.add('pivot',crisp(slab(lug,.026,.005),30),new T.Matrix4().makeBasis(V(0,0,1),V(0,1,0),V(-1,0,0)).setPosition(d*.203,0,0))
  k.add('iron',rod(.02,.01,'x',d*.217,0,0,18));k.add('steel',rod(.0165,.004,'x',d*.2225,0,0,18));k.add('hole',box(.002,.004,.022,d*.2251,0,0))
  // The handle, its two flanges and bolts.
  const line=handle.map(([x,y,z])=>hl([d*x,y,z]));k.add('chrome',pipe(line,grip.r,30,10))
  for(const [y,z,b] of [[1.347,.487,1],[1.15,.52,-1]]){const at=hl([d*.183,y,z]);k.add('chrome',new T.CylinderGeometry(.019,.021,.008,16).rotateX(pi/2),place(...at));k.add('bolt',rod(.0075,.014,'z',at[0],at[1]+b*.026,at[2]+.002,6))}
 }
 // The lap bar: the legs joined across the lap, higher at the ends.
 const across=[-.2,-.193,-.175,-.14,-.1,-.055,0,.055,.1,.14,.175,.193,.2],q=lapBar
 k.add('magenta',loft(across.map(x=>{const u=Math.abs(x)/.2,e=u>.8?Math.sqrt(Math.max(.05,1-((u-.8)/.2)**2)):1,top=q.top+.028*Math.min(1,(u/.6)**2),cy=(top+q.low)/2,cz=(q.back+q.front)/2;return chaikin([[q.low,q.back+.02],[q.low-.004,cz],[q.low+.006,q.front-.012],[mix(q.low,top,.55),q.front],[top-.012,q.front-.02],[top,cz],[top-.008,q.back+.005],[mix(q.low,top,.5),q.back]],2).map(([y,z])=>hl([x,cy+(y-cy)*e,cz+(z-cz)*mix(1,e,.7)]))})))
 // The buckle on it: a black housing, a silver plate with its bar.
 const b=buckleAt;k.add('pad',chip(.074,.03,.07,.007,b.x,b.y,b.z));k.add('steel',chip(.06,.006,.05,.002,b.x,b.y+.0175,b.z-.004));k.add('red',chip(.026,.006,.018,.002,b.x,b.y+.021,b.z-.012));k.add('steel',rod(.0045,.062,'x',b.x,b.y+.004,b.z+.04,8))
 return k
}

// ---- The belt: webbing from the bracket, over the pommel, to the buckle or
// lying back over the seat. All in the side view: [y, z] in the seat's axes.
export const belt={half:.021,from:[.862,.772],
 shut:[[.965,.776],[1.056,.712],[1.086,.618]],into:[1.074,.556],
 rest:[[.968,.777],[1.055,.706],[.968,.612],[.899,.512]]}
