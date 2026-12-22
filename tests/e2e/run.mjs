// Everything that needs a browser, a few at a time. Usage: node tests/e2e/run.mjs [quick]
import { spawn } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), quick = process.argv[2] === 'quick';
const jobs = [['real.mjs'], ['touch.mjs', 'phone'], ['touch.mjs', 'fold'], ['touch.mjs', 'tall'], ['touch.mjs', 'upright'], ['touch.mjs', 'small'], ['devices.mjs', 'phone', 'upright', 'fold'], ['devices.mjs', 'tablet', 'pad', 'speed'], ['world.mjs', 'panels', 'events'], ['world.mjs', 'sights1'], ['world.mjs', 'sights2'], ['world.mjs', 'deep'], ['world.mjs', 'relight'], ['world.mjs', 'company'], ['world.mjs', 'door'], ...(quick ? [] : [['story.mjs', 'answered'], ['story.mjs', 'walk'], ['story.mjs', 'stay']])];
let bad = 0;
const worker = async () => { for (let j; (j = jobs.shift()); ) await new Promise((ok) => { let out = ''; const p = spawn(process.execPath, [join(here, j[0]), ...j.slice(1)]); p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (out += d)); p.on('close', (c) => { if (c) bad++; console.log(c ? `FAIL ${j.join(' ')}\n${out}` : `ok   ${j.join(' ')}`); ok(); }); }); };
await Promise.all([worker(), worker(), worker()]);
process.exit(bad ? 1 : 0);
