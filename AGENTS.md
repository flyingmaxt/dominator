# Agent notes

Read HANDOFF.md first. It covers the layout, the build, test and ship commands, the latest changes, the sources, and which ride details are unverified assumptions.

- Build: `node build.cjs`. Test: `npm test`. Stress test: `node soak.mjs 2 4`.
- In the GitHub repo, commit the rebuilt `dist/Dominator.html` with the source change. Only in the original local workspace, also copy it to `../Dominator.html` and rebuild `../Dominator - Source.zip` (see HANDOFF.md).
- Layout: `engine/` is the shared park engine (career, conduct, park day and weather, queue line, guest traits, message logs, people, look, foliage). `rides/dominator/` is everything Dominator-specific, including `main.js`, the build entry. Code in `engine/` must never import from `rides/`; a ride passes its own behaviour in through hooks (`startPark`/`updatePark` hooks, `Line.holdBack`, `addRide`). `engine-tests.mjs` loads the engine with a made-up ride and no Dominator code to keep that true.
- Rides: `rides/dominator/`, `rides/possessed/`, `rides/iron-menace/`, `rides/hydra/`, `rides/eltoro/` and `rides/jerseydevil/`. Register a new ride in `rides/index.js` (order matters for saved careers) and add its page to `build.cjs`. The desks follow photographs of the real panels: do not add buttons they do not have, and nothing on them is an image or an HTML overlay.
- Keep sim code free of DOM access so the Node tests run: everything in `engine/` except `careerui.js`, `people.js`, `look.js`, `foliage.js`, `cast.js` (the people of a ride in the scene), `stage.js` (renderer, sky and passes of a ride's page), `shapes.js` and `seatfit.js` (geometry helpers), `headset.js` (a VR headset through WebXR) with its `onepass.js` and `ab800t.js` (Allen-Bradley 800T operator hardware in 3D), and in `rides/dominator/` sim.js, shift.js, console.js, faults.js, day.js, queue.js, passengers.js, riders.js and ride.js. Career screens belong in `engine/careerui.js`.
- A shader that writes its own `gl_FragColor` from lit color goes through `sound()` in `engine/finite.js` first.
- Do not edit `dist/` by hand. In the local workspace, leave the `../../work/` backups alone.
