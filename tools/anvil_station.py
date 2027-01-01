#!/usr/bin/env python3
"""Station runner for this project.

Producing stations (spec-writer, test-writer, builder) deliver work prepared by the developer in
ANVIL_HANDOFF. They never judge it. Every other station, reviewers included, is a fresh session
started by claude_station.py that sees only its packet and the repository.
After a loopback the builder waits for a new delivery: touch ANVIL_HANDOFF_STATE/next.
"""
import os, shutil, subprocess, sys, time
from pathlib import Path

packet, output = map(Path, sys.argv[1:3])
station = packet.read_text().splitlines()[0].split(":", 1)[1].strip()
if station not in {"spec-writer", "test-writer", "builder"}:
    os.environ["ANVIL_PROJECT_ROOT"] = str(Path.cwd())
    sys.exit(subprocess.call([sys.executable, str(Path(__file__).with_name("claude_station.py")), *sys.argv[1:3]]))

source, state, order = Path(os.environ["ANVIL_HANDOFF"]), Path(os.environ["ANVIL_HANDOFF_STATE"]), output.parent.name
state.mkdir(parents=True, exist_ok=True)
seen, ready = state / station, state / "next"
if station == "builder" and seen.exists():
    deadline = time.time() + 6600
    while not ready.exists():
        if time.time() > deadline:
            sys.exit("no new delivery from the developer")
        time.sleep(2)
    ready.unlink()
seen.touch()


def take(*names):
    for name in names:
        src, dst = source / name, Path(name)
        if src.is_dir():
            shutil.rmtree(dst, ignore_errors=True)
            shutil.copytree(src, dst)
        else:
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)


if station == "spec-writer":
    shutil.copy2(source / f"work-orders/{order}.craft.json", output.parent / "craft.json")
    report = "The spec was written and approved before this run and is unchanged. Delivered the craft plan."
elif station == "test-writer":
    take("tests")
    shutil.copy2(source / f"work-orders/{order}.journey.json", Path(f"tests/{order}.journey.json"))
    report = "Delivered tests/ and the interaction journey. The product was not in the tree yet, so they fail here."
else:
    take("src", "public", "build.mjs")
    report = (source / "work-orders" / f"{order}.report.md").read_text()
output.write_text(report + "\n")
