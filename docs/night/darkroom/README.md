# The darkroom at No. 20

[Play Nine Dragon City](https://raynos.github.io/nine-dragon-clean-room/) · [Camera controls](../viewfinder/README.md) · [Film gallery](../README.md)

Take a photograph with **B** or the shutter in **Pause → Camera**. Bring it to West Market. The newest shot from your roll will be waiting in the developer. You can now [take a swallow print back to the kite seller](../family/README.md).

| On film | Under the red bulb |
|---|---|
| ![The West Market gate at the end of the rain-slicked road](original.jpg) | ![The same gate and lanterns on the paper held up by tongs](full.jpg) |

## The grip and the sound of water

[Watch the 20-second stereo comparison](https://github.com/Raynos/nine-dragon-clean-room/releases/download/films/v08-silver-bath.mp4). The same pair of takes plays twice. Listen to the left version first, then the right at **10 seconds**. The grips, the dark line forming on the paper and the last two drops are easiest to follow with headphones.

| Rocking | Lifting | Clear of the water |
| --- | --- | --- |
| ![A gloved right hand steadies the paper](raised-rock60.jpg) | ![The flexible print rises from the developer](raised-half.jpg) | ![The print keeps its portrait shape](raised-full.jpg) |

The left take is review 13. The right take and the three frames here come from the later [glove and paper work](https://github.com/Raynos/nine-dragon-clean-room/commit/543dae5e7d03050127bf9b6fa30b4dc91e45d32b) with [new water sounds](https://github.com/Raynos/nine-dragon-clean-room/commit/5f8c86c2a0ab16e60bd5eb4dbecb72d651ea1ede). The two recordings use touch controls in a portrait browser on the same computer. We start each clip at a different point in its recording to put the lifts together. No replacement sound or colour grade was applied. The two performances and photographs vary slightly.

Sound generated the original water, tong and drop effects. Seven short takes total 39,354 bytes. The game chooses a different wash on each reversal, pans it downhill and schedules the drops from the player's lift. A quieter version of the street comes through the door. The game can synthesise the effects if the recordings haven't loaded.

## Find the shop

From the West Market transit stop, turn south. Follow the shopfronts for about 55 metres, keeping the gorge on your left. About 20 metres past the bridge from Dragon Gate, look right for the **blue 20** beside the apothecary. Push through the blue and green strips.

| The door | The drying line |
|---|---|
| ![No. 20 between a lantern and the medicine shop](door.jpg) | ![Street photographs clipped to the cord](review.jpg) |

On the left, choose **Look at the pictures**. Walk left or right, or swipe along the line. The shop can hang twelve pictures at a time. Choose **Use in tray** to make an enlargement from another frame. **Step back** leaves the current selection in the tray. The shop reads your local roll on entry. Without any pictures, you can develop the studio portrait.

## Rock the tray

Stand in the middle of the table’s long side and choose **Rock the tray**. Alternate **A** and **D**, or move a finger side to side. Look for the moment when the shopfronts come out of the paper and there is still light in the sky. Use **Take it out** before the shadows swallow the print.

| Fresh paper | First light | Ready to lift |
|---|---|---|
| ![White paper under the red light](blank.jpg) | ![A faint image starts to show through](rock30.jpg) | ![The gate and paving are now distinct](rock60.jpg) |

Portrait photos keep the whole frame, right down to the paving.

| Find it on the line | Bring out the image | Lift the print |
|---|---|---|
| ![Vertical print on the line](touch-review.jpg) | ![Rocking the bath by touch](touch-ready.jpg) | ![Portrait photograph held above the tray](touch-full.jpg) |

## Capture details

Apart from the grip comparison above, the images here are the original captures from [review build e6b0c84](https://github.com/Raynos/nine-dragon-clean-room/commit/e6b0c84f73ce1573f31fa52c1766f53cde601d28). The first colour picture is the JPEG from the camera. Chrome ran the desktop game at 1440 × 900 and emulated touch at 402 × 874 CSS pixels. The two runs used separate rolls.

The test moved the player to the district, the door and the workstations with diagnostic controls. It used gameplay inputs for the shutter, entering the shop, changing prints, rocking the tray, lifting the sheet and returning to the shop. Both runs finished with the prints still on the line and no logged errors or warnings.

| Run | Shots | Prints on return | Development at lift |
|---|---:|---:|---:|
| Keyboard and mouse | 5 | 5 | 66.3% |
| Emulated touch | 3 | 3 | 67.2% |

Development measures the game’s timer for the bath. The paper darkens faster as the liquid moves.
