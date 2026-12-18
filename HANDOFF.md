# Handoff: Dominator ride-operator simulator

Read this before editing. README.md is the player guide. REALISM.md records the reference sources, remaining uncertainties and what changed against the realism roadmap.

## Latest session: Claude Code, December 2026 (read this first)

Codex's last session (lamps, rider incidents, MakeHuman people) ran out of usage before it reached GitHub. Claude rebuilt that work on top of `codex/dominator-realism` (2afd9ae) and merged everything to `main`. The user's request, in their words: buttons flash when an action is available and stay solid while it happens; people that look much more realistic (third-party models allowed); realistic rider problems such as oversized guests whose restraints won't close, loose articles and rude guests; the full passenger experience as realistic as possible for operators; and the PLC showing only what a real PLC would show.

### Standing rules from the user (do not regress)

- The load attendant is independent. They run the gates, boarding, checks, ALL CLEAR and unloading. The operator never radios them and never tells them to load (Six Flags practice).
- The booth and platform communicate by hand signal only (see below). There is no radio for normal operation. The only phone is the maintenance phone.
- The PLC and HMI show sensed signals only. Never show crew or guest states (loading, boarding, checking, crew check) on the HMI.
- Restraints are mechanical ratchets with CLSD and LOCK switches per seat. There is no lock pressure (PSI).
- The WEIGH cover opens first. The button is pressed only once it is open.
- Turbo Drop has a turbo tank, not a shot tank.
- Skip the pegs.
- "Make no mistakes": check claims against the code and the sources before writing them in docs or UI.

### What changed

1. **Lamps** (console.js `lampState(s,key)`, rendered in desk.js). The function returns 'flash' when the PLC would accept the press, 'on' while the function runs and 'off' otherwise.
   - Running: WEIGH while weighing; FILL while charging, or at the summit before the Turbo Drop refill; BOOST through delay, lift, summit, flight and bounce; DOWN while slowing down or in abort, lower or settle; reset for 0.8 s after use.
   - AUTO darkens FILL and BOOST. An E-stop darkens everything except the reset, which flashes while a stop or fault is pending.
   - The attendant's ALL CLEAR is steady once pressed and flashes while the crew is ready to signal.
2. **PLC status** (`stationStatus`). It uses only sensed signals: phase names, CAR NOT HOME, MAINT, gate open, RESTRAINTS OPEN, CYCLE COMPLETE, INTERRUPTED, RESTRAINT NOT PROVEN, GATE NOT LOCKED, ALL CLEAR and WAIT ALL CLEAR. The old inhibit text 'LOAD IN PROGRESS' is now 'GATE NOT LOCKED'.
3. **Rider incidents** (riders.js, new). Tests run with `issueRate` 0 by default. main.js sets it from the new "Rider issues" menu (Normal, Frequent, Off, or forced practice), and soak.mjs sets it from `ISSUES`.
   - `planIssues`, once seats are allocated:
     - **fit:** oversize guest, `b.fitStop` 0.80–0.86, or 0.93 when marginal. The ratchet stops short and LOCK never proves. A marginal fit clicks on the attendant's second push.
     - **item:** a loose article. The guest may refuse, and may leave rather than give it up.
     - **scared:** the guest walks off before the lock, or asks to get off at the check.
     - **late:** a phone, belt or hat after ALL CLEAR, during weighing through armed.
     - **sick:** slows the unload.
     - **rude:** a remark.
   - `atSeat` hooks the crew's check in shift.js and returns hold seconds, or -1 to stop the check and signal RELEASE.
   - `updateRiders` runs after the plant every step. If the booth ignores a STOP, the attendant presses the platform E-stop: 0.7 s after the signal if the car is armed, otherwise 5.5 s.
   - `removeRider` takes the guest out of the load, and they walk off through the exit (`s.walkoffs`).
   - **Hand signals** (`s.crewSignal`): 'release' is arms crossed, then swept out palms down. 'stop' is both arms crossed overhead. The attendant turns to face the booth window to signal.
   - The AI desk answers both signals. A cancelled cycle drops the ALL CLEAR latch.
   - `s.feed` entries carry `heard`. The operator's feed shows only entries without it, meaning what the booth can see. The attendant and staff see everything.
   - Attendant keys: I talks to the guest, R signals RELEASE, X signals STOP. Buttons appear from `guestPrompt`.
4. **People** (people.js, people/data.js and tools/people.py, all new).
   - **Source:** MakeHuman CC0 assets, read from the packed files in the npm package `ara3d-data@1.3.1` (CC0 1.0). Only the data files were read; none of the package's code was run, and don't run it.
   - **Converter:** applies MakeHuman macro targets, fits the body, hair, eye and brow proxies, and folds the skeleton to 19 bones. It bakes clothing into the body texture, with recolouring, sleeve and shorts cuts and a fill for gaps at the waist. It writes one 2048×1024 WebP atlas per body and quantized geometry into people/data.js (about 6.5 MB). The intermediate people.bin and *.webp files are gitignored.
   - **Decoding gotcha:** in targets.pack, both the vertex indices and the xyz offsets are delta-encoded, so decode them with cumulative sums. Without that, every body comes out the same shape.
   - **Heights** are compressed to about 1.50–1.90 m. `girth` adds normal inflation for the large builds.
   - **Bodies:** 17 in total. 0–11 are guests, 12–13 are large guests, 14–15 are crew in navy polos, and 16 is maintenance in orange.
   - **Regenerate:** `python3 -I tools/people.py <extracted ara3d-data>/package/assets`. It needs numpy, scipy and Pillow and takes about two minutes. `ONLY=…` overwrites the outputs with a subset, so always finish with a full build.
   - **Runtime (`Person`):**
     - `setVariant` swaps the body in place, for a new ticket in the same seat.
     - `hold(kind)` puts a prop in the right hand: phone, bottle, hat, bag and so on.
     - `pose()` takes FK angles or two-bone IK targets in character space (feet at y=0, facing +Z). `rest[i]` is a Vector3: use `.y`, never `[1]`. That indexing produced NaN limbs once.
     - Helpers: `walkPose`, `standPose`, `crewPose` (walk, reach, bar and belt pulls, ALL CLEAR wave, signals) and `lookFor(id,p)`, which uses a large build for guests of 93 kg or more or flagged oversize, so the same body appears from the queue to the seat.
   - **world.js:**
     - `crowd()` pools Persons per variant for the queue and passers-by. Ground level outside the platform is y = -0.235.
     - `poseRider` blends seated and standing in seat space. The Person root is at (0, -0.062·walk, 0.29), with the hip joints at seat-space y 0.946, z 0.31.
     - `attendant()` now wraps a Person for the platform crew, the booth operators and the tech.
     - Walk-offs use `stations[k].walkers` under the tower base.
     - The old primitive people (makeGuest, dress, poseLimbs, palette) were removed.
   - `view.stations` is exposed for debugging.
5. **Fixes:**
   - Hints were missing for the lower, settle, fillhold, vent and jog phases. This crashed the HUD after DOWN cancelled a cycle.
   - The tech no longer re-repairs a valve that is already repaired and waiting on its test. They now give advice instead.
   - The soak bot releases the bars for the valve test.
   - The desk work-light slab that blocked the view up the tower through the raked booth glass was removed. The light source stays.

### Verified

- `npm test` passes.
- `node soak.mjs 2 4` passes on both towers.
- `SEED=7` and `SEED=8` with `ISSUES=3 node soak.mjs 1 2` pass.
- `AUTO=1` with seeds 11–13 and 2274221666 passes. 2274221666 was the seed of the valve livelock fixed above.
- Headless screenshots were checked: queue, boarding, seated riders, STOP and RELEASE signals, and the booth view up the tower.

### Open items and ideas

- Frame rate with about 140 skinned people has not been measured on a real GPU, only in software rendering. If it's slow, skip posing for distant crowd members, or fall back to fewer passers-by.
- Hands use the open MakeHuman rest pose. There are no finger curls on the harness grips.
- The phone, hat and item props are simple boxes and cylinders.
- Socks render pale lavender from the shoe proxies.
- A small blue fleck sometimes shows at a collar.
- The incident frequencies, dialogue and both hand signals are game choices. Dorney's actual crew signals were not found.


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
