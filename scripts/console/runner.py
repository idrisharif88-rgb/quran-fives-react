"""Runs deploy.sh commands without blocking the UI and streams their output line by line."""
import os
import re
import signal

from gi.repository import Gio, GLib

ANSI = re.compile(r"\x1b\[[0-9;]*m")


class Runner:
    def __init__(self, script):
        self.script = script
        self.proc = None
        self.cancelled = False

    @property
    def busy(self):
        return self.proc is not None

    def start(self, args, on_line, on_exit):
        """on_line(str) per output line; on_exit(exit_code, cancelled) once at the end."""
        launcher = Gio.SubprocessLauncher.new(Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_MERGE)
        launcher.setenv("TERM", "dumb", True)
        launcher.set_cwd(os.path.dirname(os.path.dirname(self.script)))
        self.cancelled = False
        # setsid: own process group, so Cancel also stops scp, npm and gradle started by the script
        self.proc = launcher.spawnv(["setsid", self.script, *args])
        stream = self.proc.get_stdout_pipe()
        proc, pending = self.proc, bytearray()

        def finished(p, result):
            p.wait_finish(result)
            code = p.get_exit_status() if p.get_if_exited() else -1
            self.proc = None
            on_exit(code, self.cancelled)

        # Read raw chunks: an empty chunk is end of output (a line reader can't tell EOF from a blank line)
        def read_chunk(source, result):
            try:
                chunk = source.read_bytes_finish(result).get_data() or b""
            except GLib.Error:
                chunk = b""
            if not chunk:
                if pending:
                    on_line(ANSI.sub("", pending.decode("utf-8", "replace")))
                proc.wait_async(None, finished)
                return
            pending.extend(chunk)
            *lines, rest = pending.split(b"\n")
            pending[:] = rest
            for line in lines:
                on_line(ANSI.sub("", line.decode("utf-8", "replace")))
            source.read_bytes_async(65536, GLib.PRIORITY_DEFAULT, None, read_chunk)

        stream.read_bytes_async(65536, GLib.PRIORITY_DEFAULT, None, read_chunk)

    def cancel(self):
        if not self.proc:
            return
        self.cancelled = True
        try:
            os.killpg(int(self.proc.get_identifier()), signal.SIGTERM)
        except (ProcessLookupError, TypeError, ValueError):
            self.proc.force_exit()
