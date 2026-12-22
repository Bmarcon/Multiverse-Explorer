// Runs the desktop shell for real (the Linux build of the same Electron version), plays, quits, and comes back to the save.
//   xvfb-run -a node tests/e2e/desktop.mjs
import { createRequire } from 'node:module';
import { chmodSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fetchElectron, putApp, unpack } from '../../tools/windows.mjs';
import { begin, talk } from './lib.mjs';
const { _electron } = createRequire(import.meta.url)('playwright'), work = mkdtempSync(join(tmpdir(), 'mvx-')), dir = join(work, 'el'), saves = join(work, 'saves'), need = (ok, why) => { if (!ok) throw new Error(why); };
unpack(await fetchElectron('electron-v45.8.2-linux-x64.zip'), dir); putApp(join(dir, 'resources')); renameSync(join(dir, 'electron'), join(dir, 'game')); chmodSync(join(dir, 'game'), 0o755);
const start = async () => { const app = await _electron.launch({ executablePath: join(dir, 'game'), args: ['--no-sandbox', '--disable-gpu'], env: { ...process.env, MVX_SAVES: saves } }), page = await app.firstWindow(), errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); await page.waitForFunction(() => window.MVX && document.querySelector('.title [data-f]'), null, { timeout: 20000 }); return { app, page, errors }; };
let a = await start();
need((await a.page.evaluate(() => location.origin)) === 'game://app', 'wrong origin');
need(await a.page.evaluate(() => { try { return MVX.spriteUrl('icons_36').startsWith('data:image/png'); } catch { return false; } }), 'pictures cannot be read back');
need(await a.page.evaluate(() => fetch('https://example.com').then(() => false, () => true)), 'the app can reach the internet');
need(await a.page.evaluate(() => typeof require === 'undefined' && typeof process === 'undefined'), 'the page can see Node');
await begin(a.page); await a.page.evaluate(() => { MVX.G.set.textSpeed = 80; }); await talk(a.page);
await a.page.evaluate(() => { MVX.G.save.credits = 4321; MVX.G.persist(); });
const files = readdirSync(saves); need(files.length && files.every((f) => f.endsWith('.json')), 'no save on disk: ' + files);
await a.app.close(); a = await start();
await a.page.getByRole('button', { name: 'Continue' }).first().click(); await a.page.waitForFunction(() => MVX.G.save?.credits === 4321, null, { timeout: 8000 });
await a.page.waitForTimeout(400); if (process.env.SHOTS) await a.page.screenshot({ path: process.env.SHOTS + '/desktop.png' });
const full = await a.app.evaluate(async ({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible()); need(full, 'no window');
need(!a.errors.length, a.errors.join('\n')); await a.app.close(); void existsSync; void readFileSync;
console.log('PASS desktop: played, saved to ' + files.join(', ') + ', quit, and came back');
