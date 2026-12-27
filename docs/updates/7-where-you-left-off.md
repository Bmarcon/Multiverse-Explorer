# 1.7.0 · Where You Left Off

A small one: two things somebody asked for, one thing that was hard to read, and a freeze.

## New

- **Doors remember.** Portal back to a world, or to the Citadel, and you come out where you were standing when you left. From inside a house or underground, that’s the way in. If something has turned up on the spot since, you’re put beside it. If something that bites is close by, you get a moment before it can hurt you (`standing`, `lastStood` and `foothold` in `src/game/places.ts`).
- **Unless you lose.** Lose a fight and the next door to that world opens at the landing. So does Continue on the title screen, as it always has. The garage still uses its ring.
- **Hair and coats.** A new game has eight colours of hair and eight of lab coat (`src/content/wardrobe.ts`). They show everywhere the hero is drawn while you play: walking, fighting, and every face in a conversation. The pictures are painted once when a save opens, on a page of their own, so there’s no cost after that (`dress` in `src/engine/hue.ts`, `wear` in `src/engine/gfx.ts`).

## Easier to read

- **The shelves say what things are.** Picking something used to move it straight away. Now the first press shows its name, what it is and what it’s for, and a second press, or the button beside it, moves it.
- **The bag** does the same for field tools and ready weapons.

## Mended

- A keepsake with a message in it asked its question on top of the line about finding it. The game then waited for ever for an answer to a line that wasn’t there, whichever you chose. It asks afterwards now.
- The same thing can’t happen between any other two scenes. If two want the box at once, the second waits for the first to finish (`src/ui/turns.ts`).

## New in the save

All optional. A save from any version since 1.1.0 opens.

| Field | What it is | Limit |
|---|---|---|
| `worlds[n].left` | Where you were standing when you left. Used once | 2 numbers |
| `hair`, `coat` | The colours you chose. Missing means brown and white | 1 each |

## Left alone

- No world has moved.
- The full-screen story pictures and the title are paintings, so in those the hero still has brown hair and a white coat.
- A game you’ve already started keeps the hair and coat it had.
