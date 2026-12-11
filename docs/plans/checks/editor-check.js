// Checks for docs/plans/done/EDITOR.md, point 3 — the Monaco editor packed into a copy of the app's screens, opened from the
// 1.0 app server (PW_SERVER_CMD) in Chromium and WebKit (the engines behind the app's window on Windows and Linux).
//  1) Monaco is packed in and loads without internet (every request that leaves the computer is blocked and counted)
//  2) the switch Project / Files; Files shows the project's file list and the editor
//  3) a file opens in the editor, is changed and saved (button and Ctrl+S)
//  4) a button maximizes the editor and brings it back
//  5) two files side by side, each saved on its own
//  6) nothing of the VS Code part is needed; an old project that hid the VS Code tab opens as before
// Needs: playwright, and Monaco's packed files —  MONACO_DIR=<…/node_modules/monaco-editor/min>
// Usage: node docs/plans/checks/editor-check.js      CHECK_ENGINES=chromium  only that engine · SHOT_DIR=<folder>  pictures
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer, ROOT } = require('../../../tests/contract/helpers.js');
const pw = require('playwright');

const ENGINES = (process.env.CHECK_ENGINES || 'chromium,webkit').split(',');
const MONACO = process.env.MONACO_DIR || path.join(ROOT, 'node_modules', 'monaco-editor', 'min');
const SHOTS = process.env.SHOT_DIR;
let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const info = msg => console.log('info  ' + msg);
const sizeOf = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? sizeOf(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
const countOf = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? countOf(path.join(d, e.name)) : 1), 0);

(async () => {
  if (!fs.existsSync(path.join(MONACO, 'vs', 'loader.js'))) { res(false, `Monaco's packed files are not at ${MONACO} (set MONACO_DIR)`); console.log('failed: ' + fails); process.exit(1); }
  const version = JSON.parse(fs.readFileSync(path.join(MONACO, '..', 'package.json'), 'utf8')).version;
  // a copy of the app's screens with Monaco and the test page next to them — the program folder for this check
  const install = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-install-'));
  fs.cpSync(path.join(ROOT, 'app', 'starter'), path.join(install, 'app', 'starter'), { recursive: true });
  fs.cpSync(path.join(ROOT, 'app', 'public'), path.join(install, 'app', 'public'), { recursive: true });
  fs.cpSync(path.join(MONACO, 'vs'), path.join(install, 'app', 'public', 'vendor', 'monaco', 'vs'), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'editor-prototype.html'), path.join(install, 'app', 'public', 'editor-prototype.html'));
  const mdir = path.join(install, 'app', 'public', 'vendor', 'monaco');
  info(`Monaco ${version}: ${(sizeOf(mdir) / 1048576).toFixed(1)} MB in ${countOf(mdir)} files, packed into the app's screens`);

  const s = await startServer({ env: { PW_INSTALL: install } });
  const P = path.join(s.dir, 'projects', 'home-lab');
  const disk = rel => fs.readFileSync(path.join(P, rel), 'utf8');
  try {
    // an old project that hid the VS Code tab
    const old = await s.api('POST', '/api/projects', { body: { name: 'Old hidden', yaml: 'name: Old hidden\nhide_tabs: [vscode, map]\nwiki:\n  - Home\n' } });
    const op = (await s.api('GET', `/api/projects/${old.body.slug}`)).body;
    res(old.status === 200 && !op.error && op.features.some(f => f.key === 'wiki'), 'vs code: an old project with "hide_tabs: [vscode]" opens as before');

    for (const engine of ENGINES) {
      const browser = await pw[engine].launch(engine === 'chromium' && process.env.CHECK_CHANNEL ? { channel: process.env.CHECK_CHANNEL } : {});
      try {
        const page = await browser.newPage({ viewport: { width: 1360, height: 860 } });
        const errors = [], outside = [], ide = [];
        const consoleMsgs = []; page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') consoleMsgs.push(m.text().slice(0, 200)); });
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== '127.0.0.1' && u.protocol !== 'data:' && u.protocol !== 'blob:') { outside.push(u.host); return r.abort(); } if (u.pathname.startsWith('/api/ide') || u.pathname.startsWith('/ide')) ide.push(u.pathname); return r.continue(); });
        const U = `http://127.0.0.1:${s.port}/editor-prototype.html?project=home-lab`;
        const t0 = Date.now();
        await page.goto(U);
        // the page may be loaded a second time by the app server at the start; ask again until it has settled
        let err = '', loaded = false, last = '';
        for (const until = Date.now() + 60000; Date.now() < until && !loaded && !err;) {
          try { [err, loaded] = await page.evaluate(() => [window.loadError || '', !!window.loaded && !!window.monaco && !!document.querySelector('.monaco-editor')]); } catch (e) { last = String(e.message).split('\n')[0]; }
          if (!loaded && !err) await page.waitForTimeout(250);
        }
        res(loaded, `${engine}: Monaco is packed in and loads from the app (${Date.now() - t0} ms)${err ? ' — ' + err : ''}`);
        if (!loaded) {
          const d = await page.evaluate(async () => { const st = async u => { try { const r = await fetch(u); return `${u} ${r.status} ${r.headers.get('content-type')}`; } catch (e) { return `${u} ${e.message}`; } };
            return [location.href, document.title, 'loaded ' + window.loaded, 'stage ' + window.stage, 'editors ' + document.querySelectorAll('.monaco-editor').length, 'monaco ' + typeof window.monaco, 'require ' + typeof window.require, await st('vendor/monaco/vs/loader.js'), await st('vendor/monaco/vs/editor/editor.main.js'), await st('editor-prototype.html')].join(' · '); }).catch(e => 'no page: ' + e.message);
          info(`${engine}: ${d}${last ? ' · last: ' + last : ''}${errors.length ? ' · page errors: ' + errors.join(' | ').slice(0, 400) : ''}${consoleMsgs.length ? ' · console: ' + consoleMsgs.join(' | ').slice(0, 600) : ''}`);
          continue;
        }
        const state = () => page.evaluate(() => state());
        const shot = async n => { if (SHOTS && engine === 'chromium') await page.screenshot({ path: path.join(SHOTS, n) }); };

        // 2) the switch and the file list
        res(await page.$$eval('#tree [data-dir], #tree [data-file]', x => x.length) > 3 && !!(await page.$('#tree [data-file="project.yaml"]')), `${engine}: Files shows the project's file list (${(await page.$$eval('#tree .nm', x => x.map(e => e.textContent))).join(', ')})`);
        await page.click('[data-view="project"]');
        res(await page.$eval('#filesview', e => e.hidden) && !(await page.$eval('#projectview', e => e.hidden)), `${engine}: the switch shows Project`);
        await page.click('[data-view="files"]');
        res(!(await page.$eval('#filesview', e => e.hidden)), `${engine}: the switch shows Files again`);

        // 3) open, change, save
        await page.click('#tree [data-dir="scripts"]'); await page.waitForSelector('#tree [data-file="scripts/backup-nas.ps1"]');
        await page.click('#tree [data-file="scripts/backup-nas.ps1"]');
        await page.waitForFunction(() => state().panes[0].path === 'scripts/backup-nas.ps1', null, { timeout: 15000 }).catch(() => {});
        let st = await state();
        res(st.panes[0].value === disk('scripts/backup-nas.ps1') && st.panes[0].lang === 'powershell', `${engine}: a file opens in the editor with its text, as ${st.panes[0].lang}`);
        await page.waitForFunction(() => new Set([...document.querySelectorAll('.monaco-editor [class*="mtk"]')].map(e => e.className)).size > 1, null, { timeout: 15000 }).catch(() => {});
        res(await page.$$eval('.monaco-editor .view-line', x => x.length) > 5 && await page.$$eval('.monaco-editor [class*="mtk"]', x => new Set(x.map(e => e.className)).size) > 1, `${engine}: the text is drawn with colours for the code`);
        await page.click('.monaco-editor .view-lines'); await page.keyboard.press('Control+End'); await page.keyboard.type('\n# typed in the editor');
        await page.waitForFunction(() => state().panes[0].dirty, null, { timeout: 8000 }).catch(() => {});
        res((await state()).panes[0].dirty && (await page.$eval('[data-pane="0"] [data-dirty]', e => e.textContent)).includes('changed'), `${engine}: typing changes the text and the file is marked "changed"`);
        await page.click('[data-pane="0"] [data-save]');
        await page.waitForFunction(() => !state().panes[0].dirty, null, { timeout: 8000 }).catch(() => {});
        res(disk('scripts/backup-nas.ps1').includes('# typed in the editor'), `${engine}: Save writes the file`);
        await page.click('.monaco-editor .view-lines'); await page.keyboard.press('Control+End'); await page.keyboard.type('\n# saved with the keyboard');
        await page.keyboard.press('Control+s');
        await page.waitForFunction(() => !state().panes[0].dirty, null, { timeout: 8000 }).catch(() => {});
        res(disk('scripts/backup-nas.ps1').includes('# saved with the keyboard'), `${engine}: Ctrl+S saves too`);
        // the search of the editor: by the keyboard; the test engines don't all pass Ctrl+F on, so its command is tried too
        let how = '';
        for (const [name, go] of [['Ctrl+F', () => page.keyboard.press('Control+f')], ['Cmd+F', () => page.keyboard.press('Meta+f')], ['its command', () => page.evaluate(() => find(0))]]) {
          await page.click('.monaco-editor .view-lines'); await go(); await page.waitForTimeout(500);
          if (await page.$('.monaco-editor .find-widget.visible')) { how = name; break; }
        }
        res(!!how, `${engine}: the editor's own search opens${how ? ' (' + how + ')' : ''}`);
        await page.keyboard.press('Escape');
        await shot('editor-check-one.png');

        // 4) maximize and back
        const vp = page.viewportSize();
        const before = await (await page.$('[data-pane="0"]')).boundingBox();
        await page.click('[data-max]'); await page.waitForTimeout(400);
        const big = await (await page.$('[data-pane="0"]')).boundingBox();
        res(big.width > vp.width - 40 && big.height > vp.height - 40 && big.width > before.width, `${engine}: the button maximizes the editor (${Math.round(before.width)}×${Math.round(before.height)} → ${Math.round(big.width)}×${Math.round(big.height)})`);
        const edBig = await (await page.$('[data-pane="0"] .monaco-editor')).boundingBox();
        res(edBig.width > vp.width - 80, `${engine}: the editor itself fills the new size`);
        await page.click('[data-max]'); await page.waitForTimeout(400);
        const back = await (await page.$('[data-pane="0"]')).boundingBox();
        res(Math.abs(back.width - before.width) < 3, `${engine}: the same button brings it back`);

        // 5) two files side by side
        await page.click('[data-split]'); await page.waitForSelector('[data-pane="1"] .monaco-editor');
        await page.click('#tree [data-dir="wiki"]'); await page.waitForSelector('#tree [data-file="wiki/home.md"]');
        await page.click('#tree [data-file="wiki/home.md"]');
        await page.waitForFunction(() => state().panes[1] && state().panes[1].path === 'wiki/home.md', null, { timeout: 15000 }).catch(() => {});
        st = await state();
        res(st.panes.length === 2 && st.panes[0].path === 'scripts/backup-nas.ps1' && st.panes[1].path === 'wiki/home.md' && st.panes[1].lang === 'markdown', `${engine}: two files side by side (${st.panes.map(p => p.path).join(' | ')})`);
        const a = await (await page.$('[data-pane="0"]')).boundingBox(), b = await (await page.$('[data-pane="1"]')).boundingBox();
        res(Math.abs(a.y - b.y) < 2 && b.x > a.x + a.width - 2 && Math.abs(a.width - b.width) < 40, `${engine}: they stand next to each other, the same size`);
        await page.evaluate(e => { setValue(0, state().panes[0].value + '\n# left side ' + e); setValue(1, state().panes[1].value + '\nright side ' + e); }, engine);
        await page.click('[data-pane="1"] [data-save]');
        await page.waitForFunction(() => !state().panes[1].dirty, null, { timeout: 8000 }).catch(() => {});
        await page.waitForFunction(() => state().panes[0].dirty, null, { timeout: 5000 }).catch(() => {});
        const three = [disk('wiki/home.md').includes('right side ' + engine), !disk('scripts/backup-nas.ps1').includes('# left side ' + engine), (await state()).panes[0].dirty];
        res(three.every(Boolean), `${engine}: saving the right file leaves the left one unsaved (right saved ${three[0]}, left not on disk ${three[1]}, left marked changed ${three[2]})`);
        await page.click('[data-pane="0"] [data-save]');
        await page.waitForFunction(() => !state().panes[0].dirty, null, { timeout: 8000 }).catch(() => {});
        res(disk('scripts/backup-nas.ps1').includes('# left side ' + engine), `${engine}: the left file is saved on its own`);
        // a file dragged onto a side opens there
        await page.click('#tree [data-dir="devices"]').catch(() => {});
        const drag = await page.dragAndDrop('#tree [data-file="project.yaml"]', '[data-pane="0"] [data-host]').then(() => true).catch(() => false);
        await page.waitForFunction(() => state().panes[0].path === 'project.yaml', null, { timeout: 5000 }).catch(() => {});
        const dropped = (await state()).panes[0].path === 'project.yaml';
        if (dropped) res(true, `${engine}: a file dragged onto the left side opens there`); else info(`${engine}: dragging a file onto a side did not work in this test (drag ${drag}); clicking a side and then the file does`);
        await shot('editor-check-two.png');
        await page.click('[data-max]'); await page.waitForTimeout(300); await shot('editor-check-max.png'); await page.click('[data-max]');
        await page.click('[data-close]'); await page.waitForTimeout(300);
        res((await state()).panes.length === 1, `${engine}: closing the second side leaves one editor`);

        // 1) + 6) nothing from outside, nothing of VS Code
        res(outside.length === 0, `${engine}: nothing was asked from the internet${outside.length ? ' — tried: ' + [...new Set(outside)].join(', ') : ''}`);
        res(ide.length === 0, `${engine}: nothing of the VS Code part was used`);
        const real = errors.filter(e => !/^Canceled/.test(e));
        if (real.length < errors.length) info(`${engine}: ${errors.length - real.length} "Canceled" notice(s) of Monaco itself (it stops its background work when a text is closed) — not counted as errors`);
        res(real.length === 0, `${engine}: no errors on the page${real.length ? ' — ' + real.join(' | ').slice(0, 300) : ''}`);
      } catch (er) { res(false, `${engine}: ${String(er.message).split('\n')[0]}`); }
      finally { await browser.close(); }
    }
  } catch (er) { res(false, 'check: ' + (er.stack || er.message)); }
  finally { await s.stop(); }
  console.log('failed: ' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
