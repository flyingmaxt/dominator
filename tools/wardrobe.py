"""Who comes to the park: which characters of the library, how they are built and what they wear.

body: whose outfit, arms and legs; head: whose head on it (its own if not named);
build: see tools/avatars.py; height in metres; dye: which clothes may take another color.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage

OTHER, SKIN, HAIR, EYE, SHIRT, PANTS, MOUTH, LASH, TAG = range(9)
M, F = 'male', 'female'
PEOPLE = [
    # Men.
    dict(body='Male_Adult_01', gender=M, height=1.80),
    dict(body='Male_Adult_09', gender=M, height=1.72, paint='blank'),
    dict(body='Male_Adult_16', gender=M, height=1.83),
    dict(body='Male_Adult_16', head='Male_Adult_12', gender=M, height=1.86),
    dict(body='Male_Adult_01', head='Male_Adult_17', gender=M, height=1.75),
    dict(body='Male_Adult_06', gender=M, height=1.78),
    dict(body='Sports_Male_04', gender=M, height=1.81),
    dict(body='Male_Adult_11', head='Male_Adult_14', gender=M, height=1.77, build='STOUT'),
    dict(body='Male_Adult_09', head='Male_Adult_04', gender=M, height=1.79, paint='blank'),
    dict(body='Male_Adult_01', head='Construction_Male_03', gender=M, height=1.82, build='STOUT'),
    dict(body='Male_Adult_20', gender=M, height=1.76),
    dict(body='Male_Adult_17', gender=M, height=1.74, dye=''),
    # Women.
    dict(body='Female_Adult_01', gender=F, height=1.68),
    dict(body='Female_Adult_08', gender=F, height=1.65),
    dict(body='Female_Adult_17', gender=F, height=1.70),
    dict(body='Female_Party_02', gender=F, height=1.66, dye=''),
    dict(body='Female_Adult_03', gender=F, height=1.61),
    dict(body='Female_Adult_12', gender=F, height=1.64, dye='pants'),
    dict(body='Sports_Female_02', gender=F, height=1.63),
    dict(body='Male_Adult_01', head='Pilot_Female_02', gender=F, height=1.66, size=.95, build='HERFULL', drop=['hat']),
    dict(body='Female_Adult_13', gender=F, height=1.69, dye='pants'),
    # Children, tall enough to ride or nearly.
    dict(body='Male_Child_01', gender=M, height=1.44, child=True),
    dict(body='Male_Child_02', gender=M, height=1.40, child=True),
    dict(body='Female_Child_01', gender=F, height=1.42, child=True),
    # Large guests, for riders who may not fit the harness.
    dict(body='Male_Adult_11', gender=M, height=1.80, build='HEAVY', big=True),
    dict(body='Male_Adult_16', head='Male_Adult_12', gender=M, height=1.84, build='HEAVY', big=True),
    dict(body='Female_Adult_01', head='Medical_Female_01', gender=F, height=1.66, build='HEAVYF', big=True),
    # Ride crew: polo, khaki shorts, name tag, lanyard. The polo is made blue and may be dyed.
    dict(body='Male_Adult_01', head='Male_Adult_20', gender=M, height=1.79, role='crew', paint='polo', extra='badges', name='MATT'),
    dict(body='Male_Adult_01', head='Pilot_Female_02', gender=F, height=1.67, size=.95, build='HERS', role='crew', paint='polo', extra='badges', name='JAZMIN', drop=['hat']),
    dict(body='Male_Adult_01', head='Male_Adult_12', gender=M, height=1.83, role='crew', paint='polo', extra='badges', name='DEVON'),
    dict(body='Male_Adult_01', head='Female_Adult_01', gender=F, height=1.70, size=.95, build='HERS', role='crew', paint='polo', extra='badges', name='KATIE'),
    dict(body='Male_Adult_01', head='Male_Adult_17', gender=M, height=1.76, role='crew', paint='polo', extra='badges', name='ALEX'),
    # Maintenance: high-visibility vest and helmet.
    dict(body='Construction_Male_07', gender=M, height=1.80, role='maint', dye=''),
    dict(body='Construction_Male_03', gender=M, height=1.82, role='maint', dye=''),
]
LOOKS = {'Male_Adult_14': dict(bald=True), 'Male_Child_02': dict(skin=8.5, covered=True)}


def plain(v, b, kind, im, part):
    return im


def dyes(v, b, im, rasterize):
    """The base color of shirt and trousers, where they may be dyed another."""
    t = np.nonzero(b.mat == 'body')[0]
    part = rasterize(b.uv[b.tris[t]], b.part[t], im.shape[0], 0)
    out = []
    for name, p in (('shirt', SHIRT), ('pants', PANTS)):
        on = part == p
        out.append([int(round(x * 255)) for x in np.median(im[on][:, :3], 0)] if on.sum() > 500 and name in v.get('dye', 'shirt pants') else None)
    return out


def blank(v, b, kind, im, part):
    """The print off a t-shirt; its folds stay in the relief."""
    if kind != 'body':
        return im
    n = im.shape[0]
    y, x = np.mgrid[0:n, 0:n] / n
    on = (part == SHIRT) & (x > .33) & (x < .67) & (y > .50) & (y < .86)
    calm = np.stack([ndimage.median_filter(im[::4, ::4, c], 41) for c in range(3)], -1)
    calm = np.asarray(Image.fromarray((calm * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)) / 255
    k = ndimage.gaussian_filter(on.astype(float), 6)[..., None]
    weave = np.random.default_rng(4).normal(0, .008, (n, n, 1))
    im[..., :3] = im[..., :3] * (1 - k) + np.clip(calm + weave, 0, 1) * k
    return im


POLO = np.array([26, 74, 150]) / 255


def polo(v, b, kind, im, part):
    """A plain uniform polo out of the striped one: the light cloth between the stripes, dyed."""
    if kind != 'body':
        return im
    on = part == SHIRT
    luma = im[..., :3] @ np.array([.299, .587, .114])
    inside = np.where(on, luma, 0)
    base = ndimage.grey_closing(inside, 15)
    trim = base < .45
    trim = ndimage.binary_opening(trim & on, iterations=3)
    base = ndimage.gaussian_filter(base, 1.6)
    cloth = on & ~trim
    shade = np.where(trim, luma / max(1e-3, np.median(luma[trim])) * .4 + .5, 1 + (base / np.median(base[cloth]) - 1) * 1.25)
    soft = ndimage.gaussian_filter(trim.astype(float), 1.5)
    shade = shade * (1 - .1 * soft)
    weave = np.random.default_rng(7).normal(0, .018, on.shape)
    out = np.clip(POLO * np.clip(shade + weave, .35, 1.35)[..., None], 0, 1)
    im[..., :3] = np.where(on[..., None], out, im[..., :3])
    return im


def front(b, x, y):
    """The foremost point of the clothes at a place, its slope, and the corner nearest to it."""
    t = b.pos[b.corner[b.tris[np.isin(b.part, [SHIRT, SKIN]) & (b.mat != 'opacity')]]]
    a, u, v = t[:, 0], t[:, 1] - t[:, 0], t[:, 2] - t[:, 0]
    det = u[:, 0] * v[:, 1] - u[:, 1] * v[:, 0]
    det = np.where(np.abs(det) < 1e-9, 1e-9, det)
    px, py = x - a[:, 0], y - a[:, 1]
    s, r = (px * v[:, 1] - py * v[:, 0]) / det, (u[:, 0] * py - u[:, 1] * px) / det
    ok = (s >= -1e-6) & (r >= -1e-6) & (s + r <= 1 + 1e-6)
    z = np.where(ok, a[:, 2] + s * u[:, 2] + r * v[:, 2], -1e9)
    i = z.argmax()
    n = np.cross(u[i], v[i])
    n = n / np.linalg.norm(n)
    return np.array([x, y, z[i]]), n if n[2] > 0 else -n


def spare(b, rasterize, n, size, tile):
    """A free corner of a picture for something new, if there is one."""
    t = np.nonzero(b.mat == tile)[0]
    used = rasterize(b.uv[b.tris[t]], b.part[t], n, 5) >= 0
    used[:3] = used[-3:] = used[:, :3] = used[:, -3:] = True
    s = np.pad(np.cumsum(np.cumsum(used, 0), 1), ((1, 0), (1, 0)))
    w, h = size
    free = s[h:, w:] - s[:-h, w:] - s[h:, :-w] + s[:-h, :-w]
    y, x = np.unravel_index(free.argmin(), free.shape)
    return (x, y) if free[y, x] == 0 else None


def badges(b, v, A, sheets):
    """Name tag on the left of the chest, and an ID card on a lanyard."""
    W, H = 150, 132
    n = A.TILE
    tile, k, (x0, y0) = next((t, k, at) for k in (1, .8, .64) for t in ('body', 'head') for at in [spare(b, A.rasterize, n, (round(W * k), round(H * k)), t)] if at)
    color, relief = sheets[tile]
    small = k
    art = Image.new('RGB', (W, H), (20, 20, 22))
    d = ImageDraw.Draw(art)
    face = lambda s: ImageFont.load_default(s)
    # Name tag: one color (blue pixels may be dyed), the name in white.
    d.rectangle((0, 0, 149, 52), fill=(24, 54, 140))
    d.text((75, 16), v['name'], font=face(26), anchor='mm', fill=(255, 255, 255))
    d.text((75, 39), 'DORNEY PARK', font=face(13), anchor='mm', fill=(255, 255, 255))
    # ID card, and the strap's cloth beside it.
    d.rectangle((2, 56, 49, 129), fill=(238, 240, 242))
    d.rectangle((2, 56, 49, 66), fill=(168, 32, 40))
    d.rectangle((14, 71, 37, 98), fill=(120, 140, 160))
    d.ellipse((20, 75, 31, 88), fill=(196, 156, 130))
    d.rectangle((16, 89, 35, 98), fill=(60, 70, 90))
    d.rectangle((8, 104, 43, 107), fill=(60, 60, 66))
    d.rectangle((8, 112, 36, 114), fill=(130, 130, 136))
    d.rectangle((56, 56, 147, 74), fill=(26, 26, 30))
    for x in range(58, 146, 4):
        d.line((x, 56, x, 74), fill=(38, 38, 44))
    d.rectangle((56, 80, 80, 104), fill=(178, 180, 184))
    art = art.resize((round(W * k), round(H * k)), Image.LANCZOS)
    color[y0:y0 + art.height, x0:x0 + art.width, :3] = np.asarray(art) / 255
    relief[y0:y0 + art.height, x0:x0 + art.width] = [.5, .5, .75]
    uv = lambda x, y: ((x0 + x * small) / n, 1 - (y0 + y * small) / n)
    neck = b.heads[A.AT['neck']]
    cloth = np.unique(b.corner[b.tris[np.isin(b.part, [SHIRT])]])
    tree = A.cKDTree(b.pos[cloth])
    pts, wts, nrm, tex, tri = [], [], [], [], []

    def quad(corners, places, normal=None, at=None):
        """Two triangles; they move with the cloth under at (or under each corner)."""
        k = len(pts)
        c = np.array(corners, float)
        m = np.cross(c[1] - c[0], c[2] - c[0])
        m = m / np.linalg.norm(m)
        for p, q in zip(c, places):
            pts.append(p)
            wts.append(b.w[cloth[tree.query(p if at is None else at)[1]]])
            nrm.append(m if normal is None else normal)
            tex.append(uv(*q))
        tri.extend([(k, k + 1, k + 2), (k, k + 2, k + 3)])

    def plate(at, right, up, out, w, h, deep, box):
        """A thin card standing on a surface, its face out of the picture's box."""
        c = [at + right * sx * w / 2 + up * sy * h / 2 + out * deep for sx, sy in ((-1, 1), (-1, -1), (1, -1), (1, 1))]
        o = [p - out * deep * .98 for p in c]
        x1, y1, x2, y2 = box
        quad(c, ((x1, y1), (x1, y2), (x2, y2), (x2, y1)), out, at)
        for i in range(4):
            j = (i + 1) % 4
            quad([o[i], o[j], c[j], c[i]], ((x1 + 1, y1 + 1),) * 4, None, at)

    # The name tag lies on the cloth, level.
    k = b.pos[:, 1].max() / 182
    at, out = front(b, 9.4 * k, neck[1] - 17.5 * k)
    out = np.array([out[0], out[1] * .6, out[2]])
    out /= np.linalg.norm(out)
    right = np.cross([0, 1, 0], out)
    right /= np.linalg.norm(right)
    plate(at + out * .1, right, np.cross(out, right), out, 7.4 * k, 2.6 * k, .3, (2, 2, 147, 50))
    # The strap runs from under the collar down to the clip.
    low = neck[1] - 31 * k
    for side in (1, -1):
        way = []
        for u in np.linspace(0, 1, 11):
            x, y = side * (6.6 * (1 - u) ** 1.15 + .55) * k, (neck[1] - 4.5 * k) * (1 - u) + low * u
            p, m = front(b, x, y)
            way.append((p, m))
        # Cloth under tension spans the hollows.
        z = np.array([p[2] for p, _ in way])
        for _ in range(12):
            z[1:-1] = np.maximum(z[1:-1], (z[:-2] + z[2:]) / 2)
        way = [(np.array([p[0], p[1], q + .22]), m) for (p, m), q in zip(way, z)]
        for (p, m), (q, o) in zip(way, way[1:]):
            along = q - p
            across = np.cross(along, [0, 0, 1.0])
            across = across / np.linalg.norm(across) * .75 * k * side
            c = [p - across, q - across, q + across, p + across] if side < 0 else [p + across, q + across, q - across, p - across]
            quad(c if np.cross(c[1] - c[0], c[2] - c[0])[2] > 0 else c[::-1], ((58, 58), (90, 58), (90, 72), (58, 72)))
    p, m = front(b, 0, low)
    p[2] = way[-1][0][2]
    flat = np.array([0, 0, 1.0])
    plate(p + [0, -1.2 * k, 0], np.array([1.0, 0, 0]), np.array([0, 1.0, 0]), flat, 1.3 * k, 2.6 * k, .35, (56, 80, 80, 104))
    # The card hangs from the clip and lies against the shirt lower down.
    top, foot = p[2] + .1, max(front(b, x * k, low - y * k)[0][2] for x in (-2.8, 0, 2.8) for y in (8, 11)) + .15
    up = np.array([0, 8.4 * k, top - foot])
    up /= np.linalg.norm(up)
    plate(np.array([0, low - 6.6 * k, (top + foot) / 2]), np.array([1.0, 0, 0]), up, np.array([0, -up[2], up[1]]), 5.4 * k, 8.4 * k, .2, (2, 56, 49, 129))
    # Onto the body.
    n0, c0, t0 = len(b.pos), len(b.corner), len(tri)
    b.pos, b.w = np.concatenate([b.pos, pts]), np.concatenate([b.w, wts])
    b.corner = np.concatenate([b.corner, np.arange(len(pts)) + n0])
    b.uv, b.normal = np.concatenate([b.uv, tex]), np.concatenate([b.normal, nrm])
    b.tris = np.concatenate([b.tris, np.array(tri) + c0])
    b.mat, b.part = np.concatenate([b.mat, [tile] * t0]), np.concatenate([b.part, [TAG] * t0])
    b.shapes = {s: np.concatenate([d, np.zeros((len(pts), 3))]) for s, d in b.shapes.items()}
