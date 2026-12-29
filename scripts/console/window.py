"""Main window: app switcher on top, status + actions on the left, the running command on the right."""
import subprocess
import time

from gi.repository import Adw, Gio, Gtk

import progress
from dialogs import ask_flavor, ask_migrations, ask_server_first, ask_version
from merge_dialog import ask_merge
from projects import all_projects, last_project, remember
from run_panel import RunPanel
from runner import Runner
from sidebar import Sidebar
from sound import play
from status import parse_health
from whats_new_dialog import show_whats_new


class ConsoleWindow(Adw.ApplicationWindow):
    def __init__(self, app):
        super().__init__(application=app, title="Quran Fives Console", default_width=1100, default_height=740)
        self.set_size_request(820, 560)
        self.projects = {p.id: p for p in all_projects()}
        self.project = self.projects.get(last_project(), next(iter(self.projects.values())))
        self.runner, self.probe = Runner(self.project.script), Runner(self.project.script)
        self.current, self.force_close, self.args = None, False, []

        header = Adw.HeaderBar()
        header.pack_start(Gtk.Button(icon_name="view-refresh-symbolic", tooltip_text="Refresh status (Ctrl+R)",
                                     action_name="win.refresh"))
        if len(self.projects) > 1:
            # Fives | Daftar — one console, each app's own deploy.sh (owner, 2026-12-14)
            self.switcher = Adw.ToggleGroup(css_classes=["round"])
            for p in self.projects.values():
                self.switcher.add(Adw.Toggle(name=p.id, label=p.name))
            self.switcher.set_active_name(self.project.id)
            self.switcher.connect("notify::active-name", self.on_switch)
            header.set_title_widget(self.switcher)
        else:
            header.set_title_widget(Adw.WindowTitle(title=self.project.name, subtitle="Release Console"))

        self.sidebar = Sidebar(self.request_run, self.project.groups)
        self.panel = RunPanel(on_cancel=lambda: self.runner.cancel(), on_ok=self.show_idle, on_exit=self.close)
        idle = Adw.StatusPage(icon_name="system-run-symbolic", title="Ready",
                              description="Choose an action on the left.\nProduction actions ask before they run.")
        exit_button = Gtk.Button(label="Exit", halign=Gtk.Align.CENTER, css_classes=["pill"])
        exit_button.connect("clicked", lambda _b: self.close())
        idle.set_child(exit_button)
        self.stack = Gtk.Stack(transition_type=Gtk.StackTransitionType.CROSSFADE)
        self.stack.add_named(idle, "idle")
        self.stack.add_named(self.panel, "run")

        self.split = split = Adw.OverlaySplitView(sidebar=self.sidebar, content=self.stack,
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

    def on_switch(self, group, _param):
        chosen = self.projects.get(group.get_active_name())
        if not chosen or chosen is self.project:
            return
        if self.runner.busy:  # never swap apps under a running job
            group.set_active_name(self.project.id)
            self.toasts.add_toast(Adw.Toast(title="Wait for the running job to finish", timeout=3))
            return
        self.probe.cancel()
        self.project = chosen
        remember(chosen.id)
        self.runner, self.probe = Runner(chosen.script), Runner(chosen.script)
        self.sidebar = Sidebar(self.request_run, chosen.groups)
        self.split.set_sidebar(self.sidebar)
        self.show_idle()
        self.refresh_status()

    def branch(self):
        out = subprocess.run(["git", "branch", "--show-current"], cwd=self.project.root, capture_output=True, text=True)
        return out.stdout.strip() or "unknown"

    def toast(self, title, undo=None):
        toast = Adw.Toast(title=title, timeout=8 if undo else 4)
        if undo:
            toast.set_button_label("Undo")
            toast.connect("button-clicked", lambda _t: undo())
        self.toasts.add_toast(toast)

    # ── Running commands ────────────────────────────────────────────────
    def request_run(self, cmd):
        if self.runner.busy:
            return
        if cmd.ask == "notes":
            show_whats_new(self, self.project.root, self.toast)
            return
        if cmd.ask == "version":
            ask_version(self, self.project, lambda args: self.start(cmd, args))
            return
        if cmd.ask == "flavor":
            ask_flavor(self, self.project, cmd.title, lambda args: self.start(cmd, args))
            return
        if cmd.ask == "merge":
            ask_merge(self, self.project.root, lambda args: self.start(cmd, args))
            return
        if not cmd.production:
            self.start(cmd)
            return
        dialog = Adw.AlertDialog(heading=f"{cmd.title}?",
                                 body=cmd.confirm or f"{self.project.name}: this updates production from branch “{self.branch()}”.\nUsers see the change right away.")
        dialog.add_response("cancel", "Cancel")
        dialog.add_response("deploy", "Restart" if cmd.id == "restart" else "Deploy")
        dialog.set_response_appearance("deploy", Adw.ResponseAppearance.SUGGESTED)
        dialog.set_default_response("cancel")
        dialog.set_close_response("cancel")
        dialog.connect("response", lambda _d, r: r == "deploy" and self.start(cmd))
        dialog.present(self)

    def start(self, cmd, args=()):
        self.current, self.health_lines = cmd, []
        # Grocery and contractor builds are timed apart
        self.job = ":".join([self.project.id, cmd.id, *(args if cmd.ask == "flavor" else [])])
        self.started = time.monotonic()
        self.panel.begin(cmd, progress.expected(self.job))
        self.stack.set_visible_child_name("run")
        self.sidebar.set_busy(True)
        self.runner.start([cmd.id, *args], self.on_line, self.on_exit)
        self.args = list(args)

    def on_line(self, line):
        self.panel.add_line(line)
        if self.current.id == "health":
            self.health_lines.append(line)

    def on_exit(self, code, cancelled):
        cmd, ok = self.current, code == 0 and not cancelled
        # Daftar server: exit 3 = GitHub brings database migrations; the owner runs them, then goes on
        if code == 3 and not cancelled and cmd.id in ("server", "release") and "migrated" not in self.args:
            self.sidebar.set_busy(False)
            self.panel.finish(False, False)
            play("bad")
            ask_migrations(self, lambda: self.start(cmd, [*self.args, "migrated"]))
            return
        # Website: exit 4 = the server's own updates are not live yet; nothing was changed
        if code == 4 and not cancelled and cmd.id == "web":
            self.sidebar.set_busy(False)
            self.panel.finish(False, False, "Waiting for the server")
            play("bad")
            server = next(c for _t, group in self.project.groups for c in group if c.id == "server")
            ask_server_first(self, lambda: self.start(server))
            return
        self.sidebar.set_busy(False)
        self.panel.finish(ok, cancelled)
        if ok:
            progress.record(self.job, time.monotonic() - self.started)
        message = cmd.done if ok else ("Cancelled" if cancelled else f"{cmd.title} failed")
        self.toasts.add_toast(Adw.Toast(title=message, timeout=4))
        play("ok" if ok else "cancel" if cancelled else "bad")
        if cmd.id == "health":
            self.sidebar.apply(parse_health(self.health_lines))
        elif ok and cmd.production:
            self.refresh_status()
        # Every finished job: a sound and a desktop notification (owner, 2026-12-14)
        note = Gio.Notification.new(message)
        note.set_body(f"{cmd.title} · {self.project.name}")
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
