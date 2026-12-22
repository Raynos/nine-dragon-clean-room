#!/usr/bin/env python3
"""Packs your own large files where they lie, with the file system's own packing: every tool goes on reading them as before.

    python3 tools/ship/pack.py FOLDER_OR_FILE ...     every file of 1 MB or more in it that nobody has changed for a minute

A city's list of pieces takes a fifth of the room afterwards (22 December: 18.6 MB became 4.1, a walk 29.6 became 5.1). Each packed
copy is compared byte for byte before it takes the old one's place; date and rights stay. Whoever has the old file open reads on in
it. A file that is written again is plain again: so pack when a city is finished. Only on your own folders."""
import filecmp, os, subprocess, sys, time

LEAST, QUIET = 1_000_000, float(os.environ.get('PACK_QUIET', 60))
PACKED = {'.png', '.jpg', '.jpeg', '.webp', '.mp4', '.mov', '.webm', '.m4a', '.mp3', '.gz', '.zip', '.npz', '.glb', '.ktx2'}   # (these hold no air)


def files(top):
    if os.path.isfile(top) and not os.path.islink(top): yield top; return
    for folder, _, names in os.walk(top):                                       # (it follows no links, so it stays in the folder)
        for name in names: yield os.path.join(folder, name)


def pack(path):
    """bytes won on the disk"""
    was = os.lstat(path)
    if os.path.islink(path) or was.st_size < LEAST or was.st_nlink > 1 or was.st_flags & 0x20 or time.time() - was.st_mtime < QUIET: return 0
    if os.path.splitext(path)[1].lower() in PACKED: return 0
    new = f'{path}.packing-{os.getpid()}'
    try:
        subprocess.run(['/usr/bin/ditto', '--noclone', '--hfsCompression', path, new], check=True, capture_output=True)
        now, then = os.lstat(new), os.lstat(path)
        if now.st_blocks >= was.st_blocks or not filecmp.cmp(path, new, shallow=False): return 0
        if (then.st_mtime_ns, then.st_size, then.st_ino) != (was.st_mtime_ns, was.st_size, was.st_ino): return 0     # (written meanwhile)
        os.replace(new, path); return (was.st_blocks - now.st_blocks) * 512
    finally:
        if os.path.exists(new): os.remove(new)


if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    won = [w for top in sys.argv[1:] for path in files(top) if (w := pack(path))]
    print(f'{len(won)} files packed, {sum(won) / 1e6:.0f} MB won.')
