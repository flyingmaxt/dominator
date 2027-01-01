// The sounds of maintenance's hands and tools, made from noise and tones: none of
// it is a recording. hit plays a ride's own recorded clicks, where it has them.
// A cabinet's door: the swing handle turns its three-point latch out, the sheet
// steel gives; shut again on its gasket, then the latch.
export function doorSound(shut,v,{burst,tone}){
 const latch=at=>{burst({freq:1900,q:3,dur:.03,vol:.3*v,at});tone({freq:310,dur:.07,vol:.16*v,type:'triangle',at:at+.02});burst({freq:900,q:1.6,dur:.05,vol:.34*v,at:at+.09})}
 if(shut){burst({freq:150,q:.8,dur:.16,vol:.7*v,at:.62});tone({freq:88,dur:.22,vol:.4*v,type:'triangle',at:.62});latch(.8)}else{latch(0);burst({freq:240,q:.8,dur:.12,vol:.35*v,at:.2});burst({freq:3100,q:9,dur:.3,attack:.12,vol:.035*v,at:.45})}
}
export function toolSound(e,v,{burst,tone,hit}){
 const [,what,more]=e.split(':'),b=(freq,q,dur,vol,at=0,o={})=>burst({freq,q,dur,vol:vol*v,at,...o}),t=(freq,dur,vol,at=0,type='sine')=>tone({freq,dur,vol:vol*v,at,type}),r=Math.random
 const beep=()=>{t(2650,.06,.09,0,'square')},ratchet=(n=4,f=2500,gap=.055)=>{for(let i=0;i<n;i++)b(f+200*r(),4,.016,.24,i*gap)}
 const use={
  light:()=>b(2800,4,.015,.16),hands:()=>{for(let i=0;i<3;i++)b(420+260*r(),.8,.09,.17,i*.2,{attack:.03})},
  feeler:()=>{for(let i=0;i<4;i++)b(5200+900*r(),7,.03,.12,i*.09)},ruler:()=>{b(3300,3,.05,.14);b(900,1.2,.05,.13,.12)},caliper:()=>{b(3000,2,.16,.11,0,{attack:.05});b(4200,6,.02,.2,.2)},
  meter:()=>{b(3600,5,.015,.2);b(3600,5,.015,.17,.12)},thermo:()=>{b(2400,5,.02,.24);beep()},
  pressure:()=>{b(4200,.6,.12,.32);b(3600,.5,.22,.1,.1)},wrench:()=>ratchet(5,2300,.07),torque:()=>ratchet(3,2100,.08),
  impact:()=>{for(let i=0;i<16;i++)b(1100+250*(i%2),1.2,.028,.5,i*.045);t(190,.75,.12,0,'sawtooth')},hammer:()=>{for(const at of [0,.42]){b(1700,2,.05,.6,at);t(1240,.16,.14,at);t(2310,.09,.08,at)}},
  brush:()=>{for(let i=0;i<4;i++)b(3400,.7,.13,.17,i*.17,{attack:.05})},spray:()=>b(6200,.5,.75,.2,0,{attack:.02}),grease:()=>{for(const at of [0,.45]){b(700,1,.1,.2,at,{attack:.03});b(2100,4,.02,.24,at+.2)}},
  air:()=>{b(4200,.5,.8,.36,0,{attack:.03});b(1900,.6,.7,.14)},paint:()=>b(2600,.7,.3,.08,0,{attack:.1}),pump:()=>{for(const at of [0,.45]){b(520,.8,.24,.26,at,{attack:.08});b(1500,2,.03,.17,at+.27)}},dry:()=>{for(let i=0;i<3;i++)b(1500,.5,.16,.11,i*.24,{attack:.06})},
  grind:()=>{b(4700,1,.85,.32,0,{attack:.05});t(310,.8,.09,0,'sawtooth')},bar:()=>{for(let i=0;i<9;i++)hit('click'+Math.floor(r()*3),.5*v,null,1,i*.075);hit('barHome',.45*v,null,1,.72);b(620,1.6,.05,.24,.95)},
  // An arc: the transformer's hum under a crackle that never repeats.
  weld:()=>{t(120,.85,.1,0,'sawtooth');for(let i=0;i<26;i++)b(3000+3800*r(),1.1,.02+.03*r(),.2+.16*r(),i*.033+.02*r())},
  // A good wheel hums down for as long as it turns; a bad one grinds and stops.
  spin:()=>{if(more==='bad'){for(let i=0;i<16;i++)b(480+700*r(),1.6,.07,.34*(1-i/18),i*.1+.03*r());t(94,1.3,.12,0,'sawtooth')}else{b(1500,.7,2.6,.11,0,{attack:.1});for(let i=0;i<10;i++)b(2300,3,.02,.05,i*.16*(1+i*.06))}}
 }
 if(e.startsWith('check:')){
  if(what==='read')return beep()
  if(what==='bar'&&more==='bad'){for(let i=0;i<4;i++)hit('click'+i%3,.45*v,null,1,i*.09);b(300,.8,.2,.4,.42);return b(900,1,.12,.2,.5)}
  return use[what]?.()
 }
 if(what==='turn')return more==='wrench'||more==='torque'?ratchet(1,2300):more==='pressure'||more==='pump'||more==='air'?b(3900,.6,.07,.14):b(2600+500*r(),4,.02,.15)
 // Locks and gates: keys on the ring, a bolt, a shackle, chain, steel on steel.
 if(e.startsWith('gate:')){
  const jingle=at=>{for(let i=0;i<5;i++)b(4100+1700*r(),7,.035,.1,at+i*.055+.03*r())}
  if(what==='key'){jingle(0);b(2700,4,.03,.3,.24);return b(1900,3,.025,.22,.3)}
  if(what==='turn'){b(1500,3,.03,.34);return t(420,.04,.1,.02,'triangle')}
  if(what==='bolt'){b(820,2,.05,.62);t(170,.12,.3,0,'triangle');return b(2600,4,.03,.25,.03)}
  if(what==='shackle'){b(3300,6,.03,.5);return t(1850,.07,.12,.01)}
  if(what==='chain'){for(let i=0;i<11;i++)b(2500+2300*r(),6,.03,.2*(1-i/16),i*.05+.02*r());return}
  // The hinges give a dry squeak, the frame rattles its mesh.
  if(what==='swing'){t(610+90*r(),.34,.035,.08,'sawtooth');t(740,.26,.025,.45,'sawtooth');for(let i=0;i<5;i++)b(1300+900*r(),3,.05,.09,.1+i*.13);return}
  if(what==='shut'){for(let i=0;i<3;i++)b(1300+900*r(),3,.05,.08,i*.15);b(430,1,.13,.62,.62);t(205,.2,.22,.62,'triangle');return b(2100,2,.12,.2,.66)}
  return
 }
 if(what==='click'){b(2900,5,.02,.9);return t(1450,.03,.3)}
 if(what==='strip'){b(700,1.5,.14,.8);return t(160,.25,.3,0,'sawtooth')}
 if(what==='probe')return use.meter()
 if(what==='part'){b(900,1,.08,.4);return b(2300,3,.03,.2,.1)}
 if(what==='sign'){for(let i=0;i<4;i++)b(4200,1,.09,.11,i*.1,{attack:.02});return}
 if(what==='found'){for(const at of [0,.14])b(3000,1,.08,.12,at,{attack:.02});return}
 if(what==='good'){t(880,.09,.1);return t(1320,.16,.1,.09)}
 if(what==='off')return t(220,.16,.13,0,'triangle')
 if(what==='set')return b(1900,3,.035,.4)
 if(what==='step'||what==='done')return
 use[what]?.()
}
