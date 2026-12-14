// Check for docs/plans/done/ANY-LLM.md, function 5 — against the real Higgsfield MCP (https://mcp.higgsfield.ai/mcp): does it
// hand its login page to an app the way the MCP standard describes it (OAuth: discovery, registering the app, the login
// page with PKCE)? The very last step, logging in with a Higgsfield account, needs a person and is not part of this check.
// Usage: node docs/plans/checks/any-llm-signin-check.js
'use strict';
const crypto = require('crypto');
const MCP = 'https://mcp.higgsfield.ai/mcp';
let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const short = t => String(t || '').replace(/\s+/g, ' ').slice(0, 240);
const get = async (url, opt = {}) => { const r = await fetch(url, opt); const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch {} return { r, t, j }; };

(async () => {
  // 1) without a login the MCP says so, and where its login details are
  const a = await get(MCP, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'Workspace check', version: '1' } } }) });
  const www = a.r.headers.get('www-authenticate') || '';
  res(a.r.status === 401, `1) without a login Higgsfield turns the app away (status ${a.r.status}; WWW-Authenticate: ${short(www)})`);

  // 2) the login details of the MCP (protected resource metadata)
  const named = (www.match(/resource_metadata="([^"]+)"/) || [])[1];
  const tries = [named, 'https://mcp.higgsfield.ai/.well-known/oauth-protected-resource/mcp', 'https://mcp.higgsfield.ai/.well-known/oauth-protected-resource'].filter(Boolean);
  let pr = null;
  for (const u of tries) { const x = await get(u); if (x.r.ok && x.j && x.j.authorization_servers) { pr = { url: u, ...x.j }; break; } }
  res(!!pr, `2) Higgsfield names its login server${pr ? ` (${pr.url} → ${pr.authorization_servers.join(', ')})` : ' — not found at ' + tries.join(', ')}`);
  if (!pr) return done();

  // 3) the login server's details
  const as = pr.authorization_servers[0].replace(/\/$/, '');
  const u = new URL(as);
  const metaTries = [`${u.origin}/.well-known/oauth-authorization-server${u.pathname === '/' ? '' : u.pathname}`, `${u.origin}/.well-known/openid-configuration${u.pathname === '/' ? '' : u.pathname}`, `${as}/.well-known/oauth-authorization-server`];
  let md = null;
  for (const m of metaTries) { const x = await get(m); if (x.r.ok && x.j && x.j.authorization_endpoint) { md = x.j; break; } }
  res(!!md && !!md.token_endpoint, `3) the login server tells where to log in and where to get the pass${md ? ` (login: ${md.authorization_endpoint}; pass: ${md.token_endpoint})` : ''}`);
  if (!md) return done();
  const s256 = (md.code_challenge_methods_supported || []).includes('S256');
  res(s256, `3) it uses the safe way for apps on a PC (PKCE S256: ${JSON.stringify(md.code_challenge_methods_supported || [])})`);
  res(!!md.registration_endpoint, `3) an app can register itself (${md.registration_endpoint || 'no registration address'})`);
  res((md.grant_types_supported || ['refresh_token']).includes('refresh_token'), `3) a login can be renewed (grant types: ${JSON.stringify(md.grant_types_supported || 'not named')})`);
  if (!md.registration_endpoint) return done();

  // 4) register the app (free, no account) — as the app would
  const redirect = 'http://127.0.0.1:47123/callback';
  const reg = await get(md.registration_endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_name: 'Workspace', redirect_uris: [redirect], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' }) });
  const cid = reg.j && reg.j.client_id;
  res(!!cid, `4) the app is registered (status ${reg.r.status}${cid ? '' : ': ' + short(reg.t)})`);
  if (!cid) return done();

  // 5) the login page the app would open in the browser
  const verifier = crypto.randomBytes(32).toString('base64url');
  const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
  const q = new URLSearchParams({ response_type: 'code', client_id: cid, redirect_uri: redirect, code_challenge: challenge, code_challenge_method: 'S256', state: crypto.randomBytes(8).toString('hex'), resource: pr.resource || MCP });
  if (Array.isArray(pr.scopes_supported) && pr.scopes_supported.length) q.set('scope', pr.scopes_supported.join(' '));
  let url = `${md.authorization_endpoint}?${q}`; let last = null;
  for (let i = 0; i < 6; i++) {
    const r = await fetch(url, { redirect: 'manual' });
    last = { status: r.status, url };
    const loc = r.headers.get('location');
    if (loc && r.status >= 300 && r.status < 400) {
      const next = new URL(loc, url).toString();
      if (next.startsWith(redirect)) { last.back = next; break; }   // came straight back: an error for the app
      url = next; continue;
    }
    last.body = (await r.text()).slice(0, 4000); break;
  }
  const backErr = last.back && new URL(last.back).searchParams.get('error');
  const looksLikeLogin = !last.back && last.status === 200 && /<form|sign ?in|log ?in|password|email|google|continue/i.test(last.body || '');
  res(looksLikeLogin, `5) the browser would show Higgsfield's login page (status ${last.status} at ${new URL(last.url).origin}${new URL(last.url).pathname}${backErr ? `; sent back with error=${backErr}` : ''})`);
  console.log('NOT TRIED  6) logging in with a Higgsfield account and getting the pass — needs a person (the maintainer, once)');
  done();
})().catch(e => { res(false, 'the check stopped: ' + short(e.stack || e.message)); done(); });

function done() { console.log(`\n${fails ? fails + ' step(s) FAILED' : 'all tried steps ok'}; step 6 needs a person`); process.exit(fails ? 1 : 0); }
