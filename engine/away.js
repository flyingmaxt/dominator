// Whether a hint asks for the booth's desk without saying so: for an operator
// who stands at another panel, where the desk's keys do nothing. Hints write a
// control in capitals with its key behind it, "RIDE START (I)".
const field=/\b(TRACK [A-Z ]+|TRAIN (FORWARD|REVERSE)|(LIFT )?JOG [A-Z]+|CHAIN [A-Z]+|BRAKES OPEN|RIDE|STORAGE|REVERSE) \([A-Z]\b[^)]*\)/g
const desk=/\b[A-Z][A-Z-]{2,}( to [A-Z]+)? \((key |hold )?(?!F\b)[A-Z0-9]\b|\((Esc|Space)\b|\bPANEL key is|microphone \(P/
const says=/back (to|into|in) the (desk|booth|panel)|at the desk|in the booth/i
export const needsDesk=hint=>!says.test(hint)&&desk.test(hint.replace(field,''))
