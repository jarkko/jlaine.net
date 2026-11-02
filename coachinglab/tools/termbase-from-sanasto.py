#!/usr/bin/env python3
"""Generate docs/design/termbase.tsv from sanasto.tsv (the vocabulary source).

sanasto.tsv is the one home for terms. This keeps the kit's termbase in step:
id, fi, en and definition are copied; banned_fi becomes the forbid regex;
status, synonyms and register go into the note. Run from coachinglab/:

    python3 tools/termbase-from-sanasto.py && node tools/ds/ds.mjs terms

With --stdout it prints the termbase instead (kit [termbase].generate).
"""
import csv
import re
import sys

SRC = "sanasto.tsv"
OUT = "docs/design/termbase.tsv"


def forbid_regex(banned: str) -> str:
    terms = [t.strip() for t in banned.split(";") if t.strip()]
    # RE2-safe: escaped literals, word boundaries, no lookaround.
    return "|".join(r"\b" + re.escape(t).replace(r"\ ", r"\s+") + r"\b" for t in terms)


def main() -> int:
    with open(SRC, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    stdout = "--stdout" in sys.argv
    with (sys.stdout if stdout else open(OUT, "w", newline="", encoding="utf-8")) as f:
        def w(cells):
            f.write("\t".join(re.sub(r"[\t\r\n]+", " ", c) for c in cells) + "\n")
        w(["id", "fi", "en", "definition", "forbid", "note"])
        for r in rows:
            note = "; ".join(
                p
                for p in (
                    f"status: {r['status']}" if r.get("status") else "",
                    f"synonyms: {r['synonyms_fi']}" if r.get("synonyms_fi") else "",
                    f"register: {r['register']}" if r.get("register") else "",
                    "generated from sanasto.tsv; edit there",
                )
                if p
            )
            w([r["id"], r["fi"], r["en"], r["definition"],
               forbid_regex(r.get("banned_fi", "")), note])
    if not stdout:
        print(f"{OUT}: {len(rows)} terms from {SRC}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
