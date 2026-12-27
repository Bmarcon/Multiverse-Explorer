# 1.6.0 · Clear as a Bell

What this update set out to mend, what it did about it, and what it left alone. No spoilers.

Nothing in the story has changed. This one went through the game as somebody new to it would, on a phone, a folding phone and a computer, and wrote down everything that was hard to read, hard to hear, hard to find or hard to press.

## Easier to read

- **One lettering.** The old one had letters that looked like each other. Everything is in Jersey 15 now, and the small words in the world itself are drawn by hand (`src/engine/glyphs.ts`). Options has a text size.
- **Worlds with a rule of their own** say what it is when you land: “Things break easily here. Every hit does more harm, yours and theirs.” (`LAWS` in `src/world/profile.ts`)
- **What people say.** Conversations, narration and notices were rewritten so that each line says one thing and follows from the last. Riddles are kept for the places that are meant to have them.
- **More of it.** 500 new everyday lines: two more for each of the 34 ways history can have gone (`HISTORY_TALK`), and more for every kind of land, local law, people and trade, for family, friends and rivals (`TIE_TALK`), and for tips about other worlds (`TIP_WAYS`). Nobody says something you’ve just heard.
- **Amounts** are written the way you’d say them: “3 glass lenses”, “some cloth” (`src/content/amounts.ts`). Jobs say what’s wanted, how many, who for and where.
- **“World” and “number”**, wherever it used to say “seed”. Seed Zero keeps its name.
- **The story so far** is in the Journal, and only tells you what you’ve seen (`src/story/sofar.ts`).

## Easier to find

- **The map page** draws the place from above, with everything you know about on it, nearest first. Choose any of it and the arrow at the edge of the screen takes you there: out through the door if you’re indoors, up the stairs if you’re underground. It works in the garage, the Citadel and its halls too (`src/game/spots.ts`, `src/ui/chart.ts`, `src/ui/mappage.ts`).
- **A small map** on the playing screen, which Options can turn off.
- **Nothing overlaps.** Lessons, notices, the goal, the small map and the buttons keep clear of each other on every size of screen, and a left-handed player’s small map no longer sits under the Talk button.
- **What a thing’s for, and where it comes from.** The bag, the bench and the shops say so, and name a world you’ve been to if there’s one that has it (`src/game/stuff.ts`).
- **Relics you haven’t found** show as shadows, with a word about where they turn up.
- **What’s new** on the title screen, for anybody coming back (`src/content/news.ts`).

## Easier to play

- **Lessons** the first time each button has a use, one at a time, and gone for good once you’ve done it (`src/game/lessons.ts`). Hints in Options turns them off.
- **Buttons that listen.** A press that comes up to a quarter of a second early is kept until there’s a hand free for it. A roll goes the way the stick is pushed, and cuts a swing short.
- **Swings.** Everything that’s swung draws an arc of the right reach, and the hero has five poses for it instead of three.
- **Numbers over people’s heads** drift aside and fade sooner. Nobody you’ve brought with you offers a chat in the middle of a fight.
- **A long list of replies** says when there’s more to it.
- **Your own keys.** Options, under Controls, lets a keyboard player put anything on another key (`src/engine/keys.ts`). If there was something there already, the two change places. Every hint and label says the new one.
- **Controllers by name.** Hints say Square on a PlayStation controller and ZL on a Switch one, and not just what an Xbox one would say (`src/engine/pads.ts`).
- **Save battery**, in Options, draws 30 to 48 frames a second instead of as many as the screen can show.
- **Running** on long walks happens by itself when nothing’s after you. Holding Roll still does it at once. Options can turn it off.
- **Options** are in groups, and a controller rumbles where a phone would buzz.
- **Mouse and keyboard together.** Swinging with J, K or L goes at the nearest enemy, and clicking goes at the pointer, whichever you used last. The pointer’s a crosshair over the game, and hides when it’s left alone.

## Music and sound

- 28 written songs (`src/engine/tunes.ts`), played by a small band made in the game itself (`src/engine/band.ts`). They share one tune, which is somebody calling Biscuit. Drums come in when a fight does.
- Hits, rewards and menus made again, and rewards are in the key of whatever’s playing. Footsteps ring in caves. Birds, crickets, gulls, frogs, drips and chimes are where they belong.

## Nicer to look at

- **Faces.** 231 new ones, for 87 people, and that’s nearly everybody. They follow the line: glad, sad, angry, shocked or worried (`MOODS` in `src/ui/core.ts`, `po_<who>_<mood>` in `art/raw`). A line’s sign with a minus in front of it changes the face and leaves the sign out. Anybody without that face keeps their own.
- **Four more neighbours**: a sister, a reader, a guard and a traveller (`sister`, `reader`, `guardw`, `nomadw`). Sister Linnea finally looks like one.
- **Names that suit people.** Names are dealt out by a world’s number without a look at who’s getting them, so there were owls called Woolsey and bearded men called Agnes. `suit` in `src/world/people.ts` puts that right once a town is finished, and sees that no two people share a name. Anybody in a town you’d already been to is still called what you know them by.
- **Four more story pictures**: the first sight of the ash harbour, the choir and the empty street, and what the clinic finds in your blood.
- Frames, buttons, tabs, bars and the New Game page, redrawn to fit a phone, a fold and a wide screen.
- **The ground.** It was one small tile laid in rows for ever, like wallpaper. Now it’s laid in drifts that don’t line up, some of it quieter than the rest, with flowers, pebbles, shells, leaves or embers about, depending on the country. Water and paths too. It’s only paint, so no world has moved (`src/game/floor.ts`).
- Lamps, windows, fires and signs glow after dark, and the light fades out softly.
- A vault shows how many of its pylons are awake, and stands open once you’ve been in.
- The Citadel has things lying about in it, and people there stop and talk to each other.

## Mended

- Something going wrong inside one frame froze the game for good. It carries on now, and says so if it keeps happening.
- Walking stuttered in any world with a tint of its own, which is most of them. Every tile of every new stretch of ground was tinted separately. It’s painted first and tinted once now, and the ground ahead is painted a few thousandths of a second at a time. On a computer slowed down to a phone’s pace, the longest wait went from over a second to a twentieth of one.
- Rain couldn’t be heard after coming out of a house.
- One of the disagreements in town, about a portrait, had every part of it in the wrong place.
- One click on the game made the J, K and L keys aim at the mouse pointer from then on.
- Notices came up on top of the story pictures. They wait until the picture’s over now.
- People who’d moved to the Citadel, or were visiting, couldn’t trade.
- Changing weapon in the middle of a burst from the nail driver caused an error.
- People whose clothes come in another colour had a face to match. A portrait’s skin is left alone now (`src/engine/hue.ts`).
- On a short screen, half of what a weapon does was off the bottom of the page.
- A few trees and six portraits had bits of their background left on them.

## New in the save

All optional. A save from any version since 1.1.0 opens.

| Field | What it is | Limit |
|---|---|---|
| `story['h_l_…']` | Lessons you’ve had | 10 |
| `worlds[n].flags.named`, `story.v16` | A town you’d been to before names were matched to faces, and that this has been seen to | 1 each |
| `settings.text`, `settings.mini`, `settings.keys`, `settings.lean`, `settings.run` | Text size, the small map, keys you’ve moved, Save battery, and running by yourself. Kept with the settings, not the save | – |

## Left alone

- No world has moved. The prints from 1.1.0 still match. A new town has the same people in the same places with the same jobs; it’s only what some of them are called, and which of two people does the job.
- Nothing has been added to the story, and no ending is different.
- The balance of fights. An ordinary player still wins the big ones, and still drops below half on the way.
