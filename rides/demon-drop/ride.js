// Demon Drop's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const demonDrop=addRide({
 id:'demon-drop',name:'Demon Drop',park:'Dorney Park',
 crew:'Demon Drop',
 teaser:'A season on the ride crew: training, sign-offs, rotations and evaluations.',
 units:['Demon Drop'],
 posts:{
  'dd.att':{tower:0,role:'attendant',name:'Load attendant · Demon Drop',short:'Attendant DD'},
  'dd.op':{tower:0,role:'operator',name:'Operator · Demon Drop',short:'Operator DD'}
 },
 path:['dd.att','dd.op'],
 // The simulated crew's pace with a full line, in seconds per dispatch.
 targetInterval:45,
 minHeight:48,
 page:'DemonDrop.html'
})
