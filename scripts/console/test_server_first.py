"""python3 scripts/console/test_server_first.py — deploy.sh with fake ssh, scp, curl and npm (no server is touched)."""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "deploy.sh"
FAKES = {
    # The remote command is the last argument: run the ones about the record, swallow the rest
    "ssh": '#!/bin/bash\n[ -n "$SSH_FAIL" ] && exit 255\ncmd="${@: -1}"\ncase "$cmd" in *.deployed-commit*) sh -c "$cmd" ;; esac\n',
    "scp": "#!/bin/sh\nexit 0\n",
    "curl": '#!/bin/sh\n[ -n "$DOWN" ] || echo \'{"ok":true} assets/index-a.js\'\n',
    "npm": '#!/bin/sh\ntouch "$BUILT"\necho "built in 1s"\n',
}


class ServerFirst(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        base = Path(self.tmp.name)
        self.repo, self.live, bin_dir = base / "repo", base / "live", base / "bin"
        for d in (self.repo / "scripts", self.repo / "server" / "test", self.repo / "dist", self.live, bin_dir):
            d.mkdir(parents=True)
        (self.repo / "scripts" / "deploy.sh").write_text(SCRIPT.read_text())
        (self.repo / ".deploy.env").write_text(f"SERVER=nobody@invalid\nSERVER_DIR={self.live}\n")
        (self.repo / "dist" / "index.html").write_text("assets/index-a.js")
        (self.repo / "dist" / "workbox-a.js").write_text("")
        for name, body in FAKES.items():
            (bin_dir / name).write_text(body)
            (bin_dir / name).chmod(0o755)
        self.built = base / "built"
        self.env = {**os.environ, "PATH": f"{bin_dir}:{os.environ['PATH']}", "BUILT": str(self.built)}
        self.git("init", "-q", "-b", "main")
        self.commit("server/app.js")
        self.git("remote", "add", "origin", str(self.repo))

    def git(self, *args):
        subprocess.run(["git", "-c", "user.name=t", "-c", "user.email=t@invalid", *args],
                       cwd=self.repo, check=True, capture_output=True)

    def commit(self, path):
        with (self.repo / path).open("a") as f:
            f.write("x\n")
        self.git("add", path)
        self.git("commit", "-qm", path)

    def deploy(self, what, **env):
        run = subprocess.run(["bash", "scripts/deploy.sh", what], cwd=self.repo, env={**self.env, **env},
                             capture_output=True, text=True, timeout=30)
        return run.returncode, run.stdout + run.stderr

    def test_locked_until_the_server_is_deployed(self):
        code, out = self.deploy("web")
        self.assertEqual(code, 4, out)
        self.assertFalse(self.built.exists(), "nothing is built or uploaded")
        self.assertEqual(self.deploy("server")[0], 0)
        code, out = self.deploy("web")
        self.assertEqual(code, 0, out)

    def test_new_server_commit_locks_again(self):
        self.deploy("server")
        self.commit("server/app.js")
        code, out = self.deploy("web")
        self.assertEqual(code, 4)
        self.assertIn("server/app.js", out)

    def test_app_and_test_commits_do_not_lock(self):
        self.deploy("server")
        self.commit("App.jsx")
        self.commit("server/test/a.mjs")
        self.commit("server/DEPLOY.md")
        self.assertEqual(self.deploy("web")[0], 0)

    def test_failed_server_deploy_keeps_the_lock(self):
        self.assertEqual(self.deploy("server", DOWN="1")[0], 1)
        self.assertEqual(self.deploy("web")[0], 4)

    def test_unreachable_server_is_an_error_not_a_pass(self):
        self.assertEqual(self.deploy("web", SSH_FAIL="1")[0], 1)

    def test_deploy_everything_passes(self):
        code, out = self.deploy("release")
        self.assertEqual(code, 0, out)


if __name__ == "__main__":
    unittest.main()
