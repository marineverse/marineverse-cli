# Correcting the Globe map

For sailors who may edit the map: seamarks, ports, marinas and anchorages, open water where our map wrongly has land, and land where it wrongly has water. It needs normal `marineverse login`; run it again if an older session needs updated permissions. Without a permission `status` says how to ask for one.

```sh
marineverse globe map editor status --json
marineverse globe map editor export --near 50.80,-0.82 --range 2 --out chichester.geojson
marineverse globe map editor find-water --near 50.80,-0.82 --range 2 --simplify 3 --out water.geojson
marineverse globe map editor preview changes.geojson --json
marineverse globe map editor apply changes.geojson --reason "2026 harbour guide, page 12"
marineverse globe map editor submit changes.geojson --reason "I berth here"
marineverse globe map editor edits list
marineverse globe map editor edits show EDIT --json
```

## Workflow

1. `status`: what the sailor may edit, where, the limits and the mark types.
2. `export` what is on the map now. `--near` is latitude,longitude in signed degrees; `--range` is in km, at most 12.5. `--only marks,ports` leaves the land out. Output files are never overwritten. At most 10 exports a minute.
3. Put only what should change in a new file.
4. `preview` until it exits with 0. Each problem names its place in the file (`features[N]`, counted from 0).
5. Show the sailor the changes and warnings. Run `apply` or `submit` only after they agree to exactly these changes; an edited file needs a new preview and a new yes.
6. `apply` changes the map; `submit` sends the file to an admin. When `apply` says the sailor can't apply it, ask before using `submit`.
7. Edits are carried out in the background. `edits show` tells how it went; don't poll in a loop. Others can see a change after 12–24 hours.

`edits withdraw EDIT` takes back an edit in review and `edits undo EDIT` reverses an applied one, only when the sailor asks. After `NO_ANSWER`, run exactly the same command again: it finds out whether the edit arrived before sending anything.

Always give the sailor's real source as `--reason`, and ask for it when you don't have one. Never copy positions or outlines from Google Maps or paid charts, and never invent them.

## The file

One GeoJSON FeatureCollection, coordinates as `[longitude, latitude]`. `properties.layer` says what each feature is:

- `mark` or `port`: a Point. Keep the `id` and `version` from the export to change one; fields and positions left out stay as they are, and `""` clears a text. Leave `id` out to add one, with a position and `type`, and for ports a `name`. `"remove": true` removes a mark; ports can't be removed. Leaving a feature out changes nothing.
- `open-water`: a Polygon to turn into water, with `"origin": "drawn"`, `"found"` or `"file"`. Close every outline and don't let it cross itself. It must overlap water that is already there, or boats can't sail in: check "Connected to the sea".
- `new-land`: a Polygon to turn into land, otherwise like `open-water`. What is land already stays as it is, so let it overlap the coast. Refused while boats are there. One file has either `open-water` or `new-land`, not both.
- `land`: what is land now. For reference; it is never sent.

```json
{"type":"FeatureCollection","features":[
{"type":"Feature","id":"UUID","properties":{"layer":"mark","version":"FROM_EXPORT","name":"Birdham"}},
{"type":"Feature","properties":{"layer":"port","name":"Chichester Marina","type":"port","rank":11},"geometry":{"type":"Point","coordinates":[-0.8195,50.8035]}}
]}
```

Mark `category` is north, east, south or west for cardinal marks, port or starboard for lateral marks. Don't derive a colour from the side: it differs by region. `lights` is always the complete list, every light with all its fields; left out it stays as it is, and `[]` means no light. Keep a light's `number`, and give a new light none. Fields: `colour`, `character` (F, Fl, LFl, Iso, Oc, Q, VQ ...), `group`, `period` (s), `height` (m), `range` (nm). A sector light has one entry per sector with `sector_start` and `sector_end`: bearings from the boat to the light, clockwise.

Port `type` is port, marina or anchorage: sailors can teleport to a port, but only sail to a marina or an anchorage. `rank` is how far out it shows: 3 world, 5 country, 7 region, 9 coast, 11 local.

## Finding water

`find-water` saves all water areas OpenStreetMap has around a place, also those that are water on our map already. Keep only the ones to open. It can take a minute and is a free, shared service: one search at a time, and when it is busy wait a few minutes. `--simplify 3` makes fewer points, moving outlines by at most 3 m. Name OpenStreetMap as the source.
