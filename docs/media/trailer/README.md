# The trailer

![The cover of the trailer](nine-dragon-stack-30s-poster.jpg)

## Nine Dragon in 30 s

One city stands five hundred metres high in a dark harbour, every street
of it with its own trade and its own light. Ride the warm wind of the
lanterns under an umbrella, hook from roof to roof, fall past ten storeys,
and cross blades with the people who run each district. Every shot is the running game; the music, the effects and
the voices are its own.

## The files

- `nine-dragon-stack-30s.mp4`: the master, 1920x1080, with sound
- `nine-dragon-stack-30s-web.mp4`: the same at a smaller size, for a page
- `nine-dragon-stack-30s-loop.mp4`: 1280x720, silent, stops before the
  name, for the back of a page
- `nine-dragon-stack-30s-poster.jpg`: the first frame, the cover

What each shot shows, and why, is in `TRAILER-30.md`.

## Making it again

Record all the shots and make the files (see `../README.md` for the
server and the browser it needs):

```sh
node tools/media/shoot.mjs trailer
```

To change only the cut or the sound, edit
`tools/media/trailer/cuts.json` or `design-30.json`, then make it from
the frames already recorded:

```sh
node tools/media/trailer/make.mjs --from <frames folder>
```

The shots are staged in `tools/media/trailer/shots.js`. One shot alone is
recorded by its name, as in `node tools/media/shoot.mjs trailer/t30-catch`.
