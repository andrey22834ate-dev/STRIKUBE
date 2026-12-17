const { app, BrowserWindow, shell } = require('electron');
const http = require('http');
const fs = require('fs');
const path = require('path');

const GAME_HTML = path.join(__dirname, 'index.html');
const PREFERRED_PORT = 41763;

// Keep the temporary all-skins test EXE inventory separate from normal STRIKUBE saves.
app.setPath('userData', path.join(app.getPath('appData'), 'STRIKUBE-Test-All-Skins'));
let localServer = null;
let localPort = null;

function startLocalGameServer() {
  return new Promise((resolve, reject) => {
    localServer = http.createServer((request, response) => {
      let pathname = '/';
      try {
        pathname = new URL(request.url || '/', 'http://127.0.0.1').pathname;
      } catch (_) {
        response.writeHead(400);
        response.end('Bad request');
        return;
      }

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        response.writeHead(405, { Allow: 'GET, HEAD' });
        response.end();
        return;
      }

      if (pathname === '/favicon.ico') {
        response.writeHead(204);
        response.end();
        return;
      }

      if (pathname !== '/' && pathname !== '/index.html') {
        response.writeHead(404);
        response.end('Not found');
        return;
      }

      fs.readFile(GAME_HTML, (error, html) => {
        if (error) {
          response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
          response.end('STRIKUBE game file could not be loaded.');
          return;
        }

        response.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff'
        });
        if (request.method === 'HEAD') response.end();
        else response.end(html);
      });
    });

    localServer.on('error', error => {
      console.error('STRIKUBE local server error:', error);
    });

    const tryListen = (port, allowFallback) => {
      const onError = error => {
        localServer.removeListener('listening', onListening);
        localServer.removeListener('error', onError);
        if (allowFallback && error.code === 'EADDRINUSE') {
          tryListen(0, false);
        } else {
          reject(error);
        }
      };

      const onListening = () => {
        localServer.removeListener('error', onError);
        localPort = localServer.address().port;
        resolve(localPort);
      };

      localServer.once('error', onError);
      localServer.once('listening', onListening);
      localServer.listen(port, '127.0.0.1');
    };

    tryListen(PREFERRED_PORT, true);
  });
}

function createWindow(port) {
  const appIcon = path.join(__dirname, 'assets', 'strikube.ico');
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0b0d10',
    title: 'STRIKUBE — ALL SKINS TEST',
    autoHideMenuBar: true,
    icon: appIcon,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  // A loopback origin is a trusted local origin, so Chromium WebRTC/PeerJS
  // works in the packaged EXE while keeping the game files local.
  win.loadURL(`http://127.0.0.1:${port}/index.html`);
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  return win;
}

app.whenReady().then(async () => {
  try {
    app.setAppUserModelId('com.raiberx.strikube');
    const port = await startLocalGameServer();
    createWindow(port);
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow(port);
    });
  } catch (error) {
    console.error('Unable to start STRIKUBE local server:', error);
    app.quit();
  }
});

app.on('before-quit', () => {
  if (localServer) {
    try { localServer.close(); } catch (_) {}
    localServer = null;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
