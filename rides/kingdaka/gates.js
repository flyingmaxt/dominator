// The locks of the gates round Kingda Ka (fences.js says where they are,
// engine/gates.js how they are worked): the ones to where trains run have bolts
// that let go only while the ride is locked out, or, at the two ends of the
// middle platform, while the operator has it stopped; the rest are padlocks and
// door locks for the keys on the ring. All of it is an estimate (REALISM.md).
import {gates,gateById,inLaunch,inRear} from './fences.js'
import {step} from './roam.js'
import {ground,storage} from './track.js'
import {makeGates} from '../../engine/gates.js'
import {together} from '../../engine/repair.js'
export {lockWork,opensAt} from '../../engine/gates.js'

// What stands between the platform and a place, for whoever goes there at once.
const ways={front:['front'],launch:['launch'],fins:['launch'],pulley:['launch'],rear:['rear'],brakes:['brakes','cage'],turn:['brakes','cage'],bay:['yard'],stores:['stores'],room:['yard','power'],hall:['road','hall'],tower:['road'],top:['road','lift'],transfer:['right']}
const core=makeGates({gates,gateById,ways,walk:step,room:'power'}),ends=new Set(['front','frontX','rear','rearX'])
export const {wayTo}=core,installGates=core.install
export const gateMethods=together(core.methods,{
 lockWhy(g){
  if(g.lock!=='guard')return null
  if(ends.has(g.id)?this.mayEnter(this.me):this.isolated)return null
  return 'The bolt is held while trains can be sent. '+this.isolateWhy
 },
 // On the ground along the launch track or round the turn, where only somebody
 // behind their own lock is.
 inField(o=this.mech){return Math.abs((o.y??99)-ground(o.x,o.z))<1&&(inLaunch(o.x,o.z)||inRear(o.x,o.z))}
})
