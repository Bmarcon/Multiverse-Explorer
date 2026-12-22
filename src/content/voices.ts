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
  farmer: { label: 'Farmer', likes: ['tea', 'whisky'], sells: ['herb', 'bread', 'cloth', 'stew'], small: ['Soil remembers what you did to it. So do I.', 'Third planting this year. The first two were stolen by weather.', 'I talk to the seedlings. They are better company than the council.'] },
  hunter: { label: 'Hunter', likes: ['whisky', 'scarf'], sells: ['bone', 'lure', 'venom', 'chitin'], small: ['If it stops making noise, that is when you run.', 'Tracks say something large walked in a circle all night. I did that myself once.', 'Never shoot anything that looks sorry.'] },
  smith: { label: 'Smith', likes: ['watch', 'bread'], sells: ['screws', 'scrap', 'copper', 'alloy'], small: ['Everything is a hammer if you are upset enough.', 'People bring me broken things and look at me as if I did it.', 'That thing on your hip is not from round here. The welds are terrible. I mean that kindly.'] },
  healer: { label: 'Healer', likes: ['tea', 'book'], sells: ['medgel', 'antitoxin', 'herb'], small: ['Most of it is listening. The rest is stitches.', 'You are favouring your left side. Do not tell me you are fine.', 'I lost one in spring. I still set out the second cup.'] },
  trader: { label: 'Trader', likes: ['watch', 'whisky'], sells: ['screws', 'battery', 'lens', 'smoke', 'stim', 'tea'], small: ['I do not haggle. I only sigh until the number changes.', 'Everything is for sale except the chair. My father died in that chair.', 'Roads are bad. Roads are always bad. That is what makes it trade.'] },
  guard: { label: 'Guard', likes: ['stew', 'record'], sells: ['bang', 'medgel'], small: ['Nothing happens here. I make sure of that, or possibly it just does not.', 'I have been told to watch for strangers. You are my first. Hello.', 'Standing still is harder than fighting. Ask my knees.'] },
  tinker: { label: 'Tinker', likes: ['toy', 'record'], sells: ['circuit', 'copper', 'battery', 'screws'], small: ['It worked yesterday, which is a kind of insult.', 'Do you ever take something apart and find a smaller problem?', 'I am building a machine that worries for me.'] },
  scholar: { label: 'Scholar', likes: ['book', 'tea'], sells: ['lens', 'ink', 'book'], small: ['Every history I read ends one page before the useful part.', 'There are eleven theories about where people like you come from. You have ruined nine.', 'I have a question about your shoes. It can wait.'] },
  fisher: { label: 'Fisher', likes: ['bread', 'scarf'], sells: ['gel', 'chitin', 'stew'], small: ['The water was very polite today. I do not trust it.', 'You sit long enough and the quiet starts to have opinions.', 'My best catch was a boot. The other one came a year later.'] },
  priest: { label: 'Keeper', likes: ['book', 'bread'], sells: ['herb', 'antitoxin', 'tea'], small: ['I hear confessions. Mostly it is about soup.', 'Faith is only patience in a nicer coat.', 'People ask me why. I ask them to help carry chairs.'] },
  drifter: { label: 'Drifter', likes: ['stew', 'whisky'], sells: ['smoke', 'scrap', 'record'], small: ['I came for a night. That was six winters back.', 'You have the look. Like someone who left the stove on in another country.', 'I know every road out of here and I am still here. Funny, that.'] },
  elder: { label: 'Elder', likes: ['tea', 'scarf'], sells: ['tea', 'scarf', 'bread'], small: ['When I was young the hill was over there.', 'I have buried three mayors. Only one was my fault.', 'Sit. You walk as if somebody is timing you.'] },
  child: { label: 'Kid', likes: ['toy', 'bread'], sells: ['toy'], small: ['I can hold my breath for a hundred. I count fast.', 'Is that a real gun or a pretend gun? It looks pretend.', 'I have a secret fort. It is behind the thing. I should not have said.'] },
};

/** First words when you walk up, by tier. {n} is your name. */
export const GREET: Record<Tier, string[]> = {
  hostile: ['You have nerve, coming back.', 'Not one more step.', 'Everyone heard what you did.'],
  cold: ['Make it quick.', 'What.', 'I am busy. I will be busy tomorrow as well.'],
  wary: ['Evening, stranger.', 'You are not from here.', 'Can I help you with something?', 'Mind the step.'],
  friendly: ['Oh, it is you! Good.', 'There you are, {n}.', 'I was just talking about you. Nicely.', 'You came back. People mostly do not.'],
  trusted: ['{n}! Sit down, you look terrible.', 'I saved you some. Do not ask what.', 'I told them you would come.', 'Door is always open. The lock is broken, but also I mean it.'],
  bound: ['There is my favourite impossible person.', 'I counted the days. It was eleven. I am not embarrassed.', 'Whatever it is, yes.', 'You are home, {n}. Take your boots off.'],
};
export const GREET_TRAIT: Record<Trait, string[]> = {
  warm: ['Come in out of that weather.', 'Have you eaten? You have not eaten.'], greedy: ['Buying, selling, or wasting my light?', 'That is a nice coat. What did it cost?'],
  proud: ['You may speak.', 'You have heard of me, I expect.'], timid: ['Oh! Oh. Hello. Sorry.', 'I was not doing anything.'],
  curious: ['What does that do? And that? And that one?', 'You smell like lightning. Is that rude?'], bitter: ['Another one. Wonderful.', 'If you are here to help, the queue is long and nobody is in it.'],
  devout: ['Peace on your road.', 'The bell rang twice this morning. That will be you.'], joker: ['If you are the tax man, I am my own brother.', 'Welcome! The good part of town is behind you.'],
  paranoid: ['Who sent you? Say it quickly.', 'You walked past twice. I counted.'], loyal: ['Friend of the town, or passing through?', 'We look after our own. Tell me which you are.'],
};
/** Said under the breath when you come near without speaking. */
export const NOTICE: Record<Tier, string[]> = {
  hostile: ['Keep walking.', 'Murderer.', 'I see you.'], cold: ['Hm.', 'Great.', 'You again.'], wary: ['Hello?', 'Who is that?', 'Nice coat.', 'Lost?'],
  friendly: ['Hey, {n}!', 'Good to see you.', 'Afternoon!', 'Looking well!'], trusted: ['{n}! Over here!', 'You are back!', 'There you are!'], bound: ['{n}!!', 'I knew it!', 'My friend!'],
};
/** Two people chatting: opener and reply pairs. */
export const CHATTER: [string, string][] = [
  ['Cold hands again?', 'Warm heart. That is the excuse.'], ['Did you hear it last night?', 'I chose not to.'], ['You still owe me a ladder.', 'You still owe me a roof.'], ['It will rain.', 'You always say that.'],
  ['Is that a new hat?', 'It is an old hat with ambition.'], ['I dreamed about the sea.', 'Was I in it?'], ['He is not coming back, you know.', 'I know. I just like the window.'], ['Try this.', 'What is in it?'],
  ['They say the lights moved.', 'They say a lot of things.'], ['Good harvest?', 'Good enough to argue about.'], ['You look tired.', 'I look finished. There is a difference.'], ['Who is that?', 'Do not stare. Stare later.'],
  ['My knee says snow.', 'Your knee says that in summer.'], ['I fixed it.', 'It is on fire.'], ['Do you ever miss it?', 'Every day about this time.'], ['Shh. Listen.', 'I do not hear anything.'],
  ...MORE_CHATTER,
];
export const CHATTER_RIVAL: [string, string][] = [['You are in my light.', 'It is the sun. It is everyone\'s.'], ['I have not forgotten.', 'You have not stopped talking about it either.'], ['Walk on the other side.', 'I was here first.'], ['Say that again.', 'Gladly.']];
export const CHATTER_PLAYER: Record<'good' | 'bad' | 'side', [string, string][]> = {
  good: [['That one helped us, you know.', 'I heard. Funny coat, though.'], ['Did you thank them?', 'I tried. They were already gone.']],
  bad: [['That is the one.', 'Do not look. They will come over.'], ['Someone should do something.', 'You first.']],
  side: [['They took your side, then.', 'They took the right side.'], ['A stranger decided it. A stranger!', 'Somebody had to.']],
};

export const THANKS = ['You did not have to. That is why it matters.', 'I will remember this. I mean that as a promise.', 'Well. Look at that. Somebody came through.', 'I had stopped expecting it, if I am honest.'];
export const REFUSE: Record<Trait, string> = {
  warm: 'I would rather not, love. Ask me when I know you better.', greedy: 'That sort of thing has a price, and you have not said one.', proud: 'I do not discuss that with strangers.', timid: 'I... no. Please do not ask me that.', curious: 'Tell me something first. Something true. Then we will see.',
  bitter: 'Why would I tell you? What has anyone ever told me?', devout: 'Some things are kept, not told.', joker: 'Oh, I could tell you, but then I would have to be interesting forever.', paranoid: 'That is exactly what they would send you to ask.', loyal: 'It is not mine to tell. Earn it.',
};
export const SCARED = ['All right! All right. I will talk.', 'I have heard what they say about you. Please. Just ask.', 'Do not... I will tell you. Then go.'];
export const UNSCARED = ['Is that supposed to be frightening?', 'I have been threatened by better coats than that.', 'Try it. I would enjoy the exercise.', 'You are not as famous as you think you are.'];
export const BRIBED = ['I never saw a thing. My eyesight is terrible, suddenly.', 'What light? What hole in the air? Exactly.', 'For that I would forget my own name.'];
export const BRIBE_NO: Record<string, string> = { proud: 'You think I can be bought? Put it away.', loyal: 'My neighbours deserve better than that. Keep your money.', devout: 'I do not lie for coin. I will think about what I saw.' };
export const GIFT_LIKE = ['For me? Where did you even find this?', 'Oh, that is... give me a moment.', 'I had one of these. Before. Thank you.'];
export const GIFT_OK = ['That is kind of you.', 'Well, thank you. I will find a use.'];
export const GIFT_BAD = ['Hm. I suppose you meant well.', 'What am I meant to do with this?'];
export const JOIN_YES = ['I have been waiting for somebody to ask. Let me get my coat.', 'Through the hole in the air? Obviously yes.', 'Somebody has to keep you alive.'];
export const JOIN_NO = ['I have people here. Ask me again when they do not need me.', 'I like you. I do not like you that much. Yet.'];
export const FLEE_LINES = ['Help! Somebody!', 'Leave me alone!', 'I did not do anything!'];
export const FIGHT_LINES = ['Big mistake.', 'I was hoping you would.', 'You picked the wrong one.', 'For my family!'];
export const HUSHED = ['...', '. . .', '(Their lips move. Nothing comes out.)'];

export const ECHO_LINES: Record<string, string[]> = {
  unborn: ['You remind me of nobody at all. It is quite restful.', 'Never seen a face like yours. I would remember.'],
  loved: ['You look just like the one who fixed our water. We put up a plaque.', 'My mother had your picture on the wall. Well, not yours. You know.'],
  wanted: ['There is a drawing of you in the hall. The chin is wrong.', 'Someone with your face burned the bridge. I am only telling you what people will think.'],
  buried: ['I helped carry you up the hill. Four years ago. I do not have a question, I just thought you should know.', 'You are standing in front of me and you are also up by the birches. I am going to need a minute.'],
  ordinary: ['There was one like you here. Sold radios. Moved away. Nice enough.', 'You have a double on the coast. He is a dentist, they say.'],
};

/** Disagreements. A and B are filled from two people with a tie. The clue unlocks a third answer. */
export interface Dispute { id: string; title: string; a: string; b: string; aChoice: string; bChoice: string; third: string; clueLabel: string; clue: string; afterA: string; afterB: string; after3: string }
export const DISPUTES: Dispute[] = [
  { id: 'well', title: 'The Well', a: 'The water is dropping. Two buckets a house, no exceptions. {B} says I am starving people over a guess.', b: 'It is not dropping, it is being taken. At night. {A} would rather count buckets than say who.', aChoice: 'Ration the water', bChoice: 'Post a night watch', third: 'The pipe is cracked. Nobody is stealing.', clueLabel: 'Damp ground', clue: 'The old pipe has split. Water is running straight into the dirt. Nobody has been stealing anything.', afterA: 'Two buckets. We grumble, but nobody has gone dry.', afterB: 'We caught nobody. We also stopped sleeping.', after3: 'A cracked pipe! We nearly hanged a man over a cracked pipe.' },
  { id: 'debt', title: 'The Loan', a: 'I lent {B} forty in the bad winter. It has been three winters. I want the goat.', b: 'I paid {A} back in work, every week, for a year. Ask the roof over that house who built it.', aChoice: 'The debt stands', bChoice: 'The debt is paid', third: 'There is a tally book. It says you are both right, and nearly even.', clueLabel: 'Tally book', clue: 'A tally book, swollen with rain. Forty lent. Thirty eight worked. Somebody stopped counting two days early.', afterA: 'The goat is mine. It hates me.', afterB: 'We do not speak, but the roof is sound.', after3: 'Two days of work. We did them together, in the end. Talked the whole time.' },
  { id: 'grave', title: 'The Field', a: 'We need that field ploughed or we do not eat. The graves can be moved, with respect. {B} will not hear it.', b: 'My sister is in that field. {A} can plough around her, or through me.', aChoice: 'Move the graves', bChoice: 'Leave the dead where they are', third: 'The old map shows good soil behind the ridge.', clueLabel: 'Survey marker', clue: 'A survey stone, half buried. The soil behind the ridge was marked as better than the field, and then forgotten.', afterA: 'We moved them in a day. I said every name. It was not enough.', afterB: 'It is a thin year. She has flowers, though.', after3: 'The ridge field came up thick. And she still has her view.' },
  { id: 'machine', title: 'The Machine', a: 'It fell out of the sky and it hums. I say it is worth more than this whole town. {B} wants to take a hammer to it.', b: 'Every night it hums, my children wake up saying the same word. {A} hears money.', aChoice: 'Keep it and sell it', bChoice: 'Smash it', third: 'It is a beacon. Turn the dial and it goes to sleep.', clueLabel: 'Humming debris', clue: 'A panel from the same machine. There is a dial, and a small picture of a sleeping face.', afterA: 'Sold! To a man who did not blink. I have regrets, but they are well furnished.', afterB: 'It screamed when it broke. We do not talk about that.', after3: 'It sleeps on the shelf now. The children say goodnight to it.' },
  { id: 'medicine', title: 'One Dose', a: 'There is one dose left. My boy has the fever. {B} wants to save it for the lookout, in case.', b: 'If the lookout goes down, nobody sees what is coming. {A} is thinking of one child. I am thinking of nine.', aChoice: 'Give it to the boy', bChoice: 'Keep it for the lookout', third: 'I found the plant it is made from. There is enough for both.', clueLabel: 'Silver-leafed plant', clue: 'The same leaf that is pressed on the label of the medicine bottle. There is a whole bank of it.', afterA: 'He is running about again. I cannot look at the watchtower.', afterB: 'The boy lived, just. His father has not said a word to me since.', after3: 'We dry it in the rafters now. Smells awful. Nobody has died.' },
  { id: 'hider', title: 'The Man in the Cellar', a: 'There is a deserter in {B}\'s cellar. If they come looking and find him, they will burn us all. He goes tonight.', b: 'He is nineteen. {A} would hand over a nineteen year old to keep the curtains nice.', aChoice: 'Send him away', bChoice: 'Let him stay', third: 'I found his unit\'s orders. Nobody is looking. They all went home.', clueLabel: 'Torn orders', clue: 'Orders, torn in half. The unit was dissolved in the spring. Nobody is looking for anybody.', afterA: 'He left before light. He thanked us. I wish he had shouted.', afterB: 'He is good with the animals. I check the road every hour.', after3: 'He cried when we told him. Then he slept for two days.' },
  { id: 'bell', title: 'The Bell', a: 'The bell rings at dawn. It has rung at dawn for two hundred years. {B} has cut the rope.', b: 'It brings them. The things in the trees. They come when it rings. {A} would rather be holy than alive.', aChoice: 'Ring the bell', bChoice: 'Leave it silent', third: 'It is the crack in the bell that calls them. Patch it with resin.', clueLabel: 'Sliver of bronze', clue: 'A sliver of the bell, humming on its own. Beasts have been gnawing at it. It is the crack they hear, not the note.', afterA: 'It rang this morning. We lost two sheep. We also remembered who we are.', afterB: 'Quiet mornings. I oversleep. I do not know what day it is.', after3: 'It rings lower now. Softer. The trees stay where they are.' },
  { id: 'letter', title: 'The Letter', a: 'A letter came for {B}\'s mother. It is bad news. She is ninety. I burned it, and I would again.', b: '{A} had no right. She asks me every day if there is post, and now I know why I have been lying.', aChoice: 'It was a kindness', bChoice: 'She deserved to know', third: 'There was a second page. It is not all bad news.', clueLabel: 'Scorched page', clue: 'A scorched second page. He did not die. He was hurt, he is mending, and he is coming home by autumn.', afterA: 'She still asks about the post. I still say no.', afterB: 'She wept for a day, then asked for the good plates. She is tougher than us.', after3: 'He came up the road on a crutch. She said, "You are late."' },
  ...MORE_DISPUTES,
];

export const QUEST_TEXT = {
  fetch: { title: 'Short Supply', ask: ['I need {n} {item}. I would go myself, but I have seen what is out there.', 'You are the travelling sort. {n} {item}, and I will make it worth the walk.'], done: 'That is all of it. I counted twice, sorry, habit.' },
  hunt: { title: 'Something in the Trees', ask: ['Something has been taking the animals. {item}s. If there were {n} fewer of them I would sleep.', 'My brother went out to deal with the {item}s. I would like someone better to do it.'], done: 'I slept. A whole night. I had forgotten what it was for.' },
  deliver: { title: 'By Hand', ask: ['Take this to {who}. Do not open it. Do not tell me what they say. All right, tell me what they say.', '{who} and I are not speaking. This is not speaking. This is a parcel.'], done: 'They took it? Did they smile? No, do not tell me. Did they?' },
  find: { title: 'Lost Property', ask: ['I lost something out by the {where}. It is worth nothing. I would give anything to have it back.', 'I dropped it when I ran, near the {where}. I should not have run.'], done: 'Oh. It is smaller than I remember. Thank you. Thank you.' },
  clear: { title: 'Bad Neighbours', ask: ['There is a camp out past the {where}. They take a tenth of everything. Lately it has been a fifth.', 'They set up at the {where}. They laugh all night. I would like them to stop.'], done: 'No fires on the ridge last night. The whole town noticed. Nobody said it was you. Everybody knows.' },
  courier: { title: 'Out of This World', ask: ['You can cross over. I know you can. My sister went through one of those holes. Seed {seed}. Would you take her a letter?', 'There is somebody I should have written to. They live at {seed}, if "at" is the word.'], done: 'She is alive? She laughed? What did it sound like? Never mind. I remember.' },
  thief: { title: 'Light Fingers', ask: ['Somebody took the winter money. Three people had the key. Look around, ask around, and tell me who.', 'I do not want a hanging. I just want to know which of them it was.'], done: 'I thought so. I hoped not, but I thought so.' },
} as const;
export const POI_NAME: Record<string, string> = { crash: 'crashed pod', grotto: 'glowing grotto', camp: 'camp', den: 'den', shrine: 'shrine', vault: 'vault', monolith: 'black stone', mast: 'radio mast', coldcamp: 'cold camp', grave: 'graves', caravan: 'caravan', well: 'old well', garage: 'garage', relay: 'relay tower',
  ruins: 'old stairway', arena: 'arena', balloon: 'balloon', statue: 'statue', skull: 'giant skull', wreck: 'shipwreck', train: 'lost train carriage', circus: 'circus', observatory: 'observatory', clock: 'clock tower', treehouse: 'hollow tree', dish: 'fallen dish', arch: 'crystal arch', fireside: 'travellers\' fire', market: 'market tent', hand: 'stone hand' };

/** Rumours about the man in grey, used by strangers in ordinary worlds. */
export const GREY_RUMOURS = [
  'A man in a grey coat. He sat by my fire and did not hold his hands out to it. He asked if anybody here kept a dog.',
  'Grey coat, one bright eye. He paid for a meal and left it. He looked at the empty chair the whole time.',
  'He was here in autumn. He knew where the spare key was. I have never told anyone where the spare key is.',
  'He helped pull a cart out of the mud, said nothing, and cried when the driver thanked him.',
  'He asked me what year it was, then what colour the garage was. I said, what garage? He looked so relieved.',
  'He told me my voice was lovely. The next morning I had lost it for a week. So did the whole street.',
  ...MORE_RUMOURS,
];
export const LONELY_LOGS = [
  'The cups are still on the table. Six cups. Somebody had started to pour.', 'A chalk line on the door frame marks a child\'s height, twelve times. The last mark has no date.',
  'A note: "Gone to look for the others. Back by supper." It is laminated by dust.', 'A radio, still on, still tuned. You can hear somebody not speaking.',
  'Every bed is made. Every shoe is by a door. Nobody took a coat.', 'On the wall, very small: "it starts with the voices".',
  'A birthday banner. The candles were never lit. You count them twice.', 'A diary. The last forty pages are the same sentence: "Did anyone else hear that stop?"',
  ...MORE_LOGS,
];
export const MONOLITH = [
  'EVERY DOOR IS THE SAME DOOR. ONLY THE ROOM CHANGES.', 'WE COUNTED THE WORLDS AND THE NUMBER WAS US.', 'WHAT GOES THROUGH FIRST COMES BACK LAST.', 'SILENCE IS NOT AN ABSENCE. IT IS A TENANT.',
  'THE ONE WHO RUNS FROM THE HOUSE CARRIES THE KEY.', 'IF NOBODY ANSWERS, ASK WHO TAUGHT THEM NOT TO.', 'A WORLD ENDS AT THE LAST CONVERSATION.',
  ...MORE_STONES,
];
