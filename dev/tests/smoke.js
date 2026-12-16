#!/usr/bin/env node
// Smoke test: the screens' JavaScript has no syntax errors. Usage: node dev/tests/smoke.js
'use strict';
const fs = require('fs'), vm = require('vm');
const P = require('./paths');

const files = fs.readdirSync(P.at(P.SCREENS)).filter(f => f.endsWith('.js')).sort();
for (const f of files) new vm.Script(fs.readFileSync(P.at(P.SCREENS, f), 'utf8'), { filename: f });
console.log(`  ✓ screens have no syntax errors (${files.join(', ')})`);
