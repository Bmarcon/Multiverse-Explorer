// Words for the strange places: carriages, fortune machines, fires, and what is written underground.
export interface Vignette { t: string; a: string; b: string; ra: string; rb: string; ga?: [string, number]; gb?: [string, number]; heart?: number }
/** One carriage per world. Somebody is always on it. */
export const CARRIAGES: Vignette[] = [
  { t: 'A faceless conductor holds out a punch.', a: 'Offer your garage key', b: 'Admit you’re travelling without a ticket', ra: 'He clips the empty air above your hand, and two charged cells drop into your palm.', rb: 'He punches a hole in his own ticket instead. “One change at the city,” he says, and hands you the token.', ga: ['battery', 2], gb: ['sv_city', 1] },
  { t: 'A woman’s knitting has a sleeve on every seat.', a: 'Hold the wool', b: 'Ask who it’s for', ra: 'She measures you with one glance and casts off a scarf.', rb: '“For a growing child,” she says, and wraps four spare squares round your arm. “About your size.”', ga: ['scarf', 1], gb: ['cloth', 4], heart: 1 },
  { t: 'Two of you are stuck on seven across: “Good girl. Seven letters.”', a: 'Fill it in', b: 'Close the door', ra: 'BISCUIT. They close the puzzle book on the pencil and hand you the whole thing.', rb: 'A tin of tea arrives through the gap. “For when you’re ready.”', ga: ['book', 1], gb: ['tea', 1] },
  { t: 'Grey coats on every seat. The pockets tick.', a: 'Check a pocket', b: 'Leave them alone', ra: 'Two black stains come off on your fingers. They’re still ticking.', rb: 'One coat folds itself neatly. A bright crystal rolls into the aisle.', ga: ['ink', 2], gb: ['rift', 1] },
  { t: 'The carriage is full of water. It stays put when you open the door.', a: 'Reach in', b: 'Knock on the glass', ra: 'A cool hand presses a pearl into yours.', rb: 'Three small fish hurry out as if they’ve nearly missed their stop.', ga: ['sv_reef', 1], gb: ['fish', 3] },
  { t: 'A child runs a toy train along the aisle. A smaller child waves from inside it.', a: 'Join in', b: 'Ask where the line ends', ra: 'You work the signals until the little driver falls asleep. The child pays you in toys.', rb: '“As far as here, till we get more track,” says the child, and shows you four lengths of wire.', ga: ['toy', 1], gb: ['copper', 4], heart: 1 },
  { t: 'A table laid for two. One chair pulled back.', a: 'Take the seat', b: 'Blow the candles out', ra: 'You eat in good company, though you never see a face. Two helpings are packed for the road.', rb: '“Last orders,” says a voice in the dark. A bottle slides your way.', ga: ['stew', 2], gb: ['whisky', 1] },
  { t: 'A radio reads the roll of missing passengers.', a: 'Check the writing on the dial', b: 'Wait for your name', ra: 'Two small lenses magnify the list. The names are being crossed off from inside.', rb: 'At your name the radio answers for you. Two little boards slide out of the slot.', ga: ['lens', 2], gb: ['circuit', 2] },
];
export const FORTUNES = [
  'YOU WILL MEET SOMEONE WHO KNOWS YOUR WORST HABIT.', 'THE PERSON BEHIND YOU IS WORKING UP THE COURAGE.', 'LOOK UNDER WHAT YOU CAME TO FIND.', 'A LEASH MAY HAVE A PERSON AT EITHER END.',
  'SOMEWHERE A HAND IS STILL RAISED TO WAVE.', 'LAST TIME YOU WERE TALLER.', 'A GOOD DOG WILL IGNORE A BAD ORDER.', 'HAVE LUNCH BEFORE MAKING THAT DECISION.',
  'ONE OF YOU WILL BE PUNCTUAL.', 'TRY THE OTHER POCKET.', 'TWO PEOPLE WILL ASK YOU TO CHOOSE. LOOK ROUND FIRST.', 'YOUR LUCKY COLOUR IS THE INSIDE OF A SPARK.',
];
/** Plinths under the ruins. Read enough and it becomes one story. */
export const PLINTHS = [
  'FIRST THE BIRDS FELL QUIET. WE TOOK THE BELLS UNDERGROUND.',
  'THE SOUND CARRIED WELL IN STONE. FOR A WINTER WE HEARD EVERY HOUSE.',
  'WE MADE A WATCHMAN. WE GAVE HIM OUR LAST GOOD CLOCK.',
  'THE DIGGERS BROKE THROUGH INTO A STAIRWAY JUST LIKE OURS.',
  'THE OTHER CREW KNEW OUR NAMES. THEY HAD BURIED US IN SPRING.',
  'WE TRADED LITTLE THINGS TO WEAR. THE FOURTH ALWAYS INTERFERED WITH THE OTHER THREE.',
  'A MAN IN GREY ASKED US TO LIST EVERYWHERE WE HEARD A DOG.',
  'NINE WAS A LANDING ONCE. WE SLEPT THERE BACK TO BACK.',
  'THE LAST BELL CRACKED. WE PASSED A HAMMER FROM HOUSE TO HOUSE.',
  'IF YOU HEAR US WORKING, STRIKE THE STONE ONCE.',
];
export const BRAZIER_SIDE = ['the left', 'the middle', 'the right'];
/** Fireside talks with whoever is travelling with you. Each has two honest answers. */
export interface FireTalk { trait?: string; t: string; a: string; b: string; ra: string; rb: string; ka: number; kb: number }
export const FIRESIDE: FireTalk[] = [
  { t: 'What’ll you do if the gun ever wears out?', a: 'Build a better one', b: 'Have a week off', ra: 'This time, put a handle on my side of it.', rb: 'I’ll come round on the eighth day with a length of wire.', ka: 5, kb: 5 },
  { t: 'Ever dial a wrong number on purpose?', a: 'More than I admit', b: 'I check twice', ra: 'It’s a nice way of asking the universe where to have lunch.', rb: 'Tomorrow, only check once. I’ll take the blame for the view.', ka: 6, kb: 4 },
  { t: 'What made Biscuit bark?', a: 'Tell them about the post', b: 'That’s a hard one tonight', ra: 'Every single letter? She must’ve thought you were terribly important.', rb: 'All right. Give me that stick. I’m going to draw you a very bad horse.', ka: 9, kb: 7 },
  { trait: 'bitter', t: 'I keep waiting for you to leave while I’m asleep.', a: 'I’ll be here in the morning', b: 'You could leave first', ra: 'Morning’s close enough to believe in. Thanks.', rb: 'I could. Knowing that is why I can sleep.', ka: 8, kb: 6 },
  { trait: 'timid', t: 'My knees went loose back there.', a: 'Mine too', b: 'I couldn’t tell', ra: 'Oh, good. We can take turns looking brave.', rb: 'Then I can stop holding them together now.', ka: 8, kb: 5 },
  { trait: 'joker', t: 'A portal salesman knocks. Says, “Have you got a minute?” You say yes. He says, “Which one?”', a: 'Laugh', b: 'That’s appalling', ra: 'I’m counting that. You made a noise.', rb: 'It’s funnier in the original tense.', ka: 6, kb: 5 },
  { trait: 'warm', t: 'Who’s making sure you eat?', a: 'You are, lately', b: 'There’s a tin in the garage', ra: 'I wondered if you’d noticed the extra spoon.', rb: 'Give it here. We’ll have it hot for a change.', ka: 9, kb: 5 },
  { trait: 'greedy', t: 'How much would you pay for a second one of me?', a: 'Couldn’t afford you', b: 'Is there a discount?', ra: 'Good answer. Expensive, but good.', rb: 'Imagine the trouble I’d have agreeing a price with myself.', ka: 8, kb: 5 },
  { trait: 'curious', t: 'Think there’s a version of me who stayed home wondering about us?', a: 'Every night', b: 'Probably fast asleep', ra: 'Good. Wondering’s how it starts.', rb: 'Sensible creature. I’d like to meet them.', ka: 7, kb: 6 },
  { trait: 'proud', t: 'Just so we’re clear, I consider myself an equal partner.', a: 'Even on washing up?', b: 'Shake on it', ra: 'I consider that a separate negotiation.', rb: 'There. Now either of us can be wrong about the map.', ka: 6, kb: 8 },
  { trait: 'paranoid', t: 'I’ve counted every way out of this clearing. Twice.', a: 'I’ll watch the nearest', b: 'Talk me through them', ra: 'All right. Wake me if it gets nearer.', rb: 'There, there and behind you. Easier when someone knows what I’m pointing at.', ka: 8, kb: 7 },
  { trait: 'devout', t: 'I said a prayer as we came through.', a: 'What for?', b: 'Put my name in next time', ra: 'For a quiet supper. I think we got it.', rb: 'Yours was already the first name in it.', ka: 6, kb: 8 },
  { trait: 'loyal', t: 'I tell people I came along to help. There’s another reason.', a: 'I’m listening', b: 'Tell me when you like', ra: 'I wanted someone to notice if I didn’t turn up for supper.', rb: 'After dark, maybe. Things are easier to say when you can look at the coals.', ka: 9, kb: 7 },
];
export const TRAVELLERS = [
  'A traveller warms both palms. “Fourth one of you I’ve met. First one to sit down.”',
  'A cup waits on a flat stone. By the time you finish it there’s another beside it, handle turned towards you.',
  '“Grey coat?” says a voice across the fire. “Fed my dog the best bit of his dinner.” When you look up there’s a dog watching you.',
  'Three strangers compare the moons they grew up with. You draw yours in the dirt. Someone adds a flag.',
  'By the time the last log settles you’ve spent an hour without checking the dial.',
  'A small robot toasts a bolt on a stick. It offers you the threaded end.',
];
export const STATUES = {
  you: '“{n}, WHO CAME BACK.” Somebody keeps a fresh ribbon on the bronze dog’s neck.',
  wanted: 'Someone’s chiselled your face away. Under it, in black paint, KEEP THE DOOR SHUT.',
  buried: '“{n}. WE LEFT THE LIGHT ON.” A bunch of flowers so fresh the cut stems are wet.',
  other: ['A woman holding a lamp above her head. “SHE SAW THE FIRST ONE HOME.”', 'A dog standing guard over a stone sandwich. “FOR FAITHFUL SERVICE.”', 'A man pointing into the distance. “OUR FOUNDER. THE WELL WAS THE OTHER WAY.”', 'Two people sharing an umbrella. One shoulder each in the rain.', 'A huge hand offering a chair to someone very small.'],
};
export const LOGS_WRECK = ['“Day forty. No sign of returning water. Have promoted the ship to a building.”', '“Cook sings while chopping. Crew voted to keep the cook. Piano put ashore.”', '“Sighted our own sail off the bow. Waved. They were already waving.”', '“If found, please return our captain. Answers to the sound of a tin opening.”'];
