// Checks for the plan "MCPs for programs: from YAML files" (1.0.2, docs/plans/done/MCP-YAML.md), point 3 — with the app server
// (PW_SERVER_CMD = 1.0, else 0.x), the app's own YAML reader (PW_YAML_CMD = 1.0, else 0.x) and a data folder like a real one.
//  1) a new MCP is a new YAML file in data/mcp/: it is found while the app runs (no new program, no restart), and the folder
//     doesn't disturb the app
//  2) the six MCPs of today as files give exactly what the app holds for them today (1.0: compared with what the app really
//     passes to the Claude CLI for `programs:`; 0.x has no `programs:`, there only with the list from the plan)
//  3) a project with the feature MCP uses an MCP from the folder by its name; only the named ones; a connection filled in by
//     hand stays exactly as the app writes it today, and counts when a file with the same name exists
//  4) projects with `programs:` keep working: the names move under the feature MCP; everything else in project.yaml keeps
//     its meaning and all comments stay — also the comments inside an existing mcp: part, because the names are added as
//     new lines there (the app's usual way of changing project.yaml would rewrite that part and lose its comments)
//  5) built-in files: a missing one is added, an existing one is only replaced on a higher `version:`
//  6) a key from the Secrets: ${secret:name} never lands in .mcp.json, the chat gets it as a variable
//  7) a broken or incomplete file is left out, with a note
// readFolder, serverEntry, mcpJson, moveProgramsUnderMcp, addLinesUnderMcp and installBuiltins are the check's prototype of
// the app's logic.
// Usage: node docs/plans/checks/mcp-yaml-check.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync } = require('child_process');
const { startServer, ROOT } = require('../../../tests/contract/helpers.js');
let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const sortKeys = v => Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, sortKeys(v[k])])) : v;
const same = (a, b) => JSON.stringify(sortKeys(a)) === JSON.stringify(sortKeys(b));
const RUST = !!process.env.PW_SERVER_CMD;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-mcp-yaml-'));

// the app's YAML reader as a command (the same one the YAML corpus tests)
const YAML_CMD = process.env.PW_YAML_CMD || `"${process.execPath}" "${path.join(ROOT, 'tools', 'yaml-cli.js')}"`;
const yamlParse = file => JSON.parse(execSync(`${YAML_CMD} parse "${file}"`, { encoding: 'utf8' }));
// For changing a file the keys must come in the file's own order. The command sorts them (for the corpus), and the 0.x way of
// changing a file takes another order for a change — so with 0.x the reader is asked directly. 1.0 doesn't mind the order.
const yamlRead = file => process.env.PW_YAML_CMD ? yamlParse(file).value : require(path.join(ROOT, 'app', 'lib', 'yaml.js')).parse(fs.readFileSync(file, 'utf8'));
const yamlUpdate = (file, data) => {
  const j = path.join(tmp, 'data.json'); fs.writeFileSync(j, JSON.stringify(data));
  return execSync(`${YAML_CMD} update "${file}" "${j}"`, { encoding: 'utf8' });
};

// the six MCPs of today as the files that would come with the app (plan 8b)
const FILES = {
  blender: 'name: Blender\ntransport: stdio\ncommand: uvx\nargs: [blender-mcp]\nkeep: the .blend files and exports\nexample: Build me a Medieval Tavern in Blender, use Low Poly\n',
  unity: 'name: Unity\ntransport: http\nurl: http://localhost:8080/mcp\nkeep: the Unity project\nexample: Build me a small medieval village scene in Unity, use Low Poly\n',
  unreal: 'name: Unreal\ntransport: http\nurl: http://127.0.0.1:8000/mcp\nkeep: the Unreal project\nexample: Build me a medieval market square in Unreal, use Low Poly\n',
  godot: 'name: Godot\ntransport: stdio\ncommand: uvx\nargs: [godot-ai, attach]\nkeep: the Godot project\nexample: Build me a small medieval village level in Godot, use Low Poly\n',
  openscad: 'name: OpenSCAD\ntransport: stdio\ncommand: uvx\nargs: [openscad-mcp]\nkeep: the .scad models and STL files\nexample: Build me a wall bracket for a 30 mm pipe in OpenSCAD, ready for 3D printing\n',
  freecad: 'name: FreeCAD\ntransport: stdio\ncommand: freecad-mcp\nenv:\n  FREECAD_MODE: xmlrpc\nkeep: the FreeCAD files (.FCStd) and exports\nexample: Build me a mounting plate 80×40 mm with four M4 holes in FreeCAD and export it as STL\n',
};
const MY_SERVICE = 'name: My service\ntransport: http\nurl: https://example.com/mcp\nheaders:\n  Authorization: Bearer ${secret:my-service-token}\nkeep: the files it makes\nexample: Make me a report with My service\n';
// what the app (1.0.1) holds for the six in its fixed list: rust/crates/pw-core/src/programs.rs
const TODAY = {
  blender: { name: 'Blender', keep: 'the .blend files and exports', server: { type: 'stdio', command: 'uvx', args: ['blender-mcp'] } },
  unity: { name: 'Unity', keep: 'the Unity project', server: { type: 'http', url: 'http://localhost:8080/mcp' } },
  unreal: { name: 'Unreal', keep: 'the Unreal project', server: { type: 'http', url: 'http://127.0.0.1:8000/mcp' } },
  godot: { name: 'Godot', keep: 'the Godot project', server: { type: 'stdio', command: 'uvx', args: ['godot-ai', 'attach'] } },
  openscad: { name: 'OpenSCAD', keep: 'the .scad models and STL files', server: { type: 'stdio', command: 'uvx', args: ['openscad-mcp'] } },
  freecad: { name: 'FreeCAD', keep: 'the FreeCAD files (.FCStd) and exports', server: { type: 'stdio', command: 'freecad-mcp', args: [], env: { FREECAD_MODE: 'xmlrpc' } } },
};

// ---------- the check's prototype of the app's logic ----------
const str = v => v === undefined || v === null ? '' : String(v);
const slug = s => str(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
// How an MCP server is started or reached, from a file or a card: the rules the feature MCP has today for .mcp.json.
function serverEntry(r) {
  const has = k => r[k] !== undefined && r[k] !== null;
  const transport = str(r.transport || r.type) || (has('url') ? 'http' : has('command') ? 'stdio' : '');
  const s = {};
  if (transport === 'stdio' && has('command')) {
    s.type = 'stdio'; s.command = str(r.command);
    s.args = Array.isArray(r.args) ? r.args.map(str) : has('args') ? str(r.args).split(/\s+/).filter(Boolean) : [];
  } else if ((transport === 'http' || transport === 'sse') && has('url')) {
    s.type = transport; s.url = str(r.url);
    if (r.headers && typeof r.headers === 'object' && !Array.isArray(r.headers)) s.headers = r.headers;
  } else return null;
  if (r.env && typeof r.env === 'object' && !Array.isArray(r.env) && Object.keys(r.env).length) s.env = r.env;
  return s;
}
// The MCP folder: every data/mcp/<name>.yaml, read with the app's YAML reader. A broken or incomplete file is left out, with a note.
function readFolder(dataDir) {
  const dir = path.join(dataDir, 'mcp'); const mcps = {}; const notes = [];
  for (const f of fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.yaml')).sort() : []) {
    const key = f.replace(/\.yaml$/, '');
    let r; try { r = yamlParse(path.join(dir, f)); } catch { r = { error: true }; }
    const d = r.value;
    if (r.error || !d || typeof d !== 'object' || Array.isArray(d)) { notes.push(`"${key}" in the MCP folder can't be read and is left out`); continue; }
    const server = serverEntry(d);
    if (!str(d.name).trim() || !server) { notes.push(`"${key}" in the MCP folder is incomplete and is left out`); continue; }
    mcps[key] = { name: str(d.name), server, keep: str(d.keep), example: str(d.example), version: Number(d.version) || 1 };
  }
  return { mcps, notes };
}
// ${secret:x} → ${PW_SECRET_X}, as the app writes it into .mcp.json
const toEnvRefs = v => typeof v === 'string' ? v.replace(/\$\{secret:([A-Za-z0-9][A-Za-z0-9_.-]{0,63})\}/g, (_, n) => '${PW_SECRET_' + n.toUpperCase().replace(/[^A-Z0-9]/g, '_') + '}')
  : Array.isArray(v) ? v.map(toEnvRefs) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toEnvRefs(x)])) : v;
// .mcp.json of a project: its cards as today; a card that says nothing itself takes the file with its name (only named ones).
function mcpJson(cards, folder) {
  const servers = {}; const fromFolder = []; const notes = [];
  for (const it of cards) {
    const name = slug(str(it.data && it.data.name) || it.id);
    const own = serverEntry(it.data || {});
    if (own) { servers[name] = own; continue; }
    if (folder.mcps[name]) { servers[name] = folder.mcps[name].server; fromFolder.push(name); }
    else notes.push(`"${name}" is not set up and is not in the MCP folder`);
  }
  return { servers: toEnvRefs(servers), fromFolder, notes };
}
// The note for Claude in the chat, as the app writes it today for `programs:`.
const chatNote = (key, m) => `${m.name} (through its MCP server; keep ${m.keep} in the folder ${key}/ of this project)`;
// New names as new lines at the end of the mcp: part of a project.yaml, so nothing that is already there is rewritten.
// `cur` is what mcp: holds now (a list of cards, or settings). null when the part is not written as a block: then the
// caller falls back to the app's usual way.
function addLinesUnderMcp(text, cur, add) {
  const lines = text.split('\n');
  const at = lines.findIndex(l => /^mcp:\s*(#.*)?$/.test(l));
  if (at < 0) return null;
  let end = at + 1;                                    // the part ends before the next key that starts in the first column
  while (end < lines.length && !/^[^\s#-]/.test(lines[end])) end++;
  while (end > at + 1 && (lines[end - 1].trim() === '' || /^#/.test(lines[end - 1]))) end--;   // blank lines and comments in the first column belong to what follows
  const block = lines.slice(at + 1, end);
  let fresh;
  if (Array.isArray(cur)) {
    const item = block.map(l => l.match(/^(\s*)-(\s|$)/)).find(Boolean);
    if (!item) return null;
    fresh = add.map(n => `${item[1]}- ${n}`);
  } else if (cur && typeof cur === 'object' && cur.items === undefined) {
    const key = block.map(l => l.match(/^(\s+)[^\s#-][^:]*:/)).find(Boolean);
    if (!key) return null;
    fresh = [`${key[1]}items:`, ...add.map(n => `${key[1]}  - ${n}`)];
  } else return null;
  lines.splice(end, 0, ...fresh);
  return lines.join('\n');
}
// `programs:` of a project.yaml moves under the feature MCP. programs: is taken out with the app's own way of changing a
// YAML file (comments stay); the names are added to mcp: as new lines, or as a new mcp: when the project has none.
function moveProgramsUnderMcp(file) {
  const v = yamlRead(file);
  if (!v || typeof v !== 'object' || v.programs === undefined) return null;
  const raw = Array.isArray(v.programs) ? v.programs : str(v.programs).split(',');
  const names = [...new Set(raw.map(x => str(x).trim().toLowerCase()).filter(Boolean))];
  const data = { ...v }; delete data.programs;
  const nameOf = x => slug(x && typeof x === 'object' ? x.name || x.title : x);
  if (v.mcp === undefined || v.mcp === null) { data.mcp = names; return { names, how: 'a new mcp: part', text: yamlUpdate(file, data) }; }
  const cards = Array.isArray(v.mcp) ? v.mcp : v.mcp && typeof v.mcp === 'object' && Array.isArray(v.mcp.items) ? v.mcp.items : [];
  const add = names.filter(n => !cards.some(x => nameOf(x) === n));
  const want = Array.isArray(v.mcp) ? cards.concat(add) : { ...v.mcp, items: cards.concat(add) };
  const without = yamlUpdate(file, data);                 // only programs: is gone
  if (!add.length) return { names, how: 'already there', text: without };
  const f = path.join(tmp, 'moved.yaml');
  const tried = addLinesUnderMcp(without, v.mcp, add);
  if (tried !== null) { fs.writeFileSync(f, tried); const r = yamlParse(f); if (!r.error && same(r.value, { ...data, mcp: want })) return { names, how: 'new lines', text: tried }; }
  fs.writeFileSync(f, without);                           // not written as a block: the app's usual way (that part is rewritten)
  return { names, how: 'the part is rewritten', text: yamlUpdate(f, { ...data, mcp: want }) };
}
// Built-in MCP files: a missing one is added; an existing one is replaced only when the shipped `version:` is higher (none = 1).
function installBuiltins(shippedDir, dataDir) {
  const dir = path.join(dataDir, 'mcp'); fs.mkdirSync(dir, { recursive: true });
  const ver = t => Number((t.match(/^version:\s*(\d+)/m) || [, 1])[1]);
  const done = { added: [], replaced: [], kept: [] };
  for (const f of fs.readdirSync(shippedDir).filter(f => f.endsWith('.yaml')).sort()) {
    const text = fs.readFileSync(path.join(shippedDir, f), 'utf8'); const target = path.join(dir, f);
    if (!fs.existsSync(target)) { fs.writeFileSync(target, text); done.added.push(f); }
    else if (ver(text) > ver(fs.readFileSync(target, 'utf8'))) { fs.writeFileSync(target, text); done.replaced.push(f); }
    else done.kept.push(f);
  }
  return done;
}

(async () => {
  const log = path.join(tmp, 'claude-calls.jsonl');
  const calls = () => fs.readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const chat = (s, slugName, message) => s.sse('POST', `/api/projects/${slugName}/f/chat/chat`, { body: { message }, until: e => e.type === 'done' || e.type === 'error' });
  const cards = async (s, slugName) => Promise.all(((await s.api('GET', `/api/projects/${slugName}/f/mcp/items`)).body.items || []).map(async i => (await s.api('GET', `/api/projects/${slugName}/f/mcp/items/${i.id}`)).body));
  const mcpFile = (s, slugName) => { try { return JSON.parse(fs.readFileSync(path.join(s.dir, 'projects', slugName, '.mcp.json'), 'utf8')).mcpServers || {}; } catch { return {}; } };
  const s = await startServer({ env: { FAKE_CLAUDE_LOG: log } });
  try {
    // ---------- 5) built-in files (first start: all six are added) ----------
    const shipped = path.join(tmp, 'shipped'); fs.mkdirSync(shipped);
    for (const [k, text] of Object.entries(FILES)) fs.writeFileSync(path.join(shipped, k + '.yaml'), text);
    const first = installBuiltins(shipped, s.dir);
    res(first.added.length === 6 && !first.replaced.length, `first start: the six files are added to data/mcp/ (${first.added.join(', ')})`);
    fs.rmSync(path.join(s.dir, 'mcp', 'godot.yaml'));
    const mine = FILES.blender.replace('args: [blender-mcp]', 'args: [blender-mcp, --my-own-setting]');
    fs.writeFileSync(path.join(s.dir, 'mcp', 'blender.yaml'), mine);
    const again = installBuiltins(shipped, s.dir);
    res(same(again.added, ['godot.yaml']) && !again.replaced.length && fs.readFileSync(path.join(s.dir, 'mcp', 'blender.yaml'), 'utf8') === mine, 'next start, same versions: a missing file (godot) is added, a changed file (blender) is not touched');
    fs.writeFileSync(path.join(shipped, 'blender.yaml'), 'version: 2\n' + FILES.blender);
    const upd = installBuiltins(shipped, s.dir);
    res(same(upd.replaced, ['blender.yaml']) && !upd.added.length && upd.kept.length === 5 && fs.readFileSync(path.join(s.dir, 'mcp', 'blender.yaml'), 'utf8').startsWith('version: 2\n'), 'a later version brings blender with version: 2: only that file is replaced');
    res(!installBuiltins(shipped, s.dir).replaced.length, 'the same version again: nothing is replaced');
    fs.writeFileSync(path.join(shipped, 'blender.yaml'), FILES.blender); fs.writeFileSync(path.join(s.dir, 'mcp', 'blender.yaml'), FILES.blender);

    // ---------- 2) the six files give what the app holds today ----------
    const folder0 = readFolder(s.dir);
    res(Object.keys(folder0.mcps).length === 6 && !folder0.notes.length, `the app's YAML reader reads all six files (${Object.keys(folder0.mcps).join(', ')})`);
    for (const [k, t] of Object.entries(TODAY)) {
      const m = folder0.mcps[k] || {};
      res(same(m.server, t.server) && m.name === t.name && m.keep === t.keep, `${k}.yaml gives today's entry: ${JSON.stringify(m.server)}`);
    }
    const info0 = await s.api('GET', '/api/info'), feats0 = (await s.api('GET', '/api/features')).body.map(f => f.key), projs0 = (await s.api('GET', '/api/projects')).body.length;
    res(info0.status === 200 && !feats0.includes('blender') && projs0 > 0, `the folder data/mcp/ doesn't disturb the app (features: ${feats0.length}, projects: ${projs0})`);
    if (RUST) {
      // the released app: switch all six on with `programs:` and look at what the Claude CLI really gets
      const pr = await s.api('PUT', '/api/projects/test-2/programs', { body: { programs: Object.keys(TODAY) } });
      await chat(s, 'test-2', 'hello');
      const c = calls().pop();
      res(pr.status === 200 && Object.keys(TODAY).every(k => same(c.mcp[k], folder0.mcps[k].server)), 'the six files give exactly what the app (1.0) passes to the Claude CLI for programs: today');
      res(Object.keys(TODAY).every(k => c.prompt.includes(chatNote(k, folder0.mcps[k]))), 'name and keep from the files give exactly the note the app (1.0) writes to Claude today');
      await s.api('PUT', '/api/projects/test-2/programs', { body: { programs: [] } });
    } else console.log('note  0.x has no programs: — the comparison with the running 1.0 app is skipped here (it runs with PW_SERVER_CMD)');

    // ---------- 1) a new file is a new MCP, while the app runs ----------
    fs.writeFileSync(path.join(s.dir, 'mcp', 'my-service.yaml'), MY_SERVICE);
    const folder = readFolder(s.dir);
    res(Object.keys(folder.mcps).length === 7 && folder.mcps['my-service'] && folder.mcps['my-service'].server.url === 'https://example.com/mcp' && (await s.api('GET', '/api/info')).status === 200,
      'a new file my-service.yaml is found as the seventh MCP — same program, no restart');

    // ---------- 3) a project with the feature MCP uses MCPs from the folder by name ----------
    const p = await s.api('POST', '/api/projects', { body: { name: 'Folder MCPs' } });
    const ps = p.body.slug;
    const y = 'name: Folder MCPs\n# my notes stay\nmcp:\n  - blender\n  - name: filesystem\n    transport: stdio\n    command: npx\n    args: [-y, "@modelcontextprotocol/server-filesystem", "."]\n  - name: unity\n    transport: http\n    url: http://192.168.1.50:9000/mcp\nchat:\n  permissions: ask\n';
    const py = await s.api('PUT', `/api/projects/${ps}/yaml`, { body: { yaml: y } });
    const cs = await cards(s, ps);
    res(py.status === 200 && same(cs.map(c => c.id).sort(), ['blender', 'filesystem', 'unity']), `project.yaml with names under mcp: is accepted, the cards are there (${cs.map(c => c.id).sort().join(', ')})`);
    const today = mcpFile(s, ps);
    res(!today.blender && today.filesystem && today.unity, 'today the app leaves the card "blender" (name only) out of .mcp.json: "not set up yet"');
    const next = mcpJson(cs, folder);
    res(same(next.servers.blender, TODAY.blender.server) && same(next.fromFolder, ['blender']), 'with the folder: the card "blender" takes its information from data/mcp/blender.yaml');
    res(same(next.servers.filesystem, today.filesystem), 'a connection filled in by hand (filesystem) stays exactly as the app writes it today');
    res(same(next.servers.unity, today.unity) && next.servers.unity.url === 'http://192.168.1.50:9000/mcp', 'a card with its own address counts, not the file with the same name (unity)');
    res(same(Object.keys(next.servers).sort(), ['blender', 'filesystem', 'unity']), 'only the named MCPs are on (godot, openscad, freecad, unreal, my-service are in the folder but not in the project)');
    res(chatNote('blender', folder.mcps.blender) === 'Blender (through its MCP server; keep the .blend files and exports in the folder blender/ of this project)', 'the note for Claude where to keep the results comes from the file');

    // ---------- 4) projects with programs: keep working ----------
    const cases = {
      'no MCP feature yet': 'name: Old one\n# made with 1.0.1\nwiki:\n  - Home\nprograms: [blender, godot]   # ticked under Manage\nchat:\n  permissions: ask\n',
      'MCP feature with cards': 'name: Old two\nmcp:\n  - name: filesystem   # mine\n    transport: stdio\n    command: npx\n    args: [-y, "@modelcontextprotocol/server-filesystem", "."]\n# programs I use\nprograms:\n  - Blender\n  - openscad\nchat:\n  permissions: ask\n',
      'MCP feature with settings': 'name: Old three\nmcp:\n  title: Connections   # own title\nprograms: freecad\nchat:\n  permissions: ask\n',
      'cards without indent': 'name: Old four\nprograms:\n- unreal\nmcp:\n- one   # first\n- two\n\n# the chat\nchat:\n  permissions: ask\n',
      'MCP feature on one line': 'name: Old five\nmcp: { title: Short }\nprograms: unity, godot\nchat:\n  permissions: ask\n',
    };
    const lost = /programs I use|ticked under Manage/;       // comments that belong to programs: go with it
    for (const [what, before] of Object.entries(cases)) {
      const np = await s.api('POST', '/api/projects', { body: { name: 'Old ' + what } });
      const sl = np.body.slug, pf = path.join(s.dir, 'projects', sl, 'project.yaml');
      fs.writeFileSync(pf, before);
      const was = yamlParse(pf).value;
      const mv = moveProgramsUnderMcp(pf);
      const put = await s.api('PUT', `/api/projects/${sl}/yaml`, { body: { yaml: mv.text } });
      const after = yamlParse(pf).value, proj = (await s.api('GET', `/api/projects/${sl}`)).body;
      const cs2 = await cards(s, sl), js = mcpJson(cs2, folder);
      const rest = v => { const o = { ...v }; delete o.programs; delete o.mcp; return o; };
      const comments = (before.match(/#[^\n]*/g) || []).filter(c => !lost.test(c));
      res(put.status === 200 && !proj.error && after.programs === undefined && proj.features.some(f => f.key === 'mcp'), `${what}: the app accepts the changed project.yaml, programs: is gone (${mv.how})`);
      res(mv.names.every(n => js.servers[n] && same(js.servers[n], TODAY[n].server)), `${what}: ${mv.names.join(', ')} now under the feature MCP, with the same entry as before`);
      res(same(rest(after), rest(was)), `${what}: everything else in project.yaml means the same as before`);
      if (comments.length) res(comments.every(c => mv.text.includes(c)), `${what}: the comments stay (${comments.join(' · ')})`);
      if (what === 'MCP feature with cards') res(same(js.servers.filesystem, mcpFile(s, sl).filesystem) && mv.how === 'new lines', `${what}: the card filled in by hand is unchanged`);
      if (what === 'MCP feature with settings') res(after.mcp.title === 'Connections' && same(after.mcp.items, ['freecad']), `${what}: the own title stays, the name goes under items:`);
      if (what === 'cards without indent') res(same(after.mcp, ['one', 'two', 'unreal']) && mv.how === 'new lines', `${what}: the name is added after the cards that are there`);
      if (what === 'MCP feature on one line') res(after.mcp.title === 'Short' && same(after.mcp.items, ['unity', 'godot']) && mv.how === 'the part is rewritten', `${what}: there are no lines to add to, so this short part is written again (no comment can be in it)`);
    }

    // ---------- 6) a key from the Secrets ----------
    await s.api('PUT', '/api/secrets/my-service-token', { body: { value: 'very-secret-123' } });
    const hand = await s.api('POST', `/api/projects/${ps}/f/mcp/items`, { body: { title: 'by-hand', data: { name: 'by-hand', transport: 'http', url: 'https://example.com/mcp', headers: { Authorization: 'Bearer ${secret:my-service-token}' } } } });
    const written = mcpFile(s, ps)['by-hand'];
    const fromFile = toEnvRefs(folder.mcps['my-service'].server);
    res(hand.status === 200 && written && same(written, fromFile), `the file's entry is the same the app writes today for a card with ${'${secret:…}'}: ${JSON.stringify(fromFile.headers)}`);
    res(!JSON.stringify(fromFile).includes('very-secret-123') && !fs.readFileSync(path.join(s.dir, 'projects', ps, '.mcp.json'), 'utf8').includes('very-secret-123'), 'the key itself is not in .mcp.json');
    await chat(s, ps, 'with a key');
    const last = calls().pop();
    res(last.env.includes('PW_SECRET_MY_SERVICE_TOKEN') && last.args.includes('--mcp-config'), 'the chat gives the Claude CLI the key as a variable (PW_SECRET_MY_SERVICE_TOKEN)');

    // ---------- 7) broken or incomplete files ----------
    fs.writeFileSync(path.join(s.dir, 'mcp', 'broken.yaml'), 'a: 1\n  b: [\n- : :');
    fs.writeFileSync(path.join(s.dir, 'mcp', 'noname.yaml'), 'transport: stdio\ncommand: uvx\nargs: [x-mcp]\n');
    fs.writeFileSync(path.join(s.dir, 'mcp', 'nothing.yaml'), 'name: Nothing\nkeep: nothing\n');
    fs.writeFileSync(path.join(s.dir, 'mcp', 'notes.txt'), 'not a YAML file');
    const bad = readFolder(s.dir);
    res(Object.keys(bad.mcps).length === 7 && !bad.mcps.broken && !bad.mcps.noname && !bad.mcps.nothing, 'a broken file, one without a name and one with nothing to start or reach are left out; the seven good ones stay');
    res(bad.notes.length === 3 && ['broken', 'noname', 'nothing'].every(k => bad.notes.some(n => n.includes(`"${k}"`))), `each one is named in a note: ${bad.notes.join(' · ')}`);
    const withBad = mcpJson([{ id: 'nothing', data: { name: 'nothing' } }, { id: 'blender', data: { name: 'blender' } }], bad);
    res(!withBad.servers.nothing && withBad.servers.blender && withBad.notes.length === 1, 'a project that names a left-out MCP: that one is not used, the others work');
    res((await s.api('GET', '/api/info')).status === 200 && (await s.api('GET', `/api/projects/${ps}`)).status === 200, 'the app keeps running with broken files in data/mcp/');
  } finally { await s.stop(); }
  console.log('failed: ' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
