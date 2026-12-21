// Iron Menace's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const ironMenace=addRide({
 id:'ironMenace',name:'Iron Menace',park:'Dorney Park',
 crew:'Iron Menace',
 teaser:'A season on the dive coaster crew: corrals, restraint checks, the front floor and the booth.',
 units:['Iron Menace'],
 posts:{
  'im.att':{tower:0,role:'attendant',name:'Load attendant · Iron Menace',short:'Attendant IM'},
  'im.op':{tower:0,role:'operator',name:'Operator · Iron Menace',short:'Operator IM'}
 },
 path:['im.att','im.op'],
 // The simulated crew's pace with a full line, in seconds per dispatch:
 // about 95 s measured with the simulated crew (iron-menace-tests.mjs
 // accepts 75-115 s). The published 1,140 riders an hour would be a
 // dispatch about every 66 s; the simulator's pace is an estimate.
 targetInterval:95,
 minHeight:48,
 page:'IronMenace.html'
})
