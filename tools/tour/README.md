# World Tour terrain

The game loads one selected route, its compressed height tiles and its distant land cover. Everything is served from the static build. Riding requires no connection to a terrain service.

Each file in [public/tour](../../public/tour) contains a local WGS84 azimuthal equidistant origin, mapped lines in east/north metres, full widths along the horizontal line and scenery parameters. The inputs come from [OpenSkiMap](https://tiles.openskimap.org/geojson/runs.geojson) runs and [lifts](https://tiles.openskimap.org/geojson/lifts.geojson). The adapted OpenStreetMap database is available under ODbL 1.0. See [map credits and elevation sources](../../public/terrain.html).

To rebuild a route, use a Python 3.12 environment with NumPy, SciPy, Pillow, pyproj, rasterio and requests. Run from the repository root.

```sh
python tools/tour/bake.py alphand
npm test
npm run build -- --base=./
node tests/tour.js alphand
```

Source rasters are cached under `.check/tour/`. Near the skier, the winter surface blends the centre profile and measured crossfall with the surrounding hills. The baked station table keeps the distance along that surface and the offset of the piste from a smooth reference curve. Only the freestyle variant adds shaped kickers. Trees, lighting, ramp placements and resort structures are game scenery.

Niseko uses GSI elevation tiles in signed RGB centimetres. Its local offsets steer the Family junction around the chairlift. Rebuild the snow-covered birch atlas with `node tools/tour/birches.mjs` after installing Playwright Chromium.

At The Remarkables, the mapped line continues to the access road. The final 79 m are a braking area after the timed finish. The ski field uses the LINZ elevation grid, with the lakes and exposed ground below the snowline coloured from ESA WorldCover.
