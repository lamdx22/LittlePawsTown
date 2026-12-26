# Who the player can be, besides the cat: five children with a face, clothes and something on the head of their own.
# Builds them into tools/art/heroes.raw.glb; `npm run art:pack-heroes` compresses that to src/assets/heroes.glb.
#
# They are put together like everybody else in town: this script borrows the body, the limbs and the clothes of build_folk.py
# and works in its own scene, "LittlePawsHeroes". The cat itself stays in build_folk.py.

import bpy, math, os

ROOT = globals().get("LPT_ROOT") or os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
FOLK = {"__name__": "lpt_folk", "__file__": os.path.join(ROOT, "tools", "art", "build_folk.py"), "LPT_ROOT": ROOT, "LPT_RUN": False}
exec(compile(open(FOLK["__file__"], encoding="utf8").read(), "build_folk.py", "exec"), FOLK)
globals().update({k: FOLK[k] for k in ("Mesh", "Head", "Vector", "Matrix", "T", "merge", "fl", "lin", "ss", "mix", "eye", "smile", "tuft", "whiskers", "ear_cone", "bow", "animal", "DARK",
                                        "wear_overalls", "wear_dress", "tail_puff", "tail_ringed")})
OUT = os.path.join(ROOT, "tools", "art", "heroes.raw.glb")
pi, sin, cos = math.pi, math.sin, math.cos


def blush(m, h, s, el=-.3, color="#f7a08f", az=.84, r=.056):
    m.ball(r, h.on(s * az, el, -.006), color, scale=(1, .3, .6), rot=(0, 0, s * az), sub=2, grad=0)


# ─────────────────────────────── clothes ───────────────────────────────
def wear_scarfed(m, c):
    """Dungarees, and a kerchief knotted at the back."""
    wear_overalls(m, c)
    for i in range(18):
        a = 2 * pi * i / 18
        m.ball(.045, m.at(a, .425, .016), c["scarf"], scale=(1.1, 1, .8), sub=2)
    # its point hangs over the bib
    for k, (z, w) in enumerate(((.385, .115), (.35, .088), (.318, .06), (.292, .032))):
        m.ball(w, m.at(0, z, .03), c["scarf"], scale=(1, .28, .42), rot=(.15, 0, 0), sub=2)
    for az, z in ((-.24, .375), (.22, .38), (0, .345)):
        m.ball(.012, m.at(az, z, .062), "#fff6e0", scale=(1, .5, 1), sub=1, grad=0)


def wear_hoodie(m, c):
    """A soft jumper with a hood down the back, a pocket for both paws, and strings."""
    m.shell(-.07, .46, c["a"], .02, n=8)
    m.shell(-.085, -.03, c["b"], .026, n=2)
    for i in range(15):
        a = pi + (i - 7) * .2
        m.ball(.072, m.at(a, .4 - abs(i - 7) * .002, .03 + .02 * cos((i - 7) * .2)), c["a"], scale=(1, .9, .95), sub=2)
    m.ball(.15, m.at(pi, .33, .02), c["a"], scale=(1.05, .55, .85), sub=3)
    m.ball(.105, m.at(pi, .375, .05), c["b"], scale=(1.05, .55, .7), sub=2)
    m.box((.23, .03, .11), m.at(0, .09, .03), c["b"], rot=(.02, 0, 0), bevel=.02)
    for s in (-1, 1):
        m.tube([m.at(s * .3, .41, .035), m.at(s * .3, .35, .05), m.at(s * .34, .28, .045)], .009, c["t"], seg=5, smooth=2)
        m.ball(.016, m.at(s * .34, .27, .045), c["t"], sub=1)
    # a leaf sewn on
    m.ball(.045, m.at(-.42, .3, .034), c["t"], scale=(.62, .3, 1), rot=(0, .5, -.42), sub=2)


# ─────────────────────────────── faces ───────────────────────────────
def face_puppy(m, e, c):
    """A little shiba, always about to run off: cream cheeks, folded ears, flying goggles."""
    h = Head(m, .405, .355, .325, .16)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], ss(.06, -.2, p.z - abs(p.x) * .22) * ss(-.1, .3, -p.y)))
    m.ball(.128, h.on(0, -.28, -.018), c["light"], scale=(1.12, 1.05, .8), sub=3)
    m.ball(.046, h.on(0, -.12, .088), DARK, scale=(1.3, .85, .85), sub=3)
    m.ball(.012, h.on(0, -.08, .118) + Vector((-.015, 0, .013)), "#ffffff", sub=1, grad=0)
    smile(m, h, -.4, .088, .072, open_=True)
    m.ball(.04, h.on(0, -.53, .092), "#f0868f", scale=(.85, .45, 1.1), sub=2, grad=.05)
    for s in (-1, 1):
        # one ear stands up, the other has not decided yet
        if s < 0:
            ear_cone(m, h, s, c["fur"], "#ffe3c8", (.165, .29), (.5, .76), .36)
        else:
            p = h.on(.5 * 1.5, .76, -.05)
            m.ball(.15, p + Vector((.05, 0, .09)), c["fur"], scale=(.98, .52, 1.0), rot=(0, .4, 0), sub=3)
            m.ball(.128, p + Vector((.105, -.085, .11)), c["dark"], scale=(.92, .42, 1.0), rot=(.42, .55, 0), sub=3)
        eye(e, h.on(s * .47, .0, -.008), s * .47, "#8a5426", .084, s)
        m.ball(.036, h.on(s * .4, .42, .003), c["light"], scale=(1.25, .5, .72), rot=(0, s * .2, s * .4), sub=2)
        blush(m, h, s, -.27, "#f79a7c")
    # goggles, pushed up
    g = Mesh("goggles")
    for s in (-1, 1):
        ring = [Vector((s * .098 + cos(a) * .088, -.012 * cos(a) * s, sin(a) * .078)) for a in [2 * pi * i / 18 for i in range(19)]]
        g.tube(ring, .021, "#8a5a3c", seg=7, grad=.05)
        g.ball(.082, (s * .098, .01, 0), "#8fd8ee", scale=(1, .3, .88), sub=3, grad=.35)
        g.ball(.02, (s * .098 - .03, -.016, .03), "#ffffff", scale=(1.3, .4, .8), rot=(0, .6, 0), sub=1, grad=0)
    g.box((.05, .03, .028), (0, -.01, 0), "#e0ac3c", bevel=.008)
    merge(m, g, T(h.on(0, .74, .03), (-.72, 0, 0)))
    band = [h.on(s * a, .68 - (a - .5) * .16, .012) for s, a in [(-1, 3.2), (-1, 2.4), (-1, 1.8), (-1, 1.2), (-1, .62)]]
    m.tube(band, .024, "#5a4a5e", seg=6, smooth=3, grad=0)
    m.tube([Vector((-p.x, p.y, p.z)) for p in band], .024, "#5a4a5e", seg=6, smooth=3, grad=0)
    return h.on(0, 0, -.03)


def face_rabbit(m, e, c):
    """Caramel, with two long ears that hang down and a big bow between them."""
    h = Head(m, .38, .345, .335, .18)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], max(ss(.05, -.35, p.z) * ss(.0, .45, -p.y), ss(.2, .06, abs(p.x)) * ss(.1, .3, -p.y) * .85)))
    m.ball(.108, h.on(0, -.31, -.045), c["light"], scale=(1.35, .8, .85), sub=3)
    m.ball(.029, h.on(0, -.16, .032), "#e87f8f", scale=(1.3, .8, .9), sub=2)
    smile(m, h, -.36, .047, .055)
    m.box((.046, .02, .042), h.on(0, -.5, .036), "#ffffff", bevel=.008)
    for s in (-1, 1):
        m.tube([(s * .12, .03, h.up + .27), (s * .22, .03, h.up + .345), (s * .33, .025, h.up + .33), (s * .415, .01, h.up + .22), (s * .452, -.015, h.up + .03), (s * .452, -.03, h.up - .12), (s * .435, -.04, h.up - .23)], [.07, .092, .102, .11, .113, .1, .06], c["fur"], seg=14, smooth=5, grad=.06)
        m.ball(.066, (s * .468, -.105, h.up - .03), "#f3b3ac", scale=(.72, .5, 2.1), rot=(.05, s * .02, 0), sub=3)
        m.ball(.062, (s * .438, -.045, h.up - .235), c["light"], scale=(1, .9, .85), sub=2)
        eye(e, h.on(s * .46, -.02, -.008), s * .46, "#4f9a72", .084, s, lash=True)
        m.ball(.026, h.on(s * .4, .36, .002), c["dark"], scale=(1.3, .4, .36), rot=(0, s * .2, s * .4), sub=1)
        blush(m, h, s, -.36, "#f59a96")
    tuft(m, h.on(0, 1.05, -.01), c["fur"], 3, .06)
    b = Mesh("bow")
    for s in (-1, 1):
        b.ball(.125, (s * .115, 0, .015), c["b"], scale=(1.05, .42, .78), rot=(0, -s * .3, 0), sub=3, grad=.12)
        b.ball(.05, (s * .1, -.045, .01), c["bow"], scale=(1.1, .3, .62), rot=(0, -s * .3, 0), sub=2, grad=0)
        for x, z in ((.16, .06), (.19, -.02), (.08, .055)):
            b.ball(.012, (s * x, -.052, z), "#ffffff", scale=(1, .5, 1), sub=1, grad=0)
    b.ball(.05, (0, -.02, .01), c["bow"], scale=(.9, .8, 1.1), sub=2)
    merge(m, b, T(h.on(.0, 1.12, .07), (-.25, .0, 0)))
    return h.on(0, 0, -.03)


def face_panda(m, e, c):
    """Black around the eyes and calm all through, with a sprig of bamboo behind the ear."""
    h = Head(m, .43, .37, .34, .15)

    def patch(p):
        front = ss(.05, .3, -p.y)
        x, z = abs(p.x) - .49, p.z + .06
        u, v = x * .86 + z * .5, -x * .5 + z * .86          # leaning outwards and down
        return mix(c["fur"], c["dark"], ss(1.1, .88, math.hypot(u / .33, v / .42)) * front)
    h.skin(c["fur"], patch)
    m.ball(.12, h.on(0, -.3, -.04), "#ffffff", scale=(1.25, .85, .82), sub=3)
    m.ball(.042, h.on(0, -.15, .055), DARK, scale=(1.35, .8, .8), sub=2)
    m.ball(.011, h.on(0, -.11, .082) + Vector((-.014, 0, .01)), "#ffffff", sub=1, grad=0)
    smile(m, h, -.36, .066, .066)
    for s in (-1, 1):
        m.ball(.128, h.on(s * .78, .82, .035), c["dark"], scale=(1, .6, 1), sub=3)
        m.ball(.075, h.on(s * .78, .82, .045) + Vector((0, -.055, 0)), "#6a5a6c", scale=(1, .45, 1), sub=2)
        eye(e, h.on(s * .46, .0, -.002), s * .46, "#6f8fd8", .076, s)
        blush(m, h, s, -.36, "#f8a7a8", .9, .062)
    # bamboo
    a = h.on(1.05, .74, .02)
    m.tube([a + Vector((-.1, -.02, -.02)), a + Vector((.02, -.05, .07)), a + Vector((.1, -.06, .2))], [.018, .017, .012], "#7fae46", seg=7, smooth=3)
    m.ball(.023, a + Vector((.02, -.05, .07)), "#5f8f38", scale=(1, 1, .5), sub=1)
    for (x, z, r) in ((.13, .25, .5), (.03, .22, -.45), (.17, .14, 1.35), (.06, .3, .02)):
        m.ball(.082, a + Vector((x, -.065, z)), "#8fc552", scale=(.3, .16, 1.15), rot=(0, r, 0), sub=2)
    return h.on(0, 0, -.03)


def face_redpanda(m, e, c):
    """Russet, with white brows and cheeks like two brush strokes, under the cap of an acorn."""
    h = Head(m, .41, .35, .32, .17)

    def mask(p):
        front, x, z = ss(.0, .32, -p.y), abs(p.x), p.z
        brow = ss(1.1, .8, math.hypot((x - .4) / .2, (z - .34) / .12))
        cheek = ss(1.1, .8, math.hypot((x - .78) / .3, (z + .2) / .24))
        muzzle = ss(1.15, .85, math.hypot(x / .3, (z + .38) / .28))
        tear = ss(1.1, .75, math.hypot((x - .47 - (z + .2) * -.12) / .1, (z + .28) / .32))
        return mix(c["fur"], c["light"], max(brow, cheek, muzzle) * front).lerp(lin(c["dark"]), tear * front * .85)
    h.skin(c["fur"], mask)
    m.ball(.108, h.on(0, -.3, -.012), c["light"], scale=(1.15, 1.0, .8), sub=3)
    m.ball(.04, h.on(0, -.16, .082), DARK, scale=(1.25, .85, .85), sub=2)
    m.ball(.011, h.on(0, -.12, .108) + Vector((-.013, 0, .01)), "#ffffff", sub=1, grad=0)
    smile(m, h, -.42, .09, .06)
    for s in (-1, 1):
        p = h.on(s * .92, .66, .05)
        m.ball(.142, p, c["light"], scale=(1, .5, 1.1), rot=(0, s * .5, 0), sub=3)
        m.ball(.098, p + Vector((-s * .006, -.05, -.006)), c["dark"], scale=(1, .45, 1.1), rot=(0, s * .5, 0), sub=2)
        m.ball(.05, p + Vector((-s * .016, -.09, -.022)), c["light"], scale=(.8, .35, 1.2), rot=(0, s * .5, 0), sub=2)
        eye(e, h.on(s * .47, .0, -.006), s * .47, "#c98a2c", .08, s)
    # the cap of an acorn, a size too large
    k = Mesh("cap")
    k.lathe([(.262, -.01), (.3, .015), (.302, .06), (.28, .115), (.225, .165), (.13, .195), (.01, .205)], "#a8743e", seg=26, grad=.12)
    for j, (r, z) in enumerate(((.302, .035), (.297, .083), (.262, .13), (.19, .172))):
        for i in range(18 - j * 3):
            a = 2 * pi * (i + j * .5) / (18 - j * 3)
            k.ball(.046, (r * .985 * cos(a), r * .985 * sin(a), z), "#bc864a", scale=(1, 1, .62), sub=2, grad=.12)
    k.tube([(0, 0, .19), (.012, 0, .26), (.05, 0, .31)], [.03, .024, .02], "#7a5230", seg=7, smooth=2)
    k.ball(.07, (.115, -.02, .3), "#7fae46", scale=(1.25, .5, .22), rot=(0, .25, 0), sub=2)
    merge(m, k, T((-.02, .03, h.up + .222), (-.14, -.1, 0)))
    return h.on(0, 0, -.03)


def face_hamster(m, e, c):
    """Two full cheeks under a hat that is a strawberry."""
    h = Head(m, .4, .36, .315, .3)
    h.skin(c["fur"], lambda p: mix(c["fur"], c["light"], max(ss(-.02, -.3, p.z - abs(p.x) * .12) * ss(-.25, .25, -p.y), ss(.22, .07, abs(p.x)) * ss(.15, .35, -p.y))))
    m.ball(.1, h.on(0, -.3, -.04), c["light"], scale=(1.35, .8, .8), sub=3)
    m.ball(.028, h.on(0, -.16, .034), "#ee8f98", scale=(1.25, .8, .85), sub=2)
    smile(m, h, -.36, .044, .048)
    m.box((.034, .018, .034), h.on(0, -.49, .034), "#ffffff", bevel=.006)
    for s in (-1, 1):
        p = h.on(s * 1.12, .6, .04)
        m.ball(.1, p, c["fur"], scale=(1, .5, 1.05), rot=(0, s * .5, 0), sub=3)
        m.ball(.068, p + Vector((-s * .004, -.036, -.004)), "#f7b8ae", scale=(1, .4, 1.05), rot=(0, s * .5, 0), sub=2)
        eye(e, h.on(s * .47, .02, -.008), s * .47, "#5a3a2a", .08, s, lash=True)
        blush(m, h, s, -.3, "#f79c92", .86, .07)
    whiskers(m, h)
    k = Mesh("berry")
    k.lathe([(.268, -.015), (.292, .012), (.3, .06), (.282, .13), (.235, .2), (.165, .262), (.08, .3), (.01, .31)], "#e8485a", seg=28, grad=.14)
    k.tube([(.284 * cos(a), .284 * sin(a), .002) for a in [2 * pi * i / 26 for i in range(27)]], .026, "#fff2e2", seg=7, grad=0)
    for j, (r, z, n) in enumerate(((.301, .075, 12), (.272, .15, 11), (.216, .222, 8))):
        for i in range(n):
            a = 2 * pi * (i + j * .5) / n
            k.ball(.014, (r * cos(a), r * sin(a), z), "#ffe08a", scale=(.8, .8, 1.5), sub=1, grad=0)
    for i in range(6):
        a = 2 * pi * i / 6 + .3
        k.ball(.07, (.085 * cos(a), .085 * sin(a), .3), "#6fb04a", scale=(1.25, .55, .24), rot=(0, .42, a), sub=2)
    k.tube([(0, 0, .295), (.01, 0, .35), (.045, 0, .385)], [.02, .017, .014], "#5f9a3e", seg=6, smooth=2)
    merge(m, k, T((0, .035, h.up + .2), (-.14, .07, 0)))
    return h.on(0, .02, -.03)


def tail_shiba(m, c):
    m.tube([(0, 0, .02), (.0, .15, .1), (.03, .2, .25), (.05, .1, .33), (.05, .03, .26)], [.05, .078, .09, .078, .04], c["fur"], seg=11, smooth=4)
    m.ball(.05, (.05, .03, .25), c["light"], sub=2)


def tail_stub(m, c):
    m.ball(.05, (0, .045, .0), c["light"], sub=2)


# ─────────────────────────────── the five ───────────────────────────────
def build():
    animal("puppy", dict(fur="#eba258", light="#fff6e6", dark="#b06a30", a="#3c8f8a", b="#ffe08a", t="#ffffff", pocket="#62b0aa", scarf="#e4574c"),
           wear_scarfed, face_puppy, sleeve="#ffe08a", pants="#3c8f8a", cuff="#ffffff", boot="#e4574c", tail=tail_shiba, leg=.01)
    animal("rabbit", dict(fur="#c8946a", light="#fff3e4", dark="#8f6242", a="#7cc6a4", b="#e4566a", t="#ffffff", bow="#c23c54", toe="#f3b3ac"),
           wear_dress, face_rabbit, sleeve="#7cc6a4", short=True, tail=tail_puff, fat=.94, foot="#fff3e4")
    animal("panda", dict(fur="#fffdf8", light="#ffffff", dark="#3a3440", a="#f0b02e", b="#5ea8d8", t="#ffffff", pocket="#ffd26a", toe="#8a7a8c"),
           wear_overalls, face_panda, sleeve="#5ea8d8", pants="#f0b02e", cuff="#ffffff", hand="#3a3440", foot="#3a3440", tail=tail_stub, fat=1.1, leg=-.02)
    animal("redpanda", dict(fur="#cf6034", light="#fff3e4", dark="#6b3324", a="#5a8f5c", b="#f0dfb8", t="#ffd66b", toe="#fff3e4"),
           wear_hoodie, face_redpanda, sleeve="#5a8f5c", cuff="#f0dfb8", pants="#4b3a4e", hand="#6b3324", foot="#6b3324", tail=tail_ringed, fat=.98)
    animal("hamster", dict(fur="#f2b76a", light="#fffaf0", dark="#c98a44", a="#6aaee0", b="#ffd24f", t="#ffffff", toe="#f7b8ae"),
           wear_dress, face_hamster, sleeve="#6aaee0", short=True, tail=tail_stub, fat=1.12, leg=-.03, foot="#fffaf0")


def run():
    import logging
    logging.getLogger('io_scene_gltf2').setLevel(logging.ERROR)
    scene = bpy.data.scenes.get("LittlePawsHeroes") or bpy.data.scenes.new("LittlePawsHeroes")
    for o in list(scene.collection.all_objects):
        bpy.data.objects.remove(o, do_unlink=True)
    FOLK["scene"] = scene
    if not bpy.app.background and bpy.context.window:
        bpy.context.window.scene = scene
    build()
    scene.view_layers[0].update()
    kw = dict(filepath=OUT, export_format='GLB', use_active_scene=True, export_yup=True, export_apply=False,
              export_texcoords=False, export_animations=False, export_skins=False, export_morph=False,
              export_vertex_color='ACTIVE', export_extras=True, export_all_vertex_colors=False)
    with bpy.context.temp_override(scene=scene, view_layer=scene.view_layers[0]):
        bpy.ops.export_scene.gltf(**kw)
    roots = [o for o in scene.objects if o.parent is None]
    for i, o in enumerate(roots):
        o.location = ((i - (len(roots) - 1) / 2) * 1.35, 0, 0)
    return {"scene": scene, "tris": {o.name: sum(sum(len(p.vertices) - 2 for p in q.data.polygons) for q in o.children) for o in roots}, "bytes": os.path.getsize(OUT)}


result = run()
