// Packs dist/ into an Android app. Needs a JDK (17 or newer), Gradle, and the Android SDK with platform 35.
//   npm run android        ->  release/MultiverseExplorer-<version>.apk
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), app = join(root, 'android'), v = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version;
const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT ?? '/opt/android-sdk';
if (!existsSync(join(root, 'dist/index.html'))) { console.error('Run "npm run build" first.'); process.exit(1); }
if (!existsSync(sdk)) { console.error('Set ANDROID_HOME to your Android SDK.'); process.exit(1); }
const www = join(app, 'app/src/main/assets/www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www, { recursive: true }); cpSync(join(root, 'dist'), www, { recursive: true });
const from = join(app, 'app/build/outputs/apk/release'), apk = join(from, 'app-release.apk'), out = join(root, `release/MultiverseExplorer-${v}.apk`);
const stop = (why, code = 1) => { console.error(`No package was made: ${why}`); process.exit(code); };
// Whatever the last build left goes first, so that what is there afterwards can only have come from this one.
for (const f of [apk, join(from, 'output-metadata.json'), out]) rmSync(f, { force: true });
const r = spawnSync('gradle', ['--no-daemon', '-q', 'assembleRelease', ...process.argv.slice(2)], { cwd: app, stdio: 'inherit', env: { ...process.env, ANDROID_HOME: sdk } });
if (r.error) stop(r.error.code === 'ENOENT' ? 'Gradle is not on the path.' : `Gradle could not be run (${r.error.code ?? r.error.message}).`);
if (r.signal) stop(`Gradle was stopped by ${r.signal}.`);
if (r.status !== 0) stop(`Gradle ended with ${r.status}.`, r.status || 1);
if (!existsSync(apk)) stop('Gradle said it had finished, but there is no app-release.apk.');
// Gradle writes down what it built. It has to be this version of the game.
let made; try { made = JSON.parse(readFileSync(join(from, 'output-metadata.json'), 'utf8')).elements.find((e) => e.outputFile === 'app-release.apk')?.versionName; } catch { /* said below */ }
if (made !== v) stop(`the package says it is version ${made ?? 'unknown'}, and package.json says ${v}. Set versionName in android/app/build.gradle.`);
mkdirSync(join(root, 'release'), { recursive: true });
cpSync(apk, out);
console.log('built ' + out);
