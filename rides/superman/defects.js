// What maintenance looks at on Superman, what can be wrong with it and how it is
// put right by hand. Data and geometry only, DOM-free; the work itself is
// upkeep.js.
//
// A point is one line of the morning sheet: a place with several items to look
// at or measure, each with its limit. A kind is one thing that can be wrong with
// an item: what the check shows then, which fault it ends in if nobody does
// anything about it, and the steps of the repair. Most kinds are those of any
// coaster (engine/issues.js); what only a flying coaster has is here: the
// harnesses with their foot flaps, the pins that hold tilted seats, the machine
// beside the train that tilts them, the floor that drops, the queue gates and
// the reader that talks to the train.
//
// Limits, torques, part names and which of these the real ride has ever had are
// estimates (REALISM.md). So is how people get to the parts: everything on the
// spine hangs three to four meters over the walkways, as the trains fly under
// the rails, so it is worked on from a platform ladder; and in the shed there is
// a raised walkway between the two storage tracks for the wheels, and the floor
// under the flying seats for the harnesses.
import {CARS,SEATS,P,RAIL,at,frame,spineUp,sensors,clamps,tyreSets,L,wrap,rowX,rowOffset,seatZ,joints,lanes,shed as hall,xferFrame,chainEnd,carS,walks,ground} from './track.js'
import {liftPlace,underTrack,rearY,driveAt,driveHead} from './footway.js'
import {station,beforeRow} from './platform.js'
import {columns,liftLegs} from './outside.js'
import {deepIn} from './fences.js'
import {shop} from './shed.js'
export {shop,stairY,yardY} from './shed.js'
import {cabinetSpot,lookSpot,room,here} from './power.js'
import {I,K,point,H,T,Q,X,Y,partStep,storesOf,suspectsOf,off,back} from '../../engine/repair.js'
import {commonIssues,stock} from '../../engine/issues.js'

const V=(x,y,z)=>({x,y,z})
// ---- Items. A place on the track: h over the rails' middle, lat to a rider's
// right, d ahead.
export const onTrack=(s,h=0,lat=0,d=0)=>{const {p,t,u}=frame(wrap(s+d)),n=Math.hypot(t[0],t[2])||1;return {x:p[0]+u[0]*h-t[2]/n*lat,y:p[1]+u[1]*h,z:p[2]+u[2]*h+t[0]/n*lat}}
const hung=(s,h,lat,d=0)=>({at:onTrack(s,h,lat,d),s:wrap(s+d),lat})
// The same for what sits on the spine or hangs from it, wherever that is.
const spun=(s,h,lat,d=0)=>hung(s,h+spineUp(wrap(s)),lat,d)
// On the lift's drive, in its own frame (footway.js).
const drive=(u,y,v)=>({at:driveAt(u,v,y),u})
const sw=ids=>sensors.filter(q=>ids.includes(q.id)).map(q=>I('sw:'+q.id,'Switch '+q.id,'sensor','feeler','A and B: gap [5-8] mm, plugs dry and tight','4 to 10 mm, bracket and plug tight',{part:q.id,...hung(q.s,-.03,Math.sign(q.z)*.41),t:.8}))
const br=set=>clamps.filter(b=>set.some(p=>b.id.startsWith(p))).map(b=>I('br:'+b.id,'Brake '+b.id,'brake','caliper','lining [9-12] mm, closes and opens','at least 5 mm, closes and opens fully',{part:b.id,...hung(b.s,-.02,.12),t:.7}))
const ti=(...ids)=>tyreSets.filter(q=>ids.includes(q.id)).map(q=>I('ti:'+q.id,'Drive tires '+q.id,'tire','pressure','[88-96] psi, tread [7-9] mm','85 to 100 psi, tread at least 3 mm',{part:q.id,...hung(q.s,-.02,.3),t:.9}))
// In the electrical room: a part behind a cabinet's door, by its place on the
// plan of power.js (x along the row, y, how far it stands out from the plate),
// and one on the compressor (engine/powerroom.js).
const cab=(x,y,out=.09)=>V(here.x+x,y,here.z+3.49+out),pump=(x,y,z)=>V(here.x+2.3+x,room.floor+y,here.z+5.45+z)
const cabinetOf={plc:'plc',liftCab:'lift',tireCab:'tires',samCab:'sam',mainCab:'main'}
// The cabinet whose door has to stand open for an item, or null.
export const doorOf=(p,item)=>cabinetOf[p.id]??(item?.id==='thermal'?'air':null)
// The air units of the two brakes, on the side k of their spine (trackwork.js).
const air=(id,s,k)=>[I('hose'+id,'Air hoses','hose','spray','no bubbles at the fittings','no leaks',{...hung(s,.17,.42,.42),up:0}),I('valve'+id,'Valve box','valve','hands','every spool snaps over','every spool snaps over',spun(s,.52,k*.5,.2)),I('bowl'+id,'Air filter','bowl','light','bowl dry','no water in the bowl',spun(s,.86,k*.3,-.45))]
// ---- Station: the machine that tilts the seats (sam.js), the floor, the reader
// at the front end that talks to the train's lamp.
export const reader={x:11.18,y:P+1.62,z:-2.2}
const post=.47,pinY=RAIL+1.355,samX=r=>rowX(r)+post,edge=station.edge
export const gauge={x:0,y:0,z:0,...onTrack(chainEnd+4.6,1.5,-1.75)}
// The frame at the middle of the lift; the columns next to the pretzel's low point.
const near=(x,z)=>columns.filter(c=>c.top[1]-c.foot[1]>3).sort((a,b)=>Math.hypot(a.foot[0]-x,a.foot[2]-z)-Math.hypot(b.foot[0]-x,b.foot[2]-z)).slice(0,2)
const lead=liftLegs.reduce((a,b)=>Math.abs(b.s-112)<Math.abs(a.s-112)?b:a),low={legs:near(-72,34)}
// A leg h over the ground, and the ground beside it.
const leg=(q,i,h)=>{const {top:[x,y,z],foot:[a,g,b]}=q.legs[i],k=Math.min(1,h/Math.max(1,y-g));return V(a+(x-a)*k,g+h,b+(z-b)*k)}
const beneath=(q,i,dx,dz)=>{const [a,,b]=q.legs[i].foot;return V(a+dx,ground(a+dx,b+dz),b+dz)}
const rails=(id,q,k)=>[I('splice'+id,'Splice bolts','splice','light','every paint mark in line','every paint mark in line',{at:leg(q,0,2.3),t:2.2}),I('weld'+id,'Welds','weld','light','paint whole at every weld','no rust lines, no cracks',{at:leg(q,k,1.7),t:2.2}),
 I('foot'+id,'Column feet','foot','light','nuts tight, no cracks in the grout','nuts tight, grout whole',{at:leg(q,0,.3),t:1.8}),I('under'+id,'Under the track','under','light','nothing lies there','nothing on the ground or in the rail',{at:beneath(q,0,1.2,1.3),t:1.8})]

const liftStand=(s,lat=-2.4)=>{const q=liftPlace(s,lat);return {x:q.x,y:q.y,z:q.z}}
const face=(q,to)=>({...q,heading:Math.atan2(to.x-q.x,to.z-q.z)||0})
const under=(s,lat,y)=>{const q=underTrack(s,lat);return {x:q.x,y:y??frame(wrap(s)).p[1]+walks.brake.y,z:q.z}}
const wayUp=s=>{const {t}=frame(s);return Math.atan2(t[0],t[2])}
export const zones={
 drive:{name:'Lift drive',stand:{...driveAt(-.35,1.24),heading:driveHead+Math.PI}},foot:{name:'Foot of the lift',stand:{...under(84.4,1,walks.turn.y),heading:wayUp(84)}},lift:{name:'Lift stairs',stand:{...liftStand(112,-2.4),heading:wayUp(112)}},top:{name:'Top of the lift',stand:{...liftStand(chainEnd-.4,-2.35),heading:wayUp(chainEnd)}},
 svc:{name:'Service brake',stand:{...under(806.4,-1.2),heading:wayUp(806)+Math.PI}},brakes:{name:'Safety brake',stand:{...under(17,1.1),heading:-Math.PI/2}},transfer:{name:'Transfer track',stand:{x:-14.2,y:walks.transfer.y,z:1.25,heading:-Math.PI/2}},
 station:{name:'Station',stand:{x:-4.6,y:P,z:2.3,heading:Math.PI}},room:{name:'Electrical room',stand:{...cabinetSpot('plc'),heading:Math.PI}},ground:{name:'Under the lift',stand:face(beneath(lead,0,1.9,-.6),leg(lead,0,1))},
 pit:{name:'Pretzel loop, from below',stand:face(beneath(low,0,-1.5,-1.4),leg(low,0,1))},
 bay:{name:'Storage shed, floor',stand:{x:-32.75,y:shop.floor,z:shop.up.z,heading:-Math.PI/2}},deck:{name:'Storage shed, walkway',stand:{x:-35.8,y:shop.deck,z:shop.deckZ,heading:-Math.PI/2}},
 stores:{name:'Spare parts',stand:{...shop.stores,heading:Math.PI}},booth:{name:'Booth',stand:{x:9.75,y:P,z:-4.35,heading:.5}}
}
// Out where trains run: only behind one's own lock.
export const restricted=new Set(['foot','drive','lift','top','svc','brakes','transfer','pit'])
const mid=(xferFrame.x0+xferFrame.x1)/2,xt=xferFrame.top,box=station.panels.backLoad
const fixed=[
 point('motor','drive','Lift motor and gearbox',[
  I('fan','Cooling fan and grille','fan','light','grille clear, fan turns freely','clear, turns freely',drive(1.14,.36,.95)),
  I('mbrake','Motor brake','mbrake','feeler','air gap [0.4-0.6:1] mm','0.3 to 0.8 mm',drive(.33,.3,.98)),
  I('coupling','Coupling','coupling','light','insert even, play [0.6-1.2:1] mm','play under 2 mm',drive(.42,.4,.92)),
  I('terminals','Motor terminals','terminals','meter','three windings, [1.12-1.16:2] ohm each','equal within 5 percent',drive(.72,.64,.95)),
  I('oil','Gearbox oil','oil','light','glass [55-75] percent full, housing dry','40 to 80 percent, no leak',drive(-.86,.66,.36)),
  I('oline','Oil line and pump','oline','pressure','[24-32] psi, fittings dry','at least 15 psi, no leak',drive(-1.1,.8,.2))]),
 point('chain','foot','Lift chain at its foot',[
  I('takeup','Take-up','takeup','ruler','take-up at [110-150] mm','80 to 180 mm',spun(87.3,.3,-.34)),I('tswitch','Take-up switch','tswitch','meter','opens at both ends of the travel','opens at both ends',spun(86.9,.34,-.36)),
  I('links','Links and pins','links','light','no cracks, every pin tight','no cracks, no loose pins',{...spun(87.5,.12,-.12),t:2}),I('lube','Chain oiler','lube','hands','oil film on the rollers, tank half full','film on every roller, tank not empty',spun(87.8,.34,-.4))]),
 point('feed','foot','Feeder tires at the lift',[...ti('FM1','FM2','FM3'),...sw(['PX10'])]),
 point('lift','lift','Lift: rack, switches and stairs',[
  I('rack1','Anti-rollback rack, lower half','rack','light','teeth clean, bolts on their marks','no loose bolts, no broken teeth',{...spun(103,.1,-.25),t:1.8}),I('rack2','Anti-rollback rack, upper half','rack','light','teeth clean, bolts on their marks','no loose bolts, no broken teeth',{...spun(131,.1,-.25),t:1.8}),...sw(['PX11','PX12']),
  I('treads','Treads','treads','hands','every clip tight','nothing moves underfoot',{at:{...liftStand(118),y:liftStand(118).y+.02},s:118}),I('handrail','Handrail','handrail','hands','posts tight','no play at the posts',{at:{...liftStand(124,-2.95),y:liftStand(124).y+1},s:124,lat:-2.95})]),
 point('top','top','Top of the lift',[
  I('tbear','Top sprocket bearings','tbear','thermo','warm by [4-9] degrees F over the steel','under 25 degrees F over the steel',spun(chainEnd,.45,-.4)),I('guide','Chain guide','guide','caliper','plastic [11-14] mm thick','at least 6 mm',spun(chainEnd-2.2,.15,-.25)),
  I('wind','Wind gauge','wind','hands','cups turn freely, plug dry','turns freely, plug dry',{at:gauge,s:chainEnd+4.6,lat:-1.75}),...sw(['PX13'])]),
 point('svc','svc','Service brake',[...br(['SV']),...sw(['PX14','PX15','PX16']),...air('S',801,-1)]),
 point('final','brakes','Safety brake',[...br(['SF']),...sw(['PX1','PX2']),...ti('DT1'),...air('F',9.4,1)]),
 point('table','transfer','Transfer track',[
  I('pin','Lock pins','pin','hands','slide home, greased','slide home without a hitch',{at:V(joints[1],pinY,.05)}),I('pswitch','Lock pin switch','pswitch','meter','makes with the pin home','makes with the pin home, screws tight',{at:V(joints[1]+.4,pinY,.2)}),
  I('runway','Runway beams','runway','light','clear from end to end','nothing on the beams',{at:V(xferFrame.x1-.2,xt-.85,-1.6),still:true}),I('twheel','Trolley wheels','twheel','light','round, all of them turn','no flats, no wobble',{at:V(xferFrame.x1,xt-.8,.8)}),I('tchain','Drive chain','tchain','ruler','slack [8-14] mm','5 to 20 mm',{at:V(mid+.5,xt-.95,.24)}),
  ...ti('DT2','DT3','DT4'),...sw(['PX3','PX4','PX5'])]),
 point('track','station','Station track',[...ti('DT5','DT6','DT7'),...sw(['PX6','PX7','PX8','PX9'])]),
 point('sam','station','Chassis drive (SAM)',[
  ...[0,4].map((r,i)=>I('sguide'+i,'Guides, '+(i?'rear':'front')+' beam','sguide','hands','slide free, greased','greased, no play',{at:V(samX(r+1),7.3,1.53)})),...[2,6].map((r,i)=>I('slink'+i,'Crank and link, '+(i?'rear':'front')+' beam','slink','light','pins in, clips on','every pin clipped, no wear',{at:V(samX(r),8.05,1.6)})),
  I('scyl','Lift cylinder','scyl','light','rod dry and bright','no oil on the rod',{at:V(samX(3),8.3,.7)}),I('schan','Channels the rollers run in','schan','hands','clean, no dents','nothing lies in them, joints flush',{at:V(samX(5)+.7,6.7,1.62)}),
  I('sprox','Beam down switches','sprox','feeler','gap [4-6] mm','3 to 8 mm, bracket tight',{at:V(samX(7)-.1,7.46,1.48)})]),
 point('floor','station','Floor',[
  I('fprox','Floor switches','fprox','light','clean, lamp answers to steel','clean, lamp on with steel in front',{at:V(9.6,P-.14,edge-.03)}),I('fhinge','Joints between the plates','fhinge','hands','nothing between them, no lip','nothing jammed, no lip over 3 mm',{at:V(1.25,P,edge-.32)}),
  I('fdrive','Floor cylinder','fdrive','light','rod dry, pins clipped','no oil, every pin clipped',{at:V(3.7,P-.34,edge-.2)})]),
 point('gates','station','Queue gates',Array.from({length:CARS},(_,r)=>I('gate'+(r+1),'Queue gate '+(r+1),'gate','hands','swings free, shuts, switch makes','shuts by itself, switch makes',{part:'G'+(r+1),row:r,at:V(station.gate(r)+.32,P+.9,station.gateZ),t:.6}))),
 point('platform','station','Platform',[
  I('reader','Reader for the train','reader','light','lens clean, in line','clean, dry, in line with the lamp on the train',{at:reader}),I('estopBox','E-stop, rear load box','estopBox','meter','both contacts open together','both contacts open together',{at:V(box.at.x+.03,P+box.y+.06,box.at.z-.04)}),I('lampBox','ENABLE lamp, front unload box','lampBox','light','lights','lights',{at:V(box.at.x,P+box.y-.1,box.at.z+.12)}),
  I('planks','Deck and edges','planks','light','no loose screws','no edge to trip on',{at:V(-6,P,2.2)}),I('roof','Under the roof','roof','light','lamps on, nothing nesting','no nests, all lamps lit',{at:V(-7.6,P+3.4,2.7)})]),
 point('comp','room','Air compressor',[
  I('belt','Drive belt','belt','ruler','gives [9-13] mm','8 to 15 mm at a thumb\'s push',{at:pump(-.02,.78,-.18)}),I('drain','Tank drain','drain','hands','a spoon of water','no water left in the tank',{at:pump(0,.11,-.24)}),I('intake','Intake filter','intake','light','clean','light shines through',{at:pump(.04,1.09,-.04)}),
  I('thermal','Motor thermal relay','thermal','meter','set at [18-19] A, not tripped','18 to 20 A',{at:cab(1.214,1.24)}),I('pset','Pressure switch','pset','pressure','on at [112-114] psi, off at [122-124]','on at 110 to 115, off at 120 to 126 psi',{at:pump(.6,.73,-.05)}),I('relief','Relief valve','relief','hands','tight, lifts by hand','tight, lifts by hand',{at:pump(-.58,.68,-.02)}),I('coil','Compressor oil','coil','light','glass half full, clear','between the marks, clear',{at:pump(.24,.7,-.1)})]),
 point('plc','room','Ride control cabinet',[
  I('fuse24','24 V fuses','fuse24','meter','all eight pass','every fuse under 1 ohm',{at:cab(4.55,1.76)}),I('net24','Network plugs','netplug','hands','every plug clicks','no plug moves',{at:cab(5.09,1.53)}),I('cards','Input cards','cards','light','no red lamp on a card','no fault lamps',{at:cab(4.83,1.54,.14)}),
  I('eterm','E-stop terminals','eterm','hands','every screw tight','no wire moves',{at:cab(4.6,1.01)}),I('pfan','Cabinet fan and filter','pfan','light','filter clean, fan turns','clean, turns freely',{at:cab(4.214,1.79,.54)}),I('batt','Backup battery','batt','meter','[3.55-3.65:2] V','at least 3.4 V',{at:cab(4.59,1.55,.14)})]),
 point('liftCab','room','Lift drive cabinet',[
  I('lfuse','Line fuses','lfuse','meter','all three pass','every fuse under 1 ohm',{at:cab(4.106,1.66)}),I('lcont','Main contactor','lcont','light','silver bright, moves freely','no burns, moves freely',{at:cab(4.106,1.36,.12)}),I('lterm','Power terminals','lterm','torque','[33-37] in-lb','at least 30 in-lb',{at:cab(4.1,.62)}),I('lfan','Drive cooling fan','lfan','light','clean, turns freely','clean, turns freely',{at:cab(3.649,.93,.31)})]),
 point('tireCab','room','Tire drives cabinet',[
  I('brk','Motor breakers','brk','light','all of them on','none tripped',{at:cab(2.72,1.67)}),I('tcont','Tire contactors','tcont','light','silver bright, moves freely','no burns, moves freely',{at:cab(3.02,1.66)})]),
 point('samCab','room','Chassis and floor cabinet',[
  I('sbrk','Motor breakers','sbrk','light','all of them on','none tripped',{at:cab(1.78,1.67)}),I('scont','Pump contactors','scont','light','silver bright, moves freely','no burns, moves freely',{at:cab(2.08,1.66)})]),
 point('mainCab','room','Main disconnect',[
  I('surge','Surge protector','surge','light','three green flags','three green flags',{at:cab(6.246,.74)}),I('joint','Cable lugs','joint','thermo','[3-8] degrees F over the bus bar','under 20 degrees F over the bus bar',{at:cab(6.266,1.02)})]),
 point('rail','ground','Lift track and columns from the ground',rails('',lead,Math.min(1,lead.legs.length-1))),
 point('loop','pit','Pretzel loop from below',rails('L',low,Math.min(1,low.legs.length-1)))
]
export const seatName=k=>'row '+(Math.floor(k/SEATS)+1)+' seat '+(k%SEATS+1)
const perCar=(what,make)=>Array.from({length:CARS},(_,k)=>({...make(k),id:what+':'+k,car:k}))
const trainPoints=n=>[
 point('t'+n+'w','deck','Train '+(n+1)+': wheels',perCar('w',k=>I('','Car '+(k+1),'wheel','spin','spins [9-14] s, quiet','at least 6 s, no noise, bolts on their marks',{t:1.1})),{train:n}),
 point('t'+n+'c','deck','Train '+(n+1)+': chassis pins',perCar('c',k=>I('','Row '+(k+1),'cpin','feeler','pins home, switch gap [3-5] mm','pins home, 2 to 7 mm, valve dry',{t:.9})),{train:n}),
 point('t'+n+'b','bay','Train '+(n+1)+': harnesses and flaps',Array.from({length:CARS*SEATS},(_,k)=>I('b:'+k,'Row '+(Math.floor(k/SEATS)+1)+' seat '+(k%SEATS+1),'harness','bar','latches at every notch, locks, flaps hold','holds at every notch, locks, flaps stay shut',{car:k,t:.72})),{train:n}),
 point('t'+n+'g','deck','Train '+(n+1)+': beam and car bodies',[
  I('dog','Chain dog','dog','caliper','edge sharp, springs back','no rounded edge, springs back',{eye:.95,car:2}),I('anti','Anti-rollback dogs','anti','hands','drop by themselves with a clack','drop by themselves',{eye:.95,car:3}),I('fin','Brake fins','fin','ruler','straight within [1-2] mm','within 3 mm',{eye:1.8,car:4}),
  I('hitch','Couplings and safety cables','hitch','light','pins locked, cables whole','no play, no broken strands',{eye:.95,car:5}),I('nose','Nose shell','nose','hands','every screw tight','nothing loose',{car:0}),I('flag','Switch flag','flag','ruler','[24-26] mm over the car','23 to 27 mm',{eye:.95,car:6}),
  I('axle','Wheel carriers','axle','light','paint whole','no rust line, no crack',{car:7,t:2}),I('paint','Seat shells and lettering','paint','light','clean, no sharp edges','no sharp edges',{car:1})],{train:n})
]
export const points=[...fixed,...[0,1].flatMap(trainPoints)]
export const pointById=Object.fromEntries(points.map(p=>[p.id,p]))

// ---- Where an item is now: a train's goes with it. From its car's middle at
// the rails: ahead, up, and out toward whoever looks. Harness and flaps swing
// with the seats, sitting and flying (seat.js).
export const onCar={wheel:[-1.03,.24,.76],cpin:[-.3,-.46,1.3],dog:[-1.9,-.16,.15],anti:[-1.72,-.16,.15],fin:[-1.5,.02,.03],hitch:[-2.57,-.2,.17],nose:[.18,-.22,.3],flag:[-1.75,-.15,.36],axle:[-.8,-.12,.86],paint:[-.68,-.72,1.42]}
export const wheelSpot={wUp:[-1.03,-.24,.76],wGuide:[-1,0,.96],wSide:[-.6,0,.96],wBolt:[-.56,.24,.8]}
export const lap={sit:[.43,-1.41],fly:[-1,-1.38]},flap={sit:[.55,-1.86],fly:[-1.44,-1.5]}
export const flapKinds=new Set(['flLever','flProx','flPad'])
// A car's middle at the rails, whether it stands on the ride, on the transfer
// track or in the shed.
export function carPlace(s,t,r){
 const q=s.besides?.(t);if(q)return {x:q.x+rowOffset(r),y:RAIL,z:q.z,lane:lanes.indexOf(q.z),dir:1}
 const c=at(carS(t.s)[r]);return {x:c.x,y:c.y,z:c.z??0,lane:-1,dir:c.t[0]<0?-1:1}
}
const inShed=(s,n)=>s.trains[n].phase==='storage'
export function placeOf(s,p,item,kind=null){
 if(p.train==null){
  const moves=p.zone==='transfer'&&s.table.z&&!item.still&&!(item.part&&!sensors.some(q=>q.id===item.part&&q.table)&&!tyreSets.some(q=>q.id===item.part&&q.table))
  return moves?{...item.at,z:item.at.z+s.table.z}:item.at
 }
 const t=s.trains[p.train]
 if(item.type==='harness'){const r=Math.floor(item.car/SEATS),c=carPlace(s,t,r),u=t.tilt??0,[a,b]=(o=>[o.sit[0]+(o.fly[0]-o.sit[0])*u,o.sit[1]+(o.fly[1]-o.sit[1])*u])(flapKinds.has(kind)?flap:lap);return {x:c.x+a,y:c.y+b,z:c.z+seatZ(item.car%SEATS)}}
 const c=carPlace(s,t,item.car),[x,y,z]=(item.type==='wheel'&&kind?wheelSpot[kind]??onCar.wheel:onCar[item.type])??[0,0,.4],k=c.lane===0?-1:1
 return {x:c.x+x,y:c.y+y,z:c.z+k*z}
}
// How high the eyes are over the floor for it: on a platform ladder for what
// hangs from the spine, down on a knee for what is low.
export const reachH=2.12
// eye: what hangs under the rails is looked at from below them, or over them.
export const eyesFor=(item,place,floor)=>{const h=place.y-floor;return item.eye?item.eye:h>reachH?h-(item.up??.36):Math.max(.62,Math.min(1.66,h+(item.type==='harness'?.02:.34)))}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// The floor where somebody stands to work on it.
export function standAt(s,p,item){
 const q=placeOf(s,p,item)
 if(p.train!=null){
  if(item.type==='harness'){
   const i=item.car%SEATS
   if(inShed(s,p.train)){const z=q.z>-6.7?i<2?shop.aisles.mid[0]:shop.aisles.plus:i<2?shop.aisles.minus:shop.aisles.mid[1];return {x:q.x-.12,y:shop.floor,z,heading:z>q.z?Math.PI:0}}
   return {x:rowX(Math.floor(item.car/SEATS))+beforeRow,y:P,z:seatZ(i),heading:-Math.PI/2}
  }
  // Its pins and valves can be got at from the platform as well.
  if(!inShed(s,p.train))return {x:clamp(q.x,-8.4,10.2),y:P,z:1.98,heading:Math.PI}
  // The nose sticks out past the walkway: from the floor in front of it.
  if(item.type==='nose')return {x:shop.front+.12,y:shop.floor,z:q.z,heading:-Math.PI/2}
  const z=shop.deckZ+(q.z>shop.deckZ?1:-1)*.42;return {x:clamp(q.x,shop.walk.x1+.2,shop.walk.x0-.1),y:shop.deck,z,heading:q.z>z?0:Math.PI}
 }
 // The chain's foot lies over the drive's platform: from between the rails.
 if(p.zone==='foot'){const S=Math.min(item.s-.5,86.6),l=p.id==='chain'?.45:1.15;return face(under(S,item.lat>0?l:-l,walks.turn.y),q)}
 if(p.zone==='lift')return face(liftStand(Math.max(89.6,item.s),item.lat==null?-2.4:-2),q)
 if(p.zone==='drive')return face(driveAt(clamp(item.u-.12,-1.2,1.5),1.4),q)
 if(p.zone==='top')return face(liftStand(Math.min(item.s,157.8),-2),q)
 if(p.zone==='svc')return face(under(clamp(item.s,781.2,816.6),item.lat>0?1.2:-1.2),q)
 if(p.zone==='brakes'){const w=under(clamp(item.s>400?item.s-L:item.s,-4.2,23.2),1.15);return face({...w,y:rearY(w.x)},q)}
 if(p.zone==='transfer'){const x=clamp(q.x,-30.6,-9.7);return face({x,y:rearY(x),z:clamp(q.z+(item.at.z>0?1.1:-1.1),-1.9,1.9)},q)}
 if(p.id==='track')return face({x:clamp(q.x,-8.7,10.9),y:P,z:item.lat<0?q.x>8.9?-1.86:-2.02:2.02},q)
 if(p.id==='sam')return face({x:clamp(q.x,-8.1,10.4),y:P,z:2.42},q)
 if(p.id==='floor')return face({x:q.x,y:P,z:2.2},q)
 if(p.id==='gates')return face({x:q.x-.3,y:P,z:2.55},q)
 if(p.id==='platform')return face({reader:V(10.45,P,-1.86),planks:V(-6,P,2.75),roof:V(-7.6,P,2.2)}[item.id]??V(box.spot.x,P,box.spot.z),q)
 if(p.zone==='room'){const c=doorOf(p,item);return c?{...lookSpot(c),heading:Math.PI}:{x:clamp(q.x,room.x0+.4,room.x1-.45),y:room.floor,z:here.z+4.75,heading:0}}
 if(p.zone==='ground'||p.zone==='pit'){
  // Beside it where nothing stands, nearest to where one comes from.
  const c=zones[p.zone].stand,a=Math.atan2(c.z-q.z,c.x-q.x)
  for(const r of [1.05,1.4])for(const b of [0,.4,-.4,.8,-.8,1.2,-1.2,1.7,-1.7,2.3,-2.3,3.1]){const x=q.x+Math.cos(a+b)*r,z=q.z+Math.sin(a+b)*r;if(deepIn(x,z,.24)<=0)return face({x,y:ground(x,z),z},q)}
 }
 return {...zones[p.zone].stand}
}

// ---- Spare parts, by their bin in the store room under the shed.
export const parts={
 ...stock,
 lpin:'Latch pin, harness',lspring:'Latch spring, harness',hstrut:'Gas strut, harness',vest:'Vest strap with pad',harnsw:'Harness switch',flspring:'Lever spring, foot flap',flpad:'Foot flap pad',cpinp:'Chassis pin with bushing',rvalve:'Release valve, one row',rlens:'Reader lens cover',samseal:'Cylinder seal, chassis drive',cclip:'Clevis pin and clip',oline:'Oil line, lift gearbox'
}
export const {partIds,binOf}=storesOf(parts)
const N=partStep(parts)

// ---- What can be wrong. What any coaster has, under this ride's faults; a
// torn net, a brake that jams shut and the release contacts don't exist here.
const common=commonIssues({psi:118,parts,as:{blockBrake:'clamp',brakeJam:'clampAir',drive:'lift',driveTemp:'motorTemp',driveComm:'liftComm',table:'pin'},without:['netTorn','brSeized','shoeWorn','feedLoose','cfuseBlown','stickLoose','gearSeized','chainOut'],
 own:{psetLow:{bad:'on at [88-96] psi, off at [102-107]',steps:[T('Turn the big nut: switch off at','psi',[90,140],[122,124],'wrench'),T('Turn the small nut: switch on at','psi',[80,126],[112,114],'wrench'),Y('Let air out and watch it start','on at 113, off at 123 psi',4,'pressure')]},flagBent:{bad:'[33-41] mm over the car'},mbrakeDrag:{f:'hold'},chainDry:{f:'oiler'},pfanFilter:{f:'cabinet'},fuse24:{f:'queueGate'}}})
const inCar=' in {car}'
// Tried with the drive on again: the lock is off by then.
const live=q=>({...q,live:true})
const own=[
 // The lift's two that take long.
 K('oilLine','oline','Oil line has let go','0 psi, oil runs down the gearbox',{f:'gearbox',w:0,show:'oil',done:'The oil line on the lift gearbox had let go. New line on, filled up, pressure is good.'},[H('Wipe the oil off, find the break',4,'light'),N('oline'),H('Unscrew what is left of the old line',5),H('New line on, both fittings by hand',4,'hands'),Q('Tighten the fittings',2,[16,20]),T('Fill to the middle of the glass','percent',[0,100],[55,70],'pump',{only:1}),Y('Turn the pump by hand','28 psi, dry',3,'pressure')]),
 K('chainOut','guide','Chain out of its guide','the chain rides on the edge of the guide',{f:'guide',w:0,show:'chainoff',done:'The chain had climbed out of its guide near the top. Lifted back, guide bolted down, switch reset.'},[H('Slack the take-up from the top',4),H('Hook on the hoist, take the weight off the chain',5,'hands'),H('Knock the chain back into its guide',6,'hammer'),Q('Tighten the guide bolts',4,[30,36]),H('Reset the guide switch',2,'hands'),Y('Move the chain by hand','runs in the middle of the guide',3,'hands')]),
 // The reader at the end of the station.
 K('rdLens','reader','Reader fogged over','lens gray with moisture',{f:'comm',w:2.4,show:'water',done:'The reader at the end of the station had fogged over. Dried, new cover on.'},[H('Dry the lens',3,'brush'),N('rlens'),H('Screw the new cover on',3,'hands'),Y('Look at its lamp','steady green',2,'light')]),
 K('rdAim','reader','Reader out of line','beam [18-30] mm beside the lamp',{f:'comm',w:2,show:'gap',done:'The reader was out of line with the lamp on the train. Set again.'},[H('Loosen the bracket',2),T('Turn it until the signal is full','percent',[0,100],[90,100],'meter'),Q('Tighten the bracket',2,[8,11]),Y('Look at its lamp','steady green',2,'light')]),
 K('rdBird','reader','Something in front of the reader','feathers and a web over the lens',{f:'comm',w:1.6,show:'nest',done:'A bird had been at the reader. Cleaned off.'},[H('Clear it away',3,'hands'),H('Wipe the lens',2,'brush'),Y('Look at its lamp','steady green',2,'light')]),
 // The floor.
 K('fpMud','fprox','Mud on the floor switch','packed with mud, lamp dark',{f:'floor',w:2,show:'dirt',done:'Mud on the floor switch, cleaned off.'},[H('Scrape it off',3,'brush'),H('Wipe its face',2,'hands'),Y('Hold a steel plate to it','lamp on',2,'hands')]),
 K('fpLoose','fprox','Floor switch loose','gap [11-15] mm, bracket turns',{f:'floor',w:1.6,show:'gap',done:'The floor switch had worked loose. Set and tight.'},[T('Set the gap','mm',[0,16],[4,6],'feeler',{dec:1}),Q('Tighten the bracket',2,[8,11]),Y('Hold a steel plate to it','lamp on',2,'hands')]),
 K('fhJam','fhinge','Something jammed in the floor','a phone case between two plates',{f:'floorDrive',w:2,show:'debris',done:'A phone case was jammed between two floor plates. It is out.'},[H('Lever the plate up',4,'hands'),H('Pull it out',3,'hands'),Y('Run a hand along the joint','clear, no lip',2,'hands')]),
 K('fhLip','fhinge','Floor plate stands up','[5-8] mm lip at a joint',{f:null,w:1.4,stop:true,show:'screw',done:'A floor plate stood up at its joint. Bolted down flush.'},[H('Turn the old bolts out',3,'impact'),Q('New bolts in, tighten them',4,[18,22]),Y('Lay the ruler across','flush',2,'ruler')]),
 K('fdOil','fdrive','Floor cylinder leaks','oil on the rod, drip in the pit',{f:'floorDrive',w:1.6,show:'oil',done:'A floor cylinder was leaking. New seal in.'},[off('sam',false),N('samseal'),H('Pull the rod, change the seal',6),H('Rod back in',3,'hands'),Q('Tighten the gland',4,[22,27]),back('sam'),live(Y('Look at the rod after a stroke','dry',3,'light'))]),
 K('fdPin','fdrive','Clip gone from a floor pin','a pin has walked out [8-14] mm',{f:null,w:1.2,stop:true,show:'bolt',done:'A pin of the floor\'s drive had lost its clip. New pin and clip in.'},[N('cclip'),H('Knock the old pin out',3,'hammer'),H('New pin in, clip on',3,'hands'),Y('Pull at the pin','does not move',2,'hands')]),
 // Queue gates.
 K('qgSwitch','gate','Gate switch bracket loose','shuts, but its switch does not make',{f:'queueGate',w:2,show:'gap',done:'The gate switch bracket is tight again.'},[T('Set the switch','mm',[0,12],[3,5],'feeler',{dec:1}),Q('Tighten the bracket',2,[8,11]),Y('Swing it open and shut','lamp on when shut',2.4,'hands')]),
 K('qgAir','gate','Gate cylinder leaks','creeps open, hisses',{f:'queueGate',w:1.4,show:'spray',done:'A queue gate\'s cylinder was leaking. New seal in, it shuts and stays shut.'},[H('Shut its air off',2,'hands'),N('seal'),H('Change the seal',5),H('Air back on',2,'hands'),Y('Soap on the cylinder','no bubbles',2.6,'spray')]),
 // The machine that tilts the seats.
 K('smDry','sguide','Guides run dry','grinds, grease black and hard',{f:'sam',w:2,show:'rust',done:'The chassis drive\'s guides were dry. Cleaned and greased, the beams run free.'},[H('Scrape the old grease off',4,'brush'),H('Grease every nipple',4,'pump'),Y('Work the beam up and down','slides free',3,'hands')]),
 K('smPlay','sguide','Guide shoe worn','[4-6] mm play at the post',{f:'sam',w:1.4,show:'worn',done:'A guide of the chassis drive had worn. Shimmed and tight.'},[H('Loosen the shoe',3),T('Shim it','mm',[0,7],[.4,1],'feeler',{dec:1}),Q('Tighten the shoe',4,[36,42]),Y('Work the beam up and down','no play, slides free',3,'hands')]),
 K('smClip','slink','Clip gone from a crank pin','pin out by [6-12] mm',{f:'sam',w:1.4,stop:true,show:'bolt',done:'A crank pin of the chassis drive had lost its clip. New pin in.'},[N('cclip'),H('Knock the old pin out',4,'hammer'),H('New pin in, clip on',3,'hands'),Y('Pull at the link','no play',2.4,'hands')]),
 K('smOil','scyl','Chassis drive cylinder leaks','oil film on the rod, [70-85] percent of its stroke',{f:'sam',w:1.6,show:'oil',done:'The chassis drive\'s cylinder was leaking. New seal in, full stroke again.'},[off('sam',false),N('samseal'),H('Open the gland, change the seal',6),Q('Tighten the gland',4,[22,27]),back('sam'),live(Y('Look at the rod after a stroke','dry, full stroke',3,'light'))]),
 K('smStone','schan','Something lies in the channel','a bolt head in the rollers\' way',{f:null,w:1.6,stop:true,show:'crumbs',done:'A bolt head lay in the channel the rollers run in. It is out, the car it came from is found.'},[H('Take it out',2,'hands'),H('Look along the whole channel',4,'light'),Y('Run a hand through it','clear',2.4,'hands')]),
 K('spLoose','sprox','Beam switch loose','gap [12-16] mm, bracket turns',{f:'samProx',w:2,show:'gap',done:'The switch on a guide post had worked loose. Set and tight.'},[T('Set the gap','mm',[0,18],[4,6],'feeler',{dec:1}),Q('Tighten the bracket',2,[8,11]),Y('Beam down','lamp on',2,'light')]),
 K('spPlug','sprox','Beam switch plug wet','water in the plug, lamp flickers',{f:'samProx',w:1.3,show:'water',done:'Water had got into a beam switch\'s plug. New plug on.'},[H('Unscrew the plug',2,'hands'),N('plug'),H('Dry the socket, new plug on',4,'brush'),Y('Beam down','lamp steady',2,'light')]),
 K('sbTrip','sbrk','Pump breaker tripped','breaker Q[2-4] tripped',{f:'sam',w:1.2,show:'trip',done:'A pump breaker had tripped on a loose wire. Tightened and reset.'},[off('sam'),X('Pull at each wire under the breaker',['Wire 1','Wire 2','Wire 3'],'comes loose','tight','hands'),Q('Tighten the terminal',1,[16,20],'in-lb'),H('Reset the breaker',2,'hands'),back('sam')]),
 K('scPit','scont','Pump contactor burned','pitted, sticks',{f:'floorDrive',w:1.1,show:'burn',done:'The floor pump\'s contactor was burned. New one in.'},[off('sam'),N('contactor'),H('Unclip the old one, note the wires',4,'hands'),H('New one on the rail, wires back',5,'hands'),Q('Tighten the terminals',3,[16,20],'in-lb'),back('sam')])
]
const seats=[
 K('haPin','harness','Latch pin worn','slips back a notch',{f:null,seat:'leak',w:2.4,stop:true,show:'worn',done:'The harness'+inCar+' has a new latch pin and holds at every notch.'},[H('Take the shoulder cover off',3),N('lpin'),H('Drive the old pin out, new one in',5,'hammer'),H('Clip and cover back on',3,'hands'),Y('Pull it down notch by notch, push at each','holds at every notch',4,'bar')]),
 K('haSpring','harness','Weak latch spring','catches only at every other notch',{f:null,seat:'leak',w:1.8,stop:true,show:'spring',done:'New latch spring'+inCar+'.'},[H('Take the shoulder cover off',3),N('lspring'),H('Hook the new spring in',3,'hands'),H('Cover back on',2),Y('Pull it down notch by notch, push at each','catches at every notch',4,'bar')]),
 K('haStuck','harness','Release sticks','stays down with the latch released, the lever is dry',{f:null,seat:'stuck',w:2.4,show:'rust',done:'The latch'+inCar+' was dry. Cleaned, oiled, it lets go.'},[H('Take the shoulder cover off',3),H('Clean the lever',3,'brush'),H('Oil it and work it free',4,'spray'),H('Cover back on',2),Y('Release it','comes up by itself',3,'bar')]),
 K('haStrut','harness','Harness does not come up','lets go, then hangs halfway',{f:null,seat:'stuck',w:1.4,show:'gap',done:'New gas strut'+inCar+', the harness comes up by itself.'},[N('hstrut'),H('Unclip the old strut',3,'hands'),H('Clip the new one in',3,'hands'),Y('Let it go','comes up by itself',2.6,'bar')]),
 K('haProx','harness','Harness switch out of place','locks, but its lamp stays dark',{f:'prox',w:2.6,show:'gap',done:'Harness switch'+inCar+' adjusted.'},[H('Loosen the switch',2),T('Move it until the lamp comes on','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Lock and unlock','lamp on when locked',3,'bar')]),
 K('haProxDead','harness','Harness switch dead','locks, no lamp, no signal',{f:'prox',w:1.1,show:'dark',done:'New harness switch'+inCar+'.'},[N('harnsw'),H('Unplug the old one, screw the new one in',4,'hands'),T('Set it','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Lock and unlock','lamp on when locked',3,'bar')]),
 K('haVest','harness','Vest strap torn','strap torn at the seam',{f:null,w:1.5,stop:true,show:'tear',done:'New vest strap'+inCar+'.'},[N('vest'),H('Unscrew the old strap',3),H('Screw the new one on',3),Y('Pull at it with both hands','holds',2,'hands')]),
 K('haPivot','harness','Harness has side play','moves [12-20] mm to the side',{f:null,w:1.3,stop:true,show:'bolt',done:'The pivot of the harness'+inCar+' is tight.'},[H('Take the hood off',3),Q('Tighten the pivot bolts',2,[44,52]),H('Hood back on',3),Y('Pull it to the side','no play',2.4,'bar')]),
 K('flLever','harness','Foot flap lever weak','flaps open at a pull',{f:null,seat:'loose',w:2,stop:true,show:'spring',done:'New spring on the foot flap lever'+inCar+'. The flaps stay shut.'},[N('flspring'),H('Unhook the old spring',3,'hands'),H('Hook the new one in',3,'hands'),Y('Shut the flaps, pull at them','stay shut',2.6,'bar')]),
 K('flProx','harness','Foot flap switch bent','flaps shut, lamp dark',{f:'flapProx',w:2.4,show:'bent',done:'The switch under the foot flaps'+inCar+' was bent. Set again.'},[H('Bend the bracket back',3,'hammer'),T('Set the switch','mm',[0,10],[2,3.2],'feeler',{dec:1}),Q('Tighten it',1,[6,9],'in-lb'),Y('Open and shut the flaps','lamp on when shut',2.6,'bar')]),
 K('flPad','harness','Foot flap pad loose','pad hangs by one screw',{f:null,w:1.4,show:'tear',done:'New pad on a foot flap'+inCar+'.'},[N('flpad'),H('Unscrew the old pad',3),H('Screw the new one on',3),Y('Feel round its edge','tight, no sharp edges',1.8,'hands')])
]
const rows=[
 K('cpProx','cpin','Chassis pin switch slipped','pins home, gap [10-14] mm, lamp dark',{f:'chassisProx',w:2.2,show:'gap',done:'The chassis pin switch of row {car} had slipped. Set again.'},[T('Set the gap','mm',[0,16],[3,5],'feeler',{dec:1}),Q('Tighten the bracket',2,[8,11]),Y('Pins out and in','lamp on when home',3,'bar')]),
 K('cpPlug','cpin','Chassis pin switch cable chafed','copper shows, lamp flickers',{f:'chassisProx',w:1.3,show:'cable',done:'The cable of row {car}\'s chassis pin switch had chafed through. New one laid.'},[N('cable'),H('Cut the ties, pull the old cable',4,'hands'),H('Lay the new one clear of the arm',4,'hands'),Y('Pins out and in','lamp steady',3,'bar')]),
 K('cpPin','cpin','Chassis pin scored','scored, [1.5-2.5:1] mm play in its hole',{f:null,w:1.4,stop:true,show:'worn',done:'Row {car} has a new chassis pin and bushing.'},[H('Prop the seats up',4,'hands'),N('cpinp'),H('Pull the old pin',5,'hammer'),H('New bushing in, new pin in',5,'hammer'),Q('Tighten the guide',4,[36,42]),Y('Pins out and in','no play',3,'bar')]),
 K('cvStick','cpin','Release valve hangs','pins home; the row\'s release valve does not snap back',{f:null,seat:'contact',w:1.6,show:'valve',done:'Row {car}\'s release valve was hanging. New one in, all four harnesses let go.'},[H('Take the valve cover off',2),N('rvalve'),H('Unscrew the old valve',4),H('New one on with its seals',4,'hands'),Q('Tighten its screws',4,[7,9],'ft-lb'),Y('Release the row','all four let go',3,'bar')]),
 K('cvOil','cpin','Chassis valve wet','oil round the row\'s valve block',{f:null,w:1.4,stop:true,show:'oil',done:'Row {car}\'s valve block was leaking. New seals in.'},[N('seal'),H('Open the block, change the seals',5),Q('Tighten its screws',4,[7,9],'ft-lb'),H('Wipe it dry',2,'brush'),Y('Look again after a minute','dry',2.6,'light')])
]
export const kinds=[...['switches','brakes','tires','lift','cabinets','air','table','station','rail','wheels'].flatMap(g=>common[g]),...own,...seats,...rows,...common.chassis]
export const kindById=Object.fromEntries(kinds.map(k=>[k.id,k]))
export const suspects=suspectsOf(kinds,points,fault=>fault==='slow')
// Which seats or row a defect on a train concerns, in words.
export const carText=d=>d.kind.on==='harness'?seatName(d.car):String((d.car??0)+1)
