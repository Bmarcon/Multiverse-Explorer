// The same seven sorts of trouble, asked for by ten sorts of people. {who} {where} {seed} are filled in, and so are:
// {many} “three ember crystals”, {n} “three”, {item} “ember crystals”, {one} “ember crystal”, {them} “them” (or “it”, for things that don’t come in ones).
import type { Trait } from './voices.ts';

type Kind = 'fetch' | 'hunt' | 'deliver' | 'find' | 'clear' | 'courier' | 'thief';
export const JOB_ASK: Record<Kind, Record<Trait, string>> = {
  fetch: {
    warm: 'This is for next door, really. They won’t admit they’ve run out of {item}. Could you find me {n}? I’ll leave {them} on their step.', greedy: 'I need {many}. I’ve got a buyer coming at noon and nothing on the shelf but a sign saying BACK SOON.', proud: 'I don’t need help. I just need {many}. That’s not the same thing at all.', timid: 'You can say no. It’s only {item}. {n}, if that isn’t too many. Is that too many?',
    curious: 'What happens if you put {many} in one bucket? See? Now you want to know too. Bring me some.', bitter: 'I asked my brother for {many} back in spring. Still waiting. So now I’m asking you.', devout: 'The offering bowl should hold {many}. It’s held one turnip since autumn. I don’t think anyone’s fooled.', joker: 'Bring me {many} and I’ll tell you why. Don’t, and I’ll tell you anyway. I’m bad at this.',
    paranoid: 'I need {many}. Don’t bring {them} all at once. Don’t say who for. If anyone asks, it’s soup.', loyal: 'My captain always kept {many} by the door. She’s been gone four years, and I’m down to one.',
  },
  hunt: {
    warm: 'The children have to walk past those {item} to get to school. If there were {n} fewer, I could sleep.', greedy: 'Every {one} out there costs me money. Get rid of {n} and I’ll split what I save. Not evenly.', proud: 'I’ve killed bigger, but my knee’s bad this month. Take out {many}. Tell people I helped.', timid: 'The {item} look in at my window. I’ve counted {n}. I’ve counted them a lot. Please get rid of them.',
    curious: 'What do {item} do when there are {n} fewer of them? I don’t know either! I’ve got a chart ready.', bitter: 'A pack of {item} ran off with my best coat, with my dinner in the pocket. Get {n}. Keep the coat.', devout: 'All things have their place. For {n} of those {item}, that place is not our graveyard.', joker: 'Knock knock. It’s {item}. It’s always {item}. Get rid of {n} and I’ll think of a better joke.',
    paranoid: 'Those {item} aren’t just wandering. They’re moving in a pattern. I’ve drawn it. Look! Thin them out by {n}.', loyal: 'I swore I’d keep the road open. Clear {many} off it, and I can say I kept my word.',
  },
  deliver: {
    warm: 'This is for {who}. It’s only a cake. Mostly it’s so somebody knocks on their door.', greedy: 'Take this to {who}. They’ve paid for it twice, and I’d like it to arrive before they notice.', proud: 'Give this to {who}. You needn’t say it’s from me. My name’s on it, quite large.', timid: 'Could you give this to {who}? I’ve walked as far as their gate. Eleven times.',
    curious: 'It’s for {who}. I haven’t looked, but I have shaken it. If it ticks, count the ticks for me.', bitter: 'That belongs to {who}. It’s sat in my house for six years being looked at. Please take it away.', devout: 'This is for {who}. I want it taken by hand. Some things ought to be carried.', joker: 'Take this to {who}, and watch their face when they open it. I want a drawing.',
    paranoid: 'This is for {who}. Go round the back. If anyone else answers the door, you’re selling brushes.', loyal: 'I promised I’d get this to {who}, but I’m on watch until somebody says I’m not. You’ve got legs.',
  },
  find: {
    warm: 'She gave me a keepsake by the {where}, and I dropped it right there. Would you look? You’ve got a good looking face.', greedy: 'I’ve lost something by the {where}. It’s not worth anything. (It’s worth a bit.) Don’t get it valued.', proud: 'I didn’t lose it. I put it down by the {where}, and then the ground moved on me.', timid: 'I know exactly where it is, by the {where}. I can see it from here on sunny days. I just can’t go there.',
    curious: 'I buried something by the {where} to see if I’d forget where. It worked! Find it for me?', bitter: 'I threw it as far as I could from the {where}. Now I’d like it back. Don’t ask.', devout: 'Every morning I go and look for it by the {where}. I think it’s time I asked somebody.', joker: 'Hot. Warm. Cold. Colder. That’s me telling you where it is, by the {where}. I forget which way it goes.',
    paranoid: 'It fell out of my coat at the {where}. If it’s open, don’t read it. If it’s shut, don’t open it.', loyal: 'It was his. I had it at the {where}, and then I didn’t. I kept it safe eleven years and lost it in an afternoon.',
  },
  clear: {
    warm: 'Some of them were nice boys once. They still can’t stay camped at the {where}. Not doing what they do.', greedy: 'They’re charging people to go past the {where}. I was going to be the one doing that.', proud: 'I said I’d chase that lot off the {where} myself, on Tuesday. It’s Thursday. Would you?', timid: 'I take the long way round, nine miles. If that gang weren’t at the {where}, it would be one.',
    curious: 'People are living at the {where}, with a kettle I can’t explain. Could you move them on, gently or otherwise?', bitter: 'They took my cart at the {where}, and then they said thank you. That’s the part I can’t stand.', devout: 'I went to the {where} to give them a telling off. They took my shoes. Please sort them out.', joker: 'There’s a gang at the {where}. They asked me for a joke instead of money, then took the money too.',
    paranoid: 'Nobody sits at the {where} for the view. They’re watching the road. Somebody should deal with them.', loyal: 'It’s our road past the {where}. My mother laid half of it. I want it back.',
  },
  courier: {
    warm: 'This is for someone I’ve never met, on world {seed}. I had a feeling they could do with a letter.', greedy: 'World {seed}. Hand it to the first person you meet. It’s a bill. It’s a very polite bill.', proud: 'This is my reply to world {seed}. They wrote first. I want that understood.', timid: 'I’ve written to world {seed}. They needn’t write back. But if they want to, well. If they do.',
    curious: 'I’ve got eleven questions for whoever opens the door in world {seed}. I’ve left spaces for the answers.', bitter: 'Here’s a letter for world {seed}. It’s forty pages. It was sixty before I took the rude bits out.', devout: 'Take this to world {seed}. It says we’re thinking of them. We are, every evening, about seven.', joker: 'This is the first half of a joke. Take it to {seed}. If they’re any good, you’ll come back with the other half.',
    paranoid: 'World {seed}, whoever answers. If they ask who sent you, that’s the right one. If they don’t ask, also right.', loyal: 'We were in the same crew, until there were a lot of doors. I think one of us got out on {seed}. Take this.',
  },
  thief: {
    warm: 'Somebody’s taken the winter fund. Three people had keys. Whoever it was must feel dreadful. Find out, would you?', greedy: 'The winter fund’s gone. It wasn’t me, but people keep looking at me. There were three keys.', proud: 'The fund’s been taken from MY box with MY lock. Three people had keys. I want a name.', timid: 'The money’s gone. You’re the first I’ve told. There are three keys, and I like all three people.',
    curious: 'Locked box, missing money, three keys. I’ve been awake two days. It’s marvellous. Find out who did it!', bitter: 'Of course somebody took it. It was there to take. There are three keys. Go on, act surprised.', devout: 'What went in the box was given. What’s missing was taken. Three people held keys. I’ve prayed, and now I’m asking.', joker: 'Three keys, one box, no money. It sounds like a joke, but I can’t find the end of it.',
    paranoid: 'Three keys. I said two was too many. I SAID. Find out which one, and don’t tip off the other two.', loyal: 'I’d have trusted all three with my life. It turns out it’s only the money I was wrong about. Find out who.',
  },
};
export const JOB_DONE: Record<Trait, string[]> = {
  warm: ['Oh, you’re a love. Sit down. You’re not leaving until you’ve eaten something.', 'I told everybody you would. I’ve been unbearable about it.'], greedy: ['Good. I’ve counted it twice, and I’m paying you before I change my mind.', 'I’d have charged me more than that. I’m telling you as a friend.'], proud: ['Adequate. That’s high praise from me. Ask anyone.', 'I’d have done it just as well. It would only have taken me longer.'], timid: ['You did it! I had a speech ready in case you hadn’t. It was a kind one.', 'Thank you. I’m going indoors to be very pleased.'],
  curious: ['And? What was it LIKE?', 'I’ve written down the time you got back. I don’t know why yet.'], bitter: ['Huh. You came back.', 'I’d told everybody you wouldn’t. Now I’ve got to go round and tell them again.'], devout: ['I asked for help. I didn’t expect help with hair like that.', 'I’ll mention your name in my prayers tonight. I pray quite loudly.'], joker: ['You’ve ruined it. I had a very good joke ready about you failing.', 'So THAT’S what it looks like when somebody actually does something.'],
  paranoid: ['Were you followed? You were followed by ME. I was very good at it.', 'Fine. Good. You’re off my list. It’s a short list to get off.'], loyal: ['That’s a favour I owe you. I keep them all written down.', 'You said you would, and then you did. You’d be amazed how rare that is.'],
};
/** Something to eat (always one of it), or something to cook with. */
export const JOB_COOK: Record<'dish' | 'crop', string[]> = {
  dish: ['I haven’t had {item} since I was nine. I don’t know what’s in it, but I remember that kitchen.', 'It’s her birthday, and I can’t cook. I’ve proved it. If somebody turned up with {item}…', 'The doctor says rest. I say {item}. The doctor isn’t here.'],
  crop: ['I want to plant a row of something. Could you find me some {item}? {n} would do to start.', 'I’ve got everything for a nice supper except {item}. I need {n}. Without {them}, it’s just a shopping list.', '{many}, please. They grow wild in some places, and people walk right past.'],
};
/** What turns out to be the matter, once you’ve got nearly all the way through. */
export const TWIST = {
  half: { ask: ['This is more than I need. Look at it all. Take half to {who}. Don’t say I sent you. All right, say I did.', 'Hold on. {who} asked me for the same thing last week, and I laughed. Would you take them this?'], title: 'The other half', goal: 'Take half to {who}', got: ['From them? For me? They LAUGHED at me.', 'I am not going to cry. It’s very nice of them. I’m going to go and stand over there.'] },
  last: ['That’s all of them, except whatever they were all running away from.', 'Turns out those were the small ones.'],
  refuse: { say: ['No. I won’t take it. Tell them it’s nine years too late.', 'I know what that is. I don’t want it. I wanted it back when it would have done some good.'], a: 'You keep it, then', b: 'Leave it on the step', c: '“They tied it twice”', ra: 'Tell them I looked at it. You can tell them that much.', rb: 'I’ll only trip over it. …Leave it, then. Not there. There.', rc: 'Twice? …They never could tie a decent knot. Give it here.' },
  read: { ask: 'The keepsake has come open. There’s a message inside.', a: 'Shut it', b: 'Read it', line: ['“If I haven’t come back, I’ve gone to world {seed}. I did mean to tell you.”', '“For when you find this: {seed}. The door’s on the latch.”'], yes: 'You opened it. …Did you read it? No, don’t tell me. Was it a number? I thought it would be a number.', no: 'You didn’t peek? I’d have peeked.' },
  reply: ['They wrote back on your own paper, because it was closest. It smells of someone else’s house.', 'There’s a pressed flower inside. You don’t know what kind. Neither did they, and they say so.'],
  toll: { ask: 'Hidden under the bedding is a box of everyone’s toll money, sorted by who it was taken from.', a: 'Hand the box over', b: 'Hand it over, minus a bit', c: 'Say nothing about it', ra: 'It’s got my name on it. It’s got everybody’s name on it. I’ll take it round tonight.', rb: 'That’s not all of it, is it? It’s most of it. I’ll say thank you, and we’ll both know.', rc: 'No sign of the money, then? No. I suppose there wouldn’t be.' },
};
export type Twist = keyof typeof TWIST;
