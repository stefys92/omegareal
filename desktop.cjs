const {app, BrowserWindow, net, protocol} = require('electron');
const path = require('node:path');
const {pathToFileURL} = require('node:url');

protocol.registerSchemesAsPrivileged([{
  scheme: 'omegareal',
  privileges: {standard: true, secure: true, supportFetchAPI: true, stream: true},
}]);

app.whenReady().then(() => {
  protocol.handle('omegareal', (request) => {
    const url = new URL(request.url);
    const file = path.resolve(__dirname, url.pathname === '/' ? 'index.html' : '.' + decodeURIComponent(url.pathname));
    const relative = path.relative(__dirname, file);
    if (url.hostname !== 'game' || relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
      return new Response(null, {status: 404});
    }
    return net.fetch(pathToFileURL(file).href, {headers: request.headers});
  });
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {contextIsolation: true, nodeIntegration: false},
  });
  window.setMenuBarVisibility(false);
  window.loadURL('omegareal://game/index.html?mode=pc&v=309');
});
app.on('window-all-closed', () => app.quit());
