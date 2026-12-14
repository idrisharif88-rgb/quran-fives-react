"""Main window: status + actions on the left, the running command on the right."""
import subprocess

from gi.repository import Adw, Gio, Gtk

from dialogs import ask_merge, ask_version
from run_panel import RunPanel
from runner import Runner
from sidebar import Sidebar
from sound import play
from status import parse_health


class ConsoleWindow(Adw.ApplicationWindow):
    def __init__(self, app, root):
        super().__init__(application=app, title="Quran Fives Console", default_width=1100, default_height=740)
        self.set_size_request(820, 560)
        self.root = root
        script = str(root / "scripts" / "deploy.sh")
        self.runner, self.probe = Runner(script), Runner(script)
        self.current, self.force_close = None, False

        header = Adw.HeaderBar()
        header.set_title_widget(Adw.WindowTitle(title="Quran Fives", subtitle="Release Console"))
        header.pack_start(Gtk.Button(icon_name="view-refresh-symbolic", tooltip_text="Refresh status (Ctrl+R)",
                                     action_name="win.refresh"))

        self.sidebar = Sidebar(self.request_run)
        self.panel = RunPanel(on_cancel=self.runner.cancel, on_ok=self.show_idle, on_exit=self.close)
        idle = Adw.StatusPage(icon_name="system-run-symbolic", title="Ready",
                              description="Choose an action on the left.\nProduction actions ask before they run.")
        exit_button = Gtk.Button(label="Exit", halign=Gtk.Align.CENTER, css_classes=["pill"])
        exit_button.connect("clicked", lambda _b: self.close())
        idle.set_child(exit_button)
        self.stack = Gtk.Stack(transition_type=Gtk.StackTransitionType.CROSSFADE)
        self.stack.add_named(idle, "idle")
        self.stack.add_named(self.panel, "run")

        split = Adw.OverlaySplitView(sidebar=self.sidebar, content=self.stack,
                                     min_sidebar_width=360, max_sidebar_width=440, sidebar_width_fraction=0.4)
        view = Adw.ToolbarView(content=split)
        view.add_top_bar(header)
        self.toasts = Adw.ToastOverlay(child=view)
        self.set_content(self.toasts)

        self._action("refresh", lambda *_: self.refresh_status())
        self._action("cancel", lambda *_: self.runner.cancel())
        self.connect("close-request", self.on_close_request)
        self.refresh_status()

    def _action(self, name, callback):
        action = Gio.SimpleAction.new(name, None)
        action.connect("activate", callback)
        self.add_action(action)

    def branch(self):
        out = subprocess.run(["git", "branch", "--show-current"], cwd=self.root, capture_output=True, text=True)
        return out.stdout.strip() or "unknown"

    # ── Running commands ────────────────────────────────────────────────
    def request_run(self, cmd):
        if self.runner.busy:
            return
        if cmd.ask == "version":
            ask_version(self, self.root, lambda args: self.start(cmd, args))
            return
        if cmd.ask == "merge":
            ask_merge(self, self.root, lambda args: self.start(cmd, args),
                      lambda: self.toasts.add_toast(Adw.Toast(title="No open pull requests", timeout=3)))
            return
        if not cmd.production:
            self.start(cmd)
            return
        dialog = Adw.AlertDialog(heading=f"{cmd.title}?",
                                 body=f"This updates production from branch “{self.branch()}”.\nUsers see the change right away.")
        dialog.add_response("cancel", "Cancel")
        dialog.add_response("deploy", "Deploy")
        dialog.set_response_appearance("deploy", Adw.ResponseAppearance.SUGGESTED)
        dialog.set_default_response("cancel")
        dialog.set_close_response("cancel")
        dialog.connect("response", lambda _d, r: r == "deploy" and self.start(cmd))
        dialog.present(self)

    def start(self, cmd, args=()):
        self.current, self.health_lines = cmd, []
        self.panel.begin(cmd)
        self.stack.set_visible_child_name("run")
        self.sidebar.set_busy(True)
        self.runner.start([cmd.id, *args], self.on_line, self.on_exit)

    def on_line(self, line):
        self.panel.add_line(line)
        if self.current.id == "health":
            self.health_lines.append(line)

    def on_exit(self, code, cancelled):
        cmd, ok = self.current, code == 0 and not cancelled
        self.sidebar.set_busy(False)
        self.panel.finish(ok, cancelled)
        message = cmd.done if ok else ("Cancelled" if cancelled else f"{cmd.title} failed")
        self.toasts.add_toast(Adw.Toast(title=message, timeout=4))
        play("ok" if ok else "cancel" if cancelled else "bad")
        if cmd.id == "health":
            self.sidebar.apply(parse_health(self.health_lines))
        elif ok and cmd.production:
            self.refresh_status()
        # Every finished job: a sound and a desktop notification (owner, 2026-12-14)
        note = Gio.Notification.new(message)
        note.set_body(f"{cmd.title} · Quran Fives Console")
        note.set_priority(Gio.NotificationPriority.HIGH if not ok else Gio.NotificationPriority.NORMAL)
        self.get_application().send_notification("run", note)
        if self.force_close:
            self.close()

    def show_idle(self):
        self.stack.set_visible_child_name("idle")

    def refresh_status(self):
        if self.probe.busy:
            return
        self.sidebar.checking()
        lines = []
        self.probe.start(["health"], lines.append, lambda *_: self.sidebar.apply(parse_health(lines)))

    # ── Closing ─────────────────────────────────────────────────────────
    def on_close_request(self, _win):
        if not self.runner.busy or self.force_close:
            self.probe.cancel()
            return False
        dialog = Adw.AlertDialog(heading="Stop and exit?",
                                 body=f"“{self.current.title}” is still running. Stopping it midway may leave the job half done.")
        dialog.add_response("stay", "Keep running")
        dialog.add_response("stop", "Stop and exit")
        dialog.set_response_appearance("stop", Adw.ResponseAppearance.DESTRUCTIVE)
        dialog.set_default_response("stay")
        dialog.set_close_response("stay")

        def respond(_d, response):
            if response == "stop":
                self.force_close = True
                self.runner.cancel()
        dialog.connect("response", respond)
        dialog.present(self)
        return True
