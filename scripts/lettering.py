"""Outlines the lettering painted on the pool floors into src/content/lettering.json (run after changing those words)."""
import json, os, sys
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
from type_paths import line_path
def block(lines, W, cap, gap):
    out, y = [], cap
    for t in lines: out.append(line_path(t, W, cap, 0, y)[0]); y += cap + gap
    return {"w": W, "h": y - cap - gap, "d": out}
k = {"hero": ["L’eau dont", "on voit", "le fond"], "water": ["Rien", "à cacher"], "merci": ["Merci"], "footer": ["Aruwimi", "Clean"]}
out = {"hero": {"wide": block(k["hero"], 1000, 190, 52), "tall": block(k["hero"], 700, 175, 46)},
       "water": {"wide": block(k["water"], 1300, 300, 80), "tall": block(k["water"], 700, 230, 60)},
       "merci": {"wide": block(k["merci"], 1000, 420, 0), "tall": block(k["merci"], 700, 230, 0)},
       "footer": {"wide": block([" ".join(k["footer"])], 1600, 250, 0), "tall": block(k["footer"], 700, 190, 40)}}
json.dump(out, open(os.path.join(R, "src/content/lettering.json"), "w"))
print({s: [round(b["w"] / b["h"], 2) for b in v.values()] for s, v in out.items()}, os.path.getsize(os.path.join(R, "src/content/lettering.json")))
