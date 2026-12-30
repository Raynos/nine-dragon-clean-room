#!/usr/bin/env python3
import numpy as np, sys, os
a=np.fromfile(sys.argv[1],dtype='<f4').reshape(600,960,13);hit=a[:,:,6]>=0
np.savez_compressed(sys.argv[2],hit=hit,xyz=a[:,:,:3],n=a[:,:,3:6],kind=a[:,:,6],tint=a[:,:,7])
print('native occupied pixels',int(hit.sum()));os.unlink(sys.argv[1])
