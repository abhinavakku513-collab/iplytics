"""Checks the saved data against results that are on the public record."""

import json
from pathlib import Path

import pytest

DATA = Path(__file__).resolve().parent.parent / "src" / "data"
CHAMPIONS = {
    2008: "Rajasthan Royals", 2009: "Deccan Chargers", 2010: "Chennai Super Kings", 2011: "Chennai Super Kings",
    2012: "Kolkata Knight Riders", 2013: "Mumbai Indians", 2014: "Kolkata Knight Riders", 2015: "Mumbai Indians",
    2016: "Sunrisers Hyderabad", 2017: "Mumbai Indians", 2018: "Chennai Super Kings", 2019: "Mumbai Indians",
    2020: "Mumbai Indians", 2021: "Chennai Super Kings", 2022: "Gujarat Titans", 2023: "Chennai Super Kings",
    2024: "Kolkata Knight Riders", 2025: "Royal Challengers Bengaluru",
}
TOP_SCORERS = {2008: 616, 2011: 608, 2012: 733, 2013: 733, 2016: 973, 2018: 735, 2022: 863, 2023: 890, 2024: 741, 2025: 759}
TOP_WICKETS = {2008: 22, 2011: 28, 2013: 32, 2020: 30, 2021: 32}

pytestmark = pytest.mark.skipif(not (DATA / "stats.json").exists(), reason="no saved data")


def test_known_results():
    seasons = {s["season"]: s for s in json.loads((DATA / "stats.json").read_text(encoding="utf-8"))["seasons"]}
    assert {y: seasons[y]["champion"] for y in CHAMPIONS} == CHAMPIONS
    assert {y: seasons[y]["top_batsman"]["runs"] for y in TOP_SCORERS} == TOP_SCORERS
    assert {y: seasons[y]["top_bowler"]["wickets"] for y in TOP_WICKETS} == TOP_WICKETS


def test_known_points_tables():
    """Points and net run rates from the official tables."""
    seasons = json.loads((DATA / "seasons.json").read_text(encoding="utf-8"))
    table = {r[0]: (r[5], r[6]) for r in seasons["2024"]["table"]}
    assert table["Kolkata Knight Riders"] == (20, 1.428)
    assert table["Sunrisers Hyderabad"] == (17, 0.414)
    assert table["Rajasthan Royals"] == (17, 0.273)
    assert seasons["2025"]["table"][0][0] == "Punjab Kings" and seasons["2025"]["table"][0][5] == 19


def test_known_partnerships():
    p = json.loads((DATA / "partnerships.json").read_text(encoding="utf-8"))
    first = dict(zip(p["columns"], p["rows"][0]))
    assert (first["a"], first["b"], first["runs"], first["date"]) == ("V Kohli", "AB de Villiers", 229, "2016-05-14")
    assert any(r[2] == 210 and r[5] and {r[0], r[1]} == {"Q de Kock", "KL Rahul"} for r in p["rows"])


def test_greatest_escape_is_in_the_list():
    """Kolkata needed 28 from the last five balls on 9 April 2023, and Rinku Singh hit five sixes."""
    escapes = json.loads((DATA / "impact.json").read_text(encoding="utf-8"))["comebacks"]
    assert any(r[1] == "Kolkata Knight Riders" and r[-1] == "2023-04-09" for r in escapes[:5])
