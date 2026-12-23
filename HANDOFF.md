# Handoff: Dominator ride-operator simulator

Read this before editing. README.md is the player guide. REALISM.md records the reference sources, remaining uncertainties and what changed against the realism roadmap.

## Latest session — Hydra the Revenge, the fifth ride

From the player: build Hydra to Iron Menace's standard or better, from their panel photograph, station and train photographs and front-row video; track, terrain and heights exact; the floor's mechanism exact; magnet gates, not air; the booth small with one pane; three enables (the front one optional); small panels at the lift, both brakes and the transfer track; real sounds. VR is not wanted for it now. Published figures, measurements and every assumption are in REALISM.md.

- **`rides/hydra/`.** DOM-free: `survey.js` (laser scan, map plan), `course.js` (the spline), `track.js` (marks, zones, blocks, brakes, tires, sensors, speeds), `equipment.js` (transfer track, field panels), `sim.js` with its mixins (`platform`, `guests`, `release`, `faults`, `upkeep`, `lockout`, `power`, `duty`, `openclose`, `walk`, `evac`), `footway.js` (decks, stairs, panel places), `stairs.js`, `queue.js`, `day.js`, `shift.js`, `ride.js`. In 3D: `station.js`, `floor.js`, `booth.js`, `boxes.js` (enable boxes), `fieldpanels.js`, `trackwork.js`, `supports.js`, `steel.js`, `grounds.js`, `train.js`, `seat.js`, `fit.js`, `cast.js`, `panel.js`, `hmi.js`, `view.js`; `desk.js` has the panel's controls, `job.js` the checklists, `sound.js` the sounds, `main.js` and `page.html` the page.
- **The mixins share one prototype**: a method name used in two of them silently wins over the other. Look before adding one.
- **Frame.** x along the station the way the train leaves, z to a rider's right (exit side), y up from the ground under the station; x=0 under the middle of the roof. `frame(s)` in `course.js` gives place, direction and up along the closed circuit.
- **Shared with Iron Menace:** `engine/stage.js`, `cast.js`, `shapes.js`, `seatfit.js`, `screen.js`, `ab800t.js`, and `rides/iron-menace/boothdesk.js` (the counter with phone, microphone, clipboard and monitor), `hardware.js`, `cabinets.js`, `enclosure.js`, `lockgear.js`, `evacgear.js` and `panel.js`. A change there has to be looked at on both rides.
- **Keys.** 8, 9 and 0 belong to `engine/screen.js`, so the PanelView's eighth screen, DAILY TESTS, is by touch only.
- **Fixed on both rides:** the two-hand dispatch compared sums of time steps and could miss its moment at exactly 60 pictures a second; the load attendant held and released the gates several times for one load when seats were already spoken for.
- **Tests:** `hydra-tests.mjs`, `hydra-crew-tests.mjs` (`evac`, `day` or `walk` as an argument runs one part). `?debug` puts `sim`, `view`, `startShift` on `window.__hy`.

## Earlier session — Iron Menace: smooth in the headset

From the player: VR works in their Reverb G2 but is choppy. VR is not a priority for them; do not spend much on it. Measured with drawing stubbed out in headless Chromium: script time for a headset frame in the booth 45 ms to 17 ms (platform 22 to 13), the average with its outliers 400 ms to 19 ms, draw calls 1,690 to 853. Not yet measured on the real headset.

- **The worst of it** was the operator's screen: 1280 by 720 points drawn and sent to the graphics card about every second frame, because some number in `hmiStamp` had moved. `panel.update(s,ui,every,may)` now does that five times a second (three in a headset, and only while it is looked at), at once when somebody works it. The flat game gains from this too.
- **`engine/onepass.js`** (new) draws both eyes in one pass: every draw is two instances, the vertex shader's end moves each to its eye's half, `gl_ClipDistance` cuts at the middle. It extends the shaders on their way to WebGL while a headset is in use (`start`, `stop`) and only for targets marked `isXRRenderTarget`; three.js is unchanged. Without `WEBGL_clip_cull_distance` the old way, once per eye, is used. `single` draws the camera monitor with the same shaders, so that no material has to change programs. `cheaper` leaves out lamps that do not reach a surface and the finest stains.
- **`engine/still.js`** (new) works out only the places of what moved (`refresh`, once per picture, in the flat game as well; `scene.matrixWorldAutoUpdate` is off). A new `renderer.render(scene, …)` elsewhere needs a `refresh(scene)` first if something was moved for it. `untangle` gives instanced meshes a twin of a material they share with single ones, because three.js otherwise looks up the other program at every change.
- **`engine/lod.js` `smallest`**: in a headset, what covers less than a few points is not drawn, and things under 10 cm cast no shadow. People move in every second picture, farther ones in every third or fifth (`due` in `cast.js`).
- **`engine/headset.js`**: the picture starts at 3.6 million points an eye instead of the headset's own size, and is remembered for the next visit (`dominator-vr-points`). The governor has two dials, `size` for the graphics card and `level` for the processor, and picks by measured times. The headset's rate comes from its first 27 pictures, left dark, where the browser does not say. `report()` is shown in Settings under **Headset picture** after a visit; ask the player for that line before tuning further.

## Earlier session — Iron Menace: the station a story up, a light switch in the booth

This supersedes the sections below wherever they give a height. From the player: the station and the maintenance track looked too low; the booth had far too much light (its reflections are fine and stay), so one normal overhead light and a switch by the door.

- **Height.** `P` in `track.js` is 4.8006 m: 27 risers of 7 in, counted in f60X7NhdKTY (REALISM.md). Everything that stands on the platform or beside the track hangs off `P`; nothing may assume 2.2 any more. `bayFloor` is 1.67 m below it, `channel` the bottom of the trough under the station's track.
- **Track.** The crest stays where it was (`holdStartX`), `liftA` is solved for it (43.2 degrees), `brakeY` goes up with the station. In `course.js`, `reach` keeps the published length, a bump of 1.35 m moves the stretch past the bay's roof outward and `turn` takes the twist out that this adds (without it the rails reach the brakes 3.7 degrees out of level). Change one and solve the other two again. `supports.js` moved with the track. A test keeps the train clear of the bay's roof.
- **Stairs.** `stairs.js` (new, DOM-free) has every flight and landing: the queue's, the way out, the bay's outside steps; `onStairs` gives the height underfoot. `view.js` draws them with `flight()`, `platform.js`, `queue.js` and `walk.js` route over them. The lift's own steps are in `footway.js`, for any angle.
- **Below the deck.** The slab is a slab now, on steel posts and joists, with the electrical room's block walls at grade under the booth. `bay.js` has two floors: the work floor beside the storage track and an outer one at deck height. The transfer runway stands on braced posts.
- **Booth light.** `s.boothLight`; `boothLight` in `view.js` is the fixture, the switch and `shady`, the booth's own copies of its materials: the sky's light is global in three.js, so an `aoMap` of one black pixel lets `aoMapIntensity` hold most of it back in there, more at night. `panel.js` lists its own sheet metal in `own` and lifts that for its studio picture. Click the switch from anywhere in the booth, or **F** beside it (`byLight` in `main.js`); at the desk F stays what it was.
- **VR start.** The player's Edge said "This page isn't responding". three.js asks the browser for an XR compatible context only once the session runs; if that changes graphics cards, everything is lost while the headset waits (its issue 30505). `ready()` in `engine/headset.js` now asks before the shaders are made, waits for the context to come back and has the ride make its environment map again (`restored`); after such a change the next visit starts on the right card (`localStorage` `dominator-vr-card`, or `?vr` in the address). `plainly` keeps three.js on the plain XRWebGLLayer; without tracking the headset gets a dark picture instead of none (`blank`). Tried only with the simulated headset. The Oasis report 107 (same headset, browsers' own test page fails too) is a different cause that nothing here can fix.
- **Checks.** All test files, an hour's soak with four and two attendants, both evacuations, and the simulated headset.

## Earlier session — Iron Menace: a VR headset, the load side's corners

From the player: the same game in their HP Reverb G2 (Windows, SteamVR, the Oasis driver), the headset only for looking and the keyboard for everything, nothing rebuilt; a photograph of the front corner of the load side; the check screen's seats go blank when dispatch is pressed.

- **`engine/headset.js`** (new) is the whole WebXR part and knows nothing of a ride: the session, the head on top of whatever camera the ride has set (`begin(frame)`, `follow(cam,q)`), setting straight ahead (`recentre`), the card and the mark in the view (`card.write(rows)`, `aim`), and a governor that cuts the picture back when frames are late (`level`, `requestViewportScale`). `headsetContext` makes the WebGL context, because three.js only smooths edges in a headset if it believes the canvas was asked for that.
- **`view.js`** calls it in `draw`: no EffectComposer in a headset, the scene is rendered directly (the sky includes the tone mapping for that, `engine/look.js`). Three headset frames share the slow jobs (`vr.turn`): shadows and people far away, the monitors, the page. `face()` turns the body once by whole steps instead of moving the view.
- **`main.js`**: `enterVR`, the keys in the capture phase (Enter works `touch(0,0)`, the same path as a click; arrows, Home, End, 8), `vrCard()` writes the title, hint, menus and lists from the page on the card. While a session runs, frames come from the headset, not from `requestAnimationFrame`.
- **Not tried on a real headset.** It was tested with a simulated WebXR device in Chromium with a software renderer: both eyes, late put-on, lost tracking, every kind of control, leaving. With the Oasis driver and a Reverb G2 there is an open report that Chrome and Edge never get past their loading card, with any page ([issue 107](https://github.com/mbucchia/Oasis-Driver-for-Windows-Mixed-Reality/issues/107)); the help dialog says how to tell, and comes up by itself when no frame has arrived after 15 seconds.
- **Load side corners.** A camera fitted to the player's photograph (gate 1's posts, the front gate's drum, the wall's end and the window's even panes; residual about 2 px) gives the window (`station.window`, 1.46 by 1.52 m, sill 1.25 m), the panel's place under its track-side end (`panels.*.at`, `y` 1 m), the end of the wall (`loadWall`), the yellow line in the queue (`waitZ`), the red line and the mat. The row 1 queue's fence runs straight back; behind it is the attendant's alcove. The player says the rear corner is the same; its window matches in their photograph of the brake-run face. How deep the alcoves are is an estimate.
- **Check screen.** `drawCheck` shows no seat green from the moment the dispatch sequence starts.
- **Fixed on the way.** At the lockout holder **F** did nothing: its spot was outside `inBooth`. An attendant who meets a guest head-on now backs up until they are past (`letsBy`, `makeRoom`).

## Earlier session — Iron Menace: the station measured in the walk-round video, cycled restraints

This supersedes the sections below wherever they differ, above all every x and z of the station, the train and the track beside it. From the player: the gates and the train belong further back, above all on the load side (with `f60X7NhdKTY` in 1440p); the metal contacts in the platform's edges feed the train the current that opens its restraints, so the cars stand over them; the booth's lights beside the door are part of the glass round the corners, and the door is as high as it; every restraint has to be cycled before it verifies.

- **What was wrong.** The rows were 2.55 m apart. Six stills of the video, fitted together on the train's own parts with the seats 0.62 m apart, say 1.82 m (`CAR` in `track.js`), and the contact plates stand at the same spacing. The whole station follows from that: `front` 4.3, `rear` −3.35, the yellow line and the front gate at `line` 3.72 and `gateX` 3.27, every air gate right beside its own row (`gate`, `aisle`, `beforeRow`), the front row's gate about 2 m clear of the front wall.
- **The track beside it.** The train's middle stays at x 0, so the course, supports, scenery, brake run and lift moved 1.6 m toward the lift (`mapX` in `course.js`), the sensors, tires, clamps and marks with them (`track.js`, `trackwork.js`). `RAIL` is 0.465 m under the platform; the cars' floor stays 0.55 m over the rails (`floorLocal`).
- **Contact plates.** `station.contact(r)` and `contactZ`; drawn in `view.js`. A test holds the cars and gates to them.
- **Roof.** The beam over the lift opening is 3.3 m up and the one over the brake-run opening 2.85 m (`building.head`, `headR`); lamps, fans and signs hang from there.
- **Booth.** It stands further out (`booth` in `view.js`, z 4.15 to 5.95). On the station side the glass runs round both corners up to the door's frame; the door and its frame reach the top of the glass (`winTop`). The height of the glass is the player's, though the video would put it higher.
- **On foot.** All areas in `walk.js` are new. Between two rows there is one 0.6 m aisle: seat spots stand on either side of its middle. `makeRoom` has an attendant step aside for a guest who comes close, and `guestPace` slows the guest.
- **Cycling.** A seat carries `cycled`; `proven(x)` (`guests.js`) is past minimum verify and cycled. An attendant opens every empty seat of theirs after the unlock (`shutSeats`, `nextShut`, action `'open'` in `platform.js`), pushes it down and belts it at the check. The HMI counts RESTRAINTS VERIFIED n / 21 and names seats NOT CYCLED. Opening and closing the ride and evacuations keep to it as well.
- **Checks.** `iron-menace-tests.mjs`, `iron-menace-crew-tests.mjs` and `iron-menace-day-tests.mjs` cover all of it; renders from the video's own fitted cameras were compared with six of its frames.

## Earlier session — Iron Menace: the front of the station, the booth and the way out

This supersedes the sections below wherever they differ. From the player, with pictures: gate 1 stands clear of the front wall; the exit wall is the maintenance bay's own; a fence from the booth's back corner comes in to the exit gates; the booth is glass all round.

- **Measured from the player's still** (camera fitted to the rails, gate posts and corrals; `platform.js` has the numbers). The train, gates and corrals were already in the right relation to the front gate's posts (`station.gateX` 3.87). The front wall, the booth and everything in it, the electrical room below and the exit steps stood too close and moved 0.65 m toward the lift (`station.front` 4.45, `booth` in `view.js`).
- **The way out.** There is no inner green wall and no passage any more. `station.exitGates` holds two gates in the fence at `fenceZ`; `exitRoute(x)` takes the nearer one, goes along the bay's wall, round the corner where the fence comes in (`station.jog`), behind the booth and down (`stairs.exit`). `walk.js` has the same areas for people on foot.
- **Booth.** `booth.door` is its opening. Glass over a sill on all four sides: a narrow light by the red column and a strip on the door's other side; the lift side and the back are one pane each and meet edge to edge. The battery charger (`charger` in `evac.js`) and the lockout holder (`points` in `lockout.js`) hang on the lower walls.
- **Exit wall.** `view.js` dresses it from the still and the player's pictures: braces, the valve pipe, shelves, DANGER cabinet, trash can, crate, hose. The rear unload panel is between the last cubby and the opening.

## Earlier session — Iron Menace: locking out

- **What the player asked for.** The rotary switch from their photo on the right side of the panel's enclosure, above the wood desk; the hasp and Master Lock 410 padlocks on a holder on the booth's right wall, open with their keys in them; the same in the electrical room. Switch OFF, hasp on, padlock closed, key out, only then into the restricted area.
- **Files.** `lockout.js` (DOM-free, mixed into the ride) has the places (`points`; `turn` mounts a switch square to its panel, `face` is only which way the person looks), the steps and the rules; `lockgear.js` draws the switches, hasps, padlocks and holders and picks them; `job.js` offers the next step (`locking()`, **F**), `main.js` handles clicks (`lockGo`) and turns the eyes there (`view.face`). `power.js` must not import `lockout.js`: it would be a cycle at load time.
- **State.** `s.lockout.booth` and `s.lockout.room`: `on`, `hasp`, `locks` (`{who,key}`, `key` true while it is still in the lock) and `hands` (what somebody carries). `who` is `'op'`, `'maintenance'` or a crew number. `lockNext(at,who,on)` gives the next step, `lockDo(at,step,who)` does it or says why not, `lockedOut(who,at)` is a closed lock with its key out, `mayEnter(who)` decides about the restricted area in `walk.js`.
- **The control system** senses only the switches (`lockedOff`): OFF halts like an E-stop, latches and blocks reset, start and every drive (`stopBlock`). It never mentions hasps, locks or keys.
- **The crew.** The simulated operator locks out in an evacuation (`ai.lockGoal`), each exit attendant hangs a lock of their own (`crewLock` in `evac.js`), and maintenance locks out in the electrical room (`roomWork`, `techWant`) for repairs in the places in `outside`, overnight and in evacuations. `f.wentOut` marks a repair whose lockout is done; it is finished only once their lock is off again. The old lock on the main disconnect (`supply.lock`) and the lock and tag of the evacuation gear are gone.
- **Checks.** `iron-menace-day-tests.mjs` has the steps, the refusals, somebody else's lock and maintenance's lockouts.

## Earlier session — Iron Menace: opening from dark cabinets, closing for the night

This supersedes the sections below wherever they differ. From the player: PLC cabinets under the station; overnight one train in the maintenance bay, one in the station; a shift starts with the platform floor up and the second train's restraints closed.

- **Files.** DOM-free: `power.js` (the supply `s.supply`, the compressor, the brake test, maintenance's jobs as generators in `s.field`) and `openclose.js` (`s.opening`, `s.shutdown`, their lists and the simulated operator's part). `cabinets.js` draws the electrical room.
- **Power.** `desk.panelKey` is the position of the PANEL POWER key; `desk.power` is true only with the key on and the PLC running. `supplyBlock` says in words what is missing. `lieDark` is the overnight state. `throwSwitch(id,on)` works in any order but switches nothing on while a lock is on the LOCKOUT switch in the room; `nextSwitch` is the next one in order, what **F** throws in the room.
- **Lists.** `openingList` and `closingList` tick themselves off from the state of the ride, whoever does it. `opened`, `testing`, `closedUp`, `shut` and `readyToClose` are what other modules ask for. `phone('ready')` opens the ride, `phone('closed')` ends the day, `phone('do:cabinetsOn' | 'do:lift' | 'do:bring' | …)` hands a job to maintenance.
- **Shift start.** `newShift` starts dark when the hour is before `day.openHour` (10 without a career plan); attendants start with the ride powered. Any other shift takes over a train standing open at the platform.
- **Room.** Everything else keeps out of `room` in `power.js`: the slab, the plinth and the deck steel of `trackwork.js` leave it free. `walk.js` has its floor and the way to it.
- **Checks.** `iron-menace-day-tests.mjs` (part of `npm test`) opens and closes the ride by hand, with maintenance and with crews of four and two. In Chromium both were played through the page with the real keys.
- **Open.** The real cabinets, their place, the power-up order and any brake test on the real HMI: ask the player.

## Earlier session — Iron Menace: attendant panels, one battery pack, stuck restraints, belts, more trouble

This supersedes the sections below wherever they differ. From the player: there is one battery pack, in the booth; the front gate opens only from the panel in MANUAL; attendants have no release at a seat; an empty seat that is closed gets its belt fastened; the attendant panels look as in their two photographs.

- **Files.** DOM-free: `release.js` (a restraint that stays shut: HMI, then the pack) and `upkeep.js` (maintenance at the train, the leaking vest, filming on the lift, the guest over the air gate, who pulls a STATION STOP out). `battery.js` draws the pack, its lead and the wall charger; `evacgear.js` places them.
- **Stuck restraint.** `seat.stuck={hmi,tries,…}`; `hmi` is the try that works, or null for never. After `hmiTries` (2) without luck `s.rescue` starts and somebody fetches the pack. `s.packWork` is whoever has the pack, for a rescue or an evacuation; `packNear(by)` and `packUse(by,on)` are the player's hands for both. The seat is `out` afterwards. There is no lever any more, and `leverSpot` is gone: use `socketSpot(r)`.
- **Front gate.** Its state is the floor's (`s.floor`), nothing else. `walk.js` puts a wall in the doorway until it is open. In a lift evacuation `gateNeeded` adds a step before the key comes out: empty vests down, MANUAL, PLATFORM RETRACT.
- **Attendant panels.** `wallpanels.js` has the box, `panelY` and `pressSpot(info,button)`, which the hands and the mouse both use. `panels[id]` has `estop`, `stop`, `enable` and, for the back load panel, `airGates`. `stationStop(id)` sets `s.stationHold`; `heldHere(t)` says which train it holds. RIDE START clears it once the head is out and the alarm acknowledged.
- **Belts.** `seat.buckled` is now true on empty seats too before a dispatch (`checkStep`). A fastened belt holds an unlocked vest down; the guest who gets that seat opens it first (`openingBelt`).
- **Who checks what (the player).** `c.own` are an attendant's rows, `c.shared` the row both on a side share (row 2 with four attendants), `c.rows` what they have on this train. `takeShared(c)` gives it to whoever finishes or starts on it first; `signalsReset` puts it back. Use `crewSeats(c)` for what they must have checked and `seatsFor(c)` for what they may look after. `sway` varies the crew's pace without touching the shift's random numbers.
- **The hold (the player; their second video).** There is no holding brake. Phase `hold` is the chain standing still with the train on it; `releasing` is phase `drop` while `t.s<chainOut`, the chain running at `speeds.release`; `chainV` is that train's speed in `crest`, `hold` and `releasing`. The chain ends at `chainEnd`, the first bolted joint of the drop. An E-stop during the release catches the train again (`resume='hold'`). DROP START needs LIFT START.
- **Running gear.** `chassis.js` has everything under the seats: `car(k)` the fixed parts of a car (one mesh with vertex colors and distance levels), `gear()` one instanced mesh of 36 wheels and one of 4 dogs per train (their origin is the middle car), updated from the car matrices in `view.js`. The train's friction plates (z ±0.12) and magnets (z ±0.4) are fitted to the tires, pads and fins of `trackwork.js`: move them together. The slab beside the train is undercut (`pitLow`) for the carriers. `socketAt` is on the beam inside the end seat's bracket, an estimate.
- **Keys.** `desk.keys` says whether the OPERATION MODE, MAINTENANCE BYPASS and PANEL POWER keys are in (PANEL POWER is in on a normal day, out overnight; it and the bypass hold their key while ON, `takeKey`). `keyOut` in evac.js means PANEL POWER's key really is out with the E-stop in, and `pocketed` keeps it out until the lock is off: `putKey`, `takeKey`, and `turnKey` for the simulated operator (one step per call). `turn()` refuses without a key; tests use a `key()` helper. In the page a click puts it in or turns it, holding takes it out (`keyPress` in main.js). The PLC cannot sense a key, so the HMI never mentions one.
- **On foot in an evacuation.** `rowFloor(t,r,z)` is what somebody in a row stands on; a rider who has reached the walkway keeps `walkway` and its height from `footY` to the end (they used to rise into the sky at the foot of the stairs). `shutRow` stops at every seat, 7 to 1: vest down, belt fastened. The tests hold everybody's feet to the floor all the way.
- **Trouble.** New in `guestIssues`: lanyard, gopro, boot, unfit, forgot, film, jam. New crew findings in `faults.js`: contact (a whole row), leak, latch, wheel. New control faults: fin, floorDrive, motorTemp, oiler, cabinet. `s.breakdown(kind)` starts any of them.
- **Station.** `station.rear` is −4.95 and the waiting train's mark `marks.br2` −10.
- **Checks.** `iron-menace-crew-tests.mjs` (part of `npm test`) covers all of this and two rough afternoons with trouble turned far up.

## Earlier session — Iron Menace: evacuations, the battery pack, the operator's day

- **Files.** DOM-free: `evac.js` (the evacuation), `footway.js` (the walkways beside the lift and the brake run, shared by sim and view) and `duty.js` (microphone, phone, opening checks, log, `shiftReport`). `evacgear.js` draws packs, chargers, car sockets, strap and board. `job.js` is the page side: menus, captions, the list of what is done, hints, the report.
- **How it starts.** `faults.js` has three `major` kinds (gearbox, guide, clampAir). A due one waits in `pendingMajor` until a loaded train is in the right place (`majorStep`). Maintenance gives a `verdict`; only then can `phone('evac')` be asked. `newShift({practice:'lift'|'brakes'})` runs the crew until a loaded train is stranded, then hands over the post.
- **State.** `s.evac` holds the train, site, rows (`on`, `open`, `off`), lock, strap, board, pack and the file of riders. `evacBlock(r)` says in words what still stops a row from opening; `evacList` is the checklist; `evacNear(by)` and `evacUse(by,on)` are the player's hands (`'op'` or a crew number). The simulated crew does whatever the player leaves. `s.evac` becomes null once everybody is off the track and the lock is off.
- **Rules to keep.** No row opens before key out, lock, strap and board; one row at a time; the train does not move and power stays off while anybody is out there (`evacOff`); the control system knows nothing of the pack. The crew takes the front row first, on the lift too (the player); the pack works on any row.
- **Desk keys.** **P** microphone, **Y** phone (at the transfer panel **Y** still moves the track), **F** away from the desk works the pack, digits pick a line from an open menu.
- **Opening.** With `testCycles` at the start, `s.opening` ticks itself off from what the ride sees. `testEstops()` has the attendants try their wall E-stops; `openingAI` does it all when the player is not the operator. Those stops do not count as downtime.
- **Guests on foot.** `guestPace` in `platform.js`: everybody at their own pace, nobody through the one ahead, a few wobbly after the ride (`shaky`). `cast.js` has the poses.
- **Checks.** `iron-menace-tests.mjs` runs evacuations on the lift and the brake run by the crew (two and four attendants) and by the player as operator, with the refusals, a different row order and the return to service, and the opening checks and hourly counts. Sixty more evacuations over 15 seeds were watched for anybody walking through a car, a guest or an attendant. In Chromium both posts were played with real keys.
- **Open.** The real plan, equipment and announcements: ask the player. No evacuation while held at the edge or out on the course.

## Earlier session — Iron Menace: the whole course, guests and trouble, new people, real sounds

This supersedes the next section wherever they differ. Trains now run a closed circuit; nothing is timed over any more.

- **The course.** `track.js` has `s` from 0 (top of the brake slope) through `courseS` (the 95° drop) to `L`, 2,169 ft in all, and round again. `frame(s)` gives `{p,t,u}` anywhere (point, direction, up; right is t × u); `at(s)` gives x, y, pitch and z; `rise(s)` is the climb of the train's mass, which rides 1 m over the rails; `slope(s)` averages it over the cars. `course.js` holds the fitted heartline (63 control points) and roll (49), evaluated as quintic B-splines with a rotation-minimising frame. Do not edit those numbers by hand: `tools/iron-course/` has the solver, its inputs, the solution and the export, with a README. `sim.js` `coast()` rolls trains under gravity, `drag.roll` and `drag.air`; phases go `drop` → `course` → `br1`, and `s` wraps at `L`.
- **Course steel.** `coursework.js` draws the track in pieces, the ties, bolted joints, columns, footings, the red ribs, the lava pit, fences and the sign. `supports.js` is written by `tools/iron-course/supports.mjs`; run that again after any change to the course, the lift, the station or the buildings. `surroundings.js` has the Zephyr Railroad, roads and neighbouring buildings; its `inBuilding` and `railwayAt` keep supports and trees off them.
- **Guests and trouble.** `guests.js`: body sizes, where each vest stops, `guestIssues` with their shares, the attendant's handling, the open-hand and closed-fist signals and the row release. `faults.js`: `faultKinds` with hourly rates, what the control system does and the repair. Both scale with the start card's choices. An attendant finishes everything wrong at one seat before the next.
- **Walking.** `walk.js` lists the areas a person can stand in as rectangles; `no` closes one and says why. The operator walks with WASD, so desk letters moved: N acknowledges, I starts the ride, O starts the drop, Y moves the transfer track. A closed area that overlaps an open one must not let anybody through (tested). `areas()` already leaves room for the shoulders, so after moving anything that stands on the floor, move its rectangle too. `cars(s)` gives every car near the ground and `step()` keeps out of its outline (`carBox`, `girth` in `track.js`), slides along what is in the way, drifts to a way past within 0.6 m and goes round other people (`others`). While a train moves in the station the strip beside it is closed.
- **The crew's ways.** `route(s,from,to)` in `walk.js` finds the platform crew's path over a 10 cm grid of the same areas, pulled straight and remembered; `s.walk(c,x,z,face)` uses it, so nothing should set `c.path` to a straight line by hand. `seatSpot` is just clear of the riders' feet; `crewPose` bends from the hips as far as both hands need. `panels.*.post` is where an attendant waits when it is not at the `spot` (front load only). `comingOut(row)`, `aside(row,side)` and `letsBy(c,dt)` keep them out of a leaving guest's way. Tests: 800 ways, both crew sizes in service, random keys, the doorway. The front row's guests use `past` and `toCubby()` to get round the attendant and the panel there.
- **Check screen.** `checkscreen.js` draws it from the player's photograph; `seat.past` (vest past minimum verify, locked or not) is its green, `seat.sensed` (past and proven locked) stays the interlock and the HMI.
- **Grips.** `engine/grip.js` lays a bar across the palm until it touches, bends each finger joint by joint until its skin meets it and brings the thumb round behind, once per body, hand, radius (mm) and slant. Give it through a harness' `bar:{r,slant,palm}` (riders) or `bars.L/R:{r,axis,palm,slant,free,close}` (`crewPose`). `people-tests.mjs` measures the skin: fingers no deeper than 6.5 mm (flesh gives), tips within 20 mm.
- **Seat fit.** The seats lean back 14° (`RAKE`). `fit.js` measures each body once in the seat, remembered by variant and scale: hips on the pan and legs over its lip (short legs slide forward up to 12 cm), how far the lap piece turns before it touches (`closedOn`), the vest's way (`bibAt`) and where resting hands go. `cast.fit(p,t,ahead)` does it on a spare figure, one a frame for guests on their way to a seat.
- **Vest.** One flat cut (`bibCut` in `train.js`) laid by a shader along 48 knots a seat. **Its top end is bolted to one fixed place on the seat, `bibTop`, leaving it in one direction, `bibOut`, for every rider and every angle of the restraint (the player).** Only what lies between that and the lap piece follows the body. `bibPoint` is the shader's sum in plain code; change both together. `people-tests.mjs` measures the ends over 70 bodies and five angles.
- **Fists, palms, raised hands.** `solveFist` in `engine/grip.js` rolls each finger up on that hand's own skin; `shut` in a hand shape uses it (`fist`, `thumbsup`). `palmPad` finds the middle of the palm; `pressInto` in `crewPose` pushes a mushroom button with it. `harness.lane` is the gap beside a restraint over the shoulders that raised arms go up through. The thumbs up is an arm held long over the head and a little forward, the wrist cocked down so that the thumb stands up.
- **Attendant panels.** See the latest session. The front load panel hangs on the column beside the stained window (`station.panels.frontLoad`).
- **After a repair.** A fault acknowledged while it stood resets by itself once maintenance has repaired it; one never acknowledged waits for ACKNOWLEDGE (`serviceStep` in `faults.js`). The hint counts the repair down.
- **Booth.** `cctv.js`: wood counters and the four-picture monitor. The pictures are real renders, one camera at a time. `station.desks` in `platform.js` holds the counters' and the console's outlines; `cctv.js` builds from it and `clearOfDesks` in `walk.js` slides a walking person round it, so change the numbers there only. The console in `view.js` is one closed enclosure whose sides are cut to the panel's slope (`pitchC`); its back must stay in front of the glass at z 2.85. `frontUnload.byDoor` is where that attendant steps when the operator comes through the door.
- **What fills the window.** `engine/screen.js` hides the console (8) and the event log (9) and goes full screen (0) in Iron Menace, Possessed and Demon Drop; Dominator has its own Full screen button (also 0). It moves the status line over the scene while the side panel is away. Escape leaves full screen, so `ownsEscape()` keeps it from pressing the E-STOP then; Backspace is the E-STOP too.
- **Lift drive.** `chainTarget` in `sim.js`: `speeds.idle` while no train needs the lift, `speeds.chain` from a train's departure until it reaches the crest, the train's own speed over the top. The view, the sound and the HMI all read `chainV`.
- **Train.** `train.js` replaces the train code that was in `view.js`: shells, seats, vests, belts, beams, chassis, in proportion to the seated figures and the .62 m pitch.
- **People (all four rides).** `cast.js` moves Iron Menace's guests and crew. `engine/people.js` gained `gaitPose` (planted feet), `idlePose` (weight shifts, gestures, a phone) and `gaze`. `tools/portraits.py` builds both the near and the crowd surfaces, in the same clothes; rebuild all four pages after running it.
- **Black box over the picture** (reported by the player on a real graphics card): one pixel that is not a number, spread by the bloom blur over a box as high as the view. `engine/finite.js` stops it at the source: it puts a check into three.js's `opaque_fragment`, so every material passes through it, and exports `sound(v,otherwise)` for shaders that write their own color (`people.js`, `foliage.js`; `engine-tests.mjs` fails if one forgets). The bloom, the AO blend and the output pass in `look.js` check as well. The likely origin is the close-up relief in `bodyMaterial`, whose tilted normal had no length on a surface seen exactly edge-on; it keeps the plain normal now. Headless Chromium never shows it by itself: give a small mesh normals of length zero to test (without the checks the whole picture goes black).
- **How people look.** `bodyMaterial(map,near,more,key)` in `engine/people.js` is the one material for a person; the crowd, the near surface and `dress()`'s recolored shirts all use it. It tells skin, hair, eyes and brows apart by their place in the atlas, so moving a tile in `tools/portraits.py` means changing the numbers there, in `eyelids()` and in `loose` (`unpackPerson`). Skin has a soft, reddened shaded edge; hair, brows and lashes fade over the four samples (`alphaToCoverage`, which needs the coverage left in alpha: three.js r160 overwrites it, hence the `opaque_fragment` replacement here and in `foliage.js`; `look.js` sets alpha back to 1 at the end). `restingLid` hangs the lids a little.
- **Colors of people.** `LOOKS` and `IRIS` in `tools/portraits.py` give each body its hair color, cheek color, grey, beard shadow and brow shape. Both hands share one tile of their own at (1666, 330). `hem()` evens out short legs, which are bound to the thigh only. Rebuild with `python3 -I tools/portraits.py <assets> near crowd` (90 s), then all four pages.
- **Hands at rest.** `lap` on an arm lays the hand on its own thigh wherever the leg is (`lapHand`, `thighRadius`); `poseRider` uses it for every seated guest who holds nothing. `people-tests.mjs` measures it against the skin of the thigh.
- **Sounds.** `sound.js` plays 16 clips in `audio/`, placed in the scene; REALISM.md has their times in the videos. They belong to the people who filmed them. `attention` plays only on `gatesOpen`; `sequence` (the noise, then the creak) plays when the floor starts away for a dispatch; locking and unlocking are silent, because the restraints are hydraulic (all from the player). Nothing on this ride ratchets or clicks.
- **Lift panel.** `liftpanel.js` is the maintenance panel at the top of the lift, `enclosure.js` what it shares with `transferpanel.js`; `liftPanel`, `liftPress`, `isolate`, `liftJogBlock` and `crestJog` are in `equipment.js`, the state in `s.crest`. The HMI's LIFT page enables it (`liftOn`, `liftOff`). `main.js` keeps both wall panels in `walls`. Its legends are a guess (REALISM.md).
- **Clearance.** The loaded train was swept from the brake slope to the crest against everything standing beside it. That moved the railing at the end of the crest deck, the crest deck itself (now 0.22 m over the rails), the stairs' inner stringers and outriggers, and the panel at the load deck's back end. Keep |z| under 2.3 m clear from 0.45 m over the rails, and 2.95 m where riders hold their arms out.
- **Maintenance calls (all rides)** are short on purpose (the player): `fix` in Iron Menace's `faults.js`, `jobs` in Demon Drop's `service.js`, `serviceStep` in Possessed's `sim.js`, `tech` in Dominator's `faults.js`.
- **Checks.** `iron-menace-tests.mjs` covers the circuit (closure, smoothness, length, speed, forces, inversions, clearance of track, supports and buildings), the guest and fault handling, the hand signals and walking. In Chromium: the operator and attendant flows with real keys, every sound clip decoding and playing, and the front-row view beside the video at 22 moments.

- **Drawing load.** `engine/lod.js` is new and shared. `addLevels(geometry, cells)` stores two coarser triangle lists behind the full one in the same index; `levelled(mesh, far)` picks one per drawing by the distance to the camera that draws it (a CCTV lens sets `userData.far`). `finest(geometry)` returns the full shape's own triangles: use it instead of `geometry.index` for anything that reads a body or a seat. `fuse(root)` joins still meshes that share a material.
  - **Rule:** anything that moves, changes material or is hidden on its own must have `userData.keep=true` before `fuse` or `batch` runs, or it freezes in place.
  - The Iron Menace shadow map refreshes every second frame, except in the moving views and on a change of view.
  - Cost measured at quality high (draw calls / thousand triangles): booth 1439/1968 to 742/1332, lift 2385/2916 to 1140/1040, follow 2091/2446 to 982/1006, off-ride 2347/1881 to 1135/922; the shadow pass went from about 1100/2300 every frame to about 450–620/420–620 every second frame. Frame rate on a real graphics card has not been measured.
- **People, later fixes (all rides).** `tuck` in `engine/people.js` drops skin well under the shirt and binds the skin near a hem to the cloth above it, so no skin shows through a sleeve on a raised or bent arm. `crewPose` keeps both feet flat when nobody is walking. `appearance.js` unpacks the close-up bodies one by one behind the start menu. At ENABLE an attendant stands side-on to the panel, thumb overhead, and turns the head to what they watch (`cast.js`).

- **Crossed hands (Iron Menace).** Found with six-hour shifts under random operator actions; 120 simulated hours now run with no dead end and no broken safety rule. An attendant pushes a vest again if its row was opened during the check, asks again if a guest was locked back in, and a guest who sits down in a locked seat still pulls the vest down. The simulated operator pulls the desk E-stop out once every fault is repaired (its acknowledge comes after) and never sits on held dispatch buttons. Covered by "crossed hands" in `iron-menace-tests.mjs`.
- **Possessed.** The same stress test found one dead end: with a train out of the station and the operator gates open, the simulated operator waited forever. It now locks the operator gates and closes the entrance, then runs the train home (tested). Demon Drop came through clean.

Open: heights of the course's elements (a few metres either way), real support positions, station interior dimensions, the real queue route, the exit passage and stairs, how the four attendants split the rows, a playable exit attendant, multiplayer.

## Earlier in this session — Iron Menace, the fourth ride (station, lift and brake run)

Iron Menace (B&M Dive Coaster) is in `rides/iron-menace/` and on the index, the build (`dist/IronMenace.html`) and the career path after Possessed (`im.att`, `im.op`). This phase models the station, the chain lift with the hold at its top and the start of the drop, and the final brake run. (The course was a timed transition then; see above for the real one.)

- `track.js`: the modelled centreline, marks, zones, PLC blocks and speeds. All geometry but the published figures is estimated.
- Station and train rebuild (after player feedback that the shed was far too big and the train crude): Each row is a dark crossbeam with end casters, seat side frames, a sloped yellow tray behind the seats with a dark plate behind it on cars 1 and 2 (the floor for the next row's middle seats), and the car plate on the beam end; the seat, shell and restraint are lofted with `loft(rings,{fold})`. A loft is a skin through sections of equal point count, capped at both ends; its sides face out by the sections' winding about the loft direction, and `fold` caps a C-shaped section by joining its halves. `chaikin()` rounds section corners and `pipe()` is a tube with a radius function. `seatBack()` and `seatPan()` are the black moulding, sized round the seated figures. `shellGeometry()` uses `shellWidth` (shield point at the foot, flat-topped wings, helmet hood), `spineW`, `shellX`/`shellDepth` (per column region: spine or hood, facet, chamfer; the crease columns are duplicated so normals split) and `shellFront` (the hood wrapping the headrest), with its front face at `shellF`. `shellRim()` is the dark rim along the hood edge, and `shellM` is a clearcoated physical material. The restraint pivots at `hinge` (0, 1.722, 0.02) behind the headrest; `hl()` turns a seat-space point into hinge space. `vestGeo` holds the hoop (out through the bearing blocks), `hornPts`, the collars, the lower tubes, the two `vestHalf` panels with a V neck from `vestRows`, the piping, `lapMoulding()`, the two `thighPad`s, and the buckle, latch and belt `strap`. `vestOpen` (1.7 rad, about 97 degrees) is the fully open angle; the restraint turns by `(h-1)*vestOpen`. `imHarness` and that turn are passed to `poseRider` so hands grip the front of the horns. `placeBelt()` stretches the lower belt to the moulding each frame. The belt is drawn only while a buckled restraint is down (h > 0.8); otherwise its tongue lies on the seat. These follow the player's factory photograph of the shell-less train and the lift close-up (bkBCe42T1CA).  `view.debug.cam.free=[ex,ey,ez,tx,ty,tz,fov]` (with `?debug`) pins the camera for screenshots.
- Train underside and station pass (after the player said the trains were missing something underneath and the station looked off, compared still by still): each row's beam is now `rowBeamGeo`, a glossy maroon box beam (`rowBeamM`) with chamfered front corners, on a tapered keel (`keelGeo`; the running gear below it is now `chassis.js`). Car 0's beam face has `noseTex` (red stripe groups and IRON MENACE). The aisle plate stops short of the next car's beam (`aisleB`). `track.js`: the descent now ends about 20 m behind the station centre (`start(-100,…)`; zones table -20.4..-11.6, station from -9.6) and `view.js` draws wide sloped grey walkways along both sides of the approach, broken on the exit side over the table. The station is retoned (greyer boards, a browner roof with 1.1 m eaves, white sashes), taller (eaves 4 m, ridge 5.5 m; the bay 4.7/7.2 m), with lattice trusses, galvanised cone pendants, separate cubby units (`cubbySlots` still fills from them), an open load-side rear corner, wooden queue-stair rails with string lights, a thinner 17 m smokestack and mulch round the station. The brake-run camera was moved closer for the shorter run.
- Station rebuild from the OpenStreetMap footprint (way 1569938909, read from Overture Maps 2026-12-16.0) and the player's note that the larger exit-side block is the maintenance bay. `view.js` exports `building` (x -4.3..4.9 along the track, z -10.6..6.6; faces 2.75 m over the deck, the ridge across the track; eaves and ridge raised later, see above), `bay` (beside it on the exit side, z 6.6..16.6, with a shared wall), `booth` (front of the exit platform) and `storageZ`. The station block draws the platforms with an open track channel (|z| < `station.edge`), the moving front-floor leaves (`leaves`), red steel, the roof, the walls with window and door holes (`wall()`, `gable()`), the exit wall, the fence with its gates (`exitGates`), the cubbies, the corrals (`gates`), the booth with its door (`userData.door`) and desk (`userData.consoleTop`), the stairs, the walkways along the approach and the bay. The storage track runs from the transfer table into the bay. `platform.js`: three interior queue lanes on the load side with the queue head at the front of the first (`entry`), the entry stairs at the rear load corner, the way out (`exitRoute`, see the latest session), and `levelAt(x,z)`, the floor height people stand at. `queue.js` starts at `entry`. Heights, the lanes, the passage and the bay's interior are estimates (REALISM.md).
- `sim.js` and `platform.js`: DOM-free. Blocks, the chain and the hold at the edge (3 s in AUTO, DROP START in MANUAL), RIDE STOP to the next safe point, E-STOP and reset, faults with maintenance, the front floor, restraint locks and lock sensors, AUTO/MANUAL/TRANSFER, the bypass, the transfer table and storage track, the corrals, boarding, unloading, cubbies, both attendants and the simulated operator.
- `desk.js` and `panel.js`: the console from the player's photograph, 3D 800T hardware from `engine/ab800t.js` (new `pilot` type and `blue` and `clear` lenses, backward compatible), the guarded dispatch buttons, the tablet HMI (`drawHMI`, sensed signals only).
- `view.js`: the scene; `main.js` and `page.html`: the app shell; `sound.js`: synthesised sounds.
- Tests: `iron-menace-tests.mjs` covers the track figures, a staff shift (block separation, no movement with the floor out, throughput 62–105 s), operator cycles with every interlock refusal, RIDE STOP, E-STOP, faults, manual mode, bypass, transfer, the attendant post, determinism, closing, a weather hold and the career path. `possessed-tests.mjs` now checks that Possessed's posts follow Demon Drop's rather than that they are last.
- Browser checks: the operator cycle by keyboard (start, extend, unlock, load 21, lock, thumbs up, retract, two-hand dispatch, the next train in, E-STOP at the hold and recovery) and the attendant cycle by the side-panel buttons ran in Chromium with no page errors.

- Front of the platform, corner panels, air gates, train check screen and booth console (from the player's description and front-row photo; REALISM.md lists the estimates):
  - `sim.js`: `floor` 0..1 now covers the front gate as well; `floorParts(f)` splits it into `gate` (0.15–0.79), `slide` (0.51–0.85) and `fold` (0.9–1), overlapping as in the videos; `floorTime` 6.6 s. Getters `estopIn` (desk or any wall E-stop), `estopWhere`, `frontGate`. `sensed` adds `frontGate`, `estops`, `enables`, `airGates`. New inhibits: `E-STOP PRESSED · <PANEL> PANEL`, `FRONT GATE NOT OPEN`, `LOAD SIDE NOT ENABLED`, `UNLOAD SIDE NOT ENABLED` (skipped in MANUAL with the bypass), `AIR GATES OPEN`. Every run check uses `estopIn`.
  - `platform.js`: `station.panels` (frontLoad, backLoad with `airGates`, frontUnload, backUnload with `screen`; `at` the box, `spot` where the attendant stands, `face`), `panelIds`. State `panels[id].estop`, `panels.backLoad.airGates`, `enables[side]`. `panel(id,button)` for `estop` (toggle), `enable` and `airGates`; `enableWanted(side)`. The corrals follow the switch; the `'gate'` attendant action is gone, replaced by `attendantAction('panel',{id,button})` within 1.1 m of the panel's spot. The crew AI turns the switch, presses ENABLE after its checks and pulls out an E-stop it pressed. A row is marked opened only when someone boards from it (`t.opened`, reset to `null` on arrival).
  - `view.js`: the gate leaves (`gateLeaves`), the floor leaves (`leaves`), the four 800T panels (`panelParts`: E-stop travel, ENABLE lamp, selector), the train check screen (`paintCheck`, 4 Hz), air gate actuators, the booth's lift-facing window with the console under it, the CONDEMNED placard, panel picks in `pickPlatform`. The old front monitor is gone.
  - `main.js`/`page.html`: the back load panel buttons (Air gates G, ENABLE N, E-stop), F beside a panel works ENABLE or the switch, hints for each step and for a wall E-stop.
  - `desk.js`: OVERVIEW adds FRONT GATE, ENABLES and AIR GATES rows.
  - Tests: `iron-menace-tests.mjs` front platform section (floor order, gate states, enables refused before the lock, either panel per side, mid-retract inhibit, no air gates without a train) and the attendant section rewritten for the panels. Browser flows (attendant by buttons and keys, operator by keyboard) ran with no page errors.
  - The desk was rebuilt on the photo's measured grid: `desk.js` (layout, now 990 × 513 mm), `panel.js` (plates, legends, panel PC, studio), `hardware.js` (operators; its chrome uses its own surroundings map, turned with the desk through `frame`). PANEL POWER is a key switch (`turn('panelPower')`).
  - To confirm with the player: what the screen's interval means, and how the four attendants split the seats.
- Held ENABLEs, automatic floor, dispatch sequence, higher seats, booth (from the player's corrections; this supersedes the lines above where they differ):
  - `sim.js`: `enables` is now a getter, keyed by panel id, true only while that panel's ENABLE is held (`panels[id].made`) and `enablePermit` holds (train standing, locked after an unlock, every seat sensed). `dispatch()` in AUTO starts `sequence`; `sequenceStep()` waits for the floor and gate, then `depart()`; any inhibit stops it (`stopSequence`). `autoFloor()` raises the floor for a parked train in AUTO, and after a stopped sequence. PLATFORM EXTEND and RETRACT are refused in AUTO. `PLATFORM NOT RETRACTED` and `FRONT GATE NOT OPEN` inhibit only outside AUTO.
  - All four ENABLEs are needed (the player): `allEnabled`, inhibits `<PANEL> NOT ENABLED`, and four crew (`station.crew`, `crews[i].panel` and `rows`, `crewSeats(c)`). `playerCrew` (was `playerSide`) indexes `crews`; the playable attendant is `crews[0]`, back load. `station.posts` is gone. A shift takes `attendants` 4 or 2 (`station.crewOfTwo`, both rear panels); `enablePanels` lists the ENABLEs that count. `clearing` is the dispatched train still in the station block: ENABLEs and thumbs stay up until it ends, then `signalsReset()`.
  - `platform.js`: `panel(id,'enable',down)`, `holdEnable(c,id)`, `releaseEnable(c)`, `dropEnables()`; a crew member holding has `c.holding`. The crew walks back to the panel, waits for the flash, thumbs up, holds until the train is away.
  - `main.js`: ENABLE is press-and-hold (N, F beside the panel, the side-panel button or the 3D button) through `holdKey`.
  - `view.js`: `leaves` and `placeLeaf()` replace `flaps`; the corner panels use `engine/ab800t.js` (new `selector` type); the seats stand on `seatGeo.frame` and `rail`, with `seatY` and `beamF`..`beamY1` at the top of the file; the booth window is vertical; front-floor numbers are at the head of its block. `frontUnload` is on the front column's inner face; the other three are surface mounted on the walls.

- Track, equipment, transfer track, bay and HMI (this supersedes everything above about the descent, the transfer table and the HMI pages):
  - `track.js` is rewritten from OpenStreetMap lengths and the player's two front-row videos: an 8.5° brake slope, level from x -24, the station, a 45° lift, a flat crest and the edge. The next train waits at `marks.br2` (x -9) on the transfer section, right behind the station. It also lists the equipment with its positions: `magnets` (MB1–8), `clamps` (FB1–3), `tyreSets` (DT1–8), `sensors` (PX1–32) and the section's `joints`. Phases `toTable`, `table`, `storageIn` and `storageOut` are gone; `shunt` is a train between the section and the bay (`t.st` 0..1).
  - `equipment.js` (DOM-free, mixed into the sim): fins, clamps, tires, chain speed, switches, the transfer section (`table.pos`, `lock`), its panel (`panelPress`, `panelTurn`, `moveBlock`, `jogBlock`) and what the PLC works out from the switches (`plcAt`, `blockAt`, `entrySpeed`, `liftTime`). `transferPanel` holds the panel's layout and legends (best guesses).
  - `trackwork.js`: rails, spine, ties, all of that equipment animated, decks, stairs, supports, crest, the section's undercarriage and runway. `bay.js`: the open maintenance shed. `transferpanel.js`: the panel in 3D (`pick`, `spot`), drawn with `hardware.js`.
  - `hmi.js` replaces `drawHMI` in `desk.js`: seven pages on a 1280 x 720 layout, `conditions(s)` (the tests hold it equal to `s.inhibits`), `hmiHit`, `hmiStamp`. TRANSFER's two buttons hand control to the panel and take it back.
  - `main.js`: `panelDown`/`panelUp` for the transfer panel (3D clicks in the Transfer panel view, or W, C, Z, Q in TRANSFER); `transferHint` for the next step. The tablet's glare no longer catches the touches meant for the screen.
  - Station shell: eaves and ridges lowered, a wider brake-run opening (`rearA`, `rearB`), rust-streaked sheet (`rustWhite`) and coloured panes (`stainedTex`), and the back attendant panels moved out to match (`platform.js`).
  - Ground layers (lawn, mulch, chips, paving, gravel) use polygon offset (`under` in `view.js`) so they do not flicker from far away; give any new layer its own step.
  - The scale checks compare renders from the video's camera spots with its frames; the videos are not in the repository.

REALISM.md lists every estimate, including the inferred DROP START legend, the lamp rules and the HMI pages.

## Earlier session — Possessed multiplayer, operator gates and shared people

Built on 902e295. Possessed now has a three-person room under Multiplayer. The booth hosts at 1×. Friends join load or exit while home. Joining resets proofs. Leaving returns the post to the simulated crew. The original same-computer windows and solo shifts remain available. See `rides/possessed/multiplayer.js` for the PeerJS room and `network.js` for post inputs, compressed snapshots, short train prediction and disconnect handling. Only the host runs the simulation. Browser tests used a local PeerJS server and a substitute data channel because managed Chromium blocks direct UDP. Real internet connectivity still needs a separate test.

The booth uses G, X and L for entrance, exit and operator gates. Unlock the operator gates for platform checks, then lock after the attendants return. Both leaves have to settle. The gray box behind the load attendant has a separate E-stop latch and guarded green ENABLE. Face panel turns toward it. The lamp flashes on gate and restraint proof and stays lit during dispatch and the cycle. This sequence follows player guidance and estimated interlocks.

All rides use `engine/appearance.js` and `people/portraits-data.js`. Run `npm ci` for the added PeerJS dependency, then `node build.cjs`. Detailed grips and transitions are checked in `people-tests.mjs`, online inputs and gate interlocks in `possessed-tests.mjs`. All three standalone pages rendered in Chromium. The three-role test covered radio, pause, operator gates, load stop, leaving and AI takeover.

## Earlier session — Possessed close-up guests and staff

Built on 34293e5. This changes the appearance of people in Possessed, including the arm used for manual checks. The other rides keep their existing models. All three standalone pages bundle the shared engine, so rebuild them together.

- `engine/appearance.js` chooses a surface by camera distance. On High the detailed mesh appears inside 6.5 m and stays until 8 m. Adaptive and lower graphics settings reduce these distances. The old surface stays visible during texture decoding. The hand used for inspection starts detailed so `armOnly()` cuts the correct triangles.
- `engine/people.js` keeps the skeleton, wrist twist, grips and props when switching surfaces. The close mesh uses three independent facial shapes per instance for blinking, smiling and bracing. The packed geometry and WebP texture are shared per variant. Distant people keep the original blink frames. The visible clothes and shoes can change slightly at the transition.
- `tools/portraits.py` builds `people/portraits-data.js` from the CC0 assets in `ara3d-data@1.3.1`. Use the extraction steps at the top of `tools/people.py`, install NumPy, SciPy, Pillow and embreex (tested with 4.4.0.post1), then run `python3 tools/portraits.py package/assets`. Keep the variant order and skeleton in sync with `people/data.js`. Normal builds only need Node and the committed files. Each close model has about 27–35k triangles. The embedded assets grow Possessed by about 13 MB.
- `possessed-tests.mjs` covers weights, indices, expression independence, delayed texture loading, the detail boundary, both hand targets at two harness angles and the inspection arm. For a visual check, walk the platform past a seated party. Inspect the collar, cuffs, hands and belt. In [the comparison](docs/possessed-people.jpg) the second person in each pair uses the detailed mesh under the same light.

## Earlier session — Possessed train, station, passengers and crew

Built on e77b07c. The train remains procedural Three.js. There is no new Blender dependency, external model download or audio. See REALISM.md for reference timestamps and estimated details.

- **Train.** In `rides/possessed/view.js`, each suspension frame now spans its two trucks. The seat camera uses the same basis. The rolling gear uses shared castings, side rollers, collars, clipped leads and pivot links. Keep the 1.38 m / 1.66 m pitches. `seats.js` shares its webbing bend and tongue with crew and rider hand targets. `engine/rider-pose.js` accepts optional seat height, travel, kick and eyelid inputs.
- **Station.** `station.js` and `approach.js` add service hardware, a grated edge drain, perforated racks, glazing details in the booth view, and rear service road and midway scenery. New geometry is visual. Check operator clearances when adjusting posts or fences.
- **Guests.** `sim.js` retains the seat assignment during the rise and pivot. Walking phase follows distance. Same-party riders may exchange short text lines. The view varies existing clothing and blends buckle reach and reaction poses. Crew reach for the gate, load ENABLE and desk controls. The 3D gate and ENABLE cap are interactive.
- **Staffing.** `staffing.js` is DOM-free. Install its property descriptors on the simulator prototype so live getters survive. Request and return relief at empty-platform boundaries. Short staffing delays service. Radio holds reset inspections, and their ownership follows handover, peer disconnect or save restoration. Q opens the live radio, including solo free-shift role changes. J toggles the interface. Career and co-op keep their own post assignment.
- **Checks.** Rebuild with `node build.cjs` and commit all three pages after changing the shared pose code. Ran `npm test`, `node soak.mjs 2 4`, `node possessed-tests.mjs` and `node possessed-soak.mjs`. Seed 848 closed with 6,157 riders in fair weather, 5,770 in storms and 114 on the short gusty run. Added regression tests for relief, hold ownership, restoring a vacancy and webbing geometry. Chromium checks covered the radio, HUD, ENABLE hit target and station views.

## Earlier session — Possessed operations, train and shift simulation

Built on 828a2ba. Keep the paired 1.38 m and 1.66 m row spacing below. See README.md under Practice and shift controls for the player workflow and REALISM.md for the evidence and assumptions.

- **Dispatch and crew.** Under `rides/possessed/`, `sim.js`, `gates.js` and `checks.js` handle independent dispatch holds, permissive checks during startup and contact withdrawal, manual jog, curtains, magnetic keeper settling and physical gate pulls. Check the hydraulic harness by pushing then lifting, then check the belt. A refit or a late loose article can invalidate earlier checks. The separate crew checks stay off the restraint switch display. `desk.js` and `panel.js` use the existing controls and keypad for the PanelView pages, arrows and acknowledgement.
- **Motion and presentation.** `launch.js`, `track.js` and `motors.js` account for passenger mass per car, partial reaction fin overlap with 12 LIM banks, brake overlap and rear-heavy load trim. The motion step is at most 1/120 s. The 64.4 mph target ceiling is a model constraint. The Train report includes sensor pulses and a speed trace. `station.js`, `seats.js`, `view.js` and the shared rider pose code cover brake hardware, station services, hinges, webbing, buckle reach, rider reactions and 28 seat views. `sound.js` reuses recordings for slow travel and recovery. No new sound files or synthesized effects. The existing horn and curtain recordings come from Vertical Velocity.
- **Shifts and service.** `service.js` is DOM-free and supplies normal operation, 15 drills, inspection, equipment wear and work orders. `operations.js` keeps service, logs, replay and game options separate from the ride console. Work holds persist across overlapping jobs. The emergency drill can stop the automated operator for practice. A player emergency stop still latches. Check storm unloading and the last Fast Lane group when changing closing logic.
- **Persistence and crew windows.** `shift.js` passes seeded randomness through optional hooks in `engine/line.js` and `engine/park.js`. `session.js` uses IndexedDB schema 1 for a free shift. Preserve shared object references when restoring and rebind methods and fault conditions. Career saves are separate. Replay covers one train and its passengers. `main.js` keeps the host authoritative for same-origin attendant windows over HTTP(S) on one computer.
- **Verification.** Rebuilt all three standalone pages with `node build.cjs` because the shared engine changed. Ran `npm test`, `node soak.mjs 2 4` and the new separate `node possessed-soak.mjs`. The latter restores each scenario mid-shift and checks day closure, queues and journal totals. Seed 848 closed fair with 222 dispatches and 6,142 riders, storm with 213 and 5,859, and gusty last train with 5 and 114. Chromium checks covered maintenance, row 14 POV, replay, save/resume and local attendant windows.

## Earlier session — Possessed two-row cars

- This overlays the resized seats and safety updates at 9f222f6. The previous uniform spacing missed the wider gap at each joint. Following the player's correction, `track.js` uses estimated pivot spacings of 1.38 m inside a car and 1.66 m across a shared truck. See REALISM.md for the two video angles. Their sum preserves the 3.04 m car pitch, station contacts, LIM span, launch tuning and jog timing.
- Use `rowOffset` for the local seat, number and camera transforms and `rowX` for platform positions. In `sim.js`, `laneX` follows the passenger's row and `gateX` centres the leaf and attendant pull between the fixed dividers. The dividers fall halfway between neighbouring paths. `possessed-tests.mjs` checks all 13 intervals, car centres, gate pulls, seat checks and boarding clearances.

## Earlier session — Possessed safety systems from the Vertical Velocity video

The player supplied the Vertical Velocity control-system walkthrough and asked for its safety systems and sounds. REALISM.md lists what the narration says, the timestamps and which parts are assumptions for Possessed.

- **No station brakes (`launch.js`).** `stationBrake` and the `stuck` phase are gone. `brakeRun` (from `stationHalf+1` to `limTo`, decel 6.5 scaled by cars over it) holds a stopped train; `inBrakeRun` reports it. A stop sets `estop`, drops `limOn` and lets the train coast. A friction rule stops it where gravity cannot overcome rolling friction, so a slow train can stop on the level.
- **Hold to run.** The `drive` phase follows `hold`: it limits speed to `creep` from inside the station and to `drive.max` (2.2 m/s) from outside, and brakes when released. Passing the mark too fast sets `missed`. The swing sensor at `sensorAt` records station passes in `swings`, shown as S1–S5 on the HMI.
- **`sim.js`:**
  - `run` is the auto-cycle state. `halt(kind,text)` covers E STOP, RIDE STOP (`'QuickStop on OP1 pressed'`, then auto park), light curtains, faults, power and the key. It clears `run`, lifts the pins on a moving train and records a `stop`.
  - `startAuto()` (key `U` to START AUTO) refuses with the circuit open, the ride off, a fault active or the train moving. Otherwise it plays the horn (`hornBeeps`: 8 beeps 1.22 s apart, 14 with growing gaps after an e-stop or first start), then sets `run` and `system='auto'`.
  - After an e-stop or curtain stop, recovery is hold-to-run. `recovering` lights the DISPATCH buttons; the train drives only while the operator holds DISPATCH and the load attendant holds ENABLE at the post (`attendantHold`, key E). The AI lets go inside the station if it comes in fast.
  - `curtains` sit at each platform end. A blocked curtain, which a lost loose article can cause during `passStep()`, trips `breakCurtain`. Only `troubleReset('supervisor')` clears it; `serviceStep()` phones the supervisor or maintenance and resets after a delay. The ride errors 'TRAIN TOO HIGH ON FRONT SPIKE' and 'OVERSPEED THROUGH STATION' are `needsTech`.
  - `arrived()` starts the 115 s `coolDown` and the 15 s automatic unlock; HARNESS RELEASE is push-and-hold (`releaseHeld`). Opening the entrance gates emits `'spiel'`. `exitQuirk` releases the exit gate at START AUTO if its selector is at OPEN with no train home (`gates.js`).
  - The inhibits add START AUTO NEEDED, STARTING, LIM TEST and COOL DOWN.
- **Desk and HMI (`desk.js`).** HOME, HARNESS RELEASE and DISPATCH are hold controls. The AUTO lamp blinks rapidly when stopped; TROUBLE RESET is solid for severe faults. The lamp test is gone: TEST is the LIM test. Page 0 follows the VV main screen.
- **Sound (`sound.js`).** `horn.mp3` and `curtain.mp3` are cut from the video. Room tone plays only while the fans run.
- **Timing.** The ride's `targetInterval` is 182 s. A crew shift now dispatches about every 182 s.
- **Checks.** `possessed-tests.mjs` covers the brake run, swings, hold-to-run with a missed park, RIDE STOP auto park with 8 beeps, the full start after an e-stop, the light curtain with its supervisor reset, the exit-gate quirk, lost articles, a maintenance-only error, the 15 s unlock, the cool-down and the "115" call. `count()` counts sim events while ticking.
- **Not done.** `view.js` has no brake-run detail. The LIM test sound was never recorded. The browser check covered RIDE STOP with the train parked and the restart, not a mid-launch stop.

## Earlier session — Possessed harness shape and hands-on attendant checks

- **Harness and seat geometry (`seats.js`).** The player said the restraints looked short and that the real seats have a crotch notch. They supplied a Wicked Twister photo (same train, seats and restraints) to model from, keeping Possessed's colours. The old boxy crossbar, its black block and the CatmullRom tube bar are gone.
  - **The shape.** The harness is two rounded extruded legs, about 12 cm wide at `legX` = ±0.155 (`leg` outline, bar space, modelled fully down on an empty seat). They are joined by one extruded U whose outer edge continues the legs, with a round crotch lobe hanging 6 cm below its centre.
  - **The pan.** It has a rounded horn at the front centre, between two leg wells. The lobe sits just behind it.
  - **Riders.** `harnessPose.feet` and `.splay` spread a seated rider's feet and knees so they straddle the horn. `engine/rider-pose.js` reads both and falls back to the old values for Demon Drop and Dominator.
  - **Measured against the side-on row 13 frame at 10.6 s.** The top is about .11 above the hinge, the front face vertical about .42 forward of it. The bottom is about .53 below, just above the rear pan bracket. A steel grip loop stands about .07 proud of each leg's front face.
  - **Estimates.** Thickness and the exact top curvature are estimates. The real top arches back into the seat shell a little more than the model's.
  - **Rider stop angle.** `view.js` `riderStop()` stops the harness on a rider at a chest angle set by body height and build. The harness rotation is `-(closed + h*(harnessOpen-closed))` with `harnessOpen` 2.45.
- **Seatbelt.** `beltAnchor` (bar space, on the outer face of the harness leg about 78% down) to `beltReceiver` (seat space, the rear silver bracket on the pan).
  - **Unbuckled:** the strap hangs from the harness leg with its tongue, as in the 100 s unload frames.
  - **`belt.set(t,yank)`:** follows the harness rotation; a yank bows the webbing out.
  - **`x.buckled`:** drives `x.belt`. While `x.belt>=.5` the harness can't lift, so riders unbuckle first.
- **Hands-on checks (`checks.js`, DOM-free, mixed into `Possessed.prototype`).**
  - **Per-guest traits.** `seatTraits(p)` is deterministic per guest id: `noBelt`, `beltDelay`, `fitShort` (one click short until a breath out), `item` (a phone or sunglasses still in hand) and `latePhone` (pulls out a phone after the thumbs up).
  - **Seat state.** Each seat has `checks` (BAR=1, BELT=2) and `buckled`, plus the view drivers `push`, `tug` and `yank`.
  - **Order.** `nextPart(x)` gives item → bar → buckle → belt.
  - **Simulated crew.** `crewCheck(c,x)` runs the same parts on a timeline. It sets `c.part` for the view, waits for the hydraulic stroke and pushes again for a short fit.
  - **Player.** The player uses `beginPull(r,part,key)` → `tension(0..1)` (taut at 1) → `endPull()`, like Dominator's `shift.js`, plus `attendantTake()` for items. Walking to a row no longer checks it; `c.arrivals` counts arrivals so `main.js` turns the view to the seat.
  - **After the all clear.** `lateStep()` handles late phones: the simulated attendant withdraws its signal and goes back.
  - **Conduct.** `dispatch()` marks `missedLoose` on the player's side for an open belt or a phone out. This and `prematureClear` now use `this.role`, so the unload post is scored too.
- **View.** Crew hands go to real points: the front hand is on the shoulder bar or grip when pushing, and on the webbing when yanking. `engine/people.js` crewPose takes optional `hands` contacts and is backward compatible. The player's arm reuses the inspector rig. `view.pickSeat()` raycasts harness and belt roots for mouse drags; `main.js` turns drags and held F into tension.
- **Checks.** `possessed-tests.mjs` covers:
  - the harness length, crotch lobe, pan horn and belt anchor and receiver;
  - the guided walk done hands-on at every seat;
  - a phone, short-fit, no-belt guest at the exit side, including refusals and the short pull;
  - a guest buckling unaided;
  - the simulated crew clearing every problem;
  - the late phone;
  - `missedLoose` for both posts.

  The issue rates and AI timings are game estimates. A 1200 s staff shift ran 8 cycles.

## Earlier session — Possessed seat size

- **Row spacing kept, seats resized.** The player felt the rows were too close. Measured against the seated rider in row 14 (`mKlszrH1-AQ`, 12.5 s), the rows are about 1.35–1.5 m apart, so `rowPitch` stays 1.52 m. The seats were oversized.
  - The harness hinge and grey domes moved from 1.69 to 1.48 m in seat space (`hinge` in `seats.js`), at shoulder height beside the jaw.
  - The back, rim and headrest now end about 1.75 m up, just below a seated rider's head.
  - The harness bar, grip tube, lap pads and belt tongue were refitted so their lower ends stay where they were.
- **Rider pose.** `engine/rider-pose.js` takes an optional `harness.hinge` (the default stays (0, 1.69, .105), so Demon Drop and Dominator are unchanged). Possessed passes `harnessPose` from `seats.js`.
- **Checks.** The seat test checks the back height and hinge range. The open-pad clearance uses the exported hinge. Compare side views with `view.aim` against the 12.5 s frame.

## Earlier session — Possessed hydraulic restraints and car spacing

- **Restraints.** The player corrected the mechanism to hydraulic. This supersedes all earlier Possessed references to ratchets. In `sim.js`, a partial pull holds at any point, but only a seated harness proves locked. Loss of release power stops outward travel. After restoring power, issue HARNESS RELEASE again. The pump and contact timing are simulation choices. The four former restraint clicks were removed. Keep the separate recorded dispatch contact clack in `sound.js`.
- **Train.** Compare rows 12–14 in `mKlszrH1-AQ` at 10.01 and 14.95 s. In `track.js`, `rowPitch` is estimated at 1.52 m. Keep seat transforms, row numbering, cameras, gates, attendant stops, station contacts and the shared trucks driven by the same dimensions. The station extends to clear the end rows. Its rear stator boundary follows the rear truck. The jog still starts about 11.4 m from home.
- **Motion and verification.** The last drive target is 28.8 m/s to leave room for the front truck. A local sweep of 0–28 riders at 30, 60, 90, 120 and 144 Hz completed all five climbs with at least 0.46 m beyond the outer wheel and cycle times of 61.04–61.47 s. `possessed-tests.mjs` covers wheel clearance, lane spacing, hydraulic hold, interrupted release and contact proof. Checked the side view, front aisle, Trackside, CCTV and booth in Chromium. Rebuild with `node build.cjs`, run `npm test` and `node soak.mjs 2 4`.

## Earlier session — Possessed dispatch contacts, real recordings and load fencing

- **Dispatch.** The player specified the sequence. Compare `7yQ9BDrO6I4` around 12.13, 12.87 and 17.45 s. In `sim.js`, dispatch consumes ENABLE, retracts the contacts and holds the train for 5.3 seconds. A cancelled dispatch earns no cycles, tests or riders. The launch clock starts with movement. Keep `parked` distinct from `home` so the station waits for the electrical contacts to reconnect before release. The station contact heads in `contacts.js` lift clear of the fixed car pads. Keep the moving group out of the static station batch. See REALISM.md for the estimated dimensions and interlocks.
- **Recordings.** This supersedes the earlier six-clip sound system. Possessed uses only the eight embedded MP3s in `rides/possessed/audio`. The 1× platform and POV tracks follow `train.t`, including after a pause or perspective change. The mechanical contact clack, room tone and four brief clicks are from the supplied station recording. Inward travel triggers individual ratchet teeth. The original mechanism behind those four clicks cannot be confirmed. Leave unsupported effects silent. No source videos are committed.
- **Fencing.** `loadFence` in `sim.js` keeps the row 14 barrier in `station.js` and first-person bounds in `walk.js` aligned. The ramp rail meets the other corner in `approach.js`. Keep the staff gate swing and the path into the aisle clear.
- **Verification.** Run `node build.cjs`, `npm test` and `node soak.mjs 2 4`. New Possessed tests cover prelaunch cancellation, contact proof and return, inward-only clicks, partial closure and fence bounds. Chromium checks covered engagement and retraction, the fence at the post, sample decoding, the delayed launch and seeking after pause or camera changes.

## Earlier session — Possessed crew movement, magnetic gates and final return

- **Controls.** WASD moves the current operator or attendant in first person. Shift speeds up walking, drag or arrows turn the view, F checks a nearby gate or harness, and B returns to the console or guides the attendant home. Dispatch moved from D to Space. Unload is available as a standalone shift. The existing career path stays unchanged.
- **Station.** `rides/possessed/gates.js` separates magnet release, individual leaf motion and aggregate lock proof. The physical row gates swing toward the train. Both exit leaves open toward the ramp. `sim.js` routes a guest through a leaf before the next person advances. The AI stops admitting late guests once it locks the magnets. Attendants pull the 14 load gates or the paired exit gate before their own 14 harness checks. Both return to the rear posts before signalling. A release invalidates checks. Walking off post withdraws clearance.
- **Views.** `walk.js` contains station movement boundaries. Keep its clearances aligned with `station` in sim.js and the booth door in view.js. The CCTV renders a second camera into a 640 × 360 target above the long window at up to 10 Hz in the booth. Keep the screen out of its own render pass. CCTV in the camera list enlarges the load-side view.
- **Cycle and audio.** `launch.js` removes the extra sixth turn. After the final twisted climb the train brakes to a reverse jog, then homes. The fitted curve and the exact source windows for the six MP3 excerpts are documented in REALISM.md. `sound.js` uses esbuild’s existing data URL loader for offline playback. Keep the original uploads out of git.
- **Verification.** Rebuild with `node build.cjs`, run `npm test` and `node soak.mjs 2 4`. The Possessed tests now check individual leaves, early CLOSE, both player routes, late arrivals, gate resets, booth access and reverse approach under three loads. Chromium checks include 19 panel hit targets in both views, CCTV framing, keyboard movement, both attendant controls, audio decoding and playback through the final jog.

## Earlier session — Possessed footage comparison and operator corrections

This supersedes earlier panel and queue notes. Only Possessed changed. The separate Demon Drop work remains paused.

- **Booth.** The panel, cabinet, operator and camera face the track through the long window. Keep the upper red E STOP and lower RIDE STOP distinct. White RIDE ON replaces the pump pushbutton, amber TEST replaces the old RIDE ON. Both uncovered guarded dispatch buttons share the dispatch request and indication. The player supplied the labels and layout. The momentary ride stop, lamp test, pump coupling and independent dispatch inputs are estimates. See REALISM.md.
- **Launch.** Compare `x1ILMAtjusc` at 3, 15, 18.2 and 27.55 s. `motors.js` and `launch.js` both use `geo.limFrom` and `geo.limTo`. The rear threshold has open cross-bracing. Shortening the bank required refitting thrust and brake staging to avoid stranding the train on the rear flat. Rerun the three-load timing and stop sweep before changing these.
- **Station.** Compare the backward pass at 27.5–29.1 s and `mKlszrH1-AQ` at 38 and 83 s. `queue.js` owns the route. `approach.js` builds the covered turn, silver returns and orange approach. Keep gate openings and the path aligned. Midday shifts include guests already walking. `station.areas` defines two low gated posts. The operator still needs load-side ENABLE. The two exit leaves now route guests around the centre upright toward the ramp alongside the booth.
- **Train.** Compare Trackside with `mKlszrH1-AQ` at 10.6 s. `seatKit().belt` mirrors the strap and clasp at the outer edge of each bucket. `x.belt` animates between the rim and the closed harness. The harness lock remains the sensed contact.
- **Checks.** Build with `node build.cjs`. Run `npm test` and `node soak.mjs 2 4`. Possessed tests cover 360 stop points across three load cases, belt travel, the queue route, panel actions and full seat exchanges. Chromium checks covered all 19 controls in both views, selectors, E-stop/reset, ride stop, terminal zoom, F1–F5 and occupied station views.

## Earlier session — Possessed station, train and 3D controls

Built on Claude’s `1dbd030`. This pass is confined to Possessed. The paused Demon Drop work is separate. The published ride dimensions, launch timing, masses, two rear posts and load-side ENABLE are unchanged.

- **Station.** `rides/possessed/station.js` builds the yellow girder, stiffened box, canopy, grey roof wings, joists, cable trays, lights, gates, raised walkways, cubbies and ramp. The corrugated booth, block building and light curtains live in `view.js`. The rigid parts are instanced. Never batch a moving gate or the operator panel into the fixed geometry.
- **Footage.** In `mKlszrH1-AQ`, compare 10–15 s for the Y-shaped frame, domes, lap grips and wheel packs, 17–26 s and 81–85 s for the booth and exits, 38 s for the exterior and 51–61 s for the opposite view. `7yQ9BDrO6I4` shows the seated side profile. `x1ILMAtjusc` shows the sightline out of the front row. Use Platform, Trackside, Front seat or the existing debug camera. The media files are not bundled.
- **Train.** `seats.js` builds a reusable bucket and a separate restraint in the shared rider pose coordinates. Steel and plastic are merged separately. The eight wheel assemblies sample the track at the car joints, with wheel bolt circles turning from signed travel. `view.js` keeps the open truss inboard of the running rails and stops it at each end of the station girder. The dark strip on the spine is still a simplification.
- **Station logic.** The exit selector operates both orange leaves. Guests put bags in individual cells, collect them from the same positions and wait before the ramp if the gate is shut. The AI waits for `collecting` and `leaving`. An attendant check pushes a harness the rest of the way down. A gate request inhibits dispatch immediately. A held jog releases when the window loses focus.
- **Operator.** `panel.js` builds one 3D panel in millimetres and reuses it for the booth and the side view. Both raycast the same controls. `desk.js` holds the labels, lamp logic and dynamic monochrome screen. Use Enlarge, PanelView and the top row of blue F keys. The keypad and lower function row are modeled for appearance only. For current dispatch controls see the latest session.
- **Checks.** Run `node build.cjs`, `npm test` and `node soak.mjs 2 4`. `possessed-tests.mjs` now exercises a full 28-bag exchange, the lamp and gate interlocks, restraint travel and seat geometry. Chromium checks covered both desk views, the 18 panel locations, emergency reset, both gate selectors, F1–F5, terminal zoom and occupied train views.
- **Open estimates.** The exact station distances, operator terminal model, lamp timing, wiring, suspension details and park background are reconstructed. Verify the twist and the plate layout with more close-ups before changing the track fit. The switchback queue, individual guest interactions and movement around crowded gates could use more work.

## Earlier session — Possessed, the third ride

- New ride in `rides/possessed/`: `track.js` (geometry solved from the published length and height; `frame(s)` gives the rail centreline, tangent, up and lateral vectors with the front spike's roll), `launch.js` (the multi-pass LIM program and train physics, `Launch` with phases idle, launch, return, creep, stopped, coast), `sim.js` (station operations: 14 row lanes, seats with hydraulic harness travel and lock, gates held shut while away, crew checks and signals, dispatch inhibits, faults, E-stop recovery, the simulated operator), `queue.js`, `day.js`, `shift.js`, `desk.js` (PanelView graphics and lamps), `panel.js` (3D desk), `view.js`, `main.js`, `sound.js`, `page.html`. Built to `dist/Possessed.html`; linked from `index.html`. Tests in `possessed-tests.mjs` (in `npm test`).
- The launch is fitted to the player's front-seat POV (`launch.js` header lists the measured apex times). If you change the track or masses, rerun the fit: the tests check the first climb (6.75 s ± 0.8), the pass times (8.3–9.5 s), the top speed (64–70.5 mph) and that the lead car stays on the track for 0, 14 and 28 riders.
- The desk copies the Vertical Velocity desk photo the player supplied (same model). The later Dorney Park corrections above supersede the original dispatch layout.
- **Career.** `rides/possessed/ride.js` registers posts `po.att` and `po.op` (training order after Demon Drop), `targetInterval` 120 s (the crew's pace with a full line: about 59 s of ride plus a minute to swap). `rides/index.js` imports it, so the career path is the same on all three pages. The sim keeps the counters `engine/career.js` reads (`denied`, `stats.busyIntervals`, `served`, `wait`, `riderStats`). `handover(role)` and the getters `postFree` (train home, nobody on it) and `dayDone` drive rotations. That window opens every cycle, at most about 3.5 min apart.
- **Attendant flow fix.** `groupBoarded` waits until both gates are shut, nobody is boarding and every guest is seated. The simulated operator opens the entrance only while an empty seat's harness is still up. If the crew has already closed the empty harnesses with guests still waiting, it presses HARNESS RELEASE again on an empty train.
- **3D from the video close-ups.** Possessed's 3D model was rebuilt from the off-ride and POV close-ups:
  - **Cars:** a magenta spine with a portal leg per row, arches between the legs, yellow-tipped feet and row numbers.
  - **Seats and harnesses:** seats mounted on the legs, grey domes beside the head. The open angle of `harnessOpen` (2.2 rad) is passed to `poseRider` as `turn`.
  - **Bogies:** at the car joints. The chord tubes moved inboard of the rails so the road wheels clear them.
  - **Station front:** the corrugated booth with a rounded corner, light curtains, the drop-off mat, gravel, and the vertical aqua I-column corridor with catwalks.
  - **Spikes:** pull-ups from the NoLimits Impulse model (track.js `pullups`), towers about 60% of the way up (a ladder A-frame at the twisted spike, an inverted-Y column at the straight spike), the twist above the tower, square tops.
  - **Debug camera:** `view.aim(from, at, fov)` fixes the camera for comparison shots.
- **Player-confirmed procedure.** Two attendants, each with a gated post at the back of the platform (the end away from the booth). The load-side post has the dispatch ENABLE, so the desk keeps only its photographed controls. Harnesses are hydraulic and lock on their own, the bins are on the exit side, and the all clear is a thumbs up. The desk labels follow the later panel corrections: TROUBLE RESET, white RIDE ON, amber TEST.
  - In `sim.js`, `station.areas` and `station.post` give the gated areas and standing positions.
  - `enable()` and `enableBlocks` handle the enable. `deskStep` drops the enable when the ready state breaks, and `dispatch` consumes it. Inhibits end with `NO DISPATCH ENABLE`.
  - `reset()` (RIDE RESET) re-arms after an E-stop (`desk.latched`). `rideOnPress()` sets `desk.rideOn`. `troubleReset()` clears faults whose cause has gone.
  - The simulated load attendant presses ENABLE 0.8 s after both thumbs up. The simulated operator waits 1.2 s after the enable before it dispatches.
  - The player attendant's ENABLE (E, or the yellow button) calls `attendantEnable()`.
  - The semantics of RIDE ON and ENABLE are estimates, listed in REALISM.md.
- Not yet: rider issues, a guest view.
- **To confirm with the user:**
  - what RIDE ON really does (modelled as switching back on after an E-stop or power-off);
  - whether ENABLE is a press or a hold, and whether it times out;
  - the exact post positions;
  - the first climb's height.

## Earlier session — Demon Drop operations

- No radio between the booth and the platform (user rule). The guest-exit release request, the operator's "repeat the signal", the simulated operator's restart check and the relief handover were filed as `radio()` calls from Platform or Booth, so they appeared in the maintenance phone log. They now go to the platform `feed`; the operator still sees the release request in the status line. `radio()` stays for Maint, Park Ops and Lead (supervisor) calls only.
- The Post view in the Watching the crew role looks through the load attendant's eyes, but that body was still drawn, so the camera sat inside the head (a skin-coloured screen). `view.js` now hides the side-0 crew figure in Post for every role but the operator.
- `dd-replay.mjs` stall metric: it counted from the last dispatch even while maintenance was working, so a long repair turned into "stall" seconds the moment the technician left. With the all-three-cars restraint release, the recovery after a repair (stuck riders come back, wait for the third car, unload, then the empty proof run) pushed the Faults scenario over the 90 s limit on 5 of 12 seeds. It now counts from the later of the last dispatch and the end of the last repair, wind hold or closure. Seeds 1–13, 83, 421 and 2010 all show 0 stalled seconds.
- New `dd-tests.mjs` guards for the user's standing rules: no Platform or Booth calls on the phone log (`radio` carries only Maint, Park Ops, Lead and Scenario), no lightning in the PLC fault list during a storm, and no crew in a moving car's path through the station.

- **Side desk render.** The user does not need the 2D side render of the desk when working the 3D desk. A `Panel` button in the operator console heading cycles Auto (hidden in the Post view, shown in other views), Always and Hidden, stored in localStorage `ddDeskPanel`. Enlarge panel still shows it. The PA, maintenance phone and shift log stay in the sidebar.
- **Short train after a fault.** The user confirmed that when a fault holds the third car of a returning train (for example a short stop in the brakes), the operator releases the cars already in the station by hand with RESTRAINT RELEASE rather than wait. `sim.heldUp` is true when no car is pulling in, fewer than three cars are held, a freshly returned car is still latched, and maintenance is out or a fault (other than wind) is active. The simulated operator then releases fresh cars 6 s after they stop; the status line tells the player operator to do the same. Test: "Manual release of a short train".
- **No single riders.** The user (a Demon Drop operator) confirmed Demon Drop does not call single riders forward to fill seats. That feature was added and reverted; do not reintroduce it. A party that leaves a seat empty rides with it empty.

## Earlier session — Demon Drop gates wait for the train

- A shift trace showed the crew opening the entry gates as soon as the first car of an empty train stopped, while the next two were still rolling into their positions. `sim.arriving` is true while any car in `return` mode has a load position assigned. While it is true:
  - The simulated crew keeps both gate sides shut, and closes an open entry gate (after boarding finishes).
  - The player attendant who opens the entry gate gets the new `gateMoving` write-up (4 points, `engine/conduct.js`).
  - The status line reads "Cars pulling in".
- New test "Gates held until the train is in". `npm test`, the replay and the soak pass. Replay Busy: 45 dispatches, 173 riders (was 188); the other scenarios are within random variation.
- The user confirmed that pushing a harness down a click is routine and needs no fist. `check()` no longer sets `x.issue` for a push. A loose article taken to the bin, or an assistance case, still does, so the crew's and the player's fist follow only those.

## Previous session — Demon Drop lowering tilt section, gate rows, automatic release, teak deck

Started from `b1f33e3` on main (the release-bay session below). These four changes answer the user's direct description of the real ride and supersede the earlier return mechanism where they differ. [Return](docs/demon-drop-return.png).

- **Return.** The user (a Demon Drop operator) described this sequence: the car goes past the tilt section; the track drops toward the station at an angle (the track does not swing down with the car); and the car goes down that angled track, tilting upright on a mechanism as it goes. It matches the side-profile animation HJBuQ_APx2g, the park stills ElZlpXTMnvQ and p4n_HVYL_pc (a black angled section girder on teal framing beside a ladder) and the park Short eGqKYEH7YIs. The fixed diagonal channel, the withdrawing switch blades and the level push-back are gone.
  - `sim.js`: the tilt section is the last 6 m of the runout, hinged at its outer end (`geo.tiltTop` = `runEnd`). It lowers to 45° (`tiltAngle`), with its foot at `tiltFoot` on the pre-station track.
  - Phases (`geo.transfer`): `out` (onto the end tyres, `overrun` = car height + 5 cm, so the whole car is past the hinge), `settle`, `lower` (the section drops; the `tilt` event), then `down`.
  - In the `down` phase (the `reverse` event), `descentPose(s)` moves the car from the end tyres to `landX` and turns it from π/2 to upright. At every point it rests on the runout, the incline or the lower track. A test samples the hull at 1000 poses: no float or penetration beyond 1e-6 m. The descent waits for room on the lower track.
  - `geo.setDown` is where the floor first stands on the lower track (the `setDown` event). `this.tilt` is the section, from 0 (up) to 1 (lowered). The empty section rises over 5 s once the car is clear, and home proof is unchanged.
  - The tilting linkage on the car is not documented publicly: the model rotates the cabin smoothly about its resting edge.
  - `view.js`: the `tilt` group is hinged at (`tiltTop`, `railY`). It carries the twin rails, the trusses, the centre girder, the last two fin-brake caliper pairs (x > 44 m) and the pickup drive. It also has two hydraulic cylinders tracked each frame, a torque tube on pedestals inside the side catwalks, and a seat for the free end. The fixed runout ends at `tiltTop − tiltLength` (44 m), and the last portal moved from 45.4 m to 43.6 m. The catwalks, receiver tank, end tyres, ladder and end stop are kept.
  - `sound.js`: the tilt cue sits at the middle of the section.
  - `landX` is now 43.76 m (was 46.75 m). `brakeRun` stop positions are unchanged.
- **Gate rows.** The user said guests should wait at the gates for their train, not back at the queue. The grouper now takes each group from the queue head (`this.rows[k]`). It walks them along a real route (`platform.js` `toRow`, `rowWalk`, `rowSpot`) to stand two abreast, two deep, outside entry gate k.
  - An empty car's gate is filled first. The family-split rule moved here.
  - Boarding takes only `rows[k]` into car k, after the group has arrived. `approach()` now starts from the guest's place in the row.
  - The simulated attendant opens the entry gates once every empty car has its group, or the line can supply no more.
  - No seat checks start while a group could still board an empty car. Rows do not form during test cycles or weather holds. Closing waits for guests at the gates.
  - `passenger.js` reports the phase 'At the gate'. The height marker moved between the first two gates (`markerSpot`).
- **Automatic release.** The user said the restraints release automatically when the train returns, but only once all three new cars are stopped in the station. A car that arrives in position is marked `fresh`. When all three positions hold stopped cars and station drives run, every fresh car unlatches together (`unlatch`, the record `RESTRAINTS AUTO RELEASE`). RESTRAINT RELEASE still works by hand for a car left locked or a guest exit. The crew AI no longer presses release for fresh cars. The Unloading hint and README say so.
- **Station floor.** Teak-toned planks across the platform (canvas texture, RepeatWrapping, world-mapped at 2.24 m), from the user's description, the NyKCEfABUMM station frame and the Short. They replace board-formed concrete on the platforms, gate steps and booth stand.
- **Tests and checks.**
  - The transfer tests were rewritten for the new geometry and the descent contact check.
  - Added automatic release (no split train, no release before all three are in) and gate rows (every guest boards from their own gate after arriving; guests stand in place at closed gates).
  - Added `incidents:false` to the repeated-signal test, so random-number drift from the earlier tests cannot inject a fit refusal it does not handle.
  - The passenger-identity test now expects the 'At the gate' phase.
  - `npm test` passes. `node dd-replay.mjs 421 1800`, against `b1f33e3` (dispatches/riders):

    | Scenario | b1f33e3 | Now |
    | --- | --- | --- |
    | Opening | 48/143 | 48/145 |
    | Busy | 45/171 | 48/188 |
    | Quiet | 45/165 | 45/164 |
    | Wet | 45/168 | 45/172 |
    | Gusts | 36/134 | 33/122 |
    | Faults | 32/67 | 42/135 |
    | Closing | 21/60 | 21/65 |

  - `SEED=2322096168 node soak.mjs 2 4` passes.

## Previous session — Demon Drop release bay, inclined return and platform controls

The return mechanism described here (fixed inclined channel, push-back, withdrawing rails) was replaced in the session above.

Started from `9fda867` on main. [Summit](docs/demon-drop-summit.png) · [Return](docs/demon-drop-return.png) · [Evidence and replay](docs/demon-drop-audit.md). These notes supersede the fixed-pivot return described in older entries.

- **References.** Watch [the Dorney clip](https://www.flickr.com/photos/vjnet/9776732452/) around 6–10 seconds. It shows a car inclined under the upper run and coming upright. The camera pans between cars. Do not derive a complete cycle time from the clip. See `REALISM.md` for the front, side and underside photographs. A continuous side view covering overrun through departure would help verify the hidden switch.
- **Structure.** `structure.js` extends the grated side walks and front beam beyond the cabin. Keep the opening clear. The model still uses the overhead latch and moving guide inserts. The photographs do not identify exactly how the catch carries the vehicle.
- **Return.** `sim.js` keeps the end tyre overrun and reverse. `transferPose` takes normalized progress, moves the upper roller along an incline and solves the floor position from the cabin angle. `view.js` drives the side rails from the same pose. The `setDown` trace and audio cue precede `land` by about 0.54 s while the rails withdraw. Empty return starts after the car clears the section. Angles, side withdrawal and timing are inferred. Keep the drive stops, station stop and home proof independent.
- **Interaction.** Keep all 17 photographed controls. Operator Post has a clickable CCTV monitor. Attendant Platform has its own position selector, moving gate hit tests, harness targets and safe-zone controls. A held ENABLE releases on pointer cancellation, focus loss or departure. The red stop trips on contact. `main.js` routes actions through the same sim methods as keyboard controls.
- **Audio.** `sound.js` uses synthesized machinery and event cues. The field recording is rights reserved and is absent from the repository. `recordings.js` lets the player trim local audio or browser-decodable video in Guide → Ride recordings. The selected clips stay in the tab until reload. Do not add source recordings to the distribution without permission.
- **Validation.** Rebuild with `node build.cjs`. Run `npm test`, `node dd-replay.mjs 421 1800` and `SEED=2322096168 node soak.mjs 2 4`. New tests cover continuous guide travel, set-down before release, one touchdown across a stop and a hands-on seat check followed by return to the pen. Browser checks used Chromium with `?debug&quality=fast`, including a WAV and MP4 decode, clip trimming, pause and restore, the attendant controls and loaded-car views.

## Previous session — Demon Drop braking, guest view and station PA

Started from `ccd9e65` on main. [First-person screenshot](docs/demon-drop-rider.png) · [Updated accuracy review and replay](docs/demon-drop-audit.md) · [Player guide](README.md#demon-drop).

- **Motion and hardware.** `rides/demon-drop/brakes.js` shares fin geometry and jaw positions with the cabin and track. Each 60 Hz step integrates six slices of overlap, drag, estimated clamp force and thermal loss. The car actually stops before powered tyre drive takes over. `geo.stopAt` is the pickup threshold. Use `braked` and `c.stopX` for the physical stop, then `pickup` for reaching the drive. A simulated excess clamp causes a short stop. Service recovery also needs drive power. Tyres now have forks, axles and drive housings. The hinged centre carrier clears the lower track at set-down. These internals, the force law, thermal behaviour and restart timing are inferred game mechanics.
- **Guests.** `platform.js` owns the routes and the gate sweep. A closing gate waits for someone in its path. Guests behind the crossing wait outside. Keep the marker decision disabled until `marker.at` is populated. A refusal leads back to the midway. Unloading guests continue in `departures` after clearing their seat. `passenger.js` locates a person by ticket through all of these transitions. Guest mode uses the staff simulation. Operator and attendant can switch to Guest without handing off their own job.
- **Views.** Follow and Ride support one physical vehicle and any seat. Guest follows a visitor, then picks the next when the visitor leaves. Before each draw, restore the previous rider's full mesh. `riderBody` shares the skinned attributes and removes head and neck triangles only for the local rider. Check the summit, transfer and gate crossings after changing eye position or seat origins. Surrounding paths, wooded ridges, midway visitors and sunlight are illustrative.
- **Booth.** Preserve the 17 photographed controls. The PA, captions, Mute, Expert and camera options live outside the desk. Regenerate the six original clips with `python3 rides/demon-drop/pa/generate.py` using FFmpeg with Flite if the script in `pa/messages.json` changes. Rebuild for offline use. A cooperative guest may stow property or finish pulling the harness after a reminder. Never grant a seat check through the PA. Pause and window focus loss withdraw the attendant's held enable. In crew-run roles the simulated operator acknowledges a restart only after maintained stops clear and a check delay. The player operator remains responsible in booth mode.
- **Regression.** Run `node build.cjs`, `npm test`, `SEED=2322096168 node soak.mjs 2 4` for Dominator, and `node dd-replay.mjs 421 1800` for Demon Drop. Also ran the replay with seeds 83 and 2010. The 21 scenarios passed, including the six-vehicle opening check and closing sweep. Seed 421 busy produced 45 dispatches and 171 riders in 30 simulated minutes. Stops ranged from 46.44 to 46.64 m in that run. Compare traces before changing the brake constants. Local Chromium checks covered the desk, PanelView, 390 px mobile layout, maintenance, view selectors, guest journey, PA and loss of focus. Ship the rebuilt `dist/DemonDrop.html`.
- **Limits.** Use the evidence register in `REALISM.md`. The 60 ft fall in about two seconds and loading of three cars are supported by public descriptions. The simulator's 1.95 s fall and 52.85 mph peak are calculated. Continuous measured footage, service documentation, brake data, actual PA recordings and the controls program remain unavailable. The highest-value next check is a timed comparison of all vehicles at the lift, pickup and tilt, with the camera positions and dates retained.

## Previous session — Demon Drop circuit, guests and service

Built from `683d260` on main. Read the [accuracy review](docs/demon-drop-audit.md) for the disposition of the 43 priorities, reference links, simulated timing trace and outstanding work. [Return camera](docs/demon-drop-return.png) · [Desk](docs/demon-drop-panel.png).

- **Evidence.** The park confirms the elevator, unannounced 60 ft fall in about two seconds, pullout to the rider's back and 48 inch minimum. The 2010 NewsPlusNotes report confirms three-car loading. Coasterpedia describes this Intamin product. Preserve the supplied station, desk and return descriptions. No continuous six-car footage, as-built dimensions, controller program or service manual was available. Never treat the estimated lift pacing, transfer hardware, MANUAL behavior, failures or crew procedures as verified park data.
- **Motion.** `motion.js` fits a rigid chord to both guide packs, tabulates arc length at the estimated center of mass and integrates gravity and drag. In `sim.js`, `geo.curve` is the floor reference quarter arc. Use `geo.level` for the trailing roller clearing the curve. Brakes begin after that at x = 14 m. A short stop loses speed before pickup. Powered pickup waits on ride drive power. The next hoist waits for the previous car's reversal. The shared `tiltAngle` solves a damped cylinder stroke. Keep the frame down until the landing car leaves, including during STATION STOP, then require 150 ms of home confirmation.
- **View and audio.** The lower tower opening, summit guide inserts, overhead traverse, cradle, hoist ropes, counterweight, latch, fin brakes, reversing tyres and tilt rams are illustrated in `view.js` and `structure.js`. `cabin.js` shares guide locations with motion. Check Platform and Return views after editing supports or trees. Demon Drop requests early decoding of passenger textures via the shared people module. Rider reactions, contact sounds, moving stereo sources, camera motion reduction, wet surfaces, midway scenery and a responding technician are local to Demon Drop.
- **Operator.** Preserve all 17 physical desk controls, their shortcuts and the desk photo layout. Shift log & maintenance is outside the desk. It shows vehicle numbers independent of bay numbers, test coverage, gate and tyre use, property and work orders. It also allows handoff, a request to repeat a signal, fictional sandbox faults and control power loss. The PanelView alarm history has separate occurrence, acknowledgement and clearance times. Keep guest incidents off the PLC.
- **People and service.** `sim.js` models staggered boarding, party spacing, remeasurement, loose items after clear, refusal, obstruction, fit and exit decisions. Hands-on cases use `service.js` for travel, inspection, parts, repair and verification. A new defect invalidates an in-progress proof. Check the remaining riders back in and cycle empty cars until the verification car returns. Opening records four checks per vehicle. The final sweep accounts for property. These features are fictional gameplay. `incidents:false` is for scripted tests which cannot answer prompts.
- **Validation.** Run `node build.cjs`, `npm test`, `SEED=2322096168 node soak.mjs 2 4` and `node dd-replay.mjs 421 1800`. The soak is for Dominator. Demon Drop has separate checks in `dd-tests.mjs` and the seven-scenario replay. Busy replay gives 48 station dispatches and 186 riders in 30 simulated minutes. Vertical fall is 1.95 s. Compare the replay with actual timed footage before changing the estimated 52.85 mph peak or hang duration. Park updates use the 60 Hz simulation clock at 10 Hz so playback speed does not change arrivals. Rebuild and commit `dist/DemonDrop.html`.

## Previous session — Demon Drop operator desk

Built on the quarter-turn tilt revision at `625bfcd`. [Current panel screenshot](docs/demon-drop-panel.png) · [43 proposed realism improvements](docs/demon-drop-realism.md). These proposals are a backlog. The next priority is a measured six-car circuit, including tyre reversal, the tilt and the empty return.

- The player’s photo still defines all 17 controls. Keep the 3–2–1 layout on both sides of PANELVIEW ENABLE. `hardware.js` provides positions and keyboard bindings. In `desk.js` both cameras use the same physical model and touch regions. The side view uses an angled perspective and independent layer 1 lighting. Raycasts also catch the sides of the guards and key tag.
- Rockwell 2711P-UM001K-EN-P confirms the touch-only PanelView Plus 1000 has a 329 × 248 mm front, 211 × 158 mm screen and 640 × 480 pixels. This supersedes the older dimensions below. The painter scales its logical 800 × 600 layout to the native bitmap. Only Login has a photo reference. The I/O page now shows tilt occupancy and home. REALISM.md links the manual.
- `engine/ab800t.js` has revised guards, green dispatch lens assemblies, the hanging barcode tag, lockout handle and optional E-stop pull ring. Only the operator desk uses that ring. Exact catalog suffixes, travel, sounds, lamp timing and control logic are estimates. Dominator uses its own hardware copy.
- Pointer contacts and key holds are tracked separately. Hold P or PANELVIEW ENABLE for touch, or click for the existing ten-second mouse allowance. Unrelated releases cannot cancel a hold. Blur, pause and job changes clear held inputs. ESTOP trips on press and needs a separate action to pull out. `sim.canReset` drives both the reset contact and its lamp. Check both attendant stops before resetting.
- Validation covers the two attendant stops and unique shortcuts in `dd-tests.mjs`. For browser checks, start an operator shift with `?debug&quality=fast`, enlarge the panel, check all control centers with `__dd.view.pickPanel`, try Login with and without P, visit all four tabs, and test the E-stop, lockout and reset. Repeat with a narrow viewport and try holding PANELVIEW ENABLE with a second touch. Build with `node build.cjs` and commit `dist/DemonDrop.html` with edits.

## Previous session — Demon Drop runout end and tilt section

- Replaced the swing-and-45°-ramp return with the sequence a Demon Drop operator described: after the fin brakes, the drive tyres take the car past the tilt section onto the end drive tyres (`geo.overrun` 2.7 m), push it back onto the section, and the section flips down a quarter turn and sets the car upright on the pre-station track at `geo.landX`. The car drives out between the section's outboard side rails (z ±1.86, outside the 1.66 m body). The empty section then swings back up over 5 s.
- `sim.js`: the `right` section now runs in seconds through `geo.transfer` {out, settle, back, flip}. `carPose` is a rigid quarter turn about the pivot (`geo.tiltX`, `geo.tiltY` = 0.6 m under the runout level). `tiltAngle(f)` is exported. `this.tilt` is 0 (up) to 1 (down). A release waits for `tilt<=0`, `sensed.tiltHome` reports the section-up prox. The flip waits for room at the landing. Events: `reverse` when pushed back, `tilt` when the flip starts (with a hydraulic sound). `geo.rampFoot` is now an alias for `landX`.
- `view.js`: the old swing, its cylinder and the 45° ramp are gone. New parts: the tilt frame (short inner rails off the fixed runout, black box-girder side rails on teal arms and trusses, torque tube on two bearing pedestals), two hydraulic cylinders that track the frame, fixed end rails with five drive tyres, two portals, a yellow end stop, and an access ladder (from the park Short eGqKYEH7YIs). The lower track extends 2.1 m past the landing.
- Tests: the transfer poses (past the section, pushed back, upright at landX), the rigid quarter turn, the footprint including the overrun, and the section returning up after the car drives off.

## Earlier session — Demon Drop track bed, catwalks and entrance

- Lower track (station and the run out to the ramp) is now a steel track bed instead of bare ties on concrete: gravel ballast, teal crossbeams on base plates, two black stringers, a black centre girder and a galvanised running plate. Track steel is darker (0x2e3133), matching the black girders in the park footage.
- Grated catwalks with toe edges and handrails line the lower track beyond both station ends; teal stairs climb beside the ramp to the run-out level, and catwalks run along both sides of the elevated run-out (as in the POV still gXMyEOwP3w0_hq3).
- Entrance pavilion at the midway end of the queue: four teal posts, a ribbed teal hip roof, the ride sign front and back, and a hazard-striped bollard (from still 8HJxVQdsbYk_hq2).
- Station details from still uEnNvHWj1fs_hq2: yellow and black hazard tape up the track-side canopy posts; white box CCTV cameras hung under both track-side fascias at the entry end, aimed along the cars (scenery only, no extra feed); car number plates high on both back posts under a round spoked guide-wheel hub, readable from behind (cabin.js).
- Car backs: brushed stainless back plate and stiffeners (as in the on-ride DO NOT TOUCH frames) between black corner posts carrying the number plates (station frame).
- Entrance pavilion roof rebuilt to the entrance footage: lower hip roof, glazed lantern, small hip cap with three finials, slatted teal frieze under the eaves, and the black "Demon Drop" sign standing on the front roof slope instead of hanging under the eave.
- Changes are in rides/demon-drop/view.js and cabin.js; no sim changes. `npm test` passes.

## Earlier session — Demon Drop matched to park videos

YouTube was allowed for this repository through a personal `dominator` environment (`www.youtube.com`, `i.ytimg.com`). Video downloads are refused by YouTube's bot check from cloud servers. The references are therefore each video's thumbnail and its stills at about 25%, 50% and 75% of the way through, for 12 Demon Drop videos (on-ride POV, off-ride and a review), 48 frames in all. What changed to match them:
- **Turquoise steel.** The tower, track structure, station steel, fence posts and rails were blue and are now turquoise. `towerC` is 0x1aa6aa; the structure.js `edge`/`deep`/`joint` and the grating are retinted. The videos read about rgb(25–45, 190–230, 190–240), and the game uses less saturated values.
- **Station.** Dark roof and trim (0x34393d / 0x2b2f33) on teal posts and fascia. The station fence has black pickets between teal posts and rails.
- **Cars.** The teal side wrap with the orange Demon Drop logo. A bright blue interior header with white bold italic "Dorney Park". Two yellow "ATTENTION! Sit Upright In Seat At All Times / Keep Head and Shoulders Against Seat" signs on the inside of the front railing, as in the POV frames. Red DO NOT TOUCH stickers on the back plate.
- **Tower-top CCTV** moved to where the POV frames show it: a white box housing with a dome lens on a teal post and arm off the top landing, just ahead of the car's front-left at rider head height, with its cable along the arm and down the post.

## Previous session — Demon Drop tower-top CCTV

- **Camera** (`view.js`, `camAt`/`camAim`): mounted on an arm off the front crown column at the −z side, ahead of and above the car waiting to drop. It looks back at the four riders' faces and clears the car on its transfer and its fall.
- **Booth monitor**: a small screen on a pedestal at the right of the desk (the car side), turned toward the operator. It shows the feed from a 400×300 render target, refreshed about nine times a second. The feed renders only in the operator's post view or the free camera. The caption is camera name and clock only (`CAM 03 TOWER TOP hh:mm:ss`), the same rule as Dominator's CCTV.

## Previous session — Demon Drop car and tower detail

- **Wind sensor** (`view.js`): a three-cup anemometer and vane on a mast above the crown. The cups turn at the rate of `s.wind`, the same reading the PanelView shows and the high-wind hold uses.
- **Lightning protection**: copper air terminals on the four crown corners. A down conductor runs on the +z column at `TX1` to an earth-rod box at the footing.
- **Conduit**: twin conduits run up the −z column at `TX1`, clamped every 1.5 m, with a pull box at each level and a disconnect cabinet at the base.
- **Car-in-position sensing**: each car carries a steel target plate on its back (`cabin.js`). Each load position has an inductive prox on a bracket at the load-side track edge.
- **Seat numbers** 1–4 on the headrests.
- **Running vibration**: a small, fast car shake that depends on section and speed. It is strongest on the drop and over the fin brakes, slight in the lift and on the drive tyres. View only; the sim state is unchanged.

## Previous session — Demon Drop opening test cycles, grouping area, station details

The player asked for any change that adds realism. What changed:
- **Opening test cycles** (`sim.js`). `new DemonDrop({testCycles})` sets the count; `newShift` sets six when the shift starts before 10:00 (the new "09:36 · Opening, test cycles" start time).
  - Each car cycles empty through the normal check, ENABLEs, all clear and dispatch before the entry gates may open (`testing`, `emptyRun`).
  - The PLC counts each empty descent at the brake run (`sensed.tests`). The PanelView banner reads TEST CYCLES · n TO GO, and the feed logs each completed cycle.
  - The operator AI does not release the checked empty harnesses while guests wait.
  - A test in `dd-tests.mjs` checks that six cycles finish with no guest aboard, then guests ride.
- **Grouping area.** The queue switchbacks start 1.6 m further out (`queue.js` `dz=3.3`), so guests walk to their gate across an open grouping area. Before, they walked through the first row of queue rails. The 48 in marker stands there.
- **Steps at the gates.** The slab runs 0.4 m past each fence, then one step down outside every gate, each edge with a yellow nosing. `groundY(x,z)` places walking guests on the slab, step or walkway.
- **Platform edge.** A black rubber strip runs along both edges, with a WATCH YOUR STEP stencil at every car on both platforms.
- **Track-end signs** stand at both ends of the track bed on both platforms: DANGER KEEP OFF facing out, NO ENTRY TRACK facing in.
- **Loose-article rack** on the unload platform between exit gates 1 and 2. It has 18 cubbies. An item the attendant takes at the check appears in the rack and leaves with its owner on exit; `binItems` now holds `{item,id}`.

## Previous session — Demon Drop station widened, full-width track, booth on the platform

The player saw the booth clipping through the cars and asked for a full-size track through the station, the booth on the platform and a wider load area. What changed:
- **Station plan** lives in `sim.js` `station={pit:1.85,fence:4.6,aisle:1.25}`. The track bed is the full width of a car (body ±1.66) plus clearance. Each platform runs from ±1.85 to the fence at ±4.6, so it is 2.75 m wide (was about 2.3 m, partly under the cars).
- **Lower track** (`view.js`): a full-width steel track from the ramp foot into the tower. It has a concrete bed, crossties every 1.15 m, two stringers under the car floor, the centre running rail and drive tyre units.
- **Booth** stands on the load platform in the back corner, away from the tower, at `[deckX1-1.1, -(fence-1.3)]`, facing the track. Its step is at the back, inside the fence. The front glass has no centre mullion, so the view across is clear. The deck runs to `front(2)+3.2`.
- **Canopy** spans each wider platform. Outer posts stand on the fence line and inner posts near the edge, with no inner post beside the booth. A plain fascia faces the track.
- **Queue, marker and lamps** outside the load fence moved out by `qz` (1.7 m); see `queue.js` `dz`.
- **Attendants** walk a lane at z ±3.0, straight out of their pen gate. They check a seat standing on the car's own floor in front of it, entering from their own side as guests do (`checkPoint`). The pens are smaller, inside the platform, between z ±2.3 and ±3.75.

## Previous session — Demon Drop station layout, two attendants, PanelView size

The player described the real station and asked for a correctly sized PanelView. What changed:
- **PanelView Plus 1000 proportions** (`desk.js`): bezel 340 × 290 mm, inner frame 244 × 204, visible screen 211 × 158 (10.4 in, 4:3). The hook-and-loop strips, corner screws and name strip follow the bezel.
- **Track through the station** (`view.js`): the cars sit on a guide rail in an open trench between two platforms. Load side is −z (queue), unload side +z. Nobody walks across the track; position marks are on the platforms only. `sim.js` exports `trench`, `laneZ` and `checkPoint(k,i)`, which keeps attendants on their own platform when checking seats.
- **Operator booth** in the back corner of the load side, farthest from the elevator (`boothAt`, yawed to face the track). One step up (two rises) at the open back with a handrail, plexiglass on the front and both sides, half walls, no door. The camera eye is `booth.localToWorld(V(.2,1.52,0))`.
- **Two load attendants** (`sim.crews`, side 0 load, side 1 unload). Each checks two restraints on every car: side 0 seats 3 and 4, side 1 seats 1 and 2 (`sideSeats`). `crew`, `signal` and `signalAt` remain as compatibility accessors.
- **Safe zones** at the front of each platform near the elevator (`zone`, `zonePoint(side)`): yellow pen with a swinging gate and a pedestal holding an 800T ENABLE and an ESTOP. ENABLE only holds inside the zone (`enableHold`); walking drops it. ESTOP is `attendantStop(side)` and trips the ride. The ENABLE lamp flashes when that side is checked and is steady while held.
- **Dispatch permissive** adds `enables` (both ENABLEs held). Before dispatch both attendants return to their zones, hold ENABLE and give a thumbs up. The HMI Cars page shows ATT ENABLES; the I/O page shows LOAD/UNLOAD SIDE ENABLE and ESTOP OK; the banner names a side whose ESTOP is in.
- **Attendant role** plays the load side: seats 3 and 4, Z walks to the safe zone, N holds ENABLE (click latches), X is the E-STOP. The AI partner works the unload side and the exit gates.
- **No station video or layout was reachable** from the build environment, so the layout follows the player's description; dimensions are estimates.

## Previous session — Demon Drop desk fully 3D, no image

The player rejected the printed-sheet desk and the 2D overlays and asked for the Dominator's standard. What changed:
- **No artwork image.** The printed sheet (`plateCanvas`) is gone. `desk.js` builds the desk from the following:
  - a pale grey steel face
  - raised, bevelled enamel panels: green columns and car row, red key block, yellow E-stop block, with an orange-peel bump
  - one sharp text decal per legend
  - fuzzy hook-and-loop strips
  - a moulded PanelView Plus 1000 with corner screws
- **No HTML on the desk.** The 17 HTML buttons and the HTML PanelView are removed. `console.js` now only provides the canvas for the side render and the lamp logic.
- **Clicking.** `main.js` `deskInput()` raycasts the 3D model in both views:
  - the station view, via `v.pick`
  - the side panel, via `v.pickPanel` through the orthographic camera
  - Press and release on the same control operates it.
- **The PanelView application** is drawn on the 3D screen at 800 × 600, in FactoryTalk View ME style:
  - Login, as in the photo.
  - Main: tower zones, cars 3·2·1 with four seats each (CLSD, LOCK, OPEN), gates, mode, park enable, alarm, ride and station, and a status banner.
  - Cars: a dispatch permissive checklist for each car.
  - Alarms: a timestamped log.
  - I/O: inputs and the seat latch and closed switches.
  - Touch keys run along the bottom. Every value shown is sensed.
- **PANELVIEW ENABLE.** Touch needs it held (P). A click enables touch for ten seconds, and each accepted touch extends that. A touch without it shows "TOUCH DISABLED" on the screen.
- **Booth camera** is closer and steeper, so the desk fills the view, as on Dominator. The cabinet no longer pokes through the sloped top.
- **Checked in Chromium.** ESTOP clicked on the side panel trips the ride. ENABLE, then Login, then Cars switches pages. A dispatch dome clicked in the first-person view dispatches.

## Previous session — Demon Drop operator booth, first-person desk and station

The player compared the Demon Drop desk with the Dominator booth and asked for the same standard, plus a station that matches the real ride.

- **Desk** — `rides/demon-drop/desk.js` is in millimetres (`SHEET` 800 × 440, `toMM`). It has 800T hardware at 1.15× from `engine/ab800t.js`, laid out to match the photo:
  - keyless OPERATION MODE cylinder
  - PARK RIDE ENABLE key on a split ring with a spare key and a barcode tag
  - red rotary E-STOP LOCKOUT on its yellow base
  - ESTOP inside a tall chrome collar
  - chrome-guarded lamps, jumbo DISPATCH domes, flush PANELVIEW ENABLE
- **PanelView** — a 3D grey bezel. Its LCD is a canvas (`screenPainter`) that repaints the same login, main, cars and alarms pages as the HTML screen.
- **API** — `createDesk()` returns `{frame, update(s,lights,keyed,pressed,page), pick(ray)}`. Invisible hit discs carry each control's label.
- **Booth** — in `view.js`, a raised operator booth past the exit end of the platform, looking back down the station: blue clapboard half walls, white trim, a shingled hip roof, a lamp, the maintenance phone and the white sloping desk. The Post camera for the operator is first-person from the booth: drag to look, scroll to zoom.
- **Clicking the 3D desk** — main.js raycasts the desk with `v.pick`. Press and release on the same control clicks its HTML button. The screen is touchable only while PANELVIEW ENABLE or P is held. Hover shows a pointer and the label.
  - Verified in Chromium: hover labels ESTOP, LOCKOUT, DISPATCH and PANELVIEW ENABLE; clicking the lit DISPATCH CAR 2 dispatched car 2; clicking ESTOP tripped it.
- **Side panel** — the same 3D desk rendered straight on (`renderPanel`).
- **Station** — from the player's tower photo: a blue canopy with a deep fascia, white cornice and dentil course, blue posts with curved brackets, a corner turret with a pyramid cap and finial, and a white dome skylight. The queue has black iron fencing with square pickets and blue capped posts, and globe lamp posts that glow at night.
  - The layout, dimensions and lamp positions are a reconstruction; see REALISM.md.

## Previous session — Demon Drop desk in 3D

The operator desk is now 3D, built like the Dominator's. `engine/ab800t.js` models Allen-Bradley 800T 30 mm operators in millimetres, using the same profiles as the Dominator booth (`rides/dominator/booth.js`, Rockwell 800-TD009): gasket, polished bezel, knurled locking ring, pierced finger guard and prismatic lens for the illuminated pushbuttons, a flush black button, a jumbo illuminated mushroom, the red twist-release E-stop, keyed selectors with the key in (the park key with its tag), and the red rotary lockout handle on a yellow plate. `setLamp`, `setPressed` and `setTurn` drive them. `rides/demon-drop/desk.js` lays them out on Codex's printed sheet (`plateCanvas()` in hardware.js; the 2D hardware painter is gone), with a raised PanelView Plus 1000 housing and raised velcro strips. The station desk and the panel beside the view are the same object: `view.renderPanel(canvas)` renders it straight on with an orthographic camera on layer 1, into `#ddPlate`, under the existing click targets and the live PanelView screen. Scale: 1.6 sheet units per millimetre, taken from the hardware spacing on the photo; the real desk was not measured. `booth.js` still has its own copy of the 800T profiles; moving it onto `engine/ab800t.js` would remove the duplicate.

## Previous session — Demon Drop photo references and operation

Built on `ba6b817`. The player supplied the Demon Drop desk, two cabin views and three tower views and asked for the entire simulation and panel to be improved. This supersedes the narrow 3D brief below. The shared engine and Dominator are unchanged.

- **Desk** — `rides/demon-drop/hardware.js` defines the 17 physical controls once. Its 1200 × 660 drawing coordinates drive the HTML hit targets and 3D switch faces. Keep the dispatch and restraint-release rows in **3, 2, 1** order. `console.js` uses separate contacts and lamps for each position. The operator can enlarge the desk, hold P for touch or tap PANELVIEW ENABLE for five seconds. The exercise controls and maintenance phone stay outside the physical desk. Only the login screen is visible in the supplied photo. Main, Cars and Alarms are inferred.
- **Ride model** — `cabin.js` batches the rigid shell and four individually hinged hoops and supplies its own grip profile to the shared pose solver. `artwork.js` draws the lettering. `structure.js` builds the lattice, landings, zigzag stairway, drive deck and sign. `surrounds.js` supplies the nearby coaster silhouette and shed. `view.js` attaches these to the track and animates the cradle, gates, actuator, passengers, attendant and station lighting. Follow and Ride keep the same car when switching between them. `sound.js` synthesises the mechanical soundscape.
- **Operation** — `sim.js` owns gate travel and proof, the loaded and empty lift cradle, brake onset, ramp travel and the attendant's route. A waiting car stays outside the cradle path. A released car finishes braking during a stop. `day.js` now checks all six vehicles at closing. Empty cars blocking the last passengers move through the normal check, all-clear and dispatch sequence. An attendant can check empty open seats with K or the seat grid.
- **Tests** — run `node build.cjs`, `npm test` and `SEED=2322096168 node soak.mjs 2 4`. The soak targets Dominator. `node dd-tests.mjs` is the Demon Drop regression suite including the 30-minute crew run, control layout and lamps, gate travel, lift stop, braking, restart, palm-to-hoop geometry and partial final group. Use `dist/DemonDrop.html?debug&quality=fast` and `__dd.view` for camera checks. Rebuild and commit `dist/DemonDrop.html` with source changes.
- **Verification** — build, full suite and seeded soak passed. The seeded 30-minute Demon Drop run dispatched 54 cars with 209 riders and reached 52.1 mph. Chromium checks covered the login screen, three PanelView pages, ESTOP reset, both starts, desktop and mobile layouts, the operator sightline, a loaded cabin, tower, ramp and low-light station.
- **Limits** — see REALISM.md. The six supplied references are photographs in the conversation. No control program, ride drawings, recordings or operating manual were supplied. Verify switch logic, exact timings, vehicle liveries, station arrangement and unseen screens against better references when available. Hardware GPU frame rate remains unmeasured.

## Previous session — Dominator seat and restraint update

- Built on Claude's shared engine and Demon Drop console commit `e206da1`. The Demon Drop 3D brief is in the next section. No changes to Demon Drop source, its console or its simulation in this pass.
- `rides/dominator/seat.js` builds the fixed pan and back, moving padded harness, grip tubes, pivots, belt receiver and loose buckle. Geometry is combined by finish and reused across both towers. The black moulded shapes follow the player's two-seat reference and William Brach's Dominator photos. See REALISM.md for links and unverified dimensions.
- `rides/dominator/world.js` keeps the inspection hit areas separate from the batched hardware. Belt webbing, pickup, tug, buckle path, release and prompts now match the dark centre belt. The seat number sits to the left of the hanging belt.
- `engine/rider-pose.js` accepts an optional `harness` object with `gripCentre(side)`, `gripAxis()` and `tongue(progress,side)`. Return fresh vectors because posing rotates them. Dominator supplies its own from `seat.js`. The previous positions remain the default for Demon Drop. Both offline pages rebuild because they include the shared engine.
- `people-tests.mjs` checks both sets of hand targets for every guest build. It also checks the grip meshes at four hinge angles and the belt's fit in the receiver. For visual checks, inspect the open and closed seats and the riders' grip on the exposed steel from the platform.

## Previous session — the real Demon Drop console

The player sent a photo of the real Demon Drop operator desk and said the 3D structure does not look like the ride. This session rebuilt the console to match the photo. The 3D overhaul is handed to Codex below.

### The console (done)

- `rides/demon-drop/console.js` (new): `consoleHTML`/`consoleCSS` for the desk as photographed. `lamps(s)` gives each lamp's on/flash state. `panelView(root,{enabled})` is the PanelView Plus 1000: login screen, then Main, Cars (per seat LOCK/CLSD and the missing permissives) and Alarms. It takes touches only while PANELVIEW ENABLE is held. The desk has no gate or restraint-lock buttons, so none are added.
- `rides/demon-drop/sim.js`: console state `estop` (maintained), `lockout`, `tripped`, `parkEnable`, `mode`, `rideOn`, `stationOn`, `alarm`. `run` = power, park key and not tripped. `rideRun` drives the lift, top and swing section; `stationRun` drives the station track. A released car always finishes its drop. Commands: `estop`, `lockout`, `reset`, `ack`, `parkKey`, `mode`, `rideStart`, `rideStop`, `stationStart`, `stationStop`, `release` (per car, k) and `dispatch` (per car, k). The gates are the attendant's: `gate('entry'|'exit')`. Harnesses are guest-pulled ratchets: they lock past the first click, and the switch reads closed only at the last; a quarter of guests stop a click or two short until the attendant's check. `setEnable`, `lock` and the DISPATCH ENABLE are gone. Maintenance takes a short-stopped car before other faults. Only one harness-switch fault is active at a time.
- `rides/demon-drop/main.js` + `page.html`: keys O, K (keys), A (ack), F (reset), X (estop), L (lockout), Z/C (ride), V/B (station), 1/2/3 (dispatch car 1/2/3), Q/W/E (release car 1/2/3), P (hold PanelView enable), T (phone). Attendant: G/U (gates), K (next check), H/J/S (signals), I/R (height). The guide text is rewritten.
- `rides/demon-drop/view.js`: the 3D desk at the operator stand is now white with the green sheet drawn on a canvas like the photo, and 12 lamp lenses follow `lamps()`.
- REALISM.md lists the photo as a source and every behavioural assumption (the photo shows labels, not behaviour).

### Verification

`npm test` passes. `dd-tests.mjs` is rewritten for the real console: the operator procedure (ride stop, station stop and MANUAL each block dispatch; car 1 first; release before riders leave), ESTOP and lockout latching until EMERGENCY RESET, the park key, the no-all-clear write-up, the attendant's gates and twelve checks, missed loose articles, a weather hold and the short-stop fault. In headless Chromium: the console in each lamp state, the PanelView login, Main and Cars pages, and the emergency stop. No page errors.

### Archived Codex brief — superseded by the photo update above

The player's words: "this doesn't look like demon drop at all… please enhance everything to look super realistic." The Dominator (`rides/dominator/view.js`) is the quality bar they liked. Change only `rides/demon-drop/view.js` (and new helpers it imports). Do not change the sim, the console, the camera post positions' purpose or the tests.

What the real ride has, from public photos and descriptions (check each against photos before modelling; list anything you assume in REALISM.md):

1. **Tower.** About 131 ft. An open steel lattice tower, square in plan, with the lift inside it and the drop track on the front face. Model it from real member sizes: main legs, horizontal girts at each level, diagonal bracing in every panel, gusset plates and bolt groups at the nodes. Today it reads as flat boxes. Use bevelled or extruded profiles (wide-flange and angle sections) rather than plain cubes. Add the stair or caged ladder, platforms at intervals, cable trays, conduit and the lights at the top.
2. **Top.** The machine house and the transfer at the top where the car moves out onto the drop track. Add hoist machinery visible through openings, handrails, the beacon, and signage if photos show it.
3. **Drop track and curve.** A pair of rails on the tower face that bend into the pull-out curve and runout. Model rail profiles, track ties, the backbone truss under the curve and the support portals with base plates and anchor bolts.
4. **Cars.** Four seats side by side, over-the-shoulder harnesses, a big wheel carriage behind the seat back, the brake fin under the car and side panels. Use real proportions, a painted metal look (clearcoat, slight roughness variation) and rubber wheels. Seat and harness shapes should be rounded, not boxed.
5. **Station and queue.** The load platform with three positions, gates, the canopy, railings, the operator desk on its stand, and the exit path. Add floor markings, grates, edge yellow and wear.
6. **Paint and colours.** Not verified. Ask the player for photos before choosing; one report says Dorney repainted the ride. Until then keep the current scheme and make it easy to change in one place.
7. **Materials and light.** Physically based materials with roughness, metalness and normal detail (procedural canvas textures are fine; no downloaded assets without a licence check). Weathering: rust streaks at bolted joints, grime at the base, faded paint. Match the Dominator's sky, shadows and tone mapping.
8. **Performance.** Keep `batch()` instancing for static steel. Anything that moves stays out of it with `userData.keep`. Hold 60 fps at the default graphics level in Chromium with software GL showing no errors.

Checks: `node build.cjs`; `npm test`; screenshots from `?debug` with `__dd.view.setMode('free')` and `__dd.view.free=[x,y,z,tx,ty,tz,fov]` of the tower base, mid tower, top, curve, runout, swing section, ramp, station and the operator view, by day and night. Compare them side by side with real photos. The operator view must still show all three load positions past the desk.

Do not run unvetted third-party npm packages. Keep commits on `codex/dominator-realism` and merge to `main` only once the tests pass.

## Previous session — Demon Drop rebuilt from references

(The console described here was replaced by the real desk in the latest session; `setEnable`, `lock` and DISPATCH ENABLE no longer exist.)

The first Demon Drop build ran one car through a single-car station. This session searched for references (REALISM.md lists them) and rebuilt the ride around them: a three-car station, per-car DISPATCH with a held DISPATCH ENABLE (a ride operator's description), cars waiting at the tower base, the lift interlock on the previous descent, 60 ft of fall plus a 33 ft curve, and the swing-and-ramp return to the lower track. The 3D structure is new: a braced wide-flange tower with lift rails inside and the drop track on its front face, caged ladder, top deck and machine house with a beacon, a truss-backed curve and runout on portal frames, fin-brake calipers, the swinging end section with its cylinder, the 45 degree ramp, the lower track with drive tyres, the station deck with gates at each car, and new cars (wheel box with three wheels per corner, brake fins, side panels, roof, floor wheels).

### Where to work

- `rides/demon-drop/sim.js` (DOM-free): `DemonDrop` with six cars. Sections `track` (lower level, by `x`, never passing, `geo.pitch` apart), `lift`, `top`, `drop`, `right` (swing and ramp). On the track a car's `mode` is `held` (in load position `slot` 0–2), `go` (dispatched, heading for the tower base) or `return` (heading for its `target` position; positions fill front first; it waits at `geo.holdX` when they are full). `stationCars` lists the cars by position, `held` the cars in positions, `waiting` the cars at the tower base. `descending()` is true until the last released car is level and in the fin brakes; the lift takes no car before that. `carPose(c)` gives the car's back-floor corner and tilt (0 upright, π/2 on the back, π/4 on the ramp). `sensed` is everything the console may show; `permissives(k)`/`canDispatch(k)` use only it. Commands: `command('entry'|'exit'|'lock'|'release'|'estop'|'reset')`, `command('dispatch',k)`. `setEnable(on)` is the operator's DISPATCH ENABLE. Attendant: `check(k,i)`, `checkedAll()` (all twelve seats once anyone is to be sent), `handSignal('clear'|'fist'|'stop')`, `decideHeight()`. Maintenance: `raise(id)`, `callTech()` (one fault at a time, oldest first). Conduct codes add `noAllClear` (in `engine/conduct.js`).
- `rides/demon-drop/view.js`: the structure (built once, then instanced per shape and material by `batch()`; anything with `userData.keep` stays a separate mesh or moving group), the cars, the lift carriage and ropes, the swinging end section, people and cameras. `?debug` exposes `__dd.view.setMode('free')` with `__dd.view.free=[x,y,z,tx,ty,tz,fov]` for checking the model from any angle.
- `rides/demon-drop/main.js` + `page.html`: the console (DISPATCH ENABLE hold on E or the pointer, DISPATCH 1–3), the status display, the attendant's three-car seat panel (K for the next seat), the career hookup.
- `rides/demon-drop/queue.js`: the queue now runs beside the station and ends at a load strip behind the entry gates.

### Verification

`npm test` passes, including the rewritten `dd-tests.mjs`: the published geometry (93 ft from release to level, 45 degrees on the ramp, upright at the foot, inside the 57 m footprint), crew-run cycling (about 54 cars in 30 minutes, about 430 riders an hour, 30 s between dispatches with a full line, peak 52 mph, one car per section, no passing, no lift entry before the previous descent), a quiet morning, the full operator procedure with the held enable and front-first rule, the early-lock and no-all-clear write-ups, the attendant's twelve checks and premature thumbs up, missed loose articles, a lightning hold, and the short-stop fault with maintenance. In headless Chromium: the operator played by keyboard (entry, lock, hold E, 1 2 3), the attendant view, the Ride view, the tower by day and night, and free-camera views of the tower base, top, curve, runout and swing section. No page errors.

### Open items

- Real panel layout, station layout, gate procedure and paint are still unknown; REALISM.md lists every assumption.
- There are no Demon Drop PA clips or Station book.
- New careers train on the Dominator first because it is registered first.

## Earlier session — Demon Drop, the second ride

Demon Drop was added as the second ride, chosen as the stepping stone over Possessed because it shares the most with the Dominator (harness seats, platform crew, block safety). `rides/index.js` registers both rides in a fixed order; both `main.js` files import it, so the career path is the same on both pages. `engine/careerui.js` sends a clock-in for another ride's post to that ride's page (`ride.page + '#clock-in'`), which clocks in on arrival. `planShift` keeps both rotations of a shift on one ride. Lead needs every position on both rides. `build.cjs` builds `dist/Dominator.html` (and `preview.html`) and `dist/DemonDrop.html`; the root `index.html` is a two-ride picker. `engine/rider-pose.js` holds the harness-seat rider pose shared by both rides.

## Previous session — shared park engine split

Ahead of a second ride, the code is split into a shared engine and the Dominator. No behaviour changed: the same tests, soaks and browser checks pass, and saved careers still load (same storage key, same post keys).

### Layout

- `engine/` — shared by every ride. Must not import from `rides/`.
  - `career.js`: the career rules, now with a ride registry. `addRide(def)` adds a ride's posts and training order to the exported `posts`, `path` and `rides`; `rideOf(post)` finds a post's ride. A definition has `id`, `name`, `park`, `crew`, `teaser`, `units` (tower/train/station names by index), `posts` (`{key:{tower,role,name,short}}`, `tower` being the unit index), `path` and `targetInterval`. Post keys are global, so a new ride prefixes them (`'xy.op0'`). Titles and pay now follow the role of any certified post rather than hard-coded keys, the "neighbour down" note only happens on rides with more than one unit, and pace is scored against the post's ride `targetInterval`.
  - `careerui.js`: the career screens; ride text (park, crew, teaser) comes from the registered rides.
  - `park.js`: `clock`, `hourly`, `planStorm`, `startPark(states,hour,demand,weather,options,hooks)` and `updatePark(s,other,hooks)`: arrivals, queue dispersal on holds, wind, lightning holds (Park Ops phone call, attendant feed, event log), closing time. A ride adds its own steps with `hooks.open(s)` and `hooks.step(s,other)`. The state contract is listed at the top of the file.
  - `line.js`: `route(nodes,corner)` builds a rounded walking route; `Line(path,{fastSide})` is the queue with overflow and Fast Lane merge. A ride overrides `holdBack(boarding,n)` if its boarding needs the front of the line held back.
  - `guests.js`: `profile(id,party)` traits and `heightLook(inches,min)`.
  - `messages.js`: `record` (event log), `radio` (booth phone) and `feed` (platform). `rides/dominator/console.js` and `riders.js` re-export them so existing imports work.
  - `conduct.js`, `people.js` (data stays in `people/`), `look.js`, `foliage.js`: moved unchanged, except the height write-up now reads "under the height minimum" with the inches and minimum in the detail.
- `rides/dominator/` — every other module, plus `pa/` and `main.js` (the build entry in `build.cjs`). New: `ride.js` registers the Dominator with the career and holds `minHeight: 48`, used by the height encounter. `day.js` is now a thin adapter: its hooks add the opening test run, group sizes and the last group, duties and wind faults on top of `engine/park.js`, with the same exports as before. `queue.js` keeps the Dominator's two routes and the boarding hold-back as a `Line` subclass.
- Root: `page.html`, `index.html`, build and serve scripts, tests and soak.

### Adding a second ride

1. Create `rides/<ride>/` with its own sim, view and a `ride.js` that calls `addRide` with prefixed post keys.
2. Build its day on `startPark`/`updatePark` with its own hooks, and its queue on `route` and `Line`.
3. Use `record`/`radio`/`feed` from `engine/messages.js` and `noteConduct` for write-ups, so the career scores it the same way.
4. The app shell is still `rides/dominator/main.js`, and `page.html` is Dominator's page. A second ride needs either its own entry and page (simplest: a second `build.cjs` target) or a park-level shell that picks the ride; career shifts across two rides also need `careerui.js`'s `startShift`/`takePost` to route by `rideOf(post)`. That shell is the next piece of shared work.

### Verification

`npm test` now starts with `engine-tests.mjs`, which loads only `engine/`, registers a made-up one-unit ride, runs a storm day with a hold and lift and closing time through the hooks, and certifies a career on it. All existing suites pass unchanged, the three soaks had no stalls and no dispatch against STOP, and in headless Chromium hiring, clock-in and both role views rendered without page errors.

## Previous session — career mode, park day, attendant calls, performance

The user asked for the attendant's own decisions, a performance pass, cleanup, a realistic park day and a persistent career mode. Everything below about schedules, scoring, discipline and pay is game design and is labelled as such in README.md and REALISM.md.

### Where to work

- `career.js` (DOM-free) holds the rules: posts and the training path, the operating calendar (`operating`, `hoursFor`, `crowdFor`, `weatherFor`), `planShift` (two 30-minute rotations from a scheduled shift), `snapshot`/`scoreRotation` (safety, procedure, guests, pace), `fileShift` (sign-off per shift and position, progressive discipline, lead promotion, pay) and `restoreCareer`. `careerui.js` renders the Career and Evaluation dialogs and runs the clock: `step()` from the main loop tracks queue-ready time, shows the header HUD, rotates with `takePost` when the station can be handed over, and files the shift. Local storage key `dominator-career-v1`.
- `conduct.js` is the write-up log. `noteConduct(s,code,detail,role)` records only when the player holds that post, so the simulated crew never earns points. Hooks: `riders.js` (STOP ignored, slow STOP, loose article launched), `passengers.js` (height admit or refusal), `shift.js` (premature thumbs up, unlocking the load gate in a hold, dispatch in a hold), `careerui.js` (leaving the post). `console.js` counts the player's refused presses in `s.denied`; `riders.js` counts unacknowledged signal repeats in `s.repeats`.
- `main.js`: `startShift(job,over)` replaces the inline start handler, so a career shift can fix the tower, start hour, crowd, weather, storm and closing hour. `takePost(tower,job)` moves the player to any post. `relief` uses it. Shift log relief and transfer are disabled during a career shift.
- `day.js`: `hourly(h)` arrival curve, `closeHour`, Fast Lane share, and the storm (`planStorm`, `weatherStep`). `s.weatherHold` closes admissions; `rideDown` includes it, so a release unloads. The AI attendant never gives ENABLE in a hold and the AI booth releases a loaded car. Weather reaches the booth by `radio(s,'Park Ops',…)` and the attendant by feed, never the PLC or HMI. `world.js` darkens the sky on a storm day, rains while the cell passes and flashes on each strike. `main.js` plays thunder.
- `queue.js`: `fast` list, `fastSpot`, `fastQuota`, `take` merges up to four a load. `world.js` draws them beside the main lane at the entrance pen.
- Attendant: separate **H** thumbs up and **J** closed fist (`handSignalKey(kind)`), both offered whenever a loaded car is at the station. Height checks at the marker are the player's call (`resolveParty(s,'admit'|'refuse')`, `heightLook`).
- Performance (`world.js`, `look.js`): parts under 6 cm radius cast no shadow (1,810 casters down to about 790), the shadow map refreshes every other frame unless the car or the shadow frustum moves, queue guests beyond 26 m cast no shadow and beyond 34 m pose at a third of the frame rate, and Auto quality starts at Balanced on coarse-pointer or four-core devices. Measured in headless Chromium: booth view 2,454 draw calls to about 1,430 on a shadow frame and 950 otherwise; attendant view 874 to about 370.
- Cleanup: the PanelView message filter uses `unsensed` reasons in `console.js` (`s.noticeSensed`) instead of a text regex; the intermittent work order's seat is `intermittentSeat` with one shared `intermittentOpen` used by `controller.js` and `faults.js`.

### Verification

`npm test` now also runs `day-tests.mjs` (demand curve, storm hold, unload and resume on both towers, Fast Lane merge, height decisions) and `career-tests.mjs` (calendar, 120-shift progression to lead, two-shift sign-off, discipline to termination, scoring a real simulated rotation, weather-hold write-ups). Soaks `node soak.mjs 2 4`, `ISSUES=3 SEED=7 node soak.mjs 1 2` and `SEED=2274221666 AUTO=1 node soak.mjs 1 2` had no stalls and no dispatch against STOP. In headless Chromium: hiring, clocking in, a rotation hand-over and the evaluation; the storm flash and hold; the Fast Lane at both entrances; the height prompt. Real hardware frame rates are unverified.

### Open items

- The Fast Lane guests appear about 6 m back in their lane rather than walking in from a modelled Fast Lane entrance.
- Career rotations hand over only at an empty station; a rotation can run long on a busy tower, as it would in a real relief.
- Pace is measured against the simulator's own crew. If the real ride's dispatch interval becomes known, change `targetInterval`.

## Follow-up — review of the Codex sessions

- Reviewed 22009f4, e92a0d0 and 293fddb against the standing rules. Kept as intended: the booth may lock or release restraints during boarding, and the 48 in minimum matches Dorney's posted requirement.
- Root `index.html` forwards GitHub Pages visitors to `dist/Dominator.html`. Keep dist committed after each build.
- `station.js` Plant tab now shows ambient, receiver and tank temperatures in °F, matching the compressor readings. The air model and the trace CSV stay in °C.

## Latest session — station operations and maintenance

The user requested the six realism upgrades and a playable maintenance simulation using the evidence already available. All new procedures, fault codes, controller delays, air coefficients, case details and repair times are game assumptions. Keep guest and staff information off the six PanelView pages. The **Station** book is separate from the photographed controls.

### Where to work

- `controller.js` scans simulated contacts every fourth 240 Hz step. K2 pickup and gate and seat confirmation take several scans. Raw stops and interlocks still act between scans. `console.js` checks K2 for WEIGH and the sampled proof for BOOST. `desk.js` shows momentary attempts even on rejected selector moves. `terminal.js` drops touch regions during a link loss.
- `air.js`, `sim.js` and `faults.js` track thermal response, air demand, leakage, fill valve travel, four post extensions, drag and summit brake response. The last six fields of the trace CSV are tank and receiver °C, full charge equivalents, valve fraction and two controller words. See REALISM.md for updated sample runs. `world.js` and `look.js` add rain, wet paving, work areas, technician movement and camera framing.
- `operations.js` manages operator opening, last riders, seat reservations, closing, acknowledgment and announcements. `station.js` renders Rounds, Service, Plant, PA and History. `main.js` starts the selected shift with `book.start`. Opening tests begin dark with MAINT selected. Turn on the work lights, power up, test the lamps, confirm the walk and all seats, sign the inspection and complete the empty test. Expert hides coaching. README.md covers the controls and closing procedure.
- `passengers.js` generates guest traits and nine party encounters. Use I as attendant at the gate. The AI resolves them on other posts. See `riders.js` and `shift.js` for the final visual check, ENABLE withdrawal and cancellation before launch. N acknowledges a visible signal from the booth. It cannot replace DOWN. Unanswered signals can repeat. The prior late STOP incident did not recur in either seeded run below.
- `public-address.js` uses bundled clips from `pa/`. The five original scripts are rendered with FFmpeg's Carnegie Mellon Flite slt voice by `python3 pa/generate.py`. Regeneration is optional. The build embeds the MP3s. Optional MediaRecorder playback is local, initiated by a click and limited to 12 seconds. Switching away cancels capture. There is no transcription or upload.
- `workshop.js` owns 11 practice jobs F501–F511 and five player takeovers for preexisting faults. `faults.js` applies symptoms and handles NPC service. Maintenance uses the operator simulation with an assigned order and Crew camera. The player selects one of four locations, an instrument and a part through Service. The on-screen technician moves to the location. Repairs require an empty docked car in MAINT. Following the repair, reset the fault, run the required empty tests, release, sign off and select RUN. The original launch valve still requires its MAINT screen test, keyed reset and two empty cycles. A receiver leak can leave the supply below the FILL threshold until the compressors catch up.
- With equipment faults enabled, wear can produce additional orders on return to the dock during operator park days. Local storage keys `dominator-service-v1-0` and `dominator-service-v1-1` hold service counters, wear and up to 40 entries per tower. History shows the latest 20. Current work orders and entire shifts are not persisted.

### Verification

Rebuilt `dist/Dominator.html` using `node build.cjs`. Ran `npm test` and separate AUTO and MANUAL `node soak.mjs 2 4` runs with SEED=2322096168. In tower order, AUTO completed 72 and 75 passenger cycles, MANUAL 73 and 75. Across 16 simulated tower-hours there were 3,095 riders, 31 empty tests, no stalls and no dispatch against STOP. The standard soak exercises the original scripted booth. `systems-tests.mjs` separately covers park-day operation, all practice jobs, older bench repairs, opening and closing, passenger encounters, PA, late STOP and returning occupied cars.

Headless Chromium with software WebGL covered the high-quality booth and all six terminal screens, the attendant view, opening checks and a maintenance shift through sign-off. Also tested bundled PA audio, a browser-generated microphone stream and permission denial. Real hardware performance, a physical microphone and real ride accuracy are unverified.

## Previous session — flexible station controls

The user wants to press any panel control and have the simulator decide whether the action is possible. The timing and allowed combinations below are gameplay choices based on the user's description. Actual Dominator PLC logic remains unverified.

- In the booth, select RESTRAINTS with **R** while the entry gate is open, moving or closed with its magnet off. LOCK and RELEASE also work while riders are boarding. An empty car locked before admission holds the group until RELEASE. If a ride-down condition calls for an unload during boarding, the crew secures the load gate before starting the exit sequence.
- In `shift.js`, `moveRestraints` uses `loadingMotion` during boarding or with an unsecured load gate. The independent timer preserves the boarding clock, manifest, guest assignments, fit limits and crew gate motion. `boarding.js` respects each seat's `resumeAt` after a release. The usual secured-gate and end-of-cycle paths still use the locking and unlocking phases. Both paths share travel timing in `sim.js`. Read `restraintMotion` and `lockSelected` for the selector and I/O. A lock command alone cannot prove a seat closed.
- `console.js` checks each request when pressed. A denied command gives a reason and never queues. Reset lights acknowledge accepted commands. AUTO/MANUAL can change during station work, including boarding, restraint travel, inspection and unloading. WEIGH still starts the automatic sequence. Passenger cycles still require proven gates, closed and locked seats, and crew ENABLE. Release clears checks and ENABLE. Active inspection, movement, E-stop and residual tank pressure still prevent release.
- In the attendant pen, `walk.js` keeps both magnets and ENABLE visible and clickable, with unavailable actions dimmed. `Shift.panelIssue` gives the reason for a refusal. A closed load gate can be unlocked and relocked before clearance. The unload switch can be reversed at the dock during unloading with the gate closed. The AI booth still follows the usual gate-first sequence. Hand signals and the PanelView's separation from crew and passenger knowledge are unchanged.
- `npm test` includes `flow-tests.mjs` on both towers. It exercises an empty lock, mid-boarding release and relock, overlapping gate travel, a closed unlatched gate, premature presses, a manual cancellation, AUTO dispatch, ride-down unloading and attendant switch reversals. The player guide and in-game instructions cover the new options. Rebuild the offline game with `node build.cjs`.

Verification included high-quality Chromium views of the booth and attendant controls and four simulated hours per tower in each mode with seed 2322096168 and fault multiplier 2. MANUAL completed 75 Space Shot and 76 Turbo Drop passenger cycles. AUTO completed 68 and 65. Neither run got stuck. **Known issue** — the AUTO Turbo Drop run counted one dispatch after a late guest STOP. The same seeded AUTO run on the preceding commit `22009f4` produced identical results, including this incident. The existing STOP timing investigation below remains open.

## Previous session — character motion

- Kept Claude’s 17 MakeHuman models, the generated mesh pack and the ride logic. Changes here are visual. The STOP timing issue recorded below is still open.
- `people.js` adds a runtime twist helper on each forearm to the 49 source bones. Each helper shares the existing skin weights. The eyelid poses share vertex attributes across guests of the same build. No asset regeneration is needed.
- `crewPose` raises arms along arcs, lifts the shoulders and turns the wrists into the hand signals. Arm rotation and finger closure ease into place. ENABLE stays on the panel side. The operator still sees the overhead thumbs up, issue-only fist, opening and closing fist, and crossed arms. `transitionTo` blends changes of action in simulation time.
- `rider-pose.js` owns seated and boarding poses and the buckle path. Keep the handle centre and direction aligned with the rods in `world.js`. Pass the displayed hinge rotation including fit and tug deflection. A rider reaches for the buckle with one hand and retains the opposite grip.
- `world.js` uses the crew mesh for first-person checks. `armOnly` selects the right arm and `inspectArm` fits the sleeve and forearm to camera distance, leaving the hand at normal scale. This is a camera effect and does not change interaction range.
- `npm test` now includes `people-tests.mjs`. It tests the actual skeleton without WebGL, including all rider builds, both crew builds, mirrored signals, thumb clearance and inspection reach. The offline build still comes from `node build.cjs`. For visual checks, look at the booth on both towers and at a harness and belt pull from the attendant view.

Verification for this pass included `npm test`, the four-hour soak per tower with seed 2322096168 (75 Space Shot and 76 Turbo Drop passenger cycles), headless WebGL views of both towers and separate close-up renders of the gestures, grip and first-person arm. This was software rendering. Performance on a physical GPU is unmeasured. The mesh is still low-poly, especially at the fingertips and elbows.

## Previous session: Claude Code, December 2026

The follow-ups below are in order; the last one is the current state. Where they disagree, the later one wins (for example, the safe zone moved beside the load gate and ALL CLEAR became ENABLE).

Codex's last session (lamps, rider incidents, MakeHuman people) ran out of usage before it reached GitHub. Claude rebuilt that work on top of `codex/dominator-realism` (2afd9ae) and merged everything to `main`. The user's request, in their words: buttons flash when an action is available and stay solid while it happens; people that look much more realistic (third-party models allowed); realistic rider problems such as oversized guests whose restraints won't close, loose articles and rude guests; the full passenger experience as realistic as possible for operators; and the PLC showing only what a real PLC would show.

### Follow-up: hands and Dorney hand signals

The user's request: "the hands on the people look really odd, can you fix them so they animate right and also grip the harness. also dorney signal is thumbs up for all clear, a closed fist for lock restraints shown to operator, and a opening and closing fist for open restraints ... make sure the operator can see that though so they walk where it is in view to show that signal."

- **Why hands looked odd.** The two-bone IK in `Person.aim` turned each limb's rest front toward the pole. That is right for knees, but elbows point back, so every IK arm was rolled 180°: palms faced out and the hand flared off the wrist. `aim` now turns an arm's back toward its pole. Relaxed and IK hands then take an explicit orientation (`relaxHand`, `handTurn`), and `turnHand` rolls the forearm about its own axis for 85% of the wrist turn, so the wrist never wrings.
- **Finger bones** (tools/people.py, rebuilt data). There are now 39 bones. Per side: `f2`–`f5` (index to little finger, knuckle) with `f2t`–`f5t` (middle joint, carries the tip), plus `thumb` and `thumbtip`. MakeHuman `fingerN-1` maps to `fN`, `fingerN-2/3` to `fNt`, `finger1-1` to `thumb` and `finger1-2/3` to `thumbtip`. Each finger needs its own pivot: one shared pivot left the tips floating off the fingers. The converter also exports per hand: `curl.L/R` (knuckle axis, signed so a positive angle curls toward the palm, using the slight bend MakeHuman's rest pose already has), `thumbcurl.L/R`, `palm.L/R` (middle knuckle) and `thumbtip.L/R`.
- **Hand API** (people.js):
  - `hands` presets: relaxed, open, grip, fist, thumbsup and phone. `blendHands(a,b,k)` mixes two.
  - An arm in `pose()` takes `fingers` (a preset name or an object `{f,t,th,tt,up}`).
  - An arm with `palm` plus one of `pinky`, `fdir` or `thumbDir` gets that exact hand orientation. With `grip:true`, `hand` is the centre of the bar inside the curled fingers, not the wrist.
- **Riders grip the handles** (world.js `poseRider`). The handle centre is (±0.208, -0.339, 0.524) in harness-arm space; its axis is (0, -0.95, 0.31), turned with the bar. The palm faces the rider and the thumb is on top, closing as the harness comes down. Held items use the phone curl.
- **Signals** (riders.js):
  - `s.handSignal` is the signal being given: lock, clear, release or stop. `s.shownAt` is when the booth first saw it, or null. `seen(s,kind,after)` gates everything.
  - `viewSpot(s)` is (±0.9, 3.45): in front of the car on the booth side, chosen from booth-view screenshots to clear the window post. `inView(p)` is z 2.4–4.6, |x| < 4.4.
  - `wantedSignal(s,ai)`: the AI crew shows lock on task 'lower', and clear from ALL CLEAR until the car leaves the station. release and stop come from `crewSignal`. The player attendant's lock and clear come from `s.playerHand`, set by the H key (`action('hand')`, which is refused out of view).
  - `boothSignal` feeds the operator hint only once a signal is seen. The platform E-stop deadline for an unanswered STOP runs from when the booth can see it.
- **Crew walking** (shift.js `walkCrew`). The AI crew walks at 1.45 m/s along `route()` (platform.js) between the post, the end of a check and the view spot. A signal counts once the crew has stopped there (`crewPath` empty). The restraint check starts only from the post. `crew` returns walk poses, and the signal with `signalT` for the raise.
- **Booth, AI and bot:**
  - The AI desk locks only after seeing the fist, weighs only after seeing the thumbs up, and answers RELEASE and STOP once seen. soak.mjs does the same.
  - Operator hints say to wait for the fist and the thumbs up.
- **Crew gestures** (`crewPose`). The world turns the attendant to face the booth for these.
  - Closed fist: raised beside the head, palm to the booth.
  - Thumbs up: arm out to the side at head height.
  - Release: the raised fist opens and closes about once a second.
  - STOP: forearms crossed overhead (kept; the user did not mention it).
  - The old ALL CLEAR arm wave is now a press of the pedestal button.
- **Walker** (platform.js). Superseded by the safe zone follow-up below: the `clearance` rule is gone and the attendant signals from the pen.
- **UI** (walk.js, page.html, main.js): the "Hand signal · H" button and key, with the label switching between closed fist and thumbs up, plus guide text for both jobs.
- **Tests:**
  - verify.mjs checks that the AI crew walks into view before LOCK, RELEASE and the thumbs up are seen, and that the player's fist is refused at the post and accepted in view.
  - program-tests' `assist` walks the attendant to the front for the fist and for the thumbs up after ALL CLEAR.
- **Verified for this follow-up:**
  - `npm test` passes.
  - Soaks with no stuck rides: `node soak.mjs 2 4`, `AUTO=1 node soak.mjs 1 2`, `ISSUES=3` with seeds 7 and 8, and `AUTO=1` with seeds 11, 12, 13 and 2274221666.
  - Booth-view screenshots showed each of the four signals visible through the glass, Space Shot side.
  - Close-up previews checked the fist, thumbs up, open hand, the bar grip and relaxed standing and walking hands.
  - A browser run of the attendant job checked the H key: refused at the post, then the booth locked once the fist was shown from the front.
  - Turbo Drop's view spot mirrors the Space Shot one and was checked only geometrically.

### Follow-up: hand rig v2 and the attendant safe zone

The user's request: "it still doesnt really look like a thumbs up, please refine or use another hand model ... on the real ride the load operator has their own gate they walk out off separeate from the load and unload gate where the attendent panel and stand during ride operations. nobody should be in the safe zone when the ride is in operation. also they should give the all clear thumbs up from there rather than infront on the window in a restricted area. also give the load op a switch to control magnets on the unload and load gate." The procedure they gave is in README.md under "Load attendant procedure". "Nobody in the safe zone" was read as nobody in the **restricted area** (platform inside the perimeter fence), since the attendant stands in the safe zone during the ride.

- **Hands** (tools/people.py, people.js). The rig now has 49 bones: each finger has knuckle, middle and last joints (`fN`, `fNt`, `fNd`, MakeHuman fingerN-1..3), and the thumb has `thumb`, `thumbtip`, `thumbd`. Each finger bends about its own knuckle axis (`faxN`, orthogonal to `fdirN`), and `ad` closes the fingers together. Presets: relaxed, open, grip, fist, thumbsup, phone. `crewPose` puts the hand nearest the panel on the ALL CLEAR button (`pressAt`) and mirrors the signal to the other arm when needed. Rebuild the people data with `python3 -I tools/people.py <makehuman assets>`.
- **Safe zone** (`crewZone(drop)` in platform.js). A fenced pen outside the perimeter fence (moved beside the load gate in the next follow-up), with its own crew gate (`opGate`, swings when the attendant passes), the attendant panel and the stand spot. `restricted(p)` is z<4.94; `inPen`, `crewOpen` and `crewRoute` handle walking. `barred()` stops the attendant entering the restricted area while `sim.inOperation`.
- **Unload gate** (shift.js). New state: `exitMagnet`, `exitGate` (0..1), `exitPushing`. New tasks: unlockExit, openExit, unloading, closeExit, lockExit. `resetting` waits until the unload gate is closed and locked. The AI attendant runs the same steps.
- **The maintained button (now ENABLE, see below).** `clearKey` is the held button and `clearHeld` is the PLC input (I:1/12, now 'ENABLE PB'). It needs the crew in the pen. `secured` needs both magnets, the unload gate shut and ALL CLEAR held. Releasing it blocks the launch and cancels a running delay (except a maintenance test).
- **PLC/HMI**: new input I:1/16 EXIT GATE LOCKED (`exitLocked` in faults.js), alarms EXIT GATE NOT LOCKED and NO ALL CLEAR. The I/O page shows 12 rows per column.
- **Panel** (desk.js `attendantPanel`, world.js): LOAD GATE and UNLOAD GATE selectors, a green ALL CLEAR button and two amber lock pilots. The old pedestal at the load gate is gone.
- **Keys** (walk.js, attendant on foot): M load gate magnet, U unload gate magnet, hold C ALL CLEAR, hold G swing the gate in front of you, H signal, B walk to the next spot.
- **Verified:** `npm test`; soaks `node soak.mjs 2 4`, `AUTO=1 node soak.mjs 1 2`, ISSUES=3 with SEED=7 and 8, and AUTO with seed 2274221666, all with no STUCK and no crew in the restricted area while operating (soak.mjs now fails on that). A headless browser run did the full keyboard flow and the fence block. Booth screenshots show the thumbs up and closed fist from both towers.

### Follow-up: ENABLE button, pen beside the load gate, fixed CCTV

The user's request: "can you make the camera showing other side to be more realistic, it should be in a fixed position not follow the ride, just showing the seats operator cannot see / also instead off all clear, its the ENABLE button / make the pen near the load gate on both rides, change nothing else about it just move it. it should still be in operator view though".

- **ENABLE.** The attendant panel's maintained button, its PLC input (I:1/12 'ENABLE PB'), the HMI box and status ('ENABLE ON', 'WAIT ENABLE', alarm 'NO ENABLE'), hints, labels and the feed are renamed. The thumbs-up hand signal still means all clear (`signalText('clear')` is 'thumbs up: ALL CLEAR'). Code names (`clearHeld`, `clearKey`, action 'signal') are unchanged.
- **Pen beside the load gate.** `crewZone(drop)` is now defined in the load side's section coordinates (`loadSide`, `local(p,side)`, fields `u`/`r` on gate and panel) and converted to station coordinates. Space Shot (side 2): u −3.9…−2.45, about 2 m along the far fence from the gate, because the gate itself is directly behind the car from the booth. Turbo Drop (side 1): u −2.45…−1.0, right beside the gate on the booth side. Both spots were checked by sight lines from the operator's seat and by booth screenshots. The layout inside the pen is the same, turned so the panel is on the fence side and faces out; the attendant at it faces the platform and the booth. `restricted(p)` is now the full perimeter (|x|,|z| < 4.94). The pen geometry is built in the load-gate section of world.js. The Turbo Drop pen sits under the queue canopy; the nearest canopy post is 0.3 m outside a corner.
- **CCTV.** `liveFeed` uses a fixed camera bracketed to the far corner light pole (Space Shot −x, Turbo Drop +x), aimed at the hidden seat banks (`cctv` in world.js). The tracking mode and the Monitoring selector are gone. The overlay shows 'PLATFORM' and the park time instead of height and speed.
- **Verified:** `npm test`; soaks `node soak.mjs 2 4`, `AUTO=1 node soak.mjs 1 2`, `ISSUES=3 SEED=7 node soak.mjs 1 2` and `SEED=2274221666 AUTO=1 node soak.mjs 1 2`, all with no STUCK and no crew in the restricted area while operating; a headless browser run of the full attendant flow and the fence block on the moved pen; booth screenshots of both towers showing the attendant's thumbs up and the new monitor feeds.

### Follow-up: restraint check starts on the crew's own side

The user's report: "why is the operator walking through the tower to check restraints on op side, they should start at restraints closest to them". The AI attendant's check route (`inspect` in sim.js) always started at side 0, the booth side. Once the safe zone moved beside the load gate, its first leg ran straight from the pen through the car and tower.

- `inspect(12,home,this.zone.side,bank)` in shift.js now starts on the crew's own side. `checkOrder(side)` in sim.js gives the order: that side's seats nearest end first, then round the car past each corner. Space Shot checks 6–11 then 0–5; Turbo Drop checks 4–11 then 0–3.
- The player's **Next seat · N** (walk.js `next`) uses the same order.
- **Verified:** verify.mjs ("Shift boundaries") now samples the whole AI check route on both towers. It asserts that the route never enters the car's footprint, that the seats are visited in `checkOrder` order, and that the first seat is the nearest one. The old route spent 310 samples (Space Shot) and 127 (Turbo Drop) inside the car. `npm test` passes, and `node soak.mjs 1 2` and `AUTO=1 ISSUES=3 SEED=7 node soak.mjs 1 2` pass with no STUCK and dispatchedAgainstStop 0.

### Follow-up: EXIT LOCK, overhead thumbs up, closed fist only after an issue

The user's request: "on hmi change "EXIT CLOSED" to "EXIT LOCKED" matching load one. also have the operator put arm straight up with thumbs up for all clear sign, not this halfway up hand. also they dont need to show the restraint signals unless there is an issue."

- **HMI** (terminal.js MAIN page): the box under ENTRY LOCK now reads EXIT LOCK (the user's correction: matching ENTRY LOCK, not LOCKED) and shows input I:1/16 EXIT GATE LOCKED (closed and magnet on), not I:1/06 EXIT GATE CLOSED.
- **Thumbs up** (people.js `crewPose`, signal 'clear'): the signalling arm goes straight up overhead with the thumbs up.
- **Closed fist only after an issue.** New flag `s.relock`: set when a RELEASE or STOP signal is raised (riders.js `signal`, shift.js RELEASE and STOP), cleared when the restraints start locking and at station reset. On a normal load there is no lock signal: the AI desk locks 1.2 s after task 'lower' (load gate locked), the booth hint reads "Load gate locked · Turn RESTRAINTS to LOCK.", and the attendant's H has no fist to give. With `relock` set, the old behaviour applies: the crew shows the closed fist and the booth waits for it. The RELEASE signal (fist opening and closing) was already issue-only. soak.mjs's scripted booth follows the same rule.
- **Turbo Drop pen moved again.** Checking the booth view by projection showed the previous Turbo Drop spot (booth side of the load gate) was behind the booth's CCTV monitor. My earlier sight-line check had only tested the car. The pen is now just past the queue lane on the far side of the gate (u 1.25…2.7, `zone.dir` −1: mirrored so its crew gate is on the end nearer the load gate). The attendant's head projects to about x 914 of 1400, between the car (right edge ≈ 870) and the monitor (left edge ≈ 1005). Space Shot's pen is unchanged and was checked the same way. `inspect(...,dir)` and `checkOrder(side,dir)` now take a direction round the car, so Turbo Drop checks 5, 4, 3…0, 11, 10, 9…6 (nearest first) and still never crosses the car.
- **Verified:** `npm test` (the attendant, guest-fit and phone tests now cover a normal load with no fist and the fist after a RELEASE); soaks `node soak.mjs 2 4`, `ISSUES=3 SEED=7 AUTO=1 node soak.mjs 1 2`, `SEED=2274221666 AUTO=1 node soak.mjs 1 2` and `ISSUES=3 SEED=8 node soak.mjs 1 2` had no STUCK and no crew in the restricted area. The two ISSUES=3 runs each counted `dispatchedAgainstStop: 1` on Turbo Drop: the open item below, still not investigated; booth screenshots of both towers show the overhead thumbs up and EXIT LOCK on the HMI.

### Standing rules from the user (do not regress)

- The load attendant is independent. They run the gates, boarding, checks, ENABLE and unloading. The operator never radios them and never tells them to load (Six Flags practice).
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
   - **Hand signals** (`s.crewSignal`): 'release' and 'stop'. They are now shown as Dorney signals from the front of the platform. See the follow-up above.
   - The AI desk answers both signals. A cancelled cycle drops the ALL CLEAR latch.
   - `s.feed` entries carry `heard`. The operator's feed shows only entries without it, meaning what the booth can see. The attendant and staff see everything.
   - Attendant keys: I talks to the guest, R signals RELEASE, X signals STOP. Buttons appear from `guestPrompt`.
4. **People** (people.js, people/data.js and tools/people.py, all new).
   - **Source:** MakeHuman CC0 assets, read from the packed files in the npm package `ara3d-data@1.3.1` (CC0 1.0). Only the data files were read; none of the package's code was run, and don't run it.
   - **Converter:** applies MakeHuman macro targets, fits the body, hair, eye and brow proxies, and folds the skeleton to 39 bones (19 body bones plus 10 finger bones per hand; see the follow-up above). It bakes clothing into the body texture, with recolouring, sleeve and shorts cuts and a fill for gaps at the waist. It writes one 2048×1024 WebP atlas per body and quantized geometry into people/data.js (about 6.5 MB). The intermediate people.bin and *.webp files are gitignored.
   - **Decoding gotcha:** in targets.pack, both the vertex indices and the xyz offsets are delta-encoded, so decode them with cumulative sums. Without that, every body comes out the same shape.
   - **Heights** are compressed to about 1.50–1.90 m. `girth` adds normal inflation for the large builds.
   - **Bodies:** 17 in total. 0–11 are guests, 12–13 are large guests, 14–15 are crew in navy polos, and 16 is maintenance in orange.
   - **Regenerate:** `python3 -I tools/people.py <extracted ara3d-data>/package/assets`. It needs numpy, scipy and Pillow and takes about two minutes. `ONLY=…` overwrites the outputs with a subset, so always finish with a full build.
   - **Runtime (`Person`):**
     - `setVariant` swaps the body in place, for a new ticket in the same seat.
     - `hold(kind)` puts a prop in the right hand: phone, bottle, hat, bag and so on.
     - `pose()` takes FK angles or two-bone IK targets in character space (feet at y=0, facing +Z). `rest[i]` is a Vector3: use `.y`, never `[1]`. That indexing produced NaN limbs once.
     - Helpers: `walkPose`, `standPose`, `crewPose` (walk, reach, bar and belt pulls, ALL CLEAR button press, Dorney signals) and `lookFor(id,p)`, which uses a large build for guests of 93 kg or more or flagged oversize, so the same body appears from the queue to the seat.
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
- Fingers now have three joints and their own knuckle axes. Up close, a tight fist still shows some linear-blend thinning at the knuckles.
- **Soak: launch past a guest STOP.** `SEED=2274221666 AUTO=1 node soak.mjs 1 2` counted `dispatchedAgainstStop: 1` on Turbo Drop after the ENABLE/pen change, and the ISSUES=3 runs with SEED=7 (AUTO) and SEED=8 did the same after the closed-fist change. The same seed gave 0 before, and `ISSUES=3` with SEED=7 and 8 showed 1 on Space Shot once in an earlier round. It looks like timing between the soak's scripted booth operator and a late guest STOP, but it has not been investigated. Replay with that seed and trace the STOP signal against the dispatch.
- The phone and bottle have been refined. Some other loose articles still use simple shapes.
- Socks render pale lavender from the shoe proxies.
- A small blue fleck sometimes shows at a collar.
- The incident frequencies, dialogue and both hand signals are game choices. Dorney's actual crew signals were not found.


- The player chose a StratosFear Screamer or Maliboomer reference and explicitly requested hydraulic weigh posts. The desk follows the supplied StratosFear photo with two keys and two rows of five. Keep booth.js as the common layout for 3D and camera targets. WEIGH takes one press. BOOST maps to launch. The red button resets a released stop or clears faults. DOWN can lower the stationary car in MAINT. VENT (U) retains a simulated guard and WORK LIGHTS (L) is also keyboard-only. The optional guardWeigh flag is only for the legacy guard regression.
- The new shift screen defaults to AUTO. Program selection is independent of the RUN/MAINT key. Shift defaults to manual for direct operator construction. AI uses the same interlocks and compressor model. A successful WEIGH arms the sequence. DOWN cancels it, with a prompt return while weighing, a locked vent during fill, or a slow return after launch. Never infer a completed ride from docking alone.
- Use startDay for the full playable configuration. The staff role drives both positions and is the basis of Guest view. Use places[rank] and ranks[seat] for each load. The visible queue has 46 slots per side, with additional parties in an overflow buffer. A renderer instance must be reserved for every visible guest.
- Run npm test and node soak.mjs 2 4. Both the program tests and soak accept SEED for replay. Run AUTO=1 node soak.mjs 2 4 to exercise the automatic version of the scripted booth operator. Inspect the booth, PLC, attendant and Guest view with debug and high quality after rendering changes. Check the CCTV monitor feed on both towers. Build the single-file distribution after changes.
- **Lamps** come from `lampState(s,key)` in console.js: 'flash' when the PLC would accept the press, 'on' while the function runs, 'off' otherwise. AUTO darkens FILL and BOOST. An E-stop darkens everything but the reset. desk.js only renders the result.
- **PLC status** (`stationStatus`) may use sensed signals only: phase, gate switches, magnet, CLSD and LOCK per seat and the ENABLE input. Never add guest or crew states (boarding, checking, loading) to anything the PLC or HMI shows.
- **Rider incidents** live in riders.js. `planIssues` runs once seats are allocated. `atSeat` is called from the crew check and can hold it or stop it with a RELEASE signal. `updateRiders` runs every step after the plant. Booth and platform communicate only by hand signal (`crewSignal`: 'release' or 'stop'). There is no radio. `s.feed` entries carry `heard`. The booth sees only entries without it. `issueRate` defaults to 0 so the scripted tests stay deterministic. main.js and soak.mjs (`ISSUES`) set it. The attendant's keys are I (talk), R (RELEASE) and X (STOP).
- **People**: people.js wraps the generated people/data.js (a base64 mesh pack plus one WebP atlas per body). `Person` has a 49-bone skeleton (three-joint fingers, see the hand rig v2 follow-up), `setVariant` for a new ticket in the same seat, `hold(kind)` for a prop in the right hand, and `pose()` with FK angles or two-bone IK targets. `walkPose`, `standPose` and `crewPose` cover the crowd and crew. `poseRider` in world.js blends seated and standing poses in seat space. `lookFor(id,p)` keeps the same body from the queue to the seat; guests over 93 kg or flagged oversize get a large build.
- **Regenerating people/**: `npm pack ara3d-data@1.3.1`, extract it into its own folder (data only, CC0), then `python3 -I tools/people.py <extracted>/package/assets`. Needs numpy, scipy and Pillow and takes about two minutes. Don't run any code from that package. In targets.pack, both the vertex indices and the xyz offsets are delta-encoded (cumulative sums). Without that decoding, every body comes out the same shape. `ONLY=0,3` rebuilds just those variants, but it overwrites people.json and data.js with only those, so finish with a full build.
- Inherited history below is retained for context. These instructions supersede earlier requests about omitted posts, guards and the layout.

## What this is

A three.js single-page simulator of Dorney Park's Dominator, an S&S twin tower. T1 is a Space Shot (red, launches up) and T2 is a Turbo Drop (green, slow lift then drop). You can work either tower as the booth **operator** or the platform **load attendant**. A third role, **staff**, lets the AI run both jobs while you watch.

## Where things live

- In a GitHub clone, the repo root is this folder. `dist/Dominator.html` is committed so the game can be played without building. `node_modules/` and `preview.html` are ignored; run `npm ci` then `npm run build`.
- On the original machine, the paths below apply. `outputs/Dominator/` is this folder.
- `outputs/Dominator.html` is the shipped single-file build, a copy of `dist/Dominator.html`.
- `outputs/Dominator - Source.zip` is the shipped source. Rebuild it from the file list below whenever source changes.
- Since the engine split, source lives in `engine/` (shared) and `rides/dominator/` (this ride). Module names below are unchanged; find them in one of those two folders.
- `work/before-plc/` and `work/before-realism/` (under `make/`) are backups from before the last two big rounds. Don't edit them.

## Commands

Run all of these from `outputs/Dominator/`.

```bash
node build.cjs          # esbuild bundle -> dist/Dominator.html and identical preview.html
npm test                # verify.mjs, program-tests.mjs and people-tests.mjs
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
