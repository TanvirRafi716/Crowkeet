const { _electron: electron } = require('playwright');
const asar = require('@electron/asar');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { createHash, randomUUID } = require('node:crypto');
const { spawn, execFileSync } = require('node:child_process');
const { setTimeout: pause } = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
const directory = path.join(root, 'release/win-unpacked');
const archive = path.join(directory, 'resources/app.asar');
const portable = process.argv.includes('--portable');
const { version, build: { productName } } = require('../package.json');
const executable = portable ? path.join(root, 'release', `Crowkeet-AI-${version}-x64.exe`) : path.join(directory, `${productName}.exe`);
const hash = data => createHash('sha256').update(data).digest('hex');
const checks = [];
const env = { ...process.env, PARAKEET_DATA_DIR: path.join(root, 'test-results', `${portable ? 'portable' : 'package'}-profile-${randomUUID()}`) };
delete env.ELECTRON_RUN_AS_NODE; delete env.ELECTRON_RENDERER_URL;
let application;
const nativeWindowSource = 'using System; using System.Text; using System.Runtime.InteropServices; public static class PortableWindow { [StructLayout(LayoutKind.Sequential)] public struct Rect { public int Left, Top, Right, Bottom; } [DllImport("user32.dll", SetLastError=true)] public static extern bool PostMessage(IntPtr window, uint message, IntPtr value, IntPtr extra); [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr window, out Rect rect); public delegate bool EnumProc(IntPtr window, IntPtr extra); [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc callback, IntPtr extra); [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr window); [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint pid); [DllImport("user32.dll", CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr window, StringBuilder text, int count); public static IntPtr FindVisible(uint pid, string title) { IntPtr result=IntPtr.Zero; EnumWindows((window, extra) => { uint owner; GetWindowThreadProcessId(window, out owner); if(owner==pid && IsWindowVisible(window)) { var text=new StringBuilder(256); GetWindowText(window,text,text.Capacity); if(text.ToString()==title) {result=window; return false;} } return true; },IntPtr.Zero); return result; } }';

async function verifyPortableLauncher() {
  // Check normal visible startup without passing a hidden-window flag through the portable wrapper.
  const launcher = spawn(executable, [], { env, stdio: 'ignore', windowsHide: false });
  let launchError;
  launcher.on('error', error => { launchError = error; });
  let launched;
  try {
    const deadline = Date.now() + 55000;
    while (Date.now() < deadline) {
      if (launchError) throw launchError;
      // Process.MainWindowHandle can omit Windows toolbars; enumerate visible native windows owned by this launcher's children.
      const script = `$ErrorActionPreference = 'Stop'\nAdd-Type -TypeDefinition '${nativeWindowSource}'\nGet-CimInstance Win32_Process -Filter 'ParentProcessId = ${launcher.pid}' | ForEach-Object { $testProcess = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue; if ($testProcess) { $visible = [PortableWindow]::FindVisible([uint32]$testProcess.Id, '${productName}'); if ($visible -ne [IntPtr]::Zero) { [pscustomobject]@{ path = $_.ExecutablePath; title = '${productName}'; pid = $testProcess.Id; handle = $visible.ToInt64().ToString() } | ConvertTo-Json -Compress } } }`;
      const output = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', windowsHide: true, timeout: 10000 }).trim();
      if (output) { launched = JSON.parse(output); break; }
      if (launcher.exitCode !== null) throw new Error(`The portable launcher exited before showing its app window (${launcher.exitCode}).`);
      await pause(500);
    }
    assert.ok(launched, 'The portable launcher did not show a native application window.');
    assert.equal(launched.title, productName);
    assert.equal(path.basename(launched.path), `${productName}.exe`);
    assert.equal(hash(fs.readFileSync(path.join(path.dirname(launched.path), 'resources/app.asar'))), hash(fs.readFileSync(archive)));
    checks.push('The normal portable launcher opens a Crowkeet AI native window with an archive matching the verified distribution.');
    const workspace = JSON.parse(fs.readFileSync(path.join(env.PARAKEET_DATA_DIR, 'workspace.json'), 'utf8'));
    assert.equal(workspace.encryptedKey, ''); assert.deepEqual(workspace.sessions, []);
    checks.push('The portable application starts with empty history and no saved key in its isolated test profile.');
    const minimize = `$ErrorActionPreference = 'Stop'\nAdd-Type -TypeDefinition '${nativeWindowSource}'\nif (-not [PortableWindow]::PostMessage([IntPtr]([long]${launched.handle}), 0x112, [IntPtr]0xF020, [IntPtr]::Zero)) { throw 'The test window rejected native minimize.' }`;
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', minimize], { stdio: 'ignore', windowsHide: true, timeout: 10000 });
    let minimized;
    const minimizeDeadline = Date.now() + 15000;
    while (Date.now() < minimizeDeadline) {
      const probe = `$ErrorActionPreference = 'Stop'\nAdd-Type -TypeDefinition '${nativeWindowSource}'\n$visible = [PortableWindow]::FindVisible([uint32]${launched.pid}, '${productName}')\nif ($visible -ne [IntPtr]::Zero) { $rect = New-Object PortableWindow+Rect; if ([PortableWindow]::GetWindowRect($visible, [ref]$rect)) { [pscustomobject]@{ width = $rect.Right - $rect.Left; height = $rect.Bottom - $rect.Top } | ConvertTo-Json -Compress } }`;
      const output = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', probe], { encoding: 'utf8', windowsHide: true, timeout: 10000 }).trim();
      if (output) { const bounds = JSON.parse(output); if (bounds.width === 192 && bounds.height === 56) { minimized = bounds; break; } }
      await pause(150);
    }
    assert.ok(minimized, 'Native minimize did not leave the 192×56 floating logo bar visible.');
    checks.push('The normal portable app handles native Windows minimize and leaves its floating logo bar visible.');
  } finally {
    // Only close descendants of this test's launcher; an existing user app is outside that process tree.
    if (launcher.pid && launcher.exitCode === null) {
      const closeScript = launched?.handle
        ? `Add-Type -TypeDefinition '${nativeWindowSource}'\n$null = [PortableWindow]::PostMessage([IntPtr]([long]${launched.handle}), 0x10, [IntPtr]::Zero, [IntPtr]::Zero)`
        : `Get-CimInstance Win32_Process -Filter 'ParentProcessId = ${launcher.pid}' | ForEach-Object { $testProcess = Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue; if ($testProcess -and $testProcess.MainWindowHandle -ne 0) { $null = $testProcess.CloseMainWindow() } }`;
      execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', closeScript], { stdio: 'ignore', windowsHide: true, timeout: 10000 });
      for (let attempt = 0; attempt < 20 && launcher.exitCode === null; attempt++) await pause(250);
      if (launcher.exitCode === null) execFileSync('taskkill.exe', ['/PID', String(launcher.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true, timeout: 10000 });
    }
  }
}

(async () => {
  for (const name of ['electron/main.cjs', 'electron/identity.cjs', 'electron/preload.cjs', 'electron/store.cjs', 'electron/gemini.cjs', 'electron/providers.cjs', 'electron/whisper.cjs', 'electron/auto-answer.cjs', 'electron/structured.cjs', 'electron/web-context.cjs', 'electron/meeting.cjs', 'dist/index.html', 'dist/pcm-worklet.js', 'dist/branding/crowkeet-black.png', 'dist/branding/crowkeet-white.png']) {
    assert.equal(hash(asar.extractFile(archive, path.normalize(name))), hash(fs.readFileSync(path.join(root, name))), `${name} differs from current source/build`);
  }
  checks.push('Packaged application contains the exact current main/preload/store/Gemini/provider/Whisper code and built entry/worklet.');
  assert.equal(JSON.parse(asar.extractFile(archive, 'package.json').toString()).version, version, 'Packaged version differs from current source.');
  const inventory = asar.listPackage(archive);
  assert.ok(!inventory.some(name => /(?:test-results|runtime-profile|\.env(?:\/|$))/.test(name)));
  checks.push('No test profile, original authenticated profile, or .env file is in the application archive.');
  if (portable) {
    await verifyPortableLauncher();
    const report = { target: 'portable', passed: checks.length, checks, providerCalls: 0, executableSha256: hash(fs.readFileSync(executable)), archiveSha256: hash(fs.readFileSync(archive)), profile: env.PARAKEET_DATA_DIR };
    fs.writeFileSync(path.join(root, 'test-results/package-portable.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    return;
  }
  application = await electron.launch({ executablePath: executable, args: [], env, timeout: portable ? 60000 : 30000 });
  const page = await application.firstWindow();
  await page.getByRole('heading', { name: 'Your key. Your assistant.' }).waitFor();
  assert.equal(await page.title(), productName);
  await page.locator('.brand').getByText(productName, { exact: true }).waitFor();
  await page.locator('.brand-logo').evaluate(image => image.decode());
  const result = await page.evaluate(() => window.parakeet.invoke('bootstrap'));
  assert.equal(result.connected, false); assert.equal(result.sessions.length, 0);
  const shippedArchive = await application.evaluate(({ app }) => app.getAppPath());
  assert.equal(hash(fs.readFileSync(shippedArchive)), hash(fs.readFileSync(archive)), 'Launched application archive differs from the verified distribution.');
  checks.push(`${portable ? 'The portable launcher' : 'The packaged executable'} launches the verified archive into fresh API-key onboarding with an empty, separate profile.`);
  const dependencies = await application.evaluate(({ app }) => {
    const root = app.getAppPath();
    const load = process.getBuiltinModule('module').createRequire(`${root}/package.json`);
    return {
      websocket: typeof load('ws'),
      pdf: typeof load('pdf-parse').PDFParse,
      docx: typeof load('mammoth').extractRawText,
    };
  });
  assert.equal(dependencies.websocket, 'function'); assert.equal(dependencies.pdf, 'function'); assert.equal(dependencies.docx, 'function');
  checks.push('WebSocket, PDF and DOCX dependencies load from the packaged application.');
  await application.evaluate(({ BrowserWindow, app }) => new Promise(resolve => {
    const main = BrowserWindow.getAllWindows().find(window => !window.webContents.getURL().includes('overlay=1'));
    const current = BrowserWindow.getAllWindows().find(window => window.webContents.getURL().includes('overlay=1'));
    if (current) current.once('show', () => resolve());
    else app.once('browser-window-created', (_event, window) => window.once('show', () => resolve()));
    main.minimize();
  }));
  const floating = application.windows().find(window => window.url().includes('overlay=1'));
  await floating.getByRole('toolbar', { name: 'Crowkeet AI floating bar', exact: true }).waitFor();
  await floating.getByRole('button', { name: 'Open Crowkeet AI', exact: true }).click();
  await page.getByRole('heading', { name: 'Your key. Your assistant.' }).waitFor();
  checks.push('The packaged app minimizes to its logo bar and clicking the logo restores the workspace.');
  await application.close(); application = null;
  const report = { target: portable ? 'portable' : 'unpacked', passed: checks.length, checks, providerCalls: 0, executableSha256: hash(fs.readFileSync(executable)), archiveSha256: hash(fs.readFileSync(archive)), profile: env.PARAKEET_DATA_DIR };
  fs.writeFileSync(path.join(root, 'test-results', portable ? 'package-portable.json' : 'package.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
})().catch(async error => { console.error(error); if (application) await application.close().catch(() => {}); process.exitCode = 1; });
