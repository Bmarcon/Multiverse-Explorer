// What places say once you have been and gone. {n} is you, {a} and {b} are whoever it concerns, {p} is the place.

/** Two people who found the third way, some days on, at one table. */
export interface Supper { meal: [a: string, b: string][]; a: [loser: string, winner: string]; b: [loser: string, winner: string] }
export const SUPPER: Record<string, Supper> = {
  well: { meal: [['Pass the jug. Go on, fill it to the top.', 'Listen. No drip. Lovely.']], a: ['I can still hear water running at night. Nobody asks me about it.', 'Two buckets each. I counted mine, and so did {b}.'], b: ['I marked the well again this morning. It’s lower.', 'Quiet night watching the well. Dry one, too.'] },
  debt: { meal: [['That rafter’s out by a thumb’s width.', 'That rafter’s keeping the rain out of your soup.']], a: ['I built that roof. Now I go the long way round, by the road.', 'The goat’s back at {b}’s house. Third time this week.'], b: ['Forty credits. I mutter it under my breath when it rains.', 'Paid is paid. We’ve stopped saying good morning.'] },
  grave: { meal: [['There are marrows up on that ridge as thick as my leg.', 'She’d have liked this. She’d have said it needed salt.']], a: ['I go to where the graves were, and I can’t find her.', 'It’s a good crop. Nobody’s mentioned where it grew.'], b: ['There’s so little in this soup I can count the beans.', 'I took flowers up to the grave. {a} watched me from the gate.'] },
  machine: { meal: [['Is it asleep?', 'Keep your voice down and pass the bread.']], a: ['I’ve still got the hammer, and nothing left to hit.', 'It was good money. {b} won’t eat a crumb of anything it bought.'], b: ['I had a buyer. I’d written them the letter.', 'I found another piece of that machine in the garden today.'] },
  medicine: { meal: [['Eat up. You’re on watch till six.', 'Your boy’s had three helpings. I watched every one go in.']], a: ['Somebody has to watch that road, even with a cough.', 'The boy’s running about. I can’t bring myself to look up at the lookout.'], b: ['Four nights I sat up with him. I could draw you that ceiling.', 'The boy’s better. {a} still crosses the road to avoid me.'] },
  hider: { meal: [['He’s had the last potato again.', 'He’s nineteen. To him there’s no such thing as the last potato.']], a: ['I left the blanket where he folded it.', 'Nobody ever came looking for him. I keep thinking about that.'], b: ['I sit facing the road. Somebody has to.', 'He’s good with the animals. {a} won’t take any of the milk.'] },
  bell: { meal: [['Hear that? Here come the night workers, all together.', 'I can hear the quiet after the bell. Nothing answers it.']], a: ['I put a bar across my door. Then a second one.', 'I ring the bell at dawn. Then I stand there, hoping.'], b: ['Some mornings I hold the bell rope. I don’t pull it.', 'The doors are holding. {a} hasn’t knocked on mine.'] },
  letter: { meal: [['She’s beaten me to the gate again.', 'She’s saved her son a chair. You’re sitting in it.']], a: ['I watch for the post every morning, and I know where that letter went.', 'She smiled at me today. I wish she wouldn’t.'], b: ['I was only trying to spare her one bad winter.', 'She reads the letter out loud. {a} leaves the room.'] },
  bridge: { meal: [['Who’s for the other side?', 'We’re already on the other side. Eat your lunch.']], a: ['My brother waves. That’s all we can do from here.', 'Nobody’s going through it now. {b} says nobody’s going over it either.'], b: ['I stand at the end of it and count them across.', 'I held my breath the whole way over. {a} held out a rope and didn’t say a word.'] },
  portrait: { meal: [['Don’t look at me. Look at her.', 'I can’t tell which of you wants the salt.']], a: ['There’s a nail in that wall with nothing hanging on it.', 'I can eat in the hall now. Nobody sits with me.'], b: ['I eat on the step. She can have the hall.', '{a} says the portrait’s eyes follow you. I’ve started to see it.'] },
  dam: { meal: [['Mind the bones.', 'I can see the bones. That’s what’s so marvellous.']], a: ['Lovely clear light. It shows you right to the bottom of an empty net.', 'I leave a lamp lit for {b}. By morning somebody’s turned it off.'], b: ['I know this house by where I’ve bumped into it.', 'Good catch today. I left two on {a}’s step, and the cat had them.'] },
  cook: { meal: [['It wants raisins.', 'The recipe on the tin doesn’t say that anywhere.']], a: ['She wrote the recipe on my apron. I’ve still got the apron.', 'Raisins. Nobody’s said a word, and nobody’s had seconds either.'], b: ['I can smell that cooking from the road. I walk on by.', 'Full house tonight. {a}’s chair is empty.'] },
  ghost: { meal: [['That’s the fourth chick. What do they eat?', 'Your mice. You’re welcome.']], a: ['I leave the attic window unlatched. Nothing’s come back.', 'It’s silent up there. I lie awake listening to it.'], b: ['It’s walking about again. In boots, I’d swear.', 'It knows all the words to that song now.'] },
  name: { meal: [['Four more guests, and every one of them asked about the trousers.', 'To Farmer Grieve. Long may he sit down.']], a: ['I painted over my own name on the sign this week.', 'Somebody asked for their money back. I pointed at the sign.'], b: ['I’ve got a tin of yellow paint and nowhere to use it.', 'Another letter asking what happened. I’ve started making things up.'] },
  clockhand: { meal: [['What time do you make it?', 'Supper time.']], a: ['I wave through the glass. They’re asleep.', 'The clock’s right to the second. Nobody’s thanked me for it.'], b: ['I’ve stopped looking up at the clock.', 'We got our extra eleven minutes. {a} stood under the clock for all of them.'] },
  visitor: { meal: [['You’re in my chair.', 'You’re both in your chair. Budge up.']], a: ['They’d washed everything up before they left.', 'I’ve got my bed back. I keep putting out two cups.'], b: ['I get the floor, and my own face gets the pillow.', 'The visitor’s no trouble. It’s {a} who won’t talk to me.'] },
};
export const TABLE = ['A tablecloth, a loaf and two knives. Someone’s elbow has been in the butter.', 'A third plate, turned upside down to keep the dust off. They push the bench out with one foot so you’ll sit.', 'The third plate has been used today. It’s back where it was, upside down.'];
export const SCREEN = ['A fence runs down the middle of nothing. {l}’s side has been swept.', 'A sheet is hung up between two houses. It’s bone dry, and has been there for days.'];

/** A place that thinks the world of you. */
export const HERO = {
  hello: ['{n}! Somebody put the kettle on. No, the good one.', 'There’s a stool with your name on it. I mean it: somebody carved it.', 'They told me you were taller.', 'My neighbour bet me a cabbage you’d never come back. Hold still while I fetch a witness.', 'Wait. I told the children I’d shake your hand. There.', 'Put your money away. You can carry it home, though.'],
  notice: ['It’s {n}!', '{n}! Over here!', 'Look who it is!', 'Put it down! {n}’s here!', 'You’re back!', 'Told you. Told you that was the noise.'],
  sign: ['“{N} WAS HERE.” Underneath, in different handwriting: “And can be again.”', '“WELCOME, {N}.” Then, much smaller, where the paint was running out, “and anyone else.”', '“PLEASE LAND HERE.” They’ve painted your portal swirling the wrong way. It’s very well done.'],
  basket: ['A basket with a cloth tucked round it. “For {n}. This means nobody else. This means {a}.”', 'Still warm. The label says “{n}”, and in case of any doubt there’s a drawing of your coat.'],
  empty: 'Crumbs, and the cloth folded in four. Somebody means to fill it again.',
  kid: ['I’m {n}! Stand back! I’ve done this before!', 'You can’t stand there. That’s another world.', 'Bzzt. I’m in world nine now. Everything’s the same, except it’s my birthday.', 'No, YOU be the monster. I was the monster yesterday.', '{n} doesn’t have a bedtime. I asked.'],
  meet: ['I’m {n}. I go through the hoop and help people, and then I have to go home for my tea.', 'You can be the dog.'], reply: '“I’d be honoured.”', after: 'You have to sit. Then I say good girl. Then we save everyone.',
};
/** A place that is afraid of you. */
export const FEAR = {
  hello: ['Take what you came for. Please don’t go round the back.', 'Whatever it was, it wasn’t me.', 'I’ll stand here, if that’s all right, where you can see my hands.', 'We heard the ring. Everybody heard it.', 'You’ll want to be on your way. I’m not telling you to. I’m just saying it out loud.'],
  notice: ['Inside. Now.', 'Don’t look round.', 'Walk. Don’t run.', 'Shh. They’re here.', 'Get the door.'],
  friend: ['I told them you’re all right. I’m not sure they’re listening.', 'You’ve frightened them. I don’t want to be frightened as well.'],
  mend: ['I walked past your window and didn’t duck. I thought you’d like to know.', 'I’m still cross. I’ve stopped being scared.'],
  shop: ['Shutters and a new padlock. Somebody inside holds their breath until you move on.', 'There are nail holes where the boards used to be. The shutter is up a hand’s width.'],
  list: ['“GO IN WHEN YOU HEAR IT.” Underneath is a chalk drawing of a ring.', 'The chalk ring has been half rubbed out. Nobody finished the job.'],
  warn: ['That’s close enough.', 'Last time I ask. Go round.', 'Right.'],
};
export const GRAVE = ['Candles in jam jars on {a}’s step. Somebody has moved the boots under cover.', '“{A}.” There’s space left underneath. Nobody could agree on what to put.', '“{A}. FROM HERE.” They must have agreed in the end.'];
export const MOURN = ['I come and tell them what the weather’s doing.', 'You can stand there if you like. You can’t stand here.'];
export const WATCH = ['Sacks, stakes and a lantern. Somebody has scratched a mark for every raider they’ve seen off. It’s a generous count.', 'A chalked rota: “MON {a}. TUES {b}. WED {a}. THURS {b}, if the knee’s better.”'];
export const LOST = ['The raiders took the scales. Everything is “about a pound” until further notice.', 'A window boarded from the inside. “Back when the glass comes.”', 'New glass, with a thumbprint in the putty.'];
export const CARTER = { crates: 'Three crates, and a wheel with a splint on it. “Back Thursday. Please don’t let anybody sit on the eggs.”', hello: ['See these boots? Both on the right way up. I check every morning.', 'You did the lifting and I did the talking. I’ve told it the other way round once or twice.', 'New axle. It squeaks in a friendlier way.'] };
export const ROBBED = ['What’s left of a cart. Somebody’s been round picking up the nails.', '“LOST: one cart’s worth of goods. If it was you, we’d still like the wheel back.”', 'Shut. “Gone to live with my sister. She has a wall.”'];
export const MACHINE = { alone: ['“LANDING AREA SWEPT.” It has swept a long way past the landing area.', '“AWAITING RECIPIENT.” A light turns towards you. “RECIPIENT ARRIVED.”', '“QUIET TODAY.” It thinks about this. “QUIET YESTERDAY.”'], town: ['“DOOR HELD.” There’s no door. It holds up one hand very carefully until you’ve gone past.', '“PARCEL DELIVERED. RECIPIENT PLEASED. RECIPIENT SAID STOP KNOCKING.”', '“THIS UNIT WAS LEFT BEHIND. THIS UNIT WAS FOUND.” It goes back to its watering.'], row: 'A row of pebbles, each swept round separately. Every one has been given a face.' };
export const SCRAPPED = ['The rest of the machine. A light is still on, somewhere you couldn’t reach.', 'Somebody has put a blanket over it. The light shows through the weave.', 'Flowers. The light’s out.'];
export const THANKS_AT: Record<string, string> = {
  fetch: '{a} has been round labelling everything. One of the labels has your name, and it’s stuck on very straight.', hunt: 'A lamp on the short path. {a} has started leaving it lit.', deliver: '{a} has put up a letterbox. The parcel string has been saved, wound up and hung on the flag.', find: 'The little thing you found is on {a}’s windowsill. Somebody has been dusting round it.',
  clear: 'Washing, strung right out past the last fence. {a} hasn’t dared hang it there for months.', thief: 'The winter fund box, back where everyone can see it. {a} has written “COUNTED” on it, with a date, and then another date.', courier: 'A letter stands in the window facing inward, so nobody can read it from outside. {a} must walk past it all day.', bounty: '',
};
export const DEN = ['Birds. You hadn’t noticed there weren’t any.', 'A blanket, two plates and a view. This used to be why nobody came up here.', 'Grass is coming up through the claw marks.'];
export const CAMP = ['Your old campfire. It’s still warm in the middle.', 'Your old campfire. Somebody has moved one of the stones, so there’s room for two.', 'The fire’s lit and nobody’s here. There are two cups, and one is clean.'];
export const TENDED = ['Flowers, the ones you’d have brought if you’d thought of it. Somebody did.', 'Fresh flowers. The old ones have been tied up in a bundle and kept.'];

/** One line for the journal, the first time each thing is seen. */
export const NOTES: Record<string, string> = {
  'fear:1': '{p}. They stopped talking when they saw me. I know why.', 'fear:2': 'There are boards over the windows in {p}. I walked past them as slowly as I could.', 'fear:3': '{p} has posted a watch. The watch is for me.', 'fear:easing': 'Some of the boards have come down in {p}. I didn’t mention it, and nor did they.',
  'hero:1': 'People waved at me in {p}. I looked behind me first.', 'hero:2': 'Somebody in {p} left out a basket with my name on it.', 'hero:3': 'There’s a sign with my name on it in {p}. A child there is pretending to be me, and is better at it.',
  'meal:1': '{a} and {b} were standing on the same side of the road in {p}.', 'meal:2': '{a} and {b} are eating at one table in {p}. I heard them before I saw them.', 'meal:3': 'They’ve laid a third place at that table in {p}.',
  'feud:1': '{l} turned their back on the street in {p}. I did that. I think I’d do it again.', 'feud:2': 'There’s a fence in {p} that isn’t keeping anything in.', 'feud:3': '{l} has hung up a sheet so as not to see {w}. It’s been up for days.',
  'grave:1': 'Candles on {a}’s step in {p}.', 'grave:2': 'They’ve cut a headstone for {a} in {p}. I read it. I was meant to.', 'grave:3': 'Somebody still sits with {a} in {p}.',
  'watch:1': '{p} has built itself a barricade.', 'watch:2': '{p} has a watch rota. Somebody’s knee gets a mention.', 'watch:3': '{p} sleeps better now, they say. They take turns staying awake.',
  'raidlost:1': 'I wasn’t quick enough in {p}. They’re managing without scales.', 'raidlost:2': 'One of the windows in {p} is still waiting for glass.', 'raidlost:3': 'The window’s mended in {p}.',
  'cart:1': 'The carter made it to {p}, and so did the eggs.', 'cart:2': 'The carter has set up a stall in {p}. He tells people he had it all under control.', 'cart:3': 'The carter’s still in {p}. He’s bought a second hat.',
  'rob:1': 'What’s left of that cart I robbed is still lying in {p}.', 'rob:2': 'There’s a notice about a cart up in {p}. It’s politer than I deserve.', 'rob:3': 'That carter won’t be coming back to {p}.',
  'mend:1': 'The machine I mended in {p} was waiting for me.', 'mend:2': 'The machine in {p} has found itself a job.', 'mend:3': 'The machine in {p} collects pebbles and gives them faces.',
  'scrap:1': 'There was still a light on in what was left of that machine in {p}.', 'scrap:2': 'Somebody in {p} has covered the machine up, as if it might be cold.', 'scrap:3': 'The light’s gone out in {p}.',
  'thanks:2': '{a} has something of mine on show, in {p}.', 'thanks:3': '{a} still has it on show, in {p}.',
  'den:1': 'There are birds up at the den in {p}.', 'den:2': 'Somebody had a picnic where that creature used to live in {p}.', 'den:3': 'The den in {p} is just a nice bit of rock now.',
  'camp:1': 'My fire in {p} was still warm.', 'camp:2': 'Somebody sat at my fire in {p}. They left room for me.', 'camp:3': 'My fire was already lit when I got to {p}. I didn’t see who lit it. I washed the other cup.',
  'tended:2': 'Somebody else visits that grave in {p}.', 'tended:3': 'In {p} they save the old flowers.',
};
/** When the sky turns, whoever is nearest says so on the way in. */
export const SQUALL: Record<string, string[]> = {
  rain: ['My washing!', 'In! In!', 'It said it would hold off.'], snow: ['I can’t see my own hands. In!', 'That’s us stuck indoors till teatime.', 'Shut the door after you!'], dust: ['Eyes shut, mouth shut. In!', 'There goes the step I swept.', 'Sand! Get the pie in!'], ashfall: ['Not on the clean sheets!', 'Hats! Hats!', 'In, before it gets in the tea.'],
  any: ['Hold on to your hat!', 'In! In!', 'That was my hat.'],
};
/** Rung through by somebody who lives there and likes you. */
export const CALLS: Record<string, string> = {
  hero: 'They’ve painted a sign. I’m saying no more than that. I held the ladder.', meal: 'You know {a} and {b}? Both sitting down at the same table. I thought you’d want to see it for yourself.', feud: '{l} won’t come out while {w}’s in the street. I’m not blaming you. I’m just telling you.',
  watch: 'We’ve got a watch rota now. I’m Tuesdays. It’s cold on a Tuesday.', cart: 'That carter of yours has set up a stall. He tells everybody you hardly had to lift a thing.', mend: 'Your machine’s still going. It’s watered my doorstep twice today, and there’s no plant on it.', den: 'People are taking their lunch up to that old den. I wouldn’t, but they are.',
  raidlost: 'We’re putting the new window in. Come and see the frame with something in it.', thanks: '{a} won’t stop showing people what you did. Come and be embarrassed.',
};
/** What the pedlar has picked up along the way. No pedlar ever says who told him. */
export const RUMOURS: Record<string, string> = {
  fear: '“Did a bit of business in {p}, through a letterbox. They thought I might be you.”', grave: '“They’ve cut a new headstone in {p}. I didn’t ask who for. They looked at me as if I knew you.”', rob: '“There’s a notice up in {p} about a wheel. I said I’d ask around, so I’m asking.”', scrap: '“Something under a blanket in {p}. Still had a light in it when I last passed.”',
  camp: '“Nobody lives at {p}, do they? Only there was a fire going.”', tended: '“Sold a bunch of flowers in {p}. There’s nobody in {p}. I took the money anyway.”', hero: '“They’re painting signs in {p}. I said I’d met you, and got a free pie.”', meal: '“Best supper I had all week was in {p}. Those two never stopped arguing about salt.”',
  feud: '“In {p} they asked me whose side I was on. I said the outside.”', watch: '“{p}’s got itself a night watch. They searched my hat.”', cart: '“I’ve got competition in {p}, a fellow with a cart. He speaks very highly of you.”', mend: '“There’s a machine in {p} that tried to deliver me somewhere.”', den: '“They have picnics at the old den in {p}. I sold them a blanket.”', raidlost: '“Sold some window glass in {p}. Cheaply. I’m not made of stone.”', thanks: '“Somebody in {p} has put you on a shelf, in a manner of speaking.”',
};
