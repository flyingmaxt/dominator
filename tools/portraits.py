"""Build Possessed's near people. Use the same CC0 ara3d-data@1.3.1 assets
and Python dependencies as people.py, plus embreex for offline ambient occlusion.
    python3 tools/portraits.py package/assets
The low and near versions share bind skeletons, proportions and ticket indices.
"""
import base64
import gzip
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
import people as mh

faces = mh.base['faceVerts'].reshape(-1, 4)
uvfaces = mh.base['faceUVs'].reshape(-1, 4)
links = coo_matrix((np.ones(uvfaces.size), (np.repeat(np.arange(len(faces)), 4),
                                          uvfaces.ravel()))).tocsr()
_, islands = connected_components(links @ links.T, directed=False)
head_uvs = np.unique(uvfaces[islands == islands[0]])


def shade(pos, nrm, triangles):
    """Cosine-weighted hemisphere sampling. Only opaque meshes cast shadows."""
    scene = EmbreeScene()
    mesh = TriangleMesh(scene, pos[triangles].astype('f'))
    rng = np.random.default_rng(54)
    origin = (pos + .0015 * nrm).astype('f')
    occluded = np.zeros(len(pos))
    for _ in range(48):
        ray = rng.standard_normal(pos.shape)
        ray /= np.linalg.norm(ray, axis=1, keepdims=True)
        ray += nrm
        ray /= np.maximum(np.linalg.norm(ray, axis=1, keepdims=True), 1e-8)
        dist = scene.run(origin, ray.astype('f'), query='DISTANCE')
        occluded += np.maximum(0, 1 - dist / .17)
    return np.round(255 - 165 * occluded / 48).astype('uint8')


def garment(im, female, colors, k):
    # Preserve the fabric grain, stitching and photographed folds. Shirt and
    # denim occupy different UV islands, with the women's cuffs at the right.
    rgb = np.array(im.convert('RGB'))
    luma = np.array(im.convert('L'), float)
    y, x = np.mgrid[:im.height, :im.width]
    shirt = (y < im.height * .405) | (female & (x > im.width * .76))
    # Reuse the plain fabric from the back for the chest area. Coordinates
    # here refer to the 1024-square source, before packing the garment.
    cx, cy = (812, 240) if female else (571, 171)
    patch = (x - cx)**2 + (y - cy)**2 < (82 if female else 65)**2
    luma[patch] = luma[y[patch], x[patch] - (490 if female else 383)]
    # Stripe, plain or heather. Subtle dye variation in the jeans.
    if colors[1] is None:
        if k % 4 == 2:
            h = (939 - x) if female else y
            luma[shirt & (h > 162) & (h < 187)] *= 1.37
        rgb[~shirt] = np.clip(rgb[~shirt] * [.73, 1, .9, 1.14][k % 4], 0, 255)
    for mask, color, contrast in zip([shirt, ~shirt], colors, [1, .48]):
        if color is None:
            continue
        values = luma[mask]
        mid = np.median(values[values > 12])
        folds = np.clip((values - mid) / max(mid, 45), -.82, .68)
        rgb[mask] = np.clip(color + folds[:, None] * (np.array(color) * .75 + 27) * contrast, 0, 255)
    if colors[1] is not None:
        # A small pin badge on the wearer's left chest, rotated with the UVs.
        u, v = (y - 309, 858 - x) if female else (x - 621, y - 161)
        badge = (np.abs(u) < 21) & (np.abs(v) < 12)
        rgb[badge] = [242, 241, 229]
        rgb[badge & (v < -5)] = [32, 48, 86]
        rgb[badge & (np.abs(v - 2) < 2) & (np.abs(u) < 15)] = [61, 69, 85]
    return Image.fromarray(rgb)


def portrait(k, v):
    p = mh.shape(v['gender'], v['weight'], v.get('muscle', .5), v.get('height', .5),
                 v.get('race'), v.get('cup', .5), v.get('girth', 0))
    rng = np.random.default_rng(100 + k)
    for name, amount in [('mouth/mouth-angles-up', rng.uniform(.12, .66)),
                         ('nose/nose-scale-horiz-incr', rng.uniform(-.35, .42)),
                         ('chin/chin-width-incr', rng.uniform(-.45, .5)),
                         ('mouth/mouth-scale-horiz-incr', rng.uniform(-.38, .36)),
                         ('head/head-age-incr', .54 if k in (1, 6, 12, 16) else 0)]:
        i, d = mh.target(name)
        p[i] += d * amount

    atlas = Image.new('RGBA', (2048, 1024))
    parts = []
    cut = np.zeros(len(p), bool)

    def tile(im, rect):
        x, y, w, h = rect
        atlas.paste(im.resize((w, h), Image.Resampling.LANCZOS), (x, y))

    def add(name, rect, image=None, clothing=False):
        meta, data = mh.load('proxies/' + name + '.pack')
        if clothing:
            cut[data['deleteVerts']] = True
        if image is None:
            image = mh.tex(meta['material']['diffuse'])
        tile(image, rect)
        m = mh.fit(meta, data, p)
        m['uv'] = mh.remap(m['uv'], rect)
        parts.append(m)

    female = v['gender'] < .5
    outfit = 'outfit_' + ('female_casualsuit01' if female else 'male_casualsuit04')
    cloth = mh.tex(mh.load('proxies/' + outfit + '.pack')[0]['material']['diffuse'], (1024, 1024))
    add(outfit, (1024, 560, 1024, 464), garment(cloth, female, v['outfit'][0]['colors'], k), True)
    add('shoes_' + v.get('shoes', mh.SHOES[k % len(mh.SHOES)]), (560, 560, 464, 464), clothing=True)

    # The sneakers include a tall sock tube which otherwise intersects the
    # tighter denim. Tuck its upper section inside the cuff on both legs.
    shoe = parts[-1]['pos']
    above = shoe[:, 1] - p[:13380, 1].min()
    for side in (-1, 1):
        sock = (above > 1.15) & (shoe[:, 0] * side > 0)
        if sock.any():
            for axis in (0, 2):
                centre = shoe[sock, axis].mean()
                shoe[sock, axis] = centre + (shoe[sock, axis] - centre) * .56

    # Retain the full face, neck and hands. Drop hidden surfaces inside the
    # clothes, preserving the skin under cuffs and the edge of the collar.
    lower = mh.base['regions'][faces] >= 7
    keep = ~cut[faces].all(axis=1) & ~lower.any(axis=1)
    pairs, inv = np.unique(np.stack((faces[keep], uvfaces[keep]), axis=-1).reshape(-1, 2),
                           axis=0, return_inverse=True)
    ids, ui = pairs.T
    skin = mh.tex(mh.SKIN[v['skin']])
    face_rect, body_rect = (0, 0, 560, 1024), (560, 0, 464, 560)
    tile(skin.crop((.64 * skin.width, .18 * skin.height, skin.width, .86 * skin.height)), face_rect)
    tile(skin, body_rect)
    coords = mh.base['uvs'].reshape(-1, 2)[ui]
    face = np.isin(ui, head_uvs)
    uv = mh.remap(coords, body_rect)
    uv[face] = mh.remap((coords[face] - [.64, .14]) / [.36, .68], face_rect)
    parts.append(dict(pos=p[ids], nrm=mh.normals(p)[ids], w=mh.W[ids], uv=uv,
                      faces=inv.reshape(-1, 4)[:, [0, 1, 2, 0, 2, 3]].reshape(-1, 3)))
    opaque_count = sum(len(m['faces']) for m in parts)
    hair = mh.HAIR[v['hair']]
    im = mh.tex(hair['material']['diffuse'])
    if v.get('hairTint'):
        arr = np.array(im)
        arr[..., :3] = arr[..., :3] * (np.array(v['hairTint']) / 255.)
        im = Image.fromarray(arr)
    add(Path(hair['file']).stem, (1024, 0, 632, 552), im)
    eye = next(e for e in mh.CAT['eyes'] if e['id'] == v.get('eyes', 'brown'))
    # Tiny corneal catchlights in the two iris islands, visible in shade.
    iris = np.array(mh.tex(eye['material']['diffuse'], (512, 512)))
    y, x = np.mgrid[:512, :512]
    for cx, cy in [(152, 360), (360, 152)]:
        glint = .95 * np.exp(-((x - cx + 18)**2 + (y - cy + 18)**2) / 32)
        iris[..., :3] = iris[..., :3] * (1 - glint[..., None]) + 255 * glint[..., None]
    add('eyes_high-poly', (1666, 2, 124, 124), Image.fromarray(iris))
    brow = 'eyebrows_eyebrow%03d' % ([1, 4, 1, 3][k % 4])
    image = mh.tex(mh.load('proxies/' + brow + '.pack')[0]['material']['diffuse'])
    arr = np.array(image)
    arr[..., :3] = (87, 59, 43) if k in (5, 6, 13) else (53, 35, 29)
    add(brow, (1664, 136, 384, 192), Image.fromarray(arr))
    add('eyelashes_eyelashes01', (1800, 0, 248, 128))

    pos, nrm, uv, weights = [np.concatenate([m[key] for m in parts]) for key in ('pos', 'nrm', 'uv', 'w')]
    offsets = np.cumsum([0] + [len(m['pos']) for m in parts])
    idx = np.concatenate([m['faces'] + offset for m, offset in zip(parts, offsets)])
    pos = (pos - [0, p[:13380, 1].min(), 0]) * .1
    bi, bw = mh.top4(np.maximum(weights, 0))
    assert np.allclose(bw.sum(1), 1) and len(pos) < 65536
    ao = shade(pos, nrm, idx[:opaque_count])
    lo, hi = pos.min(0), pos.max(0)
    bw = np.round(bw * 255).astype(int)
    bw[:, 0] += 255 - bw.sum(1)
    # Store expression offsets at 0.1 mm resolution. Only the face and brow
    # pieces move. Clothing and hair contribute long, compressible zero runs.
    def expression(units):
        delta = np.zeros_like(p)
        for race, fraction in v['race'].items():
            for unit, amount in units:
                key, motion = mh.target('expression/units/' + race + '/' + unit)
                delta[key] += motion * fraction * amount
        move = np.zeros_like(pos)
        move[offsets[2]:offsets[3]] = delta[ids]
        meta, data = mh.load('proxies/' + brow + '.pack')
        move[offsets[5]:offsets[6]] = mh.fit(meta, data, p + delta)['pos'] - parts[5]['pos']
        return np.clip(np.round(move * 1000), -127, 127).astype('i1')

    smile = expression([('mouth-corner-puller', .57)])
    tense = expression([('mouth-compression', .55), ('eyebrows-left-inner-up', .96),
                        ('eyebrows-right-inner-up', .96)])
    arrays = [np.round((pos - lo) / (hi - lo) * 65535).astype('<u2'),
              np.round(np.clip(nrm, -1, 1) * 127).astype('i1'),
              np.round(np.clip(uv, 0, 1) * 65535).astype('<u2'),
              bi.astype('u1'), bw.astype('u1'), idx.astype('<u2'), ao, smile, tense]
    raw = b''.join(a.tobytes() + bytes(-a.nbytes % 4) for a in arrays)
    image = io.BytesIO()
    atlas.save(image, 'WEBP', quality=83, method=5)
    return dict(vertices=len(pos), indices=idx.size, expressions=2, lo=lo.round(6).tolist(), hi=hi.round(6).tolist(),
                bin=base64.b64encode(gzip.compress(raw, compresslevel=6, mtime=0)).decode(),
                atlas='data:image/webp;base64,' + base64.b64encode(image.getvalue()).decode())


if __name__ == '__main__':
    dest = Path(__file__).resolve().parents[1] / 'rides/possessed/portraits-data.js'
    models = []
    for i, variant in enumerate(mh.VARIANTS):
        model = portrait(i, variant)
        print(i, model['vertices'], model['indices'] // 3, len(model['bin']), flush=True)
        models.append(model)
    dest.write_text('// Generated by tools/portraits.py from CC0 MakeHuman data.\n'
                    'export const portraits=' + json.dumps(models, separators=(',', ':')) + '\n')
