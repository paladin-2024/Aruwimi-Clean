"""ARUWIMI-CLEAN bottle: preform -> blown bottle -> filled -> capped -> labelled, all from one parametric lathe.
blender -b -P bottle.py -- <mode> <out> [key=value...]"""
import bpy, math, sys, os
from mathutils import Vector
A = sys.argv[sys.argv.index("--") + 1:]
MODE, OUT = A[0], A[1]; KW = dict(a.split("=") for a in A[2:])
HERE = os.path.dirname(os.path.abspath(__file__))
f = lambda k, d: float(KW.get(k, d))
def srgb(h):
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c) + (1,)
NAVY, SKY, RED, YEL = map(srgb, ("#2c2e74", "#2b9dd7", "#e81d25", "#fff200"))
WATER = (.70, .92, 1, 1); PUNT = 1.0
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, x)))
lerp = lambda a, b, t: a + (b - a) * t

# ---- profiles, cm. z=0 is the neck support ring; the body hangs below it (that is how the line carries it)
def catmull(pts, n):
    out = []; P = [pts[0]] + pts + [pts[-1]]; seg = len(pts) - 1
    for i in range(n):
        t = i / (n - 1) * seg; k = min(int(t), seg - 1); u = t - k
        p0, p1, p2, p3 = P[k], P[k+1], P[k+2], P[k+3]
        out.append(tuple(.5 * ((2*p1[a]) + (-p0[a]+p2[a])*u + (2*p0[a]-5*p1[a]+4*p2[a]-p3[a])*u*u + (-p0[a]+3*p1[a]-3*p2[a]+p3[a])*u**3) for a in (0, 1)))
    return out
N = 150
H = 18.4   # body length under the ring
LAB0, LAB1 = 6.6, 12.1
def bottle_r(z):  # z: distance below the ring
    s = catmull([(1.28, 0), (1.32, .5), (1.62, 1.35), (2.35, 2.75), (2.98, 4.3), (3.24, 5.6), (3.25, 6.3)], 80)
    if z <= 6.3:
        for a, b in zip(s, s[1:]):
            if a[1] <= z <= b[1]: return lerp(a[0], b[0], (z - a[1]) / max(1e-6, b[1] - a[1]))
    r = 3.25
    if LAB0 - .15 < z < LAB1 + .15: r = 3.17
    if z > LAB1 + .3 and z < 16.6:  # grip rings under the label
        r = 3.25 - .13 * (0.5 - 0.5 * math.cos((z - LAB1 - .3) / (16.6 - LAB1 - .3) * 2 * math.pi * 3))
    if z > 16.6:
        u = (z - 16.6) / (H - 16.6); r = 3.25 * (1 - .24 * u ** 2.6)
    return r
def rings(s):
    """list of (r, z, foot) from the ring down to the bottom centre for blow amount s."""
    sl, sr = smooth(s * 1.35), smooth((s - .22) / .78)
    L = lerp(8.6, H, sl); out = []
    for i in range(N):
        u = i / (N - 1); z = u * L
        rp = 1.16 if z < L - 1.16 else math.sqrt(max(0, 1.16 ** 2 - (z - (L - 1.16)) ** 2))
        rb = bottle_r(u * H)
        out.append((lerp(rp, rb, sr) if i < N - 1 else lerp(max(rp, .02), rb, sr), z, 0))
    # bottom: punted, five feet
    rb = out[-1][0]
    for k in range(1, 15):
        q = k / 14; r = rb * (1 - q)
        up = lerp(0, 1.15 * smooth(q * 1.25), sr) * PUNT
        out.append((max(r, .012), L - up, PUNT * sr * math.sin(math.pi * min(1, q * 1.15)) * .5))
    return out
def neck(outer=True):
    if outer:
        p = [(1.24, 1.85), (1.28, 1.8)]
        for k in range(3):
            z = 1.55 - k * .32; p += [(1.28, z + .1), (1.39, z + .03), (1.39, z - .06), (1.28, z - .12)]
        return p + [(1.28, .42), (1.30, .16), (1.66, .12), (1.66, -.02), (1.29, -.10)]
    return [(1.10, 1.85), (1.09, 1.5), (1.09, .2), (1.09, -.1)]
def lathe(name, prof, seg=128, feet=False, close=False):
    vs, fs = [], []
    for (r, z, ft) in prof:
        for j in range(seg):
            a = 2 * math.pi * j / seg; zz = z
            if ft: zz = z + ft * (1 - abs(math.cos(2.5 * a)) ** 1.4)  # valleys between the five feet
            vs.append((r * math.cos(a), r * math.sin(a), zz))
    for i in range(len(prof) - 1):
        for j in range(seg):
            k = (j + 1) % seg; fs.append((i*seg+j, i*seg+k, (i+1)*seg+k, (i+1)*seg+j))
    if close: fs.append(tuple(range(seg))); fs.append(tuple(reversed(range((len(prof)-1)*seg, len(prof)*seg))))
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    for p in me.polygons: p.use_smooth = True
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return o
def recalc(o, inside=False):
    import bmesh
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if inside: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    bm.to_mesh(o.data); bm.free()

def mat(name, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]
    for a, v in k.items(): b.inputs[a.replace("_", " ")].default_value = v
    return m
def build(s=1.0, level=0.0, cap=0.0, label=0.0, amber=0.0):
    """cap: 0 absent, 1 seated (screws down). label: 0 absent, 1 shrunk on. level: 0..1 water height."""
    parts = []
    body = [(r, -z, ft) for r, z, ft in rings(s)]
    out = [(r, z, 0) for r, z in neck()] + body
    wall = lerp(.36, .055, smooth(s))
    inn = [(r, z, 0) for r, z in neck(False)] + [(max(.01, r - wall), z + (wall if i > N * .9 else 0), ft) for i, (r, z, ft) in enumerate(body)]
    pet = mat("pet", Base_Color=(lerp(1, 1, amber), lerp(.985, .80, amber), lerp(.97, .55, amber), 1), Roughness=.012, IOR=1.5, Transmission_Weight=1.0)
    shell = lathe("shell", out + list(reversed(inn))); recalc(shell); shell.data.materials.append(pet); parts.append(shell)
    if level > .005:
        L = rings(1)[-1][1]; bottom = min(z for _, z, _ in inn); top = lerp(bottom + .05, -1.15, level)
        w = [(max(.01, r + .012), z, ft) for r, z, ft in inn if z <= top]
        r0 = w[0][0]
        prof = [(.01, top, 0), (r0 * .5, top, 0), (r0 * .93, top, 0), (r0, top + .06, 0)] + w
        water = lathe("water", prof); recalc(water)
        water.data.materials.append(mat("water", Base_Color=WATER, Roughness=0, IOR=1.333, Transmission_Weight=1.0)); parts.append(water)
    if cap > 0:
        off = lerp(5.5, 0, smooth(cap)); seg = 120
        prof = [(1.50, .30), (1.52, .34), (1.52, 1.86), (1.44, 1.98), (.9, 2.0), (.01, 2.0)]
        c = lathe("cap", [(r, z + off, 0) for r, z in prof], seg)
        for v in c.data.vertices:  # knurling
            r = math.hypot(v.co.x, v.co.y)
            if r > 1.47:
                a = math.atan2(v.co.y, v.co.x); q = 1 + .018 * math.cos(a * 40); v.co.x *= q; v.co.y *= q
        ring = lathe("tamper", [(1.46, .28 + off, 0), (1.53, .26 + off, 0), (1.53, .16 + off, 0), (1.46, .14 + off, 0)], seg)
        m = mat("capm", Base_Color=NAVY, Roughness=.32, Specular_IOR_Level=.5)
        for o in (c, ring): recalc(o); o.data.materials.append(m); o.rotation_euler.z = (1 - smooth(cap)) * 7; parts.append(o)
    if label > 0:
        k = lerp(1.34, 1.0, smooth(label)); r = 3.205 * k; seg = 160
        z0, z1 = -LAB0, -LAB1; drop = (1 - smooth(label)) * 6.5
        me = bpy.data.meshes.new("label"); vs, fs, uv = [], [], []
        for i in range(seg + 1):
            a = 2 * math.pi * i / seg
            for z in (z0, z1): vs.append((r * math.cos(a), r * math.sin(a), z + drop))
        for i in range(seg): fs.append((2*i, 2*i+1, 2*i+3, 2*i+2)); uv += [(i/seg, 1), (i/seg, 0), ((i+1)/seg, 0), ((i+1)/seg, 1)]
        me.from_pydata(vs, [], fs); l = me.uv_layers.new(); [setattr(l.data[i], "uv", u) for i, u in enumerate(uv)]
        for p in me.polygons: p.use_smooth = True
        o = bpy.data.objects.new("label", me); bpy.context.collection.objects.link(o)
        m = mat("labelm", Roughness=.28); nt = m.node_tree; t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(os.path.join(HERE, "label.png"), check_existing=True)
        nt.links.new(t.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"]); o.data.materials.append(m)
        parts.append(o)
    root = bpy.data.objects.new("root", None); bpy.context.collection.objects.link(root)
    for p in parts: p.parent = root
    return root

def reset(w, h, samples, transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = "CYCLES"; sc.cycles.device = "CPU"; sc.cycles.samples = samples; sc.cycles.use_denoising = True
    sc.cycles.use_adaptive_sampling = True; sc.cycles.adaptive_threshold = .03
    sc.cycles.max_bounces = 16; sc.cycles.transmission_bounces = 14; sc.cycles.transparent_max_bounces = 12; sc.cycles.glossy_bounces = 6
    sc.cycles.caustics_refractive = False; sc.cycles.caustics_reflective = False
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = int(w), int(h), 100
    sc.render.film_transparent = transparent; sc.view_settings.view_transform = "Standard"
    sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA" if transparent else "RGB"
    return sc
def cam(loc, target, ortho=None, lens=85):
    c = bpy.data.cameras.new("cam"); o = bpy.data.objects.new("cam", c); bpy.context.collection.objects.link(o)
    o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    if ortho: c.type = "ORTHO"; c.ortho_scale = ortho
    else: c.lens = lens
    c.clip_end = 1000; bpy.context.scene.camera = o; return o
def card(loc, target, sx, sy, strength, color=(1, 1, 1, 1), camera=False, trans=True):
    me = bpy.data.meshes.new("card"); me.from_pydata([(-sx/2,-sy/2,0),(sx/2,-sy/2,0),(sx/2,sy/2,0),(-sx/2,sy/2,0)], [], [(0,1,2,3)])
    o = bpy.data.objects.new("card", me); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("Z", "Y").to_euler()
    m = bpy.data.materials.new("card"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = color; e.inputs[1].default_value = strength
    ou = nt.nodes.new("ShaderNodeOutputMaterial"); nt.links.new(e.outputs[0], ou.inputs[0]); me.materials.append(m)
    o.visible_camera = camera; o.visible_transmission = trans; o.visible_shadow = False; return o
def world_flat(color, gloss=(.6, .75, .9, 1), gs=.35):
    """camera and refracted rays see the page colour; reflections see a dim sky."""
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; nt.nodes.clear()
    lp = nt.nodes.new("ShaderNodeLightPath"); a = nt.nodes.new("ShaderNodeBackground"); b = nt.nodes.new("ShaderNodeBackground")
    a.inputs[0].default_value = color; b.inputs[0].default_value = gloss; b.inputs[1].default_value = gs
    mx = nt.nodes.new("ShaderNodeMixShader"); mm = nt.nodes.new("ShaderNodeMath"); mm.operation = "MAXIMUM"
    ou = nt.nodes.new("ShaderNodeOutputWorld")
    nt.links.new(lp.outputs["Is Camera Ray"], mm.inputs[0]); nt.links.new(lp.outputs["Is Transmission Ray"], mm.inputs[1])
    nt.links.new(mm.outputs[0], mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(a.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ou.inputs[0])
def sun(rot, strength=3, angle=.03):
    l = bpy.data.lights.new("sun", "SUN"); l.energy = strength; l.angle = angle
    o = bpy.data.objects.new("sun", l); o.rotation_euler = rot; bpy.context.collection.objects.link(o); return o
def render(path): bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

if MODE == "stage":  # one frame of the line, on a flat page colour
    bg = srgb(KW.get("bg", "#2c2e74")); reset(f("w", 640), f("h", 800), int(f("spp", 64)))
    world_flat(bg, gs=f("gs", .25))
    r = build(f("s", 1), f("level", 0), f("cap", 0), f("label", 0), f("amber", 0)); r.rotation_euler.z = math.radians(f("rot", 0))
    cam((0, -120, -7.4), (0, 0, -7.4), ortho=f("scale", 27.5))
    card((-16, -9, -6), (0, 0, -6), 6, 34, f("key", 9)); card((17, -4, -6), (0, 0, -6), 3, 34, f("rim", 12)); card((-13, 14, -6), (0, 0, -6), 5, 34, f("back", 5)); card((13, 15, -6), (0, 0, -6), 5, 34, f("back", 5))
    card((0, -30, 26), (0, 0, -4), 26, 12, 2.2, trans=False)
    render(OUT)

def steel(name="steel"): return mat(name, Base_Color=(.75, .78, .82, 1), Metallic=1.0, Roughness=.22)
def stage(bg, scale, cy):
    world_flat(bg, gs=.25)
    cam((0, -120, cy), (0, 0, cy), ortho=scale)
    card((-16, -9, -6), (0, 0, -6), 6, 34, 9); card((17, -4, -6), (0, 0, -6), 3, 34, 12); card((-13, 14, -6), (0, 0, -6), 5, 34, 5); card((13, 15, -6), (0, 0, -6), 5, 34, 5)
    card((0, -30, 26), (0, 0, -4), 26, 12, 2.2, trans=False)

FR = 84
def strip(i, bg):
    """0-9 cold preform | 10-19 infrared | 20-35 blown | 36-51 filled | 50-57 capped | 58-67 labelled | 68-83 pack of 24"""
    u = lambda a, b: max(0., min(1., (i - a) / (b - a)))
    s = u(20, 35); heat = smooth(u(9, 18)) * (1 - smooth(u(22, 33))); level = u(38, 51); capt = u(50, 57); lab = u(57, 67); pull = smooth(u(68, 83))
    z = lerp(15.5, 27.5, smooth(u(17, 34))); z = lerp(z, 63, pull); cy = lerp(-3.6, -7.4, smooth(u(17, 34)))
    stage(bg, z, lerp(cy, -8.2, pull))
    r = build(s, level, capt, lab, heat)
    r.rotation_euler.z = math.radians(lerp(-150, 0, smooth(u(0, 60))))
    if heat > .02:  # infrared lamps either side of the preform
        for sx in (-1, 1): card((sx * 4.6, 1.5, -4.2), (0, 0, -4.2), .55, 8.5, 26 * heat, color=(1, .22, .04, 1), camera=False)
    if 35 <= i <= 52:  # filler nozzle and stream
        k = smooth(u(35, 38)) * (1 - smooth(u(49, 52)))
        n = lathe("nozzle", [(.62, 2.6, 0), (.62, 3.2, 0), (1.15, 3.8, 0), (1.15, 9, 0)], 64); recalc(n); n.data.materials.append(steel()); n.location.z = lerp(6, 0, k)
        if 37 <= i <= 50:
            bottom = -17.6; top = lerp(bottom, -1.2, level)
            st = lathe("stream", [(.40, 2.7 + n.location.z, 0), (.34, 0, 0), (.29, -4, 0), (.27, min(-4.2, top), 0)] if top < -4.4 else [(.40, 2.7 + n.location.z, 0), (.34, max(0, top + .2), 0), (.33, top, 0)], 48, close=True)
            recalc(st); st.data.materials.append(mat("wstream", Base_Color=(.62, .88, 1, 1), Roughness=.06, IOR=1.2, Transmission_Weight=.55))
    if pull > .001:  # the other 23 slide in to make the bundle: 6 across, 4 deep
        kids = [c for c in r.children]
        # the studio lights back away (same apparent size) so no bottle slides through them; the back ones fade out
        for o, to in zip([o for o in bpy.data.objects if o.name.startswith("card")], [(-58, -62, -6), (66, -44, -6), None, None, None]):
            if to:
                at = o.location.lerp(Vector(to), pull); o.scale = (at.length / o.location.length,) * 3; o.location = at
                o.rotation_euler = (Vector((3, 6, -6)) * pull + Vector((0, 0, -6)) * (1 - pull) - at).to_track_quat("Z", "Y").to_euler(); o.visible_transmission = pull < .12
            elif o.location.y > 0: o.data.materials[0].node_tree.nodes["Emission"].inputs[1].default_value *= max(0, 1 - pull * 5)
        # seen through several bottles, light paths run out and go black: the water carries a little of its own sky blue
        for m in bpy.data.materials:
            if m.name.startswith("water"): b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Emission Color"].default_value = srgb("#7cc6ee"); b.inputs["Emission Strength"].default_value = f("glow", .125) * pull
        for a in range(6):
            for b in range(4):
                if (a, b) == (2, 0): continue
                x, y = (a - 2) * 6.62, b * 6.62
                far = lerp(34 + 5 * abs(a - 2), 0, smooth(min(1, pull * 1.25 - .04 * abs(a - 2) - .05 * b)))
                e = bpy.data.objects.new("inst", None); bpy.context.collection.objects.link(e); e.location = (x + (1 if a > 2 or (a == 2 and b % 2) else -1) * far, y, 0)
                for k in kids:
                    d = k.copy(); d.parent = e; bpy.context.collection.objects.link(d)
        c = bpy.context.scene.camera; ang = math.radians(lerp(0, 14, pull)); cx = lerp(0, 3.3, pull)
        c.location = (cx - 120 * math.sin(ang * .9), -120 * math.cos(ang * .9), lerp(-8.2, 26, pull)); c.rotation_euler = (Vector((cx, 9.9 * pull, -8.2 - .6 * pull)) - c.location).to_track_quat("-Z", "Y").to_euler()

if MODE == "strip":
    a, b = int(f("a", 0)), int(f("b", FR))
    for i in range(a, b, int(f("step", 1))):
        p = os.path.join(OUT, f"{i:03d}.png")
        if os.path.exists(p) and "force" not in KW: continue
        reset(f("w", 880), f("h", 1100), int(f("spp", 56))); strip(i, srgb(KW.get("bg", "#2c2e74"))); render(p)

if MODE in ("top", "topnormal"):  # seen from above on the water: beauty with alpha, then surface normals
    sc = reset(f("w", 720), f("h", 1800), int(f("spp", 160)), transparent=True)
    world_flat((0, 0, 0, 1), gloss=(.55, .8, 1, 1), gs=.9 if MODE == "top" else 0)
    sc.cycles.film_transparent_glass = True; sc.cycles.film_transparent_roughness = .2
    PUNT = 0.0; WATER = (.97, .995, 1, 1)
    r = build(1, 1, 1, 1); cam((0, -120, -8.25), (0, 0, -8.25), ortho=22.4)
    if MODE == "top":
        card((-15, -16, 2), (0, 0, -6), 4, 30, 16, trans=False); card((14, -9, -10), (0, 0, -6), 1.6, 30, 9, trans=False)
        sun((math.radians(58), math.radians(-28), 0), 2.0)
    else:
        m = bpy.data.materials.new("n"); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        g = nt.nodes.new("ShaderNodeNewGeometry"); v = nt.nodes.new("ShaderNodeVectorMath"); v.operation = "MULTIPLY_ADD"
        v.inputs[1].default_value = (.5, .5, .5); v.inputs[2].default_value = (.5, .5, .5)
        e = nt.nodes.new("ShaderNodeEmission"); o = nt.nodes.new("ShaderNodeOutputMaterial")
        nt.links.new(g.outputs["Normal"], v.inputs[0]); nt.links.new(v.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0])
        sc.view_settings.view_transform = "Raw"; sc.cycles.use_denoising = False
        for ob in bpy.data.objects:
            if ob.type == "MESH": ob.data.materials.clear(); ob.data.materials.append(m)
    render(OUT)

if MODE == "order":  # the bottle for the order tool: brand=1 keeps our label, brand=0 leaves it blank for the client's
    bg = srgb("#dff2fb"); reset(f("w", 720), f("h", 1296), int(f("spp", 120))); world_flat(bg, gloss=(.75, .9, 1, 1), gs=.8)
    r = build(1, 1, 1, 1); cam((0, -120, -8.2), (0, 0, -8.2), ortho=22.4)
    if f("brand", 1) < .5:
        nt = bpy.data.materials["labelm"].node_tree; b = nt.nodes["Principled BSDF"]
        for l in list(b.inputs["Base Color"].links): nt.links.remove(l)
        b.inputs["Base Color"].default_value = (1, 1, 1, 1)
    card((-16, -9, -6), (0, 0, -6), 6, 34, 10); card((17, -4, -6), (0, 0, -6), 3, 34, 10); card((-11, 16, -6), (0, 0, -6), 4, 34, .02, color=NAVY); card((11, 16, -6), (0, 0, -6), 4, 34, .02, color=NAVY); card((0, -34, 20), (0, 0, -6), 30, 14, 3.2, trans=False)
    render(OUT)
