## Requested boat changes

Setup, login, and requests to inspect a boat do not imply permission to change it. Once the user has requested a specific change, use the same environment and verify the intended UUID in their owned/crewed boat list. Ask only if the target or change is ambiguous.

```sh
marineverse globe boats set-heading BOAT_UUID --degrees 215 --json
marineverse globe boats raise-sails BOAT_UUID --json
marineverse globe boats set-sails BOAT_UUID --main 0.75 --jib 0.5 --json
marineverse globe boats lower-sails BOAT_UUID --json
marineverse globe boats drop-anchor BOAT_UUID --rode 20 --json
marineverse globe boats set-rode BOAT_UUID --meters 10 --json
marineverse globe boats retrieve-anchor BOAT_UUID --json
marineverse globe boats start-motor BOAT_UUID --throttle 0.6 --json
marineverse globe boats set-throttle BOAT_UUID --level -0.3 --json
marineverse globe boats stop-motor BOAT_UUID --json
marineverse globe boats set-destination BOAT_UUID --latitude -33.85 --longitude 151.2 --json
marineverse globe boats set-steering BOAT_UUID --mode destination --json
marineverse globe boats clear-destination BOAT_UUID --json
marineverse globe boats log BOAT_UUID --comment "Passed the Lizard" --json
marineverse globe boats rename BOAT_UUID --name "New Boat Name" --json
```

Heading, sails, the motor, the anchor, steering and the destination require owner/skipper/admin access. Heading accepts 0–360, with 360 normalized to 0. Sail levels use 0–1, not percentages; `set-sails` preserves any omitted sail. `raise-sails` fully raises both sails and resumes sailing; with both sails lowered the boat holds its position. Never use sail, motor or anchor changes as connectivity tests. Rename requires the owner and a Sailing Pass and sends the existing rename notification. Do not use a rename as a connectivity test.

`drop-anchor` drops the anchor at the boat's position with 5 m of chain unless `--rode` (1–60 m) is given. `set-rode` lets chain out or takes it in; the boat swings around the anchor within the chain beyond the depth, and taking chain in pulls it toward the anchor. `retrieve-anchor` lifts it. A refusal names its reason: `too_far_from_shore`, `on_land`, `reef` or `shoreline_unavailable`. Depth is simulated.

Throttle runs from -1 (full astern) to 1 (full ahead), not percentages; `start-motor` keeps the current throttle unless `--throttle` is given. The electric motor runs on the battery and refuses to start when it is empty (`battery_empty`).

`set-steering --mode` sets how the boat steers while nobody sails it live: `compass` holds the heading, `wind` keeps the apparent wind angle it had when it went offline, and `destination` follows the sea route to the destination. Destination steering needs the owner's Pro membership (a refusal says `Pro membership required`) and a destination set first; it does not tack, waits while the course is within 40° of the true wind with the motor off, and switches to compass on arrival within 0.5 nm (anchoring if nobody has sent a command for 30 minutes). After any change, wind and destination steering hold the heading for 2 minutes. `set-destination` takes signed decimal degrees; never invent coordinates. `clear-destination` also switches destination steering back to compass.

`log` adds one logbook entry with the boat's readings at this moment and an optional comment (up to 1000 characters); owner/skipper/admin access. Each boat takes 24 entries in any 24 hours (100 with the owner's Pro membership); `RATE_LIMITED` means that limit is reached, so do not retry. Entries cannot be edited or deleted from the CLI. Never add entries as connectivity tests. `globe boats logbook BOAT_UUID [--page N] --json` reads entries newest first, 100 per page, with full `readings`.

Boat JSON includes `mainsail_hoist`, `jib_hoist`, `motor_on`, `motor_throttle`, `battery_energy_wh`, `battery_capacity_wh`, `is_anchored`, `anchor` (`latitude`, `longitude`, `rode_m`, `depth_m`, or `null`), `steering_mode` and `destination` (`lat`, `lng`, `name`, `remaining_nm` along the sea route, or `null`). Human boat tables support `--columns name,latitude,longitude,main,jib,anchored,rode,depth,motor,throttle,battery,steering,destination,destination-latitude,destination-longitude,destination-remaining`. If an older server rejects these fields, report that it needs the boat-control backend update; do not fall back to another API or environment.

Inspect `update_accepted`, `verified`, and `warning`. An accepted change whose readback differs is not verified: simulation, anchored-boat behavior, or another controller may adjust state. Readback does not prove a running game client executed the command.
