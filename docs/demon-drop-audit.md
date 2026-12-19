# Demon Drop accuracy review

[Play Demon Drop](https://flyingmaxt.github.io/dominator/dist/DemonDrop.html) · [Original 43 priorities](demon-drop-realism.md) · [Reference register](../REALISM.md#demon-drop-what-is-sourced-and-what-is-assumed)

The elevator, pause, vertical drop and transition onto riders’ backs agree with Dorney Park’s description. Three-car loading is documented at Dorney. The return combines the operator account with a ground-level video at Dorney. Exact steelwork, controls, speeds and maintenance procedures remain a reconstruction. This game is unsuitable for operator or maintenance training.

## Evidence for the layout

| Evidence | What it establishes | Where the evidence ends |
| --- | --- | --- |
| [Dorney Park ride page](https://www.sixflags.com/dorneypark/attractions/demon-drop) | Elevator style, a wait before release without warning, 60 ft in about two seconds, a pullout ending on riders’ backs and a 48 in minimum | No verified speed trace, lift time, drop timer or dispatch logic |
| [NewsPlusNotes opening report and photos](https://newsplusnotes.blogspot.com/2010/07/demon-drop-opens-at-dorney-park.html) | The station loaded three cars at once. Each dispatched car waited for its turn up the tower. The photos show the entrance, station and steelwork in 2010. | The queue, staffing and equipment could have changed since opening. |
| [Coasterpedia Intamin Free Fall description](https://coasterpedia.net/wiki/Free_Fall_(Intamin_product)) | Backward approach, vertical lift inside the tower, forward transfer to the exterior, 60 ft vertical and another 33 ft through the pullout, generic height 40 m and area 57 × 12 m | Product-level information. The 33 ft radius, quarter circle, support spacing and all platform dimensions are inferred. |
| Supplied photos of cars 2 and 3, tower, stairs and [operator desk reconstruction](demon-drop-panel.png) | Four-across cabins, upper rollers, grated deck, dark rails, teal lattice, stair landings, 17 desk controls and PanelView Plus 1000 login | One finish is used for the entire six-car fleet. The images do not resolve hidden machinery, switch wiring or other screens. |
| Operating account in the [project records](../REALISM.md#demon-drop-what-is-sourced-and-what-is-assumed) | Two platforms and two enables, overrun onto end tyres, reversal onto the tilt frame and set-down on the pre-station track | No hydraulic drawing, current crew manual or PLC program was available. |
| [Dorney video](https://www.flickr.com/photos/vjnet/9776732452/) and [return structure](https://commons.wikimedia.org/wiki/File:Demon_Drop_at_Dorney_Park_02.jpg) | Around 6–10 seconds the cabin moves along a diagonal and comes upright. It then travels under the brake run. The view includes several cars. | The camera pans and the columns hide the initial handoff. The shot cannot time one complete circuit or establish the actuator type. |

The photos are the strongest guide to the visible hardware. An earlier forum description mentions a dedicated dispatch enable. The supplied desk image shows PANELVIEW ENABLE in the center. The model retains that label and the two separately described platform enables. The actual function of PANELVIEW ENABLE and the MANUAL mode sequence remain open questions.

![Four riders aboard the simulated cabin at the top transfer](demon-drop-summit.png)

## What changed

- The [summit front](https://commons.wikimedia.org/wiki/File:Demon_Drop_at_Dorney_Park.jpg) and [side](https://commons.wikimedia.org/wiki/File:Demon_Drop_(Dorney_Park)_1.jpg) show projecting steel ahead of the hold point. The new side catwalks and low crossmember surround the clear opening. The actual suspension hardware is still uncertain.
- The old cabin pivot could let a roller pack leave the guide through the pullout. Both packs now follow one rail centerline at fixed separation. The floor has to travel beyond the tangent before the trailing pack levels out. A first pass missed this by 22 cm. The final check samples 1,001 poses including both joins and measures under 0.1 mm numerical deviation from the game rail. This tests the math of the model. Actual wheel clearances remain unknown.
- A brace crossed the path into the tower. The lower opening now uses corner braces. The lift cradle runs on rear guides, and the overhead traverse clears the drop path. The opening guide sections, latch, cable routing, sheaves and counterweight illustrate an inferred mechanism.
- Launching the next lift too soon created long waits over the drop while the previous vehicle finished the transfer. The model now holds at the base until the previous vehicle reaches reversal. The programmed summit pause is 2–5 seconds. Wind, faults and a missing frame-home signal can extend it. This pacing is a game decision.
- A released cabin continues under gravity and braking when drive power is lost. Powered pickup, overrun, reversal and tilt wait for their drives. With the car out on the end tyres, the tilt section's station end lowers to a 45° incline. The car comes down it, tilting upright, onto the lower track, as described by the user (a Demon Drop operator). The cabin-tilting linkage is inferred. The frame waits for the landed car to leave its path before rising empty. The home contact must settle before the next release.
- The lower drive and ride drive are independent. A stopped lower drive can leave a cabin on the lowered frame. Test this from **Return**. **Platform** shows both lanes from the booth for the operator. The load attendant can select a bay, a gate view or the safe-zone pedestal. **Tower** shows how the two levels fit together.

![Simulated return as the occupied cabin rotates onto the lower track](demon-drop-return.png)

## From the queue to the midway

![In-game view at the summit with hands on the restraint](demon-drop-rider.png)

**Ride as a guest** follows the same visitor through the queue, height check if selected, boarding, restraint movement, the ride and the exit. The camera uses the selected seat and the visible hands belong to that rider. **Ride** also lets you inspect any of the four seats in any of the six vehicles. The surroundings, eye height and individual reactions are estimates.

Guests stop on the approach to a closing gate. The gate waits for anyone in its sweep. A visitor turned away at the marker leaves on the queue side. Riders leave through the opposite gates, reclaim stored property and walk on after the seat clears. The simulated PA can prompt a response, but verifying the harness remains an attendant action. The PA and game settings are outside the photographed 17-control desk.

## Measurements from the game

Run `node dd-replay.mjs 421 1800` for seven seeded crew shifts. Each runs for up to 30 simulated minutes or until closing. Counts refer to station departures, including empty cars. Riders are counted at dispatch. These are regression examples, not park capacity figures.

| Scenario | Dispatches | Riders | Observations |
| --- | ---: | ---: | --- |
| Opening | 48 | 143 | Six different vehicles passed empty test coverage. |
| Busy | 45 | 171 | 36 full cars and nine with three occupants |
| Quiet | 45 | 165 | Median queue wait 264.8 s versus 525.5 s when busy |
| Rain | 45 | 168 | Wet tyre drive and reduced jaw friction |
| Gusts | 36 | 134 | Nine simulated wind holds |
| Elevated faults | 32 | 67 | Two short stops, a seat contact failure and a gate contact failure |
| Closing | 21 | 60 | The final group returned and the station closed. |

Repeating all seven scenarios with seeds 83 and 2010 gave 21 runs in total. All met the replay assertions. Each elevated-fault run spent 0.6–3.2 s beyond the 200 s dispatch-gap threshold with a line waiting and no current technician or wind hold. The replay counts these gaps separately from collisions or failed closing.

For the busy run, the median interval between dispatches was 1.4 s and the 90th percentile was 113.6 s. The short interval is between cars in a batch. Median dispatch-to-lift time was 42 s. The median completed circuit took 137.6 s. The replay reports queue and circuit percentiles, seats filled, stop positions, hang time and a sample trace for each physical vehicle. It checks minimum lower-track spacing, exclusive occupancy of each upper section, occupied restraint states and braking work.

The game now integrates the force on each pair of brake jaws as the cabin fins pass. The stop coordinate is measured along the runout, with pickup at x = 46 m. Busy-run stops ranged from 46.44 to 46.64 m. In rain the range was 46.51 to 46.72 m. The shortest stop in the fault scenario was at 44.29 m, requiring recovery. These are model coordinates. The pressure, load compensation, thermal response and tyre carrier mechanism remain estimates.

| Vehicle 1 sample | Seconds from dispatch |
| --- | ---: |
| Lift starts | 11.15 |
| Lift reaches summit | 19.07 |
| Forward transfer ends | 24.63 |
| Release | 28.17 |
| Nominal vertical fall ends | 30.12 |
| Trailing guide levels out | 30.88 |
| Braking begins | 30.92 |
| Tyre pickup | 33.73 |
| Overrun begins | 38.53 |
| Reversal | 42.35 |
| Tilt begins | 45.37 |
| Floor touches down | 50.82 |
| Transfer rails clear the cabin | 51.35 |
| Empty frame released to rise | 54.10 |
| Back in station | 132.87 |

The 1.95 s simulated fall agrees with the park’s approximate duration. Peak speed was 52.85 mph. A point mass falling 93 ft from rest without losses reaches 52.7 mph. The rotating cabin’s estimated center of mass descends about 0.61 m farther than the floor reference, and the simulation includes rolling and aerodynamic losses. Neither the value of 55 mph in older summaries nor the simulator’s peak has been verified by park telemetry. No artificial speed boost was added.

## Coverage of the 43 priorities

Numbers refer to the [original list](demon-drop-realism.md). A working simulation feature still needs comparison with the ride before it can be called accurate.

| Items | In this build | Outstanding |
| --- | --- | --- |
| 1–5 | Repeatable shifts, per-vehicle events, occupancy and timing distributions, acceleration ramps, a speed and geometry check | Time continuous footage of all six cars, fit guide coordinates from multiple angles and compare busy and quiet operation. |
| 6–8 | Moving cradle, ropes, sheaves, counterweight, shuttle, latch, guide packs and rotating hubs | Verify pickup, suspension, transfer hardware and every joint and clearance against the real mechanism. |
| 9–13 | Estimated loaded mass, drag, fin overlap, per-pair energy and cooling, short stops, tyre direction, slip and deflection, inclined guide travel, occupied-frame clearance and reduced camera motion | Measure actual pressure, friction, wheel compliance, rider loads, speed and vibration. |
| 14–18 | Separate desk requests, drive states, gate and home confirmation, persistent vehicle and seat identity, power loss, interrupted transfers and withdrawn all-clears | Verify every stop and restart combination against authorized records. Operator conduct and electrical permissives are separate in this game. |
| 19–22 | Photographed desk layout and login, individual alarm times, dark display on power loss, booth sightline and platform camera | Verify non-login pages, lamp cadence, selector positions, push travel, guard variants, night brightness and camera locations. |
| 23–26 | Gate-aware walking and staggered boarding, party splits, open seats, distinct fit, obstruction, ratchet and sensor cases, individual tug checks and moving hand targets | Refine path clearance, foot planting, full-body contact, individual fit and seat swaps. |
| 27–30 | Owned items and return, late phone, refusal, second measurement, assisted exit, individual crew timing and repeat requests, posture and grip response | Add measured sightline occlusion, more individual gestures, reactions, glasses and bag handling, cloth and hair motion. |
| 31–33 | Vehicle trips, seat, gate and tyre wear, seven service cases, travel, inspection, wrong-part delays, spares, verification and empty proof | A synthetic fault model. The part names, causes, durations and probabilities are fictional. |
| 34–36 | Long-hold messages, supervisor outcome, guest withdrawals, per-seat opening coverage, handoff, closing sweep, crown gusts, wet surfaces and separate park weather decisions | A supervisor action is an abstract outcome. Actual staffing, evacuation, opening, closing, weather rules and guest comfort data are unavailable. |
| 37–40 | Cabin details, wear, bracing and guides, access stairs, platform supports, trees, benches, lamps and distant midway scenery | Survey station and queue turns, individual cabin finishes, remaining utilities, access doors and nearby ride sightlines. |
| 41–43 | Six offline PA messages, local recording cues, synthesized impact and return sounds, panning, distance, Doppler effect, booth filtering, reflections, daylight and wet lighting, phone-size desk check | Compare against on-site audio, actual booth glass and lighting at dusk. |

Run `node dd-tests.mjs` for geometry, operating sequences, guest incidents and service checks. Run `npm test` for the full project. A future calibration should retain dated source frames, frame rate, car identifiers, camera angles and uncertainty alongside these simulated measurements.
