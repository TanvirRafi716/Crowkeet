const fs = require('node:fs');
const path = require('node:path');

const productName = 'Crowkeet AI';

function workspaceDirectory(appData, override) {
  if (override) return path.resolve(override);
  const current = path.join(appData, productName);
  const legacy = path.join(appData, 'Parakeet Gemini');
  if (!fs.existsSync(path.join(current, 'workspace.json')) && fs.existsSync(path.join(legacy, 'workspace.json'))) return legacy;
  return current;
}

module.exports = { productName, workspaceDirectory };
