"""Outlines the lettering painted on the pool floors into src/content/lettering.json (run after changing those words)."""
import json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
from type_paths import line_path
def block(lines, W, cap, gap):
    out, y = [], cap
    for t in lines: out.append(line_path(t, W, cap, 0, y)[0]); y += cap + gap
    return {"w": W, "h": y - cap - gap, "d": out}
S = {
  "fr": {"hero": ["L’eau dont", "on voit", "le fond"], "water": ["Rien", "à cacher"], "footer": ["Aruwimi", "Clean"]},
  "en": {"hero": ["Water you", "can see", "through"], "water": ["Nothing", "to hide"], "footer": ["Aruwimi", "Clean"]},
}
out = {}
for l, k in S.items():
    out[l] = {"hero": {"wide": block(k["hero"], 1000, 190, 52), "tall": block(k["hero"], 700, 175, 46)},
              "water": {"wide": block(k["water"], 1300, 300, 80), "tall": block(k["water"], 700, 230, 60)},
              "footer": {"wide": block([" ".join(k["footer"])], 1600, 250, 0), "tall": block(k["footer"], 700, 190, 40)}}
json.dump(out, open(os.path.join(R, "src/content/lettering.json"), "w"))
print({l: {s: [round(b["w"] / b["h"], 2) for b in v.values()] for s, v in k.items()} for l, k in out.items()}, os.path.getsize(os.path.join(R, "src/content/lettering.json")))
