// Ka's electrical room, in the building beside the launch track (which building
// it is and what stands in it are assumptions). The room and its cabinets are
// engine/powerroom.js; here is what this ride has in them.
import {makePowerRoom as build} from '../../engine/powerroom.js'
import {makeLockGear} from '../iron-menace/lockgear.js'
import {tyreSets,speeds} from './track.js'
import {plan,here,layout} from './outside.js'
import {lowAir} from './power.js'
import * as io from './io.js'
import {points,hung} from './lockout.js'

const ok=(s,k)=>s.supply.ready[k]===1&&!s.estopIn&&!s.latched
// How fast a group of tires turns, of its full speed: what train it has on it.
const group=(...g)=>s=>{if(!ok(s,'tires'))return 0;const t=s.fleet.find(t=>t.v&&tyreSets.some(q=>g.includes(q.group)&&Math.abs(q.s-t.s)<7));return t?Math.min(1,Math.abs(t.v)/speeds.run):0}
const tires=[group('brake'),group('turn'),group('rear','front'),group('R1','R2'),group('L1','L2'),group('transfer','launch')]
const turning=(s,k)=>ok(s,'switches')&&s.switches[k].at!==s.switches[k].to?1:0
export const makePowerRoom=({world,S})=>build({world,S,plan,at:here,half:true,layout,steel:{x:2.56},io,lowAir,full:1,name:'KINGDA KA',
 titles:{main:['MAIN DISCONNECT','480 V  3 PH  60 HZ  1200 A'],plc:['RIDE CONTROL · PLC','RCP-1   FED FROM MAIN F5'],lift:['WINCH PUMPS','WP-1   FED FROM MAIN F1'],tires:['TIRE DRIVES','TD-1   FED FROM MAIN F2'],switches:['TRACK SWITCHES, TRANSFER','SD-1   FED FROM MAIN F3'],air:['BRAKE AIR','AC-1   FED FROM MAIN F4']},
 feeds:[['F1  PUMPS',1.62,1.6],['F2  TIRES',1.39,1],['F3  SWITCHES',1.21,1],['F4  AIR',1.03,1],['F5  PLC',.85,1]],
 drives:{
  tires:{names:['BRAKE','TURN','SWITCHES','RIGHT','LEFT','LAUNCH'],servo:'CATCH CAR RETURN',speed:s=>tires.map(f=>f(s))},
  switches:{names:['FRONT','REAR','TRANSFER','PINS'],servo:'TRANSFER DRIVE',speed:s=>[turning(s,'front'),turning(s,'rear'),s.table.moving?1:0,s.switches.front.lock<1||s.switches.rear.lock<1?1:0]}
 },
 steps:['1  Track walk done, LOCKOUT switch ON','2  Main disconnect ON','3  PLC, pumps, tires, switches, air ON','4  Wait for RUN, READY and 100 PSI','5  Key to ON in the booth, WARM UP','Close down in reverse, then lock out here.'],
 lockGear:to=>makeLockGear({world:to,M:S.M,canvasTex:S.canvasTex,lock:{points:{room:points.room},hung,room:layout.room}}),doorAt:s=>s.gates?.power?.u??1})
