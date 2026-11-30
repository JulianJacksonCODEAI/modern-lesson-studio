// Makes the five 1280×800 store screenshots in docs/images/store/ from the team build and the sample lesson.
// Usage: node scripts/build.mjs && node scripts/store-shots/capture.mjs
// Needs Edge or Chrome (or set STORE_SHOT_BROWSER to a Chromium-based browser).
import {spawn, execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);
const out = path.join(root, 'docs', 'images', 'store');
const PORT = '5190';
const SHOTS = ['import', 'check', 'save', 'review', 'report'];

const browser = [
  process.env.STORE_SHOT_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
].find(p => p && fs.existsSync(p));
if (!browser) {
  console.error('No Edge or Chrome found. Set STORE_SHOT_BROWSER to its path.');
  process.exit(1);
}
if (!fs.existsSync(path.join(root, 'build', 'team', 'sidepanel'))) {
  console.error('Run node scripts/build.mjs first.');
  process.exit(1);
}
fs.mkdirSync(out, {recursive: true});

const server = spawn(
  process.execPath,
  [path.join(root, 'scripts', 'preview-server.mjs'), 'team', PORT, '--sample'],
  {stdio: ['ignore', 'pipe', 'inherit']}
);
await new Promise((resolve, reject) => {
  server.stdout.on('data', d => String(d).includes('Preview') && resolve());
  server.on('exit', code => reject(Error('Preview server stopped: ' + code)));
});

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'store-shots-'));
try {
  SHOTS.forEach((shot, i) => {
    const file = path.join(
      out,
      `${String(i + 1).padStart(2, '0')}-${shot}.png`
    );
    execFileSync(browser, [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1280,800',
      '--virtual-time-budget=8000',
      // Light theme whatever the computer uses, so every shot matches the light caption.
      '--blink-settings=preferredColorScheme=1',
      `--user-data-dir=${profile}`,
      `--screenshot=${file}`,
      `http://localhost:${PORT}/__store/frame.html?shot=${shot}`,
    ]);
    console.log('wrote', path.relative(root, file));
  });
} finally {
  server.kill();
  fs.rmSync(profile, {recursive: true, force: true});
}
