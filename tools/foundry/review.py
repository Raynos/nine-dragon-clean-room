"""Compare a moving art branch to the last human review. Reads Git objects only."""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from csv import writer
from io import BytesIO, StringIO
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
from zipfile import BadZipFile, ZipFile

HERE = Path(__file__).resolve().parent
REPORT = HERE.parents[1] / "docs/v2/astra"
ROOT = "art/nine-dragon-catalogue/"
TREE = "https://github.com/Raynos/nine-dragon-clean-room/tree/"
PORTABLE = {"portable_glb", "portable_bundle"}
TIER = re.compile(r"(?:^|[._\s-])(?:lod[._\s-]?[0-3]|near|mid|low|hero|far|high|mobile|desktop)(?=$|[._\s-])")


def git(*args):
    return subprocess.check_output(["git", *args], cwd=HERE, text=True).rstrip("\n")


def read(ref, path):
    return json.loads(git("show", ref + ":" + ROOT + path))


def tree(ref, mode):
    listing = git("ls-tree", "--full-tree", "-z", mode, ref + ":" + ROOT + "packs")
    for row in filter(None, listing.split("\0")):
        meta, path = row.split("\t", 1)
        yield path, meta.split()[-1]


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
        self.trees = dict(tree(self.ref, "-d"))
        self.missing = set(self.by_pack) - set(self.packs)
        # A producer can publish a new folder before updating the index.
        # Compare actual blobs so those changes surface even between handoffs.
        blobs = {ROOT + "packs/" + path: blob for path, blob in tree(self.ref, "-r")}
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

    def check_handoff(self):
        incomplete = self.stale | self.missing | (self.trees.keys() ^ self.packs.keys())
        if incomplete:
            raise SystemExit(f"Incomplete handoff at {self.ref[:8]}: {', '.join(sorted(incomplete))}")


def zip_glbs(raw):
    with ZipFile(BytesIO(raw)) as archive:
        for entry in archive.infolist():
            if entry.is_dir():
                continue
            member = PurePosixPath(entry.filename)
            if member.suffix.lower() == ".glb":
                yield member
            elif member.suffix.lower() == ".zip":
                yield from zip_glbs(archive.read(entry))


def portable_inventory(snapshot):
    """Count each GLB occurrence, including identically named entries from different archives."""
    snapshot.check_handoff()
    inventory = {}
    with subprocess.Popen(["git", "cat-file", "--batch"], cwd=HERE,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE) as batch:
        for slug, files in snapshot.pins.items():
            members = []
            for path, blob in files.items():
                artifact = PurePosixPath(path)
                if artifact.suffix.lower() == ".glb":
                    members.append(artifact)
                    continue
                if artifact.suffix.lower() != ".zip":
                    raise SystemExit(f"Unknown portable format: {path}")
                batch.stdin.write(blob.encode("ascii") + b"\n")
                batch.stdin.flush()
                header = batch.stdout.readline().split()
                if len(header) != 3 or header[:2] != [blob.encode("ascii"), b"blob"]:
                    raise SystemExit(f"Cannot read pinned blob for {path}")
                size = int(header[2])
                raw = batch.stdout.read(size)
                if len(raw) != size or batch.stdout.read(1) != b"\n":
                    raise SystemExit(f"Incomplete pinned blob for {path}")
                try:
                    members.extend(zip_glbs(raw))
                except BadZipFile as err:
                    raise SystemExit(f"Invalid ZIP for {path}: {err}") from err
            groups = {TIER.sub("", member.stem.lower()).strip("._- ") for member in members}
            inventory[slug] = (len(members), len(groups))
        batch.stdin.close()
        if batch.wait() != 0:
            raise SystemExit("Git could not read the pinned handoff")
    return inventory


def counts(snapshot, inventory):
    portable_targets = sum(len(snapshot.by_pack.get(slug, ())) for slug, files in snapshot.pins.items() if files)
    glb_targets = sum(len(snapshot.by_pack.get(slug, ())) for slug, (entries, _) in inventory.items() if entries)
    return {
        "Catalogue targets": len(snapshot.targets),
        "Indexed packs": len(snapshot.packs),
        "Packs with pinned portable files": sum(bool(files) for files in snapshot.pins.values()),
        "Packs with pinned portable GLBs": sum(bool(entries) for entries, _ in inventory.values()),
        "GLB entries in pinned portable deliveries": sum(entries for entries, _ in inventory.values()),
        "Estimated groups by pack and normalized basename": sum(groups for _, groups in inventory.values()),
        "Targets linked to packs with pinned portable files": portable_targets,
        "Targets linked to packs with pinned portable GLBs": glb_targets,
        "Targets linked to packs with source or other handoff only": len(snapshot.targets) - portable_targets,
    }


def decision(decisions, key):
    return decisions.get(key, ("Unreviewed", ""))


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
        previous = " · ".join(filter(None, decision(decisions, key)))
        print(f"{kind} | {key} | {a} -> {b} | {previous}")
    for slug in sorted((new.trees.keys() | old.trees.keys()) - new.by_pack.keys() - old.by_pack.keys()):
        if new.trees.get(slug) != old.trees.get(slug):
            print(f"unmapped folder changed | {slug}")
            count["unmapped folder"] += 1
    for slug in sorted(new.missing | new.stale | (new.trees.keys() - new.packs.keys())):
        print(f"wait for current handoff | {slug}")
    print(dict(count) if count else "No changes to targets or packs.")


def documents(snapshot, decisions, selected):
    inventory = portable_inventory(snapshot)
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

    totals = counts(snapshot, inventory)
    stats = Counter(decisions[a["id"]][0] for a in signature)
    selection_names = defaultdict(list)
    for name, spec in selected.items():
        selection_names[spec["target"]].append(name)
    ref = snapshot.ref
    url = TREE + ref + "/" + ROOT
    rows = [
        "# Foundry review by location", "",
        f"[Art {ref[:8]}]({url}) · [Visual comparisons](../../plans/NINE-DRAGON-CITY-SAGA/2026-12-20-codex-foundry-PLAN.md) · "
        "[All targets](FOUNDRY-TARGETS.csv) · [All packs](FOUNDRY-PACKS.csv) · "
        "[Exact selections](../../../tools/foundry/selection.json)", "",
        "## What the handoff contains", "",
        "| Measure | Count |", "| --- | ---: |",
        *[f"| {label} | {value:,} |" for label, value in totals.items()],
        f"| Targets with a recorded choice | {len(decisions):,} |",
        f"| Targets marked Unreviewed | {len(snapshot.targets) - len(decisions):,} |",
        f"| Compact models selected for the game | {len(selected):,} |", "",
        "The GLB count uses the handoff's pinned portable files, including each occurrence in a ZIP. "
        "It counts filenames, so previews, variants, bundled scenes and pinned overrides can each contribute entries. "
        "Grouping by pack and basename strips common distance and platform tags. "
        "Different objects can share a name, and related parts can have different names. "
        "A target's link only establishes availability for its whole kit. Inspect the specific object and its placement before use.", "",
        "The artist’s hourly report tracks production activity. The counts above cover one pinned handoff.", "",
        "## Levels 1–6 review", "",
        f"Of {len(signature)} district signatures, {len(signature) - stats['Source']} point to a pack with a pinned portable file.", "",
        "**Use** means an individual model is in the game. **Keep** preserves the current design. "
        "**Next** names a worthwhile in-game comparison. **Hold** identifies a specific obstacle. "
        "**Source** means there is no current portable model in the handoff. **Unreviewed** marks a target without a recorded choice. "
        "Only the illustrated comparisons document an in-game review.", "",
        f"The {len(selected)} selected models cover {len(active)} briefs, including "
        f"{stats['Use']} district signatures and {len(active-required)} shared targets. "
        "One brief can supply several models, such as the egret and camellia planters. "
        "The following counts cover district signatures. "
        f"The review keeps the existing design for {stats['Keep']}, nominates {stats['Next']} for camera comparisons, "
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
    rows.extend(["Update the [decision list](../../../tools/foundry/decisions.json) and regenerate with "
                 "`python3 tools/foundry/review.py --write`. Run without arguments after fetching art to compare new versions "
                 "and show previous choices. Use `--counts --from-ref <earlier-pin> --ref <later-pin>` to compare deliveries.", ""])
    out = StringIO()
    csv = writer(out, lineterminator="\n")
    csv.writerow(["pack", "tree", "portable files", "GLB entries", "estimated GLB name groups", "catalogue targets",
                  "signature targets", "selected models", "scope", "source"])
    for slug in sorted(snapshot.packs):
        ids = set(snapshot.by_pack.get(slug, ()))
        present = [name for key in sorted(ids) for name in selection_names.get(key, [])]
        review = [k for k in sorted(ids) if k in required]
        entries, groups = inventory[slug]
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
        csv.writerow([slug, snapshot.trees[slug], len(snapshot.pins[slug]), entries, groups, len(ids), " / ".join(review),
                      " / ".join(present), scope, url + "packs/" + slug])

    targets = StringIO()
    csv = writer(targets, lineterminator="\n")
    csv.writerow(["target ID", "name", "category", "districts", "priority", "type", "pack", "delivery mode",
                  "portable files in pack", "GLB entries in pack", "decision", "reason", "selected models", "source"])
    for key, target in sorted(snapshot.targets.items()):
        slug = pack(target)
        state, why = decision(decisions, key)
        csv.writerow([key, target["name"], target["category"], " / ".join(target["districts"]), target["priority"], target["type"],
                      slug, snapshot.packs[slug]["deliveryMode"], len(snapshot.pins[slug]), inventory[slug][0],
                      state, why, " / ".join(selection_names.get(key, [])), url + "packs/" + slug])
    return {"FOUNDRY-INDEX.md": "\n".join(rows), "FOUNDRY-PACKS.csv": out.getvalue(), "FOUNDRY-TARGETS.csv": targets.getvalue()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="origin/art", help="fetched branch or pin to compare")
    parser.add_argument("--from-ref", help="override the last review for a one-off comparison")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--write", action="store_true", help="regenerate reports for the reviewed pin only")
    modes.add_argument("--check", action="store_true", help="verify the reviewed pin, selections and reports")
    modes.add_argument("--counts", action="store_true", help="count pinned portable deliveries for --ref and optionally --from-ref")
    args = parser.parse_args()
    if args.counts:
        refs = [args.from_ref, args.ref] if args.from_ref else [args.ref]
        for ref in refs:
            snapshot = Snapshot(ref)
            print(f"Art {snapshot.ref[:8]}")
            for label, value in counts(snapshot, portable_inventory(snapshot)).items():
                print(f"{value:>6,}  {label}")
        return
    ledger = json.loads((HERE / "decisions.json").read_text())
    if not args.write and not args.check:
        changes(Snapshot(args.from_ref or ledger["reviewed"]), Snapshot(args.ref), ledger["decisions"])
        return
    selected = json.loads((HERE / "selection.json").read_text())
    for name, data in documents(Snapshot(ledger["reviewed"]), ledger["decisions"], selected).items():
        path = REPORT / name
        if args.write:
            path.write_text(data, encoding="utf-8")
        elif not path.is_file() or path.read_text(encoding="utf-8") != data:
            raise SystemExit(f"Stale or missing {name}. Regenerate with --write.")
        print(name, "OK")


if __name__ == "__main__":
    main()
