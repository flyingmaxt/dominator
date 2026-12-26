// The panels out on Jersey Devil Coaster: at the foot of the lift, on the
// block brake, on the final brakes and on the transfer table. DOM-free; mixed
// into the ride like platform.js.
//
// Which operators each has, their colors and their order are read off the
// player's back-seat video. Legends that can be read there: EMERGENCY STOP,
// TRANSFER READY, TABLE LOCKED, NEXT BLOCK, TRAIN REVERSE, STORAGE / RUN, MOVE
// TABLE. Not readable, so estimates: TRAIN FORWARD NEXT BLOCK on the three
// small boxes, the plate over the block brake's disconnect, the bay numbers on
// the transfer panel's left selector. How they are interlocked is an estimate
// too (REALISM.md): the stops always work; the buttons do what the screen's
// MANUAL and TRANSFER pages do, for as long as they are held.
const stop={id:'estop',kind:'ruby',label:'EMERGENCY\nSTOP',key:'Q'},forward={id:'forward',kind:'pb',color:'black',label:'TRAIN FORWARD\nNEXT BLOCK',hold:true,key:'F'}
export const fieldPanels={
 lift:{name:'LIFT PANEL',ops:[stop,forward]},
 block:{name:'BLOCK BRAKE PANEL',ops:[stop,forward,{id:'disconnect',kind:'disconnect',label:'BLOCK BRAKE\nDISCONNECT',key:'O'}]},
 brakes:{name:'FINAL BRAKES PANEL',ops:[stop,forward]},
 transfer:{name:'TRANSFER PANEL',ops:[
  stop,{id:'ready',kind:'pilot',color:'green',label:'TRANSFER READY'},{id:'locked',kind:'pilot',color:'green',label:'TABLE LOCKED'},
  forward,{id:'reverse',kind:'pb',color:'black',label:'TRAIN REVERSE',hold:true,key:'R'},
  {id:'bay',kind:'sel',label:'BAY',key:'B'},{id:'dest',kind:'sel',label:'STORAGE\nRUN',key:'V'},{id:'move',kind:'pb',color:'red',label:'MOVE TABLE',hold:true,key:'M'}
 ]}
}
const jogsOf={lift:['liftFwd'],block:['blockFwd'],brakes:['brakesFwd','turnFwd']}
export const equipmentMethods={
 installEquipment(){
  this.local={lift:{estop:false,forward:false},block:{estop:false,forward:false,disconnect:true},brakes:{estop:false,forward:false}}
  this.transfer={estop:false,forward:false,reverse:false,move:false,bay:1,dest:'run'}
 },
 at(where){return where==='transfer'?this.transfer:this.local[where]},
 // The panel whose red button is in.
 get panelStop(){return Object.keys(fieldPanels).find(k=>this.at(k).estop)??null},
 get blockPower(){return this.local.block.disconnect},
 // Nobody is out there while the ride can send a train.
 get outsideBlock(){return this.run?'THE RIDE IS RUNNING':this.trains.some(t=>['course','course2'].includes(t.phase)&&t.v)?'A TRAIN IS ON THE COURSE':this.desk.mode==='auto'&&!this.estopIn?'RIDE MODE IS ON AUTO':null},
 // The gates open with the PROSAFE KEY: whoever has it on them may go out.
 mayEnter(){return this.keyMine||!this.outsideBlock},
 // Which touch buttons one of a panel's own stands for just now.
 jogsAt(where,id){return where!=='transfer'?jogsOf[where]:this.table.at?[id==='forward'?'storeOut':'storeIn']:id==='forward'?['preFwd','stationFwd']:['stationRev','preRev']},
 get tableWant(){return this.transfer.dest==='run'?0:this.transfer.bay},
 localPress(where,id,on=true){
  const q=this.at(where),p=fieldPanels[where],op=p?.ops.find(o=>o.id===id);if(!op||op.kind==='pilot')return false
  const tell=t=>p.name+' · '+t
  if(!on){
   if(!op.hold||!q[id])return false
   q[id]=false;if(id==='move')return true
   for(const k of this.panelJog??[])delete this.jog[k];this.panelJog=null;return true
  }
  this.touched={id:where+' '+id,at:this.time}
  if(id==='estop'){
   q.estop=!q.estop;this.event('button')
   if(q.estop)this.halt('EMERGENCY STOP · '+p.name,true);else this.record(tell('EMERGENCY STOP PULLED OUT'));return true
  }
  if(id==='disconnect'){
   q.disconnect=!q.disconnect;this.event('keyTurn');this.record('BLOCK BRAKE DISCONNECT '+(q.disconnect?'ON':'OFF'),!q.disconnect)
   if(!q.disconnect){delete this.jog.blockFwd;this.rideStop('BLOCK BRAKE DISCONNECT OFF')}
   return true
  }
  if(id==='bay'){q.bay=q.bay%4+1;this.event('keyTurn');return true}
  if(id==='dest'){q.dest=q.dest==='run'?'storage':'run';this.event('keyTurn');return true}
  q[id]=true;this.event('button')
  if(where==='transfer'&&this.desk.mode!=='transfer'){return this.refuse(tell(this.manualBlock||'NOT IN TRANSFER'))}
  if(id==='move'){
   const n=this.tableWant,why=this.moveWhy(n);if(why)return this.refuse(tell(why))
   if(this.table.at===n)return false
   this.table.to=n;this.table.locked=false;this.table.byPanel=true;this.record(tell('TABLE TO '+(n?'BAY '+n:'MAIN TRACK')));this.event('tableMove');return true
  }
  const keys=this.jogsAt(where,id),why=where==='transfer'&&!this.table.locked?'TABLE NOT LOCKED':keys.map(k=>this.manualWhy(k)).find(Boolean);if(why)return this.refuse(tell(why))
  for(const k of keys)this.jog[k]=true;this.panelJog=keys;this.record(tell(op.label.replace('\n',' ')));return true
 },
 // All that is held out there, let go of.
 releasePanels(){for(const [k,p] of Object.entries(fieldPanels))for(const o of p.ops)if(o.hold)this.localPress(k,o.id,false)},
 // The transfer panel's lamps: MOVE TABLE is lit while the table is where the
 // two selectors want it, and flashes while it can go there.
 get transferLamps(){
  const on=this.desk.power,n=this.tableWant
  return {ready:on&&!this.tableBlock,locked:on&&this.table.locked,move:!on?'off':this.table.locked&&this.table.at===n?'on':!this.moveWhy(n)?'flash':'off'}
 }
}
