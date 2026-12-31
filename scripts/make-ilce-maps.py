#!/usr/bin/env python3
"""
Draws the 39 ilçe, each cut into its mahalles, in the hand of the İstanbul map.

    python3 scripts/make-ilce-maps.py [out.json]

The borders are real ones: Overture Maps' divisions (OpenStreetMap underneath,
ODbL, so wherever these are shown the page owes "© OpenStreetMap, Overture").
Only the parts of the files that touch İstanbul are read, and they are kept in
a cache folder beside the system's temporary files.

What makes them the app's and not a surveyor's:
  1. straight edges. The mahalles of an ilçe are simplified TOGETHER
     (coverage_simplify), so two neighbours always go on sharing one border.
  2. the side. The land stands up out of the sea: every edge of the ilçe is
     let down by DEPTH and that band is the dark side, as on istanbul-map.png.
The double line between two mahalles is strokes laid on each other by whoever
draws it (scripts/simulasyon/ilce/harita.js), so its weight is the screen's.

Each ilçe is laid in a box 1000 wide or 1000 tall, north up. `geo` is how that
box lies on the ground (metres), so a neighbour's outline (`komsu`, all 39 of
them once, in metres) can be laid round it.

Needs pyarrow, shapely >= 2.1 and numpy. Developer tooling; the app reads
nothing of this yet.
"""
import io, json, math, os, re, sys, tempfile, urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pyarrow as pa, pyarrow.compute as pc, pyarrow.parquet as pq
import shapely
from shapely import affinity
from shapely.geometry import MultiPolygon, Polygon
from shapely.ops import unary_union

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'scripts', 'simulasyon', 'ilce', 'ilceler.json')
HOST = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
CACHE = os.path.join(tempfile.gettempdir(), 'istanbulite-ilce')
X0, X1, Y0, Y1 = 27.9, 29.95, 40.75, 41.65   # İstanbul
SIZE, TOL, DEPTH = 1000, 11, 34

IDS = {'Gaziosmanpaşa': 'gop'}
# What people call the place, where that is not the official mahalle. A DRAFT,
# written from general knowledge and not yet read by anybody who lives there.
# A mahalle nobody is grouped with keeps its own name.
SEMT = {
    'beyoglu': {
        'Taksim': 'kocatepe sehit-muhtar katip-mustafa-celebi', 'Gümüşsuyu': 'gumussuyu omer-avni',
        'Cihangir': 'cihangir kilicali-pasa purtelas-hasan-efendi', 'Çukurcuma': 'firuzaga kuloglu',
        'Galata': 'bereketzade sahkulu mueyyedzade', 'Karaköy': 'kemankes-karamustafa-pasa arap-cami emekyemez',
        'Tophane': 'hacimimi tomtom', 'Asmalımescit': 'asmali-mescit huseyinaga evliya-celebi',
        'Tarlabaşı': 'bulbul kalyoncu-kullugu kamer-hatun cukur bostan', 'Dolapdere': 'yenisehir haciahmet',
        'Kasımpaşa': 'bedrettin camiikebir catma-mescit istiklal kadi-mehmet-efendi kucuk-piyale kulaksiz sururi-mehmet-efendi yahya-kahya',
        'Okmeydanı': 'fetihtepe piyalepasa kaptanpasa', 'Hasköy': 'kececi-piri piri-pasa',
    },
    'kadikoy': {'Moda': 'caferaga', 'Çarşı': 'osmanaga', 'Yeldeğirmeni': 'rasimpasa', 'Kızıltoprak': 'zuhtupasa'},
    'fatih': {
        'Sultanahmet': 'sultan-ahmet cankurtaran kucuk-ayasofya binbirdirek alemdar molla-fenari', 'Sirkeci': 'hocapasa hobyar',
        'Eminönü': 'rustempasa tahtakale saridemir sururi mercan taya-hatun', 'Beyazıt': 'beyazit kalenderhane',
        'Laleli': 'kemalpasa mimar-kemalettin mesihpasa balabanaga', 'Süleymaniye': 'suleymaniye hoca-giyasettin molla-husrev demirtas',
        'Unkapanı': 'yavuz-sinan haci-kadin', 'Kumkapı': 'katip-kasim muhsine-hatun nisanca sehsuvar-bey mimar-hayrettin sarac-ishak emin-sinan',
        'Balat': 'balat ayvansaray', 'Çarşamba': 'yavuz-sultan-selim', 'Çapa': 'seyyid-omer sehremini', 'Fındıkzade': 'molla-gurani',
        'Karagümrük': 'karagumruk dervis-ali atikali', 'Fatih Merkez': 'ali-kuscu iskenderpasa hirka-i-serif aksemsettin',
        'Haseki': 'haseki-sultan', 'Kocamustafapaşa': 'koca-mustafapasa sumbul-efendi',
    },
}
TR = str.maketrans('çğıöşüâîûÇĞİÖŞÜÂ', 'cgiosuaiucgiosua')
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.translate(TR).lower()).strip('-')


class Remote(io.RawIOBase):
    """A file on the bucket, read a range at a time."""
    def __init__(self, key):
        self.url, self.pos = HOST + key, 0
        self.size = int(urllib.request.urlopen(urllib.request.Request(self.url, method='HEAD'), timeout=30).headers['Content-Length'])
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.pos
    def seek(self, o, w=0):
        self.pos = o if w == 0 else self.pos + o if w == 1 else self.size + o
        return self.pos
    def read(self, n=-1):
        n = self.size - self.pos if n < 0 else n
        if not n: return b''
        req = urllib.request.Request(self.url, headers={'Range': f'bytes={self.pos}-{self.pos + n - 1}'})
        b = urllib.request.urlopen(req, timeout=90).read()
        self.pos += len(b)
        return b


def read_part(key):
    f = pq.ParquetFile(Remote(key), pre_buffer=True)
    at = {f.metadata.schema.column(i).path: i for i in range(f.metadata.num_columns)}
    keep = []
    for g in range(f.metadata.num_row_groups):
        s = {k: f.metadata.row_group(g).column(at['bbox.' + k]).statistics for k in ('xmin', 'xmax', 'ymin', 'ymax')}
        if s['xmin'].min < X1 and s['xmax'].max > X0 and s['ymin'].min < Y1 and s['ymax'].max > Y0:
            t = f.read_row_group(g, columns=['region'])
            if pc.sum(pc.equal(t['region'], 'TR-34')).as_py():
                t = f.read_row_group(g, columns=['region', 'subtype', 'class', 'names', 'geometry'])
                keep.append(t.filter(pc.equal(t['region'], 'TR-34')))
    return pa.concat_tables(keep) if keep else None


def source():
    path = os.path.join(CACHE, 'tr34.parquet')
    if not os.path.exists(path):
        ls = lambda p, d='': urllib.request.urlopen(f'{HOST}?list-type=2&prefix={p}{d}', timeout=30).read().decode()
        rel = sorted(re.findall(r'<Prefix>(release/[^<]+/)</Prefix>', ls('release/', '&delimiter=/')))[-1]
        keys = re.findall(r'<Key>([^<]+)', ls(rel + 'theme=divisions/type=division_area/'))
        with ThreadPoolExecutor(8) as ex:
            t = pa.concat_tables([x for x in ex.map(read_part, keys) if x is not None])
        os.makedirs(CACHE, exist_ok=True)
        pq.write_table(t, path)
        print(rel, t.num_rows, 'areas')
    return [r for r in pq.read_table(path).to_pylist() if r['class'] == 'land']


# Metres round the middle of the city: near enough to true over 150 km.
LAT0, LON0 = 41.05, 29.0
KX, KY = 111320 * math.cos(math.radians(LAT0)), 111132
metres = lambda g: shapely.transform(g, lambda a: np.column_stack(((a[:, 0] - LON0) * KX, -(a[:, 1] - LAT0) * KY)))

polys = lambda g: [p for p in shapely.get_parts(g) if p.geom_type == 'Polygon' and p.area > 0]
ring = lambda r: [round(v) for xy in list(r.coords)[:-1] for v in xy]


def flat(g, least):
    """A shape as rings of whole numbers; an even-odd path when drawn."""
    out = []
    for p in polys(g):
        if p.area < least: continue
        out.append(ring(p.exterior))
        out += [ring(h) for h in p.interiors if Polygon(h).area >= least]
    return out


def side(land):
    """The band every edge of the land sweeps on its way down by DEPTH."""
    quads = []
    for p in polys(land):
        for r in [p.exterior, *p.interiors]:
            c = np.asarray(r.coords)
            for (ax, ay), (bx, by) in zip(c[:-1], c[1:]):
                q = Polygon([(ax, ay), (bx, by), (bx, by + DEPTH), (ax, ay + DEPTH)])
                if q.is_valid and q.area > 0: quads.append(q)
    return unary_union(quads).difference(land.buffer(-1))


def spot(p):
    """Where a name goes: the middle and radius of the largest circle inside."""
    c = shapely.maximum_inscribed_circle(p, tolerance=2)
    return [round(c.coords[0][0]), round(c.coords[0][1]), round(c.length)]


def tidy_name(n):
    n = re.sub(r'\s+(Mahalle(si)?|Mahalesi|Mah\.)(\s+7 sokak)?$', '', n)
    return 'Yeni Mahalle' if n in ('Yeni', '') else n


def is_mahalle(r):
    n = r['names']['primary']
    if r['subtype'] in ('county', 'region', 'locality'): return False
    return bool(re.search(r'Mahal|Organize Sanayi|^Çiftlikköy$', n))


def main():
    rows = source()
    for r in rows: r['g'] = metres(shapely.make_valid(shapely.from_wkb(r['geometry'])))
    cities = [r for r in rows if r['subtype'] == 'county']
    parts = [r for r in rows if is_mahalle(r)]
    ilceler = {}
    for c in cities:
        name = c['names']['primary'].replace('Kâğıthane', 'Kağıthane')
        inside = [p for p in parts if c['g'].contains(p['g'].representative_point())]
        # Smallest first, so where two claim the same ground the small one has it.
        inside.sort(key=lambda p: p['g'].area)
        x0, y0, x1, y1 = c['g'].bounds
        k = SIZE / max(x1 - x0, y1 - y0)
        box = lambda g: affinity.affine_transform(g, [k, 0, 0, k, -x0 * k, -y0 * k])
        faces, taken = [], Polygon()
        for p in inside:
            g = shapely.set_precision(box(p['g']).difference(taken), 0.05)
            taken = unary_union([taken, g])
            faces.append(MultiPolygon(polys(g)))
        faces = shapely.coverage_clean(np.array(faces, dtype=object), gap_width=1.5)
        slim = shapely.coverage_simplify(faces, TOL)
        land = unary_union([shapely.make_valid(s) for s in slim])
        land = MultiPolygon([p for p in polys(land) if p.area > 60])
        ms, shapes = [], []
        for p, s in zip(inside, slim):
            body = max(polys(s), key=lambda q: q.area, default=None)
            if body is None: print('  no face left:', name, p['names']['primary']); continue
            n = tidy_name(p['names']['primary'])
            ms.append({'id': slug(n), 'ad': n, 'd': flat(s, 25), 'c': spot(body)})
            shapes.append((ms[-1], s))
        iid = IDS.get(name, slug(name))
        shape = {m['id']: s for m, s in shapes}
        named = set()
        semt = []
        for ad, ids in SEMT.get(iid, {}).items():
            ids = ids.split()
            missing = [i for i in ids if i not in shape]
            if missing: print('  semt', iid, ad, 'names no mahalle here:', missing)
            ids = [i for i in ids if i in shape]
            named.update(ids)
            g = unary_union([shapely.make_valid(shape[i]) for i in ids])
            semt.append({'id': slug(ad), 'ad': ad, 'd': flat(g, 25), 'c': spot(max(polys(g), key=lambda q: q.area))})
        if semt:
            semt += [m for m in ms if m['id'] not in named]
            semt.sort(key=lambda m: m['ad'])
        ms.sort(key=lambda m: m['ad'])
        # The neighbours the phone shows round it, and where each one's name
        # has room: the middle of the part of it that is on the screen.
        w, h = (x1 - x0) * k, (y1 - y0) * k
        win = shapely.box(w / 2 - 540, h / 2 - 600, w / 2 + 540, h / 2 + 560)
        away = land.buffer(30)
        near = []
        for o in cities:
            if o is c or not o['g'].intersects(c['g'].buffer(700 / k)): continue
            for p in sorted(polys(box(o['g']).intersection(win).difference(away)), key=lambda q: -q.area)[:1]:
                if p.area > 6000: near.append([IDS.get(o['names']['primary'], slug(o['names']['primary'])), *spot(p)])
        ilceler[iid] = {
            'yakin': near, **({'semt': semt} if semt else {}),
            'ad': name, 'w': round((x1 - x0) * k), 'h': round((y1 - y0) * k),
            'geo': [round(x0), round(y0), round(k, 6)],
            'yan': flat(side(land), 20), 'kara': flat(land, 60), 'm': ms,
        }
    # Everybody's outline once, for the ground round an open ilçe.
    whole = shapely.coverage_simplify([shapely.set_precision(c['g'], 1) for c in cities], 140)
    komsu = {IDS.get(n, slug(n)): flat(g, 40000) for n, g in ((c['names']['primary'].replace('Kâğıthane', 'Kağıthane'), g) for c, g in zip(cities, whole))}
    data = {'kaynak': '© OpenStreetMap, Overture Maps', 'depth': DEPTH, 'ilce': dict(sorted(ilceler.items())), 'komsu': komsu}
    os.makedirs(os.path.dirname(os.path.abspath(OUT)), exist_ok=True)
    json.dump(data, open(OUT, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(len(ilceler), 'ilçe,', sum(len(i['m']) for i in ilceler.values()), 'mahalle,', round(os.path.getsize(OUT) / 1024), 'KB')


main()
