// Builds two unpacked extensions:
//   build/full  – Julian and Angi: everything, including the Advanced tab.
//   build/team  – everyone else: only files reachable from the side panel and service worker,
//                 with advanced/ removed and the advanced host permissions dropped.
// Fails (exit 1) if the team build contains any advanced code or a broken import.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {writeZip, readZip} from './zip.mjs';
import {firefoxManifest} from './firefox-manifest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'build');
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, 'manifest.json'), 'utf8')
);
const builtAt = new Date().toISOString();
const rel = p => path.relative(root, p).split(path.sep).join('/');

const EXCLUDE_ALWAYS = [
  /^build\//,
  /^docs\//,
  /^test\//,
  /^engine\/test\//,
  /^scripts\//,
  /^node_modules\//,
  /^\.git/,
  /\.md$/i,
  /^package(-lock)?\.json$/,
  /^build\.ps1$/,
];
const TEAM_ENTRIES = [
  'sidepanel/sidepanel.html',
  'background/service-worker.js',
];
const TEAM_ASSETS = [
  'icons/icon-16.png',
  'icons/icon-32.png',
  'icons/icon-48.png',
  'icons/icon-96.png',
  'icons/icon-128.png',
  'shared/report-form.json',
];
const ADVANCED = /^advanced\//;
const TEAM_DROPPED_HOSTS = ['https://api.notion.com/*'];

function walk(dir) {
  const files = [];
  for (const e of fs.readdirSync(dir, {withFileTypes: true})) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      files.push(...walk(p));
    } else {
      files.push(rel(p));
    }
  }
  return files;
}
function refsOf(file) {
  const text = fs.readFileSync(path.join(root, file), 'utf8'),
    dir = path.posix.dirname(file),
    found = [];
  const patterns = file.endsWith('.html')
    ? [
        /<script[^>]+src="([^"]+)"/g,
        /<link[^>]+href="([^"]+)"/g,
        /<img[^>]+src="([^"]+)"/g,
      ]
    : [
        /(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]/g,
        /import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g,
      ];
  for (const re of patterns) {
    for (const m of text.matchAll(re)) {
      if (/^(https?:|data:|#)/.test(m[1])) {
        continue;
      }
      found.push(
        path.posix.normalize(path.posix.join(dir, m[1].split(/[?#]/)[0]))
      );
    }
  }
  return found;
}
function copy(files, target) {
  fs.rmSync(target, {recursive: true, force: true});
  for (const f of files) {
    const dest = path.join(target, f);
    fs.mkdirSync(path.dirname(dest), {recursive: true});
    fs.copyFileSync(path.join(root, f), dest);
  }
}
const writeJson = (file, data) =>
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + '\n');

// ---- full ----
const all = walk(root).filter(f => !EXCLUDE_ALWAYS.some(re => re.test(f)));
copy(all, path.join(out, 'full'));
writeJson(path.join(out, 'full', 'manifest.json'), {
  ...manifest,
  name: manifest.name + ' (full)',
});
writeJson(path.join(out, 'full', 'build-info.json'), {
  edition: 'full',
  version: manifest.version,
  builtAt,
});

// ---- team: reachable files only ----
const problems = [],
  team = new Set(TEAM_ASSETS);
const queue = [...TEAM_ENTRIES];
while (queue.length) {
  const f = queue.shift();
  if (team.has(f) && !TEAM_ASSETS.includes(f)) {
    continue;
  }
  if (ADVANCED.test(f)) {
    continue;
  } // the side panel loads advanced/ only in the full build
  if (!fs.existsSync(path.join(root, f))) {
    problems.push('Missing file referenced: ' + f);
    continue;
  }
  team.add(f);
  if (/\.(m?js|html)$/.test(f)) {
    for (const r of refsOf(f)) {
      if (!team.has(r)) {
        queue.push(r);
      }
    }
  }
}
copy([...team], path.join(out, 'team'));
const teamManifest = structuredClone(manifest);
teamManifest.host_permissions = manifest.host_permissions.filter(
  h => !TEAM_DROPPED_HOSTS.includes(h)
);
writeJson(path.join(out, 'team', 'manifest.json'), teamManifest);
writeJson(path.join(out, 'team', 'build-info.json'), {
  edition: 'team',
  version: manifest.version,
  builtAt,
});

// ---- checks ----
const teamFiles = walk(path.join(out, 'team')).map(f =>
  f.replace(/^build\/team\//, '')
);
for (const f of teamFiles) {
  if (ADVANCED.test(f)) {
    problems.push('Advanced file in team build: ' + f);
  }
  if (/\.(m?js|html)$/.test(f)) {
    for (const r of refsOf(f)) {
      if (ADVANCED.test(r)) {
        continue;
      } // guarded dynamic import, edition check prevents loading
      if (!fs.existsSync(path.join(out, 'team', r))) {
        problems.push(`Team build: ${f} references missing ${r}`);
      }
    }
  }
}
for (const f of teamFiles.filter(f => /\.(m?js|html)$/.test(f))) {
  const text = fs.readFileSync(path.join(out, 'team', f), 'utf8');
  for (const marker of [
    'NotionConnector',
    'setToken(',
    'engine/browser-fill/workflow.html',
    'installAdvanced',
  ]) {
    if (
      text.includes(marker) &&
      !(f === 'sidepanel/sidepanel.mjs' && marker === 'installAdvanced')
    ) {
      problems.push(`Team build: ${f} contains advanced code (${marker})`);
    }
  }
}
// Full build: every relative import must resolve too.
const fullFiles = walk(path.join(out, 'full')).map(f =>
  f.replace(/^build\/full\//, '')
);
for (const f of fullFiles.filter(f => /\.(m?js|html)$/.test(f))) {
  for (const r of refsOf(path.posix.join('build', 'full', f)).map(r =>
    r.replace(/^build\/full\//, '')
  )) {
    if (!fs.existsSync(path.join(out, 'full', r))) {
      problems.push(`Full build: ${f} references missing ${r}`);
    }
  }
}
for (const f of [...manifest.host_permissions]) {
  if (
    TEAM_DROPPED_HOSTS.includes(f) &&
    teamManifest.host_permissions.includes(f)
  ) {
    problems.push('Team manifest kept ' + f);
  }
}

// ---- team zip to share (only if the team build passed its checks) ----
let zipName = null;
if (!problems.length) {
  zipName = `lesson-studio-team-${manifest.version}.zip`;
  const guide = fs
    .readFileSync(path.join(root, 'docs', 'INSTALL-team.txt'), 'utf8')
    .replaceAll('{VERSION}', manifest.version);
  const entries = [
    {
      name: 'How to install Lesson Studio.txt',
      data: Buffer.from(guide.replace(/\r?\n/g, '\r\n'), 'utf8'),
    },
    ...teamFiles.sort().map(f => ({
      name: 'lesson-studio/' + f,
      data: fs.readFileSync(path.join(out, 'team', f)),
    })),
  ];
  const zip = writeZip(entries);
  fs.writeFileSync(path.join(out, zipName), zip);
  const back = readZip(fs.readFileSync(path.join(out, zipName)));
  if (back.length !== entries.length) {
    problems.push('Team zip: wrong number of files.');
  }
  if (!back.some(e => e.name === 'lesson-studio/manifest.json')) {
    problems.push('Team zip: lesson-studio/manifest.json is missing.');
  }
  if (
    JSON.parse(back.find(e => e.name === 'lesson-studio/manifest.json').data)
      .version !== manifest.version
  ) {
    problems.push('Team zip: manifest version differs.');
  }
  for (const e of back) {
    if (e.name.includes('\\')) {
      problems.push('Team zip: backslash path ' + e.name);
    }
    if (/^lesson-studio\/advanced\//.test(e.name)) {
      problems.push('Team zip: advanced file ' + e.name);
    }
  }
  const info = JSON.parse(
    back.find(e => e.name === 'lesson-studio/build-info.json').data
  );
  if (info.edition !== 'team') {
    problems.push('Team zip: not the team edition.');
  }
}

// ---- Chrome Web Store zip: the team build alone, manifest.json at the root ----
// The store refuses a zip with files outside the manifest's folder, such as the team zip's install guide.
let storeZipName = null;
if (!problems.length) {
  storeZipName = `lesson-studio-chrome-store-${manifest.version}.zip`;
  const entries = teamFiles.sort().map(f => ({
    name: f,
    data: fs.readFileSync(path.join(out, 'team', f)),
  }));
  fs.writeFileSync(path.join(out, storeZipName), writeZip(entries));
  const back = readZip(fs.readFileSync(path.join(out, storeZipName)));
  const storeManifest = back.find(e => e.name === 'manifest.json');
  if (back.length !== entries.length) {
    problems.push('Store zip: wrong number of files.');
  }
  if (
    !storeManifest ||
    JSON.parse(storeManifest.data).version !== manifest.version
  ) {
    problems.push(
      'Store zip: manifest.json is not at the root, or its version differs.'
    );
  }
  for (const e of back) {
    if (e.name.includes('\\') || /^advanced\//.test(e.name)) {
      problems.push('Store zip: unexpected file ' + e.name);
    }
  }
  const storeInfo = back.find(e => e.name === 'build-info.json');
  if (!storeInfo || JSON.parse(storeInfo.data).edition !== 'team') {
    problems.push('Store zip: not the team edition.');
  }
}

// ---- privacy page must name this version (it's published with GitHub Pages and linked from the store) ----
{
  const privacyFile = path.join(root, 'docs', 'privacy', 'index.md');
  const stated = fs.existsSync(privacyFile)
    ? fs
        .readFileSync(privacyFile, 'utf8')
        .match(/Last updated [^(\n]*\(version (\d+\.\d+\.\d+)\)/)?.[1]
    : null;
  if (stated !== manifest.version) {
    problems.push(
      `Privacy page: docs/privacy/index.md says version ${stated || '(none)'}, but this is ${manifest.version}. ` +
        'Update its "Last updated" line, and its text if what Lesson Studio reads, stores or sends changed.'
    );
  }
}

// ---- full zip, for Julian and Angi only (Drive "Full" folder; never the Web Store) ----
let fullZipName = null;
if (!problems.length) {
  fullZipName = `lesson-studio-full-${manifest.version}.zip`;
  const fullDir = path.join(out, 'full');
  const entries = walk(fullDir)
    .map(f => f.replace(/^build\/full\//, ''))
    .sort()
    .map(f => ({
      name: 'full/' + f,
      data: fs.readFileSync(path.join(fullDir, f)),
    }));
  fs.writeFileSync(path.join(out, fullZipName), writeZip(entries));
  const back = readZip(fs.readFileSync(path.join(out, fullZipName)));
  if (back.length !== entries.length) {
    problems.push('Full zip: wrong number of files.');
  }
  if (back.some(e => e.name.includes('\\'))) {
    problems.push('Full zip: backslash path.');
  }
  const fullManifest = back.find(e => e.name === 'full/manifest.json');
  if (
    !fullManifest ||
    JSON.parse(fullManifest.data).version !== manifest.version
  ) {
    problems.push('Full zip: manifest missing or version differs.');
  }
  const fullInfo = back.find(e => e.name === 'full/build-info.json');
  if (!fullInfo || JSON.parse(fullInfo.data).edition !== 'full') {
    problems.push('Full zip: not the full edition.');
  }
}

// ---- Firefox builds: same files, Firefox manifest (sidebar instead of side panel, background script, gecko id) ----
const firefoxZips = [];
if (!problems.length) {
  for (const [edition, from, mf] of [
    ['team', 'team', teamManifest],
    ['full', 'full', {...manifest, name: manifest.name + ' (full)'}],
  ]) {
    const target = path.join(out, from + '-firefox');
    fs.rmSync(target, {recursive: true, force: true});
    fs.cpSync(path.join(out, from), target, {recursive: true});
    writeJson(
      path.join(target, 'manifest.json'),
      firefoxManifest(mf, {edition})
    );
    writeJson(path.join(target, 'build-info.json'), {
      edition,
      browser: 'firefox',
      version: manifest.version,
      builtAt,
    });
    if (edition === 'team') {
      // Firefox wants manifest.json at the zip root (for signing and about:debugging).
      const files = walk(target)
        .map(f => f.replace(/^build\/team-firefox\//, ''))
        .sort();
      const name = `lesson-studio-team-firefox-${manifest.version}.zip`;
      fs.writeFileSync(
        path.join(out, name),
        writeZip(
          files.map(f => ({
            name: f,
            data: fs.readFileSync(path.join(target, f)),
          }))
        )
      );
      const back = readZip(fs.readFileSync(path.join(out, name)));
      if (!back.some(e => e.name === 'manifest.json')) {
        problems.push('Firefox zip: manifest.json is not at the root.');
      }
      if (back.some(e => /^advanced\//.test(e.name))) {
        problems.push('Firefox zip: contains advanced files.');
      }
      firefoxZips.push(name);
    }
  }
}

console.log(`full: ${all.length + 2} files → build/full`);
console.log(`team: ${teamFiles.length} files → build/team`);
if (zipName) {
  console.log(`share: build/${zipName} (team build + install guide)`);
}
if (storeZipName) {
  console.log(
    `chrome web store: build/${storeZipName} (team build, manifest at the root)`
  );
}
if (fullZipName) {
  console.log(`full zip: build/${fullZipName} (Julian and Angi only)`);
}
if (firefoxZips.length) {
  console.log(
    `firefox: build/team-firefox, build/full-firefox, build/${firefoxZips[0]} (unsigned; sign before sharing)`
  );
}
if (problems.length) {
  console.error('\nBUILD CHECK FAILED:\n- ' + problems.join('\n- '));
  process.exit(1);
}
// Move zips from earlier versions into build/_ARCHIVE, so build/ only holds this version's files.
const archive = path.join(out, '_ARCHIVE');
const oldZips = fs
  .readdirSync(out)
  .filter(
    f =>
      /^lesson-studio-.+\.zip$/.test(f) &&
      !f.endsWith(`-${manifest.version}.zip`)
  );
if (oldZips.length) {
  fs.mkdirSync(archive, {recursive: true});
  for (const f of oldZips) {
    fs.rmSync(path.join(archive, f), {force: true});
    fs.renameSync(path.join(out, f), path.join(archive, f));
  }
  console.log(`archived ${oldZips.length} older zip(s) → build/_ARCHIVE`);
}
console.log(
  'Build checks passed: no broken imports in either build, and no advanced code in the team build.'
);
