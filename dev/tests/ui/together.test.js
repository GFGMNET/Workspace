// Working together in the Editor (plan docs/plans/done/WORKING-TOGETHER.md, function 8): Mike and Anna, each with their own
// app on one shared folder, have the same file open. What Mike types appears in Anna's open file without Mike saving and
// without Anna reloading, the bar above her file shows his name, and both can type in the file at the same time.
// Only with the Rust server (PW_SERVER_CMD). Usage: node dev/tests/ui/together.test.js   (needs playwright, see editor.test.js)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const pw = require('playwright');
const { startServer } = require('../contract/helpers.js');
const P = require('../paths');
if (!process.env.PW_SERVER_CMD) { console.log('skipped: only with the Rust server (PW_SERVER_CMD)'); process.exit(0); }
let fails = 0;
(async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-together-ui-'));
  const shared = path.join(root, 'shared'); fs.mkdirSync(shared);
  const pc = async name => {
    const install = path.join(root, name, 'Workspace');
    for (const rel of [P.SCREENS, P.DEFAULT, P.EXAMPLES]) fs.cpSync(P.at(rel), path.join(install, ...rel.split('/')), { recursive: true });
    fs.writeFileSync(path.join(install, 'workspace.yaml'), `data: "${shared.replace(/\\/g, '/')}"\n`);
    const s = await startServer({ examples: false, env: { WORKSPACE_DIR: '', PW_INSTALL: install, PW_LOCAL_DIR: path.join(root, name, 'local'), PW_USER: name } });
    s.pages = (await s.api('GET', '/api/info')).body.root; return s;
  };
  const mike = await pc('Mike'), anna = await pc('Anna');
  const slug = (await mike.api('POST', '/api/projects', { body: { yaml: 'name: New game\nfiles:\n' } })).body.slug;
  const START = 'extends Node\n\nfunc _ready():\n\tpass\n';
  await mike.api('PUT', `/api/fs/file?scope=p/${slug}&path=player.gd&create=1`, { body: { content: START } });
  const file = s => path.join(s.pages, 'projects', slug, 'player.gd');
  const wait = async (what, fn, ms = 30000) => { const end = Date.now() + ms; for (;;) { try { if (await fn()) return true; } catch {} if (Date.now() > end) return false; await new Promise(r => setTimeout(r, 300)); } };
  for (const name of (process.env.UI_ENGINES || 'chromium,webkit').split(',')) {
    const ok = (c, m) => { console.log((c ? 'ok    ' : 'FAIL  ') + name + ': ' + m); if (!c) fails++; };
    const b = await pw[name].launch(name === 'chromium' && process.env.UI_CHANNEL ? { channel: process.env.UI_CHANNEL } : {});
    const errs = [];
    const open = async s => {
      const page = await b.newPage({ viewport: { width: 1200, height: 800 } });
      page.on('pageerror', e => { if (!/^Canceled/.test(e.message)) errs.push(e.message); });
      await page.goto(`http://127.0.0.1:${s.port}/#/p/${slug}/_editor`); await page.waitForSelector('[data-editor] .monaco-editor', { timeout: 60000 });
      await page.click('[data-edtree] [data-file="player.gd"]'); await page.waitForFunction(() => edState().panes[0].path === 'player.gd');
      return page;
    };
    const text = page => page.evaluate(() => edState().panes[0].value.replace(/\r\n/g, '\n'));
    try {
      ok(await wait('', () => fs.existsSync(file(anna))), 'the file Mike made is on Anna\'s PC');
      const pm = await open(mike), pa = await open(anna);
      const line = `func shoot_${name}():`;
      await pm.click('.monaco-editor .view-lines'); await pm.keyboard.press('Control+End'); await pm.keyboard.type(line);      // Mike types; he does not save
      ok(await wait('', async () => (await text(pa)).includes(line)), 'the line Mike is typing appears in the file Anna has open — he did not save, she did not reload');
      const who = await pa.$eval('[data-who]', e => (e.hidden ? '' : e.textContent));
      ok(who === 'Mike', `the bar above Anna's file shows who is changing it ("${who}")`);
      ok((await pa.$$eval('.edbar', b => b.length)) === 1 && (await pa.$$eval('.edbar .chip', c => c.length)) === 2, 'the name is a small label in the bar that was already there — no new part of the screen');
      ok(await wait('', async () => fs.readFileSync(file(mike), 'utf8').includes(line)), 'what Mike typed was written down by itself');
      // both type at the same time, in different places
      const top = `# by Anna in ${name}`;
      await pa.click('.monaco-editor .view-lines'); await pa.keyboard.press('Control+Home'); await pa.keyboard.type(top); await pa.keyboard.press('Enter');
      await pm.keyboard.press('Enter'); await pm.keyboard.type('\tbullets -= 1');
      ok(await wait('', async () => { const [m, a] = [await text(pm), await text(pa)]; return m === a && m.includes(top) && m.includes('bullets -= 1') && m.includes(line); }), 'both typed in the same file at the same time: both screens show the same text with both people\'s lines');
      ok(await wait('', () => fs.readFileSync(file(mike), 'utf8') === fs.readFileSync(file(anna), 'utf8') && fs.readFileSync(file(anna), 'utf8').includes(top)), 'and the file is the same on both PCs');
      ok((await text(pa)).startsWith(top) && (await text(pa)).includes(START.trim().split('\n')[0]), 'nothing of the file was lost');
      ok(errs.length === 0, 'no errors on the pages' + (errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''));
    } catch (e) { ok(false, e.message.split('\n')[0]); }
    await b.close();
  }
  await mike.stop(); await anna.stop();
  fs.rmSync(root, { recursive: true, force: true });
  console.log('failed: ' + fails); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
