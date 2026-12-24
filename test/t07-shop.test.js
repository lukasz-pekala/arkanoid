const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('src/js/465-shop-feedback.js', 'utf8');
function run({maxed = false, disabled = false, balance = 10, holiday = false, locale = 'en'} = {}) {
  const button = { textContent: 'Buy — 30', disabled, setAttribute(k,v) { this[k] = v; } };
  const notes = [];
  const card = { querySelector: () => ({textContent:'Upgrade'}), querySelectorAll: () => [button],
    classList: {contains: () => maxed}, appendChild: n => notes.push(n) };
  const enhance = vm.runInNewContext(source + '\n enhanceShopCards', {
    document: {createElement: () => ({})}, tr: s => s, holidayActive: holiday
  });
  enhance({querySelectorAll: () => [card]}, balance, locale);
  return {button, notes};
}
test('disabled purchase explains missing cores', () => {
  const {button, notes} = run({disabled:true});
  assert.equal(notes[0].textContent, 'Need 20 more cores');
  assert.equal(button['aria-label'], 'Upgrade: Buy — 30 cores');
});
test('holiday prices use Polish currency forms', () => {
  assert.equal(run({holiday: true, locale: 'pl'}).button.textContent, 'Buy — 30 pierników');
});
test('maxed and affordable cards have appropriate feedback', () => {
  assert.equal(run({maxed:true}).notes[0].textContent, 'Fully upgraded');
  assert.equal(run().notes.length, 0);
});
