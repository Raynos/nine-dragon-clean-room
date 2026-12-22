# City tools

They build the city from Python, draw it with a small C renderer, and test which
parts stand and which fall.

```
./setup.sh                                          once, and after moving the folder
./mini-run.sh pic city mini/out/start start         draw a camera
./mini-run.sh test city mini/out/lantern lantern -v test a part
```

`setup.sh` needs a Mac, Apple's command line tools and `uv`. It installs nothing
outside this folder. Only tried on Apple silicon.

| Folder          | What it is                                      |
|-----------------|-------------------------------------------------|
| `city`          | the whole city: shapes, cameras, renderer, tests |
| `upper`,`under` | the same, where the two halves are worked on    |
| `collapse`      | the collapse tester, in Python and C            |
| `collapse-fast` | the same tester in C++, faster                  |

- **The collapse tester lifts nothing.** Wind only pushes sideways in it, so
  "0 fallen" is no proof for a light roof. Do that sum apart, as
  `upper/uplift.py` does.
- `mini-run.sh` works on a copy and is the safe way in. More in `MINI.md`.
- To use the other scripts, first `export PATH="$PWD/collapse/venv/bin:$PATH"`.
- `.city-root` marks this folder. The scripts look for it to find each other, so
  keep it.
- Not here because a script makes them: built cities, pictures, logs, compiled
  programs, big test inputs. `.gitignore` keeps them out.
- Films also need ffmpeg, node and rapier in a `node_modules` above this folder.
