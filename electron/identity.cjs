const fs = require('node:fs');
const path = require('node:path');
const { DEFAULTS } = require('./store.cjs');

const productName = 'Crowkeet';

function hasSavedWorkspace(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
    return Boolean(data.encryptedKey)
      || ['sessions', 'providers', 'documents', 'models'].some(key => Array.isArray(data[key]) && data[key].length > 0)
      || Object.entries(data.settings ?? {}).some(([key, value]) => Object.hasOwn(DEFAULTS, key) && value !== DEFAULTS[key]);
  } catch {
    return false;
  }
}

function workspaceDirectory(appData, override) {
  if (override) return path.resolve(override);
  const current = path.join(appData, productName);
  const candidates = [current, path.join(appData, 'Crowkeet AI'), path.join(appData, 'Parakeet Gemini')];
  const existing = candidates.filter(directory => fs.existsSync(path.join(directory, 'workspace.json')));
  return existing.find(directory => hasSavedWorkspace(path.join(directory, 'workspace.json'))) ?? existing[0] ?? current;
}

module.exports = { productName, workspaceDirectory };
