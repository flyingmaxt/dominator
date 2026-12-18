// The Dominator's entry in the shared career: its posts, training order and pace.
import {addRide} from '../../engine/career.js'
export const dominator=addRide({
 id:'dominator',name:'Dominator',park:'Dorney Park',
 crew:'the two Dominator towers',
 teaser:'A season on the towers: training, sign-offs, rotations and evaluations.',
 units:['Space Shot','Turbo Drop'],
 // Post keys predate the registry and stay unprefixed so saved careers load.
 posts:{
  att0:{tower:0,role:'attendant',name:'Load attendant · Space Shot',short:'Attendant T1'},
  att1:{tower:1,role:'attendant',name:'Load attendant · Turbo Drop',short:'Attendant T2'},
  op0:{tower:0,role:'operator',name:'Booth operator · Space Shot',short:'Operator T1'},
  op1:{tower:1,role:'operator',name:'Booth operator · Turbo Drop',short:'Operator T2'}
 },
 path:['att0','att1','op0','op1'],
 // The pace the simulated crew holds with a full queue, in seconds per dispatch.
 targetInterval:165,
 minHeight:48,
 page:'Dominator.html'
})
