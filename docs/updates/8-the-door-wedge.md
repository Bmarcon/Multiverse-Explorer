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

## The Long Way Home

- **How you get it.** Once you’ve got the gun, a scanner and a few worlds behind you, there’s a rack of cards by the ring at home, with a note from Linnet Rule. Nothing changes until you pick a card and set off.
- **The rule.** A card’s two numbers. You get from one to the other a digit at a time, and the gun only catches where two places share a country or a law. Either country will do if a world’s stitched from two (`steps` in `src/world/routes.ts`). Every card has been solved before it’s dealt, and any step can be taken backwards.
- **The dial on a route** shows where you can go from here and what you’d have in common with it. The better the scanner, the more it says: how bad it is, how many ways on there are from there, and then which ones.
- **Charges.** Every new world costs one, and you earn them by doing something where you are: gathering, fighting, helping somebody, opening something that’s shut. Two to a world and no more. The number’s on the portal gun’s own button.
- **Call it in.** It’s where Go home was, and it works from anywhere at once. It lists what stays behind first: half of what you’ve found since you set off and still have, and half the credits. Never what you started with, never your key ring, and never anything you’ve learned.
- **Falling** costs the same, and half of what you dropped is lying where you fell.
- **Getting there** pays by how bad the places were that you went through, and the button goes back to taking you home.
- **Doors you can leave ajar** are the three you packed, and anywhere you’ve already passed.
- **What’s only on routes.** Whoever walked it before you may have had to call it in too, so there’s a satchel near some landmark in each new world, and a chalk arrow where you come in that says which. It’s better the worse the world is.
- **Today’s route** is the same for everybody until midnight. It keeps your fewest hops. Missing a day costs nothing.
- **It keeps out of stories’ way.** No route goes through a world a story has a use for, and the rack waits while a story’s waiting for you. If a story takes you home, the route’s let go of and you keep everything.
- Whoever’s with you has an opinion about pushing on.

## Two more that won’t settle

These don’t give anything away about how they end.

- **Still.** Nothing in it goes unless you do. Walking, swinging, rolling and holding the field up all count; looking round, talking and thinking don’t. Everything stops together: creatures, what they’ve thrown, the red marks on the ground, burning, poison, and anything that was about to happen. You don’t mend or fill up by standing about.
- **Backwards.** A first blow lands, and never finishes anything. After that, hitting something mends it. Get well away and leave it alone, and it fades, and it’s yours when it goes. Standing over it doesn’t count, and burning and poison do nothing. Your friends work it out and leave hurt creatures be.
- **Guardians.** They only slow down in Still, and they fade slowly in Backwards and wait for you to land the last blow.
- **Each has somebody who lives there**, a page in Discoveries, a card, a song, and something to decide at the end. There’s one of each person for each save. In a second one there’s something else to find.
- **You earn the door.** Until you’ve seen one through, leaving it ajar brings the ordinary country underneath, and the dial says there’s more to it. After that its own rule comes along. Each number’s earned by itself.
- **How often.** Each is about half as common as Midnight, Mirror or Sleeping. They were picked from numbers that were ordinary, so none of the old ones moved. Anywhere a save already knew stays as it was.

## How it’s made

- What rules hold *here* is one place to ask (`src/game/ground.ts`). Everything that used to ask what world it was in now asks about where somebody’s feet are. With no ring open the answers are the old ones, and so are the dice.
- What a ring does by itself, and what it does to a blow or a shot, is in `src/game/leaks.ts`.

- A route’s one record on the save, and everything about it is in `src/game/route.ts`. Other parts of the game only tell it when something’s been done (`G.worked`), ask it whether a way out goes the right way (`detour`), and let it say what falling costs (`fallen`). With no route, none of them do anything.
- Time in Still is `src/game/pace.ts`: one answer to how much of a frame anybody gets, whoever’s asking. Backwards is `src/game/wane.ts`. Both ask about the ground under somebody’s feet, so the world and the ring are the same code.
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
| `route` | The route you’re on: both numbers, every world so far, charges, and what you had when you set off. Only there while you’re walking it | 400 worlds |
| `routes` | How many you’ve finished, which cards have been dealt, and today’s best | |

`story.kinds` is how many sorts of strange number there were when the save was last opened. When there are more, the list of places to leave alone is filled in again.

An open ring is never saved. A route that doesn’t add up is let go of when the game’s opened, and nothing found on it is lost.
