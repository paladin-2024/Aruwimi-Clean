"""Turns text into outlined SVG paths in Anybody, each line stretched on the width axis to an exact measure.
usage: from tools_type import line_path"""
import functools, io, sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import os
SRC = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "fonts", "anybody.woff2")

@functools.lru_cache(maxsize=64)
def inst(wdth, wght):
    return instantiateVariableFont(TTFont(SRC), {"wdth": wdth, "wght": wght})

def layout(text, wdth, wght, track=0):
    f = inst(round(wdth), wght); gs = f.getGlyphSet(); cm = f.getBestCmap(); hmtx = f["hmtx"]
    x = 0; out = []
    kern = {}
    for ch in text:
        g = cm.get(ord(ch), ".notdef"); out.append((g, x)); x += hmtx[g][0] + track
    bp = BoundsPen(gs)
    for g, gx in out: gs[g].draw(TransformPen(bp, (1, 0, 0, 1, gx, 0)))
    return f, gs, out, bp.bounds

def line_path(text, width, cap_h, x0=0, y0=0, wght=900, track=0, lo=50, hi=150):
    """Path for `text` with cap height cap_h whose ink is exactly `width` wide; baseline at y0."""
    f = inst(100, wght); cap = f["OS/2"].sCapHeight or 700; s = cap_h / cap
    a, b = lo, hi
    for _ in range(9):
        m = (a + b) / 2; _, _, _, bd = layout(text, m, wght, track)
        if (bd[2] - bd[0]) * s < width: a = m
        else: b = m
    wd = round((a + b) / 2); f, gs, out, bd = layout(text, wd, wght, track)
    sx = width / (bd[2] - bd[0])  # tiny residual correction
    pen = SVGPathPen(gs, ntos=lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
    for g, gx in out: gs[g].draw(TransformPen(pen, (sx, 0, 0, -s, x0 + (gx - bd[0]) * sx, y0)))
    return pen.getCommands(), wd, sx / s
