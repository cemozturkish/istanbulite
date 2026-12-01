#!/usr/bin/env python3
"""
assets/map/istanbul-map-vector-wide.json -- the DESKTOP's İstanbul, as vectors.

The phone's vector map (make-vector-map.py) is traced off the portrait
drawing, which is the landscape one cropped to the middle of the city: on a
desktop window its two cut ends stood in the middle of the screen. The
landscape drawing (assets/map/istanbul-map.png, 5046x2300) runs from beyond
Silivri to beyond Şile, so the desktop is drawn from that instead -- the same
artwork, wider.

It goes through the same vectorizer as the phone's (make-vector-map.py's
`vectorize`), at a scale (SCALE) that makes its lines the same thickness in
pixels as the portrait drawing's, so the two read as one map. The one thing
done differently is how a district's face is found, since the landscape
tracing (assets/map/istanbul-map.svg) was drawn by hand through the middle of
the lines rather than snapped to the faces:

  * the drawing's own flat land faces are taken by TONE (the land gray,
    LAND +- LAND_TOL), split into connected patches, and
  * each patch is given to the traced shape that covers most of it (a patch
    the tracing barely touches is left unclaimed and is drawn as plain land).

So a fill stops exactly at the drawn border, as on the phone. It also writes
the Bosphorus line (`divide`, the phone's VMAP_DIVIDE carried over by the
inverse of the portrait crop's affine, scripts/derive-mobile-map-svg.py) and
the land's bounds, which is all the page needs to cut and place the shores.

    python3 scripts/make-vector-map-wide.py

Same tooling as make-vector-map.py. Re-run whenever istanbul-map.png or its
tracing changes.
"""
import importlib.util, os, re
import xml.etree.ElementTree as ET

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
spec = importlib.util.spec_from_file_location('mvm', os.path.join(HERE, 'make-vector-map.py'))
mvm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mvm)

SRC_PNG = os.path.join(ROOT, 'assets', 'map', 'istanbul-map.png')
SRC_SVG = os.path.join(ROOT, 'assets', 'map', 'istanbul-map.svg')
OUT = os.path.join(ROOT, 'assets', 'map', 'istanbul-map-vector-wide.json')
NS = '{http://www.w3.org/2000/svg}'

# The portrait drawing is the landscape one at ~0.42; the same scale keeps
# every line as many pixels thick as the phone's.
SCALE = 0.42
LAND, LAND_TOL = 217, 25
MIN_PATCH = 30          # px; specks of land tone along a line are not faces
MIN_SHARE = 0.5         # of a patch the winning traced shape has to cover

# The phone's Bosphorus line (project.html, VMAP_DIVIDE), in portrait pixels,
# and the portrait crop's affine (landscape -> portrait).
PHONE_DIVIDE = [[600, -600], [600, 230], [610, 240], [598, 260], [593, 280], [582, 300], [557, 320],
                [542, 340], [535, 360], [534, 380], [557, 400], [578, 420], [564, 440], [552, 460], [552, 500],
                [545, 520], [540, 540], [536, 560], [523, 580], [501, 600], [477, 620], [467, 640], [469, 660],
                [479, 680], [481, 700], [490, 720], [520, 780], [520, 2600]]
AFF_SX, AFF_TX, AFF_SY, AFF_TY = 0.426353, -531.17, 0.417929, 31.53

PATH_TOKEN = re.compile(r'([MmZzCcLlHhVvSsQqTtAa])|(-?\d*\.?\d+(?:[eE][-+]?\d+)?)')


def path_points(d):
    """An M/c/Z path's absolute points (on-curve and control), for voting."""
    pts, cur, cmd, nums = [], np.zeros(2), None, []
    for m in PATH_TOKEN.finditer(d):
        letter, num = m.group(1), m.group(2)
        if letter:
            cmd, nums = letter, []
            continue
        nums.append(float(num))
        if cmd == 'M' and len(nums) == 2:
            cur = np.array(nums); pts.append(cur.copy()); nums = []; cmd = 'L'
        elif cmd == 'c' and len(nums) == 6:
            for j in range(0, 6, 2):
                pts.append(cur + np.array(nums[j:j + 2]))
            cur = cur + np.array(nums[4:6]); nums = []
    return pts


def main():
    src = Image.open(SRC_PNG).convert('L')
    W, H = round(src.width * SCALE), round(src.height * SCALE)
    png = np.array(src.resize((W, H), Image.LANCZOS)).astype(float)

    # The traced shapes, rasterised at the same scale, as one label image.
    shapes, names, kinds = [], {}, {}
    for el in ET.parse(SRC_SVG).iter():
        tag = el.tag.replace(NS, '')
        if tag not in ('polygon', 'path'):
            continue
        nid = el.get('data-neighborhood') or el.get('id')
        if tag == 'polygon':
            v = [float(x) for x in re.split(r'[\s,]+', el.get('points').strip())]
            pts = list(zip(v[0::2], v[1::2]))
        else:
            pts = [tuple(p) for p in path_points(el.get('d'))]
        shapes.append((nid, [(x * SCALE, y * SCALE) for x, y in pts]))
        names[nid] = el.get('data-name')
        kinds[nid] = el.get('class')
    ids = sorted(names)
    traced = np.zeros((H, W), np.int16)
    for nid, pts in shapes:
        im = Image.new('L', (W, H), 0)
        ImageDraw.Draw(im).polygon(pts, fill=1)
        traced[np.array(im, bool)] = ids.index(nid) + 1

    # The flat land faces, by tone, each patch to the shape covering most of it.
    land = np.abs(png - LAND) <= LAND_TOL
    patches, n = ndimage.label(land)
    faces = {}
    for p, sl in enumerate(ndimage.find_objects(patches), 1):
        m = patches[sl] == p
        size = int(m.sum())
        if size < MIN_PATCH:
            continue
        votes = np.bincount(traced[sl][m], minlength=len(ids) + 1)
        votes[0] = 0
        win = int(votes.argmax())
        if not win or votes[win] < size * MIN_SHARE:
            continue
        k = ids[win - 1]
        if k not in faces:
            faces[k] = np.zeros((H, W), bool)
        faces[k][sl] |= m

    out = mvm.vectorize(png, faces, names, kinds,
                        'Generated by scripts/make-vector-map-wide.py from istanbul-map.png. Do not hand-edit.')
    # The Bosphorus, in this drawing's pixels.
    out['divide'] = [[round((x - AFF_TX) / AFF_SX * SCALE, 1), round((y - AFF_TY) / AFF_SY * SCALE, 1)]
                     for x, y in PHONE_DIVIDE]
    ys, xs = np.nonzero(png < 232)
    out['bounds'] = [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]
    mvm.write(out, OUT)


if __name__ == '__main__':
    main()
