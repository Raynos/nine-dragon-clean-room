"""Draws the planted junk and its sound twins.  RAPIER=<folder of @dimforge/rapier3d-compat> python films.py [case ...]"""
import sys, subprocess, os, core, cases, film
VIEW = dict(floating=(35, 14, .8), stair=(18, 14, 1.25), bridge=(28, 12, 1.0), topheavy=(35, 12, .85), onecolumn=(35, 10, 1.2), loop=(35, 16, 1.2), fillcut=dict(eye=(48, 30, 42), look=(-10, 4, 0)), pencils=(35, 10, .85), arch=(25, 10, 1.1), balcony=(25, 8, 1.1), softground=(35, 14, .85), stilts=dict(eye=(26, 13, 22), look=(0, 8, 0), fov=46), stays=(25, 10, 1.0), island=(35, 12, .95))
def one(n, good, size=(640, 360), seconds=11):
    c = core.City(cases.ALL[n][0](good).d); r = core.Run(c, log=lambda s: None).go(); v = VIEW[n]; v = v if isinstance(v, dict) else dict(zip(('turn', 'up', 'zoom'), v)); p = f'out/case-{n}-{"stands" if good else "falls"}.mp4'; return film.film(r, p, seconds=seconds, size=size, **v)
def mosaic(files, out, cols, w=640, h=360):
    lay = '|'.join(f'{(i % cols)*w}_{(i//cols)*h}' for i in range(len(files))); subprocess.check_call(['ffmpeg', '-loglevel', 'error', '-y']+[a for f in files for a in ('-i', f)]+['-filter_complex', f'xstack=inputs={len(files)}:layout={lay}:fill=black', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', out])
if __name__ == '__main__':
    pick = sys.argv[1:] or list(cases.ALL)
    for good in (0, 1):
        F, S = [], []
        for n in pick: p, s = one(n, good); F.append(p); S += [s[1], s[3]]; print(p, flush=True)
        t = 'stands' if good else 'falls'
        if len(F) > 1: mosaic(F, f'out/junk-{t}.mp4', 4 if len(F) > 6 else 3)
        film.sheet(S, f'out/junk-{t}.jpg', cols=4, w=640)
