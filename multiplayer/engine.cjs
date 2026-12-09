'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = path.resolve(__dirname, '../v13-source');
const gameRoot = path.join(source, 'game');
const manifest = JSON.parse(fs.readFileSync(path.join(source, 'architecture.json'), 'utf8'));

// The legacy engine also initializes its solo screen at boot. Only trusted,
// checked-in scripts run here; HTTP commands are ordinary data.
const inertNode = () => ({
  innerHTML: '', value: '', style: {},
  classList: { add() {}, remove() {}, toggle() {} }, querySelector() { return null; }
});
const nodes = new Map();
const localStorage = new Map();
const context = vm.createContext({
  document: {
    body: inertNode(), addEventListener() {}, querySelector() { return null; }, querySelectorAll() { return []; },
    getElementById(id) { if (!nodes.has(id)) nodes.set(id, inertNode()); return nodes.get(id); }
  },
  window: {}, navigator: {},
  localStorage: {
    getItem: key => localStorage.get(key) ?? null,
    setItem: (key, value) => localStorage.set(key, String(value)), removeItem: key => localStorage.delete(key)
  },
  setTimeout() { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {},
  console
});
for (const { path: file } of manifest.load_order) {
  const script = fs.readFileSync(path.join(gameRoot, 'v13', file), 'utf8');
  vm.runInContext(script, context, { filename: file });
  if (file === 'core.js') break;
}
const adapter = fs.readFileSync(path.join(__dirname, 'match.js'), 'utf8');
module.exports = vm.runInContext(adapter, context, { filename: 'multiplayer/match.js' });
