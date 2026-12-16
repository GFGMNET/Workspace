// Working together (plan docs/plans/done/WORKING-TOGETHER.md): two apps, each with its own program folder and its own place
// for the pages, on one shared folder. The file workspace.yaml next to each program names the shared folder.
// Only in the Rust server (1.0.4), so everything here is skipped against the 0.x Node server.
'use strict';
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer } = require('./helpers');
const P = require('../paths');

const RUST = !!process.env.PW_SERVER_CMD;
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-together-'));
const servers = [];
after(async () => { for (const s of servers) await s.stop(); fs.rmSync(root, { recursive: true, force: true }); });

// A PC: a program folder (with workspace.yaml naming the shared folder) and this PC's own place for the pages.
function programFolder(name, shared) {
  const install = path.join(root, name, 'Workspace');
  for (const rel of [P.DEFAULT, P.EXAMPLES]) fs.cpSync(P.at(rel), path.join(install, ...rel.split('/')), { recursive: true });
  fs.mkdirSync(path.join(install, ...P.SCREENS.split('/')), { recursive: true }); fs.writeFileSync(path.join(install, ...P.SCREENS.split('/'), 'index.html'), '<!doctype html>');
  if (shared) fs.writeFileSync(path.join(install, 'workspace.yaml'), `# where the data folder is\ndata: "${shared.replace(/\\/g, '/')}"\n`);
  return install;
}
async function pc(name, shared, install = programFolder(name, shared)) {
  const s = await startServer({ examples: false, env: { WORKSPACE_DIR: '', PW_INSTALL: install, PW_LOCAL_DIR: path.join(root, name, 'local'), PW_USER: name } });
  servers.push(s); s.name = name; s.install = install;
  s.pages = (await s.api('GET', '/api/info')).body.root;
  return s;
}
const until = async (what, fn, ms = 20000) => {
  const end = Date.now() + ms; let last;
  for (;;) { try { last = await fn(); if (last) return last; } catch (e) { last = e.message; } if (Date.now() > end) assert.fail(`${what} — not within ${ms / 1000} s (last: ${JSON.stringify(last)})`); await new Promise(r => setTimeout(r, 300)); }
};
const walk = (d, b = d, o = []) => { if (!fs.existsSync(d)) return o; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, b, o); else o.push(path.relative(b, p).split(path.sep).join('/')); } return o.sort(); };
const page = async (s, slug, id) => { const r = await s.api('GET', `/api/projects/${slug}/f/wiki/items/${id}`); return r.status === 200 ? r.body.content : null; };

test('without workspace.yaml the app works as before: the data folder is where it was, nothing is shared', { skip: !RUST }, async () => {
  const s = await startServer({ examples: false }); servers.push(s);
  assert.deepEqual((await s.api('GET', '/api/together')).body, { on: false });
  assert.equal(path.resolve((await s.api('GET', '/api/info')).body.root), path.resolve(s.dir));
});

test('two PCs on one shared folder: projects, pages, changes to the same page and deleting arrive on the other PC', { skip: !RUST }, async () => {
  const shared = path.join(root, 'shared drive', 'team'); fs.mkdirSync(shared, { recursive: true });
  const anna = await pc('Anna', shared), mike = await pc('Mike', shared);
  const st = (await anna.api('GET', '/api/together')).body;
  assert.equal(st.on, true); assert.equal(st.user, 'Anna'); assert.equal(st.update, false);
  assert.ok(anna.pages.startsWith(path.join(root, 'Anna', 'local')) && anna.pages !== mike.pages, 'each PC keeps the pages in its own place');

  const p = (await anna.api('POST', '/api/projects', { body: { yaml: 'name: New game\nwiki:\ntasks:\n' } })).body.slug;
  assert.equal((await anna.api('POST', `/api/projects/${p}/f/wiki/items`, { body: { title: 'Story', content: 'one\ntwo\nthree\n' } })).status, 200);
  await until('Mike sees Anna\'s project and page', async () => (await page(mike, p, 'story')) === 'one\ntwo\nthree\n');
  assert.ok((await mike.api('GET', '/api/projects')).body.some(x => x.slug === p));

  // both change the same page in different places at the same time
  await Promise.all([
    anna.api('PUT', `/api/projects/${p}/f/wiki/items/story`, { body: { content: 'ONE by Anna\ntwo\nthree\n' } }),
    mike.api('PUT', `/api/projects/${p}/f/wiki/items/story`, { body: { content: 'one\ntwo\nTHREE by Mike\n' } }),
  ]);
  for (const s of [anna, mike]) await until(`${s.name} has both changes`, async () => (await page(s, p, 'story')) === 'ONE by Anna\ntwo\nTHREE by Mike\n');

  // a task (a record), and deleting a page
  assert.equal((await mike.api('POST', `/api/projects/${p}/f/tasks/items`, { body: { title: 'Build level', data: { title: 'Build level', status: 'To do' } } })).status, 200);
  await until('Anna sees Mike\'s task', async () => (await anna.api('GET', `/api/projects/${p}/f/tasks/items/build-level`)).status === 200);
  assert.equal((await mike.api('DELETE', `/api/projects/${p}/f/wiki/items/story`)).status, 200);
  await until('the page Mike deleted is gone for Anna', async () => (await page(anna, p, 'story')) === null);

  // the shared folder holds only change files, each PC's in its own folder; the app's own files are not there
  const files = walk(shared);
  assert.ok(files.length > 4 && files.every(f => /^changes\/[a-z0-9-]+\/(app\.json|\d{8}\.json|\d{8}-\d+\.bin)$/.test(f)), files.filter(f => !f.startsWith('changes/')).join(', '));
  assert.equal(new Set(files.map(f => f.split('/')[1])).size, 2);
  assert.ok(fs.existsSync(path.join(anna.pages, '.workspace.json')) && !files.some(f => f.includes('.workspace.json')));

  // the program folder copied to a third PC: it finds the same data, with nothing set on that PC
  const copy = path.join(root, 'Cem', 'Workspace'); fs.cpSync(anna.install, copy, { recursive: true });
  const cem = await pc('Cem', shared, copy);
  await until('the copied program has the project and the task', async () => (await cem.api('GET', `/api/projects/${p}/f/tasks/items/build-level`)).status === 200);
  assert.equal(await page(cem, p, 'story'), null);
});

test('a shared folder that already holds a data folder: its projects are taken over, once, and its files are left as they are', { skip: !RUST }, async () => {
  const shared = path.join(root, 'old share');
  const put = (rel, text) => { const f = path.join(shared, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
  put('projects/home-lab/project.yaml', 'name: Home lab\nwiki:\n'); put('projects/home-lab/wiki/home.md', '# Home\nWelcome.\n'); put('.secrets.json', '{}');
  const [dana, emil] = await Promise.all([pc('Dana', shared), pc('Emil', shared)]);      // both start at the same moment
  for (const s of [dana, emil]) await until(`${s.name} has the old project`, async () => (await page(s, 'home-lab', 'home')) === '# Home\nWelcome.\n');
  await dana.api('PUT', '/api/projects/home-lab/f/wiki/items/home', { body: { content: '# Home\nWelcome.\nA line by Dana.\n' } });
  await until('Emil has Dana\'s line, and the page once — not twice', async () => (await page(emil, 'home-lab', 'home')) === '# Home\nWelcome.\nA line by Dana.\n');
  assert.equal(fs.readFileSync(path.join(shared, 'projects/home-lab/wiki/home.md'), 'utf8'), '# Home\nWelcome.\n');
  assert.ok(!fs.existsSync(path.join(dana.pages, '.secrets.json')), 'secrets are not taken over from the shared folder');
});

test('a save of a page that was open while someone else changed it takes nothing away; the app knows who is changing a file', { skip: !RUST }, async () => {
  const shared = path.join(root, 'share three'); fs.mkdirSync(shared, { recursive: true });
  const anna = await pc('Anna3', shared), mike = await pc('Mike3', shared);
  const p = (await anna.api('POST', '/api/projects', { body: { yaml: 'name: Late saves\nwiki:\nfiles:\n' } })).body.slug;
  await anna.api('POST', `/api/projects/${p}/f/wiki/items`, { body: { title: 'Plan', content: 'one\ntwo\nthree\n' } });
  await anna.api('PUT', `/api/fs/file?scope=p/${p}&path=notes.txt&create=1`, { body: { content: 'alpha\nbeta\ngamma\n' } });
  await until('Mike has the page and the file', async () => (await page(mike, p, 'plan')) === 'one\ntwo\nthree\n' && (await mike.api('GET', `/api/fs/file?scope=p/${p}&path=notes.txt`)).body.content === 'alpha\nbeta\ngamma\n');
  // Anna opens both. While she has them open, Mike changes them.
  const openPage = await page(anna, p, 'plan'), openFile = (await anna.api('GET', `/api/fs/file?scope=p/${p}&path=notes.txt`)).body.content;
  await mike.api('PUT', `/api/projects/${p}/f/wiki/items/plan`, { body: { content: 'one\ntwo\nTHREE by Mike\n' } });
  await mike.api('PUT', `/api/fs/file?scope=p/${p}&path=notes.txt`, { body: { content: 'alpha\nbeta\nGAMMA by Mike\n' } });
  await until('Mike\'s changes are on Anna\'s PC', async () => (await page(anna, p, 'plan')) === 'one\ntwo\nTHREE by Mike\n' && (await anna.api('GET', `/api/fs/file?scope=p/${p}&path=notes.txt`)).body.content === 'alpha\nbeta\nGAMMA by Mike\n');
  assert.deepEqual((await anna.api('GET', `/api/together/who?scope=p/${p}&path=notes.txt`)).body.who, ['Mike3']);
  // Now Anna saves what she had open, with her own change (the screens send what the text was when it was opened).
  const saved = await anna.api('PUT', `/api/projects/${p}/f/wiki/items/plan`, { body: { content: openPage.replace('one', 'ONE by Anna'), base: openPage } });
  assert.equal(saved.body.content, 'ONE by Anna\ntwo\nTHREE by Mike\n');
  await anna.api('PUT', `/api/fs/file?scope=p/${p}&path=notes.txt`, { body: { content: openFile.replace('alpha', 'ALPHA by Anna'), base: openFile } });
  assert.ok(!(await anna.api('GET', `/api/together/who?scope=p/${p}&path=notes.txt`)).body.who.includes('Anna3'), 'your own changes never show you as the one who is changing the file');
  for (const s of [anna, mike]) await until(`${s.name}: both people's changes are in the page and in the file`, async () =>
    (await page(s, p, 'plan')) === 'ONE by Anna\ntwo\nTHREE by Mike\n' && (await s.api('GET', `/api/fs/file?scope=p/${p}&path=notes.txt`)).body.content === 'ALPHA by Anna\nbeta\nGAMMA by Mike\n');
});
