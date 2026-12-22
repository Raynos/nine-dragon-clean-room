"""Save real parts of our city as the very input a tester gets, so that two testers can be run on the same thing.
python cityparts.py FOLDER [name=part,part ...] [city=none|all|band,under,upper] [fine=1] [load=2] [wind=1.5]
Without names it saves the usual five and a few more. What is saved is what teststand.py hands over, with its rock marked "hill"."""
import os, sys, json, tempfile, time
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE); sys.dont_write_bytecode = True
USUAL = dict(stair='rise.Wgorge0', stairs='rise*', bridge='line.W1,line.E1,line.rakers', tower='gauge*,land.gauge*,high*,land.high*,arch*', west='well*,land.well*,road.rim*,west road,land.road W,land.road SW', hall='prow', drum='drum*,land.drum*,road SE,road E,land.road SE,land.road E', rail='lantern,line,rail,cross*,low*,land.cross*,land.low*,lantern W*,lantern E*,land.lantern*', dam='dam*', ridge='zero*,ridge*', cable='cable*')      # the same parts as in city/parts.py


class Caught(Exception): pass


class Net:
    """Stands in for a tester: keeps the city it is handed and stops there."""
    def run(self, d, blast=None, **k): self.d = d; raise Caught


def save(folder, parts, city='none', **opt):
    sys.path.insert(0, ROOT+'/collapse'); import core
    sys.path.insert(0, ROOT+'/city'); import quick
    os.makedirs(folder, exist_ok=True); folder = os.path.abspath(folder); out = {}
    with tempfile.TemporaryDirectory() as tmp:
        quick.build(tmp, city); here = os.getcwd(); os.chdir(tmp+'/city'); sys.path.remove(ROOT+'/city'); sys.path.insert(0, tmp+'/city'); keep, sys.argv = sys.argv, ['teststand.py']
        os.environ['COLLAPSE'] = ROOT+'/collapse'
        for k, x in opt.items(): os.environ[k.upper()] = x
        import teststand as T; assert sys.modules['core'] is core
        for n, what in parts.items():
            net = Net(); t = time.time()
            try: T.run(what, tester=net)
            except Caught: json.dump(net.d, open(f'{folder}/{n}.json', 'w'), default=float); out[n] = net.d; print(f'{n}: {len(net.d["pieces"])} pieces, {len(net.d["joints"])} joints, {time.time()-t:.0f} s', flush=True)
        os.chdir(here); sys.argv = keep
    return out


if __name__ == '__main__':
    A = sys.argv[2:]; words = {k: v for k, v in (a.split('=', 1) for a in A if '=' in a)}; opt = {k: words.pop(k) for k in ('city', 'fine', 'load', 'wind') if k in words}; save(sys.argv[1], words or USUAL, **opt)
