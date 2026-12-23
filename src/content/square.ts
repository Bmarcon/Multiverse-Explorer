// The Citadel, once there is more of it: who turns up to sell things, what gets told in the Long Wait, what is under glass, and what is pinned to the board.
import type { Biome } from '../world/profile.ts';

// ---- people who are only passing through ------------------------------------------------------------------------------------
export interface Traveller { id: string; name: string; sprite: string; job: string; traits: [string, string]; title: string; likes: string[]; pitch: number; greet: string[]; talk: string[]; ask: string }
export const TRAVELLERS: Traveller[] = [
  { id: 'osgood', name: 'Osgood Fenn', sprite: 'lithic2', job: 'trader', traits: ['warm', 'proud'], title: 'Lamp oil', likes: ['bread', 'tea'], pitch: 0.7, ask: 'How’s the lamp trade?',
    greet: ['Evening. Or whatever you’ve got.', 'You’re the one with the light. I’m the one with the oil. We should’ve met years ago.'],
    talk: ['I’d given it up. There’s no money in lamp oil when nobody’s sitting up for anybody. Then I get an order for forty wicks, from a town I’d crossed off.', 'I ask them what they want it for. They say, “To see each other.” I gave them a discount. I’ve never given anybody a discount.', 'I’m thinking of taking somebody on. I’ve not said it out loud before. That’s how it feels, then.'] },
  { id: 'marguerite', name: 'Marguerite Bly', sprite: 'avi3', job: 'scout', traits: ['curious', 'proud'], title: 'Maps of places', likes: ['book', 'tea'], pitch: 1.3, ask: 'Have you been to all these?',
    greet: ['Don’t touch the wet ones.', 'It’s all to scale. I just won’t say which scale.'],
    talk: ['I’ve been to every one. I’ve been lost in every one, too. You can’t draw a place until you’ve been lost in it.', 'People always want to know where the treasure is. Nobody ever asks where the bench is. I put the bench in anyway.', 'I did a map of my own kitchen once. I found a drawer.'] },
  { id: 'pike', name: 'Pike', sprite: 'tide1', job: 'fisher', traits: ['joker', 'greedy'], title: 'Fish, and about fish', likes: ['whisky', 'bread'], pitch: 0.85, ask: 'What’s biting?',
    greet: ['Fresh! It’s fresher than me.', 'If it’s looking at you, that’s how you know.'],
    talk: ['I buy them as well. I pay over the odds. I miss the company.', 'There’s one down there that’s let me catch it four times. We don’t discuss it.', 'People throw money in a pond and wish. I threw in a fish and wished. I got a boot. I think it’s working its way up.'] },
  { id: 'nan', name: 'Nan Tuck', sprite: 'myco3', job: 'elder', traits: ['warm', 'curious'], title: 'Second-hand', likes: ['scarf', 'toy'], pitch: 1.05, ask: 'Where does it all come from?',
    greet: ['It’s all been loved, dear. Some of it’s been sat on.', 'Have a rummage. Mind the bit that bites.'],
    talk: ['Every piece of it’s from somewhere you haven’t been. I make a point of that. There’s no sense selling a person their own hat.', 'I found a whole drawer of spoons once, each one from a different world. They all say the same thing on the back. “Best wishes.”', 'I don’t sell anything with a name in it. I take those back. It’s most of the walking I do.'] },
  { id: 'halloway', name: 'Halloway', sprite: 'vulp3', job: 'courier', traits: ['loyal', 'joker'], title: 'Down the line', likes: ['tea', 'stew'], pitch: 1.1, ask: 'How are things down the line?',
    greet: ['Three stops today and everybody wanted to give me soup.', 'I’m your fault. In a good way.'],
    talk: ['Before you strung those wires up I had a round of one. It was me. I delivered things to me.', 'They send all sorts. Last week it was a noise. Somebody held the phone up to a gate. I had to carry it very carefully.', 'I’ve started getting letters. Me! I read them on the way, so that they’ve been delivered.'] },
  { id: 'brass', name: 'Little Brass', sprite: 'auto1', job: 'tinker', traits: ['timid', 'curious'], title: 'Small parts', likes: ['watch', 'record'], pitch: 1.6, ask: 'Did you make these?',
    greet: ['HELLO. That was too loud. Hello.', 'I am a shop. I have been a shop for nine days.'],
    talk: ['I was a parking meter. People gave me money and went away. Now they give me money and STAY.', 'I took a bit out of myself to see what it did. It was the bit that beeps. I have put it in the window.', 'If you buy something, I am allowed to say, “Come again.” I have been practising all of it except the last word.'] },
];
/** On the first day anybody is there. */
export const PASSING = 'There’s somebody new in the square, with a cloth spread out.';

// ---- the Long Wait ------------------------------------------------------------------------------------------------------------
export const WAIT_FIRST = ['It was the customs waiting room. The benches are still here. Somebody’s sanded the numbers off them.', 'The board on the wall says NOW SERVING, and a number a good way off.'];
export const TOLL = {
  first: ['Come in, come in, you’re letting the outside out. Sit anywhere. It’s the Long Wait. It’s in the name, you don’t have to hurry.', 'I used to do this room for Customs. I’d call a number and somebody’d stand up. When they shut us down there were still people sat here.', 'Well, I wasn’t going to turn the lights off on them. So I did soup.'],
  greet: ['There’s a chair with your name on. It isn’t your name. It was on when I got it.', 'Wipe your feet. Or don’t, I’ve given up.', 'You look like you’ve been somewhere.'],
  talk: ['I still know everybody’s number. I’m not supposed to. Four thousand and six takes two sugars.', 'Ladle does the food for the square. I do it for people who’ve got nowhere to be. It’s different soup. It’s slower.', 'Somebody asked me once what they were waiting for. I said I’d find out. That was thirty years ago. They come in Thursdays.', 'You know what the trick is? You don’t ask if they’re all right. You ask if they’ve eaten.'],
  board: 'It goes up by itself. I’ve never seen it do it. I’ve only ever seen it done.',
  who: '{l} looked in earlier. They’ll be about tomorrow.', nobody: 'Everybody who’s anybody’s out there in the square.',
};
export const TICKET = ['The machine gives a cough and hands you a ticket.', 'It’s warm.'];
/** Told by whoever is in. `if` is what has to have happened to you first; the rest are only stories. */
export interface Tale { id: string; if?: string; t: string[] }
export const TALES: Tale[] = [
  { id: 'spoon', t: ['There was a man who stirred his tea in one world and it went round in another. Nobody minded. It was the only weather they had.', 'One day he took it without sugar. There was a drought.'] },
  { id: 'queue', t: ['Two people met in the queue out there. They got as far as the desk, got married, and joined the end again.', 'They said it was the best part.'] },
  { id: 'dogdoor', t: ['A woman cut a hole in her back door for the cat. A different cat came in. She fed it. Another one came.', 'It was forty years before she thought to look out through it. There wasn’t any garden. There were just doors. There were hundreds of back doors, each with a hole in, and a saucer.'] },
  { id: 'bridge', t: ['I knew a town that built half a bridge. They couldn’t afford the other half. They used to stand on the end of it and wave.', 'It turned out there was a town on the other side with half a bridge. They’d missed by about a foot. Everybody jumps. It’s good for them.'] },
  { id: 'echo', t: ['There’s a valley where the echo’s a day late. People go up of a morning to hear what they said yesterday.', 'You’d be amazed how polite they all are now.'] },
  { id: 'king', t: ['He was king of somewhere. He came through that ring with a crown on, and Nine said, “Occupation?”', 'He stood there a good long while. Then he said, “Gardener.” He’s ever so happy. He’s terrible at it.'] },
  { id: 'clock', t: ['My aunt had a clock that ran backwards. She wasn’t worried. She said sooner or later it’d get to a bit she liked.', 'She died in the spring. We stopped it on a Sunday lunch.'] },
  { id: 'light', if: 'lit3', t: ['Do you know the one about the person who goes round switching lights on? It’s a children’s one. They’ve got it all over now.', 'In our version they’re seven foot tall and they never say anything.', '…What? Why’s everybody looking at the door?'] },
  { id: 'dog', if: 'dead', t: ['There’s one they tell about somebody who lost a dog and walked through every world there is, asking after her.', 'I don’t like how it ends. They always end it when the dog’s found. I’d have liked to hear about the walk home.'] },
  { id: 'crumb', if: 'dog', t: ['A little one came in here with you once. She went under every table and said hello to every shoe.', 'We’ve had people ask if there’s a table she missed.'] },
  { id: 'watch', if: 'corin', t: ['Corin told us about the minute. He told it very quickly.', 'I said, “And what did you do with your last one?” and he said, “I’m doing it.”'] },
  { id: 'village', if: 'village', t: ['Somebody told me there’s a village that’s in four places. I said it’d want four postmen.', 'They said it’s got one and she’s FURIOUS.'] },
  { id: 'ship', if: 'light', t: ['There’s a ship with no sea and a sea with no ship. They were on the same number for a bit. Somebody lined them up.', 'I had that from Wendel, so halve it. But he was crying when he said it. So double it again.'] },
  { id: 'wire', if: 'links2', t: ['My cousin’s on one of those lines. She rang up a perfect stranger, to try it, and she asked what they’d had for tea.', 'It was four hours. It was pie.'] },
  { id: 'soup', if: 'hall', t: ['They’ve built something, in one of those towns of yours. They all did a bit. There’s a wall that isn’t straight, and nobody’ll say whose.', 'Everybody says it’s theirs.'] },
  { id: 'grey', if: 'greyHome', t: ['A man in a grey coat used to come through here. He never sat down. I’d put a cup out and he’d look at it.', 'Somebody told me he’s living with somebody now. I washed the cup.'] },
  { id: 'greygone', if: 'greyDead', t: ['A man in a grey coat used to come through here. He never sat down. I’d put a cup out and he’d look at it.', 'I still put it out. I don’t know. It’s only a cup.'] },
  { id: 'hammer', if: 'legend', t: ['I saw what you’ve got on your back. My gran used to tell us about one of those. We thought she’d made it up to get us to bed.', 'It’s smaller than she did it. She did it with both arms.'] },
];
export const SAT = ['You sit for a bit. Nobody asks you to do anything.', 'You have the soup. It isn’t in any hurry.', 'You listen to people talking about their stairs.'];

// ---- the museum --------------------------------------------------------------------------------------------------------------
export const PELL = {
  first: ['Ah! A visitor. Two visitors, if we count yesterday, which I’m inclined to.', 'Pell. Curator. It’s mostly plinths at the moment. I believe in ordering the plinths first.', 'I don’t take things off people. I take a cast and hand it straight back. All I need’s the story. Shall we see what you’ve brought?'],
  greet: ['Don’t lean. Well. Lean a little.', 'Somebody came in on Tuesday and read every card. Out loud! It was wonderful.', 'I’ve dusted the empty ones too. It’s only fair.'],
  none: 'You haven’t been anywhere since I last saw you. Or you have, and you’re being modest. I’d rather it was the second.',
  some: ['Hold it up to the light. Don’t tell me the ending until I’ve got a pencil.', 'I’ll put it next to the others. They’ll have a lot to talk about.', 'Is that a dent, or is it meant to do that? I’ll put “dent”.'],
  why: ['There was a museum here before. It had the best of everything. One evening I noticed there wasn’t a single card that said who’d carried it in.', 'So I shut it, and I started again with the people.'],
  empty: 'They aren’t empty. They’re early.',
  half: 'We’ve had to put a rope up. A ROPE! There was very nearly a queue.',
  all: ['That’s the lot. There isn’t a plinth left.', 'I’ve had it wrong all this time. I thought I’d feel finished. I’ve gone and ordered another plinth.'],
};
export interface Piece { id: string; art: string; name: string; card: string; blank: string }
/** Five cases. A blank card never says what goes there, only something that is true about it. */
export const CASES: { id: string; name: string; pieces: Piece[] }[] = [
  { id: 'story', name: 'Things with a story', pieces: [
    { id: 'm.corin', art: 'icons_129', name: 'A quarter past four', card: 'A wristwatch, one red hand. “Kindly allow one minute.”', blank: 'A ring of chalk on the velvet, with nothing in it. The card says 4:12.' },
    { id: 'm.village', art: 'icons_131', name: 'Little Amble', card: 'The same front door key, four times. Only one of them’s been used.', blank: 'Four hooks in a row, and one label between them.' },
    { id: 'm.light', art: 'icons_132', name: 'Harbour, no sea', card: 'A mooring ring, a tide table, and a good deal of sand.', blank: 'There’s sand in this one. It’s dry. The card’s wet.' },
    { id: 'm.other', art: 'weapons_32', name: 'A level shelf', card: 'One shelf, and the hammer that did it. You can put a marble on it.', blank: 'The plinth’s perfectly level. It’s the only one that is.' },
    { id: 'm.ines', art: 'keep_87', name: 'A wrong number', card: 'One telephone. It rang for somebody else and got the right person.', blank: 'You could swear something in here was ringing.' },
    { id: 'm.post', art: 'icons_38', name: 'Return to sender', card: 'Two letters that say the same thing, posted on the same day, at each other.', blank: 'A slot, about as wide as an envelope. It goes a long way back.' },
  ] },
  { id: 'arms', name: 'Things there’s one of', pieces: [
    { id: 'l.minute', art: 'icons_129', name: 'The Borrowed Minute', card: 'Slightly warm. Do not wind.', blank: 'You look at it for a minute. It feels like one that belongs to somebody.' },
    { id: 'l.argument', art: 'weapons_33', name: 'The Argument', card: 'Two barrels. Each of them has asked for the other’s label to be moved.', blank: 'There’s a mirror at the back of this one. You go first.' },
    { id: 'l.coward', art: 'icons_130', name: 'The Coward’s Shield', card: 'Please note where the dents are.', blank: 'The spotlight points at the back.' },
    { id: 'l.yesterday', art: 'weapons_32', name: 'Yesterday’s Hammer', card: 'Everything it does, it does again, a little later.', blank: 'You hear something heavy being put down. Then you hear it again.' },
    { id: 'l.unfinished', art: 'weapons_34', name: 'The Unfinished Sword', card: 'In progress. Please don’t ask how long.', blank: 'The card’s been started twice, in two different hands. Neither of them got to the end of the' },
  ] },
  { id: 'odd', name: 'Places that shouldn’t', pieces: [
    { id: 'p.midnight', art: 'icons_128', name: 'Midnight', card: 'A street lamp, about the size of your thumb. It’s on.', blank: 'It’s darker in this one. It isn’t the bulb. We’ve changed the bulb.' },
    { id: 'p.mirror', art: 'keep_67', name: 'Mirror', card: 'A likeness. It blinked first.', blank: 'You can see yourself in the glass. You look like you’re waiting for something.' },
    { id: 'p.sleeping', art: 'pr_life_4', name: 'Sleeping', card: 'A blanket, folded quietly.', blank: 'There’s a note. “Ssh.”' },
    { id: 's.one', art: 'pr_life_1', name: 'Hill', card: 'A stone with a note in it. It isn’t a written one.', blank: 'The plinth goes up through the ceiling. There’s a very small ladder.' },
    { id: 's.dogs', art: 'pr_life_21', name: 'Barking', card: 'One lead. You’re the one who was on it.', blank: 'Somebody’s been at the corner of this one. Those are toothmarks.' },
    { id: 's.street', art: 'pr_life_18', name: 'Larch Close', card: 'A gnome. He’s got a key under him. Please put it back.', blank: 'It’s been mown. The velvet. In stripes.' },
    { id: 's.god', art: 'pr_life_15', name: 'Minute', card: 'One spanner, ten millimetres. Please don’t kiss the exhibit.', blank: 'There’s a candle in front of this one already. Nobody’s owned up.' },
    { id: 's.after', art: 'pr_life_9', name: 'After', card: 'A bulb. The last one in the box. It’s still warm.', blank: 'There’s dust on this one that’s older than the building.' },
    { id: 's.feast', art: 'pr_life_16', name: 'Nearly Morrow', card: 'A slice of cake, for something that hadn’t happened.', blank: 'There’s paper streamers round it. The card says “Not yet.”' },
  ] },
  { id: 'great', name: 'Guardians', pieces: [
    { id: 'g.rimeback', art: 'cr_rimeback', name: 'Rimeback', card: 'One icicle. It’s been like that for weeks.', blank: 'Bring a coat.' },
    { id: 'g.choirmother', art: 'cr_choirmother', name: 'The Choirmother', card: 'She held the last note. This is it.', blank: 'It hums when you turn away from it.' },
    { id: 'g.warden', art: 'cr_warden', name: 'Warden', card: 'It never clocked off.', blank: 'NO ENTRY, it says. It’s very firm about it.' },
    { id: 'g.wyrm', art: 'cr_wyrm', name: 'Glass Wyrm', card: 'Mind your sleeves.', blank: 'There’s something long that isn’t in here.' },
    { id: 'g.colossus', art: 'cr_colossus', name: 'Old Colossus', card: 'It was here before the hill. It was the hill.', blank: 'There’s moss on the plinth. It’s ahead of itself.' },
    { id: 'g.slagking', art: 'cr_slagking', name: 'Slag King', card: 'Do not touch. No, really.', blank: 'The varnish has blistered.' },
    { id: 'g.anchorcrab', art: 'cr_anchorcrab', name: 'Anchor Crab', card: 'It found the ship. It kept the ship.', blank: 'There’s a drag mark from here to the door.' },
    { id: 'g.leviathan', art: 'cr_leviathan', name: 'Leviathan', card: 'Not to scale. We hadn’t the room.', blank: 'The tide goes out of this one at teatime.' },
    { id: 'g.mascot', art: 'cr_mascot', name: 'Lucky Cat', card: 'It waved. That’s how it starts.', blank: 'You get the feeling you’ve just won something.' },
    { id: 'g.stormroc', art: 'cr_stormroc', name: 'Storm Roc', card: 'One feather. Four people carried it in.', blank: 'It’s the only case with a lid.' },
    { id: 'g.honeyqueen', art: 'cr_honeyqueen', name: 'The Honey Queen', card: 'Sticky.', blank: 'There’s a bee that won’t leave this one alone.' },
    { id: 'g.onilord', art: 'cr_onilord', name: 'Red Autumn', card: 'It bowed. You bowed. Then all that happened.', blank: 'Leaves keep turning up in here. It hasn’t got a window.' },
    { id: 'g.ossuary', art: 'cr_ossuary', name: 'The Ossuary King', card: 'All of him’s been counted. There’s a bit left over.', blank: 'It’s lined with something soft, as if for a lot of small things.' },
  ] },
  { id: 'wanted', name: 'Wanted', pieces: [
    { id: 'w.quill', art: 'keep_77', name: 'Vacant possession', card: 'Deed to a world. One of eleven. The ribbon’s real.', blank: 'There’s a ribbon in this one, tied in a bow round nothing.' },
    { id: 'w.marrow', art: 'keep_81', name: 'A tooth, or most of one', card: 'Found on the bone road. He’d several more.', blank: 'The velvet’s got a dent in it. It’s a big dent. Something was tried for size.' },
    { id: 'w.gale', art: 'keep_80', name: 'Empty jar', card: 'Smells of thunder. Please don’t.', blank: 'Condensation, on the inside.' },
    { id: 'w.lamp', art: 'keep_82', name: 'Dust', card: 'One scale off one wing. The lights in this case have had to be turned down.', blank: 'The bulb in this one keeps going. He’s changed it four times.' },
    { id: 'w.sabine', art: 'keep_86', name: 'A length of wire', card: 'From a portal gun. Not yours. Check, if you like.', blank: 'A scorched ring on the velvet, about as wide as a plate.' },
    { id: 'w.eleven', art: 'keep_79', name: 'Tag, number 11', card: 'It doesn’t need this any more, or it’s got a new one.', blank: 'Somebody’s been at the glass, low down, with a crayon.' },
    { id: 'w.teague', art: 'keep_78', name: 'A star, worn round', card: 'Forty-one arrivals. Reason for visit: nosiness.', blank: 'This one’s got no door on the back.' },
    { id: 'w.vane', art: 'keep_83', name: 'Two rings (casts)', card: 'One too big and one too small.', blank: 'Two little stands, close together. One of them’s the wrong way round.' },
  ] },
];
export const CAST = 'Only a cast. You’ve still got the real one.';

// ---- the auction ---------------------------------------------------------------------------------------------------------------
export interface Lot { id: string; art: number; name: string; say: string; note: string; base: number; love: Partial<Record<Rival, number>> }
export type Rival = 'vesper' | 'bodkin' | 'tuppence';
export const LOTS: Lot[] = [
  { id: 'bell', art: 64, name: 'A bell with no clapper', say: 'It’s been round the world twice and never bothered anybody.', note: 'You still pick it up carefully.', base: 40, love: { vesper: 1.1, bodkin: 1.35, tuppence: 0.4 } },
  { id: 'door', art: 65, name: 'A very small door', say: 'It’s a working door. It’s on both sides. I can’t say more than that.', note: 'It’s always shut when you come back. You always leave it open.', base: 70, love: { vesper: 1.2, bodkin: 1.15, tuppence: 0.7 } },
  { id: 'brolly', art: 66, name: 'An umbrella, found open', say: 'It was standing in a desert, open, in the only patch of wet sand for nine hundred miles.', note: 'You haven’t dared to shut it.', base: 45, love: { vesper: 0.8, bodkin: 1.25, tuppence: 0.9 } },
  { id: 'portrait', art: 67, name: 'Portrait of a young stranger', say: 'Artist unknown. Sitter unknown. It’s very old. I don’t see a likeness to anybody present, and I’d be obliged if nobody else did.', note: 'It’s you. It’s four hundred years old, and it’s been kissed so often that the nose has gone. On the back, in gold, there’s a one, and after it as many noughts as they had room for. Six.', base: 120, love: { vesper: 1.35, bodkin: 1.05, tuppence: 0.3 } },
  { id: 'jar', art: 68, name: 'A jar of applause', say: 'Bottled at a closing night. Please don’t shake it.', note: 'You’ve only ever opened it once. It was a bad day. It was about right.', base: 60, love: { vesper: 1.3, bodkin: 0.8, tuppence: 1 } },
  { id: 'key', art: 69, name: 'A garage key', say: 'Extremely rusted. It’s from no lock we’ve been able to find.', note: 'It fits your side door. It’s hundreds of years old. There’s a paper tag on it, and all you can read is 412, and under that, 412 again, as if to say “this one as well”.', base: 90, love: { vesper: 0.9, bodkin: 1.3, tuppence: 0.5 } },
  { id: 'map', art: 70, name: 'A map with a hole in it', say: 'The hole’s where the place is. It was burnt from underneath.', note: 'You hold it up to the light. Round the edge of the hole, somebody’s written “one one one one one one”. Then, “It isn’t a number. I was counting them.”', base: 80, love: { vesper: 0.8, bodkin: 1.2, tuppence: 0.8 } },
  { id: 'crate', art: 71, name: 'A sealed crate', say: 'Contents unknown. It’s heavy, and it doesn’t tick. We listened all weekend.', note: 'It was good, honest parts, packed by somebody who cared. You’ve kept the box.', base: 110, love: { vesper: 0.6, bodkin: 1.25, tuppence: 0.7 } },
  { id: 'lead', art: 72, name: 'A dog’s lead', say: 'One lead. No dog. It’s been chewed by somebody with a lot of friends.', note: 'There’s a walk written on the inside, in biro. “One, two, three, four, three, two, one, and home.”', base: 35, love: { vesper: 1.15, bodkin: 0.9, tuppence: 1.4 } },
  { id: 'cake', art: 73, name: 'A cake, in wax', say: 'It’s from a party. It’s dated. I’m told there isn’t any such date.', note: 'The icing says THANK YOU, and then your name. The box says it’s to be eaten on day 366.', base: 55, love: { vesper: 1, bodkin: 0.95, tuppence: 1.5 } },
  { id: 'mower', art: 74, name: 'A toy lawnmower', say: 'It’s die-cast. One careful owner. It has mown a carpet.', note: 'There’s an address scratched underneath, by a child. “The even side. 2, 4, 6, 8. Ours is the one with the gnome.”', base: 25, love: { vesper: 0.5, bodkin: 1.4, tuppence: 1.6 } },
  { id: 'glove', art: 75, name: 'The other glove', say: 'It’s the other one. You’ll know if you need it.', note: 'You didn’t need it. You put it on the window sill at the Citadel. It was gone in the morning, and somebody’s left a biscuit.', base: 20, love: { vesper: 1.5, bodkin: 0.7, tuppence: 1.2 } },
];
export const RIVALS: Record<Rival, { name: string; bid: string[]; jump: string; near: string; out: string[]; won: string[]; lost: string; look: string }> = {
  vesper: { name: 'The Dowager Vesper', bid: ['{n}. I suppose.', '{n}, and don’t rush me.', 'Oh, {n}.'], jump: '{n}. There. Now nobody has to do any sums.', near: 'She lifts her veil to see better. She hasn’t done that before.', out: ['No, no. You have it. You obviously haven’t got one.', 'I’ve run out of interest. It’s a different thing from running out of money.'], won: ['Put it with the others.', 'How nice. What is it?'], lost: 'Well done. I’d have hated owning it.', look: 'The Dowager’s looking at the ceiling. She’s bid on three things she didn’t want this year. If you jump a long way, she finds it vulgar.' },
  bodkin: { name: 'Mr Bodkin', bid: ['{n}. It’s in the ledger.', '{n}! And I’ve witnesses.', '{n}. Not a credit more. (Yet.)'], jump: '{n}. I looked it up.', near: 'He licks his pencil, and turns to the last page.', out: ['It says here what it’s worth. You’ve gone past it. I feel ILL.', 'No! No. The ledger’s shut. Look. It’s shut.'], won: ['HA! Stamped! It’s stamped!', 'Entered. In ink.'], lost: 'You’ve overpaid. I’ll be thinking about it all night. On your behalf.', look: 'Mr Bodkin’s got a price written down for everything in the room, and he won’t go over it. He goes up by as little as he can get away with.' },
  tuppence: { name: 'Tuppence', bid: ['{n}!', 'ME! {n}! Is that more?', '{n}, and this button.'], jump: '{n}!! What’s that in buttons?', near: 'She’s counting on her fingers. She’s started on somebody else’s.', out: ['That’s all my numbers.', 'I haven’t got that. I only like putting my hand up.'], won: ['I WON! What did I win?', 'I’m going to give it to somebody. I don’t know who. Somebody SAD.'], lost: 'You can have it. Can I hold it first?', look: 'Tuppence is standing on her chair. She wants anything that looks as if it might be fun. If you wink at her, she forgets what she was doing.' },
};
export const HAMMER = { open: 'Good evening. Quiet at the back. That’s you, Wendel.', going: 'Going once. Going twice.', yours: 'Sold! To the one with the gun. Mind the step.', none: 'No? Then it goes back in the cupboard. It’s used to it.', after: 'That’s all there is tonight.', late: '{r}’s got it. I expect you could ask.' };
/** What it costs to talk somebody out of something they have already won, and what they say. */
export const RESALE: Record<Rival, string> = { vesper: 'That? I’ve been trying to lose it. Give me what I gave for it, and carry it out yourself.', bodkin: 'I could be persuaded. The ledger says what I paid, and a quarter again. The ledger’s very clear.', tuppence: 'I was SAVING it for somebody. Is it you? Are you sad? You can have it for what I paid. I want some more turns.' };

// ---- the noticeboard -----------------------------------------------------------------------------------------------------------
/** Two of these on any day, and never the same two as yesterday. */
export const CARDS = [
  'LOST: one afternoon. Sentimental value. Ask for Wendel.', 'ROOM TO LET. It’s got no doors, but it’s ever so light.', 'WANTED: somebody to be the other end of a sofa.', 'Whoever keeps straightening this board: thank you. Whoever keeps un-straightening it: also thank you.', 'FOR SALE: ladder. Goes up. Never used it to come down.', 'CHOIR needs one (1) low voice. Species no object. We’ve been managing with a pipe.', 'To the person I shared an umbrella with: I went the wrong way so it’d take longer.', 'SPOONS. Has anybody got any spoons? — Toll', 'FOUND: small key. It opens a very small something. Please hurry, it’s started knocking.', 'LESSONS. I’ll teach you anything I know, for anything you know. — Teodor', 'Would the owner of the fog by the north crystal please come and get it.', 'I’m learning the trumpet. I’m sorry. — No. 9', 'THANK YOU to whoever left soup outside my door. I wasn’t ill. I was very touched.', 'Swap: one good chair for one good conversation. You can sit on the chair for it.',
  'There’s going to be a photograph. Everybody stand by the fountain. We didn’t say when.', 'IF YOU CAN READ THIS you’re stood on my foot. — Prill',
];
/** Somewhere worth a look, and only what is so. {s} number, {p} name, {b} country, {l} law. */
export const SEEN: Record<'law' | 'rich' | 'vault' | 'full', string[]> = {
  law: ['SEEN: {b}, {l}. I didn’t make it up. Dial {s} and see for yourself.', 'Has anybody else been to {s}? {b}, {l}. I’d like to know it wasn’t just me.'],
  rich: ['{s}. {b}. The ground’s FULL of it. My bag split. Go before Skiv does.'], vault: ['There’s a big locked door at {s}, and three pylons round it. I could only reach two of them.'],
  full: ['If you’re fed up of your own cooking, go to {s}. They’ll ask you in. They asked ME in.'],
};
export const NEWS_HALLS = ['THE LONG WAIT is open. North-west corner. Sit down. — Toll', 'THE MUSEUM is open. North-east corner. Please bring something. — Pell'];

// ---- the ticket machine ----------------------------------------------------------------------------------------------------------
/** The number on a ticket is always somewhere. {p} is what it is called. */
export const STUBS: Partial<Record<Biome, string>> = { frost: 'Bring a coat. Bring somebody else’s coat.', ash: 'Not suitable for ice cream.', verdant: 'Please don’t feed the trees.', fungal: 'Doors may be softer than they appear.', glass: 'No ball games.', drowned: 'The ground floor’s the first floor.', meadow: 'Shoes optional.', crystal: 'You may hear yourself.', city: 'Mind the gap. It’s all gap.', neon: 'Yes, all night.', reef: 'You can breathe. Don’t ask.', autumn: 'Best before now.', sky: 'Don’t look down. All right, once.', bloom: 'Hold your nose until told otherwise.', bone: 'It isn’t personal.' };
export const STUB = ['PLEASE WAIT, it says. Under that there’s a number, and “{t}”', 'ADMIT ONE. There’s a number, and somebody’s added in pencil, “{t}”', 'It’s number {s}. On the back it says, “{t}”'];
/** Now and then the machine has something on its mind. */
export const JAMMED = ['It’s printed on both sides. The number’s the same whichever end you start from, and there’s a bite out of the corner.', 'YOUR ESTIMATED WAIT IS 366 DAYS. THANK YOU. No, really. THANK YOU.', 'It says NOW SERVING, and then just the one digit, over and over. It prints six of them and stops. It seems pleased with itself.', '2. 4. 6. 8. The next one’s for the house across the road.', 'It’s your ticket. It’s got your thumbprint on it, in oil. It’s been in a drawer for about nine hundred years.', 'A ONE, and then noughts, and noughts, and noughts. You count six. It’s been rubbed with gold.'];

// ---- people who bid ----------------------------------------------------------------------------------------------------------------
export const SALE = {
  soon: ['There’s a sale on. Every so often the lost property gets ahead of me. I call a lot, somebody sticks a hand up. It’s just like old times, only people are pleased.'],
  first: ['Now. How it goes. I say a price. You go up, or you don’t. Watch the others, they’ve all got a tell. Nobody’s ever been hurt.'],
  start: 'Shall we say {n} to start?', next: 'Next!', board: 'SALE TODAY in the Long Wait. {l}. Bring money, or an open mind.',
};
export const BIDDERS: Record<Rival, { sprite: string; job: string; traits: [string, string]; title: string; likes: string[]; pitch: number; danger: number; greet: string[]; ask: string; talk: string[] }> = {
  vesper: { sprite: 'vesper', job: 'elder', traits: ['proud', 'joker'], title: 'Dowager', likes: ['tea', 'whisky'], pitch: 0.95, danger: 2, ask: 'What do you do with it all?', greet: ['Sit where I can’t see you. I’ll only want to buy you a hat.', 'Is it Tuesday? It has the smell of a Tuesday.'], talk: ['My husband collected. Forty rooms! When he died I started selling it, and it turned out I’d only ever liked the going out.', 'So now I buy one, and I sell one, and I go out. It comes to the same number of rooms.', 'I don’t want any of it, dear. I want somebody to want it more than I do. It’s very restful.'] },
  bodkin: { sprite: 'bodkin', job: 'trader', traits: ['greedy', 'paranoid'], title: 'Valuer', likes: ['book', 'watch'], pitch: 0.8, danger: 2, ask: 'What’s in the ledger?', greet: ['Four credits. The chair. Don’t get up, I’m only noting it.', 'You’ve been appraised. You’d rather not know. You’d rather know that it was HIGH.'], talk: ['Everything. I was the Customs valuer. Somebody’d come to that desk with their whole life in a bag, and I’d say, “Eleven credits.”', 'There was a lad with a teddy bear. I wrote NIL. It’s the only entry I’ve gone back to.', 'I’ve crossed it out. I’ve put, “See owner.” I put that next to most things now. It’s ruining the ledger.'] },
  tuppence: { sprite: 'imp2', job: 'child', traits: ['joker', 'curious'], title: 'Bidder', likes: ['toy', 'bread'], pitch: 1.75, danger: 1, ask: 'Where do you get the money?', greet: ['I’m allowed in. I’ve got a PADDLE.', 'Do you want to see me put my hand up?'], talk: ['Everybody drops it! You go round on your hands and knees after closing. There’s SO much under here.', 'Mrs Toll knows. She drops some as well. She thinks I think it’s an accident.', 'I never win. If I won I’d have to stop, and it’s only Tuesday.'] },
};
