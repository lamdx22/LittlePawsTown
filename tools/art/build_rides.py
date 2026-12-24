# What drives, floats and flies: the bicycle, the bakery van, the little train, sails, the balloon and the ducks.
# build_city.py runs this file inside its own names and calls build_rides(); all of it ends up in city.glb.
#
# Wheels are models of their own, with their axle in the origin: src/core/rides.ts hangs them on and lets them roll,
# so the places of the axles here and there have to agree.

DARK, CREAMY, STEEL = "#5d4634", "#fff3dc", "#dfe7e6"


def build_bike():
    # ── the wheels: a chocolate tyre with a cream wall, a rim, sixteen real spokes and a hub
    m = Mesh("bikewheel")
    tyre(m, 0, 0, 0, .335, .066, STEEL, n=32)
    spokes(m, (0, 0, 0), .026, .262, 16, .0052, "#f3f1ea", spread=.026, twist=.5)
    m.lathe([(.012, -.05), (.03, -.046), (.03, -.03), (.017, -.024), (.017, .024), (.03, .03), (.03, .046), (.012, .05)], GOLD, seg=12, rot=(0, pi / 2, 0), grad=.05)
    m.finish(ground=False, ao=.25)

    # ── what the feet turn
    m = Mesh("bikecrank")
    hoop(m, (.056, 0, 0), .082, .009, GOLD, n=20, seg=6)
    for i in range(5):
        a = 2 * pi * i / 5
        m.tube([(.056, .02 * cos(a), .02 * sin(a)), (.056, .08 * cos(a), .08 * sin(a))], .009, GOLD, seg=5, grad=0)
    m.cyl(.022, .022, .2, (-.1, 0, 0), STEEL, rot=(0, pi / 2, 0), seg=10)
    for s in (-1, 1):
        m.tube([(s * .075, 0, 0), (s * .108, 0, s * .012), (s * .114, 0, s * .06), (s * .114, 0, s * .125)], [.016, .015, .012, .014], STEEL, seg=7)
        cushion(m, .1, .075, .032, (s * .172, 0, s * .125 - .016), DARK, .015)
        for y in (-.04, .04):
            m.bx((.08, .012, .014), (s * .172, y, s * .125), "#ffb35c")
    m.finish(ground=False, ao=.2)

    m = Mesh("bikestand")  # down only while it is parked
    m.tube([(-.03, .1, .27), (-.075, .13, .2), (-.2, .2, .035)], .013, STEEL, seg=6, smooth=3)
    m.ball(.022, (-.205, .203, .03), DARK, sub=1)
    m.finish(ground=False, ao=.1)

    m = Mesh("bike")  # the saddle is .72 high, at y .27; axles at y -.52 and .5, .335 high; pedals turn around (y .05, z .3)
    P = dict(glow="roof", grad=.1)
    back, front, bb = Vector((0, .5, .335)), Vector((0, -.52, .335)), Vector((0, .05, .3))
    # a swan of a frame: two tubes that dip low enough to step over
    m.tube([(0, -.352, .735), (0, -.27, .6), (0, -.13, .47), (0, .02, .43), (0, .152, .5)], .023, grey(.95), seg=10, smooth=5, **P)
    m.tube([(0, -.366, .66), (0, -.3, .5), (0, -.17, .35), (0, -.05, .295), bb], .028, grey(.95), seg=10, smooth=5, **P)
    m.tube([bb, (0, .205, .6)], .025, grey(.95), seg=10, **P)
    m.tube([(0, -.334, .83), (0, -.376, .62)], .033, grey(.95), seg=12, **P)
    for z, y in ((.832, -.334), (.62, -.376)):
        hoop(m, (0, y, z), .031, .009, GOLD, 'Z', 14, 6)
    m.cyl(.042, .042, .1, (-.05, bb.y, bb.z), grey(.95), rot=(0, pi / 2, 0), seg=14, glow="roof")
    for s in (-1, 1):
        m.tube([(s * .03, bb.y + .03, bb.z), (s * .05, .24, .315), (s * .058, .5, .335)], .014, grey(.95), seg=7, smooth=3, **P)
        m.tube([(s * .018, .19, .56), (s * .05, .3, .5), (s * .058, .5, .335)], .012, grey(.95), seg=7, smooth=3, **P)
        # the fork leans forward and curls at its feet
        m.tube([(0, -.378, .625), (s * .05, -.395, .6), (s * .056, -.44, .47), (s * .058, -.475, .375), (s * .058, -.52, .335)], [.022, .02, .017, .014, .014], grey(.95), seg=8, smooth=4, **P)
        for y in (.5, -.52):
            m.ball(.024, (s * .066, y, .335), GOLD, sub=2, scale=(.8, 1, 1))
    # mudguards, cream, with a stay each
    def guard(c, a0, a1, n=14, R=.385):
        path = [c + Vector((0, R * cos(a0 + (a1 - a0) * i / n), R * sin(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
        sec = [(-.052, -.022), (-.05, -.002), (-.028, .013), (0, .018), (.028, .013), (.05, -.002), (.052, -.022), (.04, -.012), (0, .006), (-.04, -.012)]
        sweep(m, path, [(x, -z) for x, z in sec], CREAMY, grad=.08)
        return path
    g1 = guard(back, -.32, 2.35)
    g2 = guard(front, .72, 2.95)
    for c, q in ((back, g1[1]), (front, g2[-3])):
        for s in (-1, 1):
            m.tube([c + Vector((s * .062, 0, 0)), q + Vector((s * .045, 0, 0))], .006, STEEL, seg=5)
    m.ball(.028, g1[0] + Vector((0, .012, .03)), "#ff6a4d", scale=(1, .5, 1.1), sub=2)
    # the chain case, with a paw on it
    case = [(.045, -.095), (.42, -.045), (.505, -.035), (.545, 0), (.505, .04), (.42, .05), (.12, .115), (0, .125), (-.08, .09), (-.112, 0), (-.08, -.085), (0, -.11)]
    m.poly([(y, z) for y, z in case], .03, grey(.86), (.078, bb.y, bb.z + .012), rot=(0, 0, pi / 2), bevel=.008, glow="roof")
    paw(m, (.096, bb.y + .16, bb.z + .02), .05, CREAMY, pi / 2, .002)
    # saddle: wide behind, narrow in front, on two coil springs
    def seat(p):
        t = (p.y + .13) / .27
        return Vector((p.x * (.3 + .7 * max(0, min(1, t)) ** .8), p.y, p.z + .018 * abs(t - .45)))
    m.ball(.135, (0, .265, .705), "#a8683c", scale=(1, 1.05, .34), sub=3, shape=seat, grad=.14)
    m.ball(.125, (0, .268, .684), DARK, scale=(1, 1.05, .2), sub=2, shape=seat)
    for x, y in ((-.06, .33), (.06, .33)):
        for k in range(4):
            hoop(m, (x, y, .612 + k * .017), .02, .0055, STEEL, 'Z', 9, 4)
    m.tube([(0, .205, .58), (0, .222, .655), (0, .2, .69)], .015, STEEL, seg=8, smooth=2)
    m.tube([(-.06, .33, .605), (0, .222, .625), (.06, .33, .605)], .009, STEEL, seg=6, smooth=3)
    # handlebar: it sweeps back to two leather grips
    m.tube([(0, -.334, .82), (0, -.325, .905)], .017, STEEL, seg=8)
    bar = [(-.245, -.17, .915), (-.235, -.25, .94), (-.165, -.345, .945), (-.06, -.345, .912), (0, -.328, .905), (.06, -.345, .912), (.165, -.345, .945), (.235, -.25, .94), (.245, -.17, .915)]
    m.tube(bar, .0145, STEEL, seg=8, smooth=4)
    for s in (-1, 1):
        m.tube([(s * .247, -.145, .907), (s * .247, -.17, .915), (s * .2425, -.215, .931), (s * .235, -.255, .941)], [.019, .023, .021, .024], "#a8683c", seg=9, smooth=2)
        m.tube([(s * .205, -.312, .938), (s * .235, -.29, .915), (s * .262, -.21, .9)], .007, STEEL, seg=5, smooth=3)
    m.lathe([(.034, 0), (.036, .008), (.03, .026), (.014, .036), (.002, .038)], GOLD, loc=(-.12, -.335, .945), seg=14, grad=.12)
    m.ball(.008, (-.12, -.335, .985), GOLD, sub=1)
    # the lamp sits on the front mudguard
    m.lathe([(.012, 0), (.034, .012), (.044, .04), (.047, .058)], GOLD, loc=(0, -.625, .725), rot=(pi / 2, 0, 0), seg=14, grad=.1)
    m.ball(.041, (0, -.683, .725), "#fff0b8", scale=(1, .4, 1), sub=2, glow=True)
    m.tube([(0, -.625, .725), (0, -.62, .695)], .01, GOLD, seg=6)
    # the basket: willow, a chequered cloth, a loaf and flowers from the garden
    basket(m, .36, .25, .2, (0, -.535, .765), rows=5)
    for s in (-1, 1):
        m.tube([(s * .11, -.41, .9), (s * .11, -.375, .94)], .012, "#a8683c", seg=6)
        m.tube([(s * .1, -.45, .77), (s * .06, -.41, .66)], .008, STEEL, seg=5)
    m.ball(.16, (0, -.535, .94), "#f7e6cf", scale=(1.0, .72, .32), sub=2, grad=.05)
    m.tube([(.15, -.50, .93), (.07, -.545, 1.03), (.02, -.56, 1.1)], [.034, .043, .026], "#d9914a", seg=9, smooth=3)
    for t in (.3, .5, .7):
        m.ball(.03, (.15 - .13 * t, -.5 - .062 * t - .035, .935 + .165 * t), "#f6cf94", scale=(1, .5, .28), rot=(.3, .7, .3), sub=1, grad=0)
    for x, y, c, r in ((-.11, -.56, "#ff9fbd", .062), (-.03, -.6, "#ffffff", .056), (-.075, -.47, "#ffd04f", .055), (-.01, -.5, "#c9a6ff", .056), (-.15, -.49, "#ffffff", .048), (.08, -.6, "#ff9fbd", .046)):
        z = 1.02 + .02 * sin(x * 60)
        m.tube([(x * .8, y * .2 - .43, .9), (x, y, z)], .007, LEAF, seg=4)
        daisy(m, (x, y, z), r, c, tilt=(.35 if y < -.53 else -.05, x * 1.8), n=8)
    for x, y in ((-.09, -.52), (.02, -.6), (-.16, -.56), (.1, -.52), (-.03, -.46)):
        tuft(m, (x, y, .95), .075, LEAF_L if x > 0 else LEAF, 5)
    # a carrier with three slats
    for s in (-1, 1):
        m.tube([(s * .07, .3, .72), (s * .075, .46, .765), (s * .075, .74, .765)], .009, STEEL, seg=6, smooth=2)
        m.tube([(s * .062, .5, .335), (s * .075, .62, .765)], .008, STEEL, seg=5)
    m.tube([(-.075, .74, .765), (0, .765, .765), (.075, .74, .765)], .009, STEEL, seg=6, smooth=3)
    for i in range(3):
        cushion(m, .036, .3, .016, ((i - 1) * .05, .6, .77), "#c98d55", .008)
    m.finish(ao=.4, reach=.2)


def build_van():
    m = Mesh("vanaxle")
    for s in (-1, 1):
        x = s * .665
        hoop(m, (x, 0, 0), .225, .078, "#6b5148", n=26, seg=10, wide=1.15)
        hoop(m, (x + s * .055, 0, 0), .172, .03, CREAMY, n=24, seg=6, wide=1.1)
        m.lathe([(.16, -.03), (.16, .02), (.12, .045), (.05, .05), (.045, .075), (.02, .085)], CREAMY, loc=(x, 0, 0), rot=(0, s * pi / 2, 0), seg=20, grad=.06)
        for i in range(5):
            a = 2 * pi * i / 5
            m.ball(.02, (x + s * .05, .085 * cos(a), .085 * sin(a)), GOLD, sub=1, scale=(.7, 1, 1))
        m.ball(.034, (x + s * .08, 0, 0), GOLD, sub=2, scale=(.7, 1, 1))
    m.cyl(.03, .03, 1.1, (-.55, 0, 0), DARK, rot=(0, pi / 2, 0), seg=7)
    m.finish(ground=False, ao=.3)

    m = Mesh("van")  # 2.7 long; axles at y -.82 and .82, .3 high
    W, R = dict(glow="wall", grad=.07), dict(glow="roof", grad=.08)
    # below the belt it is painted, above it is cream; everything has round corners
    stack(m, [(.2, .6, -1.22, 1.24, .2), (.26, .655, -1.31, 1.31, .24), (.4, .685, -1.36, 1.35, .27), (.7, .69, -1.36, 1.35, .28), (.88, .672, -1.31, 1.34, .28)], grey(.95), 6, **R)
    stack(m, [(.88, .66, -1.28, 1.33, .28), (1.02, .655, -1.2, 1.33, .28), (1.4, .63, -1.0, 1.31, .27), (1.56, .605, -.92, 1.28, .27), (1.66, .56, -.86, 1.23, .27), (1.72, .47, -.76, 1.14, .24), (1.745, .3, -.58, .96, .18)], grey(.97), 6, **W)
    belt = [(x, y - .0 + (1.33 - 1.285) / 2, .885) for x, y in rrect(1.345, 2.63, .29, 7)]
    sweep(m, belt, [(-.028, -.012), (-.028, .012), (0, .022), (.028, .012), (.028, -.012)], GOLD, side=(0, 0, 1), closed=True)
    # a bonnet with a snub nose, and a smile of a grille
    stack(m, [(.5, .4, -1.44, -1.0, .16), (.62, .43, -1.475, -1.0, .18), (.8, .42, -1.45, -1.0, .18), (.9, .36, -1.36, -1.0, .15)], grey(.95), 6, **R)
    m.tube([(-.24, -1.462, .72), (-.13, -1.485, .655), (0, -1.492, .635), (.13, -1.485, .655), (.24, -1.462, .72)], .017, CREAMY, seg=7, smooth=3)
    m.ball(.05, (0, -1.47, .79), GOLD, scale=(1.35, .4, .8), sub=2)
    for s in (-1, 1):
        m.ball(.05, (s * .33, -1.43, .625), "#ffb3b8", scale=(1.2, .3, .7), sub=2, grad=0)
        # headlamps like two eyes
        m.lathe([(.09, 0), (.128, .02), (.13, .05), (.112, .06)], GOLD, loc=(s * .43, -1.32, .8), rot=(pi / 2, 0, 0), seg=20)
        m.ball(.106, (s * .43, -1.375, .8), "#fff2c4", scale=(1, .35, 1), sub=3, glow=True)
        m.ball(.042, (s * .56, -1.26, .585), "#ff9a5c", scale=(1, .6, 1), sub=2)
        # tail lamps
        m.ball(.052, (s * .52, 1.33, .72), "#ef5a48", scale=(1, .4, 1.3), sub=2)
        # mudguards over the wheels
        for y in (-.82, .82):
            path = [(s * .725, y + .355 * cos(a), .3 + .355 * sin(a)) for a in [pi * (-.02 + 1.04 * i / 14) for i in range(15)]]
            sweep(m, path, [(-.06, -.03), (-.06, .02), (-.025, .046), (.03, .042), (.058, .01), (.058, -.03)], grey(.86), side=(1, 0, 0), **R)
            m.poly([(.33 * cos(pi * i / 14), .33 * sin(pi * i / 14)) for i in range(15)], .03, "#4a3c36", (s * .682, y, .285), rot=(0, 0, pi / 2), grad=0)
        # the door: a groove, a handle, a window that rolls down
        q = s * .672
        m.tube([(q, -.98, .92), (q * 1.028, -.97, .5), (q * 1.028, -.52, .32), (q * 1.028, -.4, .5), (q, -.4, .9), (s * .628, -.4, 1.5)], .007, "#8f7a66", seg=4, smooth=3, grad=0)
        cushion(m, .03, .11, .028, (s * .705, -.5, .8), GOLD, .01)
        tip = .055
        for k, (w, h, d, c) in enumerate(((.53, .44, .03, GOLD), (.47, .38, .045, "#bfe8f0"))):
            pts = rrect(w, h, .1, 5)
            m.poly([(y - (.16 * (z + .2) / .4 if y * 1 < 0 else 0) * -1, z) for y, z in pts], d, c, (s * .648, -.7, 1.21), rot=(0, -s * tip * 0, pi / 2), grad=.05)
        # mirrors on stalks
        m.tube([(s * .64, -1.0, 1.02), (s * .76, -1.06, 1.08)], .012, STEEL, seg=5)
        m.ball(.06, (s * .79, -1.07, 1.13), GOLD, scale=(.8, .45, 1.15), sub=2)
    # windscreen in a gold frame, two wipers
    for w, h, d, c in ((1.02, .46, .03, GOLD), (.95, .39, .05, "#c6edf4")):
        m.poly([(x * (1 - .1 * z), z) for x, z in rrect(w, h, .12, 5)], d, c, (0, -1.105, 1.225), rot=(-.48, 0, 0), grad=.06)
    for x in (-.3, .06):
        m.tube([(x, -1.248, 1.0), (x + .27, -1.205, 1.09)], .009, DARK, seg=4, grad=0)
    # bumpers and a number plate
    for y, k in ((-1.0, 1), (1.02, -1)):
        line = [(-.66, y - k * .12, .34), (-.6, y - k * .36, .34), (-.4, y - k * .46, .34), (0, y - k * .48, .34), (.4, y - k * .46, .34), (.6, y - k * .36, .34), (.66, y - k * .12, .34)]
        m.tube(line, .042, CREAMY, seg=8, smooth=3)
    m.poly(rrect(.34, .12, .03), .03, "#ffffff", (0, -1.5, .47)); paw(m, (0, -1.517, .47), .038, DARK)
    # the bakery's hatch: a counter and an awning on each side
    for s in (-1, 1):
        m.poly(rrect(.98, .5, .06), .03, GOLD, (s * .646, .48, 1.2), rot=(0, 0, pi / 2))
        m.poly(rrect(.9, .42, .04), .045, "#6a4630", (s * .646, .48, 1.2), rot=(0, 0, pi / 2), grad=0)
        for k, c in enumerate(("#e0a050", "#f0c27c", "#d98c46")):
            m.ball(.09, (s * .665, .2 + k * .28, 1.07), c, scale=(.45, 1.15, .7), sub=2)
        cushion(m, .16, 1.02, .04, (s * .72, .48, .96), "#c98d55", .02)
        n = 8
        for i in range(n):
            y0, y1 = -.04 + 1.04 * i / n, -.04 + 1.04 * (i + 1) / n
            kind, col = ("roof", grey(.92)) if i % 2 == 0 else (False, lin("#fff8ea"))
            A = [(s * .63, 1.52), (s * .8, 1.49), (s * .93, 1.4)]
            for (x0, z0), (x1, z1) in zip(A, A[1:]):
                m.raw([(x0, y0, z0), (x1, y0, z1), (x1, y1, z1), (x0, y1, z0)], col, kind, (s * .4, 0, 1))
                m.raw([(x0, y0, z0 - .015), (x1, y0, z1 - .015), (x1, y1, z1 - .015), (x0, y1, z0 - .015)], col * .75, kind, (-s * .4, 0, -1))
            r = (y1 - y0) / 2
            hem = [(y0, 1.4)] + [(y0 + r - r * cos(pi * k / 6), 1.36 - .055 * sin(pi * k / 6)) for k in range(7)] + [(y1, 1.4)]
            for o in (-1, 1):
                m.raw([(s * (.93 + o * .006), y, z) for y, z in hem], col * (.96 if o * 1 > 0 else .78), kind, (s * o, 0, 0))
    # two doors at the back
    for s in (-1, 1):
        m.poly(rrect(.4, .4, .08), .03, GOLD, (s * .25, 1.325, 1.22)); m.poly(rrect(.34, .34, .06), .045, "#bfe8f0", (s * .25, 1.325, 1.22))
        m.ball(.026, (s * .05, 1.37, .8), GOLD, sub=2)
    m.tube([(0, 1.355, .35), (0, 1.36, .85), (0, 1.335, 1.45)], .007, "#8f7a66", seg=4, grad=0)
    # up on the roof: a rack, and the loaf everybody knows it by
    for s in (-1, 1):
        m.tube([(s * .46, -.5, 1.72), (s * .46, -.5, 1.82), (s * .46, .95, 1.82), (s * .46, .95, 1.72)], .017, GOLD, seg=6)
    for y in (-.42, .22, .88):
        m.tube([(-.46, y, 1.82), (.46, y, 1.82)], .015, GOLD, seg=6)
    m.ball(.4, (0, .22, 2.02), "#dc9548", scale=(.78, 1.42, .62), sub=4, grad=.2)
    m.ball(.38, (0, .22, 1.985), "#b8703a", scale=(.8, 1.44, .5), sub=3, grad=.05)
    for i in range(4):
        y = -.12 + i * .22
        z = 2.02 + .248 * math.sqrt(1 - ((y - .22) / .568) ** 2)
        m.ball(.2, (0, y, z - .012), "#f8d9a4", scale=(.98, .27, .2), rot=(-(y - .22) * .75, 0, .45), sub=3, grad=.03)
    m.finish(ao=.45, reach=.35)


def build_train():
    red, choc = "#d85a4a", "#6b4a37"
    for name, R, x, n in (("locoaxle", .4, .56, 10), ("caraxle", .32, .6, 8)):
        m = Mesh(name)
        for s in (-1, 1):
            cartwheel(m, s * x, 0, 0, R, .1, red if name == "locoaxle" else "#b57a48", GOLD, n, 28)
            hoop(m, (s * x, 0, 0), R - .012, .02, STEEL if name == "locoaxle" else choc, n=28, seg=6, wide=2.6)
        m.cyl(.035, .035, x * 2, (-x, 0, 0), choc, rot=(0, pi / 2, 0), seg=8)
        m.finish(ground=False, ao=.3)

    # ── the engine, with the face of a cat; axles at y -.95, -.2 (.3 high) and .75 (.4 high)
    m = Mesh("loco")
    R = dict(glow="roof", grad=.14)
    stack(m, [(.4, .46, -1.4, 1.4, .08), (.44, .5, -1.44, 1.44, .1), (.58, .5, -1.44, 1.44, .1), (.62, .47, -1.41, 1.41, .08)], choc, 4)
    line = [(x, y, .53) for x, y in rrect(1.03, 2.91, .12, 4)]
    sweep(m, line, [(-.02, 0), (0, .014), (.02, 0)], GOLD, side=(0, 0, 1), closed=True)
    m.lathe([(.47, -.02), (.5, 0), (.5, 1.72), (.47, 1.74)], grey(.95), loc=(0, .32, 1.13), rot=(pi / 2, 0, 0), seg=32, **R)
    for y in (.16, -.42, -1.0):
        hoop(m, (0, y, 1.13), .502, .021, GOLD, 'Y', 32, 6)
        for i in range(10):
            a = 2 * pi * i / 10 + .2
            m.ball(.014, (.522 * cos(a), y, 1.13 + .522 * sin(a)), "#ffe08a", sub=1)
    # the face
    m.lathe([(.5, 0), (.545, .02), (.55, .07), (.52, .12), (.42, .165), (.24, .195), (.02, .205)], CREAMY, loc=(0, -1.38, 1.13), rot=(pi / 2, 0, 0), seg=32, grad=.05)
    hoop(m, (0, -1.425, 1.13), .548, .022, GOLD, 'Y', 32, 6)
    for s in (-1, 1):
        m.ball(.082, (s * .195, -1.557, 1.2), "#3a2a26", scale=(.82, .32, 1.12), sub=3, grad=0)
        m.ball(.03, (s * .195 - .025, -1.585, 1.24), "#ffffff", scale=(1, .4, 1), sub=2, grad=0)
        m.ball(.014, (s * .195 + .024, -1.584, 1.165), "#ffffff", scale=(1, .4, 1), sub=1, grad=0)
        m.ball(.075, (s * .325, -1.523, 1.055), "#ffaeb4", scale=(1.1, .25, .68), sub=2, grad=0)
        m.tube([(0, -1.592, 1.06), (s * .035, -1.59, 1.02), (s * .085, -1.583, 1.025), (s * .11, -1.575, 1.055)], .0105, "#8a4a44", seg=6, smooth=3, grad=0)
        for q in (0, 1):
            m.tube([(s * .36, -1.53, 1.13 - .055 * q), (s * .5, -1.55, 1.15 - .085 * q), (s * .64, -1.52, 1.155 - .125 * q)], [.009, .008, .004], "#a97a55", seg=5, smooth=3, grad=0)
        # soft ears, pink inside
        m.poly([(-.17, -.02), (-.13, -.05), (.13, -.05), (.17, -.02), (s * .085 + .045, .27), (s * .085, .3), (s * .085 - .045, .27)], .13, grey(.95), (s * .3, -1.3, 1.6), rot=(0, s * .16, 0), bevel=.028, **R)
        m.poly([(-.095, .0), (.095, .0), (s * .075 + .022, .19), (s * .075 - .022, .19)], .03, "#ffb9bd", (s * .3, -1.368, 1.605), rot=(0, s * .16, 0), bevel=.008, grad=.03)
    m.ball(.04, (0, -1.6, 1.085), "#e8788a", scale=(1.3, .6, .85), sub=2, grad=.05)
    # chimney, dome, bell and whistle
    m.lathe([(.17, 0), (.15, .04), (.115, .1), (.105, .3), (.13, .4), (.2, .53), (.225, .6), (.215, .66), (.17, .67), (.15, .6)], choc, loc=(0, -1.0, 1.59), seg=20, grad=.12)
    hoop(m, (0, -1.0, 2.225), .213, .024, GOLD, 'Z', 24, 6); hoop(m, (0, -1.0, 1.7), .117, .016, GOLD, 'Z', 18, 6)
    m.lathe([(.21, 0), (.2, .05), (.165, .08), (.165, .16), (.14, .24), (.08, .29), (.01, .31)], GOLD, loc=(0, -.13, 1.58), seg=22, grad=.16)
    m.tube([(-.1, -.62, 1.6), (-.1, -.62, 1.82), (0, -.62, 1.88), (.1, -.62, 1.82), (.1, -.62, 1.6)], .016, choc, seg=6, smooth=3)
    m.lathe([(.085, 0), (.08, .02), (.055, .06), (.045, .11), (.02, .135)], GOLD, loc=(0, -.62, 1.7), seg=16); m.ball(.022, (0, -.62, 1.69), GOLD, sub=1)
    # steps along the boiler, with a rail
    for s in (-1, 1):
        cushion(m, .2, 2.0, .045, (s * .56, -.46, .64), "#c98d55", .04)
        m.tube([(s * .57, -1.32, 1.42), (s * .57, -.5, 1.42), (s * .57, .32, 1.42)], .014, GOLD, seg=6)
        for y in (-1.2, -.5, .2):
            m.tube([(s * .47, y, 1.32), (s * .57, y, 1.42)], .012, GOLD, seg=5)
        # cylinder and rod
        m.lathe([(.1, 0), (.135, .02), (.135, .34), (.1, .36)], grey(.9), loc=(s * .66, -1.2, .52), rot=(-pi / 2, 0, 0), seg=16, **R)
        hoop(m, (s * .66, -1.18, .52), .13, .015, GOLD, 'Y', 16, 5); hoop(m, (s * .66, -.86, .52), .13, .015, GOLD, 'Y', 16, 5)
        m.tube([(s * .67, -.86, .5), (s * .69, -.2, .38), (s * .69, .75, .42)], .022, STEEL, seg=6)
        for y, z in ((-.2, .37), (.75, .42)):
            m.ball(.05, (s * .7, y, z), GOLD, sub=2, scale=(.5, 1, 1))
        # lanterns beside the face
        m.tube([(s * .47, -1.38, .62), (s * .56, -1.42, .72)], .02, choc, seg=6)
        m.lathe([(.05, 0), (.075, .02), (.08, .1), (.07, .12)], GOLD, loc=(s * .56, -1.38, .78), rot=(pi / 2, 0, 0), seg=14)
        m.ball(.066, (s * .56, -1.5, .78), "#fff2c4", scale=(1, .4, 1), sub=2, glow=True)
        m.lathe([(.05, 0), (.07, .03), (.07, .07)], STEEL, loc=(s * .34, 1.43, .5), rot=(-pi / 2, 0, 0), seg=12)
    # what clears leaves off the track
    for i in range(7):
        x = -.42 + i * .14
        k = 1 - (abs(i - 3) / 3) ** 2 * .45
        m.tube([(x * .72, -1.42, .48), (x * .86, -1.42 - .13 * k, .3), (x, -1.42 - .3 * k, .12)], .024, red, seg=6, smooth=2)
    m.tube([(-.44, -1.585, .115), (-.22, -1.68, .115), (0, -1.725, .115), (.22, -1.68, .115), (.44, -1.585, .115)], .028, GOLD, seg=6, smooth=3)
    # the cab: round-topped openings, a domed roof with a cream edge
    W = dict(glow="wall", grad=.07)
    stack(m, [(.6, .6, .36, 1.42, .1), (1.38, .6, .36, 1.42, .1)], grey(.97), 4, **W)
    line = [(x, y + .89, 1.38) for x, y in rrect(1.24, 1.1, .11, 4)]
    sweep(m, line, [(-.03, -.04), (-.03, .02), (.03, .02), (.03, -.04)], GOLD, side=(0, 0, 1), closed=True)
    for x in (-.53, .53):
        for y in (.43, 1.35):
            m.box((.13, .13, .82), (x, y, 1.78), grey(.97), bevel=.03, seg=2, **W)
    def lintel(w, at, rot):  # the arch over an opening
        r, n = w / 2, 10
        m.poly([(-r, .26), (-r, 0)] + [(-r * cos(pi * i / n), .2 * sin(pi * i / n)) for i in range(1, n)] + [(r, 0), (r, .26)], .11, grey(.97), at, rot=(0, 0, rot), **W)
    for y in (.43, 1.35): lintel(.96, (0, y, 1.94), 0)
    for x in (-.53, .53): lintel(.82, (x, .89, 1.94), pi / 2)
    stack(m, [(2.17, .72, .22, 1.56, .2), (2.21, .75, .19, 1.59, .22), (2.25, .74, .2, 1.58, .22), (2.33, .66, .28, 1.5, .24), (2.41, .5, .44, 1.34, .26), (2.45, .28, .66, 1.12, .2)], grey(.95), 6, **R)
    line = [(x, y + .89, 2.2) for x, y in rrect(1.5, 1.4, .23, 6)]
    sweep(m, line, [(-.022, -.012), (-.022, .016), (.022, .016), (.022, -.012)], CREAMY, side=(0, 0, 1), closed=True)
    m.ball(.05, (0, .89, 2.48), GOLD, sub=2)
    paw(m, (-.605, .89, 1.0), .16, GOLD, -pi / 2, .006); paw(m, (.605, .89, 1.0), .16, GOLD, pi / 2, .006)
    for x, z, r in ((-.24, .74, .12), (0, .74, .12), (.24, .74, .12), (-.12, .94, .12), (.12, .94, .12)):   # logs at the back
        m.cyl(r, r, .2, (x, 1.6, z), "#8a5a35", rot=(pi / 2, 0, 0), seg=12); m.cyl(r * .8, r * .8, .012, (x, 1.612, z), "#ecc792", rot=(pi / 2, 0, 0), seg=12)
    m.finish(ao=.42, reach=.35)

    # ── the cars; axles at y -.65 and .65, .32 high
    def cart(name):
        m = Mesh(name)
        stack(m, [(.42, .5, -1.03, 1.03, .06), (.45, .54, -1.07, 1.07, .08), (.55, .54, -1.07, 1.07, .08), (.58, .52, -1.05, 1.05, .07)], choc, 4)
        m.tube([(0, -1.02, .46), (0, -1.2, .43), (0, -1.36, .46)], .026, IRON, seg=6, smooth=2); hoop(m, (0, -1.38, .46), .05, .017, IRON, 'Z', 10, 5)
        for s in (-1, 1):
            for y in (-1.07, 1.07):
                m.lathe([(.035, 0), (.035, .06), (.065, .07), (.06, .1)], STEEL, loc=(s * .34, y, .5), rot=(pi / 2 if y < 0 else -pi / 2, 0, 0), seg=10)
            for y in (-.65, .65):    # a leaf spring over each wheel
                m.tube([(s * .5, y - .22, .44), (s * .5, y, .36), (s * .5, y + .22, .44)], .022, IRON, seg=5, smooth=3)
        return m

    def planks(m, h, n, z0=.6, L=2.1, W_=1.12):
        for i in range(n):
            z = z0 + (i + .5) * h
            for s in (-1, 1):
                m.box((.06, L, h * .93), (s * W_ / 2, 0, z), jitter(grey(.97), .035), bevel=.014, seg=1, glow="wall", grad=.05)
                m.box((W_ - .06, .06, h * .93), (0, s * (L / 2 - .03), z), jitter(grey(.97), .035), bevel=.014, seg=1, glow="wall", grad=.05)
        for sx in (-1, 1):
            for sy in (-1, 1):
                m.box((.1, .1, h * n + .08), (sx * W_ / 2, sy * (L / 2 - .03), z0 + h * n / 2), "#c98d55", bevel=.02, seg=2)
                m.ball(.05, (sx * W_ / 2, sy * (L / 2 - .03), z0 + h * n + .06), GOLD, sub=2)

    m = cart("flowerwagon")
    planks(m, .2, 3)
    for s in (-1, 1):
        t = Mesh("t")
        t.poly([(0, -.13), (.12, .0), (.125, .07), (.08, .115), (.03, .11), (0, .07), (-.03, .11), (-.08, .115), (-.125, .07), (-.12, 0)], .03, grey(.95), bevel=.008, glow="roof")
        merge(m, t, T((s * .6, 0, .92), (0, 0, pi / 2)))
    stack(m, [(.6, .5, -.97, .97, .05), (1.08, .5, -.97, .97, .05), (1.17, .36, -.8, .8, .1)], "#7a5236", 3)
    spots = []
    for i in range(700):
        p = (rnd.uniform(-.47, .47), rnd.uniform(-.95, .95))
        if all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > .155 ** 2 for q in spots): spots.append(p)
    hue = ["#ff9fbd", "#fffaf0", "#c9a6ff", "#ffd04f", "#f2637e", "#ffc3a8"]
    for i, (x, y) in enumerate(spots):
        z = 1.2 + .15 * (1 - (x / .5) ** 2) + rnd.uniform(-.03, .05)
        tuft(m, (x, y, z - .14), .19, [LEAF, "#6fb04a", LEAF_L][i % 3], 6)
        if i % 4 == 3:       # a full one between the daisies
            double(m, (x, y, z + .02), .115, hue[(i // 4) % 6], tilt=(y * .25, x * .8))
        elif i % 2 == 0 or i % 3 == 0:
            daisy(m, (x, y, z + .02), rnd.uniform(.11, .145), hue[(i * 5) % 6], n=8, tilt=(rnd.uniform(-.25, .25) + y * .25, x * .9), heart="#ffc93f" if hue[(i * 5) % 6] != "#ffd04f" else "#c9803a")
    for i in range(14):   # some hang over the edge
        s, y = (-1 if i % 2 else 1), -.88 + (i // 2) * .29
        m.tube([(s * .5, y, 1.18), (s * .61, y + .02, 1.17), (s * .635, y + .04, 1.02 - .08 * (i % 3))], .012, LEAF, seg=4, smooth=2)
        tuft(m, (s * .63, y + .04, 1.06), .09, LEAF_L, 5)
        m.ball(.034, (s * .645, y + .04, 1.0 - .08 * (i % 3)), hue[i % 6], sub=1)
    m.finish(ao=.4, reach=.3)

    m = cart("coach")  # two benches under a bowed roof; the seat is .82 high
    planks(m, .18, 2)
    for s in (-1, 1):
        cushion(m, .06, 2.0, .04, (s * .56, 0, .99), GOLD, .02)
    for y in (-.55, .55):
        cushion(m, 1.0, .42, .07, (0, y, .69), "#c98d55", .05)
        cushion(m, .94, .38, .075, (0, y - .01, .755), grey(.95), .09, glow="roof", grad=.08)
        for i in range(5):
            m.box((.13, .045, .42), (-.38 + i * .19, y + .235, 1.03), "#c98d55", bevel=.018, seg=2)
        m.tube([(-.49, y + .235, 1.22), (0, y + .235, 1.29), (.49, y + .235, 1.22)], .035, "#b57a48", seg=8, smooth=3)
    for x in (-.56, .56):
        for y in (-1.0, 1.0):
            m.lathe([(.05, 0), (.05, .03), (.032, .06), (.027, .1), (.027, 1.24), (.05, 1.3), (.05, 1.34)], GOLD, loc=(x, y, 1.02), seg=10)
        m.tube([(x, -1.0, 2.24), (x, 1.0, 2.24)], .024, GOLD, seg=6)
    canopy_arc(m, 1.52, 2.34, 2.3, .2, 10, grey(.95), thick=.04, drop=.16)
    for s in (-1, 1):
        lamp(m, (s * .5, -1.06, 2.28), .1, GOLD)
    m.finish(ao=.4, reach=.35)

    m = cart("tubwagon")  # a bath on wheels, for passengers who like it wet
    t = Mesh("t")
    t.lathe([(.42, .66), (.52, .68), (.585, .76), (.625, .9), (.65, 1.05), (.68, 1.08), (.67, 1.12), (.62, 1.12), (.6, 1.08), (.585, .97)], grey(.98), seg=36, glow="wall", grad=.08)
    t.cyl(.6, .6, .02, (0, 0, .985), "#9fe1e8", seg=36, grad=0)
    merge(m, t, T((0, 0, 0), scale=(.86, 1.5, 1)))
    hoop(m, (0, 0, 1.1), .648, .034, grey(.98), 'Z', 36, 8, oval=(.86, 1.5), glow="wall")
    hoop(m, (0, 0, .8), .612, .014, GOLD, 'Z', 36, 6, oval=(.86, 1.5))
    for sx in (-1, 1):       # paws for feet, as a proper tub should have
        for sy in (-1, 1):
            m.tube([(sx * .4, sy * .62, .74), (sx * .46, sy * .7, .66), (sx * .45, sy * .7, .6)], [.05, .04, .045], GOLD, seg=8, smooth=2)
            for k in (-1, 0, 1):
                m.ball(.032, (sx * (.48 + .01 * (k == 0)), sy * .7 + k * .035, .595), GOLD, sub=1)
    m.tube([(0, 1.0, .75), (0, 1.03, 1.2), (0, .98, 1.32), (0, .86, 1.34), (0, .82, 1.27)], .03, GOLD, seg=9, smooth=4)
    for s in (-1, 1):
        m.tube([(0, 1.03, 1.18), (s * .1, 1.03, 1.2)], .018, GOLD, seg=6)
        for k in range(4):
            m.ball(.02, (s * .1 + .026 * cos(k * pi / 2), 1.03, 1.2 + .026 * sin(k * pi / 2)), CREAMY if k % 2 else GOLD, sub=1)
    for i in range(26):
        a, r = rnd.uniform(0, 6.3), rnd.uniform(.3, .56)
        q = rnd.uniform(.035, .1)
        m.ball(q, (r * .84 * cos(a), r * 1.42 * sin(a), 1.0 + q * .3), ["#ffffff", "#f3fbff", "#ffeef6"][i % 3], sub=2 if q > .06 else 1, grad=.06)
    m.box((.045, .34, .3), (.585, -.3, 1.0), "#ff9fae", bevel=.02, seg=2, rot=(0, -.08, 0)); m.box((.05, .34, .05), (.592, -.3, .9), CREAMY, bevel=.01, seg=1, rot=(0, -.08, 0))
    m.finish(ao=.4, reach=.3)

    build_toy(cart)

    m = Mesh("sleeper")
    m.box((1.7, .24, .1), (0, 0, .02), "#a9764c", bevel=.02, seg=1)
    m.finish(ao=.2)


def build_toy(cart):
    """The little railway on Daisy Green: an open car for those who wave a lot, balloons for the last one, and where it stops."""
    m = cart("toycar")   # two benches one behind the other; the seat is .82 high, as in the coach
    for y, h, face in ((-1.0, .5, -1), (1.0, .62, 1)):   # a round-topped shield at both ends
        top = [(.57 * cos(pi * i / 16), h * .5 + h * .5 * sin(pi * i / 16)) for i in range(17)]
        m.poly([(-.57, 0), (.57, 0)] + top, .07, grey(.95), (0, y, .58), bevel=.018, glow="roof", grad=.08)
        m.tube([(.57, y, .6)] + [(x, y, .58 + z) for x, z in top] + [(-.57, y, .6)], .034, CREAMY, seg=8)
        paw(m, (0, y + face * .036, .58 + h * .46), .2, GOLD, 0 if face < 0 else pi, .008)
    for s in (-1, 1):    # low where one climbs in
        wave = [(-1 + i / 12, .2 + .1 * cos(2 * pi * (-1 + i / 12))) for i in range(25)]
        t = Mesh("t")
        t.poly([(-1, 0), (1, 0)] + [(y, z) for y, z in reversed(wave)], .06, grey(.97), bevel=.014, glow="wall", grad=.05)
        merge(m, t, T((s * .55, 0, .58), (0, 0, pi / 2)))
        m.tube([(s * .55, y, .585 + z) for y, z in wave], .03, CREAMY, seg=7)
        for y in (-.5, .5):
            m.ball(.055, (s * .585, y, .64), GOLD, sub=2, scale=(.4, 1, 1))
    for y in (-.55, .55):
        cushion(m, .98, .42, .07, (0, y, .69), "#c98d55", .05)
        cushion(m, .92, .38, .075, (0, y - .01, .755), grey(.95), .09, glow="roof", grad=.08)
        back = [(.46 * cos(pi * i / 14), .2 + .19 * sin(pi * i / 14)) for i in range(15)]
        m.poly([(-.46, 0), (.46, 0)] + back, .06, "#d9a163", (0, y + .235, .8), bevel=.018)
        m.tube([(.46, y + .235, .82)] + [(x, y + .235, .8 + z) for x, z in back] + [(-.46, y + .235, .82)], .026, CREAMY, seg=7)
        # a bar to hold on to
        m.tube([(-.42, y - .4, .62), (-.42, y - .4, 1.0), (-.34, y - .4, 1.08), (.34, y - .4, 1.08), (.42, y - .4, 1.0), (.42, y - .4, .62)], .024, GOLD, seg=8, smooth=2)
    m.finish(ao=.4, reach=.3)

    m = Mesh("balloons")   # they hang on to the last car
    for i, (x, y, z, c) in enumerate(((-.3, .05, 1.5, "#ff7f8e"), (.27, .16, 1.62, "#ffd04f"), (.02, -.2, 1.86, "#7cc4ee"), (-.18, .28, 2.02, "#9fd67a"), (.3, -.12, 2.1, "#c9a6ff"))):
        m.tube([(0, 0, 0), (x * .3, y * .3, z * .45), (x, y, z - .24)], .008, "#fff3dc", seg=4, smooth=3, grad=0)
        m.lathe([(.004, -.26), (.03, -.25), (.016, -.225), (.08, -.17), (.17, -.06), (.205, .05), (.19, .14), (.13, .21), (.05, .24), (.004, .245)], c, loc=(x, y, z), seg=18, grad=.12)
        m.ball(.035, (x - .08, y - .15, z + .11), "#ffffff", scale=(1, .5, 1.3), sub=1, grad=0)
    m.finish(ground=False, ao=.15)

    m = Mesh("toystop")   # planks to stand on, a sign and a bell one may ring; it looks towards -Y, the track is on that side
    for i in range(9):
        m.box((.25, 1.0, .07), (-1.08 + i * .27, 0, .115), jitter(lin("#d9a163"), .05), bevel=.016, seg=1)
    for y in (-.36, .36): m.box((2.36, .1, .09), (0, y, .045), "#a9764c", bevel=.02, seg=1)
    for s in (-1, 1):
        post(m, s * .86, .34, .14, 1.82, .05, CREAMY, GOLD)
        m.lathe([(.1, 0), (.1, .05), (.07, .09)], GOLD, loc=(s * .86, .34, .14), seg=12)
        tuft(m, (s * 1.12, .42, .04), .16, LEAF_L, 6)
        for k in range(3): daisy(m, (s * (1.06 + .07 * k), .36 + .07 * (k % 2), .2 + .03 * k), .07, ["#ff9fbd", "#fffaf0", "#ffd04f"][k], n=7, tilt=(-.3, 0))
    n = 18
    board = [(.98 * cos(pi * i / n), .22 + .3 * sin(pi * i / n)) for i in range(n + 1)]
    m.poly([(-.98, 0), (.98, 0)] + board, .1, "#e2604c", (0, .34, 1.72), bevel=.022, grad=.08)
    m.tube([(.98, .34, 1.72)] + [(x, .34, 1.72 + z) for x, z in board] + [(-.98, .34, 1.72), (.98, .34, 1.72)], .034, CREAMY, seg=8)
    for face in (-1, 1):   # a little engine on the board
        y = .34 + face * .062
        for (w, h), (x, z) in (((.34, .15), (-.06, 1.93)), ((.17, .27), (.17, 1.99)), ((.06, .12), (-.17, 2.05)), ((.5, .035), (.02, 1.84))):
            m.box((w, .03, h), (x * -face, y, z), CREAMY, bevel=.012, seg=1)
        for x in (-.15, .0, .17): m.cyl(.055, .055, .03, (x * -face, y - .015, 1.81), GOLD, rot=(-pi / 2, 0, 0), seg=14)
    m.lathe([(.12, 0), (.115, .025), (.08, .08), (.065, .15), (.03, .19)], GOLD, loc=(.52, .34, 1.42), seg=18); m.ball(.032, (.52, .34, 1.41), GOLD, sub=1)
    m.tube([(.52, .34, 1.6), (.52, .34, 1.74)], .012, GOLD, seg=6); m.tube([(.52, .34, 1.4), (.54, .32, 1.22), (.53, .33, 1.1)], .012, "#e87f9a", seg=5, smooth=3); m.ball(.03, (.53, .33, 1.09), "#e87f9a", sub=1)
    m.finish(ao=.4, reach=.4)


def build_afloat():
    m = Mesh("sailboat")  # 3.5 long, along Y; the sail takes a colour
    n = 19
    prof = [(-1, 1.0), (-.98, .62), (-.86, .28), (-.5, .07), (0, 0), (.5, .07), (.86, .28), (.98, .62), (1, 1.0)]
    rows = []
    for i in range(n):
        t = i / (n - 1) * 2 - 1           # -1 is the bow
        wd = .74 * (1 - max(0, -t) ** 2.4) * (1 - .42 * max(0, t) ** 2.2) + .012
        top = .58 + .24 * max(0, -t) ** 2 + .08 * max(0, t) ** 2
        low = .02 + .34 * max(0, -t) ** 3 + .1 * max(0, t) ** 2
        rows.append([Vector((x * wd, t * 1.74, low + (top - low) * z)) for x, z in prof])
    S = len(prof)
    for a, b in zip(rows, rows[1:]):
        for j in range(S - 1):
            mid = (a[j] + b[j + 1]) / 2
            kind, col = (False, lin("#fff6e6")) if j in (1, 6) else ("roof", grey(.95)) if j in (0, 7) else (False, lin("#b8604a"))
            m.raw([a[j], a[j + 1], b[j + 1], b[j]], col, kind, mid - Vector((0, mid.y, .9)))
    m.raw([rows[-1][j] for j in range(S)], lin("#fff6e6"), False, (0, 1, 0))
    deck = [(r[0], r[-1]) for r in rows]
    for i, ((a0, a1), (b0, b1)) in enumerate(zip(deck, deck[1:])):       # laid deck, with a well to sit in
        d = Vector((0, 0, -.05))
        if 9 <= i < 15:
            for k0, k1 in ((0, .2), (.8, 1)):
                m.raw([a0.lerp(a1, k0) + d, a0.lerp(a1, k1) + d, b0.lerp(b1, k1) + d, b0.lerp(b1, k0) + d], lin("#d9a76a"), False, (0, 0, 1))
            e = Vector((0, 0, -.3))
            m.raw([a0.lerp(a1, .2) + e, a0.lerp(a1, .8) + e, b0.lerp(b1, .8) + e, b0.lerp(b1, .2) + e], lin("#a8713f"), False, (0, 0, 1))
            for k in (.2, .8):
                m.raw([a0.lerp(a1, k) + d, b0.lerp(b1, k) + d, b0.lerp(b1, k) + e, a0.lerp(a1, k) + e], lin("#c08a52"), False, (1 if k < .5 else -1, 0, 0))
        else:
            for k in range(6):
                m.raw([a0.lerp(a1, k / 6) + d, a0.lerp(a1, (k + 1) / 6) + d, b0.lerp(b1, (k + 1) / 6) + d, b0.lerp(b1, k / 6) + d], jitter(lin("#d9a76a"), .05), False, (0, 0, 1))
    for y in (rows[9][0].y, rows[15][0].y):
        r = rows[9] if y < .3 else rows[15]
        m.box(((r[-1].x - r[0].x) * .6, .05, .3), (0, y, r[0].z - .19), "#c08a52", bevel=.01, seg=1)
    for s in (0, S - 1):
        m.tube([r[s] + Vector((0, 0, .01)) for r in rows], .035, "#a8683c", seg=6)
    m.tube([rows[-1][0] + Vector((0, 0, .01)), rows[-1][-1] + Vector((0, 0, .01))], .035, "#a8683c", seg=6)
    m.box((.7, .2, .05), (0, .55, .48), "#c98d55", bevel=.015, seg=1)
    # mast, boom, tiller, bowsprit
    m.cyl(.055, .035, 3.95, (0, -.2, .45), "#c98d55", seg=10); m.ball(.055, (0, -.2, 4.42), GOLD, sub=2)
    m.tube([(0, -.2, .98), (0, 1.5, 1.02)], .036, "#c98d55", seg=8); m.ball(.045, (0, 1.52, 1.02), GOLD, sub=1)
    m.tube([(0, 1.62, .72), (0, 1.1, .8)], .025, "#a8683c", seg=6)
    m.tube([(0, -1.6, .8), (0, -2.02, .95)], [.035, .022], "#c98d55", seg=8)
    hoop(m, (0, -.2, .99), .06, .02, GOLD, 'Z', 12, 5)
    # the mainsail fills with wind; two seams, a cream band and a paw
    H, B, nu, nv = 3.02, 1.52, 6, 10
    def sail(u, v):      # u along the boom, v up
        w = B * (1 - v) ** .92
        return Vector((.3 * sin(pi * u * .9) * (1 - v * .55) * (.35 + .65 * sin(pi * min(1, v * .8 + .2))) * 1.0, -.14 + w * u + .1 * v * u, 1.08 + H * v))
    for j in range(nv):
        for i in range(nu):
            q = [sail(i / nu, j / nv), sail((i + 1) / nu, j / nv), sail((i + 1) / nu, (j + 1) / nv), sail(i / nu, (j + 1) / nv)]
            band = j in (2, 5)
            for s in (-1, 1):
                m.raw([p + Vector((s * .008, 0, 0)) for p in q], lin("#fff8ea") * (1 if s > 0 else .94) if band else grey(.97 if s > 0 else .88), False if band else "roof", (s, 0, 0))
    m.tube([sail(1, j / nv) for j in range(nv + 1)], .014, "#fff8ea", seg=4)
    def jib(u, v):
        a = Vector((0, -.24, 3.75)).lerp(Vector((0, -1.95, .97)), 1 - v)
        b = Vector((.06, -.34, 3.6)).lerp(Vector((.14, -.4, 1.12)), 1 - v)
        return a.lerp(b, u) + Vector((.2 * sin(pi * u) * (1 - v), 0, 0))
    for j in range(7):
        for i in range(4):
            q = [jib(i / 4, j / 7), jib((i + 1) / 4, j / 7), jib((i + 1) / 4, (j + 1) / 7), jib(i / 4, (j + 1) / 7)]
            for s in (-1, 1):
                m.raw([p + Vector((s * .008, 0, 0)) for p in q], lin("#fffaf0") * (1 if s > 0 else .93), False, (s, 0, 0))
    m.tube([(0, -2.0, .95), (0, -.22, 4.3)], .009, "#e9d6a8", seg=4); m.tube([(0, 1.72, .7), (0, -.2, 4.35)], .008, "#e9d6a8", seg=4)
    for k in range(5):     # a pennant that waves
        x0, x1 = k * .11, (k + 1) * .11
        f = lambda t: (.035 * sin(t * 13), -.18 + t, 0)
        for s in (-1, 1):
            a, b = Vector(f(x0)), Vector(f(x1))
            h0, h1 = .11 * (1 - k / 5), .11 * (1 - (k + 1) / 5)
            m.raw([a + Vector((s * .004, 0, 4.24 - h0)), b + Vector((s * .004, 0, 4.24 - h1)), b + Vector((s * .004, 0, 4.24 + h1)), a + Vector((s * .004, 0, 4.24 + h0))], lin("#f2637e"), False, (s, 0, 0))
    # a lifebuoy on each side
    for s in (-1, 1):
        hoop(m, (s * .77, .35, .42), .12, .036, "#fff6e6", 'X', 18, 7)
        for k in range(4):
            a = pi / 4 + k * pi / 2
            m.tube([(s * .77, .35 + .12 * cos(a - .28), .42 + .12 * sin(a - .28)), (s * .77, .35 + .122 * cos(a), .42 + .122 * sin(a)), (s * .77, .35 + .12 * cos(a + .28), .42 + .12 * sin(a + .28))], .04, "#e0604c", seg=7)
    m.finish(ground=False, ao=.3, reach=.5)

    def bird(name, body, beak, k, long=False, wing=None):
        m = Mesh(name)  # floats: z = 0 is the water
        def hull(p):    # a fuller breast, a tail that turns up
            t = p.y / (.3 * k)
            return Vector((p.x * (1 - .22 * max(0, t)), p.y, p.z + .2 * k * max(0, t) ** 2.2))
        m.ball(.3 * k, (0, .03 * k, .1 * k), body, scale=(.86, 1.3, .72), sub=3, shape=hull, grad=.08)
        for a in (-.35, 0, .35):   # tail feathers
            m.ball(.09 * k, (.09 * k * sin(a) * 1.6, .41 * k, .27 * k), body, scale=(.42, 1.1, .3), rot=(.75, 0, -a), sub=2)
        for s in (-1, 1):
            def feather(p):
                t = p.y / (.2 * k)
                return Vector((p.x, p.y, p.z + .05 * k * max(0, t) ** 2 - (.02 * k if t > .3 else 0)))
            m.ball(.2 * k, (s * .215 * k, .1 * k, .17 * k), wing or lin(body) * .95, scale=(.34, 1.25, .62), rot=(.12, 0, s * -.1), sub=3, shape=feather, grad=.1)
            for q in range(3):
                m.ball(.075 * k, (s * (.225 - .02 * q) * k, (.24 + .05 * q) * k, (.13 + .055 * q) * k), wing or lin(body) * (.9 + .03 * q), scale=(.3, 1.35, .42), rot=(.25, 0, s * -.12), sub=2)
        hz, hy = (.9, -.24) if long else (.47, -.2)
        if long:
            m.tube([(0, -.16 * k, .1 * k), (0, -.33 * k, .24 * k), (0, -.37 * k, .44 * k), (0, -.27 * k, .64 * k), (0, -.19 * k, .8 * k), (0, hy * k, hz * k)], [.18 * k, .13 * k, .09 * k, .076 * k, .08 * k, .09 * k], body, seg=14, smooth=4, grad=.03)
        else:
            m.tube([(0, -.12 * k, .12 * k), (0, -.19 * k, .26 * k), (0, hy * k, hz * k)], [.21 * k, .175 * k, .15 * k], body, seg=16, smooth=4, grad=.0)
        r = .122 if long else .205
        m.ball(r * k, (0, hy * k, hz * k), body, scale=(1, 1.04, .98), sub=3, grad=.06)
        w = .062 if long else .085
        m.ball(w * k, (0, (hy - r - .035) * k, (hz - .035) * k), beak, scale=(1.05, 1.35, .42), sub=2, grad=.1)       # upper and lower half of the beak
        m.ball(w * .85 * k, (0, (hy - r - .015) * k, (hz - .065) * k), lin(beak) * .82, scale=(.95, 1.2, .32), sub=2)
        if long:
            m.ball(.04 * k, (0, (hy - r + .005) * k, (hz + .002) * k), "#4a3a36", scale=(1, .8, .8), sub=2)
        for s in (-1, 1):
            e = Vector((s * r * .6, hy - r * .735, hz + .03)) * k
            m.ball(.031 * k if not long else .021 * k, e, "#35261f", scale=(.8, .8, 1.1), sub=2, grad=0)
            m.ball(.011 * k, e + Vector((s * .008, -.024 if not long else -.016, .012)) * k, "#ffffff", sub=1, grad=0)
            if not long:
                m.ball(.036 * k, Vector((s * r * .84, hy - r * .55, hz - .045)) * k, "#ffb7a8", scale=(.35, 1, .7), sub=1, grad=0)
        if not long and k < 1:
            for a in (-.4, 0, .4):
                m.tube([(0, hy * k, (hz + r - .01) * k), (.05 * k * sin(a) * 2, (hy + .03) * k, (hz + r + .075) * k)], [.014 * k, .006 * k], body, seg=5)
        m.finish(ground=False, ao=.25)
    bird("duckie", "#ffffff", "#f5a442", 1.0)
    bird("duckling", "#ffdf7a", "#f08a3c", .55, wing="#ffd257")
    bird("swan", "#ffffff", "#f08a3c", 1.35, True)


def build_balloon():
    m = Mesh("balloondeck")
    m.lathe([(1.36, 0), (1.36, .07), (1.32, .09), (1.32, .14), (1.28, .16)], "#b57a48", seg=32, grad=.06)
    n = 13
    for i in range(n):       # planks, cut to the circle
        x0, x1 = -1.26 + 2.52 * i / n + .008, -1.26 + 2.52 * (i + 1) / n - .008
        xm = (x0 + x1) / 2
        L = math.sqrt(max(.02, 1.27 ** 2 - xm ** 2))
        m.box((x1 - x0, L * 2, .03), (xm, 0, .172), jitter(lin("#dba66c"), .07), bevel=.008, seg=1, grad=.03)
    C = [(1.17 * cos(a), 1.17 * sin(a)) for a in (.8, 2.4, 3.9, 5.5)]
    for x, y in C:
        post(m, x, y, .18, .52, .045, "#b57a48", GOLD)
        hoop(m, (x, y, .58), .05, .014, "#e9d6a8", 'Z', 10, 5)
    for (a, b) in ((C[0], C[1]), (C[1], C[2]), (C[3], C[0])):   # rope, open towards the steps
        m.tube([(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .58 - .5 * t * (1 - t)) for t in [i / 8 for i in range(9)]], .02, "#e9d6a8", seg=6)
    hoop(m, (0, 0, .19), .72, .022, "#fff3dc", 'Z', 32, 5, wide=.35)
    m.finish()

    m = Mesh("balloon")  # waits a little above its deck; one stands in the basket at .4
    stack(m, [(.32, .38, -.38, .38, .16), (.36, .42, -.42, .42, .18), (.4, .42, -.42, .42, .18)], "#8f5c36", 5)
    t = Mesh("t")
    for i in range(8):       # woven rows, a little wider at the top
        z, w = .42 + i * .066, .87 + .016 * i
        line = [Vector((x, y, z + .033)) for x, y in rrect(w, w, .2, 5)]
        sweep(m, line, [(-.031, 0), (0, .026), (.031, 0), (0, -.02)], jitter(lin("#dba463" if i % 2 else "#c98f4e"), .04), side=(0, 0, 1), closed=True, grad=.04)
    rim = [Vector((x, y, .975)) for x, y in rrect(1.03, 1.03, .23, 6)]
    sweep(m, rim, [(-.045, -.03), (-.045, .025), (-.02, .05), (.02, .05), (.045, .025), (.045, -.03)], "#a8683c", side=(0, 0, 1), closed=True)
    for s in (-1, 1):
        for q in (-1, 1):
            m.tube([(s * .43, q * .43, .98), (s * .38, q * .38, 1.5), (s * .36, q * .36, 1.92)], .022, "#c98d55", seg=7)
    hoop(m, (0, 0, 1.92), .5, .026, GOLD, 'Z', 28, 6)
    for i, (x, y) in enumerate([(s * .53, q) for s in (-1, 1) for q in (-.2, .2)] + [(q, s * .53) for s in (-1, 1) for q in (-.2, .2)]):    # sandbags
        c = ["#f2637e", GOLD, "#6bb0ae", "#c9a6ff"][i % 4]
        m.lathe([(.03, -.02), (.075, .02), (.082, .09), (.05, .15), (.026, .165), (.04, .19)], c, loc=(x, y, .55), seg=12)
        hoop(m, (x, y, .715), .028, .009, "#fff3dc", 'Z', 8, 4)
        m.tube([(x, y, .72), (x * .97, y * .97, .96)], .007, "#fff3dc", seg=4)
    # burner
    m.lathe([(.05, 0), (.09, .03), (.09, .14), (.12, .2), (.1, .21)], GOLD, loc=(0, 0, 1.72), seg=14)
    m.tube([(-.36, 0, 1.92), (0, 0, 1.84), (.36, 0, 1.92)], .016, GOLD, seg=6)
    m.lathe([(.07, 0), (.075, .06), (.045, .16), (.005, .3)], "#ffb04a", loc=(0, 0, 1.93), seg=10, glow=True)
    # the envelope: sixteen gores, each bulging a little between its seams
    prof = [(.56, 2.1), (.74, 2.38), (.98, 2.72), (1.25, 3.1), (1.48, 3.5), (1.63, 3.9), (1.69, 4.3), (1.63, 4.7), (1.45, 5.07), (1.16, 5.38), (.8, 5.6), (.4, 5.73), (.03, 5.77)]
    G, sub = 16, 3
    for j in range(G):
        kind, col = ("roof", grey(.96)) if (j // 2) % 2 == 0 else (False, lin("#fff8ea"))
        for u in range(sub):
            a0, a1 = 2 * pi * (j + u / sub) / G, 2 * pi * (j + (u + 1) / sub) / G
            b0, b1 = 1 + .028 * sin(pi * u / sub), 1 + .028 * sin(pi * (u + 1) / sub)
            for q, ((r0, z0), (r1, z1)) in enumerate(zip(prof, prof[1:])):
                am = (a0 + a1) / 2
                k = (.86 + .14 * min(1, (z0 - 2.1) / 2.6))
                kd, c = (False, lin(GOLD)) if q == 0 else (kind, col)
                m.raw([(r0 * b0 * cos(a0), r0 * b0 * sin(a0), z0), (r0 * b1 * cos(a1), r0 * b1 * sin(a1), z0), (r1 * b1 * cos(a1), r1 * b1 * sin(a1), z1), (r1 * b0 * cos(a0), r1 * b0 * sin(a0), z1)], c * k, kd, (cos(am), sin(am), .5 if z0 > 4.3 else -.2))
    m.lathe([(.55, 0), (.56, -.01), (.56, .02)], "#8a5a35", loc=(0, 0, 2.11), seg=24, grad=0)
    hoop(m, (0, 0, 2.38), .755, .02, "#fff3dc", 'Z', 32, 5)
    for i in range(8):
        a = 2 * pi * i / 8 + pi / 8
        m.tube([(.5 * cos(a), .5 * sin(a), 1.93), (.57 * cos(a), .57 * sin(a), 2.12)], .011, "#fff3dc", seg=4)
    # bunting around its middle, and a knob on top
    N = 16
    P = lambda t: Vector((1.72 * cos(2 * pi * t / N), 1.72 * sin(2 * pi * t / N), 4.16 - .16 * math.sin(pi * (t % 1))))
    m.tube([P(i / 5) for i in range(N * 5 + 1)], .014, "#fff3dc", seg=4)
    for i in range(N):
        for t, c in ((i + .28, "#f2637e"), (i + .72, GOLD)):
            p, q = P(t - .11), P(t + .11)
            d = Vector((p.x, p.y, 0)).normalized() * .012
            m.raw([p + d, q + d, (p + q) / 2 + d - Vector((0, 0, .17))], lin(c), False, d); m.raw([p, q, (p + q) / 2 - Vector((0, 0, .17))], lin(c) * .8, False, -d)
    m.lathe([(.16, 0), (.15, .03), (.05, .06), (.02, .1)], GOLD, loc=(0, 0, 5.75), seg=16); m.ball(.05, (0, 0, 5.88), GOLD, sub=2)
    m.finish(ao=.3, reach=.6)


def build_rides():
    build_bike(); build_van(); build_train(); build_afloat(); build_balloon()
