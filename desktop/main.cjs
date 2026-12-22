// The Windows window around the game. Offline: every file is answered from the app folder, and nothing else is reachable.
const { app, BrowserWindow, protocol, ipcMain, session, Menu } = require('electron');
const fs = require('node:fs'), path = require('node:path');
const www = path.join(__dirname, 'www'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
protocol.registerSchemesAsPrivileged([{ scheme: 'game', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
// A portable copy keeps its saves beside it if there is a folder called "saves" there; otherwise they live in the user's profile.
const beside = path.join(path.dirname(process.execPath), 'saves');
const saves = process.env.MVX_SAVES ?? (app.isPackaged && fs.existsSync(beside) ? beside : path.join(app.getPath('userData'), 'saves'));
const file = (k) => path.join(saves, String(k).replace(/[^A-Za-z0-9_-]/g, '_') + '.json');
let win = null;

if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

const mine = (e) => e.senderFrame?.url.startsWith('game://app/');
const answer = (name, f) => ipcMain.on(name, (e, ...a) => { try { e.returnValue = mine(e) ? f(...a) : null; } catch { e.returnValue = null; } });
answer('read', (k) => (fs.existsSync(file(k)) ? fs.readFileSync(file(k), 'utf8') : null));
answer('has', (k) => fs.existsSync(file(k)));
answer('write', (k, v) => { fs.mkdirSync(saves, { recursive: true }); const f = file(k), t = f + '.tmp'; const h = fs.openSync(t, 'w'); try { fs.writeSync(h, String(v)); fs.fsyncSync(h); } finally { fs.closeSync(h); } fs.renameSync(t, f); return true; });
answer('remove', (k) => { fs.rmSync(file(k), { force: true }); return !fs.existsSync(file(k)); });
ipcMain.on('quit', (e) => { if (mine(e)) app.quit(); });
ipcMain.on('fullscreen', (e, on) => { if (mine(e) && win) win.setFullScreen(typeof on === 'boolean' ? on : !win.isFullScreen()); });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('game', async (q) => {
    const u = new URL(q.url), p = path.normalize(path.join(www, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
    if (u.host !== 'app' || !p.startsWith(www + path.sep)) return new Response('', { status: 404 });
    try { return new Response(await fs.promises.readFile(p), { headers: { 'content-type': TYPE[path.extname(p)] ?? 'application/octet-stream', 'content-security-policy': "default-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'" } }); } catch { return new Response('', { status: 404 }); }
  });
  session.defaultSession.setPermissionRequestHandler((_w, _p, ok) => ok(false));
  session.defaultSession.webRequest.onBeforeRequest((d, ok) => ok({ cancel: !/^(game|data|blob|devtools):/.test(d.url) }));
  win = new BrowserWindow({ width: 1280, height: 720, minWidth: 640, minHeight: 360, useContentSize: true, backgroundColor: '#07060b', show: false, title: 'Multiverse Explorer', icon: path.join(__dirname, 'icon.png'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: true, spellcheck: false } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('game://app/')) e.preventDefault(); });
  win.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && (i.key === 'F11' || (i.alt && i.key === 'Enter'))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.on('render-process-gone', () => win?.reload());
  win.once('ready-to-show', () => { win.show(); });
  win.on('closed', () => { win = null; });
  void win.loadURL('game://app/index.html');
});
app.on('window-all-closed', () => app.quit());
