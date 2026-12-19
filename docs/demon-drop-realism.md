# Demon Drop realism priorities

[Play the simulator](https://flyingmaxt.github.io/dominator/dist/DemonDrop.html) · [Current evidence and assumptions](../REALISM.md#demon-drop-what-is-sourced-and-what-is-assumed)

![Demon Drop operator desk in the simulator](demon-drop-panel.png)

This is the original list. See the [accuracy review and implementation status](demon-drop-audit.md) for the current build, replay numbers and remaining gaps. The six cars, three loading positions, two attendants, overrun, tyre reversal and quarter-turn tilt are already in the game. The best next step is to measure how all of them move through a busy shift. The operating program, staff procedures and equipment variants remain unverified.

## 1. Measure a complete six-car circuit

1. Time several continuous cycles from a fixed camera. Record car numbers and timestamp station departure, lift pickup, crest, outward transfer, release, pullout, braking, reversal, tilt and return. Keep the observed ranges and the video frame rate.
2. Use a side view to fit the rail centerline, transition curve and grade. Check the pivot and end-tyre spacing against the car wheelbase. Use a second angle to catch perspective errors.
3. Fit lift acceleration, cruise, slowdown, cradle return and time between lifts independently. Check whether the current two-to-five-second hang varies with traffic or repeats a fixed timer.
4. Reconcile the published 55 mph with the roughly 52 mph the modeled height permits. Check release velocity, reference heights and distances before changing gravity or adding speed.
5. Record busy and quiet periods separately. Compare the distributions of queue time, full-car dispatch intervals, empty seats and time spent waiting at each block. Keep a repeatable replay for each case.

## 2. Make each mechanism explain the car's motion

6. Show the cradle physically engaging the cabin, taking its weight, traveling and disengaging. Synchronize the moving guides, lift drive, counterweights and cables with the measured mechanism.
7. Animate the upper transfer and release hardware. Let a visible latch take the load and release it, with a small suspension response at the transition.
8. Set cabin position and pitch from the actual front and rear wheel contacts. Check roller clearance and wheel rotation over every rail joint, especially the curve and tilt-frame gap.
9. Model rolling resistance, drag, rider mass and wheel compliance. Use these to vary the coast and braking distances within observed limits.
10. Fit brake force by fin engagement and speed. Have a short stop follow from the car losing speed before tyre pickup. Keep scripted fault injection for tests.
11. Give every tyre bank a speed, contact patch and slip. Animate compression and direction change through the overrun, short settle and reverse onto the tilt frame.
12. Tie tilt motion to cylinder stroke, end damping, alignment and landing clearance. Wait for the empty frame to return and prove home. Test with a queue on the lower track.
13. Add small, measurable jolts at drive handoffs, brake engagement and return stops. Keep head motion independent of the car and offer a reduced-motion setting.

## 3. Put the operator in the real decision loop

14. Compare dispatch permissives, light patterns and maintained switches with authorized footage. Verify what AUTO and MANUAL actually allow before adding manual movements.
15. Separate physical contacts, command requests, drive outputs and confirmations. Give sensors travel time, debounce and disagreements, including a gate approaching its stop or a tyre running without a car moving.
16. Keep station positions 3–2–1 distinct from the six vehicle IDs in histories and maintenance reports. Trace a recurrent seat fault on the same vehicle after it changes bays.
17. Check the response to ride stop, station stop, power loss and each emergency stop in every block. Test coasting, held movements, restart order and interrupted transfers with multiple occupied cars.
18. Model an enable being released between dispatches, a late stop signal and a crew member leaving the pen. Ensure that stale clear signals lapse after a guest or gate moves.
19. Reconstruct the remaining PanelView pages from actual images if available. Verify alarm wording, colors, navigation, time format, login states and the purpose of PANELVIEW ENABLE. Keep inferred guest behavior off the PLC.
20. Give the alarm history individual occurrence, acknowledgement and clearance times. Identify which contact changed first during a chain of events.
21. Match desk dimensions, switch key positions, push travel, guard ports, lamp cadence, lens wear and night brightness to close-ups. Preserve the photographed 17-control layout.
22. Match booth eye height and sightlines through the plexiglass. Check that both attendants and the last car are visible from the seated position. Add camera feeds only if their placement and use can be verified.

## 4. Make each load different

23. Route parties through the actual gates with walking clearance. Let groups hesitate, split, wait for companions, change seats or leave a vacancy. Keep the unloading path clear before boarding.
24. Animate stepping onto the grated floor, turning, sitting, reaching for the restraint, pulling down, leaning back and standing. Anchor feet to the floor and hands to moving grips.
25. Fit restraint travel to each seated body. Separate a bar left a click short, an obstructed bar, a genuine fit problem and an electrical switch fault. Allow a respectful unload or reseat when a safe fit is unavailable.
26. Give attendants a visible push-and-pull check per seat, including empty seats. Preserve the difference between a closed switch and a human check.
27. Vary loose-article handling. Show a phone coming back out, glasses being secured, a bag put in a bin or a rider declining to cooperate. Track each item to its owner through unloading.
28. Move height screening ahead of seating. Include parties asking for a second measurement, an anxious rider changing their mind, a slower transfer and a guest who needs help exiting.
29. Give each attendant their own reaction time, line of sight and signal duration. Model a blocked view or a request to repeat a signal. Make the two sides coordinate before clearing a batch.
30. Drive posture, hair, hands, loose clothing and facial reactions from acceleration, anticipation and recovery. Respect the harness, side windows and neighboring riders during free fall and pullout.

## 5. Make downtime and the park day matter

31. Track wear by vehicle, seat, tyre bank and station gate. Vary fault likelihood by cycles, environment and maintenance history. Keep random scenarios reproducible.
32. Add distinct simulated failures for a drifting seat switch, failed gate confirmation, lift pickup timeout, tyre slip, brake-run short stop, tilt misalignment and intermittent home contact. Each should leave different observable evidence.
33. Expand maintenance beyond the current timed call. Give technicians a travel path, fault history, inspection choices, parts availability, a simulated repair and an empty verification run. Keep these fictional until verified.
34. Give extended holds consequences for the people aboard. Model communication, guest comfort, supervisor response, queue decisions and a simulated evacuation outcome.
35. Track opening test coverage by physical car and seat. Model crew handoffs, ongoing restrictions, delayed opening and a closing sweep for remaining riders and property.
36. Separate local wind at the crown from park-wide lightning decisions. Add gusts, rain, wet surfaces, visibility and realistic reopening delays. Validate the effect on throughput and queue abandonment.

## 6. Finish the physical setting and sound

37. Match each numbered cabin to period-correct photos of Dorney Park. Refine the stainless seams, wrapped side panels, window gaskets, roller hubs, floor grating, seat padding and restraint pivots.
38. Reconstruct the full tower silhouette from multiple views. Check stair flights, platforms, cross-bracing, crown, access doors, catwalks, wiring and the runout support bays.
39. Survey the station and neighboring midway. Match the booth, bins, gate hinges, queue turns, fences, trees, sightlines to nearby rides and approach to the entrance.
40. Use location-specific wear. Polish frequently touched metal, mark wheel contact paths, add water streaks under joints and vary paint fading by exposure.
41. Separate the sounds of the hoist, rollers, latch, brake fins, tyres, cylinders, ratchets and station gates. Tie the timing to contact events and pitch to actual speed.
42. Place sound sources on the moving car and fixed machinery. Add distance, Doppler shift, booth muffling, canopy reflections, wind at height and individual rider reactions.
43. Match time-of-day lighting, reflections and shadows inside the booth and cabin. Preserve label contrast and control readability at dusk and on smaller screens.

## How to verify a change

Save a reference frame or measurement, mark estimates explicitly, then compare the same car and camera before and after. Replay a full morning, a full queue, a partial group at close, simultaneous faults and a stopped transfer. Check all six cars for overlap, contact drift, missing riders and unresolved holds. Run the same cases at different frame rates and simulation speeds. Use the operator, both platform sightlines and the rider camera to catch different errors.
