// Packs dist/ into a Windows folder with an .exe in it, and zips that. Works from Linux, macOS or Windows.
//   npm run windows        ->  release/MultiverseExplorer-<version>-windows.zip
import { cpSync, createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const ELECTRON = '45.8.2', root = join(dirname(fileURLToPath(import.meta.url)), '..'), v = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const cache = process.env.ELECTRON_CACHE ?? join(homedir(), '.cache/multiverse-electron'), base = `https://github.com/electron/electron/releases/download/v${ELECTRON}/`;
const has = (c) => !spawnSync(c, ['--version'], { stdio: 'ignore' }).error, run = (c, a, cwd) => { const r = spawnSync(c, a, { cwd, stdio: ['ignore', 'ignore', 'inherit'] }); if (r.error || r.status !== 0) throw r.error ?? new Error(`${c} failed`); };

/** Downloads a release file once, and checks it against the list of checksums Electron publishes beside it. */
export async function fetchElectron(name) {
  mkdirSync(cache, { recursive: true });
  const f = join(cache, `v${ELECTRON}-${name}`), sums = await (await fetch(base + 'SHASUMS256.txt')).text(), want = sums.split('\n').map((l) => l.trim().split(/\s+\*?/)).find((l) => l[1] === name)?.[0];
  if (!want) throw new Error('no checksum for ' + name);
  const sum = async (p) => { const h = createHash('sha256'); await pipeline(createReadStream(p), h); return h.digest('hex'); };
  if (!existsSync(f) || (await sum(f)) !== want) {
    const r = await fetch(base + name); if (!r.ok) throw new Error(`${name}: ${r.status}`);
    await pipeline(Readable.fromWeb(r.body), createWriteStream(f + '.part'));
    if ((await sum(f + '.part')) !== want) { rmSync(f + '.part'); throw new Error(name + ' does not match its checksum'); }
    renameSync(f + '.part', f);
  }
  return f;
}
export function unpack(zip, to) { rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true }); if (has('unzip')) run('unzip', ['-q', zip, '-d', to]); else run('tar', ['-xf', zip, '-C', to]); }
/** The game itself, laid out the way Electron looks for it. */
export function putApp(resources) {
  rmSync(join(resources, 'default_app.asar'), { force: true });
  const app = join(resources, 'app'); rmSync(app, { recursive: true, force: true }); mkdirSync(app, { recursive: true });
  for (const f of ['main.cjs', 'preload.cjs', 'files.cjs', 'icon.png']) cpSync(join(root, 'desktop', f), join(app, f));
  writeFileSync(join(app, 'package.json'), JSON.stringify({ ...JSON.parse(readFileSync(join(root, 'desktop/package.json'), 'utf8')), version: v }));
  cpSync(join(root, 'dist'), join(app, 'www'), { recursive: true });
}
async function brand(exe) {
  const { NtExecutable, NtExecutableResource, Data, Resource } = await import('resedit');
  const pe = NtExecutable.from(readFileSync(exe), { ignoreCert: true }), res = NtExecutableResource.from(pe), ico = Data.IconFile.from(readFileSync(join(root, 'desktop/icon.ico')));
  const group = Resource.IconGroupEntry.fromEntries(res.entries)[0];
  Resource.IconGroupEntry.replaceIconsForResource(res.entries, group.id, group.lang, ico.icons.map((i) => i.data));
  const vi = Resource.VersionInfo.fromEntries(res.entries)[0], [a, b, c] = v.split('.').map(Number);
  vi.setFileVersion(a, b, c, 0); vi.setProductVersion(a, b, c, 0);
  vi.setStringValues(vi.getAllLanguagesForStringValues()[0] ?? { lang: 1033, codepage: 1200 }, { ProductName: 'Multiverse Explorer', FileDescription: 'Multiverse Explorer', CompanyName: '', InternalName: 'MultiverseExplorer', OriginalFilename: 'Multiverse Explorer.exe', LegalCopyright: '' });
  vi.outputToResourceEntries(res.entries); res.outputResource(pe); writeFileSync(exe, Buffer.from(pe.generate()));
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!existsSync(join(root, 'dist/index.html'))) { console.error('Run "npm run build" first.'); process.exit(1); }
  const dir = join(root, 'release/Multiverse Explorer');
  unpack(await fetchElectron(`electron-v${ELECTRON}-win32-x64.zip`), dir);
  putApp(join(dir, 'resources'));
  renameSync(join(dir, 'electron.exe'), join(dir, 'Multiverse Explorer.exe')); await brand(join(dir, 'Multiverse Explorer.exe'));
  // Only the language the game speaks.
  for (const f of (await import('node:fs')).readdirSync(join(dir, 'locales'))) if (f !== 'en-US.pak') rmSync(join(dir, 'locales', f));
  writeFileSync(join(dir, 'READ ME.txt'), 'Multiverse Explorer\r\n\r\nDouble-click "Multiverse Explorer.exe" to play. Nothing to install, and no internet needed.\r\nWindows may warn you the first time, because the game is not signed: choose "More info", then "Run anyway".\r\n\r\nYour saves are kept in your Windows profile. To keep them in this folder instead\r\n(on a USB stick, say), make an empty folder here called "saves".\r\n\r\nF11 switches full screen on and off.\r\n');
  const out = join(root, `release/MultiverseExplorer-${v}-windows.zip`); rmSync(out, { force: true });
  if (has('zip')) run('zip', ['-q', '-r', '-9', out, 'Multiverse Explorer'], join(root, 'release')); else run('tar', ['-a', '-c', '-f', out, 'Multiverse Explorer'], join(root, 'release'));
  console.log('built ' + out);
}
