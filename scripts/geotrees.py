"""Scatter a stylized tree canopy on actual park and street geometry.

Run after geography.py and buildings.py. Coordinates are deterministic
procedural placements, not a census of individual trees.
"""
import json, math, random
from pathlib import Path
import geotiles
import shapely as s
import numpy as np

seed = 438908
rng = random.Random(seed)
randoms = np.random.default_rng(seed)
data = json.loads(Path("data/geo.json").read_bytes())
buildings = json.loads(Path("data/buildings.json").read_bytes())
extent = s.box(-2600,-2900,3000,3100)


def pairs(values):
    return list(zip(values[::2],values[1::2]))


def poly(p):
    return s.Polygon(pairs(p[0]),[pairs(h) for h in p[1:]])


def geometry(label):
    return [poly(p) for p in data[label]]


parks = s.union_all(geometry('parks')).intersection(extent)
s.prepare(parks)
exclusions = [s.Point(370,446).buffer(31),s.Point(733,1211).buffer(79),
              s.box(442,298,542,531),s.Point(743,450).buffer(47),
              s.box(1610,-624,2250,-486)]
for label in ['water','piers','beaches','plazas','pitches','bridges']:
    exclusions.extend(geometry(label))
plot = s.STRtree(exclusions)
roads = [(w,b,s.LineString(pairs(l))) for w,b,l in data['roads']]
paths = [s.LineString(pairs(p)) for p in data['paths']]
rail = [s.LineString(pairs(p)) for b,p in data['rail']]
buildings = [poly(p[1:]) for p in buildings]
road_surfaces = s.buffer([l for w,b,l in roads],[w/2 + 1.4 for w,b,l in roads],quad_segs=3)
mask = [
    (plot,1.3),
    (s.STRtree(buildings),2.65),
    (s.STRtree(paths),1.75),
    (s.STRtree(rail),3.7),
    (s.STRtree(road_surfaces),0)
]


def garden():
    # Small irregular clumps alternating with clearings.
    p = randoms.uniform((-2600,-2900),(3000,3100),(61000,2))
    seeds = p[s.contains_xy(parks,p[:,0],p[:,1])]
    groups = randoms.integers(3,14,len(seeds))
    pts = np.repeat(seeds,groups,axis=0)
    dev = np.repeat(randoms.uniform(6,23,len(seeds)),groups)
    h = np.repeat(randoms.uniform(6.6,14.4,len(seeds)),groups)
    pts += randoms.standard_normal(pts.shape)*dev[:,None]
    h = np.clip(h+randoms.normal(0,1.9,len(pts)),4.6,16.9)
    return np.column_stack((pts,h))


def lines(park):
    # Along paths and avenues, orderly allees follow the edge of the paving.
    out=[]
    for w,b,line in ([(0,0,l) for l in paths] if park else roads):
        if b or (not park and (w<7 or w>=16 or w==13)):continue
        if line.length<16 or not extent.intersects(line):continue
        if park and not parks.intersects(line):continue
        if not park and rng.random()<.16: continue
        spacing=rng.uniform(8.7,13.4) if park else rng.uniform(11,17)
        height=rng.uniform(6.2,12.5) if park else rng.uniform(5.1,9.3)
        offset=(3.9 if park else w/2+2.6)+rng.uniform(-.35,.35)
        for side in (-offset,offset):
            dist=rng.uniform(3,spacing)
            while dist<line.length-3:
                a=line.interpolate(dist-1)
                b=line.interpolate(dist+1)
                dx,dz=b.x-a.x,b.y-a.y
                x=a.x+.5*dx-side*dz*.5
                z=a.y+.5*dz+side*dx*.5
                if rng.random() < (.75 if park else .69):
                    out.append([x,z,height+rng.uniform(-1.1,1.1)])
                dist += spacing
    return np.array(out)


def valid(a, green):
    a=np.round(a,1)
    a=a[s.contains_xy(parks if green else extent,a[:,0],a[:,1])]
    for idx,dist in mask:
        rows=idx.query(s.points(a[:,:2]),predicate="dwithin",distance=dist)[0]
        a=np.delete(a,rows,axis=0)
    return a


cells={}
trees=[]
def accept(name, candidates, count):
    start=len(trees)
    for x,z,h in candidates:
        if len(trees)-start>=count:break
        i,j=int(x//10),int(z//10)
        near=[p for l in range(i-1,i+2) for m in range(j-1,j+2) for p in cells.get((l,m),[])]
        if any((x-a)**2+(z-b)**2 < max(4.5,.276*(h+c))**2 for a,b,c in near):continue
        tree=[float(x),float(z),float(h)]
        cells.setdefault((i,j),[]).append(tree)
        trees.append(tree)
    print(name,len(candidates),len(trees)-start)


if __name__=='__main__':
    avenues=valid(lines(False),False)
    trails=valid(lines(True),True)
    groves=valid(garden(),True)
    # Keep short neighboring runs together when sampling.
    def shuffled(a):
        chunks=[a[k:k+11] for k in range(0,len(a),11)]
        rng.shuffle(chunks)
        return np.vstack(chunks)
    accept("avenues",shuffled(avenues),7900)
    accept("trails",shuffled(trails),4800)
    accept("groves",groves,23000-len(trees))
    print(len(trees),"trees")
    Path('data/trees.json').write_text(json.dumps(trees,separators=(',',':')),encoding='ascii')
