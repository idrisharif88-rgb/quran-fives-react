"""Google Play's «What's new» text, built from docs/whats-new.md (one Arabic line per user-facing change).

The text covers everything since the last version that reached Play, not since the last session: a version
that was never uploaded hands its lines to the next one. It stops at the latest version bump, so a change
merged after the bump is not announced in a build that does not have it."""
import json
import os
import subprocess
from dataclasses import dataclass
from pathlib import Path

FILE = "docs/whats-new.md"
GRADLE = "android/app/build.gradle"
REF = "origin/main"
LIMIT = 500   # Play's limit per language
MARK = Path(os.environ.get("XDG_CONFIG_HOME", Path.home() / ".config")) / "quran-fives-console" / "whats-new.json"


@dataclass(frozen=True)
class Notes:
    lines: list     # to announce now
    later: int      # lines merged after the version bump: they wait for the next version
    missing: list   # merged pull requests that changed the app but added no line
    cut: str        # the commit this text covers; becomes the mark once uploaded


def _git(root, *args):
    out = subprocess.run(["git", *args], cwd=root, capture_output=True, text=True, timeout=15)
    return out.stdout.strip() if out.returncode == 0 else ""


def _lines(root, commit):
    text = _git(root, "show", f"{commit}:{FILE}") if commit else ""
    return [line[2:].strip() for line in text.splitlines() if line.startswith("- ")]


def _missing(root, start, cut):
    found = []
    for row in _git(root, "log", "--first-parent", "--merges", "--format=%H%x09%s%x09%b%x1e", f"{start}..{cut}").split("\x1e"):
        if not row.strip():
            continue
        sha, subject, body = row.strip().split("\t", 2)
        files = _git(root, "diff", "--name-only", f"{sha}^1", sha).splitlines()
        app = any(f.startswith("src/") and ".test." not in f for f in files)
        if app and FILE not in files:
            number = next((w for w in subject.split() if w.startswith("#")), sha[:7])
            found.append(f"{number} {body.strip().splitlines()[0] if body.strip() else subject}")
    return found


def collect(root, mark, ref=REF):
    head = _git(root, "rev-parse", ref)
    if not head:
        raise RuntimeError(f"{ref} was not found — run «Sync from GitHub» first.")
    bump = _git(root, "log", "-1", "-G", "versionCode [0-9]", "--format=%H", head, "--", GRADLE)
    # The file is younger than the 1.51 bump: until the next bump the text covers everything merged
    cut = bump if _lines(root, bump) else head
    done = set(_lines(root, mark))
    lines = [line for line in _lines(root, cut) if line not in done]
    known = set(_lines(root, cut)) | done
    later = sum(line not in known for line in _lines(root, head))
    start = mark or _git(root, "log", "--diff-filter=A", "--format=%H", head, "--", FILE).splitlines()[-1:]
    start = start if isinstance(start, str) else "".join(start)
    return Notes(lines, later, _missing(root, start, cut) if start else [], cut)


def play_text(lines):
    return "\n".join(f"• {line}" for line in lines)


def tagged(text):
    return f"<ar>\n{text.strip()}\n</ar>"


def load_mark():
    try:
        value = json.loads(MARK.read_text()).get("uploaded", "")
        return value if isinstance(value, str) else ""
    except (OSError, ValueError, AttributeError):
        return ""


def save_mark(commit):
    MARK.parent.mkdir(parents=True, exist_ok=True)
    MARK.write_text(json.dumps({"uploaded": commit}))
