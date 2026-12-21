"""Read regional elevation rasters in a local east/north metre grid."""

import math
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import rasterio
import requests
from pyproj import Transformer
from scipy.ndimage import map_coordinates

cache = Path(".check/tour")
cache.mkdir(parents=True, exist_ok=True)


def fetch(path, url, params=None):
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        for retry in range(4):
            try:
                r = requests.get(url, params=params, timeout=60)
                r.raise_for_status()
                tmp = path.with_suffix(path.suffix + ".tmp")
                tmp.write_bytes(r.content)
                tmp.replace(path)
                break
            except requests.RequestException:
                if retry == 3:
                    raise
                time.sleep(2**retry)
    return path


class Coordinates:
    def __init__(self, origin):
        x, y = origin
        proj = f"+proj=aeqd +lat_0={y} +lon_0={x} +datum=WGS84 +units=m +no_defs"
        self.to_local = Transformer.from_crs("EPSG:4326", proj, always_xy=True).transform
        self.to_geo = Transformer.from_crs(proj, "EPSG:4326", always_xy=True).transform
        self.crs = proj


def copernicus(lon, lat):
    """Copernicus GLO-30. Pixel spacing depends on latitude."""
    key = f"Copernicus_DSM_COG_10_{'N' if lat >= 0 else 'S'}{abs(lat):02d}_00_{'E' if lon >= 0 else 'W'}{abs(lon):03d}_00_DEM"
    url = f"https://copernicus-dem-30m.s3.amazonaws.com/{key}/{key}.tif"
    return fetch(cache / "glo" / f"{key}.tif", url)


def glo_grid(coord, x, y):
    lon, lat = coord.to_geo(x, y)
    output = np.full(lon.shape, np.nan, np.float32)

    def sample(pair):
        i, j = pair
        region = (lon >= i) & (lon < i + 1) & (lat >= j) & (lat < j + 1)
        if not region.any():
            return
        with rasterio.open(copernicus(i, j)) as ds:
            c, r = (~ds.transform) * (lon[region], lat[region])
            output[region] = map_coordinates(
                ds.read(1), (r - 0.5, c - 0.5), order=1, mode="nearest"
            )

    with ThreadPoolExecutor(3) as pool:
        list(
            pool.map(
                sample,
                [
                    (i, j)
                    for i in range(math.floor(lon.min()), math.ceil(lon.max()))
                    for j in range(math.floor(lat.min()), math.ceil(lat.max()))
                ],
            )
        )
    if not np.isfinite(output).all():
        raise ValueError("Missing Copernicus tiles")
    return output


def ign(coord, bbox, surface=False):
    """Géoplateforme RGE ALTI and building/vegetation top heights, native BIL."""
    x0, y0, x1, y1 = bbox
    west, south = coord.to_geo(x0, y0)
    east, north = coord.to_geo(x1, y1)
    level = 15 if surface else 14
    step = 180 / 2**level
    tx, ty = math.floor((west + 180) / step), math.floor((90 - north) / step)
    w, h = math.ceil((east + 180) / step) - tx, math.ceil((90 - south) / step) - ty
    image = np.empty((h * 256, w * 256), np.float32)

    def read(pair):
        i, j = pair
        path = cache / "ign" / f"{level}-{i + tx}-{j + ty}.bil"
        params = {
            "service": "WMTS",
            "request": "GetTile",
            "version": "1.0.0",
            "style": "normal",
            "layer": "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES" + (".MNS" if surface else ""),
            "tilematrixset": "WGS84G_4_17" if surface else "WGS84G_6_14",
            "tilematrix": level,
            "tilerow": j + ty,
            "tilecol": i + tx,
            "format": "image/x-bil;bits=32",
        }
        file = fetch(path, "https://data.geopf.fr/wmts", params)
        image[j * 256 : (j + 1) * 256, i * 256 : (i + 1) * 256] = np.fromfile(file, "<f4").reshape(
            256, 256
        )

    with ThreadPoolExecutor(4) as pool:
        list(pool.map(read, [(i, j) for i in range(w) for j in range(h)]))

    def sample(x, y):
        lon, lat = coord.to_geo(x, y)
        return map_coordinates(
            image,
            (((90 - lat) / step - ty) * 256 - 0.5, ((180 + lon) / step - tx) * 256 - 0.5),
            order=1,
            mode="nearest",
        )

    return sample
