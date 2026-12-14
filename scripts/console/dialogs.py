"""Dialogs that collect a command's arguments: the new version, or which pull request to merge."""
import json
import re

from gi.repository import Adw, Gio, Gtk


def read_version(root):
    text = (root / "android" / "app" / "build.gradle").read_text()
    code = re.search(r"^\s*versionCode (\d+)", text, re.M)
    name = re.search(r'^\s*versionName "([^"]+)"', text, re.M)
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


def ask_version(parent, root, on_ok):
    code, name = read_version(root)
    dialog = _dialog("New version", f"Current: {name} ({code}). A release branch and pull request are created.", "Create")
    group = Adw.PreferencesGroup()
    code_row = Adw.EntryRow(title="versionCode", text=str(code + 1), input_purpose=Gtk.InputPurpose.DIGITS)
    name_row = Adw.EntryRow(title="versionName", text=next_name(name))
    group.add(code_row)
    group.add(name_row)
    dialog.set_extra_child(group)

    def valid(*_):
        ok = code_row.get_text().isdigit() and int(code_row.get_text()) > code \
            and re.fullmatch(r"\d+(\.\d+)+", name_row.get_text()) is not None
        dialog.set_response_enabled("ok", ok)
    code_row.connect("changed", valid)
    name_row.connect("changed", valid)
    dialog.connect("response", lambda _d, r: r == "ok" and on_ok([code_row.get_text(), name_row.get_text()]))
    dialog.present(parent)


def ask_merge(parent, root, on_ok, on_message):
    """Lists open pull requests (read with gh, without blocking the window) and merges the chosen one.
    gh runs inside the project: started from the desktop icon the console's folder is $HOME,
    where gh finds no repository (that read as "no open pull requests")."""
    launcher = Gio.SubprocessLauncher.new(Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE)
    launcher.set_cwd(str(root))
    proc = launcher.spawnv(["gh", "pr", "list", "--json", "number,title,headRefName", "--limit", "30"])

    def got(p, result):
        try:
            _ok, out, err = p.communicate_utf8_finish(result)
            if p.get_exit_status() != 0:
                on_message("GitHub: " + ((err or "").strip().splitlines() or ["could not list pull requests"])[-1])
                return
            prs = json.loads(out or "[]")
        except Exception as e:  # noqa: BLE001
            on_message(f"Could not list pull requests: {e}")
            return
        if not prs:
            on_message("No open pull requests")
            return
        dialog = _dialog("Merge pull request", "Choose one. Local main is updated after the merge.", "Merge")
        group, first, chosen = Adw.PreferencesGroup(), None, {"n": prs[0]["number"]}
        for pr in prs:
            check = Gtk.CheckButton(group=first, active=first is None, valign=Gtk.Align.CENTER)
            first = first or check
            check.connect("toggled", lambda c, n=pr["number"]: c.get_active() and chosen.update(n=n))
            row = Adw.ActionRow(title=f"#{pr['number']} · {pr['title']}", subtitle=pr["headRefName"],
                                activatable_widget=check, title_lines=2)
            row.add_prefix(check)
            group.add(row)
        dialog.set_extra_child(group)
        dialog.connect("response", lambda _d, r: r == "ok" and on_ok([str(chosen["n"])]))
        dialog.present(parent)

    proc.communicate_utf8_async(None, None, got)
