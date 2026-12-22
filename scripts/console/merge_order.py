"""Pull requests merge oldest first (owner, 2026-12-22). A GitHub draft is «on hold»: it cannot be merged
and does not block newer ones. Each app's scripts/deploy.sh repeats the check, so the terminal obeys it too."""

READY, LOCKED, HOLD = "ready", "locked", "hold"


def plan(prs):
    """[(pr, state)] oldest first. Only the oldest that is not on hold is ready."""
    ordered = sorted(prs, key=lambda pr: pr["number"])
    first = next((pr["number"] for pr in ordered if not pr.get("isDraft")), None)
    return [(pr, HOLD if pr.get("isDraft") else READY if pr["number"] == first else LOCKED) for pr in ordered]
