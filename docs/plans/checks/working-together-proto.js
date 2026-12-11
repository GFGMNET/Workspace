// Trial version of the solution in docs/plans/done/WORKING-TOGETHER.md, part 8 — NOT the app. It exists so the check
// (working-together-check.js) can try the solution before anything is built.
//
// One Session stands for the app on one PC:
//   shared  the folder the people share (any sharing tool). The session writes ONLY into shared/changes/<pc>/ —
//           small change files that it adds and never changes. No other session ever writes there.
//   pages   the readable pages on this PC's own disk, built from all change files by fixed rules.
//   state   what this PC remembers between starts (next to the program).
// Nothing here waits for the system to announce a change: poll() looks itself.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const FORMAT = 1;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const stampOf = id => { const p = id.split('~'); return [Number(p[0]), p[1], Number(p[2])]; };
const cmp = (a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) || a[2] - b[2];
const cmpId = (a, b) => cmp(stampOf(a), stampOf(b));
const isText = buf => { if (buf.includes(0)) return false; try { new TextDecoder('utf-8', { fatal: true }).decode(buf); return true; } catch { return false; } };
const kindOf = (file, buf) => !isText(buf) ? 'blob' : /\.ya?ml$/i.test(file) ? 'record' : 'text';

function walk(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, base, out); else out.push(path.relative(base, p).split(path.sep).join('/'));
  }
  return out.sort();
}

// ---- text: which characters went away and which came in (old → new) ----
function diff(a, b) {
  let s = 0; while (s < a.length && s < b.length && a[s] === b[s]) s++;
  let e = 0; while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e);
  const keep = [];                                       // pairs [index in a, index in b] that stay
  for (let i = 0; i < s; i++) keep.push([i, i]);
  if (A.length && B.length && A.length * B.length <= 4e6) {
    const n = A.length, m = B.length, w = m + 1, t = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--)
      t[i * w + j] = A[i] === B[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (A[i] === B[j]) { keep.push([s + i, s + j]); i++; j++; }
      else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) i++; else j++;
    }
  }
  for (let i = 0; i < e; i++) keep.push([a.length - e + i, b.length - e + i]);
  return keep;
}

// Lines first, then words, then single characters. A new line or a new word is all new; one that went away goes away
// whole. Only where a line (a word) was changed in itself does it look inside. So a line or a word is never built from
// pieces of two others — which would mix up what two people typed at the same time.
const offs = parts => { const o = [0]; for (const p of parts) o.push(o[o.length - 1] + [...p].length); return o; };
function level(a, b, a0, b0, splits, keep) {
  if (!splits.length) { for (const [x, y] of diff([...a], [...b])) keep.push([a0 + x, b0 + y]); return; }
  const pa = splits[0](a), pb = splits[0](b), oa = offs(pa), ob = offs(pb);
  let pi = 0, pj = 0;
  for (const [i, j] of diff(pa, pb).concat([[pa.length, pb.length]])) {
    if (i - pi === j - pj) for (let k = 0; k < i - pi; k++) level(pa[pi + k], pb[pj + k], a0 + oa[pi + k], b0 + ob[pj + k], splits.slice(1), keep);
    if (i < pa.length) for (let k = 0; k < oa[i + 1] - oa[i]; k++) keep.push([a0 + oa[i] + k, b0 + ob[j] + k]);
    pi = i + 1; pj = j + 1;
  }
}
function diffText(old, text) {
  const keep = [];
  level(old, text, 0, 0, [s => s.split(/(?<=\n)/), s => s.split(/(\s+)/).filter(x => x !== '')], keep);
  return keep.sort((x, y) => x[0] - y[0]);
}

// ---- records (YAML): one value per top-level key ----
function blocks(text) {
  const out = []; let cur = { key: '', text: '' };
  for (const line of text.split(/(?<=\n)/)) {
    const m = /^([A-Za-z0-9_][A-Za-z0-9_ .-]*):(\s|$)/.exec(line);
    if (m) { if (cur.key !== '' || cur.text !== '') out.push(cur); cur = { key: m[1], text: '' }; }
    cur.text += line;
  }
  if (cur.key !== '' || cur.text !== '') out.push(cur);
  const seen = new Map();                                // the same key twice: kept together
  for (const b of out) { if (seen.has(b.key)) seen.get(b.key).text += b.text; else seen.set(b.key, b); }
  return [...seen.values()];
}

class Session {
  constructor({ shared, pages, state, pc, user, format = FORMAT, now = () => Date.now() }) {
    if (/[~/\\]/.test(pc)) throw new Error('pc name');
    Object.assign(this, { shared, pages, stateDir: state, pc, user, format, now });
    this.mine = path.join(shared, 'changes', pc);
    this.ops = new Map();          // id → op (all sessions' changes that have arrived here)
    this.known = new Set();        // change files already read
    this.seenAt = new Map();       // op id → when it arrived on this PC
    this.buffers = new Map();      // file → what the user has typed and the app has not written down yet
    this.wrote = [];               // every path this session ever wrote in the shared folder
    this.messages = [];            // everything the user would be told or asked
    this.blocked = null;
    const st = this._loadState();
    this.clock = st.clock || 0; this.seq = st.seq || 0; this.shown = st.shown || {};
  }
  _loadState() { try { return JSON.parse(fs.readFileSync(path.join(this.stateDir, 'state.json'), 'utf8')); } catch { return {}; } }
  _saveState() {
    fs.mkdirSync(this.stateDir, { recursive: true });
    fs.writeFileSync(path.join(this.stateDir, 'state.json'), JSON.stringify({ clock: this.clock, seq: this.seq, shown: this.shown }));
  }
  _writeShared(rel, data) {                                  // adds a file; never changes one
    const f = path.join(this.shared, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, data, { flag: 'wx' });
    this.wrote.push(rel);
  }
  _id() { return `${++this.clock}~${this.pc}~${++this.n}`; }

  // The user's open file: what is on the screen, and typing into it.
  type(file, text) { this.buffers.set(file, text); }
  screen(file) { return this.buffers.has(file) ? this.buffers.get(file) : (this.shown[file] && this.shown[file].kind !== 'blob' ? this.shown[file].text : ''); }

  // ---- changes of this PC → change-file entries ----
  _changesFor(file, buf) {
    const sh = this.shown[file], kind = sh ? sh.kind : kindOf(file, buf), ops = [];
    if (kind === 'blob' || !isText(buf)) {
      if (sh && sh.kind === 'blob' && sh.hash === sha(buf)) return ops;
      const id = this._id(), blob = `changes/${this.pc}/${String(this.seq + 1).padStart(8, '0')}-${this.n}.bin`;
      this._writeShared(blob, buf);
      ops.push({ id, file, t: 'put', blob, hash: sha(buf), parent: sh && sh.kind === 'blob' ? sh.head : null });
      return ops;
    }
    const text = buf.toString('utf8');
    if (sh && sh.text === text) return ops;
    if (kind === 'record') {
      const was = new Map(blocks(sh ? sh.text : '').map(b => [b.key, b.text])), now = blocks(text);
      for (const b of now) if (was.get(b.key) !== b.text) ops.push({ id: this._id(), file, t: 'set', key: b.key, text: b.text });
      for (const k of was.keys()) if (!now.some(b => b.key === k)) ops.push({ id: this._id(), file, t: 'set', key: k, text: null });
      const keys = now.map(b => b.key);
      if (!sh || keys.join('\n') !== [...was.keys()].join('\n')) ops.push({ id: this._id(), file, t: 'order', keys });
      return ops;
    }
    const old = sh ? sh.text : '', ids = sh ? sh.ids : [], a = [...old], b = [...text], keep = diffText(old, text);
    const keptA = new Set(keep.map(k => k[0])), gone = [];
    for (let i = 0; i < a.length; i++) if (!keptA.has(i)) gone.push(ids[i]);
    if (gone.length) ops.push({ id: this._id(), file, t: 'del', ids: gone });
    const fromB = new Map(keep.map(k => [k[1], k[0]]));
    let prev = null, run = null;
    for (let j = 0; j < b.length; j++) {
      if (fromB.has(j)) { prev = ids[fromB.get(j)]; run = null; continue; }
      if (!run) {
        const first = this._id(), st = stampOf(first);
        run = { id: first, file, t: 'ins', after: prev, s: '' }; ops.push(run); run.base = st;
      } else { this.n++; }
      run.s += b[j]; prev = `${run.base[0]}~${run.base[1]}~${run.base[2] + [...run.s].length - 1}`;
    }
    for (const o of ops) delete o.base;
    if (!sh && !ops.length) ops.push({ id: this._id(), file, t: 'ins', after: null, s: '' });   // an empty new file
    return ops;
  }

  // ---- all changes that are here → the page ----
  _build(file) {
    const ops = [...this.ops.values()].filter(o => o.file === file).sort((x, y) => cmpId(x.id, y.id));
    if (!ops.length) return null;
    const kind = ops[0].t === 'put' ? 'blob' : (ops[0].t === 'set' || ops[0].t === 'order') ? 'record' : 'text';
    if (kind === 'text') {
      const nodes = new Map(), kids = new Map([[null, []]]);
      for (const o of ops) if (o.t === 'ins') {
        const st = stampOf(o.id); let parent = o.after, i = 0;
        for (const ch of o.s) {
          const id = `${st[0]}~${st[1]}~${st[2] + i++}`;
          nodes.set(id, { id, ch, by: o.user, gone: false });
          if (!kids.has(parent)) kids.set(parent, []);
          kids.get(parent).push(id); parent = id;
        }
      }
      for (const o of ops) if (o.t === 'del') for (const id of o.ids) if (nodes.has(id)) nodes.get(id).gone = true;
      const out = [], stack = [...(kids.get(null) || [])].sort(cmpId);       // biggest on top: later change first
      while (stack.length) {
        const id = stack.pop(), n = nodes.get(id);
        if (!n.gone) out.push(n);
        const k = kids.get(id); if (k) stack.push(...(k.length > 1 ? [...k].sort(cmpId) : k));
      }
      return { kind, text: out.map(n => n.ch).join(''), ids: out.map(n => n.id), by: out.map(n => n.by) };
    }
    if (kind === 'record') {
      const val = new Map(); let order = null;
      for (const o of ops) { if (o.t === 'set') val.set(o.key, o); else if (o.t === 'order') order = o; }   // sorted: the later one counts
      const keys = (order ? order.keys : []).filter(k => val.has(k));
      for (const k of val.keys()) if (!keys.includes(k)) keys.push(k);
      const text = keys.map(k => val.get(k).text).filter(t => t !== null).map(t => t.endsWith('\n') ? t : t + '\n').join('');
      return { kind, text, by: Object.fromEntries(keys.map(k => [k, val.get(k).user])) };
    }
    const whole = o => { try { return sha(fs.readFileSync(path.join(this.shared, o.blob))) === o.hash; } catch { return false; } };   // not half arrived
    const puts = ops.filter(o => o.t === 'put' && whole(o));
    if (!puts.length) return null;
    const replaced = new Set(puts.map(o => o.parent).filter(Boolean));
    const heads = puts.filter(o => !replaced.has(o.id));                    // sorted: the last one is the latest
    const main = heads[heads.length - 1], ext = path.posix.extname(file), stem = file.slice(0, file.length - ext.length);
    const extra = heads.slice(0, -1).map(o => ({ op: o, name: `${stem} (${o.user})${ext}` }));
    for (const x of extra) if (extra.filter(y => y.name === x.name).length > 1) x.name = `${stem} (${x.op.user}, ${x.op.pc})${ext}`;
    return { kind, head: main.id, hash: main.hash, blob: main.blob, extra: extra.map(x => ({ name: x.name, blob: x.op.blob, hash: x.op.hash })) };
  }

  // One look around. The app does this every few seconds, and when a file is opened or saved.
  poll() {
    // an app that is too old for this shared folder does not work on it (function 6)
    let newest = this.format;
    for (const pc of fs.existsSync(path.join(this.shared, 'changes')) ? fs.readdirSync(path.join(this.shared, 'changes')) : []) {
      try { newest = Math.max(newest, JSON.parse(fs.readFileSync(path.join(this.shared, 'changes', pc, 'app.json'), 'utf8')).format); } catch { /* not here yet */ }
    }
    if (newest > this.format) {
      if (!this.blocked) this.messages.push('This shared folder is used by a newer Workspace. Please update Workspace.');
      this.blocked = 'update'; return { changed: [] };
    }
    if (!fs.existsSync(path.join(this.mine, 'app.json'))) this._writeShared(`changes/${this.pc}/app.json`, JSON.stringify({ format: this.format }));

    // 1) what this PC changed: typed in the app, or changed outside the app in the pages
    this.n = 0; const own = [];
    for (const [file, text] of this.buffers) own.push(...this._changesFor(file, Buffer.from(text, 'utf8')));
    const extras = new Set(Object.values(this.shown).flatMap(s => (s.extra || []).map(x => x.name)));
    for (const file of walk(this.pages)) {
      if (this.buffers.has(file) || extras.has(file)) continue;
      own.push(...this._changesFor(file, fs.readFileSync(path.join(this.pages, file))));
    }
    this.buffers.clear();
    const touched = new Set();
    if (own.length) {
      const name = `changes/${this.pc}/${String(++this.seq).padStart(8, '0')}.json`;
      this._writeShared(name, JSON.stringify({ format: this.format, pc: this.pc, user: this.user, ops: own }));
      this.known.add(name);
      for (const o of own) { o.user = this.user; o.pc = this.pc; this.ops.set(o.id, o); touched.add(o.file); }
    }

    // 2) what has arrived from the others (and, after a restart, this PC's own earlier changes)
    for (const rel of walk(path.join(this.shared, 'changes')).filter(f => f.endsWith('.json') && !f.endsWith('/app.json'))) {
      const name = 'changes/' + rel;
      if (this.known.has(name)) continue;
      let doc; try { doc = JSON.parse(fs.readFileSync(path.join(this.shared, name), 'utf8')); } catch { continue; }   // half arrived: next time
      if (!doc || !Array.isArray(doc.ops)) continue;
      this.known.add(name);
      for (const o of doc.ops) {
        o.user = doc.user; o.pc = doc.pc;
        if (!this.ops.has(o.id)) { this.ops.set(o.id, o); if (doc.pc !== this.pc) this.seenAt.set(o.id, this.now()); }
        this.clock = Math.max(this.clock, stampOf(o.id)[0]); touched.add(o.file);
      }
      if (doc.pc === this.pc) this.seq = Math.max(this.seq, Number(path.basename(rel, '.json')));
    }
    for (const o of this.ops.values()) if (o.t === 'put') touched.add(o.file);   // a picture whose file came later than its entry

    // 3) build the pages that changed, on this PC's own disk
    const changed = [];
    const put = (file, data) => {
      const f = path.join(this.pages, file);
      if (fs.existsSync(f) && fs.readFileSync(f).equals(data)) return;
      fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); changed.push(file);
    };
    for (const file of touched) {
      const b = this._build(file); if (!b) continue;
      if (b.kind === 'blob') {
        put(file, fs.readFileSync(path.join(this.shared, b.blob)));
        for (const x of b.extra) put(x.name, fs.readFileSync(path.join(this.shared, x.blob)));
      } else put(file, Buffer.from(b.text, 'utf8'));
      this.shown[file] = b;
    }
    this._saveState();
    return { changed };
  }

  // Who is changing this file right now: someone else whose change arrived in the last seconds.
  writing(file, within = 10000) {
    const t = this.now(), who = new Set();
    for (const [id, at] of this.seenAt) { const o = this.ops.get(id); if (o.file === file && t - at <= within) who.add(o.user); }
    return [...who].sort();
  }
  // The text of a file in pieces, each with the name of the person it comes from.
  parts(file) {
    const sh = this.shown[file], out = [];
    if (!sh || sh.kind !== 'text') return out;
    [...sh.text].forEach((ch, i) => { const last = out[out.length - 1]; if (last && last.by === sh.by[i]) last.text += ch; else out.push({ by: sh.by[i], text: ch }); });
    return out;
  }
}

// ---- function 5: where the data folder is ----
// A YAML file next to the program names it. Without the file: the folder "data" in the program's folder, as today.
const LOCATION_FILE = 'workspace.yaml';
function dataFolder(programDir, env = {}) {
  if (env.WORKSPACE_DIR) return { dir: env.WORKSPACE_DIR, from: 'WORKSPACE_DIR' };
  let text = null; try { text = fs.readFileSync(path.join(programDir, LOCATION_FILE), 'utf8'); } catch { /* no file */ }
  const m = text && /^data:[ \t]*(?:"([^"\n]*)"|'([^'\n]*)'|([^#\n]*?))[ \t]*(?:#.*)?$/m.exec(text.replace(/\r\n/g, '\n'));
  const named = m ? (m[1] ?? m[2] ?? m[3] ?? '').trim() : '';
  if (!named) return { dir: path.join(programDir, 'data'), from: 'default' };
  return { dir: path.isAbsolute(named) ? named : path.resolve(programDir, named), from: LOCATION_FILE };
}
// The app makes the folder when it is not there yet. When that is not possible (the drive is not connected), it says
// so and does not start somewhere else: starting in another folder would split the work.
function openDataFolder(programDir, env = {}) {
  const where = dataFolder(programDir, env);
  try { fs.mkdirSync(where.dir, { recursive: true }); return { ...where, ok: true }; }
  catch (e) { return { ...where, ok: false, error: `The data folder ${where.dir} can't be reached.` }; }
}

module.exports = { Session, dataFolder, openDataFolder, walk, sha, blocks, diff, FORMAT, LOCATION_FILE };
