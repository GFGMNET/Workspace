// Checks for docs/plans/done/DASHBOARD-OVERVIEW-BLOCKS.md, point 3.
// 1) The data of the four old Overview parts (Tiles, Coming up, Open tasks, Recently changed) and of the home page
//    ("Coming up in all projects") comes from the app server (PW_SERVER_CMD) with the examples.
// 2) Test page with the app's real styles, in Chromium and WebKit (the engines behind the app's window on Windows and
//    Linux): the dashboard starts empty; "Add block" offers the four parts; each one shows exactly what the old part
//    shows; they are added, moved, resized and removed like every block; Save.
// 3) What the test page saved is written by the app server into project.yaml, loaded again and kept.
// Usage: node docs/plans/checks/dashboard-overview-blocks-check.js
//   CHECK_ENGINES=chromium  only that engine · CHECK_CHANNEL=chrome  use an installed Chrome · SHOT_DIR=<folder>  save pictures
'use strict';
const fs = require('fs');
const path = require('path');
const { startServer } = require('../../../tests/contract/helpers.js');
const pw = require('playwright');

const RUST = !!process.env.PW_SERVER_CMD;
const ENGINES = (process.env.CHECK_ENGINES || 'chromium,webkit').split(',');
const SHOTS = process.env.SHOT_DIR;
const PARTS = { tiles: 'Tiles', upcoming: 'Coming up', open: 'Open tasks', recent: 'Recently changed' };
let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const info = msg => console.log('info  ' + msg);

async function ui(engine, P, OV, ITEMS) {
  const browser = await pw[engine].launch(engine === 'chromium' && process.env.CHECK_CHANNEL ? { channel: process.env.CHECK_CHANNEL } : {});
  try {
    const page = await browser.newPage({ viewport: { width: 1150, height: 900 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.goto('file://' + path.join(__dirname, 'dashboard-overview-blocks-prototype.html').replace(/\\/g, '/'));
    await page.evaluate(([p, o, i]) => start(p, o, i), [P, OV, ITEMS]);
    const state = () => page.evaluate(() => state());
    const shot = async name => { if (SHOTS && engine === 'chromium') await page.screenshot({ path: path.join(SHOTS, name) }); };

    res(await page.$$eval('.dblk', x => x.length) === 0 && !!(await page.$('[data-dedit]')), `${engine}: the dashboard starts empty, only "Edit" is there`);
    res(await page.$$eval('[data-dash] .ovtile, [data-dash] .ovcard', x => x.length) === 0, `${engine}: nothing of the old dashboard is on the page by itself`);

    await page.click('[data-dedit]');
    await page.click('[data-dadd]');
    const opts = await page.$$eval('#dw option', o => o.map(x => x.textContent));
    res(JSON.stringify(opts.slice(0, 4)) === JSON.stringify(Object.values(PARTS)), `${engine}: "What" offers the four old parts (${opts.slice(0, 4).join(', ')})`);
    res(opts.length > 4, `${engine}: "What" still offers the project's features (${opts.slice(4).join(', ')})`);
    res(await page.$eval('[data-dopt]', e => e.hidden), `${engine}: an old part has no settings (Show as, Filter, How many are hidden)`);
    await page.selectOption('#dw', opts.length > 4 ? { index: 4 } : { index: 0 });
    res(!(await page.$eval('[data-dopt]', e => e.hidden)), `${engine}: a feature still has its settings`);
    await page.selectOption('#dw', 'overview:upcoming');
    await shot('dashboard-overview-add.png');
    await page.click('.modal [data-x]');

    const add = async kind => { await page.click('[data-dadd]'); await page.selectOption('#dw', 'overview:' + kind); await page.click('.modal button[type=submit]'); };
    for (const kind of Object.keys(PARTS)) {
      await add(kind);
      res((await state()).split(',').some(s => s.startsWith(kind + ':')), `${engine}: add "${PARTS[kind]}" as a block`);
      const same = await page.evaluate(k => same(k), kind);
      const rows = await page.$$eval(`.dblk[data-part="${kind}"] a`, a => a.length);
      res(same === 'same', `${engine}: the block "${PARTS[kind]}" shows exactly what the old part shows (${rows} entries with links) — ${same}`);
    }
    if (ITEMS.tasks) { await page.click('[data-dadd]'); await page.selectOption('#dw', 'tasks'); await page.click('.modal button[type=submit]'); res((await state()).includes('tasks:1x1'), `${engine}: a feature block (Tasks as a number) next to them, as before`); }
    await shot('dashboard-overview-edit.png');

    // move: drag "Coming up" onto "Open tasks"
    const order = async () => (await state()).split(',').map(s => s.split(':')[0]);
    const before = await order();
    await page.evaluate(() => scrollTo(0, 0));
    const a = await (await page.$('.dblk[data-part="upcoming"]')).boundingBox(), b = await (await page.$('.dblk[data-part="open"]')).boundingBox();
    await page.mouse.move(a.x + 30, a.y + 16); await page.mouse.down();
    await page.mouse.move(b.x + 40, b.y + 40, { steps: 8 }); await page.mouse.up();
    const after = await order();
    res(before.indexOf('upcoming') < before.indexOf('open') && after.indexOf('upcoming') > after.indexOf('open'), `${engine}: move an old part with the mouse (${before.join(' ')} → ${after.join(' ')})`);

    // resize: "Recently changed" from 2 wide, 3 high to 3 wide, 2 high
    const id = await page.$eval('.dblk[data-part="recent"]', e => e.dataset.id);
    const corner = await page.$(`[data-drs="${id}"]`); await corner.scrollIntoViewIfNeeded();
    const r = await corner.boundingBox();
    await page.mouse.move(r.x + 8, r.y + 8); await page.mouse.down();
    await page.mouse.move(r.x + 8 + 260, r.y + 8 - 110, { steps: 8 }); await page.mouse.up();
    res((await state()).includes('recent:3x2'), `${engine}: resize an old part with the mouse (${await state()})`);
    res(await page.evaluate(() => same('recent')) === 'same', `${engine}: after resizing it still shows the same`);

    // remove and add again
    await page.click(`.dblk[data-part="tiles"] [data-ddel]`);
    res(!(await state()).includes('tiles:'), `${engine}: remove an old part`);
    await add('tiles');

    await page.click('[data-dsave]');
    const saved = await page.evaluate(() => window.saved);
    res(saved.filter(x => x.what === 'overview').length === 4 && !(await page.$('.dgrid.editing')), `${engine}: Save keeps the four parts (${saved.map(x => x.what === 'overview' ? x.show : x.what).join(', ')})`);
    await page.evaluate(() => { document.querySelectorAll('.toast').forEach(t => t.remove()); scrollTo(0, 0); });
    await shot('dashboard-overview-blocks.png');
    res(errors.length === 0, `${engine}: no errors on the page${errors.length ? ' — ' + errors.join(' | ') : ''}`);
    return saved;
  } finally { await browser.close(); }
}

(async () => {
  const s = await startServer();
  try {
    // 1) data
    const iso = d => d.toISOString().slice(0, 10), soon = new Date(Date.now() + 3 * 864e5);
    await s.api('POST', '/api/projects/home-lab/f/tasks/items', { body: { title: 'Order the new switch', data: { title: 'Order the new switch', status: 'To do', owner: 'Kim', due: iso(soon) } } });
    await s.api('POST', '/api/projects/home-lab/f/tasks/items', { body: { title: 'Renew the domain', data: { title: 'Renew the domain', status: 'To do', due: '2020-01-01' } } });
    const o = (await s.api('GET', '/api/projects/home-lab/overview')).body;
    res(Array.isArray(o.tiles) && o.tiles.length > 0, `data: Tiles — ${o.tiles && o.tiles.length} features with their count`);
    res(Array.isArray(o.upcoming) && o.upcoming.some(u => u.overdue) && o.upcoming.some(u => !u.overdue), `data: Coming up — ${o.upcoming && o.upcoming.length} dates in the next ${o.days} days, overdue ones marked`);
    res(Array.isArray(o.open) && o.open.length > 0 && typeof o.openTotal === 'number', `data: Open tasks — ${o.open && o.open.length} of ${o.openTotal}`);
    res(Array.isArray(o.recent) && o.recent.length > 0, `data: Recently changed — ${o.recent && o.recent.length} entries`);
    const due = await s.api('GET', '/api/due?days=14');
    res(due.status === 200 && due.body.items.some(i => i.title === 'Renew the domain'), `data: the home page's "Coming up in all projects" has its data (${due.body.items && due.body.items.length} entries)`);
    const prj = (await s.api('GET', '/api/projects/home-lab')).body;
    const P = { slug: prj.slug, features: prj.features };
    const tasks = (await s.api('GET', '/api/projects/home-lab/f/tasks/items')).body;
    const ITEMS = { tasks: (Array.isArray(tasks) ? tasks : tasks.items || []).map(t => ({ id: t.id, title: t.title })) };

    // 2) the screen
    let saved = null;
    for (const e of ENGINES) { try { saved = (await ui(e, P, o, ITEMS)) || saved; } catch (er) { res(false, `${e}: ${er.message}`); } }

    // 3) saved by the app server
    if (!RUST) info('saving: skipped here — only the 1.0 app server (PW_SERVER_CMD) saves a dashboard');
    else if (!saved) res(false, 'saving: nothing to save, the screen check did not finish');
    else {
      const y0 = prj.yaml || fs.readFileSync(prj.yamlPath, 'utf8');
      await s.api('PUT', '/api/projects/home-lab/yaml', { body: { yaml: '# keep this comment\n' + y0 } });
      const put = await s.api('PUT', '/api/projects/home-lab/dashboard', { body: { blocks: saved } });
      res(put.status === 200, `saving: the app server takes the dashboard of the test page${put.status === 200 ? '' : ' — ' + put.status + ' ' + JSON.stringify(put.body).slice(0, 200)}`);
      const dash = (put.body && put.body.meta && put.body.meta.dashboard) || [];
      const parts = dash.filter(b => b.what === 'overview');
      res(parts.length === 4 && Object.keys(PARTS).every(k => parts.some(b => b.show === k)), `saving: all four parts are in the project (${parts.map(b => b.show).join(', ')})`);
      res(parts.every(b => b.filter === undefined && b.count === undefined && b.w >= 1 && b.h >= 1), 'saving: an old part has place and size, no filter and no "how many"');
      res(dash.some(b => b.what === 'tasks' && b.show === 'number'), 'saving: a feature block next to them is saved as before');
      const yaml = fs.readFileSync(put.body.yamlPath, 'utf8');
      res(/what: overview/.test(yaml) && /show: upcoming/.test(yaml) && yaml.includes('# keep this comment'), 'saving: written into project.yaml, comments stay');
      const add = await s.api('POST', '/api/projects/home-lab/features', { body: { key: 'contacts' } });
      if (add.status !== 200) info('add feature: ' + add.status + ' ' + JSON.stringify(add.body).slice(0, 200));
      const again = (await s.api('GET', '/api/projects/home-lab')).body;
      res((again.meta.dashboard || []).filter(b => b.what === 'overview').length === 4, 'saving: loaded again and kept after the project is changed');
      res(!again.features.some(f => f.key === 'overview' || f.key === 'dashboard'), 'saving: no new tab appears in the project');
      const bad = await s.api('PUT', '/api/projects/home-lab/dashboard', { body: { blocks: [{ what: 'overview', show: 'nonsense' }] } });
      res(bad.status === 400, `saving: an unknown part is refused (${bad.status})`);
      const np = await s.api('POST', '/api/projects', { body: { name: 'Fresh one' } });
      const fresh = (await s.api('GET', `/api/projects/${np.body.slug}`)).body;
      res(fresh.meta.dashboard === undefined, 'start: a new project has an empty dashboard');
      const other = (await s.api('GET', '/api/projects')).body.find(p => p.slug !== 'home-lab' && p.slug !== np.body.slug);
      if (other) res((await s.api('GET', `/api/projects/${other.slug}`)).body.meta.dashboard === undefined, `start: another existing project (${other.slug}) has an empty dashboard`);
    }
  } catch (er) { res(false, 'check: ' + (er.stack || er.message)); }
  finally { await s.stop(); }
  console.log('failed: ' + fails);
  process.exit(fails ? 1 : 0);
})();
