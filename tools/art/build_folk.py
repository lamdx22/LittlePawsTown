# The second cast of Little Paws Town: twelve animals, each with a face, a build and clothes of their own.
# Builds them into tools/art/folk.raw.glb; `npm run art:pack-folk` compresses that to src/assets/folk.glb.
#
# The first cast stays where it was (build_town.py, town.glb). This script only borrows that file's modelling helpers
# and works in its own scene, "LittlePawsFolk".
#
# Every animal is a set of loose parts the game moves: body, head, eyes, tail, arms and legs. They face -Y.

import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix, noise

ROOT = globals().get("LPT_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
HELP = {"__name__": "lpt_helpers", "__file__": os.path.join(ROOT, "tools", "art", "build_town.py"), "LPT_ROOT": ROOT, "LPT_RUN": False}
exec(compile(open(HELP["__file__"], encoding="utf8").read(), "build_town.py", "exec"), HELP)
Base, lin, T, merge, fl = (HELP[k] for k in ("Mesh", "lin", "T", "merge", "fl"))
OUT = os.path.join(ROOT, "tools", "art", "folk.raw.glb")
SCENE = "LittlePawsFolk"
rnd = random.Random(21)
pi, sin, cos = math.pi, math.sin, math.cos


def ss(a, b, v):
    t = max(0, min(1, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


class Mesh(Base):
    """`tint(p)` paints a part by where each point sits on it (before it is placed)."""

    def add(self, bm, mat, color, tint=None, **k):
        if not tint:
            return super().add(bm, mat, color, **k)
        bm.verts.ensure_lookup_table()
        cols = [tint(v.co) for v in bm.verts]
        start = len(self.c)
        grad = k.get("grad", .1)
        super().add(bm, mat, "#ffffff", **{**k, "grad": 0})
        base = len(self.v) - len(cols)
        zs = [p.z for p in self.v[base:]]
        lo, span = min(zs), max(max(zs) - min(zs), 1e-5)
        for i in range(start, len(self.c)):
            self.c[i] = [cols[j - base] * (1 - grad + 2 * grad * (self.v[j].z - lo) / span) for j in self.f[i]]
        return self


# ─────────────────────────────── the body ───────────────────────────────
PROF = [(-.07, .03), (-.06, .15), (-.02, .2), (.05, .235), (.14, .24), (.24, .215), (.32, .18), (.4, .145), (.46, .11)]


def br(z, fat):
    for (z0, r0), (z1, r1) in zip(PROF, PROF[1:]):
        if z <= z1:
            t = max(0, (z - z0) / (z1 - z0))
            return (r0 + (r1 - r0) * t) * (1 + (fat - 1) * (1 - ss(.2, .45, z) * .6))
    return PROF[-1][1]


class Body(Mesh):
    fat = 1.0

    def at(self, az, z, out=0.0):
        r = br(z, self.fat) + out
        return Vector((sin(az) * r, -cos(az) * r, z))

    def shell(self, z0, z1, color, out=.0, n=5, flare=0.0, lip=.008, **k):
        """Cloth that follows the body from z0 up to z1; `flare` opens the lower edge like a skirt."""
        pts = []
        for i in range(n + 1):
            t = i / n
            z = z0 + (z1 - z0) * t
            pts.append((br(max(z, .0), self.fat) + out + flare * (1 - t) ** 1.4, z))
        pts = [(pts[0][0] - .035, z0 + .004), (pts[0][0] - lip, z0 - lip)] + pts + [(pts[-1][0] - lip, z1 + lip), (pts[-1][0] - .04, z1)]
        return self.lathe(pts, color, seg=22, **{"grad": .1, **k})

    def strap(self, pts, r, color, out=.018):
        """A band laid on the body through (azimuth, height) points."""
        return self.tube([self.at(a, z, out) for a, z in pts], r, color, seg=6, smooth=3, grad=.05)

    def button(self, az, z, color="#f7e3a8", r=.022, out=.012):
        p = self.at(az, z, out)
        return self.ball(r, p, color, scale=(1, .5, 1), rot=(0, 0, az), sub=2)

    def patch(self, az, z, w, h, color, out=.02):
        """A flat bit of cloth: a pocket, a badge, a bib."""
        return self.box((w, .022, h), self.at(az, z, out), color, rot=(.12, 0, az), bevel=.011)


def bow(m, p, color, s=1.0, knot=None, rot=0.0):
    p = Vector(p)
    for k in (-1, 1):
        m.ball(.062 * s, p + Vector((k * .058 * s, 0, .004)), color, scale=(1.15, .5, .8), rot=(0, k * .35, rot), sub=2)
    m.ball(.03 * s, p + Vector((0, -.018 * s, 0)), knot or color, sub=2)


# Each outfit dresses the torso. `c` holds the animal's cloth colours: a (main), b (second), t (trim).
def wear_overalls(m, c):
    m.shell(-.06, .46, c["b"])
    for z in (.27, .33, .39):
        m.shell(z, z + .02, c["t"], .004, n=1)
    m.shell(-.07, .17, c["a"], .014, n=6)
    m.ball(.17, (0, -.085 * m.fat, .2), c["a"], scale=(.86, .9, .82), sub=3)
    for s in (-1, 1):
        m.strap([(s * .42, .27), (s * .62, .36), (s * .95, .425), (s * 1.9, .41), (s * 2.7, .3), (s * 2.95, .18)], .023, c["a"])
        m.button(s * .42, .275, "#ffd66b", .027, .03)
    m.patch(0, .2, .13, .09, c["pocket"], .035)
    m.box((.13, .03, .018), m.at(0, .245, .037), "#ffffff", bevel=.006, rot=(.1, 0, 0))
    carrot_top = m.at(0, .27, .035)
    for k in (-1, 0, 1):
        m.ball(.02, carrot_top + Vector((k * .02, 0, .012)), "#86b444", scale=(.6, .5, 1.7), rot=(0, k * .5, 0), sub=1)


def wear_dress(m, c):
    m.shell(.12, .46, c["a"])
    m.shell(-.13, .16, c["a"], .006, n=7, flare=.13)
    n = 16
    for i in range(n):      # scalloped petticoat
        a = 2 * pi * i / n
        r = br(0, m.fat) + .125
        m.ball(.052, (r * sin(a), -r * cos(a), -.135), c["t"], scale=(1, .5, .7), rot=(0, 0, a), sub=1)
    for i in range(11):     # printed flowers
        a, z = i * 2.4, .1 - (i % 3) * .075
        r = br(max(z, 0), m.fat) + .014 + .13 * ((.16 - z) / .29) ** 1.4
        m.ball(.02, (r * sin(a), -r * cos(a), z), c["t"], scale=(1, .5, 1), rot=(0, 0, a), sub=1)
    m.shell(.135, .185, c["b"], .014, n=2)
    bow(m, m.at(pi, .16, .04), c["b"], 1.5)
    for s in (-1, 1):       # Peter Pan collar
        m.ball(.085, m.at(s * .42, .425, .012), c["t"], scale=(1.1, .5, .62), rot=(.5, 0, s * .42), sub=2)
    m.button(0, .37, c["b"], .02)
    m.button(0, .3, c["b"], .02)


def wear_carpenter(m, c):
    m.shell(-.06, .46, c["a"])
    for a in [i * pi / 5 for i in range(10)]:       # checked shirt
        m.tube([m.at(a, z, .003) for z in (.08, .17, .26, .35, .42)], .008, c["check"], seg=4, grad=0)
    for z in (.12, .22, .32):
        m.shell(z, z + .014, c["check"], .003, n=1)
    m.shell(-.07, .07, c["b"], .012, n=4)
    m.shell(.045, .095, "#7a4a2c", .024, n=2)
    m.box((.075, .03, .06), m.at(0, .07, .034), "#f0c04a", bevel=.012)
    m.box((.1, .06, .12), m.at(1.15, .02, .045), "#94603a", rot=(0, 0, 1.15), bevel=.02)
    m.tube([m.at(1.15, .0, .05), m.at(1.15, .15, .055)], .014, "#d9a566", seg=6)
    m.box((.095, .036, .036), m.at(1.15, .165, .055), "#9aa3b5", rot=(0, 0, 1.15), bevel=.01)
    m.tube([(.15 * cos(a), .15 * sin(a), .43 + .012 * sin(a * 2)) for a in [2 * pi * i / 14 for i in range(15)]], .05, c["t"], seg=8)
    m.ball(.05, m.at(-.45, .38, .05), c["t"], sub=2)
    m.box((.085, .03, .17), m.at(-.5, .28, .045), c["t"], rot=(.12, .12, -.5), bevel=.014)
    m.box((.088, .032, .02), m.at(-.5, .225, .052), c["b"], rot=(.12, .12, -.5), bevel=.006)


def wear_keeper(m, c):
    m.shell(-.06, .46, c["b"])
    m.shell(-.07, .1, c["a"], .012, n=5)
    for s in (-1, 1):
        m.strap([(s * .55, .08), (s * .5, .22), (s * .62, .36), (s * 1.1, .425), (s * 2.0, .4), (s * 2.7, .25), (s * 2.8, .08)], .021, c["a"])
        m.button(s * .55, .1, "#ffd66b", .024, .03)
    m.ball(.2, (0, -.088 * m.fat, .06), c["t"], scale=(.95 * m.fat, .95, .88), sub=3)
    m.patch(0, .06, .17, .075, c["b"], .045)
    m.shell(.115, .145, c["t"], .02, n=1)
    bow(m, m.at(0, .405, .03), c["tie"], 1.15)


def wear_baker(m, c):
    m.shell(-.06, .46, c["a"])
    for s in (-1, 1):
        for z in (.2, .27, .34):
            m.button(s * .3, z, "#ffffff", .018)
    m.ball(.215, (0, -.095 * m.fat, .04), c["t"], scale=(1.0 * m.fat, .93, .95), sub=3)
    for i in range(9):
        a = (i / 8 - .5) * 1.9
        m.ball(.034, (sin(a) * .225 * m.fat, -.1 * m.fat - cos(a) * .2, -.1 + abs(a) * .045), c["t"], sub=1)
    m.ball(.05, m.at(0, .08, .06), c["b"], scale=(1, .4, .9), sub=2)      # a heart-ish cherry
    m.ball(.03, m.at(.13, .115, .058), "#86b444", scale=(1.4, .4, .6), sub=1)
    bow(m, m.at(pi, .12, .045), c["t"], 1.7)
    m.tube([(.14 * cos(a), .14 * sin(a), .425) for a in [2 * pi * i / 12 for i in range(13)]], .04, c["b"], seg=7)
    m.ball(.045, m.at(0, .39, .05), c["b"], scale=(1, .6, 1.2), sub=2)


def wear_waistcoat(m, c):
    m.shell(-.06, .46, "#fff6e6")
    m.shell(-.07, .06, c["b"], .01, n=4)
    m.shell(.02, .4, c["a"], .014, n=6)
    m.ball(.1, m.at(0, .36, -.062), "#fff6e6", scale=(.75, 1, 1.25), sub=3)
    for z in (.08, .15, .22):
        m.button(0, z, "#ffd66b", .019, .024)
    m.tube([m.at(.1, .15, .03), m.at(.35, .09, .035), m.at(.62, .13, .03)], .008, "#ffd66b", seg=5, smooth=3)
    m.ball(.038, m.at(.64, .1, .035), "#ffd66b", scale=(1, .45, 1), rot=(0, 0, .64), sub=2)
    m.ball(.026, m.at(.64, .1, .05), "#ffffff", scale=(1, .4, 1), rot=(0, 0, .64), sub=1)
    bow(m, m.at(0, .42, .025), c["t"], .95)


def wear_sailor(m, c):
    m.shell(-.06, .46, "#fffaf0")
    for z in (.1, .165, .23, .295):
        m.shell(z, z + .03, c["a"], .004, n=1)
    m.shell(-.07, .06, c["b"], .012, n=4)
    m.box((.3, .05, .2), m.at(pi, .33, .02), c["a"], rot=(-.2, 0, 0), bevel=.02)       # the square collar at the back
    for s in (-1, 1):
        m.tube([m.at(s * 2.4, .43, .02), m.at(s * 1.3, .44, .025), m.at(s * .5, .38, .02), m.at(s * .1, .3, .02)], [.045, .04, .036, .022], c["a"], seg=7, smooth=3)
    m.ball(.036, m.at(0, .3, .03), c["t"], sub=2)
    for s in (-1, 1):
        m.ball(.05, m.at(s * .16, .245, .025), c["t"], scale=(.6, .4, 1.3), rot=(0, -s * .3, 0), sub=2)


def wear_wool(m, c):
    for i in range(46):     # a fleece of curls
        t = (i + .5) / 46
        z = -.02 + .34 * t
        a = i * 2.4
        m.ball(.074 + .014 * rnd.random(), m.at(a, z, -.012), c["wool"], sub=2, bump=.1, grad=.12)
    m.shell(.25, .46, c["a"], .035, n=4, flare=.05)
    for i in range(18):     # fringe of the shawl
        a = 2 * pi * i / 18
        m.tube([m.at(a, .25, .075), m.at(a, .19, .085)], .012, c["t"], seg=4)
    m.shell(.32, .345, c["t"], .053, n=1)
    m.ball(.035, m.at(0, .37, .06), c["b"], scale=(1, .5, 1), sub=2)
    fl(m, m.at(0, .37, .075), "#ffffff", .03)


def wear_raincoat(m, c):
    m.shell(-.12, .46, c["a"], .008, n=8, flare=.075)
    m.tube([m.at(0, z, .012 + (.06 if z < 0 else .02 * (1 - z))) for z in (-.1, 0, .1, .2, .3, .41)], .014, c["b"], seg=5)
    for z in (.02, .14, .26):
        m.button(.2, z, c["t"], .026, .03)
        m.tube([m.at(-.1, z, .03), m.at(.2, z, .034)], .009, c["b"], seg=5)
    for s in (-1, 1):
        m.patch(s * .85, .05, .11, .05, c["b"], .04)
    m.ball(.19, (0, .115, .4), c["a"], scale=(1.05, .72, .62), sub=3)      # hood, hanging down the back
    m.ball(.14, (0, .1, .46), c["b"], scale=(1.0, .7, .45), sub=2)


def wear_postman(m, c):
    m.shell(-.06, .46, c["a"])
    m.shell(-.07, .045, c["b"], .008, n=4)
    m.shell(.035, .075, "#3a2f3a", .014, n=1)
    for z in (.13, .21, .29):
        for s in (-1, 1):
            m.button(s * .22, z, "#ffd66b", .018)
    m.strap([(-2.6, .42), (-1.0, .425), (-.4, .33), (.3, .2), (1.0, .06)], .021, "#94603a", .02)
    m.box((.23, .1, .18), m.at(1.35, .0, .075), "#a56a3c", rot=(0, 0, 1.35), bevel=.025)
    m.box((.235, .03, .1), m.at(1.35, .045, .13), "#c08550", rot=(.08, 0, 1.35), bevel=.012)
    m.box((.13, .012, .09), m.at(1.35, .12, .08), "#fff6e6", rot=(0, .2, 1.35), bevel=.004)
    m.tube([(.135 * cos(a), .135 * sin(a), .425) for a in [2 * pi * i / 12 for i in range(13)]], .032, c["t"], seg=7)


def wear_smock(m, c):
    m.shell(-.09, .46, c["a"], .006, n=7, flare=.06)
    for i, col in enumerate(("#e8566e", "#f6c445", "#5a9bb5", "#86b444", "#8d5bb0", "#ff9a5a", "#5a9bb5")):     # paint
        a, z = (-.6, .5, .12, -.25, .85, .3, -.95)[i], (.12, .16, .02, -.03, .03, .26, .02)[i]
        m.ball(.036 - i * .002, m.at(a, z, .008 + .06 * (1 - (z + .09) / .55) ** 1.4), col, scale=(1.1, .35, .9), rot=(0, 0, a), sub=2)
    m.tube([(.14 * cos(a), .14 * sin(a), .425) for a in [2 * pi * i / 12 for i in range(13)]], .042, c["t"], seg=8)
    m.box((.075, .03, .13), m.at(.3, .33, .05), c["t"], rot=(.15, -.15, .3), bevel=.013)


# ─────────────────────────────── the face ───────────────────────────────
class Head:
    """An ellipsoid with cheeks. `on` finds points on its skin, so features sit right on any head shape."""

    def __init__(self, m, w, d, h, cheek, up=.29):
        self.m, self.w, self.d, self.h, self.k, self.up = m, w, d, h, cheek, up

    def puff(self, z):
        return math.exp(-((z + .35) / .4) ** 2)

    def skin(self, color, tint=None):
        self.m.ball(1, (0, 0, self.up), color, scale=(self.w, self.d, self.h), sub=4, grad=.07, tint=tint,
                    shape=lambda p: Vector((p.x * (1 + self.k * self.puff(p.z)), p.y * (1 + self.k * .35 * self.puff(p.z)), p.z)))

    def on(self, az, el, out=0.0):
        x, y, z = sin(az) * cos(el), -cos(az) * cos(el), sin(el)
        p = Vector((x * (1 + self.k * self.puff(z)) * self.w, y * (1 + self.k * .35 * self.puff(z)) * self.d, z * self.h))
        n = Vector((x / self.w, y / self.d, z / self.h)).normalized()
        return p + n * out + Vector((0, 0, self.up))


DARK = "#2b1d26"


def eye(m, p, az, iris, r=.08, side=1, lash=False, lid=None, tall=1.18):
    """A glossy eye: dark rim, coloured iris that is brighter below, pupil, two lights."""
    e = Mesh("e")
    e.ball(r, (0, 0, 0), DARK, scale=(.86, .42, tall), sub=3, grad=0)
    e.ball(r * .8, (0, -r * .16, -r * .1), iris, scale=(.84, .36, 1.1), sub=2, grad=.55)
    e.ball(r * .47, (0, -r * .31, 0), DARK, scale=(.86, .34, 1.15), sub=2, grad=0)
    e.ball(r * .33, (-r * .27, -r * .42, r * .46), "#ffffff", scale=(1, .5, 1.1), sub=2, grad=0)
    e.ball(r * .16, (r * .27, -r * .42, -r * .42), "#ffffff", scale=(1, .5, 1), sub=1, grad=0)
    # the lash line: thick in the middle, a flick at the outer corner
    pts = [Vector((cos(a) * r * .92, -r * .16, sin(a) * r * tall * 1.02)) for a in [pi * (.12 + .76 * i / 6) for i in range(7)]]
    rad = [.006, .012, .014, .015, .014, .012, .006]
    if side < 0:
        pts, rad = pts[::-1], rad[::-1]
    e.tube(pts, [q * r / .08 for q in rad], DARK, seg=5, grad=0)
    if lash:
        for k, up in ((.9, .5), (.99, .2)):
            q = Vector((side * r * k, -r * .1, r * tall * up))
            e.tube([q, q + Vector((side * r * .42, 0, r * .26))], [.011 * r / .08, .002], DARK, seg=4, grad=0)
    if lid:
        e.ball(r * 1.08, (0, r * .02, r * .5), lid, scale=(.95, .52, .74), sub=2, grad=0)
    merge(m, e, T(p, (0, 0, az)))


def smile(m, h, el, out, w=.07, open_=False, color=DARK):
    p = h.on(0, el, out)
    if open_:
        m.ball(w * .62, p + Vector((0, .012, -.018)), "#8c2f3c", scale=(1, .42, .8), sub=2, grad=0)
        m.ball(w * .4, p + Vector((0, -.004, -.036)), "#ef8a92", scale=(1, .42, .5), sub=2, grad=0)
    for s in (-1, 1):
        m.tube([p + Vector((0, -.006, .02)), p + Vector((s * w * .45, -.003, -.008)), p + Vector((s * w, .012, .012))], [.009, .009, .006], color, seg=5, smooth=3, grad=0)


def tuft(m, p, color, n=3, s=.075, lean=0.0):
    p = Vector(p)
    for i in range(n):
        k = i - (n - 1) / 2
        m.ball(s, p + Vector((k * s * .55 + lean * s, -.01, s * (.55 - abs(k) * .25))), color, scale=(.5, .45, 1.35), rot=(-.25, k * .55 + lean, 0), sub=2)


def whiskers(m, h, color="#fff7ea"):
    for s in (-1, 1):
        for k in (-.06, .07):
            a = h.on(s * .8, -.3 + k)
            m.tube([a, a + Vector((s * .17, -.02, k * .9))], [.0055, .002], color, seg=4, grad=0)


def ear_cone(m, h, s, color, inner, size=(.15, .3), at=(.62, .72), tilt=.32, tip=None):
    p = h.on(s * at[0] * 1.5, at[1], -.05)
    m.cyl(size[0], .014, size[1], p, color, rot=(0, s * tilt, 0), seg=14, scale=(1, .55, 1), bevel=.0)
    m.cyl(size[0] * .68, .01, size[1] * .78, p + Vector((0, -size[0] * .27, .015)), inner, rot=(0, s * tilt, 0), seg=12, scale=(1, .5, 1))
    if tip:
        q = p + Vector((sin(s * tilt) * size[1] * .8, 0, cos(tilt) * size[1] * .8))
        m.ball(size[0] * .36, q, tip, scale=(.95, .7, 1.8), rot=(0, s * tilt, 0), sub=2)


# ─────────────────────────────── putting one together ───────────────────────────────
def limb(name, root, part, m, loc):
    m.name = f"n_{name}_{part}"
    ob = m.finish(root, loc, ground=False, ao=.2)
    return ob


def animal(name, c, wear, face, fat=1.0, leg=.0, shoulder=.15, sleeve=None, cuff=None, hand=None, pants=None, boot=None, foot=None, tail=None,
           bare=False, short=False, wing=None, web=None):
    """`leg` lengthens the legs; `face(m, eyes)` models the head and returns where its eyes are centred."""
    HELP["scene"] = scene
    root = HELP["empty"]("n_" + name)
    hip, neck = .3 + leg, .74 + leg

    m = Body(f"n_{name}_body")
    m.fat = fat
    m.lathe([(br(z, fat) - .006, z) for z in (-.065, -.05, 0, .06, .14, .24, .32, .4, .46)], c["fur"], seg=20)
    wear(m, c)
    m.finish(root, (0, 0, hip), ground=False, ao=.42)

    m, e = Mesh(f"n_{name}_head"), Mesh(f"n_{name}_eyes")
    mid = face(m, e, c)
    m.finish(root, (0, 0, neck), ground=False, ao=.34)
    e.v = [p - mid for p in e.v]
    e.finish(root, Vector((0, 0, neck)) + mid, ground=False, ao=0, rays=1)

    if tail:
        m = Mesh(f"n_{name}_tail")
        tail(m, c)
        m.finish(root, (0, .18 * fat, hip + .03), ground=False, ao=.25)

    for s, side in ((-1, "R"), (1, "L")):
        m = Mesh("arm")
        if wing:
            m.ball(.1, (s * .045, -.005, -.12), sleeve or c["a"], scale=(.55, .8, 1.35), rot=(0, -s * .22, 0), sub=3)
            for i in range(3):
                m.ball(.045, (s * (.07 + i * .004), .03 - i * .035, -.235), wing, scale=(.5, .8, 1.3), sub=2)
        else:
            end = -.11 if short else -.18
            m.tube([(0, 0, .012), (s * .042, -.01, end * .55), (s * .058, -.02, end)], [.06, .066, .07], sleeve or c["a"], seg=11, smooth=2)
            if short:
                m.tube([(s * .05, -.016, end), (s * .06, -.022, -.2)], .05, hand or c["fur"], seg=9)
            m.tube([(s * .055, -.019, end - .008), (s * .058, -.021, end - .028)], .074, cuff or c["t"], seg=11)
            m.ball(.066, (s * .061, -.026, -.235), hand or c["fur"], sub=2)
            m.ball(.028, (s * .025, -.062, -.222), hand or c["fur"], sub=1)
        limb(name, root, "arm" + side, m, (s * shoulder * (fat * .5 + .5), 0, neck - .065))

        m = Mesh("leg")
        drop = -(hip - .055)
        if web:
            m.cyl(.03, .034, -drop, (0, 0, drop), web, seg=8)
            for k in (-1, 0, 1):
                m.ball(.05, (k * .045, -.075, drop - .035), web, scale=(.62, 1.5, .4), rot=(0, 0, k * .4), sub=2)
            m.ball(.055, (0, -.02, drop - .03), web, scale=(1.1, 1.1, .5), sub=2)
        else:
            m.cyl(.076, .084, -drop, (0, 0, drop), pants or c["fur"], seg=12)
            if boot:
                m.cyl(.09, .086, .12, (0, 0, drop - .02), boot, seg=12, bevel=.012)
                m.ball(.096, (0, -.04, drop - .008), boot, scale=(.95, 1.4, .66), sub=2)
                m.box((.17, .25, .03), (0, -.035, drop - .055), "#5a3a2a", bevel=.013)
            else:
                m.ball(.094, (0, -.035, drop - .005), foot or c["fur"], scale=(1, 1.35, .62), sub=2)
                for k in (-1, 0, 1):
                    m.ball(.012, (k * .032, -.155, drop - .004), c.get("toe", c["light"]), sub=1)
        limb(name, root, "leg" + side, m, (s * .105 * (fat * .4 + .6), 0, hip))
    return root


# ─────────────────────────────── tails ───────────────────────────────
def tail_cat(m, c):
    pts = [(0, 0, 0), (.03, .16, -.02), (.12, .28, .08), (.17, .3, .25), (.1, .29, .38), (.02, .3, .4)]
    m.tube(pts, [.045, .05, .054, .056, .052, .03], c["fur"], seg=10, smooth=4)
    for p, r in (((.155, .295, .17), .064), ((.165, .3, .27), .064)):
        m.ball(r, p, c["dark"], scale=(1, 1, .34), rot=(.2, .1, 0), sub=2)
    m.ball(.05, (.035, .298, .395), c["dark"], scale=(1.3, 1, .9), sub=2)


def tail_puff(m, c):
    m.ball(.115, (0, .07, .02), c["light"], sub=3, bump=.22, freq=3)


def tail_fox(m, c):
    m.tube([(0, 0, -.01), (.05, .18, .0), (.13, .33, .12), (.17, .37, .3), (.12, .36, .44)], [.045, .11, .155, .14, .07], c["fur"], seg=13, smooth=4)
    m.ball(.1, (.125, .362, .44), c["light"], scale=(1, 1, 1.5), rot=(0, -.3, 0), sub=3)


def tail_curl(m, c):
    m.tube([(.055 * cos(a), .06 + a * .013, .03 + .055 * sin(a)) for a in [i * .6 for i in range(16)]], .02, c["fur"], seg=7)


def tail_mouse(m, c):
    m.tube([(0, 0, -.02), (.06, .2, -.1), (.2, .32, -.04), (.32, .3, .12), (.28, .28, .27)], [.026, .022, .018, .014, .007], "#eeb0a8", seg=7, smooth=4)


def tail_dog(m, c):
    m.tube([(0, 0, .02), (0, .13, .1), (.01, .17, .23), (.0, .11, .32)], [.05, .06, .058, .028], c["fur"], seg=9, smooth=4)
    m.ball(.04, (0, .115, .315), c["light"], scale=(1, 1, 1.2), sub=2)


def tail_ringed(m, c):
    P = [(0, 0, 0), (.05, .17, .0), (.13, .3, .11), (.17, .33, .28), (.13, .31, .43)]
    m.tube(P, [.045, .1, .128, .12, .06], c["fur"], seg=12, smooth=4)
    for (x, y, z), r in (((.045, .15, .0), .105), ((.115, .272, .08), .135), ((.16, .325, .2), .14), ((.165, .33, .32), .125)):
        m.ball(r, (x, y, z), c["dark"], scale=(1, 1, .3), rot=(-1.1 + z * 3, 0, 0), sub=2)
    m.ball(.07, (.128, .31, .44), c["dark"], scale=(1, 1, 1.3), sub=2)


def tail_duck(m, c):
    for k in (-1, 0, 1):
        m.ball(.06, (k * .04, .08, .03 + (k == 0) * .02), c["fur"], scale=(.7, 1.6, .5), rot=(.6, 0, -k * .4), sub=2)


# ─────────────────────────────── faces ───────────────────────────────
W = Vector((1, 1, 1))


def mix(a, b, t):
    return lin(a).lerp(lin(b), max(0, min(1, t)))


def face_cat(m, e, c):
    h = Head(m, .41, .36, .335, .12)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], ss(.02, -.32, p.z + abs(p.x) * .35) * ss(.05, .4, -p.y)))
    m.ball(.125, h.on(0, -.32, -.052), c["light"], scale=(1.35, .8, .84), sub=3)
    m.ball(.034, h.on(0, -.15, .034), "#ee8f98", scale=(1.35, .8, .85), sub=2)
    smile(m, h, -.37, .052, .066)
    for s in (-1, 1):
        ear_cone(m, h, s, c["fur"], "#f4b9b4", (.155, .3), (.42, .8), .3)
        tuft(m, h.on(s * .62, .82, .03), c["light"], 2, .04, s * .5)
        for k in (0, 1):    # tabby cheeks
            m.ball(.07, h.on(s * 1.35, -.16 - k * .27, -.018), c["dark"], scale=(.32, 1, .26), rot=(0, 0, s * 1.35 + pi / 2), sub=2)
        m.ball(.055, h.on(s * .84, -.34, -.006), "#f7a6a4", scale=(1, .3, .58), rot=(0, 0, s * .84), sub=2, grad=0)
        eye(e, h.on(s * .47, -.01, -.008), s * .47, "#3fae9e", .084, s)
        m.ball(.032, h.on(s * .42, .36, .002), c["dark"], scale=(1.25, .4, .36), rot=(0, s * .15, s * .42), sub=1)
    whiskers(m, h)
    hat = T((0, .03, h.up + .235), (-.13, 0, 0))
    t = Mesh("hat")
    prof = [(.47, .0), (.48, .018), (.4, .03), (.3, .045), (.27, .06), (.262, .13), (.25, .19), (.2, .235), (.12, .255), (.01, .26)]
    t.lathe(prof, "#efc766", seg=26, grad=.1)
    for r, z in ((.44, .024), (.36, .037), (.265, .105), (.256, .165)):     # woven rings
        t.tube([(r * cos(a), r * sin(a), z + .004) for a in [2 * pi * i / 22 for i in range(23)]], .009, "#cf9f3e", seg=4, grad=0)
    t.lathe([(.274, .052), (.29, .06), (.284, .108), (.266, .112)], c["b"], seg=26)
    fl(t, (.2, -.215, .1), "#ffffff", .036)
    t.ball(.05, (.265, -.15, .085), "#86b444", scale=(1.2, .4, .6), rot=(0, .3, .7), sub=2)
    merge(m, t, hat)
    return h.on(0, 0, -.03)


def face_grandpa(m, e, c):
    """An old cat home from the sea: spectacles, a proud moustache, a knitted cap."""
    h = Head(m, .41, .36, .335, .12)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], ss(.06, -.3, p.z + abs(p.x) * .3) * ss(.05, .4, -p.y)))
    m.ball(.13, h.on(0, -.32, -.052), c["light"], scale=(1.4, .8, .84), sub=3)
    m.ball(.036, h.on(0, -.13, .036), "#d98088", scale=(1.35, .8, .85), sub=2)
    for s in (-1, 1):
        ear_cone(m, h, s, c["fur"], "#f0c4bc", (.15, .27), (.46, .74), .42)
        eye(e, h.on(s * .47, -.02, -.012), s * .47, "#5b8fc9", .074, s, tall=1.05)
        # brows and the moustache, all in soft tufts
        for k in range(4):
            m.ball(.036, h.on(s * (.26 + k * .13), .43 - k * k * .012, .024), "#ffffff", scale=(1.3, .7, .62), rot=(0, s * (.25 + k * .1), 0), sub=2)
        for k in range(6):
            m.ball(.052 - k * .005, h.on(s * (.08 + k * .105), -.31 - math.sin(k * .55) * .06, .066 - k * .006), "#ffffff", scale=(1.25, .75, .8), rot=(0, s * (.5 - k * .12), 0), sub=2)
        # round spectacles
        g = Vector(h.on(s * .47, -.02, .055))
        r = .108
        side = Vector((cos(s * .47), sin(s * .47), 0))
        m.tube([g + side * (r * cos(a)) + Vector((0, 0, r * sin(a))) for a in [2 * pi * i / 22 for i in range(23)]], .0115, "#d9a43c", seg=6, grad=0)
        m.tube([g + side * (s * r), h.on(s * 1.05, .03, .02), h.on(s * 1.45, .06, .0)], .009, "#d9a43c", seg=5, grad=0)
    a, b = Vector(h.on(-.47, -.02, .055)), Vector(h.on(.47, -.02, .055))
    m.tube([a + Vector((cos(-.47) * .108, sin(-.47) * .108, 0)), (0, min(a.y, b.y) - .055, a.z + .03), b - Vector((cos(.47) * .108, sin(.47) * .108, 0))], .0105, "#d9a43c", seg=6, smooth=3, grad=0)
    whiskers(m, h, "#ffffff")
    for x in (-.05, .0, .05):
        m.ball(.05, h.on(x * 2.6, -.62, .0), "#ffffff", scale=(.7, .6, 1.25), sub=2)       # a short beard
    t = Mesh("hat")
    t.lathe([(.275, .0), (.3, .02), (.302, .075), (.282, .09)], "#f3efe4", seg=28)
    for i in range(28):
        a = 2 * pi * i / 28
        t.tube([(.3 * cos(a), .3 * sin(a), .012), (.302 * cos(a), .302 * sin(a), .08)], .012, "#fffdf4", seg=4, grad=0)
    t.lathe([(.276, .08), (.27, .14), (.235, .205), (.16, .25), (.06, .27), (.01, .272)], c["b"], seg=28)
    for z, r in ((.125, .275), (.17, .258), (.21, .23)):
        t.tube([(r * cos(a), r * sin(a), z) for a in [2 * pi * i / 24 for i in range(25)]], .008, "#2f5488", seg=4, grad=0)
    t.ball(.062, (0, 0, .295), "#fffdf4", sub=2, bump=.25)
    merge(m, t, T((0, .035, h.up + .235), (-.16, 0, .06)))
    return h.on(0, 0, -.03)


def wear_grandpa(m, c):
    wear_waistcoat(m, c)
    # a striped scarf from his sister
    for i in range(20):
        a = 2 * pi * i / 20
        m.ball(.05, m.at(a, .425, .02), "#e8a23c" if i // 2 % 2 else "#fff4e0", scale=(1, 1, .85), sub=2)
    for i in range(6):
        m.box((.1, .035, .045), m.at(.42, .37 - i * .042, .045), "#e8a23c" if i % 2 else "#fff4e0", rot=(0, 0, .42), bevel=.012)


def face_bunny(m, e, c):
    h = Head(m, .375, .345, .335, .17)
    h.skin(c["fur"], lambda p: mix(c["fur"], "#ffffff", ss(.1, -.35, p.z) * ss(.0, .5, -p.y)))
    m.ball(.105, h.on(0, -.31, -.045), "#ffffff", scale=(1.35, .8, .85), sub=3)
    m.ball(.028, h.on(0, -.16, .03), "#f08a98", scale=(1.3, .8, .9), sub=2)
    smile(m, h, -.36, .045, .05)
    m.box((.045, .02, .045), h.on(0, -.5, .035), "#ffffff", bevel=.008)
    for s in (-1, 1):
        lop = s > 0     # one ear up, one ear folded
        if lop:
            m.tube([(.14, .02, h.up + .27), (.2, .02, h.up + .52), (.29, -.01, h.up + .62), (.38, -.03, h.up + .5), (.41, -.03, h.up + .36)], [.07, .095, .09, .085, .04], c["fur"], seg=11, smooth=4, grad=.05)
            m.ball(.055, (.375, -.095, h.up + .47), "#f6bcc0", scale=(.8, .5, 1.6), rot=(0, .25, 0), sub=2)
        else:
            m.ball(.1, (-.15, .02, h.up + .55), c["fur"], scale=(.98, .5, 3.0), rot=(0, -.14, 0), sub=3)
            m.ball(.066, (-.15, -.022, h.up + .54), "#f6bcc0", scale=(.9, .4, 3.4), rot=(0, -.14, 0), sub=3)
        m.ball(.062, h.on(s * .82, -.36, -.006), "#f9a9b4", scale=(1, .3, .62), rot=(0, 0, s * .82), sub=2, grad=0)
        eye(e, h.on(s * .46, -.02, -.008), s * .46, "#c0567a", .082, s, lash=True)
        m.ball(.026, h.on(s * .4, .34, .002), "#c9a78a", scale=(1.3, .4, .36), rot=(0, s * .2, s * .4), sub=1)
    tuft(m, h.on(0, 1.2, -.01), c["fur"], 3, .06)
    for i, (az, col) in enumerate(((-.95, "#ffffff"), (-.6, "#f7c948"), (-.25, "#ee7f9b"), (.1, "#ffffff"), (.45, "#b48fe0"))):   # flower crown
        fl(m, h.on(az, .86 - abs(az + .25) * .12, .03), col, .048 if i % 2 else .056)
        m.ball(.035, h.on(az + .17, .8, .02), "#86b444", scale=(1.4, .6, .6), rot=(0, az, 0), sub=1)
    return h.on(0, 0, -.03)


def face_fox(m, e, c):
    h = Head(m, .4, .34, .31, .2)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], ss(.12, -.12, p.z - abs(p.x) * .28 + .24 * ss(.34, .04, abs(p.x))) * ss(-.15, .3, -p.y)))
    # a pointed snout
    m.ball(.12, h.on(0, -.28, .0), c["light"], scale=(.95, 1.25, .74), rot=(-.12, 0, 0), sub=3)
    m.ball(.075, h.on(0, -.0, .012), c["fur"], scale=(.8, 1.7, .75), rot=(.42, 0, 0), sub=3)
    m.ball(.04, h.on(0, -.2, .148), DARK, scale=(1.15, .85, .85), sub=2)
    smile(m, h, -.42, .095, .07)
    for s in (-1, 1):
        ear_cone(m, h, s, c["fur"], c["light"], (.17, .4), (.46, .74), .3, DARK)
        for k in range(3):  # cheek ruff
            m.ball(.075, h.on(s * 1.25, -.28 - k * .2, .0), c["light"], scale=(1.35, .5, .5), rot=(0, s * (.35 + k * .22), 0), sub=2)
        eye(e, h.on(s * .5, .04, -.008), s * .5, "#e09a2c", .076, s, tall=1.1)
        m.ball(.036, h.on(s * .46, .42, .002), "#8c4318", scale=(1.3, .4, .4), rot=(0, -s * .12, s * .46), sub=1)
        m.ball(.045, h.on(s * .86, -.22, -.006), "#f29a76", scale=(1, .3, .55), rot=(0, 0, s * .86), sub=2, grad=0)
    tuft(m, h.on(0, 1.15, -.01), c["fur"], 3, .085, .25)
    m.tube([h.on(1.12, .2, .035), h.on(1.55, .3, .04), h.on(2.0, .32, .035)], .017, "#f6c445", seg=6)       # a pencil behind the ear
    m.cyl(.018, .002, .04, h.on(1.12, .2, .035), "#f3dfb8", rot=(pi / 2, 0, -.45), seg=6)
    return h.on(0, .04, -.03)


def face_bear(m, e, c):
    h = Head(m, .445, .38, .345, .13)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["dark"], ss(.45, 1, p.z) * .35))
    m.ball(.165, h.on(0, -.3, -.075), c["light"], scale=(1.25, .92, .86), sub=3)
    m.ball(.055, h.on(0, -.13, .055), DARK, scale=(1.35, .8, .85), sub=3)
    m.ball(.014, h.on(0, -.09, .092) + Vector((-.02, 0, .012)), "#ffffff", sub=1, grad=0)
    smile(m, h, -.36, .078, .08)
    for s in (-1, 1):
        m.ball(.135, h.on(s * .75, .82, .03), c["fur"], scale=(1, .62, 1), sub=3)
        m.ball(.09, h.on(s * .75, .82, .035) + Vector((0, -.06, 0)), c["light"], scale=(1, .5, 1), sub=2)
        eye(e, h.on(s * .46, .02, -.008), s * .46, "#7f9a45", .07, s, tall=1.1)
        for k in range(3):  # bushy brows
            m.ball(.034, h.on(s * (.32 + k * .13), .36 + (.03 if k == 1 else 0), .006), c["dark"], scale=(1.2, .6, .7), sub=1)
        m.ball(.055, h.on(s * .84, -.3, -.006), "#d98a6c", scale=(1, .3, .55), rot=(0, 0, s * .84), sub=2, grad=0)
        m.ball(.075, h.on(0, -.27, .07) + Vector((s * .07, 0, -.012)), c["dark"], scale=(1.25, .45, .48), rot=(0, s * .35, 0), sub=2)   # moustache
    tuft(m, h.on(0, 1.2, -.02), c["dark"], 4, .06)
    # green visor cap of a shopkeeper
    m.lathe([(.32, 0), (.33, .03), (.31, .06), (.3, .055)], "#4f8f5c", loc=(0, .015, h.up + .19), seg=24, rot=(-.16, 0, 0))
    m.ball(.24, (0, -.27, h.up + .235), "#7fc48a", scale=(1.08, .72, .1), rot=(.28, 0, 0), sub=3)
    return h.on(0, .02, -.03)


def face_pig(m, e, c):
    h = Head(m, .425, .36, .32, .2)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], ss(.2, -.4, p.z)))
    m.ball(.125, h.on(0, -.2, .02), c["light"], scale=(1.2, .62, .86), sub=3)
    m.ball(.125, h.on(0, -.2, .055), "#f18f96", scale=(1.02, .3, .7), sub=3)
    for s in (-1, 1):
        m.ball(.024, h.on(0, -.2, .092) + Vector((s * .045, 0, 0)), "#a8505c", scale=(.8, .5, 1.35), sub=1)
        m.tube([h.on(s * .8, .8, -.02), h.on(s * .85, .82, .1), h.on(s * .78, .62, .17), h.on(s * .72, .42, .12)], [.1, .1, .07, .015], c["fur"], seg=9, smooth=3)
        eye(e, h.on(s * .5, .07, -.008), s * .5, "#6a8fd0", .075, s, lash=True)
        m.ball(.075, h.on(s * .84, -.28, -.01), "#f58c96", scale=(1, .3, .66), rot=(0, 0, s * .84), sub=2, grad=0)
        m.ball(.03, h.on(s * .46, .42, .002), "#c96f74", scale=(1.3, .4, .36), rot=(0, s * .22, s * .46), sub=1)
    smile(m, h, -.52, .012, .07, open_=True)
    # tall toque
    m.lathe([(.205, 0), (.215, .02), (.21, .12), (.2, .13)], "#ffffff", loc=(0, .03, h.up + .25), seg=20, rot=(-.06, 0, 0))
    m.lathe([(.214, .03), (.222, .035), (.22, .065), (.212, .07)], c["b"], loc=(0, .03, h.up + .25), seg=20, rot=(-.06, 0, 0))
    for i in range(8):
        a = i * 2 * pi / 7
        r = 0 if i == 7 else .14
        m.ball(.135, (r * cos(a), .045 + r * sin(a), h.up + .46 + (i == 7) * .05), "#ffffff", sub=2)
    return h.on(0, .07, -.03)


def face_mouse(m, e, c):
    h = Head(m, .365, .345, .315, .1)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], ss(-.02, -.4, p.z) * ss(-.1, .4, -p.y)))
    m.ball(.1, h.on(0, -.28, .0), c["light"], scale=(1.05, 1.15, .82), sub=3)
    m.ball(.036, h.on(0, -.2, .112), "#ee8f98", sub=2)
    smile(m, h, -.44, .092, .055)
    for s in (-1, 1):
        p = h.on(s * .95, .66, .1)
        m.ball(.215, p, c["fur"], scale=(1, .26, 1), rot=(0, 0, s * .3), sub=3)
        m.ball(.165, p + Vector((-s * .008, -.035, -.006)), "#f7b8b6", scale=(1, .24, 1), rot=(0, 0, s * .3), sub=3)
        eye(e, h.on(s * .5, .0, -.008), s * .5, "#5a7fc0", .072, s)
        m.ball(.05, h.on(s * .9, -.32, -.006), "#f3a09c", scale=(1, .3, .6), rot=(0, 0, s * .9), sub=2, grad=0)
        # round brass glasses
        q = h.on(s * .5, .0, .03)
        ring = [Vector((cos(a) * .102, 0, sin(a) * .108)) for a in [2 * pi * i / 16 for i in range(17)]]
        m.tube([q + Matrix.Rotation(s * .5, 3, 'Z') @ r for r in ring], .0105, "#e0ac3c", seg=5, grad=0)
        m.tube([h.on(s * .84, .03, .025), h.on(s * 1.4, .08, .02)], .009, "#e0ac3c", seg=5, grad=0)
    m.tube([h.on(-.2, .03, .035), h.on(0, .07, .045), h.on(.2, .03, .035)], .01, "#e0ac3c", seg=5, grad=0)
    whiskers(m, h)
    tuft(m, h.on(0, 1.1, -.01), c["fur"], 3, .055, -.3)
    # a small bowler
    m.lathe([(.2, 0), (.205, .012), (.15, .02), (.142, .09), (.11, .135), (.05, .155), (.01, .158)], c["a"], loc=(.05, .0, h.up + .285), seg=20, rot=(-.1, .16, 0))
    m.lathe([(.148, .022), (.156, .028), (.154, .055), (.144, .06)], c["t"], loc=(.05, .0, h.up + .285), seg=20, rot=(-.1, .16, 0))
    return h.on(0, 0, -.03)


def face_dog(m, e, c):
    h = Head(m, .395, .36, .34, .12)

    def coat(p):
        patch = ss(.34, .18, math.hypot(p.x - .42, (p.z - .1) * .8)) * ss(0, .3, -p.y)
        cap = ss(.35, .75, p.z + abs(p.x) * .25)
        return mix(c["fur"], c["dark"], max(patch, cap * .0))
    h.skin(c["fur"], coat)
    m.ball(.145, h.on(0, -.28, -.02), "#fffaf0", scale=(1.12, 1.05, .82), sub=3)
    m.ball(.055, h.on(0, -.12, .105), DARK, scale=(1.3, .85, .85), sub=3)
    m.ball(.014, h.on(0, -.08, .14) + Vector((-.018, 0, .015)), "#ffffff", sub=1, grad=0)
    smile(m, h, -.4, .1, .075, open_=True)
    m.ball(.045, h.on(0, -.52, .11), "#f0868f", scale=(.85, .45, 1.15), sub=2, grad=.05)       # tongue out
    for s in (-1, 1):
        m.tube([h.on(s * 1.1, .72, -.02), h.on(s * 1.4, .5, .09), h.on(s * 1.45, .05, .1), h.on(s * 1.42, -.3, .075)], [.07, .1, .125, .07], c["dark"], seg=10, smooth=4)
        eye(e, h.on(s * .48, .04, -.008), s * .48, "#7a4a24", .08, s)
        m.ball(.034, h.on(s * .42, .42, .004), c["dark"], scale=(1.2, .5, .5), rot=(0, s * .25, s * .42), sub=1)
        m.ball(.05, h.on(s * .84, -.26, -.006), "#f3a78c", scale=(1, .3, .55), rot=(0, 0, s * .84), sub=2, grad=0)
    # captain's cap
    H = T((0, .0, h.up + .235), (-.14, .05, 0))
    t = Mesh("hat")
    t.lathe([(.27, 0), (.275, .06), (.3, .09), (.36, .125), (.345, .16), (.2, .185), (.01, .19)], "#ffffff", seg=24, grad=.06)
    t.lathe([(.276, .0), (.284, .005), (.284, .055), (.276, .06)], c["a"], seg=24)
    t.ball(.2, (0, -.235, .012), "#2f3f5c", scale=(1.02, .7, .14), rot=(.32, 0, 0), sub=3)
    t.ball(.04, (0, -.31, .085), "#ffd66b", scale=(1, .5, 1), sub=2)
    merge(m, t, H)
    return h.on(0, .04, -.03)


def face_sheep(m, e, c):
    h = Head(m, .34, .33, .33, .1)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], ss(.1, -.5, p.z) * .8))
    m.ball(.105, h.on(0, -.32, -.03), c["light"], scale=(1.2, .9, .85), sub=3)
    m.ball(.03, h.on(0, -.17, .05), "#8c5a5e", scale=(1.4, .7, .75), sub=2)
    smile(m, h, -.38, .06, .05)
    for i in range(34):     # the fleece
        a = i * 2.4
        el = 1.5 - i * .036
        back = -cos(a)
        if back < .15 and el < .72:
            continue
        m.ball(.105 + .02 * rnd.random(), h.on(a + 0, el, .03), c["wool"], sub=2, bump=.1, grad=.1)
    for i in range(16):
        a = pi / 2 + .25 + (pi - .5) * i / 15
        m.ball(.105, h.on(a, .15 - .32 * (i % 3), .015), c["wool"], sub=2, bump=.1, grad=.1)
    for s in (-1, 1):
        m.ball(.1, h.on(s * 1.35, .22, .09), c["fur"], scale=(1.35, .55, .55), rot=(0, s * .45, 0), sub=3)
        m.ball(.06, h.on(s * 1.3, .2, .1) + Vector((0, -.04, 0)), "#f0b0a8", scale=(1.35, .4, .5), rot=(0, s * .45, 0), sub=2)
        eye(e, h.on(s * .5, .0, -.008), s * .5, "#7d62b8", .076, s, lash=True, lid=c["fur"])
        m.ball(.058, h.on(s * .84, -.34, -.006), "#f4a3a0", scale=(1, .3, .6), rot=(0, 0, s * .84), sub=2, grad=0)
    # knitting needles through the wool
    for s in (-1, 1):
        m.tube([(s * .3, .1, h.up + .3), (-s * .16, .02, h.up + .53)], .012, "#d9a566", seg=6)
        m.ball(.027, (-s * .16, .02, h.up + .53), c["b"], sub=2)
    return h.on(0, 0, -.03)


def face_frog(m, e, c):
    h = Head(m, .43, .35, .265, .16, .235)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], ss(-.05, -.4, p.z)))
    for s in (-1, 1):
        q = Vector((s * .2, -.07, h.up + .235))
        m.ball(.135, q, c["fur"], sub=3, grad=.06)
        eye(e, q + Vector((s * .018, -.098, .012)), s * .16, "#d9a021", .087, s, tall=1.08)
        m.ball(.066, h.on(s * .86, -.16, -.008), "#f79a86", scale=(1, .3, .6), rot=(0, 0, s * .86), sub=2, grad=0)
        m.ball(.01, h.on(s * .1, .14, .003), c["dark"], sub=1)
        for k in range(3):
            m.ball(.034 - k * .006, h.on(s * (1.5 + k * .28), .4 - k * .22, -.006), c["dark"], scale=(1, 1, .8), sub=1)
    P = [h.on(a, -.2 + .1 * (abs(a) / .8) ** 2, .004) for a in [-.8 + 1.6 * i / 10 for i in range(11)]]
    m.tube(P, [.005] + [.0105] * 9 + [.005], DARK, seg=5, grad=0)
    # a lily leaf for a hat, with its flower
    m.lathe([(.0, .02), (.17, .0), (.235, .025), (.24, .035), (.15, .022), (.01, .035)], "#4f9a52", loc=(0, .03, h.up + .345), seg=20, rot=(.12, .08, 0))
    fl(m, (.06, -.03, h.up + .4), "#ffd3e0", .075)
    return Vector((0, -.16, h.up + .25))


def face_raccoon(m, e, c):
    h = Head(m, .4, .345, .32, .2)

    def mask(p):
        front = ss(.0, .35, -p.y)
        band = ss(.3, .16, abs(p.z + .02 - abs(p.x) * -.12)) * ss(.08, .2, abs(p.x)) * ss(.98, .8, abs(p.x))
        base = mix(c["fur"], c["light"], ss(-.12, -.35, p.z) * front)
        brow = ss(.24, .36, p.z) * ss(.56, .44, p.z) * front * ss(.9, .6, abs(p.x))
        return base.lerp(lin(c["light"]), brow).lerp(lin(c["dark"]), band * front)
    h.skin(c["fur"], mask)
    m.ball(.115, h.on(0, -.3, -.01), c["light"], scale=(1.1, 1.05, .8), sub=3)
    m.ball(.042, h.on(0, -.17, .09), DARK, scale=(1.2, .85, .85), sub=2)
    smile(m, h, -.42, .1, .06)
    for s in (-1, 1):
        m.ball(.13, h.on(s * .72, .8, .035), c["fur"], scale=(1, .55, 1.12), rot=(0, s * .3, 0), sub=3)
        m.ball(.085, h.on(s * .72, .8, .04) + Vector((0, -.055, 0)), c["light"], scale=(1, .45, 1.15), rot=(0, s * .3, 0), sub=2)
        eye(e, h.on(s * .47, .0, -.004), s * .47, "#58a7d8", .078, s)
        for k in range(2):
            m.ball(.07, h.on(s * 1.3, -.3 - k * .22, .0), c["light"], scale=(1.3, .5, .5), rot=(0, s * (.4 + k * .2), 0), sub=2)
    # postman's cap
    H = T((0, .0, h.up + .22), (-.12, -.06, 0))
    t = Mesh("hat")
    t.lathe([(.27, 0), (.28, .1), (.3, .15), (.27, .18), (.01, .19)], c["a"], seg=24)
    t.lathe([(.278, .02), (.288, .025), (.29, .06), (.281, .065)], c["t"], seg=24)
    t.ball(.2, (0, -.235, .01), "#2c3450", scale=(1.05, .72, .14), rot=(.3, 0, 0), sub=3)
    t.box((.1, .02, .065), (0, -.295, .105), "#fff6e6", bevel=.008, rot=(-.1, 0, 0))
    t.tube([(-.045, -.308, .135), (0, -.312, .1), (.045, -.308, .135)], .006, c["t"], seg=4)
    merge(m, t, H)
    return h.on(0, 0, -.03)


def face_duck(m, e, c):
    h = Head(m, .35, .335, .335, .1)
    h.skin(c["fur"])
    # the bill: upper and lower
    m.ball(.13, h.on(0, -.18, .05), "#f79a33", scale=(1.15, 1.1, .36), rot=(-.12, 0, 0), sub=3)
    m.ball(.1, h.on(0, -.3, .025), "#e07f22", scale=(1.05, .95, .32), rot=(.06, 0, 0), sub=3)
    for s in (-1, 1):
        m.ball(.012, h.on(0, -.1, .12) + Vector((s * .04, 0, .008)), "#b35f14", sub=1)
        eye(e, h.on(s * .55, .1, -.008), s * .55, "#4f86c6", .076, s, lash=True)
        m.ball(.058, h.on(s * .92, -.18, -.006), "#fbb18c", scale=(1, .3, .6), rot=(0, 0, s * .92), sub=2, grad=0)
    # beret, worn to one side, and a brush behind it
    H = T((-.05, .02, h.up + .255), (-.1, -.24, 0))
    t = Mesh("hat")
    t.lathe([(.2, 0), (.215, .03), (.3, .06), (.31, .09), (.22, .135), (.01, .15)], c["b"], seg=22)
    t.tube([(0, 0, .14), (.01, 0, .2)], .016, c["b"], seg=6)
    merge(m, t, H)
    m.tube([h.on(1.35, .3, .03), h.on(1.75, .62, .06)], .013, "#d9a566", seg=6)
    m.ball(.03, h.on(1.78, .68, .07), "#e8566e", scale=(.8, .8, 1.5), sub=2)
    tuft(m, h.on(0, .98, .02) + Vector((.13, 0, 0)), c["fur"], 2, .055, .5)
    return h.on(0, .1, -.03)


# ─────────────────────────────── the cast ───────────────────────────────
def build():
    animal("cat", dict(fur="#b9bfce", light="#ffffff", dark="#7d8498", a="#4a7fc4", b="#e4574c", t="#fff4e0", pocket="#6b9bd8"),
           wear_overalls, face_cat, sleeve="#e4574c", pants="#4a7fc4", cuff="#fff4e0", boot="#a5643a", tail=tail_cat)
    animal("bunny", dict(fur="#fbeedd", light="#ffffff", dark="#c9a78a", a="#ee8fae", b="#8d5bb0", t="#ffffff", toe="#f6bcc0"),
           wear_dress, face_bunny, sleeve="#ee8fae", short=True, tail=tail_puff, fat=.94)
    animal("fox", dict(fur="#ee8438", light="#fff6ea", dark="#5a3326", a="#4f8f5c", b="#c98a4c", t="#f3c24a", check="#a9d08e"),
           wear_carpenter, face_fox, pants="#7a5a42", cuff="#a9d08e", boot="#6b452e", hand="#5a3326", tail=tail_fox, fat=.88, leg=.07)
    animal("bear", dict(fur="#a06c44", light="#f0d3aa", dark="#6e4527", a="#7d4f9e", b="#fff2d8", t="#f6e3bd", tie="#d8433c"),
           wear_keeper, face_bear, sleeve="#fff2d8", cuff="#7d4f9e", pants="#7d4f9e", tail=tail_puff, fat=1.3, shoulder=.17)
    animal("pig", dict(fur="#f9bcb8", light="#ffdcd6", dark="#c96f74", a="#f08a4a", b="#dc4a5a", t="#ffffff", toe="#c96f74"),
           wear_baker, face_pig, cuff="#ffffff", tail=tail_curl, fat=1.22)
    animal("mouse", dict(fur="#c3b2aa", light="#fff6ee", dark="#7a6a64", a="#8e3f5c", b="#5b6378", t="#e0ac3c", toe="#eeb0a8"),
           wear_waistcoat, face_mouse, sleeve="#fff6e6", pants="#5b6378", boot="#4b3a3a", hand="#eeb0a8", tail=tail_mouse, fat=.86, leg=-.03)
    animal("dog", dict(fur="#f8e2b8", light="#ffffff", dark="#a8692f", a="#3d6cb0", b="#f4f0e6", t="#e4574c"),
           wear_sailor, face_dog, sleeve="#fffaf0", cuff="#3d6cb0", pants="#3d6cb0", tail=tail_dog, fat=1.02, leg=.03)
    animal("sheep", dict(fur="#e3c3a6", light="#fff0de", dark="#8c6a58", wool="#fffaf0", a="#6f9fc8", b="#e8566e", t="#ffffff", toe="#8c6a58"),
           wear_wool, face_sheep, sleeve="#fffaf0", cuff="#6f9fc8", tail=tail_puff, fat=1.06, foot="#8c6a58")
    animal("frog", dict(fur="#7cc25a", light="#eaf5b8", dark="#4f9440", a="#ffc93c", b="#e8a51e", t="#ffffff", toe="#eaf5b8"),
           wear_raincoat, face_frog, cuff="#e8a51e", boot="#e4574c", tail=None, fat=1.0, leg=-.05)
    animal("raccoon", dict(fur="#a9a7b4", light="#ffffff", dark="#4a4656", a="#3f5f9e", b="#33416b", t="#f3c24a"),
           wear_postman, face_raccoon, cuff="#f3c24a", pants="#33416b", boot="#4b3a3a", hand="#4a4656", tail=tail_ringed, fat=.98, leg=.02)
    animal("duck", dict(fur="#fffdf4", light="#ffffff", dark="#e0d4b8", a="#a9d8e6", b="#c2486a", t="#f3a24a"),
           wear_smock, face_duck, wing="#fffdf4", web="#f79a33", tail=tail_duck, fat=1.08, leg=-.06)
    animal("grandpa", dict(fur="#8f96a8", light="#f7f7fa", dark="#666d80", a="#4d7a5a", b="#3f6aa3", t="#e8a23c"),
           wear_grandpa, face_grandpa, sleeve="#fff6e6", pants="#6b5442", boot="#5a3a2a", tail=tail_cat, fat=1.12, leg=-.03)


def run():
    global scene
    import logging
    logging.getLogger('io_scene_gltf2').setLevel(logging.ERROR)
    scene = bpy.data.scenes.get(SCENE) or bpy.data.scenes.new(SCENE)
    for o in list(scene.collection.all_objects):
        d = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if isinstance(d, bpy.types.Mesh) and d.users == 0:
            bpy.data.meshes.remove(d)
    if not bpy.app.background and bpy.context.window:
        bpy.context.window.scene = scene
    build()
    scene.view_layers[0].update()
    kw = dict(filepath=OUT, export_format='GLB', use_active_scene=True, export_yup=True, export_apply=False,
              export_texcoords=False, export_animations=False, export_skins=False, export_morph=False,
              export_vertex_color='ACTIVE', export_extras=True, export_all_vertex_colors=False)
    if bpy.app.background:
        with bpy.context.temp_override(scene=scene, view_layer=scene.view_layers[0]):
            bpy.ops.export_scene.gltf(**kw)
    else:
        bpy.ops.export_scene.gltf(**kw)
    roots = [o for o in scene.objects if o.parent is None]
    for i, o in enumerate(roots):
        o.location = ((i - len(roots) / 2) * 1.35, 0, 0)
    tris = {o.name: sum(sum(len(p.vertices) - 2 for p in q.data.polygons) for q in o.children) for o in roots}
    return {"tris": tris, "bytes": os.path.getsize(OUT)}


if globals().get("LPT_RUN", True):  # build_heroes.py borrows what is above without rebuilding the folk
    result = run()
