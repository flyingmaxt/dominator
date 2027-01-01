// The light in a closed room under tube lamps, worked out in the materials
// themselves: what falls from each tube, softer into the corners and into open
// cabinets, what comes back off walls and floor, and the tubes mirrored in
// paint and metal. The sky, the sun and the scene's lamps do not reach what is
// lit this way, so it costs no light and looks the same day and night.
import * as T from 'three'

const pars=`
varying vec3 vRoom;
uniform vec4 rlLamp[RL_LAMPS];uniform vec4 rlWalls;uniform vec4 rlAt;uniform vec4 rlOwn;uniform vec3 rlTurn;uniform vec3 rlTint;uniform vec2 rlRow;uniform float rlUp;
bool rlIn(vec3 p){return p.z<rlAt.z-.004&&p.y<rlAt.w+.06&&p.x>rlRow.x&&p.x<rlRow.y;}
float rlSeen(vec3 p,vec3 q){
 // Out of an open cabinet, over its upper edge.
 if(!rlIn(p))return 1.;
 float y=mix(p.y,q.y,(rlAt.z-p.z)/max(.02,q.z-p.z));return smoothstep(rlAt.w+.03,rlAt.w-.12,y);
}
float rlCorner(float d,float along){return 1.-along*(.26*exp(-max(d,0.)/.09)+.2*exp(-max(d,0.)/.45));}
`
const main=`
{
 vec3 rp=vec3(rlTurn.x-vRoom.x,vRoom.y-rlUp,rlTurn.z-vRoom.z)*vec3(rlTurn.y>0.?1.:-1.,1.,rlTurn.y>0.?1.:-1.);
 vec3 rn=inverseTransformDirection(geometryNormal,viewMatrix),rv=normalize(cameraPosition-vRoom);
 if(rlTurn.y>0.){rn.xz=-rn.xz;rv.xz=-rv.xz;}
 bool inside=rlIn(rp);
 vec3 an=1.-abs(rn);
 float ao=rlCorner(rp.x-rlWalls.x,an.x)*rlCorner(rlWalls.y-rp.x,an.x)*rlCorner(rp.z-rlWalls.z,an.z)*rlCorner(rlWalls.w-rp.z,an.z)*rlCorner(rp.y-rlAt.y,an.y);
 if(!inside&&rp.z>rlAt.z)ao*=1.-an.z*smoothstep(.5,0.,rp.y)*.4*exp(-(rp.z-rlAt.z)/.12);
 if(inside)ao*=mix(1.,.5,smoothstep(0.,.42,rlAt.z-rp.z))*mix(.72,1.,smoothstep(rlAt.w,rlAt.w-.25,rp.y));
 float e=0.;
 for(int i=0;i<RL_LAMPS;i++)for(int j=0;j<3;j++){
  vec3 q=vec3(rlLamp[i].x+rlLamp[i].z*.68*float(j-1),rlAt.x,rlLamp[i].y),d=q-rp;float r2=dot(d,d)+.03;d/=sqrt(r2);
  e+=max(dot(rn,d)*.93+.07,0.)*(.26+.74*max(d.y,0.))/r2*rlSeen(rp,q);
 }
 vec3 light=rlTint*(e*.62+ao*mix(.62,.98,.5+.5*rn.y));
 if(rlOwn.w>0.){vec3 d=rlOwn.xyz-rp;float r2=dot(d,d)+.015;light+=vec3(.95,.98,1.)*rlOwn.w*max(dot(rn,d/sqrt(r2))*.8+.2,0.)/r2*(inside?1.:.25);}
 light*=mix(.55,1.,ao);
 vec3 rr=reflect(-rv,rn);float rough=material.roughness,k=rough*rough;
 vec3 back=rlTint*mix(.2,.5,smoothstep(-.5,.25,rr.y))*ao*(inside?.55:1.);
 if(rr.y>.01){
  float far=(rlAt.x-rp.y)/rr.y;vec3 h=rp+rr*far;float b=.008+k*far*1.5;
  if(far>0.)for(int i=0;i<RL_LAMPS;i++){vec2 o=abs(h.xz-rlLamp[i].xy)-rlLamp[i].zw,s=1.-smoothstep(vec2(-b),vec2(b),o);back+=rlTint*5.5*s.x*s.y*rlLamp[i].w/(rlLamp[i].w+b)*rlSeen(rp,h);}
 }
 reflectedLight.directDiffuse=vec3(0.);reflectedLight.directSpecular=vec3(0.);
 reflectedLight.indirectDiffuse=light*BRDF_Lambert(material.diffuseColor);
 reflectedLight.indirectSpecular=back*EnvironmentBRDF(geometryNormal,geometryViewDir,material.specularColor,material.specularF90,rough);
}
`
// Everything in the room's own plan. lamps: [x, z, half length, half width] at
// height y; walls [x0,x1,z0,z1], floor; front: the plane of the cabinets'
// doors, they stand toward -z; top: the upper edge of their openings; row: where along x they stand. at
// {x,z,y}: where the plan's zero is in the world; half: it stands turned half
// round.
export function roomLight({lamps,y,walls,floor,front,top,row,at,half=false,tint=0xfbfdff}){
 const u={
  rlLamp:{value:lamps.map(l=>new T.Vector4(...l))},rlWalls:{value:new T.Vector4(...walls)},rlAt:{value:new T.Vector4(y,floor,front,top)},
  rlOwn:{value:new T.Vector4()},rlTurn:{value:new T.Vector3(at?.x??0,half?1:0,at?.z??0)},rlTint:{value:new T.Color(tint)},rlRow:{value:new T.Vector2(...row)},rlUp:{value:at?.y??0}
 },done=new Map()
 // The material lit that way: a copy, so that the same one elsewhere stays as it is.
 function lit(m){
  if(!m.isMeshStandardMaterial)return m
  if(done.has(m))return done.get(m)
  const c=m.clone(),prev=m.onBeforeCompile,key=m.customProgramCacheKey?.call(m)||''
  c.onBeforeCompile=(sh,r)=>{
   prev?.call(c,sh,r);Object.assign(sh.uniforms,u)
   sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRoom;').replace('#include <project_vertex>',`#include <project_vertex>
 {vec4 rq=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  rq=instanceMatrix*rq;
 #endif
 vRoom=(modelMatrix*rq).xyz;}`)
   sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+pars.replaceAll('RL_LAMPS',lamps.length)).replace('#include <aomap_fragment>',main.replaceAll('RL_LAMPS',lamps.length))
  }
  c.customProgramCacheKey=()=>'roomlight'+lamps.length+key
  done.set(m,c);done.set(c,c);return c
 }
 return {
  lit,
  // Everything under root.
  light(root){root.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(lit):lit(o.material)})},
  // The lamp inside an open cabinet, in the plan; power 0: off.
  own(x,y,z,power){u.rlOwn.value.set(x,y,z,power)}
 }
}
