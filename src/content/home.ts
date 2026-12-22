// What ends up on the shelves at home, and what there is to say about it. Everything here is read from the save. Nothing is handed out.
import type { Biome } from '../world/profile.ts';
import type { Trait } from './voices.ts';

/** A thing that looks the way it does because of what you did. The first line that is true is the one on the label. */
export interface Memento { id: string; art: number; name: string; note: string }

export const BIOME_KEEP: Partial<Record<Biome, [number, string]>> = {
  frost: [20, 'Frozen pine cone'], ash: [21, 'Ash-glass heart'], verdant: [22, 'Pressed leaf'], fungal: [23, 'Toadstool cork'], glass: [24, 'Twist of glass'], drowned: [25, 'River spoon'], meadow: [26, 'Daisy in a frame'],
  crystal: [27, 'Crystal splinter'], city: [28, 'Tram ticket'], neon: [29, 'Bit of a sign'], reef: [30, 'Reef shell'], autumn: [31, 'Autumn leaf'], sky: [32, 'Long feather'], bloom: [33, 'Seed packet'], bone: [34, 'Bone button'],
};
/** {w} is the world. */
export const WORLD_KEEP: Record<'lit' | 'hero' | 'meal' | 'feud' | 'grave' | 'fear', { art: number; name: string; note: string[] }> = {
  lit: { art: 36, name: 'First bulb', note: ['The first one to come back on in {w}. It still works. You’ve stopped testing it.', 'From {w}. They changed every bulb in the place and sent you this one.'] },
  hero: { art: 37, name: '', note: ['From {w}. Somebody pushed it into your hand and shut your fingers over it.', 'It was in your coat when you got home from {w}. Nobody’s owned up.', 'From {w}. There’s a label tied on. “So you’ve got one.”', 'They were giving these out in {w}. You got the good one.'] },
  meal: { art: 38, name: 'Napkin and spoon', note: ['From the supper in {w}. You did offer to give the spoon back.', 'You were sat between them in {w}. This was the only clean spoon left.'] },
  feud: { art: 39, name: 'Half a plate', note: ['From {w}. You know who’s got the other half.', 'It broke in {w} on the night you picked a side.'] },
  grave: { art: 40, name: 'Dried flowers', note: ['From the wall in {w}. You didn’t pick them. You didn’t leave them there, either.', 'They were on the ground in {w}. You’ve never told anyone whose they were.'] },
  fear: { art: 35, name: 'Bent nail', note: ['One of the nails they used on the shutters in {w}.', 'You found it by a door in {w}. They’d run out of straight ones.'] },
};
/** Something small from each person who shares the garage and has no corner of their own. Before you went somewhere with them, then after: one line for each choice. */
export const TRACE: Record<Trait, { art: number; name: string; note: [string, string, string] }> = {
  warm: { art: 41, name: 'The extra cup', note: ['{n} pours two. One of them always goes cold.', '{n} pours two. There’s a spoon in one of them, licked at the bottom.', 'Two cups. They’re both empty. One of them was yours.'] },
  greedy: { art: 42, name: 'Eleven coins', note: ['Eleven credits, in a stack of their own. {n} counts them without looking.', 'There’s a scrap of folded paper where the coins used to be. It’s still got a fiddle string’s mark in it.', 'The stack’s gone in the post. {n} dusts round where it was.'] },
  proud: { art: 43, name: 'Medal', note: ['A medal, hung with its face to the wall.', 'The medal’s been turned round. It says SECOND.', 'The medal’s been turned round. It says SECOND. Somebody’s polished it.'] },
  timid: { art: 44, name: 'Night-light', note: ['{n} says it’s for the plants.', 'It’s switched off. Nobody’s mentioned it.', 'It’s got a new label on it. WARM.'] },
  curious: { art: 45, name: 'Notebook ten', note: ['Notebook ten. {n} has ruled the margins and got no further.', 'Page one is all dots and dashes. Then, very large, HELLO.', 'Page one. “What do they call us?” There’s half a page left under it.'] },
  bitter: { art: 46, name: 'Thick letter', note: ['Forty pages and no stamp.', 'An envelope with nothing in it. {n} has kept it anyway.', 'Forty pages, and one more on top that says “Swam past it.”'] },
  devout: { art: 47, name: 'Candle', note: ['It’s burnt exactly halfway down.', 'It’s burnt right to the bottom. There’s a new one next to it.', 'A new one. {n} lights it and then asks if anybody minds.'] },
  joker: { art: 48, name: 'Red nose', note: ['It’s turned up in three different coats. One of them was on you.', 'It’s pinned to a poster with PIM on it. Somebody’s drawn on a sad mouth.', 'It’s on the shelf with a note. “Back in a minute.”'] },
  paranoid: { art: 49, name: 'Door wedge', note: ['It goes under the door at nine. {n} checks it at ten past.', '{n} still uses it. Most nights it holds the door open.', 'It’s been put away. The door’s been fine.'] },
  loyal: { art: 50, name: 'Duty book', note: ['{n} signs in every night. Nobody’s asked for a duty book.', 'The last entry says RELIEVED. It’s underlined.', 'There are two columns now. {n} has put your name at the top of one.'] },
};

// ---- the corners -----------------------------------------------------------------------------------------
/** Before their errand, then after it, by what the two of you chose. */
export const CORNER: Record<string, { name: string; look: string[]; a: string[]; b: string[] }> = {
  runa: {
    name: 'Runa’s pegs',
    look: ['Snowshoes, a bow, a hood. She’s nailed four pegs to your crates and only used three. The fourth is at your height.', 'There’s snow in the hood. There’s always snow in the hood. You’ve stopped asking.'],
    a: ['A scrap of boot leather has gone up on the fourth peg. There’s chalk on it.', 'She’s cut a line in the crate at the height of her shoulder. Next to it, higher up, one that’s been guessed at.'],
    b: ['Two heel prints in chalk along the crate. One crooked, one very straight.', 'The crooked print’s been gone over again. She does it when it starts to fade.'],
  },
  sable: {
    name: 'Sable’s sea chest',
    look: ['Rope, a lantern, charts. One of the charts is of your street. She’s marked the shallow bits.', 'It’s packed. It’s always packed. The lantern’s been taken out and put back so often that it has its own dent.'],
    a: ['A card’s tucked under the lantern. “Cinder Key, outer passage.” She reads it out when she thinks you’re asleep.', 'It’s half unpacked. There’s a jumper over the side, drying.'],
    b: ['There’s a recipe pinned inside the lid. The first line is a tablespoon of water. The sea must be getting up.', 'It’s half unpacked. There’s a wooden spoon where the charts were.'],
  },
  thessaly: {
    name: 'Thessaly’s stand',
    look: ['She’s written your motor out as music. Beside bar nine it says “Flat. Affectionately.”', 'The page is ruled for forty. She’s given one line to the fridge.'],
    a: ['There’s a row of stars where the notes should be. She’s marked the places to breathe.', 'A page of stars. In the corner, very small, “Little ones to come in here.”'],
    b: ['Two parts on one sheet. One of them has a beat left empty and a ring drawn round it.', 'A duet. The second part’s in pencil and says “whoever’s in.”'],
  },
  juno: {
    name: 'Juno’s recorder',
    look: ['She brought the recorder and one drawer. The drawer’s labelled BRING BACK.', 'The reel’s turning. She’s recording the garage. “Tuesday,” says the label. “Nothing happened. Good.”'],
    a: ['There’s a new label on the top reel. It’s a street, house by house. MY ROUTE.', 'The reel’s been spliced. The join’s so neat you have to feel for it. There’s a minute more on it than there was.'],
    b: ['Two reels, side by side. HIS. MINE. She’s worn the second one thinner.', 'There’s a card in the drawer. “J. Azar, in her own words.” It’s been filed under A.'],
  },
};
/** What is on top, once their errand is done: art, and where. */
export const CORNER_TOP: Record<string, { a: number; b: number }> = { runa: { a: 43, b: 26 }, sable: { a: 46, b: 25 }, thessaly: { a: 60, b: 6 }, juno: { a: 12, b: 12 } };

// ---- weather, and the rest of the room ----------------------------------------------------------------------------
export type Sky = 'clear' | 'cloud' | 'rain' | 'storm' | 'fog' | 'snow';
export const WINDOW: Record<Sky, { day: string[]; night: string[] }> = {
  clear: { day: ['A dry day. Dot’s washing is out, pegged in order of size.', 'You can see right down the hill. Somebody’s painting a gate and somebody else is telling them how.'], night: ['A clear night. You count as far as eight and lose your place.', 'Stars. You’ve started wondering which of them have got a number.'] },
  cloud: { day: ['Low cloud. It looks as though somebody’s put a lid on the street.', 'Not much weather today. The cat from number nine is making do.'], night: ['No stars tonight. Two windows lit across the way and one of them’s yours, in the glass.'] },
  rain: { day: ['Rain. It comes down the pane in pairs and one of them always gets there first.', 'It’s coming down hard. The postman’s running for it with the bag on his head.'], night: ['Rain on the roof. It’s louder in here than it is out there.', 'You can only see the rain where the streetlight is. It looks as if it’s just the one lamp getting it.'] },
  storm: { day: ['Thunder, a long way off. You start counting before you know you’re doing it.'], night: ['The whole street goes white, then dark. You count. Six. It’s going the other way.'] },
  fog: { day: ['Fog. Somebody’s going by with a torch, saying sorry to a hedge.'], night: ['Fog. The streetlight’s come loose from its post and is just hanging there.'] },
  snow: { day: ['Snow, just enough to show that the cat from number nine’s been to every door.', 'It’s settling. The children have already used all of the good bit.'], night: ['Snow, under the streetlight. The street’s gone quiet. It’s the good sort. You can hear somebody laughing three doors down.'] },
};
export const WINDOW_FIRST = 'The ring took eleven bricks out of the wall the night it opened. A window was the cheapest way to fill the hole.';
/** Who is in decides what happens while the kettle boils. */
export const KETTLE: Record<string, string[]> = {
  nobody: ['It takes its time. So do you.', 'You get two mugs down. You put one back. Then you get it down again and use it for the spoon.'],
  crew: ['Everybody says they don’t want one. You make enough for everybody. It’s not enough.'],
  runa: ['“It’s boiling,” says Runa. A minute later it boils.'],
  sable: ['Sable takes hers without asking which one’s hers. She’s right.'],
  thessaly: ['It whistles. “F sharp,” says Thessaly from across the room. The whistle goes up to meet her.'],
  juno: ['Juno watches you pour. She swaps the cups. Then she swaps them back.'],
  greyman: ['He starts to ask how you take it. You look at each other. “Right,” he says.'],
  crumb: ['Crumb’s worked out that the tin comes down after the kettle. She sits under the tin.'],
};
export const KETTLE_FIRST = 'Dot’s lent you a kettle. She says soup isn’t a drink.';
export const RADIO = ['A man’s reading out the football. You don’t follow it. You like how he goes up for the ones who won.', 'Somebody’s rung in to say they’ve found a glove. Now somebody else is on, describing a glove.', 'The shipping forecast. Every place on it is a real place with somebody listening.', 'It’s a play. A door opens. “Oh,” says a woman. “It’s you.” She sounds pleased.'];
export const RADIO_FIRST = 'You bought it the week you got back from Halden. You don’t much mind what’s on, as long as it’s somebody.';
export const BASKET = {
  alone: ['Her blanket, her rope and her second-best collar. The good one’s in your pocket. You folded the blanket. Then you unfolded it a bit.', 'The rope’s got one good knot left. You’re not going to undo it.'],
  crumb: ['Biscuit’s blanket, her rope and her second-best collar. The good one’s in your pocket. Crumb sleeps with her nose against the wicker. She’s never taken anything out.', 'There’s some grey hair on the blanket now, with the red.'],
};
export const COAT = ['His blanket, folded in four, with the letters on top. He’s up before anybody else so that nobody has to see it unfolded.', 'The ones that said yes are on the left. The other pile’s neater.'];
export const TANK = ['You bend down to look at the fish. They come over to look at you.', 'One of them’s asleep. Or it’s very good at waiting.'];
export const TANK_BOOT = 'The boot’s doing well. Something’s moved into it.';
export const JUKE_FIRST = 'Every number’s got a tune. The dial’s been humming them at you all this time. This just gives it a decent speaker.';

// ---- the photographs ---------------------------------------------------------------------------------------------------
/** What passed between you, most important first. {n} is their name, {j} is what they do. */
export const PHOTO = {
  mine: ['You were there. You don’t take it down.', 'You’ve turned the lamp so it isn’t in their eyes.'],
  dead: ['Nobody’s written on the back. You’ve had the pen out twice.', 'You keep this one straight.', 'They’d want to know who’d been looking at it. You have.'],
  crew: ['Lives here now. Still says it’s a bad likeness.', 'Taken in front of the ring. That’s your thumb.', 'You didn’t say you were taking one. You can tell.'],
  moved: ['Lives at the Citadel now. This is the old front door.', 'They sent this back with the new address on it.'],
  anchor: ['Said yes before you’d finished asking.', 'Holding one end of a line. You’ve got the other.'],
  hostile: ['They wouldn’t look at the camera. They looked at you.', 'It’s mostly a hand, coming towards the lens.'],
  silenced: ['Keeping your secret. You can see it in the cheeks.'],
  scared: ['They stood very still for it. You wish they hadn’t.'],
  with: ['You took their side. They’ve left a space next to them in the picture.', 'You backed them. They’ve put on a clean shirt for it.'],
  against: ['You took the other side. They came out for the photo anyway.', 'You backed somebody else. They’re pointing at the camera and making a point.'],
  both: ['It took two goes. Everybody had to budge up.', 'They’re standing next to somebody they don’t get on with. There’s hardly a gap.'],
  done: ['You did them a favour. It gets bigger every time they tell it.', 'You said you’d do it and you did. They’ve written the date on the front.'],
  failed: ['You said you’d do it. They’ve still put a nice coat on.'],
  gift: ['You brought them something. They’re holding it up so you can see.', 'That’s your present, just out of shot. They were saving the wrapping.'],
  close: ['They’re laughing at something behind the camera. It was you.', 'There are four of these. This is the one where nobody’s blinking.'],
  met: ['You only passed the time of day. It was a nice day.', 'You asked the way. They came as far as the corner with you.', 'They asked what the camera was for. You said, “This.”'],
} satisfies Record<string, string[]>;
