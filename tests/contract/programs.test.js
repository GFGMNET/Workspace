// MCPs from YAML files (plan MCP-YAML, 1.0.2): one file per MCP in data/mcp/ says how its MCP server is started or
// reached; a project uses one by naming it under its feature MCP. The six MCPs of 1.0.1 come with the app as files, and
// `programs:` of a 1.0.1 project (the old way, with the tick boxes under "Manage project") moves under the feature MCP.
// Only the Rust server (1.0) has this feature, so the tests are skipped against the 0.x Node server.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer, ROOT } = require('./helpers');

const RUST = !!process.env.PW_SERVER_CMD;
let s, log;
const calls = () => fs.readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l));
const chat = message => s.sse('POST', '/api/projects/test-2/f/chat/chat', { body: { message }, until: e => e.type === 'done' || e.type === 'error' });
const said = ev => ev.filter(e => e.type === 'text').map(e => e.delta).join('');
const yamlOf = slug => fs.readFileSync(path.join(s.dir, 'projects', slug, 'project.yaml'), 'utf8');
const mcpJson = slug => JSON.parse(fs.readFileSync(path.join(s.dir, 'projects', slug, '.mcp.json'), 'utf8')).mcpServers;
const cards = async slug => (await s.api('GET', `/api/projects/${slug}/f/mcp/items`)).body.items;
const card = (slug, name, data = {}) => s.api('POST', `/api/projects/${slug}/f/mcp/items`, { body: { title: name, data: { name, ...data } } });
const BLENDER = { type: 'stdio', command: 'uvx', args: ['blender-mcp'] };
const FILESYSTEM = { type: 'stdio', command: 'npx', args: ['-y', '@modelcontextprotocol/server-filesystem', '.'] };
// projects as 1.0.1 left them: they are in the data folder before the app starts
const OLD = {
  'old-one': 'name: Old one\n# made with 1.0.1\nwiki:\n  - Home\nprograms: [blender, godot]   # ticked under Manage\nchat:\n  permissions: ask\n',
  'old-two': 'name: Old two\nmcp:\n  - name: filesystem   # mine\n    transport: stdio\n    command: npx\n    args: [-y, "@modelcontextprotocol/server-filesystem", "."]\nprograms:\n  - Blender\n  - openscad\nchat:\n  permissions: ask\n',
};
before(async () => {
  if (!RUST) return;
  log = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pw-claude-')), 'calls.jsonl');
  s = await startServer({ env: { FAKE_CLAUDE_LOG: log }, setup: dir => {
    for (const [slug, yaml] of Object.entries(OLD)) { fs.mkdirSync(path.join(dir, 'projects', slug), { recursive: true }); fs.writeFileSync(path.join(dir, 'projects', slug, 'project.yaml'), yaml); }
  } });
});
after(() => s && s.stop());

test('the MCP files that come with the app are in data/mcp; programs: and its tick boxes are gone', { skip: !RUST }, async () => {
  // whatever is in app/starter/mcp/ — a new MCP file there needs no change to this test
  const shipped = fs.readdirSync(path.join(ROOT, 'app', 'starter', 'mcp')).filter(f => f.endsWith('.yaml')).sort();
  for (const f of ['blender.yaml', 'freecad.yaml', 'godot.yaml', 'openscad.yaml', 'unity.yaml', 'unreal.yaml']) assert.ok(shipped.includes(f), `${f} (one of the six of 1.0.1) comes with the app`);
  assert.deepEqual(fs.readdirSync(path.join(s.dir, 'mcp')).sort(), shipped);
  const p = (await s.api('GET', '/api/projects/test-2')).body;
  assert.equal(p.programs, undefined, 'no list of programs for tick boxes any more');
  assert.ok(!p.features.some(f => f.key === 'programs'));
  assert.notEqual((await s.api('PUT', '/api/projects/test-2/programs', { body: { programs: ['blender'] } })).status, 200);
  assert.ok(!/programs:/.test(yamlOf('test-2')));
});

test('a connection named like a file in data/mcp takes its information from there; only the named ones are used', { skip: !RUST }, async () => {
  assert.equal((await card('test-2', 'blender')).body.id, 'blender');
  assert.deepEqual(mcpJson('test-2').blender, BLENDER);
  assert.deepEqual(mcpJson('test-2').filesystem, FILESYSTEM, 'a connection filled in by hand stays as it is');
  assert.ok(!mcpJson('test-2').godot && !mcpJson('test-2').unity, 'only the named MCPs');
  const cs = await cards('test-2');
  const b = cs.find(c => c.id === 'blender');
  assert.equal(b.folder.name, 'Blender');
  assert.equal(b.folder.example, 'Build me a Medieval Tavern in Blender, use Low Poly');
  assert.deepEqual(b.folder.server, BLENDER);
  assert.equal(cs.find(c => c.id === 'filesystem').folder, undefined);
  const ev = await chat('hello');
  assert.ok(ev.some(e => e.type === 'done'));
  const c = calls().pop();
  assert.deepEqual(c.mcp.blender, BLENDER);
  assert.ok(c.mcp.filesystem && !c.mcp.godot);
  assert.match(c.prompt, /Blender \(through its MCP server; keep the \.blend files and exports in the folder blender\/ of this project\)/);
  assert.ok(fs.existsSync(path.join(s.dir, 'projects', 'test-2', 'blender')), 'folder for the results');
});

test('a new file in data/mcp is a new MCP without a new program or a restart; its key comes from the Secrets', { skip: !RUST }, async () => {
  fs.writeFileSync(path.join(s.dir, 'mcp', 'my-service.yaml'), 'name: My service\ntransport: http\nurl: https://example.com/mcp\nheaders:\n  Authorization: Bearer ${secret:my-service-token}\nkeep: the files it makes\nexample: Make me a report with My service\n');
  await s.api('PUT', '/api/secrets/my-service-token', { body: { value: 'very-secret-123' } });
  await card('test-2', 'my-service');
  assert.deepEqual(mcpJson('test-2')['my-service'], { type: 'http', url: 'https://example.com/mcp', headers: { Authorization: 'Bearer ${PW_SECRET_MY_SERVICE_TOKEN}' } });
  assert.ok(!fs.readFileSync(path.join(s.dir, 'projects', 'test-2', '.mcp.json'), 'utf8').includes('very-secret-123'), 'the key itself is not in .mcp.json');
  await chat('with a key');
  const c = calls().pop();
  assert.ok(c.env.includes('PW_SECRET_MY_SERVICE_TOKEN'));
  assert.match(c.prompt, /My service \(through its MCP server; keep the files it makes in the folder my-service\/ of this project\)/);
  // the card is there first, the file comes later: it is found the next time the cards are shown
  await card('test-2', 'late');
  assert.ok(!mcpJson('test-2').late);
  fs.writeFileSync(path.join(s.dir, 'mcp', 'late.yaml'), 'name: Late\ncommand: late-mcp\n');
  assert.equal((await cards('test-2')).find(c => c.id === 'late').folder.name, 'Late');
  assert.deepEqual(mcpJson('test-2').late, { type: 'stdio', command: 'late-mcp', args: [] });
});

test('what a connection says itself counts, not the file with its name', { skip: !RUST }, async () => {
  await card('test-2', 'unity', { transport: 'http', url: 'http://192.168.1.50:9000/mcp' });
  assert.deepEqual(mcpJson('test-2').unity, { type: 'http', url: 'http://192.168.1.50:9000/mcp' });
  assert.equal((await cards('test-2')).find(c => c.id === 'unity').folder, undefined);
});

test('a broken or incomplete file is left out, with a note in the chat', { skip: !RUST }, async () => {
  fs.writeFileSync(path.join(s.dir, 'mcp', 'broken.yaml'), 'a: 1\n  b: [\n- : :');
  fs.writeFileSync(path.join(s.dir, 'mcp', 'nothing.yaml'), 'name: Nothing\nkeep: nothing\n');
  await card('test-2', 'broken');
  await card('test-2', 'nothing');
  const ev = await chat('hello again');
  assert.ok(ev.some(e => e.type === 'done'));
  assert.match(said(ev), /"broken" in the MCP folder can't be read and is left out/);
  assert.match(said(ev), /"nothing" in the MCP folder is incomplete and is left out/);
  const c = calls().pop();
  assert.ok(!c.mcp.broken && !c.mcp.nothing);
  assert.deepEqual(c.mcp.blender, BLENDER, 'the others work');
  assert.equal((await s.api('GET', '/api/projects/test-2')).status, 200);
});

test('programs: of a 1.0.1 project moved under the feature MCP at the start; comments stay', { skip: !RUST }, async () => {
  const one = yamlOf('old-one');
  assert.ok(!/programs:/.test(one), 'programs: is gone');
  assert.match(one, /mcp:\s*\n\s*- blender\s*\n\s*- godot/);
  assert.ok(one.includes('# made with 1.0.1') && one.includes('wiki:\n  - Home\n'), 'everything else stays');
  const p1 = (await s.api('GET', '/api/projects/old-one')).body;
  assert.ok(!p1.error && p1.features.some(f => f.key === 'mcp' && !f.missing));
  assert.deepEqual(mcpJson('old-one'), { blender: BLENDER, godot: { type: 'stdio', command: 'uvx', args: ['godot-ai', 'attach'] } });
  // a project that already had its own connections: the names are added as new lines, nothing there is written again
  const two = yamlOf('old-two');
  assert.ok(!/programs:/.test(two), 'programs: is gone');
  assert.ok(two.includes('  - name: filesystem   # mine\n    transport: stdio\n    command: npx\n    args: [-y, "@modelcontextprotocol/server-filesystem", "."]\n  - blender\n  - openscad\n'), 'the part with the own connection is untouched, comment too');
  assert.deepEqual(mcpJson('old-two'), { blender: BLENDER, filesystem: FILESYSTEM, openscad: { type: 'stdio', command: 'uvx', args: ['openscad-mcp'] } });
});
