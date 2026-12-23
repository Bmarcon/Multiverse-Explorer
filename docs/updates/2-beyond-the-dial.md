# 1.3.0 · Beyond the Dial

The plan this update was built from. Titles only: solutions, numbers and twists are in `SPOILERS-2.md`, which is not for anybody who plays.

## Decisions

**Mysteries.** Each one is a file in `src/story/mysteries/` that describes itself to a small framework: which worlds suit its hook, what it lays over a world when you arrive, what the journal may say, and what to say if you are stuck. Order is drawn once per save. A hook can appear once the Citadel is open. Its chance rises with every new world, it is certain by the fifth suitable one, and if none has suited by then Ladle, the Citadel’s cook, has heard of a number. No second hook until the last one has been found and followed a little way. There is never an arrow: the journal’s Mysteries page keeps what you have actually seen, with numbers, and after a few quiet days it says which of those things you might look at again.

**The gun.** Choosing a number away from home now fires a doorway onto the ground in front of you. It widens over the time Recall used to take, and the same things stop it. Then it stands for a while. Walk in, or walk away and it closes. Blink and Rift Trap share one new action: tap and hold. It is off until the first upgrade is fitted, so nobody meets a dead button.

| | Tap | Hold |
|---|---|---|
| Keyboard | V | V |
| Controller | Field + Light (LT + X) | the same, held |
| Touch | Rift button, once fitted | the same, held |

**Putting a weapon away.** Hold the swap button. It has a use before the end of the update, and it is there from the start for anybody who wants to walk about with empty hands.

**Rare worlds.** Decided by the number alone, on its own stream, about one in 150. The world underneath is the one that number always had: a rare world is laid on top. Kinds live in one table, so another is one file. A number this save had already seen, marked, been sent to or been promised before 1.3 stays as it was: those are written down once, when the save is first opened.

**Legendary pieces.** Three are weapons and two are worn. They cannot be built, bought or dropped. The bench can raise a weapon’s mark but not make one.

**Combat feedback.** Every foe has a material. Every wind-up closes a ring over the attacker’s head, whatever shape the attack is, and foes’ marks on the ground are hatched while yours are not, so nothing depends on red against teal. Reduce flashing is in Options.

## New in the save

All optional. Missing means none of it has happened.

| Field | What it is | Limit |
|---|---|---|
| `myst` | One record per mystery: stage, day it last moved, what has been found, small facts | 12 records, 40 finds, 24 facts |
| `plain` | Rare numbers that this save knew before 1.3 | All of them. It was 60 until 1.4.0, which let later ones change |
| `codex.rare`, `codex.origins` | Rare worlds stood in, histories read | text lists |
| `story.*` | A few flat keys for gaps between hooks and one-off lines | as before |

World records use the existing `flags`, `opened` and `clues`.

## Where the brief and the code differ

- The brief was written against 1.1.0. 1.2.0 already has a radio on the garage fridge, so the mystery’s radio is a second, different one, on the shelf.
- `findSeed` is used while people are being made. To keep every existing world the same, a rare number it lands on is swapped on a side stream; the main one draws exactly what it always did.
- Enemies have no ground telegraph for shots. The audit found seven attacks with only a pose for warning. All have one now.
- Blink may cross water but not walls, and only to ground you could have walked to. Otherwise it could strand you or skip a door.

## Assumptions

- “Before the Citadel is open” means before you have first stood in it.
- “No quest arrow for deductions” also covers the dial: a number a clue gives you in full is written on the dial, and a number you have to work out is not.
- Mystery people who come home with you are not companions. They have a place at the Citadel.

## What changed on the way

- **Resistances.** The game has no elemental ones, so the creature pages don’t invent any. “Resists” says only what is true: what wears off sooner, what can’t be moved, what can’t be folded away.
- **Creature pages are worked out from what the creatures do**, not written by hand, so they can’t go out of date.
- **One thing at a time.** A new mystery never starts in a world where another already has something laid down.
- **Nobody is remembered twice.** People from the mysteries keep one memory, and the notebook and the photo board say where they really are.
- **A second world of a kind you’ve been to** is still that kind of place, with its own small ending, but the person you met in the first one isn’t in it.

## Mended along the way

- On an upright phone, a long title wrapped to the left, over the goal and the hints.
- Arrow keys and the controller could land on things inside a folded page of the notebook.

## Left for later

Not in this update: Still, Backwards, Flooded and Endless Road, bounties with names, and secret numbers. A rare world is one file in `src/game/rare/` and a word in `Rare`. A mystery is one file in `src/story/mysteries/`. A legendary piece is a line in `legends.ts` and one place that gives it. `story.setradio` is the radio on the shelf, for the next update to speak through.
