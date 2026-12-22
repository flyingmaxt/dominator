// The page's side of the operator's job: the microphone and phone menus, what
// was just said, the lists of an evacuation and of the opening checks, working
// the battery pack, and the shift report. The words and rules come from the
// sim (duty.js, evac.js).
import {evacZone as zone,releaseHold} from './evac.js'
import {cabinets,cabinetSpot,lowAir} from './power.js'

const id=k=>document.getElementById(k),row=n=>'row '+(n+1)
const mmss=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}
export function jobPanel({getSim,getRole,atDesk,note,clockAt,releaseInputs,volume,walkTo,lockGo}){
 let menu=null,menuKey='',held=false,listKey='',callKey='',useKey=''
 const op=()=>getRole()==='operator',by=()=>op()?'op':getSim().playerCrew
 // ---- Menus: the microphone and the phone.
 function open(kind){
  if(!op())return
  if(kind==='pa'&&!atDesk())return note('The microphone is on the desk in the booth.')
  if(menu===kind)return choose(0)
  menu=kind;menuKey='';paint()
 }
 function close(){menu=null;menuKey='';id('choices').hidden=true}
 const entries=()=>menu==='pa'?getSim().speechList:menu==='phone'?getSim().phoneList:[]
 function choose(i){
  const s=getSim(),q=entries()[i],was=menu;if(!q)return close()
  if(was==='pa'){s.announce(q.id);speak(s)}else s.phone(q.id)
  close()
 }
 // A digit picks from an open menu. True when it did.
 function digit(k){if(!menu||!/^[1-9]$/.test(k))return false;if(entries()[+k-1])choose(+k-1);return true}
 let voice=false
 function speak(s){
  if(!voice||!s.pa||!('speechSynthesis' in window))return
  speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(s.pa.text);u.rate=.98;u.pitch=.95;u.volume=volume();speechSynthesis.speak(u)
 }
 id('speak').onchange=e=>{voice=e.target.checked;if(!voice&&'speechSynthesis' in window)speechSynthesis.cancel()}
 id('paOpen').onclick=()=>open('pa');id('phoneOpen').onclick=()=>open('phone')
 // ---- The battery pack: F, or the button.
 const near=()=>{const s=getSim(),k=by();return k!==-1&&k!=null?s.packNear(k):null}
 function use(on){
  const s=getSim()
  if(!on){if(held){held=false;s.packUse(by(),false)}return false}
  const l=lockFirst()?locking():null,q=near()
  if(l){lockGo(l.at,l.step);return true}
  if(!q)return cabinet()
  const why=s.packUse(by());if(why)note(why,4200);else held=!!q.hold
  return true
 }
 // The next thing to do at the LOCKOUT switch here (lockout.js). At the desk
 // F stays the dispatch button unless it is time to lock out, or they have
 // begun, or stand at the switch.
 function locking(){
  const s=getSim(),k=by();if(getRole()==='staff'||k==null||k===-1)return null
  const q=s.lockOffer(k)
  return !q||q.at==='room'&&nextCabinet()||op()&&atDesk()&&s.op.x<6.4&&s.lockWanted(q.at,k)==null&&!s.lockBusy(q.at,k)?null:q
 }
 // It goes before the battery pack when it is time to lock out.
 const lockFirst=()=>!near()||getSim().lockWanted('booth',by())===true
 // The next switch in the electrical room: walk along to it, then throw it.
 const nextCabinet=()=>{const s=getSim();return op()&&s.inCabinets(s.op)?s.nextSwitch:null}
 function cabinet(){
  const s=getSim(),q=nextCabinet();if(!q)return false
  walkTo(cabinetSpot(q.at),()=>{const k=getSim().nextSwitch;if(k?.id===q.id)getSim().throwSwitch(q.id)})
  return true
 }
 const work=id('work');work.style.touchAction='none'
 work.onpointerdown=e=>{work.setPointerCapture(e.pointerId);use(true)};work.onpointerup=work.onpointercancel=()=>use(false)
 id('sendPack').onclick=()=>getSim().packToCrew()
 id('wallStops').onclick=()=>{if(!getSim().testEstops())note('Only with empty trains, during the opening checks.')}
 // ---- What to do next while riders are stranded, being walked off, or before
 // the ride may run again. Returns [title, hint] or null.
 function guide(){
  const s=getSim(),e=s.evac,o=op(),f=s.activeFaults.find(f=>f.major)
  if(s.estopTest){
   const c=s.crews[s.estopTest.i]
   return ['Opening checks · E-stops',c?.player?'Your turn: press the E-stop on your panel, then press it again to pull it out.':'The attendants press their wall E-stops one after another and pull them out again.']
  }
  // Somebody holds up a phone on the lift.
  if(o&&!e&&s.filming&&s.filming.told==null)return ['Phone out on the lift','Row '+(Math.floor(s.filming.k/7)+1)+' seat '+(s.filming.k%7+1)+' is filming. Microphone (P), then 1: Phone away, please.']
  if(o&&!e&&!f){const q=s.shutdown?closeGuide(s):!s.opened?openGuide(s):null;if(q)return q}
  if(!e?.pack&&s.rescue&&!s.estopIn&&!s.latched){const q=rescueGuide(s,o);if(q)return q}
  if(!e){
   if(!f)return s.visit&&!s.estopIn?['Maintenance at the train',(s.visit.find[0].toUpperCase()+s.visit.find.slice(1))+'. '+(s.visit.here?'Maintenance is working on it, about '+Math.max(1,Math.ceil(s.visit.fixAt-s.time))+' s to go. ':'Maintenance is on the way. ')+(s.visit.kind==='wheel'?'Riders get off as usual; nobody boards until it is done.':'The attendants hold their ENABLEs back until it is done.')]:null
   const where=s.stranded.length?s.stranded.map(t=>s.evacSite(t)==='lift'?'on the lift':'on the brake run').join(' and '):null
   if(where){
    const t='Riders stopped '+where
    if(!s.alarms.includes(f.text)&&f.verdict)return [t,o?'Maintenance: the riders have to come off the train. Ask Park Ops for the evacuation: phone (Y).':'Maintenance says the riders have to come off. The booth is asking Park Ops.']
    return [t,(f.here?'Maintenance is looking at it. ':'Maintenance is on the way. ')+(o?(s.alarms.includes(f.text)?'Acknowledge the alarm (N), then talk':'Talk')+' to the riders: microphone (P). They get uneasy when nobody says anything.':'Keep the platform calm; the booth is talking to the riders.')]
   }
   if(!f.verdict&&s.trains.some(t=>t.v>.01&&t.seats.some(x=>x.p)))return ['Fault · '+f.text,'The train on the brake run is stopping where it is. '+(o?'Acknowledge the alarm (N) and get the microphone ready (P).':'The booth has called maintenance.')]
   return ['Fault · '+f.text,'Maintenance is repairing it'+(f.fixAt!=null?', about '+Math.max(1,Math.ceil(f.fixAt-s.time))+' s to go':'')+'. The ride stays down until then.']
  }
  const t='Evacuation '+(e.site==='lift'?'on the lift':'on the brake run'),next=s.evacList.find(q=>!q.done)?.id??'back',mine=e.pack?.by===by(),r=e.plug??e.order.find(r=>e.rows[r]!=='off')
  const say=x=>[t,x]
  if(o){
   if(next==='tell')return say('Tell the riders what happens next: microphone (P).')
   if(next==='ok')return say('Park Ops is approving it. Keep the riders informed.')
   if(next==='station'&&s.stuckSeats.length)return say(s.stuckName(s.stuckSeats[0])+' stayed shut. HMI STATION page (2): touch it, hold HMI ENABLE (H), touch RELEASE.')
   if(next==='station')return say(s.locked||s.floor<.995?'First the train in the station: '+(s.floor<.995?'PLATFORM EXTEND (E) in MANUAL (M), then ':'')+'UNLOCK ALL RESTRAINTS (U) and let everybody off.':'The riders in the station are stepping off.')
   if(next==='gate'){
    const st=s.stationTrain,d=s.desk
    return say('The way up the lift is out through the front gate. '+(d.estop?'E-STOP out again (Esc) for a moment.':!d.power?'PANEL POWER back on for a moment (click '+(d.keys.panelPower?'the key':'to put the key in, again to turn it')+').':st&&!s.locked?'LOCK ALL RESTRAINTS (L); the attendants push the empty vests down.':d.mode!=='manual'?'OPERATION MODE to MANUAL (M).':st?.seats.some(x=>!x.sensed)&&!d.bypass?'Wait until every vest is down (or MAINTENANCE BYPASS, B).':s.floorCmd===0?'The floor goes away and the gate opens.':'PLATFORM RETRACT (R): the floor goes away and the gate opens.'))
   }
   if(next==='key')return say((s.desk.estop?'':'E-STOP in (Esc). ')+(s.desk.keys.panelPower?(s.desk.panelKey?'Turn the PANEL POWER key off (click it), then hold':'Hold')+' the click on it to take it out, and keep it with you.':'')+' Nothing may move while people are on the track.')
  }
  // Everybody who goes out hangs a lock of their own first.
  if(o&&next==='booth')return say('Lock out in the booth, on the right of the panel: LOCKOUT switch OFF, hasp and a padlock off the holder on the right wall, hasp on, padlock closed, key out. '+(locking()?'Next: '+locking().label.toLowerCase()+' (F, or click it).':'Go back into the booth for it.'))
  if(['tell','ok','station','gate','key','booth'].includes(next))return say('The booth clears it with Park Ops, empties the station'+(e.site==='lift'?', opens the front gate from the panel':'')+', takes the panel key out and locks the ride out.')
  if(next==='lock')return say('Maintenance is locking out in the electrical room.')
  if(!o&&!s.lockedOut(by())&&!e.clear&&(mine||!e.pack&&!e.sent&&r!=null))return say(zone(s.crews[by()])===2?'Your own padlock first: '+(locking()?.label.toLowerCase()??'on the hasp at the LOCKOUT switch')+' (F).':'To go out there, hang a padlock of your own on the hasp in the booth first, right of the panel (F). Or send the exit attendant.')
  if(e.clear&&s.lockout.booth.locks.some(l=>l.who===by())&&(!o||!s.evacOff&&s.lockRest('room')))return say('Everybody is off the track. Take your own lock off in the booth again'+(locking()?': '+locking().label.toLowerCase()+' (F).':'.'))
  if(e.open!=null)return say('Row '+(e.open+1)+' is getting out one by one and '+(e.site==='lift'?'coming down the stairs on the handrail.':'walking back along the deck.')+' The other rows stay locked.')
  if(mine&&e.plug!=null&&e.rows[e.plug]==='on')return say(near()?.id==='release'?'Hold RELEASE on the pack (F) until the row lets go.':'Go back beside the '+row(e.plug)+' car: the pack is plugged in there.')
  if(mine&&e.plug!=null)return say('Row '+(e.plug+1)+' is empty. Unplug (F) and go to the next car.')
  if(mine&&r!=null)return say(next==='strap'?'Wait for the strap on the rear car and the board at the front row.':near()?.id==='plug'?'Plug the pack in under the end seat (F).':'Take the pack to the '+row(r)+' car: '+(e.site==='lift'?'out through the front gate and up the stairs beside the train.':'out along the deck behind the station.'))
  if(!e.pack&&r!=null&&!e.sent){
   return say((o&&zone(s.op)===2||!o?'Take the battery pack off its charger ('+(o?'under the window behind you':'under the back window of the booth')+', F)':'The battery pack is on its charger in the booth (F to take it)')+', or send the exit attendant for it.')
  }
  if(r!=null)return say(next==='strap'?'The exit attendant straps the rear car to the track and sets the board in front of the front row.':'The exit attendant is releasing the rows with the battery pack.')
  if(next==='count')return say(e.out<e.n?'The last riders are on their way down. '+e.out+' of '+e.n+' out.':o?'Everybody is out: '+e.out+' of '+e.n+'. Phone Park Ops the head count (Y).':'Everybody is out. The booth reports the head count.')
  if(mine)return say('Hang the battery pack back on its charger'+(near()?.id==='hang'?' (F).':'.'))
  if(next==='clear')return say('The attendants push the vests down and take the board and the strap off the train.')
  if(next==='fix')return say('Maintenance makes the repair, then takes their lock off in the electrical room.'+(o&&s.lockout.booth.locks.length?' Yours comes off last.':''))
  return say(s.evacOff&&o&&zone(s.op)&&zone(s.op)!==2?'Everybody off the track, you too. Then the ride can be started again, with OPERATION MODE back in AUTO.':'Everybody off the track; then the ride can be started again.')
 }
 // The morning, one step after another (openclose.js). Null while the ride's
 // own state says it better.
 const mapText=s=>s.inCabinets(s.op)?'':'The cabinets are in the room under the booth: out through the exit gate, round behind the booth, down the stairs and back beside them, or the Cabinets view. '
 const switches=s=>cabinets.filter(c=>s.supply[c.id]).length
 const needMode=(s,m)=>s.desk.mode===m?'':'OPERATION MODE to '+m.toUpperCase()+' (M: key in, then turn). '
 function rearm(s){
  if(s.lockedOff&&!s.stopPressed)return 'The LOCKOUT switch '+(s.lockout.booth.on?'in the electrical room':'on the right of the panel')+' is OFF. '+(locking()?'Next: '+locking().label.toLowerCase()+' (F).':'Lock and hasp off, then turn it ON.')
  if(s.estopIn)return s.desk.estop?'Pull the E-STOP out again (Esc), then E-STOP RESET (T) and ACKNOWLEDGE (N).':s.crest.estop||s.transfer.estop?'Pull the panel\'s E-stop out again (click it). Then E-STOP RESET (T) and ACKNOWLEDGE (N) at the desk (G).':null
  return s.latched?'E-STOP RESET (T), then ACKNOWLEDGE (N).':s.alarms.length?'ACKNOWLEDGE (N).':null
 }
 function openGuide(s){
  const o=s.opening,q=s.supply,d=s.desk,fk=s.field?.kind,t='Opening · '
  if(o.signed)return [t+'ready for guests','Every check is done and maintenance has signed. Phone Park Ops (Y): Ready for guests.']
  if(!o.full){
   if(s.testCycles||!o.cycles)return null
   return [t+'crew checks','Still open: '+s.openingList.filter(k=>!k.done&&k.id!=='ready').map(k=>k.text.split(' · ')[0].toLowerCase()).join(', ')+'.']
  }
  if(!o.lock)return [t+'before the power','Maintenance is finishing the track walk. Their lock is on the LOCKOUT switch in the electrical room: nothing is switched on until they take it off.']
  if(!o.power&&switches(s)<cabinets.length)return [t+'power',fk==='cabinetsOn'?'Maintenance is switching the cabinets on, from the main down.':mapText(s)+(s.nextSwitch&&s.inCabinets(s.op)?'Next: '+s.nextSwitch.label.replace('Switch on: ','')+' (F, or click its handle). ':'Main disconnect first, then PLC, lift drive, tire and floor drives and the air. ')+(s.inCabinets(s.op)?'':'Or have maintenance do it: phone (Y).')]
  if(!o.power||!o.desk){
   const wait=[q.ready.plc<1?'PLC starting '+Math.round(q.ready.plc*100)+'%':null,q.ready.lift<1?'lift drive charging':null,s.airBase<lowAir?'brake air '+Math.round(s.airBase)+' of '+lowAir+' psi':null].filter(Boolean).join(', ')
   if(!d.panelKey)return [t+'the desk',(wait?'Coming up: '+wait+'. ':'')+(d.keys.panelPower?'Turn the PANEL POWER key on at the desk (click it':'Put the PANEL POWER key in at the desk and turn it on (click it twice')+(atDesk()?'':'; G goes there')+').']
   if(!d.power)return [t+'the desk','The desk lights up with the PLC: '+wait+'.']
   if(s.time<s.screenBack)return [t+'the desk','The touchscreen is starting. '+(rearm(s)??'')]
   const r=rearm(s);if(r)return [t+'the desk',r+(wait?' Still coming up: '+wait+'.':'')]
   return [t+'the desk','Coming up: '+wait+'.']
  }
  const r=rearm(s);if(r&&!s.estopTest)return [t+'E-stop',r]
  if(!o.brakes&&!s.crest.enabled&&d.mode!=='transfer'&&!fk)return [t+'brake test',s.brakeTest?'Every magnetic fin goes down and up, then every clamp opens and closes. Watch them on the brake run camera or the BRAKE RUN page.':needMode(s,'manual')+'HMI BRAKE RUN page (3): hold HMI ENABLE (H) and touch BRAKE TEST.']
  if((!o.lift||s.crest.enabled&&!o.seen.lift&&!fk)&&d.mode!=='transfer'&&fk!=='bring'){
   if(fk==='lift')return [t+'lift check',s.crest.enabled?'Maintenance is running the chain forward and back from the panel at the top.':'Maintenance is '+(s.field.at?'at the lift panel, waiting for you: ':'on the way up. ')+needMode(s,'manual')+'HMI LIFT page (4): hold HMI ENABLE (H) and touch ENABLE.']
   if(!s.crest.enabled)return [t+'lift check',needMode(s,'manual')+'HMI LIFT page (4): hold HMI ENABLE (H), touch ENABLE, then go to the Lift panel view. Or have maintenance do it: phone (Y).']
   if(!o.lift)return [t+'lift check','At the Lift panel: '+[o.fwd>=2?null:'hold LIFT JOG FORWARD (C) for a few seconds',o.rev>=2?null:'hold LIFT JOG REVERSE (Z) for a few seconds'].filter(Boolean).join(', then ')+'. Watch the chain and its guides.']
   return [t+'lift check','The chain is good. While you are up here: press the panel\'s red E-stop and pull it out again.']
  }
  if(s.crest.enabled)return [t+'lift check','Take the lift back: HMI LIFT page (4), hold HMI ENABLE (H) and touch DISABLE.']
  if(!o.train||!o.seen.transfer&&d.mode==='transfer'&&!fk){
   if(fk==='bring')return [t+'train 2',s.transfer.enabled?'Maintenance is bringing train 2 out of the bay from the transfer panel.':'Maintenance is '+(s.field.at?'at the transfer panel, waiting for you: ':'on the way to the transfer panel. ')+needMode(s,'transfer')+'HMI TRANSFER page (5): hold HMI ENABLE (H) and touch ENABLE LOCAL PANEL.']
   if(d.mode!=='transfer')return [t+'train 2','Train 2 stood in the maintenance bay overnight. '+needMode(s,'transfer')+'Or have maintenance bring it: phone (Y).']
   if(!o.train&&s.transfer.enabled&&s.tableHome&&s.stored)return [t+'train 2','At the Transfer panel: select STORAGE (Q) and hold TRACK MOVE (Y) until the empty transfer track is at the bay. Let go and the pins lock; then TRAIN REVERSE (Z) brings train 2 out.']
   if(o.train&&s.transfer.enabled)return [t+'train 2','Train 2 is on and the transfer track is locked. While you are here: press the panel\'s red E-stop and pull it out again.']
   return null
  }
  if(d.mode!=='auto')return [t+(o.brakes&&o.lift?'back to AUTO':'next check'),(o.brakes&&o.lift?needMode(s,'auto'):needMode(s,'manual')+'Still open: '+(o.brakes?'the lift check':'the brake test')+'.')+(o.brakes&&o.lift?'Then take the key out (hold the switch down).':'')]
  if(!o.estops&&!s.estopTest){
   const left=o.estopsLeft,walls=left.some(k=>s.panels[k])
   if(walls)return [t+'E-stops','Have the attendants try their wall E-stops, one after another: the button under the list.']
   if(left.includes('desk'))return [t+'E-stops','Now yours: E-STOP in (Esc), out again (Esc), E-STOP RESET (T), ACKNOWLEDGE (N).']
   if(left.length)return [t+'E-stops','Left: the one on the '+left.map(k=>k==='lift'?'lift panel':'transfer panel').join(' and the ')+'. '+(left.includes('lift')?'MANUAL, HMI LIFT page (4): hold HMI ENABLE (H) and touch ENABLE, then the Lift panel view':'OPERATION MODE to TRANSFER, then the Transfer panel view')+': press it and pull it out again.']
  }
  if(!o.pa)return [t+'microphone','Try the microphone (P): any announcement.']
  if(!s.run&&!s.estopIn&&!s.latched)return [t+'empty trains','RIDE START (I). Then '+s.testCycles+' empty trains, checked and dispatched like any other, two laps for each train.']
  if(!s.testCycles&&!o.cycles)return [t+'last empty train','Wait until both trains are home again. Maintenance watches the last lap.']
  if(!s.testCycles)return [t+'nearly there','Still open: '+s.openingList.filter(k=>!k.done&&k.id!=='ready').map(k=>k.text.split(' · ')[0].toLowerCase()).join(', ')+'.']
  return null
 }
 // The evening, in reverse.
 function closeGuide(s){
  const d=s.desk,t='Closing · ',c=Object.fromEntries(s.closingList.map(k=>[k.id,k.done])),fk=s.field?.kind
  if(s.shutdown.done)return null
  if(s.readyToClose)return [t+'last call','Everything is off and locked. Phone Park Ops (Y): Ride closed for the night.']
  if(!c.panel){
   if(!d.power)return d.panelKey?null:[t+'the desk','Take the PANEL POWER key out: hold the click on it.']
   const r=rearm(s);if(r)return [t+'E-stop',r]
   if(!c.train)return [t+'station train',s.locked?'The attendants push every vest down and fasten every belt, all 21 seats.':'LOCK ALL RESTRAINTS (L). The attendants push every vest down and fasten every belt on the empty train.']
   if(s.run)return [t+'ride stop','RIDE STOP (X).']
   if(!c.store){
    if(fk==='store')return [t+'second train',s.transfer.enabled?'Maintenance is putting the train into the bay from the transfer panel.':'Maintenance is '+(s.field.at?'at the transfer panel, waiting for you: ':'on the way to the transfer panel. ')+needMode(s,'transfer')+'HMI TRANSFER page (5): hold HMI ENABLE (H) and touch ENABLE LOCAL PANEL.']
    if(d.mode!=='transfer')return [t+'second train','One train goes into the maintenance bay for the night. '+needMode(s,'transfer')+'Or have maintenance do it: phone (Y).']
    if(s.stored&&s.transfer.enabled&&!s.table.moving)return [t+'second train','The train is in the bay. Select RIDE (Q) and hold TRACK MOVE (Y) until the empty transfer track is back; let go and the pins lock.']
    return null
   }
   if(d.mode!=='auto'||d.bypass)return [t+'the desk',needMode(s,'auto')+(d.bypass?'MAINTENANCE BYPASS off (B). ':'')]
   if(d.keys.mode||d.keys.bypass)return [t+'the desk','Take the loose key out: hold '+(d.keys.mode?'OPERATION MODE (M)':'MAINTENANCE BYPASS (B)')+' down.']
   return [t+'the desk','Turn PANEL POWER off (click the key).']
  }
  if(fk==='cabinetsOff')return [t+'cabinets','Maintenance is switching the cabinets off, then locks out beside them.']
  if(s.nextSwitch)return [t+'cabinets',mapText(s)+(s.inCabinets(s.op)?s.nextSwitch.label+' (F, or click it).':'Air, tires, lift, PLC, then the main; then lock out beside them. Or have maintenance do it: phone (Y).')]
  if(!c.lock)return [t+'lock out',mapText(s)+(locking()?'Next: '+locking().label.toLowerCase()+' (F, or click it).':'LOCKOUT switch OFF, hasp and a padlock off the holder, hasp on, padlock closed, key out.')]
  return null
 }
 // One restraint in the station that the HMI does not open (release.js).
 function rescueGuide(s,o){
  const q=s.rescue,mine=q.pack?.by===by(),row=q.r+1,here=near()?.id,say=x=>[q.name+' will not open',x]
  if(!q.pack){
   if(q.by!=null)return say('RELEASE on the HMI did not do it. The exit attendant is on the way to the booth for the battery pack.')
   return say('RELEASE on the HMI did not do it. Take the battery pack off its charger '+(o?'under the window behind you':'in the booth')+' (F) and open it with that, or send the exit attendant.')
  }
  if(!mine)return say(q.open?'The vest is open. The attendant takes the pack back to its charger.':'The attendant opens it with the battery pack at the row '+row+' car.')
  if(!q.plug&&!q.open)return say(here==='plug'?'Plug the pack in under the end seat (F).':'Take the pack to the row '+row+' car. The socket is under the end seat, inside its bracket.')
  if(q.plug&&!q.open)return say(here==='release'?'Hold RELEASE on the pack (F) until the vest lets go.':'Go back to the end of the row '+row+' car: the pack is plugged in there.')
  if(q.plug)return say('The vest is open. Unplug (F) so the row can get out past you.')
  return say('Hang the battery pack back on its charger in the booth'+(here==='hang'?' (F).':'.'))
 }
 // ---- Drawing.
 function paint(){
  const s=getSim(),o=op()
  id('jobBar').hidden=!o
  // The last thing said over a loudspeaker or the phone, or called out on
  // the platform.
  const said=[s.pa&&{at:s.pa.at,from:'Microphone',text:s.pa.text,pa:true},...s.radio.slice(0,2).map(q=>({...q,from:q.from==='Booth'?'You, on the phone':q.from+', on the phone'})),...s.feed.slice(0,1).map(q=>({at:q.at,from:q.who==='Camera'?'Lift camera':q.who==='Maintenance'?'Maintenance':'Platform',text:q.text}))].filter(q=>q&&s.time-q.at<(q.pa?14:q.from==='Platform'||q.from==='Maintenance'||q.from==='Lift camera'?8:16)).sort((a,b)=>b.at-a.at).slice(0,3)
  if(!o)for(const q of said)if(q.from==='You, on the phone')q.from='Booth, on the phone'
  const ck=said.map(q=>q.at+q.text).join('|')
  if(ck!==callKey){callKey=ck;const box=id('call');box.hidden=!said.length;box.replaceChildren(...said.map(q=>{const d=document.createElement('div'),b=document.createElement('b');b.textContent=q.from+' ';d.append(b,q.text);return d}))}
  // The open menu.
  if(menu){
   const q=entries(),k=menu+q.map(e=>e.id+e.label).join()
   if(k!==menuKey){menuKey=k;const box=id('choices');box.hidden=false
    const head=document.createElement('span');head.textContent=menu==='pa'?'Microphone':q.length?'Phone':'Nobody to call right now.';box.replaceChildren(head,...q.map((e,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+e.label;b.onclick=()=>choose(i);return b}))}
   if(!q.length&&menu==='phone'&&!emptyAt)emptyAt=performance.now()+2200
   if(emptyAt&&(q.length||performance.now()>emptyAt)){emptyAt=0;if(!q.length)close()}
  }
  id('paOpen').classList.toggle('lit',o&&atDesk()&&(!!s.evac&&!s.evac.told||s.filming&&s.filming.told==null||s.trains.some(t=>t.stuckAt!=null&&s.time-Math.max(t.stuckAt,s.paAt,t.talkedAt??0)>25)))
  id('phoneOpen').classList.toggle('lit',o&&s.phoneList.some(q=>q.id==='ready'||q.id==='closed'||q.id==='count'&&s.evac?.out>=s.evac?.n||q.id==='evac'&&s.activeFaults.some(f=>f.verdict)))
  // What F does with the pack right here.
  const q=lockFirst()&&locking()||near()||nextCabinet(),e=s.evac,sec=s.packWork?.hold??0,uk=q?q.label+(q.hold?Math.round(sec*20):''):''
  if(uk!==useKey){useKey=uk;work.hidden=!q;if(q){work.textContent=q.label+' · F';work.style.background=q.hold?'linear-gradient(90deg,#2f8f55 '+Math.round(sec/releaseHold*100)+'%,#304258 0)':'#304258'}}
  id('sendPack').hidden=!(e&&!e.pack&&!e.sent&&getRole()!=='staff'&&e.order.some(r=>e.rows[r]!=='off')||!e?.pack&&s.rescue&&!s.rescue.pack&&s.rescue.by==null&&getRole()!=='staff')
  // The lists.
  const open=s.opened?null:s.opening,shut=s.shutdown&&getRole()!=='attendant'
  const list=e?s.evacList:open?s.openingList:shut?s.closingList:[]
  const lk=(e?'e':open?'o':'c')+list.map(q=>q.text+q.done).join()
  if(lk!==listKey){
   listKey=lk;id('tasks').hidden=!list.length
   if(list.length){id('taskTitle').textContent=e?'Evacuation':open?'Opening the ride':'Closing the ride';const now=list.findIndex(q=>!q.done);id('taskList').replaceChildren(...list.map((q,i)=>{const d=document.createElement('div');d.className=q.done?'done':i===now?'now':'';d.textContent=q.text;return d}))}
  }
  id('wallStops').hidden=!(open&&o&&s.desk.power&&open.estopsLeft?.some(k=>s.panels[k])&&(!open.full||open.train))
 }
 let emptyAt=0
 // ---- The shift report.
 function report(){
  releaseInputs()
  const s=getSim(),r=s.shiftReport,box=id('reportBody'),el=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d}
  const facts=[['Riders',r.riders],['Riders per hour',r.time>240?r.perHour:'—'],['Trains sent',r.dispatches],['Dispatch interval',r.interval?mmss(r.interval):'—'],['Up time',Math.round(r.up*100)+'%'],['Average wait',r.wait?Math.round(r.wait/60)+' min':'—'],['Phone calls',r.calls],['Announcements',r.pa]]
  const grid=el('div','facts');for(const [k,x] of facts){const d=el('div','',k);d.append(el('b','',x));grid.append(d)}
  const rows=(title,list,none)=>{const h=el('h3','',title),d=el('div','rows');for(const [a,b] of list.length?list:[[none,'']]){const q=el('div','',a);q.append(el('b','',b));d.append(q)}return [h,d]}
  const hour=h=>(h+11)%12+1+(h%24<12?' am':' pm')
  box.replaceChildren(el('div','eyebrow','IRON MENACE · '+clockAt(s,s.time)),el('h2','','Shift report'),grid,
   ...rows('Riders by the hour',r.hourly.map(q=>[hour(q.hour),q.riders+' riders · '+q.cycles+' trains']),'No riders yet'),
   ...rows('Downtime',r.down.map(d=>[clockAt(s,d.at)+' · '+d.why,mmss(d.to-d.at)]),'None'),
   ...rows('Evacuations',r.evacuations.map(q=>[clockAt(s,q.at)+' · '+(q.site==='lift'?'Lift':'Brake run'),q.n+' riders · '+mmss(q.seconds)]),'None'),
   ...rows('Guests',[['Turned away or taken off',String(r.removed)],['Items in the cubbies or handed in',String(r.found)]]),
   ...rows('Notes on the shift',r.conduct.slice(0,8).map(c=>[c.text,clockAt(s,c.at)]),'Nothing to note'))
  id('report').showModal()
 }
 id('reportOpen').onclick=report;id('closeReport').onclick=()=>id('report').close()
 return {open,close,digit,use,near,locking,guide,paint,report,get menu(){return menu}}
}
