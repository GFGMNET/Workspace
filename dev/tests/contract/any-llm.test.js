// Any LLM (plan ANY-LLM): a chat with engine: llm talks to any LLM by its URL, model and token (the secret llm_token), and
// gets from the app what Claude CLI gets: the tools, the project's skills and its MCPs (stdio and http), the pictures an
// MCP tool sends (function 6), and the app's own login to an MCP that needs one (function 5, the MCP standard's OAuth).
// The LLM here is a small fake with the common chat API; the two MCP servers are small but real MCP servers.
// Only the Rust server (1.0) has this feature, so the test is skipped against the 0.x Node server.
'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { startServer, fakeHttp } = require('./helpers');

const RUST = !!process.env.PW_SERVER_CMD;
const TOKEN = 'secret-123';
let s, llm, web, auth, old, tmp, slug;
const authSeen = [];
const seen = [];

// The fake LLM: wants the token; "MCP <server>" → calls that server's tool; after a tool result → says what came back.
function fakeLlm() {
  return fakeHttp((req, res) => {
    let body = ''; req.on('data', c => { body += c; });
    req.on('end', () => {
      const b = body ? JSON.parse(body) : {}; seen.push({ auth: req.headers.authorization || '', body: b });
      if (req.url !== '/v1/chat/completions') { res.writeHead(404); return res.end(); }
      if (req.headers.authorization !== `Bearer ${TOKEN}`) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: { message: 'No valid key' } })); }
      // a model that can't take pictures turns a request with pictures down
      const pics = b.messages.filter(x => Array.isArray(x.content) && x.content.some(p => p.type === 'image_url'));
      if (pics.length && b.model === 'blind') { res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: { message: 'This model does not support images' } })); }
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      const send = delta => res.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta }] })}\n\n`);
      const last = b.messages[b.messages.length - 1];
      if (last.role === 'user' && Array.isArray(last.content)) { send({ content: `Saw ${last.content.filter(p => p.type === 'image_url').length} picture(s): ${last.content[1].image_url.url.slice(0, 22)}` }); res.write('data: [DONE]\n\n'); return res.end(); }
      if (last.role === 'user' && /can't take pictures/.test(String(last.content))) { send({ content: 'No picture for me' }); res.write('data: [DONE]\n\n'); return res.end(); }
      const m = String(last.content).match(/MCP (\w+)/);
      if (last.role === 'tool') send({ content: 'Result: ' + String(last.content) });
      else if (m) {
        const want = /PIC/.test(String(last.content)) ? `mcp__${m[1]}__snap` : `mcp__${m[1]}__`;
        const tool = b.tools.map(t => t.function.name).find(n => n.startsWith(want));
        send({ tool_calls: [{ index: 0, id: 'c1', type: 'function', function: { name: tool, arguments: JSON.stringify({ text: 'hi' }) } }] });
      } else send({ content: 'Tools: ' + b.tools.map(t => t.function.name).join(',') });
      res.write('data: [DONE]\n\n'); res.end();
    });
  });
}
// A real MCP server over stdio (one JSON message per line), with one tool "echo".
const STDIO_MCP = `
const rl = require('readline').createInterface({ input: process.stdin });
const out = m => process.stdout.write(JSON.stringify(m) + '\\n');
rl.on('line', l => {
  const m = JSON.parse(l); if (m.id === undefined) return;
  if (m.method === 'initialize') out({ jsonrpc: '2.0', id: m.id, result: { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'echo', version: '1' } } });
  else if (m.method === 'tools/list') out({ jsonrpc: '2.0', id: m.id, result: { tools: [{ name: 'echo', description: 'Says the text back', inputSchema: { type: 'object', properties: { text: { type: 'string' } } } }, { name: 'snap', description: 'Sends a picture', inputSchema: { type: 'object', properties: {} } }] } });
  else if (m.method === 'tools/call' && m.params.name === 'snap') out({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: 'a small picture' }, { type: 'image', mimeType: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==' }] } });
  else if (m.method === 'tools/call') out({ jsonrpc: '2.0', id: m.id, result: { content: [{ type: 'text', text: 'echo: ' + m.params.arguments.text + ' ' + (process.env.ECHO_KEY || '') }] } });
  else out({ jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'unknown' } });
});`;
// A real MCP server over http (Streamable HTTP), with one tool "shout"; the answer comes as an event stream.
function httpMcp() {
  return fakeHttp((req, res) => {
    let body = ''; req.on('data', c => { body += c; });
    req.on('end', () => {
      const m = JSON.parse(body || '{}');
      if (m.id === undefined) { res.writeHead(202); return res.end(); }
      const result = m.method === 'initialize' ? { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'web', version: '1' } }
        : m.method === 'tools/list' ? { tools: [{ name: 'shout', description: 'Says it loud', inputSchema: { type: 'object', properties: { text: { type: 'string' } } } }] }
        : { content: [{ type: 'text', text: String(m.params.arguments.text).toUpperCase() + (req.headers['mcp-session-id'] === 's1' ? ' (session)' : '') }] };
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Mcp-Session-Id': 's1' });
      res.end(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: m.id, result })}\n\n`);
    });
  });
}

// A real MCP over the older sse way: an event stream that first names the address for the messages; answers come on it.
function sseMcp() {
  let stream = null;
  return fakeHttp((req, res) => {
    if (req.method === 'GET' && req.url === '/sse') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
      res.write('event: endpoint\ndata: /messages?session=1\n\n'); stream = res; return;
    }
    let body = ''; req.on('data', c => { body += c; });
    req.on('end', () => {
      const m = JSON.parse(body || '{}'); res.writeHead(202); res.end();
      if (m.id === undefined || !stream) return;
      const result = m.method === 'initialize' ? { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'old', version: '1' } }
        : m.method === 'tools/list' ? { tools: [{ name: 'ping', description: 'Answers pong', inputSchema: { type: 'object', properties: {} } }] }
        : { content: [{ type: 'text', text: 'pong over sse' }] };
      stream.write(`event: message\ndata: ${JSON.stringify({ jsonrpc: '2.0', id: m.id, result })}\n\n`);
    });
  });
}

// An MCP that needs a login, with its login server (the MCP standard's OAuth: protected resource metadata, authorization
// server metadata, registration, login with PKCE, pass and renewed pass).
function loginMcp() {
  let base = ''; const codes = {};
  const srv = fakeHttp((req, res) => {
    let body = ''; req.on('data', c => { body += c; });
    req.on('end', () => {
      const u = new URL(req.url, base); authSeen.push(`${req.method} ${u.pathname}`);
      const js = (st, v, h = {}) => { res.writeHead(st, { 'Content-Type': 'application/json', ...h }); res.end(JSON.stringify(v)); };
      if (u.pathname === '/.well-known/oauth-protected-resource/mcp') return js(200, { resource: `${base}/mcp`, authorization_servers: [`${base}/auth`], scopes_supported: ['openid', 'offline_access'] });
      if (u.pathname === '/.well-known/oauth-authorization-server/auth') return js(200, { issuer: `${base}/auth`, authorization_endpoint: `${base}/auth/authorize`, token_endpoint: `${base}/auth/token`, registration_endpoint: `${base}/auth/register`, code_challenge_methods_supported: ['S256'] });
      if (u.pathname === '/auth/register') { const r = JSON.parse(body); return js(201, { client_id: 'client-1', redirect_uris: r.redirect_uris }); }
      if (u.pathname === '/auth/authorize') {
        const q = u.searchParams; codes['code-1'] = q.get('code_challenge');
        authSeen.push('scope=' + q.get('scope') + ' resource=' + q.get('resource') + ' method=' + q.get('code_challenge_method'));
        res.writeHead(302, { Location: `${q.get('redirect_uri')}?code=code-1&state=${encodeURIComponent(q.get('state'))}` }); return res.end();
      }
      if (u.pathname === '/auth/token') {
        const f = new URLSearchParams(body);
        if (f.get('grant_type') === 'authorization_code') {
          const ok = codes[f.get('code')] === require('crypto').createHash('sha256').update(f.get('code_verifier')).digest('base64url');
          return ok ? js(200, { access_token: 'pass-1', refresh_token: 'renew-1', expires_in: 30 }) : js(400, { error: 'invalid_grant' });
        }
        if (f.get('grant_type') === 'refresh_token' && f.get('refresh_token') === 'renew-1') return js(200, { access_token: 'pass-2', refresh_token: 'renew-2', expires_in: 3600 });
        return js(400, { error: 'invalid_grant' });
      }
      if (u.pathname === '/mcp') {
        const a = req.headers.authorization || '';
        if (a !== 'Bearer pass-1' && a !== 'Bearer pass-2') return js(401, { error: 'login needed' }, { 'WWW-Authenticate': `Bearer resource_metadata="${base}/.well-known/oauth-protected-resource/mcp"` });
        const m = JSON.parse(body || '{}');
        if (m.id === undefined) { res.writeHead(202); return res.end(); }
        const result = m.method === 'initialize' ? { protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'login', version: '1' } }
          : m.method === 'tools/list' ? { tools: [{ name: 'whoami', description: 'Says which pass came', inputSchema: { type: 'object', properties: {} } }] }
          : { content: [{ type: 'text', text: a === 'Bearer pass-2' ? 'the renewed pass came' : 'the first pass came' }] };
        return js(200, { jsonrpc: '2.0', id: m.id, result });
      }
      res.writeHead(404); res.end();
    });
  });
  return srv.then(x => { base = x.url; return x; });
}

before(async () => {
  if (!RUST) return;
  llm = await fakeLlm(); web = await httpMcp(); auth = await loginMcp(); old = await sseMcp();
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-anyllm-'));
  const script = path.join(tmp, 'echo-mcp.js'); fs.writeFileSync(script, STDIO_MCP);
  s = await startServer();
  fs.mkdirSync(path.join(s.dir, 'skills', 'tidy'), { recursive: true });
  fs.writeFileSync(path.join(s.dir, 'skills', 'tidy', 'SKILL.md'), '---\nname: tidy\ndescription: Use this when asked to tidy up the notes.\n---\n\n# Tidy\n\n1. Sort.\n');
  const yaml = [
    'name: Any LLM',
    'chat:',
    '  engine: llm',
    `  url: ${llm.url}/v1`,
    '  model: some-model',
    '  token: ${secret:llm_token}',
    '  permissions: auto',
    'skills:',
    '  - tidy',
    'mcp:',
    '  - name: echo',
    '    transport: stdio',
    `    command: ${JSON.stringify(process.execPath)}`,
    `    args: [${JSON.stringify(script)}]`,
    '    env:',
    '      ECHO_KEY: ${secret:echo-key}',
    '  - name: web',
    '    transport: http',
    `    url: ${web.url}/mcp`,
    '  - name: old',
    '    transport: sse',
    `    url: ${old.url}/sse`,
    '  - name: login',
    '    transport: http',
    `    url: ${auth.url}/mcp`,
    'blind:',
    '  feature: chat',
    '  engine: llm',
    `  url: ${llm.url}/v1`,
    '  model: blind',
    '  token: ${secret:llm_token}',
    '  permissions: auto',
    '',
  ].join('\n');
  const r = await s.api('POST', '/api/projects', { body: { name: 'Any LLM', yaml } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  slug = r.body.slug;
});
after(async () => { if (s) await s.stop(); if (llm) await llm.close(); if (web) await web.close(); if (auth) await auth.close(); if (old) await old.close(); if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); });

const turn = (body, answer, key = 'chat') => s.sse('POST', `/api/projects/${slug}/f/${key}/chat`, { body, until: e => {
  if (e.type === 'permission' && answer) s.api('POST', `/api/chat-permission/${e.turn}/${e.req}/answer`, { body: { allow: answer === 'allow' } });
  return e.type === 'done' || e.type === 'error';
} });
// the note at the top (an MCP that needs a login) is left out where a test is about something else
const all = ev => ev.filter(e => e.type === 'text').map(e => e.delta).join('');
const text = ev => all(ev).replace(/^\*Note: [^\n]*\*\n\n/, '');
const done = ev => ev.find(e => e.type === 'done') || {};

test('any LLM: without the secret llm_token the chat says the token is missing and sends nothing', { skip: !RUST }, async () => {
  const n = seen.length;
  const ev = await turn({ message: 'hello' });
  assert.match(String(done(ev).error), /token is missing.*Settings → Secrets.*llm_token/);
  assert.equal(seen.length, n, 'nothing was sent to the LLM');
});

test('any LLM: a wrong token is turned down by the LLM, and the chat says so', { skip: !RUST }, async () => {
  assert.equal((await s.api('PUT', '/api/secrets/llm_token', { body: { value: 'wrong' } })).status, 200);
  const ev = await turn({ message: 'hello' });
  assert.match(String(done(ev).error), /did not accept the token \(401\)/);
  assert.equal(seen[seen.length - 1].auth, 'Bearer wrong');
});

test('any LLM: with the token the LLM answers; it gets the five tools, the MCP tools and the project\'s skills', { skip: !RUST }, async () => {
  assert.equal((await s.api('PUT', '/api/secrets/llm_token', { body: { value: TOKEN } })).status, 200);
  const ev = await turn({ message: 'hello' });
  assert.ok(!done(ev).error, String(done(ev).error));
  assert.equal(text(ev), 'Tools: read_file,write_file,delete_file,list_files,run_command,mcp__echo__echo,mcp__echo__snap,mcp__old__ping,mcp__web__shout');
  const req = seen[seen.length - 1];
  assert.equal(req.auth, `Bearer ${TOKEN}`); assert.equal(req.body.model, 'some-model');
  assert.match(req.body.messages[0].content, /Skills of this project.*\n- tidy: Use this when asked to tidy up the notes\. \(skills\/tidy\/SKILL\.md\)/s);
  // the token is in no file of the project
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  assert.ok(walk(path.join(s.dir, 'projects', slug)).every(f => !fs.readFileSync(f).includes(TOKEN)));
});

test('any LLM: a stdio MCP tool asks first, then runs with its secret filled in', { skip: !RUST }, async () => {
  assert.equal((await s.api('PUT', '/api/secrets/echo-key', { body: { value: 'k-42' } })).status, 200);
  const ev = await turn({ message: 'MCP echo' }, 'allow');
  const q = ev.find(e => e.type === 'permission'); assert.ok(q, 'asked first'); assert.equal(q.tool, 'mcp__echo__echo');
  assert.ok(ev.some(e => e.type === 'tool_result' && e.error === false));
  assert.equal(text(ev), 'Result: echo: hi k-42');
});

test('any LLM: an http MCP tool runs (event stream, session kept); "Don\'t allow" is sent back', { skip: !RUST }, async () => {
  const ok = await turn({ message: 'MCP web' }, 'allow');
  assert.equal(text(ok), 'Result: HI (session)');
  const no = await turn({ message: 'MCP web' }, 'deny');
  assert.ok(no.some(e => e.type === 'tool_result' && e.error === true));
  assert.match(text(no), /^Result: The person did not allow this\./);
});

test('any LLM: the chat file says engine llm; the old names for_claude and the new for_llm both work', { skip: !RUST }, async () => {
  const items = (await s.api('GET', `/api/projects/${slug}/f/chat/items`)).body.items;
  const chat = (await s.api('GET', `/api/projects/${slug}/f/chat/items/${items[0].id}`)).body.chat;
  assert.equal(chat.engine, 'llm');
  const feats = (await s.api('GET', `/api/projects/${slug}`)).body.features;
  const sk = feats.find(f => f.key === 'skills').def; assert.equal(sk.for_llm, 'skills'); assert.equal(sk.for_claude, 'skills'); assert.equal(sk.folder, 'skills');
  const old = (await s.api('POST', '/api/projects', { body: { name: 'Old skills', yaml: 'name: Old skills\nmine:\n  feature: skills\n' } })).body.slug;
  assert.equal((await s.api('PUT', '/api/features/oldskills', { body: { yaml: 'name: Old skills\nfor_claude: skills\n' } })).status, 200);
  assert.equal((await s.api('PUT', `/api/projects/${old}/yaml`, { body: { yaml: 'name: Old skills\noldskills:\n' } })).status, 200);
  const od = (await s.api('GET', `/api/projects/${old}`)).body.features.find(f => f.key === 'oldskills').def;
  assert.equal(od.folder, '.claude/skills', 'a feature with the old name keeps the old folder');
});

test('any LLM: an MCP reached the older sse way works too', { skip: !RUST }, async () => {
  const ev = await turn({ message: 'MCP old' }, 'allow');
  assert.equal(text(ev), 'Result: pong over sse');
});

test('any LLM: a picture an MCP tool sends goes to the LLM as a picture; it is not kept in the chat file', { skip: !RUST }, async () => {
  const ev = await turn({ message: 'MCP echo PIC' }, 'allow');
  assert.equal(text(ev), 'Saw 1 picture(s): data:image/png;base64,');
  const req = seen[seen.length - 1].body;
  const last = req.messages[req.messages.length - 1];
  assert.equal(last.role, 'user'); assert.equal(last.content[1].type, 'image_url');
  assert.match(req.messages[req.messages.length - 2].content, /a small picture\n\(picture 1: see the next message\)/);
  const id = ev.find(e => e.type === 'chat').id;
  const file = fs.readFileSync(path.join(s.dir, 'projects', slug, 'chats', id + '.json'), 'utf8');
  assert.ok(!file.includes('iVBORw0KGgo'), 'the picture is not in the chat file');
});

test('any LLM: a model that can\'t take pictures gets the answer without them, and the chat goes on', { skip: !RUST }, async () => {
  const ev = await turn({ message: 'MCP echo PIC' }, 'allow', 'blind');
  assert.ok(!(ev.find(e => e.type === 'done') || {}).error, String((ev.find(e => e.type === 'done') || {}).error));
  assert.equal(text(ev), 'No picture for me');
});

test('any LLM: an MCP that needs a login — the app starts the login, keeps the pass as a secret and renews it', { skip: !RUST }, async () => {
  // 1) without a login: a note with the login page (the app registered itself at the login server)
  const ev = await turn({ message: 'hello' });
  const note = all(ev).match(/\*Note: [^\n]*\*/)[0];
  assert.match(note, /the MCP "login" needs a login\. \[Log in to login\]\((http[^)]+)\), then send your message again/);
  const page = note.match(/\]\((http[^)]+)\)/)[1];
  assert.ok(page.startsWith(`${auth.url}/auth/authorize?`) && authSeen.includes('POST /auth/register'));
  // 2) the browser: the login page sends it back to the app, which gets the pass
  const back = await fetch(page, { redirect: 'manual' });
  assert.equal(back.status, 302);
  assert.match(authSeen.find(x => x.startsWith('scope=')), /scope=openid offline_access resource=.*\/mcp method=S256/);
  const done = await fetch(back.headers.get('location'));
  assert.equal(done.status, 200, await done.clone().text());
  assert.match(await done.text(), /Logged in to &quot;login&quot;|Logged in to "login"/);
  const names = JSON.stringify((await s.api('GET', '/api/secrets')).body);
  assert.match(names, /mcp-login\.login/);
  // 3) the next message: the pass (renewed, it was about to run out) goes with every call
  const ev2 = await turn({ message: 'MCP login' }, 'allow');
  assert.ok(!/needs a login/.test(all(ev2)), all(ev2));
  assert.equal(text(ev2), 'Result: the renewed pass came');
  assert.ok(authSeen.filter(x => x === 'POST /auth/token').length === 2, 'the pass was renewed once');
  // the pass stands in no file of the project
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
  assert.ok(walk(path.join(s.dir, 'projects', slug)).every(f => !fs.readFileSync(f).includes('pass-2')));
});
