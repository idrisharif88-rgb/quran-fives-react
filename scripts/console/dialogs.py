"""Dialogs that collect a command's arguments: the new version, or which pull request to merge."""
import json
import re

from gi.repository import Adw, Gio, GLib, Gtk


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


def _dialog(heading, body, ok_label):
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
    dialog = _dialog("New version", "", "Create")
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
    dialog = _dialog(title, "Choose the app.", "Continue")
    group = Adw.PreferencesGroup()
    row = _flavor_row(flavors)
    group.add(row)
    dialog.set_extra_child(group)
    dialog.connect("response", lambda _d, r: r == "ok" and on_ok([flavors[row.get_selected()]]))
    dialog.present(parent)


def ask_migrations(parent, on_ok):
    """Daftar's server deploy stops (exit 3) when GitHub brings new database migrations."""
    dialog = _dialog("Database migrations first",
                     "New migration files are on GitHub. Run them on the server as root, "
                     "then deploy. The log lists the files.", "Migrations done — deploy")
    dialog.set_response_appearance("ok", Adw.ResponseAppearance.DESTRUCTIVE)
    dialog.set_default_response("cancel")
    dialog.connect("response", lambda _d, r: r == "ok" and on_ok())
    dialog.present(parent)


def ask_merge(parent, root, on_ok):
    """Opens at once with a spinner, lists the open pull requests (gh, without blocking the window),
    then merges the chosen one.
    gh runs inside the project: started from the desktop icon the console's folder is $HOME,
    where gh finds no repository (that read as "no open pull requests")."""
    dialog = _dialog("Merge pull request", "Loading pull requests from GitHub…", "Merge")
    dialog.set_response_enabled("ok", False)
    dialog.set_extra_child(Adw.Spinner(width_request=32, height_request=32, halign=Gtk.Align.CENTER))
    chosen, closed = {}, []

    def show(message):
        dialog.set_body(message)
        dialog.set_extra_child(None)

    def respond(_d, response):
        closed.append(True)
        if response == "ok" and chosen:
            on_ok([str(chosen["n"])])
    dialog.connect("response", respond)
    dialog.present(parent)

    def got(p, result):
        if closed:
            return
        try:
            _ok, out, err = p.communicate_utf8_finish(result)
            if not p.get_successful():
                show("GitHub: " + ((err or "").strip().splitlines() or ["could not list pull requests"])[-1])
                return
            prs = json.loads(out or "[]")
        except Exception as e:  # noqa: BLE001
            show(f"Could not list pull requests: {e}")
            return
        if not prs:
            show("No open pull requests.")
            return
        group, first = Adw.PreferencesGroup(), None
        chosen["n"] = prs[0]["number"]
        for pr in prs:
            check = Gtk.CheckButton(group=first, active=first is None, valign=Gtk.Align.CENTER)
            first = first or check
            check.connect("toggled", lambda c, n=pr["number"]: c.get_active() and chosen.update(n=n))
            row = Adw.ActionRow(title=f"#{pr['number']} · {pr['title']}", subtitle=pr["headRefName"],
                                activatable_widget=check, title_lines=2, use_markup=False)
            row.add_prefix(check)
            group.add(row)
        dialog.set_body("Choose one. The local copy is updated after the merge.")
        dialog.set_extra_child(group)
        dialog.set_response_enabled("ok", True)

    launcher = Gio.SubprocessLauncher.new(Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE)
    launcher.set_cwd(str(root))
    try:
        proc = launcher.spawnv(["gh", "pr", "list", "--json", "number,title,headRefName", "--limit", "30"])
    except GLib.Error as e:
        show(f"Could not start gh: {e.message}")
        return
    proc.communicate_utf8_async(None, None, got)
