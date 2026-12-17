"""How far along a job is. Scripts report steps, not percentages, so the estimate is the job's own past
duration: the bar moves steadily towards it, slows near the end, and only a finished job reaches 100%."""
import json
import math
import os
from pathlib import Path

FILE = Path(os.environ.get("XDG_CONFIG_HOME", Path.home() / ".config")) / "quran-fives-console" / "durations.json"
LINEAR_TO, CEILING = 0.85, 0.98


def fraction(elapsed, expected):
    """0 → 0.85 at the usual duration, then ever slower towards 0.98. Never goes backwards."""
    t = elapsed / expected
    if t <= 1:
        return LINEAR_TO * t
    return LINEAR_TO + (CEILING - LINEAR_TO) * (1 - math.exp(1 - t))


def _load():
    try:
        data = json.loads(FILE.read_text())
        return data if isinstance(data, dict) else {}
    except (OSError, ValueError):
        return {}


def expected(key):
    """Seconds this job usually takes, or None before its first success."""
    value = _load().get(key)
    return value if isinstance(value, (int, float)) and value > 0 else None


def record(key, seconds):
    """Remember a successful run, averaged with the past so one slow day does not skew it."""
    data, old = _load(), expected(key)
    data[key] = round(max(seconds, 0.5) if old is None else (old + max(seconds, 0.5)) / 2, 1)
    try:
        FILE.parent.mkdir(parents=True, exist_ok=True)
        FILE.write_text(json.dumps(data, indent=1))
    except OSError:
        pass
