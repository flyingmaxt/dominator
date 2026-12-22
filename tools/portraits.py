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
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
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


# Hair, brows and eyes in colors people have, and how light the skin is on the
# cheek. One line a body: hair, cheek, grey in the hair, beard shadow, brow.
LOOKS = [
    ((104, 74, 52), (198, 146, 117), 0, .5, 8), ((34, 28, 26), (100, 68, 51), 0, .5, 8),
    ((140, 98, 62), (200, 150, 124), 0, 0, 1), ((38, 29, 25), (120, 78, 58), 0, 0, 10),
    ((66, 48, 38), (196, 141, 116), .1, .9, 12), ((40, 31, 29), (198, 150, 118), 0, .15, 4),
    ((84, 74, 68), (196, 148, 119), .5, 0, 1), ((104, 64, 42), (196, 145, 120), 0, 0, 10),
    ((62, 44, 34), (186, 134, 104), 0, .8, 4), ((176, 128, 82), (202, 152, 128), 0, 0, 1),
    ((44, 39, 37), (98, 65, 48), .25, .7, 12), ((38, 30, 29), (192, 143, 112), 0, 0, 10),
    ((106, 97, 89), (197, 140, 116), .55, 1, 12), ((48, 34, 28), (112, 73, 54), 0, 0, 10),
    ((128, 94, 62), (201, 146, 119), 0, .4, 4), ((44, 32, 27), (128, 85, 64), 0, 0, 1),
    ((88, 76, 67), (196, 142, 115), .3, 1, 8)]
IRIS = {'brown': (96, 60, 38), 'darkbrown': (62, 40, 28), 'blackbrown': (46, 32, 25),
        'blue': (98, 124, 146), 'green': (108, 116, 82), 'grey': (122, 130, 134)}


def seams(m, size):
    """How far each texel lies from a cut in the texture where the hair itself
    goes on, in 1024ths of the picture."""
    f, flat = m['faces'], Image.new('L', (1024, 1024), 255)
    _, weld = np.unique(np.round(m['pos'], 3), axis=0, return_inverse=True)
    weld = weld.ravel()
    draw, seen = ImageDraw.Draw(flat), {}
    for a, b in np.concatenate([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]):
        seen.setdefault((min(weld[a], weld[b]), max(weld[a], weld[b])), set()).add((min(a, b), max(a, b)))
    for sides in seen.values():
        if len(sides) > 1:
            for a, b in sides:
                draw.line([(m['uv'][i, 0] * 1024, (1 - m['uv'][i, 1]) * 1024) for i in (a, b)], fill=0)
    return np.asarray(Image.fromarray(distance_transform_edt(np.array(flat) > 0).astype('f4')).resize(size))


def tinted(im, dye, color, grey, own, away, k):
    """Hair in a natural color: the strands' light and dark, and that color
    under the clear edges too, which thin out strand by strand."""
    alpha = np.array(im.convert('RGBA'))[..., 3].astype(float)
    if own == 1:
        # The long hair's picture is black, not clear, between the strands.
        alpha *= np.clip(np.array(im.convert('RGB'), float).mean(-1) / 12 - .7, 0, 1)
    solid = alpha > 128
    tone = 0
    for picture, share in ((im, own), (dye, 1 - own)):
        light = np.array(picture.convert('RGB').resize(im.size), float).mean(-1)
        lit = solid & (light > .3 * np.median(light[solid]))
        lo, mid, hi = np.percentile(light[lit], [8, 50, 92])
        t = np.where(light > mid, (light - mid) / max(hi - mid, 4), (light - mid) / max(mid - lo, 4))
        tone = tone + share * np.clip(t, -2.2, 1.8) * (.4 if own == .3 else 1)
    # Lighter strands run warmer.
    rgb = np.array(color) * (1 + tone[..., None] * np.array([.27, .24, .2]))
    if grey:
        # A few white strands, or most of them.
        white = np.clip(tone * .5 + grey * 1.9 - .7, 0, 1)[..., None] * (.35 + .5 * min(1, grey / .5))
        rgb = rgb * (1 - white) + np.array([168, 164, 158]) * (1 + .14 * tone[..., None]) * white
    rgb[alpha < 24] = np.array(color) * .85
    inside = distance_transform_edt(np.pad(solid, 1, constant_values=True))[1:-1, 1:-1] * 1024 / im.width
    rng = np.random.default_rng(k)
    fine = np.asarray(Image.fromarray(rng.random((im.height // (3 if 0 < own < 1 else 60), im.width // 3)).astype('f4')).resize(im.size, Image.Resampling.BICUBIC))
    thin = np.clip(inside / 9 + (fine - .5) * 1.1, .12, 1)
    # Tight curls are a mass of small pieces, not strands with ends.
    alpha *= np.where((away < 14) | (own == .3), 1, thin)
    return Image.fromarray(np.concatenate([np.clip(rgb, 0, 255), alpha[..., None]], -1).astype('uint8'), 'RGBA')


def complexion(skin, cheek, beard, k):
    """The skin brought to a natural lightness, with blood in the cheeks, nose
    and ears, and a shaved beard's shadow. Works on the whole texture."""
    n = skin.width
    a = np.array(skin.convert('RGB'), float)
    x, y = np.meshgrid((np.arange(n) / n - .64) / .36, (np.arange(n) / n - .18) / .68)
    was = a[(x > .45) & (x < .62) & (np.abs(np.abs(y - .497) - .1) < .03)].mean(0)
    a *= np.array(cheek) / was
    # Keep the pores and freckles; ease the painted highlights off.
    over = np.clip(a / np.array(cheek) - 1.04, 0, None)
    a -= .55 * over * np.array(cheek)

    def spot(cx, cy, rx, ry):
        return np.exp(-(((x - cx) / rx)**2 + ((y - cy) / ry)**2))
    blood = spot(.665, .385, .065, .05) + spot(.665, .609, .065, .05) + .8 * spot(.63, .497, .045, .03) + .7 * (spot(.57, .275, .1, .05) + spot(.57, .72, .1, .05))
    a *= 1 - np.clip(blood, 0, 1)[..., None] * np.array([.0, .1, .085])
    if beard:
        rng = np.random.default_rng(50 + k)
        # Round the mouth and chin and up the jaw to the ears.
        chin = 1 / (1 + np.exp(np.clip(((x - .87) / .2)**2 + ((y - .497) / .21)**2 - 1, -9, 9) * 5))
        lips = np.exp(-(((x - .755) / .055)**4 + ((y - .497) / .052)**4))
        area = np.clip(chin - 1.2 * lips, 0, 1) * (x > .64) * (1 / (1 + np.exp(np.clip((.68 - x) * 40, -30, 30))))
        speck = np.asarray(Image.fromarray(rng.random((n // 2, n // 2)).astype('f4')).resize((n, n), Image.Resampling.BILINEAR))
        a *= 1 - beard * area[..., None] * (.09 + .3 * np.clip(speck - .45, 0, 1))[..., None] * np.array([1.1, 1, .88])
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))


def iris_of(image, color):
    """Irises in real colors with a dark rim, and whites that are not white."""
    # The see-through front of the eye has a clear corner of its own.
    clear = np.array(image.convert('RGBA'))[..., 3:]
    a = np.array(image.convert('RGB'), float)
    y, x = np.mgrid[:512, :512]
    a *= [.86, .82, .79]
    for cx, cy in [(149, 362), (362, 149)]:
        r = np.hypot(x - cx, y - cy)
        ring, whole = (r > 20) & (r < 56), r < 61
        light = a.mean(-1)
        tone = np.clip(light / light[ring].mean(), .3, 1.7)
        rim = 1 - .55 * np.clip((r - 44) / 14, 0, 1)
        new = np.array(color) * (tone * rim)[..., None]
        soft = np.clip((62 - r) / 4, 0, 1)[..., None]
        a = np.where(whole[..., None], a * (1 - soft) + new * soft, a)
        a[r < 19] = 9
        # The ball turns away and lies in the lids' shade towards its edge.
        a *= 1 - .34 * np.clip((r - 74) / 60, 0, 1)[..., None] * (r < 150)[..., None]
        glint = .9 * np.exp(-((x - cx + 18)**2 + (y - cy + 18)**2) / 26)
        a = a * (1 - glint[..., None]) + 250 * glint[..., None]
    return Image.fromarray(np.concatenate([np.clip(a, 0, 255).astype('uint8'), clear], -1), 'RGBA')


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
    # Vertices brought up from different heights make a crooked ring: even it out.
    for k in (0, 1):
        ring = leg[(side == k) & (p[leg, 1] < height + 1e-6)]
        d = p[ring][:, [0, 2]] - axis[k]
        turn, far = np.arctan2(d[:, 1], d[:, 0]), np.hypot(*d.T)
        waves = np.stack([np.ones(len(ring))] + [f(n * turn) for n in range(1, 4) for f in (np.cos, np.sin)], 1)
        far = waves @ np.linalg.lstsq(waves, far, rcond=None)[0]
        p[np.ix_(ring, [0, 2])] = axis[k] + np.stack([np.cos(turn), np.sin(turn)], 1) * far[:, None]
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
    joint = {n: mh.joint(p, mh.mh[mh.HEAD[n]]['head']) for n in ('neck', 'thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'foot.L', 'foot.R')}
    knee = (joint['shin.L'][1] + joint['shin.R'][1]) / 2
    hemline = knee + (.95 if v['gender'] > .5 else 1.4)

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
    if not female:
        # The inside of the collar stood up over its front edge as a small tab.
        q, (u, w) = suit['pos'], mh.fit(meta, data, p)['uv'].T
        middle = np.abs(u - .559) < .015
        q[middle & (w > .9315) & (w < .937), 1] = q[middle & (np.abs(w - .928) < .001), 1].min() - .1
    if shorts:
        bare = np.unique(suit['faces'][~shirt])
        hem(suit, ~shirt, hemline, .09 if v['gender'] > .5 else .05, legs(hemline))
        # Short legs hang from the thigh. They never bend with the knee.
        for side in 'LR':
            a, b = (mh.NAMES.index(n + side) for n in ('thigh.', 'shin.'))
            suit['w'][:, a] += suit['w'][:, b]
            suit['w'][:, b] = 0
            # The hem moves as one ring.
            near = np.unique(suit['faces'][np.isin(suit['src'][suit['faces']][:, 0], suit['src'][bare])])
            near = near[suit['pos'][near, 0] * (1 if side == 'L' else -1) > 0]
            own = np.clip(1.3 - (suit['pos'][near, 1] - hemline) / 1.4, 0, 1)[:, None]
            suit['w'][near] *= 1 - own
            suit['w'][near, a] += own[:, 0]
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
    color, cheek, grey, beard, brow = LOOKS[k]
    skin = complexion(mh.tex(mh.SKIN[v['skin']]), cheek, beard, k)
    face_rect, body_rect, hand_rect = (0, 0, 560, 1024), (560, 0, 464, 560), (1666, 330, 380, 220)
    tile(skin.crop((.64 * skin.width, .18 * skin.height, skin.width, .86 * skin.height)), face_rect)
    tile(skin, body_rect)
    # Both hands use one, sharper picture of a hand.
    n = skin.width
    # Their skin was photographed paler than the arms it joins.
    dots = np.array(skin, float)
    wrist = mh.W[:, [mh.NAMES.index('forearm.L'), mh.NAMES.index('hand.L')]][ids].min(1) > .15
    at = mh.base['uvs'].reshape(-1, 2)[ui][wrist]
    tone = [dots[((1 - w[:, 1]) * n).astype(int).clip(0, n - 1), (w[:, 0] * n).astype(int)].mean(0) for w in (at[at[:, 1] > .3], at[at[:, 1] < .2])]
    palm = np.array(skin.crop((round(.356 * n), round(.797 * n), round(.559 * n), n)), float)
    tile(Image.fromarray(np.clip(palm * (.15 + .85 * tone[0] / tone[1]), 0, 255).astype('uint8')), hand_rect)

    def skinned(coords, face, w):
        uv = mh.remap(coords, body_rect)
        uv[face] = mh.remap((coords[face] - [.64, .14]) / [.36, .68], face_rect)
        # A leg's end lies among the fingers in the picture.
        arm = w[:, [i for i, b in enumerate(mh.NAMES) if b[:2] in ('f2', 'f3', 'f4', 'f5') or b.split('.')[0] in ('forearm', 'hand', 'thumb', 'thumbtip', 'thumbd')]].sum(1) > .5
        u, up = coords.T
        hand = ~face & arm & (u > .356) & (u < .768) & (up < .2)
        own = np.stack([np.where(u > .5625, 1.124 - u, u), up], 1)
        uv[hand] = mh.remap((own[hand] - [.356, 0]) / [.203, .203], hand_rect)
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
        m['uv'] = skinned(m['uv'], face, m['w'])
        parts.append(m)
    else:
        parts.append(dict(pos=p[ids], nrm=mh.normals(p)[ids], w=mh.W[ids],
                          uv=skinned(mh.base['uvs'].reshape(-1, 2)[ui], np.isin(ui, head_uvs), mh.W[ids]),
                          faces=inv.reshape(-1, 4)[:, [0, 1, 2, 0, 2, 3]].reshape(-1, 3)))
    opaque_count = sum(len(m['faces']) for m in parts)
    hair = mh.HAIR[v['hair']]
    im = mh.tex(hair['material']['diffuse'])
    dye = mh.tex(hair['material']['diffuse'].replace('.png', '_dye.png'))
    # The blunt bob's own picture has the light of a studio painted in.
    away = seams(mh.fit(*mh.load('proxies/' + Path(hair['file']).stem + '.pack'), p), im.size)
    im = tinted(im, dye, color, grey, {'blunt': 0, 'long01': 1, 'afro01': .3}.get(next((n for n in ('blunt', 'long01', 'afro01') if n in hair['file']), ''), .6), away, k)
    add(Path(hair['file']).stem, (1024, 0, 632, 552), im)
    # Hair hangs from the head and lies on the back. It never lifts with an arm.
    chest = mh.NAMES.index('chest')
    for i, b in enumerate(mh.NAMES):
        if b.split('.')[0] in ('shoulder', 'upperarm', 'forearm'):
            parts[-1]['w'][:, chest] += parts[-1]['w'][:, i]
            parts[-1]['w'][:, i] = 0
    eye = next(e for e in mh.CAT['eyes'] if e['id'] == v.get('eyes', 'brown'))
    iris = iris_of(mh.tex(eye['material']['diffuse'], (512, 512)), IRIS[eye['id']])
    add('eyes_low-poly' if crowd else 'eyes_high-poly', (1666, 2, 124, 124), iris)
    brow = 'eyebrows_eyebrow%03d' % brow
    arr = np.array(mh.tex(mh.load('proxies/' + brow + '.pack')[0]['material']['diffuse']).convert('RGBA'))
    # Brows are a shade darker than light hair and never quite black.
    arr[..., :3] = np.clip(np.array(color) * (.66 if sum(color) > 240 else .9) + 8, 0, 255)
    arr[..., 3] = arr[..., 3] * .92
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
