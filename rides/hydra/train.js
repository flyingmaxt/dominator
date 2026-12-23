// Hydra's trains: eight cars of one row, four across, no floor (B&M, 2005).
// The rows' bodies with their painted ends, the train's middle beam, the
// front car's nose, the wheels and what the track's machinery takes hold of.
// The seats and restraints are seat.js.
//
// Car space: x forward from the row's middle, y up from the top of the
// rails, z to the right. Where the numbers come from: seat.js; the tail
// panels are read off the front-row video's frame at 121 s, square from
// behind, the wheels off PoasJvQ5BSI, a train passing side on. The far side
// of the wheel carriers and the dogs under the beam show nowhere and follow
// the maker's other trains (REALISM.md).
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {indexed,addLevels,levelled} from '../../engine/lod.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {loft,chaikin,pipe,patch,crisp,place,facing,mirrored} from '../../engine/shapes.js'
import {CARS,SEATS,seatZ,CAR} from './track.js'
import {gauge,railR} from './steel.js'
import {kit,paintwork} from './paint.js'
import {seatKit,restraintKit,seatMatrix,seatX,seatY,hinge,belt,pan,RAKE,buckleAt} from './seat.js'

const V=(...a)=>new T.Vector3(...a),pi=Math.PI
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
const chip=(w,h,d,r,x,y,z)=>new RoundedBoxGeometry(w,h,d,2,r).translate(x,y,z)
const rod=(r,l,axis,x,y,z,n=14,r2=r)=>{const g=new T.CylinderGeometry(r2,r,l,n);if(axis==='x')g.rotateZ(-pi/2);if(axis==='z')g.rotateX(pi/2);return g.translate(x,y,z)}
// A plate standing along the track, from its outline in x and y, t thick.
const side=(pts,t,z,holes=[])=>{const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))));return new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false}).translate(0,0,z-t/2)}
const lying=(pts,t,y)=>new T.ExtrudeGeometry(new T.Shape(pts.map(([x,z])=>new T.Vector2(x,-z))),{depth:t,bevelEnabled:false}).rotateX(-pi/2).translate(0,y-t/2,0)
const arc=(x,y,r,a0,a1,n=8)=>Array.from({length:n+1},(_,i)=>{const a=a0+(a1-a0)*i/n;return [x+r*Math.cos(a),y+r*Math.sin(a)]})
const line=(keys,x)=>{let i=0;while(i<keys.length-2&&x>keys[i+1][0])i++;const [a,p]=keys[i],[b,q]=keys[i+1];return mix(p,q,clamp((x-a)/(b-a)))}

export const deckY=.842,wide=1.24,stripY=[.44,.535]
// Where the rails' tops are in a car's axes, and the wheels: the photograph
// shows the road wheels' tops 32 cm over the rails.
export const railY=.1
export const wheels={load:{r:.163,w:.08,x:[-.105,-.535],y:railY+.163},guide:{r:.1,w:.06,x:[-.03,-.61]},stop:{r:.095,w:.07,x:[-.095,-.545]}}
const beam={hw:.1525,top:.5,low:.262},slab={hw:.155,top:.262,low:.14}

// ---- The painted end of a row. Three bands along its side, their edges
// falling toward the rear, a rolled rim on top that comes round the rear
// corner; from there the tail sweeps back and in, down to the middle beam.
const limeLow=[[-.6,.752],[-.42,.79],[-.255,.81],[-.1,.808],[.06,.798]],pinkLow=[[-.6,.653],[-.36,.707],[-.15,.757],[.06,.778]],greenLow=[[-.6,.533],[-.4125,.607],[-.255,.672],[-.0975,.715],[.06,.74]]
const out=.013,R0=.07,R1=.055                       // how far it stands proud; its corners
// Along the end from the nose to the rear corner: x, z, the way it faces.
const plan=(()=>{const l=[],z1=wide+out;for(let i=0;i<=7;i++){const a=pi/2*i/7;l.push([.02+R0*Math.cos(a),z1-R0+R0*Math.sin(a),Math.cos(a),Math.sin(a)])}
 for(const x of [-.05,-.13,-.21,-.29,-.37,-.45,-.53])l.push([x,z1,0,1]);for(let i=0;i<=6;i++){const a=pi/2*i/6;l.push([-.55-R1*Math.sin(a),z1-R1+R1*Math.cos(a),-Math.sin(a),Math.cos(a)])}return l})()
const rim=[[0,.795],[.004,.823],[.02,.85],[.047,.868],[.082,.875],[.112,.868],[.128,.85],[.133,.826]]
// How far behind the corner the tail stands, from the middle of the train out (a) and up.
const sweepAt=(a,y)=>-.55-R1-.54*Math.max(0,.835-y)*(1-(1-clamp((wide+out-.02-a)/.12))**2)
const tailLime=[[.448,.738],[.513,.578],[wide+out-R1,.75]]      // its lower edge, from inside
const tailPink=[[.396,.69],[.505,.52],[.52,.518],[wide+out-R1,.655]],tailGreen=[[.15,.43],[.33,.335],[.532,.245],[.839,.235],[wide+out-R1,.51]]
const tailTop=[[.15,.505],[.396,.69]]
function ends(k,front=false){
 const L=kit()
 // The side: strips from edge to edge along the plan.
 const n=plan.length-1,at=(u)=>{const i=Math.min(n-1,Math.floor(u*n)),t=u*n-i,a=plan[i],b=plan[i+1];return a.map((v,j)=>mix(v,b[j],t))}
 const band=(paint,lo,hi,m=2)=>L.add(paint,facing(patch((u,v)=>{const [x,z]=at(u),q=clamp(x,-.6,.06);return [x,mix(lo(q),hi(q),v),z]},n,m),[0,0,1]))
 const lim=x=>line(limeLow,x),pin=x=>line(pinkLow,x),gre=x=>line(greenLow,x)
 band('green',gre,pin);band('pink',pin,lim)
 L.add('green',facing(patch((u,v)=>{const [x,z,nx,nz]=at(u),q=clamp(x,-.6,.06);return [x-nx*out*1.4*v,gre(q),z-nz*out*1.4*v]},n,1),[0,-1,0]))
 // The rim, low at the nose and full height a hand's breadth behind it.
 L.add('lime',facing(patch((u,v)=>{
  const [x,z,nx,nz]=at(u),q=clamp(x,-.6,.06),j=v*rim.length,i=Math.floor(j),low=lim(q),h=front?mix(.86,1,smooth(-x/.35)):line([[-.45,1],[-.22,.86],[-.04,.62],[.09,.4]],x),pts=[[0,low],...rim.map(([a,y])=>[a*mix(.55,1,h),Math.max(low,.795+(y-.795)*h)])]
  const [a,y]=pts[Math.min(i,rim.length)],[b,w]=pts[Math.min(i+1,rim.length)],t=j-i,d=mix(a,b,t)
  return [x-nx*d,mix(y,w,t),z-nz*d]
 },n,rim.length),[0,.6,1]))
 // The rim goes on along the rear and runs out beside the inner seats.
 L.add('lime',facing(patch((u,v)=>{
  const z=mix(wide+out-R1,.545,u),e=1-smooth((u-.72)/.28),j=v*(rim.length-1),i=Math.min(rim.length-2,Math.floor(j)),[a,y]=rim[i],[b,w]=rim[i+1],t=j-i
  return [-.55-R1+mix(a,b,t)*mix(.35,.6,e),mix(.8,mix(y,w,t),mix(.55,1,e)),z]
 },12,rim.length-1),[0,1,0]))
 // The tail's panels.
 const top=a=>a>.545?.8:a>.448?mix(.738,.8,(a-.448)/.097):.738,x=(a,y)=>sweepAt(a,y)
 const panel=(paint,a0,a1,lo,hi,nu,nv,o=0)=>L.add(paint,facing(patch((u,v)=>{const a=mix(a0,a1,u),y=mix(lo(a),hi(a),v);return [x(a,y)-o,y,a]},nu,nv),[-1,.2,0]))
 const outer=wide+out-R1,limeEdge=a=>a<.513?mix(.738,.578,(a-.448)/.065):line(tailLime.slice(1),a),pinkEdge=a=>a<.505?mix(.69,.52,(a-.396)/.109):line(tailPink.slice(1),a),pinkTop=a=>a<.448?mix(.69,.738,(a-.396)/.052):limeEdge(a)
 panel('lime',.448,outer,limeEdge,top,20,4);panel('pink',.396,outer,pinkEdge,pinkTop,22,2)
 const greenEdge=a=>line(tailGreen,a),greenTop=a=>a<.396?line(tailTop,a):pinkEdge(a)
 panel('green',.15,outer,greenEdge,greenTop,30,5)
 // Its inside, dark, and the edge between.
 L.add('tail',facing(patch((u,v)=>{const a=mix(.15,outer,u),y=mix(greenEdge(a)+.004,a<.396?greenTop(a):top(a),v);return [x(a,y)+.022,y,a]},16,3),[1,0,0]))
 L.add('green',facing(patch((u,v)=>{const a=mix(.15,outer,u),y=greenEdge(a);return [x(a,y)+.022*v,y,a]},24,1),[0,-1,0]))
 // Ribs molded into the green, from under the pink down and in, steep
 // outside a crease, flatter inside it.
 for(let i=0;i<22;i++){
  let a=1.2-i*.0335,y=pinkEdge(a)-.006;const pts=[[a,y]]
  if(a<.53)break
  const step=(to,s)=>{for(let q=0;q<60;q++){const b=a-.012,w=y-.012*s;if(b<to||w<greenEdge(Math.max(b,.15))+.004)return;a=b;y=w}}
  step(.9,1.08);if(pts[0][0]!==a)pts.push([a,y]);const was=a;step(.51,.66);if(a!==was)pts.push([a,y])
  if(pts.length<2)continue
  for(let j=0;j<pts.length-1;j++){
   const [p,q]=[pts[j],pts[j+1]],l=Math.hypot(q[0]-p[0],q[1]-p[1]),na=-(q[1]-p[1])/l*.0095,ny=(q[0]-p[0])/l*.0095
   const at=(r,s,h)=>{const b=r[0]+na*s,w=r[1]+ny*s;return [x(b,w)-h,w,b]}
   L.add('green',facing(patch((u,v)=>{const r=[mix(p[0],q[0],u),mix(p[1],q[1],u)],s=v<.4?-1:v>.6?1:0;return at(r,s,s?-.001:.0085)},3,2).toNonIndexed(),[-1,0,0]))
  }
 }
 // The strip along its foot: white, its edges cut, three bolts.
 const strip=side([[-.57,stripY[0]+.006],[-.564,stripY[0]],[.074,stripY[0]],[.08,stripY[0]+.006],[.08,stripY[1]-.004],[-.57,stripY[1]-.004]],.026,wide+.013)
 L.add('white',strip);for(const q of [-.5,-.245,.005]){L.add('steel',rod(.0165,.004,'z',q,.488,wide+.028,18));L.add('iron',rod(.011,.007,'z',q,.488,wide+.0295,14));L.add('hole',rod(.0055,.0075,'z',q,.488,wide+.0302,6))}
 for(const g of L.list)k.list.push(g,mirrored(g))
}

// ---- A row's teal body: a hollow box beam under the seats, its front face
// creased along a line, the deck on top with holes behind the seats.
function body(k,front){
 const prof=[[-.05,.842],[.02,.841],[.052,.832],[.073,.811],[.086,.775],[.1,.655],[.096,.55],[.086,.44],[-.585,.44],[-.598,.47],[-.598,.8],[-.59,.835],[-.57,.842]]
 const ring=(z,b,cut=0)=>prof.map(([x,y])=>[x>0?x-b:Math.max(x,-.598+cut),cut?Math.min(y,x>0?.73:.74):y,z])
 k.add('teal',crisp(loft([ring(-wide,.03,.045),ring(-wide+.008,.012,.02),ring(-wide+.034,.002,.004),ring(-wide+.036,0),ring(0,0),ring(wide-.036,0),ring(wide-.034,.002,.004),ring(wide-.008,.012,.02),ring(wide,.03,.045)]),38))
 for(const z of [-.65,0,.65])k.add('hole',chip(.05,.004,.12,.0019,-.5,.8425,z))
 // Seen from behind, between the tails: ribs across the web, a pale box
 // with its conduits, the round tie bar, the web narrowing to the beam.
 k.add('teal',side([[-.6,.8],[-.6,.5],[-.612,.5],[-.612,.8]],.012,0));for(const z of [-.38,-.13,.13,.38])k.add('teal',box(.025,.28,.012,-.612,.655,z))
 k.add('teal',crisp(loft([[.44,.52],[.4,.16]].map(([y,w])=>[[-.6,y,-w],[-.62,y,-w],[-.62,y,w],[-.6,y,w]]))))
 k.add('white',chip(.034,.056,.058,.006,-.632,.735,0));for(const s of [-1,1]){k.add('steel',rod(.0075,.36,'z',-.628,.735,s*.24,8));k.add('steel',rod(.012,.02,'z',-.628,.735,s*.055,8))}
 k.add('teal',rod(.028,.86,'z',-.735,.592,0,16));for(const s of [-1,1])k.add('teal',rod(.034,.02,'z',-.735,.592,s*.42,16))
 // The silver rod through the uprights' feet, the lever at its end by the
 // outer seat, and the hose down that seat's side.
 k.add('steel',rod(.0085,2.2,'z',-.545,.9,0,10))
 for(const s of [-1,1]){
  for(const i of [0,1,2,3])k.add('steel',rod(.015,.012,'z',-.545,.9,seatZ(i)+s*.071,6))
  const z=s*1.142;k.add('steel',box(.076,.09,.006,-.33,.915,z));for(const x of [-.352,-.31])k.add('bolt',rod(.0075,.012,'z',x,.9,z+s*.005,6))
  k.add('steel',place2(chip(.1,.018,.016,.004,0,0,0),-.36,.958,z+s*.012,.04));k.add('chrome',rod(.014,.03,'z',-.405,.96,z+s*.018,14));k.add('bolt',rod(.009,.022,'z',-.322,.956,z+s*.016,6))
  k.add('rubber',pipe([[-.63,1.4,s*1.052],[-.6,1.3,s*1.056],[-.555,1.18,s*1.06],[-.5,1.09,s*1.068],[-.47,1.0,s*1.07],[-.45,.9,s*1.08],[-.445,.845,s*1.085]],.0055,20,6))
  k.add('steel',rod(.009,.03,'y',-.5,1.09,s*1.068,10))
 }
 // ---- The beam down the middle of the train: under the row, and forward to
 // the car in front, where a pin joins the two; a silver strip bolted along
 // either side of the open stretch.
 const bar=(x0,x1,paint='beam',g=0)=>k.add(paint,crisp(loft([x0,x1].map(x=>[[beam.low-g,-beam.hw+.02],[beam.low+.02,-beam.hw-g],[beam.top-.012,-beam.hw-g],[beam.top+g,-beam.hw+.012],[beam.top+g,beam.hw-.012],[beam.top-.012,beam.hw+g],[beam.low+.02,beam.hw+g],[beam.low-g,beam.hw-.02]].map(([y,z])=>[x,y,z]))),30))
 bar(-.7,.13)
 if(!front){
  bar(.13,.93);bar(.118,.142,'beam',.006)
  for(const s of [-1,1]){k.add('steel',box(.72,.052,.006,.53,.37,s*(beam.hw+.003)));for(const x of [.2,.58,.86])k.add('iron',rod(.009,.008,'z',x,.37,s*(beam.hw+.009),6))
   k.add('steel',box(.78,.004,.03,.53,beam.top+.003,s*(beam.hw-.014)))}
 }
 // The coupling behind: a plate with its hole over the next car's beam.
 k.add('beam',lying([[-.7,-.15],[-.86,-.13],[-.96,-.075],[-.96,.075],[-.86,.13],[-.7,.15]],.03,beam.top+.02));k.add('hole',rod(.036,.004,'y',-.86,beam.top+.0365,0,20));k.add('steel',rod(.026,.03,'y',-.86,beam.top+.025,0,16))
 k.add('iron',box(.2,.14,.12,-.8,.33,0))
 // Bolted along under the beam and just wider than it, the box the brakes and
 // the drive tires press on from both sides: brown steel, rubbed in lines, in
 // three lengths, tapered in at both ends of the train.
 const f1=front?.5:1.128,cuts=front?[-.702,.118,f1]:[-.702,.118,.49,f1]
 for(let i=1;i<cuts.length;i++){const a=cuts[i-1]+.004,b=cuts[i]-.004
  k.add('rubbed',box(b-a,slab.top-slab.low,2*slab.hw,(a+b)/2,(slab.top+slab.low)/2,0))
  for(const s of [-1,1])for(const y of [.224,.19,.166])k.add('line',box(b-a,.006,.0016,(a+b)/2,y,s*slab.hw))
  for(const s of [-1,1])for(const x of [a+.06,b-.06])k.add('bolt',rod(.011,.004,'z',x,.196,s*(slab.hw+.001),6))}
 if(front)for(const s of [-1,1])k.add('rubbed',facing(patch((u,v)=>[f1+.1*u,mix(slab.low,slab.top,v),s*(slab.hw-.06*u)],2,1),[0,0,s]))
 k.add('iron',side([[-.05,.035],[.045,.035],[.05,-.03],[.0,-.18],[.03,-.235],[-.02,-.24],[-.07,-.17]],.03,.02).translate(-.2,.13,0));k.add('steel',rod(.026,.09,'z',-.2,.13,.005,12))
 k.add('iron',box(.16,.06,.12,-.2,.125,0))
 carriers(k)
}
const place2=(g,x,y,z,rz=0)=>g.rotateZ(rz).translate(x,y,z)

// ---- What the wheels hang on, one to a side: a plate outside the two road
// wheels, a block under the body, forks for the guide wheels, down past the
// rail to the up-stops; outside it all the painted plate.
function carriers(k){
 const L=kit(),{load,guide,stop}=wheels,mid=(load.x[0]+load.x[1])/2,z=gauge+.095,outer=gauge+railR+guide.r
 // Its axle beam under the row, and the block it turns on.
 L.add('iron',box(.16,.13,.62,mid,.375,.46));L.add('carrier',chip(.3,.2,.12,.015,mid,.36,.79));L.add('iron',rod(.05,.2,'z',mid,.36,.86,20));L.add('steel',rod(.03,.012,'z',mid,.36,.965,6))
 L.add('carrier',side([...arc(load.x[0],load.y,.085,-pi*.4,pi*.5),[mid+.13,.41],[mid-.13,.41],...arc(load.x[1],load.y,.085,pi*.5,pi*1.4),[mid-.17,railY+.03],[mid+.17,railY+.03]],.022,z))
 for(const x of load.x){L.add('iron',rod(.056,.03,'z',x,load.y,z+.025,20));L.add('bolt',rod(.034,.022,'z',x,load.y,z+.048,6));for(let i=0;i<5;i++){const a=i*1.2566;L.add('bolt',rod(.0075,.01,'z',x+.043*Math.cos(a),load.y+.043*Math.sin(a),z+.042,6))}}
 // Down outside the rail between the guide wheels.
 const wall=[[mid+.17,.06],[mid+.15,-.05],[mid+.1,-.2],[mid-.1,-.2],[mid-.15,-.05],[mid-.17,.06]].map(([x,y])=>[x,y+railY])
 L.add('carrier',side(wall,.03,outer-.005))
 L.add('carrier',crisp(loft([[railY+.09,z-.01],[railY+.05,outer-.01]].map(([y,q])=>[[mid-.17,y,q],[mid+.17,y,q],[mid+.17,y+.03,q+.012],[mid-.17,y+.03,q+.012]]))))
 for(const y of [railY-railR+.043,railY-railR-.043])L.add('carrier',lying([...arc(guide.x[0],outer,.05,-pi/2,pi/2,8),[mid,outer+.05],...arc(guide.x[1],outer,.05,pi/2,pi*1.5,8),[mid,outer-.05]],.016,y))
 for(const x of guide.x)for(const s of [-1,1])L.add('bolt',rod(.022,.02,'y',x,railY-railR+s*.058,outer,6))
 // The yoke under the rail with the up-stops' axles.
 const sy=railY-2*railR-stop.r
 L.add('carrier',crisp(loft([[railY-.17,outer],[railY-.235,z+.03],[sy,gauge+.07]].map(([y,q],i)=>{const w=[.1,.13,.27][i];return [[mid-w,y-.014,q-.012],[mid+w,y-.014,q-.012],[mid+w,y+.014,q+.012],[mid-w,y+.014,q+.012]]}))))
 L.add('carrier',side([...arc(stop.x[0],sy,.045,-pi/2,pi/2),[mid,sy+.06],...arc(stop.x[1],sy,.045,pi/2,pi*1.5)],.02,gauge+.062))
 for(const x of stop.x){L.add('bolt',rod(.024,.016,'z',x,sy,gauge+.08,6));L.add('steel',rod(.018,.1,'z',x,sy,gauge+.01,10))}
 // The painted plate: teal, raked back toward its foot, one green crescent
 // from its lower corner up to the front, bowed a little.
 const low=-.15,high=.195,bow=y=>.992-.6*(y-.02)**2,on=(u,v)=>{const y=mix(low,high-.03*u*v,v),a=line([[0,-.53],[.6,-.475],[1,-.455]],v),b=line([[0,-.28],[1,-.14]],v);return [mix(a,b,u),y]}
 for(const [o,d] of [[.005,1],[-.005,-1]])L.add('teal',facing(patch((u,v)=>{const [x,y]=on(u,v);return [x,y,bow(y)+o]},4,8),[0,0,d]))
 for(const e of [0,1])for(const a of [0,1])L.add('teal',facing(patch((u,v)=>{const [x,y]=a?on(e,u):on(u,e);return [x,y,bow(y)+mix(-.005,.005,v)]},8,1),a?[e?1:-1,0,0]:[0,e?1:-1,0]))
 L.add('green',facing(patch((u,v)=>{const t=u*pi/2,x=mix(.0,.97,1-Math.cos(t)),c=.93*Math.sin(t),w=.34*Math.sin(pi*clamp(.06+.94*u))**.8*(1-.45*u),[a,y]=on(clamp(x+w*.55*(v-.75)),clamp(c-w*(1-v)));return [a,y,bow(y)+.0062]},18,3),[0,0,1]))
 for(const x of [-.43,-.24]){L.add('iron',box(.04,.03,.2,x,.18,.89));L.add('bolt',rod(.012,.008,'z',x,.18,bow(.18)+.009,6))}
 // Its bracket up to the row, and the contact plate the station's fingers touch.
 L.add('carrier',box(.09,.24,.02,-.36,.33,.955));L.add('steel',box(.26,.045,.008,-.225,.412,1.12))
 for(const g of L.list)k.list.push(g,mirrored(g))
}

// ---- What only the front car has: the lime and pink over its front from
// corner to corner, and the nose at the end of the beam with its bumper.
function noseKit(){
 const k=kit(),L=kit()
 // Its front skin stands proud of the teal; how far forward at a height.
 const face=[[-.17,.8435],[-.1,.8455],[-.02,.8475],[.035,.844],[.072,.828],[.094,.797],[.106,.755],[.113,.7],[.118,.655],[.116,.6],[.112,.5]]
 const F=t=>{const j=clamp(t)*(face.length-1),i=Math.min(face.length-2,Math.floor(j));return face[i].map((v,c)=>mix(v,face[i+1][c],j-i))}
 const tAt=y=>{let a=.3,b=1;for(let i=0;i<24;i++){const m=(a+b)/2;if(F(m)[1]>y)a=m;else b=m}return (a+b)/2}
 const point=(z,t)=>{const [x,y]=F(t),e=smooth((z-1.13)/.1);return [x-.045*e,y,z]}
 const lime=z=>line([[0,.79],[.21,.782],[.5,.778],[.85,.768],[1.17,.75]],z)
 const pinkLow=z=>z<.95?line([[.2,.62],[.55,.585],[.95,.505]],z):line([[.95,.505],[1.02,.56],[1.165,.735]],z)
 L.add('lime',facing(patch((u,v)=>point(mix(0,1.2,u),mix(0,tAt(lime(mix(0,1.2,u))),v)),24,9),[.7,.7,0]))
 L.add('pink',facing(patch((u,v)=>{const z=mix(.2,1.165,u);return point(z,mix(tAt(Math.min(pinkLow(z),lime(z)-.002)),tAt(lime(z)),v))},30,5),[1,0,0]))
 // A step down to the teal along the pink's edge, and the crease by its tip.
 L.add('pink',facing(patch((u,v)=>{const z=mix(.2,1.165,u),p=point(z,tAt(Math.min(pinkLow(z),lime(z)-.002)));p[0]-=.02*v;return p},30,1),[0,-1,0]));L.add('pink',facing(patch((u,v)=>{const p=point(.2,mix(tAt(.62),tAt(.782),u));p[0]-=.02*v;return p},4,1),[0,0,-1]))
 L.add('teal',pipe([[.1,.47,1.0],[.107,.56,1.055],[.104,.65,1.12],[.09,.73,1.175]],.009,10,6))
 for(const g of L.list)k.list.push(g,mirrored(g))
 // The nose.
 const arch=(top,w,b,bw)=>{const h=[[top,0],[top-.001,w*.55],[top-.008,w*.85],[top-.035,w],[mix(top,b,.4),mix(w,bw,.32)],[b+.02,bw],[b,bw-.015]];return [...h,...h.slice(1).reverse().map(([y,z])=>[y,-z])]}
 k.add('nose',crisp(loft([[.09,.568,.13,.26,.205],[.2,.574,.131,.26,.203],[.44,.574,.13,.265,.197],[.53,.566,.126,.27,.19],[.57,.545,.118,.285,.178],[.588,.51,.104,.31,.16]].map(([x,...a])=>arch(...a).map(([y,z])=>[x,y,z]))),48))
 for(const [x,z] of [[.2,.045],[.33,-.05],[.46,.04],[.5,-.045]])k.add('hole',rod(.0095,.003,'y',x,.5755,z,12))
 k.add('hole',box(.02,.2,.27,.585,.395,0));k.add('rubber',crisp(loft([[.58,.13,.09],[.605,.135,.095],[.622,.12,.082],[.63,.09,.06]].map(([x,w,h])=>chaikin([[-h,-w],[-h,w],[h,w],[h,-w]],2).map(([y,z])=>[x,.395+y,z]))),40))
 k.add('beam',box(.42,.1,.24,.34,.23,0))
 return k
}
// ---- And only the last: the end of the beam, a green plate with four bolts
// and a round black bumper.
function tailKit(){
 const k=kit();k.add('beam',box(.03,.3,.305,-.975,.355,0));k.add('beam',box(.28,.24,.24,-.84,.345,0))
 for(const y of [.235,.475])for(const z of [-.125,.125]){k.add('steel',rod(.017,.004,'x',-.992,y,z,16));k.add('iron',rod(.0115,.014,'x',-.996,y,z,6))}
 k.add('rubber',rod(.118,.05,'x',-1.012,.355,0,28));k.add('rubber',rod(.118,.016,'x',-1.045,.355,0,28,.1))
 return k
}

// ---- Numbers and labels: the car's number by the rear corner, the train's
// on the nose with the safety label, the warning on the tail panels. The
// small print cannot be read in the pictures; its lines are only drawn.
function decals(canvasTex,train){
 const tex=canvasTex(512,512,(c,w,h)=>{
  c.clearRect(0,0,w,h);c.fillStyle='#f6f6f0';c.textAlign='center';c.textBaseline='middle';c.font='bold 72px Arial'
  for(let i=0;i<8;i++)c.fillText(train+'-'+(i+1),64+128*(i%4),40+80*(i>>2))
  c.font='bold 150px Arial';c.fillText(train,80,250)
  c.fillStyle='#e9d54a';c.fillRect(180,170,320,160);c.fillStyle='#c02a18';c.fillRect(180,170,320,34);c.fillStyle='#f6f0dc';c.font='bold 27px Arial';c.fillText('FOR YOUR SAFETY',340,188);c.fillStyle='#b8381c';for(let i=0;i<5;i++)c.fillRect(196,218+i*21,i%2?250:288,8)
  c.fillStyle='#e8a21c';c.fillRect(12,352,280,148);c.fillStyle='#c02a18';c.fillRect(12,352,280,30);for(let i=0;i<6;i++)c.fillRect(26,394+i*17,i%3?250:210,7)
 })
 const m=new T.MeshPhysicalMaterial({map:tex,transparent:true,alphaTest:.02,roughness:.4,clearcoat:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
 // A patch of the picture on four corners: bottom left, bottom right, top right, top left.
 const quad=(q,[x,y,w,h])=>{const g=new T.BufferGeometry(),u=[[x,y+h],[x+w,y+h],[x+w,y],[x,y]].map(([a,b])=>[a/512,1-b/512]),i=[0,1,2,0,2,3];g.setAttribute('position',new T.Float32BufferAttribute(i.flatMap(k=>q[k]),3));g.setAttribute('uv',new T.Float32BufferAttribute(i.flatMap(k=>u[k]),2));g.computeVertexNormals();return g}
 return {m,car(i){
  const l=[],z=wide+out+.0015
  for(const s of [-1,1]){
   // Seen from outside: left to right is forward on the right side.
   const x0=-.485-.05,x1=-.485+.05;l.push(quad(s>0?[[x0,.772,z],[x1,.772,z],[x1,.834,z],[x0,.834,z]]:[[x1,.772,-z],[x0,.772,-z],[x0,.834,-z],[x1,.834,-z]],[128*(i%4),80*(i>>2),128,80]).translate(0,-.004,0))
   const on=(a,y)=>[sweepAt(a,y)-.002,y,s*a],a0=.7,a1=.9;if(i<CARS-1)l.push(quad(s>0?[on(a0,.665),on(a1,.69),on(a1,.785),on(a0,.785)]:[on(a1,.69),on(a0,.665),on(a0,.785),on(a1,.785)],[12,352,280,148]))
  }
  if(!i)for(const s of [-1,1]){
   const at=(x,y)=>[x,y,s*(mix(.2,.1305,(y-.26)/.28)+.0035)],f=(a,b,y0,y1,r)=>l.push(quad(s>0?[at(a,y0),at(b,y0),at(b,y1),at(a,y1)]:[at(b,y0),at(a,y0),at(a,y1),at(b,y1)],r))
   f(.475,.545,.375,.49,[30,175,100,150]);f(.2,.43,.37,.5,[180,170,320,160])
  }
  return mergeGeometries(l)
 }}
}

export function makeTrains({world,canvasTex}){
 const mat=paintwork(),far=[10,24],cells=[.02,.05]
 const seat=seatKit(),plain=()=>{const k=kit();ends(k);return k}
 const both=plain(),bodyOf=front=>{const k=kit();front?ends(k,true):k.join(both);body(k,front);for(let i=0;i<SEATS;i++)k.join(seat,new T.Matrix4().makeTranslation(0,0,seatZ(i)));return k}
 const front=bodyOf(true);front.join(noseKit())
 const middle=bodyOf(false),last=kit();last.join(middle);last.join(tailKit())
 const geo=[front,middle,last].map(k=>k.build(cells)),bar=restraintKit().build(cells)
 // ---- The belts of a car, one shape in the car's axes, drawn again when one
 // moves or its restraint does. q: 0 lying on the seat, 1 in the buckle.
 const RIB=18,cosR=Math.cos(RAKE),sinR=Math.sin(RAKE),axis=V(1,0,0),curve=new T.CatmullRomCurve3(Array.from({length:5},()=>V()),false,'centripetal'),tmp=V(),tan=V(),spot=V()
 const into=V(0,belt.into[0]-hinge.y,belt.into[1]-hinge.z),lastShut=V(0,belt.shut[2][0]-hinge.y,belt.shut[2][1]-hinge.z)
 const strapM=new T.MeshStandardMaterial({vertexColors:true,roughness:.85,metalness:.05})
 const tongueG=mergeGeometries([box(.05,.01,.03,0,0,0),box(.03,.004,.036,0,0,.03)])
 function makeBelts(car,reach){
  const n=(RIB+1)*4,g=new T.BufferGeometry(),idx=[],col=[]
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(SEATS*n*3),3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(SEATS*n*3),3))
  for(let k=0;k<SEATS;k++)for(let i=0;i<=RIB;i++){for(let j=0;j<4;j++)col.push(.09,.083,.078);if(i<RIB){const a=k*n+i*4;idx.push(a,a+1,a+4,a+1,a+5,a+4,a+2,a+6,a+3,a+3,a+6,a+7)}}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.boundingSphere=reach
  const web=new T.Mesh(g,strapM),tongues=new T.InstancedMesh(tongueG,steelM,SEATS);web.castShadow=true;tongues.boundingSphere=reach;car.add(web,tongues)
  return Array.from({length:SEATS},(_,k)=>({web,tongues,k,from:k*n,key:''}))
 }
 const steelM=new T.MeshStandardMaterial({color:0xaeb3b6,roughness:.35,metalness:.85})
 function poseBelt(b,q,turn,tug){
  const key=q.toFixed(3)+turn.toFixed(4)+tug.toFixed(3);if(b.key===key)return;b.key=key
  const p=curve.points,e=smooth(q),lift=Math.sin(pi*e)
  p[0].set(0,...belt.from)
  const end=tmp.copy(into).applyAxisAngle(axis,turn).add(hinge),near=spot.copy(lastShut).applyAxisAngle(axis,turn).add(hinge)
  p[1].set(0,mix(belt.rest[0][0],belt.shut[0][0],e),mix(belt.rest[0][1],belt.shut[0][1],e));p[2].set(0,mix(belt.rest[1][0],belt.shut[1][0],e),mix(belt.rest[1][1],belt.shut[1][1],e))
  p[3].set(0,...belt.rest[2]).lerp(near,e);p[4].set(0,...belt.rest[3]).lerp(end,e)
  p[2].y+=.02*lift;p[3].y+=.09*lift;p[4].y+=.13*lift;p[2].y+=tug*.012;p[3].y+=tug*.05
  curve.updateArcLengths()
  const P=b.web.geometry.attributes.position,Nn=b.web.geometry.attributes.normal,z0=seatZ(b.k)
  for(let i=0;i<=RIB;i++){
   curve.getPoint(i/RIB,tmp);curve.getTangent(i/RIB,tan)
   const ny=-tan.z,nz=tan.y,l=Math.hypot(ny,nz)||1,oy=ny/l*.0016,oz=nz/l*.0016
   for(let k=0;k<4;k++){const f=k<2?1:-1,j=b.from+i*4+k,y=tmp.y+f*oy-pan.pivot[0],z=tmp.z+f*oz-pan.pivot[1];P.setXYZ(j,seatX+pan.pivot[1]+z*cosR-y*sinR,seatY+pan.pivot[0]+y*cosR+z*sinR,z0-(k%2?belt.half:-belt.half));Nn.setXYZ(j,f*(nz*cosR-ny*sinR)/l,f*(ny*cosR+nz*sinR)/l,0)}
  }
  P.needsUpdate=Nn.needsUpdate=true
  curve.getPoint(1,tmp);curve.getTangent(1,tan)
  b.tongues.setMatrixAt(b.k,seatMatrix(z0).multiply(place(tmp.x,tmp.y,tmp.z,Math.atan2(-tan.y,tan.z))));b.tongues.instanceMatrix.needsUpdate=true
 }
 // ---- The wheels: a tan tread on a grey hub with square holes, one shape.
 const wheelOf=(rimP,hubP)=>{
  const k=kit(),spin=pts=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),28).rotateX(pi/2)
  k.add(rimP,spin([[.8,-.5],[.95,-.5],[1,-.38],[1,.38],[.95,.5],[.8,.5]]));k.add(hubP,spin([[.001,-.34],[.3,-.34],[.34,-.2],[.72,-.2],[.78,-.47],[.8,-.47],[.8,.47],[.78,.47],[.72,.2],[.34,.2],[.3,.34],[.001,.34]]))
  for(let i=0;i<4;i++){const a=i*pi/2;for(const s of [-1,1])k.add('hole',box(.2,.2,.01,0,0,0),new T.Matrix4().makeRotationZ(a).multiply(new T.Matrix4().makeTranslation(.53,0,s*.2)))}
  for(let i=0;i<6;i++){const a=i*pi/3+.3;for(const s of [-1,1])k.add('bolt',box(.05,.05,.06,.24*Math.cos(a),.24*Math.sin(a),s*.36))}
  return k.build([.2,.5])
 }
 const wheelG=wheelOf('tread','iron'),stopG=wheelOf('iron','steel')
 const local=[];for(let k=0;k<CARS;k++)for(const s of [-1,1])for(const e of [0,1]){
  const {load,guide,stop}=wheels
  local.push({k,r:load.r,dir:-1,m:new T.Matrix4().makeTranslation(load.x[e],load.y,s*gauge),scale:V(load.r,load.r,load.w)})
  local.push({k,r:stop.r,dir:1,bright:true,m:new T.Matrix4().makeTranslation(stop.x[e],railY-2*railR-stop.r,s*gauge),scale:V(stop.r,stop.r,stop.w)})
  local.push({k,r:guide.r,dir:s,m:new T.Matrix4().makeRotationX(-pi/2).setPosition(guide.x[e],railY-railR,s*(gauge+railR+guide.r)),scale:V(guide.r,guide.r,guide.w)})
 }
 const c0=V(),turned=new T.Matrix4(),size=new T.Matrix4(),res=new T.Matrix4()
 function gear(){
  const sets=[[wheelG,local.filter(l=>!l.bright)],[stopG,local.filter(l=>l.bright)]].map(([g,l])=>{const o=levelled(new T.InstancedMesh(g,mat,l.length),[16,34]);o.castShadow=o.receiveShadow=true;o.boundingSphere=new T.Sphere(V(),9);world.add(o);return [o,l]});let was=null
  return {wheels:sets.map(q=>q[0]),update(cars,s){
   const e=cars.map(c=>c.car.matrix.elements),key=e.reduce((a,m)=>a+m[12]*3+m[13]*7+m[14]*11,s);if(key===was)return;was=key
   c0.setFromMatrixPosition(cars[4].car.matrix)
   for(const [o,list] of sets){
    list.forEach((l,i)=>{turned.makeRotationZ(l.dir*s/l.r);size.makeScale(l.scale.x,l.scale.y,l.scale.z);res.copy(cars[l.k].car.matrix).multiply(l.m).multiply(turned).multiply(size);res.elements[12]-=c0.x;res.elements[13]-=c0.y;res.elements[14]-=c0.z;o.setMatrixAt(i,res)})
    o.instanceMatrix.needsUpdate=true;o.position.copy(c0)
   }
  }}
 }
 const shut=new T.Matrix4()
 return [0,1].map(ti=>{
  const cars=[],signs=decals(canvasTex,ti+1)
  for(let r=0;r<CARS;r++){
   const car=new T.Group();car.matrixAutoUpdate=false;world.add(car)
   const o=levelled(new T.Mesh(geo[!r?0:r===CARS-1?2:1],mat),far);o.castShadow=o.receiveShadow=true;car.add(o)
   const d=new T.Mesh(signs.car(r),signs.m);d.receiveShadow=true;d.userData.noAO=true;car.add(d)
   const reach=new T.Sphere(V(-.3,1.35,0),1.75),bars=levelled(new T.InstancedMesh(bar,mat,SEATS),far);bars.castShadow=bars.receiveShadow=true;bars.boundingSphere=reach;car.add(bars)
   const belts=makeBelts(car,reach),seats=[]
   for(let i=0;i<SEATS;i++){
    const seat=new T.Group(),M=seatMatrix(seatZ(i));M.decompose(seat.position,seat.quaternion,seat.scale);car.add(seat);let was=null
    seats.push({seat,pose(turn,x){
     if(turn!==was){was=turn;bars.setMatrixAt(i,shut.copy(M).multiply(place(hinge.x,hinge.y,hinge.z,turn)));bars.instanceMatrix.needsUpdate=true}
     poseBelt(belts[i],x.belt??(x.buckled?1:0),turn,x.tug||0)
    }})
   }
   cars.push({car,seats,parts:{body:o,bars,signs:d}})
  }
  cars.gear=gear()
  return cars
 })
}
