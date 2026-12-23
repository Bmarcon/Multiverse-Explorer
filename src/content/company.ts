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
    runa: { lines: ['The one with the watch. I’ve walked away from people so it’d be me and not them.', 'It’s easier. That’s how you can tell something’s wrong with it.'], ask: [
      { t: '“Don’t do it to me.”', say: ['No. I’ve seen you find your way back. I’d never hear the end of it.'], rel: 3 },
      { t: '“Did it work?”', say: ['I’m here. They’re not. I’ve never known what to call that.'] }] },
    sable: { lines: ['I bought your friend with the watch a drink. He told me the time and then thanked me for it.', 'He’s got a list. Everyone he’s sat with, since. I’m on it twice.'], ask: [
      { t: '“Are you pleased?”', say: ['I’ve been on a lot of lists. That’s the first one nobody was charging for.'], rel: 2 },
      { t: '“He keeps lists?”', say: ['Names, not numbers. I looked. It’s a habit.'] }] },
    thessaly: { lines: ['Corin hums on the quarter hour now. Four notes, like a clock. I don’t think he knows.', 'I’ve been coming in on the fifth.'], ask: [
      { t: '“Has he noticed?”', say: ['He stopped, the first time. He looked all round. Then he did it again to see if I would.'], rel: 2 },
      { t: '“That’s kind of you.”', say: ['It’s only counting. It goes better with two.'] }] },
    juno: { lines: ['He let me read the notebook. He got the answer on the sixth line and wrote it down as a fault with the watch.', 'I’ve got nine years of notes. I went back and looked at what I’d put down as faults.'], ask: [
      { t: '“Find anything?”', say: ['Somebody left the light on in the corridor for me, most nights. I’d put “wiring.”'], rel: 3 },
      { t: '“Don’t be hard on yourself.”', say: ['I’m not. I’m being thorough.'] }] },
  } },
  village: { word: true, pri: 6, when: (f) => f.home && !!f.s.myst?.village?.done, by: {
    runa: { lines: ['I had a wall like that village. Everybody on it. Same places, every night, after they weren’t there.', 'I used to say goodnight to it. It’s not mad. It’s just roll call.'], ask: [
      { t: '“Do you still?”', say: ['There’s people in the house now. I say it to them. It gets an answer.'], rel: 3 },
      { t: '“Who was on it?”', say: ['Ask me another day. Ask me, though.'] }] },
    sable: { lines: ['Four towns with one name. Do you know what that is? That’s four lots of harbour tax.', 'She held a gate until everybody was through. I’ve been thinking about that. I’m usually first through.'], ask: [
      { t: '“You came back for us.”', say: ['Don’t spread it about.'], rel: 3 },
      { t: '“Somebody has to go first.”', say: ['That’s what I’ve always said. It sounded better when I said it.'] }] },
    thessaly: { lines: ['They were saying the same words every day. We did that. We called it a service.', 'It wasn’t the words that kept us. It was that somebody might cough.'], ask: [
      { t: '“Did they?”', say: ['Prior Oom. Every single verse. I’d give a great deal for that cough.'], rel: 2 },
      { t: '“Those ones never coughed.”', say: ['No. That’s how you’d know.'] }] },
    juno: { lines: ['I read the shadows you wrote about. It’s consistent. Something that’s only remembered from the front hasn’t got a back.', 'I tried it with my mother’s kitchen. I can’t do the wall behind me.'], ask: [
      { t: '“What’s on it?”', say: ['A clock, I think. I could hear it. I’m going to put a clock.'], rel: 3 },
      { t: '“Is that a proper result?”', say: ['It’s one kitchen. I’d want at least five.'] }] },
  } },
  lamp: { word: true, pri: 6, when: (f) => f.home && !!f.s.myst?.light?.done, by: {
    runa: { lines: ['Thirty-one years on one watch. I’ve known people get a medal for a night.', 'Nobody relieved her. That’s the bit I’d want a word with somebody about.'], ask: [
      { t: '“She didn’t want relieving.”', say: ['They never do. You send somebody anyway.'], rel: 2 },
      { t: '“She’s off duty now.”', say: ['Good. Did she sit down? Make sure she sits down.'] }] },
    sable: { lines: ['He sat outside a harbour for thirty-one years because the light was out. I’ve gone into harbours because the light was out.', 'I’d have liked to think somebody was leaving one on.'], ask: [
      { t: '“We leave the porch on.”', say: ['I thought that was broken.', 'Is that for me?'], rel: 4 },
      { t: '“You’d only have dodged it.”', say: ['I’d have gone round twice, first.'] }] },
    thessaly: { lines: ['Short, short, long. I’ve been trying it on the taps. It’s a good tune, for one with no notes in it.', 'She sang it for thirty-one years and he never heard. He was singing as well.'], ask: [
      { t: '“They heard in the end.”', say: ['Yes. It only wanted somebody standing in the middle.'], rel: 2 },
      { t: '“Which taps?”', say: ['The bath. Juno came to see if I was drowning.'] }] },
    juno: { lines: ['Two instruments, both working perfectly, thirty-one years, and each one reads nothing.', 'I’d have closed that study. I’d have written “no signal.” I’d have been so sure.'], ask: [
      { t: '“You kept yours open.”', say: ['Nine years. Out of spite, mostly. I’m going to stop saying that, it wasn’t spite.'], rel: 3 },
      { t: '“How would you test it?”', say: ['You’d go and knock. It’s never in the methods section. It ought to be.'] }] },
  } },
  other: { word: true, pri: 7, when: (f) => f.home && !!f.s.myst?.other?.done, by: {
    runa: { lines: ['I heard there’s one of you who got the nine years.', 'I’m not going to say anything. I’m just going to sit here for a bit. You can carry on with what you were doing.'], ask: [
      { t: 'Sit with her', say: ['There.'], rel: 4 },
      { t: '“I’m all right.”', say: ['I know. I’m still sitting here.'], rel: 1 }] },
    sable: { lines: ['So it’s a bit of wire. In one place she bites it, and in another place she bites right through it.', 'I’ve turned that over a few times, on my own account. I had a wire or two. I don’t recommend it.'], ask: [
      { t: '“What do you do instead?”', say: ['Cards. Come on. I’ll let you see me cheat.'], rel: 3 },
      { t: '“It wasn’t fair.”', say: ['No. It never got as far as fair.'] }] },
    thessaly: { lines: ['You’ve been quiet since you met them. It isn’t your ordinary quiet. That one’s got a hum in it.'], ask: [
      { t: '“They had her till she was old.”', say: ['And they still went out looking for one more street.', 'I don’t think there’s an amount that’s enough. I think that might be good news.'], rel: 3 },
      { t: '“I’ll hum later.”', say: ['I’ll leave you the gap.'], rel: 1 }] },
    juno: { lines: ['I was going to show you the numbers. How often she goes through the wire. I worked it out.', 'Then I thought about how I’d like to be told something like that. So I’ve made toast.'], ask: [
      { t: '“Thank you for the toast.”', say: ['It’s a bit well done. I was thinking about something else.'], rel: 4 },
      { t: '“What’s the number?”', say: ['Small.', 'It’s small. It wasn’t anything you did with the wire. That’s in there as well.'], rel: 2 }] },
  } },
  ines: { word: true, pri: 6, when: (f) => f.home && !!f.s.myst?.ines?.done, by: {
    runa: { lines: ['The radio says it’s going to be calm. It’s said that every night.', 'I’ve started believing it. I don’t like that. Turn it up.'], ask: [
      { t: 'Turn it up', say: ['That’s the one. That’s the one with the gran.'], rel: 3 },
      { t: '“It’s only a forecast.”', say: ['So’s everything, until you go out in it.'] }] },
    sable: { lines: ['You mended something for a customer who hasn’t been born. How were you thinking of billing?'], ask: [
      { t: '“She paid in advance.”', say: ['Three phone calls. That’s about right, actually. I’ve worked for less and enjoyed it less.'], rel: 2 },
      { t: '“It’s on the house.”', say: ['It was. It was on the back of it, in pencil. Very smart.'] }] },
    thessaly: { lines: ['There’s an old woman on that radio who only sings the last word of every line. She’s always right.', 'I’ve been doing the rest of the line for her. She doesn’t know. It’s going very well.'], ask: [
      { t: '“She might hear you.”', say: ['Do you think so? Then I’d better do my scales.'], rel: 3 },
      { t: '“You’re a bit flat.”', say: ['I’m matching her.'] }] },
    juno: { lines: ['She rang because it was written on the radio. You wrote it on the radio because she rang.', 'I’ve drawn it out four times. It’s a circle. There’s nobody at the start of it.'], ask: [
      { t: '“Somebody picked up.”', say: ['That isn’t a start.', 'No. All right. It’ll do for one.'], rel: 3 },
      { t: '“Does it bother you?”', say: ['It used to be the sort of thing that would. I had a second biscuit instead.'] }] },
  } },
  post: { word: true, pri: 6, when: (f) => f.home && !!f.s.myst?.post?.done, by: {
    runa: { lines: ['Those two with the post box. I couldn’t do it. The same face, and it doesn’t know what you did on the bridge.', 'I’d want to, though. I’d probably tell it about the bridge.'], ask: [
      { t: '“Tell me about the bridge.”', say: ['It was raining. I was funny. You’ll have to take my word for it.'], rel: 4 },
      { t: '“They’re not trying to swap.”', say: ['No. I saw that. It’s the only reason I’m not cross.'] }] },
    sable: { lines: ['Six years of letters, and each of them thought it was a con. I’d have thought so. I’d have asked what they wanted.', 'They only wanted to know if you’d eaten. That’s a terrible con.'], ask: [
      { t: '“Have you eaten?”', say: ['Oh, very good.', 'No. What is there?'], rel: 4 },
      { t: '“It’d work on you.”', say: ['It has been. Dot does it.'] }] },
    thessaly: { lines: ['I liked how they each got one thing wrong. When you sing a part from memory there’s always one note that’s yours.'], ask: [
      { t: '“Which one’s yours?”', say: ['The one after the breath. Everybody’s told me. I’m keeping it.'], rel: 3 },
      { t: '“It was a jumper.”', say: ['It’s often a jumper.'] }] },
    juno: { lines: ['I’ve got a drawer of letters I marked “not known at this address.” They were all to me, from other ones of me.', 'I’d thought it’d be unscientific to answer.'], ask: [
      { t: '“Answer one.”', say: ['I’ve started. “Dear Juno. Yes. All of it. Are you warm enough?”'], rel: 4 },
      { t: '“What did they say?”', say: ['Mostly the same as mine. One of them had a cat.'] }] },
  } },
  sofa: { word: true, pri: 8, when: (f) => f.home && !!f.q.greyHome, by: {
    runa: { lines: ['He gets up at four and walks to the door. He doesn’t open it. Then he goes back.', 'I’ve been leaving my boots where he’d have to step over them. He does it very quietly.'], ask: [
      { t: '“Do you want him gone?”', say: ['No. I want to know where he is. That’s different.'] },
      { t: '“I don’t know what to do with him.”', say: ['Feed him. It’s what you do with anything that’s followed you home.'] }] },
    sable: { lines: ['I’ve charged him rent. A credit a night. He paid it.', 'He leaves it under the lantern where I’ll find it. I haven’t worked out what to do about that.'], ask: [
      { t: '“Keep it.”', say: ['I’m a smuggler. I’ve got standards about whose money I take.'] },
      { t: '“Give it to Dot.”', say: ['For the bigger pot. All right. I’ve seen worse laundries.'] }] },
    thessaly: { lines: ['He hums when he washes up. Four notes. He stops when he notices.', 'It’s the start of something. I’ve left the rest of the line empty, next to the sink.'], ask: [
      { t: '“Do you know how it ends?”', say: ['No. I’m hoping he’ll get annoyed and tell me.'] },
      { t: '“I know it. I hum it, too.”', say: ['Yes. You’re a little sharper than he is.'] }] },
    juno: { lines: ['He reached for the light switch this morning. It isn’t on that side here. I’d just done the same.', 'We stood there, each with a hand on a bare wall. Nobody said anything. I went and put the kettle on.'], ask: [
      { t: '“Are you all right with him here?”', say: ['No. Leave him where he is.'] },
      { t: '“Have you given him the letters?”', say: ['Nine years of them. He’s asked if he can borrow a pencil.'] }] },
  } },
  ending: { word: true, pri: 9, when: (f) => f.home && !!f.q.ending && String(f.q.endCrew ?? '').split(',').includes(f.c.story ?? ''), by: {
    runa: { lines: (f) => ({ answered: ['You’re walking differently. I noticed on the step.', 'Same boots. You’ve stopped checking behind you.'], walk: ['That tin’s been under your arm since you got in.', 'You don’t walk a line like that in a day. You do one. You sleep. You do the next.'], stay: ['Four hundred and thirteen. I cut one for every day you were in there. Look behind the pegs.', 'I ran out of crate. I had to start on the door.'] })[String(f.q.ending)]!, ask: (f) => ({ answered: [
      { t: '“Is that good?”', say: ['It’s loud. I’ll get used to it.'] }, { t: '“You never check behind you.”', say: ['I listen behind me. It’s quieter there now.'] }], walk: [
      { t: '“Will you come?”', say: ['I’ve already greased my boots.'] }, { t: '“I think I’d like to do it alone.”', say: ['Then I’ll watch which way you went.'] }], stay: [
      { t: '“So did I.”', say: ['(She looks at your hands.)', 'Then we’ll leave them both up.'] }, { t: '“You waited.”', say: ['I’m a hunter. It’s most of the job.'] }] })[String(f.q.ending)]! },
    sable: { lines: (f) => ({ answered: ['Six lines, and every one of them held. Do you know what a rope like that costs?', 'I keep thinking somebody’s going to send us the bill.'], walk: ['He paid, then. In the end.', 'I’d got a whole speech ready about what he owed. I don’t know who to send it to.'], stay: ['Four hundred and thirteen days. At Cinder Key rates, that’s a boat.', 'I kept a lantern lit for you. Don’t make anything of it. I’d already bought the oil.'] })[String(f.q.ending)]!, ask: (f) => ({ answered: [
      { t: '“Nobody’s going to.”', say: ['I know. It’s making me nervous.'] }, { t: '“You can stop counting.”', say: ['Never. I’ll stop doing it out loud.'] }], walk: [
      { t: '“Say it to me.”', say: ['No. You’d only think some of it was yours.'] }, { t: '“Keep it.”', say: ['I’ll put it in the chest, with the other charts of places I’m not going.'] }], stay: [
      { t: '“Thank you.”', say: ['I said don’t.'] }, { t: '“What do I owe you?”', say: ['A proper supper. Somewhere that floats.'] }] })[String(f.q.ending)]! },
    thessaly: { lines: (f) => ({ answered: ['Six voices, and not one of them came in on time.', 'I’ve written it all out. I haven’t corrected anything.'], walk: ['There’s a low note gone out of everything. Did you feel it stop? Like a fridge does.', 'He’s holding it in, on the other side. I’d like to write him a part.'], stay: ['I sang your line. Every night, so that nobody got used to the gap.', 'I was flat. I expect you could tell.'] })[String(f.q.ending)]!, ask: (f) => ({ answered: [
      { t: '“Can I hear it?”', say: ['You have. You were the rest in the middle.'] }, { t: '“Is Biscuit in there?”', say: ['(She turns the page round. The line’s already been ruled.)', 'Two taps. I know where they go.'] }], walk: [
      { t: '“He’d hate that.”', say: ['Good. It could do with some bite.'] }, { t: '“What would it be?”', say: ['One note, held. And then somebody a long way off answers it.'] }], stay: [
      { t: '“I think I heard it.”', say: ['You didn’t. That’s kind.'] }, { t: '“How does my line go?”', say: ['It comes in late, mostly. You’ve no idea how glad I am that it came in.'] }] })[String(f.q.ending)]! },
    juno: { lines: (f) => ({ answered: ['Nothing’s gone dark today. I’ve been through every reel twice.', 'I don’t know what people do with the rest of the day.'], walk: ['So he took the handle. I always wondered what he’d do if somebody gave him a choice and then waited.', 'I’d have liked to be asked, too. I’d have said no. I’d still have liked it.'], stay: ['Every morning I put the tape on, said the date and asked if you were there.', 'Four hundred and thirteen times. I kept leaving you a space to answer in.'] })[String(f.q.ending)]!, ask: (f) => ({ answered: [
      { t: '“They sit down.”', say: ['(She sits. She looks at the chair as if somebody might have warned her.)', 'Is this it?'] }, { t: '“Start a new reel.”', say: ['Of what? People coming in. People putting the kettle on.', 'I’m going to need more tape.'] }], walk: [
      { t: '“I’m sorry.”', say: ['Don’t be. It’s the first thing he’s ever done that I don’t have to check.'] }, { t: '“Do you want to see the tin?”', say: ['Read me the first one. The one with the bell.', 'I remember her.'] }], stay: [
      { t: '“I’m here.”', say: ['(She looks at the recorder. It’s running.)', 'Thank you. That’s a good clear copy.'] }, { t: '“Can I listen to it?”', say: ['No. Yes. Not today.'] }] })[String(f.q.ending)]! },
  } },
  feared: { word: true, pri: 7, when: (f) => out(f) && f.feared && f.people > f.dead, by: {
    runa: { lines: ['Every bolt on this road went home when we came up it.', 'I know that quiet. It’s what a wood does when I walk in. It isn’t me they’re doing it for.'], ask: [
      { t: '“I earned it.”', say: ['Then earn the other thing. It takes longer. Same boots.'] },
      { t: '“Let them be frightened.”', say: ['A frightened thing bites or it leaves. You’ll want to know which.'] }] },
    sable: { lines: ['I knew a man people crossed the road for. Nice hat. Never paid for a drink.', 'He thought it was respect.'], ask: [
      { t: '“I’m not Vance.”', say: ['No. He never once asked me what I thought.'] },
      { t: '“How do I put it right?”', say: ['Turn up. Carry something heavy for somebody. Don’t mention it.', 'Do that until you’re bored of it. Then do it again.'] }] },
    thessaly: { lines: ['Somebody was singing in that house. I was going to come in on the next line.', 'Then they heard whose boots it was.'], ask: [
      { t: '“I could go and say sorry.”', say: ['Say it through the door. Go away. Then come back and say it again.'] },
      { t: '“It’s only one town.”', say: ['Somebody once decided we were only a choir.'] }] },
    juno: { lines: ['I’ve got a drawer for places that went quiet when he came up the road.', 'I’ve had to start one for you.'], ask: [
      { t: '“Write it down, then.”', say: ['I have. There’s space underneath. I always leave a space.'] },
      { t: '“I’m not him.”', say: ['I know. I got to look at your arms. Nobody in there did.'] }] },
  } },
  kill: { on: 'kill', word: true, pri: 8, rel: -6, when: () => true, by: {
    runa: { lines: ['You kill it, you carry it. That’s the rule on the ridge.', 'Did they have a name?'], ask: [
      { t: '“Yes. I remember it.”', say: ['Say it again tonight. Then you can put it down.'], rel: 3 },
      { t: '“I didn’t ask.”', say: ['Then you’ll be carrying it for a while.'] }] },
    sable: { lines: ['I knew a man who did sums like that. It got cheaper every time.', 'I’m still here. I’m only telling you I saw the price.'], ask: [
      { t: '“It won’t get cheaper.”', say: ['Good. Hang on to the receipt.'], rel: 3 },
      { t: '“They’d have come after us.”', say: ['Maybe. He used to say that, too.'] }] },
    thessaly: { lines: ['There was a voice there. I’d already given it a line.', 'I don’t know what to do with the line.'], ask: [
      { t: '“Leave it empty.”', say: ['I will. You’ll hear it. That’s what it’s for.'], rel: 3 },
      { t: '“I had no choice.”', say: ['You had about four beats.'] }] },
    juno: { lines: ['I’m going to ask you one question and write down what you say.', 'Did you know them?'], ask: [
      { t: '“A little.”', say: ['Then there are two of us who’ll remember.'], rel: 3 },
      { t: '“No.”', say: ['He never did, either. He always sounded so surprised about it.'] }] },
  } },
  again: { on: 'kill', pri: 5, every: 5, rel: -4, when: (f) => (f.s.said?.[`${f.c.story}.kill`] ?? 0) > 0, by: { runa: { lines: ['That’s another one to carry.'] }, sable: { lines: ['Told you it gets cheaper.'] }, thessaly: { lines: ['I’ll leave a line for them.'], emote: 45 }, juno: { lines: ['I’ll need the name. Again.'] } } },
  theft: { on: 'theft', pri: 4, when: () => true, by: { runa: { lines: ['Put the lid back the way it was. You’ve left a thumb on it.'] }, sable: { lines: ['Nobody keeps the good stuff at eye height. Honestly. It’s like watching a child.'] }, thessaly: { lines: ['That one squeaks. They’ll know somebody’s had it open.'] }, juno: { lines: ['Tell me what was in there. I’d like to have it written down when they ask.'] } } },
  spare: { on: 'spare', pri: 6, rel: 2, when: () => true, by: { runa: { lines: ['You left them a way out. Most people forget to.'] }, sable: { lines: ['That’s a debt and you didn’t write it down. I like you for that.'] }, thessaly: { lines: ['You put a rest in. It’s the hardest thing there is to write.'] }, juno: { lines: ['Six years I kept his notes. I never got to write that one.'] } } },
  scrap: { on: 'scrap', pri: 5, when: () => true, by: { runa: { lines: ['It turned its head when you knelt down.'], emote: 45 }, sable: { lines: ['I’ve sold a lot of things that weren’t mine. None of them were looking at me.'], emote: 45 }, thessaly: { lines: ['It was humming. It was holding the note for somebody.'], emote: 45 }, juno: { lines: ['That light was blinking in threes. Somebody taught it to do that.'], emote: 45 } } },
  lit: { on: 'lit', pri: 7, when: () => true, by: { runa: { lines: ['Look at the windows. All of them at once. Like eyes round a fire.'] }, sable: { lines: ['That’s what a harbour looks like from the sea, when they want you to come in.'] }, thessaly: { lines: ['They’re all talking over each other. It’s dreadful. Don’t stop them.'], emote: 44 }, juno: { lines: ['I’ve only ever seen this run the other way. Let me watch it.'] } } },
  raid: { on: 'raid', pri: 5, when: (f) => !f.dead, by: { runa: { lines: ['They’ll go round this place next time. They’ll tell the others to go round.'] }, sable: { lines: ['I’ve never seen a town leave a tip before.'] }, thessaly: { lines: ['Everybody’s laughing half a tone too high. It’ll come down by supper.'] }, juno: { lines: ['Nobody’s missing. I’ve counted them twice. Nobody’s missing.'] } } },
  guardian: { on: 'guardian', pri: 5, when: () => true, by: { runa: { lines: ['It’s worn a path right round this place. It must have walked it every night.'] }, sable: { lines: ['I was about to suggest we paid it.'] }, thessaly: { lines: ['It was breathing in fives. I’d very nearly got it.'] }, juno: { lines: ['Measure it before you help yourself. All right. Help yourself.'] } } },
  double: { on: 'double', pri: 6, when: () => true, by: { runa: { lines: ['Same boots as yours. Worn down on the other side.'] }, sable: { lines: ['Two of you, and neither one had any change.'] }, thessaly: { lines: ['A unison. You don’t get many of those. It wobbles.'] }, juno: { lines: ['I looked for the grey coat first. I’m sorry. I think I always will.'] } } },
  ghost: { on: 'ghost', pri: 6, when: () => true, by: { runa: { lines: ['No prints. Look. She’s waiting for you, though. Go on.'] }, sable: { lines: ['She’s looked back twice. Nobody looks back twice for nothing.'] }, thessaly: { lines: ['That bark didn’t come from over there. It was right next to your ear.'] }, juno: { lines: ['I can see the ground through her. Don’t ask me what I’d file that under.'] } } },
  dispute: { on: 'dispute', pri: 5, when: () => true, by: {
    runa: { lines: (f) => [third(f) ? 'You left them both room to turn round. That’s harder than it looks.' : 'One of them’ll be walking home the long way tonight.'] }, sable: { lines: (f) => [third(f) ? 'Nobody won and nobody paid. You’d make a terrible harbourmaster.' : 'You picked. Good. The ones who won’t pick charge you more for it.'] },
    thessaly: { lines: (f) => [third(f) ? 'They’ve stopped talking over each other. Listen to that.' : 'That stopped on the wrong chord. One of them can still hear it.'] }, juno: { lines: (f) => [third(f) ? 'I wrote down what each of them said. It’s the first time the two have matched.' : 'I’ve put down both sides. You only have to live with the one.'] } } },
  star: { on: 'star', pri: 4, when: () => true, by: { runa: { lines: ['There. No, it’s gone. You’ve got to be looking already.'] }, sable: { lines: ['Somebody’s dropped something expensive.'] }, thessaly: { lines: ['Did you hear that? No. Neither did I. Isn’t it strange?'] }, juno: { lines: ['That’s one. I do write them down. Nobody’s ever asked me why.'] } } },
  camp: { on: 'camp', pri: 6, when: () => true, by: { runa: { lines: ['He slept facing the way out. He slept like something was due.'] }, sable: { lines: ['Packed light. That’s somebody who’s left in a hurry more than once.'] }, thessaly: { lines: ['It’s such a quiet place to stop. I think that’s why he picked it.'] }, juno: { lines: ['He never sat with his back to a road. I used to think it was manners.'] } } },
  empty: { pri: 6, when: (f) => wild(f) && f.people === 0, by: { runa: { lines: ['There’s dust on the door handles. Thick. Nobody’s been home for a long time.'] }, sable: { lines: ['No dues and no harbourmaster. I always thought I’d like that more.'] }, thessaly: { lines: ['I sang something just now. It didn’t come back.'] }, juno: { lines: ['Don’t straighten anything. Somebody might want to know how they left it.'] } } },
};

// ---- what only one of them would say ---------------------------------------------------------------------------------------
type Own = Omit<Reaction, 'who'>;
const OWN: Record<Four, Own[]> = {
  runa: [
    { id: 'siege', word: true, pri: 9, when: (f) => out(f) && f.seed === HOLLOW && !!f.q.quietDone, lines: (f) => (f.q.doorLost ? ['New planks. Somebody’s planed the inside as well. You’d only do that if you’d had your back against it.', 'They still tell the bit where you lost it. Then it’s one set of prints, going straight back.'] : ['They won’t let anybody sweep that step. Your heels are still in it.', 'They came up this path four times, and not one print goes past the door.']),
      ask: (f) => (f.q.doorLost ? [{ t: '“I nearly didn’t go back.”', say: ['Nearly’s only somewhere you stop to tie your boot.'] }, { t: '“They did the holding.”', say: ['They say you did. You could both be right.'] }] : [{ t: '“You’d have done it better.”', say: ['I’d have done it quieter.'] }, { t: '“It was close.”', say: ['I know. I can see where you slid.'] }]) },
    { id: 'smoke', pri: 5, when: (f) => out(f) && f.seed === HOLLOW && !f.q.call, lines: (f) => [f.q.boiler ? 'Smoke, straight up. That’s the clinic. I could walk to it with my eyes shut.' : 'There’s no smoke from the clinic. There’s always smoke from the clinic.'] },
    { id: 'den', pri: 4, when: (f) => out(f) && f.seed === HOLLOW && !!f.q.rime && (!f.q.call || !!f.q.quietDone), lines: ['Small prints up by the den again. Somebody’s been daring somebody.'] },
    { id: 'snow', pri: 3, when: (f) => wild(f) && f.prof!.biome === 'frost', lines: ['New snow, and nobody’s signed it. Don’t move yet.'] },
    { id: 'crowd', pri: 3, when: (f) => wild(f) && f.prof!.biome === 'neon' && f.people - f.dead >= 4, lines: ['So many feet. It’s like everybody talking at once.'] },
    { id: 'reading', pri: 3, when: (f) => out(f) && f.dog, lines: ['Let her read. It’s a long page, this one.'] },
    { id: 'watch', pri: 6, when: (f) => out(f) && f.seed === HALDEN && !!f.q.crumb, lines: ['Paws out to the road. Paws back. She must have done that every day.'], emote: 45 },
    { id: 'dark', pri: 2, when: (f) => wild(f) && night(f), lines: ['You put your left foot down first when it’s dark. Did you know?'] },
    { id: 'print', pri: 4, when: (f) => f.home && !!f.c.gift && !!f.c.named, lines: (f) => [f.c.told === 'b' ? 'I said goodnight to that heel print. I know it’s a heel print.' : 'You’re stood on my chalk. Unless you want to go again.'] },
  ],
  sable: [
    { id: 'vance', word: true, pri: 9, when: (f) => out(f) && f.seed === CINDER && !!f.q.digit2 && !f.q.vanceDead && f.alive(CINDER, 'vance'), lines: (f) => (f.q.sablePage ? ['He’s turned his chair round. He can see the gate from it now.', 'There’s a gap in his book where I used to be. I bet he keeps his thumb over it.'] : ['He’s still got a page with my name on it. It’ll have gone up since.', 'Funny. I used to know the figure without looking.']),
      ask: (f) => (f.q.sablePage ? [{ t: '“Shall we go in and say hello?”', say: ['No. I want him to see me not going in.'] }, { t: '“Do you miss the boat?”', say: ['Every time I sit on something that doesn’t move.'] }] : [{ t: '“I should have torn it out.”', say: ['Yes.', 'It’s all right. I can say that now and nothing happens.'] }, { t: '“Does it matter?”', say: ['Only when I’m stood here.'] }]) },
    { id: 'mooring', word: true, pri: 9, when: (f) => out(f) && f.seed === CINDER && !!f.q.vanceDead, lines: ['I went to pay my mooring. Got all the way to his door with the money in my hand.', 'Nobody’s told my feet.'], ask: [
      { t: '“What did you do with it?”', say: ['Bought a round. It came to exactly a day’s mooring. I hate that.'] }, { t: '“You can go anywhere now.”', say: ['I know. I’ve been stood here trying to work out which way that is.'] }] },
    { id: 'forecast', word: true, pri: 7, when: (f) => f.home && f.radio, lines: ['Don’t talk. It’s the forecast.', '(She stands by the fridge until he’s read out every name on the list.)', 'He does it like it’s free.'], ask: [
      { t: '“It is free.”', say: ['Say that again. Slower.'] }, { t: '“Is he any good?”', say: ['He rushes. You’ve got to leave people time to find a pencil.'] }] },
    { id: 'water', pri: 4, when: (f) => wild(f) && (f.prof!.biome === 'drowned' || f.prof!.biome === 'reef'), lines: ['That’s more like it. A floor with some give.'] },
    { id: 'sky', pri: 4, when: (f) => wild(f) && f.prof!.biome === 'sky', lines: ['All the way up here, and nobody’s tied it to anything.'] },
    { id: 'cartel', pri: 4, when: (f) => wild(f) && f.prof!.state === 'cartel', lines: ['I know this town. I’ve never been here in my life.'] },
    { id: 'market', pri: 3, when: (f) => wild(f) && f.prof!.state === 'thriving' && f.people - f.dead >= 4 && !f.feared, lines: ['First price is a joke. Second’s an insult. Buy on the third.'] },
    { id: 'heat', pri: 5, when: (f) => wild(f) && f.s.heat >= 6, lines: ['Somebody’s looking for you. Walk like you’ve paid.'] },
    { id: 'rob', on: 'rob', pri: 5, when: () => true, lines: ['You’ve got to leave them enough to get home on. Otherwise they come back with friends.'] },
    { id: 'roof', pri: 3, when: (f) => f.home && f.wet, lines: ['Rain on the roof, and nobody’s charging me for the roof.'] },
    { id: 'crew', pri: 3, when: (f) => out(f) && f.dog, lines: ['Good crew, that dog. Doesn’t talk, doesn’t drink, always knows where the food is.'] },
    { id: 'card', pri: 4, when: (f) => f.home && !!f.c.gift && !!f.c.named, lines: (f) => [f.c.told === 'b' ? 'Somebody’s written in for the recipe. It was a gale warning. I don’t know what they’ll get.' : 'A captain rang to say the outer passage is clear. Rang to tell me. It never used to go that way round.'] },
  ],
  thessaly: [
    { id: 'third', word: true, pri: 9, when: (f) => out(f) && f.seed === CHOIR && f.q.choir === 'third', lines: ['Listen. No. Under that. That’s her.', 'They’ve given her the bottom line and she hasn’t rushed it once.'], ask: [
      { t: '“Do you want to go in?”', say: ['In a minute. I’ve never heard us from outside.'] }, { t: '“They’re doing it without you.”', say: ['I know. Isn’t it wonderful? I’m going to cry a bit. You needn’t do anything.'] }] },
    { id: 'loud', word: true, pri: 9, when: (f) => out(f) && f.seed === CHOIR && f.q.choir === 'thessaly' && !f.q.mother, lines: ['They’re so loud. I’d forgotten we were this loud.', 'There’s a place in the ground where the humming used to be. Everybody still walks round it.'], ask: [
      { t: '“Are you sorry?”', say: ['I wanted her to hear us angry. She did.', 'I’d like her to hear the rest of it now, and she can’t.'] }, { t: '“They’re free.”', say: ['Yes. Half of them are arguing. I’ve missed it so much.'] }] },
    { id: 'ivorine', pri: 6, when: (f) => out(f) && f.seed === CHOIR && !!f.q.thessaly && f.q.choir !== 'oom', lines: (f) => [f.alive(CHOIR, 'ivy') ? 'Ivorine’s waving. With her whole arm. I’m pretending I haven’t seen so she’ll do it again.' : 'I still rule a line for Ivorine. It’s got one thing written on it.'], emote: 44 },
    { id: 'hush', pri: 5, when: (f) => wild(f) && !!f.prof!.hush, lines: ['Clap. Go on.', 'There. It goes out and nobody brings it back.'] },
    { id: 'juke', pri: 4, when: (f) => f.home && !!f.s.up.jukebox, lines: ['There’s a tune in that box for every number on the dial. It’s flat on all of them. I love it.'] },
    { id: 'storm', pri: 4, when: (f) => wild(f) && f.prof!.law === 'storm', lines: ['Count after the flash. It’s a very slow piece.'] },
    { id: 'forks', pri: 4, when: (f) => wild(f) && f.prof!.biome === 'crystal', lines: ['Every one of these is a tuning fork. Don’t touch.', 'All right. Touch one.'] },
    { id: 'humming', pri: 3, when: (f) => wild(f) && f.people - f.dead >= 4 && night(f) && !f.prof!.hush && !f.feared, lines: ['Somebody behind that shutter’s humming. They don’t know they’re doing it.'] },
    { id: 'taps', pri: 6, when: (f) => out(f) && f.seed === HALDEN && !!f.q.tape, lines: ['Two taps and then a bark. It’s still in the walls here, if you stand close.'] },
    { id: 'fifth', pri: 3, when: (f) => out(f) && f.dog, lines: ['Her bark’s a fifth above her growl. I don’t think anybody’s told her.'] },
    { id: 'gutter', pri: 3, when: (f) => f.home && f.wet, lines: ['The roof’s doing triplets. The gutter’s trying to keep up.'] },
    { id: 'light', pri: 4, when: (f) => f.home && !!f.c.gift && !!f.c.named, lines: (f) => [f.c.told === 'b' ? 'I left that beat empty again last night. By the time I’d turned the page, somebody’d filled it.' : 'It came in early again last night, that light. I’ve started waiting up for it.'] },
  ],
  juno: [
    { id: 'garage', word: true, pri: 10, when: (f) => !f.home && f.seed === f.s.zero && f.room === 'garage' && !f.q.ending && !f.q.greyDead && (!f.q.zeroStage || f.q.zeroStage === 'met'), lines: ['(Her hand goes to the wall without her looking. The light switch is under it.)', 'That’s where it was. That’s where it always was.'], ask: [
      { t: '“Do you want to talk to him?”', say: ['You first. I’ve written mine down. I don’t trust myself to say it in order.'] }, { t: '“You could wait outside.”', say: ['I’ve been waiting outside for nine years.'] }] },
    { id: 'sweeping', word: true, pri: 10, when: (f) => !f.home && f.seed === f.s.zero && f.room === 'garage' && !!f.q.ending, lines: ['I came in to turn the light off. It was off.', 'I used to think I’d shout if I ever stood here again. It’s only a garage. It wants sweeping.'], ask: [
      { t: '“Is there anything you’d like?”', say: ['The voltmeter. It used to have a voice. I’ll tell you on the way home.'] }, { t: '“Let’s go home.”', say: ['Yes. Yours, I mean. The switch is on the wrong side.', 'I’m getting used to it.'] }] },
    { id: 'six', word: true, pri: 8, when: (f) => f.home && !f.q.ending && f.lines >= 6, lines: ['Six. I ruled six lines on that page years ago. I’ve never had to sharpen the pencil for the last one.', 'I want to count them again. No. I don’t.'], ask: [
      { t: '“Count them.”', say: ['(She does. Her lips move.)', 'Six. It’s still six.'] }, { t: '“Will you come with me?”', say: ['Try leaving without me.'] }] },
    { id: 'ink', pri: 5, when: (f) => f.home && !f.q.ending && f.lines >= 3 && f.lines < 6, lines: (f) => [`${NUMBER[f.lines]!} names on that page now. I’ve started using ink.`] },
    { id: 'index', pri: 6, when: (f) => out(f) && f.seed === ARCHIVE && f.alive(ARCHIVE, 'index'), lines: ['Index has refiled the whole north wall by colour. I only turned my back.'] },
    { id: 'nodog', pri: 6, when: (f) => out(f) && f.seed === HALDEN && !!f.q.crumb, lines: ['I marked this street silent and went on to the next one. It never crossed my mind there’d be a dog.'], emote: 45 },
    { id: 'dates', pri: 4, when: (f) => f.home && f.photos >= 3, lines: ['You don’t put the date on the back of your photographs. I’ve done it. I had to guess at two of them.'] },
    { id: 'eyeheight', pri: 3, when: (f) => wild(f) && f.prof!.biome === 'city', lines: ['Read the walls first. People put the truth up at about eye height.'] },
    { id: 'sand', pri: 4, when: (f) => wild(f) && f.prof!.biome === 'glass', lines: ['I know this sand. It gets into the tape. Keep your collar up.'] },
    { id: 'page', pri: 3, when: (f) => out(f) && f.dog, lines: ['I’ve got a page for her. “Stopped. Sniffed. Went on.” It’s the best thing I’ve written in years.'] },
    { id: 'late', pri: 3, when: (f) => f.home && (f.hour >= 22 || f.hour < 5), lines: ['You’re up, too. I was going to listen to the fridge for a bit.'] },
    { id: 'minute', pri: 4, when: (f) => f.home && !!f.c.gift && !!f.c.named, lines: (f) => [f.c.told === 'b' ? 'I played mine back this morning. I didn’t stop it once.' : 'I say those street names when I can’t sleep. It works better than sheep.'] },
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
    { say: [['sable', 'Who’s had my mug?'], ['runa', 'What’s it look like?'], ['sable', 'Blue. Chip in it. Like a mug.'], ['runa', 'It’s on the step. There’s a ring of tea round it and one boot print.'], ['sable', 'Whose boot?'], ['runa', 'Yours.']], join: { who: 'sable', t: 'About your mug', say: ['It isn’t about the mug.', 'It’s a bit about the mug.'] } },
    { say: [['sable', 'You’ve got my mug.'], ['runa', 'I’m looking after it.'], ['sable', 'It’s full of nails.'], ['runa', 'It’s good for nails.']] },
    { say: [['sable', 'Do you sleep with one eye open, or is that just for me?'], ['runa', 'It’s the quiet. There aren’t any trees moving.'], ['sable', 'I miss it rocking.'], ['runa', 'I could kick your crate now and then.'], ['sable', 'Go on, then.']], join: { who: 'runa', t: '“Did you kick the crate?”', say: ['Twice a night. She goes out like a lamp.'] } },
    { say: [['runa', 'There’s tea in this.'], ['sable', 'It’s a mug.'], ['runa', 'Where are my nails?'], ['sable', 'In my chest. Under R.'], ['runa', 'You’ve got an R?'], ['sable', 'I have now.']] },
  ],
  'runa+thessaly': [
    { say: [['thessaly', 'You don’t make any noise when you walk. It’s like being followed by a hat.'], ['runa', 'Thank you.'], ['thessaly', 'I wasn’t sure it was a compliment.'], ['runa', 'It’s the only one there is.']] },
    { say: [['runa', 'What’s that one?'], ['thessaly', 'The fridge. E flat.'], ['runa', 'And that?'], ['thessaly', 'The pipe. G, on a good day.'], ['runa', 'There’s one more.'], ['thessaly', 'I can’t hear one more.'], ['runa', 'Mouse. Under the bench.'], ['thessaly', 'Oh, well done.']], join: { who: 'thessaly', t: '“Is there really a mouse?”', say: ['There is. I went and said hello. She’s got a cousin in the wall.'] } },
    { say: [['thessaly', 'What did you sing, at home?'], ['runa', 'We didn’t. You’d frighten supper.'], ['thessaly', 'Not even a whistle?'], ['runa', 'One. It means “come here”.'], ['runa', '', 51], ['thessaly', 'Runa. That’s a third. You’ve been walking round with a third in your pocket.']] },
    { say: [['runa', '', 51], ['thessaly', '', 51], ['runa', 'You came in late.'], ['thessaly', 'I was leaving you room.'], ['runa', 'Do it again.']], join: { who: 'runa', t: '“Was that you singing?”', say: ['No.', 'It was whistling.'] } },
  ],
  'sable+juno': [
    { say: [['juno', 'Somebody’s been in my drawer.'], ['sable', 'Somebody’s put a hair across it.'], ['juno', 'So you saw the hair.'], ['sable', 'I put it back. It’s a very good hair.']], join: { who: 'juno', t: '“Whose hair is it?”', say: ['Mine. It’s the only one I’d know.'] } },
    { say: [['sable', 'You’ve got a card on me.'], ['juno', 'I’ve got a card on everybody.'], ['sable', 'It says “Pays for things.”'], ['juno', 'I was surprised. So I wrote it down.']] },
    { say: [['juno', 'Did you keep a log? On the boat.'], ['sable', 'Two. One for the harbour and one that was true.'], ['juno', 'Where’s the true one?'], ['sable', 'Over the side. I can remember most of it.'], ['juno', 'I’ve got a blank reel.']] },
    { say: [['sable', 'Page forty. Fog. Didn’t hit anything.'], ['juno', 'Is that all?'], ['sable', 'It was a good day.'], ['juno', 'Then that’s what it says. Do you want to stop?'], ['sable', 'Pass me the mug. There’s sixty pages yet.']], join: { who: 'sable', t: '“Sixty pages?”', say: ['Seventy, if I tell her about the eels.'] } },
  ],
  'thessaly+juno': [
    { say: [['juno', 'Would you mind not humming on the tape?'], ['thessaly', 'I wasn’t humming.'], ['juno', 'Then what’s this?'], ['thessaly', 'That’s the motor.'], ['juno', 'The motor doesn’t change key.']] },
    { say: [['thessaly', 'Why do you stop it there? There’s a breath after.'], ['juno', 'It’s only somebody leaving the room.'], ['thessaly', 'That’s the best bit. That’s when they’ve stopped being careful.']], join: { who: 'juno', t: '“What’s after the breath?”', say: ['Doors, mostly. Somebody laughing in a corridor.', 'I’m going back to the beginning. I’ve got four hundred endings to listen to.'] } },
    { say: [['juno', 'There’s a voice on here with no name on it.'], ['thessaly', 'Play it.'], ['thessaly', 'That’s somebody’s mother. Listen to where she leans.'], ['juno', 'That isn’t evidence.'], ['thessaly', 'No.'], ['juno', '“Somebody’s mother.” I’ve put it in pencil.']] },
    { say: [['juno', 'I left it running this time. After the end.'], ['thessaly', 'What did you get?'], ['juno', 'You. Singing to the kettle.'], ['thessaly', 'Was I flat?'], ['juno', 'I’ve filed it under Keep.']] },
  ],
  'sable+thessaly': [
    { say: [['sable', 'What’s that you’re whistling?'], ['thessaly', 'You. Coming in at the side door.'], ['sable', 'I don’t sound like that.'], ['thessaly', 'You do when nobody owes you anything.']] },
    { say: [['thessaly', 'Teach me one of yours.'], ['sable', 'They’re not for company.'], ['thessaly', 'I’ve conducted forty people through a wet spring. I’ve heard everything.'], ['sable', '“There once was a bosun called Nell—”'], ['thessaly', 'Oh. Oh, no. Go on.']], join: { who: 'thessaly', t: '“What happened to Nell?”', say: ['I couldn’t possibly. I’ve arranged it for four voices.'] } },
    { when: (s) => s.crew.some((c) => c.story === 'sable' && !!c.named), say: [['sable', 'My mother had a voice like yours. Lower. It’d been left out in the rain.'], ['thessaly', 'What did she sing?'], ['sable', 'Weather.'], ['thessaly', 'Oh, that’s the hardest. You have to mean it, and then it might not come.']] },
  ],
  'runa+juno': [
    { say: [['juno', 'You’ve moved my chair.'], ['runa', 'It had its back to the door.'], ['juno', 'I know. I was trying it out.'], ['runa', 'I’ll move it back.']], join: { who: 'juno', t: '“How’s the chair?”', say: ['Facing the wall. I lasted a whole reel.'] } },
    { when: (s) => Number(s.story.traces ?? 0) >= 2, say: [['runa', 'He always went left at a fork. Every camp I’ve seen.'], ['juno', 'He told me he tossed a coin.'], ['runa', 'Then it was a left-handed coin.']] },
    { say: [['juno', 'How do you know when to stop following something?'], ['runa', 'When it starts walking like it’s home.'], ['juno', 'And then what?'], ['runa', 'You go home, too.']] },
  ],
  'runa+crumb': [
    { say: [['runa', 'You go round the bench. You don’t go through it.'], ['crumb', '', 48], ['runa', 'Round.'], ['crumb', '', 44], ['runa', 'That was still through.']] },
    { say: [['runa', 'Somebody’s been here. Which way did they go?'], ['crumb', '', 47], ['runa', 'That’s the post.'], ['crumb', '', 47], ['runa', 'It is fresh post. All right. Good.']] },
    { say: [['runa', 'I’ve put a peg up for you. Low down.'], ['crumb', '', 44], ['runa', 'It’s for the lead. It isn’t for chewing.'], ['crumb', '', 48]], join: { who: 'runa', t: '“That’s a very low peg.”', say: ['She can’t reach the others.', 'I did ask her first.'] } },
  ],
  'sable+crumb': [
    { say: [['sable', 'No. This is my half of the rug.'], ['crumb', '', 44], ['sable', 'That’s also my half of the rug.']] },
    { say: [['sable', 'Here. Old mooring line. Never did me any good. See if you can kill it.'], ['crumb', '', 47], ['sable', 'That’s it. That’s what I wanted to do.']] },
    { say: [['sable', 'I had a ship’s cat. She got off one morning and sat down facing the other way.'], ['crumb', '', 48], ['sable', 'You wouldn’t do that.'], ['crumb', '', 44], ['sable', 'No. You’d be sick in my boots first.']], join: { who: 'sable', t: '“What was the cat called?”', say: ['Purser. She did the accounts. Badly.'] } },
  ],
  'thessaly+crumb': [
    { say: [['thessaly', '', 51], ['crumb', 'Arooo.'], ['thessaly', 'That’s sharp.'], ['crumb', 'Arooo.'], ['thessaly', 'No, you’re right. I was flat.']] },
    { say: [['thessaly', 'When you put your paw down twice, what is it you want?'], ['crumb', '', 48], ['thessaly', 'It’s an upbeat, isn’t it? You want somebody to come in.'], ['crumb', '', 44]] },
    { say: [['thessaly', 'We’ve been working on something. Ready? Two, three—'], ['crumb', 'Wuff.'], ['thessaly', 'Early. Never mind. It’s in the score now.']], join: { who: 'thessaly', t: '“She came in early.”', say: ['She comes in when she’s pleased to see you. I’ve marked it “ad lib”.'] } },
  ],
  'juno+crumb': [
    { say: [['juno', 'Subject came in at four minutes past. Sat down. Declined to comment.'], ['crumb', '', 48], ['juno', 'Subject has now put her chin on the recorder.'], ['crumb', '', 44]] },
    { say: [['juno', 'Four hundred and eleven. I had a card for every one of them.'], ['crumb', '', 48], ['juno', 'I haven’t done one for you. I’m not going to.'], ['crumb', '', 44]], join: { who: 'juno', t: '“No card for Crumb?”', say: ['She can have a biscuit. Cards are for when it’s over.'] } },
    { say: [['juno', 'You’ve eaten the label.'], ['crumb', '', 48], ['juno', 'What did it say?'], ['crumb', '', 44], ['juno', 'I’ll put “dog”.']] },
  ],
};

// ---- what is left lying about -------------------------------------------------------------------------------------------------
/** The mug goes to whoever had it last. */
export const MUG: [beat: string, corner: Four, note: string][] = [
  ['runa+sable.0', 'sable', 'Blue, with a chip in it. It’s the only thing in this corner that isn’t packed.'],
  ['runa+sable.1', 'runa', 'Sable’s blue mug. It’s full of nails.'],
  ['runa+sable.3', 'runa', 'Sable’s blue mug. There’s tea in it. There’s one nail at the bottom.'],
  ['sable+juno.3', 'juno', 'The blue mug’s got a label on it. “Sable’s. Do not file.”'],
];
export const PEG = 'A fifth peg, about as high as your knee. There’s a lead on it. The lead’s been chewed.';
export const ROPE = 'A foot and a half of mooring line. It’s losing.';
