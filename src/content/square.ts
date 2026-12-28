// The Citadel, once there is more of it: who turns up to sell things, what gets told in the Long Wait, what is under glass, and what is pinned to the board.
import type { Biome } from '../world/profile.ts';

// ---- people who are only passing through ------------------------------------------------------------------------------------
export interface Traveller { id: string; name: string; sprite: string; job: string; traits: [string, string]; title: string; likes: string[]; pitch: number; greet: string[]; talk: string[]; ask: string }
export const TRAVELLERS: Traveller[] = [
  { id: 'osgood', name: 'Osgood Fenn', sprite: 'lithic2', job: 'trader', traits: ['warm', 'proud'], title: 'Lamp oil', likes: ['bread', 'tea'], pitch: 0.7, ask: 'How’s the lamp oil business?',
    greet: ['Evening. Or whatever time it is where you’ve just come from.', 'You’re the one with the lights and I’m the one with the oil. We should have met years ago.'],
    talk: ['I’d given up. There’s no money in lamp oil when nobody’s waiting up for anybody. Then a town I’d crossed off my list orders forty wicks.', 'I asked what they wanted them for. They said, “To see each other.” So I gave them a discount, and I’ve never given anyone a discount.', 'I’m thinking of hiring some help. I’ve never said that out loud before. That’s how well things are going.'] },
  { id: 'marguerite', name: 'Marguerite Bly', sprite: 'avi3', job: 'scout', traits: ['curious', 'proud'], title: 'Maps of places', likes: ['book', 'tea'], pitch: 1.3, ask: 'Have you been to all these?',
    greet: ['Careful, some of these are still wet.', 'It’s all drawn to scale. I just won’t tell you which scale.'],
    talk: ['I’ve been to every place on these maps, and got lost in every one. You can’t draw somewhere until you’ve been lost in it.', 'Everyone asks where the treasure is. Nobody asks where the bench is. I put the benches in anyway.', 'I drew a map of my own kitchen once. I found a drawer I didn’t know about.'] },
  { id: 'pike', name: 'Pike', sprite: 'tide1', job: 'fisher', traits: ['joker', 'greedy'], title: 'Fish, and about fish', likes: ['whisky', 'bread'], pitch: 0.85, ask: 'What’s biting?',
    greet: ['Fresh fish! Fresher than I am.', 'If it’s still looking at you, that’s how you know it’s fresh.'],
    talk: ['Sometimes I buy fish as well as selling them. I pay too much. I miss the company.', 'There’s a fish down there that’s let me catch it four times. Neither of us mentions it.', 'People throw coins in a pond and make a wish. I threw in a fish and wished, and got a boot. I think it’s working its way up.'] },
  { id: 'nan', name: 'Nan Tuck', sprite: 'myco3', job: 'elder', traits: ['warm', 'curious'], title: 'Second-hand', likes: ['scarf', 'toy'], pitch: 1.05, ask: 'Where does it all come from?',
    greet: ['Everything here has been loved, dear. Some of it has also been sat on.', 'Have a rummage. Watch out for the one that bites.'],
    talk: ['It all comes from worlds you haven’t visited. I make sure of that. There’s no sense selling people their own hats.', 'I once found a drawer of spoons, each from a different world. Every one had the same words on the back: “Best wishes.”', 'I don’t sell anything with a name written in it. I take those back to their owners. That’s most of my walking.'] },
  { id: 'halloway', name: 'Halloway', sprite: 'vulp3', job: 'courier', traits: ['loyal', 'joker'], title: 'Down the line', likes: ['tea', 'stew'], pitch: 1.1, ask: 'How are things down the line?',
    greet: ['Three stops today, and every one of them tried to give me soup.', 'You’re the reason I’m so busy. I mean that nicely.'],
    talk: ['Before you put up those lines, I had a delivery round of one house. Mine. I delivered things to myself.', 'People send all sorts. Last week it was a noise: someone held the phone up to a gate. I carried it very carefully.', 'I’ve started getting letters. Me! I read them on the way home, so they count as delivered.'] },
  { id: 'brass', name: 'Little Brass', sprite: 'auto1', job: 'tinker', traits: ['timid', 'curious'], title: 'Small parts', likes: ['watch', 'record'], pitch: 1.6, ask: 'Did you make these?',
    greet: ['HELLO. That was too loud. Hello.', 'I am a shop. I have been a shop for nine days.'],
    talk: ['I used to be a parking meter. People gave me money and left. Now they give me money and STAY.', 'I took out one of my parts to see what it did. It was the part that beeps. I have put it in the window.', 'When you buy something, I am allowed to say “Come again.” I have been practising. I can do the first word.'] },
];
/** On the first day anybody is there. */
export const PASSING = 'Someone new has spread out a cloth in the square.';

// ---- the Long Wait ------------------------------------------------------------------------------------------------------------
export const WAIT_FIRST = ['This used to be the customs waiting room. The benches are still here, but someone has sanded the numbers off.', 'The board on the wall says NOW SERVING, and then a very large number.'];
export const TOLL = {
  first: ['Come in, come in, you’re letting the outside out. Sit anywhere. This is the Long Wait, so there’s no need to hurry.', 'I used to run this room for Customs. I’d call a number and someone would stand up. When they closed us down, there were still people sitting here.', 'Well, I wasn’t going to switch the lights off on them. So I made soup.'],
  greet: ['There’s a chair with your name on it. It isn’t your name. It was on there when I got it.', 'Wipe your feet. Or don’t. I’ve given up.', 'You look like you’ve been somewhere.'],
  talk: ['I still remember everyone’s ticket number. I’m not supposed to. Number four thousand and six takes two sugars.', 'Ladle does the food for the square. I cook for people with nowhere to be. It’s a different soup, a slower one.', 'Someone once asked what they were waiting for. I said I’d find out. That was thirty years ago. They still come in on Thursdays.', 'You know the trick? You don’t ask people if they’re all right. You ask if they’ve eaten.'],
  board: 'The number on the board goes up by itself. I’ve never seen it change, only seen that it has.',
  who: '{l} looked in earlier. They’ll be around tomorrow.', nobody: 'Everyone who’s anyone is out in the square.',
};
export const TICKET = ['The machine coughs and hands you a ticket.', 'It’s still warm.'];
/** Told by whoever is in. `if` is what has to have happened to you first; the rest are only stories. */
export interface Tale { id: string; if?: string; t: string[] }
export const TALES: Tale[] = [
  { id: 'spoon', t: ['There was a man who stirred his tea in one world, and it swirled in another. Nobody minded. It was the only weather they had.', 'One day he drank it without sugar, so he didn’t stir. They had a drought.'] },
  { id: 'queue', t: ['Two people met in the queue out there. By the time they reached the desk they were in love. They got married and joined the back of the queue again.', 'They said the queue was the best part.'] },
  { id: 'dogdoor', t: ['A woman cut a flap in her back door for her cat. A different cat came through, so she fed it. Then another one came.', 'Forty years on, she finally looked out through the flap. No garden. Just hundreds of back doors, each with a flap and a saucer.'] },
  { id: 'bridge', t: ['I knew a town that built half a bridge. They couldn’t afford the rest, so they’d stand at the end of it and wave.', 'Turns out a town across the river had built the other half. The two missed by about a foot. Now everyone jumps. It’s good for them.'] },
  { id: 'echo', t: ['There’s a valley where the echo is a day late. People go up in the morning to hear what they said yesterday.', 'You’d be amazed how polite they all are now.'] },
  { id: 'king', t: ['He was king of somewhere. He came through the ring wearing a crown, and Nine asked, “Occupation?”', 'He stood and thought for a long while. Then he said, “Gardener.” He’s very happy now. He’s terrible at it.'] },
  { id: 'clock', t: ['My aunt had a clock that ran backwards. It didn’t worry her. She said sooner or later it would reach a time she’d liked.', 'She died in the spring. We stopped the clock at a Sunday lunch.'] },
  { id: 'light', if: 'lit3', t: ['Heard the one about the person who goes round switching the lights back on? It’s a children’s story. They tell it everywhere now.', 'In our version, they’re seven feet tall and never say a word.', '…What? Why’s everyone looking at the door?'] },
  { id: 'dog', if: 'dead', t: ['There’s a story about someone who lost their dog and walked through every world there is, asking after her.', 'I don’t like the ending. It always stops when they find the dog. I want to hear about the walk home.'] },
  { id: 'crumb', if: 'dog', t: ['A little dog came in here with you once. She went under every table and said hello to every shoe.', 'People have been asking if there’s a table she missed.'] },
  { id: 'watch', if: 'corin', t: ['Corin told us about the minute he gave away. He told it very fast.', 'I asked what he’d done with his last minute, and he said, “I’m still doing it.”'] },
  { id: 'village', if: 'village', t: ['Someone told me about a village that’s in four places at once. I said it’d need four postmen.', 'They said it has one postwoman, and she’s FURIOUS.'] },
  { id: 'ship', if: 'light', t: ['There was a ship with no sea, and a sea with no ship, on the same dial number for a while. Someone brought them together.', 'I heard that from Wendel, so believe half. But he cried while he told it, so believe it all again.'] },
  { id: 'wire', if: 'links2', t: ['My cousin has a telephone on one of those new lines. To test it, she rang a total stranger and asked what they’d had for tea.', 'They talked for four hours. It was pie.'] },
  { id: 'soup', if: 'hall', t: ['They’ve built a hall in one of your towns. Everyone did a bit of it. One wall is crooked, and nobody will say who built it.', 'Everybody says it was them.'] },
  { id: 'grey', if: 'greyHome', t: ['A man in a grey coat used to come through here. He never sat down. I’d put out a cup for him, and he’d just look at it.', 'I hear he’s living with someone now. So I washed the cup.'] },
  { id: 'greygone', if: 'greyDead', t: ['A man in a grey coat used to come through here. He never sat down. I’d put out a cup for him, and he’d just look at it.', 'I still put it out. I don’t know why. It’s only a cup.'] },
  { id: 'hammer', if: 'legend', t: ['I see what you’ve got on your back. My gran told us stories about one of those. We thought she made it up to get us into bed.', 'It’s smaller than she said. She used both arms to show us.'] },
];
export const SAT = ['You sit for a while. Nobody asks you to do anything.', 'You have the soup. It’s in no hurry.', 'You listen to people talking about their stairs.'];

// ---- the museum --------------------------------------------------------------------------------------------------------------
export const PELL = {
  first: ['Ah! A visitor. Two visitors, if we count yesterday’s, and I’m inclined to.', 'I’m Pell, the curator. It’s mostly empty plinths so far. I believe in ordering the plinths first.', 'I don’t take things off people. I make a copy and hand yours straight back. What I really need is the story. What have you brought?'],
  greet: ['Please don’t lean on the glass. Well, lean a little.', 'Someone came in on Tuesday and read every card. Out loud! It was wonderful.', 'I’ve been dusting the empty cases too. It’s only fair.'],
  none: 'Nothing new since your last visit? Or you’re being modest. I hope you’re being modest.',
  some: ['Hold it up to the light. Don’t tell me the ending until I’ve found a pencil.', 'I’ll put it next to the others. They’ll have lots to talk about.', 'Is that a dent, or is it supposed to do that? I’ll write “dent”.'],
  why: ['There was a museum here before, with the finest things. One evening I noticed that not a single card said who had brought them in.', 'So I closed it and started again, with the people.'],
  empty: 'Those cases aren’t empty. They’re early.',
  half: 'We’ve had to put up a rope. A ROPE! There was very nearly a queue.',
  all: ['That’s the lot. There isn’t an empty plinth left.', 'I had it all wrong. I thought I’d feel finished, and I’ve gone and ordered another plinth.'],
};
export interface Piece { id: string; art: string; name: string; card: string; blank: string }
/** Five cases. A blank card never says what goes there, only something that is true about it. */
export const CASES: { id: string; name: string; pieces: Piece[] }[] = [
  { id: 'story', name: 'Things with a story', pieces: [
    { id: 'm.corin', art: 'icons_129', name: 'A quarter past four', card: 'A wristwatch with one red hand. “Kindly allow one minute.”', blank: 'A ring of chalk on the velvet, with nothing inside it. The card says 4:12.' },
    { id: 'm.village', art: 'icons_131', name: 'Little Amble', card: 'The same front door key, four times over. Only one of them has ever been used.', blank: 'Four hooks in a row, sharing one label.' },
    { id: 'm.light', art: 'icons_132', name: 'Harbour, no sea', card: 'A mooring ring, a tide table and a good deal of sand, from a harbour with no sea.', blank: 'There’s sand in this case. The sand is dry, but the card is wet.' },
    { id: 'm.other', art: 'weapons_32', name: 'A level shelf', card: 'One shelf, perfectly level, and the hammer that put it up. A marble will stay where you leave it.', blank: 'This plinth is perfectly level. It’s the only one that is.' },
    { id: 'm.ines', art: 'keep_87', name: 'A wrong number', card: 'One telephone. It rang a wrong number and got the right person.', blank: 'You could swear something in here was ringing.' },
    { id: 'm.post', art: 'icons_38', name: 'Return to sender', card: 'Two letters saying the same thing, posted on the same day, to each other.', blank: 'A slot about as wide as an envelope. It goes a long way back.' },
  ] },
  { id: 'arms', name: 'One of a kind', pieces: [
    { id: 'l.minute', art: 'icons_129', name: 'The Borrowed Minute', card: 'Slightly warm. Do not wind.', blank: 'You look at it for a minute. It feels like a minute that belongs to someone.' },
    { id: 'l.argument', art: 'weapons_33', name: 'The Argument', card: 'Two barrels. Each has asked for the other’s label to be moved.', blank: 'There’s a mirror at the back of this case. “You go first.”' },
    { id: 'l.coward', art: 'icons_130', name: 'The Coward’s Shield', card: 'Please note where the dents are.', blank: 'The spotlight is pointed at the back of the stand.' },
    { id: 'l.yesterday', art: 'weapons_32', name: 'Yesterday’s Hammer', card: 'Everything it does, it does again a moment later.', blank: 'You hear something heavy being put down. Then you hear it again.' },
    { id: 'l.unfinished', art: 'weapons_34', name: 'The Unfinished Sword', card: 'Work in progress. Please don’t ask how long.', blank: 'The card has been started twice, in two different hands. Neither one got to the end of the' },
  ] },
  { id: 'odd', name: 'Impossible places', pieces: [
    { id: 'p.midnight', art: 'icons_128', name: 'Midnight', card: 'A street lamp about the size of your thumb. It’s on.', blank: 'It’s darker inside this case. It isn’t the bulb. We’ve changed the bulb.' },
    { id: 'p.mirror', art: 'keep_67', name: 'Mirror', card: 'A likeness. It blinked first.', blank: 'You can see yourself in the glass. You look as if you’re waiting for something.' },
    { id: 'p.sleeping', art: 'pr_life_4', name: 'Sleeping', card: 'A blanket, very quietly folded.', blank: 'There’s a note that says “Ssh.”' },
    { id: 'p.still', art: 'icons_152', name: 'Still', card: 'One brass cog. Please walk past at your own speed.', blank: 'There’s a clock in this case. It’s only ever right when you’re looking for the way out.' },
    { id: 'p.backwards', art: 'icons_39', name: 'Backwards', card: 'A dog’s lead. It’s been washed.', blank: 'The card for this one says “Thank you for coming.” It’s been put up on the way in.' },
    { id: 'p.flooded', art: 'icons_38', name: 'Flooded', card: 'A letter, addressed to the sea. It’s been read a great many times.', blank: 'This case is dry. It’s been dry for a little while now.' },
    { id: 'p.endless', art: 'pr_road_1', name: 'Endless Road', card: 'A wooden chair. It’s been wiped. You can sit on it, if you’re early.', blank: 'You’ve walked past this case before. You’re almost sure of it.' },
    { id: 's.one', art: 'pr_life_1', name: 'Hill', card: 'A stone with a note in it. A musical note, not a written one.', blank: 'This plinth goes up through the ceiling. There’s a very small ladder.' },
    { id: 's.dogs', art: 'pr_life_21', name: 'Barking', card: 'One dog lead. You were the one on the end of it.', blank: 'Something has been chewing the corner of this one. Those are tooth marks.' },
    { id: 's.street', art: 'pr_life_18', name: 'Larch Close', card: 'A garden gnome with a key underneath. Please put the key back.', blank: 'Someone has mown the velvet in this case, in stripes.' },
    { id: 's.god', art: 'pr_life_15', name: 'Minute', card: 'One spanner, ten millimetres. Please don’t kiss the exhibit.', blank: 'There’s already a candle in front of this one. Nobody’s owned up.' },
    { id: 's.after', art: 'pr_life_9', name: 'After', card: 'A light bulb, the last one in the box. It’s still warm.', blank: 'The dust on this case is older than the building.' },
    { id: 's.feast', art: 'pr_life_16', name: 'Nearly Morrow', card: 'A slice of cake, from a party for something that hadn’t happened yet.', blank: 'There are paper streamers around this one. The card says “Not yet.”' },
  ] },
  { id: 'great', name: 'Guardians', pieces: [
    { id: 'g.rimeback', art: 'cr_rimeback', name: 'Rimeback', card: 'One icicle. It hasn’t melted in weeks.', blank: 'The card just says, “Bring a coat.”' },
    { id: 'g.choirmother', art: 'cr_choirmother', name: 'The Choirmother', card: 'She held the last note. This is it.', blank: 'It hums when your back is turned.' },
    { id: 'g.warden', art: 'cr_warden', name: 'Warden', card: 'It never clocked off.', blank: 'NO ENTRY, says the card. It’s very firm about it.' },
    { id: 'g.wyrm', art: 'cr_wyrm', name: 'Glass Wyrm', card: 'Mind your sleeves.', blank: 'Something very long is missing from this case.' },
    { id: 'g.colossus', art: 'cr_colossus', name: 'Old Colossus', card: 'It was here before the hill was. It was the hill.', blank: 'There’s already moss on the plinth. It’s getting ahead of itself.' },
    { id: 'g.slagking', art: 'cr_slagking', name: 'Slag King', card: 'Do not touch. No, really.', blank: 'The varnish on this plinth has blistered.' },
    { id: 'g.anchorcrab', art: 'cr_anchorcrab', name: 'Anchor Crab', card: 'It found the ship, and it kept the ship.', blank: 'There’s a drag mark from this case all the way to the door.' },
    { id: 'g.leviathan', art: 'cr_leviathan', name: 'Leviathan', card: 'Not to scale. We didn’t have the room.', blank: 'The water in this case goes out at teatime.' },
    { id: 'g.mascot', art: 'cr_mascot', name: 'Lucky Cat', card: 'It waved. That’s how it starts.', blank: 'You get the feeling you’ve just won something.' },
    { id: 'g.stormroc', art: 'cr_stormroc', name: 'Storm Roc', card: 'One feather. It took four people to carry it in.', blank: 'This is the only case with a lid on it.' },
    { id: 'g.honeyqueen', art: 'cr_honeyqueen', name: 'The Honey Queen', card: 'Sticky.', blank: 'There’s a bee that won’t leave this case alone.' },
    { id: 'g.onilord', art: 'cr_onilord', name: 'Red Autumn', card: 'It bowed, you bowed, and then all the rest happened.', blank: 'Red leaves keep turning up in this case, and there’s no window.' },
    { id: 'g.ossuary', art: 'cr_ossuary', name: 'The Ossuary King', card: 'Every bit of him has been counted. There’s some left over.', blank: 'The case is lined with something soft, as if for lots of small things.' },
  ] },
  { id: 'wanted', name: 'Wanted', pieces: [
    { id: 'w.quill', art: 'keep_77', name: 'Vacant possession', card: 'The deeds to a world, one of eleven. The ribbon is genuine.', blank: 'There’s a ribbon in this case, tied in a bow around nothing.' },
    { id: 'w.marrow', art: 'keep_81', name: 'A tooth, or most of one', card: 'Found on the bone road. He had several more.', blank: 'There’s a big dent in the velvet, where something was tried for size.' },
    { id: 'w.gale', art: 'keep_80', name: 'Empty jar', card: 'It smells of thunder. Please don’t open it.', blank: 'There’s condensation on the inside of the glass.' },
    { id: 'w.lamp', art: 'keep_82', name: 'Dust', card: 'One scale from one wing. We’ve had to turn down the lights in this case.', blank: 'The bulb in this case keeps blowing. He’s changed it four times.' },
    { id: 'w.sabine', art: 'keep_86', name: 'A length of wire', card: 'A wire from a portal gun. Not yours. You can check.', blank: 'A scorch ring on the velvet, about as wide as a plate.' },
    { id: 'w.eleven', art: 'keep_79', name: 'Tag, number 11', card: 'The owner has no more use for tag number 11, or has a new one.', blank: 'Someone small has been at the bottom of the glass with a crayon.' },
    { id: 'w.teague', art: 'keep_78', name: 'A star, worn round', card: 'Forty-one arrivals. Reason for visit: nosiness.', blank: 'This case has no door at the back.' },
    { id: 'w.vane', art: 'keep_83', name: 'Two rings (casts)', card: 'One ring too big, and one too small.', blank: 'Two little stands, close together. One is facing the wrong way.' },
  ] },
];
export const CAST = 'I only need a copy. You keep the real one.';

// ---- the auction ---------------------------------------------------------------------------------------------------------------
export interface Lot { id: string; art: number; name: string; say: string; note: string; base: number; love: Partial<Record<Rival, number>> }
export type Rival = 'vesper' | 'bodkin' | 'tuppence';
export const LOTS: Lot[] = [
  { id: 'bell', art: 64, name: 'A bell with no clapper', say: 'It’s been round the world twice without bothering anyone.', note: 'You still pick it up very carefully.', base: 40, love: { vesper: 1.1, bodkin: 1.35, tuppence: 0.4 } },
  { id: 'door', art: 65, name: 'A very small door', say: 'It’s a working door, with two sides. That’s all I can tell you.', note: 'It’s always shut when you come back to it, though you always leave it open.', base: 70, love: { vesper: 1.2, bodkin: 1.15, tuppence: 0.7 } },
  { id: 'brolly', art: 66, name: 'An umbrella, found open', say: 'It was found standing open in a desert, over the only patch of wet sand for nine hundred miles.', note: 'You haven’t dared to close it.', base: 45, love: { vesper: 0.8, bodkin: 1.25, tuppence: 0.9 } },
  { id: 'portrait', art: 67, name: 'Portrait of a young stranger', say: 'Artist unknown. Sitter unknown. Very old. I see no likeness to anyone present, and I’d be obliged if nobody else did either.', note: 'It’s you. It’s four hundred years old, and it has been kissed so often the nose has worn off. On the back, in gold, is a one followed by six noughts.', base: 120, love: { vesper: 1.35, bodkin: 1.05, tuppence: 0.3 } },
  { id: 'jar', art: 68, name: 'A jar of applause', say: 'Bottled on a closing night. Please don’t shake it.', note: 'You’ve only opened it once, after a bad day. It was about right.', base: 60, love: { vesper: 1.3, bodkin: 0.8, tuppence: 1 } },
  { id: 'key', art: 69, name: 'A garage key', say: 'Badly rusted. We haven’t found any lock that it fits.', note: 'It fits your side door, and it’s hundreds of years old. The faded paper tag says 412, and underneath, 412 again, as if to say “this one as well”.', base: 90, love: { vesper: 0.9, bodkin: 1.3, tuppence: 0.5 } },
  { id: 'map', art: 70, name: 'A map with a hole in it', say: 'The hole is where the place used to be. It was burnt from underneath.', note: 'Around the edge of the hole someone has written “one one one one one one”, and then, “That isn’t a number. I was counting them.”', base: 80, love: { vesper: 0.8, bodkin: 1.2, tuppence: 0.8 } },
  { id: 'crate', art: 71, name: 'A sealed crate', say: 'Contents unknown. It’s heavy and it doesn’t tick. We listened all weekend.', note: 'Inside were good, honest spare parts, packed by someone who cared. You’ve kept the box.', base: 110, love: { vesper: 0.6, bodkin: 1.25, tuppence: 0.7 } },
  { id: 'lead', art: 72, name: 'A dog’s lead', say: 'One lead, no dog. It’s been chewed by somebody with a lot of friends.', note: 'A walk is written on the inside in biro: “One, two, three, four, three, two, one, and home.”', base: 35, love: { vesper: 1.15, bodkin: 0.9, tuppence: 1.4 } },
  { id: 'cake', art: 73, name: 'A cake, in wax', say: 'It’s from a party. It has a date on it, and I’m told there’s no such date.', note: 'The icing says THANK YOU, followed by your name. The box says to eat it on day 366.', base: 55, love: { vesper: 1, bodkin: 0.95, tuppence: 1.5 } },
  { id: 'mower', art: 74, name: 'A toy lawnmower', say: 'A die-cast toy, one careful owner. It has mown a carpet.', note: 'A child has scratched an address underneath: “The even side. 2, 4, 6, 8. Ours is the one with the gnome.”', base: 25, love: { vesper: 0.5, bodkin: 1.4, tuppence: 1.6 } },
  { id: 'glove', art: 75, name: 'The other glove', say: 'It’s the other one. You’ll know if you need it.', note: 'You didn’t need it. You left it on a window sill at the Citadel. By morning it was gone, and there was a biscuit in its place.', base: 20, love: { vesper: 1.5, bodkin: 0.7, tuppence: 1.2 } },
];
export const RIVALS: Record<Rival, { name: string; bid: string[]; jump: string; near: string; out: string[]; won: string[]; lost: string; look: string }> = {
  vesper: { name: 'The Dowager Vesper', bid: ['{n}. I suppose.', '{n}, and don’t rush me.', 'Oh, very well. {n}.'], jump: '{n}. There. Now nobody has to do any sums.', near: 'She lifts her veil to get a better look. She’s never done that before.', out: ['No, no, you have it. You obviously haven’t got one already.', 'I’ve run out of interest. That’s quite different from running out of money.'], won: ['Put it with the others.', 'How nice. What is it?'], lost: 'Well done. I’d have hated owning it.', look: 'The Dowager is gazing at the ceiling. She’s bought three things this year that she didn’t want. A very big jump in price strikes her as vulgar.' },
  bodkin: { name: 'Mr Bodkin', bid: ['{n}. It’s in my ledger.', '{n}! And I have witnesses.', '{n}. Not a credit more. (Yet.)'], jump: '{n}. I looked it up.', near: 'He licks his pencil and turns to the last page.', out: ['The ledger says what it’s worth, and you’ve gone past that. I feel ILL.', 'No! No. The ledger’s closed. Look. It’s closed.'], won: ['HA! Stamped! It’s been stamped!', 'Entered. In ink.'], lost: 'You’ve paid too much. I’ll be fretting about it all night, on your behalf.', look: 'Mr Bodkin has a price written down for everything in the room and won’t go above it. He raises by as little as he can get away with.' },
  tuppence: { name: 'Tuppence', bid: ['{n}!', 'ME! {n}! Is that more?', '{n}, and this button.'], jump: '{n}!! What’s that in buttons?', near: 'She’s counting on her fingers. She’s run out and borrowed somebody else’s.', out: ['That’s all the numbers I’ve got.', 'I haven’t got that much. I just like putting my hand up.'], won: ['I WON! What did I win?', 'I’m going to give it to someone. I don’t know who yet. Someone SAD.'], lost: 'You can have it. Can I hold it first?', look: 'Tuppence is standing on her chair. She wants anything that looks like it might be fun. A wink from you makes her forget what she was doing.' },
};
export const HAMMER = { open: 'Good evening. Quiet at the back. That means you, Wendel.', going: 'Going once. Going twice.', yours: 'Sold! To the one with the gun. Mind the step.', none: 'No takers? Back in the cupboard it goes. It’s used to it.', after: 'That’s all for tonight.', late: '{r} has it now. I expect you could ask.' };
/** What it costs to talk somebody out of something they have already won, and what they say. */
export const RESALE: Record<Rival, string> = { vesper: 'That? I’ve been trying to lose it. Pay me what I paid, and you can carry it out yourself.', bodkin: 'I could be persuaded. What I paid, plus a quarter. The ledger is very clear.', tuppence: 'I was SAVING it for someone. Is it you? Are you sad? You can have it for what I paid. I want more turns at bidding.' };

// ---- the noticeboard -----------------------------------------------------------------------------------------------------------
/** Two of these on any day, and never the same two as yesterday. */
export const CARDS = [
  'LOST: one afternoon. Of sentimental value. Ask for Wendel.', 'ROOM TO LET. No doors, but lovely and light.', 'WANTED: somebody to carry the other end of a sofa.', 'Whoever keeps straightening this board: thank you. Whoever keeps un-straightening it: also thank you.', 'FOR SALE: ladder. Goes up. Never been used to come down.', 'CHOIR needs one (1) low voice. Any species. We’ve been making do with a pipe.', 'To the person who shared their umbrella with me: I went the wrong way so it would take longer.', 'SPOONS. Has anybody got any spoons? (Toll)', 'FOUND: a small key. It opens something very small. Please hurry, the something has started knocking.', 'LESSONS. I’ll teach you anything I know in return for anything you know. (Teodor)', 'Would the owner of the fog by the north crystal please come and collect it.', 'I’m learning the trumpet. I’m sorry. (No. 9)', 'THANK YOU to whoever left soup outside my door. I wasn’t ill. I was very touched.', 'SWAP: one good chair for one good conversation. You can sit in the chair while we have it.',
  'There’s going to be a photograph. Everybody stand by the fountain. We haven’t said when.', 'IF YOU CAN READ THIS, you’re standing on my foot. (Prill)',
];
/** What you’d tell people about a place where one of these holds. */
export const ODDITY: Record<string, string> = {
  lowgrav: 'if you jump, you’re up there a while', night: 'the sun never comes up', noon: 'the sun never moves', giants: 'the animals are as big as sheds', tiny: 'the animals would all fit in your pockets', storm: 'there’s lightning all day long and nobody looks up',
  bounty: 'whatever you find, there are two of it', gentle: 'the monsters just stand there and look at you', swift: 'a whole day goes by while you’re tying your boots', doubles: 'there are two of everything, including the trouble', brittle: 'everything breaks if you lean on it', garden: 'the healing herbs grow in the road',
};
/** Somewhere worth a look, and only what is so. {s} number, {p} name, {l} what’s odd about it. */
export const SEEN: Record<'law' | 'rich' | 'vault' | 'full', string[]> = {
  law: ['SEEN, on world {s}: {l}. I didn’t make it up. Go and see for yourself.', 'Has anyone else been to {s}? There, {l}. I’d like to know it wasn’t just me.'],
  rich: ['World {s}. The ground is FULL of loot. My bag split. Get there before Skiv does.'], vault: ['There’s a big locked door at {s} with three pylons around it. I could only reach two of them.'],
  full: ['If you’re sick of your own cooking, go to {s}. They’ll invite you in. They invited ME in.'],
};
export const NEWS_HALLS = ['THE LONG WAIT is now open, in the north-west corner. Come and sit down. (Toll)', 'THE MUSEUM is now open, in the north-east corner. Please bring something. (Pell)'];

// ---- the ticket machine ----------------------------------------------------------------------------------------------------------
/** The number on a ticket is always somewhere. {p} is what it is called. */
export const STUBS: Partial<Record<Biome, string>> = { frost: 'Bring a coat. Bring somebody else’s coat too.', ash: 'Not suitable for ice cream.', verdant: 'Please don’t feed the trees.', fungal: 'Doors may be softer than they look.', glass: 'No ball games.', drowned: 'The ground floor is now the first floor.', meadow: 'Shoes optional.', crystal: 'You may hear yourself.', city: 'Mind the gap. It’s all gap.', neon: 'Yes, it’s open all night.', reef: 'You can breathe. Don’t ask how.', autumn: 'Best before now.', sky: 'Don’t look down. All right, once.', bloom: 'Hold your nose until told otherwise.', bone: 'It’s nothing personal.' };
export const STUB = ['PLEASE WAIT, it says. Under that there’s a number, and “{t}”', 'ADMIT ONE. There’s a number, and someone has added in pencil, “{t}”', 'It’s number {s}. On the back it says, “{t}”'];
/** Now and then the machine has something on its mind. */
export const JAMMED = ['It’s printed on both sides with the same number, which reads the same from either end. There’s a bite out of the corner.', 'YOUR ESTIMATED WAIT IS 366 DAYS. THANK YOU. No, really. THANK YOU.', 'It says NOW SERVING, then the digit one, over and over. It prints six of them and stops. It seems pleased with itself.', '2. 4. 6. 8. The next number belongs to the house across the road.', 'It’s your ticket, with your own thumbprint on it in oil. It’s been in a drawer for about nine hundred years.', 'A ONE followed by noughts, and noughts, and noughts. You count six. The paper has been rubbed with gold.'];

// ---- people who bid ----------------------------------------------------------------------------------------------------------------
export const SALE = {
  soon: ['There’s a sale on. Now and then the lost property piles up, so I auction a few things off. It’s like old times, except people are pleased.'],
  first: ['Here’s how it works. I name a price, and you go higher or you don’t. Watch the other bidders. They all give themselves away. Nobody’s ever been hurt.'],
  start: 'Shall we start at {n}?', next: 'Next!', board: 'SALE TODAY in the Long Wait. {l}. Bring money, or an open mind.',
};
export const BIDDERS: Record<Rival, { sprite: string; job: string; traits: [string, string]; title: string; likes: string[]; pitch: number; danger: number; greet: string[]; ask: string; talk: string[] }> = {
  vesper: { sprite: 'vesper', job: 'elder', traits: ['proud', 'joker'], title: 'Dowager', likes: ['tea', 'whisky'], pitch: 0.95, danger: 2, ask: 'What do you do with it all?', greet: ['Sit where I can’t see you, or I’ll only want to buy you a hat.', 'Is it Tuesday? It smells like a Tuesday.'], talk: ['My husband was a collector. Forty rooms! When he died I started selling it off, and found that the part I liked was the leaving.', 'So now I buy one thing, sell one thing and go out. The house stays just as full, and I’ve had an outing.', 'I don’t want any of it, dear. I want somebody to want it more than I do. It’s very restful.'] },
  bodkin: { sprite: 'bodkin', job: 'trader', traits: ['greedy', 'paranoid'], title: 'Valuer', likes: ['book', 'watch'], pitch: 0.8, danger: 2, ask: 'What’s in the ledger?', greet: ['Four credits, that chair. Don’t get up, I’m only making a note.', 'You’ve been valued. You’d rather not know. You’d rather know that the figure was HIGH.'], talk: ['Everything. I was the Customs valuer. People came to my desk with their whole lives in a bag, and I’d say, “Eleven credits.”', 'There was a lad with a teddy bear. I wrote NIL. It’s the only entry I’ve ever gone back to.', 'I crossed it out and wrote, “Ask owner.” I write that beside most things now. It’s ruining the ledger.'] },
  tuppence: { sprite: 'imp2', job: 'child', traits: ['joker', 'curious'], title: 'Bidder', likes: ['toy', 'bread'], pitch: 1.75, danger: 1, ask: 'Where do you get the money?', greet: ['I’m allowed in. I’ve got a PADDLE.', 'Do you want to watch me put my hand up?'], talk: ['Everybody drops money! After closing you go round on your hands and knees. There’s SO much under here.', 'Mrs Toll knows. She drops some on purpose. She thinks that I think it’s an accident.', 'I never win. If I won I’d have to stop, and it’s only Tuesday.'] },
};
