import {proof} from './controller.js'
import {boothSignal,seen} from './riders.js'
import {catalog,find,short,blocks,faultReset,maintReset,proxOK,pawlOK,entryLocked,exitLocked,faultEvent,settle,techNeedsEmpty,rideDown} from './faults.js'

// Human and automated commands share the same plant permissives.
export const pages=['MAIN','ALARM','SEATS','AIR','I/O','MAINT']
const two=n=>String(Math.floor(n)).padStart(2,'0')
export const stamp=t=>two(t/3600)+':'+two(t/60%60)+':'+two(t%60)
export const names={program:'AUTO / MANUAL',stop:'E-STOP',reset:'RESET STOP',fault:'FAULT RESET',boost:'LAUNCH',return:'OPERATOR DOWN',bars:'RESTRAINTS',weigh:'WEIGH',fill:'FILL',vent:'VENT VALVE',power:'POWER KEY',mode:'MAINT KEY',mdown:'MAINT DOWN',mreset:'MAINT RESET',lights:'WORK LIGHTS',lamp:'LAMP TEST'}
export const label=k=>names[k]||k.toUpperCase()
// Gauge scaling. The supply receiver runs near 340 PSI. A full shot charge is 300.
export const psi={supply:a=>Math.round(a*340),tank:t=>Math.round(t*300)}
export const lbs=kg=>Math.round(kg*2.20462)
export const CAR=1840
const DOCK=.006
export function initConsole(s){
 Object.assign(s,{program:'manual',sequence:false,slowDown:false,guardWeigh:false,page:0,history:[],historyPage:0,showHistory:false,notice:'',noticeUntil:0,commandTime:0,lastCommand:'',resetAt:-1,maintResetAt:-1,samples:[],sampleAt:0,
  stopPressed:false,admit:false,checkingRequested:false,exitRequested:false,closingCall:false,
  autoBoard:true,autoCheck:true,autoExit:true,radio:[],silenced:false,ventOpen:false,lights:true,lampUntil:0,jogTarget:0,
  cover:{weigh:0,vent:0},coverAt:{weigh:-9,vent:-9},unloadRequested:false,modeKey:'run'})
 record(s,'CONTROL POWER ON')
}
export function record(s,message,alarm=false){
 s.history.unshift({at:s.time,message,alarm})
 s.history.length=Math.min(s.history.length,200)
}
export function radio(s,from,text){
 s.radio.unshift({at:s.time,from,text})
 s.radio.length=Math.min(s.radio.length,30)
 s.event('radio')
}
export function sample(s){
 if(s.time<s.sampleAt)return
 s.sampleAt=s.time+.25
 s.samples.push([s.time,s.air,s.tank])
 if(s.samples.length>121)s.samples.shift()
}
export const allClosed=s=>s.bankSeats.every((b,i)=>proxOK(s,i))
export const allLocked=s=>s.bankSeats.every((b,i)=>pawlOK(s,i))
export const allProven=s=>allClosed(s)&&allLocked(s)
export const provenCount=s=>s.bankSeats.filter((b,i)=>proxOK(s,i)&&pawlOK(s,i)).length
export const maint=s=>s.key==='maint'
export const filling=s=>s.phase==='charging'||(s.phase==='summit'&&s.refilledAt==null)
export const driving=s=>s.phase==='flight'&&s.t<.6||s.phase==='lift'
export const lowered=s=>['weighing','weighed','charging','fillhold','armed','delay','vent'].includes(s.phase)
// Physical inputs and the outputs the PLC drives, as listed on the I/O page.
export function inputs(s){
 return [
  ['I:1/00','CONTROL POWER',s.power],['I:1/01','BOOTH E-STOP OK',!s.stopPressed],
  ['I:1/02','PLATFORM E-STOP OK',!s.platformStop],['I:1/03','SAFETY RELAYS OK',s.plc.k2&&!s.stop&&!find(s,'relay')?.active],
  ['I:1/04','ENTRY GATE CLOSED',s.entrance===0],['I:1/05','ENTRY GATE LOCKED',s.entrance===0&&entryLocked(s)],
  ['I:1/06','EXIT GATE CLOSED',s.exit===0],['I:1/07','CARRIAGE HOME',s.height<DOCK&&!s.plc.homeFault],
  ['I:1/10','ALL SEATS CLOSED',allClosed(s)],['I:1/11','ALL PAWLS LOCKED',allLocked(s)],
  ['I:1/12','ENABLE PB',!!s.clearHeld],['I:1/13','WIND BELOW LIMIT',s.wind<30],
  ['I:1/14','SUPPLY PRESSURE OK',s.air>.9],s.drop?['I:1/15','TOP BRAKE PRESSURE',!find(s,'brake')]:['I:1/15','LAUNCH VLV CLOSED',!find(s,'valve')?.active&&!driving(s)&&!(s.valveTravel>.01)],
  ['I:1/16','EXIT GATE LOCKED',s.exit===0&&exitLocked(s)]
 ]
}
export function outputs(s){
 const p=s.phase
 return [
  ['O:2/00','RESTRAINT RELEASE',!s.lockSelected],['O:2/01','WEIGH LIFT',lowered(s)],
  ['O:2/02','FILL VALVE',filling(s)],['O:2/03','VENT VALVE',s.ventOpen||['vent','lower','settle'].includes(p)||p==='abort'&&s.tank>0],
  [s.drop?'O:2/04':'O:2/04',s.drop?'LIFT VALVE':'LAUNCH VALVE',driving(s)],['O:2/05','LAUNCH PERMISSIVE',!!s.ready],
  ['O:2/06','COMPRESSOR 1',s.comps[0].run],['O:2/07','COMPRESSOR 2',s.comps[1].run]
 ]
}
// Kept for the trend legend and older callers: the launch permissive chain.
export const conditions=s=>inputs(s).map(([,n,v])=>[n,v])
function restraintIssue(s){
 if(s.bar!==1)return 'RESTRAINTS NOT LOCKED'
 const open=s.bankSeats.findIndex((b,i)=>!proxOK(s,i))
 if(open>=0)return 'SEAT '+two(open+1)+' NOT CLOSED'
 const pawl=s.bankSeats.findIndex((b,i)=>!pawlOK(s,i))
 if(pawl>=0)return 'SEAT '+two(pawl+1)+' PAWL NOT LOCKED'
 return ''
}
function platformIssue(s){
 if(s.entrance>0)return 'ENTRY GATE OPEN'
 if(!entryLocked(s))return 'ENTRY GATE NOT LOCKED'
 if(s.exit>0)return 'EXIT GATE OPEN'
 if(!exitLocked(s))return 'EXIT GATE NOT LOCKED'
 if(!s.clearHeld)return 'NO ENABLE'
 return ''
}
const emptyIssue=s=>s.count?'CAR OCCUPIED':s.entrance>0||s.exit>0?'GATE OPEN':''
// Role-free permissive check. Empty string means the PLC will act.
export function inhibit(s,k){
 const p=s.phase,m=maint(s)
 if(k==='stop'||k==='lights')return ''
 if(s.duty?.stage==='filed')return 'STATION CLOSED'
 if(s.duty?.stage==='opening'&&!s.duty.shop&&['mode','weigh','bars','jogUp'].includes(k))return 'STARTUP CHECK DUE'
 if(s.tech?.stage==='working'&&s.shop.job&&['mode','bars','weigh','jogUp'].includes(k))return 'SERVICE ACTIVE'
 if(s.shop.player&&k==='mode'&&s.modeKey==='maint')return 'SERVICE SIGNOFF DUE'
 if(k==='program'&&s.plc.keyFault)return 'SELECTOR INPUT FAULT'
 if((k==='mode'||k==='power')&&s.loadingMotion)return 'RESTRAINTS MOVING'
 if(k==='mode'&&!s.power&&s.modeKey==='maint'&&(s.testRequired||s.shop.job))return 'SERVICE CHECK DUE'
 if(k==='mode')return s.power&&p!=='idle'?'CYCLE ACTIVE':!s.power||m?modeBack(s):s.count?'CAR OCCUPIED':s.called&&!s.done&&(s.gate>0||!s.magnet)?'GATE NOT LOCKED':''
 if(k==='power')return s.power&&p!=='idle'?'CYCLE ACTIVE':''
 if(!s.power)return 'POWER OFF'
 if(s.time<s.bootUntil)return 'PLC STARTING'
 if(k==='lamp'||k==='fault')return ''
 if(k==='program')return !s.run?'RUN MODE REQUIRED':!s.stationPhase||s.height>DOCK||s.tank>0?'CHANGE ONLY AT STATION':s.stop?'STOP LATCHED':''
 if(k==='reset'){
  if(!s.stop)return 'NO STOP LATCHED'
  if(s.stopPressed)return 'BOOTH E-STOP PRESSED'
  if(s.platformStop)return 'PLATFORM E-STOP PRESSED'
  if(find(s,'relay')?.active)return 'K2 FEEDBACK FAULT'
  return p==='idle'?'':'CAR RETURNING'
 }
 if(k==='mreset')return m?'':'MAINT KEY REQUIRED'
 if(s.stop)return 'STOP LATCHED'
 if(k==='vent'){
  if(s.ventOpen)return ''
  return ['idle','weighed','charging','fillhold','armed','vent'].includes(p)&&s.height<.7?'':'CYCLE ACTIVE'
 }
 if(k==='mdown'){
  if(!m)return 'MAINT KEY REQUIRED'
  return p==='jog'||p==='idle'&&s.height>0?'':s.height<DOCK?'CAR AT HOME':'CYCLE ACTIVE'
 }
 if(k==='jogUp'){
  if(!m)return 'MAINT KEY REQUIRED'
  if(p!=='idle'&&p!=='jog')return 'CYCLE ACTIVE'
  if(s.bar!==1)return 'RESTRAINTS NOT LOCKED'
  return emptyIssue(s)||(s.height>9.1?'JOG LIMIT':'')
 }
 if(k==='return'){
  if(s.slowDown)return 'SLOW RETURN ACTIVE'
  if(['weighing','weighed','charging','fillhold','armed','delay','lift','summit','flight','bounce','return','vent','jog'].includes(p))return ''
  if(p==='idle'&&(s.height>0&&s.height<.7||s.tank>0))return ''
  return p==='idle'?'NO CYCLE ACTIVE':'NOT AVAILABLE'
 }
 if(k==='bars'){
  if(p==='checking'||p==='recall')return 'CREW ON PLATFORM'
  if(s.restraintMotion)return 'RESTRAINTS MOVING'
  if(p!=='idle'&&p!=='boarding')return 'CYCLE ACTIVE'
  if(s.height>DOCK)return find(s,'home')?'CARRIAGE NOT HOME':'CAR NOT AT STATION'
  if(s.bar>.5)return s.tank>0?'TANK NOT VENTED':''
  if((s.done||s.unloadRequested)&&!m)return 'UNLOAD IN PROGRESS'
  return blocks(s,'lock')
 }
 if(k==='weigh'){
  if(s.run&&s.program==='auto'&&s.role==='operator'&&s.faults.some(f=>f.id!=='weigh'||f.cause!=='rider'))return 'CLEAR ALARMS FIRST'
  if(s.ventOpen)return 'VENT VALVE OPEN'
  if(p==='weighing')return 'WEIGH IN PROGRESS'
  if(!s.plc.k2)return 'K2 NOT READY'
  if(s.run&&!s.done&&(p==='boarding'||p==='idle')&&!entryLocked(s))return platformIssue(s)
  if(s.restraintMotion)return 'RESTRAINTS MOVING'
  if(p!=='idle'&&p!=='weighed')return 'CYCLE ACTIVE'
  if(s.done&&!m)return 'CYCLE COMPLETE'
  if(p==='idle'&&s.height>DOCK)return 'CARRIAGE NOT HOME'
  return restraintIssue(s)||(m?emptyIssue(s):platformIssue(s))||blocks(s,'weigh')
 }
 if(k==='fill'){
  if(p==='charging')return 'FILL IN PROGRESS'
  if(p==='armed')return 'TANK AT SETPOINT'
  if(p==='vent')return 'VENTING'
  if(p==='fillhold')return 'FILL VALVE NOT RESPONDING'
  if(p!=='weighed')return 'WEIGH REQUIRED'
  if(!s.weightValid)return 'WEIGHT NOT VALID'
  if(s.ventOpen)return 'VENT VALVE OPEN'
  if(s.air<.9||s.air<s.targetTank*.94)return 'SUPPLY PRESSURE LOW'
  return restraintIssue(s)||(m?emptyIssue(s):platformIssue(s))||blocks(s,'fill')
 }
 if(k==='boost'){
  if(p!=='armed')return p==='charging'?'TANK FILLING':['delay','lift','summit','flight','bounce','return'].includes(p)?'CYCLE ACTIVE':'TANK NOT CHARGED'
  if(s.tank<s.targetTank-.001)return 'TANK BELOW SETPOINT'
  if(s.ventOpen)return 'VENT VALVE OPEN'
  return restraintIssue(s)||(m?emptyIssue(s):platformIssue(s))||blocks(s,'launch')||proof(s)
 }
 return 'UNAVAILABLE'
}
function modeBack(s){
 if(!s.power)return ''
 if(s.height>DOCK)return 'CARRIAGE NOT HOME'
 if(s.bar>0)return 'RELEASE RESTRAINTS'
 if(s.testRequired>0)return s.testRequired+' TEST CYCLE'+(s.testRequired>1?'S':'')+' DUE'
 if(s.faults.some(f=>catalog[f.id].key))return 'MAINT RESET REQUIRED'
 return blocks(s,'run')
}
export const reason=(s,k)=>s.role!=='operator'?'BOOTH ONLY':s.program==='auto'&&s.run&&['boost','fill'].includes(k)?'AUTO · START WITH WEIGH':inhibit(s,k)
export const pending=s=>s.called&&!s.done&&!s.count&&s.group>0&&s.phase==='idle'&&!s.closingCall
// Status line from what the PLC can sense: phase it commands, gate switches,
// magnet, seat switches and the ENABLE input. Guests and crew are invisible to it.
export function stationStatus(s){
 const p=s.phase
 if(!s.power)return 'POWER OFF'
 if(s.time<s.bootUntil)return 'PLC STARTING'
 if(s.slowDown)return 'SLOW RETURN'
 if(s.stop)return s.stopPressed?'E-STOP BOOTH':s.platformStop?'E-STOP PLATFORM':p==='idle'?'STOP RESET REQD':'E-STOP RETURN'
 const named={weighing:'WEIGHING',weighed:s.weightValid?'WEIGHED':'WEIGHT INVALID',charging:'FILLING',fillhold:'FILL FAULT',vent:'VENTING',
  armed:s.ready?'READY':'LAUNCH INHIBIT',delay:'LAUNCH SEQUENCE',lift:'LIFT',summit:'TOP BRAKE HOLD',flight:'LAUNCH',bounce:'RIDE CYCLE',
  return:'RETURN',abort:'CONTROLLED DESCENT',lower:'CYCLE CANCEL',settle:'RESIDUAL VENT',jog:'MAINT JOG',locking:'LOCKING',unlocking:'RELEASING'}
 if(s.restraintMotion)return named[s.restraintMotion]
 if(named[p])return named[p]
 if(s.height>DOCK)return maint(s)?'CAR RAISED':'CAR NOT HOME'
 if(maint(s))return s.bar?'MAINT · LOCKED':'MAINTENANCE'
 if(s.entrance>0)return 'ENTRY GATE OPEN'
 if(s.exit>0)return 'EXIT GATE OPEN'
 if(!exitLocked(s))return 'EXIT GATE UNLOCKED'
 if(!s.bar)return s.done?'CYCLE COMPLETE':'RESTRAINTS OPEN'
 if(s.done)return s.interrupted?'INTERRUPTED':'CYCLE COMPLETE'
 if(!allProven(s))return 'RESTRAINT NOT PROVEN'
 if(!entryLocked(s))return 'GATE NOT LOCKED'
 return s.clearHeld?'ENABLE ON':'WAIT ENABLE'
}
// Booth hints describe the plant, not the next button. Faults name the symptom only.
export function operatorHint(s){
 const p=s.phase,f=s.faults.find(f=>!f.acked)||s.faults.find(f=>f.active)||s.faults[0]
 if(!s.power)return ['Control power off','Turn the POWER key to ON.']
 if(s.time<s.bootUntil)return ['PLC starting','Control power cycling. Self test in progress.']
 const sign=!s.stop&&boothSignal(s)
 if(sign)return sign
 if(s.stop){
  if(s.stopPressed)return ['Emergency stop','Booth E-stop is pressed in. Pull it out to release.']
  if(s.platformStop)return ['Emergency stop','Platform E-stop pressed. The crew must release it.']
  if(f?.id==='relay')return ['Emergency stop',short(f)]
  return ['Emergency stop',p==='idle'?'Release complete. Press RESET STOP, then FAULT RESET.':'Car returning to the station.']
 }
 if(f)return ['Fault F'+f.code,f.text+(f.active?' · check the PLC':' · condition cleared, reset to continue')]
 // Park Ops called the hold on the booth phone. The PLC knows nothing of it.
 if(s.weatherHold&&p==='idle'&&s.height<.006){
  if(s.count&&!s.done&&s.bar)return ['Weather hold','Lightning within 10 miles. Do not dispatch. Turn RESTRAINTS to RELEASE so the crew can unload.']
  if(!s.count)return ['Weather hold','Station clear. Wait for Park Ops to lift the hold, 30 minutes after the last strike.']
 }
 if(maint(s)){
  if(p==='jog')return ['Maintenance jog',Math.round(s.height/.3048)+' ft · MAINT DOWN lowers the car.']
  if(p!=='idle')return ['Maintenance test',stationStatus(s)]
  return ['Maintenance mode',s.testRequired?s.testRequired+' empty test cycle'+(s.testRequired>1?'s':'')+' required before RUN.':'Crew holds the queue. Turn the MAINT key to RUN to reopen.']
 }
 if(s.slowDown)return ['Operator Down · slow return','Launch interrupted. Wait for descent and full venting.']
 if(s.run&&s.program==='auto'&&!s.sequence&&['weighed','armed','charging'].includes(p))return ['AUTO held','Press DOWN to cancel. Start again with WEIGH.']
 if(s.sequence)return ['AUTO · '+stationStatus(s),({weighing:'Hydraulic posts lifting the carriage.',weighed:'Weight captured. Waiting for fill.',charging:'Charging to '+psi.tank(s.targetTank)+' PSI · automatic dispatch follows.',armed:'Automatic dispatch pending.'})[p]||'Program running.']
 const weight=lbs(s.mass).toLocaleString()+' lb'
 const hints={
  weighing:['Weighing','Hydraulic posts lifting the carriage for weighing.'],
  weighed:[s.weightValid?'Weighed · '+weight:'Weight not valid',s.weightValid?'FILL charges the tank for this load. WEIGH repeats the reading.':'Load cells disagree.'],
  charging:['Filling '+(s.drop?'turbo':'shot')+' tank',psi.tank(s.tank)+' of '+psi.tank(s.targetTank)+' PSI'],
  fillhold:['Fill stopped','Tank pressure stopped rising.'],vent:['Venting','Tank pressure falling.'],
  armed:s.ready?['Ready to launch','Hold LAUNCH for one second.']:['Launch inhibited',inhibit(s,'boost')],
  delay:['Launch sequence','Launch valve opening.'],lift:['Lift','Climbing at 12 mph. The turbo tank charge drives the lift.'],
  summit:['Top brake holding','Turbo tank recharging. The drop fires automatically.'],flight:['Space Shot','Pneumatic launch.'],
  bounce:[s.v>0?'Rebound':s.drop?'Turbo Drop':'Descent','Automatic cycle.'],return:['Returning','Car lowering to the station.'],
  abort:['Controlled descent','Car returning slowly after Operator Down.'],lower:['Cycle cancelled','Car lowering, tank venting. Restraints stay locked.'],
  settle:['Residual vent','Car settling onto its home switch.'],locking:['Locking restraints',''],unlocking:['Releasing restraints',''],
  checking:['Crew checking','Attendants checking restraints and belts.'],recall:['Crew returning','Checks interrupted.'],
  boarding:[s.access?'Alternate access at exit':'Crew loading',s.count+' of '+s.group+' seated. '+(s.bar?'Restraints locked.':'You can select LOCK during boarding.')],exiting:['Unloading','Guests leaving by the exit.'],
  opening:['Exit opening',''],closing:['Gates closing',''],resetting:['Unload complete','Crew closing and locking the unload gate.']
 }
 if(s.restraintMotion)return hints[s.restraintMotion]
 if(p!=='idle')return hints[p]||[stationStatus(s),'']
 if(s.height>DOCK)return ['Car not home','Carriage resting above its home switch.']
 if(s.done)return s.bar?['Cycle complete','Turn RESTRAINTS to RELEASE for unloading.']:['Unloading','Crew is unloading the car.']
 if(s.clearHeld&&!seen(s,'clear'))return ['ENABLE input on','Wait for the attendant\'s thumbs up before you weigh.']
 if(s.crewClear&&!s.clearHeld)return ['ENABLE not held','The attendant must hold ENABLE at their panel.']
 if(s.crewClear)return ['All clear · thumbs up',s.air<.9?'Supply recovering · '+psi.supply(s.air)+' PSI':s.program==='auto'?'Press green WEIGH to start automatic fill and launch.':'Press WEIGH, then FILL and hold LAUNCH.']
 if(!s.count&&s.bar)return ['Empty car locked','Turn RESTRAINTS to RELEASE to let the next group board.']
 if(s.count&&(s.gate||!entryLocked(s)||s.settling)){
  const title=s.gate?'Load gate closing':s.settling?'Guests seating':'Load gate unlocked'
  return [title,s.bar?'Restraints locked. Waiting for the crew checks.':s.relock?'Wait for the attendant’s closed fist.':'You can select LOCK while the crew finishes loading.']
 }
 if(s.bar)return ['Restraints locked','Waiting for the crew all clear.']
 if(s.count&&s.count===s.group)return s.relock?['Car loaded','Wait for the attendant’s closed fist, then turn RESTRAINTS to LOCK.']:['Load gate locked','Turn RESTRAINTS to LOCK.']
 if(s.called)return ['Crew loading',s.magnet?'Crew unlocking the load gate.':'Load gate unlocked for the next group.']
 return techNeedsEmpty(s)?['Queue held','Maintenance has the crew holding the line.']:['Station ready','Crew loads the next group on their own.']
}
function openCover(s,k){
 s.cover[k]=1;s.coverAt[k]=s.time;s.event('cover')
}
// Refusals that come from crew procedure rather than a PLC input. They stay
// on the operator's hint line and never reach the PanelView message bar.
export const unsensed=new Set(['CREW ON PLATFORM','UNLOAD IN PROGRESS','CAR OCCUPIED','STATION CLOSED','STARTUP CHECK DUE','SERVICE ACTIVE','SERVICE SIGNOFF DUE','LC CAL · CAR OCCUPIED'])
function notify(s,text,reason=text){s.notice=text;s.noticeUntil=s.time+3.5;s.noticeSensed=!unsensed.has(reason)}
export function request(s,k,internal=false){
 if(!internal&&s.role!=='operator')return false
 // Hinged guards: the first press only lifts the cover, so the button under it stays out.
 // A second press, with the guard up, works the control.
 if((k==='weigh'&&s.guardWeigh||k==='vent')&&!s.cover[k]){s.lastCommand='lift-'+k;s.commandTime=s.time;openCover(s,k);return true}
 if(!internal||s.role!=='operator'&&!s.sequence){s.lastCommand=k;s.commandTime=s.time}
 if(k==='weigh'||k==='vent')s.coverAt[k]=s.time
 const issue=internal?inhibit(s,k):reason(s,k)
 if(issue){
  // Show a rejected detent at the hardware. It cannot start a delayed action.
  if(!internal&&['bars','mode','power','program'].includes(k)){
   s.plc.rejected=k;s.plc.returnAt=s.time+.32
  }
  notify(s,label(k)+' · '+issue,issue)
  record(s,s.notice)
  // Out-of-sequence presses by the player, for the shift evaluation.
  if(!internal&&!['lamp','fault','reset','ack'].includes(k))s.denied=(s.denied||0)+1
  return false
 }
 if(s.plc.rejected===k)s.plc.rejected=null
 s.notice='';s.noticeUntil=0
 if(k==='reset'||k==='fault')s.resetAt=s.time
 if(k==='mreset')s.maintResetAt=s.time
 let msg=label(k)
 switch(k){
  case 'program':
   s.program=s.program==='auto'?'manual':'auto';msg='PROGRAM '+s.program.toUpperCase();break
  case 'stop':
   s.sequence=false
   s.stopPressed=!s.stopPressed
   if(s.stopPressed&&!s.stop)s.trip()
   msg=s.stopPressed?'E-STOP PRESSED · BOOTH':'E-STOP RELEASED · BOOTH'
   break
  case 'reset':s.stop=false;s.event('reset');msg='STOP RESET';break
  case 'fault':{
   const r=faultReset(s)
   msg=r.held?'FAULT RESET · '+r.held+' STILL ACTIVE':r.key?'FAULT RESET · MAINT RESET REQD':r.cleared?'FAULT RESET · CLEARED':'FAULT RESET'
   s.silenced=false;break
  }
  case 'mreset':{const n=maintReset(s);msg=n?'MAINT RESET · '+n+' CLEARED':'MAINT RESET';break}
  case 'power':
   if(s.power){s.setKey('off');msg='CONTROL POWER OFF'}
   else{s.setKey(s.modeKey);s.plc.starts++;s.bootUntil=s.time+3.6;s.powerCycled=true;msg='CONTROL POWER ON'}
   break
  case 'mode':
   s.modeKey=s.modeKey==='run'?'maint':'run'
   if(s.power)s.setKey(s.modeKey)
   msg='MODE '+s.modeKey.toUpperCase();break
  case 'lights':s.lights=!s.lights;msg='WORK LIGHTS '+(s.lights?'ON':'OFF');break
  case 'lamp':s.lampUntil=s.time+2.4;if(s.duty&&!s.plc.dark)s.duty.lamps=true;break
  case 'vent':
   s.sequence=false;s.ventOpen=!s.ventOpen
   if(s.ventOpen&&['charging','fillhold','armed'].includes(s.phase)){s.hold=0;s.mode('vent')}
   msg='VENT VALVE '+(s.ventOpen?'OPEN':'CLOSED');break
  case 'mdown':
   s.jogTarget=0
   if(s.phase!=='jog')s.mode('jog')
   break
  case 'bars':
   s.checkingRequested=false;s.clear()
   if(s.bar>.5){
    // At the end of a ride the crew unloads. Otherwise they keep the riders seated and
    // recheck after relock, unless the ride is down, when they unload instead.
    if(!s.done){
     const loaded=s.count>0||s.phase==='boarding'
     s.unloadRequested=loaded&&rideDown(s)
     s.reseat=loaded&&!s.unloadRequested&&!maint(s)
    }
    s.moveRestraints('unlocking');msg='RESTRAINT RELEASE';faultEvent(s,'released')
   }else{
    // Empty test cycles run with every harness pulled down and belted by the maintenance crew.
    if(maint(s)&&!s.count)for(const b of s.bankSeats){b.bar=1;b.belt=1;b.miss=''}
    s.moveRestraints('locking');msg='RESTRAINT LOCK'
   }
   break
  case 'weigh':
   s.interrupted=false;s.peak=s.topSpeed=s.hold=0;s.peakG=s.lowG=1
   s.actualMass=s.mass=CAR+s.riderKg.slice(0,s.count).reduce((a,b)=>a+b,0)
   s.sequence=s.program==='auto'&&s.run
   s.weightValid=false
   s.weighStart=s.height;s.mode('weighing');break
  case 'fill':
   s.fillStall=null;s.mode('charging');faultEvent(s,'charging');break
  case 'return':
   s.hold=0
   s.sequence=false;s.valveFail=false;s.fillStall=null
   if(['delay','lift','summit','flight','bounce','return'].includes(s.phase)){
    s.slowDown=true;s.clear()
    // Keep the current pneumatic cushion through the fast part of a stroke.
    if(!['flight','bounce'].includes(s.phase)||Math.abs(s.v)<.5)s.mode('abort')
    msg='OPERATOR DOWN · SLOW RETURN'
   }
   else if(s.phase==='jog'){s.jogTarget=s.height;msg='OPERATOR DOWN · JOG STOP'}
   else if(s.phase==='idle'&&s.height>0){s.mode('settle');msg='OPERATOR DOWN · RESIDUAL VENT'}
   else{s.mode('lower');s.weightValid=false;msg='OPERATOR DOWN · CYCLE CANCELLED'}
   break
  case 'boost':
   if(s.hold<1&&!s.sequence)return false
   s.sequence=false
   s.hold=0
   if(!faultEvent(s,'launch')){notify(s,'LAUNCH · '+blocks(s,'launch'),blocks(s,'launch'));return false}
   s.delay=.75+Math.random()*1.65;s.mode(s.drop?'lift':'delay');msg=s.drop?'DISPATCH · LIFT':'LAUNCH'
   break
 }
 record(s,msg)
 return true
}
// Touchscreen softkeys that are not page tabs. Returns the operator message.
export function touchKey(s,k){
 if(s.role!=='operator'||!s.power||!s.plc.link||s.time<s.bootUntil)return ''
 const m=maint(s)
 const say=(text,ok=true)=>{notify(s,text);record(s,text);return ok?text:''}
 if(k==='ack'){for(const f of s.faults){if(!f.acked)record(s,'F'+f.code+' ACK',true);f.acked=true}s.silenced=true;return say('ALARMS ACKNOWLEDGED')}
 if(k==='silence'){s.silenced=true;return 'HORN SILENCED'}
 if(k==='hist'){s.showHistory=!s.showHistory;s.historyPage=0;return 'VIEW'}
 if(k==='compReset'){
  const hot=s.comps.filter(c=>c.ovl)
  if(!hot.length)return say('COMP RESET · NO OVERLOAD',false)
  for(const [i,c] of s.comps.entries()){
   if(!c.ovl)continue
   if(c.temp>180){say('COMP '+(i+1)+' RESET FAILED · '+Math.round(c.temp)+'°F',false);continue}
   c.ovl=false;settle(s,'comp',i);say('COMP '+(i+1)+' OVERLOAD RESET')
  }
  return 'ok'
 }
 if(!m)return say('MAINT KEY REQUIRED',false)
 if(k==='comp1'||k==='comp2'){const c=s.comps[k==='comp1'?0:1];c.on=!c.on;return say('COMPRESSOR '+k.slice(-1)+(c.on?' ENABLED':' DISABLED'))}
 if(k==='jogUp'){
  const issue=inhibit(s,'jogUp')
  if(issue)return say('JOG UP · '+issue,false)
  s.jogTarget=Math.min(9.15,(s.phase==='jog'?s.jogTarget:s.height)+1.524)
  if(s.phase!=='jog')s.mode('jog')
  return say('JOG UP · TARGET '+Math.round(s.jogTarget/.3048)+' FT')
 }
 if(k==='lcCal'){
  if(s.phase!=='weighed')return say('LC CAL · CAR NOT LIFTED',false)
  if(s.count)return say('LC CAL · CAR OCCUPIED',false)
  const f=find(s,'weigh')
  if(f?.active&&f.cause==='cell')return say('CELL FEEDBACK INVALID · SERVICE REQUIRED',false)
  s.cells=[1,1,1,1].map(()=>CAR/4);s.weightValid=true;s.mass=CAR
  return say('LOAD CELLS ZEROED · '+lbs(CAR)+' LB TARE')
 }
 if(k==='valveTest'){
  if(s.drop)return say('VALVE TEST · TOWER 1 ONLY',false)
  if(s.phase!=='idle'||s.tank>0)return say('VALVE TEST · TANK NOT EMPTY',false)
  const f=find(s,'valve')
  if(f&&!f.repaired)return say('VALVE TEST FAIL · NO POSITION FEEDBACK',false)
  if(f)f.active=false
  s.event('vent')
  return say('VALVE TEST PASS')
 }
 return ''
}
// Pushbutton lamp convention: flashing means the PLC will accept the button now,
// steady means the commanded function is running. Returns 'off', 'flash' or 'on'.
const running={
 weigh:s=>s.phase==='weighing',
 fill:s=>s.phase==='charging'||s.phase==='summit'&&s.refilledAt==null,
 boost:s=>['delay','flight','lift','summit','bounce'].includes(s.phase)&&!s.slowDown,
 return:s=>s.slowDown||['abort','lower','settle'].includes(s.phase)||s.lastCommand==='mdown'&&s.phase==='jog',
 reset:s=>s.time-s.resetAt<.8,
 mreset:s=>s.time-s.maintResetAt<.8
}
const available={
 reset:s=>s.stop?!inhibit(s,'reset'):s.faults.some(f=>!f.acked||!f.active&&!catalog[f.id].key),
 mreset:s=>!inhibit(s,'mreset')&&s.faults.some(f=>catalog[f.id].key&&!f.active),
 return:s=>!inhibit(s,'return')&&!s.slowDown
}
export function lampState(s,k){
 if(!s.power||s.time<s.bootUntil||k==='weigh'&&s.plc.dark)return 'off'
 if(s.stop&&k!=='reset')return 'off'
 if(running[k]?.(s))return 'on'
 if(s.run&&s.program==='auto'&&(k==='fill'||k==='boost'))return 'off'
 return (available[k]?available[k](s):!inhibit(s,k))?'flash':'off'
}
