// El Toro's trains in their paints: one material for everything rigid on a car
// (rides/hydra/paint.js has how it works). The colors are read off the
// player's second front-row video, where train B stands in the station.
import {kitOf,paintwork} from '../hydra/paint.js'
export {paintwork}
export const kit=kitOf({
 frame:[0x9ba1a5,.42,.45,.15],dull:[0x73797d,.55,.4,0],rivet:[0xc6cacc,.35,.8,0],
 shell:[0x6b0a16,.28,.02,.6],shellDark:[0x42090f,.4,.02,.3],floor:[0x601019,.42,.12,.25],
 pad:[0x141416,.42,.02,.25],kick:[0x0c0c0d,.3,.02,.5],rubber:[0x0e0f10,.85,0,0],hole:[0x040505,.95,0,0],
 orange:[0xf0420c,.34,.0,.45],arm:[0x0e0f11,.28,.2,.6],chrome:[0xd6d9db,.16,1,0],steel:[0xaeb3b6,.36,.85,0],bolt:[0x9a9fa3,.36,.85,0],
 iron:[0x2b2d30,.55,.45,0],red:[0xb0141a,.55,.02,.1],bull:[0x2c1509,.2,.06,.9],gold:[0x54300f,.22,.15,.9],horn:[0xe8dcb4,.3,.0,.5],eye:[0x8a3a0c,.15,.0,.9],
 tread:[0x8f8874,.6,.01,0],hub:[0x5b6064,.5,.5,0],fin:[0x8b7765,.4,.6,0],lamp:[0xd07a10,.3,.05,.6]
})
