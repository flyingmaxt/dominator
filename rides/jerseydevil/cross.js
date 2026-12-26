// Crossing the track on Jersey Devil Coaster's platform (the player's own
// procedure): whoever wants to cross signals the operator; the operator shows
// both hands off the panel; they cross; the hands go back once they are over.
// DOM-free; mixed into the ride like platform.js.
//
// It goes for the simulated crew and for the player at every post: an
// attendant or maintenance asks and waits for the hands, the operator looks
// that nothing rolls toward that place and lifts them. What makes the crew
// cross, how often and the look before it are estimates (REALISM.md).
import {feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {station} from './platform.js'
import {P,half,sAt,wrap,L} from './track.js'

const abs=Math.abs,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),near=new Set(['station','pre','launch','turn','brakes'])
const edgeZ=[-.95,.98],reach={x0:-14.4,x1:5.4},over=.66,margin=5
// Up over the rail in the middle of it.
export const hump=z=>P+.13*Math.max(0,1-(z/.36)**2)
const errands=[
 [['A phone was left in the bin on the load side. It goes over to the exit.','A guest at the exit is missing a hat: it lies on the load side.','The height stick goes over to the unload side.'],'Load'],
 [['Glasses were found on the exit side. They go over to the entrance.','The unload side brings the spare radio pouch and the gloves over.'],'Unload']
]
// Off the ride's own chance numbers, so that a shift plays the same with it.
const pick=(s,n)=>{const v=Math.sin(s.time*3.17+s.crossed*7.7)*43758.5453;return (v-Math.floor(v))*n}
export function installCross(s){Object.assign(s,{passage:null,handsOff:{on:false,at:-9},crossed:0,nextCross:400+(s.seedValue%400)})}
export const crossMethods={
 // Whether the slot is empty at x, and how long until a train rolls there, s.
 // Taken as rolling (all), also when the station stands just now.
 slotAt(x,all=false){
  let eta=1e9,clear=true;const s=sAt(x)
  for(const t of this.onTrack){
   if(!near.has(t.phase))continue
   const d=wrap(s-t.s+L/2)-L/2;if(abs(d)<half+.75){clear=false;continue}
   if(d<=0||d>70)continue
   const v=Math.max(abs(t.v),all?['station','pre','launch'].includes(t.phase)?.45:1.3:this.stationOn&&t.phase!=='brakes'?.45:0);if(v>.01)eta=Math.min(eta,(d-half-.75)/v)
  }
  return {clear,eta}
 },
 crossSafe(x,left=margin){const q=this.slotAt(x);return q.clear&&q.eta>left},
 // The nearest place along the edge that stays empty for the way there, the
 // sign and the steps over.
 gapFrom(x0,most=9){
  let best=null,bd=most;for(let x=reach.x0+.6;x<=reach.x1;x+=.6){const d=abs(x-x0);if(d>=bd)continue;const q=this.slotAt(x,true);if(q.clear&&q.eta>d/1.5+7.5){best=x;bd=d}}
  return best
 },
 get crosser(){const c=this.passage;return !c?null:c.by==='mech'?this.mech:this.crews[c.by]},
 // The player may ask: on the platform, at the edge, with no train there.
 get mayAsk(){
  const o=this.role==='maintenance'?this.fitter:this.role==='attendant'?this.crews[this.playerCrew]:null
  return !!o&&!this.passage&&abs((o.y??P)-P)<.3&&o.x>reach.x0-.5&&o.x<reach.x1+.5&&abs(o.z)<1.75&&!o.action&&this.slotAt(o.x).clear
 },
 askCross(){
  if(this.passage?.mine){this.dropCross();return true}
  if(!this.mayAsk)return false
  const mech=this.role==='maintenance',o=mech?this.fitter:this.crews[this.playerCrew]
  this.passage={by:mech?'mech':this.playerCrew,mine:true,x:clamp(o.x,reach.x0,reach.x1),side:o.z>0?1:0,phase:'ask',at:this.time};o.heading=o.z>0?Math.PI:0
  if(!mech)Object.assign(o,{signal:'cross',signalAt:this.time});this.event('button');return true
 },
 dropCross(){const c=this.crosser;if(c?.signal==='cross')c.signal=null;this.passage=null;if(this.role!=='operator')this.handsOff={on:false,at:this.time}},
 // The operator's hands: up and clear of the panel, or back on it.
 // Whatever is pressed brings them back; a stop is what they are there for.
 showHands(on=!this.handsOff.on,stop=false){
  if(on===this.handsOff.on)return false
  if(on&&this.role==='operator'&&(abs(this.op.x-station.console.x)>.8||abs(this.op.z-station.console.z)>.8)){this.tell('Stand at the panel: they have to see both hands clear of it.');return false}
  if(on)this.release('opAck')
  this.handsOff={on,at:this.time}
  if(!on&&!stop&&this.role==='operator'&&this.passage?.phase==='go')noteConduct(this,'handsBack','','operator')
  return true
 },
 // The strip across the slot the player walks over.
 crossLane(){
  const c=this.passage,lane=(x,w)=>[{x0:x-w,x1:x+w,z0:-.8,z1:.86,level:(x,z)=>hump(z)}]
  if(c?.mine&&c.phase!=='ask')return lane(c.x,.5)
  // With the key in the pocket nothing rolls: nobody has to show anything.
  if(this.keyMine&&this.role==='maintenance'&&this.fitter.x<reach.x1&&this.fitter.x>reach.x0&&abs((this.fitter.y??P)-P)<.3&&this.slotAt(this.fitter.x).clear)return lane(this.fitter.x,.4)
  // The operator away from the panel: nobody can press anything, so all it
  // takes is a station that stands.
  if(this.role==='operator'&&!this.stationOn&&abs(this.op.y-P)<.3&&this.op.x<reach.x1&&this.op.x>reach.x0&&this.slotAt(this.op.x).clear)return lane(this.op.x,.4)
  return []
 },
 passStep(dt){
  const c=this.passage,o=this.crosser,ai=this.role!=='operator',h=this.handsOff
  if(!c){
   if(h.on&&ai&&this.time-h.at>.4)this.showHands(false)
   if(this.time>this.nextCross)this.startErrand()
   return
  }
  if(this.evac||this.closing&&!c.mine&&c.phase==='walk'){this.dropCross();return}
  // ---- Whoever crosses.
  const z=o.z,far=c.side?z<-over:z>over
  if(!c.mine){
   if(c.phase==='walk'){if(!o.path.length&&!o.action){o.heading=c.side?Math.PI:0;Object.assign(o,{signal:'cross',signalAt:this.time});c.phase='ask';c.at=this.time}return this.crossLook(ai)}
   if(c.phase==='ask'){
    // The arm down while a train rolls past.
    const clear=this.slotAt(c.x).clear;if(!clear)o.signal=null;else if(o.signal!=='cross')Object.assign(o,{signal:'cross',signalAt:this.time})
    if(h.on&&this.time-h.at>.55&&this.crossSafe(c.x,3.4)){c.phase='go';o.signal=null;o.path=[{x:c.x,z:edgeZ[1-c.side]}]}
    else if(c.back&&!h.on&&!this.crossSafe(c.x)&&this.time-(c.look??0)>2.5){
     // Back wherever the next gap is.
     c.look=this.time;const x=this.gapFrom(o.x,7);if(x!=null&&abs(x-c.x)>.5){o.signal=null;c.x=x;c.phase='walk';this.walk(o,x,edgeZ[c.side]-(c.side?-.12:.12),c.side?Math.PI:0)}
    }
    else if(!c.back&&this.time-c.at>25||this.time-c.at>150){o.signal=null;this.passage=null;this.nextCross=this.time+400;return}
   }
   if(c.phase==='go'){o.y=hump(o.z);if(!o.path.length){o.y=P;c.phase='over';c.at=this.time;this.crossed++}}
   if(c.phase==='over'&&this.time-c.at>.6&&!h.on){
    // Over there for a moment, then back the same way.
    if(c.back){this.passage=null;this.nextCross=this.time+900+pick(this,900);o.path=[]}
    else if(this.time-c.at>3.4)this.passage={by:c.by,x:c.x,side:1-c.side,phase:'ask',at:this.time,back:true},Object.assign(o,{signal:'cross',signalAt:this.time,heading:c.side?0:Math.PI})
    else if(this.time-c.at>1.6)o.heading=c.side?-.6:Math.PI-.6
   }
  }else{
   if(far){this.crossed++;if(o.signal==='cross')o.signal=null;this.passage=null;return}
   if(abs(z)>.6&&(abs(o.x-c.x)>1.5||abs(z)>2.2)||c.by!=='mech'&&c.phase==='ask'&&o.signal!=='cross'){this.dropCross();return}
   if(c.phase!=='go'&&!this.slotAt(c.x).clear){this.tell('A train rolls in. Step back and ask again when the place in front of you is empty.');this.dropCross();return}
   if(abs(z)<.62){c.phase='go';if(o.signal==='cross')o.signal=null}
   else if(h.on&&this.time-h.at>.45)c.phase='clear';else if(c.phase==='clear')c.phase='ask'
  }
  this.crossLook(ai)
 },
 // The simulated operator: a look along the track, then both hands up. A gap
 // that is too short is waited for; after a while the station stands for it.
 crossLook(ai){
  const c=this.passage,h=this.handsOff;if(!c)return
  const q=this.slotAt(c.x),out=abs(this.crosser.z)<.62&&c.phase==='go'
  if(out&&this.stationOn&&(!q.clear||q.eta<1.6)){this.press('stationStop');if(!ai)noteConduct(this,'crossUnsafe','','operator')}
  if(!ai)return
  if(c.phase==='ask'&&!h.on&&this.time-c.at>.9){
   if(q.clear&&q.eta>margin+1){if(this.desk.opAck)this.release('opAck');this.showHands(true)}
   else if(q.clear&&this.stationOn&&this.time-c.at>(c.mine?1.5:6)&&!this.trains.some(t=>t.phase==='launch'))this.press('stationStop')
  }
  if(h.on&&!out&&c.phase!=='over'&&(!q.clear||q.eta<3))this.showHands(false)
  if(h.on&&c.phase==='over'&&this.time-c.at>.5)this.showHands(false)
 },
 // Something has to go to the other side: over in a gap between two trains, back
 // in the next one.
 startErrand(){
  this.nextCross=this.time+2
  // Nothing gets lost on a day without guests who forget things.
  if(!(this.issueRate>.01))return
  if(!this.run||!this.opened||this.closed||this.closing||this.evac||this.weatherHold||this.over||this.crews.length<3||this.activeFaults.length||this.crews.some(c=>c.signal&&c.signal!=='clear'))return
  const c=this.crews.find(c=>!c.player&&c.jobs.length===1&&c.jobs[0]==='group'&&!c.action&&!c.task&&!c.goal&&!c.signal&&!c.path.length);if(!c||this.walkers.some(w=>w.state==='board'&&w.stage===0))return
  const l=errands[c.side],x=this.gapFrom(c.x);if(x==null)return
  this.passage={by:c.i,x,side:c.side,phase:'walk',at:this.time};this.walk(c,x,edgeZ[c.side]-(c.side?-.12:.12),c.side?Math.PI:0)
  feed(this,l[0][Math.floor(pick(this,l[0].length))],{who:l[1]})
 }
}
