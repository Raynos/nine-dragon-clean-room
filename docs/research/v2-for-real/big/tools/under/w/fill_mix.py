import random
def mix(seed,w=(.50,.24,.16,.10)):
    def f(i,j): r=random.Random(f'{seed}.{i//3}.{j}').random(); return 'L' if r<w[0] else 'F' if r<w[0]+w[1] else 'H' if r<w[0]+w[1]+w[2] else 'B'
    return f
