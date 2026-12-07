const { execFile } = require('node:child_process');

function findMeeting(processes) {
  for (const item of processes) {
    const name = String(item.ProcessName || ''); const title = String(item.MainWindowTitle || '');
    if (!title) continue;
    if (/^(zoom|ms-teams|teams|webex|ciscocollabhost)$/i.test(name)) return { app: /zoom/i.test(name) ? 'Zoom' : /teams/i.test(name) ? 'Microsoft Teams' : 'Webex', key: `${name}:${item.Id}` };
    if (/^(chrome|msedge|firefox|brave)$/i.test(name) && /\bGoogle Meet\b|\bMeet\s*[-–]|\bZoom Meeting\b|\bMicrosoft Teams\b/i.test(title)) return { app: /meet/i.test(title) ? 'Google Meet' : /zoom/i.test(title) ? 'Zoom' : 'Microsoft Teams', key: `${name}:${item.Id}` };
  }
  return null;
}

class MeetingMonitor {
  constructor(onDetected) { this.onDetected = onDetected; this.seen = new Set(); }
  setEnabled(enabled) {
    if (this.enabled === enabled) return;
    this.enabled = enabled; clearInterval(this.timer); this.seen.clear();
    if (enabled && process.platform === 'win32') { this.scan(); this.timer = setInterval(() => this.scan(), 15000); this.timer.unref(); }
  }
  scan() {
    if (this.busy || !this.enabled) return;
    this.busy = true;
    // The child returns only candidate process metadata; titles never leave this process or reach logs.
    const script = "Get-Process | Where-Object { $_.MainWindowHandle -ne 0 -and $_.ProcessName -match '^(zoom|ms-teams|teams|webex|ciscocollabhost|chrome|msedge|firefox|brave)$' } | Select-Object Id,ProcessName,MainWindowTitle | ConvertTo-Json -Compress";
    this.child = execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { timeout: 8000, windowsHide: true, maxBuffer: 256000 }, (error, stdout) => {
      this.busy = false;
      if (error || !this.enabled || !stdout.trim()) return;
      try {
        const data = JSON.parse(stdout); const match = findMeeting(Array.isArray(data) ? data : [data]);
        if (match && !this.seen.has(match.key)) { this.seen.add(match.key); this.onDetected(match.app); }
        if (!match) this.seen.clear();
      } catch { /* Detection is best effort and must not interrupt a session. */ }
    });
  }
  stop() { this.setEnabled(false); this.child?.kill(); }
}

module.exports = { MeetingMonitor, findMeeting };
