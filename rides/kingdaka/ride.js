// Ka's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const kingdaka=addRide({
 id:'kingdaka',name:'Kingda Ka',park:'Six Flags Great Adventure',
 crew:'Kingda Ka',
 teaser:'The tallest and fastest: four trains on two station tracks, a hydraulic winch, 128 mph in 3.5 seconds, 456 ft up, and now and then a train that comes back.',
 units:['Kingda Ka'],
 posts:{
  'ka.att':{tower:0,role:'attendant',name:'Station operator · Kingda Ka',short:'Station KA'},
  'ka.op':{tower:0,role:'operator',name:'Launch operator · Kingda Ka',short:'Launch KA'}
 },
 path:['ka.att','ka.op'],
 // The simulated crew's pace with a full line, in seconds per train,
 // measured (kingdaka-tests.mjs).
 targetInterval:60,
 minHeight:54,
 page:'KingdaKa.html'
})
