// Every repository path that the tests, checks and tools use, in one place (plan REPO-STRUCTURE). Paths are written
// with "/" and are relative to the root of the repository; at(...) turns one into a full path. The program's own paths
// are in app/crates/pw-core/src/paths.rs.
'use strict';
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const P = {
  SCREENS: 'app/public',
  DEFAULT: 'default',
  DEFAULT_FEATURES: 'default/features',
  DEFAULT_MCP: 'default/mcp',
  DEFAULT_SKILLS: 'default/skills',
  EXAMPLES: 'examples',
  PLANS_DONE: 'docs/plans/done',
  CHECKS: 'dev/checks',
};
const at = (...rel) => path.join(ROOT, ...rel.flatMap(r => r.split('/')));

module.exports = { ROOT, at, ...P };
