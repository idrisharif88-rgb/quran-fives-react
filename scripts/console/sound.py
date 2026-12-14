"""Short system sounds when a job ends: success, failure, cancel. Never blocks or fails the UI."""
from pathlib import Path

from gi.repository import Gio, GLib

SOUNDS = Path("/usr/share/sounds/freedesktop/stereo")
FILES = {"ok": "complete.oga", "bad": "dialog-error.oga", "cancel": "dialog-warning.oga"}


def play(kind):
    path = SOUNDS / FILES[kind]
    player = GLib.find_program_in_path("pw-play") or GLib.find_program_in_path("paplay")
    if not player or not path.exists():
        return
    try:
        Gio.Subprocess.new([player, str(path)], Gio.SubprocessFlags.STDOUT_SILENCE | Gio.SubprocessFlags.STDERR_SILENCE)
    except GLib.Error:
        pass
