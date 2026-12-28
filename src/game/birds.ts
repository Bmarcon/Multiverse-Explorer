// Birds with their wings out. Everything else that flies here was drawn sitting down.
const INK: Record<string, string> = { o: '#1c2338', b: '#35588f', l: '#5c8fc8', w: '#f4ead6', r: '#c9603c', y: '#e2a43e' };
/** Wings up, wings out, wings down. */
const POSES = [[
  '........oo..............', '.......oblo.....oo......', '.......oblo....obo......', '........oblo..oblo......', '........oblloobblo......', '.........obblobblo......',
  '.oo......obbbbbbo.......', 'obboo....obbbbbbboooo...', '.oobbooooobbbbbbbbblbo..', '...oobbbbbbbbbbbbbbrooyy', '..obbooobwwwwwwwwwrro...', '.oboo...oowwwwwwwwoo....', '.oo.......oooooooo......',
], [
  '........................', '........................', '........................', '........................', '.....ooooo..............', '....oblllboooooo........',
  '.oo..oobbllbbbbboo......', 'obboo..oobbbbbbbboooo...', '.oobbooooobbbbbbbbblbo..', '...oobbbbbbbbbbbbbbrooyy', '..obbooobwwwwwwwwwrro...', '.oboo...oowwwwwwwwoo....', '.oo.......oooooooo......',
], [
  '........................', '........................', '........................', '........................', '........................', '...........ooooo........',
  '.oo.......obbbbboo......', 'obboo...oobbbbbbboooo...', '.oobboooobbbbbbbbbblbo..', '...oobbbbbllbbbbbbbrooyy', '..obbooobllbwwwwwwrro...', '.oboo..obllbowwwwwoo....', '.oo....oblbo.oooo.......', '......oblbo.............', '......oboo..............', '......oo................',
]];
const art: HTMLCanvasElement[] = [];
export const BEATS = 4;
/** One of them, a beat of the wings at a time. */
export function bird(k: number): HTMLCanvasElement {
  const i = [0, 1, 2, 1][((Math.floor(k) % BEATS) + BEATS) % BEATS]!; if (art[i]) return art[i]!;
  const c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = 24; c.height = 16; POSES[i]!.forEach((row, j) => { for (let n = 0; n < row.length; n++) { const q = INK[row[n]!]; if (q) { x.fillStyle = q; x.fillRect(n, j, 1, 1); } } }); return (art[i] = c);
}
