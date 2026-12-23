// What people say when they've all got the radio on. Most of it's about you, and none of it's to you.
import type * as S from '../game/state.ts';

type Save = S.Save;
const q = (s: Save) => s.story;
/** Somebody with a name, and what they'd say if they were asked how they know you. Nothing if there's nothing they could truthfully say. */
export const KNOWS: Record<string, (s: Save) => string | undefined> = {
  '3:ilse': (s) => (!q(s).boiler ? undefined : q(s).fuel === 'own' ? 'They mended my boiler, and then argued with me about the fuel. I’d happily go through both again.' : 'They mended my boiler. I’d been talking to it for weeks. It’s stopped answering back, which is an improvement.'),
  '3:pip': (s) => (q(s).pipSorry ? 'They said SORRY to me. Grown-ups never do. I’ve told everybody.' : q(s).pipHow === 'fear' ? 'They frightened me once. I always tell people that part first, and then I tell them the rest.' : 'I met them FIRST, before any of you. I was out in the snow.'),
  '3:bram': (s) => (q(s).bramEmber === 'theft' ? 'That one took the ember right off my table. I’ve counted my spoons since. All still there, mind.' : q(s).fuel === 'ice' ? 'Went out on the north ice for us, after I’d told them not to. Nobody ever listens to me, thank goodness.' : q(s).fuel === 'own' ? 'Stuck up for me once, out loud, in front of people. I still don’t know what to do with that.' : q(s).fuel ? 'We had words about the fuel. I’ve had words with everybody. That one came back for more.' : undefined),
  '3:edda': (s) => (s.worlds[3]?.people.bram?.dead ? undefined : 'My husband says he can’t be doing with them. Then he put up a coat hook for them.'),
  '3:runa': () => 'They walk like a cow on gravel. You can hear them three valleys off. I listen out for it.',
  '3:osk': () => 'Their hands are always cold and they won’t be told. I’m knitting at them.',
  '3:linnea': () => 'I say their name at evening prayers. I had to ask somebody how to spell it.',
  '3:warrick': () => 'I always check who’s at the ring before I say hello. It’s always them. I still check.',
  '3:tam': () => 'There’s a fellow living in our wall. He says hello to them, in knocks.',
  '47:vance': (s) => (q(s).vanceDead ? undefined : 'They owe me for a harbour. I have it in writing. I don’t know why I haven’t sent the bill.'),
  '47:sable': (s) => (q(s).sable ? 'I used to look behind me every ten steps. Then one day I had someone walking beside me, making all that noise.' : undefined),
  '47:ruk': (s) => (q(s).vanceDead ? 'I used to guard a door. Now I’ve got a bean patch. It needs guarding too, but gently.' : 'I’m not supposed to be on here. If anyone asks, I’m a door.'),
  '47:wick': () => 'There’s a fish I want to tell them about. I’m saving the story. The fish gets bigger.',
  '112:oom': (s) => ({ third: 'We were a choir and half a choir. Then they got us all singing the same song.', thessaly: 'I haven’t forgiven them. The singing’s better now, and I haven’t forgiven them for that either.', oom: 'They took my side. Later I found I’d only been half right. They came back to us anyway.' }[String(q(s).choir)]),
  '112:thessaly': (s) => (q(s).choir === 'oom' ? 'I save my breath these days, but I’m spending a bit of it on this.' : 'They hum when they’re thinking, a quarter-tone flat. I’ve written it down. I like it flat.'),
  '112:sporrel': (s) => (q(s).choir === 'third' || q(s).choir === 'thessaly' ? 'I’VE GOT A TOP NOTE. Do you want to hear it? Everybody stand back.' : undefined),
  '2600:juno': () => 'I’ve checked them against my records eleven times. They are who they say they are. I’ve stopped checking. That was twelve.',
  '2600:index': () => 'They are filed under PERSONS, GOOD. There is a cross-reference under MUD.',
  '-2:nine': () => 'I opened a file on them. It is the only file I have ever taken home.',
  '-2:ixi': () => 'I had a look at them under the strong lens. They’re fine. One eye is still making up its mind.',
  '-2:skiv': () => 'Best customer I’ve got. Never once counted the screws. Nobody tell them to.',
  '-2:ladle': () => 'They always finish the bowl. That’s all I’ll say. I could go on saying it for hours.',
  '-2:magda': () => 'They grip things too tight. I’ve told them. You can hear it in the way they knock.',
  '-2:kesh': () => 'I’ve tried charging them double. I can’t bring myself to do it any more. Terrible for business.',
  '-2:ott': (s) => (Object.values(s.hunts ?? {}).some((r) => r.done) ? 'They actually go and check whether a story is true. Nobody ever has before. You should see the paperwork.' : 'I don’t do small talk. I’ve been doing some.'),
  '-2:wendel': () => 'I always ask if their door leads to the sea, and they always have to say no. I’m looking for one ship, and they feel bad EVERY time.',
  '-2:prill': () => 'I’ve been to more worlds than they have. No, I haven’t. Don’t tell them I said that.',
  '-2:teodor': () => 'They’re in my dictionary. Under C, for crumbs.',
  '-2:yun': () => 'I’ve put a lamp in my window, a cool one. That’s in case they’re late.',
  '-2:corin': (s) => (s.myst?.corin?.done ? 'It’s just gone quarter past, everybody! I do love being able to say that.' : undefined),
  '-2:nela': (s) => (s.myst?.light?.done === 'home' ? 'The ship’s in. I still light the lamp, for whoever’s next.' : undefined),
  '-2:otheryou': (s) => (s.myst?.other?.done === 'together' ? 'My name’s {n} too. It’s a long story. We went and threw a ball.' : undefined),
  '-2:quill': (s) => (s.hunts?.quill?.done === 'paid' ? 'They caught me selling a world I didn’t own. I’ve given all the money back. …Would anyone like a bridge?' : undefined),
  '-2:gale': (s) => (s.hunts?.gale?.done === 'one' ? 'They let me keep the one drizzle. My mother’s got it in the front room.' : undefined),
  '-2:sabine': (s) => (s.hunts?.sabine?.done === 'taken' ? 'They turned me in. I’d have done the same, and I’ve told them so. Loudly.' : s.hunts?.sabine?.done ? 'I’ve got a gun like theirs. I thought mine was the only one. I was put out, and then I wasn’t.' : undefined),
  '-2:lf_orrin': (s) => ({ both: 'I’ve got half a house, with someone living in the other half. It was that or a whole one on my own.', orrin: 'I got my house back. The shelves are better than when I left. I haven’t mentioned it.', theirs: 'I’m in a tent. It’s a good tent. They always come and look in.' }[life(s, 'taken') ?? '']),
  '-2:lf_tam': (s) => (life(s, 'hour') === 'post' ? 'I’m the eldest AND the youngest. They measured us against a door.' : life(s, 'hour') ? 'I only went out for bread. I’ve GOT the bread. What’s everybody else got?' : undefined),
  '-2:lf_wick': (s) => ({ in: 'I’ve got a feeling about tonight, a good one. I’m not used to those.', lamp: 'I’m only listening. I’m out by the fence. Don’t mind me.' }[life(s, 'edge') ?? '']),
  '-2:lf_fitch': (s) => (life(s, 'raiders') === 'stay' ? 'I’m on night watch. It’s quiet. I’ve counted all the pans.' : undefined),
};
const life = (s: Save, id: string): string | undefined => Object.values(s.lives ?? {}).find((r) => r.id === id && r.end)?.end;

/** Two people with something to say to each other, if they're both on. The first is `a`. */
export const PAIRS: { a: string; b: string; if?: (s: Save) => boolean; t: string[] }[] = [
  { a: '3:osk', b: '3:pip', t: ['It’s past your bedtime, Pip.', 'It isn’t bedtime EVERYWHERE, Gran.'] },
  { a: '-2:eleven', b: '-2:marn', if: (s) => s.hunts?.eleven?.done === 'free', t: ['I’VE GOT A CHAIR.', 'Eleven has a chair now, a big one. I was wrong about nearly everything, and then I bought a chair.'] },
  { a: '-2:teague', b: '-2:ott', if: (s) => s.hunts?.teague?.done === 'ott', t: ['I was going to stay lost. Then somebody turned up and mentioned a photograph.', 'I’ve moved the photograph.', 'He’s moved it to where I can see it.'] },
  { a: '-2:aurel', b: '-2:bettany', if: (s) => s.myst?.post?.done === 'met', t: ['They carried all our letters for us. Is two of us too many?', 'It’s one too many. Hello, everybody.'] },
  { a: '-2:tolland', b: '-2:nela', if: (s) => s.myst?.light?.done === 'home', t: ['I was thirty-one years late, and she’d kept my tea warm.', 'It wasn’t the same tea.', 'She’s only just told me.'] },
  { a: '-2:hob', b: '-2:dorrit', if: (s) => s.hunts?.vane?.done === 'met', t: ['It’s half past four somewhere.', 'It’s always half past four somewhere, Hob.'] },
];
/** Somebody in a town that had a story of its own: by the story, the part and how it came out. {d} is what the hall is called. */
export const LIVED: Record<string, string> = {
  'half:a:own': 'I popped next door to finish a sentence. That was weeks ago. We’re nowhere near the end.', 'half:a:said': 'I told next door it was too quiet at home. It isn’t now.', 'half:b:own': 'I put two cups out in the evening. I don’t say why.', 'half:b:said': 'I put two cups out in the evening. I don’t say why.',
  'clocks:d:told': 'They told everybody I was the one with the blankets. I’ve got eleven blankets now.', 'clocks:d:draw': 'They said it was a draw. It wasn’t a draw, and we both know it.',
  'taken:a:both': 'There’s two of us in my house, with one opinion each. That was their doing.', 'taken:a:orrin': 'I gave someone their house back, and I got to keep my neighbours. It comes out about even.', 'taken:a:theirs': 'I kept the house. There’s a tent I look at every morning. They said it, and I let them.',
  'hour:a:post': 'My big sister’s nine. They were ever so calm about it.', 'hour:a:told': 'My big sister’s nine. They were ever so calm about it.',
  'edge:a:in': 'We had someone who wouldn’t come in. They went and walked in with them, and then there was soup.',
  'hall:a:kitchen': 'We’ve got a kitchen called {d}. They picked the name, and it’s grown on us.', 'hall:a:school': 'We’ve got a school called {d}. They picked the name, and we all had to learn to spell it.', 'hall:a:dance': 'We’ve got somewhere to dance called {d}. They picked the name. I’ve hurt my knee.',
  'swing:b:wall': 'There’s a swing outside. I voted against it. I’d like that struck from the record.', 'swing:b:road': 'There’s a swing by the road. I voted against it. I’d like that struck from the record.',
  'mast:a:heard': 'I’ve put up a very tall wire. I’ve been listening to some of you for WEEKS. Hello!',
  'letter:a:sent': 'I wrote to a light on a hill, and they delivered it for me. It turned out to be someone’s stairs.', 'letter:b2:sent': 'I leave a lamp on over the stairs. I’ve started getting letters about it.',
  'nest:a:left': 'There’s something as big as a church sitting on our bucket. They told us to leave it be. It’s been lovely.', 'nest:a:dead': 'They killed a creature for us because we asked. I wish we’d asked for something else.',
  'raiders:a:stay': 'Our night watchman used to rob us. They stood there while we thought it over. So we thought it over.', 'raiders:a:go': 'We keep the porch light on for someone who used to rob us. Nobody’s come yet. We can wait.',
  'step:b:out': 'They sat down outside my house and talked about sugar until I came out. I only came out to complain.',
};
/** Two towns that had one story between them. */
export const LIVED2: Record<string, string[]> = { counting: ['One.', 'Two.', '…Hello, you.', 'Hello.'], game: ['It’s your move.', 'I KNOW it’s my move.', 'I’m only saying.'] };

/** Everybody else, by the truest thing there is to say. Each gets used once in an evening. */
export const HOW: Record<'killed' | 'scared' | 'cross' | 'sided' | 'middle' | 'done' | 'failed' | 'anchor' | 'gift' | 'raid' | 'big' | 'lit' | 'close' | 'met', string[]> = {
  killed: ['We lost someone here, and they were the one who did it. I’m not hanging up. I just want that said.'],
  scared: ['I know them. I’d rather not say how. …I did pick up, though.', 'They frightened me once. I nearly didn’t answer. I’ve got a blanket round me.'],
  cross: ['They took the other side against me. I was right. It’s a nice clear line, though.', 'I’m not speaking to them. This doesn’t count as speaking to them.'],
  sided: ['They said I was right. I’ve been trying to deserve it ever since. It’s exhausting.', 'They took my side. I’d like it noted that I was also right.'],
  middle: ['Two of us here had been falling out for a year. They stood in the middle until we both ran out of words.', 'They found out what we were really arguing about. It wasn’t what we were arguing about.'],
  done: ['I asked for a hand and I got two.', 'They did a job for me and wouldn’t be thanked, so I’m telling all of you instead.', 'I gave them a job nobody else would touch. I wouldn’t have touched it.', 'I asked them to do one thing. They did it, and they didn’t go on about it, like some people.', 'I had something that needed doing, and then I didn’t.', 'People always say they’ll see to it. I’d never met anyone who actually did.'],
  failed: ['I asked them for something and it didn’t come off. I’d still ask again.', 'What I asked them for didn’t work out. It was nice to have asked.'],
  anchor: ['I’m one of the people holding the line. We should have badges.', 'They rang and asked me to hold on, so I held on. I didn’t know what to. I’d do it again, and bring a chair.', 'They asked, “If I ring, will you answer?” Of course I’ll answer. It’s a telephone.', 'I promised I’d pick up. I’ve been sleeping in the hall ever since. I like the hall.'],
  gift: ['They gave me something for no reason. I looked for the reason. I even took the back off it.', 'They brought me a present when it wasn’t my birthday. It’s felt a bit like my birthday ever since.', 'They gave me something, and I haven’t known what to do with my face since.'],
  raid: ['Raiders came, and they went and stood in the road. I’ve done a drawing.'],
  big: ['We had something enormous living past the last house, until they went for a walk out there. My gran still goes the long way round.'],
  lit: ['It was quiet here so long I thought I was the problem. Then there was all this noise in the square, and it was them.', 'They switched our lights on. Nobody’s turned one off since.', 'I came out to see who was making the racket, and so did everyone. I’d forgotten how many of us there are.', 'It was dark here, and then there was someone standing in the middle of it with a light, being very rude to the dark.', 'They stayed up all night in our square. I watched from upstairs. I should have taken something out to them.', 'By the time all the lights were on, they looked worse than we did.'],
  close: ['They ask how you are, and then they wait until you’ve told them.', 'I’ve told them things I haven’t told the cat.', 'They remember my name. You’d be surprised how much that counts.', 'They always come in looking as if they’re sorry about the door.', 'You get used to them turning up. I blame them for turning up so much.', 'I’ve got a chair that’s theirs. I haven’t told them. I just don’t let anyone else sit in it.'],
  met: ['I’ve only met them once or twice. I’ve told the story about forty times.', 'I haven’t got a story. They stopped and talked to me. That’s the story.', 'They said hello to me, and I’ve still got it.', 'We don’t get many people passing through. We got them.', 'I’d know that coat anywhere. Now I wave at every coat.'],
};
/** Somebody at the Citadel, if you were the one who stayed behind and he wasn't. */
export const HIM = ['I’m not going to give a name. It’s the same as someone else’s on here, and it would only cause trouble.', 'It is in the file.'];

/** How it starts, the first time. Letters are different people, and P is whoever counts. */
export const OPEN: string[][] = [
  ['A:Hello? Sorry, I was trying to get next door.', 'B:This is next door.', 'A:…Next door to who?'],
  ['C:How many of us are on here?', 'D:Four.', 'E:Five.', 'F:Six. Evening, all.', 'P:Seven! Eight! NINE! I can do this all night.'],
  ['G:Who gave you this number?', 'H:Nobody. I only picked it up to dust it.', 'G:Same here.'],
  ['B:Has anybody else got a friend with a portal gun? Mud up to here?', 'A:Oh, THEM.', 'D:You know {n}?', 'E:Hang on. How do YOU know {n}?', 'F:One at a time!'],
];
/** How it starts when it's happened before. */
export const AGAIN: string[][] = [['A:Is it that time already?', 'B:It’s always that time somewhere.'], ['C:Who’s on tonight?', 'D:I am.', 'E:I am.', 'P:EVERYBODY is.']];
/** Things people say to each other when they've got nothing to say. Any of them, from anywhere. */
export const SMALL: string[][] = [
  ['A:What’s the weather doing?', 'B:Which one?'], ['A:Is anybody else’s kettle on?', 'B:Mine is.', 'C:Mine is.', 'A:I’ve never felt so close to anybody.'], ['A:What d’you call the end bit of the bread?', 'A:I’ve never felt so close to anybody.', 'C:The nobby.', 'A:The WHAT?'],
  ['A:Does anybody know how to get candle wax out of a hat?', 'B:Whose hat?', 'A:It doesn’t matter whose hat.'], ['A:I’ve got four spare chairs here.', 'B:I’ve got nine people and three chairs.', 'A:Where are you?', 'B:I don’t think it’s walkable.'],
  ['A:Somebody’s breathing.', 'B:That’s the dog.', 'A:Whose dog?', 'B:I don’t know. It was there when I picked up.'], ['A:What time is it there?', 'B:Tuesday.'], ['A:I’ve got to go. My dinner’s on fire.', 'B:Off you go, then.', 'A:…It’ll be all right for another minute.'],
  ['A:Was it dark, where you are?', 'B:It was. Was yours?', 'A:It was.', 'B:Not now, though.', 'A:No. Not now.'], ['A:I’ve never talked to anybody from another universe before.', 'B:You’ve talked to {n}.', 'A:They don’t count. They’re from round here.'],
  ['A:D’you think they’ve eaten?', 'B:They never have.', 'C:I’ll put some by.', 'D:I’ve put some by.'], ['A:My turn to wash up.', 'B:It was your turn last night.', 'A:You weren’t even here last night!', 'B:No, but I know your sort.'],
  ['A:Say something in your language.', 'B:This is my language.', 'A:It’s lovely.'], ['A:Are we allowed to be on here?', 'B:Who’d stop us?', 'A:I don’t know. I’ve never not been stopped before.'],
];
/** Near the end of it. The second one's for when you've already said hello. */
export const LISTEN: [string[], string[]] = [
  ['A:D’you think they can hear us?', 'B:They’ll be standing in the middle of the room with their mouth open.', 'C:Leave them be. They’d only say it was nothing.', 'D:It wasn’t nothing.'],
  ['A:They’ve gone quiet.', 'B:They’re listening.', 'C:They’ll say it was nothing, you know. If you ask them.', 'D:It wasn’t nothing.'],
];
/** When you say hello. */
export const YOU = ['Hello. It’s me.', 'Hello! Who’s me?', 'It’s THEM!', 'How long have you been standing there?', 'Have you eaten?', 'They’ve gone red. I can hear it.'];

// ---- somebody new -----------------------------------------------------------------------------------------------------------
export const NEW = ['Hello?', 'Is anybody there?', '(Two taps. Whoever it is, they’re checking the thing is on.)'];
export const REPLY = { say: 'Hello. We’re here.', tap: '(You tap once.)', them: 'Hello! Yes. We’re here. We’re all here.' };
export const BACK = { say: '…Is that a person?', tap: '…Was that a yes?', them: 'Oh.' };
export const ALL = ['HELLO!', 'Yes! Hello!', 'WE’RE HERE!', 'Evening!', 'Hello from {t}!', 'Hello, you.', 'Hello! Can you hear us?', 'Hello from {t}!', 'HELLO! Sorry. Was that too loud?'];
/** N is them. {c} is how many of you there are. `you` is whether it was you who answered. */
export const THEN = (you: boolean, dog: boolean): string[] => ['N:How many of you ARE there?', `P:{c}! ${dog ? 'And a dog! ' : ''}So far!`, 'N:We thought it was only us.', 'A:Everybody thinks that.', 'B:Is it dark where you are?', 'N:A bit.', 'C:Put something in the window. Somebody will come.', 'N:Who?', you ? 'D:The one who answered.' : 'D:You’ll know them. Look for mud.', 'N:…We’d better put the kettle on.'];
/** The next time, if somebody did. */
export const LITNOW = ['N:It’s us! We’ve got the light on!', 'A:We said somebody’d come!', 'N:There was a lot of mud.'];
/** The next time, if nobody has yet. */
export const NOTYET = ['N:Nobody’s come yet. It’s all right. It’s nice just having it on.', 'A:They’ll come.'];

// ---- and goodnight -----------------------------------------------------------------------------------------------------------
export const NIGHT: string[][] = [
  ['A:Well. Goodnight, all.', 'B:Goodnight.', 'C:Goodnight!', 'D:Goodnight, whoever you are.'], ['E:Don’t hang up. Just put it down on the side.', 'F:I’m leaving mine on the windowsill.'], ['G:Night, {n}.', 'H:Night, {n}.'],
  ['A:Is somebody snoring?', 'B:It’s only me.'], ['C:I’ll be here, if anybody wakes up.', 'D:So will I.'], ['E:Leave a light on.', 'F:Which one?', 'E:All of them.'],
];
/** Long after. One at a time, with a good gap. */
export const LATE: string[][] = [['A:…Are you still there?', 'B:Mm.'], ['A:I can hear rain. Is that yours?', 'B:It’s mine. You can have it.'], ['A:Goodnight.', 'B:You said that.', 'A:I liked it.'], ['A:What are you looking at?', 'B:The light in the window. You?', 'A:Same.'], ['A:…', 'B:…', 'A:Nice, this.'], ['A:You were talking in your sleep.', 'B:What did I say?', 'A:“Come in, come in.”']];
/** From the other side of a door. */
export const DOOR = { taps: '(Two taps. They’re not on any of the lines.)', back: '(You tap once.)', after: '(Something big lies down again.)' };
export const GAP = '(There’s a gap, about as long as one person not saying anything. Then somebody asks what’s for breakfast.)';

// ---- the room ---------------------------------------------------------------------------------------------------------------
export const BITS = ['two sugars', 'no, LEFT', 'and I said', 'on the windowsill', 'is that your dog?', 'ha!', 'same here', 'still warm', 'come in, come in', 'in the rain', 'who’s this?', 'with jam', 'say it again', 'up the hill', 'all of us', 'you’re joking', 'how’s your mother?', 'left it on the step', 'it’s only me', 'mind the cat', 'nearly done', 'can you hear me?', 'yes!', 'a blue one'];
export const DAYHINT = 'There’s something on the radio underneath the football. It will come through better after dark.';
export const DUSK = 'The radio’s on. It isn’t the football.';
/** What anybody who's in says, by when. `*` is whoever hasn't got a line of their own. */
export const INDOORS: Record<'start' | 'pip' | 'late', Record<string, string>> = {
  start: { dot: 'Ooh. Who’s that? I like the sound of that one.', greyman: 'Could we have it up a bit?', runa: 'I can hear a river. No, that’s somebody’s bath.', sable: 'Nobody’s whispering. Listen to that.', thessaly: 'They’re all in different keys. Nobody touch it.', juno: 'I should be recording this.', '*': 'That can’t all be coming from one radio.' },
  pip: { dot: 'First to meet them, is he? I’ve got a KEY.' },
  late: { dot: 'I’m going to need the big pot.', greyman: 'I had one of these radios. I never once rang in.', runa: 'Leave it on. It’s a good noise to fall asleep to.', sable: 'If anyone asks, I’ve got something in my eye.', thessaly: 'There! Did you hear that? They all breathed in together.', juno: 'I didn’t record it. I’ll just have to remember it.', '*': 'Leave it on.' },
};
/** What's on, on other days, once you know who listens. */
export const RADIO_AFTER = ['It’s the football. Halfway through, somebody says good evening to you by name.', 'A woman is reading out other people’s shopping lists. Now and then someone rings in to say they’ve got that, does anyone want theirs.'];
export const LOGGED = 'Everybody was on the radio at once. Someone new asked if anybody was there, and {c} people said yes.';
