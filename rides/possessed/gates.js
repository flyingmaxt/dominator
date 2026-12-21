// A selector releases the magnets. Only a person pushing moves a leaf.
// 'entrance' and 'exit' are aggregate unproven contacts, not swing angles.
export function newGates(rows){
 const leaves=n=>Array.from({length:n},()=>({angle:0,speed:0,push:false,tug:0,proved:true,settled:.12,jam:false}))
 return {entrance:0,exit:0,rows:leaves(rows),out:leaves(2)}
}

export function stepGates(s,station,dt){
 const {rows,out}=s.gates
 for(const leaf of [...rows,...out])leaf.push=false
 // Keep the walkway clear of the trailing edge until the guest has
 // passed through. A CLOSE request never cuts across a crossing.
 for(const p of s.walkers){
  const z=p.pos[1]
  if((p.st==='boarding'||p.st==='toBin')&&z>station.gateZ-.63&&z<station.gateZ+station.laneWidth-.08)rows[p.row].push=true
  if(p.st==='out'&&z<station.exitGate[1]+.94)out[Number(p.exitX>station.exitGate[0])].push=true
 }
 for(const k of ['entrance','exit']){
  const leaves=k==='entrance'?rows:out
  // The exit gate quirk: released after a start with no train home.
  const released=s.desk[k]&&(s.home||k==='exit'&&s.exitQuirk)&&s.desk.power
  let open=released
  for(const l of leaves){
   // Damped closer, faster under a guest's hand. Substep at high game speed.
   const w=l.push?12:6.5
   for(let t=dt;t>0;t-=.016){
    const h=Math.min(t,.016)
    l.speed+=((l.push?1-l.angle:-l.angle)*w*w-1.58*w*l.speed)*h
    l.angle+=l.speed*h
    if(l.angle>=1){l.angle=1;l.speed=0}
    if(l.angle<=0){l.angle=0;l.speed=l.speed<-.28?-l.speed*.11:0}
    if(l.jam&&l.angle<.055){l.angle=.055;l.speed=0}
   }
   l.tug=Math.max(0,l.tug-dt)
   const aligned=!released&&!l.push&&!l.jam&&!l.sensorFault&&l.angle<.001&&Math.abs(l.speed)<.03
   l.settled=aligned?Math.min(.12,l.settled+dt):0
   l.proved=l.settled>=.1
   if(!l.proved)open=true
  }
  if(s.gates[k]&&!open)s.event('magnet')
  s.gates[k]=Number(open)
 }
}

// A short rattle against the keeper during a pull, without breaking contact.
export const swing=l=>1.5*l.angle+.018*Math.sin(l.tug*10*Math.PI)
