// Folders: the project says where a feature saves (plan docs/plans/done/FOLDERS.md, 1.0.3).
// `folder:` under a feature in project.yaml names its folder; features that name the same folder share it; without it a
// feature keeps the folder with its name. Files and Scripts use the project's own folder. The MCP and ComfyUI parts and the
// update of built-in features exist only in the Rust server (1.0), so those tests are skipped against the 0.x Node server.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer } = require('./helpers');

const RUST = !!process.env.PW_SERVER_CMD;
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const BIN = { 'Content-Type': 'application/octet-stream' };
let s, log;
const calls = () => fs.readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l));
const dirOf = slug => path.join(s.dir, 'projects', slug);
const ls = (slug, sub = '') => { try { return fs.readdirSync(path.join(dirOf(slug), sub)).sort(); } catch { return []; } };
const mk = async (name, yaml) => { const r = await s.api('POST', '/api/projects', { body: { name, yaml: `name: ${name}\n${yaml}` } }); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body.slug; };
const B = slug => `/api/projects/${slug}`;
before(async () => {
  log = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pw-claude-')), 'calls.jsonl');
  s = await startServer({ examples: false, env: { FAKE_CLAUDE_LOG: log } });
});
after(() => s && s.stop());

test('folder: in project.yaml names where a feature saves; the same folder is shared; without it as before', async () => {
  const p = await mk('Named', 'wiki:\n  folder: docs\nknowledge:\n  folder: docs\ntasks:\n  folder: work\ngallery:\n  folder: Media\ndiagrams: {}\n');
  assert.equal((await s.api('POST', `${B(p)}/f/wiki/items`, { body: { title: 'First page', content: 'hello' } })).status, 200);
  assert.equal((await s.api('POST', `${B(p)}/f/tasks/items`, { body: { title: 'First task', data: { title: 'First task', status: 'To do' } } })).status, 200);
  assert.equal((await s.api('POST', `${B(p)}/f/gallery/upload?folder=Album&filename=pic.png`, { body: PNG, headers: BIN })).status, 200);
  assert.ok(ls(p, 'docs').includes('first-page.md')); assert.ok(ls(p, 'work').includes('first-task.yaml')); assert.ok(ls(p, 'Media/Album').includes('pic.png'));
  assert.ok(!['wiki', 'knowledge', 'tasks', 'gallery'].some(x => ls(p).includes(x)), 'no folder with the feature\'s own name: ' + ls(p).join());
  assert.ok(ls(p).includes('diagrams'), 'a feature without folder: keeps the folder with its name');
  const kn = (await s.api('GET', `${B(p)}/f/knowledge/items`)).body;
  assert.ok((kn.items || kn).some(i => i.title === 'First page'), 'two features with the same folder see the same entries');
});

test('Files and Scripts use the project\'s own folder; a project can still name another one', async () => {
  const p = await mk('Root', 'files: {}\nscripts: {}\nwiki:\n  - Home\n');
  assert.ok(!ls(p).includes('files') && !ls(p).includes('scripts'), ls(p).join());
  assert.equal((await s.api('POST', `${B(p)}/f/files/upload?filename=report.txt`, { body: Buffer.from('hello'), headers: BIN })).status, 200);
  assert.equal((await s.api('POST', `${B(p)}/f/scripts/upload?filename=backup.ps1`, { body: Buffer.from('Write-Host hi'), headers: BIN })).status, 200);
  assert.ok(ls(p).includes('report.txt') && ls(p).includes('backup.ps1'));
  const fl = (await s.api('GET', `${B(p)}/f/files/items`)).body;
  assert.ok(fl.files.some(x => x.name === 'report.txt') && fl.folders.some(x => x.id === 'wiki'));
  const raw = await s.api('GET', `/files/${p}/${fl.files.find(x => x.name === 'report.txt').path}`, { raw: true });
  assert.equal(raw.status, 200); assert.equal(raw.buf.toString(), 'hello');
  const own = await mk('Own place', 'files:\n  folder: Papers\n');
  await s.api('POST', `${B(own)}/f/files/upload?filename=a.txt`, { body: Buffer.from('a'), headers: BIN });
  assert.ok(ls(own, 'Papers').includes('a.txt') && !ls(own).includes('a.txt'));
});

test('a template with content from a project whose Files use the root folder: the files, never the chats, hidden entries or project.yaml', async () => {
  const p = await mk('Root template', 'files: {}\nwiki:\n  - Home\nchat: {}\n');
  const chatFolder = (await s.api('GET', B(p))).body.features.find(f => f.key === 'chat').def.folder;
  for (const [rel, text] of [['notes.txt', 'mine'], [`${chatFolder}/talk.json`, '{}'], ['.trash/old.txt', 'x'], ['.mcp.json', '{}'], ['sub/deep.txt', 'deep']]) { fs.mkdirSync(path.dirname(path.join(dirOf(p), rel)), { recursive: true }); fs.writeFileSync(path.join(dirOf(p), rel), text); }
  const t = await s.api('POST', `${B(p)}/template`, { body: { name: 'Root tpl', description: 'd', content: true } });
  assert.equal(t.status, 200, JSON.stringify(t.body));
  const td = path.join(s.dir, 'templates', t.body.id); const got = fs.readdirSync(td).sort();
  assert.ok(got.includes('notes.txt') && got.includes('sub') && got.includes('wiki'), got.join());
  assert.ok(!got.includes(chatFolder) && !got.includes('.trash') && !got.includes('.mcp.json'), 'chats and hidden entries are never copied: ' + got.join());
  assert.equal(fs.readFileSync(path.join(td, 'project.yaml'), 'utf8'), t.body.yaml, 'project.yaml is the one of the template');
});

test('an MCP saves in the folder its entry names in project.yaml; without it in a folder with its name', { skip: !RUST }, async () => {
  const p = await mk('Mcp', 'gallery:\n  folder: Media\nmcp:\n  - name: blender\n    folder: Media\n  - godot\nchat:\n  permissions: ask\n');
  const chat = message => s.sse('POST', `${B(p)}/f/chat/chat`, { body: { message }, until: e => e.type === 'done' || e.type === 'error' });
  await chat('hello');
  let c = calls().pop();
  assert.match(c.prompt, /Blender \(through its MCP server; keep [^)]* in the folder Media\/ of this project\)/);
  assert.match(c.prompt, /Godot \(through its MCP server; keep [^)]* in the folder godot\/ of this project\)/);
  assert.ok(ls(p).includes('Media') && ls(p).includes('godot') && !ls(p).includes('blender'), ls(p).join());
  const y = fs.readFileSync(path.join(dirOf(p), 'project.yaml'), 'utf8');
  assert.equal((await s.api('PUT', `${B(p)}/yaml`, { body: { yaml: y.replace(/^  - godot\s*$/m, '  - name: godot\n    folder: Media') } })).status, 200);
  await chat('again');
  c = calls().pop();
  assert.match(c.prompt, /Godot \(through its MCP server; keep [^)]* in the folder Media\/ of this project\)/, 'a folder: added later is used');
  const out = await mk('Mcp out', 'mcp:\n  - name: blender\n    folder: ../../outside\nchat:\n  permissions: ask\n');
  await s.sse('POST', `${B(out)}/f/chat/chat`, { body: { message: 'hi' }, until: e => e.type === 'done' || e.type === 'error' });
  assert.ok(!fs.existsSync(path.join(s.dir, 'outside')) && ls(out).includes('blender'), 'a folder outside the project is refused');
});

test('ComfyUI saves in the folder project.yaml names; without it as before (the Gallery\'s album KI_Pictures)', { skip: !RUST }, async () => {
  const p = await mk('Comfy named', 'gallery:\n  folder: Media\ncomfyui:\n  folder: Media\n  url: http://127.0.0.1:9\n');
  fs.mkdirSync(path.join(dirOf(p), 'Media'), { recursive: true }); fs.writeFileSync(path.join(dirOf(p), 'Media', 'made.png'), PNG);
  const r = (await s.api('GET', `${B(p)}/f/comfyui/comfyui/results`)).body;
  assert.equal(r.in, 'Media'); assert.deepEqual(r.results.map(x => x.path), ['Media/made.png']);
  assert.ok(!ls(p, 'Media').includes('KI_Pictures'));
  const d = await mk('Comfy plain', 'gallery: {}\ncomfyui:\n  url: http://127.0.0.1:9\n');
  await s.api('GET', `${B(d)}/f/comfyui/comfyui/results`);
  assert.ok(ls(d, 'gallery').includes('KI_Pictures'));
});

test('a new project gets a folder for every feature that saves files in it — and none for issues and tickets, which live on their servers', { skip: !RUST }, async () => {
  const keys = fs.readdirSync(path.join(__dirname, '..', '..', 'app', 'starter', 'features')).map(f => f.replace(/\.ya?ml$/, '')).sort();
  const p = await mk('Every feature', keys.map(k => `${k}:\n`).join(''));
  const dirs = fs.readdirSync(dirOf(p), { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name).sort();
  assert.deepEqual(dirs, ['.version-control', 'calendar', 'chats', 'comfyui', 'contacts', 'devices', 'diagrams', 'gallery', 'knowledge', 'map', 'mcp', 'skills', 'tasks', 'team', 'wiki']);
  assert.ok(!dirs.includes('ticketsystem') && !dirs.includes('issue'));
});
