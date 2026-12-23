// Jersey Devil Coaster's trains in their paints: one material for everything
// rigid on a car (rides/hydra/paint.js has how it works). The colors are read
// off the player's off-ride video of trains in the station and in the sun.
import {kitOf,paintwork} from '../hydra/paint.js'
export {paintwork}
export const paints={
 red:[0xb9101f,.3,.03,.75],redDark:[0x7d0a18,.36,.03,.5],fold:[0xc8202a,.3,.03,.7],
 pad:[0x3b3c41,.66,.0,.0],foam:[0x2b2a2b,.8,.0,.0],seam:[0x0b0b0c,.9,0,0],hole:[0x040505,.95,0,0],
 tube:[0x1d1b23,.36,.18,.45],molded:[0x131315,.5,.02,.15],grab:[0x2c2935,.38,.2,.45],clamp:[0x24232a,.42,.3,.2],
 iron:[0x111214,.5,.35,.1],plate:[0x9a9da1,.42,.75,0],scale:[0xe6e7e4,.42,.05,.3],bolt:[0xc9cccf,.3,.85,0],copper:[0xa8683a,.38,.8,0],
 horn:[0x060708,.14,.05,1],tooth:[0xf2ead2,.25,0,.8],eye:[0xf0a01c,.12,0,1],pupil:[0x0a0505,.15,0,1],mouth:[0x16050a,.6,0,.2],
 tread:[0x1b1b1d,.72,.0,0],white:[0xd9d6c6,.55,0,.1],cream:[0xc9cc9a,.55,0,.1],hub:[0x8d9093,.4,.75,0],rubbed:[0x55575a,.4,.6,0]
}
export const kit=kitOf(paints)
