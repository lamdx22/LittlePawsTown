# Builds every 3D model of Little Paws Town into tools/art/town.raw.glb;
# `npm run art:pack` then compresses it to src/assets/town.glb, which the game loads.
#
# Run it inside Blender (Text editor, or `blender --background --python tools/art/build_town.py`).
# It works in its own scene ("LittlePaws") and leaves the other scenes alone.
#
# Conventions: Z up, models face -Y (which becomes +Z in glTF / Three.js), 1 unit = 1 metre-ish.
# Colour lives in vertex colours, with ambient occlusion baked into them: the game needs no textures.

import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree

ROOT = globals().get("LPT_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "tools", "art", "town.raw.glb")
SCENE = "LittlePaws"

rnd = random.Random(7)
pi = math.pi


def lin(h):
    h = h.lstrip("#")
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return Vector(out)


def jitter(c, amt=0.08):
    k = 1 + rnd.uniform(-amt, amt)
    return Vector((c[0] * k * (1 + rnd.uniform(-amt, amt) * .4), c[1] * k, c[2] * k * (1 + rnd.uniform(-amt, amt) * .4)))


def T(loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1)):
    if isinstance(scale, (int, float)):
        scale = (scale,) * 3
    return Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(scale))


class Mesh:
    """Collects coloured parts into one mesh."""

    def __init__(self, name):
        self.name = name
        self.v, self.f, self.c, self.glow = [], [], [], []

    # `grad`: how much lighter the top / darker the bottom of the part is.
    def add(self, bm, mat, color, grad=0.18, glow=False, color2=None):
        col = lin(color) if isinstance(color, str) else color
        col2 = lin(color2) if isinstance(color2, str) else color2
        bm.verts.ensure_lookup_table()
        base = len(self.v)
        pts = [mat @ v.co for v in bm.verts]
        zs = [p.z for p in pts]
        lo, hi = min(zs), max(zs)
        span = max(hi - lo, 1e-5)
        flip = mat.determinant() < 0
        for i, v in enumerate(bm.verts):
            v.index = i
        self.v += pts
        for f in bm.faces:
            idx = [v.index for v in f.verts]
            if flip:
                idx.reverse()
            self.f.append([base + i for i in idx])
            cs = []
            for i in idx:
                t = (pts[i].z - lo) / span
                b = col.lerp(col2, t) if col2 is not None else col
                cs.append(b * (1 - grad + 2 * grad * t))
            self.c.append(cs)
            self.glow.append(glow)
        bm.free()
        return self

    def box(self, size, loc=(0, 0, 0), color="#ffffff", rot=(0, 0, 0), bevel=0.03, taper=1.0, seg=2, **k):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            s = taper if v.co.z > 0 else 1
            v.co = Vector((v.co.x * size[0] * s, v.co.y * size[1] * s, v.co.z * size[2]))
        if bevel:
            b = min(bevel, min(size) * .45)
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, profile=.5, affect='EDGES')
        return self.add(bm, T(loc, rot), color, **k)

    def cyl(self, r1, r2, h, loc=(0, 0, 0), color="#ffffff", rot=(0, 0, 0), seg=14, bevel=0.0, scale=(1, 1, 1), **k):
        """Its base sits at `loc`."""
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r1, radius2=max(r2, 1e-4), depth=h)
        bmesh.ops.translate(bm, verts=bm.verts[:], vec=(0, 0, h / 2))
        if bevel:
            caps = [e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-6]
            bmesh.ops.bevel(bm, geom=caps, offset=bevel, segments=2, profile=.5, affect='EDGES')
        return self.add(bm, T(loc, rot, scale), color, **k)

    def ball(self, r, loc=(0, 0, 0), color="#ffffff", scale=(1, 1, 1), rot=(0, 0, 0), sub=3, bump=0.0, freq=1.5, shape=None, **k):
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r)
        if bump:
            off = Vector((rnd.uniform(0, 50), rnd.uniform(0, 50), rnd.uniform(0, 50)))
            for v in bm.verts:
                v.co *= 1 + bump * noise.noise(v.co * freq / r + off)
        if shape:
            for v in bm.verts:
                v.co = shape(v.co)
        return self.add(bm, T(loc, rot, scale), color, **k)

    def tube(self, pts, radii, color, seg=8, smooth=0, **k):
        pts = [Vector(p) for p in pts]
        if isinstance(radii, (int, float)):
            radii = [radii] * len(pts)
        if smooth:  # Catmull-Rom through the points
            P, R = [], []
            for i in range(len(pts) - 1):
                a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
                for j in range(smooth):
                    t = j / smooth
                    P.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
                    R.append(radii[i] + (radii[i + 1] - radii[i]) * t)
            pts, radii = P + [pts[-1]], R + [radii[-1]]
        bm = bmesh.new()
        rings = []
        up = Vector((0, 0, 1))
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            a = d.cross(up if abs(d.z) < .9 else Vector((0, 1, 0)))
            if rings and a.dot(last) < 0:
                a = -a
            a.normalize()
            last = a
            b = d.cross(a)
            rings.append([bm.verts.new(p + (a * math.cos(t) + b * math.sin(t)) * radii[i])
                          for t in [2 * pi * j / seg for j in range(seg)]])
        for r0, r1 in zip(rings, rings[1:]):
            for j in range(seg):
                bm.faces.new((r0[j], r0[(j + 1) % seg], r1[(j + 1) % seg], r1[j]))
        bm.faces.new(rings[0][::-1])
        bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        return self.add(bm, Matrix(), color, **k)

    def lathe(self, prof, color, loc=(0, 0, 0), seg=18, rot=(0, 0, 0), scale=(1, 1, 1), **k):
        """prof: [(radius, z)...] bottom to top."""
        bm = bmesh.new()
        rings = [[bm.verts.new((r * math.cos(2 * pi * j / seg), r * math.sin(2 * pi * j / seg), z)) for j in range(seg)]
                 for r, z in prof]
        for a, b in zip(rings, rings[1:]):
            for j in range(seg):
                bm.faces.new((a[j], a[(j + 1) % seg], b[(j + 1) % seg], b[j]))
        bm.faces.new(rings[0][::-1])
        bm.faces.new(rings[-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-5)
        return self.add(bm, T(loc, rot, scale), color, **k)

    def poly(self, pts, depth, color, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, **k):
        """A flat shape in XZ, extruded along Y (centred)."""
        bm = bmesh.new()
        f = bm.faces.new([bm.verts.new((x, -depth / 2, z)) for x, z in pts])
        r = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, depth, 0))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        if bevel:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, profile=.5, affect='EDGES')
        return self.add(bm, T(loc, rot), color, **k)

    def raw(self, pts, col, kind=False, up=None):
        """One face; `up` is the side it has to look at."""
        pts = [Vector(p) for p in pts]
        if up is not None and (pts[1] - pts[0]).cross(pts[2] - pts[0]).dot(Vector(up)) < 0:
            pts.reverse()
        n = len(self.v)
        self.v += pts
        self.f.append(list(range(n, n + len(pts))))
        self.c.append([col] * len(pts))
        self.glow.append(kind)

    def finish(self, parent=None, loc=(0, 0, 0), ground=True, ao=0.62, rays=22, reach=None, sharp=42):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([tuple(p) for p in self.v], [], self.f)
        me.update()
        # ambient occlusion, per vertex
        verts = [Vector(p) for p in self.v]
        faces = list(self.f)
        size = max((max(p[i] for p in verts) - min(p[i] for p in verts)) for i in range(3))
        reach = reach or max(.25, size * .35)
        bv = list(verts)
        if ground:
            n = len(bv)
            bv += [Vector((-99, -99, -.01)), Vector((99, -99, -.01)), Vector((99, 99, -.01)), Vector((-99, 99, -.01))]
            faces = faces + [[n, n + 1, n + 2, n + 3]]
        tree = BVHTree.FromPolygons(bv, faces, all_triangles=False)
        dirs = []
        for i in range(rays):
            z = (i + .5) / rays
            a = i * 2.399963
            r = math.sqrt(1 - z * z)
            dirs.append(Vector((r * math.cos(a), r * math.sin(a), z)))
        occ = []
        for i, v in enumerate(me.vertices):
            n = v.normal
            q = Vector((0, 0, 1)).rotation_difference(n)
            o = verts[i] + n * .012
            hit = 0
            for d in dirs:
                h = tree.ray_cast(o, q @ d, reach)
                if h[0] is not None:
                    hit += 1 - h[3] / reach * .7
            occ.append(1 - ao * min(1, hit / rays * 1.25))
        ca = me.color_attributes.new("Col", 'BYTE_COLOR', 'CORNER')
        li = 0
        for fi, poly in enumerate(me.polygons):
            for k, vi in enumerate(poly.vertices):
                c = self.c[fi][k]
                o = 1 if self.glow[fi] else occ[vi]
                # occluded areas lean to a warm violet, as painted shadows do
                ca.data[li].color = (min(1, c[0] * o), min(1, c[1] * o ** 1.12), min(1, c[2] * o ** .92), 1)
                li += 1
        me.materials.append(material("paint"))
        if any(self.glow):
            me.materials.append(material("glow"))
            for fi, poly in enumerate(me.polygons):
                poly.material_index = 1 if self.glow[fi] else 0
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(sharp))
        ob = bpy.data.objects.new(self.name, me)
        ob.location = loc
        scene.collection.objects.link(ob)
        if parent:
            ob.parent = parent
            ob['pivot'] = [loc[0], loc[2], -loc[1]]  # in glTF axes: compression rewrites node transforms
        return ob


def material(name):
    key = "lpt_" + name
    m = bpy.data.materials.get(key)
    if m:
        return m
    m = bpy.data.materials.new(key)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value = .85
    at = nt.nodes.new('ShaderNodeVertexColor')
    at.layer_name = "Col"
    nt.links.new(at.outputs['Color'], bsdf.inputs['Base Color'])
    if name == "glow":
        nt.links.new(at.outputs['Color'], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 1
    return m


def empty(name, parent=None):
    ob = bpy.data.objects.new(name, None)
    scene.collection.objects.link(ob)
    if parent:
        ob.parent = parent
    return ob


# ─────────────────────────────── palette ───────────────────────────────
WOOD, WOOD_D, WOOD_L = "#8a5a35", "#5f3d27", "#b98350"
CREAM, STONE, STONE_D = "#f7ead0", "#b9b2a6", "#8d877f"
RED, PURPLE, PURPLE_D = "#c65246", "#7e5bb0", "#5d4190"
LEAF, LEAF_D, LEAF_L = "#569a38", "#2a6f4a", "#9fcb46"
GLOW = "#ffd27a"


# the finer building blocks, and the models that fill a file of their own
for _part in ("parts", "build_finer"):
    exec(compile(open(os.path.join(ROOT, "tools", "art", _part + ".py"), encoding="utf8").read(), _part + ".py", "exec"))


# ─────────────────────────────── roofs ───────────────────────────────
def curved_roof(m, w, d, h, z, color, sag=.18, flare=1.55, rows=8, thick=.12, center=(0, 0), gable=CREAM, turn=False):
    """A storybook gable roof: shallow at the eaves, steep at the top, sagging in the middle.
    The ridge runs along X, or along Y when `turn`."""
    base = lin(color)
    rotz = pi / 2 if turn else 0
    place = Matrix.Translation((center[0], center[1], 0)) @ Matrix.Rotation(rotz, 4, 'Z')

    def pt(u, t, side, lift=0):  # u along the ridge 0..1, t from the eave 0 to the ridge 1
        y = side * d / 2 * (1 - t)
        zz = z + h * t ** flare - sag * (1 - (2 * u - 1) ** 2) * (.35 + .65 * t) + lift
        x = (u - .5) * w * (1 + .07 * t)
        return Vector((x, y, zz))

    # the slab
    bm = bmesh.new()
    nu, nt = 8, 8
    for side in (-1, 1):
        top = [[bm.verts.new(pt(i / nu, j / nt, side)) for j in range(nt + 1)] for i in range(nu + 1)]
        bot = [[bm.verts.new(pt(i / nu, j / nt, side, -thick)) for j in range(nt + 1)] for i in range(nu + 1)]
        for i in range(nu):
            for j in range(nt):
                bm.faces.new((top[i][j], top[i + 1][j], top[i + 1][j + 1], top[i][j + 1]))
                bm.faces.new((bot[i][j], bot[i][j + 1], bot[i + 1][j + 1], bot[i + 1][j]))
        for i in range(nu):
            bm.faces.new((top[i][0], bot[i][0], bot[i + 1][0], top[i + 1][0]))
        for j in range(nt):
            bm.faces.new((top[0][j], top[0][j + 1], bot[0][j + 1], bot[0][j]))
            bm.faces.new((top[nu][j], bot[nu][j], bot[nu][j + 1], top[nu][j + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m.add(bm, place, base * .6, grad=.1)

    # shingles
    cols = max(6, round(w / .34))
    for side in (-1, 1):
        for r in range(rows):
            t0 = r / rows
            t1 = min(1, (r + 1.35) / rows)
            for c in range(cols + (r % 2)):
                u = (c + .5 - (.5 if r % 2 else 0)) / cols
                u = max(.02, min(.98, u))
                a, b = pt(u, t0, side, .035), pt(u, t1, side, .015)
                mid = (a + b) / 2
                along = (b - a)
                ln = along.length
                yv = along.normalized()
                xv = (pt(min(1, u + .04), t0, side) - pt(max(0, u - .04), t0, side)).normalized()
                zv = xv.cross(yv).normalized()
                if zv.z < 0:
                    zv = -zv
                    xv = -xv
                rot = Matrix((xv, yv, zv)).transposed().to_4x4()
                bm2 = bmesh.new()
                tw = w / cols * .96 / 2
                th = .035
                # a rounded tile
                prof = [(-tw, ln / 2), (-tw, -ln * .28), (-tw * .6, -ln * .46), (0, -ln * .52), (tw * .6, -ln * .46), (tw, -ln * .28), (tw, ln / 2)]
                vt = [bm2.verts.new((x, y, th)) for x, y in prof]
                vb = [bm2.verts.new((x * 1.04, y - .01, -th)) for x, y in prof]
                bm2.faces.new(vt)
                for i in range(6):
                    bm2.faces.new((vt[i], vb[i], vb[i + 1], vt[i + 1]))
                bmesh.ops.recalc_face_normals(bm2, faces=bm2.faces[:])
                if vt[0].link_faces and max(bm2.faces, key=lambda f: len(f.verts)).normal.z < 0:
                    bmesh.ops.reverse_faces(bm2, faces=bm2.faces[:])
                m.add(bm2, place @ Matrix.Translation(mid) @ rot @ Matrix.Rotation(rnd.uniform(-.05, .05), 4, 'Z'),
                      jitter(base, .16) * (.88 + .3 * t0), grad=.06)
    # ridge caps and barge boards
    n = max(5, round(w / .42))
    for i in range(n):
        p = pt((i + .5) / n, 1, 1, .05)
        bm3 = bmesh.new()
        bmesh.ops.create_cone(bm3, cap_ends=True, segments=8, radius1=.12, radius2=.105, depth=w / n * 1.16)
        m.add(bm3, place @ Matrix.Translation(p) @ Matrix.Rotation(pi / 2, 4, 'Y'), jitter(base, .1) * .85, grad=.1)
    for u in (0, 1):
        for side in (-1, 1):
            pts = [place @ (pt(u, j / 8, side, -.05) + Vector(((u - .5) * .08, 0, 0))) for j in range(9)]
            m.tube(pts, .07, WOOD_L, seg=6)
    # gable walls
    if gable:
        for u in (.07, .93):
            prof = [pt(u, j / 8, -1, -thick) for j in range(9)] + [pt(u, j / 8, 1, -thick) for j in range(7, -1, -1)]
            bm4 = bmesh.new()
            f = bm4.faces.new([bm4.verts.new(p) for p in prof])
            f.normal_update()
            if f.normal.x * (u - .5) < 0:
                f.normal_flip()
            m.add(bm4, place, gable, grad=.08)


def cone_roof(m, r, h, z, color, loc=(0, 0), rows=11, tip="#e8b84a", flare=1.7):
    base = lin(color)

    def rad(t):
        return r * (1 - t) ** flare * .82 + r * .18 * (1 - t)
    m.lathe([(rad(t), z + h * t) for t in [i / 14 for i in range(14)]] + [(.02, z + h)], base * .55, loc=(loc[0], loc[1], 0), seg=20, grad=.05)
    for i in range(rows):
        t0 = (i / rows) ** 1.1 * .9
        t1 = min(.97, t0 + 1.5 / rows)
        r0, r1 = rad(t0) + .05, rad(t1) + .02
        n = max(6, round(2 * pi * r0 / .32))
        for j in range(n):
            a = 2 * pi * (j + (.5 if i % 2 else 0)) / n
            w0, w1 = pi * r0 / n * .97, pi * r1 / n
            bm = bmesh.new()
            z0, z1 = z + h * t0, z + h * t1
            dz = z1 - z0
            raw = [(-w1, r1, z1), (-w0, r0 - (r0 - r1) * .25, z0 + dz * .25), (-w0 * .55, r0, z0 + dz * .04), (0, r0 + .015, z0 - dz * .04),
                   (w0 * .55, r0, z0 + dz * .04), (w0, r0 - (r0 - r1) * .25, z0 + dz * .25), (w1, r1, z1)]
            vt = [bm.verts.new((x, -y - .03, zz)) for x, y, zz in raw]
            vb = [bm.verts.new((x, -y + .05, zz - .01)) for x, y, zz in raw]
            f = bm.faces.new(vt)
            for q in range(6):
                bm.faces.new((vt[q], vb[q], vb[q + 1], vt[q + 1]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
            f.normal_update()
            if f.normal.y > 0:
                bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
            m.add(bm, Matrix.Translation((loc[0], loc[1], 0)) @ Matrix.Rotation(a, 4, 'Z'), jitter(base, .16) * (.85 + .3 * t0), grad=.07)
    m.ball(.1, (loc[0], loc[1], z + h + .03), tip, sub=2)
    m.cyl(.03, .01, .4, (loc[0], loc[1], z + h), tip, seg=6)


# ─────────────────────────────── building parts ───────────────────────────────
def window(m, loc, w=.6, h=.75, ang=0.0, arch=True, box=True, frame=WOOD):
    """On a wall facing -Y (ang turns it around Z)."""
    M = Matrix.Translation(loc) @ Matrix.Rotation(ang, 4, 'Z')

    def shape(k):
        ww, hh = w / 2 + k, h / 2 + k
        if not arch:
            return [(-ww, -hh), (ww, -hh), (ww, hh), (-ww, hh)]
        return [(-ww, -hh), (ww, -hh)] + [(ww * math.cos(a), hh - ww + ww * math.sin(a)) for a in [pi * i / 8 for i in range(9)]]
    tmp = Mesh("t")
    tmp.poly(shape(.09), .14, frame, (0, 0, 0), bevel=.02)
    tmp.poly(shape(0), .17, GLOW, (0, 0, 0), glow=True, grad=.12)
    tmp.box((.045, .2, h), (0, 0, 0), frame, bevel=.01)
    tmp.box((w, .2, .045), (0, 0, 0), frame, bevel=.01)
    tmp.box((w + .3, .24, .08), (0, -.05, -h / 2 - .08), WOOD_L, bevel=.02)
    if box:
        tmp.box((w + .1, .2, .16), (0, -.17, -h / 2 - .12), WOOD, bevel=.03)
        for i in range(7):
            x = (i / 6 - .5) * w
            tmp.ball(.075, (x, -.19 + rnd.uniform(-.04, .04), -h / 2 + rnd.uniform(0, .05)), LEAF, sub=1)
            tmp.ball(.055, (x + .03, -.24, -h / 2 + .06 + rnd.uniform(0, .05)), rnd.choice(["#e8566e", "#f6c445", "#f3f0ff", "#c06ad0"]), sub=1)
    merge(m, tmp, M)


def merge(m, src, M):
    base = len(m.v)
    m.v += [M @ p for p in src.v]
    m.f += [[base + i for i in f] for f in src.f]
    m.c += src.c
    m.glow += src.glow


def door(m, loc, w=.85, h=1.45, color="#3f6f73", ang=0.0):
    t = Mesh("t")

    def arch(k):
        ww = w / 2 + k
        return [(-ww, 0), (ww, 0)] + [(ww * math.cos(a), h - w / 2 + ww * math.sin(a)) for a in [pi * i / 10 for i in range(11)]]
    t.poly(arch(.13), .2, STONE, bevel=.03)
    t.poly(arch(0), .26, color, bevel=.02)
    for x in (-w * .25, 0, w * .25):
        t.box((.02, .28, h * .8), (x, 0, h * .42), "#2c4d50", bevel=0)
    t.ball(.05, (w * .3, -.16, h * .45), "#e8b84a", sub=2)
    t.box((w + .5, .5, .12), (0, -.25, .06), STONE, bevel=.04)
    merge(m, t, Matrix.Translation(loc) @ Matrix.Rotation(ang, 4, 'Z'))


def timber_walls(m, w, d, h, wall=CREAM, z=0.0, frame=WOOD_D, center=(0, 0), base=True):
    cx, cy = center
    m.box((w, d, h), (cx, cy, z + h / 2), wall, bevel=.06, grad=.08)
    if base:
        n = round((w + d) * 2 / .42)
        for i in range(n):
            t = i / n * (w + d) * 2
            if t < w: p = (t - w / 2, -d / 2)
            elif t < w + d: p = (w / 2, t - w - d / 2)
            elif t < 2 * w + d: p = (w * 1.5 + d - t, d / 2)
            else: p = (-w / 2, 1.5 * d + 2 * w - t)
            for k in range(2):
                m.ball(.23, (cx + p[0] + rnd.uniform(-.05, .05), cy + p[1], z + .1 + k * .26), jitter(lin(STONE), .16), scale=(1, .75, .72), sub=1, grad=.1)
    for x in (-w / 2, w / 2):
        for y in (-d / 2, d / 2):
            m.box((.2, .2, h), (cx + x, cy + y, z + h / 2), frame, bevel=.04)
    for y in (-d / 2, d / 2):
        m.box((w + .1, .14, .17), (cx, cy + y, z + h - .08), frame, bevel=.04)
    for x in (-w / 2, w / 2):
        m.box((.14, d + .1, .17), (cx + x, cy, z + h - .08), frame, bevel=.04)


def ivy(m, a, b, n=26, r=.13):
    for i in range(n):
        t = rnd.random()
        p = Vector(a).lerp(Vector(b), t) + Vector((rnd.gauss(0, .16), rnd.uniform(-.05, .03), rnd.gauss(0, .13)))
        m.ball(r * rnd.uniform(.6, 1.2), p, jitter(lin(rnd.choice([LEAF, LEAF_D, LEAF_L])), .15), sub=1, scale=(1, .6, 1))


def chimney(m, x, y, z, h=1.2):
    for i in range(int(h / .2)):
        m.box((.44 - i * .012, .44 - i * .012, .19), (x + rnd.uniform(-.015, .015), y, z + i * .2), jitter(lin("#96705c"), .14), rot=(0, 0, rnd.uniform(-.05, .05)), bevel=.035)
    m.box((.56, .56, .12), (x, y, z + h + .02), STONE_D, bevel=.04)
    m.cyl(.13, .1, .22, (x, y, z + h + .06), "#7a4032", seg=10)


# ─────────────────────────────── buildings ───────────────────────────────
def build_home():
    m = Mesh("home")
    timber_walls(m, 4.0, 3.2, 2.3)
    curved_roof(m, 5.0, 4.6, 2.3, 2.12, "#3f7f86", rows=8)
    # porch gable over the door
    timber_walls(m, 1.5, .9, 1.95, center=(-.75, -1.85), base=False)
    curved_roof(m, 1.7, 2.1, 1.05, 1.84, "#3f7f86", rows=4, center=(-.75, -1.75), turn=True, sag=.03)
    door(m, (-.75, -2.32, 0), color="#c0693a")
    window(m, (1.05, -1.63, 1.05), .85, .85)
    window(m, (2.03, 0, 1.05), .8, .85, ang=pi / 2)
    window(m, (-2.03, 0, 1.05), .8, .85, ang=-pi / 2)
    window(m, (2.36, 0, 2.55), .5, .6, ang=pi / 2, box=False)
    chimney(m, 1.35, .6, 2.9, 1.3)
    ivy(m, (1.85, -1.66, .2), (1.75, -1.7, 1.8), 34)
    m.finish()


def build_shop():
    m = Mesh("shop")
    timber_walls(m, 4.6, 3.4, 2.5, wall="#efd3a4")
    curved_roof(m, 5.7, 4.9, 2.7, 2.32, RED, rows=9, sag=.26)
    # round dormer
    m.cyl(.62, .62, 1.0, (0, -2.0, 3.25), "#efd3a4", rot=(-pi / 2, 0, 0), seg=20, bevel=.04)
    m.tube([(.78 * math.cos(a), -2.02, 3.25 + .78 * math.sin(a)) for a in [pi * i / 12 for i in range(-1, 14)]], .12, RED, seg=7)
    m.cyl(.36, .36, .1, (0, -1.95, 3.25), GLOW, rot=(pi / 2, 0, 0), seg=16, glow=True)
    m.box((.05, .16, .74), (0, -2.02, 3.25), WOOD_D, bevel=.01)
    m.box((.74, .16, .05), (0, -2.02, 3.25), WOOD_D, bevel=.01)
    door(m, (1.35, -1.73, 0), .95, 1.6, "#5c3f7e")
    # wide shop window and striped awning
    window(m, (-.75, -1.74, 1.1), 1.9, 1.0, arch=False)
    for i in range(9):
        x = -1.95 + i * .3
        m.box((.3, 1.0, .06), (x, -2.2, 1.93), "#f7ead0" if i % 2 else "#cf4a48", rot=(.42, 0, 0), bevel=.015)
        m.ball(.15, (x, -2.66, 1.7), "#f7ead0" if i % 2 else "#cf4a48", scale=(1, .25, .75), sub=2)
    # sign with a paw
    m.box((.1, .7, .1), (2.35, -2.0, 2.0), WOOD_D, bevel=.02)
    m.cyl(.36, .36, .09, (2.35, -2.2, 1.55), WOOD_L, rot=(pi / 2, 0, 0), seg=20, bevel=.02)
    m.ball(.14, (2.35, -2.31, 1.48), CREAM, scale=(1.1, .3, .9), sub=2)
    for a in (-.75, 0, .75):
        m.ball(.06, (2.35 + .19 * math.sin(a), -2.31, 1.5 + .19 * math.cos(a)), CREAM, scale=(1, .4, 1.1), sub=1)
    chimney(m, -1.6, .5, 3.4, 1.3)
    ivy(m, (-2.25, -1.78, .2), (-2.2, -1.8, 2.0), 32)
    # barrels and sacks at the wall
    for x, c in ((2.75, "#d95c3a"), (3.3, "#86b444")):
        barrel(m, (x, -1.5, 0), c)
    m.finish()


def barrel(m, loc, fill=None, s=1.0):
    x, y, z = loc
    n = 14
    prof = [(.225, 0), (.262, .1), (.288, .22), (.292, .32), (.278, .44), (.24, .58)]
    for i in range(n):   # staves, one after the other
        c = jitter(lin("#a8683c"), .09)
        a0, a1 = 2 * pi * i / n + .025, 2 * pi * (i + 1) / n - .025
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            m.raw([Vector((x + r * s * math.cos(a), y + r * s * math.sin(a), z + h * s)) for r, h, a in ((r0, z0, a0), (r0, z0, a1), (r1, z1, a1), (r1, z1, a0))], c * (.86 + .3 * z0), False, (math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2), 0))
    m.lathe([(r * s - .008, h * s) for r, h in prof], "#5f3d27", loc=loc, seg=n)
    hoop(m, (x, y, z + .575 * s), .232 * s, .018 * s, "#c98d55", 'Z', n * 2, 5)
    for h, r in ((.1, .266), (.47, .274)):
        hoop(m, (x, y, z + h * s), r * s, .013 * s, "#4b4a52", 'Z', 20, 5, wide=2.4)
        m.ball(.014 * s, (x, y - (r + .012) * s, z + h * s), "#8d8c96", sub=1)
    if fill:
        for i in range(9):
            a = i * 2.4
            r = .057 * math.sqrt(i) * s
            m.ball(.082 * s, (x + r * math.cos(a), y + r * math.sin(a), z + (.63 - .009 * i) * s), jitter(lin(fill), .12), sub=2)
            m.tube([(x + r * math.cos(a), y + r * math.sin(a), z + (.7 - .009 * i) * s), (x + r * math.cos(a) + .01, y + r * math.sin(a), z + (.735 - .009 * i) * s)], .007 * s, WOOD_D, seg=4)


def build_kitchen():
    m = Mesh("kitchen")
    timber_walls(m, 3.6, 3.0, 2.3, wall="#f4d9c0")
    curved_roof(m, 4.6, 4.4, 2.25, 2.1, "#c9713a", rows=8, sag=.2)
    door(m, (-1.0, -1.53, 0), .85, 1.45, "#7a9a4a")
    window(m, (.7, -1.53, 1.05), 1.1, .85)
    window(m, (1.83, 0, 1.05), .8, .85, ang=pi / 2)
    window(m, (-1.83, 0, 1.05), .8, .85, ang=-pi / 2)
    chimney(m, -1.1, .5, 2.8, 1.6)
    # outdoor stove with a copper pot
    for i in range(3):
        for a in range(10):
            t = a / 10 * 2 * pi + i * .3
            m.box((.34, .2, .22), (2.75 + .5 * math.cos(t), -1.5 + .5 * math.sin(t), .12 + i * .21), jitter(lin(STONE), .16), rot=(0, 0, t + pi / 2), bevel=.05)
    m.cyl(.42, .42, .06, (2.75, -1.5, .56), "#ff9a3c", glow=True, seg=16)
    m.poly([(-.17, 0), (.17, 0), (.17, .22), (0, .34), (-.17, .22)], .1, "#ff8a2c", (2.75, -2.1, .06), glow=True)
    m.lathe([(.28, 0), (.42, .1), (.46, .26), (.42, .42), (.46, .46), (.42, .47), (.38, .42)], "#c46a3a", loc=(2.75, -1.5, .66), seg=20)
    m.cyl(.39, .39, .04, (2.75, -1.5, 1.04), "#c2294a", seg=18)
    m.tube([(2.75, -1.5, 1.05), (2.95, -1.4, 1.65)], .035, WOOD_L, seg=6)
    ivy(m, (1.7, -1.56, .2), (1.75, -1.6, 1.8), 26)
    m.finish()


def build_hall():
    m = Mesh("hall")
    timber_walls(m, 5.0, 3.6, 2.5, wall="#d9d0dc")
    curved_roof(m, 6.0, 5.4, 3.0, 2.3, PURPLE, rows=9, sag=.12)
    # bell tower
    timber_walls(m, 2.1, 2.1, 6.1, wall="#e4dbe0", center=(-.2, -1.3), base=True)
    m.box((2.5, 2.5, .22), (-.2, -1.3, 6.1), WOOD_D, bevel=.06)
    cone_roof(m, 1.95, 4.6, 6.15, PURPLE, (-.2, -1.3), rows=13)
    door(m, (-.2, -2.38, 0), 1.05, 1.85, "#4f2f75")
    window(m, (-.2, -2.38, 3.0), .7, 1.0, box=False)
    # clock
    m.cyl(.62, .62, .14, (-.2, -2.33, 4.85), WOOD_D, rot=(pi / 2, 0, 0), seg=24, bevel=.03)
    m.cyl(.52, .52, .18, (-.2, -2.33, 4.85), "#fff3cf", rot=(pi / 2, 0, 0), seg=24, glow=True)
    for i in range(12):          # its hands are the game's: they turn
        a = pi / 6 * i
        k = i % 3 == 0
        m.box((.035 if k else .02, .012, .1 if k else .06), (-.2 + .43 * math.sin(a), -2.515, 4.85 + .43 * math.cos(a)), "#c9473a" if i == 4 else WOOD_D, rot=(0, a, 0), bevel=0, grad=0)
    for x in (-1.75, 1.75):
        window(m, (x, -1.83, 1.35), .75, 1.05)
    window(m, (2.53, 0, 1.35), .8, 1.05, ang=pi / 2)
    window(m, (-2.53, 0, 1.35), .8, 1.05, ang=-pi / 2)
    ivy(m, (.95, -2.4, .3), (.9, -2.42, 3.0), 44, .15)
    m.finish()


def build_windmill():
    root = empty("windmill")
    m = Mesh("windmill_body")
    m.lathe([(1.5, 0), (1.35, 1.2), (1.12, 2.8), (.98, 4.0), (.95, 4.1)], CREAM, seg=20, grad=.08)
    for i in range(3):
        for j in range(16):
            a = 2 * pi * (j + i * .5) / 16
            r = 1.5 - i * .03
            m.ball(.27, (r * math.cos(a), r * math.sin(a), .12 + i * .25), jitter(lin(STONE), .16), sub=1, scale=(1, 1, .7))
    cone_roof(m, 1.4, 1.8, 4.0, "#c9713a", rows=6, flare=1.25)
    door(m, (0, -1.46, 0), .8, 1.35, "#3f6f73")
    window(m, (0, -1.18, 2.6), .5, .65, box=False)
    m.cyl(.13, .13, .9, (0, -.7, 4.45), WOOD_D, rot=(pi / 2, 0, 0), seg=10)
    m.finish(root)
    b = Mesh("windmill_blades")
    b.ball(.2, (0, 0, 0), WOOD_D, sub=2)
    for k in range(4):
        t = Mesh("t")
        t.box((.09, .09, 2.7), (0, 0, 1.4), WOOD, bevel=.02)
        for i in range(8):
            t.box((.62, .035, .06), (.3, -.02, .62 + i * .27), WOOD_L, bevel=.01)
        t.poly([(.06, .55), (.62, .6), (.58, 2.6), (.06, 2.65)], .02, "#f6ecd6", (0, .03, 0))
        merge(b, t, Matrix.Rotation(k * pi / 2, 4, 'Y'))
    b.finish(root, loc=(0, -1.72, 4.45), ground=False)


def stripes(m, w, d, z, c1, c2, n=9, slope=.28, drop=.16):
    for i in range(n):
        x = (i + .5) / n * w - w / 2
        c = c1 if i % 2 else c2
        m.box((w / n + .004, d / 2 + .1, .05), (x, -d / 4, z), c, rot=(slope, 0, 0), bevel=.012)
        m.box((w / n + .004, d / 2 + .1, .05), (x, d / 4, z), c, rot=(-slope, 0, 0), bevel=.012)
        ez = z - math.sin(slope) * d / 4
        for s in (-1, 1):
            m.ball(w / n / 2, (x, s * (d / 2 + .02), ez - .03), c, scale=(1, .2, drop / (w / n / 2)), sub=2)


def build_stall(name, c1, c2, w=3.0):
    m = Mesh(name)
    for x in (-w / 2 + .1, w / 2 - .1):
        for y in (-.6, .6):
            m.cyl(.07, .06, 2.15 if y > 0 else 2.15, (x, y, 0), WOOD, seg=8)
    stripes(m, w + .3, 1.7, 2.3, c1, c2, n=11)
    m.tube([(-w / 2 - .2, 0, 2.43), (w / 2 + .2, 0, 2.43)], .06, WOOD_L, seg=8)
    # counter with a cloth
    m.box((w - .1, .95, .1), (0, -.1, .86), WOOD_L, bevel=.03)
    m.box((w - .25, .8, .8), (0, -.05, .42), WOOD, bevel=.03)
    for i in range(7):
        m.box((.03, .02, .74), (-w / 2 + .35 + i * (w - .7) / 6, -.46, .42), WOOD_D, bevel=0)
    k = 10
    for i in range(k):
        x = (i + .5) / k * (w - .05) - (w - .05) / 2
        m.poly([(-(w) / k / 2, 0), ((w) / k / 2, 0), (0, -.26)], .03, c1 if i % 2 else c2, (x, -.59, .9))
    m.finish()


def crate(m, loc, fill, ang=0.0, s=1.0, r=.09, sh=(1, 1, 1)):
    t = Mesh("t")
    t.box((.62, .46, .05), (0, 0, .03), WOOD, bevel=.01)
    for y in (-.23, .23):
        for h in (.1, .23):
            t.box((.66, .04, .1), (0, y, h), WOOD_L, bevel=.012)
    for x in (-.32, .32):
        for h in (.1, .23):
            t.box((.04, .46, .1), (x, 0, h), WOOD_L, bevel=.012)
    for i in range(4):
        for j in range(3):
            t.ball(r, ((i - 1.5) * .145 + rnd.uniform(-.015, .015), (j - 1) * .14, .25 + rnd.uniform(0, .05)), jitter(lin(fill), .14), sub=2, scale=sh)
    merge(m, t, Matrix.Translation(loc) @ Matrix.Rotation(ang, 4, 'Z') @ Matrix.Scale(s, 4))


def build_props():
    for i, c in enumerate(("#d9382f", "#ee8a2e", "#7fae3c", "#8d4fa8")):
        m = Mesh(f"crate{i}")
        crate(m, (0, 0, 0), c)
        m.finish()
    m = Mesh("fence")  # 2 long, along X
    for x in (-.95, -.32, .32, .95):
        m.box((.14, .09, .95), (x, 0, .46), jitter(lin("#d9c7a2"), .06), rot=(0, rnd.uniform(-.06, .06), 0), bevel=.04)
    for z in (.32, .68):
        m.box((2.04, .07, .11), (0, .06, z), "#c9b48c", rot=(0, rnd.uniform(-.02, .02), 0), bevel=.03)
    m.finish()

    m = Mesh("bench")
    for y in (-.16, 0, .16):
        m.box((1.35, .13, .06), (0, y, .44), WOOD_L, bevel=.025)
    for z in (.68, .86):
        m.box((1.35, .06, .13), (0, .27, z), WOOD_L, rot=(-.12, 0, 0), bevel=.025)
    for x in (-.55, .55):
        m.box((.09, .5, .42), (x, 0, .21), WOOD_D, bevel=.03)
        m.box((.09, .08, .95), (x, .25, .48), WOOD_D, rot=(-.12, 0, 0), bevel=.03)
    m.finish()

    m = Mesh("well")
    for i in range(4):
        for j in range(12):
            a = 2 * pi * (j + .5 * (i % 2)) / 12
            m.box((.38, .22, .2), (.68 * math.cos(a), .68 * math.sin(a), .1 + i * .19), jitter(lin(STONE), .16), rot=(0, 0, a + pi / 2), bevel=.05)
    m.cyl(.58, .58, .05, (0, 0, .5), "#3c7fa0", seg=18)
    for x in (-.75, .75):
        m.box((.12, .12, 1.9), (x, 0, .95), WOOD_D, bevel=.03)
    curved_roof(m, 1.9, 1.5, .75, 1.75, PURPLE, rows=4, sag=.05, gable=None)
    m.tube([(-.7, 0, 1.5), (.7, 0, 1.5)], .06, WOOD, seg=8)
    m.cyl(.13, .16, .24, (0, 0, .95), WOOD_L, seg=10)
    m.tube([(0, 0, 1.5), (0, 0, 1.18)], .015, CREAM, seg=5)
    m.finish()

    m = Mesh("topiary")
    m.lathe([(.22, 0), (.27, .1), (.31, .34), (.35, .38), (.28, .4)], "#6d6fa8", seg=16)
    m.cyl(.05, .04, .5, (0, 0, .35), WOOD, seg=7)
    canopy(m, [((0, 0, 1.05), .42)], leaves=60, sub=3)
    m.finish()

    m = Mesh("scarecrow")
    m.box((.1, .1, 1.5), (0, 0, .75), WOOD, bevel=.03)
    m.box((1.15, .08, .08), (0, 0, 1.02), WOOD, bevel=.03)
    m.lathe([(.3, 0), (.24, .3), (.16, .5)], "#4a77a8", loc=(0, 0, .65), seg=12)
    for s in (-1, 1):
        m.tube([(s * .1, 0, 1.06), (s * .45, 0, 1.02)], [.11, .09], "#4a77a8", seg=8)
        for i in range(5):
            m.tube([(s * .45, 0, 1.02), (s * .62, rnd.uniform(-.06, .06), 1.0 + rnd.uniform(-.08, .08))], .012, "#e7c25a", seg=4)
    m.ball(.22, (0, 0, 1.36), "#ecd9a8", sub=3)
    for s in (-1, 1):
        m.ball(.03, (s * .08, -.2, 1.39), "#35261f", sub=1)
    m.lathe([(.42, 0), (.4, .03), (.2, .06), (.17, .24), (.02, .27)], "#dcae4c", loc=(0, 0, 1.5), seg=16, rot=(.1, .1, 0))
    m.finish()

    m = Mesh("dock")  # runs along -Y, 4 long
    for i in range(12):
        m.box((1.5 + rnd.uniform(-.05, .05), .3, .09), (rnd.uniform(-.03, .03), -.16 - i * .335, .3), jitter(lin(WOOD_L), .1), bevel=.025, rot=(0, 0, rnd.uniform(-.02, .02)))
    for y in (-.4, -2.1, -3.9):
        for x in (-.72, .72):
            m.cyl(.1, .09, 1.35, (x, y, -.75), WOOD_D, seg=9, bevel=.02)
    m.finish(ground=False)

    m = Mesh("bunting")  # 7 long, along X, hung at 0
    pts = [(-3.5 + i * .5, 0, -.75 * (1 - (i / 7 - 1) ** 2)) for i in range(15)]
    m.tube(pts, .018, CREAM, seg=5)
    for i in range(14):
        a, b = Vector(pts[i]), Vector(pts[i + 1])
        c = (a + b) / 2
        m.poly([(-.17, 0), (.17, 0), (0, -.38)], .025, ["#cf4a48", "#f0b83e", "#7a55a5", "#5a9bb5", "#f7ead0"][i % 5], (c.x, 0, c.z), rot=(rnd.uniform(-.2, .2), -math.atan2(b.z - a.z, b.x - a.x), 0))
    m.finish(ground=False, ao=.15)

    for _ in range(12):  # the garden bed was here; its throws of the dice keep every model after it as it was
        rnd.random()


# ─────────────────────────────── plants ───────────────────────────────
def fl(m, p, c, s=.05):
    p = Vector(p)
    for i in range(5):
        a = 2 * pi * i / 5
        m.ball(s * .7, p + Vector((math.cos(a) * s, math.sin(a) * s, 0)), c, sub=1, scale=(1, 1, .5))
    m.ball(s * .55, p + Vector((0, 0, s * .3)), "#f7c948" if c != "#f7c948" else "#a8562e", sub=1)


def canopy(m, balls, c=(LEAF_D, LEAF), leaves=90, sub=3, tip=LEAF_L):
    zlo = min(p[2] - r for p, r in balls)
    zhi = max(p[2] + r for p, r in balls)
    for p, r in balls:
        t = (p[2] - zlo) / (zhi - zlo)
        a = lin(c[0]).lerp(lin(c[1]), t * .8)
        b = lin(c[1]).lerp(lin(tip), t * .8)
        m.ball(r, p, a * .85, color2=b, sub=sub, bump=.22, freq=2.1, grad=.06, scale=(1, 1, .86))
    # leaf tufts breaking the silhouette
    for i in range(leaves):
        p, r = rnd.choice(balls)
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(.35, .8))).normalized()
        q = Vector(p) + Vector((d.x, d.y, d.z * .86)) * r * 1.0
        t = max(0, min(1, (q.z - zlo) / (zhi - zlo)))
        bm = bmesh.new()
        s = rnd.uniform(.1, .17) * (r ** .4)
        vs = [bm.verts.new(v) for v in ((0, 0, -s * .5), (s * .55, s * .12, s * .3), (0, 0, s * 1.35), (-s * .55, s * .12, s * .3), (0, -s * .22, s * .35))]
        for tri in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (0, 3, 1), (1, 3, 2)):
            bm.faces.new([vs[k] for k in tri])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        rot = Vector((0, 0, 1)).rotation_difference((d + Vector((rnd.gauss(0, .4), rnd.gauss(0, .4), -.35))).normalized()).to_matrix().to_4x4()
        m.add(bm, Matrix.Translation(q) @ rot, lin(c[1]).lerp(lin(tip), t) * rnd.uniform(.8, 1.15), grad=.1)


def build_plants():
    m = Mesh("tree0")
    m.tube([(0, 0, -.1), (.05, 0, .5), (.2, .05, 1.2), (.12, 0, 1.9), (0, 0, 2.5)], [.36, .25, .2, .19, .15], WOOD_D, seg=10, smooth=3)
    for a in (0, 1.3, 2.6, 3.9, 5.2):
        m.tube([(math.cos(a) * .15, math.sin(a) * .15, .25), (math.cos(a) * .4, math.sin(a) * .4, .04), (math.cos(a) * .62, math.sin(a) * .62, -.05)], [.14, .1, .04], WOOD_D, seg=6)
    m.tube([(.18, 0, 1.3), (.6, -.1, 1.8), (.9, -.1, 2.2)], [.13, .1, .08], WOOD_D, seg=7)
    canopy(m, [((0, 0, 3.1), 1.15), ((.95, -.1, 2.7), .85), ((-.85, .15, 2.75), .9), ((.15, -.75, 2.6), .8), ((.1, .7, 2.8), .85)], leaves=190)
    m.finish()

    m = Mesh("tree1")  # leaning, layered crown
    m.tube([(0, 0, -.1), (-.1, 0, .6), (-.35, 0, 1.4), (-.3, .05, 2.2), (.1, 0, 2.9)], [.32, .24, .2, .17, .12], WOOD_D, seg=10, smooth=3)
    m.tube([(-.32, 0, 1.6), (-.8, .1, 2.0), (-1.1, .1, 2.1)], [.12, .09, .06], WOOD_D, seg=7)
    canopy(m, [((.2, 0, 3.4), .95), ((-.95, .1, 2.45), .75), ((.75, -.15, 2.75), .8), ((-.2, -.45, 2.9), .75)], c=("#357a45", "#7bb23c"), tip="#cfe05c", leaves=150)
    m.finish()

    m = Mesh("cypress")
    m.cyl(.13, .1, .5, (0, 0, 0), WOOD_D, seg=8)
    canopy(m, [((0, 0, .85), .5), ((.02, 0, 1.4), .47), ((0, .02, 1.95), .38), ((0, 0, 2.45), .27), ((0, 0, 2.85), .15)], c=("#1f4f3a", "#357048"), tip="#69a054", leaves=110, sub=3)
    m.finish()

    m = Mesh("bush")
    canopy(m, [((0, 0, .32), .46), ((.42, .06, .25), .33), ((-.4, -.04, .24), .34)], leaves=80, sub=3)
    m.finish()
    m = Mesh("flowerbush")
    canopy(m, [((0, 0, .32), .46), ((.38, .06, .25), .33), ((-.36, -.04, .24), .34)], leaves=40, sub=3)
    for i in range(16):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(-.3, .8), rnd.uniform(.3, 1))).normalized()
        c = rnd.choice([(0, 0, .32, .46), (.38, .06, .25, .33), (-.36, -.04, .24, .34)])
        m.ball(.065, Vector(c[:3]) + d * c[3] * 1.0, rnd.choice(["#f07a9b", "#fbd1de", "#e6507c"]), sub=1)
    m.finish()

    m = Mesh("lily")
    m.lathe([(.34, 0), (.36, .02), (.02, .015)], "#5c9a48", seg=14)
    fl(m, (.08, .03, .07), "#fbd1de", .09)
    m.finish(ground=False, ao=.2)
    m = Mesh("reed")
    for i in range(6):
        a = i * 2.4
        x, y = .12 * math.cos(a), .12 * math.sin(a)
        h = rnd.uniform(.7, 1.15)
        m.tube([(x, y, -.2), (x * 1.3, y * 1.3, h * .6), (x * 2, y * 2, h)], [.02, .017, .006], LEAF_L, seg=4)
        if i % 2:
            m.cyl(.04, .04, .22, (x * 1.9, y * 1.9, h * .92), "#6b4326", seg=7, bevel=.015)
    m.finish(ground=False, ao=.2)


def carrot(m, loc, s=1.0, rot=(0, 0, 0)):
    t = Mesh("t")
    t.lathe([(.015, -.3), (.05, -.2), (.085, -.05), (.1, .06), (.085, .11), (.03, .125)], "#f07f2a", seg=12)
    for i in range(5):
        a = i * 2.4
        t.tube([(0, 0, .1), (.05 * math.cos(a), .05 * math.sin(a), .22), (.11 * math.cos(a), .11 * math.sin(a), .33)], [.018, .022, .006], LEAF_L if i % 2 else LEAF, seg=5)
    merge(m, t, T(loc, rot, s))


def berry(m, loc, s=1.0, rot=(0, 0, 0), lo=False):
    t = Mesh("t")
    t.lathe([(.015, -.14), (.06, -.09), (.095, 0), (.09, .06), (.03, .085)], "#e0283c", seg=7 if lo else 12)
    for i in range(0 if lo else 14):
        a = i * 2.4
        z = -.09 + i * .011
        r = .062 + (z + .09) * .36 if z < 0 else .094
        t.ball(.009, (r * math.cos(a), r * math.sin(a), z), "#ffe08a", sub=1)
    for i in range(0, 6, 2 if lo else 1):
        a = i * pi / 3
        t.ball(.04, (.045 * math.cos(a), .045 * math.sin(a), .085), LEAF_L, scale=(1.3, .55, .3), rot=(0, .25, a), sub=1)
    t.cyl(.012, .01, .06, (0, 0, .08), LEAF, seg=5)
    merge(m, t, T(loc, rot, s))


def pumpkin(m, loc, s=1.0):
    t = Mesh("t")
    n = 9
    for i in range(n):
        a = 2 * pi * i / n
        t.ball(.17, (.13 * math.cos(a), .13 * math.sin(a), .2), "#ea7d22" if i % 2 else "#f08e30", scale=(.95, .78, 1.12), rot=(0, 0, a), sub=2)
    t.tube([(0, 0, .34), (.01, 0, .43), (.05, .01, .49)], [.045, .032, .03], "#6f8a3a", seg=7)
    merge(m, t, T(loc, (0, 0, 0), s))


def leafy(m, n, r, h, c=LEAF, s=.1, loc=(0, 0, 0)):
    for i in range(n):
        a = i * 2.4 + rnd.uniform(-.2, .2)
        k = math.sqrt((i + .5) / n)
        m.ball(s, (loc[0] + r * k * math.cos(a), loc[1] + r * k * math.sin(a), loc[2] + h * (1 - .5 * k) + rnd.uniform(-.02, .02)), jitter(lin(c), .15), scale=(1.5, .9, .3), rot=(0, .5 * k, a), sub=1)


def wheat_stalk(m, x, y, h, ripe=True):
    c = "#e6b94a" if ripe else "#a9c052"
    b = "#c9a544" if ripe else LEAF
    lx, ly = rnd.uniform(-.06, .06), rnd.uniform(-.06, .06)
    m.tube([(x, y, 0), (x + lx * .4, y + ly * .4, h * .6), (x + lx, y + ly, h)], .011, b, seg=4)
    m.lathe([(.008, 0), (.034, .03), (.026, .055), (.036, .085), (.026, .11), (.032, .14), (.02, .175), (.004, .24)], c,
            loc=(x + lx, y + ly, h - .03), seg=6, rot=(rnd.uniform(-.2, .2), rnd.uniform(-.2, .2), 0), grad=.22)


def build_crops():
    SP = [(-.38, -.34), (.38, -.34), (-.38, .34), (.38, .34)]
    m = Mesh("crop_carrot1")
    for x, y in SP:
        for i in range(6):
            a = i * 2.4
            m.tube([(x, y, .14), (x + .06 * math.cos(a), y + .06 * math.sin(a), .3), (x + .15 * math.cos(a), y + .15 * math.sin(a), .38)], [.016, .02, .006], LEAF_L if i % 2 else LEAF, seg=5)
    m.finish(ao=.3)
    m = Mesh("crop_carrot2")
    for x, y in SP:
        carrot(m, (x, y, .2), 1.45, (rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), 0))
    m.finish(ao=.3)

    m = Mesh("crop_strawberry1")
    for x, y in SP:
        leafy(m, 9, .2, .16, LEAF, .1, (x, y, .14))
        fl(m, (x + .05, y - .1, .34), "#ffffff", .04)
    m.finish(ao=.3)
    m = Mesh("crop_strawberry2")
    for x, y in SP:
        leafy(m, 11, .24, .2, LEAF, .11, (x, y, .14))
        for i in range(3):
            a = i * 2.1 - 2.2
            berry(m, (x + .2 * math.cos(a), y + .2 * math.sin(a), .28), .95, (.25, 0, a), lo=True)
    m.finish(ao=.3)

    for k, ripe in ((1, False), (2, True)):
        m = Mesh(f"crop_wheat{k}")
        for i in range(44):
            a = i * 2.4
            r = .094 * math.sqrt(i)
            wheat_stalk(m, r * math.cos(a), r * math.sin(a), (.62 if ripe else .42) + rnd.uniform(-.06, .06), ripe)
        m.finish(ao=.3)

    m = Mesh("crop_pumpkin1")
    leafy(m, 16, .5, .2, "#4a8038", .16, (0, 0, .14))
    for x, y in ((-.3, -.25), (.3, .1)):
        fl(m, (x, y, .4), "#f7c948", .07)
    m.finish(ao=.3)
    m = Mesh("crop_pumpkin2")
    leafy(m, 15, .58, .14, "#4a8038", .17, (0, 0, .14))
    pumpkin(m, (-.12, -.05, .13), 1.45)
    m.finish(ao=.4)


def build_items():
    m = Mesh("item_carrot"); carrot(m, (0, 0, .12), 1.3, (0, 2.3, .3)); m.finish(ground=False)
    m = Mesh("item_strawberry"); berry(m, (0, 0, .2), 2.0, (.3, .25, 0)); m.finish(ground=False)
    m = Mesh("item_wheat")
    for i in range(11):
        a = i * 2.4
        r = .035 * math.sqrt(i)
        t = Mesh("t")
        wheat_stalk(t, 0, 0, .42)
        merge(m, t, T((r * math.cos(a) * .6, r * math.sin(a) * .6, 0), (-r * math.sin(a) * 2.4, r * math.cos(a) * 2.4, 0)))
    m.lathe([(.075, .15), (.09, .16), (.09, .22), (.075, .23)], "#cf4a48", seg=12)
    m.finish(ground=False)
    m = Mesh("item_pumpkin"); pumpkin(m, (0, 0, 0), 1.0); m.finish(ground=False)

    m = Mesh("item_sugar")
    m.lathe([(.17, 0), (.21, .06), (.2, .24), (.12, .33), (.1, .35), (.16, .42), (.02, .43)], "#f3e6cf", seg=14)
    m.lathe([(.115, .325), (.135, .33), (.135, .36), (.11, .37)], "#5a9bb5", seg=12)
    m.box((.15, .03, .13), (0, -.2, .16), "#5a9bb5", bevel=.012, rot=(-.05, 0, 0))
    m.finish(ground=False)

    m = Mesh("item_jam")
    m.lathe([(.14, 0), (.17, .03), (.17, .24), (.13, .29)], "#c81f3d", seg=18)
    m.lathe([(.2, .29), (.21, .31), (.15, .36), (.145, .39), (.02, .4)], "#fbeedd", seg=18)
    for i in range(10):
        a = 2 * pi * i / 10
        m.ball(.032, (.16 * math.cos(a), .16 * math.sin(a), .335), "#e8566e", sub=1)
    m.box((.17, .03, .13), (0, -.165, .14), "#fff3d6", bevel=.015)
    m.ball(.04, (0, -.185, .14), "#e0283c", scale=(1, .4, 1.1), sub=2)
    m.finish(ground=False)

    m = Mesh("item_cake")
    m.lathe([(.27, 0), (.28, .02), (.28, .03), (.03, .035)], "#f0f0ea", seg=22)
    m.lathe([(.21, .03), (.22, .05), (.22, .12), (.21, .125)], "#c98444", seg=20)
    m.lathe([(.22, .12), (.23, .135), (.22, .15)], "#fff4e0", seg=20)
    m.lathe([(.21, .15), (.22, .16), (.22, .22), (.21, .225)], "#c98444", seg=20)
    m.lathe([(.23, .215), (.24, .24), (.215, .275), (.02, .28)], "#fff4e0", seg=20)
    for i in range(6):
        a = pi / 3 * i
        m.lathe([(.01, 0), (.028, .05), (.02, .07)], "#f07f2a", loc=(.14 * math.cos(a), .14 * math.sin(a), .275), seg=8)
        m.ball(.02, (.14 * math.cos(a), .14 * math.sin(a), .355), LEAF_L, sub=1)
    m.finish(ground=False)

    m = Mesh("item_pie")
    m.lathe([(.2, 0), (.27, .1), (.285, .11), (.2, .1)], "#9aa3b5", seg=22)
    m.cyl(.25, .25, .05, (0, 0, .085), "#d9772a", seg=22)
    for i in range(18):
        a = 2 * pi * i / 18
        m.ball(.045, (.26 * math.cos(a), .26 * math.sin(a), .135), "#dda455", sub=2, scale=(1, 1, .8))
    for i in range(-2, 3):
        w = math.sqrt(.25 ** 2 - (i * .09) ** 2)
        m.box((.045, w * 2, .025), (i * .09, 0, .15), "#e6b264", bevel=.01)
        m.box((w * 2, .045, .025), (0, i * .09, .162), "#e6b264", bevel=.01)
    m.finish(ground=False)

    m = Mesh("item_stew")
    m.lathe([(.12, 0), (.2, .06), (.25, .17), (.26, .2), (.24, .21), (.22, .17)], "#5a79a8", seg=20)
    m.cyl(.225, .225, .03, (0, 0, .16), "#e59a45", seg=20)
    for i, c in enumerate(("#f07f2a", "#fff1d8", "#f07f2a", LEAF_L, "#fff1d8", LEAF_L, "#f07f2a")):
        a = i * 2.4
        r = .055 * math.sqrt(i)
        m.ball(.045, (r * math.cos(a), r * math.sin(a), .2), c, scale=(1, 1, .5), sub=1)
    m.finish(ground=False)

    def fish(name, body, belly, fin, s=1.0, spots=None):
        m = Mesh(name)
        m.ball(.2, (0, 0, .2), belly, color2=body, scale=(1.35, .5, .8), sub=3)
        m.poly([(0, 0), (.19, .15), (.15, 0), (.19, -.15)], .04, fin, (.22, 0, .2), bevel=.012)
        m.poly([(-.1, 0), (.12, 0), (.1, .1), (0, .12)], .03, fin, (0, 0, .34), bevel=.01)
        m.poly([(-.05, 0), (.05, 0), (.07, -.09)], .03, fin, (.02, 0, .06), bevel=.01)
        m.poly([(-.05, .03), (.09, .06), (.08, -.06)], .03, fin, (0, -.1, .17), bevel=.01, rot=(0, 0, .35))
        for sd in (-1, 1):
            m.ball(.042, (-.17, sd * .075, .24), "#ffffff", sub=2)
            m.ball(.028, (-.185, sd * .105, .245), "#241a22", sub=2)
        if spots:
            for x, z, r in ((.02, .27, .06), (.13, .2, .05), (-.06, .3, .045)):
                m.ball(r, (x, -.075, z), spots, scale=(1, .4, 1), sub=2)
        o = m.finish(ground=False, ao=.3)
        return o
    fish("item_minnow", "#5f93b8", "#dfeaf0", "#467a9c")
    fish("item_trout", "#6f8f52", "#f2d9c0", "#c0693a", spots="#d9574a")
    fish("item_koi", "#f7a33c", "#fff3d6", "#e2552d", spots="#e2402d")


# ─────────────────────────────── townsfolk ───────────────────────────────
def animal(name, fur, light, ears, outfit, accent, tail, hat=None, dark=None, apron=None, fat=1.0):
    root = empty(name)
    dark = dark or "#3a2a2a"
    hipz, neck = .3, .74

    # body, pivot at the hips
    m = Mesh(name + "_body")
    m.lathe([(.03, -.07), (.16 * fat, -.06), (.235 * fat, .04), (.245 * fat, .14), (.2 * fat, .3), (.14, .42), (.1, .47)], outfit, seg=20, grad=.1)
    m.lathe([(.244 * fat, -.02), (.262 * fat, .0), (.25 * fat, .045)], accent, seg=20)
    m.lathe([(.12, .4), (.175, .405), (.19, .44), (.15, .485), (.09, .49)], accent, seg=16)       # collar / scarf
    if apron:
        m.ball(.2, (0, -.075 * fat, .13), apron, scale=(.88 * fat, .95, 1.05), sub=3)
        m.box((.14, .03, .07), (0, -.262 * fat, .1), accent, bevel=.012)
    else:
        for z in (.1, .21):
            m.ball(.022, (0, -.24 * fat + (z - .1) * .22, z), "#f7e3a8", sub=1)
    if tail == "cat":
        m.tube([(0, .2, .02), (.04, .38, .02), (.14, .5, .14), (.2, .5, .32), (.14, .47, .44)], [.05, .052, .055, .055, .03], fur, seg=9, smooth=4)
    elif tail == "puff":
        m.ball(.105, (0, .26 * fat, .05), light, sub=2, bump=.15)
    elif tail == "fox":
        m.tube([(0, .2, 0), (.06, .38, .02), (.14, .54, .14), (.16, .6, .32)], [.05, .12, .15, .1], fur, seg=12, smooth=4)
        m.ball(.1, (.16, .605, .38), light, scale=(.95, .95, 1.4), sub=2)
    elif tail == "curl":
        m.tube([(.05 * math.cos(a), .25 + a * .012, .06 + .05 * math.sin(a)) for a in [i * .6 for i in range(16)]], .018, fur, seg=6)
    elif tail == "mouse":
        m.tube([(0, .22, 0), (.08, .42, -.05), (.24, .5, .05), (.34, .46, .2)], [.025, .02, .016, .008], "#e8a7a0", seg=6, smooth=4)
    elif tail == "dog":
        m.tube([(0, .2, .05), (0, .34, .16), (.02, .36, .3)], [.05, .05, .025], fur, seg=8)
    m.finish(root, (0, 0, hipz), ground=False, ao=.45)

    # head, pivot at the neck
    m = Mesh(name + "_head")
    hx, hy, hz, cz = .4, .355, .335, .29
    m.ball(1, (0, 0, cz), fur, scale=(hx, hy, hz), sub=4, grad=.07,
           shape=lambda p: Vector((p.x * (1 + .09 * math.exp(-((p.z + .35) / .38) ** 2)), p.y * (1 + .03 * math.exp(-((p.z + .35) / .38) ** 2)), p.z)))   # cheeks

    def on(az, el, out=0.0):  # a point on the head's surface
        d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
        return Vector((d.x * (hx + out), d.y * (hy + out), cz + d.z * (hz + out)))
    # muzzle
    if ears == "pig":
        m.ball(.13, on(0, -.18, -.02), light, scale=(1.15, .65, .85), sub=3)
        for s in (-1, 1):
            m.ball(.024, on(s * .12, -.17, .075), "#b8606a", scale=(.8, .5, 1.3), sub=1)
    else:
        m.ball(.15, on(0, -.33, -.06), light, scale=(1.35, .85, .86), sub=3)
        m.ball(.04, on(0, -.14, .055), "#d8707a" if ears in ("cat", "bunny", "mouse") else dark, scale=(1.35, .8, .85), sub=2)
        my = on(0, -.36, .068)
        for s in (-1, 1):
            m.tube([my + Vector((0, 0, .035)), my + Vector((s * .03, .004, .004)), my + Vector((s * .068, .012, .018))], .0085, dark, seg=5)
    # eyes
    for s in (-1, 1):
        p = on(s * .47, -.0, -.012)
        m.ball(.07, p, "#241a22", scale=(.78, .5, 1.12), rot=(0, 0, s * .47), sub=3, grad=0)
        m.ball(.022, p + Vector((-.012, -.034, .035)), "#ffffff", sub=2, grad=0)
        m.ball(.011, p + Vector((.018, -.036, -.022)), "#ffffff", sub=1, grad=0)
        m.ball(.06, on(s * .82, -.3, -.004), "#f0938f", scale=(1, .35, .6), rot=(0, 0, s * .82), sub=2, grad=0)
        b = on(s * .45, .34, .004)
        m.ball(.035, b, dark if ears != "bunny" else light, scale=(1.2, .4, .38), rot=(0, s * .16, s * .45), sub=1)
        if ears in ("cat", "mouse"):
            for k in (-.05, .06):
                a = on(s * .75, -.25 + k, .0)
                m.tube([a, a + Vector((s * .16, -.02, k * .9))], [.005, .002], "#fff7ea", seg=4)
    # ears
    for s in (-1, 1):
        if ears in ("cat", "fox"):
            h = .3 if ears == "cat" else .37
            for r, c, y, k in ((.15, fur, 0, 1), (.105, "#eeb0a8" if ears == "cat" else light, -.035, .8)):
                m.cyl(r, .012, h * k, (s * .235, y, cz + .22), c, rot=(0, s * .3, 0), seg=12, scale=(1, .55, 1))
            if ears == "fox":
                m.ball(.045, (s * .335, 0, cz + .52), dark, scale=(.9, .7, 1.4), rot=(0, s * .3, 0), sub=2)
        elif ears == "bunny":
            m.ball(.1, (s * .15, .02, cz + .55), fur, scale=(.95, .5, 2.9), rot=(0, s * .16, 0), sub=3)
            m.ball(.07, (s * .15, -.02, cz + .55), "#f2b6b2", scale=(.9, .4, 3.2), rot=(0, s * .16, 0), sub=3)
        elif ears == "bear":
            m.ball(.125, (s * .28, .02, cz + .27), fur, scale=(1, .6, 1), sub=3)
            m.ball(.085, (s * .28, -.035, cz + .275), light, scale=(1, .5, 1), sub=2)
        elif ears == "mouse":
            m.ball(.2, (s * .32, .05, cz + .28), fur, scale=(1, .3, 1), rot=(0, 0, s * .2), sub=3)
            m.ball(.15, (s * .32, .015, cz + .28), "#f2b6b2", scale=(1, .3, 1), rot=(0, 0, s * .2), sub=3)
        elif ears == "pig":
            m.cyl(.12, .02, .24, (s * .24, -.03, cz + .24), fur, rot=(.75, s * .45, 0), seg=10, scale=(1, .5, 1))
        elif ears == "dog":
            m.ball(.13, (s * .38, .0, cz + .04), dark, scale=(.5, .85, 1.75), rot=(0, -s * .22, 0), sub=3)
    if ears == "dog":
        m.ball(.13, on(.47, .08, -.075), dark, scale=(1, .6, 1.1), rot=(0, 0, .47), sub=3)
    if ears == "cat":  # stripes
        for a in (-.22, 0, .22):
            m.ball(.09, on(a, .95, -.022), dark, scale=(.24, 1, .4), rot=(.55, 0, 0), sub=2)
    if hat == "straw":
        m.lathe([(.46, 0), (.47, .02), (.3, .05), (.27, .06), (.25, .2), (.17, .255), (.02, .265)], "#e3b855", loc=(0, .03, cz + .23), seg=26, rot=(-.12, 0, 0))
        m.lathe([(.275, .055), (.292, .065), (.28, .115), (.262, .12)], accent, loc=(0, .03, cz + .23), seg=26, rot=(-.12, 0, 0))
    elif hat == "chef":
        m.lathe([(.2, 0), (.205, .1), (.2, .11)], "#fff8ec", loc=(0, .02, cz + .27), seg=16)
        for i in range(7):
            a = i * 2 * pi / 6
            r = 0 if i == 6 else .13
            m.ball(.13, (r * math.cos(a), .02 + r * math.sin(a), cz + .43), "#fff8ec", sub=2)
    elif hat == "bow":
        for s in (-1, 1):
            m.ball(.085, (.17 + s * .075, -.12, cz + .32), accent, scale=(1.1, .55, .85), rot=(0, s * .4, 0), sub=2)
        m.ball(.042, (.17, -.15, cz + .32), "#ffffff", sub=2)
    elif hat == "cap":
        m.ball(.3, (0, .02, cz + .16), accent, scale=(1.05, 1, .75), sub=3)
        m.ball(.2, (0, -.27, cz + .2), accent, scale=(1.05, .8, .16), rot=(.25, 0, 0), sub=3)
    elif hat == "flower":
        fl(m, (-.2, -.17, cz + .3), "#ffffff", .06)
        fl(m, (-.08, -.2, cz + .335), "#f7c948", .05)
    m.finish(root, (0, 0, neck), ground=False, ao=.38)

    # limbs, pivots at the shoulders and the hips
    for s, side in ((-1, "R"), (1, "L")):
        m = Mesh(name + "_arm" + side)
        m.tube([(0, 0, .01), (s * .045, -.01, -.1), (s * .06, -.02, -.19)], [.062, .066, .07], outfit, seg=10)
        m.ball(.07, (s * .062, -.025, -.235), fur, sub=2)
        m.finish(root, (s * .15 * (fat * .5 + .5), 0, neck - .06), ground=False, ao=.2)
        m = Mesh(name + "_leg" + side)
        m.cyl(.075, .082, .2, (0, 0, -.23), accent if not apron else fur, seg=10)
        m.ball(.095, (0, -.035, -.25), fur if hat != "straw" else "#7a4a2c", scale=(.95, 1.35, .62), sub=2)
        m.finish(root, (s * .105, 0, hipz), ground=False, ao=.2)
    return root


def build_folk():
    animal("cat", "#aeb2bd", "#fbf6ee", "cat", "#3f6fa8", "#d9483f", "cat", hat="straw", dark="#6b6f80")
    animal("bunny", "#f1e0c8", "#fffaf0", "bunny", "#d9708f", "#fff0d0", "puff", hat="flower")
    animal("fox", "#df7a35", "#fff3e0", "fox", "#4d7f58", "#f0c04a", "fox", hat=None)
    animal("bear", "#8a5a3a", "#e3c096", "bear", "#7b4a8e", "#e8b84a", "puff", apron="#f6ead2", fat=1.18)
    animal("pig", "#f3b0ac", "#f7c9c2", "pig", "#d97a34", "#fff4e0", "curl", hat="chef", apron="#fff8ec", fat=1.14)
    animal("mouse", "#a89a94", "#f4ebe2", "mouse", "#e0b23f", "#c2485a", "mouse", hat="bow")
    animal("dog", "#f0d5a8", "#fffaf0", "dog", "#4a8f9a", "#cf4a48", "dog", hat="cap", dark="#8a5631")


# ─────────────────────────────── the meadow, and things for a day out ───────────────────────────────
def blade(m, x, y, a, h, w, lean, c, c2, tipw=0.0):
    """One bent blade of grass: three triangles."""
    d = Vector((math.cos(a), math.sin(a), 0))
    p = Vector((-d.y, d.x, 0)) * w
    o = Vector((x, y, 0))
    mid = o + d * lean * .35 + Vector((0, 0, h * .6))
    bm = bmesh.new()
    v = [bm.verts.new(q) for q in (o - p, o + p, mid + p * .75, o + d * lean + Vector((0, 0, h)), mid - p * .75)]
    bm.faces.new(v)
    m.add(bm, Matrix(), c, color2=c2, grad=0)


def bloom(m, p, r, c, heart, n=5, tilt=(0, 0), cup=.35):
    """A light flower: `n` flat petals and a heart, made for being drawn a thousand times."""
    M = T(p, (tilt[0], tilt[1], rnd.uniform(0, 6.3)))
    for i in range(n):
        a = 2 * pi * i / n
        w = pi / n * .92
        bm = bmesh.new()
        q = [(0, 0, 0)] + [(r * k * math.cos(a + w * s), r * k * math.sin(a + w * s), r * k * cup) for s, k in ((-1.08, .8), (-.5, 1.02), (.5, 1.02), (1.08, .8))]
        bm.faces.new([bm.verts.new(v) for v in q])
        m.add(bm, M, lin(c) * rnd.uniform(.93, 1.04), grad=0)
    bm = bmesh.new()
    top = bm.verts.new((0, 0, r * .34))
    ring = [bm.verts.new((r * .3 * math.cos(t), r * .3 * math.sin(t), r * .16)) for t in [2 * pi * i / 5 for i in range(5)]]
    for i in range(5):
        bm.faces.new((ring[i], ring[(i + 1) % 5], top))
    m.add(bm, M, heart, grad=0)


def pebble(m, rx, ry, h, c, c2, loc=(0, 0, 0), n=8, wob=.12, rot=0.0):
    """A flat, worn stone."""
    k = [1 + rnd.uniform(-wob, wob) for _ in range(n)]
    bm = bmesh.new()
    rings = []
    for s, z in ((1.0, -.02), (1.02, h * .55), (.84, h)):
        rings.append([bm.verts.new((rx * s * k[i] * math.cos(2 * pi * i / n), ry * s * k[i] * math.sin(2 * pi * i / n), z)) for i in range(n)])
    for a, b in zip(rings, rings[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    bm.faces.new(rings[-1])
    m.add(bm, T(loc, (0, 0, rot)), c, color2=c2, grad=0)


def build_meadow():
    # the roots take the colour of the ground, so the blades melt into it
    m = Mesh("grass")
    for i in range(6):
        a = i * 2.4 + rnd.uniform(-.3, .3)
        r = .16 * math.sqrt(i / 6)
        blade(m, r * math.cos(a), r * math.sin(a), a, rnd.uniform(.17, .34), .021, rnd.uniform(.04, .15), "#6aa53a", ["#93bf4c", "#86b546", "#aacb58", "#8cba48", "#a2c652", "#7fae44"][i])
    m.finish(ao=0)
    m = Mesh("straw")  # grass gone to seed
    for i in range(6):
        a = i * 2.4
        x, y, h, l = .07 * math.cos(a), .07 * math.sin(a), rnd.uniform(.34, .52), rnd.uniform(.08, .2)
        blade(m, x, y, a, h, .012, l, "#9bb545", "#ecd07a")
        e = Vector((x + math.cos(a) * l, y + math.sin(a) * l, h))
        bm = bmesh.new()  # the ear
        bmesh.ops.create_cone(bm, cap_ends=False, segments=4, radius1=.026, radius2=1e-4, depth=.12)
        m.add(bm, T(e + Vector((0, 0, .04)), (.25 * math.sin(a), .25 * math.cos(a), 0)), "#d9ad52", color2="#f2d680", grad=0)
    m.finish(ao=0)
    kinds = (("#f3ecdc", "#f2b52e"), ("#fcc93e", "#e08a2c"), ("#ff9fbd", "#fff0b8"), ("#b79cf2", "#fff0b8"), ("#ff9a80", "#ffe08a"), ("#8fb4ff", "#fff6d0"))
    for k, (c, heart) in enumerate(kinds):
        m = Mesh(f"flower{k}")
        for i in range(3):
            a = i * 2.2 + k
            x, y, h = .17 * math.cos(a) * (.4 + .2 * i), .17 * math.sin(a) * (.4 + .2 * i), rnd.uniform(.2, .36)
            blade(m, x, y, a, h, .009, .02, "#6fae3a", "#8cc04a")
            bloom(m, (x + .02 * math.cos(a), y + .02 * math.sin(a), h), rnd.uniform(.074, .094), c, heart, tilt=(rnd.uniform(.25, .6), rnd.uniform(-.25, .25)), cup=.16)
        for i in range(3):
            blade(m, rnd.uniform(-.1, .1), rnd.uniform(-.1, .1), i * 2.1, rnd.uniform(.12, .2), .02, .09, "#6aa53a", "#90bf4c")
        m.finish(ao=0)
    for i, (rx, ry) in enumerate(((.34, .25), (.29, .27), (.38, .27))):
        m = Mesh(f"flag{i}")
        pebble(m, rx, ry, .07, "#b7a39b", ("#efe0c4", "#e8d6ba", "#ecdac8")[i])
        m.finish(ao=0)

    for i in range(2):  # low, broad rocks under moss
        m = Mesh(f"mossrock{i}")
        c = "#8a8796"
        for (x, y, z, r, s) in (((0, 0, .1, .62, (1.25, .85, .62)), (.72, -.22, .04, .33, (1.1, .9, .6)), (-.7, .1, .02, .27, (1, 1, .6))) if i == 0 else ((0, 0, .12, .5, (1.1, .95, .85)), (.5, .15, .06, .3, (1, .9, .7)))):
            m.ball(r, (x, y, z), c, scale=s, sub=2, bump=.4, freq=1.1, color2="#a5a2ad")
            m.ball(r * .84, (x - .05, y + .05, z + r * s[2] * .42), "#5c943c", scale=(s[0], s[1], s[2] * .86), sub=2, bump=.3, color2="#9cc24c")
        m.finish()

    # a board that hangs between two posts; the game writes the name on it
    m = Mesh("board")
    for x in (-.86, .86):
        m.box((.1, .1, 1.5), (x, 0, .75), WOOD, bevel=.03, rot=(0, .03 if x < 0 else -.03, 0))
        m.ball(.075, (x * .98, 0, 1.53), "#f0b83e", sub=2)
        pebble(m, .17, .15, .1, "#a79c98", "#d6cdc2", (x, 0, 0))
    m.tube([(-.98, 0, 1.36), (0, 0, 1.4), (.98, 0, 1.36)], .045, WOOD_L, seg=7)
    for x in (-.56, .56):
        m.tube([(x, 0, 1.38), (x, 0, 1.16)], .014, "#e9d6a8", seg=5)
    m.box((1.46, .07, .66), (0, 0, .85), "#4c9a9c", bevel=.03)
    m.box((1.32, .08, .52), (0, -.005, .85), "#fff4d9", bevel=.02)
    for i in range(7):  # ivy and small flowers over the beam
        x = -.9 + i * .3
        m.ball(.075, (x, -.02, 1.4 + rnd.uniform(-.03, .04)), jitter(lin(LEAF), .12), sub=1, scale=(1.3, .9, .7))
        if i % 2 == 0:
            bloom(m, (x, -.09, 1.42), .07, ("#ff9fbd", "#fffaf0", "#b79cf2", "#ffd34d")[i // 2], "#f7c33c", tilt=(1.2, 0))
    m.finish()

    m = Mesh("stump")  # a seat
    m.lathe([(.4, 0), (.31, .08), (.27, .25), (.29, .4), (.27, .43)], WOOD, seg=14)
    for r, c in ((.255, "#eccb92"), (.18, "#d9ae6e"), (.12, "#eccb92"), (.05, "#c99a5c")):
        m.cyl(r, r, .012, (0, 0, .43 + .02 - r * .06), c, seg=14)
    for a in (.4, 2.3, 4.4):
        m.tube([(.2 * math.cos(a), .2 * math.sin(a), .12), (.42 * math.cos(a), .42 * math.sin(a), .02)], [.1, .04], WOOD, seg=6)
    for a, s in ((3.4, 1), (3.9, .7)):
        x, y = .36 * math.cos(a), .36 * math.sin(a)
        m.cyl(.035 * s, .03 * s, .13 * s, (x, y, 0), CREAM, seg=8)
        m.lathe([(.1 * s, 0), (.09 * s, .04 * s), (.01, .085 * s)], "#e8685c", loc=(x, y, .12 * s), seg=12)
    m.finish()

    m = Mesh("picnic")
    n = 8
    for i in range(n):
        for j in range(n):
            q = lambda u, v: Vector((-.8 + 1.6 * u / n, -.62 + 1.24 * v / n, .035 + .018 * math.sin(u * 1.3) * math.cos(v * 1.1)))
            bm = bmesh.new()
            bm.faces.new([bm.verts.new(p) for p in (q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1))])
            m.add(bm, Matrix(), ("#fff6e8", "#f59a92", "#e8685c")[(i % 2) + (j % 2)], grad=0)
    m.lathe([(.2, 0), (.25, .2), (.27, .22), (.23, .22)], "#c98d4a", loc=(-.42, .2, .04), seg=14, scale=(1.25, .9, 1))
    m.tube([(-.72, .2, .25), (-.6, .2, .45), (-.42, .2, .52), (-.24, .2, .45), (-.12, .2, .25)], .022, WOOD_L, seg=6, smooth=2)
    for x, y, c in ((-.52, .16, "#e2483e"), (-.38, .26, "#e2483e"), (-.33, .14, "#f0b83e")):
        m.ball(.09, (x, y, .29), c, sub=2)
    m.cyl(.2, .17, .03, (.3, -.12, .05), "#fffdf6", seg=18, bevel=.01)
    m.lathe([(.13, 0), (.14, .06), (.02, .1)], "#f0c274", loc=(.3, -.12, .08), seg=14)
    m.ball(.035, (.3, -.12, .19), "#e2483e", sub=1)
    m.lathe([(.07, 0), (.075, .16), (.03, .22), (.03, .27)], "#a9d9e6", loc=(.28, .32, .05), seg=12)
    m.finish(ao=.35)

    m = Mesh("birdhouse")
    m.cyl(.05, .04, 1.25, (0, 0, 0), WOOD_L, seg=8)
    m.poly([(-.19, 0), (.19, 0), (.19, .28), (0, .46), (-.19, .28)], .3, "#a8dccf", (0, 0, 1.2), bevel=.015)
    for s in (-1, 1):
        m.box((.36, .42, .045), (s * .125, 0, 1.2 + .39), "#e8806a", rot=(0, s * .76, 0), bevel=.015)
    m.cyl(.065, .065, .02, (0, -.15, 1.42), "#5d4030", rot=(pi / 2, 0, 0), seg=14)
    m.tube([(0, -.14, 1.31), (0, -.25, 1.31)], .014, WOOD, seg=5)
    m.ball(.07, (.03, -.24, 1.4), "#6fa8e8", sub=2, scale=(.9, 1.15, .95))
    m.ball(.05, (.03, -.29, 1.47), "#6fa8e8", sub=2)
    m.cyl(.015, .001, .04, (.03, -.33, 1.465), "#f0b83e", rot=(pi / 2, 0, 0), seg=5)
    m.finish()

    m = Mesh("flowerarch")
    for y in (-.2, .2):
        m.tube([(-.75, y, 0), (-.75, y, 1.2), (-.55, y, 1.75), (0, y, 2.0), (.55, y, 1.75), (.75, y, 1.2), (.75, y, 0)], .04, "#fff6e6", seg=7, smooth=4)
    for i in range(4):
        for x in (-.75, .75):
            m.box((.03, .4, .04), (x, 0, .3 + i * .28), "#fff6e6", bevel=.01)
    for i in range(46):
        t = pi * rnd.uniform(-.12, 1.12)
        x, z = .78 * math.cos(t), max(.12, 1.05 + .98 * math.sin(t)) if 0 < t < pi else rnd.uniform(.1, 1.1)
        if not 0 < t < pi:
            x = .77 if t < .5 else -.77
        p = Vector((x + rnd.uniform(-.05, .05), rnd.uniform(-.24, .24), z))
        m.ball(rnd.uniform(.08, .13), p, jitter(lin(rnd.choice([LEAF, LEAF_L])), .1), sub=1)
        if i % 2:
            bloom(m, p + Vector((0, -.12, .04)), rnd.uniform(.07, .1), rnd.choice(["#ff9fbd", "#fffaf0", "#ff7f9e"]), "#f7c33c", tilt=(1.1, 0))
    m.finish()



# ─────────────────────────────── around the town ───────────────────────────────
def build_outskirts():
    m = Mesh("appletree")
    m.tube([(0, 0, -.1), (.04, 0, .5), (-.06, .03, 1.1), (0, 0, 1.7)], [.27, .18, .16, .12], WOOD, seg=9, smooth=3)
    for a in (.5, 2.5, 4.5):
        m.tube([(0, 0, 1.0), (.4 * math.cos(a), .4 * math.sin(a), 1.5), (.62 * math.cos(a), .62 * math.sin(a), 1.8)], [.1, .07, .05], WOOD, seg=6)
    balls = [((0, 0, 2.35), .85), ((.66, -.1, 2.0), .62), ((-.6, .15, 2.02), .64), ((.05, -.6, 1.95), .6), ((.05, .55, 2.05), .6)]
    canopy(m, balls, leaves=90)
    for i in range(20):
        p, r = balls[i % 5]
        a, e = rnd.uniform(0, 6.3), rnd.uniform(-.45, .75)
        d = Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e) * .86))
        m.ball(.085, Vector(p) + d * r * 1.03, rnd.choice(["#e2483e", "#e2483e", "#f0a63e"]), sub=2)
    m.finish()

    m = Mesh("gazebo")  # six posts, open to the front, 3.4 across
    R = 1.6
    m.cyl(R + .25, R + .18, .16, (0, 0, 0), "#e9dcc8", seg=6, bevel=.03, rot=(0, 0, 0))
    m.cyl(R + .02, R + .02, .02, (0, 0, .16), WOOD_L, seg=6)
    P = [Vector((R * math.cos(pi * i / 3), R * math.sin(pi * i / 3), 0)) for i in range(6)]
    for p in P:
        m.cyl(.075, .06, 2.1, (p.x, p.y, .1), "#fff6e6", seg=8)
        m.ball(.1, (p.x, p.y, 2.18), "#fff6e6", sub=2)
    for i in range(6):
        a, b = P[i], P[(i + 1) % 6]
        mid, ang = (a + b) / 2, math.atan2(b.y - a.y, b.x - a.x)
        m.box((R, .06, .12), (mid.x, mid.y, 2.08), "#fff6e6", rot=(0, 0, ang), bevel=.02)
        if i == 4:
            continue  # the way in, at the front
        m.box((R, .06, .06), (mid.x, mid.y, .82), "#fff6e6", rot=(0, 0, ang), bevel=.015)
        for k in range(5):
            q = a.lerp(b, (k + 1) / 6)
            m.box((.045, .045, .62), (q.x, q.y, .5), "#fff6e6", rot=(0, 0, ang), bevel=.01)
        m.box((R * .8, .34, .06), (mid.x * .84, mid.y * .84, .52), "#e8b98a", rot=(0, 0, ang), bevel=.02)
    n = 6
    for k in range(5):  # scalloped roof in rings of two tones
        r0, r1 = 2.05 * (1 - k / 5) ** .8 + .03, 2.05 * (1 - (k + 1) / 5) ** .8 + .03
        z0, z1 = 2.12 + .24 * k, 2.12 + .24 * (k + 1)
        m.lathe([(max(r1 - .1, .02), z0 + .02), (r0, z0), (r0 - .01, z0 + .06), (r1, z1)], "#7fc0c4" if k % 2 == 0 else "#a3d8d4", seg=18, grad=.06)
    m.ball(.13, (0, 0, 3.42), "#f0b83e", sub=2)
    for i in range(16):
        a = 2 * pi * i / 16
        p = Vector((1.98 * math.cos(a), 1.98 * math.sin(a), 2.12))
        m.ball(.1, p, jitter(lin(LEAF), .12), sub=1)
        if i % 2:
            bloom(m, p + Vector((math.cos(a) * .1, math.sin(a) * .1, .03)), .1, ("#ff9fbd", "#fffaf0")[i // 2 % 2], "#f7c33c", tilt=(1.1, 0))
    m.finish()

# ─────────────────────────────── run ───────────────────────────────
# ─────────────────────────────── things for the hand, and things to look at closely ───────────────────────────────
def ring(m, c, r, thick, color, axis='Z', n=16, **k):
    c = Vector(c)
    at = {'X': lambda a: Vector((0, r * math.cos(a), r * math.sin(a))), 'Y': lambda a: Vector((r * math.cos(a), 0, r * math.sin(a))), 'Z': lambda a: Vector((r * math.cos(a), r * math.sin(a), 0))}[axis]
    m.tube([c + at(2 * pi * i / n) for i in range(n + 1)], thick, color, seg=5, **k)


def paw(m, p, s, color, side=0, out=.004):
    """A paw print lying on a wall: `side` turns it about Z (0 faces -Y)."""
    t = Mesh("t")
    t.ball(s * .5, (0, -out, -s * .12), color, scale=(1.05, .25, .85), sub=2, grad=0)
    for x, z in ((-.56, .3), (-.2, .58), (.2, .58), (.56, .3)):
        t.ball(s * .2, (x * s, -out, z * s), color, scale=(.9, .5, 1.2), sub=1, grad=0)
    merge(m, t, T(p, (0, 0, side)))


def watering_can(name, body, dark, trim, k=1.0):
    t = Mesh("t")
    t.lathe([(.15, 0), (.168, .012), (.168, .034), (.156, .044), (.15, .2), (.158, .208), (.158, .228), (.148, .236), (.138, .255), (.1, .28), (.092, .282)], body, seg=24, grad=.2, color2=body)
    ring(t, (0, 0, .023), .167, .013, trim, n=24)
    ring(t, (0, 0, .218), .157, .012, trim, n=24)
    for i in range(10):     # rivets
        a = 2 * pi * i / 10 + .3
        t.ball(.009, (.153 * math.cos(a), .153 * math.sin(a), .19), trim, sub=1)
    # half of the top is open, and there is water in it
    t.cyl(.096, .096, .012, (0, 0, .272), dark, seg=20)
    t.cyl(.084, .084, .008, (0, 0, .279), "#7fd0e8", seg=20, grad=0)
    ring(t, (0, 0, .286), .093, .011, trim, n=20)
    # the spout, its brace, and the rose with its holes
    t.tube([(0, -.13, .055), (0, -.2, .08), (0, -.29, .17), (0, -.4, .33)], [.042, .036, .027, .023], body, seg=12, smooth=4)
    ring(t, (0, -.136, .06), .045, .009, trim, 'Y', n=12)
    t.tube([(0, -.15, .215), (0, -.245, .225), (0, -.325, .222)], .009, trim, seg=5, smooth=3)
    a = .78
    d = Vector((0, -math.sin(a), math.cos(a)))
    tip = Vector((0, -.4, .33))
    t.cyl(.026, .082 * k, .085, tip - d * .012, trim, rot=(a, 0, 0), seg=20)
    t.ball(.084 * k, tip + d * .074, trim, scale=(1, 1, .34), rot=(a, 0, 0), sub=3)
    side = Vector((1, 0, 0))
    up = d.cross(side)
    for r, n in ((0, 1), (.032 * k, 6), (.06 * k, 11)):
        for i in range(n):
            q = 2 * pi * i / n
            h = .028 * k * math.sqrt(max(0, 1 - (r / (.086 * k)) ** 2))
            t.ball(.0085, tip + d * (.074 + h) + side * r * math.cos(q) + up * r * math.sin(q), dark, sub=1, grad=0)
    # one handle to carry it, one to tip it
    arch = [(0, -.085, .25), (0, -.085, .37), (0, -.03, .435), (0, .05, .44), (0, .115, .38), (0, .135, .24)]
    t.tube(arch, .014, trim, seg=8, smooth=4)
    t.tube([(0, -.035, .433), (0, .01, .443), (0, .055, .438)], .024, WOOD_L, seg=9, smooth=2)
    t.tube([(0, .148, .2), (0, .235, .215), (0, .275, .15), (0, .235, .075), (0, .15, .055)], .013, trim, seg=8, smooth=4)
    # painted on both sides: a daisy and a paw
    for s in (-1, 1):
        for i in range(7):
            q = 2 * pi * i / 7
            t.ball(.019, (s * .152, .045 + .029 * math.cos(q), .125 + .029 * math.sin(q)), "#fffdf4", scale=(.35, 1, 1), sub=1, grad=0)
        t.ball(.016, (s * .156, .045, .125), "#ffcf4d", scale=(.5, 1, 1), sub=1, grad=0)
        paw(t, (s * .15, -.055, .11), .045, "#fffdf4", s * pi / 2)
    m = Mesh(name)
    merge(m, t, T((0, -.01, -.44)))     # the grip lies at the origin, where the paw holds it
    m.finish(ground=False, ao=.4)


def build_tools():
    dice = rnd.getstate()
    rnd.seed(5)
    watering_can("can", "#57a9c9", "#25506a", "#eabf55")
    watering_can("can2", "#dc8b52", "#6e3520", "#ffe0a0", 1.3)

    m = Mesh("trowel")      # hangs down from the paw
    m.tube([(0, .015, .07), (0, 0, 0), (0, -.005, -.07)], [.02, .027, .022], "#c9683f", seg=10, smooth=3)
    m.ball(.026, (0, .017, .078), "#a94f2c", sub=2)
    ring(m, (0, -.005, -.072), .021, .008, "#ffe0a0", n=12)
    m.tube([(0, -.005, -.07), (0, .018, -.115), (0, -.004, -.15)], [.012, .011, .015], "#aeb9c2", seg=8, smooth=3)
    m.ball(.075, (0, -.004, -.225), "#cfd8df", scale=(.78, .2, 1.35), sub=3, shape=lambda v: Vector((v.x * (1 if v.z > 0 else 1 + v.z * 5), v.y + v.x * v.x * 4, v.z)))
    m.finish(ground=False, ao=.3)

    m = Mesh("ladle")       # a wooden spoon with a painted end
    m.tube([(0, 0, .1), (0, 0, 0), (0, 0, -.27)], [.017, .015, .013], WOOD_L, seg=8)
    m.tube([(0, 0, .055), (0, 0, .112)], .02, "#d8534a", seg=9)
    m.ball(.066, (0, 0, -.32), "#cc9a62", scale=(.85, .5, 1.15), sub=3)
    m.ball(.05, (0, -.018, -.318), "#a5733f", scale=(.85, .45, 1.15), sub=2)
    m.finish(ground=False, ao=.3)

    m = Mesh("rod")
    path = [Vector(p) for p in ((0, 0, -.12), (0, -.2, .35), (0, -.55, .95), (0, -1.0, 1.4))]
    m.tube(path, [.02, .019, .013, .006], "#a9683a", seg=8, smooth=6)
    m.tube([(0, .055, -.26), (0, 0, -.12), (0, -.055, .02)], [.03, .034, .027], "#e0b983", seg=10, smooth=3)      # cork
    for z, y in ((-.26, .055), (.02, -.055)):
        m.ball(.034, (0, y, z), "#5b3a2a", scale=(1, 1, .5), sub=2)
    for q in (.16, .19, .42, .72, 1.0):      # whippings of red thread
        i = 0 if q < .35 else 1
        a, b = path[i], path[i + 1]
        p = a.lerp(b, (q - a.z) / (b.z - a.z))
        d = (b - a).normalized() * .014
        m.tube([p - d, p + d], .023 if q < .5 else .018, "#d8433c", seg=8)
    for q, r in ((.45, .036), (.75, .029), (1.05, .023), (1.38, .016)):      # the line runs through these
        i = 0 if q < .35 else 1 if q < .95 else 2
        a, b = path[i], path[i + 1]
        p = a.lerp(b, (q - a.z) / (b.z - a.z))
        ring(m, p + Vector((0, -r * .9, -r * .75)), r, .005, "#f3d27a", 'X', n=10)
    # the reel, with a crank to turn
    c = Vector((0, -.075, -.03))
    m.tube([c + Vector((0, .035, .01)), c], .012, "#8d99a3", seg=6)
    m.cyl(.058, .058, .014, c + Vector((-.045, 0, -.01)), "#eabf55", rot=(0, pi / 2, 0), seg=18, bevel=.004)
    m.cyl(.036, .036, .07, c + Vector((-.035, 0, -.01)), "#fff7e6", rot=(0, pi / 2, 0), seg=16)
    m.cyl(.058, .058, .014, c + Vector((.031, 0, -.01)), "#eabf55", rot=(0, pi / 2, 0), seg=18, bevel=.004)
    m.tube([c + Vector((.05, 0, -.01)), c + Vector((.066, 0, -.01)), c + Vector((.066, -.03, -.055))], .008, "#8d99a3", seg=6)
    m.ball(.016, c + Vector((.082, -.03, -.055)), "#d8433c", scale=(1.3, 1, 1), sub=2)
    m.finish(ground=False, ao=.3)

    m = Mesh("bobber")
    m.lathe([(.012, -.1), (.05, -.08), (.085, -.035), (.095, .0)], "#fffaf0", seg=20)
    m.lathe([(.096, .0), (.085, .045), (.05, .085), (.02, .1)], "#e8413a", seg=20)
    ring(m, (0, 0, 0), .096, .008, "#8f2420", n=20)
    m.cyl(.012, .009, .13, (0, 0, .09), "#fffaf0", seg=8)
    m.ball(.02, (0, 0, .225), "#ffcf4d", sub=2)
    m.finish(ground=False, ao=.2)

    m = Mesh("bed")  # one farm tile, 1.5 x 1.5: planks around dark crumbly soil
    m.box((1.34, 1.34, .2), (0, 0, .03), "#5d3a27", bevel=.04, seg=2, grad=.1)
    for i in range(4):
        y = -.48 + i * .32
        m.tube([(-.6, y, .115), (-.2, y + .015, .145), (.25, y - .015, .14), (.6, y, .115)], .1, jitter(lin("#7d5238"), .08), seg=8, smooth=2)
        for _ in range(9):   # clods, and a pebble here and there
            m.ball(rnd.uniform(.022, .042), (rnd.uniform(-.58, .58), y + rnd.uniform(-.09, .09), .2), jitter(lin("#8f6243" if rnd.random() < .85 else "#c9b9a2"), .12), scale=(1.2, 1, .6), sub=1)
    for s in (-1, 1):
        for L, at, turn in ((1.5, (0, s * .7, .1), 0), (1.36, (s * .7, 0, .1), pi / 2)):
            m.box((L, .085, .2), at, jitter(lin("#b07a48"), .1), rot=(0, rnd.uniform(-.008, .008), turn), bevel=.022)
            m.box((L * .96, .02, .012), (at[0], at[1], .203), "#d3a067", rot=(0, 0, turn), bevel=.004)
        for q in (-1, 1):
            m.cyl(.062, .055, .27, (s * .7, q * .7, -.01), WOOD, seg=9, bevel=.012)
            m.ball(.05, (s * .7, q * .7, .262), "#c98f56", scale=(1, 1, .45), sub=2)
    for x, y, r in ((-.77, -.35, .3), (.77, .4, -.4), (.35, -.78, .2)):      # grass that crept up to the planks
        for k in range(4):
            a = r + k * 1.5
            blade(m, x + .03 * math.cos(a), y + .03 * math.sin(a), a, rnd.uniform(.12, .2), .02, .05, LEAF, LEAF_L)
    m.finish(ao=.7)

    SPOTS = [(-.38, -.38), (.38, -.38), (-.38, .38), (.38, .38), (0, 0)]
    m = Mesh("crop_seed")
    for x, y in SPOTS:
        m.ball(.115, (x, y, .17), "#94673f", scale=(1, 1, .5), sub=3, bump=.18)
        ring(m, (x, y, .175), .1, .016, "#7d5238", n=10)
        for k in range(3):
            a = k * 2.1 + x
            m.ball(.024, (x + .03 * math.cos(a), y + .03 * math.sin(a), .226), "#f3dfa6", scale=(1.35, .8, .6), rot=(0, 0, a), sub=2)
    # a label, so one remembers what was sown
    m.box((.03, .02, .3), (.55, -.5, .3), WOOD_L, bevel=.006)
    m.box((.17, .022, .12), (.55, -.512, .41), "#fff3d6", bevel=.012, rot=(0, .08, 0))
    paw(m, (.55, -.523, .41), .042, "#6da544")
    m.finish(ao=.3)

    m = Mesh("crop_sprout")
    for x, y in SPOTS:
        m.ball(.1, (x, y, .16), "#8f6243", scale=(1, 1, .42), sub=2, bump=.15)
        h = .15 + rnd.uniform(-.02, .03)
        m.tube([(x, y, .16), (x + .012, y, .16 + h * .6), (x, y, .16 + h)], [.014, .012, .01], LEAF_L, seg=6, smooth=2)
        a = rnd.uniform(-.5, .5)
        for s in (-1, 1):
            m.ball(.068, (x + s * .066 * math.cos(a), y + s * .066 * math.sin(a), .19 + h), "#a9dd58", scale=(1.25, .72, .2), rot=(0, -s * .55, a), sub=2)
            m.ball(.02, (x + s * .06 * math.cos(a), y + s * .06 * math.sin(a), .2 + h), "#d6f39a", scale=(2.2, .4, .3), rot=(0, -s * .55, a), sub=1)
        m.ball(.026, (x, y, .2 + h), "#c9ee7c", scale=(.7, .5, 1.4), sub=1)
    m.finish(ao=.25)

    m = Mesh("mailbox")
    m.box((.13, .13, .9), (0, .02, .45), WOOD, bevel=.03)
    m.box((.36, .1, .07), (0, .02, .8), WOOD_D, bevel=.02)
    for s in (-1, 1):
        m.tube([(s * .15, .02, .78), (s * .05, .02, .6)], .022, WOOD_D, seg=6)
    arc = [(.2 * math.cos(a), .16 + .2 * math.sin(a)) for a in [pi * i / 12 for i in range(13)]]
    m.poly([(-.2, 0), (.2, 0)] + arc, .52, "#d8534a", (0, 0, .85), bevel=.015)
    for y in (-.262, .262):
        m.poly([(x * 1.08, z * 1.05 - .005) for x, z in [(-.2, 0), (.2, 0)] + arc], .03, "#a5362f", (0, y, .85), bevel=.008)
    m.poly([(x * .84, .025 + z * .86) for x, z in [(-.2, 0), (.2, 0)] + arc], .02, "#f3efe4", (0, -.282, .85), bevel=.006)
    paw(m, (0, -.294, 1.0), .085, "#d8534a")
    m.ball(.02, (0, -.31, 1.155), "#eabf55", sub=2)
    # the flag, and the edge of a letter
    m.cyl(.022, .022, .03, (.205, .06, 1.02), "#eabf55", rot=(0, pi / 2, 0), seg=10)
    m.box((.016, .035, .3), (.228, .06, 1.16), "#eabf55", bevel=.006)
    m.box((.018, .16, .1), (.228, -.005, 1.27), "#ffd75c", bevel=.01)
    # ivy and flowers at the foot
    for i in range(9):
        a = i * 1.35
        z = .06 + i * .075
        m.ball(.05, (.085 * math.cos(a), .02 + .085 * math.sin(a), z), jitter(lin(LEAF), .14), scale=(1, 1, .55), rot=(.5 * math.sin(a), .5 * math.cos(a), 0), sub=1)
    for i in range(11):
        a = i * .571
        r = rnd.uniform(.16, .26)
        p = (r * math.cos(a), r * math.sin(a))
        m.ball(.06, (*p, .04), jitter(lin(LEAF), .16), scale=(1, 1, .7), sub=1)
        if i % 2:
            fl(m, (*p, .12), ("#ffffff", "#ff9fbd", "#ffcf4d")[i // 2 % 3], .035)
    m.finish()

    m = Mesh("letter")      # stands upright, for a hand, a picture, or to float over the mailbox
    m.box((.5, .03, .34), (0, 0, .2), "#fff6e2", bevel=.012)
    m.poly([(-.25, .36), (.25, .36), (.02, .16), (-.02, .16)], .012, "#f3e2bd", (0, -.018, 0), bevel=.003)
    for s in (-1, 1):
        m.tube([(s * .24, -.02, .042), (s * .03, -.02, .185)], .004, "#d9c08c", seg=4, grad=0)
        m.tube([(s * .245, -.026, .358), (s * .015, -.026, .162)], .005, "#d9c08c", seg=4, grad=0)
    m.ball(.058, (0, -.026, .175), "#d8433c", scale=(1, .32, 1), sub=3, bump=.1)
    paw(m, (0, -.044, .172), .045, "#ffb3a6")
    m.finish(ground=False, ao=.15)

    m = Mesh("giftbox")
    m.box((.52, .52, .36), (0, 0, .19), "#ff9fbd", bevel=.03)
    m.box((.58, .58, .12), (0, 0, .42), "#f07fa4", bevel=.03)
    for r in (0, pi / 2):
        m.box((.1, .535, .37), (0, 0, .19), "#fff4d8", rot=(0, 0, r), bevel=.012)
        m.box((.105, .595, .125), (0, 0, .422), "#fff4d8", rot=(0, 0, r), bevel=.012)
    for i in range(18):
        s, x, z = (-1, 1)[i % 2], rnd.uniform(-.2, .2), rnd.uniform(.07, .32)
        if abs(x) > .08:
            m.ball(.02, (x, s * .262, z) if i % 4 < 2 else (s * .262, x, z), "#ffffff", scale=(1, 1, 1), sub=1, grad=0)
    for a in (0, pi / 2, pi, 1.5 * pi):      # four loops and two tails
        q = Vector((math.cos(a + .78), math.sin(a + .78), 0))
        m.tube([(0, 0, .5), q * .13 + Vector((0, 0, .62)), q * .22 + Vector((0, 0, .56)), q * .13 + Vector((0, 0, .5)), (0, 0, .5)], [.02, .042, .046, .036, .02], "#ffd75c", seg=8, smooth=4)
    m.ball(.05, (0, 0, .52), "#ffe694", sub=2)
    m.finish(ao=.4)

    m = Mesh("notice")      # the notice board on the square
    for s in (-1, 1):
        m.box((.13, .13, 1.75), (s * .82, 0, .87), WOOD_D, bevel=.03)
        m.ball(.09, (s * .82, 0, 1.78), "#eabf55", sub=2)
        for i in range(5):
            m.ball(.07, (s * .82 + rnd.uniform(-.14, .14), rnd.uniform(-.14, .12), .05), jitter(lin(LEAF), .15), scale=(1, 1, .7), sub=1)
        fl(m, (s * .74, -.13, .13), "#ff9fbd", .04)
        fl(m, (s * .92, -.11, .11), "#ffffff", .035)
    m.box((1.62, .07, .98), (0, 0, 1.08), "#c79a63", bevel=.02)
    for z in (.6, 1.57):
        m.box((1.74, .12, .1), (0, -.01, z), WOOD, bevel=.025)
    for i in range(4):
        m.box((1.55, .012, .012), (0, -.036, .77 + i * .2), "#a77745", bevel=.003)
    # a little roof of shingles
    for s in (-1, 1):
        for row in range(3):
            for i in range(9 + row % 2):
                m.box((.22, .2, .035), ((i - 4 - (row % 2) * .5) * .215, s * (.3 - row * .105), 1.68 + row * .085), jitter(lin(PURPLE), .13), rot=(-s * .68, 0, rnd.uniform(-.03, .03)), bevel=.012, seg=1)
    m.tube([(-1.0, 0, 1.96), (1.0, 0, 1.96)], .04, PURPLE_D, seg=8)
    sheets = [(-.52, 1.24, .36, .44, "#fff8e6", -.06), (-.04, 1.18, .38, .5, "#ffeeb8", .04), (.48, 1.26, .36, .4, "#ffe0e6", -.03), (.5, .82, .3, .26, "#dff2ff", .07), (-.5, .82, .32, .24, "#e6f7cf", .05)]
    for i, (x, z, w, h, c, r) in enumerate(sheets):
        t = Mesh("t")
        t.box((w, .014, h), (0, 0, 0), c, bevel=.004, grad=.04)
        for k in range(int(h / .085) - 1):
            t.box((w * (.7 if k % 3 else .5), .004, .014), (-w * .06, -.009, h * .5 - .12 - k * .075), "#b79f7c", bevel=0, grad=0)
        t.ball(.026, (0, -.02, h * .5 - .035), ("#d8433c", "#4a7fc4", "#5c8a3a", "#eabf55", "#7e5bb0")[i], sub=2)
        merge(m, t, T((x, -.05, z), (0, r, 0)))
    paw(m, (-.04, -.06, 1.06), .1, "#d8534a")
    m.finish()
    rnd.setstate(dice)


def build_keepsakes():
    """Twelve small finds, about 0.35 across, lying or leaning as one would come upon them."""
    def ks(name):
        return Mesh(f"find_{name}")
    # from the shore
    m = ks("shell")
    for i in range(9):
        a = -.95 + i * .2375
        m.tube([(0, -.01, .03), (.1 * math.sin(a), -.035, .03 + .12 * math.cos(a)), (.2 * math.sin(a), 0, .03 + .24 * math.cos(a))], [.012, .03, .036], "#ffc9b0" if i % 2 else "#fff0e2", seg=7, smooth=3)
    m.ball(.045, (0, -.01, .035), "#f7a98c", scale=(1.6, .8, .7), sub=2)
    m.finish(ao=.3)
    m = ks("starfish")
    for i in range(5):
        a = 2 * pi * i / 5 + pi / 2
        d = Vector((math.cos(a), 0, math.sin(a)))
        m.tube([(0, 0, .2), Vector((0, 0, .2)) + d * .1, Vector((0, 0, .2)) + d * .2], [.07, .05, .018], "#f58a5b", seg=8, smooth=3)
        for k in (.05, .1, .15):
            m.ball(.012, Vector((0, -.058 + k * .14, .2)) + d * k, "#ffe2b8", sub=1)
    m.finish(ao=.2)
    m = ks("seaglass")
    for p, r, c, s in (((0, 0, .13), .14, "#5cc9b6", (1, .42, .85)), ((.13, -.06, .06), .07, "#7cc8ea", (1, .6, .8)), ((-.13, -.05, .05), .06, "#a9dd86", (1.1, .6, .8))):
        m.ball(r, p, c, scale=s, sub=2, bump=.28, grad=.22)
    m.finish(ao=.15)
    m = ks("bottle")
    m.lathe([(.075, 0), (.09, .02), (.09, .19), (.07, .235), (.035, .26), (.035, .32), (.045, .325), (.045, .345)], "#8edcc8", loc=(0, 0, .02), seg=18, color2="#d8fff2")
    m.cyl(.032, .036, .055, (0, 0, .35), "#c98f56", seg=10, bevel=.006)
    m.tube([(0, -.088, .07), (0, -.088, .17)], .034, "#fff3d6", seg=10)
    ring(m, (0, -.088, .12), .036, .008, "#d8433c", n=12)
    m.finish(ao=.15)
    # from the woods
    m = ks("acorn")
    m.ball(.11, (0, 0, .13), "#c98a3e", scale=(1, 1, 1.25), sub=3, color2="#e8b567")
    m.ball(.02, (0, 0, .0), "#7a4b25", sub=1)
    m.ball(.125, (0, 0, .215), "#84552e", scale=(1, 1, .62), sub=3)
    for i in range(26):
        a, z = i * 2.4, i / 26
        r = .124 * math.sqrt(1 - z * z)
        m.ball(.019, (r * math.cos(a), r * math.sin(a), .215 + z * .076), "#a87443", sub=1)
    m.tube([(0, 0, .28), (.01, 0, .33), (.035, 0, .355)], .012, "#6b4326", seg=6, smooth=2)
    m.finish(ao=.3)
    m = ks("feather")
    m.tube([(-.1, 0, .0), (-.02, 0, .16), (.1, 0, .4)], [.008, .007, .003], "#fff7e6", seg=5, smooth=4)
    for i in range(13):
        t = i / 12
        c = Vector((-.07 + .16 * t + .02 * t * t, 0, .08 + .31 * t))
        w = .085 * math.sin(pi * (.18 + .78 * t))
        for s in (-1, 1):
            m.ball(w * .62, c + Vector((s * w * .5, 0, .012 + w * .3)), "#4f9fd0" if t < .7 else "#f3c24a", scale=(.95, .12, .5), rot=(0, -s * .8 + .35, 0), sub=2, grad=.05)
    m.finish(ao=.1)
    m = ks("pinecone")
    for k in range(9):
        z, r = .03 + k * .034, .115 * math.sin(pi * (.24 + .72 * k / 9))
        n = max(4, round(r * 75))
        for i in range(n):
            a = 2 * pi * (i + .5 * (k % 2)) / n
            m.ball(.036, (r * math.cos(a), r * math.sin(a), z), jitter(lin("#a06a3c"), .12), scale=(.75, .75, .42), rot=(.5 * math.sin(a), -.5 * math.cos(a), 0), sub=1)
    m.ball(.07, (0, 0, .15), "#6b4326", scale=(1, 1, 1.7), sub=2)
    m.finish(ao=.45)
    m = ks("clover")
    m.tube([(.03, 0, 0), (0, 0, .1), (0, 0, .2)], .012, LEAF, seg=6, smooth=3)
    m.ball(.05, (0, 0, .22), "#5fb548", scale=(1, .22, 1), sub=2, grad=.1)
    for i in range(4):
        a = pi / 4 + i * pi / 2
        m.ball(.05, (.05 * math.cos(a), 0, .22 + .05 * math.sin(a)), "#5fb548", scale=(1, .24, 1), sub=2, grad=.1)
        for s in (-1, 1):
            q = a + s * .3
            m.ball(.062, (.095 * math.cos(q), 0, .22 + .095 * math.sin(q)), "#5fb548", scale=(1, .22, 1), sub=2, grad=.12)
        m.ball(.02, (.075 * math.cos(a), -.013, .22 + .075 * math.sin(a)), "#b8e986", scale=(1, .4, 1), sub=1)
    m.finish(ao=.15)
    # out of Grandpa's pockets
    m = ks("key")
    ring(m, (0, 0, .31), .07, .02, "#f0bf4c", 'Y', n=18)
    paw(m, (0, .004, .305), .05, "#f0bf4c", 0, 0)
    m.tube([(0, 0, .24), (0, 0, .02)], .019, "#f0bf4c", seg=9)
    ring(m, (0, 0, .225), .024, .01, "#ffe39a", n=10)
    for z, w in ((.045, .085), (.1, .065)):
        m.box((w, .026, .032), (w / 2, 0, z), "#f0bf4c", bevel=.006)
    m.finish(ao=.2)
    m = ks("button")
    t = Mesh("t")
    t.lathe([(.13, 0), (.15, .012), (.15, .034), (.135, .046), (.115, .034), (.02, .03)], "#7e5bb0", seg=26)
    for x, y in ((-.035, -.035), (.035, -.035), (-.035, .035), (.035, .035)):
        t.cyl(.016, .016, .01, (x, y, .029), "#3b2560", seg=8, grad=0)
    t.tube([(-.035, -.035, .042), (.035, .035, .042)], .009, "#ffd75c", seg=5)
    t.tube([(.035, -.035, .042), (-.035, .035, .042)], .009, "#ffd75c", seg=5)
    merge(m, t, T((0, .02, .15), (pi / 2 - .25, 0, 0)))
    m.finish(ao=.25)
    m = ks("bell")
    m.lathe([(.135, .03), (.14, .045), (.115, .075), (.095, .13), (.085, .2), (.06, .24), (.012, .255)], "#f0bf4c", seg=22, color2="#ffe08a")
    ring(m, (0, 0, .045), .137, .01, "#fff0b8", n=22)
    m.ball(.034, (0, 0, .03), "#a8772a", sub=2)
    ring(m, (0, 0, .285), .032, .011, "#d8433c", 'Y', n=12)
    for s in (-1, 1):
        m.ball(.045, (s * .05, -.01, .262), "#d8433c", scale=(1.1, .5, .7), rot=(0, s * .4, 0), sub=2)
    m.finish(ao=.25)
    m = ks("compass")
    t = Mesh("t")
    t.lathe([(.12, 0), (.15, .012), (.155, .04), (.145, .055), (.128, .048)], "#d9a43c", seg=26)
    t.cyl(.128, .128, .01, (0, 0, .042), "#fff8e6", seg=26, grad=0)
    for i in range(8):
        a = i * pi / 4
        t.ball(.009 if i % 2 else .014, (.103 * math.cos(a), .103 * math.sin(a), .054), "#7d5b43", scale=(1, 1, .4), sub=1, grad=0)
    for s, c in ((1, "#d8433c"), (-1, "#4a5f80")):
        t.poly([(-.022, 0), (.022, 0), (0, s * .088)] if s > 0 else [(.022, 0), (-.022, 0), (0, -.088)], .01, c, (0, 0, .06), rot=(-pi / 2, 0, .5), grad=0)
    t.ball(.014, (0, 0, .066), "#ffe08a", sub=1)
    ring(t, (0, .175, .03), .028, .01, "#d9a43c", n=12)
    merge(m, t, T((0, .02, .155), (pi / 2 - .3, 0, 0)))
    m.finish(ao=.2)


def star(m, p, r, color, **k):
    pts = [(r * (1 if i % 2 == 0 else .48) * math.sin(pi * i / 5), r * (1 if i % 2 == 0 else .48) * math.cos(pi * i / 5)) for i in range(10)]
    m.poly(pts, r * .42, color, p, bevel=r * .08, **k)


def build_wishes():
    """The wish tree by the garden gate, from a sprout to a tree full of blossom and lights."""
    dice = rnd.getstate()
    PINK, PINK_L, ROSE = "#ff9fc0", "#ffd9e6", "#ee6f9c"
    for k in range(5):
        rnd.seed(40 + k)
        m = Mesh(f"wish{k}")
        # a ring of stones, soil, and flowers between them
        m.ball(.62, (0, 0, .0), "#7d5238", scale=(1, 1, .16), sub=2, bump=.08)
        for i in range(11):
            a = 2 * pi * i / 11
            m.ball(.13, (.66 * math.cos(a), .66 * math.sin(a), .05), jitter(lin(STONE), .16), scale=(1, .85, .75), rot=(0, 0, a), sub=1, bump=.2)
        for i in range(3 + k * 3):
            a = i * 2.4 + .4
            r = rnd.uniform(.34, .52)
            m.ball(.055, (r * math.cos(a), r * math.sin(a), .11), jitter(lin(LEAF), .15), scale=(1, 1, .7), sub=1)
            fl(m, (r * math.cos(a), r * math.sin(a), .19), (PINK, "#ffffff", "#ffcf4d")[i % 3], .036)
        if k == 0:
            m.tube([(0, 0, .05), (.02, 0, .22), (0, 0, .4)], [.026, .02, .016], LEAF, seg=8, smooth=3)
            for i, (a, z, r) in enumerate(((0, .4, .13), (pi, .38, .13), (1.7, .28, .1), (4.6, .3, .1))):
                m.ball(r, (r * .95 * math.cos(a), r * .95 * math.sin(a), z), "#9ad84e", scale=(1.1, .62, .18), rot=(.45 * math.sin(a), -.45 * math.cos(a), a), sub=2)
            m.ball(.045, (0, 0, .46), PINK, scale=(.8, .8, 1.3), sub=2)
            m.finish()
            continue
        H = (0, 1.0, 1.5, 2.0, 2.4)[k]
        R = (0, .3, .5, .75, 1.0)[k]
        w = (0, .045, .075, .12, .16)[k]
        bark = "#9a6a4c"
        m.tube([(0, 0, .02), (.06 * k * .4, 0, H * .35), (-.05 * k * .4, .02, H * .7), (0, 0, H)], [w * 1.5, w, w * .85, w * .5], bark, seg=11, smooth=4)
        if k > 2:       # roots
            for i in range(5):
                a = i * 1.26 + .3
                m.tube([(w * .7 * math.cos(a), w * .7 * math.sin(a), .22), (w * 2 * math.cos(a), w * 2 * math.sin(a), .09), (w * 3 * math.cos(a), w * 3 * math.sin(a), .05)], [w * .5, w * .35, w * .12], bark, seg=7, smooth=2)
        balls = [((0, 0, H + R * .25), R)]
        for i in range((0, 2, 4, 5, 7)[k]):
            a = i * 2.4 + .5
            q = Vector((R * .78 * math.cos(a), R * .78 * math.sin(a), H - R * .08 + (i % 3) * R * .22))
            balls.append((tuple(q), R * .62))
            m.tube([(0, 0, H * .72), q * .6 + Vector((0, 0, H * .32)), q], [w * .5, w * .35, w * .15], bark, seg=6)
        cols = ("#79b84a", "#a5d860", "#c9ee7c") if k < 3 else ("#e2789f", PINK, PINK_L)
        canopy(m, balls, cols[:2], leaves=(0, 40, 70, 90, 120)[k], sub=2 if k > 2 else 3, tip=cols[2])
        for i in range((0, 5, 16, 34, 56)[k]):       # blossom on the outside
            p, r = balls[i % len(balls)]
            d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1) - .5, rnd.gauss(.2, .8))).normalized()
            q = Vector(p) + d * r * 1.02
            t = Mesh("t")
            fl(t, (0, 0, 0), ("#ffffff", PINK_L, ROSE)[i % 3] if k > 2 else (PINK, "#ffffff")[i % 2], .05 if k < 3 else .06)
            merge(m, t, Matrix.Translation(q) @ Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4())
        # wishes on ribbons; the grown tree has stars that glow
        for i in range((0, 1, 3, 5, 8)[k]):
            a = i * 2 * pi / (0, 1, 3, 5, 8)[k] - pi / 2 + .25
            x, y, z = R * 1.05 * math.cos(a), R * 1.05 * math.sin(a), H - R * .28 - (i % 2) * .12
            L = .16 + (i % 3) * .06
            m.tube([(x, y, z + .12), (x, y, z - L)], .007, "#fff7e6", seg=4)
            if k > 2 and i % 2 == 0:
                star(m, (x, y, z - L - .09), .1, "#ffe07a", glow=True, grad=0)
            else:
                m.box((.1, .014, .17), (x, y, z - L - .08), ("#ffeeb8", "#dff2ff", "#e6f7cf")[i % 3], bevel=.006)
                m.box((.1, .018, .03), (x, y, z - L), ROSE, bevel=.004)
        m.finish()
    rnd.setstate(dice)


def run():
    global scene
    import logging
    logging.getLogger('io_scene_gltf2').setLevel(logging.ERROR)
    old = bpy.data.scenes.get(SCENE)
    if old:
        for o in list(old.collection.all_objects):
            d = o.data
            bpy.data.objects.remove(o, do_unlink=True)
            if isinstance(d, bpy.types.Mesh) and d.users == 0:
                bpy.data.meshes.remove(d)
        scene = old
    else:
        scene = bpy.data.scenes.new(SCENE)
    if not bpy.app.background and bpy.context.window:
        bpy.context.window.scene = scene
    build_home(); build_shop(); build_kitchen(); build_hall(); build_windmill()
    build_stall("stall", "#cf4a48", "#f7ead0")
    build_stall("stall2", "#5c8f4a", "#f7ead0", 2.4)
    build_stall("stall3", "#7a55a5", "#f3e4c8", 2.4)
    build_props(); build_plants(); build_crops(); build_items(); build_folk(); build_meadow(); build_outskirts(); build_tools(); build_keepsakes(); build_wishes(); build_finer()
    scene.view_layers[0].update()
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    kw = dict(filepath=OUT, export_format='GLB', use_active_scene=True, export_yup=True, export_apply=False,
              export_texcoords=False, export_animations=False, export_skins=False, export_morph=False,
              export_vertex_color='ACTIVE', export_extras=True, export_all_vertex_colors=False)
    if bpy.app.background:
        with bpy.context.temp_override(scene=scene, view_layer=scene.view_layers[0]):
            bpy.ops.export_scene.gltf(**kw)
    else:
        bpy.ops.export_scene.gltf(**kw)
    # lay the models out in rows, so the Blender scene can be looked at (after the export: the game wants them at 0)
    x = y = row = 0
    for o in sorted((o for o in scene.objects if o.parent is None), key=lambda o: -max(o.dimensions[:2] or (0,))):
        w = max(1.6, o.dimensions.x + .8)
        if x + w > 34:
            x = 0; y -= row + 1; row = 0
        o.location = (x + w / 2, y, 0)
        x += w
        row = max(row, o.dimensions.y, 1.4)
    tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in scene.objects if o.type == 'MESH'}
    return {"objects": len(tris), "tris": sum(tris.values()), "bytes": os.path.getsize(OUT),
            "heaviest": sorted(tris.items(), key=lambda t: -t[1])[:14], "all": tris}


if globals().get("LPT_RUN", True):  # build_folk.py borrows the helpers above without rebuilding the town
    result = run()
