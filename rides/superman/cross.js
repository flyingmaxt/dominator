// Crossing the track on Superman's platform, by hand signal (the player's own
// procedure, given for the Jersey Devil Coaster next door): whoever wants to
// cross signals the operator; the operator shows both hands off the panel;
// they cross; the hands go back once they are over. DOM-free; mixed into the
// ride like platform.js.
//
// There is only one way over here: on the raised floor, between two cars of a
// parked train. With the floor away there is a pit. It goes for the simulated
// crew and for the player at either post. What makes the crew cross and how
// often are estimates (REALISM.md).
import {feed} from '../../engine/messages.js'
import {noteConduct} from '../../engine/conduct.js'
import {station,crewSeats} from './platform.js'
import {CARS,CAR,P,rowX,carBox,girth} from './track.js'

const abs=Math.abs
// The middle of each gap between the cars, and how much of it is the track.
export const gapX=Array.from({length:CARS},(_,i)=>rowX(i)+(carBox.front+CAR+carBox.back)/2)
export const middle=.46
const edge=1.55,wide=(CAR+carBox.back-carBox.front)/2-girth
const errands=[
 [['A bag was left at the queue gates. It goes over to the exit side.','A guest at the exit is missing a hat: it lies at the row 3 gate.','The height stick goes over to the exit side.'],'Load'],
 [['Glasses were left lying by the exit fence. They go over to the entrance.','The exit side brings the wipes and the gloves over.'],'Exit']
]
// Off the ride's own chance numbers, so that a shift plays the same with it.
const pick=(s,n)=>{const v=Math.sin(s.time*3.17+s.crossed*7.7)*43758.5453;return (v-Math.floor(v))*n}
export function installCross(s){Object.assign(s,{passage:null,handsOff:{on:false,at:-9},crossed:0,nextCross:500+(s.seedValue%700)})}
export const crossMethods={
 // The train stands, seats down, floor up, and nothing of it is about to move.
 get stands(){const t=this.stationTrain;return !!t&&!t.v&&this.floor>.995&&t.tilt<.01&&!this.sequence&&!this.arrival},
 get crosser(){const c=this.passage;return c?this.walkerOf(c.by):null},
 walkerOf(who){return who==='maintenance'?this.fitter:who==='op'?this.op:this.crews[who]},
 // Why somebody may not step into the middle of gap i, or null. who as in
 // walk.js: 'op' or an attendant's number.
 crossNo(who,i){
  const c=this.passage
  if(who==='op'||this.lockedOut?.(who))return null       // nobody at the panel, or the ride locked out
  if(c?.by===who&&c.r===i&&['clear','go'].includes(c.phase))return null
  return 'Cross the track only by hand signal: ask the booth (J) and wait until both hands are off the panel.'
 },
 get mayAsk(){
  const o=this.role==='attendant'?this.crews[this.playerCrew]:this.role==='maintenance'&&!this.isolated?this.fitter:null
  return !!o&&!this.passage&&this.stands&&!o.action&&!o.holding&&abs((o.y??P)-P)<.3&&abs(o.z)<2.3&&abs(o.z)>middle-.05&&this.gapAt(o.x)>=0
 },
 gapAt(x){return gapX.findIndex(g=>abs(x-g)<wide+.25)},
 askCross(){
  if(this.passage?.mine){this.dropCross();return true}
  if(!this.mayAsk)return false
  const by=this.role==='maintenance'?'maintenance':this.playerCrew,o=this.walkerOf(by),r=this.gapAt(o.x)
  this.passage={by,mine:true,r,x:gapX[r],side:o.z>0?1:0,phase:'ask',at:this.time};o.heading=o.z>0?Math.PI:0
  Object.assign(o,{signal:'cross',signalAt:this.time});this.event('thumb');return true
 },
 dropCross(){const c=this.crosser;if(c?.signal==='cross')c.signal=null;this.passage=null;if(this.role!=='operator'&&this.handsOff.on)this.handsOff={on:false,at:this.time}},
 // The operator's hands: up and clear of the panel, or back on it. Whatever
 // is pressed brings them back; an E-stop is what they are there for.
 showHands(on=!this.handsOff.on,stop=false){
  if(on===this.handsOff.on)return false
  if(on&&this.role==='operator'&&(abs(this.op.x-station.console.x)>.95||abs(this.op.z-station.console.z)>.75)){this.tell('Stand at the panel: they have to see both hands clear of it.');return false}
  this.handsOff={on,at:this.time}
  if(!on&&!stop&&this.role==='operator'&&this.passage?.phase==='go')noteConduct(this,'handsBack','','operator')
  return true
 },
 passStep(){
  const c=this.passage,o=this.crosser,ai=this.role!=='operator',h=this.handsOff
  if(!c){
   if(h.on&&ai&&this.time-h.at>.4)this.showHands(false)
   if(this.time>this.nextCross)this.startErrand()
   return
  }
  const far=c.side?o.z<-middle-.1:o.z>middle+.1,inside=abs(o.z)<middle-.07
  // The train is about to move, or something has happened: not now.
  if(!inside&&(!this.stands||this.estopIn||this.evac)&&c.phase!=='over'&&!far){
   if(c.mine)this.tell('Not now: the train is about to move. Ask again with a train parked and the floor up.')
   this.dropCross();o.path=c.mine?o.path:[];this.nextCross=this.time+300;return
  }
  if(!c.mine){
   if(c.phase==='walk'){if(!o.path.length&&!o.action){o.heading=c.side?Math.PI:0;Object.assign(o,{signal:'cross',signalAt:this.time});c.phase='ask';c.at=this.time}return}
   if(c.phase==='ask'){
    if(h.on&&this.time-h.at>.55){c.phase='go';o.signal=null;o.path=[{x:c.x,z:c.side?-edge:edge}]}
    else if(this.time-c.at>(c.back?90:25)){o.signal=null;this.passage=null;this.nextCross=this.time+400;return}
   }
   if(c.phase==='go'&&!o.path.length){c.phase='over';c.at=this.time;this.crossed++}
   if(c.phase==='over'&&!h.on&&this.time-c.at>.6){
    // Over there for a moment, then back the same way.
    if(c.back){this.passage=null;this.nextCross=this.time+1100+pick(this,1500);o.path=[]}
    else if(this.time-c.at>3.4){this.passage={by:c.by,r:c.r,x:c.x,side:1-c.side,phase:'ask',at:this.time,back:true};Object.assign(o,{signal:'cross',signalAt:this.time,heading:c.side?0:Math.PI})}
    else if(this.time-c.at>1.6)o.heading=c.side?-.6:Math.PI-.6
   }
  }else{
   if(far){this.crossed++;if(o.signal==='cross')o.signal=null;this.passage=null;return}
   if(!inside&&(abs(o.x-c.x)>1.2||abs(o.z)>2.6)||c.phase==='ask'&&o.signal!=='cross'){this.dropCross();return}
   if(inside){c.phase='go';if(o.signal==='cross')o.signal=null}
   else if(h.on&&this.time-h.at>.45)c.phase='clear';else if(c.phase==='clear')c.phase='ask'
  }
  if(!ai)return
  // The simulated operator: a look at the train, then both hands up.
  if(c.phase==='ask'&&!h.on&&this.time-c.at>.9&&!this.ai.up&&this.desk.power)this.showHands(true)
  if(h.on&&c.phase==='over'&&this.time-c.at>.5)this.showHands(false)
 },
 // Something has to go to the other side while a train stands: over, and back.
 startErrand(){
  this.nextCross=this.time+2
  // Nothing gets lost on a day without guests who forget things.
  if(!(this.issueRate>.01)||!this.run||!this.opened||this.closed||this.closing||this.evac||this.weatherHold||this.over||this.stray||this.ramp?.state==='on'||this.activeFaults.length||!this.stands||!this.locked||!this.stationTrain.unlocked||this.reopened)return
  // Whoever has been over their own seats and waits for the other side.
  const c=this.crews.find(c=>!c.player&&!c.action&&!c.task&&!c.holding&&!c.signal&&!c.path.length&&crewSeats(c).every(k=>c.checked.has(k))&&!this.enableWanted(c.panel));if(!c)return
  if(this.crews.every(o=>crewSeats(o).every(k=>o.checked.has(k))))return
  const free=gapX.map((x,r)=>({x,r})).filter(q=>!this.walkers.some(w=>abs(w.x-q.x)<.9&&abs(w.z)<2.4)&&!this.crews.some(o=>o!==c&&abs(o.x-q.x)<.9&&abs(o.z)<2.4)).sort((a,b)=>abs(a.x-c.x)-abs(b.x-c.x))[0]
  if(!free)return
  const side=c.side?0:1,l=errands[c.side]
  this.passage={by:this.crews.indexOf(c),x:free.x,r:free.r,side,phase:'walk',at:this.time};this.walk(c,free.x,side?edge:-edge,side?Math.PI:0)
  feed(this,l[0][Math.floor(pick(this,l[0].length))],{who:l[1]})
 }
}
