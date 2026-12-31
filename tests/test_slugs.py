import json
from collections import Counter
from pathlib import Path

import pytest

from pipeline.slug import slug

NAMES = Path(__file__).resolve().parent.parent / "src" / "data" / "player_names.json"


@pytest.mark.skipif(not NAMES.exists(), reason="no saved data")
def test_every_player_has_their_own_address():
    counts = Counter(slug(n) for n in json.loads(NAMES.read_text(encoding="utf-8")))
    assert [s for s, n in counts.items() if n > 1] == []
