// A power room and its row of cabinets in plan, DOM-free: where each door hangs
// and swings, where a person stands to open it, to look in and to push it shut.
// The room has its own plan: the cabinets along one long wall with their fronts
// to +z, the door in the wall at +x. at: where that plan's zero is in the ride's
// axes; half: the room stands turned half round there.
//  cabinets: [{id,kind,x,w,name,text}] in the order they go on, from the door
//   inward; x: the middle in the plan, w: width; kind: main, plc, lift, bank, air.
//  doors: by id [flange, swing]. A door is hinged at left on the front. flange:
//   the width of the fixed strip beside it that carries the disconnect, 0: it
//   goes through the door; swing: how far one opens before it meets what is on
//   its neighbor.
export function switchPlan({plan,at,half=false,cabinets,doors}){
 const k=half?-1:1,turned=p=>({...p,x:at.x+k*p.x,z:at.z+k*p.z})
 const cab=Object.fromEntries(cabinets.map(c=>{
  const [flange,swing]=doors[c.id],left=c.x-c.w/2+.004,right=c.x+c.w/2-.004
  return [c.id,{...c,flange,swing,left,right,door:right-flange-left-.002,switchX:flange?right-(c.kind==='plc'?.146:.1):right-.12}]
 }))
 const stand=(x,z)=>({...turned({x,z}),y:plan.floor}),order=(a,b)=>a<b?[a,b]:[b,a]
 const [x0,x1]=order(at.x+k*plan.x0,at.x+k*plan.x1),[z0,z1]=order(at.z+k*plan.z0,at.z+k*plan.z1),[d0,d1]=order(at.z+k*plan.door.z0,at.z+k*plan.door.z1),wall=at.x+k*plan.wall
 return {
  cab,turned,
  // The open door seen from above, from its hinge to its edge.
  leaf:id=>{const c=cab[id];return [{x:c.left,z:plan.front},{x:c.left+c.door*Math.cos(c.swing),z:plan.front+c.door*Math.sin(c.swing)}]},
  // To open one, clear of its swing; to look in; to push it shut; and the row in
  // front that passes any of them.
  doorSpot:id=>stand(Math.min(cab[id].right+.02,plan.x1-.5),plan.front+.68),
  lookSpot:id=>stand(cab[id].left+cab[id].door/2,plan.front+(cab[id].kind==='plc'?.86:.8)),
  shutSpot:id=>stand(Math.max(cab[id].left,plan.x0+.5),plan.front+1.15),
  clearZ:turned({x:0,z:plan.front+1.2}).z,
  cabinetSpot:id=>stand(cab[id].x,plan.front+.62),
  // The same room where it stands: x0 to x1 inside, out to the door's face.
  room:{x0,x1,z0,z1,floor:plan.floor,ceil:plan.ceil,front:at.z+k*plan.front,wall,door:{x:wall,z0:d0,z1:d1}}
 }
}
// The cabinets' doors for a ride with cabDoors, supply and tell. The PLC's opens
// at any time; the 480 volt ones are held shut by their disconnect while it is
// ON. One stands open at a time: the next one would hit it.
export const doorMethods=cabinets=>({
 // Returns why not, or null.
 cabinetDoor(id,value){
  const d=this.cabDoors,open=value??!d[id];if(!(id in d)||open===d[id])return null
  if(open&&this.field?.kind.startsWith('cabinets'))return 'Maintenance is working at the cabinets.'
  if(open&&id!=='plc'&&this.supply[id])return 'The door is interlocked with its disconnect. Turn the '+cabinets.find(c=>c.id===id).text+' OFF to open it.'
  if(open)for(const k in d)if(d[k]){d[k]=false;this.event('cabinetShut')}
  d[id]=open;this.event(open?'cabinetOpen':'cabinetShut');return null
 },
 shutCabinet(id){if(this.cabDoors[id])this.cabinetDoor(id,false)},
 get openCabinet(){return cabinets.find(c=>this.cabDoors[c.id])?.id??null}
})
