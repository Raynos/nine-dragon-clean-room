# Nineteen

[Play Nine Dragon City](https://raynos.github.io/nine-dragon-clean-room/) · [Watch the encounter](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-nineteen.mp4) · [Camera controls](../viewfinder/README.md)

At **Dragon Gate Square**, walk straight past the brass viewer. Stop at the rail opposite the striped kite stall, about eight metres from where you started. Turn right. If the pigeons scatter, stand still for a few seconds and watch them come around the light well.

| At the rail | A visitor |
|---|---|
| ![Ren Tao facing the roost across from the market](rail.jpg) | ![Nineteen on Ren Tao’s open hand](hand.jpg) |

Choose **Offer your hand** with **E** or a tap. Give Ren Tao time to put away his sword. Listen for three quick wingbeats, then watch the bird’s throat when she calls. The first time her feet settle, you’ll read **19 • SANG • ENGINE ROW**.

Press **T**, click the right stick or double tap the view to see her up close. **B** takes a picture. On touch, choose **Pause → Camera → Raise camera** and tap the shutter. She stays for up to fourteen seconds. **Let it fly** or a step away ends the visit. Look for **Call Nineteen** next time.

## Follow the ring

At the travel stop by the cable car ramp, open the city map and choose **Engine Row**. Face the noodle shop as you arrive. Walk right for about 20 metres. Turn left into the alley with four round gauges at the corner. Take the first door on your left, **Against the wind**.

| The corner | The door | Uncle Sang’s loft |
|---|---|---|
| ![An alley between a clinic sign and four pressure gauges](corner.jpg) | ![Lit entrance on the left](door.jpg) | ![The bird tracking a small scoop of grain](feeding.jpg) |

Choose **Feed Nineteen** at the shelf. If you arrived before reading the band, it says **Feed the grey one**. Nudge **A** and **D** or slide slowly to keep the grain under her beak. Let her take all five mouthfuls.

If you’ve already fed her in an older save, you only need to read her ring. Return to Dragon Gate and run up to the same spot on the rail. **Watch who stays.** A sword stroke or an open glider can still frighten her. You can also meet her in West Market opposite [the darkroom](../darkroom/README.md), in Bird Market above the gorge and on Engine Row.

![The other birds lift from the rail while Nineteen stays](friends.jpg)

## A closer look

| Through his eyes | The brass band |
|---|---|
| ![A bird balanced on Ren Tao’s palm](first.jpg) | ![The number 19 stamped into a rolled brass band](band.jpg) |

<details>
<summary>Compare the earlier builds and see what we measured</summary>

| First pass | Revised |
|---|---|
| ![The original bead eye and straight bill](before.jpg) | ![Orange iris, moving lids and the pale cere over the curved bill](after.jpg) |
| ![The earlier angular folded wing](profile-before.jpg) | ![Layered coverts and two dark bars over the folded flight feathers](profile-after.jpg) |

The band is an inspection view. Both comparison pairs hold the camera, pose and weather fixed. The second pair shows the two bars on the folded wing, a useful field mark in [Cornell’s rock pigeon photographs](https://www.allaboutbirds.org/guide/rock_pigeon/id). Both versions draw the ten birds and three loose feathers in one indexed batch.

| Measured on the Dragon Gate roost | Earlier | Later |
|---|---:|---:|
| Vertices in the batch | 13,510 | 13,180 |
| Triangles with the three loose feathers in flight | 18,524 | 18,150 |
| Position and normal writes in the earlier rail test | 134.24 MB | 86.04 MB |

The transfer row compares separate earlier desktop takes on the same geometry, lasting 15.79 and 15.88 seconds. The [partial upload change](https://github.com/Raynos/nine-dragon-clean-room/commit/477593bbbbd69e86cf5cb0a2bc68c6ba6b787754) let the visiting bird move without resending every resting neighbour. WebGPU queue measurements cover only those two attributes. The [eye](https://github.com/Raynos/nine-dragon-clean-room/commit/6200a1859a94ee2f3c847e9d9007f66acd525fe8) and [wing](https://github.com/Raynos/nine-dragon-clean-room/commit/3f4cf2e43f06b322b7446be01d3b3394fef6670e) changes came later. The inspection frames predate a small adjustment to the edges of the dark bars.

| Before | [After the hand fix](https://github.com/Raynos/nine-dragon-clean-room/commit/6ead6732e0922b84e517bfe95f67ffbf22758a28) |
|---|---|
| ![An earlier photograph lost the player's hand](floating.jpg) | ![The same approach with the hand visible under the claws](portrait.jpg) |

The portrait pair comes straight from the camera roll. Both tests used touch emulation at 402 × 874 CSS pixels in Chrome, before the new eyes and wings.

</details>

### The film

We cut four stretches of one 72-second desktop session to 59 seconds. The movie records the game canvas and its stereo sound at 1440 × 900 and 30 fps. The screenshots include the controls. This build adds [shorter texture preparation steps](https://github.com/Raynos/nine-dragon-clean-room/commit/e464cb7874b8cb3ecd5642043ab5ef6ee3e1b751) to the [new plumage](https://github.com/Raynos/nine-dragon-clean-room/commit/3f4cf2e43f06b322b7446be01d3b3394fef6670e).

A script walked to both stations, called the map’s travel action at each one and steered the spoon with the game’s own hints. It reset Ren Tao’s position once after the trip home to repeat the exact approach to the rail. The session included all five feeds and both visits to his hand. We shortened the travel and faded the audio at each cut for 15–25 milliseconds.
