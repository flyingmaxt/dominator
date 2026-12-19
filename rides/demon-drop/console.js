// Demon Drop's operator console, laid out after a photograph of the real panel:
// a green sheet on a white desk, a red keyed block top left, a yellow e-stop
// block top right, an Allen-Bradley PanelView Plus 1000 in the middle and a row
// of car buttons along the bottom. Labels are as photographed. What each
// control does beyond its label, and the screen pages, are reconstructions.
// The desk itself is 3D (desk.js). The side panel is a straight-on render of
// the same model into this canvas; pointing at it works the 3D controls.
export const consoleHTML=`<div class="ddc" id="ddc"><canvas id="ddPlate" role="img" aria-label="Operator desk"></canvas></div>`
export const consoleCSS=`
.ddc{position:relative;aspect-ratio:800/440;background:#ced5db;border-radius:5px;box-shadow:0 4px #7c8589,0 9px 19px #0006;overflow:hidden}
#ddPlate{position:absolute;inset:0;width:100%;height:100%;touch-action:none}
`

// Lamp states: flash when the action is available, steady while it is active.
export function lamps(s){
 const held=s.stationCars
 const L={
  ack:{flash:s.alarm},
  reset:{flash:s.tripped&&!s.estop&&!s.lockout&&s.parkEnable},
  rideStart:{on:s.rideOn,flash:!s.rideOn&&s.run},
  rideStop:{on:!s.rideOn},
  stationStart:{on:s.stationOn,flash:!s.stationOn&&s.run},
  stationStop:{on:!s.stationOn}
 }
 for(const k of [0,1,2]){
  const c=held[k]
  L['dispatch'+k]={on:s.time<(s.dispatchUntil?.[k]??-1),flash:s.canDispatch(k)}
  // Released and still open: steady. Locked with riders back, or locked and empty: flash.
  const needs=!!c&&c.seats.some(x=>x.locked)
  L['release'+k]={on:s.releasing(c),flash:needs&&s.run}
 }
 return L
}
