// What the survey desk asks for, and how it asks.
import type { Echo, Landform, Law, PoiKind, Weather, WorldState } from '../world/profile.ts';
import type { SealKind } from '../world/sealed.ts';

/** Each kind of thing a place can be asked for by. Written the way somebody would say it who has never been. */
export const SAY_LAW: Record<Law, string> = {
  lowgrav: 'with hardly any gravity', night: 'where it never gets light', noon: 'where it never gets dark', giants: 'where the animals are the size of houses', tiny: 'where the animals would fit in a pocket', storm: 'where there are always storms about',
  bounty: 'where things come out of the ground two at a time', gentle: 'where nothing bites first', swift: 'where the days go too fast', doubles: 'where there’s two of everything', brittle: 'where everything snaps', garden: 'that’s been let go to seed',
};
export const SAY_STATE: Record<WorldState, string> = { thriving: 'a big, busy town', village: 'a village', outpost: 'an outpost', cartel: 'a town that pays protection', feud: 'a town at odds', hermit: 'one house and whoever’s in it', lonely: 'a town with nobody in it' };
export const SAY_ECHO: Record<Echo, string> = { unborn: 'where you were never born', loved: 'where they’re fond of you', wanted: 'where you’re wanted', buried: 'where you’re buried', ordinary: 'where you’re nobody in particular' };
export const SAY_POI: Partial<Record<PoiKind, string>> = {
  crash: 'something that fell out of the sky', grotto: 'a crystal cave', camp: 'a camp of raiders', den: 'a den with something large in it', shrine: 'a shrine', vault: 'a vault', monolith: 'one of the black stones', mast: 'a working mast', grave: 'graves', caravan: 'a caravan', well: 'a well', ruins: 'stairs going down', arena: 'a ring to fight in', balloon: 'something that flies', statue: 'a statue', skull: 'a very big skull', wreck: 'a shipwreck', train: 'a railway carriage', circus: 'a circus', observatory: 'a telescope', clock: 'a great clock', treehouse: 'a house in a tree', dish: 'a listening dish', arch: 'a way through', fireside: 'a fire that’s kept in', market: 'a travelling market', hand: 'a stone hand', coldcamp: 'a cold camp',
};
export const SAY_LAND: Record<Landform, string> = { island: 'all on one island', valley: 'in a valley', river: 'on a river', ring: 'round a lake', archipelago: 'on a scatter of islands', plain: 'on open ground', spiral: 'with water that winds inward', delta: 'on a delta', lakes: 'between lakes', causeway: 'you’d have to cross in steps' };
export const SAY_SKY: Partial<Record<Weather, string>> = { snow: 'where it’s snowing', ashfall: 'where it rains ash', rain: 'where it’s raining', spores: 'where the air’s full of spores', dust: 'where the dust gets up', fog: 'you can’t see across', petals: 'where petals come down', leaves: 'where the leaves come down', bubbles: 'where the bubbles go up', embers: 'where the air’s full of embers' };
export const SAY_SEAL: Record<SealKind, string> = { gap: 'an islet nobody can get to', ice: 'a cave frozen shut', crystal: 'a cave grown over with crystal', wall: 'a wall with a room behind it', veil: 'an arch full of nothing' };
export const SAY_GROUND: Record<string, string> = { frost: 'frozen', ash: 'burnt', verdant: 'overgrown', fungal: 'mushroomy', glass: 'glass', drowned: 'drowned', meadow: 'green', crystal: 'crystal', city: 'ruined', neon: 'neon', reef: 'sunken', autumn: 'autumn', sky: 'high-up', bloom: 'garden', bone: 'bone' };

export const DESK = { name: 'Linnet Rule', title: 'Survey desk' };
/** The first seven come in order. Each teaches one thing and hands over the drawings for the next. */
export interface Scripted { q: string; ask: string[]; done: string[]; plan?: string; planName?: string; goal: 'stand' | 'open' }
export const SCRIPT: Scripted[] = [
  { q: 'lowgrav wreck', goal: 'stand', plan: 'plan_line', planName: 'Rift Line',
    ask: ['Somebody in Accounts swears they once saw a ship come down slowly. I’d like to know they weren’t drunk.', 'I need somewhere with hardly any gravity and a shipwreck. Stand by the wreck, have a look, and come back and tell me which way it was leaning.'],
    done: ['Leaning to the left. Good. I had five shillings on left.', 'That was quick. Most people twist the dial as if it’s a radio. You actually listened to it.', 'Here, it’s a drawing of a rope. I know. Look at what’s on the other end.'] },
  { q: 'feud buried', goal: 'stand', plan: 'plan_coil', planName: 'Heat Coil',
    ask: ['This one isn’t for me. A registrar needs a date off a gravestone, and nobody else will put their name to sending you.', 'It’s a town at odds, where you’re buried. Find the grave. I’m sorry. I did say it wasn’t for me.'],
    done: ['Did you…', 'No. You don’t have to tell me what it said. I’ve put down “legible”.', 'This was going to be your fee. It’s a coil of wire that gets very hot. It seemed more useful than flowers.'] },
  { q: 'gap', goal: 'open', plan: 'plan_fork', planName: 'Resonance Fork',
    ask: ['Now you’ve got a rope. About one report in ten ends the same way: “Couldn’t get across.”', 'Find me somewhere people are fond of you, with an islet nobody can reach. Get to it. Any box there is yours. I just want a report to end differently.'],
    done: ['“Got across.” Look at that. Two words. I’m going to frame it.', 'And you found something. They always turn up in the same sort of spot, have you noticed? Not hidden. Just somewhere that takes a bit of effort.', 'I’ve another drawing for you. You hit it and it hums.'] },
  { q: 'ice', goal: 'open', plan: 'plan_phase', planName: 'Phase Step',
    ask: ['There’s a cave with a door made of ice. I don’t have the number, only a postcard, and someone’s steamed off the stamp.', 'It’s frozen country, with a cave that’s frozen shut. If you’ve built that coil, you’ll be warm enough.'],
    done: ['What was it like inside? No, slower. Start with the floor.', 'I haven’t been out since the war with the weather. I can fly, technically. I just don’t care for how much weather there is.', 'This next one lets you walk through walls. I’d rather you had it than whoever drew it.'] },
  { q: 'crystal', goal: 'open', plan: 'plan_hailer', planName: 'Hailer',
    ask: ['One of my surveyors went into a cave and it healed shut behind her. She’s fine, she came out somewhere else. She’s furious about her lunch.', 'It’s a cave grown over with crystal, somewhere dangerous, six or worse. If her lunch tin’s there, it has her name on it.'],
    done: ['No tin. She’ll never let it go.', 'You’re getting good at this. I’ve stopped putting your reports in the pile marked “probably”.', 'Last drawing in the drawer. It’s for places where the Quiet’s been and left a door shut behind it. You talk at it. Loudly.'] },
  { q: 'wall', goal: 'open',
    ask: ['A landlord has complained that he’s charging rent on eleven rooms and can only find ten.', 'Somewhere ruined, with a wall that has a room behind it. The tenant’s paid two years ahead. That’s what worries him.'],
    done: ['He’d paid up until March? What a nice man. Or whatever he was.', 'I’ll draw the eleventh room on the plan. In pencil. They like to move.'] },
  { q: 'veil', goal: 'open',
    ask: ['You’ll have seen them: an arch with nothing in it. I don’t mean empty.', 'It’s what’s left when the Quiet leaves and forgets to take the last bit of itself along. Find one and say something into it.'],
    done: ['What did you say? No, keep it to yourself. It worked.', 'That’s every job I had written down. I’ve been at this thirty years, and you’ve emptied the drawer.', 'So here’s what happens now. People write to me, I put three letters on the desk, and you pick whichever one you can’t stop thinking about.'] },
];
/** One more drawing. It was never on the list. It was under it. */
export const LAST = { plan: 'plan_wedge', planName: 'Door Wedge', t: 'That drawer’s still open', say: ['It’s never shut. I took everything out of it for you and it still won’t.', 'Hold on, there’s one folded up small, right at the back. It’s been holding the drawer open for thirty years.', 'It’s for a door. There isn’t a word on it about opening one, only about not letting it close.', 'Take it. And come and tell me what comes in.'] };
/** Who wants to know, once there’s nobody left on the list, and why. */
export const WHO: string[] = [
  'A widow who remembers it from a honeymoon.', 'A child doing a project. It’s due Thursday.', 'A man who wants to know if he left the gas on.', 'Two brothers. One says it exists.', 'A cartographer with a hole in her map exactly this shape.',
  'A painter who’s run out of that colour.', 'Somebody who dreamed it and wants it to stop.', 'An insurance company, reluctantly.', 'A dog, according to the signature.', 'A woman who writes murders and needs somewhere to put one.',
  'A choir looking for the echo on their first record.', 'A retired postman. He never did find the door.', 'A clerk who’s filed it under “no” for eleven years.', 'A couple who are arguing about where they met.', 'Nobody. It came in with no name on it, and correct change.',
  'A baker who swears the flour came from there.', 'A lighthouse keeper who can see it on clear nights.', 'A man whose watch only works there.', 'The Citadel gardeners. They won’t say what for.', 'A ghost, or a very good forger.',
  'A professor who’s already published.', 'Someone who left a scarf on a bench.', 'A girl who’s collecting skies.', 'A judge. It’s about a fence.', 'An old soldier, asking after the other side.',
];
export const THANKS: string[] = [
  'They’ve written back. It’s mostly crossings-out. I think it’s gone well.', 'That’s the one. They asked if you’d noticed the smell. I said you’d have mentioned it.', 'Filed. Stamped. I stamped it twice, I enjoyed it so much.', 'They cried a bit. In a good way, I’m told. I went and tidied something.', 'Good. That’s one less thing that only one person is sure of.',
  'I’ve moved the pin a quarter of an inch. You’ve no idea how satisfying that is.', 'They’d like to pay you double. I told them that isn’t how it works. Then they gave me a biscuit, and now it is.', 'They were right all along. They’re going to be unbearable.',
];
export const IDLE: string[] = [
  'I’ve got everywhere there is on one table. It keeps curling up at the corners.', 'People think this job is about finding places. It’s about somebody wanting to know.', 'If the dial’s being stubborn, type half a number and ask it what’s down that way.', 'The telescope people know more than they let on. If you pass one, have a look for me.', 'Ask around. Somebody’s cousin has always just been there.',
];
/** Said by people you know a little, who’ve heard of somewhere like it. */
export const HEARSAY: string[] = [
  '“My cousin writes from somewhere like that. She puts the number on the back. Starts with {n}.”', '“There was a fellow through here last week with that all over his boots. {n}-something, he said.”', '“That’d be up in the {n}s. I’ve never been. I’ve just heard people sigh about it.”', '“I used to have a postcard. {n}, and then a jam stain.”', '“You want the {n}s. Don’t just take my word for it. But you want the {n}s.”',
];
/** Things that are true of every ordinary number. Somebody wrote each of them on a wall. */
export const LORE: Record<string, { on: string; line: string; short: string }> = {
  mirror: { on: 'a number that reads the same both ways', line: '“If it’s the same going as coming, somebody’s left a door on the latch by where you land. It goes to the next one like it.”', short: 'Same both ways: a door by where you land' },
  thirteen: { on: 'digits that add up to thirteen', line: '“Add it up. If it comes to thirteen, dig by the way in. I buried one in each. I’m not saying why.”', short: 'Adds up to thirteen: dig by the way in' },
  twins: { on: 'a number whose last two digits match', line: '“Two the same at the end, and the pedlar’s there. She only stops at places she can remember.”', short: 'Last two match: the pedlar stops there' },
  stairs: { on: 'a number whose digits only ever climb', line: '“If every step’s higher than the last, look for the stone at the top of the stairs. It’s the only one that tells the truth.”', short: 'Digits only climb: a stone that tells the truth' },
  rounds: { on: 'a number that ends in two noughts', line: '“Nobody ever bothers with the round ones. That’s where I’d leave a thing I didn’t want found.”', short: 'Ends in two noughts: something left behind' },
};
