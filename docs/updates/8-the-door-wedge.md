# 1.8.0 · The Door Wedge

Leave a door ajar on a world you’ve been to, and a circle of the ground here goes by the rules over there. Everything else in this one grew out of that.

Good doors make long walks possible. Long walks go past strange places, and strange places give you strange doors. Things come out of the doors, and you can take them to towns. Towns pass ideas on to each other, which changes what their doors do, and now and then somebody’s heard of the next strange place. Then you set out again.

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
- **The rule.** A card’s two numbers. You get from one to the other a digit at a time, and the gun only catches where two places share a country or a law. Either country will do if a world’s stitched from two (`steps` in `src/world/routes.ts`). Every card has been solved before it’s dealt, and any step can be taken backwards. The middling card nearly always goes past somewhere that won’t settle, and says the needle shook. The other two are left to luck.
- **The dial on a route** shows where you can go from here and what you’d have in common with it. The better the scanner, the more it says: how bad it is, how many ways on there are from there, and then which ones.
- **Charges.** Every new world costs one, and you earn them by doing something where you are: gathering, fighting, helping somebody, opening something that’s shut. Two to a world and no more. The number’s on the portal gun’s own button. Somewhere that won’t settle takes two to get into, and gives you both back for getting through it.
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

## Bring it with you

Something lives on the other side of the door, and sometimes one of them wanders out. It looks round for a second or so first, and that’s your chance to fold it up. The dial says how likely it is and what it might be, for anywhere you’ve been or can see that far into.

- **Keeping one.** Fold it with the Rift Trap and walk up to it before it’s back. The Side Pocket holds one, and the Other Pocket holds one more. You think of the first when something first comes through, and the second when one you’ve let go has settled down. The things that come out of a tear in the air can be kept as well. People and guardians can’t.
- **In a fight.** It’s at the top of the dial, and it comes out in front of you in one press. It goes for whatever’s nearest, and that might be you. After half a minute it’s had enough, and it’s just a wild one again until you fold it up. It rests in the gun, about a third of the way back each day.
- **For good.** Out of a fight you’re asked. Eight kinds will settle somewhere: the Hive Lancer, Moss Golem, Snow Wolf, Slag Beetle, Lantern Angler, Angry Advert, Blue-Flame Fox and Bone Slime. Each does one thing to the place, and you find out what by trying it. Once you’ve seen it, it’s on that creature’s page.
- **When it goes wrong.** After five days, if anybody lives there, it’s a nuisance to one of them, and there’s a notice about it on the board. Bring it the one thing it wants, or fold it up and take it away. There’s no pay. People ring you about it, and the pedlar’s heard.
- **Not everywhere.** It won’t settle in the story’s own worlds, or strange ones, or where its kind already lives, and there’s only ever one to a world.
- **On a route,** one you folded up on the way is part of what stays behind if you call it in.

## What they know

When you put two towns through on the Exchange, you can give them something to talk about. The first town you pick is talking and the second’s listening, and the second’s the one it changes. It takes two days, and by five they’re doing all of it.

- **Six ideas.** You can pass one on once you’ve been somewhere they do it. Everything here is something to use, either in the town or in the ring.

| Idea | In the town | Left ajar |
|---|---|---|
| A cure for sleep | Nobody goes to bed, and there’s a stall open all night | It stays open half as long again |
| Every war ended level | Raiders turn up with a ball. You can play, and you can ask for a match | People have half-time. Hit one and it’s off. Animals never heard of it |
| Winter, sold by the day | A machine sells you snow till this time tomorrow, and the water freezes over | It brings its winter, wherever it’s from |
| The sea awaits an apology | The shore goes out, a tile and then two, and leaves things to find | The water goes, and you can walk on the bottom |
| Music holds up the buildings | They sing when there’s trouble near the houses, and it mends you. Raiders don’t get a door down | You take less, and nothing knocks you over |
| One birthday for everyone | Every five days there’s cake, a quarter off, and a parcel | What follows it through is on your side for a while |

- **Some go together.** If a town knows the right two, they turn into something else. The game says when a pair might, and you find out by trying.
- **Room for two.** A third pushes out the oldest one you gave them, and the screen says which before you do it. What a town always knew it never forgets.
- **They get about.** Now and then a town that’s known something for five days tells another one on the wire that’s got room for it. One time in four it turns up where there isn’t a wire. You hear about it on the party line. They never push anything out by themselves.
- **Somebody’s cousin.** Sometimes the party line has a rumour about a strange number, and it leans towards a kind you haven’t seen. It’s always somewhere real. Each town on the wire that you ask knows one digit. When you’ve got them all it’s on your dial, and there’s a card for it on the rack if you’d sooner walk.

## Flooded

The sea goes out and comes back, all day long, and the people who live there set their watches by it. It’s always somewhere with a shore. Sand is what goes under, and anything green doesn’t, so you can tell what’s safe by what you’re standing on.

- **The place.** At low water there are weed, wrecks, chests and one or two odd things out on the bottom, and ways across that aren’t there at high water. A bell goes before it turns, and you can hear it from anywhere. Houses, roads and the way into town are always dry.
- **Being caught** carries you to the nearest dry ground. You’re cold and a bit slow for a moment. It never hurts.
- **What it’s for.** Somebody there has a job for you that can only be done at low water, and it ends in a choice. One way round, the world’s ordinary afterwards.
- **Left ajar.** The water’s out when the ring opens, for about four seconds. Then it comes in from the middle, stops for about four more, and goes out again. A lake shows its bottom while it’s out. Whatever’s in there when it comes in gets carried to the side that’s furthest from you, and doesn’t enjoy it. Doorsteps stay dry.
- **A door on anywhere ordinary, opened in Flooded,** keeps the sea out of it for as long as it’s open.

## The Endless Road

One street, laid by hand, and the same street whichever of its numbers you call. You walk off one end and come in at the other. It’s quiet, and it’s always ten to four.

- **Getting off it.** Each time round, something’s a little bit different. If you go and look at what’s changed, that counts. If you walk past, it goes back to how it was, and it comes round again later. Miss it twice and there’s a gentle hint. Looking at the wrong thing costs nothing.
- **Nothing changes while you’re watching.** It’s always out of sight when it does.
- **Who’s on it.** Nobody who wants to hurt you. There’s somebody to meet and something to decide, and afterwards the road’s got an end, with that number’s own town on it. Any other road with the same trouble is shorter and different.
- **Calling it in always works.** So does putting the game down half way.
- **Left ajar.** You walk out of one side of the ring and come in at the other, and so do your friends, your shots and whatever’s after you. Whoever’s chasing works it out after a go or two. A shot goes round three times at the most, and one that was meant for you can hit whoever fired it. You can see a faint copy of yourself where you’d come in.
- **Getting out of the ring.** Stand still at the edge for a moment and it lets go of you. It lets everybody go when it’s closing, and it’s never got hold of you till you’ve gone in.

## All of it together

- **A strange world on a route** pays for itself. The door to it is yours there and then, and you can use it for the rest of the walk.
- **Something you fold up on a route** is one of the things you stand to lose, until you get where you’re going.
- **A rumour ends in a number**, and once you’ve got the rack there’s a card that walks you there.
- **It comes along a bit at a time.** The rack waits for the gun, a scanner and five worlds. The wedge waits for the last of the surveys. Creatures wait for the wedge, and ideas for the switchboard.
- **There’s no new button on the playing screen.** It’s all in the dial, the garage, the desk and the Citadel.
- `tests/loop.test.ts` tries the ways these meet. `tests/soak.test.ts` has careless players do all of it in no order, and shut the game in the middle.

## How it’s made

- What comes out, keeping it and letting it go is `src/game/pocket.ts`. How a place changes around one is `src/game/lodgers.ts`, which is told by the same code that remembers everything else you’ve done somewhere (`src/game/deeds.ts`). What each of the eight is like is in `src/content/strays.ts`. Something let out of the gun is still an enemy, and it only chooses who to go for differently (`marks` in `src/game/combat.ts`).

- What a town knows is `src/game/ideas.ts`, and `src/world/ideas.ts` says what each idea is and what it does to a number. The match is `src/game/kickabout.ts`. The sea going out is one more kind of ground (`T_FLAT` in `src/world/map.ts`), laid over the country when you arrive, so the world itself is as it always was.

- What rules hold *here* is one place to ask (`src/game/ground.ts`). Everything that used to ask what world it was in now asks about where somebody’s feet are. With no ring open the answers are the old ones, and so are the dice.
- What a ring does by itself, and what it does to a blow or a shot, is in `src/game/leaks.ts`.

- A route’s one record on the save, and everything about it is in `src/game/route.ts`. Other parts of the game only tell it when something’s been done (`G.worked`), ask it whether a way out goes the right way (`detour`), and let it say what falling costs (`fallen`). With no route, none of them do anything.
- Time in Still is `src/game/pace.ts`: one answer to how much of a frame anybody gets, whoever’s asking. Backwards is `src/game/wane.ts`. Both ask about the ground under somebody’s feet, so the world and the ring are the same code.
- The tide is `src/world/tide.ts`. Nothing in a map says how high the ground is, so it’s worked out from how far each square is from the shore: two tiles out and two tiles in. Three cut towns in half. `src/game/swept.ts` carries off whoever it catches, in the world or in a ring.
- The road is `src/world/road.ts`: one length of it, with half as much again of the same at each end, so you never see where it’s joined. `src/game/rare/endless.ts` moves you back a length when you pass the end, and the picture with you, and everything else to wherever it’s nearest to you. The town at the end is that number’s ordinary world and hasn’t been touched. The ring is `src/game/again.ts`.
- The bottom’s painted once, with the water out. The water is drawn over it (`src/game/tidewater.ts`), one square of the screen at a time.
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
| `pocket` | What’s folded up in the gun: its kind, where it’s from, how it is and how many it’s seen off. If one was out when you stopped, it’s back in | 2 |
| `routes` | How many you’ve finished, which cards have been dealt, and today’s best | |
| `rumour` | The number somebody’s cousin went to, which digits you’ve been told, and who by | 1 |
| `worlds[n].ideas` | What that town’s been told, the day it was, and which town told it if it wasn’t you | 2 for each world |

`story.kinds` is how many sorts of strange number there were when the save was last opened. When there are more, the list of places to leave alone is filled in again.

Letting one go is one more thing you’ve done somewhere, kept with the others in that world’s `deeds` (`loose`, `calm` and `took`), and never one of those that gets forgotten to make room.

Snow you’ve bought is kept with the world as well, with the minute it’s paid till.

An open ring is never saved. A route that doesn’t add up is let go of when the game’s opened, and nothing found on it is lost.
