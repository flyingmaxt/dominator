# Handoff: Dominator ride-operator simulator

Updated 2026-12-17 by Claude Code (Opus 5.5). Read this before editing. README.md is the player-facing guide. This file is for the next agent.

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
node verify.mjs         # full test suite (npm test); about 2 minutes; exits non-zero on failure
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

After editing, ship like this:

```bash
node build.cjs && node verify.mjs && cp dist/Dominator.html ../Dominator.html
cd .. && rm "Dominator - Source.zip" && zip -q "Dominator - Source.zip" Dominator/{boarding,console,desk,drag,faults,inspection,main,platform,queue,shift,sim,site,terminal,walk,world,look,foliage}.js Dominator/{ESBUILD-LICENSE.md,README.md,HANDOFF.md,AGENTS.md,THREE-LICENSE.txt,verify.mjs,soak.mjs,build.cjs,serve.cjs,page.html,package-lock.json,package.json}
```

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
  - `faultRate` is 0 by default. main.js sets it to 1 when "Random faults" is ticked.
- `boarding.js`, `inspection.js`, `queue.js`: guest boarding plans, the crew inspection route and queue paths.

**Rendering and UI:**

- `world.js`: scene, towers, cars, station, attendant pedestal.
- `desk.js`:
  - `createDesk`: the booth console, using the Maliboomer panel layout.
  - `operator800T`: shared Allen-Bradley 800T-style 30 mm operator builder.
  - `attendantPanel`: the platform pedestal, which uses the same 800T parts.
- `terminal.js`: the PanelView-style monochrome PLC screen. Pages: MAIN, ALARM, SEATS, AIR, I/O, MAINT.
- `site.js`: booth building with raked glass, canopies, scenery.
- `platform.js`, `look.js`, `foliage.js`, `walk.js` (first-person movement and key map), `drag.js`.
- `main.js`: app shell, HUD, sounds, keyboard, the maintenance phone UI.
- `page.html`: markup, CSS and the in-game guide. `build.cjs` inlines everything into it.

## This session (Dec 2026), in order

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

## Facts, sources and what's unverified

**Confirmed:**

- [S&S Service Bulletin 200117 (2018), via ADIPS bulletin 449](https://adips.co.uk/technical-bulletins-library-dir/449-SS-Worldwide-restraint-upgrade.pdf). It covers S&S DS/SS/TD/TSC towers, serials 007–200, built 1996–2004. Dominator opened in 1999, so it is in range.
  - The towers originally had a single hydraulic shoulder restraint plus a fixed belt.
  - The bulletin mandates one of three upgrades: new seats with a redundant mechanical "bumpy rod" system, a dual mechanical bumpy-rod restraint (which can measure the minimum closed position of the pawl), or an added lap belt.
  - The user says Dorney's are ratcheting, which is consistent with the mechanical options. That is why there is no PSI.
- [Parkvault freefall series, part 8](https://parkvault.net/2020/11/01/ss-space-shot-prototypes-part-8-of-our-freefall-series/) and the Wikipedia Space Shot article: the car is lifted slightly off the ground and weighed before the launch.
- [Maliboomer panel photo (Theme Park Review)](https://themeparkreview.com/forum/topic/36235-the-control-panel-enthusiast-thread/) is the only console layout reference.

**Unverified (game assumptions; say so if asked):**

- **Pegs or posts that push the gondola up to weigh it.** The user believes the real ride has them. No source found shows the mechanism. They were deliberately NOT modelled; the car just rises 0.66 m (`height` .66 in weighing). On 2026-12-17 the user decided to skip the pegs. Do not add them unless the user asks again.
- Four load cells and their behaviour; which restraint upgrade Dorney installed; whether both switches exist on Dorney's seats; the PLC screen design (original, PanelView-inspired); fault types and rates; pressures and timings; the maintenance procedure.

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

## Possible next steps

- Model the crew pushing down a `prox:harness` bar visibly in the 3D scene. Today it settles silently during the check.
- The attendant role could get the same random platform faults (gate re-latch by hand, pushing down a bar).
- `stationStatus` and `hint` strings in console.js are the main player guidance. Keep them in step with any procedure change.
