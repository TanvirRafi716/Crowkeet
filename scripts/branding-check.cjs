const { _electron: electron } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'crowkeet-brand-'));
const env = { ...process.env, PARAKEET_DATA_DIR: profile };
delete env.ELECTRON_RUN_AS_NODE;
delete env.ELECTRON_RENDERER_URL;

(async () => {
  let app;
  try {
    app = await electron.launch({ executablePath: require('electron'), args: [root], env });
    const main = await app.firstWindow();
    await main.locator('.brand').waitFor();
    assert.equal(await main.title(), 'Crowkeet');
    assert.equal(await main.locator('.brand').innerText(), 'Crowkeet');
    for (const [theme, artwork] of [['light', 'black'], ['dark', 'white']]) {
      await main.evaluate(async theme => window.parakeet.invoke('settings', { theme }), theme);
      await main.getByRole('button', { name: 'Minimize', exact: true }).press('Enter');
      const dock = app.windows().find(page => page.url().includes('overlay=1')) || await app.waitForEvent('window', { predicate: page => page !== main });
      const bar = dock.getByRole('toolbar', { name: 'Crowkeet floating bar' });
      const restore = bar.getByRole('button', { name: 'Open Crowkeet', exact: true });
      await restore.waitFor();
      const logo = restore.locator('img');
      await dock.waitForFunction(artwork => {
        const image = document.querySelector('.floating-dock img');
        return image?.complete && image.naturalWidth > 0 && image.src.endsWith(`crowkeet-${artwork}.png`);
      }, artwork);
      const dimensions = await logo.evaluate(image => {
        const rect = image.getBoundingClientRect();
        return { width: rect.width, height: rect.height, max: getComputedStyle(image).maxWidth, parent: image.parentElement.offsetWidth };
      });
      assert.ok(dimensions.width >= 28 && dimensions.width === dimensions.height, JSON.stringify(dimensions));
      await dock.screenshot({ path: path.join(root, '.impeccable', 'review', `dock-${theme}.png`) });
      await dock.emulateMedia({ reducedMotion: 'reduce' });
      await dock.waitForFunction(() => document.hasFocus(), null, { timeout: 3000 });
      await bar.getByRole('button', { name: 'Open settings' }).focus();
      for (let step = 0; step < 4 && !await restore.evaluate(button => button.matches(':focus-visible')); step++) {
        await dock.keyboard.press('Shift+Tab');
      }
      assert.equal(await restore.evaluate(button => button.matches(':focus-visible')), true,
        `Tab selected ${await dock.evaluate(() => document.activeElement?.outerHTML.slice(0, 300))}`);
      assert.equal(await restore.evaluate(button => getComputedStyle(button).outlineStyle), 'solid');
      assert.equal(await bar.evaluate(element => element.ownerDocument.querySelectorAll('[role="tooltip"]:popover-open').length), 0, 'Dock tooltips must not be clipped by the 56px window');
      assert.equal(await restore.evaluate(button => getComputedStyle(button).transitionDuration), '0s');
      const transitions = () => logo.evaluate(image => getComputedStyle(image).transitionDuration);
      assert.match(await transitions(), /^0s$/);
      await dock.emulateMedia({ reducedMotion: 'no-preference' });
      assert.doesNotMatch(await transitions(), /^0s$/);
      assert.equal(await dock.evaluate(() => document.body.scrollWidth <= innerWidth), true);
      const restored = app.evaluate(({ BrowserWindow }) => new Promise(resolve => {
        const window = BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('overlay=1'));
        if (window.isVisible()) resolve(); else window.once('show', () => resolve());
      }));
      await Promise.all([restored, dock.keyboard.press('Enter')]);
    }
    console.log('PASS Crowkeet wordmark, floating artwork in both themes, keyboard restore and reduced motion');
  } finally {
    try { await app?.close(); } finally { fs.rmSync(profile, { recursive: true, force: true }); }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
