"""Resort valley silhouettes from IGN BD TOPO on Géoplateforme (Licence Ouverte 2.0)."""

import json
import math
import sys
from pathlib import Path

from pyproj import Transformer
from shapely.geometry import Polygon

from survey import ORIGIN, TARGET, transform

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tour"))
from sources import Coordinates, fetch

# The Guisane valley runs NW–SE. Chunk requests along it so dense Briançon
# blocks and residential areas fit the service limit in a single page.
BOXES = [
    (-5720, 5100, -1930, 7980),
    (-2560, 2900, 2010, 6350),
    (1200, 1020, 4220, 4800),
    (3100, -1000, 5910, 2530),
    (4700, -2950, 6500, 500),
    (6500, -2950, 8070, 500),
]
coord = Coordinates(ORIGIN)
lambert = Transformer.from_crs(coord.crs, 2154, always_xy=True).transform


def records(layer):
    seen = set()
    for i, (west, south, east, north) in enumerate(BOXES):
        xs, ys = lambert((west, east, east, west), (south, south, north, north))
        bounds = min(xs), min(ys), max(xs), max(ys)
        query = dict(
            SERVICE="WFS",
            VERSION="2.0.0",
            REQUEST="GetFeature",
            TYPENAMES="BDTOPO_V3:" + layer,
            SRSNAME="EPSG:4326",
            OUTPUTFORMAT="application/json",
            COUNT=5000,
            BBOX=",".join(str(round(x)) for x in bounds) + ",EPSG:2154",
        )
        path = Path(".check/valley") / f"{layer}-{i}.json"
        data = json.loads(fetch(path, "https://data.geopf.fr/wfs/ows", query).read_text())
        rows = data["features"]
        print(layer, i, len(rows), flush=True)
        if len(rows) >= query["COUNT"] or int(data.get("numberMatched", len(rows))) > len(rows):
            raise ValueError(f"Too many results in {path}")
        for row in rows:
            if row["id"] not in seen:
                seen.add(row["id"])
                yield row["geometry"], row["properties"]


def buildings():
    for geometry, details in records("batiment"):
        if details["etat_de_l_objet"] != "En service" or details["construction_legere"]:
            continue
        if details["nature"] not in ["Indifférenciée", "Industriel, agricole ou commercial"]:
            continue
        height = details["hauteur"] or 3.1 * (details["nombre_d_etages"] or 2)
        ground = details["altitude_minimale_sol"]
        if not (ground and ground < 1690 and height >= 3.5):
            continue
        for ring in geometry["coordinates"]:
            outline = Polygon([transform(x, y) for x, y, *_ in ring[0]])
            x, y = outline.centroid.coords[0]
            if not (-6030 < x < 8080 and -2920 < y < 8080):
                continue
            # The fortified upper town is a single, hand-modelled landmark.
            if 7215 < x < 7590 and -1502 < y < -1050:
                continue
            if outline.area < (75 if x < 5200 else 116):
                continue
            rectangle = outline.minimum_rotated_rectangle
            edges = list(rectangle.exterior.coords)
            a, b = max(zip(edges, edges[1:]), key=lambda pair: math.dist(*pair))
            angle = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) % 180
            x, y = rectangle.centroid.coords[0]
            length = math.dist(a, b)
            width = rectangle.area / length
            # Compact partly filled blocks to avoid merging courtyards.
            ratio = max(0.63, math.sqrt(outline.area / rectangle.area))
            if width < 4.5 or length > 113:
                continue
            yield [
                round(x, 1),
                round(y, 1),
                round(angle, 1),
                round(length * ratio, 1),
                round(width * ratio, 1),
                round(height, 1),
                round(ground + height, 1),
            ]


if __name__ == "__main__":
    rows = sorted(buildings())
    print(len(rows), "footprints")
    encoded = ",\n".join(json.dumps(row, separators=(",", ":")) for row in rows)
    (TARGET / "valley.json").write_text("[\n" + encoded + "\n]\n")
