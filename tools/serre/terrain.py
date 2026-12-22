"""One continuous IGN ground grid for Serre Chevalier, with a GLO-30 horizon."""
import gzip
import json
import struct
import sys
from pathlib import Path

import numpy as np
from scipy.ndimage import gaussian_filter

from survey import ORIGIN, TARGET

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tour"))
from relief import winter
from sources import Coordinates, glo_grid, ign

TILE = 64
BOUNDS = [-6300, -3300, 8450, 8400]
SPEC = dict(bounds=BOUNDS, treeline=2220, sun=[-0.84, 0.41, -0.36], forest=1, sight=17400, resolution=4096)


def blocks(step, bounds):
    x, y, east, north = bounds
    size = step * TILE
    return [(e, n) for n in range(y // size, -(-north // size))
            for e in range(x // size, -(-east // size))]


def bake():
    coord = Coordinates(ORIGIN)
    ground = ign(coord, BOUNDS)
    surface = ign(coord, BOUNDS, True)

    def canopy(x, y, h):
        return np.clip((surface(x, y) - h - 3) / 10, 0, 1)

    # Match the Snow decoder. All four sectors share the same 4 m lattice.
    # Sample a margin on both sides of each tile before smoothing, so duplicate
    # edge pixels have exactly the same neighbours on both tile axes.
    meta = dict(id="serre", origin=ORIGIN, tile=TILE, levels=[], **SPEC)
    centre = np.asarray([BOUNDS[:2], BOUNDS[2:]])
    meta["map"] = winter("serre", SPEC, coord, centre, ground, canopy, None)
    peaks = json.loads(Path("src/serre/peaks.json").read_text())
    all_tiles = []
    for step, box, units in [(4, [-6144, -3072, 8192, 8192], 32),
                             (32, [-18432, -12288, 20480, 20480], 8),
                             (128, [-22600, -20200, 24000, 24400], 4)]:
        tiles = blocks(step, box)
        # Save a small patch of RGE ALTI on outlying crests. A broad DSM
        # grid alone can lose more than a hundred metres on a sharp arête.
        if step == 4:
            extra = sorted({(x // 256, y // 256) for x, y in (p["at"] for p in peaks)} - set(tiles))
            tiles.extend(extra)
        meta["levels"].append(dict(step=step, count=len(tiles)))
        pad = 4 if step == 4 else 0
        iy, ix = np.mgrid[-pad:TILE + 1 + pad, -pad:TILE + 1 + pad]
        for offset in range(0, len(tiles), 160):
            group = tiles[offset:offset + 160]
            bx, by = np.asarray(group).T
            x = (bx[:, None, None] * TILE + ix) * step
            y = (by[:, None, None] * TILE + iy) * step
            if step == 4:
                h = ground(x, y)
                cover = gaussian_filter(canopy(x, y, h), (0, 1, 1))[:, pad:-pad, pad:-pad]
                for k, (i, j) in enumerate(group):
                    if (i, j) not in extra:
                        continue
                    bounds = (i * 256 - 64, j * 256 - 64, i * 256 + 320, j * 256 + 320)
                    h[k] = ign(coord, bounds)(x[k], y[k])
                    cover[k] = 0
                h = gaussian_filter(h, (0, 0.78, 0.78))[:, pad:-pad, pad:-pad]
            else:
                h = glo_grid(coord, x, y)
                cover = np.clip((SPEC["treeline"] - h) / 310, 0, 1)
            if not (np.isfinite(h).all() and -300 < h.min() < h.max() < 6600):
                raise ValueError(f"Bad elevations {h.min()}..{h.max()}")
            for (i, j), height, trees in zip(group, h, cover):
                base = int(np.floor(height.min()))
                encoded = np.rint((height - base) * units).astype(int)
                if encoded.max() > 65535:
                    raise ValueError("Tile exceeds height range")
                all_tiles.append(struct.pack("<hhhH", i, j, base, units))
                all_tiles.append(np.diff(encoded, axis=1, prepend=0).astype("<u2").tobytes())
                all_tiles.append(np.rint(trees * 63).astype("i1").tobytes())
        print(f"{step}m × {len(tiles)} tiles", flush=True)
    header = json.dumps(meta, separators=(",", ":")).encode()
    data = struct.pack("<I", len(header)) + header + b"".join(all_tiles)
    path = TARGET / "terrain.bin"
    path.write_bytes(gzip.compress(data, compresslevel=7, mtime=0))
    print(path, len(data), "->", path.stat().st_size)


if __name__ == "__main__":
    bake()
