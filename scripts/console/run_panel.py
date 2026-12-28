"""Right pane while a command runs: title, progress bar, live log and the Cancel / Exit / OK buttons."""
import time

from gi.repository import Adw, GLib, Gtk

from progress import fraction

TICK_MS = 100
TAGS = {"✔": "ok", "✖": "bad", "!": "warn", "▸": "head"}


class RunPanel(Gtk.Box):
    def __init__(self, on_cancel, on_ok, on_exit):
        super().__init__(orientation=Gtk.Orientation.VERTICAL, spacing=14,
                         margin_top=24, margin_bottom=18, margin_start=24, margin_end=24)
        head = Gtk.Box(spacing=14)
        self.icon = Gtk.Image(pixel_size=36, css_classes=["accent"])
        titles = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, hexpand=True, valign=Gtk.Align.CENTER)
        self.title = Gtk.Label(xalign=0, css_classes=["title-2"])
        self.subtitle = Gtk.Label(xalign=0, css_classes=["dim-label"], wrap=True)
        titles.append(self.title)
        titles.append(self.subtitle)
        self.spinner = Adw.Spinner(width_request=28, height_request=28)
        for w in (self.icon, titles, self.spinner):
            head.append(w)
        self.append(head)

        self.bar = Gtk.ProgressBar(show_text=True)
        self.append(self.bar)
        self.tick_id = 0

        self.buffer = Gtk.TextBuffer()
        for name in ("ok", "bad", "warn", "head"):
            self.buffer.create_tag(name)
        self.buffer.get_tag_table().lookup("ok").set_property("foreground", "#26a269")
        self.buffer.get_tag_table().lookup("bad").set_property("foreground", "#e01b24")
        self.buffer.get_tag_table().lookup("warn").set_property("foreground", "#c64600")
        self.buffer.get_tag_table().lookup("head").set_property("weight", 700)
        self.view = Gtk.TextView(buffer=self.buffer, editable=False, cursor_visible=False, monospace=True,
                                 wrap_mode=Gtk.WrapMode.WORD_CHAR, css_classes=["log"])
        self.append(Gtk.ScrolledWindow(child=self.view, vexpand=True, css_classes=["card", "log-card"]))

        footer = Gtk.Box(spacing=10)
        self.cancel = Gtk.Button(label="Cancel", css_classes=["destructive-action"], tooltip_text="Stop the running command (Esc)")
        self.cancel.connect("clicked", lambda _b: on_cancel())
        exit_button = Gtk.Button(label="Exit", tooltip_text="Close the console (Ctrl+Q)")
        exit_button.connect("clicked", lambda _b: on_exit())
        self.ok = Gtk.Button(label="OK", css_classes=["suggested-action"], width_request=96)
        self.ok.connect("clicked", lambda _b: on_ok())
        footer.append(self.cancel)
        footer.append(Gtk.Box(hexpand=True))
        footer.append(exit_button)
        footer.append(self.ok)
        self.append(footer)

    def begin(self, cmd, expected=None):
        """expected: seconds the job usually takes; None = unknown, the bar then pulses instead of guessing."""
        self.steps, self.seen, self.started = cmd.steps, 0, time.monotonic()
        self.expected, self.step_name = expected, "Starting…"
        self.icon.set_from_icon_name(cmd.icon)
        self.title.set_label(cmd.title)
        self.subtitle.set_label(cmd.subtitle)
        self.buffer.set_text("")
        self.spinner.set_visible(True)
        self.bar.set_css_classes([])
        self.bar.set_fraction(0)
        self.stop_ticking()
        self.tick()
        self.tick_id = GLib.timeout_add(TICK_MS, self.tick)
        self.cancel.set_sensitive(True)
        self.ok.set_sensitive(False)

    def tick(self):
        elapsed = time.monotonic() - self.started
        if self.expected:
            self.bar.set_fraction(fraction(elapsed, self.expected))
        elif self.get_settings().get_property("gtk-enable-animations"):
            self.bar.pulse()
        clock = f"{int(elapsed) // 60}:{int(elapsed) % 60:02d}"
        self.bar.set_text(f"{self.step_name} · {clock}")
        return GLib.SOURCE_CONTINUE

    def stop_ticking(self):
        if self.tick_id:
            GLib.source_remove(self.tick_id)
            self.tick_id = 0

    def add_line(self, line):
        mark = line.strip()[:1]
        if mark == "▸":
            self.seen += 1
            self.step_name = f"Step {min(self.seen, self.steps)} of {self.steps} · {line.strip()[2:]}"
        end = self.buffer.get_end_iter()
        if TAGS.get(mark):
            self.buffer.insert_with_tags_by_name(end, line + "\n", TAGS[mark])
        else:
            self.buffer.insert(end, line + "\n")
        self.view.scroll_to_mark(self.buffer.get_insert(), 0, False, 0, 1)
        self.buffer.place_cursor(self.buffer.get_end_iter())

    def finish(self, ok, cancelled, waiting=""):
        self.stop_ticking()
        seconds = round(time.monotonic() - self.started)
        self.spinner.set_visible(False)
        self.cancel.set_sensitive(False)
        self.ok.set_sensitive(True)
        self.ok.grab_focus()
        if ok:
            self.bar.set_fraction(1)
            self.bar.set_text(f"Completed in {seconds}s")
            self.bar.set_css_classes(["success"])
        elif cancelled:
            self.bar.set_fraction(1)
            self.bar.set_text("Cancelled")
            self.bar.set_css_classes(["warning"])
        elif waiting:   # stopped on purpose before changing anything
            self.bar.set_fraction(1)
            self.bar.set_text(waiting)
            self.bar.set_css_classes(["warning"])
        else:
            self.bar.set_fraction(1)
            self.bar.set_text("Failed — see the log below")
            self.bar.set_css_classes(["error"])
