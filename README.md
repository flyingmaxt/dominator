# Dominator at Dorney Park

Open Dominator.html (dist/Dominator.html in the source) in a modern browser with WebGL. The game runs offline. It generates the park, riders, control hardware and sound locally. The guide contains optional links to reference material.

## Start a shift

Pick Space Shot for the red launch or Turbo Drop for the green lift and drop. Choose the booth or the platform. The simulation runs the complementary job and both jobs on the other tower. Only the tower you work contributes to your counts. New shift opens the selection screen. Choosing a job starts both towers over and resets the counters. Resume keeps the current shift.

Drag to look, scroll to zoom, and use WASD or the touch stick to move. Press B to walk back to your post and P to pause.

## Graphics and sound

The park renders with filmic tone mapping, a physically based sky with a matching sun, image-based reflections, ambient occlusion, soft bloom and a sun shadow that follows the active view. At the platform the shadow is sharp. From the Tower camera it covers the whole park, so the towers cast their full-length shadows. Painted steel, paving and lawns carry world-space weathering and rain streaks. Trees and hedges are built from leaf cards that sway in the wind. Cameras shake on the launch and buffet with speed, and the Rider view sinks slightly under load.

The **Graphics** button in the header cycles Auto, High, Balanced and Fast. Auto starts at High and drops ambient occlusion, then bloom, then resolution if frames stay slow. The choice is remembered. Append `?quality=fast` (or `high`, `balanced`) to the file URL to force a level.

Sound adds a midway bed of crowd babble, birdsong and a passing coaster. Riders scream at the launch, again at the first drop on Space Shot, and at the release on Turbo Drop. The booth glass muffles outside sound while you are inside.

## Guest arrivals

Each tower starts with an empty queue. Guests enter from the covered midway, walk all three lanes with two U-turns, follow the feeder lane and stop at the boarding mark. New guests keep arriving while the previous group rides. The first full group takes about a minute to reach the gate. The first-person task panel shows the first guest’s remaining distance, then the number of riders waiting at the gate.

Choose **Watch queue** to follow the lead guest. Drag to orbit and scroll to zoom. The queue cameras hide canopy fabric to reveal the paths below. Back to post returns to your original position. **6× speed** advances both simulated towers while the group approaches. Normal speed and first-person view resume automatically when the group is ready. Queue lengths, arrival rates, group sizes and walking speeds are game estimates.

## Booth operator

The two consoles share a booth whose upper glass is raked back over the desks, so you can follow the car all the way up the tower from your seat. Click the controls in first person or use the shortcuts. Q leans in and B returns to the console. The separate camera monitor tracks the car.

### Six Flags style operation

The load attendants work independently of you, and you never call a group or radio them. They open and re-latch the entry gate, board the next group, check every restraint and belt, press **ALL CLEAR** on their pedestal and unload at the end of the ride. Nothing on the panel is scripted. Every control works at any time, and the PLC either acts or shows the interlock holding it.

1. RESTRAINTS (R) locks. Wait for CREW ALL CLEAR on the PLC.
2. WEIGH (V) sits under a hinged clear guard. The first press only lifts the guard, and the button under it does not move. The second press weighs: the carriage lifts clear of the station, about 2 ft in the game, and is weighed. The guard drops closed after a few seconds. WEIGH needs every seat closed and every pawl locked, both gates locked and the all-clear.
3. FILL (F) charges the tank to the setpoint for the measured load.
4. Hold LAUNCH (Space) for one second.
5. At the dock, RESTRAINTS (R) releases and the crew unloads and boards the next group.

If you release the restraints before a ride, the riders stay seated and the crew rechecks once you relock. If the ride is down when you release, they unload instead. Down means high wind, a launch valve or brake fault, or a technician waiting for an empty car.

**Turbo Drop:** the gauge reads TURBO TANK. WEIGH and FILL happen at the station. FILL charges the turbo tank, and LAUNCH starts the slow lift as the tank meters air into the cylinder. At the top, a brake holds the car while the turbo tank recharges. Then the drop fires on its own, with no second button.

**OPERATOR DOWN (O)** cancels before dispatch. The car lowers back onto the station and the tank vents. The restraints stay locked until the tank is empty. During a Turbo Drop lift it brings the car down under control. It cannot stop a car in flight.

**Other controls:**

- **E** presses and pulls the E-stop. RESET (X) clears it at rest.
- **FAULT RESET (Z)** clears latched faults whose cause is gone.
- **LAMP TEST** lights every lamp.
- **WORK LIGHTS** switches the booth lights.
- The **MAINTENANCE** group holds a guarded VENT, the keyed MAINT DOWN and the keyed MAINT FAULT RESET.
- **POWER** cycles control power, and the PLC reboots for a few seconds.

**Maintenance phone (T):** calls a technician. Nothing on the panel talks to the crew.

### Restraints

The shoulder bars are mechanical ratcheting restraints with a lock pawl on each seat, plus the fixed belt. No lock pressure is shown. A bar only moves further down while locked, so an attendant can push a bar that is not past minimum closed without a release. The PLC reads two switches per seat: CLSD (past minimum closed) and LOCK (pawl engaged). The crew's belt and harness checks are not wired to the PLC. You only receive their ALL CLEAR.

### PLC

Click a tab on the 3D screen or press H for a larger view. With the terminal enlarged, 1–6 select pages.

- **MAIN** shows the state, gates, restraints, crew, weight, tank and supply PSI, wind, a tower elevation with the car and the cycle counters.
- **ALARM** lists active faults by code, four to a page, tagged UNACK, ACTIVE, KEY RST or RESET. ACK silences the horn, and HISTORY shows the event log.
- **SEATS** shows each seat's CLSD and LOCK switches, the restraint release solenoid and the closed and locked totals. It does not show the crew's checks.
- **AIR** shows supply and tank pressure against the setpoint, compressor state and motor temperature, valve positions and a 30-second trend. COMP RESET restarts a tripped compressor once it cools below 180°F.
- **I/O** lists every input and output bit with its address.
- **MAINT** shows counters in RUN. In MAINT it offers 5 ft jogs, compressor enables, load cell zero and the launch valve test.

### Faults and maintenance

With **Random faults and breakdowns** ticked on the shift screen, the plant fails at random. At the normal rate that is about one fault every few cycles. The alarm names the symptom, never the cause. Use the SEATS, AIR and I/O pages to find it.

**Faults you can expect:**

- A seat not closed: a bar short of minimum closed, which the crew pushes down, or a failed closed switch.
- A lock pawl not proven: a dragging pawl, freed by releasing and relocking, or a misadjusted pawl switch.
- An entry gate lock that is not proven. The crew sees the lock light out and re-latches it.
- A bad load cell, or a rider shifting during the weigh.
- A tank fill timeout.
- Compressor overloads.
- High wind holding dispatch.
- A carriage left off its home switch by residual air.
- A platform E-stop.
- A K2 safety relay feedback fault.
- A launch valve position fault (Space Shot).
- Low top brake pressure (Turbo Drop).

Some faults clear with the right panel action, the crew handles platform faults on its own, and some need a technician. The technician either repairs the fault or tells you what to do. For bench work, they have the crew hold the line and unload, and ask for the car on the station, empty, with the key in MAINT. Repairs to safety items need empty test cycles before the key will go back to RUN. Keyed faults also need the MAINT FAULT RESET. In MAINT the crew holds the queue, and empty test cycles count separately from rides.

Cameras offers an optional flat control panel and seven views. Press 1–7 for Operator, Crew, Follow, Tower, Rider, Booth and Queue. Drag to orbit, scroll to zoom and double-click to reset the external camera. Choose First person to return to the room. **Hints** in the header shows or hides the operating hints. Faults are always described.

## Load attendant

1. Wait for the station to open. Turn the magnet selector off (M), then hold the gate handle or G to swing the leaf open. Letting go stops the swing. The next group advances through the entry.
2. After boarding, grab the open gate and drag down and right toward the latch. Touch dragging also works. Holding G or the gold on-screen control is an alternative to dragging. Turn the magnet back on (M). Wait for the simulated operator to select LOCK.
3. Walk to a seat with WASD or use N, a numbered marker or a map dot to approach it. If a harness is up, drag it down and release at the latch. Lift any loose yellow belt until its metal buckle lines up with the slot under the harness, then release. Secure empty seats too.
4. After both parts are latched, grab the black harness or either silver handle and drag up to the stop. Release, then tug the belt down or sideways and release. Either check can come first. Each completed check stays marked if you walk away. Short pulls and clicks do not count. Keyboard users can hold and release F for the harness or T for the belt. If the selected part needs securing, the first hold secures it. Hold again to check it.
5. Return to the green map marker with B or walk there. Press the green All Clear button or C. Your view follows the car while you stay at the post. Drag to take over the view. The simulated operator dispatches and releases the bars on return.

The first load has one or two randomly selected guests needing help. Later groups can finish unaided. A guest can stop partway through lowering their harness or leave the belt loose. The timing, gestures and frequencies are game design choices.

## Site reconstruction

[Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) provided the wider context. Pennsylvania’s [2018–20](https://imagery.pasda.psu.edu/arcgis/rest/services/PEMAImagery2018_2020/MapServer) and [2021–23](https://imagery.pasda.psu.edu/arcgis/rest/services/PEMAImagery2021_2023/MapServer) imagery informed the angled queue, five grouped canopies, two offset shelters and building footprint. The Queue camera shows this reconstruction. Trees, fabric, perspective and image resolution obscure individual rails and gate positions. Those connections, the use and interior of the building and the exact staffing pattern are estimates. The manual gate and electromagnetic lock follow the player's description. The all-clear button and exit controls are game design choices. The surrounding midway is stylized.

## Sources and limits

This is an independent game for entertainment only. It does not provide operating procedures or training. No verified Dorney employee manual, surveyed station plan or Dorney console photograph was available. The game interprets the gates, booth, queue, inspection sequence, buttons, lighting, sounds, timings, pressure readings, stop and recovery behavior. The auxiliary controls and tracking monitor are additions for playability. The scenery and characters are stylized.

- [Dorney Park’s ride description](https://www.sixflags.com/dorneypark/attractions/dominator) supplies the ride profile references for a 160 ft launch and 175 ft lift. A 240 Hz model simulates acceleration, rebounds and a controlled return. Speeds, forces, delays and load compensation are game estimates.
- [Canobie Coaster’s off-ride footage](https://www.youtube.com/watch?v=V89_vTTRKnI&t=114s) and [William Brach’s gallery](https://brachphotography.com/parks/dorneypark/dominator/) informed the gondola, four-seat and two-seat faces, white fencing, striped canopies and tower colors. The [Dorney guest accessibility guide, page 25](https://media.qrtiger.com/files/2026/06/dp-26-0016-guest-accessibility-guide-2026.pdf#page=25) describes the shoulder harness and belt.
- This [Maliboomer panel photo](https://themeparkreview.com/forum/uploads/monthly_2012_03/3-IMG_2309.JPG.3413c85ceb3da1726a02e13264929722.JPG) from [Theme Park Review](https://themeparkreview.com/forum/topic/36235-the-control-panel-enthusiast-thread/) is the sole layout reference for this console. Visible features include the hood, two pressure dials, red stop section, right column of pushbuttons and restraint selector. The screen is hidden, some markings are obscured and the left side is cropped. The guarded WEIGH, FILL, LAUNCH, OPERATOR DOWN and FAULT RESET buttons and the keyed maintenance group follow it. The display, obscured labels, gauge scale and the mapping to the two Dominator towers are simulator adaptations. Fault behaviour, pressures, the Turbo Drop fill-at-station sequence and the maintenance procedure are game approximations drawn from enthusiast and secondary descriptions of S&S tower operation, not a park manual.
- [S&S Service Bulletin 200117 (2018), via ADIPS technical bulletin 449](https://adips.co.uk/technical-bulletins-library-dir/449-SS-Worldwide-restraint-upgrade.pdf) covers S&S Double Shot, Space Shot, Turbo Drop and Combo towers built 1996–2004. It says they were built with a single hydraulic shoulder restraint and a fixed belt, and it requires an upgrade to a mechanical "bumpy rod" ratchet, a new seat with a redundant mechanical system, or an added lap belt. The game models the mechanical ratchet with a minimum-closed switch and a pawl switch per seat. Which option Dorney chose was not found.
- [Parkvault's S&S freefall history, part 8](https://parkvault.net/2020/11/01/ss-space-shot-prototypes-part-8-of-our-freefall-series/) and the Wikipedia Space Shot article describe the car being lifted slightly off the station and weighed before the launch. The lift mechanism and load cells are game assumptions. No source showing pegs or posts under the carriage was found.

The monochrome terminal is original to the game. The [PanelView Standard manual](https://literature.rockwellautomation.com/idc/groups/literature/documents/um/2711-um014_-en-p.pdf) and [FactoryTalk View Machine Edition guide](https://literature.rockwellautomation.com/idc/groups/literature/documents/um/viewme-um004_-en-e.pdf#page=100) informed the general alarm history, acknowledgment and terminal conventions. These references do not establish how a park configured a specific console.

## Editing and testing

From the extracted source folder, use Node 22 and npm.

```sh
npm ci
npm test
npm run build
```

The build creates dist/Dominator.html and an identical preview.html. Three.js is bundled under its MIT license. To preview over HTTP, run `node serve.cjs` and open http://localhost:8765. Adding `?debug` exposes `window.__dom` for stepping the simulation and timing frames from the console.

- console.js holds the PLC permissives and interlocks, executes panel and touch-screen commands, and logs events and samples the two tanks.
- faults.js holds the fault catalog, the random failure points in the cycle, the compressor, wind and gate re-latch plant, and the maintenance technician.
- terminal.js draws six instrument pages and shares their touch targets across all three views.
- queue.js models the two paths, arrival intervals, guest spacing and handoff to boarding.
- drag.js projects the mouse movement onto the gate handle’s arc.
- boarding.js models individual harness and belt positions, guest timing, missed steps, teammate corrections and switch readouts.
- inspection.js measures pulls relative to screen height and animates recoil. Pull travel and resistance are game effects.
- shift.js coordinates roles, staff actions, the magnet, gate movement and all-clear.
- site.js builds the shared room, feeder rails, queue shelters, entrance and paths.
- look.js holds the sky shader, environment lighting, weathering shader patch, grass and paving textures, view-following shadow and the post-processing chain with its automatic quality fallback.
- foliage.js builds trees, hedges and the distant treeline from leaf cards, with crown-shaped normals, wind sway and leaf-shaped shadows.
- sim.js contains both ride profiles, physical model, operating states and attendant route.
- platform.js contains the seating geometry, collision bounds, routing and walking controls.
- walk.js handles the first-person interface, mouse grabs, keyboard checks, map and touch input.
- desk.js builds the three-dimensional panel, dynamic lenses, gauges, display, interaction surfaces and monitor hardware.
- world.js draws the park, towers, cars, people, moving gates, hands and cameras, including the live render-to-texture video feed.
- page.html defines the responsive layout, camera panel viewport and guide.
- main.js connects the controls, gauges, audio and two simulations.
- soak.mjs runs a scripted operator with random faults for hours of simulated time and reports any stall: `node soak.mjs [fault rate] [hours]`.
- HANDOFF.md is the developer handoff: design decisions, sources and unverified assumptions.
- verify.mjs tests both sides, concurrent operation, frame rates, the independent crew, the guarded WEIGH, stops, Operator Down, crew rechecks and reseat, forced faults including pawl faults, the maintenance phone, maintenance repairs, jogs, keyed resets and test cycles.
