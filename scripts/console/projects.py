"""The apps the console manages. Each keeps its own scripts/deploy.sh inside its own repository."""
import os
from dataclasses import dataclass
from pathlib import Path

from commands import DAFTAR, FIVES

HERE = Path(__file__).resolve().parent
LAST = Path(os.environ.get("XDG_CONFIG_HOME", Path.home() / ".config")) / "quran-fives-console" / "project"


@dataclass(frozen=True)
class Project:
    id: str
    name: str
    root: Path
    groups: list
    flavors: tuple = ()   # Android apps built from this repository, when there is more than one

    @property
    def script(self):
        return str(self.root / "scripts" / "deploy.sh")


def all_projects():
    daftar = Path(os.environ.get("DAFTAR_ROOT", Path.home() / "projects" / "daftar-albaqala"))
    found = [Project("fives", "Quran Fives", HERE.parents[1], FIVES)]
    if daftar.is_dir():
        found.append(Project("daftar", "Daftar", daftar, DAFTAR, ("grocery", "contractor")))
    return found


def last_project():
    try:
        return LAST.read_text().strip()
    except OSError:
        return "fives"


def remember(project_id):
    try:
        LAST.parent.mkdir(parents=True, exist_ok=True)
        LAST.write_text(project_id)
    except OSError:
        pass
