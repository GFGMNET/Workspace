// Skills from the Skills folder (plan SKILLS-FOLDER, 1.0.2): one folder per skill in data/skills/, with its SKILL.md. A
// project uses one by naming it; the app copies it into the project's Skills folder (skills/ since plan ANY-LLM; .claude/skills/
// in older projects). Before Claude CLI starts, the app copies the skills into .claude/skills/, where Claude CLI finds them. A skill that changed in the folder is copied again — unless it was changed inside the project.
// Only the Rust server (1.0) has this feature, so the tests are skipped against the 0.x Node server.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { startServer } = require('./helpers');

const RUST = !!process.env.PW_SERVER_CMD;
const NOTE = '.from-skills-folder.json';   // what the app copied, next to the copy
const START = /^---\nname: (.*)\ndescription: .*\n---\n\n# .*\n\n## Instructions\n\n1\. \.\.\.\n$/;   // the empty text of a new skill
let s, slug, mine;
const SKILL = (name, description, body) => `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n\n${body}\n`;
const put = (name, files) => { for (const [f, t] of Object.entries(files)) { const to = path.join(s.dir, 'skills', name, ...f.split('/')); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.writeFileSync(to, t); } };
const skills = async p => (await s.api('GET', `/api/projects/${p}/f/skills/items`)).body.items;   // what the Skills tab asks for
const textOf = async (p, id) => (await s.api('GET', `/api/projects/${p}/f/skills/items/${id}`)).body.content;
const disk = (...parts) => path.join(mine, ...parts);
const read = (...parts) => fs.readFileSync(disk(...parts), 'utf8');
const RELEASE = SKILL('release', 'Use this when asked to publish a new version.', '1. Run the tests.\n2. Write the release notes.');

before(async () => {
  if (!RUST) return;
  s = await startServer();
  put('release', { 'SKILL.md': RELEASE, 'scripts/check.sh': '#!/bin/sh\necho ok\n' });
  put('review', { 'SKILL.md': SKILL('review', 'Use this when asked to review a text.', '1. Read it twice.') });
  fs.mkdirSync(path.join(s.dir, 'skills', 'empty-folder'), { recursive: true });   // no SKILL.md: not a skill
  fs.writeFileSync(path.join(s.dir, 'skills', 'notes.txt'), 'not a skill');
  slug = (await s.api('POST', '/api/projects', { body: { name: 'With skills' } })).body.slug;
  mine = path.join(s.dir, 'projects', slug, 'skills');
  const r = await s.api('PUT', `/api/projects/${slug}/yaml`, { body: { yaml: 'name: With skills\nskills:\n  - release\n  - title: my-own\n    description: Use this when asked for my own thing.\nchat:\n  permissions: ask\n' } });
  assert.equal(r.status, 200);
});
after(() => s && s.stop());

test('a skill a project names is copied from data/skills, the whole skill; only the named ones', { skip: !RUST }, async () => {
  assert.equal(read('release', 'SKILL.md'), RELEASE);
  assert.equal(read('release', 'scripts', 'check.sh'), '#!/bin/sh\necho ok\n', 'with its other files');
  assert.ok(fs.existsSync(disk('release', NOTE)), 'the app remembers what it copied');
  assert.ok(!fs.existsSync(disk('review')), '"review" is in the folder but not named in this project');
  assert.match(read('my-own', 'SKILL.md'), START, 'a named skill that is not in the folder starts empty, as before');
  assert.ok(!fs.existsSync(disk('my-own', NOTE)));
  const list = await skills(slug);
  assert.deepEqual(list.map(i => i.id).sort(), ['my-own', 'release'], 'shown like every other skill; the hidden note is not an item');
  assert.equal(list.find(i => i.id === 'release').summary, 'Use this when asked to publish a new version.');
  assert.ok((await textOf(slug, 'release')).includes('2. Write the release notes.'));
  assert.equal((await s.api('GET', '/api/info')).status, 200, 'the folder data/skills does not disturb the app');
});

test('"New skill" with the name of a skill in the folder gets that skill; another name starts empty as before', { skip: !RUST }, async () => {
  const made = await s.api('POST', `/api/projects/${slug}/f/skills/items`, { body: { title: 'review' } });
  assert.equal(made.body.id, 'review');
  assert.ok((await textOf(slug, 'review')).includes('1. Read it twice.'));
  const fresh = await s.api('POST', `/api/projects/${slug}/f/skills/items`, { body: { title: 'Brand new', data: { description: 'Use this for something new.' } } });
  assert.equal(fresh.body.id, 'brand-new');
  assert.match(read('brand-new', 'SKILL.md'), START);
  assert.ok(read('brand-new', 'SKILL.md').includes('description: Use this for something new.'));
});

test('a skill that changed in the folder is copied again: when the Skills tab is opened and when a chat begins', { skip: !RUST }, async () => {
  put('release', { 'SKILL.md': RELEASE + '3. Tell the team.\n', 'reference.md': '# Reference\n' });
  fs.rmSync(path.join(s.dir, 'skills', 'release', 'scripts'), { recursive: true });
  await skills(slug);   // the Skills tab
  assert.ok(read('release', 'SKILL.md').includes('3. Tell the team.'));
  assert.equal(read('release', 'reference.md'), '# Reference\n', 'a new file of the skill arrives');
  assert.ok(!fs.existsSync(disk('release', 'scripts', 'check.sh')), 'a file that is gone in the folder goes in the project too');
  put('release', { 'SKILL.md': RELEASE + '3. Tell the team.\n4. Close the milestone.\n' });
  const ev = await s.sse('POST', `/api/projects/${slug}/f/chat/chat`, { body: { message: 'hello' }, until: e => e.type === 'done' || e.type === 'error' });
  assert.ok(ev.some(e => e.type === 'done'));
  assert.ok(read('release', 'SKILL.md').includes('4. Close the milestone.'), 'the chat starts with the skill as it is in the folder now');
  // plan ANY-LLM: Claude CLI finds the skills in .claude/skills/ — a marked copy the app makes before Claude CLI starts
  const forClaude = path.join(s.dir, 'projects', slug, '.claude', 'skills');
  assert.ok(fs.readFileSync(path.join(forClaude, 'release', 'SKILL.md'), 'utf8').includes('4. Close the milestone.'), 'the copy for Claude CLI');
  assert.ok(fs.existsSync(path.join(forClaude, 'release', '.workspace-copy')), 'marked as the app\'s copy');
});

test('a skill that was changed or written in the project is never overwritten', { skip: !RUST }, async () => {
  // changed in the app, then changed in the folder
  const edited = (await textOf(slug, 'release')) + '\n5. My own step.\n';
  assert.equal((await s.api('PUT', `/api/projects/${slug}/f/skills/items/release`, { body: { content: edited } })).status, 200);
  put('release', { 'SKILL.md': SKILL('release', 'Use this when asked to publish a new version.', 'A completely new text.') });
  await skills(slug);
  assert.equal(await textOf(slug, 'release'), edited);
  // a file of one's own next to a copied skill makes it the project's own
  fs.writeFileSync(disk('review', 'my-notes.md'), 'mine');
  put('review', { 'SKILL.md': SKILL('review', 'Use this when asked to review a text.', '1. Read it three times.') });
  await skills(slug);
  assert.ok((await textOf(slug, 'review')).includes('1. Read it twice.'));
  assert.equal(read('review', 'my-notes.md'), 'mine');
  // written in the project; the folder gets one with the same name later
  const own = SKILL('deploy', 'Use this when asked to deploy my way.', 'My way.');
  assert.equal((await s.api('POST', `/api/projects/${slug}/f/skills/items`, { body: { title: 'deploy', content: own } })).body.id, 'deploy');
  put('deploy', { 'SKILL.md': SKILL('deploy', 'Use this when asked to deploy.', 'The way of the folder.') });
  await skills(slug);
  assert.equal(await textOf(slug, 'deploy'), own);
  assert.ok(!fs.existsSync(disk('deploy', NOTE)));
  // also after a chat
  const ev = await s.sse('POST', `/api/projects/${slug}/f/chat/chat`, { body: { message: 'hello again' }, until: e => e.type === 'done' || e.type === 'error' });
  assert.ok(ev.some(e => e.type === 'done'));
  assert.equal(await textOf(slug, 'release'), edited);
  assert.equal(await textOf(slug, 'deploy'), own);
});

test('the skills projects have today stay as they are; another project gets only what it names', { skip: !RUST }, async () => {
  const old = await skills('test-2');
  assert.ok(old.length > 0, 'the example project has a skill of its own');
  const before = await textOf('test-2', old[0].id);
  put(old[0].id + '-other', { 'SKILL.md': SKILL('other', 'Use this for something else.', 'Other.') });
  assert.deepEqual((await skills('test-2')).map(i => i.id), old.map(i => i.id));
  assert.equal(await textOf('test-2', old[0].id), before);
  assert.ok(!fs.existsSync(path.join(s.dir, 'projects', 'test-2', 'skills', old[0].id, NOTE)));
  const second = (await s.api('POST', '/api/projects', { body: { name: 'Second', yaml: 'name: Second\nskills:\n  - review\n' } })).body.slug;
  assert.deepEqual((await skills(second)).map(i => i.id), ['review']);
  assert.ok((await textOf(second, 'review')).includes('1. Read it three times.'), 'the skill as it is in the folder now');
});
