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
  hostile: ['Go back where you came from.', 'Keep your hands where I can see them.', 'I’ve heard enough about you.'],
  cold: ['Make it quick.', 'What do you want now?', 'You’ve got one minute. Less if it rains.'],
  wary: ['Just passing through?', 'Never seen a coat cut like that.', 'Do you need directions?', 'Careful on that step.'],
  friendly: ['Oh, good! Come and sit down.', '{n}! How have you been?', 'We were just talking about you.', 'I knew you’d find your way back.'],
  trusted: ['{n}, hand me those bags.', 'I saved the good stuff for you.', 'There’s someone I want you to meet.', 'Come round the back. The front door sticks.'],
  bound: ['I was hoping it would be you.', 'I’d know your footsteps anywhere.', 'Get in here, you!', 'Shoes off, {n}. You’re home.'],
};
export const GREET_TRAIT: Record<Trait, string[]> = {
  warm: ['Stand in here, where it’s dry.', 'When did you last eat?'],
  greedy: ['Shall I get my weighing scales?', 'What would you take for that coat?'],
  proud: ['You have my attention.', 'I expect someone told you my name.'],
  timid: ['Oh! Were you waiting long?', 'Hello. Sorry, I was miles away.'],
  curious: ['Can I see the back of that gadget?', 'Is that smell coming from your gun?'],
  bitter: ['Oh, wonderful. Just what we needed.', 'If it’s bad news, break it gently.'],
  devout: ['May your feet find firm ground.', 'Peace to the home you left behind.'],
  joker: ['Quick, look like we’re working!', 'Welcome! You just missed the parade.'],
  paranoid: ['I’d like to know who sent you.', 'Could we talk somewhere out of sight?'],
  loyal: ['Who have you come to see?', 'Is there anyone here who’ll vouch for you?'],
};
/** Said under the breath when you come near without speaking. */
export const NOTICE: Record<Tier, string[]> = {
  hostile: ['Get away.', 'Watch it.', 'Don’t.'],
  cold: ['Oh. You.', 'You would.', 'Now what?'],
  wary: ['Hello there.', 'Who’s that?', 'New here?', 'Out walking?'],
  friendly: ['Hi, {n}!', 'There you are!', 'How’s things?', 'Safe travels!'],
  trusted: ['{n}! Over here!', 'You made it!', 'Come and sit!'],
  bound: ['{n}!', 'I know that step!', 'Welcome home!'],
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

export const THANKS = ['You came back for me.', 'I’ll pass it on. I promise.', 'You’ve taken a real weight off this house.', 'I’d nearly given up asking.'];
export const REFUSE: Record<Trait, string> = {
  warm: 'Ask me when we know each other better, love.',
  greedy: 'Information is expensive this week.',
  proud: 'I’d need your word to be worth something first.',
  timid: 'I can’t be the one who tells you.',
  curious: 'Tell me something I don’t know first.',
  bitter: 'When did telling a stranger ever help?',
  devout: 'I promised I’d keep it to myself.',
  joker: 'If I told you, you’d have no reason to come back.',
  paranoid: 'That’s exactly what a spy would ask.',
  loyal: 'I’ve got my own people to think of.',
};
export const SCARED = ['Please don’t. I’ll tell you.', 'I know who you are. Just ask me.', 'One answer. Then you go.'];
export const UNSCARED = ['Was that supposed to be scary?', 'I’ve had worse on my own doorstep.', 'Take one more step. Go on.', 'Am I meant to know who you are?'];
export const BRIBED = ['I spent the whole day indoors.', 'Whatever happened, I missed it.', 'My memory is getting very expensive.'];
export const BRIBE_NO: Record<string, string> = { proud: 'You think I can be bought that cheaply?', loyal: 'No. These people are my neighbours.', devout: 'Keep your money. I’ll decide what I say.' };
export const GIFT_LIKE = ['You found one! However did you manage it?', 'Oh, let me have a proper look!', 'I know just where this is going. Thank you.'];
export const GIFT_OK = ['That’s thoughtful. Thank you.', 'I can use this. Cheers.'];
export const GIFT_BAD = ['Well. It was a nice thought.', 'What did you think I’d do with this?'];
export const JOIN_YES = ['Give me a minute to say goodbye.', 'Yes! Before I think of a reason to stay.', 'All right. Someone should watch your back.'];
export const JOIN_NO = ['I’ve still got things to sort out here.', 'Ask me again after we’ve had a few more good days.'];
export const FLEE_LINES = ['Somebody help!', 'Get away!', 'Leave me alone!'];
export const FIGHT_LINES = ['Big mistake!', 'About time!', 'Just try me!', 'Stay back!'];
export const HUSHED = ['…', '—', '(A silent breath.)'];

export const ECHO_LINES: Record<string, string[]> = {
  unborn: ['No, I’d remember a face like that.', 'Nobody here has ever seen your face. That must be nice.'],
  loved: ['The old pump still works, thanks to someone who looked just like you.', 'We had your picture up at home. Or someone very like you.'],
  wanted: ['The wanted poster got your chin wrong.', 'Someone who looks like you left a lot of people out of pocket.'],
  buried: ['I helped carry your coffin. I know how that sounds.', 'If you’re standing here, whose grave have I been putting flowers on?'],
  ordinary: ['You used to mend radios round here. Does that sound familiar?', 'There’s a person on the coast who could borrow your passport.'],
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
