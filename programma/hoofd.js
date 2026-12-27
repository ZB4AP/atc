'use strict';
/* ATC Tower Simulator als programma: een eigen venster rond het spel op de website. Een nieuwe versie van het spel staat er dus vanzelf in. */
const { app, BrowserWindow, Menu, dialog, session, screen, shell, systemPreferences } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');

const SPEL = (!app.isPackaged && process.env.ATC_ADRES) || 'https://atc.skln.nl/', HERKOMST = new URL(SPEL).origin;
const eigen = u => { try { return new URL(u).origin === HERKOMST; } catch { return false; } };
/* Andere adressen gaan naar de gewone browser, en alleen als het een webpagina is */
const buiten = u => { if (/^https:\/\//i.test(u)) shell.openExternal(u); };
const VEILIG = { nodeIntegration: false, contextIsolation: true, sandbox: true, backgroundThrottling: false, spellcheck: false };
const MAG = ['fullscreen', 'clipboard-sanitized-write', 'media', 'window-management'];
let venster = null;

function open() {
  const { workArea: w } = screen.getPrimaryDisplay();
  venster = new BrowserWindow({ x: w.x, y: w.y, width: w.width, height: w.height, minWidth: 900, minHeight: 600, show: false, title: 'ATC Tower Simulator', backgroundColor: '#0a1a2b', autoHideMenuBar: true, webPreferences: VEILIG });
  venster.maximize(); venster.on('closed', () => { venster = null; app.quit(); }); // ook als er nog losse schermen open staan
  venster.webContents.on('did-fail-load', (e, code, tekst, adres, hoofd) => { if (hoofd && code !== -3) venster?.loadFile(path.join(__dirname, 'geen-verbinding.html'), { query: { adres: SPEL } }); });
  venster.loadURL(SPEL);
}

app.on('web-contents-created', (e, inhoud) => {
  inhoud.setWindowOpenHandler(({ url, frameName }) => {
    // De losse schermen van het spel; plek en maat geeft het spel zelf mee
    if (/^atc-[a-z]+$/.test(frameName) && eigen(url) && new URL(url).pathname === '/venster.html') return { action: 'allow', overrideBrowserWindowOptions: { autoHideMenuBar: true, backgroundColor: '#0a1a2b', webPreferences: VEILIG } };
    if (eigen(url)) { venster?.loadURL(url); return { action: 'deny' }; }
    buiten(url); return { action: 'deny' };
  });
  inhoud.on('will-navigate', (ev, url) => { if (eigen(url)) return; ev.preventDefault(); buiten(url); });
  inhoud.on('will-attach-webview', ev => ev.preventDefault());
});

/* Een nieuwe versie van het programma zelf. Vanzelf vraagt het dit nooit tijdens een dienst; via het menu kan het altijd. */
Object.assign(autoUpdater, { autoDownload: false, autoInstallOnAppQuit: false, logger: null }); autoUpdater.on('error', () => { /* zoekUpdate meldt het */ });
let bezig = false, later = '', gekeken = 0;
const inDienst = () => venster ? venster.webContents.executeJavaScript("!!document.querySelector('#werk:not([hidden])')").catch(() => false) : false;
const vraag = o => venster ? dialog.showMessageBox(venster, { title: 'ATC Tower Simulator', noLink: true, ...o }) : dialog.showMessageBox({ title: 'ATC Tower Simulator', noLink: true, ...o });
async function zoekUpdate(zelf) {
  if (!app.isPackaged || bezig) return; bezig = true; let laden = false;
  try {
    const dienst = await inDienst(); if (dienst && !zelf) return; gekeken = Date.now();
    const r = await autoUpdater.checkForUpdates(), v = r?.updateInfo.version;
    if (!r?.isUpdateAvailable) { if (zelf) await vraag({ type: 'info', message: 'You have the latest version', detail: `Version ${app.getVersion()}`, buttons: ['OK'] }); return; }
    if (!zelf && v === later) return;
    const k = await vraag({ type: 'info', message: `There is a new version of ATC Tower Simulator (${v})`, detail: `The program downloads the update and then restarts.${dienst ? ' Your shift is saved.' : ''}`, buttons: ['Install now', 'Later'], defaultId: 0, cancelId: 1 });
    if (k.response) { later = v; return; }
    laden = true; venster?.setProgressBar(0); await autoUpdater.downloadUpdate(); autoUpdater.quitAndInstall(true, true);
  } catch (e) {
    if (laden || zelf) await vraag({ type: 'warning', message: laden ? 'The update failed' : 'Could not check for updates', detail: 'Check your internet connection and try again later from the View menu.', buttons: ['OK'] });
  } finally { bezig = false; venster?.setProgressBar(-1); }
}
autoUpdater.on('download-progress', p => venster?.setProgressBar(p.percent / 100));

/* Eigen menu: geen sneltoetsen die F1 tot en met F4 uit het spel weghalen */
function menu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...mac ? [{ role: 'appMenu' }] : [],
    { label: 'Edit', submenu: [{ role: 'undo', label: 'Undo' }, { role: 'redo', label: 'Redo' }, { type: 'separator' }, { role: 'cut', label: 'Cut' }, { role: 'copy', label: 'Copy' }, { role: 'paste', label: 'Paste' }, { role: 'selectAll', label: 'Select all' }] },
    { label: 'View', submenu: [{ label: 'Reload', accelerator: 'CmdOrCtrl+R', click: () => { const v = BrowserWindow.getFocusedWindow() || venster; if (v?.webContents.getURL().startsWith('file:')) v.loadURL(SPEL); else v?.reload(); } }, { role: 'togglefullscreen', label: 'Full screen', accelerator: mac ? 'Ctrl+Cmd+F' : 'F11' }, { role: 'minimize', label: 'Minimize' }, { type: 'separator' }, { label: 'Check for updates…', click: () => zoekUpdate(true) }, ...mac ? [] : [{ type: 'separator' }, { role: 'quit', label: 'Quit' }]] }
  ]));
}

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (!venster) return; if (venster.isMinimized()) venster.restore(); venster.focus(); });
  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((inhoud, recht, klaar) => klaar(MAG.includes(recht) && eigen(inhoud.getURL())));
    session.defaultSession.setPermissionCheckHandler((inhoud, recht, herkomst) => MAG.includes(recht) && eigen(herkomst));
    if (process.platform === 'darwin') systemPreferences.askForMediaAccess('microphone').catch(() => {});
    menu(); open();
    setTimeout(() => zoekUpdate(), 15e3); setInterval(() => { if (Date.now() - gekeken > 4 * 3600e3) zoekUpdate(); }, 5 * 60e3);
  });
  app.on('window-all-closed', () => app.quit());
}
