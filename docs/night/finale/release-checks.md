# Checks after the sixteenth review

The independent scores cover [415cd18c6](https://github.com/Raynos/nine-dragon-clean-room/commit/415cd18c67b3273bca16025e8d8dc4e9b78fa277). I kept the following release checks separate.

## The lamp and the stone gate

At Dragon Gate, a first-person cut into the west lamp originally triggered a stone impact. I reproduced the missing material in a physics test. [The correction](https://github.com/Raynos/nine-dragon-clean-room/commit/14ee0a2eeab6063efd8899f16c9082e17909ea61) sets the contact surface of all four cast iron lamp posts. The new test traces the recorded blow against each lamp, checks the distance to the shaft and verifies that both stone gate plinths retain their own response. The type check and 43 focused tests passed.

| Fourth contact, first-person sword run | Reviewed build | Release |
| --- | --- | --- |
| Time since first measured frame | 13.735 s | 13.786 s |
| Simulation time | 16.783 s | 16.667 s |
| Position in metres | (−9.476, 251.469, 103.660) | (−9.477, 251.468, 103.660) |
| Requested sounds | `blade_stone`, `blade_clash` | `hit_metal`, `blade_clash` |

I listened to both recordings from 13.1 s through the end. The new ringing note cuts through the rain. Both sound requests used the recorded contact position within 0.2 ms of the hit notification. The flanking footsteps still landed on stone and the three earlier blows to the lookout rim retained their own hollow post cue.

The change also affects the sparks and chips. On the first frame after contact, the original and release runs put eight and eleven particles within 22 cm of the strike respectively. At roughly 100 ms, two remained that close in the earlier run and none in the release. These counts use the position of each rendered particle and include no classification by colour.

## Counter and passage

The [egg tart line](https://github.com/Raynos/nine-dragon-clean-room/commit/e53c3b338cc12ffbde8be7277918803de280278c) now warns about hot pastry. In a repeat after the [pedestrian passing change](https://github.com/Raynos/nine-dragon-clean-room/commit/70ff06a96312de2f89a66d80aa3cf96d6a131f76), I could see the way to the counter beside the porter’s sleeve. The pole still crossed the right side of the frame. One pass cannot settle all possible crowd configurations.

The guided desktop photo run on 70ff06a96 completed too. It saved a 1440 × 900 picture of the swallows and recorded the handoff 8.763 s after lifting the paper. The return visit showed the same two birds and roof in the mounted print.
