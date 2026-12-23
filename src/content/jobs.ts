// The same seven sorts of trouble, asked for by ten sorts of people. {n} {item} {who} {where} {seed} are filled in.
import type { Trait } from './voices.ts';

type Kind = 'fetch' | 'hunt' | 'deliver' | 'find' | 'clear' | 'courier' | 'thief';
export const JOB_ASK: Record<Kind, Record<Trait, string>> = {
  fetch: {
    warm: 'It’s for next door, really. They won’t say they’ve run out of {item}. Could you find me {n}, and I’ll leave it on their step?', greedy: '{item}. {n} of it. I’ve got a buyer at noon and nothing on the shelf but a sign that says BACK SOON.', proud: 'I don’t need help. I need {item}, {n} of it. It isn’t the same thing.', timid: 'You can say no. It’s only {item}. {n}, if that isn’t too many. Is that too many?',
    curious: 'What happens if you put {n} lots of {item} in one bucket? You see? You want to know as well.', bitter: 'I asked my brother for {item}. {n}. In spring. I’m asking you, now.', devout: 'The bowl should have {n} of {item} in it. It’s had a turnip in it since autumn. I don’t think anybody’s fooled.', joker: 'Bring me {n} of {item} and I’ll tell you what it’s for. Don’t, and I’ll tell you anyway. I’m terrible at this.',
    paranoid: 'I need {item}. {n}. Don’t bring it all at once. Don’t say who it’s for. If anybody asks, it’s soup.', loyal: 'My captain always kept {n} of {item} by the door. She’s been gone four years. I’m down to one.',
  },
  hunt: {
    warm: 'The children have to pass them to get to school. {item}. If there were {n} fewer I’d sleep.', greedy: 'Every {item} out there’s costing me money. {n} of them gone and I’ll split what I save. Not evenly.', proud: 'I’ve killed bigger. I’ve a bad knee, this month. {n} of them. {item}. Tell people I helped.', timid: 'They look in at the window. {item}. I’ve counted {n}. I’ve counted them a lot.',
    curious: 'Do you know what {item} do when there are {n} fewer of them? Nor do I! I’ve got a chart ready.', bitter: '{item} had my best coat, with my dinner in it. {n} of them. I don’t need the coat back.', devout: 'All things have their place. For {n} {item}, that place isn’t the graveyard.', joker: 'Knock knock. It’s {item}. It’s always {item}. Get rid of {n} for us and I’ll think of a better one.',
    paranoid: '{item}. {n}. They aren’t wandering about. They’re in a pattern. I’ve drawn it. Look. LOOK.', loyal: 'I said I’d keep the road open, so I’m keeping it open. {n} of them, {item}, and then I can say it’s kept.',
  },
  deliver: {
    warm: 'This is for {who}. It’s only cake. It’s mostly so somebody knocks on the door.', greedy: 'Take this to {who}. They’ve paid. They’ve paid TWICE. I’d like it to get there before they notice.', proud: 'Give this to {who}. You needn’t say it’s from me. It’s got my name on it, quite large.', timid: 'Could you give this to {who}? I’ve been as far as their gate. Eleven times.',
    curious: 'It’s for {who}. I haven’t looked. I’ve shaken it. If you hear it tick, count the ticks for me.', bitter: 'That’s {who}’s. It’s been in my house six years, being looked at. Take it away.', devout: 'For {who}. I’d have it go by hand. Some things ought to be carried.', joker: 'Take this to {who}, and whatever you do, watch their face when they open it. I want a drawing.',
    paranoid: 'For {who}. Go round the back. If anybody else answers, you’re selling brushes.', loyal: 'I promised I’d get this to {who}. I’m on watch until somebody says I’m not. You’ve got legs.',
  },
  find: {
    warm: 'She gave it to me by the {where}, and I dropped it by the {where}. Would you look? You’ve got a good looking-for-things face.', greedy: 'I’ve lost something by the {where}. It’s not worth anything. (It’s worth a bit.) Don’t have it valued.', proud: 'I didn’t lose it. I put it down, by the {where}, and somebody moved the ground.', timid: 'I know where it is. It’s by the {where}. I can see it from here, when it’s sunny. I just can’t go there.',
    curious: 'I buried something by the {where} to see if I’d forget where. It worked!', bitter: 'I threw it as far as I could, off the {where}. I’d like it back. Don’t ask.', devout: 'I’ve looked by the {where} every morning. I think I’m meant to ask somebody.', joker: 'Hot. Warm. Cold. Colder. That’s me, telling you where it is by the {where}. I’ve forgotten which way it goes.',
    paranoid: 'It fell out of my coat at the {where}. If you find it and it’s open, don’t read it. If it’s shut, don’t open it. If it’s gone, run.', loyal: 'It was his. I had it at the {where}, and then I didn’t. I’ve looked after it for eleven years, and I lost it in one afternoon.',
  },
  clear: {
    warm: 'They were nice boys, some of them. They can’t stay at the {where}, though. Not doing that.', greedy: 'They’re charging people to go past the {where}. I’d been going to do that.', proud: 'I told them I’d see them off the {where} myself. On Tuesday. It’s Thursday.', timid: 'I go the long way round. It’s nine miles. If they weren’t at the {where}, it’d be one.',
    curious: 'There are people living at the {where}, and they’ve got a kettle I can’t explain. Could you move them out, gently, or not?', bitter: 'They took my cart at the {where}. They said thank you. That’s the part I can’t stand.', devout: 'I went up to the {where} to talk to them about what they’d done. They took my shoes.', joker: 'There’s a gang at the {where}. They asked me for a joke instead of money, and then they took the money.',
    paranoid: 'Nobody sits at the {where} for the view. They’re watching the road. Somebody ought to watch them. Harder.', loyal: 'It’s our road past the {where}. My mother laid half of it. I want it back.',
  },
  courier: {
    warm: 'It’s to somebody I’ve never met, on seed {seed}. I had a feeling they could do with a letter.', greedy: 'Seed {seed}. Hand it to the first person you meet. It’s an invoice. It’s a very polite invoice.', proud: 'My reply to seed {seed}. They wrote first. I want that understood.', timid: 'I’ve written to seed {seed}. I’ve made it so they needn’t write back. If they do want to, though. If they do.',
    curious: 'I’ve got eleven questions for whoever answers the door on seed {seed}. I’ve left gaps.', bitter: 'There’s a letter for seed {seed}. It’s forty pages. I’ve taken out the rude ones. It was sixty.', devout: 'Take this to seed {seed}. It says we’re thinking of them. We are. Every evening, about seven.', joker: 'It’s the first half of a joke. Take it to {seed}. If they’re any good, you’ll come back with the other half.',
    paranoid: 'Seed {seed}. Whoever answers. If they ask who sent you, that’s the right one. If they don’t ask, that’s also the right one.', loyal: 'We were in the same crew. Then there were a lot of doors. I think one of them got out on {seed}. Take this.',
  },
  thief: {
    warm: 'Somebody’s had the winter fund. Three people had keys. Whoever it was, they’ll be feeling dreadful. Find out, would you?', greedy: 'The winter fund’s gone. It wasn’t me. People keep looking at me. There were three keys.', proud: 'The fund’s been taken, from MY box, with MY lock. Three people had keys. I want a name.', timid: 'The money’s gone. I haven’t told anyone. You’re the first. There are three keys and I like all three of them.',
    curious: 'The box was locked, the money’s gone, and there are three keys. I’ve been awake for two days. It’s marvellous. Find out who.', bitter: 'Of course somebody took it. It was there. There are three keys. Go on, be surprised.', devout: 'What was in the box was given. What’s missing was taken. Three people held a key. I’ve prayed, and now I’m asking.', joker: 'Three keys, one box, no money. It’s got the shape of a joke. I can’t find the end of it.',
    paranoid: 'Three keys. I said two was too many. I SAID. Find out which, and don’t let the other two know you know.', loyal: 'I’d have trusted all three of them with my life. It’s only the money I’d have been wrong about. Find out.',
  },
};
export const JOB_DONE: Record<Trait, string[]> = {
  warm: ['Oh, you’re a love. Sit down. You’re not going until you’ve had something.', 'I told everybody you would. I’ve been unbearable.'], greedy: ['Good. I’ve counted it twice, and I’m paying you before I change my mind.', 'I’d have charged more, myself. I’m telling you as a friend.'], proud: ['Adequate. That’s a high mark. Ask anyone.', 'I’d have done it just the same. I’d have been longer about it.'], timid: ['You did it. I’d got a whole speech ready in case you hadn’t. It was a kind one.', 'Thank you. I’m going to go and be very pleased, indoors.'],
  curious: ['And? What was it LIKE?', 'I’ve written down the time. I don’t know why yet.'], bitter: ['Huh. You came back.', 'I’d already told everybody you wouldn’t. Now I’ve got to go round again.'], devout: ['I asked for somebody. I hadn’t expected the hair.', 'I’ll say your name tonight. I say it fairly loudly.'], joker: ['You’ve ruined it. I had a very good bit about you failing.', 'So THAT’S what it looks like when somebody does something.'],
  paranoid: ['Were you followed? You were followed by ME. I was very good.', 'Fine. Good. You’re off the list. It’s a short list to be off.'], loyal: ['That’s one I owe you. I keep them all. I’ve got them written down.', 'You said you would, and then you did. You’d be amazed.'],
};
/** Something to eat, or something to cook with. {item} and {n}, again. */
export const JOB_COOK: Record<'dish' | 'crop', string[]> = {
  dish: ['I haven’t had {item} since I was nine. I don’t know what’s in it. I know what the kitchen looked like.', 'It’s her birthday, and I can’t cook. I’ve proved it. If somebody were to turn up with {item}…', 'The doctor says rest. I say {item}. The doctor’s not here.'],
  crop: ['I want to plant a row of something. {item}, if you can find it. {n} would do for a start.', 'I’ve got everything for a decent supper except {item}. I need {n}. So it’s not a supper, it’s a list.', '{item}, {n} of them. They grow wild, some places. People walk right past.'],
};
/** What turns out to be the matter, once you’ve got nearly all the way through. */
export const TWIST = {
  half: { ask: ['That’s more than I need. Look at it. Take half to {who}. Don’t say I sent you. All right, say I sent you.', 'Hold on. {who} asked me for the same thing last week, and I laughed. Would you take them this?'], title: 'The other half', goal: 'Take half to {who}', got: ['From them? For me? They LAUGHED at me.', 'I’m not going to cry. It’s very nice of them. I’m going to go and stand over there.'] },
  last: ['That’s all of them, except the one they were all running away from.', 'The others were small. You see that now.'],
  refuse: { say: ['No. I’m not taking it. You can tell them it’s nine years too late.', 'I know what this is. I don’t want it. I wanted it when it’d have been some use.'], a: 'You keep it, then', b: 'Leave it on the step', c: '“They tied it twice”', ra: 'Tell them I looked at it. You can tell them that.', rb: 'I’ll only fall over it. …Leave it, then. Not there. There.', rc: 'Twice? …They never could tie a knot. Give it here.' },
  read: { ask: 'It’s come open. There’s something written inside.', a: 'Shut it', b: 'Read it', line: ['“If I haven’t come back, I’ve gone to {seed}. I did mean to say.”', '“For when you find this. It’s {seed}. The door’s on the latch.”'], yes: 'It’s been opened. …Did you read it? No, don’t say. Was it a number? I thought it’d be a number.', no: 'You didn’t look. I’d have looked.' },
  reply: ['They wrote back, on the same paper, because it was closest. It smells of somebody else’s house.', 'There’s a pressed flower in it. You don’t know what sort. Neither did they, it says so.'],
  toll: { ask: 'There’s a box, under the bedding. It’s everybody’s toll money. It’s been sorted by whose it was.', a: 'Hand the box over', b: 'Mention it, minus a bit', c: 'Say nothing about a box', ra: 'It’s got my name in it. It’s got everybody’s name in it. I’ll take it round tonight.', rb: 'That’s not all of it. It’s most of it. I’m going to say thank you, and we’ll both know.', rc: 'No sign of the money, then? No. There wouldn’t be.' },
};
export type Twist = keyof typeof TWIST;
