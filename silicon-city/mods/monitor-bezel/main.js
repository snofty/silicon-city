import { View, div } from "gpui-kit";
import { h_flex } from "gpui-base";
import { theme, props, settings, focused, agents, spaces } from "herdr";

const MONO = "JetBrains Mono";
const dark = () => settings().dark !== false;

// Bezel plastic — deliberately mod-local, not a theme key: the SC themes use
// `raised` for panels, and the housing must not read as another UI panel.
const P = () => dark()
  ? { face: "#1f252e", edge: "#3c4652", shadow: "#070a0f", screw: "#47515f", silk: "#5f6c7e" }
  : { face: "#ccd3dc", edge: "#f2f6fa", shadow: "#96a0ad", screw: "#9aa5b2", silk: "#7c8896" };

const screw = (p) => div().size(4).rounded_full().bg(p.screw).opacity(0.8);

export default class MonitorBezel extends View {
  // The shown tab's worst agent status drives the power LED, wired like a
  // front-panel lamp: blocked > done > working > idle > no signal.
  powerLed(t, p) {
    const tab = focused()?.tab;
    const list = agents().filter(a => a.tab === tab);
    const worst = list.some(a => a.status === "blocked") ? "blocked"
      : list.some(a => a.status === "done") ? "done"
      : list.some(a => a.status === "working") ? "working"
      : list.length ? "idle" : null;
    const color = { blocked: t.blocked, working: t.working, done: t.done, idle: t.idle }[worst] ?? p.silk;
    const tip = list.length
      ? `PWR — ${worst}\n` + list.map(a => `${a.program.name} · ${a.status}`).join("\n")
      : "PWR — no signal";
    const led = div().size(6).rounded_full().bg(color)
      .when(!worst, el => el.opacity(0.45))
      .when(worst === "blocked", el => el.loop("opacity", { from: 1, to: 0.2, period: 1400 }))
      .when(worst === "working", el => el.loop("opacity", { from: 1, to: 0.5, period: 1800 }));
    return h_flex().gap(5).items_center()
      .tooltip(tip)
      .child(led)
      .child(div().font_family(MONO).text_size(6).text_color(t.muted).child("PWR"));
  }

  tabName() {
    return spaces().find(s => s.active)?.tabs.find(tb => tb.active)?.name;
  }

  // Bottom bezel: the monitor's chin — brand silk, OSD source label, power LED.
  chin(t, p) {
    return div().size_full().relative().bg(p.face)
      .child(div().absolute().top(0).left(0).right(0).h(1).bg(p.shadow))
      .child(div().absolute().bottom(0).left(0).right(0).h(1).bg(p.edge).opacity(0.5))
      .child(screw(p).absolute().left(6).bottom(4))
      .child(screw(p).absolute().right(6).bottom(4))
      .child(h_flex().size_full().items_center().justify_center()
        .child(div().font_family(MONO).text_size(7).font_semibold().text_color(t.muted)
          .child("SILICON CITY")))
      .child(div().absolute().left(10).top(0).bottom(0).flex().items_center()
        .child(div().font_family(MONO).text_size(6).text_color(t.muted)
          .child(`DP-1 · ${this.tabName() ?? "—"}`)))
      .child(div().absolute().left(0).top(0).bottom(0).w_full().flex().items_center().justify_end()
        .child(this.powerLed(t, p).mr(10)));
  }

  // Side/top strips: plastic face, inner shadow toward the screen, a faint
  // highlight on the outer rim, screw heads on the top strip's corners.
  strip(p, vertical, screenRight) {
    const [inner, outer] = vertical
      ? screenRight
        ? [div().absolute().right(0).top(0).bottom(0).w(1).bg(p.shadow),
           div().absolute().left(0).top(0).bottom(0).w(1).bg(p.edge).opacity(0.5)]
        : [div().absolute().left(0).top(0).bottom(0).w(1).bg(p.shadow),
           div().absolute().right(0).top(0).bottom(0).w(1).bg(p.edge).opacity(0.5)]
      : [div().absolute().left(0).right(0).bottom(0).h(1).bg(p.shadow),
         div().absolute().left(0).right(0).top(0).h(1).bg(p.edge).opacity(0.5)];
    const el = div().size_full().relative().bg(p.face).child(inner).child(outer);
    if (!vertical) el
      .child(screw(p).absolute().left(6).top(2.5))
      .child(screw(p).absolute().right(6).top(2.5));
    return el;
  }

  render() {
    const t = theme();
    const p = P();
    switch (props()?.edge) {
      case "bottom": return this.chin(t, p);
      case "left": return this.strip(p, true, true);
      case "right": return this.strip(p, true, false);
      default: return this.strip(p, false);
    }
  }
}
