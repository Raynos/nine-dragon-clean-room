"""q.py expression: ask the built city a question"""
import sys
from under import *
for e in sys.argv[1:]: print(e,'=',eval(e))
