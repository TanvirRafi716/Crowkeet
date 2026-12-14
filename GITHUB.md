# Upload Crowkeet AI to GitHub

The delivery ZIP contains the application source and the portable Windows executable. Extract it before using Git.

## Source repository

From the extracted project directory, run:

```powershell
git init
git add .
git status
git commit -m "Add Crowkeet AI desktop application"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Create an empty repository on GitHub first and replace the URL with your repository URL. The included `.gitignore` excludes dependencies, builds, portable executables, ZIPs, local credentials, logs and test profiles. Review `git status` before committing. API keys are supplied through the application and are not part of this delivery.

## Executable download

The portable EXE is under `release/` inside the delivery ZIP. Upload it as an asset on a GitHub Release, together with its SHA-256 checksum. Do not add the EXE or delivery ZIP to normal Git history: GitHub's ordinary per-file limit is 100 MiB. The source ZIP can also be attached to a release if desired.

## Build from source

Node.js 22.13 or newer is required:

```powershell....
npm ci
npm run build
npm test
npm run package
```

The application uses React, Electron, Astryx and direct configured provider APIs, including Gemini. Dependencies are restored from `package-lock.json`; `node_modules` is deliberately excluded. The portable EXE runs independently of Node.js. Read `README.md`, `FEATURE-PARITY.md` and `VERIFICATION.md` for functionality and tested limits.
