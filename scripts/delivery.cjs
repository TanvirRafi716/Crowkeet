const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const { version } = require('../package.json');
const executable = `Crowkeet-AI-${version}-x64.exe`;
const archive = `Crowkeet-AI-${version}-source-and-exe.zip`;
const sourceArchive = `Crowkeet-AI-${version}-source.zip`;
const release = path.join(root, 'release');
if (!fs.existsSync(path.join(release, executable))) throw new Error('Build the portable executable before creating the delivery.');

// Explicit inputs keep machine profiles, reference artifacts and dependency caches out of the delivery.
const files = ['.gitignore', 'AGENTS.md', 'CHANGELOG.md', 'DESIGN.md', 'FEATURE-PARITY.md', 'GITHUB.md', 'PRODUCT.md', 'README.md', 'VERIFICATION.md', 'index.html', 'Launch.cmd', 'package.json', 'package-lock.json', 'tsconfig.json', 'vite.config.ts'];
const directories = ['src', 'electron', 'public', 'scripts', 'tests'];
const selected = [...files];
function walk(relative) {
  for (const entry of fs.readdirSync(path.join(root, relative), { withFileTypes: true })) {
    const child = path.join(relative, entry.name);
    if (entry.isSymbolicLink()) throw new Error(`Delivery refuses a symbolic link: ${child}`);
    if (entry.isDirectory()) walk(child); else if (entry.isFile()) selected.push(child);
  }
}
directories.forEach(walk);
for (const file of selected) {
  if (!fs.existsSync(path.join(root, file))) throw new Error(`Missing delivery source: ${file}`);
  const text = fs.readFileSync(path.join(root, file)).toString('utf8');
  if (/AIza[0-9A-Za-z_-]{30,}/.test(text) || /(?:sk-(?:(?:proj|ant|svcacct)-)?|gsk_|xai-|hf_)[0-9A-Za-z_-]{20,}/.test(text) || /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(text)) throw new Error(`Credential-like material found in ${file}; delivery stopped without printing it.`);
}
const hash = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const manifest = { product: 'Crowkeet AI', version, executable, executableSha256: hash(path.join(release, executable)), sourceFiles: selected.map(file => ({ path: file.replaceAll('\\', '/'), sha256: hash(path.join(root, file)) })), excluded: ['node_modules', 'dist', 'test-results', '.impeccable/review', 'personal profiles', 'API keys', 'original ParakeetAI installer/analysis'], verification: 'See VERIFICATION.md for exact scope and limitations.' };
const manifestPath = path.join(release, `Crowkeet-AI-${version}-delivery.json`);
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

// Python's zipfile preserves dotfiles and verifies every entry rather than relying on shell wildcard behavior.
const program = `
import hashlib, json, pathlib, sys, zipfile
root = pathlib.Path(sys.argv[1])
manifest = json.loads(pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
files = [item['path'] for item in manifest['sourceFiles']]
extra = ['release/' + manifest['executable'], 'release/' + pathlib.Path(sys.argv[2]).name]
for name, entries in [(sys.argv[3], files + extra), (sys.argv[4], files)]:
    destination = root / 'release' / name
    with zipfile.ZipFile(destination, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for relative in entries:
            archive.write(root / relative, 'Crowkeet-AI/' + relative)
    with zipfile.ZipFile(destination) as archive:
        bad = archive.testzip()
        if bad: raise RuntimeError('Corrupt ZIP entry: ' + bad)
        for item in manifest['sourceFiles']:
            actual = hashlib.sha256(archive.read('Crowkeet-AI/' + item['path'])).hexdigest()
            if actual != item['sha256']: raise RuntimeError('Source hash mismatch: ' + item['path'])
        if len(entries) > len(files):
            actual = hashlib.sha256(archive.read('Crowkeet-AI/release/' + manifest['executable'])).hexdigest()
            if actual != manifest['executableSha256']: raise RuntimeError('EXE hash mismatch')
    print(json.dumps({'file': str(destination), 'entries': len(entries), 'bytes': destination.stat().st_size, 'sha256': hashlib.sha256(destination.read_bytes()).hexdigest(), 'zipIntegrity': 'passed', 'sourceHashes': 'passed'}))
`;
execFileSync('python', ['-c', program, root, manifestPath, archive, sourceArchive], { stdio: 'inherit', timeout: 120000 });
