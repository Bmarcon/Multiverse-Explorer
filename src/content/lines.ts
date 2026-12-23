// What two towns say to each other once there is a wire between them. {p} and {q} are the towns, {a} and {b} who picked up.
/** The first call. A says the odd ones, B the even ones. */
export const FIRST: string[][] = [
  ['Hello? Is this {q}?', 'Who’s asking?', '{p}. We’ve got a light on.', 'So have we! What colour’s yours?', 'Sort of… light-coloured.', 'SAME.'],
  ['Hello. We were told you were real.', 'Who told you that?', 'The one with the portal gun.', 'Oh, them. They told us that about you.'],
  ['Is it raining there?', 'It is, actually.', 'It’s raining here!', 'Well. There we are, then.'],
  ['This is {a}, from {p}. I didn’t think anybody’d pick up, so I haven’t planned any further than that.', 'I’m {b}. I ran up two flights of stairs. I haven’t planned any further than that either.'],
  ['Do you have a baker?', 'We did. Do you?', 'We’ve got one and nothing to put in an oven.', 'We’ve got flour. We’ve got an awful lot of flour.'],
  ['What happened to you lot?', 'It went quiet. You?', 'It went quiet.', '…How did you do? In the dark?', 'Badly. You?', 'Badly!'],
  ['I’m supposed to ask if there’s anything you need.', 'I’m supposed to ask you that.', 'I asked first.', 'We could do with somebody to ring up, to be honest.'],
  ['Is that the whole town listening in?', 'No. (Yes.)', 'Hello, everybody.', '(HELLO.)'],
];
/** Rung through to the garage now and then, from somebody on the line. */
export const NEWS: { t: string[] }[] = [
  { t: ['{b} in {q} rang us at two in the morning to say it had stopped raining. We’d only said it might be nice to know.', 'We’re ringing them tonight. It’s going to be about an owl.'] },
  { t: ['We sent {q} a cake down the ring and they sent us back the plate. There’s a different cake on it.', 'I don’t know who started it. Nobody knows how to stop.'] },
  { t: ['We’ve been comparing with {q}. We’ve both got a tune nobody remembers the end of. We’ve got the start and they’ve got the middle.', 'If you hear the end of one lying about anywhere, let us know.'] },
  { t: ['{b} from {q} wants to know if you’re eating properly. I said I’d ask. I said I didn’t think so.', 'You don’t have to ring back. Just eat something.'] },
  { t: ['We had a power cut. Only a little one. Everybody went very quiet. Then {q} rang and said, “Your light’s gone out, are you all right?”', 'It was a fuse. We cried a bit. It’s fixed now.'] },
  { t: ['We tried to have an argument with {q}, about whose hill’s bigger. It went on for four days. They’re sending somebody over to measure ours.', 'We’ve been putting soil on it.'] },
  { t: ['There’s somebody in {q} who sounds exactly like somebody we lost. It isn’t them. We’ve all had a listen.', 'It’s nice, though. {b} doesn’t mind. {b} reads us the weather.'] },
  { t: ['We’ve got a joke going with {q}. I can’t explain it. You had to be on the line.', 'It’s about a goose.'] },
];
/** What anybody there says if you ask what they have heard from the other end. */
export const HEARD = [
  'They’ve got a word for the bit of bread you drop. We hadn’t got a word. We’re using theirs.', '{b} asked how you were. By name. I said you’d had your hair cut. Have you had your hair cut?', 'They leave the line open at supper. You can hear the plates.', 'They say it’s going to be windy. They say that a lot. They’re usually right, there.',
  'We’re teaching them a card game. They’re already better at it, which is upsetting.', '{b} sings when they think the line’s off. We haven’t said.', 'They sent a drawing of their street. We’ve put it up. Somebody’s drawn our street on the end of it.', 'I said goodnight to {b}. They said it was morning. We both had to sit down.',
];
/** Something that happened there, told here. By the story and how it came out. */
export const FAR: Record<string, string> = {
  'half:own': 'They’ve got two people over there who had a row about a ladder for ten years, and it turns out nobody was cross.', 'half:said': 'They’ve got two people over there who had a row about a ladder for ten years. They’re having tea about it.',
  'clocks:told': 'They told us about the blankets. We’ve started checking who’s got one here.', 'clocks:draw': 'They keep having cake over there to find out who went to bed last. We think it’s an excuse.',
  'counting:met': 'You can hear somebody over there doing numbers of an evening. It’s restful.', 'taken:both': 'There’s a house over there with two front-door keys and one shelf nobody can agree about.', 'taken:orrin': 'Somebody over there got their own house back. Imagine that.', 'taken:theirs': 'They’ve got a person in a tent over there, with a doormat. We’ve offered a spare room.',
  'hour:post': 'There’s a girl over there who went out for bread and came back the eldest and the youngest.', 'hour:told': 'There’s a girl over there who went out for bread and came back the eldest and the youngest.', 'edge:in': 'They’ve got somebody who gets feelings. They rang to say we should bring the washing in. We did. It didn’t rain.', 'edge:lamp': 'They take soup out to somebody past their last fence. We’ve sent a flask.',
  'hall:kitchen': 'They lay one place too many over there. We do it now, too.', 'hall:school': 'They ring up to ask how to spell things. We’ve had to buy a dictionary.', 'hall:dance': 'You can hear the band down the line. It’s one person. It’s one tune.', 'swing:wall': 'At teatime they all shout GONE IN FOR TEA down the line. We shout it back.', 'swing:road': 'Their swing’s bust again. Grown-ups.', 'mast:heard': 'They’ve got a wire that high they hear us before we’ve said it.',
  'letter:sent': 'Somebody over there writes letters to a hill. We’ve asked to be put on the list.', 'game:won': 'Don’t ring them at nine. There’s a game on.', 'game:on': 'Don’t ring them at nine. There’s a game on. There’s been a game on for ever.', 'nest:left': 'They’ve got a thing as big as a church asleep by the well. They say you get used to it.', 'nest:dead': 'They had something big outside. They don’t talk about it much.',
  'raiders:stay': 'Their night watch used to be a raider. They say nobody sleeps better.', 'raiders:go': 'They find pans on the step. Clean ones. We haven’t had any.', 'step:out': 'They’ve got a rule over there. You have to ask twice. We’ve borrowed it.',
};
export const AID = ['We saw your smoke!', 'You rang. We came.', 'Which ones are yours?', 'Sorry we’re late. Stairs.'];
export const CRATE = ['There’s a label. “From {q}. We had two.”', 'It’s packed in {q}’s newspaper. Somebody’s ringed a crossword clue and written “ANY IDEAS?”', '“To {p}, from {q}. Mind the corner, it’s got a corner.”', 'A crate from {q}. There’s a jar at the bottom labelled “sorry about the goose”.'];
export const GONE = ['Gone to {q} for the day. Kettle’s on the side. Tell me if it rains.', 'In {q}. Back tomorrow. I’ve taken the good hat.', '{q}! Actually going! Feed the cat if there’s a cat.'];
export const OVER = ['I’m only over for the day. Everybody keeps giving me things to carry back.', 'It smells different here. Not bad. Like somebody else’s house.', 'They’ve got the same stars as us, but somebody’s put them back in the wrong order.', 'I’m supposed to ask {a} about the goose.'];
/** The call that starts it, from the last town you woke. */
export const ASK = ['Hello? It’s {a}, in {p}. Nothing’s wrong!', 'It’s only that we’ve got the light on, and everybody’s talking, and somebody asked if it’s just us.', 'Is it just us?', 'If there’s anybody else, would you tell them we’re in? We can’t do a lot. We could do tea.'];
export const BUILT = ['There’s an old cupboard door behind the tyres. There are two boxes of fairy lights Dot gave you, four Christmases running, because you kept saying you hadn’t got any.', 'One bulb for each town with its light on. A socket under every bulb. It takes you an hour, and most of that’s untangling.'];
/** Said when you look at it. By how many towns are joined up in one piece. */
export const MAP: [number, string][] = [[0, 'All those lights, and none of them knows about the others.'], [2, 'Two of them have started blinking at the same time. You didn’t wire them to do that.'], [4, 'You can hear it, with your ear up close. It’s mostly people saying “No, you go on.”'], [7, 'You’ve run out of fairy lights. You’ve started on the ones round the window.'], [12, 'You stop and look at it on the way to bed. You’ve started doing that.'], [20, 'If you turn the work light off, you can read by it.']];
export const DOWN = 'You pull the plug out and wind up the flex. You can always put it back.';
