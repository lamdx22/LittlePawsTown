# The small things around the village that one walks right past: lanterns, signposts, the rowing boat, tents, pines.
# build_town.py runs this file inside its own names and calls build_finer(); all of it ends up in town.glb.
# It throws its own dice, so a change in here leaves the houses and the trees as they are.

HONEY, NUT, BARK, IRONS, GOLDEN, CREAMY = "#dba66c", "#a8683c", "#7a5236", "#454a52", "#f0b83e", "#fff3dc"
PETALS = ["#ff9fbd", "#ffffff", "#ffd04f", "#c9a6ff", "#f2637e"]


def posy(m, x, y, n=5, r=.16, h=.16, size=.055):
    """A little clump of flowers at the foot of something."""
    for i in range(n):
        a = 2 * pi * i / n + x * 7
        px, py = x + r * math.cos(a) * rnd.uniform(.5, 1), y + r * math.sin(a) * rnd.uniform(.5, 1)
        tuft(m, (px, py, 0), h * .95, jitter(lin("#6fb04a"), .15), 5, lean=.6)
        z = h * rnd.uniform(.85, 1.25)
        m.tube([(px, py, 0), (px, py, z)], .008, LEAF, seg=4)
        c = PETALS[(i + int(abs(x) * 10)) % 5]
        daisy(m, (px, py, z), size, c, tilt=(.35, 0), n=6, heart="#ffc93f" if c != "#ffd04f" else "#c9803a")


def grain(m, w, h, at, rot=(0, 0, 0), n=2, color=NUT):
    """Two or three thin lines in the wood of a board that faces -Y."""
    M = T(at, rot)
    for i in range(n):
        z = h * ((i + 1) / (n + 1) - .5)
        x0, x1 = -w * rnd.uniform(.2, .42), w * rnd.uniform(.1, .42)
        m.raw([M @ Vector(p) for p in ((x0, 0, z), ((x0 + x1) / 2, 0, z - .005), (x1, 0, z), ((x0 + x1) / 2, 0, z + .006))], lin(color), False, M.to_3x3() @ Vector((0, -1, 0)))


def fine_posts():
    m = Mesh("lantern")   # the light hangs at x .42
    for i in range(6):
        a = 2 * pi * i / 6
        m.ball(.085, (.13 * math.cos(a), .13 * math.sin(a), .035), jitter(lin(STONE), .1), sub=2, bump=.12, scale=(1.1, 1, .8))
    m.tube([(0, 0, 0), (.03, 0, .55), (.0, .01, 1.1), (-.02, 0, 1.6), (.04, 0, 1.93), (.2, 0, 2.08), (.37, 0, 2.05), (.42, 0, 1.94)], [.068, .056, .05, .047, .044, .038, .03, .024], NUT, seg=9, smooth=4)
    m.tube([(-.02, 0, 1.62), (.12, 0, 1.72), (.2, 0, 1.88), (.17, 0, 2.05)], .018, NUT, seg=6, smooth=3)
    for z in (.36, 1.55):
        hoop(m, (.02 if z < 1 else -.02, 0, z), .058, .013, IRONS, 'Z', 12, 5)
    lamp(m, (.42, 0, 1.95), .17, IRONS)
    for i in range(9):        # ivy that climbs around it
        t = i / 8
        a, z = t * 9, .1 + t * 1.15
        p = Vector((.02 + .075 * math.cos(a), .075 * math.sin(a), z))
        tuft(m, p, .075, [LEAF, LEAF_L, "#6fb04a"][i % 3], 4, lean=1.1)
    posy(m, -.16, -.14, 4)
    m.finish()

    m = Mesh("signpost")
    m.lathe([(.1, 0), (.082, .06), (.075, .9), (.07, 1.44), (.08, 1.47), (.02, 1.52)], NUT, seg=10, grad=.08)
    hoop(m, (0, 0, 1.42), .078, .014, GOLDEN, 'Z', 12, 5)
    m.ball(.065, (0, 0, 1.56), GOLDEN, sub=2)
    for pts, at, r, c in (([(-.52, -.125), (.34, -.125), (.54, 0), (.34, .125), (-.52, .125), (-.46, 0)], (.1, -.1, 1.23), .03, HONEY), ([(.52, -.12), (-.34, -.12), (-.52, 0), (-.34, .12), (.52, .12), (.46, 0)], (-.08, -.1, .92), -.05, "#e8b980")):
        m.poly(pts, .055, c, at, rot=(0, r, 0), bevel=.016)
        m.poly([(x * .9, z * .74) for x, z in pts], .01, CREAMY, (at[0], at[1] - .03, at[2]), rot=(0, r, 0), grad=.02)
        grain(m, .7, .2, (at[0], at[1] - .037, at[2]), (0, r, 0), 2, "#e6cfa6")
        s = 1 if at[0] > 0 else -1
        paw(m, (at[0] + s * .2, at[1] - .037, at[2] - s * .2 * math.sin(r)), .07, NUT, out=.003)
        for k in (-1, 1):
            m.ball(.016, (at[0] - s * .1 + k * .03, at[1] - .036, at[2]), IRONS, sub=1)
    for i in range(5):
        a = 2 * pi * i / 5 + .4
        m.ball(.07, (.12 * math.cos(a), .12 * math.sin(a), .03), jitter(lin(STONE), .1), sub=2, bump=.12, scale=(1.1, 1, .75))
    posy(m, .2, -.12, 5)
    m.finish()

    m = Mesh("pole")     # carries the bunting at 3.3
    for i in range(7):
        a = 2 * pi * i / 7
        m.ball(.085, (.15 * math.cos(a), .15 * math.sin(a), .035), jitter(lin(STONE), .1), sub=2, bump=.12, scale=(1.1, 1, .8))
    m.lathe([(.1, 0), (.085, .12), (.075, .3), (.055, 3.16), (.075, 3.2), (.075, 3.26), (.03, 3.3)], HONEY, seg=12, grad=.06)
    line = [(.083 * math.cos(t * 13) * (1 - t * .25), .083 * math.sin(t * 13) * (1 - t * .25), .42 + 2.6 * t) for t in [i / 40 for i in range(41)]]
    m.tube(line, .013, "#f2637e", seg=5)          # a ribbon wound around it
    for z in (.36, 3.1):
        hoop(m, (0, 0, z), .076 if z < 1 else .06, .014, GOLDEN, 'Z', 12, 5)
    m.lathe([(.03, 0), (.09, .04), (.1, .1), (.05, .17), (.03, .2), (.003, .27)], GOLDEN, loc=(0, 0, 3.27), seg=14)
    for s in (-1, 1):     # the bow
        m.ball(.075, (s * .09, -.08, 2.96), "#f2637e", scale=(1.1, .35, .7), rot=(0, s * .3, 0), sub=2)
        m.poly([(0, 0), (s * .07, -.2), (s * .015, -.2)][::s], .012, "#e2506c", (s * .01, -.08, 2.95))
    m.ball(.032, (0, -.1, 2.96), "#e2506c", sub=2)
    posy(m, .02, -.2, 6, .2)
    m.finish()

    m = Mesh("milestone")
    path = arched(.42, .5, 10)
    m.poly([(x, z) for x, z in path], .2, "#fffaf0", (0, 0, .02), bevel=.03)
    m.poly([(x * 1.06, z * 1.03) for x, z in path if z >= .28] + [], .222, "#ee7a68", (0, 0, .015), bevel=.03)
    hoop(m, (0, -.113, .41), .058, .009, CREAMY, 'Y', 16, 5); paw(m, (0, -.112, .405), .055, CREAMY, out=.004)
    daisy(m, (0, -.118, .175), .07, "#ff9fbd", tilt=(1.5, 0), cup=.1)
    for s in (-1, 1):
        m.ball(.032, (s * .085, -.112, .15), LEAF, scale=(1.3, .3, .6), rot=(0, s * -.5, 0), sub=1)
    pebble(m, .32, .26, .06, "#a79c98", "#d6cdc2")
    for x, y in ((.25, -.12), (-.24, -.1), (.2, .16), (-.2, .15)):
        tuft(m, (x, y, .01), .13, "#7cb84e", 6, lean=.6)
    posy(m, .28, -.02, 3, .08, .13, .045)
    m.finish()

    m = Mesh("ladder")  # leans towards +Y
    for s in (-1, 1):
        m.tube([(s * .21, -.46, .015), (s * .185, -.16, .94), (s * .16, .155, 1.92)], [.036, .034, .03], HONEY, seg=9)
        m.ball(.036, (s * .16, .158, 1.925), NUT, sub=2); m.ball(.042, (s * .21, -.46, .03), NUT, sub=2)
    for k in range(6):
        t = (k + .7) / 6.4
        y, z = -.45 + .6 * t, 1.9 * t
        m.tube([(-.24 + .04 * t, y, z), (.24 - .04 * t, y, z)], .022, "#e8c08a", seg=8)
        for s in (-1, 1):
            hoop(m, (s * (.205 - .042 * t), y, z), .027, .008, "#ead7a8", 'X', 10, 4)
    m.finish()


def fine_boat():
    m = Mesh("boat")     # 2.3 long, along Y
    n = 17
    sec = [(-1.03, 1.04), (-1, 1), (-.97, .8), (-.99, .78), (-.86, .5), (-.88, .47), (-.6, .2), (-.3, .05), (0, 0), (.3, .05), (.6, .2), (.88, .47), (.86, .5), (.99, .78), (.97, .8), (1, 1), (1.03, 1.04)]
    rows, inner = [], []
    for i in range(n):
        t = i / (n - 1) * 2 - 1
        w = .5 * (1 - abs(t) ** 2.7) + .012
        top, low = .42 + .24 * t * t, .02 + .3 * abs(t) ** 3.2
        rows.append([Vector((x * w, t * 1.15, low + (top - low) * z)) for x, z in sec])
        wi = max(.004, w - .035)
        inner.append([Vector((x * wi, t * 1.11, low + .05 + (top - low - .05) * z)) for x, z in ((-1, 1), (-.92, .55), (-.62, .22), (0, .06), (.62, .22), (.92, .55), (1, 1))])
    # lapped planks outside: teal, with a cream strake on top
    for a, b in zip(rows, rows[1:]):
        for j in range(len(sec) - 1):
            mid = (a[j] + b[j + 1]) / 2
            c = CREAMY if j in (0, 1, 14, 15) else "#4a98a4" if j in (2, 3, 4, 11, 12, 13) else "#3f7f8c"
            m.raw([a[j], a[j + 1], b[j + 1], b[j]], jitter(lin(c), .03), False, mid - Vector((0, mid.y * .6, .6)))
    for i, (a, b) in enumerate(zip(inner, inner[1:])):
        for j in range(6):
            mid = (a[j] + b[j + 1]) / 2
            m.raw([a[j], a[j + 1], b[j + 1], b[j]], jitter(lin("#e0b47c" if j in (2, 3) else HONEY), .05), False, Vector((0, mid.y * .4, .9)) - mid)
    for s, k in ((0, 0), (-1, -1)):      # the gunwale, round and smooth
        m.tube([(r[s] + q[k]) / 2 + Vector((0, 0, .012)) for r, q in zip(rows, inner)], .03, NUT, seg=7)
    for e in (0, -1):
        y = rows[e][0].y
        m.tube([(0, y, .3), (0, y * 1.02, .52), (0, y * 1.03, .74)], [.028, .03, .034], NUT, seg=7); m.ball(.045, (0, y * 1.03, .76), GOLDEN, sub=2)
    for i in (4, 8, 12):       # ribs
        m.tube([p + Vector((0, 0, .008)) for p in inner[i]], .014, NUT, seg=5)
    for y in (-.38, .4):
        w = .5 * (1 - abs(y / 1.15) ** 2.7)
        cushion(m, w * 1.86, .22, .045, (0, y, .345), "#e8c08a", .03)
    cushion(m, .4, .26, .07, (.0, .4, .39), "#f2637e", .06)
    for s in (-1, 1):          # oars laid along the sides
        m.tube([(s * .2, -.72, .5), (s * .3, .2, .46), (s * .33, .75, .53)], .018, "#e8c08a", seg=7)
        m.ball(.1, (s * .185, -.86, .515), "#e8c08a", scale=(.55, 1.6, .16), rot=(0, 0, s * -.1), sub=2); m.ball(.055, (s * .172, -.98, .52), "#f2637e", scale=(.8, .7, .26), sub=2)
        hoop(m, (s * .47, .02, .47), .032, .009, IRONS, 'X', 10, 5)
    for k in range(3):         # a coil of rope in the bow
        hoop(m, (0, -.72, .27 + k * .028), .1 - k * .008, .017, "#ead7a8", 'Z', 14, 5)
    m.finish(ground=False, ao=.45, reach=.3)


def fine_camp():
    m = Mesh("tent")     # open to the front, 3 long
    H, W, L = 1.55, 1.05, 1.24
    def skin(s, u, v):   # u from front to back, v from the ground to the ridge
        sag = math.sin(pi * v) * .11
        return Vector((s * (W * (1 - v) - sag), -L + 2 * L * u, H * v - .1 * math.sin(pi * u) * v))
    N, V = 8, 7
    for s in (-1, 1):
        for i in range(N):
            c = lin("#f2a65a" if i % 2 == 0 else "#fff6e2")
            for j in range(V):
                q = [skin(s, i / N, j / V), skin(s, (i + 1) / N, j / V), skin(s, (i + 1) / N, (j + 1) / V), skin(s, i / N, (j + 1) / V)]
                m.raw(q, c * (1 - .1 * (1 - j / V)), False, (s, 0, .6)); m.raw([p - Vector((s * .02, 0, .015)) for p in q], c * .62, False, (-s, 0, -.6))
            # a hem of half circles, just off the grass
            a, b = skin(s, i / N, 0), skin(s, (i + 1) / N, 0)
            mid, r = (a + b) / 2, (b - a) / 2
            m.raw([a + Vector((0, 0, .02)), b + Vector((0, 0, .02))] + [mid + r * math.cos(pi * k / 6) + Vector((s * .07 * math.sin(pi * k / 6), 0, .012)) for k in range(7)], c * .95, False, (0, 0, 1))
            if i % 4 == 0 or i == N - 1:      # guy ropes and pegs
                y = skin(s, i / N if i < N - 1 else 1, 0).y
                m.tube([skin(s, i / N if i < N - 1 else 1, .55), (s * 1.42, y, .04)], .009, "#fff3dc", seg=4); m.tube([(s * 1.4, y, .12), (s * 1.45, y, 0)], .018, NUT, seg=6)
    back = [skin(-1, 1, j / V) for j in range(V + 1)] + [skin(1, 1, 1 - j / V) for j in range(1, V + 1)]
    m.raw([p - Vector((0, .02, 0)) for p in back], lin("#f2a65a"), False, (0, 1, 0)); m.raw([p - Vector((0, .05, 0)) for p in back], lin("#c98445") * .8, False, (0, -1, 0))
    for s in (-1, 1):     # flaps, rolled aside and tied with a ribbon
        m.tube([skin(s, 0, .02) + Vector((-s * .1, -.02, .02)), skin(s, 0, .3) + Vector((-s * .03, -.03, 0)), skin(s, 0, .62) + Vector((-s * .03, -.03, 0)), skin(s, 0, .95) + Vector((0, -.02, -.02))], [.12, .075, .09, .03], "#fff6e2", seg=9, smooth=4)
        p = skin(s, 0, .3) + Vector((-s * .03, -.03, 0))
        m.ball(.05, p + Vector((0, -.08, 0)), "#f2637e", sub=2, scale=(1.3, .6, .8))
        m.tube([skin(s, 0, j / V) for j in range(V + 1)], .022, "#e08a46", seg=6)
    for y in (-L, L):
        m.cyl(.035, .03, 1.72, (0, y, 0), HONEY, seg=9); m.lathe([(.02, 0), (.055, .03), (.05, .08), (.004, .14)], GOLDEN, loc=(0, y, 1.7), seg=12)
    m.tube([skin(1, i / N, 1) for i in range(N + 1)], .024, "#e08a46", seg=6)
    stack(m, [(.0, .72, -1.16, 1.14, .1), (.03, .74, -1.18, 1.16, .1), (.04, .72, -1.16, 1.14, .1)], "#7fc4cf", 4)       # inside: a rug, a bed, a pillow
    cushion(m, .62, 1.25, .13, (0, .32, .04), "#f7c7d4", .12); cushion(m, .66, .8, .06, (0, .1, .15), "#8f7be0", .1); cushion(m, .46, .26, .11, (0, .82, .16), "#ffffff", .1)
    for i in range(3):
        m.box((.68, .06, .006), (0, -.8 - i * .13, .043), ["#fff3dc", "#f2b54a", "#fff3dc"][i], bevel=0, grad=0)
    lamp(m, (0, -1.0, 1.36), .09, GOLDEN)
    m.finish(ao=.45, reach=.5)

    m = Mesh("campfire")
    m.cyl(.46, .4, .03, (0, 0, 0), "#54443e", seg=20)
    for i in range(10):
        a = 2 * pi * i / 10 + .1
        m.ball(.135, (.54 * math.cos(a), .54 * math.sin(a), .065), jitter(lin(["#a39b92", "#c4bbb0", "#938c86"][i % 3]), .07), sub=2, bump=.14, scale=(1.05, .82, .78), rot=(0, 0, a))
    for i in range(5):       # logs leaning together; the cut ends are pale
        a = i * 1.257 + .2
        p, q = Vector((.4 * math.cos(a), .4 * math.sin(a), .07)), Vector((-.03 * math.cos(a + .5), -.03 * math.sin(a + .5), .44))
        m.tube([p, (p + q) / 2, q], [.062, .058, .05], NUT if i % 2 else BARK, seg=9)
        d = (p - q).normalized()
        m.tube([p, p + d * .008], .05, "#eccb92", seg=9, grad=0)
    for x, y, r, h, c in ((0, .02, .19, .72, "#ff8f35"), (.12, -.05, .12, .46, "#ffad42"), (-.12, -.03, .115, .42, "#ffa23c"), (.0, -.11, .1, .38, "#ffcf5e"), (0, -.15, .055, .2, "#fff4bd")):
        m.lathe([(r * .35, 0), (r * .85, h * .1), (r, h * .24), (r * .86, h * .42), (r * .52, h * .63), (r * .24, h * .82), (.003, h)], c, loc=(x, y, .1), rot=(rnd.uniform(-.08, .08), x * .9, 0), seg=12, glow=True)
    for i in range(7):
        a = rnd.uniform(0, 6.3)
        m.ball(.026, (.26 * math.cos(a), .26 * math.sin(a), .045), ["#ff8f35", "#ffcf5e"][i % 2], sub=1, glow=True)
    m.finish()

    m = Mesh("barrel"); barrel(m, (0, 0, 0), "#e0a23a", 1.15); m.finish()


def fine_farm():
    m = Mesh("beehive")   # a straw skep on a stool, as in picture books
    for x in (-.2, .2):
        for y in (-.18, .18):
            m.tube([(x * .85, y * .85, .34), (x * 1.12, y * 1.12, 0)], [.032, .026], NUT, seg=7)
    cushion(m, .66, .6, .06, (0, 0, .33), HONEY, .08)
    prof = [(.255, .42), (.285, .49), (.298, .56), (.298, .63), (.288, .7), (.268, .77), (.238, .84), (.196, .905), (.143, .96), (.08, 1.0)]
    m.lathe([(.24, .39)] + [(r - .012, z) for r, z in prof] + [(.02, 1.02)], "#d9a94e", seg=20)
    for i, (r, z) in enumerate(prof):
        hoop(m, (0, 0, z), r, .041, jitter(lin("#f2cb6c" if i % 2 else "#e9bd5a"), .03), 'Z', 22, 6)
    m.ball(.05, (0, 0, 1.045), "#e9bd5a", sub=2)
    m.poly(arched(.15, .15, 8), .06, "#5d4030", (0, -.3, .4), rot=(.05, 0, 0), grad=0); hoop(m, (0, -.325, .475), .075, .014, NUT, 'Y', 14, 5)
    cushion(m, .24, .14, .025, (0, -.36, .375), "#e8c08a", .04)
    for x, y, z, r in ((.33, -.34, .78, .4), (-.36, -.28, .95, -.5), (.12, -.44, 1.12, .2), (-.07, -.37, .43, 0)):   # the bees
        b = Mesh("t")
        b.ball(.042, (0, 0, 0), "#ffc93f", scale=(.82, 1.25, .82), sub=2)
        for k in (-.012, .022):
            b.tube([(0, k - .006, 0), (0, k + .006, 0)], .0355, "#4a372c", seg=10, grad=0)
        b.ball(.026, (0, -.05, .004), "#4a372c", sub=2)
        for s in (-1, 1):
            b.ball(.034, (s * .035, .004, .035), "#eefaff", scale=(1.1, .65, .2), rot=(0, s * -.4, 0), sub=2, grad=0)
        merge(m, b, T((x, y, z), (0, 0, r)))
    posy(m, -.34, -.24, 4, .1)
    m.finish()

    m = Mesh("haybale")
    m.lathe([(.44, -.41), (.52, -.39), (.555, -.32), (.56, 0), (.555, .32), (.52, .39), (.44, .41)], "#ebc862", loc=(0, 0, .54), rot=(pi / 2, 0, 0), seg=28, grad=.16)
    for y in (-.2, .2):
        hoop(m, (0, y, .54), .56, .012, "#c98d45", 'Y', 28, 5)
    for s in (-1, 1):       # rolled up like a cinnamon bun
        P = [(.03 + .43 * t, t * 6.3 * 3.4) for t in [i / 60 for i in range(61)]]
        m.tube([(r * math.cos(a), s * (.418 - max(0, r - .43) * .5), .54 + r * math.sin(a)) for r, a in P], .02, "#cf9f45", seg=5, grad=0)
    for i in range(46):     # loose straws
        a, y = rnd.uniform(0, 6.3), rnd.uniform(-.36, .36)
        p, d = Vector((.555 * math.cos(a), y, .54 + .555 * math.sin(a))), Vector((-math.sin(a), rnd.uniform(-.8, .8), math.cos(a))).normalized()
        if p.z < .05: continue
        o = Vector((math.cos(a), 0, math.sin(a)))
        q, w = p + d * rnd.uniform(.07, .14) + o * .03, d.cross(o).normalized() * .008
        m.raw([p - w, p + w, q], jitter(lin("#f7dd88"), .1), False, o)
    for i in range(16):
        a = rnd.uniform(0, 6.3)
        blade(m, .52 * math.cos(a), .46 * math.sin(a), a, rnd.uniform(.08, .2), .015, .16, "#d9ad52", "#f2d680")
    m.finish()

    m = Mesh("pine")        # drooping tiers, each fringed with branches; there are whole woods of them
    m.lathe([(.24, -.05), (.17, .1), (.14, .5), (.12, 1.0)], WOOD, seg=8)
    tiers = 6
    for k in range(tiers):
        t = k / (tiers - 1)
        z, r, h = .66 + 2.72 * t ** .93, 1.1 * (1 - t) ** .82 + .24, .98 - .4 * t
        n = 11 if k < 3 else 9 if k < 5 else 7
        bm = bmesh.new()
        top = bm.verts.new((0, 0, z + h))
        mid, rim, inn = [], [], bm.verts.new((0, 0, z + .2))
        for i in range(n * 2):
            a, tip = pi * i / n + k * .45, i % 2 == 0
            q, w = r * (1 if tip else .7) * rnd.uniform(.94, 1.06), r * (.55 if tip else .47)
            rim.append(bm.verts.new((q * math.cos(a), q * math.sin(a), z - (.1 if tip else -.05) + rnd.uniform(-.02, .02))))
            mid.append(bm.verts.new((w * math.cos(a), w * math.sin(a), z + h * (.34 if tip else .27))))
        for i in range(n * 2):
            j = (i + 1) % (n * 2)
            bm.faces.new((mid[i], mid[j], top)); bm.faces.new((rim[i], rim[j], mid[j], mid[i])); bm.faces.new((rim[j], rim[i], inn))
        m.add(bm, Matrix(), lin("#246a4e").lerp(lin("#357f50"), t), color2=lin("#6db35c").lerp(lin("#9fd068"), t), grad=.04)
    for i in range(7):
        a, z = i * 2.4, .72 + .33 * i
        r = .8 * (1 - (z - .6) / 3.6)
        m.ball(.05, (r * math.cos(a), r * math.sin(a), z + .06), "#b07a4a", scale=(.8, .8, 1.4), sub=1)
    m.finish(sharp=60)


def fine_play():
    m = Mesh("pinwheel")
    m.cyl(.026, .02, 1.05, (0, 0, 0), CREAMY, seg=9)
    for k in range(5):      # stripes on the stick
        m.cyl(.028, .0275, .07, (0, 0, .14 + k * .19), "#f2637e", seg=9)
    o = Vector((0, -.07, 1.05))
    C = ("#ff8fa8", "#ffd34d", "#7fc9d9", "#b79cf2", "#ff9a80", "#9fd36a")
    for i in range(6):      # sails that curl over to the middle, pale inside
        a = 2 * pi * i / 6
        u, v = Vector((math.cos(a), 0, math.sin(a))), Vector((-math.sin(a), 0, math.cos(a)))
        c = lin(C[i])
        out = lambda t, w: o + u * .4 * t + v * w * .23 * math.sin(pi * min(1, t * 1.02)) ** .7 + Vector((0, -.1 * w * math.sin(pi * t * .85), 0))
        for j in range(5):
            t0, t1 = j / 5, (j + 1) / 5
            for w0, w1, k in ((0, .5, 1), (.5, 1, 1.1)):
                q = [out(t0, w0), out(t1, w0), out(t1, w1), out(t0, w1)]
                m.raw([p + Vector((0, -.004, 0)) for p in q], c * k, False, (0, -1, 0)); m.raw(q, c.lerp(Vector((1, 1, 1)), .45), False, (0, 1, 0))
    m.ball(.045, (0, -.12, 1.05), GOLDEN, sub=2); m.tube([(0, 0, 1.05), (0, -.12, 1.05)], .012, IRONS, seg=6)
    posy(m, .02, -.02, 3, .09, .12, .045)
    m.finish()

    for i, cs in enumerate((("#ff8f7a", "#ffd34d", "#fff6e6"), ("#7fc9e6", "#b79cf2", "#fff6e6"))):  # flat, facing -Y
        m = Mesh(f"kite{i}")
        top, lft, rgt, low, mid = Vector((0, 0, .75)), Vector((-.5, 0, .15)), Vector((.5, 0, .15)), Vector((0, 0, -.8)), Vector((0, -.12, .15))
        for tri, c in (((top, lft, mid), cs[0]), ((top, mid, rgt), cs[1]), ((lft, low, mid), cs[1]), ((mid, low, rgt), cs[0])):
            cen = (tri[0] + tri[1] + tri[2]) / 3
            m.raw([p + Vector((0, .004, 0)) for p in tri], lin(c) * .82, False, (0, 1, 0)); m.raw(tri, lin(c), False, (0, -1, 0))
            m.raw([cen + (p - cen) * .52 + Vector((0, -.004, 0)) for p in tri], lin(c).lerp(Vector((1, 1, 1)), .35), False, (0, -1, 0))     # a lighter patch sewn on
        m.tube([top, lft, low, rgt, top], .013, CREAMY, seg=5)
        m.tube([top, mid, low], .013, HONEY, seg=5); m.tube([lft, mid, rgt], .013, HONEY, seg=5)
        for s in (-1, 1):     # a sleepy face
            m.tube([(s * .16 - .05, -.105, .2), (s * .16, -.118, .17), (s * .16 + .05, -.105, .2)], .012, "#5d4030", seg=5, smooth=3, grad=0)
            m.ball(.04, (s * .25, -.075, .11), "#ff7f8f", scale=(1.2, .2, .7), sub=1, grad=0)
        m.tube([(-.04, -.128, .1), (0, -.13, .08), (.04, -.128, .1)], .01, "#5d4030", seg=5, smooth=3, grad=0)
        tail = [(.0, 0, -.8)] + [(.12 * math.sin(k * 1.4), 0, -.95 - k * .26) for k in range(5)]
        m.tube(tail, .011, CREAMY, seg=5, smooth=3)
        for k in range(5):
            x, z = .12 * math.sin(k * 1.4), -.95 - k * .26
            for s in (-1, 1):
                m.ball(.075, (x + s * .075, 0, z), cs[k % 3], rot=(0, s * .35, 0), scale=(1.15, .3, .7), sub=1)
            m.ball(.026, (x, 0, z), CREAMY, sub=1)
        m.finish(ground=False, ao=0)


def fine_pots():
    m = Mesh("planter")
    m.lathe([(.2, 0), (.225, .02), (.27, .14), (.305, .3), (.315, .33), (.35, .34), (.36, .37), (.35, .41), (.32, .42), (.3, .39)], "#d07a4a", seg=24, grad=.14)
    hoop(m, (0, 0, .2), .291, .013, "#f2c39a", 'Z', 24, 5)
    for i in range(9):
        a = 2 * pi * i / 9
        m.ball(.02, (.3 * math.cos(a), .3 * math.sin(a), .26), "#f2c39a", sub=1)
    m.cyl(.3, .3, .03, (0, 0, .37), "#6a4630", seg=20)
    for i in range(12):
        a, r = i * 2.4, .074 * math.sqrt(i)
        x, y, z = r * math.cos(a), r * math.sin(a), .56 - r * .35 + rnd.uniform(-.02, .03)
        tuft(m, (x, y, .39), .24, [LEAF, "#6fb04a", LEAF_L][i % 3], 5, lean=.8)
        c = PETALS[i % 5]
        if i % 3 == 0: double(m, (x, y, z + .02), .1, c, tilt=(y * 1.5, x * 1.5))
        else: daisy(m, (x, y, z), .095, c, tilt=(y * 1.8 + .1, x * 1.8), heart="#ffc93f" if c != "#ffd04f" else "#c9803a")
    m.finish()

    m = Mesh("fountain")
    m.lathe([(1.0, 0), (1.06, .03), (1.07, .1), (1.0, .15), (.98, .3), (1.05, .35), (1.09, .39), (1.08, .45), (1.0, .475), (.9, .46), (.88, .2)], "#cfc6b8", seg=36)
    for i in range(12):      # tiles around the wall, every other one a paw
        a = 2 * pi * i / 12
        if i % 2: paw(m, (.99 * math.cos(a), .99 * math.sin(a), .225), .075, "#f7ead0", a + pi / 2, .004)
        else: m.ball(.05, (.985 * math.cos(a), .985 * math.sin(a), .225), "#7cc7d6", scale=(1, 1, 1), sub=2)
    m.cyl(.89, .89, .04, (0, 0, .33), "#7fd3e2", seg=36, grad=0)
    for r in (.42, .68):
        hoop(m, (0, 0, .371), r, .008, "#c4f0f2", 'Z', 30, 4, grad=0)
    m.lathe([(.26, .3), (.2, .42), (.13, .5), (.12, .8), (.16, .86), (.12, .9), (.4, .99), (.55, 1.06), (.57, 1.1), (.54, 1.13), (.49, 1.11), (.47, 1.03)], "#cfc6b8", seg=28)
    m.cyl(.49, .49, .02, (0, 0, 1.06), "#a5e6ea", seg=24, grad=0)
    m.lathe([(.1, 0), (.07, .08), (.06, .22), (.13, .3), (.14, .33), (.09, .35)], "#cfc6b8", loc=(0, 0, 1.06), seg=16)
    m.ball(.09, (0, 0, 1.47), GOLDEN, sub=2)
    for i in range(6):       # water that arcs from bowl to bowl
        a = 2 * pi * i / 6 + .3
        m.tube([(.53 * math.cos(a), .53 * math.sin(a), 1.12), (.63 * math.cos(a), .63 * math.sin(a), 1.09), (.7 * math.cos(a), .7 * math.sin(a), .85), (.74 * math.cos(a), .74 * math.sin(a), .37)], [.022, .026, .03, .04], "#d4f5f6", seg=6, smooth=3, grad=0)
        for k in range(3):
            q = a + (k - 1) * .12
            m.ball(.03, (.75 * math.cos(q), .75 * math.sin(q), .38), "#ffffff", sub=1, grad=0)
    m.finish()


def build_finer():
    dice = rnd.getstate()
    rnd.seed(4711)
    fine_posts(); fine_boat(); fine_camp(); fine_farm(); fine_play(); fine_pots()
    rnd.setstate(dice)
