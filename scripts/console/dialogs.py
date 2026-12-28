"""Dialogs that collect a command's arguments, such as the new version. Merging has its own: merge_dialog.py."""
import re

from gi.repository import Adw, Gtk


def read_version(root, flavor=None):
    """versionCode, versionName. Daftar: grocery reads defaultConfig, contractor its own flavor block."""
    text = (root / "android" / "app" / "build.gradle").read_text()
    if flavor == "contractor":
        text = re.search(r"\n        contractor \{(.*?)\n        \}", text, re.S).group(1)
    elif flavor:
        text = re.search(r"defaultConfig \{(.*?)\n    \}", text, re.S).group(1)
    code = re.search(r"versionCode (\d+)", text)
    name = re.search(r'versionName "([^"]+)"', text)
    return int(code.group(1)) if code else 0, name.group(1) if name else "1.0"


def next_name(name):
    """1.49 → 1.50, 1.9 → 1.10: the last part goes up by one and keeps its width."""
    head, _, last = name.rpartition(".")
    if not last.isdigit():
        return name
    bumped = str(int(last) + 1).zfill(len(last))
    return f"{head}.{bumped}" if head else bumped


def make_dialog(heading, body, ok_label):
    dialog = Adw.AlertDialog(heading=heading, body=body)
    dialog.add_response("cancel", "Cancel")
    dialog.add_response("ok", ok_label)
    dialog.set_response_appearance("ok", Adw.ResponseAppearance.SUGGESTED)
    dialog.set_default_response("ok")
    dialog.set_close_response("cancel")
    return dialog


def _flavor_row(flavors):
    row = Adw.ComboRow(title="App", model=Gtk.StringList.new([f.capitalize() for f in flavors]))
    return row


def ask_version(parent, project, on_ok):
    """Fives: one app. Daftar: pick grocery or contractor first; each has its own numbers."""
    flavors = project.flavors
    dialog = make_dialog("New version", "", "Create")
    group = Adw.PreferencesGroup()
    flavor_row = _flavor_row(flavors) if flavors else None
    code_row = Adw.EntryRow(title="versionCode", input_purpose=Gtk.InputPurpose.DIGITS)
    name_row = Adw.EntryRow(title="versionName")
    for row in (flavor_row, code_row, name_row):
        if row:
            group.add(row)
    dialog.set_extra_child(group)
    current = {}

    def flavor():
        return flavors[flavor_row.get_selected()] if flavor_row else None

    def fill(*_):
        code, name = read_version(project.root, flavor())
        current.update(code=code)
        dialog.set_body(f"Current: {name} ({code}). A release branch and pull request are created.")
        code_row.set_text(str(code + 1))
        name_row.set_text(next_name(name))

    def valid(*_):
        ok = code_row.get_text().isdigit() and int(code_row.get_text()) > current.get("code", 0) \
            and re.fullmatch(r"\d+(\.\d+)+", name_row.get_text()) is not None
        dialog.set_response_enabled("ok", ok)
    code_row.connect("changed", valid)
    name_row.connect("changed", valid)
    if flavor_row:
        flavor_row.connect("notify::selected", fill)
    fill()
    args = lambda: ([flavor()] if flavors else []) + [code_row.get_text(), name_row.get_text()]  # noqa: E731
    dialog.connect("response", lambda _d, r: r == "ok" and on_ok(args()))
    dialog.present(parent)


def ask_flavor(parent, project, title, on_ok):
    """Which Android app the action is for (Daftar builds two from one repository)."""
    flavors = project.flavors
    dialog = make_dialog(title, "Choose the app.", "Continue")
    group = Adw.PreferencesGroup()
    row = _flavor_row(flavors)
    group.add(row)
    dialog.set_extra_child(group)
    dialog.connect("response", lambda _d, r: r == "ok" and on_ok([flavors[row.get_selected()]]))
    dialog.present(parent)


def ask_migrations(parent, on_ok):
    """Daftar's server deploy stops (exit 3) when GitHub brings new database migrations."""
    dialog = make_dialog("Database migrations first",
                     "New migration files are on GitHub. Run them on the server as root, "
                     "then deploy. The log lists the files.", "Migrations done — deploy")
    dialog.set_response_appearance("ok", Adw.ResponseAppearance.DESTRUCTIVE)
    dialog.set_default_response("cancel")
    dialog.connect("response", lambda _d, r: r == "ok" and on_ok())
    dialog.present(parent)


def ask_server_first(parent, on_ok):
    """The website deploy stops (exit 4) while the server still waits for its own updates."""
    dialog = make_dialog("Server first",
                         "The server has updates that are not live yet. "
                         "Please deploy it first, then the website.", "Deploy server")
    dialog.set_response_label("cancel", "Not now")
    dialog.connect("response", lambda _d, r: r == "ok" and on_ok())
    dialog.present(parent)
