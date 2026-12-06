// Workspace status as a panel readout: a 5x7 dot-matrix lamp showing how many
// agents want the user, a VFD glass window scrolling the machine, branch and
// agent census, and the command-palette hint etched beside it. The scrolling
// facts are also on the window's tooltip, so nothing is only readable by
// waiting for the scroll to come round.

import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { spaces, agents, theme, run, window, keys, settings } from "herdr";

const MONO = "JetBrains Mono";

// 5x7 dot-matrix glyphs, as a character ROM. Digits plus the few marks the
// lamp ever shows.
const ROM = {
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
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
};

// The glass takes the whole bar, so the window is sized for a wide one and
// clipped on a narrow one. The tape is tiled to fill it at any width, so the
// display never shows dead glass whatever the window is doing.
const VFD_W = 300;    // characters the glass can show at its widest
const VFD_MS = 180;   // ms per character step: a calm scroll, not a strobe

export default class WorkspaceStatus extends View {
  // The palette key as actually bound, not a hardcoded one; without a
  // binding the hint stays useful ("commands") instead of lying.
  hint(t) {
    const mac = window()?.platform === "macos";
    const mod = { cmd: mac ? "⌘" : "Ctrl+", ctrl: mac ? "⌃" : "Ctrl+", shift: mac ? "⇧" : "Shift+", alt: mac ? "⌥" : "Alt+", option: mac ? "⌥" : "Alt+" };
    const b = keys().find((k) => k.section === "global" && k.action === "app.palette");
    const parts = b && b.keys.endsWith("--") ? [...b.keys.slice(0, -2).split("-"), "-"] : b?.keys.split("-");
    const key = parts && parts.map((p) => mod[p.toLowerCase()] ?? p.toUpperCase()).join("");
    return key ? `${key}  commands` : "commands";
  }

  // One dot-matrix character: lit dots in `col`, unlit ones ghosted, so the
  // lamp reads as a real display rather than floating pixels.
  glyph(ch, col, off) {
    const rows = ROM[ch] ?? ROM["+"];
    return v_flex().gap(1).flex_none().children(
      rows.map((row) => h_flex().gap(1).children(
        [...row].map((b) => div().size(2).rounded(0.5).bg(b === "1" ? col : off))))
    );
  }

  // The lamp: how many agents are blocked. Zero is shown unlit rather than
  // hidden, so the panel keeps its shape and the dark digit still reads 0.
  lamp(t, needs, off) {
    const col = needs > 0 ? t.blocked : t.dim;
    const ch = needs > 9 ? "+" : String(needs);
    const dots = this.glyph(ch, col, off);
    return h_flex().h(24).px(4).flex_none().items_center().rounded(2)
      .bg(t.canvas).border(1).border_color(t.border)
      .tooltip(needs === 1 ? "1 agent needs you" : `${needs} agents need you`)
      .child(needs > 0 ? dots.loop("opacity", { from: 0.45, to: 1, period: 900 }) : dots);
  }

  // The glass window. `msg` scrolls through it one character at a time; the
  // frame list is just strings, so the scroll costs no elements.
  vfd(t, msg, tip) {
    // One message per pass, trailed by blank glass the width of the window, so
    // a wide bar shows the message travelling across rather than the same facts
    // tiled four times over.
    const pad = msg + " ".repeat(Math.max(24, VFD_W - msg.length));
    const tape = pad + pad.slice(0, VFD_W);
    const frames = Array.from({ length: pad.length }, (_, i) => tape.slice(i, i + VFD_W));
    return h_flex().h(24).flex_1().min_w(60).px(6).items_center().rounded(2)
      .bg(t.canvas).border(1).border_color(t.border).overflow_hidden()
      .tooltip(tip)
      .child(div().font_family(MONO).text_size(10).text_color(t.accent).whitespace_nowrap()
        .child(frames[0]).frames(frames, VFD_MS));
  }

  render() {
    const t = theme();
    const space = spaces().find((s) => s.active);
    const list = agents();
    const needs = list.filter((a) => a.status === "blocked").length;
    const working = list.filter((a) => a.status === "working").length;
    const where = space?.machine ?? "THIS COMPUTER";
    const off = settings().dark === false ? "#c3cedd" : "#16202e";

    const facts = [
      `HOST ${where.toUpperCase()}`,
      space?.branch ? `BRANCH ${space.branch.toUpperCase()}` : null,
      `${String(list.length).padStart(2, "0")} AGENTS`,
      `${String(working).padStart(2, "0")} WORKING`,
      needs > 0 ? `${String(needs).padStart(2, "0")} NEED YOU` : "ALL CLEAR",
    ].filter(Boolean);

    return h_flex().size_full().px(10).gap(8).items_center()
      .bg(t.chrome).border_t(1).border_color(t.border)
      .child(div().flex().items_center().text_color(t.dim)
        .child(svg(`mods/workspace-chrome-sc/${space?.machine ? "server" : "monitor"}.svg`).size(12)))
      .child(this.lamp(t, needs, off))
      .child(this.vfd(t, facts.join("   ·   "), facts.join("\n")))
      .child(div().id("palette").flex_none().font_family(MONO).text_size(9.5).text_color(t.dim)
        .cursor_pointer().on_click(() => run("app.palette")).child(this.hint(t)));
  }
}
