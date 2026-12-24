const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..', 'src');
const jsDir = path.join(root, 'js');
const source = fs.readFileSync(path.join(jsDir, '105-language.js'), 'utf8');
const start = source.indexOf('const PL =');
const end = source.indexOf('  const translatedNodes');
assert.ok(start >= 0 && end > start, 'Translation definitions must be available');
const context = vm.createContext({ language: 'pl' });
vm.runInContext(source.slice(start, end) + '; globalThis.translate = tr; globalThis.hasKey = s => Object.hasOwn(PL, s);', context);
for (const file of fs.readdirSync(jsDir).filter(f => f.endsWith('.js')).sort()) {
  const text = fs.readFileSync(path.join(jsDir, file), 'utf8');
  if (text.trimStart().startsWith('Object.assign(PL,')) vm.runInContext(text, context, { filename: file });
}

const decode = s => s.replaceAll('&amp;', '&').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
test('Polish translations cover static HTML text and user-facing attributes', () => {
  const missing = [];
  for (const file of fs.readdirSync(path.join(root, 'html')).filter(f => f.endsWith('.html')).sort()) {
    const html = fs.readFileSync(path.join(root, 'html', file), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
    const values = [
      ...[...html.matchAll(/>([^<>]+)</g)].map(m => m[1]),
      ...[...html.matchAll(/\b(?:title|aria-label|placeholder)="([^"]*)"/g)].map(m => m[1])
    ];
    for (const value of values) {
      const text = decode(value).trim();
      // Language names and the game title deliberately stay unchanged.
      if (!/[a-zA-Z]{3}/.test(text) || ['English', 'Polski', 'GALAXY BREAKERS'].includes(text)) continue;
      if (!context.hasKey(text) && context.translate(text) === text) missing.push(file + ': ' + text);
    }
  }
  assert.deepEqual(missing, [], 'Missing Polish translations');
});

test('Dynamic Polish messages translate and English remains unchanged', () => {
  for (const text of [
    'Life lost — 2 remaining', 'SECTOR 4', 'Gift catch — 12s',
    'Owned: 3', 'best combo 5x', '3 levels cleared', '5x+ Combo',
    '4x Combo', '3x Combo', 'Santa needs another try. Final score: 120'
  ]) {
    assert.notEqual(context.translate(text), text, text);
  }
  context.language = 'en';
  try {
    assert.equal(context.translate('Life lost — 2 remaining'), 'Life lost — 2 remaining');
    assert.equal(context.translate('Settings'), 'Settings');
  } finally { context.language = 'pl'; }
});
