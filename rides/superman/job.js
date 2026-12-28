// The page's side of the operator's job: the microphone and phone menus, what
// was just said, the lists of an evacuation and of the opening checks, working
// the two release keys, and the shift report. The words and rules come from the
// sim (duty.js, evac.js).
import {evacZone as zone,holds} from './evac.js'
import {cabinets,lowAir} from './power.js'
import {SEATS} from './track.js'
import {fieldPanels} from './equipment.js'

const id=k=>document.getElementById(k),row=n=>'row '+(n+1)
const mmss=t=>{t=Math.max(0,Math.round(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')}
export function jobPanel({getSim,getRole,atDesk,note,clockAt,releaseInputs,volume,lockGo,cabinetGo,jobSwitch,doorHere,mechReport,places,goTo}){
 let menu=null,menuKey='',held=false,listKey='',callKey='',useKey=''
 const op=()=>getRole()==='operator',mech=()=>getRole()==='maintenance',by=()=>op()?'op':mech()?'maintenance':getSim().playerCrew
 // Whoever of maintenance is simulated: with the player doing that work the
 // second technician.
 const Who=()=>getSim().wrench?'The second technician':'Maintenance',whom=()=>getSim().wrench?'the second technician':'maintenance',next2=()=>{const t=getSim().stored;return t?'train '+(t.id+1):'the train'},up=t=>t[0].toUpperCase()+t.slice(1)
 // ---- Menus: the microphone and the phone, the trains, the places.
 function open(kind){
  if(kind==='go'?!getSim().wrench:!op()&&!(mech()&&kind==='trains'))return
  if(kind==='pa'&&!atDesk())return note('The microphone is at the panel in the booth.')
  if(menu===kind)return kind==='trains'||kind==='go'?close():choose(0)
  menu=kind;menuKey='';paint()
 }
 function close(){menu=null;menuKey='';id('choices').hidden=true}
 const entries=()=>menu==='pa'?getSim().speechList:menu==='phone'?getSim().phoneList:menu==='trains'?getSim().trainList:menu==='go'?places():[]
 function choose(i){
  const s=getSim(),q=entries()[i],was=menu;if(!q)return close()
  if(was==='go'){close();return goTo(q.id)}
  if(was==='pa'){s.announce(q.id);speak(s)}else if(was==='trains'){const why=s.orderTrain(q.id);if(why)note(why,4200)}else s.phone(q.id)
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
 id('paOpen').onclick=()=>open('pa');id('phoneOpen').onclick=()=>open('phone');id('trainsOpen').onclick=()=>open('trains');id('goOpen').onclick=()=>open('go')
 id('handsOpen').onclick=()=>getSim().showHands()
 // ---- The two release keys: F, or the button.
 const near=()=>{const s=getSim(),k=by();return k!==-1&&k!=null&&!mech()?s.packNear(k):null}
 function use(on,fromButton=false){
  const s=getSim()
  if(!on){if(held){held=false;s.packUse(by(),false)}return false}
  const l=lockFirst()?locking():null,q=near()
  if(l){lockGo(l.at,l.step);return true}
  if(!q)return cabinet()||fromButton&&!!doorHere()?.go()
  const why=s.packUse(by());if(why)note(why,4200);else held=!!q.hold
  return true
 }
 // The next thing to do at the LOCKOUT switch here (lockout.js). At the desk
 // F stays FLAP UNLOCK unless it is time to lock out, or they have
 // begun, or stand at the switch.
 function locking(){
  const s=getSim(),k=by();if(getRole()==='staff'||k==null||k===-1)return null
  const q=s.lockOffer(k)
  return !q||q.at==='room'&&nextCabinet()||op()&&atDesk()&&s.lockWanted(q.at,k)==null&&!s.lockBusy(q.at,k)?null:q
 }
 // It goes before the tools when it is time to lock out.
 const lockFirst=()=>!near()||getSim().lockWanted('booth',by())===true
 // The next switch in the electrical room, a repair's own before the round:
 // walk along to it, then throw it.
 const nextCabinet=()=>{const s=getSim();return (op()||mech())&&s.inCabinets(op()?s.op:s.fitter)?jobSwitch()??s.nextSwitch:null}
 function cabinet(){const q=nextCabinet();if(!q)return false;cabinetGo(q.id);return true}
 const work=id('work');work.style.touchAction='none'
 work.onpointerdown=e=>{work.setPointerCapture(e.pointerId);use(true,true)};work.onpointerup=work.onpointercancel=()=>use(false)
 id('sendPack').onclick=()=>getSim().packToCrew()
 id('wallStops').onclick=()=>{if(!getSim().testEstops())note('Only with empty trains, during the opening checks.')}
 // ---- What to do next while riders are stranded, being walked off, or before
 // the ride may run again. Returns [title, hint] or null.
 function guide(){
  const s=getSim(),e=s.evac,o=op(),f=s.activeFaults.find(f=>f.major),m=mech(),wrench=s.wrench
  if(s.estopTest)return ['Opening checks · E-stop',getRole()==='attendant'&&s.estopTest.n===s.playerCrew?'Your turn: press the E-stop on the ENABLE box, then press it again to pull it out.':'The rear load attendant presses the E-stop on the ENABLE box and pulls it out again.']
  // Somebody holds up a phone on the lift.
  if(o&&!e&&s.filming&&s.filming.told==null)return ['Phone out on the lift','Row '+(Math.floor(s.filming.k/SEATS)+1)+' seat '+(s.filming.k%SEATS+1)+' is filming. Microphone (P): Phone away, please.']
  if(o&&!e&&!f){const q=s.shutdown?closeGuide(s):!s.opened?openGuide(s):null;if(q)return q}
  if(!m&&!e?.pack&&s.rescue&&!s.estopIn&&!s.latched){const q=rescueGuide(s,o);if(q)return q}
  if(!e){
   if(!f)return s.visit&&!s.estopIn&&!m?[Who()+' at the train',(s.visit.find[0].toUpperCase()+s.visit.find.slice(1))+'. '+(s.visit.here?Who()+' is working on it, about '+Math.max(1,Math.ceil(s.visit.fixAt-s.time))+' s to go. ':Who()+' is on the way. ')+(s.visit.kind==='wheel'?'Riders get off as usual; nobody boards until it is done.':'The rear load attendant holds the ENABLE back until it is done.')]:null
   const where=s.stranded.length?s.stranded.map(t=>s.evacSite(t)==='lift'?'on the lift':'on the safety brake').join(' and '):null
   if(where){
    const t='Riders stopped '+where
    // The player's own repair: what broke has to be found first.
    if(wrench&&!f.verdict)return m||!s.alarms.includes(f.text)&&s.time-s.paAt<25?null:[t,(s.alarms.includes(f.text)?'Acknowledge the message (N). ':'')+'Talk to them: microphone (P). Then lock out and find what broke: whether they can stay on hangs on that.']
    if(m)return [t,'They have to come off before you can start. The booth is asking Park Ops.']
    if(!s.alarms.includes(f.text)&&f.verdict)return [t,o?(wrench?'You have found it. The':'Maintenance: the')+' riders have to come off the train. Ask Park Ops for the evacuation: phone (Y).':'Maintenance says the riders have to come off. The booth is asking Park Ops.']
    return [t,(f.here?'Maintenance is looking at it. ':'Maintenance is on the way. ')+(o?(s.alarms.includes(f.text)?'Acknowledge the message (N), then talk':'Talk')+' to the riders: microphone (P). They hang face down and get uneasy when nobody says anything.':'Keep the platform calm; the booth is talking to the riders.')]
   }
   if(!f.verdict&&s.trains.some(t=>t.v>.01&&t.seats.some(x=>x.p)))return ['Ride error · '+f.text,'The train out there is stopping where it is. '+(o?'Acknowledge the message (N) and get the microphone ready (P).':'The booth has called maintenance.')]
   if(wrench&&f.own)return null
   return ['Ride error · '+f.text,Who()+' is repairing it'+(f.fixAt!=null?', about '+Math.max(1,Math.ceil(f.fixAt-s.time))+' s to go':'')+'. The ride stays down until then.']
  }
  const t='Evacuation '+(e.site==='lift'?'on the lift':'on the safety brake'),next=s.evacList.find(q=>!q.done)?.id??'back',mine=e.pack?.by===by(),r=s.evacRow
  const say=x=>[t,x]
  // Maintenance hangs its lock and waits; the crew brings the riders down.
  if(m){
   if(['tell','ok','station'].includes(next))return say('The booth clears it with Park Ops and empties the station. Then your lock goes on in the electrical room, before anybody goes out.')
   const l=s.lockOffer('maintenance')
   if(!s.lockedOut('maintenance','room')&&!e.clear)return say(l?'Lock the ride out. Next: '+l.label.toLowerCase()+' (F).':'Lock the ride out in the electrical room: LOCKOUT switch OFF, hasp, your own padlock, its key in your pocket. There: Go to (.).')
   if(!e.clear)return say(e.out<e.n?'Your lock is on. The crew brings the riders down, row by row from the back of the train: '+e.out+' of '+e.n+' out.':'Everybody is off. The crew clears the track, then the repair is yours.')
   return null
  }
  if(wrench&&next==='fix')return null
  if(o){
   if(next==='tell')return say('Tell the riders what happens next: microphone (P).')
   if(next==='ok')return say('Park Ops is approving it. Keep the riders informed.')
   if(next==='station'&&s.stuckSeats.length){const k=s.stuckSeats[0];return say(s.stuckName(k)+' stayed shut. Hold ROW '+(Math.floor(k/SEATS)+1)+' and press UNLOCK HARNESS (U) once more.')}
   if(next==='station')return say(s.chassisStuck?'First the train in the station: hold CHASSIS DOWN (C) until its seats are down and the floor is up.':s.locked||s.stationTrain?.seats.some(x=>x.cmd>0&&!x.stuck)?'First the train in the station: hold ALL ROWS (9), UNLOCK HARNESS (U), then FLAP UNLOCK (F), and let everybody off.':s.feetHeld?'Harnesses open, feet still held: hold ALL ROWS (9) and press FLAP UNLOCK (F).':'The riders in the station are stepping off.')
   if(next==='key')return say((s.desk.estop?'':'E-STOP in (Esc). ')+(s.desk.keys.panelPower?(s.desk.panelKey?'Turn the PANEL key OFF (click it), then hold':'Hold')+' the click on it to take it out, and keep it with you.':'')+' Nothing may move while people are on the track.')
  }
  // Everybody who goes out hangs a lock of their own first.
  if(o&&next==='booth')return say('Lock out in the booth, on the wall behind you: LOCKOUT switch OFF, hasp and a padlock off the holder beside it, hasp on, padlock closed, key out. '+(locking()?'Next: '+locking().label.toLowerCase()+' (F, or click it).':'Go back into the booth for it.'))
  if(['tell','ok','station','key','booth'].includes(next))return say('The booth clears it with Park Ops, empties the station, takes the panel key out and locks the ride out.')
  if(next==='lock')return say(Who()+' is locking out in the electrical room.')
  if(!o&&!s.lockedOut(by())&&!e.counted&&(mine||!e.pack&&!e.sent&&r!=null))return say(zone(s.crews[by()])===2?'Your own padlock first: '+(locking()?.label.toLowerCase()??'on the hasp at the LOCKOUT switch')+' (F).':'To go out there, hang a padlock of your own on the hasp in the booth first (F). Or send the exit attendant.')
  if(e.counted&&!e.pack&&r==null&&s.lockout.booth.locks.some(l=>l.who===by())&&(!o||s.lockRest('room')))return say('Everybody is off the track. Take your own lock off in the booth again'+(locking()?': '+locking().label.toLowerCase()+' (F).':'.'))
  const here=near()?.id
  const lift=e.site==='lift'
  if(r!=null&&e.sent&&s.carrier.v)return say(lift?'The platform climbs its rack beside the stairs, up under row '+(r+1)+', with the attendants on it.':'The attendant rolls the step under row '+(r+1)+'.')
  if(e.open!=null&&e.rows[e.open]==='open')return say('Row '+(e.open+1)+' ducks out from under the seats one by one and '+(e.site==='lift'?'goes down the stairs beside the lift, a hand on the rail.':'walks forward to the station.')+' The other rows stay as they hang.')
  if(mine&&r!=null){
   const q=e.rows[r],nm='row '+(r+1),Nm='Row '+(r+1)
   if(e.board!==r){
    const other=s.crews[e.b],aboard=!lift||e.b===by()||!!s.onDeckOf(s.crews[by()]??s.op)
    if(s.carrier.v)return say(lift?'Up it goes, under '+nm+'. Keep your head down below the seats.':'The step rolls under '+nm+'.')
    if(zone(other)!==(lift?1:-1)||!s.lockedOut(e.b,'booth'))return say('With the keys '+(lift?'off the front of the platform and along the walkway to the silver platform at the foot of the lift.':'off the back of the platform and along the walkway.')+' The other attendant hangs a padlock too and follows.')
    if(!aboard)return say('Step onto the silver platform: it carries you both up under '+nm+'. Or climb the stairs beside it; it follows.')
    return say('The other attendant '+(lift?'drives the platform up and puts':'pushes the step under and sets')+' the step for their feet under '+nm+'. The rows go from the back of the train to the front.')
   }
   if(q==='on')return say(here==='flaps'?'Hold F: seat by seat you let the foot flaps go, and their feet come down on the step.':'The step is up. Go behind '+nm+' to let the foot flaps go: feet first, the harness later.')
   if(q==='flaps')return say(here==='pins'?Nm+' stands on the step, still held by the harness. Pin key (F): it frees the lock pins.':'Their feet are on the step. Go to the '+(lift?'stairs\'':'walkway\'s')+' end of '+nm+' with the two keys.')
   if(q==='pins')return say(here==='vests'?'Tell them to hold on and keep their heads down. Vest key (F): it opens the harnesses.':'Back to the end of '+nm+': the second key opens the harnesses.')
   if(q==='off')return say(!e.closed[r]?(here==='shut'?'Hold F: push the empty harnesses of '+nm+' shut again.':Nm+' is empty. From in front of it, push the harnesses back up and shut.'):e.shutting?'The last harness clicks shut.':'The other attendant folds the step away, then on to the next row.')
  }
  if(!e.pack&&r!=null&&!e.sent)return say('The two release keys hang '+(o?'on the wall behind you, beside the way out':'in the booth')+(here==='take'?' (F).':'. Take them (F there)')+' Or send an attendant with them.')
  if(r!=null)return say(e.board==null?(lift?'The attendants ride the silver platform up from the foot of the lift, under the last row.':'The attendants roll the step on wheels under the last row.'):'From the back of the train to the front: feet down on the step, two keys, everybody out from under the seats, harnesses shut, next row.')
  if(next==='count')return say(e.out<e.n?'The last riders are on their way in. '+e.out+' of '+e.n+' out.':o?'Everybody is out: '+e.out+' of '+e.n+'. Phone Park Ops the head count (Y).':'Everybody is out. The booth reports the head count.')
  if(mine)return say('Hang the two keys back on their hooks in the booth'+(here==='hang'?' (F).':'.'))
  if(next==='clear')return say(''+(lift?'The platform goes back down to the foot of the lift':'The step on wheels goes back to its place')+', then the attendants come in.')
  if(next==='fix')return say('Maintenance makes the repair, then takes their lock off in the electrical room.'+(o&&s.lockout.booth.locks.length?' Yours comes off last.':''))
  return say('Everybody off the track; then the ride can be started again.')
 }
 // The morning, one step after another (openclose.js). Null while the ride's
 // own state says it better.
 const mapText=s=>s.inCabinets(s.op)?'':'The cabinets are in the room under the front of the station: over the floor to the load side, round the front end of the gates, down the emergency stairs and round the corner, or the Cabinets view. '
 const switches=s=>cabinets.filter(c=>s.supply[c.id]).length
 const needMode=(s,m)=>s.desk.mode===m?'':'OPERATION to '+m.toUpperCase()+' (M: key in, then turn). '
 const transferKey=s=>s.desk.mode==='transfer'?'':(s.run?'RIDE STOP (X), then ':'')+'TRANSFER to ENABLE (R: key in, then turn). '
 function rearm(s){
  if(s.lockedOff&&!s.stopPressed)return 'The LOCKOUT switch '+(s.lockout.booth.on?'in the electrical room':'on the wall behind you')+' is OFF. '+(locking()?'Next: '+locking().label.toLowerCase()+' (F).':'Lock and hasp off, then turn it ON.')
  if(s.estopIn)return s.desk.estop?'Pull E-STOP out again (Esc), then E-STOP RESET (T) and ACKNOWLEDGE (N).':s.localEstop||s.transfer.estop?'Pull that panel\'s E-stop out again (click it). Then E-STOP RESET (T) and ACKNOWLEDGE (N) at the desk (G).':null
  return s.latched?'E-STOP RESET (T), then ACKNOWLEDGE (N).':s.alarms.length?'ACKNOWLEDGE (N).':null
 }
 function openGuide(s){
  const wrench=s.wrench,o=s.opening,q=s.supply,d=s.desk,fk=s.field?.kind,t='Opening · '
  if(o.signed)return [t+'ready for guests','Every check is done and maintenance has signed. Phone Park Ops (Y): Ready for guests.']
  if(!o.full){
   if(s.testCycles||!o.cycles)return null
   return [t+'crew checks','Still open: '+s.openingList.filter(k=>!k.done&&k.id!=='ready').map(k=>k.text.split(' · ')[0].toLowerCase()).join(', ')+'.']
  }
  // The sheet, the repairs and their own lock: maintenance's hints say it.
  if(wrench&&!o.lock)return null
  if(!o.lock)return [t+'before the power',Who()+' is finishing the track walk. Their lock is on the LOCKOUT switch in the electrical room: nothing is switched on until they take it off.']
  if(!o.power&&switches(s)<cabinets.length)return [t+'power',fk==='cabinetsOn'?Who()+' is switching the cabinets on, from the main down.':mapText(s)+(s.nextSwitch&&s.inCabinets(s.op)?'Next: '+s.nextSwitch.label.replace('Switch on: ','')+' (F, or click its handle). ':'Main disconnect first, then PLC, lift drive, tire drives, chassis and floor drives and the air. ')+(s.inCabinets(s.op)?'':'Or have '+whom()+' do it: phone (Y).')]
  if(!o.power||!o.desk){
   const wait=[q.ready.plc<1?'PLC starting '+Math.round(q.ready.plc*100)+'%':null,q.ready.lift<1?'lift drive charging':null,q.ready.sam<1?'chassis and floor drives testing':null,s.airBase<lowAir?'brake air '+Math.round(s.airBase)+' of '+lowAir+' psi':null].filter(Boolean).join(', ')
   if(!d.panelKey)return [t+'the desk',(wait?'Coming up: '+wait+'. ':'')+(d.keys.panelPower?'Turn the PANEL key to ENABLE at the desk (click it':'Put the PANEL key in at the desk and turn it to ENABLE (click it twice')+(atDesk()?'':'; G goes there')+').']
   if(!d.power)return [t+'the desk','The desk lights up with the PLC: '+wait+'.']
   if(s.time<s.screenBack)return [t+'the desk','The PanelView is starting. '+(rearm(s)??'')]
   const r=rearm(s);if(r)return [t+'the desk',r+(wait?' Still coming up: '+wait+'.':'')]
   return [t+'the desk','Coming up: '+wait+'.']
  }
  const r=rearm(s);if(r&&!s.estopTest)return [t+'E-stop',r]
  const out=(o.estopsLeft??[]).filter(k=>fieldPanels[k])
  if(!o.brakes&&d.mode!=='transfer'&&!fk)return [t+'brake test',s.brakeTest?'Every brake opens and closes, one after another. Listen for them, and watch the OPERATIONS screen.':needMode(s,'manual')+'On the PanelView: MENU, down to DAILY TESTS, open it (or page there with the . key), hold PANELVIEW ENABLE (H) and touch BRAKE TEST.']
  if(!o.lift&&d.mode!=='transfer'&&fk!=='bring'){
   if(!fk&&!o.chain)return [t+'lift check','Have '+whom()+' look along the lift: phone (Y). Then run the chain for them in MANUAL.']
   if(fk==='lift'&&!s.field.told)return [t+'lift check',Who()+' is on the way over. '+(d.mode==='manual'?'RIDE START (I) and LIFT START (O) once they are there.':needMode(s,'manual'))]
   return [t+'lift check',(needMode(s,'manual')||(!s.run?'RIDE START (I), then LIFT START (O). ':!s.liftRun?'LIFT START (O). ':''))+'The chain has to run empty for a few seconds while somebody looks along it.']
  }
  if(fk==='lift')return [t+'lift check',Who()+' tries the E-stop at the foot of the lift and calls when it is done.']
  if(!o.train||d.mode==='transfer'&&fk){
   if(s.run)return [t+(wrench?'trains onto the track':'train 2'),'RIDE STOP (X) first: '+next2()+' comes out of storage over the transfer track.']
   if(fk==='bring')return [t+(wrench?'trains onto the track':'train 2'),s.transfer.enabled?Who()+' is bringing '+next2()+' out of storage from the transfer panel, then tries the E-stops out there.':Who()+' is '+(s.field.at?'at the transfer panel, waiting for you: ':'on the way to the transfer panel. ')+transferKey(s)]
   if(d.mode!=='transfer')return [t+(wrench?'trains onto the track':'train 2'),(s.stored?up(next2())+' stood on its storage track overnight. ':'')+transferKey(s)+'Or have '+whom()+' bring it: phone (Y).']
   if(!o.train&&s.tableHome&&s.stored)return [t+(wrench?'trains onto the track':'train 2'),'At the Transfer panel: hold TRACK TO STORAGE (Y) until the empty transfer track is there. Let go and the pins lock; then TRAIN FORWARD (C) brings '+next2()+' out, and TRACK TO RIDE (Q) takes it home.']
   return null
  }
  if(d.mode==='transfer'&&s.tableHome&&!out.includes('transfer'))return [t+(wrench?'trains onto the track':'train 2'),(wrench?'The trains are on':'Train 2 is on')+' and the transfer track is locked. Turn TRANSFER back to OFF (R) and take the key out (hold the switch down).']
  if(out.length)return [t+'E-stops','Left out by the ride: '+out.map(k=>fieldPanels[k].name.toLowerCase()).join(', ')+'. '+(d.mode==='transfer'?'You may walk there now':'With TRANSFER on ENABLE (R), or your own lock on, you may walk there')+' (or use the views): press each red button and pull it out again.']
  if(d.mode==='transfer')return [t+'back to the desk','TRANSFER to OFF (R), then take the key out (hold the switch down).']
  if(d.mode!=='auto')return [t+(o.brakes?'back to AUTO':'next check'),o.brakes?needMode(s,'auto')+'Then take the key out (hold the switch down).':'Still open: the brake test.']
  if(!o.estops&&!s.estopTest){
   const left=o.estopsLeft??[]
   if(left.some(k=>s.panels[k]))return [t+'E-stops','Have the rear load attendant try the E-stop on the ENABLE box: the button under the list.']
   if(left.includes('desk'))return [t+'E-stops','Now yours: E-STOP in (Esc), out again (Esc), E-STOP RESET (T), ACKNOWLEDGE (N).']
  }
  if(!o.pa)return [t+'microphone','Try the microphone (P): any announcement.']
  if(!s.run&&!s.estopIn&&!s.latched)return [t+'empty trains','RIDE START (I). Then '+s.testCycles+' empty trains, checked and dispatched like any other, two laps for each train.']
  if(!s.testCycles&&!o.cycles)return [t+'last empty train','Wait until both trains are home again. '+Who()+' watches the last lap.']
  if(!s.testCycles)return [t+'nearly there','Still open: '+s.openingList.filter(k=>!k.done&&k.id!=='ready').map(k=>k.text.split(' · ')[0].toLowerCase()).join(', ')+'.']
  return null
 }
 // The evening, in reverse.
 function closeGuide(s){
  const d=s.desk,t='Closing · ',c=Object.fromEntries(s.closingList.map(k=>[k.id,k.done])),fk=s.field?.kind
  if(s.shutdown.done)return null
  if(s.readyToClose)return [t+'last call','Everything is off and locked. Phone Park Ops (Y): Ride closed for the night.']
  if(!c.panel){
   if(!d.power)return d.panelKey?null:[t+'the desk','Take the PANEL key out: hold the click on it.']
   const r=rearm(s);if(r)return [t+'E-stop',r]
   if(!c.train)return [t+'station train',s.floor<.995||s.chassisStuck?'Hold CHASSIS DOWN (C) until the seats are down and the floor is up.':!s.locked?'Hold ALL ROWS (9) and press LATCH HARNESS (K). The attendants push every harness down and every pair of flaps shut.':s.stationTrain?.seats.some(x=>x.cmd===1)?'Hold ALL ROWS (9) and press LOCK HARNESS (L) once the attendants have pushed them all down.':s.toCall.length?'Seat '+s.toCall.map(k=>(Math.floor(k/SEATS)+1)+'-'+(k%SEATS+1)).join(', ')+' shows OPEN: call it out, microphone (P), then 1.':'The attendants push every harness down and every pair of flaps shut, all 32 seats.']
   if(s.run)return [t+'ride stop','RIDE STOP (X).']
   if(!c.store){
    if(fk==='store')return [t+'second train',s.transfer.enabled?Who()+' is putting the train into storage from the transfer panel.':Who()+' is '+(s.field.at?'at the transfer panel, waiting for you: ':'on the way to the transfer panel. ')+transferKey(s)]
    if(d.mode!=='transfer')return [t+'second train','One train goes onto a storage track for the night. '+transferKey(s)+'Or have '+whom()+' do it: phone (Y).']
    if(s.stored&&!s.table.moving)return [t+'second train','The train is in storage. Hold TRACK TO RIDE (Q) until the empty transfer track is back; let go and the pins lock.']
    return null
   }
   if(d.mode==='transfer')return [t+'the desk','TRANSFER to OFF (R).']
   if(d.mode!=='auto'||d.bypass)return [t+'the desk',needMode(s,'auto')+(d.bypass?'MAINTENANCE BYPASS off (B). ':'')]
   if(d.trainBypass)return [t+'the desk','TRAIN ERROR BYPASS off (Z).']
   if(d.keys.mode||d.keys.transferKey||d.keys.bypass||d.keys.trainBypass)return [t+'the desk','Take the loose key out: hold '+(d.keys.mode?'OPERATION (M)':d.keys.transferKey?'TRANSFER (R)':d.keys.bypass?'MAINTENANCE BYPASS (B)':'TRAIN ERROR BYPASS (Z)')+' down.']
   return [t+'the desk','Turn the PANEL key OFF (click it).']
  }
  if(fk==='cabinetsOff')return [t+'cabinets',Who()+' is switching the cabinets off, then locks out beside them.']
  if(s.nextSwitch)return [t+'cabinets',mapText(s)+(s.inCabinets(s.op)?s.nextSwitch.label+' (F, or click it).':'Air, chassis and floor drives, tires, lift, PLC, then the main; then lock out beside them. Or have '+whom()+' do it: phone (Y).')]
  if(!c.lock)return [t+'lock out',mapText(s)+(locking()?'Next: '+locking().label.toLowerCase()+' (F, or click it).':'LOCKOUT switch OFF, hasp and a padlock off the holder, hasp on, padlock closed, key out.')]
  return null
 }
 // One harness in the station that UNLOCK HARNESS does not open (release.js).
 function rescueGuide(s,o){
  const q=s.rescue,mine=q.pack?.by===by(),here=near()?.id,say=x=>[q.name+' will not open',x]
  if(!q.pack){
   if(q.by!=null)return say('UNLOCK HARNESS did not do it. The exit attendant is on the way to the booth for the release keys.')
   return say('UNLOCK HARNESS did not do it. Take the two release keys off their hook '+(o?'on the wall behind you':'in the booth')+' (F) and open it at the seat, or send the exit attendant.')
  }
  if(!mine)return say(q.open?'The harness is open. The attendant takes the keys back to their hook.':'The attendant opens it at the seat, with one key for the pins and one for the vest.')
  if(!q.open)return say(here==='pinKey'?'Pin key (F): it frees the lock pins.':here==='vestKey'?'Vest key (F): it opens the harness.':'Take the keys to the front of '+q.name.toLowerCase()+'.')
  return say('Hang the release keys back up in the booth'+(here==='hang'?' (F).':'.'))
 }
 // ---- Drawing.
 function paint(){
  const s=getSim(),o=op()
  id('jobBar').hidden=!o&&!mech();for(const k of ['paOpen','phoneOpen','sitOpen'])id(k).hidden=!o
  // The last thing said over a loudspeaker or the phone, or called out on
  // the platform.
  const said=[s.pa&&{at:s.pa.at,from:'Microphone',text:s.pa.text,pa:true},...s.radio.slice(0,2).map(q=>({...q,from:q.from===(mech()?'Maintenance':'Booth')?'You, on the phone':q.from+', on the phone'})),...s.feed.slice(0,1).map(q=>({at:q.at,from:q.who==='Camera'?'Lift camera':q.who==='Maintenance'?'Maintenance':'Platform',text:q.text}))].filter(q=>q&&s.time-q.at<(q.pa?14:q.from==='Platform'||q.from==='Maintenance'||q.from==='Lift camera'?8:16)).sort((a,b)=>b.at-a.at).slice(0,3)
  if(!o&&!mech())for(const q of said)if(q.from==='You, on the phone')q.from='Booth, on the phone'
  const ck=said.map(q=>q.at+q.text).join('|')
  if(ck!==callKey){callKey=ck;const box=id('call');box.hidden=!said.length;box.replaceChildren(...said.map(q=>{const d=document.createElement('div'),b=document.createElement('b');b.textContent=q.from+' ';d.append(b,q.text);return d}))}
  // The open menu.
  if(menu){
   const q=entries(),k=menu+q.map(e=>e.id+e.label).join()
   if(k!==menuKey){menuKey=k;const box=id('choices');box.hidden=false
    const head=document.createElement('span');head.textContent=menu==='pa'?'Microphone':menu==='trains'?'Trains running: '+s.inService.length:menu==='go'?'Go to':q.length?'Phone':'Nobody to call right now.';box.replaceChildren(head,...q.map((e,i)=>{const b=document.createElement('button');b.textContent=(i+1)+' · '+e.label;b.onclick=()=>choose(i);return b}))}
   if(!q.length&&menu==='phone'&&!emptyAt)emptyAt=performance.now()+2200
   if(emptyAt&&(q.length||performance.now()>emptyAt)){emptyAt=0;if(!q.length)close()}
  }
  id('paOpen').classList.toggle('lit',o&&atDesk()&&(!!s.evac&&!s.evac.told||s.toCall.length>0||s.filming&&s.filming.told==null||s.trains.some(t=>t.stuckAt!=null&&s.time-Math.max(t.stuckAt,s.paAt,t.talkedAt??0)>25)))
  id('trainsOpen').classList.toggle('lit',o&&!!s.wish&&s.time-s.wish.at<120)
  id('sitOpen').textContent=(s.op.sits?'Stand up':'Sit down')+' · ;'
  {const c=s.passage,h=id('handsOpen'),t=(s.handsOff.on?'Hands back':'Hands off')+' · Q';h.hidden=!o||!c&&!s.handsOff.on;h.classList.toggle('lit',!!c&&(c.phase==='ask'&&!s.handsOff.on||c.phase==='over'&&s.handsOff.on));if(h.textContent!==t)h.textContent=t}
  id('phoneOpen').classList.toggle('lit',o&&s.phoneList.some(q=>q.id==='ready'||q.id==='closed'||q.id==='count'&&s.evac?.out>=s.evac?.n||q.id==='evac'&&s.activeFaults.some(f=>f.verdict)))
  // What F does right here.
  const q=lockFirst()&&locking()||near()||nextCabinet()||doorHere(),e=s.evac,sec=s.packWork?.hold??0,uk=q?q.label+(q.key??'')+(q.hold?Math.round(sec*20):''):''
  if(uk!==useKey){useKey=uk;work.hidden=!q;if(q){work.textContent=q.label+' · '+(q.key??'F');work.style.background=q.hold?'linear-gradient(90deg,#2f8f55 '+Math.round(sec/(holds[q.id]??3)*100)+'%,#304258 0)':'#304258'}}
  id('sendPack').hidden=!(e&&!e.pack&&!e.sent&&getRole()!=='staff'&&e.order.some(r=>e.rows[r]!=='off')||!e?.pack&&s.rescue&&!s.rescue.pack&&s.rescue.by==null&&getRole()!=='staff')||mech()
  // The lists.
  const open=s.opened?null:s.opening,shut=s.shutdown&&getRole()!=='attendant'
  const list=e?s.evacList:open?s.openingList:shut?s.closingList:[]
  const lk=(e?'e':open?'o':'c')+list.map(q=>q.text+q.done).join()
  if(lk!==listKey){
   listKey=lk;id('tasks').hidden=!list.length
   if(list.length){id('taskTitle').textContent=e?'Evacuation':open?'Opening the ride':'Closing the ride';const now=list.findIndex(q=>!q.done);id('taskList').replaceChildren(...list.map((q,i)=>{const d=document.createElement('div');d.className=q.done?'done':i===now?'now':'';d.textContent=q.text;return d}))}
  }
  id('wallStops').hidden=!(open&&o&&s.desk.power&&open.estopsLeft?.some(k=>s.panels[k])&&(!open.full||open.train&&s.desk.mode==='auto'))
 }
 let emptyAt=0
 // ---- The shift report.
 function report(){
  releaseInputs()
  const s=getSim(),r=s.shiftReport,box=id('reportBody'),el=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d}
  const facts=[['Riders',r.riders],['Riders per hour',r.time>240?r.perHour:'—'],['Trains sent',r.dispatches],['Dispatch interval',r.interval?mmss(r.interval):'—'],['Up time',Math.round(r.up*100)+'%'],['Average wait',r.wait?Math.round(r.wait/60)+' min':'—'],['Phone calls',r.calls],['Announcements',r.pa],['Trains running',s.trainNote]]
  const grid=el('div','facts');for(const [k,x] of facts){const d=el('div','',k);d.append(el('b','',x));grid.append(d)}
  const rows=(title,list,none)=>{const h=el('h3','',title),d=el('div','rows');for(const [a,b] of list.length?list:[[none,'']]){const q=el('div','',a);q.append(el('b','',b));d.append(q)}return [h,d]}
  const hour=h=>(h+11)%12+1+(h%24<12?' am':' pm')
  box.replaceChildren(el('div','eyebrow','SUPERMAN: ULTIMATE FLIGHT · '+clockAt(s,s.time)),el('h2','','Shift report'),grid,
   ...rows('Riders by the hour',r.hourly.map(q=>[hour(q.hour),q.riders+' riders · '+q.cycles+' trains']),'No riders yet'),
   ...rows('Downtime',r.down.map(d=>[clockAt(s,d.at)+' · '+d.why,mmss(d.to-d.at)]),'None'),
   ...(s.wrench?mechReport(s,rows):[]),
   ...rows('Evacuations',r.evacuations.map(q=>[clockAt(s,q.at)+' · '+(q.site==='lift'?'Lift':'Safety brake'),q.n+' riders · '+mmss(q.seconds)]),'None'),
   ...rows('Guests',[['Turned away or taken off',String(r.removed)],['Items by the fence or handed in',String(r.found)]]),
   ...rows('What held up a waiting train',s.holdupList.map(q=>[q.text+(q.n>1?' · '+q.n+' times':''),mmss(q.secs)]),'Nothing'),
   ...s.trainLog.length?rows('Trains on and off',s.trainLog.map(q=>[q.text,clockAt(s,q.at)])):[],
   ...rows('Notes on the shift',r.conduct.slice(0,8).map(c=>[c.text,clockAt(s,c.at)]),'Nothing to note'))
  id('report').showModal()
 }
 id('reportOpen').onclick=report;id('closeReport').onclick=()=>id('report').close()
 return {open,close,digit,use,near,locking,guide,paint,report,get menu(){return menu}}
}
