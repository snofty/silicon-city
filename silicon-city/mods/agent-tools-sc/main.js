// What each agent is doing right now: recent tool calls read from its screen.

import { View, div, image, svg } from "gpui-kit";
import { v_flex, h_flex } from "gpui-base";
import { agents, terminals, run, theme, hc, checking, window, layout, shared, setShared } from "herdr";

const MONO = "JetBrains Mono";
const POLL_MS = 3500;
const KEEP = 8; // tool lines kept per agent
const SHOWN = 3; // tool lines drawn per agent
const HISTORY = 60; // screen lines + scrollback asked of hc read

// A tool/action line starts with one of these marks (Devin: ✓ ✗ ⏺, Claude: ⏺).
const MARK = /^\s{0,4}(✓|✔|✗|✘|⏺|●|◆)\s+(\S.*)$/;
const STATE = { "✓": "ok", "✔": "ok", "✗": "fail", "✘": "fail", "⏺": "run", "●": "run", "◆": "run" };
const GLYPH = { "✓": "✓", "✔": "✓", "✗": "✗", "✘": "✗", "⏺": "⏺", "●": "●", "◆": "◆" };
// Codex-style bullets count only when they start with a verb ("• Ran ls");
// plain bullets ("• file.txt") are prose, not tools.
const BULLET = /^\s{0,4}•\s+((?:Ran|Run|Explored|Read|Edit|Edited|Searched|Listed|Updated|Wrote|Write|Added|Deleted|Moved|Applied|Checked|Created|Found|Fixed|Built|Tested|Thinking|Working|Summarized)\b.*)$/;
// Devin's status footer: "⠐⠒ Running tools · 8m 21s (esc twice to interrupt)".
const RUNNING = /Running tools · ([^·(]+?)\s*\(/;
// Claude Code's status footer: "✻ Churning… (2m 10s · ↑ 1.2k tokens)".
const CLAUDE_RUNNING = /[✻✢✳✶✷·*]\s*\S+…\s*\(([^)]+)\)/;

function kindOf(text) {
  const s = text.trim();
  if (/mcp[_:/-]|__mcp|\(mcp\)/i.test(s) || /^mcp /i.test(s)) return "mcp";
  const head = s.match(/^[A-Za-z_]+/)?.[0] ?? "";
  if (/^(Read|Reading|View|Open|Cat)$/i.test(head)) return "read";
  if (/^(Write|Wrote|Edit|Edited|Update|Updated|Added|Create|Created|Applied|Append|Notebook)/i.test(head)) return "write";
  if (/^(Searched|Search|Grep|Glob|Find|Found|Listed|List|Explored|WebSearch|WebFetch|Fetch)/i.test(head)) return "search";
  if (/^(Asked|Ask|Question|Answer)/i.test(head)) return "ask";
  if (/^(Killed|Kill|Stop|Stopped)/i.test(head)) return "kill";
  if (/^(Task|Agent|Spawn|Delegate|Todo)/i.test(head)) return "task";
  return "exec";
}

function parseTools(text) {
  const tools = [];
  let running = null;
  for (const line of (text ?? "").split("\n")) {
    const m = MARK.exec(line);
    if (m) {
      tools.push({ mark: GLYPH[m[1]], state: STATE[m[1]], kind: kindOf(m[2]), text: m[2].replace(/\s+/g, " ").trim() });
      continue;
    }
    const b = BULLET.exec(line);
    if (b) {
      tools.push({ mark: "•", state: "ok", kind: kindOf(b[1]), text: b[1].replace(/\s+/g, " ").trim() });
      continue;
    }
    const r = RUNNING.exec(line) ?? CLAUDE_RUNNING.exec(line);
    if (r) running = r[1].trim();
  }
  // Only the newest few matter; earlier screens re-report the same lines anyway.
  return { tools: tools.slice(-KEEP), running };
}

// The agent's icon from the app's program table: a one-color glyph or a picture.
function icon(p, size, color) {
  if (!p?.icon) return null;
  return p.tint ? svg(p.icon).size(size).flex_none().text_color(color) : image(p.icon).w(size).h(size).flex_none();
}

// Drops a status glyph an agent puts before its title ("✦  Working").
const clean = (s) => (s ?? "").replace(/^(?:\[ [!.] \] |[✋⏳]\uFE0F?(?=\s)|(?!(?:\p{Emoji}\uFE0F|[#*]\u20E3))[^\p{L}\p{N}\p{Ps}\p{Pi}\p{Emoji_Presentation}])+/u, "").trim();
const KIND_ICON = { exec: "terminal.svg", mcp: "server.svg", read: "file-text.svg", write: "square-pen.svg", search: "search.svg", task: "layers.svg", kill: "x.svg" };
const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

// The sidebar's rail goes by its width, not a flag — same rule as
// workspace-chrome-sc; mods can't share the helper.
function find(node, id) {
  if (node?.id === id) return node;
  for (const child of node?.children ?? []) {
    const found = find(child, id);
    if (found) return found;
  }
  return null;
}
const narrow = () => (find(layout(), "sidebar")?.size?.px ?? Infinity) < 160;
const expandSidebar = () => {
  setShared("sidebar.collapsed", false);
  run("layout.resize", { id: "sidebar", px: shared("sidebar.width") ?? 268 });
};

export default class AgentTools extends View {
  init(_props, cx) {
    this.feed = {}; // address -> { tools: [{mark, state, kind, text}], running }
    this.counts = {}; // address -> { calls, fail } — cumulative over the session
    this.folded = new Set();
    cx.timer.every(POLL_MS, (cx) => this.poll(cx));
    this.poll(cx);
  }

  poll(cx) {
    if (checking()) return;
    if (window() && window().visible === false) return;
    cx.spawn(async (cx) => {
      const listed = new Set(agents().map((a) => a.address));
      const want = [...listed];
      // Pane-less sub-agents aren't in agents(): read them under their parent.
      for (const t of terminals())
        if (t.parent && t.state === "live" && t.status && !listed.has(t.address)) want.push(t.address);
      const results = await Promise.all(
        want.map(async (addr) => {
          try {
            const r = await hc(["read", addr, "--lines", String(HISTORY)]);
            return [addr, r.code === 0 ? parseTools(r.stdout) : null];
          } catch {
            return [addr, null];
          }
        }),
      );
      const feed = {};
      for (const [addr, p] of results) {
        if (!p) continue;
        feed[addr] = p;
        // Count each tool line once: prev's last line anchors where the kept
        // tail resumes (marks flip state in place, so match on text).
        const prev = this.feed[addr]?.tools ?? [];
        const nt = p.tools;
        let start = 0;
        const last = prev[prev.length - 1];
        if (last) {
          let j = -1;
          for (let i = nt.length - 1; i >= 0; i--) if (nt[i].text === last.text) { j = i; break; }
          start = j + 1; // no anchor -> the whole tail is new
        }
        const c = this.counts[addr] ??= { calls: 0, fail: 0 };
        const was = new Map(prev.map((tl) => [tl.text, tl.state]));
        for (const tl of nt.slice(0, start))
          if (tl.state === "fail" && was.get(tl.text) && was.get(tl.text) !== "fail") c.fail++;
        for (const tl of nt.slice(start)) {
          c.calls++;
          if (tl.state === "fail") c.fail++;
        }
      }
      const wantSet = new Set(want);
      for (const addr of Object.keys(this.counts)) if (!wantSet.has(addr)) delete this.counts[addr];
      this.feed = feed;
      cx.notify();
    });
  }

  // Live sub-agents of `addr`, depth first.
  tree(all, addr) {
    const kids = all.filter((k) => k.parent === addr && k.state === "live" && k.status);
    return kids.flatMap((k) => [k, ...this.tree(all, k.address)]);
  }

  statusDot(t, status) {
    if (status === "working") return svg("mods/workspace-chrome/spinner.svg").size(11).flex_none().text_color(t.working).spin(900);
    if (status === "blocked") return div().size(13).flex_none().rounded(4).bg(t.blocked + "26").text_size(9.5).font_bold().text_color(t.blocked).flex().items_center().justify_center().child("!");
    if (status === "idle") return div().size(7).mx(3).flex_none().rounded(4).border(1.5).border_color(t.idle ?? t.dim);
    return div().size(7).mx(3).flex_none().rounded(4).bg(t.done ?? t.dim);
  }

  toolLine(t, tool, current) {
    const color = tool.state === "fail" ? t.blocked : current ? t.accent : t.muted;
    const kindIcon = KIND_ICON[tool.kind];
    return h_flex()
      .gap(5)
      .h(16)
      .flex_none()
      .items_center()
      .child(
        current
          ? div().w(12).flex_none().text_size(10).text_color(color).frames(SPIN, 90)
          : div().w(12).flex_none().text_size(10).text_color(color).child(tool.mark),
      )
      .when(Boolean(kindIcon), (el) => el.child(svg(`mods/workspace-chrome/${kindIcon}`).size(10).flex_none().text_color(t.dim)))
      .when(tool.kind === "ask", (el) => el.child(div().w(10).flex_none().text_size(10).text_color(t.dim).child("?")))
      .child(div().flex_1().min_w(0).truncate().text_size(10.5).font_family(MONO).text_color(color).child(tool.text));
  }

  agentRow(t, a, feed, subs) {
    const list = feed?.tools ?? [];
    const shown = list.slice(-SHOWN);
    const open = !this.folded.has(a.address);
    const name = a.pane_name || clean(a.title) || a.program?.name || a.address;
    const c = this.counts[a.address];
    return v_flex()
      .id(`at-${a.address}`)
      .px(8)
      .py(5)
      .flex_none()
      .rounded(4)
      .bg(t.surface)
      .border(1)
      .border_color(a.focused ? t.accent : t.border)
      .gap(3)
      .hover((s) => s.bg(t.hover))
      .cursor_pointer()
      .on_click(() => run("pane.focus", { pane: a.pane }))
      .child(
        h_flex()
          .gap(7)
          .items_center()
          .when(Boolean(a.program?.icon), (el) => el.child(icon(a.program, 14, t.foreground)))
          .child(div().flex_1().min_w(0).truncate().text_size(11).font_family(MONO).text_color(t.foreground).child(name))
          .child(div().flex_none().text_size(9).font_family(MONO).text_color(t.dim).truncate().child(`${a.space_name} · ${a.tab_name}`))
          .when(c?.calls > 0, (el) => el.child(
            h_flex().flex_none().gap(4).items_center()
              .tooltip(`${c.calls} tool call${c.calls === 1 ? "" : "s"} seen${c.fail ? `, ${c.fail} failed` : ""}`)
              .child(div().text_size(9).font_family(MONO).text_color(t.dim).child(`×${c.calls}`))
              .when(c.fail > 0, (el2) => el2.child(div().text_size(9).font_family(MONO).text_color(t.blocked).child(`${c.fail}✗`))),
          ))
          .when(Boolean(feed?.running) && a.status === "working", (el) => el.child(div().flex_none().text_size(9).font_family(MONO).text_color(t.working).child(feed.running)))
          .when(subs.length > 0, (el) =>
            el.child(
              div()
                .id(`at-fold-${a.address}`)
                .flex_none()
                .px(2)
                .text_size(10)
                .text_color(t.dim)
                .hover((s) => s.text_color(t.foreground))
                .on_click((_e, cx) => {
                  cx.stop_propagation();
                  open ? this.folded.add(a.address) : this.folded.delete(a.address);
                  cx.notify();
                })
                .child(svg(`mods/workspace-chrome/chevron-${open ? "down" : "right"}.svg`).size(10)),
            ),
          )
          .child(this.statusDot(t, a.status)),
      )
      .when(shown.length === 0, (el) =>
        el.child(div().pl(17).text_size(10).font_family(MONO).text_color(t.dim).child(a.status === "working" ? "…" : "— no signal on tool bus")),
      )
      .children(shown.map((tool, i) => this.toolLine(t, tool, i === shown.length - 1 && a.status === "working")))
      .children(open ? subs.map((s) => this.subRow(t, s)) : []);
  }

  subRow(t, k) {
    const feed = this.feed[k.address];
    const list = feed?.tools ?? [];
    const shown = list.slice(-2);
    const status = typeof k.status === "string" ? k.status : "idle";
    return v_flex()
      .id(`at-sub-${k.address}`)
      .pl(21)
      .pr(8)
      .py(3)
      .flex_none()
      .rounded(8)
      .gap(2)
      .hover((s) => s.bg(t.hover))
      .cursor_pointer()
      .on_click(() => run("terminal.peek", { terminal: k.address }))
      .child(
        h_flex()
          .gap(6)
          .items_center()
          .child(div().w(9).h(12).flex_none().border_l(1.5).border_b(1.5).border_color(t.input).rounded_bl(5))
          .child(div().flex_1().min_w(0).truncate().text_size(10).font_family(MONO).text_color(t.muted).child(k.name || k.template || k.program?.name || k.address))
          .child(this.statusDot(t, status)),
      )
      .children(shown.map((tool, i) => this.toolLine(t, tool, i === shown.length - 1 && status === "working")));
  }

  render(cx) {
    const t = theme();
    const collapsed = narrow();
    const list = agents();
    const all = terminals();
    const working = list.filter((a) => a.status === "working").length;
    const blocked = list.filter((a) => a.status === "blocked").length;

    const rows = list.map((a) => this.agentRow(t, a, this.feed[a.address], this.tree(all, a.address)));

    return v_flex()
      .size_full()
      .min_h(0)
      .bg(t.chrome)
      .border_t(1)
      .border_color(t.border)
      .text_size(13)
      .child(
        collapsed
          // On the rail the header is the unfold affordance, as the shipped
          // agents list's » was: one chevron that brings the sidebar back.
          ? h_flex().px(0).h(41).pt(14).pb(5).flex_none().items_center().justify_center()
              .child(div().id("sidebar-expand").size(26).flex_none().flex().items_center().justify_center().rounded(6)
                .text_color(t.accent).cursor_pointer().hover(s => s.bg(t.hover).text_color(t.foreground))
                .tooltip("Show sidebar")
                .on_click(expandSidebar)
                .child(svg("mods/workspace-chrome/chevron-right.svg").size(14)))
          : h_flex()
              .px(16)
              .h(41)
              .pt(14)
              .pb(5)
              .flex_none()
              .items_center()
              .justify_between()
              .child(div().text_size(10).font_family(MONO).text_color(t.dim).child("▙ AGENT TOOLS · TOOL BUS"))
              .child(div().text_size(10).font_family(MONO).text_color(t.dim).child(working ? `${working} running${blocked ? ` · ${blocked} blocked` : ""}` : blocked ? `${blocked} blocked` : "")),
      )
      .when(list.length === 0, (el) =>
        el.child(div().px(12).text_size(11).font_family(MONO).text_color(t.dim).child("NO SIGNAL — tool calls appear here as agents report status.")),
      )
      .child(v_flex().id("at-list").flex_1().min_h(0).px(8).overflow_y_scrollbar().mode("always").children(rows));
  }
}
