// El Toro's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const eltoro=addRide({
 id:'eltoro',name:'El Toro',park:'Six Flags Great Adventure',
 crew:'El Toro',
 teaser:'The Intamin wooden coaster: eighteen rows, lap bars and belts checked from both sides, a cable lift with a catch car and the control desk.',
 units:['El Toro'],
 posts:{
  'et.att':{tower:0,role:'attendant',name:'Rear load attendant · El Toro',short:'Attendant ET'},
  'et.op':{tower:0,role:'operator',name:'Operator · El Toro',short:'Operator ET'}
 },
 path:['et.att','et.op'],
 // The simulated crew's pace with a full line, in seconds per dispatch,
 // measured (eltoro-tests.mjs).
 targetInterval:95,
 minHeight:48,
 page:'ElToro.html'
})
