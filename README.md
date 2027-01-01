# Theme Park Operator Sim

Run real rides from the operator's side: the panel, the crew, the guests and the maintenance calls. Dominator, Possessed, Iron Menace and Hydra the Revenge at Dorney Park and El Toro, the Jersey Devil Coaster, Superman: Ultimate Flight and Kingda Ka at Six Flags Great Adventure are playable; rides at other parks follow. Each ride has its own section below, starting with Dominator.

Open Dominator.html (dist/Dominator.html in the source) in a modern browser with WebGL. The game runs offline. It generates the park, control hardware and sound locally. Guests and crew are bundled 3D people from Microsoft's Rocketbox avatar library (MIT license). The guide contains optional links to reference material.

Online: https://flyingmaxt.github.io/dominator/ (GitHub Pages from the `main` branch root). `index.html` lists the rides by park; each is one built file in `dist/`, so rebuild and commit dist for the site to update.

## Start a shift

Pick Space Shot for the red launch or Turbo Drop for the green lift and drop. Work in the booth, check seats on the platform, take a maintenance call or ride as a guest. The other positions are staffed by the simulation. Guest view follows the front of the queue to a seat and out again. In Rider view you can also choose any of the 12 seats.

The default shift starts in AUTO with equipment faults off. Expand **Park hours, crowds & weather** for opening tests, last riders, attendance, gusts, assistance practice or a closed second tower. Select **Expert** to hide the coaching overlays and rely on the hardware, monitor and crew signals. In the last-riders scenario arrivals stop at 22:00 and each queue drains. These hours are game settings.

**Shift log** compares both towers. Use it to hold admissions, change jobs at an empty station, switch towers while both are clear, or adjust speed, captions, camera movement, immersive view and the monitor. The height graph covers 90 seconds. CSV exports include approximately four minutes of simulation at 60 Hz plus phase changes. Positive velocity is upward. New shift resets the shift counters for both towers. Service records and equipment wear carry over on this browser when local storage is available. Resume keeps the current shift.

Drag to look, scroll to zoom, and use WASD or the touch stick to move. Press B to walk back to your post and P to pause.

## Station book

Open **Station** while on duty. The simulation keeps running. The speed button cycles through 1×, 3× and 6×. Use **Plant** for controller inputs, output changes, contact states, temperatures and air use. The PanelView stays dedicated to ride equipment.

- **Opening** — Choose opening tests and Booth operator. The booth starts dark with MAINT selected. Switch on the work lights with **L**, turn on control power, wait for self-test and press the white lamp test. In **Rounds**, inspect the platform and gates, confirm all twelve seats and sign the inspection. Run the empty test below and return the key to RUN.
- **During service** — In **Rounds**, relieve the attendant between loads with the gate secured. To keep up to four seats empty, select them on an empty car in MAINT. All twelve restraints still require proof.
- **Closing** — Stop admissions in **Rounds** or let the park clock reach closing time. Finish the queue and unload the last car. Sweep the station, collect belongings, turn off control power and work lights, then file the night report.
- **Communication** — Press **N** to acknowledge a visible hand signal. Acknowledging STOP does **not** cancel the cycle. Respond with DOWN. Use **PA** to play boarding, loose article, delay, exit and closing announcements. Cooperative guests can respond to the recorded messages. With sound on, **Record announcement** requests microphone permission. Select it again to play back, or wait 12 seconds. Custom audio stays in this browser and is discarded after playback. The game does not interpret speech.

## Playing maintenance

Choose a **Maintenance case** on the shift screen and start **Maintenance**. This post uses the service book and the shared booth controls. The Crew camera follows the technician. To handle an eligible fault during a regular booth shift, open **Station → Service** and take the order before the automatic repair starts.

1. Read the work order and wait for the crew to arrive. The simulated car must be at home, empty, released and depressurized in MAINT with gates shut.
2. Pick a location, take a measurement and read the finding. Match the replacement part to the symptom. For a first practice run, try **Seat contact dropout → Carriage → Contact trace → Proximity switch**.
3. Wait for the repair. Clear the alarm with **Z** when permitted. Some legacy faults also require the maintenance reset key or a valve test on the MAINT screen.
4. **Empty test** — Use the booth in MAINT. Lock with **R**, weigh with **V**, wait for supply pressure to recover if needed, fill with **F** and hold **Space** for BOOST once ready. At home, release with **R**. Repeat if tests remain.
5. Sign off in **Service** and turn the key to RUN. **History** shows accumulated use, component wear and recent service entries for this tower.

The cases, diagnostics, parts and test requirements are fictional gameplay. These instructions only apply to the simulator.

## Career mode

Choose **Career · clock in** on the shift screen to work a season on the two towers. Enter a name and you are hired for the season as a Ride Attendant Trainee. Your record stays in this browser.

- **Schedule.** The park runs weekends in May and September, daily from June to August and Friday to Sunday in October. Each career shift is a real date with park hours, attendance (weekends, July and holidays are busiest) and the day's weather. The card lists your rotations and the supervisor's notes: a storm forecast, the other tower down, a heavy day or a training shift.
- **Rotations.** Crews rotate positions every half hour. A shift plays two 30-minute rotations from the busiest part of your scheduled day, usually the attendant and booth positions on one tower. When a rotation is up, the header shows **relief waiting**. Finish the load in hand. Relief takes over once the station is empty, and you move to your next position. The last rotation ends the shift. Leading the opening or closing shift adds the morning inspection or the closing walk.
- **Training and sign-off.** You train on one position at a time: Space Shot attendant, Turbo Drop attendant, Space Shot booth, then Turbo Drop booth. Hints stay on while a trainer shadows you. Two separate training shifts scoring 75 or better with no safety event earn the certification. Once you hold all four positions, six shifts in a row at 85 or better with no active points earn **Lead Ride Operator**.
- **Evaluation.** Each rotation is scored on **safety**, **procedure** (out-of-sequence presses, ignored signals), **guests** (people leaving the line, unclaimed items, wrongful height refusals, a stalled queue) and **pace** (time between dispatches with a full queue, against the simulated crew's 165 seconds). A safety event of 8 points or more caps the rotation at 55. A ride standing idle with a full queue caps it at 60.
- **Discipline.** Safety events add points: 10 for dispatching against a STOP, 12 for dispatching during a weather hold, 8 for admitting a guest under 48 in or launching with a loose article you missed, 4 when the attendant has to use the platform E-stop because the booth was slow, and 3 for a thumbs up before every seat is checked, unlocking the load gate during a weather hold or leaving your post. Six active points mean documented coaching, 12 a written warning, 18 a final warning and 24 termination. A serious event also suspends that certification until you retrain. Each shift with no events retires three points.
- **Pay.** Trainees earn $15.00 an hour, attendants $15.50, operators $16.25 and leads $17.50, plus $0.25 for every 20 shifts. You are paid for the scheduled hours of the shift, and only half if you leave your post. Starting another shift during a career shift counts as leaving.

The schedule, rates, scoring weights and discipline thresholds are game values, not Dorney Park or Six Flags policy.

## Graphics and sound

The park renders with filmic tone mapping, a physically based sky with a matching sun, image-based reflections, ambient occlusion, soft bloom and a sun shadow that follows the active view. At the platform the shadow is sharp. From the Tower camera it covers the whole park, so the towers cast their full-length shadows. Painted steel, paving and lawns carry world-space weathering and rain streaks. Trees and hedges are built from leaf cards that sway in the wind. Cameras shake on the launch and buffet with speed, and the Rider view sinks slightly under load.

The **Graphics** button in the header cycles Auto, High, Balanced and Fast. Auto starts at High (Balanced on phones, tablets and machines with four or fewer cores) and drops ambient occlusion, then bloom, then resolution if frames stay slow. Small parts cast no shadows, the shadow map refreshes at half rate unless the car or the shadow frame is moving, and guests far from the camera skip shadows and pose at a third of the frame rate. The choice is remembered. Append `?quality=fast` (or `high`, `balanced`) to the file URL to force a level.

Sound adds a midway bed of crowd babble, birdsong and a passing coaster. Riders scream at the launch, again at the first drop on Space Shot, and at the release on Turbo Drop. The booth glass muffles outside sound while you are inside.

## Guest arrivals

Each tower starts with an empty queue. Guests enter from the covered midway, walk all three lanes with two U-turns, follow the feeder lane and stop at the boarding mark. New guests keep arriving while the previous group rides. The first full group takes about a minute to reach the gate. The first-person task panel shows the first guest’s remaining distance, then the number of riders waiting at the gate.

Arrivals follow the day: a quiet first hour after opening, a peak in the early afternoon, a dip at dinner and a smaller evening bump. The queue closes at park closing (22:00 in free play, the scheduled close in Career) and the line already inside still rides.

**Fast Lane** guests wait in a short lane beside the main line at the entrance and merge at the gate, about one for every four riders and never more than four a load. Six Flags lists Dominator on Dorney's Fast Lane. The share of Fast Lane holders and the merge ratio are game estimates.

**Thunderstorms.** Choose Thunderstorms under weather (or get them on a Career day). On the first lightning strike within ten miles, Park Ops calls a weather hold on the booth phone. Admissions stop, a loaded car at the station is released and unloaded, and the queue starts to thin. The hold lifts 30 minutes after the last strike. Never dispatch during a hold. The 30-minute rule follows common lightning guidance; the ten-mile radius and the storm timing are game values.

Choose **Watch queue** to follow the lead guest. Drag to orbit and scroll to zoom. The queue cameras hide canopy fabric to reveal the paths below. Back to post returns to your original position. **6× speed** advances both simulated towers while the group approaches. Normal speed and first-person view resume automatically when the group is ready. Queue lengths, arrival rates, group sizes and walking speeds are game estimates.

At the front of the line, watch for height checks, groups asking to wait together, seat requests, loose shoes, buckle demonstrations, repeat riders, extra boarding time, mixed-up seats and forgotten wallets. As attendant, use **I** to handle the conversation. A height check is your call: the guest stands at the 48 in marker and the prompt describes where the top of their head lands. Press **I** if they ride or **R** if they are too short. 48 in exactly meets the minimum. In the booth, let the simulated attendant resolve it. Use **Rider issues** to practice a particular situation.

## Booth operator

The two consoles share a booth whose upper glass is raked back over the desks, so you can follow the car all the way up the tower from your seat. Click the controls in first person or use the shortcuts. Q leans in and B returns to the console. The separate monitor shows a fixed CCTV camera on the far corner light pole, aimed at the seats the booth cannot see past the car. It does not follow the ride, and its overlay shows only the camera name and the time.

### AUTO and MANUAL

The attendants work independently, from their own safe zone beside the load gate: a small fenced pen with its own crew gate and the attendant panel, placed where the booth can see it. They unlock the gates from the panel, unload and board the group, check each restraint and belt, then step back into the safe zone, hold ENABLE and give the thumbs up. The booth has a maintenance phone. There is no need to call for a group.

1. Turn the SYSTEM MODE selector or press **M** while docked. The white mark points left for MANUAL and right for AUTO. The RUN/MAINT key is separate.
2. Turn **RESTRAINTS (R)** to LOCK during or after boarding, even while the load gate is open or unlatched. The white mark points right for LOCK and left for RELEASE. It shows the selected position while the restraints move. Wait for the attendant's thumbs up.
3. Press the green **WEIGH (V)** button once. Four simulated hydraulic posts lift the carriage about 2 ft. Four load readings determine a pressure target.
4. **AUTO** fills and dispatches on its own once the readings and interlocks permit. **MANUAL** waits for **FILL (F)**, then for a one-second hold on the green **BOOST (Space)** button to launch. Empty maintenance tests use manual commands.
5. Once home with the tank empty, select **RESTRAINTS (R)** to release.

You can try a control at any time from your panel. If a command is blocked, the simulator explains why and discards the press. Selecting LOCK engages the pawls. Riders still have to lower each harness. Locking an empty car holds the next group until you release it. Both gates must prove locked and the crew must hold ENABLE before a passenger cycle can start. You can change AUTO/MANUAL while guests board, the crew checks seats or the car unloads.

If you release the restraints before a ride, the riders stay seated and the crew rechecks once you relock. If the ride is down when you release, they unload instead. Down means high wind, a launch valve or brake fault, or a technician waiting for an empty car.

**Turbo Drop:** the gauge reads TURBO TANK. WEIGH and FILL happen at the station. FILL charges the turbo tank, and BOOST starts the slow lift as the tank meters air into the cylinder. At the top, a brake holds the car while the turbo tank recharges. Then the drop fires on its own, with no second button.

The amber mushroom button **OPERATOR DOWN (O)** cancels the program. An interrupted ride earns no cycle.

| When pressed | What happens in the game |
| --- | --- |
| During weighing | The posts lower promptly. |
| While filling or charged | The carriage lowers as air vents. The restraints stay locked until the tank is empty, even after touchdown. |
| After the launch sequence starts | The model completes any fast stroke to its next reversal, then lowers very slowly. |

A fault can cancel automatic dispatch. Follow the alarm indication, use DOWN to return if needed and start again with WEIGH once the fault is clear.

**Other controls:**

- **E** presses or pulls the E-stop. At rest, the red operator reset clears the released stop (**X**). Press the red button again to clear faults whose cause is gone (**Z**).
- The white button at bottom right tests the lamps.
- The upper-left keys select RUN or MAINT and reset maintenance faults. In MAINT the amber button stops a jog. Once stationary above the dock, press it again to lower the car. **J** requests MAINT DOWN directly.
- **L** toggles work lights. **U** lifts the vent guard, then toggles the valve on subsequent presses while the guard is open. These two functions are keyboard-only.
- **POWER** cycles control power, and the PLC reboots for a few seconds.

**Maintenance phone (T):** calls a technician. Nothing on the panel talks to the crew.

### Lamps and the PLC status line

Each illuminated button follows one convention. It **flashes** when the PLC will accept it and stays **steady** while its function runs. WEIGH is steady while the car is lifted and weighed, FILL while the tank charges, BOOST from dispatch through the ride, and DOWN while the car is being lowered. The red reset flashes while a stop or fault is waiting to be reset. In AUTO, FILL and BOOST stay dark because the program runs them. During an E-stop every lamp except the reset goes out. On the attendant panel, ENABLE flashes when the crew is ready to signal and stays lit while it is held. Two amber pilots show LOAD GATE LOCKED and UNLOAD GATE LOCKED.

The status line under the PanelView's seat boxes shows only what the controller can sense: the program step, the gate switches and magnet, each seat's CLSD and LOCK switches and the attendant's ENABLE input. It never says that guests are boarding, seated or being checked, because no sensor reports that. You learn it by watching the platform.

### Restraints

The shoulder bars are mechanical ratcheting restraints with a lock pawl on each seat, plus the fixed belt. No lock pressure is shown. A bar only moves further down while locked, so an attendant can push a bar that is not past minimum closed without a release. The PLC reads two switches per seat: CLSD (past minimum closed) and LOCK (pawl engaged). The crew's belt and harness checks are not wired to the PLC. You only receive their ENABLE input and their thumbs up.

### PanelView 600 HMI

Touch a screen button on the desk or press **H** for a close-up. In the close-up, keys 1–6 select pages. Press H or Esc to return to the panel. Physical controls stay on the desk and their keyboard shortcuts still work.

- **MAIN** shows the 12 numbered restraint boxes, gate and ENABLE indications, measured weight and tank and supply pressures. A green box means the seat's closed switch and pawl switch both prove. Red means at least one is missing. Manual checks and the crew's ENABLE remain separate.
- **ALARM** shows four active alarms at a time. ACK acknowledges alarms, SILENCE mutes the horn and HISTORY shows logged alarm events. Use the arrows to page.
- **SEATS** enlarges the same 4/2/4/2 layout. After locking, an unproven seat shows OPEN or NO LOCK. A switch can fail even when a bar looks closed.
- **AIR** shows actual and target pressures, compressor states and temperatures, valve commands and a 30-second trend. Cyan tracks supply and yellow tracks ride tank pressure. COMP RESET restarts a tripped compressor once cool.
- **I/O** shows the controller's addressed inputs and outputs.
- **MAINT** shows counters and load cells in RUN. In MAINT it offers 5 ft jogs, compressor enables, load cell zero and a Space Shot launch valve test.

### Faults and maintenance

Choose **Occasional** or **Frequent** faults for random incidents, or select a named scenario. The attendant can practice gate re-latching and short restraints. The booth adds a sticky pawl, seat sensor and rejected weigh. Strong gusts can hold dispatch independently of fault settings. The alarm names the symptom, never the cause. Use the SEATS, AIR and I/O pages to find it.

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
3. Walk to a seat with WASD or use N, a numbered marker or a map dot to approach it. If a harness is up, drag it down and release at the latch. Lift any loose black belt until its metal buckle lines up with the slot under the harness, then release. Secure empty seats too.
4. After both parts are latched, grab the black harness or either silver handle and drag up to the stop. Release, then tug the belt down or sideways and release. Either check can come first. Each completed check stays marked if you walk away. Short pulls and clicks do not count. Keyboard users can hold and release F for the harness or T for the belt. If the selected part needs securing, the first hold secures it. Hold again to check it.
5. Return to the green map marker with B or walk there. Press the green All Clear button or C. Your view follows the car while you stay at the post. Drag to take over the view. The simulated operator dispatches and releases the bars on return.

Enable assistance practice to guarantee one or two missed closures on the first load. In ordinary play, groups can finish unaided. A guest can stop partway through lowering their harness or leave the belt loose. The timing, gestures and frequencies are game design choices.

## Rider issues

**Rider issues** on the new shift screen sets how often guests cause trouble: Normal, Frequent or Off. The practice options force one incident on every load. Things that can happen:

- **Doesn't fit.** A large guest's harness stops short of the last click, and the seat's LOCK switch never proves. If it is one click short, a second firm push from the attendant can get it. Otherwise the guest has to come off.
- **Loose articles.** A phone, sunglasses, hat, water bottle, keys, drawstring bag, vape or flip-flops have to go in the bin. Most guests hand them over. Some argue, and some would rather leave than give them up.
- **Second thoughts.** A guest stands up and walks off before the restraints lock, or asks to get off during the check.
- **After the all-clear.** A phone comes out to film, a hat comes off or a belt gets unbuckled while the car is being weighed or filled. The attendant signals STOP. If the booth doesn't respond in time, the attendant presses the platform E-stop.
- **Unloading.** A dizzy guest takes longer to leave, and the crew walks them to the exit bench.
- **Attitude.** Guests complain about the wait, question the ride and tell the crew to hurry up.

The booth and the platform only talk by hand signal, using Dorney's signals. Signals are given from the attendant's safe zone, which sits beside the load gate where the booth can see past the car and the booth's CCTV monitor (on Space Shot about 2 m along the far fence from the gate, on Turbo Drop just past the queue lane on the far side of the gate):

- **Closed fist:** lock the restraints. Only needed after an issue (a RELEASE or a STOP). On a normal load the booth can lock during boarding. The simulated operator waits for the load gate lock.
- **Thumbs up, arm straight up overhead:** all clear, given while the attendant holds ENABLE on the panel. Weigh and dispatch.
- **Fist opening and closing:** a guest has to come off. Release the restraints, and they climb out and leave through the exit.
- **Both arms crossed overhead:** STOP. Cancel the cycle now with DOWN. This one is the game's assumption; the other three are Dorney practice.

The booth acts on a signal only once it can see it. If it does not answer a STOP in time, the attendant presses the platform E-stop. The feed at the lower left lists what reaches your post. In the booth you only see what happens on the platform. The attendant also hears what guests say.

As the attendant, a guest with a problem stops your check at their seat. **I** talks to them: you ask for the item, insist, or reassure. **R** takes a guest off and **X** signals STOP. **H** gives the thumbs up while you hold ENABLE, and **J** gives the closed fist when the booth has to lock again after an issue. Both buttons appear whenever a loaded car is at the station: choosing the right one is your job. A thumbs up before all 12 seats are checked is written up, and the booth cannot act on it without ENABLE. Every signal counts only from the safe zone, in the booth's view. Nobody may be inside the restricted area (the platform inside the perimeter fence) while the ride is in operation; the game stops you at the fence. Rates, lines and timings are game estimates.

### Load attendant procedure

The load attendant's panel has a **LOAD GATE** selector (**M**), an **UNLOAD GATE** selector (**U**), a green maintained **ENABLE** button (hold **C**) and a pilot for each gate's magnet. **B** walks to the next work spot and **G** (held) swings the gate in front of you.

1. The car returns from its cycle. At the panel, turn UNLOAD GATE to UNLOCK (**U**).
2. Walk out through your crew gate into the restricted area and open the unload gate (**B**, then hold **G**).
3. The riders leave. When all have left, close the unload gate, return to the panel, turn UNLOAD GATE to LOCK and LOAD GATE to UNLOCK (**U**, **M**).
4. Walk to the load gate, open it and let the group board.
5. When everyone is through, close the gate, return to the panel and turn LOAD GATE to LOCK.
6. You can reverse the load gate switch while the gate is closed before clearance. The operator locks the restraints once the load gate shows locked, and you check every seat, starting with the nearest. After an issue (a guest taken off or a STOP), give the closed fist (**J**) so the booth locks again.
7. Leave through your crew gate, hold ENABLE (**C**) and give the thumbs up (**H**). Keep holding until the car launches. If you let go, the PLC loses ENABLE: the car will not launch, and a launch countdown already running is cancelled.

The AI attendant follows the same steps when you play the booth.

Riders reach for the handles as the harness comes down. One hand moves to the buckle while the other stays on the handle. The attendant uses the same articulated hands for checks and hand signals. Guests blink, shift their weight and brace during the ride.

## Site reconstruction

[Esri World Imagery](https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9) provided the wider context. Pennsylvania’s [2018–20](https://imagery.pasda.psu.edu/arcgis/rest/services/PEMAImagery2018_2020/MapServer) and [2021–23](https://imagery.pasda.psu.edu/arcgis/rest/services/PEMAImagery2021_2023/MapServer) imagery informed the angled queue, five grouped canopies, two offset shelters and building footprint. The Queue camera shows this reconstruction. Trees, fabric, perspective and image resolution obscure individual rails and gate positions. Those connections, the use and interior of the building and the exact staffing pattern are estimates. The manual gate and electromagnetic lock follow the player's description. The all-clear button and exit controls are game design choices. The surrounding midway is stylized. Approximate landmark positions use © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Possessed

[Play Possessed](https://flyingmaxt.github.io/dominator/dist/Possessed.html)

Open `dist/Possessed.html` offline or use the ride selector. Possessed is an Intamin Impulse (Twist & Spike) at Dorney Park: a suspended U shuttle with 629.9 ft of track, 185 ft spikes, a twisted front spike and a straight rear spike, and one train of seven cars with two rows of two (28 riders). Height limits are 52 to 78 inches.

Walk up to the riders on the platform to see their faces, hands and clothes in detail. Look for the crew’s blue shirts and name badges. The game switches to simpler models at a distance to keep the queue moving smoothly.

### Multiplayer

Choose **Multiplayer · Host or join** in Possessed. **Host as operator** starts a free shift with your settings. Share the room code privately with up to two friends. They choose load or exit and press **Join crew** while the train is home. Select **Back to ride** to run the clock. Joining resets the platform checks. The simulated crew covers vacant posts.

Keep the host tab visible. Online play uses PeerJS Cloud and WebRTC, which may reveal your IP address to other players. Restrictive networks can prevent a connection. Solo play works offline.

### Working with the crew

- Press **Q** to open or close the live crew radio. Ask for platform status, request relief or hold boarding. A hold clears the previous checks. The caller lifts the hold and the crew checks the platform again. The clock keeps running while the radio is open.
- In a solo free shift you can change between booth, load, exit and observer from the radio. Wait for the train to be empty at home, the gates closed and the crew back at their posts. Career assignments and local crew windows keep their own roles.
- Choose **Short staffed** on the shift screen to practice relief delays. A vacant post holds boarding for up to 90 seconds. **Call for float** cuts the remaining delay to at most 15 seconds. The relief worker covers five simulated minutes and waits for a safe handover. You keep control of the assignment during a covered break.
- Press **J** to hide or restore the interface. Double-click or double-tap the scene to restore it. Attendants can now click the nearby gate that needs a pull. At the load post, choose **Face panel** to see the gray box opposite the gate. Its red E STOP latches separately from the booth stop. The guarded green ENABLE flashes when all gates and harnesses lock and stays lit during the cycle. The keyboard controls still work with the interface hidden.

### Practice and shift controls

Choose **Normal service** or one of 15 practice scenarios. **Opening inspection** starts with the power off and a four-part checklist below the desk. Complete the checks, then use the red control power key, RIDE ON and START AUTO in the game. Run two empty trains before passenger service. **Last train** closes the queue five simulated minutes into the shift and lets the waiting line drain.

- Choose **Work the calls** to handle maintenance and supervisor jobs. Take the call below the desk, secure the work area, choose a component using the alarm and the **Shift → Service** readings, then repair, verify and return it to service. A gate needs to settle with its selector closed before verification.
- **Shift → Train** shows car weights, estimated loads, LIM coverage, sensor pulses and a speed plot. Choose any of 28 seats with **Seat camera**. The Shift window also has volume, captions, guidance and graphics controls.
- **Replay last train** follows the recorded train path and its riders. Change views during playback. **Esc** or **End replay** returns to your live shift.
- **Save shift** stores one free shift in this browser. Use **New shift → Resume saved shift** to continue. **Export log** downloads a separate JSON report. Enter a numeric seed for repeatable practice with the same settings and inputs.
- **Local crew** works over HTTP or HTTPS. Host a free shift as operator or spectator. With the train home, use **Shift** to open a load or exit attendant window on the same computer. Leave the host visible and close the Shift dialog to resume play. Closing an attendant window hands that post back to the simulated crew. Career play keeps its own save system.

### Working the ride

- **The cycle.** The train leaves toward the twisted spike and crosses the station four more times under power. After the fifth climb it brakes on the way back from the twisted spike and jogs backward to the mark for about 14 seconds. A cycle takes about a minute. At 1× all sounds come from recordings. Seat POV uses onboard audio. Other views use the station and off-ride mix. Switching views or resuming after a pause keeps your place in the cycle.
- **Walking.** Choose Operator, Load attendant or Unload attendant. Use **WASD** to move, **Shift** to hurry, and drag or use the arrows to look. Movement brings you back to first person. **B** returns you to the desk or guides you back to your post.
- **Operator.** Work the 3D desk or its side view from inside the booth. Watch the other platform on the monitor above the window, or choose **CCTV** for a closer look. When the train parks, the harnesses unlock on their own for 15 seconds and then lock again. To unlock them after that, hold **HARNESS RELEASE** (R); they relock when you let go. Turn **EXIT GATE** (X) and **ENTRANCE GATES** (G) to UNLOCK. This releases the magnets, and opening the entrance gates plays the load spiel. Guests push the gates open and springs close them behind each group. Turn both selectors to LOCK when the old group has cleared the exit and the new group is seated. Set **OPERATOR GATES** (L) to UNLOCK for the gate pulls and harness checks. Once both attendants return and give thumbs up, select LOCK and wait for load-side ENABLE. The two guarded green **DISPATCH** buttons flash when ready. Use either button or **Space** to dispatch. After each cycle there is a 115 second cool-down, counted from when the train parks, before the next dispatch. The simulated operator calls "115" over the PA.
- **Dispatch.** Look up at the pink brackets over the cars. The electrical contacts retract with a clack. The train stays still for about five seconds before launch. The hydraulic restraints stay locked while the contacts are disconnected. Once the train returns to its mark, the contacts lower and the booth can release the restraints again. RIDE STOP or E STOP during the delay cancels the launch.
- **Stops and recovery.** There are no brakes in the station. Any stop drops the LIMs, and the train swings back through the station until it is held in the brake run, the end of the launch track beyond the station.
  - **E STOP** (Esc) latches. The fans stop and the station goes quiet. Pull the top mushroom out (click or C), turn **RIDE RESET** (K), press **RIDE ON** (O), then turn the key to **START AUTO** (U). After an e-stop, or on the first start of the day, the startup horn sounds for longer, with the beeps further apart.
  - **RIDE STOP** shows "QuickStop on OP1 pressed". Once the train is held in the brake run it parks itself, and you then turn to START AUTO.
  - **Hold to run.** After an e-stop or a light curtain stop the train does not park itself. Turn to START AUTO, then hold DISPATCH (Space) while the load attendant holds **ENABLE** (E) at their post. The train backs toward the platform and stops if either of you lets go. Holding all the way from the far end makes it miss park, so let go once it is in the station; the next hold creeps it to the mark.
  - **Light curtains.** A yellow light-curtain post stands at each end of the platform. Something crossing one, such as a dropped loose article, sounds a tone and stops the ride. Only a supervisor can reset a light curtain, so the booth phones one.
  - **Ride errors.** "Train too high on front spike" and "overspeed through station" need maintenance before TROUBLE RESET (T) clears them.
  - **Exit gate.** If EXIT GATE is still at UNLOCK when the ride starts, the gate releases even with no train home. Close it first.
  - **Lamps.** The AUTO lamp is steady while running and blinks rapidly after a stop or fault. The TROUBLE RESET lamp blinks rapidly for a resettable fault and stays steady for a severe one.
  - **Other controls.** **RIDE ON** (O) also restarts the hydraulic pump after a pressure trip. **TEST** (P) tests the LIMs. In MAN (M), hold **HOME POSITION** (H) to bring the train home.
- **Screen.** Use **Enlarge** for the whole desk or **PanelView** for a close look at the terminal. The top blue keys F1–F5 select Main, Harness, Alarms, Cycle and Events. The keyboard accepts 1–5 or F1–F5. Use the terminal arrows to change pages or scroll the event list. Enter acknowledges alarms without resetting them. On Harness, each filled box indicates a locked contact. The upper row is the load side.
- **Station.** Guests wait two to a row behind fourteen silver row gates on the load side. Loose articles go in the bins on the exit side before guests sit. Each hydraulic harness moves smoothly and holds where the rider stops pulling. A partially lowered bar still needs an attendant push before the lock indicator fills. If the pump stops during release, restore it with RIDE ON and hold HARNESS RELEASE again. The black seatbelt is sewn to the outer leg of the harness. Once the harness is down, the rider fastens it into the receiver on the seat pan; some forget. The PLC senses only the harness lock, never the belt. After the ride they collect their belongings from the same cubbies and leave through the paired orange gates by the ramp.
- **Attendants.** On load, pull all 14 magnetic row gates, then check seat 1 in every row. On unload, pull the paired exit gate, then check seat 2 in every row. Select a row and you walk there and turn to face the seat, or walk there yourself. Walking up proves nothing; the check is hands-on:
  - **Take loose articles first.** A guest may still hold a phone or sunglasses. Press **I** to take it; it waits in a bin on the exit side.
  - **Push the harness down.** Hold **F**, or drag the harness downward, until it stops. A bar the rider left short travels down and locks. A rider may need to sit farther back before a second push.
  - **Pull up on the harness.** Once the lock engages, drag upward or hold **F** again to check the hydraulic hold.
  - **Fasten the belt** if the guest has not. Hold F or drag the belt.
  - **Yank the belt.** Hold F or drag the belt to prove the tongue is latched. A loose, trapped or twisted belt needs a refit and a fresh pull.
  - **Empty seats.** Push the harness down and fasten the belt there too.
  - A short pull proves nothing. Return to your rear post and give the thumbs up (**H**); **X** signals stop.
  - **After your thumbs up.** Keep watching your side. A guest who pulls out a phone after your thumbs up needs your stop signal and a return to that seat.
  - **ENABLE.** After both sides signal, the load attendant presses **ENABLE** (E).
  - **What clears the checks.** Releasing the gates clears them. Leaving your post clears your all clear.
  - **Conduct.** Dispatching with an open belt or a phone out on your side counts against your conduct.
- **Views.** Booth, Platform, CCTV, Queue, Trackside, Seat POV, Off-ride, Follow and Orbit. Scroll to zoom. **V** cycles through the views.
- **Career.** Possessed adds two posts to the shared career: load attendant, then operator. A rotation hands over when the train is home and empty. Pace is judged against about three minutes a dispatch (182 seconds): the 115 second cool-down plus the contact delay and the ride.

## Iron Menace

[Play Iron Menace](https://flyingmaxt.github.io/dominator/dist/IronMenace.html)

Open `dist/IronMenace.html` offline or use the ride selector. Iron Menace is a Bolliger & Mabillard Dive Coaster at Dorney Park (2024): 160 ft, a 95° drop, two trains of three cars seating seven across. The whole 2,169 ft circuit is modeled and the trains run it under their own weight: the station and lift, the hold at the edge, the drop, the Immelmann, the zero-g roll beside the lift, the inclined loop, the corkscrew, the last left turn and the brake run. **Seat POV** and **Follow** ride along.

### In a VR headset

Iron Menace also runs in a PC headset (SteamVR, Chrome or Edge). Start SteamVR, open the page, choose a post and press **VR headset** above the scene; if the button then says **Ready · enter VR**, press it once more. The headset is only for looking: every key works as on the screen, controllers are not used, and the game's window has to stay in front to get the keys.

| Key | In the headset |
| --- | --- |
| Enter, or a mouse button | press or hold whatever the mark in the middle of the view is on |
| ← → | turn by 30° |
| ↑ ↓, W A S D | walk |
| Home | set straight ahead and the height again |
| 8 | hide or show the card with the hints |
| V | change the view |
| End | leave VR |

If it is not sharp or not smooth enough, Settings has **Headset picture**; the line under it says how the last visit ran. If nothing shows up, try the browsers' own [test page](https://immersive-web.github.io/webxr-samples/immersive-vr-session.html) first: when that does not work either, the browser, SteamVR or the headset's driver is the cause.

### Posts

- **Operator.** Work the console in the booth on the exit side at the lift end. It follows the photographed desk: CONTROL POWER, the PANEL POWER key (comes out at OFF only), OPERATION MODE (AUTO, MANUAL, TRANSFER; its key, like the bypass's, goes in only when needed: click to put it in, click to turn, hold to take it out), PLATFORM EXTEND and RETRACT, the MAINTENANCE BYPASS key, ACKNOWLEDGE, two guarded ADVANCE & DISPATCH buttons, LOCK ALL and UNLOCK ALL RESTRAINTS, HMI ENABLE, E-STOP, DROP START, E-STOP RESET, LIFT START and STOP, RIDE START and STOP, and the touch HMI (keys **1** to **7** for its pages). Click the controls in the booth view or in the side panel (**Enlarge**, **Tablet**), or use the keys listed under the desk. The monitor on the right shows four cameras. **WASD** or the arrows walk you out of the booth (**Shift** is faster, **G** returns to the desk): to the transfer panel, up the lift to the lift panel or into the maintenance bay. The ride's side of the gates is closed while the ride can run.
- **Load attendant.** You have the back load panel. Once the riders are off, open every empty seat of yours that is still closed: belt off, vest up (**F** beside a seat, or click it). Turn the air gates to OPEN when they are clear and to CLOSE behind the new ones (**G**). After the lock, pull each vest down and check each belt in row 3, and fasten the belt on every empty seat (**F** beside a seat, or click it). Row 2 goes to whoever is done first, you or the front load attendant; starting on it takes it too. With a crew of two, all three rows are yours. When the green ENABLE flashes, hold it (**N**) with your thumb up (**H**) until the train has cleared the station. **O** opens and closes your hand to ask for a row to be opened, **C** points a closed fist to have it locked again, **X** is a stop, **Z** presses or pulls out the STATION STOP on your panel, **T** turns away from a guest and **B** walks back to the panel. The other attendants and the operator are simulated.
- **Watch the crew.** The simulated crew runs the station.

### A cycle

1. The train stops in the station. In AUTO the front gate shuts and the floor in front of the first row comes up by itself; in MANUAL that is PLATFORM EXTEND (**E**). With it up, UNLOCK ALL RESTRAINTS (**U**); the current for that reaches the train through the white contact plates in the platform's edges.
2. Riders leave past the cubbies on the exit side, through one of the two EXIT gates in the fence, round behind the booth and down the steps. The attendants open the empty seats that are still closed. The load attendant opens the air gates once they are clear and closes them behind the new riders.
3. LOCK ALL RESTRAINTS (**L**), once the vests have been up: a restraint that has not been opened and closed since the train came in does not verify, and the HMI lists it as NOT CYCLED. The attendants check their seats, go back to their panels and hold their ENABLEs with a thumb up. All four are needed (the two rear ones with a crew of two).
4. ADVANCE & DISPATCH flashes. Hold both buttons (**F** and **Space**): the floor folds and slides under the concrete, the gate opens and the train leaves. In MANUAL, PLATFORM RETRACT (**R**) comes first.
5. The chain pulls the train to the crest, where the same chain stops with the first row over the edge, holds the train for three seconds and then runs fast to let it go. In MANUAL, DROP START (**O**) releases it. The course takes about 26 seconds.
6. Coming back, the raised white magnetic fins slow the train on the brake run. With the transfer track behind the station empty, the last fins drop and the train rolls on to wait on its drive tires; otherwise the clamp brakes hold it at the end of the run. It advances once the station is empty, the floor is down and the transfer track is home and locked.

**Guests and trouble.** Every guest is a different size, so every vest stops at a different height; the HMI and the check screen show only whether it is past minimum verify. Guests turn up too big for the vest, too short or tall, unwilling, unwell, with hats, glasses or flip-flops, or with a twisted or open belt. To take one off after the lock, the attendant stands in front of the row and opens and closes a hand; the operator touches the row or the seat on the STATION page (**2**), holds HMI ENABLE (**H**) and touches RELEASE. When the guest is clear the attendant points a closed fist and the operator locks again. Somebody may forget a phone, film on the lift or lean over the air gate as a train rolls in, and a buckle can jam. Equipment fails too: lock switches, drives, brakes, gates, lamps, cameras. **Equipment faults** and **Guest issues** on the start card set how often.

**A vest that will not open.** Nothing at the seat releases it. Send RELEASE from the STATION page once more; if it is still shut after the second try, take the battery pack from its charger under the booth's back window, plug it in under the end seat of that row and hold RELEASE (**F** for all of it), or leave that to the exit attendant. The seat stays empty until maintenance has checked it.

**STATION STOP.** The silver mushroom on each attendant panel holds whatever moves in the station, a train rolling in or out and the front floor, while trains on the course run on to their brakes. Once it is pulled out, ACKNOWLEDGE (**N**) and RIDE START (**I**) let the station go again. The red mushroom on top of the box is an E-stop for the whole ride.

**Locking out.** Nobody goes into the restricted area without a lock of their own on the ride. The E STOP LOCKOUT switch is on the right side of the operator panel, above the wood desk, and the hasp and four padlocks hang low on the right wall, under the window, open with their keys in them. **F** does one step after another when you stand beside the panel, or click the switch and the holder: switch OFF, hasp and padlock off the holder, hasp on, padlock closed, key out. Going back it runs in reverse, then E-STOP RESET (**T**), ACKNOWLEDGE (**N**) and RIDE START (**I**). The electrical room under the booth has the same setup, where maintenance locks out for every repair by the track. Two maintenance panels need the power on, so you reach them without a lock while the ride is stopped and handed over to them: the transfer panel in TRANSFER, the lift panel once it is enabled on the HMI.

**Evacuations.** Some breakdowns cannot be fixed with riders on the train: the lift gearbox, the chain guide or the clamps on the brake run. Choose one under **Practice** on the start card, or wait for a bad day. The crew works it in order: talk to the riders (**P**), phone Park Ops (**Y**), empty the station, for the lift open the front gate (MANUAL, PLATFORM RETRACT; it never opens for somebody walking up to it), E-STOP in, PANEL POWER key off and out, the operator's lock in the booth, maintenance's in the electrical room and one for every attendant who goes out, a strap on the rear car and a board in front of the front row. Then somebody takes the ride's one battery pack off its charger in the booth, plugs it into one car after another and holds RELEASE (**F** for all three) to open that row alone. The riders walk down the lift stairs or back along the brake deck, the operator phones in the head count, and the ride comes back with two empty trains. The operator or the load attendant can carry the pack, or leave it to the exit attendant.

**The operator's day.** **P** is the microphone and **Y** the phone, both also on the desk; the number keys pick a line. **Shift report** has riders and trains by the hour, downtime and its causes, evacuations and notes on the shift.

**Opening the ride (9:30 start).** Overnight everything is off: one train stands closed in the station, the other in the maintenance bay, and maintenance has it locked out in the electrical room. Maintenance finishes the track walk and takes its lock off. Then the list beside the view, ticked off by what the ride does: the five cabinets in the electrical room under the booth (walk out past the cubbies and down the exit stairs, or take the **Cabinets** view; **F** throws the next switch, or click a handle), the PANEL POWER key in and on, E-STOP RESET (**T**) and ACKNOWLEDGE (**N**); the brake test on the HMI's BRAKE RUN page (**3**, in MANUAL with HMI ENABLE held); the chain both ways from the lift panel; train 2 out of the bay over the transfer track; every E-stop, the microphone, the floor, the gates and the restraints; and four empty trains. Maintenance signs, you phone Park Ops, and the guests come in. Maintenance will do the cabinets, the lift or the train for you if you phone (**Y**).

**Closing (21:45 start, or any day played to the end).** Once the last riders are off, the same in reverse: LOCK ALL so the attendants close the empty train up, RIDE STOP, one train into the bay and the transfer track back and locked, MODE in AUTO and the loose keys out, PANEL POWER off and its key out, the cabinets off from the air back to the main, a lockout beside them, and the last call to Park Ops. An attendant sees the crew do all of this and does their own part of it.

RIDE STOP (**X**) stops at the next safe point: a train on the lift runs on to the edge and is held there. E-STOP (**Esc**) stops everything where it is: pull it out (**Esc** again), E-STOP RESET (**T**), ACKNOWLEDGE (**N**), RIDE START (**I**). MANUAL adds LIFT START and STOP (**K**, **J**), DROP START, and ADVANCE & DISPATCH moves a waiting train in. TRANSFER takes a train off the ride into the maintenance bay: on the HMI's TRANSFER page (**5**) hold HMI ENABLE (**H**) and touch ENABLE LOCAL PANEL, then work the panel beside the track, either by walking to it or in the **Transfer panel** view: select STORAGE (**Q**), hold TRACK MOVE (**Y**), let go so the pins lock, hold TRAIN FORWARD (**C**); TRAIN REVERSE (**Z**) brings it back. The **Lift panel** at the top of the lift works the chain by hand: with the ride stopped in MANUAL, hold HMI ENABLE on the HMI's LIFT page (**4**) and touch ENABLE LIFT PANEL, then hold LIFT JOG FORWARD (**C**) or LIFT JOG REVERSE (**Z**) at the panel; touch DISABLE before RIDE START. The HMI's pages are OVERVIEW, STATION, BRAKE RUN, LIFT, TRANSFER, ALARMS and EVENTS (**1**–**7**). The HMI shows sensed signals only: hand signals, belts and loose articles are not on it.

Views: Booth, Platform, Transfer panel, Cabinets, Station, Lift, The edge, Lift panel, Brake run, Maintenance bay, Off-ride, Seat POV and Follow. **V** cycles them. Settings chooses the graphics level, the seat and the train. The mouse wheel zooms in on what is under the pointer. The ride's own sounds are short clips cut from the player's two front-row videos; buttons, buzzers and gates are synthesised. See [REALISM.md](REALISM.md#iron-menace-what-is-sourced-and-what-is-assumed) for the sources and for every estimate.

## Hydra the Revenge

[Play Hydra](https://flyingmaxt.github.io/dominator/dist/Hydra.html)

Open `dist/Hydra.html` offline or use the ride selector. Hydra the Revenge is a Bolliger & Mabillard floorless coaster at Dorney Park (2005): 3,198 ft, 95 ft high with a 105 ft drop, seven inversions, two trains of eight rows seating four across. The whole circuit is modeled on the real ground: the JoJo roll straight out of the station, the lift, the drop, the inclined dive loop, the zero-g roll, the two flat spins, the cobra roll between them and the brake run. **Seat POV** and **Follow** ride along.

### Posts

- **Operator.** Work the panel in the booth at the front of the exit side. It is laid out like the photographed one: TRANSFER MODE, DISPATCH READY, MAINTENANCE BYPASS, the floor selector, OPERATION MODE, ACKNOWLEDGE, the UNLOADING GATES selector (**O**, HOLD or RELEASE), LOCK ALL HARNESSES, two ADVANCE & DISPATCH buttons, PANELVIEW ENABLE and UNLOCK HARNESSES on green; CONTROL ON, CONTROL POWER, EMERGENCY STOP and RESET, RIDE STOP and START, LIFT STOP and START on red; the PanelView 1000 between them (keys **1** to **7** for its screens, touch for all eight; its main screen is drawn from the photograph, and touching a part of it opens that part's own screen). **WASD** or the arrows walk you out of the booth (**Shift** is faster, **G** returns to the desk).
- **Load attendant.** You have the rear load panel: the green mushroom ENABLE, the LOADING GATES switch and the E-stop. Once the riders are clear of the train, release the gates (**G**) and hold them again when everyone is through. After the lock, push down every harness and tug every belt on seats 1 and 2 (**F** beside a seat, or click it), and close and belt the empty ones. When the ENABLE lights, hold it (**N**) with your thumb up (**H**) until the train has cleared the station. **O**, **C**, **X**, **T** and **B** are the hand signals and the way back, as on Iron Menace.
- **Watch the crew.** The simulated crew runs the station.

### A cycle

1. The train rolls in over the open floor. In AUTO the front gate shuts and the floor plates swing up from under the platform's edges by themselves; in MANUAL the floor selector (**E**) does that. With the floor up, UNLOCK HARNESSES (**U**).
2. Riders unbuckle, push the harness up and leave to the cubbies on the exit side. The load attendant releases the magnets of the loading gates; the new riders push the leaves open and store their things in the cubby across the platform.
3. LOCK ALL HARNESSES (**L**). A harness that has not been up and down since the train came in does not verify (NOT CYCLED). Both attendants check their side, go back to their panels and hold their ENABLEs with a thumb up. The front load panel's ENABLE counts only when somebody works there.
4. DISPATCH READY lights. Hold both ADVANCE & DISPATCH buttons (**F** and **Space**): the plates drop and swing out under the platform, the front gate opens away from the train and it leaves.
5. The JoJo roll is taken on the way to the lift. The chain runs up to speed for the train and idles behind it. From the crest to the brakes nothing holds the train any more.
6. The service brake slows it, the safety brake holds it until the place behind the station is free, and it waits there on its drive tires for the train ahead to leave.

**The small panels along the ride.** The lift, the service brake, the safety brake and the transfer track each have their own box, as in the video. Their E-stops always work. The rest works with the ride stopped in MANUAL and LOCAL PANELS on at the PanelView's BRAKES or LIFT HILL screen (hold PANELVIEW ENABLE, **H**): hold BRAKES OPEN (**Y**) at a brake panel, CHAIN FORWARD (**C**) or REVERSE (**Z**) at the lift panel. For the transfer track turn TRANSFER MODE on (**R**), go to its panel and hold TRACK TO STORAGE (**Y**), TRACK TO RIDE (**Q**), TRAIN FORWARD (**C**) or REVERSE (**Z**).

Guests of every size, guest issues, faults, locking out, evacuations of the lift and the brake run with the one battery pack, the microphone, the phone, the shift report, opening at 9:30 and closing at 21:45 work as on Iron Menace; the guide in the game has Hydra's own steps. There is no headset mode on this page. See [REALISM.md](REALISM.md#hydra-the-revenge-what-is-measured-and-what-is-assumed) for what is measured and what is an estimate.

## El Toro

[Play El Toro](https://flyingmaxt.github.io/dominator/dist/ElToro.html)

Open `dist/ElToro.html` offline or use the ride selector. El Toro is Intamin's wooden coaster at Six Flags Great Adventure (2006): 181 ft high, a 176 ft first drop at 76 degrees, 70 mph, a cable lift, two trains of six cars seating 36. The lap, the ground, the 436 bents of the structure, the station's walls and the trees around it come from a laser survey of the park. **Seat POV** and **Follow** ride along.

### Posts

- **Operator.** The booth stands at the front of the unload side. The operator's panel has EMERGENCY STOP (**Esc**), STATION ENTRANCE GATES (**O**), the red VERIFY button (**V**), STATION ADVANCE (**F**), STATION DISPATCH (**Space**) and HARNESS RELEASE (**U**). The control desk to its left has RIDE STOP (**X**), E-STOP RESET (**T**), AUTO START (**I**), FAULT RESET (**N**), the BLOCK RESET / MAN / AUTO key (**M**), MOTOR-DRIVE WARM UP (**B**), MAINT. ENABLE (**E**), a HARNESS UNLOCK for each car, the manual-mode buttons and the touchscreen (keys **1** to **5**, or touch). **WASD** or the arrows walk you around, **G** returns to the panel.
- **Rear load attendant.** You have the ride's one ENABLE. After the lock, push down every bar and pull on every belt of your rows on the load side (**F** beside a seat, or click it). When everybody's thumb is up and the ENABLE flashes, hold it (**N**) with your own thumb up (**H**). **O**, **C**, **X** and **B** are the other hand signals and the way back.
- **Watch the crew.** The simulated crew runs the station, a train about every 100 seconds.

### A cycle

1. The train stops on the station brakes. HARNESS RELEASE lets all the bars go and the riders leave to the unload side.
2. Entrance gates to OPEN, and to CLOSE behind the last rider. Riders buckle up and pull the bar down.
3. HARNESS RELEASE again shuts the valves: from here a bar only goes further down. The attendants check their rows and show a thumb.
4. VERIFY takes only when the switches on all 36 seats agree. With the ENABLE held, STATION DISPATCH flashes.
5. Drive tires carry the train around to the foot of the lift. The catch car hooks it, the winch pulls both up at 14 mph, slows them at the top and lets go when the train rolls over. The catch car then returns for the next train.
6. With the station empty and the gates shut, STATION ADVANCE brings in the train waiting right behind it.

In MAN, with the ride stopped, the blue and amber buttons open the brakes and move trains, the catch car and the track switch to the maintenance track, as long as they are held. Afterwards the key goes to BLOCK RESET and then AUTO.

Guests of every size, guest issues, faults, storms, the microphone (**P**), the phone (**Y**), the shift report and closing at 22:00 work as on the other rides. Not built here yet: locking out, evacuating a stopped train, and the opening and closing checklists of Iron Menace and Hydra. There is no headset mode on this page. See [REALISM.md](REALISM.md#el-toro-what-is-measured-and-what-is-assumed) for what is measured and what is an estimate.

## Jersey Devil Coaster

[Play the Jersey Devil Coaster](https://flyingmaxt.github.io/dominator/dist/JerseyDevil.html)

Open `dist/JerseyDevil.html` offline or use the ride selector. The Jersey Devil Coaster is Rocky Mountain Construction's single-rail Raptor at Six Flags Great Adventure (2021): 3,000 ft of track, 130 ft high, an 87 degree drop, 58 mph, three inversions. Four trains of twelve cars run on it, one rider in each car, and they are unloaded and loaded while they roll through the station. **Seat POV** and **Follow** ride along.

### New controls and practice

- **Settings → Shift relief** requests a different post during free play. Finish the current check or dispatch while you wait. Select the same menu to cancel. **B** walks an unload attendant to the marked square for ENABLE.
- **Touchscreen → Menu → Status** opens the I/O monitor and train times. **Alarms** opens the event history. Tap ACK beside one event to acknowledge it. The blue physical ACKNOWLEDGE button handles the whole list.
- **Practice → Service · empty station** starts an empty morning. Choose the booth operator and follow the isolation prompts. Open **Service** to inspect an assembly for 45 simulated seconds or replace it in three simulated minutes. The work runs while the game is unpaused. A **Temporary shift** starts clean and leaves your saved equipment unchanged.
- **Settings → Recorded ride audio only** leaves just the train and restraint recordings. The default mix adds station ambience, machinery, alarms and controls. Return to 1× and close dialogs to hear the ride.

### Posts

- **Operator.** The booth stands on the load side; its door is at the front end, off the platform. OPERATOR ACKNOWLEDGE (**Space**, when it flashes), STATION START (**F**) and STOP (**Q**), LIFT START (**L**) and STOP (**K**), RIDE START (**I**) and STOP (**X**), EMERGENCY STOP (**Backspace** or **Esc**) and its RESET (**T**), ACKNOWLEDGE (**N**), the RIDE MODE key (**M**), BYPASS MODE (**B**), OPERATOR ENABLE (**E**), CONTROL POWER (**O**), the PROSAFE KEY (**J**, turns between OFF and ON), the LOCKOUT (**U**; its hasp and padlock hang on the wall behind you, **R** or a click does one step after another) and the touchscreen (keys **1** to **7**, or touch). **WASD** or the arrows walk you around, **G** returns to the panel.
- **Load check attendant.** Walk along with the train (**F** for the next car, or click it), bring every lap bar down, push it and pull at it, and give a thumb up (**H**). With three attendants nobody checks on this side, and you are the one at the opening in the railing: you see to the guests who cannot come through as they are, and can lift bars in between.
- **Unload attendant.** The same on the other side, and the panel on the column by the white deck box (**B** walks there, into the yellow square on the floor): the green DISPATCH ENABLE at the bottom (**E**, held with a thumb up until the booth has acknowledged), STATION STOP (**Q**) and, on top, EMERGENCY STOP (**Backspace** or **Esc**, again to pull it out). In an evacuation the release bar is yours (**R**).
- **Two, three or four attendants.** Four: a check on each side. Three: two stay where the bars are let go, and one on the unload side brings every bar down, checks it and holds DISPATCH ENABLE. Two: one on each side.
- **Watch the crew.** The simulated crew runs the station, a train about every 50 seconds when nobody holds it up.

### A cycle

1. A train rolls into the rear of the platform. Contacts beside the rail let the ratchet of each lap bar go by itself, car by car. The attendant lifts the bars and the riders leave to the right.
2. Twelve riders come through the opening on the left and sit down. The crew brings every bar down and locks it by hand; behind the contacts a bar only goes further down.
3. Both checks show a thumb (with three attendants there is one). With every bar proven the unload attendant walks to the unload panel and holds DISPATCH ENABLE with a thumb up; that makes OPERATOR ACKNOWLEDGE flash in the booth. Let go too early and the request is canceled.
4. Press OPERATOR ACKNOWLEDGE while it flashes. That one train is now authorized, and both of you let go; both lamps stay lit until it has cleared the station. It rolls on and leaves by itself at the end of the platform, once every interlock allows it. Without an authorization it stops there and waits for the same two buttons, and the next one closes up behind it. This order is the player's best interpretation of how a Raptor is dispatched, not a verified manufacturer's procedure.
5. The lift, the first half of the course, the block brake, the second half, the final brakes, the turn into the station. A train that cannot go on waits short of the top of the lift, in the block brake or in the final brakes.

**The panels out on the ride.** At the foot of the lift, on the block brake, on the final brakes and on the transfer table. With the ride stopped and RIDE MODE off AUTO, choose that view to stand at the panel, or walk there. On MANUAL a train moves on for as long as a button is held; on TRANSFER the table slides it over to one of the four storage bays, whose roll-up door goes up for it.

**More or fewer trains.** One to four can run. The start card sets how many; **Trains** (**Z**) takes one off or puts one on during the day. The booth crosses its arms, the crew stops loading that train, it goes round empty once, and then the table takes it to its bay, by you or by maintenance.

**Opening and closing.** Start at 9:30 and the ride is dark: four trains in their bays, the cabinets off, maintenance's lock on the LOCKOUT in the power room. The list on the right leads through the cabinets, the panel, the brake test, the chain, the trains out over the transfer table, the E-stops, the microphone, the lap bars and two empty laps for each train; maintenance does its part when you phone (**Y**), and Park Ops opens the ride. Start at 21:45, or play to the end of the day, for the same in reverse. The power room is under the platform, down the staff-only stairs at the rear end of the load side; **F** throws the next switch there, **C** opens and shuts the door of the cabinet in front of you (the PLC's at any time, the others once their switch is off), **R** does the next step of locking out.

**Evacuations.** Pick one under **Practice** on the start card, or wait for one. Maintenance takes the PROSAFE KEY and gives up on moving the train; talk to the riders (**P**), get it approved (**Y**), let everybody off at the platform and lock the ride out with your own padlock (**U**, then **R**). Then the unload side walks out with the release bar and lets one lap bar go at a time, front car first, and the riders come back along the walkway. That is the only thing the release bar is for.

### Maintenance

Two more posts on the start card of the Jersey Devil Coaster. As **Maintenance** you look after the ride while a crew runs it. As **Operator and maintenance** you do both: run the panel, and when something breaks, stop the ride, take the PROSAFE KEY, lock out and mend it.

- **Morning sheet** (8:30 start): 28 lines with 261 things to look at or measure, from the lift motor over the switches and brakes to every wheel and lap bar of the four trains. Hold **H** to look and measure, compare the reading with its limit, press **Needs work** on what is wrong, sign the line with **Enter**. Something you sign for and did not notice comes back during the day.
- **107 issues** with their own damage to see and their own repair: dirt, gaps, cut cables, worn pads, seized calipers, flat or punctured tires, a stretched chain, leaking oil and air, blown fuses, loose terminals, dead input cards, worn wheels and bearings, slipping ratchets, cracked shells, bent fins, nests, branches.
- **Repairs by hand**, step by step on the work card: hold **H** for the work, turn with **A** and **D** until a setting is right, let go of the torque wrench at the click, measure (**1** to **7**) to find the bad fuse or fitting, fetch parts from the bins in the storage building, open cabinets with **C**.
- **Faults show their effect, not their cause.** The screen says which switch is dark; whether it is dirt, the gap, the cable or the head you find out there. A second technician can take over.
- **It stays.** Neglected wheels make a train slower and louder, a switch that was only wiped goes dark again, and what you put off is still there on the next shift on this device.

**On foot.** You can walk the whole ride, with your own gloved hands and real tools in view. Fences and ten gates close off everything the ride moves in: the lift, its drive, the block brake (MCBR) with its stair cage, the final brakes and transfer table, the yard, the truck and service road gates, the storage building and the power room. Stand at a lock and hold **H** to unlock and open it, and again to shut and lock it. The red trapped-key locks take the PROSAFE KEY and keep it while the gate is open; the platform's two gates let go only with that key out of the panel; padlocks and doors take a key off your ring.

**Crossing the track** works for every post: signal the operator (**J** as attendant or maintenance, at the edge where no train is), wait until both hands are off the panel, walk straight over. As the operator, **H** shows your hands off the panel and puts them back once they are over.

**.** opens the list of places to go to, **,** the sheet, **V** is the flashlight, **Tab** takes the next thing in reach.

No two trains take the same time: guests hold up the opening, lose shoes, need a hand, tie back hair, change their mind, or come up the exit ramp because they can only board a train that stands. Guests of every size, faults, storms, the microphone (**P**), the phone (**Y**), the shift report and closing at 22:00 work as on the other rides. There is no headset mode on this page. See [REALISM.md](REALISM.md#jersey-devil-coaster-what-is-measured-and-what-is-assumed) for what is measured and what is an estimate.

## Superman: Ultimate Flight

[Play Superman: Ultimate Flight](https://flyingmaxt.github.io/dominator/dist/Superman.html)

Open `dist/Superman.html` offline or use the ride selector. Superman: Ultimate Flight is Bolliger & Mabillard's flying coaster at Six Flags Great Adventure (2003): riders sit down in the station, then the whole row swings up behind them until they hang face down under the track. Two trains of eight rows of four, one loading station. **Seat POV** and **Follow** ride along.

### Posts

- **Operator.** The booth stands at the front end of the exit side and looks down the platform; its front is open, only the sides have glass. On the green plate: hold a ROW (**1** to **8**) or ALL ROWS (**9**) and press UNLOCK HARNESS (**U**), FLAP UNLOCK (**F**), LATCH HARNESS (**K**) or LOCK HARNESS (**L**); ADVANCE DISPATCH (**Space**), PANELVIEW ENABLE (hold **H**). On the red plate: RIDE START (**I**) and STOP (**X**), LIFT START (**O**) and STOP (**J**), CHASSIS UP (**E**) and DOWN (**C**, hold), ACKNOWLEDGE (**N**), E-STOP (**Esc** or **Backspace**) and its RESET (**T**), and the keys OPERATION (**M**), TRANSFER (**R**), MAINTENANCE (**B**), TRAIN ERROR BYPASS (**Z**) and PANEL. **,** and **.** page the PanelView, or touch it. **P** is the microphone, **Y** the phone, **/** the list of trains, **Q** shows both hands off the panel for somebody who wants to cross. **-** hides the console, **=** the event log, **0** is full screen.
- **Load attendant.** Open the queue gates (**G**), walk with **WASD** and press **F** at a seat, or click it: push the harness, look at both foot flaps. Pull up on the seats the booth calls out. Open and close your hand (**O**) to have a row opened again, a closed fist (**C**) once it is shut. Then ENABLE (hold **N**) with a thumb up (**H**) until the train has cleared the station, and again for the train that comes in until its seats are down. **J** asks to cross the track between two cars of a parked train: wait until the operator shows both hands off the panel, then go straight over.
- **Maintenance** and **Operator and maintenance**: see [below](#maintenance-on-superman).
- **Two, three or four attendants**, or **Watch the crew**.

### A cycle

1. A train stops with its riders still lying down. Both ENABLEs held, the row beams bring the seats down and the floor comes up. Let go too early and the seats stop part way: hold CHASSIS DOWN.
2. ALL ROWS with FLAP UNLOCK and UNLOCK HARNESS. The riders leave to one side, the queue gates open, the next ones sit down.
3. ALL ROWS with LATCH HARNESS: now a harness goes down but not up. The attendants check their two seats of every row.
4. After each row that both sides have checked, hold its ROW and press LOCK HARNESS. A seat whose pins do not go out flashes: call it out, the attendant pulls up on it, lock the row again.
5. Queue gates shut, both ENABLEs held with a thumb up: ADVANCE DISPATCH. The floor goes down, the seats swing up, the pins lock, and after about eight and a half seconds the train leaves.
6. A row too heavy to lift stops part of the way, most often row 7. Bring it down with CHASSIS DOWN and have its riders split up.

**One train or two.** Start with either, and change it during the day (**/**). A train that comes off is not loaded any more: it goes round once empty, and while the other one stands in the station the ride is stopped, TRANSFER enabled and the train put into storage, by you at the transfer panel or by maintenance over the phone. One that comes on goes round empty once before anybody boards it. Park Ops calls when the line asks for more or fewer.

**Guests cost time**: at the gate, at the seat, during the check, after getting off, and when somebody comes up the exit ramp to board. The shift report says what held up a waiting train.

**Out on the ride** are the transfer panel behind the station and the box at the foot of the lift. Walk there, or choose the view. **Practice** on the start card begins with a train stopped on the lift or in the safety brake: phone, lockout, then the long crank and the two keys from their hooks in the booth, one row after the other from the back. **Opening and closing**: start at 9:30 or at 21:45.

### Maintenance on Superman

As **Maintenance** you look after the ride while a crew runs it. As **Operator and maintenance** you do both: run the panel, and when something breaks stop the ride, lock it out, find it, repair it and start again.

- **Morning sheet** (8:30 start): 29 lines with 233 things to look at or measure: the lift's drive and chain, the chassis pins, tires, brakes, switches, the transfer track, the beams that move the seats, the cabinets, and on both trains in the storage shed every wheel, harness, foot flap and chassis pin. Hold **H** to look and measure, compare with the limit, press **Needs work** on what is wrong, sign with **Enter**. What you sign for and did not notice comes back during the day.
- **130 issues**, each with its own damage to see and its own repair, step by step on the work card: hold **H** for the work, turn with **A** and **D** until a setting is right, let go of the torque wrench at the click, measure and choose (**1** to **9**), fetch parts from the store under the shed, open cabinets with **C**.
- **Lock out first.** Phone the booth (**Call the booth**, or **H** at the work); it brings the trains in and stops the ride. Then LOCKOUT switch OFF, hasp and your own padlock in the electrical room, one step for each **F**. Now the gates to the track open for you. Afterwards the same in reverse, and tell the booth it can have the ride back. With both jobs you stop it yourself and lock out in the booth or in the electrical room.
- **On foot** you can go everywhere: beside and under the lift and up the ladder to its drive, along the service brake, the safety brake and the transfer track, into the pit under the pretzel loop, through the shed and up its walkway between the trains. Thirteen gates close off what the trains run in. Seven have a bolt that lets go only behind your own lock, and the ride does not start while one stands open; four have padlocks, two are doors. Stand at a lock and hold **H**.
- **A second technician** can take over a fault or the rest of the sheet.
- **It stays**: wear of every wheel, pin and harness, and what you put off, on this device. **Service record** on the start card turns that off.

**.** opens the list of places to go to, **,** the sheet, **V** is the flashlight; with both jobs also **[**, **]** and **\\**, because at the desk the other keys belong to the panel. **Tab** takes the next thing in reach, **J** crosses the track by hand signal.

The panel is that of the sister ride at Six Flags Great America, because no photograph of Great Adventure's own has been found yet. REALISM.md says what is measured and what is assumed.

## Kingda Ka

[Play Kingda Ka](https://flyingmaxt.github.io/dominator/dist/KingdaKa.html)

Open `dist/KingdaKa.html` offline or use the ride selector. Kingda Ka was Intamin's 456 ft launched coaster at Six Flags Great Adventure, open from 2005 to 2024 and since demolished: a hydraulic winch pulls a train to 128 mph in three and a half seconds. It is modeled as it stood before the drop ride was hung on its tower in 2014. **Seat POV** and **Follow** ride along, **Winch** shows the hall under the tower's foot.

Two station tracks side by side, two places on each: LEFT and RIGHT STATION 1 and 2, as somebody facing the launch sees them. Four trains load at once. While one side loads, the other side's two trains go, one behind the other.

### Posts

- **Launch operator.** Upstairs at the front of the station, at the panel of the photographs. A train rolls from the station to the launch by itself. Look down the track, play the warning with LAUNCH SPIEL (**V**), then hold both LAUNCH buttons (**Space**). The train rolls back a little onto the catch car, the brakes in the launch track drop, and about five and a half seconds later the winch pulls. MOVE TRACK SWITCH (**F**) lets the other side out when it flashes. RIDE START (**R**), AUTO MODE START (**I**), RIDE STOP (**X**), LAUNCH RESET (**N**), the BLOCK RESET that flashes (**B**), E-STOP (**Esc**; again to pull it out) and its RESET (**T**), the power key (**O**), mode key (**M**), boost key (**K**) and LAUNCH BOOST (**L**). Microphone (**P**), phone (**Y**).
- **Station attendant.** At the panel of RIGHT STATION 1. PARK TRAIN (**U**) holds the train and lets the restraints up; ENTRANCE GATES (**G**); walk with **WASD** and press **F** at a seat, or click it: push the bar down, pull up on it, pull on the belt. Thumb up across the train (**H**). When both thumbs are up and the gates are shut, RESTRAINTS CHECKED flashes (**V**), then DISPATCH (**Space**) or ADVANCE (**E**). An open hand (**O**) in front of a guest who cannot ride, then PARK TRAIN again: every bar comes up and the whole train is checked again.
- **Maintenance** and **Operator and maintenance**: see [below](#maintenance-on-kingda-ka).
- **Watch the crew.**

### What is different here

- **Motion blur and camera shake.** From a seat the world rushes past and the launch presses the head back; beside the track the train smears and the picture trembles. Settings has a switch for both.
- **Rollbacks.** Now and then a train does not make it over the top and comes back down. The brakes in the launch track have come up behind it and hold it. Tell the riders, push LAUNCH BLOCK RESET: the brakes let it down to the launch position. Then launch it again, with boost.
- **One to four trains**, chosen on the start card and changed during the day with **Trains**: the crew stops loading a train, it goes empty to the transfer track and over to storage, or comes back the same way.
- **Opening**: start at 9:00 with everything dark, or at 10:30 with the power already on. The list on the right leads through it: cabinets on, warm-up, RIDE START, each block looked at and its blue button pushed, every platform's E-stop, gates and restraints, the launch track brakes and the switches by hand, empty launches.
- **Closing**: start at 21:45. The line is closed, the last guests ride, the trains go to their places for the night, the oil pressure comes down, the cabinets go off and the ride is locked out.
- The restraints are hydraulic and make no ratchet noise. The panel only knows whether each bar is past its minimum position.

### Maintenance on Kingda Ka

As **Maintenance** you look after the ride while a crew runs it. As **Operator and maintenance** you do both: run the launch panel, and when something breaks stop the ride, lock it out, find it, repair it and start again.

- **Morning sheet**: 39 places with 280 things to look at or measure: the winch and its drum, the launch cable and the pulley at the far end, the oil and the accumulators, the catch car, the brake fins and their cylinders, both track switches, the transfer table, the tires, the brake run, the top of the tower, the cabinets, and on all four trains every wheel, lap bar, shoulder restraint and brake fin. Hold **H** to look and measure, compare with the limit, press **Needs work** on what is wrong, sign with **Enter**. What you sign for and did not notice comes back during the day.
- **143 issues**, each with its own damage to see and its own repair, step by step on the work card: hold **H** for the work, turn with **A** and **D** until a setting is right, let go of the torque wrench at the click, measure and choose (**1** to **9**), fetch parts from the workshop, open cabinets with **C**.
- **Lock out first** where a train, the cable or a cylinder can move. Phone the booth, which stops the ride; then LOCKOUT switch OFF, hasp and your own padlock in the electrical room, one step for each **F**. Afterwards the same in reverse, and tell the booth it can have the ride back. With both jobs you lock out in the booth or in the electrical room. The cabinets, the winch hall, the storage tracks and the ground under the brake run need no lock.
- **On foot** you can go everywhere: along the launch track, through the winch hall, under and beside the brake run, and to the top of the tower at 126 m with the service hoist (**E** up, **Q** down, from its landing or from the car). Seventeen gates and doors close off what moves; some have a bolt that lets go only behind your own lock, others a padlock. Stand at a lock and hold **H**.
- **A second technician** can take over a fault or the rest of the sheet.
- **It stays**: wear, and what you put off, on this device. **Service record** on the start card turns that off.

**.** opens the list of places to go to, **,** the sheet, **\\** or **V** is the flashlight, **Tab** takes the next thing in reach.

There is no evacuation yet and no headset mode. See [REALISM.md](REALISM.md#kingda-ka-what-is-measured-and-what-is-assumed) for what is measured and what is an estimate.

## Sources and limits

This is an independent game for entertainment only. It does not provide operating procedures or training. No verified Dorney employee manual, surveyed station plan or Dorney console photograph was available. The game interprets the gates, booth, queue, inspection sequence, buttons, lighting, sounds, timings, pressure readings, stop and recovery behavior. The auxiliary controls are additions for playability, and the CCTV camera's mounting is the game's choice. The scenery is stylized.

- [Dorney Park’s ride description](https://www.sixflags.com/dorneypark/attractions/dominator) supplies the ride profile references for a 160 ft launch and 175 ft lift. A 240 Hz model simulates acceleration, rebounds and a controlled return. Speeds, forces, delays and load compensation are game estimates.
- [Canobie Coaster’s off-ride footage](https://www.youtube.com/watch?v=V89_vTTRKnI&t=114s) and [William Brach’s gallery](https://brachphotography.com/parks/dorneypark/dominator/) informed the gondola, four-seat and two-seat faces, white fencing, striped canopies and tower colors. The [Dorney guest accessibility guide, page 25](https://media.qrtiger.com/files/2026/06/dp-26-0016-guest-accessibility-guide-2026.pdf#page=25) describes the shoulder harness and belt.
- The [Dominator seat close-up](https://brachphotography.com/parks/dorneypark/dominator/images/11dorney-dominator-12.jpg), the player's two-seat reference and a [Maliboomer detail photo](https://parkvault.net/wp-content/uploads/2020/11/maliboomer-dca-1.jpg) informed the black bucket seats, curved shoulder pads, exposed grips, lap cushions and belt fittings. All geometry is generated in the game.
- The player supplied a **StratosFear Screamer** panel photograph from Alabama Adventure. It informed the layout, gauges and control rows. The [Theme Park Review account of Maliboomer](https://themeparkreview.com/forum/topic/36235-the-control-panel-enthusiast-thread/) informed the cycle modes, weigh posts and three DOWN responses. See [REALISM.md](REALISM.md) for evidence and limits.
- [S&S Service Bulletin 200117 (2018), via ADIPS technical bulletin 449](https://adips.co.uk/technical-bulletins-library-dir/449-SS-Worldwide-restraint-upgrade.pdf) covers S&S Double Shot, Space Shot, Turbo Drop and Combo towers built 1996–2004. It says they were built with a single hydraulic shoulder restraint and a fixed belt, and it requires an upgrade to a mechanical "bumpy rod" ratchet, a new seat with a redundant mechanical system, or an added lap belt. The game models the mechanical ratchet with a minimum-closed switch and a pawl switch per seat. Which option Dorney chose was not found.
- [Parkvault's S&S freefall history, part 8](https://parkvault.net/2020/11/01/ss-space-shot-prototypes-part-8-of-our-freefall-series/) and the Wikipedia Space Shot article describe the car being lifted slightly off the station and weighed before the launch. The exact post layout and load sensors at Dorney remain unverified.

Guests and crew are characters of the [Microsoft Rocketbox avatar library](https://github.com/microsoft/Microsoft-Rocketbox) (Copyright (c) 2020 Microsoft, MIT license, see people/LICENSE-rocketbox.txt), scanned and photographed clothes, skin and hair included. tools/avatars.py reads their files, puts them on the game's skeleton and packs 34 of them: 21 adult guests, three children, three large guests, five of the ride crew and two mechanics. Bodies are resized and reshaped, some heads sit on other bodies, plain clothes come in 14 shirt and six trouser colors, and the crew's polo, name tag and ID card are made by tools/wardrobe.py. Names on the tags are invented; none of them is a real person. Walking, standing, seated and signalling poses are procedural. No motion capture is used.

- [Six Flags' Dorney Fast Lane page](https://sixflags.com/dorneypark/fast-lane) lists Dominator among the Fast Lane rides. Coasterpedia and Undercover Tourist list the 48 in minimum height.

The [PanelView Standard manual](https://literature.rockwellautomation.com/idc/groups/literature/documents/um/2711-um014_-en-p.pdf) describes the color palette, custom application screens, startup tests and the touch-only PanelView 600 (pp. 18, 48, 67, 239, 267–268). The game uses a 320 × 240 color raster, 20 × 30 pixel touch cells and original bitmap lettering. The supplied photo shows the enclosure. The ride-specific screens are a reconstruction.

## Editing and testing

From the extracted source folder, use Node 22 and npm.

```sh
npm ci
npm test
npm run build
```

Source is in two folders. `engine/` is the shared park engine: career, write-ups, the park day and weather, the queue line, guest traits, people and graphics. `rides/dominator/` holds everything specific to the Dominator, and its `main.js` is the build entry. The engine never imports ride code, so a second ride can reuse it; `engine-tests.mjs` checks that with a made-up ride. The module notes below give each file's name within those folders.

The build creates dist/Dominator.html and an identical preview.html. Three.js is bundled under its MIT license. To preview over HTTP, run `node serve.cjs` and open http://localhost:8765. Adding `?debug` exposes `window.__dom` for stepping the simulation and timing frames from the console.

- console.js holds the PLC permissives and interlocks, executes panel and touch-screen commands, and logs events and samples the two tanks.
- faults.js holds the fault catalog, the random failure points in the cycle, the compressor, wind and gate re-latch plant, and the maintenance technician.
- terminal.js draws six instrument pages and shares their touch targets across all three views.
- queue.js models the two paths, arrival intervals, guest spacing and handoff to boarding.
- drag.js projects the mouse movement onto the gate handle’s arc.
- boarding.js models individual harness and belt positions, guest timing, missed steps, teammate corrections and switch readouts.
- inspection.js measures pulls relative to screen height and animates recoil. Pull travel and resistance are game effects.
- controller.js scans contacts and relay states. air.js models temperatures, flow and pressure response.
- station.js presents the Station book. operations.js manages duty and signals. workshop.js defines work orders and component wear.
- passengers.js handles parties and gate encounters. public-address.js plays the bundled PA and optional local microphone audio. The original scripts in pa/generate.py use FFmpeg with Carnegie Mellon Flite's slt voice to regenerate the bundled clips.
- jerseydevil-gates-tests.mjs opens and locks every gate of the Jersey Devil Coaster, walks a flood of real steps to every place with the gates open and with them locked, climbs the spiral stairs and crosses the track at every post.
- superman-tests.mjs checks the track of Superman: Ultimate Flight, superman-ops-tests.mjs (parts 1 to 4) its desk, seats, blocks, transfer track, evacuations, opening and closing.
- superman-maintenance-tests.mjs lets a robot that uses only what a player has repair all 130 issues of Superman in the morning and find the causes of its faults during the day; superman-gates-tests.mjs opens, locks and walks through its thirteen gates and crosses the track.
- kingdaka-tests.mjs checks Kingda Ka's course, launches, rollbacks, switches, station panels, faults and a whole day; two of its players know nothing and only do what the hints on the screen say, and one walks to every post.
- kingdaka-maintenance-tests.mjs lets a robot that uses only what a player has repair all 143 issues of Kingda Ka and find the causes of its faults during the day; kingdaka-gates-tests.mjs opens, locks and walks through its seventeen gates and rides the hoist; kingdaka-day-tests.mjs plays whole days from dark cabinets to the night lock with one to four trains, by hand, and with trains coming and going.
- systems-tests.mjs exercises maintenance handbacks, opening, closing, passenger encounters, signal response and simulated controller inputs.
- shift.js coordinates roles, staff actions, the magnet, gate movement and all-clear.
- site.js builds the shared room, feeder rails, queue shelters, entrance and paths.
- finite.js keeps a color that is not a number from leaving any material; the glow would spread it into a black box.
- look.js holds the sky shader, environment lighting, weathering shader patch, grass and paving textures, view-following shadow and the post-processing chain with its automatic quality fallback.
- foliage.js builds trees, hedges and the distant treeline from leaf cards, with crown-shaped normals, wind sway and leaf-shaped shadows.
- sim.js contains both ride profiles, physical model, operating states and attendant route.
- platform.js contains the seating geometry, collision bounds, routing and walking controls.
- walk.js handles the first-person interface, mouse grabs, keyboard checks, map and touch input.
- booth.js defines the twelve control positions and builds the 800T hardware. desk.js adds the faceplate, gauges, display, interaction surfaces and monitor hardware.
- world.js draws the park, towers, cars, people, moving gates, hands and cameras, including the live render-to-texture video feed.
- riders.js plans each load's guest incidents and resolves them at the seat, after the all-clear and at unload. It keeps the platform feed and the crew's hand signals.
- seat.js builds the seat pans, padding, moving harnesses and metal fittings shared between both towers.
- rider-pose.js follows the restraint hinge, belt and rider motion in seat coordinates.
- people-tests.mjs checks animation continuity, hand contact and the first-person inspection arm.
- people.js skins and poses the bundled people, appearance.js dresses them. people/ holds the generated data. Regenerate it with tools/avatars.py (see HANDOFF.md).
- page.html defines the responsive layout, camera panel viewport and guide.
- main.js connects the controls, gauges, audio and two simulations.
- soak.mjs runs a scripted operator with random faults for hours of simulated time and reports any stall: `node soak.mjs [fault rate] [hours]`.
- HANDOFF.md is the developer handoff: design decisions, sources and unverified assumptions.
- day.js manages park scenarios. trace.js records motion for the graph and CSV exports.
- program-tests.mjs exercises the playable Shift on both towers, including AUTO, MANUAL, phase-dependent DOWN, repeat dispatches in all roles, queue overflow, opening and closing.
- verify.mjs tests both sides, concurrent operation, frame rates, the independent crew, the optional legacy WEIGH guard, stops, Operator Down, crew rechecks and reseat, forced faults including pawl faults, the maintenance phone, maintenance repairs, jogs, keyed resets and test cycles.
