const { _electron: electron } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { productName } = require('../electron/identity.cjs');

const root = path.resolve(__dirname, '..');
const profile = path.join(root, 'test-results', `capture-profile-${randomUUID()}`);
const fromSource = process.env.PARAKEET_TEST_SOURCE === '1';
const captures = path.join(root, '.impeccable', 'review');
const env = { ...process.env, PARAKEET_DATA_DIR: profile };
delete env.ELECTRON_RUN_AS_NODE; delete env.ELECTRON_RENDERER_URL;
fs.mkdirSync(captures, { recursive: true });
const report = { target: fromSource ? 'source' : 'packaged', checks: [], providerCalls: 0, limitation: 'Windows desktopCapturer tested with synthetic windows. Specific meeting and recording applications remain untested. Only the synthetic fixture rectangle is retained.' };
let application;

(async () => {
  application = await electron.launch({ executablePath: fromSource ? require('electron') : path.join(root, 'release', 'win-unpacked', `${productName}.exe`), args: fromSource ? [root] : [], env, timeout: 30000 });
  const page = await application.firstWindow();
  await page.getByRole('heading', { name: 'Your key. Your assistant.' }).waitFor();
  report.application = await application.evaluate(({ app }) => ({ name: app.getName(), version: app.getVersion() }));
  await page.evaluate(async () => {
    await window.parakeet.invoke('settings', { privateMode: false, overlayOpacity: 100 });
    await window.parakeet.invoke('createSession', { title: 'Screen capture fixture (synthetic)' });
    await window.parakeet.invoke('showOverlay');
  });
  await application.evaluate(async ({ BrowserWindow, screen }) => {
    const main = BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('overlay=1'));
    const overlay = BrowserWindow.getAllWindows().find(window => window.webContents.getURL().includes('overlay=1'));
    const area = screen.getPrimaryDisplay().workArea;
    const bounds = { x: area.x + 24, y: area.y + 24, width: 800, height: 620 };
    const fixture = new BrowserWindow({ ...bounds, x: bounds.x - 8, y: bounds.y - 8, width: bounds.width + 16, height: bounds.height + 16, frame: false, show: false, alwaysOnTop: true, backgroundColor: '#e42e50', webPreferences: { sandbox: true, contextIsolation: true } });
    await fixture.loadURL(`data:text/html,${encodeURIComponent('<body style="margin:0;background:#e42e50;color:white;display:grid;place-items:center;height:100vh;font:24px Segoe UI">Synthetic shared content</body>')}`);
    fixture.show();
    main.setBounds(bounds); main.setAlwaysOnTop(true, 'screen-saver'); main.show(); main.moveTop();
    overlay.setBounds({ x: bounds.x + 70, y: bounds.y + 70, width: 620, height: 480 }); overlay.showInactive(); overlay.moveTop();
    globalThis.__captureFixture = { fixture, main, bounds };
  });

  const capture = async name => {
    await page.waitForTimeout(400);
    return application.evaluate(async ({ desktopCapturer, screen }, filename) => {
      const { main, bounds } = globalThis.__captureFixture;
      const display = screen.getDisplayMatching(main.getBounds());
      const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: Math.round(display.size.width * display.scaleFactor), height: Math.round(display.size.height * display.scaleFactor) } });
      const source = sources.find(item => item.display_id === String(display.id));
      if (!source || source.thumbnail.isEmpty()) throw new Error('Desktop capture returned no fixture image.');
      const size = source.thumbnail.getSize();
      const scaleX = size.width / display.bounds.width;
      const scaleY = size.height / display.bounds.height;
      // Crop inside the controlled underlay. Never persist the surrounding user desktop.
      const crop = source.thumbnail.crop({ x: Math.round((bounds.x - display.bounds.x + 4) * scaleX), y: Math.round((bounds.y - display.bounds.y + 4) * scaleY), width: Math.round((bounds.width - 8) * scaleX), height: Math.round((bounds.height - 8) * scaleY) });
      const bitmap = crop.toBitmap();
      let fixturePixels = 0;
      for (let index = 0; index < bitmap.length; index += 4) {
        const b = bitmap[index], g = bitmap[index + 1], r = bitmap[index + 2];
        if (r > 200 && g < 85 && b > 55 && b < 115) fixturePixels++;
      }
      process.getBuiltinModule('fs').writeFileSync(filename, crop.toPNG());
      return { fixtureFraction: fixturePixels / (bitmap.length / 4), size: crop.getSize() };
    }, path.join(captures, name));
  };
  const visible = await capture('capture-unprotected.png');
  assert.ok(visible.fixtureFraction < 0.05, 'The unprotected app must be visible above the synthetic underlay.');
  report.checks.push({ name: 'Unprotected main and overlay are visible in actual Windows desktop capture', passed: true, ...visible });
  await page.evaluate(() => window.parakeet.invoke('settings', { privateMode: true }));
  const protectedCapture = await capture('capture-protected.png');
  assert.ok(protectedCapture.fixtureFraction > 0.95, 'Protected app windows must disappear and reveal the synthetic underlay.');
  report.checks.push({ name: 'Protected main and overlay disappear from actual Windows desktop capture', passed: true, ...protectedCapture });
  await page.evaluate(() => window.parakeet.invoke('settings', { overlayOpacity: 80 }));
  const translucent = await capture('capture-protected-translucent.png');
  assert.ok(translucent.fixtureFraction > 0.95, 'The translucent overlay must also remain excluded.');
  report.checks.push({ name: 'An 80 percent opacity overlay remains excluded from actual desktop capture', passed: true, ...translucent });
  await page.evaluate(() => window.parakeet.invoke('window', { action: 'minimize' }));
  const dock = application.windows().find(window => window.url().includes('overlay=1'));
  await dock.getByRole('toolbar', { name: 'Crowkeet AI floating bar', exact: true }).waitFor();
  const protectedDock = await capture('capture-protected-dock.png');
  assert.ok(protectedDock.fixtureFraction > 0.95, 'The minimized logo bar must remain excluded from desktop capture.');
  report.checks.push({ name: 'The minimized floating logo bar remains excluded from actual desktop capture', passed: true, ...protectedDock });
})().catch(error => { report.checks.push({ name: 'Actual desktop capture exclusion', passed: false, error: error.message }); }).finally(async () => {
  if (application) await application.close().catch(() => {});
  report.passed = report.checks.filter(check => check.passed).length;
  report.failed = report.checks.filter(check => !check.passed).length;
  fs.writeFileSync(path.join(root, 'test-results', 'capture-protection-latest.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = report.failed ? 1 : 0;
});
