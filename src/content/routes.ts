// The Long Way Home: what’s written on the cards, what other people have left along the way, and what whoever’s with you thinks about it.
import type { Trait } from './voices.ts';

/** Pinned to the first card. */
export const LETTER = ['There’s a wooden rack by the ring that wasn’t there this morning. It’s got cards in it, and a note.', '“Everybody dials. Nobody walks. I’ve got every place there is on one table, and I’ve no idea what’s between any of them.”', '“So here’s two numbers. Get from one to the other a digit at a time. The gun will only catch where two places have something in common, a country or a law. The rest you’ll have to work out.”', '“It won’t take you home while you’re at it. It’ll call it in, which is quicker, and you’ll leave half of what you’ve found behind. L. Rule, Survey Desk.”'];
export const LENGTH = { short: { name: 'A stroll', note: 'Somewhere easy to start from.' }, plain: { name: 'A walk', note: 'Long enough to want sandwiches.' }, long: { name: 'A long walk', note: 'It doesn’t start gently and it doesn’t end that way.' } } as const;
/** Once you’ve got all of a number out of people. */
export const COUSIN = { name: 'Somebody’s cousin', note: 'The long way round to wherever it was they went.' };
export const TODAY = { name: 'Today’s route', note: 'The same two numbers for everybody, until midnight.' };

/** Chalked where you come in, when somebody before you had to call it in and left half their things. `{p}` is where. */
export const CHALK = ['Somebody’s chalked an arrow on the ground. “Left mine by {p}. Couldn’t carry it.”', 'There’s chalk on a stone. “Had to go. It’s by {p}. Help yourself.”', 'Chalk, in a hurry. “{p}. Don’t tell them it was me.”', 'A chalk arrow, and two words under it. “{p}. Sorry.”', 'Somebody’s written “I’ll be back for it” in chalk, and “{p}”, and a date. It was a while ago.'];
/** Tucked in with it. */
export const NOTES = ['“Called it in at the fourth. I’d do the same again. I’d take fewer teapots.”', '“If you’re reading this you got further than I did, or not as far. Either way, well done.”', '“Don’t go through the nine. I went through the nine.”', '“My knees said no. I don’t argue with my knees.”', '“One more, I said. This is where one more was.”', '“To whoever comes next. The soup’s still good. The spoon isn’t mine.”', '“Got as far as here with everything I own. That was the trouble.”', '“I could see the last number from here. I want that written down.”', '“It’s only things. That’s what I’m telling myself, and it’s only half of them.”', '“Turned back for my hat. Don’t turn back for your hat.”', '“My brother did it in five. He won’t have told you about the bees.”', '“Take what you like and leave the bag. I might be along.”'];

/** Whether to push on. The first is for when it’s going well, and the second for when it isn’t. */
export const OPINION: Record<Trait, [string[], string[]]> = {
  warm: [['One more? You’ve got your travelling face on.', 'I like it when we don’t know what’s next.'], ['You’ve done plenty. There’s no shame in a door.', 'Let’s get you home while you’re still upright.']],
  greedy: [['My pockets have got room. Have yours?', 'I can smell the end of this. It smells of money.'], ['Half of a lot is still a lot. I’m only saying.', 'That’s a full bag and a bad leg. I know which I’d keep.']],
  proud: [['People like us don’t call it in.', 'I’ve told everybody we’ll finish. I’ll tell them again when we have.'], ['We could stop here and say we meant to.', 'I’m not tired. You look tired. We should stop, because of you.']],
  timid: [['It’s not so bad, this one. Will the next one be not so bad?', 'I’ve counted. There’s fewer in front than behind.'], ['I’d like to go home now. I’m not saying we should. I’d just like to.', 'You’re bleeding on my shoe. I don’t mind. I mind a bit.']],
  curious: [['What’s through the next one? No, don’t tell me.', 'Same rock as the last place. Look. It’s the same rock!'], ['I’ve put “tired” in the notes. It’s about both of us.', 'We’ve learned a lot. We could learn it sitting down.']],
  bitter: [['Keep going. It can’t get any worse. It can, but keep going.', 'I’ve been further than this for less.'], ['I’ve walked out of better places than this. Say the word.', 'Nobody gives you a medal for the last one. Trust me.']],
  devout: [['One step and then the next. That’s how anybody’s ever got anywhere.', 'I said a few words for the door. It can’t hurt.'], ['There’s a time to turn for home. It’s usually just before you think.', 'You’ve asked enough of today.']],
  joker: [['Are we nearly there yet?', 'I spy, with my little eye, something beginning with another field.'], ['I’ve worked out which half we’d lose. It’s the half with my sandwiches.', 'You look terrible. I mean it kindly. You look kindly terrible.']],
  paranoid: [['Don’t stop. Stopping’s what they’re waiting for.', 'That’s the same bird. That’s the same bird from two worlds ago.'], ['You’re carrying too much. I can hear it. So can they.', 'We’ve been lucky. I don’t like it when we’ve been lucky.']],
  loyal: [['Where you go, I go. Pick a number.', 'I’m good for a few more. Are you?'], ['I’ll carry some of that. I can’t carry you as well.', 'Say when. I’ll hold the door.']],
};
/** The next one’s a bad one, and you’ve only just looked at the number. */
export const STRANGE = ['The needle’s going round. Is it meant to go round?', 'That one’s wrong. I don’t mean dangerous. I mean wrong.', 'I’ve got a feeling about that number, and it’s got one about us.'];
