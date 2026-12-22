// A pixel whose colour is not a number (a surface seen exactly edge-on, a
// direction of no length) is one black dot, until the glow blurs it into a
// black box over half the screen: a player's graphics card did exactly that.
// So no material may hand one on, and the passes that spread colour check.
import * as T from 'three'
// GLSL that makes the vec3 called v sound: otherwise is used in place of a
// colour that is not one. The bits are compared, as compilers may take
// v!=v and the like to be impossible.
export const sound=(v,otherwise='vec3(0.)')=>`
#if __VERSION__ >= 300
 {uvec3 bits=floatBitsToUint(${v})&0x7f800000u;if(bits.x==0x7f800000u||bits.y==0x7f800000u||bits.z==0x7f800000u)${v}=${otherwise};}
#endif
 ${v}=min(max(${v},vec3(0.)),vec3(4000.));
`
// Every material of three.js, before its colour is written.
if(!T.ShaderChunk.opaque_fragment.includes('bits='))T.ShaderChunk.opaque_fragment=sound('outgoingLight','diffuseColor.rgb*.3')+T.ShaderChunk.opaque_fragment
