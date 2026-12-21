import sys, subprocess
for p in sys.argv[1:]:
    raw = subprocess.run(['magick', p, '-resize', '320x200!', '-colorspace', 'Gray', '-depth', '8', 'gray:-'], capture_output=True).stdout
    v = sorted(raw); n = len(v)
    print(f"{p.split('/')[-2][:22]+'/'+p.split('/')[-1][:26]:50} middle {v[n//2]*100//255:3}%  mean {sum(v)*100//255//n:3}%  near black {sum(x<38 for x in v)*100//n:3}%  bright {sum(x>165 for x in v)*100//n:3}%")
