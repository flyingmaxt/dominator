// Jersey Devil Coaster's power room, under the rear end of the load platform:
// the way in beside the foot of the crew's stairs is the player's. The room and
// its cabinets are engine/powerroom.js; here is what this ride has in them.
import {makePowerRoom as build} from '../../engine/powerroom.js'
import {makeLockGear} from '../iron-menace/lockgear.js'
import {P,tires,speeds} from './track.js'
import {plan,here,layout,room,lowAir} from './power.js'
import * as io from './io.js'
import {points,hung} from './lockout.js'

const rolls=(s,set)=>Math.max(0,...tires.filter(q=>q.set===set).map(q=>Math.abs(s.tireV(q))))
export const makePowerRoom=({world,S})=>build({world,S,plan,at:here,half:true,layout,steel:{x:6.25,z:5.57},io,lowAir,full:speeds.lift,name:'JERSEY DEVIL',deck:P-.21,
 titles:{main:['MAIN DISCONNECT','480 V  3 PH  60 HZ  400 A'],plc:['RIDE CONTROL · PLC','RCP-1   FED FROM MAIN F4'],lift:['LIFT DRIVE','LD-1   FED FROM MAIN F1'],tires:['TIRE AND TABLE DRIVES','TD-1   FED FROM MAIN F2'],air:['BRAKE AIR','AC-1   FED FROM MAIN F3']},
 feeds:[['F1  LIFT',1.62,1.6],['F2  TIRES',1.38,1],['F3  AIR',1.16,1],['F4  PLC',.94,1]],
 drives:{tires:{names:['STN A','STN B','TABLE T','TRAVEL','BAYS','DOORS'],servo:'TABLE SERVO',speed:s=>[rolls(s,'station'),rolls(s,'station'),rolls(s,'pre'),s.table.v,Math.max(0,...s.trains.map(t=>t.lane?Math.abs(t.v):0)),s.doors.some(d=>d.v)?.5:0]}},
 steps:['1  Track walk done, LOCKOUT switch ON','2  Main disconnect ON','3  PLC, lift, tires and table, air ON','4  Wait for RUN, READY and 85 PSI','5  CONTROL POWER in the booth','Close down in reverse, then lock out here.'],
 lockGear:to=>makeLockGear({world:to,M:S.M,canvasTex:S.canvasTex,lock:{points:{room:points.room},hung,room}}),doorAt:s=>s.gates.power.u})
