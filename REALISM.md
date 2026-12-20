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

The [accuracy review](docs/demon-drop-audit.md) distinguishes directly checked sources, the player's photos and operating account, and simulation assumptions. Older forum, wiki and video references below remain project notes. The latest review could open the park page, Coasterpedia and the NewsPlusNotes report. It could not time continuous video of all six vehicles. No operating manual, controller program or dimensioned station drawing was available.

| Fact | Source | Use |
|---|---|---|
| Intamin first-generation Freefall, opened at Cedar Point in 1983, moved to Dorney Park, opened July 8, 2010 | Wikipedia (Demon Drop) | Guide text |
| Elevator-style ride, unannounced 60 ft drop in about two seconds, pullout ending on riders’ backs and 48 in minimum | [Dorney Park](https://www.sixflags.com/dorneypark/attractions/demon-drop) | Vertical timing check, rider orientation and marker |
| 131 ft tower and 55 mph | Older Wikipedia infobox and mirror summaries | Approximate scale and speed comparison only |
| Six cars, each seating four side by side | Dorney spokesman quoted on CoasterCrazy forum; Wikipedia infobox | Car count, seats |
| Over-the-shoulder harnesses | Ride descriptions | Seats |
| The station loads three cars at a time, then sends them out to wait for their turn up the tower | [NewsPlusNotes, 2010 opening post](https://newsplusnotes.blogspot.com/2010/07/demon-drop-opens-at-dorney-park.html) | Three load positions, cars waiting at the tower base |
| The car rolls backwards out of the station to the foot of the tower, is lifted straight up inside it, then moves forward onto the drop track outside the tower | [Coasterpedia (Intamin Free Fall)](https://coasterpedia.net/wiki/Free_Fall_(Intamin_product)) | Lower track into the tower, lift inside, top transfer to the front face |
| 60 ft vertical fall, then another 33 ft while levelling out | [Coasterpedia (Intamin Free Fall)](https://coasterpedia.net/wiki/Free_Fall_(Intamin_product)) | `geo.fall` 60 ft; curve radius 33 ft |
| Ride area about 57 m by 12 m, height 40 m | [Coasterpedia (Intamin Free Fall)](https://coasterpedia.net/wiki/Free_Fall_(Intamin_product)) | Footprint check in dd-tests |
| Riders end on their backs; fin brakes | Pointbuzz forum, Cedar Point fan wiki | Runout and brake fins |
| Projecting steelwork at the release | [Side view](https://commons.wikimedia.org/wiki/File:Demon_Drop_(Dorney_Park)_1.jpg) and [front view](https://commons.wikimedia.org/wiki/File:Demon_Drop_at_Dorney_Park.jpg) | Extended side decks, corner rails and a low steel header in front of the footboard. The centre must stay open for descent. Visible steel does not establish the load path through the catch. |
| End tyres and return | The user's description as a Demon Drop operator: the car goes past the tilt section, the track drops toward the station at an angle, and the car goes down that angled track tilting upright on a mechanism. Side-profile animation [HJBuQ_APx2g](https://www.youtube.com/watch?v=HJBuQ_APx2g); park stills [ElZlpXTMnvQ](https://www.youtube.com/watch?v=ElZlpXTMnvQ) and [p4n_HVYL_pc](https://www.youtube.com/watch?v=p4n_HVYL_pc) (black angled section girder on teal framing beside a ladder); park [Short eGqKYEH7YIs](https://www.youtube.com/shorts/eGqKYEH7YIs); [underside still](https://commons.wikimedia.org/wiki/File:Demon_Drop_at_Dorney_Park_02.jpg); [Demon Drop video at Dorney](https://www.flickr.com/photos/vjnet/9776732452/) | The last 6 m of runout is a section hinged at its outer end. With the car out on the end tyres, its station end lowers to a 45° incline. The car comes down it, tilting from its back to upright, onto the pre-station track. The 6 m length, 45° angle, overrun, timings and the cabin-tilting linkage are estimates. |
| Guests wait at the entry gate for their car | The user's description | The grouper sends each group to a car's gate, where it stands two abreast behind the closed gate until boarding. |
| Harnesses release automatically once the whole returning train of three is stopped in the station | The user's description | All freshly returned cars unlatch together. RESTRAINT RELEASE remains for manual release. When a fault holds the third car up, the operator releases the cars already in by hand (the user's answer). |
| Teak plank station floor | The user's description; NyKCEfABUMM station frame; Short eGqKYEH7YIs | Plank deck on the platforms, gate steps and booth stand. |
| Brake and return audio | The same 15 s video, reviewed in half-second windows | Mixed sounds near 210–340 Hz during runout, 218–234 Hz during return and 150/296 Hz near set-down influenced the synthesis. Other riders and machinery are audible, so these are approximate spectral landmarks. No video or recorded samples are distributed. |
| A second set of wheels for the transfer and loading area (on Sky Screamer, another first-generation Freefall) | Search summary of a Sky Screamer description | Floor wheels on a centre rail for the lower track and station |
| A car does not enter the lift until the previous car has completed its descent; anti-rollbacks were doubled after 1984 | Freefall history summaries | Lift interlock |
| Cars 2 and 3, side and three-quarter views | Player photographs | Cabin proportions, riveted aluminium, high number plates, guide rollers, open side windows, four padded hoops, grated deck, sloping grille and interior sign. The model uses the blue Dorney wrap from car 2 on all six vehicles. |
| Low-angle view of the track and two exterior views of the tower | Player photographs | Teal structural steel, exposed dark running rails, stair flights, landing rails, narrow corrugated crown and lettering. The red coaster and shed provide approximate background scenery. |
| Player's Demon Drop tower photo (station corner) | Photo in the conversation | Station canopy colour, fascia with white cornice and dentils, corner turret, dome skylight, blue posts, black iron queue fencing, globe lamp posts, blue clapboard building with grey shingle hip roof (used for the operator booth). Plan layout, heights, bracket shape and lamp positions are estimated; the booth's position relative to the platform is a game choice, not from a photo. |
| Allen-Bradley 800T operators (Rockwell 800-TD009) | Rockwell publication; the photographed desk | 3D hardware on the Demon Drop desk: guarded illuminated pushbuttons, flush PANELVIEW ENABLE, jumbo illuminated DISPATCH mushrooms, silver pull ring around a recessed red ESTOP, keyed selectors, rotary lockout. Which 800T variant each control is was read from the photo; the desk's size in millimetres is estimated from the button spacing. |
| Photo of the real Demon Drop operator desk (supplied by the player) | Player | The whole console: layout, labels, colours, the two keys, ACKNOWLEDGE and EMERGENCY RESET, the PanelView Plus 1000 login screen, E-STOP LOCKOUT and ESTOP, RIDE and STATION START/STOP, DISPATCH CAR 3/2/1, PANELVIEW ENABLE, RESTRAINT RELEASE per car. The desk has no gate or restraint-lock buttons. |
| "Demon Drop has a dispatch enable button that must be held down while you hit each car's dispatch button" | Theme Park Review, control panel thread, page 12 (a ride operator's post) | Superseded by the photo, which shows no DISPATCH ENABLE. The post may describe an older or different desk. |
| A car can stop short of the drive wheels at the end of the runout | Pointbuzz forum | Short-stop fault |
| Lift in about six seconds | Fan wiki | Lift speed (6 m/s cap) |
| Stills from 12 YouTube videos of Demon Drop at Dorney Park (thumbnails and frames at about 25/50/75%, 48 frames) | YouTube, December 2026 search | Turquoise steel on the tower and station, dark station roof, teal cars with the orange logo, the blue "Dorney Park" header, the ATTENTION signs on the front railing, DO NOT TOUCH stickers, and the tower-top CCTV dome camera on a teal arm ahead of the car. Colours were toned down from the oversaturated video. |
| Station layout: cars always on a track through the station; operator booth at the back of the load side, farthest from the elevator, perpendicular into the corner, panel facing the track; one or two steps up; plexiglass front and sides; stairs, no door; two load attendants, one per side, each checking two restraints per car; a small safe zone with a gate at the front of each platform near the elevators, with ENABLE and ESTOP buttons; attendants hold ENABLE with a thumbs up before dispatch | Player's description (no station video or drawing could be opened) | A track bed the full width of a car between two 2.75 m platforms, the booth on the load platform, two crews, safe-zone pens, ENABLE dispatch permissive. Distances, pen size, step height and button heights are estimates. |
| PanelView Plus 1000 touch terminal | [Rockwell 2711P-UM001K-EN-P](https://literature.rockwellautomation.com/idc/groups/literature/documents/um/2711p-um001_-en-p.pdf), 1000 Touch Screen Terminal dimensions and display specifications | 329 × 248 mm front, 211 × 158 mm active area, 640 × 480 pixels. Model depth above the desk and control spacing are estimates. |
| Daily opening inspection and test cycles before guests ride | Common amusement ride practice (ASTM F770 operator duties); no Demon Drop procedure document | Six empty cycles, one per car, when the shift starts at opening. The count and the PLC counter are game choices. |

A point mass falling 93 ft from rest reaches 52.7 mph without friction. The modeled floor descends 93 ft. Rotation lowers the estimated center of mass a further 0.61 m. Including drag, the busy replay reaches 52.85 mph. The park page gives no peak speed or reference point to reconcile this with the older 55 mph figure.

The photos establish the visible details. These parts of the simulation remain estimates.

- **Steelwork and station.** The model estimates the member sections, bracing and stair spacing, machine deck, station floor, queuing layout, colour values and location of the surrounding buildings. It places three loading bays under the runout, each flanked by entry and exit gates. A centre guide rail and drive tyres carry the upright cars.
- **Motion.** Values chosen for the game include lift acceleration and empty cradle return, the two-to-five-second hang, brake force and engagement distance, tyre speeds, the tilt section length and angle, the cabin tilt during the descent and transfer timing, and the protected space between vehicles. A released car finishes its descent and braking on a stop. Powered recovery, pickup and reversal wait for restart. The tyre forks, axles, gearboxes and switch rail supports are inferred.
- **Brakes.** The simulation uses twenty paired jaw positions and two cabin fins. At each step the overlap, estimated load compensation, moisture and retained heat determine braking force. Drag also removes energy. The stop location determines whether the pickup is reached. Clamp force, heat decay, jaw count and the short-stop mechanism are game assumptions. No measured brake pressures or temperature traces were available.
- **Passenger experience.** The platform routes, gate sweep clearance, assisted boarding times, response to reminders, guest eye position and distant skyline are estimates. The six offline PA scripts are original simulated announcements, spoken using Flite. The game synthesises machine sounds from motion and switch events unless a player assigns local recordings in Guide. The simulated operator's restart delay after all stops clear is a pacing choice.
- **Desk and display.** The photograph gives the physical labels, colour blocks and login screen. CAR 1 means the position nearest the tower in this model. RIDE and STATION control separate drives. MANUAL inhibits normal dispatch. PANELVIEW ENABLE gates touch input. ESTOP and lockout latch until reset. An unacknowledged alarm blocks dispatch. Lamp timing, switch logic, fault descriptions and the Main, Cars, Alarms and I/O pages are simulation choices.
- **Procedure.** The attendant operates the gates, guests pull down ratcheting restraints and the attendant checks them and signals. Gate travel takes 0.7 seconds. At closing, empty cars can be checked and cycled to bring remaining riders back. These procedures, the wind limit, repair times and crew pacing have no operating manual behind them. This is a game, unsuitable for training real operators.

See the [Demon Drop accuracy review](docs/demon-drop-audit.md) for current measurements, remaining limits and coverage of all [43 priorities](docs/demon-drop-realism.md).

## Possessed: what is sourced and what is assumed

- **Published figures** (RCDB, Coasterpedia, pasted by the player): Intamin Impulse, Twist & Spike (56 m) model; 629.9 ft of track; 185 ft high; 70 mph; 90° spikes; a twisted vertical spike and a straight vertical spike; a multi-pass LIM launch; the train crosses the station five times per cycle; one train of seven cars, two across in two rows, 28 riders; yellow track and aqua supports. Height limits 52 in and 78 in are from the park's attraction page (sixflags.com/dorneypark/attractions/possessed).
- **From the three videos the player uploaded** (front-seat POV, off-ride, station):
  - The train leaves forwards towards the twisted spike. Frame-to-frame motion in the POV puts the first stop 6.75 s after the train starts to move, then a turn every 8.85, 9.1, 9.0 and 9.0 s. The motion falls smoothly to a single minimum at each top and rises again. There is no flat stretch, so the train is not held at the top of the straight spike.
  - After the last climb of the twisted spike the train comes back into the station and creeps; it is still moving slowly when the video ends 13 s later.
  - The station: the load side has a row of silver row gates and a grey block building at the front; the exit side has orange railings, paired EXIT panels and grey cubbies; the booth is at the front of the exit side, with grey siding, teal corner posts and a big window facing down the platform. The train hangs under a yellow truss girder; the roof is on aqua columns. The cars have magenta frames, purple seats and orange over-the-shoulder harnesses.
  - Close-ups in the off-ride video show how the train is built, and the model follows them:
    - **Spine and legs:** a magenta spine under the rails, with a portal leg behind each row. Arches run between the legs, and each leg ends in a rounded foot with a yellow tip.
    - **Seats:** each row's two seats are mounted on the front of its leg. Each seat has a purple shell, a brighter purple side loop, and a magenta block and grey dome on each side of the head.
    - **Row numbers:** yellow numbers 1–14 are painted on the spine above each row.
    - **Bogies:** at each car joint there is a magenta bogie with grey polyurethane wheels.
    - **Harnesses:** open harnesses stand almost straight up.
  - The POV shows the station front, and the model follows it:
    - **Booth:** silver corrugated siding with horizontal ribs, a rounded corner where the platform wall meets the track wall, a framed window in each wall and a dome camera.
    - **Block wall:** it runs beside the train, with a grey metal bench by the front row.
    - **Platform edge:** a yellow light-curtain post on the front column on each side, a CAUTION / DROP OFF mat across the end of the platform, and a step down to gravel.
    - **Outside the station:** the track runs between vertical aqua I-columns, under dark crossbeams with a grating catwalk on each side.
  - **Track (off-ride close-ups):** a box truss over the running rails. Yellow chords and Warren webs run up both sides, with a dark grey plate along the spine face: on top over the flat track, and on the station side up the spikes.
  - **Spike towers (off-ride):** each tower stands on the station side of its vertical, about 60% of the way up, and the track runs on alone above it.
    - **Twisted spike:** a ladder of two aqua legs that close in from a wide base to a platform about 24 m up, joined by tube rungs. A single flanged column carries on to about 33 m, with arms out to the truss. The train passes between the legs on the pull-up.
    - **Straight spike:** a single flanged column, reached by two very large inclined tubes that rise from the station side, one each side of the track. Short arms near the top hold the truss.
  - **The twist** is all above the twisted spike's tower. Seen from the train, the twisting truss curls towards its end like a scroll. The tops end square, with an end plate.
- **The track's shape:** the two pull-ups (how the curvature builds from the flat into each vertical) are read from the spline of an Intamin Impulse that JAKool1 modelled in NoLimits 2 ("Intamin Impulse"; the package asks for credit). That model has 200.3 m of track and is 59.9 m high. Scaled by 0.958, it matches Possessed's published 629.9 ft and 185 ft. Each pull-up runs about 27 m out and 24 to 26 m up, with radii mostly 21 to 25 m. It is a model of the ride type, not a survey of Possessed.
- **Station reference frames.** The off-ride video (`mKlszrH1-AQ`, 10–18 s, 26 s, 38 s, 81–85 s) shows a deep yellow truss over a stiffened box, dark roof framing, an arched orange canopy and the raised exit walkway. The station clip (`7yQ9BDrO6I4`, 2–13 s) shows handgrips, the hinged shoulder pads and seat attachment. The front-seat clip (`x1ILMAtjusc`, 1–7 s) shows the booth corner, block wall, gravel and yellow light curtains. Shelf positions, gate swing, guest routing, lighting and structural dimensions are estimates.
- **Operator display.** The game uses a PanelView 550-style monochrome display and 800T-style hardware. The photo supports the painted zones and keypad arrangement. The precise terminal model, screen pages, assignments of F1–F5, available-action flashes and steady running lamps are simulation choices.
- **Panel corrections from the player.** The long wall faces the track. The Vertical Velocity photo supplies the painted zones and positions. The player identified the top red E STOP, lower RIDE STOP, white RIDE ON and amber TEST. Both dispatch buttons are level, with 800T guards and no hinged cover.
- **LIM placement.** In `x1ILMAtjusc`, follow the pale paired plates at 3 and 15 s. They end near the last forward portal at about 18.2 s. On the backward pass at 27.49–27.68 s, open yellow bracing appears just before the rear platform edge. The simulated span is about −8.2 to +25.2 m relative to the stationary train centre. Exact coordinates and the twelve module pairs are visual estimates. The contact calculation uses the same endpoints.
- **Station and queue.** The 27.5–29.1 s reverse pass shows the two gated attendant posts, orange approach, covered turn and midway-side silver returns. The roof obscures the crossover. The lane count, turn geometry, slopes and Fast Lane merge are estimates. Compare `mKlszrH1-AQ` at 38 and 83 s for the canopy, fencing, paired exit gates, ramp and bins.
- **Seatbelts.** The off-ride frame at 10.6 s and station clip around 4 s show the black webbing and bright outboard fittings. The simulated strap settles with the harness. It has no independent PLC sensor.
- **Magnetic gates and procedure.** The player specified guest-pushed, spring-return gates, magnetic locks, a pull on each load gate and a separate exit gate pull, followed by harness checks and thumbs up at the posts. The game treats the two exit panels as one inspection. The spring response, hand contact, dwell times, post bounds, booth doorway and CCTV mount and sightline are estimates. A crew check is distinct from a PLC input. The display reports the lock circuit, while the side panel tracks the individual checks.
- **Return.** In the uploaded front-seat video `x1ILMAtjusc`, compare the last twisted turn around 57–58 s, the approach around 61–62 s and the slow reverse movement along the wall from 63 s through the end. The game fits an effective deceleration curve to the observed motion. It reaches a 0.84 m/s jog with the centre of the train about 11.4 m from home. This is a visual timing fit. The actual brake placement, forces and drive commands are unknown.
- **Recordings.** The supplied off-ride video `mKlszrH1-AQ` provides the platform launch (15.51–18.08 s) and two passing sounds (25.28–29.70 and 51.25–54.88 s). The supplied POV `x1ILMAtjusc` provides the front-seat launch (15.03–19.53 s), braking (59.74–63.47 s) and initial jog (63.56–65.94 s). The short clips include ambient wind and riders. They were high-pass filtered, faded and encoded as mono MP3s. Playback follows train position and phase at 1×. The background motion, switch, harness and gate sounds are synthesized.
- **Estimated:**
  - how closely the NoLimits pull-ups match Possessed's, the quarter-turn twist and its direction, and the station centred on the flat;
  - tower heights and member sizes, the portals on the lower pull-ups, and the column spacing;
  - the wheel and bogie details hidden inside the track, and the LIM reaction fin on each car;
  - masses, drag, wheel friction, LIM thrust and the speed asked for on each pass, all fitted to the POV timing: a full train tops out 6.7 s after it starts, then at intervals of 8.9, 8.7, 8.6 and 8.9 s;
  - the brakes, the creep speed and the E-stop behaviour.
  The last pass is capped at 66 mph. With believable losses a train at the published 70 mph would climb past the top of a 185 ft spike, and the cap keeps an empty train from climbing higher than a full one.
- **Operations confirmed by the player:**
  - two attendants, one on each side; each has a gated post at the back of the platform, opposite the booth;
  - the load-side post has the dispatch ENABLE button (it is not on the desk);
  - the harnesses lock by themselves as they are pulled down;
  - the bins are on the exit side;
  - the all clear is a thumbs up;
  - the desk buttons are TROUBLE RESET and RIDE ON.
- **Operations that are game assumptions:**
  - The size and swing of the rear gates and the exact ENABLE mounting position.
  - What the controls do:
    - ENABLE is one press after both thumbs up. Any change that breaks the ready state drops it: a gate opening, a harness coming unlocked, or the train not home. Opening the gates for the next load also drops it.
    - TROUBLE RESET clears a fault once its cause is gone.
    - RIDE RESET re-arms the E-stop circuit after the upper mushroom is pulled out.
    - RIDE ON starts the pump and re-enables the ride after reset. TEST lights the lamps while held.
    - Either DISPATCH button sends one request. A two-hand timing requirement has not been verified.
    - RIDE STOP is momentary. It drops propulsion and uses the simulated station brakes without latching the E-stop circuit. High-speed brake passes trim the train until it can stop within the brake zone.
  - What each lamp means.
  - HARNESS RELEASE opens all 28 harnesses at once.
  - The PLC holds the gates shut while the train is away.
  - Each attendant checks their own side.
  - The row-lane grouping.
  - The bins are used on the way in.
  - The fault list (a harness switch, a gate not proven, pump pressure, high wind).
  - The wind limit, the queue layout and every dimension.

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
