// The stool in the operator's booth, DOM-free: sitting down at the panel and
// getting up again, by the player or by the simulated operator, who gets up
// for whatever has to be done on foot. booth.js draws it, engine/people.js
// poses whoever is on it (seated). That there is one, how high it is and how
// long anybody sits are game choices (REALISM.md).
import {P} from './track.js'
import {station} from './platform.js'

// top: the seat over the floor, r its radius. home: half under the counter
// beside the panel; there: behind the panel. back: how far behind where the
// operator stands; low: how far the eyes come down.
export const stool={top:.7,r:.165,home:{x:10.77,z:-2.55},there:{x:station.console.x+.05,z:station.console.z},back:.05,low:.2,time:.95}
// Standing at the panel they are this much nearer to it than where they walk to.
export const deskStep=.13
const smooth=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)}
export function installStool(s){Object.assign(s.op,{sit:0,sits:false});s.ai.sitAt=null}
// Where it stands now: pulled over first, then sat on.
export const stoolAt=s=>{const k=smooth((s.op.sit??0)/.5),{home:a,there:b}=stool;return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k}}
export const seatedBy=s=>smooth(((s.op.sit??0)-.35)/.65)      // 0 standing, 1 sitting
export const stoolMethods={
 // What has the operator on their feet, or null.
 get onFeet(){
  const o=this.op,c=station.console
  if(Math.hypot(o.x-c.x,o.z-c.z)>.08||Math.abs((o.y??P)-P)>.3)return 'Go to the panel first.'
  if(o.out||o.path?.length)return 'Not while you are on your way somewhere.'
  if(this.packWork?.by==='op')return 'Hang the keys back first.'
  if(this.lockout.booth.work?.op)return 'Not in the middle of the lockout.'
  return null
 },
 sitDown(){const why=this.onFeet;if(why)return why;if(!this.op.sits){this.op.sits=true;this.event('stool')}return null},
 standUp(){if(this.op.sits){this.op.sits=false;this.event('stool')}},
 stoolStep(dt){
  const o=this.op,ai=this.ai
  if(o.sits&&this.onFeet)this.standUp()
  o.sit=Math.max(0,Math.min(1,(o.sit??0)+(o.sits?1:-1)*dt/stool.time))
  if(this.role==='operator')return
  // The simulated one sits through a few trains, then stands for a while. On
  // their feet at once when something is up. Chance here is a hash of the
  // time, so that it takes nothing from the ride's own.
  const busy=!!this.evac||ai.lockGoal!=null||this.lockBusy('booth','op')||!this.run||!!this.stopping||this.estopIn||this.handsOff.on||!!this.signShown||this.activeFaults.some(f=>f.needsTech)||!!this.shutdown||!this.dispatches
  if(busy){this.standUp();ai.sitAt=null;return}
  const chance=()=>{const q=Math.sin(this.seedValue%997*7.1+Math.floor(this.time)*12.9)*43758.5;return q-Math.floor(q)}
  ai.sitAt??=this.time+30+chance()*150
  if(this.time<ai.sitAt)return
  if(o.sits)this.standUp();else if(this.sitDown())return
  ai.sitAt=this.time+(o.sits?240+chance()*420:80+chance()*200)
 }
}
