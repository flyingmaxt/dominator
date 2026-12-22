# Agent notes

Read HANDOFF.md first. It covers the layout, the build, test and ship commands, the latest changes, the sources, and which ride details are unverified assumptions.

- Build: `node build.cjs`. Test: `npm test`. Stress test: `node soak.mjs 2 4`.
- In the GitHub repo, commit the rebuilt `dist/Dominator.html` with the source change. Only in the original local workspace, also copy it to `../Dominator.html` and rebuild `../Dominator - Source.zip` (see HANDOFF.md).
- Layout: `engine/` is the shared park engine (career, conduct, park day and weather, queue line, guest traits, message logs, people, look, foliage). `rides/dominator/` is everything Dominator-specific, including `main.js`, the build entry. Code in `engine/` must never import from `rides/`; a ride passes its own behaviour in through hooks (`startPark`/`updatePark` hooks, `Line.holdBack`, `addRide`). `engine-tests.mjs` loads the engine with a made-up ride and no Dominator code to keep that true.
- Rides: `rides/dominator/` and `rides/demon-drop/`. Register a new ride in `rides/index.js` (order matters for saved careers) and add its page to `build.cjs`. Demon Drop's sim.js, queue.js, day.js, shift.js and ride.js are DOM-free; dd-tests.mjs tests them. Its console.js holds the lamp states and the canvas the side panel renders into; desk.js models the whole desk in 3D, including the PanelView application drawn on its screen. Nothing on the desk is an image or an HTML overlay: both views raycast the 3D model. The desk follows a photo of the real panel: do not add buttons it does not have.
- Keep sim code free of DOM access so the Node tests run: everything in `engine/` except `careerui.js`, `people.js`, `look.js`, `foliage.js` and `ab800t.js` (Allen-Bradley 800T operator hardware in 3D), and in `rides/dominator/` sim.js, shift.js, console.js, faults.js, day.js, queue.js, passengers.js, riders.js and ride.js. Career screens belong in `engine/careerui.js`.
- A shader that writes its own `gl_FragColor` from lit color goes through `sound()` in `engine/finite.js` first.
- Do not edit `dist/` by hand. In the local workspace, leave the `../../work/` backups alone.
