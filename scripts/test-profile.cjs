const fs = require('node:fs');
const path = require('node:path');

function seedRememberedWorkspace(sourceDirectory, profile, settings = {}) {
  const original = JSON.parse(fs.readFileSync(path.join(sourceDirectory, 'workspace.json'), 'utf8'));
  if (!original.encryptedKey) throw new Error('No saved Gemini key is available. Connect the key in the app first.');
  fs.mkdirSync(profile, { recursive: true });
  // Chromium binds safeStorage ciphertext to the Windows-encrypted key in Local State.
  // Copy only that encryption metadata; never copy cookies or the user's session history.
  const localState = path.join(sourceDirectory, 'Local State');
  if (fs.existsSync(localState)) {
    const { os_crypt } = JSON.parse(fs.readFileSync(localState, 'utf8'));
    if (os_crypt) fs.writeFileSync(path.join(profile, 'Local State'), JSON.stringify({ os_crypt }));
  }
  fs.writeFileSync(path.join(profile, 'workspace.json'), JSON.stringify({
    settings: { ...original.settings, ...settings }, encryptedKey: original.encryptedKey, models: original.models, sessions: [],
  }));
}

function clearRememberedWorkspace(profile) {
  const workspaceFile = path.join(profile, 'workspace.json');
  if (fs.existsSync(workspaceFile)) {
    const workspace = JSON.parse(fs.readFileSync(workspaceFile, 'utf8'));
    workspace.encryptedKey = '';
    fs.writeFileSync(workspaceFile, JSON.stringify(workspace));
  }
  const localState = path.join(profile, 'Local State');
  if (fs.existsSync(localState)) {
    const data = JSON.parse(fs.readFileSync(localState, 'utf8'));
    delete data.os_crypt;
    fs.writeFileSync(localState, JSON.stringify(data));
  }
}

module.exports = { seedRememberedWorkspace, clearRememberedWorkspace };
