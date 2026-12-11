// The Editor (plan docs/plans/done/EDITOR.md, 1.0.3): the switch Project / Files on a project's page. Files shows the project's
// file list and the Monaco editor (the editor part of VS Code, packed into the app under vendor/monaco) — one file, or two
// side by side, and a button that maximizes it. It replaces the VS Code tab. Monaco is loaded when Files is opened first.
'use strict';
// What is open stays while the user moves around in the app (also unsaved text): the page can be drawn again at any time.
const ED = { slug: null, panes: [], active: 0, max: false, open: new Set(), loading: null, editors: [], tree: null };
const ED_LANG = { ps1: 'powershell', psm1: 'powershell', psd1: 'powershell', bat: 'bat', cmd: 'bat', sh: 'shell', bash: 'shell', zsh: 'shell', py: 'python',
  js: 'javascript', mjs: 'javascript', cjs: 'javascript', ts: 'typescript', json: 'json', yaml: 'yaml', yml: 'yaml', xml: 'xml', svg: 'xml', html: 'html', htm: 'html',
  css: 'css', sql: 'sql', ini: 'ini', conf: 'ini', cfg: 'ini', toml: 'ini', env: 'ini', md: 'markdown', cs: 'csharp', java: 'java', go: 'go', php: 'php', pl: 'perl',
  rb: 'ruby', rs: 'rust', c: 'c', h: 'c', cpp: 'cpp', hpp: 'cpp' };
const edLang = p => (/(^|\/)dockerfile$/i.test(p) ? 'dockerfile' : ED_LANG[(String(p).match(/\.([^./\\]+)$/) || [, ''])[1].toLowerCase()] || 'plaintext');
const edDark = () => { const t = document.documentElement.dataset.theme; return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); };
const ED_SPLIT = '<svg class="ico" aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/></svg>';
const ED_MAX = '<svg class="ico" aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
const ED_MIN = '<svg class="ico" aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';

// Monaco stops its own background work with a "Canceled" notice when a text is closed; that is no error.
addEventListener('unhandledrejection', e => { if (e.reason && (e.reason.name === 'Canceled' || e.reason.message === 'Canceled')) e.preventDefault(); });
// The app's theme button changes the editor too.
new MutationObserver(() => { if (window.monaco && ED.editors.length) window.monaco.editor.setTheme(edDark() ? 'vs-dark' : 'vs'); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

function edLoadMonaco() {
  if (window.monaco) return Promise.resolve(window.monaco);
  if (ED.loading) return ED.loading;
  ED.loading = new Promise((resolve, reject) => {
    const s = document.createElement('script'); s.src = 'vendor/monaco/vs/loader.js';
    s.onerror = () => reject(new Error('The editor\'s files are missing in the program folder (app/public/vendor/monaco).'));
    s.onload = () => { try { window.require.config({ paths: { vs: 'vendor/monaco/vs' } }); window.require(['vs/editor/editor.main'], () => resolve(window.monaco), () => reject(new Error('The editor could not be loaded.'))); } catch (e) { reject(e); } };
    document.head.appendChild(s);
  });
  ED.loading.catch(() => { ED.loading = null; });
  return ED.loading;
}
const edDirty = p => !!p.model && p.model.getValue() !== p.saved;
const edSyncDirty = () => { App.dirty = ED.panes.some(edDirty); };

async function renderEditor(body) {
  const p = S.project, scope = 'p/' + p.slug;
  if (ED.slug !== p.slug) {                       // another project: what was open there is closed
    ED.panes.forEach(x => x.model && x.model.dispose());
    Object.assign(ED, { slug: p.slug, panes: [{ path: '', model: null, saved: '' }], active: 0, max: false, open: new Set() });
  }
  ED.editors.forEach(e => e.dispose()); ED.editors = [];
  body.innerHTML = `<div class="empty">Loading the editor…</div>`;
  let monaco;
  try { monaco = await edLoadMonaco(); }
  catch (e) { body.innerHTML = `<div class="card" style="max-width:640px"><h2>${icon('warn')} The editor did not start</h2><p class="muted">${esc(e.message)}</p></div>`; fillIcons(body); return; }
  if (!body.isConnected || !S.project || S.project.slug !== p.slug) return;
  body.innerHTML = `<div class="edwrap ${ED.max ? 'max' : ''}" data-editor>
    <div class="ilist tree edtree"><div class="hd"><b>${esc(p.name)}</b><button class="btn ghost sm" type="button" data-ednew title="New file">${icon('plus', 14)} File</button></div>
      <label class="finput">${icon('search', 14)}<input type="search" data-edfilter placeholder="Filter files" aria-label="Filter files"></label>
      <ul class="tree-root" data-edtree></ul>
      <div class="faint small edhint" data-edhint hidden>Click a side, then a file — or drag a file onto a side.</div></div>
    <div class="edpanes" data-edpanes></div></div>`;
  const wrap = $('[data-editor]', body);

  const fileIcon = n => icon(/\.(png|jpe?g|gif|webp|svg|bmp|avif|ico)$/i.test(n) ? 'image' : /\.(md|txt)$/i.test(n) ? 'file' : /\.(ya?ml|json|ini|toml)$/i.test(n) ? 'list' : 'terminal', 14);
  const drawTree = async () => {
    try { ED.tree = await api(`/api/fs/tree?scope=${enc(scope)}&path=`); } catch (e) { $('[data-edtree]', wrap).innerHTML = `<li class="faint small" style="padding:8px">${esc(e.message)}</li>`; return; }
    if (!wrap.isConnected) return;
    const q = $('[data-edfilter]', wrap).value.trim().toLowerCase();
    const isOpen = path => ED.panes.some(x => x.path === path);
    const node = (n, d) => n.dir
      ? `<li><button type="button" class="tn dir ${ED.open.has(n.path) ? 'open' : ''}" data-dir="${esc(n.path)}" style="padding-left:${8 + d * 14}px" aria-expanded="${ED.open.has(n.path)}"><span class="car">${icon('chevr', 12)}</span>${icon('folder', 14)}<span class="nm">${esc(n.name)}</span></button>${ED.open.has(n.path) ? `<ul>${n.children.map(c => node(c, d + 1)).join('')}</ul>` : ''}</li>`
      : `<li><a class="tn ${isOpen(n.path) ? 'active' : ''}" href="#" draggable="true" data-file="${esc(n.path)}" style="padding-left:${22 + d * 14}px" title="${esc(n.path)}">${fileIcon(n.name)}<span class="nm">${esc(n.name)}</span></a></li>`;
    let html;
    if (q) { const flat = []; const walk = l => l.forEach(n => { if (n.dir) walk(n.children); else flat.push(n); }); walk(ED.tree.children);
      html = flat.filter(n => n.path.toLowerCase().includes(q)).slice(0, 300).map(n => `<li><a class="tn ${isOpen(n.path) ? 'active' : ''}" href="#" draggable="true" data-file="${esc(n.path)}" style="padding-left:8px">${fileIcon(n.name)}<span class="nm">${esc(n.path)}</span></a></li>`).join('') || '<li class="faint small" style="padding:8px">No match.</li>';
    } else html = ED.tree.children.map(n => node(n, 0)).join('') || '<li class="faint small" style="padding:8px">Empty folder.</li>';
    const ul = $('[data-edtree]', wrap); ul.innerHTML = html;
    $$('[data-dir]', ul).forEach(b => b.onclick = () => { ED.open.has(b.dataset.dir) ? ED.open.delete(b.dataset.dir) : ED.open.add(b.dataset.dir); drawTree(); });
    $$('[data-file]', ul).forEach(a => { a.onclick = e => { e.preventDefault(); openFile(a.dataset.file, ED.active); }; a.ondragstart = e => e.dataTransfer.setData('text/plain', a.dataset.file); });
  };
  ED.refreshTree = () => { if (wrap.isConnected) drawTree(); };

  const mark = i => { const el = $(`[data-pane="${i}"]`, wrap); if (el) $('[data-dirty]', el).textContent = edDirty(ED.panes[i]) ? '· changed' : ''; edSyncDirty(); };
  const drawPanes = () => {
    ED.editors.forEach(e => e.dispose()); ED.editors = [];
    const two = ED.panes.length > 1;
    $('[data-edhint]', wrap).hidden = !two;
    $('[data-edpanes]', wrap).classList.toggle('two', two);
    $('[data-edpanes]', wrap).innerHTML = ED.panes.map((x, i) => `<div class="pane edpane ${two && i === ED.active ? 'active' : ''}" data-pane="${i}">
      <div class="bar row edbar"><b class="mono ednm" data-name title="${esc(x.path)}">${esc(x.path || 'No file open')}</b><span class="chip" data-lang ${x.model ? '' : 'hidden'}>${esc(x.model ? x.model.getLanguageId() : '')}</span><span class="chip accent" data-who hidden></span><span class="faint small" data-dirty></span><span class="sp"></span>
        ${i === 0 ? `<button class="btn sm ${two ? '' : 'ghost'} edtool ${two ? 'on' : ''}" type="button" data-split title="${two ? 'Back to one file' : 'A second file next to this one'}" aria-label="Two files side by side" aria-pressed="${two}">${ED_SPLIT}</button><button class="btn sm ${ED.max ? '' : 'ghost'} edtool ${ED.max ? 'on' : ''}" type="button" data-max title="${ED.max ? 'Back to the normal size' : 'Maximize the editor'}" aria-label="Maximize the editor" aria-pressed="${ED.max}">${ED.max ? ED_MIN : ED_MAX}</button>` : ''}
        <button class="btn sm primary" type="button" data-save>Save</button>${i > 0 ? '<button class="btn sm ghost" type="button" data-close title="Close this side" aria-label="Close this side">✕</button>' : ''}</div>
      <div class="edhost" data-host></div>
      <div class="faint small edfoot"><span data-pos></span><span>Ctrl+S saves · Ctrl+F finds · F1 shows all commands</span></div></div>`).join('');
    ED.panes.forEach((x, i) => {
      const el = $(`[data-pane="${i}"]`, wrap);
      // Monaco draws nothing without a text: a side with no file open gets an empty one that can't be typed in
      const ed = monaco.editor.create($('[data-host]', el), { model: x.model || monaco.editor.createModel('', 'plaintext'), readOnly: !x.model, theme: edDark() ? 'vs-dark' : 'vs',
        automaticLayout: true, fontSize: 13, minimap: { enabled: true }, scrollBeyondLastLine: false, dropIntoEditor: { enabled: false } });
      ED.editors.push(ed);
      ed.onDidChangeModelContent(() => mark(i));
      ed.onDidChangeCursorPosition(e => { $('[data-pos]', el).textContent = x.model ? `Line ${e.position.lineNumber}, Column ${e.position.column}` : ''; });
      ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => save(i));
      el.addEventListener('pointerdown', () => { if (ED.active !== i) { ED.active = i; $$('.edpane', wrap).forEach((n, k) => n.classList.toggle('active', ED.panes.length > 1 && k === i)); } }, true);
      el.ondragover = e => e.preventDefault();
      el.ondrop = e => { e.preventDefault(); const f = e.dataTransfer.getData('text/plain'); if (f) openFile(f, i); };
      $('[data-save]', el).onclick = () => save(i);
      const sp = $('[data-split]', el); if (sp) sp.onclick = () => split(ED.panes.length === 1);
      const mx = $('[data-max]', el); if (mx) mx.onclick = () => setMax(!ED.max);
      const cl = $('[data-close]', el); if (cl) cl.onclick = () => split(false);
      mark(i);
    });
    fillIcons(wrap);
  };
  const setMax = on => { ED.max = on; wrap.classList.toggle('max', on); drawPanes(); };
  const split = on => {
    if (on && ED.panes.length === 1) { ED.panes.push({ path: '', model: null, saved: '' }); ED.active = 1; }
    if (!on && ED.panes.length === 2) {
      const x = ED.panes[1];
      if (edDirty(x) && !confirm(`${x.path} has changes that are not saved. Close it anyway?`)) return;
      if (x.model) x.model.dispose(); ED.panes.pop(); ED.active = 0;
    }
    drawPanes(); drawTree();
  };
  const openFile = async (path, i) => {
    const x = ED.panes[i]; if (!x) return;
    if (x.path === path) return;
    const other = ED.panes.findIndex((y, k) => k !== i && y.path === path);
    if (other >= 0) { toast('This file is already open on the other side'); return; }
    if (edDirty(x) && !confirm(`${x.path} has changes that are not saved. Open another file anyway?`)) return;
    let f;
    try { f = await api(`/api/fs/file?scope=${enc(scope)}&path=${enc(path)}`); } catch (e) { toast(e.message); return; }
    if (!f.text) { toast(`${f.name} is not a text file — the Explorer shows it`); return; }
    const old = x.model;
    x.path = path; x.saved = f.content; x.model = monaco.editor.createModel(f.content, edLang(path));
    const ed = ED.editors[i]; const empty = ed.getModel();
    ed.setModel(x.model); ed.updateOptions({ readOnly: false });
    if (old) old.dispose(); else if (empty && empty !== x.model) empty.dispose();
    const el = $(`[data-pane="${i}"]`, wrap);
    $('[data-name]', el).textContent = path; $('[data-name]', el).title = path;
    const lg = $('[data-lang]', el); lg.hidden = false; lg.textContent = x.model.getLanguageId();
    mark(i); drawTree(); ed.focus();
  };
  const save = async i => {
    const x = ED.panes[i]; if (!x || !x.model) return;
    const v = x.model.getValue();
    try { await api(`/api/fs/file?scope=${enc(scope)}&path=${enc(x.path)}`, { method: 'PUT', body: { content: v, base: x.saved } }); }
    catch (e) { toast('Not saved: ' + e.message); return; }
    x.saved = v; mark(i); toast('Saved');
  };

  // Working together (plan WORKING-TOGETHER, 1.0.4): when the app shares its data folder, an open file is kept in step
  // with the others every 2 seconds — what was typed is written down by itself, what someone else changed appears in the
  // file, and the bar shows who is changing it right now. Nothing of this runs when working together is off.
  const putText = (ed, model, text) => {
    const cur = model.getValue(); if (cur === text) return;
    let a = 0; const n = Math.min(cur.length, text.length);
    while (a < n && cur.charCodeAt(a) === text.charCodeAt(a)) a++;
    let b = 0; while (b < n - a && cur.charCodeAt(cur.length - 1 - b) === text.charCodeAt(text.length - 1 - b)) b++;
    const from = model.getPositionAt(a), to = model.getPositionAt(cur.length - b);
    ed.executeEdits('together', [{ range: new monaco.Range(from.lineNumber, from.column, to.lineNumber, to.column), text: text.slice(a, text.length - b) }]);
  };
  const together = async () => {
    for (let i = 0; i < ED.panes.length; i++) {
      const x = ED.panes[i], ed = ED.editors[i]; if (!x || !x.model || !ed || x.busy) continue;
      x.busy = true;
      try {
        const url = `/api/fs/file?scope=${enc(scope)}&path=${enc(x.path)}`, model = x.model, v = model.getValue();
        if (v !== x.saved) { await api(url, { method: 'PUT', body: { content: v, base: x.saved } }); x.saved = v; }
        const f = await api(url);
        // someone else's change: into the open file — unless the user typed in this very moment (then at the next turn)
        if (ED.panes[i] === x && x.model === model && typeof f.content === 'string' && f.content !== x.saved && model.getValue() === v) { x.saved = f.content; putText(ed, model, f.content); }
        const w = await api(`/api/together/who?scope=${enc(scope)}&path=${enc(x.path)}`);
        const el = $(`[data-pane="${i}"] [data-who]`, wrap);
        if (el) { el.hidden = !w.who.length; el.textContent = w.who.join(', '); el.title = w.who.length ? `${w.who.join(', ')} ${w.who.length > 1 ? 'are' : 'is'} changing this file right now` : ''; }
        mark(i);
      } catch { /* the next turn tries again */ }
      x.busy = false;
    }
  };
  clearInterval(ED.timer); ED.timer = null;
  api('/api/together').then(t => { if (t && t.on && !t.update && wrap.isConnected) ED.timer = setInterval(() => { if (!wrap.isConnected) { clearInterval(ED.timer); ED.timer = null; return; } together(); }, 2000); }).catch(() => {});

  $('[data-edfilter]', wrap).oninput = () => drawTree();
  $('[data-ednew]', wrap).onclick = () => modal({ title: 'New file', ok: 'Create',
    body: `<div class="field"><label for="ednf">Name</label><input id="ednf" name="n" required placeholder="notes.md or scripts/backup.ps1"></div><p class="faint small" style="margin:0">In the project's folder. A folder in front of the name is created with it.</p>`,
    onOk: async f => { const name = f.n.value.trim().replace(/\\/g, '/').replace(/^\/+/, ''); if (!name) throw new Error('Please enter a name');
      await api(`/api/fs/file?scope=${enc(scope)}&path=${enc(name)}&create=1`, { method: 'PUT', body: { content: '' } });
      name.split('/').slice(0, -1).reduce((acc, part) => { const d = acc ? acc + '/' + part : part; ED.open.add(d); return d; }, '');
      await drawTree(); await openFile(name, ED.active); } });
  drawPanes(); await drawTree(); fillIcons(body);
}
// for the tests
window.edState = () => ({ panes: ED.panes.map(p => ({ path: p.path, dirty: edDirty(p), lang: p.model ? p.model.getLanguageId() : '', value: p.model ? p.model.getValue() : '' })), active: ED.active, max: ED.max });
