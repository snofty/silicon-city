#!/usr/bin/env python3
"""Render silicon-city's static solder-mask texture to SVG underlays.

Emits board-dark.svg / board-light.svg beside this script. Everything drawn
in the mod (towers, traces, silkscreen, mounting holes) stays in code; this
texture is deliberately position-agnostic — pours and speckle read the same
under stretch or crop, so the image can cover any strip size.

Run:  python3 board.py
"""

import random

W, H = 1650, 190

PALETTES = {
    "dark": {
        "pour": "#0d1624",      # ground-pour copper, a hair off the mask
        "pour2": "#081019",
        "via": "#33506b",       # exposed via pads
        "stub": "#1d3448",      # abandoned trace stubs in the margins
    },
    "light": {
        "pour": "#d8e1ee",
        "pour2": "#eef3f9",
        "via": "#8fa3bb",
        "stub": "#bcc9da",
    },
}


def rects(rng, n, pal, lo, hi, op_lo, op_hi, min_w, max_w, min_h, max_h):
    out = []
    for _ in range(n):
        x, y = rng.uniform(0, W), rng.uniform(0, H)
        w, h = rng.uniform(min_w, max_w), rng.uniform(min_h, max_h)
        r = rng.uniform(2, 10)
        col = pal[rng.choice([k for k in pal if k.startswith("pour")])]
        op = rng.uniform(op_lo, op_hi)
        out.append(
            f'<rect x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{h:.0f}" '
            f'rx="{r:.0f}" fill="{col}" opacity="{op:.2f}"/>'
        )
    return out


def vias(rng, n, col, lo, hi):
    out = []
    for _ in range(n):
        x, y = rng.uniform(4, W - 4), rng.uniform(4, H - 4)
        r = rng.uniform(0.8, 1.8)
        out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.1f}" '
                   f'fill="{col}" opacity="{rng.uniform(lo, hi):.2f}"/>')
    return out


def stubs(rng, n, col):
    # Short dead-end traces along the top and bottom margins, where the
    # floorplan leaves bare laminate.
    out = []
    for _ in range(n):
        x = rng.uniform(0, W - 60)
        y = rng.choice([rng.uniform(2, 30), rng.uniform(H - 34, H - 4)])
        ln = rng.uniform(18, 70)
        out.append(f'<rect x="{x:.0f}" y="{y:.0f}" width="{ln:.0f}" height="1" '
                   f'fill="{col}" opacity="{rng.uniform(0.25, 0.5):.2f}"/>')
    return out


def render(name, pal):
    rng = random.Random(77 if name == "dark" else 42)
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">',
        *rects(rng, 26, pal, 0, 0, 0.35, 0.7, 60, 300, 20, 90),
        *stubs(rng, 22, pal["stub"]),
        *vias(rng, 110, pal["via"], 0.15, 0.45),
        "</svg>",
    ]
    path = f"board-{name}.svg"
    with open(path, "w") as f:
        f.write("\n".join(parts) + "\n")
    print(f"wrote {path}")


if __name__ == "__main__":
    for name, pal in PALETTES.items():
        render(name, pal)
