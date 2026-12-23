# What Multiverse Explorer needs next

A review of version 1.4.0. No story spoilers beyond what `DESIGN.md` already gives away in its first pages.

## The answer

Yes, update it, but don't add more of the same. The game already has a great deal in it: 44 creatures, 30 weapons, 6 mysteries, 8 named bounties, and towns that remember you. What it lacks is **a loop that makes the next number matter**. Exploring rarely changes what you can do, and what you bring home soon has nowhere to go.

No set of features guarantees a hit. Depth you can improve. Being found is separate work (see "Release").

## How this was checked

- Built it and ran the tests: 438 of 438 pass. The browser tests were not run.
- Took screenshots of the opening, menus and eight random worlds by script. I did not play it by hand, so I have no view on combat feel, pacing or how the story lands.
- Generated 2,000 random worlds and counted what was in them.
- Read about comparable games. Most sources were reviews and guides, not developer talks, so the comparisons also lean on general knowledge.

## What's already strong

- **The hook.** Every number is a world, the same one for everybody, and you can dial any of them early.
- **Memory.** Places change with what you did there. Few games this size do that.
- **Art and writing** have a clear voice, and the worlds look different from each other.
- **Engineering.** Saves, offline play and tests are in much better shape than most indie releases.

## Beside games that did well

| Game | What keeps people playing | You have | Missing |
| --- | --- | --- | --- |
| Stardew Valley | A home goal (the Community Center) that wants things from everywhere | A garage that fills by itself, bench upgrades | A goal that asks for particular finds from particular places |
| Terraria | New gear opens new places | New gear mostly raises numbers | Places you can't get into *yet* |
| Outer Wilds | What you learn is the key | Mysteries, seed clues | More of this, outside six stories |
| No Man's Sky (at launch) | Criticised for endless worlds that soon felt alike | The same risk | Landmarks that differ from world to world |
| Zelda-likes, metroidvanias | "I'll come back for that" | Nearly everything is open on arrival | Reasons to return that aren't a task or a timer |
| Balatro | Players pass seeds around | Seeds that are identical for everyone | Any way to show or share one |

## Where depth runs out

1. **No gates.** Every trail is laid to be walkable. Apart from Seed Zero and the levers underground, a world holds nothing you can't reach on day one.
2. **The economy fills up.** Building all 27 craftable weapons and all 28 upgrades takes roughly 10 to 15 thoroughly cleared worlds of materials and credits. The exception is the rare null shard for the Null Cleaver. After that, loot means little.
3. **Weapons are interchangeable in a fight.** Creatures are already sorted into flesh, armour, machine and Quiet, but that only changes the sound and the sparks.
4. **Repeats arrive early.**
   - A typical player has seen 90% of the 30 landmark types after about 12 worlds, and each type behaves much the same everywhere.
   - There are 7 kinds of ordinary job with 2 request lines each, at about 3 jobs a world. Repeats start by the second or third world.
   - Fishing, the dish and the strength bell are the same needle game.
   - Every stairway leads to the same style of underground.
5. **Exploring is taxed.** Some first arrivals have a witness. Leave without buying their silence and heat rises, and at 3 bounty hunters can come. In my scripted run, nine worlds with no fighting and no talking ended at "Hunters know your face."

## The updates, in order

### 1. Reasons to dial (the one that matters most)

One loop: **someone asks → you work out a number → you get in using a tool → you bring something home → it opens the next request.**

- **Surveys.** The Citadel asks for worlds by description: "somewhere with low gravity and a shipwreck", "a town at odds where you're buried". You hunt for it with the scanner, telescope, rumours and the dial's search. `seek()` in `profile.ts` already finds seeds by property, so requests can be guaranteed solvable.
- **Field tools**, four or five, each opening something: a line to cross gaps, a heat coil for ice, a phase step for sealed walls, a tuning fork for crystal. Each should also do something in a fight.
- **Sealed places** in ordinary worlds that need those tools, pinned on your map when you first see them.
- **A home project** with visible stages that eats materials and particular finds. The wires between towns are a good base: start them mid-game and make them cost things, not only after relighting.

Lay gates on top of existing worlds with their own random stream, as rare worlds do, so no number changes and the fingerprint test still holds.

### 2. Fights that ask you to choose

- Give the four materials strengths and weaknesses (shock against machines, heavy blows against armour).
- Let statuses combine: chill then heavy shatters, shock spreads in rain.
- Add one or two mod slots per weapon, filled by rare finds.

This is probably the cheapest large gain.

### 3. Fewer repeats

- Three or more versions of each landmark, chosen by the world's law, country or history.
- Job requests voiced by temperament, and some jobs with a second step or a twist.
- An underground per country group, each with one rule of its own.
- Replace two of the needle games with different ones. Cooking or a garden would give the herbs somewhere to go.
- Make witnesses matter when you've done something, not for arriving.

### 4. Numbers worth passing on

All of it works offline.

- A **world card**: photo mode plus the name, number and scanner line.
- A **number of the day**, worked out from the date, with one small challenge.
- A **survey book** with completion by country, law and people, so there's something to finish.

## Release

A game can't be a hit while it's a file people have to sideload.

- **Watch five to ten strangers play the first hour before building anything.** This would tell you more than this review can.
- **Ship a short demo** ending after Hollowmere, on the web (`tools/page.mjs` already makes a web copy). Put up a store page early to gather wishlists.
- **Rick and Morty.** A scientist in a garage, a portal gun and a Citadel will draw the comparison, and "portal gun" also calls up Valve's Portal. Consider your own terms before a public launch. This isn't legal advice.
- **AI disclosure.** The README says the art came from PixelLab. Steam's content survey asks you to declare AI-made art, and some buyers react to it.
- **Name.** A quick search found no game with exactly this title. That is not a trademark check.
- **Signing key.** Use a private one for any store, as the README already says.

## What I'd do first

Watch the playtests, then prototype surveys plus **one** field tool with one kind of sealed place. If players start dialling to find things, build the rest of update 1. If they don't, you've learned it cheaply.

## Sources

- [Stardew Valley wiki: bundles](https://stardewvalleywiki.com/Bundles)
- [PCGamesN on Stardew Valley's map](https://www.pcgamesn.com/stardew-valley/map-design)
- [Terraria wiki: game progression](https://terraria.wiki.gg/wiki/Guide:Game_progression)
- [Game Developer on Outer Wilds and curiosity](https://www.gamedeveloper.com/design/live-die-repeat-how-i-outer-wilds-i-piques-curiosity-in-an-ambivalent-solar-system)
- [PC Gamer: No Man's Sky review](https://pcgamer.com/no-mans-sky-review)
- [Game Developer on metroidvania design](https://www.gamedeveloper.com/design/the-foundation-of-metroidvania-design)
- [Balatro players sharing seeds](https://steamcommunity.com/app/2379780/discussions/0/4346606879507996239)
- [Steam AI disclosure, summarised](https://ai-game.dev/blog/steam-ai-generated-content-disclosure) (check Valve's own documentation)
