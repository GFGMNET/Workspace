// Checks for the plan "Skills: from the Skills folder" (1.0.2, docs/plans/done/SKILLS-FOLDER.md), point 3 — with the app server
// (PW_SERVER_CMD = 1.0, else 0.x) and a data folder like a real one.
//  1) a new skill is a folder with SKILL.md in data/skills/: it is found while the app runs, and the folder doesn't disturb
//     the app
//  2) a project with the feature Skills gets a skill from the folder by naming it — the whole skill, with its other files;
//     only the named ones; the app shows it like every other skill
//  3) a skill written or changed in the project stays as it is, also when the folder has one with the same name
//  4) a skill that changed in the folder is copied again, unless it was changed inside the project
//  5) the skills projects have today work as before; the hidden note next to a copy doesn't show up anywhere
// readSkillsFolder, isStartText and syncSkills are the check's prototype of the app's logic.
// Usage: node docs/plans/checks/skills-folder-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { startServer } = require('../../../tests/contract/helpers.js');
let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const NOTE = '.from-skills-folder.json';   // what the app copied, next to the copy; hidden (starts with a dot)

// ---------- the check's prototype of the app's logic ----------
// Every file of a skill with its fingerprint, without the note. Paths with / on every system.
function filesOf(dir) {
  const out = {};
  const walk = (d, rel) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name < b.name ? -1 : 1)) {
      const r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) walk(path.join(d, e.name), r);
      else if (r !== NOTE) out[r] = crypto.createHash('sha256').update(fs.readFileSync(path.join(d, e.name))).digest('hex');
    }
  };
  if (fs.existsSync(dir)) walk(dir, '');
  return out;
}
// The Skills folder: every data/skills/<name>/ that has a SKILL.md.
function readSkillsFolder(dataDir) {
  const dir = path.join(dataDir, 'skills');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter(e => e.isDirectory() && !e.name.startsWith('.') && !e.name.startsWith('_') && fs.existsSync(path.join(dir, e.name, 'SKILL.md'))).map(e => e.name).sort();
}
// The empty text the app writes for a new skill: only SKILL.md, and exactly the app's start text (with any description).
function isStartText(skillDir, id) {
  const files = Object.keys(filesOf(skillDir));
  if (!same(files, ['SKILL.md'])) return false;
  const text = fs.readFileSync(path.join(skillDir, 'SKILL.md'), 'utf8').replace(/\r\n/g, '\n');
  const m = text.match(/^---\nname: (.*)\ndescription: .*\n---\n\n# .*\n\n## Instructions\n\n1\. \.\.\.\n$/);
  return !!m && m[1] === id;
}
// For every skill the project has: when the folder has one with that name, and the project's one is still what the app
// itself put there (the empty start text, or the last copy), the folder's skill is copied. Anything else is not touched.
function syncSkills(projectDir, dataDir) {
  const done = { copied: [], updated: [], own: [], same: [] };
  const mine = path.join(projectDir, '.claude', 'skills');
  const folder = readSkillsFolder(dataDir);
  if (!fs.existsSync(mine)) return done;
  for (const e of fs.readdirSync(mine, { withFileTypes: true })) {
    if (!e.isDirectory() || !folder.includes(e.name)) continue;
    const src = path.join(dataDir, 'skills', e.name), dst = path.join(mine, e.name);
    const want = filesOf(src), have = filesOf(dst);
    let note = null; try { note = JSON.parse(fs.readFileSync(path.join(dst, NOTE), 'utf8')).files; } catch {}
    const untouched = note ? same(have, note) : isStartText(dst, e.name);
    if (!untouched) { done.own.push(e.name); continue; }
    if (note && same(want, note)) { done.same.push(e.name); continue; }
    for (const f of Object.keys(have)) if (!(f in want)) fs.rmSync(path.join(dst, ...f.split('/')));
    for (const f of Object.keys(want)) { const to = path.join(dst, ...f.split('/')); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(src, ...f.split('/')), to); }
    fs.writeFileSync(path.join(dst, NOTE), JSON.stringify({ files: want }, null, 2) + '\n');
    (note ? done.updated : done.copied).push(e.name);
  }
  return done;
}

const SKILL = (name, description, body) => `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n\n${body}\n`;

(async () => {
  const s = await startServer();
  try {
    const skillsOf = async slug => (await s.api('GET', `/api/projects/${slug}/f/skills/items`)).body.items;
    const textOf = async (slug, id) => (await s.api('GET', `/api/projects/${slug}/f/skills/items/${id}`)).body.content;
    const put = (name, files) => { for (const [f, t] of Object.entries(files)) { const to = path.join(s.dir, 'skills', name, ...f.split('/')); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, t); } };

    // ---------- 1) the Skills folder ----------
    const feats0 = (await s.api('GET', '/api/features')).body.map(f => f.key).sort(), projs0 = (await s.api('GET', '/api/projects')).body.length;
    put('release', { 'SKILL.md': SKILL('release', 'Use this when asked to publish a new version.', '1. Run the tests.\n2. Write the release notes.'), 'scripts/check.sh': '#!/bin/sh\necho ok\n' });
    put('review', { 'SKILL.md': SKILL('review', 'Use this when asked to review a text.', '1. Read it twice.') });
    fs.mkdirSync(path.join(s.dir, 'skills', 'empty-folder'), { recursive: true });
    fs.writeFileSync(path.join(s.dir, 'skills', 'notes.txt'), 'not a skill');
    res(same(readSkillsFolder(s.dir), ['release', 'review']), 'two skills placed in data/skills/ are found; a folder without SKILL.md and a loose file are not skills');
    const feats1 = (await s.api('GET', '/api/features')).body.map(f => f.key).sort();
    res(same(feats1, feats0) && (await s.api('GET', '/api/projects')).body.length === projs0 && (await s.api('GET', '/api/info')).status === 200, `the folder data/skills/ doesn't disturb the app (features: ${feats1.length}, projects: ${projs0})`);

    // ---------- 2) a project names a skill ----------
    const p = await s.api('POST', '/api/projects', { body: { name: 'With skills' } });
    const slug = p.body.slug, dir = path.join(s.dir, 'projects', slug);
    const py = await s.api('PUT', `/api/projects/${slug}/yaml`, { body: { yaml: 'name: With skills\nskills:\n  - release\n  - title: my-own\n    description: Use this when asked for my own thing.\nchat:\n  permissions: ask\n' } });
    const start = path.join(dir, '.claude', 'skills');
    res(py.status === 200 && isStartText(path.join(start, 'release'), 'release') && isStartText(path.join(start, 'my-own'), 'my-own'), 'today the app writes the empty start text for a named skill — the prototype knows that text (with and without a description)');
    const first = syncSkills(dir, s.dir);
    res(same(first.copied, ['release']) && !first.updated.length && !first.own.length, 'the named skill "release" is copied from the folder into the project');
    res(same(filesOf(path.join(start, 'release')), filesOf(path.join(s.dir, 'skills', 'release'))) && fs.existsSync(path.join(start, 'release', 'scripts', 'check.sh')), 'the whole skill arrives, with its other files (scripts/check.sh)');
    res(!fs.existsSync(path.join(start, 'review')), 'only the named skills: "review" is in the folder but not in the project');
    res(isStartText(path.join(start, 'my-own'), 'my-own'), 'a named skill that is not in the folder keeps the empty start text, as today');
    const list = await skillsOf(slug);
    const rel = list.find(i => i.id === 'release');
    res(same(list.map(i => i.id).sort(), ['my-own', 'release']) && rel && rel.summary === 'Use this when asked to publish a new version.', `the app shows the copied skill like every other skill (${list.map(i => i.id).sort().join(', ')}); the hidden note doesn't show up`);
    res((await textOf(slug, 'release')).includes('2. Write the release notes.'), 'the app opens the copied skill with the text from the folder');
    res(same(syncSkills(dir, s.dir).same, ['release']), 'nothing changed: nothing is copied again');

    // ---------- 4) the skill changes in the folder ----------
    put('release', { 'SKILL.md': SKILL('release', 'Use this when asked to publish a new version.', '1. Run the tests.\n2. Write the release notes.\n3. Tell the team.'), 'reference.md': '# Reference\n' });
    fs.rmSync(path.join(s.dir, 'skills', 'release', 'scripts'), { recursive: true });
    const second = syncSkills(dir, s.dir);
    res(same(second.updated, ['release']) && (await textOf(slug, 'release')).includes('3. Tell the team.'), 'the skill changed in the folder: the project gets the change');
    res(fs.existsSync(path.join(start, 'release', 'reference.md')) && !fs.existsSync(path.join(start, 'release', 'scripts', 'check.sh')), 'a new file of the skill arrives, a file that is gone in the folder goes in the project too');

    // ---------- 3) changed inside the project: never overwritten ----------
    const edited = (await textOf(slug, 'release')) + '\n4. My own step.\n';
    const w = await s.api('PUT', `/api/projects/${slug}/f/skills/items/release`, { body: { content: edited } });
    put('release', { 'SKILL.md': SKILL('release', 'Use this when asked to publish a new version.', 'A completely new text.') });
    const third = syncSkills(dir, s.dir);
    res(w.status === 200 && same(third.own, ['release']) && !third.updated.length && (await textOf(slug, 'release')).includes('4. My own step.'), 'the skill was changed in the app, then changed in the folder: the project keeps its own version');
    // a skill the project wrote itself, and later the folder gets one with the same name
    const own = SKILL('review', 'Use this when asked to review my way.', 'My way.');
    await s.api('POST', `/api/projects/${slug}/f/skills/items`, { body: { title: 'review', content: own } });
    const fourth = syncSkills(dir, s.dir);
    res(same(fourth.own.sort(), ['release', 'review']) && (await textOf(slug, 'review')).includes('My way.'), 'a skill written in the project stays, also when the folder has one with the same name');
    // adding a file of one's own next to a copied skill also makes it the project's own
    const p2 = await s.api('POST', '/api/projects', { body: { name: 'Second' } });
    const dir2 = path.join(s.dir, 'projects', p2.body.slug);
    await s.api('PUT', `/api/projects/${p2.body.slug}/yaml`, { body: { yaml: 'name: Second\nskills:\n  - review\n' } });
    syncSkills(dir2, s.dir);
    fs.writeFileSync(path.join(dir2, '.claude', 'skills', 'review', 'my-notes.md'), 'mine');
    put('review', { 'SKILL.md': SKILL('review', 'Use this when asked to review a text.', '1. Read it three times.') });
    res(same(syncSkills(dir2, s.dir).own, ['review']) && fs.existsSync(path.join(dir2, '.claude', 'skills', 'review', 'my-notes.md')), 'a file of one\'s own next to a copied skill: the skill counts as the project\'s own and is left alone');
    res(same((await skillsOf(p2.body.slug)).map(i => i.id), ['review']), 'the second project has only its own named skill');

    // ---------- 5) as before ----------
    const old = await skillsOf('test-2');
    const oldText = old.length ? await textOf('test-2', old[0].id) : '';
    const untouched = syncSkills(path.join(s.dir, 'projects', 'test-2'), s.dir);
    res(old.length > 0 && !untouched.copied.length && !untouched.updated.length && same((await skillsOf('test-2')).map(i => i.id), old.map(i => i.id)) && (await textOf('test-2', old[0].id)) === oldText, `a project of today with its own skill (${old.map(i => i.id).join(', ')}) is not touched`);
    const made = await s.api('POST', `/api/projects/${slug}/f/skills/items`, { body: { title: 'Brand new', data: { description: 'Use this for something new.' } } });
    res(made.body.id === 'brand-new' && isStartText(path.join(start, 'brand-new'), 'brand-new') && !syncSkills(dir, s.dir).copied.length, '"New skill" with a name that is not in the folder works as today');
    res((await s.api('GET', `/api/projects/${slug}`)).status === 200 && (await s.api('GET', '/api/info')).status === 200, 'the app keeps running with the Skills folder and the copies');
  } finally { await s.stop(); }
  console.log('failed: ' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
