"""Turns the text of `deploy.sh health` into status rows: {key: (level, text)}, level ok|warn|bad."""
import re


def _value(line):
    parts = re.split(r"\s{2,}", line.strip(), maxsplit=1)
    return parts[1] if len(parts) > 1 else ""


def parse_health(lines):
    s = {}
    for line in lines:
        t = line.strip()
        if "API healthy" in t:
            s["server"] = ("ok", "Healthy")
        elif "API not responding" in t:
            s["server"] = ("bad", "Not responding")
        elif "SSH to" in t and "failed" in t:
            s.setdefault("server", ("warn", "No SSH access"))
        elif "matches local build" in t:
            s["website"] = ("ok", "Matches local build")
        elif "differs from local build" in t:
            s["website"] = ("warn", "Differs from local build")
        elif t.startswith("App version"):
            s["version"] = ("ok", _value(t))
        elif t.startswith("Branch"):
            s["branch"] = ("ok", _value(t))
        elif "Working tree clean" in t:
            s["repo"] = ("ok", "Clean")
        elif "uncommitted change" in t:
            n = re.search(r"\d+", t)
            s["repo"] = ("warn", f"{n.group() if n else 'Some'} uncommitted")
    return s
