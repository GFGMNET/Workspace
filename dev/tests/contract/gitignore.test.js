// A .gitignore in every new project (plan docs/plans/done/GITIGNORE.md, #124, 1.0.3): a new project — blank, from a template, or
// an example project — gets the file; one that is already there is never changed; existing projects and projects with
// location: get none. Only the Rust server (1.0) writes it, so the tests are skipped against the 0.x Node server.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer } = require('./helpers');
const P = require('../paths');

const RUST = !!process.env.PW_SERVER_CMD;
// the file as the plan has it (part 8b)
const WANT = fs.readFileSync(P.at(P.PLANS_DONE, 'GITIGNORE.md'), 'utf8').replace(/\r\n/g, '\n').split('### 8b) The file')[1].split('```gitignore\n')[1].split('```')[0];
let s, outside;
const gi = slug => path.join(s.dir, 'projects', slug, '.gitignore');
before(async () => {
  if (!RUST) return;
  outside = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-gi-loc-'));
  s = await startServer({ examples: false, setup: dir => { fs.mkdirSync(path.join(dir, 'projects', 'old-one'), { recursive: true }); fs.writeFileSync(path.join(dir, 'projects', 'old-one', 'project.yaml'), 'name: Old one\nwiki:\n  - Home\n'); } });
});
after(() => s && s.stop());

test('a new project gets the .gitignore of the plan; comments stand on their own lines', { skip: !RUST }, async () => {
  assert.ok(WANT.split('\n').every(l => !/\S\s+#/.test(l)), 'no comment behind a name');
  const a = await s.api('POST', '/api/projects', { body: { name: 'Brand new' } });
  assert.equal(a.status, 200); assert.equal(fs.readFileSync(gi(a.body.slug), 'utf8'), WANT);
  const p = (await s.api('GET', `/api/projects/${a.body.slug}`)).body;
  assert.ok(!p.error && !p.features.some(f => /gitignore/i.test(f.key)), 'the file disturbs nothing');
  // changed or deleted by the user: the app leaves it alone
  fs.writeFileSync(gi(a.body.slug), '# mine\n');
  await s.api('PUT', `/api/projects/${a.body.slug}/yaml`, { body: { yaml: 'name: Brand new\nwiki:\n  - Home\n' } });
  assert.equal(fs.readFileSync(gi(a.body.slug), 'utf8'), '# mine\n');
  fs.rmSync(gi(a.body.slug));
  await s.api('PUT', `/api/projects/${a.body.slug}/yaml`, { body: { yaml: 'name: Brand new\nwiki:\n  - Home\ntasks: {}\n' } });
  assert.ok(!fs.existsSync(gi(a.body.slug)), 'not written again');
});

test('example projects and a project from a template get it; an existing project and one with location: do not', { skip: !RUST }, async () => {
  await s.api('GET', '/api/projects/old-one'); await s.api('PUT', '/api/projects/old-one/yaml', { body: { yaml: 'name: Old one\nwiki:\n  - Home\ntasks: {}\n' } });
  assert.ok(!fs.existsSync(gi('old-one')), 'an existing project gets nothing');
  const added = (await s.api('POST', '/api/examples', { body: {} })).body.added;
  const withLoc = added.filter(x => /^location:/m.test(fs.readFileSync(path.join(s.dir, 'projects', x, 'project.yaml'), 'utf8')));
  for (const x of added) assert.equal(fs.existsSync(gi(x)), !withLoc.includes(x), x);
  assert.ok(withLoc.length >= 1 && added.length > withLoc.length);
  const t = await s.api('POST', '/api/projects/home-lab/template', { body: { name: 'Lab template', description: 'd', content: true } });
  const c = await s.api('POST', '/api/projects', { body: { name: 'From template', yaml: t.body.yaml.replace(/^name:.*$/m, 'name: From template'), template: t.body.id } });
  assert.equal(c.status, 200); assert.ok(fs.existsSync(gi(c.body.slug)));
  const e = await s.api('POST', '/api/projects', { body: { name: 'Elsewhere', yaml: `name: Elsewhere\nlocation: ${JSON.stringify(outside)}\nwiki:\n  - Home\n` } });
  assert.equal(e.status, 200); assert.ok(!fs.existsSync(gi(e.body.slug)) && !fs.existsSync(path.join(outside, '.gitignore')));
});
