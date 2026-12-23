// Import this before anything else: takes away what a phone with an old web view (Chrome 87, the build target) has never had.
const gone: [object, string[]][] = [
  [Object, ['hasOwn', 'groupBy']], [Array, ['fromAsync']], [Map, ['groupBy']], [Promise, ['withResolvers', 'try']],
  [Array.prototype, ['at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with']],
  [String.prototype, ['at', 'isWellFormed', 'toWellFormed']], [Object.getPrototypeOf(Uint8Array.prototype) as object, ['at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'with']],
];
for (const [o, names] of gone) for (const n of names) delete (o as Record<string, unknown>)[n];
delete (globalThis as { structuredClone?: unknown }).structuredClone;
