// Hands-on restraint checks at a Possessed seat (DOM-free).
// The hydraulic harness can always be pushed further down and never lifts
// until the booth releases it, so the check is: push the harness down hard,
// pull up on it, then yank the seatbelt. A rider pulls the harness down and
// fastens the belt; some forget the belt, some leave the harness short of
// the last click, some still hold a phone. The PLC proves only the harness
// lock; the belt and loose articles are the attendant's job alone.
export const BAR=1,BELT=2
const frac=x=>x-Math.floor(x)
const u=(id,k)=>frac(Math.sin((id+19)*37.71+k*147.81)*21945)
// Repeatable per guest, like engine/guests.js: the same guest behaves the
// same way on a replayed day.
export function seatTraits(p){
 if(p.traits)return p
 p.traits=true
 const id=p.id??0
 p.noBelt??=u(id,11)<.1                  // forgets the seatbelt
 p.beltDelay??=.7+2.2*u(id,12)           // seconds after the lock to buckle
 p.fitShort??=(p.kg??70)>=90&&u(id,13)<.22 // one click short until they breathe out
 p.item??=!p.bag&&u(id,14)<.06?(u(id,16)<.7?'phone':'sunglasses'):null
 p.latePhone??=u(id,15)<.035              // films the launch after the all clear
 return p
}
const pulse=(t,a,b)=>t<a||t>b?0:Math.sin(Math.PI*(t-a)/(b-a))
// What the attendant still has to do at a seat, in order.
export function nextPart(x){
 if(x.p?.item&&!x.p.itemTaken)return 'item'
 if(!(x.checks&BAR))return 'bar'
 if(!x.buckled)return 'buckle'
 if(!(x.checks&BELT))return 'belt'
 return null
}
export const partName={item:'Take the loose article',bar:'Push the harness down',buckle:'Fasten the seatbelt',belt:'Yank the seatbelt'}

// Mixed into the Possessed class.
export const checks={
 // Push down on the harness. A bar short of the last click travels down
 // and locks; a guest one click too big needs a breath out and a second
 // push. A locked bar takes up a little slack and holds.
 pushBar(x){
  const p=x.p
  x.snug=1
  if(p&&p.st!=='seated')return false
  if(p?.fitShort&&!p.breathed){
   x.pushes=(x.pushes||0)+1
   if(x.pushes<2){
    if(x.h>.06)x.target=.06
    this.say(x,'It\'s one click short. Breathe out for me.')
    this.event('ratchet')
    return false
   }
   p.breathed=true
   this.say(x,'There, it clicked.',true)
  }
  if(!x.locked){x.target=0;this.event('ratchet')}
  else this.event('barStop')
  return true
 },
 buckle(x){
  if(x.buckled||!x.locked)return false
  x.buckled=true;this.event('snap')
  if(x.p)this.say(x,'Seatbelt on for you.')
  return true
 },
 // The guest hands over a phone or sunglasses; it waits in a bin cubby on
 // the exit side for them.
 takeItem(x){
  const p=x.p
  if(!p?.item||p.itemTaken)return false
  p.itemTaken=true;p.phoneOut=false
  const slot=this.binSlot(x)
  p.slot=slot.slot;p.bin=slot.bin
  this.binItems.push({owner:p.id,slot:p.slot});p.bagged=this.binItems.at(-1)
  this.riderStats.items++
  this.say(x,'I\'ll hold your '+p.item+' in a bin for you. Grab it at the exit.')
  this.event('tick')
  return true
 },
 say(x,text,heard=false){
  this.feedLine?.((x.a?'Exit side':'Load side')+' attendant: '+text,x)
 },
 // The simulated attendant at one seat. Returns true once the seat is
 // checked. The crew fields drive the view: c.part and c.t.
 crewCheck(c,x){
  const t=c.t,p=x.p
  if(p&&p.st!=='seated')return false
  const part=nextPart(x)
  c.part=part
  if(part==='item'){
   if(t>.9){this.takeItem(x);c.t=0}
   return false
  }
  if(part==='bar'){
   x.push=pulse(t,.1,.46)
   if(t>.26&&!c.pushed){c.pushed=true;this.pushBar(x)}
   if(t<.5)return false
   if(x.locked){x.checks|=BAR;x.push=0;c.t=0;c.pushed=false;x.tug=0;return false}
   // Still on its way down, or one click short: push again.
   if(x.target===0&&x.h>0&&t<2.4)return false
   c.t=.1;c.pushed=false
   return false
  }
  x.push=0
  if(part==='buckle'){
   x.tug=pulse(t,0,.26)
   if(t>.46){this.buckle(x);c.t=0}
   return false
  }
  if(part==='belt'){
   x.yank=pulse(t,.04,.34)
   if(t<.38)return false
   x.checks|=BELT;x.yank=0
  }
  return this.check(x)
 },
 // Player hands-on pulls. One part at a time, at the seat in reach.
 beginPull(r,part,key=false){
  const c=this.crews[this.playerSide]
  if(!c||this.pull||c.action||this.away||!this.groupBoarded||this.fault('gate')||!c.pulls.every(Boolean))return false
  const x=this.seats[r]?.[c.side]
  this.note=''
  if(!x)return false
  if(Math.hypot(c.x-this.seatPoint(c.side,r)[0],c.z-this.seatPoint(c.side,r)[1])>.83){this.note='Out of reach · walk to row '+(r+1)+'.';return false}
  if(x.p&&x.p.st!=='seated')return false
  const next=nextPart(x)
  if(next==='item'){this.note='Seat '+(r+1)+' is holding '+(x.p.item==='phone'?'a phone':'sunglasses')+': take it first (I).';return false}
  if(part==='belt'&&!x.locked){this.note='Push the harness down first.';return false}
  if(part==='bar'&&x.checks&BAR||part==='belt'&&x.buckled&&x.checks&BELT){this.note='Already checked.';return false}
  this.pull={r,part:part==='belt'&&!x.buckled?'buckle':part,start:this.time,amount:0,taut:false,key}
  this.event('grasp')
  return true
 },
 tension(amount){
  const p=this.pull
  if(!p||!Number.isFinite(amount))return
  const c=this.crews[this.playerSide],x=this.seats[p.r][c.side]
  if(Math.hypot(c.x-this.seatPoint(c.side,p.r)[0],c.z-this.seatPoint(c.side,p.r)[1])>.83){this.endPull(true);return}
  p.amount=Math.min(1,Math.max(0,amount))
  if(p.part==='bar')x.push=p.amount;else if(p.part==='belt')x.yank=p.amount;else x.tug=p.amount
  if(!p.taut&&p.amount>=1){p.taut=true;this.event(p.part==='bar'?'barStop':'belt')}
 },
 endPull(cancel=false){
  const p=this.pull
  if(!p)return false
  this.pull=null
  const c=this.crews[this.playerSide],x=c&&this.seats[p.r][c.side]
  if(!x)return false
  x.push=x.yank=x.tug=0
  if(cancel||!p.taut){if(!cancel)this.note='Short pull · pull to the stop.';return false}
  if(p.part==='bar'){
   if(!this.pushBar(x))return false
   x.barPending=true
   if(x.locked){x.checks|=BAR;x.barPending=false}
   this.note=x.locked?'Harness down and holding · now the seatbelt.':'Harness travelling down.'
  }else if(p.part==='buckle'){
   if(!this.buckle(x))return false
   this.note='Belt fastened · yank it to prove it.'
  }else{
   x.checks|=BELT;this.event('settle')
  }
  if(x.checks===(BAR|BELT)&&x.locked&&x.buckled){
   x.checked=true;this.event('tick')
   this.note='Row '+(p.r+1)+' checked.'
  }
  return true
 },
 // The next part the player would do at the nearest seat, for F held.
 handsOn(r){
  const c=this.crews[this.playerSide],x=this.seats[r]?.[c?.side]
  if(!x)return null
  const part=nextPart(x)
  return part==='buckle'?'belt':part
 }
}
