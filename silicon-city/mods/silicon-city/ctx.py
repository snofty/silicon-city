#!/usr/bin/env python3
"""Context-use collector for the agents-ctx Herdr mod.

stdin arg: JSON list of {"address","app","cwd"} for visible agents.
stdout: JSON map address -> {"tokens": int, "window": int, "pct": int}
Read-only; every adapter fails soft (missing files -> absent key).
"""
import glob
import json
import os
import sqlite3
import subprocess
import sys

HOME = os.path.expanduser("~")
TAIL = 65536  # bytes read from the end of each transcript


def git_branch(cwd):
    try:
        r = subprocess.run(["git", "-C", cwd, "branch", "--show-current"],
                           capture_output=True, text=True, timeout=3)
        return r.stdout.strip() or None
    except (OSError, subprocess.SubprocessError):
        return None


def tail_lines(path, n=TAIL):
    try:
        with open(path, "rb") as f:
            f.seek(0, 2)
            size = f.tell()
            f.seek(max(0, size - n))
            return f.read().decode("utf-8", "replace").splitlines()
    except OSError:
        return []


def first_json_line(path):
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as f:
            return json.loads(f.readline())
    except (OSError, json.JSONDecodeError):
        return {}


def claude(cwd):
    # Match the project dir by the cwd recorded inside the transcript, not by
    # the lossy folder-slug (dots and dashes both collapse to "-").
    best = None
    for f in glob.glob(os.path.join(HOME, ".claude", "projects", "*", "*.jsonl")):
        first = first_json_line(f)
        if first.get("cwd") != cwd:
            continue
        mt = os.path.getmtime(f)
        if best is None or mt > best[0]:
            best = (mt, f)
    if not best:
        return None
    for line in reversed(tail_lines(best[1])):
        try:
            u = (json.loads(line).get("message") or {}).get("usage")
        except json.JSONDecodeError:
            continue
        if u:
            t = u.get("input_tokens", 0) + u.get("cache_read_input_tokens", 0) \
                + u.get("cache_creation_input_tokens", 0)
            if t:
                return t, 1000000 if t > 200000 else 200000
    return None


def devin(cwd):
    db = os.path.join(HOME, ".local/share/devin/cli/sessions.db")
    if not os.path.exists(db):
        return None
    try:
        con = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
        row = con.execute(
            "SELECT id FROM sessions WHERE working_directory=? "
            "ORDER BY last_activity_at DESC LIMIT 1", (cwd,)).fetchone()
        if not row:
            return None
        rows = con.execute(
            "SELECT metadata FROM message_nodes WHERE session_id=? "
            "AND metadata IS NOT NULL ORDER BY row_id DESC LIMIT 60",
            (row[0],)).fetchall()
        con.close()
    except sqlite3.Error:
        return None
    for (meta,) in rows:
        try:
            m = json.loads(meta)
        except json.JSONDecodeError:
            continue
        n = m.get("num_tokens_preceding") if isinstance(m, dict) else None
        if n:
            # Devin's own status line reports a 256 KiB window (262144).
            return n, 262144
    return None


def copilot(cwd):
    base = os.path.join(HOME, ".copilot", "session-state")
    if not os.path.isdir(base):
        return None
    best = None
    for sid in os.listdir(base):
        wy = os.path.join(base, sid, "workspace.yaml")
        ev = os.path.join(base, sid, "events.jsonl")
        if not (os.path.exists(wy) and os.path.exists(ev)):
            continue
        try:
            if cwd not in open(wy, encoding="utf-8", errors="replace").read():
                continue
            mt = os.path.getmtime(ev)
            if best is None or mt > best[0]:
                best = (mt, ev)
        except OSError:
            continue
    if not best:
        return None
    usage = model = None
    for line in tail_lines(best[1], 262144):
        if "Tokens" not in line and "modelId" not in line:
            continue
        try:
            e = json.loads(line)
        except json.JSONDecodeError:
            continue
        blob = json.dumps(e)
        # last usage-bearing event wins
        for key in ("usage", "tokenDetails"):
            u = e.get("data", {}).get(key) or {}
            if u.get("cacheReadTokens") is not None or u.get("inputTokens") is not None:
                usage = u
        for m in e.get("data", {}).get("modelCacheState", []) or []:
            model = m.get("modelId", model)
        if "modelId" in blob and not model:
            model = e.get("data", {}).get("modelId")
    if not usage:
        return None
    t = usage.get("inputTokens", 0) + usage.get("cacheReadTokens", 0) \
        + usage.get("cacheWriteTokens", 0)
    w = 1000000 if (model and "sonnet" not in model) or t > 200000 else 200000
    return (t, w) if t else None


ADAPTERS = {"claude": claude, "devin": devin, "copilot": copilot}


def main():
    agents = json.loads(sys.argv[1])
    branches = {}
    out = {}
    for a in agents:
        app = (a.get("app") or "").lower()
        cwd = a.get("cwd")
        if not cwd:
            continue
        if cwd not in branches:
            branches[cwd] = git_branch(cwd)
        fn = next((f for k, f in ADAPTERS.items() if k in app), None)
        r = fn(cwd) if fn else None
        entry = {}
        if r:
            t, w = r
            entry.update(tokens=t, window=w,
                         pct=min(999, round(100 * t / w)))
        if branches[cwd]:
            entry["branch"] = branches[cwd]
        if entry:
            out[a["address"]] = entry
    print(json.dumps(out))


main()
