// How people talk. Everything a generated person says is assembled from here, so tone lives in one file.
import { MORE_CHATTER, MORE_DISPUTES, MORE_LOGS, MORE_RUMOURS, MORE_STONES } from './talk.ts';
export type Trait = 'warm' | 'greedy' | 'proud' | 'timid' | 'curious' | 'bitter' | 'devout' | 'joker' | 'paranoid' | 'loyal';
export const TRAITS: Trait[] = ['warm', 'greedy', 'proud', 'timid', 'curious', 'bitter', 'devout', 'joker', 'paranoid', 'loyal'];
export type Tier = 'hostile' | 'cold' | 'wary' | 'friendly' | 'trusted' | 'bound';
export const TRAIT_LABEL: Record<Trait, string> = { warm: 'Warm', greedy: 'Greedy', proud: 'Proud', timid: 'Timid', curious: 'Curious', bitter: 'Bitter', devout: 'Devout', joker: 'Joker', paranoid: 'Paranoid', loyal: 'Loyal' };

export const NAMES: Record<string, string[]> = {
  human: ['Anselm', 'Bea', 'Corin', 'Dalia', 'Ezra', 'Fenna', 'Gideon', 'Hattie', 'Ivo', 'Jessamy', 'Kester', 'Lotte', 'Milo', 'Nell', 'Osric', 'Petra', 'Quentin', 'Rosalind', 'Silas', 'Tamsin', 'Ulric', 'Vera', 'Wystan', 'Yara', 'Zeb', 'Maud', 'Teo', 'Agnes', 'Barnaby', 'Clem'],
  oculi: ['Oru-Vey', 'Sisk', 'Quell', 'Imah', 'Four-Lights', 'Neth', 'Varr-Oo', 'Iliss'], verdan: ['Tekk', 'Yib', 'Orla-Fen', 'Skree', 'Pellet', 'Zinn', 'Wex', 'Loam'],
  blip: ['Blot', 'Pim', 'Oop', 'Dabble', 'Nub', 'Squib', 'Moop', 'Tik'], saurian: ['Grast', 'Hesh', 'Korrun', 'Ssael', 'Tarrik', 'Vosh', 'Urrda', 'Drelk'],
  mothkin: ['Lum', 'Ashwing', 'Velure', 'Papery Joan', 'Fennel', 'Dusk-on-Wool', 'Imago', 'Cassia'], myconid: ['Stipe', 'Morel', 'Damp Edric', 'Puffin', 'Gill', 'Chanter', 'Veil', 'Loamy Ann'],
  automaton: ['Unit Tuesday', 'Bolt', 'Kettle', 'Nine', 'Copperline', 'Please-Wait', 'Rivet', 'Old Model'], tidefolk: ['Brine', 'Oolith', 'Marrin', 'Sprat', 'Undine', 'Kelp', 'Low Tide', 'Nacre'],
  corvid: ['Caw-of-Morning', 'Rook', 'Jackdaw Pell', 'Inkfeather', 'Magpie Sue', 'Corbin', 'Black Jenny', 'Stoop'], lithic: ['Scree', 'Tuff', 'Marl', 'Gneiss', 'Old Shale', 'Basalt', 'Cobble', 'Onyx'],
  reefkin: ['Frill', 'Mister Suckers', 'Coralie', 'Puff', 'Anemone Jo', 'Eddy', 'Limpet', 'Bubbles the Elder', 'Seventh Arm', 'Mudpuppy'],
  vulpin: ['Akane', 'Russet', 'Tamamo', 'Old Tanu', 'Ginkgo', 'Shiro', 'Nine-Tails-Minus-Two', 'Hazel', 'Inari Ben', 'Maple'],
  skyfolk: ['Captain Gust', 'Hoot', 'Nimbus', 'Woolsey', 'Alta', 'Tailwind Tess', 'Brother Thermals', 'Zephyrine', 'Plumb', 'Feather'],
  floran: ['Peony', 'Sir Bumble', 'Dahlia', 'Clover', 'Pollen Ann', 'Marigold', 'Nectar', 'Buzz-in-Waiting', 'Thistledown', 'Sorrel'],
  ossian: ['Mister Femur', 'Lady Quietus', 'Knuckles', 'The Late Harold', 'Marrowby', 'Calcia', 'Grim Tidings', 'Patella', 'Dearly Departed', 'Wisp of Anne'],
};
/** For when a town runs out, and for anybody whose own didn’t suit them. The worlds are made from the list above, so that one never changes: new names go here. */
export const SPARE_NAMES: Record<string, string[]> = {
  human: ['Marguerite', 'Edwin', 'Philippa', 'Horace', 'Odette', 'Rufus'], oculi: ['Ennet', 'Sael', 'Blue-Behind-Blue', 'Ommo'], verdan: ['Nettle', 'Quib', 'Moss-Ear', 'Drim'], blip: ['Wobb', 'Plip', 'Gogo', 'Tum'], saurian: ['Krall', 'Ossk', 'Thessik', 'Brakka'],
  mothkin: ['Candlewick', 'Old Flannel', 'Silka', 'Tapestry Tom', 'Porchlight', 'Muslin'], myconid: ['Button', 'Old Truffle', 'Parasol', 'Penny Bun'], automaton: ['Sprocket', 'Unit Thursday', 'Tin Lizzie', 'Wait-One-Moment'], tidefolk: ['Barnacle Bill', 'Whelk', 'Ripple', 'Old Herring'],
  corvid: ['Ravenna', 'Tatters', 'One-for-Sorrow', 'Pica'], lithic: ['Flint', 'Dolomite', 'Pebble', 'Old Gritstone'], reefkin: ['Anchovy Sam', 'Nerida', 'Cuttle', 'Splash'], vulpin: ['Brush', 'Todd', 'Copper Meg', 'Reynard'],
  skyfolk: ['Updraught', 'Cirrus', 'Windsock Wendy', 'Swift'], floran: ['Bramble', 'Primrose', 'Honey Jack', 'Petal-in-the-Post'], ossian: ['Old Rattle', 'Mrs Ribs', 'Rest-in-Pete', 'Pale Meg', 'Draughty Nora'],
};
export const PITCH: Record<string, number> = { human: 1, oculi: 1.25, verdan: 1.1, blip: 1.7, saurian: 0.7, mothkin: 1.35, myconid: 0.85, automaton: 1.5, tidefolk: 0.9, corvid: 1.15, lithic: 0.55, reefkin: 1.4, vulpin: 1.2, skyfolk: 0.95, floran: 1.55, ossian: 0.62 };

export const JOBS: Record<string, { label: string; likes: string[]; sells: string[]; small: string[] }> = {
  farmer: { label: 'Farmer', likes: ['tea', 'whisky'], sells: ['herb', 'bread', 'cloth', 'stew'], small: ['Wait till the soil crumbles between your fingers. Now plant.', 'Lost a whole row to birds. The scarecrow’s got a nest in it.', 'You can save the seed from a good year. I’ve got three in my pocket.', 'The scarecrow and I share a coat. I get it on Sundays.', 'I talk to the onions. They’ve never once interrupted.', 'It’s always too wet or too dry. The day it’s right, I’ll be asleep.'] },
  hunter: { label: 'Hunter', likes: ['whisky', 'scarf'], sells: ['bone', 'lure', 'venom', 'chitin'], small: ['A broken stem tells you more than a clean print.', 'Never follow a track so closely you stop looking up.', 'Spent a morning stalking my own lunch bag once.', 'I followed a track for three days once. It was mine.', 'The best trap I ever built caught my own boot. Twice.', 'Keep the wind in your face. The rest is luck.'] },
  smith: { label: 'Smith', likes: ['watch', 'bread'], sells: ['screws', 'scrap', 'copper', 'alloy'], small: ['Bring it in before it snaps. Cheaper for both of us.', 'I can tell who made a hinge by the sound of it closing.', 'That weld held? Show me how you did it.', 'If it’s glowing, don’t pick it up. You’d be surprised how often I have to say that.', 'People bring me swords and ask, very quietly, if I do saucepans. I love saucepans.', 'Every nail in this town is one of mine. I count them when I can’t sleep.'] },
  healer: { label: 'Healer', likes: ['tea', 'book'], sells: ['medgel', 'antitoxin', 'herb'], small: ['Tell me where it hurt first.', 'There’s always one person who goes pale at the sight of a needle. Keep a chair handy.', 'I know a hundred ways to say “hold still”.', 'Most of it’s clean water and telling people to sit down.', 'If you’ve brought the bit that came off, that’s a very good start.', 'They all say it only hurts when they laugh. So I tell them a joke, to check.'] },
  trader: { label: 'Trader', likes: ['watch', 'whisky'], sells: ['screws', 'battery', 'lens', 'smoke', 'stim', 'tea'], small: ['I keep the chipped cup out front. Gets people asking for a discount.', 'When the roads are bad I sell wheels.', 'My first sale was a chair. Spent the next ten years standing up.', 'That one’s half price. It’s half of one.', 'Everything’s for sale except this stool. I’ve got attached to it.', 'Never haggle when you’re hungry. That’s how I ended up with the turnips.'] },
  guard: { label: 'Guard', likes: ['stew', 'record'], sells: ['bang', 'medgel'], small: ['Watch the hands. The eyes can take care of themselves.', 'I can spot a false pass at fifty paces. Close up I need my specs.', 'Everyone waves to the night watch on their way home. Almost makes up for it.', 'Nothing to report. That’s the best report there is.', 'Twelve hours on my feet, and the one time I sat down the mayor walked past.', 'I’ve stood at this gate nine years. Nobody’s ever asked if I want to see the other side of it.'] },
  tinker: { label: 'Tinker', likes: ['toy', 'record'], sells: ['circuit', 'copper', 'battery', 'screws'], small: ['If I could bottle the noise it made before I fixed it, I’d know what I did.', 'Have a look at this spring. From a toaster. Strong as a mule.', 'Always put a white cloth down first. Makes it easier to see what you’ve lost.', 'I had two bits left over. It still works, so I’m keeping quiet.', 'I don’t know what this button does either. That’s why it’s there.', 'It isn’t broken. It’s having a think.'] },
  scholar: { label: 'Scholar', likes: ['book', 'tea'], sells: ['lens', 'ink', 'book'], small: ['I’ve crossed out more than I’ve written. A good day.', 'Could I take a rubbing of the numbers on that dial?', 'The word for stranger used to mean guest. We’re arguing over when it changed.', 'I’ve read every book in town. Both of them.', 'Somebody’s written “rubbish!” in the margin of my own book. It’s my handwriting.', 'I came here to study for a week. That was six winters ago.'] },
  fisher: { label: 'Fisher', likes: ['bread', 'scarf'], sells: ['gel', 'chitin', 'stew'], small: ['My first net’s holding up a bed these days.', 'Fish know the sound of the bucket. Wait till you’re ready.', 'Best thing I ever pulled up was a wedding ring. Got invited to dinner twice.', 'Some days you catch nothing. Those are the good days. Nobody talks to you.', 'It was this big. No, don’t write it down.', 'My boat’s called Nearly. It’s a long story.'] },
  priest: { label: 'Keeper', likes: ['book', 'bread'], sells: ['herb', 'antitoxin', 'tea'], small: ['I light the first lamp. By the time I’m done it needs trimming again.', 'People come in to pray and end up helping me move chairs.', 'A promise said under your breath counts. Be careful.', 'We keep one candle lit for people nobody’s lit one for.', 'They come in to sit quietly. It’s the only door in town that shuts properly.', 'I ring the bell at noon. Once, something rang back.'] },
  drifter: { label: 'Drifter', likes: ['stew', 'whisky'], sells: ['smoke', 'scrap', 'record'], small: ['Learned to sleep sitting up. Now I’ve got a bed I miss the motion.', 'I collect good directions. “Beyond the red dog” lasted me a summer.', 'Know what I miss most on the road? A drawer.', 'I’ve been thrown out of better towns than this. It’s nice here.', 'Everything I own fits in this bag. It’s mostly socks.', 'Judge a town by its soup. If they salt it, stay two nights.'] },
  elder: { label: 'Elder', likes: ['tea', 'scarf'], sells: ['tea', 'scarf', 'bread'], small: ['Every generation invents dancing. Let them.', 'Sit down while your knees still do it for free.', 'I remember buying the first clock. Before that we all agreed when it was late.', 'They ask me how I got to be so old. I kept waking up.', 'I’ve buried three mayors. Not personally.', 'When I was your age I was taller than that tree.'] },
  child: { label: 'Kid', likes: ['toy', 'bread'], sells: ['toy'], small: ['Bet I can run backwards faster than you.', 'Can it open a door just big enough for a tooth?', 'I’ve got a hiding place. Well, two. You’re standing on one.', 'I’m not allowed past the gate. What’s past the gate?', 'I can hold my breath for a hundred. Watch. Ninety-eight, ninety-nine, a hundred!', 'My tooth came out! Do you want to see where it was?', 'If you’re really from another world, what’s your favourite dinosaur?'] },
};

/** First words when you walk up, by tier. {n} is your name. */
export const GREET: Record<Tier, string[]> = {
  hostile: ['Go back where you came from.', 'Keep your hands where I can see them.', 'I’ve heard enough about you.', 'You’ve got a lot of nerve.', 'I’ve nothing to say to you.', 'Turn round. Keep walking.'],
  cold: ['Make it quick.', 'What do you want now?', 'You’ve got one minute. Less if it rains.', 'Is this going to take long?', 'I was having a nice day.', 'Say it and go.'],
  wary: ['Just passing through?', 'Never seen a coat cut like that.', 'Do you need directions?', 'Careful on that step.', 'Can I help you?', 'You’re not from round here.', 'Lost, are you?'],
  friendly: ['Oh, good! Come and sit down.', '{n}! How have you been?', 'We were just talking about you.', 'I knew you’d find your way back.', 'Perfect timing. The kettle’s just boiled.', 'There you are! I was starting to wonder.', 'Come here and let me look at you!'],
  trusted: ['{n}, hand me those bags.', 'I saved the good stuff for you.', 'There’s someone I want you to meet.', 'Come round the back. The front door sticks.', 'Good, it’s you. I wanted to ask somebody sensible.', 'You look tired. Don’t argue. Sit.', 'Yours is the blue cup.'],
  bound: ['I was hoping it would be you.', 'I’d know your footsteps anywhere.', 'Get in here, you!', 'Shoes off, {n}. You’re home.', 'You’re late. I kept it warm.', 'There you are, {n}. Now the day can start.', 'My door’s never locked while you’re out there.'],
};
export const GREET_TRAIT: Record<Trait, string[]> = {
  warm: ['Stand in here, where it’s dry.', 'When did you last eat?', 'You look as if you’ve come a long way. Sit by me.', 'Hello, love. Are those the only boots you’ve got?', 'You’re just in time for a bit of cake.'],
  greedy: ['Shall I get my weighing scales?', 'What would you take for that coat?', 'Looking’s free. Touching’s two credits.', 'You’ve got the look of somebody with full pockets.', 'That’s about a credit’s worth of my time so far.'],
  proud: ['You have my attention.', 'I expect someone told you my name.', 'Yes, it’s really me.', 'I don’t usually see people without an appointment.', 'Stand up straight. People are watching us.'],
  timid: ['Oh! Were you waiting long?', 'Hello. Sorry, I was miles away.', 'Is it me you want? Are you sure?', 'I wasn’t hiding. I was just behind this.', 'You can talk to me, if there’s nobody better.'],
  curious: ['Can I see the back of that gadget?', 'Is that smell coming from your gun?', 'What’s it like in the middle? When you’re in one side and not out of the other?', 'Say something in your accent.', 'How many worlds is that now? I’d count.'],
  bitter: ['Oh, wonderful. Just what we needed.', 'If it’s bad news, break it gently.', 'Let me guess. You want something.', 'If you’re selling, no. If you’re giving it away, still no.', 'Nobody ever stops here on purpose.'],
  devout: ['May your feet find firm ground.', 'Peace to the home you left behind.', 'Somebody lit a candle for travellers this morning. Perhaps it was for you.', 'That looks heavy, whatever it is. Set it down a minute.', 'Be welcome. And mind the bell. It’s louder than you’d think.'],
  joker: ['Quick, look like we’re working!', 'Welcome! You just missed the parade.', 'What’s the password? Only joking. There isn’t one. Unless you know one?', 'I’d shake your hand, but I’ve just been eating a pie.', 'You’ll be wanting the other me. The clever one.'],
  paranoid: ['I’d like to know who sent you.', 'Could we talk somewhere out of sight?', 'Don’t look round. Just talk normally.', 'You’ve been past twice today. I’ve got it written down.', 'How did you know I’d be here?'],
  loyal: ['Who have you come to see?', 'Is there anyone here who’ll vouch for you?', 'These are good people. Treat them well and we’ll get on.', 'I’ve lived here all my life. Ask me anything.', 'If you’ve come to make trouble, you’ll have to start with me.'],
};
/** Said under the breath when you come near without speaking. */
export const NOTICE: Record<Tier, string[]> = {
  hostile: ['Get away.', 'Watch it.', 'Don’t.', 'Not you.', 'Keep walking.', 'Leave.'],
  cold: ['Oh. You.', 'You would.', 'Now what?', 'Hmph.', 'Still here?', 'If you must.'],
  wary: ['Hello there.', 'Who’s that?', 'New here?', 'Out walking?', 'Nice boots.', 'Lost?', 'Mind the step.'],
  friendly: ['Hi, {n}!', 'There you are!', 'How’s things?', 'Safe travels!', 'Look who it is!', 'Good to see you!', 'Keep well!'],
  trusted: ['{n}! Over here!', 'You made it!', 'Come and sit!', 'Look at you!', 'Save me a seat!'],
  bound: ['{n}!', 'I know that step!', 'Welcome home!', 'Home at last!', 'My favourite!'],
};
/** Two people chatting, turn about: an opener, a reply, and now and then a last word. */
export type Exchange = readonly [string, string] | readonly [string, string, string];
export const CHATTER: Exchange[] = [
  ['Still cold?', 'Just my fingers.'], ['Hear that thud?', 'I felt it too.'], ['I need my ladder.', 'I need my roof.'], ['Smells like rain.', 'That’s my soup.'],
  ['Nice hat on you.', 'Shame it’s yours.'], ['I dreamt of a boat.', 'Did we get off it?'], ['Still waiting?', 'I like the view.'], ['Taste this.', 'You first.'],
  ['That light moved.', 'We should too.'], ['Good harvest?', 'Ask the birds.'], ['Long day?', 'It’s only morning.'], ['Look over there.', 'Over where?'],
  ['My knee hurts.', 'Both of mine do.'], ['Fixed it!', 'It’s smoking.'], ['Miss home?', 'Right now, yes.'], ['Listen!', 'Then hold still.'],
  ...MORE_CHATTER,
];
export const CHATTER_RIVAL: Exchange[] = [['You’re in my light.', 'Move the sun.'], ['I haven’t forgotten.', 'So we’ve heard.'], ['Go round me.', 'Make me.'], ['Say that louder!', 'GLADLY.'],
  ['Your fence is leaning.', 'So are you.'], ['I can hear you chewing.', 'Good.'], ['That’s my bench.', 'It’s lovely and warm.'], ['Still here, then?', 'Out of spite.'], ['After you.', 'No. After YOU.', 'We’ll be here all day.']];
export const CHATTER_PLAYER: Record<'good' | 'bad' | 'side', Exchange[]> = {
  good: [['That’s the hero.', 'Who helped them?'], ['Did you say thanks?', 'They’d left already.'], ['Who fixed it?', 'The one in the white coat.', 'I’ll bake something.'], ['Is that them?', 'Don’t stare.', 'I’m only waving.']],
  bad: [['Don’t point.', 'I’m only scratching.'], ['Go and get help.', 'Who’d come?'], ['Here they come.', 'Keep walking.'], ['Count your spoons.', 'I already have.']],
  side: [['They took your side?', 'Smart of them.'], ['You believed them?', 'I did ask.'], ['They heard me out.', 'They heard me out, too.', 'Huh.']],
};

/** What somebody says about the people they’re tied to. {who} is the other one. */
export const TIE_TALK: Record<'family' | 'friend' | 'rival' | 'owes' | 'sweet' | 'none', string[]> = {
  family: ['{who}’s family. I can pick that knock out of a thunderstorm.', '{who} and I are family. You can tell by the arguing.', 'You’ve met {who}? Same laugh. It runs in the family.', 'I taught {who} to ride a bicycle. Well, to fall off one.', 'If you see {who}, there’s a plate in the oven. There’s always a plate in the oven.'],
  friend: ['I’ve got a key to {who}’s place. Neither of us remembers what for.', '{who} and I sit on the wall every evening. We don’t say much. It’s the best bit of the day.', 'If {who} tells you about the goat, I was never there.', 'I’d trust {who} with my life. Not with my umbrella.', '{who} borrowed my ladder in the spring. I hope it’s happy.', 'When I was ill, {who} came round every day and read me the seed catalogue.'],
  rival: ['When {who} says good morning I like to check for myself.', '{who} bought the same hat as me. On purpose.', 'You’ve been talking to {who}. I can tell. You’ve got that look.', '{who} wins the pie prize every year, and every year the judge has gravy on their chin beforehand.', 'I’ve got nothing against {who}. I’ve got a list, but nothing against them.'],
  owes: ['There’s an old debt between me and {who}. We both count it differently.', '{who} still owes me for the window. And for the other window.', 'I cross the road when I see {who}. It’s only four credits, but it’s been four credits for a long time.', 'If {who} asks, I’ve got the money. I just haven’t got it on me.', '{who} lent me a spade and a shoulder to cry on. So far I’ve given back the spade.'],
  sweet: ['Did {who} ask about me? Don’t say I asked.', 'I always seem to run out of bread when {who}’s at the baker’s.', '{who} waved at me on Tuesday. It might have been a wasp.', 'Do you think {who} likes soup? I’ve made rather a lot.', 'I wrote {who} a poem. It’s on the fire now. It was for the best.'],
  none: ['There’s a good spot to sit where you can see everyone coming. I like it there.', 'I know everybody here. I’m still deciding.', 'I keep to myself, mostly. I’m good company.'],
};
/** The same tip about a world, told by different people. The first of each is the one written into a world when it’s made, and may not change. */
export const TIP_WAYS: string[][] = [
  ['Crystal country. Rich enough to leave a sparkle on your boots.', 'There’s crystal all over the ground there. Take a bag with no holes in it.', 'I came home from there with crystal in my hair. Good crystal, too.'],
  ['A vault with three pylons. I’d wake all three.', 'There’s a vault, shut tight, and three dark pylons round it. Wake all three and it opens.', 'I walked past a locked vault once, and I’ve been sorry ever since. Look for the three pylons.'],
  ['The city was empty when we went through. Whole streets with the lights on.', 'A whole city, and nobody home. We walked down the middle of the road.', 'There’s an empty city there. The traffic lights still change. Shut the doors after you.'],
  ['Good pickings in the ash. Bring something to wrap hot finds in.', 'It’s all cinders on top, but there’s good stuff underneath. Wear gloves.', 'Kick over the ash there and something shines. Mind your toes.'],
  ['Wreck in the glass. Last I saw you could still make out the hatch.', 'Something came down hard in the glass desert. Most of what it was carrying is still there.', 'There’s a crashed ship out on the glass. Nobody’s had the good bits yet.'],
  ['Busy town. Someone with your face is very well thought of.', 'You’d like it there. They like you already. Well, they like somebody with your face.', 'A big, cheerful town. You won’t have to pay for a drink. Just smile back.'],
  ['A grotto among the mushrooms. Follow the glow.', 'There’s a cave in the mushroom country that lights itself. Follow the glow.', 'Mushrooms as tall as houses, with a glowing cave in the middle of them. Take a coat. It’s damp.'],
  ['Black stone with writing on it. Dangerous country. Don’t go in unprepared.', 'There’s a tall black stone with words cut into it. The things that live round it bite. Go armed.', 'I got close enough to read one line on the black stone. Then I ran. Take something heavy.'],
  ['Plenty of rift crystal there. The cargo sang all the way back.', 'Rift crystal, and lots of it. It hums in your pocket. You get used to it.', 'If that gun of yours is hungry, go there. The crystal’s lying about like gravel.'],
  ['Cartel territory. Take a weapon you know how to use.', 'The cartel runs that one. Good takings, if you don’t mind who you take them from.', 'There’s a cartel lookout on every corner. Don’t go unless you’re after a fight.'],
];
/** The small change of a conversation: telling, paying, sending somebody off, asking them to hear the other side. */
export const SAY = {
  tell: ['Come a little closer. I’ll tell you.', 'For you? Of course.', 'You’ve been good to us. Listen.', 'I wouldn’t tell just anybody.'],
  sold: ['All right. But you didn’t hear it from me.', 'That’ll do nicely. Listen, then.', 'Fair enough. Come here.'],
  pay: ['And I’ll owe you a good turn.', 'It’s what I can manage.', 'And supper, if you’re back by dark.', 'I’d pay more if I had more.'],
  off: ['Mind yourself out there. I can wait.', 'Thank you. I’ll leave a light on.', 'That’s a weight off. Go carefully.', 'Take your time. Just come back in one piece.'],
  offJoker: ['If you’re late I’ll tell people you went the scenic way.', 'I’d do it myself, but I’ve got some very important sitting to do.'],
  other: ['Go and ask {who} too. Then tell us what you think.', 'That’s my side of it. Ask {who} for the other one, and then you can decide.', 'Don’t take my word for it. Hear {who} out as well, and then say who’s right.'],
  both: ['You’ve heard both of us. What would you do?', 'Well? You’ve talked to both of us now.', 'So that’s all of it. Who’s right?'],
};
export const THANKS = ['You came back for me.', 'I’ll pass it on. I promise.', 'You’ve taken a real weight off this house.', 'I’d nearly given up asking.', 'I’ll sleep tonight. First time in weeks.', 'I owe you one. I mean that.', 'That’s one less thing to look over my shoulder for.'];
export const REFUSE: Record<Trait, string[]> = {
  warm: ['Ask me when we know each other better, love.', 'Not yet, dear. I like to know who I’m sending off into trouble.', 'I hardly know you. Stay for tea first.'],
  greedy: ['Information is expensive this week.', 'That’s worth something. What’s it worth to you?', 'I could tell you. I could also sell it to somebody with money.'],
  proud: ['I’d need your word to be worth something first.', 'I don’t hand that out to strangers.', 'Ask me again when you’ve done something worth talking about.'],
  timid: ['I can’t be the one who tells you.', 'I’d get into trouble. Wouldn’t I? I think I would.', 'Could you ask somebody else? Sorry.'],
  curious: ['Tell me something I don’t know first.', 'I’ll swap you for one. You go first.', 'Ooh, you don’t know? Then it must be a good one. I’ll hang on to it.'],
  bitter: ['When did telling a stranger ever help?', 'I told somebody something once. Never again.', 'Find out the hard way, like I did.'],
  devout: ['I promised I’d keep it to myself.', 'It was told to me in confidence. I’d need a good reason.', 'Let me sleep on it. Ask me when we’re better friends.'],
  joker: ['If I told you, you’d have no reason to come back.', 'I’ll give you a clue. No, I won’t.', 'It’s a secret. I’ve only told eight people.'],
  paranoid: ['That’s exactly what a spy would ask.', 'Who told you I knew anything?', 'Keep your voice down. And no.'],
  loyal: ['I’ve got my own people to think of.', 'It’s not my secret to give away.', 'That’s for people who belong here. You might, one day.'],
};
export const SCARED = ['Please don’t. I’ll tell you.', 'I know who you are. Just ask me.', 'One answer. Then you go.', 'All right! All right. I’ll tell you.', 'Stop. Please. I’ll talk.', 'I’ll tell you, and then I want you to leave.'];
export const UNSCARED = ['Was that supposed to be scary?', 'I’ve had worse on my own doorstep.', 'Take one more step. Go on.', 'Am I meant to know who you are?', 'That’s very good. Do the face again.', 'My goat does that.', 'Are you finished?', 'I’ve had worse from a goose.'];
export const BRIBED = ['I spent the whole day indoors.', 'Whatever happened, I missed it.', 'My memory is getting very expensive.', 'I’ve always had terrible eyesight.', 'I was asleep. I’m a very heavy sleeper.', 'Saw what? There you go. It’s working already.'];
export const BRIBE_NO: Record<string, string> = { proud: 'You think I can be bought that cheaply?', loyal: 'No. These people are my neighbours.', devout: 'Keep your money. I’ll decide what I say.' };
export const GIFT_LIKE = ['You found one! However did you manage it?', 'Oh, let me have a proper look!', 'I know just where this is going. Thank you.', 'I’ve been looking for one of these for years. How did you know?', 'That’s going on the shelf, right where everybody can see it.', 'Nobody’s given me one of these since I was small.', 'You remembered! Or you guessed. Either way.'];
export const GIFT_OK = ['That’s thoughtful. Thank you.', 'I can use this. Cheers.', 'For me? You didn’t have to do that.', 'Well, that’s kind. I’ll find a use for it.', 'That’ll come in handy.', 'I never know what to say when people are nice. Thank you.'];
export const GIFT_BAD = ['Well. It was a nice thought.', 'What did you think I’d do with this?', 'Oh. It’s… yes. Thank you.', 'Did you find this on the floor?', 'I’ll put it with the others.'];
export const JOIN_YES = ['Give me a minute to say goodbye.', 'Yes! Before I think of a reason to stay.', 'All right. Someone should watch your back.', 'I’ve had a bag packed since I was nine.', 'I’ll get my boots. Don’t go without me.', 'I’ve run out of reasons to say no.'];
export const JOIN_NO = ['I’ve still got things to sort out here.', 'Ask me again after we’ve had a few more good days.', 'I like you. I don’t know you. Give it time.', 'Come and see me a few more times. Then ask.', 'I’d want to know who I was walking with.'];
export const FLEE_LINES = ['Somebody help!', 'Get away!', 'Leave me alone!', 'Not me! Not me!', 'Run!', 'Out of the way!', 'I’m too young for this!'];
export const FIGHT_LINES = ['Big mistake!', 'About time!', 'Just try me!', 'Stay back!', 'Right, that’s it!', 'You asked for it!', 'Not in my town!', 'Get off!'];
export const HUSHED = ['…', '—', '(A silent breath.)'];

export const ECHO_LINES: Record<string, string[]> = {
  unborn: ['No, I’d remember a face like that.', 'Nobody here has ever seen your face. That must be nice.', 'You’re new. I don’t mean new in town. I mean altogether.', 'There’s a gap in our school photo, third row, where nobody stood. I don’t know why I’ve just thought of it.', 'I never forget a face, and I’ve never seen yours.'],
  loved: ['The old pump still works, thanks to someone who looked just like you.', 'We had your picture up at home. Or someone very like you.', 'Put your money away. Somebody with your face paid for this roof.', 'There’s a bench by the water with a name on it. The picture looks just like you.', 'My eldest is named after somebody who looked like you. It’s a compliment.'],
  wanted: ['The wanted poster got your chin wrong.', 'Someone who looks like you left a lot of people out of pocket.', 'You’ve got a nerve, coming here with that face.', 'Somebody with your eyes owes me a horse.', 'There’s a price on a head just like yours. I’m only saying.'],
  buried: ['I helped carry your coffin. I know how that sounds.', 'If you’re standing here, whose grave have I been putting flowers on?', 'Forgive me for staring. I was at your funeral. It was very well attended.', 'You’re looking well. Considering.', 'We planted a tree for somebody with your face. It’s doing nicely.'],
  ordinary: ['You used to mend radios round here. Does that sound familiar?', 'There’s somebody down the coast so like you that they could borrow your passport.', 'Haven’t I seen you behind the counter at the post office?', 'Somebody just like you used to cut my hair. Badly.', 'You’ve got one of those faces. They’ve got one in the next town, too.', 'I went to school with a face like that. It sat by the window.'],
};

/** Disagreements. A and B are filled from two people with a tie. The clue unlocks a third answer. */
export interface Dispute { id: string; title: string; a: string; b: string; aChoice: string; bChoice: string; third: string; clueLabel: string; clue: string; afterA: string; afterB: string; after3: string }
export const DISPUTES: Dispute[] = [
  { id: 'well', title: 'The falling well', a: 'Yesterday I marked the water level. Today it’s a hand lower. We should ration it to two buckets a house until we know why.', b: '{A} wants to ration the water. I want a night watch, because I can hear water running long after the last bucket’s gone in.', aChoice: 'Ration the water', bChoice: 'Set a night watch', third: 'Mend the burst pipe', clueLabel: 'Wet ground', clue: 'A buried pipe is spraying a fine jet against a stone. It has washed out a little valley under the ground.', afterA: 'Two buckets goes a long way, if you give up washing.', afterB: 'We watched all night and nobody came. The water’s gone down again.', after3: 'One strip of tin and a bit of wire, and we’re drawing full buckets again.' },
  { id: 'debt', title: 'The price of a roof', a: 'I lent {B} forty credits, three winters ago. I’ll take the goat and call it even.', b: 'I put a whole roof on {A}’s house. Ask what a winter’s work up a ladder is worth.', aChoice: 'Give the lender the goat', bChoice: 'Count the roof as payment', third: 'Work off the last two credits together', clueLabel: 'A damp account book', clue: 'It reads: forty credits lent, thirty-eight paid off in roofing work. Two days’ work still owing, at a credit a day.', afterA: 'We handed over the goat. It keeps walking home.', afterB: 'The debt’s forgiven. We both still shelter under that roof when it rains.', after3: 'It’s hard to stay angry through two days on a ladder. We’d run out of things to shout by noon.' },
  { id: 'grave', title: 'The empty field', a: 'That’s good soil going to waste under those graves. We can move them with care. We need the food.', b: 'My sister is buried there. Ask {A} which bit of her I should carry first.', aChoice: 'Move the graves', bChoice: 'Leave the field alone', third: 'Plant behind the ridge instead', clueLabel: 'A surveyor’s stone', clue: 'An arrow points over the ridge. Under it is a surveyor’s mark meaning deep, rich soil.', afterA: 'We moved every stone with care. The new rows are too straight.', afterB: 'The soup was thin this winter. The flowers on the graves came up lovely.', after3: 'The crop behind the ridge grew so thick that we left a strip for wildflowers.' },
  { id: 'machine', title: 'The humming machine', a: 'A machine fell out of the sky. I’ve found a buyer for it, and {B} has found a hammer.', b: 'Every child woke up saying the same word last night. Just listen to what that thing is humming.', aChoice: 'Sell the machine', bChoice: 'Smash it', third: 'Turn its dial to sleep', clueLabel: 'A loose panel', clue: 'A loose panel buzzes under your hand. When you turn the little dial to the sleeping face, the humming stops.', afterA: 'We got a good price. The buyer already knew the word, which is worrying.', afterB: 'It’s smashed. The ringing in our ears lasted a week.', after3: 'The children tuck it in at night now. Nobody has said that word since.' },
  { id: 'medicine', title: 'The last dose', a: 'My boy has the fever now, and {B} wants to save the last dose of medicine for someone who might catch it.', b: 'Our lookout is coughing. If we lose the watch, every child here is in danger, not just one.', aChoice: 'Treat the boy now', bChoice: 'Save it for the lookout', third: 'Gather enough leaves to treat both', clueLabel: 'A silver leaf', clue: 'There’s a leaf pressed under the bottle’s label. The same plant grows here in big silver drifts.', afterA: 'The boy is up and running about. The rest of us take turns on watch.', afterB: 'The boy pulled through on the fourth night. The longest four nights we’ve ever had.', after3: 'The whole place smells of drying leaves. You can hear the boy complaining about the taste from here.' },
  { id: 'hider', title: 'Under the floor', a: '{B} is hiding a runaway soldier. If his unit comes looking for him, they’ll burn the whole street.', b: 'He’s nineteen. He sleeps curled round his boots in case he has to run. I want him to have one safe night.', aChoice: 'Send him away', bChoice: 'Give him shelter', third: 'Show them he’s been discharged', clueLabel: 'A torn order', clue: 'Both halves carry his unit’s seal. It says all ranks were discharged last spring, and nobody is to be hunted.', afterA: 'He left before dawn. He folded his blanket first.', afterB: 'He helps with the animals now. We still keep an eye on the road.', after3: 'He took his boots off, and then he slept for two days.' },
  { id: 'bell', title: 'The dawn bell', a: 'That bell calls the night workers home safely at dawn, and {B} cut its rope.', b: 'The things in the trees can hear that bell too. Look at the claw marks on our doors.', aChoice: 'Keep ringing at dawn', bChoice: 'Leave the bell silent', third: 'Seal the bell’s crack with resin', clueLabel: 'A splinter of bronze', clue: 'A chip of bronze covered in tooth marks. When you rub its split edge it squeals, and something in the woods squeals back.', afterA: 'The night workers came home together. Something followed them in.', afterB: 'People get home an hour apart now. So far the doors are holding.', after3: 'The bell rings lower now. Afterwards there’s a lovely silence where the woods used to answer back.' },
  { id: 'letter', title: 'The burnt letter', a: 'I burned a letter meant for {B}’s mother. She’s ninety years old. What good would news like that do her?', b: 'Every morning she asks me if the post has come. {A} has made a liar of me.', aChoice: 'Keep the news from her', bChoice: 'Tell her what the letter said', third: 'Read her the second page', clueLabel: 'A scorched page', clue: 'It reads: “Correction to the notice enclosed. Your son is wounded but recovering well. Expect him home by autumn.”', afterA: 'She asks about the post every morning, and every morning someone has to say there’s nothing.', afterB: 'She cried. Then she sent us back to check every word.', after3: 'She’s put a chair out by the gate. She says she wants to see him come round the corner.' },
  ...MORE_DISPUTES,
];

export const QUEST_TEXT = {
  fetch: { title: 'The empty shelf', ask: ['I’m running short of supplies. My list says {many}. Can you fetch {them} for me?', 'Would you bring me {many}? I’m down to the dust at the bottom of the box.'], done: 'That fills the shelf again. I can stop counting every last scrap.' },
  hunt: { title: 'The unsafe path', ask: ['I need a hunter. The target is {item}. Get rid of {n} of them so we can use the path again.', 'We’ve been taking the long way round for weeks. Please hunt {item}. We need {n} of them gone.'], done: 'I took the short way today. I’d forgotten how close everything is.' },
  deliver: { title: 'A parcel by hand', ask: ['Would you take this parcel to {who}? I’ve tied it twice, because things work loose on the road.', 'Could you put this right into {who}’s hands? Come and tell me if they say anything.'], done: 'They took it? Good. What did they say? Start with the look on their face.' },
  find: { title: 'The little keepsake', ask: ['I dropped a keepsake somewhere near the {where}. Look low down. It catches the light.', 'Would you search around the {where} for me? It’s a little thing, worn smooth on one side.'], done: 'See this worn patch? My thumb fits it exactly. Thank you.' },
  clear: { title: 'A toll too far', ask: ['Bandits are charging a toll at the {where}. Clear them out before somebody gets hurt.', 'Nobody gets past the {where} without paying. Can you chase that lot off?'], done: 'The first cart got through with everything it set out with.' },
  courier: { title: 'A letter to another world', ask: ['Could you carry a letter to world {seed}? Give it to the first local who’ll take it, and tell me what they say.', 'This letter needs to go further than I can. World {seed}. Someone there will know my handwriting.'], done: 'They laughed? Good! I spent a week getting that joke right.' },
  thief: { title: 'The stolen winter fund', ask: ['Someone has emptied the winter fund. Three people had keys. Ask each where they were before you give me a name.', 'Find out who took our winter money. Talk to the three key holders. I want to get this right.'], done: 'That was the one name I hoped you wouldn’t say.' },
} as const;
/** Jobs in the authored worlds that have words of their own, by world and person. The task underneath is the same. */
export const LOCAL_JOBS: Record<string, { title: string; ask: string; done: string }> = {
  '3:edda': { title: 'Steam for the little one', ask: 'Bring me four healing herbs. I hang them over a steaming pot so my little girl can breathe. Don’t tell Bram, but the pot needs that fire as much as we do.', done: 'Look how green they go in the steam. You’ve given us a whole night’s sleep.' },
  '3:runa': { title: 'Clearing the long way round', ask: 'I need three kills to clear the route. The quarry is {item}. Hunt them in this world. I want to see your tracks come back.', done: 'I saw where you turned. You put your weight on your left heel, even in a fight.' },
  '3:osk': { title: 'The soft parcel', ask: 'Take this to Sister Linnea. She’ll know which way up it goes. If she asks who knitted it, you’ve no idea.', done: 'I’ve knitted a cover for every cold seat in her chapel. It’s her turn to sit down in comfort.' },
  '47:mirela': { title: 'A better lock', ask: 'Bring me two pieces of bright alloy. I want a lock I can open myself, without asking a man at a desk.', done: 'Hear it click? That sound belongs to me.' },
  '47:wick': { title: 'A hole in the hull', ask: 'Four slag beetles live here on the Key. Kill them before they chew right through what’s left of my boat.', done: 'She floats. Now all I need is for her to keep the water out.' },
  '47:daro': { title: 'Tools of the trade', ask: 'Clear out that bandit camp. I can make new tools. It’s the thought of them using mine that keeps me up at night.', done: 'I’ll stamp my name on the next set, big enough to read from here.' },
  '112:ivy': { title: 'Stiff fingers', ask: 'I need four lots of slime gel for stiff joints. Try conducting a choir for an hour with your fingers locked.', done: 'There. I can make a fist and open it again. Around here, that’s half of every song.' },
  '112:morel': { title: 'Slime in the pipes', ask: 'Clear four Bone Slimes from our grounds. They crawl into the organ pipes and gurgle on the low notes.', done: 'The pipes are clear. I can put my long brush away.' },
  '2600:index': { title: 'Spare lenses', ask: 'I request three glass lenses, ordinary stock for the catalogue. Juno’s missing reading lens is a separate problem.', done: 'Three clear lenses. You have been filed under HELPFUL.' },
  '2600:tamsin': { title: 'A clear view for shoppers', ask: 'Please get rid of four Glass Scorpions. I’d like my customers looking at what I sell, not under it.', done: 'I sold a pair of boots to someone who had time to try them on. Wonderful feeling.' },
};
export const POI_NAME: Record<string, string> = { crash: 'crashed pod', grotto: 'glowing grotto', camp: 'camp', den: 'den', shrine: 'shrine', vault: 'vault', monolith: 'black stone', mast: 'radio mast', coldcamp: 'cold camp', grave: 'graves', caravan: 'caravan', well: 'old well', garage: 'garage', relay: 'relay tower',
  ruins: 'old stairway', arena: 'arena', balloon: 'balloon', statue: 'statue', skull: 'giant skull', wreck: 'shipwreck', train: 'lost train carriage', circus: 'circus', observatory: 'observatory', clock: 'clock tower', treehouse: 'hollow tree', dish: 'fallen dish', arch: 'crystal arch', fireside: 'travellers’ fire', market: 'market tent', hand: 'stone hand' };

/** Rumours about the man in grey, used by strangers in ordinary worlds. */
export const GREY_RUMOURS = [
  'A man in a wet grey coat sat by my fire. The first thing he asked was whether the doctor kept a dog.',
  'He had one bright eye. He paid for two suppers, and when I cleared up he’d cut one into little dog-sized pieces.',
  'I keep a spare key above my door. He reached for it without thinking, then apologised to the door.',
  'Our cart got stuck, and he put his shoulder to it without a word. When the driver thanked him, he began to cry.',
  'He asked what year it was, what day, and what colour our garage was. We don’t have one. He looked so relieved.',
  'A man in grey told me I had a lovely voice. I lost it for a week afterwards. I got it back singing with a friend.',
  ...MORE_RUMOURS,
];
export const LONELY_LOGS = [
  'Six cups on the table. The first is half full of tea, with a brown tide mark around the saucer.',
  'A child’s height is marked up the doorframe. The last mark is labelled: ON TIPTOE, DOESN’T COUNT.',
  'A note under a stone: “Gone round to see who’s still at home. Leave the door on the latch.”',
  'A radio sits tuned between two stations. A pencil mark on the dial says NEIGHBOURS.',
  'Coats on hooks, boots in pairs. One set of muddy sock prints leads all the way to the telephone.',
  'A note pinned inside the door: “If your voice goes, ring the bell. I’ll still come.”',
  'A paper chain. The last loop is a party invitation, folded so the guest’s name shows.',
  'Yesterday’s page, written by three people: “Can you hear me?” “Yes.” “Now try again without the pencil.”',
  ...MORE_LOGS,
];
export const MONOLITH = [
  'EVERY DOOR HAS TWO ADDRESSES.',
  'WE COUNTED OURSELVES TWICE AND WERE STILL ONE SHORT.',
  'SHE WENT THROUGH FIRST. SHE WAS EXPECTED BACK LAST.',
  'WHEN THE HOUSE FELL SILENT WE WENT ON PAYING THE RENT.',
  'THE KEY LEFT HERE IN A TRAVELLER’S POCKET.',
  'ASK US AGAIN. THE FIRST TIME, WE WERE AFRAID.',
  'THE LAST WORD SPOKEN HERE WAS “TOMORROW”.',
  ...MORE_STONES,
];
