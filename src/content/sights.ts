// Words for the strange places: carriages, fortune machines, fires, and what is written underground.
export interface Vignette { t: string; a: string; b: string; ra: string; rb: string; ga?: [string, number]; gb?: [string, number]; heart?: number }
/** One carriage per world. Somebody is always on it. */
export const CARRIAGES: Vignette[] = [
  { t: 'A conductor with no face asks, very politely, for your ticket.', a: 'Show him your garage key', b: 'Admit you have none', ra: 'He clips a neat hole in it and hands it back. The key still works. It works better.', rb: '"Honesty," he says, and writes it down. He gives you a ticket for it.', ga: ['battery', 2], gb: ['sv_city', 1] },
  { t: 'An old woman is knitting something enormous. There is a sleeve on every seat.', a: 'Hold the wool for her', b: 'Ask who it is for', ra: 'You hold it for what feels like an hour. She ties off a scarf without looking and it is exactly your length.', rb: '"Somebody big," she says. "They get cold out there between the numbers."', ga: ['scarf', 1], gb: ['cloth', 4], heart: 1 },
  { t: 'Two of you are already in here, arguing over the crossword.', a: 'Offer them seven across', b: 'Back out quietly', ra: '"BISCUIT," you say. They look at each other. They let you have the pencil.', rb: 'One of them waves without looking up. "He always does that," says the other.', ga: ['book', 1], gb: ['tea', 1] },
  { t: 'Every seat has a coat on it. Every coat is grey.', a: 'Go through the pockets', b: 'Leave them alone', ra: 'Ticket stubs. Forty of them, all to the same place, and a dog biscuit wrapped in a napkin.', rb: 'As you leave, one of the coats slides off its seat, as if somebody had been holding it up.', ga: ['ink', 2], gb: ['rift', 1] },
  { t: 'The carriage is full of water up to the windows, and none of it comes out when you open the door.', a: 'Reach in', b: 'Knock on the glass', ra: 'Something shakes your hand. It has a very firm grip and very good manners.', rb: 'A fish in a small hat turns round, points at its watch, and shakes its head.', ga: ['sv_reef', 1], gb: ['fish', 3] },
  { t: 'A child is running a toy train along the floor of the train. Inside the toy train is a very small child.', a: 'Get down and play', b: 'Ask where this train goes', ra: 'You are the signalman. You are very good at it. You are given a medal made of foil.', rb: '"Round," says the child, as if you had asked what colour the sky was.', ga: ['toy', 1], gb: ['copper', 4], heart: 1 },
  { t: 'Someone has laid a table for two, with candles. One chair is pulled out.', a: 'Sit down', b: 'Blow out the candles', ra: 'Nobody comes, but the soup is good, and by the end of it you do not feel you ate alone.', rb: 'In the dark somebody sighs, not unkindly, and presses something into your hand.', ga: ['stew', 2], gb: ['whisky', 1] },
  { t: 'The radio is on. It is reading out numbers, and after each one, a name.', a: 'Write some down', b: 'Listen for yours', ra: 'You get three before the static comes back. One of them you can use.', rb: 'It reads your number. Then it reads your name. Then it says: "Present."', ga: ['lens', 2], gb: ['circuit', 2] },
];
export const FORTUNES = [
  'You will open a door you have already closed.', 'Somebody you frightened is thinking of being brave.', 'The third thing you find will be the one you needed first.', 'Beware of men who carry other people\'s leashes.',
  'A friend is standing in a doorway in another world, wondering whether to wave.', 'You have been here before. You were taller.', 'The answer is a number. The question is a dog.', 'Eat something.',
  'One of you is going to be fine.', 'It is not the tenth time that counts. It is the one after.', 'You will be asked to choose a side. Try asking for a chair.', 'Lucky colour: the inside of the gun.',
];
/** Plinths under the ruins. Read enough and it becomes one story. */
export const PLINTHS = [
  'WE BUILT DOWNWARD WHEN THE SOUNDS BEGAN TO GO. FIRST THE BIRDS. THEN THE BELLS. THEN THE NAMES.',
  'IT DOES NOT HATE. WE ASKED. IT IS THE SPACE LEFT WHEN A WORLD STOPS BEING LISTENED TO.',
  'THE WATCHMAN WAS WOUND ON THE LAST DAY AND TOLD: LET NOTHING UP THAT CANNOT SAY WHY.',
  'EVERY STAIR HERE IS THE SAME STAIR. SEED TO SEED WE DUG, AND MET OURSELVES COMING THE OTHER WAY.',
  'WHO HOLDS A WORLD? NOT THE STRONG. A WORLD IS HELD BY WHOEVER WOULD NOTICE IT WAS GONE.',
  'WE LEFT OUR ODDEST THINGS FOR WHOEVER CAME. WEAR THREE. MORE THAN THREE AND THEY BEGIN TO TALK.',
  'ONE CAME BEFORE YOU IN A GREY COAT. HE READ THIS FAR, AND WEPT, AND WENT BACK UP.',
  'BELOW THE NINTH FLOOR THERE IS NO NINTH FLOOR. KEEP GOING.',
  'IF YOU HEAR A DOG, FOLLOW IT. IT IS THE ONLY HONEST ECHO DOWN HERE.',
  'THE QUIET IS PATIENT. SO IS A LAMP. WE MADE MORE LAMPS.',
];
export const BRAZIER_SIDE = ['the left', 'the middle', 'the right'];
/** Fireside talks with whoever is travelling with you. Each has two honest answers. */
export interface FireTalk { trait?: string; t: string; a: string; b: string; ra: string; rb: string; ka: number; kb: number }
export const FIRESIDE: FireTalk[] = [
  { t: 'When this is over, what happens to the gun?', a: '"I keep it oiled. Somebody will need it."', b: '"I put it on a shelf and I dust it."', ra: 'Good. I would hate to have learned all these numbers for nothing.', rb: 'You will last a week. I will bring biscuits on the eighth day.', ka: 5, kb: 5 },
  { t: 'Do you ever dial the wrong number on purpose?', a: '"All the time."', b: '"Never. I check it twice."', ra: 'Me too. Not the gun. Doors. Other people\'s doors.', rb: 'That is the saddest thing you have ever said to me. We are fixing it tomorrow.', ka: 6, kb: 4 },
  { t: 'What was he like? The dog.', a: 'Tell them about the stairs', b: '"I am not ready."', ra: 'He fell down them every day for a year and looked surprised every time? I would have liked him. I like him now.', rb: 'All right. Then I will sit here and not ask, and you can not answer, and we will both know.', ka: 9, kb: 7 },
  { trait: 'bitter', t: 'I keep waiting for you to do the thing people do. Leave.', a: '"I might. Not today."', b: '"You first."', ra: 'Not today. That is the first honest promise anybody has given me.', rb: 'Hah! No. I am comfortable. That is the trouble.', ka: 8, kb: 6 },
  { trait: 'timid', t: 'I was scared back there. I thought you should know that I can be.', a: '"So was I."', b: '"It did not show."', ra: 'Oh, thank everything. I thought it was just me doing the accounts.', rb: 'Good. That took all of it. There was none left over for lying about it afterwards.', ka: 8, kb: 5 },
  { trait: 'joker', t: 'Two scientists walk through a portal. The third one ducks.', a: 'Laugh', b: '"That does not work."', ra: 'That was a pity laugh. I am keeping it. It is mine now.', rb: 'It works in seed nine hundred. I was a sensation.', ka: 6, kb: 5 },
  { trait: 'warm', t: 'You look after everyone. Who does you?', a: '"You, lately."', b: '"The garage has a sofa."', ra: 'Well. Yes. I was hoping you had noticed.', rb: 'A sofa is not an answer. A sofa is where the question sleeps.', ka: 9, kb: 5 },
  { trait: 'greedy', t: 'If you had to put a price on it. All this. Me. What would it be?', a: '"I would go bankrupt."', b: '"You are on discount."', ra: 'That is the most expensive thing anyone has said to me. I am going to need a minute.', rb: 'Rude! Accurate. Rude.', ka: 8, kb: 5 },
  { trait: 'curious', t: 'Somewhere there is one of me who stayed home. Do you think they wonder?', a: '"Every night."', b: '"They are asleep. It is late."', ra: 'Good. I hope it keeps them up. I hope they build something.', rb: 'Sensible. I never liked them.', ka: 7, kb: 6 },
  { trait: 'proud', t: 'I do not follow people. I want that understood. I happen to be going the same way.', a: '"Every time?"', b: '"Understood."', ra: 'It is a very large coincidence. I have stopped examining it.', rb: 'Good. Thank you. ... Which way are we going tomorrow?', ka: 6, kb: 8 },
  { trait: 'paranoid', t: 'I have counted the exits here. There are none. It is a field. I still counted.', a: '"I will keep watch."', b: '"Count again, out loud."', ra: 'You will? All night? ... Wake me if anything counts back.', rb: 'None. None. None. None. Huh. That actually helped.', ka: 8, kb: 7 },
  { trait: 'devout', t: 'I said a small prayer when we came through. I hope you do not mind. I was not sure who to send it to.', a: '"What did you ask for?"', b: '"Send one for me."', ra: 'That we would be boring tonight. And look at us. It worked.', rb: 'I already did. I put you first. Do not make a thing of it.', ka: 6, kb: 8 },
  { trait: 'loyal', t: 'People keep asking me why I came. I keep saying "to help". It is not the whole answer.', a: '"What is the rest?"', b: '"You do not owe me it."', ra: 'That somebody should be standing next to you when you find him. Whatever happens. That is all of it.', rb: 'No. But I would like you to have it anyway. Later. When it is less bright.', ka: 9, kb: 7 },
];
export const TRAVELLERS = [
  'A traveller you do not know sits down on the other side, warms their hands, and says: "You are the fourth one of you I have met. You are the only one who sat down."',
  'Somebody has left a cup out, already warm. When you put it down empty there is a second one beside it.',
  'You are nearly asleep when a voice across the fire says, "He was here. He cried. Then he fed my dog." When you look up there is only a dog.',
  'Three strangers from three worlds are comparing the moons they grew up with. They ask about yours. You describe it. They are very kind about it.',
  'You sit until the wood is ash. Nothing happens. It is the best thing that has happened all week.',
  'A small robot is toasting a bolt on a stick. It offers you the good end.',
];
export const STATUES = {
  you: '"{n}, WHO CAME BACK." They have got the hair right. Somebody has tied a small red ribbon round the ankle of the bronze dog.',
  wanted: 'It was you, once. The face has been filed off, and someone has painted DO NOT OPEN THE DOOR on the plinth.',
  buried: '"{n}. THE LIGHT IN THE GARAGE STAYED ON FOR A YEAR." There are fresh flowers. You look round. Nobody admits to anything.',
  other: ['A woman with a lantern, looking up. "SHE SAID IT WOULD COME BACK, AND WAITED, AND IT DID."', 'A dog, life size, extremely noble. "BEST OF US."', 'A man pointing confidently at nothing. "FOUNDER. HE WAS WRONG ABOUT THE WATER."', 'Two people holding one umbrella. No plaque. None needed.', 'A very large hand holding a very small chair. Nobody left has any idea.'],
};
export const LOGS_WRECK = ['"Day 40. The sea went out and did not come back. We have decided to consider this an anchorage."', '"The new cook sings. We have voted to keep the cook and lose the piano."', '"Sighted ourselves on the horizon again. Waved. They waved first."', '"If found, please return the captain. If not found, please keep looking."'];
