// The Editor (plan docs/plans/done/EDITOR.md): the switch Project / Files on a project's page; Files shows the project's file
// list and the Monaco editor packed into the app — open, change, save, maximize, two files side by side. The VS Code tab
// and its buttons are gone. Runs in Chromium (like WebView2 on Windows) and WebKit (like WebKitGTK on Linux).
// Usage: node dev/tests/ui/editor.test.js   (needs: npm i --no-save playwright; npx playwright install chromium webkit)
//   UI_ENGINES=chromium  only that engine · UI_CHANNEL=chrome  an installed Chrome · UI_SHOTS=<folder>  pictures
'use strict';
const fs = require('fs');
const path = require('path');
const pw = require('playwright');
const { startServer } = require('../contract/helpers.js');
const D = process.env.UI_SHOTS || '';
let fails = 0;
(async () => {
  const s = await startServer();
  const B = `http://127.0.0.1:${s.port}/`;
  const P = path.join(s.dir, 'projects', 'home-lab');
  const disk = rel => fs.readFileSync(path.join(P, rel), 'utf8');
  for (const name of (process.env.UI_ENGINES || 'chromium,webkit').split(',')) {
    const b = await pw[name].launch(name === 'chromium' && process.env.UI_CHANNEL ? { channel: process.env.UI_CHANNEL } : {});
    const page = await b.newPage({ viewport: { width: 1360, height: 860 } });
    const errs = [], outside = [], ide = [];
    page.on('pageerror', e => { if (!/^Canceled/.test(e.message)) errs.push(e.message); });
    await page.route('**/*', r => { const u = new URL(r.request().url()); if (u.hostname !== '127.0.0.1' && u.protocol !== 'data:' && u.protocol !== 'blob:') { outside.push(u.host); return r.abort(); } if (/^\/(api\/)?ide/.test(u.pathname) || u.pathname === '/api/fs/vscode') ide.push(u.pathname); return r.continue(); });
    const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + name + ': ' + m); if (!c) fails++; };
    const st = () => page.evaluate(() => edState());
    const shot = async n => { if (D && name === 'chromium') await page.screenshot({ path: path.join(D, n) }); };
    try {
      await page.goto(B + '#/p/home-lab/_overview'); await page.waitForSelector('#ptabs .tab');
      const tabs = await page.$$eval('#ptabs .tab, #ptabs [role=menuitem]', t => t.map(x => x.textContent.trim()));
      ok(!tabs.some(t => /VS Code/.test(t)), 'no VS Code tab any more (' + tabs.filter(Boolean).join(', ') + ')');
      ok((await page.$$eval('.pswitch button', x => x.map(e => e.textContent + (e.classList.contains('on') ? '*' : '')).join(' '))) === 'Project* Files', 'the switch Project / Files is on the project page, Project is on');
      await page.click('[data-pview="files"]'); await page.waitForSelector('[data-editor] .monaco-editor', { timeout: 60000 });
      ok(page.url().endsWith('#/p/home-lab/_editor') && await page.$eval('#ptabs', e => e.getBoundingClientRect().height === 0), 'Files opens the Editor; the tab row is away');
      ok(await page.$$eval('[data-edtree] [data-file], [data-edtree] [data-dir]', x => x.length) > 3, 'the project\'s file list is there');
      // open, change, save
      await page.click('[data-edtree] [data-dir="scripts"]'); await page.click('[data-edtree] [data-file="scripts/backup-nas.ps1"]');
      await page.waitForFunction(() => edState().panes[0].path === 'scripts/backup-nas.ps1');
      let e = await st();
      ok(e.panes[0].value === disk('scripts/backup-nas.ps1') && e.panes[0].lang === 'powershell', 'a file opens with its text, as ' + e.panes[0].lang);
      await page.click('.monaco-editor .view-lines'); await page.keyboard.press('Control+End'); await page.keyboard.type('\n# typed ' + name);
      await page.waitForFunction(() => edState().panes[0].dirty);
      ok((await page.$eval('[data-pane="0"] [data-dirty]', x => x.textContent)).includes('changed'), 'typing marks the file "changed"');
      await page.click('[data-pane="0"] [data-save]'); await page.waitForFunction(() => !edState().panes[0].dirty);
      ok(disk('scripts/backup-nas.ps1').includes('# typed ' + name), 'Save writes the file');
      await page.waitForTimeout(900);    // the app hears that a file changed: the Editor must stay as it is
      ok(!!(await page.$('[data-editor] .monaco-editor')) && (await st()).panes[0].path === 'scripts/backup-nas.ps1', 'after saving the Editor stays as it is');
      await shot('E1-editor.png');
      // maximize and back
      const vp = page.viewportSize(); const n0 = await (await page.$('[data-pane="0"]')).boundingBox();
      await page.click('[data-max]'); await page.waitForTimeout(400);
      const big = await (await page.$('[data-pane="0"]')).boundingBox();
      ok(big.width > vp.width - 40 && big.height > vp.height - 40, `maximize fills the window (${Math.round(n0.width)}×${Math.round(n0.height)} → ${Math.round(big.width)}×${Math.round(big.height)})`);
      ok((await st()).panes[0].path === 'scripts/backup-nas.ps1' && (await (await page.$('[data-pane="0"] .monaco-editor')).boundingBox()).width > vp.width - 80, 'the file is still open, the editor fills the new size');
      await page.click('[data-max]'); await page.waitForTimeout(400);
      ok(Math.abs((await (await page.$('[data-pane="0"]')).boundingBox()).width - n0.width) < 3, 'the same button brings it back');
      // two files side by side
      await page.click('[data-split]'); await page.waitForSelector('[data-pane="1"] .monaco-editor');
      await page.click('[data-edtree] [data-dir="wiki"]'); await page.click('[data-edtree] [data-file="wiki/home.md"]');
      await page.waitForFunction(() => edState().panes[1] && edState().panes[1].path === 'wiki/home.md');
      e = await st();
      ok(e.panes[0].path === 'scripts/backup-nas.ps1' && e.panes[1].lang === 'markdown', 'two files side by side (' + e.panes.map(x => x.path).join(' | ') + ')');
      await page.click('[data-pane="1"] .monaco-editor .view-lines'); await page.keyboard.press('Control+End'); await page.keyboard.type('\nright ' + name);
      await page.click('[data-pane="0"] .monaco-editor .view-lines'); await page.keyboard.press('Control+End'); await page.keyboard.type('\n# left ' + name);
      await page.waitForFunction(() => edState().panes.every(x => x.dirty));
      await page.click('[data-pane="1"] [data-save]'); await page.waitForFunction(() => !edState().panes[1].dirty);
      ok(disk('wiki/home.md').includes('right ' + name) && !disk('scripts/backup-nas.ps1').includes('# left ' + name) && (await st()).panes[0].dirty, 'saving the right file leaves the left one unsaved');
      await shot('E2-two.png');
      // leaving and coming back: what is open stays, also the unsaved text
      page.once('dialog', d => d.accept());
      await page.click('[data-pview="project"]'); await page.waitForSelector('#ptabs .tab.active');
      ok(!(await page.$('[data-editor]')) && /_overview$/.test(page.url()), 'Project goes back to the tab that was open');
      await page.click('[data-pview="files"]'); await page.waitForSelector('[data-pane="1"] .monaco-editor');
      e = await st();
      ok(e.panes.length === 2 && e.panes[0].dirty && e.panes[0].value.includes('# left ' + name) && e.panes[1].path === 'wiki/home.md', 'back in Files: both files are still open, the unsaved text is still there');
      await page.click('[data-pane="0"] [data-save]'); await page.waitForFunction(() => !edState().panes[0].dirty);
      ok(disk('scripts/backup-nas.ps1').includes('# left ' + name), 'the left file is saved on its own');
      await page.click('[data-close]'); await page.waitForTimeout(300);
      ok((await st()).panes.length === 1, 'closing the second side leaves one editor');
      // dark and light follow the app
      const cls = () => page.$eval('[data-editor] .monaco-editor', x => x.className);
      await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; }); await page.waitForTimeout(300);
      const dark = await cls();
      await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; }); await page.waitForTimeout(300);
      ok(/vs-dark/.test(dark) && !/vs-dark/.test(await cls()), 'the editor follows the app\'s light and dark');
      // an old link to the VS Code tab opens the Editor; a project that hid the VS Code tab opens
      await page.goto(B + '#/p/home-lab/_ide'); await page.waitForSelector('[data-editor] .monaco-editor', { timeout: 30000 });
      ok(page.url().endsWith('/_editor'), 'an old link to the VS Code tab opens the Editor');
      await page.click('[data-pview="project"]'); await page.waitForSelector('#ptabs .tab.active');
      await page.goto(B + '#/p/home-lab/scripts'); await page.waitForSelector('.explorer');
      ok(!(await page.$eval('#fbody', x => x.textContent)).includes('VS Code'), 'no "Open in VS Code" in the Scripts tab');
      await page.goto(B + '#/p/home-lab/_files/scripts/backup-nas.ps1'); await page.waitForSelector('.explorer .pane .bar');
      ok(!(await page.$eval('#fbody', x => x.textContent)).includes('VS Code'), 'no "Open in VS Code" in the Explorer');
      // menu on top
      await page.goto(B + '#/p/home-lab/_editor'); await page.waitForSelector('[data-editor] .monaco-editor');
      await page.click('[data-action="layout"]'); await page.waitForTimeout(400);
      const w = await (await page.$('[data-editor]')).boundingBox(), fb = await (await page.$('.wrap')).boundingBox();
      ok(w.width > 1000 && w.width > fb.width - 80, `with the menu on top the Editor uses the whole width of the page (${Math.round(w.width)} of ${Math.round(fb.width)} px)`);
      await shot('E3-top.png');
      await page.click('[data-action="layout"]');
      ok(outside.length === 0, 'nothing was asked from the internet' + (outside.length ? ' — ' + [...new Set(outside)].join(', ') : ''));
      ok(ide.length === 0, 'nothing of the VS Code part was used' + (ide.length ? ' — ' + ide.join(', ') : ''));
      ok(errs.length === 0, 'no errors on the page' + (errs.length ? ' — ' + errs.join(' | ').slice(0, 300) : ''));
    } catch (er) { ok(false, String(er.message).split('\n')[0]); }
    await b.close();
  }
  await s.stop();
  console.log('failed: ' + fails);
  process.exit(fails ? 1 : 0);
})();
