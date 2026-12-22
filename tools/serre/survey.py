"""Extract the ODbL geometry for one resort. Use the archived OpenSkiMap streams."""
import gzip
import json
from pathlib import Path

from pyproj import Transformer

AREA = "94cb050e1e20e04e822c14216840885aea2eafcc"
ORIGIN = [6.55, 44.911]
TARGET = Path("public/serre")
transform = Transformer.from_crs(
    4326, f"+proj=aeqd +lat_0={ORIGIN[1]} +lon_0={ORIGIN[0]} +datum=WGS84 +units=m", always_xy=True
).transform


def project(line):
    return [[round(value, 1) for value in transform(lon, lat)] for lon, lat, *_ in line]


def extract():
    data = {
        "source": "© OpenStreetMap contributors via OpenSkiMap, ODbL 1.0, 2026-12-21",
        "area": AREA,
        "origin": ORIGIN,
        "lines": {},
        "areas": {},
        "lifts": {},
        "parks": {},
    }
    for kind in ("runs", "lifts"):
        with gzip.open(f".check/tour/{kind}.geojson.gz") as stream:
            for row in stream:
                if AREA.encode() not in row:
                    continue
                feature = json.loads(row.strip().strip(b","))
                p, g = feature["properties"], feature["geometry"]
                if not any(a["properties"]["id"] == AREA for a in p["skiAreas"]):
                    continue
                item = dict(id=p["id"], name=p["name"], ways=[s["id"] for s in p["sources"]])
                if kind == "lifts":
                    group = "lifts"
                    item.update(type=p["liftType"], points=project(g["coordinates"]))
                elif "downhill" in p["uses"] or "snow_park" in p["uses"]:
                    item["difficulty"] = p["difficulty"]
                    if g["type"] == "LineString":
                        group = "lines"
                        item["points"] = project(g["coordinates"])
                    else:
                        assert g["type"] == "Polygon"
                        group = "areas"
                        item["rings"] = list(map(project, g["coordinates"]))
                    if "snow_park" in p["uses"]:
                        group = "parks"
                else:
                    continue
                key = item["id"][:7]
                assert key not in data[group]
                data[group][key] = item
    assert [len(data[k]) for k in ("lines", "areas", "lifts", "parks")] == [275, 152, 70, 12]
    TARGET.mkdir(parents=True, exist_ok=True)
    (TARGET / "survey.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    extract()
