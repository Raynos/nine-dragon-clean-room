# Drawing and testing on the second machine

The work folder has the same path on both machines. Run these from inside it, on
your own machine. `MINI` is the ssh name of the second machine.

**Sync, then run.** Sync only between jobs of your own, never halfway through an edit.

```
rsync -a --delete --exclude /mini --exclude /mini-run.sh --exclude /MINI.md \
  --exclude /from-mini --exclude venv --exclude __pycache__ \
  --exclude 'light_*.bin' --exclude '_*.bin' ./ "$MINI:$PWD/"
ssh "$MINI" "cd '$PWD' && ./mini-run.sh pic city mini/out/edge edge"
ssh "$MINI" "cd '$PWD' && ./mini-run.sh test city mini/out/lantern lantern -v"
```

**Fetch.** `rsync -a "$MINI:$PWD/mini/out/" from-mini/`

- Keep output under `mini/out/`. The next sync deletes it anywhere else in here.
- `pic FOLDER OUT camera...` draws cameras from `cams.py` (`mycams.py` in `upper`).
  `PX=1600 SPP=16` in front of `./mini-run.sh` gives a bigger, cleaner picture.
- `test FOLDER OUT parts` runs `teststand.py`, with `-v` or `--blast x,y,z,r`.
  `test city/proof OUT tube4.py CASE full` runs any script in a folder.
- One picture job and one test job run at a time in each lane. Others wait. Set `LANE=skeleton`
  (or `upper`, `under`) and `THREADS=5` when several lanes work at once. Each uses up to 12
  threads; `THREADS=4` uses fewer.
- The city is built afresh from its source for every job, about 4 s, in a copy that
  is thrown away. `UP` and `CITY` work as before. `upper` gets `CITY=band,upper`.
- A job may take 14 GB of memory, all it starts together. Above that it says "stopped at N GB
  while building" (or testing, drawing) and ends with 99: that is no result. `MEM_GB=30` in
  front allows more. The last line of `log.txt` says the most it took.
- Exit 0 means the job ran, not that the city stands. Read `log.txt` in `OUT`.
- Films are not set up: they need node and rapier, which are not here.

**If Python is missing** (the folder is temporary, so a clean-up can take it):

```
export UV_PYTHON_INSTALL_DIR=$PWD/mini/python UV_CACHE_DIR=$PWD/mini/uv-cache
uv python install --no-bin 3.13
uv venv --managed-python --python 3.13 collapse/venv
uv pip install --python collapse/venv/bin/python numpy scipy pillow
```

In a ported copy, `./setup.sh` does all this. `cap.h`, here in `mini/`, is needed too:
it holds the C programs to 12 threads.
