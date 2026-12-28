// Ka's trains in their paints: one material for everything rigid on a car
// (rides/hydra/paint.js has how it works). Colors read off the photographs of
// the green, the dark blue, the teal and the orange train.
import {kitOf,paintwork} from '../hydra/paint.js'
export {paintwork}
const shared={
 navy:[0x0c2c50,.3,.02,.5],pad:[0x101b2c,.55,.0,.12],seam:[0x070c14,.7,0,0],teal:[0x117f8c,.3,.02,.55],lime:[0x4cc22f,.28,.0,.6],
 orange:[0xf2560c,.36,.0,.4],strap:[0xee5f16,.55,0,.1],arm:[0x0e0f11,.4,.1,.3],chrome:[0xd6d9db,.18,1,0],steel:[0xaeb3b6,.36,.85,0],bolt:[0xa4a9ad,.34,.85,0],
 iron:[0x24282d,.55,.4,0],dark:[0x0c0e11,.7,.05,0],hole:[0x040505,.95,0,0],red:[0xc01a1c,.5,.02,.2],floor:[0x23272b,.8,.1,0],
 tread:[0x9a8b70,.6,.01,0],hub:[0x39424c,.5,.4,0],fin:[0x8b7765,.4,.6,0],lamp:[0xe2940f,.3,.05,.5],blue:[0x1b4f9a,.4,.05,.4]
}
export const colors=[['green',0x18b030],['navy',0x0f3767],['teal',0x1a96ab],['orange',0xea5f12]]
export const kits=colors.map(([,c])=>kitOf({...shared,body:[c,.24,.02,.75]}))
export const kit=kits[0]
