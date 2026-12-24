# Building the valley

Scenery must be recognizable from the snow. Use the actual observed position, scale, shape, roofline and palette of each place. Distinguish approximate reconstruction from confirmed locations in the sector README. Link the photos, video moments and location evidence there. Only original models ship. Keep reference photos, clips, maps and personal images out of Git.

## Sector files

Keep each sector in its own files. The sector names are `briancon`, `chantemerle`, `villeneuve` and `monetier`.

- `public/serre/sectors/<sector>/scenery.json` contains the existing `villages` and `landmarks`, plus an optional `features` array. The existing network stays intact.
- `src/serre/sectors/<sector>/decor.js` exports `decorate(b, site, panel, night, ground)`. Local helpers go in the same folder.
- `tests/serre/<sector>/` and `docs/serre/<sector>/` hold sector checks and sources.
- Use `.check/<sector>/` for scratch work. Read-only IGN place-name lookups are available in `.check/skyline/toponymie-local.json` and `.check/skyline/detail_orographique-local.json`. These use our east/north metres. Place names can be tens of metres from a building or summit. Verify against imagery and the local ground.

## Placement

Each new feature is an object like `{"model":"terrace","name":"Real name","at":[123,456],"front":120}`. The example position is illustrative. Supply a local model key, a position in metres and the bearing of its front in degrees clockwise from north. Extra fields are available to the model. The name is optional. Only supply it if the renderer draws a sign. Adding `model` and `front` to an existing landmark selects the same custom rendering without duplicating it. Preserve its existing type. Otherwise the shared renderer handles the basic landmark. Limit each sector to 18 distinct printed names overall, including landmarks. Avoid geometry in the skier’s path and avoid obscuring lift exits. Keep small props close to the pistes. Space buildings to respect their footprints. Automatic town chalets clear these locations by the radius in `clearance` (default 12 m).

Reserve `"distant":true` for compact skyline geometry such as the ramparts of the Cité Vauban. This keeps the model outside the moving tile window and visible across the valley. Omit it for nearby detail.

The shared renderer creates the world group for each site, with its origin on the snow. Inside `decorate`, +x points to the right as seen facing the front of the model, +y is up, +z protrudes through the front face. A front of 180 faces south. `ground(x,z)` returns terrain height relative to the origin at local (x,z). `panel(x,y,z,width,height)` draws the site's name on a vertical sign facing local +z. It accepts a nested group. Use a ratio of about 4:1. The shared atlas supplies type and color. Omit signs on objects that do not need them.

Use the `@nbonamy/3d` model builder as in `src/tour/village.js`, with local `b.box`, `b.cyl`, `b.rod`, `b.group`, and `b.emit` for custom Three geometry. Box rotations are radians. Colors are linear RGB plus material number, typically 8 for matte surfaces, 9 for metal or glass, 23 for snow, 29 for lit windows. Use night to light a few windows. The builder is deterministic, synchronous and static. No new textures, external requests or engine changes. Limit each 192 m square to about 1,000 boxes or 30,000 vertices of custom geometry. Prefer a few detailed signature buildings and lighter details spread across the sector. Use a real builder in a sector test, check finite vertices, rendered totals, recognizable anchors and clearances. The integrated browser preview, signs, landscape, peaks, safety nets, general trees, lift system, common code, Git and publishing stay with the integration lead.

## The Guisane valley

The [building data](../../public/serre/valley.json) uses © IGN [BD TOPO](https://geoservices.ign.fr/bdtopo), December 2026, [Licence Ouverte 2.0](https://www.etalab.gouv.fr/licence-ouverte-open-licence/). Run `python tools/serre/valley.py` with the terrain dependencies and Shapely 2. The script reads six overlapping Géoplateforme WFS windows, deduplicates by source ID and retains only geometry for substantial, in-service buildings. Each row gives east, north, long-axis angle counterclockwise from east in degrees, length, width, building height and eave altitude in metres. Irregular outlines use a compact oriented rectangle. Windows, floors, materials, roof shapes and light patterns are illustrative.

The renderer reserves space for the sector buildings, pistes, boarding areas and Briançon’s hand-modelled upper town. Foundations meet the same smoothed ground as the skier. The remaining blocks form one mesh at all distances. Ten variations of the façades use the last two rows of the existing sign texture. `node --test tests/serre/valley.test.js` checks clearances, the four villages and mesh size.

[Landscape generation](../../tools/serre/landscape.py) uses the same WFS windows for surfaced roads, the Guisane, the Durance and the Grand Tabuc. Widths outside measured sections and the appearance of snow at bridge crossings are approximate. The [valley floor](../../public/serre/valley-floor.bin) is a gzip stream of occupied tiles with signed little-endian 16-bit east and north indices, then 64×64 unsigned bytes from south to north at 2 m spacing. Values below 128 encode road coverage, 128 and above encode water. Ground height and ski physics are independent of this field.

The 4,096² winter texture covers the [mountain panorama](skyline.md). Texels are 4 m across the centre. Spacing increases toward the outer ridges using the curve in the terrain header. `node --test tests/serre/landscape.test.js` verifies the inverse projection and sample positions along the river and the D1091.

## Ski school stadiums

The red training lanes are always skiable in Explore. The alternating poles and inflatable yellow finish on Michel Canac draw on the [Chantemerle ski school’s stadium photographs](https://www.ski-school-chantemerle.co.uk/competition-stadium/). [Monêtier’s competition photographs](https://www.esf-serrechevalier1500.com/competitions/) show paired fabric gates and padded finish posts. Stade Aravet uses the same giant slalom equipment as an approximation. Gate spacing and positions are illustrative and leave space at junctions. Passing the finish keeps the current session going.

Run `node --test tests/serre/stadium.test.js` to check the runouts, clearances and mesh budget. The piste roundels share a sign cell in pairs to leave room for the stadium signs and village façades.
