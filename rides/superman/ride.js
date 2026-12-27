// Superman's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const superman=addRide({
 id:'superman',name:'Superman: Ultimate Flight',park:'Six Flags Great Adventure',
 crew:'Superman',
 teaser:'The flying coaster: harness and foot flaps latched and locked a row at a time, and a train that swings up on its back before it leaves.',
 units:['Superman'],
 posts:{
  'su.att':{tower:0,role:'attendant',name:'Load attendant · Superman',short:'Attendant SU'},
  'su.op':{tower:0,role:'operator',name:'Operator · Superman',short:'Operator SU'}
 },
 path:['su.att','su.op'],
 // The simulated crew's pace with a full line, in seconds per dispatch,
 // measured (superman-tests.mjs).
 targetInterval:140,
 minHeight:54,
 page:'Superman.html'
})
