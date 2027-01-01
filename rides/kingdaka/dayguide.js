// What to do next while the ride is opened, closed or a train is changed, in
// words: [title, hint] or null, when the ride's own state says it better.
// DOM-free, like status.js, which asks here first. op: the player has the
// launch panel and can do it; everybody else reads what the booth is doing.
import {cabinets} from './outside.js'
import {lowAir} from './power.js'
import {lockSteps} from './lockout.js'
const count=s=>cabinets.filter(c=>s.supply[c.id]).length
const way='The cabinets are in the electrical room, the tan building beside the launch track: down the stairs at the front of the station, through the crew gate. Or the Cabinets view. '
const where=s=>s.inCabinets(s.op)?'':way
const list=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a.at(-1):a[0]
const man=s=>s.desk.mode==='man'?'':'MODE key to MAN (M: key in, then turn). '
// What stands between the panel and a ride that can be started.
export function rearm(s){
 const d=s.desk
 if(s.lockedOff)return 'The LOCKOUT switch '+(s.lockout.booth.on?'in the electrical room':'on the booth wall')+' is OFF. '+(next(s)?'Next: '+next(s).toLowerCase()+' (F).':'Lock and hasp off, then turn it ON.')
 if(s.estopIn)return d.estop?'Pull EMERGENCY STOP out again (Esc), then the power key to E-STOP RESET (T).':'The E-stop at '+s.estopWhere.toLowerCase()+' is in: whoever pushed it pulls it out. Then E-STOP RESET (T).'
 return s.latched||s.alarms.length?'Power key to E-STOP RESET (T).':null
}
export const next=s=>{for(const at of ['booth','room'])for(const q of Object.values(s.lockout[at].work??{}))if(q?.step)return lockSteps[q.step]?.label??null;return null}
function openGuide(s,op){
 const o=s.opening,d=s.desk,fk=s.field?.kind,t='Opening · ',q=s.supply.ready,me=s.wrench?'The second technician':'Maintenance',them=s.wrench?'the second technician':'maintenance'
 // The attendant who is played tries their own E-stop.
 if(!op&&s.role==='attendant'){
  const D=s.docks[s.crews[s.playerCrew].dock]
  if(D.estop)return [t+'your E-stop','It is in and the ride is dead. Pull it out again (Esc); the booth resets it.']
  if(!o.estops&&o.estopsLeft?.includes(D.id)&&!s.estopTest)return [t+'your E-stop','The other platforms have tried theirs. Push the E-STOP on your panel (Esc), then pull it out again (Esc).']
  // A train of their own that waits for them goes before the booth's list.
  if(s.run&&D.train&&(!D.parked||s.testCycles||o.tried?.[D.i]!=='done'))return null
 }
 if(!op){const k=s.openingList.find(k=>!k.done);return s.testCycles&&o.train!==false&&s.run&&s.autoRun&&(!o.full||o.fins&&o.switches)?null:k?['Opening the ride','Next: '+k.text+'.']:null}
 if(o.signed)return [t+'ready for guests','Every check is done and maintenance has signed. Phone Park Ops (Y): Ready for guests.']
 if(o.full){
  // The sheet, the repairs and their own lock: maintenance's hints say it.
  if(s.wrench&&!o.lock)return null
  if(!o.lock)return [t+'before the power',me+' is finishing the track walk. Their lock is on the LOCKOUT switch in the electrical room: nothing is switched on until they take it off.']
  if(!o.power&&count(s)<cabinets.length)return [t+'power',fk==='cabinetsOn'?me+' is switching the cabinets on, from the main down.':where(s)+(s.inCabinets(s.op)&&s.nextSwitch?'Next: '+s.nextSwitch.label.replace('Switch on: ','')+' (F, or click its handle). ':'Main disconnect first, then PLC, winch pumps, tire drives, track switches and the air. ')+(s.inCabinets(s.op)?'':'Or have '+them+' do it: phone (Y).')]
  const wait=[q.plc<1?'controller '+Math.round(q.plc*100)+'%':null,q.lift<1?'winch pumps':null,q.tires<1?'tire drives':null,q.switches<1?'track switches':null,s.airBase<lowAir?'brake air '+Math.round(s.airBase)+' of '+lowAir+' psi':null].filter(Boolean).join(', ')
  if(!d.keys.power)return [t+'the panel',(wait?'Coming up: '+wait+'. ':'')+'Put the power key in and turn it ON (O twice, or click it).']
  if(!d.power)return [t+'the panel',(wait?'Coming up: '+wait+'. ':'')+'Turn the power key ON (O).']
  if(s.dark)return [t+'the panel','The panel lights up as soon as the controller runs: '+wait+'.']
  if(!o.power)return [t+'the panel',(rearm(s)??'')+' Still coming up: '+wait+'.']
 }
 const r=s.estopTest?null:rearm(s);if(r)return [t+'E-stop',r]
 if(s.estopTest)return [t+'E-stops','The platforms push their E-stops one after another and pull them out again.']
 if(!o.estops){
  const left=o.estopsLeft??[]
  if(left.some(k=>k!=='desk'))return [t+'E-stops','Have the platforms try theirs: the button under the list. Nothing may move yet.']
  return [t+'E-stops','Now yours: EMERGENCY STOP in (Esc), out again (Esc), then the power key to E-STOP RESET (T).']
 }
 if(!o.pa)return [t+'microphone',s.paCount>0?'And the recorded warning: LAUNCH SPIEL (V).':'Try the microphone (P): any announcement. Then the recorded warning: LAUNCH SPIEL (V).']
 if(o.full){
  if(!o.warm&&!d.warmUp)return [t+'winch','MOTOR-DRIVE WARM UP MODE key in and ON (E, twice): the winch turns over until its oil is warm. Go on with the rest meanwhile.']
  if((s.warmed??0)>=40&&d.warmUp)return [t+'winch','The winch is warm: WARM UP MODE back to OFF (E).']
  if(!o.train){
   if(fk==='bring'||fk==='store')return s.transferHint??[t+'trains',me+' is at the transfer track.']
   if(s.comingOff)return [t+'trains','Train '+(s.comingOff.id+1)+' does not run today: have '+them+' put it in storage, phone (Y).']
   return [t+'trains',(s.trains.some(t=>t.phase==='storage'&&t.duty!=='off')?'The trains lie on the storage tracks. ':'')+'Have '+them+' bring them over the transfer track: phone (Y).']
  }
  if(fk)return [t+'maintenance',me+' is '+({bring:'at the transfer track',store:'at the transfer track'}[fk]??'busy')+'.']
  if(!o.fins||!o.switches){
   if(d.mode!=='man')return [t+'brakes and switches',man(s)+'The launch track brakes and the track switches are tried by hand.']
   if(!s.run)return [t+'brakes and switches','RIDE START (R).']
   if(!o.fins)return [t+'launch track brakes',o.down?'Let go: they come up again by themselves.':'Hold LAUNCH TRACK BRAKES (C) until every fin is down. Watch them from the window, then let go.']
   if(!d.manual)return [t+'track switches','MANUAL MODE ENABLE (J).']
   return [t+'track switches',s.switchBusy('front')||s.switchBusy('rear')?'Both switches move over. Wait for their locks.':'Amber MOVE TRACK SWITCH beside the mode key (F): both go '+(o.leftSide?'back to the right.':'to the left.')]
  }
  if(!o.warm)return [t+'winch','It still warms up: '+Math.min(100,Math.round((s.warmed??0)/40*100))+' percent.']
 }
 if(d.mode!=='auto')return [t+'back to automatic','MODE key on to BLOCK RESET and AUTO (M).']
 if(s.run&&s.autoRun)return null
 return s.run||s.testCycles?null:[t+'nearly there','Still open: '+s.openingList.filter(k=>!k.done&&k.id!=='ready').map(k=>k.text.split(' · ')[0].toLowerCase()).join(', ')+'.']
}
// The evening, in reverse.
function closeGuide(s,op){
 const d=s.desk,t='Closing · ',c=Object.fromEntries(s.closingList.map(k=>[k.id,k.done])),fk=s.field?.kind,them=s.wrench?'the second technician':'maintenance'
 if(s.shutdown.done)return null
 if(!op)return ['Closing the ride','Next: '+(s.closingList.find(k=>!k.done)?.text??'the call to Park Ops')+'.']
 if(s.readyToClose)return [t+'last call','Everything is off and locked. Phone Park Ops (Y): Ride closed for the night.']
 if(!c.panel){
  if(!d.power)return [t+'the panel','Take the power key out: hold the click on it.']
  const r=rearm(s);if(r)return [t+'E-stop',r]
  if(!c.train)return [t+'trains','Every train has to stand in the station with its restraints down.']
  if(s.run)return [t+'ride stop','RIDE STOP (X).']
  if(d.warmUp)return [t+'the panel','MOTOR-DRIVE WARM UP MODE to OFF (E).']
  if(d.boostKey)return [t+'the panel','LAUNCH BOOST key to OFF (K).']
  const loose=['boostKey','warmUp','mode','fleet','operation'].filter(k=>d.keys[k])
  if(loose.length)return [t+'loose keys','Out of their switches: '+list(loose.map(k=>({boostKey:'LAUNCH BOOST',warmUp:'WARM UP MODE',mode:'MODE',fleet:'4 TRAINS / 3 TRAINS',operation:'OPERATION'})[k]))+'. Hold the click on each.']
  return [t+'the panel','Power key OFF (click it, or O), then take it out: hold the click.']
 }
 if(fk==='cabinetsOff')return [t+'cabinets',(s.wrench?'The second technician':'Maintenance')+' is switching the cabinets off, then locks out beside them.']
 if(s.nextSwitch)return [t+'cabinets',where(s)+(s.inCabinets(s.op)?s.nextSwitch.label+' (F, or click it).':'Air, track switches, tires, winch pumps, PLC, then the main; then lock out beside them. Or have '+them+' do it: phone (Y).')]
 return c.lock?null:[t+'lock out',where(s)+(next(s)?'Next: '+next(s).toLowerCase()+' (F, or click it).':'LOCKOUT switch OFF, hasp and a padlock off the holder, hasp on, padlock closed, key out.')]
}
// A train comes off or goes on: the ride stands while it is over the switches.
function changeGuide(s,op){
 // Maintenance is not done before the transfer track is back in the ride.
 const moving=['store','bring'].includes(s.field?.kind);if(!s.changing&&!moving)return null
 const t=s.comingOff??s.goingOn;if(!t)return op&&s.transferHint||['Transfer track','Maintenance moves it back into the ride and sets its pins. Then the ride can go on.']
 const title='Train '+(t.id+1)+(t.duty==='off'?' comes off':' goes on')
 if(!op)return [title,'The ride stands while maintenance moves it over the transfer track.']
 if(s.field)return s.transferHint??[title,'Maintenance is at the transfer track.']
 // The others come home first, launched as always.
 if(!s.tableTask||!s.courseClear)return s.run&&s.autoRun||s.courseClear===false?null:[title,'It has to come home first.']
 return [title,(s.run?'RIDE STOP (X). ':'')+'Then phone maintenance (Y): they move it over the transfer track, with the ride in manual.']
}
export const dayGuide=(s,op)=>!s.opened?openGuide(s,op):s.shutdown?closeGuide(s,op):changeGuide(s,op)
