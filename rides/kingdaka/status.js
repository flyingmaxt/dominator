// What the page tells the player: the one thing to know or do next, and which
// key does what. DOM-free, so the tests read the same lines the player does.
import {seatsOf} from './layout.js'
import {blockOf,brakeRun,launch,top,hillTop} from './track.js'
import {guestIssues,proven} from './guests.js'
import {seatName,placeName} from './platform.js'
import {dayGuide,rearm} from './dayguide.js'
// Keyboard of the launch panel. LAUNCH is one key for both hands.
export const deskKeys={Escape:'estop',X:'rideStop',R:'rideStart',I:'autoStart',N:'launchReset',F:'switchAuto',V:'spiel',L:'boost',Space:'launch',T:'reset',B:'block',M:'mode',K:'boostKey',O:'power',J:'manual',C:'finsDown',E:'warmUp'}
export const keyOf={...Object.fromEntries(Object.entries(deskKeys).map(([k,id])=>[id,k])),dispatchL:'Space',dispatchR:'Space'}
// And of a station panel.
export const boxKeys={U:'park',G:'gates',V:'verify',E:'advance',Space:'dispatch',R:'reset',Escape:'estop'}
export const boxNames={park:'PARK TRAIN',reset:'BLOCK RESET',verify:'RESTRAINTS CHECKED',advance:'ADVANCE',dispatch:'DISPATCH',gates:'ENTRANCE GATES',estop:'E-STOP'}
const say=t=>t[0]+t.slice(1).toLowerCase()
export const trainText=(s,t)=>{
 const at=t.dock!=null&&s.docks[t.dock]
 switch(t.phase){
  case 'dock':return 'in '+placeName(at).toLowerCase()
  case 'out':return 'on its way to the launch'
  case 'ready':return 'in launch position'
  case 'seq':return 'about to launch'
  case 'run':return 'launching'
  case 'free':return t.rolledBack?'rolling back':t.s<top?'climbing the tower':t.s<hillTop-60?'coming down the tower':'over the second hill'
  case 'fins':return t.rolledBack?'caught by the launch track brakes':'in the brakes'
  case 'settle':return 'back on the launch track after a rollback'
  case 'brakes':return 'in the brakes'
  case 'held':return 'waiting in the brakes for a free station'
  case 'home':return 'coming around to the station'
  case 'advance':return 'moving up'
  case 'storage':return 'in storage'
  default:return 'stopped'
 }
}
export const place=(s,t)=>t.s<launch.from-1?'station':t.phase==='run'?'launch':t.rolledBack?'rolling back':t.s<top-70?'launch track':t.s<top?'up the top hat':t.s<top+90?'down, a quarter turn of the track':t.s<hillTop?'second hill':t.s<brakeRun.to?'brake run':'turn to the station'
// The next block the operator has to confirm.
export const nextReset=s=>[...s.unconfirmed][0]??(s.trains.some(t=>t.phase==='settle'&&!t.settled)?'launch':null)
const secs=n=>Math.max(1,Math.ceil(n))

function faultLine(s,f,op){
 if(f.needsTech&&f.own)return (op?'Yours to repair: ':'The maintenance technician looks for the cause. ')+(op?'lock out, find the cause, mend it. ':'')+(op&&s.stranded.length&&s.time-s.paAt>30?'Riders are stopped on the track: talk to them first (P). ':'')
 const left=f.needsTech&&f.fixAt!=null?', about '+secs(f.fixAt-s.time)+' s to go':''
 return (f.needsTech?(f.here?'Maintenance is working on it':'Maintenance is on the way')+left+'. ':f.cause()?'It clears by itself in a moment. ':'Repaired. ')
  +(op&&s.stranded.length&&s.time-s.paAt>30?'Riders are stopped on the track: talk to them (P). ':'')
  +(op&&!f.needsTech&&!f.cause()?'Turn the power key to E-STOP RESET (T)'+(s.run?'.':', then RIDE START (R).'):'')
}
// The ride as a whole: what stands in its way, for everybody.
function trouble(s,op){
 const d=s.desk,f=s.standing[0],b=nextReset(s)
 if(s.dark)return ['Panel dark',s.supply.main&&s.supply.plc?'The controller starts: '+Math.round(s.supply.ready.plc*100)+' percent.':'The controller has no supply. Its cabinet is in the electrical room.']
 if(!d.power)return ['Control power off',op?'Turn the power key to ON (O).':'The booth has the power off.']
 if(s.lockedOff)return ['Locked out · '+s.lockedOff.toLowerCase(),'The LOCKOUT switch is OFF: nothing on the ride can move until every lock is off it'+(op?'. '+rearm(s):'.')]
 if(s.estopIn)return ['Emergency stop',op?(d.estop?'Everything on tires stands still. Pull the button out again (Esc), turn the power key to E-STOP RESET (T), then RIDE START (R).':'Pressed at '+s.estopWhere.toLowerCase()+'. It has to be pulled out there first.'):'Pressed at the '+s.estopWhere.toLowerCase()+'.']
 if(f&&(f.needsTech||f.cause()))return ['Fault · '+say(f.text),faultLine(s,f,op)]
 if(s.latched)return ['E-stop reset needed',op?'Turn the power key to E-STOP RESET (T): it springs back by itself.':'The booth is getting the ride going again.']
 if(f)return ['Fault · '+say(f.text),faultLine(s,f,op)]
 if(s.weatherHold)return ['Weather hold','Park Ops has the ride on hold. Nobody new gets on; riders in the station get off.']
 if(s.wantStop&&!op&&!s.run)return ['The ride stands for maintenance','The booth starts it again when they have called.']
 if(s.stopping)return ['Ride stopping','No more launches. The trains run home and stop at the station.']
 if(!s.run)return ['Ride stopped',op?(s.startBlock?say(s.startBlock)+' first.':'RIDE START (R).'):'The booth starts the ride.']
 if(d.warmUp)return ['Motor-drive warm up mode',op?'The winch motors turn without pulling. No launch until the key is back at OFF.':'The winch is warming up.']
 if(d.mode!=='auto')return [d.mode==='man'?'Manual mode':'Block reset',op?(d.mode==='man'?'Push MANUAL MODE ENABLE, then hold a JOG button: the train in that block moves as long as you hold it. When you are done, turn the key on to BLOCK RESET and AUTO (M).':'Turn on to AUTO (M), push every blue button that flashes (B), then AUTO MODE START (I).'):'The booth moves trains by hand.']
 if(!s.autoRun)return ['Not in automatic mode',op?(b&&s.unconfirmed.size?'Look that the block is as its lamp says, then push the blue button that flashes: '+blockOf[b].name+' BLOCK RESET (B). '+s.unconfirmed.size+' to go.':s.autoBlock?say(s.autoBlock)+'.':'AUTO MODE START (I).'):'The booth is starting the ride.']
 return null
}
function operatorLine(s){
 const t=s.launchTrain,b=nextReset(s),back=s.trains.find(t=>t.rolledBack)
 if(back){
  if(back.phase==='settle'&&!back.settled)return ['Rollback · train standing','The launch track brakes have it. Tell the riders (P), then LAUNCH BLOCK RESET (B): the brakes let it down to the launch position.']
  if(back.phase==='settle')return ['Rollback · coming down','The brakes let the train down to the launch position a little at a time. Keep the riders informed (P).']
  return ['Rollback','It did not make it over the top. The brakes on the launch track are up and catch it.']
 }
 if(b)return ['Block reset',blockOf[b].name+' BLOCK RESET is flashing (B).']
 if(s.alarms.length)return ['Alarm',say(s.alarms[0])+'. LAUNCH RESET (N).']
 if(t?.phase==='seq')return ['Launch started','The train rolls back onto the catch car, the brakes go down, and the winch pulls.']
 if(s.launchReady){
  if(t.again&&!s.boost)return ['Launch it again','A train that rolled back goes with boost: LAUNCH BOOST key in and ON (K), red LAUNCH BOOST button (L). Then the warning (V) and LAUNCH.']
  return ['Ready to launch',(s.spielAt<t.readyAt?'Look down the track, play the warning: LAUNCH SPIEL (V). ':'')+'Then hold both LAUNCH buttons (Space).']
 }
 if(s.frontWanted)return ['Track switch','The trains of the other side are waiting. MOVE TRACK SWITCH is flashing (F).']
 if(t)return ['Train in launch position',say(s.launchBlocks[0]||'')+'.']
 const out=s.trains.find(t=>t.phase==='out');if(out)return ['Train '+(out.id+1)+' leaving the station','It stops at the launch by itself.']
 const run=s.trains.find(t=>['run','free'].includes(t.phase));if(run)return ['Train '+(run.id+1)+' on the course','It is '+trainText(s,run)+'.']
 const go=s.docks.filter(D=>D.train&&D.parked)
 return ['Trains loading',go.length?'The platforms send them when every restraint is checked.':'Waiting for trains to come in.']
}
function attendantLine(s){
 const c=s.crews[s.playerCrew],D=s.docks[c.dock],t=D.train,o=s.crewOf(D,'gates'),q=s.dockLamps(D),mine=seatsOf(D,'panel')
 if(c.action)return ['Working',{panel:'Pushing the button.',check:c.action.t<c.action.len*.55?'Pushing the lap bar down and pulling up on it.':'Pulling on the belt.',clean:'Cleaning the seat.'}[c.action.kind]??'']
 if(s.unconfirmed.has(D.id)&&!s.stopBlock)return ['Block reset',D.name+' BLOCK RESET is flashing on your panel (R): the place is as you see it.']
 if(!t){const n=s.trains.find(t=>['home','advance','held','brakes'].includes(t.phase)&&t.side===D.side);return ['Station empty',n?'Train '+(n.id+1)+' is '+trainText(s,n)+'.':'Waiting for the next train.']}
 if(t.v)return ['Train moving','Stand clear until it has stopped.']
 if(D.go)return ['Train dispatched','It leaves as soon as the switch and the launch track are free. Keep everybody behind the yellow line.']
 if(!D.parked)return ['Train in station','PARK TRAIN (U): the restraints come up.']
 if(D.letUp>0)return ['Restraints going up','Riders get up in a moment.']
 const bad=mine.find(k=>{const p=t.seats[k].p;return p?.issue?.found&&guestIssues[p.issue.kind]?.off})
 if(bad!=null&&t.seats[bad].lock)return ['Take the guest off · '+seatName(bad),t.seats[bad].p.off?'PARK TRAIN (U) lets every restraint go. All of them are checked again afterwards.':'Stand beside the seat and open and close your hand (O).']
 if(o.signal==='open'&&t.seats.some(x=>x.p?.off&&x.lock))return ['Your partner asks: open','A guest on the other side has to get off. PARK TRAIN (U) lets the restraints go; everything is checked again afterwards.']
 if(t.seats.some(x=>x.p?.state==='riding'||x.p?.off)||s.leavingAt(D))return ['Unloading','Riders get out to your side and go up the stairs. Keep the gates shut until they are clear.']
 const dirty=mine.find(k=>t.seats[k].dirty&&!t.seats[k].p);if(dirty!=null)return ['Clean the seat · '+seatName(dirty),'Click it, or stand beside it and press F.']
 const free=s.freeSeats(D,t),any=free.some((n,r)=>n&&s.lane(D.i,r).length)
 const tried=s.opened||D.verified||!s.opening?.tried?'done':s.opening.tried[D.i]
 if(tried!=='done'&&D.gates!=='open'&&D.gatesShut)return ['Opening · your gates','Nobody stands at them yet: ENTRANCE GATES to OPEN (G), see that every one swings back, then to CLOSE (G).']
 if(tried!=='done'&&D.gates==='open')return ['Opening · your gates',tried==='open'?'All of them are open: ENTRANCE GATES to CLOSE (G).':'They swing open. Wait for the last one.']
 if(D.gates==='open')return s.boardingAt(D)||any?['Loading','Riders are getting in.']:['Shut the gates','Everybody is through: ENTRANCE GATES to CLOSE (G).']
 if(any&&!c.checked.size&&!D.verified&&!s.weatherHold&&!s.closed)return ['Open the gates',(t.seats.some(x=>x.p)?'There are free seats and guests at the gates':'The train is empty')+': ENTRANCE GATES to OPEN (G).']
 if(s.boardingAt(D)||!D.gatesShut)return ['Gates closing','Wait until they are shut.']
 if(!t.seats.some(x=>x.p)&&!D.verified&&!any&&!s.sendEmpty(D))return s.closing&&!s.line?.people.length&&!s.lanes.some(l=>l.length)?['The last trains','The entrance is closed and nobody is left in line. The trains still out come home, then the booth shuts the ride down.']:['Nobody at the gates','The next guests are on their way.']
 if(!D.verified){
  const left=mine.filter(k=>!c.checked.has(k))
  if(left.length)return ['Check your seats',left.length+' of '+mine.length+' left, '+seatName(left[0]).toLowerCase()+' next. Click a seat, or stand beside it and press F: bar down, pull up on it, pull on the belt. Empty seats too.']
  if(c.signal!=='clear')return ['Give the thumbs up','Your side is checked. Thumb up across the train to your partner (H).']
  if(o.signal!=='clear')return ['Waiting for your partner','The other side is still being checked.']
  if(q.verify==='flash')return ['Verify','Both thumbs are up. The amber button flashes: every restraint is past its minimum. Push it (V).']
  const n=t.seats.findIndex(x=>!proven(x));return ['Not in minimum position',n<0?'Wait for the gates to close.':seatName(n)+' is short. '+(mine.includes(n)?'Push that bar down again (F).':'Your partner has to push it down again.')]
 }
 return ['Send it','DISPATCH (Space) sends it together with the other train of this side, ADVANCE (E) sends it alone.']
}
// A key of the keyboard at the launch panel: the button it holds down, or what
// it does at once with a key switch or the block reset that flashes.
const atOnce=['reset','power','block','boostKey','mode','warmUp','switchAuto']
export const deskHold=k=>{const id=deskKeys[k];return id==='launch'?'dispatchL':atOnce.includes(id)?null:id}
export function deskTurn(s,k){
 const id=deskKeys[k]
 if(id==='reset')s.turn('power','reset')
 // Two buttons of that name: the one that works as the mode key stands.
 else if(id==='switchAuto')s.press(s.desk.mode==='man'?'switchMan':'switchAuto')
 else if(id==='power'){if(!s.putKey('power'))s.turn('power')}
 else if(id==='block'){const b=nextReset(s);if(b)s.press('reset:'+b);else return 'No BLOCK RESET is flashing.'}
 else if(!s.putKey(id))s.turn(id)
 return ''
}
// What maintenance has to do next, or null. An operator who does both reads it
// only while hands are needed; what can wait stands on the sheet. At the desk
// the panel comes first while it says what to push before anybody may go out.
export function upkeepLine(s,role,desk=false){
 if(!s.wrench)return null
 const mech=role==='maintenance',h=s.upkeepHint
 if(!mech&&desk&&!s.isolated&&(s.alarms.length||(s.estopIn||s.latched)&&!s.needsLock&&!s.lockedOff))return null
 if(!h)return !mech||!s.opened||s.shutdown||s.standing.length||s.closed?null:[s.run?'The ride is running':'The ride stands','Nothing is reported. Look at any line of the sheet you like (,), check a train on the storage tracks, or wait for the call.']
 const urgent=s.wantStop||s.isolated||s.activeFaults.some(f=>f.own&&f.needsTech)||s.opening?.full&&!s.opened&&!s.opening.lock||s.openDefects.some(d=>d.kind.stop)||!s.run&&s.opened&&!s.stopping&&!s.changing
 return urgent||mech?[h.title,h.text.replace('?.','?')+(h.go&&h.go!==(s.fixing?.p??s.checking?.id)?' There: Go to (.).':'')]:null
}
export function statusOf(s,role){
 const op=role==='operator'||role==='both'
 if(s.shutdown?.done||s.dayDone&&!s.shutdown&&s.shut)return {title:'Shift complete',hint:'The last riders are off and the ride is closed. Open New shift for another.'}
 // Opening, closing and changing trains come before how the ride stands.
 const day=dayGuide(s,op)
 if(day)return {title:day[0],hint:day[1]}
 const bad=trouble(s,op)
 // Trains at the platform are still unloaded when the ride stands.
 if(role==='attendant'){
  if(bad&&!(s.unconfirmed.size&&!s.stopBlock)&&!(['Weather hold','Ride stopping','Ride stopped','Not in automatic mode'].includes(bad[0])&&s.docks[s.crews[s.playerCrew].dock].train))return {title:bad[0],hint:bad[1]}
  const [title,hint]=attendantLine(s);return {title,hint}
 }
 if(bad)return {title:bad[0],hint:bad[1]}
 const [title,hint]=operatorLine(s)
 return {title,hint:op?hint:hint.replace(/ \((?:[A-Z]|Space)\)/g,'')}
}
