"""Build the game's people from the Microsoft Rocketbox avatar library (MIT License).

Input: a folder with one folder per character, holding its files from
https://github.com/microsoft/Microsoft-Rocketbox (Assets/Avatars/*/<name>/Export
and /Textures). Only data files are read; nothing in them is run.

    python3 -I tools/avatars.py <folder> [all|<numbers>]

Output in people/: data.js (skeletons, bodies, small pictures) and portraits-data.js
(large pictures with relief, for people close to the camera). One skinned mesh per
person, on the skeleton engine/people.js moves.
"""
import base64
import glob
import gzip
import json
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import fbx  # noqa: E402
import wardrobe  # noqa: E402

OUT = os.path.join(HERE, '..', 'people')
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
KEEP = os.environ.get('KEEP', '')

# The skeleton, as engine/people.js knows it.
BONES = [('hips', None), ('spine', 'hips'), ('chest', 'spine'), ('neck', 'chest'), ('head', 'neck')]
for s in 'LR':
    BONES += [('shoulder.' + s, 'chest'), ('upperarm.' + s, 'shoulder.' + s), ('forearm.' + s, 'upperarm.' + s), ('hand.' + s, 'forearm.' + s),
              ('thigh.' + s, 'hips'), ('shin.' + s, 'thigh.' + s), ('foot.' + s, 'shin.' + s)]
FINGERS = ['f2', 'f3', 'f4', 'f5']
for s in 'LR':
    for f in FINGERS:
        BONES += [(f + '.' + s, 'hand.' + s), (f + 't.' + s, f + '.' + s), (f + 'd.' + s, f + 't.' + s)]
    BONES += [('thumb.' + s, 'hand.' + s), ('thumbtip.' + s, 'thumb.' + s), ('thumbd.' + s, 'thumbtip.' + s)]
NAMES = [b[0] for b in BONES]
AT = {n: i for i, n in enumerate(NAMES)}
PARENT = [AT[p] if p else -1 for _, p in BONES]
# Which of the library's bones carries each of ours.
FROM = {'hips': 'Pelvis', 'spine': 'Spine', 'chest': 'Spine1', 'neck': 'Neck', 'head': 'Head'}
for s in 'LR':
    FROM.update({'shoulder.' + s: s + ' Clavicle', 'upperarm.' + s: s + ' UpperArm', 'forearm.' + s: s + ' Forearm', 'hand.' + s: s + ' Hand',
                 'thigh.' + s: s + ' Thigh', 'shin.' + s: s + ' Calf', 'foot.' + s: s + ' Foot',
                 'thumb.' + s: s + ' Finger0', 'thumbtip.' + s: s + ' Finger01', 'thumbd.' + s: s + ' Finger02'})
    for k, f in enumerate(FINGERS):
        FROM.update({f + '.' + s: '%s Finger%d' % (s, k + 1), f + 't.' + s: '%s Finger%d1' % (s, k + 1), f + 'd.' + s: '%s Finger%d2' % (s, k + 1)})
BACK = {v: k for k, v in FROM.items()}
BACK.update({'Spine2': 'chest', 'L Toe0': 'foot.L', 'R Toe0': 'foot.R'})

# What a triangle belongs to; engine/people.js shades each its own way.
OTHER, SKIN, HAIR, EYE, SHIRT, PANTS, MOUTH, LASH, TAG = range(9)
# Face shapes kept, as mixtures of the library's.
SHAPES = {
    'blink': {'AK_09_EyeBlinkLeft': 1, 'AK_10_EyeBlinkRight': 1},
    'smile': {'AU_12_LipCornerPuller': .8, 'AU_06_CheekRaiser': .55, 'AU_25_LipsPart': .35},
    'fear': {'AU_01_InnerBrowRaiser': .9, 'AU_05_UpperLidRaiser': .8, 'AU_20_LipStretcher': .7, 'AU_25_LipsPart': .4},
    'open': {'AK_25_JawOpen': .95, 'AU_25_LipsPart': .5, 'AK_21_EyeWideLeft': .2, 'AK_22_EyeWideRight': .2},
    'glance': {'AU_61_EyesTurnLeft': 1},
}


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Body:
    """One character's triangles with everything known about each corner."""

    def __init__(self, name):
        folder = os.path.join(SRC, name)
        rich = os.path.join(folder, name + '_facial.fbx')
        m = fbx.character(rich if os.path.exists(rich) else os.path.join(folder, name + '.fbx'))
        self.name, self.pos, self.corner, self.uv, self.normal = name, m['pos'].copy(), m['corner'], m['uv'].copy(), unit(m['normal'])
        self.tris, self.surfaces = m['tris'], [x.split('_', 1)[1] for x in m['surfaces']]
        self.mat = np.array([self.surfaces[k] for k in m['mats']])
        n = len(self.pos)
        self.w = np.zeros((n, len(NAMES)))
        self.heads = np.zeros((len(NAMES), 3))
        self.aux = {}
        for bone, (at, idx, w) in m['bones'].items():
            stem = bone.replace('Bip01 ', '')
            ours = BACK.get(stem, 'head' if stem != 'Bip01' else 'hips')
            np.add.at(self.w[:, AT[ours]], idx, w)
            self.aux[stem] = at
            if FROM.get(ours) == stem:
                self.heads[AT[ours]] = at
        self.w /= np.maximum(self.w.sum(1, keepdims=True), 1e-9)
        self.shapes = {}
        for shape, mix in SHAPES.items():
            d = np.zeros((n, 3))
            for part, k in mix.items():
                if part in m['shapes']:
                    i, v = m['shapes'][part]
                    d[i] += k * v
            self.shapes[shape] = d
        self.tex = {}
        for f in glob.glob(os.path.join(folder, '*.tga')):
            kind = os.path.basename(f)[:-4].split('_', 1)[1]
            self.tex[kind] = f
        self.part = np.zeros(len(self.tris), int)

    def picture(self, kind, size=None):
        """A surface's picture as floats 0..1, RGBA; row 0 is the top."""
        im = Image.open(self.tex[kind]).convert('RGBA')
        if size:
            im = im.resize((size, size), Image.BOX if im.width % size == 0 else Image.LANCZOS)
        return np.asarray(im).astype(np.float32) / 255

    def bone_of(self):
        """The bone that carries most of each triangle."""
        return self.w[self.corner[self.tris]].sum(1).argmax(1)


def borrow(b, other):
    """Face shapes from another head: every face of the library is laid out alike in its picture."""
    def corners(x):
        c = np.unique(x.tris[x.mat == 'head'])
        return x.corner[c], x.uv[c]
    v, uv = corners(b)
    ov, ouv = corners(other)
    near, i = cKDTree(ouv).query(uv, k=3)
    w = 1 / (near + 1e-5)
    w = (w / w.sum(1, keepdims=True))[..., None]
    # Lashes go with the lids they stand on.
    lash = np.unique(b.corner[b.tris[b.part == LASH]])
    lid = v[near[:, 0] < .02]
    up = cKDTree(b.pos[lid]).query(b.pos[lash])[1] if len(lash) else []
    for s in SHAPES:
        d = np.zeros_like(b.pos)
        d[v] = (other.shapes[s][ov[i]] * w).sum(1) * (near[:, 0] < .02)[:, None]
        if len(lash):
            d[lash] = d[lid[up]]
        b.shapes[s] = d


def lab(rgb):
    """CIE Lab from sRGB 0..1."""
    c = np.where(rgb > .04045, ((rgb + .055) / 1.055) ** 2.4, rgb / 12.92)
    x = c @ np.array([[.4124, .3576, .1805], [.2126, .7152, .0722], [.0193, .1192, .9505]]).T / np.array([.9505, 1, 1.089])
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def shades(b, kind, tris, size=512):
    """The mean color of each triangle in a picture, from samples across it."""
    im = b.picture(kind, size)[..., :3]
    uv = b.uv[tris]
    out = np.zeros((len(tris), 3))
    mixes = [(1 / 3, 1 / 3, 1 / 3), (.6, .2, .2), (.2, .6, .2), (.2, .2, .6), (.45, .45, .1), (.1, .45, .45), (.45, .1, .45)]
    for m in mixes:
        p = (uv * np.array(m)[None, :, None]).sum(1)
        x = np.clip((p[:, 0] % 1) * size, 0, size - 1).astype(int)
        y = np.clip((1 - p[:, 1] % 1) * size, 0, size - 1).astype(int)
        out += im[y, x]
    return out / len(mixes)


def neighbours(b, tris):
    """Pairs of triangles that share an edge."""
    v = b.corner[tris]
    e = np.sort(np.concatenate([v[:, [0, 1]], v[:, [1, 2]], v[:, [2, 0]]]), 1)
    key = e[:, 0].astype(np.int64) * (len(b.pos) + 1) + e[:, 1]
    order = np.argsort(key, kind='stable')
    t = np.tile(np.arange(len(tris)), 3)[order]
    same = np.nonzero(np.diff(key[order]) == 0)[0]
    return t[same], t[same + 1]


def islands(b, tris):
    """Number the pieces of surface that hang together in the picture."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    c = np.concatenate([b.corner[tris].reshape(-1, 1), np.round(b.uv[tris].reshape(-1, 2) * 4096)], 1)
    _, c = np.unique(c, axis=0, return_inverse=True)
    c = c.reshape(-1, 3)
    n = c.max() + 1
    g = coo_matrix((np.ones(len(c) * 2), (np.concatenate([c[:, 0], c[:, 1]]), np.concatenate([c[:, 1], c[:, 2]]))), (n, n))
    return connected_components(g, False)[1][c[:, 0]]


def sort_parts(b, look):
    """Skin, hair, eyes, shirt, trousers: by place, color and what lies next to what."""
    bone = b.bone_of()
    arm = np.array([n.split('.')[0] in ('shoulder', 'upperarm', 'forearm', 'chest', 'spine', 'neck') for n in NAMES])
    leg = np.array([n.split('.')[0] in ('hips', 'thigh', 'shin') for n in NAMES])
    hand = np.array([n.split('.')[0] in ('hand', 'thumb', 'thumbtip', 'thumbd') or n[0] == 'f' and n[1].isdigit() for n in NAMES])
    foot = np.array([n.startswith('foot') for n in NAMES])
    for surface in np.unique(b.mat):
        i = np.nonzero(b.mat == surface)[0]
        t = b.tris[i]
        uv = b.uv[t].mean(1)
        if surface == 'head':
            c = lab(shades(b, 'head_color', t))
            face = (np.abs(uv[:, 0] - .5) < .12) & (uv[:, 1] > .5) & (uv[:, 1] < .6)
            tone = np.median(c[face], 0)
            b.tone = tone
            d = np.linalg.norm((c - tone) * [.55, 1, 1], axis=1)
            middle = b.pos[b.corner[t]].mean(1)
            head = b.heads[AT['head']]
            # Never hair: the face itself, the neck in front and the ears.
            bare = (np.abs(uv[:, 0] - .5) < .17) & (uv[:, 1] > .42) & (uv[:, 1] < .74)
            part = np.where((d > look.get('hairline', 17)) & (uv[:, 1] > .38) & ~bare, HAIR, SKIN)
            part[(uv[:, 0] > .7) & (uv[:, 1] < .36) | (uv[:, 0] > .5) & (uv[:, 1] < .2)] = HAIR if look.get('locks', True) else SKIN
            # Hair on the crown and at the back whatever its color, unless there is none.
            if not look.get('bald'):
                eye = (b.aux['LEye'] + b.aux['REye']) / 2
                part[(middle[:, 1] > eye[1] + 7) | (middle[:, 1] > eye[1] - 3) & (middle[:, 2] < head[2] + 1) & (np.abs(uv[:, 0] - .5) > .3)] = HAIR
            isle = islands(b, t)
            for k in np.unique(isle):
                on = isle == k
                p = b.pos[b.corner[t[on]]].reshape(-1, 3)
                box = np.ptp(p, 0)
                if any(np.linalg.norm(p.mean(0) - b.aux[e]) < 2 for e in ('LEye', 'REye')) and box.max() < 4:
                    part[on] = EYE
                elif np.abs(p[:, 0]).max() < 4 and np.linalg.norm(p.mean(0) - b.aux['MTongue']) < 4 and box.max() < 9:
                    part[on] = MOUTH
            b.part[i] = part
        elif surface == 'opacity':
            size = np.ptp(b.pos[b.corner[t]].reshape(len(t), -1), axis=1)
            isle = islands(b, t)
            for k in np.unique(isle):
                on = isle == k
                p = b.pos[b.corner[t[on]]].reshape(-1, 3)
                eye = min(np.linalg.norm(p.mean(0) - b.aux[e]) for e in ('LEye', 'REye'))
                b.part[i[on]] = LASH if eye < 3.4 and np.ptp(p, 0).max() < 5.5 else HAIR
        elif surface == 'body':
            c = lab(shades(b, 'body_color', t))
            own = bone[i]
            tone = np.median(c[hand[own]], 0) if hand[own].any() else b.tone
            b.handtone = tone
            isle = islands(b, t)
            d = np.linalg.norm((c - tone) * [.45, 1, 1], axis=1)
            skin = d < look.get('skin', 13)
            part = np.where(leg[own], PANTS, np.where(foot[own], OTHER, SHIRT))
            # A shirt that hangs over the hips is one piece with the chest.
            for k in np.unique(isle):
                on = isle == k
                cloth = on & ~skin
                if not cloth.any():
                    continue
                top = np.isin(own[cloth], [AT[n] for n in ('chest', 'spine', 'neck', 'shoulder.L', 'shoulder.R', 'upperarm.L', 'upperarm.R')]).mean()
                low = np.isin(own[cloth], [AT[n] for n in ('thigh.L', 'thigh.R', 'shin.L', 'shin.R')]).mean()
                shoe = foot[own[cloth]].mean()
                part[cloth] = SHIRT if top > .25 and top > low else OTHER if shoe > .5 else PANTS if low > .2 else part[cloth]
            if look.get('covered'):
                mid = b.pos[b.corner[t]].mean(1)
                skin &= ~(np.isin(own, [AT[n] for n in ('hips', 'spine', 'chest')]) & (mid[:, 1] < b.heads[AT['neck'], 1] - 6))
            part[skin] = SKIN
            part[hand[own]] = SKIN
            for (piece, rule) in look.get('fix', []):
                part = rule(part, own, uv, c, isle, b.pos[b.corner[t]].mean(1))
            # Single triangles among others of a kind are mistaken.
            p, q = neighbours(b, t)
            for _ in range(3):
                votes = np.zeros((len(t), 9))
                np.add.at(votes, (p, part[q]), 1)
                np.add.at(votes, (q, part[p]), 1)
                best = votes.argmax(1)
                part = np.where(votes[np.arange(len(t)), part] * 2 < votes.max(1), best, part)
            # A watch or a wristband is no piece of the shirt.
            place = np.unique(np.round(b.pos * 20), axis=0, return_inverse=True)[1].reshape(-1)[b.corner[t]]
            core = np.isin(own, [AT[n] for n in ('chest', 'spine', 'hips', 'thigh.L', 'thigh.R', 'shoulder.L', 'shoulder.R')])
            for kind in (SHIRT, PANTS):
                on = np.nonzero(part == kind)[0]
                if len(on):
                    from scipy.sparse import coo_matrix
                    from scipy.sparse.csgraph import connected_components
                    q, n = place[on], place.max() + 1
                    g = coo_matrix((np.ones(len(q) * 2), (np.concatenate([q[:, 0], q[:, 1]]), np.concatenate([q[:, 1], q[:, 2]]))), (n, n))
                    piece = connected_components(g, False)[1][q[:, 0]]
                    for k in np.unique(piece):
                        if not core[on[piece == k]].any():
                            part[on[piece == k]] = OTHER
            b.part[i] = part
        else:
            b.part[i] = OTHER
    return b


def rasterize(uv, value, size, grow=3):
    """Paint triangles' values into a picture (row 0 the top), grown a little past their edges."""
    out = np.full((size, size), -1, np.int32)
    from PIL import ImageDraw
    im = Image.new('I', (size, size), -1)
    d = ImageDraw.Draw(im)
    for t, v in zip(uv, value):
        d.polygon([(x * size, (1 - y) * size) for x, y in t], fill=int(v), outline=int(v))
    out = np.asarray(im).copy()
    if grow:
        far, (y, x) = ndimage.distance_transform_edt(out < 0, return_indices=True)
        out = np.where((out < 0) & (far <= grow), out[y, x], out)
    return out


def fill(rgb, solid):
    """Carry the colors at the edge of what is solid outwards, so smaller copies show no dark rims."""
    y, x = ndimage.distance_transform_edt(~solid, return_indices=True)[1]
    return np.where(solid[..., None], rgb, rgb[y, x])


def tan(rgb, mask, source, target):
    """Give skin another person's tone, keeping its own detail."""
    c = lab(rgb[mask])
    k = np.clip(target[0] / source[0], .4, 1.6)
    c = (c - source) * [k ** .7, 1, 1] + target
    out = rgb.copy()
    out[mask] = unlab(c)
    return out


def unlab(c):
    y = (c[..., 0] + 16) / 116
    f = np.stack([y + c[..., 1] / 500, y, y - c[..., 2] / 200], -1)
    x = np.where(f > .206893, f ** 3, (f - 16 / 116) / 7.787) * [.9505, 1, 1.089]
    r = x @ np.array([[3.2406, -1.5372, -.4986], [-.9689, 1.8758, .0415], [.0557, -.2040, 1.0570]]).T
    r = np.clip(r, 0, 1)
    return np.where(r > .0031308, 1.055 * r ** (1 / 2.4) - .055, 12.92 * r)


# Bodies differ in more than height. Each number is how much wider (across,
# front to back) that part of the body is than the library's average build.
def build(b, k):
    """Make a body heavier or slimmer about its own bones, joints included."""
    if not k:
        return
    P, H, W = b.pos, b.heads, b.w
    side = np.where(P[:, 0] > 0, 1, -1)
    out = np.zeros_like(P)
    part = lambda n: W[:, AT[n]]
    y = P[:, 1]
    hip, chest, neck = H[AT['hips'], 1], H[AT['chest'], 1], H[AT['neck'], 1]
    trunk = sum(part(n) for n in ('hips', 'spine', 'chest', 'shoulder.L', 'shoulder.R')) + .0
    # Along the trunk: hips, waist, chest, shoulders.
    levels = [hip - 14, hip, (hip + chest) / 2, chest + 4, neck - 12, neck]
    wide = np.interp(y, levels, [k['hips'], k['hips'], k['waist'], k['chest'], k['shoulders'], 1])
    deep = np.interp(y, levels, [k['hips'], k['hips'], k['belly'], k['chest'], (k['chest'] + 1) / 2, 1])
    back = -1.5
    out[:, 0] += trunk * P[:, 0] * (wide - 1)
    out[:, 2] += trunk * (P[:, 2] - back) * np.where(P[:, 2] > back, deep - 1, (deep - 1) * .35)
    # A belly hangs forward and a little down.
    sag = k.get('sag', 0)
    if sag:
        at = np.exp(-((y - (hip + 9)) / 12) ** 2) * np.exp(-(P[:, 0] / 17) ** 2) * np.clip((P[:, 2] - back) / 9, 0, 1)
        out[:, 2] += trunk * at * sag
        out[:, 1] -= trunk * at * sag * .18
    # Arms and legs thicken about their bones, and move out with the trunk.
    move = np.zeros_like(H)
    for s, d in (('L', 1), ('R', -1)):
        armshift = np.array([d * (k['shoulders'] - 1) * abs(H[AT['upperarm.' + s], 0]) + d * max(0, k['chest'] - k['shoulders']) * 9, 0, 0])
        legshift = np.array([d * (k['hips'] - 1) * abs(H[AT['thigh.' + s], 0]) * 1.1, 0, 0])
        chain = ['upperarm', 'forearm', 'hand'] + [f + j for f in FINGERS for j in ('', 't', 'd')] + ['thumb', 'thumbtip', 'thumbd']
        for n in chain:
            move[AT[n + '.' + s]] = armshift
        move[AT['shoulder.' + s]] = armshift * .2
        for n in ('thigh', 'shin', 'foot'):
            move[AT[n + '.' + s]] = legshift
        for n, end, a in (('upperarm', 'forearm', k['arms']), ('forearm', 'hand', (k['arms'] + 1) / 2), ('thigh', 'shin', k['legs']), ('shin', 'foot', (k['legs'] + 1) / 2)):
            i, j = AT[n + '.' + s], AT[end + '.' + s]
            axis = unit(H[j] - H[i])
            r = P - H[i]
            along = r @ axis
            u = np.clip(along / np.linalg.norm(H[j] - H[i]), 0, 1)
            fade = np.interp(u, [0, .7, 1], [1, 1, .55])
            out += (W[:, i] * (a - 1) * fade)[:, None] * (r - along[:, None] * axis)
    out += W @ move
    # Neck, jowls and cheeks.
    n = k.get('face', 1) - 1
    if n:
        c = H[AT['neck']]
        ring = part('neck') + part('head') * np.interp(y, [neck, neck + 9, neck + 16, neck + 24], [1, .8, .35, 0])
        out[:, 0] += ring * P[:, 0] * n * 1.1
        out[:, 2] += ring * (P[:, 2] - c[2]) * n * .8
        out[:, 1] -= part('head') * np.exp(-((y - neck - 8) / 5) ** 2) * np.clip((P[:, 2] - c[2]) / 8, 0, 1) * n * 7
    b.pos = P + out
    b.heads = H + move


HEAVY = dict(hips=1.3, waist=1.52, chest=1.3, shoulders=1.1, belly=1.6, sag=9, arms=1.32, legs=1.27, face=1.3)
STOUT = dict(hips=1.1, waist=1.17, chest=1.09, shoulders=1.03, belly=1.2, sag=3.5, arms=1.1, legs=1.09, face=1.1)
FULL = dict(hips=1.13, waist=1.13, chest=1.07, shoulders=1.01, belly=1.13, sag=1.5, arms=1.12, legs=1.14, face=1.08)
HEAVYF = dict(hips=1.45, waist=1.52, chest=1.3, shoulders=1.08, belly=1.5, sag=7, arms=1.42, legs=1.4, face=1.28)
SLIM = dict(hips=.95, waist=.93, chest=.94, shoulders=.96, belly=.94, arms=.9, legs=.92, face=.97)
# A woman in a unisex uniform cut.
HERFULL = dict(hips=1.12, waist=1.0, chest=.96, shoulders=.88, belly=1.0, sag=1, arms=.92, legs=1.08, face=1.04)
HERS = dict(hips=1.02, waist=.86, chest=.9, shoulders=.86, belly=.88, arms=.8, legs=.95, face=1)


def join(body, head, scale=1.0, lift=0.0):
    """One character's outfit and hands under another's head."""
    if head is None or head.name == body.name:
        body.tan = None
        return body
    keepb, keeph = ~np.isin(body.mat, ['head', 'opacity']), np.isin(head.mat, ['head', 'opacity'])
    shift = body.heads[AT['neck']] - head.heads[AT['neck']] * scale + [0, lift, 0]
    n, c = len(body.pos), len(body.corner)
    out = Body.__new__(Body)
    out.name = body.name + '+' + head.name
    out.pos = np.concatenate([body.pos, head.pos * scale + shift])
    out.w = np.concatenate([body.w, head.w])
    out.corner = np.concatenate([body.corner, head.corner + n])
    out.uv, out.normal = np.concatenate([body.uv, head.uv]), np.concatenate([body.normal, head.normal])
    out.tris = np.concatenate([body.tris[keepb], head.tris[keeph] + c])
    out.mat, out.part = np.concatenate([body.mat[keepb], head.mat[keeph]]), np.concatenate([body.part[keepb], head.part[keeph]])
    out.shapes = {k: np.concatenate([body.shapes[k] * 0, head.shapes[k] * scale]) for k in SHAPES}
    out.heads = body.heads.copy()
    out.heads[AT['head']] = head.heads[AT['head']] * scale + shift
    out.aux = {k: (head.aux[k] * scale + shift if 'Eye' in k else v) for k, v in body.aux.items()}
    out.tex = {**{k: v for k, v in body.tex.items() if not k.startswith(('head', 'opacity'))}, **{k: v for k, v in head.tex.items() if k.startswith(('head', 'opacity'))}}
    out.tan = (body.handtone, head.handtone)
    out.handtone = head.handtone
    return out


def tips(b, P):
    """What engine/people.js wants to know about the hands and feet."""
    H, main = b.heads, b.w.argmax(1)
    j = lambda n: H[AT[n]]

    def end(bone, before):
        i = np.nonzero(main == AT[bone])[0]
        d = unit(j(bone) - j(before))
        if not len(i):
            return j(bone) + d * 2
        return j(bone) + d * max(1.2, ((P[i] - j(bone)) @ d).max())
    out = {'head': np.array([0, P[:, 1].max() - 1, j('head')[2] + 2])}
    for s in 'LR':
        e = lambda n: n + '.' + s
        i = np.nonzero(main == AT[e('foot')])[0]
        out[e('foot')] = np.array([P[i, 0].mean(), 2.4, P[i, 2].max() - 1])
        ends = {f: end(e(f + 'd'), e(f + 't')) for f in FINGERS}
        thumb = end(e('thumbd'), e('thumbtip'))
        across = unit(j(e('f5')) - j(e('f2')))
        bend = np.cross(j(e('f3t')) - j(e('f3')), ends['f3'] - j(e('f3t')))
        if bend @ across < 0:
            across = -across
        out[e('hand')], out[e('curl')], out[e('palm')], out[e('thumbtip')] = ends['f3'], across, j(e('f3')), thumb
        out[e('thumbcurl')] = unit(np.cross(j(e('thumbtip')) - j(e('thumb')), thumb - j(e('thumbtip'))))
        for f in FINGERS:
            d = unit(ends[f] - j(e(f)))
            out['fdir' + f[1] + '.' + s] = d
            out['fax' + f[1] + '.' + s] = unit(across - (across @ d) * d)
    return out


TILE = 1024
# Hair strands, helmets and tools make do with half the width.
WIDTH = {'head': TILE, 'body': TILE}


def spans(kinds):
    w = [WIDTH.get(k, TILE // 2) for k in kinds]
    return np.cumsum([0] + w)


def sheet(b, paint=None):
    """The pictures side by side: color with its transparency, and relief (two slopes and shine)."""
    kinds = [k for k in ('head', 'body', 'opacity') if (b.mat == k).any()] + sorted(set(np.unique(b.mat)) - {'head', 'body', 'opacity'})
    colors, reliefs = [], []
    for k in kinds:
        im = b.picture(k + '_color', TILE).copy()
        t = np.nonzero(b.mat == k)[0]
        cover = rasterize(b.uv[b.tris[t]], b.part[t], TILE, 0)
        near = rasterize(b.uv[b.tris[t]], b.part[t], TILE, 6)
        if k == 'opacity':
            a = im[..., 3]
            im[..., :3] = fill(im[..., :3], a > .55)
        else:
            im[..., 3] = 1
            if k == 'body' and b.tan:
                im[..., :3] = tan(im[..., :3], near == SKIN, *b.tan)
            if paint:
                im = paint(b, k, im, near)
            im[..., :3] = fill(im[..., :3], cover >= 0) if k == 'body' else im[..., :3]
        r = np.full((TILE, TILE, 3), .5, np.float32)
        r[..., 2] = .25
        if k + '_normal' in b.tex:
            r[..., :2] = b.picture(k + '_normal', TILE)[..., :2]
        if k + '_specular' in b.tex:
            r[..., 2] = b.picture(k + '_specular', TILE)[..., :3].mean(-1)
        half = TILE // WIDTH.get(k, TILE // 2)
        colors.append(im.reshape(TILE, -1, half, 4).mean(2))
        reliefs.append(r.reshape(TILE, -1, half, 3).mean(2))
    return kinds, np.concatenate(colors, 1), np.concatenate(reliefs, 1)


def encode(a, quality, scale=1):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA' if a.shape[-1] == 4 else 'RGB')
    if scale != 1:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.BOX)
    import io
    out = io.BytesIO()
    im.save(out, 'WEBP', quality=quality, method=6, alpha_quality=50)
    return out.getvalue()


def pack(b, kinds, height):
    """Corners that agree in everything become one vertex."""
    P = b.pos - [0, b.pos[:, 1].min(), 0]
    b.heads = H = b.heads - [0, b.pos[:, 1].min(), 0]
    T = tips(b, P)
    # Metres. Hair, a cap or a helmet does not count as height.
    scale = height / (P[np.unique(b.corner[b.tris[(b.mat == 'head') & (b.part != OTHER)]]), 1].max())
    c = b.tris.reshape(-1)
    part = np.repeat(b.part, 3)
    # Hair is one round volume to the light, not so many flat pieces.
    on = np.isin(part, [HAIR]) & (np.repeat(b.mat, 3) == 'opacity')
    round_ = unit(P[b.corner[c[on]]] - (H[AT['head']] + [0, 4, 1.5]))
    b.normal = b.normal.copy()
    b.normal[c[on]] = unit(round_ + .35 * b.normal[c[on]] * np.sign((b.normal[c[on]] * round_).sum(1, keepdims=True) + 1e-9))
    at = spans(kinds)
    tile = np.repeat([kinds.index(m) for m in b.mat], 3)
    uv = np.stack([(np.clip(b.uv[c, 0], .001, .999) * np.diff(at)[tile] + at[tile]) / at[-1], np.clip(b.uv[c, 1], .001, .999)], 1)
    key = np.concatenate([b.corner[c, None], part[:, None], np.round(uv * 8192), np.round(b.normal[c] * 40)], 1).astype(np.int64)
    _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True)
    v = b.corner[c][first]
    order = np.argsort(b.w[v] * -1, 1)[:, :4]
    w = np.take_along_axis(b.w[v], order, 1)
    w /= w.sum(1, keepdims=True)
    bw = np.floor(w * 255 + .5).astype(int)
    bw[:, 0] += 255 - bw.sum(1)
    pos = P[v] * scale
    lo, hi = pos.min(0), pos.max(0)
    moved = np.nonzero(sum(np.abs(b.shapes[s][v]).max(1) for s in SHAPES) > .012)[0]
    arrays = [np.round((pos - lo) / (hi - lo) * 65535).astype(np.uint16), np.round(b.normal[c][first] * 127).astype(np.int8), np.round(uv[first] * 65535).astype(np.uint16),
              order.astype(np.uint8), bw.astype(np.uint8), part[first].astype(np.uint8), index.reshape(-1).astype(np.uint16), moved.astype(np.uint16)]
    steps = []
    for s in SHAPES:
        d = b.shapes[s][v][moved] * scale
        most = max(np.abs(d).max(), 1e-6)
        steps.append(round(float(most) / 127, 9))
        arrays.append(np.round(d / most * 127).astype(np.int8))
    raw = b''.join(a.tobytes() + b'\0' * (-a.nbytes % 4) for a in arrays)
    lengths = ('head', 'hand', 'foot', 'palm', 'thumbtip')
    return dict(vertices=len(first), indices=len(index), moved=len(moved), steps=steps, lo=lo.round(5).tolist(), hi=hi.round(5).tolist(), heads=(H * scale).round(5).tolist(),
                tips={n: (t * scale if n.split('.')[0] in lengths else t).round(5).tolist() for n, t in T.items()}), gzip.compress(raw, 9, mtime=0)


def character(name, gender):
    b = sort_parts(Body(name), wardrobe.LOOKS.get(name, {}))
    if not np.abs(b.shapes['blink']).max():
        borrow(b, Body('Male_Adult_16' if gender == 'male' else 'Female_Adult_17'))
    return b


def make(n):
    v = wardrobe.PEOPLE[n]
    body = character(v['body'], v['gender'])
    head = character(v['head'], v['gender']) if v.get('head') else None
    if v.get('drop'):
        body = shed(body, v['drop'])
    build(body, globals()[v['build']] if v.get('build') else None)
    b = join(body, head, v.get('size', 1), v.get('lift', 0))
    paint = getattr(wardrobe, v['paint']) if v.get('paint') else wardrobe.plain
    kinds, color, relief = sheet(b, lambda *a: paint(v, *a))
    if v.get('extra'):
        at = spans(kinds)
        getattr(wardrobe, v['extra'])(b, v, sys.modules[__name__], {k: (color[:, at[i]:at[i + 1]], relief[:, at[i]:at[i + 1]]) for i, k in enumerate(kinds)})
    entry, raw = pack(b, kinds, v['height'])
    entry.update(tall=v['height'], gender=v['gender'], role=v.get('role', 'guest'), big=bool(v.get('big')), child=bool(v.get('child')), dye=wardrobe.dyes(v, b, color[:, spans(kinds)[kinds.index('body')]:][:, :TILE], rasterize))
    far, near, rel = encode(color, 72, scale=.5), encode(color, 78), encode(relief, 80, scale=.5)
    print(n, b.name, entry['vertices'], 'vertices', entry['indices'] // 3, 'triangles', 'body %d kB, small %d kB, large %d kB, relief %d kB' % tuple(len(x) // 1024 for x in (raw, far, near, rel)), entry['dye'], flush=True)
    return n, entry, raw, far, near, rel


def shed(b, surfaces):
    """Without a hat, say."""
    on = ~np.isin(b.mat, surfaces)
    b.tris, b.mat, b.part = b.tris[on], b.mat[on], b.part[on]
    return b


def main():
    from multiprocessing import Pool
    want = sys.argv[2] if len(sys.argv) > 2 else 'all'
    cache = KEEP or os.path.join(SRC, '..', 'built')
    os.makedirs(cache, exist_ok=True)
    import pickle
    todo = range(len(wardrobe.PEOPLE)) if want == 'all' else [int(x) for x in want.split(',') if x]
    with Pool(3) as pool:
        for r in pool.imap_unordered(make, todo):
            pickle.dump(r, open(os.path.join(cache, '%d.pkl' % r[0]), 'wb'))
    files = [os.path.join(cache, '%d.pkl' % n) for n in range(len(wardrobe.PEOPLE))]
    if not all(os.path.exists(f) for f in files):
        print('not all built yet; no data written')
        return
    people = [pickle.load(open(f, 'rb')) for f in files]
    b64 = lambda x: base64.b64encode(x).decode()
    note = '// Generated by tools/avatars.py from the Microsoft Rocketbox library (MIT, see LICENSE-rocketbox.txt). Do not edit.\n'
    info = {'bones': NAMES, 'parents': PARENT, 'shapes': list(SHAPES), 'variants': [p[1] for p in people]}
    with open(os.path.join(OUT, 'data.js'), 'w') as js:
        js.write(note + 'export const info=' + json.dumps(info, separators=(',', ':')) + '\n')
        js.write('export const bodies=[' + ','.join("'" + b64(p[2]) + "'" for p in people) + ']\n')
        js.write('export const atlases=[' + ','.join("'data:image/webp;base64," + b64(p[3]) + "'" for p in people) + ']\n')
    with open(os.path.join(OUT, 'portraits-data.js'), 'w') as js:
        js.write(note + 'export const portraits=[' + ',\n'.join("{atlas:'data:image/webp;base64," + b64(p[4]) + "',relief:'data:image/webp;base64," + b64(p[5]) + "'}" for p in people) + ']\n')
    print('data.js %.1f MB, portraits-data.js %.1f MB' % tuple(os.path.getsize(os.path.join(OUT, f)) / 1e6 for f in ('data.js', 'portraits-data.js')))


if __name__ == '__main__':
    main()
