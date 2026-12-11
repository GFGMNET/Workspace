// Checks for docs/plans/done/FOLDERS.md, point 3 — with the 1.0 app server (PW_SERVER_CMD) and a data folder like a real one.
//  1) where a feature saves is written in project.yaml as folder: — for every built-in feature that keeps files
//  2) where an MCP saves is written in project.yaml as folder: too (also when it is added later)
//  3) features and MCPs that name the same folder share it
//  4) without folder: everything saves where it does today
//  5) Files shows the project's root folder    6) Scripts has no folder of its own: its scripts are in the root folder
//  7) the screens (Chromium and WebKit, the engines behind the app's window): in the Scripts tab and the Files tab a file is
//     listed and opens — with the root folder and with a folder of their own
// Usage: node docs/plans/checks/folders-check.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer, ROOT } = require('../../../tests/contract/helpers.js');
let pw = null; try { pw = require('playwright'); } catch { /* the screen part is skipped without it */ }
const ENGINES = (process.env.CHECK_ENGINES || 'chromium,webkit').split(',');

const RUST = !!process.env.PW_SERVER_CMD;
let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const info = msg => console.log('info  ' + msg);
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');
const BIN = { 'Content-Type': 'application/octet-stream' };

(async () => {
  if (!RUST) { info('skipped here — the check needs the 1.0 app server (PW_SERVER_CMD)'); process.exit(0); }
  const log = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pw-claude-')), 'calls.jsonl');
  const calls = () => fs.readFileSync(log, 'utf8').trim().split('\n').map(l => JSON.parse(l));
  const s = await startServer({ examples: false, env: { FAKE_CLAUDE_LOG: log } });
  const dirOf = slug => path.join(s.dir, 'projects', slug);
  const ls = (slug, sub = '') => { try { return fs.readdirSync(path.join(dirOf(slug), sub)).sort(); } catch { return []; } };
  const mk = async (name, yaml) => { const r = await s.api('POST', '/api/projects', { body: { name, yaml: `name: ${name}\n${yaml}` } }); if (r.status !== 200) throw new Error(`${name}: ${r.status} ${JSON.stringify(r.body)}`); return r.body.slug; };
  const B = slug => `/api/projects/${slug}`;
  try {
    // ---- 1) every built-in feature that keeps files: the folder is the one project.yaml names
    const feats = (await s.api('GET', '/api/features')).body;
    const list = (Array.isArray(feats) ? feats : feats.features || []).filter(f => f.def && !['github', 'glpi', 'forgejo', 'vcs', 'git', 'svn'].includes(f.def.stores));
    const keys = list.map(f => f.key);
    const all = await mk('Every feature', keys.map(k => `${k}:\n  folder: Place-${k}\n`).join(''));
    const made = ls(all);
    const okKeys = keys.filter(k => made.includes(`Place-${k}`) && !made.includes(k));
    const noFolder = keys.filter(k => !made.includes(`Place-${k}`) && !made.includes(k));
    const wrong = keys.filter(k => made.includes(k));
    res(wrong.length === 0, `folder: ${okKeys.length} features use the folder that project.yaml names (${okKeys.join(', ')})${wrong.length ? ' — but these made their own folder: ' + wrong.join(', ') : ''}`);
    if (noFolder.length) info(`these make no folder until they are used: ${noFolder.join(', ')}`);

    // one entry in each kind of feature lands in the named folder
    const kinds = await mk('Kinds', 'wiki:\n  folder: docs\ntasks:\n  folder: work\ndiagrams:\n  folder: drawings\ngallery:\n  folder: Media\nfiles:\n  folder: Papers\nscripts:\n  folder: tools\n');
    const w = await s.api('POST', `${B(kinds)}/f/wiki/items`, { body: { title: 'First page', content: 'hello' } });
    const t = await s.api('POST', `${B(kinds)}/f/tasks/items`, { body: { title: 'First task', data: { title: 'First task', status: 'To do' } } });
    const d = await s.api('POST', `${B(kinds)}/f/diagrams/items`, { body: { title: 'First drawing', content: 'flowchart TD\n  A --> B\n' } });
    const g = await s.api('POST', `${B(kinds)}/f/gallery/upload?folder=Album&filename=pic.png`, { body: PNG, headers: BIN });
    const f = await s.api('POST', `${B(kinds)}/f/files/upload?filename=paper.txt`, { body: Buffer.from('x'), headers: BIN });
    const sc = await s.api('POST', `${B(kinds)}/f/scripts/upload?filename=run.ps1`, { body: Buffer.from('Write-Host hi'), headers: BIN });
    res(w.status === 200 && ls(kinds, 'docs').some(x => x.endsWith('.md')), `folder: a wiki page (text) is saved in docs/ — ${ls(kinds, 'docs').join(', ')}`);
    res(t.status === 200 && ls(kinds, 'work').some(x => x.endsWith('.yaml')), `folder: a task (record) is saved in work/ — ${ls(kinds, 'work').join(', ')}`);
    res(d.status === 200 && ls(kinds, 'drawings').some(x => x.endsWith('.mmd')), `folder: a diagram is saved in drawings/ — ${ls(kinds, 'drawings').join(', ')}`);
    res(g.status === 200 && ls(kinds, 'Media/Album').includes('pic.png'), 'folder: a picture is saved in Media/ (album Album)');
    res(f.status === 200 && ls(kinds, 'Papers').includes('paper.txt'), 'folder: a file is saved in Papers/');
    res(sc.status === 200 && ls(kinds, 'tools').includes('run.ps1'), 'folder: a script is saved in tools/');
    res(!['wiki', 'tasks', 'diagrams', 'gallery', 'files', 'scripts'].some(x => ls(kinds).includes(x)), `folder: no folder with the feature's own name is made (in the project: ${ls(kinds).join(', ')})`);
    const wl = (await s.api('GET', `${B(kinds)}/f/wiki/items`)).body;
    res((wl.items || wl).some(i => i.title === 'First page'), 'folder: the feature finds its entries there again');

    // ---- 3) the same folder is shared
    const sh = await mk('Shared', 'wiki:\n  folder: docs\nknowledge:\n  folder: docs\ngallery:\n  folder: Media\nfiles:\n  folder: Media\n');
    await s.api('POST', `${B(sh)}/f/wiki/items`, { body: { title: 'Shared page', content: 'hello' } });
    const kl = (await s.api('GET', `${B(sh)}/f/knowledge/items`)).body;
    res((kl.items || kl).some(i => i.title === 'Shared page'), 'shared: a page written in Wiki is there in Knowledge too (both name docs/)');
    await s.api('POST', `${B(sh)}/f/files/upload?filename=photo.png`, { body: PNG, headers: BIN });
    const gl = (await s.api('GET', `${B(sh)}/f/gallery/items`)).body;
    res(gl.files.some(x => x.name === 'photo.png') && ls(sh, 'Media').includes('photo.png'), 'shared: a picture put in through Files shows in the Gallery (both name Media/)');
    res(ls(sh).filter(x => !x.startsWith('.') && x !== 'project.yaml').join(',') === 'Media,docs', `shared: four features, two folders (${ls(sh).join(', ')})`);

    // ---- 4) without folder: as today
    const plain = await mk('Plain', 'wiki:\n  - Home\ntasks: {}\ngallery: {}\nknowledge: {}\n');
    res(['wiki', 'tasks', 'gallery', 'knowledge'].every(x => ls(plain).includes(x)), `no folder: each feature has the folder with its name, as today (${ls(plain).join(', ')})`);

    // ---- 2) MCPs
    const m = await mk('Mcp', 'gallery:\n  folder: Media\nmcp:\n  - name: blender\n    folder: Media\n  - godot\nchat:\n  permissions: ask\n');
    const chat = message => s.sse('POST', `${B(m)}/f/chat/chat`, { body: { message }, until: e => e.type === 'done' || e.type === 'error' });
    await chat('hello');
    let c = calls().pop();
    res(/Blender \(through its MCP server; keep [^)]* in the folder Media\/ of this project\)/.test(c.prompt), 'mcp: Claude is told to keep Blender\'s results in Media/ (the folder project.yaml names)');
    res(ls(m).includes('Media') && !ls(m).includes('blender'), `mcp: no folder called blender is made (in the project: ${ls(m).join(', ')})`);
    res(/Godot \(through its MCP server; keep [^)]* in the folder godot\/ of this project\)/.test(c.prompt) && ls(m).includes('godot'), 'mcp: an MCP without folder: keeps its own folder, as today (godot/)');
    // the folder is added later in project.yaml
    const y = fs.readFileSync(path.join(dirOf(m), 'project.yaml'), 'utf8');
    const put = await s.api('PUT', `${B(m)}/yaml`, { body: { yaml: y.replace(/^  - godot\s*$/m, '  - name: godot\n    folder: Media') } });
    await chat('again');
    c = calls().pop();
    res(put.status === 200 && /Godot \(through its MCP server; keep [^)]* in the folder Media\/ of this project\)/.test(c.prompt), 'mcp: a folder: added later in project.yaml is used from the next chat on');
    // a folder that would leave the project is not followed
    const bad = await mk('Mcp out', 'mcp:\n  - name: blender\n    folder: ../../outside\nchat:\n  permissions: ask\n');
    await s.sse('POST', `${B(bad)}/f/chat/chat`, { body: { message: 'hi' }, until: e => e.type === 'done' || e.type === 'error' });
    res(!fs.existsSync(path.join(s.dir, 'outside')) && !fs.existsSync(path.join(s.dir, 'projects', 'outside')) && ls(bad).includes('blender'), 'mcp: a folder outside the project is refused; the MCP keeps its own folder');

    // ---- ComfyUI: with folder: its pictures are in that folder; without it as today
    const cf = await mk('Comfy named', 'gallery:\n  folder: Media\ncomfyui:\n  folder: Media\n  url: http://127.0.0.1:9\n');
    fs.mkdirSync(path.join(dirOf(cf), 'Media'), { recursive: true }); fs.writeFileSync(path.join(dirOf(cf), 'Media', 'made.png'), PNG);
    const r1 = (await s.api('GET', `${B(cf)}/f/comfyui/comfyui/results`)).body;
    res((r1.results || []).some(x => x.name === 'made.png' && x.path === 'Media/made.png'), `comfyui: with folder: Media its pictures are the ones in Media/ (${JSON.stringify(r1).slice(0, 120)})`);
    res(!ls(cf, 'Media').includes('KI_Pictures'), 'comfyui: with folder: no album KI_Pictures is made');
    const cd = await mk('Comfy plain', 'gallery: {}\ncomfyui:\n  url: http://127.0.0.1:9\n');
    await s.api('GET', `${B(cd)}/f/comfyui/comfyui/results`);
    res(ls(cd, 'gallery').includes('KI_Pictures'), 'comfyui: without folder: as today (the Gallery\'s album KI_Pictures)');

    // ---- 5) + 6) Files and Scripts
    const fr = await mk('Root', 'files: {}\nscripts: {}\nwiki:\n  - Home\n');
    res(!ls(fr).includes('files') && !ls(fr).includes('scripts'), `files/scripts: no folder files/ and no folder scripts/ is made (in the project: ${ls(fr).join(', ')})`);
    const up = await s.api('POST', `${B(fr)}/f/files/upload?filename=report.txt`, { body: Buffer.from('hello'), headers: BIN });
    res(up.status === 200 && ls(fr).includes('report.txt'), 'files: a file put in through Files lies in the project\'s root folder');
    const fl = (await s.api('GET', `${B(fr)}/f/files/items`)).body;
    res(fl.files.some(x => x.name === 'report.txt') && fl.files.some(x => x.name === 'project.yaml') && fl.folders.some(x => x.id === 'wiki'), `files: Files shows the root folder (files: ${fl.files.map(x => x.name).join(', ')}; folders: ${fl.folders.map(x => x.id).join(', ')})`);
    const raw = await s.api('GET', `/files/${fr}/${fl.files.find(x => x.name === 'report.txt').path}`, { raw: true });
    res(raw.status === 200 && raw.buf.toString() === 'hello', `files: the file opens from there (path ${fl.files.find(x => x.name === 'report.txt').path})`);
    const su = await s.api('POST', `${B(fr)}/f/scripts/upload?filename=backup.ps1`, { body: Buffer.from('Write-Host hi'), headers: BIN });
    const sl = (await s.api('GET', `${B(fr)}/f/scripts/items`)).body;
    res(su.status === 200 && ls(fr).includes('backup.ps1') && sl.files.some(x => x.name === 'backup.ps1'), 'scripts: a script lies in the project\'s root folder and the Scripts tab lists it');
    const sub = await s.api('POST', `${B(fr)}/f/files/upload?folder=wiki&filename=note.txt`, { body: Buffer.from('n'), headers: BIN });
    res(sub.status === 200 && ls(fr, 'wiki').includes('note.txt'), 'files: a file can be put into a sub folder of the root');
    const own = await mk('Own place', 'files:\n  folder: Papers\nscripts:\n  folder: tools\n');
    await s.api('POST', `${B(own)}/f/files/upload?filename=a.txt`, { body: Buffer.from('a'), headers: BIN });
    res(ls(own, 'Papers').includes('a.txt') && !ls(own).includes('a.txt'), 'files: a project can still name another folder for Files with folder:');

    // ---- 7) the screens
    const putFile = (slug, rel, text) => { const f = path.join(dirOf(slug), rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
    const scrRoot = await mk('Screen root', 'files: {}\nscripts: {}\n');
    const scrOwn = await mk('Screen own', 'files:\n  folder: Papers\nscripts:\n  folder: tools\n');
    for (const d of ['', 'sub/']) putFile(scrRoot, d + 'hello.ps1', `Write-Host "root ${d}"\n`), putFile(scrRoot, d + 'notes.txt', `notes ${d}\n`);
    for (const d of ['', 'sub/']) putFile(scrOwn, 'tools/' + d + 'hello.ps1', `Write-Host "own ${d}"\n`), putFile(scrOwn, 'Papers/' + d + 'notes.txt', `own notes ${d}\n`);
    if (!pw) res(false, 'screens: playwright is not installed, the screens were not checked');
    else for (const engine of ENGINES) {
      const browser = await pw[engine].launch(engine === 'chromium' && process.env.CHECK_CHANNEL ? { channel: process.env.CHECK_CHANNEL } : {});
      try {
        const page = await browser.newPage({ viewport: { width: 1360, height: 860 } });
        const errors = []; page.on('pageerror', e => errors.push(e.message));
        const U = `http://127.0.0.1:${s.port}/`;
        for (const [slug, pre, what, where] of [[scrRoot, '', 'root', 'the root folder'], [scrOwn, 'tools/', 'own', 'a folder of its own']]) {
          await page.goto(U + `#/p/${slug}/scripts`); await page.waitForSelector(`a.tn[data-file="${pre}hello.ps1"]`, { timeout: 15000 });
          await page.click(`a.tn[data-file="${pre}hello.ps1"]`); await page.waitForSelector('.ce-ta', { timeout: 15000 });
          res((await page.$eval('.ce-ta', e => e.value)).includes(`Write-Host "${what} "`), `${engine}: Scripts tab with ${where}: a script is listed and opens`);
          await page.click(`button[data-dir="${pre}sub"]`); await page.waitForSelector(`a.tn[data-file="${pre}sub/hello.ps1"]`, { timeout: 15000 });
          await page.click(`a.tn[data-file="${pre}sub/hello.ps1"]`); await page.waitForFunction(w => { const e = document.querySelector('.ce-ta'); return e && e.value.includes(`Write-Host "${w} sub/"`); }, what, { timeout: 15000 }).catch(() => {});
          res((await page.$eval('.ce-ta', e => e.value).catch(() => '')).includes(`Write-Host "${what} sub/"`), `${engine}: Scripts tab with ${where}: a script in a sub folder opens`);
        }
        for (const [slug, what, where, body] of [[scrRoot, 'root', 'the root folder', 'notes \n'], [scrOwn, 'own', 'a folder of its own', 'own notes \n']]) {
          await page.goto(U + `#/p/${slug}/files`); await page.waitForFunction(sl => [...document.querySelectorAll('.flist a[target="_blank"]')].some(a => a.textContent.trim() === 'notes.txt' && a.href.includes('/' + sl + '/')), slug, { timeout: 15000 }).catch(() => {});
          const href = await page.$$eval('.flist a[target="_blank"]', (as) => { const a = as.find(x => x.textContent.trim() === 'notes.txt'); return a ? a.href : ''; });
          const got = href ? await page.request.get(href) : null;
          res(!!got && got.status() === 200 && (await got.text()) === body, `${engine}: Files tab with ${where}: a file is listed and opens (${href.replace(U, '/')})`);
          await page.click('.flist a:text-is("sub")'); await page.waitForFunction(() => location.hash.endsWith('/sub') && [...document.querySelectorAll('.flist a[target="_blank"]')].some(a => a.textContent.trim() === 'notes.txt' && a.href.includes('sub/')), null, { timeout: 15000 }).catch(() => {});
          const inner = await page.$$eval('.flist a[target="_blank"]', (as) => { const a = as.find(x => x.textContent.trim() === 'notes.txt'); return a ? a.href : ''; });
          const got2 = inner ? await page.request.get(inner) : null;
          res(!!got2 && got2.status() === 200 && (await got2.text()).includes('sub/'), `${engine}: Files tab with ${where}: a sub folder opens and its file too`);
        }
        res(errors.length === 0, `${engine}: no errors on the pages${errors.length ? ' — ' + errors.join(' | ') : ''}`);
      } catch (er) { res(false, `${engine}: ${er.message.split('\n')[0]}`); }
      finally { await browser.close(); }
    }
  } catch (er) { res(false, 'check: ' + (er.stack || er.message)); }
  finally { await s.stop(); }

  // ---- an installation from before: its Files and Scripts keep their folders until the user switches
  const install = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-install-'));
  fs.cpSync(path.join(ROOT, 'app', 'starter'), path.join(install, 'app', 'starter'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'app', 'public'), path.join(install, 'app', 'public'), { recursive: true });
  const oldDef = k => fs.readFileSync(path.join(ROOT, 'app', 'starter', 'features', `${k}.yaml`), 'utf8').split('\n').filter(l => !/^(version|folder):/.test(l) && !/since 1\.0\.3/.test(l)).join('\n');
  const s2 = await startServer({ examples: false, env: { PW_INSTALL: install }, setup: dir => {
    fs.mkdirSync(path.join(dir, 'features'), { recursive: true });
    for (const k of ['files', 'scripts']) fs.writeFileSync(path.join(dir, 'features', `${k}.yaml`), oldDef(k));
    fs.mkdirSync(path.join(dir, 'projects', 'old-one', 'files'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'projects', 'old-one', 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'projects', 'old-one', 'project.yaml'), 'name: Old one\nfiles: {}\nscripts: {}\n');
    fs.writeFileSync(path.join(dir, 'projects', 'old-one', 'files', 'kept.txt'), 'kept');
    fs.writeFileSync(path.join(dir, 'projects', 'old-one', 'scripts', 'kept.ps1'), 'kept');
  } });
  try {
    const p = (await s2.api('GET', '/api/projects/old-one')).body;
    const fl = (await s2.api('GET', '/api/projects/old-one/f/files/items')).body;
    const sl = (await s2.api('GET', '/api/projects/old-one/f/scripts/items')).body;
    res(!p.error && fl.files.some(x => x.name === 'kept.txt') && sl.files.some(x => x.name === 'kept.ps1'), `existing project: after the update its Files and Scripts tabs still show files/ and scripts/ (Files: ${fl.files.map(x => x.name).join(', ')}; Scripts: ${sl.files.map(x => x.name).join(', ')})`);
    res(fs.existsSync(path.join(s2.dir, 'projects', 'old-one', 'files', 'kept.txt')) && fs.existsSync(path.join(s2.dir, 'projects', 'old-one', 'scripts', 'kept.ps1')), 'existing project: nothing is moved or lost');
    const notes = ((await s2.api('GET', '/api/info')).body.featureNotes || []).join(' | ');
    res(/Files has a new version/.test(notes) && /Scripts has a new version/.test(notes), `existing project: the app says that Files and Scripts have a new version (${notes.slice(0, 160)})`);
    const np = await s2.api('POST', '/api/projects', { body: { name: 'New one', yaml: 'name: New one\nfiles: {}\nscripts: {}\n' } });
    const made = fs.readdirSync(path.join(s2.dir, 'projects', np.body.slug)).sort();
    res(np.status === 200 && !made.includes('files') && !made.includes('scripts'), `new project on that installation: Files and Scripts use the root folder (${made.join(', ')})`);
  } catch (er) { res(false, 'check (existing installation): ' + (er.stack || er.message)); }
  finally { await s2.stop(); }

  console.log('failed: ' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
