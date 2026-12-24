const test = require('node:test');
const { execFileSync } = require('node:child_process');

test('keyboard, touch ownership, pause and restart routing', () => {
  execFileSync(process.execPath, ['test/control-probe.cjs'], { stdio: 'pipe' });
});
