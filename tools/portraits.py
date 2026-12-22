"""Build the people's two surfaces: near (portraits-data.js) and crowd (the
geometry and atlases in data.js, whose skeletons people.py has written). Use
the same CC0 ara3d-data@1.3.1 assets and Python dependencies as people.py.
    python3 -I tools/portraits.py package/assets [near] [crowd]
Both wear the same clothes, cut from the same garment meshes, and share bind
skeletons, proportions, ticket indices and the atlas layout.
"""
import base64
import gzip
import io
import json
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
import people as mh

faces = mh.base['faceVerts'].reshape(-1, 4)
uvfaces = mh.base['faceUVs'].reshape(-1, 4)
links = coo_matrix((np.ones(uvfaces.size), (np.repeat(np.arange(len(faces)), 4),
                                          uvfaces.ravel()))).tocsr()
_, islands = connected_components(links @ links.T, directed=False)
head_uvs = np.unique(uvfaces[islands == islands[0]])


def shade(pos, nrm, triangles):
    """Contact shade from the surfaces within 17 cm: each vertex stands for a
    small disc of its neighbouring triangles, thinned where they are dense."""
    tri = pos[triangles]
    cross = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    area = np.linalg.norm(cross, axis=1) / 2
    mid, face = tri.mean(1), cross / np.maximum(2 * area, 1e-12)[:, None]
    # Pool the triangles in 1.2 cm cells, split by the way they face.
    cell = np.concatenate([np.floor(mid / .012), np.round(face * .8)], 1).astype(int)
    _, inv = np.unique(cell, axis=0, return_inverse=True)
    inv = inv.ravel()
    total = np.maximum(np.bincount(inv, area), 1e-12)
    centre, normal = [np.stack([np.bincount(inv, area * a[:, k]) for k in range(3)], 1) / total[:, None] for a in (mid, face)]
    normal /= np.maximum(np.linalg.norm(normal, axis=1, keepdims=True), 1e-9)
    tree = cKDTree(centre)
    dark = np.zeros(len(pos))
    for a in range(0, len(pos), 1500):
        near = tree.query_ball_point(pos[a:a + 1500] + .003 * nrm[a:a + 1500], .17)
        who = np.repeat(np.arange(len(near)), [len(q) for q in near]) + a
        j = np.concatenate([np.array(q, int) for q in near])
        d = centre[j] - pos[who]
        far = np.maximum(np.linalg.norm(d, axis=1), .004)
        d /= far[:, None]
        up = np.clip((d * nrm[who]).sum(1) - .06, 0, 1)
        flat = np.abs((d * normal[j]).sum(1))
        w = total[j] * up * flat / (np.pi * far**2 + total[j]) * (1 - far / .17)
        dark += np.bincount(who, w, len(pos))
    return np.round(255 - 165 * np.clip(1 - np.exp(-1.25 * dark), 0, 1)).astype('uint8')


def garment(im, female, colors, k, shirt):
    # Preserve the fabric grain, stitching and photographed folds. Shirt and
    # denim occupy different UV islands, with the women's cuffs at the right.
    rgb = np.array(im.convert('RGB'))
    luma = np.array(im.convert('L'), float)
    y, x = np.mgrid[:im.height, :im.width]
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


# Bare legs below the knee. The rest wear jeans.
SHORTS = (0, 2, 5, 8, 10, 11, 14, 15)


def pieces(m):
    """Which faces and texels of a garment belong to the shirt."""
    f = m['src'][m['faces']]
    n = f.max() + 1
    rows = np.repeat(np.arange(len(f)), 3)
    g = coo_matrix((np.ones(f.size), (rows, f.ravel())), shape=(len(f), n)).tocsr()
    _, label = connected_components(g @ g.T, directed=False)
    top = m['w'][:, [i for i, b in enumerate(mh.NAMES) if b.split('.')[0] in ('spine', 'chest', 'neck', 'shoulder', 'upperarm', 'forearm')]].sum(1)[m['faces']].mean(1)
    size = np.bincount(label)
    shirt = (np.bincount(label, top) / size > .35)[label]
    mask = np.zeros((1024, 1024), int)
    for ys, xs, i, _ in mh.raster(m['faces'], m['uv'], 1024):
        mask[ys, xs] = 1 if shirt[i] else 2
    # Carry each piece a few texels past its seams.
    known = np.argwhere(mask > 0)
    rest = np.argwhere(mask == 0)
    _, j = cKDTree(known).query(rest)
    mask[tuple(rest.T)] = mask[tuple(known[j].T)]
    return shirt, mask == 1


def hem(m, faces, height, out, axis, taper=2.2):
    """Cut the given faces off level at a height (dm) and open the edge a little."""
    p = m['pos']
    low = p[:, 1] < height
    drop = faces & low[m['faces']].all(1)
    m['faces'] = m['faces'][~drop]
    leg = np.unique(m['faces'][faces[~drop]])
    leg = leg[p[leg, 1] < height + taper]
    side = np.where(p[leg, 0] > 0, 0, 1)
    centre = axis[side]
    p[leg, 1] = np.maximum(p[leg, 1], height)
    d = p[leg][:, [0, 2]] - centre
    d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6)
    p[np.ix_(leg, [0, 2])] += d * (out * np.clip(1 - (p[leg, 1] - height) / taper, 0, 1))[:, None]
    return drop


def thin(m, cell):
    """Merge vertices in a grid, for a small part seen from far off."""
    key = np.concatenate([np.floor(m['pos'] / cell), np.round(m['nrm'] * .7), np.floor(m['uv'] * 7)], 1).astype(int)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    f = inv[m['faces']]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    n = np.bincount(inv)[:, None]
    for key in ('pos', 'nrm', 'uv', 'w'):
        m[key] = np.stack([np.bincount(inv, a) for a in m[key].T], 1) / n
    m['nrm'] /= np.maximum(np.linalg.norm(m['nrm'], axis=1, keepdims=True), 1e-9)
    m['faces'], m['src'] = np.unique(f, axis=0), m['src'][first]
    return m


def portrait(k, v, crowd=False):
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

    ground = p[:13380, 1].min()
    shorts = k in SHORTS
    joint = {n: mh.joint(p, mh.mh[mh.HEAD[n]]['head']) for n in ('thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'foot.L', 'foot.R')}
    knee = (joint['shin.L'][1] + joint['shin.R'][1]) / 2
    hemline = knee + (.35 if v['gender'] > .5 else 1.25)

    def legs(y):
        # The legs' centre lines at a height, [x, z] left then right.
        out = []
        for s in 'LR':
            a, b = (joint['thigh.' + s], joint['shin.' + s]) if y > knee else (joint['shin.' + s], joint['foot.' + s])
            u = (a[1] - y) / (a[1] - b[1])
            out.append((a + (b - a) * u)[[0, 2]])
        return np.array(out)

    def add(name, rect, image=None, clothing=False):
        meta, data = mh.load('proxies/' + name + '.pack')
        if clothing:
            gone = data['deleteVerts']
            cut[gone[p[gone, 1] > hemline + .3] if shorts and name.startswith('outfit') else gone] = True
        if image is None:
            image = mh.tex(meta['material']['diffuse'])
        tile(image, rect)
        m = mh.fit(meta, data, p)
        m['uv'] = mh.remap(m['uv'], rect)
        parts.append(m)

    female = v['gender'] < .5
    outfit = 'outfit_' + ('female_casualsuit01' if female else 'male_casualsuit04')
    cloth = mh.tex(mh.load('proxies/' + outfit + '.pack')[0]['material']['diffuse'], (1024, 1024))
    meta, data = mh.load('proxies/' + outfit + '.pack')
    shirt, mask = pieces(mh.fit(meta, data, p))
    add(outfit, (1024, 560, 1024, 464), garment(cloth, female, v['outfit'][0]['colors'], k, mask), True)
    suit = parts[-1]
    suit['cloth'] = np.zeros(len(suit['pos']))
    suit['cloth'][np.unique(suit['faces'][shirt])] = 1
    if shorts:
        hem(suit, ~shirt, hemline, .2 if v['gender'] > .5 else .13, legs(hemline))
    add('shoes_' + v.get('shoes', mh.SHOES[k % len(mh.SHOES)]), (560, 560, 464, 464), clothing=True)

    # The sneakers include a tall sock tube which otherwise intersects the
    # tighter denim. Tuck its upper section inside the cuff on both legs.
    if crowd:
        thin(parts[-1], .22)
    shoe = parts[-1]['pos']
    above = shoe[:, 1] - p[:13380, 1].min()
    if shorts:
        # Ankle socks.
        m, top = parts[-1], ground + (1.62 if k % 2 else 1.42)
        m['faces'] = m['faces'][~(m['pos'][:, 1] > top)[m['faces']].all(1)]
        m['pos'][:, 1] = np.minimum(m['pos'][:, 1], top)
    for side in () if shorts else (-1, 1):
        sock = (above > 1.15) & (shoe[:, 0] * side > 0)
        if sock.any():
            for axis in (0, 2):
                centre = shoe[sock, axis].mean()
                shoe[sock, axis] = centre + (shoe[sock, axis] - centre) * .56

    # Retain the full face, neck and hands. Drop hidden surfaces inside the
    # clothes, preserving the skin under cuffs and the edge of the collar.
    lower = mh.base['regions'][faces] >= 7
    if shorts:
        lower &= p[faces][:, :, 1] > hemline + .3
    keep = ~cut[faces].all(axis=1) & ~lower.any(axis=1)
    pairs, inv = np.unique(np.stack((faces[keep], uvfaces[keep]), axis=-1).reshape(-1, 2),
                           axis=0, return_inverse=True)
    ids, ui = pairs.T
    skin = mh.tex(mh.SKIN[v['skin']])
    face_rect, body_rect = (0, 0, 560, 1024), (560, 0, 464, 560)
    tile(skin.crop((.64 * skin.width, .18 * skin.height, skin.width, .86 * skin.height)), face_rect)
    tile(skin, body_rect)

    def skinned(coords, face):
        uv = mh.remap(coords, body_rect)
        uv[face] = mh.remap((coords[face] - [.64, .14]) / [.36, .68], face_rect)
        return uv
    if crowd:
        # The low body, less whatever the clothes hide.
        meta, data = mh.load('proxies/body_%s.pack' % ('female1605' if female else 'male1591'))
        m = mh.fit(meta, data, p)
        refs = data['refs'].reshape(-1, 3).astype(int)[m['src']]
        f = m['faces']
        m['faces'] = f[~cut[refs].all(1)[f].all(1)]
        # The head has its own island of the skin texture.
        g = coo_matrix((np.ones(f.size), (np.repeat(np.arange(len(f)), 3), f.ravel()))).tocsr()
        _, label = connected_components(g @ g.T, directed=False)
        head = mh.W[:, mh.NAMES.index('head')]
        amount = np.bincount(label, head[refs].mean(1)[f].mean(1)) / np.bincount(label)
        face = np.zeros(len(m['pos']), bool)
        face[np.unique(f[label == amount.argmax()])] = True
        m['uv'] = skinned(m['uv'], face)
        parts.append(m)
    else:
        parts.append(dict(pos=p[ids], nrm=mh.normals(p)[ids], w=mh.W[ids],
                          uv=skinned(mh.base['uvs'].reshape(-1, 2)[ui], np.isin(ui, head_uvs)),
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
    add('eyes_low-poly' if crowd else 'eyes_high-poly', (1666, 2, 124, 124), Image.fromarray(iris))
    brow = 'eyebrows_eyebrow%03d' % ([1, 4, 1, 3][k % 4])
    image = mh.tex(mh.load('proxies/' + brow + '.pack')[0]['material']['diffuse'])
    arr = np.array(image)
    arr[..., :3] = (87, 59, 43) if k in (5, 6, 13) else (53, 35, 29)
    add(brow, (1664, 136, 384, 192), Image.fromarray(arr))
    if not crowd:
        add('eyelashes_eyelashes01', (1800, 0, 248, 128))
    # Keep only the vertices still in use (the face's keep their order).
    for i, m in enumerate(parts):
        if i == 2 and not crowd:
            continue
        used, inv = np.unique(m['faces'], return_inverse=True)
        m['faces'] = inv.reshape(-1, 3)
        for key in ('pos', 'nrm', 'uv', 'w', 'cloth'):
            if key in m:
                m[key] = m[key][used]

    pos, nrm, uv, weights = [np.concatenate([m[key] for m in parts]) for key in ('pos', 'nrm', 'uv', 'w')]
    offsets = np.cumsum([0] + [len(m['pos']) for m in parts])
    idx = np.concatenate([m['faces'] + offset for m, offset in zip(parts, offsets)])
    cloth = np.concatenate([m.get('cloth', np.zeros(len(m['pos']))) for m in parts]).astype('u1')
    pos = (pos - [0, ground, 0]) * .1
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

    moves = [] if crowd else [
        expression([('mouth-corner-puller', .57)]),
        expression([('mouth-compression', .55), ('eyebrows-left-inner-up', .96), ('eyebrows-right-inner-up', .96)])]
    arrays = [np.round((pos - lo) / (hi - lo) * 65535).astype('<u2'),
              np.round(np.clip(nrm, -1, 1) * 127).astype('i1'),
              np.round(np.clip(uv, 0, 1) * 65535).astype('<u2'),
              bi.astype('u1'), bw.astype('u1'), idx.astype('<u2'), ao, cloth, *moves]
    raw = b''.join(a.tobytes() + bytes(-a.nbytes % 4) for a in arrays)
    image = io.BytesIO()
    if crowd:
        # Half size, the colour carried under the transparent hair edges.
        atlas = atlas.resize((1024, 512), Image.Resampling.LANCZOS)
        atlas.save(image, 'WEBP', quality=80, method=6)
        return dict(vertices=len(pos), indices=int(idx.size), lo=lo.round(6).tolist(), hi=hi.round(6).tolist(), raw=raw, atlas=image.getvalue())
    atlas.save(image, 'WEBP', quality=83, method=5)
    return dict(vertices=len(pos), indices=idx.size, expressions=2, lo=lo.round(6).tolist(), hi=hi.round(6).tolist(),
                bin=base64.b64encode(gzip.compress(raw, compresslevel=6, mtime=0)).decode(),
                atlas='data:image/webp;base64,' + base64.b64encode(image.getvalue()).decode())


def far(i):
    return portrait(i, mh.VARIANTS[i], True)


def near(i):
    return portrait(i, mh.VARIANTS[i])


def write_crowd(folder):
    """Swap the crowd's surfaces in data.js, keeping people.py's skeletons."""
    source = (folder / 'data.js').read_text()
    info = json.loads(source.split('export const info=', 1)[1].split('\n', 1)[0])
    chunks, atlases, offset = [], [], 0
    for i, m in enumerate(Pool(4).imap(far, range(len(mh.VARIANTS)))):
        raw, atlas = m.pop('raw'), m.pop('atlas')
        print('crowd', i, m['vertices'], m['indices'] // 3, len(raw), len(atlas), flush=True)
        info['variants'][i].update(m, offset=offset, shaded=1)
        chunks.append(raw)
        offset += len(raw)
        atlases.append("'data:image/webp;base64," + base64.b64encode(atlas).decode() + "'")
    (folder / 'data.js').write_text(
        '// Generated by tools/people.py and tools/portraits.py from CC0 MakeHuman data. Do not edit.\n'
        'export const info=' + json.dumps(info, separators=(',', ':')) + '\n'
        "export const bin='" + base64.b64encode(b''.join(chunks)).decode() + "'\n"
        'export const atlases=[' + ','.join(atlases) + ']\n')


if __name__ == '__main__':
    folder = Path(__file__).resolve().parents[1] / 'people'
    what = sys.argv[2:] or ['near', 'crowd']
    if 'near' in what:
        models = []
        for i, model in enumerate(Pool(4).imap(near, range(len(mh.VARIANTS)))):
            print(i, model['vertices'], model['indices'] // 3, len(model['bin']), flush=True)
            models.append(model)
        (folder / 'portraits-data.js').write_text(
            '// Generated by tools/portraits.py from CC0 MakeHuman data.\n'
            'export const portraits=' + json.dumps(models, separators=(',', ':')) + '\n')
    if 'crowd' in what:
        write_crowd(folder)
