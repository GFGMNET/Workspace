// Any LLM (plan ANY-LLM): a chat with engine: llm talks to any LLM by its URL, model and token (the secret llm_token), and
// gets from the app what Claude CLI gets: the tools, the project's skills and its MCPs (stdio and http).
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
let s, llm, web, tmp, slug;
const seen = [];

// The fake LLM: wants the token; "MCP <server>" → calls that server's tool; after a tool result → says what came back.
function fakeLlm() {
  return fakeHttp((req, res) => {
    let body = ''; req.on('data', c => { body += c; });
    req.on('end', () => {
      const b = body ? JSON.parse(body) : {}; seen.push({ auth: req.headers.authorization || '', body: b });
      if (req.url !== '/v1/chat/completions') { res.writeHead(404); return res.end(); }
      if (req.headers.authorization !== `Bearer ${TOKEN}`) { res.writeHead(401, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: { message: 'No valid key' } })); }
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      const send = delta => res.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta }] })}\n\n`);
      const last = b.messages[b.messages.length - 1];
      const m = String(last.content).match(/MCP (\w+)/);
      if (last.role === 'tool') send({ content: 'Result: ' + String(last.content) });
      else if (m) {
        const tool = b.tools.map(t => t.function.name).find(n => n.startsWith(`mcp__${m[1]}__`));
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
  else if (m.method === 'tools/list') out({ jsonrpc: '2.0', id: m.id, result: { tools: [{ name: 'echo', description: 'Says the text back', inputSchema: { type: 'object', properties: { text: { type: 'string' } } } }] } });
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

before(async () => {
  if (!RUST) return;
  llm = await fakeLlm(); web = await httpMcp();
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
    '',
  ].join('\n');
  const r = await s.api('POST', '/api/projects', { body: { name: 'Any LLM', yaml } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  slug = r.body.slug;
});
after(async () => { if (s) await s.stop(); if (llm) await llm.close(); if (web) await web.close(); if (tmp) fs.rmSync(tmp, { recursive: true, force: true }); });

const turn = (body, answer) => s.sse('POST', `/api/projects/${slug}/f/chat/chat`, { body, until: e => {
  if (e.type === 'permission' && answer) s.api('POST', `/api/chat-permission/${e.turn}/${e.req}/answer`, { body: { allow: answer === 'allow' } });
  return e.type === 'done' || e.type === 'error';
} });
const text = ev => ev.filter(e => e.type === 'text').map(e => e.delta).join('');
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
  assert.equal(text(ev), 'Tools: read_file,write_file,delete_file,list_files,run_command,mcp__echo__echo,mcp__web__shout');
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
