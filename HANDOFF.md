# Handoff: Dominator ride-operator simulator

Read this before editing. README.md is the player guide. REALISM.md records the reference sources, remaining uncertainties and what changed against the realism roadmap.

## Current version

- The player chose a StratosFear Screamer or Maliboomer reference and explicitly requested hydraulic weigh posts. The desk follows the supplied StratosFear photo with two keys and two rows of five. Keep booth.js as the common layout for 3D and camera targets. WEIGH takes one press. BOOST maps to launch. The red button resets a released stop or clears faults. DOWN can lower the stationary car in MAINT. VENT (U) retains a simulated guard and WORK LIGHTS (L) is also keyboard-only. The optional guardWeigh flag is only for the legacy guard regression.
- The new shift screen defaults to AUTO. Program selection is independent of the RUN/MAINT key. Shift defaults to manual for direct operator construction. AI uses the same interlocks and compressor model. A successful WEIGH arms the sequence. DOWN cancels it, with a prompt return while weighing, a locked vent during fill, or a slow return after launch. Never infer a completed ride from docking alone.
- Use startDay for the full playable configuration. The staff role drives both positions and is the basis of Guest view. Use places[rank] and ranks[seat] for each load. The visible queue has 46 slots per side, with additional parties in an overflow buffer. A renderer instance must be reserved for every visible guest.
- Run npm test and node soak.mjs 2 4. Both the program tests and soak accept SEED for replay. Run AUTO=1 node soak.mjs 2 4 to exercise the automatic version of the scripted booth operator. Inspect the booth, PLC, attendant and Guest view with debug and high quality after rendering changes. Check both monitor options. Build the single-file distribution after changes.
- **Lamps** come from `lampState(s,key)` in console.js: 'flash' when the PLC would accept the press, 'on' while the function runs, 'off' otherwise. AUTO darkens FILL and BOOST. An E-stop darkens everything but the reset. desk.js only renders the result.
- **PLC status** (`stationStatus`) may use sensed signals only: phase, gate switches, magnet, CLSD and LOCK per seat and the ALL CLEAR input. Never add guest or crew states (boarding, checking, loading) to anything the PLC or HMI shows.
- **Rider incidents** live in riders.js. `planIssues` runs once seats are allocated. `atSeat` is called from the crew check and can hold it or stop it with a RELEASE signal. `updateRiders` runs every step after the plant. Booth and platform communicate only by hand signal (`crewSignal`: 'release' or 'stop'). There is no radio. `s.feed` entries carry `heard`. The booth sees only entries without it. `issueRate` defaults to 0 so the scripted tests stay deterministic. main.js and soak.mjs (`ISSUES`) set it. The attendant's keys are I (talk), R (RELEASE) and X (STOP).
- **People**: people.js wraps the generated people/data.js (a base64 mesh pack plus one WebP atlas per body). `Person` has a 19-bone skeleton, `setVariant` for a new ticket in the same seat, `hold(kind)` for a prop in the right hand, and `pose()` with FK angles or two-bone IK targets. `walkPose`, `standPose` and `crewPose` cover the crowd and crew. `poseRider` in world.js blends seated and standing poses in seat space. `lookFor(id,p)` keeps the same body from the queue to the seat; guests over 93 kg or flagged oversize get a large build.
- **Regenerating people/**: `npm pack ara3d-data@1.3.1`, extract it into its own folder (data only, CC0), then `python3 -I tools/people.py <extracted>/package/assets`. Needs numpy, scipy and Pillow and takes about two minutes. Don't run any code from that package. In targets.pack, both the vertex indices and the xyz offsets are delta-encoded (cumulative sums). Without that decoding, every body comes out the same shape. `ONLY=0,3` rebuilds just those variants, but it overwrites people.json and data.js with only those, so finish with a full build.
- Inherited history below is retained for context. These instructions supersede earlier requests about omitted posts, guards and the layout.

## What this is

A three.js single-page simulator of Dorney Park's Dominator, an S&S twin tower. T1 is a Space Shot (red, launches up) and T2 is a Turbo Drop (green, slow lift then drop). You can work either tower as the booth **operator** or the platform **load attendant**. A third role, **staff**, lets the AI run both jobs while you watch.

## Where things live

- In a GitHub clone, the repo root is this folder. `dist/Dominator.html` is committed so the game can be played without building. `node_modules/` and `preview.html` are ignored; run `npm ci` then `npm run build`.
- On the original machine, the paths below apply. `outputs/Dominator/` is this folder.
- `outputs/Dominator.html` is the shipped single-file build, a copy of `dist/Dominator.html`.
- `outputs/Dominator - Source.zip` is the shipped source. Rebuild it from the file list below whenever source changes.
- `work/before-plc/` and `work/before-realism/` (under `make/`) are backups from before the last two big rounds. Don't edit them.

## Commands

Run all of these from `outputs/Dominator/`.

```bash
node build.cjs          # esbuild bundle -> dist/Dominator.html and identical preview.html
npm test                # verify.mjs and program-tests.mjs
node soak.mjs 2 4       # scripted operator, faults at 2x rate, 4 sim-hours per tower; prints STUCK on a stall
node serve.cjs          # static server on :8765
```

Open `http://localhost:8765/?debug&quality=high` to get `window.__dom` with these fields:

- `view`
- `states` (both sims)
- `sim` (the active shift)
- `look` (setter for camera angles)
- `foot` (`foot.get()` returns `{x,z,yaw,pitch,zoom}` and you can assign to it)
- `draw`

In the GitHub repository, commit the generated dist/Dominator.html with the source and tests. On the original local machine only, copy dist/Dominator.html to ../Dominator.html and archive all tracked source and license files, including day.js, trace.js, program-tests.mjs and REALISM.md.

## Architecture

**Simulation (no DOM, testable in Node):**

- `sim.js`: `Simulator`, the ride physics and phase machine. It runs a fixed 240 Hz step (`dt=1/240`).
  - Phases: idle, weighing, weighed, charging, fillhold, armed, delay, flight, bounce, lift, summit, lower, abort, recall, checking.
  - `tick(delta, pressed)` banks time into fixed steps.
- `shift.js`: `Shift extends Simulator`. It handles roles (`runningDesk = role!=='attendant'`, `aiDesk = role!=='operator'`), guests, the AI crew and the AI operator. `loadingOpen` gates boarding.
- `console.js`: the PLC logic.
  - `inhibit(s,k)` returns `''` or interlock text.
  - `request(s,k)` executes panel commands.
  - `touchKey(s,k)` handles terminal softkeys.
  - `inputs(s)` and `outputs(s)` list the I/O.
  - Restraint helpers: `allClosed`, `allLocked`, `allProven`, `provenCount`.
  - `stationStatus`, `hint`, and `radio(s,from,text)`, which now only logs Maint phone messages.
- `faults.js`: the fault catalog and plant model.
  - Each catalog entry has: code, text, latch, key, inhibit list.
  - Functions: `raise`, `settle`, `faultReset`, `maintReset`, `faultEvent` (hooks: locked, released, charging, …), `faultTick` (compressors, wind, gate re-latch, platform E-stop, relay) and the technician state machine (enroute, then waiting, then working).
  - `faultRate` is 0 by default. main.js sets it to .12 or 1 for random faults, or calls scenario for a named fault.
- `boarding.js`, `inspection.js`, `queue.js`: guest boarding plans, the crew inspection route and queue paths.

**Rendering and UI:**

- `world.js`: scene, towers, cars, station, attendant pedestal, and the posing of riders, queue, crew and walk-offs.
- `riders.js`: guest incidents, the platform feed and hand signals. `people.js` and `people/`: generated MakeHuman people. `tools/people.py`: the offline converter.
- `desk.js`:
  - `createDesk`: the booth console, using the StratosFear Screamer reference.
  - `attendantPanel` and `operator800T` build the original platform pedestal.
- `booth.js` defines the twelve main controls and their 800T models, including the pierced guards and plungers. See REALISM.md for the model assumptions.
- `terminal.js`: the 320 × 240 color PanelView 600 simulation, shared by the 3D panel, side view and enlarged HMI. Use panel-font.js for raster lettering. All softkeys occupy whole 20 × 30 pixel cells. MAIN and SEATS turn a seat green only when proxOK and pawlOK are both true. Crew inspection flags are separate. verify.mjs probes the rendered colors and touch alignment.
- `site.js`: booth building with raked glass, canopies, scenery.
- `platform.js`, `look.js`, `foliage.js`, `walk.js` (first-person movement and key map), `drag.js`.
- `main.js`: app shell, HUD, sounds, keyboard, the maintenance phone UI.
- `page.html`: markup, CSS and the in-game guide. `build.cjs` inlines everything into it.

## Earlier Claude Code changes (historical)

1. **Realism pass and PLC rewrite** (earlier rounds, shipped). Free operation (any control at any time; the PLC acts or shows the interlock), random faults and a technician, a working MAINT mode with jogs, test cycles and a keyed reset, a Turbo Drop panel (TURBO TANK, fill at the station, auto-drop after the top-brake recharge), the GUIDE switch removed, an animated hinged WEIGH and VENT guard, and raked booth glass.
2. **Latest round**, requested by the user:
   - **Crew fully independent, no radio.** Crew radio UI and keys C/G/U removed. The crew:
     - opens and re-latches the gate: `faultTick` sets `s.gateCheck` and settles a gate fault after 5–10 s;
     - boards and checks;
     - presses ALL CLEAR (PLC input I:1/12);
     - unloads.

     The only phone left is the booth's **maintenance phone**: `Shift.callMaint()`, the T key, and the "Call maintenance" buttons (`[data-maint]` in page.html).
   - **Release semantics** (`console.js request('bars')`):
     - After a ride: the crew unloads.
     - Before a ride: the riders stay seated (`s.reseat`) and the crew rechecks after relock.
     - If `rideDown(s)` (tech needs an empty car, or wind, valve or brake is active): `s.unloadRequested`, and the crew unloads.
   - **Tech needs an empty car**: `techNeedsEmpty(s)` closes loading, the crew unloads the current group, and the tech waits for MAINT. If the car is still lifted, the tech says once to bring it down.
   - **Restraints are mechanical ratchets, no PSI.** `lockPsi`, `lockLow` and the lockPress fault were removed. Each seat has two switches:
     - **CLSD** (min closed): fault `prox`, codes 201–212. Cause `harness` (the crew pushes the bar down on their check) or `sensor` (tech, empty car, 1 test cycle).
     - **LOCK** (pawl engaged): new fault `pawl`, codes 251–262. Cause `sticky` (cleared by release and relock) or `switch` (tech, empty car, 1 test cycle).
     - Both faults are raised only by `faultEvent('locked')`.
   - **SEATS page** shows only CLSD and LOCK per seat, the release solenoid and the totals. It no longer shows crew checks or harness position, because the PLC can't see them.
   - **Attendant pedestal** rebuilt with 800T parts: MAGNET 2-position selector, green illuminated ALL CLEAR pushbutton (blinks when the crew is ready to signal), amber GATE LOCK pilot.
   - **Guarded WEIGH press fix.** The first press only lifts the cover and sets `lastCommand='lift-weigh'`. The button under a closed cover never animates (`desk.js update`, `guarded` check).
   - **Weigh "posts" renamed.** Output O:2/01 is WEIGH LIFT, and all text says the car is lifted slightly to be weighed.
   - **Bug fixes found by soak:**
     - An empty test cycle could raise a "rider shifted" weigh fault; it is now always `cell` when `count===0`.
     - The soak bot's K2 relay handling was fixed.
     - Dead `holdLoad` state removed.
   - The Turbo Drop refill test was made exact. It now hooks `s.mode('bounce')` instead of 0.1 s sampling, which had been flaky.

## Evidence and assumptions

See [REALISM.md](REALISM.md) for references and limitations. No Dorney-specific operating documentation has been verified.

## Conventions

- Match the existing terse style: two-space or one-space indent as in the file, no semicolons at line ends in most modules, short helpers. No linter.
- Sim logic must stay DOM-free so `verify.mjs` and `soak.mjs` can run in Node.
- Every new fault needs four things:
  - a catalog entry;
  - a `repairs` entry if a tech fixes it;
  - an `advice` line;
  - a verify test that forces it with `raise(s,id,{…})`.
- After any sim change, run `verify.mjs` and at least one `soak.mjs 2 4`. Soak found the last two real bugs.
- UI changes: check them in the browser at `?debug&quality=high` (the attendant pedestal, the booth desk, the PLC pages) and include screenshots.
