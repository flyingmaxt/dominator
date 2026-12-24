// The lap bar's ratchet on Jersey Devil Coaster: the ride's own, cut from the
// player's 360 degree front-seat video, where an attendant pushes the bar down
// at 13.0-13.5 s with nobody talking. audio/ratchet.wav holds nine single
// teeth, one after the other, and the last knock as the bar comes to rest; the
// platform's noise is taken out and everything between the teeth is silent
// (REALISM.md has the times). sound.js plays one tooth for every tooth the bar
// really passes, at the seat it belongs to.
export const clickKinds=9
const tooth=1146/44100,rest=4851/44100
// [name, start, length] of each piece, in seconds.
export const pieces=[...Array.from({length:clickKinds},(_,i)=>['click'+i,i*tooth,tooth]),['barHome',clickKinds*tooth,rest]]
