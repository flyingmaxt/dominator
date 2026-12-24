// Jersey Devil Coaster's entry in the shared career.
import {addRide} from '../../engine/career.js'
export const jerseydevil=addRide({
 id:'jerseydevil',name:'Jersey Devil Coaster',park:'Six Flags Great Adventure',
 crew:'Jersey Devil',
 teaser:'The single-rail RMC Raptor: twelve riders in single file, a station the trains roll through without stopping, and up to four trains on the go.',
 units:['Jersey Devil Coaster'],
 posts:{
  'jd.att':{tower:0,role:'attendant',name:'Load check attendant · Jersey Devil Coaster',short:'Attendant JD'},
  'jd.op':{tower:0,role:'operator',name:'Operator · Jersey Devil Coaster',short:'Operator JD'}
 },
 path:['jd.att','jd.op'],
 // The simulated crew's pace with a full line, in seconds per train, measured
 // (jerseydevil-tests.mjs).
 targetInterval:52,
 minHeight:48,
 page:'JerseyDevil.html'
})
