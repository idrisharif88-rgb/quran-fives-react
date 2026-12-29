"""The actions the console offers, per app. Each maps to one `scripts/deploy.sh <id>` command of that app,
except ask="notes", which opens a dialog and runs nothing."""
from dataclasses import dataclass


@dataclass(frozen=True)
class Command:
    id: str
    title: str
    subtitle: str
    icon: str
    steps: int                # number of "▸" sections deploy.sh prints — drives the progress bar
    production: bool = False  # changes the live server or website: confirm first
    done: str = "Finished"
    confirm: str = ""         # what the confirmation says, when it is not a deploy
    ask: str = ""             # "version" | "merge" | "flavor": the console asks for the arguments first; "notes": a dialog only


FIVES = [
    ("Check", [
        Command("health", "Status check", "Server, website, monitoring and repository", "emblem-ok-symbolic", 4, done="Status checked"),
        Command("test", "Tests and build", "App tests, server tests and a production build", "system-run-symbolic", 3, done="Tests finished"),
        Command("prayer", "Prayer times check", "Today in Sanaa: the app beside taqwimalsayegh.com", "alarm-symbolic", 1, done="Prayer times agree"),
        Command("logs", "Server log", "Recent lines from the server process", "utilities-terminal-symbolic", 1, done="Log loaded"),
    ]),
    ("Deploy", [
        Command("server", "Deploy server", "Upload, install, restart and verify", "network-server-symbolic", 2, True, "Server deployed"),
        Command("web", "Deploy website", "Build, upload and verify — after the server", "web-browser-symbolic", 3, True, "Website deployed"),
        Command("release", "Deploy everything", "Server first, then the website", "send-to-symbolic", 5, True, "Release deployed"),
        Command("restart", "Restart server", "The whole droplet; every service is checked after", "system-reboot-symbolic", 4, True, "Server restarted",
                confirm="Fives, Daftar and everything else on the server go offline for a minute or two. Choose a quiet hour."),
    ]),
    ("Release", [
        Command("version", "New version", "Set versionCode and versionName, open its pull request", "software-update-available-symbolic", 2, done="Version pull request opened", ask="version"),
        Command("merge", "Merge pull request", "Merge on GitHub, then update local main", "object-select-symbolic", 2, done="Pull request merged", ask="merge"),
        Command("apk", "Prepare Android release", "Build, sync and open Android Studio to sign", "package-x-generic-symbolic", 1, done="Android Studio opened"),
        Command("notes", "What's new", "Arabic text for Google Play: read, copy, mark as uploaded", "edit-copy-symbolic", 0, ask="notes"),
    ]),
    ("Device and code", [
        Command("phone", "Install on phone", "Test build on the connected phone, data kept", "phone-symbolic", 1, done="Installed on phone"),
        Command("pull", "Sync from GitHub", "Update main and install dependencies", "folder-download-symbolic", 2, done="Local copy up to date"),
    ]),
]


# Daftar: the droplet pulls master itself; two Play apps (grocery, contractor) chosen per action
DAFTAR = [
    ("Check", [
        Command("health", "Status check", "Server, website and repository", "emblem-ok-symbolic", 3, done="Status checked"),
        Command("test", "Tests and build", "App tests, server tests and a production build", "system-run-symbolic", 3, done="Tests finished"),
        Command("logs", "Server log", "Recent lines from daftar-api", "utilities-terminal-symbolic", 1, done="Log loaded"),
        Command("backup", "Backup status", "Read-only: backup jobs and newest database dump", "drive-harddisk-symbolic", 2, done="Backup checked"),
    ]),
    ("Deploy", [
        Command("server", "Deploy server", "Server pulls GitHub master, restarts, verified", "network-server-symbolic", 2, True, "Server deployed"),
        Command("web", "Deploy website", "Build here, upload and verify — after the server", "web-browser-symbolic", 3, True, "Website deployed"),
        Command("release", "Deploy everything", "Server first, then the website", "send-to-symbolic", 5, True, "Release deployed"),
    ]),
    ("Release", [
        Command("version", "New version", "Grocery or contractor: code and name, then its pull request", "software-update-available-symbolic", 2, done="Version pull request opened", ask="version"),
        Command("merge", "Merge pull request", "Merge on GitHub, then update local master", "object-select-symbolic", 2, done="Pull request merged", ask="merge"),
        Command("apk", "Prepare Android release", "Grocery or contractor: build, sync, open Android Studio", "package-x-generic-symbolic", 1, done="Android Studio opened", ask="flavor"),
    ]),
    ("Device and code", [
        Command("phone", "Install on phone", "Over the real app, data kept", "phone-symbolic", 1, done="Installed on phone"),
        Command("pull", "Sync from GitHub", "Update master and install dependencies", "folder-download-symbolic", 2, done="Local copy up to date"),
    ]),
]
