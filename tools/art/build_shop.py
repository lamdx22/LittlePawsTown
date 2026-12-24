# Behind the counter: what stands on it at the tea stand, the flower cart and the cake table, and those three places in town.
# Builds them into tools/art/shop.raw.glb; `npm run art:pack-shop` compresses that to src/assets/shop.glb.
#
# It borrows the helpers of build_city.py and works in its own scene, "LittlePawsShop".
#
# These are seen from close by, a few at a time, so they are rounder than the houses. Paints named "roof" and "wall" are
# left white for the game to tint. They face -Y and stand on z = 0, unless a comment says otherwise. 1 unit = 1 metre.

import bpy, math, os, random
from mathutils import Vector, Matrix

ROOT = globals().get("LPT_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CITY = {"__name__": "lpt_city", "__file__": os.path.join(ROOT, "tools", "art", "build_city.py"), "LPT_ROOT": ROOT, "LPT_RUN": False}
exec(compile(open(CITY["__file__"], encoding="utf8").read(), "build_city.py", "exec"), CITY)
Mesh, HELP, lin, T, merge, jitter, grey, awning = (CITY[k] for k in ("Mesh", "HELP", "lin", "T", "merge", "jitter", "grey", "awning"))
berry = HELP["berry"]
hoop, stack, cartwheel, double, daisy, tuft, canopy_arc, basket, rrect = (CITY[k] for k in ("hoop", "stack", "cartwheel", "double", "daisy", "tuft", "canopy_arc", "basket", "rrect"))
OUT = os.path.join(ROOT, "tools", "art", "shop.raw.glb")
SCENE = "LittlePawsShop"
rnd = random.Random(51)
HELP["rnd"] = rnd
CITY["rnd"] = rnd
pi, sin, cos = math.pi, math.sin, math.cos

WOOD, WOOD_D, WOOD_L, PALE = "#8a5a35", "#5f3d27", "#b98350", "#e2b987"
CREAM, WHITE, IRON, GOLD = "#fff4dc", "#fffaf0", "#3d4a4c", "#f0b83e"
LEAF, LEAF_D, LEAF_L = "#569a38", "#2a6f4a", "#9fcb46"
CORAL, TEAL, PINK, PLUM, BLUE = "#f2715c", "#4fa39b", "#ff9fbd", "#8a63b8", "#5a9fd0"
CHOC = "#5a3120"


def paw(m, x, y, z, r, color, rot=(0, 0, 0), flat=.25):
    """A paw print on a wall that faces -Y."""
    t = Mesh("t")
    t.ball(r, (0, 0, -r * .25), color, scale=(1.1, flat, .85), sub=2, grad=0)
    for a in (-.95, -.33, .33, .95):
        t.ball(r * .4, (r * 1.25 * sin(a), 0, -r * .25 + r * 1.25 * cos(a)), color, scale=(1, flat * 2, 1.15), sub=1, grad=0)
    merge(m, t, T((x, y, z), rot))


def ring(r, z, n=24):
    return [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), z) for i in range(n + 1)]


def leaf(m, base, tip, w, color, cup=.12):
    """One leaf from `base` to `tip`."""
    a, b = Vector(base), Vector(tip)
    d = b - a
    side = d.cross(Vector((0, 0, 1)))
    side = (side if side.length > 1e-4 else Vector((1, 0, 0))).normalized() * w
    mid, up = a + d * .45, Vector((0, 0, cup * d.length))
    c = lin(color)
    m.raw([a, mid - side + up, b, mid], c * .92, False)
    m.raw([a, mid, b, mid + side + up], c * 1.05, False)
    m.raw([a, mid, b, mid - side + up], c * .8, False)
    m.raw([a, mid + side + up, b, mid], c * .85, False)


# ─────────────────────────────── the counter ───────────────────────────────
def build_counter():
    m = Mesh("shopcounter")      # its top is at z = 0
    n = 7
    for i in range(n):
        y = -.62 + 1.24 * (i + .5) / n
        x = -2.7
        while x < 2.7:
            w = min(rnd.uniform(.9, 1.7), 2.7 - x)
            m.box((w - .012, 1.24 / n - .01, .07), (x + w / 2, y, -.035), jitter(lin(PALE), .07), bevel=.012, seg=1, grad=.03)
            x += w
    m.box((5.5, .09, .14), (0, .66, -.05), WOOD_L, bevel=.02, seg=1, grad=.05)
    m.box((5.5, .09, .14), (0, -.66, -.05), WOOD_L, bevel=.02, seg=1, grad=.05)
    m.bx((5.4, 1.2, .7), (0, 0, -.42), WOOD)
    m.finish(ground=False, ao=.4)

    m = Mesh("runner")           # a cloth under the cup, in any colour
    m.box((1.0, .84, .012), (0, 0, .006), grey(.95), bevel=.005, seg=1, glow="roof", grad=0)
    for s in (-1, 1):
        m.box((.05, .84, .014), (s * .42, 0, .008), "#fffaf0", bevel=0, grad=0)
        for i in range(12):
            m.box((.05, .028, .01), (s * .52, -.385 + i * .07, .006), "#fffaf0", bevel=0, grad=0)
    m.finish(ground=False, ao=.2)

    m = Mesh("valance")          # what hangs over the customer; its lower edge is at z = 0
    k = 18
    for i in range(k):
        x = -2.7 + 5.4 * (i + .5) / k
        kind, col = ("roof", grey(.92)) if i % 2 == 0 else (False, lin("#fff8ea"))
        w = 5.4 / k
        m.poly([(-w / 2, 0), (-w * .32, -.1), (0, -.14), (w * .32, -.1), (w / 2, 0), (w / 2, .7), (-w / 2, .7)], .03, col, (x, 0, 0), glow=kind, grad=.03)
    m.tube([(-2.7, -.03, .02), (2.7, -.03, .02)], .022, GOLD, seg=6)
    m.finish(ground=False, ao=.2)

    m = Mesh("shoppost")
    m.box((.11, .11, 2.6), (0, 0, 1.3), WOOD_L, bevel=.02, seg=1)
    for i in range(16):
        a = i * 1.05
        m.ball(.05 + .02 * (i % 3), (.08 * cos(a), .08 * sin(a), .3 + i * .13), jitter(lin(rnd.choice([LEAF, LEAF_L, LEAF_D])), .1), sub=1, scale=(1, 1, .8))
        if i % 3 == 0:
            m.ball(.035, (.12 * cos(a + .7), .12 * sin(a + .7), .33 + i * .13), rnd.choice([PINK, "#ffffff", "#ffd75c"]), sub=1)
    m.finish(ground=False)

    m = Mesh("tipjar")
    m.lathe([(.075, 0), (.095, .015), (.1, .09), (.09, .15), (.07, .17), (.078, .185), (.085, .19), (.07, .19), (.05, .12), (.01, .11)], "#cfe9ea", seg=20, grad=.06)
    m.box((.12, .012, .07), (0, -.098, .08), "#fff8ea", bevel=.004, seg=1)
    paw(m, 0, -.106, .08, .017, CORAL)
    for i in range(6):
        a = i * 2.2
        m.cyl(.028, .028, .008, (.035 * cos(a), .035 * sin(a), .115 + i * .006), GOLD, seg=10, rot=(rnd.uniform(-.4, .4), rnd.uniform(-.4, .4), 0))
    m.finish(ao=.4)

    m = Mesh("napkin")           # Pip's: a clock with the four circled
    m.box((.26, .26, .008), (0, 0, .006), "#fffdf6", bevel=.003, seg=1, grad=0)
    m.box((.262, .262, .004), (.012, -.01, .002), "#ffe3ec", rot=(0, 0, .12), bevel=0, grad=0)
    m.tube(ring(.09, .012), .004, "#4b5f86", seg=4, grad=0)
    for i in range(12):
        a = pi / 6 * i
        m.ball(.006, (.075 * sin(a), .075 * cos(a), .012), "#4b5f86", sub=1, grad=0, scale=(1, 1, .4))
    for a, l in ((2 * pi / 3, .045), (0, .065)):
        m.tube([(0, 0, .013), (l * sin(a), l * cos(a), .013)], .004, "#4b5f86", seg=4, grad=0)
    a = 2 * pi / 3
    m.tube([(p[0] + .078 * sin(a), p[1] + .078 * cos(a), .014) for p in ring(.024, 0, 12)], .004, "#e2503f", seg=4, grad=0)
    m.finish(ground=False, ao=0)


# ─────────────────────────────── tea ───────────────────────────────
def build_tea():
    m = Mesh("teapot")           # spout to +X, in Clover's knitted cosy
    m.lathe([(.1, 0), (.15, .02), (.185, .09), (.18, .17), (.13, .235), (.09, .25), (.02, .252)], WHITE, seg=28, grad=.08)
    m.tube([(.15, 0, .08), (.235, 0, .12), (.255, 0, .2), (.31, 0, .245)], [.045, .036, .028, .024], WHITE, seg=12, smooth=5, grad=.05)
    m.tube([(-.15, 0, .2), (-.25, 0, .21), (-.27, 0, .11), (-.16, 0, .06)], .02, WHITE, seg=10, smooth=5, grad=.05)
    m.lathe([(.155, .022), (.186, .06), (.19, .11), (.183, .17), (.15, .215), (.12, .235)], lin(CORAL) * .8, seg=28, grad=.05)
    # rows of stitches
    for j in range(7):
        z = .035 + j * .027
        r = [.168, .183, .19, .19, .185, .172, .152][j]
        k = 22
        for i in range(k):
            a = 2 * pi * (i + .5 * (j % 2)) / k
            if abs(math.atan2(sin(a), cos(a))) < .2 and 1 <= j <= 4:
                continue
            c = [CORAL, "#fff3e0", CORAL, "#ffd27a", CORAL, "#fff3e0", CORAL][j]
            m.ball(.032, (r * cos(a), r * sin(a), z), jitter(lin(c), .05), scale=(.6, .85, .6), rot=(0, 0, a), sub=1, grad=.08)
    m.lathe([(.1, .238), (.105, .25), (.075, .285), (.02, .3)], WHITE, seg=22, grad=.05)
    for i in range(26):
        d = Vector((rnd.gauss(0, 1), rnd.gauss(0, 1), rnd.gauss(0, 1))).normalized()
        m.ball(.02, Vector((0, 0, .335)) + d * .03, jitter(lin("#ffd27a"), .08), sub=1, grad=.05)
    m.finish(ao=.35)

    m = Mesh("milkjug")          # spout to -X
    m.lathe([(.075, 0), (.1, .015), (.115, .08), (.1, .17), (.078, .22), (.088, .27), (.078, .268), (.065, .2), (.01, .19)], "#eef6fb", seg=26, grad=.08)
    m.poly([(0, 0), (-.045, .035), (0, .05)], .07, "#eef6fb", (-.075, 0, .222), bevel=.01, grad=.02)
    m.tube([(.08, 0, .23), (.17, 0, .22), (.175, 0, .11), (.1, 0, .07)], .016, "#eef6fb", seg=10, smooth=5, grad=.04)
    m.tube(ring(.104, .15), .008, BLUE, seg=6, grad=0)
    m.cyl(.066, .066, .004, (0, 0, .215), "#fffdf5", seg=20)
    for x, z in ((-.03, .09), (.035, .07), (.0, .115)):      # a cow's spots
        m.ball(.025, (x, -.107, z), BLUE, scale=(1.2, .2, .9), sub=2, grad=0)
    m.finish(ao=.35)

    m = Mesh("honeypot")
    m.lathe([(.075, 0), (.11, .02), (.12, .08), (.1, .15), (.08, .165), (.09, .18), (.09, .195), (.03, .197)], "#f0a93a", seg=24, grad=.12)
    m.lathe([(.075, .185), (.078, .2), (.01, .204)], "#ffcf57", seg=20, grad=0)
    m.box((.13, .012, .07), (0, -.118, .085), "#fff3d8", bevel=.004, seg=1, rot=(-.03, 0, 0))
    for a in (0, 1, 2):
        m.box((.05, .008, .012), (0, -.127, .068 + a * .017), "#c98326", bevel=0)
    m.tube([(.0, 0, .17), (.09, 0, .34)], .009, WOOD_L, seg=8)
    for i in range(4):
        m.ball(.026 - abs(i - 1.5) * .003, (.012 + .0085 * i * 1.2, 0, .19 + i * .022), WOOD_L, scale=(1, 1, .38), rot=(0, .49, 0), sub=2)
    m.finish(ao=.35)

    m = Mesh("mintpot")
    m.lathe([(.07, 0), (.095, .1), (.105, .105), (.105, .13), (.09, .13), (.085, .11), (.01, .11)], "#c96f4e", seg=20)
    m.cyl(.086, .086, .004, (0, 0, .11), "#5b3b29", seg=16)
    for i in range(30):
        a, r, h = i * 2.4, .018 * math.sqrt(i), .19 + rnd.uniform(0, .1) - .012 * math.sqrt(i)
        p = Vector((r * cos(a), r * sin(a), h))
        leaf(m, p, p + Vector((.075 * cos(a), .075 * sin(a), .03 + rnd.uniform(-.02, .03))), .03, rnd.choice(["#4fae5b", "#6cc46c", "#3f9a55"]), cup=.25)
    m.finish(ao=.4)

    m = Mesh("mintleaf")         # origin in the middle
    leaf(m, (-.05, 0, 0), (.05, 0, .01), .028, "#5cc06a", cup=.2)
    m.finish(ground=False, ao=0)

    def bowl(name, col, r=.16):
        q = Mesh(name)
        q.lathe([(r * .5, 0), (r * .55, .015), (r * .85, .06), (r, .11), (r * 1.03, .118), (r * .97, .118), (r * .8, .07), (.01, .055)], col, seg=26, grad=.08)
        return q
    m = bowl("berrybowl", "#fff6ea")
    m.tube(ring(.163, .1), .006, "#ff8fa8", seg=5, grad=0)
    for i in range(13):
        a, r = i * 2.4, .035 * math.sqrt(i)
        berry(m, (r * cos(a), r * sin(a), .16 - .25 * r + rnd.uniform(-.01, .01)), .62, (rnd.uniform(-.9, .9), rnd.uniform(-.9, .9), rnd.uniform(0, 6)))
    m.finish(ao=.4)

    m = Mesh("icebox")
    for i in range(14):
        a = 2 * pi * i / 14
        m.box((.072, .02, .17), (.15 * cos(a), .15 * sin(a), .085), jitter(lin(WOOD_L), .1), rot=(0, 0, a + pi / 2), bevel=.005, seg=1)
    for z in (.04, .13):
        m.tube(ring(.163, z, 20), .009, IRON, seg=6)
    m.cyl(.14, .14, .01, (0, 0, .1), "#cfeaf5", seg=16)
    for i in range(11):
        a, r = i * 2.4, .032 * math.sqrt(i)
        m.box((.075, .075, .075), (r * cos(a), r * sin(a), .15 - .3 * r + rnd.uniform(-.01, .015)), jitter(lin("#d9f3ff"), .05), rot=(rnd.uniform(0, 1.5), rnd.uniform(0, 1.5), 0), bevel=.012, seg=1, grad=.12)
    m.finish(ao=.3)

    m = bowl("pearlbowl", "#6bb0ae")
    for i in range(46):
        a, r = i * 2.4, .0195 * math.sqrt(i)
        m.ball(.021, (r * cos(a), r * sin(a), .125 - .2 * r + rnd.uniform(-.004, .006)), jitter(lin("#4a2a22"), .2), sub=1, grad=.35)
    m.tube([(.03, -.03, .13), (.2, -.1, .22)], .011, WOOD_L, seg=7)
    m.ball(.04, (.02, -.025, .135), WOOD_L, scale=(1.2, 1, .5), rot=(0, -.35, -.4), sub=2)
    m.finish(ao=.4)

    m = Mesh("cuplid")           # sits on the rim of the cup: z = 0 is the rim
    m.lathe([(.158, -.02), (.162, -.012), (.162, .01), (.15, .018), (.12, .05), (.07, .068), (.02, .07), (.018, .062)], "#ffffff", seg=30, grad=.05)
    m.finish(ground=False, ao=.15)
    m = Mesh("lidstack")
    for i in range(5):
        m.lathe([(.15, 0), (.158, .008), (.158, .026), (.146, .03)], [lin("#ffffff"), lin("#ffe1ea")][i % 2], loc=(rnd.uniform(-.006, .006), rnd.uniform(-.006, .006), i * .03), seg=26, grad=.05)
    m.lathe([(.158, .15), (.162, .158), (.162, .178), (.15, .186), (.12, .218), (.07, .236), (.02, .238)], "#ffffff", seg=30, grad=.05)
    m.finish(ao=.3)

    for name, r, cols, n in (("thinstraws", .0085, [CORAL, "#ffffff", TEAL, "#ffd75c"], 12), ("widestraws", .02, [PLUM, "#ffd75c", TEAL], 7)):
        m = Mesh(name)
        m.lathe([(.07, 0), (.085, .01), (.09, .2), (.082, .2), (.07, .05), (.01, .04)], "#fff1dc", seg=22, grad=.06)
        m.tube(ring(.09, .17), .007, CORAL if n == 12 else PLUM, seg=5, grad=0)
        for i in range(n):
            a, q = i * 2.4, (.018 if n == 12 else .027) * math.sqrt(i + .3)
            p = Vector((q * cos(a), q * sin(a), .05))
            m.tube([p, p + Vector((q * cos(a) * .5, q * sin(a) * .5, .3 + rnd.uniform(0, .05)))], r, cols[i % len(cols)], seg=8, grad=.03)
        m.finish(ao=.35)
    for name, r, c in (("thinstraw", .0095, CORAL), ("widestraw", .022, PLUM)):
        m = Mesh(name)           # it goes from z = 0 at the bottom of the cup to .46
        for i in range(9):
            m.cyl(r, r, .46 / 9, (0, 0, .46 / 9 * i), c if i % 2 == 0 else "#ffffff", seg=12, grad=0)
        m.finish(ground=False, ao=0)


# ─────────────────────────────── flowers ───────────────────────────────
STEM = .5       # the bloom sits this high


def petals(m, c, r, n, col, w=.55, lift=.2, z=0.0, turn=0.0, back=.86):
    """`n` rounded petals around `c`."""
    k = lin(col) if isinstance(col, str) else col
    for i in range(n):
        a = 2 * pi * i / n + turn
        d, s = Vector((cos(a), sin(a), 0)), Vector((-sin(a), cos(a), 0))
        ww = pi * r / n * w * 2
        o = Vector(c) + Vector((0, 0, z))
        pts = [o + d * r * .12, o + d * r * .55 - s * ww + Vector((0, 0, r * lift * .5)), o + d * r * .92 - s * ww * .6 + Vector((0, 0, r * lift)), o + d * r * 1.02 + Vector((0, 0, r * lift)), o + d * r * .92 + s * ww * .6 + Vector((0, 0, r * lift)), o + d * r * .55 + s * ww + Vector((0, 0, r * lift * .5))]
        q = k * rnd.uniform(.95, 1.05)
        m.raw(pts, q, False, (0, 0, 1))
        m.raw([p - Vector((0, 0, .003)) for p in pts], q * back, False, (0, 0, -1))


def stem(m, leaves=2, col=LEAF, bend=.02, top=STEM):
    m.tube([(0, 0, 0), (bend, 0, top * .5), (0, 0, top)], [.009, .008, .008], col, seg=6, smooth=4, grad=.05)
    for i in range(leaves):
        a = 1 + i * 2.7
        z = .16 + i * .12
        leaf(m, (bend * .8, 0, z), (bend + .1 * cos(a), .1 * sin(a), z + .07), .026, LEAF if i % 2 else LEAF_L, cup=.15)


def build_flowers():
    top = (0, 0, STEM)
    m = Mesh("fl_mum")           # the yellow ones Pip's mother loves
    stem(m)
    for j, (r, n, z, l) in enumerate(((.115, 18, 0, .12), (.1, 16, .012, .3), (.08, 13, .024, .6), (.055, 10, .034, 1.0), (.03, 7, .042, 1.6))):
        petals(m, top, r, n, ["#f7b51e", "#fbc22c", "#ffce3d", "#ffd850", "#ffe06a"][j], w=.62, lift=l, z=z, turn=j * .2)
    m.ball(.03, (0, 0, STEM - .01), LEAF, scale=(1, 1, .6), sub=1)
    m.finish(ground=False, ao=.3)

    m = Mesh("fl_sun")
    stem(m, 2, LEAF, .015)
    petals(m, top, .125, 14, "#ffb91f", w=.6, lift=.14)
    petals(m, top, .11, 14, "#ffcb3d", w=.55, lift=.24, z=.006, turn=.22)
    m.ball(.052, (0, 0, STEM + .012), "#7a4524", scale=(1, 1, .45), sub=2, grad=.3)
    for i in range(16):
        a, r = i * 2.4, .011 * math.sqrt(i)
        m.ball(.0075, (r * cos(a), r * sin(a), STEM + .036 - r * .12), "#c07b34", sub=1)
    m.finish(ground=False, ao=.3)

    m = Mesh("fl_daisy")
    stem(m, 2, LEAF, -.02)
    petals(m, top, .1, 15, "#ffffff", w=.55, lift=.12)
    petals(m, top, .088, 15, "#fff8f0", w=.5, lift=.24, z=.006, turn=.2)
    m.ball(.032, (0, 0, STEM + .012), "#ffc93a", scale=(1, 1, .6), sub=2, grad=.2)
    m.finish(ground=False, ao=.25)

    m = Mesh("fl_rose")
    stem(m, 3, LEAF_D, .02)
    for j, (r, n, l, z) in enumerate(((.098, 6, .5, 0), (.082, 5, .95, .008), (.062, 5, 1.6, .014), (.042, 4, 2.5, .018), (.024, 3, 4.2, .02))):
        petals(m, top, r, n, ["#ff9fc0", "#ff8bb2", "#f978a4", "#ee6595", "#dc5185"][j], w=.92, lift=l, z=z, turn=j * .5, back=.9)
    m.ball(.03, (0, 0, STEM), LEAF_D, scale=(1, 1, .7), sub=1)
    m.finish(ground=False, ao=.35)

    m = Mesh("fl_tulip")
    stem(m, 0, LEAF, .01)
    for a in (0, 2.6):
        leaf(m, (0, 0, .04), (.09 * cos(a), .09 * sin(a), .34), .03, LEAF_L, cup=.02)
    for i in range(6):
        a = 2 * pi * i / 6
        m.ball(.052, (.03 * cos(a), .03 * sin(a), STEM + .052 + (i % 2) * .006), "#ff6a4d" if i % 2 else "#ff8560", scale=(.62, .95, 1.35), rot=(0, .13, a), sub=2, grad=.12)
    m.finish(ground=False, ao=.3)

    m = Mesh("fl_lavender")
    stem(m, 2, "#7fae6a", .015, STEM + .02)
    for j in range(9):
        z, r = STEM - .06 + j * .022, .026 * (1 - j / 13)
        for i in range(5):
            a = 2 * pi * i / 5 + j * .6
            m.ball(.0165, (r * cos(a), r * sin(a), z), jitter(lin("#9a7be0" if (i + j) % 2 else "#b79bf0"), .08), sub=1, scale=(1, 1, 1.25))
    m.finish(ground=False, ao=.25)

    m = Mesh("fl_blue")
    stem(m, 2, LEAF, -.015)
    petals(m, top, .092, 11, "#4a86e0", w=.75, lift=.35)
    petals(m, top, .068, 9, "#6fa6f2", w=.7, lift=.7, z=.008, turn=.3)
    for i in range(9):
        a, r = i * 2.4, .009 * math.sqrt(i)
        m.ball(.0085, (r * cos(a), r * sin(a), STEM + .035), "#2f5fb8" if i % 2 else "#dbe7ff", sub=1)
    m.finish(ground=False, ao=.25)

    m = Mesh("fl_fern")          # the green in between
    m.tube([(0, 0, 0), (.02, 0, .3), (-.01, 0, STEM + .1)], [.008, .007, .003], LEAF_D, seg=5, smooth=5)
    for j in range(10):
        z, l = .2 + j * .042, .12 * (1 - j / 12)
        for s in (-1, 1):
            leaf(m, (.012, 0, z), (.012 + s * l, .01 * s, z + .05), .016, "#4fa650" if j % 2 else "#6dbd5c", cup=.05)
    m.finish(ground=False, ao=.2)

    m = Mesh("flowertub")        # a bucket to stand them in
    m.lathe([(.095, 0), (.105, .008), (.13, .2), (.138, .21), (.128, .21), (.11, .1), (.01, .09)], grey(.95), seg=24, glow="wall", grad=.1)
    for z, r in ((.07, .114), (.14, .1235)):
        m.tube(ring(r, z), .006, grey(.78), seg=5, glow="wall", grad=0)
    m.cyl(.115, .115, .004, (0, 0, .15), "#7ec4dd", seg=18)
    m.finish(ao=.35)

    # paper around the stems; its tip is at z = 0, it opens at z = .34 and is lower in front
    m = Mesh("bouquetwrap")
    k = 26
    for i in range(k):
        a0, a1 = 2 * pi * i / k, 2 * pi * (i + 1) / k

        def P(a, t):
            front = max(0, -sin(a))
            crinkle = .006 * cos(a * 9) * t
            r = .035 + (.17 + crinkle) * t ** .85
            return Vector((r * cos(a), r * sin(a), t * (.4 - .13 * front) + .012 * cos(a * 13) * (t > .9)))
        for j in range(4):
            t0, t1 = j / 4, (j + 1) / 4
            out = Vector((cos((a0 + a1) / 2), sin((a0 + a1) / 2), -.3))
            face = [P(a0, t0), P(a1, t0), P(a1, t1), P(a0, t1)]
            sh = grey(.86 + .12 * (i % 2) * t1)
            m.raw(face, sh, "wall", out)
            m.raw([p - out * .003 for p in face], sh * .82, "wall", -out)
    m.finish(ground=False, ao=.25)

    m = Mesh("bow")              # tied around the neck; its knot is at the origin
    for s in (-1, 1):
        m.tube([(0, 0, 0), (s * .07, -.012, .05), (s * .125, -.012, .012), (s * .07, -.012, -.022), (0, 0, 0)], [.01, .024, .03, .022, .01], grey(.94), seg=8, smooth=5, glow="roof", grad=.1)
        m.poly([(0, 0), (s * .05, -.15), (s * .078, -.13), (s * .098, -.145), (s * .03, 0)][::s], .008, grey(.9), (0, -.008, -.005), glow="roof", grad=.05)
    m.ball(.024, (0, -.012, 0), grey(1), sub=2, glow="roof")
    m.finish(ground=False, ao=.25)

    m = Mesh("tagcard")          # hangs from the bow
    m.box((.11, .006, .075), (0, 0, 0), "#fffdf4", bevel=.002, seg=1, grad=0)
    paw(m, -.035, -.004, .003, .009, CORAL, flat=.2)
    for i in range(3):
        m.box((.05 - .01 * i, .004, .005), (.018 - .005 * i, -.003, .016 - i * .015), "#8d9bb0", bevel=0, grad=0)
    m.finish(ground=False, ao=0)


# ─────────────────────────────── cake ───────────────────────────────
def build_cakes():
    m = Mesh("cakestand")
    m.lathe([(.17, 0), (.18, .01), (.06, .035), (.04, .06), (.05, .11), (.4, .125), (.42, .132), (.42, .142), (.4, .146), (.01, .146)], "#fbf6ee", seg=40, grad=.06)
    for i in range(30):
        a = 2 * pi * i / 30
        m.ball(.016, (.418 * cos(a), .418 * sin(a), .128), "#ffd3de" if i % 2 else "#ffffff", sub=1)
    m.finish(ao=.3)

    # a round cake: bottom at z = 0, its flat top at z = .26, radius .33
    m = Mesh("roundcake")
    m.lathe([(.325, 0), (.34, .012), (.342, .11), (.338, .235), (.325, .255), (.3, .26), (.01, .26)], grey(.97), seg=48, glow="wall", grad=.05)
    for i in range(26):          # shells of cream around the foot
        a = 2 * pi * i / 26
        m.ball(.036, (.35 * cos(a), .35 * sin(a), .026), grey(1), glow="roof", scale=(1, .8, .95), rot=(0, 0, a), sub=2, grad=.12)
    for i in range(20):          # and swags on the side
        a = 2 * pi * i / 20
        r = .345
        m.tube([(r * cos(a + d), r * sin(a + d), .2 - .035 * cos(d * 10)) for d in (-.157, -.08, 0, .08, .157)], .0085, grey(1), glow="roof", seg=6, smooth=2, grad=.05)
    m.finish(ground=False, ao=.3)
    m = Mesh("cakerim")          # little hills of cream around the top
    for i in range(18):
        a = 2 * pi * i / 18
        m.lathe([(.032, 0), (.034, .012), (.022, .028), (.012, .04), (.002, .05)], grey(1), loc=(.292 * cos(a), .292 * sin(a), 0), glow="roof", seg=10, grad=.12)
    m.finish(ground=False, ao=.2)

    m = Mesh("tp_carrot")        # a slice of carrot
    m.cyl(.05, .052, .02, (0, 0, 0), "#f58a35", seg=16, bevel=.004, grad=.1)
    m.cyl(.022, .022, .003, (0, 0, .02), "#ffb25e", seg=12)
    for i in range(3):
        a = 2 + i * .5
        leaf(m, (.02 * cos(a), .02 * sin(a), .02), (.05 * cos(a), .05 * sin(a), .06), .012, LEAF_L)
    m.finish(ground=False, ao=.2)
    m = Mesh("tp_cookie")        # a star
    pts = []
    for i in range(10):
        a, r = pi / 2 + pi * i / 5, .056 if i % 2 == 0 else .03
        pts.append((r * cos(a), r * sin(a)))
    m.poly(pts, .02, "#e0a35a", (0, 0, .012), rot=(pi / 2, 0, 0), bevel=.004, grad=.05)
    m.ball(.014, (0, 0, .024), "#fff3dc", scale=(1, 1, .5), sub=1)
    m.finish(ground=False, ao=.2)
    m = Mesh("tp_flower")        # made of sugar
    petals(m, (0, 0, .012), .055, 5, "#ffd3e2", w=.95, lift=.25)
    petals(m, (0, 0, .018), .04, 5, "#ffb5cd", w=.95, lift=.4, turn=.6)
    m.ball(.013, (0, 0, .026), "#ffd34d", sub=1)
    m.finish(ground=False, ao=.2)
    m = Mesh("tp_choc")
    m.lathe([(.034, 0), (.036, .01), (.024, .03), (.012, .042), (.002, .052)], CHOC, seg=14, grad=.25)
    m.finish(ground=False, ao=.2)
    m = Mesh("tp_candle")
    for i in range(6):
        m.cyl(.0125, .0125, .02, (0, 0, i * .02), ["#ffffff", CORAL][i % 2], seg=10, grad=0)
    m.cyl(.002, .002, .015, (0, 0, .12), IRON, seg=4)
    m.ball(.013, (0, 0, .15), "#ffd27a", scale=(.8, .8, 1.5), sub=2, glow=True)
    m.finish(ground=False, ao=0)

    # hands of chocolate, lying on the cake: they turn around the origin and point to +Y (twelve o'clock)
    for name, l, w in (("hourhand", .15, .026), ("minutehand", .225, .019)):
        m = Mesh(name)
        m.poly([(-w * .6, -.02), (w * .6, -.02), (w, l * .72), (0, l), (-w, l * .72)], .016, CHOC, (0, 0, .012), rot=(-pi / 2, 0, 0), bevel=.003, grad=.05)
        m.cyl(.026, .024, .022, (0, 0, 0), CHOC, seg=14, grad=.15)
        m.finish(ground=False, ao=.15)

    m = Mesh("mixbowl")
    m.lathe([(.13, 0), (.14, .012), (.22, .09), (.27, .19), (.28, .2), (.268, .2), (.21, .1), (.01, .03)], "#7cc0bd", seg=36, grad=.08)
    m.tube(ring(.276, .19, 30), .008, "#ffffff", seg=5, grad=0)
    m.finish(ao=.35)
    m = Mesh("whisk")            # held at the top; it reaches down to z = 0
    m.tube([(0, 0, .2), (0, 0, .5)], [.014, .018], WOOD_L, seg=10)
    for i in range(5):
        a = pi * i / 5
        c, s = cos(a), sin(a)
        m.tube([(0, 0, .22), (.055 * c, .055 * s, .1), (.03 * c, .03 * s, .01), (-.03 * c, -.03 * s, .01), (-.055 * c, -.055 * s, .1), (0, 0, .22)], .004, "#c9d2d8", seg=5, smooth=4)
    m.finish(ground=False, ao=0)
    m = Mesh("sweetbowl")        # any colour, for what goes on the cake
    m.lathe([(.075, 0), (.08, .01), (.12, .05), (.14, .085), (.144, .09), (.136, .09), (.11, .055), (.01, .045)], grey(.96), glow="wall", seg=24, grad=.08)
    m.finish(ao=.3)


# ─────────────────────────────── in town ───────────────────────────────
def build_places():
    m = Mesh("teastand")
    m.box((2.3, .8, .08), (0, 0, .92), PALE, bevel=.02, seg=1)
    for i in range(9):
        m.bx((.23, .06, .8), (-1.0 + i * .25, -.32, .48), jitter(lin("#7cc0bd" if i % 2 else "#a9dcd6"), .05))
    for s in (-1, 1):
        m.bx((.06, .62, .8), (s * 1.09, 0, .48), "#7cc0bd")
        for y, h in ((-.36, 1.98), (.36, 2.2)):
            m.cyl(.05, .045, h, (s * 1.12, y, 0), WOOD_L, seg=8)
    awning(m, 2.7, 2.38, .52, 1.25, n=9, slope=.3)
    m.bx((2.3, .05, .3), (0, .36, 2.1), WOOD_L)
    # a cup as big as a tub, on the roof, in a knitted scarf
    m.lathe([(.2, 2.44), (.3, 2.52), (.36, 2.75), (.38, 2.92), (.35, 2.92), (.3, 2.84), (.01, 2.84)], WHITE, seg=22, loc=(0, 0, 0))
    m.cyl(.345, .345, .01, (0, 0, 2.86), "#c9793a", seg=20)
    m.tube([(.36, 0, 2.85), (.55, 0, 2.82), (.52, 0, 2.6), (.31, 0, 2.57)], .045, WHITE, seg=9, smooth=4)
    for j in range(4):
        for i in range(20):
            a = 2 * pi * (i + .5 * (j % 2)) / 20
            m.ball(.05, ((.318 + j * .014) * cos(a), (.318 + j * .014) * sin(a), 2.575 + j * .05), [CORAL, "#fff3e0", CORAL, "#ffd27a"][j], scale=(.8, .8, .62), sub=1)
    # on the counter
    def small(f, x, y, z, k):
        t = Mesh("t"); f(t); merge(m, t, T((x, y, z), (0, 0, 0), k))
    small(lambda t: (t.lathe([(.1, 0), (.18, .09), (.13, .23), (.02, .25)], CORAL, seg=14), t.tube([(.15, 0, .08), (.25, 0, .14), (.31, 0, .24)], .03, WHITE, seg=6), t.tube([(-.14, 0, .2), (-.26, 0, .18), (-.15, 0, .07)], .02, WHITE, seg=6), t.ball(.04, (0, 0, .28), "#ffd27a", sub=1)), -.62, 0, .96, 1.1)
    for x, c in ((-.12, "#c9793a"), (.12, "#f59ab0"), (.36, "#ecd0b0")):
        m.lathe([(.055, .96), (.075, 1.14), (.02, 1.14)], c, loc=(x, -.05, 0), seg=12)
        m.cyl(.078, .07, .025, (x, -.05, 1.14), WHITE, seg=12)
        m.cyl(.008, .008, .13, (x + .02, -.05, 1.15), CORAL, seg=5)
    m.lathe([(.08, .96), (.15, 1.05), (.14, 1.05), (.01, 1.02)], WHITE, loc=(.72, 0, 0), seg=14)
    for i in range(6):
        berry(m, (.72 + .06 * cos(i * 1.05), .06 * sin(i * 1.05), 1.09), .55, (.4, .3, i))
    # her knitting basket
    m.lathe([(.2, 0), (.27, .2), (.25, .2), (.01, .14)], "#c99a5b", loc=(1.0, -.72, 0), seg=14)
    for i, c in enumerate((CORAL, "#8fc6e8", "#ffd27a")):
        a = i * 2.1
        m.ball(.11, (1.0 + .1 * cos(a), -.72 + .1 * sin(a), .24), c, sub=2)
        for q in range(3):
            m.tube([(1.0 + .1 * cos(a) + .112 * cos(t), -.72 + .1 * sin(a) + .112 * sin(t) * cos(q), .24 + .112 * sin(t) * sin(q)) for t in [2 * pi * k / 10 for k in range(11)]], .007, jitter(lin(c) * .85, .05), seg=4)
    m.finish()

    m = Mesh("flowercart")       # a barrow of three steps, full of flowers, under a scalloped roof
    for i in range(4):
        m.box((1.96, .19, .05), (0, -.33 + i * .22, .6), jitter(lin(PALE), .06), bevel=.012, seg=1)
    for y, h in ((-.45, .17), (.45, .5)):
        m.box((2.0, .05, h), (0, y, .62 + h / 2), "#8fc79a", bevel=.018, seg=2)
        m.box((2.04, .07, .035), (0, y, .62 + h), "#fff6e2", bevel=.012, seg=1)
    for s in (-1, 1):
        m.poly([(-.45, 0), (.45, 0), (.45, .5), (.1, .5), (-.05, .32), (-.45, .17)], .05, "#8fc79a", (s * .985, 0, .62), rot=(0, 0, pi / 2), bevel=.014)
        for y in (-.4, .42):
            m.cyl(.035, .03, 2.02 if y > 0 else 1.86, (s * .95, y, .62), "#fff6e2", seg=10)
            m.ball(.045, (s * .95, y, 2.66 if y > 0 else 2.5), GOLD, sub=2)
        cartwheel(m, s * 1.09, .02, .36, .36, .07, "#fff3dc", CORAL, n=10)
        m.tube([(s * .55, -.45, .6), (s * .55, -.98, .72), (s * .55, -1.18, .84)], .028, WOOD_L, seg=8, smooth=4)
        m.cyl(.034, .034, .15, (s * .55, -1.13, .8), CORAL, rot=(1.0, 0, 0), seg=10)
        m.cyl(.03, .024, .58, (s * .8, -.36, 0), WOOD_L, seg=8)
    m.cyl(.03, .03, 2.18, (-1.09, .02, .36), WOOD, rot=(0, pi / 2, 0), seg=8)
    m.box((1.8, .3, .16), (0, .24, .7), "#a8d4ae", bevel=.015, seg=1)
    canopy_arc(m, 2.34, 1.3, 2.36, .3, 9, "#ff9fbd", drop=.16)
    # flowers, tub by tub
    bloom = [lambda p, r, t: daisy(m, p, r, "#ffffff", n=9, tilt=t, seg=1), lambda p, r, t: double(m, p, r, "#ffca3a", tilt=t), lambda p, r, t: double(m, p, r, "#ff8bb2", tilt=t, heart="#ffe0ea"),
             lambda p, r, t: daisy(m, p, r, "#8f7ae8", n=8, tilt=t, seg=1), lambda p, r, t: double(m, p, r, "#ff7a57", tilt=t), lambda p, r, t: daisy(m, p, r, "#6fa6f2", n=9, tilt=t, seg=1)]
    for i in range(6):
        x, y = -.62 + (i % 3) * .62, (-.2, .24)[i // 3]
        z = .63 + (.16 if y > 0 else 0)
        c = lin(["#a9c9d3", "#f1e8d8", "#e9a892"][(i + i // 3) % 3])
        m.lathe([(.11, 0), (.12, .008), (.16, .23), (.172, .24), (.172, .255), (.15, .255), (.13, .2), (.01, .19)], c, loc=(x, y, z), seg=16)
        hoop(m, (x, y, z + .09), .137, .006, c * .8, 'Z', 16, 4)
        for k in range(10):
            t = k * .63
            r = .1 + .05 * (k % 2)
            q = Vector((x + r * cos(t), y + r * sin(t), z + .24))
            leaf(m, q, q + Vector((.1 * cos(t), .1 * sin(t), .06 + .05 * (k % 3))), .045, [LEAF, LEAF_L, "#7cbf4c"][k % 3], cup=.2)
        for k in range(8):
            t, r = k * 2.4, .058 * math.sqrt(k)
            p = Vector((x + r * cos(t), y + r * sin(t) * .9, z + .43 - r * .55 + rnd.uniform(-.015, .025)))
            m.tube([(x + r * .4 * cos(t), y + r * .4 * sin(t), z + .2), p], .008, LEAF, seg=4)
            bloom[i](p, .078, (r * 3.2 * cos(t), r * 3.2 * sin(t) - .25))
    # her sign hangs from the roof
    for s in (-1, 1):
        m.tube([(s * .24, -.62, 2.3), (s * .24, -.62, 2.1)], .008, IRON, seg=4)
    m.box((.72, .045, .24), (0, -.62, 1.99), "#fff6e6", bevel=.03, seg=2)
    m.box((.64, .05, .16), (0, -.622, 1.99), "#8fc79a", bevel=.02, seg=1)
    for i, c in enumerate(("#ff8bb2", "#ffce3d", "#ffffff")):
        t = Mesh("t")
        daisy(t, (0, 0, 0), .062, c, n=7, seg=1)
        merge(m, t, T((-.18 + i * .18, -.652, 1.99), (pi / 2, 0, 0)))
    # paper on a roll, ready to wrap
    m.cyl(.06, .06, .42, (.62, -.52, .84), "#ffe1ea", rot=(0, pi / 2, 0), seg=16)
    m.cyl(.018, .018, .5, (.58, -.52, .84), WOOD, rot=(0, pi / 2, 0), seg=8)
    m.finish()

    m = Mesh("caketable")
    m.cyl(.62, .62, .05, (0, 0, .74), PALE, seg=26, bevel=.01)
    m.cyl(.06, .05, .72, (0, 0, .02), WOOD_L, seg=10)
    m.cyl(.32, .2, .06, (0, 0, 0), WOOD_L, seg=16)
    for i in range(16):          # a cloth with scallops
        a0, a1 = 2 * pi * i / 16, 2 * pi * (i + 1) / 16
        P = lambda a, r, z: Vector((r * cos(a), r * sin(a), z))
        am = (a0 + a1) / 2
        c = lin("#ffd3de" if i % 2 else "#fffaf2")
        m.raw([P(a0, .64, .8), P(a1, .64, .8), P(0, 0, .802)], lin("#fffaf2"), False, (0, 0, 1))
        m.raw([P(a0, .64, .8), P(a1, .64, .8), P(a1, .66, .62), P(am, .67, .54), P(a0, .66, .62)], c, False, P(am, 1, 0))
    m.lathe([(.16, .8), (.05, .83), (.05, .9), (.36, .92), (.36, .935), (.01, .94)], "#ffffff", seg=26)
    m.lathe([(.27, .94), (.28, .95), (.28, 1.13), (.26, 1.15), (.01, 1.15)], "#fff0f3", seg=26)
    m.lathe([(.18, 1.15), (.185, 1.16), (.185, 1.3), (.17, 1.315), (.01, 1.315)], "#ffd3de", seg=22)
    for r, z, n in ((.285, .96, 20), (.25, 1.16, 16), (.155, 1.325, 10)):
        for i in range(n):
            a = 2 * pi * i / n
            m.ball(.026, (r * cos(a), r * sin(a), z), "#ffffff", sub=1)
    for i in range(5):
        a = 2 * pi * i / 5
        berry(m, (.09 * cos(a), .09 * sin(a), 1.37), .6, (.2, .2, a))
    m.finish()


# ─────────────────────────────── the train at four ───────────────────────────────
def build_station():
    m = Mesh("suitcase")
    m.box((.62, .24, .44), (0, 0, .24), "#4a86c4", bevel=.05, seg=3)
    for x in (-.18, .18):
        m.box((.05, .252, .452), (x, 0, .24), "#b9743c", bevel=.012, seg=1)
        m.box((.06, .02, .05), (x, -.128, .33), GOLD, bevel=.006, seg=1)
    m.tube([(-.09, 0, .46), (-.08, 0, .54), (.08, 0, .54), (.09, 0, .46)], .018, "#b9743c", seg=8, smooth=4)
    t = Mesh("t")                # the button she sews on everything
    petals(t, (0, 0, 0), .07, 6, "#ffd34d", w=.95, lift=.1)
    t.ball(.022, (0, 0, .01), "#e2503f", sub=2, scale=(1, 1, .6))
    merge(m, t, T((0, -.13, .24), (pi / 2, 0, 0)))
    for s in (-1, 1):
        for y in (-.09, .09):
            m.ball(.028, (s * .26, y, .02), "#8a5a35", sub=1)
    m.finish()

    m = Mesh("trolley")          # a luggage cart; its floor is at z = .3
    m.box((1.5, .75, .07), (0, 0, .27), "#c9854a", bevel=.02, seg=1)
    for i in range(5):
        m.box((.27, .72, .02), (-.6 + i * .3, 0, .31), jitter(lin(PALE), .06), bevel=.006, seg=1)
    for x in (-.5, .5):
        for y in (-.36, .36):
            m.cyl(.15, .15, .06, (x, y + .03, .15), IRON, rot=(pi / 2, 0, 0), seg=16)
            m.cyl(.07, .07, .07, (x, y + .035, .15), GOLD, rot=(pi / 2, 0, 0), seg=10)
    for y in (-.3, .3):
        m.tube([(-.72, y, .3), (-.8, y, .75), (-.76, y, 1.1)], .025, "#d9584a", seg=8, smooth=3)
    m.tube([(-.76, -.3, 1.1), (-.76, .3, 1.1)], .032, "#d9584a", seg=8)
    m.finish()

    m = Mesh("bigclock")         # on the platform; the middle of its face is at z = 2.3, y = -.16
    m.cyl(.22, .16, .18, (0, 0, 0), "#2f5a58", seg=12)
    m.cyl(.07, .055, 1.75, (0, 0, .15), "#2f5a58", seg=10)
    m.cyl(.56, .56, .26, (0, .13, 2.3), "#2f5a58", rot=(pi / 2, 0, 0), seg=32, bevel=.03)
    m.cyl(.48, .48, .3, (0, .15, 2.3), "#fffaf0", rot=(pi / 2, 0, 0), seg=32, grad=0)
    for i in range(12):
        a = pi / 6 * i
        k = i % 3 == 0
        m.box((.03 if k else .016, .012, .085 if k else .05), (.4 * sin(a), -.153, 2.3 + .4 * cos(a)), "#e2503f" if i == 4 else "#3d4a4c", rot=(0, a, 0), bevel=0, grad=0)
    m.tube([(-.3, 0, 2.86), (0, 0, 3.02), (.3, 0, 2.86)], .03, GOLD, seg=8, smooth=4)
    m.ball(.06, (0, 0, 3.05), GOLD, sub=2)
    m.finish()
    for name, l, w in (("clockhour", .24, .03), ("clockminute", .36, .022)):
        m = Mesh(name)           # turns around the origin, points up
        m.poly([(-w * .7, -.05), (w * .7, -.05), (w, l * .7), (0, l), (-w, l * .7)][::-1], .015, "#3d4a4c", grad=0)
        m.cyl(.04, .04, .03, (0, .015, 0), GOLD, rot=(pi / 2, 0, 0), seg=14)
        m.finish(ground=False, ao=0)

    m = Mesh("photoframe")       # the picture goes in front of it: .84 by .6, its middle at z = 1.55
    m.box((1.0, .07, .76), (0, 0, 1.55), GOLD, bevel=.025, seg=2)
    m.box((.88, .08, .64), (0, 0, 1.55), "#fffaf0", bevel=0, grad=0)
    for s in (-1, 1):
        m.cyl(.04, .035, 1.95, (s * .44, .06, 0), WOOD_L, seg=8)
    m.poly([(-.62, 0), (.62, 0), (0, .3)], .3, "#d9584a", (0, 0, 1.96), bevel=.02)
    for i in range(7):
        m.ball(.05, (-.45 + i * .15, -.06, 1.15 + .02 * (i % 2)), [PINK, "#ffffff", "#ffd75c"][i % 3], sub=1)
        m.ball(.05, (-.4 + i * .15, -.03, 1.12), LEAF, sub=1)
    m.finish()


# ─────────────────────────────── more for the flower cart, the cake table, the platform and the three trades ───────────────────────────────
def build_more():
    m = Mesh("tiers")            # steps for tubs, front to back: middles at y = -.42 + .28 i, tops at z = .03 + .09 i
    for i in range(4):
        y, z = -.42 + .28 * i, .03 + .09 * i
        for j in range(2):
            m.box((.36, .134, .024), (0, y - .069 + j * .138, z - .012), jitter(lin(PALE), .06), bevel=.006, seg=1)
        if i:
            m.box((.33, .016, z - .02), (0, y - .13, (z - .02) / 2), jitter(lin("#d9a56c"), .05), bevel=.003, seg=1)
    for s in (-1, 1):
        m.poly([(-.56, 0), (.56, 0), (.56, .28), (.28, .28), (.28, .19), (0, .19), (0, .1), (-.28, .1), (-.28, .012), (-.56, .012)], .02, WOOD_L, (s * .165, 0, 0), rot=(0, 0, pi / 2), bevel=.004)
    m.finish(ao=.3)

    m = Mesh("oven")             # small, round and warm; its window glows
    stack(m, [(.03, .3, -.2, .2, .07), (.05, .315, -.215, .215, .08), (.44, .315, -.215, .215, .08), (.47, .3, -.2, .2, .08)], "#ffe9d2", n=6)
    for x in (-.23, .23):
        for y in (-.14, .14):
            m.lathe([(.022, 0), (.034, .012), (.02, .04)], GOLD, loc=(x, y, 0), seg=10)
    m.box((.47, .03, .27), (0, -.222, .2), "#f08a78", bevel=.045, seg=3)
    m.box((.35, .03, .17), (0, -.233, .19), "#7a3a2c", bevel=.03, seg=2)
    m.box((.31, .02, .13), (0, -.243, .19), "#ffb14a", bevel=.02, seg=2, glow=True)
    m.tube([(-.17, -.24, .305), (-.15, -.285, .315), (.15, -.285, .315), (.17, -.24, .305)], .013, GOLD, seg=8, smooth=3)
    for i, x in enumerate((-.19, -.095, 0)):
        m.cyl(.024, .02, .03, (x, -.21, .4), [GOLD, "#ffffff", GOLD][i], rot=(pi / 2, 0, 0), seg=12)
        m.box((.006, .006, .03), (x, -.243, .4), IRON, bevel=0)
    m.cyl(.05, .05, .02, (.15, -.21, .4), "#fffaf0", rot=(pi / 2, 0, 0), seg=18)
    hoop(m, (.15, -.225, .4), .05, .007, GOLD, 'Y', 18, 5)
    m.box((.006, .006, .036), (.155, -.236, .408), CORAL, rot=(0, .5, 0), bevel=0)
    m.lathe([(.075, 0), (.08, .01), (.055, .03), (.05, .12), (.07, .14), (.07, .155), (.045, .155), (.04, .1)], "#f08a78", loc=(.16, .08, .465), seg=16)
    for i in range(8):           # a cloth laid over its top
        a = -.24 + i * .035
        m.box((.034, .32, .008), (a + .01, -.02, .474), "#ffffff" if i % 2 else "#8fc6e8", bevel=.002, seg=1, grad=0)
    m.finish(ao=.35)

    m = Mesh("mitt")             # stands on its cuff
    m.lathe([(.062, 0), (.07, .008), (.07, .06), (.062, .068)], "#ffffff", seg=20, scale=(1, .62, 1))
    m.lathe([(.058, .06), (.066, .1), (.078, .16), (.078, .22), (.062, .27), (.03, .3), (.001, .306)], CORAL, seg=22, scale=(1, .58, 1))
    m.lathe([(.02, -.05), (.032, 0), (.037, .05), (.034, .1), (.022, .128), (.001, .138)], CORAL, loc=(.052, 0, .1), rot=(0, .62, 0), seg=18, scale=(1, .8, 1))
    paw(m, -.002, -.045, .19, .02, "#fff3dc", flat=.3)
    m.finish(ao=.3)

    m = Mesh("pipingbag")        # its tip is at the origin
    m.lathe([(.008, 0), (.014, .012), (.024, .05), (.026, .06)], "#cfd6da", seg=12)
    m.lathe([(.024, .055), (.05, .12), (.085, .22), (.098, .3), (.085, .37), (.04, .41), (.03, .43), (.06, .5), (.05, .5), (.01, .43)], "#fff8ee", seg=22, grad=.08)
    m.tube(ring(.034, .425, 16), .012, CORAL, seg=6)
    for s in (-1, 1):
        m.tube([(0, -.034, .425), (s * .05, -.05, .45), (s * .06, -.05, .42), (0, -.034, .425)], .008, CORAL, seg=5, smooth=4)
    m.finish(ground=False, ao=.3)

    m = Mesh("landingnet")       # the middle of its hoop is at the origin, the handle comes towards you
    hoop(m, (0, 0, 0), .24, .016, "#c98d55", 'Z', 28, 7)
    m.tube([(0, -.24, 0), (0, -.55, .04), (0, -.95, .12)], .02, WOOD_L, seg=8, smooth=3)
    m.tube([(0, -.8, .085), (0, -.96, .122)], .028, CORAL, seg=8)
    for i in range(14):
        a = 2 * pi * i / 14
        m.tube([(.235 * cos(a), .235 * sin(a), 0), (.19 * cos(a + .1), .19 * sin(a + .1), -.1), (.09 * cos(a + .2), .09 * sin(a + .2), -.19), (0, 0, -.21)], .0045, "#fff3dc", seg=4, smooth=3)
    for z, r in ((-.05, .218), (-.1, .19), (-.15, .14)):
        hoop(m, (0, 0, z), r, .004, "#fff3dc", 'Z', 24, 4)
    m.finish(ground=False, ao=0)

    m = Mesh("photocamera")      # on three legs; it looks towards +Y
    for a in (.5, 2.6, 4.7):
        m.tube([(.02 * cos(a), .02 * sin(a), .95), (.34 * cos(a), .34 * sin(a), 0)], [.022, .017], WOOD_L, seg=8)
        m.ball(.026, (.34 * cos(a), .34 * sin(a), .01), IRON, sub=1)
    m.cyl(.06, .05, .05, (0, 0, .93), GOLD, seg=14)
    m.box((.34, .2, .26), (0, -.02, 1.12), "#8a5a35", bevel=.03, seg=2)
    for z in (1.015, 1.225):
        m.box((.35, .21, .02), (0, -.02, z), GOLD, bevel=.006, seg=1)
    for i in range(4):
        m.box((.2 - .012 * i, .03, .18 - .012 * i), (0, .095 + i * .03, 1.12), ["#d9584a", "#b8433a"][i % 2], bevel=.01, seg=1)
    m.cyl(.075, .075, .08, (0, .2, 1.12), GOLD, rot=(-pi / 2, 0, 0), seg=20, bevel=.006)
    m.cyl(.056, .056, .012, (0, .278, 1.12), "#35506e", rot=(-pi / 2, 0, 0), seg=18)
    m.cyl(.03, .03, .05, (.1, -.02, 1.25), IRON, seg=12)
    m.lathe([(.02, 0), (.09, .05), (.1, .06), (.08, .055)], GOLD, loc=(-.1, -.02, 1.25), seg=16)
    m.finish(ao=.3)

    m = Mesh("towerbell")        # hangs from the origin
    m.cyl(.025, .025, .1, (0, 0, -.1), IRON, seg=8)
    m.lathe([(.03, -.1), (.1, -.13), (.15, -.22), (.17, -.36), (.23, -.48), (.29, -.54), (.27, -.545), (.2, -.48), (.14, -.34), (.01, -.2)], GOLD, seg=28, grad=.15)
    m.tube(ring(.178, -.38, 26), .008, "#d99a2a", seg=5)
    m.tube([(0, 0, -.2), (0, 0, -.56)], .012, IRON, seg=6)
    m.ball(.045, (0, 0, -.58), IRON, sub=2)
    m.finish(ground=False, ao=.2)

    m = Mesh("gardensign")       # Mochi writes the name of the garden on it
    m.cyl(.035, .03, .78, (0, .03, 0), WOOD_L, seg=8)
    m.box((.74, .05, .34), (0, 0, .72), PALE, bevel=.045, seg=2)
    m.box((.66, .055, .26), (0, 0, .72), "#fff8e8", bevel=.03, seg=1)
    paw(m, -.2, -.03, .72, .05, CORAL)
    for i in range(3):
        m.tube([(-.07, -.03, .785 - .06 * i), (.05, -.03, .795 - .06 * i), (.26 - .07 * i, -.03, .785 - .06 * i)], .009, "#8a5a35", seg=5, smooth=3)
    for x, c in ((-.33, "#ffca3a"), (.33, "#ff8bb2"), (.24, "#ffffff")):
        t = Mesh("t")
        daisy(t, (0, 0, 0), .05, c, n=7, seg=1)
        merge(m, t, T((x, -.04, .9 if x < .3 else .56), (pi / 2, 0, 0)))
    m.finish()

    m = Mesh("bellframe")        # the bell of the square hangs in it, from (0, 0, 2.1)
    for s in (-1, 1):
        m.lathe([(.13, 0), (.14, .03), (.12, .1), (.075, .14)], "#b9b3ad", loc=(s * .66, 0, 0), seg=14)
        m.box((.13, .13, 2.2), (s * .66, 0, 1.2), WOOD_L, bevel=.025, seg=2)
        m.tube([(s * .62, 0, 1.72), (s * .54, 0, 1.98), (s * .3, 0, 2.16)], .035, WOOD, seg=8, smooth=4)
        for y in (-.33, .33):
            m.tube([(s * .66, y * .2, .5), (s * .66, y, .04)], .035, WOOD, seg=8)
        hoop(m, (s * .66, 0, 1.62), .085, .014, GOLD, 'Z', 14, 5)
    m.box((1.62, .16, .14), (0, 0, 2.2), WOOD, bevel=.03, seg=2)
    m.cyl(.05, .05, .1, (0, 0, 2.07), IRON, seg=12)
    for s in (-1, 1):            # a little roof of shingles
        for i in range(4):
            for j in range(7):
                m.box((.262, .15, .03), (-.81 + j * .27 + (.05 if i % 2 else 0), s * (.4 - .1 * i), 2.33 + .085 * i), jitter(lin("#7a55a5"), .1), rot=(s * -.7, 0, 0), bevel=.012, seg=1)
    m.tube([(-.92, 0, 2.7), (.95, 0, 2.7)], .045, "#5f4088", seg=10)
    for x in (-.94, .97):
        m.ball(.06, (x, 0, 2.7), GOLD, sub=2)
    m.tube([(0, 0, 1.52), (.012, 0, 1.2), (0, 0, .92)], .016, "#e9cf9c", seg=7, smooth=4)
    m.ball(.036, (0, 0, .92), "#d9574a", sub=2)
    m.lathe([(.012, 0), (.03, .02), (.02, .09), (.01, .1)], "#d9574a", loc=(0, 0, .8), seg=10)
    m.finish(ao=.3)

    m = Mesh("icecream")         # held at its cone: the origin is where the paw is
    m.lathe([(.001, -.09), (.012, -.085), (.05, .06), (.056, .07), (.05, .075), (.02, .07)], "#e3a95e", seg=16, grad=.1)
    for i in range(3):
        m.tube(ring(.021 + .012 * i, -.05 + .035 * i, 14), .0025, "#c4843c", seg=4)
    m.ball(.056, (0, 0, .1), "#fff0d0", sub=3, scale=(1, 1, .92))
    m.ball(.046, (.006, 0, .168), PINK, sub=3)
    m.ball(.016, (.008, 0, .218), "#e2503f", sub=2)
    m.tube(ring(.05, .078, 14), .011, "#fff0d0", seg=6)
    m.finish(ground=False, ao=.2)


    m = Mesh("stallkey")         # Grandpa's key to the stall; its middle is at the origin, it faces the front
    hoop(m, (0, 0, .13), .085, .024, GOLD, 'Y', 28, 10)
    m.cyl(.078, .078, .012, (0, .012, .13), "#d9962c", rot=(pi / 2, 0, 0), seg=26, grad=0)
    for x, z, r in ((0, .112, .03), (-.034, .152, .0145), (-.012, .17, .0145), (.012, .17, .0145), (.034, .152, .0145)):
        m.ball(r, (x, 0, z), "#ffe08a", sub=2, scale=(1, .55, .85))
    m.tube([(0, 0, .07), (0, 0, .05)], .012, GOLD, seg=10)
    m.lathe([(.02, 0), (.028, .01), (.02, .02)], GOLD, loc=(0, 0, .03), seg=16)
    m.cyl(.0165, .0165, .25, (0, 0, -.21), GOLD, seg=14)
    m.lathe([(.016, 0), (.022, .006), (.016, .012)], GOLD, loc=(0, 0, -.1), seg=16)
    for z, w in ((-.2, .07), (-.155, .05)):
        m.box((w, .022, .026), (w / 2 + .01, 0, z), GOLD, bevel=.005, seg=2)
    m.tube([(0, .01, .215), (.03, .02, .24), (.075, .0, .2), (.09, -.01, .14)], .008, CORAL, seg=7, smooth=4)
    m.box((.075, .008, .1), (.1, -.012, .09), "#fff6e2", rot=(0, -.15, 0), bevel=.012, seg=2)
    paw(m, .1, -.017, .09, .014, CORAL)
    m.finish(ground=False, ao=.25)

    m = Mesh("marketbasket")     # for whatever is taken to the stall
    m.lathe([(.001, .02), (.19, .02), (.2, .03), (.235, .2), (.225, .2), (.19, .045), (.001, .04)], "#d6a066", seg=30, scale=(1.18, .86, 1), grad=.1)
    for i in range(6):
        z, r = .035 + i * .03, .2 + i * .0062
        for k in range(22):
            a = 2 * pi * (k + (i % 2) * .5) / 22
            m.ball(.0255, (1.18 * r * cos(a), .86 * r * sin(a), z), jitter(lin("#d29a60"), .09), rot=(0, 0, math.atan2(.86 * sin(a), 1.18 * cos(a)) + pi / 2), sub=2, scale=(1.35, .62, .66))
    m.tube([(1.18 * .236 * cos(a), .86 * .236 * sin(a), .212) for a in [2 * pi * k / 32 for k in range(33)]], .0165, "#b67a44", seg=8)
    for d in (-.012, .012):
        m.tube([(-.27, d, .2), (-.25, d, .36), (-.12, -d, .47), (.12, d, .47), (.25, -d, .36), (.27, -d, .2)], .0125, "#b67a44", seg=8, smooth=5)
    m.lathe([(.001, .17), (.12, .172), (.2, .19), (.222, .215), (.236, .2)], "#fff4f0", seg=30, scale=(1.18, .86, 1), grad=.05)
    for k in range(12):          # its cloth hangs over the rim, with red corners
        a = 2 * pi * k / 12
        m.poly([(-.05, 0), (.05, 0), (0, -.075)], .008, "#fff4f0" if k % 2 else CORAL, (1.18 * .243 * cos(a), .86 * .243 * sin(a), .205), rot=(0, 0, a + pi / 2), bevel=.002)
    m.finish(ao=.35)

    m = Mesh("halfcake")         # cut through the middle; the cut faces the front
    half = [(.336 * cos(a), .336 * sin(a)) for a in [pi * k / 28 for k in range(29)]]
    m.poly(half, .26, "#fff3da", (0, 0, .13), rot=(-pi / 2, 0, 0), bevel=.012)
    for z, h, c in ((.066, .1, "#f0bd72"), (.126, .016, "#ffffff"), (.14, .012, "#ee6a78"), (.194, .092, "#f0bd72")):
        m.box((.628, .012, h), (0, -.002, z), c, bevel=.003, seg=1, grad=.03)
    for i in range(34):          # crumbs
        m.ball(rnd.uniform(.004, .008), (rnd.uniform(-.3, .3), -.009, rnd.choice((rnd.uniform(.03, .11), rnd.uniform(.155, .23)))), jitter(lin("#d99f55"), .12), sub=1)
    for i in range(14):
        a = pi * (i + .5) / 14
        m.ball(.036, (.35 * cos(a), .35 * sin(a), .026), "#ffffff", scale=(1, .8, .95), rot=(0, 0, a), sub=2, grad=.12)
    m.finish(ground=False, ao=.25)

    m = Mesh("dollop")           # one press of the bag
    m.lathe([(.046, 0), (.05, .014), (.036, .034), (.036, .038), (.022, .056), (.02, .06), (.004, .082)], "#ffffff", seg=16, grad=.12)
    for i in range(8):
        a = 2 * pi * i / 8
        m.tube([(.05 * cos(a), .05 * sin(a), .01), (.036 * cos(a + .5), .036 * sin(a + .5), .036), (.004, 0, .08)], .0075, "#fff8ec", seg=5, smooth=3)
    m.finish(ground=False, ao=.2)



def build_tray():
    """The tray that slides on the counter (town/tray.ts): its floor is at z = .03."""
    m = Mesh("tray")             # 1 long: the game makes it as long as it has to be
    m.box((1, .40, .026), (0, 0, .017), "#fff3dc", bevel=0, grad=.02)
    for y in (-.13, 0, .13):
        m.box((1, .004, .002), (0, y, .0305), "#ecd9b4", bevel=0, grad=0)
    for y in (-.205, .205):
        m.box((1, .026, .062), (0, y, .031), "#6fbdb2", bevel=0, grad=.06)
        m.box((1, .034, .012), (0, y, .062), "#8fd3c8", bevel=0, grad=0)
    m.box((1, .004, .016), (0, -.2205, .03), "#fff8ea", bevel=0, grad=0)
    m.finish(ground=False, ao=.1)
    m = Mesh("trayend")          # with a handle, at the right end
    m.box((.034, .444, .068), (.012, 0, .034), "#6fbdb2", bevel=.01, seg=2, grad=.06)
    m.tube([(.02, -.1, .05), (.075, -.09, .066), (.082, 0, .07), (.075, .09, .066), (.02, .1, .05)], .013, GOLD, seg=8, smooth=5)
    for y in (-.1, .1):
        m.ball(.02, (.026, y, .05), GOLD, sub=2)
    m.finish(ground=False, ao=.2)
    m = Mesh("coaster")          # where something new will stand one day
    m.lathe([(.115, 0), (.125, .004), (.125, .01), (.115, .014), (.1, .011), (.01, .011)], "#f3d9ab", seg=30, grad=.02)
    m.cyl(.034, .034, .0135, (0, -.014, 0), "#cf9f63", seg=16, scale=(1.2, .95, 1), grad=0)
    for a in (-.95, -.33, .33, .95):
        m.cyl(.0145, .0145, .0135, (.055 * sin(a), -.014 + .055 * cos(a), 0), "#cf9f63", seg=10, grad=0)
    m.finish(ground=False, ao=.1)


# ─────────────────────────────── what the neighbours work with ───────────────────────────────
def build_trades():
    m = Mesh("broom")            # stands upright in the paw, its bristles just over the ground
    m.tube([(0, 0, .66), (0, .004, .2), (0, 0, -.2)], [.017, .019, .018], WOOD_L, seg=9, smooth=3)
    m.ball(.024, (0, 0, .665), CORAL, sub=2, grad=0)
    m.tube([(0, 0, .5), (0, 0, .56)], .022, CORAL, seg=9, grad=0)
    stack(m, [(-.45, .15, -.045, .045, .03), (-.3, .13, -.045, .045, .03), (-.21, .06, -.035, .035, .025), (-.15, .028, -.026, .026, .02)], "#e2b659", 3)
    for i in range(22):
        x = -.15 + .3 * i / 21
        for y in (-.035, .035):
            m.tube([(x * .42, y * .7, -.2), (x * .86, y * 1.1, -.33), (x * 1.08 + rnd.uniform(-.01, .01), y * 1.5, -.475 + rnd.uniform(-.012, .012))], [.007, .008, .004], ["#efc872", "#d6a548", "#e2b659"][i % 3], seg=4, grad=0)
    for z, w in ((-.245, .088), (-.285, .112)):
        m.tube([(-w, -.05, z), (0, -.06, z), (w, -.05, z), (w, .05, z), (0, .06, z), (-w, .05, z), (-w, -.05, z)], .007, CORAL, seg=5, grad=0)
    m.finish(ground=False, ao=.2)

    m = Mesh("hammer")           # the handle points forwards from the paw
    m.tube([(0, .09, 0), (0, 0, 0), (0, -.27, 0)], [.021, .017, .014], WOOD_L, seg=9, smooth=3)
    m.tube([(0, .1, 0), (0, .03, 0)], .023, TEAL, seg=9, grad=0)
    m.box((.05, .062, .07), (0, -.27, 0), IRON, bevel=.012, seg=2)
    m.cyl(.034, .036, .055, (0, -.27, -.085), "#5b6b6e", seg=14, bevel=.006)
    m.poly([(-.02, 0), (.02, 0), (.014, .075), (-.014, .075)], .05, "#5b6b6e", (0, -.27, .03), bevel=.005)
    m.finish(ground=False, ao=.2)

    m = Mesh("brush")            # points forwards; its tip has just been in the blue
    m.tube([(0, .1, -.012), (0, 0, 0), (0, -.13, .012)], [.007, .012, .009], CORAL, seg=8, smooth=3)
    m.tube([(0, -.125, .011), (0, -.165, .015)], .0125, "#c9d2d6", seg=9, grad=0)
    m.ball(.017, (0, -.187, .018), "#5a4636", scale=(1, 1.6, 1), sub=2, grad=0)
    m.ball(.014, (0, -.211, .021), BLUE, scale=(1, 1.5, 1), sub=2, grad=0)
    m.finish(ground=False, ao=0)

    m = Mesh("knitting")         # held between two paws: needles, and a scarf that has become quite long
    cx, y0 = .19, -.05
    for s in (-1, 1):
        m.tube([(cx - s * .16, y0 + .02 * s, -.035), (cx + s * .1, y0 - .02 * s, .085)], [.0085, .006], "#c98d55", seg=6, grad=0)
        m.ball(.018, (cx - s * .165, y0 + .02 * s, -.038), [GOLD, CORAL][s > 0], sub=2, grad=0)
    rows = [("#f2715c", 5), ("#fff4dc", 2), ("#4fa39b", 5), ("#fff4dc", 2), ("#f0b83e", 5)]
    z, k = .035, 0
    for color, n in rows:
        for j in range(n):
            y = y0 - .012 - .03 * sin(k * .22)
            for i in range(9):
                m.ball(.0125, (cx - .076 + i * .019, y + (.003 if i % 2 else 0), z), color, scale=(.86, .8, 1), sub=1, grad=0)
            z -= .0205; k += 1
    for i in range(6):
        m.tube([(cx - .07 + i * .028, y0 - .02, z + .01), (cx - .07 + i * .028 + rnd.uniform(-.006, .006), y0 - .025, z - .045)], .005, "#f0b83e", seg=4, grad=0)
    m.finish(ground=False, ao=.1)

    m = Mesh("easel")            # the painter stands at -Y and paints the fountain
    for s in (-1, 1):
        m.tube([(s * .34, -.17, 0), (s * .06, .08, 1.42)], [.024, .019], WOOD_L, seg=8)
        m.ball(.03, (s * .34, -.17, .02), WOOD, sub=2, grad=0)
    m.tube([(0, .52, 0), (0, .09, 1.36)], [.024, .019], WOOD, seg=8)
    m.ball(.032, (0, .085, 1.43), CORAL, sub=2, grad=0)
    lean = -.17
    at = lambda x, z, y=0.0: (x, -.055 + (z - .6) * .19 + y, z)
    m.box((.78, .085, .035), at(0, .565, -.02), WOOD_L, rot=(lean, 0, 0), bevel=.01)
    m.box((.7, .03, .56), at(0, .87), "#e9d9b8", rot=(lean, 0, 0), bevel=.008)
    paint_ = lambda w, h, x, z, color, up=.0: m.box((w, .008, h), at(x, z, -.018 - up), color, rot=(lean, 0, 0), bevel=.003, seg=1, grad=0)
    paint_(.64, .5, 0, .87, "#fffaf0"); paint_(.6, .27, 0, .97, "#bfe4f2", .004); paint_(.6, .19, 0, .74, "#b9d977", .004)
    for x, z, r, c in ((-.2, 1.03, .05, WHITE), (-.14, 1.045, .04, WHITE), (.2, .87, .085, "#ff9fbd"), (.15, .84, .06, "#ffb3cc"), (.25, .84, .055, "#ffc3d3"), (-.02, .755, .1, "#d9cdb8"), (-.02, .775, .075, "#7cc8e4"), (-.02, .85, .035, "#7cc8e4"), (-.22, .73, .03, CORAL), (-.16, .715, .025, GOLD), (.17, .7, .028, CORAL)):
        m.ball(r, at(x, z, -.026), c, scale=(1, .12, .8 if z < .8 and r > .06 else 1), rot=(lean, 0, 0), sub=2, grad=0)
    m.box((.05, .012, .1), at(.2, .765, -.026), WOOD_D, rot=(lean, 0, 0), bevel=.003, seg=1, grad=0)
    # paints on the ledge, and a jar with brushes on the ground
    for i, c in enumerate((CORAL, GOLD, BLUE, "#6fb04a")):
        m.cyl(.026, .026, .05, at(-.28 + i * .075, .583, -.045), c, seg=10, bevel=.006)
    m.lathe([(.05, 0), (.062, .03), (.056, .12), (.062, .135)], "#cfe6ec", (.3, .16, 0), seg=16)
    for i, c in enumerate((CORAL, PLUM, TEAL)):
        m.tube([(.3, .16, .04), (.27 + i * .03, .15 + i * .015, .27)], .008, WOOD_L, seg=5, grad=0); m.ball(.015, (.27 + i * .03, .15 + i * .015, .285), c, scale=(1, 1, 1.5), sub=1, grad=0)
    m.finish(ao=.3)

    m = Mesh("workbench")        # the carpenter stands behind it, at +Y
    for x in (-.66, .66):
        for y in (-.22, .22):
            m.box((.09, .09, .56), (x, y, .28), WOOD, rot=(0, 0, 0), bevel=.014)
        m.box((.06, .42, .07), (x, 0, .16), WOOD_D, bevel=.01)
    m.box((1.3, .06, .07), (0, 0, .16), WOOD_D, bevel=.01)
    for i, y in enumerate((-.21, 0, .21)):
        m.box((1.62, .2, .07), (0, y, .595), jitter(lin(PALE), .06), bevel=.014)
    # a vice, a saw, nails in a tin, and curls of wood on the ground
    m.box((.2, .07, .12), (-.6, -.345, .58), "#5b6b6e", bevel=.014); m.tube([(-.6, -.38, .57), (-.6, -.47, .57)], .016, IRON, seg=8); m.tube([(-.68, -.47, .57), (-.52, -.47, .57)], .011, WOOD_L, seg=7)
    m.poly([(0, 0), (.44, .03), (.44, .06), (0, .13)], .008, "#cfd8df", (-.02, -.2, .637), rot=(-pi / 2 + .02, 0, .2)); m.box((.13, .13, .03), (-.08, -.15, .65), CORAL, rot=(0, 0, .2), bevel=.012)
    m.lathe([(.045, 0), (.05, .005), (.05, .07), (.042, .07), (.042, .02)], "#9db7c9", (.62, .14, .63), seg=16)
    for i in range(7):
        a = i * .9; m.tube([(.62 + .02 * cos(a), .14 + .02 * sin(a), .66), (.62 + .035 * cos(a), .14 + .035 * sin(a), .73)], .005, IRON, seg=4, grad=0)
    # a very small chair, nearly finished
    c0 = Vector((.3, -.05, .63))
    P = lambda x, y, z: tuple(c0 + Vector((x, y, z)))
    for x in (-.1, .1):
        for y in (-.09, .09): m.tube([P(x, y, 0), P(x, y, .17)], .013, WOOD_L, seg=7)
        m.tube([P(x, .09, .17), P(x * .92, .115, .4)], .012, WOOD_L, seg=7)
    m.box((.25, .23, .03), P(0, 0, .18), "#d79a5c", bevel=.01)
    for z in (.28, .36): m.box((.2, .018, .045), P(0, .108, z), "#d79a5c", bevel=.007)
    # planks leaning on the end, and shavings
    for i in range(3):
        m.box((.05, .17, 1.15), (.86 + i * .055, -.05 + i * .06, .56), jitter(lin(PALE), .1), rot=(0, -.14, 0), bevel=.01)
    for i in range(16):
        x, y, a = rnd.uniform(-.8, .8), rnd.uniform(-.62, .5), rnd.uniform(0, 6)
        m.tube([(x + .035 * cos(a + t * 1.3) * (1 - t * .1), y + .035 * sin(a + t * 1.3), .012 + t * .006) for t in range(5)], .009, ["#f0cf9c", PALE][i % 2], seg=4, grad=0)
    m.finish(ao=.4)

    m = Mesh("woolbasket")
    basket(m, .46, .36, .24, (0, 0, 0))
    for x, y, z, r, c in ((-.1, -.04, .26, .11, CORAL), (.1, -.05, .255, .105, TEAL), (0, .08, .27, .1, GOLD), (.02, -.02, .36, .085, "#ff9fbd")):
        m.ball(r, (x, y, z), c, sub=2)
        for k in range(5):
            hoop(m, (x, y, z), r * .98, .007, c, 'XYZ'[k % 3], 16, 4, a0=k)
    m.tube([(.1, -.05, .15), (.3, -.16, .02), (.42, -.05, .012), (.52, -.16, .012)], .008, TEAL, seg=5, smooth=5, grad=0)
    m.finish(ao=.3)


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
    build_counter(); build_tea(); build_flowers(); build_cakes(); build_places(); build_station(); build_more(); build_tray(); build_trades()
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
        w = max(.5, o.dimensions.x + .2)
        if x + w > 12:
            x = 0; y -= row + .5; row = 0
        o.location = (x + w / 2, y, 0)
        x += w
        row = max(row, o.dimensions.y, .4)
    return {"objects": len(tris), "total": sum(tris.values()), "tris": tris, "bytes": os.path.getsize(OUT)}


result = run()
