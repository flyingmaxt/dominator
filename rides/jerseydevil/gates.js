// The locks of the gates round Jersey Devil Coaster (fences.js says where they
// are, engine/gates.js how they are worked). The trapped key is the PROSAFE KEY.
// The two gates at the ends of the platform are guards; the rest are padlocks
// and door locks for the keys on the ring. All of it is an estimate
// (REALISM.md).
import {gates,gateById,inRing,inPen} from './fences.js'
import {step} from './walk.js'
import {makeGates} from '../../engine/gates.js'
import {together} from '../../engine/repair.js'
export {lockWork,opensAt} from '../../engine/gates.js'

// What stands between the platform and a place, for whoever goes there at once.
const ways={lift:['lift'],top:['lift'],brakes:['rear'],table:['rear'],motor:['drive'],block:['mcbr','cage'],room:['power'],bay:['stores'],stores:['stores']}
const core=makeGates({gates,gateById,ways,walk:step,room:'power',trapped:'PROSAFE KEY'})
export const {wayTo}=core,installGates=core.install
export const gateMethods=together(core.methods,{
 lockWhy(g){
  if(g.lock==='prosafe'){
   if(this.keyIn)return 'The PROSAFE KEY is in the '+gateById[this.keyIn].short+'. It comes out when that one is shut and locked.'
   if(!this.keyMine)return 'This lock takes the PROSAFE KEY. '+(this.hands?'Turn it OFF on the panel and take it with you.':'Ask for it at the booth.')
  }
  if(g.lock==='guard'&&!this.mayEnter())return 'The bolt is held while trains can be sent: '+this.outsideBlock.toLowerCase()+'. '+(this.hands?'PROSAFE KEY to OFF and take it with you.':'Get the PROSAFE KEY at the booth first.')
  return null
 },
 // Inside the ring or the pen, where only somebody with the key is.
 inField(o=this.mech){return (o.y??9)<1&&(inRing(o.x,o.z)||inPen(o.x,o.z))}
})
