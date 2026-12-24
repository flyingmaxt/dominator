// Jersey Devil Coaster's power room in three.js, under the rear end of the load
// platform: the way in beside the foot of the crew's stairs is the player's.
// The cabinets, the compressor and what hangs on the wall are Iron Menace's
// (its cabinets.js), turned half round; the PLC's inside follows io.js. The
// block walls round it, painted like the steel, are an estimate.
import * as T from 'three'
import {prep,bx} from '../../engine/along.js'
import {plcCabinet} from '../../engine/plccabinet.js'
import {switchRoom} from '../iron-menace/cabinets.js'
import {makeLockGear} from '../iron-menace/lockgear.js'
import {fuse} from '../../engine/lod.js'
import {P,speeds,tires} from './track.js'
import {cabinets,plan,here,room,upTime,lowAir} from './power.js'
import * as io from './io.js'
import {points,hung} from './lockout.js'

const pi=Math.PI
const rolls=(s,set)=>Math.max(0,...tires.filter(q=>q.set===set).map(q=>Math.abs(s.tireV(q))))
const drives={names:['STN A','STN B','TABLE T','TRAVEL','BAYS','DOORS'],speed:s=>[rolls(s,'station'),rolls(s,'station'),rolls(s,'pre'),s.table.v,Math.max(0,...s.trains.map(t=>t.lane?Math.abs(t.v):0)),s.doors.some(d=>d.v)?.5:0]}
const sheet=['1  Track walk done, LOCKOUT switch ON','2  Main disconnect ON','3  PLC, lift, tires and table, air ON','4  Wait for RUN, READY and 85 PSI','5  CONTROL POWER in the booth','Close down in reverse, then lock out here.']
export function makePowerRoom({world,S}){
 const {M,B,beam,canvasTex}=S
 const control={build:size=>plcCabinet({...size,...io,feed:s=>s.supply.main&&s.supply.plc,running:s=>s.supply.ready.plc===1}),ajar:()=>false}
 const cabs=switchRoom({world,M,B,beam,canvasTex,fuse,plant:{cabinets,room:{...plan,turned:here},upTime,lowAir,speeds:{...speeds,chain:speeds.lift},control,drives,sheet,hang:{shelf:3.3,danger:3.89,sheet:4.51,extinguisher:6.8}}})
 const locks=makeLockGear({world,M,canvasTex,lock:{points:{room:points.room},hung,room}})
 // ---- Outside: block walls up to the deck, a door frame's width left open.
 {
  const tex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#2f353a';g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=-1;x<3;x++){const v=(x*7+y*13)%5*2;g.fillStyle=`rgb(${62+v},${69+v},${75+v})`;g.fillRect(x*128+(y%2)*64+1.5,y*64+1.5,125,61)}},true)
  const top=P-.21,box=(x0,x1,y0,y1,z0,z1)=>bx(x1-x0,y1-y0,z1-z0,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),{x0,x1,z0,z1,door,wall}=room,t=.12,head=1.96
  const g=prep([box(wall,x1+t,0,top,z0-t,z0),box(wall,x1+t,0,top,z1,z1+t),box(x1,x1+t,0,top,z0,z1),box(wall,x0,0,top,z0,door.z0-.02),box(wall,x0,0,top,door.z1+.02,z1),box(wall,x0,head,top,door.z0-.02,door.z1+.02)])
  const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;for(let i=0;i<p.count;i++)Math.abs(n.getX(i))>.5?uv.setXY(i,p.getZ(i)/.8,p.getY(i)/.8):uv.setXY(i,p.getX(i)/.8,p.getY(i)/.8)
  const o=new T.Mesh(g,new T.MeshStandardMaterial({map:tex,roughness:.8}));o.castShadow=o.receiveShadow=true;world.add(o)
  // A lid over the ceiling keeps the daylight out.
  const lid=new T.Mesh(prep([box(wall,x1+t,plan.ceil+.03,plan.ceil+.07,z0-t,z1+t)]),M(0x8d9294,.8,.05,null));lid.castShadow=true;world.add(lid)
 }
 return {cabs,locks,room}
}
