// Everything that needs a browser, a few at a time. Usage: node tests/e2e/run.mjs [quick] [only=story] [jobs=1]
// `jobs` is how many browsers are open at once, counting the ones a script opens for itself. One is slow and sure. Nothing is ever run a second time to make it pass.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2), quick = args.includes('quick'), only = args.find((a) => a.startsWith('only='))?.slice(5), MINUTES = Number(process.env.MVX_DEADLINE ?? 10);
const asked = args.find((a) => a.startsWith('jobs='))?.slice(5) ?? process.env.MVX_JOBS, JOBS = Math.max(1, Math.floor(Number(asked)) || Math.min(3, availableParallelism() - 1));
const jobs = [['depth.mjs', 'only=yard'], ['depth.mjs', 'only=desk'], ['depth.mjs', 'only=tools'], ['depth.mjs', 'only=seals'], ['depth.mjs', 'only=deep'], ['depth.mjs', 'only=games'], ['lights.mjs', 'map'], ['lights.mjs', 'life'], ['lights.mjs', 'square'], ['lights.mjs', 'hunts'], ['lights.mjs', 'secret'], ['lights.mjs', 'radio'], ['lights.mjs', 'pad'], ['saves.mjs'], ['recovery.mjs'], ['fixes.mjs'], ['real.mjs'], ['touch.mjs', 'phone'], ['touch.mjs', 'fold'], ['touch.mjs', 'tall'], ['touch.mjs', 'upright'], ['touch.mjs', 'small'], ['fit.mjs'], ['devices.mjs', 'phone', 'upright', 'fold'], ['devices.mjs', 'tablet', 'pad', 'speed'], ['world.mjs', 'panels', 'events'], ['world.mjs', 'sights1'], ['world.mjs', 'sights2'], ['world.mjs', 'deep'], ['world.mjs', 'relight'], ['world.mjs', 'company'], ['world.mjs', 'door'], ['echoes.mjs', 'hollow'], ['echoes.mjs', 'town', 'fear'], ['home.mjs'], ['aid.mjs', 'keys', 'pad', 'touch', 'crumb'], ['company.mjs', 'keys', 'pad', 'home', 'touch'], ['track.mjs', 'keys', 'pad'], ['track.mjs', 'touch', 'weather'], ['beyond.mjs', 'keys', 'hands', 'remap', 'pad', 'touch', 'menus'], ['beyond.mjs', 'letters', 'home'], ['wedge.mjs', 'keys', 'pad'], ['wedge.mjs', 'glass', 'pace'], ['wedge.mjs', 'sorts'], ['routes.mjs', 'keys', 'pad'], ['routes.mjs', 'glass'], ['strange.mjs', 'still', 'pad'], ['strange.mjs', 'backwards'], ['strange.mjs', 'glass'], ['strange.mjs', 'flooded'], ['strange.mjs', 'settles', 'round'], ['strange.mjs', 'endless'], ['pocket.mjs', 'keep', 'pad'], ['pocket.mjs', 'settle'], ['pocket.mjs', 'glass'], ['ideas.mjs', 'tell', 'pad'], ['ideas.mjs', 'towns'], ['ideas.mjs', 'match', 'rumour'], ['ideas.mjs', 'glass'], ['beyond.mjs', 'rare', 'legends'], ...(quick ? [] : [['story.mjs', 'answered'], ['story.mjs', 'walk'], ['story.mjs', 'stay'], ['story.mjs', 'alone']])].filter((j) => !only || j.join(' ').includes(only));
if (!jobs.length) { console.log(`No job matches ${only}`); process.exit(1); }
let bad = 0, ran = 0;
/** A job passes only if it ended by itself with nothing to report. A crash, a kill or a hang is a failure, and its output is kept. */
export const run = (j) => new Promise((ok) => {
  let out = '', late = false, over = false; const t0 = Date.now(), p = spawn(process.execPath, [join(here, j[0]), ...j.slice(1)], { env: { ...process.env, MVX_JOBS: '1' } }), clock = setTimeout(() => { late = true; p.kill('SIGKILL'); }, MINUTES * 60000);
  const end = (why) => { if (over) return; over = true; clearTimeout(clock); ran++; if (why) bad++; console.log(why ? `FAIL ${j.join(' ')} · ${why}\n${out}` : `ok   ${j.join(' ')} · ${Math.round((Date.now() - t0) / 1000)} s`); ok(); };
  p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d));
  p.on('error', (e) => end(`could not start: ${e.message}`)); p.on('close', (c, s) => end(late ? `still running after ${MINUTES} minutes` : s ? `stopped by ${s}` : c !== 0 ? `exit code ${c}` : ''));
});
const total = jobs.length, worker = async () => { for (let j; (j = jobs.shift()); ) await run(j); };
console.log(`${total} jobs, ${JOBS} browser${JOBS > 1 ? 's' : ''} at a time`);
await Promise.all(Array.from({ length: JOBS }, worker));
console.log(`${total - bad}/${total} passed`);
process.exit(bad || ran !== total ? 1 : 0);
