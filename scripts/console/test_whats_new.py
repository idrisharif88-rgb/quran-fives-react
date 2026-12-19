"""python3 scripts/console/test_whats_new.py — runs on a throwaway repository."""
import subprocess
import tempfile
import unittest
from pathlib import Path

from whats_new import FILE, GRADLE, collect, play_text, tagged


class WhatsNew(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.git("init", "-q", "-b", "main")
        self.n = 0
        self.put(GRADLE, "versionCode 51")
        self.commit("start")

    def git(self, *args):
        cmd = ["git", "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", *args]
        return subprocess.run(cmd, cwd=self.root, check=True, capture_output=True, text=True).stdout.strip()

    def put(self, path, text):
        f = self.root / path
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(text)

    def commit(self, message):
        self.git("add", "-A")
        self.git("commit", "-q", "-m", message)

    def pr(self, title, files):
        self.n += 1
        self.git("checkout", "-q", "-b", f"b{self.n}")
        for path, text in files.items():
            self.put(path, text)
        self.commit(title)
        self.git("checkout", "-q", "main")
        self.git("merge", "-q", "--no-ff", f"b{self.n}", "-m", f"Merge pull request #{self.n} from x/b{self.n}", "-m", title)

    def notes(self, mark=""):
        return collect(self.root, mark, "main")

    def test_release_cycle(self):
        self.pr("first", {FILE: "- one\n", "src/a.js": "1"})
        self.assertEqual(self.notes().lines, ["one"])            # the file is younger than the bump
        self.pr("bump", {GRADLE: "versionCode 52"})
        self.pr("second", {FILE: "- one\n- two\n", "src/a.js": "2"})
        now = self.notes()
        self.assertEqual((now.lines, now.later, now.missing), (["one"], 1, []))
        # 52 uploaded: nothing left until the next bump, then only the new line
        self.assertEqual((self.notes(now.cut).lines, self.notes(now.cut).later), ([], 1))
        self.pr("bump", {GRADLE: "versionCode 53"})
        self.assertEqual(self.notes(now.cut).lines, ["two"])
        # 52 never uploaded: 53 announces both
        self.assertEqual(self.notes().lines, ["one", "two"])

    def test_warns_about_app_changes_without_a_line(self):
        self.pr("first", {FILE: "- one\n"})
        self.pr("forgot", {"src/a.js": "1"})
        self.pr("tests only", {"src/a.test.js": "1"})
        self.pr("server only", {"server/a.js": "1"})
        self.pr("owner only", {"src/b.js": "1", FILE: "- one\n<!-- #5: owner -->\n"})
        self.assertEqual(self.notes().missing, ["#2 forgot"])

    def test_text(self):
        self.assertEqual(tagged(play_text(["أ", "ب"])), "<ar>\n• أ\n• ب\n</ar>")


if __name__ == "__main__":
    unittest.main()
