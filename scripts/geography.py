"""Rebuild data/geo.json with projected OpenStreetMap features.

Run python scripts/geotiles.py first. Coordinates are X east, Z south, meters.
© OpenMapTiles. Data from OpenStreetMap contributors (ODbL), via OpenFreeMap.
"""
import collections, json, math
from pathlib import Path
import geotiles as source
import shapely as sh
from shapely.geometry import LineString, MultiLineString, Polygon, box, shape

inner = box(-5300,-5300,5300,5300)
extent = box(-12500,-12500,12500,12500)
outer = extent.difference(inner)
detail = box(-3400,-3500,3500,3900)
polygons = collections.defaultdict(list)
segments = collections.defaultdict(list)
road_widths = {
    'motorway':(16, 16), 'trunk':(13, 19), 'primary':(12, 18), 'secondary':(10, 15),
    'tertiary':(9, 12), 'minor':(7, 9), 'busway':(5, 7), 'service':(4.5, 4.5)
}


def parts(geom, kind='Polygon'):
    if geom.is_empty:
        return
    elif geom.geom_type == kind:
        yield geom
    elif hasattr(geom,'geoms'):
        for g in geom.geoms:
            yield from parts(g,kind)


def flat(coords,closed=False):
    p = [(round(x,1),round(z,1)) for x,z in coords]
    return [int(v) if int(v)==v else v for point in (p[:-1] if closed else p) for v in point]


def polys(g, threshold):
    ret=[]
    for p in sorted(parts(g),key=lambda p:-p.area):
        if p.area >= threshold:
            ret.append([flat(p.exterior.coords,True)] +
                       [flat(r.coords,True) for r in p.interiors if Polygon(r).area >= 4])
    return ret


def read_tile(tile):
    high = tile[0]==14
    mask = source.tilebox(*tile).intersection(inner if high else outer)
    if mask.is_empty: return
    t = source.load(*tile)
    outlines = collections.defaultdict(list)
    for layer in ('water','landcover','landuse','transportation'):
        for f in t.get(layer,{}).get('features',[]):
            props=f['properties']
            cls=props.get('class')
            subclass=props.get('subclass')
            keys=[]
            if layer=='water' and cls!='swimming_pool':
                keys=['water']
            elif layer=='landcover':
                if cls in ('grass','wood','wetland','farmland'):
                    keys=['parks']
                    if high and subclass not in ('park','recreation_ground'):
                        keys.append('grass')
                elif cls=='sand': keys=['beaches']
            elif layer=='landuse':
                if cls in ('pitch','track','playground'):
                    keys=['pitches']
                elif cls in ('cemetery','zoo'):
                    keys=['parks']
            elif layer=='transportation':
                if props.get('brunnel')=='tunnel' or props.get('layer',0)<0:
                    continue
                if 'LineString' in f['geometry']['type']:
                    if not high and cls not in ['primary','secondary','trunk','motorway','tertiary','minor']:
                        continue
                    bridged = int(props.get('brunnel')=='bridge')
                    cut=mask
                    if cls in road_widths:
                        w = road_widths[cls][0 if props.get('oneway') else 1]
                        if props.get('ramp'): w=6.5
                        key=('roads',w,bridged)
                        if cls=='service':cut=mask.intersection(detail)
                    elif cls in ('transit','rail'):
                        if props.get('service') in ('crossover','siding'):continue
                        key=('rail', int(bridged))
                    elif cls=='path':
                        if subclass=='steps' or props.get('indoor'):continue
                        key=('paths',)
                        cut=mask.intersection(detail)
                    elif cls=='pier':
                        key=('docks',)
                    else:
                        continue
                    if cut.is_empty:continue
                    g=shape(f['geometry']).intersection(cut)
                    if g.is_empty:continue
                    for line in parts(g,'LineString'):
                        if key[0]=='docks':
                            polygons['piers'].append(line.buffer(1.0,cap_style='square',join_style='mitre'))
                        else:
                            segments[key].append(line)
                    continue
                if cls=='pier':keys=['piers']
                elif cls=='path' and high: keys=['plazas']
                elif cls=='bridge' and high: keys=['bridges']
            if not keys:continue
            g=shape(f['geometry'])
            if g.is_empty: continue
            if g.area < (1 if high else 100):continue
            if not g.is_valid: g=g.buffer(0)
            if not mask.contains(g):g=g.intersection(mask)
            if g.is_empty:continue
            if not high: g=g.simplify(1.5)
            for key in keys:
                outlines[key].extend(parts(g))
    for key, geoms in outlines.items():
        if geoms:
            polygons[key].append(sh.union_all(geoms))


def merge(geoms, tol=.55):
    geom=sh.union_all(geoms)
    if not geom.is_valid:geom=geom.buffer(0)
    return sh.set_precision(geom.simplify(tol),.1)


def make_map():
    for tile in source.central + source.context:
        read_tile(tile)
    results={}
    water=merge(polygons['water'],.48)
    # Fill hairline gaps caused by the different tile zoom levels.
    water=water.buffer(.8,join_style='mitre').buffer(-.8,join_style='mitre')
    water=sh.set_precision(water.simplify(.3),.1)
    water=sh.union_all([Polygon(p.exterior,[r for r in p.interiors if Polygon(r).area>6])
                        for p in parts(water) if p.area > 12])
    land=sh.set_precision(extent.difference(water),.1)
    results['water']=polys(water,0)
    results['land']=polys(land,0)
    for key,tol,threshold in [('parks',.8,39),('grass',.85,65),('beaches',.6,80),
                              ('piers',.35,6),('bridges',.48,10),('plazas',.6,45),('pitches',.7,30)]:
        g=merge(polygons[key],tol)
        if key=='bridges':
            g=sh.union_all([p for p in parts(g) if p.intersection(water).area>20])
            g=sh.set_precision(g.intersection(water.buffer(17,quad_segs=2)),.1)
        elif key in ('parks','beaches','grass'):
            g=sh.set_precision(g.difference(water),.1)
        results[key]=polys(g,threshold)
    for key, lines in sorted(segments.items()):
        group=results.setdefault(key[0],[])
        merged=sh.line_merge(sh.set_precision(MultiLineString(lines),.1))
        for l in parts(merged,'LineString'):
            focal=l.intersects(detail)
            if key[0]=='paths' and l.length<4:continue
            if l.length<1:continue
            if key[0]=='roads' and not focal and not l.intersects(inner) and key[1]<=9 and l.length<50: continue
            tol=.5 if focal else 1.6
            line=flat(l.simplify(tol).coords)
            if len(line)<4:continue
            group.append([*key[1:],line] if len(key)>1 else line)
    # Trace the inside elevated track clockwise from the northwest junction.
    results['loopRoute']=[-478,109,42,106,101,106,109,109,116,113,123,124,125,133,124,156,
                          141,1051,140,1060,138,1066,134,1070,129,1074,121,1077,112,1078,52,1080,
                          -22,1085,-462,1091,-472,1089,-480,1084,-486,1078,-489,1068,-508,135,
                          -507,129,-504,122,-500,117,-490,110,-478,109]
    # Scenic route through the river's main and south branches.
    results['riverRoute']=[2390,-208,2075,-200,1980,-197,1850,-195,1700,-191,1660,-190,1570,-192,
                           1330,-193,1240,-190,840,-187,620,-209,430,-236,330,-241,250,-239,
                           211,-232,40,-125,0,-103,-40,-98,-600,-95,-650,-95,-730,-51,-795,-8,
                           -822,18,-830,47,-825,110,-847,300,-869,520,-870,680,-856,820,-825,980,
                           -793,1110,-773,1180,-731,1250,-700,1305,-681,1360,-650,1540,-604,1875,
                           -579,2155,-558,3038]
    for k,v in results.items():print(k,len(v),len(json.dumps(v)))
    Path('data/geo.json').write_text(json.dumps(results,separators=(',',':')),encoding='utf-8')


if __name__=='__main__':
    make_map()
