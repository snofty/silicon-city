import { View, div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import {
  props,
  checking,
  closeOverlay,
  spaces,
  agents,
  machines,
  updates,
} from "herdr";

const C = {
  pcb: "#070d16",
  trace: "#16303e",
  lit: "#22d3ee",
  amber: "#fbbf24",
  green: "#4ade80",
  red: "#f87171",
  silk: "#93a9c2",
  dim: "#46586e",
  gold: "#c9a227",
};
const MONO = "JetBrains Mono";
const STAGES = [800, 2200, 4600, 6400];

export default class ScPost extends View {
  init(_props, cx) {
    this.stage = 0;
    this.handle = cx.focus_handle();
    this.handle.focus();
    for (const [i, at] of STAGES.entries()) {
      cx.timer.after(at, (cx) => {
        this.stage = i + 1;
        cx.notify();
      });
    }
  }

  close() {
    closeOverlay(props().overlay);
  }

  rule(x, col) {
    return div().w(x).h(1).bg(col ?? C.trace);
  }

  screen(child) {
    return v_flex()
      .size_full()
      .relative()
      .bg(C.pcb)
      .justify_center()
      .items_center()
      .gap(0)
      .child(child)
      .on_mouse_down("left", () => this.close())
      .on_key_down((e, cx) => {
        if (e.key !== "enter" && e.key !== "escape") return;
        cx.stop_propagation();
        this.close();
      });
  }

  dot(col, delay) {
    return div()
      .w(6)
      .h(6)
      .rounded(3)
      .bg(col)
      .loop("opacity", { from: 1, to: 0.15, period: 700, delay });
  }

  staged(idx, el) {
    return div().absolute().inset_0().opacity(this.stage === idx ? 1 : 0).child(el);
  }

  typed(text) {
    const out = [""];
    for (const ch of text) out.push((out.at(-1) ?? "") + ch);
    return out;
  }

  render() {
    const nAgents = checking() ? 3 : agents().length;
    const nSpaces = checking() ? 2 : spaces().length;
    const version = checking() ? "x.y.z" : (updates().current ?? "x.y.z");
    const stage = checking() ? 4 : this.stage;

    const led = this.screen(
      v_flex().items_center().gap(10)
        .child(this.dot(C.amber, 0))
        .child(
          div()
            .text_size(9)
            .font_family(MONO)
            .text_color(C.dim)
            .child("SB PWR · S3")
        )
    );

    const ident = this.screen(
      v_flex().items_center().gap(12)
        .child(div().w(1).h(28).bg(C.amber).loop("opacity", { from: 0.25, to: 0.9, period: 900 }))
        .child(
          div()
            .text_size(22)
            .font_bold()
            .font_family(MONO)
            .text_color(C.amber)
            .child("SILICON CITY")
        )
        .child(
          v_flex().items_center().gap(6)
            .child(this.rule(56))
            .child(
              div()
                .text_size(8)
                .font_family(MONO)
                .text_color(C.silk)
                .child("SC-77 REV 2.4 · LGA AGENT")
            )
            .child(
              div()
                .text_size(8)
                .font_family(MONO)
                .text_color(C.dim)
                .child(`HERDR ${version}`)
            )
        )
    );

    const post = this.screen(
      v_flex().items_center().gap(14)
        .child(this.rule(120, C.lit))
        .child(
          div()
            .text_size(10)
            .font_family(MONO)
            .text_color(C.green)
            .frames(this.typed("SC-77 BIOS v2.4 · POWER-ON SELF TEST"), 45)
        )
        .child(this.rule(120, C.lit))
    );

    const lines = [
      ["MEM", "16384K OK", C.silk],
      ["PCIE", "x16 LINK UP", C.silk],
      ["NVME-2280", "DETECTED", C.silk],
      ["AGENTS", `${nAgents} SEATED`, C.lit],
      ["SPACES", `${nSpaces} RESTORED`, C.lit],
      ["BUSES", `${machines().length} ONLINE`, C.lit],
    ];

    const ready = this.screen(
      v_flex().items_center().gap(14)
        .child(
          div()
            .text_size(13)
            .font_bold()
            .font_family(MONO)
            .text_color(C.green)
            .child("SYSTEM READY")
            .loop("opacity", { from: 1, to: 0.6, period: 800 })
        )
        .child(
          v_flex().gap(4).items_center().children(
            lines.map(([k, v, col]) =>
              h_flex().gap(8).items_baseline()
                .child(div().w(84).text_size(8).font_family(MONO).text_color(C.dim).child(k))
                .child(div().text_size(8).font_family(MONO).text_color(C.green).child("✓"))
                .child(div().text_size(8).font_family(MONO).text_color(col).child(v))
            )
          )
        )
        .child(
          div()
            .text_size(9)
            .font_family(MONO)
            .text_color(C.amber)
            .child("▸ OPENING LAYOUT · SILICON CITY")
        )
        .child(
          div()
            .mt(10)
            .text_size(8)
            .font_family(MONO)
            .text_color(C.dim)
            .child("enter · esc · click — skip")
        )
    );

    return div()
      .size_full()
      .relative()
      .bg(C.pcb)
      .track_focus(this.handle)
      .child(this.staged(1, led))
      .child(this.staged(2, ident))
      .child(this.staged(3, post))
      .child(this.staged(4, ready));
  }
}
