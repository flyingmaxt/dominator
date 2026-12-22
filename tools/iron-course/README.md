# How the Iron Menace course was fitted

These scripts are not part of the build. They found the numbers in `rides/iron-menace/course.js` and `supports.js`, and are kept so the course can be fitted again when better measurements turn up.

- `solve.py` fits one quintic spline for the riders' heartline and one for the roll. Inputs: the mapped plan (`P`, metres from the station's rear wall, read from OpenStreetMap through Overture Maps 2026-12-16.0) and `obs.txt`, 138 readings from the player's front-row video: time, roll of the picture (sky to the right positive), height of the horizon, and a weight for each angle. It asks for the published length and drop, a speed that follows from the train's own energy, little sideways force and at most about 4 g, and room between the ways of the Immelmann.
- `refine.py out.npy solution.npy 20` carries a saved solution on for some steps and prints the misfits. `solution.npy` is the one in use.
- `export.py` prints the two arrays for `course.js`.
- `supports.mjs` searches for support positions clear of the trains, the lift, the buildings, the railway and the paths, and rewrites `supports.js`. `lift.json` holds the lift's own legs, `near.json` the railway and the building outlines (OpenStreetMap, ODbL).

After any change run `node iron-menace-tests.mjs`: it checks the closure, smoothness, length, speed, forces, inversions and every clearance again.
