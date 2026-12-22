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
export const PITCH: Record<string, number> = { human: 1, oculi: 1.25, verdan: 1.1, blip: 1.7, saurian: 0.7, mothkin: 1.35, myconid: 0.85, automaton: 1.5, tidefolk: 0.9, corvid: 1.15, lithic: 0.55, reefkin: 1.4, vulpin: 1.2, skyfolk: 0.95, floran: 1.55, ossian: 0.62 };

export const JOBS: Record<string, { label: string; likes: string[]; sells: string[]; small: string[] }> = {
  farmer: { label: 'Farmer', likes: ['tea', 'whisky'], sells: ['herb', 'bread', 'cloth', 'stew'], small: ['Wait till the soil crumbles between your fingers. Now plant.', 'Lost a whole row to birds. The scarecrow’s got a nest in it.', 'You can save the seed from a good year. I’ve got three in my pocket.'] },
  hunter: { label: 'Hunter', likes: ['whisky', 'scarf'], sells: ['bone', 'lure', 'venom', 'chitin'], small: ['A broken stem tells you more than a clean print.', 'Never follow a track so closely you stop looking up.', 'Spent a morning stalking my own lunch bag once.'] },
  smith: { label: 'Smith', likes: ['watch', 'bread'], sells: ['screws', 'scrap', 'copper', 'alloy'], small: ['Bring it in before it snaps. Cheaper for both of us.', 'I can tell who made a hinge by the sound of it closing.', 'That weld held? Show me how you did it.'] },
  healer: { label: 'Healer', likes: ['tea', 'book'], sells: ['medgel', 'antitoxin', 'herb'], small: ['Tell me where it hurt first.', 'There’s always one person who goes pale at the sight of a needle. Keep a chair handy.', 'I know a hundred ways to say “hold still”.'] },
  trader: { label: 'Trader', likes: ['watch', 'whisky'], sells: ['screws', 'battery', 'lens', 'smoke', 'stim', 'tea'], small: ['I keep the chipped cup out front. Gets people asking for a discount.', 'When the roads are bad I sell wheels.', 'My first sale was a chair. Spent the next ten years standing up.'] },
  guard: { label: 'Guard', likes: ['stew', 'record'], sells: ['bang', 'medgel'], small: ['Watch the hands. The eyes can take care of themselves.', 'I can spot a false pass at fifty paces. Close up I need my specs.', 'Everyone waves to the night watch on their way home. Almost makes up for it.'] },
  tinker: { label: 'Tinker', likes: ['toy', 'record'], sells: ['circuit', 'copper', 'battery', 'screws'], small: ['If I could bottle the noise it made before I fixed it, I’d know what I did.', 'Have a look at this spring. From a toaster. Strong as a mule.', 'Always put a white cloth down first. Makes it easier to see what you’ve lost.'] },
  scholar: { label: 'Scholar', likes: ['book', 'tea'], sells: ['lens', 'ink', 'book'], small: ['I’ve crossed out more than I’ve written. A good day.', 'Could I take a rubbing of the numbers on that dial?', 'The word for stranger used to mean guest. We’re arguing over when it changed.'] },
  fisher: { label: 'Fisher', likes: ['bread', 'scarf'], sells: ['gel', 'chitin', 'stew'], small: ['My first net’s holding up a bed these days.', 'Fish know the sound of the bucket. Wait till you’re ready.', 'Best thing I ever pulled up was a wedding ring. Got invited to dinner twice.'] },
  priest: { label: 'Keeper', likes: ['book', 'bread'], sells: ['herb', 'antitoxin', 'tea'], small: ['I light the first lamp. By the time I’m done it needs trimming again.', 'People come in to pray and end up helping me move chairs.', 'A promise said under your breath counts. Be careful.'] },
  drifter: { label: 'Drifter', likes: ['stew', 'whisky'], sells: ['smoke', 'scrap', 'record'], small: ['Learned to sleep sitting up. Now I’ve got a bed I miss the motion.', 'I collect good directions. “Beyond the red dog” lasted me a summer.', 'Know what I miss most on the road? A drawer.'] },
  elder: { label: 'Elder', likes: ['tea', 'scarf'], sells: ['tea', 'scarf', 'bread'], small: ['Every generation invents dancing. Let them.', 'Sit down while your knees still do it for free.', 'I remember buying the first clock. Before that we all agreed when it was late.'] },
  child: { label: 'Kid', likes: ['toy', 'bread'], sells: ['toy'], small: ['Bet I can run backwards faster than you.', 'Can it open a door just big enough for a tooth?', 'I’ve got a hiding place. Well, two. You’re standing on one.'] },
};

/** First words when you walk up, by tier. {n} is your name. */
export const GREET: Record<Tier, string[]> = {
  hostile: ['Back where you came from.', 'Keep your hands where I can see them.', 'I’ve heard enough about you.'],
  cold: ['Get on with it.', 'What now?', 'You’ve got a minute. Less if it rains.'],
  wary: ['Passing through?', 'Haven’t seen that cut of coat.', 'You need directions?', 'Careful of the step.'],
  friendly: ['Oh, good. Room here.', '{n}! How’ve you been?', 'We were just wondering about you.', 'Knew you’d find your way back.'],
  trusted: ['{n}, give me those bags.', 'I put the good stuff aside.', 'There’s someone I want you to meet.', 'Come round the back. The front sticks.'],
  bound: ['I was hoping it’d be you.', 'I know that step anywhere.', 'Get in here, you.', 'Shoes off, {n}. You’re home.'],
};
export const GREET_TRAIT: Record<Trait, string[]> = {
  warm: ['Stand where it’s dry.', 'When did you last eat?'],
  greedy: ['Shall I get the scales?', 'What would you take for the coat?'],
  proud: ['You have my attention.', 'I expect someone gave you my name.'],
  timid: ['Oh. Were you waiting long?', 'Hello. Sorry, I was miles away.'],
  curious: ['Can I see the other side of that?', 'Is that smell coming from the gun?'],
  bitter: ['Just what we needed.', 'If it’s good news, break it gently.'],
  devout: ['May your feet find firm ground.', 'Peace to the house you left.'],
  joker: ['Quick, pretend we’re working.', 'Welcome. You’ve missed the parade.'],
  paranoid: ['I’d like to know who sent you.', 'Shall we stand out of sight?'],
  loyal: ['Who are you here for?', 'Anyone here vouch for you?'],
};
/** Said under the breath when you come near without speaking. */
export const NOTICE: Record<Tier, string[]> = {
  hostile: ['Get away.', 'Watch it.', 'Don’t.'],
  cold: ['Oh.', 'You would.', 'Now what?'],
  wary: ['Hello there.', 'Who’s that?', 'New here?', 'Taking a walk?'],
  friendly: ['Hi, {n}!', 'There you are!', 'How goes?', 'Safe travels!'],
  trusted: ['{n}! Here!', 'You made it!', 'Come sit!'],
  bound: ['{n}!', 'Knew that step!', 'Home again!'],
};
/** Two people chatting: opener and reply pairs. */
export const CHATTER: [string, string][] = [
  ['Still cold?', 'Only the fingers.'], ['Hear that thud?', 'I felt it.'], ['I need my ladder.', 'I need my roof.'], ['Smells like rain.', 'That’s my soup.'],
  ['Hat suits you.', 'Pity it’s yours.'], ['Dreamt of a boat.', 'Did we get off?'], ['Still waiting?', 'I like the view.'], ['Taste this.', 'You first.'],
  ['Light’s moving.', 'So are we.'], ['Good crop?', 'Ask the birds.'], ['Long day?', 'It’s barely begun.'], ['Look over there.', 'Which bit?'],
  ['Knee’s playing up.', 'Both of mine.'], ['Fixed it!', 'It’s smoking.'], ['Miss the place?', 'About now, yes.'], ['Listen.', 'Hold still.'],
  ...MORE_CHATTER,
];
export const CHATTER_RIVAL: [string, string][] = [['In my light again.', 'Move the sky.'], ['I remember.', 'We’ve all heard.'], ['Go round.', 'Make me.'], ['Say that louder.', 'GLADLY.']];
export const CHATTER_PLAYER: Record<'good' | 'bad' | 'side', [string, string][]> = {
  good: [['That’s the one.', 'Who helped out?'], ['Did you thank them?', 'Couldn’t catch up.']],
  bad: [['Don’t point.', 'I’m scratching.'], ['Fetch someone.', 'Who’d come?']],
  side: [['They backed you?', 'Good judgement.'], ['Took their word?', 'I asked for it.']],
};

export const THANKS = ['You came back for me.', 'I’ll pass it on. Promise.', 'You took a weight off this house.', 'I’d nearly given up asking.'];
export const REFUSE: Record<Trait, string> = {
  warm: 'Ask when we know each other better, love.',
  greedy: 'Information’s dear this week.',
  proud: 'I’d need your word to be worth something first.',
  timid: 'I can’t be the one to tell you.',
  curious: 'Trade me a fact first.',
  bitter: 'When’s telling a stranger ever helped?',
  devout: 'I gave my word to keep it.',
  joker: 'Then you’d have no reason to come back.',
  paranoid: 'That’s the very question they’d send someone to ask.',
  loyal: 'I’ve got people to think of.',
};
export const SCARED = ['Please. I’ll tell you.', 'I know who you are. Just ask.', 'One answer. Then go.'];
export const UNSCARED = ['Was that the scary bit?', 'I’ve met worse on my doorstep.', 'Take another step. Go on.', 'Should I recognise you?'];
export const BRIBED = ['I spent the whole day indoors.', 'Whatever happened, I missed it.', 'My memory’s getting terribly expensive.'];
export const BRIBE_NO: Record<string, string> = { proud: 'You’ve mistaken me for someone cheaper.', loyal: 'I live here. They’re my neighbours.', devout: 'Keep it. I’ll decide what to say.' };
export const GIFT_LIKE = ['You found one! How?', 'Oh, let me have a proper look.', 'I know exactly where this is going. Thank you.'];
export const GIFT_OK = ['That’s thoughtful. Thanks.', 'I can use this. Cheers.'];
export const GIFT_BAD = ['Well. The thought was nice.', 'What did you think I’d do with it?'];
export const JOIN_YES = ['Give me a minute to say goodbye.', 'Yes. Before I think of a reason to stay.', 'All right. Someone should watch your back.'];
export const JOIN_NO = ['I’ve still got things to settle here.', 'Ask me again when we’ve had a few more good days.'];
export const FLEE_LINES = ['Get help!', 'Get away!', 'Leave me be!'];
export const FIGHT_LINES = ['Your mistake!', 'At last!', 'Try me!', 'Stay back!'];
export const HUSHED = ['…', '—', '(A breath.)'];

export const ECHO_LINES: Record<string, string[]> = {
  unborn: ['No, I’d remember that face.', 'You could be anyone here. Must be nice.'],
  loved: ['The old pump’s still running, thanks to someone with your face.', 'We had your picture up at home. Well, somebody remarkably like you.'],
  wanted: ['They’ve got your chin wrong on the poster.', 'Someone who looks like you left a lot of people out of pocket.'],
  buried: ['I carried one corner of your box. I know how that sounds.', 'If you’re here, who’ve I been taking flowers to?'],
  ordinary: ['You used to mend radios round here. Any of that sound familiar?', 'There’s someone on the coast could borrow your passport.'],
};

/** Disagreements. A and B are filled from two people with a tie. The clue unlocks a third answer. */
export interface Dispute { id: string; title: string; a: string; b: string; aChoice: string; bChoice: string; third: string; clueLabel: string; clue: string; afterA: string; afterB: string; after3: string }
export const DISPUTES: Dispute[] = [
  { id: 'well', title: 'The low mark', a: 'Yesterday I drew a line at the water. Today it’s a hand lower. Two buckets a house till we know why.', b: '{A} wants a ration. I want a night watch. I can hear water running long after the last bucket goes in.', aChoice: 'Ration the well', bChoice: 'Set a watch', third: 'Mend the split pipe', clueLabel: 'Wet earth', clue: 'A buried pipe sprays a fine jet against a stone. The stream has cut a little valley underground.', afterA: 'Two buckets goes a long way if you give up washing.', afterB: 'Watched all night. Nobody came. Level’s down again.', after3: 'One strip of tin and a bit of wire. We’re drawing full buckets again.' },
  { id: 'debt', title: 'The price of a roof', a: 'Forty lent to {B}. Three winters gone. I’ll take the goat and call us square.', b: 'I laid that roof for {A}. Ask what a winter’s work up a ladder is worth.', aChoice: 'Give the lender the goat', bChoice: 'Count the work as payment', third: 'Work off the last two together', clueLabel: 'Damp tally book', clue: 'Forty advanced. Thirty-eight in roofing work. Two days left at a credit a day.', afterA: 'The goat’s changed hands. It keeps walking back.', afterB: 'The debt’s gone. The pair of us still take shelter under that roof.', after3: 'Two days on a ladder is a long time to stay angry. We ran out of things to shout by noon.' },
  { id: 'grave', title: 'The fallow field', a: 'Good soil going to waste under those stones. We can move the graves with care. We need food.', b: 'My sister lies there. Ask {A} which bit of her I should carry first.', aChoice: 'Move the graves', bChoice: 'Leave the field alone', third: 'Plant behind the ridge', clueLabel: 'Survey stone', clue: 'An arrow points over the ridge. Below it a surveyor’s mark for deep, fertile earth.', afterA: 'We moved every stone. The new rows are too straight.', afterB: 'Thin soup this winter. The flowers came up lovely.', after3: 'The ridge crop came in so thick we left a strip for wildflowers.' },
  { id: 'machine', title: 'A good hum', a: 'A machine fell out of the sky. I’ve got a buyer. {B}’s got a hammer.', b: 'All the children woke saying the same word last night. Listen to what the thing’s humming.', aChoice: 'Sell the machine', bChoice: 'Break it', third: 'Turn the dial to sleep', clueLabel: 'Humming panel', clue: 'A loose panel vibrates in your hand. Turn the little dial to the sleeping face and it stops.', afterA: 'Good price. The buyer knew the word too.', afterB: 'The ringing in our ears lasted a week.', after3: 'The children tuck it in at night. Nobody’s said that word since.' },
  { id: 'medicine', title: 'The last dose', a: 'My boy has the fever now. {B} wants to keep the last dose for somebody who might get it.', b: 'The lookout’s coughing. If we lose the watch we put every child here at risk.', aChoice: 'Treat the boy', bChoice: 'Save it for the lookout', third: 'Gather enough leaf for both', clueLabel: 'Silver leaf', clue: 'The leaf pressed under the bottle label grows here in great silver drifts.', afterA: 'Boy’s up and running. We take turns on the watch.', afterB: 'The boy pulled through on the fourth night. Longest four nights we’ve had.', after3: 'The whole place smells of drying leaf. You can hear the boy complaining from here.' },
  { id: 'hider', title: 'Under the floor', a: '{B}’s hiding a deserter. If his unit comes looking they’ll burn the street.', b: 'He’s nineteen. Been sleeping curled round his boots in case he has to run. I want him to have one safe night.', aChoice: 'Send him away', bChoice: 'Give him shelter', third: 'Show them the discharge order', clueLabel: 'Torn orders', clue: 'The unit’s seal across both halves. All ranks discharged last spring. No pursuit authorised.', afterA: 'He left before dawn. Folded the blanket first.', afterB: 'He helps with the animals. We still watch the road.', after3: 'He took his boots off. Slept for two days.' },
  { id: 'bell', title: 'The dawn bell', a: 'That bell tells the early shift it’s time to come home. {B} cut the rope.', b: 'The things in the trees heard it too. Look at the marks on the doors.', aChoice: 'Ring at dawn', bChoice: 'Leave it silent', third: 'Seal the crack with resin', clueLabel: 'Bronze splinter', clue: 'Teeth marks all over a chip of bronze. Rub the split edge and a thin squeal comes from the wood in answer.', afterA: 'The early shift came home together. Something followed.', afterB: 'People keep turning up an hour apart. The doors are holding.', after3: 'The note’s lower. There’s a lovely long pause after it where the woods used to answer.' },
  { id: 'letter', title: 'The burnt page', a: 'I burned a letter to {B}’s mother. She’s ninety. What use is news like that to her?', b: 'She has me look for the post every morning. {A}’s made a liar of me.', aChoice: 'Keep the news from her', bChoice: 'Tell her what was in it', third: 'Read her the second page', clueLabel: 'Scorched paper', clue: '“Correction to the enclosed notice. Wounded, recovering well. Expected home by autumn.”', afterA: 'Every morning she asks again. Every morning someone has to say no.', afterB: 'She wept. Then she sent us back to check every word.', after3: 'She’s put a chair by the gate. Says she wants to see him turn the corner.' },
  ...MORE_DISPUTES,
];

export const QUEST_TEXT = {
  fetch: { title: 'The short shelf', ask: ['I’m short of supplies. My list says {item} × {n}. Can you fill it?', 'Will you bring me {item} × {n}? I’m down to the dust in the bottom of the box.'], done: 'That fills the shelf. I can stop measuring out scraps.' },
  hunt: { title: 'The unsafe path', ask: ['I’ve marked a hunt. Target, {item}. Clear {n} so we can use the path again.', 'We’ve been walking the long way round. Hunt {item} for us. We need {n} down.'], done: 'I tried the short way today. I’d forgotten how close everything is.' },
  deliver: { title: 'By hand', ask: ['Take this parcel to {who}. I tied it twice. Things work loose on the road.', 'Could you put this in the hands of {who}? Tell me if they say anything.'], done: 'They took it? Good. What did they say? Start with their face.' },
  find: { title: 'The little thing', ask: ['I dropped a keepsake near the {where}. Look low. It catches the light.', 'Would you search by the {where}? A little thing, worn smooth on one side.'], done: 'See the worn patch? My thumb fits it exactly.' },
  clear: { title: 'A toll too far', ask: ['They’re collecting a toll at the {where}. Clear the place before someone else gets hurt.', 'Nobody gets past the {where} without paying. Can you clear them out?'], done: 'The first cart got through with everything it left with.' },
  courier: { title: 'Another postmark', ask: ['Could you carry a letter to seed {seed}? Ask the first local who’ll take it. I’d like to hear what they say.', 'This letter’s going further than I can. Seed {seed}. Someone there will know the writing.'], done: 'They laughed? Good. I spent a week getting that bit right.' },
  thief: { title: 'The winter fund', ask: ['Someone emptied the winter fund. Three people had keys. Ask them where they were before you give me a name.', 'Find out who took the winter money. Talk to the three key holders. I’d like to get this right.'], done: 'That was the name I was hoping you wouldn’t say.' },
} as const;
/** Jobs in the authored worlds that have words of their own, by world and person. The task underneath is the same. */
export const LOCAL_JOBS: Record<string, { title: string; ask: string; done: string }> = {
  '3:edda': { title: 'What the steam carries', ask: 'Bring four healing herbs. I hang them over a hot pot so the little one can breathe. Nobody wants to tell Bram the pot’s as important as what goes under it.', done: 'Look how green they go in the steam. You’ve given us a night’s sleep.' },
  '3:runa': { title: 'The long way round', ask: 'I need three down to clear the route. Quarry’s {item}. Stick to this world. I want to see your tracks coming back.', done: 'Saw where you turned. You favour that left heel even when you fight.' },
  '3:osk': { title: 'The soft parcel', ask: 'Take this to Sister Linnea. She’ll know which end’s the top. If she asks, I’ve no idea who knitted it.', done: 'I’ve knitted covers for every cold seat in that place. Her turn to sit down.' },
  '47:mirela': { title: 'A better lock', ask: 'Two pieces of bright alloy. I want a lock I can open from inside without asking a man at a desk.', done: 'Hear it catch? That sound’s mine.' },
  '47:wick': { title: 'A hole in the hull', ask: 'Four slag beetles here on the Key. Get them before they bore clean through what’s left of my boat.', done: 'She holds water. Now all I need is to make her keep it out.' },
  '47:daro': { title: 'Tools of the trade', ask: 'Clear the camp. I can make another set of tools. It’s the thought of them using mine that keeps me up.', done: 'I’ll stamp my name on the next set. Big enough to read from here.' },
  '112:ivy': { title: 'A little slip', ask: 'Four lots of slime gel for the stiff joints. Try conducting for an hour with your fingers locked.', done: 'There. I can make a fist and open it again. That’s half a song here.' },
  '112:morel': { title: 'Bone white', ask: 'Clear four Bone Slimes from our grounds. They get into the pipes and come out on the low notes.', done: 'The pipes are clear. I can put away the long brush.' },
  '2600:index': { title: 'Spare eyes', ask: 'Requesting three glass lenses. Ordinary stock for the catalogue. Juno’s reading lens is a separate difficulty.', done: 'Three clear copies. You have been entered under HELPFUL.' },
  '2600:tamsin': { title: 'A seller’s sample', ask: 'Four Glass Scorpions in this desert, please. I’d like my customers looking in the cases instead of under them.', done: 'Sold a pair of boots to someone who had time to try them on. Wonderful feeling.' },
};
export const POI_NAME: Record<string, string> = { crash: 'crashed pod', grotto: 'glowing grotto', camp: 'camp', den: 'den', shrine: 'shrine', vault: 'vault', monolith: 'black stone', mast: 'radio mast', coldcamp: 'cold camp', grave: 'graves', caravan: 'caravan', well: 'old well', garage: 'garage', relay: 'relay tower',
  ruins: 'old stairway', arena: 'arena', balloon: 'balloon', statue: 'statue', skull: 'giant skull', wreck: 'shipwreck', train: 'lost train carriage', circus: 'circus', observatory: 'observatory', clock: 'clock tower', treehouse: 'hollow tree', dish: 'fallen dish', arch: 'crystal arch', fireside: 'travellers’ fire', market: 'market tent', hand: 'stone hand' };

/** Rumours about the man in grey, used by strangers in ordinary worlds. */
export const GREY_RUMOURS = [
  'He sat by my fire in a wet grey coat. Asked if the doctor kept a dog. Wrong end of a conversation to start at, I thought.',
  'Bright eye. Paid for two suppers. When I came to clear he’d cut one into little squares.',
  'I keep a key above the lintel. He reached for it without thinking. Apologised to the door.',
  'We got a cart stuck. He put his shoulder to it without a word. Started crying when the driver thanked him.',
  'Asked what year, what day, what colour the garage. We’ve never had a garage. I’ve never seen anyone look so relieved.',
  'Grey man told me I had a fine voice. Lost it for a week after. Got it back singing scales with a friend.',
  ...MORE_RUMOURS,
];
export const LONELY_LOGS = [
  'Six cups. Tea halfway up the first. A brown tide mark all round the saucer.',
  'A child’s height on the doorpost. The last mark is labelled ON TIPTOE, DOESN’T COUNT.',
  'A note under a stone. “Gone round to see who’s still in. Leave the latch up.”',
  'A radio tuned between stations. A pencil mark on the dial says NEIGHBOURS.',
  'Coats on hooks, boots in pairs. One set of muddy socks all the way to the telephone.',
  'A small message inside the door. “If your voice goes, ring the bell. I’ll still come.”',
  'A paper chain. The last loop is an invitation folded so the name shows on the outside.',
  'Yesterday’s entry, in three hands. “Can you hear me?” “Yes.” “Try again without the pencil.”',
  ...MORE_LOGS,
];
export const MONOLITH = [
  'EVERY DOOR HAS TWO ADDRESSES.',
  'WE COUNTED OURSELVES TWICE AND WERE STILL ONE SHORT.',
  'FIRST THROUGH. LAST EXPECTED.',
  'WHEN THE HOUSE FELL QUIET WE KEPT PAYING RENT.',
  'THE KEY WENT AWAY IN A TRAVELLER’S POCKET.',
  'ASK AGAIN. THE FIRST TIME WE WERE AFRAID.',
  'THE LAST WORD SPOKEN HERE WAS TOMORROW.',
  ...MORE_STONES,
];
