// Game crew procedure. Radio calls never change a gate proof, inspection,
// alarm or all-clear on behalf of the person making the call.
import {radio} from '../../engine/messages.js'
const names=['Load','Exit','Booth']
const intervals={normal:55*60,short:30*60}
export function roster(mode='normal'){
 return {mode,next:intervals[mode]??intervals.normal,turn:0,due:null,job:null,reply:null,breaks:0,delay:0}
}
export const staffing={
 get shortHanded(){return this.roster?.job?.phase==='vacant'},
 get waitForChange(){
  return (this.roster?.due!=null||this.roster?.job?.phase==='covered'&&this.time>=this.roster.job.until)&&this.postFree
 },
 get changeSafe(){
  const d=this.desk
  return this.postFree&&!this.workHold&&!this.tech&&!this.horn&&!this.releasing&&!this.closed&&
   !d.entrance&&!d.exit&&!this.gates.entrance&&!this.gates.exit&&!d.dispatchHeld&&
   this.crews.every(c=>this.atPost(c)&&!c.action)&&!this.walkers.some(p=>p.st==='leaving'||p.st==='collecting')
 },
 get staffingText(){
  const r=this.roster
  if(!r)return 'All posts covered'
  const j=r.job
  if(j)return names[j.post]+' · '+(this.shortHanded?'waiting for relief':'covered break')+' · '+Math.max(0,Math.ceil(j.until-this.time))+' s'
  return r.due==null?'All posts covered · '+r.breaks+' breaks completed':names[r.due]+' break due · awaiting empty platform'
 },
 callPost(action){
  const r=this.roster??=roster()
  const from=names[this.playerSide<0?2:this.playerSide]
  if(action==='relief'){
   if(r.due!=null||r.job)return false
   r.due=this.playerSide<0?2:this.playerSide
   radio(this,from,'Requesting relief at the next empty platform.')
   return true
  }
  if(action==='cover'){
   if(!this.shortHanded||r.job.expedited)return false
   r.job.expedited=true;r.job.until=Math.min(r.job.until,this.time+15)
   radio(this,'Operations','Float assigned. Keep boarding closed until coverage is confirmed.')
   return true
  }
  if(action==='hold'){
   if(!this.home||this.radioHold||this.shortHanded)return false
   this.radioHold=from
   this.resetChecks()
   radio(this,from,'Hold this train. Stand by for a fresh platform check.')
   return true
  }
  if(action==='resume'){
   if(!this.radioHold||!this.home||from!==this.radioHold)return false
   this.radioHold=null
   radio(this,from,'Hold lifted. Recheck gates and restraints.')
   return true
  }
  const side=action==='load'?0:action==='exit'?1:-1
  if(side<0||r.reply)return false
  radio(this,from,names[side]+', status check.')
  r.reply={side,at:this.time+1.35}
  return true
 },
 staffStep(dt){
  const r=this.roster??=roster()
  if(r.reply&&this.time>=r.reply.at){
   const i=r.reply.side,c=this.crews[i],state=this.signals[i].state
   const line=this.shortHanded&&r.job.post===i?'Relief pending.':state==='stop'?'Stop signal up.':
    state==='clear'?'Thumbs up.':this.away?'Watching the train.':
    c.pulls.filter(Boolean).length+'/'+c.pulls.length+' gate pulls, '+this.seats.filter(row=>row[i].checked).length+'/14 seats checked.'
   radio(this,names[i],line);r.reply=null
  }
  if(r.job){
   if(this.shortHanded)r.delay+=dt
   if(this.time<r.job.until)return
   if(this.shortHanded){
    r.job.phase='covered';r.job.until=this.time+300
    radio(this,'Operations',names[r.job.post]+' post covered. Boarding may resume.')
   }else{
    // The relief stays on duty until the returning crew can swap out.
    if(!this.changeSafe&&!this.closed)return
    radio(this,'Operations',names[r.job.post]+' back from break.')
    r.job=null;r.breaks++;r.next=this.time+(intervals[r.mode]??intervals.normal)
   }
   return
  }
  if(r.due==null&&this.time>=r.next&&!this.closing){
   r.due=r.turn++%3
   radio(this,'Operations',names[r.due]+' break due after unloading.')
  }
  if(r.due==null||!this.changeSafe||this.radioHold)return
  const short=r.mode==='short'
  r.job={post:r.due,phase:short?'vacant':'covered',until:this.time+(short?90:300)}
  this.resetChecks()
  radio(this,'Operations',names[r.due]+(short?' relief delayed. Hold boarding or call for a float.':' relief in place for five minutes.'))
  r.due=null
 }
}
