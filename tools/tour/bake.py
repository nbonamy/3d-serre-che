"""Bake local metric elevation grids for an Alpenglow World Tour route.

Run from repository root with: python tools/tour/bake.py alphand
Only the resulting compressed tiles are sent to the browser.
"""

import gzip
import json
import struct
import sys
from pathlib import Path

import numpy as np
from regional import hokkaido, land_cover, otago, swiss, tyrol, whistler, wyoming
from relief import winter
from scipy.ndimage import gaussian_filter, gaussian_filter1d
from scipy.optimize import isotonic_regression
from scipy.spatial import cKDTree
from sources import Coordinates, glo_grid, ign

TILE = 64
LEVELS = [(2, 112), (8, 820), (32, 5400), (128, 17200)]


def smooth(a, sigma):
    return gaussian_filter1d(a, sigma, axis=0, mode="nearest")


def sat(x):
    return np.clip(x, 0, 1)


def length(xy):
    return np.r_[0, np.cumsum(np.linalg.norm(np.diff(xy, axis=0), axis=1))]


def frame(spec, ground):
    """Make a low-curvature reference frame, preserving the actual line as an offset.

    Stations are measured along the 3D snow surface. Distances in the route
    source are horizontal metres along the original mapped line.
    """
    raw = np.array(spec["line"])
    planar = length(raw)
    t = np.linspace(0, planar[-1], int(planar[-1]) + 1)
    xy = np.stack([np.interp(t, planar, a) for a in raw.T], axis=1)
    widths = np.interp(t, *np.array(spec["widths"]).T)
    # Extend along the actual directions at both ends to avoid a shortened run.
    pad = 180
    start = xy[0] + np.arange(-pad, 0)[:, None] * (xy[25] - xy[0]) / 25
    end = xy[-1] + np.arange(1, pad + 1)[:, None] * (xy[-1] - xy[-26]) / 25

    def path(sigma):
        return smooth(np.vstack([start, xy, end]), sigma)[pad:-pad]

    route = path(spec.get("smoothing", 6))
    spine = path(spec.get("spine", 32))
    az = np.unwrap(np.arctan2(*np.gradient(spine, axis=0).T))
    normals = np.stack([np.cos(az), -np.sin(az)], axis=1)
    along = np.stack([np.sin(az), np.cos(az)], axis=1)
    # Match each cross-section to the original line at a perpendicular.
    u = t.copy()
    for _ in range(6):
        actual = np.stack([np.interp(u, t, p) for p in route.T], axis=1)
        u -= np.sum((actual - spine) * along, axis=1)
    offset = np.sum((actual - spine) * normals, axis=1)
    if "offsets" in spec:
        # Keep the mapped centreline as the source. Locally shift the
        # skiable corridor around fixed lift supports at trail merges.
        offset += smooth(np.interp(u, *np.array(spec["offsets"]).T), 14)
    offset = smooth(offset, 3)
    widths = smooth(np.interp(u, t, widths), 6)
    centre = spine + offset[:, None] * normals
    raw_z = ground(*centre.T)
    z = smooth(raw_z, 5)
    # Summer ridges and gullies under traversing snow roads can reverse the
    # pitch. Interpolate only marked sections between measured endpoints.
    # Steep, narrow chutes keep the survey's cornice and rock walls.
    chute = None
    if "couloir" in spec:
        a, b = spec["couloir"]
        chute = sat(np.minimum(t - a + 16, b + 16 - t) / 16)
        z += chute * (smooth(raw_z, 1.2) - z)
    grading = np.zeros_like(z)
    for a, b in spec.get("traverses", []):
        q = np.clip((t - a) / (b - a), 0, 1)
        ramp = z[a] + (z[b] - z[a]) * q
        # A drop-in at the first station has no approach to blend in.
        # Fading from the raw summit here puts a false lip under the start.
        blend = sat(np.minimum(t - a if a else 15, b - t) / 15)
        z += blend * (ramp - z)
        grading = np.maximum(grading, blend)
    # Longer links across a valley wall follow its rolling relief. Fit the
    # closest downhill profile to the survey with a minimum pitch for glide.
    # Only pack these links, leaving the summit and the fall lines alone.
    road = np.zeros_like(z)
    for a, b, pitch in spec.get("snow_roads", []):
        rise = pitch * t[a:b]
        fit = isotonic_regression(z[a:b] + rise, increasing=False).x - rise
        blend = sat(np.minimum(t[a:b] - a, b - t[a:b]) / 24)
        z[a:b] += blend * (smooth(fit, 12) - z[a:b])
        road[a:b] = blend
    # Snow shaped on existing crests (for example the Streif finish jump).
    for at, rise, scale in spec.get("crests", []):
        lip = sat(1 - np.abs(t - at) / scale) ** 2
        z += rise * lip
        grading = np.maximum(grading, sat(6 * lip))
    station = length(np.column_stack([centre, z]))
    finish = round(station[-1])
    s = np.linspace(0, station[-1], int(np.ceil(finish / 4)) + 1)
    samples = np.stack(
        [np.interp(s, station, a) for a in [*spine.T, az, offset, widths / 2]], axis=1
    )
    samples[:, 2] = np.round(samples[:, 2], 5)
    samples[:, [0, 1, 3, 4]] = np.round(samples[:, [0, 1, 3, 4]], 2)
    curvature = np.gradient(az, length(spine))
    margin = 1 - offset * curvature - widths / 2 * np.abs(curvature)
    radius = 1 / np.maximum(np.abs(curvature), 1e-6)
    print(
        f"{finish}m, {raw_z[0]:.1f} -> {raw_z[-1]:.1f}, width {widths.min():.0f}–{widths.max():.0f}, "
        f"min radius {radius.min():.0f}, minimum inside scale {margin.min():.2f}"
    )
    # Measure crossfall inside the mapped piste, then soften the rough ground
    # beneath the groomed line. Retain the shoulders outside the piste.
    side = normals * (widths * 0.27)[:, None]
    cross = (ground(*(centre + side).T) - ground(*(centre - side).T)) / (widths * 0.54)
    cross = np.clip(smooth(cross, 9), -0.17, 0.17)
    cross *= 1 - 0.68 * road
    if "runout" in spec:
        # A groomer levels the runout across its width. Carry that grading
        # through the approach so the side slope can't kick a rider up
        # into the timing arch.
        cross *= sat((station[-1] - station - spec["runout"] - 55) / 50)

    def grade(x, y, dist, index, h):
        w = widths[index] / 2
        dx = (x - centre[index, 0]) * normals[index, 0] + (y - centre[index, 1]) * normals[index, 1]
        ds = (x - centre[index, 0]) * along[index, 0] + (y - centre[index, 1]) * along[index, 1]
        gradient = np.gradient(z, length(centre))
        shelf = z[index] + cross[index] * dx + ds * gradient[index]
        # Smoothly blend measured relief and the packed snow. A piste can be
        # benched into a steeper side hill on a traversing section.
        amount = sat((w + 5 - dist) / np.maximum(5, w * 0.32))
        amount = amount**2 * (3 - 2 * amount)
        winter = sat(0.36 + (np.abs(h - shelf) - 0.4) * 0.26)
        if spec.get("pack_traverses"):
            winter = np.maximum(winter, grading[index])
        # Blend a cut-bank back into a steep uphill shoulder beyond the
        # marked edge. Keep its rock and tree cover outside the piste.
        bank = amount
        if "snow_roads" in spec:
            winter = np.maximum(winter, road[index])
            a = sat((w + 22 - dist) / 22)
            bank = np.maximum(bank, road[index] * a * a * (3 - 2 * a))
        if apron := spec.get("apron"):
            a = sat((w + apron - dist) / apron)
            bank = np.maximum(bank, a * a * (3 - 2 * a))
        if chute is not None:
            # Carry the snow past the edge of the playable line. A sharp
            # seam here can turn the side wall into a takeoff ramp.
            wall = sat((w + 4.5 - dist) / 3.5)
            wall = wall**2 * (3 - 2 * wall)
            blend = chute[index]
            bank += blend * (wall - bank)
            # Expose the stone at the base of the cut. The snow texture
            # projects downwards and cannot cover a vertical surface.
            snow = sat((w + 1.8 - dist) / 1.6)
            amount += blend * (snow - amount)
            winter = np.maximum(winter, blend)
        h = h + bank * winter * (shelf - h)
        # A long windward shoulder and shorter drop. Taper across the piste
        # so riders can take the crest or skim around it on the flatter side.
        if rolls := spec.get("snow_rolls"):
            s = station[index] + ds
            for at, lead, fall, rise, side in rolls:
                use = (s > at - lead) & (s < at + fall) & (dist < 2 * w)
                d = s[use] - at
                u = 1 - np.abs(d) / np.where(d < 0, lead, fall)
                v = sat(1 - ((dx[use] / w[use] - side) / 1.15) ** 2)
                h[use] += rise * u**2 * (3 - 2 * u) * v**2
        # Pushed-out powder at the two margins of a groomed slope.
        h += (
            0.39
            * np.exp(-(((dist - w - 1.6) / 1.9) ** 2))
            * (0.89 + 0.11 * np.sin(x * 0.47 + y * 0.29))
        )
        return h, amount

    return {"finish": finish, "stations": samples.tolist()}, centre, grade, station


def routes(spec, ground):
    meta, centre, grade, _ = frame(spec, ground)
    if "loop" not in spec:
        return meta, centre, grade, centre

    # A second survey of the summit shares the approach, the valley and
    # the height tiles. Match a cross-section well after the pistes meet.
    loop = spec["loop"]
    alt, line, pack, station = frame(
        {**loop, "smoothing": spec["smoothing"], "spine": spec["spine"]}, ground
    )
    step = meta["finish"] / (len(meta["stations"]) - 1)
    s = np.arange(round(loop["merge"] / step) + 1) * step
    t = np.linspace(0, alt["finish"], len(alt["stations"]))
    branch = np.stack([np.interp(s, t, p) for p in np.array(alt["stations"]).T], axis=1)
    spine = np.array(meta["stations"])
    gap = np.linalg.norm(spine[:, :2] - branch[-1, :2], axis=1)
    join = gap.argmin()
    if gap[join] > 1:
        raise ValueError("Loop must rejoin the common line")
    meta["loop"] = {
        "split": loop["split"],
        "join": int(join),
        "stations": branch[:-1].round(5).tolist(),
    }

    # Grade the nearer piste and feather the two together at either end.
    # The snow surface and the horizontal survey use different distances.
    start, end = np.searchsorted(station, [loop["split"], loop["merge"]])
    tree = cKDTree(line)

    def both(x, y, dist, index, h):
        z, cover = grade(x, y, dist, index, h)
        d, i = tree.query(np.stack([x, y], axis=-1), distance_upper_bound=80)
        use = (i >= start) & (i < end)
        z2, c2 = pack(x[use], y[use], d[use], i[use], h[use])
        at = station[i[use]]
        a = sat(0.5 + (dist[use] - d[use]) / 20)
        a *= sat(np.minimum(at - loop["split"], loop["merge"] - at) / 16)
        z[use] += (z2 - z[use]) * a * a * (3 - 2 * a)
        cover[use] = np.maximum(cover[use], c2)
        return z, cover

    return meta, centre, both, np.vstack([centre, line[start:end]])


def source(spec, coord, land):
    dem = {"otago": otago, "wyoming": wyoming, "canada": whistler, "hokkaido": hokkaido}.get(
        spec.get("region")
    )
    if dem:
        return dem(coord), lambda x, y, h: (land(x, y) == 10).astype("float32")

    if spec.get("region") == "swiss":
        ground = swiss(coord)
        return (
            ground,
            lambda x, y, h: (
                sat((spec["treeline"] - h) / 165)
                * sat(
                    0.5
                    + 0.26 * np.sin(x * 0.038 + y * 0.019)
                    + 0.22 * np.sin(y * 0.086 - x * 0.02)
                    + 0.13 * np.cos(x * 0.023 + y * 0.15)
                )
            ),
        )
    if spec.get("region") == "tyrol":
        ground, canopy = tyrol(coord)
    else:
        ground = ign(coord, spec["bounds"])
        canopy = ign(coord, spec["bounds"], True)
    return ground, lambda x, y, h: sat((canopy(x, y) - h - 3) / 10)


def tiles(centre, spacing, reach):
    size = TILE * spacing
    tree = cKDTree(centre[::8])
    low = np.floor((centre.min(axis=0) - reach) / size).astype(int)
    high = np.floor((centre.max(axis=0) + reach) / size).astype(int)
    return [
        (x, y)
        for y in range(low[1], high[1] + 1)
        for x in range(low[0], high[0] + 1)
        if tree.query([(x + 0.5) * size, (y + 0.5) * size])[0] <= reach + size * 0.72
    ]


def with_spot_height(base, anchor):
    # A mapped spot height restores the sharp summit that a 30 m
    # cell averages away. Taper the correction to the surrounding DTM.
    e, n, z, radius = anchor
    delta = z - base(np.array([e]), np.array([n]))[0]

    def ground(x, y):
        return base(x, y) + delta * np.exp(-((x - e) ** 2 + (y - n) ** 2) / radius**2)

    return ground


def bake(name):
    spec = json.loads((Path("public/tour") / f"{name}.json").read_text())
    coord = Coordinates(spec["origin"])
    land = (
        land_cover(coord, name + ("-valley" if spec.get("woodland") else ""), spec["cover"])
        if "cover" in spec
        else None
    )
    ground, trees = source(spec, coord, land)
    if "summit_spot" in spec:
        ground = with_spot_height(ground, spec["summit_spot"])
    meta, centre, grade, coverage = routes(spec, ground)
    if "runout" in spec:
        meta["runout"] = spec["runout"]
        meta["finish"] -= spec["runout"]
    tree = cKDTree(centre)
    meta.update(
        id=name,
        lifts=spec["lifts"],
        sun=spec["sun"],
        treeline=spec["treeline"],
        village=spec.get("village", []),
        tile=TILE,
        levels=[],
    )
    if "sight" in spec:
        meta["sight"] = spec["sight"]
    if "landmarks" in spec:
        meta["landmarks"] = spec["landmarks"]
    meta["map"] = winter(name, spec, coord, centre, ground, trees, land)
    chunks = []
    levels = [(1, 42), *LEVELS] if "couloir" in spec else LEVELS
    for step, reach in levels:
        line = coverage
        if step == 1:
            a, b = spec["couloir"]
            line = centre[a:b]
        blocks = tiles(line, step, reach)
        if step == 8 and "summit" in spec:
            # Keep the summit separate from the coarser mountain horizon.
            meta["summit"] = spec["summit"]
            extra = tiles(np.array([spec["summit"]]), step, 1320)
            blocks += [p for p in extra if p not in blocks]
        meta["levels"].append({"step": step, "count": len(blocks)})
        # Border samples for interpolation and central differences.
        iy, ix = np.mgrid[0 : TILE + 1, 0 : TILE + 1]
        bx, by = np.asarray(blocks).T
        x = (bx[:, None, None] * TILE + ix) * step
        y = (by[:, None, None] * TILE + iy) * step
        if step >= 32:
            h = glo_grid(coord, x, y)
            vegetation = sat((spec["treeline"] - h) / 310) * spec["forest"]
        else:
            h = ground(x, y)
            dist, index = tree.query(np.stack([x, y], axis=-1))
            vegetation = trees(x, y, h)
            # Ignore lift stations and buildings in the vegetation mask.
            for e, n, radius in meta["village"]:
                vegetation *= sat((np.hypot(x - e, y - n) - radius * 0.6) / (radius * 0.4))
            for e, n, w, *_ in spec.get("landmarks", {}).get("hotels", []):
                vegetation *= sat((np.hypot(x - e, y - n) - w * 0.68) / 12)
            vegetation = gaussian_filter(vegetation, (0, 3 / step, 3 / step))
            h, mask = grade(x, y, dist, index, h)
            vegetation = np.where(mask > 0.02, -mask, vegetation)
        if not (np.isfinite(h).all() and -300 < h.min() < h.max() < 6600):
            raise ValueError(f"Bad elevations {h.min()}..{h.max()}")
        for (i, j), elevation, cover in zip(blocks, h, vegetation):
            # One origin per tile. Delta coding keeps sloping snow compact.
            # Coastal tiles can dip below sea level. The JS reader uses
            # a signed origin and nonnegative deltas relative to it.
            base = int(np.floor(elevation.min()))
            units = 32 if step <= 8 else (8 if step == 32 else 4)
            scaled = np.rint((elevation - base) * units).astype(int)
            if scaled.max() > 65535:
                raise ValueError("Tile exceeds height range")
            chunks.append(struct.pack("<hhhH", i, j, base, units))
            chunks.append(np.diff(scaled, axis=1, prepend=0).astype("<u2").tobytes())
            chunks.append(np.rint(cover * 63).astype("i1").tobytes())
        print(f"{step}m × {len(blocks)} tiles", flush=True)
    header = json.dumps(meta, separators=(",", ":"), ensure_ascii=False).encode()
    data = struct.pack("<I", len(header)) + header + b"".join(chunks)
    target = Path("src/tour/data") / (name + ".bin")
    target.write_bytes(gzip.compress(data, compresslevel=7, mtime=0))
    print(target, len(data), "->", target.stat().st_size)


if __name__ == "__main__":
    for target in sys.argv[1:]:
        bake(target)
