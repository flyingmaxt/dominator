// The gates round a ride and their locks, opened and locked by the player's own
// hands when they do the maintenance; for everybody else they open for whoever
// may go through. DOM-free. A ride hands makeGates its gates (fences.js), what
// stands between the platform and each of its places (ways), how somebody walks
// (walk) and the door of its electrical room (room); and adds lockWhy(gate): why
// a lock does not let go, or null, and inField(o): whether somebody is where
// only maintenance goes.
//
// Three kinds of lock. A trapped-key lock takes a key from the panel: turned, it
// lets the bolt go and keeps the key until the gate is shut and locked again, so
// nothing can run while the gate is open and one of these gates is open at a
// time. A guard has a bolt with a key switch that is held while trains can be
// sent, and the ride does not start while one stands open. The rest are padlocks
// and door locks for the keys on the ring.
import {sideOf,leavesOf,offLine} from './fences.js'
import {feed} from './messages.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
// How long it takes, and when in it (0 to 1) which thing is heard: the key goes
// in, it turns, the shackle or the bolt lets go, the leaf swings.
export const lockWork={
 prosafe:{t:2.7,marks:[[.17,'key'],[.36,'turn'],[.5,'bolt'],[.6,'swing']]},
 guard:{t:2.4,marks:[[.18,'key'],[.38,'turn'],[.5,'bolt'],[.6,'swing']]},
 padlock:{t:3.4,marks:[[.17,'key'],[.32,'turn'],[.42,'shackle'],[.56,'chain'],[.66,'swing']]},
 door:{t:1.9,marks:[[.25,'key'],[.5,'turn'],[.72,'swing']]}
}
export const opensAt=g=>lockWork[g.lock].marks.at(-1)[0]
export function makeGates({gates,gateById,ways,walk,room,trapped='The key'}){
 const wayTo=zone=>ways[zone]??[]
 const install=s=>{s.gates=Object.fromEntries(gates.map(g=>[g.id,{open:false,u:0,v:0}]));s.keyIn=null;s.unlocking=null;s.gateSeen={}}
 const methods={
  // At night everything is locked; in the morning maintenance has the power
  // room open.
  startGates(){for(const g of gates)Object.assign(this.gates[g.id],{open:g.id===room&&!!this.opening?.full,u:0});this.keyIn=null},
  get gateOpen(){return gates.find(g=>g.lock==='guard'&&this.gates[g.id].open)??null},
  get gatesLeft(){return gates.filter(g=>['padlock','guard'].includes(g.lock)&&this.gates[g.id].open)},
  // The player at a lock: near enough, on its side.
  atGateLock(g){
   const o=this.mech,y=o.y??0;if(Math.abs(y-g.y)>.7)return null
   const open=this.gates[g.id].open,q=open&&g.lock!=='door'?{x:g.at[0],z:g.at[1]}:g.lockAt,d=Math.hypot(o.x-q.x,o.z-q.z),side=sideOf(g,o.x,o.z)
   if(g.lock==='padlock'&&!g.both&&(g.from==='inside'?side<0:side>0)&&!open)return null
   return d<(open?g.w*.6+.95:1.12)?d:null
  },
  gateWhy(g){
   const q=this.gates[g.id],o=this.mech
   if(q.open)return g.lock!=='door'&&Math.abs(sideOf(g,o.x,o.z))<.36&&Math.hypot(o.x-g.at[0],o.z-g.at[1])<g.w*.6?'Step out of the gate first, then it shuts.':null
   return this.lockWhy(g)
  },
  gateSteps(g){
   const open=this.gates[g.id].open,key={prosafe:trapped+' into the lock',guard:'Key from your ring into the switch',padlock:'Key from your ring into the padlock',door:'Key from your ring into the door'}[g.lock]
   const l={prosafe:[key,'Turn it: the bolt goes back, the key stays in','Push the gate open'],guard:[key,'Turn it: the bolt goes back','Pull the gate open'],padlock:[key,'Turn it: the shackle jumps up','Lock off, hang it on the '+(g.kind==='cage'?'staple':'chain'),(g.leaves>1?'Both halves':g.opens==='in'?'Push the gate':'Swing the gate')+(g.leaves>1?' open':' open')],door:[key,'Turn it','Open the door']}[g.lock]
   return open?{prosafe:['Swing the gate shut','Turn the key back: the bolt goes home',trapped+' out, into your pocket'],guard:['Swing the gate shut','Bolt home, key out'],padlock:['Swing the gate shut','Lock through it, press the shackle home','Pull at it once'],door:['Pull the door shut','Turn the key, take it out']}[g.lock]:l
  },
  // Hands on a lock: from work() in upkeep.js.
  gateWork(g){
   const why=this.gateWhy(g);if(why){this.tell(why);this.event('deny');return false}
   this.unlocking={id:g.id,open:!this.gates[g.id].open,t:0,share:0,steps:this.gateSteps(g)};this.gripping=true;return true
  },
  gateHold(dt){
   const w=this.unlocking,g=gateById[w.id],q=lockWork[g.lock],was=w.share;w.t+=dt;w.share=Math.min(1,w.t/q.t)
   // Backwards when it shuts: the leaf first, the key last.
   for(const [at,name] of q.marks){const m=w.open?at:1-at;if(was<m&&w.share>=m)this.event('gate:'+(w.open?name:name==='swing'?'shut':name))}
   if(w.share<1)return
   this.gates[g.id].open=w.open;if(g.lock==='prosafe')this.keyIn=w.open?g.id:null
   this.unlocking=null;this.gripping=false;this.nearAt=-1;this.picked=null;this.gateSeen[g.id]=true
  },
  // The way through a gate somebody has just opened, as a heading; null where
  // it was shut. The eyes go there once the hands are done.
  wayThrough(id,o){
   const g=gateById[id];if(!g||!this.gates[id].open)return null
   const k=sideOf(g,o.x,o.z)>0?-1:1;return Math.atan2(k*g.in[0],k*g.in[1])
  },
  // Straight to a place: every gate on the way opened, every other one shut and
  // locked behind.
  passGates(zone){
   const need=wayTo(zone);this.unlocking=null
   for(const g of gates){const q=this.gates[g.id],on=need.includes(g.id);if(q.open!==on&&!(g.lock==='door'&&q.open)){q.open=on;q.u=on&&g.lock!=='door'?1:0}}
   this.keyIn=need.find(id=>gateById[id].lock==='prosafe')??null;if(!this.keyMine)this.keyIn=null
  },
  // Somebody who is not the player goes through one: they have the key for it.
  gateCaller(g){
   const near=(o,r)=>o&&Math.abs((o.y??g.y)-g.y)<1&&Math.hypot(o.x-g.at[0],o.z-g.at[1])<r
   if(this.evac&&(this.crews.some(c=>!c.player&&near(c,1.7))||this.walkers.some(w=>w.state==='evac'&&near(w,2))))return true
   if(this.crews.some(c=>!c.player&&near(c,1.2)&&(g.lock==='door'||sideOf(g,c.x,c.z)>-.1)))return true
   if(g.id===room&&this.roomTech&&near({...this.roomTech,y:0},1.35))return true
   return this.role==='operator'&&!this.hands&&g.lock!=='padlock'&&near(this.op,1.35)&&(g.lock!=='guard'||this.mayEnter(this.me))
  },
  gatesStep(dt){
   for(const g of gates){
    const q=this.gates[g.id],w=this.unlocking?.id===g.id?this.unlocking:null,at=opensAt(g);let to
    if(g.lock==='door')to=(q.open||w)&&this.wrench?+(Math.hypot(this.mech.x-g.at[0],this.mech.z-g.at[1])<1.45&&Math.abs((this.mech.y??0)-g.y)<1&&(!w||w.share>.7)):+this.gateCaller(g)
    else if(w)to=w.open?smooth((w.share-at)/(1-at)):1-smooth(w.share/(1-at))
    else to=+(q.open||this.gateCaller(g))
    const was=q.u;q.u=w&&g.lock!=='door'?to:was+clamp(to-was,-dt*1.5,dt*1.5)
    if(q.u!==was&&this.wrench)this.leafPush(g,q.u)
   }
  },
  // The leaf takes whoever stands in its way along.
  leafPush(g,u){
   const o=this.mech;if(Math.abs((o.y??0)-g.y)>1)return
   for(const l of leavesOf(g,u)){const d=offLine(o.x,o.z,l);if(d>=.3)continue
    const dx=l[2]-l[0],dz=l[3]-l[1],n=Math.hypot(dx,dz),k=((o.x-l[0])*-dz+(o.z-l[1])*dx)>0?1:-1,m=(.3-d)*k;walk(this,o,-dz/n*m,dx/n*m)}
  },
  // Gates that maintenance has left open when the key goes back.
  gateNote(){const l=this.gatesLeft;if(l.length){this.gatesOpenEnd=(this.gatesOpenEnd??0)+l.length;feed(this,'Still open out there: '+l.map(g=>g.short).join(', ')+'.',{who:'Booth'})}}
 }
 return {install,methods,wayTo}
}
