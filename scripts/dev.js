#!/usr/bin/env node
// Dev loop: rebuilds dist/index.html whenever anything in src/ changes and serves it on
// http://localhost:8080 (override with PORT=...). Reload the browser tab after saving.
'use strict';
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.PORT) || 8080;
const build = () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, 'build.js')], { stdio: 'inherit' });
  if (r.status !== 0) console.error('build failed — serving the last good build');
};
build();
let timer = null;
fs.watch(path.join(ROOT, 'src'), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(build, 100); });
http.createServer((req, res) => {
  fs.readFile(path.join(ROOT, 'dist', 'index.html'), (err, data) => {
    if (err) { res.writeHead(500); res.end('no build yet'); return; }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}).listen(PORT, () => console.log(`http://localhost:${PORT}  (watching src/)`));
