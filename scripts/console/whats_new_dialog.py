"""The «What's new» dialog: Play's text ready to edit and copy, its length, and what still needs a line."""
from gi.repository import Adw, Gtk

from dialogs import read_version
from whats_new import LIMIT, collect, load_mark, play_text, save_mark, tagged


def _label(text, *classes):
    return Gtk.Label(label=text, xalign=0, wrap=True, css_classes=list(classes))


def show_whats_new(parent, root, toast):
    """toast(title, undo=None): a message in the main window, with an Undo button when undo is given."""
    mark = load_mark()
    try:
        notes = collect(root, mark)
        code_name = read_version(root)
    except Exception as e:  # noqa: BLE001
        toast(f"What's new: {e}")
        return
    box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12,
                  margin_top=12, margin_bottom=18, margin_start=18, margin_end=18)
    dialog = Adw.Dialog(title=f"What's new — {code_name[1]} ({code_name[0]})", content_width=600, content_height=520)
    view = Adw.ToolbarView(content=box)
    view.add_top_bar(Adw.HeaderBar())
    dialog.set_child(view)

    if notes.lines:
        box.append(_label("Read it before you paste it. Edits here change only the copied text.", "dim-label"))
    else:
        box.append(_label("Nothing new since the last upload to Play.", "dim-label"))
    buffer = Gtk.TextBuffer(text=play_text(notes.lines))
    text = Gtk.TextView(buffer=buffer, wrap_mode=Gtk.WrapMode.WORD_CHAR, css_classes=["notes"],
                        top_margin=12, bottom_margin=12, left_margin=12, right_margin=12)
    text.set_direction(Gtk.TextDirection.RTL)
    box.append(Gtk.ScrolledWindow(child=text, vexpand=True, css_classes=["card"]))
    count = _label("")
    box.append(count)
    if notes.missing:
        box.append(_label("No line was written for:\n" + "\n".join(notes.missing), "warning"))
    if notes.later:
        box.append(_label(f"{notes.later} more merged after this version — kept for the next one.", "dim-label"))

    copy = Gtk.Button(label="Copy", css_classes=["suggested-action"], hexpand=True)
    uploaded = Gtk.Button(label="Uploaded to Play", hexpand=True, sensitive=bool(notes.lines),
                          tooltip_text="Press after the upload: the next list starts empty")
    buttons = Gtk.Box(spacing=10)
    buttons.append(uploaded)
    buttons.append(copy)
    box.append(buttons)

    def current():
        return buffer.get_text(buffer.get_start_iter(), buffer.get_end_iter(), False).strip()

    def measure(*_):
        n = len(current())
        count.set_label(f"{n} / {LIMIT} characters" + (" — too long for Play" if n > LIMIT else ""))
        count.set_css_classes(["error"] if n > LIMIT else ["dim-label"])
        copy.set_sensitive(0 < n <= LIMIT)

    def on_copy(_b):
        parent.get_clipboard().set(tagged(current()))
        copy.set_label("Copied ✔")

    def on_uploaded(_b):
        save_mark(notes.cut)
        dialog.close()
        toast("Marked as uploaded — the next list starts empty", lambda: save_mark(mark))

    buffer.connect("changed", lambda *_: (copy.set_label("Copy"), measure()))
    copy.connect("clicked", on_copy)
    uploaded.connect("clicked", on_uploaded)
    measure()
    dialog.present(parent)
