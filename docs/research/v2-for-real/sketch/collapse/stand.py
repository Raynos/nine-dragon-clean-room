"""Use the tool from Python:

    import stand
    r = stand.run(city, blast=((10, 4, 0), 8))      # city: the dict that would be the JSON file
    r.summary()['fell'], r.report(), r.near_miss, r.odd, r.err

report() has one dict a piece: id, kind, fell (blocks lost), round, reason, load (per cent of breaking), limit."""
import json, os, subprocess, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))


class Answer:
    def __init__(self, d, text): self.d, self.text, self.err, self.odd, self.near_miss, self.rounds = d, text, d['input_errors'], d['odd'], d['near_misses'], d['rounds']
    def summary(self): return self.d['summary']
    def report(self): return self.d['pieces']


def run(city, blast=None, rounds=60, threads=4, state=None, more=()):
    with tempfile.TemporaryDirectory() as t:
        json.dump(city, open(t+'/city.json', 'w'), default=float); cmd = [HERE+'/stand', 'blast' if blast else 'check', t+'/city.json', '--quiet', '--report', t+'/out.json', '--rounds', str(rounds), '--threads', str(threads), *more]
        if blast: cmd += ['--at', ','.join(map(str, blast[0])), '--radius', str(blast[1])]
        if state: cmd += ['--state', state]
        p = subprocess.run(cmd, capture_output=True, text=True)
        if p.returncode > 1: raise RuntimeError(p.stderr.strip())
        return Answer(json.load(open(t+'/out.json')), p.stdout)
