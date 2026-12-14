"""Download a compact offline map extract. Run from the project root.

Requires mapbox-vector-tile, shapely, requests. © OpenMapTiles. Data from
OpenStreetMap contributors (ODbL), served by OpenFreeMap.
"""
import sys, time, math, gzip, json, concurrent.futures
from pathlib import Path

cache = Path("data/cache-geo")
sys.path.insert(0,str(cache/"libs"))
import requests, mapbox_vector_tile
from shapely.geometry import shape, box


def tile_at(x, z, zoom):
    lon, lat = x / 82995 - 87.6278, 41.8867 - z / 111065
    scale = 2 ** zoom
    return (int((lon+180)/360*scale), int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*0.5*scale))


def to_m(x, y, zoom):
    n = 2**zoom
    return ((x/n*360 - 180 + 87.6278)*82995, (41.8867-math.degrees(math.atan(math.sinh(math.pi*(1-2*y/n)))))*111065)


def tilelist(zoom,x0,y0,x1,y1):
    left, top = tile_at(x0,y0,zoom)
    right, bot = tile_at(x1,y1,zoom)
    return sorted(((zoom, x,y) for x in range(left,right+1) for y in range(top,bot+1)),key=lambda t:sum(v**2 for v in to_m(t[1]+.5, t[2]+.5, t[0])))


central = tilelist(14,-5150,-5350,4400,5350)
context = tilelist(12,-11300,-12800,10600,12800)


def tilepath(z,x,y):
    return cache / f'{z}-{x}-{y}.pbf'


def load(z,x,y):
    data = tilepath(z,x,y).read_bytes()
    if data.startswith(b'\x1f\x8b'):
        data = gzip.decompress(data)
    def convert(u,v):
        return to_m(x+u/4096, y+v/4096,z)
    result = mapbox_vector_tile.decode(data,default_options=dict(y_coord_down=True,transformer=convert))
    for layer in result.values():
        assert layer['extent'] == 4096
    return result


def tilebox(z,x,y):
    return box(*to_m(x,y,z), *to_m(x+1,y+1,z))


def download():
    cache.mkdir(parents=True,exist_ok=True)
    headers={'User-Agent':'ChicagoInteractiveSkyline/1.0'}
    meta = cache/'tile.json'
    if not meta.exists():
        resp = requests.get('https://tiles.openfreemap.org/planet',headers=headers,timeout=30)
        resp.raise_for_status()
        meta.write_bytes(resp.content)
    url = json.loads(meta.read_bytes())['tiles'][0]
    def get(coords):
        z,x,y = coords
        path=tilepath(z,x,y)
        if path.exists():return
        for i in range(3):
            try:
                resp = requests.get(url.format(z=z,x=x,y=y),headers=headers,timeout=30)
                resp.raise_for_status()
                path.write_bytes(resp.content)
                print(path, len(resp.content), flush=True)
                return
            except Exception as e:
                print(e, flush=True)
                time.sleep(2**i)
        raise RuntimeError('Download failed')
    print(len(central),len(context))
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        list(pool.map(get,central + context))


if __name__ == '__main__':
    download()
