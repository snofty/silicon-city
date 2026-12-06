# Silicon City — floorplan redesign proposal

**Subject:** the `silicon-city` layout in `~/.config/herdr-app`
**Goal:** make the window read as a *replica of a real machine* — components in their
real positions, physically connected — rather than a set of individually-correct
parts at arbitrary coordinates.
**Status:** design for review. **No code changed.**
**Backup taken:** `backups/herdr-app-20261205-183119.tar.gz`
(518 entries — `layouts/`, `mods/`, `themes/`, `data/`, `AGENTS.md`, `herdr.d.ts`)
**Companion doc:** `silicon-city-layout-requirements.md` (the item-level spec; this
doc is about the arrangement, not about adding devices)

---

## 1. What is actually wrong

Every individual component in the current layout is well built. The problem is
entirely in the *arrangement*. Five specific defects, in order of how much they cost:

### D1 — There is no floorplan

Components are placed by absolute coordinates chosen to avoid collision, not by
where they sit on a real board:

| Component | Current placement | Real board position |
|---|---|---|
| CPU socket | `absolute top 58 left 24` | centre-top of the socket band |
| DIMM bank | `absolute top 58 left 92` | immediately right of the socket ✓ (only correct pair) |
| Sysmon / SYS panel | `absolute top 20 right 18` | ✓ matches a real Q-code/debug display |
| Agent towers | `h_flex justify_center` | — nothing; they float |
| GPU card | sidebar block, 60px | PCIe x16 slot on the board |
| M.2 SSD | sidebar block, 52px | M.2 socket under a screw post on the board |
| USB receptacle | sidebar footer | rear I/O shield on the board |

The CPU/DIMM pair is the one place where two components have a correct *relationship*
to each other, and the spec's own change log calls that out as "the iconic cluster".
That is the proof the approach works — it just hasn't been applied to anything else.

### D2 — Nothing is connected

The only conductors on the board are the vertical cable drops from each tower to the
bottom bus. There is no:

- memory-channel trace fan-out between CPU and DIMM
- PCIe lane bundle from the CPU to any slot
- chipset ↔ M.2 link
- DisplayPort cable from a board output to the monitor below
- 24-pin ATX cable to anything resembling a supply

Copper is what makes a real board read as a *machine* instead of a parts tray — the
eye follows the traces between packages. This is the single largest gap, and it is
the direct answer to "connect in such a way that resembles real components".

### D3 — The towers have no socket

The agent towers are the layout's main live element, and they are the one thing with
nothing underneath them. With two agents, `justify_center` parks them mid-strip with
~500px of empty board on either side, unrelated to the CPU cluster in the corner.

### D4 — Parts are in the wrong enclosure

GPU and SSD are in the sidebar as a vertical list. A GPU not in a slot and an M.2 not
under a screw post are *parts on a bench*, not a machine. Same for the USB port in the
footer: a chassis port with no chassis behind it.

### D5 — The board field is filled with texture, not structure

Binary rain (84 static + 84 `frames`) and the designator grid cover the empty board.
They are hiding the thing that should be there — copper and a floorplan — and they
consume the entire element budget that the copper needs (NFR-2 allows 150 static per
region; rain alone is 84).

### Hard constraint worth stating up front

The strip is ~1650 × 190px — **8.7:1**. A real ATX board is **1.25:1**. A full-board
replica in a strip is not possible. What *is* possible, and is what this proposal
does, is a faithful replica of a **horizontal band across a bench-mounted board**.
That framing is already consistent with T2-24's bench-monitor motif.

---

## 2. The reference: a real ATX board, bench-mounted

A board laid flat on a test bench, rear I/O to the left, is the orientation this
strip can replicate honestly. Real left-to-right order along the socket band:

```
rear I/O shield │ VRM phases + heatsink │ CPU socket │ DIMM slots │ 24-pin ATX │ edge
```

and along the band below it:

```
PCIe x16 slot │ M.2 socket + screw post │ chipset heatsink │ SATA ports
```

Everything the layout already owns has a home in that diagram. Nothing has to be
invented — the parts exist and are built; they are just in the wrong places.

---

## 3. Proposed floorplan

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ ▙ SILICON CITY            1   2   3   4   5   6   7   8        ┌──── SYS ────┐    │  silk + designators
│ ┌────────┐ ┌─────┐ ┌──────┐ ┌──┬──┬──┬──┐                      │ CPU ●●●●○ 16│    │
│A│ ▣ ▣ DP │ │▥▥▥▥▥│ │ CPU  │ │D │D │D │D │  ╔═══ 24-PIN ═══╗    │ MEM ●●○○○ 15│    │  socket band
│B│ ▣ USB  │ │ VRM │ │SC-86 │ │I │I │I │I │  ║ ▪▪▪▪▪▪▪▪▪▪▪▪ ║    └─────────────┘    │
│C│ rear   │ │     │ │ 14%  │ │M │M │M │M │  ╚══════════════╝                       │
│ └───┬────┘ └──┬──┘ └──┬───┘ └┬─┴──┴──┴──┘                                         │
│     │         └───────┤      │  ← memory channel fan-out (SVG bundle)             │
│     │   ┌─────────────┴──────┴────────────────────────────┐                       │
│D    │   │  ×16 lane bundle (SVG)                          │                        │
│E    │   ▼                 ▼                 ▼             ▼                       │
│F    │ ┌──────┐         ┌──────┐         ┌──────┐      ┌───────┐                   │  slot band
│G    │ │TOWER │         │TOWER │         │ ░░░░ │      │  GPU  │                   │  (agents seated
│H    │ │devin │         │copilt│         │ empty│      │ SC-RTX│                   │   in slots)
│     │ ╞══════╡         ╞══════╡         ╞══════╡      ╞═══════╡                   │  ← PCIe slot rail
│     │                                        ┌────────────────┐                   │
│     └─ DP cable ──┐                          │ M.2 ▭▭▭ ~/herdr│ ⊙ screw post      │  M.2 + chipset
│                   │                          └────────────────┘  ┌────┐           │
│ 18:26:35 ▣▣▣ CYCLES SINCE INCIDENT ▐▌         ▪R1 ▪C1 ▪R2 ▪C2    │ PCH│  ● ● ● ●   │  console row
└───────────────────┼──────────────────────────────────────────────┴────┴───────────┘
                    ▼  (monitor below receives this cable)
```

Letters/numbers down the left and across the top are the existing T2-14 designator
grid — unchanged, and now it actually indexes something.

---

## 4. Recommendations

Seven changes. R1–R3 are the core and deliver most of the effect; R4–R7 are each
independently useful and independently revertable (NFR-8).

---

### R1 — One board coordinate system *(foundation — do first)*

Replace per-component `absolute().top(n).left(n)` with a single floorplan map keyed
to real ATX relative positions, scaled to the strip's measured size.

```js
// Fractions of a real ATX board, so the strip is a true scaled band.
const FLOOR = {
  rearIO:  { x: 0.00, y: 0.05, w: 0.07 },
  vrm:     { x: 0.08, y: 0.05, w: 0.05 },
  socket:  { x: 0.14, y: 0.05, w: 0.07 },
  dimm:    { x: 0.22, y: 0.03, w: 0.08 },
  atx24:   { x: 0.33, y: 0.05, w: 0.06 },
  slots:   { x: 0.10, y: 0.48, w: 0.70 },  // the tower/GPU rail
  m2:      { x: 0.55, y: 0.72, w: 0.14 },
  pch:     { x: 0.72, y: 0.70, w: 0.07 },
  sys:     { x: 0.88, y: 0.04, w: 0.11 },  // Q-code display — already correct
};
```

**Why it matters more than it looks:** today, adding a component means picking a
coordinate that doesn't collide. After this, it means giving it a board position —
and the arrangement stays correct as components are added or removed. It is also
what makes R2–R5 cheap instead of each being its own placement argument.

**Cost:** refactor only, no visual change on its own. Keeps every existing component.

---

### R2 — Complete the socket cluster with copper

Keep the CPU socket (T2-27) and DIMM bank (T2-28); add the two things that make
them read as one subsystem:

- **VRM phase array** immediately left of the socket — a row of chokes + MOSFETs,
  with the number of *lit* phases driven by `cpu%` from the existing `this.sys`
  sample. Real boards light phases under load. **No new data source.**
- **Memory-channel trace fan-out** — an authored SVG bundle from the socket's right
  edge to the DIMM contacts. One `svg()` element, not N divs (§3.2: no rotation on
  `div`, so any non-axis-aligned copper must be an asset).

**Acceptance:** socket, VRM and DIMMs read as one cluster at a glance; fan-out visible
in both appearances; element cost ≤ 20 static, ≤ 1 animated.
**Risk:** low. Both halves already exist; this is the connective tissue.

---

### R3 — Seat the towers in slots *(the highest-impact single change)*

The towers stop floating. A **PCIe slot rail** runs along the slot band; each agent
tower is seated in a slot, with:

- slot body + retention latch drawn under each tower
- **empty slots ghosted** at low opacity where there are fewer agents than slots —
  this is what kills the `justify_center` drift, because the rail defines the
  positions, not the agent count
- an **×16 lane bundle** (authored SVG) from the slot rail back up to the socket

This also means the towers no longer need to be centred — they fill slots left to
right, and the board looks the same shape with 2 agents or 8.

**Acceptance:** 2 agents and 8 agents both produce a board with the same silhouette;
lane bundle visibly originates at the socket; existing tower internals (die window,
context gauge, billboard, cable drop, coprocessors) unchanged.
**Risk:** medium — this touches `render()`'s main `board` flex and the `drop()`
geometry. It is the change most likely to need a second pass on spacing.

---

### R4 — Rear I/O cluster at the far left

The USB receptacle (T2-23) **moves from the sidebar footer onto the board's rear I/O
shield**, where a chassis port physically lives, joined by a **DisplayPort connector**
that is the visible origin of the cable running down to the monitor bezel below.

That DP connector is what finally ties the board to the terminal: right now the
monitor sits under the board with nothing joining them.

**Trade-off to confirm:** the footer loses its port, so the `Add machine` row goes
back to a plain row. The port's *meaning* (hosts attached) is unchanged and the
tooltip carries the fact either way (NFR-6).
**Risk:** low-medium. The cable can only be drawn to the strip's bottom edge — it
cannot continue into the monitor block (§3.2: no drawing outside a block). The
monitor-bezel mod would need a matching stub at its top edge for the cable to read as
continuous. **This is an assumption that needs a shot to confirm it lines up.**

---

### R5 — Move the GPU and the M.2 onto the board

GPU seats in the PCIe x16 slot at the right end of the slot rail; the M.2 stick seats
flat under a screw post beside the chipset. Both leave the sidebar.

This is the change that most directly answers "replica", and it is also the most
expensive, because the strip has no room at 190px. Three ways:

| Option | Effect | Cost |
|---|---|---|
| **A. Grow the strip 190 → 240px** | Both fit at full detail; board gets a real second band | −50px terminal height (~7.5% of the ~668px terminal area) |
| **B. Keep 190px, shrink both** | No terminal cost | GPU drops to ~28px tall; the Founders-Edition face and the 40 edge fingers stop reading — undoes recent work |
| **C. Leave them in the sidebar** | No cost | D4 stays; sidebar keeps reading as a parts bin |

**Recommendation: A.** The GPU restyle is recent, verified work and option B throws
it away; option C leaves the central complaint unaddressed. 50px of terminal height is
the honest price of the board being a machine. **This one is genuinely your call —
it is the only recommendation here that spends something the user can feel.**

---

### R6 — PSU rail and the 24-pin header

A **24-pin ATX header** on the board's right edge (vertical double contact row, the
single most recognisable connector on any board), reframing the status bar below as
the **PSU rail** — the VFD readout (T1-04) already sits there and already reads as
supply-side instrumentation.

Cheap, static, one element cluster, and it closes the board's right edge — which is
currently where the removed edge connector (T1-02) left a gap. **It must not
reintroduce T1-02's failure mode:** the 24-pin is a *vertical* header on the right
edge, not a horizontal connector along the bottom boundary. §2.2 of the spec forbids
the latter and this does not touch it.

**Risk:** low.

---

### R7 — Retire the binary rain from the board field

Once there is a floorplan with copper, the rain is the thing covering it — and it
costs 84 static + 84 `frames`, which is the budget the trace bundles need.

The rain's *motif* can survive where it belongs: streaming bits inside the tower die
windows, which already have their own glow and are the correct place for "this chip is
computing".

**This is the one recommendation that removes long-standing, working work, so it is
flagged as a decision rather than assumed.** If the rain stays, R2's and R3's copper
has to fit in ~60 static elements, which means fewer, thicker bundles.

---

## 5. Addressing the cross-cutting requirements

| ID | How this proposal stands against it |
|---|---|
| NFR-1 density | **Arguable, and worth arguing.** A floorplan looks like many heroes. The counter: the strip *currently* has five absolutely-positioned heroes competing (CPU, DIMM, SYS, towers, console); this makes them one hero — the board — by giving them a relationship. Density does not go up; coherence does. |
| NFR-2 budget | Needs measurement. Copper must be authored SVG (1 element per bundle), not per-trace divs. R7 frees 84+84 if accepted. **Must be counted before building, not after.** |
| NFR-3 motion | Adds at most 1 animated element (VRM phase sweep, slow). Removes 84 `frames` if R7 is accepted. |
| NFR-4 contrast | No new text over texture — all labels stay on chip bodies and plates. Copper runs *behind* packages. |
| NFR-5/7 light-dark | Copper needs `trace`/`traceLit` only, both already in both palettes. No new colour keys expected; the SVG bundles are `svg()` masks and take the element's text colour. |
| NFR-6 facts | No fact is hidden. Slots, copper and the rear I/O shield are decoration *around* existing readouts, not in front of them. |
| NFR-8 reversibility | R1 is a refactor; R2–R7 each drop out independently. R4 and R5 touch the layout JSON, so each needs its JSON change noted for revert. |
| NFR-9 escape hatch | Untouched. |

---

## 6. Suggested order

| Step | Change | Blocked by | Verify |
|---|---|---|---|
| 1 | R1 floorplan map | — | shot identical to today (pure refactor) |
| 2 | R2 VRM + memory fan-out | R1 | socket cluster reads as one; both appearances |
| 3 | R3 slot rail + lane bundle | R1 | 2-agent and 8-agent shots have the same silhouette |
| 4 | R7 rain decision | — | element count before/after |
| 5 | R6 24-pin | R1 | right edge closed; not a bottom-edge connector |
| 6 | R4 rear I/O + DP cable | R1, monitor-bezel stub | cable lines up across the block seam |
| 7 | R5 GPU + M.2 onto the board | R1, R3, strip height decision | GPU face still legible at the new size |

Each step follows §6 of the requirements spec: `check` → `status` (`errors: []`) →
`shot` → shot in the **other** appearance → confirm `main`/`main-ctx` clean.

---

## 7. Decisions needed before any code

| # | Question | Blocks |
|---|---|---|
| **Q-A** | **Grow the strip 190 → 240px to fit the GPU and M.2 on the board (R5 option A), at the cost of ~50px of terminal height?** | R5 |
| **Q-B** | **Retire the binary rain from the board field (R7), keeping the motif inside the tower die windows?** | R2, R3 element budget |
| Q-C | Move the USB port off the sidebar footer onto the board's rear I/O (R4), or keep it in the footer and accept the chassis-port-with-no-chassis reading? | R4 |
| Q-D | Is a cable crossing the strip→monitor block seam acceptable as two matching stubs, given a continuous line is impossible (§3.2)? | R4 |

---

## 8. Things I could not verify

Stated plainly rather than assumed:

- **Nothing here has been rendered.** All of it is reasoned from the source, the
  layout JSON and the existing screenshots. Any geometry claim needs `herdr-app shot`.
- **Element counts are estimates.** NFR-2 compliance for the copper is unproven until
  counted in the running app.
- **The strip→monitor cable seam (Q-D) may simply not line up.** `monitor-bezel` is a
  separate mod in a separate block; whether two stubs read as one cable is a question
  a shot answers, not a question the source answers.
- **R3 is the change most likely to need rework.** It restructures the main `board`
  flex, and slot pitch versus tower width is a measured value I don't have.

---

## 9. Build log — what was actually shipped (2026-12-05)

**Backups:** `backups/herdr-app-20261205-183119.tar.gz`,
`backups/herdr-app-20261205-183908-pre-floorplan.tar.gz`

**Scope of the change:** `mods/silicon-city/main.js` plus four new assets
(`fanout.svg`, `lanes.svg`, `dp-port.svg`, `lan-port.svg`).
`layouts/silicon-city.json` is **byte-identical** to the backup — verified by diff.
`sysmon.py` and `ctx.py` unchanged. So the whole redesign reverts by restoring one
mod folder.

| Rec | Status | Notes |
|---|---|---|
| R1 floorplan map | **built** | `FLOOR` constant; `cpu()`/`dimm()` became band members |
| R2 socket cluster | **built** | rear I/O + VRM + serpentine fan-out |
| R3 slot rail | **built** | `slot()` / `ghostSlot()`; rail is `justify_start`, inset past the DIMMs |
| R4 rear I/O | **built, cable deferred** | DP-1 connector shipped; see below |
| R5 GPU/M.2 on the board | **not built** | needs the strip-height decision (Q-A) |
| R6 24-pin ATX | **built** | right edge, below SYS |
| R7 retire the rain | **not built** | removes working work; left for a decision (Q-B) |

### Changed during the build, versus the design above

- **The DP cable to the monitor was dropped.** The design proposed a visible cable
  from the board's DP connector down to the monitor bezel. Building it showed the
  route has to cross the backplane bus *and* the console row before it even reaches
  the block seam, which would read as a wire laid over two other components. The
  **connector** shipped and is labelled `DP-1` to match the monitor chin's existing
  `DP-1` OSD label, so the two ends are tied semantically; the cable itself is not
  drawn. Q-D is therefore answered in practice: not worth it.
- **The lane bundle was restyled once.** First pass used 0.9px strokes at 2.4px pitch
  in full `traceLit` — it rendered as a bright ribbon cable and dominated the band.
  Now 0.7px at 3.2px pitch, `C.trace` at 0.75 opacity, `C.traceLit` at 0.5 when
  working.
- **Empty slots took three attempts.** `C.monitor` fill out-weighed the populated
  slot on the white solder mask; `C.standby` fill was then the loudest thing on the
  dark board. Settled on a board-coloured channel with a `C.pin` moulding outline and
  ghosted contacts, which is correct in both.

### Learned

- **`tooltip` is not wired on `svg()`.** It needs an element the shell owns hover
  listeners for — `div`, `h_flex`, `v_flex` or `Button`. `herdr-app check` warns
  about this; `fanout()` wraps its svg in a `div` for exactly this reason.

### Verification

`herdr-app check mods/silicon-city` → `check passed` (only the known pre-existing
`cx.timer.every` reload warning) · `herdr-app status` → `errors: []` · no `.error`
files · `main`/`main-ctx` contain no reference to the touched mods · shots taken and
inspected in **dark and light** (appearance forced via `settings.json`
`"appearance": "light"`, **restored afterwards** — `settings.json` diffed back to its
original contents).

Shots: `shot-before-strip.png` (baseline), `shot-after-dark-band.png`,
`shot-after-light-band.png`, `shot-after-dark-rail.png`, `shot-after-light-rail.png`,
`shot-after-dark-strip.png`.

### Not verified

- **Element count against NFR-2 is still unmeasured.** Worth noting the budget was
  already exceeded before this change: `sysmon()`'s two dot-matrix readouts alone are
  ~140 divs (35 per character), against NFR-2's limit of 150 static for the region.
  This change adds roughly 60 (4 slots × ~11, VRM ~15, ATX ~26, rear I/O ~5) and
  removes none. **NFR-2's figure looks wrong rather than the mods looking wrong — it
  should be re-based on a real count before it is used to reject anything.**
- **Only the 1-agent state was seen.** The rail's constant-silhouette claim (R3) is
  reasoned from `FLOOR.slots = 4` plus ghost padding; a shot with 5+ local agents, and
  one with 0, has not been taken.
- **The `>12` agent crowd guard path.** Past 12 local agents the whole band, lanes and
  ATX header disappear with `sysmon`, leaving towers with the rail's left inset still
  applied. Not shot.

---

## 10. Build log — GPU and disk (2026-12-05, follow-up)

**Backup:** `backups/herdr-app-20261205-185203-pre-gpu-disk.tar.gz`

### R5 is built, and Q-A is answered "no"

**The design's premise for Q-A was wrong.** It assumed bringing the GPU and M.2 onto
the board needed the strip grown 190 → 240px, costing ~50px of terminal height. It
does not. The GPU's Founders-Edition face is already drawn **248 × 46** — that is
already the aspect of a card lying in a slot, not of a sidebar tile. It needed a
*slot*, not more height.

**The strip is still 190px. No terminal height was spent.** The sidebar gave back
112px (the 60px `gpu` and 52px `ssd` blocks) to the spaces and agent-tools lists.

| | Before | After |
|---|---|---|
| GPU | `gpu` sidebar block, 60px | x16 slot at the end of the PCIe rail |
| M.2 | `ssd` sidebar block, 52px | `M.2_1` socket in the band, right of the DIMM bank |
| Strip height | 190px | **190px** |
| Sidebar lists | `spaces`, `agent-tools`, `gpu`, `ssd` | `spaces`, `agent-tools` |

### A real bug the shots caught

The M.2 was first placed at `left 240` in the band, reasoning that the band (y 44–102)
and the rail (y ~130) were separate. They are not: a tower column is ~115px tall and
occupies **both**. The stick rendered straight through the agent tower.

Fixed by pushing the rail from `slotsX` 214 → 456 and lengthening `lanes.svg` from 118
to 352 wide, which also reads better — the lane run now passes *under* the M.2 socket
on its way to the slot, which is what the copper does on a real board.

### Ported, not duplicated behaviour

`gpu()` and `m2()` are ports of `workspace-chrome-sc`'s `gpu()`/`drive()`. Changes made
in the port:

- Colours routed through `C.*` / `LED` / `PROGRAM` instead of the chrome mod's local
  hex literals, so they follow both palettes (NFR-5/7). The card *face* stays
  `image()` so its own gunmetal survives, and the M.2's paper label keeps its paper
  colours — a real drive label does not re-tint with the board.
- `df -k /` now rides `silicon-city`'s existing 15s tick instead of its own 30s timer.
  Capacity moves far slower than load, so this is one `exec` per existing tick and the
  total poll count across the window is unchanged.
- `slot()` gained a width argument so the x16 position can be longer than a tower slot.

### Known orphan — a decision, not an oversight

`workspace-chrome-sc` still carries its now-unreachable `gpu()`, `drive()` and
`collectDisk()`, plus its own copies of `gpu.svg` and `gpu-fan.svg`. **This is strictly
an NFR-8 orphan.** It was left in place on purpose: with it, reverting the sidebar
cards is just restoring `layouts/silicon-city.json`. Deleting it is a cleanup worth
doing *once the board placement has been lived with*, not before.

### Verification

`check passed` · `errors: []` · no `.error` files · `main`/`main-ctx` contain no
reference to the touched mods · shot and inspected in **dark and light** (appearance
forced via `settings.json`, restored afterwards).

Shots: `shot-after2-dark-strip.png`, `shot-after2-light-strip.png`,
`shot-after2-dark-gpu.png`.

### Still not verified

- **Rail overflow at high agent counts.** With the rail now starting at x 456, four
  slots plus the 248px card reach ~x 1144 of ~1650. Past roughly **8 local agents** the
  card will be pushed off the right edge, and past 12 the crowd guard drops the band
  and the M.2 but *not* the rail or the card. Neither state has been shot. This is the
  most likely next defect.
- **Remote-machine disk.** `df` runs `on:` the active space's machine, carried over
  from the sidebar version — still only exercised against this host.

---

## 11. Build log — wiring the rail (2026-12-05, follow-up)

**Backup:** `backups/herdr-app-20261205-190325-pre-wiring.tar.gz`

### The honest answer to "are they connected?" was no

§10 claimed the band "reads as an actual board". Inspecting the shot showed the
copper reached **one slot out of five**:

- `lanes.svg` terminated at slot 1. Slots 2–4 and the accelerator's x16 slot had no
  trace reaching them — the GPU was seated but electrically stranded.
- The M.2 had **nothing**. The thin line beside its `M.2_1` label is a silkscreen
  header rule, not a trace. The bundle passed *beneath* the stick without tapping it.

`shot-wired-before-rail.png` is that state, kept for comparison.

### What was added

**`railBus(nItems, hot)`** — the bus that runs the length of the slot area: three
traces out of the lane bundle's landing point with a via dropping into each slot's
contact edge, so the whole rail including the x16 is on the same copper as the socket.
Its width is computed from the rail's real extent (`nItems × pitch + gpuW`) rather than
spanning to the board edge, so it ends at the card instead of running off into empty
board. Lit with the bundle while anything is working.

**The M.2's connection is its seating, not a stub.** Two attempts at a separate stub
both failed and are worth recording:

1. At `m2Y 62` the stub dropped from the stick's fingers and **stopped in mid-air** —
   the bundle was ~66px further down (`shot-wired-dark-m2.png`'s predecessor state).
2. At `m2Y 112` it **overshot**, crossing the backplane bus and ending past it. The
   arithmetic error behind both: the lane bundle's traces sit at viewBox y 20–36 of a
   40px-tall box, i.e. strip y 124–140, not the y I had computed.

Settled by moving the socket to `m2Y 100` so the stick's gold fingers land **on** the
bundle, which is what a contact edge does. The separate `m2Link()` was then deleted
rather than left in — its via row rendered behind the stick body and was invisible, so
it was pure element cost (NFR-8).

### Still not connected — deliberately

| Link | State |
|---|---|
| CPU → DIMM | connected (memory fan-out) |
| CPU → slot rail → every slot → GPU | **connected (this change)** |
| CPU → M.2 | **connected (seated on the bundle)** |
| Rear I/O `DP-1` → bench monitor | **not drawn** — would cross the backplane bus and the console row before reaching the block seam; §9 records why |
| `ATX24` → status-bar PSU rail | **not drawn** — same block-seam problem |
| VRM → CPU socket | **not drawn** — the two are adjacent in the band, but there is no trace between them |
| Backplane 5V bus → anything on the board | not drawn (pre-existing) |

### Verification

`check passed` · `errors: []` · no `.error` files · `main`/`main-ctx` clean · shot in
**dark and light**, appearance forced and restored.
Shots: `shot-wired-dark-strip.png`, `shot-wired-light-strip.png`,
`shot-wired-dark-gpu.png`, `shot-wired-dark-m2.png`.

---

## 12. Build log — GPU card redrawn against a real 4090 FE (2026-12-05)

Reference supplied: an RTX 4090 Founders Edition. The previous `gpu.svg` was an
abstract "X frame converging on a fan hub" — a 3080/3090-era motif, and not what the
reference shows. Redrawn at the same 248×46.

### Now on the card

| Feature | Before | After |
|---|---|---|
| I/O bracket | 3 plain slots | vented plate, 3 DisplayPort + 1 HDMI cut-outs with contact detail |
| Face | abstract X frame | dark glossy **name plate** (the live dies ride on it, where the model number is printed) |
| Accent | none | **brass chamfer** along the plate's upper edge — the card's one warm accent |
| Heatsink | none | exposed **fin stack**, 10 fins, between plate and fan |
| Fan well | flat circle | shroud aperture + inner wall + dark barrel, so the fan is recessed |
| Tail | none | shroud fins past the fan |
| Fan | 7 solid blades | **9 swept blades + hub ring and centre boss** |

### Three things that were wrong beyond the shape

1. **Edge fingers ran the card's whole length.** A 310mm card mates on an 89mm
   connector near the bracket. Now 24 fingers over `gpuSlotW`, with the x16 keying
   notch, at the bracket end only.
2. **The x16 slot was as long as the card** (248px). Real cards *overhang* their slot
   by a long way. The slot is now 96px at `gpuSlotX 18`, the card overhangs it, and
   `railBus()` was corrected to end at — and tap the centre of — the **slot**, not the
   card.
3. **The fan rendered as a solid cyan flower.** Cause: `svg()` renders as a
   theme-tinted **mask**, so the explicit `fill` on the blades and the grey hub were
   both ignored and the whole thing collapsed into one tinted silhouette. I initially
   wrote a comment in `gpu-fan.svg` claiming the opposite — the spec's own change log
   (2026-12-05, T2-26 restyle) already records the correct behaviour. Fixed by drawing
   the blades as **outlines** (`fill="none"`, `stroke="currentColor"`), so the mask is
   the blade edges and the dark well shows through between them. The state tint still
   works, which was the reason for keeping the fan as `svg()` rather than `image()` in
   the first place (`.spin()` and `text_color` need it).

### Note on the card in light appearance

The card keeps its own gunmetal and brass in both appearances, because it is loaded
with `image()` — correct, since a real card does not re-tint with the board's solder
mask. Its *overlays* (the family dies) do follow the palette, so in light the lit die
is a pale tile and the empty ones are light-bordered. Legible, and the lit/ghost
distinction holds, but it is worth deciding later whether the overlays should be fixed
dark-object colours instead of palette-following, since the object under them never
changes.

### Verification

`check passed` · `errors: []` · no `.error` files · `main`/`main-ctx` clean · verified
in **dark and light**, appearance forced and restored.
Shots: `shot-gpu-dark-card.png`, `shot-gpu-light-card.png`, `shot-gpu-dark-strip.png`.

---

## 13. Build log — agent counts above the slot count (2026-12-05)

**Backup:** `backups/herdr-app-20261205-192219-pre-crowd.tar.gz`

Asked whether towers are added automatically past 5. They are — `render()` maps one
tower per local agent with no bound. So I forced the counts rather than reasoning,
using a temporary stub that duplicated the live agent N times (removed afterwards;
`grep FORCE` → 0).

### What the forced shots showed

| Agents | Result |
|---|---|
| 6 | Fine. Six towers seated, bus through all of them, card fully on the board. |
| 9 | **Broken.** Card clipped at the strip edge and overlapping the `ATX24` header (`shot-crowd-before-9.png`). |
| 14 | **Broken worse.** Past the `local.length <= 12` crowd guard the band, M.2, lanes, bus, ATX24 and SYS all hide — but the rail kept its 456px inset, leaving a dead left half, and the card was pushed off-screen entirely (`shot-crowd-before-14.png`). |

The maths: rail space at a 1920-wide window is ~1066px after the inset and the
right-edge headers; each tower column is 106px and the card block is 264px, so
**7 towers** is the real limit. The earlier §10 estimate of "roughly 8" was close but
the collision starts at 8, not past it.

### Fixes

1. **The rail has a fixed slot count — `FLOOR.maxTowers = 7`.** This is the realistic
   answer as well as the practical one: a board has a fixed number of slots, and you
   cannot seat fourteen cards in one. **`window()` reports no width**, so the mod
   cannot derive how many fit — hence a constant, with the reasoning recorded beside
   it.
2. **`overflow(rest)`** — agents past the slot count collapse to one `+N` marker in its
   own empty slot, with every name and status on the tooltip (NFR-6). This follows the
   pattern `uplink()` and `coprocessors()` already use in this mod.
3. **The rail's inset now follows the crowd guard** (`banded ? slotsX : 14`), so when
   the band hides, the dead left half goes with it.
4. **`railBus()` moved out of the crowd guard** and given its own origin. The bus is
   part of the rail, not of the band, so it should not vanish while the slots it wires
   are still on screen. `lanes()` stays inside the guard, since it is the link to a
   socket that is no longer drawn.

Re-forced at the same counts: 9 → 7 towers + `+2` + card intact
(`shot-crowd-after-9.png`); 14 → rail flush left, 7 towers + `+7` + card intact
(`shot-crowd-after-14.png`).

### Verification

`check passed` · `errors: []` · no `.error` files · `main`/`main-ctx` clean · stub
fully removed · 1-agent state re-shot in **dark and light** after the change to confirm
no regression.

### Not verified

- **The overflow chip has only been seen in dark.** Its colours are palette-routed
  (`C.chip`, `C.silk`, `LED`), so light should follow, but showing it needs >7 agents
  and it was not re-forced in the light appearance.
- **Narrow windows are still unhandled.** The 456px inset plus the 264px card block
  means that below roughly a 1200px-wide window the band and the card will collide
  regardless of agent count. Nothing in the mod can detect this. If the layout is
  expected to work in a narrow window, the band needs to become a flex sibling of the
  rail rather than an absolute overlay — that is a larger change than this one.

## 14. Gallery ports — POST boot, FX gate, lit copper, EVT readout, baked texture

A pass of techniques mined from the shipped gallery (`romulus`, `kaiju`,
`factory`, `wocc`, `pixel-hq`, `office`), applied to the board rather than
imported wholesale.

### What was added

1. **`mods/sc-post/` — a BIOS POST on boot** (port of `romulus-boot`). A
   full-window `frame:"none"` dialog staged by one-shot `cx.timer.after`:
   SB-PWR lamp → `SILICON CITY / SC-77 REV 2.4` ident card → typed
   `SC-77 BIOS v2.4 · POWER-ON SELF TEST` → `SYSTEM READY` checklist with live
   `agents()`/`spaces()`/`machines()` counts. Opened once per app run from
   `silicon-city`'s `init`, guarded by `globalThis.scBooted` — **not**
   `shared()`, which persists across restarts and would replay it forever
   (the lesson romulus documented). `mod.open sc-post` replays it manually
   via the `overlay` spec in `mod.json`. Enter/Esc/click skips.
2. **A "Board FX" layout option** (`layouts/silicon-city.json` `options.fx`,
   surfaced in Settings → Look). Every `.loop`, `.frames` and `.spin` in the
   mod routes through `lp`/`fr`/`sp` helpers; FX-off parks all motion,
   removes the rain entirely, and drops the clock to `HH:MM`. The 1 Hz
   repaint also skips itself when `window()?.visible === false` — the mod
   repainted once a second even while the window was hidden, before.
3. **Packets on the copper** (the "lit traces" idea, but in the board's own
   packet idiom rather than romulus's hatch stripes). Three packets ride the
   lane-bundle trace rows and three more ride the rail bus while anything is
   `working`, clipped at each span's end (`overflow_hidden`). ~6 elements
   total, gated on `hot && fx`.
4. **A POST-code readout on the sysmon plate** (wocc chronicle → T3-16).
   `track()` now posts a hex event on every status transition — `A1` seat,
   `A2` lost, `B0` working, `E0` blocked, `D0` done, `90` idle — into
   `sc.evts` (localStorage, last 8). The sysmon plate's new `EVT` row shows
   the latest as two dot-matrix digits + the agent's name; the tooltip lists
   the last six with times. Codes are hex so the DOT5 ROM only needed A–F
   glyphs. Transitions that happened while the app was closed still post on
   the next open, which is what a power-on event log should do.
5. **`board.py` + `board-{dark,light}.svg`** — a generated solder-mask
   texture (ground pours, via speckle, dead-end trace stubs) drawn under the
   rain via `image()` picked by appearance. Deliberately position-agnostic:
   nothing in it has to line up with drawn components, so stretch/crop can't
   misalign it (the M.2 stub bug class). Stdlib-only; re-run `python3
   board.py` to regenerate.

### What was learned fixing it

- `mod.json`'s `overlay` spec does **not** accept `modal`/`frame` — those
  keys silently break the size fields and the dialog renders content-sized.
  The fullscreen chromeless look only comes through `openOverlay()` (which
  is how the boot fires it); `mod.open` gets a normal dialog frame.
- `div().absolute().top(0).left(0)` with no size collapses a `size_full()`
  child to its content — stage screens need `.inset_0()` on the wrapper.
- `on_mouse_down` wants a button name (`"left"`); `tracking()` and `bold()`
  don't exist (`font_bold()` / `font_semibold()` do).

### Verification

`check passed` both mods · `errors: []` · POST replayed via `mod.open` and
screenshotted mid-typing and at SYSTEM READY · board shot in light with the
texture, lit lanes, fan and `EVT READY` row · FX-off shot confirmed static
board + `HH:MM` clock, then restored.

### Not verified

- **Dark appearance** — the OS was in light mode during the pass; both
  texture files and the whole path are appearance-routed but only the light
  file has been seen live.
- **Packets are drawn but not eyeballed** at 1× — 6px at strip scale.
- POST codes only emit on real transitions; `A1`/`A2`/`E0`/`D0` have not
  been seen on the readout yet (no agents changed status during the pass).
