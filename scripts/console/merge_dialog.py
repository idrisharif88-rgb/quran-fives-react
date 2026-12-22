"""Choose the pull request to merge: oldest first, newer ones locked until it is merged (merge_order.py)."""
import json

from gi.repository import Adw, Gio, GLib, Gtk

from dialogs import make_dialog
from merge_order import HOLD, LOCKED, READY, plan


def _not_yet(parent, number, first):
    dialog = Adw.AlertDialog(heading="Not yet",
                             body=f"#{first} is still open. Please merge it first, then #{number}.")
    dialog.add_response("ok", f"Go to #{first}")
    dialog.set_response_appearance("ok", Adw.ResponseAppearance.SUGGESTED)
    dialog.set_default_response("ok")
    dialog.set_close_response("ok")
    dialog.present(parent)


def _row(parent, pr, state, first):
    number = pr["number"]
    row = Adw.ActionRow(title=f"#{number} · {pr['title']}", title_lines=2, use_markup=False)
    if state == READY:
        row.set_subtitle(pr["headRefName"])
        row.add_prefix(Gtk.CheckButton(active=True, can_target=False, focusable=False, valign=Gtk.Align.CENTER))
        return row
    row.add_css_class("pr-waiting")
    if state == HOLD:
        row.set_subtitle("On hold — draft on GitHub")
        row.add_prefix(Gtk.Image(icon_name="media-playback-pause-symbolic"))
        return row
    row.set_subtitle(f"Merge #{first} first")
    row.add_prefix(Gtk.Image(icon_name="changes-prevent-symbolic"))
    row.set_activatable(True)   # a tap explains why it is locked
    row.connect("activated", lambda _r: _not_yet(parent, number, first))
    return row


def ask_merge(parent, root, on_ok):
    """Opens at once with a spinner, lists the open pull requests (gh, without blocking the window),
    then merges the one whose turn it is.
    gh runs inside the project: started from the desktop icon the console's folder is $HOME,
    where gh finds no repository (that read as "no open pull requests")."""
    dialog = make_dialog("Merge pull request", "Loading pull requests from GitHub…", "Merge")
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
            prs = plan(json.loads(out or "[]"))
        except Exception as e:  # noqa: BLE001
            show(f"Could not list pull requests: {e}")
            return
        if not prs:
            show("No open pull requests.")
            return
        first = next((pr["number"] for pr, state in prs if state == READY), None)
        group = Adw.PreferencesGroup()
        for pr, state in prs:
            group.add(_row(dialog, pr, state, first))
        dialog.set_extra_child(group)
        if first is None:
            dialog.set_body("Everything open is on hold.")
            return
        chosen["n"] = first
        waiting = any(state == LOCKED for _pr, state in prs)
        dialog.set_body(("Oldest first. " if waiting else "") + "The local copy is updated after the merge.")
        dialog.set_response_label("ok", f"Merge #{first}")
        dialog.set_response_enabled("ok", True)

    launcher = Gio.SubprocessLauncher.new(Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_PIPE)
    launcher.set_cwd(str(root))
    try:
        proc = launcher.spawnv(["gh", "pr", "list", "--json", "number,title,headRefName,isDraft", "--limit", "100"])
    except GLib.Error as e:
        show(f"Could not start gh: {e.message}")
        return
    proc.communicate_utf8_async(None, None, got)
