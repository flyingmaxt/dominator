// Possessed's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const possessed=addRide({
 id:'possessed',name:'Possessed',park:'Dorney Park',
 crew:'Possessed',
 teaser:'A season on the ride crew: training, sign-offs, rotations and evaluations.',
 units:['Possessed'],
 posts:{
  'po.att':{tower:0,role:'attendant',name:'Load attendant · Possessed',short:'Attendant PO'},
  'po.op':{tower:0,role:'operator',name:'Operator · Possessed',short:'Operator PO'}
 },
 path:['po.att','po.op'],
 // The simulated crew's pace with a full line, in seconds per dispatch
 // (about 59 s of ride and a minute to swap 28 riders).
 targetInterval:120,
 minHeight:52,
 page:'Possessed.html'
})
