# What fills the player's own yard: a swing seat, hydrangeas, a trellis with roses, sunflowers, a wheelbarrow in flower, a lily
# pond, and lights on a string. build_city.py runs this file inside its own names and calls build_nook() last of all, so that
# the random numbers of the other models stay as they are. src/core/yards.ts and src/modules/farm/data.ts say where they stand.


def _swing():
    """A swinging sofa under a striped roof; the roof and the seat take a colour."""
    m = Mesh("swing")    # 1.5 wide
    W = .72
    for s in (-1, 1):
        for y in (-.44, .4):
            m.tube([(s * W, y, 0), (s * W, y * .16, 1.42)], [.036, .03], CREAMY, seg=8, grad=.1)
            m.ball(.05, (s * W, y, .03), CREAMY, scale=(1, 1, .7), sub=1, grad=0)
        m.tube([(s * W, -.36, .36), (s * W, .33, .36)], .022, CREAMY, seg=6)
        m.ball(.055, (s * W, 0, 1.44), GOLD, sub=2, grad=.08)
        for y in (-.2, .17):    # what it hangs on
            m.tube([(s * .6, y * .2, 1.4), (s * .6, y, .5)], .011, "#c9a36a", seg=5, grad=0)
        m.box((.06, .5, .045), (s * .6, -.01, .66), WOOD_L, bevel=.018, seg=2, rot=(.05, 0, 0))
        m.tube([(s * .6, -.22, .66), (s * .6, -.23, .43)], .02, WOOD_L, seg=6)
    m.tube([(-W - .06, 0, 1.42), (W + .06, 0, 1.42)], .036, CREAMY, seg=8)
    for i in range(4): m.box((1.22, .1, .035), (0, -.2 + i * .125, .42), jitter(lin(WOOD_L), .07), bevel=.012, seg=1, grad=.05)
    for i in range(3): m.box((1.22, .03, .1), (0, .225 + i * .022, .56 + i * .13), jitter(lin(WOOD_L), .07), bevel=.012, seg=1, rot=(-.18, 0, 0), grad=.05)
    cushion(m, 1.12, .44, .12, (0, -.03, .44), grey(.98), glow="roof")
    for s in (-1, 1):
        m.ball(.17, (s * .36, .13, .68), "#fff6e4" if s < 0 else "#ffd98a", scale=(1.05, .42, .95), rot=(-.25, s * .18, 0), sub=2, grad=.1)
        m.ball(.035, (s * .36, .05, .69), "#f28fae" if s < 0 else "#fff6e4", scale=(1, .5, 1), sub=1, grad=0)
    canopy_arc(m, 1.02, 1.66, 1.42, .2, 7, grey(.96), along='X', drop=.15, steps=6)
    m.finish(ao=.4, reach=.4)


def _hydrangea():
    """A round bush with heads as large as a hat; the heads take a colour."""
    m = Mesh("hydrangea")
    for x, y, r in ((0, .04, .36), (-.27, -.02, .27), (.28, 0, .28)): m.ball(r, (x, y, r * .82), "#3f8a42", scale=(1.05, 1, .92), sub=2, bump=.12, grad=.3)
    greens = ["#5da349", "#6fb04a", "#4c9445"]
    for i in range(26):    # leaves that look out all around
        a, up = i * 2.4, .12 + .5 * ((i * 7) % 26) / 26
        x, y = (.46 - .24 * up) * cos(a), (.36 - .2 * up) * sin(a)
        tuft(m, (x, y, up), .2, greens[i % 3], 4, lean=.85, wide=.42)
    heads = [(0, -.1, .72, .18), (-.27, -.14, .56, .165), (.27, -.16, .58, .17), (-.42, .06, .4, .14), (.45, .04, .42, .145), (-.12, -.34, .37, .15), (.18, -.36, .34, .14), (-.16, .18, .7, .15), (.2, .2, .68, .15), (-.38, -.25, .3, .12)]
    for i, (x, y, z, r) in enumerate(heads):
        tone = .9 + .09 * (i % 3) / 2
        m.ball(r * .9, (x, y, z), grey(tone * .78), sub=2, scale=(1.06, 1.06, .86), grad=.22, glow="roof")
        for j in range(17):    # small flowers, laid over the ball
            h = 1 - 1.35 * (j + .5) / 17
            a, q = j * 2.4 + i, math.sqrt(max(0, 1 - h * h))
            d = Vector((q * cos(a), q * sin(a), h))
            p = Vector((x, y, z)) + Vector((d.x * r * 1.02, d.y * r * 1.02, d.z * r * .88))
            u = d.cross(Vector((0, .3, 1))).normalized(); v = d.cross(u)
            k, c = r * .36, grey(min(1, tone * (1.02 if j % 2 else .93)))
            for t in range(2):    # two petals across, two along
                e, f = (u, v) if t else (v, u)
                m.raw([p - e * k, p + f * k * .42 + d * .008, p + e * k, p - f * k * .42 + d * .008], c, "roof", d)
    m.finish(ao=.4, reach=.35)


def _trellis():
    """White lattice with roses that climb over it, out of a wooden box; the roses take a colour."""
    m = Mesh("trellis")    # 1.5 wide
    m.box((1.42, .32, .28), (0, 0, .15), WOOD_L, bevel=.025)
    for z in (.08, .22): m.box((1.46, .36, .035), (0, 0, z), WOOD, bevel=.01, seg=1)
    m.box((1.32, .24, .03), (0, 0, .29), EARTH, bevel=0)
    for s in (-1, 1): post(m, s * .7, .06, 0, 1.52, .036, CREAMY, CREAMY)
    top = lambda x: 1.46 + .24 * (1 - (x / .7) ** 2)
    m.tube([(x * .1, .06, top(x * .1)) for x in range(-7, 8)], .032, CREAMY, seg=7)
    for k in (-1, 1):
        for i in range(-6, 7):
            pts = []
            for j in range(23):    # a slat, cut off where the frame ends
                z = .32 + j * .06
                x = i * .22 + k * (z - .9)
                if abs(x) <= .69 and z <= top(x): pts.append((x, .06 + k * .008, z))
            if len(pts) > 2:
                a, b = Vector(pts[0]), Vector(pts[-1])
                m.box(((b - a).length, .014, .026), (a + b) / 2, "#fffaf0", rot=(0, -math.atan2(b.z - a.z, b.x - a.x), 0), bevel=0, grad=.03)
    vines = [[(-.52, 0, .3), (-.6, -.03, .7), (-.42, -.02, 1.1), (-.5, -.03, 1.42), (-.2, -.03, 1.66)], [(.5, 0, .3), (.4, -.03, .66), (.58, -.02, 1.02), (.45, -.03, 1.4), (.12, -.03, 1.7)], [(-.05, 0, .3), (.08, -.03, .62), (-.1, -.03, .92)]]
    greens = [LEAF, "#6fb04a", LEAF_L]
    n = 0
    for w in vines:
        line = _curve(w, 5)
        m.tube(line, .014, "#6b7a3a", seg=5, grad=0)
        for i, p in enumerate(line):
            n += 1
            tuft(m, p + Vector((rnd.uniform(-.06, .06), -.03, -.04)), rnd.uniform(.15, .2), greens[n % 3], 5, lean=1.1, wide=.4)
            if n % 3 == 1: double(m, p + Vector((rnd.uniform(-.12, .12), -.1, rnd.uniform(-.03, .07))), rnd.uniform(.085, .115), grey(1.0 if n % 2 else .9), tilt=(1.0, rnd.uniform(-.5, .5)), glow="roof")
    for i in range(7): tuft(m, (-.58 + i * .195, -.06, .29), .19, greens[i % 3], 5, lean=1.1)
    for i in range(6): daisy(m, (-.5 + i * .2, -.17, .38 + .04 * (i % 2)), .065, "#fffaf0", tilt=(.7, 0))
    m.finish(ao=.4, reach=.35)


def _sunflowers():
    """Seven of them, the tall ones at the back; they look at us."""
    m = Mesh("sunflowers")    # 1.4 wide
    for i, (x, y, h, r) in enumerate(((-.5, .14, 1.42, .2), (-.06, .2, 1.66, .23), (.42, .14, 1.5, .21), (-.28, -.08, 1.08, .19), (.2, -.06, 1.18, .2), (.6, -.1, .86, .16), (-.62, -.12, .78, .15))):
        lean = .05 * (-1) ** i
        stem = _curve([(x, y, 0), (x + lean, y, h * .5), (x + lean * .4, y - .05, h)], 4)
        m.tube(stem, .02, "#5f9a3c", seg=6, grad=.05)
        for j in range(4):    # leaves like hearts, by turns left and right
            t, s = .2 + j * .18, 1 if (i + j) % 2 else -1
            p, w = Vector((x + lean * t, y - .01, h * t)), .1 + .03 * (j % 2)
            a, b = p + Vector((s * w * 1.1, -.05, w * .55)), p + Vector((s * w * 2.1, -.08, w * .1))
            c = jitter(lin(["#6fb04a", "#5da349"][j % 2]), .1)
            for o in (Vector((0, -.05, -.07)), Vector((0, .05, .07))): m.raw([p, a + o * 1.3, b], c * (1 if o.z > 0 else .88), False, (0, -.5, 1))
        head, tilt = Vector((x + lean * .4, y - .07, h + .02)), (1.05, lean * 3)
        M = T(head, (tilt[0], tilt[1], 0))
        for rnd_, (n, q, c) in enumerate(((13, 1.0, "#ffb62e"), (13, .84, "#ffd04f"))):
            for j in range(n):
                a = 2 * pi * (j + .5 * rnd_) / n
                u, v = Vector((cos(a), sin(a), 0)), Vector((-sin(a), cos(a), 0))
                m.raw([M @ (u * r * .4), M @ (u * r * q * .75 - v * r * .17 + Vector((0, 0, .012))), M @ (u * r * q), M @ (u * r * q * .75 + v * r * .17 + Vector((0, 0, .012)))], lin(c) * rnd.uniform(.93, 1.05), False, M.to_3x3() @ Vector((0, 0, 1)))
        m.lathe([(r * .1, -.05), (r * .46, -.03), (r * .5, .012)], "#5f9a3c", loc=head, rot=(tilt[0], tilt[1], 0), seg=10, grad=0)
        m.lathe([(r * .47, .01), (r * .44, .04), (r * .28, .055), (0.004, .045)], "#7a4a28", loc=head, rot=(tilt[0], tilt[1], 0), seg=12, grad=0, color2="#a5672f")
    for i in range(10): tuft(m, (-.62 + i * .14, -.1 + .14 * (i % 3), 0), rnd.uniform(.2, .28), [LEAF, LEAF_L][i % 2], 5)
    m.finish(ao=.3, reach=.35)


def _barrow():
    """A wheelbarrow that is let out to flowers; its box takes a colour, and so do the full flowers."""
    m = Mesh("barrow")    # it looks to the left, 1.5 long
    t = Mesh("t")
    tyre(t, 0, 0, 0, .19, .075, "#e8b04a", n=22)
    spokes(t, (0, 0, 0), .03, .15, 8, .009, "#e8b04a")
    t.ball(.035, (0, 0, 0), GOLD, scale=(1.6, 1, 1), sub=1, grad=0)
    merge(m, t, T((-.58, 0, .19), (0, 0, pi / 2)))
    for s in (-1, 1):
        m.tube([(-.6, s * .06, .2), (-.3, s * .17, .27), (.3, s * .22, .36), (.78, s * .25, .46)], .024, WOOD_L, seg=7, smooth=3)
        m.tube([(.62, s * .24, .43), (.8, s * .255, .465)], .032, "#5f8f9a", seg=7)
        m.tube([(.22, s * .2, .34), (.34, s * .22, 0)], .022, WOOD, seg=6)
    m.tube([(.31, -.21, .1), (.31, .21, .1)], .016, WOOD, seg=5)
    stack(m, [(.3, .3, -.17, .17, .06), (.44, .37, -.23, .23, .07), (.6, .43, -.29, .29, .08)], grey(.95), 4, (-.06, 0, 0), glow="wall")
    rim = [(-.06 + x, y, .6) for x, y in rrect(.88, .6, .085, 4)]
    sweep(m, rim, [(-.022, -.022), (-.022, .022), (.022, .022), (.022, -.022)], "#fff6e4", side=(0, 0, 1), closed=True)
    m.box((.76, .48, .02), (-.06, 0, .585), EARTH, bevel=0, grad=0)
    greens = [LEAF, "#6fb04a", LEAF_L]
    for i in range(14): tuft(m, (-.4 + .115 * (i % 7), -.14 + .26 * (i // 7), .58), rnd.uniform(.2, .27), greens[i % 3], 5, lean=.8)
    for i, (x, y, z) in enumerate(((-.34, -.14, .8), (-.1, -.18, .84), (.16, -.15, .8), (-.22, .08, .94), (.04, .1, .97), (.26, .08, .88))): double(m, (x, y, z), .12, grey(1.0 if i % 2 else .9), tilt=(.5, x * .5), glow="roof")
    for i in range(9): daisy(m, (-.42 + i * .092, -.25 + .03 * (i % 2), .7 + .05 * (i % 3)), .062, ["#fffaf0", "#ffd04f"][i % 2], tilt=(.8, 0))
    for i in range(5):    # some hang over the edge
        x = -.36 + i * .16
        m.tube([(x, -.27, .62), (x, -.35, .55), (x + .02, -.36, .4 - .05 * (i % 2))], .01, LEAF, seg=4, smooth=2, grad=0)
        for j in range(3): m.ball(.03, (x + .01 + .02 * (j % 2), -.365, .56 - j * .06), greens[j], scale=(1.2, .6, 1), sub=1, grad=0)
    m.finish(ao=.4, reach=.35)


def _lilypond():
    """A little pond in a ring of stones, with lilies, reeds, and somebody who lives there."""
    m = Mesh("lilypond")    # 1.6 wide, 1.3 deep
    A, B = .62, .48
    m.lathe([(1.3, 0), (1.2, .035), (1.04, .06), (.98, .05)], "#8a6a45", seg=26, scale=(A, B, 1), grad=.05)
    m.lathe([(1.0, .045), (.004, .046)], "#5fb7cf", seg=26, scale=(A, B, 1), grad=0)
    m.lathe([(.62, .05), (.004, .051)], "#4aa3c4", seg=22, loc=(.03, .03, 0), scale=(A, B, 1), grad=0)
    for r in (.2, .3): hoop(m, (.2, -.14, .056), r * .5, .005, "#c9eef6", 'Z', 20, 3, oval=(1, .8))
    for i in range(17):
        a = 2 * pi * i / 17 + rnd.uniform(-.05, .05)
        pebble(m, rnd.uniform(.12, .16), rnd.uniform(.1, .125), rnd.uniform(.13, .2), ["#c9bba2", "#b9b0a2", "#d6c8ab", "#aeb0a8"][i % 4], "#f1e9d8", ((A + .1) * cos(a), (B + .1) * sin(a), 0), 8, .12, a)
    pads = [(-.26, .06, .17, .4), (-.02, .2, .13, 2.2), (.3, .12, .15, 4.0), (-.1, -.2, .12, 5.2)]
    for i, (x, y, r, turn) in enumerate(pads):
        pts = [Vector((x, y, .064))] + [Vector((x + r * cos(turn + .25 + 5.8 * j / 14), y + r * sin(turn + .25 + 5.8 * j / 14), .066)) for j in range(15)]
        for p, q in zip(pts[1:], pts[2:]): m.raw([pts[0], p, q], lin(["#6fb04a", "#5da349"][i % 2]), False, (0, 0, 1))
    double(m, (-.3, .08, .09), .12, "#ffb3cc", heart="#ffd04f"); double(m, (.33, .14, .085), .095, "#fff3f6", heart="#ffd04f")
    # the frog
    g = "#7cc255"
    m.ball(.075, (-.09, -.2, .12), g, scale=(1, 1.1, .85), sub=2, grad=.12); m.ball(.05, (-.09, -.25, .105), "#e9f5c8", scale=(1, .6, .8), sub=1, grad=0)
    for s in (-1, 1):
        m.ball(.026, (-.09 + s * .037, -.225, .185), g, sub=1, grad=0); m.ball(.012, (-.09 + s * .039, -.247, .19), "#3a2a26", sub=1, grad=0)
        m.ball(.035, (-.09 + s * .075, -.19, .09), g, scale=(.8, 1.3, .7), sub=1, grad=0)
    for i in range(7):    # reeds in the corner at the back
        x, y, h = .44 + .035 * (i % 3), .34 + .04 * (i // 3), rnd.uniform(.55, .9)
        m.tube([(x, y, .02), (x + rnd.uniform(-.04, .04), y, h * .6), (x + rnd.uniform(-.09, .09), y - .02, h)], [.011, .009, .005], [LEAF, LEAF_L][i % 2], seg=4, grad=0)
        if i % 2: m.lathe([(.006, 0), (.026, .02), (.026, .13), (.006, .15)], "#8a5a35", loc=(x, y, h * .8), seg=7, grad=.1)
    for i in range(9):
        a = i * .7 + .3
        p = ((A + .26) * cos(a), (B + .24) * sin(a), 0)
        tuft(m, p, rnd.uniform(.15, .2), [LEAF, LEAF_L, "#6fb04a"][i % 3], 5)
        if i % 2: bloom(m, (p[0], p[1] - .03, .19), .065, ["#fffaf0", "#ffd04f", "#a98be8", "#ff9fbd"][i // 2 % 4], "#ffc93f", 6, (.4, 0), .2)
    m.finish(ao=.35, reach=.3)


def _lights():
    """Small lamps on a string between two posts; they shine in the evening."""
    m = Mesh("lights")    # 3 from post to post
    W, H = 1.5, 2.05
    for s in (-1, 1):
        post(m, s * W, 0, 0, H, .042, WOOD_L, GOLD)
        for k in range(5): tuft(m, (s * W + .1 * cos(k * 1.3), .1 * sin(k * 1.3), 0), .17, [LEAF, LEAF_L][k % 2], 5)
        for j in range(10):    # ivy around the foot
            a = j * 1.1
            m.ball(.045, (s * W + .055 * cos(a), .055 * sin(a), .12 + j * .09), [LEAF, "#6fb04a"][j % 2], scale=(1.2, 1.2, .7), sub=1, grad=0)
    sag = lambda x: H - .04 - .34 * (1 - (x / W) ** 2)
    m.tube([(x * W / 9, 0, sag(x * W / 9)) for x in range(-9, 10)], .016, "#5f4a3a", seg=5, grad=0)
    for i in range(7):
        x = -W + W * 2 * (i + 1) / 8
        z = sag(x)
        m.cyl(.036, .044, .06, (x, 0, z - .07), "#5f4a3a", seg=7, grad=0)
        m.ball(.088, (x, 0, z - .14), ["#ffd976", "#ffab8f", "#fff0b8"][i % 3], scale=(1, 1, 1.15), sub=2, grad=0, glow=True)
    m.finish(ao=.3, reach=.3)


def build_nook():
    _swing(); _hydrangea(); _trellis(); _sunflowers(); _barrow(); _lilypond(); _lights()
