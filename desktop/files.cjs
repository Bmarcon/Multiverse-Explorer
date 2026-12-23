// The save files of the desktop copy. Anything that goes wrong is thrown, and main.cjs answers "no". A test can hand in a worse disk.
const path = require('node:path');
module.exports = (dir, fs = require('node:fs')) => {
  const file = (k) => path.join(dir, String(k).replace(/[^A-Za-z0-9_-]/g, '_') + '.json');
  /** Only "there is no such file" means there is none. One that may not be looked at is there. */
  const has = (k) => { try { fs.statSync(file(k)); return true; } catch (e) { return !(e && (e.code === 'ENOENT' || e.code === 'ENOTDIR')); } };
  return {
    has,
    read: (k) => (has(k) ? fs.readFileSync(file(k), 'utf8') : null),
    /** Writes beside the old file, makes sure every byte is down, and only then swaps. A disk may take less than it was given. */
    write(k, v) {
      fs.mkdirSync(dir, { recursive: true });
      const f = file(k), t = f + '.tmp', b = Buffer.from(String(v), 'utf8');
      try {
        const h = fs.openSync(t, 'w');
        try { for (let at = 0; at < b.length;) { const n = fs.writeSync(h, b, at, b.length - at); if (!(n > 0)) throw new Error('the disk took nothing'); at += n; } fs.fsyncSync(h); if (fs.fstatSync(h).size !== b.length) throw new Error('the file is short'); } finally { fs.closeSync(h); }
        fs.renameSync(t, f);
      } catch (e) { try { fs.rmSync(t, { force: true }); } catch { /* it will be written over next time */ } throw e; }
      return true;
    },
    /** Another name for the same bytes, whether or not they can be read. Never onto a file that is there. */
    move(a, b) { if (!has(a) || has(b)) return false; fs.renameSync(file(a), file(b)); return true; },
    remove: (k) => { fs.rmSync(file(k), { force: true }); return !has(k); },
  };
};
