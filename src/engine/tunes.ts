// The tunes. They are written the way you would hum them: numbers are steps of the scale, ' is up an octave and , is down one,
// - holds the note, . is a rest, and a bar is eight quavers unless it says otherwise.
//
// The first thing in “garage” is two notes falling, the way anybody calls a dog in. Bis-cuit. It’s on the title page in a sadder key,
// it’s all there is to hear in an empty world, and nobody answers it until the end.
import { Rng, hashStr } from './rng.ts';
import type { Hit, Inst } from './band.ts';

export const MODES = {
  maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11], phr: [0, 1, 3, 5, 7, 8, 10],
  har: [0, 2, 3, 5, 7, 8, 11], hij: [0, 1, 4, 5, 7, 8, 10], hun: [0, 2, 3, 6, 7, 8, 11],
};
export type Mode = keyof typeof MODES;
/** Chords, one to a bar (`2.5` is two in a bar), and what is sung over them. */
export type Verse = [chords: string, tune: string];
export interface Tune {
  key: number; mode: Mode; bpm: number; bar?: number; swing?: number;
  A: Verse; B?: Verse;
  /** Which verse, how much of it (`A4` is the first four bars), and who plays. Letters: l lead, s second voice, p pad, a pattern, b bass, d drums. C is made up fresh for each number. */
  form: string[];
  lead: Inst[]; second?: Inst; pad?: Inst; arp?: Inst[]; pats?: string[]; bass?: Inst; low?: string[]; kit?: string[]; fight?: string;
  /** Rolled into the ones made up fresh: notes to leave out, and how busy to be. */
  skip?: number[]; busy?: number;
  /** `gain` evens them out: each was measured in the part of the range a phone can play. */
  wind?: number; wet?: number; oct?: number; gain?: number;
}
// Drums: one letter to a semiquaver (or a quaver, if there are only that many), and a capital is a loud one.
// k kick, t thud, T taiko, s snare, r brush, h hat, o open hat, z shaker, w wood, i rim, m tom, c clap, g triangle, n knock
const DRUM: Record<string, Hit> = { k: 'kick', t: 'thud', q: 'taiko', s: 'snare', r: 'brush', h: 'hat', o: 'open', z: 'shaker', w: 'wood', i: 'rim', m: 'tom', c: 'clap', g: 'tri', n: 'knock' };

const HOME_A: Verse = ['1 6 4 5 1 6 2.5 1', '5 - 3 - - - . . | 5 - 3 - - - 1 2 | 4 - - 3 4 - 6 - | 5 - - - - - . 5 | 5 - 3 - - - 5 6 | 1\' - - 7 6 - 5 - | 4 - 6 - 5 - 2 - | 1 - - - - - . .'];
const HOME_B: Verse = ['4 1/3 2 6 4 1/3 2M 5', '1\' - - 7 6 - 1\' - | 5 - - 3 5 - - - | 6 - - 5 4 - 6 - | 5 - 3 - - - . . | 1\' - - 2\' 3\' - 1\' - | 5 - - 6 5 - 3 - | 6 - - 5 #4 - 6 - | 5 - - - - - . .'];

export const TUNES: Record<string, Tune> = {
  title: {
    key: 65, mode: 'maj', bpm: 74, wind: 0.14, wet: 0.5, gain: 0.64,
    A: ['6 4 1 5 6 4 2 3M', '5 - 3 - - - . . | 5 - 3 - - - 1 2 | 3 - - 4 5 - 3 - | 2 - - - - - . . | 5 - 3 - - - 5 6 | 1\' - - 7 6 - 5 - | 4 - - 3 4 - 2 - | 3 - - - - - . .'],
    B: ['4 5 3 6 4 5 1 1', '6 - - 5 6 - 1\' - | 7 - - 6 5 - - - | 5 - - 4 3 - 5 - | 6 - - - - - 5 6 | 1\' - - 7 6 - 4 - | 5 - - 6 7 - 5 - | 1\' - - - 5 - 3 - | 1 - - - - - . .'],
    form: ['A la', 'A lapb', 'B lsapb', 'A lspb', 'A pa'], lead: ['piano'], second: 'flute', pad: 'strings', arp: ['harp'], pats: ['1 3 4 5 6 5 4 3'], bass: 'bass', low: ['1 - - - - - 5 -'],
  },
  garage: {
    key: 65, mode: 'maj', bpm: 84, swing: 0.1, wet: 0.3, gain: 0.59,
    A: HOME_A, B: HOME_B,
    form: ['A lab', 'A labpd', 'B lsabpd', 'A lsabpd', 'B abp', 'A lad'], lead: ['whistle'], second: 'epiano', pad: 'warm', arp: ['guitar'], pats: ['1 3 4 3 5 3 4 3', '1 3 4 5 3 5 4 3'], bass: 'bass', low: ['1 - - 5 - - 1 -', '1 - - - 5 - - 1'], kit: ['k... r... k.k. r...|z.z.z.z.z.z.z.z.'], fight: 'k..k r... k.k. r..r',
  },
  ending: {
    key: 65, mode: 'maj', bpm: 72, wet: 0.5, gain: 0.64,
    A: HOME_A, B: HOME_B,
    form: ['A la', 'A lapb', 'B lsapb', 'A lsapbd', 'B lsapbd', 'A lsap', 'A l'], lead: ['piano'], second: 'strings', pad: 'choir', arp: ['harp'], pats: ['1 3 4 5 6 5 4 3', '1 3 5 3 6 5 4 3'], bass: 'bass', low: ['1 - - - 5 - - -'], kit: ['................|g...............'],
  },
  lonely: {
    key: 57, mode: 'min', bpm: 58, wind: 0.6, wet: 0.7, gain: 0.86,
    A: ['1 1 6 4 1 3 5 5', '3 - 1 - - - - - | . . . . . . . . | 3 - 1 - - - 2 3 | 4 - - - - - - - | . . . . . . . . | 5 - 3 - - - 4 3 | 2 - - - - - - - | . . . . . . . .'],
    form: ['A l', 'A4 p', 'A lp', 'A4 p'], lead: ['piano'], pad: 'warm', fight: 'q... .... q.q. ....',
  },
  quiet: {
    key: 45, mode: 'phr', bpm: 54, wind: 0.8, wet: 0.8, gain: 0.74, oct: 1,
    A: ['1o 2 1o 1o 4 2 1o 1o', '. . . . . . . . | . . 2 - - - - - | 1 - - - - - - - | . . . . . . . . | . . . . 1\' - - - | . . 6 - - - - - | 5 - - - - - - - | . . . . . . . .'],
    form: ['A p', 'A lp'], lead: ['glass'], pad: 'low', fight: 'q... ..q. q... ....',
  },
  boss: {
    key: 62, mode: 'min', bpm: 138, wet: 0.24, gain: 1.17,
    A: ['1 1 6 5M 1 1 4 5M', '1 . 1 3 2 . 1 . | 1 . 1 3 5 - 4 3 | 6 - - 5 3 - 1 - | 2 - - - #7, - - - | 1 . 1 3 2 . 1 . | 1 . 1 5 7 - 5 - | 1\' - - 7 6 - 4 - | 5 - - - - - #7, -'],
    B: ['6 7 1 1 6 7 5M 5M', '3 - - - 1 - 3 - | 2 - - - 4 - 2 - | 3 - - 2 1 - 3 - | 5 - - - - - . . | 6 - - - 5 - 3 - | 4 - - - 2 - 7, - | #7, - - - 2 - 4 - | 5 - - - #7, - . .'],
    form: ['A lbad', 'A lsbad', 'B lspbad', 'A lsbad', 'B lspbad', 'A bad'], lead: ['brass'], second: 'reed', pad: 'strings', arp: ['low'], pats: ['1 1 4 1 1 3 1 2'], bass: 'synth', low: ['1 1 8 1 1 1 8 1'], kit: ['K..k..K.s...K.kk|q.......Q.....q.|h.h.h.h.h.h.h.h.', 'K..kS.k.K.k.S..s|q...............|h.hhh.h.h.hhh.o.'],
  },
  arena: {
    key: 64, mode: 'dor', bpm: 126, wet: 0.24, gain: 1.02,
    A: ['1 1 4 1 7 4 1.7 1', '1 - 5 - 5 5 5 - | 5 - 6 - 5 - 3 - | 4 - 6 - 6 6 6 - | 5 - - - - - . . | 7 - - 6 7 - 2\' - | 6 - - 5 4 - 6 - | 5 - 3 - 4 - 2 - | 1 - - - - - . .'],
    B: ['3 7 4 1 3 7 4 5', '7 - - 5 7 - - - | 4 - - 2 4 - - - | 6 - 5 - 4 - 6 - | 5 - - - - - . . | 7 - - 5 7 - 2\' - | 4\' - - 2\' 7 - - - | 1\' - 6 - 4 - 6 - | 2\' - - - 5 - . .'],
    form: ['A lbad', 'A lsbad', 'B lspbd', 'C lbad', 'A lspbad'], lead: ['brass'], second: 'brass', pad: 'strings', arp: ['low', 'reed'], pats: ['1 . 3 1 . 3 4 3', '1 1 . 1 1 . 3 4'], bass: 'synth', low: ['1 . 1 1 . 1 5 1'], kit: ['K...s..kK.k.s...|h.h.h.h.h.h.h.h.', 'Q..q..Q.q..qQ.q.|z.z.z.z.z.z.z.z.'], busy: 1,
  },
  circus: {
    key: 60, mode: 'maj', bpm: 172, bar: 6, wet: 0.26, gain: 0.69,
    A: ['1 1 5 5 5 5 1 1', '5 - #4 - 5 - | 3\' - - - 1\' - | 7 - 6 - 7 - | 2\' - - - - - | 4\' - 3\' - 2\' - | 7 - - - 5 - | 1\' - 7 - 1\' - | 3\' - - - . .'],
    B: ['4 4 1 1 2M 2M 5 5', '6 - 1\' - 6 - | 4\' - - - 1\' - | 5 - 1\' - 5 - | 3\' - - - 5 - | #4 - 6 - 1\' - | 2\' - - - 6 - | 7 - 1\' - #1\' - | 2\' - - - . .'],
    form: ['A lab', 'A labd', 'B lsabd', 'A lsabd', 'C lab'], lead: ['organ'], second: 'whistle', arp: ['reed'], pats: ['. . 3 - 3 -'], bass: 'bass', low: ['1 - . . . .', '5 - . . . .'], kit: ['k...r.r.....', 'k...i.i.....'], fight: 'k...s.s.k.s.',
  },
  citadel: {
    key: 62, mode: 'dor', bpm: 98, swing: 0.12, wet: 0.24, gain: 0.54,
    A: ['1 4 1 4 3 7 4 1', '1 3 5 - 5 4 5 - | 6 - 4 - - - . . | 1 3 5 - 7 6 5 - | 6 - - - 4 - . . | 5 - 7 - 7 1\' 7 5 | 4 - - 2 4 - - - | 6 - 5 4 6 - 1\' - | 5 - 3 - 1 - . .'],
    B: ['3 7 1 1 3 7 5 5', '7 - - 5 3 - 5 - | 4 - - 2 7, - 2 - | 3 - - 4 5 - 3 - | 1 - - - - - . . | 7 - - 5 3 - 5 - | 4 - - 5 4 - 2 - | 5 - - 4 5 - 7 - | 2\' - - - - - . .'],
    form: ['A2 abd', 'A labd', 'B lsabd', 'A lsabpd', 'C labd', 'B4 abpd', 'A lsad'], lead: ['clar'], second: 'epiano', pad: 'warm', arp: ['mallet'], pats: ['1 . 4 3 . 4 3 .', '1 3 . 4 . 3 4 .'], bass: 'bass', low: ['1 . . 1 . 5 8 .', '1 . . 5 . . 8 5'], kit: ['k..k..n.k...n..n|z.z.z.z.z.z.z.z.', 'k.....w.k..w..w.|z.zzz.zzz.zzz.zz'], fight: 'K..k s..k ..k. s..s',
  },
  frost: {
    key: 62, mode: 'min', bpm: 70, wind: 0.5, wet: 0.55, gain: 0.61,
    A: ['1 6 3 7 4 1 5 5', '5 - - 3 1 - - - | 3 - - 2 1 - - - | 5 - - 4 3 - 5 - | 4 - - - 2 - 4 - | 6 - - 5 4 - - - | 5 - - 4 3 - - - | 2 - - 3 4 - 2 - | 5 - - - - - . .'],
    B: ['6 7 1 1 6 7 3 5', '1\' - - 7 6 - 3 - | 4 - - 5 7 - - - | 5 - - 3 1 - 3 - | 5 - - - - - . . | 1\' - - 2\' 3\' - 1\' - | 2\' - - 1\' 7 - 4 - | 5 - - - 7 - 5 - | 2 - - - - - . .'],
    form: ['A la', 'B lpa', 'C lpab', 'A lspab', 'B4 pa', 'C lspa'], lead: ['box', 'glass', 'flute'], second: 'strings', pad: 'strings', arp: ['harp', 'piano'], pats: ['1 3 4 5 - 4 3 -', '1 - 3 - 4 - 3 -'], bass: 'bass', low: ['1 - - - - - - -'], fight: 'q..q ..q. q..q q...',
  },
  ash: {
    key: 62, mode: 'phr', bpm: 86, wind: 0.3, wet: 0.36, gain: 0.73, oct: -1,
    A: ['1 2 1 2 4 3 2 1M', '5 - - 4 3 - 1 - | 2 - - - 4 - - - | 5 - - 6 5 - 3 - | 4 - - - 2 - . . | 1\' - - 7 6 - 4 - | 5 - - 6 7 - 5 - | 4 - - 3 2 - 4 - | 1 - - - - - . .'],
    B: ['6 3 4 1 6 3 2 1M', '3 - - 4 3 - 1 - | 5 - - 4 3 - - - | 4 - - 3 4 - 6 - | 5 - - - - - . . | 6 - - 5 6 - 1\' - | 7 - - 6 5 - 3 - | 2 - - 3 4 - 2 - | 1 - - - - - . .'],
    form: ['A lb', 'A labd', 'B lspbd', 'C labd', 'A lspbad', 'C pbd'], lead: ['guitar', 'clar', 'reed'], second: 'clar', pad: 'low', arp: ['guitar'], pats: ['1 . 3 4 . 3 4 3', '1 3 4 . 3 4 . 3'], bass: 'bass', low: ['1 - - 1 - - 5 -'], kit: ['q.....q.q.......|............w...', 'q..t..q...t.....|z...z...z...z...'], fight: 'Q..q ..Q. q.q. Q...',
  },
  verdant: {
    key: 67, mode: 'maj', bpm: 88, wet: 0.36, gain: 0.51,
    A: ['1 4 1 5 6 4 5 1', '3 - 5 - 5 6 5 3 | 1 - - 6, 1 - - - | 3 - 5 - 5 6 1\' - | 2\' - - - 7 - 5 - | 6 - - 1\' 6 - 3 - | 4 - 6 - 1\' - 6 - | 5 - - 6 5 - 2 - | 1 - - - - - . .'],
    B: ['4 5 3 6 2 5 1 5', '6 - - 5 4 - 6 - | 5 - - 4 2 - 5 - | 3 - - 2 3 - 5 - | 6 - - - - - . . | 4 - - 5 6 - 4 - | 5 - - 6 7 - 2\' - | 1\' - - 5 3 - 5 - | 2 - - - - - . .'],
    form: ['A lab', 'C labd', 'B lspab', 'A lspabd', 'C pab', 'C lsabd'], lead: ['flute', 'whistle', 'kalimba'], second: 'clar', pad: 'warm', arp: ['harp', 'guitar'], pats: ['1 3 4 5 4 3 4 3', '1 4 3 5 4 3 4 3'], bass: 'bass', low: ['1 - - - 5 - - -', '1 - - 5 - - 1 -'], kit: ['t.....w...t...w.|z...z...z...z...', 'n..w..n...w.n...'], fight: 'q..q ..n. q.q. n..n',
  },
  fungal: {
    key: 60, mode: 'lyd', bpm: 74, swing: 0.14, wet: 0.5, gain: 0.58,
    A: ['1 2 1 2 6 2 5 1', '5 - 3 - 3 2 3 - | 4 - - 2 4 - 6 - | 5 - 3 - 3 5 7 - | 6 - - - 4 - - - | 3 - 1 - 1 2 3 - | 4 - - 3 2 - - - | 5 - 7, - 7, 1 2 - | 1 - - - - - . .'],
    B: ['3 6 2 5 3 6 2 2', '7 - - - 5 - - - | 6 - - - 3 - - - | 4 - - - 6 - - - | 5 - - - - - . . | 7 - - - 5 - - - | 1\' - - - 6 - - - | 6 - - 5 4 - 2 - | 4 - - - - - . .'],
    form: ['A lpb', 'B lsp', 'C lpab', 'A lspabd', 'B4 pa', 'C lab'], lead: ['kalimba', 'clar', 'mallet'], second: 'choir', pad: 'choir', arp: ['kalimba', 'glass'], pats: ['1 . 5 . 3 . 6 .', '1 . . 4 . . 5 .'], bass: 'bass', low: ['1 - - - . 5 - -'], kit: ['w.....w....w....', 't.....w.....w...'], fight: 'q..n ..q. n.q. n...',
  },
  glass: {
    key: 64, mode: 'hij', bpm: 80, wind: 0.4, wet: 0.45, gain: 0.75, oct: -1,
    A: ['1 1 2 1 4 4 7 1', '1 - 2 - 3 - - 2 | 3 - 4 - 5 - - - | 6 - 5 - 4 - 2 - | 3 - - 2 1 - - - | 4 - 5 - 6 - - 5 | 1\' - 7 - 6 - 4 - | 2 - 3 - 4 - 2 - | 1 - - - - - . .'],
    B: ['2 2 1 1 2 2 7 1', '4 - - 5 6 - - - | 6 5 4 - 2 - - - | 3 - - 4 5 - - - | 5 4 3 - 1 - - - | 4 - - 5 6 - 1\' - | 2\' - - 1\' 6 - 4 - | 4 - 3 - 2 - 7, - | 1 - - - - - . .'],
    form: ['A lb', 'A labd', 'B lspbd', 'C labd', 'A lspabd'], lead: ['koto', 'clar', 'flute'], second: 'flute', pad: 'low', arp: ['koto', 'harp'], pats: ['1 . 1 3 . 1 4 .', '1 3 1 4 1 3 1 .'], bass: 'bass', low: ['1 - - - 1 - 5 -'], kit: ['t.....w.t...w...', 't..w..t...w.t.w.'], fight: 'Q.t. t.Q. t.t. Q.tt',
  },
  drowned: {
    key: 60, mode: 'dor', bpm: 74, wind: 0.24, wet: 0.6, gain: 0.52,
    A: ['1 7 4 1 1 7 4 5', '5 - - - 3 - 4 - | 2 - - - - - 4 - | 6 - - 5 4 - 6 - | 5 - - - - - . . | 1\' - - - 7 - 5 - | 4 - - - 2 - 4 - | 6 - - - 4 - 1 - | 2 - - - - - . .'],
    B: ['3 4 1 1 3 7 4 4', '7 - - 5 3 - 5 - | 6 - - 5 4 - - - | 3 - - 2 1 - 3 - | 5 - - - - - . . | 7 - - 1\' 7 - 5 - | 4 - - 5 4 - 2 - | 1 - - 2 4 - 6 - | 6 - - - - - . .'],
    form: ['A la', 'A lpab', 'B lspab', 'C lpa', 'A lspabd'], lead: ['epiano', 'flute', 'clar'], second: 'choir', pad: 'choir', arp: ['harp'], pats: ['13 45 65 43 13 45 65 43', '1 3 4 5 6 5 4 3'], bass: 'bass', low: ['1 - - - - - 5 -'], kit: ['t.........t.....', 't...............|........w.......'], fight: 'q..q ..q. t.q. q...',
  },
  meadow: {
    key: 62, mode: 'maj', bpm: 96, swing: 0.1, wet: 0.26, gain: 0.51,
    A: ['1 1 4 1 1 6 2.5 1', '1 2 3 - 5 - 3 - | 5 - 6 5 3 - 1 - | 4 5 6 - 1\' - 6 - | 5 - - - 3 - . . | 1 2 3 - 5 - 3 - | 6 - 5 3 6 - 1\' - | 6 - 4 - 5 - 7, - | 1 - - - - - . .'],
    B: ['4 1 5 6 4 1 2 5', '6 - 6 5 6 - 1\' - | 5 - 5 3 5 - - - | 2\' - 1\' 7 5 - 7 - | 1\' - - 7 6 - . . | 6 - 6 5 4 - 6 - | 5 - 3 - 1 - 3 - | 4 - 4 3 2 - 4 - | 5 - - - - - . .'],
    form: ['A lab', 'A labd', 'B lsabd', 'C labd', 'A lspabd', 'C pab'], lead: ['whistle', 'flute', 'clar', 'mallet'], second: 'reed', pad: 'warm', arp: ['guitar'], pats: ['1 3 4 3 1 3 4 3', '1 4 3 4 1 4 3 4'], bass: 'bass', low: ['1 - 5 - 1 - 5 -', '1 - - 5 1 - - 5'], kit: ['k...z.z.k...z.z.', 'k..zr.z.k.kzr.z.'], fight: 'k..k s..k k.k. s..s', busy: 1,
  },
  crystal: {
    key: 60, mode: 'lyd', bpm: 84, wet: 0.6, gain: 0.89,
    A: ['1 5 2 6 1 5 2 2', '3 - - - 5 - - - | 2 - - - 7 - - - | 6 - - - 4 - 2 - | 3 - - - - - . . | 3 - - - 5 - 7 - | 2\' - - - 7 - 5 - | 6 - - 5 4 - 2 - | 4 - - - - - . .'],
    B: ['6 3 2 5 6 3 2 5', '1\' - 7 - 6 - 3 - | 7 - 5 - 3 - - - | 4 - 3 - 2 - 4 - | 5 - - - - - . . | 1\' - 7 - 6 - 1\' - | 7 - 1\' - 7 - 5 - | 6 - 5 - 4 - 6 - | 5 - - - 2 - . .'],
    form: ['A2 a', 'A lap', 'B lapb', 'C lspab', 'A lspab', 'A4 ap'], lead: ['bell', 'glass', 'box'], second: 'choir', pad: 'choir', arp: ['glass', 'harp', 'bell'], pats: ['14 53 64 53 14 53 64 53', '1 5 3 6 4 5 3 6'], bass: 'bass', low: ['1 - - - - - - -'], kit: ['g...............|................'], fight: 'q..q ..q. q.q. n...',
  },
  city: {
    key: 60, mode: 'min', bpm: 66, wind: 0.36, wet: 0.55, gain: 0.7,
    A: ['1 7 6 5M 4 1 6 5M', '5 - - - 3 - 2 1 | 2 - - - - - . . | 3 - - - 1 - 7, 6, | #7, - - - 2 - . . | 4 - - - 6 - 4 - | 3 - - - 5 - 1 - | 6, - - 7, 1 - 3 - | 2 - - - - - . .'],
    B: ['6 3 7 1 6 3 4 5M', '1\' - - - 6 - - - | 7 - - 6 5 - - - | 4 - - - 2 - 4 - | 5 - - 4 3 - - - | 1\' - - - 3\' - 1\' - | 7 - - - 5 - - - | 6 - - 5 4 - 1 - | 2 - - - - - . .'],
    form: ['A l', 'A lp', 'B lspb', 'C lpb', 'A4 p', 'C la'], lead: ['piano', 'epiano'], second: 'strings', pad: 'strings', arp: ['piano'], pats: ['1 - 3 - 4 - 3 -'], bass: 'bass', low: ['1 - - - - - - -'], fight: 'q..q ..t. q.q. t..t',
  },
  neon: {
    key: 62, mode: 'min', bpm: 104, wet: 0.3, gain: 0.83,
    A: ['1 6 3 7 1 6 3 7', '5 - - 4 3 - 4 5 | 3 - - - 1 - - - | 5 - - 4 3 - 5 7 | 4 - - - 2 - . . | 5 - - 4 3 - 4 5 | 6 - - 5 3 - 1 - | 3 - - 4 5 - 7 - | 4 - - - - - . .'],
    B: ['6 7 1 1 6 7 3 5M', '1\' - 7 - 1\' - 3\' - | 2\' - 1\' - 7 - 4 - | 5 - - 7 5 - 3 - | 1 - - - - - . . | 1\' - 7 - 1\' - 3\' - | 4\' - 3\' - 2\' - 7 - | 3\' - - 2\' 7 - 5 - | 2\' - - - #7 - . .'],
    form: ['A2 abd', 'A labd', 'B lspabd', 'C labd', 'A lspabd', 'C4 pa'], lead: ['pulse', 'synth', 'epiano'], second: 'pulse', pad: 'warm', arp: ['pulse', 'synth'], pats: ['13 45 43 45 13 45 43 45', '14 34 54 34 14 34 54 34'], bass: 'synth', low: ['1 1 8 1 1 1 8 1', '1 . 1 1 . 1 8 .'], kit: ['K...K...K...K...|....S.......S...|..o...o...o...o.', 'K.....k.k.......|....S.......S...|h.hhh.hhh.hhh.hh'], fight: 'K..k S..k K.k. S..s', busy: 1, oct: 0,
  },
  reef: {
    key: 65, mode: 'lyd', bpm: 104, bar: 6, wind: 0.2, wet: 0.5, gain: 0.47,
    A: ['1 5 2 6 1 5 2 5', '5 - 3 5 - 7 | 2\' - - 7 - - | 6 - 4 6 - 1\' | 3\' - - - - . | 5 - 3 5 - 7 | 2\' - - 5 - - | 4 - 6 4 - 2 | 5 - - - - .'],
    B: ['6 3 2 5 6 3 2 5', '3\' - 2\' 1\' - 6 | 7 - 1\' 7 - 5 | 6 - 5 4 - 2 | 5 - - - - . | 1\' - 7 6 - 1\' | 7 - 5 3 - 5 | 4 - 3 2 - 4 | 2 - - - - .'],
    form: ['A la', 'A labp', 'B lsabp', 'C labpd', 'A lsabpd'], lead: ['mallet', 'kalimba', 'flute'], second: 'flute', pad: 'warm', arp: ['harp', 'glass'], pats: ['1 3 4 5 4 3', '1 4 3 5 4 3'], bass: 'bass', low: ['1 - - - - 5', '1 - - 5 - -'], kit: ['z...z.z...z.', 't.....w...z.'], fight: 'q...t.q...t.',
  },
  autumn: {
    key: 57, mode: 'min', bpm: 78, wind: 0.18, wet: 0.45, gain: 1.35, oct: 0,
    A: ['1o 1o 6 6 4 1o 5o 1o', '1 - 2 3 5 - - - | 6 - 5 - 3 - 2 - | 1 - - 2 3 - 5 - | 6 - - - - - . . | 1\' - 6 5 6 - - - | 5 - 3 - 2 - 1 - | 2 - - 3 5 - 2 - | 1 - - - - - . .'],
    B: ['6 5o 6 1o 4 5o 6 5o', '3\' - - 2\' 1\' - 6 - | 5 - - - 2 - - - | 3 - - 5 6 - 1\' - | 5 - - - - - . . | 6 - - 5 6 - 1\' - | 2\' - - 1\' 5 - - - | 3\' - 2\' - 1\' - 6 - | 5 - - - - - . .'],
    form: ['A l', 'A lb', 'B lsb', 'C lapb', 'A lsabd', 'C lb'], lead: ['koto', 'flute'], second: 'flute', pad: 'warm', arp: ['koto', 'harp'], pats: ['1 - 3 4 - 3 4 -', '1 - - 3 - 4 - 3'], bass: 'bass', low: ['1 - - - - - - -'], kit: ['q...............|............w.w.', 'q.........q.....'], fight: 'Q..q ..q. Q.q. w.ww', skip: [4, 7],
  },
  sky: {
    key: 65, mode: 'lyd', bpm: 90, wind: 0.42, wet: 0.5, gain: 0.6,
    A: ['1 2 3 5 1 2 6 2', '1 - 5 - - - 4 5 | 6 - - - 4 - 2 - | 7 - - - 5 - 3 - | 2 - - - - - . . | 1 - 5 - - - 7 1\' | 2\' - - - 6 - 4 - | 3\' - - 2\' 1\' - 6 - | 4 - - - 2 - . .'],
    B: ['6 3 2 5 6 3 2 5', '6 - 1\' - 3\' - - - | 7 - - - 5 - - - | 4 - 6 - 2\' - - - | 7 - - - 5 - . . | 6 - 1\' - 3\' - 2\' 1\' | 7 - - 1\' 7 - 5 - | 6 - - 5 4 - 6 - | 5 - - - - - . .'],
    form: ['A la', 'A lpab', 'B lspab', 'C lpabd', 'A lspabd', 'C pa'], lead: ['flute', 'whistle', 'bell'], second: 'strings', pad: 'strings', arp: ['harp', 'mallet'], pats: ['13 45 6 5 43 45 6 5', '1 3 5 4 6 5 4 3'], bass: 'bass', low: ['1 - - - 5 - - -'], kit: ['t.......z.z.....', 'z...z...z...z.z.'], fight: 'q..q ..t. q.q. t..t',
  },
  bloom: {
    key: 65, mode: 'maj', bpm: 102, swing: 0.12, wet: 0.24, gain: 0.56,
    A: ['1 1 4 4 5 5 1 5', '5 . 3 5 . 1\' . 5 | 6 5 3 . 1 . . . | 6 . 4 6 . 1\' . 6 | 1\' 6 4 . 6 . . . | 7 . 5 7 . 2\' . 7 | 1\' 7 5 . 2 . . . | 5 . 3 5 . 1\' . 3\' | 2\' . . 7 5 . . .'],
    B: ['6 3 4 1 6 3 2 5', '1\' - 6 - 3 - 6 - | 7 - 5 - 3 - - - | 6 - 4 - 1 - 4 - | 5 - - - 3 - . . | 1\' - 6 - 3 - 6 - | 7 - 5 - 7 - 2\' - | 1\' - 6 - 4 - 6 - | 5 - - - - - . .'],
    form: ['A lab', 'A labd', 'B lsabd', 'C labd', 'A lsabpd'], lead: ['mallet', 'whistle', 'kalimba'], second: 'clar', pad: 'warm', arp: ['guitar', 'mallet'], pats: ['. 3 . 4 . 3 . 4', '. 4 3 . . 4 3 .'], bass: 'bass', low: ['1 . . 5 1 . 5 .', '1 . 5 . 1 . 5 .'], kit: ['k..z..z.k..z..z.|....w.......w.w.', 'k...c...k.k.c...|z.z.z.z.z.z.z.z.'], fight: 'k..k s..k k.k. s..s', busy: 1,
  },
  bone: {
    key: 57, mode: 'har', bpm: 112, wet: 0.3, gain: 0.65, oct: 1,
    A: ['1 1 5 5 5 5 1 1', '1 . 3 5 . 5 5 . | 6 5 3 . 1 . . . | 7, . 2 4 . 4 4 . | 5 4 2 . 7, . . . | 2 . 4 6 . 6 6 . | 7 6 4 . 2 . . . | 1\' . 7 1\' . 5 3 . | 1 . . . . . . .'],
    B: ['4 1 5 1 4 1 5 1', '4 - 6 - 1\' - 6 - | 5 - 3 - 1 - - - | 2 - 4 - 7, - 4 - | 3 - - - 1 - . . | 4 - 6 - 1\' - 2\' - | 3\' - 1\' - 5 - - - | 7 - 6 - 4 - 2 - | 1 - - - - - . .'],
    form: ['A lb', 'A labd', 'B lsabd', 'C labd', 'A lsabd'], lead: ['mallet', 'reed', 'clar'], second: 'reed', arp: ['guitar', 'reed'], pats: ['. . 3 . . . 3 .', '. 3 . 4 . 3 . 4'], bass: 'bass', low: ['1 . . . 5 . . .', '1 . . 5 . . 1 .'], kit: ['w...w.w.w...w.ww|k.......k.......', 'k..w..w.k..w.ww.'], fight: 'k..k w.sk k.k. s.ww', busy: 1,
  },
  deep: {
    key: 52, mode: 'phr', bpm: 62, wind: 0.36, wet: 0.85, gain: 0.82, oct: 1,
    A: ['1o 2 1o 1o 4 4 1 1', '. . . . 5 - - - | . . 6 - - - - - | 5 - - - 1\' - - - | . . . . . . . . | . . . . 4 - - - | . . 6 - 4 - - - | 3 - - - 1 - - - | . . . . . . . .'],
    form: ['A p', 'A lp', 'A lpb', 'A pb'], lead: ['glass', 'kalimba', 'bell'], pad: 'choir', bass: 'low', low: ['1 - - - - - - -'], fight: 'Q..q ..q. q..q Q...',
  },
  midnight: {
    key: 60, mode: 'min', bpm: 62, wind: 0.3, wet: 0.6, gain: 0.74,
    A: ['1 6 4 5 1 6 4 1', '3 - - 2 1 - - - | . . 3 - 5 - - - | 6 - - 5 4 - - - | . . 5 - 2 - - - | 3 - - 2 1 - 5, - | 6, - - 1 3 - - - | 4 - - 3 4 - 6 - | 5 - - - - - . .'],
    B: ['6 7 3 1 6 7 1 1', '1\' - - - 6 - 5 - | 4 - - - 7 - - - | 5 - - - 3 - 5 - | 1\' - - - - - . . | 1\' - - 2\' 3\' - 1\' - | 2\' - - - 7 - 4 - | 5 - - 4 3 - 2 - | 1 - - - - - . .'],
    form: ['A l', 'A lpb', 'B lspb', 'C lpab', 'A lp'], lead: ['epiano', 'box', 'piano'], second: 'warm', pad: 'warm', arp: ['harp'], pats: ['1 - 3 - 4 - 5 -'], bass: 'bass', low: ['1 - - - - - - -'], fight: 'q..q ..q. t.q. t...',
  },
  mirror: {
    // Played backwards, it’s the same tune.
    key: 57, mode: 'hun', bpm: 84, wet: 0.65, gain: 0.64, oct: 1,
    A: ['1 6 5 1 1 5 6 1', '1 - 3 - 5 - 3 - | 6 - 5 - 3 - 1 - | 2 - 5 - 7 - 5 - | 3 - 5 - 1\' - - - | 1\' - - - 5 - 3 - | 5 - 7 - 5 - 2 - | 1 - 3 - 5 - 6 - | 3 - 5 - 3 - 1 -'],
    form: ['A l', 'A lp', 'A lapb', 'A lsap', 'A ap'], lead: ['box'], second: 'glass', pad: 'choir', arp: ['glass'], pats: ['1 . 4 . 5 . 4 .'], bass: 'bass', low: ['1 - - - - - - -'], fight: 'q..q ..q. .q.. q..q',
  },
  sleeping: {
    key: 65, mode: 'maj', bpm: 72, bar: 6, wind: 0.12, wet: 0.6, gain: 0.75,
    A: ['1 4 1 5 1 4 5 1', '3 - - - 5 - | 4 - - - - - | 3 - - - 1 - | 2 - - - - - | 3 - - - 5 - | 1\' - - - 6 - | 5 - - 4 2 - | 1 - - - . .'],
    B: ['4 1 4 1 6 2 5 5', '6 - - - 1\' - | 5 - - - 3 - | 6 - - - 1\' - | 5 - - - - - | 1\' - - - 6 - | 4 - - - 6 - | 5 - - - 7 - | 2 - - - . .'],
    form: ['A l', 'A lp', 'B lpa', 'A lpa', 'B p'], lead: ['box'], pad: 'warm', arp: ['harp'], pats: ['1 - 3 - 4 -'], bass: 'bass', low: ['1 - - - - -'], fight: 'q.....t.....',
  },
  still: {
    // Sixty to the minute, and it never gets as far as the note it’s going to.
    key: 62, mode: 'dor', bpm: 60, wet: 0.7, gain: 0.72,
    A: ['1 4 1 5 1 4 5 5', '1 - 3 - 5 - - - | 4 - 3 - 4 - - - | 1 - 3 - 5 - 6 - | 7 - - - - - . . | 1 - 3 - 5 - - - | 6 - 5 - 4 - 3 - | 2 - 3 - 4 - 2 - | 7, - - - - - . .'],
    B: ['6 3 4 5 6 3 5 5', '1\' - - 7 6 - - - | 5 - - - 3 - - - | 4 - - 5 6 - 4 - | 5 - - - . . . . | 1\' - - 7 6 - - - | 5 - 6 - 7 - - - | 2\' - - - 7 - - - | 7 - - - - - . .'],
    form: ['A l', 'A lp', 'B lpa', 'A lpa', 'B lp'], lead: ['box', 'kalimba'], pad: 'warm', arp: ['glass'], pats: ['1 . . . 4 . . .'], bass: 'bass', low: ['1 - - - - - - -'], fight: 'w...i...w...i...',
  },
  flooded: {
    // Up for two bars, and down for two. It’s never late.
    key: 63, mode: 'maj', bpm: 66, bar: 6, wind: 0.22, wet: 0.62, gain: 0.74,
    A: ['1 4 6 5 1 4 5 1', '1 - 2 3 - 5 | 6 - - - - - | 1\' - 7 6 - 5 | 5 - - - - - | 5 - 4 3 - 2 | 4 - - 1 - - | 3 - 2 1 - 7, | 1 - - - . .'],
    B: ['6 3 4 1 6 3 2 5', '1\' - - 7 6 - | 5 - - - - - | 4 - 5 6 - 4 | 3 - - - - - | 1\' - - 2\' 3\' - | 2\' - - 7 - - | 6 - 5 4 - 3 | 5 - - - . .'],
    form: ['A l', 'A lpa', 'B lspa', 'A lpab', 'B lpa'], lead: ['reed', 'whistle'], second: 'mallet', pad: 'strings', arp: ['harp'], pats: ['1 3 5 8 5 3'], bass: 'bass', low: ['1 - - 5 - -'], fight: 'q..t..q.t.t.',
  },
  endless: {
    // The same eight bars again. There’s only ever the one note different.
    key: 62, mode: 'maj', bpm: 74, bar: 6, wet: 0.72, gain: 0.7,
    A: ['1 6 4 5 1 6 4 1', '3 - 2 1 - - | 3 - 2 1 - - | 4 - 3 1 - - | 2 - - - - - | 3 - 2 1 - - | 3 - 2 6 - - | 4 - 3 1 - - | 1 - - - . .'],
    B: ['1 6 4 5 1 6 4 1', '3 - 2 1 - - | 3 - 2 6, - - | 4 - 3 6 - - | 2 - - 5 - - | 3 - 2 5 - - | 3 - 2 1\' - - | 4 - 3 4 - - | 1 - - - . .'],
    form: ['A l', 'A lp', 'B lp', 'A lpa', 'B lpa'], lead: ['kalimba', 'box'], pad: 'warm', arp: ['harp'], pats: ['1 . 5 . 3 .'], bass: 'bass', low: ['1 - - - - -'], fight: 'q..t..q.t.t.',
  },
  backwards: {
    // Two notes, going up. You’ve heard them go down.
    key: 64, mode: 'maj', bpm: 92, wet: 0.5, gain: 0.7, swing: 0.12,
    A: ['5 1 4 1 5 6 4 1', '. . 3 - 5 - - - | . . 3 - 5 - - - | 6 - 5 - 4 - 6 - | 5 - - - - - . . | . . 2 - 4 - - - | . . 3 - 6 - - - | 4 - 6 - 1\' - 6 - | 5 - - - 3 - . .'],
    B: ['4 5 3 6 4 5 1 1', '1\' - 6 - 4 - - - | 2\' - 7 - 5 - - - | 7 - 5 - 3 - - - | 6 - - - - - . . | 4 - 6 - 1\' - - - | 5 - 7 - 2\' - - - | . . 3 - 5 - 1\' - | 1\' - - - - - . .'],
    form: ['A l', 'A lpb', 'B lspb', 'A lapb', 'C lpab'], lead: ['clar', 'whistle', 'reed'], second: 'mallet', pad: 'strings', arp: ['mallet'], pats: ['5 . 4 . 3 . 1 .'], bass: 'bass', low: ['5 - - - 1 - - -'], fight: 'q..q ..q. t..q ..q.',
  },
};

// ---- reading them ------------------------------------------------------------------------------------------------------------
export interface Chord { tones: number[]; bass: number }
/** `s` where it starts, in steps from the top; `n` how long; `m` which note; `v` how hard. */
export interface Note { s: number; n: number; m: number; v: number; h?: Hit }
export interface Part { role: string; inst: Inst | 'kit'; notes: Note[]; fight?: true }
export interface Score { bpm: number; bar: number; steps: number; swing: number; key: number; mode: Mode; wind: number; wet: number; gain: number; parts: Part[] }

/** A step of the scale, as semitones above the key. 1 is the key itself and 8 is the one above. */
const semi = (mode: number[], deg: number) => mode[(((deg - 1) % 7) + 7) % 7]! + 12 * Math.floor((deg - 1) / 7);
/** “2M/4”: which step it’s built on, then M or m to insist, o for no third, and what goes underneath. */
export function chord(name: string, mode: number[]): Chord {
  const [, d, q, u] = /^([1-7])([Mmo]?)(?:\/([1-7]))?$/.exec(name)!, k = Number(d), root = semi(mode, k), third = semi(mode, k + 2) - root, fifth = semi(mode, k + 4) - root;
  return { tones: q === 'o' ? [root, root + 7] : [root, root + (q === 'M' ? 4 : q === 'm' ? 3 : third), root + (q ? 7 : fifth)], bass: u ? semi(mode, Number(u)) : root };
}
/** One chord for each half bar, however many were written. */
export function chords(line: string, mode: number[]): Chord[] { return line.trim().split(/\s+/).flatMap((b) => { const c = b.split('.').map((x) => chord(x, mode)); return c.length === 1 ? [c[0]!, c[0]!] : c; }); }
export interface Sung { s: number; n: number; deg: number; sharp: number }
/** Turns “5 - 3 . | …” into notes. Two or three squeezed together share the one step. */
export function sung(line: string, bar: number): Sung[] {
  const out: Sung[] = []; let s = 0;
  for (const b of line.split('|')) {
    const toks = b.trim().split(/\s+/); if (toks.length !== bar) throw new Error(`a bar of ${toks.length}: ${b}`);
    for (const t of toks) {
      const bits = [...t.matchAll(/([#b]?)([1-7])([',]*)|[-.]/g)], w = 1 / bits.length;
      bits.forEach((m, i) => { if (m[2]) out.push({ s: s + i * w, n: w, deg: Number(m[2]) + 7 * (m[3]!.split("'").length - 1) - 7 * (m[3]!.split(',').length - 1), sharp: m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0 }); else if (m[0] === '-' && out.length) out[out.length - 1]!.n += w; });
      s++;
    }
  }
  return out;
}

// ---- making one up ---------------------------------------------------------------------------------------------------------------
const CALM = ['x---x---', 'x--xx---', 'x-x-x---', 'x---x-x-', 'x--x--x-', 'x-----x-'], BUSY = ['x-xxx-x-', 'xxx-x-x-', 'x-x-xxx-', 'x--xx-xx', 'x-xx-xx-'], WALTZ = ['x--x--', 'x-xx-x', 'x-xx--', 'x----x', 'x-x-x-'];
/** Every number’s own eight bars. An idea, the same idea again on the next chord, a different one, and somewhere to land. */
export function invent(r: Rng, t: Tune, line: Chord[]): Sung[] {
  const bar = t.bar ?? 8, mode = MODES[t.mode], old = sung(t.A[1], bar).map((n) => n.deg), lo = Math.min(...old), hi = Math.max(...old), mid = Math.round((lo + hi) / 2), pool = bar === 6 ? WALTZ : t.busy ? [...BUSY, ...CALM.slice(1, 4)] : CALM, a = r.pick(pool), b = r.pick(pool.filter((q) => q !== a)), end = bar === 6 ? 'x-----' : 'x-----..', out: Sung[] = [];
  const ok = (deg: number) => !t.skip?.includes((((deg - 1) % 7) + 7) % 7 + 1), tone = (deg: number, c: Chord) => c.tones.some((q) => (((semi(mode, deg) - q) % 12) + 12) % 12 === 0);
  /** The nearest note of the chord to where the tune was going. */
  const land = (want: number, c: Chord, not?: number) => { for (let k = 0; k < 8; k++) for (const s of r.chance(0.5) ? [1, -1] : [-1, 1]) { const d = want + k * s; if (d >= lo && d <= hi && d !== not && ok(d) && tone(d, c)) return d; } return want; };
  let was = land(mid + r.int(-1, 1), line[0]!); const shape: number[] = Array.from({ length: 8 }, () => r.pick([-2, -1, -1, 1, 1, 2]));
  for (let i = 0; i < line.length / 2; i++) {
    const last = i % 4 === 3, cell = last ? end : i % 4 === 2 ? b : a, go = i % 4 === 2 ? shape.map((q) => -q) : shape; let k = 0;
    for (let j = 0; j < bar; j++) {
      const q = cell[j]!; if (q === '-') { out[out.length - 1]!.n++; continue; } if (q === '.') continue;
      const c = line[i * 2 + (j >= bar / 2 ? 1 : 0)]!, strong = j === 0 || j === (bar === 6 ? 3 : 4); let d: number;
      if (last) d = i === line.length / 2 - 1 ? land(1 + 7 * Math.round((was - 1) / 7), c) : land(was, c);
      else if (k === 0) d = land(was + (i % 4 === 1 ? r.pick([-1, 1]) : 0), c); else { d = was + go[k]!; if (d < lo || d > hi) d = was - go[k]!; if (strong) d = land(d, c, was); else { let n = 0; while (!ok(d) && n++ < 3) d += Math.sign(go[k]!) || 1; if (Math.abs(d - was) > 1 && !tone(d, c)) d = was + Math.sign(d - was); if (!ok(d)) d = was; } }
      out.push({ s: i * bar + j, n: 1, deg: d, sharp: 0 }); was = d; k++;
    }
  }
  return out;
}

// ---- handing out the parts -----------------------------------------------------------------------------------------------------------
/** The same chord again, but with everybody moving as little as they can. */
function voice(c: Chord, key: number, at: number, was: number[]): number[] {
  const n = was.length || 3, goal = was.length ? was : [at - 4, at, at + 4], out: number[] = [];
  for (let i = 0; i < n; i++) { let best = 0, cost = 1e9; for (const t of c.tones) for (let o = -3; o < 4; o++) { const m = key + t + 12 * o, k = Math.abs(m - goal[i]!) + Math.abs(m - at) * 0.25 + (out.includes(m) ? 40 : 0) + (out.some((q) => (q - m) % 12 === 0) ? 5 : 0) + (out.some((q) => Math.abs(q - m) < 3) ? 6 : 0); if (k < cost) { cost = k; best = m; } } out.push(best); }
  return out.sort((a, b) => a - b);
}
/** Works out who plays what for a whole time through. The same name and number always come out the same. */
export function score(name: string, seed = 0): Score | null {
  const t = TUNES[name]; if (!t) return null;
  const r = new Rng((hashStr(name) + seed) >>> 0), bar = t.bar ?? 8, mode = MODES[t.mode], move = seed ? r.int(-3, 3) : 0, key = t.key + move, one = <T,>(l: T[]): T => (seed ? r.pick(l) : l[0]!);
  const lead = one(t.lead), arp = t.arp && one(t.arp), pat = t.pats && one(t.pats).trim().split(/\s+/), low = t.low && one(t.low).trim().split(/\s+/), kit = t.kit && one(t.kit), turn = seed > 0 && r.chance(0.5), form = !seed ? t.form.filter((q) => q[0] !== 'C') : t.form.map((q) => (turn ? q.replace(/^[BC]/, (k) => (k === 'B' ? 'C' : 'B')) : q));
  const own = invent(r.fork('own'), t, chords((t.B ?? t.A)[0], mode)), parts = new Map<string, Part>(), put = (role: string, inst: Inst | 'kit', n: Note, fight?: true) => { const k = role + (fight ? '!' : ''); let p = parts.get(k); if (!p) parts.set(k, (p = { role, inst, notes: [], ...(fight ? { fight } : {}) })); p.notes.push(n); };
  let at = 0, pad: number[] = [];
  const beat = (line: string, from: number, bars: number, role: string, vol: number, fight?: true) => { for (const row of line.split('|')) { const q = row.replace(/\s/g, ''), w = bar / (q.length > bar * 2 ? bar * 2 : q.length); for (let i = 0; i < Math.round(bars * bar / w); i++) { const c = q[i % q.length]!; if (c === '.') continue; const h = DRUM[c] ?? DRUM[c.toLowerCase()]; if (h) put(role, 'kit', { s: from + i * w, n: 1, m: 60, v: vol * (c === c.toUpperCase() ? 1 : 0.72), h }, fight); } } };
  for (const f of form) {
    const [verse, who] = f.split(' ') as [string, string], which = verse[0], v = which === 'B' && t.B ? t.B : which === 'C' ? (t.B ?? t.A) : t.A, all = chords(v[0], mode), bars = Number(verse.slice(1)) || all.length / 2, line = all.slice(0, bars * 2), tune = (which === 'C' ? own : sung(v[1], bar)).filter((n) => n.s < bars * bar), has = (q: string) => who.includes(q);
    const oct = 12 * (t.oct ?? 0), len = bars * bar, half = bar / 2;
    const swell = (s: number) => 0.8 + 0.2 * Math.sin((Math.PI * ((s % (bar * 4)) + 1)) / (bar * 4 + 1));
    const notes = tune.map((n) => ({ s: at + n.s, n: n.n, m: key + oct + semi(mode, n.deg) + n.sharp, v: swell(n.s) * (n.s % bar === 0 ? 1 : n.s % half === 0 ? 0.92 : 0.82) }));
    if (has('l')) for (const n of notes) put('lead', lead, n);
    // The second voice only joins in on the long notes, on whatever part of the chord sits comfortably under the tune.
    if (has('s') && t.second) for (const n of has('l') ? notes : notes.map((q) => ({ ...q, m: q.m + 3 }))) { if (n.n < 2) continue; const c = line[Math.min(line.length - 1, Math.floor((n.s - at) / half))]!; let best = 0; for (const q of c.tones) for (let o = -4; o < 4; o++) { const m = key + q + 12 * o; if (m <= n.m - 3 && m >= n.m - 14 && m > best) best = m; } if (best) put('second', t.second, { ...n, m: best, v: n.v * 0.9 }); }
    for (let i = 0; i < line.length; i++) {
      const c = line[i]!, whole = i % 2 === 0 && line[i + 1] === c, from = at + i * half;
      if (has('p') && t.pad && (whole || line[i - 1] !== c || i % 2 === 0)) { if (i % 2 && line[i - 1] === c) continue; pad = voice(c, key, 60, pad); for (const m of pad) put('pad', t.pad, { s: from, n: whole ? bar : half, m, v: 0.9 }); }
    }
    const ladder = (c: Chord, k: number) => { const base = key + c.bass - 12, up = c.tones.map((q) => key + q - 12 * Math.ceil((key + q - base - 12) / 12)).map((q) => (q < base ? q + 12 : q >= base + 12 ? q - 12 : q)).sort((a, b) => a - b); return up[(k - 1) % up.length]! + 12 * Math.floor((k - 1) / up.length); };
    const run = (role: string, inst: Inst, toks: string[], pitch: (k: number, c: Chord) => number, vol: number, fight?: true) => { let lastNote: Note | null = null; for (let s = 0; s < len; s++) { const c = line[Math.min(line.length - 1, Math.floor(s / half))]!, tok = toks[s % toks.length]!, w = 1 / tok.length; [...tok].forEach((q, j) => { if (q === '-') { if (lastNote) lastNote.n += w; return; } if (q === '.') { lastNote = null; return; } lastNote = { s: at + s + j * w, n: w, m: pitch(Number(q), c), v: vol * (s % bar === 0 ? 1 : s % half === 0 ? 0.92 : 0.8) }; put(role, inst, lastNote, fight); }); } };
    if (has('a') && arp && pat) { const top = arp === 'low' ? 45 : 60; run('arp', arp, pat, (k, c) => { let m = ladder(c, k); while (m < top - 8) m += 12; while (m > top + 26) m -= 12; return m; }, 1); }
    const under = (k: number, c: Chord) => { let m = key + c.bass; while (m > 50) m -= 12; while (m < 39) m += 12; const five = m + (c.tones.length > 2 ? c.tones[2]! - c.tones[0]! : 7); return k === 5 ? (five > 52 ? five - 12 : five) : k === 8 ? m + 12 : m; };
    if (has('b') && t.bass && low) run('bass', t.bass, low, under, 1);
    if (has('d') && kit) beat(kit, at, bars, 'drums', 1);
    // What turns up when there’s a fight on. It’s written all the way through, and only played when it’s wanted.
    if (t.fight) { beat(t.fight, at, bars, 'drums', 1, true); run('bass', 'low', bar === 6 ? ['1', '.', '1', '1', '.', '1'] : ['1', '.', '1', '1', '.', '1', '8', '1'], under, 1, true); if (!has('l')) for (const n of notes) put('lead', lead, n, true); }
    at += len;
  }
  for (const p of parts.values()) p.notes.sort((a, b) => a.s - b.s);
  return { bpm: seed ? Math.round(t.bpm * r.range(0.94, 1.07)) : t.bpm, bar, steps: at, swing: t.swing ?? 0, key, mode: t.mode, wind: t.wind ?? 0, wet: t.wet ?? 0.35, gain: t.gain ?? 1, parts: [...parts.values()] };
}
