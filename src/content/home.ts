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
  lit: { art: 36, name: 'First bulb', note: ['The first light to come back on in {w}. It still works. You’ve stopped testing it.', 'From {w}. They changed every bulb in the place and sent you this one.'] },
  hero: { art: 37, name: '', note: ['From {w}. Somebody pushed it into your hand and closed your fingers over it.', 'You found it in your coat when you got home from {w}. Nobody’s owned up.', 'From {w}. There’s a label tied to it: “So you’ve got one.”', 'They were handing these out in {w}. You got the good one.'] },
  meal: { art: 38, name: 'Napkin and spoon', note: ['From the supper in {w}. You did offer to give the spoon back.', 'You sat between the two of them in {w}. This was the only clean spoon left.'] },
  feud: { art: 39, name: 'Half a plate', note: ['From {w}. You know who’s got the other half.', 'It broke in {w}, the night you picked a side.'] },
  grave: { art: 40, name: 'Dried flowers', note: ['From the wall in {w}. You didn’t pick them, and you didn’t lay them there either.', 'You found them on the ground in {w}. You’ve never told anyone whose they were.'] },
  fear: { art: 35, name: 'Bent nail', note: ['One of the nails they used on the shutters in {w}.', 'You found it beside a door in {w}. They’d run out of straight ones.'] },
};
/** Something small from each person who shares the garage and has no corner of their own. Before you went somewhere with them, then after: one line for each choice. */
export const TRACE: Record<Trait, { art: number; name: string; note: [string, string, string] }> = {
  warm: { art: 41, name: 'The extra cup', note: ['{n} pours two cups. One always goes cold.', '{n} pours two cups. One has a spoon in it, licked clean.', 'Two cups, both empty. One of them was yours.'] },
  greedy: { art: 42, name: 'Eleven coins', note: ['Eleven credits in a stack of their own. {n} counts them without looking.', 'A folded scrap of paper sits where the coins used to be. It still shows the mark of a fiddle string.', 'The stack has gone off in the post. {n} dusts around the space.'] },
  proud: { art: 43, name: 'Medal', note: ['A medal, hung facing the wall.', 'The medal has been turned round. It says SECOND.', 'The medal has been turned round. It says SECOND. Somebody’s polished it.'] },
  timid: { art: 44, name: 'Night-light', note: ['{n} says it’s for the plants.', 'It’s switched off. Nobody’s mentioned it.', 'It has a new label: WARM.'] },
  curious: { art: 45, name: 'Notebook ten', note: ['Notebook ten. {n} has ruled the margins and got no further.', 'Page one is all dots and dashes. Then, very large, HELLO.', 'Page one says, “What do they call us?” There’s half a page left underneath.'] },
  bitter: { art: 46, name: 'Thick letter', note: ['Forty pages and no stamp.', 'An empty envelope. {n} has kept it anyway.', 'Forty pages, with one more on top that says “Swam past it.”'] },
  devout: { art: 47, name: 'Candle', note: ['It’s burnt exactly halfway down.', 'It’s burnt right down to the bottom. There’s a new one beside it.', 'A new one. {n} lights it, and then asks if anybody minds.'] },
  joker: { art: 48, name: 'Red nose', note: ['It’s turned up in three different coats. One of them was on you.', 'It’s pinned to a poster that says PIM. Somebody has drawn it a sad mouth.', 'It’s on the shelf with a note: “Back in a minute.”'] },
  paranoid: { art: 49, name: 'Door wedge', note: ['It goes under the door at nine. {n} checks on it at ten past.', '{n} still uses it, though most nights now it holds the door open.', 'It’s been put away. The door’s been fine.'] },
  loyal: { art: 50, name: 'Duty book', note: ['{n} signs in every night. Nobody asked for a duty book.', 'The last entry says RELIEVED, underlined.', 'There are two columns now. {n} has written your name at the top of one.'] },
};

// ---- the corners -----------------------------------------------------------------------------------------
/** Before their errand, then after it, by what the two of you chose. */
export const CORNER: Record<string, { name: string; look: string[]; a: string[]; b: string[] }> = {
  runa: {
    name: 'Runa’s pegs',
    look: ['Snowshoes, a bow and a hood. She’s nailed four pegs to your crates and only used three. The fourth is at your height.', 'There’s snow in the hood. There’s always snow in the hood. You’ve stopped asking.'],
    a: ['A scrap of boot leather has gone up on the fourth peg, with chalk on it.', 'She’s cut a notch in the crate at shoulder height. Beside it, higher up, is a second one she had to guess.'],
    b: ['Two chalk heel prints run along the crate, one crooked and one very straight.', 'The crooked print has been gone over again. She does that whenever it starts to fade.'],
  },
  sable: {
    name: 'Sable’s sea chest',
    look: ['Rope, a lantern and charts. One chart is of your street, with the shallow bits marked.', 'It’s packed. It’s always packed. The lantern has been lifted out and put back so often it’s made its own dent.'],
    a: ['A card is tucked under the lantern: “Cinder Key, outer passage.” She reads it aloud when she thinks you’re asleep.', 'It’s half unpacked. A jumper is hanging over the side to dry.'],
    b: ['There’s a recipe pinned inside the lid. The first line is “one tablespoon of water.” The sea must be getting up.', 'It’s half unpacked. There’s a wooden spoon where the charts used to be.'],
  },
  thessaly: {
    name: 'Thessaly’s stand',
    look: ['She’s written your motor out as music. Beside bar nine it says “Flat. Affectionately.”', 'The page is ruled for forty voices. She’s given one line to the fridge.'],
    a: ['There’s a row of stars where the notes should be. She’s marked the places to breathe.', 'A page of stars. In the corner, very small: “Little ones to come in here.”'],
    b: ['Two parts on one sheet. One has a beat left empty, with a ring drawn around it.', 'A duet. The second part is in pencil and marked “whoever’s in”.'],
  },
  juno: {
    name: 'Juno’s recorder',
    look: ['She brought the recorder and one drawer. The drawer is labelled BRING BACK.', 'The reel is turning. She’s recording the garage. The label says, “Tuesday. Nothing happened. Good.”'],
    a: ['There’s a new label on the top reel. It names a street, house by house: MY ROUTE.', 'The reel has been spliced so neatly you have to feel for the join. There’s a minute more on it than before.'],
    b: ['Two reels side by side, HIS and MINE. She’s worn the second one thinner.', 'There’s a card in the drawer: “J. Azar, in her own words.” It’s filed under A.'],
  },
};
/** What is on top, once their errand is done: art, and where. */
export const CORNER_TOP: Record<string, { a: number; b: number }> = { runa: { a: 43, b: 26 }, sable: { a: 46, b: 25 }, thessaly: { a: 60, b: 6 }, juno: { a: 12, b: 12 } };

// ---- weather, and the rest of the room ----------------------------------------------------------------------------
export type Sky = 'clear' | 'cloud' | 'rain' | 'storm' | 'fog' | 'snow';
export const WINDOW: Record<Sky, { day: string[]; night: string[] }> = {
  clear: { day: ['A dry day. Dot’s washing is out, pegged in order of size.', 'You can see all the way down the hill. Somebody is painting a gate, and somebody else is telling them how.'], night: ['A clear night. You count stars as far as eight and lose your place.', 'Stars. You’ve started wondering which of them have dial numbers.'] },
  cloud: { day: ['Low cloud. It looks like somebody’s put a lid on the street.', 'Not much weather today. The cat from number nine is making do.'], night: ['No stars tonight. Two windows are lit across the way, and one of them is yours, reflected.'] },
  rain: { day: ['Rain. The drops run down the glass in pairs, and one always gets there first.', 'It’s pouring. The postman is running for it with the bag on his head.'], night: ['Rain on the roof. It sounds louder in here than it does outside.', 'You can only see the rain under the streetlight, as if that one lamp is getting it all.'] },
  storm: { day: ['Thunder, a long way off. You start counting before you know you’re doing it.'], night: ['The whole street flashes white, then dark. You count six. The storm’s moving away.'] },
  fog: { day: ['Fog. Somebody is walking past with a torch, apologising to a hedge.'], night: ['Fog. The streetlight seems to have come off its post and be floating there.'] },
  snow: { day: ['Snow, just enough to show that the cat from number nine has visited every door.', 'The snow is settling. The children have already used up all the good bit.'], night: ['Snow under the streetlight. The street has gone quiet, the nice kind of quiet. Someone is laughing three doors down.'] },
};
export const WINDOW_FIRST = 'The ring knocked eleven bricks out of the wall the night it opened. A window was the cheapest way to fill the hole.';
/** Who is in decides what happens while the kettle boils. */
export const KETTLE: Record<string, string[]> = {
  nobody: ['It takes its time. So do you.', 'You get down two mugs and put one back. Then you get it down again and use it for the spoon.'],
  crew: ['Everyone says they don’t want one. You make enough for everyone, and it isn’t enough.'],
  runa: ['“It’s boiling,” says Runa. A minute later, it boils.'],
  sable: ['Sable takes her mug without asking which one is hers, and gets it right.'],
  thessaly: ['The kettle whistles. “F sharp,” says Thessaly from across the room, and the whistle climbs to meet her.'],
  juno: ['Juno watches you pour. She swaps the cups round, then swaps them back.'],
  greyman: ['He starts to ask how you take it. You look at each other. “Right,” he says.'],
  crumb: ['Crumb has worked out that the biscuit tin comes down after the kettle goes on. She sits under the tin.'],
};
export const KETTLE_FIRST = 'Dot has lent you a kettle. She says soup doesn’t count as a drink.';
export const RADIO = ['A man is reading the football results. You don’t follow it, but you like how his voice goes up for the winners.', 'Somebody has rung in to say they’ve found a glove. Now somebody else is on, describing a glove.', 'The shipping forecast. Every place in it is real, with somebody there listening.', 'It’s a play. A door opens. “Oh,” says a woman. “It’s you.” She sounds pleased.'];
export const RADIO_FIRST = 'You bought it the week you got back from Halden. You don’t much mind what’s on, as long as it’s somebody.';
export const BASKET = {
  alone: ['Her blanket, her rope and her spare collar. Her best one is in your pocket. You folded the blanket, then unfolded it a bit.', 'The rope has one good knot left. You’re not going to undo it.'],
  crumb: ['Biscuit’s blanket, rope and spare collar. Her best one is in your pocket. Crumb sleeps with her nose against the basket and has never taken anything out.', 'There’s some grey hair on the blanket now, mixed in with the red.'],
};
export const COAT = ['His blanket, folded in four, with the letters on top. He gets up before anyone else so nobody sees it unfolded.', 'The letters that said yes are on the left. The other pile is neater.'];
export const TANK = ['You bend down to look at the fish. They come over to look at you.', 'One of them is asleep, or very good at waiting.'];
export const TANK_BOOT = 'The boot is doing well. Something has moved into it.';
export const JUKE_FIRST = 'Every dial number has its own tune. The dial has been humming them at you all along. This just gives it a decent speaker.';

// ---- the photographs ---------------------------------------------------------------------------------------------------
/** What passed between you, most important first. {n} is their name, {j} is what they do. */
export const PHOTO = {
  mine: ['You were there. You leave it up.', 'You’ve turned the lamp so it doesn’t shine in their eyes.'],
  dead: ['Nobody’s written on the back. You’ve picked up the pen twice.', 'You keep this one straight.', 'They’d want to know who’d been looking at it. You have.'],
  crew: ['Lives here now. Still says it’s a bad likeness.', 'Taken in front of the ring. That’s your thumb.', 'You didn’t say you were taking it. You can tell.'],
  moved: ['Lives at the Citadel now. That’s the old front door.', 'They sent this back with the new address written on it.'],
  anchor: ['Said yes before you’d finished asking.', 'Holding one end of a line. You’ve got the other.'],
  hostile: ['They wouldn’t look at the camera. They looked at you.', 'It’s mostly a hand, coming towards the lens.'],
  silenced: ['Keeping your secret. You can see it in their cheeks.'],
  scared: ['They stood very still for it. You wish they hadn’t.'],
  with: ['You took their side. They’ve left a space beside them in the picture.', 'You backed them. They’ve put on a clean shirt for it.'],
  against: ['You took the other side. They still came out for the photo.', 'You backed somebody else. They’re pointing at the camera and making a point.'],
  both: ['It took two goes. Everyone had to squeeze up.', 'They’re standing next to someone they don’t get on with. There’s hardly a gap between them.'],
  done: ['You did them a favour. It gets bigger every time they tell it.', 'You said you’d do it and you did. They’ve written the date on the front.'],
  failed: ['You said you’d do it. They still put on a nice coat.'],
  gift: ['You brought them something. They’re holding it up so you can see.', 'Your present is just out of shot. They were saving the wrapping.'],
  close: ['They’re laughing at something behind the camera. It was you.', 'There are four of these. This is the one where nobody’s blinking.'],
  met: ['You only passed the time of day. It was a nice day.', 'You asked for directions. They walked with you as far as the corner.', 'They asked what the camera was for. You said, “This.”'],
} satisfies Record<string, string[]>;
