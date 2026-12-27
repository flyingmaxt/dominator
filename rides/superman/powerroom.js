// Superman's electrical room, under the front of the load platform (where it is
// and what stands in it are assumptions). The room and its cabinets are
// engine/powerroom.js; here is what this ride has in them.
import {makePowerRoom as build} from '../../engine/powerroom.js'
import {makeLockGear} from '../iron-menace/lockgear.js'
import {speeds} from './track.js'
import {plan,here,layout,room,lowAir} from './power.js'
import * as io from './io.js'
import {points,hung} from './lockout.js'

const moves=(s,r)=>{const t=s.stationTrain;return t&&t.up[r]>.002&&t.up[r]<.998?1:0},floor=s=>s.floor>.002&&s.floor<.998?1:0
export const makePowerRoom=({world,S})=>build({world,S,plan,at:here,layout,steel:{x:2.56},io,lowAir,full:speeds.chain,name:'SUPERMAN',
 titles:{main:['MAIN DISCONNECT','480 V  3 PH  60 HZ  400 A'],plc:['RIDE CONTROL · PLC','RCP-1   FED FROM MAIN F5'],lift:['LIFT DRIVE','LD-1   FED FROM MAIN F1'],tires:['TIRE DRIVES','TD-1   FED FROM MAIN F2'],sam:['CHASSIS AND FLOOR DRIVES','SD-1   FED FROM MAIN F3'],air:['BRAKE AIR','AC-1   FED FROM MAIN F4']},
 feeds:[['F1  LIFT',1.62,1.6],['F2  TIRES',1.39,1],['F3  CHASSIS',1.21,1],['F4  AIR',1.03,1],['F5  PLC',.85,1]],
 drives:{
  tires:{names:['DT1','DT2','DT3','DT4','DT5-7','FEED'],servo:'TRANSFER DRIVE',speed:s=>['DT1','DT2','DT3','DT4','DT5','FM1'].map(k=>s.tyreV(k))},
  sam:{names:['SAM 1-4','SAM 5-8','FLOOR F','FLOOR R'],servo:'FLOOR SERVO',speed:s=>[moves(s,0),moves(s,6),floor(s),floor(s)]}
 },
 steps:['1  Track walk done, LOCKOUT switch ON','2  Main disconnect ON','3  PLC, lift, tires, chassis, air ON','4  Wait for RUN, READY and 100 PSI','5  PANEL POWER in the booth','Close down in reverse, then lock out here.'],
 lockGear:to=>makeLockGear({world:to,M:S.M,canvasTex:S.canvasTex,lock:{points:{room:points.room},hung,room}}),doorAt:s=>s.gates?.power?.u??1})
