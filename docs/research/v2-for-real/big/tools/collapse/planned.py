"""A few districts of the planned city through this tester, read only: how much the repairs change.   python planned.py old|new group[,group]"""
import sys, os; sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); C_ = os.path.join(os.path.dirname(HERE), 'city'); firm = 'firm' in sys.argv
if sys.argv[1] == 'new': sys.path.insert(0, HERE); import core
sys.path.insert(0, C_); import teststand as T
if firm:
    old = T.export
    def export(*a, **k):
        d, n = old(*a, **k); [p.update(firm=True) for p in d['pieces'] if p['kind'] == 'ground']; return d, n
    T.export = export
import collections
if len(sys.argv) < 3: print(collections.Counter(q['g'] for q in T.PC).most_common(60)); sys.exit()
for n in sys.argv[2].split('+'): T.run(n)
