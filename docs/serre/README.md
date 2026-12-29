# Serre Chevalier sector guide

The resort is one east/north world. Pick **Explore** and a start. Carve at junctions. **L** opens the resort map, **E** or the boarding button takes a nearby lift in one tick, **R** returns to the last start. **V** opens the [mountain panorama](skyline.md). On Fangeas, **E** also stops for [lunch at L’Échaillon](lunch.md). Use ↓ to brake or hold ↑ to leave a loading area. Skis and snowboard use the shared snow engine’s 120 Hz physics.

In any run, press **C** while riding or pause with **P** or **Esc** and choose **Camera**. **Follow** starts just behind the rider. **Wide** pulls back for a broader view of the piste. **First person** looks down the line of travel. This browser remembers your choice. Lunch, the panorama and Photo mode use their own views and restore yours when you return.

## Piste traffic

Explore shares the snow with skiers and snowboarders in all four sectors. Watch for friends waiting at the edge, classes in bright bibs and faster riders passing on open stretches. Freeride, Race and Freestyle stay clear. Visitors never change your physics, route, piste label, scores or lift prompts.

From the **Clot Gauthier** chair in Villeneuve, turn left onto the red run. Keep right where the two red branches split. Around 2,280 m, look for a skier in a navy jacket, teal trousers and a cream helmet. She matches your speed up to 72 km/h. Ease off the tuck to stay behind her. She [loses both skis](../../src/serre/sectors/villeneuve/clot-gauthier.js) in a cloud of powder near 2,175 m, about 100 m before the branches meet. Take another lap or press **R** to see it again.

The [traffic schedules](../../src/serre/traffic.js) follow named ski edges and short learning slopes. Use the same graph and terrain when adding a piste. For a practice slope that continues beyond a surface lift’s first exit edge, add its continuation in `traffic.continuation`. Keep transfer lanes and boarding pens clear.

The simulator’s crowd renderer picks up to 15 nearby riders in HDR and nine in Basic. Press **Backquote** while riding to toggle the frame rate display. The closest moving riders leave tracks and spray. Solo rides get a fresh seed when the scene loads. Multiplayer uses the shared simulation tick and a common seed. Each browser handles visibility and passing locally, so the room sends no extra rider data.

## Ski passport and photos

Pick **Passport** on the start map or press **B** in Explore. Filter the collection to see earned or missing badges. The Secrets page tracks 25 stars per sector and offers a clue for each hidden place. Ski through gold stars, jump through blue ones and look for the four special visitors in the crowd. Try Eftanis from the Serre Chevalier cable car for your first star. When approaching a blue star, line up with it and tap **Space** at **Jump now!** The countdown adjusts to your speed.

- Under **Missing**, use the link on any badge to see what’s left or get a hint. **Four postcards → See missing sectors** suggests a photo spot in each sector you still need. Both selfies and scenery count, even across outings.
- **Double take** needs two photos. Keep each fallen skier in frame from within 35 m. On **Clot Gauthier**, take the shot as she falls or while she’s sitting in the snow. In **Chantemerle**, look for crossed skis between **Grand Alpe** and **Grand Serre** at 2,213 m. You can take the photos on different days.
- **Shooting stars** lists the blue stars you still need by piste, side facing downhill and approximate altitude. **Stargazer** lets you choose any 25 stars. **Constellation** requires all 100.
- **Trail master** requires 100 continuous metres on each of the 82 official pistes. The same stretch on a black piste counts towards **Black diamond**. Both badges and **Lift collector** list what's left in each sector across all your outings.
- **Double threat** tracks 5 km each on skis and snowboard. Existing stamps count automatically. Each distance carries over between outings. A completed ride shows **Done**.
- **Grand tour** counts 30 continuous metres on a piste in each sector. **See missing sectors** shows the current attempt. Lifts and hikes keep the tour alive. Teleporting, rejoining the tracks or pressing **R** starts a new attempt.
- **Last lift home** starts when you board Forêt. Catch the Serre Chevalier cable car within four minutes of riding time.
- **Aravet ace** requires all twelve gates and the finish in one descent. Press **L**, select **Teleport → Pistes** and search for **Stade Aravet** to practise. Control your speed before each turn and carve through the seven-metre openings. Watch the count beside your altitude for missed gates. Your best finish stays in the passport.
- **F** opens **Photo mode**. Drag or use the arrows to compose a shot. Pinch, scroll or press **+** and **−** to zoom. **X** flips between selfie and scenery. **R** resets the camera and **Space** saves the photo. **F** from the summit panorama keeps the view you chose. Press **F** again or **Esc** to return to the snow. Solo play pauses for the shot. In multiplayer the other rider can keep going.

Progress carries across sessions on the same site, device and browser profile. Badge progress and discovery IDs use `localStorage` under `serre-che.passport.v1`. Up to 24 JPEGs and their thumbnails live in the `serre-che.album` IndexedDB database. A full album still lets you download a new shot. Delete a photo to free a slot. Clearing site data removes both collections. Keep favourites by downloading them first.

[Discovery locations](../../src/serre/adventure/trail.js) use a stable ski edge, metres along the edge and a signed lateral offset. Positive means skier’s right. Keep one star per edge and preserve its ID across geometry changes. Run `node tools/serre/starts.js` after moving a star or hidden place to refresh the [Passport clues](../../src/serre/adventure/hints.json). The simulator tracks [Passport goals](../../src/serre/adventure/badges.js) for the local rider independently of scoring and network replay. Costumes use existing crowd slots. Six reusable meshes cover nearby stars. Hidden places stream with the regular scenery.

## Resort map

Click anywhere on the upper-left button or press **L**. Use **+**, **−**, the wheel or a two-finger pinch to zoom. Drag to pan. Press **0** or the fit button for the whole valley.

The map opens in **Route**. Dots mark lift bases or piste starts. Choose one on the map or in the list. The upper-left button keeps your destination in gold. Follow its turns and the white line on the minimap. The lower display identifies the piste under your skis.

Switch to **Teleport** to move immediately. Lift dots now mark the upper exits. A piste search result starts you at the head of the run. To join farther down, zoom in and select a point on the coloured line. The game places you on the nearest marked centre line, facing along the run. A **+** inside a dot opens a choice of departures at the same spot. Select **L’Échaillon** to arrive within reach of the lunch prompt.

Teleporting keeps your rider, weather, elapsed time and ski day totals. It sets a new **R** recovery point. Only your rider moves in multiplayer. Each client builds the same list of valid destinations in survey order, including points spaced eight metres apart along named runs. The input carries a single index. Boarding and recovery remain separate actions.

## Vallon des Corneilles

Search for **Corneilles** on the Explore start map or under **L → Teleport → Lift tops**. Choose **Cucumelle** or **Vallons**. At the shared pass, look for skiers carrying their skis and snowboarders with boards under their arms. Press **V** in clear daylight to see them follow the bootprints up the ridge. Press **V** again to return.

Press **E** or tap **Hike to La Cucumelle** to skip the climb and start skiing from the summit. To stay on the marked pistes, just ski on.

Earn the **Vallon des Corneilles** Passport badge when you reach blue **Rochamout** after the hike. Rejoining the powder tracks keeps you eligible. A map jump to Rochamout skips the descent and earns no badge.

Follow the pair of tracks in the powder or use the gold dashes on the minimap. You can take your own line. If you drift wide, an arrow points back to the tracks. The guide gives you more room in the upper bowl and narrows in the larches. If you miss a turn, **E · Rejoin tracks** puts you 40 m uphill of the nearest point on the route. **R** returns to your latest departure, including a rejoin.

The descent to the **Bachas** chair covers about 4.26 km and drops 1,226 m in the game. The piste display stays **Off piste** until you reach a marked run. On blue **Rochamout**, the white line takes over. Climbing and rejoining add no distance, descent, piste stamps or lift rides.

The [game route](../../src/serre/corneilles.js) follows the shape of the terrain, with the summit and return inspired by [Alpes Aventure](https://alpes-aventure.com/Ski-Freerando-Grand-Brianconnais-4-au-7-mars-2024.html) and [Sportihome](https://magazine.sportihome.com/ski-freeride/). Use it only in the game. It stays outside the official piste inventory.

## Side hits

Start **Explore** on skis at **Orée du Bois** in Chantemerle. At about 45 km/h, hold **←** for half a second. Follow the ski tracks past the red poles on the left of Draye. As the tracks curl back, hold **→** to cross the powder bump about 105 m below the lift. The crest gives you a short hop without pressing **Space**. Land between the poles to score it. Press **R** to try again.

Each sector has four spots, two on each side. **Passport → Side hits → See remaining side hits** gives you the piste, side facing downhill and approximate altitude. At 32 km/h or more, a turn across the bank can lift you off the snow. A sharper turn gives more air. Stay in the middle to pass by. Land all 16 over as many outings as you like to earn the badge.

## Jumping a piste crossing

In Villeneuve, press **L → Teleport → Pistes** and search for **Casse du Bœuf**. Zoom in on the lower black run beside the chairlift. Click the line about 120 m uphill of the last blue Marteau crossing, near 1,570 m elevation. Glide straight through. Press **R** to try again.

At **45 km/h** or faster, crossing the downhill edge gives you air automatically, even in a tuck or a turn. Tap **Space** or release a held tuck just before the lip for extra height. To stay on the snow, slow down before the crossing or follow Marteau across the hillside.

The simulator’s crossing profile uses the local slope, width and angle of both pistes. It models packed snow on top of the elevation survey. The skier, other riders and visible terrain all use that surface. The shared section farther up Marteau stays smooth.

| Sector | Ride down | Cross at approximately |
| --- | --- | --- |
| Briançon | Grande Gargouille | Couloirs at 2,210 m |
| Chantemerle | Draye | Trois Croix at 2,190 m |
| Chantemerle | Pylônes | Trois Croix at 2,160 m, Lièvre Blanc at 1,930 m and Chêne at 1,880 m |
| Chantemerle | Éduits | Celvan at 1,820 m |
| Chantemerle | Luc Alphand | Briance at 1,700 m, 1,530 m and 1,370 m |
| Villeneuve | Bez | Route Fréjus at 1,670 m |
| Villeneuve | Casse du Bœuf | Marteau at 1,520 m |
| Monêtier | Aya | Traverse Mioumiou at 1,790 m |
| Monêtier | Corvaria | Route des Espagnols at 1,570 m |

## Tracking a ski day

Pause to see time, distance, descent, unique pistes and total lift rides. Open **L** and switch on **Unvisited** to find fresh lines. The map counts distinct destinations in the current outing. Riding 100 continuous metres on a named piste marks it visited. Only boarding marks a lift. Taking it again adds a ride. Recovery, lunch and lift transfers add no distance or descent. Each new start begins a new log. The log stays in memory on this device.

## Shared loop

From Serre Chevalier, follow Eftanis and Draye. Take the left fork to blue Forêt, then Marteau, bearing left again at Mélèzes. Turn right across the forecourt to the Forêt chair. From its exit, follow Eftanis back onto Draye. Take the middle arm at the first fork and keep right on red Draye at the Pylônes split. The short Vallons and Lièvre Blanc links lead to the Serre Chevalier cable car at Ratier. The cable returns to the first start. The two approaches, lift placements and junctions in [foundation.json](../../public/serre/foundation.json) belong to integration. Keep them intact.

## Crossing all four sectors

Start at **Prorel 1**. Open **L**, select **Bachas** and follow the directions to Monêtier. Take **Prorel 2**, **Rocher Blanc**, **Combes**, **Vallons** and **Bachas**. At the top of Rocher Blanc turn left through the fork onto Myrtilles. At the top of Combes make a sharp left onto Eftanis. At the Vallons exit, head toward Eychauda for Monêtier.

At Bachas select **Prorel 1** for the return. Take **Eychauda** on the Monêtier side, **Cucumelle**, **Côte Chevalier**, **Prorel** and **Prorel 1**. After Prorel turn onto Chauvet toward Briançon. Each selection stays pinned across the intermediate lifts. This circuit covers about 24 km on snow.

## Ownership

Each sector has four private directories. For example, Briançon owns only `public/serre/sectors/briancon/`, `src/serre/sectors/briancon/`, `tests/serre/briancon/` and `docs/serre/briancon/`. Substitute one exact slug from the table. Use `network.json` for the ski graph, `scenery.json` for place content, [decor.js](scenery.md) for site models, `*.test.js` for local checks and a short README for decisions. Write complete JSON files atomically. All other paths, including the shared catalog, graph, terrain, tests, entry points and shared controls, belong to integration.

| Slug | Bulletin pistes | Lifts in game | Shared boundaries |
| --- | ---: | ---: | --- |
| briancon | 13 | 9 | `hub/prorel` with Chantemerle |
| chantemerle | 22 | 16 | `hub/prorel`, summit, Draye and Ratier |
| villeneuve | 30 | 21 | Forêt, Aravet, `hub/cucumelle` with Monêtier |
| monetier | 17 | 12 | `hub/cucumelle` with Villeneuve |

`hub/prorel` at [1927, −791] links the Rocher Blanc and Prorel unloading areas. `hub/cucumelle` at [−3154, 2368] links the Vallons and Cucumelle exits. Each side needs a route **to and from** its crossing. `hub/chene-aravet` at [1355.6, 1863.5] joins the bottom of Chêne to Route Aravet. `hub/fangeas` at [−19.2, 331.6] connects the western Eftanis arm to Fangeas and Côte Chevalier. The central spine uses `hub/summit`, `hub/grand-serre`, `hub/eftanis`, `hub/foret-top`, `hub/draye`, `hub/genepi`, `hub/fork`, `hub/foret-link`, `hub/alpage`, `hub/marteau`, `hub/stade`, `hub/melezes`, `hub/aravet`, `hub/foret-base`, `hub/lievre`, `hub/oree`, `hub/pylones`, `hub/draye-trois-haut`, `hub/draye-trois-bas`, `hub/pylones-trois-haut`, `hub/pylones-trois-bas`, `hub/vallons`, `hub/champcella-top`, `hub/champcella`, `hub/pylones-low`, `hub/chene`, `hub/ratier`, `hub/briance` and `hub/cable`. Read their positions from the foundation. Add branches to those nodes. Never duplicate a shared edge or the two core lifts.

The race courses join the shared routes at `hub/draye-trois-bas` and `hub/draye-runout` (Michel Canac), and at `hub/stade` and `hub/aravet-runout` (Aravet). The default directions stay on Draye and Marteau. Search for a stadium to reach its start.

## Data

[Catalog](../../public/serre/catalog.json) IDs are stable and scoped by sector. Piste and lift IDs live in separate namespaces. A single named piste may have several sections. The [survey](../../public/serre/survey.json) contains ODbL line, area and lift records keyed by source prefix with the full source ID and OSM way numbers retained. Use mapped positions, polylines, the [operator map](https://www.serre-chevalier.com/fr/domaine-skiable/plan-pistes-interactif) and terrain together. The schematic map is for reference only.

All coordinates are metres east and north from [6.55° E, 44.911° N], WGS84 azimuthal equidistant. World coordinates are [east, elevation, −north]. Use the exact same `terrain.sample(e, n)` from `tests/serre/data.js` as the game. The inner 4 m lattice covers [−6144, −3072] to [8192, 8192]. No sector offsets, private height grids or alternate rounding.

The following extract illustrates the actual foundation schema.

```json
{
  "nodes": {
    "hub/foret-top": [61, 310],
    "hub/draye": ["d31074c", 7]
  },
  "edges": [
    {"id":"hub/return","from":"hub/foret-top","to":"hub/draye","piste":"chantemerle/eftanis","width":26,"path":[["b805cde",3,10]]}
  ],
  "lifts": [
    {"id":"villeneuve/foret","from":"hub/foret-base","to":"hub/foret-top","exit":"hub/return"}
  ]
}
```

- Define nodes and edges with `sector/local-slug` IDs. Reuse hub nodes by reference. A node is a coordinate pair or [survey line key, vertex index]. An edge joins two nodes in the direction of skiing. Its endpoints are included automatically.
- Use `path` for intermediate pairs, single survey vertices or [survey line key, first index, last index] slices. Indices start at zero and both ends are included. Reverse a slice with descending indices. Use full groomed width in metres from 4 to 120. Keep crossings explicit by splitting lines at genuine junctions.
- [Side hits](../../src/serre/side-hits.js) use the piste ID for Passport progress. Each spot specifies a ski edge, metres along it, side facing downhill and elevation rounded to 10 m. Place the bank between marker poles with space for a 50 m approach and a clear landing. Terrain and ski contact use the same surface.
- Use the catalog piste ID, or `null` for a short unmarked connector. Only named ski edges can supply the current piste label and grade. Avoid renaming spurs, abandoned runs or lift lines as pistes.
- A lift uses a catalog lift ID. Place the boarding node within 26 m of the surveyed lower end and a safe exit within 48 m of the upper end. Keep the rider clear of structures. The exit edge must start at the upper node and point toward a skiable approach. Ensure downhill access to boarding and a way out after every lift. Document approximate reconstruction and flat links.
- Scenery uses `{"landmarks":[{"name":"Example","type":"hut","at":[40,80]}],"villages":[[200,500,90]]}`. Types are hut, summit, village and picnic. Village triples are east, north and radius in metres. Keep structures clear of skiing and boarding areas.

## Commands

`npm ci` installs the pinned versions of [Snow Sim](https://github.com/nbonamy/3d-snow-sim), the renderer and the snow engine. A standalone checkout is enough to build and play.

```sh
npm ci
npm run dev
npm run validate -- briancon --full
node --test tests/serre/briancon/*.test.js
node --test tests/serre/traffic.test.js tests/serre/crowd.test.js
npm run validate
npm run validate -- --full
npm test
npm run build -- --base=./
node tests/webgpu.js
node tests/webgpu.js --webkit
node tests/audio.js
node tests/audio.js --webkit --basic
npm run preview
npm run smoke
npm run adventures:test
npm run adventures:test -- --basic
npm run adventures:test -- --webkit
node tests/album.js
node tests/double-take.js
node tests/double-take.js --webkit --basic --board
node tests/treasures.js
node tests/corneilles.js
node tests/corneilles.js --webkit --basic --touch
node tests/side-hits.js
node tests/side-hits.js --basic --board
node tests/crossings.js
node tests/crossings.js --basic --board
node tests/crossings.js --basic --all
npm run map:test
npm run map:test -- --webkit --basic
node tests/tour.js alphand
npm run loop
npm run loop -- --basic
npm run loop -- --pelat
npm run loop -- --repeat=3
npm run loop -- --basic --snow --repeat=2
npm run endurance
npm run day -- --traverse
npm run day
node tests/serre/skyline.test.js --full
node tests/lookout.js
node tests/lunch.js
npm run multiplayer:test
npm run arcade:test
```

Use [development](http://127.0.0.1:5198/) or [preview](http://127.0.0.1:4198/). Use `?webgl2` to compare HDR on WebGL 2 and `?basic` to try Basic mode. Browser checks use Playwright Chromium by default. Run `npx playwright install chromium webkit` once if needed. The map check holds presses through live text changes, zooms and drags to a lift, pins directions, teleports across sectors, recovers on a piste and stops for lunch. The smoke check covers every starting point, responsive layouts, off-piste recovery, keyboard and touch controls including pinch, camera selection and persistence, weather and a freestyle landing. The Luc Alphand tour check exercises the classic descent.

The WebGPU checks require a WebGPU-capable browser. They verify native HDR, steering and Photo mode after losing the device, a return to WebGPU on the next course and automatic fallback when WebGPU is unavailable.

Use `npm run smoke -- --local-engine` to test the resolution controls against a sibling `../3d` checkout without changing the installed engine. Pause to choose **Auto**, **100%**, **85%**, **70%** or **50%**. The engine remembers the choice on this browser. Percentages scale the 3D scene relative to the device’s maximum render size. The HUD stays sharp.

Run the audio checks after building. They verify audible output through turns on Rouge Yret with skis and a snowboard. They also check that the mute key, sound button, Passport and pause menu silence and restore the game. The snow engine tests the mix and stereo panning.

The treasure check uses map clicks to start uphill from each discovery. It steers and brakes with the arrow keys, taps **Space** 200 ms after each jump cue and checks all 100 stars, four hidden places and their badges after a reload. Add `--board` to snowboard and `--basic` for the fallback renderer.

The Double take check follows the skier down Clot Gauthier and photographs both scenes in separate outings. It checks that an early shot and a shot facing away leave the badge unchanged, then verifies the missing location, notification and saved badge.

The Corneilles check hikes from the pass, misses the first turn and rejoins. It then starts again and skis all the way to Bachas, checking the switch to blue Rochamout before boarding. Add `?corneilles` to the [preview](http://127.0.0.1:4198/?corneilles) to preselect the Cucumelle chair.

The side hit check selects a point uphill of each bank on the map, carves through powder with the arrow keys and verifies the automatic jump, landing, progress notification and saved badge after reload.

The crossing check selects both sides of the Pylônes and Casse du Bœuf crossings on the map. It measures airtime and clearance, then repeats Casse du Bœuf with different key presses. It checks the piste label, difficulty and rider orientation through touchdown. Holding **↑** on skis or **W** on a snowboard just before landing must keep the rider tucked through contact. Releasing the key must leave the rider on the snow. Add `--all` to ride both pistes at every shaped crossing using the arrow keys.

The loop runs in a separate build on an ephemeral loopback port with read-only pose observation. Playwright steers, brakes and boards with real controls. It checks both branches, travel continuity, HUD text, grade, correct station, exit and return. Screenshots go to `.check/loop/` or `.check/loop-basic/`.

The repeated loop checks Chromium’s retained JavaScript heap and backing storage at the same summit after each lap. It does not measure video memory. `--snow` switches weather and `--basic` forces the fallback renderer.

`npm run endurance` runs the 120 Hz physics in Node without rendering. A driver steers, brakes and tucks, passes queues and takes specific lifts at their entrances. It starts one fresh day per ride at the Serre Chevalier summit and keeps the same world and rider until they return. Every half second it checks the nearby visitors for terrain contact, space around the player and the renderer’s rider limit. The check requires at least four simulated hours, every named piste on the live display, every lift, a safe landing at each exit, no recovery action, and every section observed across skis and snowboard. Repeated descents count toward the skier’s distance. The length of a day is independent of the resort’s published piste kilometres.

`npm run day` drives that full ski itinerary in Chromium on skis. Playwright advances the clock by 100 ms per frame, steers with real key events, pins each boarding area on the map and presses **E** at the station. It checks the live name and grade, grounded exits, cumulative time, renderer and retained JS memory. It also takes a photo in each sector, then reloads the game at the summit to check the four photos and passport badges. Allow tens of minutes depending on the GPU. Screenshots of every unique boarding and exit go to `.check/day/`. Use `--traverse` for the shorter two-pin circuit above, or `--basic` with either route.

[Multiplayer](multiplayer.md) lets two riders join a room with a six-character code. Records and ghost replays stay on this browser, with twenty results per mode and equipment combination. The arcade check races Luc Alphand, interrupts a save, retries, reloads and replays the saved ghost.

The optional analytics client counts one Explore outing across lifts, teleports, recoveries and reconnects. A new run or a retry counts separately. The map, passport, panorama, Photo mode and lunch suspend the local rider’s active time. Switching riding cameras leaves the clock running. The game passes only the mode and multiplayer flag to the client. Names, room codes, routes, photos and results stay out of analytics.

Vite forwards `/api/analytics.js` and `/api/analytics` to the local games server on port 8787. The game runs without that server. Browser checks intercept the client so test rides stay out of the counts.

A sector test can import `{ network, survey, terrain, catalog }` from `../data.js` and call `network(['briancon'])`. Only the chosen sector and foundation load. The isolated validator treats the shared crossings as entry and return points. Full integration starts only at the Serre Chevalier summit. Validation checks adjacency, provenance, coverage with `--full`, shared station tolerances, coordinates, approaches, climbs and reachability in both directions.

## Sources

The [operator](https://www.serre-chevalier.com/fr/domaine-skiable/infos-pratiques) lists 82 pistes and 58 lifts. The [inventory](inventory.md) accounts for all of them. The 82 bulletin pistes are in `catalog.pistes`. Additional routes labelled on the printed winter plan are in `catalog.mapPistes`. The game uses `network.pistes` for their combined labels. See the [Chantemerle guide](chantemerle/README.md) for the reconstruction of Mur Chevalier and [credits](../../public/serre/credits.html) for the downloadable data.

Use Python 3.12 with NumPy, SciPy, Pillow, pyproj, rasterio, Shapely 2 and requests. With the two source GeoJSON gzip files in `.check/tour/`, run `python tools/serre/survey.py`, `python tools/serre/valley.py` and `python tools/serre/terrain.py` from the root to rebuild the normalized survey, [valley buildings and winter surface](scenery.md#the-guisane-valley). Cache files and operator artwork stay out of Git. The resulting build contains all riding assets.

## Shared snow engine

Serre Che tracks `origin/main`. [The resort manifest](../../src/area.js) supplies the map, starting points, routes, lift types, badges and optional challenges. [The game entry](../../src/game.js) adds the sector models and starts `@nbonamy/3d-snow-sim`. [Passport backup](../../passport/main.js) opens the same collection without loading those models.

Snow Sim owns the game loop, piste and lift navigation, gates, interactions, crowd, menu, photos, records and rooms. It uses [the shared snow engine](https://github.com/nbonamy/3d-engine-snow) for physics at 120 Hz, ride controls, animation, snow rendering, camera and audio. The [3D renderer](https://github.com/nbonamy/3d) handles graphics. Keep generic unit tests in the package that implements the behaviour. Test the actual Serre Che courses, challenges, badges and browser flows here.

The ID `serre-che` keeps the Passport, album, saved settings, records, rooms and analytics in their existing namespaces. Preserve `rides` for Double threat, `aravet` for the stadium and `corneilles` for the hike. Keep historical ride stamps in backups. Only skis and snowboard count for progress.

For linked development, keep local checkouts of `../3d-snow-sim`, `../3d-engine-snow` and `../3d`. Install the simulator’s dev dependencies, then run `npm run engine:local` from the game. Restart Vite after switching. Run `npm ci` to restore all three pinned versions. Check `node -p "require.resolve('@nbonamy/3d-snow-sim/game.js')"` to see which copy is active.

Build with `npm run build -- --base=./`. Compare the `snow-engine` meta tag in `dist/index.html` across builds to verify that they use the same snow sources. After an engine update, run the [simulation and browser checks](#commands), including the loop, audio, records and multiplayer.
