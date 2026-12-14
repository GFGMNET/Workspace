// Check for docs/plans/done/ANY-LLM.md, function 6 — the real OpenSCAD MCP (started as the app starts it: `uvx openscad-mcp`,
// app/starter/mcp/openscad.yaml) draws a picture of a cube, and a real model in LM Studio that can see pictures gets that
// picture the way the app would send it (the common chat API, the picture as image_url) and says what it sees.
// Usage: LMS_URL=http://127.0.0.1:1234 LMS_MODEL=<model key> node docs/plans/checks/any-llm-pictures-check.js
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const short = t => String(t || '').replace(/\s+/g, ' ').slice(0, 300);
const LMS = (process.env.LMS_URL || 'http://127.0.0.1:1234').replace(/\/$/, '');
const MODEL = process.env.LMS_MODEL || '';
const CUBE = 'cube([20, 20, 20], center = true);';

// a small MCP client over stdio (one JSON message per line), as the app's mcp_client.rs does it
function stdioServer(cmd, args, cwd) {
  const p = spawn(cmd, args, { cwd, stdio: ['pipe', 'pipe', 'pipe'], shell: process.platform === 'win32' });
  let buf = ''; const waiting = new Map(); let next = 1; let err = '';
  p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); let m; try { m = JSON.parse(l); } catch { continue; } if (m.id !== undefined && waiting.has(m.id) && !m.method) { waiting.get(m.id)(m); waiting.delete(m.id); } } });
  p.stderr.on('data', d => { err = (err + d).slice(-2000); });
  const call = (method, params, ms = 120000) => new Promise((ok, no) => { const id = next++; const t = setTimeout(() => no(new Error(`no answer to ${method} in ${ms / 1000} s; stderr: ${short(err)}`)), ms); waiting.set(id, m => { clearTimeout(t); ok(m); }); p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); });
  const note = method => p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method }) + '\n');
  return { call, note, stop: () => p.kill(), err: () => err };
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-openscad-'));
  fs.writeFileSync(path.join(dir, 'cube.scad'), CUBE + '\n');
  const s = stdioServer('uvx', ['openscad-mcp'], dir);
  let image = null;
  try {
    const init = await s.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'Workspace check', version: '1' } }, 300000);
    res(!!init.result, `1) the real OpenSCAD MCP starts with uvx openscad-mcp (${init.result ? short(JSON.stringify(init.result.serverInfo)) : short(JSON.stringify(init.error))})`);
    s.note('notifications/initialized');
    const tl = await s.call('tools/list', {});
    const tools = (tl.result && tl.result.tools) || [];
    console.log('      its tools: ' + tools.map(t => t.name).join(', '));
    const render = tools.find(t => /render|preview|png|image|screenshot/i.test(t.name) && !/perspectives|multi/i.test(t.name)) || tools.find(t => /render/i.test(t.name));
    res(!!render, `1) it has a tool that draws a picture (${render ? render.name : 'none'})`);
    if (render) {
      const props = (render.inputSchema && render.inputSchema.properties) || {};
      const args = {};
      const codeKey = Object.keys(props).find(k => /scad_content|^code$|content|source|scad/i.test(k) && !/file|path/i.test(k));
      if (codeKey) args[codeKey] = CUBE; else if (props.scad_file) args.scad_file = path.join(dir, 'cube.scad');
      if (props.format) args.format = 'base64';
      console.log(`      called with: ${JSON.stringify(args).slice(0, 200)}`);
      const r = await s.call('tools/call', { name: render.name, arguments: args }, 300000);
      const content = (r.result && r.result.content) || [];
      const img = content.find(c => c.type === 'image');
      if (img) image = { mime: img.mimeType || 'image/png', data: img.data };
      else {
        // some servers put the picture as a data address inside their text answer
        const text = content.filter(c => c.type === 'text').map(c => c.text).join('\n') + JSON.stringify(r.result && r.result.structuredContent || '');
        const m = text.match(/data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)/);
        if (m) image = { mime: m[1], data: m[2], inText: true };
      }
      res(!!image, `2) the MCP sends a picture${image ? ` (${image.mime}, ${Math.round(image.data.length * 0.75 / 1024)} KB${image.inText ? ', inside its text answer' : ', as MCP picture content'})` : `: ${short(JSON.stringify(r.result || r.error))}`}`);
    }
  } catch (e) { res(false, 'the OpenSCAD MCP: ' + short(e.message)); }
  s.stop();

  // 3) the real model gets the picture as the app would send it, and says what it sees
  if (!image) { console.log('NOT TRIED  3) a model that can see pictures gets it — there is no picture'); return done(); }
  if (!MODEL) { res(false, '3) LMS_MODEL is not set'); return done(); }
  try {
    const r = await fetch(`${LMS}/v1/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      model: MODEL, temperature: 0, max_tokens: 60,
      messages: [{ role: 'user', content: [
        { type: 'text', text: 'This picture comes from a tool. Which 3D shape do you see? Answer in a few words.' },
        { type: 'image_url', image_url: { url: `data:${image.mime};base64,${image.data}` } }] }] }) });
    const j = await r.json().catch(() => ({}));
    const said = j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
    res(r.ok && !!said, `3) the model ${MODEL} takes the picture (status ${r.status}${said ? '' : ': ' + short(JSON.stringify(j))})`);
    if (said) res(/cube|box|square|block|würfel/i.test(said), `3) and says what it sees: "${short(said)}"`);
  } catch (e) { res(false, '3) LM Studio: ' + short(e.message)); }
  done();
})();

function done() { console.log(`\n${fails ? fails + ' step(s) FAILED' : 'all steps ok'}`); process.exit(fails ? 1 : 0); }
