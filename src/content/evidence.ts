// What counts as proof. The left-hand sentences are written into saves and compared exactly, so they never
// change. The right-hand ones are what the notebook shows.
export const EV = {
  bite: 'He was bitten by a dog, and wept while Dr. Maren stitched him.',
  collars: 'A crate of 411 dog collars on Cinder Key. All the same name.',
  saint: 'The machine he left with the Moss Choir feeds on voices. It started when he came.',
  tape: 'Halden went quiet nine days after he came. Its dog lived, and waited, and is fine.',
  blood: 'The blood in the vial is mine.',
  route: 'Every silent world lies on his route. The ones he never reached still sing.',
} as const;
export type EvidenceKey = keyof typeof EV;
export const EV_TEXT: Record<EvidenceKey, string> = {
  bite: 'Hollowmere. Dog bite, right arm. He wept through twenty-two stitches.',
  collars: 'Cinder Key. 411 collars marked BISCUIT. One has a bell.',
  saint: 'Moss Choir. His box drew voices in. There was no return wire.',
  tape: 'Halden, day nine. Crumb survived. The fruit seller lost his voice first.',
  blood: 'Ixi matched the sample to me. Twenty years apart.',
  route: 'Juno’s reels. Every blackout she recorded came after Grey’s gate opened there.',
};
const SHOWN = new Map<string, string>((Object.keys(EV) as EvidenceKey[]).map((k) => [EV[k], EV_TEXT[k]]));
/** The sentence to show for a stored entry. Anything unknown is shown as it was saved. */
export const evidenceText = (stored: string): string => SHOWN.get(stored) ?? stored;
