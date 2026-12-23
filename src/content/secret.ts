// What people say about the numbers that go somewhere odd. Nobody ever gives one away. They only think they're talking about something else.
import type { Secret } from '../world/profile.ts';

/** Notes pasted up on walls. The first one with no `of` stands in for any that has stopped being news. */
export const WALLS: { t: string; of?: Secret }[] = [
  { t: '“THIS NOTE HAS BEEN REMOVED.” It hasn’t.' },
  { of: 'one', t: '“I COUNTED THE HILLS. ONE. ONE. ONE. ONE. ONE. ONE. THEN I HEARD IT BREATHE AND I STOPPED COUNTING.”' },
  { t: '“HAVE YOU SEEN THIS CAT?” There’s a drawing. Somebody’s written under it, “Yes. Lovely.”' },
  { of: 'dogs', t: '“ONE, TWO, THREE, FOUR, AND BACK THE WAY YOU CAME. THEY LIKE TO BE HOME BY TEA.” There’s a paw print. It might be a signature.' },
  { t: '“I WAS HERE. SO WERE YOU. WE NEVER SPOKE.” Somebody else has put, “Thursday?”' },
  { of: 'street', t: '“TWO, FOUR, SIX, EIGHT. NOTHING EVER HAPPENS HERE. PLEASE DON’T TELL ANYBODY.”' },
  { t: '“TO WHOEVER’S BEEN PUTTING UP NOTES: STOP.” It’s the same handwriting.' },
  { of: 'god', t: '“ONE, AND SIX NOUGHTS. DON’T SAY ANYTHING THERE THAT YOU WOULDN’T WANT EMBROIDERED.”' },
  { t: '“LOST: ONE THURSDAY. SENTIMENTAL VALUE.”' },
  { of: 'after', t: '“FOUR, ONE, TWO. THEN DO IT AGAIN. MIND THE STEP, IT’S GONE. — THIS YEAR’S SWEEPER”' },
  { t: '“HOW MANY TIMES DO I HAVE TO TELL YOU.” There are tally marks. There are a lot of them.' },
  { of: 'feast', t: '“THE YEAR’S ONE DAY TOO SHORT. THERE’S A TOWN THAT WENT AND FOUND THE OTHER ONE. BRING A HAT.”' },
];
/** Over the counter, one at a time. */
export const HEARD: { id: Secret; t: string }[] = [
  { id: 'dogs', t: 'There’s a fellow comes in for bones. A sackful. I said, how many dogs have you got? He said none. He said he goes up to four and comes back down again, and leaves them at the gate.' },
  { id: 'feast', t: 'I had an order for a cake. “Congratulations.” I said, what on? They said you hadn’t done it yet. They wanted it for the day after the last day of the year.' },
  { id: 'god', t: 'A woman in here ducked every time I said “mind your head”. She said where she’s from it’s a hymn. She’d come a million, she said. She didn’t say a million what.' },
];
/** On the noticeboard, among everything else. */
export const CARD: { id: Secret; t: string }[] = [
  { id: 'dogs', t: 'FOUND: one dog lead. The tag says “1, 2, 3, 4” one way up, and you’ve got to turn round and go home to read the rest. Ask at the tea stall.' },
  { id: 'street', t: 'HOUSE SWAP. Quiet street, even numbers, good hedge. Would suit somebody who’s seen enough. No portals. Mr G., No. 8.' },
  { id: 'one', t: 'CHOIR SEEKS SECOND VOICE. Must be very patient, and very large. Reply in the usual way: one, and one, and one, and one, and one, and one.' },
  { id: 'after', t: 'ROTA: SWEEPING. We’re short for the year after next. It’s the old number, said twice. Bring your own broom, and don’t move the mug.' },
];
