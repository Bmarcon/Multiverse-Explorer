# SPOILERS. Do not read this if you play the game.

Everything the player is supposed to find out in 1.4.0.

## 1 · What the towns need

Fourteen stories, each told at most once in a save, by one lit town each. They start after the ending, two days or more after a town was lit, one every two days at most, never more than two open. Which town gets which is picked with its own stream (`hash32(hash32(seed, zero), 0x11fe)`). None of them can be failed and none of them runs out. If somebody a story needs dies or moves away, an unheard one is given back and a begun one is closed with a line in the journal.

- **Half a Conversation.** Three people each remember one line of the same doorstep. A: “I only came over to say.” B: “If it’s about the ladder, keep it.” C heard, through the wall, somebody breathe in. The order is A, B, breath. The end of A’s sentence was “that it’s quiet at home”.
- **Who Was Up Last.** The clocks on four doorsteps stopped when their owners did. The last one is always D. D went round with blankets and would rather nobody knew. Tell, or call it a draw.
- **Somebody Counting.** A counted odd numbers in the dark and left gaps, because somebody else was doing the evens. That person is in one other lit town. Ask people, then give A the number after theirs. They get a line between their towns.
- **Somebody Else’s Curtains.** Orrin comes home to a house somebody else has been put in. The back window shows Orrin’s coat, brushed. With that, both can stay; without it, one of them has to go somewhere.
- **Gone an Hour.** Tam, nine, went for bread. A is her little brother or sister and is grown up. The doorpost has both their heights on it.
- **The Far Side of the Fence.** Wick had a bad feeling, left the day before it went dark, and thinks it is their fault. Walk in with them, or let them stay out there with a lamp. The second can turn into the first later.
- **What It’s For.** A kitchen, a school or a dance hall, in three stages, a day each. You name it. A statue is turned down.
- **The Petition.** A swing, and one signature that says NO. B only wants to know the quiet is on purpose. Outside B’s wall, or by the road.
- **A Very Tall Wire.** One of three clicks has somebody on it, by the town’s number. A town with a mast holds five lines, not three.
- **To Whoever Has the Other Light.** A letter to a light on a hill. It is on because of the stairs. You can read it on the way, and they notice.
- **Your Move.** A won’t make the winning move because then it is over.
- **It’s Got the Bucket.** Something large from that world’s own bestiary is sitting on a nest, which is on the bucket. It stops at a third. Leave it, and raiders leave the town alone from then on.
- **The Good Pans.** One of the raiders, Fitch, used to live there and came back in the dark and knocked at every door. Stops at a quarter. A door, or let them go.
- **No Answer at One House.** The quiet got round one door. It can’t be hit. Sit on the step, and get two neighbours to come and sit as well.

**Lines.** The map of lights is asked for by the last town you woke, once two are lit. Joined towns share goods, a crate every three days, a visitor on about half of days, news of each other’s stories, and up to two people who turn up when raiders do.

## 2 · The Citadel

- **The Long Wait** opens at act 2 on the third visit, north-west. Mrs Toll keeps it. Eighteen stories, eleven of which are only told if you did the thing in them (`TALES`, `if`). Sitting takes an hour. One ticket a day from the machine: two in three carry a real number, and every third is a hint at a secret number (`JAMMED`).
- **The Museum** opens at act 3 once there is something to put in it, north-east. Pell writes a card for each finished mystery, legendary thing, odd world, guardian, secret number and named bounty. The blank cards are hints.
- **Merchants**: Osgood Fenn (three towns lit), Marguerite Bly (eight worlds seen; her maps are always of a country you have not been to), Pike (one fish caught), Nan Tuck (always), Halloway (one line between towns; stocks what those towns send), Little Brass (act 4). Two at a time, two days each.
- **The sale**: every fourth day, two lots of twelve, in an order fixed by the save. Every rival’s limit is fixed too (`limit()`), so a reload changes nothing. The Dowager drops out if you jump. Tuppence drops out if you wink at her, once you have looked at her. Mr Bodkin goes up in fives to the ledger price. Whoever wins will sell it on: the Dowager and Tuppence at cost, Bodkin for a quarter more. A lot not reached waits for the next sale.
- **Lots that are hints**: the portrait (1,000,000), the garage key (412,412), the map with a hole (111,111), the lead (1,234,321), the wax cake (366), the lawnmower (2,468).

## 3. Named bounties

One name at a time on Ott's board (from act 2, once you have registered with Nine), always *Vacant Possession* first, then a shuffled order for each save, two days apart. *Two of a Kind* is separate: it hangs on the noticeboard once the Long Wait is open. Numbers are found the moment you accept, never somewhere you have been, never above your reach (danger ≤ renown + 2, capped at 8), and the right answer is the only one of five that fits both clues.

| Case | Who | How to find them | The lie | The trick in the fight | Ways out |
|---|---|---|---|---|---|
| Vacant Possession | Ambrose Quill, sells worlds | Five carbons. Shoes under the table give the country, a buyer gives the lie of the land | A local was paid five credits to name the wrong country. The shoes catch it | Three of him, two are paper. The real one drops coins | **jail**; or go and look at the world he sold eleven times (the buyers all moved in and there's a soup rota) and make him **pay** it back |
| Old Marrow | A huge old bone hound | On foot: cart, boulder, spear, each says a compass way and how far, and bones lie along it | None | Cannot be hurt until he charges into something solid | Pull the four spears out (**eased**) or **dead** |
| Fair Weather | Professor Gale, steals weather | A shopping list gives the weather, a witness the lie of the land | None | Winding up with the cork in his teeth, hit him. If he gets it out, the world's law changes until the next one | All goes **back**, or he keeps **one** drizzle for his mother. Then you open the jar in the town yourself |
| Lights Out | The Lamp-Eater | Endless-night town. Light all four lamps in the field | Somebody pinched four lamps out and blamed the moth. The thumbprint catches it | All dust until it feeds. Keep a lamp lit | **dead**, or lead it to an empty crystal world (or endless noon). After two wrong tries you're given a number |
| Breaking and Entering | Sabine Ro, your sort of gun | Two holes, each with a number missing one digit. What you can see (first: country, second: law) fits one digit in ten | None | A window opens near you before she fires through it. She is slow after stepping through | **deal** (expenses only; she visits if you gave her your number) or **taken** |
| Subject Eleven | An escaped experiment | Dr Marn's five readings, and its crayon drawings (country, and the place from above) | Marn says it killed her assistant. The leaving card in the bin says he got a new job | It learns your last kind of blow and blocks it until you do something else | **free**, then go back and face Marn; or **back**. If you've seen the draughts board there needn't be a fight |
| The Marshal | Emmett Teague, Ott's old partner (needs two cases closed) | Ott's five sightings. Nine knows where he meant to settle | Ott says he hated the cold. Magda's photograph (Nine's, if she's dead) catches it | He says "Left" or "Right" first, and he means it (from where you stand) | **ott**, he comes to the Citadel; **left**, take back his star; **in** |
| Two of a Kind | Dorrit and Hob Vane | Both numbers are given. Talk to both, look at both tickets | Dorrit says he took her ring. They'd swapped | No fight | Same clock, one digit out: **met**, or each gets their own ring back (**rings**) |
