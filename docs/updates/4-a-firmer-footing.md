# After 1.4.0 · A Firmer Footing

A round of repairs to saves, stories and builds. Nothing new to find, no change to balance, choices or worlds. The version number has not been moved yet.

## Saves

- **They open on the oldest engine the game is built for.** Two things in the code were newer than Chrome 87. If a device ever can’t run a file that looks whole, the title screen says so and leaves the file alone, rather than calling it damaged.
- **A deletion that fails says what is left.** Whatever still opens goes last, so a save is never half deleted into an empty slot. A copy with no save beside it is offered back.
- **Putting an earlier copy back is checked.** The file that would not open is kept, the copy is read back, and the game starts only if it opens. If any of that fails, everything is put back.
- **A new game replaces an old one only once it has been written down.**

## New in the save

All optional. Nothing is moved until it is opened, and 1.1.0, 1.3.0 and 1.4.0 saves are tests.

| Field | What it is | Limit |
|---|---|---|
| `myst[…].been` | Where you have already looked for the Lamp-Eater. 1.4.0 kept this in among the facts, where a long search could push out the reward. Old records are sorted out as they are opened | the last 24 |
| `deeds[…].to`, `deeds[…].c` | When one entry stands for several days: the last of them, and what it counts for | as before, 24 entries |
| `plain` | Rare numbers this save knew before 1.3 | none any more. It was cut short on every load |

Damaged files are kept as `bad`, then `worse`, then `worst`. The first is never written over. A browser can only keep a file it can read, so there an unreadable one stays where it is and the copy is not put back over it.

1.4.0 can still open a save written by this version. It ignores the new fields.

## What can’t be mended

- A strange place that an earlier version had already dropped from `plain`. Nothing in the file says which it was.
- Deeds that 1.4.0 had already thrown away to make room.
- A Lamp-Eater reward that was lost in a way that looks the same as one never taken. It can be claimed once.

## Left alone

*Two of a Kind* uses a different ceiling for danger from the other bounties. That is a question about the design, and it hasn’t been changed.
