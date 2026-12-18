"""Build the game's people from CC0 MakeHuman data.

Input: the assets folder of the npm package ara3d-data (CC0 MakeHuman data, see its
LICENSE.txt). Only data files are read; no third-party code runs.

    npm pack ara3d-data@1.3.1 && tar xzf ara3d-data-1.3.1.tgz
    python3 tools/people.py package/assets

Output in people/: people.json (variants, skeleton, offsets) and people.bin (geometry),
plus one atlas per variant (people-N.webp). The clothing is baked into the body's
texture so each person is one skinned mesh and one draw call.
"""
import gzip, json, struct, sys, os, math
import numpy as np
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components

A = sys.argv[1] if len(sys.argv) > 1 else 'package/assets'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'people')
TYPES = {'Float32Array': np.float32, 'Uint32Array': np.uint32, 'Uint16Array': np.uint16, 'Uint8Array': np.uint8, 'Int16Array': np.int16}


def load(path):
    b = gzip.decompress(open(os.path.join(A, path), 'rb').read())
    assert b[:4] == b'MHP1'
    n = struct.unpack('<I', b[4:8])[0]
    h = json.loads(b[8:8 + n])
    body = b[8 + n:]
    arrays = {}
    for a in h.get('arrays', []):
        dt = np.dtype(TYPES[a['type']])
        arrays[a['name']] = np.frombuffer(body[a['offset']:a['offset'] + a['length'] * dt.itemsize], dtype=dt).copy()
    return h['meta'], arrays


base_meta, base = load('base.pack')
P0 = base['positions'].reshape(-1, 3).astype(np.float64)
NV = len(P0)
tmeta, targ = load('targets.pack')
TARGETS = tmeta['targets']
deltaAll = None


def target(name):
    start, count, scale = TARGETS[name]
    # Vertex indices are delta-encoded: each entry is the step from the previous one.
    idx = np.cumsum(targ['idx'][start:start + count].astype(np.int64))
    # Offsets are delta-encoded as well (int16 steps between successive entries, lo/hi byte planes).
    d = np.stack([(targ[a + 'hi'][start:start + count].astype(np.uint16) << 8 | targ[a + 'lo'][start:start + count]).view(np.int16) for a in 'xyz'], 1)
    return idx, np.cumsum(d.astype(np.int64), 0).astype(np.float64) * scale


def split3(v):
    """MakeHuman's min/average/max interpolation for a 0..1 slider."""
    if v < .5:
        return {'min': 1 - 2 * v, 'average': 2 * v, 'max': 0.0}
    return {'min': 0.0, 'average': 2 - 2 * v, 'max': 2 * v - 1}


def normals(P):
    f = base['faceVerts'].reshape(-1, 4).astype(np.int64)
    fn = np.cross(P[f[:, 2]] - P[f[:, 0]], P[f[:, 3]] - P[f[:, 1]])
    n = np.zeros_like(P)
    for k in range(4):
        np.add.at(n, f[:, k], fn)
    body = np.zeros(len(P), bool); body[np.unique(f)] = True
    # Helper vertices (clothing helpers) take the normal of the nearest body vertex.
    _, j = cKDTree(P[body]).query(P[~body])
    n[~body] = n[body][j]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def inflate(P, girth):
    """A heavy build: torso, hips, thighs and upper arms swell along their normals,
    with extra forward belly. girth is in dm at the waist."""
    n = normals(P)
    col = lambda *names: sum(W[:, NAMES.index(x)] for x in names)
    amount = (col('spine') * 1.0 + col('hips') * .85 + col('chest') * .7 + col('thigh.L', 'thigh.R') * .55 +
              col('upperarm.L', 'upperarm.R') * .45 + col('neck') * .35 + col('shoulder.L', 'shoulder.R') * .3 + col('shin.L', 'shin.R') * .2)
    y0, y1 = P[:13380, 1].min(), P[:13380, 1].max()
    h = (P[:, 1] - y0) / (y1 - y0)
    belly = np.exp(-((h - .55) / .08) ** 2) * np.clip(n[:, 2], 0, 1) * (np.abs(P[:, 0]) < 1.6)
    return P + n * (girth * amount)[:, None] + np.array([0, 0, 1.0]) * (girth * .9 * belly)[:, None]


def shape(gender, weight, muscle=.5, height=.5, race=None, cup=.5, girth=0):
    """Apply the macro targets the way MakeHuman's MacroModifier does, for an adult."""
    # MakeHuman's height targets are strong: keep adults inside roughly 1.50 to 1.90 m.
    height = .5 + (height - .5) * .45
    race = race or {'african': 1 / 3, 'asian': 1 / 3, 'caucasian': 1 / 3}
    P = P0.copy()
    genders = {'female': 1 - gender, 'male': gender}
    mus, wts = split3(muscle), split3(weight)

    def add(name, w):
        if w <= 1e-4 or name not in TARGETS:
            return
        i, d = target(name)
        P[i] += d * w
    for g, gw in genders.items():
        for m, mw in mus.items():
            for wn, ww in wts.items():
                add('macrodetails/universal-%s-young-%smuscle-%sweight' % (g, m, wn), gw * mw * ww)
                if height > .5:
                    add('macrodetails/height/%s-young-%smuscle-%sweight-maxheight' % (g, m, wn), gw * mw * ww * (2 * height - 1))
                elif height < .5:
                    add('macrodetails/height/%s-young-%smuscle-%sweight-minheight' % (g, m, wn), gw * mw * ww * (1 - 2 * height))
                if g == 'female':
                    for c, cw in split3(cup).items():
                        add('breast/female-young-%smuscle-%sweight-%scup-averagefirmness' % (m, wn, c), gw * mw * ww * cw)
        for r, rw in race.items():
            add('macrodetails/%s-%s-young' % (r, g), gw * rw)
    return inflate(P, girth) if girth else P


# ---- skeleton: MakeHuman's default rig folded into 20 game bones ----
BONES = [('hips', None), ('spine', 'hips'), ('chest', 'spine'), ('neck', 'chest'), ('head', 'neck')]
for s in 'LR':
    BONES += [('shoulder.' + s, 'chest'), ('upperarm.' + s, 'shoulder.' + s), ('forearm.' + s, 'upperarm.' + s), ('hand.' + s, 'forearm.' + s),
              ('thigh.' + s, 'hips'), ('shin.' + s, 'thigh.' + s), ('foot.' + s, 'shin.' + s)]
# Hands: each finger bends at its knuckle (f2..f5, index to little finger), its
# middle joint (f2t..f5t) and its last joint (f2d..f5d, which carries the tip).
# The thumb bends at its base, its knuckle and its tip. Three joints per finger
# let a fist and a thumbs-up close the way a real hand does.
FINGERS = ['f2', 'f3', 'f4', 'f5']
for s in 'LR':
    for f in FINGERS:
        BONES += [(f + '.' + s, 'hand.' + s), (f + 't.' + s, f + '.' + s), (f + 'd.' + s, f + 't.' + s)]
    BONES += [('thumb.' + s, 'hand.' + s), ('thumbtip.' + s, 'thumb.' + s), ('thumbd.' + s, 'thumbtip.' + s)]
NAMES = [b[0] for b in BONES]
mh = {b['name']: b for b in base_meta['bones']}
HEAD = {'hips': 'root', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head'}
for s in 'LR':
    HEAD.update({'shoulder.' + s: 'clavicle.' + s, 'upperarm.' + s: 'upperarm01.' + s, 'forearm.' + s: 'lowerarm01.' + s,
                 'hand.' + s: 'wrist.' + s, 'thigh.' + s: 'upperleg01.' + s, 'shin.' + s: 'lowerleg01.' + s, 'foot.' + s: 'foot.' + s,
                 'thumb.' + s: 'finger1-1.' + s, 'thumbtip.' + s: 'finger1-2.' + s, 'thumbd.' + s: 'finger1-3.' + s})
    for f in FINGERS:
        HEAD.update({f + '.' + s: 'finger%s-1.' % f[1] + s, f + 't.' + s: 'finger%s-2.' % f[1] + s, f + 'd.' + s: 'finger%s-3.' % f[1] + s})


def game_bone(name):
    side = name[-2:] if name[-2:] in ('.L', '.R') else ''
    s = side[1:] if side else ''
    stem = name[:-2] if side else name
    if stem in ('root', 'pelvis', 'spine05'):
        return 'hips'
    if stem in ('spine04', 'spine03'):
        return 'spine'
    if stem in ('spine02', 'spine01', 'breast'):
        return 'chest'
    if stem.startswith('neck'):
        return 'neck'
    if stem in ('clavicle', 'shoulder01'):
        return 'shoulder.' + s
    if stem.startswith('upperarm'):
        return 'upperarm.' + s
    if stem.startswith('lowerarm'):
        return 'forearm.' + s
    if stem == 'finger1-1':
        return 'thumb.' + s
    if stem == 'finger1-2':
        return 'thumbtip.' + s
    if stem.startswith('finger1-'):
        return 'thumbd.' + s
    if stem.startswith('finger') and stem.endswith('-1'):
        return 'f%s.' % stem[6] + s
    if stem.startswith('finger') and stem.endswith('-2'):
        return 'f%st.' % stem[6] + s
    if stem.startswith('finger'):
        return 'f%sd.' % stem[6] + s
    if stem in ('wrist',) or stem.startswith('metacarpal'):
        return 'hand.' + s
    if stem.startswith('upperleg'):
        return 'thigh.' + s
    if stem.startswith('lowerleg'):
        return 'shin.' + s
    if stem == 'foot' or stem.startswith('toe'):
        return 'foot.' + s
    return 'head'


BMAP = np.array([NAMES.index(game_bone(b['name'])) for b in base_meta['bones']])
W = np.zeros((NV, len(NAMES)))
off = base['wOff'].astype(np.int64)
vid = np.repeat(np.arange(NV), np.diff(off))
np.add.at(W, (vid, BMAP[base['wBone'][:off[-1]]]), base['wVal'][:off[-1]])
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)


def joint(P, name):
    return P[base_meta['joints'][name]].mean(0)


def skeleton(P):
    heads = np.array([joint(P, mh[HEAD[n]]['head']) for n in NAMES])
    return heads


def top4(w):
    idx = np.argsort(-w, 1)[:, :4]
    val = np.take_along_axis(w, idx, 1)
    val /= np.maximum(val.sum(1, keepdims=True), 1e-9)
    return idx, val


# ---- proxies (body, hair, eyes, brows): MakeHuman's three-reference fitting ----
def fit(meta, a, P):
    refs = a['refs'].reshape(-1, 3).astype(np.int64)
    w = a['weights'].reshape(-1, 3)
    o = a['offsets'].reshape(-1, 3)
    sc = np.array([abs(P[i, k] - P[j, k]) / s for k, (i, j, s) in enumerate(meta['scale'])])
    pos = (P[refs] * w[..., None]).sum(1) + o * sc
    weights = (W[refs] * w[..., None]).sum(1)
    sizes = a['faceSizes'].astype(np.int64)
    fv, fu = a['faceVerts'].astype(np.int64), a['faceUVs'].astype(np.int64)
    uv = a['uvs'].reshape(-1, 2)
    tris, k = [], 0
    for n in sizes:
        f, t = fv[k:k + n], fu[k:k + n]
        for j in range(1, n - 1):
            tris.append(((f[0], t[0]), (f[j], t[j]), (f[j + 1], t[j + 1])))
        k += n
    # Split vertices along UV seams.
    key, verts, faces = {}, [], []
    for tri in tris:
        face = []
        for v, t in tri:
            if (v, t) not in key:
                key[(v, t)] = len(verts)
                verts.append((v, t))
            face.append(key[(v, t)])
        faces.append(face)
    verts = np.array(verts)
    # Smooth normals over the original vertices, so UV seams don't crease the lighting.
    tri = np.array([[v for v, _ in t] for t in tris])
    fn = np.cross(pos[tri[:, 1]] - pos[tri[:, 0]], pos[tri[:, 2]] - pos[tri[:, 0]])
    vn = np.zeros_like(pos)
    for k in range(3):
        np.add.at(vn, tri[:, k], fn)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
    return {'nrm': vn[verts[:, 0]], 'pos': pos[verts[:, 0]], 'w': weights[verts[:, 0]], 'uv': uv[verts[:, 1]], 'faces': np.array(faces), 'src': verts[:, 0], 'meta': meta}


def tex(name, size=None, mode='RGBA'):
    im = Image.open(os.path.join(A, 'textures', name)).convert(mode)
    return im.resize(size, Image.LANCZOS) if size else im


# ---- baking the outfit into the body texture ----
def outfit_samples(meta, a, P, per_dm2=900):
    """Dense points on the clothing surface with their UV, normal and garment part."""
    o = fit(meta, a, P)
    p, f, uv = o['pos'], o['faces'], o['uv']
    tri = p[f]
    n = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    area = np.linalg.norm(n, axis=1) / 2
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    # Garment part from the bones the cloth follows: top, bottom or shoes.
    wb = o['w'][f].mean(1)
    top = wb[:, [NAMES.index(x) for x in NAMES if x.split('.')[0] in ('spine', 'chest', 'neck', 'shoulder', 'upperarm', 'forearm', 'head')]].sum(1)
    foot = wb[:, [NAMES.index('foot.L'), NAMES.index('foot.R')]].sum(1)
    part = np.where(foot > .5, 2, np.where(top > .5, 0, 1))
    rng = np.random.default_rng(3)
    counts = np.maximum(1, np.round(area * per_dm2)).astype(int)
    fi = np.repeat(np.arange(len(f)), counts)
    r1, r2 = rng.random(len(fi)), rng.random(len(fi))
    s = np.sqrt(r1)
    b = np.stack([1 - s, s * (1 - r2), s * r2], 1)
    pts = (tri[fi] * b[..., None]).sum(1)
    uvs = (uv[f][fi] * b[..., None]).sum(1)
    return pts, uvs, n[fi], part[fi]


def recolor(im, mask, color, keep=0.0, blur=14):
    """Tint garment pixels: shading from blurred luminance, so prints and logos fade."""
    arr = np.asarray(im.convert('RGB')).astype(np.float64) / 255
    lum = arr @ [.3, .59, .11]
    soft = np.asarray(Image.fromarray((lum * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(blur))).astype(np.float64) / 255
    shade = np.clip(soft / max(np.median(soft[mask]) if mask.any() else .5, .05), .84, 1.12)
    fine = np.clip(lum - soft, -.08, .08)
    tint = np.clip(np.array(color)[None, None] / 255 * shade[..., None] + fine[..., None] * .1, 0, 1)
    out = np.where(mask[..., None], tint * (1 - keep) + arr * keep, arr)
    return out


def raster(faces, uv, size):
    """Yield (texel ys, xs, face index, barycentrics) for each UV triangle."""
    H = W_ = size
    for i, f in enumerate(faces):
        t = uv[f] * [W_, H]
        t[:, 1] = H - t[:, 1]
        x0, y0 = np.floor(t.min(0)).astype(int)
        x1, y1 = np.ceil(t.max(0)).astype(int)
        x0, y0, x1, y1 = max(x0, 0), max(y0, 0), min(x1, W_ - 1), min(y1, H - 1)
        if x1 < x0 or y1 < y0:
            continue
        xs, ys = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        d = (t[1, 1] - t[2, 1]) * (t[0, 0] - t[2, 0]) + (t[2, 0] - t[1, 0]) * (t[0, 1] - t[2, 1])
        if abs(d) < 1e-12:
            continue
        l1 = ((t[1, 1] - t[2, 1]) * (xs - t[2, 0]) + (t[2, 0] - t[1, 0]) * (ys - t[2, 1])) / d
        l2 = ((t[2, 1] - t[0, 1]) * (xs - t[2, 0]) + (t[0, 0] - t[2, 0]) * (ys - t[2, 1])) / d
        l3 = 1 - l1 - l2
        m = (l1 >= -.02) & (l2 >= -.02) & (l3 >= -.02)
        if m.any():
            yield (ys[m] - .5).astype(int), (xs[m] - .5).astype(int), i, np.stack([l1[m], l2[m], l3[m]], 1)


def dilate(rgb, valid, n=6):
    rgb, valid = rgb.copy(), valid.copy()
    for _ in range(n):
        acc = np.zeros_like(rgb)
        cnt = np.zeros(valid.shape)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            sv = np.roll(valid, (dy, dx), (0, 1))
            acc += np.roll(rgb, (dy, dx), (0, 1)) * sv[..., None]
            cnt += sv
        grow = ~valid & (cnt > 0)
        rgb[grow] = acc[grow] / cnt[grow][:, None]
        valid |= grow
    return rgb


def bake(body, P, skin, outfits, size=1024):
    """Body texture with clothing: skin where bare, garment colour where covered."""
    out = np.asarray(tex(skin, (size, size), 'RGB')).astype(np.float64) / 255
    covered = np.zeros((size, size), bool)
    pos, faces, uv = body['pos'], body['faces'], body['uv']
    vn = np.zeros_like(pos)
    fn = np.cross(pos[faces[:, 1]] - pos[faces[:, 0]], pos[faces[:, 2]] - pos[faces[:, 0]])
    for k in range(3):
        np.add.at(vn, faces[:, k], fn)
    vn /= np.maximum(np.linalg.norm(vn, axis=1, keepdims=True), 1e-12)
    texels = [[], [], [], [], []]
    for ys, xs, i, b in raster(faces, uv, size):
        f = faces[i]
        texels[0].append(ys); texels[1].append(xs)
        texels[2].append(b @ pos[f]); texels[3].append(b @ vn[f]); texels[4].append(b @ body['w'][f])
    ys, xs = np.concatenate(texels[0]), np.concatenate(texels[1])
    p3, n3 = np.concatenate(texels[2]), np.concatenate(texels[3])
    bone = np.concatenate(texels[4]).argmax(1)
    heads = skeleton(P)
    stem = np.array([NAMES[b].split('.')[0] for b in bone])
    def near(kind, limit):
        # Texels on that limb within limit (dm) of its upper joint, either side.
        d = np.full(len(bone), 1e9)
        for sd in 'LR':
            i = NAMES.index(kind + '.' + sd)
            m = bone == i
            d[m] = np.linalg.norm(p3[m] - heads[i], axis=1)
        return d < limit
    arm = np.isin(stem, ['upperarm', 'forearm', 'hand', 'thumb', 'thumbtip', 'thumbd'] + FINGERS + [f + t for f in FINGERS for t in ('t', 'd')])
    leg = np.isin(stem, ['thigh', 'shin', 'foot'])
    n3 /= np.maximum(np.linalg.norm(n3, axis=1, keepdims=True), 1e-12)
    for spec in outfits:
        meta, a = load('proxies/' + spec['file'])
        pts, uvs, ns, part = outfit_samples(meta, a, P)
        texim = tex(spec['tex'], None, 'RGB')
        tw, th = texim.size
        # Garment parts on the cloth texture, for recolouring.
        pm = np.full((th, tw), -1)
        o = fit(meta, a, P)
        wb = o['w'][o['faces']].mean(1)
        top = wb[:, [NAMES.index(x) for x in NAMES if x.split('.')[0] in ('spine', 'chest', 'neck', 'shoulder', 'upperarm', 'forearm', 'head')]].sum(1)
        foot = wb[:, [NAMES.index('foot.L'), NAMES.index('foot.R')]].sum(1)
        fpart = np.where(foot > .5, 2, np.where(top > .5, 0, 1))
        # Shirt and trousers are separate mesh islands: a whole island takes its majority part,
        # so a shirt hem weighted to the hips is still recoloured as shirt.
        F = o['faces']; nv = int(F.max()) + 1
        rows = np.repeat(np.arange(len(F)), F.shape[1])
        g = coo_matrix((np.ones(rows.size), (rows, F.ravel())), shape=(len(F), nv)).tocsr()
        _, isl = connected_components(g @ g.T, directed=False)
        for c in np.unique(isl):
            m = (isl == c) & (fpart != 2)
            if m.sum() > 20:
                fpart[m] = np.bincount(fpart[m], minlength=2).argmax()
        for yy, xx, i, b in raster(o['faces'], o['uv'], tw):
            pm[np.clip(yy * th // tw, 0, th - 1), xx] = fpart[i]
        arr = np.asarray(texim).astype(np.float64) / 255
        for k, color in enumerate(spec.get('colors', [None, None, None])):
            if color is not None:
                arr = recolor(Image.fromarray((arr * 255).astype(np.uint8)), pm == k, color, keep=spec.get('keep', 0))
        tree = cKDTree(pts)
        d, j = tree.query(p3, k=1, distance_upper_bound=spec.get('reach', .42))
        ok = np.isfinite(d)
        jj = np.where(ok, j, 0)
        out_dir = ((pts[jj] - p3) * n3).sum(1)
        ok &= (out_dir > -.12) & ((ns[jj] * n3).sum(1) > .25)
        ok &= stem != 'head'
        pj = part[jj]
        sleeves, legs = spec.get('sleeves', 'short'), spec.get('legs', 'long')
        if sleeves == 'short':
            ok &= ~((pj == 0) & arm & ~((stem == 'upperarm') & near('upperarm', 1.25)))
        elif sleeves == 'none':
            ok &= ~((pj == 0) & arm)
        if legs == 'shorts':
            ok &= ~((pj == 1) & leg & ~((stem == 'thigh') & near('thigh', 3.6)))
        u = np.clip((uvs[jj, 0] * tw).astype(int), 0, tw - 1)
        v = np.clip(((1 - uvs[jj, 1]) * th).astype(int), 0, th - 1)
        out[ys[ok], xs[ok]] = arr[v[ok], u[ok]]
        covered[ys[ok], xs[ok]] = True
    # A heavy build stretches the gap between shirt hem and waistband: torso texels the
    # garments missed take the colour of the nearest covered torso texel.
    torso = np.isin(stem, ['hips', 'spine', 'chest'])
    if all(o.get('legs', 'long') == 'long' for o in outfits):
        torso |= np.isin(stem, ['thigh', 'shin']) & (p3[:, 1] > heads[NAMES.index('foot.L')][1] + 1.2)
    cov = covered[ys, xs]
    gap, have = torso & ~cov, torso & cov
    if gap.any() and have.any():
        _, j = cKDTree(p3[have]).query(p3[gap])
        hy, hx = ys[have][j], xs[have][j]
        out[ys[gap], xs[gap]] = out[hy, hx]
    return out


def pack_atlas(body_rgb, extras, H=1024):
    """Body texture on the left 1024 square; hair, eyes and brows packed on the right."""
    atlas = np.zeros((H, 2048, 4))
    atlas[:, :1024, :3] = body_rgb
    atlas[:, :1024, 3] = 1
    rects = {}
    for name, im, (x, y, w, h) in extras:
        a = np.asarray(im.convert('RGBA').resize((w, h), Image.LANCZOS)).astype(np.float64) / 255
        atlas[y:y + h, 1024 + x:1024 + x + w] = a
        rects[name] = (1024 + x, y, w, h)
    return atlas, rects


def remap(uv, rect, Wt=2048, Ht=1024):
    x, y, w, h = rect
    return np.stack([(x + uv[:, 0] * w) / Wt, 1 - (y + (1 - uv[:, 1]) * h) / Ht], 1)


CAT = json.load(open(os.path.join(A, 'catalog.json')))
SKIN = {s['id']: s['material']['diffuse'] for s in CAT['skins']}
HAIR = {h['id']: h for h in CAT['hair']}


SHOES = ['shoes05', 'shoes06', 'shoes05', 'shoes06', 'shoes04', 'shoes02']


def person(v):
    v = dict(v)
    sh = v.get('shoes', SHOES[sum(map(ord, v['skin'] + v['hair'])) % 6])
    v['outfit'] = list(v['outfit']) + [dict(file='shoes_%s.pack' % sh, tex=[x for x in CAT['shoes'] if x['id'] == sh][0]['material']['diffuse'], reach=.5)]
    P = shape(v['gender'], v['weight'], v.get('muscle', .5), v.get('height', .5), v.get('race'), v.get('cup', .5), v.get('girth', 0))
    bm, ba = load('proxies/body_%s.pack' % ('male1591' if v['gender'] > .5 else 'female1605'))
    body = fit(bm, ba, P)
    rgb = bake(body, P, SKIN[v['skin']], v['outfit'])
    parts = [('body', body, (0, 0, 1024, 1024))]
    extras = []
    hm, ha = load(HAIR[v['hair']]['file'])
    hair = fit(hm, ha, P)
    him = tex(HAIR[v['hair']]['material']['diffuse'])
    if v.get('hairTint'):
        arr = np.asarray(him).astype(np.float64)
        arr[..., :3] *= np.array(v['hairTint'])[None, None] / 255
        him = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8))
    extras.append(('hair', him, (0, 0, 640, 640)))
    eye = CAT['eyeMesh'] if isinstance(CAT['eyeMesh'], dict) else None
    em, ea = load('proxies/eyes_low-poly.pack')
    eyes = fit(em, ea, P)
    eyeTex = [e for e in CAT['eyes'] if e['id'] == v.get('eyes', 'brown')][0]['material']['diffuse']
    extras.append(('eyes', tex(eyeTex), (640, 0, 128, 128)))
    bmeta, bra = load('proxies/eyebrows_%s.pack' % v.get('brows', 'eyebrow001'))
    brows = fit(bmeta, bra, P)
    extras.append(('brows', tex(bmeta['material']['diffuse']), (640, 128, 256, 128)))
    atlas, rects = pack_atlas(rgb, extras)
    meshes = [(body, (0, 0, 1024, 1024)), (hair, rects['hair']), (eyes, rects['eyes']), (brows, rects['brows'])]
    pos, uv, w, idx, nrm, base_i = [], [], [], [], [], 0
    for m, rect in meshes:
        pos.append(m['pos']); uv.append(remap(m['uv'], rect)); w.append(m['w']); nrm.append(m['nrm'])
        idx.append(m['faces'] + base_i); base_i += len(m['pos'])
    pos, uv, w, idx, nrm = np.concatenate(pos), np.concatenate(uv), np.concatenate(w), np.concatenate(idx), np.concatenate(nrm)
    heads = skeleton(P)
    # Metres, feet on the floor, facing +Z.
    ground = P0[:13380, 1].min() if False else P[:13380, 1].min()
    pos = (pos - [0, ground, 0]) * .1
    heads = (heads - [0, ground, 0]) * .1
    tips = {'head': (joint(P, mh['head']['tail']) - [0, ground, 0]) * .1,
            'hand.L': (joint(P, mh['finger3-3.L']['tail']) - [0, ground, 0]) * .1,
            'hand.R': (joint(P, mh['finger3-3.R']['tail']) - [0, ground, 0]) * .1,
            'foot.L': (joint(P, mh['toe3-1.L']['tail']) - [0, ground, 0]) * .1,
            'foot.R': (joint(P, mh['toe3-1.R']['tail']) - [0, ground, 0]) * .1}
    for sd in 'LR':
        j = lambda n, end='head': joint(P, mh[n + '.' + sd][end])
        # Curl axis: across the knuckles, signed so a positive turn bends the
        # fingers the way MakeHuman's rest pose already slightly bends them.
        across = j('finger5-1') - j('finger2-1')
        across /= np.linalg.norm(across)
        bend = np.cross(j('finger3-2') - j('finger3-1'), j('finger3-3', 'tail') - j('finger3-2'))
        if np.dot(bend, across) < 0:
            across = -across
        tb = np.cross(j('finger1-2') - j('finger1-1'), j('finger1-3', 'tail') - j('finger1-2'))
        tips['curl.' + sd] = across
        tips['thumbcurl.' + sd] = tb / np.linalg.norm(tb)
        tips['palm.' + sd] = (j('finger3-1') - [0, ground, 0]) * .1
        # Each finger's own direction and knuckle axis: MakeHuman's rest hand is
        # fanned, so one shared axis would curl the outer fingers crooked.
        for n in '2345':
            d = j('finger%s-3' % n, 'tail') - j('finger%s-1' % n)
            d /= np.linalg.norm(d)
            ax = across - np.dot(across, d) * d
            tips['fdir%s.' % n + sd] = d
            tips['fax%s.' % n + sd] = ax / np.linalg.norm(ax)
        tips['thumbtip.' + sd] = (j('finger1-3', 'tail') - [0, ground, 0]) * .1
    bi, bw = top4(w)
    return {'nrm': nrm, 'pos': pos, 'uv': uv, 'bi': bi, 'bw': bw, 'idx': idx, 'heads': heads, 'tips': tips, 'atlas': atlas}


# Guests in summer park clothes, and the crew in uniform. Colours are RGB.
SHIRTS = [(214, 60, 52), (38, 64, 120), (240, 240, 236), (36, 36, 40), (70, 140, 90), (232, 186, 60), (96, 76, 140), (226, 120, 150), (60, 150, 190), (150, 150, 150)]
M, F = 1.0, 0.0
VARIANTS = [
    dict(gender=M, weight=.5, height=.55, skin='young_caucasian_male', hair='short02', outfit=[dict(file='outfit_male_casualsuit02.pack', tex='outfit_male_casualsuit02.jpg', legs='shorts', colors=[SHIRTS[0], None, None])], race={'caucasian': .8, 'african': .1, 'asian': .1}),
    dict(gender=M, weight=.62, height=.6, skin='young_african_male', hair='short04', outfit=[dict(file='outfit_male_casualsuit06.pack', tex='outfit_male_casualsuit06.jpg', colors=[SHIRTS[3], None, None])], race={'african': .9, 'caucasian': .1}, eyes='darkbrown'),
    dict(gender=F, weight=.45, height=.45, skin='young_caucasian_female', hair='ponytail01', outfit=[dict(file='outfit_female_casualsuit02.pack', tex='outfit_female_casualsuit02.jpg', legs='shorts', colors=[SHIRTS[2], None, None])], race={'caucasian': .9, 'asian': .1}, eyes='blue', brows='eyebrow002'),
    dict(gender=F, weight=.55, height=.5, skin='young_african_female', hair='afro01', outfit=[dict(file='outfit_female_casualsuit01.pack', tex='outfit_female_casualsuit01.jpg', colors=[SHIRTS[5], None, None])], race={'african': .9, 'caucasian': .1}, eyes='darkbrown', brows='eyebrow003'),
    dict(gender=M, weight=.85, height=.5, skin='middleage_caucasian_male', hair='short01', outfit=[dict(file='outfit_male_casualsuit04.pack', tex='outfit_male_casualsuit04.jpg', colors=[SHIRTS[1], None, None])], race={'caucasian': 1}, eyes='grey'),
    dict(gender=M, weight=.4, height=.42, skin='young_asian_male', hair='short03', outfit=[dict(file='outfit_male_casualsuit02.pack', tex='outfit_male_casualsuit02.jpg', legs='shorts', colors=[SHIRTS[4], None, None])], race={'asian': .9, 'caucasian': .1}, eyes='blackbrown'),
    dict(gender=F, weight=.4, height=.4, skin='young_asian_female', hair='bob02', outfit=[dict(file='outfit_female_sportsuit01.pack', tex='outfit_female_sportsuit01.jpg', colors=[SHIRTS[7], None, None])], race={'asian': .9, 'caucasian': .1}, eyes='blackbrown', brows='eyebrow004'),
    dict(gender=F, weight=.75, height=.5, skin='middleage_caucasian_female', hair='long01', outfit=[dict(file='outfit_female_casualsuit02.pack', tex='outfit_female_casualsuit02.jpg', colors=[SHIRTS[6], None, None])], race={'caucasian': 1}, hairTint=(120, 80, 50), eyes='green'),
    dict(gender=M, weight=.55, height=.7, skin='young_caucasian_male2', hair='short02', outfit=[dict(file='outfit_male_casualsuit06.pack', tex='outfit_male_casualsuit06.jpg', legs='shorts', colors=[SHIRTS[8], None, None])], race={'caucasian': .7, 'african': .3}, hairTint=(90, 60, 40)),
    dict(gender=F, weight=.5, height=.55, skin='young_caucasian_female2', hair='toigo_blunt_bob', outfit=[dict(file='outfit_female_casualsuit01.pack', tex='outfit_female_casualsuit01.jpg', colors=[SHIRTS[9], None, None])], race={'caucasian': 1}, eyes='brown'),
    dict(gender=M, weight=.7, height=.45, skin='middleage_african_male', hair='short01', outfit=[dict(file='outfit_male_casualsuit02.pack', tex='outfit_male_casualsuit02.jpg', legs='shorts', colors=[SHIRTS[5], None, None])], race={'african': 1}, eyes='darkbrown'),
    dict(gender=F, weight=.6, height=.48, skin='middleage_asian_female', hair='bob01', outfit=[dict(file='outfit_female_casualsuit02.pack', tex='outfit_female_casualsuit02.jpg', legs='shorts', colors=[SHIRTS[8], None, None])], race={'asian': 1}, eyes='brown'),
    # Large guests, for riders who may not fit the harness.
    dict(gender=M, weight=1.0, girth=.38, muscle=.35, height=.55, skin='middleage_caucasian_male', hair='short04', outfit=[dict(file='outfit_male_casualsuit06.pack', tex='outfit_male_casualsuit06.jpg', colors=[SHIRTS[1], None, None], reach=.6)], race={'caucasian': 1}, big=True),
    dict(gender=F, weight=1.0, girth=.32, muscle=.35, height=.5, skin='young_african_female', hair='bob02', outfit=[dict(file='outfit_female_casualsuit01.pack', tex='outfit_female_casualsuit01.jpg', colors=[SHIRTS[0], None, None], reach=.6)], race={'african': 1}, big=True, eyes='darkbrown'),
    # Ride crew: navy polo, khaki shorts. Maintenance: orange.
    dict(gender=M, weight=.5, height=.55, skin='young_caucasian_male', hair='short02', outfit=[dict(file='outfit_male_casualsuit02.pack', tex='outfit_male_casualsuit02.jpg', legs='shorts', colors=[(28, 80, 150), (190, 170, 128), (40, 40, 44)])], race={'caucasian': 1}, role='crew'),
    dict(gender=F, weight=.45, height=.5, skin='young_african_female', hair='ponytail01', outfit=[dict(file='outfit_female_casualsuit02.pack', tex='outfit_female_casualsuit02.jpg', legs='shorts', colors=[(28, 80, 150), (190, 170, 128), (40, 40, 44)])], race={'african': .8, 'caucasian': .2}, role='crew', eyes='darkbrown'),
    dict(gender=M, weight=.65, height=.5, skin='middleage_caucasian_male', hair='short01', outfit=[dict(file='outfit_male_casualsuit02.pack', tex='outfit_male_casualsuit02.jpg', colors=[(214, 110, 30), (60, 66, 80), (40, 40, 44)])], race={'caucasian': 1}, role='maint'),
]


def main():
    os.makedirs(OUT, exist_ok=True)
    only = [int(x) for x in os.environ.get('ONLY', '').split(',') if x]
    chunks, meta, offset = [], [], 0
    for n, v in enumerate(VARIANTS):
        if only and n not in only:
            continue
        print('variant', n, v['skin'], v['hair'], flush=True)
        r = person(v)
        img = Image.fromarray((np.clip(r['atlas'], 0, 1) * 255).astype(np.uint8), 'RGBA')
        img.save(os.path.join(OUT, 'people-%d.webp' % n), 'WEBP', quality=74, method=6)
        lo, hi = r['pos'].min(0), r['pos'].max(0)
        q = np.round((r['pos'] - lo) / (hi - lo) * 65535).astype(np.uint16)
        uvq = np.round(np.clip(r['uv'], 0, 1) * 65535).astype(np.uint16)
        bw = np.round(r['bw'] * 255).astype(np.uint8)
        fix = 255 - bw.sum(1).astype(int)
        bw[:, 0] = (bw[:, 0].astype(int) + fix).astype(np.uint8)
        nq = np.round(np.clip(r['nrm'], -1, 1) * 127).astype(np.int8)
        arrays = [q.tobytes(), nq.tobytes(), uvq.tobytes(), r['bi'].astype(np.uint8).tobytes(), bw.tobytes(), r['idx'].astype(np.uint16).tobytes()]
        entry = {'n': n, 'vertices': len(q), 'indices': int(r['idx'].size), 'lo': lo.round(5).tolist(), 'hi': hi.round(5).tolist(),
                 'heads': r['heads'].round(5).tolist(), 'tips': {k: np.round(t, 5).tolist() for k, t in r['tips'].items()},
                 'gender': 'male' if v['gender'] > .5 else 'female', 'big': bool(v.get('big')), 'role': v.get('role', 'guest'), 'offset': offset}
        for b in arrays:
            pad = (-len(b)) % 4
            chunks.append(b + b'\0' * pad)
            offset += len(b) + pad
        meta.append(entry)
    open(os.path.join(OUT, 'people.bin'), 'wb').write(b''.join(chunks))
    import base64
    info = {'bones': NAMES, 'parents': [NAMES.index(p) if p else -1 for _, p in BONES], 'variants': meta}
    with open(os.path.join(OUT, 'data.js'), 'w') as js:
        js.write('// Generated by tools/people.py from CC0 MakeHuman data. Do not edit.\n')
        js.write('export const info=' + json.dumps(info, separators=(',', ':')) + '\n')
        js.write("export const bin='" + base64.b64encode(b''.join(chunks)).decode() + "'\n")
        js.write('export const atlases=[' + ','.join("'data:image/webp;base64," + base64.b64encode(open(os.path.join(OUT, 'people-%d.webp' % m['n']), 'rb').read()).decode() + "'" for m in meta) + ']\n')
    json.dump({'bones': NAMES, 'parents': [NAMES.index(p) if p else -1 for _, p in BONES], 'variants': meta,
               'source': 'MakeHuman CC0 1.0 (base mesh, targets, skins, proxies, hair, eyes, eyebrows), via the ara3d-data npm package'},
              open(os.path.join(OUT, 'people.json'), 'w'))


if __name__ == '__main__':
    main()
