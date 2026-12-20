// The train carries a pink riser and a pale insulating block on each
// side of each car. Only the station fingers move up with dispatch.
// Compare 7yQ9BDrO6I4 at 12.13 and 12.87 s. Dimensions in metres.
import * as T from 'three'
import {railY,carAt,CARS} from './track.js'

export function restraintContacts(st,{B,M,beam,batch,silver}){
 const ivory=M(0xe4dfc9,.43,.08),brass=M(0xbd9149,.32,.65)
 const rubber=M(0x242126,.65,.1),paint=M(0xefa612,.42,.24)
 const fingers=new T.Group()
 fingers.name='Retractable station contacts'
 fingers.userData.keep=true
 st.add(fingers)
 const dx=.14,z=.362,tip=-.371,stroke=.113
 for(let k=0;k<CARS;k++)for(const side of [-1,1]){
  const x=carAt(0,k)+dx,y=railY,b=side*z
  B(st,paint,x,y-.158,b,.19,.095,.114)
  B(st,silver,x,y-.213,b,.397,.018,.125)
  B(st,ivory,x,y-.234,b,.372,.028,.117)
  B(st,rubber,x,y-.249,b,.188,.012,.081)
  for(const d of [-1,1]){
   B(st,silver,x+d*.151,y-.25,b,.022,.011,.022)
   beam(st,rubber,[x+d*.139,y-.206,b],[x+d*.266,y-.176,b],.014,.014,{round:true})
  }
  // The brass plungers slide up through insulated bushings. The
  // lowest point when clear is above the bogie crossmember.
  for(const u of [-.051,-.017,.017,.051]){
   beam(st,brass,[x+u,y-.256,b],[x+u,y-.249,b],.024,.024,{round:true})
   beam(fingers,brass,[x+u,y+tip,b],[x+u,y-.249,b],.014,.014,{round:true})
   B(fingers,silver,x+u,y+tip+.008,b,.02,.016,.024)
  }
 }
 batch(fingers)
 return {
  lift(fraction){fingers.position.y=stroke*fraction},
  fit(car,frame){
   for(const side of [-1,1]){
    const b=z*side
    B(car,frame,dx,-.807,side*.261,.237,.27,.062)
    for(const x of [dx-.09,dx+.09])for(const y of [-.91,-.703])
     B(car,silver,x,y,side*.298,.02,.02,.013)
    beam(car,frame,[dx,-.849,side*.289],[dx,tip-.05,b],.118,.073)
    B(car,frame,dx,tip-.081,b,.158,.097,.1)
    B(car,frame,dx,tip-.039,b,.204,.018,.115)
    B(car,ivory,dx,tip-.019,b,.188,.024,.107)
    for(const u of [-.051,-.017,.017,.051])B(car,brass,dx+u,tip-.0035,b,.026,.007,.062)
    beam(car,rubber,[dx+.119,-.765,side*.262],[dx+.274,-.797,side*.262],.022,.022,{round:true})
    beam(car,rubber,[dx+.274,-.797,side*.262],[dx+.467,-.776,side*.262],.022,.022,{round:true})
   }
  }
 }
}
