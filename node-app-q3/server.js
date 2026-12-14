// Q3 - Simple Node.js application: "Simple Notes"
// Express-free core logic + Mongoose is used only when MongoDB is reachable.
// The app still serves its page if MongoDB is briefly unavailable (graceful fallback).
const http = require('http');

const PORT = process.env.PORT || 3000;
const APP_VERSION = process.env.APP_VERSION || 'v1.0.0';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://mongo:27017/devopsdb';

let notes = [
  { title: 'Welcome', body: 'This note is served by the Node.js app (Q3) and was updated via a feature branch + Pull Request. Data is persisted in MongoDB when connected.' }
];
let mongoStatus = 'connecting...';

// Optional MongoDB persistence (driver is a real dependency for Q3)
try {
  const { MongoClient } = require('mongodb');
  (async () => {
    try {
      const client = new MongoClient(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
      await client.connect();
      const db = client.db('devopsdb');
      const col = db.collection('notes');
      const fromDb = await col.find().toArray();
      if (fromDb.length) notes = fromDb.map(n => ({ title: n.title, body: n.body }));
      mongoStatus = 'connected';
      // expose insert helper on global for POST handler
      global.__notesCol = col;
    } catch (e) {
      mongoStatus = 'unavailable (' + e.message.split('\n')[0] + ') - serving in-memory copy';
    }
  })();
} catch (e) {
  mongoStatus = 'driver not installed - serving in-memory copy';
}

function page() {
  const items = notes.map(n =>
    `<div class="card"><h3>${escapeHtml(n.title)}</h3><p>${escapeHtml(n.body)}</p></div>`).join('');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<title>Simple Notes - Node.js + MongoDB (Q3)</title>
<style>body{font-family:Arial,sans-serif;background:#f4f6fb;margin:0;color:#222}
header{background:#1e7a46;color:#fff;padding:22px 32px}header h1{margin:0}main{max-width:860px;margin:24px auto;padding:0 20px}
.card{background:#fff;border-radius:10px;box-shadow:0 2px 8px rgba(0,0,0,.08);padding:16px 20px;margin-bottom:14px}
.meta{background:#eef7f1;border-radius:8px;padding:12px 16px;font-size:14px;line-height:1.7}code{background:#e2eee6;padding:1px 6px;border-radius:4px}
input,textarea{width:100%;padding:10px;margin:6px 0;border:1px solid #ccc;border-radius:6px;box-sizing:border-box}
button{background:#1e7a46;color:#fff;border:0;padding:11px 22px;border-radius:7px;font-size:16px;cursor:pointer}</style></head><body>
<header><h1>📝 Simple Notes</h1><p>Node.js + MongoDB application &mdash; DevOps Q3 (GitHub Actions + Docker Compose)</p></header>
<main>
<div class="meta"><b>Status:</b> Running &nbsp; <b>Version:</b> <code>${APP_VERSION}</code><br><b>MongoDB:</b> ${escapeHtml(mongoStatus)} &nbsp; <b>URI:</b> <code>${escapeHtml(MONGODB_URI.replace(/\/\/[^@]*@/, '//***@'))}</code></div>
<h2>Notes</h2>${items}
<h2>Add a note</h2>
<form method="POST" action="/notes"><input name="title" placeholder="Title" required><textarea name="body" placeholder="Note text" required></textarea><button type="submit">Add Note</button></form>
</main></body></html>`;
}
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', app: 'simple-notes', version: APP_VERSION, mongo: mongoStatus }));
  } else if (url.pathname === '/notes' && req.method === 'POST') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', async () => {
      const p = new URLSearchParams(body);
      const note = { title: p.get('title') || 'Untitled', body: p.get('body') || '' };
      notes.push(note);
      try { if (global.__notesCol) await global.__notesCol.insertOne(note); } catch (e) {}
      res.writeHead(302, { Location: '/' }); res.end();
    });
  } else if (url.pathname === '/api/notes') {
    res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(notes));
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(page());
  }
});
server.listen(PORT, () => console.log(`Simple Notes ${APP_VERSION} listening on port ${PORT}, MongoDB: ${mongoStatus}`));
module.exports = { escapeHtml };
