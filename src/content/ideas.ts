// What gets said about an idea: on the wire when it’s passed along, in the street once it’s taken, and by six people at once on the party line.
// {p} is the town it’s got to, {q} is the one that told them, and {a} is somebody who lives there.
import type { Idea, Third } from '../world/ideas.ts';
import type { Rare } from '../world/profile.ts';

interface Told { /** First one town, then the other. */ tell: [string, string]; /** The first day or two. */ new: string; /** Once they’re used to it. */ used: string[]; /** For the journal, when you see it with your own eyes. */ note: string; /** On the party line, when it’s got somewhere by itself. */ far: string }
export const TOLD: Record<Idea, Told> = {
  wake: {
    tell: ['You know what we stopped doing? Going to bed.', 'What, none of you? What do you do with it all?'],
    new: 'I didn’t go to bed last night. I did all the ironing. I ironed a hat.', used: ['We’re open. We’re always open.', 'I had two breakfasts and a long think.', 'It’s ever so quiet at four in the morning. Well, it was.'],
    note: 'Nobody goes to bed in {p} any more. The shops don’t shut.', far: '“—no, all night. The whole of {p}. They got it off {q}. She’s done her windows twice.”',
  },
  level: {
    tell: ['When we have a war, we stop halfway through and change ends.', 'And who wins? Nobody? Don’t they mind?'],
    new: 'They’re saying that next time the raiders come we should ask if they’ve brought a ball.', used: ['Two all. It’s always two all.', 'They’re nice lads, the raiders. Terrible in the air.', 'I’m in goal on Thursday.'],
    note: 'The raiders came to {p}, and they played a match and went home.', far: '“—two all! In {p}! With the RAIDERS! They heard about it in {q}, and they’ve painted lines on the square.”',
  },
  winter: {
    tell: ['We get our winter in by the day. You only pay for what you use.', 'Could we have it on a Tuesday? Only I’ve got a sledge.'],
    new: 'There’s a man coming to see us about a winter. He’s got brochures.', used: ['It’s dear, but it’s real snow.', 'Somebody’s got to buy it. I bought the last one.', 'You can walk right across the pond on a snow day. I’ve been to see the island. It’s mostly ducks.'],
    note: 'They sell winter by the day in {p}. The water freezes, and you can walk over it.', far: '“—by the DAY. They’ve got it in {p} now. They got the idea from {q}. Our Jean’s bought a Wednesday.”',
  },
  sorry: {
    tell: ['Has anybody where you are ever said sorry to the sea?', 'I don’t think it came up. What did we do?'],
    new: 'We’ve picked somebody to say sorry to the water. {a}’s been practising on a bucket.', used: ['{a} said it once, and meant it. It went right out.', 'You can see where my grandad’s boat went down. You can see my grandad’s boat.', 'It’s left us some lovely bits.'],
    note: 'Somebody in {p} said sorry to the sea, and the shore’s gone out.', far: '“—and it just went OUT. In {p}. They’d been told by {q}. She only said sorry. It was waiting to be asked.”',
  },
  song: {
    tell: ['We hold ours up with singing. The houses, I mean.', 'We’ve got nails, mostly. Go on, though. How does it go?'],
    new: 'I sang to the shed last night. It’s standing up straighter. I’m not imagining it.', used: ['Everybody take a wall.', 'We’ve lost our tenor. The library’s leaning.', 'Shout if there’s trouble. Shout in tune, if you can.'],
    note: 'They sing in {p} when there’s trouble, and not one door gave way.', far: '“—the whole street, in parts. {p}. They learned it from {q}, and not so much as a hinge moved.”',
  },
  cake: {
    tell: ['It’s our birthday on Friday. All of us.', 'All of you? On the same— who makes the cake?'],
    new: 'We’ve voted. We’re all having the same birthday. I’ve lost four years.', used: ['Is it today? It isn’t today. I’ll put this back.', 'You’re invited. You’re always invited. Bring a spoon.', 'I’ve wrapped you something. It’s a spoon.'],
    note: 'Everybody in {p} has the same birthday now. It comes round every five days.', far: '“—everybody’s! On the same day! In {p}! {q} started it, and now there isn’t an egg to be had.”',
  },
};
/** The first time two of them turn out to be the same idea. */
export const TURNED: Record<Third, { new: string; note: string; used: string[] }> = {
  party: { new: 'Nobody goes to bed, and it’s always somebody’s birthday. Somebody’s everybody.', note: 'Nobody sleeps in {p}, and everybody’s got the same birthday. So there’s a party, and nobody can think of a reason to stop it.', used: ['It started on Sunday. I don’t know which Sunday.', 'Have you had cake? Have some more cake.', 'I’m only here for my coat. I’ve been here a week.'] },
  snowball: { new: 'They came to raid us. It’d snowed. I don’t know who threw the first one, but it was me.', note: 'In {p} they’ve got winter by the day, and wars that end level. Somebody threw a snowball. Nobody’s bothered with anything else since.', used: ['Duck.', 'We don’t charge for it now. Everybody’s having too nice a time.', 'I’ve got eleven ready behind that wall. Don’t tell anyone.'] },
  shanty: { new: 'We were singing, and there was somebody else on the low part. There’s nobody in the water. We looked.', note: 'They said sorry to the sea in {p}, and then they sang to it. It’s started joining in.', used: ['It comes in on the chorus. It’s never early.', 'It left a crate on the step this morning. It’s ever so thoughtful.', 'You take the high part. It’ll do the low.'] },
};
/** What’s written up, and said, in the places where you can do something about it. */
export const STALL = { shut: 'The shutter’s half down, and somebody’s written OPEN WHEN IT’S DARK on it, and underneath, OBVIOUSLY.', name: 'Night stall' };
export const SNOW = {
  sign: 'Winter', ask: 'WINTER, BY THE DAY. Delivered while you wait. No returns. A snow day lasts till this time tomorrow.', free: 'WINTER. There used to be a price. Somebody’s hit it with a snowball.', on: 'It’s paid for till this time tomorrow. There’s somebody’s breakfast tray at the top of the hill, waiting for the next go.',
  come: 'There’s a bang from somewhere high up, like a mattress being dropped. Then it all comes down at once.', poor: 'You haven’t got enough for a winter',
};
export const SHORE = { crate: 'It’s a trunk with weed on it. It’s been down there long enough to stop minding. There’s a label on it, and the label says PLEASE.', daily: 'There’s a crate on the shore with a bow of weed tied round it. The bow’s very neat.', done: 'It’s empty. There’s a crab in it, measuring up.' };
export const PITCH = { ask: 'Two rucksacks at one end and two at the other. There’s chalk on the ground, and an argument about the chalk.', done: 'They’ve played today. Everybody’s sitting down.', come: ['We’ve brought a ball!', 'Whose is the pitch?', 'Same as last time?'], goal: ['Yes!', 'Get IN!', 'Did you see that? I wasn’t looking.'], off: ['Two all?', 'Good game, good game.', 'Same again next week?'], back: 'It’s got to end level, so one of them’s been taken back. Nobody minds.' };
export const FEAST = {
  board: (n: number): string => (n === 1 ? 'IT’S OUR BIRTHDAY TOMORROW. Bring a spoon.' : `${n} DAYS TO OUR BIRTHDAY. Somebody’s already had a finger in the icing.`),
  table: 'There’s a cake as long as the table, with everybody’s name on it. They’ve left a gap in the icing, and they pass you the pen.', had: 'You’ve had some. You’ve had a corner piece. Leave some for the ones with small plates.', party: 'It’s still going. There’s a different cake from last night, and most of the same people.',
};
/** What they sing at you from across the street when you’re in trouble. */
export const SUNG = ['Hold up the wall, my darling', 'Heave, and stay up, heave', 'And the door won’t give', 'Stand, stand, stand'];

// ---- something somebody’s cousin saw --------------------------------------------------------------------------------------
/** A strange world, the way it sounds by the time it’s been through four kitchens. `place` finishes “somewhere”. Every town adds a bit, and none of it’s quite wrong. */
export const RUMOUR: Record<Rare, { place: string; start: string; more: string[] }> = {
  midnight: { place: 'where nobody’s seen the time', start: '“—my cousin went, and she’d taken a watch, and she said there wasn’t any point.”', more: ['It was my cousin’s neighbour who went. He came home with his eyes like saucers, and he won’t have the big light on.', 'What I heard is that he counted his footsteps, and there was one over.', 'My sister says he sleeps with a lamp now. She says it’s not for him.', 'He won’t say what it was. He says it was very patient.', 'She’s bought a second torch. It’s for the first one.'] },
  mirror: { place: 'where you’ll have been already', start: '“—and he got there, and they said, ‘Did you forget something?’ And he’d never BEEN.”', more: ['He got off the step and somebody told him he’d dropped his glove. He’d still got both gloves.', 'The way I heard it, his watch was on the other wrist when he got home.', 'She says he’s started parting his hair on the other side. His hair hasn’t noticed.', 'They were ever so nice to him there. He says that was the trouble.', 'He’s had a birthday card since. It’s in his own handwriting.'] },
  sleeping: { place: 'where you’ve got to whisper', start: '“—took her shoes OFF, she said. The whole way. Carried them.”', more: ['She won’t have the kettle whistle now. She takes it off just before.', 'It was lovely and warm, she said. Warmer on one side.', 'The ground went up, and then the ground went down. She thought it was her.', 'She says she’d go again. She says she’d wear thicker socks.', 'There’s nothing like it for a bad back, apparently. Lying down on it.'] },
  still: { place: 'where the birds don’t move', start: '“—hanging there, she said. Like a picture of a bird. And then she sneezed, and it went a foot to the left.”', more: ['My cousin saw the birds. He says they were very good about it.', 'He held his breath for a minute, and he says nothing else had to.', 'Somebody’d dropped a cup, he said. He walked all the way round it.', 'He’s a fidget, my cousin. He says it’s the only place he’s ever been told off for it by the weather.', 'He brought a leaf home. It fell off his mantelpiece about a week later.'] },
  flooded: { place: 'where you’ve got to know what time it is', start: '“—and she looked at her watch, and she said, ‘Ooh,’ and she went and stood on a CHAIR.”', more: ['He’s got a line round his good trousers. It’s dead level. It won’t come out.', 'She found a teapot out there. She says it wasn’t broken, only full.', 'They don’t keep anything on the bottom shelf, he says.', 'He got talking, that was his mistake. They were ever so nice about it. They threw him a rope.', 'He says you can see where the garden goes. He says it goes on for ages.'] },
  endless: { place: 'where you’ll have been past already', start: '“—so she went back for her umbrella, and she’d already HAD it, and there it was, still on the hook.”', more: ['He went out for a paper, my uncle. He was out of the door, and then he was coming in.', 'She counted the chairs, she said. She wished she hadn’t.', 'My brother followed some footprints there. He says it’s funny how you don’t know your own feet.', 'It’s a very nice road. She says you can’t fault the road.', 'It was ten to four when he went in. He’s sure about that, he says. He’s sure about it several times.'] },
  backwards: { place: 'where they say goodbye when you get there', start: '“—and they were WAVING, and she’d only just put her bag down.”', more: ['She said goodbye to everybody, and they looked ever so pleased to meet her.', 'He got in a fight there. He says he won it by leaving.', 'It rained up his trouser leg. He showed us the trousers.', 'He told us the end first, and then he couldn’t remember how it started.', 'He paid for his tea, and they gave him the tea, and he was thirsty. In that order.'] },
};
