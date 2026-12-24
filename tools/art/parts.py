# Finer building blocks for the models: round tyres, spoked wheels, bent tubes, rounded bodies, scalloped awnings.
# build_town.py and build_city.py both run this file inside their own names, after `Mesh`, `lin` and `T` are there.
# Everything takes the mesh first; `glow=` picks the paint of a part, as in Mesh.add.

def _curve(pts, n, closed=False):
    """A smooth line through the points (Catmull-Rom), `n` steps between two of them."""
    pts = [Vector(p) for p in pts]
    N, out = len(pts), []
    at = (lambda i: pts[i % N]) if closed else (lambda i: pts[min(max(i, 0), N - 1)])
    for i in range(N if closed else N - 1):
        a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
        for j in range(n):
            t = j / n
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out if closed else out + [pts[-1]]


def hoop(m, c, R, r, color, axis='X', n=24, seg=8, wide=1.0, oval=(1, 1), a0=0.0, **k):
    """A ring without a seam: `R` to the middle of the tube, `r` its thickness, `wide` stretches the tube along the axis."""
    bm, rings = bmesh.new(), []
    for i in range(n):
        a = a0 + 2 * math.pi * i / n
        ca, sa = math.cos(a), math.sin(a)
        ring_ = []
        for j in range(seg):
            b = 2 * math.pi * j / seg
            u, w = R + r * math.cos(b), r * wide * math.sin(b)
            p, q = u * ca * oval[0], u * sa * oval[1]
            ring_.append(bm.verts.new({'X': (w, p, q), 'Y': (p, w, q), 'Z': (p, q, w)}[axis]))
        rings.append(ring_)
    for i in range(n):
        for j in range(seg):
            bm.faces.new((rings[i][j], rings[(i + 1) % n][j], rings[(i + 1) % n][(j + 1) % seg], rings[i][(j + 1) % seg]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return m.add(bm, T(c), color, **{"grad": .06, **k})


def sweep(m, path, section, color, side=(1, 0, 0), closed=False, **k):
    """Pulls a flat outline [(across, up)...] along a line that stays square to `side`."""
    side, path = Vector(side).normalized(), [Vector(p) for p in path]
    bm, rings, N = bmesh.new(), [], len(path)
    for i, p in enumerate(path):
        a, b = (path[i - 1], path[(i + 1) % N]) if closed else (path[max(i - 1, 0)], path[min(i + 1, N - 1)])
        up = side.cross((b - a).normalized())
        rings.append([bm.verts.new(p + side * x + up * z) for x, z in section])
    S = len(section)
    for i in range(N if closed else N - 1):
        for j in range(S):
            bm.faces.new((rings[i][j], rings[i][(j + 1) % S], rings[(i + 1) % N][(j + 1) % S], rings[(i + 1) % N][j]))
    if not closed:
        bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return m.add(bm, Matrix(), color, **{"grad": .06, **k})


def rrect(w, h, r, n=4, x=0.0, z=0.0):
    """The outline of a rectangle with round corners, for Mesh.poly."""
    r, out = min(r, w / 2 - 1e-4, h / 2 - 1e-4), []
    for cx, cz, a in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, .5), (-w / 2 + r, -h / 2 + r, 1), (w / 2 - r, -h / 2 + r, 1.5)):
        for i in range(n + 1):
            q = math.pi * (a + .5 * i / n)
            out.append((x + cx + r * math.cos(q), z + cz + r * math.sin(q)))
    return out


def arched(w, h, n=8, r=1.0):
    """The outline of a door or window with a round top; it stands on z = 0."""
    return [(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(math.pi * i / n), h - w / 2 * r + w / 2 * r * math.sin(math.pi * i / n)) for i in range(n + 1)]


def stack(m, levels, color, n=5, loc=(0, 0, 0), rot=(0, 0, 0), **k):
    """A body out of round-cornered slices, bottom to top: (z, half width, y front, y back, corner radius)."""
    bm, rings = bmesh.new(), []
    for z, hw, y0, y1, r in levels:
        r = min(r, hw * .98, (y1 - y0) * .49)
        rings.append([bm.verts.new((x, (y0 + y1) / 2 + y, z)) for x, y in rrect(hw * 2, y1 - y0, r, n)])
    S = len(rings[0])
    for a, b in zip(rings, rings[1:]):
        for j in range(S):
            bm.faces.new((a[j], a[(j + 1) % S], b[(j + 1) % S], b[j]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return m.add(bm, T(loc, rot), color, **k)


def cushion(m, w, d, h, loc, color, r=.05, **k):
    """Soft and flat, its underside on `loc`."""
    e = h * .32
    return stack(m, [(0, w / 2 - e, -d / 2 + e, d / 2 - e, r), (e, w / 2, -d / 2, d / 2, r + e * .5), (h - e, w / 2, -d / 2, d / 2, r + e * .5), (h, w / 2 - e, -d / 2 + e, d / 2 - e, r)], color, 3, loc, **k)


def tyre(m, x, y, z, R, w, rim, color="#6b5148", side="#fff3dc", n=28):
    """A soft tyre with a pale wall, standing upright with its axle along X; `w` is how wide, `rim` the colour inside it."""
    r = w * .5
    hoop(m, (x, y, z), R - r * .92, r, color, n=n, seg=8, wide=1.0)
    hoop(m, (x, y, z), R - r * 1.75, r * .62, side, n=n, seg=6, wide=1.45)
    hoop(m, (x, y, z), R - r * 2.5, r * .34, rim, n=n, seg=6, wide=1.7)


def spokes(m, c, R0, R1, n, r, color, spread=0.0, seg=4, twist=0.0, **k):
    """Thin rods from the hub to the rim, turn by turn from its left and its right side."""
    c = Vector(c)
    for i in range(n):
        a, s = 2 * math.pi * i / n, (1 if i % 2 else -1) * spread
        b = a + twist * (1 if (i // 2) % 2 else -1)
        m.tube([c + Vector((s, R0 * math.cos(b), R0 * math.sin(b))), c + Vector((0, R1 * math.cos(a), R1 * math.sin(a)))], r, color, seg=seg, **{"grad": 0, **k})


def cartwheel(m, x, y, z, R, w, color, hub, n=8, seg=24, **k):
    """A wooden wheel: a felloe with a round edge, spokes that swell in the middle, and a turned hub."""
    q = w * .5
    path = [(x, y + (R - q * .8) * math.cos(2 * math.pi * i / seg), z + (R - q * .8) * math.sin(2 * math.pi * i / seg)) for i in range(seg)]
    sweep(m, path, [(-q, -q * .8), (-q, q * .45), (-q * .6, q * .8), (q * .6, q * .8), (q, q * .45), (q, -q * .8)], color, closed=True, **k)
    for i in range(n):
        a = 2 * math.pi * i / n + .2
        d = Vector((0, math.cos(a), math.sin(a)))
        c = Vector((x, y, z))
        m.tube([c + d * R * .12, c + d * R * .45, c + d * (R - q * 1.4)], [q * .42, q * .62, q * .42], color, seg=6, **{"grad": .04, **k})
    m.lathe([(R * .1, -w * .85), (R * .2, -w * .75), (R * .24, -w * .4), (R * .24, w * .4), (R * .2, w * .75), (R * .1, w * .85)], color, loc=(x, y, z), seg=12, rot=(0, math.pi / 2, 0), **{"grad": .06, **k})
    for s in (-1, 1):
        m.ball(R * .13, (x + s * w * .85, y, z), hub, scale=(.6, 1, 1), sub=2, grad=.06)


def basket(m, w, d, h, loc, color="#d8a45e", dark="#b27a3d", flare=.86, r=.06, rows=5):
    """Woven willow: a tapered body, rows of weave and a plaited rim. `loc` is the middle of its floor."""
    x0, y0, z0 = loc
    size = lambda t: flare + (1 - flare) * t
    stack(m, [(h * t, w / 2 * size(t), -d / 2 * size(t), d / 2 * size(t), r) for t in (0, .5, 1)], dark, 4, loc, grad=.05)
    for i in range(rows):
        t = (i + .5) / rows
        s, e = size(t), h / rows * .43
        line = [(x0 + x, y0 + y, z0 + h * t) for x, y in rrect(w * s, d * s, r, 4)]
        N = len(line)
        sweep(m, [Vector(p) for p in line], [(-e, 0), (0, e * .75), (e, 0), (0, -e * .3)], jitter(lin(color), .07), side=(0, 0, 1), closed=True, grad=.04)
    rim = [(x0 + x, y0 + y, z0 + h) for x, y in rrect(w * 1.03, d * 1.03, r * 1.1, 4)]
    e = h * .085
    sweep(m, rim, [(-e, -e), (-e, e), (e, e), (e, -e)], color, side=(0, 0, 1), closed=True)


def daisy(m, p, r, color, heart="#ffc93f", n=7, tilt=(0, 0), cup=.28, seg=2, **k):
    """A flower with rounded petals that lie a little over each other."""
    M = T(p, (tilt[0], tilt[1], 0))
    c = lin(color) if isinstance(color, str) else color
    for i in range(n):
        a = 2 * math.pi * i / n + .2
        u, v = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        lift = .012 * (i % 2) * r / .1
        q = lambda t, s, z: M @ (u * r * t + v * r * s + Vector((0, 0, r * cup * z + lift)))
        w = 1.9 / n * 1.55
        pts = [q(.14, -.08, 0), q(.55, -w * .62, .5), q(.86, -w * .55, .85), q(1.0, 0, 1), q(.86, w * .55, .85), q(.55, w * .62, .5), q(.14, .08, 0)]
        m.raw(pts, c * (1 - .05 * (i % 2)), k.get("glow", False), M.to_3x3() @ Vector((0, 0, 1)))
    m.ball(r * .27, M @ Vector((0, 0, r * .12)), heart, scale=(1, 1, .6), sub=1, grad=.05)


def double(m, p, r, color, tilt=(0, 0), heart="#ffe08a", **k):
    """A full flower: three rounds of petals, each smaller and steeper than the one below."""
    c, M = lin(color) if isinstance(color, str) else color, T((0, 0, 0), (tilt[0], tilt[1], 0))
    for i, (q, n, cup, tone) in enumerate(((1, 7, .2, .92), (.74, 6, .5, 1.0), (.48, 5, .95, 1.08))):
        daisy(m, Vector(p) + M @ Vector((0, 0, r * .13 * i)), r * q, c * tone, heart, n, tilt, cup, **k)


def tuft(m, p, r, color, n=7, lean=.9, wide=.34):
    """Leaves that spread from one point."""
    p = Vector(p)
    for i in range(n):
        a = 2 * math.pi * (i + rnd.uniform(-.25, .25)) / n
        u, v = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
        up, w, k = rnd.uniform(.55, .95), r * wide, r * rnd.uniform(.85, 1.15)
        c = jitter(lin(color) if isinstance(color, str) else color, .12)
        mid, tip = p + u * k * lean * .55 + Vector((0, 0, k * up * .7)), p + u * k * lean * 1.05 + Vector((0, 0, k * up * .62))
        for a_, b_, q in ((p, mid - v * w, mid + Vector((0, 0, w * -.25))), (p, mid + Vector((0, 0, w * -.25)), mid + v * w), (mid - v * w, tip, mid + Vector((0, 0, w * -.25))), (mid + Vector((0, 0, w * -.25)), tip, mid + v * w)):
            m.raw([a_, b_, q], c, False, (u * .2 + Vector((0, 0, 1))))


def canopy_arc(m, w, d, z, rise, stripes, color, pale="#fff8ea", cx=0.0, cy=0.0, thick=.05, along='Y', drop=.15, steps=8, kind="roof"):
    """A bowed awning with stripes and a scalloped hem on its two low sides; the stripes follow each other along `along`."""
    A = [(-w / 2 + w * i / steps, z + rise * (1 - (2 * i / steps - 1) ** 2)) for i in range(steps + 1)]
    place = (lambda x, y, zz: Vector((cx + x, cy + y, zz))) if along == 'Y' else (lambda x, y, zz: Vector((cx + y, cy + x, zz)))
    for j in range(stripes):
        g, c = (kind, color) if j % 2 == 0 else (False, lin(pale))
        c = lin(c) if isinstance(c, str) else c
        y0, y1 = -d / 2 + d * j / stripes, -d / 2 + d * (j + 1) / stripes
        for (x0, z0), (x1, z1) in zip(A, A[1:]):
            m.raw([place(x0, y0, z0 + thick), place(x1, y0, z1 + thick), place(x1, y1, z1 + thick), place(x0, y1, z0 + thick)], c, g, (0, 0, 1))
            m.raw([place(x0, y0, z0), place(x1, y0, z1), place(x1, y1, z1), place(x0, y1, z0)], c * .8, g, (0, 0, -1))
        for s, (x, zz) in ((-1, A[0]), (1, A[-1])):
            r = (y1 - y0) / 2
            hem = [(y0, zz + thick)] + [(y0 + r - r * math.cos(math.pi * i / 6), zz - drop * .45 - drop * .55 * math.sin(math.pi * i / 6)) for i in range(7)] + [(y1, zz + thick)]
            for o in (-1, 1):
                m.raw([place(x + s * (.012 + o * .008), yy, q) for yy, q in hem], c * (.96 if o == s else .8), g, (place(o, 0, 0) - place(0, 0, 0)))
    for e, y in ((0, -d / 2), (1, d / 2)):     # the edge at both ends
        g, c = (kind, color) if (e * (stripes - 1)) % 2 == 0 else (False, lin(pale))
        c = lin(c) if isinstance(c, str) else c
        for (x0, z0), (x1, z1) in zip(A, A[1:]):
            m.raw([place(x0, y, z0), place(x1, y, z1), place(x1, y, z1 + thick), place(x0, y, z0 + thick)], c * .92, g, place(0, 1 if e else -1, 0) - place(0, 0, 0))


def post(m, x, y, z, h, r, color, trim=None, seg=10, cap=True):
    """A turned post with a foot, a collar and a knob."""
    m.lathe([(r * 1.9, 0), (r * 1.9, r * .8), (r * 1.25, r * 1.6), (r, r * 2.4), (r * .92, h - r * 1.2), (r * 1.35, h - r * .8), (r * 1.35, h)], color, loc=(x, y, z), seg=seg, grad=.08)
    if cap:
        m.ball(r * 1.45, (x, y, z + h + r * .9), trim or color, sub=2, grad=.08)


def lamp(m, p, r, metal, seg=8, glow="#ffd27a"):
    """A hanging lantern; `p` is the hook above it."""
    x, y, z = p
    hoop(m, (x, y, z - r * .25), r * .2, r * .07, metal, 'Y', 8, 5)
    m.lathe([(r * .1, -r * .45), (r * .28, -r * .55), (r * .95, -r * 1.0), (r * 1.05, -r * 1.12), (r * .8, -r * 1.15)][::-1], metal, loc=(x, y, z), seg=seg, grad=.08)
    m.lathe([(r * .5, -r * 2.5), (r * .62, -r * 2.4), (r * .8, -r * 1.7), (r * .74, -r * 1.12)], glow, loc=(x, y, z), seg=seg, grad=.05, glow=True)
    for i in range(4):
        a = 2 * math.pi * (i + .5) / 4
        ca, sa = math.cos(a), math.sin(a)
        m.tube([(x + r * .55 * ca, y + r * .55 * sa, z - r * 2.52), (x + r * .84 * ca, y + r * .84 * sa, z - r * 1.7), (x + r * .8 * ca, y + r * .8 * sa, z - r * 1.1)], r * .07, metal, seg=4, grad=0)
    m.lathe([(r * .1, -r * 2.8), (r * .55, -r * 2.62), (r * .6, -r * 2.48), (r * .5, -r * 2.44)], metal, loc=(x, y, z), seg=seg, grad=.05)
