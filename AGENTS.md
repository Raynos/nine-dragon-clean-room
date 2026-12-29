# Nine Dragon City

## Commit and push early and often

- Commit each small, coherent change as soon as its focused checks pass. Push every commit to `main` immediately.
- Ship working code and its tests together. Commit screenshots, longer test results and follow-up fixes separately as they become ready.
- Use `node tools/ship.mjs -m "Verb describing the change (row)" -- path/to/file` as described in [the shared checkout instructions](project/HELPERS.md). Name only the files you own.
- Before handing off, check `git status --short` and confirm your commits reached the remote. Report any work you still have open and what is blocking it.
