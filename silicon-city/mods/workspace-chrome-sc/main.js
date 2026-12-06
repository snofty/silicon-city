import { View, div, image, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { theme, run, props, window, shared, setShared, updates, layout, settings, machines, focused, spaces, home, exec, checking, agents } from "herdr";

function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}

// The sidebar's rail goes by its width, not a flag: dragging its edge narrows it too.
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;

const MONO = "JetBrains Mono";
// Gold ENIG finish for silkscreen accents; deepened on white solder mask so it
// still reads against a pale chrome.
const gold = () => (settings().dark === false ? "#8a6a12" : "#c9a227");

// Deterministic hex, so the board's date code and lot number look like a real
// part marking and stay the same between restarts.
const hex = (seed, n) => {
  let x = 0;
  for (const c of String(seed)) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  const out = [];
  for (let i = 0; i < n; i++) {
    x = (x * 1103515245 + 12345) >>> 0;
    out.push((x >>> 16).toString(16).toUpperCase().padStart(4, "0").slice(0, 2));
  }
  return out.join(" ");
};

// YYWW date code, as real parts carry (year, then ISO-ish week).
const dateCode = () => {
  const d = new Date();
  const week = Math.ceil(((d - new Date(d.getFullYear(), 0, 1)) / 86400000 + 1) / 7);
  return `${String(d.getFullYear()).slice(2)}${String(week).padStart(2, "0")}`;
};

// To the rail (on macOS wide enough for the traffic lights), or back to the width it had.
function toggleSidebar() {
  const width = find(layout(), "sidebar")?.size?.px;
  if (!narrow()) setShared("sidebar.width", width);
  // Mods edited before the rail went by width still read the flag.
  setShared("sidebar.collapsed", !narrow());
  run("layout.resize", { id: "sidebar", px: narrow() ? (shared("sidebar.width") ?? 268) : window()?.platform === "macos" ? 76 : 44 });
}

export default class WorkspaceChrome extends View {
  init(_p, cx) {
    this.disk = null;
    if (!props()?.drive) return;
    const tick = (cx) => this.collectDisk().then(() => cx.notify()).catch((e) => { this.diskErr = String(e); });
    cx.timer.every(30000, tick);
    tick(cx);
  }

  // Real capacity from `df` on the active space's machine.
  async collectDisk() {
    if (checking()) return;
    const machine = spaces().find((s) => s.active)?.machine ?? null;
    try {
      const r = await exec("df", ["-k", "/"], { timeout: 8000, on: machine });
      const parts = (r.stdout ?? "").trim().split("\n").pop().trim().split(/\s+/);
      if (r.code === 0 && parts[4]?.endsWith("%"))
        this.disk = { used: parseInt(parts[4]), avail: Math.round(Number(parts[3]) / 1048576) };
      else this.diskErr = `code=${r.code} out=${(r.stdout ?? "").slice(0, 60)}`;
    } catch (e) { this.diskErr = String(e); }
  }

  // PCIe accelerator card above the drive stick: bracket at the left, gold
  // edge fingers along the bottom, a cooling fan that spins while any agent
  // works, and one labelled die per model family in use (Devin, Claude, …)
  // lit in its program colour — empty sockets stay ghosted.
  gpu(t, collapsed) {
    const pcb = "#10182a", edge = "#2a3648", silk = "#46586e";
    if (collapsed) return v_flex().size_full().items_center().justify_center()
      .tooltip("GPU")
      .child(div().w(10).h(10).rounded(2).bg(pcb).border(1).border_color(t.dim));
    const PROG = { claude: "#d97757", codex: "#e8e8e8", gemini: "#4f86f7", cursor: "#8b93a8",
      opencode: "#58b368", amp: "#9b6bdc", devin: "#38bdf8", copilot: "#7c8cf8" };
    const list = agents() ?? [];
    // Model family by what the harness reports (`app`) plus the program
    // table — program.key alone is often the generic "agent".
    const fam = (a) => {
      const s = `${a.app ?? ""} ${a.program?.key ?? ""} ${a.program?.name ?? ""}`.toLowerCase();
      for (const k of Object.keys(PROG)) if (s.includes(k)) return k;
      return (a.app ?? a.program?.key ?? "?").toLowerCase();
    };
    const kinds = [...new Map(list.map((a) => [fam(a), a])).values()];
    const worst = list.some((a) => a.status === "blocked") ? "blocked"
      : list.some((a) => a.status === "working") ? "working" : null;
    const pcol = (a) => PROG[fam(a)] ?? t.accent;
    const name = (a) => fam(a).toUpperCase().slice(0, 7);
    const statusCol = (a) => t[a.status] ?? t.idle;
    const die = (a) => a == null
      ? div().w(32).h(14).rounded(2).border(1).border_color(edge).flex().items_center().justify_center()
          .child(div().font_family(MONO).text_size(5).text_color(edge).child("GPU"))
      : div().w(32).h(14).rounded(2).bg("#1a2438").border(1).border_color(statusCol(a))
          .flex().items_center().justify_center()
          .tooltip(`${a.program?.name ?? name(a)} · ${a.status}`)
          .child(div().font_family(MONO).text_size(5).text_color(pcol(a)).child(name(a)));
    const slots = [...kinds.slice(0, 4)];
    while (slots.length < 4) slots.push(null);
    const tip = kinds.length
      ? `GPU — ${kinds.length} model famil${kinds.length === 1 ? "y" : "ies"} in use\n`
        + kinds.map((a) => `${fam(a)} — ${list.filter((x) => fam(x) === fam(a)).length} agent(s)`).join("\n")
      : "GPU — no accelerators";
    // Founders-style card face (gpu.svg): bracket, gunmetal shroud, X frame
    // converging on the fan well. Live overlays sit on top: dies left of the
    // well, the axial fan inside it, edge fingers along the bottom.
    return v_flex().size_full().px(10).justify_center()
      .tooltip(tip)
      .child(div().h(46).w(248).relative().overflow_hidden()
        .child(image("mods/workspace-chrome-sc/gpu.svg").w(248).h(46).absolute().left(0).top(0))
        .child(div().absolute().left(14).right(14).bottom(1).h(3).flex().gap(1)
          .children(Array.from({ length: 40 }, (_, i) => div().w(3).h(3).bg(i === 4 || i === 5 ? "#1a1f28" : gold()))))
        .child(div().absolute().left(16).top(0).bottom(0).w(150).flex().items_center().gap(3)
          .children(slots.map(die)))
        .child(div().absolute().left(16).top(5).font_family(MONO).text_size(4.5).text_color(silk).child("SC-RTX"))
        .child(div().absolute().right(27).top(0).bottom(0).flex().items_center()
          .child(svg("mods/workspace-chrome-sc/gpu-fan.svg").size(30).flex_none()
            .text_color(worst === "blocked" ? t.blocked : worst === "working" ? t.working : "#3a4658")
            .when(worst, (el) => el.spin(worst === "blocked" ? 1400 : 800))
            .tooltip(worst ? `agents ${worst}` : "fan idle"))));
  }

  // M.2 2280 stick under the lists: gold edge fingers and a screw head
  // flank a paper label carrying the focused pane's working folder, with
  // real `df` capacity printed beside the model number. On the rail it
  // shrinks to a stick glyph.
  drive(t, collapsed) {
    const pcb = "#141c2a", paper = "#ece7d9", ink = "#3a4356", inkDim = "#9a9382";
    if (collapsed) return v_flex().size_full().items_center().justify_center()
      .tooltip("storage")
      .child(div().w(9).h(20).rounded(2).bg(pcb).border(1).border_color(t.dim));
    const f = focused();
    const cwd = f?.cwd ?? spaces().find((s) => s.active)?.folder ?? home();
    const disp = cwd.startsWith(home()) ? `~${cwd.slice(home().length)}` : cwd;
    const short = disp.length > 30 ? `~/…/${disp.split("/").filter(Boolean).pop()}` : disp;
    const d = this.disk;
    const cap = d ? `${d.avail}G FREE` : (this.diskErr ?? "…");
    return v_flex().size_full().px(10).justify_center()
      .tooltip(`${cwd}\n${d ? `${d.used}% used · ${d.avail}G free` : "capacity unknown"}`)
      .child(div().h(30).w_full().rounded(3).bg(pcb).relative().border(1).border_color("#2a3648").overflow_hidden()
        .child(div().absolute().left(2).bottom(3).flex().gap(1)
          .children([0, 1, 2, 3, 4, 5].map((i) => div().w(2).h(8).bg(i === 5 ? pcb : gold()))))
        .child(div().absolute().right(3).top(0).bottom(0).flex().items_center()
          .child(div().size(7).rounded(3.5).bg("#77828f").border(1).border_color(gold())))
        .child(div().absolute().left(16).right(13).top(3).bottom(3).rounded(1).bg(paper)
          .px(4).flex().flex_col().justify_center()
          .child(h_flex().w_full().justify_between().items_center()
            .child(div().font_family(MONO).text_size(5).text_color(inkDim).child("NVME-2280"))
            .child(div().font_family(MONO).text_size(5).text_color(inkDim).child(cap)))
          .child(div().font_family(MONO).text_size(8).text_color(ink).truncate().child(short))));
  }

  button(id, label, action) {
    const t = theme();
    return div().id(id).size(26).flex_none().flex().items_center().justify_center().rounded(6).text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground))
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(label);
  }
  // The wafer map stands in for the app mark: the wafer edge with its
  // orientation flat, the die grid inside it, and the part marking etched
  // beside it the way a real package is labelled.
  brand(t) {
    return h_flex().flex_1().gap(9).items_center()
      .tooltip(`SILICON CITY\nSC-77 \u00b7 lot ${hex("sc-lot", 3)} \u00b7 date code ${dateCode()}`)
      .child(div().text_color(gold()).flex().items_center()
        .child(svg("mods/workspace-chrome-sc/wafer.svg").size(21)))
      .child(v_flex().gap(1)
        .child(div().font_family(MONO).text_size(11).font_semibold()
          .text_color(t.foreground).child("SILICON CITY"))
        .child(div().font_family(MONO).text_size(7).text_color(t.dim)
          .child(`SC-77  ${dateCode()}`)));
  }

  // Chassis I/O port beside Add machine: a USB-A receptacle that carries a
  // plug when machines beyond this computer are attached. Blocked red when an
  // attached machine's layout is unavailable. The tooltip names them, so the
  // glyph never costs the fact.
  usbPort(t) {
    const remote = machines().filter(m => m.name != null);
    const down = remote.filter(m => m.layout === "unavailable");
    const n = remote.length;
    return h_flex().ml_auto().gap(4).items_center()
      .tooltip(n ? remote.map(m => `${m.name} · ${m.layout}`).join("\n") : "No machines attached")
      .text_color(n ? (down.length ? t.blocked : t.accent) : t.dim)
      .child(svg(`mods/workspace-chrome-sc/usb-${n ? "plugged" : "port"}.svg`).w(24).h(14))
      .when(n > 1, el => el.child(div().font_family(MONO).text_size(8).child(`×${n}`)));
  }

  render() {
    const t = theme();
    const collapsed = narrow();
    if (props()?.gpu) return this.gpu(t, collapsed);
    if (props()?.drive) return this.drive(t, collapsed);
    if (props()?.footer) {
      const row = (id, icon, label, dim, action) => h_flex().id(id).h(28).px(8).gap(9).items_center().rounded(8)
        .when(collapsed, el => el.relative().w(32).px(0).justify_center().tooltip(label))
        .text_color(dim ? t.dim : t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer()
        .on_click(action).child(svg(`mods/workspace-chrome-sc/${icon}.svg`).size(14))
        .when(!collapsed, el => el.child(label));
      const ready = div().size(6).rounded_full().bg(t.accent);
      // Silkscreen strip: the board's lot hex and revision, as printed near a
      // board's edge. Hidden on the rail, where there is no room for it.
      const silk = h_flex().h(11).px(2).items_center().justify_between()
        .child(div().font_family(MONO).text_size(6.5).text_color(t.dim).opacity(0.8)
          .child(hex("sc-lot", 5)))
        .child(div().font_family(MONO).text_size(6.5).text_color(gold()).opacity(0.75)
          .child("REV 2.4"));
      return v_flex().size_full().bg(t.chrome).border_t(1).border_color(t.border).px(8).pt(4).pb(8).text_size(13)
        .when(collapsed, el => el.px(0).items_center())
        .when(!collapsed, el => el.child(silk))
        .child(row("settings", "settings", "Settings", false, () => run("app.settings"))
          .when(Boolean(updates().app.ready), el => el.child(collapsed ? ready.absolute().top(5).right(6) : ready)))
        .child(row("machine", "plus", "Add machine", true, () => run("mod.open", { name: "machine-add" }))
          .when(!collapsed, el => el.child(this.usbPort(t))));
    }
    return h_flex().size_full().bg(t.chrome).pl(collapsed ? 6 : 14).pr(10).gap(4).items_center().text_size(13.5)
      .when(window()?.platform === "macos" && !window()?.fullscreen && !collapsed, el => el.pl(76))
      .when(!collapsed, el => el.child(this.brand(t)))
      .when(!collapsed, el => el.child(this.button("search", svg("mods/workspace-chrome-sc/search.svg").size(15), () => run("mod.open", { name: "picker" }))))
      // On the macOS rail the traffic lights fill the row; the agents list's » unfolds it.
      .when(!(collapsed && window()?.platform === "macos"), el => el.child(this.button("sidebar-toggle", svg("mods/workspace-chrome-sc/sidebar.svg").size(15), toggleSidebar)));
  }
}
