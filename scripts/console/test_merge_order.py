"""python3 scripts/console/test_merge_order.py — the rule, and deploy.sh with a fake gh (nothing reaches GitHub).
DEPLOY_SH=<path> tests another app's script."""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

from merge_order import HOLD, LOCKED, READY, plan

SCRIPT = Path(os.environ.get("DEPLOY_SH", Path(__file__).resolve().parents[1] / "deploy.sh"))
FAKE_GH = """#!/bin/sh
case "$2" in
  list) [ -n "$FAIL" ] && exit 1; printf '%b' "$OPEN" ;;
  view) case "$*" in *title*) echo Title ;; *) echo MERGED ;; esac ;;
  merge) echo "$3" >> "$MERGED_LOG" ;;
esac
"""


class Rule(unittest.TestCase):
    def states(self, *prs):
        return [(pr["number"], state) for pr, state in plan([{"number": n, "isDraft": d} for n, d in prs])]

    def test_oldest_first(self):
        self.assertEqual(self.states((106, False), (105, False)), [(105, READY), (106, LOCKED)])

    def test_draft_does_not_block(self):
        self.assertEqual(self.states((107, False), (106, False), (105, True)),
                         [(105, HOLD), (106, READY), (107, LOCKED)])

    def test_nothing_ready(self):
        self.assertEqual(self.states((105, True)), [(105, HOLD)])
        self.assertEqual(self.states(), [])


class DeployScript(unittest.TestCase):
    def merge(self, number, opened, fail=""):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            (tmp / "scripts").mkdir()
            (tmp / "scripts" / "deploy.sh").write_text(SCRIPT.read_text())
            (tmp / ".deploy.env").write_text("SERVER=nobody@invalid\n")
            (tmp / "bin").mkdir()
            (tmp / "bin" / "gh").write_text(FAKE_GH)
            (tmp / "bin" / "gh").chmod(0o755)
            subprocess.run(["git", "init", "-q", str(tmp)], check=True)
            log = tmp / "merged"
            env = {**os.environ, "PATH": f"{tmp / 'bin'}:{os.environ['PATH']}", "OPEN": opened, "FAIL": fail,
                   "MERGED_LOG": str(log)}
            run = subprocess.run(["bash", str(tmp / "scripts" / "deploy.sh"), "merge", str(number)],
                                 env=env, capture_output=True, text=True, timeout=20)
            return log.read_text().split() if log.exists() else [], run.stdout + run.stderr

    def test_newer_is_refused(self):
        merged, out = self.merge(106, "106 false\\n105 false\\n")
        self.assertEqual(merged, [])
        self.assertIn("#105 is still open", out)

    def test_oldest_is_merged(self):
        self.assertEqual(self.merge(105, "106 false\\n105 false\\n")[0], ["105"])

    def test_numbers_not_text(self):
        self.assertEqual(self.merge(100, "100 false\\n99 false\\n")[0], [])

    def test_hold(self):
        self.assertEqual(self.merge(106, "106 false\\n105 true\\n")[0], ["106"])
        merged, out = self.merge(105, "105 true\\n")
        self.assertEqual(merged, [])
        self.assertIn("on hold", out)

    def test_github_unreachable(self):
        self.assertEqual(self.merge(105, "", fail="1")[0], [])


if __name__ == "__main__":
    unittest.main()
