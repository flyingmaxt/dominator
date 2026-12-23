"""A small reader for binary FBX files: meshes, skin weights, bones and face shapes.

Only what tools/avatars.py needs. It reads data and runs nothing from the file.
"""
import struct
import zlib
import numpy as np


class Node:
    __slots__ = ('name', 'props', 'kids')

    def __init__(self, name, props, kids):
        self.name, self.props, self.kids = name, props, kids

    def get(self, name):
        return next((k for k in self.kids if k.name == name), None)

    def all(self, name):
        return [k for k in self.kids if k.name == name]

    def array(self, name):
        k = self.get(name)
        return None if k is None else k.props[0]


SCALARS = {'Y': '<h', 'C': '<?', 'I': '<i', 'F': '<f', 'D': '<d', 'L': '<q'}
ARRAYS = {'f': '<f4', 'd': '<f8', 'l': '<i8', 'i': '<i4', 'b': 'u1'}


def read(path):
    b = open(path, 'rb').read()
    if b[:20] != b'Kaydara FBX Binary  ':
        raise ValueError(path + ' is not a binary FBX file')
    head = '<QQQ' if struct.unpack_from('<I', b, 23)[0] >= 7500 else '<III'

    def prop(o):
        t = chr(b[o])
        o += 1
        if t in SCALARS:
            return struct.unpack_from(SCALARS[t], b, o)[0], o + struct.calcsize(SCALARS[t])
        if t in 'SR':
            n = struct.unpack_from('<I', b, o)[0]
            d = b[o + 4:o + 4 + n]
            return (d.decode('utf-8', 'replace') if t == 'S' else d), o + 4 + n
        n, packed, size = struct.unpack_from('<III', b, o)
        d = b[o + 12:o + 12 + size]
        return np.frombuffer(zlib.decompress(d) if packed else d, ARRAYS[t], n), o + 12 + size

    def node(o):
        end, n, _ = struct.unpack_from(head, b, o)
        o += struct.calcsize(head)
        size = b[o]
        name = b[o + 1:o + 1 + size].decode()
        o += 1 + size
        if not end:
            return None, o
        props, kids = [], []
        for _ in range(n):
            p, o = prop(o)
            props.append(p)
        while o < end:
            k, o = node(o)
            if k is None:
                break
            kids.append(k)
        return Node(name, props, kids), end

    top, o = [], 27
    while o < len(b) - 200:
        n, o = node(o)
        if n is None:
            break
        top.append(n)
    return Node('', [], top)


def character(path):
    """The skinned mesh of one character, in world space (centimetres, Y up)."""
    r = read(path)
    objects = r.get('Objects')
    title = lambda k: k.props[1].split('\0')[0]
    byid = {k.props[0]: k for k in objects.kids}
    links = [c.props for c in r.get('Connections').kids if c.props[0] == 'OO']
    up, down = {}, {}
    for c in links:
        up.setdefault(c[1], []).append(c[2])
        down.setdefault(c[2], []).append(c[1])
    meshes = [g for g in objects.all('Geometry') if g.props[2] == 'Mesh']
    g = max(meshes, key=lambda m: len(m.array('Vertices')))
    v = g.array('Vertices').reshape(-1, 3).astype(float)
    corner = g.array('PolygonVertexIndex').astype(int)
    layer = g.get('LayerElementUV')
    uv = layer.array('UV').reshape(-1, 2)[layer.array('UVIndex')]
    layer = g.get('LayerElementNormal')
    normal = layer.array('Normals').reshape(-1, 3)
    if layer.get('NormalsIndex'):
        normal = normal[layer.array('NormalsIndex')]
    layer = g.get('LayerElementMaterial').array('Materials')
    tris, mats, start = [], [], 0
    for p, end in enumerate(np.nonzero(corner < 0)[0]):
        for k in range(start + 1, end):
            tris.append((start, k, k + 1))
            mats.append(layer[p] if len(layer) > 1 else layer[0])
        start = end + 1
    model = next(u for u in up[g.props[0]] if byid[u].name == 'Model')
    surfaces = [title(byid[k]) for k in down[model] if k in byid and byid[k].name == 'Material']
    skin = next(d for d in objects.all('Deformer') if d.props[2] == 'Skin' and g.props[0] in up.get(d.props[0], []))
    bones, world = {}, None
    for k in down[skin.props[0]]:
        d = byid[k]
        bone = next(title(byid[b]) for b in down[k] if b in byid and byid[b].name == 'Model')
        here, there = (d.array(n).reshape(4, 4).T for n in ('Transform', 'TransformLink'))
        idx, w = d.array('Indexes'), d.array('Weights')
        bones[bone] = (there[:3, 3], idx if idx is not None else np.zeros(0, int), w if w is not None else np.zeros(0))
        world = there @ here if world is None else world
    M = world[:3, :3]
    shapes = {title(s): (s.array('Indexes').astype(int), s.array('Vertices').reshape(-1, 3) @ M.T)
              for s in objects.all('Geometry') if s.props[2] == 'Shape'}
    turn = M / np.cbrt(np.linalg.det(M))
    return dict(pos=v @ M.T + world[:3, 3], corner=np.where(corner < 0, -corner - 1, corner), uv=uv, normal=normal @ turn.T,
                tris=np.array(tris), mats=np.array(mats), surfaces=surfaces, bones=bones, shapes=shapes)
