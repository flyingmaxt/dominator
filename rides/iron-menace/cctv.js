// Iron Menace's camera monitor (the player): the lift, the brake run and two
// pictures of the station, and its panel's three keys. The desk they are on
// is in boothdesk.js. Where each camera hangs and its lens are estimates.
import * as T from 'three'
import {P,at,zones} from './track.js'
import {station} from './platform.js'
import {boothDesk as desk} from './boothdesk.js'

const V=(...a)=>new T.Vector3(...a)
const lift=at(zones.chain[0]+10)
const cams=[
 {name:'LIFT',eye:V(lift.x-13.5,P+4.4,-4.6),aim:V(lift.x+9,P+9.5,0),fov:52},
 {name:'BRAKE RUN',eye:V(-20,P+4.6,3.9),aim:V(-41.4,P+2.6,-.4),fov:46},
 {name:'STATION LOAD',eye:V(station.front-.7,P+2.35,-4.9),aim:V(-1.2,P+.6,-1.2),fov:74},
 {name:'STATION UNLOAD',eye:V(station.rear+.35,P+2.35,2.9),aim:V(1.2,P+.7,.2),fov:74}
]
const keys=[['mode','OPERATION MODE key',.062,.085,.35],['bypass','MAINTENANCE BYPASS key',.14,.073,.3],['panelPower','PANEL POWER key',.22,.062,.7]]
export const boothDesk=o=>desk({...o,place:{P,station,name:'Iron Menace',cams,keys}})
