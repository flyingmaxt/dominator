// El Toro's two consoles, from the player's photographs of 2009 (REALISM.md):
// the operator's panel, a brushed 305 mm stainless box on a gray post with six
// controls, three plugged holes and a paper label; and left of it, along the
// same half wall, the sloped stainless control desk with its red and yellow
// plates and the touchscreen "OP1".
//
// Millimeters, x to the right, y up the face, zero in the middle. The sizes
// come from the 30.5 mm hardware in the pictures: legend plates 52 mm, columns
// 80 mm, rows 78 to 80 mm. Legends are the photographed ones. On the desk's
// manual-mode buttons the guards hide most of the lettering: ENTRANCE FORWARD,
// ENTRANCE ... PARK, ENTRANCE REVERSE, BRAKE AREA No. 1 BRAKES DOWN, STATION A
// ... START and MANUAL MODE F.W. SPEED BOOST can be read, the rest of those
// legends (guess: true) is what the row they stand in suggests.
export const op={W:305,H:305}
export const desk={W:914,H:570}
const c=i=>(i-4.5)*80,r=i=>[185,105,25,-55,-137,-217][i]
export const controls=[
 // The operator's panel.
 {on:'op',id:'estop',kind:'mush',x:-81,y:70,plate:'red',label:'EMERGENCY STOP',key:'Escape'},
 {on:'op',id:'gates',kind:'glow',x:-81,y:-6,label:'STATION\nENTRANCE GATES',pos:['close','open'],ends:['CLOSE','OPEN'],color:'green',key:'O'},
 {on:'op',id:'verify',kind:'pb',x:81,y:-9,tall:true,label:'RESTRAINTS ARE IN\nMINIMUM POSITION\nFOR LARGEST GUEST',under:'PUSH TO VERIFY ALL\nRESTRAINTS CHECKED',color:'red',key:'V'},
 {on:'op',id:'advance',kind:'pb',x:-81,y:-85,label:'STATION\nADVANCE',color:'green',key:'F'},
 {on:'op',id:'dispatch',kind:'pb',x:0,y:-85,label:'STATION\nDISPATCH',color:'green',key:'Space'},
 {on:'op',id:'release',kind:'pb',x:81,y:-85,label:'HARNESS RELEASE',color:'green',key:'U'},
 // The desk: the red plate.
 {on:'desk',id:'deskStop',kind:'mush',x:c(0),y:r(0),plate:'none',label:'',name:'EMERGENCY STOP · CONTROL DESK'},
 {on:'desk',id:'rideStop',kind:'pb',x:c(0),y:r(2),label:'RIDE STOP',color:'red',key:'X'},
 {on:'desk',id:'estopReset',kind:'key',x:c(0),y:r(3),label:'E-STOP\nRESET',ends:['OFF','ON'],up:true,spring:true,key:'T'},
 // Manual mode: brakes, and the drive tires forward and back.
 {on:'desk',id:'m:brake2',kind:'pb',x:c(1),y:r(0),label:'BRAKE AREA No. 2\nBRAKES OPEN',color:'blue',guess:true,hold:true},
 {on:'desk',id:'m:waitBrake',kind:'pb',x:c(2),y:r(0),label:'WAITING BRAKE\nBRAKES OPEN',color:'blue',guess:true,hold:true},
 {on:'desk',id:'m:stationBrake',kind:'pb',x:c(3),y:r(0),label:'STATION BRAKE\nOPEN',color:'blue',guess:true,hold:true},
 {on:'desk',id:'m:catchHome',kind:'pb',x:c(4),y:r(0),label:'CATCH CAR\nHOME',color:'blue',guess:true,hold:true},
 {on:'desk',id:'m:waitFwd',kind:'pb',x:c(1),y:r(1),label:'WAITING BRAKE\nFORWARD',color:'amber',guess:true,hold:true},
 {on:'desk',id:'m:stationFwd',kind:'pb',x:c(2),y:r(1),label:'STATION\nFORWARD',color:'amber',guess:true,hold:true},
 {on:'desk',id:'m:entFwd',kind:'pb',x:c(3),y:r(1),label:'LIFT ENTRANCE\nFORWARD',color:'amber',hold:true},
 {on:'desk',id:'m:park',kind:'pb',x:c(4),y:r(1),label:'LIFT ENTRANCE\nTRAIN PARK',color:'amber'},
 {on:'desk',id:'m:waitRev',kind:'pb',x:c(1),y:r(2),label:'WAITING BRAKE\nREVERSE',color:'amber',guess:true,hold:true},
 {on:'desk',id:'m:stationRev',kind:'pb',x:c(2),y:r(2),label:'STATION\nREVERSE',color:'amber',guess:true,hold:true},
 {on:'desk',id:'m:entRev',kind:'pb',x:c(3),y:r(2),label:'LIFT ENTRANCE\nREVERSE',color:'amber',hold:true},
 {on:'desk',id:'m:auto',kind:'pb',x:c(1),y:r(3),label:'STATION AUTO\nADVANCE START',color:'green',guess:true},
 {on:'desk',id:'m:slack',kind:'pb',x:c(2),y:r(3),label:'CABLE SLACK\nRESET',color:'blue',guess:true},
 {on:'desk',id:'m:down1',kind:'pb',x:c(3),y:r(3),label:'BRAKE AREA No. 1\nBRAKES DOWN',color:'amber',hold:true},
 {on:'desk',id:'m:boost',kind:'flush',x:c(4),y:r(3),label:'MANUAL MODE\nF.W. SPEED BOOST',hold:true},
 // The two long rows.
 {on:'desk',id:'rideOn',kind:'pilot',x:c(0),y:r(4),label:'RIDE ON',color:'green'},
 {on:'desk',id:'autoStart',kind:'pb',x:c(1),y:r(4),label:'AUTO START',color:'green',key:'I'},
 {on:'desk',id:'warmUp',kind:'key',x:c(2),y:r(4),tall:true,label:'Maintenance Use Only !!\nMotor-Drive Warm Up Mode',ends:['OFF','ON'],key:'B'},
 ...Array.from({length:6},(_,i)=>({on:'desk',id:'unlock'+i,car:i,kind:'pb',x:c(4+i),y:r(4),label:'HARNESS UNLOCK\nCAR '+(i+1),color:'green'})),
 {on:'desk',id:'manual',kind:'pilot',x:c(0),y:r(5),label:'MANUAL\nMODE',color:'amber'},
 {on:'desk',id:'mode',kind:'key',x:c(1),y:r(5),label:'MAN',ends:['BLOCK\nRESET','AUTO'],three:true,key:'M'},
 {on:'desk',id:'automatic',kind:'pilot',x:c(2),y:r(5),label:'AUTOMATIC\nMODE',color:'green'},
 {on:'desk',id:'maint',kind:'key',x:c(6),y:r(5),label:'MAINT.  ENABLE',ends:['OFF','ON'],key:'E'},
 {on:'desk',id:'warning',kind:'pilot',x:c(7),y:r(5),label:'WARNING',color:'amber'},
 {on:'desk',id:'trouble',kind:'pilot',x:c(8),y:r(5),label:'TROUBLE',color:'red'},
 {on:'desk',id:'faultReset',kind:'key',x:c(9),y:r(5),label:'FAULT RESET',ends:null,spring:true,key:'N'}
]
// Plugged holes.
export const blanks={op:[[0,66],[81,66],[0,-5]],desk:[[c(0),r(1)],[c(4),r(2)],[c(3),r(4)],[c(3),r(5)],[c(4),r(5)],[c(5),r(5)]]}
// The colored plates: [color, corner points].
const m=37
export const plates=[
 ['red',[[c(0)-m,r(3)-m-2],[c(0)+m,r(3)-m-2],[c(0)+m,r(0)+m],[c(0)-m,r(0)+m]]],
 ['yellow',[[c(0)-m,r(5)-m],[c(9)+m,r(5)-m],[c(9)+m,r(4)+42],[c(4)+m,r(4)+42],[c(4)+m,r(0)+m],[c(0)+m+4,r(0)+m],[c(0)+m+4,r(4)+42],[c(0)-m,r(4)+42]]]
]
export const tablet={x:c(7),y:61,w:352,h:276}
export const picture={w:246,h:184.5}
// Where keys and the gates' selector stand (radians, negative to the right).
export const angles={gates:{close:.62,open:-.62},estopReset:{false:.78,true:0},warmUp:{false:.78,true:-.78},maint:{false:.78,true:-.78},mode:{reset:.78,man:0,auto:-.78},faultReset:{false:.4,true:-.5}}
export const nameOf=q=>(q.name||q.label+(q.under?' · '+q.under:'')).replace(/\s+/g,' ')

// What is lit: s.lamps in sim.js, flashing twice a second.
export function lamps(s,t){
 const flash=Math.floor(t*2)%2===0,l=s.lamps,on=v=>v==='on'||v===true||v==='flash'&&flash,out={}
 for(const k of ['gates','verify','advance','dispatch','release','rideOn','autoStart','manual','automatic','warning','trouble'])out[k]=on(l[k])
 out.rideStop=on(l.rideStop)
 for(let i=0;i<6;i++)out['unlock'+i]=!!l.cars?.[i]
 for(const q of controls)if(q.id.startsWith('m:'))out[q.id]=on(l.man?.[q.id.slice(2)])
 return out
}
