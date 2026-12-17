# Dominator at Dorney Park
## Original realism roadmap at f14fc63

> Historical review. For current behavior and open items see [the implementation notes](../REALISM.md). The player subsequently requested hydraulic posts and supplied the StratosFear Screamer photo.

Based on the source at `flyingmaxt/dominator` commit `f14fc63`, the handoff, player guide, in-game guide and focused Node simulations. This is a design review of the game. No new park footage, staff records, console photos or operating manual were available for this review. The numbers below describe this build. They are unsuitable for real ride operation or training.

**My first milestone** is three consecutive dispatches on both towers with both player jobs. The other tower should still be running, its sound should carry into the booth, and every visible lamp should agree with what the simulated equipment is doing.

**How to read the list**
Section 1 covers discrepancies in this build. Sections 2–11 are proposals, including research questions. Physical details, staffing, settings and procedures specific to Dorney need evidence before being presented as authentic. Keep uncertain details replaceable.

### 1. Fix what breaks the illusion today

1. **Get the second ride moving.** Run compressor controls for every role, independently of random breakdowns. In one simulated hour per tower, each AI-run tower completed one cycle. After a scripted attendant completed the second set of 12 checks and signaled, both tower types were still waiting ten simulated minutes later. Both compressors were off. In `shift.js`, only the player-operated desk runs the plant update that starts them.
2. **Keep one set of ride rules.** Have the AI issue commands through the same simulated controls as the player. It currently takes a separate route through the base simulator, including its own air threshold, weighing logic and fill sequence. Keep decision-making separate from equipment behavior.
3. **Weigh the same people in every role.** The booth uses assigned rider masses. The AI estimates mass again using group size and a random addition. Carry each rider's mass through boarding, weighing, reweighing and any reseating.
4. **Correct the gate lock indication.** With a failed gate lock, the pedestal lamp and MAIN screen can still say locked while the I/O page says unproven. Drive both indicators from the same simulated feedback. Give the attendant a reason to notice and act.
5. **Correct the Space Shot valve indication.** The launch-closed input stays true throughout the normal 0.6-second open command in my trace. Model a moving valve and its feedback separately. A sustained disagreement should be meaningful.
6. **End Turbo Drop fill when filling ends.** At the summit the charge reaches target after 2.6 seconds, yet the fill indication stays on through the entire additional delay. Distinguish charging, holding and release on both AIR and I/O.
7. **Show the bad weigh reading on the affected cycle.** The game calculates the four readings before deciding whether a new fault occurred. Generate an actual disturbance first, sample it, then derive the alarm. Retain the rejected sample for inspection.
8. **Make WORK LIGHTS illuminate something.** The selector moves and a flag changes. Connect it to visible fixtures, light on the desk and reflections in the booth windows. Verify the actual area covered from references.
9. **Let the neighboring tower be heard.** Currently the active tower owns the event audio. Both towers should emit mechanical sounds and rider reactions wherever the listener is standing.
10. **Catch these regressions in the playable simulation.** The existing multi-cycle test exercises the base simulator. Run several full cycles with actual Shift instances, scripted attendant gestures, a player-operated desk and an independent neighboring crew. Check for progress after each unload.

### 2. Establish what is distinctive about Dorney

11. **Choose a reference season.** Date the paint, signs, uniforms, foliage, surrounding rides and restraint design. Avoid blending features from different refurbishments.
12. **Create a reference register.** For each detail, record the source, date, tower, viewing angle and confidence. Distinguish Dorney observations, player recollections, related S&S installations and inventions for playability.
13. **Collect uninterrupted cycles.** Prioritize public off-ride footage showing the entire tower and platform, from loading through the next load. Match several cycles on each side under different loads.
14. **Build a measured timeline.** Mark gate movement, last guest seated, checks, all-clear, weigh lift, first movement, every reversal, docking and release. Use a range when the camera hides an event.
15. **Calibrate image scale.** Use several views and fixed tower landmarks to remove perspective error. Track one consistent point on the carriage and separate structural height, seat elevation and travel distance.
16. **Map the station in plan view.** Register aerial imagery to ground-level photos using column bases, roof corners, fence breaks and paths. Keep the existing angled queue where the evidence supports it.
17. **Reconstruct real sightlines.** Establish the operator's eye position, glass angle, mullions, hood, platform obstructions and blind spots. Check exactly what can be seen on the far side of each gondola.
18. **Verify the booth hardware.** Seek permitted Dorney-specific references for the desk, operator count, labels, controls, gauges, displays, phone and camera arrangement. Keep the Maliboomer-inspired layout explicitly identified as a reconstruction meanwhile.
19. **Verify the platform hardware.** Check the pedestal location, gate handle, latch, magnet, lock lamp, all-clear signal, exit mechanism and any visible stop buttons. Preserve the player's account of the manual magnetic gate.
20. **Verify the restraint configuration.** Look for dated close-ups of the seat, ratchet, belt attachment and release motion. The S&S bulletin lists alternatives. It cannot establish which upgrade or switch arrangement Dorney installed.

### 3. Match how the towers move

21. **Fit the complete Space Shot trajectory.** Match launch onset, time to maximum speed, acceleration taper, approach to the apex and reversal. The current game hits about 160 ft in 3.27 seconds after launch starts.
22. **Fit Turbo Drop's ascent.** Measure the start, steady climb and slowdown separately. The current smooth 14.8-second rise need not match the shape of the real lift.
23. **Measure the summit wait.** Track when upward movement ends, any settling, audible events and release. Separate what is visible from the game's explanation involving brake and recharge.
24. **Match the first drop.** Fit downward velocity and the pullout to footage. Verify the height and timing of the lowest point, which is about 37.6 ft in the current Turbo Drop model.
25. **Match every rebound.** The game's first returning crests are about 105 ft on red and 112 ft on green. Compare the second and third reversals too. Adjust damping and venting for each tower.
26. **Replace the fixed bounce cutoff.** Both profiles currently switch to return after 15 seconds of bouncing. Make the transition follow the measured point in the motion and ease smoothly into descent.
27. **Model force onset.** The current Space Shot jumps from 1 to 4 G in a single 1/240-second step. Give pressure and force a finite rise time and check for abrupt changes at every phase boundary.
28. **Model the final approach.** Reproduce the observed slowdown, last few inches of motion, small settling movement if visible, contact sound and home indication as distinct events.
29. **Preserve momentum through interruptions.** The current emergency-stop logic applies a generic return model to many phases. Create physically continuous game responses appropriate to the motion already underway. Treat any unverified recovery behavior as fictional.
30. **Validate forces honestly.** Derive the rider's apparent vertical load from acceleration, filter display noise and keep raw data for testing. Use footage for position and timing. Exact peak forces require better evidence than ordinary video.

### 4. Make air, weight and motion affect one another

31. **Separate physical load from measured load.** Give the gondola an actual mass, a sensor reading and a controller estimate. A rejected measurement should change the estimate's validity without changing the seated riders.
32. **Model the weigh lift as a physical movement.** Match visible travel, rise, settling and return. Keep the existing decision to omit speculative pegs or posts.
33. **Improve load distribution.** Use each occupied seat's position and rider mass to calculate balance. If retaining the speculative four-cell model, account for position within a row as well as side.
34. **Let a moving guest disturb the measurement.** Show the guest shifting, a temporary change in readings, then stabilization. A persistent sensor fault should look different on a repeat sample.
35. **Connect pressure to force.** In direct tests at 1,840, 2,700 and 2,950 kg, target pressures differed but each tower gave identical peak height, speed and G readings across all three loads. Let pressure compensation produce repeatable performance through physics.
36. **Track the air used.** Transfer air between simulated supply, ride tank, cylinder and exhaust. Ensure every fill has a source and each vent or launch accounts for the pressure loss.
37. **Model flow limits.** Let pressure differences, valve travel and available supply affect charge time. A partially filled tank should resume from its current reading.
38. **Model compression and cushioning.** Link cylinder volume, trapped air and carriage travel so rebound height and damping emerge from the same model. Use an empirically fitted approximation where internal geometry is unknown.
39. **Give compressors distinct working cycles.** Model start delay, duty, heat buildup, cooldown and recovery under repeated dispatches. Tie motor sound and AIR trends to those states.
40. **Determine what the two sides share.** Share weather and park activity. Couple supply, compressors, power or controls only where supported by evidence. Test simultaneous launches without assuming one tower starves the other.

### 5. Make the booth feel like a working station

41. **Match the desk at arm's length.** Calibrate cabinet height, depth, panel rake, reach, dial diameter, button spacing, engraving and viewing angle against permitted references.
42. **Give controls different physical actions.** Distinguish a momentary push, held button, maintained selector, spring return, key turn and mushroom release. Make the hand, click, travel and electrical response agree.
43. **Improve the clear guards.** Let the player physically lift and lower a cover, with hinge travel and a stop. Keep the keyboard shortcut. Verify whether each cover actually stays up or falls closed.
44. **Model real gauge behavior.** Keep the existing needle inertia. Add calibrated graduations, glass glare, parallax and slight vibration under flow. Confirm the actual scale and units before fixing them.
45. **Represent a controller scan.** Sample simulated inputs, update logic, command outputs and refresh the display at distinct intervals. Show brief transitions consistently at low and high frame rates.
46. **Separate equipment commands from evidence.** A selected magnet, a closed gate and a proven lock are different facts. Apply that distinction to restraints, valves, compressor motors, home detection and any verified brake feedback.
47. **Limit the operator's knowledge.** Keep physical belt checks and crew judgment off the equipment display. Move exact guest counts, hidden fault causes, live G forces and unverified sensor data to optional aids.
48. **Improve the alarm timeline.** Preserve the first event, subsequent effects, acknowledgment, return to normal and reset separately. If a cleared condition returns, signal the recurrence instead of silently reviving an acknowledged entry.
49. **Make the screen behave like the chosen hardware.** Match pixel grid, refresh rate, contrast, viewing angle, boot sequence, touch targets or physical softkeys. Keep the enlarged accessible display available.
50. **Give the monitor a plausible camera.** The current viewpoint rises beside the car. Use documented camera mounts and coverage if available. Keep the moving view as a spectator aid when its real counterpart is unknown.

### 6. Make restraint checks and gates convincing

51. **Allow multiple ratchet positions.** Model discrete closure steps, minimum closure and the final fitted position independently. Different riders should finish at different angles.
52. **Fit the restraint to the rider.** Vary seated torso depth, shoulder height and posture. Avoid padding clipping through bodies or floating above empty seats.
53. **Give the belt a physical path.** Anchor both ends correctly, model slack, twists, gravity and contact with the seat, then remove slack as the buckle is pulled.
54. **Make buckle engagement legible.** Show alignment, insertion, a distinct click, a small pull against the latch and separate release motion. Verify how unbuckling happens on the real ride.
55. **Make the check feel different from fastening.** Base pull resistance on available movement and direction, with a firm stop, visible webbing tension, recoil and optional controller vibration.
56. **Animate a short closure being corrected.** For the existing harness fault, show the attendant notice the bar, press it through another detent and check it again. The switch and lamp should change at the corresponding moment.
57. **Make gate movement physical.** Add hinge inertia, handle contact, a latch stop, magnetic capture and a visible failed seating attempt. Preserve manual dragging and accessible hold controls.
58. **Show an actual re-latch.** Replace the timed gate-fault disappearance with a glance at the lamp, hand movement, leaf motion and a new lock reading. Allow a player attendant to do the same job.
59. **Make unloading individual.** Model belt release, harness lift, riders finding their footing and standing at different speeds. The current release animation synchronizes the whole bank.
60. **Finish the exit side.** Verify the exit gate's location and motion, who operates it and what is actually monitored. Give departing riders continuous paths clear of the next boarding group.

### 7. Make the crew and guests behave like people

61. **Preserve independent attendants.** Let them watch the queue, gates and riders and react to what they see. Keep the removed crew radio and group-call commands out of the booth.
62. **Match the real staffing pattern.** Observe how many people cover each position, where they stand and which faces each checks. Support multiple attendants only if a reference shift calls for them.
63. **Give checks a natural rhythm.** Vary walking pace, reach, glance, pull and pause by seat access and rider behavior. Give empty seats their own observed handling.
64. **Animate all-clear as a deliberate action.** Show the final scan, return to position, eye contact or gesture if observed, and physical button press. Let interruptions visibly delay or withdraw the signal.
65. **Show the AI operator doing the work.** Turn toward the correct tower, glance between gauges and platform, reach for each actual control and watch the ride. The AI's hands should match its commands.
66. **Give attendants meaningful exceptions.** Enable relevant faults during attendant play. Let the AI booth handle its side of the situation while the player sees the actual platform symptom and the waiting riders react.
67. **Keep guest parties together.** Create singles, pairs and families with consistent appearance and preferences from the midway to the exit. Let groups wait for the next car or accept split seating.
68. **Assign seats explicitly.** The current game fills a consecutive block of seats. Support gaps, chosen faces, groups sitting together, last-minute vacancies and the actual seating policy when known.
69. **Vary boarding assistance.** Move guaranteed first-load mistakes into tutorial play. Let ordinary shifts include smooth groups, hesitant riders, missed belts, people changing their minds and extra assistance.
70. **Give people physical presence.** Plant feet, keep hands on handles, prevent people passing through one another and animate looking up, bracing, laughing or staying quiet. Carry reactions into the exit path.

### 8. Simulate a whole operating day

71. **Vary arrivals throughout the day.** Use bursts from the midway, lulls, changing waits and weather. Replace the fixed opening rush with selectable empty, typical and busy starting conditions.
72. **Let guests choose between towers.** Model preference for launch versus drop, visible wait, companions and the effect of one side closing. Verify where the actual lines split.
73. **Make the queue breathe.** Vary spacing by party, let people pause and catch up, lean on rails, talk and leave a slow line. Handle overflow beyond the current 46-person limit.
74. **Support genuinely light loads.** Allow dispatches below the current 9–12 rider range when supported by the chosen game assumptions. Model waiting for another party without making the station wait forever.
75. **Include real guest interactions.** Add party-size questions, loose-item storage and retrieval, last-minute exits, height checks and accessible boarding where documented by current public park guidance.
76. **Offer opening, running and closing shifts.** Include simulated pre-opening activity, empty cycles, queue opening, a last group and shutdown. Keep unverified procedures clearly fictional.
77. **Allow one-sided operation.** Either tower can be closed while the other runs. Show barriers, staff positions, signs, redirected guests and a realistic change in the open side's queue.
78. **Share one weather system.** Drive both towers' wind readings, tree movement, canopy movement, sounds and sky from the same changing conditions. Include weather holds without presenting invented thresholds as park policy.
79. **Support shift relief.** Let a player take over a running booth or platform without resetting the park. Preserve queue, loaded car, active issues, weather and maintenance progress.
80. **Measure throughput from events.** Track dispatch intervals, occupied seats, actual waiting times, downtime and time spent boarding, checking and cycling. Use the results to tune the simulation against observed busy and quiet periods.

### 9. Make breakdowns and maintenance believable

81. **Separate everyday operation from fault practice.** Offer an ordinary shift where long fault-free stretches are possible, the existing frequent-fault option and named scenarios. Avoid claiming a measured failure rate without operating records.
82. **Give faults a history.** Let use, weather, heat and previous symptoms influence recurrence. The current global cooldown and single-active-fault rule make unrelated systems artificially dependent.
83. **Model intermittent symptoms.** Include sporadic switch readings, slow gate capture, unstable weight readings and slow pressure recovery. Make each symptom observable from the relevant position.
84. **Distinguish a fault from its consequences.** A single equipment problem can generate multiple messages. Keep the initiating event identifiable and avoid treating every downstream symptom as an independent breakdown.
85. **Make platform stops visible.** Tie the simulated platform stop to an observable event and crew response. Replace the automatic timed release with a plausible staff action. Confirm the actual hardware before modeling its location.
86. **Give maintenance a physical presence.** Show a technician arriving from a plausible access path, meeting staff, inspecting the relevant area and leaving. Route the existing maintenance call through a booth handset.
87. **Vary downtime by the job.** The current technician generally arrives in 17–31 seconds and works for 22–40 seconds. Model availability, travel, diagnosis, parts and verification separately, with optional time compression.
88. **Make diagnosis depend on observations.** Let a technician ask what happened, inspect history, reproduce a symptom or report an inconclusive visit. Avoid instant knowledge of an intermittent fault.
89. **Make repairs and tests consistent.** Distinguish a calibration issue from a failed component. The current game can clear a cell fault through calibration even when the narrative specifies a connector repair. Tie a successful simulated test to the affected system's behavior.
90. **Show the impact of extended downtime.** Give riders updates, let the crew manage a hold, show guests leaving or switching sides and reopen visibly. For rare serious incidents use a staff-managed scene without inventing real rescue instructions.

### 10. Make the site unmistakably Dorney Park

91. **Match the tower silhouette.** Compare the two operating towers, rear support, triangular crown, catwalks, signage and bay spacing to several matched-angle photos. Check from the midway and from below.
92. **Animate the visible machinery.** Model verified cable paths, moving sheaves, carriage guides and rollers. Link rotation to carriage travel. Add hoses, conduit, fasteners and guards where visible.
93. **Refine the gondola.** Match the four-seat and two-seat faces, corner panels, banner proportions, seat shells, headrests, handles, belt hardware and underside visible from the station.
94. **Match finishes and graphics.** Sample paint from neutral daylight references. Reconstruct the correct season's lettering, directional arrows, worn seat edges, polished handles and maintenance touch-ups.
95. **Recheck the platform at foot level.** Match seams, slope changes, drainage, nonslip surfaces, railing heights, hinge sides, fence openings and the gap between the unloaded car and deck.
96. **Rebuild the actual queue details.** Validate switchback lengths, feeder angles, canopy groupings, fabric pattern, rail joints, wayfinding and entrance sign. Keep canopy hiding as a spectator option.
97. **Furnish the booth from evidence.** Match interior wall finishes, glass thickness, window seals, glare, sun shades, desk wear and observed items such as a phone or paperwork.
98. **Replace the surrounding coaster loop with real sightlines.** The current scenery includes a continuous invented track and a wheel. Position visible rides, terrain, roofs and trees from the actual park map and panoramic references. Check all four gondola faces.
99. **Light the site by hour and season.** Use the site's orientation, sun path and clouds to move shadows correctly. Match evening tower lighting, queue fixtures and window reflections to dated night footage.
100. **Make the midway live beyond the queue.** Add passing guests, people stopping to watch a launch, moving trains where visible and visitors leaving the ride. Coordinate activity with time of day and sound.

### 11. Make it sound and feel right

101. **Build a reference sound library.** Use authorized recordings or original recreations of each tower from the booth, platform, queue and midway. Isolate the distinctive onset, pitch and decay of each event.
102. **Give Space Shot its own acoustic sequence.** Match the timing of the audible fill, release transient, rising carriage, air exhaust, reversals and docking against synchronized footage.
103. **Give Turbo Drop a different sequence.** Match the climb, change in sound at the summit, release, falling carriage and rebound. Preserve quiet gaps where they occur.
104. **Locate each sound in 3D.** Position motors, valves, gates, alarms, riders and the neighboring tower independently. Move carriage sounds with height and speed. Add distance delay, directional filtering and reflections from nearby structures.
105. **Distinguish booth from platform acoustics.** Let glazing and openings affect outside sounds. Keep nearby switches, phone, alarm and desk vibration local. Match canopy reflections and the quieter open air at height.
106. **Make close-up sounds responsive.** Ratchet clicks should follow actual detents. Vary buckle, hinge, magnet, footstep, cover and pushbutton sounds by movement and surface. Keep empty test cycles free of onboard screams.
107. **Make rider reactions individual.** Include nervous conversation, anticipation, irregular screams, laughter, quiet riders and reactions to delays. Place any verified public announcements at the correct speakers.
108. **Let the player ride in all 12 seats.** Use the selected seat's orientation, eye height and neighboring riders. Include the visible harness, hands and legs, with the correct view of the adjacent tower and park.
109. **Tie body motion to force.** Let head, torso and legs respond with different inertia, restraint contact and settling. Derive vibration from motion and track features. Provide a stable camera and reduced-motion option.
110. **Offer a full first-person shift.** Make it possible to work from the actual controls, sightlines, crew signals and sound alone. Keep hints, maps, external cameras, assisted movement, subtitles, keyboard controls and enlarged instruments independently selectable.

## How I would judge the result

- **Continuity.** Run both actual game roles on each tower for an hour with the opposite tower staffed by AI. Confirm continued dispatches, valid unloads and recovery after a hold. Repeat with accelerated faults and record the random seed.
- **Motion.** Overlay simulated and filmed carriage positions from matched viewpoints. Compare peak and trough heights, timing, approach speed and docking across multiple cycles. Set tolerances from the measurement uncertainty.
- **Consistency.** Replay a normal cycle and forced faults. Compare physical animation, sounds, gauges, lamps, PLC pages, log entries and crew actions at the same simulation time.
- **Recognition.** Compare side-by-side views from the booth, both gates, the entrance, the midway and each seat face. Ask people familiar with the ride which cues feel wrong before showing them the checklist.
- **Playability.** Check mouse, touch and keyboard at several frame rates. Preserve offline play and the current single-file build. Keep optional assistance available without revealing hidden state during an immersive shift.

## Best references to obtain next

1. Uncut full-cycle footage of each side with a fixed camera, visible platform and original audio.
2. Dated, permitted views of the Dominator booth and attendant stations, especially readable labels and the view through the glass.
3. A continuous public-view loading and unloading sequence showing staff positions, restraints, gates and all-clear.
4. Dated station, queue and skyline photos from multiple directions, including evening lighting.

Existing leads from the repository include the [park ride page](https://www.sixflags.com/dorneypark/attractions/dominator), [Canobie Coaster footage](https://www.youtube.com/watch?v=V89_vTTRKnI&t=114s), [William Brach's gallery](https://brachphotography.com/parks/dorneypark/dominator/), [S&S service bulletin](https://adips.co.uk/technical-bulletins-library-dir/449-SS-Worldwide-restraint-upgrade.pdf) and [Maliboomer panel reference](https://themeparkreview.com/forum/topic/36235-the-control-panel-enthusiast-thread/). These are leads already documented by the project. Their contents were not independently rechecked for this review.
