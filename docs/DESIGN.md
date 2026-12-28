# Multiverse Explorer: design

Offline, top-down pixel-art RPG for Android and Windows. One codebase, one save format.

## 1. The idea in one paragraph

You are a scientist who lives in a converted garage. One night a man in a grey coat stepped out of
the air, killed your dog Biscuit, said he was sorry, and left. You built a portal gun out of the
residue he left behind. Any number you dial is a world, and the same number is always the same
world. You cannot find him by being strong. You find him because people in other worlds met him,
and they decide whether to tell you.

**Theme.** In every world you are the same person after a different day. The enemy is not a man,
it is being unanswered. The Quiet eats what nobody talks to. The way to beat it is company.

## 2. The force that drives the player

| Pressure | How the player feels it |
|---|---|
| Who was he, and why the dog? | Every act answers one question and opens a worse one. |
| His home seed is five digits long | Five people each know one digit. The digits are different in every save, so they must be learned. |
| The Quiet | From Act III it spreads into worlds the player knows. Seed Three, the first place that was kind to you, starts losing its voices. |
| The garage | It changes after every act: the answering machine, the neighbour, the empty bowl, who is sitting at the bench. |
| Traces | Random worlds carry signs of him: a cold camp, a dog treat, a person who will not discuss it. |

A persistent objective line and compass always say what to do next. The player may ignore it.

## 3. Story spine

**The truth.** The stranger is you, from Seed Zero. In his world Biscuit ran through the first rift,
came home a week later, and something came back wearing her. It took everyone's voices, then
everyone. He believes that the dog always goes first, so he goes from world to world and gets there
before she does. Yours is number 412. He has never been right: the empty worlds lie along *his*
route. Neither dog carries anything. Each gate he opens lets it through.

| Act | Place | What happens | What is learned |
|---|---|---|---|
| Prologue: The Coil | Garage | Fix the coil with Biscuit underfoot. He arrives. Nineteen days later the gun works. | The number **3** is burned into the residue. |
| I: Seed Three | Hollowmere, a frozen village built around a clinic | A boy sees you arrive. The clinic boiler is dying and Dr. Ilse Maren wants three ember crystals. Bram Holt is hoarding three for his own family; a crab the size of a cart is sitting on more. | A man with a dog bite paid for silence. He wept while she stitched him. Digit 1, a blood vial, the Citadel channel. |
| II: The Names He Used | The Citadel, then three worlds in any order | **Seed 47, Cinder Key**: a cartel on an ash island bought its rift gate from him. **Seed 112, Moss Choir**: they call him a saint, and they are going quiet. **Seed 808, Halden**: nobody left at all, and a dog waiting outside a garage. | Three digits. A crate of 411 dog collars. A log recorded in your own voice. |
| III: Four Hundred and Twelve | Citadel, garage, Hollowmere | The blood is yours. He is sitting at your bench. Then Hollowmere goes quiet and you hold the clinic with whoever still likes you. | He believes the dogs carry it. |
| IV: The Witness | Seed 2600, the glass desert | Juno Azar used to travel with him. Your face frightens her. She opens the archive for five pieces of evidence, a good name, or somebody who has dealt with the Wyrm. | The dead worlds follow his route. Digit 5. The Null Stabilizer design. |
| V: Seed Zero | His garage | Allies come if they have reason to. Tell him, or fight him. Then the Quiet, wearing Biscuit. | |

**Endings**
1. *The Long Walk Home*: he learns the truth and holds the door from the inside.
2. *Four Hundred and Thirteen*: you kill him, and you hold the door yourself.
3. *The Answered*: living people in six different worlds each hold a line, so nobody has to stay. It needs
   real relationships, and it is the best ending because the theme says so.

An epilogue shows a card for each person whose life you changed. Free play continues afterwards.

**Writing notes.** Contractions, short boxes, one joke at a time. Dialogue lives with its scene in
`src/story`; everybody else's words live in `src/content`. The sentences in `src/content/evidence.ts`
under `EV` are written into saves and must never change. Edit `EV_TEXT`, which is what players read.

## 4. The loop

explore → investigate or fight → learn → return to the garage → craft and upgrade → next world

And round that, a slower one: somebody asks for a place by what it’s like → you work out a number → you get into
something shut with a tool → you bring a find home → the Exchange grows, and somebody asks for something harder.

The portal gun can also be dialled out in the field, so a trip may cross several worlds before it ends at home.

**The long way home** is a trip that has to. A card gives two numbers, and you walk from one to the other a digit at a time,
between places with a country or a law in common. Each new world costs a charge, and charges come from doing something where you
are. The gun won’t take you home for nothing: calling it in is instant, always works, and leaves half of what you found behind.
Nothing you set out with is ever at risk. It’s always solvable, always reversible, and nobody has to do it.

## 5. Worlds

* Dial 0 to 999,999,999. Generation is a pure function of the seed. What the player changed is
  stored separately as a per-seed record and applied on top.
* A seed fixes: biome, landform, civilisation state, architecture, species mix, danger 1 to 10,
  weather, palette, wildlife, resource richness, points of interest, people and their ties, one
  **divergence** (what went differently) and one **echo** (who *you* are in that world).
* **Biomes (15):** frost, ash, verdant, fungal, glass desert, drowned coast, meadow, crystal waste, ruined city,
  autumn wood, bloom, neon district, sky islands, coral reef, bone waste. Two of them may share one world along a seam.
* **Landforms (6):** island, valley, river, lake ring, archipelago, open plain.
* **States (7):** thriving, village, outpost, cartel-held, at odds, hermit, lonely.
* **Lonely worlds** have no people. They have belongings, logs, and a reason that can be pieced together.
* **Echo:** never born, well loved here, wanted here, buried here, ordinary. It shifts first impressions.
* **Points of interest:** crash site, crystal grotto, raider camp, den, shrine, vault with three
  pylons, monolith, radio mast, cold camp, grave, caravan, old well.
* **Seed tips are true.** When someone says "dial this, the ground glows", the game searched real
  seeds and found one where it does.
* Authored seeds: 3, 47, 112, 808, 2600, the player's personal Seed Zero, plus small secrets such
  as 0, 42, 404, 777 and 1337.
* **Rare worlds.** About one number in 100 breaks a rule. The number decides, on a stream of its own, and the
  world underneath is the one it always had. Each kind is one file in `src/game/rare/` that lays things over the
  map and changes `rule`, which the rest of the game reads. Midnight, Mirror and Sleeping came first. Still and
  Backwards are half as common, picked from what was left. Each has somebody in it, a new way to play for a quarter
  of an hour, and something to decide. A number a save already knew before a kind existed never turns into one.
* **Mysteries.** Six stories with no quest arrow, in `src/story/mysteries/`. Each describes itself: which worlds suit its
  hook, what it lays down, what the journal may say, and one nudge if you’re stuck. They start after the first visit to
  the Citadel, one at a time, in an order settled with the save. The journal only ever holds what you’ve seen. A number
  you’re handed goes on the dial. A number you work out doesn’t. A wrong answer costs nothing but another look.

* **Things that are shut.** Some ordinary worlds hold an islet, a frozen cave, a choked one, a blind wall or a veiled arch.
  Each needs one of five tools, is pinned when first seen, and holds a find that belongs to that country (`src/world/sealed.ts`,
  `src/world/chamber.ts`, `src/game/sealed.ts`). Laid over the finished world on a stream of its own, and never in the way.
* **Versions.** 27 kinds of landmark have two more versions each, leaning towards the law, country and history they suit
  (`src/content/variants.ts`, what they do in `src/game/variants.ts`).
* **Undergrounds (8).** Which one depends on the country above. Each has a rule: a tide, a count of four, sleepers, lamps that
  look, a wind, cold, the dead getting up once (`src/world/themes.ts`, `src/game/under.ts`).
* **What a number says.** Five plain facts about digits that are always true, learnt from walls behind doors (`src/world/numbers.ts`).
* **Surveys.** The desk at the Citadel asks by description. A number that fits is found before the question is, so there’s
  always an answer (`src/game/surveybook.ts`).

## 6. People

Each person has two **personality traits**, a species, a job, a home, ties to other people
(family, friend, rival, owes), likes, a **danger level 1 to 10**, and secrets.

Per-person memory: relationship −100 to 100, fear 0 to 100, gifts, promises, silence bought,
grudge, locked topics, whose side you took.

| Action | Rule |
|---|---|
| Talk | Small gain once a day. Voice depends on trait and tier. |
| Ask about the stranger or seeds | Needs trust, payment, or fear. |
| Help | Side quest built from who they are and what the world has. |
| Trade | Goods depend on job and biome. Price depends on relationship. |
| Gift | Liked, neutral, disliked. |
| Buy silence | Appears only if they saw something worth talking about: a theft, a fright, violence. Arriving isn’t one of them. Unbought witnesses may talk, and hunters come later. Heat cools by itself. |
| Frighten | Works if your **renown** is at least their danger level. Otherwise it costs you. |
| Weigh in | Two people disagree. Back one, back the other, or find the clue that allows a third answer. Both remember. |
| Travel together | Trusted or better, and able. Companions fight, comment, disapprove, and can leave. |
| Fight | Always possible. Death is permanent in that seed. Family hold grudges. |

**A place remembers too.** What you do in a world is written down as a short list of deeds with dates.
What the world looks like when you come back is worked out from that list and the days since, and is
never stored: the same save on the same day always shows the same thing. A town can end up thinking the
world of you, or boarding its windows. Both take time, and being feared can be mended. The five story worlds each
have their own version, and Halden’s has nobody in it. News of what changed reaches the answering
machine at home, or the pedlar, and never from somebody who couldn’t know.

**Companions act.** One button asks whoever is with you for the one thing they do: Runa pins, Sable
throws a crab for them to chase, Thessaly stops blows before they land, Juno shows where to hit. Each gets
better once, after their own errand. They step in by themselves when you’re nearly down. With
nobody else along, Crumb takes you to things that are buried, and growls at trouble. They have views on
what you do in front of them, and at home they talk to each other whether you stay to listen or not.

Tiers: Hostile, Cold, Wary, Friendly, Trusted, Bound. Harming someone can lock their secrets for good.

People turn to face each other while chatting, trade lines with emotes, look up when you approach,
and greet you by how they feel about you.

## 7. Combat

Real time. **Light** (three-hit combo), **Heavy** (hold to charge), **Special** (unique to each
weapon, costs energy), **Dodge** (brief invulnerability), **Forcefield** (hold to block, drains energy;
raising it at the last moment reflects shots and staggers), **Item** quick slot.

Running away is a real choice: enemies have leashes, sprinting breaks aggro, smoke breaks it at
once, and an emergency recall fires the portal gun if you survive the channel.

**Buttons that listen.** A press that comes up to a quarter of a second early, in the middle of a swing or a stagger, is kept until there’s
a hand free for it. A roll goes the way the stick is pushed and can cut a swing short, but not a heavy one that hasn’t landed.
Each button is taught once, the first time there’s a use for it (`src/game/lessons.ts`).

Status effects: burn, chill, shock, poison, hush. Every enemy attack has a visible wind-up: a ring that closes over
the attacker, and a hatched mark on the ground where it’ll land. Nothing depends on colour or sound alone. Hits
answer by what they land on, and Options can turn flashing and shake down.

**What suits what.** Every weapon is one of nine sorts of blow, and flesh, armour, machine and the Quiet each mind some more than
others. Bosses feel half the difference. Two things can also do something to each other: chill then a heavy blow shatters, shock
carries through anything wet, fire sets off poison, fire on ice makes steam, and shock then a heavy blow cracks plate. Finds can be
fitted to a weapon, one at first and three at most (`src/content/forces.ts`, `src/content/finds.ts`, `src/game/match.ts`).

**The portal gun fights too**, once it’s been fitted at the bench. Tap to step through a short portal, never into a
wall or anywhere you couldn’t have walked to. Hold to fold one foe away for a few seconds. Step through a shot at the
last moment and it goes back. The same gun, away from home, fires its doorway onto the ground in front of you: walk in, or walk off.

**The door can be left ajar.** The last thing built for the gun props a visited world’s door open, and a circle of the ground
goes by that world’s rules for the best part of a minute. There’s one rule: if your feet are in it, it applies to you, and that’s true
of everybody. It’s a window. Creatures and weather come through it, and the player doesn’t go the other way. Closing is
something you see and hear coming, never a number counting down. Every world does something, two things at the very most, and the dial
says it in a sentence first. It helps with a guardian and never finishes one. See `docs/updates/8-the-door-wedge.md`.

**The first weapons (12):** pipe wrench, nail driver, shock baton, frost saw, ember thrower, gravity hammer,
acid sprayer, crystal blade, rail lens, rift disc, swarm hive, null cleaver. Each upgrades to Mk V.

**Legendary pieces (5):** three weapons and two things to wear. Each was made once, has one way to come by it, and does
something nothing else does. None can be built, bought or dropped, and none has a random number on it. They can stand in the cabinet.

**Bosses:** Rimeback, Marrow Vance, the Choirmother, Warden, Grey, Glass Wyrm, the Quiet.

## 8. Making things

* Inventory: **ten slots**, stacking. Weapons live in a **separate case**; three are at hand.
  A locker in the garage holds the overflow. Both can be sorted, and the quick item keeps its place. A weapon is shown beside the one in your hand.
* Materials: screws, scrap plate, copper wire, circuit, battery cell, glass lens, cloth, herbs,
  ember / frost / rift crystal, resin, ichor, gel, venom, chitin, bone, alloy, void ink, null shard.
* Consumables: medgel, stim soda, shield cell, smoke flask, bang jar, lure, antitoxin, hot stew.
* **Portal gun scanner**, in order: Spectrometer (biome, weather), Census (who is there), Threat
  Lattice (danger, factions), Assay (resources, vaults), Echo Reader (divergence, who you are
  there). Separate lines: fast recall, stable recall, Null Stabilizer.
* Suit: health, energy, shield. Garage: bench tiers, cot, locker, workshop guests,
  aquarium, display cabinet, jukebox.
* **The garage fills up by itself.** Every story you’ve come through leaves the thing that story would leave.
  So does any world that won’t forget you, and everybody who moves in. The board has a photograph of everybody
  you’ve got to know. The window has weather of its own and shows the time of day. Nothing here is an item: it can’t be sold or lost.

**The yard**, out through the garage’s front door: the Exchange in six stages, three beds, a stove with eleven recipes, and a letterbox.
The Exchange wants one find from every country (`src/content/yard.ts`, `src/game/yard.ts`).

## 9. The Citadel

One permanent map outside the numbered worlds. Merchants sell parts for **Rift Credits**. A robot
registrar tracks travellers, an upgrade specialist reads blood, a cook knows everyone, and a
bounty board pays for work. Evacuated friends can end up living here. After the ending two more doors open:
the Long Wait, which is somewhere to sit, and a museum that keeps casts of things with a story. Merchants pass
through for a day or two. None of it is needed for anything.

## 10. Screen and controls

* Pixel-perfect scaling. The camera picks its zoom from the short side of the window and eases to a
  new framing when a foldable opens, so the player sees more world rather than bigger pixels.
* **Android:** floating joystick wherever the left thumb lands; controller-style cluster on the
  right; haptics; safe-area aware; portrait and landscape.
* **Windows:** keyboard and mouse, and game controllers everywhere. Every menu works without a mouse.
* **Keeping track.** Any world can have a name of yours, a star and a note. The dial, map and journal use your
  name; people go on using the real one. The dial can be searched by number, either name, terrain, law or note.
  Any open job can be followed, with an arrow at the edge of the screen and a distance. The story is what’s followed otherwise.
* **The map page** draws the place from above and lists what you know about, nearest first. Choose any of it and the arrow goes
  there instead, until you arrive or leave the world (`src/game/spots.ts`). It only ever lists what you’ve found or who you’ve met.
* **Photo mode** hides everything, holds the moment, and lets the view be nudged.
* Options, in groups: sound; difficulty, running on long walks and hints; text speed and size; the small map, screen shake, less flashing and Save battery; button size, left-handed layout, vibration and the keys.
* Nothing on the playing screen may lie on anything else: health, the small map, the goal, where you are, a lesson, notices and the buttons, at any size, in either hand, with the largest text and the longest words. `tests/e2e/fit.mjs` checks it. On a short screen the left-handed layout moves the small map and the notices to the right as well.
* **Amounts and places in plain words.** `src/content/amounts.ts` writes “3 glass lenses” and “some cloth”. `src/game/stuff.ts` says what a
  thing is for and which world you’ve been to that has it. Use both, rather than building a sentence with a number in it.

## 11. Technical plan

TypeScript with a small custom Canvas 2D engine, DOM menus, no runtime network access.
Android is a native shell around the system WebView with file-backed saves. Windows is Electron.

```
src/engine   loop, camera, input, audio, assets, rng, storage, fx
src/world    seeds, generation, tiles, collision, points of interest
src/content  items, weapons, enemies, people text, story, quests
src/game     state, player, combat, ai, people, dialogue, portal, economy
src/ui       hud, dialogue, menus, title
tools        art pipeline and packing
tests        determinism, persistence, economy, a bot that finishes the story
```

**Music** is written, not recorded: 28 tunes in `src/engine/tunes.ts`, each a line of chords and a line of melody, played by the instruments in
`src/engine/band.ts`. A song belongs to a place. A fight adds the parts marked `fight`, and a boss, the arena and the circus borrow the band
and give it back. `src/engine/audio.ts` makes the short sounds, and puts rewards in the key of whatever’s playing.

**The ground** is painted in squares of 512 pixels, a little ahead of the player and a few milliseconds a frame (`ahead` and `paint` in `src/game/render.ts`).
Never set a canvas `filter` for more than one drawing at a time: it’s slow enough to see. How each country’s floor is laid, and what’s lying on it, is in `src/game/floor.ts`.

**Light and clutter are laid on at draw time.** A world is the same for ever, down to its props, so nothing that only changes how it looks may
be added when it’s generated. Glows after dark are in `src/game/render.ts` (`GLOWS`). What’s lying about at the Citadel is in
`src/game/places.ts` (`CLUTTER`), and so is the face a vault shows (`vaultFace`).

## 12. Definition of done

1. A new player can go from the prologue to any ending without outside help.
2. The same seed gives the same world on every device, with every change remembered.
3. An automated player finishes the story, and the logic tests pass.
4. Touch, keyboard, controller, folded and unfolded layouts are each checked on screen.
5. The APK and the Windows build start with no network.

## 13. What the finished game holds

| | |
| --- | --- |
| Countries | 15, any two of which may be stitched together along a seam |
| Local laws | 12: low gravity, endless night, giants, storms, worlds where everybody has a double, and so on |
| Ways a world went differently | 34 |
| Peoples | 16, in 13 trades, with 10 temperaments, ties to each other, and memories |
| Disagreements | 16, each with two sides and a third answer that has to be found |
| Creatures | 44, and 18 big ones, plus two that only a named bounty leads to |
| Field tools | 5, each better once, each of use in a fight |
| Things that are shut | 5 sorts, with 5 sorts of room behind them and 15 finds that can’t be bought |
| Landmarks | 29 kinds, and 54 more versions of them |
| Undergrounds | 8, each with a rule |
| Ways of asking for a hand | 70, and 6 ways for it to turn out not to be that simple |
| Recipes | 11 |
| Weapons | 30, each with a light, a heavy and a special of its own. Three of them are legendary |
| Relics | 36 to dig up, and 5 that are only ever given, two of them legendary. Three can be worn |
| Mysteries | 6, four of them with two ways to end |
| Rare worlds | 3 kinds, about one number in 150 |
| Pages on creatures | 62, filled in by what you’ve fought |
| Strange places | 16, from a tent with a circus in it to a carriage on no railway |
| Ways a place shows what you did | 15, most in three stages, and a hand-made set for each of the five story worlds |
| Keepsakes | One for each story, one for each of the 15 countries, six more kinds from worlds that won’t forget you, and one from each of 10 temperaments who moves in |
| Things companions can do | 4, each better after their errand, and Crumb’s nose |
| Things companions remark on | 137 between the four of them. Nobody mentions what they weren’t there for |
| Conversations between companions | 34, in 10 pairs, Crumb included |
| Stories in towns with their lights back | 14, with 26 ways to leave them. One to a town, no two alike in a save |
| Wires between towns | 3 to a town, more for one of them, 80 in all |
| Halls at the Citadel | 2: a waiting room with 18 tales, a saleroom with 12 lots and 3 bidders, and a museum with 41 plinths in 5 cases |
| Merchants passing through | 6, no more than two at once |
| Named bounties | 8, each found its own way, none of them decided for you |
| Numbers that go somewhere they shouldn’t | 6 places and 14 smaller things. All of them are hinted at somewhere |

**Under the ruins.** Old stairways lead down through generated floors with levers, braziers, a guardian on each, and a relic behind it. Floors keep going.

**On the road.** Raids, meteor showers, wandering herds, rifts, eclipses, a peddler, and the ghost of a dog who knows where things are. Small finds are laid out afresh every few days.

**Between visits.** Settle a quarrel the third way and there’s a table laid for the pair of them a few days later, then a third place at it. Take a side and there’s a fence. Weather comes over by the world’s own clock and sends everybody indoors. Snow, sand and ash keep your footprints for a while. Now and then there’s a shooting star.

**Companions.** After a few trips together, a companion says what they have been carrying: ten stories, one for each temperament. You take them to the place it happened and help them choose. From then on their gift works for you while they walk beside you.

**After the ending.** Silent worlds start to ring. Carry an anchor kit to the middle of town, plant it, and hold the light until somebody answers. Its people come out of their doors, the world stays lit, a bell goes up at the Citadel, and one of them comes to visit. The Citadel grows a garden, then a gallery. There is no last one.

**Once the lights are on.** A lit town gets on with it. Somebody rings, and there’s something only a person passing through can settle: a disagreement, a building, a knock at a door. What you do there is still so the next time, in what’s standing, who’s about and what they say. String a wire between two towns and they start to talk, send each other things, turn up when the other’s in trouble, and pass on gossip about what you did next door. It’s all in `src/story/lives` and `src/game/lines.ts`.

**One evening.** When enough of them are lit, it’s worth being at home after dark with the radio on. Nobody’s in trouble and there’s nothing to win. It’s the opposite of the first act: the enemy was not being answered.

## 14. Balance

`tests/e2e/fights.mjs` plays an ordinary player: reactions a quarter of a second late, one warning in five missed, and the gear a player would have by then. The aim for a big fight is that this player usually wins, drops below half health on the way, and needs 15 to 30 seconds of almost constant attack. People attack less constantly than that, so expect a real fight to take a minute or so. The numbers that set this are `BOSS`, `hpScale` and `dmgScale` in `src/content/enemies.ts`.
