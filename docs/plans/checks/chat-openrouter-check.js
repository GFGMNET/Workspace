// Check of 9 Dec 2026, written for the plan draft "Chat: OpenRouter" (removed 11 Dec 2026); now function 1 of docs/plans/ANY-LLM.md — against the real OpenRouter and the real
// app server (the Rust server with the trial change for engine: openrouter). Nothing here plays OpenRouter.
//  Function 1 — Chat can be set to OpenRouter:
//   1) OpenRouter's address answers and its list of models can be read; models that cost nothing and can use tools are in it
//   2) a request without a key is turned down, for the missing key
//   3) the key is accepted by OpenRouter (only with OPENROUTER_KEY)
//   4) in the app: a chat with engine: openrouter gives a whole answer, piece by piece (only with OPENROUTER_KEY)
//   5) in the app: the model creates a file in the project folder with the app's tools (only with OPENROUTER_KEY)
//  Function 2 — the key is stored as a secret:
//   6) no key under Settings → Secrets: the chat says so and sends nothing
//   7) a key from Settings → Secrets is the one that is sent: a made-up key is turned down by OpenRouter, for the key
//   8) the key stands nowhere in the project folder, in a chat file, in an answer of the app or in the app's output
// The key comes only from the environment variable OPENROUTER_KEY (a repository secret) and is never printed.
// Usage: PW_SERVER_CMD="<workspace-server> {port}" [OPENROUTER_KEY=…] [OPENROUTER_MODEL=…] node docs/plans/checks/chat-openrouter-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const { startServer } = require('../../../tests/contract/helpers');

const OR = 'https://openrouter.ai/api/v1';
const KEY = (process.env.OPENROUTER_KEY || '').trim();
const FAKE = 'sk-or-' + 'v1-' + '0'.repeat(64);   // made up; put together here so GitHub's secret scan does not take it for a real key
let fails = 0, skipped = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const skip = msg => { console.log('NOT TRIED  ' + msg); skipped++; };
const clean = t => String(t == null ? '' : t).split(KEY || '\u0000').join('<key>').replace(/\s+/g, ' ').slice(0, 300);

const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const holding = (dir, what) => walk(dir).filter(f => { try { return fs.readFileSync(f).includes(what); } catch { return false; } }).map(f => path.relative(dir, f).replace(/\\/g, '/'));

(async () => {
  if (!process.env.PW_SERVER_CMD) { console.log('FAIL  PW_SERVER_CMD is not set (the check needs the real app server)'); process.exit(1); }
  console.log(KEY ? 'A key is there (OPENROUTER_KEY).' : 'No key (OPENROUTER_KEY is empty): the steps that need one are not tried.');

  // ---- 1) the real OpenRouter: address and list of models ----
  let free = [];
  try {
    const r = await fetch(OR + '/models');
    const j = await r.json();
    const all = Array.isArray(j.data) ? j.data : [];
    res(r.status === 200 && all.length > 0, `1) OpenRouter answers and lists its models (status ${r.status}, ${all.length} models)`);
    free = all.filter(m => m.pricing && Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0 && (m.supported_parameters || []).includes('tools')).map(m => m.id);
    res(free.length > 0, `1) models that cost nothing and can use tools: ${free.length} (${free.slice(0, 6).join(', ')}${free.length > 6 ? ', …' : ''})`);
  } catch (e) { res(false, '1) OpenRouter can\'t be reached: ' + clean(e.message)); }
  if (process.env.OPENROUTER_MODEL) free.unshift(process.env.OPENROUTER_MODEL);
  const models = free.slice(0, 10);

  // ---- 2) without a key ----
  try {
    const r = await fetch(OR + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: models[0] || 'openrouter/auto', messages: [{ role: 'user', content: 'hello' }] }) });
    const t = await r.text(); let m = t; try { const j = JSON.parse(t); m = (j.error && j.error.message) || t; } catch {}
    res(r.status === 401, `2) a request without a key is turned down (status ${r.status}: ${clean(m)})`);
  } catch (e) { res(false, '2) request without a key: ' + clean(e.message)); }

  // ---- 3) the key itself ----
  if (!KEY) skip('3) the key is accepted by OpenRouter');
  else try {
    const r = await fetch(OR + '/key', { headers: { Authorization: 'Bearer ' + KEY } });
    const j = await r.json().catch(() => ({})); const d = j.data || {};
    res(r.status === 200, `3) OpenRouter accepts the key (status ${r.status}; limit: ${d.limit}, used: ${d.usage}, left: ${d.limit_remaining}${r.status === 200 ? '' : '; ' + clean(j.error && j.error.message)})`);
  } catch (e) { res(false, '3) asking OpenRouter about the key: ' + clean(e.message)); }

  // ---- the real app ----
  const s = await startServer();
  try {
    const proj = (await s.api('GET', '/api/projects/test-2')).body;
    const base = fs.readFileSync(proj.yamlPath, 'utf8');
    const chat = (key, model, secret) => `\n${key}:\n  feature: chat\n  engine: openrouter\n  model: ${model}\n  api_key: \${secret:${secret}}\n  permissions: auto\n`;
    const setYaml = async model => {
      const yaml = base + chat('orchat', model, 'openrouter-key') + chat('ornokey', model, 'openrouter-none') + chat('orbad', model, 'openrouter-bad');
      const r = await s.api('PUT', '/api/projects/test-2/yaml', { body: { yaml } });
      if (r.status !== 200) throw new Error('project.yaml not accepted: ' + JSON.stringify(r.body));
    };
    const turn = async (key, message) => {
      const ev = await s.sse('POST', `/api/projects/test-2/f/${key}/chat`, { body: { message }, until: e => e.type === 'done' || e.type === 'error', timeout: 180000 });
      const text = ev.filter(e => e.type === 'text').map(e => e.delta).join('');
      const end = ev.find(e => e.type === 'done' || e.type === 'error') || {};
      return { ev, text, pieces: ev.filter(e => e.type === 'text').length, error: end.type === 'error' ? (end.message || 'error') : (end.error || (end.type ? null : 'no end in 3 minutes')), tools: ev.filter(e => e.type === 'tool').map(e => e.name) };
    };
    const firstModel = models[0] || 'openrouter/auto';
    await setYaml(firstModel);
    const f = (await s.api('GET', '/api/projects/test-2')).body.features.find(x => x.key === 'orchat');
    res(f && f.def.engine === 'openrouter' && f.def.api_key === '${secret:openrouter-key}', '   the app takes the chat with engine: openrouter; project.yaml holds only the name of the secret');

    // 6) no key in the Secrets
    const a = await turn('ornokey', 'hello');
    res(!!a.error && /key is missing/i.test(String(a.error)) && !a.text, `6) no key under Settings → Secrets: the chat says so (${clean(a.error)})`);

    // 7) the key from the Secrets is the one that is sent
    await s.api('PUT', '/api/secrets/openrouter-bad', { body: { value: FAKE } });
    const b = await turn('orbad', 'hello');
    res(!!b.error && /did not accept the key/i.test(String(b.error)), `7) a made-up key from Settings → Secrets is sent and turned down by OpenRouter (${clean(b.error)})`);

    // 4) + 5) with the real key
    if (!KEY) { skip('4) a whole answer through the app'); skip('5) the model creates a file through the app'); }
    else {
      const put = await s.api('PUT', '/api/secrets/openrouter-key', { body: { value: KEY } });
      res(put.status === 200, `   the key is entered into the app's Secrets (status ${put.status})`);
      let answered = null, wrote = null; const tried = [];
      for (const m of models) {
        await setYaml(m);
        if (!answered) {
          const r = await turn('orchat', 'Answer in one short sentence, without using a tool: what is a project folder?');
          if (!r.error && r.text.trim()) answered = { m, r }; else { tried.push(`${m}: ${clean(r.error || 'empty answer')}`); continue; }
        }
        const w = await turn('orchat', 'Create the file notes/openrouter-check.md with exactly this text: Hello from OpenRouter. Use the write_file tool, then say done.');
        const file = walk(s.dir).find(x => x.replace(/\\/g, '/').endsWith('notes/openrouter-check.md'));
        if (!w.error && file) { wrote = { m, w, file }; break; }
        tried.push(`${m} (file): ${clean(w.error || 'no file; tools used: ' + (w.tools.join(', ') || 'none') + '; said: ' + w.text)}`);
      }
      for (const t of tried) console.log('      tried  ' + t);
      res(!!answered, answered ? `4) a whole answer through the app, in ${answered.r.pieces} pieces, model ${answered.m}: "${clean(answered.r.text)}"` : '4) no model gave an answer through the app');
      res(!!wrote, wrote ? `5) the model created a file in the project folder with the app's tools, model ${wrote.m} (${path.relative(s.dir, wrote.file).replace(/\\/g, '/')}: "${clean(fs.readFileSync(wrote.file, 'utf8'))}")` : '5) no model created the file through the app');
    }

    // 8) where the key stands
    for (const [name, k] of [['the made-up key', FAKE]].concat(KEY ? [['the real key', KEY]] : [])) {
      const where = holding(s.dir, k);
      const outside = where.filter(x => !/(^|\/)\.secrets\.json$/.test(x) && !/(^|\/)\.app\//.test(x));
      res(outside.length === 0, `8) ${name} stands in no project folder and no chat file (files that hold it as plain text: ${where.join(', ') || 'none'})`);
      const st = await s.api('GET', '/api/secrets'); const pr = await s.api('GET', '/api/projects/test-2');
      res(!st.text.includes(k) && !pr.text.includes(k) && !s.log().includes(k), `8) ${name} is in no answer of the app (Secrets list, project) and not in the app's output`);
    }
    const y = fs.readFileSync(proj.yamlPath, 'utf8');
    res(y.includes('api_key: ${secret:openrouter-key}'), '8) project.yaml still holds only: api_key: ${secret:openrouter-key}');
  } catch (e) { res(false, 'the app part stopped: ' + clean(e.stack || e.message)); }
  finally { await s.stop(); }

  console.log(`\n${fails ? fails + ' step(s) FAILED' : 'all tried steps ok'}${skipped ? `; ${skipped} step(s) NOT TRIED (no key)` : ''}`);
  process.exit(fails || skipped ? 1 : 0);
})();
