// What the player did on this shift that a supervisor would write down.
// Points follow a progressive-discipline scale used by the career mode:
// 0 is a coaching note, 3 a procedure miss, 8 and more a serious safety event.
// Only the player's own post is recorded; simulated crew never earn points.
export const codes={
 stopIgnored:{points:10,title:'Dispatched against a STOP signal'},
 slowStop:{points:4,title:'Slow response to a STOP signal'},
 missedLoose:{points:8,title:'Dispatched with a loose article or open belt'},
 prematureClear:{points:3,title:'All clear given before every seat was checked'},
 heightAdmit:{points:8,title:'Admitted a guest under the height minimum'},
 heightRefused:{points:0,title:'Turned away a guest who met the height minimum'},
 weatherDispatch:{points:12,title:'Dispatched during a weather hold'},
 weatherSlow:{points:2,title:'Kept loading after a weather hold was called'},
 abandoned:{points:3,title:'Left the post before relief arrived'},
 restraintEarly:{points:4,title:'Restraints locked before every guest was seated'},
 noAllClear:{points:8,title:'Dispatched without the attendant\'s all clear'},
 unacknowledged:{points:0,title:'Hand signal not acknowledged'},
 releaseNoSignal:{points:4,title:'Opened a restraint without an attendant at the row asking for it'},
 lockNoSignal:{points:3,title:'Locked a reopened restraint before the attendant\'s closed fist'},
 gateMoving:{points:4,title:'Opened a platform gate while a car was moving into the station'},
 noAnnouncement:{points:2,title:'Left riders on a stopped train without an announcement'},
 earlyCount:{points:3,title:'Reported a head count before everybody was off the train'},
 handsBack:{points:8,title:'Hands back on the panel while somebody was crossing the track'},
 crossUnsafe:{points:12,title:'Showed hands off with a train rolling toward whoever crossed'},
 bypassRiders:{points:12,title:'Dispatched riders with the maintenance bypass on'},
 lockUnchecked:{points:4,title:'Locked a row before both sides had checked it'},
 feetOut:{points:8,title:'Dispatched with a rider\'s feet outside the foot flaps'},
 notUnder:{points:2,title:'Did not crouch to look under the seats while a train left'}
}
export function noteConduct(s,code,detail='',role){
 if(role&&s.role!==role)return null
 if(!codes[code])throw Error('Unknown conduct code '+code)
 const entry={code,at:s.time,hour:s.hour??null,points:codes[code].points,text:codes[code].title+(detail?' · '+detail:'')}
 ;(s.conduct??=[]).push(entry)
 return entry
}
export const conductPoints=s=>(s.conduct||[]).reduce((sum,e)=>sum+e.points,0)
