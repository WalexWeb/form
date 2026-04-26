const { app, BrowserWindow, dialog } = require('electron');
const { fork } = require('node:child_process');
const { appendFileSync, existsSync, mkdirSync } = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const DEFAULT_RENDERER_URL = 'http://127.0.0.1:5173';
const DEFAULT_API_PORT = Number.parseInt(process.env.PORT ?? '3000', 10);
const SERVER_WAIT_TIMEOUT_MS = 30_000;
const DESKTOP_PREVIEW_MODE = process.env.DESKTOP_PREVIEW === '1';
const SHOULD_OPEN_DEVTOOLS = process.env.ELECTRON_OPEN_DEVTOOLS === '1';

let backendProcess = null;
let startupLogPath = null;
let backendFailureReason = null;
let backendRecentLines = [];

function formatErrorMessage(error) {
  if (!error) {
    return 'Unknown startup error';
  }

  return error instanceof Error ? error.stack ?? error.message : String(error);
}

function getStartupLogPath() {
  return path.join(app.getPath('userData'), 'logs', 'startup.log');
}

function ensureStartupLogDirectory() {
  if (!startupLogPath) {
    startupLogPath = getStartupLogPath();
  }

  mkdirSync(path.dirname(startupLogPath), { recursive: true });
}

function writeStartupLog(scope, message) {
  const line = `[${new Date().toISOString()}] [${scope}] ${message}\n`;

  try {
    ensureStartupLogDirectory();
    appendFileSync(startupLogPath, line, 'utf8');
  } catch (error) {
    process.stderr.write(
      `[log] Failed to write startup log: ${formatErrorMessage(error)}\n`,
    );
  }
}

function rememberBackendOutput(chunk) {
  const lines = String(chunk)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return;
  }

  backendRecentLines = [...backendRecentLines, ...lines].slice(-20);
}

function getLogPathHint() {
  return startupLogPath ? `\n\nЛог запуска:\n${startupLogPath}` : '';
}

function usesBuiltAssets() {
  return app.isPackaged || DESKTOP_PREVIEW_MODE;
}

function isDev() {
  return !usesBuiltAssets();
}

function getRendererUrl() {
  return process.env.DESKTOP_RENDERER_URL ?? DEFAULT_RENDERER_URL;
}

function getBackendRoot() {
  return app.isPackaged
    ? path.join(process.resourcesPath, 'backend')
    : path.join(__dirname, '..', 'form-server');
}

function getBackendEntry() {
  return path.join(getBackendRoot(), 'dist', 'src', 'main.js');
}

function getFrontendEntry() {
  if (isDev()) {
    return getRendererUrl();
  }

  return app.isPackaged
    ? path.join(process.resourcesPath, 'frontend', 'index.html')
    : path.join(__dirname, '..', 'form', 'dist', 'index.html');
}

function getDesktopDatabasePath() {
  return path.join(app.getPath('userData'), 'data', 'form.sqlite');
}

function toPrismaSqliteUrl(filePath) {
  return `file:${filePath.split(path.sep).join(path.posix.sep)}`;
}

function waitForServer(url, timeoutMs) {
  const startedAt = Date.now();

  return new Promise((resolve, reject) => {
    const tryConnect = () => {
      const request = http.get(url, (response) => {
        response.resume();
        if (response.statusCode && response.statusCode < 500) {
          resolve();
          return;
        }

        response.destroy();
        retry(new Error(`Unexpected status code: ${response.statusCode ?? 'n/a'}`));
      });

      request.on('error', retry);
      request.setTimeout(1_500, () => {
        request.destroy(new Error('Timeout while waiting for backend'));
      });
    };

    const retry = (error) => {
      if (backendFailureReason) {
        reject(new Error(backendFailureReason));
        return;
      }

      if (Date.now() - startedAt >= timeoutMs) {
        reject(error);
        return;
      }

      setTimeout(tryConnect, 350);
    };

    tryConnect();
  });
}

function stopBackend() {
  if (!backendProcess) {
    return;
  }

  writeStartupLog('main', 'Stopping backend process');
  backendProcess.kill('SIGTERM');
  backendProcess = null;
}

function startBackendIfNeeded() {
  if (!usesBuiltAssets()) {
    return;
  }

  const backendEntry = getBackendEntry();
  if (!existsSync(backendEntry)) {
    throw new Error(`Backend entry was not found: ${backendEntry}`);
  }

  const backendEnv = {
    ...process.env,
    DESKTOP_APP: '1',
    DESKTOP_DATA_DIR: path.dirname(getDesktopDatabasePath()),
    DATABASE_URL: toPrismaSqliteUrl(getDesktopDatabasePath()),
    PORT: String(DEFAULT_API_PORT),
  };

  backendFailureReason = null;
  backendRecentLines = [];
  writeStartupLog(
    'main',
    `Starting backend: entry=${backendEntry}, cwd=${getBackendRoot()}, db=${backendEnv.DATABASE_URL}, port=${backendEnv.PORT}`,
  );

  backendProcess = fork(backendEntry, [], {
    cwd: getBackendRoot(),
    env: backendEnv,
    stdio: 'pipe',
  });

  backendProcess.stdout?.on('data', (chunk) => {
    rememberBackendOutput(chunk);
    writeStartupLog('backend:stdout', String(chunk).trimEnd());
    process.stdout.write(`[backend] ${chunk}`);
  });

  backendProcess.stderr?.on('data', (chunk) => {
    rememberBackendOutput(chunk);
    writeStartupLog('backend:stderr', String(chunk).trimEnd());
    process.stderr.write(`[backend] ${chunk}`);
  });

  backendProcess.on('error', (error) => {
    backendFailureReason = `Не удалось запустить встроенный backend: ${formatErrorMessage(error)}`;
    writeStartupLog('backend:error', backendFailureReason);
  });

  backendProcess.on('exit', (code, signal) => {
    const reason = signal ? `signal ${signal}` : `code ${code ?? 'unknown'}`;
    if (!backendFailureReason) {
      const recentLogHint =
        backendRecentLines.length > 0
          ? `\nПоследние строки backend:\n${backendRecentLines.join('\n')}`
          : '';
      backendFailureReason =
        `Встроенный backend завершился до старта API (${reason}).` +
        recentLogHint;
    }
    writeStartupLog('backend:exit', `Backend exited with ${reason}`);
    backendProcess = null;
    process.stdout.write(`[backend] exited with ${reason}\n`);
  });
}

async function createMainWindow() {
  writeStartupLog(
    'main',
    `Creating main window (packaged=${app.isPackaged}, preview=${DESKTOP_PREVIEW_MODE}, dev=${isDev()})`,
  );
  const mainWindow = new BrowserWindow({
    title: 'Дидаскалия',
    width: 1440,
    height: 960,
    minWidth: 1100,
    minHeight: 760,
    autoHideMenuBar: true,
    show: false,
    icon: path.join(__dirname, 'assets', 'icon-source.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const frontendEntry = getFrontendEntry();
  if (isDev()) {
    writeStartupLog('main', `Loading renderer URL: ${frontendEntry}`);
    await mainWindow.loadURL(frontendEntry);
    if (SHOULD_OPEN_DEVTOOLS) {
      mainWindow.webContents.openDevTools({ mode: 'detach' });
    }
  } else {
    writeStartupLog('main', `Waiting for backend at http://127.0.0.1:${DEFAULT_API_PORT}/api`);
    await waitForServer(`http://127.0.0.1:${DEFAULT_API_PORT}/api`, SERVER_WAIT_TIMEOUT_MS);
    writeStartupLog('main', `Loading frontend file: ${frontendEntry}`);
    await mainWindow.loadFile(frontendEntry);
  }

  mainWindow.once('ready-to-show', () => {
    writeStartupLog('main', 'Main window is ready to show');
    mainWindow.show();
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', () => {
  stopBackend();
});

app.whenReady().then(async () => {
  mkdirSync(path.dirname(getDesktopDatabasePath()), { recursive: true });
  ensureStartupLogDirectory();
  writeStartupLog(
    'main',
    `App starting: version=${app.getVersion()}, platform=${process.platform}, arch=${process.arch}, userData=${app.getPath('userData')}, resources=${process.resourcesPath}`,
  );

  if (process.platform === 'darwin' && app.dock) {
    app.dock.setIcon(path.join(__dirname, 'assets', 'icon-source.png'));
  }

  startBackendIfNeeded();
  await createMainWindow();

  app.on('activate', async () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      await createMainWindow();
    }
  });
}).catch((error) => {
  const details = formatErrorMessage(error);
  writeStartupLog('startup:error', details);
  process.stderr.write(`[startup] ${details}\n`);
  dialog.showErrorBox(
    'Дидаскалия',
    `Не удалось запустить приложение.\n\n${details}${getLogPathHint()}`,
  );
  app.quit();
});

process.on('uncaughtException', (error) => {
  writeStartupLog('main:uncaughtException', formatErrorMessage(error));
});

process.on('unhandledRejection', (reason) => {
  writeStartupLog('main:unhandledRejection', formatErrorMessage(reason));
});
