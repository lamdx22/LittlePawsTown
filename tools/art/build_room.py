# Inside the player's house: one room, open towards the camera like a doll's house, and what stands in it.
# Builds it into tools/art/room.raw.glb; `npm run art:pack-room` compresses that to src/assets/room.glb.
#
# It borrows the helpers of build_city.py and works in its own scene, "LittlePawsRoom".
#
# The room is seen from the back of the house, so its far wall is the street front: the door and the window look out on
# Paw Street. Everything faces -Y and stands on z = 0, unless a comment says otherwise. The wallpaper is "wall": the game
# gives it a colour. Where each thing stands is written down in src/modules/home/plan.ts. 1 unit = 1 metre.

import bpy, math, os, random
from mathutils import Vector, Matrix

ROOT = globals().get("LPT_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
CITY = {"__name__": "lpt_city", "__file__": os.path.join(ROOT, "tools", "art", "build_city.py"), "LPT_ROOT": ROOT, "LPT_RUN": False}
exec(compile(open(CITY["__file__"], encoding="utf8").read(), "build_city.py", "exec"), CITY)
Mesh, HELP, lin, T, merge, jitter, grey = (CITY[k] for k in ("Mesh", "HELP", "lin", "T", "merge", "jitter", "grey"))
hoop, sweep, stack, cushion, daisy, tuft, rrect, arched, basket = (CITY[k] for k in ("hoop", "sweep", "stack", "cushion", "daisy", "tuft", "rrect", "arched", "basket"))
OUT = os.path.join(ROOT, "tools", "art", "room.raw.glb")
SCENE = "LittlePawsRoom"
rnd = random.Random(77)
HELP["rnd"] = rnd
CITY["rnd"] = rnd
pi, sin, cos = math.pi, math.sin, math.cos

WOOD, WOOD_D, WOOD_L, PALE = "#9a663c", "#6d472c", "#c08a56", "#e6c092"
CREAM, WHITE, IRON, GOLD = "#fff4dc", "#fffaf0", "#4a5557", "#f0b83e"
LEAF, LEAF_D, LEAF_L = "#569a38", "#2a6f4a", "#9fcb46"
CORAL, TEAL, PINK, PLUM, BLUE, MINT = "#f2715c", "#4fa39b", "#ff9fbd", "#8a63b8", "#5a9fd0", "#bfe6d2"

# the shell: half its width, where its walls are, how high it is; the window and the door in the far wall
HW, BACK, FRONT, TALL = 2.6, 1.85, -1.85, 2.5
WIN = (-1.62, 1.16, 1.0, 1.98)      # middle, width, sill, top
DOOR = (.42, .86, 1.9)              # middle, width, top of the arch
RAIL = .84                          # as high as the white boards go
POSTS = (-2.38, -.86, 1.02, 2.38)   # the corbels, and the rafters above them
# above the far wall the roof leans towards the camera, and the side walls reach up to it and out past the floor: on a tall
# screen, a wide one or a square one nothing of the street shows but what is behind the window
LEAN, EAVE, ROOF, NEAR = math.radians(62), TALL + .1, 4.6, -3.2


def on_roof(s, h=0.0):
    """(y, z) of a point `s` up the slope of the roof, `h` in front of its boards."""
    return BACK - s * cos(LEAN) - h * sin(LEAN), EAVE + s * sin(LEAN) - h * cos(LEAN)


def heart(r, n=18):
    """The outline of a heart about `r` to each side, for Mesh.poly."""
    out = []
    for i in range(n):
        a = 2 * pi * i / n
        out.append((r * sin(a) ** 3, r * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) / 16))
    return out


def leaf(m, base, tip, w, color, cup=.12):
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


def book(m, x, y, z, w, h, d, color, lean=0):
    m.box((w, d, h), (x, y, z + h / 2), color, rot=(0, lean, 0), bevel=.006, seg=1, grad=.06)
    m.box((w * .7, d * .02 + .004, h * .06), (x + sin(lean) * h * .28, y - d / 2 - .001, z + h * .78), GOLD, rot=(0, lean, 0), bevel=0, grad=0)


# ─────────────────────────────── the shell ───────────────────────────────
def build_shell():
    m = Mesh("room")
    # floor: long boards on a slab
    m.box((HW * 2 + .3, BACK - FRONT + .3, .2), (0, 0, -.13), "#d8b48a", bevel=.04, seg=2, grad=.05)
    m.box((HW * 2 + .36, .06, .08), (0, FRONT - .13, -.05), WHITE, bevel=.02, seg=1, grad=.03)
    n = 13
    for i in range(n):
        y, x = FRONT + (BACK - FRONT) * (i + .5) / n, -HW - rnd.uniform(0, .8)
        while x < HW:
            w = rnd.uniform(.9, 1.6)
            a, b = max(x, -HW), min(x + w, HW)
            if b - a > .05:
                m.box((b - a - .008, (BACK - FRONT) / n - .008, .03), ((a + b) / 2, y, -.015), jitter(lin("#dba66c"), .055), bevel=.005, seg=1, grad=0)
            x += w

    # the far wall: boxes around the window, and one piece with the arch of the door cut out
    wx, ww, w0, w1 = WIN
    dx, dw, dh = DOOR
    t, yw = .14, BACK + .07
    cut = -.95
    m.box((cut + HW, t, w0), ((cut - HW) / 2, yw, w0 / 2), CREAM, bevel=0, grad=.02)
    m.box((cut + HW, t, TALL - w1), ((cut - HW) / 2, yw, (TALL + w1) / 2), CREAM, bevel=0, grad=.02)
    for a, b in ((-HW, wx - ww / 2), (wx + ww / 2, cut)):
        m.box((b - a, t, w1 - w0), ((a + b) / 2, yw, (w0 + w1) / 2), CREAM, bevel=0, grad=.02)
    arch = [(dx + x, z) for x, z in arched(dw, dh, 10)]
    left, right, top = arch[0], arch[1], arch[2:]
    m.poly([right, (HW, 0), (HW, TALL), (cut, TALL), (cut, 0), left] + top[::-1], t, CREAM, (0, yw, 0), grad=.02)

    # wallpaper in two shades, above the boards
    y0, k = BACK - .004, 26
    span = HW * 2 / k
    cuts = sorted({round(q, 4) for q in [-HW + i * span for i in range(k + 1)] + [wx - ww / 2, wx + ww / 2] + [dx - dw / 2 + dw * i / 20 for i in range(21)]})
    for a, b in zip(cuts, cuts[1:]):
        x = (a + b) / 2
        c = grey(.97 if int((x + HW) / span) % 2 else .9)
        z, holes = RAIL, []
        if abs(x - wx) < ww / 2:
            holes = [(w0, w1)]
        elif abs(x - dx) < dw / 2:
            holes = [(0, dh - dw / 2 + (dw * dw / 4 - (x - dx) ** 2) ** .5)]
        for g0, g1 in holes + [(TALL, TALL)]:
            if g0 > z + .01:
                m.raw([(a, y0, z), (b, y0, z), (b, y0, g0), (a, y0, g0)], c, "wall", (0, -1, 0))
            z = max(z, g1)
    for i in range(k):
        a, b = -HW + i * span, -HW + (i + 1) * span
        gaps = []
        if b > wx - ww / 2 and a < wx + ww / 2:
            gaps.append((w0, w1))
        if b > dx - dw / 2 and a < dx + dw / 2:
            gaps.append((0, dh))
        # a little flower on every other stripe
        if i % 2 == 0:
            for j in range(5):
                x, zz = (a + b) / 2, RAIL + .2 + j * .34 + (.17 if i % 4 else 0)
                if zz > TALL - .16 or any(g0 - .1 < zz < g1 + .1 for g0, g1 in gaps):
                    continue
                for p in range(5):
                    q = 2 * pi * p / 5
                    u, v = .021 * sin(q), .021 * cos(q)
                    m.raw([(x + u - .012, y0 - .002, zz + v - .012), (x + u + .012, y0 - .002, zz + v - .012), (x + u + .012, y0 - .002, zz + v + .012), (x + u - .012, y0 - .002, zz + v + .012)], lin("#ffffff"), False, (0, -1, 0))
                m.raw([(x - .009, y0 - .004, zz - .009), (x + .009, y0 - .004, zz - .009), (x + .009, y0 - .004, zz + .009), (x - .009, y0 - .004, zz + .009)], lin(GOLD), False, (0, -1, 0))

    # white boards below, with a rail
    def boards(a, b):
        c = max(1, round((b - a) / .17))
        for i in range(c):
            w = (b - a) / c
            m.box((w - .008, .03, RAIL - .04), (a + w * (i + .5), BACK - .012, RAIL / 2), WHITE, bevel=.008, seg=1, grad=.03)
        m.box((b - a, .07, .045), ((a + b) / 2, BACK - .03, RAIL), WHITE, bevel=.015, seg=1, grad=.03)
        m.box((b - a, .055, .13), ((a + b) / 2, BACK - .03, .065), "#f1e2c8", bevel=.012, seg=1, grad=.03)
    boards(-HW, dx - dw / 2 - .08)
    boards(dx + dw / 2 + .08, HW)

    # a beam along the top, with corbels
    m.box((HW * 2 + .34, .26, .16), (0, BACK + .03, TALL + .05), WOOD_L, bevel=.03, seg=2, grad=.06)
    for x in POSTS:
        m.poly([(-.05, 0), (.05, 0), (.05, .2), (-.05, .2)], .2, WOOD_L, (x, BACK - .1, TALL - .2), bevel=.015, grad=.1)
    m.finish(ground=False, ao=.34, reach=.9)

    # window: trim, cross, sill, curtains
    m = Mesh("roomwindow")          # its own origin is the middle of the sill
    h = w1 - w0
    for x in (-1, 1):
        m.box((.085, .1, h + .1), (x * (ww / 2 + .02), -.02, h / 2), WHITE, bevel=.02, seg=1, grad=.03)
    m.box((ww + .22, .11, .1), (0, -.025, h + .03), WHITE, bevel=.025, seg=1, grad=.03)
    m.box((.045, .05, h), (0, .05, h / 2), WHITE, bevel=.01, seg=1, grad=.03)
    m.box((ww, .05, .045), (0, .05, h * .58), WHITE, bevel=.01, seg=1, grad=.03)
    m.box((ww + .3, .26, .055), (0, -.09, -.02), WHITE, bevel=.022, seg=2, grad=.03)
    m.tube([(-ww / 2 - .2, -.12, h + .11), (ww / 2 + .2, -.12, h + .11)], .016, GOLD, seg=8)
    for x in (-1, 1):
        m.ball(.034, (x * (ww / 2 + .22), -.12, h + .11), GOLD, sub=2, grad=.08)
        for i in range(7):
            q = i / 6
            top_, tie, low = ww / 2 + .16 - q * .36, ww / 2 + .13 - q * .1, ww / 2 + .17 - q * .22
            y = -.12 - .022 * (i % 2)
            m.tube([(x * top_, y, h + .1), (x * (top_ * .5 + tie * .5), y, h * .72), (x * tie, y, h * .36), (x * (low * .7 + tie * .3), y, h * .16), (x * low, y, -.2)], [.036, .034, .02, .032, .038], jitter(lin(CORAL if i % 2 else "#ff927c"), .03), seg=7, smooth=4, grad=.05)
        m.box((.17, .1, .05), (x * (ww / 2 + .08), -.13, h * .36), GOLD, bevel=.02, seg=1, grad=.05)
    for i in range(9):              # a scalloped valance
        x = -ww / 2 - .12 + (ww + .24) * (i + .5) / 9
        m.poly([(-.079, .16), (.079, .16)] + [(.079 * cos(pi * j / 6), -.07 * sin(pi * j / 6) + .02) for j in range(7)], .03, CORAL if i % 2 else "#fff3e2", (x, -.155, h - .04), grad=.05)
    for x, c, f in ((-.3, "#e9825f", "#fff6e0"), (.04, TEAL, "#ffd75c"), (.33, GOLD, PINK)):
        m.lathe([(.05, 0), (.075, .1), (.085, .1), (.085, .125), (.07, .125), (.02, .11)], c, loc=(x, -.1, .008), seg=14, grad=.08)
        tuft(m, (x, -.1, .12), .11, LEAF_L, 7)
        for i in range(4):
            a = i * 1.7 + x * 9
            daisy(m, (x + .055 * cos(a), -.1 + .05 * sin(a), .2 + .03 * (i % 2)), .042, f, tilt=(.6, 0), n=6)
    m.finish(ground=False, ao=.3)

    m = Mesh("roomframe")           # around the door; it stands on the floor, in the middle of the opening
    line = [(-dw / 2, 0), (-dw / 2, .5), (-dw / 2, dh - dw / 2)] + [(-dw / 2 * cos(pi * i / 14), dh - dw / 2 + dw / 2 * sin(pi * i / 14)) for i in range(1, 14)] + [(dw / 2, dh - dw / 2), (dw / 2, .5), (dw / 2, 0)]
    o = .04
    sweep(m, [(x, -.03, z) for x, z in line], [(-.05, -.045), (-.05, .045), (.05, .045), (.05, -.045)], WHITE, side=(0, 1, 0), grad=.03)
    m.box((dw + .02, .2, .035), (0, .05, .012), WOOD_L, bevel=.01, seg=1)
    m.finish(ground=False, ao=.2)

    m = Mesh("roomdoor")            # the hinge is its origin, the leaf goes to -X
    w = dw - .05
    m.poly([(x - w / 2, z) for x, z in arched(w, dh - .03, 12)], .05, TEAL, (0, 0, .012), bevel=.012, grad=.08)
    for i in range(1, 5):
        x = -w * i / 5
        hh = dh - .03 - w / 2 + w / 2 * max(0, 1 - ((x + w / 2) / (w / 2)) ** 2) ** .5 - .06
        for y in (-.028, .028):
            m.box((.012, .006, hh), (x, y, hh / 2 + .03), "#3d857e", bevel=0, grad=0)
    for z in (.42, 1.28):
        for y in (-.034, .034):
            m.box((w * .8, .016, .055), (-w * .42, y, z), IRON, bevel=.007, seg=1, grad=.04)
            m.ball(.034, (-w * .84, y, z), IRON, scale=(1, .35, 1), sub=2, grad=.04)
    m.cyl(.15, .15, .058, (-w / 2, .029, 1.52), "#d9f2ff", rot=(pi / 2, 0, 0), seg=24, glow=True, grad=0)
    for y in (-.03, .03):
        hoop(m, (-w / 2, y, 1.52), .16, .022, WHITE, 'Y', 28, 7)
        m.box((.02, .012, .3), (-w / 2, y, 1.52), WHITE, bevel=0, grad=0)
        m.box((.3, .012, .02), (-w / 2, y, 1.52), WHITE, bevel=0, grad=0)
        m.ball(.042, (-w + .1, y * 2.2, .92), GOLD, sub=3, grad=.12)
        m.cyl(.05, .05, .012, (-w + .1, y * 1.05 + .006, .92), "#d99a2c", rot=(pi / 2, 0, 0), seg=16, grad=0)
    m.poly(heart(.075), .02, CORAL, (-w / 2, -.034, 1.12), bevel=.006, grad=.06)
    m.finish(ground=False, ao=.25)

    m = Mesh("roomlights")          # a string of little lamps, 5 m wide, its ends at z = 0
    pts = []
    for i in range(41):
        x = -2.5 + 5 * i / 40
        q = (x + 2.5) / 5 * 4
        pts.append((x, 0, -.17 * (1 - (2 * (q % 1) - 1) ** 2)))
    m.tube(pts, .007, "#6b7d4a", seg=5, grad=0)
    for i, p in enumerate(pts):
        if i % 2 == 1:
            m.cyl(.012, .016, .028, (p[0], p[1], p[2] - .034), "#6b7d4a", seg=8, grad=0)
            m.ball(.027, (p[0], p[1], p[2] - .055), ["#ffe08a", "#ffc4a8", "#fff3cf", "#ffd0dd"][(i // 2) % 4], scale=(1, 1, 1.25), sub=2, glow=True, grad=0)
    m.finish(ground=False, ao=0)


def build_sides():
    m = Mesh("roomsides")           # both side walls; they stand in nobody's light, so the game lets them cast no shadow
    ty, tz = on_roof(ROOF)
    top = lambda y: min(tz, EAVE + (BACK - y) * math.tan(LEAN))
    n = 25
    for s in (-1, 1):
        m.poly([(NEAR, -.26), (BACK + .14, -.26), (BACK + .14, EAVE), (BACK, EAVE), (ty, tz), (NEAR, tz)], .12, CREAM, (s * (HW + .06), 0, 0), (0, 0, pi / 2), grad=.02)
        x = s * (HW - .004)
        for i in range(n):
            a, b = NEAR + (BACK - NEAR) * i / n, NEAR + (BACK - NEAR) * (i + 1) / n
            m.raw([(x, a, RAIL), (x, b, RAIL), (x, b, top(b)), (x, a, top(a))], grey(.93 if i % 2 else .86), "wall", (-s, 0, 0))
            m.box((.03, b - a - .008, RAIL - .02), (s * (HW - .012), (a + b) / 2, RAIL / 2 - .01), WHITE, bevel=.006, seg=1, grad=.03)
        long, mid = BACK - NEAR, (BACK + NEAR) / 2
        m.box((.07, long, .045), (s * (HW - .03), mid, RAIL), WHITE, bevel=.015, seg=1, grad=.03)
        m.box((.055, long, .13), (s * (HW - .03), mid, .065), "#f1e2c8", bevel=.012, seg=1, grad=.03)
        m.box((.12, long, .16), (s * (HW - .05), mid, TALL + .05), WOOD_L, bevel=.03, seg=2, grad=.06)
        m.box((.2, .08, tz + .26), (s * (HW + .06), NEAR, tz / 2 - .13), WHITE, bevel=.02, seg=1, grad=.02)
        # two small pictures on each, for screens that are wide enough to see them
        for y, z, w, h, paper, color, shape in (((.42, 1.62, .4, .5, "#fdf3dc", "#7fb069", 0), (-.3, 1.74, .34, .34, "#ffe3e0", CORAL, 1)) if s < 0 else ((.62, 1.7, .34, .34, "#e2f1f7", "#6aa9cf", 2), (-.12, 1.6, .4, .5, "#fdf3dc", "#e9a23b", 3))):
            f = Mesh("")
            f.box((w, .04, h), (0, 0, 0), WOOD_L if shape % 2 else WHITE, bevel=.014, seg=2, grad=.04)
            f.box((w - .08, .01, h - .08), (0, -.021, 0), paper, bevel=0, grad=0)
            if shape == 0:          # a sprig
                f.tube([(0, -.03, -.16), (.01, -.03, .12)], .006, "#5d8c4d", seg=5, grad=0)
                for i in range(5):
                    leaf(f, (.004, -.03, -.1 + i * .05), ((-1) ** i * .1, -.032, -.05 + i * .05), .024, color, cup=.02)
            elif shape == 1:
                f.poly(heart(.085), .012, color, (0, -.03, 0), bevel=.003, grad=.05)
            elif shape == 2:        # a boat
                f.poly([(-.09, -.05), (-.055, -.095), (.055, -.095), (.09, -.05)], .012, WOOD, (0, -.03, 0), grad=.03)
                f.poly([(-.005, -.035), (-.005, .1), (-.075, -.035)], .012, "#ffffff", (0, -.03, 0), grad=.03)
                f.poly([(.01, -.035), (.07, -.035), (.01, .075)], .012, color, (0, -.03, 0), grad=.03)
            else:                   # a paw
                f.ball(.07, (0, -.026, -.05), color, scale=(1, .12, .8), sub=2, grad=0)
                for a in (-.9, -.3, .3, .9):
                    f.ball(.03, (.105 * sin(a), -.026, -.03 + .105 * cos(a)), color, scale=(1, .25, 1.2), sub=2, grad=0)
            merge(m, f, Matrix.Translation((s * (HW - .03), y, z)) @ Matrix.Rotation(-s * pi / 2, 4, 'Z'))
    m.finish(ground=False, ao=.3, reach=.7)


def star(r, k=.52, n=5):
    return [((r if i % 2 == 0 else r * k) * sin(pi * i / n), (r if i % 2 == 0 else r * k) * cos(pi * i / n)) for i in range(n * 2)]


def build_loft():
    m = Mesh("roomloft")            # the roof seen from within: boards, rafters, a window full of sky, and what hangs there
    tilt = pi / 2 - LEAN
    face = Vector((0, -sin(LEAN), -cos(LEAN)))
    at = lambda x, s, h=0.0: (x, *on_roof(s, h))
    m.raw([at(-HW, -.1, -.06), at(HW, -.1, -.06), at(HW, ROOF, -.06), at(-HW, ROOF, -.06)], lin("#c99f6a"), False, face)
    row = .2
    for i in range(round(ROOF / row)):
        x = -HW - rnd.uniform(0, .9)
        while x < HW:
            w = rnd.uniform(1.9, 3.2)
            a, b = max(x, -HW), min(x + w, HW)
            if b - a > .05:
                m.box((b - a - .007, .05, row - .009), at((a + b) / 2, row * (i + .5), -.025), jitter(lin("#ffe6bd"), .05), rot=(tilt, 0, 0), bevel=.005, seg=1, grad=.02)
            x += w
    for x in POSTS:
        m.box((.14, .15, ROOF), at(x, ROOF / 2, .07), WOOD_L, rot=(tilt, 0, 0), bevel=.025, seg=2, grad=.04)
    bar = 1.98
    for s in (bar, 3.6):
        m.box((HW * 2, .15, .15), at(0, s, .2), WOOD, rot=(tilt, 0, 0), bevel=.03, seg=2, grad=.06)

    # the window in the roof: a piece of sky, two clouds, a frame
    x0, w, s0, h = .08, 1.12, .56, 1.04
    low, high = lin("#e6f6ff"), lin("#84c8f2")
    for i in range(8):
        a, b = s0 + h * i / 8, s0 + h * (i + 1) / 8
        m.raw([at(x0 - w / 2, a, .004), at(x0 + w / 2, a, .004), at(x0 + w / 2, b, .004), at(x0 - w / 2, b, .004)], low.lerp(high, i / 7), True, face)
    k = 0
    for cx, cs, r in ((-.3, .4, .15), (-.13, .46, .19), (.06, .4, .14), (.2, .78, .09), (.31, .82, .12), (.42, .78, .08)):
        k += 1
        m.raw([at(x0 + cx + r * cos(2 * pi * i / 20), s0 + cs + max(-.06, r * .8 * sin(2 * pi * i / 20)), .006 + k * .0015) for i in range(20)], lin("#ffffff"), True, face)
    for s in (-1, 1):
        m.box((.1, .1, h + .18), at(x0 + s * (w / 2 + .03), s0 + h / 2, .03), WHITE, rot=(tilt, 0, 0), bevel=.02, seg=2, grad=.02)
        m.box((w + .1, .1, .1), at(x0, s0 + h / 2 + s * (h / 2 + .03), .03), WHITE, rot=(tilt, 0, 0), bevel=.02, seg=2, grad=.02)
    m.box((w + .28, .17, .055), at(x0, s0 - .08, .07), WHITE, rot=(tilt, 0, 0), bevel=.02, seg=2, grad=.02)
    m.box((.04, .05, h), at(x0, s0 + h / 2, .025), WHITE, rot=(tilt, 0, 0), bevel=.01, seg=1, grad=.02)
    m.box((w, .05, .04), at(x0, s0 + h / 2, .025), WHITE, rot=(tilt, 0, 0), bevel=.01, seg=1, grad=.02)

    # above the bed: a moon and four stars on a stick
    y, z = on_roof(bar, .24)
    x0, zz = -1.62, z - .3
    m.tube([(x0 - .3, y, zz), (x0, y, z), (x0 + .3, y, zz)], .006, "#8a6a48", seg=5, grad=0)
    m.cyl(.016, .016, .76, (x0 - .38, y, zz), WOOD_D, rot=(0, pi / 2, 0), seg=8, bevel=.004, grad=0)
    for dx, long, r, c in ((-.33, .2, .07, "#ffd35c"), (-.17, .4, .06, "#ff9f8a"), (.17, .42, .065, "#9fd6cc"), (.33, .22, .07, "#ffd35c")):
        m.tube([(x0 + dx, y, zz), (x0 + dx, y, zz - long)], .004, "#8a6a48", seg=4, grad=0)
        m.poly(star(r), .035, c, (x0 + dx, y, zz - long - r * .8), (0, dx * .5, 0), bevel=.008, grad=.06)
    R, n = .13, 14
    moon = [(R * cos(a), R * sin(a)) for a in (.9 + (2 * pi - 1.8) * i / n for i in range(n + 1))]
    ex, ez = moon[0]
    moon += [(ex * .42 - .02 + (ex * .58 + .02) * (2 * i / n - 1) ** 2, -ez + 2 * ez * i / n) for i in range(1, n)]
    m.tube([(x0, y, zz), (x0, y, zz - .22)], .004, "#8a6a48", seg=4, grad=0)
    m.poly(moon, .045, "#fff1b8", (x0, y, zz - .22 - R), bevel=.008, grad=.06)

    # above the stove: herbs hung up to dry
    for x, kind, long in ((1.36, 0, .16), (1.7, 1, .24), (2.04, 2, .14)):
        zz = z - long
        m.tube([(x, y, z + .02), (x, y, zz)], .006, "#c9a06a", seg=5, grad=0)
        m.cyl(.03, .034, .05, (x, y, zz - .06), "#e9d3a4", seg=10, bevel=.008, grad=0)
        for i in range(13):
            a, q = i * 2.399963, ((i + .5) / 13) ** .5
            u, v, far = cos(a) * q, sin(a) * q, .3 + .06 * cos(i * 3.1)
            tip = (x + u * .13, y + v * .1, zz - .05 - far)
            m.tube([(x + u * .02, y + v * .02, zz - .05), (x + u * .08, y + v * .06, zz - .05 - far * .55), tip], .007, ("#7f9c5a", "#8aa85e", "#6f9450")[kind], seg=4, grad=0)
            if kind == 0:           # lavender
                m.ball(.02, tip, jitter(lin("#a487d6"), .1), scale=(1, 1, 2.6), sub=1, grad=.1)
            elif kind == 1:         # sage
                leaf(m, (x + u * .06, y + v * .05, zz - .05 - far * .45), (tip[0] + u * .05, tip[1] + v * .03, tip[2] - .03), .028, "#a9c48a")
            else:                   # little yellow buttons
                m.ball(.026, tip, jitter(lin("#ffc94a"), .08), scale=(1, 1, .75), sub=1, grad=.1)
    m.finish(ground=False, ao=.34, reach=.5)


# ─────────────────────────────── the bed ───────────────────────────────
PATCH = ["#ffd27a", "#ff9f8a", "#fff3e0", "#9fd6cc", "#ffc3d6", "#b9d98a"]


def build_bed():
    m = Mesh("roombed")             # the head is at -X, the mattress ends at z = .46
    L, D = 1.56, .94
    for x in (-L / 2 - .02, L / 2 + .02):
        for y in (-D / 2, D / 2):
            h = .98 if x < 0 else .62
            m.lathe([(.034, 0), (.045, .03), (.036, .08), (.04, h - .06), (.05, h - .03), (.04, h)], WOOD_L, loc=(x, y, 0), seg=12, grad=.06)
            m.ball(.052, (x, y, h + .035), WOOD_L, sub=2, grad=.1)
    for x, h, r in ((-L / 2 - .02, .5, .3), (L / 2 + .02, .34, .1)):
        o = [(-D / 2, 0), (D / 2, 0), (D / 2, h * .62)] + [(D / 2 * cos(pi * i / 14), h * .62 + r * sin(pi * i / 14)) for i in range(1, 14)] + [(-D / 2, h * .62)]
        m.poly(o, .045, WOOD_L, (x, 0, .26), (0, 0, pi / 2), bevel=.012, grad=.06)
        m.poly(heart(.085), .062, CORAL, (x, 0, .26 + h * .62), (0, 0, pi / 2), bevel=.008, grad=.05)
    for y in (-D / 2, D / 2):
        m.box((L, .05, .14), (0, y, .27), WOOD_L, bevel=.015, seg=1, grad=.05)
    cushion(m, L - .02, D - .02, .2, (0, 0, .26), "#fffaf0", r=.08, grad=.05)
    cushion(m, .44, .72, .13, (-L / 2 + .27, 0, .45), "#ffffff", r=.13, grad=.06)
    # the quilt hangs over the front
    n = 8
    for i in range(n):
        x = -.2 + .96 * (i + .5) / n
        c = jitter(lin(PATCH[(i * 2 + 1) % 6]), .02)
        m.box((.96 / n + .001, .03, .2), (x, -D / 2 - .012, .37), c, bevel=.012, seg=1, grad=.05)
        m.box((.96 / n + .001, .032, .035), (x, -D / 2 - .012, .265), "#fffaf0", bevel=.012, seg=1, grad=.02)
    m.finish(ao=.42)

    m = Mesh("quilt")               # lies on the mattress, over somebody; flatten it when the bed is empty. Its origin is on the mattress
    nx, ny, col = 16, 14, 8
    X = lambda i: -.22 + .98 * i / nx
    Y = lambda j: -D / 2 - .012 + (D + .012) * j / ny

    def Z(x, y):
        up = math.exp(-((y / .27) ** 2)) * (.27 if x < .1 else .27 - .11 * (x - .1) / .66)
        return .03 + up * min(1, max(0, (.8 - x) / .12)) + .008 * sin(x * 26) * sin(y * 26)
    for i in range(nx):
        for j in range(ny):
            a, b, c_, d = ((X(i), Y(j)), (X(i + 1), Y(j)), (X(i + 1), Y(j + 1)), (X(i), Y(j + 1)))
            k = (i // 2) * 2 + 1 + (j // 2) * 3
            c = lin(PATCH[k % 6]) * (.97 if (i + j) % 2 else 1.02)
            if i == 0:
                c = lin("#fffaf0")
            m.raw([(p[0], p[1], Z(*p)) for p in (a, b, c_, d)], c, False, (0, 0, 1))
    m.tube([(X(0), Y(j), Z(X(0), Y(j)) - .008) for j in range(ny + 1)], .02, "#fffaf0", seg=6, grad=0)
    m.finish(ground=False, ao=.2)


# ─────────────────────────────── things to live with ───────────────────────────────
def build_things():
    m = Mesh("bookcase")            # boards at z = .06, .44, .84 and 1.3; the upper two are left free
    w, d, h = .8, .32, 1.3
    for x in (-1, 1):
        m.box((.045, d, h), (x * (w / 2 - .02), 0, h / 2), WOOD_L, bevel=.012, seg=1, grad=.06)
    m.box((w - .04, .025, h - .04), (0, d / 2 - .015, h / 2), "#a9d8cf", bevel=0, grad=.04)
    for z in (.04, .42, .82):
        m.box((w - .06, d - .03, .035), (0, 0, z), WOOD_L, bevel=.008, seg=1, grad=.04)
    m.box((w + .06, d + .05, .05), (0, 0, h), WOOD_L, bevel=.018, seg=1, grad=.05)
    m.box((w - .02, .02, .09), (0, -d / 2 + .02, h - .06), WOOD, bevel=.008, seg=1)
    col = [CORAL, "#ffd27a", TEAL, "#fff3e0", PLUM, "#8cc7ef", LEAF_L, PINK]
    x = -w / 2 + .06
    for i in range(9):
        bw, bh = rnd.uniform(.035, .06), rnd.uniform(.22, .31)
        if x + bw > w / 2 - .22:
            break
        book(m, x + bw / 2, -.01, .06, bw, bh, .2, col[(i * 3) % 8])
        x += bw + .003
    book(m, x + .06, -.01, .062, .04, .24, .2, CORAL, lean=-.3)
    m.ball(.075, (w / 2 - .13, -.03, .134), PINK, sub=3, grad=.1)       # wool
    for i in range(5):
        hoop(m, (w / 2 - .13, -.03, .134), .073, .006, "#ffc3d6" if i % 2 else "#f27fa5", 'XYZXY'[i], 18, 4, a0=i)
    x = w / 2 - .06
    for i in range(6):
        bw, bh = rnd.uniform(.035, .055), rnd.uniform(.2, .29)
        book(m, x - bw / 2, -.01, .438, bw, bh, .2, col[(i * 5 + 1) % 8])
        x -= bw + .003
    for i in range(3):
        m.box((.2, .16, .04), (-w / 2 + .17, -.01, .46 + i * .041), col[(i * 3 + 2) % 8], rot=(0, 0, .1 * (i - 1)), bevel=.006, seg=1)
    m.lathe([(.035, 0), (.045, .02), (.04, .07), (.046, .08), (.03, .075)], WHITE, loc=(-w / 2 + .17, -.01, .562), seg=12)
    m.finish(ao=.5)

    m = Mesh("picture")             # its middle is its origin, it hangs on a wall behind it
    m.box((.52, .035, .4), (0, 0, 0), WOOD_L, bevel=.014, seg=1, grad=.06)
    m.box((.45, .01, .33), (0, -.017, 0), "#fffdf6", bevel=0, grad=0)
    m.raw([(x, -.024, z) for x, z in ((-.2, -.14), (.2, -.14), (.2, .14), (-.2, .14))], lin("#bfe6f7"), False, (0, -1, 0))
    m.cyl(.035, .035, .002, (.1, -.025, .07), "#ffd75c", rot=(pi / 2, 0, 0), seg=16, grad=0)
    for c, z, a, b in (("#a8d67c", -.02, .05, 6), ("#7dbb5a", -.07, .035, 9)):
        top = [(-.2 + .4 * i / 12, z + a * sin(i / 12 * b)) for i in range(13)]
        m.raw([(x, -.026 - (0 if z > -.05 else .001), q) for x, q in [(-.2, -.14), (.2, -.14)] + top[::-1]], lin(c), False, (0, -1, 0))
    m.finish(ground=False, ao=.15)

    m = Mesh("wallclock")           # its middle is its origin
    m.cyl(.19, .19, .05, (0, .025, 0), WOOD_L, rot=(pi / 2, 0, 0), seg=30, grad=.06)
    m.cyl(.155, .155, .056, (0, .026, 0), WHITE, rot=(pi / 2, 0, 0), seg=30, grad=0)
    hoop(m, (0, -.03, 0), .165, .017, GOLD, 'Y', 32, 7)
    for i in range(12):
        a = pi / 6 * i
        m.ball(.012 if i % 3 == 0 else .007, (.125 * sin(a), -.032, .125 * cos(a)), CORAL if i % 3 == 0 else WOOD_D, scale=(1, .3, 1), sub=1, grad=0)
    for s in (-1, 1):               # ears
        m.ball(.06, (s * .125, .005, .165), WOOD_L, scale=(1, .5, 1.1), sub=2, grad=.08)
        m.ball(.034, (s * .125, -.025, .165), PINK, scale=(1, .3, 1.1), sub=2, grad=.04)
    m.finish(ground=False, ao=.15)
    m = Mesh("clockhand")           # points up, .1 long, .02 wide
    m.box((.02, .006, .11), (0, 0, .045), WOOD_D, bevel=.004, seg=1, grad=0)
    m.finish(ground=False, ao=0)

    m = Mesh("roomtable")           # its top is at z = .6
    r = .46
    m.lathe([(.2, 0), (.22, .02), (.12, .05), (.05, .1), (.045, .3), (.07, .5), (.2, .55)], WOOD_L, seg=18, grad=.08)
    m.lathe([(r - .02, .552), (r, .565), (r, .585), (r - .02, .596), (.01, .6)], WOOD_L, seg=40, grad=.02)
    m.lathe([(r - .06, .598), (r - .07, .606), (.01, .607)], "#fff6e6", seg=40, grad=0)
    for i in range(24):
        a = 2 * pi * i / 24
        m.cyl(.055, .055, .006, ((r - .062) * cos(a), (r - .062) * sin(a), .6), "#fff6e6" if i % 2 else "#ffd9cf", seg=12, grad=0)
    m.lathe([(.04, 0), (.065, .02), (.07, .08), (.045, .13), (.05, .15), (.035, .148), (.01, .1)], BLUE, loc=(-.2, .17, .607), seg=18, grad=.1)
    for i in range(6):
        a, q = i * 1.05, .045 + .05 * (i % 2)
        p = (-.2 + q * cos(a), .17 + q * sin(a), .607 + .24 + .04 * (i % 3))
        m.tube([(-.2, .17, .72), p], .005, LEAF, seg=4, grad=0)
        daisy(m, p, .05, [WHITE, "#ffd75c", PINK][i % 3], tilt=(.55 * sin(a) * .5 + .4, .3 * cos(a)), n=7)
    m.lathe([(.035, 0), (.044, .01), (.046, .08), (.04, .08), (.036, .02), (.005, .015)], CORAL, loc=(.27, .14, .607), seg=16, grad=.08)
    hoop(m, (.325, .14, .65), .022, .007, CORAL, 'Y', 14, 6)
    m.finish(ao=.42)

    m = Mesh("notebook")            # open, with a pencil; it lies on z = 0
    m.box((.36, .25, .014), (0, 0, .007), CORAL, bevel=.006, seg=1, grad=.03)
    for s in (-1, 1):
        n = 6
        for i in range(n):
            x0, x1 = s * .165 * i / n, s * .165 * (i + 1) / n
            z = lambda x: .016 + .022 * sin(min(1, abs(x) / .165) * pi * .8 + .25)
            m.raw([(x0, -.11, z(x0)), (x1, -.11, z(x1)), (x1, .11, z(x1)), (x0, .11, z(x0))], lin("#fffdf4") * (.86 if i == 0 else 1), False, (0, 0, 1))
        for j in range(5):
            m.box((.11, .008, .003), (s * .088, .07 - j * .034, .039), ["#9db7c9", "#9db7c9", CORAL, "#9db7c9", LEAF_L][j] if s > 0 else "#c9b79d", bevel=0, grad=0)
    m.box((.014, .15, .014), (.215, -.01, .01), GOLD, rot=(0, 0, .25), bevel=.004, seg=1, grad=0)
    m.box((.016, .02, .016), (.196, .07, .01), PINK, rot=(0, 0, .25), bevel=.004, seg=1, grad=0)
    m.finish(ground=False, ao=.15)

    m = Mesh("roomstool")
    for i in range(3):
        a = 2 * pi * i / 3 + .5
        m.tube([(.17 * cos(a), .17 * sin(a), 0), (.1 * cos(a), .1 * sin(a), .32)], [.022, .026], WOOD_L, seg=8)
    m.lathe([(.15, .31), (.18, .325), (.18, .345), (.15, .36)], WOOD_L, seg=24, grad=.05)
    m.lathe([(.14, .358), (.175, .375), (.175, .4), (.14, .425), (.01, .43)], "#ffd27a", seg=24, grad=.06)
    m.ball(.018, (0, 0, .428), CORAL, scale=(1, 1, .5), sub=1)
    m.finish(ao=.45)

    m = Mesh("roomrug")             # plaited, 2.1 by 1.4
    cols = ["#f7e3c4", "#ff9f8a", "#fff6e6", "#7cc0b5", "#fff6e6", "#ffd27a", "#f7e3c4", "#ff9f8a"]
    R = 1.05
    for i, c in enumerate(cols):
        a, b = R * (1 - i / 8), R * (1 - (i + 1) / 8)
        m.lathe([(a, .002), (a - .012, .02), (b + .012, .022), (max(b, .001), .01)], jitter(lin(c), .02), seg=44, scale=(1, .667, 1), grad=0)
    m.finish(ground=False, ao=.1)

    m = Mesh("doormat")
    m.box((.74, .42, .022), (0, 0, .011), "#c9935a", bevel=.008, seg=1, grad=.02)
    m.box((.64, .32, .024), (0, 0, .012), "#dcae77", bevel=.006, seg=1, grad=0)
    m.cyl(.06, .06, .028, (0, -.03, 0), WOOD_D, seg=16, scale=(1.2, .9, 1), grad=0)
    for a in (-.95, -.33, .33, .95):
        m.cyl(.026, .026, .028, (.1 * sin(a), -.03 + .1 * cos(a), 0), WOOD_D, seg=10, grad=0)
    m.finish(ground=False, ao=.1)

    m = Mesh("roomplant")
    m.lathe([(.12, 0), (.15, .02), (.19, .26), (.205, .265), (.205, .31), (.18, .31), (.16, .27), (.01, .26)], WHITE, seg=24, grad=.07)
    for i in range(10):
        a = 2 * pi * i / 10
        m.ball(.03, (.176 * cos(a), .176 * sin(a), .16), CORAL if i % 2 else GOLD, scale=(1, 1, 1), sub=1, grad=0)
    m.cyl(.16, .16, .02, (0, 0, .27), WOOD_D, seg=18, grad=0)
    for i in range(13):
        a, q = i * 2.4, i / 13
        l = .5 + .32 * (1 - q)
        base = Vector((.03 * cos(a), .03 * sin(a), .28))
        kn = base + Vector((cos(a) * l * .42, sin(a) * l * .42, .32 + .42 * q))
        m.tube([base, base.lerp(kn, .55) + Vector((0, 0, .09)), kn], .009, LEAF_D, seg=5, smooth=3, grad=0)
        leaf(m, kn, kn + Vector((cos(a) * .3, sin(a) * .3, -.05 + .14 * q)), .105, [LEAF, LEAF_D, "#6db14a"][i % 3], cup=.2)
    m.finish(ao=.4)


# ─────────────────────────────── the kitchen corner ───────────────────────────────
def build_kitchen():
    m = Mesh("roomstove")           # its plates are at z = .8
    w, d = .74, .56
    for x in (-1, 1):
        for y in (-1, 1):
            m.lathe([(.03, 0), (.045, .02), (.035, .09)], GOLD, loc=(x * (w / 2 - .07), y * (d / 2 - .07), 0), seg=10)
    stack(m, [(.08, w / 2 - .02, -d / 2 + .02, d / 2, .05), (.1, w / 2, -d / 2, d / 2, .06), (.74, w / 2, -d / 2, d / 2, .06), (.76, w / 2 - .01, -d / 2 + .01, d / 2, .05)], "#f7efe0", grad=.04)
    m.box((w + .05, d + .05, .045), (0, 0, .772), IRON, bevel=.016, seg=1, grad=.05)
    for x in (-.17, .17):
        for r in (.115, .075, .035):
            hoop(m, (x, -.02, .797), r, .008, "#2f3839", 'Z', 24, 5, grad=0)
    m.box((w - .14, .03, .34), (0, -d / 2 - .012, .36), "#f7efe0", bevel=.02, seg=2, grad=.04)
    m.poly(rrect(w - .3, .19, .05), .012, "#ffb347", (0, -d / 2 - .024, .35), glow=True, grad=.2)
    sweep(m, [(x, -d / 2 - .03, .35 + z) for x, z in rrect(w - .28, .21, .06)], [(-.012, -.014), (-.012, .014), (.012, .014), (.012, -.014)], GOLD, side=(0, 1, 0), closed=True)
    m.tube([(-.2, -d / 2 - .04, .555), (-.2, -d / 2 - .075, .56), (.2, -d / 2 - .075, .56), (.2, -d / 2 - .04, .555)], .013, GOLD, seg=8)
    for i in range(4):
        x = -.24 + .16 * i
        m.cyl(.032, .028, .035, (x, -d / 2, .67), CORAL, rot=(pi / 2, 0, 0), seg=14, grad=.05)
        m.box((.007, .008, .03), (x, -d / 2 - .037, .675), WHITE, bevel=0, grad=0)
    m.box((w + .02, .04, .2), (0, d / 2 - .01, .88), "#f7efe0", bevel=.014, seg=1, grad=.04)
    m.tube([(.2, d / 2 - .1, .78), (.2, d / 2 - .1, 1.0), (.2, d / 2 - .07, 1.1), (.2, d / 2 + .06, 1.13)], .05, IRON, seg=14, smooth=5, grad=.08)
    for z in (.96,):
        hoop(m, (.2, d / 2 - .1, z), .052, .011, GOLD, 'Z', 18, 6)
    m.finish(ao=.42)

    m = Mesh("roomkettle")          # spout to -X
    m.lathe([(.08, 0), (.115, .012), (.13, .06), (.115, .12), (.07, .16), (.03, .17)], CORAL, seg=26, grad=.1)
    m.lathe([(.055, .162), (.05, .178), (.012, .186)], "#ffb0a0", seg=18, grad=.05)
    m.ball(.02, (0, 0, .2), GOLD, sub=2)
    m.tube([(-.1, 0, .06), (-.165, 0, .1), (-.2, 0, .155)], [.03, .021, .015], CORAL, seg=10, smooth=4)
    m.tube([(-.085, 0, .14), (-.075, 0, .24), (0, 0, .285), (.075, 0, .24), (.085, 0, .14)], .013, WOOD, seg=8, smooth=5)
    for i in range(9):
        a = 2 * pi * i / 9
        m.ball(.014, (.129 * cos(a), .129 * sin(a), .066), WHITE, sub=1, grad=0)
    m.finish(ao=.3)

    m = Mesh("sideboard")           # its top is at z = .78
    w, d = .84, .5
    m.box((w, d, .66), (0, 0, .41), "#8fcabd", bevel=.02, seg=1, grad=.06)
    m.box((w - .06, d - .06, .08), (0, .01, .05), WOOD_D, bevel=0)
    m.box((w + .06, d + .06, .055), (0, -.005, .755), WOOD_L, bevel=.018, seg=2, grad=.04)
    for x in (-1, 1):
        m.box((w / 2 - .06, .02, .32), (x * w / 4, -d / 2 - .006, .3), "#a5d8cc", bevel=.012, seg=1, grad=.04)
        m.box((w / 2 - .14, .02, .24), (x * w / 4, -d / 2 - .012, .3), "#8fcabd", bevel=.01, seg=1, grad=.04)
        m.box((w / 2 - .06, .02, .13), (x * w / 4, -d / 2 - .006, .58), "#a5d8cc", bevel=.012, seg=1, grad=.04)
        m.ball(.018, (x * .05, -d / 2 - .03, .34), GOLD, sub=2)
        m.ball(.018, (x * w / 4, -d / 2 - .03, .58), GOLD, sub=2)
    # a board with bread, a bowl with apples, a crock with spoons
    m.box((.36, .22, .02), (-.18, -.08, .792), PALE, rot=(0, 0, .12), bevel=.008, seg=1)
    m.ball(.1, (-.19, -.08, .86), "#d9954b", scale=(1.3, .85, .7), sub=3, grad=.18)
    for i in range(3):
        m.tube([(-.25 + i * .06, -.14, .895), (-.235 + i * .06, -.08, .93), (-.22 + i * .06, -.02, .9)], .009, "#fff0d0", seg=5, smooth=3, grad=0)
    m.lathe([(.05, 0), (.06, .01), (.13, .09), (.135, .1), (.12, .095), (.05, .03), (.01, .025)], WHITE, loc=(.22, -.05, .783), seg=22, grad=.06)
    for x, y, z, c in ((.17, -.08, .86, "#e2503f"), (.27, -.09, .86, "#9fcb46"), (.22, .02, .865, "#e2503f"), (.22, -.05, .92, "#ffb347")):
        m.ball(.055, (x, y, z), c, sub=2, grad=.14)
        m.tube([(x, y, z + .045), (x + .01, y, z + .075)], .005, WOOD_D, seg=4, grad=0)
    m.finish(ao=.42)

    m = Mesh("wallshelf")           # its board is at z = 0, 1.5 wide; pots hang below it
    m.box((1.5, .22, .04), (0, 0, -.02), WOOD_L, bevel=.012, seg=1, grad=.04)
    for x in (-.6, .6):
        m.poly([(0, 0), (.17, 0), (.03, -.17), (0, -.17)], .035, WOOD_L, (x, .1, -.04), (0, 0, -pi / 2), bevel=.008)
    jars = [(-.62, "#ffb347", CORAL), (-.45, "#c9e07a", TEAL), (-.28, "#ff9fbd", GOLD)]
    for x, c, lid in jars:
        m.lathe([(.05, 0), (.062, .01), (.062, .12), (.045, .145), (.045, .155)], c, loc=(x, 0, 0), seg=16, grad=.08)
        m.cyl(.052, .052, .03, (x, 0, .152), lid, seg=16, bevel=.008)
        m.box((.07, .006, .05), (x, -.062, .065), WHITE, bevel=0, grad=0)
    for i, c in enumerate((BLUE, WHITE, PINK)):
        x = -.05 + i * .15
        m.lathe([(.035, 0), (.045, .01), (.048, .08), (.041, .08), (.036, .02), (.005, .015)], c, loc=(x, -.01, 0), seg=16, grad=.08)
        hoop(m, (x + .055, -.01, .045), .022, .007, c, 'Y', 14, 6)
    for i in range(4):              # plates on edge
        m.cyl(.1, .1, .012, (.5 + i * .035, .02, .1), [WHITE, "#a9d8cf", WHITE, "#ffc3b4"][i], rot=(0, pi / 2 - .12, 0), seg=22, grad=.03)
    m.tube([(-.55, -.02, -.1), (.55, -.02, -.1)], .01, IRON, seg=6)
    for x, k in ((-.4, 0), (-.12, 1), (.16, 2), (.42, 0)):
        m.tube([(x, -.02, -.095), (x, -.03, -.13), (x, -.02, -.15)], .006, IRON, seg=5, smooth=3)
        if k == 0:                  # a pan
            m.tube([(x, -.02, -.14), (x, -.02, -.3)], .012, WOOD, seg=6)
            m.cyl(.085, .1, .045, (x, .0, -.38), "#e08a4a", rot=(pi / 2, 0, 0), seg=22, grad=.06)
            m.cyl(.078, .078, .004, (x, -.045, -.38), "#c8703a", rot=(pi / 2, 0, 0), seg=22, grad=0)
        elif k == 1:                # a ladle
            m.tube([(x, -.02, -.14), (x, -.02, -.34)], .008, "#c9d3d6", seg=6)
            m.ball(.045, (x, -.03, -.37), "#c9d3d6", scale=(1, .7, .9), sub=2)
        else:                       # a towel
            m.box((.15, .02, .24), (x, -.02, -.27), "#fff6e6", bevel=.008, seg=1, grad=.04)
            for z in (-.32, -.36):
                m.box((.152, .024, .016), (x, -.02, z), CORAL, bevel=0, grad=0)
    m.finish(ground=False, ao=.35)

    m = Mesh("roomtiles")           # behind the stove: 1.62 by .5, its lower left corner is its origin
    nx, nz = 13, 4
    for i in range(nx):
        for j in range(nz):
            s = 1.62 / nx
            c = "#fffaf0" if (i + j) % 2 else MINT
            m.box((s - .008, .014, s - .008), (s * (i + .5), 0, s * (j + .5)), jitter(lin(c), .025), bevel=.004, seg=1, grad=0)
    m.finish(ground=False, ao=0)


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
    build_shell(); build_bed(); build_things(); build_kitchen(); build_sides(); build_loft()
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
