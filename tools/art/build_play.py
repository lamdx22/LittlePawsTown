# What one plays with in the open: a ball and its goals, a net and the small creatures it is for, marshmallows, rockets, hoops of flowers,
# and the seed stand beside the player's field.
# Builds it into tools/art/play.raw.glb; `npm run art:pack-play` compresses that to src/assets/play.glb.
#   blender -b -P tools/art/build_play.py
#
# It borrows the helpers of build_city.py and works in its own scene, "LittlePawsPlay".
# Everything faces -Y and stands on z = 0, unless a comment says otherwise. "roof" is left white for the game to tint. 1 unit = 1 metre.

import bpy, bmesh, math, os, random
from mathutils import Vector, Matrix

ROOT = globals().get("LPT_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CITY = {"__name__": "lpt_city", "__file__": os.path.join(ROOT, "tools", "art", "build_city.py"), "LPT_ROOT": ROOT, "LPT_RUN": False}
exec(compile(open(CITY["__file__"], encoding="utf8").read(), "build_city.py", "exec"), CITY)
Mesh, HELP, lin, T, jitter, grey = (CITY[k] for k in ("Mesh", "HELP", "lin", "T", "jitter", "grey"))
hoop, sweep, stack, cushion, daisy, double, tuft, rrect, basket, lamp, post, canopy_arc = (CITY[k] for k in (
    "hoop", "sweep", "stack", "cushion", "daisy", "double", "tuft", "rrect", "basket", "lamp", "post", "canopy_arc"))
OUT = os.path.join(ROOT, "tools", "art", "play.raw.glb")
SCENE = "LittlePawsPlay"
rnd = random.Random(53)
HELP["rnd"] = rnd
CITY["rnd"] = rnd
pi, sin, cos = math.pi, math.sin, math.cos

WOOD, WOOD_D, WOOD_L, PALE = "#9a663c", "#6d472c", "#c08a56", "#e6c092"
CREAM, WHITE, IRON, GOLD = "#fff4dc", "#fffaf0", "#4a5557", "#f0b83e"
LEAF, LEAF_D, LEAF_L, GLOW = "#569a38", "#2a6f4a", "#9fcb46", "#ffd27a"
CORAL, TEAL, SACK = "#e2705a", "#4f9f98", "#d9bc8a"


# ───────── the ball and its goals ─────────
def build_ball():
    m = Mesh("ball")             # its middle is at the origin
    R, N, rings = .3, 30, 16
    cols = [CORAL, WHITE, "#f2bd4a", WHITE, TEAL, WHITE]
    at = lambda i, j: Vector((R * sin(pi * j / rings) * cos(2 * pi * i / N), R * sin(pi * j / rings) * sin(2 * pi * i / N), R * cos(pi * j / rings)))
    for s, color in enumerate(cols):
        bm = bmesh.new()
        n = N // 6
        v = [[bm.verts.new(at(s * n + i, j)) for j in range(1, rings)] for i in range(n + 1)]
        for i in range(n):
            for j in range(rings - 2):
                bm.faces.new((v[i][j], v[i][j + 1], v[i + 1][j + 1], v[i + 1][j]))
        m.add(bm, Matrix(), color, grad=.08)
    for s in (1, -1):
        m.ball(R * .235, (0, 0, s * R * .93), GOLD, scale=(1, 1, .36), sub=3, grad=0)
    m.finish(ground=False, ao=0, sharp=180)

    m = Mesh("minigoal")         # it opens towards -Y; the line is at y = 0
    w, h, d = 1.15, 1.2, .8
    m.tube([(-w, 0, 0), (-w, 0, h), (w, 0, h), (w, 0, 0)], .05, WHITE, seg=10, grad=.04)
    for s in (-1, 1):
        m.ball(.058, (s * w, 0, h), WHITE, sub=2, grad=0)
        m.tube([(s * w, 0, .04), (s * w, d, .04), (s * w, d * .55, h * .78), (s * w, 0, h)], .03, WOOD_L, seg=8, grad=.05)
        m.cyl(.11, .09, .05, (s * w, 0, 0), WOOD, seg=12)
    m.tube([(-w, d, .04), (w, d, .04)], .03, WOOD_L, seg=8, grad=.05)
    m.tube([(-w, d * .55, h * .78), (w, d * .55, h * .78)], .022, WOOD_L, seg=8, grad=.05)
    net = "#fff3dc"
    back = lambda t: Vector((0, d + (d * .55 - d) * t, .04 + (h * .78 - .04) * t))
    roof_ = lambda t: Vector((0, d * .55 * (1 - t), h * .78 + (h - h * .78) * t))
    for i in range(1, 10):
        x = -w + 2 * w * i / 10
        m.tube([back(0) + Vector((x, 0, 0)), back(1) + Vector((x, 0, 0)), roof_(1) + Vector((x, 0, 0))], .007, net, seg=4, grad=0)
    for t in (.2, .4, .6, .8):
        m.tube([back(t) + Vector((-w, 0, 0)), back(t) + Vector((w, 0, 0))], .007, net, seg=4, grad=0)
    m.tube([roof_(.5) + Vector((-w, 0, 0)), roof_(.5) + Vector((w, 0, 0))], .007, net, seg=4, grad=0)
    for s in (-1, 1):
        for t in (.25, .5, .75):
            m.tube([(s * w, 0, h * t), (s * w, d * (1 - .45 * t) * (1 - .1 * t), h * t * .92 + .03)], .007, net, seg=4, grad=0)
    # a little paw on the bar
    for dx, dz, r in ((0, 0, .06), (-.075, .06, .028), (-.027, .09, .03), (.027, .09, .03), (.075, .06, .028)):
        m.ball(r, (dx, -.045, h + .1 + dz), CORAL, scale=(1, .5, 1), sub=2, grad=.05)
    m.finish(rays=14)


# ───────── the net ─────────
def build_net():
    m = Mesh("bugnet")           # the grip is at the origin, the hoop is out in front of the paw
    m.tube([(0, .16, 0), (0, -.25, 0), (0, -.62, 0)], [.02, .018, .016], WOOD_L, seg=8)
    m.tube([(0, .17, 0), (0, .02, 0)], .027, CORAL, seg=8)
    m.cyl(.024, .024, .05, (0, -.6, 0), GOLD, rot=(pi / 2, 0, 0), seg=10)
    c = Vector((0, -.86, 0))
    hoop(m, c, .22, .014, "#c98d55", 'Z', 26, 6)
    for i in range(14):
        a = 2 * pi * i / 14
        m.tube([c + Vector((.215 * cos(a), .215 * sin(a), 0)), c + Vector((.18 * cos(a + .12), .18 * sin(a + .12), -.14)), c + Vector((.08 * cos(a + .24), .08 * sin(a + .24), -.27)), c + Vector((0, .02, -.31))], .0042, WHITE, seg=4, smooth=3, grad=0)
    for z, r in ((-.07, .205), (-.14, .18), (-.21, .135)):
        hoop(m, c + Vector((0, 0, z)), r, .0038, WHITE, 'Z', 22, 4)
    m.finish(ground=False, ao=0)


# ───────── the small creatures: each has a body and one wing (the right one, hinged along Y at the origin) ─────────
def smooth(pts, n=5):
    P, out = [Vector((p[0], p[1], 0)) for p in pts], []
    N = len(P)
    for i in range(N - 1):
        a, b, c, d = P[max(i - 1, 0)], P[i], P[i + 1], P[min(i + 2, N - 1)]
        for j in range(n):
            t = j / n
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [P[-1]]


def flat(m, pts, color, z=0.0):
    """A sheet that can be seen from both sides, a hair above or below the one before it."""
    c = lin(color)
    # which way round it goes follows from its area: the first corner may be a hollow one
    round_ = sum(a.x * b.y - a.y * b.x for a, b in zip(pts, pts[1:] + pts[:1])) > 0
    for s in (1, -1):
        m.raw([p + Vector((0, 0, s * (z + .0006))) for p in (pts if round_ == (s > 0) else pts[::-1])], c * (1 if s > 0 else .9))


def shrink(pts, k, to):
    to = Vector((to[0], to[1], 0))
    return [to + (p - to) * k for p in pts]


def spot(m, x, y, r, color, z):
    flat(m, [Vector((x + r * cos(2 * pi * i / 12), y + r * sin(2 * pi * i / 12), 0)) for i in range(12)], color, z)


FORE = [(0, .012), (0, -.03), (.055, -.115), (.13, -.165), (.19, -.165), (.205, -.13), (.18, -.07), (.13, -.02), (.06, .006), (0, .012)]
HIND = [(0, .0), (.07, -.008), (.135, .012), (.168, .055), (.155, .105), (.115, .135), (.07, .125), (.03, .085), (0, .04), (0, .0)]


def butterfly(name, wing, edge, heart=None, fur="#6b4a3a", dots=(), tail=False, size=1.0, feather=False):
    hind = HIND if not tail else [(0, .0), (.07, -.008), (.13, .02), (.15, .07), (.125, .12), (.11, .2), (.135, .285), (.118, .3), (.09, .26), (.075, .17), (.04, .1), (0, .05), (0, .0)]
    m = Mesh(f"bug_{name}_wing")
    # a hair apart: in one plane with the other, one of them would be lifted over its own colours
    for outline, mid in (([(x, y + .022) for x, y in hind], (.06, .072)), (FORE, (.08, -.06))):
        pts = [p * size for p in smooth(outline)]
        flat(m, pts, edge, 0)
        flat(m, shrink(pts, .84, (mid[0] * size, mid[1] * size)), wing, .002)
        if heart:
            flat(m, shrink(pts, .5, (.02 * size, (mid[1] * .55 if mid[1] < 0 else .05) * size)), heart, .004)
    for x, y, r, c in dots:
        spot(m, x * size, (y if y < 0 else y + .022) * size, r * size, c, .006 if r > .02 else .008 if r > .011 else .01)
    m.finish(ground=False, ao=0, sharp=180)
    m = Mesh(f"bug_{name}")
    f = lin(fur)
    m.ball(.02 * size, (0, -.03 * size, 0), f * 1.15, scale=(1, 1.6, 1.05), sub=2, grad=.15)
    m.ball(.0145 * size, (0, .045 * size, -.002), f, scale=(1, 3.1, 1), sub=2, grad=.15)
    m.ball(.0165 * size, (0, -.072 * size, .003), f * 1.05, sub=2, grad=.1)
    for s in (-1, 1):
        m.ball(.0062 * size, (s * .011 * size, -.08 * size, .007 * size), "#2c2230", sub=1, grad=0)
        m.tube([(s * .006 * size, -.084 * size, .01 * size), (s * .024 * size, -.125 * size, .028 * size), (s * .042 * size, -.15 * size, .03 * size)], .0022 * size if not feather else .0042 * size, fur, seg=4, smooth=3, grad=0)
        if not feather:
            m.ball(.005 * size, (s * .042 * size, -.15 * size, .03 * size), fur, sub=1, grad=0)
    m.finish(ground=False, ao=0, sharp=180)


def dragonfly(name, body, dark, wing):
    m = Mesh(f"bug_{name}_wing")
    for y0, sweep_ in ((-.045, -.03), (.0, .03)):
        pts = smooth([(0, y0 - .008), (.1, y0 - .03 + sweep_), (.2, y0 - .022 + sweep_ * 1.5), (.235, y0 + .0 + sweep_ * 1.6), (.2, y0 + .022 + sweep_ * 1.4), (.1, y0 + .018 + sweep_ * .6), (0, y0 + .008)], 4)
        flat(m, pts, dark, 0)
        flat(m, shrink(pts, .9, (.11, y0 + sweep_ * .9)), wing, .002)
        spot(m, .212, y0 - .006 + sweep_ * 1.5, .009, dark, .004)
    m.finish(ground=False, ao=0, sharp=180)
    m = Mesh(f"bug_{name}")
    m.ball(.025, (0, -.03, 0), body, scale=(1, 1.45, 1.1), sub=2, grad=.18)
    for i in range(7):
        m.ball(.0135 - .0006 * i, (0, .02 + i * .029, .002), body if i % 2 == 0 else dark, scale=(1, 1.35, 1), sub=2, grad=.15)
    m.ball(.02, (0, -.078, .004), body, sub=2, grad=.15)
    for s in (-1, 1):
        m.ball(.0135, (s * .014, -.085, .01), "#3a2f4a", sub=2, grad=.25)
    m.finish(ground=False, ao=0, sharp=180)


def build_bugs():
    brown = "#4a342c"
    butterfly("white", "#fffdf2", "#f1ead6", fur="#8f8a7c", dots=((.165, -.145, .022, "#6a6660"), (.12, -.085, .013, "#6a6660"), (.1, .06, .011, "#6a6660")))
    butterfly("lemon", "#ffe25a", "#f3c83a", "#fff09a", fur="#a88a3c", dots=((.1, -.085, .011, "#f08a3c"), (.085, .055, .011, "#f08a3c")))
    butterfly("blue", "#6fa8f0", "#f6f6ff", "#a9d0ff", fur="#5f6a86", size=.82, dots=tuple((.15 - .012 * i, .03 + .022 * i, .008, "#ef9a4a") for i in range(4)))
    butterfly("monarch", "#f08a34", brown, "#f7a64e", fur="#3c2c28", size=1.1,
              dots=((.18, -.148, .008, WHITE), (.19, -.118, .007, WHITE), (.162, -.158, .007, WHITE), (.155, .09, .006, WHITE), (.158, .065, .006, WHITE), (.13, .118, .006, WHITE), (.14, -.13, .012, "#ffd08a")))
    butterfly("peacock", "#c9503c", "#5a3a34", "#dd6b4a", fur="#5a3a34", size=1.08,
              dots=((.155, -.125, .027, "#f6d36a"), (.155, -.125, .018, "#4a6fc8"), (.157, -.127, .0085, "#22203a"), (.118, .08, .028, "#f3e3c0"), (.118, .08, .019, "#3f5cb0"), (.12, .082, .009, "#22203a")))
    butterfly("moon", "#bfe8c2", "#8fcaa6", "#dcf5d8", fur="#f5ecd8", size=1.2, tail=True, feather=True,
              dots=((.115, -.1, .014, "#f4dd90"), (.115, -.1, .0065, "#7a4a6a"), (.085, .06, .013, "#f4dd90"), (.085, .06, .006, "#7a4a6a")))
    dragonfly("dragon", "#3f9fae", "#2b6a86", "#dff6f4")
    butterfly("ember", "#d9583f", "#5a2c2a", "#f2a24a", fur="#8a4a3a", size=.95, feather=True,
              dots=((.15, -.125, .016, "#ffd27a"), (.15, -.125, .008, "#5a2c2a"), (.1, .07, .014, "#ffd27a"), (.1, .07, .007, "#5a2c2a")))

    # a ladybird: a red shell that is its wing, too
    m = Mesh("bug_lady_wing")
    dome = lambda a, b: Vector((.062 * sin(a) * cos(b), .078 * sin(a) * sin(b), .05 * cos(a)))
    for i in range(6):
        for j in range(8):
            a0, a1, b0, b1 = pi / 2 * i / 6, pi / 2 * (i + 1) / 6, -pi / 2 + pi * j / 8, -pi / 2 + pi * (j + 1) / 8
            q = [dome(a0, b0), dome(a1, b0), dome(a1, b1), dome(a0, b1)]
            m.raw(q if i else q[1:], lin("#e0503e") * (1.1 - .3 * i / 6), False, (q[0] + q[2]) / 2 + Vector((0, 0, .02)))
    for a, b, r in ((.75, .75, .014), (.95, -.55, .014), (1.25, .15, .011)):
        m.ball(r, dome(a, b), "#33262c", scale=(1, 1, .5), rot=(0, a, b), sub=2, grad=0)
    m.finish(ground=False, ao=0, sharp=180)
    m = Mesh("bug_lady")
    m.ball(.055, (0, .004, .004), "#4a3a40", scale=(1, 1.25, .5), sub=2, grad=.1)
    m.ball(.03, (0, -.082, .012), "#33262c", scale=(1.15, .9, .9), sub=2, grad=.15)
    for s in (-1, 1):
        m.ball(.0085, (s * .017, -.1, .024), WHITE, sub=1, grad=0)
        m.tube([(s * .01, -.1, .03), (s * .026, -.13, .045)], .0026, "#33262c", seg=4, grad=0)
        m.ball(.0052, (s * .026, -.13, .045), "#33262c", sub=1, grad=0)
        for y in (-.045, .005, .05):
            m.tube([(s * .04, y, 0), (s * .078, y * 1.2, -.018)], .0045, "#33262c", seg=4, grad=0)
    m.finish(ground=False, ao=0, sharp=180)

    # a firefly: the lantern at its end shines in the dark
    m = Mesh("bug_glow_wing")
    flat(m, smooth([(0, -.03), (.03, -.035), (.055, .0), (.05, .06), (.022, .085), (0, .07)], 4), "#7a5a48", 0)
    flat(m, shrink(smooth([(0, -.03), (.03, -.035), (.055, .0), (.05, .06), (.022, .085), (0, .07)], 4), .7, (.02, .01)), "#9a7458", .002)
    m.finish(ground=False, ao=0, sharp=180)
    m = Mesh("bug_glow")
    m.ball(.026, (0, -.03, 0), "#6a4a42", scale=(1, 1.3, .9), sub=2, grad=.15)
    m.ball(.02, (0, -.072, .002), "#e0785a", sub=2, grad=.1)
    m.ball(.031, (0, .05, -.006), "#f5ff9a", scale=(1, 1.5, .95), sub=2, grad=0, glow=True)
    for s in (-1, 1):
        m.ball(.0085, (s * .012, -.085, .008), "#2c2230", sub=1, grad=0)
        m.tube([(s * .006, -.086, .014), (s * .026, -.12, .03)], .0025, "#4a342c", seg=4, grad=0)
    m.finish(ground=False, ao=0, sharp=180)

    # a cricket, which sings
    m = Mesh("bug_song_wing")
    flat(m, smooth([(0, -.03), (.022, -.03), (.03, .02), (.024, .09), (.008, .12), (0, .115)], 4), "#a5cf5a", .03)
    m.finish(ground=False, ao=0, sharp=180)
    m = Mesh("bug_song")
    m.ball(.027, (0, .03, .0), "#6fa83e", scale=(1, 2.5, .95), sub=2, grad=.18)
    m.ball(.029, (0, -.055, .008), "#83bb4a", scale=(1, 1.1, 1.1), sub=2, grad=.15)
    for s in (-1, 1):
        m.ball(.0098, (s * .02, -.066, .02), "#2c2230", sub=1, grad=0)
        m.tube([(s * .01, -.08, .03), (s * .05, -.11, .09), (s * .1, -.07, .12)], .0026, "#4f7c2c", seg=4, smooth=3, grad=0)
        m.tube([(s * .024, .02, .0), (s * .06, .075, .075), (s * .072, .12, -.03), (s * .08, .1, -.036)], [.012, .0075, .005, .004], "#5f9636", seg=6, grad=.05)
        for y in (-.045, -.01):
            m.tube([(s * .02, y, -.01), (s * .052, y - .012, .004), (s * .062, y - .016, -.034)], .0045, "#5f9636", seg=5, grad=0)
    m.finish(ground=False, ao=0, sharp=180)

    # the bookworm among them: a moth in gold that comes to the lamps
    butterfly("gold", "#e9b85a", "#b07a3a", "#f6dc9a", fur="#c49a5e", size=.9, feather=True,
              dots=((.13, -.11, .015, "#8a5a30"), (.13, -.11, .007, "#fff0c0"), (.09, .065, .012, "#8a5a30")))


# ───────── around the fire ─────────
def build_fire():
    m = Mesh("marshstick")       # the grip is at the origin; the marshmallow goes on its far end, at y = -.74
    m.tube([(0, .1, 0), (.006, -.2, .004), (-.005, -.5, -.003), (0, -.78, 0)], [.014, .0125, .011, .006], WOOD, seg=7, smooth=3)
    m.tube([(.004, -.24, .004), (.04, -.29, .03)], [.007, .004], WOOD_D, seg=5)
    m.finish(ground=False, ao=0)

    m = Mesh("marshmallow")      # white, for the game to toast; its middle is at the origin
    m.cyl(.058, .058, .1, (0, .05, 0), "#ffffff", rot=(pi / 2, 0, 0), seg=18, bevel=.022, grad=.06)
    m.finish(ground=False, ao=0, sharp=180)

    m = Mesh("logseat")          # half a trunk, flat on top, on two short pieces; 1.5 m long, 0.42 m high
    L, R = .75, .2
    top = .42
    arc = [(R * cos(a), R * sin(a)) for a in [pi + pi * i / 12 for i in range(13)]]
    for (y0, z0), (y1, z1) in zip(arc, arc[1:]):
        for k in range(6):
            x0, x1 = -L + 2 * L * k / 6, -L + 2 * L * (k + 1) / 6
            m.raw([(x0, y0, top + z0), (x1, y0, top + z0), (x1, y1, top + z1), (x0, y1, top + z1)], jitter(lin(WOOD_D), .14), False, (0, y0 + y1, z0 + z1))
    for k in range(3):
        y0, y1 = -R + 2 * R * k / 3, -R + 2 * R * (k + 1) / 3
        m.raw([(-L, y0 + .004, top + .001), (L, y0 + .004, top + .001), (L, y1 - .004, top + .001), (-L, y1 - .004, top + .001)], jitter(lin(PALE), .05), False, (0, 0, 1))
    m.raw([(-L, -R, top), (L, -R, top), (L, R, top), (-L, R, top)], lin(WOOD_L) * .7, False, (0, 0, 1))
    for s in (-1, 1):
        for q, c in ((1, PALE), (.72, "#d3a56f"), (.44, PALE)):
            m.raw([(s * (L + .002 + (1 - q) * .004), y * q, top - .07 * (1 - q) + z * q) for y, z in arc], lin(c), False, (s, 0, 0))
        m.cyl(.1, .09, .3, (s * .5, -.16, .11), jitter(lin(WOOD_D), .08), rot=(-pi / 2, 0, 0), seg=10, bevel=.012)
    m.finish(rays=14)

    m = Mesh("firering")         # stones around the fire, and logs that lean on each other; the flames are drawn by the game
    for i in range(13):
        a = 2 * pi * i / 13
        m.ball(.15 * rnd.uniform(.85, 1.2), (.66 * cos(a), .66 * sin(a), .07), jitter(lin("#b9b2a6"), .12), scale=(1.1, .95, .75), rot=(0, 0, a), sub=2, bump=.18, grad=.16)
    m.cyl(.58, .56, .035, (0, 0, 0), "#5c4a44", seg=24)
    for i in range(6):
        a = 2 * pi * i / 6 + .2
        d = Vector((cos(a), sin(a), 0))
        m.tube([d * .44 + Vector((0, 0, .06)), d * .03 + Vector((0, 0, .46))], [.06, .045], jitter(lin(WOOD_D if i % 2 else WOOD), .1), seg=8)
    for i in range(9):
        a, r = rnd.uniform(0, 2 * pi), rnd.uniform(.05, .38)
        m.ball(.045, (r * cos(a), r * sin(a), .045), "#ff8a3c", scale=(1.2, 1, .6), sub=1, grad=0, glow=True)
    m.finish(rays=14)


# ───────── rockets ─────────
def build_rockets():
    def one(m, x, y, z, color, tip, k=1.0, lean=(0, 0)):
        M = T((x, y, z), (lean[0], lean[1], 0))
        p = lambda q: M @ Vector(q)
        m.tube([p((0, 0, -.34 * k)), p((0, 0, .1 * k))], .0085 * k, WOOD_L, seg=6, grad=0)
        for i in range(5):
            m.tube([p((.0, .035 * k, (.0 + .052 * i) * k)), p((0, .035 * k, (.052 * (i + 1)) * k))], .042 * k, color if i % 2 == 0 else CREAM, seg=12, grad=0)
        m.tube([p((0, .035 * k, .26 * k)), p((0, .035 * k, .3 * k)), p((0, .035 * k, .375 * k))], [.058 * k, .04 * k, .003], tip, seg=12, grad=.05)
        m.tube([p((0, .035 * k, .0)), p((.012, .03 * k, -.05 * k)), p((.0, .05 * k, -.085 * k))], .0045 * k, "#7a6a5a", seg=4, smooth=2, grad=0)
    m = Mesh("rocket")           # its tail is at the origin, it points up
    one(m, 0, 0, .34, CORAL, GOLD)
    m.finish(ground=False, ao=0)

    m = Mesh("rocketbox")        # a crate full of them, with a slate that says so
    w, d, h = .5, .36, .42
    for z in (.07, .2, .33):
        for s in (-1, 1):
            m.box((w * 2, .035, .105), (0, s * d, z), jitter(lin(WOOD_L), .07), bevel=.008, seg=1)
            m.box((.035, d * 2, .105), (s * w, 0, z), jitter(lin(WOOD_L), .07), bevel=.008, seg=1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.box((.06, .06, h), (sx * (w - .01), sy * (d - .01), h / 2), WOOD, bevel=.01, seg=1)
    m.box((w * 1.9, d * 1.9, .04), (0, 0, .16), STRAW := "#f2cd6a", bevel=.01, seg=1)
    sets = [(CORAL, GOLD), (TEAL, CORAL), ("#8f78c8", GOLD), ("#f2bd4a", TEAL), ("#6fa85a", CORAL), (CORAL, TEAL), ("#5b93cf", GOLD)]
    for i, (x, y) in enumerate(((-.34, .12), (-.12, .17), (.12, .14), (.34, .16), (-.24, -.12), (0, -.14), (.25, -.1))):
        one(m, x, y, .5, *sets[i], k=1.15, lean=(rnd.uniform(-.12, .12), rnd.uniform(-.14, .14)))
    # the slate leans against the front
    m.box((.46, .03, .34), (0, -.47, .18), WOOD, rot=(-.22, 0, 0), bevel=.012, seg=1)
    m.box((.39, .03, .27), (0, -.482, .18), "#4b5a56", rot=(-.22, 0, 0), bevel=.006, seg=1)
    for i in range(8):
        a = 2 * pi * i / 8
        m.tube([(.035 * cos(a), -.502 + .035 * sin(a) * .22, .18 + .035 * sin(a)), (.1 * cos(a), -.502 + .1 * sin(a) * .22, .18 + .1 * sin(a))], .0065, [CREAM, "#ffd27a"][i % 2], seg=4, grad=0)
    m.finish(rays=14)


# ───────── the ribbon run ─────────
def build_run():
    m = Mesh("flowerhoop")       # one runs through it; its flowers take the colour of "roof"
    R, z = .98, 1.12
    hoop(m, (0, 0, z), R, .05, WOOD_L, 'Y', 40, 8)
    for s in (-1, 1):
        m.tube([(s * .5, 0, z - R * .86), (s * .62, 0, .1), (s * .66, 0, 0)], .045, WOOD, seg=8)
        m.box((.14, .62, .07), (s * .66, 0, .035), WOOD_D, bevel=.02, seg=1)
    # a garland all the way round, as thick as an arm: one sees it from both sides, and a little from the edge as well
    for i in range(34):
        a = 2 * pi * i / 34 + .05
        if -2.05 < math.atan2(sin(a), cos(a)) < -1.1:
            continue
        p = Vector((R * cos(a), 0, z + R * sin(a)))
        for s in (-1, 1):
            tuft(m, p + Vector((0, s * .03, 0)), .17, LEAF if (i + s) % 3 else LEAF_L, 4, .8)
        if i % 2 == 0:
            k = 1.15 if i % 4 else .92
            for j in range(5):
                b = 2 * pi * j / 5 + a
                m.ball(.088 * k, p + Vector((cos(b) * .1 * k, 0, sin(b) * .1 * k)), "#fff6e6" if i % 6 == 0 else grey(.97), scale=(1, 1.15, 1), sub=2, grad=.1, glow=False if i % 6 == 0 else "roof")
            for s in (-1, 1):
                m.ball(.062 * k, p + Vector((0, s * .088 * k, 0)), "#ffc93f", scale=(1, .6, 1), sub=1, grad=0)
    m.finish(rays=10)

    m = Mesh("runpost")          # where it begins: a board with a watch, under a ribbon
    post(m, 0, 0, 0, 1.75, .055, WOOD_L, CORAL)
    m.box((.74, .07, .56), (0, -.07, 1.18), WOOD, bevel=.03, seg=2)
    m.box((.64, .03, .46), (0, -.11, 1.18), CREAM, bevel=.015, seg=1)
    hoop(m, (0, -.14, 1.16), .15, .02, GOLD, 'Y', 28, 6)
    m.cyl(.145, .145, .02, (0, -.125, 1.16), WHITE, rot=(pi / 2, 0, 0), seg=26)
    m.box((.05, .035, .05), (0, -.14, 1.345), GOLD, bevel=.01, seg=1)
    m.tube([(0, -.158, 1.16), (0, -.158, 1.26)], .0085, IRON, seg=5, grad=0)
    m.tube([(0, -.158, 1.16), (.065, -.158, 1.18)], .0085, CORAL, seg=5, grad=0)
    for s, c in ((-1, CORAL), (1, TEAL)):
        m.tube([(0, 0, 1.68), (s * .2, -.03, 1.6), (s * .42, -.02, 1.64), (s * .62, .02, 1.5)], [.03, .034, .034, .012], c, seg=6, smooth=4)
    tuft(m, (0, 0, 0), .24, LEAF, 9, .9)
    for i in range(5):
        a = 2 * pi * i / 5 + .5
        daisy(m, (.17 * cos(a), .17 * sin(a), .13), .06, [CREAM, "#ffb3cc", "#ffe28a"][i % 3], n=6)
    m.finish(rays=14)


# ───────── the seed stand on the farm ─────────
def build_seedstand():
    m = Mesh("seedstand")        # 2.5 m wide; "roof" is the dark stripe of its awning
    w = 1.12
    # the counter: planks, a top with a round edge, and a rail of pale wood
    for i in range(7):
        x = -w + .16 + i * (2 * w - .32) / 6
        m.box((.3, .05, .74), (x, -.3, .4), jitter(lin("#7fae6a"), .07), bevel=.012, seg=1)
    for s in (-1, 1):
        m.box((.05, .58, .74), (s * (w - .02), -.02, .4), jitter(lin("#7fae6a"), .07), bevel=.012, seg=1)
        m.box((.09, .09, .8), (s * (w - .03), -.3, .4), WOOD_L, bevel=.02, seg=1)
    cushion(m, w * 2 + .16, .74, .07, (0, -.03, .78), PALE, .05)
    # the back: four posts, a wall of boards and two shelves
    for s in (-1, 1):
        m.box((.08, .08, 2.15), (s * (w - .02), .36, 1.075), WOOD, bevel=.016, seg=1)
        m.box((.07, .07, 1.25), (s * (w - .02), -.36, 1.45), WOOD, bevel=.016, seg=1)
    for i in range(6):
        m.box((2 * w - .1, .035, .2), (0, .39, .95 + i * .205), jitter(lin(WOOD_L), .06), bevel=.008, seg=1)
    for z in (1.22, 1.62):
        m.box((2 * w - .1, .2, .035), (0, .28, z), WOOD, bevel=.01, seg=1)
    # packets of seeds, each with its picture
    kinds = [("#f08a3c", "#fff0d8"), ("#e0503e", "#ffe3e0"), ("#e8b84a", "#fff6d8"), ("#e8863a", "#f0e6c8"), ("#d86f9a", "#ffeef5"), ("#7f9fe0", "#eef4ff")]
    for r, z in enumerate((1.24, 1.64)):
        for i in range(9):
            c, paper = kinds[(i // 2 + r * 2) % 6]
            x, q = -.88 + i * .22, rnd.uniform(-.06, .06)
            m.box((.15, .03, .21), (x, .25, z + .112), paper, rot=(-.16, q, 0), bevel=.006, seg=1)
            m.ball(.036, (x, .222, z + .1), c, scale=(1, .35, 1.1), sub=2, grad=.05)
            m.box((.15, .034, .045), (x, .268, z + .2), c, rot=(-.16, q, 0), bevel=.004, seg=1)
    # on the counter: seedlings in a tray, the tin for the coins, and a little bell
    m.box((.66, .32, .07), (-.66, -.1, .885), WOOD, bevel=.012, seg=1)
    for i in range(8):
        x, y = -.9 + (i % 4) * .16, -.18 + (i // 4) * .15
        m.cyl(.045, .058, .07, (x, y, .9), "#c9764e", seg=9)
        tuft(m, (x, y, .965), .1, LEAF_L if i % 3 else LEAF, 5, .7)
    m.cyl(.1, .1, .17, (.1, -.14, .85), TEAL, seg=18, bevel=.012)
    m.cyl(.106, .106, .035, (.1, -.14, 1.015), GOLD, seg=18, bevel=.01)
    m.box((.075, .018, .012), (.1, -.14, 1.053), "#4a342c", bevel=0)
    m.cyl(.045, .045, .008, (.1, -.245, .94), GOLD, rot=(pi / 2, 0, 0), seg=14)
    # a basket with carrots, for the picture of it
    basket(m, .42, .3, .15, (.66, -.1, .85))
    for i in range(7):
        x, y = .5 + (i % 4) * .1, -.17 + (i // 4) * .12
        m.cyl(.034, .012, .2, (x, y, .99), "#f08a3c", rot=(.25 * (1 if i % 2 else -1), pi - .3, 0), seg=8)
        tuft(m, (x, y, 1.0), .085, LEAF, 4, .5)
    # sacks in front of it: sugar and wheat
    for x, y, c, s in ((1.02, -.62, SACK, 1), (1.36, -.34, "#e9dcc2", .86), (-1.3, -.44, SACK, .92)):
        m.lathe([(.17 * s, 0), (.235 * s, .06 * s), (.24 * s, .22 * s), (.18 * s, .36 * s), (.1 * s, .41 * s), (.15 * s, .48 * s), (.13 * s, .5 * s)], c, loc=(x, y, 0), seg=14, grad=.14)
        hoop(m, (x, y, .41 * s), .105 * s, .016 * s, CORAL, 'Z', 14, 5)
    for i in range(9):
        a = 2 * pi * i / 9
        m.tube([(-1.3 + .05 * cos(a), -.44 + .05 * sin(a), .44), (-1.3 + .13 * cos(a), -.44 + .13 * sin(a), .72)], .008, "#e6b64a", seg=4, grad=.1)
        m.ball(.026, (-1.3 + .14 * cos(a), -.44 + .14 * sin(a), .74), "#f0c65a", scale=(.8, .8, 1.9), sub=1, grad=.1)
    # the awning, and the board above it: a sprout
    canopy_arc(m, 1.2, 2.56, 2.02, .2, 8, grey(.95), CREAM, cy=-.06, along='X')
    m.box((.84, .07, .42), (0, -.52, 2.42), WOOD, bevel=.05, seg=2)
    m.box((.74, .04, .32), (0, -.555, 2.42), CREAM, bevel=.03, seg=1)
    for s in (-1, 1):
        m.tube([(s * .3, -.5, 2.1), (s * .3, -.5, 2.25)], .018, WOOD_D, seg=6)
        pts = [(0, 0), (s * .06, .05), (s * .15, .07), (s * .19, .13), (s * .11, .14), (s * .03, .08)]
        m.poly(pts if s > 0 else pts[::-1], .025, LEAF if s > 0 else LEAF_L, (0, -.58, 2.38))
    m.tube([(0, -.58, 2.28), (0, -.58, 2.4)], .014, LEAF_D, seg=6)
    lamp(m, (-1.02, -.5, 1.98), .1, IRON); lamp(m, (1.02, -.5, 1.98), .1, IRON)
    m.finish(rays=18)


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
    build_ball(); build_net(); build_bugs(); build_fire(); build_rockets(); build_run(); build_seedstand()
    scene.view_layers[0].update()
    kw = dict(filepath=OUT, export_format='GLB', use_active_scene=True, export_yup=True, export_apply=False,
              export_texcoords=False, export_animations=False, export_skins=False, export_morph=False,
              export_vertex_color='ACTIVE', export_extras=True, export_all_vertex_colors=False)
    with bpy.context.temp_override(scene=scene, view_layer=scene.view_layers[0]):
        bpy.ops.export_scene.gltf(**kw)
    tris = {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in scene.objects if o.type == 'MESH'}
    return {"objects": len(tris), "total": sum(tris.values()), "tris": tris, "bytes": os.path.getsize(OUT)}


result = run()
if bpy.app.background:
    print(result)
