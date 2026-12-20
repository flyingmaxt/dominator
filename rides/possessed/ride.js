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
 // (the 115 s cool-down from park, 5.3 s for the pins and about 61 s of
 // ride: a train about every three minutes, as the Vertical Velocity lead
 // describes).
 targetInterval:182,
 minHeight:52,
 page:'Possessed.html'
})
