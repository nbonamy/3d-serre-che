# Mountain panorama

In **Explore**, press **V** or the mountain button. Drag to look around or hold the arrow keys to pan smoothly. Tap an arrow for a small adjustment. Select a summit to centre it or use the on-screen arrows to glide between summits. Use the wheel, pinch or **+** and **−** to zoom.

Press **F** to open **Photo mode** without the labels and **Space** to take the shot. Press **V** or **Esc** to continue. Solo riding pauses where you opened the view. In a shared session the skier brakes while the other rider can continue.

## Four views to try

Choose clear daylight. The compass reads clockwise from north. To switch viewpoints during a ski day, use **L → Teleport → Lift tops**.

| Sector | Start | Bearing | Look for |
| --- | --- | --- | --- |
| Briançon | Prorel 2 | 115° | Le Chenaillet, Grand Glaiza and Pic de Rochebrune above the Cervières valley |
| Chantemerle | Serre Chevalier | 075° | Mont Chaberton rising behind the Peyrolle ridge. Turn west to 275° for Mont Pelvoux, Pic de Clouzis and Les Agneaux |
| Villeneuve | Casse du Bœuf | 000° | Tête Noire, Grand Aréa and La Gardiole across the Guisane |
| Le Monêtier | Bachas | 010° | Grand Galibier to the left, La Benoîte and Tête Noire above the opposite slope |

For a closer look, start at **Rocher Blanc** and face 073° from Col du Prorel. The summit of Prorel (2,566 m) rises just beyond the shoulder. **Plan de l’Aravet** gives another open view north. At **Cucumelle** and **Vallons** the two chairs meet at the pass, about 640 m south-southeast of the summit of La Cucumelle (2,698 m).

The panorama identifies [66 summits](../../src/serre/peaks.json) out to 30 km. Where labels compete for space, the centred summit and higher peaks take priority. Zoom in or use the on-screen arrows to identify neighbours. Terrain, nearby buildings and tree silhouettes can block a summit. Passing chairs and distant buildings are excluded from visibility checks. Labels are off at night, in fog and in falling snow.

## Landscape references

Compare the view from [Bachas](https://www.skaping.com/serrechevalier/monetier) with the in-game panorama. With Tête Noire centred, La Benoîte sits about 21° to the left and Grand Aréa about 25° to the right. From [Col du Prorel](https://www.skaping.com/serre-chevalier/prorel) the same three summits crowd together on the northern skyline.

The [resort webcams](https://www.serre-chevalier.com/fr/webcam-serre-chevalier-briancon-direct) at Prorel, Ratier, Méa, Cucumelle and Monêtier show the winter snowfields, rock faces and tree line. Maurice Gidon's annotated photographs show the relief of [Tête Noire from Col du Prorel](https://www.geol-alp.uiad.fr/brianconnais/_lieux_Guisane_WNevache/TeteNoire.html), [Grand Aréa](https://www.geol-alp.uiad.fr/brianconnais/_lieux_Guisane_WNevache/GdArea.html), [Peyrolle](https://www.geol-alp.uiad.fr/brianconnais/_lieux_Guisane_WNevache/Peyrolle.html) and [Le Lauzet](https://www.geol-alp.uiad.fr/brianconnais/_lieux_Guisane_WNevache/Lauzet.html). [Maurienne Tourisme](https://www.maurienne-tourisme.com/decouverte/nature/les-grands-sommets/les-aiguilles-darves/) identifies the three Aiguilles d’Arves. Photographs serve as visual references only. The game models snow cover, exposed rock, forests and shadows locally.

[IGN BD TOPO](https://geoservices.ign.fr/bdtopo) provides place names. Prefix the nine-digit identifier in the catalogue with `PAIOROGR0000000` to look it up in the `BDTOPO_V3:detail_orographique` layer on [Géoplateforme](https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetCapabilities). Survey labels can sit partway along a ridge. Summit positions follow the corresponding [RGE ALTI](https://geoservices.ign.fr/rgealti) crests, including the high point of Tête Noire about 510 m east of its name point.

The [terrain bake](../../tools/serre/terrain.py) uses a 4 m grid on the ski area and small patches on outlying crests, a 32 m layer across the first ridges and [Copernicus DEM](https://doi.org/10.5270/ESA-c5d3d65) to the horizon. Narrow rock spires, glaciers and distant slopes are approximate. Labels show published elevations. The relief and skier use sampled elevations, which can differ by tens of metres. On La Cucumelle the highest smoothed cell reads 2,691 m.

## Checks

- `npm test` checks bearings from real descents, blocked sightlines, the terrain texture and the geometry of the moving grids.
- `node tests/serre/skyline.test.js --full` compares the rendered silhouette to elevation samples every 0.1° from 12 piste viewpoints. The check covers distant terrain beyond 2.3 km. It measures agreement with the elevation model, independent of the photographic review.
- `node tests/lookout.js` exercises both HDR and Basic, phone layout, cross-sector map travel, tree cover, labels, pan, zoom and resuming the ride. Screenshots go to `.check/lookout/`.
