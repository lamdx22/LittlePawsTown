# What makes a yard a garden: flowers along the fence, pots at the door, a bird bath, the washing, and wild flowers where
# nobody has dug yet. build_city.py runs this file inside its own names and calls build_garden(); all of it ends up in city.glb.
# src/core/yards.ts says where these things stand.

EARTH, CLAY = "#7a5236", "#d9794f"


def _border():
    """Two metres of flowers between a fence (behind) and a row of stones (in front); the full flowers take a colour."""
    m = Mesh("border")
    stack(m, [(.0, 1.0, -.36, .4, .05), (.09, .98, -.34, .4, .06), (.14, .9, -.2, .34, .08)], EARTH, 1)
    for i in range(9):
        x = -.92 + i * .23
        pebble(m, rnd.uniform(.115, .14), rnd.uniform(.085, .105), rnd.uniform(.12, .17), ["#c9bba2", "#bdb2a0", "#d0c0a0"][i % 3], "#efe6d2", (x, -.38 + rnd.uniform(-.02, .02), 0), 7, .1, rnd.uniform(0, 3))
    greens = [LEAF, "#6fb04a", LEAF_L]
    for i in range(8):    # leaves at the back, then a lower row
        tuft(m, (-.88 + i * .25, .2, .1), rnd.uniform(.3, .38), greens[i % 3], 5, lean=.55)
        tuft(m, (-.84 + i * .24, -.12, .1), rnd.uniform(.2, .25), greens[(i + 1) % 3], 5, lean=.8)
    for i, x in enumerate((-.78, -.36, .1, .52, .84)):    # tall ones that lean on the fence
        h, y, c = rnd.uniform(.62, .82), .22 + .05 * (i % 2), ["#a98be8", "#f6f0ff", "#a98be8", "#ffb3cc", "#a98be8"][i]
        m.tube([(x, y, .12), (x + .01, y, h * .6), (x + .02, y - .01, h)], .011, LEAF, seg=4, grad=0)
        m.lathe([(.012, h * .5), (.062, h * .56), (.058, h * .68), (.05, h * .82), (.03, h * .96), (.006, h * 1.05)], c, loc=(x + .015, y, 0), seg=6, grad=.2)
    for i, x in enumerate((-.6, -.14, .3, .7)):    # full flowers in the middle
        z = .4 + .05 * (i % 2)
        m.tube([(x, .04, .1), (x, .02, z)], .011, LEAF, seg=4, grad=0)
        double(m, (x, .02, z), .12, grey(1.0 if i % 2 else .92), tilt=(.38, x * .15), glow="roof")
    for i in range(8):    # and small ones over the stones
        x = -.86 + i * .245
        bloom(m, (x, -.24 + rnd.uniform(-.03, .03), .25 + rnd.uniform(0, .05)), .075, ["#fffaf0", "#ffd04f", "#fffaf0", "#ff9fbd"][i % 4], "#ffc93f" if i % 4 != 1 else "#c9803a", 6, (.45, 0), .2)
    m.finish(ao=.35, reach=.3)


def _wild():
    """A patch of meadow as large as a bed: it stands where the player may have one some day."""
    hues = [("#fffaf0", "#ffc93f"), ("#ffd04f", "#c9803a"), ("#ff9fbd", "#ffe08a"), ("#a98be8", "#ffe08a"), ("#ff8d72", "#ffe08a"), ("#7cb8f0", "#fff3c0")]
    for k, pick in enumerate(((0, 1, 2), (0, 3, 5), (4, 1, 0))):
        m = Mesh(f"wild{k}")
        spots = []
        for _ in range(500):
            p = (rnd.uniform(-.64, .64), rnd.uniform(-.64, .64))
            if p[0] ** 2 + p[1] ** 2 < .44 and all((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > .2 ** 2 for q in spots): spots.append(p)
        for i, (x, y) in enumerate(spots):
            tuft(m, (x, y, .0), rnd.uniform(.2, .3), [LEAF, "#7fbe50", LEAF_L][i % 3], 5, lean=.6, wide=.24)
            if i % 5 == 4: continue
            c, heart = hues[pick[(i * 7) % 3]]
            h = rnd.uniform(.24, .44)
            m.tube([(x, y, .02), (x + rnd.uniform(-.03, .03), y - .02, h)], .009, LEAF, seg=4, grad=0)
            bloom(m, (x, y - .02, h), rnd.uniform(.075, .1), c, heart, 6, (.42, rnd.uniform(-.2, .2)), .22)
        m.finish(ao=.25, reach=.3)


def _pot(m, x, y, r, h, color=CLAY):
    m.lathe([(r * .66, 0), (r * .72, .02), (r * .94, h * .78), (r * 1.1, h * .8), (r * 1.12, h * .98), (r * 1.0, h), (r * .9, h * .9)], color, loc=(x, y, 0), seg=16, grad=.14)
    m.cyl(r * .92, r * .92, .02, (x, y, h * .9), EARTH, seg=14, grad=0)


def _pots():
    m = Mesh("pots")    # three of them, for beside a door
    _pot(m, 0, .06, .24, .4)
    m.tube([(0, .06, .34), (0, .06, .62)], .024, "#8a5a35", seg=6)
    for z, r in ((.72, .23), (.98, .17), (1.17, .1)):    # a little tree cut into balls
        m.ball(r, (0, .06, z), "#63a848", sub=2, grad=.24)
        for i in range(5):
            a = i * 1.26 + z * 5
            bloom(m, (r * .92 * cos(a), .06 + r * .92 * sin(a), z + r * .3), .05, "#fffaf0", "#ffc93f", 5, (-sin(a) * .9, cos(a) * .9), .2)
    _pot(m, -.36, -.12, .17, .27, "#e8e0d0")
    for i in range(6):
        a = i * 1.05
        tuft(m, (-.36 + .07 * cos(a), -.12 + .07 * sin(a), .25), .15, [LEAF, LEAF_L][i % 2], 4)
        daisy(m, (-.36 + .1 * cos(a), -.12 + .1 * sin(a), .4 + .03 * (i % 2)), .075, grey(1.0 if i % 2 else .9), n=6, tilt=(.3 - .3 * sin(a), .3 * cos(a)), glow="roof")
    _pot(m, .32, -.16, .14, .22, "#8fb7c9")
    for i in range(7):
        a = i * .9
        m.tube([(.32, -.16, .2), (.32 + .05 * cos(a), -.16 + .05 * sin(a), .32), (.32 + .1 * cos(a), -.16 + .1 * sin(a), .44)], .008, LEAF_L, seg=4, smooth=2, grad=0)
        m.lathe([(.008, 0), (.026, .03), (.022, .08), (.004, .13)], "#a98be8", loc=(.32 + .1 * cos(a), -.16 + .1 * sin(a), .4), seg=6, grad=.1)
    m.finish(ao=.4, reach=.35)


def _birdbath():
    m = Mesh("birdbath")
    stone, pale = "#d8d2c6", "#ece7dc"
    m.lathe([(.27, 0), (.28, .05), (.2, .09), (.13, .14), (.1, .22), (.095, .42), (.12, .52), (.17, .56)], stone, seg=20, grad=.14)
    hoop(m, (0, 0, .33), .105, .022, pale, 'Z', 18, 6)
    m.lathe([(.12, .54), (.26, .58), (.37, .66), (.41, .72), (.4, .75), (.36, .74), (.31, .69), (.02, .66)], pale, seg=26, grad=.08)
    m.cyl(.345, .345, .012, (0, 0, .715), "#8fd3e6", seg=26, grad=0)
    for r in (.12, .22): hoop(m, (.07, -.05, .722), r, .005, "#d9f3fa", 'Z', 20, 3)
    # somebody is having a bath
    for x, y, z, k, turn, c, belly in ((-.12, .02, .8, 1.0, .5, "#5fa8d8", "#fff3dc"), (.36, .1, .83, .8, -2.2, "#ffb84f", "#fff6e4")):
        t = Mesh("t")
        t.ball(.085, (0, 0, 0), c, scale=(.92, 1.12, .95), sub=2, grad=.08); t.ball(.06, (0, -.045, -.012), belly, scale=(.95, .8, .95), sub=2, grad=0)
        t.ball(.058, (0, -.05, .085), c, sub=2, grad=0)
        t.lathe([(.016, 0), (.012, .018), (.002, .04)], "#f28c38", loc=(0, -.1, .08), rot=(pi / 2, 0, 0), seg=6, grad=0)
        for s in (-1, 1):
            t.ball(.0095, (s * .03, -.1, .1), "#3a2a26", sub=1, grad=0); t.ball(.05, (s * .075, .015, .01), lin(c) * .85, scale=(.3, 1.1, .7), sub=1, grad=0)
        t.box((.045, .1, .014), (0, .115, .02), lin(c) * .85, bevel=.005, seg=1, rot=(.35, 0, 0), grad=0)
        merge(m, t, T((x, y, z), (0, 0, turn), (k, k, k)))
    for i in range(6):
        a = i * 1.05
        tuft(m, (.3 * cos(a), .3 * sin(a), 0), .16, [LEAF, LEAF_L][i % 2], 5)
        if i % 2: bloom(m, (.36 * cos(a), .36 * sin(a) - .03, .17), .06, ["#fffaf0", "#ff9fbd", "#ffd04f"][i // 2], "#ffc93f", 6, (.4, 0), .2)
    m.finish(ao=.4, reach=.35)


def _clothesline():
    m = Mesh("clothesline")    # 2.6 from post to post
    W, H = 1.3, 1.52
    for s in (-1, 1):
        post(m, s * W, 0, 0, H, .045, CREAMY, GOLD)
        m.tube([(s * W, -.22, H - .1), (s * W, .22, H - .1)], .028, CREAMY, seg=8)
        for k in range(4): tuft(m, (s * W + .1 * cos(k * 1.6), .1 * sin(k * 1.6), 0), .15, [LEAF, LEAF_L][k % 2], 5)
    sag = lambda x, d=.13: H - .08 - d * (1 - (x / W) ** 2)
    m.tube([(x * W / 6, 0, sag(x * W / 6)) for x in range(-6, 7)], .009, "#fff6e4", seg=5, grad=0)
    def cloth(x, pts, c, thick=.022, tilt=.0):
        z = sag(x)
        m.poly(pts, thick, c, (x, 0, z), rot=(.07, tilt, 0), bevel=.006, grad=.1)
        for e in (min(p[0] for p in pts if p[1] > -.03) + .04, max(p[0] for p in pts if p[1] > -.03) - .04):
            m.box((.024, .045, .08), (x + e, 0, z + .005), "#d9a163", bevel=.006, seg=1, grad=0)
    shirt = [(-.13, 0), (.13, 0), (.27, -.12), (.2, -.21), (.145, -.17), (.155, -.42), (-.155, -.42), (-.145, -.17), (-.2, -.21), (-.27, -.12)]
    cloth(-.86, shirt, "#fff6ec", tilt=.05)
    for q in (.13, .22, .31): m.box((.3, .03, .035), (-.86 - q * .05, -.004 + q * .07, sag(-.86) - q - .03), "#e2604c", bevel=.004, seg=1, rot=(.07, .05, 0), grad=0)
    cloth(-.28, [(-.21, 0), (.21, 0), (.21, -.56), (-.21, -.56)], "#8fc9e0")
    for q in (.44, .5): m.box((.425, .03, .022), (-.28, q * .07 - .004, sag(-.28) - q), "#fff6ec", bevel=.004, seg=1, rot=(.07, 0, 0), grad=0)
    cloth(.2, [(-.075, 0), (.075, 0), (.075, -.2), (.16, -.28), (.11, -.35), (-.02, -.3), (-.075, -.2)], "#ffd04f"); cloth(.43, [(-.075, 0), (.075, 0), (.075, -.2), (.16, -.28), (.11, -.35), (-.02, -.3), (-.075, -.2)], "#ffd04f")
    cloth(.88, [(-.12, 0), (.12, 0), (.11, -.17), (.27, -.52), (-.27, -.52), (-.11, -.17)], "#f28fae", tilt=-.05)
    for i in range(4): m.ball(.024, (.74 + i * .095, .012, sag(.88) - .42 + .03 * (i % 2)), "#fff6ec", scale=(1, 1, 1), sub=1, grad=0)
    # a basket for the pegs
    basket(m, .42, .32, .2, (.45, -.42, 0))
    m.ball(.14, (.42, -.42, .2), "#fff6ec", scale=(1, .8, .5), sub=2, grad=.08); m.ball(.1, (.53, -.4, .21), "#8fc9e0", scale=(1, .8, .5), sub=2, grad=.08)
    m.finish(ao=.35, reach=.35)


def build_garden():
    _border(); _wild(); _pots(); _birdbath(); _clothesline()
