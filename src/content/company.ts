// What the four of them have to say about where you take them, what you find there and what you do about it. And what they say to each other when you are home.
// Lines in brackets are what you see, not what they say. A condition is the whole of what a line takes for granted, so nothing here may mention anything its condition does not cover.
import type * as S from '../game/state.ts';
import type { WorldProfile } from '../world/profile.ts';

export const FOUR = ['runa', 'sable', 'thessaly', 'juno'] as const;
export type Four = (typeof FOUR)[number];
/** Something that has only just happened, while they were stood next to you. */
export type Happening = 'theft' | 'spare' | 'kill' | 'scrap' | 'lit' | 'raid' | 'guardian' | 'rob' | 'camp' | 'double' | 'ghost' | 'dispute' | 'star';
/** Everything a line is allowed to know. */
export interface Facts {
  s: S.Save; q: S.Save['story']; c: S.Companion;
  /** Where you both are. `room` is the part a building plays, when you are inside one. */
  home: boolean; seed: number; prof: WorldProfile | null; room: string;
  /** Who lives here, and how many of them are dead. */
  people: number; dead: number; feared: boolean;
  hour: number; dog: boolean; wet: boolean; radio: boolean; photos: number; lines: number;
  alive: (seed: number, id: string) => boolean;
  /** What just happened, for the ones that wait for something to. */
  x: string;
}
export interface Reply { t: string; say: string[]; rel?: number }
export interface Reaction {
  id: string; who: Four;
  /** Waits for this to happen. Without it, the condition only has to be true. */
  on?: Happening;
  /** Worth stopping for: they want a word, and will keep until you have a minute. The rest are said in passing. */
  word?: boolean;
  pri: number;
  /** Days before it can be said again. Without it, once is all there is. */
  every?: number;
  when: (f: Facts) => boolean;
  lines: string[] | ((f: Facts) => string[]);
  emote?: number; rel?: number; ask?: Reply[] | ((f: Facts) => Reply[]);
}

const HOLLOW = 3, CINDER = 47, CHOIR = 112, HALDEN = 808, ARCHIVE = 2600;
const out = (f: Facts) => !f.home && !f.room && !!f.prof, wild = (f: Facts) => out(f) && !f.prof!.authored, night = (f: Facts) => f.hour >= 20 || f.hour < 5;
const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];

// ---- what any of them might see, each in their own way ----------------------------------------------------------------
type Part = Pick<Reaction, 'lines' | 'ask' | 'emote'>;
interface Shared extends Omit<Reaction, 'id' | 'who' | 'lines' | 'ask' | 'emote'> { by: Record<Four, Part> }
const third = (f: Facts) => f.x.endsWith(':third');
const EVERYONE: Record<string, Shared> = {
  corin: { word: true, pri: 6, when: (f) => f.home && f.s.myst?.corin?.done === 'saved', by: {
    runa: { lines: ['That man with the watch gave up his years for other people. I’ve walked away from people so trouble would find me, not them.', 'It felt easier than staying. That’s how you can tell there’s something wrong with it.'], ask: [
      { t: '“Don’t ever do that to me.”', say: ['I won’t. I’ve seen you find your way back, and I’d never hear the end of it.'], rel: 3 },
      { t: '“Did it work, walking away?”', say: ['Well, I’m here and they’re not. I’ve never known if that counts.'] }] },
    sable: { lines: ['I bought your friend with the watch a drink. He told me the time and then thanked me for listening.', 'He keeps a list of everyone who’s sat with him since. I’m on it twice.'], ask: [
      { t: '“Are you pleased?”', say: ['I’ve been on a lot of lists. That’s the first one where nobody wanted money.'], rel: 2 },
      { t: '“He keeps lists?”', say: ['Names, not debts. I checked. Force of habit.'] }] },
    thessaly: { lines: ['Corin hums on the quarter hour now. Four notes, like a clock chiming. I don’t think he knows.', 'I’ve been joining in on the fifth.'], ask: [
      { t: '“Has he noticed?”', say: ['He stopped the first time and looked all round. Then he did it again, to see if I would.'], rel: 2 },
      { t: '“That’s kind of you.”', say: ['It’s only counting. Counting goes better with two.'] }] },
    juno: { lines: ['Corin let me read his notebook. He found the answer on the sixth line, then decided it was a fault with the watch.', 'I’ve got nine years of notes. I’ve been back through to see what I wrote off as faults.'], ask: [
      { t: '“Find anything?”', say: ['Most nights somebody left the corridor light on for me. I wrote it down as “wiring”.'], rel: 3 },
      { t: '“Don’t be hard on yourself.”', say: ['I’m not. I’m being thorough.'] }] },
  } },
  village: { word: true, pri: 6, when: (f) => f.home && !!f.s.myst?.village?.done, by: {
    runa: { lines: ['I had a wall of names like that village. I said them every night, after they were gone.', 'I used to say goodnight to it. It’s not mad. It’s just calling the roll.'], ask: [
      { t: '“Do you still?”', say: ['There are people in the house now, so I say goodnight to them. They answer.'], rel: 3 },
      { t: '“Who was on it?”', say: ['Ask me another day. But do ask me.'] }] },
    sable: { lines: ['Four towns with one name. Do you know what that means? Four lots of harbour tax.', 'She held a gate until everyone was through. I’ve been thinking about that. I’m usually first through.'], ask: [
      { t: '“You came back for us.”', say: ['Well, don’t spread it around.'], rel: 3 },
      { t: '“Somebody has to go first.”', say: ['That’s what I’ve always told myself. It sounded better when I was the one saying it.'] }] },
    thessaly: { lines: ['Those people said the same words together every day. My choir did that too. We called it a service.', 'It wasn’t the words that kept us together. It was that somebody might cough.'], ask: [
      { t: '“Did they?”', say: ['Prior Oom did, every single verse. I’d give a great deal to hear that cough.'], rel: 2 },
      { t: '“Those villagers never coughed.”', say: ['No. That’s how you can tell they weren’t really there.'] }] },
    juno: { lines: ['I read your notes on the shadows. It makes sense. A thing only remembered from the front would have no back.', 'I tried it with my mother’s kitchen. I can’t picture the wall that was behind me.'], ask: [
      { t: '“What’s on it?”', say: ['A clock, I think. I remember hearing it. I’m going to put a clock there.'], rel: 3 },
      { t: '“Is that a proper result?”', say: ['It’s one kitchen. I’d want at least five before I published.'] }] },
  } },
  lamp: { word: true, pri: 6, when: (f) => f.home && !!f.s.myst?.light?.done, by: {
    runa: { lines: ['Thirty-one years keeping one watch. I’ve seen people get a medal for one night.', 'Nobody came to relieve her. I’d like a word with somebody about that.'], ask: [
      { t: '“She didn’t want relieving.”', say: ['They never do. You send somebody anyway.'], rel: 2 },
      { t: '“She’s off duty now.”', say: ['Good. Did she sit down? Make sure she sits down.'] }] },
    sable: { lines: ['He waited outside that harbour thirty-one years because the light was out. I’ve sailed into harbours because it was out.', 'I’d like to think somebody was keeping one lit for me.'], ask: [
      { t: '“We leave the porch light on.”', say: ['I thought you’d just forgotten it.', 'That’s for me?'], rel: 4 },
      { t: '“You’d only have sailed past it.”', say: ['I’d have gone round twice first, to be sure.'] }] },
    thessaly: { lines: ['Short, short, long. I’ve been tapping it on the water pipes. A good tune, for one with no notes.', 'She signalled it for thirty-one years and he never heard. He was too busy singing as well.'], ask: [
      { t: '“They heard each other in the end.”', say: ['Yes. All it needed was somebody standing in the middle.'], rel: 2 },
      { t: '“Which pipes?”', say: ['The ones under the bath. Juno came in to see if I was drowning.'] }] },
    juno: { lines: ['Two instruments, both working perfectly for thirty-one years, and each one reading nothing.', 'I’d have closed that study. I’d have written “no signal”, and been so sure of it.'], ask: [
      { t: '“You never closed yours.”', say: ['Nine years. Mostly out of spite. I’m going to stop saying that. It wasn’t spite.'], rel: 3 },
      { t: '“How would you have tested it?”', say: ['You’d go over and knock on the door. That’s never in the method, and it ought to be.'] }] },
  } },
  other: { word: true, pri: 7, when: (f) => f.home && !!f.s.myst?.other?.done, by: {
    runa: { lines: ['I heard there’s a world where one of you got nine more years with her.', 'I won’t say anything. I’ll just sit here a while. Carry on with what you were doing.'], ask: [
      { t: 'Sit with her', say: ['There we are.'], rel: 4 },
      { t: '“I’m all right.”', say: ['I know. I’m still sitting here.'], rel: 1 }] },
    sable: { lines: ['So it comes down to a bit of wire. In one world she bites it, and in another she bites right through.', 'I’ve turned “what if” over a few times myself. I don’t recommend it.'], ask: [
      { t: '“What do you do instead?”', say: ['Play cards. Come on. I’ll let you watch me cheat.'], rel: 3 },
      { t: '“It wasn’t fair.”', say: ['No. It never got anywhere near fair.'] }] },
    thessaly: { lines: ['You’ve been quiet since you met them. It isn’t your usual quiet. This one hums.'], ask: [
      { t: '“They had her until she was old.”', say: ['And they still go out looking, one more street every time.', 'I don’t think any amount of time would be enough. I think that might be good news.'], rel: 3 },
      { t: '“I’ll hum about it later.”', say: ['I’ll leave you a gap.'], rel: 1 }] },
    juno: { lines: ['I was going to show you my numbers, how often she goes through the ring. I worked them all out.', 'Then I thought about how I’d want to be told something like that. So I made toast.'], ask: [
      { t: '“Thank you for the toast.”', say: ['It’s a bit burnt. I was thinking about something else.'], rel: 4 },
      { t: '“What’s the number?”', say: ['Small.', 'It’s very small. And it wasn’t anything you did with the wire. That’s in the numbers too.'], rel: 2 }] },
  } },
  ines: { word: true, pri: 6, when: (f) => f.home && !!f.s.myst?.ines?.done, by: {
    runa: { lines: ['The radio says it’ll be calm tonight. It says that every night.', 'I’ve started believing it, and I don’t like that. Turn it up.'], ask: [
      { t: 'Turn it up', say: ['That’s the one. That’s the one with the gran singing.'], rel: 3 },
      { t: '“It’s only a forecast.”', say: ['So is everything, until you go out in it.'] }] },
    sable: { lines: ['You mended a radio for a customer who isn’t born yet. How were you planning to send the bill?'], ask: [
      { t: '“She paid in advance.”', say: ['Three phone calls. That’s about right, actually. I’ve worked for less and enjoyed it less.'], rel: 2 },
      { t: '“It’s on the house.”', say: ['So was your number. It was on the back of the radio, in pencil. Very clever.'] }] },
    thessaly: { lines: ['There’s a gran on that radio who only sings the last word of every line. She’s always right.', 'I’ve been singing the rest of each line for her. She has no idea. It’s going very well.'], ask: [
      { t: '“She might hear you.”', say: ['Do you think so? Then I’d better practise my scales.'], rel: 3 },
      { t: '“You’re a bit flat.”', say: ['I’m matching her.'] }] },
    juno: { lines: ['Ines rang you because your number was on the radio. You wrote it there because she rang.', 'I’ve drawn it out four times. It’s a circle, and there’s nobody at the start of it.'], ask: [
      { t: '“Somebody picked up.”', say: ['That isn’t a start.', 'No. All right. It’ll do for one.'], rel: 3 },
      { t: '“Does it bother you?”', say: ['It’s the sort of thing that used to. I had a second biscuit instead.'] }] },
  } },
  post: { word: true, pri: 6, when: (f) => f.home && !!f.s.myst?.post?.done, by: {
    runa: { lines: ['Those two and their post box. I couldn’t do it. Same face, but it doesn’t know what you did on the bridge.', 'I’d still want to write. I’d probably tell it about the bridge.'], ask: [
      { t: '“Tell me about the bridge.”', say: ['It was raining, and I was very funny. You’ll have to take my word for it.'], rel: 4 },
      { t: '“They’re not trying to swap places.”', say: ['No, I saw that. It’s the only reason I’m not cross.'] }] },
    sable: { lines: ['Six years of letters, and each thought it was a con. I’d have thought so. I’d have asked what they wanted.', 'All they wanted was to know if the other one had eaten. That’s a terrible con.'], ask: [
      { t: '“Have you eaten?”', say: ['Oh, very good.', 'No. What is there?'], rel: 4 },
      { t: '“That con would work on you.”', say: ['It already has. Dot does it.'] }] },
    thessaly: { lines: ['I liked that they each remembered one thing wrong. Sing from memory and there’s always one note that’s yours.'], ask: [
      { t: '“Which note is yours?”', say: ['The one after the breath. Everyone’s told me it’s wrong. I’m keeping it.'], rel: 3 },
      { t: '“It was about a jumper.”', say: ['It very often is a jumper.'] }] },
    juno: { lines: ['I have a drawer of letters marked “not known at this address”. All to me, from other versions of me.', 'I’d thought it would be unscientific to answer them.'], ask: [
      { t: '“Answer one.”', say: ['I’ve started. “Dear Juno. Yes, all of it. Are you warm enough?”'], rel: 4 },
      { t: '“What did their letters say?”', say: ['Much the same as mine would. One of them has a cat.'] }] },
  } },
  sofa: { word: true, pri: 8, when: (f) => f.home && !!f.q.greyHome, by: {
    runa: { lines: ['The man on the sofa gets up at four and walks to the door. He doesn’t open it. Then he goes back to bed.', 'I leave my boots where he’d have to step over them. He does it very quietly.'], ask: [
      { t: '“Do you want him gone?”', say: ['No. I want to know where he is. That’s different.'] },
      { t: '“I don’t know what to do with him.”', say: ['Feed him. That’s what you do with anything that follows you home.'] }] },
    sable: { lines: ['I charge him a credit a night in rent. And he pays it.', 'He leaves it under the lantern where I’ll find it. I haven’t worked out what to do about that.'], ask: [
      { t: '“Keep it.”', say: ['I’m a smuggler. I have standards about whose money I take.'] },
      { t: '“Give it to Dot.”', say: ['For that bigger pot? All right. I’ve seen money go to worse places.'] }] },
    thessaly: { lines: ['He hums when he washes up, four notes. He stops the moment he notices.', 'It’s the start of a tune. I’ve left the rest of the line empty for him, beside the sink.'], ask: [
      { t: '“Do you know how it ends?”', say: ['No. I’m hoping he’ll get annoyed and tell me.'] },
      { t: '“I know it. I hum it too.”', say: ['Yes. You sing it a little sharper than he does.'] }] },
    juno: { lines: ['He reached for the light switch this morning. It isn’t on that side here. I’d just done exactly the same.', 'We both stood with a hand on a bare wall. Neither of us said anything. I went and put the kettle on.'], ask: [
      { t: '“Are you all right with him here?”', say: ['No. But leave him where he is.'] },
      { t: '“Have you given him your letters?”', say: ['Nine years of them. He’s asked if he can borrow a pencil.'] }] },
  } },
  ending: { word: true, pri: 9, when: (f) => f.home && !!f.q.ending && String(f.q.endCrew ?? '').split(',').includes(f.c.story ?? ''), by: {
    runa: { lines: (f) => ({ answered: ['You’re walking differently. I noticed on the step.', 'Same boots. But you’ve stopped looking over your shoulder.'], walk: ['You’ve had that tin of his addresses under your arm since you got in.', 'You don’t walk a trail that long in a day. You do one, you sleep, you do the next.'], stay: ['Four hundred and thirteen days. I cut a notch for each one. Look behind the coat pegs.', 'I ran out of crate. I had to start on the door.'] })[String(f.q.ending)]!, ask: (f) => ({ answered: [
      { t: '“Is that good?”', say: ['It’s loud. I’ll get used to it.'] }, { t: '“You never looked over your shoulder.”', say: ['No, I listened behind me. It’s quieter back there now.'] }], walk: [
      { t: '“Will you come with me?”', say: ['I’ve already greased my boots.'] }, { t: '“I think I’d like to do it alone.”', say: ['Then I’ll watch which way you go.'] }], stay: [
      { t: '“I counted the days too.”', say: ['(She looks at your hands.)', 'Then we’ll leave both counts up.'] }, { t: '“You waited for me.”', say: ['I’m a hunter. Waiting is most of the job.'] }] })[String(f.q.ending)]! },
    sable: { lines: (f) => ({ answered: ['Six lines, and every one of them held. Do you know what rope that strong costs?', 'I keep expecting somebody to send us the bill.'], walk: ['So Grey paid, in the end.', 'I had a whole speech ready about what he owed. Now I don’t know where to send it.'], stay: ['Four hundred and thirteen days. At Cinder Key rates, that’s a whole boat.', 'I kept a lantern lit for you. Don’t make anything of it. I’d already bought the oil.'] })[String(f.q.ending)]!, ask: (f) => ({ answered: [
      { t: '“Nobody’s going to send a bill.”', say: ['I know. That’s what’s making me nervous.'] }, { t: '“You can stop counting now.”', say: ['Never. But I’ll stop doing it out loud.'] }], walk: [
      { t: '“Say the speech to me.”', say: ['No. You’d only think some of it was meant for you.'] }, { t: '“Keep the speech.”', say: ['I’ll put it in my sea chest, with the other charts to places I’m not going.'] }], stay: [
      { t: '“Thank you for the lantern.”', say: ['I said don’t.'] }, { t: '“What do I owe you?”', say: ['A proper supper. Somewhere that floats.'] }] })[String(f.q.ending)]! },
    thessaly: { lines: (f) => ({ answered: ['Six voices, and not one of them came in on time.', 'I wrote it all down as music. I haven’t corrected a single note.'], walk: ['A low note has gone out of everything. Did you feel it stop? Like when a fridge stops humming.', 'He’s holding it in, on the other side. I’d like to write him a part.'], stay: ['I sang your line every night, so nobody would get used to the gap.', 'I was flat. I expect you can tell.'] })[String(f.q.ending)]!, ask: (f) => ({ answered: [
      { t: '“Can I hear the music?”', say: ['You have. You were the pause in the middle.'] }, { t: '“Is Biscuit in it?”', say: ['(She turns the page round. There’s already a line ruled for her.)', 'Two knocks. I know exactly where they go.'] }], walk: [
      { t: '“He’d hate having a part.”', say: ['Good. The music could do with some bite.'] }, { t: '“What would his part be?”', say: ['One long note, held. And then someone very far away answers it.'] }], stay: [
      { t: '“I think I heard you singing.”', say: ['You didn’t. But that’s kind.'] }, { t: '“How does my line go?”', say: ['It comes in late, mostly. You’ve no idea how glad I am that it came in.'] }] })[String(f.q.ending)]! },
    juno: { lines: (f) => ({ answered: ['Nothing went dark today. I’ve been through every reel twice.', 'I don’t know what people do with the rest of the day.'], walk: ['So Grey took the handle. I always wondered what he’d do if someone offered him a choice and waited.', 'I’d have liked to be asked too. I’d have said no. I’d still have liked it.'], stay: ['Every morning I switched on the recorder, said the date and asked if you were there.', 'Four hundred and thirteen times. I always left a space for you to answer.'] })[String(f.q.ending)]!, ask: (f) => ({ answered: [
      { t: '“People sit down.”', say: ['(She sits, and looks at the chair as though someone should have warned her.)', 'Is this it?'] }, { t: '“Start a new reel.”', say: ['Of what? People coming in. People putting the kettle on.', 'I’m going to need a lot more tape.'] }], walk: [
      { t: '“I’m sorry.”', say: ['Don’t be. It’s the first thing he’s ever done that I don’t have to check.'] }, { t: '“Do you want to see the tin?”', say: ['Read me the first one. The one with the bell.', 'I remember her.'] }], stay: [
      { t: '“I’m here.”', say: ['(She looks at the recorder. It’s still running.)', 'Thank you. That’s a good, clear copy.'] }, { t: '“Can I listen to the tapes?”', say: ['No. Yes. Not today.'] }] })[String(f.q.ending)]! },
  } },
  feared: { word: true, pri: 7, when: (f) => out(f) && f.feared && f.people > f.dead, by: {
    runa: { lines: ['Every door on this road was bolted as we came up it.', 'I know that hush. A wood goes like that when I walk in. But here it isn’t because of me.'], ask: [
      { t: '“I earned it.”', say: ['Then earn the other thing. It takes longer. Same boots, though.'] },
      { t: '“Let them be scared.”', say: ['A frightened thing either bites or runs away. You’d better find out which.'] }] },
    sable: { lines: ['I knew a man people crossed the road to avoid. Nice hat. Never paid for a drink.', 'He thought it was respect.'], ask: [
      { t: '“I’m not Vance.”', say: ['No. He never once asked me what I thought.'] },
      { t: '“How do I put it right?”', say: ['Turn up. Carry something heavy for somebody. Don’t mention it.', 'Do that until you’re bored of it. Then do it again.'] }] },
    thessaly: { lines: ['Somebody was singing in that house. I was about to join in on the next line.', 'Then they heard whose boots were outside.'], ask: [
      { t: '“I could go and say sorry.”', say: ['Say it through the door, and go away. Then come back and say it again.'] },
      { t: '“It’s only one town.”', say: ['Somebody once decided we were only a choir.'] }] },
    juno: { lines: ['I keep a drawer of notes on places that fell silent when he walked into them.', 'I’ve had to start one for you.'], ask: [
      { t: '“Write it down, then.”', say: ['I have. There’s space underneath for what happens next. I always leave a space.'] },
      { t: '“I’m not him.”', say: ['I know. I got to check your arms. Nobody in that town did.'] }] },
  } },
  kill: { on: 'kill', word: true, pri: 8, rel: -6, when: () => true, by: {
    runa: { lines: ['On the ridge, if you kill it, you carry it.', 'Did they have a name?'], ask: [
      { t: '“Yes. I’ll remember it.”', say: ['Say it again tonight. Then you can put it down.'], rel: 3 },
      { t: '“I didn’t ask.”', say: ['Then you’ll be carrying it for a long while.'] }] },
    sable: { lines: ['I knew a man who counted lives like that. Each one came cheaper than the last.', 'I’m still with you. I’m just telling you I saw the price.'], ask: [
      { t: '“It won’t get cheaper.”', say: ['Good. Hang on to the receipt.'], rel: 3 },
      { t: '“They’d have come after us.”', say: ['Maybe. He used to say that too.'] }] },
    thessaly: { lines: ['That was a voice. I’d already given it a line in the music.', 'I don’t know what to do with the line now.'], ask: [
      { t: '“Leave it empty.”', say: ['I will. You’ll hear the gap. That’s what it’s for.'], rel: 3 },
      { t: '“I had no choice.”', say: ['You had about four beats to find one.'] }] },
    juno: { lines: ['I’m going to ask you one question and write down your answer.', 'Did you know them?'], ask: [
      { t: '“A little.”', say: ['Then there are two of us who’ll remember them.'], rel: 3 },
      { t: '“No.”', say: ['He never did either. He always sounded so surprised about it.'] }] },
  } },
  again: { on: 'kill', pri: 5, every: 5, rel: -4, when: (f) => (f.s.said?.[`${f.c.story}.kill`] ?? 0) > 0, by: { runa: { lines: ['That’s one more to carry.'] }, sable: { lines: ['Told you it gets cheaper.'] }, thessaly: { lines: ['I’ll leave a line empty for them.'], emote: 45 }, juno: { lines: ['I’ll need another name for my notes.'] } } },
  theft: { on: 'theft', pri: 4, when: () => true, by: { runa: { lines: ['Put the lid back how you found it. You’ve left a thumbprint.'] }, sable: { lines: ['Nobody keeps the good stuff at eye height. Honestly, it’s like watching a child.'] }, thessaly: { lines: ['That lid squeaks. They’ll know someone’s been in it.'] }, juno: { lines: ['Tell me what was in there. I want it written down for when they ask.'] } } },
  spare: { on: 'spare', pri: 6, rel: 2, when: () => true, by: { runa: { lines: ['You left them a way out. Most people forget to.'] }, sable: { lines: ['They owe you, and you didn’t write it down. I like you for that.'] }, thessaly: { lines: ['You wrote in a rest. That’s the hardest thing to get right.'] }, juno: { lines: ['I kept his records for six years. I never once got to write that.'] } } },
  scrap: { on: 'scrap', pri: 5, when: () => true, by: { runa: { lines: ['It turned its head to you when you knelt down.'], emote: 45 }, sable: { lines: ['I’ve sold plenty of things that weren’t mine. None of them ever looked at me.'], emote: 45 }, thessaly: { lines: ['It was humming, holding a note for somebody.'], emote: 45 }, juno: { lines: ['Its light was blinking in threes. Somebody taught it to do that.'], emote: 45 } } },
  lit: { on: 'lit', pri: 7, when: () => true, by: { runa: { lines: ['Look at all the windows lighting at once, like eyes round a campfire.'] }, sable: { lines: ['That’s how a harbour looks from the sea when it wants you to come in.'] }, thessaly: { lines: ['They’re all talking over each other. It’s dreadful. Don’t stop them.'], emote: 44 }, juno: { lines: ['I’ve only ever watched this happen backwards. Let me enjoy it.'] } } },
  raid: { on: 'raid', pri: 5, when: (f) => !f.dead, by: { runa: { lines: ['Raiders will go round this place next time, and tell the others to do the same.'] }, sable: { lines: ['I’ve never seen a town leave a tip before.'] }, thessaly: { lines: ['Everyone’s laughing half a note too high. They’ll settle down by supper.'] }, juno: { lines: ['Nobody’s missing. I counted them twice. Nobody’s missing.'] } } },
  guardian: { on: 'guardian', pri: 5, when: () => true, by: { runa: { lines: ['It has worn a path right round this place. It must have patrolled it every night.'] }, sable: { lines: ['I was about to suggest we just paid it.'] }, thessaly: { lines: ['It breathed in fives. I’d very nearly caught the rhythm.'] }, juno: { lines: ['I’d like to measure it before you help yourself. Oh, all right. Help yourself.'] } } },
  double: { on: 'double', pri: 6, when: () => true, by: { runa: { lines: ['Same boots as yours, worn down on the other side.'] }, sable: { lines: ['Two of you, and neither one had any change.'] }, thessaly: { lines: ['Two voices on one note. You don’t often get that. It wobbles.'] }, juno: { lines: ['I checked for a grey coat first. I’m sorry. I think I always will.'] } } },
  ghost: { on: 'ghost', pri: 6, when: () => true, by: { runa: { lines: ['No paw prints. Look, she’s waiting for you, though. Go on.'] }, sable: { lines: ['She’s looked back twice. Nobody looks back twice for no reason.'] }, thessaly: { lines: ['That bark didn’t come from over there. It was right beside your ear.'] }, juno: { lines: ['I can see the ground through her. Don’t ask me what I’d file that under.'] } } },
  dispute: { on: 'dispute', pri: 5, when: () => true, by: {
    runa: { lines: (f) => [third(f) ? 'You left them both room to turn round. That’s harder than it looks.' : 'One of those two will be taking the long way home tonight.'] }, sable: { lines: (f) => [third(f) ? 'Nobody won and nobody paid. You’d make a terrible harbourmaster.' : 'You picked a side. Good. People who won’t pick charge you more for it.'] },
    thessaly: { lines: (f) => [third(f) ? 'They’ve stopped talking over each other. Listen to that.' : 'That ended on the wrong chord. One of them can still hear it.'] }, juno: { lines: (f) => [third(f) ? 'I wrote down what each of them said. For once, the two accounts match.' : 'I’ve written down both sides. You only have to live with the one you picked.'] } } },
  star: { on: 'star', pri: 4, when: () => true, by: { runa: { lines: ['There. No, it’s gone. You have to be looking already.'] }, sable: { lines: ['Somebody’s dropped something expensive.'] }, thessaly: { lines: ['Did you hear that? No, neither did I. Isn’t that strange?'] }, juno: { lines: ['That’s one. I do write them down. Nobody ever asks me why.'] } } },
  camp: { on: 'camp', pri: 6, when: () => true, by: { runa: { lines: ['He slept facing the way out, like he was expecting something.'] }, sable: { lines: ['He packed light. That’s somebody who’s had to leave in a hurry more than once.'] }, thessaly: { lines: ['It’s such a quiet place to stop. I think that’s why he chose it.'] }, juno: { lines: ['He never sat with his back to a road. I used to think it was manners.'] } } },
  empty: { pri: 6, when: (f) => wild(f) && f.people === 0, by: { runa: { lines: ['There’s thick dust on the door handles. Nobody’s been home in a long time.'] }, sable: { lines: ['No mooring fees and no harbourmaster. I always thought I’d like that more.'] }, thessaly: { lines: ['I sang something just now. Nothing came back.'] }, juno: { lines: ['Don’t tidy anything. Someone may want to know how they left it.'] } } },
};

// ---- what only one of them would say ---------------------------------------------------------------------------------------
type Own = Omit<Reaction, 'who'>;
const OWN: Record<Four, Own[]> = {
  runa: [
    { id: 'siege', word: true, pri: 9, when: (f) => out(f) && f.seed === HOLLOW && !!f.q.quietDone, lines: (f) => (f.q.doorLost ? ['New planks on the clinic door, planed inside too. You only do that if you’ve had your back against it.', 'They still tell the bit where you lost it. Then they show one set of prints, going straight back.'] : ['They won’t let anyone sweep that step. Your heels are still in it, printed in the ice.', 'Those things came up this path four times, and not one print goes past the door.']),
      ask: (f) => (f.q.doorLost ? [{ t: '“I nearly didn’t go back.”', say: ['“Nearly” is just a place you stop to tie your boot.'] }, { t: '“The village did the holding.”', say: ['They say you did. You could both be right.'] }] : [{ t: '“You’d have done it better.”', say: ['I’d have done it quieter.'] }, { t: '“It was close.”', say: ['I know. I can see where you slipped.'] }]) },
    { id: 'smoke', pri: 5, when: (f) => out(f) && f.seed === HOLLOW && !f.q.call, lines: (f) => [f.q.boiler ? 'Smoke going straight up. That’s the clinic. I could walk there with my eyes shut.' : 'There’s no smoke from the clinic. There’s always smoke from the clinic.'] },
    { id: 'den', pri: 4, when: (f) => out(f) && f.seed === HOLLOW && !!f.q.rime && (!f.q.call || !!f.q.quietDone), lines: ['Little footprints up by the den again. Somebody’s been daring somebody.'] },
    { id: 'snow', pri: 3, when: (f) => wild(f) && f.prof!.biome === 'frost', lines: ['Fresh snow, and nobody’s walked on it. Don’t move yet.'] },
    { id: 'crowd', pri: 3, when: (f) => wild(f) && f.prof!.biome === 'neon' && f.people - f.dead >= 4, lines: ['So many footsteps. It’s like everyone talking at once.'] },
    { id: 'reading', pri: 3, when: (f) => out(f) && f.dog, lines: ['Let her sniff. There’s a long story on that post.'] },
    { id: 'watch', pri: 6, when: (f) => out(f) && f.seed === HALDEN && !!f.q.crumb, lines: ['Paw marks to the road and back. She must have done that every single day.'], emote: 45 },
    { id: 'dark', pri: 2, when: (f) => wild(f) && night(f), lines: ['You put your left foot down first in the dark. Did you know that?'] },
    { id: 'print', pri: 4, when: (f) => f.home && !!f.c.gift && !!f.c.named, lines: (f) => [f.c.told === 'b' ? 'I said goodnight to that heel print. I know it’s only a heel print.' : 'You’re standing on my chalk. Unless you want a rematch.'] },
  ],
  sable: [
    { id: 'vance', word: true, pri: 9, when: (f) => out(f) && f.seed === CINDER && !!f.q.digit2 && !f.q.vanceDead && f.alive(CINDER, 'vance'), lines: (f) => (f.q.sablePage ? ['Vance has turned his chair round so he can watch the gate.', 'There’s a page gone from his book where I used to be. I bet he keeps his thumb over it.'] : ['He still has a page with my name on it. The total will have gone up.', 'Funny. I used to know the figure without looking.']),
      ask: (f) => (f.q.sablePage ? [{ t: '“Shall we go in and say hello?”', say: ['No. I want him to watch me not go in.'] }, { t: '“Do you miss the boat?”', say: ['Every time I sit on something that doesn’t move.'] }] : [{ t: '“I should have torn your page out.”', say: ['Yes.', 'It’s all right. I can say that now and nothing bad happens.'] }, { t: '“Does it matter now?”', say: ['Only while I’m standing here.'] }]) },
    { id: 'mooring', word: true, pri: 9, when: (f) => out(f) && f.seed === CINDER && !!f.q.vanceDead, lines: ['I went to pay my mooring fee. Got all the way to his door with the money in my hand.', 'Nobody’s told my feet he’s gone.'], ask: [
      { t: '“What did you do with it, all that money?”', say: ['Bought a round of drinks. It came to exactly one day’s mooring. I hate that.'] }, { t: '“You can go anywhere now.”', say: ['I know. I’ve been standing here trying to work out which way that is.'] }] },
    { id: 'forecast', word: true, pri: 7, when: (f) => f.home && f.radio, lines: ['Shh. It’s the shipping forecast.', '(She stands by the fridge, next to the radio, until the man has read every name on the list.)', 'He reads it as if it’s free.'], ask: [
      { t: '“It is free.”', say: ['Say that again. Slower.'] }, { t: '“Is he any good?”', say: ['He rushes. You have to give people time to find a pencil.'] }] },
    { id: 'water', pri: 4, when: (f) => wild(f) && (f.prof!.biome === 'drowned' || f.prof!.biome === 'reef'), lines: ['That’s more like it. Ground with a bit of bounce in it.'] },
    { id: 'sky', pri: 4, when: (f) => wild(f) && f.prof!.biome === 'sky', lines: ['All the way up here, and nobody’s tied it to anything.'] },
    { id: 'cartel', pri: 4, when: (f) => wild(f) && f.prof!.state === 'cartel', lines: ['I’ve never been to this town, and I know it already. Somebody owns it.'] },
    { id: 'market', pri: 3, when: (f) => wild(f) && f.prof!.state === 'thriving' && f.people - f.dead >= 4 && !f.feared, lines: ['First price is a joke. Second is an insult. Buy on the third.'] },
    { id: 'heat', pri: 5, when: (f) => wild(f) && f.s.heat >= 6, lines: ['Somebody’s looking for you. Walk like you’ve already paid them.'] },
    { id: 'rob', on: 'rob', pri: 5, when: () => true, lines: ['Leave them enough to get home on. Otherwise they come back with friends.'] },
    { id: 'roof', pri: 3, when: (f) => f.home && f.wet, lines: ['Rain on the roof, and nobody’s charging me for the roof.'] },
    { id: 'crew', pri: 3, when: (f) => out(f) && f.dog, lines: ['That dog’s good crew. Doesn’t talk, doesn’t drink, always knows where the food is.'] },
    { id: 'card', pri: 4, when: (f) => f.home && !!f.c.gift && !!f.c.named, lines: (f) => [f.c.told === 'b' ? 'Someone wrote in asking for that recipe. It was a storm warning. I dread to think what they’ll cook.' : 'A captain rang to say the outer passage was clear. Rang to tell me! It never used to go that way round.'] },
  ],
  thessaly: [
    { id: 'third', word: true, pri: 9, when: (f) => out(f) && f.seed === CHOIR && f.q.choir === 'third', lines: ['Listen. No, underneath that. That’s the Choirmother.', 'They’ve given her the bass line, and she hasn’t rushed it once.'], ask: [
      { t: '“Do you want to go in?”', say: ['In a minute. I’ve never heard us from outside before.'] }, { t: '“They’re singing without you.”', say: ['I know. Isn’t it wonderful? I’m going to cry a little. You needn’t do anything.'] }] },
    { id: 'loud', word: true, pri: 9, when: (f) => out(f) && f.seed === CHOIR && f.q.choir === 'thessaly' && !f.q.mother, lines: ['They’re so loud. I’d forgotten we could be this loud.', 'There’s a spot where the humming under the ground used to be. Everyone still walks around it.'], ask: [
      { t: '“Are you sorry?”', say: ['I wanted her to hear us angry, and she did.', 'Now I’d like her to hear the rest, and she can’t.'] }, { t: '“The choir is free.”', say: ['Yes. Half of them are arguing. I’ve missed it so much.'] }] },
    { id: 'ivorine', pri: 6, when: (f) => out(f) && f.seed === CHOIR && !!f.q.thessaly && f.q.choir !== 'oom', lines: (f) => [f.alive(CHOIR, 'ivy') ? 'Ivorine’s waving with her whole arm. I’m pretending I haven’t seen, so she’ll do it again.' : 'I still keep a line on the page for Ivorine. There’s only one thing written on it.'], emote: 44 },
    { id: 'hush', pri: 5, when: (f) => wild(f) && !!f.prof!.hush, lines: ['Clap your hands. Go on.', 'There. The sound goes out and nothing echoes it back.'] },
    { id: 'juke', pri: 4, when: (f) => f.home && !!f.s.up.jukebox, lines: ['That jukebox has a tune for every number on the dial. It’s flat on all of them. I love it.'] },
    { id: 'storm', pri: 4, when: (f) => wild(f) && f.prof!.law === 'storm', lines: ['Count after the flash. It’s a very slow piece of music.'] },
    { id: 'forks', pri: 4, when: (f) => wild(f) && f.prof!.biome === 'crystal', lines: ['Every one of these crystals is a tuning fork. Don’t touch.', 'All right. Touch one.'] },
    { id: 'humming', pri: 3, when: (f) => wild(f) && f.people - f.dead >= 4 && night(f) && !f.prof!.hush && !f.feared, lines: ['Somebody behind that shutter is humming. They don’t even know they’re doing it.'] },
    { id: 'taps', pri: 6, when: (f) => out(f) && f.seed === HALDEN && !!f.q.tape, lines: ['Two knocks and a bark. It’s still in the walls here, if you stand close.'] },
    { id: 'fifth', pri: 3, when: (f) => out(f) && f.dog, lines: ['Her bark is five notes higher than her growl. I don’t think anyone’s told her.'] },
    { id: 'gutter', pri: 3, when: (f) => f.home && f.wet, lines: ['The roof is tapping in threes, and the gutter’s trying to keep up.'] },
    { id: 'light', pri: 4, when: (f) => f.home && !!f.c.gift && !!f.c.named, lines: (f) => [f.c.told === 'b' ? 'I left a beat empty again last night. By the time I’d turned the page, the light had filled it.' : 'That light came in early again last night. I’ve started waiting up for it.'] },
  ],
  juno: [
    { id: 'garage', word: true, pri: 10, when: (f) => !f.home && f.seed === f.s.zero && f.room === 'garage' && !f.q.ending && !f.q.greyDead && (!f.q.zeroStage || f.q.zeroStage === 'met'), lines: ['(Without looking, she puts her hand to the wall. The light switch is right under it.)', 'That’s where it was. That’s where it always was.'], ask: [
      { t: '“Do you want to talk to him?”', say: ['You first. I’ve written mine down. I don’t trust myself to say it in order.'] }, { t: '“You could wait outside.”', say: ['I’ve been waiting outside for nine years.'] }] },
    { id: 'sweeping', word: true, pri: 10, when: (f) => !f.home && f.seed === f.s.zero && f.room === 'garage' && !!f.q.ending, lines: ['I came in to turn the light off. It was already off.', 'I thought I’d shout if I ever stood here again. It’s only a garage. It wants sweeping.'], ask: [
      { t: '“Is there anything you’d like to take?”', say: ['The voltmeter. It used to have a voice. I’ll explain on the way home.'] }, { t: '“Let’s go home.”', say: ['Yes. Your home, I mean. The light switch is on the wrong side.', 'I’m getting used to it.'] }] },
    { id: 'six', word: true, pri: 8, when: (f) => f.home && !f.q.ending && f.lines >= 6, lines: ['Six. I ruled six lines on that page years ago, and I never thought I’d fill the last one.', 'I want to count them again. No, I don’t.'], ask: [
      { t: '“Count them.”', say: ['(She does, her lips moving.)', 'Six. It’s still six.'] }, { t: '“Will you come with me?”', say: ['Just you try leaving without me.'] }] },
    { id: 'ink', pri: 5, when: (f) => f.home && !f.q.ending && f.lines >= 3 && f.lines < 6, lines: (f) => [`${NUMBER[f.lines]!} names on that page now. I’ve started using ink.`] },
    { id: 'index', pri: 6, when: (f) => out(f) && f.seed === ARCHIVE && f.alive(ARCHIVE, 'index'), lines: ['Index has refiled the whole north wall by colour. I only turned my back for a moment.'] },
    { id: 'nodog', pri: 6, when: (f) => out(f) && f.seed === HALDEN && !!f.q.crumb, lines: ['I marked this street as silent and moved on to the next. It never occurred to me there’d be a dog.'], emote: 45 },
    { id: 'dates', pri: 4, when: (f) => f.home && f.photos >= 3, lines: ['You don’t date your photographs on the back. I’ve done it for you. I had to guess two of them.'] },
    { id: 'eyeheight', pri: 3, when: (f) => wild(f) && f.prof!.biome === 'city', lines: ['Read the walls first. People post the truth at about eye height.'] },
    { id: 'sand', pri: 4, when: (f) => wild(f) && f.prof!.biome === 'glass', lines: ['I know this sand. It gets into the tape reels. Keep your collar up.'] },
    { id: 'page', pri: 3, when: (f) => out(f) && f.dog, lines: ['I’ve started a page for her. “Stopped. Sniffed. Carried on.” Best thing I’ve written in years.'] },
    { id: 'late', pri: 3, when: (f) => f.home && (f.hour >= 22 || f.hour < 5), lines: ['You’re up too? I was just going to sit and listen to the fridge.'] },
    { id: 'minute', pri: 4, when: (f) => f.home && !!f.c.gift && !!f.c.named, lines: (f) => [f.c.told === 'b' ? 'I played my own recording back this morning, and didn’t stop it once.' : 'I recite those street names when I can’t sleep. It works better than counting sheep.'] },
  ],
};
export const REACTIONS: Reaction[] = FOUR.flatMap((who) => [
  ...Object.entries(EVERYONE).map(([k, { by, ...r }]): Reaction => ({ ...r, ...by[who], id: `${who}.${k}`, who })),
  ...OWN[who].map((r): Reaction => ({ ...r, id: `${who}.${r.id}`, who })),
]);

// ---- each other -------------------------------------------------------------------------------------------------------------------------
export type Pal = Four | 'crumb';
/** Said by one of them. No words means only the picture over their head. */
export type Bit = [Pal, string, number?];
/** `join` is something you can bring up with one of them afterwards, until you go out again. */
export interface Beat { say: Bit[]; when?: (s: S.Save) => boolean; join?: { who: Four; t: string; say: string[] } }
/** In order, one a day at most. Whether you stay to listen is up to you. */
export const PAIRS: Record<string, Beat[]> = {
  'runa+sable': [
    { say: [['sable', 'Who’s had my mug?'], ['runa', 'What does it look like?'], ['sable', 'Blue, chip in it. Looks like a mug.'], ['runa', 'It’s on the step. There’s a ring of tea and one boot print around it.'], ['sable', 'Whose boot?'], ['runa', 'Yours.']], join: { who: 'sable', t: 'About your mug', say: ['It isn’t about the mug.', 'It’s a little bit about the mug.'] } },
    { say: [['sable', 'You’ve got my mug.'], ['runa', 'I’m looking after it.'], ['sable', 'It’s full of nails.'], ['runa', 'It’s very good for nails.']] },
    { say: [['sable', 'Do you sleep with one eye open, or is that just for me?'], ['runa', 'It’s too quiet here. No trees moving.'], ['sable', 'I miss being rocked by the water.'], ['runa', 'I could kick your crate now and then.'], ['sable', 'Go on, then.']], join: { who: 'runa', t: '“Did you really kick her crate?”', say: ['Twice a night. She goes out like a lamp.'] } },
    { say: [['runa', 'There’s tea in this.'], ['sable', 'It’s a mug.'], ['runa', 'Where are my nails?'], ['sable', 'In my sea chest. Filed under N.'], ['runa', 'You’ve got an N?'], ['sable', 'I have now.']] },
  ],
  'runa+thessaly': [
    { say: [['thessaly', 'You don’t make any noise when you walk. It’s like being followed by a hat.'], ['runa', 'Thank you.'], ['thessaly', 'I’m not sure it was a compliment.'], ['runa', 'It’s the best one there is.']] },
    { say: [['runa', 'What’s that noise?'], ['thessaly', 'The fridge. That’s an E flat.'], ['runa', 'And that one?'], ['thessaly', 'The water pipe. A G, on a good day.'], ['runa', 'There’s one more.'], ['thessaly', 'I can’t hear one more.'], ['runa', 'Mouse. Under the bench.'], ['thessaly', 'Oh, well done!']], join: { who: 'thessaly', t: '“Is there really a mouse?”', say: ['There is. I went and said hello. She has a cousin in the wall.'] } },
    { say: [['thessaly', 'What did you sing, back home?'], ['runa', 'We didn’t. You’d frighten off supper.'], ['thessaly', 'Not even a whistle?'], ['runa', 'Just one. It means “come here”.'], ['runa', '', 51], ['thessaly', 'Runa! Those are two different notes. You’ve been carrying a tune in your pocket all along.']] },
    { say: [['runa', '', 51], ['thessaly', '', 51], ['runa', 'You came in late.'], ['thessaly', 'I was leaving you room.'], ['runa', 'Do it again.']], join: { who: 'runa', t: '“Was that you singing?”', say: ['No.', 'It was whistling.'] } },
  ],
  'sable+juno': [
    { say: [['juno', 'Somebody’s been in my drawer.'], ['sable', 'Somebody put a hair across it.'], ['juno', 'So you saw the hair.'], ['sable', 'I put it back. It’s a very good hair.']], join: { who: 'juno', t: '“Whose hair is it?”', say: ['Mine. It’s the only one I’d recognise.'] } },
    { say: [['sable', 'You’ve got a file card on me.'], ['juno', 'I’ve got a card on everybody.'], ['sable', 'It says “Pays for things.”'], ['juno', 'I was surprised. So I wrote it down.']] },
    { say: [['juno', 'Did you keep a log, on your boat?'], ['sable', 'Two. One for the harbourmaster and one that was true.'], ['juno', 'Where’s the true one?'], ['sable', 'At the bottom of the sea. I remember most of it.'], ['juno', 'I’ve got a blank tape.']] },
    { say: [['sable', 'Page forty. Fog. Didn’t hit anything.'], ['juno', 'Is that all?'], ['sable', 'It was a good day.'], ['juno', 'Then that’s what goes on the tape. Do you want to stop?'], ['sable', 'Pass the mug. There are sixty pages to go.']], join: { who: 'sable', t: '“Sixty pages?”', say: ['Seventy, if I tell her about the eels.'] } },
  ],
  'thessaly+juno': [
    { say: [['juno', 'Would you mind not humming while I’m recording?'], ['thessaly', 'I wasn’t humming.'], ['juno', 'Then what’s this on the tape?'], ['thessaly', 'That’s the motor.'], ['juno', 'The motor doesn’t change key.']] },
    { say: [['thessaly', 'Why do you stop it there? There’s a breath afterwards.'], ['juno', 'It’s only somebody leaving the room.'], ['thessaly', 'That’s the best bit. That’s when they’ve stopped being careful.']], join: { who: 'juno', t: '“What comes after the breath?”', say: ['Doors, mostly. Somebody laughing in a corridor.', 'I’m going back to the start. I have four hundred endings to listen to.'] } },
    { say: [['juno', 'There’s a voice on this reel with no name.'], ['thessaly', 'Play it.'], ['thessaly', 'That’s somebody’s mother. Listen to how her voice leans in.'], ['juno', 'That isn’t evidence.'], ['thessaly', 'No.'], ['juno', '“Somebody’s mother.” I’ve written it in pencil.']] },
    { say: [['juno', 'This time I left the recorder running after the end.'], ['thessaly', 'What did you get?'], ['juno', 'You. Singing to the kettle.'], ['thessaly', 'Was I flat?'], ['juno', 'I’ve filed it under Keep.']] },
  ],
  'sable+thessaly': [
    { say: [['sable', 'What’s that you’re whistling?'], ['thessaly', 'You. That’s how you sound coming in the side door.'], ['sable', 'I don’t sound like that.'], ['thessaly', 'You do when nobody owes you anything.']] },
    { say: [['thessaly', 'Teach me one of your songs.'], ['sable', 'They’re not for polite company.'], ['thessaly', 'I’ve conducted forty people through a wet spring. I’ve heard everything.'], ['sable', '“There once was a bosun called Nell—”'], ['thessaly', 'Oh. Oh, no. Go on.']], join: { who: 'thessaly', t: '“What happened to Nell?”', say: ['I couldn’t possibly say. I’ve arranged it for four voices.'] } },
    { when: (s) => s.crew.some((c) => c.story === 'sable' && !!c.named), say: [['sable', 'My mother had a voice like yours. Lower, like it had been left out in the rain.'], ['thessaly', 'What did she sing?'], ['sable', 'The weather.'], ['thessaly', 'Oh, that’s the hardest thing to sing. You have to mean it, and it still might not come.']] },
  ],
  'runa+juno': [
    { say: [['juno', 'You’ve moved my chair.'], ['runa', 'It had its back to the door.'], ['juno', 'I know. I was trying to get used to it.'], ['runa', 'I’ll move it back.']], join: { who: 'juno', t: '“How’s the chair?”', say: ['Facing the wall. I lasted a whole reel.'] } },
    { when: (s) => Number(s.story.traces ?? 0) >= 2, say: [['runa', 'At every fork he went left. Every one of his camps I’ve seen says so.'], ['juno', 'He told me he tossed a coin.'], ['runa', 'Then it was a left-handed coin.']] },
    { say: [['juno', 'How do you know when to stop following something?'], ['runa', 'When it starts walking as if it’s home.'], ['juno', 'And then what?'], ['runa', 'You go home too.']] },
  ],
  'runa+crumb': [
    { say: [['runa', 'You go round the bench. You don’t go through it.'], ['crumb', '', 48], ['runa', 'Round.'], ['crumb', '', 44], ['runa', 'That was still through.']] },
    { say: [['runa', 'Somebody’s been here. Which way did they go?'], ['crumb', '', 47], ['runa', 'That’s the post.'], ['crumb', '', 47], ['runa', 'It is fresh post. All right. Good work.']] },
    { say: [['runa', 'I’ve put a coat peg up for you, down low.'], ['crumb', '', 44], ['runa', 'It’s for your lead. It isn’t for chewing.'], ['crumb', '', 48]], join: { who: 'runa', t: '“That’s a very low peg.”', say: ['She can’t reach the others.', 'I did ask her first.'] } },
  ],
  'sable+crumb': [
    { say: [['sable', 'No. This is my half of the rug.'], ['crumb', '', 44], ['sable', 'That’s also my half of the rug.']] },
    { say: [['sable', 'Here, an old mooring rope. It never did me any good. See if you can kill it.'], ['crumb', '', 47], ['sable', 'That’s it! That’s what I wanted to do to it.']] },
    { say: [['sable', 'I had a ship’s cat. One morning she got off and sat facing the other way.'], ['crumb', '', 48], ['sable', 'You wouldn’t do that.'], ['crumb', '', 44], ['sable', 'No. You’d be sick in my boots first.']], join: { who: 'sable', t: '“What was the cat called?”', say: ['Purser. She did the accounts. Badly.'] } },
  ],
  'thessaly+crumb': [
    { say: [['thessaly', '', 51], ['crumb', 'Arooo.'], ['thessaly', 'That’s a bit sharp.'], ['crumb', 'Arooo.'], ['thessaly', 'No, you’re right. I was flat.']] },
    { say: [['thessaly', 'When you put your paw on me twice, what is it you want?'], ['crumb', '', 48], ['thessaly', 'It’s an upbeat, isn’t it? You want somebody to join in.'], ['crumb', '', 44]] },
    { say: [['thessaly', 'We’ve been working on something. Ready? Two, three—'], ['crumb', 'Wuff.'], ['thessaly', 'Early. Never mind. It’s part of the music now.']], join: { who: 'thessaly', t: '“She came in early.”', say: ['She comes in when she’s pleased to see you. I’ve marked her part “whenever you like”.'] } },
  ],
  'juno+crumb': [
    { say: [['juno', 'Subject arrived at four minutes past. Sat down. Declined to comment.'], ['crumb', '', 48], ['juno', 'Subject has now put her chin on the recorder.'], ['crumb', '', 44]] },
    { say: [['juno', 'Four hundred and eleven. I kept a card for every one of those dogs.'], ['crumb', '', 48], ['juno', 'I haven’t made one for you. I’m not going to.'], ['crumb', '', 44]], join: { who: 'juno', t: '“No card for Crumb?”', say: ['She can have a biscuit. Cards are for when it’s over.'] } },
    { say: [['juno', 'You’ve eaten the label.'], ['crumb', '', 48], ['juno', 'What did it say?'], ['crumb', '', 44], ['juno', 'I’ll just write “dog”.']] },
  ],
};

// ---- what is left lying about -------------------------------------------------------------------------------------------------
/** The mug goes to whoever had it last. */
export const MUG: [beat: string, corner: Four, note: string][] = [
  ['runa+sable.0', 'sable', 'Sable’s blue mug, chip and all. It’s the only thing in this corner that isn’t packed to leave.'],
  ['runa+sable.1', 'runa', 'Sable’s blue mug. It’s full of nails.'],
  ['runa+sable.3', 'runa', 'Sable’s blue mug. It has tea in it, and one nail at the bottom.'],
  ['sable+juno.3', 'juno', 'The blue mug has a label: “Sable’s. Do not file.”'],
];
export const PEG = 'A fifth coat peg, about as high as your knee. A very chewed lead hangs from it.';
export const ROPE = 'A short length of mooring rope. It’s losing the fight.';
