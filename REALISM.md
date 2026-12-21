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
    - **Row spacing.** The player identified closer spacing within each two-row car and a wider gap at each shared wheel assembly. Compare the joint between rows 2 and 3 in `7yQ9BDrO6I4` at 12.13 s with rows 12–14 in `mKlszrH1-AQ` at 10–15 s. Perspective makes the difference hard to measure. The simulator estimates 1.38 m between restraint pivots within a car and 1.66 m across a joint. The car centres remain 3.04 m apart.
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
- **LIM placement.** In `x1ILMAtjusc`, follow the pale paired plates at 3 and 15 s. They end near the last forward portal at about 18.2 s. On the backward pass at 27.49–27.68 s, open yellow bracing appears just before the rear platform edge. The simulated span is about −10.6 to +25.2 m relative to the stationary train centre. The rear endpoint follows the last truck at home. Exact coordinates and the twelve module pairs are visual estimates. The contact calculation uses the same endpoints.
- **Station and queue.** The 27.5–29.1 s reverse pass shows the two gated attendant posts, orange approach, covered turn and midway-side silver returns. The roof obscures the crossover. The lane count, turn geometry, slopes and Fast Lane merge are estimates. Compare `mKlszrH1-AQ` at 38 and 83 s for the canopy, fencing, paired exit gates, ramp and bins.
- **Row spacing and seat size.** The player felt the rows were too close. In `mKlszrH1-AQ` at 12.5 s (side view of rows 12–14), the hinges are about 897 pixels apart, both across a car joint and inside a car. The rider in row 14 gives the scale: his head, shoes and seated height put the rows about 1.35–1.5 m apart, which supported the earlier uniform spacing. The current model uses the player’s two-row pattern described above. That estimate rests on one person's build and could be off by about 10%. The crowded look came from oversized seats. In the same frame the grey domes and harness hinge are at shoulder height beside the jaw, and the seat back stops just below the rider's head. The model had the hinge and domes at head height and the back about 0.2 m above the head. The hinge is now 0.21 m lower (1.48 m in seat space). The back, rim and headrest end about 1.75 m up, and the harness and its grips were refitted around the lower hinge. Exact seat dimensions are still estimates.
- **Harness and seat shape.** The player said the restraints looked short and that the real seats have a crotch notch the model lacked. They supplied a photo of Wicked Twister, which uses the same train, seats and restraints, to model from in Possessed's colours.
  - **The photo.** Each harness leg is about 12 cm wide, with a steel grip on its front face. The legs, about 19 cm apart, join in one thick U across the lap, and a rounded crotch lobe hangs from its centre. The front of the seat pan rises in a horn between two leg wells, just in front of the lobe. The belt runs from a fitting on the outer side of the harness leg to a buckle at the outer edge of the pan.
  - **Side view.** In `mKlszrH1-AQ` at 10.6 s (row 13 empty and closed, side on), the orange yoke runs from about 0.11 m above the hinge down a vertical front face to about 0.53–0.56 m below it, just above the rear pan bracket. The horn shows as the raised purple front of the pan beyond the near rim at 10 s.
  - **Front view.** The 53 s view shows the lap end as one smooth orange U.
  - **Scale.** The photo gives proportions only; sizes are scaled from the Possessed footage.
  - **Riders.** Seated riders stop the harness on the chest at an angle set by their size; the lower end rests on the lap.
  - **Estimates.** Thickness, the top curvature and the rider stop angles are estimates from video, not drawings.
- **Seatbelts.** The off-ride frame at 10.6 s and the station clip around 4 s show the black webbing and bright outboard fittings. At 100 s a rider lifts the harness and the belt hangs from the harness leg with a silver tongue. The model sews the strap to the harness leg and latches it into the receiver on the rear pan bracket. The receiver position is an estimate. The belt has no PLC sensor.
- **Attendant checks.** The player asked for a job like Dominator's: pulling the restraints down and yanking each seatbelt.
  - **Order at each seat.** Take any loose article, push the harness to the stop, pull up to verify the hold, fasten the belt if needed, then yank it. Empty seats are closed and belted too.
  - **Guest problems.** Some guests forget the belt. A rider may need to adjust their posture before the hydraulic bar reaches its lock range. A guest may still hold a phone or sunglasses, or pull out a phone after the thumbs up. All of these are attendant problems, not PLC inputs.
  - **Estimates.** The rates, dialogue, timings and the posture adjustment are game estimates from general amusement-ride practice, not Dorney procedure.
- **Magnetic gates and procedure.** The player specified guest-pushed, spring-return gates, magnetic locks, a pull on each load gate and a separate exit gate pull, followed by harness checks and thumbs up at the posts. The game treats the two exit panels as one inspection. The spring response, hand contact, dwell times, post bounds, booth doorway and CCTV mount and sightline are estimates. A crew check is distinct from a PLC input. The display reports the lock circuit, while the side panel tracks the individual checks.
- **Return.** In the uploaded front-seat video `x1ILMAtjusc`, compare the last twisted turn around 57–58 s, the approach around 61–62 s and the slow reverse movement along the wall from 63 s through the end. The game fits an effective deceleration curve to the observed motion. It reaches a 0.84 m/s jog with the centre of the train about 11.4 m from home. This is a visual timing fit. The actual brake placement, forces and drive commands are unknown.
- **Electrical contacts.** The player identified the restraint connections and the sequence after dispatch. In the supplied station clip `7yQ9BDrO6I4`, compare the gap above the pink riser at 12.13 and 12.87 s. The clack peaks around 12.25 s and the launch starts near 17.45 s. The game uses 5.3 s from dispatch to first motion. The 0.21 s stroke, contact dimensions, four pins per side of each car, delay interlocks and PanelView indications are estimates. The camera does not show the button press.
- **Hydraulic restraints.** The player confirmed hydraulic operation. The model lets a rider lower the bar continuously and hold it partway. A full stroke proves the seat switch. Powered release requires station contact, and a loss of release power holds the current position. The 0.84 s full closing stroke, 0.75 s lift, 2.5 s release window and switch logic are estimates.
- **Recorded audio only.** The four mono MP3 files in `rides/possessed/audio` use filtered, faded and crossfaded sections of the three uploads. The station clip supplies room tone (3.94–7.40 s), the contact clack (12.098–12.539 s) and the first pull away (17.43–20.79 s). Harness travel has no added sound. The recordings do not isolate a verified hydraulic stroke.
- **Ride perspectives.** The platform mix follows the departure with off-ride sections from `mKlszrH1-AQ` (19.65–29.77, 47.71–57.41 and 64.26–83.80 s). Some passages are reused to cover edits, and the jog includes front-seat sound from `x1ILMAtjusc` (64.00–71.67 s). The onboard mix follows the POV (15.012–71.64 s), finishing with off-ride jog audio (78–83.76 s). Both tracks include riders and ambient sound. Each is 61.55 s long and starts on train motion. Changes in load can shift some passing sounds by a fraction of a second.
- **Estimated:**
  - how closely the NoLimits pull-ups match Possessed's, the quarter-turn twist and its direction, and the station centred on the flat;
  - tower heights and member sizes, the portals on the lower pull-ups, and the column spacing;
  - the wheel and bogie details hidden inside the track, and the LIM reaction fin on each car;
  - masses, drag, wheel friction, LIM thrust and the speed asked for on each pass, all fitted to the POV timing: a full train tops out 6.7 s after it starts, then at intervals of 8.9, 8.8, 8.6 and 8.9 s;
  - the brake run's length and force, the creep and hold-to-run speeds.
  The simulated final drive target is 28.8 m/s (64.4 mph). With the longer wheelbase, the old 66 mph target carried the outer wheels beyond the end of the modelled track. The published top speed is 70 mph.
- **Operations confirmed by the player:**
  - two attendants, one on each side; each has a gated post at the back of the platform, opposite the booth;
  - the load-side post has the dispatch ENABLE button (it is not on the desk);
  - the harnesses are hydraulic and lock on their own;
  - the bins are on the exit side;
  - the all clear is a thumbs up;
  - the desk has TROUBLE RESET, a white RIDE ON, an amber TEST, the upper E STOP and lower RIDE STOP, and two level guarded DISPATCH buttons with no hinged cover.
- **Operations that are game assumptions:**
  - The size and swing of the rear gates and the exact ENABLE mounting position.
  - What the controls do:
    - ENABLE is one press after both thumbs up. Any change that breaks the ready state drops it: a gate opening, a harness coming unlocked, or the train not home. Opening the gates for the next load also drops it.
    - TROUBLE RESET clears a fault once its cause is gone (see the Vertical Velocity section for faults that need a supervisor or maintenance).
    - RIDE RESET re-arms the E-stop circuit after the upper mushroom is pulled out.
    - RIDE ON starts the pump and re-enables the ride after reset.
    - Either DISPATCH button sends one request. A two-hand timing requirement has not been verified.
  - What each lamp means.
  - HARNESS RELEASE opens all 28 harnesses at once.
  - The PLC holds the gates shut while the train is away.
  - Each attendant checks their own side.
  - The row-lane grouping.
  - The bins are used on the way in.
  - The fault list (a harness switch, a gate not proven, pump pressure, high wind).
  - The wind limit, the queue layout and every dimension.

## Possessed operator gates and load panel

The player described hearing the operator gate lock call and specified the panel layout and lamp behavior. The gray enclosure, hardware dimensions, shared selector logic, closure timing and response to lost crew connections are simulator interpretations. The exact Dorney Park wiring and sequence remain unverified.

## Character models across all three rides

Nearby guests and staff use the full MakeHuman face and hands with fitted shirts, jeans, sneakers, eyes, brows and lashes. The CC0 source is the same `ara3d-data@1.3.1` asset collection as the distant crowd. The game uses simulated expressions driven by conversation, excitement, fear and train load. Eye highlights, cloth shading, uniform colors and name badges are artistic choices. These are fictional people. The clothing follows the skeleton and can intersect the restraints or body in some poses. The detail transition can reveal changes in the cut of the clothes.

## Possessed train, station and crew reference pass

The station recording (7yQ9BDrO6I4 at 2 and 12 seconds) shows the wheel plates, side rollers, pivot links, fasteners and contact blocks. The side view (mKlszrH1-AQ at 10.6 and 97.8 seconds) shows the loom, alternating row gaps, the outer belt and the rider reaching the latch. The model keeps the previous estimated row spacing. The rigid body spans two sampled truck centres. Chassis movement is a small visual offset. Hidden actuator geometry, wheel dimensions and belt deflection are estimates. Webbing follows a bent strip with a fixed width and simulated slack. It does not solve cloth contact or stress.

The POV (x1ILMAtjusc at 8, 28.6, 32 and 34 seconds) informed the corrugated booth, front wall utility box, threshold, queue lights, screened road, trees and curved rails. Utility routes, drain, shop signs, positions of distant structures and some platform hardware are illustrative. The backdrop is a partial reconstruction.

The radio is text only. Replies reflect the simulated station state, including in local crew mode. The relief schedule, brief vacancies, dialogue, passenger reactions and post-change rules are game design decisions. Crew availability stays off the PanelView. Guest appearance uses the existing MakeHuman models with shirt colour variation. The game does not model exact staff uniforms or individual real people.

## Possessed simulation assumptions for the shift update

The supplied station video shows the train still at about 17 seconds and moving by 18 seconds. The simulated dispatch delay remains 5.3 seconds from the contact event. The exact PLC scan, cancellation logic, 0.1 second magnetic keeper settling time, alarms and PanelView pages are reconstructions. The hydraulic restraint check and the belt check are separate crew actions. Only the lock switch is displayed on the terminal. The Shift report is a game feature.

The seven car masses now include each assigned rider. A 1.5 m reaction fin overlaps the same 12 estimated sections used in the model. The controller trims the last target for rear-heavy loads to preserve clearance on the reconstructed track. The 64.4 mph figure is the maximum commanded target in the simulation. The car loads approximate the normal component from grade and curvature, excluding suspension, twist dynamics and individual body motion. Drive work and a decaying residual energy estimate describe the simulated plant. They do not measure real motor temperature. The articulated brake pads, pressure estimate and repair procedures are illustrative.

The horn and curtain clips are from the sister ride as described below. Manual and recovery movement reuse a slow section of the existing return recording. No synthesized launch, hydraulic clicks, speech or emergency braking sounds were added. The PA announcements are text cues. The seat camera reuses one onboard recording across all rows.

The ride report records train motion at roughly ten samples per second during motion. Replay interpolates these samples with the original passengers. It does not reconstruct a whole park day, every guest path, or the exact sound of an interrupted ride. Scenario details, staff dialogue, maintenance checks, passenger behavior, weather thresholds and schedules are gameplay assumptions. This is a game and is unsuitable for real operator training.

## Possessed: safety systems from the Vertical Velocity control-system video

The player supplied a walkthrough of the Vertical Velocity panel (Six Flags Great America's Intamin Impulse), narrated by its 2014 lead ("Vertical Velocity Ride Control System Explained"). The game applies it to Possessed. Times below are positions in that video; the narration was transcribed with Whisper.

- **From the narration:**
  - The AUTO MODE lamp is lit in auto and blinks rapidly after a stop or error. The trouble light blinks rapidly for some errors and stays solid for severe ones.
  - TEST tests the LIMs. It makes an "eh" noise that the video does not record, so the game plays nothing.
  - E-stop turns the fans off and the station goes quiet. The train goes through the station, up the back spike, and stops in the brake run. "This ride can only stop in the brake run. There are no brakes in the station." The brake run is the end of the launch track.
  - Opening the entrance gates plays the load spiel.
  - When the train parks, the restraints open automatically, stay unlocked for 15 s, then lock. HARNESS RELEASE is push-and-hold; they lock again when it is released.
  - RIDE STOP shows "QuickStop on OP1 pressed". A stain hides part of the message; the narrator reads it as "op one". The restraint pins lift off the train on a stop. On Wicked Twister a quick stop parks the train automatically; Six Flags disabled that on Vertical Velocity. The game follows Wicked Twister (an assumption for Possessed).
  - Restarting is a key turn to START AUTO, which sounds the startup horn. After an e-stop or the first start of the day the horn runs much longer with the beeps further apart.
  - Light curtains at the front and back of the station sound a tone and stop the ride in the brake run. Recovery is START AUTO, then the enable-panel attendant and the operator hold their buttons together. The train backs up and stops if either lets go. Held all the way from the far end it misses park, so operators let go in the station and creep it in. A supervisor resets a light curtain; other errors are maintenance-only.
  - If the exit-gate switch is at OPEN when the ride starts, the gate opens even with no train present.
  - The common errors are the train too high on the front spike and overspeed through the station. Intamin meant them as warnings; at Six Flags they need maintenance.
  - The cool-down starts when the train parks. It grew over the years from 30 s to 115 s; the ride cycle is 45 s, so a train goes about every three minutes. The operator says "115" over the mic. There are usually three crew.
  - The main HMI screen shows AutoMode, Entrance and Exit Gate status, each with a LightCurtain box, AutoCycle, Load Unload, the message line, five S values ("302 53 0 54 510"), the date and the cycle count.
- **Recorded sounds.** Two mono MP3 files are cut from the video's audio, filtered (280 Hz high-pass, 7 kHz low-pass) and normalised:
  - `horn.mp3` is one beep of the two-tone startup horn (about 550 and 638 Hz), from 5:28.5. The quick start in the video has 8 beeps about 1.22 s apart; the game repeats the one beep at that spacing.
  - `curtain.mp3` is the light-curtain tone at 6:56.3, sounded when the narrator waved a picker at the station-end post.
  - The pin clicks had no clean recording; the existing contact clack is reused when the pins lift.
- **Game assumptions:**
  - Everything above is Vertical Velocity; Possessed's panel, timers and messages may differ. The 115 s cool-down and 15 s unlock window are VV's current values.
  - The long horn pattern (14 beeps, each gap 1.25 times longer) is an estimate from the description; the video shows only a quick start.
  - The brake run's length and force are estimates. A slow train can stop on the level short of it.
  - The S values are shown as station swing timings in milliseconds. The fast passes in the game read about 37 to 54, close to VV's 53 and 54. Their real meaning and units are not stated.
  - The LightCurtain boxes are not legible in the video; the game shows OK or Fault.
  - The rates for ride errors, lost loose articles and articles tripping a curtain, and the supervisor and maintenance response times (60 to 120 s and 120 to 240 s), are game estimates.
  - The supervisor and maintenance are called on the booth phone, which the player allowed. There is still no radio between the booth and the platform.

## Iron Menace: what is sourced and what is assumed

This phase models the station, the lift with the holding brake and the start of the drop, and the final brake run. The course between the foot of the drop and the brake run is not modelled.

**How the references were gathered.** Web pages could not be opened from the build environment, so the facts below come from search-result summaries of the pages listed. Video downloads were refused by the video site, so the visual references are the public thumbnail stills of ride videos (the video IDs are given). Nothing here comes from a Dorney manual, a drawing or a survey.

### Published figures

- Bolliger & Mabillard Dive Coaster, opened May 10, 2024, on the site of the former Stinger, in the Steel Yard area with the McTavish Steel story. Sources: [Dorney Park](https://www.sixflags.com/dorneypark/attractions/iron-menace), [RCDB](https://rcdb.com/21085.htm), [Coasterpedia](https://coasterpedia.net/wiki/Iron_Menace), [Wikipedia](https://en.wikipedia.org/wiki/Iron_Menace), [PhillyVoice](https://www.phillyvoice.com/iron-menace-dorney-park-roller-coasters-2024/), [CBS Philadelphia](https://www.cbsnews.com/philadelphia/news/iron-menace-dorney-park-roller-coaster-allentown-pennsylvania/), [WHYY](https://whyy.org/articles/dorney-park-iron-menace-roller-coaster/), [The Valley Ledger](https://thevalleyledger.com/?p=129361), [Coaster101](https://coaster101.com/2024/04/17/iron-menace-review-reactions-dorney-park/).
- 160 ft lift (161.67 ft maximum height), a 152 ft drop at 95°, 64 mph, 2,169 ft of track, a chain lift. Two trains of three cars, seven riders across (21 riders a train).
- A holding brake right at the top of the lift, before the drop; the shp.com project page calls it a "Three-Second Hold" ([SHP](https://shp.com/?p=10385)). The simulator holds for 3 s in AUTO.
- A ParkFans fact sheet gives 1,140 riders an hour and larger middle seats in rows 2 and 3 ([ParkFans](https://parkfans.net/threads/iron-menace.7576/page-8)). Neither is confirmed elsewhere. The simulator seats the heaviest guests in those middle seats but draws all seats the same size.
- A retractable floor only in front of the first row; the rows behind stand on the floor of the car ahead (forum posts; not official). The simulator models it that way.
- The 48 in minimum height comes from search summaries and was not checked against the park's own page.

### From the reference stills

Video IDs on YouTube: `WCkLjKc522o`, `f60X7NhdKTY`, `R41mXtTJV4E`, `ZDuOJEw0tTU`, `9X5Pg3Qh-wM`, `HEYCHtg8K3o`, `LyuUqEu_eXU`, `EvNW9FCkSYI`, `J1QJ0syxH4E`, `wIQmsd4EAXk`, `xIiQGZgm5hE` (an announcement render).

- **Track and supports:** rust-orange box-spine track on dark charcoal tubular columns. Galvanised catwalk stairs on both sides of the lift with dark handrails and lantern lamp posts. Walkways with handrails both sides of the track coming down from the brake run into the station.
- **Station:** a low gable shed, small beside the lift (high views from the brake run, LGOq8EGPDVk), with a corrugated roof, wide eaves, weathered wood siding and multi-pane factory windows. Inside: a black roof underside on dark red steel only about two storeys of a person above the deck, Edison pendant lamps, ceiling fans and red and amber spotlight clusters over the track (WCkLjKc522o sd3). The floor under the train is fixed dark tiling with a slot for the chassis (f60X7NhdKTY sd3). The exit wall is green corrugated with red bracing, cubbies, a yellow EXIT arrow sign and a small lit EXIT box over a doorway. The lift leaves straight out of the front of the station; the brake run descends into the rear.
- **Load side** (left facing the lift): dark red pipe-rail row corrals with gates, factory windows and wood. **Exit side** (right): green corrugated walls with dark red diagonal bracing, wooden cubbies, a yellow EXIT sign with an arrow, and the booth with a glass door at the lift end. A grey diamond-plate floor, hinged plates beside the track and drive tyres between the rails.
- **Theming nearby:** a black smokestack, a white vertical air receiver left of the station entrance, a McTAVISH STEEL arch and a brick entrance sign with IRON MENACE letters.
- **Train:** each row sits on a dark crossbeam ending in a small caster, with black seat side frames and a sloped yellow footrest in front of the seats with orange tips and the car plate ("2.1", "2.2") on the beam end (f60X7NhdKTY sd3). Black bucket seats with a grey back panel and a tall black headrest, and the seat front curling up either side of the legs (a factory photograph of the train without its shells, supplied by the player). The red shell covers only the upper back: an inverted shield about 70% of the seat pitch wide and about 1.6 times as tall as wide, with a broad rounded top wrapped over the headrest, nearly straight sides, a raised centre spine with angled facets either side and two holes about 40% up, narrowing to a foot, with the black seat back showing below it (close-up of the seat backs on the lift, bkBCe42T1CA). The restraint is an orange horseshoe behind the headrest, pivoted on black caps at both sides, black padded horns that hook over the shoulders as the riders' grips and run down the chest, short orange tubes down to a two-lobed yellow lap piece with the black buckle housing on top and a black strap to the seat, and a grey padded vest between the horns from the collarbone to the lap piece, with a scooped neckline and a dark centre seam (factory photograph, ZDuOJEw0tTU sd2/sd3, wIQmsd4EAXk sd2). The shapes are modelled by eye from these photos; no drawings or dimensions were available, so sizes are scaled to a seated adult and the 0.62 m seat pitch.

### The operator console

The player's photograph of the installed desk is the reference: plate colours and positions, every legend, the key switches, lamp lens colours, the guarded ADVANCE & DISPATCH buttons and the rugged tablet. Positions were measured from the photo with its perspective removed. The desk's size (900 × 470 mm) is estimated from the 30 mm operators.

- One legend is hidden by its button in the photo: "DROP ST…" with a green lens. The simulator calls it **DROP START**, from the lens and the START and STOP pairs beside it. This is an inference.
- The photo shows the tablet at the Windows desktop before commissioning. **The HMI's pages are a reconstruction** that shows only what the PLC would sense: blocks, the chain, the holding brake, the floor, restraint lock sensors, the table, wind and air pressure.
- **What each lamp shows is not visible in the photo.** The simulator uses the convention of the other rides: a lamp flashes when its control can be used and is lit steadily while its function is active.
- There is no control power switch on the desk in the photo, so the simulator has none; CONTROL POWER is a pilot light.

### Simulator assumptions

- **Geometry.** Only the published heights, the drop angle and the overall length are figures. Everything else is an estimate placed to match the stills: a 45° lift, the brake run 5.75 m above the station rails, a 14° descent into the station, the curve radii, a 2.2 m platform, 2.55 m between cars and 0.62 m between seats. The building (about 18.2 × 14.8 m, eaves 4.3 m over the deck, scaled from the stills against the 7-across train), the booth, the entry stairs at the rear of the load side, the exit door ahead of the front car with stairs down outside, and the queue's switchbacks are estimates. Where the exit leads is not visible in the stills: the yellow arrow sign points toward the lift end, so the simulated exit door is placed there.
- **Transfer table and storage track.** Neither is seen in the references. The table between the descent and the station and the storage track on the exit side are placed for gameplay.
- **Operations.** The order — floor up, unlock, unload, load, lock, checks, thumbs up, floor down, two-hand dispatch — follows B&M practice as described for the floor and the vests. It is not from a Dorney procedure. Which seats each attendant checks (1–4 load side, 5–7 exit side), the gates being worked by hand with no sensor, the thumbs up and every timing are assumptions. The crew communicates by hand signals only.
- **Interlocks and inhibits.** Control power, E-stop and reset, faults, ride started, mode, maintenance bypass, a train in the station, every restraint sensed locked, the floor retracted, the lift block clear, high wind (35 mph, an estimate) and unacknowledged alarms. Unlocking needs the floor extended; retracting needs every lock sensed. The transfer table moves only in TRANSFER with HMI ENABLE held. These are reconstructed from how block systems work, not from the ride's PLC program.
- **Speeds and times.** Chain 3.2 m/s, drive tyres 4.5 m/s, approach into the station 1.8 m/s, brake-run entry 11.5 m/s, a 2.6 s floor stroke, 1.1 s vest travel. The time on the omitted course is worked out from the drop's exit speed and the brake-run entry speed over the missing length. All are estimates.
- **Throughput.** With a full line the simulated crew dispatches about every 95 s (about 750 riders an hour). The published 1,140 an hour would be about one every 66 s. The simulator's pace is the simulated crew's, not a claim about the real ride.
- **Faults and service.** Low brake air pressure, a lift motor overload, a holding brake not proven open, a platform sensor fault and a seat's lock sensor fault are game scenarios, as are their rates and the 90–240 s maintenance response. Maintenance is called on the booth phone.
- **Sound.** Synthesised stand-ins: the chain and the anti-rollback clacks, drive tyres, brakes, restraint locks, the floor drive, gates, the holding brake's release, the drop's roar and the station room. The desk buzzer for a refused command and the alarm beep are assumptions.

### Deferred to a later phase

The course itself (the drop's pull-out, the four inversions and the turns to the brake run), on-ride footage matching, measured station dimensions, the real queue route, recorded sound, a playable exit attendant, multiplayer, and the evacuation and maintenance walkways of the course.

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
