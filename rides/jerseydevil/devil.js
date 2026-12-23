// The face on the front of Jersey Devil Coaster's trains: a glossy red devil
// with four horns, two rows of short black fins on its crown, slit eyes under
// an angry brow, bared teeth over the rail and cheeks that turn into orange
// flames. Shaped after the player's off-ride video (the train at the block
// brake and at the end of the platform) and the park's own opening video.
// Photo axes as in seat.js: x forward, y up, z to the right.
import * as T from 'three'
import {loft,chaikin,pipe} from '../../engine/shapes.js'
import {both,own} from './seat.js'

const pi=Math.PI,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t
const curve=pts=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal');return t=>c.getPoint(clamp(t))}
// Down the middle of the face: x, y, half width there.
const middle=curve([[.775,.752,.17],[.87,.752,.215],[.98,.715,.262],[1.075,.645,.305],[1.135,.565,.335],[1.15,.5,.35],[1.165,.43,.362],[1.195,.35,.375],[1.22,.27,.386],[1.235,.19,.394],[1.245,.12,.4],[1.225,.075,.402]])
// Down its side, at the plane of the shield: y, and how far forward it stands.
const side=curve([[.735,.775,0],[.7,.78,0],[.62,.785,0],[.5,.79,0],[.36,.795,0],[.22,.8,0],[.08,.8,0],[-.05,.8,0],[-.16,.8,0],[-.21,.805,0],[-.24,.81,0]])
const at=(z,y,zc,yc,sz,sy,rot=0)=>{const a=z-zc,b=y-yc,c=Math.cos(rot),s=Math.sin(rot),p=(a*c+b*s)/sz,q=(b*c-a*s)/sy;return Math.exp(-(p*p+q*q))}
// Flames: folds that run up and back, with smaller ones between.
const noise=(x,y,z)=>{const u=y*1.0+x*.75,w=x*.9-y*.5+z*.4;return .62*Math.sin(w*30+2.2*Math.sin(u*13)+.8)+.28*Math.sin(w*58-1.7*Math.sin(u*24+1)+2.1)+.1*Math.sin(u*70)}
// How far the skin stands out over the plain shape, by its place seen from the
// front.
function relief(z,y){
 const a=Math.abs(z);let d=0
 d+=.062*at(a,y,.13,.555,.1,.024,.42)-.028*at(a,y,.02,.55,.03,.05)          // brows, drawn together
 d-=.05*at(a,y,.135,.468,.066,.034,.3);d+=.026*at(a,y,.16,.408,.085,.02,.22)  // sockets, lower lids
 d+=.05*at(a,y,.235,.375,.075,.055,.5)                                       // cheekbones
 d+=.055*at(z,y,0,.37,.034,.11)+.06*at(z,y,0,.285,.045,.034)+.045*at(a,y,.058,.268,.026,.026)  // nose
 d-=.03*at(a,y,.032,.243,.014,.012)                                          // nostrils
 d-=.032*at(a,y,.135,.245,.022,.1,-.55)+0;d+=.03*at(a,y,.19,.215,.032,.1,-.45) // folds from the nose
 d+=.03*at(a,y,.1,.13,.14,.026,-.12)                                         // the lip, pulled up
 d+=.009*Math.sin(y*92+a*9)*smooth((y-.58)/.05)*smooth((.72-y)/.05)*smooth((.2-a)/.06) // forehead
 return d
}
const N=[112,96],mouthAt=.985
function skin(){
 const pos=[],col=[],surf=[],idx=[],[nu,nv]=N,c=new T.Color(),red=new T.Color(0xb80d1b),deep=new T.Color(0x4a0410),plum=new T.Color(0x6d1138),glow=new T.Color(0xe2442c),orange=new T.Color(0xf08a18),yellow=new T.Color(0xf7c23a),burnt=new T.Color(0xb23a0c)
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  const v=j/nv,u=i/nu*2-1,m=middle(v),s=side(v),th=u*pi/2,cs=Math.cos(th),sn=Math.sin(th)
  const fwd=Math.abs(cs)**.72,out=Math.sign(sn)*Math.abs(sn)**.86,q=smooth((Math.abs(u)-.12)/.88)
  // The mouth's corners turn down and the cheeks run on below it.
  let x=mix(s.y,m.x,fwd),y=mix(m.y,s.x,q**1.25),z=m.z*out
  // Pinched at the temples, full at the cheeks.
  z*=1+.1*at(Math.abs(u),v,.8,.78,.3,.2)-.06*at(Math.abs(u),v,.75,.42,.25,.12)
  const flame=smooth((Math.abs(u)-.56)/.12+.9*(v-.72))*smooth((v-.42)/.16),d=relief(z,y)*fwd**.5+flame*(.014+.021*noise(x,y,z))
  const nx=mix(0,1,fwd),nz=out*mix(1,.3,fwd),nl=Math.hypot(nx,nz)||1
  x+=nx/nl*d;z+=nz/nl*d*.7;pos.push(x,y+(v<.3?d*.8:0),z)
  // Paint: darker in the folds, purple over the crown, orange on what stands
  // out, flames on the cheeks.
  c.copy(red);const r=relief(z,y);c.lerp(plum,.55*smooth((y-.5)/.16)*smooth((.36-Math.abs(z))/.2));if(r<0)c.lerp(deep,clamp(-r*26));else c.lerp(glow,clamp(r*7)*.42)
  if(flame>0){const f=noise(x,y,z),g=new T.Color().copy(orange).lerp(f>0?yellow:burnt,f>0?clamp(f*1.1-.25):clamp(-f*1.25));c.lerp(g,smooth(flame*1.5+.25*f))}
  col.push(c.r,c.g,c.b);surf.push(.2,.02,1)
 }
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,d=a+nu+1,e=d+1;idx.push(a,b,d,b,e,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('surf',new T.Float32BufferAttribute(surf,3));g.setIndex(idx);g.computeVertexNormals()
 // Outward?
 const n=g.attributes.normal,mid=(Math.floor(nv*.6))*(nu+1)+nu/2;if(n.getX(mid)<0){for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t}g.setIndex(idx);g.computeVertexNormals()}
 return g.toNonIndexed().applyMatrix4(own)
}
export function devil(k){
 k.list.push(skin())
 const P=pts=>pts
 // Eyes, almond shaped, slits for pupils.
 for(const s of [-1,1]){const M=new T.Matrix4().makeRotationX(-s*.34).setPosition(1.118,.466,s*.138);k.add('eye',new T.SphereGeometry(1,20,12).scale(.036,.021,.055).applyMatrix4(M),own);k.add('pupil',new T.SphereGeometry(1,12,8).scale(.008,.016,.0085).translate(.033,0,-s*.002).applyMatrix4(M),own)}
 // The big horns, out from the temples and up; the fins on the crown.
 both(k,'horn',pipe(P([[.99,.55,.25],[1.0,.6,.318],[1.015,.68,.366],[1.035,.785,.376],[1.05,.88,.352],[1.055,.95,.318]]),t=>.06*(1-t)**.72+.003,34,16))
 const fin=(x,y,z,h,w,lean)=>loft([0,.2,.42,.64,.84,1].map(q=>{const a=w*(1-q)**.75+.004,b=a*.55;return chaikin([[a,0],[.2*a,b],[-a,.5*b],[-a,-.5*b],[.2*a,-b]],2).map(([p,r])=>[x+p-.055*q*q,y+h*q-.02*(1-q),z+r+lean*q**1.6])}))
 both(k,'horn',fin(.89,.735,.15,.125,.078,.05));both(k,'horn',fin(1.015,.688,.12,.098,.064,.04))
 // Ears, pointed, behind the cheekbones.
 both(k,'red',loft([[0,1],[.35,.86],[.7,.5],[1,.06]].map(([q,w])=>chaikin([[.86-.07*w,.42-.07*w],[.9+.02*w,.42-.05*w],[.9+.02*w,.42+.055*w],[.86-.07*w,.42+.06*w]],2).map(([x,y])=>[x-.07*q,y+.085*q,.35+.115*q]))))
 // The mouth: dark inside, the upper teeth along the lip.
 k.add('mouth',loft([[1.205,.105],[1.1,.12],[.95,.1],[.82,.06]].map(([x,y],i)=>chaikin([[y,-.27],[y+.02,0],[y,.27],[-.11,.34],[-.235,.355],[-.235,.33],[-.09,.3],[y-.05,.235],[y-.035,0],[y-.05,-.235],[-.09,-.3],[-.235,-.33],[-.235,-.355],[-.11,-.34]],1).map(([h,z])=>[x-Math.abs(z)*.55*(i<2?1:.4),h,z*(1-.02*i)]))),own)
 const lipAt=t=>{const v=mouthAt,m=middle(v),s=side(v),u=t,cs=Math.cos(u*pi/2),sn=Math.sin(u*pi/2),q=smooth((Math.abs(u)-.12)/.88);return [mix(s.y,m.x,Math.abs(cs)**.72)-.02,mix(m.y,s.x,q**1.25),m.z*Math.sign(sn)*Math.abs(sn)**.86]}
 for(let i=0;i<16;i++){const t=(i-7.5)/7.5*.56,[x,y,z]=lipAt(t),a=Math.abs(i-7.5),dog=a===3.5||a===2.5&&0,h=dog?.075:a<2?.046:a<4?.044:.052-.003*a,w=dog?.019:.0175
  k.add('tooth',loft([[.02,.8],[0,1],[-.4*h,.95],[-.75*h,dog?.55:.8],[-h,dog?.12:.5]].map(([d,q])=>chaikin([[w*.55*q,-w*q],[w*.7*q,0],[w*.55*q,w*q],[-w*.55*q,w*q],[-w*.55*q,-w*q]],1).map(([p,r])=>[x+p-Math.abs(t)*.02,y+.012+d,z+r]))),own)}
}
