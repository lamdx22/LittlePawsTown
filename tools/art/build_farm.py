# The player's farm: what can be built there, who lives there, what they give, and the player's house as it grows.
# Builds it into tools/art/farm.raw.glb; `npm run art:pack-farm` compresses that to src/assets/farm.glb.
#
# It borrows the helpers of build_city.py and works in its own scene, "LittlePawsFarm".
#
# Everything faces -Y and stands on z = 0, unless a comment says otherwise. "roof" and "wall" are left white for the game to
# tint: on the farm the roofs, on the house the roof and the walls, on a hen her feathers. Where each thing stands is written
# down in src/core/farmland.ts. The houses keep the door and the footprint of "cottage2" (build_city.py). 1 unit = 1 metre.

import bpy, math, os, random
from mathutils import Vector, Matrix

ROOT = globals().get("LPT_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CITY = {"__name__": "lpt_city", "__file__": os.path.join(ROOT, "tools", "art", "build_city.py"), "LPT_ROOT": ROOT, "LPT_RUN": False}
exec(compile(open(CITY["__file__"], encoding="utf8").read(), "build_city.py", "exec"), CITY)
Mesh, HELP, lin, T, merge, jitter, grey, paw = (CITY[k] for k in ("Mesh", "HELP", "lin", "T", "merge", "jitter", "grey", "paw"))
hoop, sweep, stack, cushion, daisy, double, tuft, rrect, arched, basket, lamp, post = (CITY[k] for k in ("hoop", "sweep", "stack", "cushion", "daisy", "double", "tuft", "rrect", "arched", "basket", "lamp", "post"))
roof, cone, walls, win, door, chimney, ivy, glasshouse = (CITY[k] for k in ("roof", "cone", "walls", "win", "door", "chimney", "ivy", "glasshouse"))
OUT = os.path.join(ROOT, "tools", "art", "farm.raw.glb")
SCENE = "LittlePawsFarm"
rnd = random.Random(41)
HELP["rnd"] = rnd
CITY["rnd"] = rnd
pi, sin, cos = math.pi, math.sin, math.cos

WOOD, WOOD_D, WOOD_L, PALE = "#9a663c", "#6d472c", "#c08a56", "#e6c092"
CREAM, WHITE, IRON, GOLD, STONE = "#fff4dc", "#fffaf0", "#4a5557", "#f0b83e", "#c4bcae"
LEAF, LEAF_D, LEAF_L, GLOW = "#569a38", "#2a6f4a", "#9fcb46", "#ffd27a"
RED, RED_D, STRAW, STRAW_D = "#d8604a", "#b24636", "#f2cd6a", "#d9a847"


def tiles(m, a, b, c, d, rows, cols, tone=.8, kind="roof"):
    """A slope of rounded tiles on the four corners a b (eave, left to right seen from outside) and d c (ridge)."""
    a, b, c, d = (Vector(p) for p in (a, b, c, d))
    n = (b - a).cross(d - a).normalized()
    n = n if n.z > 0 else -n
    at = lambda u, t: (a.lerp(b, u)).lerp(d.lerp(c, u), t)
    m.raw([a, b, c, d], grey(tone * .55), kind, n)
    for r in range(rows):
        t0, t1 = r / rows, min(1, (r + 1.2) / rows)
        for i in range(cols + r % 2):
            u0, u1 = max(0, (i - (.5 if r % 2 else 0)) / cols + .004), min(1, (i + 1 - (.5 if r % 2 else 0)) / cols - .004)
            if u1 - u0 < .01:
                continue
            k = tone * rnd.uniform(.84, 1.08) * (.88 + .18 * t0)
            col = Vector((k * rnd.uniform(.97, 1.03), k, k * rnd.uniform(.94, 1.02)))
            um = (u0 + u1) / 2
            p0, pm, p1 = at(u0, t0) + n * .055, at(um, max(0, t0 - .2 / rows)) + n * .06, at(u1, t0) + n * .055
            m.raw([p0, pm, p1, at(u1, t1) + n * .02, at(u0, t1) + n * .02], col, kind, n)
            for p, q in ((p0, pm), (pm, p1)):
                m.raw([p, q, q - n * .055, p - n * .055], col * .72, kind, (a - d).normalized())


def straw(m, p, r, n=16, h=.1):
    """Loose straw on the ground."""
    for _ in range(n):
        a, q = rnd.uniform(0, 2 * pi), r * math.sqrt(rnd.random())
        x, y, b = p[0] + q * cos(a), p[1] + q * sin(a), rnd.uniform(0, 2 * pi)
        l = rnd.uniform(.08, .16)
        m.tube([(x - l * cos(b), y - l * sin(b), p[2] + .01), (x, y, p[2] + rnd.uniform(.02, h)), (x + l * cos(b), y + l * sin(b), p[2] + .012)], .011, jitter(lin(rnd.choice([STRAW, STRAW_D])), .1), seg=3, grad=0)


def cross(m, loc, w, h, col, t=.07, ang=0.0):
    """The white frame and the X of a stable door; `loc` is the middle of its foot."""
    q = Mesh("t")
    for x in (-w / 2 + t / 2, w / 2 - t / 2):
        q.bx((t, .05, h), (x, 0, h / 2), col)
    for z in (t / 2, h * .5, h - t / 2):
        q.bx((w, .05, t), (0, 0, z), col)
    for z0 in (0, h * .5):
        hh, a = h * .5, math.atan2(h * .5, w)
        for s in (-1, 1):
            q.bx((math.hypot(w, hh) * .94, .045, t * .8), (0, 0, z0 + hh / 2), col, rot=(0, s * a, 0))
    merge(m, q, Matrix.Translation(loc) @ Matrix.Rotation(ang, 4, 'Z'))


def flowers(m, x0, x1, y, z, n, r=.075):
    """Something in bloom along a wall."""
    for i in range(n):
        x = x0 + (x1 - x0) * (i + .5) / n
        tuft(m, (x, y, z), .16, LEAF, 5)
        double(m, (x + rnd.uniform(-.03, .03), y - .03, z + .16 + rnd.uniform(0, .07)), r, rnd.choice(["#ff9fbd", "#ffd04f", "#ffffff", "#f2637e"]), tilt=(.5, 0))


# ─────────────────────────────── buildings ───────────────────────────────
def build_barn():
    m = Mesh("barn")            # 4.5 wide, 4 deep, 4.3 high: a red barn with a bent roof; the cow looks out of the right half of its door
    W, D, EAVE, KNEE, TOP = 2.05, 1.8, 1.95, (1.48, 3.1), 3.85
    line = lambda x: (EAVE + (KNEE[1] - EAVE) * (W - abs(x)) / (W - KNEE[0])) if abs(x) > KNEE[0] else (TOP - (TOP - KNEE[1]) * abs(x) / KNEE[0])
    prof = [(-W, .22), (W, .22), (W, EAVE), (KNEE[0], KNEE[1]), (0, TOP), (-KNEE[0], KNEE[1]), (-W, EAVE)]
    m.poly(prof, D * 2 - .1, RED, grad=.16)
    # its boards
    for s in (-1, 1):
        n = 12
        for i in range(n):
            x0, x1 = -W + 2 * W * i / n + .012, -W + 2 * W * (i + 1) / n - .012
            y = s * (D - .03 + rnd.uniform(-.006, .008))
            pts = [(x0, y, .24), (x1, y, .24), (x1, y, line(x1) - .02)] + ([(0, y, TOP - .02)] if x0 < 0 < x1 else []) + [(k, y, KNEE[1] - .02) for k in (KNEE[0], -KNEE[0]) if x0 < k < x1] + [(x0, y, line(x0) - .02)]
            m.raw(pts, jitter(lin(RED), .07), False, (0, s, 0))
        for i in range(10):
            y0, y1 = -D + 2 * D * i / 10 + .012, -D + 2 * D * (i + 1) / 10 - .012
            m.raw([(s * (W + .012), y0, .24), (s * (W + .012), y1, .24), (s * (W + .012), y1, EAVE), (s * (W + .012), y0, EAVE)], jitter(lin(RED), .07), False, (s, 0, 0))
    # a foot of stones
    for i in range(15):
        for s in (-1, 1):
            m.box((.27, .2, .26 + rnd.uniform(-.03, .04)), (-W + .13 + i * .275, s * (D + .01), .13), jitter(lin(STONE), .13), bevel=.05, seg=1)
    for i in range(12):
        for s in (-1, 1):
            m.box((.2, .29, .26 + rnd.uniform(-.03, .04)), (s * (W + .03), -D + .16 + i * .3, .13), jitter(lin(STONE), .13), bevel=.05, seg=1)
    # white corners and the white line under the roof
    for x in (-W, W):
        for y in (-D, D):
            m.bx((.15, .15, EAVE), (x, y, EAVE / 2 + .1), WHITE)
    for s in (-1, 1):
        y = s * (D + .01)
        for a, b in (((-W, EAVE), (-KNEE[0], KNEE[1])), ((-KNEE[0], KNEE[1]), (0, TOP)), ((0, TOP), (KNEE[0], KNEE[1])), ((KNEE[0], KNEE[1]), (W, EAVE))):
            m.tube([(a[0], y, a[1] - .06), (b[0], y, b[1] - .06)], .06, WHITE, seg=4, grad=0)
        m.bx((W * 2, .07, .1), (0, y, EAVE), WHITE)
    # the roof: two slopes on each side, 14 cm over the walls
    Y = D + .24
    for s in (-1, 1):
        p = lambda x, z, y: (s * x, y * s, z)
        tiles(m, p(W + .2, EAVE - .2, Y), p(W + .2, EAVE - .2, -Y), p(KNEE[0] + .03, KNEE[1] + .06, -Y), p(KNEE[0] + .03, KNEE[1] + .06, Y), 5, 9)
        tiles(m, p(KNEE[0] + .08, KNEE[1] + .02, Y), p(KNEE[0] + .08, KNEE[1] + .02, -Y), p(0, TOP + .08, -Y), p(0, TOP + .08, Y), 5, 9, .84)
        for y in (-Y, Y):
            m.tube([(s * (W + .22), y, EAVE - .2), (s * (KNEE[0] + .06), y, KNEE[1] + .06), (0, y, TOP + .1)], .07, WHITE, seg=5, grad=0)
    m.tube([(0, -Y - .02, TOP + .13), (0, Y + .02, TOP + .13)], .1, grey(.62), seg=6, glow="roof", grad=.1)
    # the front: a double door with two halves on each side, the upper one on the right is open
    y = -D - .05
    m.poly(arched(1.9, 1.95, r=.35), .12, WHITE, (0, y + .01, .02), grad=.05)
    m.bx((1.62, .1, 1.66), (0, y - .02, .87), "#4a2f26")
    m.bx((.78, .06, 1.62), (-.41, y - .06, .85), RED_D); cross(m, (-.41, y - .1, .05), .76, 1.6, WHITE)
    m.bx((.78, .06, .8), (.41, y - .06, .44), RED_D)
    for x in (.05, .77):
        m.bx((.07, .05, .8), (x, y - .1, .44), WHITE)
    for z in (.08, .8):
        m.bx((.78, .05, .08), (.41, y - .1, z), WHITE)
    for s in (-1, 1):
        m.bx((.95, .045, .06), (.41, y - .1, .44), WHITE, rot=(0, s * .76, 0))
    t = Mesh("t")                # the open half, swung out against the wall
    t.bx((.76, .06, .78), (.38, 0, .39), RED_D); cross(t, (.38, -.05, 0), .76, .78, WHITE, .06)
    merge(m, t, Matrix.Translation((.84, y - .08, .9)) @ Matrix.Rotation(-.32, 4, 'Z'))
    for k in range(9):           # straw in the dark behind it
        m.ball(.15, (.14 + (k % 3) * .26, y - .05, .9 + (k // 3) * .06), jitter(lin(STRAW), .1), sub=1, scale=(1, .4, .7))
    # the hayloft: a door under the ridge, full of hay, with a beam and a hook
    m.poly(arched(1.0, .98), .1, WHITE, (0, y + .02, 2.24), grad=.05)
    m.poly(arched(.82, .86), .12, "#4a2f26", (0, y + .01, 2.28))
    for i in range(12):
        m.ball(.16, (rnd.uniform(-.28, .28), y - .07 - rnd.uniform(0, .1), 2.4 + rnd.uniform(0, .2)), jitter(lin(rnd.choice([STRAW, STRAW, STRAW_D])), .1), sub=1, scale=(1.1, .8, .8))
    straw(m, (0, y - .16, 2.46), .34, 18, .16)
    m.bx((.1, .72, .1), (0, y - .25, 3.44), WOOD_D)
    m.tube([(0, y - .52, 3.4), (0, y - .52, 3.16), (.05, y - .52, 3.1), (.02, y - .52, 3.04)], .018, IRON, seg=5)
    # a window on each side of the door, a lamp, and a horseshoe for luck
    for x in (-1.52, 1.62):
        win(m, (x, -D - .02, 1.22), .42, .5, round_=False, box=x < 0)
    m.bx((.05, .2, .05), (-1.06, y - .1, 1.74), IRON); lamp(m, (-1.06, y - .19, 1.74), .11, IRON)
    hoop(m, (0, y - .1, 2.1), .085, .022, GOLD, 'Y', 14, 6, a0=0)
    for sx in (-1, 1):
        win(m, (sx * (W + .02), -.55, 1.2), .55, .6, ang=sx * pi / 2, round_=False, box=False)
        win(m, (sx * (W + .02), .75, 1.2), .55, .6, ang=sx * pi / 2, round_=False, box=False)
    # a weathercock
    m.cyl(.025, .02, .5, (0, .3, TOP + .15), IRON, seg=6)
    t = Mesh("t")
    t.bx((.5, .02, .03), (0, 0, 0), GOLD); t.poly([(.2, -.06), (.36, .015), (.2, .09)], .02, GOLD)
    t.ball(.09, (0, 0, .13), GOLD, scale=(1.2, .3, .9), sub=2); t.ball(.05, (.1, 0, .23), GOLD, scale=(1, .4, 1), sub=1)
    t.poly([(-.08, .1), (-.22, .28), (-.14, .06)], .02, GOLD)
    merge(m, t, Matrix.Translation((0, .3, TOP + .6)) @ Matrix.Rotation(.5, 4, 'Z'))
    flowers(m, -1.95, -1.05, y - .16, 0, 4)
    straw(m, (.35, -D - .5, 0), .7, 34)
    m.finish(rays=20, ao=.42)


def build_coop():
    m = Mesh("coop")             # 2.6 wide, 1.9 deep, 2.4 high: a house on legs, with a ladder for hens and nests at the side
    Z, W, D, H = .52, .95, .62, 1.05
    for x in (-W + .08, W - .08):
        for y in (-D + .08, D - .08):
            m.box((.13, .13, Z + .1), (x, y, (Z + .1) / 2), WOOD, bevel=.02, seg=1)
            m.box((.22, .22, .09), (x, y, .045), jitter(lin(STONE), .1), bevel=.03, seg=1)
    m.box((W * 2 + .16, D * 2 + .16, .09), (0, 0, Z), WOOD_L, bevel=.02, seg=1)
    m.bx((W * 2 - .04, D * 2 - .04, H), (0, 0, Z + H / 2), "#f3c464")
    for i in range(7):           # boards, one over the other
        z = Z + .05 + i * H / 7
        for s in (-1, 1):
            m.bx((W * 2, .05, H / 7 + .02), (0, s * D, z + H / 14), jitter(lin("#f7cf74"), .04), rot=(s * .1, 0, 0))
            m.bx((.05, D * 2, H / 7 + .02), (s * W, 0, z + H / 14), jitter(lin("#f7cf74"), .04), rot=(0, -s * .1, 0))
    for x in (-W, W):
        for y in (-D, D):
            m.bx((.11, .11, H + .04), (x, y, Z + H / 2), WHITE)
    roof(m, W * 2 + .62, D * 2 + .72, .78, Z + H - .08, rows=4, sag=.03, gable=True, trim=WHITE)
    for s in (-1, 1):            # the gables are boards, too
        m.poly([(-D, 0), (D, 0), (0, .66)], .05, "#f7cf74", (s * W, 0, Z + H - .04), rot=(0, 0, pi / 2))
        m.ball(.09, (s * (W + .035), 0, Z + H + .2), WHITE, scale=(.4, 1, 1), sub=2); m.ball(.06, (s * (W + .06), 0, Z + H + .2), "#4a2f26", scale=(.4, 1, 1), sub=2)
    # the little door and its ladder
    m.poly(arched(.5, .66), .1, WHITE, (-.42, -D - .02, Z + .06), grad=.05)
    m.poly(arched(.38, .57), .12, "#4a2f26", (-.42, -D - .03, Z + .08))
    a, b = Vector((-.42, -D - .06, Z + .06)), Vector((-.42, -D - 1.0, .03))
    d = b - a
    m.box((.4, d.length, .045), (a + b) / 2, WOOD_L, rot=(math.atan2(-d.z, -d.y) + 0, 0, 0), bevel=.01, seg=1)
    for i in range(6):
        p = a.lerp(b, (i + .7) / 6.4)
        m.bx((.38, .045, .04), (p.x, p.y, p.z + .035), WOOD)
    # a window with a heart in the shutter, and a box of flowers
    win(m, (.38, -D - .02, Z + .6), .5, .42, round_=False)
    # nests: a box on the right with a lid a paw can lift; an egg lies in the opening
    m.box((.5, .92, .42), (W + .24, 0, Z + .24), "#eab452", bevel=.02, seg=1)
    m.box((.62, 1.02, .05), (W + .25, 0, Z + .52), grey(.8), rot=(0, .34, 0), bevel=.01, seg=1, glow="roof")
    for i in (-1, 1):
        m.poly(arched(.3, .28), .06, "#4a2f26", (W + .48, i * .22, Z + .1), rot=(0, 0, pi / 2))
        m.ball(.1, (W + .5, i * .22, Z + .13), STRAW, scale=(.5, 1.3, .5), sub=1); m.ball(.065, (W + .52, i * .22, Z + .2), "#fff3e0" if i < 0 else "#e2a878", scale=(.8, 1, 1.15), sub=2)
    # a lamp at the corner, corn in a bowl, straw
    m.bx((.05, .22, .05), (-W, -D - .12, Z + H - .12), IRON); lamp(m, (-W, -D - .2, Z + H - .12), .085, IRON)
    m.lathe([(.12, 0), (.2, .06), (.22, .11), (.19, .11), (.15, .07)], "#6bb0ae", loc=(.42, -D - .55, 0), seg=16)
    m.ball(.16, (.42, -D - .55, .07), "#f6c94e", scale=(1, 1, .32), sub=2)
    straw(m, (-.1, -D - .55, 0), .6, 26); straw(m, (0, 0, 0), .8, 20)
    m.finish(rays=20)


def build_tower():
    m = Mesh("watertower")       # 2 wide, 4.6 high, on four legs; it has a ladder on the left and a pipe with a tap in front
    Z, R = 2.05, .82
    feet, tops = [], []
    for sx in (-1, 1):
        for sy in (-1, 1):
            a, b = Vector((sx * .84, sy * .84, 0)), Vector((sx * .6, sy * .6, Z))
            feet.append(a); tops.append(b)
            m.box((.3, .3, .14), (a.x, a.y, .07), jitter(lin(STONE), .1), bevel=.04, seg=1)
            m.tube([a + Vector((0, 0, .1)), b], [.085, .075], WOOD, seg=6)
    P = lambda i, t: feet[i].lerp(tops[i], t)
    for i, j in ((0, 1), (1, 3), (3, 2), (2, 0)):
        for t0, t1 in ((.12, .52), (.55, .95)):
            m.tube([P(i, t0), P(j, t1)], .035, WOOD_L, seg=5); m.tube([P(j, t0), P(i, t1)], .035, WOOD_L, seg=5)
        m.tube([P(i, .53), P(j, .53)], .05, WOOD, seg=5)
    m.cyl(R + .2, R + .2, .1, (0, 0, Z), WOOD_L, seg=20)
    for i in range(12):
        a = 2 * pi * i / 12
        m.cyl(.022, .022, .26, ((R + .15) * cos(a), (R + .15) * sin(a), Z + .1), WHITE, seg=5)
    hoop(m, (0, 0, Z + .36), R + .15, .026, WHITE, 'Z', 24, 5)
    n = 20                       # staves, held by hoops
    for i in range(n):
        a = 2 * pi * (i + .5) / n
        m.box((2 * R * sin(pi / n) * 1.02, .08, 1.35), (R * sin(a), -R * cos(a), Z + .78), jitter(lin("#d29a62"), .1), rot=(0, 0, a), bevel=.012, seg=1)
    m.cyl(R - .02, R - .02, 1.3, (0, 0, Z + .1), "#a8743f", seg=20)
    for z in (.28, .78, 1.28):
        hoop(m, (0, 0, Z + z), R + .045, .024, "#6fa7b0", 'Z', 26, 6)
    cone(m, R + .2, .82, Z + 1.42, rows=4, flare=1.05, tip=GOLD, seg=14)
    t = Mesh("t")                # a drop of water on the front
    t.poly([(.2 * s * sin(q) * (1 - .55 * q / pi) , -.2 * cos(q) + .1 * (q / pi) ** 3) for s, q in [(1, pi * i / 9) for i in range(10)] + [(-1, pi * i / 9) for i in range(8, 0, -1)]], .05, "#8fd6ef")
    t.poly(rrect(.62, .62, .14), .03, WHITE)
    merge(m, t, Matrix.Translation((0, -R - .075, Z + .8)))
    for x in (-.13, .13):        # the ladder
        m.tube([(-1.12, x, .02), (-.98, x, Z + .1), (-1.0, x, Z + .5)], .028, WOOD_D, seg=5)
    for i in range(8):
        z = .22 + i * .25
        m.tube([(-1.12 + .14 * z / Z, -.13, z), (-1.12 + .14 * z / Z, .13, z)], .02, WOOD_D, seg=4)
    m.tube([(.0, 0, Z), (.0, 0, .9), (.0, -.35, .62), (.0, -.95, .6), (.0, -1.0, .5)], .055, "#6fa7b0", seg=8, smooth=3)
    m.tube([(0, -.72, .62), (0, -.72, .74)], .02, IRON, seg=5); hoop(m, (0, -.72, .76), .075, .017, "#e0664a", 'Z', 12, 5)
    m.lathe([(.2, 0), (.26, .05), (.28, .3), (.25, .3), (.22, .08)], "#9aa7ad", loc=(0, -1.0, 0), seg=16); m.cyl(.24, .24, .02, (0, -1.0, .22), "#8fd6ef", seg=16)
    m.finish(rays=18)


def build_gate():
    m = Mesh("farmgate")         # the way in is 2.2 wide; the sign hangs 2 m over it and reads from both sides
    for s in (-1, 1):
        x = s * 1.3
        for i in range(5):
            m.box((.36 - i * .012, .36 - i * .012, .15), (x + rnd.uniform(-.01, .01), rnd.uniform(-.01, .01), .075 + i * .145), jitter(lin(STONE), .12), bevel=.045, seg=1, rot=(0, 0, rnd.uniform(-.06, .06)))
        m.tube([(x, 0, .7), (x + s * .01, 0, 2.5)], [.11, .095], WOOD, seg=8)
        m.tube([(x, 0, 1.95), (x - s * .42, 0, 2.38)], .05, WOOD_L, seg=6)
        m.bx((.05, .24, .05), (x, -.18, 1.8), IRON); lamp(m, (x, -.28, 1.8), .12, IRON)
        for i in range(10):      # roses climb up
            t = i / 9
            p = (x + .13 * sin(i * 2.1) , -.1 + .06 * cos(i * 2.1), .72 + 1.5 * t)
            tuft(m, p, .15, rnd.choice([LEAF, LEAF_D, LEAF_L]), 5)
            if i % 2 == 0:
                double(m, (p[0], p[1] - .1, p[2] + .04), .085, rnd.choice(["#ff8fb0", "#ffd0dc", "#ffffff"]), tilt=(1.1, 0))
    m.tube([(-1.62, 0, 2.5), (0, 0, 2.56), (1.62, 0, 2.5)], .115, WOOD, seg=8, smooth=3)
    for s in (-1, 1):
        m.cyl(.085, .085, .02, (s * 1.635, 0, 2.5), PALE, rot=(0, s * pi / 2, 0), seg=10)
    for x in (-.5, .5):
        m.tube([(x, 0, 2.48), (x, 0, 2.28)], .016, IRON, seg=4)
    m.poly(rrect(1.44, .54, .14), .09, WOOD_L, (0, 0, 2.05)); m.poly(rrect(1.32, .43, .1), .12, WHITE, (0, 0, 2.05))
    for s in (-1, 1):
        t = Mesh("t")
        paw(t, (0, -.066, .0), .24, "#e07a3c")
        for k in (-1, 1):        # a carrot on each side of the paw
            t.lathe([(.005, -.15), (.035, -.06), (.055, .05), (.03, .08)], "#f07f2a", loc=(k * .42, -.07, 0), rot=(0, k * .5, 0), seg=8, scale=(1, .5, 1))
            for q in (-.4, 0, .4):
                t.bx((.022, .014, .1), (k * .42 + k * .055 + q * .06, -.07, .115), LEAF, rot=(0, k * .4 + q, 0))
        merge(m, t, Matrix.Translation((0, 0, 2.05)) @ Matrix.Rotation(0 if s < 0 else pi, 4, 'Z'))
    m.finish(rays=18)


def build_shed():
    m = Mesh("toolshed")         # 2.1 wide, 1.5 deep, 2.2 high: open shelves on the left, a green door, tools at the wall
    W, D = .92, .58
    m.box((W * 2 + .1, D * 2 + .1, .1), (0, 0, .05), jitter(lin(STONE), .06), bevel=.02, seg=1)
    m.bx((W * 2 - .06, D * 2 - .06, 1.7), (0, .02, .92), "#c98f56")
    for s in (-1, 1):
        for i in range(9):
            x = -W + W * 2 * (i + .5) / 9
            m.bx((W * 2 / 9 - .014, .05, 1.72), (x, s * D, .94), jitter(lin("#d39a60"), .09))
        for i in range(6):
            m.bx((.05, D * 2 / 6 - .014, 1.72), (s * W, -D + D * 2 * (i + .5) / 6, .94), jitter(lin("#d39a60"), .09))
        for y in (-D, D):
            m.bx((.1, .1, 1.78), (s * W, y, .95), WHITE)
    roof(m, W * 2 + .5, D * 2 + .62, .56, 1.66, rows=3, sag=.02, trim=WHITE)
    m.poly(arched(.72, 1.42, r=.5), .09, WHITE, (.38, -D - .02, .08), grad=.05); m.poly(arched(.58, 1.33, r=.5), .12, "#5b9a6a", (.38, -D - .025, .09))
    for x in (.24, .38, .52):
        m.bx((.018, .13, 1.1), (x, -D - .03, .68), "#467a53")
    m.ball(.035, (.58, -D - .1, .74), GOLD, sub=2)
    paw(m, (.38, -D - .095, 1.12), .11, WHITE)
    # shelves with seedlings and cans
    for z in (.55, 1.05):
        m.box((.82, .3, .045), (-.47, -D - .16, z), WOOD, bevel=.01, seg=1)
        for x in (-.8, -.14):
            m.bx((.04, .24, .04), (x, -D - .13, z - .08), WOOD_D, rot=(.6, 0, 0))
        for i in range(4):
            x = -.76 + i * .195
            if (i + (z > 1)) % 4 == 3:
                m.lathe([(.06, 0), (.07, .02), (.07, .15), (.06, .16)], "#6bb0ae", loc=(x, -D - .17, z + .022), seg=10); continue
            m.lathe([(.05, 0), (.075, .1), (.082, .1), (.082, .125), (.06, .12)], "#d0764c", loc=(x, -D - .17, z + .022), seg=10)
            tuft(m, (x, -D - .17, z + .13), .1, LEAF_L, 5)
            if rnd.random() < .7:
                daisy(m, (x, -D - .19, z + .24), .045, rnd.choice(["#ffffff", "#ffd04f", "#ff9fbd"]), n=6, tilt=(.7, 0))
    # a rake, a spade and a hoe against the right wall, a coil of hose
    for i, x in enumerate((-.4, -.05, .3)):
        m.tube([(W + .3, x, .02), (W + .07, x, 1.45)], .022, WOOD_L, seg=5)
    m.poly(rrect(.2, .26, .06), .025, "#9aa7ad", (W + .33, -.4, .13), rot=(0, 0, pi / 2))
    m.bx((.05, .3, .04), (W + .12, -.05, 1.45), IRON)
    for i in range(6):
        m.bx((.02, .018, .09), (W + .15, -.18 + i * .052, 1.4), IRON)
    m.poly([(-.1, 0), (.1, 0), (.07, .12), (-.07, .12)], .03, "#9aa7ad", (W + .32, .3, .03), rot=(0, 0, pi / 2))
    for i in range(3):
        hoop(m, (-W - .06 - i * .025, .05, .95), .19 - i * .012, .024, "#6aa862", 'X', 18, 5)
    flowers(m, -.86, -.1, -D - .2, 0, 4, .065)
    m.finish(rays=18)


def build_small():
    m = Mesh("trough")           # 1.4 wide, water for whoever is thirsty
    stack(m, [(0, .6, -.2, .2, .06), (.06, .62, -.22, .22, .07), (.4, .68, -.27, .27, .08), (.4, .61, -.2, .2, .06), (.3, .58, -.17, .17, .05)], WOOD_L, 4, (0, 0, .06), grad=.12)
    for x in (-.4, .4):
        m.box((.12, .56, .12), (x, 0, .06), WOOD_D, bevel=.02, seg=1)
        sweep(m, [(x, -.24, .08), (x, -.29, .46)], [(-.035, -.012), (.035, -.012), (.035, .012), (-.035, .012)], IRON)
    m.poly(rrect(1.2, .38, .06), .02, "#8fd6ef", (0, 0, .39), rot=(pi / 2, 0, 0), grad=0)
    m.finish(rays=16)

    m = Mesh("sprinkler")        # stands between the beds; the head is at .62
    m.cyl(.1, .08, .05, (0, 0, 0), "#9aa7ad", seg=12); m.cyl(.025, .025, .55, (0, 0, .04), "#6fa7b0", seg=8)
    m.ball(.055, (0, 0, .6), GOLD, sub=2)
    for s in (-1, 1):
        m.tube([(0, 0, .6), (s * .13, 0, .63), (s * .17, 0, .68)], .017, GOLD, seg=6)
    m.finish(rays=8)

    m = Mesh("haystack")         # a loose heap, 1.7 wide, with a fork in it
    prof = [(.82, 0), (.86, .12), (.78, .5), (.56, .92), (.24, 1.22), (.02, 1.3)]
    m.lathe(prof, STRAW, seg=18, grad=.2)
    for _ in range(190):
        a, z = rnd.uniform(0, 2 * pi), 1.27 * rnd.random() ** 1.1
        r = next(r0 + (r1 - r0) * (z - z0) / (z1 - z0) for (r0, z0), (r1, z1) in zip(prof, prof[1:]) if z <= z1)
        p = Vector((r * cos(a), r * sin(a), z))
        q = Vector((cos(a), sin(a), .5)).cross(Vector((0, 0, 1))) * rnd.uniform(-.14, .14) + Vector((cos(a) * .05, sin(a) * .05, -rnd.uniform(.1, .22)))
        m.tube([p, p + q * .5 + Vector((cos(a), sin(a), .3)) * .05, p + q], .014, jitter(lin(rnd.choice([STRAW, STRAW, STRAW_D, "#fff0b0"])), .08), seg=3, grad=0)
    m.tube([(.3, -.5, .55), (.75, -1.0, 1.35)], .025, WOOD, seg=6)
    m.finish(rays=16)


# ─────────────────────────────── who lives there ───────────────────────────────
def build_hen():
    m = Mesh("hen")              # .5 high; her feathers take a colour
    for s in (-1, 1):
        m.tube([(s * .06, 0, .13), (s * .062, -.005, .02)], .013, "#f0a03e", seg=5, grad=0)
        for a in (-.5, 0, .5):
            m.tube([(s * .062, -.005, .012), (s * .062 + .06 * sin(a), -.005 - .06 * cos(a), .008)], .01, "#f0a03e", seg=4, grad=0)
    m.lathe([(.03, -.15), (.115, -.12), (.165, -.02), (.16, .06), (.11, .13), (.03, .16)], grey(.94), loc=(0, .03, .25), seg=16, scale=(.94, 1.2, 1), glow="roof", grad=.16)
    m.lathe([(.12, 0), (.105, .06), (.085, .13), (.075, .18)], grey(.97), loc=(0, -.08, .3), rot=(.25, 0, 0), seg=14, glow="roof", grad=.05)
    m.ball(.088, (0, -.125, .47), grey(1), scale=(.95, 1, 1), sub=3, glow="roof", grad=.05)
    for i, (x, r) in enumerate(((0, 0), (-.05, -.35), (.05, .35), (-.028, -.18), (.028, .18))):     # a fan of a tail
        m.ball(.075, (x, .22 - abs(x) * .3, .37 + .03 * (i == 0)), grey(.86 + .05 * (i % 2)), scale=(.34, .8, 1.15), rot=(-.75, r, 0), sub=2, glow="roof", grad=.1)
    for s in (-1, 1):
        m.ball(.115, (s * .145, .05, .265), grey(.86), scale=(.32, 1.15, .74), rot=(.28, 0, 0), sub=2, glow="roof", grad=.12)
        for i in range(3):
            m.ball(.05, (s * .165, .1 + i * .035, .255 - i * .022), grey(.78), scale=(.3, 1.1, .5), rot=(.4, 0, 0), sub=1, glow="roof")
        m.ball(.0165, (s * .06, -.188, .485), "#2e2320", sub=2, grad=0); m.ball(.0055, (s * .057, -.203, .491), "#ffffff", sub=1, grad=0)
        m.ball(.02, (s * .068, -.172, .452), "#ffb0a0", scale=(.6, .7, .6), sub=1, grad=0)
    m.lathe([(.03, 0), (.018, .035), (.002, .062)], "#f5a63a", loc=(0, -.2, .462), rot=(pi / 2 + .15, 0, 0), seg=8, scale=(1, .8, 1))
    for y, z, r in ((-.17, .56, .026), (-.13, .578, .032), (-.088, .565, .027)):
        m.ball(r, (0, y, z), "#e5483e", scale=(.55, 1, 1.15), sub=2, grad=0)
    for s in (-1, 1):
        m.ball(.02, (s * .014, -.205, .415), "#e5483e", scale=(.6, .6, 1.2), sub=1, grad=0)
    m.finish(ground=False, rays=14)

    m = Mesh("chick")
    for s in (-1, 1):
        m.tube([(s * .03, 0, .05), (s * .032, 0, .006)], .008, "#f0a03e", seg=4, grad=0); m.ball(.018, (s * .032, -.012, .006), "#f0a03e", scale=(1, 1.4, .4), sub=1, grad=0)
    m.ball(.078, (0, .01, .105), "#ffd95c", scale=(.95, 1.1, .95), sub=3); m.ball(.056, (0, -.035, .195), "#ffe06e", sub=3)
    for s in (-1, 1):
        m.ball(.04, (s * .07, .02, .11), "#f6c743", scale=(.35, 1.1, .7), rot=(.3, 0, 0), sub=2); m.ball(.0095, (s * .032, -.083, .205), "#2e2320", sub=1, grad=0)
    m.lathe([(.016, 0), (.002, .03)], "#f5943a", loc=(0, -.085, .19), rot=(pi / 2, 0, 0), seg=6)
    m.finish(ground=False, rays=8)


def build_cow():
    PATCH, PINK, HOOF = "#a86a48", "#ffb9b4", "#6b5148"
    m = Mesh("cow_body")         # 1.4 long, .95 high at the back; the head joins at (0, -.58, .86)
    body = [(-.7, .03), (-.68, .12), (-.62, .22), (-.52, .315), (-.36, .37), (-.15, .395), (.15, .4), (.38, .375), (.54, .315), (.63, .22), (.685, .11), (.7, .03)]
    m.lathe([(r, y) for y, r in body], WHITE, loc=(0, 0, .7), rot=(-pi / 2, 0, 0), seg=26, scale=(.92, .92, 1), grad=.14)
    girth = lambda y: next(r0 + (r1 - r0) * (y - y0) / (y1 - y0) for (y0, r0), (y1, r1) in zip(body, body[1:]) if y <= y1)

    def patch(turn, y, r, n=18):    # a spot that lies on her side: `turn` from the top of her back
        k = [rnd.uniform(.82, 1.14) for _ in range(6)]
        at = lambda i, q: (lambda a, w: (turn + q * r * w * cos(a) / girth(y), y + q * r * w * sin(a) * 1.15))(2 * pi * i / n, 1 + .16 * (k[i * 6 // n % 6] - 1) * 5 * abs(sin(3 * pi * i / n)))
        on = lambda t, v: Vector(((girth(v) + .012) * .92 * sin(t), v, .7 + (girth(v) + .012) * .92 * cos(t)))
        for a, b in ((0, .5), (.5, 1)):
            for i in range(n):
                p = [on(*at(i, a)), on(*at(i + 1, a)), on(*at(i + 1, b)), on(*at(i, b))]
                m.raw(p if a else p[1:], lin(PATCH), False, (sin(turn), 0, cos(turn)))
    for turn, y, r in ((1.0, -.14, .2), (-1.05, .22, .23), (-.75, -.36, .13), (1.2, .4, .14), (.05, .08, .17)):
        patch(turn, y, r)
    for x in (-.18, .18):
        for y in (-.38, .4):
            m.lathe([(.1, 0), (.105, .1), (.092, .3), (.115, .46), (.1, .6)], WHITE, loc=(x, y, 0), seg=14, grad=.08)
            m.lathe([(.112, 0), (.118, .02), (.106, .1), (.1, .1)], HOOF, loc=(x, y, 0), seg=12)
    m.ball(.16, (0, .22, .42), PINK, scale=(1, 1, .62), sub=3)
    for x in (-.06, .06):
        for y in (.17, .27):
            m.ball(.024, (x, y, .33), "#ff9c98", scale=(1, 1, 1.5), sub=1)
    m.tube([(0, .64, .86), (.03, .78, .76), (.05, .8, .55), (.03, .8, .42)], [.028, .024, .02, .02], WHITE, seg=6, smooth=3)
    m.ball(.062, (.03, .8, .36), PATCH, scale=(1, 1, 1.5), sub=2)
    m.finish(ground=False, rays=16)

    m = Mesh("cow_head")         # its origin is where the neck joins the body; it looks to -Y
    m.lathe([(.2, -.12), (.19, .06), (.16, .2)], WHITE, loc=(0, .02, .0), rot=(pi / 2 - .35, 0, 0), seg=14, grad=.05)
    m.ball(.225, (0, -.24, .17), WHITE, scale=(.95, .95, 1.02), sub=3, grad=.08)
    m.ball(.165, (.105, -.24, .26), PATCH, scale=(.75, .95, .85), sub=3, grad=.05)
    m.ball(.165, (0, -.4, .06), PINK, scale=(1.08, .72, .76), sub=3, grad=.08)
    for s in (-1, 1):
        m.ball(.022, (s * .068, -.512, .085), "#d97f7c", scale=(1, .5, .8), sub=2, grad=0)
        m.ball(.035, (s * .105, -.428, .225), "#2e2320", scale=(.85, .6, 1.15), sub=2, grad=0); m.ball(.011, (s * .1, -.449, .243), "#ffffff", sub=1, grad=0)
        m.ball(.036, (s * .165, -.385, .14), "#ffb0a0", scale=(.8, .4, .6), sub=1, grad=0)
        m.ball(.1, (s * .27, -.2, .27), PATCH if s > 0 else WHITE, scale=(1.15, .42, .62), rot=(0, s * .3, 0), sub=2)
        m.ball(.062, (s * .275, -.235, .265), PINK, scale=(1.1, .3, .55), rot=(0, s * .3, 0), sub=2, grad=0)
        m.tube([(s * .1, -.2, .36), (s * .15, -.21, .44), (s * .135, -.22, .5)], [.034, .026, .01], "#f0dcb0", seg=7, smooth=2)
    m.tube([(-.05, -.5, .0), (0, -.515, -.012), (.05, -.5, .0)], .008, "#c96f6c", seg=4, smooth=2, grad=0)
    for i in range(5):           # a tuft between the horns, and a flower in it
        m.ball(.05, (rnd.uniform(-.06, .06), -.27 - rnd.uniform(0, .07), .39), PATCH, scale=(.8, 1, 1), sub=1)
    double(m, (-.1, -.33, .39), .062, "#ffd04f", tilt=(.8, -.4))
    hoop(m, (0, -.05, -.02), .185, .026, "#e0664a", 'Y', 18, 6)
    m.lathe([(.055, 0), (.05, .03), (.035, .07), (.012, .085)], GOLD, loc=(0, -.13, -.27), seg=12)
    m.finish(ground=False, rays=16)


# ─────────────────────────────── what they give, and what one makes of it ───────────────────────────────
def build_items():
    m = Mesh("item_egg")         # two eggs in a nest of straw
    m.lathe([(.12, 0), (.22, .03), (.27, .1), (.25, .13), (.17, .07), (.02, .05)], STRAW_D, seg=18)
    for i in range(34):
        a, r = 2 * pi * i / 34 * 3, .24 + rnd.uniform(-.03, .035)
        z = .06 + rnd.uniform(0, .075)
        m.tube([(r * cos(a), r * sin(a), z), (r * 1.06 * cos(a + .25), r * 1.06 * sin(a + .25), z + .02), (r * cos(a + .5), r * sin(a + .5), z + rnd.uniform(-.02, .02))], .012, jitter(lin(rnd.choice([STRAW, STRAW, STRAW_D])), .1), seg=4, grad=0)
    for x, y, rz, c in ((-.085, -.02, .2, "#fff6ea"), (.09, -.03, -.25, "#e9b283")):
        m.lathe([(.02, -.12), (.075, -.095), (.108, -.03), (.1, .04), (.066, .105), (.02, .135)], c, loc=(x, y, .18), rot=(.15, rz, 0), seg=18, grad=.1)
    m.finish(ground=False)

    m = Mesh("item_milk")        # a bottle with a paper cap and a cow's patch on it
    m.lathe([(.11, 0), (.135, .02), (.135, .24), (.11, .31), (.062, .36), (.06, .42), (.07, .43)], "#fffdf6", seg=20, grad=.1)
    m.lathe([(.075, .42), (.08, .435), (.08, .475), (.06, .485), (.01, .485)], "#5a9fd0", seg=16)
    m.lathe([(.139, .07), (.14, .075), (.14, .1), (.139, .105)], "#8ec6e6", seg=20)
    for a, z, r in ((-.5, .19, .05), (.35, .16, .04), (.05, .235, .032)):
        m.ball(r, (.132 * sin(a), -.132 * cos(a), z), "#a86a48", scale=(1, .3, .85), rot=(0, 0, a), sub=2, grad=0)
    m.finish(ground=False)

    m = Mesh("item_honey")       # a round jar, a cloth on top and a wooden dipper
    m.lathe([(.12, 0), (.17, .03), (.19, .1), (.18, .2), (.14, .25)], "#f5a828", seg=20, grad=.18)
    m.lathe([(.19, .245), (.2, .265), (.15, .31), (.145, .335), (.02, .35)], "#fff0c8", seg=20)
    hoop(m, (0, 0, .262), .148, .014, "#e0664a", 'Z', 18, 5)
    for i in range(8):
        a = 2 * pi * i / 8
        m.ball(.02, (.165 * cos(a), .165 * sin(a), .285), "#ffc93f", sub=1)
    m.poly([(.075 * cos(pi / 3 * i + pi / 6), .075 * sin(pi / 3 * i + pi / 6)) for i in range(6)], .03, "#fff6dc", (0, -.186, .115))
    m.ball(.026, (0, -.206, .115), "#3f3430", scale=(1.25, .5, .9), sub=2); m.bx((.014, .03, .05), (0, -.207, .115), "#ffc93f")
    for s in (-1, 1):
        m.ball(.018, (s * .016, -.206, .142), "#dff2f8", scale=(.7, .5, 1), rot=(0, s * .5, 0), sub=1)
    t = Mesh("t")
    t.cyl(.014, .014, .3, (0, 0, .1), WOOD_L, seg=6)
    for i in range(4):
        t.lathe([(.02, 0), (.045, .01), (.045, .02), (.02, .03)], WOOD_L, loc=(0, 0, i * .027), seg=10)
    merge(m, t, T((.21, -.05, .02), (.12, -.32, 0)))
    m.finish(ground=False)

    m = Mesh("item_apple")
    m.lathe([(.02, .035), (.08, .0), (.16, .05), (.2, .16), (.185, .26), (.12, .32), (.05, .305), (.005, .275)], "#e04438", seg=24, grad=.18)
    m.ball(.05, (-.11, -.135, .24), "#ff9a80", scale=(.8, .35, 1.2), rot=(.35, 0, -.65), sub=2, grad=0)
    m.tube([(0, 0, .28), (.01, 0, .36), (.045, 0, .42)], [.014, .013, .016], WOOD_D, seg=6)
    a, b = Vector((.015, 0, .35)), Vector((.2, -.03, .42))
    for s in (-1, 1):
        m.raw([a, (a + b) / 2 + Vector((0, s * .06, .03)), b, (a + b) / 2 + Vector((0, 0, -.004))], lin(LEAF if s < 0 else LEAF_L), False, (0, 0, 1)); m.raw([a, (a + b) / 2 + Vector((0, s * .06, .03)), b, (a + b) / 2 + Vector((0, 0, -.004))], lin(LEAF_D), False, (0, 0, -1))
    m.finish(ground=False)

    m = Mesh("item_pancakes")    # four of them, butter, honey that runs down, and a strawberry
    m.lathe([(.22, 0), (.31, .02), (.32, .035), (.27, .035), (.03, .03)], "#dfeef0", seg=26); hoop(m, (0, 0, .034), .3, .008, "#6bb0ae", 'Z', 26, 5)
    z = .035
    for i, r in enumerate((.235, .23, .225, .215)):
        x, y = rnd.uniform(-.015, .015), rnd.uniform(-.015, .015)
        m.lathe([(r * .9, 0), (r, .014), (r, .032), (r * .9, .046), (.01, .048)], "#f0c070", loc=(x, y, z), seg=22, grad=.02)
        m.lathe([(r * .86, .046), (r * .8, .0495), (.01, .0505)], "#cf8a3e", loc=(x, y, z), seg=22, grad=0)
        z += .049
    m.lathe([(.15, 0), (.155, .008), (.12, .014), (.01, .016)], "#f5a828", loc=(0, 0, z), seg=18, grad=0)
    for a, l in ((-1.1, .1), (-.35, .15), (.5, .11), (1.2, .06), (2.5, .1), (3.9, .08)):
        p = lambda r, zz: (r * sin(a), -r * cos(a), zz)
        m.tube([p(.12, z + .006), p(.2, z + .004), p(.232, z - .02), p(.24, z - l)], [.03, .028, .024, .026], "#f5a828", seg=6, smooth=2, grad=0)
    m.box((.095, .095, .045), (-.03, .01, z + .03), "#ffef9e", rot=(.06, .05, .5), bevel=.014)
    HELP["berry"](m, (.085, -.05, z + .055), .95, (.5, .4, 0))
    m.finish(ground=False)

    m = Mesh("item_tart")        # apple slices laid like the petals of a rose
    m.lathe([(.2, 0), (.27, .08), (.285, .1), (.24, .1), (.2, .06)], "#d9954a", seg=26)
    for i in range(22):
        a = 2 * pi * i / 22
        m.ball(.035, (.272 * cos(a), .272 * sin(a), .1), "#e8b466", scale=(1, 1, .8), sub=2)
    m.cyl(.24, .24, .03, (0, 0, .06), "#f3c25a", seg=24)
    for r, n, tilt in ((.185, 13, .5), (.115, 9, .75), (.05, 5, 1.0)):
        for i in range(n):
            a = 2 * pi * i / n + r * 7
            t = Mesh("t")
            t.poly([(-.062, 0), (.062, 0), (.052, .035), (.025, .055), (-.025, .055), (-.052, .035)], .014, "#ffe9a8", grad=0)
            t.tube([(-.06, 0, .006), (-.05, 0, .036), (-.024, 0, .057), (.024, 0, .057), (.05, 0, .036), (.06, 0, .006)], .009, "#e2584a", seg=4, grad=0)
            merge(m, t, Matrix.Translation((r * cos(a), r * sin(a), .088)) @ Matrix.Rotation(a + pi / 2 + .25, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X'))
    m.finish(ground=False)


# ─────────────────────────────── the player's house, as it grows ───────────────────────────────
def home(level):
    """Level 2 adds a sun room on the left, 3 an upper floor with a balcony, 4 a round tower. The door, the wing at the street and the ground floor stay."""
    m = Mesh(f"home{level}")
    high = level > 2
    # the main part, on the right
    walls(m, 3.0, 2.8, 2.05, center=(.75, .2))
    if high:
        m.bx((3.14, 2.94, .14), (.75, .2, 2.08), WHITE)
        walls(m, 2.86, 2.66, 1.72, z=2.12, center=(.78, .2), posts=0, plinth=False)
        roof(m, 3.76, 3.7, 1.5, 3.74, rows=5, center=(.78, .2))
        for x in (.12, 1.62):    # little roofs over the two windows of the upper floor
            win(m, (x, -1.16, 2.98), .6, .82, shutters=True, box=x > 1)
        win(m, (2.23, .2, 2.95), .6, .8, ang=pi / 2, box=False)
        # a balcony over the door
        m.box((1.5, .82, .1), (.3, -1.6, 2.1), PALE, bevel=.02, seg=1)
        for x in (-.4, .98):
            m.cyl(.055, .05, 2.06, (x, -1.92, 0), WHITE, seg=8); m.ball(.075, (x, -1.92, 2.62), WHITE, sub=2)
            m.bx((.07, .07, .5), (x, -1.92, 2.36), WHITE)
        for i in range(9):
            m.cyl(.018, .018, .4, (-.3 + i * .148, -1.95, 2.14), WHITE, seg=5)
        m.bx((1.5, .06, .06), (.3, -1.95, 2.56), WHITE)
        for x in (-.42, 1.0):
            m.bx((.06, .72, .06), (x, -1.6, 2.56), WHITE)
        flowers(m, -.3, .9, -2.0, 2.12, 6, .07)
    else:
        roof(m, 3.9, 4.0, 1.75, 1.92, rows=5, center=(.75, .2))
        m.bx((1.3, .75, .08), (.45, -1.55, 1.8), grey(.8), rot=(.3, 0, 0), glow="roof")
        for x in (-.1, 1.0):
            m.cyl(.05, .045, 1.62, (x, -1.86, 0), WHITE, seg=8)
    # the wing with its gable to the street
    walls(m, 2.1, 3.7, 2.2, center=(-1.25, -.15), posts=1)
    roof(m, 4.5, 2.9, 1.95, 2.05, rows=5, center=(-1.25, -.15), turn=True)
    # a bay window in it
    m.box((1.36, .42, .16), (-1.25, -2.16, .62), STONE, bevel=.03, seg=1)
    m.bx((1.22, .34, 1.0), (-1.25, -2.14, 1.2), "#ececec", glow="wall")
    for x in (-.4, 0, .4):
        win(m, (-1.25 + x, -2.32, 1.22), .32, .8, round_=False, box=False)
    m.box((1.5, .56, .09), (-1.25, -2.14, 1.76), grey(.8), rot=(.2, 0, 0), bevel=.01, seg=1, glow="roof")
    flowers(m, -1.8, -.7, -2.42, .02, 6)
    win(m, (-1.25, -2.1, 2.95), .5, .64)
    door(m, (.45, -1.22, 0), .82, 1.45, "#4fa39b" if level < 4 else "#e0664a")
    m.bx((.05, .18, .05), (1.02, -1.3, 1.62), IRON); lamp(m, (1.02, -1.38, 1.62), .1, IRON)
    win(m, (1.62, -1.22, 1.1), .72, .84, shutters=True)
    chimney(m, 1.75 if not high else 1.8, .75, 2.7 if not high else 4.2, .95)
    ivy(m, (-2.2, -2.05, .2), (-2.1, -2.08, 1.9))
    # the sun room: glass from the ground to the roof, with a table for two inside
    glasshouse(m, 1.9, 2.5, (-3.24, .1), 1.7)
    m.bx((.62, .08, 1.36), (-3.24, -1.17, .72), WHITE); m.bx((.48, .1, 1.18), (-3.24, -1.18, .72), "#bfe8e2")
    m.ball(.035, (-3.05, -1.25, .72), GOLD, sub=1)
    m.box((.9, .4, .1), (-3.24, -1.4, .05), jitter(lin(STONE), .06), bevel=.02, seg=1)
    flowers(m, -4.1, -3.66, -1.32, 0, 3); flowers(m, -2.8, -2.4, -1.32, 0, 2)
    if level > 3:
        # the tower at the back on the right: three rooms on top of each other, a pointed roof and a flag
        x, y, r = 2.42, 1.0, .92
        n = 14
        for z0, z1, q in ((0, 2.1, r), (2.1, 3.9, r * .97), (3.9, 5.3, r * .95)):
            for i in range(n):
                a0, a1 = 2 * pi * i / n, 2 * pi * (i + 1) / n
                p = lambda a, z: Vector((x + q * sin(a), y - q * cos(a), z))
                m.raw([p(a0, z0), p(a1, z0), p(a1, z1), p(a0, z1)], grey(.93), "wall", (sin((a0 + a1) / 2), -cos((a0 + a1) / 2), 0))
            m.cyl(q + .07, q + .07, .12, (x, y, z1 - .06), WHITE, seg=n * 2)
        for i in range(16):
            a = 2 * pi * i / 16
            m.box((.34, .16, .3 + rnd.uniform(-.04, .05)), (x + (r + .01) * sin(a), y - (r + .01) * cos(a), .15), jitter(lin(STONE), .13), rot=(0, 0, a), bevel=.03, seg=1)
        for a, z in ((.35, 1.2), (.1, 3.0), (1.25, 3.0), (-.45, 4.55), (.55, 4.55), (1.55, 4.55)):
            win(m, (x + (r - .02) * sin(a), y - (r - .02) * cos(a), z), .42, .68, ang=a, box=z < 4)
        cone(m, r + .3, 2.0, 5.22, rows=7, loc=(x, y), flare=1.12)
        m.tube([(x, y, 7.4), (x, y, 7.95)], .02, IRON, seg=5)
        m.poly([(0, 0), (.62, .13), (0, .3)], .02, grey(.95), (x, y, 7.6), rot=(0, 0, -.3), glow="roof")
        ivy(m, (x + .5, y - .86, .2), (x + .42, y - .9, 2.6), 24)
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
    build_barn(); build_coop(); build_tower(); build_gate(); build_shed(); build_small(); build_hen(); build_cow(); build_items()
    for level in (2, 3, 4):
        home(level)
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
