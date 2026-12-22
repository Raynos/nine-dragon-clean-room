s=open('test_collapse.py').read()
a="for name, tool, hand, tol in verify.checks(): ok('hand sum: '+name, abs(tool/hand-1) <= tol, f'{100*(tool/hand-1):+.1f}%')"
assert a in s
s=s.replace(a,"for name, tool, hand, unit, e, good in verify.out: ok('hand sum: '+name, good, f'{100*e:+.1f}%')")
open('test_collapse.py','w').write(s)
