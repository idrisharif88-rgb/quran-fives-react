#!/usr/bin/env python3
"""Quran Fives Console — a desktop front end for scripts/deploy.sh (GTK 4 + libadwaita)."""
import sys
from pathlib import Path

import gi

gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")
from gi.repository import Adw, Gdk, Gio, Gtk  # noqa: E402

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from window import ConsoleWindow  # noqa: E402

APP_ID = "uk.shahed.QuranFivesConsole"
ROOT = HERE.parents[1]


class ConsoleApp(Adw.Application):
    def __init__(self):
        super().__init__(application_id=APP_ID, flags=Gio.ApplicationFlags.DEFAULT_FLAGS)

    def do_startup(self):
        Adw.Application.do_startup(self)
        css = Gtk.CssProvider()
        css.load_from_path(str(HERE / "style.css"))
        Gtk.StyleContext.add_provider_for_display(Gdk.Display.get_default(), css, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION)
        quit_action = Gio.SimpleAction.new("quit", None)
        quit_action.connect("activate", lambda *_: self.props.active_window and self.props.active_window.close())
        self.add_action(quit_action)
        self.set_accels_for_action("app.quit", ["<Ctrl>q"])
        self.set_accels_for_action("win.refresh", ["<Ctrl>r", "F5"])
        self.set_accels_for_action("win.cancel", ["Escape"])

    def do_activate(self):
        (self.props.active_window or ConsoleWindow(self, ROOT)).present()


if __name__ == "__main__":
    sys.exit(ConsoleApp().run(sys.argv))
