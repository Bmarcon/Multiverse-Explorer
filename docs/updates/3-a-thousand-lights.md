# 1.4.0 · A Thousand Lights

The plan this update is built from. Titles only: solutions, numbers and twists are in `SPOILERS-3.md`, which is not for anybody who plays.

## Decisions

**Lives after relighting.** A restored world can have one story of its own after the lights come on. Each is written by hand, in `src/story/lives/`, and uses the people who already live there. No two worlds in a save get the same one, and when they have all been told there are no more. At most two wait at a time. Nothing about a waiting one gets worse. It’s heard on the answering machine, on the notice board there, or by walking in. What you did stays: a building stays built, somebody who came home is living there, and the neighbours say so.

**The network.** A map of lights at home. Join two restored towns and somebody at each end picks up. Each town has room for three lines, so the shape is yours. Joined towns send each other a crate, a visitor, news by name, and somebody to stand next to you when there’s trouble. Nothing has to be maintained.

**The Citadel.** It grows outward into the two corners that are still empty. Nothing that is there moves. One corner is the museum. The other is somewhere to sit. Travelling merchants, at most two in at once, by the day’s number and by who you have helped. An auction every few days with the same rivals, worked out from the day, so reloading changes nothing. A notice board next to Ott’s.

**Named bounties.** Eight cases in `src/story/hunts/`. One is offered at a time and it waits. Finding them is most of it: witnesses, evidence, and facts you can check on the dial. Every true clue is true of the number. Each target has one thing it does that nothing else does, and one way through it. They stop at a threshold before anything about dying runs, and then you decide.

**Secret numbers.** A layer on top of the world the number always had, as with rare worlds. A save that already knew the number keeps the world it knew.

**One evening.** At home, after enough restorations, and only if you turn it up. It’s built from the people this save has met and what happened with them (`src/story/evening.ts`, `src/content/evening.ts`). It never takes the controls away, so leaving is walking out. It can be heard again whenever you like, and it knows what’s changed since.

## New in the save

All optional. Missing means none of it has happened.

| Field | What it is | Limit |
|---|---|---|
| `lives` | One record per restored world with a story: which, stage, day, small facts, how it ended | 60 records, 24 facts each |
| `links` | Pairs of joined worlds, and the day | 80 |
| `hunts` | One record per named bounty | 16 |
| `lots` | What went to whom at the auction | 24 |
| `codex.secret` | Secret places stood in | text list |
| `plain` | Also holds secret numbers this save knew before 1.4 | 60, as before |
| `story.*` | A few flat keys for gaps and one-off lines | as before |

## Where the brief and the code differ

- The brief was written against 1.1.0 with 93 tests. The code is 1.3.0 with 253. The fingerprint test it asks for is already there.
- `callers()` picks eight people for the ending. The evening needs more, and people who never held a line, so it has its own list built the same way.
- The daily board has its own cap and its own ids. Named bounties are kept apart, so neither can push the other out.
- Rooms return you to a numbered world. The Citadel now has one, so leaving a room returns you to whichever kind of place you came in from.

## Assumptions

- “Significant number of restorations” starts at twelve.
- A town answers at least two days after it is lit, and stories are at least two days apart, so there is never a queue.
- “Do not stub” beats “more”: a story that isn’t as good as the others is left out.

## Art

Everything new came from PixelLab. What could be done with an existing sprite, a tint or a few lines of canvas drawing was.

| What | Why nothing existing would do |
|---|---|
| The Long Wait and the museum: two rooms, two outsides | They’re the two new places in the busiest map in the game |
| A hall in three stages, from pegs to a door | A town puts something up, and you see it go up |
| Nine people from the bounties and the halls, with walks where they walk, and portraits | Each is named and talked to. Everybody else reuses a sprite |
| Eleven, a very large moth and a very large animal, each with a walk, and an attack for the last two | Two are fights, and all three are characters |
| Four dogs, with walks | Crumb and Biscuit are the only dogs there were, and both are somebody |
| A sleeping hill in two parts, a statue, a garage four hundred years on, five suburban houses | The secret places. Each is somewhere you’ve never seen the like of |
| Twenty-six props | Tables, signs, a swing, a nest, a mast and so on |
| Twenty-four keepsakes and auction lots | Each sits on your shelf at home and in a museum case |

The map of lights, the wires, the plinths, the radio’s captions, the lamps, and all weather and dust are drawn in code.

## What changed on the way

- **Towns ring about one at a time.** Two stories can be open at once and no more, so the machine never becomes a job list.
- **A story remembers who it was told about.** If somebody in it dies or moves away, it closes and says so, without blame.
- **The evening isn’t a scene.** A scene would hold the player still for five minutes. It’s a radio that’s on, in a room you can walk about in, and you leave by leaving.
- **The museum takes casts.** Giving something up for a card would have been a tax on having a nice shelf.
- **A named bounty is never settled by the game.** Each ends in at least two ways, and what people say afterwards goes by which.

## Mended along the way

- `echoes.mjs fear` counted boards by looking for anything laid over a wall, and one of the new things is a note on a wall. The test now leaves the note out and still counts every board.
- At home, whatever was nearest took the button, so the kettle could win over the radio. While somebody’s on the radio, the radio wins.

## Left for later

Nothing half done is in the game, and nothing the brief asked for was cut. Bounties put together from parts were offered as an extra, and there aren’t any: next to eight written ones they’d read like filler, and the daily board already does that job.

A town’s story is one object in a file in `src/story/lives/`. A bounty is one in `src/story/hunts/`. A secret place is one file in `src/story/secret/` and a line in `PLACES`.
