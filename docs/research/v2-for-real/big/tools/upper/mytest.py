"""The old runner of the upper city is gone: its rock could break and its wind had one share for all pieces, so no number from it counts. This only calls the shared one:   python mytest.py "u.v*" ["u.gold*" ...]"""
import sys; A=sys.argv[1:]; sys.argv=['mytest.py']
import teststand as T
if __name__=='__main__': [T.run(g,v=1) for g in A]
