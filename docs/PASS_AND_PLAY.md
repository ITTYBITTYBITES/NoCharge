# Pass & Play — two players, one device

Pass & Play is local, turn-based play on a shared device. There are no accounts, remote opponents, server saves or matchmaking. The published lineup is Tic-Tac-Toe, Dots & Boxes, Four in a Row, Reversi, Last Token, Pass the Picture, Checkers, Gomoku, Nine Men's Morris and Mancala. The home page and Arcade link directly to the lineup.

## Handoff and session names

After a completed move changes the active player, the default handoff screen blocks game input until the next player chooses **I'm ready · Continue**. It does not interrupt a retained turn, such as a Dots & Boxes box, a Checkers jump sequence or a Mancala extra turn. It is not an ad break. The board is visible beneath the translucent handoff by default; the **Cover the board during handoff** setting makes it opaque. This is a screen cover, not a guarantee of secrecy against someone watching the play or using browser tools. The currently published games have shared boards, not separate hidden player views.

The compact Pass & Play bar shows whether handoff is on; open Settings to change it, cover the board, or enter names. Settings are collapsed by default. Two optional player names and the handoff and cover settings live in page memory only. They reset on leaving or reloading the page; names are never included in progression storage. Turn off **Pause between turns for handoff** for direct side-by-side turns. The handoff has an accessible dialog, focus containment, a ready button and Escape to continue; Enter and Space activate the focused ready button. Game state remains mounted during handoff.

## Orientation and fullscreen

Arcade entries default to a portrait-oriented layout; an entry may explicitly opt into `orientation: 'landscape'`. The preference controls layout, not the device's physical orientation or an operating-system lock. Browsers may rotate according to device settings, and narrow landscape screens can scroll the play surface. The Arcade expanded view reserves its existing separate bottom advertising strip; it must not overlap the playable board. Experiences have a separate stage and are not affected.

## Rules and verification

Each game page describes its own rules, legal controls and scoring. Four in a Row alternates the starting player between completed rounds; Reversi has an optional legal-marker display. Published content and links are checked by `npm run test:content`. Browser tests should check handoff and direct-play modes, retained turns, keyboard interaction, storage isolation, 320–412px portrait, landscape rotation, desktop, themes, ad-strip clearance and the unchanged disabled H5 integration. Manual physical-device and assistive-technology review remains necessary.
