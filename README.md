# herdr-layouts

Custom layouts and mods for [Herdr](https://herdr.dev) — the desktop app for terminals and coding agents.

<img width="1914" height="969" alt="image" src="https://github.com/user-attachments/assets/8a8f2c7d-7a97-4448-a685-d1b69d0fcc49" />

The board with three agents working — towers hot, lane bundle lit, GPU fan spinning:

![Silicon City with agents working](silicon-city/preview.png)

## Layouts

| Layout | What it is |
|---|---|
| [silicon-city](silicon-city/) | The whole window as a bench-mounted ATX motherboard: agents are chips in PCIe slots, host load drives the CPU socket and VRM phases, memory pressure fills a DIMM bank, the terminal sits in a monitor bezel. Dark and light appearances. |

Each layout folder is self-contained in the format Herdr's gallery expects:
`layouts/<name>.json`, the `mods/` it needs, a `RECIPE.md` an agent can rebuild it
from, a `preview.png`, and a `keys.json` snippet when it adds keys.

## Install one

Point your agent at the folder (or at `herdr.dev/layouts/<owner>/<name>` once the
repo topic `herdr-layout` is set) and ask it to add the layout. It will read the
recipe and every file, copy the layout into `~/.config/herdr-app/layouts/` and the
mods into `~/.config/herdr-app/mods/`, merge the keys, and check them — your
existing layouts stay untouched; `ctrl-shift-l` cycles to the new one.

Or by hand: copy `silicon-city/layouts/*` into `~/.config/herdr-app/layouts/`,
copy each folder of `silicon-city/mods/` into `~/.config/herdr-app/mods/`, merge
`silicon-city/keys.json` into `~/.config/herdr-app/keys.json`, then run
`herdr-app check <mod folder>` for each mod and `layout.switch` to `silicon-city`.

Requirements: a current Herdr app, `python3`, `df`, `git`.

## Docs

- [docs/silicon-city-layout-requirements.md](docs/silicon-city-layout-requirements.md) — the design spec the layout was built and reviewed against (region table, NFRs, tiered items).
- [docs/silicon-city-floorplan-redesign.md](docs/silicon-city-floorplan-redesign.md) — the board floorplan (`FLOOR`) coordinate redesign.
