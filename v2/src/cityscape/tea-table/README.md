# Seven’s table

The two original surface plates come from [Foundry’s Old Street xiangqi pack](https://github.com/Raynos/nine-dragon-clean-room/tree/115bf430f4e5407a7755cf081f7d15c6278dc153/art/nine-dragon-catalogue/packs/xiangqi-tabletop) at `115bf430f4e5407a7755cf081f7d15c6278dc153`. I checked the source archive against Git blob `421fe3970d12afb3d206bd1f06851de747fbeea7`. The board and piece faces are unchanged. The raster lettering is Noto Serif CJK HK. The source [licence notice](font-license.txt) accompanies the plates.

The board spans 460 × 515 mm. The 9 × 10 intersections are 49 mm apart and the men are 40.2 mm across. Red sits at positive Z. The piece sheet has seven columns, with red on top and black below. From left to right they are the general, advisor, elephant, chariot, horse, cannon and soldier.

I wrote three one-move problems for this room using the movement rules in the [World Xiangqi Federation introduction, chapter 4](https://www.wxf-xiangqi.org/images/free_download_books/xiangqi_introduction_chessplayers_20150323.pdf#page=12). In each position only the black general remains. The [rules](../../chapter/xiangqi.ts) enumerate legal replies, including taking the attacker. The [tests](../../../tests/chapter/xiangqi.test.ts) try every red move and check that each position has one solution.
