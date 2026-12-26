# The city across the river: houses, landmarks, bridges, trees and street furniture.
# Builds them into tools/art/city.raw.glb; `npm run art:pack-city` compresses that to src/assets/city.glb.
#
# It borrows the modelling helpers of build_town.py and works in its own scene, "LittlePawsCity".
#
# These models are drawn many times over, so they are light (most under 3000 triangles), and two of their paints are
# left white for the game to tint: "roof" (roof tiles, shutters, awnings, the crown of a tree, petals) and "wall".
# They face -Y, 1 unit = 1 metre, and stand on z = 0.

import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

ROOT = globals().get("LPT_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HELP = {"__name__": "lpt_helpers", "__file__": os.path.join(ROOT, "tools", "art", "build_town.py"), "LPT_ROOT": ROOT, "LPT_RUN": False}
exec(compile(open(HELP["__file__"], encoding="utf8").read(), "build_town.py", "exec"), HELP)
Base, lin, T, merge, jitter, pebble, bloom, material = (HELP[k] for k in ("Mesh", "lin", "T", "merge", "jitter", "pebble", "bloom", "material"))
paw = HELP["paw"]
OUT = os.path.join(ROOT, "tools", "art", "city.raw.glb")
SCENE = "LittlePawsCity"
rnd = random.Random(33)
HELP["rnd"] = rnd
pi, sin, cos = math.pi, math.sin, math.cos

WOOD, WOOD_D, WOOD_L = "#8a5a35", "#5f3d27", "#b98350"
CREAM, STONE, STONE_D, IRON = "#fff4dc", "#c4bcae", "#968f86", "#3d4a4c"
LEAF, LEAF_D, LEAF_L, GLOW, GOLD = "#569a38", "#2a6f4a", "#9fcb46", "#ffd27a", "#f0b83e"
WHITE = "#f1f1f1"


class Mesh(Base):
    """`glow` says which paint a face gets: False, True (it shines), "roof" or "wall" (tinted by the game)."""

    def finish(self, *a, **k):
        kinds = self.glow
        self.glow = [g is True for g in kinds]
        k.setdefault("rays", 16)
        ob = super().finish(*a, **k)
        me = ob.data
        # a wall has corners only, and those sit in the dark behind posts and plinths: light it by its height instead
        paint = me.color_attributes["Col"].data
        for i, p in enumerate(me.polygons):
            if kinds[i] is True or (kinds[i] != "wall" and (kinds[i] or p.area < 1)):
                continue
            for k, li in enumerate(p.loop_indices):
                c, o = self.c[i][k], .84 + .16 * min(1, max(0, self.v[self.f[i][k]][2] / 1.6))
                paint[li].color = (min(1, c[0] * o), min(1, c[1] * o * .99), min(1, c[2] * o), 1)
        for kind in ("roof", "wall"):
            if kind in kinds:
                me.materials.append(material(kind))
                n = len(me.materials) - 1
                for i, p in enumerate(me.polygons):
                    if kinds[i] == kind:
                        p.material_index = n
        return ob

    def bx(self, size, loc, color, rot=(0, 0, 0), **k):
        """A plain box: twelve triangles."""
        return self.box(size, loc, color, rot, bevel=0, **{"grad": .08, **k})


def grey(k):
    return Vector((k, k, k))


# the finer building blocks, and the models that fill files of their own
for _part in ("parts", "build_street", "build_rides", "build_garden", "build_nook"):
    exec(compile(open(os.path.join(ROOT, "tools", "art", _part + ".py"), encoding="utf8").read(), _part + ".py", "exec"))


# ─────────────────────────────── parts of a house ───────────────────────────────
def roof(m, w, d, h, z, rows=6, center=(0, 0), turn=False, flare=1.22, sag=.07, gable=True, trim=WOOD_L, kind="roof", tone=.8):
    """Gable roof in rows of rounded tiles. The ridge runs along X, or along Y when `turn`."""
    M = Matrix.Translation((center[0], center[1], 0)) @ Matrix.Rotation(pi / 2 if turn else 0, 4, 'Z')

    def pt(u, t, s, lift=0.0):
        return M @ Vector(((u - .5) * w, s * d / 2 * (1 - t), z + h * max(t, 0) ** flare + min(t, 0) * h * .6 - sag * (1 - (2 * u - 1) ** 2) * (.35 + .65 * t) + lift))
    cols = max(5, round(w / .42))
    for s in (-1, 1):
        out = M.to_3x3() @ Vector((0, s * .6, 1))
        side = M.to_3x3() @ Vector((0, s, .1))
        for i in range(4):
            for j in range(4):
                m.raw([pt(i / 4, j / 4, s), pt((i + 1) / 4, j / 4, s), pt((i + 1) / 4, (j + 1) / 4, s), pt(i / 4, (j + 1) / 4, s)], grey(tone * .55), kind, out)
            m.raw([pt(i / 4, 0, s), pt((i + 1) / 4, 0, s), pt((i + 1) / 4, 0, s, -.13), pt(i / 4, 0, s, -.13)], lin(trim), False, side)
        for r in range(rows):
            t0, t1 = r / rows, min(1, (r + 1.2) / rows)
            for c in range(cols + r % 2):
                u0 = max(0, (c - (.5 if r % 2 else 0)) / cols + .004)
                u1 = min(1, (c + 1 - (.5 if r % 2 else 0)) / cols - .004)
                if u1 - u0 < .01:
                    continue
                k = tone * rnd.uniform(.84, 1.08) * (.86 + .2 * t0)
                col = Vector((k * rnd.uniform(.97, 1.03), k, k * rnd.uniform(.94, 1.02)))
                um, lo = (u0 + u1) / 2, t0 - .2 / rows
                a0, am, a1 = pt(u0, t0, s, .055), pt(um, lo, s, .06), pt(u1, t0, s, .055)
                m.raw([a0, am, a1, pt(u1, t1, s, .02), pt(u0, t1, s, .02)], col, kind, out)
                for p, q in ((a0, am), (am, a1)):
                    dn = Vector((0, 0, .06))
                    m.raw([p, q, q - dn, p - dn], col * .72, kind, side)
    ridge = [pt(i / 5, 1, 1, .04) for i in range(6)]
    m.tube(ridge, .1, grey(tone * .8), seg=6, glow=kind, grad=.12)
    for u in (0, 1):
        for s in (-1, 1):
            m.tube([pt(u, j / 4, s, -.03) for j in range(5)], .065, trim, seg=4, grad=.05)
    if gable:
        for u in (.07, .93):
            pts = [pt(u, j / 5, -1, -.08) for j in range(6)] + [pt(u, j / 5, 1, -.08) for j in range(4, -1, -1)]
            m.raw(pts, grey(.92), "wall", M.to_3x3() @ Vector((u - .5, 0, 0)))


def cone(m, r, h, z, rows=6, loc=(0, 0), flare=1.25, kind="roof", tone=.8, tip=GOLD, seg=16):
    def rad(t):
        return r * (1 - t) ** flare
    for i in range(rows):
        t0, t1 = i / rows, min(1, (i + 1.15) / rows)
        for j in range(seg):
            a0, a1 = 2 * pi * (j + (.5 if i % 2 else 0)) / seg, 2 * pi * (j + 1 + (.5 if i % 2 else 0)) / seg
            am = (a0 + a1) / 2
            r0, r1 = rad(t0) + .04, rad(t1)
            P = lambda a, q, zz: Vector((loc[0] + q * sin(a), loc[1] - q * cos(a), zz))
            k = tone * rnd.uniform(.86, 1.08) * (.86 + .22 * t0)
            out = Vector((sin(am), -cos(am), .7))
            m.raw([P(a0, r0, z + h * t0), P(am, r0 * 1.03, z + h * t0 - .07), P(a1, r0, z + h * t0), P(a1, max(r1, .01), z + h * t1 - .02), P(a0, max(r1, .01), z + h * t1 - .02)], grey(k), kind, out)
            m.raw([P(a0, r0, z + h * t0), P(a1, r0, z + h * t0), P(a1, r0 - .05, z + h * t0 - .08), P(a0, r0 - .05, z + h * t0 - .08)], grey(k * .6), kind, out)
    if tip:
        m.cyl(.03, .015, .45, (loc[0], loc[1], z + h - .05), tip, seg=5)
        m.ball(.09, (loc[0], loc[1], z + h + .05), tip, sub=2)


def walls(m, w, d, h, z=0.0, center=(0, 0), frame=WOOD_D, posts=0, brace=False, plinth=True, kind="wall", color="#ececec"):
    """`posts`: beams in the front between the corners; `brace`: slanting ones too."""
    cx, cy = center
    m.bx((w, d, h), (cx, cy, z + h / 2), color, glow=kind)
    if frame:
        for x in (-w / 2, w / 2):
            for y in (-d / 2, d / 2):
                m.bx((.17, .17, h), (cx + x, cy + y, z + h / 2), frame)
        for zz in (z + .07, z + h - .07):
            for y in (-d / 2, d / 2):
                m.bx((w + .1, .13, .14), (cx, cy + y, zz), frame)
            for x in (-w / 2, w / 2):
                m.bx((.13, d + .1, .14), (cx + x, cy, zz), frame)
        for i in range(posts):
            m.bx((.12, .1, h), (cx - w / 2 + w * (i + 1) / (posts + 1), cy - d / 2, z + h / 2), frame)
        if brace:
            for s in (-1, 1):
                m.bx((.1, .09, h * .95), (cx + s * w * .39, cy - d / 2 - .005, z + h / 2), frame, rot=(0, s * .42, 0))
                m.bx((.09, .1, h * .95), (cx + s * w / 2, cy, z + h / 2), frame, rot=(.42, 0, 0))
    if plinth:
        P = 2 * (w + d)
        n = round(P / .55)
        for i in range(n):
            t = (i + .5) / n * P
            if t < w: p, a = (t - w / 2, -d / 2), 0
            elif t < w + d: p, a = (w / 2, t - w - d / 2), pi / 2
            elif t < 2 * w + d: p, a = (w * 1.5 + d - t, d / 2), 0
            else: p, a = (-w / 2, 1.5 * d + 2 * w - t), pi / 2
            m.bx((P / n * .94, .2 + rnd.uniform(0, .08), .34 + rnd.uniform(-.05, .08)), (cx + p[0], cy + p[1], z + .14), jitter(lin(STONE), .14), rot=(0, 0, a))


def arch(w, h, n=6, r=1.0):
    ww = w / 2
    return [(-ww, 0), (ww, 0)] + [(ww * cos(a), h - ww * r + ww * r * sin(a)) for a in [pi * i / n for i in range(n + 1)]]


def win(m, loc, w=.62, h=.85, ang=0.0, round_=True, box=True, shutters=False, frame="#fff6e6"):
    t = Mesh("t")
    shape = (lambda k: [(x, y - h / 2 - (k if y == 0 else 0)) for x, y in arch(w + 2 * k, h + k)]) if round_ else (lambda k: [(-w / 2 - k, -h / 2 - k), (w / 2 + k, -h / 2 - k), (w / 2 + k, h / 2 + k), (-w / 2 - k, h / 2 + k)])
    t.poly(shape(.07), .1, frame, grad=.05)
    t.poly(shape(0), .13, GLOW, glow=True, grad=.1)
    t.bx((.045, .16, h * .96), (0, 0, 0), frame)
    t.bx((w, .16, .045), (0, 0, .02), frame)
    if shutters:
        for s in (-1, 1):
            t.bx((w * .42, .07, h * .98), (s * (w * .71 + .08), -.04, 0), grey(.72), glow="roof")
    if box:
        t.bx((w + .16, .2, .15), (0, -.14, -h / 2 - .13), WOOD)
        n = max(4, round(w / .17))
        for i in range(n):
            x = ((i + .5) / n - .5) * (w + .06)
            t.ball(.085, (x, -.15 + rnd.uniform(-.03, .03), -h / 2 - .02), jitter(lin(LEAF), .15), sub=1)
            t.ball(.06, (x + .03, -.21, -h / 2 + .05 + rnd.uniform(0, .04)), rnd.choice(["#f2637e", "#ffd04f", "#ffffff", "#ff9fbd"]), sub=1)
    else:
        t.bx((w + .22, .18, .07), (0, -.05, -h / 2 - .06), frame)
    merge(m, t, Matrix.Translation(loc) @ Matrix.Rotation(ang, 4, 'Z'))


def door(m, loc, w=.85, h=1.5, color="#3f7f86", ang=0.0, steps=1, glass=False):
    t = Mesh("t")
    t.poly(arch(w + .26, h + .13), .16, "#fff6e6", grad=.05)
    t.poly(arch(w, h), .22, color, grad=.08)
    if glass:
        t.poly([(x * .6, .5 + y * .52) for x, y in arch(w, h)], .25, GLOW, glow=True)
    else:
        for x in (-w * .2, w * .2):
            t.bx((.025, .25, h * .74), (x, 0, h * .42), "#2f4a4c")
    t.ball(.05, (w * .3, -.14, h * .45), GOLD, sub=1)
    for i in range(steps):
        t.bx((w + .5 + i * .3, .34, .13), (0, -.22 - i * .28, .065 + (steps - 1 - i) * .13), STONE)
    merge(m, t, Matrix.Translation(loc) @ Matrix.Rotation(ang, 4, 'Z'))


def awning(m, w, z, y, depth=.95, n=8, slope=.42, x=0.0):
    for i in range(n):
        c = x - w / 2 + w * (i + .5) / n
        kind, col = ("roof", grey(.86)) if i % 2 == 0 else (False, lin("#fff8ea"))
        m.bx((w / n, depth, .05), (c, y - depth * .46, z - depth * .2), col, rot=(slope, 0, 0), glow=kind)
        zz = z - depth * .2 - depth * .5 * sin(slope)
        yy = y - depth * .46 - depth * .5 * cos(slope)
        m.poly([(-w / n / 2, 0), (w / n / 2, 0), (w / n * .3, -.17), (0, -.22), (-w / n * .3, -.17)][::-1], .03, col, (c, yy, zz), glow=kind, grad=.02)


def chimney(m, x, y, z, h=1.0):
    n = max(2, int(h / .24))
    for i in range(n):
        m.bx((.44 - i * .01, .44 - i * .01, .235), (x + rnd.uniform(-.015, .015), y, z + i * .24), jitter(lin("#b0765c"), .14), rot=(0, 0, rnd.uniform(-.05, .05)))
    m.bx((.56, .56, .1), (x, y, z + n * .24 - .06), STONE_D)
    m.cyl(.13, .1, .2, (x, y, z + n * .24 - .02), "#8a4a36", seg=7)


def ivy(m, a, b, n=16, r=.15):
    for _ in range(n):
        p = Vector(a).lerp(Vector(b), rnd.random()) + Vector((rnd.gauss(0, .16), rnd.uniform(-.05, .03), rnd.gauss(0, .13)))
        m.ball(r * rnd.uniform(.7, 1.25), p, jitter(lin(rnd.choice([LEAF, LEAF_D, LEAF_L])), .15), sub=1, scale=(1, .6, 1))


def sign(m, x, y, z, draw):
    """A board on an arm, with something painted on it."""
    m.bx((.07, .6, .07), (x, y - .25, z + .42), WOOD_D)
    m.cyl(.34, .34, .07, (x, y - .3 + .035, z), "#fff6e6", rot=(pi / 2, 0, 0), seg=14)
    m.cyl(.28, .28, .09, (x, y - .3 + .045, z), "#6bb0ae", rot=(pi / 2, 0, 0), seg=14)
    t = Mesh("t")
    draw(t)
    merge(m, t, Matrix.Translation((x, y - .37, z)))


def loaf(t):
    t.ball(.16, (0, 0, 0), "#e6a24c", scale=(1.15, .3, .7), sub=2)
    for i in (-1, 0, 1):
        t.bx((.035, .06, .14), (i * .09, -.045, .02), "#fbe3b0", rot=(0, .5, 0))


def cup(t):
    t.lathe([(.07, -.1), (.13, .02), (.14, .1), (.02, .09)], "#ffffff", seg=8)
    t.tube([(.13, 0, .06), (.2, 0, .03), (.12, 0, -.04)], .02, "#ffffff", seg=4)


def book(t):
    for s in (-1, 1):
        t.bx((.15, .04, .2), (s * .075, 0, 0), "#ffffff" if s < 0 else "#ffe9b0", rot=(0, 0, s * .3))


def fish(t):
    t.ball(.13, (-.02, 0, 0), "#ffffff", scale=(1.2, .3, .65), sub=2)
    t.poly([(.1, 0), (.22, .1), (.22, -.1)], .04, "#ffffff")


def bed(t):
    t.bx((.3, .05, .07), (0, 0, -.05), "#ffffff")
    t.bx((.09, .06, .08), (-.09, 0, .03), "#ffe9b0")


def build_homes():
    m = Mesh("cottage")
    walls(m, 3.9, 3.1, 2.05)
    roof(m, 4.8, 4.3, 1.95, 1.92, rows=6)
    walls(m, 1.45, .8, 1.75, center=(-.85, -1.8), plinth=False)
    roof(m, 1.75, 1.9, .95, 1.66, rows=3, center=(-.85, -1.75), turn=True, sag=.02)
    door(m, (-.85, -2.21, 0), .78, 1.38, "#d0734a")
    win(m, (.98, -1.57, 1.08), .8, .85, shutters=True)
    win(m, (1.96, 0, 1.08), .7, .85, ang=pi / 2)
    win(m, (-1.96, .2, 1.08), .7, .85, ang=-pi / 2)
    chimney(m, 1.2, .55, 2.75, 1.0)
    ivy(m, (1.8, -1.6, .2), (1.75, -1.64, 1.6))
    m.finish()

    m = Mesh("cottage2")  # a wing with its gable to the street
    walls(m, 3.0, 2.8, 2.05, center=(.75, .2))
    roof(m, 3.9, 4.0, 1.75, 1.92, rows=5, center=(.75, .2))
    walls(m, 2.1, 3.7, 2.2, center=(-1.25, -.15), posts=1)
    roof(m, 4.5, 2.9, 1.95, 2.05, rows=5, center=(-1.25, -.15), turn=True)
    win(m, (-1.72, -2.03, 1.15), .5, .85); win(m, (-.78, -2.03, 1.15), .5, .85)
    win(m, (-1.25, -2.1, 2.95), .46, .6, box=False)
    door(m, (.45, -1.22, 0), .78, 1.4, "#5b8f5a")
    win(m, (1.5, -1.22, 1.1), .7, .8, shutters=True)
    m.bx((1.3, .75, .08), (.45, -1.55, 1.8), grey(.8), rot=(.3, 0, 0), glow="roof")
    chimney(m, 1.7, .6, 2.7, .95)
    ivy(m, (-2.2, -2.05, .2), (-2.1, -2.08, 1.9))
    m.finish()

    m = Mesh("townhouse")  # the upper floor leans out over the street
    walls(m, 3.9, 3.3, 2.25, frame=None, color="#e2ddd2", kind=False)
    for x in (-1.95, 1.95):
        for i in range(6):
            m.bx((.3 + .1 * (i % 2), .3, .34), (x, -1.62, .2 + i * .37), jitter(lin(STONE), .1))
    walls(m, 4.35, 3.8, 1.95, z=2.25, center=(0, -.08), posts=2, brace=True, plinth=False)
    for i in range(6):
        m.bx((.13, .4, .16), (-1.85 + i * .74, -1.82, 2.19), WOOD_D)
    roof(m, 4.7, 5.1, 2.5, 4.1, rows=7, center=(0, -.08), turn=True)
    m.bx((3.6, .1, .13), (0, -2.02, 4.85), WOOD_D)
    m.bx((.13, .1, 1.9), (0, -2.02, 5.05), WOOD_D)
    door(m, (-.95, -1.68, 0), .85, 1.55, "#7a55a5", steps=2)
    win(m, (.85, -1.68, 1.15), 1.15, .95, round_=False)
    for x in (-1.42, 0, 1.42):
        win(m, (x, -2.0, 3.25), .62, .95, box=x != 0, round_=False)
    win(m, (-.55, -2.04, 5.05), .4, .5, box=False); win(m, (.55, -2.04, 5.05), .4, .5, box=False)
    win(m, (2.2, 0, 3.25), .62, .95, ang=pi / 2, round_=False, box=False)
    win(m, (-2.2, 0, 3.25), .62, .95, ang=-pi / 2, round_=False, box=False)
    chimney(m, 1.35, .9, 4.9, 1.3)
    m.finish()

    m = Mesh("tallhouse")  # narrow, three floors, a stepped gable
    walls(m, 3.3, 3.5, 6.0, frame=None)
    for z in (2.15, 4.15, 6.0):
        m.bx((3.5, 3.66, .13), (0, 0, z), "#fff6e6")
    roof(m, 3.5, 3.4, 1.7, 5.95, rows=6, center=(0, .15), turn=True, gable=False, trim="#fff6e6")
    for i, (w, z) in enumerate(((3.3, 6.25), (2.5, 6.72), (1.7, 7.19), (.95, 7.66))):
        m.bx((w, .32, .5), (0, -1.6, z), "#ececec", glow="wall")
        m.bx((w + .16, .42, .1), (0, -1.6, z + .27), "#fff6e6")
    m.ball(.14, (0, -1.6, 8.08), GOLD, sub=2)
    door(m, (-.75, -1.78, 0), .85, 1.6, "#b5493f", steps=2)
    win(m, (.7, -1.78, 1.2), .95, 1.0, round_=False)
    for z, b in ((3.15, True), (5.1, False)):
        for x in (-.95, 0, .95):
            win(m, (x, -1.77, z), .52, 1.0, round_=not b, box=b and x != 0, shutters=False)
    win(m, (0, -1.78, 6.75), .5, .65, box=False)
    for z in (3.15, 5.1):
        win(m, (1.66, 0, z), .55, 1.0, ang=pi / 2, round_=False, box=False)
        win(m, (-1.66, 0, z), .55, 1.0, ang=-pi / 2, round_=False, box=False)
    chimney(m, .9, 1.0, 6.7, 1.2)
    m.finish()


def build_shops():
    m = Mesh("bakery")
    walls(m, 4.7, 3.4, 2.45)
    roof(m, 5.6, 4.7, 2.2, 2.3, rows=6)
    # a round-topped dormer
    m.bx((1.3, 1.3, 1.0), (.2, -1.35, 3.2), "#ececec", glow="wall")
    roof(m, 1.9, 1.7, .75, 3.62, rows=3, center=(.2, -1.45), turn=True, sag=0)
    win(m, (.2, -2.02, 3.22), .55, .7, box=False)
    win(m, (-.75, -1.73, 1.2), 2.1, 1.05, round_=False, box=False)
    for i in range(6):
        m.ball(.13, (-1.6 + i * .34, -1.87, .84), jitter(lin("#e9a850"), .15), scale=(1.1, .8, .7), sub=1)
    m.bx((2.4, .34, .08), (-.75, -1.86, .7), WOOD_L)
    awning(m, 2.7, 2.2, -1.72, x=-.75, n=9)
    door(m, (1.45, -1.73, 0), .9, 1.6, "#c98a3c", glass=True)
    sign(m, 2.15, -1.75, 2.0, loaf)
    chimney(m, -1.6, .6, 3.3, 1.5)
    m.finish()

    m = Mesh("cafe")  # two floors and a balcony
    walls(m, 4.5, 3.4, 2.4)
    walls(m, 4.5, 3.4, 1.95, z=2.4, posts=0, plinth=False)
    roof(m, 5.4, 4.7, 2.0, 4.2, rows=6)
    m.bx((2.7, 1.0, .12), (0, -2.15, 2.48), WOOD_L)
    for i in range(9):
        m.bx((.06, .06, .6), (-1.3 + i * .325, -2.6, 2.82), "#fff6e6")
    m.bx((2.74, .08, .08), (0, -2.6, 3.14), "#fff6e6")
    for s in (-1, 1):
        m.bx((.08, .95, .08), (s * 1.33, -2.15, 3.14), "#fff6e6")
        m.bx((.12, .12, 2.42), (s * 1.28, -2.56, 1.2), WOOD_L)
    ivy(m, (-1.3, -2.68, 2.55), (1.3, -2.68, 2.6), 20, .13)
    door(m, (0, -1.72, 2.5), .9, 1.5, "#6bb0ae", steps=0, glass=True)
    for x in (-1.6, 1.6):
        win(m, (x, -1.73, 3.4), .62, .9, shutters=True)
    door(m, (0, -1.73, 0), .95, 1.65, "#6bb0ae", glass=True)
    for x in (-1.45, 1.45):
        win(m, (x, -1.73, 1.2), 1.05, 1.1, round_=False)
        awning(m, 1.4, 2.25, -1.7, .7, 5, x=x)
    sign(m, 2.35, -1.75, 2.75, cup)
    chimney(m, 1.5, .7, 5.1, 1.0)
    m.finish()

    m = Mesh("bookshop")
    walls(m, 3.7, 3.4, 2.4)
    roof(m, 4.7, 4.5, 3.0, 2.3, rows=8, center=(0, 0), turn=True)
    m.poly([(1.55 * cos(a) * .55, 1.55 * sin(a) * .55) for a in [2 * pi * i / 14 for i in range(14)]], .12, "#fff6e6", (0, -1.95, 3.25))
    m.poly([(.72 * cos(a), .72 * sin(a)) for a in [2 * pi * i / 14 for i in range(14)]], .16, GLOW, (0, -1.95, 3.25), glow=True)
    for r in (0, pi / 2):
        m.bx((1.4, .2, .06), (0, -1.95, 3.25), "#fff6e6", rot=(0, r, 0))
    # a bay window with books
    m.lathe([(.95, 0), (.95, .5), (.9, .55)], WOOD, loc=(.75, -1.5, 0), seg=8)
    m.lathe([(.86, .55), (.86, 1.75)], GLOW, loc=(.75, -1.5, 0), seg=8, glow=True)
    for i in range(8):
        a = 2 * pi * i / 8
        m.bx((.08, .08, 1.25), (.75 + .89 * cos(a), -1.5 + .89 * sin(a), 1.15), "#fff6e6")
    m.lathe([(1.05, 1.72), (.75, 1.98), (.02, 2.2)], grey(.8), loc=(.75, -1.5, 0), seg=8, glow="roof")
    for i in range(7):
        a = -pi / 2 + (i - 3) * .27
        m.bx((.09, .16, .34 + .06 * (i % 3)), (.75 + .92 * cos(a), -1.5 + .92 * sin(a), .75), ["#d9574a", "#f0b83e", "#5a9bb5", "#7a55a5"][i % 4], rot=(0, 0, a + pi / 2))
    door(m, (-.95, -1.73, 0), .85, 1.55, "#5d4190")
    sign(m, -1.75, -1.75, 2.0, book)
    chimney(m, 1.1, .9, 3.4, 1.5)
    ivy(m, (-1.8, -1.75, .2), (-1.7, -1.78, 1.4), 12)
    m.finish()

    m = Mesh("florist")  # half shop, half glass house
    walls(m, 2.9, 3.0, 2.2, center=(-1.0, 0))
    roof(m, 3.6, 4.1, 1.95, 2.07, rows=6, center=(-1.0, 0))
    door(m, (-1.6, -1.53, 0), .8, 1.45, "#5b9a6a", glass=True)
    win(m, (-.45, -1.53, 1.15), .85, .9, shutters=False)
    awning(m, 2.6, 2.05, -1.5, .75, 8, x=-1.0)
    glasshouse(m, 2.1, 2.6, (1.55, -.1))
    for i in range(12):
        x, y = -2.3 + (i % 6) * .42 + (1.0 if i > 5 else 0), -2.05 - (.35 if i > 5 else 0)
        m.lathe([(.1, 0), (.14, .22), (.02, .2)], "#c98052" if i % 2 else "#8fb7c9", loc=(x, y, 0), seg=7)
        m.ball(.14, (x, y, .3), LEAF, sub=1)
        for k in range(3):
            m.ball(.07, (x + rnd.uniform(-.1, .1), y + rnd.uniform(-.1, .05), .42 + rnd.uniform(0, .06)), ["#f2637e", "#ffd04f", "#ffffff", "#c9a6ff", "#ff9fbd"][(i + k) % 5], sub=1)
    m.finish()

    m = Mesh("inn")  # the biggest house in a street
    walls(m, 6.3, 3.7, 2.4, posts=0, frame=None, color="#e2ddd2", kind=False)
    walls(m, 6.6, 4.0, 2.0, z=2.4, posts=5, brace=True, plinth=False)
    roof(m, 7.5, 5.4, 2.5, 4.25, rows=7)
    for x in (-1.75, 1.75):
        m.bx((1.25, 1.3, 1.0), (x, -1.6, 5.05), "#ececec", glow="wall")
        roof(m, 1.9, 1.7, .8, 5.48, rows=3, center=(x, -1.7), turn=True, sag=0)
        win(m, (x, -2.27, 5.08), .55, .7, box=False)
    door(m, (0, -1.88, 0), 1.2, 1.75, "#b5493f", steps=2, glass=True)
    for x in (-2.3, 2.3):
        win(m, (x, -1.88, 1.2), 1.3, 1.0, round_=False)
    for x in (-2.55, -1.3, 1.3, 2.55):
        win(m, (x, -2.03, 3.4), .6, .95, round_=False, box=True)
    win(m, (0, -2.03, 3.4), .6, .95, round_=False, box=False)
    sign(m, 1.05, -2.05, 2.35, bed)
    for s in (-1, 1):
        m.cyl(.1, .13, .2, (s * .85, -2.1, 1.65), GLOW, seg=6, glow=True)
        m.cyl(.16, .02, .13, (s * .85, -2.1, 1.85), IRON, seg=6)
    chimney(m, -2.6, .7, 5.3, 1.5); chimney(m, 2.7, .7, 5.3, 1.2)
    ivy(m, (-3.2, -1.95, .3), (-3.1, -2.05, 3.6), 30, .17)
    m.finish()

    m = Mesh("school")
    walls(m, 5.5, 3.5, 2.7, posts=0)
    roof(m, 6.4, 4.9, 2.1, 2.55, rows=6)
    walls(m, 1.9, 1.3, 3.5, center=(0, -1.9), plinth=True)
    roof(m, 2.1, 2.5, 1.2, 3.35, rows=4, center=(0, -1.85), turn=True, sag=0)
    door(m, (0, -2.58, 0), 1.0, 1.7, "#4f8f9a", steps=2)
    m.cyl(.36, .36, .1, (0, -2.52, 2.6), "#fff6e6", rot=(pi / 2, 0, 0), seg=16)
    m.cyl(.3, .3, .13, (0, -2.52, 2.6), GLOW, rot=(pi / 2, 0, 0), seg=16, glow=True)
    m.bx((.04, .04, .2), (0, -2.67, 2.68), WOOD_D); m.bx((.16, .04, .04), (.06, -2.67, 2.6), WOOD_D)
    for x in (-.32, .32):
        for y in (-.32, .32):
            m.bx((.09, .09, .85), (x, .2 + y, 4.85), "#fff6e6")
    m.bx((.95, .95, .5), (0, .2, 4.3), "#ececec", glow="wall")
    m.lathe([(.05, .3), (.1, .26), (.14, .08), (.2, 0)], GOLD, loc=(0, .2, 4.75), seg=9)
    cone(m, .75, 1.1, 5.2, 4, (0, .2), seg=10)
    for x in (-2.0, 2.0):
        win(m, (x - .42, -1.78, 1.45), .55, 1.15, box=False); win(m, (x + .42, -1.78, 1.45), .55, 1.15, box=False)
        m.bx((1.7, .24, .16), (x, -1.95, .74), WOOD)
        for i in range(8):
            m.ball(.09, (x - .7 + i * .2, -2.0, .86), [LEAF, "#ffd04f", "#f2637e"][i % 3], sub=1)
    m.finish()

    m = Mesh("fishhall")  # a boarded shed by the water
    m.bx((5.6, 4.0, 2.9), (0, 0, 1.45), "#dedede", glow="wall")
    for i in range(15):
        m.bx((.05, .06, 2.9), (-2.7 + i * .386, -2.01, 1.45), grey(.55), glow="wall")
    for x in (-2.8, 2.8):
        for y in (-2, 2):
            m.bx((.2, .2, 2.9), (x, y, 1.45), "#fff6e6")
    roof(m, 5.0, 6.5, 2.1, 2.75, rows=6, turn=True, trim="#fff6e6", flare=1.05, sag=.03)
    m.bx((2.3, .1, 2.2), (0, -2.03, 1.1), "#5d4030")
    for s in (-1, 1):
        m.bx((1.15, .1, 2.2), (s * 1.75, -2.1, 1.1), "#fff6e6")
        m.bx((.12, .12, 2.5), (s * 1.75, -2.14, 1.1), grey(.8), rot=(0, s * .46, 0), glow="roof")
    m.bx((4.9, .14, .1), (0, -2.12, 2.28), IRON)
    t = Mesh("t"); fish(t)
    m.poly([(-.95, -.38), (.95, -.38), (.95, .38), (-.95, .38)], .1, "#6bb0ae", (0, -2.2, 3.35))
    merge(m, t, Matrix.Translation((0, -2.28, 3.35)) @ Matrix.Scale(2.4, 4))
    for x, c in ((-.7, "#8fc6d8"), (0, "#f08a5a"), (.7, "#8fc6d8")):
        m.bx((.6, .45, .28), (x, -2.35, .14), WOOD_L)
        for i in range(5):
            m.ball(.1, (x - .2 + i * .1, -2.35 + .08 * (i % 2), .32), jitter(lin(c), .1), scale=(1, .5, .5), sub=1)
    m.finish()


def glasshouse(m, w, d, at, h=1.75):
    x0, y0 = at
    m.bx((w, d, .4), (x0, y0, .2), "#d9b48c")
    m.bx((w * .97, d * .97, h - .4), (x0, y0, .4 + (h - .4) / 2), "#c6ebe6")
    for i in range(12):   # what grows inside shows as soft green behind the panes
        x = x0 - w / 2 + w * (i + .5) / 12
        m.ball(.2, (x, y0 - d / 2 + .06, .62 + .28 * rnd.random()), jitter(lin("#8cc79a"), .12), sub=1, scale=(1, .3, 1.1))
    n = max(3, round(w / .55))
    for i in range(n + 1):
        x = x0 - w / 2 + w * i / n
        for y in (y0 - d / 2, y0 + d / 2):
            m.bx((.06, .06, h), (x, y, h / 2), "#ffffff")
    k = max(3, round(d / .6))
    for i in range(k + 1):
        for x in (x0 - w / 2, x0 + w / 2):
            m.bx((.06, .06, h), (x, y0 - d / 2 + d * i / k, h / 2), "#ffffff")
    rh = w * .42
    for s in (-1, 1):
        a = [Vector((x0 + s * (w / 2 + .05), y0 + q * (d / 2 + .05), h)) for q in (-1, 1)]
        b = [Vector((x0, y0 + q * (d / 2 + .05), h + rh)) for q in (-1, 1)]
        m.raw([a[0], a[1], b[1], b[0]], lin("#d6f3ee"), False, (s, 0, 1))
        for i in range(k + 1):
            t = i / k
            m.tube([a[0].lerp(a[1], t), b[0].lerp(b[1], t)], .035, "#ffffff", seg=4)
    for q in (-1, 1):
        m.raw([(x0 - w / 2, y0 + q * d / 2, h), (x0 + w / 2, y0 + q * d / 2, h), (x0, y0 + q * d / 2, h + rh)], lin("#c6ebe6"), False, (0, q, 0))
    m.tube([(x0, y0 - d / 2 - .1, h + rh), (x0, y0 + d / 2 + .1, h + rh)], .05, "#ffffff", seg=5)


def build_landmarks():
    m = Mesh("cityhall")
    walls(m, 8.4, 4.2, 3.0, frame=None, color="#f4f0e6")
    walls(m, 8.4, 4.2, 2.3, z=3.0, frame=None, plinth=False, color="#f4f0e6")
    for z in (3.0, 5.25):
        m.bx((8.7, 4.5, .18), (0, 0, z), "#fff6e6")
    roof(m, 9.3, 5.6, 2.5, 5.25, rows=7, trim="#fff6e6")
    walls(m, 3.0, 1.7, 5.9, center=(0, -2.1), frame=None, color="#f4f0e6")
    m.bx((3.3, 2.0, .18), (0, -2.1, 5.9), "#fff6e6")
    m.poly([(-1.65, 0), (1.65, 0), (0, 1.15)], 1.8, "#ececec", (0, -2.1, 6.0), glow="wall")
    for s in (-1, 1):
        m.raw([(s * 1.8, -3.15, 5.98), (0, -3.15, 7.28), (0, -1.0, 7.28), (s * 1.8, -1.0, 5.98)], grey(.7), "roof", (s, 0, 1))
    # the clock tower
    m.bx((2.2, 2.2, 3.4), (0, .1, 8.0), "#ececec", glow="wall")
    for z in (6.9, 9.7):
        m.bx((2.5, 2.5, .2), (0, .1, z), "#fff6e6")
    for a in (0, pi / 2, -pi / 2):
        t = Mesh("t")
        t.cyl(.8, .8, .1, (0, 0, 0), GOLD, rot=(pi / 2, 0, 0), seg=20)
        t.cyl(.68, .68, .14, (0, 0, 0), "#fffaf0", rot=(pi / 2, 0, 0), seg=20, glow=True)
        t.bx((.07, .05, .5), (0, -.17, .2), WOOD_D); t.bx((.38, .05, .07), (.14, -.17, 0), WOOD_D)
        for i in range(12):
            t.bx((.05, .05, .1), (.56 * sin(i * pi / 6), -.16, .56 * cos(i * pi / 6)), WOOD_D, rot=(0, i * pi / 6, 0))
        merge(m, t, Matrix.Translation((0, .1, 8.3)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Translation((0, -1.12, 0)))
    cone(m, 1.75, 3.6, 9.8, 9, (0, .1), flare=1.45, seg=14)
    m.poly([(0, 0), (.95, -.22), (0, -.44)], .03, "#f2637e", (.03, .1, 13.75))
    door(m, (0, -2.97, .26), 1.35, 2.2, "#7a55a5", steps=0)
    for i in range(3):
        m.bx((3.4 + i * .5, .42, .15), (0, -3.15 - i * .36, .31 - i * .11), STONE)
    for s in (-1, 1):
        m.cyl(.17, .14, 2.65, (s * 1.12, -3.12, .3), "#fffaf0", seg=10)
        m.bx((.46, .46, .14), (s * 1.12, -3.12, 2.98), "#fff6e6")
    m.bx((3.1, .6, .22), (0, -3.12, 3.16), "#fff6e6")
    win(m, (0, -2.97, 4.4), 1.0, 1.4, box=False)
    for s in (-1, 1):
        for x in (2.2, 3.4):
            win(m, (s * x, -2.13, 1.55), .7, 1.4); win(m, (s * x, -2.13, 4.15), .62, 1.1, round_=False, box=False, shutters=True)
        win(m, (s * 4.22, 0, 1.55), .7, 1.4, ang=s * pi / 2, box=False)
        m.poly([(-.24, 0), (.24, 0), (.24, -1.5), (0, -1.25), (-.24, -1.5)][::-1], .04, "#f0b83e", (s * 1.78, -2.35, 5.4), rot=(0, 0, 0))
    chimney(m, -3.2, .8, 6.6, 1.2); chimney(m, 3.2, .8, 6.6, 1.2)
    m.finish()

    m = Mesh("lighthouse")
    n = 7
    for i in range(n):
        r0, r1 = 1.35 - i * .085, 1.35 - (i + 1) * .085
        m.lathe([(r0, i * 1.0), (r1, (i + 1) * 1.0)], grey(.9) if i % 2 == 0 else lin("#fff8ec"), seg=16, glow="roof" if i % 2 == 0 else False, grad=.03)
    for j in range(14):
        a = 2 * pi * j / 14
        m.ball(.34, (1.45 * cos(a), 1.45 * sin(a), .14), jitter(lin(STONE), .16), sub=1, scale=(1, 1, .8))
    m.cyl(1.15, 1.15, .16, (0, 0, 7.0), "#fff6e6", seg=16)
    for j in range(12):
        a = 2 * pi * j / 12
        m.bx((.05, .05, .5), (1.05 * cos(a), 1.05 * sin(a), 7.4), IRON)
    m.lathe([(1.07, 7.62), (1.11, 7.62), (1.11, 7.68), (1.07, 7.68)], IRON, seg=16)
    m.cyl(.6, .6, 1.1, (0, 0, 7.1), GLOW, seg=10, glow=True)
    for j in range(5):
        a = 2 * pi * j / 5
        m.bx((.07, .07, 1.1), (.62 * cos(a), .62 * sin(a), 7.7), "#fff6e6")
    cone(m, .9, .95, 8.2, 3, seg=12)
    door(m, (0, -1.33, 0), .85, 1.5, "#4f8f9a", steps=2)
    for z in (2.7, 5.0):
        win(m, (0, -1.33 + z * .085 - .02, z), .42, .62, box=False)
    m.finish()

    m = Mesh("teahouse")  # two roofs with lifted corners, open to the garden
    m.bx((5.4, 4.4, .34), (0, 0, .17), WOOD_L)
    m.bx((2.0, .5, .16), (0, -2.4, .08), STONE)
    for x in (-2.4, -.85, .85, 2.4):
        for y in (-1.9, 1.9):
            m.cyl(.11, .1, 2.0, (x, y, .34), "#c65246", seg=8)
    m.bx((4.3, 2.7, 1.9), (0, .3, 1.3), "#ececec", glow="wall")
    for x in (-1.6, -.8, 0, .8, 1.6):
        m.bx((.07, .08, 1.8), (x, -1.07, 1.3), WOOD_D)
    for z in (.95, 1.5, 2.0):
        m.bx((4.2, .08, .06), (0, -1.07, z), WOOD_D)
    m.poly([(-.7, -.8), (.7, -.8), (.7, .85), (-.7, .85)], .1, GLOW, (0, -1.05, 1.25), glow=True)
    hip(m, 6.9, 5.8, 1.35, 2.3, 4)
    m.bx((3.0, 2.0, 1.0), (0, 0, 3.75), "#ececec", glow="wall")
    for x in (-1, -.33, .33, 1):
        m.bx((.62, .08, .6), (x, -1.0, 3.8), GLOW, glow=True)
        m.bx((.06, .1, .8), (x + .33, -1.02, 3.8), WOOD_D)
    hip(m, 4.7, 3.7, 1.35, 4.15, 4)
    m.tube([(-.75, 0, 5.55), (.75, 0, 5.55)], .1, grey(.6), seg=6, glow="roof")
    for s in (-1, 1):
        m.ball(.14, (s * .8, 0, 5.62), GOLD, sub=1)
        m.ball(.2, (s * 2.4, -2.35, 1.85), "#ff9a5c", scale=(1, 1, 1.15), sub=2, glow=True)
        m.bx((.12, .12, .05), (s * 2.4, -2.35, 2.1), WOOD_D)
    m.finish()

    m = Mesh("observatory")
    m.lathe([(2.1, 0), (2.0, 2.6), (2.12, 2.7), (2.12, 2.95), (1.9, 2.98)], "#ececec", seg=20, glow="wall", grad=.05)
    for i in range(2):
        for j in range(18):
            a = 2 * pi * (j + i * .5) / 18
            m.bx((.7, .24, .36), (2.08 * cos(a), 2.08 * sin(a), .18 + i * .36), jitter(lin(STONE), .14), rot=(0, 0, a + pi / 2))
    for r in range(6):
        t0, t1 = r / 6 * pi / 2, (r + 1) / 6 * pi / 2
        for j in range(20):
            a0, a1 = 2 * pi * j / 20, 2 * pi * (j + 1) / 20
            P = lambda a, t: Vector((2.0 * cos(t) * sin(a), -2.0 * cos(t) * cos(a), 2.95 + 1.9 * sin(t)))
            if j in (0, 19) and r < 5:
                continue
            m.raw([P(a0, t0), P(a1, t0), P(a1, t1), P(a0, t1)][: 4 if r < 5 else 3], grey(.82 * (1.06 if j % 2 else .94)), "roof", ((sin((a0 + a1) / 2)), -cos((a0 + a1) / 2), .5))
    m.ball(1.8, (0, 0, 2.95), "#40506e", sub=2, scale=(1, 1, .98))
    m.cyl(.3, .36, 2.3, (0, -.9, 3.4), "#fff6e6", rot=(.9, 0, 0), seg=12)
    m.cyl(.38, .38, .25, (0, -2.6, 4.75), GOLD, rot=(.9, 0, 0), seg=12)
    m.cyl(.3, .3, .06, (0, -2.79, 4.9), "#9fdcf2", rot=(.9, 0, 0), seg=12, glow=True)
    door(m, (0, -2.05, 0), .95, 1.65, "#4d5fa0", steps=2)
    for a in (-.75, .75):
        win(m, (2.05 * sin(a), -2.05 * cos(a), 1.6), .55, .85, ang=a, box=False)
    m.finish()

    m = Mesh("carousel")
    m.cyl(2.7, 2.6, .28, (0, 0, 0), "#fff0d0", seg=24)
    m.lathe([(2.72, .1), (2.76, .1), (2.76, .2), (2.72, .2)], GOLD, seg=24)
    m.cyl(.62, .55, 2.6, (0, 0, .28), "#fff6e6", seg=12)
    for j in range(12):
        a = 2 * pi * j / 12
        m.bx((.2, .05, 1.5), (.62 * cos(a), .62 * sin(a), 1.5), ["#ff9fbd", "#8fd0d8", GOLD][j % 3], rot=(0, 0, a + pi / 2))
    for j in range(8):
        a = 2 * pi * j / 8 + .2
        x, y = 1.9 * cos(a), 1.9 * sin(a)
        up = .22 * sin(j * 2.2)
        m.cyl(.035, .035, 2.6, (x, y, .28), GOLD, seg=6)
        c = ["#ffffff", "#ffd7e2", "#d6ecff", "#fff0c4"][j % 4]
        t = Mesh("t")
        t.ball(.3, (0, 0, 0), c, scale=(1.35, .7, .85), sub=2)
        t.ball(.19, (.42, 0, .3), c, scale=(1.1, .8, .95), sub=2)
        t.tube([(.25, 0, .05), (.4, 0, .28)], [.17, .12], c, seg=6)
        for s in (-1, 1):
            t.cyl(.05, .01, .16, (.4, s * .08, .44), c, seg=5)
            for q in (-.24, .24):
                t.cyl(.055, .06, .34, (q, s * .12, -.46), c, seg=5)
            t.ball(.025, (.55, s * .12, .34), "#35261f", sub=1)
        t.bx((.28, .46, .09), (-.02, 0, .23), ["#f2637e", "#5a9bb5", "#7a55a5", GOLD][j % 4])
        t.ball(.12, (-.45, 0, .1), "#ff9fbd" if j % 2 else GOLD, scale=(1.3, .6, .8), sub=1)
        merge(m, t, Matrix.Translation((x, y, 1.15 + up)) @ Matrix.Rotation(a + pi / 2, 4, 'Z'))
    seg = 16
    for j in range(seg):
        a0, a1 = 2 * pi * j / seg, 2 * pi * (j + 1) / seg
        kind, col = ("roof", grey(.88)) if j % 2 == 0 else (False, lin("#fff8ea"))
        P = lambda a, r, z: Vector((r * cos(a), r * sin(a), z))
        out = P((a0 + a1) / 2, 1, .8)
        for r0, z0, r1, z1 in ((3.0, 2.85, 1.5, 3.6), (1.5, 3.6, .12, 4.7)):
            m.raw([P(a0, r0, z0), P(a1, r0, z0), P(a1, r1, z1), P(a0, r1, z1)], col, kind, out)
        am = (a0 + a1) / 2
        m.raw([P(a0, 3.0, 2.85), P(a1, 3.0, 2.85), P(a1, 2.98, 2.62), P(am, 2.98, 2.48), P(a0, 2.98, 2.62)], col * .95, kind, out)
        m.ball(.06, P(a0, 3.0, 2.6), GLOW, sub=1, glow=True)
    m.ball(.16, (0, 0, 4.75), GOLD, sub=2)
    m.poly([(0, 0), (.6, -.16), (0, -.32)], .03, "#f2637e", (.02, 0, 5.3)); m.cyl(.025, .02, .55, (0, 0, 4.8), GOLD, seg=5)
    m.finish()

    m = Mesh("greenhouse")
    glasshouse(m, 4.6, 3.2, (0, 0), 2.1)
    door(m, (0, -1.62, 0), .95, 1.65, "#ffffff", glass=True)
    for x in (-1.5, 1.5):
        m.bx((1.5, .5, .32), (x, -1.95, .16), WOOD_L)
        for i in range(9):
            m.ball(.12, (x - .6 + i * .15, -1.95 + rnd.uniform(-.1, .1), .4), [LEAF, "#ff9fbd", LEAF_L, "#ffd04f"][i % 4], sub=1)
    m.finish()


def hip(m, w, d, h, z, rows):
    """A four-sided roof whose corners lift, with a ridge along X."""
    rx = max(0, (w - d) / 2 * .8)

    def pt(side, u, t, lift=0):
        # side 0 front, 1 right, 2 back, 3 left; u -1..1 along the eave, t 0..1 up
        q = (1 - t)
        ex, ey = w / 2 * q + rx * t, d / 2 * q
        up = .34 * abs(u) ** 3 * q ** 2
        zz = z + h * t ** 1.5 + up + lift
        return Vector({0: (u * ex, -ey, zz), 1: (ex, u * ey, zz), 2: (-u * ex, ey, zz), 3: (-ex, -u * ey, zz)}[side])
    for side in range(4):
        out = [(0, -1, 1), (1, 0, 1), (0, 1, 1), (-1, 0, 1)][side]
        n = 8 if side % 2 == 0 else 6
        for r in range(rows):
            t0, t1 = r / rows, (r + 1.1) / rows if r < rows - 1 else .999
            for i in range(n):
                u0, u1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
                k = .8 * rnd.uniform(.88, 1.06) * (.88 + .2 * t0)
                m.raw([pt(side, u0, t0, .05), pt(side, u1, t0, .05), pt(side, u1, t1, .02), pt(side, u0, t1, .02)], grey(k), "roof", out)
                m.raw([pt(side, u0, t0, .05), pt(side, u1, t0, .05), pt(side, u1, t0, -.05), pt(side, u0, t0, -.05)], grey(k * .6), "roof", (out[0], out[1], .1))
    for side in range(4):
        m.tube([pt(side, 1, t / 5, .06) for t in range(6)], [.09, .08, .075, .07, .07, .07], grey(.62), seg=5, glow="roof")


# ─────────────────────────────── bridges, banks and quays ───────────────────────────────
def build_crossings():
    m = Mesh("bridge")  # along X: 13 long, 3.4 wide, .95 high in the middle (map.ts knows these numbers)
    L, W, R = 13.0, 3.4, .95
    top = lambda x: .04 + R * (1 - (2 * x / L) ** 2)
    n = 26
    xs = [-L / 2 + L * i / n for i in range(n + 1)]
    under = lambda x: -2.1 if abs(x) > 4.1 else -2.1 + 2.55 * math.sqrt(max(0, 1 - (x / 4.1) ** 2))
    for a, b in zip(xs, xs[1:]):
        k = 5
        for j in range(k):
            y0, y1 = -W / 2 + W * j / k, -W / 2 + W * (j + 1) / k
            m.raw([(a, y0, top(a)), (b, y0, top(b)), (b, y1, top(b)), (a, y1, top(a))], jitter(lin("#e2cfae"), .12), False, (0, 0, 1))
        for s in (-1, 1):
            y = s * W / 2
            m.raw([(a, y, top(a)), (b, y, top(b)), (b, y, under(b)), (a, y, under(a))], lin("#c9bba4"), False, (0, s, 0))
            # the wall one leans on
            c = (a + b) / 2
            ang = -math.atan2(top(b) - top(a), b - a)
            m.bx((L / n * 1.02, .3, .52), (c, s * (W / 2 - .1), top(c) + .24), jitter(lin("#d3c5ae"), .1), rot=(0, ang, 0))
            if (round((a + L / 2) / (L / n))) % 2 == 0:
                m.bx((L / n * 2.05, .42, .11), (c + L / n / 2, s * (W / 2 - .1), top(c) + .54), "#f0e4cd", rot=(0, ang, 0))
    for s in (-1, 1):
        for i in range(19):
            a = pi * (i + .5) / 19
            x, z = 4.3 * cos(a), -2.1 + 2.7 * sin(a)
            m.bx((.6, .16, .42), (x, s * (W / 2 + .03), z), jitter(lin("#efe0c4"), .08), rot=(0, math.atan2(cos(a) / 4.3, sin(a) / 2.7), 0))
        for e in (-1, 1):
            m.box((.56, .56, 1.05), (e * (L / 2 - .1), s * (W / 2 - .1), .5), "#d9ccb6", bevel=.05, seg=1)
            m.ball(.2, (e * (L / 2 - .1), s * (W / 2 - .1), 1.22), GLOW, sub=2, glow=True)
    m.finish(ground=False, ao=.4)

    m = Mesh("redbridge")  # along X: 9 long, 2.2 wide, 1.2 high
    L, W, R = 9.0, 2.2, 1.2
    top = lambda x: .04 + R * (1 - (2 * x / L) ** 2)
    n = 24
    for i in range(n):
        x = -L / 2 + L * (i + .5) / n
        m.bx((L / n * .94, W, .1), (x, 0, top(x) - .05), jitter(lin("#d98a5c"), .08), rot=(0, math.atan(8 * R * x / L ** 2), 0))
    for s in (-1, 1):
        y = s * (W / 2 - .06)
        pts = [-L / 2 + L * i / 12 for i in range(13)]
        m.tube([(x, y, top(x) - .16) for x in pts], .11, "#b93f35", seg=6)
        m.tube([(x, y, top(x) + .78) for x in pts], .06, "#d6493c", seg=6)
        m.tube([(x, y, top(x) + .4) for x in pts], .04, "#d6493c", seg=5)
        for i in range(0, 13, 2):
            x = pts[i]
            m.bx((.13, .13, 1.0), (x, y, top(x) + .4), "#c9443a")
            m.ball(.1, (x, y, top(x) + .97), GOLD, sub=1)
        for x in (-2.4, 2.4):
            m.cyl(.1, .1, 2.6, (x, y * .9, -1.9), "#8f3a30", seg=7)
    m.finish(ground=False, ao=.4)

    m = Mesh("quay")  # 4 long, along X; its face looks to +Y (away), its top is level with the ground
    for i in range(4):
        for r in range(4):
            m.box((.98, .6, .5), (-1.5 + i + (.25 if r % 2 else -.0), .1 + rnd.uniform(-.03, .03), -.25 - r * .5), jitter(lin("#b9ae9f"), .12), bevel=.05, seg=1)
        m.box((.99, .95, .16), (-1.5 + i, 0, .04), jitter(lin("#ddd0ba"), .08), bevel=.04, seg=1)
    m.finish(ground=False, ao=.4)

    for k in range(2):
        m = Mesh(f"bank{k}")  # rounded earth under a lip of grass, looking to -Y
        for i, (x, r) in enumerate((((-.62, .48), (.05, .56), (.68, .46)), ((-.7, .5), (-.05, .44), (.6, .55)))[k]):
            m.ball(r, (x, .12 + rnd.uniform(-.06, .06), -.62), jitter(lin("#a87850"), .1), color2=lin("#c69a68"), scale=(1, .8, 1.35), sub=2, bump=.1, grad=.12)
        for i in range(5):
            m.ball(.32, (-.85 + i * .43, .08 + rnd.uniform(-.05, .05), -.02), jitter(lin("#93bd58"), .08), scale=(1.1, 1.05, .5), sub=2, grad=.1)
        m.finish(ground=False, ao=.3)


# ─────────────────────────────── trees and flowers ───────────────────────────────
def crown(m, balls, leaves=80, kind="roof", sub=3, dark=(.42, .42, .5), light=(1.0, .98, .84), size=1.0):
    lo, hi = min(p[2] - r for p, r in balls), max(p[2] + r for p, r in balls)
    D, L = Vector(dark), Vector(light)
    for p, r in balls:
        t0, t1 = (p[2] - r - lo) / (hi - lo), (p[2] + r - lo) / (hi - lo)
        m.ball(r, p, D.lerp(L, t0 * .9), color2=D.lerp(L, t1 * .95), sub=sub, bump=.2, freq=2.1, grad=.03, scale=(1, 1, .88), glow=kind)
    for _ in range(leaves):
        p, r = rnd.choice(balls)
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(.35, .8))).normalized()
        q = Vector(p) + Vector((d.x, d.y, d.z * .88)) * r * 1.02
        t = max(0, min(1, (q.z - lo) / (hi - lo)))
        s = rnd.uniform(.09, .16) * size
        rot = Vector((0, 0, 1)).rotation_difference((d + Vector((rnd.gauss(0, .4), rnd.gauss(0, .4), -.3))).normalized()).to_matrix()
        v = [q + rot @ Vector(o) for o in ((0, 0, -s * .5), (s * .6, s * .1, s * .3), (0, 0, s * 1.3), (-s * .6, s * .1, s * .3), (0, -s * .25, s * .35))]
        col = D.lerp(L, .25 + .8 * t) * rnd.uniform(.86, 1.16)
        for tri in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)):
            m.raw([v[k] for k in tri], col, kind, d)


def build_green():
    m = Mesh("citytree")  # its crown takes any colour: green, amber, red
    m.tube([(0, 0, -.1), (.04, 0, .6), (.12, .03, 1.3), (.02, 0, 2.2)], [.3, .2, .17, .12], WOOD_D, seg=8, smooth=2)
    for a in (.6, 2.7, 4.6):
        m.tube([(.05, 0, 1.3), (.5 * cos(a), .5 * sin(a), 1.95)], [.1, .06], WOOD_D, seg=5)
    crown(m, [((0, 0, 3.05), 1.05), ((.82, -.1, 2.6), .76), ((-.78, .12, 2.65), .8), ((.1, -.7, 2.5), .74), ((.05, .66, 2.75), .76)], 110)
    m.finish()

    m = Mesh("blossom")  # a wide, flat crown on dark twisted branches
    m.tube([(0, 0, -.1), (-.12, 0, .5), (.1, .05, 1.1), (.0, 0, 1.6)], [.3, .21, .18, .14], "#6d4a42", seg=8, smooth=2)
    for a, l, z in ((.2, 1.25, 2.2), (1.7, .9, 2.4), (3.0, 1.35, 2.15), (4.4, 1.0, 2.25), (5.3, .8, 2.7)):
        m.tube([(0, 0, 1.45), (l * .5 * cos(a), l * .5 * sin(a), 1.85), (l * cos(a), l * sin(a), z)], [.12, .08, .05], "#6d4a42", seg=5)
    crown(m, [((0, .1, 2.85), .85), ((1.15, -.1, 2.45), .72), ((-1.2, .1, 2.4), .76), ((.3, -.85, 2.35), .68), ((-.45, -.6, 2.7), .62), ((.35, .85, 2.5), .7)], 150,
          dark=(.62, .5, .6), light=(1.05, 1.0, 1.0), size=1.1)
    for _ in range(26):  # petals on the grass
        a, r = rnd.uniform(0, 6.3), rnd.uniform(.4, 1.7)
        p = Vector((r * cos(a), r * sin(a), .035))
        s = rnd.uniform(.05, .08)
        m.raw([p + Vector((s, 0, 0)), p + Vector((0, s * .8, 0)), p - Vector((s, 0, 0)), p - Vector((0, s * .8, 0))], Vector((1, .97, .97)), "roof", (0, 0, 1))
    m.finish(ao=.4)

    m = Mesh("poplar")
    m.cyl(.13, .1, .7, (0, 0, -.05), WOOD_D, seg=7)
    crown(m, [((0, 0, 1.0), .48), ((.02, 0, 1.42), .57), ((-.02, .02, 1.95), .58), ((.02, 0, 2.48), .52), ((0, 0, 2.95), .43), ((0, 0, 3.38), .32), ((0, 0, 3.74), .2)], 80)
    m.finish()

    m = Mesh("maplepile")  # leaves on the ground
    for _ in range(46):
        a, r = rnd.uniform(0, 6.3), 1.1 * math.sqrt(rnd.random())
        p, s, q = Vector((r * cos(a), r * sin(a), .03 + rnd.uniform(0, .05))), rnd.uniform(.07, .12), rnd.uniform(0, 3)
        m.raw([p + Vector((s * cos(q + k * pi / 2), s * sin(q + k * pi / 2) * (1 if k % 2 else .7), rnd.uniform(0, .03))) for k in range(4)], grey(rnd.uniform(.7, 1.05)), "roof", (0, 0, 1))
    m.finish(ao=0)


# ─────────────────────────────── things in the street ───────────────────────────────
def build_street():
    m = Mesh("picket")  # a white fence, 2 long, along X
    for i in range(7):
        m.poly([(-.08, 0), (.08, 0), (.08, .66), (0, .78), (-.08, .66)], .05, "#fffaf0", (-.86 + i * .287, 0, .04), grad=.05)
    for z in (.26, .56):
        m.bx((2.0, .05, .08), (0, .05, z), "#f3ecdc")
    m.finish()

    m = Mesh("lot")  # a plot that waits for a house, 4.6 by 3.8
    m.poly([(-2.2, -1.8), (2.2, -1.8), (2.2, 1.8), (-2.2, 1.8)], .06, "#c79c68", (0, 0, .0), rot=(-pi / 2, 0, 0))
    for _ in range(26):
        pebble(m, rnd.uniform(.06, .14), rnd.uniform(.05, .1), .05, "#b58958", "#dcb988", (rnd.uniform(-2, 2), rnd.uniform(-1.6, 1.6), .03), n=6, rot=rnd.uniform(0, 3))
    C = [(-2.25, -1.85), (2.25, -1.85), (2.25, 1.85), (-2.25, 1.85)]
    for i, (x, y) in enumerate(C):
        m.cyl(.06, .05, .62, (x, y, 0), WOOD_L, seg=6); m.ball(.075, (x, y, .64), "#f2637e", sub=1)
        x1, y1 = C[(i + 1) % 4]
        for a, b in ((0, .5), (.5, 1)):
            q = lambda t: (x + (x1 - x) * t, y + (y1 - y) * t, .52 - .5 * t * (1 - t))
            m.tube([q(a), q((a + b) / 2), q(b)], .018, "#fff1cc", seg=4)
            fx, fy, fz = q((a + b) / 2)
            m.poly([(-.1, 0), (.1, 0), (0, -.18)], .02, ["#f0b83e", "#6bb0ae"][i % 2], (fx, fy, fz), rot=(0, 0, math.atan2(y1 - y, x1 - x)))
    m.bx((.1, .1, 1.25), (0, -1.45, .62), WOOD)
    m.box((1.25, .08, .72), (0, -1.52, 1.2), "#fff6e6", bevel=.03, seg=1)
    m.poly([(-.24, -.2), (.24, -.2), (.24, .02), (.32, .02), (0, .28), (-.32, .02), (-.24, .02)], .05, "#d9574a", (0, -1.57, 1.2))
    m.poly([(-.07, -.2), (.07, -.2), (.07, -.02), (-.07, -.02)], .06, "#fff6e6", (0, -1.58, 1.2))
    m.finish()

    m = Mesh("scaffold")  # a house on its way up
    m.poly([(-2.2, -1.8), (2.2, -1.8), (2.2, 1.8), (-2.2, 1.8)], .06, "#c79c68", rot=(-pi / 2, 0, 0))
    m.bx((3.6, 2.8, 1.25), (0, .1, .62), "#ececec", glow="wall")
    for x in (-1.75, 0, 1.75):
        for y in (-1.3, 1.5):
            m.bx((.14, .14, 2.5), (x, y, 1.25), WOOD_L)
    for y in (-1.3, 1.5):
        m.bx((3.9, .14, .14), (0, y, 2.45), WOOD_L)
    for x in (-1.75, 0, 1.75):
        m.tube([(x, -1.4, 2.45), (x, .1, 3.5), (x, 1.6, 2.45)], .065, WOOD_L, seg=5)
    m.tube([(-1.9, .1, 3.5), (1.9, .1, 3.5)], .07, WOOD_L, seg=5)
    for x in (-2.0, -.65, .7, 2.0):
        m.cyl(.045, .045, 2.9, (x, -2.0, 0), WOOD, seg=5)
    m.bx((4.3, .6, .07), (0, -1.85, 1.45), WOOD_L); m.bx((4.2, .06, .06), (0, -2.0, 2.1), WOOD)
    m.raw([(-1.95, -2.05, 2.6), (-.7, -2.05, 2.6), (-.75, -2.12, 1.6), (-1.9, -2.12, 1.6)], grey(.9), "roof", (0, -1, 0))
    for i in range(10):
        m.bx((.3, .17, .13), (1.3 + (i % 3) * .32, -2.45 + rnd.uniform(-.03, .03), .07 + (i // 3) * .135), jitter(lin("#c9725a"), .12), rot=(0, 0, rnd.uniform(-.08, .08)))
    m.bx((.6, .4, .35), (-1.4, -2.45, .18), "#8fb7c9"); m.ball(.26, (-1.4, -2.45, .36), "#e8dcc4", scale=(1, .7, .4), sub=1)
    m.finish()

def rear_door(m, x, y):
    """A plain door with a small pane, a lamp beside it and a step."""
    door(m, (x, y, 0), .72, 1.34, "#c98a4e", ang=pi)
    m.bx((.34, .06, .3), (x, y + .12, 1.0), GLOW, glow=True)
    m.bx((.05, .16, .05), (x + .56, y + .1, 1.5), WOOD_D); m.ball(.085, (x + .56, y + .17, 1.38), GLOW, sub=1, glow=True)


def barrel(m, x, y):
    """Rain from the roof, for the flowers."""
    m.lathe([(.2, 0), (.27, .16), (.29, .34), (.26, .52), (.22, .62)], WOOD_L, loc=(x, y, 0), seg=10)
    for z, r in ((.13, .27), (.5, .275)):
        m.cyl(r, r, .05, (x, y, z), IRON, seg=10)
    m.cyl(.2, .2, .03, (x, y, .57), "#7cc4d8", seg=10)


def logs(m, x, y, n=5):
    """Wood for the winter, stacked against the wall."""
    for row in range(3):
        for i in range(n - row):
            m.cyl(.1, .1, .42, (x + (i - (n - row - 1) / 2) * .205, y + .21, .1 + row * .175), jitter(lin("#c79c68"), .16), rot=(pi / 2, 0, 0), seg=7)


def build_backs():
    """What a house shows when it looks away from us. They stand where their house stands, and are turned with it."""
    m = Mesh("cottage_back")
    for x in (-1.12, 1.12):
        win(m, (x, 1.57, 1.12), .62, .82, ang=pi, shutters=True)
    rear_door(m, 0, 1.58)
    ivy(m, (-1.9, 1.62, .2), (-1.82, 1.66, 1.75), n=18)
    barrel(m, 1.72, 1.86)
    m.finish()

    m = Mesh("cottage2_back")
    win(m, (-1.25, 1.72, 1.15), .7, .85, ang=pi, shutters=True)
    win(m, (-1.25, 1.77, 2.95), .46, .6, ang=pi, box=False)
    rear_door(m, .2, 1.62)
    win(m, (1.42, 1.62, 1.12), .66, .8, ang=pi, shutters=True)
    ivy(m, (-2.24, 1.74, .2), (-2.16, 1.8, 1.9), n=18)
    logs(m, 1.42, 1.62)
    m.finish()


def run():
    global scene
    import logging
    logging.getLogger('io_scene_gltf2').setLevel(logging.ERROR)
    scene = bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
    HELP["scene"] = scene
    for o in list(scene.collection.all_objects):
        d = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if isinstance(d, bpy.types.Mesh) and d.users == 0:
            bpy.data.meshes.remove(d)
    if not bpy.app.background and bpy.context.window:
        bpy.context.window.scene = scene
    build_homes(); build_shops(); build_landmarks(); build_crossings(); build_green(); build_street(); build_things(); build_rides(); build_garden(); build_backs(); build_nook()
    scene.view_layers[0].update()
    kw = dict(filepath=OUT, export_format='GLB', use_active_scene=True, export_yup=True, export_apply=False,
              export_texcoords=False, export_animations=False, export_skins=False, export_morph=False,
              export_vertex_color='ACTIVE', export_extras=True, export_all_vertex_colors=False)
    if bpy.app.background:
        with bpy.context.temp_override(scene=scene, view_layer=scene.view_layers[0]):
            bpy.ops.export_scene.gltf(**kw)
    else:
        bpy.ops.export_scene.gltf(**kw)
    tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in scene.objects if o.type == 'MESH'}
    x = y = row = 0
    for o in sorted(scene.objects, key=lambda o: -o.dimensions.z):
        w = max(1.6, o.dimensions.x + .8)
        if x + w > 44:
            x = 0; y -= row + 1.5; row = 0
        o.location = (x + w / 2, y, 0)
        x += w
        row = max(row, o.dimensions.y, 1.4)
    return {"objects": len(tris), "total": sum(tris.values()), "tris": tris, "bytes": os.path.getsize(OUT)}


if globals().get("LPT_RUN", True):  # build_shop.py borrows the helpers above without rebuilding the city
    result = run()
