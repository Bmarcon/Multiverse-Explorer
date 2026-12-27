# The Door Wedge (being built)

Leave a door ajar on a world you’ve been to, and a circle of the ground here goes by the rules over there. No version number yet: it gets one, and a page in What’s new, when all of it’s done. Where it’s got to is in `PLAN-PROGRESS.md`.

## The first wedge

- **How you get it.** Linnet Rule has one more drawing in the desk, after the last of the survey jobs. It’s built at the bench like any other. Somebody who finished the jobs long ago gets it too (`LAST` in `src/content/surveys.ts`).
- **How you use it.** Open the gun, dial somewhere you’ve been, and there’s “Leave it ajar” beside the usual ways to go. The dial says in a sentence what would come through and what it costs before you choose. Three numbers can be kept to hand at the top of the list, and those take one press. There’s no new button on the screen.
- **What comes through.** For now, ice: any frozen world or glass desert. Water in the ring is a floor, and everybody on it slides (`src/world/wedges.ts`). What a number’s good for is worked out from the number, so it’s the same for everyone.
- **The one rule.** If your feet are in the ring, its rules apply to you. How well anybody’s feet hold is one question with one answer, whoever’s asking (`grip` in `src/game/footing.ts`). Guardians feel it less. Whoever’s with you gets the good of it and none of the harm. Townspeople step back, say something, and think no worse of you.
- **How it ends.** The edge flickers, the ice groans, and then the floor goes from the far side, back towards where you fired. The bit under your own feet is the last to go. Get caught and it’s a splash and a fright. Whoever was chasing you takes it harder, and is put on the bank. Nobody’s ever left in the water.
- **What shuts it early.** Leaving, going indoors or underground, losing, saving and coming back, or a scene that needs the room.

## How it’s made

- The map is never laid again. Only the squares in the ring are changed, and changed back (`freeze` and `thaw` in `src/world/map.ts`). Everything that asks about the ground gets the right answer without knowing why: walking, creatures finding their way, shots, the Pocket Door.
- The picture is the other world’s own ground, painted on the shape of this one’s, a bit each frame while the ring opens (`windows` in `src/game/render.ts`).

## Changed on the way

- Creatures used to have perfect footing on frozen worlds, and only you slid. Now they slide as well.
- The post on the far side of a gap won’t swing you back unless you have something to swing with. Until now nobody could have got there without it.

## New in the save

All optional. A save from any version since 1.1.0 opens.

| Field | What it is | Limit |
|---|---|---|
| `ready` | The numbers you keep to hand for leaving ajar | 3 |

An open ring is never saved.
