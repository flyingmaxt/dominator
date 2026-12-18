// Guest traits shared by every ride. Repeatable per id, independent of the
// equipment fault draws, so a replayed seed meets the same people.
export function profile(id,party){
 const u=k=>{const a=Math.sin((id+19)*37.71+k*147.81)*21945;return a-Math.floor(a)}
 return {heightIn:Math.round(48+u(1)*28),fear:u(2),patience:45+u(3)*145,cooperation:u(4),
  excitement:u(5),repeat:id>65&&u(6)<.24,preferredFace:party%4,pace:1.35+u(7)*.42}
}
// What the attendant sees with the guest standing at the height marker.
export function heightLook(inches,min=48){
 const d=inches-min,bar=min+' in bar'
 return d<=-2?'Head clearly below the '+bar:d===-1?'Top of head about an inch under the bar':d===0?'Head just touches the bar':d===1?'Head just clears the bar':'Head well above the bar'
}
