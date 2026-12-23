// Hydra's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const hydra=addRide({
 id:'hydra',name:'Hydra the Revenge',park:'Dorney Park',
 crew:'Hydra',
 teaser:'The floorless coaster: eight rows, a floor that drops away, harness checks from both sides and the block desk.',
 units:['Hydra'],
 posts:{
  'hy.att':{tower:0,role:'attendant',name:'Load attendant · Hydra',short:'Attendant HY'},
  'hy.op':{tower:0,role:'operator',name:'Operator · Hydra',short:'Operator HY'}
 },
 path:['hy.att','hy.op'],
 // The simulated crew's pace with a full line, in seconds per dispatch,
 // measured (hydra-tests.mjs). The published 1,245 riders an hour would be a
 // dispatch about every 93 s.
 targetInterval:112,
 minHeight:54,
 page:'Hydra.html'
})
