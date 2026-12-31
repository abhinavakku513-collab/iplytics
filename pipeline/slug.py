"""Short names for web addresses and data files. src/route.js has the same two functions."""

import re
import unicodedata

SHARDS = 48


def slug(name):
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", plain.replace("'", "")).strip("-")


def shard(name):
    """Which of the player files a player is in."""
    return sum(ord(c) for c in slug(name)) % SHARDS
