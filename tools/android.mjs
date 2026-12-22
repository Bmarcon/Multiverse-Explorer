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
const r = spawnSync('gradle', ['--no-daemon', '-q', 'assembleRelease', ...process.argv.slice(2)], { cwd: app, stdio: 'inherit', env: { ...process.env, ANDROID_HOME: sdk } });
if (r.status) process.exit(r.status ?? 1);
mkdirSync(join(root, 'release'), { recursive: true });
const out = join(root, `release/MultiverseExplorer-${v}.apk`);
cpSync(join(app, 'app/build/outputs/apk/release/app-release.apk'), out);
console.log('built ' + out);
