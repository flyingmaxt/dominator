# Dominator realism and evidence

This build uses the 2026 public guest guidance as its reference season. Earlier imagery, reports about other S&S towers and the player's observations fill gaps. The game is for entertainment. Its simulated controls, alarms, timings and recovery sequences cannot be used to operate a ride.

## What the sources support

| Reference | What it establishes | What remains uncertain |
| --- | --- | --- |
| [Dorney Park, Dominator](https://www.sixflags.com/dorneypark/attractions/dominator) | 200 ft structure, Space Shot to 160 ft, Turbo Drop to 175 ft, faster-than-free-fall description, rebounds and a 48 in minimum | The heights are profile targets. They do not specify the position of a particular seat, instantaneous speed, force or the time history. |
| [Dorney Park 2026 guest accessibility guide](https://media.qrtiger.com/files/2026/06/dp-26-0016-guest-accessibility-guide-2026.pdf#page=25), pp. 18, 20, 25–26 | Shoulder harness, between-the-legs belt, alternate access via the exit and guest restrictions, including loose articles | The alternate-access path, how often it is used and how items are stored are approximations. The game omits strobe effects. |
| Player's photo of StratosFear Screamer at Alabama Adventure | Two upper-left key switches, two rows of five controls, central PanelView, stacked gauges and tags next to the red stop | The game interprets obscured markings and functions. The upper keys select maintenance and reset it, the red reset handles both stops and faults, amber requests DOWN, BOOST launches and the white button tests lamps. The cabinet size and Dorney installation are unverified. |
| Player's guarded button photo and [Rockwell Automation, 800-TD009](https://literature.rockwellautomation.com/idc/groups/literature/documents/td/800-td009_-en-p.pdf), pp. 63–67 | Standard 45.2 × 46.4 mm legend plate and 37.3 mm projection for the illustrated illuminated push button. The photo shows a smooth pierced metal guard, knurled retaining ring and concentric lens ridges. | The game scales the hardware and plates to fit the image. The exact part numbers, rear connections, hole spacing and lens profile are unconfirmed. |
| [Rockwell Automation, PanelView Standard 2711-UM014G](https://literature.rockwellautomation.com/idc/groups/literature/documents/um/2711-um014_-en-p.pdf), pp. 18, 48, 67, 239, 267–268 | The touch-only PanelView 600 Color uses a 320 × 240 TFT, 115 × 87 mm active area, 16 × 8 touch cells and a fixed color palette. It runs a custom application. | The six screens, abbreviated self-test, red and green indications, lettering and controller addresses are the simulator's interpretation. The photo does not reveal a readable application. |
| [Theme Park Review, The Control Panel Enthusiast Thread](https://themeparkreview.com/forum/topic/36235-the-control-panel-enthusiast-thread/), sfmman2000, March 14, 2012 | The supplied sequence describes Maliboomer. It includes a green WEIGH control, hydraulic posts, a load-based charge, AUTO and MANUAL, and distinct consequences of DOWN during weigh, fill and launch. The thread also shows StratosFear hardware. | This first-person account concerns another ride. The game's precise delays, button mappings, vent rate and slow return speed are choices for play. |
| [S&S tower overview](https://www.s-s.com/towers) and Parkvault on [Space Shot](https://parkvault.net/2020/11/01/ss-space-shot-prototypes-part-8-of-our-freefall-series/) and [Turbo Drop](https://parkvault.net/2020/11/09/turbo-drops-and-taller-towers-part-9-of-our-freefall-series/) | Pneumatic ride family, load compensation, cylinder and cable concept, lift, summit brake, recharge and drop | The separate air plants, effective pressure curves, damping, top hold, sheaves and travel are model assumptions. No measured tank volumes, valve curves or cycle traces were available. |
| Player's two-seat S&S photo, William Brach's [2011 Dominator close-up](https://brachphotography.com/parks/dorneypark/dominator/images/11dorney-dominator-12.jpg), [2018 Space Shot](https://brachphotography.com/parks/dorneypark/dominator/images/18dorney-dominator-03.jpg) and [2018 Turbo Drop](https://brachphotography.com/parks/dorneypark/dominator/images/18dorney-dominator-02.jpg) | Black seat pans with raised edges, narrow dark back pads against the light car, a wide lap cushion and dark centre belts. The supplied photo shows the profiles of the pads and the centre latch. | Hardware revisions, dimensions, belt material, pivot construction and exact colour today cannot be determined from these photos. |
| [Maliboomer photo via Parkvault](https://parkvault.net/wp-content/uploads/2020/11/maliboomer-dca-1.jpg) | Another S&S installation shows the shoulder bend, metal tubes below the shoulder pads, padded lap wings and bright latch lip. | Used for shape details. It does not establish identical parts or equipment on Dominator. |
| [S&S Service Bulletin 200117 via ADIPS](https://adips.co.uk/technical-bulletins-library-dir/449-SS-Worldwide-restraint-upgrade.pdf), 2018 | Several restraint upgrades for a range of 1996–2004 towers | The bulletin alone cannot identify the installed Dorney modification. Ratchets follow the player's report. CLSD and LOCK switches are a game convention. |
| [OpenStreetMap around Dominator](https://www.openstreetmap.org/#map=17/40.5780/-75.5325), © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL | Relative positions and directions of nearby landmarks | Track profiles, terrain, trees, train paths and night lighting are stylized. See README for the earlier imagery and photo references. |

## Lamps, PLC status and guests

- **Lamps.** A flashing lamp means the PLC will accept the button, and a steady lamp means its function is running. This is a common convention on ride and machine panels. Which functions Dorney's program lights, and when, is unverified.
- **PLC status.** The status line and HMI only report what a controller can sense: gate switches, the magnet, the per-seat CLSD and LOCK switches, the attendant's ENABLE input and the program step. Guest-side states such as boarding or checking appear only in the platform view and the hints, never on the HMI.
- **Guests.** The incident types follow the public guest rules on loose articles and the shoulder harness and belt described in the 2026 accessibility guide. The rest is common amusement-ride experience. The frequencies, dialogue and timings are game estimates. The hand signals follow the player's account of Dorney practice: a closed fist for lock restraints (shown only after an issue, per the player; on a normal load the operator locks once the load gate shows locked), a thumbs up with the arm straight up overhead for all clear, and a fist opening and closing for release restraints. Arms crossed overhead for STOP is the game's assumption, since no Dorney source was found for it. The attendant signals from their own safe zone, a fenced pen with its own gate and the attendant panel, outside the restricted area, following the player's account of the real procedure (unload gate, load gate, lock on the panel, inspect, exit, hold ENABLE and thumbs up). The pen is beside the load gate, as the player described; its exact size and position (the nearest stretch of fence the booth can see past the car) are the game's choice. The attendant panel's maintained button is ENABLE, per the player. The booth monitor is a fixed CCTV camera covering the seats the booth cannot see; its pole mount and aim are the game's choice. All of this follows the rule that the booth and platform do not use radio for normal operation.
- **People.** Guests and crew use MakeHuman's CC0 base mesh, morph targets, proxies, skins, hair and clothing, via the CC0 `ara3d-data` package. Body shapes use MakeHuman's macro targets for gender, weight, muscle, height and ancestry, with heights kept between about 1.50 and 1.90 m. Poses are procedural. No motion capture is used.

No park operating manual, synchronized multi-angle recording, accelerometer data, authenticated control audio or surveyed station plan was available for this reconstruction.

## Simulator assumptions for operations and maintenance

The 60 Hz controller scan, contact delays, K2 relay, I/O words and maintenance diagnostics are invented for the game. The simulation tracks a receiver, tank, effective valve travel, heat, compressor use and four lifting posts. Flow and motion use tuned curves. There are no measured Dorney pressure, temperature or acceleration traces behind these values.

The morning inspection, nightly report, hand signal acknowledgments, crew rotations, component wear and service orders are gameplay scenarios. Each tower stores its own usage history in the browser. The five PA scripts use synthesized speech from Carnegie Mellon Flite through FFmpeg. No actual park audio or internal maintenance documents were available.

## Career, park day and weather assumptions

- **Career rules are game design.** Training one position at a time, two supervised sign-off shifts, half-hour rotations, the scoring weights, the 165 s pace target, progressive-discipline thresholds, point decay, pay rates and the operating calendar are inventions modelled on common seasonal ride-crew practice. None of it is Dorney Park or Six Flags policy.
- **Pace target.** 165 s is the simulated crew's own median gap between dispatches with a full queue (Space Shot 165 s, Turbo Drop 169 s at a busy 13:30 start with rider issues off). It measures the game, not the real ride's capacity.
- **Fast Lane.** Six Flags lists Dominator on Dorney's Fast Lane. The short lane beside the entrance, the one-in-four merge ratio and the share of pass holders are game choices. Where the real Fast Lane joins the station was not found.
- **Lightning hold.** Parks commonly hold outdoor rides while lightning is nearby and resume 30 minutes after the last strike. The ten-mile radius, Park Ops calling the booth phone, the unload of a loaded car and the storm timing are game assumptions. The PLC and PanelView show nothing about weather. The hold reaches the operator by phone and the attendant by their lead.
- **Height check.** The 48 in minimum is Dorney's published requirement. How the marker reads, the one-inch descriptions and the consequences of a wrong call are game design.
- **Demand curve.** Quiet after opening, an early-afternoon peak, a dinner dip and an evening bump. This is a plausible shape, not measured attendance.

## Demon Drop: what is sourced and what is assumed

Sources were found by web search in December 2026. The Wikipedia, Coasterpedia, park and forum pages could not be opened from the build environment, so these facts come from search summaries of those pages. The player later supplied six reference images including the operator desk, cars and tower. No operating manual, controller program or dimensioned station drawing was available.

| Fact | Source | Use |
|---|---|---|
| Intamin first-generation Freefall, opened at Cedar Point in 1983, moved to Dorney Park, opened July 8, 2010 | Wikipedia (Demon Drop) | Guide text |
| 131 ft tower, 60 ft drop, 55 mph, 48 in minimum | Wikipedia infobox and mirrors | Tower height, speed check, height marker |
| Six cars, each seating four side by side | Dorney spokesman quoted on CoasterCrazy forum; Wikipedia infobox | Car count, seats |
| Over-the-shoulder harnesses | Ride descriptions | Seats |
| The station loads three cars at a time, then sends them out to wait for their turn up the tower | NewsPlusNotes, 2010 opening post | Three load positions, cars waiting at the tower base |
| The car rolls backwards out of the station to the foot of the tower, is lifted straight up inside it, then moves forward onto the drop track outside the tower | Coasterpedia (Free Fall) | Lower track into the tower, lift inside, top transfer to the front face |
| 60 ft vertical fall, then another 33 ft while levelling out | Coasterpedia (Free Fall) | `geo.fall` 60 ft; curve radius 33 ft |
| Ride area about 57 m by 12 m, height 40 m | Coasterpedia (Free Fall) | Footprint check in dd-tests |
| Riders end on their backs; fin brakes | Pointbuzz forum, Cedar Point fan wiki | Runout and brake fins |
| The car is swung down by a mechanism and moves in reverse down a 45 degree ramp to another track, where it returns upright | Wikipedia (Freefall) and Coasterpedia summaries | Swinging end section, 45 degree ramp, lower track |
| A second set of wheels for the transfer and loading area (on Sky Screamer, another first-generation Freefall) | Search summary of a Sky Screamer description | Floor wheels on a centre rail for the lower track and station |
| A car does not enter the lift until the previous car has completed its descent; anti-rollbacks were doubled after 1984 | Freefall history summaries | Lift interlock |
| Cars 2 and 3, side and three-quarter views | Player photographs | Cabin proportions, riveted aluminium, high number plates, guide rollers, open side windows, four padded hoops, grated deck, sloping grille and interior sign. The model uses the blue Dorney wrap from car 2 on all six vehicles. |
| Low-angle view of the track and two exterior views of the tower | Player photographs | Teal structural steel, exposed dark running rails, stair flights, landing rails, narrow corrugated crown and lettering. The red coaster and shed provide approximate background scenery. |
| Player's Demon Drop tower photo (station corner) | Photo in the conversation | Station canopy colour, fascia with white cornice and dentils, corner turret, dome skylight, blue posts, black iron queue fencing, globe lamp posts, blue clapboard building with grey shingle hip roof (used for the operator booth). Plan layout, heights, bracket shape and lamp positions are estimated; the booth's position relative to the platform is a game choice, not from a photo. |
| Allen-Bradley 800T operators (Rockwell 800-TD009) | Rockwell publication; the photographed desk | 3D hardware on the Demon Drop desk: guarded illuminated pushbuttons, flush PANELVIEW ENABLE, jumbo illuminated DISPATCH mushrooms, twist-release ESTOP, keyed selectors, rotary lockout. Which 800T variant each control is was read from the photo; the desk's size in millimetres is estimated from the button spacing. |
| Photo of the real Demon Drop operator desk (supplied by the player) | Player | The whole console: layout, labels, colours, the two keys, ACKNOWLEDGE and EMERGENCY RESET, the PanelView Plus 1000 login screen, E-STOP LOCKOUT and ESTOP, RIDE and STATION START/STOP, DISPATCH CAR 3/2/1, PANELVIEW ENABLE, RESTRAINT RELEASE per car. The desk has no gate or restraint-lock buttons. |
| "Demon Drop has a dispatch enable button that must be held down while you hit each car's dispatch button" | Theme Park Review, control panel thread, page 12 (a ride operator's post) | Superseded by the photo, which shows no DISPATCH ENABLE. The post may describe an older or different desk. |
| A car can stop short of the drive wheels at the end of the runout | Pointbuzz forum | Short-stop fault |
| Lift in about six seconds | Fan wiki | Lift speed (6 m/s cap) |
| Stills from 12 YouTube videos of Demon Drop at Dorney Park (thumbnails and frames at about 25/50/75%, 48 frames) | YouTube, December 2026 search | Turquoise steel on the tower and station, dark station roof, teal cars with the orange logo, the blue "Dorney Park" header, the ATTENTION signs on the front railing, DO NOT TOUCH stickers, and the tower-top CCTV dome camera on a teal arm ahead of the car. Colours were toned down from the oversaturated video. |
| Station layout: cars always on a track through the station; operator booth at the back of the load side, farthest from the elevator, perpendicular into the corner, panel facing the track; one or two steps up; plexiglass front and sides; stairs, no door; two load attendants, one per side, each checking two restraints per car; a small safe zone with a gate at the front of each platform near the elevators, with ENABLE and ESTOP buttons; attendants hold ENABLE with a thumbs up before dispatch | Player's description (no station video or drawing could be opened) | A track bed the full width of a car between two 2.75 m platforms, the booth on the load platform, two crews, safe-zone pens, ENABLE dispatch permissive. Distances, pen size, step height and button heights are estimates. |
| PanelView Plus 1000 (10.4 in, 4:3 display) | Rockwell product data | Bezel about 340 × 290 mm with a 211 × 158 mm screen |
| Daily opening inspection and test cycles before guests ride | Common amusement ride practice (ASTM F770 operator duties); no Demon Drop procedure document | Six empty cycles, one per car, when the shift starts at opening. The count and the PLC counter are game choices. |

The published 55 mph cannot be reached by falling 93 ft (60 + 33), which gives 52.7 mph without friction, so the simulation follows the geometry and reaches about 52 mph.

The photos establish the visible details. These parts of the simulation remain estimates.

- **Steelwork and station.** The model estimates the member sections, bracing and stair spacing, machine deck, station floor, queuing layout, colour values and location of the surrounding buildings. It places three loading bays under the runout, each flanked by entry and exit gates. A centre guide rail and drive tyres carry the upright cars.
- **Motion.** Values chosen for the game include lift acceleration and empty cradle return, the two-to-five-second hang, brake force and engagement distance, tyre speeds, the pivot point and timing of the 45-degree reversal, and the protected space between vehicles. A released car finishes its descent and braking on a stop. Powered reversal waits for restart. Audio is synthesised from the motion and switch events.
- **Desk and display.** The photograph gives the physical labels, colour blocks and login screen. CAR 1 means the position nearest the tower in this model. RIDE and STATION control separate drives. MANUAL inhibits normal dispatch. PANELVIEW ENABLE gates touch input. ESTOP and lockout latch until reset. An unacknowledged alarm blocks dispatch. Lamp timing, switch logic, fault descriptions and the Main, Cars and Alarms pages are simulation choices.
- **Procedure.** The attendant operates the gates, guests pull down ratcheting restraints and the attendant checks them and signals. Gate travel takes 0.7 seconds. At closing, empty cars can be checked and cycled to bring remaining riders back. These procedures, the wind limit, repair times and crew pacing have no operating manual behind them. This is a game, unsuitable for training real operators.

## Progress against the 110-item roadmap

The numbers below refer to the [original review](docs/roadmap.md). The last column describes work still open, including features that need more than a reference check.

| Items | In this build | Remaining work |
| --- | --- | --- |
| 1–10 · Logic and feedback | Both towers can cycle repeatedly with the same plant, seated loads, crew and interlock logic. Gate proof, valve indication, summit fill, rejected readings, work lights and neighboring ride sound are connected. Regression tests use the playable Shift class. | Expand browser automation to cover every control surface and graphics level. |
| 11–20 · References | Current guide, source register, station imagery and the supplied desk and operating account. | Calibrate footage and station geometry, verify sightlines, staffing, actual panels and restraint configuration. |
| 21–30 · Motion | Finite force onset, pressure-dependent motion, load-sensitive rebound, a motion-dependent handoff to descent, separate slow recovery, height plot and 60 Hz CSV. | Fit multiple measured launches, lifts, summit waits, drops, reversals, docking and force traces. Emergency-stop behavior is simplified. |
| 31–40 · Pneumatics | Four extending posts, corner reactions from actual seat locations, separate physical and measured mass, disturbances, target charge, pressure-limited receiver flow, compressor heat and duty, and shared weather. | Approximate thermal model. Cylinder volume and exhaust dynamics remain simplified. Independent supply systems are assumed. |
| 41–50 · Console | StratosFear-inspired console, selector, working service controls and lamps, damped dials, actuator feedback, alarm events, six display pages and two camera modes. | Actual controller scan timing, physical button forces, key removal and authentic terminal screens are unknown. |
| 51–60 · Restraints and gates | Variable fit, audible detents, buckle and tug gestures, recoil, visible short-bar corrections, gate re-latching, staggered release and exit paths. | The webbing and passengers use animation. Complete contact dynamics, gate inertia, measured latch travel and verified exit hardware remain open. |
| 61–70 · Crew and guests | Independent checks, operator and technician figures, varied check time, attendant scenarios, parties, seat gaps and optional assistance practice. | Exact staffing, control-by-control hand contact, crowd collision avoidance, and more varied conversations remain open. |
| 71–80 · Park day | Time, arrivals, light loads, overflow, queue preference, exit boarding, storage props, test cycles, closing, one-sided operation, gusts, relief between loads and throughput statistics. | Height checks and item retrieval use scripted encounters. Live occupied-car handoffs and measured attendance remain open. |
| 81–90 · Faults | Adjustable frequency and named incidents, load and switch symptoms, alarm history, phone, technician, job-dependent service durations, empty tests and queue attrition. | Persistent wear and interactive repairs use simplified cases. Complex cascades and extended outage scenes remain open. |
| 91–100 · Site | Animated sheaves and posts, nearby park landmarks, passing guests, moving trains, daylight, station and booth lighting. | Surveyed details, exact markings, panoramic matching, measured seasonal sun and authentic night lighting remain open. |
| 101–110 · Sound and viewpoint | Synthesized tower-specific effects, muffled booth, distance-delayed neighbor transients, captions, guest journey, 12 seat choices, force response and reduced-motion view. | Reflections and rider reactions are approximate. Authentic recordings and fully independent accessibility toggles remain open. |

## Comparing a real cycle

Choose the tower and open **Shift log → Carriage height & ride data** after a ride. Save the CSV before starting a new shift. Each row contains simulation seconds, phase, height above dock in metres, upward velocity in metres per second, apparent vertical load in g, tank and receiver pressures in psi, occupancy, physical mass, accepted mass post extension, tank and receiver temperatures in °C, equivalent charges, fill valve fraction and controller input and output words. The export samples every four physics steps and on phase changes. It retains roughly four minutes.

For an off-ride comparison, track one point on the carriage from a stationary viewpoint. Use multiple fixed tower features for perspective calibration. Align the first visible movement, compare successive peaks and troughs, and record the uncertainty in frame timing and image scale. Only compare peak loads to instrumented measurements. A match to the advertised heights alone is insufficient.

## Example simulated cycles

For a reproducible comparison, start each side separately as a staff Shift with AUTO, startDay at 11, demand 1, fair weather and the program-tests.mjs random generator reset to 45317 for each run. Both first groups in this example had 12 riders. Times are seconds from WEIGH. Heights are measured from the game dock. These are simulated values throughout, including the summit hold and first rebound.

| Event | Space Shot | Turbo Drop |
| --- | ---: | ---: |
| Weight captured | 2.40 s | 2.40 s |
| Start fill | 3.26 s | 3.26 s |
| Tank at target | 7.35 s | 7.31 s |
| First upward stroke after weighing | 9.19 s | 8.32 s |
| Highest point | 159.9 ft at 12.50 s | 175.0 ft at 23.12 s |
| Downward stroke | 12.50 s | 26.91 s |
| First trough | 35.0 ft at 16.04 s | 37.8 ft at 30.72 s |
| Rebound crest | 105.2 ft at 19.51 s | 111.6 ft at 34.34 s |
| Home | 33.76 s | 48.88 s |
| Maximum speed | 49.9 mph | 39.6 mph |
