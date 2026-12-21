// Paired stators under the spine, visible in the front-seat film at
// 15–18 s. The centre slot takes the moving reaction fin, with the
// wheel crossbars passing below. Module count and section are estimates.
import {geo,motorCount,railY as y} from './track.js'
export function buildMotors(root,{B,M,trackM}){
 const shell=M(0x6a6861,.61,.38),face=M(0xe3e1d9,.63,.16)
 // Soft bounce from the gravel onto the aluminium undersides.
 face.emissive.setHex(0x49463f)
 const seam=M(0x34312e,.68,.31),stud=M(0x928d80,.39,.59)
 const n=motorCount,len=(geo.limTo-geo.limFrom)/n
 for(let i=0;i<n;i++){
  const x=geo.limFrom+(i+.5)*len
  for(const d of [-1,1]){
   // Projecting flanges and upright cooling ribs on the yellow channels.
   B(root,trackM,x,y-.035,d*.338,len,.33,.047)
   B(root,trackM,x,y-.19,d*.369,len,.032,.114)
   for(let k=0;k<10;k++){
    const u=x+((k+.5)/10-.5)*len
    B(root,trackM,u,y-.038,d*.39,.019,.276,.06)
    B(root,stud,u,y-.209,d*.38,.032,.014,.032)
   }
   B(root,shell,x,y-.061,d*.166,len-.044,.284,.27)
   B(root,face,x,y-.21,d*.166,len-.068,.022,.257)
   for(const e of [-1,1]){
    const u=x+e*(len/2-.052)
    B(root,seam,u,y-.103,d*.166,.058,.237,.274)
    B(root,stud,u,y-.225,d*.166,.018,.008,.274)
    for(const z of [.07,.257])B(root,stud,u-e*.056,y-.223,d*z,.023,.009,.023)
   }
  }
 }
 for(let i=0;i<=n;i++){
  const x=geo.limFrom+i*len
  B(root,trackM,x,y+.148,0,.092,.121,.82)
  for(const d of [-1,1])B(root,shell,x,y+.06,d*.2,.122,.101,.182)
 }
}
