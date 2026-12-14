"""Rebuild the Chicago footprints from the local cache of public MVT tiles.

Run from the project root using Python 3.12 and Shapely 2.1 or later.
Requires geotiles.py and its dependencies. Use --download to fill the cache.
Data © OpenStreetMap contributors (ODbL), © OpenMapTiles via OpenFreeMap.
"""
import sys, json, time, collections
from pathlib import Path

import geotiles as g
import shapely as s
import numpy as np


start = time.perf_counter()
def log(*args):
    print(f"{time.perf_counter()-start:.1f} s", *args, flush=True)


def rings(geometry):
    if geometry.geom_type == "Polygon":
        yield geometry
    elif hasattr(geometry, "geoms"):
        for part in geometry.geoms:
            yield from rings(part)


def collect(tiles):
    """Reunite building pieces along buffered tile seams by plan height."""
    heights = collections.defaultdict(list)
    for tile in tiles:
        mapped = g.load(*tile)
        for feature in mapped.get("building", {}).get("features", []):
            props = feature["properties"]
            if props.get("hide_3d") or props["render_height"] < 2:
                continue
            heights[props["render_height"]].append(g.shape(feature["geometry"]))
    data = []
    for h, shapes in heights.items():
        parts = s.get_parts(shapes)
        invalid = ~s.is_valid(parts)
        parts[invalid] = s.buffer(parts[invalid], 0)
        joined = s.disjoint_subset_union_all(parts)
        data.extend((h, p) for p in rings(joined) if p.area >= 5)
    log("Joined", len(data), "building sections")
    return data


def coordinates(ring):
    return [round(v,1) for xy in list(ring.coords)[:-1] for v in xy]


def simplify(data, outer=False):
    heights, geoms = zip(*data)
    geoms = np.array(geoms)
    heights = np.array(heights)
    x,z = s.get_coordinates(s.centroid(geoms)).T
    area = s.area(geoms)
    # OSM outlines for One North LaSalle and 26 N Michigan retain a useful
    # height even though their component polygons carry default values.
    # 235 W Van Buren is 149.4 m (https://aviewoncities.com/chicago/buildings/235-van-buren).
    for X,Z,H in [(-352,486,161), (233,412,74), (-659,1159,149)]:
        heights[(abs(x-X)<3) & (abs(z-Z)<3) & (heights==5)] = H
    # McCormick Place Lakeside Center's broad roof reads as 100 m in the
    # tiles. Treat this value as feet as a visual approximation.
    heights[(abs(x-1289)<5) & (abs(z-3732)<5) & (heights==100)] = 30
    core = (x > -3800) & (x < 3000) & (z > -4100) & (z < 4200)
    if outer:
        keep = (~core) & (x > -7150) & (x < 3000) & (abs(z) < 7150)
        keep &= (area > 325) | ((area > 110) & (heights > 15))
        tol = np.where(heights > 50,1.8,3.8)
    else:
        keep = core & ((area > 30) | ((area > 8) & (heights > 14)))
        tol = np.where((x*x+z*z < 2450**2) | (heights > 65), .6, 1.2)
    small = s.simplify(geoms[keep], tol[keep], preserve_topology=True)
    small = s.orient_polygons(s.set_precision(small, .1))
    out = []
    for h, g in zip(heights[keep], small):
        for p in rings(g):
            if p.area < 5:
                continue
            holes = [] if outer else [coordinates(r) for r in p.interiors if s.Polygon(r).area > 18]
            out.append([int(h),coordinates(p.exterior),*holes])
    out.sort(key=lambda f:(-f[0],f[1][0],f[1][1]))
    name = "outer" if outer else "buildings"
    Path(f"data/{name}.json").write_text(json.dumps(out, separators=(",",":")),encoding="ascii")
    log(name, len(out), "entries,", sum(len(a[1]) for a in out)//2, "exterior points")


if __name__ == "__main__":
    tiles = g.tilelist(14,-7150,-7150,3000,7150)
    if "--download" in sys.argv:
        g.central = tiles
        g.context = []
        g.download()
    if "--core" in sys.argv:
        tiles = g.tilelist(14,-3850,-4200,3150,4350)
    data = collect(tiles)
    simplify(data)
    if "--core" not in sys.argv:
        simplify(data,outer=True)
