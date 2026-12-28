// The locks of the gates round Superman (fences.js says where they are,
// engine/gates.js how they are worked). There is no trapped key on this ride:
// the gates to where trains run have bolts that let go only while the ride is
// locked out, or, at the two ends of the platform, while the operator has it
// stopped for one of the panels out there; the rest are padlocks and door locks
// for the keys on the ring. All of it is an estimate (REALISM.md).
import {gates,gateById,inWest,inTurns} from './fences.js'
import {step} from './walk.js'
import {ground} from './track.js'
import {makeGates} from '../../engine/gates.js'
import {together} from '../../engine/repair.js'
export {lockWork,opensAt} from '../../engine/gates.js'

// What stands between the platform and a place, for whoever goes there at once.
const ways={drive:['lift'],foot:['lift'],lift:['lift'],top:['lift'],brakes:['rear'],transfer:['rear'],svc:['mcbr','cage'],pit:['mcbr'],ground:[],room:['power'],bay:['yard'],deck:['yard'],stores:['yard','stores']}
const core=makeGates({gates,gateById,ways,walk:step,room:'power'}),ends=new Set(['lift','liftX','rear','rearX'])
export const {wayTo}=core,installGates=core.install
export const gateMethods=together(core.methods,{
 lockWhy(g){
  if(g.lock!=='guard')return null
  if(ends.has(g.id)?this.mayEnter(this.me):this.isolated)return null
  return 'The bolt is held while trains can be sent. '+this.isolateWhy
 },
 // Under the pretzel loop, the service brake or the turns, where only somebody
 // behind their own lock is.
 inField(o=this.mech){return Math.abs((o.y??P0)-ground(o.x,o.z))<1&&(inWest(o.x,o.z)||inTurns(o.x,o.z))}
})
const P0=99
