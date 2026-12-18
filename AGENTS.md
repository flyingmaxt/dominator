# Agent notes

Read HANDOFF.md first. It covers the layout, the build, test and ship commands, the latest changes, the sources, and which ride details are unverified assumptions.

- Build: `node build.cjs`. Test: `npm test`. Stress test: `node soak.mjs 2 4`.
- In the GitHub repo, commit the rebuilt `dist/Dominator.html` with the source change. Only in the original local workspace, also copy it to `../Dominator.html` and rebuild `../Dominator - Source.zip` (see HANDOFF.md).
- Keep sim code (sim.js, shift.js, console.js, faults.js, day.js, career.js, conduct.js, queue.js) free of DOM access so the Node tests run. Career screens belong in careerui.js.
- Do not edit `dist/` by hand. In the local workspace, leave the `../../work/` backups alone.
