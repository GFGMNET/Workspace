#!/usr/bin/env node
// Check of plan REPO-STRUCTURE, part 1: run in a checkout where repo-structure.patch is applied (the new structure).
// 1. Every file in Git is searched for the old paths — nothing may be left outside the history documents.
// 2. Folder names are written in the code only in the two path files (app/crates/pw-core/src/paths.rs, dev/tests/paths.js).
// 3. Every `paths:` filter of every workflow names folders that exist (otherwise the workflow never starts — risk 2).
// 4. The new folders are there, the old ones are gone.
// The builds, tests and the download package are run by the workflow "Plan checks" (plan = repo-structure).
// Usage: node docs/plans/checks/repo-structure-check.js   (from the root of the checkout)
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let fails = 0;
const res = (ok, msg) => { console.log((ok ? 'ok    ' : 'FAIL  ') + msg); if (!ok) fails++; };
const files = execSync('git ls-files', { encoding: 'utf8' }).split('\n').filter(Boolean);
const text = f => { try { const b = fs.readFileSync(f); return b.includes(0) ? null : b.toString('utf8'); } catch { return null; } };

// history documents and bundled libraries are not changed on purpose (plan part 8, step 1)
const SKIP = [/^docs\/releases\//, /^docs\/plans\/done\//, /^docs\/plans\/img\//, /^docs\/screenshots\//, /^docs\/MIGRATION-RUST\.md$/,
  /^docs\/workflow_/, /^docs\/FORGOTTEN-/, /^docs\/NOT-REQUESTED-/, /^docs\/plans\/[A-Z-]+\.md$/, /^app\/public\/vendor\//,
  /^dev\/tests\/yaml-corpus\/(cases|golden|updates)\//, /^docs\/plans\/checks\/repo-structure/];
const OLD = [
  [/(^|[^\w-])rust\/(crates|target|Cargo|deny|\*\*)/, 'rust/…'],
  [/app\/starter/, 'app/starter'],
  [/(^|[^/\w.-])tests\/(contract|ui|yaml-corpus)/, 'tests/… (not dev/tests/)'],
  [/app\/test\//, 'app/test/'],
  [/docs\/plans\/checks/, 'docs/plans/checks'],
  [/(^|[^/\w.-])tools\/(build-|vendor|vote|issue|yaml)/, 'tools/… (not dev/tools/)'],
  [/(^|[^/\w.-])signing\/workspace-signing/, 'signing/… (not dev/signing/)'],
  [/app\/server\.js|app\/lib\/|app\/mcp\.js/, 'the old Node server'],
  [/npm (test|run test)/, 'npm test'],
  [/working-directory: rust\b|workspaces: rust\b|cd rust\b|Push-Location rust\b/, 'the folder rust'],
];
const left = [];
for (const f of files) {
  if (SKIP.some(r => r.test(f))) continue;
  const t = text(f); if (t === null) continue;
  t.split('\n').forEach((line, i) => { for (const [r, what] of OLD) if (r.test(line)) left.push(`${f}:${i + 1} ${what}`); });
}
res(left.length === 0, `1. no old path left in the files of Git (${files.length} files searched)` + (left.length ? ':\n        ' + left.join('\n        ') : ''));

// 2. folder names in code only in the two path files
const inCode = [];
for (const f of files.filter(f => /\.rs$/.test(f) && !/paths\.rs$/.test(f))) {
  (text(f) || '').split('\n').forEach((line, i) => {
    if (/^\s*\/\//.test(line) || /#\[cfg\(test\)\]/.test(line)) return;
    if (/join\("(app|public|starter|default|examples|docs|help|wiki|screenshots|dev|tools|tests|signing)"\)/.test(line) && !/fn run\(|src\.join\("app"\)/.test(line)) inCode.push(`${f}:${i + 1}`);
  });
}
for (const f of files.filter(f => /^dev\/.*\.js$/.test(f) && f !== 'dev/tests/paths.js')) {
  (text(f) || '').split('\n').forEach((line, i) => {
    if (/path\.(join|resolve)\(__dirname, '\.\.'/.test(line)) inCode.push(`${f}:${i + 1}`);
  });
}
res(inCode.length === 0, '2. folder paths are written only in paths.rs and paths.js' + (inCode.length ? ':\n        ' + inCode.join('\n        ') : ''));

// 3. the paths: filters of the workflows
const bad = [];
for (const f of files.filter(f => /^\.github\/workflows\/.*\.yml$/.test(f))) {
  const m = (text(f) || '').match(/^\s*paths:\s*\[([^\]]*)\]/m); if (!m) continue;
  for (const p of m[1].split(',').map(s => s.trim().replace(/^'|'$/g, ''))) {
    const fixed = p.replace(/\/\*\*$/, '').replace(/\*.*$/, '');
    if (!fs.existsSync(fixed)) bad.push(`${f}: ${p}`);
  }
}
res(bad.length === 0, '3. every paths: filter of the workflows names something that exists' + (bad.length ? ':\n        ' + bad.join('\n        ') : ''));

// 4. folders
const want = ['app/Cargo.toml', 'app/Cargo.lock', 'app/crates/pw-core/src/paths.rs', 'app/public/index.html', 'default/features', 'default/mcp',
  'default/skills', 'examples/home-lab/project.yaml', 'dev/tests/paths.js', 'dev/tests/contract/run.js', 'dev/checks', 'dev/tools/build-wiki.js',
  'dev/signing/workspace-signing.thumbprint', 'docs/CODE-SIGNING-POLICY.md'];
const gone = ['rust', 'tests', 'tools', 'signing', 'app/starter', 'app/server.js', 'app/lib', 'app/mcp.js', 'app/test', 'package.json', 'CODE-SIGNING-POLICY.md', 'docs/plans/checks/glpi-check.js'];
const missing = want.filter(p => !fs.existsSync(p)), still = gone.filter(p => files.some(f => f === p || f.startsWith(p + '/')));
res(!missing.length && !still.length, `4. the new folders are there, the old ones are gone` + (missing.length ? ` — missing: ${missing.join(', ')}` : '') + (still.length ? ` — still there: ${still.join(', ')}` : ''));

console.log(fails ? `\n${fails} FAILED` : '\nall OK');
process.exit(fails ? 1 : 0);
