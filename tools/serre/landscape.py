"""Bake the Serre Chevalier winter surface without changing the riding grid."""

import gzip
import struct
from pathlib import Path

import numpy as np
from PIL import Image
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy.ndimage import gaussian_filter, zoom, map_coordinates
from shapely.geometry import LineString

from valley import records, transform, TARGET
from sources import glo_grid

# Linear in the valley at 4 m per pixel, then progressively coarser.
# The inverse mapping is applied to terrain UVs in src/serre/landscape.js.
MAP = [1075, 2550, 16384, 4520, 4070]
WEST, SOUTH, EAST, NORTH = -6144, -3072, 8192, 8192
CELL = 2
SIDE = 64


def water():
    for g, p in records("troncon_hydrographique"):
        name = p["cpx_toponyme_de_cours_d_eau"]
        if name not in {"la Guisane", "la Durance", "le Grand Tabuc"} or p["nature"] == "Conduit buse":
            continue
        width = {"Entre 0 et 5 m": 5, "Entre 5 et 15 m": 11, "Entre 15 et 50 m": 17}.get(
            p["classe_de_largeur"], 10
        )
        yield LineString([transform(x, y) for x, y, *_ in g["coordinates"]]).buffer(width / 2), 1


def streets():
    for g, p in records("troncon_de_route"):
        if p["etat_de_l_objet"] != "En service" or p["position_par_rapport_au_sol"].startswith("-"):
            continue
        if p["nature"] not in {"Rond-point", "Route à 1 chaussée", "Route à 2 chaussées", "Bretelle"}:
            continue
        radius = max(1.7, min(5, (p["largeur_de_chaussee"] or 4) / 2))
        shade = 102 if p["importance"] in ("1", "2", "3", "4") else 73
        line = LineString([transform(x, y) for x, y, *_ in g["coordinates"]])
        yield line.buffer(radius), shade


def floor():
    # An unsigned byte encodes the road or stream and its weight. Drape the
    # same field over the fine moving terrain and the distant colour texture.
    shape = ((NORTH - SOUTH) // CELL, (EAST - WEST) // CELL)
    geo = from_origin(WEST, NORTH, CELL, CELL)
    river = rasterize(water(), shape, transform=geo, dtype="uint8")
    road = rasterize(streets(), shape, transform=geo, dtype="uint8")
    bank = gaussian_filter(river.astype("float32"), 1.1)
    field = gaussian_filter(road, 0.66)
    wet = (bank > 0.1) & (field < 44)
    field[wet] = 128 + np.rint(bank[wet] * 115).astype("uint8")
    # Store only occupied tiles, in increasing northing like the DEM.
    rows = []
    for j in range(0, shape[0], SIDE):
        for i in range(0, shape[1], SIDE):
            tile = field[j : j + SIDE, i : i + SIDE]
            if tile.any():
                rows.append(
                    struct.pack(
                        "<hh", (WEST + i * CELL) // (SIDE * CELL), (NORTH - j * CELL) // (SIDE * CELL) - 1
                    )
                    + tile[::-1].tobytes()
                )
    (TARGET / "valley-floor.bin").write_bytes(gzip.compress(b"".join(rows), compresslevel=8, mtime=0))
    print(len(rows), "road and river tiles", flush=True)
    return field


def sat(values):
    return np.clip(values, 0, 1)


def landscape(spec, coord, ground, canopy, canopy_bounds):
    field = floor()
    resolution = spec["resolution"]
    x0, y0, size, limit, bend = MAP
    u = (np.arange(resolution, dtype=np.float32) + 0.5 - resolution / 2) * size / resolution
    far = np.maximum(0, np.abs(u) - limit)
    axis = u + np.sign(u) * far**2 / (bend - far)
    x, y = np.meshgrid(x0 + axis, y0 - axis)
    height = glo_grid(coord, x, y)
    west, south, east, north = spec["bounds"]
    fade = np.minimum.reduce([x - west, east - x, y - south, north - y])
    inside = fade > 0
    z = ground(x[inside], y[inside])
    weight = sat(fade[inside] / 220)
    height[inside] += weight * (z - height[inside])
    print("Sampled valley and horizon", flush=True)
    step = np.gradient(axis)
    sy, sx = np.gradient(height, axis, axis)
    # A texel can span a whole couloir in the distance. Use the original
    # GLO-30 spacing to shade those faces, before applying the winter cover.
    for gradient, pitch, dx, dy in [(sx, step[None, :], 24, 0), (sy, step[:, None], 0, -24)]:
        outer = np.broadcast_to(pitch > 30, x.shape)
        e, n = x[outer], y[outer]
        gradient[outer] = (glo_grid(coord, e + dx, n + dy) - glo_grid(coord, e - dx, n - dy)) / 48
    slope = np.hypot(sx, sy)
    # Local relief and measured crowns carry through to the opposite slope.
    rng = np.random.default_rng(9074)

    def noise(scale=1):
        a = rng.standard_normal((resolution // scale,) * 2, dtype=np.float32)
        return a if scale == 1 else zoom(a, scale, order=1)

    grain = noise()
    patch = 0.61 * noise(4) + 0.43 * noise(16) + 0.2 * noise(64)
    forest = sat((spec["treeline"] - height + patch * 140) / 290)
    west, south, east, north = canopy_bounds
    border = np.minimum.reduce([x - west, east - x, y - south, north - y])
    trees = border > 0
    forest[trees] += sat(border[trees] / 260) * (canopy(x[trees], y[trees], height[trees]) - forest[trees])
    forest *= sat((1.1 - slope) * 2.5)
    # Snow collects in the couloirs. Steep convex ribs shed it first.
    # Use the measured slope and aspect at texture resolution so gullies
    # smaller than a triangle on the far side of the valley still read.
    sun = spec["sun"]
    incident = (sun[1] - sun[0] * sx - sun[2] * sy) / np.hypot(1, slope)
    relief = height - gaussian_filter(height, 2.1)
    cell = np.sqrt(step[:, None] * step[None, :])
    crest = np.clip(relief / cell, -1, 1)
    rock = sat((slope - 0.56 + patch * 0.06 + grain * 0.045 + crest * 0.31) * 7)
    snow = 0.97 + 0.055 * grain + 0.038 * patch
    stone = 0.083 + 0.022 * grain + 0.017 * patch
    wood = sat((1 + grain * 0.17) * forest + 1.74 * gaussian_filter(forest, 1.9))
    light = (snow + rock * (stone - snow)) * (1 - 0.95 * wood)
    light *= 0.46 + 0.57 * sat(1.43 * incident + 0.18)
    # Terrain self-shadow and short shadows cast by crowns and roof masses.
    shade = np.zeros_like(height)
    skyline = height + forest * 13
    for d in (1, 2, 3, 4, 6, 9, 14, 22, 32, 49, 78, 123, 185, 276, 398):
        dx, dy = -round(sun[0] * d), -round(sun[2] * d)
        obstacle = np.roll(skyline, (dy, dx), axis=(0, 1))
        gap = np.hypot(dx * step[None, :], dy * step[:, None])
        shadow = sat(((obstacle - height - forest * 10) / gap - sun[1] + 0.052) * 9)
        # Afternoon sun in the southwest. Suppress wrap at both borders.
        shadow[dy:, :] = 0
        shadow[:, :dx] = 0
        shade = np.maximum(shade, shadow)
    print("Baked slopes and shadows", flush=True)
    rgb = np.stack((light * (0.90 - 0.30 * wood), light * (0.96 - 0.16 * wood), light * 1.08), axis=2)
    # Use separate channels for road and water near bridges.
    coords = [(NORTH - y) / CELL - 0.5, (x - WEST) / CELL - 0.5]
    for mask, colour in [
        (np.where(field < 128, field, 0), [0.16, 0.19, 0.23]),
        (np.where(field >= 128, field - 128, 0), [0.023, 0.135, 0.17]),
    ]:
        cover = map_coordinates(gaussian_filter(mask, 0.83), coords, order=1).astype("float32") / 120
        cover *= sat((1770 - height) / 90)
        rgb += cover[:, :, None] * (np.array(colour, dtype="float32") - rgb)
    rgb *= 1 - shade[:, :, None] * np.array([0.62, 0.48, 0.24], dtype="float32")
    path = Path("src/tour/data/serre.webp")
    Image.fromarray((sat(rgb) ** (1 / 2.2) * 255).astype("uint8")).save(path, quality=89)
    print(path, path.stat().st_size, flush=True)
    return MAP
