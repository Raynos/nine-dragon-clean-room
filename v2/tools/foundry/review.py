"""Compare a moving art branch to the last human review. Reads Git objects only."""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from csv import writer
from io import StringIO
import json
from pathlib import Path
import subprocess

HERE = Path(__file__).resolve().parent
REPORT = HERE.parents[2] / "docs/v2/astra"
ROOT = "art/nine-dragon-catalogue/"
TREE = "https://github.com/Raynos/nine-dragon-clean-room/tree/"
PORTABLE = {"portable_glb", "portable_bundle"}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=HERE, text=True).rstrip("\n")


def read(ref, path):
    return json.loads(git("show", ref + ":" + ROOT + path))


def pack(asset):
    return asset["source"].split("/packs/")[-1].rstrip("/")


class Snapshot:
    def __init__(self, ref):
        self.ref = git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}")
        cat = read(self.ref, "catalogue.json")
        handoff = read(self.ref, "handoff-index.json")
        self.districts = [d["name"] for d in cat["districts"][:6]]
        self.targets = {a["id"]: a for a in cat["assets"]}
        self.packs = {p["packId"]: p for p in handoff["packs"]}
        self.by_pack = defaultdict(list)
        for key, target in self.targets.items():
            self.by_pack[pack(target)].append(key)
        self.trees = {}
        for row in git("ls-tree", "--full-tree", "-d", self.ref + ":" + ROOT + "packs").splitlines():
            meta, folder = row.split("\t", 1)
            self.trees[folder] = meta.split()[-1]
        self.missing = set(self.by_pack) - set(self.packs)
        # A producer can publish a new folder before updating the index.
        # Compare actual blobs so those changes surface even between handoffs.
        blobs = {}
        for row in git("ls-tree", "--full-tree", "-r", self.ref + ":" + ROOT + "packs").splitlines():
            meta, path = row.split("\t", 1)
            blobs[ROOT + "packs/" + path] = meta.split()[-1]
        self.pins = {}
        self.stale = set()
        for slug, record in self.packs.items():
            files = record["pinnedArtifacts"]
            self.pins[slug] = {f["path"]: f["blobSha"] for f in files if f["kind"] in PORTABLE}
            if any(blobs.get(f["path"]) != f["blobSha"] for f in files):
                self.stale.add(slug)

    def signatures(self):
        return [a for a in self.targets.values() if a["category"] == "District signature"
                and set(a["districts"]).intersection(self.districts)]


def changes(old, new, decisions):
    print(f"Review {old.ref[:10]} -> {new.ref[:10]}")
    count = Counter()
    for key in sorted(old.targets.keys() | new.targets.keys()):
        before, after = old.targets.get(key), new.targets.get(key)
        a, b = pack(before) if before else None, pack(after) if after else None
        if a != b:
            kind = "new target" if not a else "removed" if not b else "replacement"
        elif old.pins.get(a) != new.pins.get(b):
            kind = "new version or variant"
        elif old.trees.get(a) != new.trees.get(b):
            kind = "pack contents changed"
        elif before != after:
            kind = "catalogue edit"
        else:
            continue
        count[kind] += 1
        previous = " · ".join(decisions.get(key, ["Unreviewed"]))
        print(f"{kind} | {key} | {a} -> {b} | {previous}")
    for slug in sorted((new.trees.keys() | old.trees.keys()) - new.by_pack.keys() - old.by_pack.keys()):
        if new.trees.get(slug) != old.trees.get(slug):
            print(f"unmapped folder changed | {slug}")
            count["unmapped folder"] += 1
    for slug in sorted(new.missing | new.stale | (new.trees.keys() - new.packs.keys())):
        print(f"wait for current handoff | {slug}")
    print(dict(count) if count else "No changes to targets or packs.")


def documents(snapshot, decisions, selected):
    if snapshot.stale or snapshot.missing:
        raise SystemExit(f"Review pin has incomplete handoff data: {snapshot.stale | snapshot.missing}")
    signature = snapshot.signatures()
    required = {a["id"] for a in signature}
    active = {s["target"] for s in selected.values()}
    adopted = {k for k, (status, _) in decisions.items() if status == "Use"}
    if active != adopted:
        raise SystemExit(f"Decision and runtime disagree: {active ^ adopted}")
    if required - decisions.keys() or decisions.keys() - snapshot.targets.keys():
        raise SystemExit("Cover each signature and use current catalogue IDs")
    for name, spec in selected.items():
        path = ROOT + spec["member"].split("!")[0]
        slug = pack(snapshot.targets[spec["target"]])
        blob = git("rev-parse", spec["ref"] + ":" + path)
        if snapshot.pins.get(slug, {}).get(path) != blob:
            raise SystemExit(f"{name} differs from the handoff. Recheck the replacement before advancing the review.")
    for k, (state, why) in decisions.items():
        if not why or state not in {"Use", "Keep", "Next", "Hold", "Source"}:
            raise SystemExit(f"Missing decision for {k}")
        if k in required and (state == "Source") == bool(snapshot.pins[pack(snapshot.targets[k])]):
            raise SystemExit(f"Portable status changed for {k}")

    stats = Counter(decisions[a["id"]][0] for a in signature)
    ref = snapshot.ref
    url = TREE + ref + "/" + ROOT
    rows = [
        "# Foundry review by location", "",
        f"[Art {ref[:8]}]({url}) · [Visual comparisons](FOUNDRY.md) · [All packs](FOUNDRY-PACKS.csv) · "
        "[Exact selections](../../../v2/tools/foundry/selection.json)", "",
        f"The catalogue has {len(snapshot.targets):,} targets across {len(snapshot.packs)} packs. "
        f"Of {len(signature)} district signatures, {len(signature) - stats['Source']} point to a pack with a pinned portable file. "
        "A portable pack can include many objects or a complete display. Inspect the root before placing anything.", "",
        "**Use** means an individual model is in the game. **Keep** preserves the current design. "
        "**Next** names a worthwhile in-game comparison. **Hold** identifies a specific obstacle. "
        "**Source** means there is no current portable model in the handoff. Only the illustrated comparisons document an in-game review.", "",
        f"This pass places {stats['Use']} signatures and {len(active-required)} shared pieces in the game. "
        f"It keeps the existing design for {stats['Keep']}, nominates {stats['Next']} for camera comparisons, "
        f"holds {stats['Hold']} for specific changes and flags {stats['Source']} for source review. "
        "The older chessboard, telephone and night desk have separate adaptations.", "",
    ]
    for district in [*snapshot.districts, "Shared models"]:
        group = [a for a in signature if district in a["districts"]] if district in snapshot.districts else [
            snapshot.targets[k] for k in decisions if k not in required]
        rows.extend([f"## {district}", "", "| Object and source | Decision | Reason |", "| --- | --- | --- |"])
        for a in group:
            state, why = decisions[a["id"]]
            rows.append(f"| [{a['name'].capitalize()}]({url}packs/{pack(a)}) | {state} | {why} |")
        rows.append("")
    rows.extend(["Update the [decision list](../../../v2/tools/foundry/decisions.json) and regenerate with "
                 "`python3 v2/tools/foundry/review.py --write`. Run without arguments after fetching art to compare new versions.", ""])
    out = StringIO()
    csv = writer(out, lineterminator="\n")
    csv.writerow(["pack", "tree", "portable files", "signature targets", "selected models", "scope", "source"])
    for slug in sorted(snapshot.packs):
        ids = set(snapshot.by_pack[slug])
        present = [name for name, spec in selected.items() if spec["target"] in ids]
        review = [k for k in sorted(ids) if k in required]
        if present:
            scope = "selected pieces"
        elif review:
            scope = "see location decisions"
        elif not snapshot.pins[slug]:
            scope = "source or materials only"
        elif not ids:
            scope = "no catalogue mapping"
        elif any(set(snapshot.targets[k]["districts"]).intersection(snapshot.districts)
                 or any(d.startswith("All districts") for d in snapshot.targets[k]["districts"]) for k in ids):
            scope = "shared inventory"
        else:
            scope = "later district"
        csv.writerow([slug, snapshot.trees[slug], len(snapshot.pins[slug]), " / ".join(review),
                      " / ".join(present), scope, url + "packs/" + slug])
    return {"FOUNDRY-INDEX.md": "\n".join(rows), "FOUNDRY-PACKS.csv": out.getvalue()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="origin/art", help="fetched branch or pin to compare")
    parser.add_argument("--from-ref", help="override the last review for a one-off comparison")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--write", action="store_true", help="regenerate reports for the reviewed pin only")
    modes.add_argument("--check", action="store_true", help="verify the reviewed pin, selections and reports")
    args = parser.parse_args()
    ledger = json.loads((HERE / "decisions.json").read_text())
    if not args.write and not args.check:
        changes(Snapshot(args.from_ref or ledger["reviewed"]), Snapshot(args.ref), ledger["decisions"])
        return
    selected = json.loads((HERE / "selection.json").read_text())
    for name, data in documents(Snapshot(ledger["reviewed"]), ledger["decisions"], selected).items():
        path = REPORT / name
        if args.write:
            path.write_text(data, encoding="utf-8")
        elif path.read_text(encoding="utf-8") != data:
            raise SystemExit(f"Stale {name}")
        print(name, "OK")


if __name__ == "__main__":
    main()
