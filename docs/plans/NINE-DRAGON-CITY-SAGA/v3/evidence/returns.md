# V11 · Returning from a fall

The [earlier survey](../../../../../v3/evidence/edges.md) found the dangerous edges. This follow-up exercised the physical returns with the loaded city `878defec` at `0106a7180` and additional timing in the gate test.

**What the times mean.** Each trial placed a character at one start. From there a controller followed a known route in the live physics world. No map, automatic rescue, free flight, Unstuck, checkpoint reload or warp was used on the route. A shove used the character's displacement input. The script knew which iron or stair to aim for. These times measure physical recovery. Discoverability by an unfamiliar player still needs observation.

Positions are x,y,z in metres. Drop is the fall from the highest point. Both clocks start at contact. First marks a successful hook throw or 22 cm of progress toward the first waypoint. Back includes the settling time at the end. The tests allow 5 seconds and 60 seconds respectively.

## Sixty lower-floor returns

In [the routes](../../../../../tests/v3/edges-drops.test.ts), the Well follows the lower ring to the foot of the hanging stair. Mill Roofs, Gold Street and the Tower Stair use the stairs. Kitchen Line uses the iron above the pier. On Kite Roofs, w1 to w6 are roof irons. The lip irons lead back from the net, including after riding a gust. A jump after the throw clears the rail where needed.

The longest wait for useful movement was 1.07 s at well/5. The longest return took 13.58 s at well/1.

| Trial | Exit | Start | Contact | Drop (m) | Route | First (s) | Back (s) | End |
|---|---|---|---|---:|---|---:|---:|---|
| well/1 | jump | -27.96,206.00,13.73 | -30.58,198.73,14.63 | 8.85 | stairs | 1.05 | 13.58 | -29.50,211.03,4.13 |
| well/2 | double jump | -20.27,199.00,26.27 | -25.05,196.03,31.05 | 6.20 | stairs | 0.35 | 9.43 | -29.49,211.02,4.14 |
| well/3 | jump | 11.73,190.00,33.96 | 13.86,178.03,40.29 | 13.58 | stairs | 1.02 | 12.93 | 2.13,196.03,35.50 |
| well/4 | double jump | 11.73,190.00,33.96 | 13.89,178.03,40.37 | 14.10 | stairs | 1.02 | 12.73 | 2.12,196.03,35.50 |
| well/5 | jump | 17.75,186.00,31.28 | 20.82,178.03,36.47 | 9.67 | stairs | 1.07 | 11.55 | 2.12,196.03,35.49 |
| well/6 | double jump | 17.75,186.00,31.28 | 21.20,178.03,37.11 | 11.51 | stairs | 1.02 | 11.57 | 2.13,196.03,35.49 |
| well/7 | jump | 22.25,183.00,28.13 | 25.83,178.03,32.30 | 6.72 | stairs | 0.40 | 9.65 | 2.13,196.03,35.49 |
| well/8 | double jump | 22.25,183.00,28.13 | 26.64,178.03,33.26 | 8.56 | stairs | 1.02 | 10.43 | 2.15,196.03,35.49 |
| mill/1 | jump | 148.30,449.19,-185.60 | 143.98,440.78,-185.60 | 9.82 | stairs | 1.02 | 7.38 | 148.45,449.22,-185.95 |
| mill/2 | jump | 148.30,449.19,-186.65 | 144.02,440.73,-186.65 | 9.79 | stairs | 1.02 | 7.53 | 148.45,449.22,-185.95 |
| mill/3 | double jump | 148.60,449.19,-185.60 | 140.87,440.73,-185.60 | 11.72 | stairs | 1.02 | 7.50 | 148.45,449.22,-185.95 |
| mill/4 | double jump | 148.60,449.19,-186.65 | 140.92,440.73,-186.65 | 11.65 | stairs | 1.02 | 7.67 | 148.45,449.22,-185.95 |
| kitchen/1 | run | -151.10,261.14,-7.70 | -151.10,250.13,-2.22 | 11.04 | kitchen iron | 0.95 | 2.33 | -151.07,261.17,-7.89 |
| kitchen/2 | sprint | -151.10,261.14,-7.70 | -151.10,250.13,-0.25 | 11.04 | kitchen iron | 0.95 | 2.33 | -151.07,261.17,-7.89 |
| kitchen/3 | shove | -151.10,261.14,-7.70 | -151.10,250.16,-0.07 | 11.01 | kitchen iron | 0.95 | 2.35 | -151.07,261.17,-7.89 |
| kitchen/4 | jump | -151.10,261.14,-7.70 | -151.10,250.14,-0.99 | 12.27 | kitchen iron | 0.95 | 2.35 | -151.07,261.17,-7.89 |
| kitchen/5 | double jump | -151.10,261.14,-7.70 | -151.10,250.17,1.25 | 14.08 | kitchen iron | 0.95 | 2.38 | -151.07,261.17,-7.89 |
| kitchen/6 | dodge | -151.10,261.14,-7.70 | -151.10,250.13,-0.70 | 11.04 | kitchen iron | 0.95 | 2.33 | -151.06,261.17,-7.89 |
| gold/1 | jump | -135.92,321.91,-140.95 | -135.92,319.40,-136.10 | 3.77 | stairs | 0.38 | 1.80 | -135.78,321.93,-140.63 |
| gold/2 | jump | -135.75,321.91,-140.95 | -135.75,319.40,-136.10 | 3.77 | stairs | 0.38 | 1.77 | -135.78,321.93,-140.62 |
| tower/1 | jump | 64.00,250.00,131.84 | 64.00,247.34,126.83 | 3.96 | stairs | 0.37 | 2.92 | 69.87,250.07,133.47 |
| tower/2 | double jump | 64.00,250.00,131.84 | 64.00,245.38,123.77 | 7.76 | stairs | 1.03 | 4.22 | 69.87,250.07,133.47 |
| tower/3 | jump | 65.80,250.00,131.84 | 65.80,247.34,126.83 | 3.96 | stairs | 0.37 | 2.65 | 69.86,250.07,133.46 |
| tower/4 | double jump | 65.80,250.00,131.84 | 65.80,245.38,123.77 | 7.76 | stairs | 1.03 | 3.93 | 69.86,250.07,133.46 |
| tower/5 | jump | 67.30,250.00,131.84 | 67.30,247.34,126.83 | 3.96 | stairs | 0.37 | 2.43 | 69.88,250.07,133.45 |
| tower/6 | double jump | 67.30,250.00,131.84 | 67.30,245.38,123.77 | 7.76 | stairs | 1.03 | 3.72 | 69.88,250.07,133.45 |
| tower/7 | jump | 68.20,250.00,131.84 | 68.20,247.34,126.83 | 3.96 | stairs | 0.37 | 2.28 | 69.87,250.07,133.44 |
| tower/8 | double jump | 68.20,250.00,131.84 | 68.20,245.38,123.77 | 7.76 | stairs | 1.03 | 3.57 | 69.86,250.07,133.44 |
| roof/1 | shove | 176.17,404.20,-155.50 | 169.19,395.12,-155.50 | 9.11 | w1 | 0.95 | 2.20 | 175.86,404.23,-155.50 |
| roof/2 | let go | 176.17,404.20,-155.00 | 172.71,395.11,-155.00 | 9.13 | w1 | 0.95 | 2.17 | 175.87,404.23,-155.50 |
| roof/3 | sprint | 176.17,404.20,-154.50 | 169.41,395.11,-154.50 | 9.13 | w1 | 0.95 | 2.20 | 175.87,404.23,-155.50 |
| roof/4 | run | 176.77,401.30,-146.50 | 172.32,395.11,-146.50 | 6.23 | w2 | 0.28 | 1.40 | 176.47,401.33,-145.50 |
| roof/5 | shove | 176.77,401.30,-145.50 | 170.59,395.11,-145.50 | 6.23 | w2 | 0.28 | 1.45 | 176.46,401.33,-145.50 |
| roof/6 | let go | 176.77,401.30,-144.50 | 174.23,395.10,-144.50 | 6.23 | w2 | 0.28 | 1.43 | 176.47,401.33,-145.50 |
| roof/7 | dodge | 177.67,404.20,-135.90 | 170.94,395.14,-135.90 | 9.09 | w3 | 0.95 | 2.20 | 177.37,404.23,-134.90 |
| roof/8 | jump | 177.67,404.20,-134.90 | 171.21,395.10,-134.90 | 10.36 | w3 | 0.95 | 2.18 | 177.37,404.23,-134.90 |
| roof/9 | sprint | 177.67,404.20,-133.90 | 172.62,399.86,-133.98 | 4.37 | w3 | 0.28 | 1.35 | 177.36,404.23,-134.90 |
| roof/10 | let go | 178.87,401.30,-126.10 | 175.74,395.11,-126.10 | 6.23 | w4 | 0.28 | 1.38 | 178.56,401.33,-125.10 |
| roof/11 | dodge | 178.87,401.30,-125.10 | 172.54,395.10,-125.10 | 6.23 | w4 | 0.28 | 1.45 | 178.56,401.33,-125.10 |
| roof/12 | sprint | 178.87,401.30,-124.10 | 173.03,395.11,-124.10 | 6.22 | w4 | 0.28 | 1.45 | 178.57,401.33,-125.10 |
| roof/13 | jump | 180.37,401.30,-119.00 | 174.52,395.11,-119.00 | 7.46 | w5 | 0.95 | 2.08 | 180.07,401.33,-118.00 |
| roof/14 | sprint | 180.37,401.30,-118.00 | 174.49,395.11,-118.00 | 6.23 | w5 | 0.28 | 1.43 | 180.06,401.33,-118.00 |
| roof/15 | shove | 180.37,401.30,-117.00 | 174.34,395.12,-117.00 | 6.22 | w5 | 0.28 | 1.45 | 180.06,401.33,-118.00 |
| roof/16 | dodge | 183.47,404.20,-103.80 | 176.69,395.11,-103.80 | 9.12 | w6 | 0.95 | 2.20 | 183.16,404.23,-102.80 |
| roof/17 | run | 183.47,404.20,-102.80 | 178.43,395.11,-102.80 | 9.13 | w6 | 0.95 | 2.17 | 183.17,404.23,-102.80 |
| roof/18 | jump | 183.47,404.20,-101.80 | 177.01,395.11,-101.80 | 10.36 | w6 | 0.95 | 2.18 | 183.17,404.23,-102.80 |
| nets/1 | run | 168.41,395.07,-156.00 | 163.33,390.48,-156.00 | 4.63 | lip147 | 0.28 | 1.57 | 168.79,395.10,-146.99 |
| nets/2 | jump | 168.62,395.07,-151.00 | 163.27,390.48,-151.01 | 5.98 | lip147 | 0.28 | 1.50 | 168.76,395.10,-147.00 |
| nets/3 | jump | 168.87,395.07,-147.00 | 163.56,390.48,-147.02 | 5.98 | lip147 | 0.28 | 1.48 | 168.81,395.10,-147.01 |
| nets/4 | jump | 169.35,395.07,-142.00 | 164.14,390.48,-142.03 | 5.98 | lip147 | 0.28 | 1.47 | 168.81,395.11,-147.00 |
| nets/5 | jump | 169.76,395.07,-139.00 | 164.48,390.48,-139.03 | 5.98 | lip147 | 0.28 | 1.60 | 169.18,395.10,-147.03 |
| nets/6 | jump | 171.93,395.07,-122.00 | 166.57,390.48,-122.02 | 5.98 | lip124 | 0.28 | 1.45 | 171.26,395.11,-123.60 |
| nets/7 | dodge | 172.86,395.07,-118.00 | 166.65,390.49,-118.00 | 4.62 | lip124 | 0.28 | 1.47 | 171.68,395.11,-123.62 |
| nets/8 | sprint | 173.66,395.07,-115.00 | 166.73,390.48,-115.00 | 4.63 | lip124 | 0.28 | 1.55 | 171.66,395.10,-123.64 |
| air/1 | glide | 168.01,395.07,-158.00 | 164.39,390.48,-158.00 | 12.13 | lip147 + jump | 0.95 | 3.53 | 168.65,395.11,-147.02 |
| air/2 | glide | 168.04,395.07,-157.00 | 162.87,390.48,-157.90 | 9.01 | lip147 + jump | 0.95 | 3.53 | 168.65,395.11,-147.01 |
| air/3 | glide | 168.08,395.07,-156.00 | 162.87,390.48,-157.80 | 9.01 | lip147 + jump | 0.95 | 3.53 | 168.65,395.11,-147.01 |
| air/4 | glide | 172.53,395.07,-118.00 | 165.83,390.48,-116.74 | 9.01 | lip124 | 0.95 | 2.20 | 171.65,395.11,-123.63 |
| air/5 | glide | 172.79,395.07,-117.00 | 166.66,390.48,-116.49 | 12.14 | lip124 | 0.95 | 2.17 | 171.67,395.11,-123.62 |
| air/6 | glide | 173.33,395.07,-115.00 | 166.52,390.48,-117.02 | 12.13 | lip124 | 0.95 | 2.22 | 171.64,395.11,-123.63 |

## Five interrupted hook throws

Each first throw was cut with jump. These trials landed on the starting street before throwing again. They are separate from the sixty lower-floor returns.

The longest wait for useful movement was 0.68 s at casts/1. The longest return took 1.88 s at casts/1.

| Trial | Exit | Start | Contact | Drop (m) | Route | First (s) | Back (s) | End |
|---|---|---|---|---:|---|---:|---:|---|
| casts/1 | cut | 171.00,395.07,-155.50 | 174.69,395.03,-155.50 | 4.45 | w1 | 0.68 | 1.88 | 175.87,404.23,-155.50 |
| casts/2 | cut | 170.10,395.07,-145.50 | 175.23,395.03,-145.50 | 4.07 | w2 | 0.68 | 1.83 | 176.47,401.33,-145.50 |
| casts/3 | cut | 172.50,395.07,-134.90 | 176.19,395.03,-134.90 | 4.45 | w3 | 0.68 | 1.88 | 177.37,404.23,-134.90 |
| casts/4 | cut | 173.70,395.07,-118.00 | 178.90,395.03,-117.99 | 4.07 | w5 | 0.68 | 1.82 | 180.07,401.33,-118.00 |
| casts/5 | cut | 178.30,395.07,-102.80 | 181.95,395.03,-102.78 | 4.45 | w6 | 0.68 | 1.88 | 183.17,404.23,-102.80 |

## Twelve story gate returns

[The gate test](../../../../../tests/v3/edges-doors.test.ts) measures both directions of the M12 station door and both ends of the M18 tower. A plus sign means the jump headed toward increasing z at the station or increasing x at the tower. A double jump sometimes caught the lintel. The pilot then pressed dodge to release. First includes the pause while the pilot settled and turned back. After returning to the starting side the pilot tried the gate on foot and crossed only when the gate was open.

The longest wait for useful movement was 1.20 s at tower east shut +. The longest return took 2.92 s at tower west open +.

| Trial | Exit | Start | Contact | Drop (m) | Route | First (s) | Back (s) | End |
|---|---|---|---|---:|---|---:|---:|---|
| station shut − | jump | -64.00,7.28,-55.15 | -64.00,7.23,-58.24 | 5.22 | walk back | 0.45 | 1.10 | -64.00,7.23,-55.34 |
| station shut + | jump | -64.00,7.28,-62.75 | -64.00,7.23,-59.76 | 5.22 | walk back | 0.45 | 1.08 | -64.00,7.23,-62.55 |
| tower west shut − | jump | 80.25,250.08,140.00 | 77.15,250.03,140.00 | 3.20 | walk back | 0.60 | 1.25 | 80.09,250.03,140.00 |
| tower west shut + | jump | 72.65,250.08,140.00 | 76.05,250.03,140.27 | 3.20 | walk back | 1.07 | 1.80 | 72.78,250.03,140.27 |
| tower east shut − | drop from lintel | 167.97,250.08,140.00 | 165.03,250.05,139.65 | 3.18 | walk back | 0.82 | 2.15 | 167.89,250.03,139.70 |
| tower east shut + | jump | 160.37,250.08,140.00 | 163.42,250.04,140.00 | 2.81 | walk back | 1.20 | 1.88 | 160.55,250.03,140.00 |
| station open − | jump | -64.00,7.28,-55.15 | -64.00,7.23,-58.17 | 5.56 | walk back | 0.37 | 1.00 | -64.00,7.23,-55.34 |
| station open + | jump | -64.00,7.28,-62.75 | -64.00,7.23,-59.84 | 5.55 | walk back | 0.37 | 0.98 | -64.00,7.23,-62.57 |
| tower west open − | jump | 80.25,250.08,140.00 | 74.40,251.12,140.00 | 2.11 | walk back | 1.15 | 2.72 | 80.06,250.03,140.00 |
| tower west open + | jump | 72.65,250.08,140.00 | 79.02,250.03,140.27 | 3.20 | walk back | 1.07 | 2.92 | 72.76,250.03,140.27 |
| tower east open − | drop from lintel | 167.97,250.08,140.00 | 164.40,250.05,139.65 | 3.18 | walk back | 0.82 | 2.37 | 167.87,250.03,139.69 |
| tower east open + | jump | 160.37,250.08,140.00 | 163.42,250.04,140.00 | 2.81 | walk back | 1.20 | 2.45 | 160.55,250.03,140.00 |

## Repeat the checks

Have the city film named by [now.json](../../../../../pages/city/now.json) in `.vite/films`, or set `CITY` to its path. Check that both suites ran. The three counts above require all 77 log entries.

```sh
EDGES_LEDGER=1 node tools/test.mjs --minutes 5 tests/v3/edges-drops.test.ts tests/v3/edges-doors.test.ts -- --disableConsoleIntercept
```
