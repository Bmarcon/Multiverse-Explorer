# Update 1 of 3: A Living Universe

Version 1.2.0. The plan, written before the code. What changed on the way is noted at the end.

## The idea

The game already remembers a great deal. It keeps opinions, opened chests, settled arguments and people who will not be coming back. Almost none of it can be seen from the landing spot. This update gives memory a body: things standing in the street, somebody waving, somebody not.

One rule holds the whole thing up. **What a world looks like is worked out from what you did there and how long ago it was.** Nothing about its appearance is stored. Load the save, move the clock, step through again, and the same answer comes out.

## 1. Consequences

| Piece | Where |
| --- | --- |
| Deeds: `{k, d, n?, x?}`, written where they happen | `src/game/deeds.ts` |
| Standing and visible changes, pure functions of (world, save, day) | `src/game/deeds.ts` |
| Putting changes on the map, noticing them, spreading word | `src/game/echoes.ts` |
| Story worlds, one hand-made list each | `src/story/echoes.ts` |
| Words | `src/content/echoes.ts` |
| Where each painted house keeps its windows and chimney | `src/world/houses.ts` |

- **Weights.** A task is worth a little, a defended raid more, a third way more than taking a side. A theft somebody saw counts against you, a blow more, a death most. *Feared* needs a lot of harm **and** harm on two separate days or to three separate people. *Hero* needs three different kinds of good and very little harm. Everything between is *wary*, *known* or *welcome*.
- **Time.** Feeling builds while it is deserved and drains when it is not: something at once, more after two days, the lot after five. Winning a place back takes about six.
- **When.** The dress pass runs on arrival only, next to `story.dress`. Nothing moves while you are looking.
- **Untouched worlds** have no deeds, so nothing is added and they match 1.1.0 to the pixel.
- **Story milestones** are read off the story's own flags by one table, so a scene cannot forget to write its deed.
- **Old saves.** The first time a world without deeds is looked at, its record is rebuilt from what the save knows, dated to the last visit.
- **Word gets round.** At most one piece of news a day. Somebody who likes you rings the machine, or the pedlar has heard something, or Dot took a message.

## 2. The garage

- Everything on show is derived from the save in the same way: keepsakes, mementoes, the photo board, corners. No placement and no inventory.
- Keepsakes are not items. They cannot be sold and do not take a bag slot.
- The wall and floor spaces are fixed, chosen so that every hotspot and path that was there still is.
- Jukebox, aquarium and cabinet join `UPGRADES` in the `garage` group.

## 3. Companions

- One action button. It belongs to whoever is walking with you, and to Crumb when nobody is.
- `target()` in `foes.ts` gains one override: something a foe has been told to look at, with an end time. Leashes and attack limits do not change.
- Reactions are data. Each names its speaker, its condition, how much it matters and whether it repeats. Conditions only read the save and the room, so a test can walk every one of them.
- Pair arcs are ordered beats with a day between them, one to a visit home.

## 4. Small things and keeping track

Footprints, scattering animals, lit windows, storms, chimneys, grass, a shooting star. Names, favourites, notes and search for worlds. Any task can be tracked. A photo mode.

## What the save gains

All optional, all checked in `mendSave` and `mendWorld`, all capped.

| Field | Holds | Cap |
| --- | --- | --- |
| `WorldDelta.deeds` | what you did here | 24 |
| `WorldDelta.noted` | changes already written up | 40 |
| `WorldDelta.name`, `note`, `fav` | yours, from the dial or journal | 24 and 240 letters |
| `Save.said` | remarks already made, by companion | 300 |
| `Save.track` | the task you are following | 1 |
| `Save.show` | what is in the cabinet | 9 |
| `story.*` | dates of a few garage and pair beats | fixed keys |

## Not sure, so assuming

- **Does Tam need a memory?** He gets one. He is a resident of Hollowmere once he is well enough to be outdoors, so he follows the same rules as everybody else.
- **Should being feared cost more than looks?** Yes, a little: shutters, dearer prices, a watch. Nothing you need for the story is ever behind it.
- **Who answers for a world whose friends are dead or gone?** Nobody rings from there. The pedlar can still have heard.
- **New art.** The brief asked for reuse first. Three sheets were made with PixelLab because nothing existing would do: street dressing (boards, shutters, a laid table, bean rows, a snowman), garage furniture, and the keepsakes.

## What changed on the way

- **The garage window arrives after the prologue.** The first ring takes some bricks out of the wall, and a window is what goes in the hole. A new game opens on exactly the room it always did.
- **Crumb's nose** gets better after three finds. The others improve after you’ve run an errand for them, and she doesn’t have one.
- **Nothing goes for Crumb.** Foes used to be able to pick her as a target. In this story, of all stories, they no longer can.
- **Sable's crab** also works on people who have not noticed you yet, so it can be used to slip past.
- **Two more pairs** talk to each other than the brief asked for: Sable and Thessaly, Runa and Juno.
- **Remarks about the ending** are only made by companions who were with you for it.
- **Squalls** follow the world's clock, not yours, and leave the story worlds alone. Their weather belongs to their scenes.
- **The signpost on screen** keeps a world's real name. The dial, the map and the journal use yours.
- **Notes and stars** can go on a number you have never opened.
- **Letters for a controller** were needed for names and notes. They also fix naming yourself in a new game, which could not be done from a controller before.
- **Halden's street lamps** were scenery. The relay now lights them, those by the doors first.

## Mended along the way

- The argument in Hollowmere could start on top of another conversation, if you spoke to somebody just after the boiler lit, and leave the game stuck.
- Things dropped at your feet could skid somewhere you could not reach.
- On a narrow phone, messages were stretched down the screen instead of sitting together at the top.
- "Worlds visited" counted worlds you had only looked up.
- Long pages could not be read to the end without a mouse or a finger.

## Left for later

Seams for the next two updates: `OWN` in `echoes.ts` takes a hand-made set of changes for any seed, `Happening` in `company.ts` is the list of things companions can remark on, `SHOWN` in `home.ts` is what can go in the cabinet, and `tasks()` in `track.ts` is what can be followed.
