"""Downloads IPL scorecards, rebuilds every number and saves it for the site.

    python -m pipeline.update                 download the latest data
    python -m pipeline.update --zip FILE      use a file you already have
"""

import argparse
import hashlib
import json
import sys
import tempfile
import urllib.request
from datetime import date, datetime, timezone
from pathlib import Path

from . import checks, details, impact, model, parse, scorecards, stats, style, winchance
from .slug import SHARDS, shard, slug

URL = "https://cricsheet.org/downloads/ipl_json.zip"
OUT = Path(__file__).resolve().parent.parent / "src" / "data"
RECHECK_DAYS = 28


def save(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def load(path):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else None


def code_version():
    """Changes whenever the pipeline's code does, so that saved numbers never come from older code."""
    code = b"".join(p.read_bytes().replace(b"\r\n", b"\n") for p in sorted(Path(__file__).parent.glob("*.py")))
    return hashlib.sha256(code).hexdigest()[:12]


def download(folder):
    target = Path(folder) / "ipl_json.zip"
    request = urllib.request.Request(URL, headers={"User-Agent": "IPLytics (github.com/abhinavakku513-collab/iplytics)"})
    with urllib.request.urlopen(request, timeout=120) as reply:
        target.write_bytes(reply.read())
    return target


def save_pages(out, matches, new_stats, new_players):
    """Everything behind the match, player, team, season, ground and record pages."""
    finished = [s["season"] for s in new_stats["seasons"] if s["champion"]]
    chance, levels = winchance.build(matches, finished)
    names = stats.latest_names(matches)
    save(out / "winchance.json", chance)
    save(out / "matches.json", details.match_list(matches))
    save(out / "team_details.json", details.team_details(matches))
    save(out / "seasons.json", scorecards.seasons(matches, new_stats))
    save(out / "grounds.json", scorecards.grounds(matches))
    save(out / "records.json", scorecards.records(matches))
    winners, in_match, impact_pages = impact.build(matches, levels, chance)
    save(out / "impact.json", winners)
    save(out / "league.json", scorecards.league(matches))
    save(out / "tracks.json", scorecards.tracks(matches))
    figures = style.stages(matches)
    save(out / "stages.json", style.stage_lists(matches, figures))
    together, partners = style.partnerships(matches)
    save(out / "partnerships.json", together)
    alike = {"traits": style.TRAITS, "test": style.recognised(matches)}
    save(out / "alike.json", alike)
    closest = style.similar(matches)
    usual = {kind: {names.get(p, p): rows for p, rows in people.items()} for kind, people in figures.items()}

    (out / "cards").mkdir(exist_ok=True)
    for season, cards in scorecards.season_cards(matches, levels, in_match).items():
        save(out / "cards" / f"{season}.json", cards)

    # Players are split over several small files, so opening one page does not load everyone.
    pages, faced = details.profiles(matches), scorecards.duels(matches)
    bowled = {}
    for batter, rows in faced.items():
        for bowler, n in rows.items():
            bowled.setdefault(bowler, []).append([batter, *n])
    career = {kind: {r[0]: r for r in new_players["tables"]["all"][kind]} for kind in ("batting", "bowling")}
    shards = [{} for _ in range(SHARDS)]
    for name, page in pages.items():
        page["bat"], page["bowl"] = career["batting"].get(name), career["bowling"].get(name)
        page["faced"] = sorted(([b, *n] for b, n in faced.get(name, {}).items()), key=lambda r: (-r[2], r[0]))
        page["top_victims"] = sorted(bowled.get(name, []), key=lambda r: (-r[3], r[1], r[0]))[:6]
        page["impact"], page["partners"] = impact_pages.get(name), partners.get(name, [])
        page["alike"] = {kind: people[name] for kind, people in closest.items() if name in people}
        # Runs an ordinary player would have made, or let go, from the same balls in the same seasons.
        page["usual"] = {kind: [r[3] for r in people[name]] for kind, people in usual.items() if name in people}
        shards[shard(name)][slug(name)] = {"name": name, **page}
    (out / "players").mkdir(exist_ok=True)
    for n, pages_here in enumerate(shards):
        save(out / "players" / f"{n}.json", pages_here)
    save(out / "player_names.json", sorted(pages))


def run(zip_path, out=OUT, today=None):
    """Returns 0 when the saved data is good, 1 when the new data was refused."""
    today = today or datetime.now(timezone.utc).date()
    matches = parse.read_zip(zip_path)
    if not matches:
        print("No matches in the file. Nothing was changed.")
        return 1
    new_stats, new_players = stats.build(matches)
    new_model = model.build(matches)
    old = load(out / "stats.json")

    bad = checks.problems(new_stats, new_players, new_model, old)
    if bad:
        print("The new data was refused. Nothing was changed.")
        for line in bad:
            print(f"::error::{line}")
        return 1
    for line in checks.new_team_notes(new_stats, old):
        print(f"::warning::{line}")

    # The check date is saved about once a month even without new matches. It is shown on the site, and
    # GitHub switches off scheduled jobs in public repositories that see no commits for 60 days.
    checked = old["meta"]["checked"] if old else None
    unchanged = old and {k: v for k, v in old["meta"].items() if k not in ("checked", "code")} == new_stats["meta"] and \
        {k: v for k, v in old.items() if k != "meta"} == {k: v for k, v in json.loads(json.dumps(new_stats)).items() if k != "meta"}
    complete = all((out / f"{n}.json").exists() for n in ("matches", "winchance", "records", "impact", "league", "tracks", "stages", "partnerships", "alike", "players/0"))
    complete = complete and bool(old) and old["meta"].get("code") == code_version()
    if unchanged and complete and (today - date.fromisoformat(checked)).days < RECHECK_DAYS:
        print(f"No new matches since {new_stats['meta']['last_match']}.")
        return 0
    new_stats["meta"]["checked"] = today.isoformat()
    new_stats["meta"]["code"] = code_version()
    out.mkdir(parents=True, exist_ok=True)
    save(out / "stats.json", new_stats)
    save(out / "players.json", new_players)
    save(out / "model.json", new_model)
    save_pages(out, matches, new_stats, new_players)
    m = new_stats["meta"]
    print(f"Saved {m['matches']} matches, {m['players']} players, {m['first_season']} to {m['last_match']}.")
    print(f"Model test: {new_model['test']}")
    return 0


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--zip", type=Path)
    args = parser.parse_args()
    if args.zip:
        return run(args.zip)
    with tempfile.TemporaryDirectory() as folder:
        return run(download(folder))


if __name__ == "__main__":
    sys.exit(main())
