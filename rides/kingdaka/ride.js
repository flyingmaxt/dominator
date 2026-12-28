// Ka's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const kingdaka=addRide({
 id:'kingdaka',name:'Kingda Ka',park:'Six Flags Great Adventure',
 crew:'Kingda Ka',
 teaser:'The 456 ft launched coaster: four trains, two stations, a hydraulic winch to 128 mph, two track switches, and now and then a train that does not make it over the top.',
 units:['Kingda Ka'],
 posts:{
  'ka.att':{tower:0,role:'attendant',name:'Station panel · Kingda Ka',short:'Station KA'},
  'ka.op':{tower:0,role:'operator',name:'Launch operator · Kingda Ka',short:'Launch KA'}
 },
 path:['ka.att','ka.op'],
 // The simulated crew's pace with a full line and four trains, in seconds per
 // train, measured (kingdaka-tests.mjs).
 targetInterval:56,
 minHeight:54,
 page:'KingdaKa.html'
})
