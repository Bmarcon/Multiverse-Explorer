# 1.4.0 · A Thousand Lights

The plan this update is built from. Titles only: solutions, numbers and twists are in `SPOILERS-3.md`, which is not for anybody who plays.

## Decisions

**Lives after relighting.** A restored world can have one story of its own after the lights come on. Each is written by hand, in `src/story/lives/`, and uses the people who already live there. No two worlds in a save get the same one, and when they have all been told there are no more. At most two wait at a time. Nothing about a waiting one gets worse. It’s heard on the answering machine, on the notice board there, or by walking in. What you did stays: a building stays built, somebody who came home is living there, and the neighbours say so.

**The network.** A map of lights at home. Join two restored towns and somebody at each end picks up. Each town has room for three lines, so the shape is yours. Joined towns send each other a crate, a visitor, news by name, and somebody to stand next to you when there’s trouble. Nothing has to be maintained.

**The Citadel.** It grows outward into the two corners that are still empty. Nothing that is there moves. One corner is the museum. The other is somewhere to sit. Travelling merchants, at most two in at once, by the day’s number and by who you have helped. An auction every few days with the same rivals, worked out from the day, so reloading changes nothing. A notice board next to Ott’s.

**Named bounties.** Eight cases in `src/story/bounties/`. One is offered at a time and it waits. Finding them is most of it: witnesses, evidence, and facts you can check on the dial. Every true clue is true of the number. Each target has one thing it does that nothing else does, and one way through it. They stop at a threshold before anything about dying runs, and then you decide.

**Secret numbers.** A layer on top of the world the number always had, as with rare worlds. A save that already knew the number keeps the world it knew.

**One evening.** Offered once, at home, after enough restorations. It’s built from the people this save has met. It can be heard again.

## New in the save

All optional. Missing means none of it has happened.

| Field | What it is | Limit |
|---|---|---|
| `lives` | One record per restored world with a story: which, stage, day, small facts, how it ended | 40 records, 24 facts each |
| `links` | Pairs of joined worlds, and the day | 60 |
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
