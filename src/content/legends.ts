// Five things with a history. There is one of each, and one way to come by it.
export interface Origin { id: string; from: string; lore: string; how: string; use: string }
export const ORIGINS: Origin[] = [
  { id: 'minute', from: 'Quarter past four', lore: 'The red hand’s the only one that still moves. It’s in no hurry.', how: 'Corin Hask gave it to you when he’d finished with it.', use: 'Worn. A killing blow gives you five seconds to earn your life back.' },
  { id: 'argument', from: 'The other side of a mirror', lore: 'Two gunsmiths built it, and neither would let the other have the last word. They’re both still in there.', how: 'You put yours down, or you won. Either way it was in the other hand.', use: 'Fires one way and then the other, and every so often both.' },
  { id: 'coward', from: 'A town that lay down', lore: 'It’s only dented on the back.', how: 'Hobb ran with it, fourteen years ago. Then he came back with it.', use: 'Worn. Your forcefield’s poor when you’re well, and very good when you aren’t.' },
  { id: 'yesterday', from: 'A garage with a level shelf', lore: 'It was bought for one job. The job was a shelf.', how: 'You gave it to yourself. You’d carried it a long way.', use: 'Every heavy blow that lands comes down again a second later.' },
  { id: 'unfinished', from: 'Under a counter', lore: 'Two people started it. The hammer marks go one way, and then the other, and then they stop.', how: 'Magda let you have it for nothing. She said it wasn’t worth anything yet.', use: 'It changes each time somebody works on it.' },
];
export const ORIGIN: Record<string, Origin> = Object.fromEntries(ORIGINS.map((o) => [o.id, o]));
