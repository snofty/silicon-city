// Silicon City — a circuit-board skyline strip above the terminals.
// Every agent is a chip-tower: working towers stream binary and glow, idle
// towers dim, blocked towers strobe red (with a board-wide alarm after 5
// minutes), done towers shower digits. Sub-agents are coprocessors soldered
// next to their parent; remote agents never come on the board and appear on
// an UPLINK monitor at the edge. Click a tower to focus its pane.

import { View, div, svg, image } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import {
  agents, terminals, panes, spaces, run, setAgentOrder, checking, exec, appHome, settings,
  focused, home, openOverlay, window, layoutOptions,
} from "herdr";

const MONO = "JetBrains Mono";

const C = {
  board: "#0a101c",
  trace: "#16303e",
  traceLit: "#22d3ee",
  chip: "#141d2e",
  chipEdge: "#2b3d59",
  die: "#1b2a45",
  pin: "#3d5a76",
  monitor: "#04080f",
  glass: "#04080f",
  glassErr: "#3d0d16",
  silk: "#93a9c2",
  dim: "#46586e",
  standby: "#26334a",
  screen: "#8ba1bd",
  green: "#4ade80",
  red: "#f87171",
  amber: "#fbbf24",
  cyan: "#22d3ee",
  packet: "#a5f3fc",   // signal pulses ride brighter than the lit trace under them
  // Sysmon display plate: glass, unlit-LED ghost, silkscreen ink.
  segDim: "#1e2c40",
  plateInk: "#b7cde2",
  // CPU socket: IHS lid metal, engraving ink, exposed contact gold.
  ihs: "#9aa8ba",
  ihsInk: "#26303e",
  goldPad: "#c9a227",
};

// Die glow per agent program (the office colors its mugs the same way).
const PROGRAM = {
  claude: "#d97757", codex: "#e8e8e8", gemini: "#4f86f7", cursor: "#8b93a8",
  opencode: "#58b368", amp: "#9b6bdc", devin: "#38bdf8", copilot: "#7c8cf8",
};

const LED = { working: C.cyan, blocked: C.red, done: C.green, idle: C.standby };
const RANK = { blocked: 4, done: 3, working: 2, idle: 1 };

// ---------------------------------------------------------------------------
// Board floorplan. The strip is ~8.7:1 where a real ATX board is 1.25:1, so it
// cannot be a whole board — it is a faithful horizontal BAND across one that is
// lying flat on the bench, rear I/O to the left. Real left-to-right order along
// that band is:
//
//   rear I/O shield | VRM phases | CPU socket | memory fan-out | DIMM slots
//                                      |
//                                  x16 lanes
//                                      v
//                               PCIe slot rail (the agent towers)
//
// with the 24-pin ATX header out on the right edge. Everything below is placed
// against FLOOR rather than against hand-picked offsets, so adding a component
// means giving it a board position and the arrangement stays correct.
const FLOOR = {
  bandY: 44,      // top of the socket band
  bandX: 18,      // rear I/O sits on the board's left edge
  bandH: 58,      // package height — the socket sets it
  slotsX: 456,    // slot rail starts clear of the DIMM bank and the M.2
  slotsPad: 120,  // keep the rail clear of the SYS panel on the right edge
  laneX: 107,     // lane bundle leaves from under the socket, its drops
                  // landing on the CPU's south-edge pad pitch (x109..145)
  laneY: 99,      // ...so the drops emerge straight out of the socket's pads
  laneW: 352,     // ...runs under the M.2, the deepest run turning down at
                  // its end to land on the slot bus
  laneH: 45,
  atxY: 96,       // 24-pin on the right edge, below the SYS panel
  atxR: 22,
  m2X: 240,       // M.2 socket lies flat in the band, right of the DIMM bank
  m2Y: 92,        // ...seated so its gold fingers pierce the x16 bundle's top
                  // which is the connection — a separate stub either dangled in
                  // mid-air or hid behind the stick, so there is none
  m2W: 196,
  slots: 4,       // tower slots drawn on the rail, populated or ghosted
  // A board has a fixed slot count — you cannot seat fourteen cards in one.
  // 7 is what fits between the DIMM bank and the right-edge headers at the
  // window sizes this layout targets; `window()` reports no width, so this
  // cannot be derived. Agents past it go to an overflow chip, as remote
  // agents do on the UPLINK monitor.
  maxTowers: 7,
  overflowW: 40,
  gpuW: 248,      // the accelerator is a long card...
  gpuSlotX: 18,   // ...but its edge connector is short and sits near the
  gpuSlotW: 96,   //    bracket, so the card overhangs the slot as a real one does
  pitch: 106,     // one rail position: a 90px column plus the 16px gutter
  spineY: 141,    // the slot bus runs just under the slots' contact edge
};

// Lit segments per digit for the 7-segment display (a=top, g=middle,
// d=bottom; f/b uppers, e/c lowers).
const SEG7 = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc",
  "5": "afgcd", "6": "afedcg", "7": "abc", "8": "abcdefg", "9": "abcdfg",
};
const SEG_OFF = "#1e2c40"; // unlit segment on the dark display glass

// 5x7 dot-matrix glyphs for the sysmon readout, the same ROM shape the
// status bar's VFD lamp uses. The panel's glass is dark in both appearances.
const DOT5 = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  "C": ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
};
// POST-event codes for the sysmon EVT readout, kept hex so the dot-matrix
// ROM below only needs A..F glyphs on top of the digits.
const POST = { working: "B0", blocked: "E0", done: "D0", idle: "90" };
// A1 = agent seated, A2 = seat lost.

const GLASS = "#b7cde2";   // lit markings on display glass — always light,
                           // the glass is dark in both appearances

// White solder-mask variant for the system's light appearance: dark silk
// on pale ceramic chips, deepened signal colors so LEDs still read.
const C_DARK = { ...C };
const C_LIGHT = {
  board: "#e4ebf4", trace: "#bcc9da", traceLit: "#0891b2",
  chip: "#f4f7fb", chipEdge: "#b9c6d8", die: "#dde7f2",
  pin: "#8fa3bb", monitor: "#0c1420",
  glass: "#dcebf2", glassErr: "#fbdcdc",
  silk: "#2c3e52",
  dim: "#64748b", standby: "#c9d5e4",
  screen: "#33526e",
  green: "#16a34a", red: "#dc2626", amber: "#d97706", cyan: "#0891b2",
  packet: "#155e75",   // darker pulse so it still reads on the pale lit trace
  segDim: "#b9c7d8", plateInk: "#33526e",
  ihs: "#d3dcea", ihsInk: "#3d4f68", goldPad: "#8a6a12",
};
const PROGRAM_DARK = { ...PROGRAM };
const PROGRAM_LIGHT = {
  claude: "#c2410c", codex: "#475569", gemini: "#2563eb", cursor: "#475569",
  opencode: "#16a34a", amp: "#7c3aed", devin: "#0284c7", copilot: "#4f46e5",
};

// The GPU card's face is gpu.svg loaded with image(), so the card is the same
// dark shroud in both appearances - it is a physical card sitting on the board,
// not a board surface. So its overlays cannot just follow C.*: in the light
// appearance C.die resolved to near-white and punched a hole through the name
// plate, and C.chipEdge went bright enough that the empty dies out-shouted the
// populated one.
//
// But they cannot simply be pinned to the dark palette either. Identical ink
// does not READ the same on the card in both appearances - a light board
// leaves the eye light-adapted and the card's interior collapses to mud
// (#2b3d59 silk on the #15181c plate measures 1.6:1). So the dies keep dark
// fills in both and the INK on them is lifted for the light appearance.
const CARD_DARK = {
  die: C_DARK.die, edge: C_DARK.chipEdge, idle: C_DARK.standby,
  dim: C_DARK.dim, pin: C_DARK.pin,
  program: PROGRAM_DARK,
};
const CARD_LIGHT = {
  // Rank must hold: a populated-but-idle die outranks an empty slot, so `idle`
  // sits above `edge`. Pinning idle to the dark standby put it BELOW the empty
  // outline and inverted the hierarchy a second time.
  die: "#1f3052", edge: "#5b7193", idle: "#7d93b5",
  dim: "#7b8ea8", pin: "#6c8aa8",
  // Brighter program inks: #d97757 on the die is 4.5:1, which is thin for a
  // 4.5px face read against a bright surround; these land near 7:1.
  program: {
    ...PROGRAM_DARK,
    claude: "#ff9b73", codex: "#f2f2f2", gemini: "#79a6ff", cursor: "#aab3c6",
    opencode: "#7fd68f", amp: "#bb95ea", devin: "#6fd0fb", copilot: "#9aa7ff",
  },
};
// Status LEDs are lit emitters on a dark card, so they keep their dark-palette
// values in both - the light palette deepens them for pale ceramic, which is
// the wrong surface here. Only `idle` is unlit, so it tracks the card ink.
const CARD = { ...CARD_DARK };
const ledCard = (status) => status === "working" ? C_DARK.cyan
  : status === "blocked" ? C_DARK.red
  : status === "done" ? C_DARK.green
  : status === "idle" ? CARD.idle : null;

// Point every C.* reference at the active appearance's palette.
function syncLook() {
  const light = settings().dark === false;
  Object.assign(C, light ? C_LIGHT : C_DARK);
  Object.assign(PROGRAM, light ? PROGRAM_LIGHT : PROGRAM_DARK);
  Object.assign(CARD, light ? CARD_LIGHT : CARD_DARK);
  LED.working = C.cyan; LED.blocked = C.red; LED.done = C.green; LED.idle = C.standby;
}

const programColor = (a) => {
  const key = `${a.app ?? ""} ${a.program?.key ?? ""} ${a.program?.name ?? ""}`.toLowerCase();
  for (const [k, v] of Object.entries(PROGRAM)) if (key.includes(k)) return v;
  return "#7dd3fc";
};

// Deterministic bits so each tower's stream looks different but stable.
const bits = (seed, n) => {
  let x = 0;
  for (const c of String(seed)) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  const out = [];
  for (let i = 0; i < n; i++) {
    x = (x * 1103515245 + 12345) >>> 0;
    out.push((x >>> 8).toString(2).padStart(8, "0").slice(0, 8));
  }
  return out;
};

export default class SiliconCity extends View {
  init(_props, cx) {
    // Status + when it last changed, kept across restarts for timers
    // (alarm after 5 min blocked, incident-free counter).
    try { this.changed = JSON.parse(localStorage.getItem("sc.changed") ?? "{}"); } catch { this.changed = {}; }
    if (!this.changed || typeof this.changed !== "object" || Array.isArray(this.changed)) this.changed = {};
    this.incident = Number(localStorage.getItem("sc.incident") ?? 0) || 0;
    try { this.evts = JSON.parse(localStorage.getItem("sc.evts") ?? "[]"); } catch { this.evts = []; }
    if (!Array.isArray(this.evts)) this.evts = [];
    if (!checking()) {
      // One repaint a second, only while the window is on screen. With the
      // board's FX option off the clock drops to the minute and every loop
      // on the board parks on its still frame.
      cx.timer.every(1000, (cx) => {
        if (window()?.visible === false) return;
        if (!this.fx) {
          const m = Math.floor(Date.now() / 60000);
          if (m === this.minute) return;
          this.minute = m;
        }
        cx.notify();
      });
      // The board's POST — once per app run, not per hot-reload. A shared()
      // flag would replay it on every restart; globalThis resets there.
      if (!globalThis.scBooted) {
        globalThis.scBooted = true;
        openOverlay({ mod: "sc-post", kind: "dialog", modal: true, frame: "none", width: 1, height: 1 });
      }
    }
    this.ctx = {};
    this.sys = {};
    this.disk = null;
    // The M.2's capacity moves far slower than load, so it rides the same 15s
    // tick rather than adding a timer — one `df` per tick, as before.
    const tick = (cx) => Promise.all([this.collectCtx(), this.collectSys(), this.collectDisk()])
      .then(() => cx.notify()).catch(() => {});
    cx.timer.every(15000, tick);
    tick(cx);
  }

  // Context use and git branch per agent, from each harness's own session
  // files plus git itself (ctx.py, adapted from the agents-ctx mod).
  async collectCtx() {
    if (checking()) return;
    const live = new Map();
    for (const p of panes()) if (p.terminal && p.cwd) live.set(p.terminal, p.cwd);
    const want = [];
    for (const t of terminals()) {
      if (t.address.includes("/")) continue;
      const app = (t.agent || t.report?.app || t.program?.key || "").toLowerCase();
      if (!/claude|devin|copilot|codex/.test(app)) continue;
      const dir = live.get(t.address) || t.cwd;
      if (dir) want.push({ address: t.address, app, cwd: dir });
    }
    if (!want.length) { this.ctx = {}; return; }
    try {
      const r = await exec("python3", [`${appHome()}/mods/silicon-city/ctx.py`, JSON.stringify(want)], { timeout: 20000 });
      if (r.code === 0) this.ctx = JSON.parse(r.stdout || "{}");
    } catch {}
  }

  // Host CPU and memory pressure, sampled by sysmon.py (~1s, so it rides
  // the ctx tick rather than the 1 Hz repaint).
  async collectSys() {
    if (checking()) return;
    try {
      const r = await exec("python3", [`${appHome()}/mods/silicon-city/sysmon.py`], { timeout: 10000 });
      if (r.code === 0) this.sys = JSON.parse(r.stdout || "{}");
    } catch {}
  }

  // Real capacity from `df` on the active space's machine, so a remote space
  // reports its own disk. Ported with the M.2 from workspace-chrome-sc.
  async collectDisk() {
    if (checking()) return;
    const machine = (spaces() ?? []).find((s) => s.active)?.machine ?? null;
    try {
      const r = await exec("df", ["-k", "/"], { timeout: 8000, on: machine });
      const parts = (r.stdout ?? "").trim().split("\n").pop().trim().split(/\s+/);
      if (r.code === 0 && parts[4]?.endsWith("%"))
        this.disk = { used: parseInt(parts[4]), avail: Math.round(Number(parts[3]) / 1048576) };
    } catch {}
  }

  track(list, now) {
    let dirty = false;
    const listed = new Set(list.map((a) => a.address));
    for (const a of list) {
      const s = a.status ?? "idle";
      const prev = this.changed[a.address];
      if (prev?.s === s) continue;
      // Every transition is a POST event — seat, work, block, done, back to
      // idle — for the sysmon readout. The changed map survives restarts,
      // so a status that flipped while the app was closed still posts.
      if (!checking()) this.post(prev == null ? "A1" : (POST[s] ?? "90"), a);
      this.changed[a.address] = { s, at: now };
      dirty = true;
    }
    if (this.seen && !checking())
      for (const addr of this.seen) if (!listed.has(addr)) this.post("A2", { address: addr });
    this.seen = listed;
    if (!dirty) return;
    for (const [k, c] of Object.entries(this.changed))
      if (!listed.has(k) && now - c.at > 30 * 86400000) delete this.changed[k];
    localStorage.setItem("sc.changed", JSON.stringify(this.changed));
  }

  post(c, a) {
    const n = String(a.program?.key ?? a.program?.name ?? a.address ?? "?").replace(/.*\//, "").slice(0, 8);
    this.evts.unshift({ c, n, at: Date.now() });
    this.evts = this.evts.slice(0, 8);
    try { localStorage.setItem("sc.evts", JSON.stringify(this.evts)); } catch {}
  }

  since(a) { return this.changed[a.address]?.at ?? 0; }

  // FX helpers: with the "Board FX" layout option off, loops park on their
  // still frame and .frames() pins its first cell.
  lp(el, prop, spec) { return this.fx ? el.loop(prop, spec) : el; }
  fr(el, list, ms) { return this.fx ? el.frames(list, ms) : el.child(list?.[0] ?? ""); }
  sp(el, ms) { return this.fx ? el.spin(ms) : el; }

  // ---------- pieces ----------

  led(color, period) {
    const d = div().size(7).flex_none().rounded(4).bg(color);
    return period ? this.lp(d, "opacity", { from: 0.25, to: 1, period }) : d;
  }

  pins() {
    return v_flex().gap(5).justify_center().children(
      [0, 1, 2].map(() => div().w(4).h(3).rounded(1).bg(C.pin))
    );
  }

  // A heatsink clipped onto the package once context use passes 85%: fins and
  // a thermal pad. It is the gauge saying the same thing in hardware, so it
  // appears only when the chip is actually about to run out of room.
  heatsink(hot) {
    return v_flex().w(76).flex_none().items_center().gap(1)
      .tooltip(`context ${hot}% \u2014 running hot`)
      .child(h_flex().gap(2).justify_center()
        .children([0, 1, 2, 3, 4, 5, 6].map(() =>
          div().w(2).h(7).rounded(0.5).bg(C.pin))))
      .child(this.lp(div().w(56).h(2).rounded(1).bg(C.red).opacity(0.55),
        "opacity", { from: 0.3, to: 0.75, period: 1800 }));
  }

  billboard(a, col, alarm) {
    const st = a.status;
    const box = h_flex()
      .w(84).h(20).flex_none().rounded(3)
      .bg(st === "blocked" ? C.glassErr : C.glass)
      .border(1).border_color(st === "blocked" ? C.red : C.pin)
      .items_center().justify_center()
      .text_size(9).font_family(MONO).whitespace_nowrap();
    if (st === "working")
      return box.text_color(C.cyan)
        .child(this.fr(div(), bits(a.address, 12), 140));
    if (st === "blocked")
      return box.text_color(C.red).font_semibold()
        .child(this.fr(div(),
          alarm ? ["HELP!", "ERR !"] : ["ERR !", "     "], alarm ? 500 : 380));
    if (st === "done")
      return box.text_color(C.green).font_semibold().child("OK ✓");
    return box.text_color(C.screen)
      .child(this.fr(div().child("ZZZ _"), ["STANDBY", "ZZZ   ", "STANDBY", "ZZZ  _"], 1400));
  }

  tower(a, alarm, rx) {
    const st = a.status ?? "idle";
    const col = programColor(a);
    const working = st === "working";
    const blocked = st === "blocked";

    // Die window: program-colored glow, breathing while working.
    const glow = div().size_full().rounded(2).bg(col).opacity(working ? 0.8 : st === "idle" ? 0.12 : 0.45);
    if (working) this.lp(glow, "opacity", { from: 0.45, to: 0.95, period: 1200 });
    if (blocked) this.lp(glow.bg(C.red), "opacity", { from: 0.3, to: 1, period: 400 });

    const die = div().h(22).w_full().rounded(2).bg(C.die).overflow_hidden().relative()
      .border(1).border_color(C.chipEdge)
      .child(glow)
      .when(working, (el) => el.child(
        div().absolute().inset_0().flex().items_center().justify_center()
          .text_size(8).font_family(MONO).text_color("#04080f")
          .child(this.fr(div().font_semibold(), bits(`${a.address}-i`, 8), 240))
      ));

    const ctx = this.ctx[a.address];
    const pct = ctx?.pct;
    const fillCol = pct == null ? null : pct >= 85 ? C.red : pct >= 60 ? C.amber : C.traceLit;
    const pctCol = pct == null ? null : pct >= 85 ? C.red : pct >= 60 ? C.amber : C.dim;
    const ctxTip = pct == null ? ""
      : `\nctx ${pct}% · ${Math.round(ctx.tokens / 100) / 10}k/${Math.round(ctx.window / 100) / 10}k tok${ctx.branch ? ` · ${ctx.branch}` : ""}`;

    const led = this.led(blocked ? C.red : (LED[st] ?? C.standby),
      working ? 1100 : blocked ? 350 : st === "idle" ? 2600 : null);
    if (st === "done") led.bg(C.green);

    // The chip body is the context gauge: it fills from the bottom as
    // context use rises, amber past 60%, red past 85%.
    const chip = v_flex()
      .w(76).h(60).flex_none().rounded(4)
      .bg(C.chip)
      .border(1.5)
      .border_color(blocked ? C.red : st === "done" ? C.green : a.focused ? C.cyan : C.chipEdge)
      .relative().overflow_hidden()
      .when(fillCol != null, (el) => el.child(
        div().absolute().bottom(0).left(0).right(0)
          .h(Math.max(3, Math.round(60 * Math.min(pct, 100) / 100)))
          .bg(fillCol).opacity(0.22)))
      .p(5).gap(4)
      .child(die)
      .child(h_flex().flex_1().items_end().justify_between()
        .child(led)
        .child(h_flex().gap(4).items_center()
          .when(pct != null, (el) => el.child(div().text_size(7).font_family(MONO).text_color(pctCol).child(`${pct}%`)))
          .child(div().text_size(7).font_family(MONO).text_color(C.dim)
            .child((a.program?.key ?? a.program?.name ?? "ic").toUpperCase().slice(0, 8)))));

    // Done: a short shower of digits over the chip until looked at.
    const shower = st === "done" && h_flex().absolute().inset_0().justify_center().gap(6)
      .children([0, 1, 2].map((i) =>
        this.lp(this.lp(
          div().text_size(9).font_family(MONO).text_color(C.green).font_semibold()
            .child(i === 1 ? "1" : "0"),
          "top", { from: 18, to: -14, period: 800 + i * 130 }),
          "opacity", { from: 0.9, to: 0, period: 800 + i * 130 })));

    const tower = h_flex()
      .id(`sc-${a.address}`)
      .items_center().gap(3)
      .when(alarm && blocked, (el) => this.lp(el, "opacity", { from: 0.6, to: 1, period: 500 }))
      .child(this.pins())
      .when(rx, (el) => el.child(
        this.lp(div().text_size(8).font_family(MONO).text_color(C.traceLit).child("»"),
          "opacity", { from: 0.3, to: 1, period: 800 })))
      .child(v_flex().items_center()
        .when(pct != null && pct >= 85, (el) => el.child(this.heatsink(pct)))
        .child(div().relative().child(chip).when(Boolean(shower), (el) => el.child(shower))))
      .child(this.pins());

    return v_flex().items_center().gap(4)
      .cursor_pointer()
      .tooltip(`${a.title || a.program?.name || a.address}\n${a.space_name} · ${a.tab_name} · ${st}${ctxTip}`)
      .on_click(() => run("pane.focus", { pane: a.pane }))
      .child(this.billboard(a, col, alarm))
      .child(tower)
      .child(this.slot(true));
  }

  coprocessors(kids, listed) {
    if (!kids.length) return div().h(2);
    const shown = kids.slice(0, 3);
    return h_flex().h(10).gap(3).items_center().justify_center()
      .children(shown.map((k) => {
        const s = listed.has(k.address) ? listed.get(k.address) : (k.status === "error" ? "blocked" : k.status);
        return div().size(9).rounded(2).bg(C.standby).border(1)
          .border_color(LED[s] ?? C.dim)
          .tooltip(k.name || k.template || k.program?.name || k.address)
          .on_click((_e, cx) => { cx.stop_propagation(); run("terminal.peek", { terminal: k.address }); });
      }))
      .when(kids.length > 3, (el) => el.child(
        div().text_size(8).font_family(MONO).text_color(C.dim).child(`+${kids.length - 3}`)));
  }

  // Cable drop from a tower down to the backplane; red while blocked.
  // A packet slides down it while the agent works \u2014 and climbs back up
  // carrying data while this agent's space is the active one.
  drop(a, rx, j) {
    const st = a.status ?? "idle";
    const hot = st === "working";
    const rail = div().w(5).h(16).relative()
      .child(div().absolute().top(0).left(j ? 1 : 2).bottom(0).w(j ? 3 : 1).bg(st === "blocked" ? C.red : j ? C.amber : C.pin))
      .when(hot, (el) => el.child(this.lp(div().absolute().top(0).left(1).size(3).rounded(1).bg(C.traceLit),
        "top", { from: 0, to: 13, period: 1200, easing: "linear" })))
      .when(!hot && rx, (el) => el.child(this.lp(div().absolute().top(0).left(1).size(3).rounded(1).bg(C.traceLit),
        "top", { from: 13, to: 0, period: 1600, easing: "linear" })));
    return v_flex().items_center()
      .when(j, (el) => el.child(div().text_size(5).font_family(MONO).text_color(C.amber).child(`J${j}`)))
      .child(rail)
      .child(div().size(4).rounded(1).bg(hot || rx ? C.traceLit : j ? C.amber : C.pin));
  }

  // The shared bus under all towers: a trace across the board fed by a
  // 5V DC jack, terminated at the far end, with decoupling SMDs soldered
  // across it; packets ride it while agents work.
  backplane(list) {
    const hot = list.filter((a) => (a.status ?? "idle") === "working").slice(0, 3);
    const smd = (side, x, label) =>
      v_flex().absolute().top(0)[side](x).items_center()
        .child(div().text_size(5).font_family(MONO).text_color(C.dim).child(label))
        .child(div().w(10).h(4).rounded(1).bg(C.standby).border(1).border_color(C.pin));
    return div().h(14).flex_none().relative()
      .child(h_flex().absolute().top(3).left(8).items_center().gap(3)
        .child(div().size(10).rounded(2).bg(C.chip).border(1).border_color(C.pin)
          .flex().items_center().justify_center().child(div().size(4).rounded(2).bg(C.monitor)))
        .child(div().text_size(5).font_family(MONO).text_color(C.dim).child("5V")))
      .child(div().absolute().top(7).left(40).right(10).h(1).bg(C.pin))
      .child(div().absolute().top(6).right(8).size(3).bg(C.pin))
      .child(smd("left", 70, "R1"))
      .child(smd("left", 115, "C1"))
      .child(smd("right", 70, "R2"))
      .child(smd("right", 115, "C2"))
      .children(hot.map((a, i) =>
        this.lp(div().absolute().top(5).left(40).w(6).h(4).rounded(1).bg(C.traceLit),
          "left", { from: 40, to: 2400, period: 2600 + i * 800, easing: "linear" })));
  }

  // The incident-free day counter lives on a little DIP EEPROM next to
  // the clock.
  eeprom() {
    const days = this.incident ? Math.floor((Date.now() - this.incident) / 86400000) : 0;
    const legs = () => v_flex().gap(2).justify_center().children(
      [0, 1, 2].map(() => div().w(2).h(1).bg(C.pin)));
    return h_flex().items_center().tooltip(`${days} days incident-free`)
      .child(legs())
      .child(div().w(26).h(12).rounded(1).bg(C.chip).border(1).border_color(C.chipEdge)
        .flex().items_center().justify_center()
        .child(div().text_size(6).font_family(MONO).text_color(C.silk)
          .child(`D${String(days).padStart(2, "0")}`)))
      .child(legs());
  }

  // Reference designators in the board's margins, like the A1..H8 grid
  // printed along a panel edge: numbers across the top, letters down the
  // left side.
  designators() {
    const mark = (s) => div().text_size(5).font_family(MONO).text_color(C.silk).child(s);
    return div().absolute().inset_0().opacity(0.5)
      .child(h_flex().absolute().top(0).left(30).right(30).justify_between()
        .children([..."12345678"].map(mark)))
      .child(v_flex().absolute().top(16).bottom(16).left(1).justify_between()
        .children([..."ABCDEFGH"].map(mark)));
  }

  // Mounting holes, fiducial marks and the board's silkscreen revision.
  silkscreen() {
    const at = (v, vv, h, hv, fid) =>
      div().absolute()[v](vv)[h](hv)
        .size(fid ? 7 : 9).rounded(fid ? 4 : 5).border(1).border_color(C.trace)
        .flex().items_center().justify_center()
        .child(div().size(fid ? 2 : 4).rounded(2).bg(fid ? C.trace : C.monitor));
    return div().absolute().inset_0()
      .child(at("top", 4, "left", 4))
      .child(at("top", 4, "right", 4))
      .child(at("bottom", 24, "left", 6))
      .child(at("bottom", 24, "right", 6))
      .child(at("bottom", 26, "left", 20, true))
      .child(at("bottom", 26, "right", 20, true))
      .child(div().absolute().top(7).right(18).text_size(6).font_family(MONO)
        .text_color(C.dim).opacity(0.75).child("SC-77 REV 2.4"));
  }

  uplink(remote) {
    if (!remote.length) return null;
    return v_flex().flex_none().items_center().gap(4).px(8)
      .child(div().text_size(8).font_family(MONO).text_color(C.dim).child("UPLINK"))
      .child(h_flex()
        .w(96).min_h(52).rounded(4).bg(C.monitor).border(1).border_color(C.pin)
        .p(5).gap(4).flex_wrap().items_center().justify_center()
        .children(remote.slice(0, 9).map((a) => {
          const st = a.status ?? "idle";
          const tile = div().size(18).rounded(3).bg(C.chip)
            .border(1.5).border_color(LED[st] ?? C.dim)
            .flex().items_center().justify_center()
            .text_size(8).font_family(MONO).text_color(C.silk)
            .cursor_pointer()
            .tooltip(`${a.title || a.program?.name || a.address}\n${a.space_name} · ${a.tab_name} · ${st}`)
            .on_click(() => run("terminal.peek", { terminal: a.address }))
            .child(String((a.program?.key ?? "?")[0]).toUpperCase());
          return st === "working" ? this.lp(tile, "opacity", { from: 0.6, to: 1, period: 1200 })
            : st === "blocked" ? this.lp(tile, "opacity", { from: 0.4, to: 1, period: 350 }) : tile;
        }))
        .when(remote.length > 9, (el) => el.child(
          div().text_size(8).font_family(MONO).text_color(C.dim).child(`+${remote.length - 9}`))));
  }

  // Faint binary columns drifting behind the board (the "rain"). FX-off
  // leaves it out entirely — a frozen column of zeros is not texture.
  rain() {
    if (!this.fx) return div();
    const cols = 14;
    return h_flex().absolute().inset_0().justify_between().px(20).opacity(0.5)
      .children(Array.from({ length: cols }, (_, i) =>
        v_flex().gap(6).items_center().children(
          Array.from({ length: 6 }, (_x, j) =>
            div().text_size(9).font_family(MONO).text_color(C.trace)
              .child("0")
              .frames(["0", "1", "0", "1", "1", "0"], 700 + ((i * 5 + j * 3) % 7) * 160)))));
  }

  // One real seven-segment digit: lit bars amber, unlit bars ghosted.
  segDigit(ch) {
    const on = new Set(SEG7[ch] ?? "");
    const seg = (s, ...pos) => pos.reduce((el, [k, v]) => el[k](v), div().absolute())
      .bg(on.has(s) ? C.amber : SEG_OFF);
    return div().w(8).h(13).flex_none().relative()
      .child(seg("a", ["top", 0], ["left", 1], ["right", 1], ["h", 2]))
      .child(seg("g", ["top", 5], ["left", 1], ["right", 1], ["h", 2]))
      .child(seg("d", ["bottom", 0], ["left", 1], ["right", 1], ["h", 2]))
      .child(seg("f", ["top", 0], ["left", 0], ["w", 2], ["h", 7]))
      .child(seg("b", ["top", 0], ["right", 0], ["w", 2], ["h", 7]))
      .child(seg("e", ["bottom", 0], ["left", 0], ["w", 2], ["h", 7]))
      .child(seg("c", ["bottom", 0], ["right", 0], ["w", 2], ["h", 7]));
  }

  // The counter on a small dark display module, like a panel readout.
  seg7(n) {
    const str = String(Math.max(0, n)).padStart(2, "0");
    return h_flex().h(14).px(2).flex_none().rounded(2).bg(C.monitor)
      .border(1).border_color(C.pin).items_center().gap(1)
      .children([...str].map((ch) => this.segDigit(ch)));
  }

  seg(n, short) {
    const d = new Date(n);
    const p = (x) => String(x).padStart(2, "0");
    return short ? `${p(d.getHours())}:${p(d.getMinutes())}`
      : `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  console(counts, alarm) {
    const days = this.incident ? Math.floor((Date.now() - this.incident) / 86400000) : 0;
    // A front-panel indicator lamp: bezel ring, inner lens lit by count.
    const lamp = (label, n, col) => v_flex().items_center().gap(1)
      .child(div().size(8).rounded(4).border(1).border_color(col)
        .flex().items_center().justify_center()
        .child(div().size(4).rounded(2).bg(n > 0 ? col : SEG_OFF)
          .when(n > 0 && label === "B", (el) => this.lp(el, "opacity", { from: 0.3, to: 1, period: 500 }))))
      .child(div().text_size(5).font_family(MONO).text_color(C.dim).child(`${label}${n}`));
    return h_flex().h(16).flex_none().items_center().justify_between().px(10)
      .child(h_flex().gap(10).items_center()
        .child(div().text_size(10).font_family(MONO).text_color(C.cyan).child(this.seg(Date.now(), !this.fx)))
        .child(this.eeprom())
        .child(div().text_size(9).font_family(MONO).text_color(alarm ? C.red : C.dim)
          .child("CYCLES SINCE INCIDENT"))
        .child(this.seg7(days)))
      .child(h_flex().gap(8).items_center()
        .children([lamp("W", counts.working, C.cyan), lamp("B", counts.blocked, C.red),
                   lamp("D", counts.done, C.green), lamp("I", counts.idle, C.dim)]));
  }

  // One dot-matrix character: lit dots in `col`, unlit ones ghosted — the
  // value reads as LEDs, not text.
  dot(ch, col) {
    const rows = DOT5[ch] ?? DOT5["-"];
    return v_flex().gap(0.5).flex_none().children(
      rows.map((row) => h_flex().gap(0.5).children(
        [...row].map((b) => div().size(1.5).rounded(0.75).bg(b === "1" ? col : C.segDim)))));
  }

  // The host CPU seated in an LGA socket on the board's left edge: a
  // retention frame with a pin-1 marker and exposed gold contacts around
  // the package, and a metal IHS lid engraved SC-86 / LGA-1 that carries
  // the live cpu% like a part marking while a warm wash sweeps the lid
  // as the package heats. Shares sysmon's sample — no extra poll.
  cpu() {
    const s = this.sys ?? {};
    const cpu = s.cpu == null ? null : Math.round(s.cpu);
    const heat = cpu == null ? 0 : Math.min(0.4, cpu / 220);
    const hot = (cpu ?? 0) >= 90;
    const tip = cpu == null
      ? "host CPU — no sample yet"
      : `host CPU ${cpu}% · load ${s.load}\nMEM ${s.mem}% pressure (${s.mem_used} used)`;
    const pads = () => Array.from({ length: 9 }, () =>
      div().size(2).rounded(1).bg(C.goldPad));
    return div().size(58).rounded(4).flex_none().relative()
      .bg(C.chip).border(1).border_color(C.pin).tooltip(tip)
      .child(div().absolute().top(3).left(3).size(4).rounded(2).bg(C.goldPad))
      .child(div().absolute().top(6).bottom(6).right(2).w(2).rounded(1).bg(C.pin))
      .child(h_flex().absolute().top(2).left(10).right(10).justify_between().children(pads()))
      .child(h_flex().absolute().bottom(2).left(10).right(10).justify_between().children(pads()))
      .child(div().absolute().top(9).left(9).right(9).bottom(9).rounded(2)
        .bg(C.die).border(1).border_color(C.chipEdge)
        .child(div().absolute().top(3).left(3).right(3).bottom(3).rounded(1.5).overflow_hidden()
          .bg(C.ihs).border(1).border_color(hot ? C.red : C.pin)
          .when(cpu != null && cpu >= 60, (el) =>
            this.lp(el, "opacity", { from: 0.8, to: 1, period: hot ? 900 : 1600 }))
          .child(div().absolute().inset_0().bg(hot ? C.red : C.amber).opacity(heat))
          .child(v_flex().size_full().items_center().justify_center()
            .child(div().text_size(4.5).font_family(MONO).text_color(C.ihsInk).child("SC-86"))
            .child(div().text_size(7).font_family(MONO).font_semibold().text_color(C.ihsInk)
              .child(cpu == null ? "--" : `${cpu}%`))
            .child(div().text_size(4).font_family(MONO).text_color(C.ihsInk).opacity(0.7)
              .child("LGA-1")))));
  }

  // Memory sticks in the DIMM bank beside the CPU socket, where real RAM
  // slots sit: slot A is populated while a sample exists, slot B engages
  // past half pressure — dual channel. Each stick is eight DRAM chips lit
  // up to the live mem% on the same segment ramp as the SYS bargraphs,
  // the peak chip shimmering; empty slots show ghosted contact dots.
  dimm() {
    const s = this.sys ?? {};
    const mem = s.mem == null ? null : Math.round(s.mem);
    const lit = mem == null ? 0 : Math.min(8, Math.round(mem / 12.5));
    const tip = mem == null
      ? "memory — no sample yet"
      : `MEM ${mem}% pressure (${s.mem_used} used, ${s.mem_free} free)\nslot B — dual channel engages past 50%`;
    const stick = () => div().absolute().top(1).left(0).w(10).h(52).rounded(1)
      .bg(C.die).border(1).border_color(C.chipEdge).overflow_hidden()
      .child(v_flex().absolute().top(3).left(0).right(0).gap(1).items_center()
        .children(Array.from({ length: 8 }, (_, i) => {
          const on = i < lit;
          const col = i < 5 ? C.green : i < 7 ? C.amber : C.red;
          return div().w(8).h(4).rounded(0.5).bg(on ? col : C.standby)
            .when(i === lit - 1, (el) => this.lp(el, "opacity", { from: 0.6, to: 1, period: 700 }));
        })))
      .child(h_flex().absolute().bottom(1).left(0.5).right(0.5).justify_between()
        .children(Array.from({ length: 5 }, (_, i) =>
          div().w(1.5).h(2).bg(i === 2 ? C.die : C.goldPad))));
    const slot = (pop) => div().w(12).h(56).rounded(1).relative().flex_none()
      .bg(C.monitor).border(1).border_color(C.pin)
      .when(pop, (el) => el.child(stick()))
      .when(!pop, (el) => el.child(
        v_flex().absolute().inset_0().items_center().justify_center().gap(2)
          .children(Array.from({ length: 8 }, () =>
            div().size(2).rounded(1).bg(C.segDim)))));
    return h_flex().gap(5).flex_none().items_start().tooltip(tip)
      .child(slot(mem != null))
      .child(slot(mem != null && mem >= 50));
  }

  // ---------- floorplan: the band's fixed hardware ----------

  // Rear I/O shield on the board's left edge, where a chassis's ports sit.
  // DP-1 is the board end of the cable the bench monitor's chin already
  // labels DP-1 (T2-24) — the display below is plugged in here. Static.
  rearIO() {
    return v_flex().w(36).h(FLOOR.bandH).rounded(2).flex_none()
      .bg(C.chip).border(1).border_color(C.pin).p(3).gap(2).items_center()
      .tooltip("rear I/O shield — DP-1 drives the bench monitor below")
      .child(div().text_size(5).font_family(MONO).text_color(C.dim).child("I/O"))
      .child(svg("mods/silicon-city/dp-port.svg").w(26).h(11).flex_none()
        .text_color(C.silk))
      .child(div().text_size(4).font_family(MONO).text_color(C.dim).child("DP-1"))
      .child(svg("mods/silicon-city/lan-port.svg").w(26).h(11).flex_none()
        .text_color(C.pin));
  }

  // VRM phase array, immediately left of the socket as on a real board: a
  // choke over its MOSFET per phase. Real boards bring phases online as draw
  // rises, so the lit count follows host CPU load. Shares this.sys — no poll.
  vrm() {
    const cpu = this.sys?.cpu == null ? null : Math.round(this.sys.cpu);
    const on = cpu == null ? 0 : Math.max(1, Math.ceil(cpu / 20));
    return v_flex().w(32).h(FLOOR.bandH).flex_none().items_center().gap(2)
      .tooltip(cpu == null
        ? "VRM — no load sample yet"
        : `VRM — ${on} of 5 phases under ${cpu}% CPU load`)
      .child(div().text_size(5).font_family(MONO).text_color(C.dim).child("VRM"))
      .child(h_flex().gap(1.5).items_end()
        .children(Array.from({ length: 5 }, (_, i) => {
          const lit = i < on;
          const choke = div().size(5).rounded(1).flex_none()
            .bg(lit ? C.amber : C.standby).border(1).border_color(C.pin);
          return v_flex().gap(1).items_center()
            .child(lit && i === on - 1
              ? this.lp(choke, "opacity", { from: 0.55, to: 1, period: 1800 })
              : choke)
            .child(div().w(5).h(3).rounded(0.5).flex_none()
              .bg(lit ? C.pin : C.standby));
        })));
  }

  // The memory channel itself: length-matched serpentine traces from the
  // socket's memory pins to the DIMM contacts. An asset, not divs — the
  // accordion is not axis-aligned and gpui-kit cannot rotate a div (§3.2).
  fanout() {
    // tooltip must sit on a div wrapper — the shell does not wire hover on svg.
    return div().w(22).h(56).flex_none()
      .tooltip("memory channel — length-matched traces, socket to DIMM contacts")
      .child(svg("mods/silicon-city/fanout.svg").w(22).h(56).flex_none()
        .text_color(C.trace));
  }

  // The socket band: rear I/O | VRM | CPU | memory fan-out | DIMM, in the
  // real left-to-right order. One absolute origin for the whole cluster, so
  // the parts hold their relationship to each other instead of each sitting
  // at its own hand-picked offset.
  socketBand() {
    return h_flex().absolute().top(FLOOR.bandY).left(FLOOR.bandX)
      .gap(6).items_start().flex_none()
      .child(this.rearIO())
      .child(this.vrm())
      .child(this.cpu())
      .child(this.fanout())
      .child(this.dimm());
  }

  // x16 lane bundle leaving the socket's south edge and running out to the
  // slot rail — the copper that makes the towers part of the same machine as
  // the processor. Lit while anything is working, since the lanes carry it.
  lanes(hot) {
    return div().absolute().top(FLOOR.laneY).left(FLOOR.laneX)
      .w(FLOOR.laneW).h(FLOOR.laneH).overflow_hidden()
      .tooltip("x16 lanes — CPU socket to the slot rail")
      .child(svg("mods/silicon-city/lanes.svg").size_full()
        .text_color(hot ? C.traceLit : C.trace)
        .opacity(hot ? 0.5 : 0.75))
      // Signals on the bundle: packets ride the trace rows out to the rail
      // while anything works, clipped where the bundle lands on slot 1.
      .when(hot, (el) => el.children(
        [9, 18, 27].map((y, i) =>
          this.lp(div().absolute().top(y - 1).left(0).w(9).h(3).rounded(1.5).bg(C.packet),
            "left", { from: -10, to: FLOOR.laneW, period: 2000 + i * 550, easing: "linear" }))));
  }

  // 24-pin ATX header on the right edge: two rows of twelve, one keyed. The
  // board's supply comes in here and the rail readout is the status bar below.
  atx24() {
    const row = () => h_flex().gap(1).children(
      Array.from({ length: 12 }, (_, i) =>
        div().w(3).h(4).rounded(0.5).flex_none()
          .bg(i === 11 ? C.monitor : C.goldPad).opacity(i === 11 ? 1 : 0.75)));
    return v_flex().absolute().top(FLOOR.atxY).right(FLOOR.atxR)
      .items_center().gap(1).flex_none()
      .tooltip("24-pin ATX — board supply; the rail readout is the status bar below")
      .child(div().text_size(5).font_family(MONO).text_color(C.dim).child("ATX24"))
      .child(v_flex().gap(1.5).p(2).rounded(1.5)
        .bg(C.chip).border(1).border_color(C.pin)
        .child(row()).child(row()));
  }

  // ---------- floorplan: the cards that plug into it ----------

  // The accelerator, seated in the x16 slot at the far end of the rail
  // instead of floating in the sidebar — a card not in a slot is a part on a
  // bench, not a machine. Face is gpu.svg via image() so its own colours
  // survive (svg() is a theme-tinted mask); live overlays ride on top: one
  // labelled die per model family in use, gold edge fingers, and the axial
  // fan spinning while any agent works. Ported from workspace-chrome-sc.
  gpu() {
    const list = agents() ?? [];
    const fam = (a) => {
      const k = `${a.app ?? ""} ${a.program?.key ?? ""} ${a.program?.name ?? ""}`.toLowerCase();
      for (const n of Object.keys(PROGRAM)) if (k.includes(n)) return n;
      return (a.app ?? a.program?.key ?? "?").toLowerCase();
    };
    const kinds = [...new Map(list.map((a) => [fam(a), a])).values()];
    const worst = list.some((a) => a.status === "blocked") ? "blocked"
      : list.some((a) => a.status === "working") ? "working" : null;
    const slots = [...kinds.slice(0, 4)];
    while (slots.length < 4) slots.push(null);
    const die = (a) => a == null
      ? div().w(25).h(13).rounded(2).border(1).border_color(CARD.edge)
          .flex().items_center().justify_center()
          .child(div().font_family(MONO).text_size(4.5).text_color(CARD.edge).child("GPU"))
      : div().w(25).h(13).rounded(2).bg(CARD.die).border(1)
          .border_color(ledCard(a.status) ?? CARD.dim)
          .flex().items_center().justify_center()
          .child(div().font_family(MONO).text_size(4.5)
            .text_color(CARD.program[fam(a)] ?? C_DARK.cyan)
            .child(fam(a).toUpperCase().slice(0, 6)));
    const tip = kinds.length
      ? `GPU — ${kinds.length} model famil${kinds.length === 1 ? "y" : "ies"} in use\n`
        + kinds.map((a) => `${fam(a)} — ${list.filter((x) => fam(x) === fam(a)).length} agent(s)`).join("\n")
        + (worst ? `\nfan: agents ${worst}` : "\nfan idle")
      : "GPU — no accelerators";
    const card = div().h(46).w(FLOOR.gpuW).relative().overflow_hidden()
      .child(image("mods/silicon-city/gpu.svg").w(FLOOR.gpuW).h(46).absolute().left(0).top(0))
      // Edge fingers span the connector, not the whole card — a 310mm card
      // mates on an 89mm connector near the bracket.
      .child(div().absolute().left(FLOOR.gpuSlotX).bottom(1).w(FLOOR.gpuSlotW).h(3).flex().gap(1)
        .children(Array.from({ length: 24 }, (_, i) =>
          div().w(3).h(3).bg(i === 4 || i === 5 ? C_DARK.monitor : C_DARK.goldPad))))
      // Dies sit on the name plate where the card's model number is printed.
      .child(div().absolute().left(18).top(0).bottom(0).w(110).flex().items_center().gap(3.5)
        .children(slots.map(die)))
      // Silk goes on the shroud above the fin stack — the brass chamfer owns
      // the plate's upper edge now.
      .child(div().absolute().left(133).top(1.5).font_family(MONO).text_size(4)
        .text_color("#8b929c").child("SC-RTX"))
      .child(div().absolute().right(28).top(0).bottom(0).flex().items_center()
        .child(svg("mods/silicon-city/gpu-fan.svg").size(31).flex_none()
          .text_color(worst === "blocked" ? C_DARK.red
            : worst === "working" ? C_DARK.cyan : CARD.pin)
          .when(worst, (el) => this.sp(el, worst === "blocked" ? 1400 : 800))));
    // tooltip belongs on the div, not on the image/svg (the shell wires hover
    // only on div/h_flex/v_flex/Button).
    return v_flex().items_start().flex_none().tooltip(tip)
      .child(card)
      .child(h_flex().w(FLOOR.gpuW)
        .child(div().w(FLOOR.gpuSlotX).flex_none())
        .child(this.slot(true, FLOOR.gpuSlotW)))
      .child(div().h(22));
  }

  // The M.2 2280 lying flat in the band, right of the DIMM bank, under a
  // screw post — where a board's first M.2 socket actually sits, instead of
  // being a loose stick in the sidebar. Gold fingers and the retaining screw
  // flank a paper label carrying the focused pane's working folder and real
  // `df` capacity. Ported from workspace-chrome-sc; the paper label keeps its
  // own colours in both appearances, as a real drive label would.
  m2() {
    const paper = "#ece7d9", ink = "#3a4356", inkDim = "#9a9382";
    const cwd = focused()?.cwd ?? spaces().find((s) => s.active)?.folder ?? home();
    const disp = cwd.startsWith(home()) ? `~${cwd.slice(home().length)}` : cwd;
    const short = disp.length > 30 ? `~/…/${disp.split("/").filter(Boolean).pop()}` : disp;
    const d = this.disk;
    const cap = d ? `${d.avail}G FREE` : "…";
    return v_flex().absolute().top(FLOOR.m2Y).left(FLOOR.m2X).gap(1).flex_none()
      .tooltip(`${cwd}\n${d ? `${d.used}% used · ${d.avail}G free` : "capacity unknown"}`)
      .child(h_flex().w(FLOOR.m2W).items_center().gap(3)
        .child(div().font_family(MONO).text_size(5).text_color(C.dim).child("M.2_1"))
        .child(div().flex_1().h(1).bg(C.trace)))
      .child(div().h(30).w(FLOOR.m2W).rounded(3).relative().overflow_hidden()
        .bg("#141c2a").border(1).border_color(C.chipEdge)
        .child(div().absolute().left(2).bottom(3).flex().gap(1)
          .children([0, 1, 2, 3, 4, 5].map((i) =>
            div().w(2).h(8).bg(i === 5 ? "#141c2a" : C.goldPad))))
        .child(div().absolute().right(3).top(0).bottom(0).flex().items_center()
          .child(div().size(7).rounded(3.5).bg(C.ihs).border(1).border_color(C.goldPad)))
        .child(div().absolute().left(16).right(13).top(3).bottom(3).rounded(1).bg(paper)
          .px(4).flex().flex_col().justify_center()
          .child(h_flex().w_full().justify_between().items_center()
            .child(div().font_family(MONO).text_size(5).text_color(inkDim).child("NVME-2280"))
            .child(div().font_family(MONO).text_size(5).text_color(inkDim).child(cap)))
          .child(div().font_family(MONO).text_size(8).text_color(ink).truncate().child(short))));
  }

  // The bus that runs the length of the slot area. Without it the lane bundle
  // terminates at slot 1 and every other slot — including the accelerator's
  // x16 — is seated but electrically stranded. Three traces out of the
  // bundle's landing point, with a via dropping into each slot's contact
  // edge, so the whole rail is on the same copper as the socket.
  railBus(x, w, vias, hot) {
    const col = hot ? C.traceLit : C.trace;
    return div().absolute().top(FLOOR.spineY).left(x).w(w).h(8).overflow_hidden()
      .tooltip("slot bus — the lane bundle's landing, tapped by every slot on the rail")
      .children([0, 2.4, 4.8].map((dy) =>
        div().absolute().top(dy).left(0).right(0).h(0.7).bg(col).opacity(0.7)))
      .children(vias.flatMap((t) => typeof t === "number"
        // A slot's tap: a single via at its contact edge.
        ? [div().absolute().top(-2).left(t - 1.5).size(3).rounded(1.5).bg(col)]
        // The x16 slot's tap: a comb of stubs on the card's finger pitch, so
        // each finger reads as soldered down to the bus — not one dot.
        : Array.from({ length: 8 }, (_, i) =>
            div().absolute().top(-6).left(t.comb + i * 12).w(2).h(8).bg(col))))
      .children(hot ? [0, 2.4, 4.8].map((dy, i) =>
        this.lp(div().absolute().top(dy - 1).left(0).w(9).h(2.6).rounded(1).bg(C.packet),
          "left", { from: -9, to: w, period: 3000 + i * 900, easing: "linear" })) : []);
  }

  // A position on the PCIe slot rail: the dark channel with its gold contact
  // fingers and the retention latch at the near end. A tower is seated in a
  // populated one; empty positions are drawn too, so the rail keeps the
  // board's shape whether two agents are running or eight.
  slot(pop, w = 76) {
    const fingers = Math.max(8, Math.round(w / 9));
    return div().w(w).h(9).rounded(1).flex_none().relative()
      // A populated slot is a dark channel with a card seated in it. An empty
      // one is just the moulding — board colour inside, so it reads as an
      // outline in both appearances rather than as a filled bar that
      // out-weighs its populated neighbour.
      .bg(pop ? C.monitor : C.board).border(1).border_color(C.pin)
      .child(h_flex().absolute().top(2).left(5).right(12).justify_between()
        .children(Array.from({ length: fingers }, () =>
          div().w(1.5).h(4).flex_none().bg(pop ? C.goldPad : C.segDim))))
      .child(div().absolute().top(1.5).right(3).w(4).h(6).rounded(1)
        .bg(pop ? C.pin : C.standby));
  }

  // Agents past the board's slot count. A real board runs out of slots, so
  // rather than growing the rail until the accelerator is pushed off the
  // edge, the remainder collapses to one marker — the same `+N` the UPLINK
  // monitor and the coprocessor row already use. The names stay on the
  // tooltip, so no agent is lost to the motif (NFR-6).
  overflow(rest) {
    const worst = rest.reduce((w, a) => (RANK[a.status] ?? 0) > (RANK[w] ?? 0) ? a.status : w, "idle");
    const tip = `${rest.length} more agent${rest.length === 1 ? "" : "s"} — no slot free\n`
      + rest.slice(0, 10).map((a) => `${a.program?.name ?? a.address} · ${a.status}`).join("\n")
      + (rest.length > 10 ? `\n+${rest.length - 10} more` : "");
    return v_flex().items_center().flex_none().w(FLOOR.overflowW).tooltip(tip)
      .child(div().w(FLOOR.overflowW).h(26).rounded(2).bg(C.chip)
        .border(1).border_color(LED[worst] ?? C.dim)
        .flex().items_center().justify_center()
        .child(div().font_family(MONO).text_size(8).text_color(C.silk)
          .child(`+${rest.length}`)))
      .child(div().h(5))
      .child(this.slot(false, FLOOR.overflowW))
      .child(div().h(22));
  }

  // An unpopulated rail position, padded to the height of a tower's cable
  // drop so it bottom-aligns with the seated towers beside it.
  ghostSlot() {
    return v_flex().items_center().flex_none().w(90).opacity(0.55)
      .tooltip("PCIe slot — empty")
      .child(this.slot(false))
      .child(div().h(22));
  }

  // Host-load supervisor module on the top-right board edge, under the
  // REV silkscreen: twin LED bargraphs and dot-matrix readouts on a glass
  // plate (dark glass in dark mode, frosted light glass in light), peak
  // segment shimmering like a multiplexed display, heartbeat LED on a
  // slow blink.
  sysmon() {
    const s = this.sys ?? {};
    const bar = (label, pct) => {
      const n = pct == null ? 0 : Math.min(8, Math.round(pct / 12.5));
      const segs = Array.from({ length: 8 }, (_, i) => {
        const col = i < 5 ? C.green : i < 7 ? C.amber : C.red;
        const peak = i === n - 1;
        const d = div().size(4).rounded(2).relative().bg(i < n ? col : C.segDim)
          .when(peak, (el) => el.child(
            div().absolute().top(-1.5).left(-1.5).size(7).rounded(3.5).bg(col).opacity(0.35)));
        return peak ? this.lp(d, "opacity", { from: 0.55, to: 1, period: 700 }) : d;
      });
      const col = pct == null ? C.dim : pct >= 90 ? C.red : pct >= 60 ? C.amber : C.cyan;
      const digits = pct == null ? "--" : String(Math.round(pct)).padStart(2, "0");
      return h_flex().gap(5).items_center()
        .child(div().w(24).text_size(7).font_family(MONO).text_color(C.plateInk).child(label))
        .child(h_flex().gap(1.5).children(segs))
        .child(h_flex().gap(2).ml_auto().children([...digits].map((ch) => this.dot(ch, col))));
    };
    const evtTip = this.evts?.length
      ? "\n" + this.evts.slice(0, 6).map((e) => {
          const d = new Date(e.at);
          return `${e.c}  ${e.n}  ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
        }).join("\n")
      : "";
    const tip = (s.cpu == null
      ? "system monitor — no sample yet"
      : `CPU ${s.cpu}%  ·  MEM ${s.mem}% pressure (${s.mem_used} used, ${s.mem_free} free)\nload ${s.load}`) + evtTip;
    const hot = (s.cpu ?? 0) >= 90 || (s.mem ?? 0) >= 90;
    return v_flex().absolute().top(20).right(18).gap(3)
      .px(5).py(4).rounded(3).bg(C.glass).opacity(0.95)
      .border(1).border_color(C.pin).tooltip(tip)
      .child(h_flex().w(98).items_center().justify_between()
        .child(div().text_size(6).font_family(MONO).text_color(C.plateInk).child("SYS"))
        .child(this.lp(div().size(4).rounded(2).bg(s.cpu == null ? C.standby : hot ? C.amber : C.green),
          "opacity", { from: 0.2, to: 1, period: 1600 })))
      .child(bar("CPU", s.cpu))
      .child(bar("MEM", s.mem))
      .child(this.evtLine());
  }

  // The POST readout: last board event as a hex code on the dot-matrix,
  // like the two-digit display real boards carry for boot diagnosis.
  evtLine() {
    const e = this.evts?.[0];
    const col = e == null ? C.dim
      : e.c === "E0" ? C.red : e.c === "D0" ? C.green : e.c[0] === "A" ? C.traceLit : C.amber;
    return h_flex().w(98).items_center().justify_between()
      .child(div().w(24).text_size(7).font_family(MONO).text_color(C.plateInk).child("EVT"))
      .child(h_flex().gap(2).items_center().ml_auto()
        .children(e == null ? [this.dot("-", C.dim), this.dot("-", C.dim)]
          : [this.dot(e.c[0], col), this.dot(e.c[1], col)])
        .child(div().ml(1).text_size(6).font_family(MONO).text_color(col)
          .child(e == null ? "READY" : e.n.toUpperCase())));
  }

  render(cx) {
    syncLook();
    // The layout's "Board FX" option (Settings > Look) gates every loop and
    // frame on the board; layoutOptions() re-renders us when it flips.
    this.fx = layoutOptions().fx !== false;
    const list = agents() ?? [];
    const all = terminals() ?? [];
    const now = Date.now();
    this.track(list, now);
    const listed = new Map(list.map((a) => [a.address, a.status]));
    // Towers in the active space receive data over the link from the
    // spaces sidebar.
    const activeSpace = (spaces() ?? []).find((s) => s.active);
    const rx = (a) => activeSpace != null && a.space_name === activeSpace.name;
    const local = list.filter((a) => !a.address.includes("/"));
    // Towers sharing a space get a jumper number: J1, J2, ...
    const spaceN = new Map();
    for (const a of local) if (a.space_name) spaceN.set(a.space_name, (spaceN.get(a.space_name) ?? 0) + 1);
    const jnum = new Map();
    let jn = 0;
    for (const [s, n] of spaceN) if (n > 1) jnum.set(s, ++jn);
    const remote = list.filter((a) => a.address.includes("/"));
    setAgentOrder(list.map((a) => a.address));

    const counts = { working: 0, blocked: 0, done: 0, idle: 0 };
    for (const a of list) counts[a.status] = (counts[a.status] ?? 0) + 1;
    // Board-wide alarm once anything stays blocked past 5 minutes.
    const alarm = list.some((a) => a.status === "blocked" && now - this.since(a) > 5 * 60000);
    if (list.some((a) => a.status === "blocked")) {
      this.incident = now;
      localStorage.setItem("sc.incident", String(now));
    }

    const kids = (a) => all.filter((k) => k.parent === a.address && k.state === "live" && !listed.has(k.address));

    // Towers fill the slot rail from the socket end outwards, the way slots
    // are populated on a real board, and empty positions are still drawn —
    // so the board keeps one silhouette instead of drifting with the agent
    // count. The rail is inset past the DIMM bank and clear of SYS; past the
    // crowd guard the band is gone, so the inset goes with it.
    const banded = local.length <= 12;
    const seated = local.slice(0, FLOOR.maxTowers);
    const rest = local.slice(FLOOR.maxTowers);
    const ghosts = Math.max(0, FLOOR.slots - seated.length);
    // The bus has to span exactly what is on the rail: the seated towers and
    // ghosts (one `pitch` each), the overflow chip if there is one, then the
    // card's short x16 slot — and tap the centre of each.
    const cells = seated.length + ghosts;
    const chipW = rest.length > 0 ? FLOOR.overflowW + 16 : 0;
    const busW = cells * FLOOR.pitch + chipW + FLOOR.gpuSlotX + FLOOR.gpuSlotW;
    const busVias = [
      ...Array.from({ length: cells }, (_, i) => i * FLOOR.pitch + 45),
      ...(rest.length > 0 ? [cells * FLOOR.pitch + FLOOR.overflowW / 2] : []),
      // The accelerator's tap is a comb on its edge fingers' pitch (a finger
      // every 12px starting under the third) rather than a lone via.
      { comb: cells * FLOOR.pitch + chipW + FLOOR.gpuSlotX + 0.75 },
    ];

    const board = local.length || remote.length
      ? h_flex().flex_1().w_full().items_end().justify_start().gap(16)
          .pl(banded ? FLOOR.slotsX : 14).pr(FLOOR.slotsPad)
          .children(seated.map((a, i) =>
            v_flex().items_center().gap(1).flex_none()
              .child(this.tower(a, alarm, rx(a)))
              .child(this.coprocessors(kids(a), listed))
              .child(this.drop(a, rx(a), jnum.get(a.space_name)))))
          .children(Array.from({ length: ghosts }, () => this.ghostSlot()))
          .when(rest.length > 0, (el) => el.child(this.overflow(rest)))
          .child(this.gpu())
          .when(remote.length > 0, (el) => el.child(this.uplink(remote)))
      : v_flex().flex_1().items_center().justify_center().gap(6)
          .child(div().text_size(11).font_family(MONO).text_color(C.dim).child("NO SIGNAL"))
          .child(div().text_size(9).font_family(MONO).text_color(C.standby).child("waiting for agents"));

    return div().size_full().relative().overflow_hidden()
      // Baked solder-mask texture (board.py): pours, via speckle, trace
      // stubs. Position-agnostic by design, so stretch/crop can't misalign
      // it against the drawn components — that is what may be baked.
      .child(image(`mods/silicon-city/board-${settings().dark === false ? "light" : "dark"}.svg`)
        .absolute().inset_0())
      .child(this.rain())
      .child(v_flex().size_full().relative()
        .child(div().absolute().top(6).left(20)
          .text_size(8).font_family(MONO).text_color(C.dim)
          .child("▙ SILICON CITY"))
        .when(alarm, (el) => el.child(
          this.lp(div().absolute().top(0).left(0).right(0).h(2).bg(C.red),
            "opacity", { from: 0.15, to: 1, period: 500 })))
        .child(board)
        .when(local.length + remote.length > 0, (el) => el.child(this.backplane(local)))
        .child(this.console(counts, alarm)))
      .when(local.length > 0, (el) => el.child(
        this.railBus(banded ? FLOOR.slotsX : 14, busW, busVias, counts.working > 0)))
      .child(this.designators())
      .child(this.silkscreen())
      .when(local.length <= 12, (el) => el
        .child(this.lanes(counts.working > 0))
        .child(this.socketBand())
        .child(this.m2())
        .child(this.atx24())
        .child(this.sysmon()));
  }
}
