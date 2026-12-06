# Silicon City layout — requirements specification

**Subject:** the `silicon-city` layout in the Herdr app (`~/.config/herdr-app`)
**Goal:** carry the electronics / silicon / motherboard motif across the *complete*
window, not just the board strip above the terminals.
**Status:** draft for review. Tier 1 is partly built; Tiers 2–3 are unstarted.
**Last updated:** 2026-12-05

---

## 1. Purpose and scope

### 1.1 In scope

Every visible region of the `silicon-city` layout:

| Region | Layout node | px | Mod |
|---|---|---|---|
| Brand / logomark | `brand` | 46 | `workspace-chrome-sc` |
| Spaces sidebar | `spaces` | weight 1 | `spaces-sc` |
| Agent tools list | `agent-tools` | weight 1 | `agent-tools` |
| Sidebar footer | `sidebar-footer` | 69 | `workspace-chrome-sc` |
| Tab bar | `tabs` | 42 | `tabs` |
| Board strip | `silicon-city` | 190 | `silicon-city` |
| Pane header | — | 30 | `pane` |
| Files / Changes panel | `panel` | 368 | `files`, `changes` |
| Status bar | `status` | 28 | `workspace-status-sc` |
| Notifications | — | — | `toast` |
| Terminal right-click | — | — | `menu` |
| Settings preview | — | — | `layouts/silicon-city.svg` |

### 1.2 Out of scope

- How a terminal draws its own text (the app cannot change this).
- Any change to `main`, `main-ctx`, `terminals` or `win98` layouts.
- Shipped mods edited in place. See §3.1.

---

## 2. Current state

### 2.1 Built and verified in the running window

| ID | Item | Where | Notes |
|---|---|---|---|
| T1-01 | Wafer-map logomark + part marking | `workspace-chrome-sc` | `wafer.svg`: wafer edge, heavier orientation flat, plus-of-five whole dies. Gold tint. `SILICON CITY` in mono with `SC-77 <YYWW>` under it. Tooltip carries lot hex + date code. |
| T1-01b | Footer silkscreen strip | `workspace-chrome-sc` | Deterministic lot hex left, `REV 2.4` in gold right. Hidden on the collapsed rail. |
| T1-04 | VFD panel readout | `workspace-status-sc` | 5×7 dot-matrix ROM drives a blocked-count lamp (ghosted unlit dots, pulses only when non-zero, `+` past 9). Glass spans the full bar; one message travels across per pass, trailed by blank glass. 180 ms/char. Facts also on tooltip. |
| T1-05 | Settings preview | `layouts/silicon-city.svg` | Was a blank frame before. Confirmed rendering in Settings → Look. |
| T2-08 | Heatsink on a hot package | `silicon-city` | Fins + slowly breathing thermal pad, past 85% context. Verified by temporarily lowering the threshold. |
| T2-14 | Designator grid | `silicon-city` | `1`–`8` across the top margin, `A`–`H` down the left; size-5 mono silk at 50%. Verified in **light and dark** — first item with a dark pass. |
| T2-20 | Host-load supervisor module | `silicon-city` | Glass display plate top-right, under the `SC-77` silk — dark glass in dark mode, frosted light glass in light (`C.glass`, with per-mode `segDim` ghost and `plateInk` keys; other `C.monitor` recesses stay dark). `SYS` label, heartbeat LED (amber past 90%), twin 8-dot LED bargraphs `CPU`/`MEM` with green→amber→red ramp, ghosted unlit dots, a bloom halo behind the shimmering peak dot, and live % as 5×7 dot-matrix digits (same ROM shape as T1-04's lamp) coloured by level — cyan <60, amber ≥60, red ≥90, `--` with no sample. Exact figures on tooltip. Data: `sysmon.py` on the 15s ctx tick (`top -l 1` CPU/load/PhysMem + `memory_pressure` for the memory figure; Linux `/proc` fallback). Verified **dark and light** — restyled as an LED display 2026-12-05 (was rect segments + text digits). Hidden past 12 towers. |
| T2-21 | Cooling fan per space | `spaces-sc` | `fan.svg` at the end of each space row; spins (`.spin`) when the space's most urgent agent status is `working` (800 ms, `t.working`) or `blocked` (1400 ms, `t.blocked`); absent for `done`/`idle`. Tooltip names the state. Verified in dark. |
| T2-22 | Tool-call counter chip | `agent-tools-sc` | `×N` on each agent row — cumulative calls seen this session, diffed across polls by text so `run→ok`/`run→fail` transitions never double-count; `M✗` in blocked red appended when fails exist. Tooltip expands to a sentence. First consumer of the `agent-tools` → `agent-tools-sc` clone; layout repointed. Verified in dark. |
| T2-23 | USB receptacle by `Add machine` | `workspace-chrome-sc` | `usb-port.svg`/`usb-plugged.svg` at the right end of the machine row. Plug + accent when `machines()` lists hosts beyond this computer, `×N` past one, blocked-red if one is `unavailable`; tooltip names each machine. Verified **both appearances** — plugged state forced (no remote machine on this host). |
| T2-24 | Terminal pane as a bench monitor | `monitor-bezel` (new) + layout | `main` wrapped in a `monitor` column: bezel strips with corner screws, a chin with `DP-1 · <tab>` OSD label, `SILICON CITY` silk, and a `PWR` LED on the shown tab's worst agent status (blocked red blink / working accent pulse / done green / dim). `pane` radius 4, gap 0 (6→0 after review — the focus border floated inside the bezel). Verified **both appearances**; LED verified live in `working`. |
| T2-25 | Storage stick showing the working folder | `workspace-chrome-sc` (`drive` prop) + layout | M.2 2280 stick in a 52px `ssd` block below `agent-tools`: gold fingers + M-key gap, screw head, paper label with `NVME-2280`/`NNNG FREE` header and the focused pane's `cwd` (`~`-abbreviated, tail kept). Capacity is real `df -k /` on the active space's machine every 30s. Full path + use% on tooltip; rail shows a stick glyph. Verified **both appearances** + rail. |
| T2-26 | Accelerator card for model families | `workspace-chrome-sc` (`gpu` prop) + layout | PCIe card in a 60px `gpu` block between `agent-tools` and `ssd`: bracket, gold edge fingers, `GPU-8X` silk, four die slots labelled per model family in use (substring match on `app`/`program` against the `PROGRAM` colour map — `program.key` alone is generic `agent`), fan spinning on `working`/`blocked`. Restyled at review to a Founders Edition face — `gpu.svg` via `image()` (real colours) + `gpu-fan.svg` axial fan spinning in the X-frame well. Family × count on tooltip; rail shows a die glyph. Verified **both appearances** + rail. |
| T2-27 | Host CPU socket on the board | `silicon-city` (`cpu()`) | LGA package on the board's left edge (`top 58, left 24`, 58px): retention frame, pin-1 gold marker, exposed contact rows, substrate, IHS lid engraved `SC-86`/`cpu%`/`LGA-1`. Live load = amber→red wash over the lid + red pulsing border ≥90. Shares the `this.sys` sample — no extra poll; same `<=12` crowd guard as sysmon. New palette keys `ihs`/`ihsInk`/`goldPad`. Verified **both appearances**. |
| T2-28 | DIMM bank for memory pressure | `silicon-city` (`dimm()`) | Two DIMM slots beside the CPU socket (`top 58, left 92`): slot A populated while a `mem` sample exists, slot B engages past 50% (dual channel). Each stick is eight DRAM chips lit up to `mem%` on the SYS panel's segment ramp, peak chip shimmering, gold fingers + centre notch at the contact edge; empty slots show ghosted contact dots. Same `this.sys` sample, same crowd guard. Verified **both appearances**. |
| T2-29 | Board floorplan (`FLOOR`) | `silicon-city` | One coordinate system for the strip, documented as a horizontal BAND across a bench-mounted ATX board (the strip is 8.7:1, a real board is 1.25:1 — a whole-board replica is not possible). Replaces per-component absolutes: `cpu()`/`dimm()` became members of `socketBand()` instead of sitting at `left 24`/`left 92`. Adding a component now means giving it a board position. Verified **both appearances**. |
| T2-30 | Socket band — rear I/O, VRM, fan-out | `silicon-city` | Real left-to-right order: `rearIO | vrm | cpu | fanout | dimm` from one absolute origin. **Rear I/O shield** carries `dp-port.svg` labelled `DP-1` — the board end of the cable the monitor chin already labels `DP-1` (T2-24) — plus `lan-port.svg`; static. **VRM phase array**: five chokes over MOSFETs, lit count = `ceil(cpu/20)`, newest phase breathing at 1800ms; shares `this.sys`, no new poll. **Memory fan-out**: `fanout.svg`, six length-matched serpentine traces socket→DIMM contacts. Verified **both appearances** (2 of 5 phases at 26%, 1 of 5 at 15%). |
| T2-31 | PCIe slot rail | `silicon-city` | Towers are seated in slots instead of floating: `slot(pop)` draws the channel, eight gold contact fingers and the retention latch under each tower's chip; `ghostSlot()` draws unpopulated positions so the rail — and the board's silhouette — holds its shape whether two agents run or eight. Rail is `justify_start` inset past the DIMM bank (`pl FLOOR.slotsX`), clear of SYS (`pr FLOOR.slotsPad`), replacing the old `justify_center` drift. Populated slot = dark channel + gold; empty = board-coloured moulding + ghosted contacts, so neither out-weighs the other on white solder mask. Verified **both appearances**. |
| T2-32 | x16 lane bundle | `silicon-city` | `lanes.svg` — six differential pairs leaving the socket's south edge, stepping down and landing under the first slot. `C.trace` at 0.75, `C.traceLit` at 0.5 while anything is working (the lanes carry it). Restyled once at review: the first pass was thick and bright and read as a ribbon cable rather than etched copper. Verified **both appearances**. |
| T2-33 | 24-pin ATX header | `silicon-city` | Two rows of twelve contacts, one keyed, on the right edge below the SYS panel. Static. Ties the status bar below to the board as the PSU rail. **Not** a bottom-edge connector — §2.2's T1-02 decision stands. Verified **both appearances**. |
| T2-34 | Accelerator card seated on the board | `silicon-city` (`gpu()`) + layout | The GPU left the sidebar for the x16 slot at the far end of the PCIe rail — a card not in a slot is a part on a bench, not a machine. **No strip growth was needed:** the Founders-Edition face is already drawn 248×46, i.e. already a slot-mounted card's aspect. `gpu.svg` via `image()` (real colours) + `gpu-fan.svg` via `svg()` for `.spin()`/tint, with the live die-per-family overlays, 40 gold edge fingers and `SC-RTX` silk carried over. Palette routed through `C.*`/`LED`/`PROGRAM` instead of the chrome mod's local hex, so it follows both appearances. `slot()` gained a width argument for the long x16 position. Verified **both appearances**. |
| T2-35 | M.2 socket on the board | `silicon-city` (`m2()`) + layout | The storage stick left the sidebar for a flat `M.2_1` socket in the band, right of the DIMM bank — where a board's first M.2 actually sits — under its retaining screw. Paper label (path + real `df` capacity) carried over unchanged; `df -k /` now rides `silicon-city`'s existing 15s tick instead of its own 30s timer, so the poll count is unchanged. The PCIe rail moved right (`slotsX` 214→456) to clear it and the lane bundle lengthened to match — **the first placement put the stick straight through the agent tower.** Verified **both appearances**. |
| T2-36 | Slot bus — wiring the rail | `silicon-city` (`railBus()`) | Review found the copper reached **one slot of five**: `lanes.svg` stopped at slot 1, so slots 2–4 and the accelerator's x16 were seated but electrically stranded, and the M.2 had no connection at all (the line by its `M.2_1` label is silkscreen, not a trace). Added a bus running the length of the slot area — three traces off the bundle's landing point with a via into each slot's contact edge — width computed from the rail's real extent so it ends at the card, lit with the bundle while working. The M.2 was reseated to `m2Y 100` so its gold fingers land **on** the bundle; two separate stub attempts failed first (one dangled in mid-air, one overshot past the backplane) and the dead `m2Link()` was deleted rather than left behind. Verified **both appearances**. |
| T2-37 | GPU card redrawn to a real 4090 FE | `silicon-city` (`gpu.svg`, `gpu-fan.svg`) | Against a supplied reference photo. The old face was an abstract X frame (a 3080/3090-era motif). Now: vented bracket with 3×DP + HDMI cut-outs, dark name plate carrying the live family dies, brass chamfer along its upper edge, a 10-fin exposed heatsink stack, a recessed fan well (aperture + inner wall + barrel), shroud tail fins, and a 9-blade fan with a hub ring. Also fixed: edge fingers ran the card's whole length (now 24 over the 96px connector at the bracket end, with the x16 notch); the x16 slot was as long as the card (now 96px, the card overhangs it as a real one does, and `railBus()` taps the slot's centre not the card's). Verified **both appearances**. |
| T2-38 | Fixed slot count + overflow | `silicon-city` (`overflow()`, `FLOOR.maxTowers`) | Towers were added per agent with no bound. Forced shots found the card clipped and colliding with `ATX24` at 9 agents, and at 14 (past the crowd guard) the band hid while the rail kept its 456px inset — dead left half, card off-screen. Fixed: `maxTowers 7` (a board has a fixed slot count; `window()` reports no width so this cannot be derived), agents past it collapse to a `+N` marker in its own empty slot with all names on the tooltip (NFR-6, same pattern as `uplink()`), the rail's inset now follows the crowd guard, and `railBus()` moved out of the guard with its own origin since the bus belongs to the rail rather than the band. Verified at 6/9/14 forced, dark; 1-agent state re-shot dark and light. |

### 2.2 Built, then reverted on review

| ID | Item | Outcome |
|---|---|---|
| T1-02 | Gold edge connector (140 contacts, two keying slots, long ground contacts) | **Removed.** Read as a stray dashed line rather than a connector. `C.gold` dropped from the board palette; silkscreen marks returned to their original offsets. |
| T2-11 | 45° dogleg trace routing | **Reverted** to the original vertical cable drop. `dogleg-l.svg` / `dogleg-r.svg` deleted, orphaned `svg` import removed. |

**Decision recorded:** vertical drops are preferred over 45° routing, and the board
strip should not terminate in an edge connector. Any future proposal for the
strip's bottom boundary must not reintroduce either.

### 2.3 Already in the board strip before this work

Chip towers with pin rows, die windows with program-coloured glow, context-gauge
fill in the chip body, billboards, coprocessor pads, vertical cable drops with
sliding packets, a 5V-jack backplane bus with R1/C1/R2/C2 SMDs, binary rain,
mounting holes, fiducials, `SC-77 REV 2.4` silkscreen, a DIP EEPROM day counter,
a seven-segment display with ghosted unlit bars, front-panel indicator lamps, an
UPLINK monitor for remote agents, and a board-wide alarm strobe.

Do not duplicate these.

---

## 3. Platform constraints

All verified against `~/.config/herdr-app/AGENTS.md`, `gpui-kit.d.ts`, `herdr.d.ts`
and the running app unless marked otherwise.

### 3.1 Clone before editing — binding

Every shipped mod is shared with `main` and `main-ctx`. Editing one in place
changes those layouts too. Each mod this spec touches **must** be cloned first:

```
herdr-app do mod.clone '{"name":"<mod>","as":"<mod>-sc"}'
```

then the layout node repointed at the clone. `mod.clone` rewrites the clone's own
asset paths. Already done for `spaces-sc`, `workspace-chrome-sc`,
`workspace-status-sc`.

### 3.2 What the UI layer can and cannot do

| Capability | Status |
|---|---|
| `div()`, flex, absolute positioning, borders, radius, gradients | available |
| `svg(path)` — monochrome, tinted with the element's text colour | available |
| `image(path)` — full colour, preserves source colours | available |
| `.loop(prop, {from,to,period})` — native ~30 fps pulse; `opacity`, `width`, `height`, `left`, `top` | available |
| `.frames(list, ms)` — cycles strings as the element's text, native, costs no elements | available |
| `.spin(ms)` — rotates an `svg` continuously | available |
| `.transition(...)`, `.spring(...)` | available |
| **Rotation / skew of a `div`** | **NOT AVAILABLE.** No transform in `gpui-kit`. Any non-axis-aligned geometry must be authored as an SVG asset. |
| HTML, CSS, web view, Node APIs, `setTimeout` | not available |
| Drawing outside the block | only via overlays / floats |

### 3.3 Layout-level paint

- `background` accepts a colour, `{ "gradient": [...], "angle": n }`, or
  `{ "image": "<path in home folder>", "fit": "cover" \| "contain" }`.
  **Assumption, unverified:** whether `image` accepts `.svg`. Documented examples
  use `.jpg`. Test before relying on it.
- Root-only: `titlebar`, `traffic_lights`, `window_blur`, `preview`,
  `terminal_menu`, `link_handlers`, `toast`, `terminal_opacity`, `terminal_padding`.
- `window_blur: true` frosts the desktop behind the window where the system can.
  Requires transparent `background` / `canvas` and a translucent `chrome`.

### 3.4 Verification limits

`herdr-app check <mod folder>` loads a mod once and validates the initial
description and eager native elements only. It does **not** lay out the mod, nor
run deferred rows, nested renders, or later async states. A passing check is
necessary, not sufficient — every item also needs `herdr-app shot` in the running
app. `herdr-app status` must report `errors: []`.

---

## 4. Cross-cutting requirements

These apply to **every** item below. A change that violates one is rejected
regardless of how good it looks.

| ID | Requirement |
|---|---|
| NFR-1 | **Density.** One hero element per region. The board strip is already near its budget at 190px. An addition that competes with an existing motif in the same region must replace it, not join it. |
| NFR-2 | **Element budget.** Static decorative elements per region ≤ 150. Animated elements (`loop`/`frames`) per region ≤ 12. Prefer `frames()` over per-element animation — it costs no elements. Current reference: binary rain is 84 static + 84 `frames`. |
| NFR-3 | **Motion.** Slow and intermittent. Nothing faster than a 350 ms period, and only the blocked-state strobe may use that. Continuous fast motion is rejected. |
| NFR-4 | **Contrast.** Real text sits on a solid plate (a chip body, a silkscreen panel, display glass), never floating over traces or texture. Must hold in both `silicon-city` and `silicon-city-light`. |
| NFR-5 | **Light/dark parity.** Every new colour is defined in both palettes and routed through `syncLook()` / `theme()`. No hardcoded colour that only works on dark FR4. |
| NFR-6 | **No information lost to decoration.** If a motif hides or delays a fact (a scroller, a coded readout), the plain fact must remain available — a tooltip is the minimum. |
| NFR-7 | **Theme-driven colour.** Prefer `theme()` keys over mod-local constants so the layout's light/dark mapping applies automatically. |
| NFR-8 | **Reversibility.** Each item is independently revertable. No item may leave orphaned assets, palette entries or imports when removed (see T1-02, T2-11). |
| NFR-9 | **Escape hatch preserved.** `ctrl-alt-shift-escape` must keep working. Never bind it. |

---

## 5. Requirements by tier

Each item: **Motif** → what it is in real hardware. **Target** → where it goes.
**Options** → the ways it could be done. **Recommendation** → the one to build.
**Acceptance** → how we know it is done. **Risk** → what could go wrong.

### Tier 1 — makes the window read as one board

---

#### T1-03 — Tab bar as a switch bank or ribbon header

**Motif.** A DIP switch bank (the little rocker switches on old hardware, set by
hand) or an IDC ribbon-cable header (the pin block a flat grey cable plugs onto,
with a pin-1 triangle and a polarity notch).
**Target.** `tabs` block, 42px. Requires cloning `tabs` → `tabs-sc`.

**Options.**

- **A. DIP switch bank.** Each tab is a rocker: up = settled, down = active. Reads
  instantly as hardware and maps a real app concept (`tab.settle`) onto a real
  switch position. 42px is enough for a switch body plus a label under it.
- **B. IDC ribbon header.** Each tab is a pin pair in a header block; the active
  tab's pin carries a ribbon stub. Denser, fits more tabs, but the tab *name* has
  nowhere to live, so it must go in a tooltip — a clear NFR-6 problem.
- **C. Socket row.** Each tab is a DIP socket with the tab name laser-etched into
  the body. Most legible of the three; least distinctive.

**Recommendation: A.** It is the only one of the three where the motif and the
app's actual state model agree. Keep the tab name as the switch label, not a
tooltip.

**Acceptance.**
- Switch position reflects `settled` on each tab; active tab is visibly distinct.
- Tab name legible at the default UI font size without hovering.
- Close affordance preserved and still clickable.
- Drag-to-reorder (if the shipped `tabs` mod supports it) still works.
- Check passes; shot shows ≥ 6 tabs without overflow damage.

**Risk.** The shipped `tabs` mod handles overflow, drag and the `+` menu. A rewrite
must preserve all of it. Read it fully before starting — this is the largest
single-mod rewrite in the spec.

---

### Tier 2 — new devices, none currently used

---

#### T2-06 — Resistor colour-band code carrying a real value

**Motif.** A through-hole resistor's 4-band code, where the bands *are* the value.
**Target.** Board strip, beside the existing backplane SMDs; or `spaces-sc` rows.

**Current gap.** The strip has plain grey SMD rectangles labelled `R1`/`C1`. They
are shaped like components but carry no data.

**Options.**

- **A. Encode ahead/behind commits** for the active space's branch.
- **B. Encode the blocked-agent count.**
- **C. Encode total context tokens in use** across all agents.

**Recommendation: A.** `spaces-sc` already computes ahead/behind, so the data
exists and needs no new source. Two significant digits plus a multiplier covers
the realistic range.

**Acceptance.**
- Bands follow the real E-series colour code (black 0 … white 9) exactly.
- A tooltip states the decoded value in words (NFR-6).
- Reads correctly on both palettes — brown and black bands are the risk on dark FR4.

**Risk.** Band colours are fixed by the standard and cannot be re-tinted for
contrast without making the code wrong. On the dark board, brown/black/violet may
be indistinguishable. Mitigation: a thin light outline per band, or reject this
item for dark and ship it light-only.

---

#### T2-07 — Crystal oscillator can

**Motif.** The small metal can with its frequency etched on top (`16.000 MHz`).
**Target.** Board strip console row, next to the clock.

**Options.**

- **A. Show the mod's actual notify tick** (currently 1 Hz) as the etched frequency.
- **B. Show agent throughput** — tokens/sec or tool-calls/min, scaled to look like
  a plausible crystal frequency.
- **C. Decorative only**, fixed frequency.

**Recommendation: A.** Honest, needs no new data, and the number is genuinely the
board's clock. B invents a unit and reads as fake precision.

**Acceptance.** Can body with two leads, frequency etched in mono, tooltip naming
what the figure actually is. Static — no animation (NFR-3).

**Risk.** Low.

---

#### T2-09 — Test points

**Motif.** The bare pads marked `TP1`, `TP2` that a probe touches to read a signal.
**Target.** Board strip, near the gauges they expose.

**Options.**

- **A. Hover reveals the raw value** behind a gauge (exact tokens / window, not the
  rounded percentage).
- **B. Click copies the value** to the clipboard.
- **C. Decorative pads only.**

**Recommendation: A.** It is the direct answer to NFR-6 for the existing context
gauge — the gauge shows a percentage, the test point shows the real numbers.

**Acceptance.** Pads are visually distinct from vias. Tooltip shows exact figures.
No layout shift on hover.

**Risk.** Low. `ctx.py` already returns tokens and window.

---

#### T2-10 — Nixie digit option for the clock

**Motif.** Cold-cathode tubes — warm orange, stacked digits at different depths,
visible wire mesh.
**Target.** Board strip console, replacing or alternating with the seven-segment.

**Options.**

- **A. Replace the seven-segment** with Nixie.
- **B. Settings toggle** between seven-segment and Nixie.
- **C. Seven-segment for the counter, Nixie for the clock** — two display
  technologies side by side.

**Recommendation: B.** A is a straight loss of working, verified work. C mixes two
eras in one 16px row and will read as inconsistent rather than rich.

**Acceptance.** Unselected digits visible as faint ghosts at depth (this is what
sells a Nixie). Warm orange defined in both palettes. Toggle persists across
restarts via mod state.

**Risk.** The depth effect needs stacked absolutely-positioned glyphs at low
opacity — element count per digit is ~10, so a 6-digit clock is ~60 elements.
Within NFR-2 but worth measuring.

---

#### T2-12 — V-score / mouse-bite divider

**Motif.** The perforated break-away edge where a panelised board snaps apart.
**Target.** The sidebar ↔ work boundary (currently a 1px `border` divider).

**Options.**

- **A. Mouse bites** — a dotted column of half-drilled holes.
- **B. V-score** — a scored groove line with a subtle highlight.
- **C. Both**, as real panels often have.

**Recommendation: A.** More recognisable than a groove at 1–3px wide, and it reads
as a boundary rather than decoration.

**Acceptance.** Implemented as the layout node's `divider`, or as a thin block, so
the resize handle still works. Hover/active divider colours preserved.

**Risk.** The sidebar boundary in `silicon-city.json` is `"resizable": false`, so
there is no drag handle to preserve — confirm that is still wanted before changing
the divider's look.

---

#### T2-13 — Breadboard power rails

**Motif.** The red and blue stripes down a solderless breadboard's power columns.
**Target.** `sidebar` background.

**Options.**

- **A. Full breadboard texture** — tie points and all.
- **B. Rails only** — two thin stripes at the sidebar's edges.
- **C. Reject.**

**Recommendation: B.** A puts a dense dot grid behind the spaces list and directly
violates NFR-4 (text over texture).

**Acceptance.** Stripes do not touch any text. Both palettes. Red/blue are the
only saturated non-status colours in the layout — confirm they do not get confused
with the `blocked`/`working` status colours.

**Risk.** Medium. Red is already load-bearing in this layout (blocked, alarm).
Introducing a decorative red risks diluting a real signal. **This item may need to
be rejected on that ground alone.**

---

#### T2-14 — Component designator grid

**Motif.** The `A1`…`H8` reference grid printed in a board's margin.
**Target.** Board strip margins.

**Options.** **A.** All four margins. **B.** Top and left only. **C.** Reject as noise.

**Recommendation: B.** Cheap, static, authentic, and it fills margin space that is
currently empty.

**Acceptance.** Low opacity, mono, does not collide with the existing `SC-77 REV 2.4`
silkscreen or the mounting holes. Static.

**Risk.** Low.

---

#### T2-15 — Logic gate glyphs

**Motif.** The IEC/ANSI symbols for AND, OR, XOR, NOT.
**Target.** `agent-tools` icons. Requires cloning `agent-tools` → `agent-tools-sc`.

**Options.**

- **A. Map gate to tool category** — a real, learnable mapping.
- **B. Arbitrary gate per tool** — decorative only.
- **C. Reject.**

**Recommendation: A** if a sensible category mapping exists; otherwise **C**.
Arbitrary symbols that look meaningful but are not are worse than plain icons.

**Acceptance.** A legend is reachable (tooltip or the help panel). Glyphs
distinguishable at 14px — XOR vs OR differ by one curve and may not survive.

**Risk.** Medium. Legibility at icon size is the real question; prototype one
before committing.

---

#### T2-23 — USB receptacle where machines attach

**Motif.** The USB-A port on a chassis — the shell cut-out, the plastic tongue
in the lower half, four contacts above it. Where a device physically plugs in.

**Target.** `sidebar-footer`, at the right end of the `Add machine` row —
the button that attaches a host sits beside the socket it would plug into.
Already cloned: `workspace-chrome-sc`.

**Options.**

- **A. Footer chassis port.** Receptacle in the `Add machine` row; a plug and
  accent tint appear when `machines()` lists hosts beyond this computer,
  blocked-red when one is `unavailable`, `×N` when more than one. Tooltip names
  each machine and its state.
- **B. Board-strip receptacle** on the backplane bus carrying UPLINK state.
  Rejected: it lands on the strip's bottom boundary, where the removed edge
  connector (T1-02) already failed review, and duplicates the UPLINK monitor.
- **C. Status-bar end.** A Type-C shell fits 28px, but T1-04's VFD glass owns
  the whole bar (NFR-1).
- **D. Type-C instead of Type-A.** Rejected at this size: the C-type shell
  collapses into a featureless pill below ~14px, while the A-type tongue and
  contacts still read as a connector. Revisit if the port ever gets a larger
  canvas.

**Recommendation: A — built.** `usb-port.svg` / `usb-plugged.svg`, ~24×14px,
`.ml_auto` in the machine row. One element, static, no animation.

**Acceptance.** Met: empty receptacle in dim with no machines attached; plug +
accent verified by forcing the count (no remote machine exists on this host —
state in reports that the condition was forced); blocked-red path written for
`unavailable` but unexercised. Verified in **both appearances**. Hidden on the
collapsed rail with the rest of the footer rows. Tooltip carries the fact
(NFR-6).

**Risk.** Low. Footer had headroom; the row's own click target is unchanged.

---

#### T2-24 — Terminal pane as a bench monitor

**Motif.** A desktop monitor on the workbench: plastic bezel around the panel,
a chin carrying the maker's silkscreen, an OSD source label and a power LED.
The board strip above becomes the pegboard wall the screen hangs under.

**Target.** `work-body` → the `main` block (`tab: active`) gets a `monitor`
wrapper: `bezel-top` (9px), `bezel-left`/`bezel-right` (10px), `monitor-chin`
(22px) — all one mod, `monitor-bezel`, selected by an `edge` prop. New mod,
no clone needed. Files/Changes stays outside the monitor.

**Options.**

- **A. Bezel around `main` only** — the terminal area is the screen.
- **B. Bezel around `work-body`** — Files/Changes joins the screen when open.
  Rejected: a side panel inside the display reads wrong.
- **C. Per-pane bezels** — every split its own monitor. Rejected for now:
  bezel per split costs space and the chin can't be per-pane.
- **D. Whole-window bezel** — the window itself is the monitor. Rejected:
  sidebar/strip/tabs inside a screen bezel reads oddly.

**Recommendation: A — built.** Chin carries `DP-1 · <tab>` (OSD source label),
`SILICON CITY` silk, and a `PWR` LED driven by the shown tab's worst agent
status: blocked = red slow blink, working = accent pulse, done = steady green,
idle/no agent = dim. Corner screws on the top strip and chin. `pane` radius
10→4 and gap 8→6 so the screen sits flush to the bezel.

**Learned while building.** In `gpui-kit`, `absolute` positioning only works
reliably on `div()` (not `h_flex()`), and `.right()`/trailing `px()` on
right-aligned content can push children past the clip edge — right-anchor with
`div().absolute().left(0).w_full()…justify_end()` plus `.mr()` on the child.

**Acceptance.** Met: bezel + chin render in **both appearances** (light and
dark shots); LED verified in the real `working` state (accent pulse);
blocked/done colours written but only reasoned, not yet forced. `check`
passes, `errors: []`, `main`/`main-ctx` untouched. Scanlines/glare *on* the
terminal are out of scope — the UI can't paint over terminal text (§3.2).

**Risk.** Low-medium. ~20px width and ~31px height taken from the terminal
area. The forced states for blocked/done LED colours still need a pass if
review wants them seen rather than reasoned.

---

#### T2-25 — Storage stick showing the working folder

**Motif.** An M.2 2280 NVMe stick seated under the lists — mass storage for
the bench. The paper label carries the focused pane's working folder the
way a drive's label carries its part number.

**Target.** `workspace-chrome-sc` with `props.drive`, in a 52px `ssd` block
at the end of `sidebar-lists` (below `agent-tools`).

**Options.**

- **A. M.2 stick + real `df` capacity** — fingers, screw head, paper label,
  path + free space.
- **B. 2.5" SATA SSD box** — a plain rectangle; less legible at 30px.
- **C. SD card / USB stick** — wrong scale for a sidebar block.

**Recommendation: A — built.** Stick is a dark PCB rounded rect: gold edge
fingers bottom-left (with the M-key gap), a gold-ringed screw head at the
right end, and a paper label (`NVME-2280` + `NNNG FREE` header, path in
mono beneath). Path comes from `focused().cwd` (fallback: active space's
`folder`, then `home()`), `~`-abbreviated, tail-kept at >30 chars
(`~/…/leaf`). Capacity is real: `df -k /` every 30s via `exec`, `on:` the
active space's machine so remote spaces report their own disk. Full path
and `NN% used · NNNG free` on the tooltip (NFR-6). Rail shows a vertical
stick glyph with a "storage" tooltip. `main`/`main-ctx` untouched.

**Learned while building.** The first `init` arg is not reliable as props
here — read `props()` inside `init` instead (`p?.drive` never fired the
poll; `props()?.drive` did).

**Acceptance.** Met: verified light, dark and collapsed rail; live `df`
shows `305G FREE`; `check` passes, `errors: []`. Costs ~52px of sidebar
height and one `df` exec per 30s per window.

**Risk.** Low. Revert = drop the `ssd` block from the layout and the
`drive`/`init`/`collectDisk` code in `workspace-chrome-sc`.

---

#### T2-26 — Accelerator card for the model families in use

**Motif.** A PCIe GPU card seated above the drive stick — the compute
engine of the bench. One labelled die per model family currently running
(Devin, Claude, Copilot, …), empty sockets ghosted, a cooling fan that
spins while any agent works.

**Target.** `workspace-chrome-sc` with `props.gpu`, in a 60px `gpu` block
between `agent-tools` and `ssd` in `sidebar-lists`.

**Options.**

- **A. PCIe card + die per model family** — bracket, fingers, labelled dies.
- **B. One die per agent** — rows of agents already exist; family is the
  interesting grouping.
- **C. GPU in the board strip** — towers already own compute there.

**Recommendation: A — built, then restyled Founders-Edition-style.** First
pass was a div-drawn PCB rect; at review it was reworked into an NVIDIA
Founders Edition–style face: `gpu.svg` (loaded via `image()` so its fills
survive — `svg()` is a theme-tinted mask) paints the PCIe bracket, gunmetal
shroud and the signature X frame converging on the fan well; live overlays
sit on top — 40 gold edge fingers along the bottom (x16 notch), `SC-RTX`
silk, four die slots (extra families past four are tooltip-only), and a
new `gpu-fan.svg` 7-blade axial fan (kept as `svg()` for the tint) spinning
in the well — 800ms/`t.working` when any agent is `working`,
1400ms/`t.blocked` when blocked (same rule as T2-21).
Families come from `app + program.key + program.name` substring-matched
against the silicon-city `PROGRAM` colour map — `program.key` alone is the
generic `agent` for most harnesses. Die border carries the agent's status
colour; die text is the family name in its program colour. Tooltip lists
each family with its agent count (NFR-6). Rail shows a die glyph.
`main`/`main-ctx` untouched.

**Acceptance.** Met: verified light, dark and collapsed rail; live state
shows `DEVIN` lit in `#38bdf8`; `check` passes, `errors: []`. Costs ~60px
of sidebar height; data is reactive `agents()` — no polls or execs.

**Risk.** Low. Revert = drop the `gpu` block and the `gpu()` method.

---

#### T2-27 — CPU socket on the board's left edge

**Motif.** The host CPU seated on the motherboard itself — the brain the
agent chip-towers run on. A real LGA package: retention frame with a
pin-1 gold marker and exposed contact rows, package substrate, and a
metal IHS lid engraved with the part number.

**Target.** `silicon-city`, `cpu()` method — an absolute-placed 58px
socket at `top(58) left(24)`, gated by the same `local.length <= 12`
crowd guard as `sysmon`.

**Options.**

- **A. Socket on the board** — physically right; shares `this.sys` so no
  new poll.
- **B. Third card in the sidebar bay** — reads as an add-in, and
  `workspace-chrome-sc` would need its own sysmon exec (mods can't share
  state).
- **C. Chip icon inside the SYS panel** — near-free but reads as a label,
  not a component.
- **D. Monitor chin** — thematically off (display electronics).

**Recommendation: A — built.** Socket frame `C.chip`/`C.pin` with a gold
pin-1 dot, a retention-lever bar on the right, and two exposed gold
contact rows (`goldPad` palette key). Inside: `C.die` substrate and an
`ihs` metal lid engraved `SC-86` / `cpu%` / `LGA-1` in `ihsInk`. The live
load shows two ways: an amber→red wash sweeps the lid
(`opacity = min(0.4, cpu/220)` — invisible at idle, reads warm under
load), and the lid border turns `C.red` with a 900ms pulse at ≥90
(1600ms pulse from 60–89). Tooltip mirrors the sysmon tip (`host CPU
N% · load … · MEM N% …`). Three new palette keys per appearance
(`ihs`, `ihsInk`, `goldPad`).

**Acceptance.** Met: verified both appearances — dark shows the gunmetal
lid, light the ceramic-white socket; live sample etched `13%`→`14%`
across shots; `check` passes, `errors: []`. Data is the existing
`this.sys` sample — zero added cost.

**Risk.** Low. Revert = remove `this.cpu()` from the render guard and
delete the method + the three palette keys.

---

#### T2-28 — DIMM bank beside the CPU socket

**Motif.** Memory sticks in the RAM bank where they physically sit —
immediately right of the processor socket. Completes the board's iconic
CPU + DIMM cluster; gives `mem%` (already sampled) a physical home.

**Target.** `silicon-city`, `dimm()` — `h_flex` at `top(58) left(92)`,
two 12×56 slots, inside the same crowd guard.

**Recommendation — built.** Slot A populates while a `mem` sample
exists, slot B engages at ≥50% (dual-channel read). Each populated stick
is a 10×52 PCB (`C.die`) carrying eight DRAM chips lit up to `mem%` on
the SYS panel's green→amber→red ramp, peak chip shimmering (700ms), a
gold-finger row with centre-notch at the contact edge. Empty slots are
bare `C.monitor` channels with ghosted contact dots. Tooltip reports
`MEM N% pressure (used/free)` and the dual-channel rule.

**Acceptance.** Met: verified both appearances — slot A populated with
one lit chip at 16%, slot B dark with ghost contacts; `check` passes,
`errors: []`. Data is the existing `this.sys` sample — zero added cost.

**Risk.** Low. Revert = drop `this.dimm()` from the render guard and
delete the method.

---

### Tier 3 — structural, decide before building

---

#### T3-16 — POST-code notifications

**Motif.** Power-on self-test: a beep code and a two-digit hex error code instead
of a message.
**Target.** `toast` mod. Root-only `"toast": "toast-sc"` in the layout.

**Options.**

- **A. Hex code plus the message** — motif as a prefix, text intact.
- **B. Hex code only**, message on hover.
- **C. Hex code plus the system's own notification** via `notify-send`/equivalent.

**Recommendation: A.** B fails NFR-6 outright: a notification you must hover to
read is a notification you will miss.

**Acceptance.** Every `notify()` level (`title`, `body`, `level`, `icon`, `action`,
`timeout`) still renders and `action` still fires. Unknown-mod fallback to the
shipped `toast` verified by temporarily renaming the clone.

**Risk.** High. Notifications are the app's error channel. A broken `toast-sc`
means silent failures. Must be tested against a real `notify()` before adoption.

---

#### T3-17 — Datasheet pin-configuration menu

**Motif.** The pin-configuration table on page 1 of a datasheet.
**Target.** `menu` mod. Root-only `"terminal_menu": "menu-sc"`.

**Options.** **A.** Full table with pin numbers per item. **B.** Datasheet framing
(header, part number, rules) around a normal menu. **C.** Reject.

**Recommendation: B.** A makes every menu item wider and slower to scan for the
sake of the joke.

**Acceptance.** Every shipped menu action present and firing. Keyboard navigation
intact. Right-click and Shift+right-click both open it.

**Risk.** Medium-high. Same class as T3-16 — a core interaction path.

---

#### T3-18 — Die-shot or PCB photo background

**Motif.** The iridescent purple-blue photomicrograph of a real silicon die.
**Target.** Root `background`, behind translucent chrome, with `window_blur`.

**Options.**

- **A. Die-shot photograph** at low opacity.
- **B. Generated PCB artwork** — authored, not photographed.
- **C. Keep the current gradient.**

**Recommendation: C for now.** A needs an image we have the rights to, and both A
and B put a busy field behind every panel in the window, which is NFR-4's worst
case at the largest possible scale.

**Prerequisite if pursued.** Confirm whether layout `background.image` accepts SVG
(§3.3) — if not, B requires rasterising, and the asset must then be regenerated at
each display scale.

**Risk.** High. Licensing for A; legibility for both.

---

#### T3-19 — Bangalore fusion

**Motif.** Route the backplane traces along real Bengaluru road geometry, or shape
a chip's pin-out as the Outer Ring Road.
**Target.** Board strip backplane.

**Options.**

- **A. ORR as a chip outline** — the ring is already a closed loop, so it reads as
  a package outline with pins where the radial roads meet it.
- **B. Trace routing following major arterial roads.**
- **C. A wafer-map logomark whose die grid matches the city's ward grid.**

**Recommendation: A.** It is the only one of the three that is legible at strip
size; B becomes an unreadable tangle at 190px, and C is invisible at 21px.

**Acceptance.** Recognisable to someone who knows the city, and still reads as a
chip package to someone who does not. Authored as an SVG asset (no rotation
available — §3.2).

**Risk.** Medium. This is the item that makes the layout specifically *Silicon
City* rather than generic circuit decoration, so it has the highest payoff and
deserves a prototype before a verdict.

---

## 6. Verification procedure

Per item, in order. An item is not done until all five pass.

1. `herdr-app check mods/<mod>` → `check passed`. Note the known pre-existing
   `cx.timer.every` reload warning in `silicon-city`; it is unrelated.
2. `herdr-app status` → `errors: []`, and no `<name>.error` file beside the edited
   layout/mod.
3. `herdr-app shot` → inspect spacing, contrast, overlap and clipping at the real
   window size.
4. Repeat 3 in the **other** appearance (Settings → Look → Appearance → Light/Dark).
   Everything shipped so far has been verified in **light only**; dark is reasoned,
   not seen. **This is an open gap.**
5. Confirm `main` and `main-ctx` are unchanged:
   `grep -c "<mod>-sc" layouts/main.json layouts/main-ctx.json` → `0`.

For conditional states (T2-08's heatsink, blocked/alarm states), temporarily
force the condition, shoot, then restore — and state in the report that the
threshold was forced.

---

## 7. Open questions

| # | Question | Blocks |
|---|---|---|
| Q1 | Dark appearance has never been visually verified. Should a dark pass be scheduled before any further items? | All |
| Q2 | Does layout `background.image` accept SVG? | T3-18 |
| Q3 | Is decorative red acceptable given red is load-bearing for `blocked`/alarm? | T2-13 |
| Q4 | Is there a real tool-category → logic-gate mapping, or is it arbitrary? | T2-15 |
| Q5 | Is the sidebar divider wanted as non-resizable, as currently configured? | T2-12 |
| Q6 | Are `toast` and `menu` acceptable to replace at all, given they are error and interaction paths? | T3-16, T3-17 |
| Q7 | Priority order for Tier 2 — nothing in it is sequenced yet. | Tier 2 |

---

## 8. Change log

| Date | Change |
|---|---|
| 2026-12-03 | Initial draft. T1-01, T1-01b, T1-04, T1-05, T2-08 built and verified. T1-02 (edge connector) and T2-11 (45° routing) built then reverted at review; recorded as decisions in §2.2. |
| 2026-12-03 | T2-14 designator grid built (top + left margins) and verified in both appearances; partially closes Q1's dark-verification gap for the board strip. |
| 2026-12-03 | Dark appearance pass (Q1) run across the whole window via `herdr-app shot` at native size. All built items verified legible: brand, spaces, agent-tools, footer, tabs, board strip (designators, silkscreen, chips, drops, console row, lamps), pane header, status bar. No `.error` files; `main`/`main-ctx` untouched. T2-08 heatsink still unverified in dark — needs a forced >85% context state. |
| 2026-12-03 | T2-20 host-load supervisor built and verified in both appearances (full-window dark + light pass) and in a forced 97% CPU / 93% MEM state — threshold forced via a stubbed `sysmon.py`, restored after the shot. ~22 static elements, ≤3 animated (heartbeat LED + 2 peak-segment shimmers), one extra `exec` per 15s tick. `main`/`main-ctx` verified clean of `-sc` references. |
| 2026-12-03 | T2-21 space cooling fan built (`spaces-sc/fan.svg` + one `.when` in `row()`); verified in dark — spins only on rows whose space has a `working`/`blocked` agent. New `GLASS` constant added for always-dark display plates (used by T2-20 labels). |
| 2026-12-03 | `agent-tools` cloned to `agent-tools-sc` (§3.1) and the layout node repointed. T2-22 tool-call counter built and verified in dark (`×8 1✗` live). Shipped `agent-tools` untouched — `main`/`main-ctx` unaffected. |
| 2026-12-05 | T2-23 USB receptacle built in the sidebar footer (`usb-port.svg`/`usb-plugged.svg` on the `Add machine` row, driven by `machines()`). Verified in both appearances; the plugged state was forced for the shots since no remote machine is attached on this host — restore confirmed after. `main`/`main-ctx` clean. |
| 2026-12-05 | T2-24 bench monitor built: `monitor-bezel` mod (new, `edge` prop) + `monitor` wrapper around `main` in `silicon-city.json`; `pane` radius 10→4, gap 8→6. Verified in both appearances; LED live in `working`. During the pass: `appearance` flipped to dark via settings.json and restored; `absolute` found unreliable on `h_flex` and `.right()`/trailing padding pushed right-aligned children past the clip edge — chin uses `div().absolute().left(0).w_full()…justify_end()` + `.mr()`. `check` clean, `errors: []`. |
| 2026-12-05 | T2-20 sysmon restyled as an LED display: bargraph rect segments → round LED dots (`size(4).rounded(2)`) with a low-opacity bloom halo behind the shimmering peak dot; text % digits → 5×7 dot-matrix glyphs (`DOT5` ROM, same shape as `workspace-status-sc`'s lamp ROM; `-`/space added for the `--` no-sample state), tinted by level (cyan <60, amber ≥60, red ≥90). Panel widened 86→98 for the digit block. After review the plate was made appearance-following: bg `C.monitor`→`C.glass` (frosted `#dcebf2` in light), plus new per-mode keys `segDim` (unlit-LED ghost) and `plateInk` (label ink) — `seg7`, the uplink screen and other `C.monitor` recesses stay dark. `SEG_OFF` `#16202e`→`#1e2c40` for the remaining dark glass. Verified in both appearances; `check` clean. |
| 2026-12-05 | Spaces list MRU sort — built, verified live, **reverted same day at review** (`spaces-sc` restored; `spaces.recent` localStorage key left inert). Approach recorded for reuse: `checkNew` stamped the active space's id into a `localStorage` map pruned to live ids; `byRecent()` stable-sorted a copy of `ordered()`'s rows with worktree families moving as one. Near-zero cost, but rejected on UX: rows teleport under the cursor on switch, manual drag order is overridden visually, and `space.select {index}`/ctrl-N target model order, not the visible order. |
| 2026-12-05 | T2-25 storage stick built: `ssd` block (52px) added under `agent-tools` in `silicon-city.json`, rendered by `workspace-chrome-sc` `props.drive` — M.2 stick with gold fingers, screw head and a paper label carrying `focused().cwd` plus real `df -k /` capacity polled every 30s `on:` the active space's machine. Learned: use `props()` inside `init` — the init props arg didn't carry `drive`. Verified in both appearances and on the collapsed rail; `check` clean, `errors: []`. |
| 2026-12-05 | Rail-review fixes: (a) the pane's `focus` accent border floated inside the bezel across the 6px `gap`, reading as a stray line outside the monitor — `pane.gap` 6→0 so the pane frame sits flush against the bezel's inner shadow; (b) the collapsed rail had no expand affordance — `agent-tools-sc` now swaps its header for a `»` (chevron-right, accent) "Show sidebar" button when `narrow()`, calling the same `layout.resize`+`setShared` toggle as the brand button (helper duplicated — mods can't share code). Verified collapsed and restored; `check` clean, `errors: []`. |
| 2026-12-05 | T2-26 accelerator card built: `gpu` block (60px) between `agent-tools` and `ssd`, `workspace-chrome-sc` `props.gpu` — PCIe card with bracket, edge fingers, four family-labelled dies and a spinning fan. Learned: `program.key` resolves to generic `agent` for Devin — family detection substring-matches `app + program.key + program.name` against the `PROGRAM` map instead. Verified in both appearances and on the rail; `check` clean, `errors: []`. |
| 2026-12-05 | T2-26 restyled to an NVIDIA Founders Edition–style face: new `gpu.svg` card (bracket, gunmetal shroud, X frame converging on the fan well) loaded via `image()` — **`svg()` renders as a theme-tinted mask, `image()` preserves the file's colours** — plus `gpu-fan.svg` 7-blade axial fan kept as `svg()` so `.spin()` + `text_color` tinting still work; dies/fingers/silk remain live div overlays on top. Verified in both appearances and on the rail; `check` clean, `errors: []`. |
| 2026-12-05 | T2-27 host CPU socket built: `cpu()` in `silicon-city` — LGA package absolute-placed at `top 58 / left 24` on the board's left edge (retention frame, pin-1 gold dot, exposed contact rows, substrate, IHS lid engraved `SC-86`/`cpu%`/`LGA-1`). Live load = amber→red wash over the lid (`min(0.4, cpu/220)`) + red 900ms pulsing border ≥90 (1600ms at 60–89). Reads `this.sys` — same sample as sysmon, no extra poll; same `local.length <= 12` crowd guard. New palette keys `ihs`/`ihsInk`/`goldPad` in both appearances. Verified dark + light (lid `13%`→`14%` across shots); `check` clean, `errors: []`. |
| 2026-12-05 | T2-28 DIMM bank built: `dimm()` in `silicon-city` — two 12×56 slots at `top 58 / left 92`, right of the CPU socket. Slot A populates while `mem` samples, slot B at ≥50% (dual-channel read); each stick carries eight DRAM chips lit on the SYS segment ramp (peak shimmering) plus a gold-finger row with centre notch; empty slots ghost contact dots. Same `this.sys` sample and crowd guard — zero added cost. Verified both appearances; `check` clean, `errors: []`. |
| 2026-12-05 | **Floorplan redesign (T2-29…T2-33)** — the strip's components were individually correct but arranged by collision-avoiding absolutes with no copper between them, so the board read as a parts tray. Built: one `FLOOR` coordinate system; a `socketBand()` in real order (rear I/O with `DP-1`/LAN, VRM phase array on `cpu%`, CPU socket, serpentine memory fan-out, DIMM bank); a PCIe slot rail that seats the towers and ghosts its empty positions; an x16 lane bundle from socket to rail; a 24-pin ATX header on the right edge. Copper is authored as SVG (`fanout.svg`, `lanes.svg`) — one element per bundle, since `div` cannot be rotated (§3.2). Learned: `tooltip` is not wired on `svg()` — it needs a `div`/`h_flex`/`v_flex` wrapper (the shell warns on check). Two review passes: the lane bundle was thick/bright and read as a ribbon cable (thinned, widened pitch, dimmed); empty slots were filled `C.monitor` and out-weighed the populated one in light, then filled `C.standby` and were the loudest thing on the dark board — settled on board-coloured moulding + `C.pin` outline, correct in both. Verified **dark and light**; `check` passes, `errors: []`, no `.error` files, `main`/`main-ctx` untouched. **Confined to `mods/silicon-city/` — `layouts/silicon-city.json` is byte-identical, so revert is one mod.** Backups: `backups/herdr-app-20261205-183119.tar.gz`, `…-183908-pre-floorplan.tar.gz`. Still open: Q-A (grow the strip to bring the GPU and M.2 onto the board) and Q-B (retire the binary rain) — both declined for now as they spend terminal height / remove working work. |
| 2026-12-05 | **GPU and M.2 moved onto the board (T2-34, T2-35)** — closing the last of the floorplan work's D4 ("parts in the wrong enclosure"). The `gpu` (60px) and `ssd` (52px) sidebar blocks were removed from `silicon-city.json` and both devices re-rendered inside `silicon-city`: the accelerator seated in the x16 slot at the end of the PCIe rail, the stick flat in an `M.2_1` socket right of the DIMM bank. **Q-A is answered no: the strip stayed at 190px.** The premise behind option A was wrong — the GPU face is already drawn at a slot-mounted card's aspect (248×46), so it needed a slot, not more height. 112px of sidebar height returned to the spaces and agent-tools lists. One real bug found by shot: the M.2 at `left 240` rendered straight through the agent tower, since the tower column is ~115px tall and occupies the band as well as the rail — fixed by pushing the rail to `slotsX 456` and lengthening `lanes.svg` to 352 wide. Verified **dark and light**; `check` passes, `errors: []`, no `.error` files, `main`/`main-ctx` untouched. Backup: `backups/herdr-app-20261205-185203-pre-gpu-disk.tar.gz`. **Known orphan:** `workspace-chrome-sc` keeps its now-unreachable `gpu()`/`drive()`/`collectDisk()` and its copies of `gpu.svg`/`gpu-fan.svg`. Left in place deliberately so reverting the layout JSON alone restores the sidebar cards — strictly an NFR-8 orphan, and a cleanup decision rather than a bug. |
| 2026-12-05 | T2-36 slot bus built after a "are they connected?" review of T2-34/T2-35 — they were not. Root cause of the two failed M.2 stubs recorded for reuse: `lanes.svg`'s traces sit at viewBox y 20–36 of a 40px box, i.e. strip y 124–140, which is not where the earlier arithmetic put them. `check` clean, `errors: []`, verified dark and light. Backup: `backups/herdr-app-20261205-190325-pre-wiring.tar.gz`. Links still undrawn and why: `DP-1`→monitor and `ATX24`→status bar both have to cross the console row and a block seam (§3.2); VRM→socket has no trace despite being adjacent. |
| 2026-12-05 | T2-37 GPU redraw. **Re-learned the hard way: `svg()` renders as a theme-tinted mask — explicit fills inside it are ignored.** The 9-blade fan drawn with solid blades collapsed into a single cyan flower with no hub; fixed by drawing the blades as outlines (`fill="none"`, `stroke="currentColor"`) so the mask is the blade edges and the dark well reads between them. The fan stays `svg()` rather than `image()` because `.spin()` and `text_color` need it. This is the same fact §2.1/T2-26 already recorded — worth not losing again. `check` clean, `errors: []`, verified dark and light. |
| 2026-12-05 | T2-38 built after "what happens with more than 5 agents?". Forced 6/9/14 via a temporary stub duplicating the live agent (removed; `grep FORCE` → 0). Measured limit: rail space is ~1066px at a 1920 window after the inset and right-edge headers, each tower column is 106px and the card block 264px, so 7 towers fit — the collision starts at 8, correcting §10's "roughly 8" estimate. **Open:** narrow windows remain unhandled — below ~1200px the band and the card collide regardless of agent count, and no API exposes the width; fixing it means making the band a flex sibling of the rail instead of an absolute overlay. |
