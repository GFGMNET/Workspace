// Checks for docs/plans/done/GITIGNORE.md, point 3 — with a real Git, and with the 1.0 app server (PW_SERVER_CMD) and a data
// folder like a real one.
//  1) the file of part 8b: a real Git leaves out the chats, deleted items, the Version Control copy, the personal Claude
//     settings and system junk, and still takes the project's own files (and the old FAQ template did not)
//  2) every new project gets the file: a blank one, the example projects, a project made from a template
//  3) a .gitignore that is already there is never changed; a project with location: gets none and nothing is written
//     into its folder; existing projects get nothing, also when they are opened or changed
// Usage: node docs/plans/checks/gitignore-check.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { startServer, ROOT } = require('../../../tests/contract/helpers.js');

const RUST = !!process.env.PW_SERVER_CMD;
let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const info = msg => console.log('info  ' + msg);

// the file as the plan has it (part 8b), read from the plan itself so the check and the plan can't differ
const plan = fs.readFileSync(path.join(__dirname, '..', 'done', 'GITIGNORE.md'), 'utf8').replace(/\r\n/g, '\n');
const WANT = plan.split('### 8b) The file')[1].split('```gitignore\n')[1].split('```')[0];
const OLD_FAQ = '# Workspace project — what should not go to Git\nchats/                        # your Claude conversations\n.trash/                       # deleted items\n.version-control/             # local Git copy of the Version Control tab\n.claude/settings.local.json   # personal Claude CLI settings\n# system junk\nThumbs.db\ndesktop.ini\n.DS_Store\n';

const put = (dir, rel, text = 'x') => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
// what a real Git would take from this folder
function gitTakes(dir) {
  if (!fs.existsSync(path.join(dir, '.git'))) execFileSync('git', ['init', '-q', '.'], { cwd: dir });
  const out = execFileSync('git', ['-c', 'core.safecrlf=false', 'add', '-n', '.'], { cwd: dir, encoding: 'utf8' });
  return out.split('\n').map(l => (l.match(/^add '(.*)'$/) || [])[1]).filter(Boolean);
}
const PRIVATE = ['chats/talk.json', '.trash/old.md', '.version-control/repo/HEAD', '.claude/settings.local.json', 'Thumbs.db', 'desktop.ini', '.DS_Store'];
const OWN = ['project.yaml', 'wiki/home.md', '.claude/skills/my-skill/SKILL.md', '.mcp.json'];
function fill(dir) { for (const f of [...PRIVATE, ...OWN]) if (!fs.existsSync(path.join(dir, f))) put(dir, f); }
const leftOut = took => PRIVATE.filter(f => !took.includes(f));
const noGit = dir => fs.rmSync(path.join(dir, '.git'), { recursive: true, force: true });

(async () => {
  res(/^# your Claude conversations\nchats\/\n/m.test(WANT) && WANT.split('\n').every(l => !/\S\s+#/.test(l)), 'file: the plan has the file, every comment on its own line');

  // 1) a real Git
  const t1 = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-gi-'));
  fill(t1); put(t1, '.gitignore', WANT);
  let took = gitTakes(t1);
  res(leftOut(took).length === PRIVATE.length, `git: leaves out ${leftOut(took).join(', ')}`);
  res(OWN.every(f => took.includes(f)) && took.includes('.gitignore'), `git: still takes ${took.join(', ')}`);
  const t2 = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-gi-'));
  fill(t2); put(t2, '.gitignore', OLD_FAQ);
  took = gitTakes(t2);
  res(took.includes('chats/talk.json') && took.includes('.trash/old.md'), `git: the old FAQ template did not work — it took ${PRIVATE.filter(f => took.includes(f)).join(', ')}`);
  fs.rmSync(t1, { recursive: true, force: true }); fs.rmSync(t2, { recursive: true, force: true });

  if (!RUST) { info('app: skipped here — only the 1.0 app server (PW_SERVER_CMD) writes the file'); console.log('failed: ' + fails); process.exit(fails ? 1 : 0); }

  // 2) + 3) the app server
  const repoIgnore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-gi-loc-'));
  const s = await startServer({ examples: false, setup: dir => {            // a project from before this version
    put(dir, 'projects/old-one/project.yaml', 'name: Old one\nwiki:\n  - Home\n');
  } });
  const P = slug => path.join(s.dir, 'projects', slug);
  const gi = slug => path.join(P(slug), '.gitignore');
  try {
    // existing project: opened and changed, nothing is written
    const old = await s.api('GET', '/api/projects/old-one');
    await s.api('PUT', '/api/projects/old-one/yaml', { body: { yaml: 'name: Old one\nwiki:\n  - Home\ntasks: {}\n' } });
    await s.api('GET', '/api/projects');
    res(old.status === 200 && !fs.existsSync(gi('old-one')), 'existing project: it gets no .gitignore, also after it is opened and changed');

    // a blank new project
    const a = await s.api('POST', '/api/projects', { body: { name: 'Brand new' } });
    res(a.status === 200 && fs.existsSync(gi(a.body.slug)), 'new project: a blank one has a .gitignore');
    res(fs.existsSync(gi(a.body.slug)) && fs.readFileSync(gi(a.body.slug), 'utf8') === WANT, 'new project: it is exactly the file of the plan');
    fill(P(a.body.slug));
    took = gitTakes(P(a.body.slug)); noGit(P(a.body.slug));
    res(leftOut(took).length === PRIVATE.length && OWN.every(f => took.includes(f)), `new project: on Git the private parts stay out (taken: ${took.join(', ')})`);
    const again = (await s.api('GET', `/api/projects/${a.body.slug}`)).body;
    res(!again.error && !again.features.some(f => /gitignore/i.test(f.key)), 'new project: the file disturbs nothing in the app (no error, no tab)');

    // a new project written as YAML (the "New project" window sends the YAML)
    const b = await s.api('POST', '/api/projects', { body: { name: 'With yaml', yaml: 'name: With yaml\nwiki:\n  - Home\ntasks: {}\n' } });
    res(b.status === 200 && fs.existsSync(gi(b.body.slug)), 'new project: one with features has it too');

    // deleted by the user: it does not come back
    fs.rmSync(gi(b.body.slug));
    await s.api('PUT', `/api/projects/${b.body.slug}/yaml`, { body: { yaml: 'name: With yaml\nwiki:\n  - Home\n' } });
    await s.api('GET', `/api/projects/${b.body.slug}`);
    res(!fs.existsSync(gi(b.body.slug)), 'later: a .gitignore the user deleted is not written again');

    // changed by the user: it stays
    fs.writeFileSync(gi(a.body.slug), '# mine\nsecret-notes/\n');
    await s.api('PUT', `/api/projects/${a.body.slug}/yaml`, { body: { yaml: 'name: Brand new\nwiki:\n  - Home\n' } });
    res(fs.readFileSync(gi(a.body.slug), 'utf8') === '# mine\nsecret-notes/\n', 'later: a .gitignore the user changed stays as it is');

    // the example projects
    const ex = await s.api('POST', '/api/examples', { body: {} });
    const added = ex.body.added || [];
    const withLoc = added.filter(x => /^location:/m.test(fs.readFileSync(path.join(P(x), 'project.yaml'), 'utf8')));
    const plain = added.filter(x => !withLoc.includes(x));
    res(plain.length >= 3 && plain.every(x => fs.existsSync(gi(x)) && fs.readFileSync(gi(x), 'utf8') === WANT), `examples: ${plain.join(', ')} have the file`);
    res(withLoc.length >= 1 && withLoc.every(x => !fs.existsSync(gi(x))), `examples: ${withLoc.join(', ')} (uses location:) has none`);
    res(fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8') === repoIgnore, 'examples: the folder that location: points to is untouched');

    // a project made from a template
    const t = await s.api('POST', '/api/projects/home-lab/template', { body: { name: 'Lab template', description: 'd', content: true } });
    const c = await s.api('POST', '/api/projects', { body: { name: 'From template', yaml: t.body.yaml.replace(/^name:.*$/m, 'name: From template'), template: t.body.id } });
    res(c.status === 200 && fs.existsSync(gi(c.body.slug)), 'template: a project made from a template has a .gitignore');
    // a template that brings its own .gitignore
    const t2b = await s.api('POST', `/api/projects/${a.body.slug}/template`, { body: { name: 'Own ignore', description: 'd', content: true } });
    const d = await s.api('POST', '/api/projects', { body: { name: 'Keeps its own', yaml: t2b.body.yaml.replace(/^name:.*$/m, 'name: Keeps its own'), template: t2b.body.id } });
    const own = fs.existsSync(gi(d.body.slug)) ? fs.readFileSync(gi(d.body.slug), 'utf8') : '';
    res(d.status === 200 && (own === '# mine\nsecret-notes/\n' || own === WANT), `template: ${own === '# mine\nsecret-notes/\n' ? 'the template\'s own .gitignore is kept, not replaced' : 'the template does not carry a .gitignore, so the new project gets the app\'s'}`);

    // a new project with location:
    put(outside, 'notes.md', 'mine');
    const e = await s.api('POST', '/api/projects', { body: { name: 'Elsewhere', yaml: `name: Elsewhere\nlocation: ${JSON.stringify(outside)}\nwiki:\n  - Home\n` } });
    res(e.status === 200 && !fs.existsSync(gi(e.body.slug)) && !fs.existsSync(path.join(outside, '.gitignore')), 'location: a new project with location: gets none, and nothing is written into its folder');
  } catch (er) { res(false, 'check: ' + (er.stack || er.message)); }
  finally { await s.stop(); fs.rmSync(outside, { recursive: true, force: true }); }
  console.log('failed: ' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
