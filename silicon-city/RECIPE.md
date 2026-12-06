# Silicon City

A Herdr window drawn as a bench-mounted ATX motherboard. Agents are chip towers seated in PCIe slots on a live board: CPU socket and VRM phases light with host load, a DIMM bank fills with memory pressure, an accelerator card spins its fan while agents work, and the terminal sits inside a bench monitor bezel with a PWR LED. Ships with a dark solder-mask look and a white-silk `silicon-city-light` appearance, chosen by the system theme.

![Silicon City](preview.png)

## What you see

Top to bottom, left to right:

- **Sidebar, 268 px.** A wafer-map logomark with `SILICON CITY` part marking and `SC-77 <YYWW>` date code in mono (46 px). Under it, the spaces list: each space row ends in a small cooling fan. Then the agent-tools list: each agent row carries a `×N` tool-call counter chip (with `M✗` in red when calls have failed). The 69 px footer is a silkscreen strip — deterministic lot hex on the left, `REV 2.4` in gold on the right — and a USB receptacle beside `Add machine` that shows a plug and accent when remote machines are connected (`×N` past one, red if one is `unavailable`).
- **Tab bar, 42 px.** Stock tabs strip.
- **Board strip, 190 px.** The motherboard. Left to right: rear I/O shield (`DP-1` and LAN ports), a five-choke VRM phase array, an LGA CPU socket engraved `SC-86` with live `cpu%` on the lid, serpentine fan-out traces into a two-stick DIMM bank, then the PCIe slot rail — each agent a chip tower with pin rows, die window glowing in its program's colour, and a context-gauge fill in the chip body, seated in a drawn slot with gold fingers and a retention latch; empty positions show as unpopulated slots. A Founders-Edition-style accelerator card (`SC-RTX`) overhangs the x16 slot at the rail's end, live die-per-model-family overlays on its name plate. Below the rail an `M.2_1` socket holds a storage stick whose paper label shows the focused pane's working folder and real `df` capacity. A 24-pin ATX header sits on the right edge. Top-right, a `SYS` supervisor display: heartbeat LED, twin `CPU`/`MEM` 8-dot LED bargraphs and 5×7 dot-matrix digits. Across the board: designator grid (`1`–`8`/`A`–`H`), mounting holes, fiducials, `SC-77 REV 2.4` silkscreen, a `5V` backplane bus with SMDs, binary rain, a DIP EEPROM day counter (`days incident-free`), a seven-segment display, indicator lamps, an UPLINK monitor for remote agents, and a heatsink clipped onto any chip past 85% context.
- **Terminal, centre.** Wrapped in a monitor bezel: 9–10 px edge strips with corner screws and a 22 px chin carrying a `DP-1 · <tab>` OSD label, `SILICON CITY` silk and a `PWR` LED. Files/Changes open in a 368 px panel on the right.
- **Status bar, 28 px.** A VFD glass panel with a 5×7 dot-matrix blocked-count lamp (ghosted unlit dots, `+` past 9) and one message travelling across the glass per pass at 180 ms/char.

## How it behaves

- Agent status maps onto hardware everywhere. `working`: space fan spins at 800 ms, PWR LED pulses accent, VFD keeps counting, GPU fan spins, tower die glows, the x16 lane bundle and slot bus light. `blocked`: fan slows to a 1400 ms spin, PWR LED blinks red, board-wide alarm strobe, VFD lamp counts up. `done`: PWR LED green. `idle`: everything dim.
- Click a chip tower to focus that agent's pane; click a helper coprocessor to `terminal.peek` it. Agents past `maxTowers` (7) collapse into a `+N` marker in its own slot, all names on the tooltip.
- Every motif keeps the plain fact on a tooltip (exact %, token counts, full path, machine names) — nothing is lost to decoration.
- `ctrl-shift-i` runs `layout.toggle:silicon-city` (see `keys.json`). The `SC-77` silk / equivalent trigger opens `sc-post`, a power-on-self-test dialog that walks four timed stages.
- All animation is slow: `.spin()` fans, `.frames()` for binary rain and scroller text, `.loop()` pulses; nothing faster than a 350 ms period.

## Built from

- `layouts/silicon-city.json` — node tree: `sidebar` column (268 px: `brand` 46 px, `spaces` + `agent-tools` weight-1, `sidebar-footer` 69 px) | `work` column (`tabs` 42 px, `silicon-city` 190 px, `work-body` row: `monitor` column = three `monitor-bezel` edges around `{ "tab": "active" }` plus a 22 px chin, beside the 368 px `panel` stack of `files`/`changes`; `status` 28 px). Root carries `background`, both `theme` maps, `titlebar`, `traffic_lights`, `preview` and the `silicon-city.svg` background/art used for the Settings preview.
- `mods/silicon-city/` — the board. One View with a `FLOOR` coordinate plan (a horizontal BAND, not a whole-board replica). Helpers draw `socketBand` (rearIO | vrm | cpu | fanout | dimm), `slot`/`ghostSlot`, `gpu`, `m2`, `railBus`, `uplink`, `overflow`, sysmon display, heatsink, EEPROM/seven-seg/lamps/rain. Runs `python3 ctx.py` and `python3 sysmon.py` on a 15 s tick (`ctx.py` reads Claude/Codex transcript token usage per terminal address; `sysmon.py` samples `top -l 1` + `memory_pressure`, `/proc` fallback on Linux) and `df -k /` for the M.2 label; `board.py` generated the baked solder-mask SVGs (build-time only, not run live).
- `mods/sc-post/` — POST dialog overlay, opened via `openOverlay`.
- `mods/monitor-bezel/` — bezel strips + chin, `edge` prop: `top`/`left`/`right`/`bottom`.
- `mods/agent-tools-sc`, `spaces-sc`, `workspace-chrome-sc`, `workspace-status-sc` — clones of the shipped `agent-tools`, `spaces`, `workspace-chrome`, `workspace-status` mods (cloned_from 0.1.18) with the hardware additions described above. `spaces-sc` runs `git rev-parse`/`rev-list` in each space's cwd for repo state; `workspace-chrome-sc` runs `df -k /`.
- Shipped mods used unmodified: `tabs`, `pane`, `files`, `changes`, `toast`, `menu`.
- `herdr` calls: `agents`, `terminals`, `panes`, `spaces`, `machines`, `focused`, `run` (`pane.focus`, `terminal.peek`), `openOverlay`, `exec`, `setAgentOrder`, `theme`, `shared`/`setShared`, `settings`, `layoutOptions`, `watchFolder`, `window`, `checking`, `appHome`, `home`.
- Art: `board-dark.svg`, `board-light.svg`, `lanes.svg`, `fanout.svg`, `gpu.svg`, `gpu-fan.svg`, `dp-port.svg`, `lan-port.svg` (in `mods/silicon-city/`); `wafer.svg`, `usb-port.svg`, `usb-plugged.svg` (chrome mod); `fan.svg` (spaces mod); `silicon-city.svg` in `layouts/`.

## Watch out

- gpui-kit cannot rotate or skew a `div`. All non-axis-aligned art is authored SVG; `svg()` tints monochrome, `image()` keeps real colours (used for the GPU face).
- Element budget: keep static decorative elements per region ≤ 150 and animated ≤ 12; prefer `.frames()` over per-element animation. Binary rain already costs 84 + 84.
- Light/dark parity is mandatory — every colour goes through `C.*` palette keys synced for `silicon-city` and `silicon-city-light`; no hex that only works on dark FR4.
- `window()` reports no width, so `FLOOR.maxTowers` is fixed at 7; the crowd guard hides the socket band past 12 towers. The rail inset follows the guard.
- The `-sc` mods are clones — if Herdr updates the shipped mods, re-clone and re-apply, don't edit shipped mods in place.
- Needs `python3` on PATH (ctx/sysmon) and macOS `top`/`memory_pressure` or Linux `/proc`. `df` and `git` are assumed.
- `settings.json` can set `layouts.silicon-city = { "fx": true }` for post effects.
- Vertical cable drops are deliberate: 45° dogleg routing was tried and rejected; the strip must not terminate in an edge connector.
- `herdr-app check` does not lay out mods — verify visually with `herdr-app shot` in both appearances; `herdr-app status` must report `errors: []`.

## Done when

- `herdr-app check` passes for each of the seven mod folders and `herdr-app status` shows `errors: []` with `layout: silicon-city`.
- With agents running: towers sit in slots, a working agent spins its space fan and the GPU fan, a blocked agent blinks the PWR LED red and bumps the VFD lamp, clicking a tower focuses its pane.
- SYS digits match `top`/memory pressure; CPU lid % matches; M.2 label shows the focused pane's cwd and `df` capacity; DIMM slot B engages past 50% memory.
- All of the above holds after switching between `silicon-city` and `silicon-city-light` appearances.
