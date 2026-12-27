# Handoff: Dominator ride-operator simulator

Read this before editing. README.md is the player guide. REALISM.md records the reference sources, remaining uncertainties and what changed against the realism roadmap.

## Latest session — Jersey Devil on foot: hands, gates, crossing

From the player: "can you give the maintenance realistic hands and tools, and also a free roam. add gates in realisitc spots to access mcbr and everything else, and locks you need to open to access that gate" and "allow a way to cross the track. they do the signal and that operator shows hands off panel, and they cross track then operator brings hands back".

- **`fences.js`** is the one plan of fences, gates, cage and what stands in the way, DOM-free: the 3D (`grounds.js`, `gateworks.js`) and the feet (`walk.js`) both read it. Move a fence there, nowhere else. A gate has `hinge`, `lockAt`, `stand`, `lock` (`prosafe`, `guard`, `padlock`, `door`).
- **`gates.js`**: `s.gates[id]={open,u}` (u how far it stands open), `s.keyIn` the gate that holds the PROSAFE KEY, `s.unlocking` while H is held, `lockWork` the timing the sounds, the hands and the card share. `passGates(zone)` is what Go to does. For everybody but the player gates open by themselves (`gateCaller`).
- **`cross.js`**: `s.passage` (**not** `s.crossing`, that is a getter in `trains.js`; the step is `passStep`, `crossStep` is the guest at the rail in `platform.js`), `s.handsOff`. The simulated operator lifts its hands only for a gap of 6 s, or stops the station.
- **`walk.js`**: areas for the whole ride, spiral stairs (`onSpiral`, `climb`). With `s.wrench` gates stop the player, not words.
- **Hands: `engine/firsthand.js`** cuts both arms out of a crew body, `pose(cam,{R,L},dt)` with grips in world space. **`handtools.js`** the tools with where each hand holds them, **`ownhands.js`** decides what is in hand: tool, key and lock, flashlight, hands off the panel, the arm across. The eyes kneel and lean in `view.js` (`bend`).
- **Method names:** all mixins share one prototype and the last one wins without a word. Look a new name up in the other files first.
- **Tests:** `node jerseydevil-gates-tests.mjs [part]`, part of `npm test`.

## Earlier session — Jersey Devil maintenance

From the player: "Build maintenance role" and "literally add any maintenance issue that could happen, and realisitic, interactive stuff to actually fix it. also add a operator/maitenance role where they can do both".

- **Roles.** `newShift({role})` knows `maintenance` and `both`. `both` is the operator with `s.hands`; `s.wrench` is true for either. The player's body on foot is `s.fitter` (maintenance) or `s.op` (both), always `s.mech`. **Never call anything `s.tech`:** `engine/park.js` reads that name as "the ride is down".
- **`defects.js`** is the catalogue, data only and DOM-free: `points` (a line of the sheet with its `items`), `kinds` (an issue: `on` which type of item, the reading, `f` the fault it ends in, `show` its look, `steps`), `parts`. `placeOf(s,point,item,kind)` is where it is on the drawn part, `standAt` where one stands for it, `doorOf` the cabinet door it is behind, `eyesFor` how high the eyes are. Things on trains sit at `onCar`/`wheelSpot`. If a part of the ride moves in the 3D model, move its item here too.
- **`upkeep.js`** is the work (last mixin in `sim.js`): `near`/`around` what is in reach, `work(on)` for the held key, `turnIt`, `pickOne`, `takePart`, `markBad`, `signPoint`, `putOff`, `helpFault`/`helpSheet` for the second technician, `raise(d)` when an issue becomes a fault, `upkeepHint` the next thing to do. A fault of the day has its cause in `f.defect`; `suspects` lists the lines it can be behind. Without `s.wrench` the faults run as before.
- **Steps:** `hold`, `part`, `tune` (turn into the green), `torque`, `pick` (measure, choose), `cab` (disconnect and door), `test`.
- **3D: `workshop.js`** has the storage building's inside, the hardware nothing else draws, the ring, the flashlight, the tools and the damage looks. `fixcard.js` is the work card and the sheet, `toolsound.js` the sounds.
- **Between days:** `savePlant` keeps the wear of every wheel and bar (`plant.care`) and the open issues (`plant.open`).
- **Tests:** `node jerseydevil-maintenance-tests.mjs`, part of `npm test`: a robot that only uses what a player has finds and repairs all 107 issues in the morning and the causes of 33 faults during the day, and the ride has to run again.

## Superman: Ultimate Flight (Six Flags Great Adventure), playable; Jersey Devil's depth still to come

The player asked for it ("keep going w superman"), with three videos: the front row and the ride from outside at Great Adventure, and "Superman Ride System Explained" from Great America's sister ride. **Their conditions: the controls have to match Great Adventure's, one loading station and not a double one, and the simulation as deep as Jersey Devil's** (maintenance and combined roles, tools and wear, free roam with locked gates, opening and closing, evacuation, guest delays, crossing the track, trains on and off during the day).

- **Done:** `rides/superman/` has `survey.js` (rails and ground from the laser scan), `course.js`, `track.js` (places, blocks, equipment), `supports.js`; `superman-tests.mjs`.
- **Also done, in 3D:** `steel.js`, `trackwork.js`, `layout.js`, `grounds.js` (track, supports, lift, brakes, transfer, ground); `seat.js`, `train.js` (the tilting trains: hinge, arms and cylinders form a four-bar linkage measured in two frames of the player's video, sitting and flying about 65 degrees apart) and `fit.js` (how the harness and the leg flaps lie on riders of every size). How far the harness opens is not in any video: 0.95 rad is an assumption.
- **Also done, DOM-free:** the whole simulation. `sim.js` (class `Superman`, blocks, desk, the SAM, dispatch) takes its mixins from `equipment` (brakes, tires, transfer track and its panel, lift box), `platform` (station layout, guests, crew, operator), `guests`, `faults`, `walk` (where somebody can stand), `evac`, `duty`, `power` (electrical room), `lockout`, `openclose`, `release`, `upkeep`, `io` (control cabinet); layout and ways in `stairs`, `footway`, `queue`; `desk.js` is the list of controls and lamps; `day`, `shift`, `ride`. Modeled on Hydra's files of the same names, **with load and exit side swapped**. A later mixin silently replaces a method of the same name in an earlier one.
- **How it runs:** 25 to 26 trains an hour with two attendants, about 31 with four. A dispatch takes about 8 s from the button to the first movement: floor away, seats up, pins out, a last look, go. The SAM is a channel beam on either side in which a roller of every car runs: **down is seats up** (`s.sam` 0, also with no train in), up is seats down (1). On arrival both ENABLEs have to be held until the seats are down; let go of, they stop half way and the desk needs CHASSIS DOWN held. A row over `rowLimit` (row 7 the lowest, then row 1) hangs part of the way up and is split. LATCH first, then LOCK a row at a time after both sides have checked it: that is the forum operator's order; the speaker in the video names the two the other way round.
- **Evacuation** (`evac.js`): rows from the back to the front; the crank draws the chassis pins, the seats swing down, one key frees the lock pins, the other the vest; then the harnesses are shut and the row is cranked up again. From the lift the riders walk down the stairs, from the safety brake along the rear walkway. A lift fault stops the chain and lets the other train finish rolling in. Nobody can be walked off the service brake.
- **Also done, in 3D:** `station.js` (building, pit, fences, gates, booth shell), `floor.js` (dropping floor), `sam.js` (the red channel beams), `shield.js`, `booth.js` (console, speaker box, counter, monitor), `boxes.js` (attendants' cabinets, from a still), `panel.js` (every control measured on a straightened still, places in `desk.js` in millimeters from the middle of the PanelView), `hmi.js` (18 PanelView pages; main, menu, operations, status and controls are measured from photographs, the rest is made up in the same manner). `runlog.js` keeps what the pages show: dispatches by the hour, running times, brake speeds; also the speaker box and the pin controls.
- **The page:** `main.js` (posts, keyboard, hints, checklists, `?debug` gives `window.__su`), `page.html`, `job.js` (what the player can do on foot: gates, checks, crank and keys, cabinets, locks), `sound.js` with `audio/` (sources and times in REALISM.md), built as `dist/Superman.html`. 3D is put together in `view.js`, people in `cast.js`, the transfer panel and the lift box in `fieldpanels.js`, crank and keys in `crankgear.js` (they go into the gear housings in `train.js`, `socketAt`).
- **Keys that differ from the other rides:** `-` hides the console, `=` the event log, `0` full screen, because 1 to 9 are ROW 1 to 8 and ALL ROWS (`screenTools({keys})` in `engine/screen.js`). `F` is FLAP UNLOCK at the desk, and the work key beside the crank's hooks.
- **Played through by keyboard** following only the hints: full loads as operator and as attendant, the opening from 9:30, the closing from 21:45 with the transfer track, the evacuation from the safety brake to its end and the one from the lift down to row 4 (the rest of it is covered by the simulation's tests).
- **`engine/away.js`** (`needsDesk(hint)`): an operator who stands at another panel is told to go back to the desk whenever the hint names a control of the desk; Superman, Hydra and Iron Menace use it. Write desk controls in hints as `RIDE START (I)`, capitals and key.
- **`s.feetHeld`** (`evac.js`): riders in the station who were already checked have their feet shut in again although `flapsOut` is still true from the load before.
- **Guests who cost time** (`delays.js`): a table of causes by the moment they happen (at the gate, at the seat, during the check, after getting off, on standing up), each with what the attendant does about it; a guest who boards from the exit ramp with a companion takes seats 1 and 2 of row 8, which are kept free for them (`x.for`). `prepareGuest(w,kind)` forces one, for tests. `holdupList` feeds the shift report.
- **One train or two** (`trains.js`): `t.duty` is 'on', 'test' (on, but round empty first) or 'off'. `orderTrain(id)` is the booth's order, `trainWhy(id)` why not. A train told off is not loaded (`noLoad`), goes round once more empty and is put into storage while the other one stands in the station; one that comes on goes round empty once before it is loaded. Both need RIDE STOP and TRANSFER, by the player at the transfer panel or by maintenance over the phone. `wishStep` is Park Ops asking for one more or one fewer; the simulated operator (`changeAI`) follows it. Key `/`, start option "Trains".
- **Crossing the track** (`cross.js`): only between two cars of a parked train with the floor up. An attendant points across (`J`), the operator shows both hands off the panel (`Q`), they cross, the hands go back; any control pressed brings them back. Without it the middle of the gap is closed (`crossNo`, used by `walk.js`), unless the ride is locked out.
- **Still to come (the player's condition):** the rest of Jersey Devil's depth. Maintenance and combined roles, tools and hands, wear between days, free roam with locked gates. See `rides/jerseydevil/` (`gates`, `gateworks`, `defects`, `workshop`, `manual`, `handtools`, `ownhands`, `service`).
- **Asked of the player:** a photograph of Great Adventure's own panel, or what differs from Great America's; how many attendants work there, where they stand and who presses what.
- **Tests:** `node superman-tests.mjs` (track), `node superman-ops-tests.mjs [1-4]` (everything else, about a minute a part; `V=1` lists each).
- **Career:** `targetInterval` in `ride.js` is 140 s, what the simulated crew of two needs.
- **Frame.** x along the station the way the train leaves, y up from the ground, z to a rider's right: **+z is the load side** (lift and queue), **-z the exit side** (parking lot). Zero is the middle of the loading train. `up` points from the rails to the spine: **the train hangs at -up**. `s=0` lies just before the safety brake.
- **Station, measured in the scan** (x, z): building x -9.1 to 11.4, z -7.9 to 8; lower roof 8.4 m at the eaves to 10.1 m, a raised middle 12.2 to 12.9 m for |z|<3, a barrel skylight to 14.5 m for |z|<1.2. Walkway behind it 4.09 m high; red walkway in front 3.97 m, following the turn; exit ramp along the exit side at z -8.5 to -10.8, 3.8 m high at x -9 down to 2.3 m at x 14; queue stairs x -7.6 to -5.5 from z 15.5 up to 8; emergency stairs at x 2 to 10, z 8 to 11. Storage shed and the blue transfer frame: `shed`, `xferFrame`, two storage tracks (`lanes`).
- **Station, seen:** booth at the front end of the exit side, waist-high cream walls with aluminum windows over them; dark blue picket fence along the exit side; diamond plate floor over the whole width under the train, level with the platform for loading and one step lower while the seats tilt; yellow curb on the exit side, a yellow line on the load side; red box beams along both sides over the train with "LOW CLEARANCE" signs (the mechanism that lifts the seats), on red guide posts.
- **Times, seen:** seats up in about 2.5 s, the train stands about 5 s more, then rolls. On arrival it stops tilted, 5 to 6 s later the seats come down in 2 to 3 s, then the floor comes up in about 2 s. An attendant at the rear of the load side keeps an arm up with a thumb until the train has parked.
- **Panel.** Only Great America's is on photographs (Theme Park Review, Control Panel Enthusiast Thread, page 8, and the player's video); Great Adventure's own is **unconfirmed** and has to be marked so. Green plate: ALL ROWS, ROW 1 to 8, FLAP UNLOCK, LOCK HARNESS, LATCH HARNESS, UNLOCK HARNESS, a dispatch button in a red lockout box, PANELVIEW ENABLE, ADVANCE DISPATCH. Red plate, four by four: PANEL key OFF/ENABLE, CONTROL POWER ON, E-STOP RESET, E-STOP; TRANSFER key OFF/ENABLE, CHASSIS UP, RIDE START, RIDE STOP; MAINTENANCE key OFF/BYPASS, CHASSIS DOWN, LIFT START, LIFT STOP; OPERATION key AUTO/MANUAL, ACKNOWLEDGE, empty, TRAIN ERROR BYPASS key.
- **PanelView 1000 pages:** opening page with the ride's picture and "DAILY TESTS MUST BE PERFORMED!!!"; TRAIN STATUS (rows 8 to 1, PIN IN/OUT, seats LOCKED/OPEN, TRAIN COMM OK!, SAFETY CIRCUIT, QUEUE GATES CLOSED, "CHASSIS DOWN HARNESS CAN MOVE"); TRAIN CONTROLS for one row (pins, chassis up and down, power, motor; per seat OK, SEATBELT, POWER, MOTOR, OPEN, LATCHED, LOCKED, ARMREST, FLAPS; EVAC 1/2); MAIN MENU; OPERATIONS (OK disc with error number, hourly dispatches, station status, the plan with storage 2x2, safety brake 2, transfer 3, station 4, lift 4, service brake 3 sensors).
- **How it works,** from two former operators: LATCH lets a harness go down but not up, LOCK puts the pins all the way out so it cannot move; select a row (or all) and hold it, then the harness button; all rows are latched at once, each row is locked right after an attendant has checked it. A seat that does not lock flashes its row and OPEN. Rows 1 and 7 cannot lift too much weight: CHASSIS DOWN, the floor comes back, guests change rows. The leg flaps close with the harness (US 7,204,559). CHASSIS DOWN is also for an ENABLE let go of before an arriving train has come down. RIDE ERROR (control system) and TRAIN ERROR (train) are two lists. TRAIN COMM is an optical link from the nose of the parked train: birds, fog or a train stopped a little off break it. PANELVIEW ENABLE has to be held for anything on the screen.
- **To ask the player for:** a photo of Great Adventure's own panel or what is different there; how many attendants, where they stand, who presses what.

## Earlier session — Jersey Devil single-player operations and service

Read the original Jersey Devil notes below for the ride references and coordinate system. This pass preserves the rolling platform, the 16-control desk, the two-person latched dispatch and the existing track. All source changes are confined to Jersey Devil and its tests and documentation. Multiplayer is outside this pass.

- **Train handling and faults.** `machinery.js` weights the grade across the whole train, projects the wind on the track, estimates wheel and motor temperature and varies service trims with mass and pressure. Occupied-block stops retain the previous envelope. The old fixed trim ramp is gone. The tare, thermal model, wear rates and brake response are game estimates. `faults.js` adds wear to the existing fault draws only when faults are enabled. A fault's `at` can be a work site. Use `callAt` for elapsed time.
- **Work orders.** `machinery.js` owns the nine assemblies, isolation and interrupted jobs. `service.js` renders the Service dialog and saves wear, repair counts, last inspection or replacement, equivalent run hours since then and up to 50 service entries under `jerseydevil-service-v1`. Select Temporary shift to keep the existing record untouched. The Service practice preset starts at 10:30 with no riders, no demand and no random failures. Choose the operator. Use J, U, then R to take and fit the hasp and padlock and pocket the key, one step at a time. Open Service to assign the work. The dialog freezes simulation time. Losing isolation interrupts the job. Pending work never earns credit on reload.
- **Controls.** The screen's STATUS page opens I/O MONITOR and TRAIN TIMES. The ALARMS page has single acknowledgments and history. Physical ACKNOWLEDGE still handles the list. Hardware and touchscreen picks both carry a `kind`. Keep cold-screen gating separate from the keys. `syncDetail` pins the target to a train and a specific station visit. A selection clears on a visit change. Block a reservation, an occupied seat and ramp boarding in the bypass path. A crew fist only scores for its own car.
- **People.** The boarding foot and hand paths follow the rail height, step and tube. Allow the rider to finish sitting before checking. The new delays share the existing incident rate budget. The unload attendant reaches ENABLE from the yellow marking. Settings offers free-play shift relief when no checks, authorizations or recovery are active. Career retains its own rotation logic.
- **Rendering and sound.** Check the 3D hardware and key travel in the booth and enlarged desk, the textured strap edges, footplates, release contacts, station anchors, conduit, wet floor and seat-view chain vibration. Reduced movement disables the vibration. The first release of this pass defaulted to recorded-only and went silent when trains were stationary. The default now includes station ambience, controls and warning sounds. Recorded-only is opt-in and excludes synthesized effects and speech. The rolling loop covers the pre-station and moving platform. A user gesture retries a suspended audio context. Check volume, 1× playback, pause, switching audio modes and returning to the tab. The source recordings are unchanged.
- **Verification.** Run `node build.cjs`, `npm test` and `node jerseydevil-tests.mjs`. The one-to-three train opening tests now start at 09:30 with a dark ride. A seed 5, 13:00, packed, four-train, fault-free 30-minute run at 50 ms steps gave 36 dispatches and 396 returned riders with issues off, 35 and 372 with normal issues. Counts include the inherited trains already on the circuit. These are regression baselines. No Taron footage was available for a visual comparison.

## Earlier session — Jersey Devil Coaster, the seventh ride

From the player: "lets put off toro for now and build the jersey devil coaster"; the panel picture is public, the screen is that of Stunt Pilot; three videos (front seat, off the ride, back seat). Standard as on Hydra and Iron Menace; **the track has to be smooth and the lift dead straight.** What the player said about the ride, every source and every estimate are in REALISM.md.

- **Frame.** x along the station the way the train leaves (west), y up from the ground, z to a rider's right: **+z is unload (north), -z is load.** Zero is the middle of the station. `s` in meters along the rail; `sAt(x)`/`xAt(s)` convert. The lap's count starts over in the middle of the transfer table.
- **The trains do not stop in the station.** Contacts beside the rail let the ratchet of each lap bar go, car by car, between `release.from` and `release.to`; the crew brings the bars down by hand. Two trains share the platform.
- **On the rail** (`track.js`): eleven drive tires only, seven in the station and four on the transfer table, as counted in the video. From the final brakes through the turn trains roll by gravity (`freeRun`) down to the three brakes before the table (`marks.turn`). `chainTarget` in `sim.js` is the lift's variable speed.
- **The dispatch** (`dispatch.js`) is the player's, a latched authorization: the unload attendant holds DISPATCH ENABLE with a thumb up (`t.enabled`, the request), OPERATOR ACKNOWLEDGE flashes and is pressed (`t.auth`, for that train only; `t.leaving` keeps both lamps lit until its tail is past the end of the platform, and no other train can be enabled before that), both let go, and the train leaves by itself at the end of the platform as far as `inhibitsOf(t)` allows. Nothing is held until the lift any more. `loseDispatch(t,why)` cancels a request or an authorization (ENABLE let go of first, a bar not proven, STATION STOP, RIDE STOP, E-stop); `toSend` is the train the buttons are for. `enableDue(c)` sends the simulated attendant to the panel right after their own thumb, on foot. Say wherever it is described that it is a best interpretation, not a verified manufacturer's procedure.
- **The crew** is `station.crew`, `crewOfThree` or `crewOfTwo` in `platform.js`, by `s.attendants`; what somebody does hangs on `jobs`, not on the number: `checkers` are all with 'check', `boxCrew` the one with 'enable'. With three the only check is on the unload side and the same person holds ENABLE.
- **The booth** (`station.booth` in `platform.js`, `booth.js`) is solved from the player's photograph of it being built; `panelAt` puts the panel in the corner at the operator's right hand, its back edge just under `sill`. Its size is `face` in `desk.js`, in meters; the hardware on it stays in true millimeters, plates and lettering grow with the face, and `lockgear.js` works out the hasp's length from it. `lockgear.js`, `lockout.js`, `cast.js` and the side panel's picture all read `face`.
- **A bar opened again** (`x.released`): the player's open hand has the booth let it go, `handWork(c,x)` says what F or a click does there (lift it once, then bring it down; `x.held` keeps it down), and the booth locks the player's fist wherever the bar is, since on its ratchet it still goes down. Only a guest still getting out makes it wait. `signal('fist')` takes the open car beside the player and is refused on a normal lock, so no signal is ever left that the booth cannot act on.
- **The lift's stairs, handrail, net and arms** are `liftside.js`; their sizes (`liftWay`, `liftStairs`) are in `outside.js`, which the crew walks on. Use `floorAt`/`outAt` there, not constants: the walkway beside the final brakes is narrower where the track of the first half passes close by. The deck `P` is 12 cm below the rail (`track.js`).
- **Any number of trains** (`trains.js`): `newShift({trains})`, `orderTrain(id)` takes one off or puts it on, `t.duty` is on, test or off, `noLoad(t)` keeps guests off it, `changeAI` is the simulated booth's part and `change` in `power.js` maintenance's. The page's **Z**. `tableTask` says what the table is wanted for; a job that waits says why in `f.why`.
- **What guests do that costs time** (`delays.js`): its table joins `guestIssues`; gate, step, talk, open, undo and the ramp guests each have their own step. `holdups` is the log for the shift report. A crew member with a raised arm has `stopFor.done()`; without it the arm comes down.
- **Seats** (`seatroom.js`, `fit.js`, `climb.js`): the solids a body has to stay out of, the fit of legs and hands for each size, the way on and off a car. `people-tests.mjs` measures it.
- **The power room's cabinets** (shared with Superman: `engine/powerroom.js`, `switchplan.js`, `switchgear.js`, `switchparts.js`, `roomlight.js`; the ride's own titles, feeds and drives are in `rides/jerseydevil/powerroom.js`): `cabinetDoor(id,on)` gives the reason why not. The parts behind a door are drawn only while it is open.
- **`rides/jerseydevil/`, DOM-free.** `survey.js` and `supports.js` (generated, not by hand), `course.js`, `track.js`, `sim.js` with its mixins `platform`, `guests`, `faults`, `manual`, `dispatch`, `releasebar`, `evac`, `equipment`, `duty`, `lockout`, `openclose`, `power`, `io`, `trains`, `delays`; `outside.js` (walkways, spiral stairs, panels' places, the ways off a train), `walk.js`, `stairs.js`, `queue.js`, `day.js`, `shift.js`, `ride.js`; `desk.js`. **In 3D:** `trackwork.js`, `station.js` with `shed.js` and `deckgear.js`, `booth.js`, `baydoors.js`, `panel.js`, `hmi.js`, `fieldpanels.js` with `nema.js` (stainless boxes), `train.js`, `seat.js`, `devil.js`, `fit.js`, `lever.js`, `cast.js`, `grounds.js`, `statue.js`, `scene.js`, `view.js`; `sound.js` with `audio/`, `main.js`, `page.html`.
- **The panels out on the ride** (`equipment.js`): each has a stop that has to be pulled out again where it was pushed; the rest works in MANUAL or TRANSFER for as long as a button is held.
- **Evacuations** (`evac.js`, `releasebar.js`): `s.breakdown('motor' | 'blockJam' | 'brakeJam')` or `newShift({practice})` arms one; it bites once a train with riders is there. `s.evac` holds each car as on, open, out or off. The release bar is for this only. `evacNear(by)` names the next step for whoever has the bar, `evacUse(by,on)` does it; the page's **R** is nothing else.
- **The line across the platform** at x 6.2 (`station.line`): whoever walks past it goes through `pass`/`through`/`round` in `platform.js`, the crew between a bollard and the cars, guests by the gate. The booth's floor and the landing outside its door (`station.landing`) are a step up: use `levelAt`, not `P`.
- **The bays' doors:** `s.doors[n-1].open`, moved by `doorStep` in `manual.js`.
- **Locking out** (`lockout.js`, `lockgear.js`): the steps are `engine/lockout.js`, shared with Iron Menace and Hydra; `s.lockout.booth.on` is the panel's own `desk.lockout` turned round. `lockOffer` is the next step for the player (**R** in the booth), `ai.lockGoal` sends the simulated operator. `s.keyAway` is true only while maintenance has the PROSAFE KEY; `desk.prosafe` is its position.
- **Tests:** `node jerseydevil-tests.mjs`, part of `npm test`. They do not load the page: open it in a browser before shipping. `?debug` puts `sim`, `view`, `startShift`, `ui`, `sound` on `window.__jd`.
- **Opening and closing** (`openclose.js`, `power.js`). `newShift({hour:9.5})` starts dark (`s.opening.full`), later starts are open already; `s.shutdown` begins once the last riders are off. `openingList` and `closingList` are ticked by what the ride does, never by a button. `power.js` has the power room's plan (`room`, `cabinets`, `cabinetSpot`), the supplies (`throwSwitch`, `supplyBlock`), the brake test and maintenance's jobs (`sendField('lockOff' | 'cabinetsOn' | 'look' | 'bring' | 'store' | 'cabinetsOff')`), written as generators that work the real panels. `openingAI`, `closingAI`, `darkAI` are the simulated operator's part.
- **The power room in 3D** (`engine/powerroom.js`) has Iron Menace's plan turned round, its own cabinets and wiring list (`io.js`, every point read from the simulation). It lies under the platform: `footing(s,x,z,y)` needs a height there.
- **Not built, compared with Hydra and Iron Menace:** several players, VR.
- **Worth asking the player for:** what the panels along the ride say where the video is not sharp, and how an evacuation is really run.

## Parked — El Toro at Six Flags Great Adventure, the sixth ride

**Fix first when it is taken up again (the player: "that lift is NOT straight", "idk why the track is so wobbly too"):** the curve in `rides/eltoro/survey.js` follows the noise of the laser scan. Lay the lift out exactly straight (one heading, no roll, one slope between the pull-up and the crest) and rebuild the rest as designed segments with a much stiffer fit, the way Jersey Devil's was made: plan and heights as piecewise smooth curvature, then a closed quintic spline through it, checked for kinks. After that: locking out, evacuation, opening and closing by checklist, the motor room's cabinets, panels out along the ride.


From the player: the game is a theme park operator sim now, not just Dorney; "replicate the ride, track and all track elements incl sensors, drive tires, brakes, and the cable lift system with 100% accuracy, same standards as hydra"; the booth is at the front of the unload side, one ENABLE at the rear of the load side. Sources, measurements and every estimate are in REALISM.md. `index.html` lists the rides by park.

- **Frame.** x along the station the way the train leaves, y up from the ground under the station, z to a rider's right: **+z is load, -z is unload.** Zero is the middle of the loaded train. `s` runs in meters from the start of the waiting brake; the train's middle stands at `marks.station` (44.05).
- **`rides/eltoro/`, DOM-free.** `survey.js` and `timber.js` (generated from the scan, not by hand), `course.js`, `track.js` (marks, blocks, brakes, tires, sensors, speeds), `sim.js` with its mixins `platform`, `guests`, `faults`, `manual`, `duty`; `walk.js`, `stairs.js`, `queue.js`, `day.js`, `shift.js`, `ride.js`; `desk.js` has both consoles' controls. **In 3D:** `wood.js`, `structure.js` (17,353 boards as instances), `trackwork.js`, `station.js`, `booth.js`, `boxes.js`, `panel.js`, `hmi.js` (screen OP1), `train.js`, `seat.js`, `fit.js`, `paint.js`, `scene.js`, `grounds.js`, `cast.js`, `view.js`; `sound.js` with `audio/`, `main.js`, `page.html`.
- **The mixins share one prototype**, as on Hydra: look before adding a method name.
- **`engine/cast.js`** takes a booth that faces the platform (`deskHeading`, `atDesk`, `controlSpot`, `deskLooks`). While somebody holds an ENABLE it reads `station.panels[id].at` and `.watch`; a ride has to supply them. `engine/foliage.js` has pines.
- **The operator walks between the panel and the desk** (`standFor` in `duty.js`): a simulated operator presses a control only once they stand at it, except an E-stop.
- **Tests:** `node eltoro-tests.mjs` (30 s). `?debug` puts `sim`, `view`, `startShift`, `ui`, `sound` on `window.__et`.
- **Not built, compared with Hydra and Iron Menace:** locking out, evacuating the lift and the brakes, opening and closing by checklist, the motor room with its cabinets, panels out along the ride, several players, VR.
- **Worth asking the player for:** a photograph of the ENABLE box and of the way out, how crews really use HARNESS RELEASE, and what the ride's manual-mode buttons say.

## Earlier session — new people on every ride, Hydra's control cabinet

From the player: "rework the guest systems for super realistic human models, the current ones are still kinda mid"; a realistic PLC cabinet. This supersedes everything below about MakeHuman, `tools/people.py`, `tools/portraits.py`, brow, lid and hand tiles.

- **Source.** Microsoft Rocketbox avatar library, MIT; its notice is `people/LICENSE-rocketbox.txt` and goes into every page (`build.cjs`). The library is huge: clone it without blobs (`git clone --filter=blob:none --no-checkout`) and fetch only the characters named in `tools/wardrobe.py` (their `Export` FBX files and `Textures`), one folder each. Never ask for sizes in that clone (`git ls-tree -l`), it would fetch everything.
- **`tools/fbx.py`** reads binary FBX as data. **`tools/wardrobe.py`** is the cast: outfit, head, height, build, colors, uniform. **`tools/avatars.py <folder> [all|numbers]`** builds it (NumPy, SciPy, Pillow; 40 s; run with `python3 -I`) into `people/data.js` (bodies, small pictures) and `people/portraits-data.js` (large pictures and relief). Built people are cached beside the source folder, so `27,28` alone rebuilds two. Rebuild all pages afterwards.
- **`engine/people.js`.** 49 bones as before, so poses, grips and signals carried over. Each corner has a `part` (skin, hair, eye, shirt, pants, mouth, lash, tag), which the one material reads; nothing depends on places in the picture any more. `height` is the person without hair or helmet. `crewVariant('crew',n)` and `crewVariant('maint',n)` give the n-th of a role; use different ones for people seen together. `lapLift` lifts a resting hand per body; `people-tests.mjs` measures it after a change of the cast.
- **`engine/appearance.js`.** `dress` picks picture, relief and colors; `setUniform('crew',{shirt,pants,tag})` gives a ride its own uniform (Hydra: red, green tag). `react` drives five shapes of the face, `attend` the crew's. `sweep` takes large pictures nobody needs off the graphics card.
- **Hydra's desk (the player).** Its upper edge meets the window sill (`booth.js` works its height out from `glass.sill`); ADVANCE & DISPATCH are green mushrooms (`dome`, `jumbo` in `hardware.js`), lit like DISPATCH READY; UNLOADING GATES is a rotary, HOLD or RELEASE (key O, `desk.unload`), for the magnet of a gate at the exit stairs (`exitGateStep`, `exitWay` in `platform.js`).
- **Thumbs up on Hydra** goes out toward the booth (`thumbsOut` in its `platform.js`, `toward` in `crewPose`), as in the player's photograph; elsewhere overhead.
- **Control cabinet.** `rides/hydra/io.js` lists every input and output of two racks with what makes it true; `engine/plccabinet.js` draws racks, breakers, relays, wiring and the lamps, and names what is pointed at. `disagreements(s)` is the list of points on which the two controllers differ. IM's cabinets are unchanged.
- **Cost.** 14 MB of people instead of 20; fewer triangles than before; about 450 to 500 MB of pictures on the graphics card in Hydra's station (300 before).

### Next on Hydra: the brake run and transfer section (measured, not built)

The game still has eight brake units, a box spine, thin crossties and a drive tire set on the slope there. The front-row video, unrolled into a plan from above, shows otherwise. Positions are game x in meters, good to about 0.3 m, about 1 m before x -50:

- **Five brake units, none on the transfer section.** Starts at -55.1 (three lengths of beam), -48.6, -42.1, -32.28 and -27.19 (two each). A length is 1.4 m, one every 1.62 m. The last unit's floor is freshly painted light green, the others are rusty. Middles and half lengths: -52.8/2.33, -47.1/1.52, -40.6/1.52, -30.75/1.52, -25.65/1.52. Service brake: the first three; safety brake: the last two (the split is an assumption).
- **Crossties every 1.62 m**, deep plates about 0.44 m tall; bolted pairs at -56.7, -43.74, -33.99. Inside a unit only their wings show. The spine is two separate beams (0.155 to 0.38 m either side of the middle, tops 0.6 m below the rails) with an open slot, from about -56.7 to the front joint. Cross beams carrying the walkways about every 3.24 m, one near -29.9.
- **No drive tires on the slope** (`DT1` goes); trains roll. On the section the sets are at about -18.9 and -13.65, the tires of a pair 0.45 m apart.
- **Switches in pairs, left/right:** -54.8/-54.2, -43.4/-42.9, -32.5/-32.0, -22.6/-22.4 at the rear joint, -15.8/-15.1; two on a light green bar in the middle at each end of the section (-21.4 to -19.7, -11.5 to -9.5).
- **Rear joint:** silver lock cylinder on the left, gray gearbox on the right, orange labels; the front joint is its mirror image.
- **What uses the units, tires and switches by number or place:** `equipment.js` (`ofPanel`, the 1.7 m reach, entry speed over 5.8 m), `hmi.js` (main screen lamps, pages 2 and 3, the -38.6 split), `io.js` (16 points a module; with five units there is room for the UNLOADING GATES switch and its magnet), `trackwork.js`, `hydra-tests.mjs`.

Also open: the exit attendant sliding the cubby doors (`station.js` already reads `s.doors`), the dark blue kiosk at the rear of the exit side, the loading gate leaves against the video, and pressing the brake, lift and transfer panels in the browser.

## Earlier session — Hydra the Revenge, the fifth ride

From the player: build Hydra to Iron Menace's standard or better, from their panel photograph, station and train photographs and front-row video; track, terrain and heights exact; the floor's mechanism exact; magnet gates, not air; the booth small with one pane; three enables (the front one optional); small panels at the lift, both brakes and the transfer track; real sounds. VR is not wanted for it now. Published figures, measurements and every assumption are in REALISM.md.

- **`rides/hydra/`.** DOM-free: `survey.js` (laser scan, map plan), `course.js` (the spline), `track.js` (marks, zones, blocks, brakes, tires, sensors, speeds), `equipment.js` (transfer track, field panels), `sim.js` with its mixins (`platform`, `guests`, `release`, `faults`, `upkeep`, `lockout`, `power`, `duty`, `openclose`, `walk`, `evac`), `footway.js` (decks, stairs, panel places), `stairs.js`, `queue.js`, `day.js`, `shift.js`, `ride.js`. In 3D: `station.js`, `floor.js`, `booth.js`, `boxes.js` (enable boxes), `fieldpanels.js`, `trackwork.js`, `supports.js`, `steel.js`, `grounds.js`, `train.js`, `seat.js`, `fit.js`, `cast.js`, `panel.js`, `hmi.js` (the PanelView's application, main screen at the places measured in the photograph), `terminal.js` (its letters and shapes, whole points only), `view.js`; `desk.js` has the panel's controls, `job.js` the checklists, `sound.js` the sounds, `main.js` and `page.html` the page.
- **The PLC cabinet in the electrical room** is a reconstruction; the player does not know the real one and wants it left as it is.
- **The mixins share one prototype**: a method name used in two of them silently wins over the other. Look before adding one.
- **Frame.** x along the station the way the train leaves, z to a rider's right (exit side), y up from the ground under the station; x=0 under the middle of the roof. `frame(s)` in `course.js` gives place, direction and up along the closed circuit.
- **Shared with Iron Menace:** `engine/stage.js`, `cast.js`, `shapes.js`, `seatfit.js`, `screen.js`, `ab800t.js`, and `rides/iron-menace/boothdesk.js` (the counter with phone, microphone, clipboard and monitor), `hardware.js`, `cabinets.js`, `enclosure.js`, `lockgear.js`, `evacgear.js` and `panel.js`. A change there has to be looked at on both rides.
- **Keys.** 8, 9 and 0 belong to `engine/screen.js`, so the PanelView's eighth screen, DAILY TESTS, is by touch only.
- **Fixed on both rides:** the two-hand dispatch compared sums of time steps and could miss its moment at exactly 60 pictures a second; the load attendant held and released the gates several times for one load when seats were already spoken for.
- **Tests:** `hydra-tests.mjs`, `hydra-screen-tests.mjs` (the PanelView: letters, edges, touch areas), `hydra-crew-tests.mjs` (`evac`, `day` or `walk` as an argument runs one part). `?debug` puts `sim`, `view`, `startShift` on `window.__hy`.

- **Demon Drop is gone** (the player: it was a bust): its folder, tests, page and documents were removed. The tower in Dominator's background stays, the park has it. `restoreCareer` keeps old certificates and shifts and plans a shift again that was set on a ride no longer in the game.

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
- **What fills the window.** `engine/screen.js` hides the console (8) and the event log (9) and goes full screen (0) in Iron Menace, Hydra and Possessed; Dominator has its own Full screen button (also 0). It moves the status line over the scene while the side panel is away. Escape leaves full screen, so `ownsEscape()` keeps it from pressing the E-STOP then; Backspace is the E-STOP too.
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
- (Superseded, see the latest session.) `tools/portraits.py` builds `people/portraits-data.js` from the CC0 assets in `ara3d-data@1.3.1`. Use the extraction steps at the top of `tools/people.py`, install NumPy, SciPy, Pillow and embreex (tested with 4.4.0.post1), then run `python3 tools/portraits.py package/assets`. Keep the variant order and skeleton in sync with `people/data.js`. Normal builds only need Node and the committed files. Each close model has about 27–35k triangles. The embedded assets grow Possessed by about 13 MB.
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

## Previous session — Dominator seat and restraint update

- Built on Claude's shared engine and Demon Drop console commit `e206da1`. The Demon Drop 3D brief is in the next section. No changes to Demon Drop source, its console or its simulation in this pass.
- `rides/dominator/seat.js` builds the fixed pan and back, moving padded harness, grip tubes, pivots, belt receiver and loose buckle. Geometry is combined by finish and reused across both towers. The black moulded shapes follow the player's two-seat reference and William Brach's Dominator photos. See REALISM.md for links and unverified dimensions.
- `rides/dominator/world.js` keeps the inspection hit areas separate from the batched hardware. Belt webbing, pickup, tug, buckle path, release and prompts now match the dark centre belt. The seat number sits to the left of the hanging belt.
- `engine/rider-pose.js` accepts an optional `harness` object with `gripCentre(side)`, `gripAxis()` and `tongue(progress,side)`. Return fresh vectors because posing rotates them. Dominator supplies its own from `seat.js`. The previous positions remain the default for Demon Drop. Both offline pages rebuild because they include the shared engine.
- `people-tests.mjs` checks both sets of hand targets for every guest build. It also checks the grip meshes at four hinge angles and the belt's fit in the receiver. For visual checks, inspect the open and closed seats and the riders' grip on the exposed steel from the platform.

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
- (Superseded, see the latest session.) **Regenerating people/**: `npm pack ara3d-data@1.3.1`, extract it into its own folder (data only, CC0), then `python3 -I tools/people.py <extracted>/package/assets`. Needs numpy, scipy and Pillow and takes about two minutes. Don't run any code from that package. In targets.pack, both the vertex indices and the xyz offsets are delta-encoded (cumulative sums). Without that decoding, every body comes out the same shape. `ONLY=0,3` rebuilds just those variants, but it overwrites people.json and data.js with only those, so finish with a full build.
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
- `riders.js`: guest incidents, the platform feed and hand signals. `people.js` and `people/`: the people. `tools/avatars.py`: the offline converter.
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
