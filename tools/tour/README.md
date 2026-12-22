# World Tour terrain

Run `node tools/tour/corduroy.mjs` with `cwebp` installed to rebuild the groomed snow texture. Each tile covers three 5.12 m passes with 6 cm ribs, seams and older ski and snowboard tracks.

The game loads one selected route, its compressed height tiles and its distant land cover. Everything is served from the static build. Riding requires no connection to a terrain service.

Each file in [public/tour](../../public/tour) contains a local WGS84 azimuthal equidistant origin, mapped lines in east/north metres, full widths along the horizontal line and scenery parameters. The inputs come from [OpenSkiMap](https://tiles.openskimap.org/geojson/runs.geojson) runs and [lifts](https://tiles.openskimap.org/geojson/lifts.geojson). The adapted OpenStreetMap database is available under ODbL 1.0. See [map credits and elevation sources](../../public/terrain.html).

To rebuild a route, use a Python 3.12 environment with NumPy, SciPy 1.12 or later, Pillow, pyproj, rasterio and requests. Run from the repository root.

```sh
python tools/tour/bake.py alphand
npm test
npm run build -- --base=./
node tests/tour.js alphand
```

Source rasters are cached under `.check/tour/`. Near the skier, the winter surface blends the centre profile and measured crossfall with the surrounding hills. The baked station table keeps the distance along that surface and the offset of the piste from a smooth reference curve. Only the freestyle variant adds shaped kickers. Trees, lighting, ramp placements and resort structures are game scenery.

Cime Caron follows the [Val Thorens](https://www.valthorens.com/brochure/plan-des-pistes-val-thorens/) and [Les Menuires / Saint-Martin](https://lesmenuires.com/fr/plan-pistes) ski areas. The signed fork at 280 m leads left through a fictional notch under the cable car or right around the ridge on Cime. The two lines meet in Combe de Caron. The `loop` survey uses the same origin and height tiles as the shortcut. Its `split` and `merge` are surface stations along the longer line. The baker finds the matching station on the shortcut and stores only the alternate summit section.

Three downhill links replace lift connections for the game. A high traverse from Gentiane crosses La Moutière to the Val Thorens snow front. The run leaves Boulevard Cumin early to stay above La Masse and reach La Croisette via Les Bruyères. Beyond Preyerand it stays high on the valley side above Le Bettex and Praranger, rejoining the pistes at Loy.

Each `snow_roads` entry gives the start and end in horizontal metres and a minimum downhill gradient as a fraction. The baker fits a descending profile to the survey, blending it into the banks and adjoining pistes. Caron reserves 61 m beyond the arch for braking. Its `landmarks` use simplified IGN BD TOPO footprints in east, north, width, depth and height metres, followed by the angle in radians from east towards north. The three custom towers use just east, north and angle.

Matterhorn, Cime Caron and Homeward Bound add wind-shaped snow. Each `snow_rolls` entry gives the crest station, approach length, drop length and rise in metres, then the lateral offset as a fraction of the piste half-width. These winter features taper sideways so either shoulder can offer a smoother line.

Niseko uses GSI elevation tiles in signed RGB centimetres. Its local offsets steer the Family junction around the chairlift. Rebuild the snow-covered birch atlas with `node tools/tour/birches.mjs` after installing Playwright Chromium.

At The Remarkables, Homeward Bound starts on an original ridge line above the lookout. A graded traverse along The Highway leads into a series of linked turns through the [freeride area](https://www.theremarkables.co.nz/freeride). The final 79 m leading to the P4 access road are a braking area after the timed finish.

The ski field uses the LINZ elevation grid, with lakes and exposed ground below the snowline coloured from ESA WorldCover. The optional `map_focus` sets the ratio of central to average metres per texel. Smaller values give more detail to the faces around the bowl while retaining the distant view across Lake Wakatipu.
