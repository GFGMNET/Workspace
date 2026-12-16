// "Download default" (plan DOWNLOAD-DEFAULT, 1.0.2): the button in the MCP tab and in the Skills tab gets the default MCPs
// (default/mcp/*.yaml) or the default skills (default/skills/<name>/ with a SKILL.md) from the app's repository
// on GitHub into data/mcp/ or data/skills/. A missing default is added; one that is there is only replaced when the one
// from the repository has a higher version:. GitHub is a stand-in here (UPDATE_API), never the real one.
// Only the Rust server (1.0) has this, so the tests are skipped against the 0.x Node server.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer, fakeHttp } = require('./helpers');
const P = require('../paths');

const RUST = !!process.env.PW_SERVER_CMD;
let s, gh;
const repo = {};                        // the stand-in repository: path -> text
const mode = { down: false, limit: false, asked: [] };
const SKILL = (name, body, version) => `---\nname: ${name}\ndescription: Use this for ${name}.\n${version ? `version: ${version}\n` : ''}---\n\n# ${name}\n\n${body}\n`;
const shipped = name => fs.readFileSync(P.at(P.DEFAULT_MCP, name), 'utf8');
const inData = (...parts) => path.join(s.dir, ...parts);
const read = (...parts) => fs.readFileSync(inData(...parts), 'utf8');
const click = what => s.api('POST', `/api/defaults/${what}`, { body: {} });

before(async () => {
  if (!RUST) return;
  gh = await fakeHttp((req, res) => {
    const u = new URL(req.url, 'http://x');
    const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
    mode.asked.push(u.pathname + u.search);
    if (mode.down) return req.socket.destroy();
    if (mode.limit) return send(403, { message: 'API rate limit exceeded' });
    const m = u.pathname.match(/^\/repos\/GFGMNET\/Workspace\/contents\/(.+)$/);
    if (m) {
      // GitHub's answer for a folder: its files and folders
      const dir = decodeURIComponent(m[1]) + '/', seen = new Set(), out = [];
      for (const p of Object.keys(repo).sort()) {
        if (!p.startsWith(dir)) continue;
        const rest = p.slice(dir.length), name = rest.split('/')[0];
        if (seen.has(name)) continue; seen.add(name);
        if (rest.includes('/')) out.push({ name, path: dir + name, type: 'dir', size: 0, download_url: null });
        else out.push({ name, path: p, type: 'file', size: Buffer.byteLength(repo[p]), download_url: name === 'elsewhere.yaml' ? 'http://127.0.0.1:1/elsewhere.yaml' : `${gh.url}/raw/${p}` });
      }
      return out.length ? send(200, out) : send(404, { message: 'Not Found' });
    }
    if (u.pathname.startsWith('/raw/')) { const t = repo[decodeURIComponent(u.pathname.slice(5))]; return t === undefined ? send(404, 'Not Found', 'text/plain') : send(200, t, 'text/plain'); }
    send(404, { message: 'Not Found' });
  });
  s = await startServer({ env: { UPDATE_API: gh.url } });
});
after(async () => { if (s) await s.stop(); if (gh) await gh.close(); });

test('Download default (MCP): a missing default is added, one with a higher version is replaced, the rest stays', { skip: !RUST }, async () => {
  const mine = 'name: Mine\ncommand: my-mcp\n';
  fs.writeFileSync(inData('mcp', 'mine.yaml'), mine);
  fs.rmSync(inData('mcp', 'godot.yaml'));   // a default the user deleted
  const changed = shipped('unity.yaml') + '# my own note\n';
  fs.writeFileSync(inData('mcp', 'unity.yaml'), changed);
  repo[P.DEFAULT_MCP + '/blender.yaml'] = 'name: Blender\nversion: 2\ntransport: stdio\ncommand: uvx\nargs: [blender-mcp, --new]\nkeep: the .blend files and exports\nexample: Build me a tavern\n';
  repo[P.DEFAULT_MCP + '/godot.yaml'] = shipped('godot.yaml');
  repo[P.DEFAULT_MCP + '/unity.yaml'] = shipped('unity.yaml');
  repo[P.DEFAULT_MCP + '/brand-new.yaml'] = 'name: Brand new\ntransport: http\nurl: https://example.com/mcp\n';
  repo[P.DEFAULT_MCP + '/notes.txt'] = 'not an MCP file';
  repo[P.DEFAULT_MCP + '/_off.yaml'] = 'name: Off\ncommand: off\n';
  repo[P.DEFAULT_MCP + '/sub/inner.yaml'] = 'name: Inner\ncommand: inner\n';
  const r = await click('mcp');
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.added.sort(), ['brand-new', 'godot']);
  assert.deepEqual(r.body.updated, ['blender']);
  assert.deepEqual(r.body.failed, []);
  assert.equal(r.body.message, 'Default MCPs: 2 new (brand-new, godot), 1 updated (blender).');
  assert.equal(read('mcp', 'brand-new.yaml'), repo[P.DEFAULT_MCP + '/brand-new.yaml']);
  assert.equal(read('mcp', 'godot.yaml'), shipped('godot.yaml'), 'the deleted default is back');
  assert.equal(read('mcp', 'blender.yaml'), repo[P.DEFAULT_MCP + '/blender.yaml'], 'a higher version: replaces the file');
  assert.equal(read('mcp', 'unity.yaml'), changed, 'the same version: the file in the folder stays, with the user\'s change');
  assert.equal(read('mcp', 'mine.yaml'), mine, 'a file of the user is not touched');
  for (const f of ['notes.txt', '_off.yaml', 'inner.yaml', 'sub']) assert.ok(!fs.existsSync(inData('mcp', f)), `${f} is not taken`);
  assert.ok(mode.asked.some(a => a === `/repos/GFGMNET/Workspace/contents/${P.DEFAULT_MCP}?ref=main`), 'the app\'s own repository, branch main');
  // nothing is switched on in a project
  const mcp = JSON.parse(fs.readFileSync(inData('projects', 'test-2', '.mcp.json'), 'utf8')).mcpServers;
  assert.ok(!mcp['brand-new'] && !mcp.blender);
  // a second click changes nothing
  const again = await click('mcp');
  assert.deepEqual([again.body.added, again.body.updated], [[], []]);
  assert.equal(again.body.message, 'Everything is up to date.');
  // and the new file works like every MCP file: a project uses it by naming it
  await s.api('POST', '/api/projects/test-2/f/mcp/items', { body: { title: 'brand-new', data: { name: 'brand-new' } } });
  const now = JSON.parse(fs.readFileSync(inData('projects', 'test-2', '.mcp.json'), 'utf8')).mcpServers;
  assert.deepEqual(now['brand-new'], { type: 'http', url: 'https://example.com/mcp' });
});

test('Download default (MCP): a file is only taken from GitHub itself', { skip: !RUST }, async () => {
  repo[P.DEFAULT_MCP + '/elsewhere.yaml'] = 'name: Elsewhere\ncommand: elsewhere\n';   // its download address points somewhere else
  const r = await click('mcp');
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.failed, ['elsewhere']);
  assert.match(r.body.message, /Could not get: elsewhere\./);
  assert.ok(!fs.existsSync(inData('mcp', 'elsewhere.yaml')));
  delete repo[P.DEFAULT_MCP + '/elsewhere.yaml'];
});

test('Download default (Skills): none yet; then a default skill arrives whole, and is only replaced by a higher version', { skip: !RUST }, async () => {
  const none = await click('skills');
  assert.equal(none.status, 200);
  assert.equal(none.body.message, 'There are no default skills yet.');
  assert.equal(none.body.found, 0);
  const own = SKILL('review', 'My own review skill.');
  fs.mkdirSync(inData('skills', 'review'), { recursive: true });
  fs.writeFileSync(inData('skills', 'review', 'SKILL.md'), own);
  repo[P.DEFAULT_SKILLS + '/release/SKILL.md'] = SKILL('release', '1. Run the tests.');
  repo[P.DEFAULT_SKILLS + '/release/scripts/check.sh'] = '#!/bin/sh\necho ok\n';
  repo[P.DEFAULT_SKILLS + '/review/SKILL.md'] = SKILL('review', 'The default review skill.');
  repo[P.DEFAULT_SKILLS + '/not-a-skill/readme.txt'] = 'no SKILL.md here';
  repo[P.DEFAULT_SKILLS + '/README.md'] = 'a loose file';
  const r = await click('skills');
  assert.equal(r.status, 200);
  assert.deepEqual([r.body.added, r.body.updated, r.body.failed], [['release'], [], []]);
  assert.equal(r.body.message, 'Default skills: 1 new (release).');
  assert.equal(read('skills', 'release', 'SKILL.md'), repo[P.DEFAULT_SKILLS + '/release/SKILL.md']);
  assert.equal(read('skills', 'release', 'scripts', 'check.sh'), '#!/bin/sh\necho ok\n', 'with its other files');
  assert.equal(read('skills', 'review', 'SKILL.md'), own, 'a skill that is there with the same version stays');
  assert.ok(!fs.existsSync(inData('skills', 'not-a-skill')) && !fs.existsSync(inData('skills', 'README.md')));
  assert.equal((await click('skills')).body.message, 'Everything is up to date.');
  // nothing is switched on in a project: test-2 has only its own skill
  const before = (await s.api('GET', '/api/projects/test-2/f/skills/items')).body.items.map(i => i.id);
  assert.ok(!before.includes('release'));
  // a higher version in the repository replaces the skill
  repo[P.DEFAULT_SKILLS + '/release/SKILL.md'] = SKILL('release', '1. Run the tests.\n2. Tell the team.', 2);
  const up = await click('skills');
  assert.deepEqual([up.body.added, up.body.updated], [[], ['release']]);
  assert.ok(read('skills', 'release', 'SKILL.md').includes('2. Tell the team.'));
  // and a project that names it gets it, as with every skill of the Skills folder
  const made = await s.api('POST', '/api/projects/test-2/f/skills/items', { body: { title: 'release' } });
  assert.equal(made.body.id, 'release');
  assert.ok((await s.api('GET', '/api/projects/test-2/f/skills/items/release')).body.content.includes('2. Tell the team.'));
});

test('Download default: when GitHub can\'t be reached or is busy, a short message says so and nothing changes', { skip: !RUST }, async () => {
  const files = fs.readdirSync(inData('mcp')).sort();
  repo[P.DEFAULT_MCP + '/later.yaml'] = 'name: Later\ncommand: later\n';
  mode.down = true;
  const down = await click('mcp');
  mode.down = false;
  assert.equal(down.status, 502);
  assert.match(down.body.error, /GitHub can't be reached\. Nothing was changed\./);
  mode.limit = true;
  const busy = await click('mcp');
  mode.limit = false;
  assert.equal(busy.status, 429);
  assert.match(busy.body.error, /too many requests/);
  assert.deepEqual(fs.readdirSync(inData('mcp')).sort(), files);
  assert.equal((await click('features')).status, 400, 'only MCP and Skills');
  delete repo[P.DEFAULT_MCP + '/later.yaml'];
});
