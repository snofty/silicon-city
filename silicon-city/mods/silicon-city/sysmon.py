#!/usr/bin/env python3
"""System monitor feed for the silicon-city Herdr mod.

stdout: {"cpu": <busy pct, 1dp>, "mem": <pressure pct int>,
         "mem_used": "35G", "mem_free": "74M", "load": "7.85 8.78 7.08"}

macOS: `top -l 1 -n 0` header (cpu, physmem, load) plus `memory_pressure`
for the memory figure — allocation is ~always full on macOS, so pressure
is the number a meter should show. Linux: /proc/stat, /proc/meminfo,
/proc/loadavg. Read-only; fails soft with {}.
"""
import json
import os
import platform
import re
import subprocess
import time


def run(cmd, timeout=8):
    try:
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
        return r.stdout if r.returncode == 0 else ""
    except (OSError, subprocess.SubprocessError):
        return ""


def darwin():
    out = {}
    head = run(["top", "-l", "1", "-n", "0"])
    m = re.search(r"CPU usage: ([\d.]+)% user, ([\d.]+)% sys", head)
    if m:
        out["cpu"] = round(float(m.group(1)) + float(m.group(2)), 1)
    m = re.search(r"PhysMem: (\S+) used.*?, (\S+) unused", head)
    if m:
        out["mem_used"], out["mem_free"] = m.group(1), m.group(2)
    m = re.search(r"Load Avg: ([\d.]+), ([\d.]+), ([\d.]+)", head)
    if m:
        out["load"] = " ".join(m.groups())
    m = re.search(r"free percentage: (\d+)%",
                  run(["memory_pressure"], timeout=5))
    if m:
        out["mem"] = 100 - int(m.group(1))
    return out


def linux():
    out = {}
    try:
        def sample():
            p = [int(x) for x in
                 open("/proc/stat").readline().split()[1:]]
            return sum(p), p[3]  # total, idle
        t1, i1 = sample()
        time.sleep(0.4)
        t2, i2 = sample()
        if t2 > t1:
            out["cpu"] = round(100 * (1 - (i2 - i1) / (t2 - t1)), 1)
        kv = dict(l.split()[:2] for l in open("/proc/meminfo"))
        tot, avail = int(kv["MemTotal"]), int(kv["MemAvailable"])
        out["mem"] = round(100 * (1 - avail / tot))
        out["mem_used"] = f"{(tot - avail) / 1048576:.1f}G"
        out["mem_free"] = f"{avail / 1048576:.1f}G"
        out["load"] = open("/proc/loadavg").read().split(None, 3)[:3]
        out["load"] = " ".join(out["load"])
    except (OSError, KeyError, ValueError):
        pass
    return out


def main():
    try:
        out = darwin() if platform.system() == "Darwin" else linux()
    except Exception:
        out = {}
    print(json.dumps(out))


main()
