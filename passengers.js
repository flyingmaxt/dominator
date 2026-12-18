import {feed} from './riders.js'
import {noteConduct} from './conduct.js'

// Repeatable traits independent of equipment fault draws.
export function profile(id,party){
 const u=k=>{const a=Math.sin((id+19)*37.71+k*147.81)*21945;return a-Math.floor(a)}
 return {heightIn:Math.round(48+u(1)*28),fear:u(2),patience:45+u(3)*145,cooperation:u(4),
  excitement:u(5),repeat:id>65&&u(6)<.24,preferredFace:party%4,pace:1.35+u(7)*.42}
}
const encounters={
 height:['Can you check the height marker again?','Measure at the marker','Group leaves the line together.'],
 party:['We want to sit together. Can we wait?','Keep party together','Party waits for the next car.'],
 seat:['Can we ride on the other side?','Find adjacent seats','The group moves to the requested side.'],
 shoes:['My shoe keeps slipping off.','Store loose shoes','Shoes tagged for pickup at the exit.'],
 language:['Sorry, where does the belt go?','Demonstrate the buckle','Guest follows the demonstration.'],
 returner:['I rode this morning! Same seats?','Welcome them back','Returning group recognizes the crew.'],
 access:['I need a minute to get settled.','Allow extra time','Crew assists with boarding.'],
 wrong:['Oh, I thought that was my seat.','Check assignments','Two friends exchange places.'],
 bag:['I left my wallet in the bag!','Pause for retrieval','Guest retrieves wallet and returns the bag.']
}
export const encounterTypes=Object.keys(encounters)
export function admitParty(s){
 if(!s.parkDay||(!s.issueRate&&!encounters[s.forceIssue])||s.tutorial&&s.cycles===0||s.admissionDone)return true
 const guests=s.line.people
 if(!s.encounter){
  const p=guests[0]
  if(!p)return false
  const forced=encounters[s.forceIssue]?s.forceIssue:null
  if(!forced&&Math.random()>Math.min(.85,.28*s.issueRate))return true
  const kind=forced||(p.repeat?'returner':p.assistance?'access':encounterTypes[Math.floor(Math.random()*encounterTypes.length)])
  const [question,action,answer]=encounters[kind]
  const size=guests.filter(g=>g.party===p.party).length
  if(kind==='height')p.heightIn=forced?47:Math.round(46+Math.random()*5)
  const group=kind==='party'&&size<s.group?guests[s.group-1].party:p.party
  s.encounter={p,kind,group,question,action,answer,at:s.time,until:s.time+2+p.fear*3+(s.roster?.delay||0)}
  feed(s,question,{heard:true,who:'Guest'})
 }
 if(s.role!=='attendant'&&s.time>=s.encounter.until)resolveParty(s)
 return false
}
// What the attendant sees with the guest standing at the 48 in marker.
export function heightLook(inches){
 const d=inches-48
 return d<=-2?'Head clearly below the 48 in bar':d===-1?'Top of head about an inch under the bar':d===0?'Head just touches the bar':d===1?'Head just clears the bar':'Head well above the bar'
}
// choice is the player attendant's call at the marker: 'admit' or 'refuse'.
// The simulated attendant always measures correctly.
export function resolveParty(s,choice){
 const e=s.encounter
 if(!e||s.phase!=='idle'||!s.run||s.stop)return false
 const people=s.line.people
 let answer=e.answer
 if(e.kind==='height'){
  const short=e.p.heightIn<48,refuse=choice?choice==='refuse':short
  if(refuse){
   const count=people.filter(p=>p.party===e.p.party).length
   people.splice(0,count);s.line.departed+=count;s.line.staged=0
   if(s.closing&&!people.length&&!s.line.overflow.length){s.closingCall=true;s.admit=false}
   if(!short){noteConduct(s,'heightRefused',e.p.heightIn+' in','attendant');answer='The guest measured '+e.p.heightIn+' in. The family leaves upset and asks for guest relations.'}
  }else{
   if(short)noteConduct(s,'heightAdmit',e.p.heightIn+' in','attendant')
   answer=short?'Guest waved through at '+e.p.heightIn+' inches.':'Height verified at '+e.p.heightIn+' inches.'
  }
 }
 if(e.kind==='party'){
  const cut=people.findIndex(g=>g.party===e.group)
  if(cut>0&&cut<s.group)s.group=cut
  else answer='The group boards together.'
 }
 if(e.kind==='seat'||e.kind==='returner')s.preferred=e.p.preferredFace
 if(e.kind==='shoes'){e.p.stored='shoes';s.binItems.push('shoes')}
 if(e.kind==='language')e.p.demo=true
 if(e.kind==='access')e.p.assistance=true
 if(e.kind==='wrong'&&s.group>1)s.swapFriends=true
 if(e.kind==='bag'){e.p.bag=true;e.p.stored='bag'}
 feed(s,answer)
 s.encounter=null;s.admissionDone=true;s.admitAfter=s.time+(e.kind==='bag'?7:e.kind==='access'?8:1.2)
 return true
}
