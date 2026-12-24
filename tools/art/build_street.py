# What stands in the streets: lamps, flags, terraces, stalls on wheels, the harbour's crane, the playground, the stations.
# build_city.py runs this file inside its own names and calls build_things(); all of it ends up in city.glb.
# Lamps, hedges and flower beds are drawn by the dozen, so they stay under about 2000 triangles.

GREEN, CREAMY = "#2f5a58", "#fff3dc"


def scallops(m, a, b, n, drop, color, kind="roof", pale="#fff8ea", first=0, face=(0, -1, 0)):
    """A hem of half circles from `a` to `b`, in two colours."""
    a, b, face = Vector(a), Vector(b), Vector(face)
    for i in range(n):
        p, q = a.lerp(b, i / n), a.lerp(b, (i + 1) / n)
        kd, c = (kind, lin(color) if isinstance(color, str) else color) if (i + first) % 2 == 0 else (False, lin(pale))
        mid, r = (p + q) / 2, (q - p) / 2
        pts = [p, q] + [mid + r * cos(pi * k / 6) - Vector((0, 0, drop * (.4 + .6 * sin(pi * k / 6)))) for k in range(7)]
        for s in (1, -1):
            m.raw([v + face * .008 * s for v in pts], c * (1 if s > 0 else .8), kd, face * s)


def build_lamps():
    m = Mesh("streetlamp")
    m.lathe([(.2, 0), (.2, .06), (.165, .09), (.15, .22), (.105, .3), (.085, .42), (.1, .46), (.06, .52), (.05, .9), (.046, 2.42), (.075, 2.47), (.075, 2.52), (.04, 2.56), (.034, 2.74)], GREEN, seg=12, grad=.1)
    for z, r in ((.45, .098), (2.5, .076)):
        hoop(m, (0, 0, z), r, .014, GOLD, 'Z', 12, 5)
    m.lathe([(.03, 0), (.06, .04), (.05, .1), (.012, .17), (.002, .22)], GOLD, loc=(0, 0, 2.73), seg=10)
    for s in (-1, 1):
        # an arm that swings out in a curl, a lantern at its end and a basket of flowers halfway
        m.tube([(s * .03, 0, 2.2), (s * .17, 0, 2.5), (s * .38, 0, 2.62), (s * .52, 0, 2.58), (s * .53, 0, 2.5)], [.026, .024, .021, .019, .017], GREEN, seg=6, smooth=3)
        m.tube([(s * .04, 0, 2.44), (s * .13, 0, 2.38), (s * .17, 0, 2.28), (s * .12, 0, 2.23), (s * .09, 0, 2.29)], .013, GREEN, seg=5, smooth=2)
        lamp(m, (s * .53, 0, 2.53), .135, GREEN)
        m.tube([(s * .04, 0, 1.86), (s * .3, 0, 1.92)], .015, GREEN, seg=5)
        m.lathe([(.02, 0), (.08, .02), (.13, .085), (.145, .12)], "#a8683c", loc=(s * .3, 0, 1.62), seg=10)
        for k in range(3):
            a = 2 * pi * k / 3
            m.tube([(s * .3 + .14 * cos(a), .14 * sin(a), 1.735), (s * .3, 0, 1.92)], .006, GREEN, seg=3)
        m.ball(.135, (s * .3, 0, 1.76), "#4f9140", scale=(1, 1, .6), sub=2, bump=.15, color2="#8cc255")
        for k in range(7):
            a, r = 2 * pi * k / 7 + s, .12 if k % 2 else .085
            m.ball(.043, (s * .3 + r * cos(a), r * sin(a), 1.795 + .035 * (1 - k % 2)), ["#ff9fbd", "#ffffff", "#f2637e"][k % 3], sub=1, scale=(1, 1, .8))
    m.finish(ao=.45)

    m = Mesh("banner")
    m.lathe([(.17, 0), (.17, .05), (.12, .08), (.1, .18), (.055, .22)], STONE, seg=12)
    m.cyl(.045, .034, 3.25, (0, 0, .2), CREAMY, seg=10)
    m.tube([(0, 0, 3.24), (.7, 0, 3.24)], .023, CREAMY, seg=8); m.ball(.042, (.72, 0, 3.24), GOLD, sub=2)
    m.tube([(.02, 0, 2.95), (.12, 0, 3.05), (.17, 0, 3.22)], .013, GOLD, seg=5, smooth=3)
    for z in (.95, 3.2):
        hoop(m, (0, 0, z), .043, .014, GOLD, 'Z', 12, 5)
    # cloth that hangs in soft folds and ends in two tails
    def cloth(u, v):
        end = 1.32 - .24 * (1 - abs(2 * u - 1))
        return Vector((.08 + .58 * u, .035 * sin(u * 9 + v * 1.4) * (.25 + .75 * v), 3.2 - end * v))
    nu, nv = 10, 8
    for i in range(nu):
        for j in range(nv):
            q = [cloth(i / nu, j / nv), cloth((i + 1) / nu, j / nv), cloth((i + 1) / nu, (j + 1) / nv), cloth(i / nu, (j + 1) / nv)]
            edge = j == nv - 1 or i in (0, nu - 1)
            fold = .93 + .07 * sin(i / nu * 9 + 1.2)
            for s in (-1, 1):
                m.raw([p + Vector((0, s * .006, 0)) for p in q], lin("#fff3dc") * fold if edge else grey(.95 * fold), False if edge else "roof", (0, s, 0))
    for i in range(4):
        hoop(m, (.14 + i * .155, 0, 3.225), .03, .008, GOLD, 'X', 8, 4)
    for s, r in ((-1, 0), (1, pi)):
        paw(m, (.37, s * .045, 2.62), .3, CREAMY, r, .0)
    m.lathe([(.02, 0), (.06, .03), (.065, .08), (.03, .13), (.004, .2)], GOLD, loc=(0, 0, 3.44), seg=12)
    m.finish()

    m = Mesh("stonelantern")
    m.lathe([(.36, 0), (.37, .06), (.33, .1), (.26, .13), (.2, .17)], STONE, seg=16)
    m.lathe([(.15, 0), (.125, .1), (.115, .32), (.13, .5), (.16, .56)], STONE, loc=(0, 0, .16), seg=14)
    hoop(m, (0, 0, .46), .118, .02, STONE_D, 'Z', 16, 5)
    m.lathe([(.15, 0), (.29, .06), (.32, .1), (.32, .14), (.28, .16)], STONE, loc=(0, 0, .71), seg=6, grad=.1)
    m.cyl(.165, .165, .27, (0, 0, .87), GLOW, seg=6, glow=True)
    for q in range(6):
        a = 2 * pi * q / 6
        m.box((.055, .055, .29), (.185 * cos(a), .185 * sin(a), 1.0), STONE_D, rot=(0, 0, a), bevel=.012, seg=1)
        # a roof whose corners turn up
        b = a + pi / 3
        P = lambda ang, r, z: Vector((r * cos(ang), r * sin(ang), z))
        prof = [(.47, 1.2), (.37, 1.225), (.26, 1.29), (.16, 1.38), (.09, 1.44)]
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            u0, u1 = (.05 if r0 > .4 else 0), 0
            mid0, mid1 = (P(a, r0, 0) + P(b, r0, 0)) / 2, (P(a, r1, 0) + P(b, r1, 0)) / 2
            m.raw([P(a, r0, z0 + u0), mid0 + Vector((0, 0, z0)), mid1 + Vector((0, 0, z1)), P(a, r1, z1)], jitter(lin("#8a837b"), .04), False, (cos(a), sin(a), 1))
            m.raw([mid0 + Vector((0, 0, z0)), P(b, r0, z0 + u0), P(b, r1, z1), mid1 + Vector((0, 0, z1))], jitter(lin("#8a837b"), .04), False, (cos(b), sin(b), 1))
        mid = (P(a, .47, 0) + P(b, .47, 0)) / 2
        m.raw([P(a, .47, 1.25), mid + Vector((0, 0, 1.2)), P(0, .0, 1.15)], lin(STONE_D), False, (0, 0, -1)); m.raw([mid + Vector((0, 0, 1.2)), P(b, .47, 1.25), P(0, .0, 1.15)], lin(STONE_D), False, (0, 0, -1))
    m.lathe([(.09, 0), (.1, .03), (.06, .06), (.085, .12), (.05, .18), (.005, .24)], STONE, loc=(0, 0, 1.42), seg=12)
    for x, y, r in ((.24, -.2, .12), (-.27, -.14, .09), (.1, .3, .1)):
        m.ball(r, (x, y, .06), "#7cb342", sub=2, bump=.2, scale=(1.2, 1, .5))
    m.finish()

    m = Mesh("bollard")
    m.lathe([(.2, 0), (.2, .04), (.15, .08), (.125, .2), (.13, .36), (.19, .42), (.215, .47), (.205, .53), (.14, .565), (.02, .575)], IRON, seg=18, grad=.12)
    for k, r in ((0, .155), (1, .162), (2, .157)):
        hoop(m, (0, 0, .2 + k * .058), r, .033, "#ead7a8" if k != 1 else "#dfc890", 'Z', 18, 6)
    m.tube([(.15, -.06, .2), (.24, -.08, .1), (.3, .0, .035), (.24, .14, .03), (.12, .24, .03)], .03, "#ead7a8", seg=6, smooth=3)
    m.finish()


def build_corners():
    m = Mesh("terrace")  # a table under a parasol; the stools at .88 are .47 high
    m.lathe([(.3, 0), (.3, .035), (.24, .06), (.07, .09), (.05, .16)], STONE, seg=20)
    m.cyl(.034, .03, 2.44, (0, 0, .1), "#c98d55", seg=10)
    m.lathe([(.5, 0), (.545, .015), (.55, .035), (.535, .055), (.5, .06)], "#fff6e6", loc=(0, 0, .62), seg=32, grad=.05)
    hoop(m, (0, 0, .655), .545, .013, "#c98d55", 'Z', 32, 5)
    N, sub = 10, 3
    for j in range(N):       # the cloth sags between its ribs
        kind, col = ("roof", grey(.95)) if j % 2 == 0 else (False, lin("#fff8ea"))
        for u in range(sub):
            t0, t1 = u / sub, (u + 1) / sub
            a0, a1 = 2 * pi * (j + t0) / N, 2 * pi * (j + t1) / N
            R = lambda a, t, r, z: Vector((r * (1 - .035 * sin(pi * t) * (r / 1.2)) * cos(a), r * (1 - .035 * sin(pi * t) * (r / 1.2)) * sin(a), z - .035 * sin(pi * t) * (r / 1.2)))
            prof = [(1.24, 1.95), (.95, 2.14), (.62, 2.31), (.3, 2.43), (.0, 2.5)]
            out = Vector((cos((a0 + a1) / 2), sin((a0 + a1) / 2), 1))
            for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
                q = [R(a0, t0, r0, z0), R(a1, t1, r0, z0), R(a1, t1, r1, z1), R(a0, t0, r1, z1)]
                if r1 == 0: q = q[:3]
                m.raw(q, col, kind, out); m.raw([p - Vector((0, 0, .015)) for p in q], col * .78, kind, -out)
            h = lambda t: .1 + .075 * sin(pi * t)
            for s in (-1, 1):
                m.raw([R(a0, t0, 1.24 + s * .005, 1.95), R(a1, t1, 1.24 + s * .005, 1.95), R(a1, t1, 1.235 + s * .005, 1.95 - h(t1)), R(a0, t0, 1.235 + s * .005, 1.95 - h(t0))], col * (.95 if s > 0 else .75), kind, (s * out.x, s * out.y, 0))
        a = 2 * pi * j / N
        m.tube([(.05 * cos(a), .05 * sin(a), 2.42), (1.2 * cos(a), 1.2 * sin(a), 1.94)], .011, "#c98d55", seg=4)
    m.lathe([(.05, 0), (.06, .02), (.03, .06), (.04, .1), (.004, .16)], GOLD, loc=(0, 0, 2.5), seg=12)
    for a in (.4, 2.5, 4.6):
        x, y = .88 * cos(a), .88 * sin(a)
        m.lathe([(.17, 0), (.205, .015), (.21, .05), (.17, .075), (.02, .085)], grey(.95), loc=(x, y, .4), seg=18, glow="roof", grad=.1)
        m.lathe([(.18, 0), (.18, .03)], "#c98d55", loc=(x, y, .37), seg=18)
        for q in (.4, 1.97, 3.54, 5.11):
            m.tube([(x + .13 * cos(q), y + .13 * sin(q), .38), (x + .18 * cos(q), y + .18 * sin(q), 0)], [.022, .017], "#c98d55", seg=6)
        hoop(m, (x, y, .16), .158, .011, "#a8683c", 'Z', 14, 4)
    # tea for two and a cake; a posy in the middle would hide the pole, so it stands beside it
    for x, y, c in ((.27, -.16, "#6bb0ae"), (-.1, .31, "#ff9fae")):
        m.lathe([(.05, 0), (.095, .01), (.1, .018)], "#ffffff", loc=(x, y, .68), seg=16, grad=.03)
        m.lathe([(.035, .015), (.055, .04), (.062, .09), (.055, .092), (.045, .08)], c, loc=(x, y, .68), seg=14)
        m.cyl(.05, .05, .004, (x, y, .762), "#c9803a", seg=12, grad=0); hoop(m, (x + .075, y, .735), .022, .007, c, 'Y', 10, 5)
    m.lathe([(.07, 0), (.115, .012), (.12, .022)], "#ffffff", loc=(-.28, -.1, .68), seg=18, grad=.03)
    m.cyl(.085, .08, .06, (-.28, -.1, .7), "#e6a566", seg=16); m.cyl(.088, .08, .026, (-.28, -.1, .752), "#fff0f2", seg=16); m.ball(.022, (-.28, -.1, .79), "#e5404f", sub=2)
    m.finish(ao=.42)

    m = Mesh("cart")  # flowers on wheels
    stack(m, [(.52, .78, -.36, .36, .06), (.56, .85, -.42, .42, .08), (.8, .88, -.44, .44, .08), (.84, .87, -.43, .43, .07)], "#c98d55", 4, grad=.1)
    for i in range(9):
        for s in (-1, 1):
            m.box((.012, .012, .24), (-.72 + i * .18, s * .436, .68), "#9c6538", bevel=0, grad=0)
    line = [(x, y, .85) for x, y in rrect(1.8, .92, .1, 4)]
    sweep(m, line, [(-.03, -.03), (-.03, .025), (.03, .025), (.03, -.03)], "#a8683c", side=(0, 0, 1), closed=True)
    for x in (-.52, .52):
        for s in (-1, 1):
            t = Mesh("t"); cartwheel(t, 0, 0, 0, .37, .075, "#a8683c", GOLD, 8, 24)
            merge(m, t, T((x, s * .5, .37), (0, 0, pi / 2)))
        m.cyl(.03, .03, .96, (x, .48, .37), DARK, rot=(pi / 2, 0, 0), seg=7)
    for s in (-1, 1):
        m.tube([(.86, s * .3, .7), (1.08, s * .3, .8), (1.2, s * .28, .82)], .024, "#a8683c", seg=7, smooth=2)
    m.tube([(1.2, -.3, .82), (1.2, .3, .82)], .03, "#a8683c", seg=8)
    for x in (-.8, .8):
        for y in (-.37, .37):
            m.lathe([(.038, 0), (.038, .03), (.024, .06), (.024, 1.22), (.04, 1.27)], CREAMY, loc=(x, y, .85), seg=8)
    canopy_arc(m, 1.12, 1.96, 2.1, .2, 8, grey(.95), along='X', thick=.035, drop=.15)
    for i in range(3):      # three tubs on a step, a colour each
        for j in range(2):
            x, y, z = -.55 + i * .55, -.2 + j * .4, .84 + j * .12
            m.lathe([(.14, 0), (.17, .16), (.185, .17), (.185, .2), (.16, .2)], ["#e8dcc4", "#8fb7c9", "#e7b9a5"][(i + j) % 3], loc=(x, y, z), seg=14)
            c = ["#f2637e", "#ffd04f", "#c9a6ff", "#ffffff", "#ff9fbd", "#ffb27a"][i + 3 * j]
            tuft(m, (x, y, z + .16), .25, LEAF, 8)
            for k in range(5):
                a, r = 2 * pi * k / 5 + i, .13 if k else 0
                px, py, pz = x + r * cos(a), y + r * sin(a), z + .36 + (.05 if k == 0 else rnd.uniform(-.03, .03))
                if (i + j) % 2: double(m, (px, py, pz), .092, c, tilt=(-sin(a) * r * 3 + .25, cos(a) * r * 3))
                else: daisy(m, (px, py, pz), .098, c, tilt=(-sin(a) * r * 3 + .25, cos(a) * r * 3), n=7, heart="#ffc93f" if c != "#ffd04f" else "#c9803a")
    m.poly(rrect(.3, .2, .03), .02, "#4a5a52", (0, -.47, .69), grad=0); m.poly(rrect(.34, .24, .04), .012, CREAMY, (0, -.462, .69))
    paw(m, (0, -.482, .69), .07, CREAMY)
    m.finish(ao=.42)

    m = Mesh("crane")  # for lifting crates off the boats
    for i in range(6):
        m.box((.245, 1.5, .1), (-.625 + i * .25, 0, .15), jitter(lin("#b57a48"), .06), bevel=.015, seg=1)
    for y in (-.6, .6):
        m.box((1.5, .16, .1), (0, y, .05), "#7a5236", bevel=.02, seg=1)
    m.lathe([(.34, 0), (.34, .08), (.26, .12)], IRON, loc=(0, 0, .2), seg=18)
    m.lathe([(.17, 0), (.16, .4), (.14, 3.1), (.17, 3.16), (.17, 3.3), (.1, 3.36)], "#a8683c", loc=(0, 0, .28), seg=12, grad=.08)
    for z in (.6, 2.2, 3.35):
        hoop(m, (0, 0, z), .155, .026, IRON, 'Z', 16, 6)
    m.ball(.1, (0, 0, 3.7), GOLD, sub=2)
    m.tube([(0, -.15, 3.38), (0, 1.1, 3.95), (0, 2.38, 4.32)], [.11, .1, .07], "#c98d55", seg=8, smooth=2)
    m.tube([(0, .1, 2.3), (0, .9, 3.2), (0, 1.35, 3.95)], [.07, .06, .06], "#c98d55", seg=8, smooth=3)
    m.tube([(0, -.15, 3.38), (0, -.95, 3.0)], .07, "#c98d55", seg=8)
    m.box((.42, .42, .36), (0, -1.0, 2.82), STONE, bevel=.05, seg=2); hoop(m, (0, -1.0, 2.82), .22, .02, IRON, 'Y', 4, 5)
    # a winch: drum, ratchet, crank
    for s in (-1, 1):
        m.poly([(-.18, 0), (.18, 0), (.1, .5), (-.1, .5)], .04, "#7a5236", (s * .24, -.02, .95), rot=(0, 0, pi / 2))
    m.lathe([(.16, -.2), (.16, -.17), (.1, -.165), (.1, .165), (.16, .17), (.16, .2)], "#ead7a8", loc=(0, -.22, 1.28), rot=(0, pi / 2, 0), seg=16)
    for k in range(6):
        hoop(m, (-.13 + k * .052, -.22, 1.28), .108, .024, "#ead7a8" if k % 2 else "#dcc690", 'X', 14, 5)
    hoop(m, (.32, -.22, 1.28), .2, .022, "#6bb0ae", 'X', 20, 6)
    spokes(m, (.32, -.22, 1.28), .02, .2, 5, .014, "#6bb0ae")
    m.tube([(.32, -.22, 1.48), (.46, -.22, 1.48)], .024, "#c98d55", seg=7)
    m.tube([(0, -.12, 1.36), (0, .06, 3.3), (0, .25, 3.62), (0, 2.3, 4.38), (0, 2.42, 4.3), (0, 2.42, 2.35)], .016, "#ead7a8", seg=5)
    hoop(m, (0, 2.36, 4.3), .09, .03, IRON, 'X', 14, 6)
    m.lathe([(.02, 0), (.06, .04), (.06, .12), (.02, .16)], "#e0604c", loc=(0, 2.42, 2.3), seg=12)
    m.tube([(0, 2.42, 2.3), (0, 2.42, 2.2), (0, 2.5, 2.13), (0, 2.42, 2.08), (0, 2.35, 2.13)], .02, IRON, seg=6, smooth=2)
    c = Mesh("t")
    for i in range(3):
        for s in (-1, 1):
            c.box((.7, .05, .16), (0, s * .32, .1 + i * .18), jitter(lin("#dba66c"), .06), bevel=.012, seg=1); c.box((.05, .64, .16), (s * .33, 0, .1 + i * .18), jitter(lin("#dba66c"), .06), bevel=.012, seg=1)
    for sx in (-1, 1):
        for sy in (-1, 1):
            c.box((.08, .08, .58), (sx * .33, sy * .32, .29), "#a8683c", bevel=.014, seg=1)
            c.tube([(sx * .33, sy * .32, .56), (0, 0, .98)], .013, "#ead7a8", seg=4)
    c.box((.6, .6, .3), (0, 0, .2), "#8f5c36", bevel=0)
    for k in range(9):
        a, r = 2 * pi * k / 8, .2 if k < 8 else 0
        c.ball(.115, (r * cos(a), r * sin(a), .45 + .06 * (k == 8)), ["#f2883c", "#f6a04c"][k % 2], sub=2, scale=(1, 1, .92))
    merge(m, c, T((0, 2.42, 1.12), (0, 0, .3)))
    m.finish(ao=.4, reach=.6)

    m = Mesh("playground")  # a slide and two swings
    for i in range(5):
        m.box((.21, 1.1, .07), (-1.92 + i * .21, .3, 1.35), jitter(lin("#dba66c"), .05), bevel=.014, seg=1)
    for x in (-2.0, -1.0):
        for y in (-.2, .8):
            m.lathe([(.085, 0), (.085, .05), (.06, .1), (.055, 2.3), (.07, 2.36)], "#c98d55", loc=(x, y, 0), seg=10, grad=.07)
    cone(m, 1.02, .82, 2.33, 5, (-1.5, .3), seg=20)
    for a, b in (((-2.0, .8), (-1.0, .8)), ((-2.0, -.2), (-2.0, .8)), ((-1.0, -.2), (-1.0, .8))):
        for z in (1.62, 1.86):
            m.tube([(a[0], a[1], z), (b[0], b[1], z)], .025, "#f2b54a" if z > 1.7 else "#6bb0ae", seg=7)
        for k in range(1, 5):
            t = k / 5
            m.tube([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1.38), (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 1.86)], .014, "#fff6e6", seg=5)
    # the slide: one long bend with raised sides
    way = [(-1.5, -.2, 1.4), (-1.5, -.45, 1.34), (-1.5, -.95, .9), (-1.5, -1.45, .42), (-1.5, -1.85, .2), (-1.5, -2.2, .19)]
    path = _curve(way, 4)
    sweep(m, path, [(-.33, -.12), (-.3, -.14), (-.27, -.02), (-.18, .025), (0, .035), (.18, .025), (.27, -.02), (.3, -.14), (.33, -.12), (.3, .03), (.2, .06), (0, .07), (-.2, .06), (-.3, .03)], "#7cc7d6", grad=.12)
    for s in (-1, 1):
        m.tube([p + Vector((s * .31, 0, .135)) for p in path], .034, "#f2637e", seg=8)
    for s in (-1, 1):
        m.tube([(-1.5 + s * .24, -1.85, .16), (-1.5 + s * .24, -1.85, 0)], .03, "#f2637e", seg=6)
    for k in range(4):
        m.tube([(-1.8, 1.32 - k * .13, .28 + k * .31), (-1.2, 1.32 - k * .13, .28 + k * .31)], .03, "#dba66c", seg=7)
    for s in (-1, 1):
        m.tube([(-1.5 + s * .32, 1.44, 0), (-1.5 + s * .32, .86, 1.38), (-1.5 + s * .32, .78, 1.75)], .035, "#f2637e", seg=7)
    # the swings
    for x in (.2, 2.6):
        for s in (-1, 1):
            m.tube([(x, s * .62, 0), (x, s * .04, 2.2)], [.05, .042], "#f2637e", seg=9); m.ball(.07, (x, s * .62, .02), "#fff3dc", sub=2, scale=(1, 1, .6))
        m.tube([(x, -.36, .95), (x, .36, .95)], .028, "#fff3dc", seg=7); m.ball(.08, (x, 0, 2.22), GOLD, sub=2)
    m.tube([(.08, 0, 2.2), (2.72, 0, 2.2)], .05, "#f2637e", seg=10)
    for x, c in ((.9, "#6bb0ae"), (1.9, GOLD)):
        for s in (-1, 1):
            hoop(m, (x + s * .21, 0, 2.2), .058, .015, "#fff3dc", 'X', 12, 5)
            m.tube([(x + s * .21, 0, 2.14), (x + s * .21, 0, .58)], .014, "#ead7a8", seg=5); m.ball(.026, (x + s * .21, 0, .555), "#fff3dc", sub=1)
        cushion(m, .54, .24, .05, (x, 0, .555), c, .05)
    # a tub of sand toys beside the steps
    m.lathe([(.08, 0), (.12, .2), (.135, .21), (.12, .215)], "#f2b54a", loc=(-.6, 1.0, 0), seg=14); m.tube([(-.72, 1.0, .2), (-.6, 1.0, .33), (-.48, 1.0, .2)], .01, "#fff3dc", seg=5, smooth=3)
    m.ball(.14, (-.45, .65, .14), "#f2637e", sub=3); hoop(m, (-.45, .65, .14), .138, .014, "#fff3dc", 'X', 18, 5)
    m.finish(ao=.42)


def build_founder():
    """The big fountain, with the cat that is said to have founded the town, its hat and its first fish."""
    m = Mesh("bigfountain")
    pale, sand, dim = "#efe4d0", "#ddcfb8", "#c9b99f"
    m.lathe([(3.0, 0), (3.02, .05), (2.96, .1), (2.74, .12), (2.72, .17), (2.5, .19)], pale, seg=48, grad=.05)
    m.lathe([(2.36, .15), (2.42, .19), (2.33, .27), (2.3, .5), (2.38, .58), (2.52, .63), (2.55, .7), (2.5, .77), (2.38, .79), (2.18, .77), (2.12, .7), (2.1, .35)], sand, seg=48, grad=.1)
    for i in range(24):      # panels around the wall: paws and shells
        a = 2 * pi * i / 24
        x, y = 2.315 * cos(a), 2.315 * sin(a)
        if i % 2: paw(m, (x, y, .39), .14, pale, a + pi / 2, .006)
        else: m.tube([(2.33 * cos(a), 2.33 * sin(a), .27), (2.33 * cos(a), 2.33 * sin(a), .53)], .035, pale, seg=6)
    m.cyl(2.13, 2.13, .03, (0, 0, .55), "#7fdbe6", seg=48, grad=0)
    for r in (1.0, 1.75):
        hoop(m, (0, 0, .582), r, .012, "#c9f5f6", 'Z', 40, 4, grad=0)
    # the stem and the bowl it carries, with water up to its lip
    m.lathe([(.72, .3), (.7, .62), (.55, .7), (.4, .8), (.3, 1.0), (.28, 1.2), (.36, 1.27), (.34, 1.32), (.7, 1.42), (1.1, 1.56), (1.27, 1.68), (1.29, 1.74), (1.24, 1.79), (1.15, 1.78), (1.12, 1.66)], pale, seg=36, grad=.12)
    hoop(m, (0, 0, 1.25), .355, .03, GOLD, 'Z', 28, 6)
    m.cyl(1.135, 1.135, .02, (0, 0, 1.73), "#9be4ea", seg=36, grad=0)
    hoop(m, (0, 0, 1.752), .75, .01, "#d8f8f8", 'Z', 30, 4, grad=0)
    for j in range(10):      # thin falls that spread as they drop, and foam where they land
        a = 2 * pi * (j + .5) / 10
        q = lambda r, z: (r * cos(a), r * sin(a), z)
        m.tube([q(1.2, 1.78), q(1.33, 1.79), q(1.44, 1.62), q(1.52, 1.2), q(1.56, .56)], [.03, .034, .036, .043, .06], "#d9f7f8", seg=7, smooth=3, grad=0)
        for k in range(4):
            b = a + (k - 1.5) * .055
            m.ball(.05 if k % 3 else .036, ((1.56 + .05 * (k % 2)) * cos(b), (1.56 + .05 * (k % 2)) * sin(b), .585), "#ffffff", sub=1, scale=(1, 1, .7), grad=0)
    for x, y, r in ((-1.5, -1.05, .2), (-1.78, -.62, .14), (1.62, -.85, .18), (1.05, 1.55, .19), (-.9, 1.6, .16)):    # water lilies
        m.lathe([(r, 0), (r * 1.02, .012), (r * .3, .008)], "#6fb85a", loc=(x, y, .585), seg=14)
        double(m, (x + r * .15, y, .61), r * .55, "#ffc9da" if r > .17 else "#ffffff")
    # the cat
    c, d, hat = "#e9b04a", "#c98f34", "#a8683c"
    m.lathe([(.5, 0), (.52, .04), (.48, .1), (.4, .14), (.38, .3), (.44, .34), (.42, .4)], sand, loc=(0, 0, 1.72), seg=28)
    body = lambda p: Vector((p.x * (1 - .28 * max(0, p.z / .4)), p.y * (1 - .2 * max(0, p.z / .4)), p.z))
    m.ball(.38, (0, .02, 2.42), c, scale=(1, .92, 1.12), sub=3, shape=body, grad=.14)
    m.ball(.27, (0, -.13, 2.36), "#f8dca4", scale=(.86, .82, 1.12), sub=3, grad=.05)
    m.ball(.37, (0, -.05, 3.02), c, scale=(1.14, .96, .92), sub=3, grad=.08)
    for s in (-1, 1):
        m.poly([(-.12, 0), (.12, 0), (s * .055 + .025, .22), (s * .055, .245), (s * .055 - .025, .22)], .1, c, (s * .25, -.02, 3.24), rot=(0, s * .28, 0), bevel=.02, grad=.1)
        m.poly([(-.06, .02), (.06, .02), (s * .045, .15)], .02, "#f8c3a0", (s * .25, -.078, 3.245), rot=(0, s * .28, 0), grad=0)
        m.ball(.045, (s * .15, -.385, 3.03), "#5d3f22", scale=(.85, .4, 1.2), sub=2, grad=0); m.ball(.015, (s * .15 - .014, -.405, 3.055), "#fff6dc", sub=1, grad=0)
        m.ball(.05, (s * .27, -.33, 2.94), "#f2a07a", scale=(1.1, .35, .7), sub=2, grad=0)
        m.ball(.085, (s * .06, -.375, 2.925), "#f8dca4", scale=(1, .6, .75), sub=2, grad=0)
        for k in (0, 1):
            m.tube([(s * .13, -.42, 2.935 - .03 * k), (s * .3, -.44, 2.95 - .06 * k)], .007, "#fff3dc", seg=4, grad=0)
        m.tube([(s * .27, -.02, 2.62), (s * .33, -.2, 2.48), (s * .16, -.37, 2.5)], [.1, .085, .08], c, seg=10, smooth=4)      # arms around the fish
        m.ball(.15, (s * .2, -.24, 2.14), c, scale=(.95, 1.45, .68), sub=3)
        for k in (-1, 0, 1):
            m.ball(.032, (s * .2 + k * .06, -.44, 2.15), "#f8dca4", sub=1)
    m.ball(.032, (0, -.425, 2.965), "#d9705c", scale=(1.3, .7, .8), sub=2, grad=0)
    m.tube([(.12, .3, 2.2), (.38, .42, 2.15), (.6, .3, 2.32), (.58, .2, 2.62), (.46, .24, 2.8)], [.09, .09, .085, .075, .05], c, seg=10, smooth=5)
    for z in (2.42, 2.62):
        m.ball(.082, (.605 if z < 2.5 else .57, .25 if z < 2.5 else .2, z), d, scale=(1.08, 1.08, .35), sub=2)
    m.ball(.12, (0, -.46, 2.52), "#8fd0dc", scale=(1.75, .62, .85), sub=3, grad=.12)      # the fish; it still smiles
    m.poly([(0, 0), (.17, .13), (.12, 0), (.17, -.13)], .035, "#6bb4c4", (.18, -.46, 2.52), bevel=.008); m.poly([(-.08, 0), (.07, 0), (.03, .09)], .03, "#6bb4c4", (0, -.46, 2.6), bevel=.008)
    m.ball(.017, (-.13, -.527, 2.545), "#35261f", sub=1, grad=0)
    m.lathe([(.4, 0), (.43, .015), (.43, .04), (.38, .055), (.27, .06), (.255, .1), (.245, .24), (.2, .29), (.02, .3)], hat, loc=(0, .01, 3.29), rot=(.05, .06, 0), seg=26, grad=.12)
    hoop(m, (0, .01, 3.385), .257, .02, "#d9574a", 'Z', 24, 6, wide=1.7); daisy(m, (-.17, -.21, 3.43), .075, "#ffffff", tilt=(1.1, -.5))
    m.finish(ao=.42, reach=.6)


def build_railway():
    m = Mesh("station")  # 7 by 2.2, open to the front
    for i in range(14):
        m.box((.485, 2.14, .12), (-3.25 + i * .5, .03, .1), jitter(lin("#e6cba0"), .05), bevel=.014, seg=1, grad=.04)
    m.box((7.04, 2.1, .1), (0, .02, .05), "#a8866a", bevel=0)
    m.box((7.1, .2, .18), (0, -1.08, .09), "#fff6e6", bevel=.03, seg=2)
    for i in range(14):      # the yellow studs one stays behind
        m.ball(.05, (-3.25 + i * .5, -.88, .165), "#f2c14a", scale=(1, 1, .35), sub=1)
    for x in (-2.7, 0, 2.7):
        m.lathe([(.14, 0), (.14, .06), (.1, .1), (.085, .3), (.095, .34), (.055, .4), (.048, 2.2), (.08, 2.27), (.08, 2.34)], GREEN, loc=(x, .75, .14), seg=12, grad=.08)
        for z in (.46, 2.36):
            hoop(m, (x, .75, z), .068, .016, GOLD, 'Z', 12, 5)
        for s in (-1, 1):   # brackets that curl
            m.tube([(x, .75 - s * .04, 1.86), (x, .75 - s * .2, 2.18), (x, .75 - s * (.62 if s > 0 else .3), 2.4)], .026, GREEN, seg=7, smooth=4)
        m.tube([(x, .68, 1.98), (x, .52, 1.96), (x, .46, 2.06), (x, .54, 2.12)], .016, GREEN, seg=5, smooth=3)
    m.tube([(-3.3, .75, 2.47), (3.3, .75, 2.47)], .045, GREEN, seg=8); m.tube([(-3.3, -.6, 2.47), (3.3, -.6, 2.47)], .035, GREEN, seg=8)
    N, L = 18, 6.72
    A = [(-.92, 2.36), (-.72, 2.46), (-.35, 2.585), (.1, 2.67), (.55, 2.69), (.95, 2.64), (1.22, 2.55)]
    for i in range(N):       # a bowed, striped roof
        kind, col = ("roof", grey(.95)) if i % 2 == 0 else (False, lin("#fff8ea"))
        x0, x1 = -L / 2 + L * i / N, -L / 2 + L * (i + 1) / N
        for (y0, z0), (y1, z1) in zip(A, A[1:]):
            m.raw([(x0, y0, z0 + .05), (x1, y0, z0 + .05), (x1, y1, z1 + .05), (x0, y1, z1 + .05)], col, kind, (0, 0, 1))
            m.raw([(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1)], col * .8, kind, (0, 0, -1))
    for s, k in ((-1, 0), (1, N - 1)):
        for (y0, z0), (y1, z1) in zip(A, A[1:]):
            m.raw([(s * L / 2, y0, z0), (s * L / 2, y1, z1), (s * L / 2, y1, z1 + .05), (s * L / 2, y0, z0 + .05)], lin(CREAMY), False, (s, 0, 0))
    scallops(m, (-L / 2, -.925, 2.41), (L / 2, -.925, 2.41), N, .22, grey(.95))
    scallops(m, (-L / 2, 1.225, 2.6), (L / 2, 1.225, 2.6), N, .18, grey(.95), face=(0, 1, 0))
    # a bench with curled iron ends
    for k in range(4):
        m.box((1.62, .09, .035), (-1.35, .47 + k * .1, .6), "#dba66c", bevel=.012, seg=1)
    for k in range(3):
        m.box((1.62, .03, .085), (-1.35, .855 + k * .02, .74 + k * .115), "#dba66c", bevel=.012, seg=1)
    for x in (-2.06, -.64):
        m.tube([(x, .42, .16), (x, .47, .4), (x, .44, .58), (x, .36, .78), (x, .44, .84), (x, .8, .82)], .022, IRON, seg=6, smooth=3)
        m.tube([(x, .92, .16), (x, .8, .56), (x, .9, 1.05)], .022, IRON, seg=6, smooth=3)
    # the clock has two faces
    m.tube([(0, .7, 2.3), (0, .3, 2.28), (0, .12, 2.36)], .022, GREEN, seg=6, smooth=3)
    m.lathe([(.27, -.075), (.31, -.06), (.31, .06), (.27, .075)], GREEN, loc=(0, .05, 2.04), rot=(pi / 2, 0, 0), seg=26); m.lathe([(.05, 0), (.03, .05)], GOLD, loc=(0, .05, 2.33), seg=10)
    for s in (-1, 1):
        m.cyl(.262, .262, .01, (0, .05 + s * .08, 2.04), "#fffaf0", rot=(pi / 2 * -s, 0, 0), seg=26, glow=True)
        hoop(m, (0, .05 + s * .083, 2.04), .272, .017, GOLD, 'Y', 26, 5)
        for k in range(12):
            a = 2 * pi * k / 12
            m.ball(.014 if k % 3 else .022, (.215 * sin(a), .05 + s * .092, 2.04 + .215 * cos(a)), DARK, sub=1, scale=(1, .3, 1), grad=0)
        m.tube([(0, .05 + s * .097, 2.04), (s * -.12, .05 + s * .097, 2.09)], .013, DARK, seg=4, grad=0); m.tube([(0, .05 + s * .1, 2.04), (0, .05 + s * .1, 2.22)], .01, DARK, seg=4, grad=0)
        m.ball(.02, (0, .05 + s * .1, 2.04), GOLD, sub=1)
    # luggage that waits for its owner
    def case(x, y, w, d, h, c, z=.16, r=0):
        t = Mesh("t")
        t.box((w, d, h), (0, 0, h / 2), c, bevel=.045, seg=3)
        for sx in (-1, 1):
            t.box((.045, d + .012, h + .012), (sx * w * .28, 0, h / 2), DARK, bevel=.02, seg=1)
            t.box((.05, .02, .05), (sx * w * .28, -d / 2 - .01, h * .62), GOLD, bevel=.008, seg=1)
            for sy in (-1, 1):
                t.ball(.034, (sx * (w / 2 - .025), sy * (d / 2 - .025), h - .025), GOLD, sub=1); t.ball(.034, (sx * (w / 2 - .025), sy * (d / 2 - .025), .025), GOLD, sub=1)
        t.tube([(-.07, 0, h), (-.06, 0, h + .05), (.06, 0, h + .05), (.07, 0, h)], .014, DARK, seg=6, smooth=2)
        t.poly(rrect(.12, .08, .02), .01, CREAMY, (w * .05, -d / 2 - .006, h * .4))
        merge(m, t, T((x, y, z), (0, 0, r)))
    case(1.25, .62, .52, .3, .38, "#c98052", r=.12); case(1.72, .72, .44, .26, .5, "#7fb0c4", r=-.1); case(1.24, .62, .36, .22, .22, "#e9a0ae", z=.55, r=.3)
    # flowers at both ends
    for x in (-3.1, 3.1):
        m.lathe([(.2, 0), (.27, .3), (.3, .31), (.3, .36), (.26, .36)], "#d98a5c", loc=(x, .72, .15), seg=18)
        m.cyl(.25, .25, .02, (x, .72, .48), "#7a5236", seg=14)
        for k in range(8):
            a, r = 2 * pi * k / 7, .17 if k < 7 else 0
            tuft(m, (x + r * cos(a), .72 + r * sin(a), .48), .2, [LEAF, LEAF_L][k % 2], 5)
            daisy(m, (x + r * 1.1 * cos(a), .72 + r * 1.1 * sin(a), .7 + .05 * (k == 7) + .03 * (k % 2)), .095, ["#ffffff", "#ff9fbd", "#ffd04f"][k % 3], tilt=(-sin(a) * r * 2.6 + .2, cos(a) * r * 2.6), heart="#ffc93f" if k % 3 < 2 else "#c9803a")
    m.finish(ao=.4, reach=.6)

    m = Mesh("crossing")
    m.lathe([(.15, 0), (.15, .05), (.1, .09), (.055, .14), (.048, 1.98), (.02, 2.0)], CREAMY, seg=12, grad=.05)
    for z in (.42, .9):
        m.lathe([(.058, 0), (.058, .24)], "#e0604c", loc=(0, 0, z), seg=12)
    m.ball(.06, (0, 0, 2.03), GOLD, sub=2)
    for i, r in enumerate((.72, -.72)):
        m.poly(rrect(1.0, .18, .07, 4), .035, CREAMY, (0, -.075 - i * .036, 1.72), rot=(0, r, 0), bevel=.008)
        for s in (-1, 1):
            m.poly(rrect(.26, .115, .04, 4), .012, "#e0604c", (s * .31 * cos(r), -.098 - i * .036, 1.72 - s * .31 * sin(r)), rot=(0, r, 0), grad=.03)
    m.ball(.035, (0, -.14, 1.72), GOLD, sub=2)
    m.box((.62, .07, .24), (0, -.06, 1.3), IRON, bevel=.05, seg=2)
    for s in (-1, 1):
        m.lathe([(.07, 0), (.1, .02), (.102, .06)], "#2c3638", loc=(s * .17, -.09, 1.3), rot=(pi / 2, 0, 0), seg=16)
        m.ball(.078, (s * .17, -.135, 1.3), "#ff7d58", scale=(1, .4, 1), sub=2, glow=True)
        m.tube([(s * .17 - .1, -.09, 1.33), (s * .17 - .07, -.16, 1.4), (s * .17, -.18, 1.42), (s * .17 + .07, -.16, 1.4), (s * .17 + .1, -.09, 1.33)], .013, "#2c3638", seg=5, smooth=2)
    m.lathe([(.075, 0), (.07, .02), (.045, .06), (.035, .09), (.01, .1)], GOLD, loc=(0, -.07, 1.02), seg=14)
    m.finish()


def build_beds():
    m = Mesh("hedge")  # 2 long, along X; clipped, with leaves that stick out and small roses
    noise_, N, S = HELP["noise"].noise, 12, 14
    dark, light = lin("#3f8443"), lin("#8fc956")
    def skin(u, v):      # u along it, v around the outline from the left foot over the top to the right foot
        x = -1.0 + 2.0 * u
        end = min(1, (min(u, 1 - u) * N + .18) ** .5)
        a = pi * (1.12 - 1.24 * v)
        k = lambda t: math.copysign(abs(t) ** .55, t)
        p = Vector((x, -.31 * k(cos(a)) * -1 * (.72 + .28 * end), .36 + .345 * k(sin(a)) * (.86 + .14 * end)))
        d = noise_(Vector((p.x * 3.1, p.y * 3.1, p.z * 3.1 + 7)))
        return p + Vector((0, p.y, p.z - .36)).normalized() * d * .075
    P = [[skin(i / N, j / S) for j in range(S + 1)] for i in range(N + 1)]
    bm = bmesh.new()
    V = [[bm.verts.new((p.x, p.y, max(0, p.z))) for p in row] for row in P]
    for i in range(N):
        for j in range(S):
            bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
    bm.faces.new(V[0]); bm.faces.new(V[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    m.add(bm, Matrix(), dark, color2=light, grad=.02)
    for i in range(110):
        u, v = rnd.uniform(.02, .98), rnd.uniform(.1, .9)
        p = skin(u, v)
        d = Vector((rnd.uniform(-.5, .5), p.y * 2.4, max(-.1, p.z - .4) * 2.4)).normalized()
        s, q = rnd.uniform(.055, .09), Vector((0, 0, 1)).rotation_difference(d).to_matrix()
        c = jitter(lin("#5fa548").lerp(lin("#b9e06a"), max(0, min(1, (p.z - .2) / .55))), .12)
        w = [p + q @ (Matrix.Rotation(i * 2.4, 3, 'Z') @ Vector(o)) for o in ((0, -s * .6, -.01), (s * .5, s * .2, s * .28), (0, s * 1.1, s * .5), (-s * .5, s * .2, s * .28), (0, s * .2, s * .1))]
        for tri in ((0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)):
            m.raw([w[k] for k in tri], c, False, d)
    for i in range(9):
        x = -.85 + i * .21 + rnd.uniform(-.05, .05)
        a = rnd.uniform(.35, .75)
        p = skin((x + 1) / 2, 1 - a if i % 3 == 0 else a * .72)
        d = Vector((0, p.y, p.z - .3)).normalized()
        daisy(m, p + d * .03, .062, ["#ffffff", "#ff9fbd", "#ffc3d3"][i % 3], n=5, tilt=(math.atan2(-d.y, d.z), 0))
    m.finish(ao=.45, reach=.3)

    m = Mesh("flowerbed")  # 2.2 by 1, a wooden box full of flowers; the petals take a colour
    for s in (-1, 1):
        for k in range(2):
            m.box((2.16, .07, .155), (0, s * .47, .09 + k * .165), jitter(lin("#d09a60"), .05), bevel=.016, seg=1); m.box((.07, .92, .155), (s * 1.06, 0, .09 + k * .165), jitter(lin("#d09a60"), .05), bevel=.016, seg=1)
        for t in (-1, 1):
            m.box((.11, .11, .4), (s * 1.06, t * .47, .2), "#a8683c", bevel=.02, seg=1); m.ball(.055, (s * 1.06, t * .47, .43), CREAMY, sub=1)
    stack(m, [(.05, 1.02, -.43, .43, .02), (.27, 1.02, -.43, .43, .02), (.33, .9, -.33, .33, .06)], "#7a5236", 1)
    spots = []
    for i in range(500):
        p = (rnd.uniform(-.93, .93), rnd.uniform(-.35, .35))
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > .185 ** 2 for q in spots): spots.append(p)
    for i, (x, y) in enumerate(spots):
        z = .47 + (y + .35) * .16 + rnd.uniform(-.02, .04)
        tuft(m, (x, y, .3), .23, [LEAF, "#6fb04a", LEAF_L][i % 3], 5, lean=.7)
        daisy(m, (x, y, z), rnd.uniform(.1, .13), grey(1.0 if i % 2 else .86), n=6, tilt=(.3 + y * .4, x * .22), glow="roof")
    m.finish(ao=.42, reach=.3)


def build_things():
    build_lamps(); build_corners(); build_founder(); build_railway(); build_beds()
