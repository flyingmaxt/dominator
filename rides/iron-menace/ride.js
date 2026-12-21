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
 // The simulated crew's pace with a full line, in seconds per dispatch
 // (measured in iron-menace-tests.mjs; a published 1,140 riders an hour
 // would be about 66 s).
 targetInterval:70,
 minHeight:48,
 page:'IronMenace.html'
})
