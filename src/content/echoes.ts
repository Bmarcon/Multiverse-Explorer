// What places say once you have been and gone. {n} is you, {a} and {b} are whoever it concerns, {p} is the place.

/** Two people who found the third way, some days on, at one table. */
export interface Supper { meal: [a: string, b: string][]; a: [loser: string, winner: string]; b: [loser: string, winner: string] }
export const SUPPER: Record<string, Supper> = {
  well: { meal: [['Pass the jug. Go on, fill it right up.', 'Listen. No drip. Lovely.']], a: ['I can still hear it running at night. Nobody asks.', 'Two buckets. I counted. So did {b}.'], b: ['Drew another line this morning. Lower.', 'Quiet night on the well. Dry one, too.'] },
  debt: { meal: [['That rafter’s out by a thumb.', 'That rafter’s keeping your soup dry.']], a: ['I built that roof. I go round by the road now.', 'Goat’s back at {b}’s. Third time this week.'], b: ['Forty credits. I say it under my breath when it rains.', 'Paid is paid. We’ve stopped saying good morning.'] },
  grave: { meal: [['There’s marrows up on that ridge the size of my leg.', 'She’d have liked this. She’d have said it needed salt.']], a: ['I go up there and I can’t find her.', 'Good crop. Nobody’s mentioned it.'], b: ['I can count the beans in this.', 'I took flowers up. {a} watched me from the gate.'] },
  machine: { meal: [['Is it asleep?', 'Keep your voice down and pass the bread.']], a: ['I’ve still got the hammer. Nothing to hit.', 'Good money. {b} won’t touch a crumb of what it bought.'], b: ['I had a buyer. I had the letter written.', 'Found another bit of it in the garden today.'] },
  medicine: { meal: [['Eat. You’re on watch till six.', 'Your boy’s had three helpings. I counted them going in.']], a: ['Somebody’s got to watch that road. With a cough.', 'He’s running about. I can’t look at the lookout.'], b: ['Four nights. I could draw you that ceiling.', 'The boy’s better. {a} still crosses the road.'] },
  hider: { meal: [['He’s had the last potato again.', 'He’s nineteen. There is no last potato.']], a: ['I left the blanket where he folded it.', 'Nobody ever came for him. I keep thinking about that.'], b: ['I sit facing the road. Someone has to.', 'He’s good with the animals. {a} won’t have the milk.'] },
  bell: { meal: [['Hear that? Here they come. All together.', 'I can hear the gap after it, too. Nothing in it.']], a: ['Put a bar on my door. Then another one.', 'I ring it. Then I stand there hoping.'], b: ['I hold the rope some mornings. I don’t pull it.', 'Doors are holding. {a} hasn’t knocked on mine.'] },
  letter: { meal: [['She’s beaten me to the gate again.', 'She’s saved him a chair. You’re sat in it.']], a: ['I look for the post every morning. I know where it went.', 'She smiled at me today. I wish she wouldn’t.'], b: ['I was trying to save her a winter.', 'She reads it out loud. {a} leaves the room.'] },
  bridge: { meal: [['Who’s for the other side?', 'We’re on the other side. Eat your lunch.']], a: ['My brother waves. That’s all we can do from here.', 'Nobody’s going through it now. {b} says nobody’s going over it, either.'], b: ['I stand at the end and count them across.', 'I held my breath the whole way. {a} held a rope out and didn’t say a word.'] },
  portrait: { meal: [['Don’t look at me. Look at her.', 'I can’t tell which of you wants the salt.']], a: ['There’s a nail in that wall and nothing on it.', 'I can eat in there now. Nobody sits with me.'], b: ['I eat on the step. She can have the hall.', '{a} says the eyes follow you. I’ve started to see it.'] },
  dam: { meal: [['Mind the bones.', 'I can see the bones. That’s the marvel of it.']], a: ['Lovely light. Shows you right to the bottom of an empty net.', 'I leave a lamp on for {b}. It’s been turned off by morning.'], b: ['I know this house by the bruises now.', 'Good catch. Left two on {a}’s step. The cat had them.'] },
  cook: { meal: [['It wants raisins.', 'It says so nowhere on the tin.']], a: ['She wrote it on my apron. I’ve still got the apron.', 'Raisins. Nobody’s said a word. Nobody’s had seconds, either.'], b: ['I can smell it from the road. I walk on.', 'Full house tonight. {a}’s chair’s empty.'] },
  ghost: { meal: [['That’s the fourth chick. What do they eat?', 'Your mice. You’re welcome.']], a: ['I leave the attic window on the latch. Nothing’s come back.', 'Silent up there. I lie awake listening to it.'], b: ['It’s walking about again. In boots, I swear.', 'It knows all the words to that one now.'] },
  name: { meal: [['Four more guests. All of them asked after the trousers.', 'To Farmer Grieve. Long may he sit.']], a: ['I painted over my own name this week.', 'Somebody asked for their money back. I showed them the wall.'], b: ['I’ve got a tin of yellow paint and nowhere to put it.', 'Another letter asking what happened. I’ve begun making things up.'] },
  clockhand: { meal: [['What time do you make it?', 'Supper.']], a: ['I wave through the glass. They’re asleep.', 'Right to the second. Nobody’s thanked me for it.'], b: ['I’ve stopped looking up at it.', 'We had our eleven minutes. {a} stood under the clock for all of them.'] },
  visitor: { meal: [['You’re in my chair.', 'You’re both in your chair. Budge up.']], a: ['They’d washed everything up before they went.', 'I’ve got my bed back. I keep putting out two cups.'], b: ['I get the floor. My own face gets the pillow.', 'They’re no trouble. {a}’s the one who won’t talk to me.'] },
};
export const TABLE = ['A cloth, a loaf and two knives. Somebody’s elbow has been in the butter.', 'A third plate, turned upside down to keep the dust off. They push the bench out with one foot until you sit.', 'The third plate’s been used today. It’s back where it was, upside down.'];
export const SCREEN = ['A line of fence down the middle of nothing. {l}’s side has been swept.', 'A sheet hung out between two houses. It’s bone dry. It’s been up for days.'];

/** A place that thinks the world of you. */
export const HERO = {
  hello: ['{n}! Somebody put the kettle on. No, the good one.', 'There’s a stool with your name on it. I’m not being polite. Somebody carved it.', 'They told me you were taller.', 'My neighbour bet me a cabbage you’d not be back. Hold still while I fetch a witness.', 'Hold on. I told the children I’d shake your hand. There.', 'You can’t pay for that. You can carry it, though.'],
  notice: ['It’s {n}!', '{n}! Over here!', 'Look who it is!', 'Put it down! {n}’s here!', 'You’re back!', 'Told you. Told you that was the noise.'],
  sign: ['“{N} WAS HERE.” Under it, in a different hand, “And can be again.”', '“WELCOME, {N}.” Then, much smaller, where the paint was running out, “and anyone else.”', '“PLEASE LAND HERE.” They’ve painted your portal turning the wrong way. It’s very well done.'],
  basket: ['A basket with a cloth tucked round it. “For {n}. This means nobody else. This means {a}.”', 'Still warm. The label says “{n}”, and then, in case of doubt, there’s a drawing of your coat.'],
  empty: 'Crumbs, and the cloth folded in four. Somebody means to fill it again.',
  kid: ['I’m {n}! Stand back! I’ve done this before!', 'You can’t stand there. That’s another world.', 'Bzzt. I’m in seed nine now. Everything’s the same but it’s my birthday.', 'No, YOU be the monster. I was the monster yesterday.', '{n} doesn’t have a bedtime. I asked.'],
  meet: ['I’m {n}. I go through the hoop and I help people and then I have to go home for my tea.', 'You can be the dog.'], reply: '“I’d be honoured.”', after: 'You have to sit. Then I say good girl. Then we save everyone.',
};
/** A place that is afraid of you. */
export const FEAR = {
  hello: ['Take what you came for. Please don’t go round the back.', 'Whatever it was, it wasn’t me.', 'I’ll stand here, if that’s all right. Where you can see my hands.', 'We heard the ring. Everybody heard it.', 'You’ll want to be on your way. I’m not telling you. I’m only saying it out loud.'],
  notice: ['Inside. Now.', 'Don’t look round.', 'Walk. Don’t run.', 'Shh. They’re here.', 'Get the door.'],
  friend: ['I told them you’re all right. I’m not sure they’re listening.', 'You’ve frightened them. I don’t want to be frightened too.'],
  mend: ['Went past your window. Didn’t duck. I thought you’d like to know.', 'I’m still cross. I’ve stopped being scared.'],
  shop: ['Shutters, and a new padlock. On the other side somebody stops breathing until you move on.', 'Nail holes in the frame where the boards were. The shutter’s up by a hand.'],
  list: ['“GO IN WHEN YOU HEAR IT.” Under the words, a chalk drawing of a ring.', 'The drawing of the ring’s half rubbed out. Nobody’s finished the job.'],
  warn: ['That’s close enough.', 'Last time I ask. Go round.', 'Right.'],
};
export const GRAVE = ['Candles in jam jars on {a}’s step. Somebody has moved the boots to the dry side.', '“{A}.” There’s room left underneath. Nobody could agree what to put.', '“{A}. FROM HERE.” They must have agreed.'];
export const MOURN = ['I come and tell them what the weather’s doing.', 'You can stand there if you like. You can’t stand here.'];
export const WATCH = ['Sacks, stakes and a lantern. Somebody has scratched a line for each raider. It’s a flattering number.', 'A chalked rota. “MON {a}. TUES {b}. WED {a}. THURS {b}, if the knee’s better.”'];
export const LOST = ['They took the scales. Everything’s “about a pound” until further notice.', 'A window boarded from the inside. “Back when the glass comes.”', 'New glass. There’s a thumbprint in the putty.'];
export const CARTER = { crates: 'Three crates, and a wheel with a splint on it. “Back Thursday. Please don’t let anybody sit on the eggs.”', hello: ['See these boots? Both on the right way up. I check every morning.', 'You lifted, I talked. I’ve told it the other way round once or twice.', 'New axle. It squeaks in a friendlier way.'] };
export const ROBBED = ['What’s left of a cart. Somebody’s been round picking up the nails.', '“LOST. One cart’s worth. If it was you, we’d still like the wheel back.”', 'Shut. “Gone to live with my sister. She has a wall.”'];
export const MACHINE = { alone: ['“LANDING AREA SWEPT.” It’s swept a good way past the landing area.', '“AWAITING RECIPIENT.” A light turns towards you. “RECIPIENT ARRIVED.”', '“QUIET TODAY.” It thinks about this. “QUIET YESTERDAY.”'], town: ['“DOOR HELD.” There’s no door. It holds one hand up very carefully until you’ve gone past.', '“PARCEL DELIVERED. RECIPIENT PLEASED. RECIPIENT SAID STOP KNOCKING.”', '“THIS UNIT WAS LEFT. THIS UNIT WAS FOUND.” It goes back to its watering.'], row: 'Pebbles in a row, swept round one by one. Every one of them has been given a face.' };
export const SCRAPPED = ['The rest of the machine. A light’s still going, down where you couldn’t reach it.', 'Somebody has put a blanket over it. The light shows through the weave.', 'Flowers. The light’s out.'];
export const THANKS_AT: Record<string, string> = {
  fetch: '{a} has been round everything with a pot of labels. One of the labels is you. It’s stuck on very straight.', hunt: 'A lamp on the short path. {a} has started leaving it lit.', deliver: '{a} has put a letterbox up. The parcel string’s been saved, wound and hung on the flag.', find: 'On {a}’s sill, the little thing you found. Somebody’s been dusting round it.',
  clear: 'Washing, right out past the last fence. {a} hasn’t dared hang it there for months.', thief: 'The winter fund box, back where everybody can see it. {a} has written “COUNTED” on it, with a date. Then another date.', courier: 'A letter in the window with its back to the glass, so that nobody can read it. {a} must walk past it all day.', bounty: '',
};
export const DEN = ['Birds. You hadn’t noticed there weren’t any.', 'A blanket, two plates and a view. This used to be the reason nobody came up here.', 'Grass is coming up through the claw marks.'];
export const CAMP = ['Your old campfire. It’s still warm in the middle.', 'Your old campfire. Somebody has moved one of the stones. There’s room for two now.', 'The fire’s lit. Nobody’s here. Two cups, and one of them’s clean.'];
export const TENDED = ['The flowers you’d have brought, if you’d thought of it. Somebody thought of it.', 'Fresh flowers. The old ones have been tied up in a bundle and kept.'];

/** One line for the journal, the first time each thing is seen. */
export const NOTES: Record<string, string> = {
  'fear:1': '{p}. They stopped talking when they saw me. I know what that’s about.', 'fear:2': 'There are boards up in {p}. I walked past them as slowly as I could.', 'fear:3': '{p} has put a watch out. The watch is for me.', 'fear:easing': 'Some of the boards are down in {p}. I didn’t say anything about it. Nor did they.',
  'hero:1': 'People waved at me in {p}. I looked behind me first.', 'hero:2': 'Somebody in {p} left a basket out with my name on it.', 'hero:3': 'There’s a sign with my name on it in {p}. A child there is being me. They’re better at it.',
  'meal:1': '{a} and {b} were standing on the same side of the road in {p}.', 'meal:2': '{a} and {b} are eating at one table in {p}. I heard them before I saw them.', 'meal:3': 'They’ve laid a third place at that table in {p}.',
  'feud:1': '{l} had their back to the street in {p}. I did that. I’d do it again, I think.', 'feud:2': 'There’s a fence in {p} that doesn’t keep anything in.', 'feud:3': '{l} has hung a sheet up so as not to see {w}. It’s been out for days.',
  'grave:1': 'Candles on {a}’s step in {p}.', 'grave:2': 'They’ve cut a stone for {a} in {p}. I read it. I was meant to.', 'grave:3': 'Somebody still sits with {a} in {p}.',
  'watch:1': '{p} has built itself a barricade.', 'watch:2': '{p} has a watch rota. Somebody’s knee is mentioned.', 'watch:3': '{p} sleeps better, they say. They take turns not to.',
  'raidlost:1': 'I wasn’t quick enough in {p}. They’re managing without scales.', 'raidlost:2': 'One of the windows in {p} is still waiting for glass.', 'raidlost:3': 'The window’s mended in {p}.',
  'cart:1': 'The carter got as far as {p}. The eggs did too.', 'cart:2': 'The carter’s taken a pitch in {p}. He tells people he had it under control.', 'cart:3': 'The carter’s still in {p}. He’s bought a second hat.',
  'rob:1': 'What I left of that cart’s still lying in {p}.', 'rob:2': 'There’s a notice up in {p} about a cart. It’s politer than I deserve.', 'rob:3': 'That carter won’t be coming back to {p}.',
  'mend:1': 'The machine I mended in {p} was waiting for me.', 'mend:2': 'The machine in {p} has found itself a job.', 'mend:3': 'The machine in {p} collects pebbles. It gives them faces.',
  'scrap:1': 'There was still a light on in what I left of that machine in {p}.', 'scrap:2': 'Somebody in {p} has covered the machine up. As if it might be cold.', 'scrap:3': 'The light’s gone out in {p}.',
  'thanks:2': '{a} has kept something of mine where people can see it, in {p}.', 'thanks:3': '{a} still has it out, in {p}.',
  'den:1': 'There are birds up at the den in {p}.', 'den:2': 'Somebody had lunch where that thing used to live in {p}.', 'den:3': 'The den in {p} is just a nice bit of rock now.',
  'camp:1': 'My fire in {p} was still warm.', 'camp:2': 'Somebody has sat at my fire in {p}. They made room.', 'camp:3': 'My fire was lit in {p} when I got there. I didn’t see who. I washed the other cup.',
  'tended:2': 'Somebody else visits that grave in {p}.', 'tended:3': 'They keep the old flowers, in {p}.',
};
/** When the sky turns, whoever is nearest says so on the way in. */
export const SQUALL: Record<string, string[]> = {
  rain: ['My washing!', 'In! In!', 'It said it would hold off.'], snow: ['Can’t see my own hands. In!', 'That’s us till teatime.', 'Shut the door after you!'], dust: ['Eyes shut, mouth shut. In!', 'There goes the step I swept.', 'Sand! Get the pie in!'], ashfall: ['Not on the clean sheets!', 'Hats! Hats!', 'In, before it gets in the tea.'],
  any: ['Hold on to your hat!', 'In! In!', 'That was my hat.'],
};
/** Rung through by somebody who lives there and likes you. */
export const CALLS: Record<string, string> = {
  hero: 'They’ve painted a sign. I’m not saying any more than that. I held the ladder.', meal: 'You know {a} and {b}? Same table. Both of them sitting down. I thought you’d want to see it with your own eyes.', feud: '{l} won’t come out while {w}’s in the street. I’m not blaming you. I’m telling you.',
  watch: 'We’ve got a rota now. I’m Tuesdays. It’s cold on a Tuesday.', cart: 'That carter of yours has taken a pitch. He’s telling everybody you hardly had to lift.', mend: 'Your machine’s still going. It’s watered my doorstep twice today. It hasn’t got a plant on it.', den: 'People are taking their lunch up to that den. I wouldn’t. But they are.',
  raidlost: 'We’re putting the window back in. Come and see it with something in it.', thanks: '{a} won’t stop showing people what you did. Come and be embarrassed.',
};
/** What the pedlar has picked up along the way. No pedlar ever says who told him. */
export const RUMOURS: Record<string, string> = {
  fear: '“Did a bit of business in {p}. Through a letterbox. They thought I might be you.”', grave: '“They’ve cut a new stone in {p}. I didn’t ask who for. They looked at me as if I knew you.”', rob: '“There’s a notice up in {p} about a wheel. I said I’d ask around. So I’m asking.”', scrap: '“Something under a blanket in {p}. Still had a light in it, last I went by.”',
  camp: '“{p}. Nobody lives there, do they? Only there was a fire going.”', tended: '“Sold a bunch of flowers in {p}. There’s nobody in {p}. I took the money anyway.”', hero: '“They’re doing signs in {p}. I said I’d met you. I got a free pie.”', meal: '“Best supper of the week in {p}. The pair of them never stopped arguing about salt.”',
  feud: '“In {p} they asked me which side I was on. I said the outside.”', watch: '“{p}’s got itself a watch. They searched my hat.”', cart: '“Competition in {p}, now. Fellow with a cart. Speaks highly of you.”', mend: '“There’s a machine in {p} that tried to deliver me.”', den: '“They have picnics up at the den in {p}. I sold them a blanket.”', raidlost: '“Shifted some window glass in {p}. Cheap. I’m not made of stone.”', thanks: '“Somebody in {p} has you on a shelf. In a manner of speaking.”',
};
