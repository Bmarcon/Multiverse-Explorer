# The Door Wedge (being built)

Leave a door ajar on a world you’ve been to, and a circle of the ground here goes by the rules over there. No version number yet: it gets one, and a page in What’s new, when all of it’s done. Where it’s got to is in `PLAN-PROGRESS.md`.

## The first wedge

- **How you get it.** Linnet Rule has one more drawing in the desk, after the last of the survey jobs. It’s built at the bench like any other. Somebody who finished the jobs long ago gets it too (`LAST` in `src/content/surveys.ts`).
- **How you use it.** Open the gun, dial somewhere you’ve been, and there’s “Leave it ajar” beside the usual ways to go. The dial says in a sentence what would come through and what it costs before you choose. Three numbers can be kept to hand at the top of the list, and those take one press. There’s no new button on the screen.
- **What comes through.** Ice, to begin with: any frozen world or glass desert. Water in the ring is a floor, and everybody on it slides (`src/world/wedges.ts`). What a number’s good for is worked out from the number, so it’s the same for everyone.
- **The one rule.** If your feet are in the ring, its rules apply to you. How well anybody’s feet hold is one question with one answer, whoever’s asking (`grip` in `src/game/footing.ts`). Guardians feel it less. Whoever’s with you gets the good of it and none of the harm. Townspeople step back, say something, and think no worse of you.
- **How it ends.** The edge flickers, the ice groans, and then the floor goes from the far side, back towards where you fired. The bit under your own feet is the last to go. Get caught and it’s a splash and a fright. Whoever was chasing you takes it harder, and is put on the bank. Nobody’s ever left in the water.
- **What shuts it early.** Leaving, going indoors or underground, losing, saving and coming back, or a scene that needs the room.

## The rest of the ordinary worlds

- **Every world does something.** A world with a law brings its law. One without brings its weather or its country: rain soaks everybody, ash drops embers, roots catch at whatever’s charging, deep water slows a shot down. There are twenty-five in all, each with a name and one sentence (`SAYS` in `src/world/wedges.ts`).
- **Two at once.** A law and a loud country come through together, never more than two. A world stitched from two countries brings the seam: one side of the ring’s one thing and the other side’s the other.
- **The ring wins inside it, and the world wins outside.** That goes both ways. A calm ring’s somewhere to stand in a thunderstorm.
- **Shots go by the ground they’re over,** so one can change halfway across.
- **It wears a crowd down. It doesn’t clear one.** Anything that happens by itself is marked on the ground first. Guardians feel about a third of it, lose no more than a small share of their health to any one ring, and never die of it.
- **Whoever’s with you** gets the good of it, isn’t hurt by it, and walks out from under lightning.
- **A truce** holds until you hit somebody.
- **Plenty** costs a crystal more, and never gives back crystals or anything there’s only one of. One creature’s second helping’s worth less than the crystal, so it’s for a proper fight.
- **The scanner** has a rough idea of what a world would do before you’ve been, and a better one knows its name.
- A few things out in the worlds notice what sort of ground they’re on. They aren’t listed here.

## How it’s made

- What rules hold *here* is one place to ask (`src/game/ground.ts`). Everything that used to ask what world it was in now asks about where somebody’s feet are. With no ring open the answers are the old ones, and so are the dice.
- What a ring does by itself, and what it does to a blow or a shot, is in `src/game/leaks.ts`.

- The map is never laid again. Only the squares in the ring are changed, and changed back (`freeze` and `thaw` in `src/world/map.ts`). Everything that asks about the ground gets the right answer without knowing why: walking, creatures finding their way, shots, the Pocket Door.
- The picture is the other world’s own ground, painted on the shape of this one’s, a bit each frame while the ring opens (`windows` in `src/game/render.ts`). The weather, the light and the dark over there are drawn on top, inside the edge only (`spill`).

## Changed on the way

- Creatures used to have perfect footing on frozen worlds, and only you slid. Now they slide as well.
- On an upright phone the dial says what a number’s good for right under the button. It used to be below the list, a scroll away.
- The post on the far side of a gap won’t swing you back unless you have something to swing with. Until now nobody could have got there without it.

## New in the save

All optional. A save from any version since 1.1.0 opens.

| Field | What it is | Limit |
|---|---|---|
| `ready` | The numbers you keep to hand for leaving ajar | 3 |

An open ring is never saved.
