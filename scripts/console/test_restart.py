"""python3 scripts/console/test_restart.py — «Restart server» against a fake droplet (nothing real is restarted)."""
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "deploy.sh"
FAKES = {
    # The droplet: remote commands run here with the fakes below; the boot id is a file
    "ssh": '''#!/bin/bash
cmd="${@: -1}"
[ -e "$BOX/down" ] && exit 255
[ "$cmd" = "cat /proc/sys/kernel/random/boot_id" ] && exec cat "$BOX/boot"
bash -c "$cmd"
''',
    "systemctl": '''#!/bin/bash
case "$1" in
  is-enabled) [ "${@: -1}" != "$NOT_ENABLED" ] ;;
  list-units) echo "nginx.service loaded active running x"; echo "polkit.service loaded active running x"; echo "ModemManager.service loaded active running x"; echo "dbus.service loaded active running x"
              [ -e "$BOX/lost" ] || echo "mysql.service loaded active running x" ;;
  reboot) echo reboot >> "$BOX/calls"; [ -n "$STAYS_DOWN" ] && touch "$BOX/down"; [ -n "$LOSES" ] && touch "$BOX/lost"; echo two > "$BOX/boot" ;;
esac
''',
    "pm2": '''#!/bin/sh
case "$1" in
  jlist) echo '[{"name":"quran-sync","pm2_env":{"status":"online"}},{"name":"daftar-api","pm2_env":{"status":"online"}}]' ;;
  save) echo save >> "$BOX/calls" ;;
esac
''',
    "docker": "#!/bin/sh\necho 'container vpn'\n",
    "pgrep": '#!/bin/sh\n[ -n "$BUSY" ]\n',
    "curl": '#!/bin/sh\necho \'{"ok":true,"status":"ok"}\'\n',
    "sleep": "#!/bin/sh\nexit 0\n",
}


class Restart(unittest.TestCase):
    def restart(self, **env):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            for d in ("scripts", "bin", "box"):
                (tmp / d).mkdir()
            (tmp / "scripts" / "deploy.sh").write_text(SCRIPT.read_text())
            (tmp / ".deploy.env").write_text("SERVER=nobody@invalid\n")
            (tmp / "box" / "boot").write_text("one\n")
            for name, body in FAKES.items():
                (tmp / "bin" / name).write_text(body)
                (tmp / "bin" / name).chmod(0o755)
            run = subprocess.run(["bash", "scripts/deploy.sh", "restart"], cwd=tmp, capture_output=True, text=True, timeout=60,
                                 env={**os.environ, "PATH": f"{tmp / 'bin'}:{os.environ['PATH']}", "BOX": str(tmp / "box"), **env})
            calls = tmp / "box" / "calls"
            return run.returncode, run.stdout + run.stderr, calls.read_text().split() if calls.exists() else []

    def test_restarts_and_checks(self):
        code, out, calls = self.restart()
        self.assertEqual((code, calls), (0, ["save", "reboot"]), out)
        self.assertIn("every service are running", out)

    def test_refuses_what_would_not_come_back(self):
        for unit in ("pm2-root", "nginx", "mysql"):
            code, out, calls = self.restart(NOT_ENABLED=unit)
            self.assertEqual((code, calls), (1, []), out)

    def test_refuses_during_a_backup_or_update(self):
        code, _out, calls = self.restart(BUSY="1")
        self.assertEqual((code, calls), (1, []))

    def test_names_a_service_that_did_not_return(self):
        code, out, _calls = self.restart(LOSES="1")
        self.assertEqual(code, 1)
        self.assertIn("mysql.service", out)

    def test_server_that_stays_down(self):
        code, out, _calls = self.restart(STAYS_DOWN="1")
        self.assertEqual(code, 1)
        self.assertIn("DigitalOcean", out)


if __name__ == "__main__":
    unittest.main()
