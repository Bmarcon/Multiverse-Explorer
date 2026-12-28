// What the things that come through a door left ajar are like to live with. Eight of them will settle down somewhere if you let them go, and each does one thing to the place.
// {p} is the place, {a} is whoever’s having trouble with it, and {A} is them on a sign.
export interface Lodger {
  /** All you can tell from looking at it, before you’ve seen what one does. */ hunch: string;
  /** What one does, once you’ve seen it. It goes on its page. */ does: string;
  /** Said as it goes off to find somewhere. */ off: string;
  /** What you see if you go and look at it: new here, settled in, in trouble, and sorted out. */ look: [string, string, string, string];
  /** For the journal: new here, settled in, in trouble. */ note: [string, string, string];
  /** Rung through by a friend: settled in, and in trouble. */ call: [string, string];
  /** What the pedlar says: the same two. */ rumour: [string, string];
  /** Said in the street once it’s doing its thing, and while it’s being a nuisance. */ folk: string[]; moan: string[];
  /** The notice about it, and what puts it right. */ job: { title: string; text: string; item: string; n: number; goal: string; done: string };
}
export const LODGERS: Record<string, Lodger> = {
  beeknight: {
    hunch: 'It bows to doors. It’d want something to look after.', does: 'Raiders keep away from wherever it lives, and there’s honey for sale.',
    off: 'It bows to you, and to a tree, and goes off to find something to guard.',
    look: ['It’s walking round the edge of the houses with its lance up, seeing how far it is.', 'It’s on guard. It’s been on guard since you last looked, by the state of the path.', 'It’s on guard, and it’s got somebody’s hat on.', 'It’s on guard. The scarf’s tied round its lance, and nobody’s allowed to touch it.'],
    note: ['I let the Hive Lancer go in {p}. It’s picked out something to guard.', 'There aren’t any raiders round {p} now. There’s a stall selling honey, and something on patrol.', 'The Hive Lancer’s been fighting duels in {p}. They’re mostly about hats.'],
    call: ['Your big bee’s seen off that lot from up the hill. It bowed to them first. We’ve got more honey than jars.', 'It’s about your bee. It’s challenged {a} to a duel. We think it’s the hat. Come and talk to it, would you?'],
    rumour: ['“Don’t try robbing {p}. Not that I was going to. There’s a thing there with a lance.”', '“They made me take my hat off in {p}. At the end of a lance.”'],
    folk: ['It bowed to my gran, and she bowed back. They’ll be there all day.', 'I haven’t locked my door since it came.', 'Honey on toast again. I’m not complaining.'],
    moan: ['I’m not going out till I’ve got my hat back.', 'Sunrise, it said. With lances. I’ve got work at sunrise.'],
    job: { title: 'A Matter of Hats', text: 'Your bee has challenged {a} over a hat. It won’t have it that it’s only a hat. Whoever brought the bee here can explain things to it.', item: 'scarf', n: 1, goal: 'Bring the Hive Lancer a scarf to fight for', done: 'It looks at the scarf for a long time. Then it ties it round its lance, very carefully, and puts {a}’s hat down on the grass. Knights fight for somebody. It hadn’t had anybody.' },
  },
  golem: {
    hunch: 'It’s got a nest on one shoulder and moss on the other. Things grow on it.', does: 'Herbs grow back by the next day, and there are more of them. So does the grass on the paths.',
    off: 'It puts one foot down, and waits, and puts the other one down. It’ll get there by teatime.',
    look: ['It’s standing very still with its eyes shut. Something’s already come up round its feet.', 'There’s clover on it now. The ground’s gone soft all the way round.', 'It’s sat down, right across the way to {a}’s door.', 'It’s lined the nest with your cloth. You can hear something small complaining in there.'],
    note: ['I let the Moss Golem go in {p}. It’s still choosing a spot.', 'Everything’s come up in {p}. There are herbs by the road, and I lost the path twice.', 'The Moss Golem’s sat down in front of {a}’s door in {p}, and nobody can shift it.'],
    call: ['You should see the herbs. I picked some on the way to the phone, and they’ve grown back behind me.', 'It’s sat down outside {a}’s. We’ve asked it nicely. We’ve asked it with a plank.'],
    rumour: ['“Can’t find the road into {p} any more. Nice smell, though. Thyme.”', '“There’s somebody in {p} who gets in and out by the window. I sold them a ladder.”'],
    folk: ['I mowed this yesterday. I mowed it this morning.', 'There’s thyme growing in my shoes.', 'That path used to go somewhere.'],
    moan: ['I’ve been going in and out by the window.', 'There are eggs in it, so nobody likes to push.'],
    job: { title: 'Something in the Way', text: 'The mossy one has sat down in front of {a}’s door and won’t move. There’s a bird sitting on it, and we think it’s worried about the nest. It’s yours, so you can ask it.', item: 'cloth', n: 4, goal: 'Bring the Moss Golem something soft for its nest', done: 'You pack the cloth in round the nest, a handful at a time. The bird has a look, and sits down. The golem lets out a long breath, gets up, and moves over.' },
  },
  wolf: {
    hunch: 'It’s a hunter, and it’d want the place to itself.', does: 'Nothing else hunts near the houses. People bolt their doors at night.',
    off: 'It’s gone before you’ve put the gun away. Then there’s a howl from further off, and it sounds pleased with itself.',
    look: ['It’s lying where it can see all of the road, pretending it hasn’t noticed you.', 'It’s thinner than you remember, and a lot happier. There’s nothing else out here but it.', 'It’s asleep on {a}’s doorstep. It isn’t guarding it. It’s warm, that’s all.', 'It’s got a bowl of its own now, out past the houses. It’s licked the pattern off.'],
    note: ['I let the Snow Wolf go near {p}. I heard it before I saw it.', 'Nothing bothers you on the roads round {p} now. They bolt their doors at night, though.', 'The Snow Wolf’s moved on to {a}’s doorstep in {p}. {a} hasn’t been out since.'],
    call: ['There’s nothing left prowling about for a mile. Your wolf’s done it all by itself. We lock up after dark. It’s only manners.', 'Your wolf’s asleep on {a}’s doorstep. {a}’s been living on what fits through the letterbox.'],
    rumour: ['“Quiet road into {p} these days. Too quiet. I sang the whole way.”', '“I’ve got a parcel for somebody in {p}. There’s a wolf on the step. I’ve still got the parcel.”'],
    folk: ['You get used to the howling. It’s got a nice voice, really.', 'Doors shut at dusk, please. You know why.', 'I walked home the long way. Nothing ate me.'],
    moan: ['Is it still there? Don’t look. Is it?', 'We’re posting them sandwiches.'],
    job: { title: 'Let Sleeping Wolves', text: 'The wolf has taken over {a}’s doorstep. It isn’t doing anything. That’s the trouble. Would its owner please feed it somewhere else.', item: 'bone', n: 4, goal: 'Feed the Snow Wolf somewhere that isn’t a doorstep', done: 'It eats all four, one after another, watching you. Then it picks its bowl up in its teeth and carries it off past the last house. {a}’s door opens about an inch.' },
  },
  slagbeetle: {
    hunch: 'It digs. You’ve never seen one that wasn’t digging.', does: 'It digs up ore every day, and it digs up the road to get at it.',
    off: 'It walks round in a circle, gets lower, and isn’t there any more.',
    look: ['There’s a warm heap of earth with something grumbling in it.', 'It’s down there somewhere. When it’s finished with something, it throws it out.', 'You can feel it through your boots. It’s right under {a}’s kitchen.', 'It’s curled round your embers at the bottom of its hole, glowing like a stove.'],
    note: ['The Slag Beetle went straight down in {p}. I’ve seen the hole.', 'There’s good ore lying about in heaps in {p}, and holes where the road was.', 'The Slag Beetle’s got in under {a}’s house in {p}. The floor’s lovely and warm, and lower than it was.'],
    call: ['There’s metal lying about in the street. We’ve filled in the holes. It’s made new ones.', '{a}’s kitchen has gone down a foot. It’s nice and warm in there. Could you have a word with it?'],
    rumour: ['“Good money to be had in {p}, if you walk round it and not over it.”', '“I went in for a cup of tea in {p} and came out of the cellar.”'],
    folk: ['Mind the hole. No, the other hole.', 'I tripped over it, and it was worth forty credits.', 'That was the road.'],
    moan: ['My kettle boils on the floor.', 'We came down to breakfast, and kept coming down.'],
    job: { title: 'Going Down', text: 'Something is digging under {a}’s kitchen, and it came here with you. It likes the warm. Please give it somewhere else to be warm.', item: 'ember', n: 2, goal: 'Give the Slag Beetle somewhere else to be warm', done: 'You drop the embers down the hole. The grumbling stops. It turns round twice, slowly, and the whole street settles about an inch.' },
  },
  angler: {
    hunch: 'It’s a lovely light. Things come to look at it. It’d want deep water.', does: 'It lights the shore at night, and the fish come up to look. So do other things.',
    off: 'It slides into the water and its light goes out. Then it comes on again, further along.',
    look: ['There’s a light under the water, going up and down as if it’s looking for the best place.', 'It hangs there with its lamp lit. The water’s full of small shapes, all pointing the same way.', 'Its lamp’s lit. Three cats and {a} are sat in a row, watching it.', 'It’s turned its lamp down. There’s a fishbone tied to the end of it, like a tassel.'],
    note: ['I let the Lantern Angler go off the shore in {p}.', 'The shore’s lit up at night in {p}, and the fishing’s very good. I wasn’t the only one who’d noticed.', '{a} sits by the water all day in {p} now, looking at a light.'],
    call: ['It’s as bright as a fair down on the shore of a night. You’ve never seen so many fish.', '{a} won’t come in for tea. Just sits there looking at that light of yours. So do the cats.'],
    rumour: ['“Everybody I meet’s on their way to fish at {p}. After dark. I didn’t like the look of the other customers.”', '“There’s somebody in {p} who’s been sat by the water since Tuesday. I sold them a cushion.”'],
    folk: ['You can read by it. I’ve got through two books.', 'We had fish. We’ve had fish all week.', 'Don’t look at it for too long. That’s all.'],
    moan: ['I only sat down for a minute. What day is it?', 'Come in, would you? Your tea’s gone cold twice.'],
    job: { title: 'The Light on the Water', text: 'People sit down to look at that light and don’t get up again. {a} was the first. We think it’s hungry, and it’s fishing for whatever it can get. Could you feed it?', item: 'fish', n: 2, goal: 'Feed the Lantern Angler something it’s allowed to eat', done: 'It takes both of them, very neatly, and turns its lamp down. Along the shore {a} blinks, gets up, and asks what’s for tea.' },
  },
  adbot: {
    hunch: 'It’s still selling. It doesn’t mind what.', does: 'There’s a new trader in the square every day. It never stops advertising.',
    off: 'It turns round on the spot. “A NEW MARKET,” it says. You’ve never heard it so happy.',
    look: ['It’s putting up a poster. The poster’s for the place it’s in, and it says “COMING SOON”.', '“YOU’VE BEEN SELECTED,” it says. “SO HAS EVERYBODY.” There’s a queue.', 'It’s got a sign round its neck. “FOR SALE: {A}’S HOUSE. ONE CAREFUL OWNER, STILL IN IT.”', 'The sign round its neck says “PLEASE ASK”. It’s the hardest thing it’s ever had to do.'],
    note: ['I let the Angry Advert go in {p}. It’s got plans.', 'There’s a new trader in {p} every day now. They all say they’ve been selected.', 'The Angry Advert’s been selling {a}’s house in {p}. It’s sold it six times.'],
    call: ['We’ve had nine pedlars this week. There’s one asleep in my shed. They’ve all got a leaflet.', 'That thing of yours has sold {a}’s house. The new people are very nice, but there are a lot of them.'],
    rumour: ['“I’ve been selected. It says so here. I’ve to be in {p} by Thursday.”', '“Between you and me, I’ve bought a house in {p}. It was a very good price.”'],
    folk: ['I went out for bread and came back with a boat.', 'There’s always somebody new in the square now.', 'I’ve been selected. I don’t know what for.'],
    moan: ['There’s a man in the bath. He’s got a receipt.', 'I never said it was for sale. I said it was nice.'],
    job: { title: 'Sold', text: 'The talking advert has sold {a}’s house, several times, and the new owners have started to arrive. Would somebody please find out where its off switch is.', item: 'circuit', n: 2, goal: 'Teach the Angry Advert to ask first', done: 'You find the panel, and put in a setting it didn’t have. “WOULD YOU LIKE TO BUY SOMETHING?” it says, and then it waits for an answer. It’s never done that before. A small crowd moves out of {a}’s house.' },
  },
  kitsune: {
    hunch: 'It’d give you something nice. It’d be somebody else’s.', does: 'It leaves you a present every day. The present’s always somebody else’s.',
    off: 'It looks at you, and for a second it’s got your face on. Then it’s off up the path.',
    look: ['It’s sat where it can watch everybody go by. When they talk, its mouth moves.', 'It’s very pleased with itself. It’s got a spoon in its mouth, and it isn’t its spoon.', 'You’d swear that was {a}. {a} hasn’t got a tail, though.', 'It’s wound the toy up. The toy walks four steps, and so does the fox.'],
    note: ['I let the Blue-Flame Fox go in {p}. It had a good look at everybody.', 'There was a present waiting for me in {p}. There’s a name in it, and it isn’t mine.', 'There are two of {a} in {p}. One of them’s got a tail.'],
    call: ['Did you get your present? Only I think it’s my present. Keep it, it’s fine. Was it the good scissors?', '{a} was rude to me in the street, and then {a} came round the corner and asked who I was talking to.'],
    rumour: ['“Lost a glove in {p}. Then somebody sold me one just like it. It had tooth marks.”', '“I sold somebody in {p} the same hat twice. Same person. Both times they said it was their first hat.”'],
    folk: ['Has anybody seen my other glove?', 'I left a pie on the sill. I knew what I was doing.', 'There was a fox in here with my hat on. It looked better on the fox.'],
    moan: ['Ask me something only I’d know.', 'That isn’t me. I’m me.'],
    job: { title: 'The Other One', text: 'There’s been a second {a} about since Tuesday, and people like the new one better. It’s your fox. Would you give it something to play with that isn’t one of us.', item: 'toy', n: 1, goal: 'Find the fox something better to play at', done: 'You wind the toy up and put it down. It walks four steps, and bows. The fox stops being {a} all at once, as if it had forgotten, and bows back.' },
  },
  slime: {
    hunch: 'They split in two when they feel like it. So does whatever’s inside them.', does: 'Leave it some of a material, and the next day there’s twice as much. It’s sticky underfoot.',
    off: 'It goes off downhill, because that’s the easiest way, and waves a bit of itself.',
    look: ['It’s found a hollow that’s just its size. It’s trying on a leaf.', 'It’s got two spoons in it, side by side. This morning there was one.', 'You can see {a}’s front door in there. It’s still got the number on.', 'There’s half a loaf in the middle of it, going round very slowly. It looks like somebody who’s had lunch.'],
    note: ['I let the Bone Slime go in {p}. It went downhill.', 'If you leave something with the slime in {p}, there’s twice as much of it the next day. I haven’t asked how.', 'The slime in {p} has eaten {a}’s front door.'],
    call: ['Somebody dropped a spoon in your slime and got two back. Now there’s a queue. They’ve all brought spoons.', 'It’s eaten {a}’s front door. We can see it. We can read the number.'],
    rumour: ['“They’re very well off for spoons in {p}.”', '“I knocked on a door in {p}, and it wobbled.”'],
    folk: ['I’ve got more spoons than I know what to do with.', 'Wipe your feet. It doesn’t help, but wipe them.', 'It’s very good about it if you tread in it.'],
    moan: ['There’s a draught. There’s nothing but draught.', 'Knock! Oh. Well, shout, then.'],
    job: { title: 'One Front Door', text: 'Your slime has eaten {a}’s front door. It’s still in there, and it’s still locked. If somebody gave it a proper meal it might let go.', item: 'bread', n: 2, goal: 'Give the Bone Slime a proper meal', done: 'It thinks about the bread, and it can’t hold both. The door comes out slowly, sideways, and very clean. After a minute a second one comes out as well. {a} says they’ll keep it.' },
  },
};
/** Somewhere to be with nobody in it. */
export const ALONE = 'There’s nobody here to mind.';
/** The first line of the notice, whoever it’s about. */
export const FAULT = ['About your animal', 'Whose is this?', 'To the person with the gun'];
