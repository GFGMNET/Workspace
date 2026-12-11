// Checks for docs/plans/done/WORKING-TOGETHER.md, point 3 — with the trial version of the solution
// (working-together-proto.js), NOT with the app: nothing of this feature is built yet.
// Several sessions (one per PC) work on one shared folder on this machine, as the maintainer said: "it can be tested with
// a local copy, just try to edit in 2 sessions". The sharing is tried in two ways:
//   drive  all sessions use the very same folder (like a network drive)
//   cloud  every PC has its own copy of the shared folder and a stand-in for a sharing tool carries the files between
//          them — late, in any order, sometimes only half a file at first (like OneDrive or DAV). The stand-in makes a
//          conflict copy whenever two PCs changed the same file, as real sharing tools do.
// No real network drive, DAV or OneDrive is used.
// Usage: node docs/plans/checks/working-together-check.js
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { Session, dataFolder, openDataFolder, walk, sha, LOCATION_FILE } = require('./working-together-proto.js');

let fails = 0, steps = 0;
const res = (ok, msg) => { steps++; console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const info = msg => console.log('info  ' + msg);
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pw-wt-'));
const put = (dir, rel, data) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const get = (dir, rel) => fs.readFileSync(path.join(dir, rel), 'utf8');
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- the stand-in for a sharing tool ----
class Cloud {
  constructor(rand) { this.files = new Map(); this.reps = []; this.conflicts = 0; this.rand = rand; }
  add(dir) { const r = { dir, base: new Map(), half: new Map() }; this.reps.push(r); return r; }
  step(p = 1, partial = 0) {
    const jobs = [];
    for (const r of this.reps) { for (const rel of walk(r.dir)) jobs.push({ r, rel, up: true }); for (const rel of this.files.keys()) jobs.push({ r, rel, up: false }); }
    for (let i = jobs.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [jobs[i], jobs[j]] = [jobs[j], jobs[i]]; }
    for (const j of jobs) { if (this.rand() > p) continue; if (j.up) this.up(j.r, j.rel); else this.down(j.r, j.rel, partial); }
  }
  up(r, rel) {
    const f = path.join(r.dir, rel); if (!fs.existsSync(f)) return;
    const buf = fs.readFileSync(f), h = sha(buf), c = this.files.get(rel);
    if (r.half.get(rel) === h || r.base.get(rel) === h) return;
    if (!c || sha(c) === r.base.get(rel)) { this.files.set(rel, buf); r.base.set(rel, h); return; }
    if (sha(c) === h) { r.base.set(rel, h); return; }
    this.conflicts++;                                     // both changed it: the tool keeps a conflict copy
    fs.writeFileSync(`${f}.conflict-${this.conflicts}`, buf); fs.writeFileSync(f, c); r.base.set(rel, sha(c));
  }
  down(r, rel, partial) {
    const c = this.files.get(rel), hc = sha(c), f = path.join(r.dir, rel);
    if (fs.existsSync(f)) {
      const h = sha(fs.readFileSync(f));
      if (h === hc) { r.base.set(rel, hc); r.half.delete(rel); return; }
      if (r.half.get(rel) !== h && r.base.get(rel) !== h) { if (r.base.get(rel) !== hc) this.up(r, rel); return; }
    } else if (c.length > 1 && this.rand() < partial) {
      const part = c.subarray(0, c.length >> 1); put(r.dir, rel, part); r.half.set(rel, sha(part)); return;
    }
    put(r.dir, rel, c); r.base.set(rel, hc); r.half.delete(rel);
  }
}

// ---- a group of PCs on one shared folder ----
let clock = 1000000;
function group(names, mode, seed = 1, formats = {}) {
  const root = tmp(), rand = rng(seed), cloud = mode === 'cloud' ? new Cloud(rand) : null, g = { root, cloud, mode, rand, all: [], dirs: {} };
  g.join = name => {
    const pc = 'pc-' + name.toLowerCase(), shared = mode === 'cloud' ? path.join(root, pc, 'shared') : path.join(root, 'shared');
    fs.mkdirSync(shared, { recursive: true });
    if (cloud && !g.dirs[name]) cloud.add(shared);
    g.dirs[name] = { shared, pages: path.join(root, pc, 'pages'), state: path.join(root, pc, 'state'), pc, user: name };
    fs.mkdirSync(g.dirs[name].pages, { recursive: true });
    const s = new Session({ ...g.dirs[name], format: formats[name] || 1, now: () => clock });
    g[name] = s; g.all = g.all.filter(x => x.user !== name).concat(s); return s;
  };
  names.forEach(g.join);
  g.carry = (p = 1, partial = 0) => { if (cloud) cloud.step(p, partial); };
  g.arrive = () => { for (let i = 0; i < 3; i++) g.carry(); };            // the sharing tool has had its time
  g.settle = () => { for (let i = 0; i < 8; i++) { g.all.forEach(s => s.poll()); g.carry(); } g.all.forEach(s => s.poll()); };
  g.same = () => {                                         // do all PCs have exactly the same pages?
    const snap = s => walk(s.pages).map(f => f + ':' + sha(fs.readFileSync(path.join(s.pages, f)))).join('|');
    const live = g.all.filter(s => !s.blocked);
    return live.every(s => snap(s) === snap(live[0]));
  };
  return g;
}
const page = (g, who, rel) => get(g.dirs[who].pages, rel);
const edit = (g, who, rel, fn) => { const s = g[who]; s.type(rel, fn(s.screen(rel))); };
const groups = [];
const mk = (...a) => { const g = group(...a); groups.push(g); return g; };

for (const mode of ['drive', 'cloud']) {
  const tag = `[${mode}] `;

  // ---- function 1: the same project, different files ----
  {
    const g = mk(['Anna', 'Ben'], mode);
    g.Anna.type('game/wiki/story.md', '# Story\nA knight.\n'); g.Ben.type('game/scripts/jump.gd', 'func jump():\n\tpass\n');
    g.Anna.poll(); g.Ben.poll();                          // both at the same time, before anything was carried over
    g.settle();
    res(page(g, 'Ben', 'game/wiki/story.md') === '# Story\nA knight.\n' && page(g, 'Anna', 'game/scripts/jump.gd') === 'func jump():\n\tpass\n' && g.same(),
      tag + 'function 1: Anna and Ben work on different files of one project at the same time; both PCs end with both files');
  }

  // ---- function 2: the same file, changes in different places ----
  {
    const g = mk(['Anna', 'Ben'], mode);
    g.Anna.type('game/wiki/plan.md', 'one\ntwo\nthree\n'); g.settle();
    edit(g, 'Anna', 'game/wiki/plan.md', t => t.replace('one', 'ONE by Anna')); edit(g, 'Ben', 'game/wiki/plan.md', t => t.replace('three', 'THREE by Ben'));
    g.Anna.poll(); g.Ben.poll(); g.settle();
    res(page(g, 'Anna', 'game/wiki/plan.md') === 'ONE by Anna\ntwo\nTHREE by Ben\n' && g.same(), tag + 'function 2: the same file, changed in different places at the same time: both changes are in the file on both PCs');

    // the old risk 1: a change arrives late, after the other one saved several times
    edit(g, 'Ben', 'game/wiki/plan.md', t => t + 'late line by Ben\n'); g.Ben.poll();            // written down, not carried over yet
    if (mode === 'cloud') { for (const w of ['first', 'second', 'third']) { edit(g, 'Anna', 'game/wiki/plan.md', t => t.replace('two', 'two ' + w)); g.Anna.poll(); } }
    else { for (const w of ['first', 'second', 'third']) { edit(g, 'Anna', 'game/wiki/plan.md', t => t.replace('two', 'two ' + w)); g.Anna.poll(); } }
    g.settle();
    const t = page(g, 'Anna', 'game/wiki/plan.md');
    res(t.includes('late line by Ben') && t.includes('two third second first') && g.same(), tag + 'function 4 (was risk 1): a change that arrives late is not overwritten by the saves made in between');
  }

  // ---- function 4: changes in the same place ----
  {
    const g = mk(['Anna', 'Ben'], mode);
    g.Anna.type('game/scripts/move.gd', 'speed = 10\njump = 4\n'); g.settle();
    edit(g, 'Anna', 'game/scripts/move.gd', t => t.replace('speed = 10\n', 'speed = 10\n# Anna: faster in water\n'));
    edit(g, 'Ben', 'game/scripts/move.gd', t => t.replace('speed = 10\n', 'speed = 10\n# Ben: slower on ice\n'));
    g.Anna.poll(); g.Ben.poll(); g.settle();
    const t = page(g, 'Anna', 'game/scripts/move.gd');
    res(t.includes('# Anna: faster in water\n') && t.includes('# Ben: slower on ice\n') && t.startsWith('speed = 10\n') && t.endsWith('jump = 4\n') && g.same(),
      tag + 'function 4: both add a line at the very same spot at the same time: both lines are kept whole, the same on both PCs');
    edit(g, 'Anna', 'game/scripts/move.gd', t => t.replace('jump = 4', 'jump = 6')); edit(g, 'Ben', 'game/scripts/move.gd', t => t.replace('jump = 4', 'jump = 9'));
    g.Anna.poll(); g.Ben.poll(); g.settle();
    const t2 = page(g, 'Ben', 'game/scripts/move.gd'), last = t2.trim().split('\n').pop();
    res(last.includes('6') && last.includes('9') && g.same(), tag + `function 4: both change the same word of a text at the same time: both people's text is kept, the same on both PCs`);
    info(tag + `  that line then reads "${last}" — nothing is lost, but it needs a look (risk 2)`);

    // a single value
    g.Anna.type('game/tasks/build-level.yaml', 'title: Build level 1\nstatus: open\nowner: nobody\n'); g.settle();
    edit(g, 'Anna', 'game/tasks/build-level.yaml', t => t.replace('status: open', 'status: doing')); g.Anna.poll();
    edit(g, 'Ben', 'game/tasks/build-level.yaml', t => t.replace('status: open', 'status: done')); g.Ben.poll();
    g.settle();
    const y = page(g, 'Anna', 'game/tasks/build-level.yaml'), st = (y.match(/^status: (.*)$/gm) || []);
    res(st.length === 1 && /^status: (doing|done)$/.test(st[0]) && g.same(), tag + `function 4: both set the same single value at the same time: one value counts (${st[0]}), the same on both PCs, the file stays whole`);
    const inChanges = s => walk(path.join(g.dirs.Anna.shared, 'changes')).some(f => f.endsWith('.json') && get(path.join(g.dirs.Anna.shared, 'changes'), f).includes(s));
    res(inChanges('status: doing') && inChanges('status: done'), tag + 'function 4: the value that does not count is still there, in its change file');
    edit(g, 'Anna', 'game/tasks/build-level.yaml', t => t.replace('owner: nobody', 'owner: Anna')); edit(g, 'Ben', 'game/tasks/build-level.yaml', t => t.replace('title: Build level 1', 'title: Build level 1 and 2'));
    g.Anna.poll(); g.Ben.poll(); g.settle();
    const y2 = page(g, 'Ben', 'game/tasks/build-level.yaml');
    res(y2.includes('owner: Anna') && y2.includes('title: Build level 1 and 2') && g.same(), tag + 'function 2: two different values of the same record changed at the same time: both are kept');

    // a file that is not text
    const pic = n => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3]), Buffer.from('picture ' + n)]);
    put(g.dirs.Anna.pages, 'game/gallery/hero.png', pic('first')); g.settle();
    res(fs.readFileSync(path.join(g.dirs.Ben.pages, 'game/gallery/hero.png')).equals(pic('first')), tag + 'function 1: a picture put into the project on one PC arrives on the other');
    put(g.dirs.Anna.pages, 'game/gallery/hero.png', pic('second')); g.settle();
    res(walk(g.dirs.Ben.pages).filter(f => f.includes('hero')).length === 1 && fs.readFileSync(path.join(g.dirs.Ben.pages, 'game/gallery/hero.png')).equals(pic('second')), tag + 'function 2: a picture replaced by one person is replaced on the other PC (one file, no copy)');
    put(g.dirs.Anna.pages, 'game/gallery/hero.png', pic('by Anna')); put(g.dirs.Ben.pages, 'game/gallery/hero.png', pic('by Ben'));
    g.Anna.poll(); g.Ben.poll(); g.settle();
    const heroes = walk(g.dirs.Anna.pages).filter(f => f.includes('hero')), bodies = heroes.map(f => fs.readFileSync(path.join(g.dirs.Anna.pages, f)).toString('latin1'));
    res(heroes.length === 2 && bodies.some(b => b.endsWith('by Anna')) && bodies.some(b => b.endsWith('by Ben')) && g.same(), tag + `function 4: both replace the same picture at the same time: both pictures are kept as two files (${heroes.map(f => path.basename(f)).join(' and ')}), the same on both PCs`);
    g.settle();
    res(walk(g.dirs.Anna.pages).filter(f => f.includes('hero')).length === 2 && g.same(), tag + 'function 4: the two pictures stay two — no further copies appear over time');
  }

  // ---- function 8: Mike adds a line, Anna sees it appear and sees that it is Mike ----
  {
    const g = mk(['Mike', 'Anna'], mode), f = 'game/scripts/player.gd';
    g.Mike.type(f, 'extends Node\n\nfunc _ready():\n\tpass\n'); g.settle(); clock += 60000;
    const before = walk(g.dirs.Mike.shared).length;
    edit(g, 'Mike', f, t => t + 'func shoot():\n');        // Mike is typing; he has not saved
    g.Mike.poll(); g.arrive(); g.Anna.poll();               // the app's look every few seconds, nothing else
    res(g.Anna.screen(f).endsWith('func shoot():\n'), tag + 'function 8: the line Mike is typing appears in the file Anna has open — without Mike saving by hand and without Anna reloading');
    res(JSON.stringify(g.Anna.writing(f)) === '["Mike"]' && g.Mike.writing(f).length === 0, tag + 'function 8: Anna\'s app knows that Mike is changing this file right now');
    const mine = g.Anna.parts(f).filter(p => p.by === 'Mike').map(p => p.text).join('');
    res(mine.endsWith('func shoot():\n'), tag + 'function 8: Anna\'s app knows which text comes from Mike');
    edit(g, 'Anna', f, t => t.replace('\tpass\n', '\tprint("ready")\n')); edit(g, 'Mike', f, t => t + '\tbullets -= 1\n');
    g.Mike.poll(); g.arrive(); g.Anna.poll();               // Anna has typed and not saved; Mike's next line arrives in the same moment
    res(g.Anna.screen(f).includes('print("ready")') && g.Anna.screen(f).endsWith('\tbullets -= 1\n'), tag + 'function 8: Mike\'s next line arrives while Anna is typing: what she typed stays, his line is there too');
    g.settle();
    res(page(g, 'Mike', f) === 'extends Node\n\nfunc _ready():\n\tprint("ready")\nfunc shoot():\n\tbullets -= 1\n' && g.same(), tag + 'function 8: both typed in the same file at the same time: both PCs end with the same file, with both people\'s lines');
    clock += 30000;
    res(g.Anna.writing(f).length === 0, tag + 'function 8: when Mike stops, he no longer counts as changing the file');
    res(walk(g.dirs.Mike.shared).length > before, tag + 'function 8: typing is written down as small change files while the person types');
  }

  // ---- changes made outside the app, a restart, a PC that joins later ----
  {
    const g = mk(['Anna', 'Ben'], mode), f = 'game/wiki/notes.md';
    g.Anna.type(f, 'alpha\nbeta\n'); g.settle();
    put(g.dirs.Ben.pages, f, 'alpha\nbeta\ngamma (written by Claude in the project folder)\n'); g.settle();
    res(page(g, 'Anna', f).includes('gamma (written by Claude') && g.same(), tag + 'function 1: a change made outside the app (Claude, another editor) on one PC arrives on the other');
    const count = () => walk(g.dirs.Anna.shared).length;
    const n = count(); g.join('Anna'); g.join('Ben'); g.settle();
    res(count() === n && page(g, 'Anna', f).includes('gamma') && g.same(), tag + 'function 4: both apps closed and started again: the pages are the same as before and nothing is written twice');
    // Ben's app is closed. Anna goes on; Ben changes his page outside the app; then he starts the app.
    edit(g, 'Anna', f, t => t.replace('alpha', 'alpha (Anna, while Ben was away)')); g.Anna.poll(); g.carry(); g.carry();
    put(g.dirs.Ben.pages, f, page(g, 'Ben', f) + 'delta (Ben, while his app was closed)\n');
    g.join('Ben'); g.settle();
    const t = page(g, 'Ben', f);
    res(t.includes('alpha (Anna, while Ben was away)') && t.includes('delta (Ben, while his app was closed)') && t.includes('gamma') && g.same(), tag + 'function 4: a PC whose app was closed, with a change made there in the meantime: nothing of either person is lost');
    g.join('Cem'); g.settle();
    res(walk(g.dirs.Cem.pages).length === walk(g.dirs.Anna.pages).length && g.same(), tag + 'function 1: a third PC that joins later gets all pages, the same as the others');
  }

  // ---- function 6: an older and a newer app on one shared folder ----
  {
    const g = mk(['Old', 'New'], mode, 1, { New: 2 }), f = 'game/wiki/home.md';
    g.Old.type(f, 'written with the older app\n'); g.Old.poll(); g.carry(); g.carry();
    g.New.poll(); g.carry(); g.carry();
    res(page(g, 'New', f) === 'written with the older app\n', tag + 'function 6: the newer app reads what the older app wrote before');
    const wroteBefore = g.Old.wrote.length; put(g.dirs.Old.pages, f, 'the older app would write this\n');
    g.Old.type('game/wiki/more.md', 'and this\n'); g.Old.poll(); g.Old.poll();
    res(g.Old.blocked === 'update' && g.Old.messages.length === 1 && /newer Workspace/.test(g.Old.messages[0]) && /update/i.test(g.Old.messages[0]), tag + `function 6: the older app says so and asks for the update ("${g.Old.messages[0]}")`);
    res(g.Old.wrote.length === wroteBefore, tag + 'function 6: from then on the older app writes nothing into the shared folder');
    g.New.type('game/wiki/new.md', 'the newer app goes on\n'); g.settle();
    res(page(g, 'New', 'game/wiki/new.md') === 'the newer app goes on\n' && g.New.messages.length === 0 && !g.New.blocked, tag + 'function 6: the newer app goes on working and is told nothing');
  }
}

// ---- function 3: any way of sharing — many changes, carried late, in any order, half files first ----
// kind "lines": people add lines and remove lines of their own. kind "words": people add words inside the same line.
for (const [seed, people, kind] of [[11, 2, 'lines'], [12, 3, 'lines'], [13, 4, 'lines'], [14, 3, 'words'], [15, 4, 'words'], [16, 3, 'lines']]) {
  const names = ['Anna', 'Ben', 'Cem', 'Dana'].slice(0, people), g = mk(names, 'cloud', seed), files = ['p/wiki/a.md', 'p/wiki/b.md', 'p/scripts/c.gd'];
  const rand = rng(seed * 7919), made = [], removed = new Set(), sep = kind === 'lines' ? '\n' : ' '; let n = 0;
  for (let round = 0; round < 60; round++) {
    for (const name of names) {
      if (rand() < 0.5) continue;
      const f = files[Math.floor(rand() * files.length)], s = g[name], parts = s.screen(f).split(sep).filter(Boolean);
      const own = parts.filter(w => w.startsWith('<' + name[0]) && w.endsWith('>') && !removed.has(w));
      if (kind === 'lines' && own.length && rand() < 0.25) { const w = own[Math.floor(rand() * own.length)]; removed.add(w); parts.splice(parts.indexOf(w), 1); }
      else { const w = `<${name[0]}${++n}>`; made.push([f, w]); parts.splice(Math.floor(rand() * (parts.length + 1)), 0, w); }
      s.type(f, parts.map(w => w + sep).join(''));
      if (rand() < 0.7) s.poll();
    }
    g.carry(0.3, 0.4);                                     // only some files are carried, some of them only half
    if (rand() < 0.5) g.all[Math.floor(rand() * g.all.length)].poll();
  }
  g.settle();
  const text = Object.fromEntries(files.map(f => [f, page(g, 'Anna', f)]));
  const lost = made.filter(([f, w]) => !removed.has(w) && (kind === 'lines' ? text[f].split('\n').filter(l => l === w).length : text[f].split(w).length - 1) !== 1);
  const back = made.filter(([f, w]) => removed.has(w) && text[f].includes(w));
  const what = kind === 'lines' ? `${made.length} lines added and ${removed.size} removed` : `${made.length} words added inside the same lines`;
  res(g.same() && lost.length === 0 && back.length === 0, `[cloud] function 3: ${people} people, ${what}, carried late, in any order, half files first: every PC ends with the same pages, every ${kind === 'lines' ? 'line' : 'word'} typed is there exactly once${kind === 'lines' ? ', every line removed is gone' : ''}${lost.length ? ' — LOST: ' + lost.slice(0, 5).join(' ') : ''}${back.length ? ' — BACK: ' + back.slice(0, 5).join(' ') : ''}`);
}

// ---- over all the tries above ----
{
  const clouds = groups.filter(g => g.cloud);
  res(clouds.length > 0 && clouds.every(g => g.cloud.conflicts === 0), `was risk 4: in all ${clouds.length} tries with the sharing tool stand-in, it never had a reason to make a conflict copy (${clouds.reduce((a, g) => a + g.cloud.conflicts, 0)} conflict copies)`);
  let foreign = 0, files = 0;
  for (const g of groups) for (const s of g.all) for (const rel of s.wrote) { files++; if (!rel.startsWith(`changes/${s.pc}/`)) foreign++; }
  res(files > 200 && foreign === 0, `was risks 1 and 4: no PC ever wrote a file that belongs to another PC (${files} files written into the shared folders)`);
  let twice = 0; for (const g of groups) { const seen = new Set(); for (const s of g.all) for (const rel of s.wrote) { const k = s.shared + '|' + rel; if (seen.has(k)) twice++; seen.add(k); } }
  res(twice === 0, 'was risks 1 and 4: no file in a shared folder was ever written a second time — files are only added');
  const stray = []; for (const g of groups) for (const d of Object.values(g.dirs)) for (const f of walk(d.shared)) if (!/^changes\/pc-[a-z]+\/(app\.json|\d{8}\.json|\d{8}-\d+\.bin)$/.test(f)) stray.push(f);
  res(stray.length === 0, 'function 7: the shared folders hold nothing but the change files — no conflict copies, no leftovers' + (stray.length ? ': ' + stray.slice(0, 3).join(', ') : ''));
  const told = groups.flatMap(g => g.all.filter(s => s.format === 1 && !s.blocked).flatMap(s => s.messages));
  res(told.length === 0, 'function 7: in all tries the app told the user nothing and asked him nothing (the only message is the one of function 6)');
  const src = fs.readFileSync(path.join(__dirname, 'working-together-proto.js'), 'utf8');
  res(!/fs\.watch|watchFile|chokidar|notify/.test(src.replace(/^\s*\/\/.*$/gm, '')), 'was risk 3: the trial version never waits for the system to announce a change — every change above was found by looking');
}

// ---- that the check can see a loss: the same tries with the way the app saves today ----
{
  const root = tmp(), a = path.join(root, 'a'), b = path.join(root, 'b'), cloud = new Cloud(rng(5)), f = 'projects/game/wiki/plan.md';
  cloud.add(a); cloud.add(b); put(a, f, 'one\ntwo\nthree\n'); cloud.step(); cloud.step();
  put(a, f, get(a, f).replace('one', 'ONE by Anna')); put(b, f, get(b, f).replace('three', 'THREE by Ben')); cloud.step(); cloud.step(); cloud.step();
  res(cloud.conflicts > 0, `today's way, for comparison: both save the page itself → the sharing tool stand-in makes a conflict copy (${cloud.conflicts}) — so the check can see one`);
  const d = path.join(root, 'drive'); put(d, f, 'one\ntwo\nthree\n');
  const annaReads = get(d, f), benReads = get(d, f); put(d, f, annaReads.replace('one', 'ONE by Anna')); put(d, f, benReads.replace('three', 'THREE by Ben'));
  res(!get(d, f).includes('ONE by Anna'), "today's way, for comparison: on a network drive the last save wins and Anna's change is gone — so the check can see a loss");
}

// ---- function 5: a YAML file with the program says where the data folder is ----
{
  const root = tmp(), prog = path.join(root, 'Workspace'), share = path.join(root, 'shared drive', 'team data');
  fs.mkdirSync(prog, { recursive: true });
  let w = openDataFolder(prog);
  res(w.ok && w.dir === path.join(prog, 'data') && fs.existsSync(path.join(prog, 'data')), 'function 5: without the file the data folder is "data" in the program\'s folder, as today');
  put(prog, LOCATION_FILE, `# where the data folder is\ndata: "${share.replace(/\\/g, '/')}"\n`);
  w = openDataFolder(prog);
  res(w.ok && path.resolve(w.dir) === path.resolve(share) && fs.existsSync(share), `function 5: with the file (${LOCATION_FILE}: data: …) the app uses the folder named there; a folder that does not exist yet is made`);
  const copy = path.join(root, 'another PC', 'Workspace'); fs.cpSync(prog, copy, { recursive: true });
  res(path.resolve(dataFolder(copy).dir) === path.resolve(share), 'function 5: the program folder copied to another place finds the same data folder, with nothing set on that PC');
  put(root, 'a-file', 'x'); put(copy, LOCATION_FILE, `data: "${path.join(root, 'a-file', 'data').replace(/\\/g, '/')}"\n`);
  fs.rmSync(path.join(copy, 'data'), { recursive: true, force: true });
  w = openDataFolder(copy);
  res(!w.ok && /can't be reached/.test(w.error) && !fs.existsSync(path.join(copy, 'data')), 'function 5: a named folder that can\'t be reached (drive not connected): the app says so and does not quietly start with an empty data folder somewhere else');
  const env = path.join(root, 'from-env');
  res(dataFolder(prog, { WORKSPACE_DIR: env }).dir === env, 'function 5: WORKSPACE_DIR keeps working as before');
  // the update: the same copy step the app's updater runs (rust/crates/pw-server/src/updater.rs, run_swap)
  // (the two program files differ in size: robocopy leaves a file alone that has the same size and time)
  const neu = path.join(root, 'new-version'); put(neu, 'workspace-server', 'the new program'); put(neu, 'app/public/index.html', 'new screens');
  put(prog, 'workspace-server', 'old program'); put(prog, 'data/keep.txt', 'the data');
  if (process.platform === 'win32') {
    const r = spawnSync('robocopy', [neu, prog, '/E', '/MOVE', '/XD', 'data', '.update', '/R:2', '/W:1', '/NFL', '/NDL', '/NJH', '/NJS', '/NP'], { encoding: 'utf8' });
    if (r.error || r.status >= 8) info(`robocopy: status ${r.status} ${r.error || ''} ${(r.stdout || '').trim().slice(0, 400)}`);
  } else execFileSync('/bin/sh', ['-c', `cp -a '${neu}'/. '${prog}'/`]);
  if (!fs.existsSync(path.join(prog, LOCATION_FILE)) || get(prog, 'workspace-server') !== 'the new program') info(`after the copy step: ${walk(prog).join(', ')} — program file: "${get(prog, 'workspace-server')}"`);
  res(get(prog, 'workspace-server') === 'the new program' && fs.existsSync(path.join(prog, LOCATION_FILE)) && path.resolve(dataFolder(prog).dir) === path.resolve(share), 'function 5: after the copy step of an update the file is still there and still names the data folder');
  const rust = fs.readFileSync(path.join(__dirname, '..', '..', '..', 'rust', 'crates', 'pw-server', 'src', 'lib.rs'), 'utf8');
  res((rust.match(/WORKSPACE_DIR"/g) || []).length === 1, 'function 5: the app has exactly one place where it decides where the data folder is (WORKSPACE_DIR in pw-server/src/lib.rs) — the file would be read there');
}

for (const g of groups) fs.rmSync(g.root, { recursive: true, force: true });
console.log(`\nsteps: ${steps} · failed: ${fails}`);
process.exit(fails ? 1 : 0);
