_ROOT=next(str(p) for p in __import__('pathlib').Path(__file__).resolve().parents if (p/'.city-root').exists())  # the folder of the city tools, wherever it is
_REPO=next((str(p) for p in __import__('pathlib').Path(_ROOT,'x').parents if (p/'.git').exists()),_ROOT)  # the checkout it is in
f=(_REPO+'/docs/research/vertical-cities/collapse-test.md')
s=open(f).read()
for a,b in [("| Same piers, solid ground under each | 80 of 121 blocks |","| Same piers, solid ground under each | 76 of 121 blocks |"),
 ("1.3 to 8.3 m to the side of the track on one 0.96 m post, and the bend snaps\nthe post.","1.3 to 8.3 m to the side of the track on one 0.96 m post. Five of those posts\nsnap in the first round, and the two 0.5 m hangers fail after them.")]:
    assert s.count(a)==1,a; s=s.replace(a,b)
open(f,'w').write(s)
