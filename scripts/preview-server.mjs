// Local preview of a built side panel with a stubbed chrome.* API (no real tabs, saves or reports).
// Usage: node scripts/preview-server.mjs [team|full] [port] [--empty] [--sample]
//   --sample  seeds the made-up lesson in scripts/store-shots/sample-lesson.json (no real course content) and
//             serves the store screenshot frames at /__store/ (see scripts/store-shots/README.md).
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const edition = process.argv[2] || 'team',
  port = Number(process.argv[3] || 5178);
const base = path.join(root, 'build', edition);
const types = {
  '.html': 'text/html',
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
};
const sample = process.argv.includes('--sample');
const shots = path.join(root, 'scripts', 'store-shots');
const fixture = JSON.parse(
  fs.readFileSync(
    sample
      ? path.join(shots, 'sample-lesson.json')
      : path.join(root, 'engine', 'dist', 'fixture.json'),
    'utf8'
  )
);
const label = kind => (sample ? fixture.title : `${fixture.title} (${kind})`);
const seed = {
  teamImports: {
    slides: {
      item: {
        kind: 'slides',
        title: fixture.title,
        slides: fixture.slides,
        warnings: [],
      },
      name: label('preview deck'),
      count: fixture.slides.length,
      url: sample
        ? fixture.deckUrl
        : 'https://docs.google.com/presentation/d/preview/edit',
    },
    brief: {
      item: {
        kind: 'brief',
        title: fixture.title,
        fields: {
          teacherOverview: fixture.teacherOverview,
          studentOverview: fixture.studentOverview,
          objectives: fixture.objectives,
          preparation: fixture.preparation,
          purpose: fixture.purpose || '',
          vocabulary: fixture.vocabulary || [],
          resources: fixture.resources || [],
        },
        warnings: [],
      },
      name: label('preview Notion page'),
      url: sample
        ? 'https://www.notion.so/sample/Planning-a-School-Garden-0123456789abcdef0123456789abcdef'
        : 'https://www.notion.so/preview',
    },
  },
};
const version = sample
  ? JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'))
      .version
  : 'preview';
// ?shot=import leaves the Notion page unimported and reports it open in another tab (store screenshot 1).
const openTabs = sample
  ? {
      import: [
        {
          id: 3,
          active: false,
          lastAccessed: 2,
          title: 'Planning a School Garden',
          url: 'https://www.notion.so/sample/Planning-a-School-Garden-0123456789abcdef0123456789abcdef',
        },
      ],
    }
  : {};
const stub = `
const shot=new URLSearchParams(location.search).get('shot')||'';
const mem=${JSON.stringify(process.argv.includes('--empty') ? {} : seed)};const sess={};
if(shot==='import'&&mem.teamImports)delete mem.teamImports.brief;
const openTabs=${JSON.stringify(openTabs)};
const area=store=>({get:async k=>{if(k==null)return {...store};const keys=Array.isArray(k)?k:typeof k==='string'?[k]:Object.keys(k);return Object.fromEntries(keys.filter(x=>x in store).map(x=>[x,store[x]]));},set:async o=>{Object.assign(store,structuredClone(o));},remove:async k=>{for(const x of [].concat(k))delete store[x];}});
const ev=()=>({addListener(){}});
window.chrome={runtime:{getManifest:()=>({version:${JSON.stringify(version)}}),getURL:p=>'/'+p,id:'preview'},
 storage:{local:area(mem),session:area(sess)},
 tabs:{query:async()=>${sample ? 'openTabs[shot]||[]' : `[{id:2,active:false,lastAccessed:1,title:'AI Lab (open deck in another tab)',url:'https://docs.google.com/presentation/d/preview-deck-0000/edit#slide=id.p1'}]`},update:async(id)=>({id,active:true}),create:async o=>{console.log('[preview] would open',o.url);return {id:1};},get:async()=>({}),onUpdated:ev(),onActivated:ev()},
 scripting:{executeScript:async()=>{throw new Error('Preview only: no real tabs.');}}};
`;
http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/') {
      return res.writeHead(302, {location: '/sidepanel/sidepanel.html'}).end();
    }
    if (url.pathname === '/__chrome-stub.js') {
      return res.writeHead(200, {'content-type': 'text/javascript'}).end(stub);
    }
    const fromShots = sample && url.pathname.startsWith('/__store/'),
      dir = fromShots ? shots : base;
    const file = path.join(
      dir,
      decodeURIComponent(
        fromShots ? url.pathname.slice('/__store'.length) : url.pathname
      )
    );
    if (
      !file.startsWith(dir) ||
      !fs.existsSync(file) ||
      fs.statSync(file).isDirectory()
    ) {
      return res.writeHead(404).end('Not found');
    }
    let body = fs.readFileSync(file);
    if (file.endsWith('sidepanel.html')) {
      body = String(body).replace(
        '<script type="module"',
        '<script src="/__chrome-stub.js"></script>\n<script type="module"'
      );
    }
    res
      .writeHead(200, {
        'content-type': types[path.extname(file)] || 'application/octet-stream',
        'cache-control': 'no-store',
      })
      .end(body);
  })
  .listen(port, () =>
    console.log(`Preview (${edition}) at http://localhost:${port}/`)
  );
