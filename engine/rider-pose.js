import {Vector3} from 'three'
import {lookFor,standPose,walkPose,idle,blendHands} from './people.js'
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}

// Seat space for an over-the-shoulder harness seat: hips over the pan near
// y .95, the harness hinge at (0, 1.69, .105) unless the ride's harness
// gives its own, legs hanging forward (+z).
const V=(...a)=>new Vector3(...a),pi=Math.PI
// Solve the two arm segments about an outward elbow pole. Targets use
// the same hinge and belt transforms as the seat hardware, in seat space.
const axisBack=V(-1,0,0),axisAcross=V(1,0,0)
export function tongue(q,side=0){
 return V(side*.106,-.155+.366*q,.018+.056*(1-q)+.172*Math.sin(pi*q))
}
// A ride can supply the profile of its own moving grips and buckle, and
// for a seat with a crotch horn, the seated feet's spread (feet, in m
// either side) and the knees' outward pole (splay). hip and foot, [y, z],
// place its hip joints and hanging ankles. bar gives the grips' thickness (r,
// radius), how far they lie askew in the palm (slant), the way the palm faces
// before the wrist eases (palm), and the elbow's side. rake: how far the seat
// leans back, slouch: how much further the rider does; the head stays up all
// the same. sole, [pitch, yaw outward]: feet that stand on something, set flat
// on it. elbow {lap, grip}: which way each elbow points, [out, up, forward].
// chin: how far the head comes forward off the seat's headrest.
const defaultHinge=V(0,1.69,.105)
const defaultHarness={
 gripCentre:d=>V(.208*d,-.339,.524),
 gripAxis:()=>V(0,-.95,.31),
 bar:{r:.02},
 tongue
}
const elbowAt=(harness,on,d)=>{const e=harness.elbow;return e&&V(...e.lap).lerp(V(...e.grip),on).multiply(V(d,1,1))}
// A rider in seat space: seated with the legs hanging and the hands on the
// harness, standing and walking on the ramp, or blending between the two while
// climbing in and out. Hand targets use the same hinge and belt transforms as the
// seat hardware.
const seatFoot=V(),standFoot=V(),hangHand=V()
export function poseRider(fig,o){
 const w=o.walk,harness=o.harness??defaultHarness
 if(o.size){fig.setVariant(o.size.variant);fig.root.scale.set(...o.size.scale)}else fig.setVariant(lookFor(o.ticket,o.p))
 const s=fig.height/1.75
 fig.mesh.visible=!o.hidden
 fig.root.position.set(0,(o.floorOffset??-.062)*w,.29+(o.standTravel||0)*w)
 // Seat space into the figure's own, whatever its size.
 const off=fig.root.position,size=fig.root.scale,own=v=>v.sub(off).divide(size),shoulderY=fig.rest[6].y
 const held=o.prop
 const does=o.hands?'sit:'+o.hands.L+o.hands.R:'sit'
 fig.transitionTo(o.raise?'raise':held?'carrying':w>.995?(o.moving?'walk':'stand'):does,o.t,o.ticket,o.hands?.5:.28)
 fig.hold(held||null)
 if(fig.props)fig.props.obj.visible=!o.hidden
 if(w>.995){
  const look=o.look||0
  if(o.moving)walkPose(fig,o.phase,1,{lean:o.lean,look})
  else standPose(fig,o.t,o.ticket,{lean:o.lean,look,arms:held?{R:{hand:V(-.17*s,shoulderY-.46*s,.24),elbow:V(-.6,-.6,-.3),fingers:'phone'},L:{swing:.02,out:.02}}:undefined})
  return
 }
 const thigh=fig.at('thigh.L').sub(fig.rest[0])
 const [hipY,hipZ]=harness.hip??[.946,.31],[footY,footZ]=o.foot??harness.foot??[.47,.78]
 const seated=own(V(0,hipY,hipZ)).setX(0).sub(thigh.clone().setX(0))
 const hips=seated.lerp(fig.rest[0].clone().setY(fig.rest[0].y-.02),w)
 const legs={},arms={}
 for(const [k,d] of [['L',1],['R',-1]]){
  own(seatFoot.set(d*(harness.feet??.13),footY,footZ))
  standFoot.set(d*Math.abs(thigh.x)*.85,fig.rest[11].y,fig.rest[11].z+.02)
  if(o.swing){
   seatFoot.z+=(o.swing+d*(o.kick||0))*(1-w)
   seatFoot.y+=o.swing*o.swing
  }
  legs[k]={foot:seatFoot.clone().lerp(standFoot,w),knee:V(d*(harness.splay??.08),.7*(1-w),1).normalize(),toe:.25*(1-w),sole:harness.sole&&[harness.sole[0]*(1-w),d*(harness.sole[1]*(1-w)+.13*w)]}
  const b=o.slot,attach=b?.thread||0,buckleHand=d===(b?.hand??1)
  const turn=o.turn??(o.bar-1)*1.34,axisX=harness.way===-1?axisBack:axisAcross
  // Stay in contact at the actual angle, including a short ratchet stop
  // and the attendant's tug. Only the buckle hand lets go to thread it.
  const closed=smooth(((b?.bar??o.bar)-.67)/.28)
  const hold=Math.max(b?.reach||0,closed)*(1-w)
  // hands: what each is doing once the restraint is down: on its grip,
  // resting on a thigh ('lap') or in the air ('up').
  const want=o.hands?.[k]
  if(want==='up'&&hold>.5){
   const wave=.05*Math.sin(o.t*5.3+o.ticket+d)
   arms[k]={hand:V(d*(.25+.03*Math.sin(o.ticket*3+d))*s+wave*.4,shoulderY+(.43+wave*.5)*s,(.1+.05*Math.sin(o.ticket+d))*s),fdir:V(-d*.08,1,.1),palm:V(-d*.35,0,1),elbow:V(d*.9,-.3,-.2),lift:.24,forward:.08,fingers:'open'}
   // Beside a restraint over the shoulders: the upper arm out from under it,
   // the forearm up through the gap to the next seat's (lane, from the middle).
   if(harness.lane){
    const from=fig.joint('upperarm.'+k,V()),up=fig.len['upperarm.'+k],fore=fig.len['forearm.'+k],dx=Math.min(.8*up,harness.lane/size.x-Math.abs(from.x)),dy=-.34*up
    const bend=V(from.x+d*dx,from.y+dy,from.z+Math.sqrt(up*up-dx*dx-dy*dy)),a=arms[k]
    a.hand=V(bend.x+wave*.12,bend.y+fore*.955,bend.z+fore*(.24+wave));a.elbow=bend.clone().sub(from.clone().add(a.hand).multiplyScalar(.5));a.fdir=V(0,1,.18);a.lift=.04;a.forward=.12
   }
   continue
  }
  // Lying face down (harness.hang: which way is down, up and forward in seat
  // space): arms left to hang beside the restraint, swaying a little.
  if(want==='hang'&&hold>.5){
   const from=fig.joint('upperarm.'+k,V()),r=(fig.len['upperarm.'+k]+fig.len['forearm.'+k])*.97,[hy,hz]=harness.hang??[-.6,.8],sway=.06*Math.sin(o.t*2.1+o.ticket+d)+.03*Math.sin(o.t*5.7+o.ticket*2),x=d*Math.min(.32,(harness.lane??.33))/size.x-from.x
   const l=Math.sqrt(Math.max(.01,r*r-x*x))
   arms[k]={hand:V(from.x+x,from.y+l*(hy-sway*hz),from.z+l*(hz+sway*hy)),fdir:V(d*.05,hy-.1,hz),palm:V(-d*.8,-.3*hz,.3*hy),elbow:V(d*.5,.3,-.6),lift:.06,forward:.24,fingers:'relaxed'}
   continue
  }
  // Clapping, in front of the restraint.
  if(want==='clap'&&hold>.5){
   const c=Math.abs(Math.sin(o.t*7.5+o.ticket))
   arms[k]={hand:V(d*(.035+.085*c)*s,shoulderY-(.03+.02*c)*s,(harness.clap??.47)*s),fdir:V(-d*(.22-.3*c),.85,.42),palm:V(-d,-.05,.1),elbow:V(d*.95,-.5,-.15),lift:.12,forward:.16,fingers:'open'}
   continue
  }
  const on=want==='lap'?0:hold*(1-attach*(buckleHand?1:0))
  const handle=harness.gripCentre(d,o.along).applyAxisAngle(axisX,turn).add(harness.hinge||defaultHinge);own(handle)
  const lap=own(V(.22*d,1.018+.009*Math.sin(o.ticket+o.t+d),.614))
  if(attach&&buckleHand){
   if(b.target){
    // Keep the actual grip centre on the tongue, not the wrist.
    handle.lerp(own(b.target.clone()),attach)
   }else lap.lerp(own(harness.tongue(b.belt).add(V(.066,.788,.648))),attach)
  }
  // A ride may say where hands rest once its restraint is down.
  const perch=harness.rest?.(d,turn),settle=perch?.w||0
  if(settle)lap.lerp(own(perch.at),settle)
  hangHand.set(d*.21*s,shoulderY-.5*s,.065)
  const rest=lap.lerp(hangHand,w)
  // Let each wrist approach around the outside of the pad. The fingers
  // only close during the last part of the approach.
  const approach=Math.sin(Math.PI*on)
  rest.x+=d*.105*approach;rest.z+=.115*approach
  const down=(1-w)*(1-(buckleHand?attach:0)),fingers=blendHands(blendHands('relaxed','lap',down),'open',smooth(on*2)),close=Math.max(smooth((on-.67)/.33),buckleHand?attach:0)
  const bar=harness.bar??defaultHarness.bar,thin=buckleHand&&b?.target?attach:0
  // Longer arms tuck lower so adjacent riders have room for their elbows.
  const tuck=smooth((fig.len['upperarm.'+k]-.228)/.035)
  arms[k]={hand:handle,from:rest,lap:down*(1-approach)*(1-settle),rest:settle?{fdir:perch.fdir.clone(),palm:perch.palm.clone()}:{fdir:V(-d*(.24-.14*w),-.3-.7*w,1-.78*w),palm:V(-d*(.18+.82*w),-1+w,-.12-.18*w)},mix:b?.target&&buckleHand?hold:on,
   bar:{r:bar.r+(.011-bar.r)*thin,slant:bar.slant??.12,free:.6*Math.max(0,on*2-1),scale:(size.x+size.y+size.z)/3},close,pinky:harness.gripAxis(d,o.along).applyAxisAngle(axisX,turn),
   palm:harness.palm?harness.palm(d,turn):V(-(bar.palm??.62)*d,0,-Math.sqrt(1-(bar.palm??.62)**2)).applyAxisAngle(axisX,turn),elbow:elbowAt(harness,on,d)??V(d*(.72-.43*tuck),-.87,-.55),
   lift:.36*on*smooth((handle.y-shoulderY+.1)/.48),forward:.13*on,fingers}
 }
 // Keep the other hand free to grip when a guest is carrying an item.
 if(held){
  const phone=held.includes('phone')
  arms.R={hand:o.raise?V(-.135*s,shoulderY+.04*s,.47*s):V(-.19*s,1.07,.425),
   elbow:V(-.58,-.8,-.18),fdir:V(.37,.84,.38),palm:V(.6,.22,-1),fingers:phone?'phone':'grip'}
 }
 const back=((harness.rake||0)+(harness.slouch||0))*(1-w)
 const life=idle(o.t,o.ticket),brace=Math.min(1,Math.abs(o.g-1)||0)
 fig.pose({...life,hips,blink:Math.max(life.blink,o.squint||0),pitch:-(.06+(harness.slouch||0))*(1-w),lean:o.lean,look:o.raise?-.14:o.look||0,
  neck:.4*back+(harness.chin||0)*(1-w),nod:.42*back+(o.nod||0)+(o.raise?-.08:.04)+.32*(o.slot?.thread||0)+.028*Math.sin(o.t*.85+o.ticket)+brace*.08,
  shrug:life.shrug+brace*.055,twist:life.twist*(1-brace),legs,arms})
}
