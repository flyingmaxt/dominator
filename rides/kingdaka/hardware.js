// What maintenance works on at Kingda Ka and no other file draws, in three.js:
// the switches' lock pins, the transfer track's pin, the cylinder that keeps
// the cable tight, the cooler and the pumps in the winch hall with the small
// things on tank and accumulators, the wind gauge and the beacon at the top.
// Where each of them is, is in defects.js (spots): estimates, all of it.
import * as T from 'three'
import {placeOf,pointById,spots} from './defects.js'
import {crest,hall} from './outside.js'
import {ground} from './track.js'
import {bx,cy,prep,tube} from '../../engine/along.js'

const pi=Math.PI
export function makeHardware({world,S}){
 const {M,B,beam,batch,zinc,dark,chrome,tealS,navyS,yellow}=S,root=new T.Group(),inHall=new T.Group();world.add(root,inHall)
 const steel=M(0xaeb3b5,.35,.75,null),brass=M(0xb99244,.35,.7,null),cast=M(0xb9bec0,.45,.5,null),plastic=M(0x15171a,.6,.1,null),orange=M(0xd8731b,.45,.1,null),blue=M(0x2450a8,.4,.1,null),red=M(0xc02018,.38,.12,null),motor=M(0x3f6f9f,.45,.3,null),tag=M(0xf0efe9,.7,.02,null),hose=S.cable,clear=new T.MeshPhysicalMaterial({color:0xdfeaf0,roughness:.08,transparent:true,opacity:.45}),oil=M(0xb07a1c,.25,.05,null)
 const add=(p,g,m,sh=true)=>{const o=new T.Mesh(g,m);o.castShadow=sh;o.receiveShadow=true;p.add(o);return o}
 const at=(point,item)=>{const p=pointById[point];return placeOf({table:{z:0}},p,p.items.find(q=>q.id===item))}
 // A proximity switch: orange body, blue face, its cable. dir: which way it looks.
 const prox=(x,y,z,axis='z',sign=-1)=>{add(root,cy(.016,.08,axis,x,y,z,16),orange);const f=.042*sign;add(root,cy(.0165,.01,axis,x+(axis==='x'?f:0),y,z+(axis==='z'?f:0),16),blue);const b=-.05*sign;add(root,tube([[x+(axis==='x'?b:0),y,z+(axis==='z'?b:0)],[x+(axis==='x'?b*2:.03),y-.02,z+(axis==='z'?b*2:.03)],[x+(axis==='x'?b*2.4:.05),y-.16,z+(axis==='z'?b*2.4:.05)]],.006,{seg:5,n:10}),hose,false);B(root,zinc,x,y-.03,z,axis==='x'?.03:.07,.05,axis==='x'?.07:.03)}
 // ---- The lock pins: a housing on the cross beam between the two arms, the
 // pin going home into an eye, the switch that sees it there.
 const pins=new T.Group();pins.userData.keep=true;world.add(pins)
 const moving=Object.entries(spots.pins).map(([id,{x,y,z}])=>{
  B(root,tealS,x,y-.09,z,.24,.03,.62);B(root,tealS,x,y,z-.15,.17,.15,.16);for(const k of [-1,1])for(const e of [-.2,-.1])add(root,cy(.011,.02,'y',x+k*.1,y-.07,z+e,6),zinc,false)
  B(root,tealS,x,y,z+.11,.16,.15,.05);add(root,cy(.05,.16,'z',x,y,z-.28,18),cast);add(root,tube([[x,y+.04,z-.33],[x+.06,y+.1,z-.36],[x+.1,y-.02,z-.44],[x+.12,y-.08,z-.5]],.009,{seg:6,n:12}),hose);prox(x+.005,y,z+.2)
  const g=new T.Group();pins.add(g);add(g,cy(.032,.3,'z',x,y,z+.01,20),chrome);return {id,g}
 })
 {
  // The transfer track's, on a bracket off the beam at its far end.
  const {x,y,z}=spots.tpin;B(root,tealS,x+.16,y-.11,z,.42,.03,.24);B(root,tealS,x+.14,y,z,.17,.16,.15);B(root,tealS,x-.09,y,z,.04,.16,.15);add(root,cy(.048,.14,'x',x+.29,y,z,18),cast);B(root,tealS,x+.34,y-.2,z,.05,.2,.18);prox(x-.3,y,z,'x',1)
  const g=new T.Group();pins.add(g);add(g,cy(.03,.3,'x',x,y,z,20),chrome);moving.push({id:'table',g});const q=ground(x+.34,z);B(root,tealS,x+.34,(y-.3+q)/2,z,.08,Math.max(.05,y-.3-q),.08)
 }
 // ---- The end pulley's cylinder: it draws the pulley back and keeps the cable
 // tight; a gauge, the switch that sees its rod.
 {
  const {x,y,z}=spots.tension,w=at('pulley','tsw');B(root,navyS,x-.38,y-.02,z,.03,.16,.14);add(root,cy(.045,.56,'x',x-.08,y,z,20),red);for(const e of [-.36,.2])add(root,cy(.055,.04,'x',x+e,y,z,20),dark);add(root,cy(.02,.5,'x',x+.44,y,z,14),chrome);B(root,zinc,x+.68,y,z,.08,.1,.07);add(root,cy(.032,.02,'z',x+.02,y+.1,z-.02,20),steel);add(root,cy(.027,.002,'z',x+.02,y+.1,z-.031,20),tag,false);add(root,cy(.008,.07,'y',x+.02,y+.06,z,10),brass,false)
  B(root,plastic,w.x,w.y+.005,w.z-.01,.05,.06,.05);add(root,tube([[w.x,w.y-.03,w.z],[w.x-.1,w.y-.14,w.z-.03],[w.x-.5,w.y-.12,w.z-.05]],.007,{seg:5,n:12}),hose,false)
 }
 // ---- The winch hall: the cooler with its fan, the pumps' motor on its base.
 const F=hall.y,fan=new T.Group();fan.userData.keep=true;world.add(fan)
 {
  const [x0,x1,z0,z1]=spots.cooler,p=at('oil','fan'),mz=(z0+z1)/2,w=x1-x0
  B(inHall,M(0x8f979b,.5,.4,null),(x0+x1)/2-.06,F+1.15,mz,w-.12,1.5,z1-z0);for(let i=0;i<26;i++)B(inHall,dark,x0-.004,F+.48+i*.052,mz,.012,.016,z1-z0-.16,{shadow:false})
  for(const e of [-1,1])for(const k of [-1,1])beam(inHall,zinc,[x0+.08+(k>0?w-.3:0),F,mz+e*(z1-z0-.12)/2],[x0+.08+(k>0?w-.3:0),F+.42,mz+e*(z1-z0-.12)/2],.06,.06)
  add(inHall,new T.CylinderGeometry(.6,.66,.1,40,1,true).rotateZ(pi/2).translate(x1-.08,p.y,p.z),new T.MeshStandardMaterial({color:0x2a2e31,roughness:.6,side:T.DoubleSide}));add(inHall,cy(.6,.01,'x',x1-.118,p.y,p.z,40),plastic,false)
  for(let i=1;i<9;i++)add(inHall,new T.TorusGeometry(i*.073,.0035,5,44).rotateY(pi/2).translate(x1-.03,p.y,p.z),steel,false);for(let i=0;i<8;i++){const a=i*pi/4;beam(inHall,steel,[x1-.03,p.y,p.z],[x1-.03,p.y+Math.sin(a)*.6,p.z+Math.cos(a)*.6],.008,.008,{shadow:false})}
  add(inHall,cy(.09,.04,'x',x1-.02,p.y,p.z,20),motor);add(inHall,cy(.1,.2,'x',x0-.02,p.y,p.z,20),motor)
  fan.position.set(x1-.085,p.y,p.z);const blade=[];for(let i=0;i<6;i++)blade.push(bx(.012,.42,.15,0,.3,0).rotateY(.5).rotateX(i*pi/3));add(fan,prep(blade),M(0xdadcda,.6,.1,null),false);add(fan,cy(.08,.05,'x',0,0,0,18),plastic,false)
  // Its oil in and out.
  for(const [y,k] of [[F+.62,.55],[F+1.7,-.55]])add(inHall,tube([[x1-.1,y,mz+k],[x1+.25,y,mz+k],[x1+.9,F+.35,mz+k*.7],[297.3,F+.3,mz+k*.6]],.035,{seg:10,n:24}),hose)
 }
 {
  const [x0,x1,z0,z1]=spots.pumps,c=at('oil','coupling'),t=at('oil','terminals'),x=c.x-.23,y=c.y,mx=(x0+x1)/2
  B(inHall,navyS,mx,F+.18,(z0+z1)/2,x1-x0-.06,.12,z1-z0-.1);for(const e of [-1,1])for(const k of [-1,1])add(inHall,cy(.05,.12,'y',mx+e*.28,F+.06,(z0+z1)/2+k*.7,14),plastic)
  // Motor with its ribs, feet and fan cowl; the guard over the coupling; the pump.
  const m0=z0+.12,m1=c.z-.16;add(inHall,cy(.215,m1-m0-.1,'z',x,y,(m0+m1)/2+.03,30),motor);for(let i=0;i<14;i++){const a=i*pi/7;B(inHall,motor,x+Math.cos(a)*.225,y+Math.sin(a)*.225,(m0+m1)/2+.03,Math.abs(Math.cos(a))*.03+.008,Math.abs(Math.sin(a))*.03+.008,m1-m0-.18,{shadow:false})}add(inHall,cy(.235,.13,'z',x,y,m0+.03,30),motor);for(const e of [-1,1])B(inHall,motor,x+e*.17,F+.3,(m0+m1)/2,.07,.13,.5)
  add(inHall,cy(.2,.3,'z',x,y,c.z,28),yellow);for(const k of [-.1,0,.1])add(inHall,cy(.204,.02,'z',x,y,c.z+k,28),plastic,false);B(inHall,yellow,x,F+.36,c.z,.2,.24,.28)
  add(inHall,cy(.14,.36,'z',x,y,c.z+.36,24),red);add(inHall,cy(.17,.05,'z',x,y,c.z+.2,24),red);B(inHall,red,x,F+.36,c.z+.34,.18,.24,.2);add(inHall,tube([[x,y+.12,c.z+.42],[x,y+.5,c.z+.45],[x+.3,y+.62,c.z+.5],[297.2,F+.9,c.z+.6]],.03,{seg:10,n:20}),hose);add(inHall,tube([[x+.1,y,c.z+.5],[x+.45,y-.1,c.z+.62],[297.1,F+.5,c.z+.62]],.045,{seg:10,n:18}),hose)
  B(inHall,motor,t.x-.075,t.y,t.z,.14,.16,.2);B(inHall,tag,t.x-.003,t.y+.02,t.z,.003,.05,.1,{shadow:false});add(inHall,tube([[t.x-.08,t.y-.08,t.z],[t.x-.02,t.y-.35,t.z+.02],[t.x-.02,F+.05,t.z+.04]],.014,{seg:7,n:12}),hose)
 }
 {
  // On the tank: the glass that shows how high the oil stands, the thermometer
  // with its switch, the filter.
  const l=at('oil','level'),t=at('oil','otemp'),f=at('oil','ofilter');for(const k of [-.19,.19])B(inHall,brass,l.x+.02,l.y+k,l.z,.07,.05,.05);add(inHall,cy(.016,.34,'y',l.x,l.y,l.z,14),clear,false);add(inHall,cy(.011,.2,'y',l.x,l.y-.06,l.z,12),oil,false);B(inHall,tag,l.x+.01,l.y,l.z+.04,.004,.34,.03,{shadow:false});B(inHall,red,l.x+.005,l.y+.1,l.z+.04,.005,.006,.03,{shadow:false})
  add(inHall,cy(.045,.05,'x',t.x,t.y,t.z,26),steel);add(inHall,cy(.039,.003,'x',t.x-.027,t.y,t.z,26),tag,false);B(inHall,red,t.x-.03,t.y+.012,t.z+.006,.002,.03,.004,{shadow:false});B(inHall,plastic,t.x+.02,t.y-.08,t.z,.05,.07,.06);add(inHall,tube([[t.x+.02,t.y-.11,t.z],[t.x-.03,t.y-.3,t.z+.03],[t.x-.02,t.y-.7,t.z+.05]],.007,{seg:5,n:10}),hose,false)
  B(inHall,cast,f.x,f.y+.14,f.z,.16,.1,.16);add(inHall,cy(.07,.3,'y',f.x-.01,f.y-.03,f.z,24),M(0xe4e6e4,.4,.1,null));add(inHall,cy(.072,.02,'y',f.x-.01,f.y-.18,f.z,24),dark);add(inHall,cy(.022,.03,'y',f.x-.03,f.y+.21,f.z,16),red,false)
  // Every accumulator's gas valve with its gauge.
  for(const q of pointById.acc.items){const p=q.at;B(inHall,cast,p.x+.03,p.y,p.z,.08,.09,.1);add(inHall,cy(.042,.03,'x',p.x-.01,p.y+.1,p.z,24),steel);add(inHall,cy(.037,.002,'x',p.x-.0262,p.y+.1,p.z,24),tag,false);B(inHall,plastic,p.x-.0275,p.y+.108,p.z+.008,.001,.026,.0035,{shadow:false});add(inHall,cy(.008,.05,'x',p.x-.03,p.y-.01,p.z-.025,10),brass,false);add(inHall,cy(.02,.02,'x',p.x-.03,p.y-.01,p.z+.025,14),plastic,false)}
 }
 // ---- At the top: the wind gauge on a mast at the landing's corner, the red
 // beacon on a post.
 const cups=new T.Group();cups.userData.keep=true;world.add(cups)
 const lit=new T.MeshStandardMaterial({color:0xa01010,emissive:0xff2010,emissiveIntensity:.4,roughness:.25,transparent:true,opacity:.92})
 {
  const {x,y,z}=spots.wind;beam(root,zinc,[x,crest.y,z],[x,y-.06,z],.045,.045,{round:true});B(root,cast,x,y-.07,z,.07,.08,.07);add(root,tube([[x+.03,y-.08,z],[x+.06,y-.4,z+.02],[x+.03,y-1.3,z+.02],[x+.03,y-2.2,z+.02]],.006,{seg:5,n:12}),hose,false)
  cups.position.set(x,y,z);add(cups,cy(.016,.1,'y',0,-.02,0,14),plastic);const cupM=new T.MeshStandardMaterial({color:0x1a1c1e,roughness:.5,side:T.DoubleSide});for(let i=0;i<3;i++){const g=new T.Group();g.rotation.y=i*2*pi/3;const c=new T.Mesh(new T.SphereGeometry(.03,16,8,0,2*pi,0,pi/2),cupM);c.rotation.x=pi/2;c.position.set(.14,.01,0);g.add(new T.Mesh(cy(.004,.12,'x',.07,.01,0,8),steel),c);cups.add(g)}
  const b=spots.beacon;beam(root,zinc,[b.x,crest.y,b.z],[b.x,b.y-.12,b.z],.05,.05,{round:true});add(root,cy(.1,.05,'y',b.x,b.y-.11,b.z,24),cast);const lamp=add(root,cy(.085,.19,'y',b.x,b.y+.01,b.z,26),lit,false);lamp.userData.keep=true;add(root,cy(.088,.025,'y',b.x,b.y+.115,b.z,26),cast)
 }
 batch(root);batch(inHall)
 return {
  update(s,ms){
   const dt=Math.min(.1,ms/1000);cups.rotation.y+=Math.min(.35,dt*(.6+.45*(s.sharedWind??0)))
   for(const q of moving){const lock=q.id==='table'?s.table.pin:s.switches[q.id].lock;if(q.id==='table')q.g.position.x=.12*(1-lock);else q.g.position.z=-.12*(1-lock)}
   // The oil is cooled while the pumps run.
   if(s.supply.ready.lift===1&&!s.fault('oilTemp'))fan.rotation.x+=dt*(s.acc<.995?21:9)
   lit.emissiveIntensity=s.fault('beacon')?.05:(s.daylight??1)<.6?4:.9
  }
 }
}
