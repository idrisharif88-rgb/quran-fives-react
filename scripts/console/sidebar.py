"""Left pane: live status rows, then the actions grouped by purpose."""
from gi.repository import Adw, Gtk

from commands import FIVES

STATUS_ROWS = [
    ("server", "Server", "network-server-symbolic"),
    ("website", "Website", "web-browser-symbolic"),
    ("version", "App version", "phone-symbolic"),
    ("branch", "Branch", "media-playlist-repeat-symbolic"),
    ("repo", "Working tree", "document-edit-symbolic"),
]
LEVEL_ICON = {"ok": "emblem-ok-symbolic", "warn": "dialog-warning-symbolic", "bad": "dialog-error-symbolic"}


class Sidebar(Adw.Bin):
    def __init__(self, on_run, groups=FIVES):
        super().__init__()
        page = Adw.PreferencesPage()
        self._status = {}
        group = Adw.PreferencesGroup(title="Status", description="Checked when the console opens · Ctrl+R refreshes")
        for key, title, icon in STATUS_ROWS:
            row = Adw.ActionRow(title=title)
            row.add_prefix(Gtk.Image.new_from_icon_name(icon))
            value = Gtk.Label(css_classes=["dim-label"], ellipsize=3, max_width_chars=32)
            dot = Gtk.Image()
            row.add_suffix(value)
            row.add_suffix(dot)
            group.add(row)
            self._status[key] = (value, dot)
        page.add(group)
        self.checking()

        self._rows = []
        for name, commands in groups:
            group = Adw.PreferencesGroup(title=name)
            for cmd in commands:
                row = Adw.ActionRow(title=cmd.title, subtitle=cmd.subtitle, activatable=True)
                row.add_prefix(Gtk.Image.new_from_icon_name(cmd.icon))
                if cmd.production:
                    row.add_suffix(Gtk.Label(label="Production", css_classes=["tag"], valign=Gtk.Align.CENTER))
                row.add_suffix(Gtk.Image.new_from_icon_name("go-next-symbolic"))
                row.connect("activated", lambda _row, c=cmd: on_run(c))
                group.add(row)
                self._rows.append(row)
            page.add(group)
        self.set_child(page)

    def set_busy(self, busy):
        for row in self._rows:
            row.set_sensitive(not busy)

    def checking(self):
        for value, dot in self._status.values():
            value.set_label("Checking…")
            dot.set_from_icon_name("content-loading-symbolic")
            dot.set_css_classes(["status-dot"])

    def apply(self, status):
        for key, (value, dot) in self._status.items():
            level, text = status.get(key, ("warn", "Unknown"))
            value.set_label(text)
            dot.set_from_icon_name(LEVEL_ICON[level])
            dot.set_css_classes(["status-dot", level])
