// The packaging script, run for real in a folder of its own with a pretend Gradle. An old file lying about must never pass for a new one.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = 'android/app/build/outputs/apk/release', repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const meta = (version: string, file = 'app-release.apk') => JSON.stringify({ version: 3, elements: [{ type: 'SINGLE', versionCode: 9, versionName: version, outputFile: file }] });
/** `gradle` is the body of a script that stands in for it, run in the android folder; without one there is none on the path. */
function pack(gradle?: string, stale = true) {
  const root = mkdtempSync(join(tmpdir(), 'mvx-apk-')), put = (f: string, t: string) => { mkdirSync(dirname(join(root, f)), { recursive: true }); writeFileSync(join(root, f), t); };
  put('package.json', '{"version":"9.9.9","type":"module"}'); put('dist/index.html', 'x'); put('sdk/here', ''); mkdirSync(join(root, 'tools')); mkdirSync(join(root, 'android')); mkdirSync(join(root, 'bin')); cpSync(join(repo, 'tools/android.mjs'), join(root, 'tools/android.mjs'));
  if (stale) { put(`${OUT}/app-release.apk`, 'yesterday'); put(`${OUT}/output-metadata.json`, meta('9.9.9')); }
  if (gradle !== undefined) { put('bin/gradle', `#!/bin/sh\nO=app/build/outputs/apk/release; mkdir -p $O\n${gradle}\n`); chmodSync(join(root, 'bin/gradle'), 0o755); }
  const r = spawnSync(process.execPath, [join(root, 'tools/android.mjs')], { encoding: 'utf8', env: { PATH: [join(root, 'bin'), ...(gradle === undefined ? [] : ['/usr/bin', '/bin'])].join(delimiter), ANDROID_HOME: join(root, 'sdk'), HOME: root } }), apk = join(root, 'release/MultiverseExplorer-9.9.9.apk');
  return { status: r.status, said: r.stdout + r.stderr, apk: existsSync(apk) ? readFileSync(apk, 'utf8') : null };
}
const good = (v = '9.9.9') => `printf today > $O/app-release.apk; printf '%s' '${meta(v)}' > $O/output-metadata.json`;
const skip = process.platform === 'win32' && 'needs a shell script';
test('a build that worked is copied out', { skip }, () => { const r = pack(good()); assert.equal(r.status, 0, r.said); assert.equal(r.apk, 'today'); assert.match(r.said, /built/); });
for (const [name, gradle] of [['there is no Gradle', undefined], ['Gradle fails', `${good()}; exit 3`], ['Gradle is killed', `${good()}; kill -9 $$`], ['Gradle says it worked and made nothing', 'exit 0'], ['it built some other version', good('9.9.8')], ['it does not say what it built', 'printf today > $O/app-release.apk; rm -f $O/output-metadata.json']] as const)
  test(`nothing is handed out when ${name}`, { skip }, () => { const r = pack(gradle); assert.notEqual(r.status, 0, 'said it had worked: ' + r.said); assert.equal(r.apk, null); assert.doesNotMatch(r.said, /built .*apk/); assert.ok(r.said.trim(), 'failed without a word'); });
test('every place the version is written says the same', () => { const v = JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8')).version; assert.match(readFileSync(join(repo, 'android/app/build.gradle'), 'utf8'), new RegExp(`versionName '${v.replaceAll('.', '\\.')}'`)); });
