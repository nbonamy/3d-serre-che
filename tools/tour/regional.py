"""Public raster mosaics in their native horizontal and vertical datums."""

import json
from concurrent.futures import ThreadPoolExecutor
from zipfile import ZipFile

import numpy as np
from pyproj import Transformer
from rasterio.merge import merge
from scipy.ndimage import map_coordinates
from sources import cache, fetch, glo_grid


def raster(coord, paths, crs, res, zero=-9999):
    grid, transform = merge(paths, nodata=zero, res=res, dtype="float32", indexes=[1])
    grid[grid == zero] = np.nan
    to_grid = Transformer.from_crs(coord.crs, crs, always_xy=True).transform
    matrix = ~transform

    def read(x, y):
        col, row = matrix * to_grid(x, y)
        z = map_coordinates(grid[0], (row - 0.5, col - 0.5), order=1, mode="constant", cval=zero)
        # Fill space beyond the survey boundary, e.g. south of the Swiss border.
        missing = (z < -300) | (z > 7000) | ~np.isfinite(z)
        if missing.any():
            z[missing] = glo_grid(coord, x[missing], y[missing])
        return z

    return read


def swiss_tiles(name, bbox):
    folder = cache / name
    href = "https://data.geo.admin.ch/api/stac/v0.9/collections/ch.swisstopo.swissalti3d/items"
    params = {"bbox": bbox, "limit": 100}
    urls = {}
    i = 0
    while href:
        path = fetch(folder / f"list-{i}.json", href, params)
        info = json.loads(path.read_text())
        for f in info["features"]:
            name = f["id"].split("_")[-1]
            asset = next(
                (v["href"] for k, v in f["assets"].items() if "_2_2056_5728.tif" in k), None
            )
            if asset:
                urls[name] = max(urls.get(name, ""), asset)
        href = next((v["href"] for v in info["links"] if v["rel"] == "next"), None)
        params = None
        i += 1

    def get(url):
        return fetch(folder / url.split("/")[-1], url)

    with ThreadPoolExecutor(4) as pool:
        return list(pool.map(get, urls.values()))


def swiss(coord):
    route = swiss_tiles("swiss", "7.689,45.916,7.757,46.028")
    summit = swiss_tiles("summit", "7.628,45.953,7.689,45.999")
    return raster(coord, route + summit, 2056, 2)


def tyrol(coord):
    """Land Tirol releases matching terrain and surface GeoTIFFs in each archive."""
    folder = cache / "tirol"
    url = "https://services3.arcgis.com/hG7UfxX49PQ8XkXh/arcgis/rest/services/als_tif_3857/FeatureServer/0/query"
    params = {
        "geometry": "12.353,47.414,12.407,47.457",
        "geometryType": "esriGeometryEnvelope",
        "inSR": 4326,
        "spatialRel": "esriSpatialRelIntersects",
        "returnGeometry": "false",
        "outFields": "URL",
        "f": "json",
    }
    features = json.loads(fetch(folder / "tiles.json", url, params).read_text())["features"]

    def archive(item):
        url = item["attributes"]["URL"]
        path = fetch(folder / url.split("/")[-1], url).resolve()
        with ZipFile(path) as src:
            return {
                k: "/vsizip/"
                + str(path)
                + "/"
                + next(
                    n
                    for n in src.namelist()
                    if n.startswith(k + "_50cm_") and "shd" not in n and n.endswith(".tif")
                )
                for k in ("dgm", "dom")
            }

    with ThreadPoolExecutor(3) as pool:
        files = list(pool.map(archive, features))
    return tuple(raster(coord, [a[k] for a in files], 31255, 1) for k in ["dgm", "dom"])
