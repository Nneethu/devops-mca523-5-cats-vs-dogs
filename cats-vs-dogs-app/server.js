// Cats vs Dogs - simple Node.js web application (no external dependencies)
// Serves the UI, a /health endpoint (for probes) and /metrics (for Prometheus).
const http = require('http');

const PORT = process.env.PORT || 3000;
const APP_VERSION = process.env.APP_VERSION || 'v1.0.0';
const APP_NAME = process.env.APP_NAME || 'Cats vs Dogs';
const APP_ENV = process.env.APP_ENV || 'production';
const MESSAGE = process.env.MESSAGE || 'Vote for your favourite pet!';
const LOG_LEVEL = process.env.LOG_LEVEL || 'info';
const DB_USERNAME = process.env.DB_USERNAME || '(not set)';

let catsVotes = 0;
let dogsVotes = 0;
let httpRequestsTotal = 0;
const startedAt = Date.now();

function metricsText() {
  const mem = process.memoryUsage();
  const uptimeSec = (Date.now() - startedAt) / 1000;
  return [
    '# HELP app_up Whether the application is up',
    '# TYPE app_up gauge',
    'app_up 1',
    '# HELP http_requests_total Total HTTP requests served',
    '# TYPE http_requests_total counter',
    `http_requests_total ${httpRequestsTotal}`,
    '# HELP process_cpu_seconds_total Total user and system CPU time',
    '# TYPE process_cpu_seconds_total counter',
    `process_cpu_seconds_total ${process.cpuUsage().user / 1e6 + process.cpuUsage().system / 1e6}`,
    '# HELP process_memory_bytes Resident process memory in bytes',
    '# TYPE process_memory_bytes gauge',
    `process_memory_bytes ${mem.rss}`,
    '# HELP node_heap_bytes Node.js heap used in bytes',
    '# TYPE node_heap_bytes gauge',
    `node_heap_bytes ${mem.heapUsed}`,
    '# HELP app_uptime_seconds Application uptime in seconds',
    '# TYPE app_uptime_seconds gauge',
    `app_uptime_seconds ${uptimeSec}`,
    '# HELP cats_votes_total Votes cast for cats',
    '# TYPE cats_votes_total counter',
    `cats_votes_total ${catsVotes}`,
    '# HELP dogs_votes_total Votes cast for dogs',
    '# TYPE dogs_votes_total counter',
    `dogs_votes_total ${dogsVotes}`,
    '# HELP app_info Application information',
    '# TYPE app_info gauge',
    `app_info{version="${APP_VERSION}",app="${APP_NAME}",env="${APP_ENV}"} 1`,
    ''
  ].join('\n');
}

function page() {
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${APP_NAME} - Application</title>
<style>
 body{font-family:Arial,Helvetica,sans-serif;background:#f4f6fb;margin:0;color:#222}
 header{background:#31456e;color:#fff;padding:22px 32px}
 header h1{margin:0;font-size:28px} header p{margin:6px 0 0;opacity:.9}
 main{max-width:900px;margin:28px auto;padding:0 20px}
 .card{background:#fff;border-radius:12px;box-shadow:0 2px 10px rgba(0,0,0,.08);padding:24px;margin-bottom:20px}
 .row{display:flex;gap:20px;flex-wrap:wrap}.pet{flex:1;min-width:240px;text-align:center}
 .emoji{font-size:72px} button{font-size:18px;padding:12px 26px;border:0;border-radius:8px;cursor:pointer;color:#fff}
 .cat{background:#e67e22}.dog{background:#2980b9}
 .meta{font-size:14px;background:#eef2f8;border-radius:8px;padding:12px 16px;line-height:1.7}
 code{background:#e8ecf3;padding:1px 6px;border-radius:4px}
</style></head><body>
<header><h1>🐱 ${APP_NAME} 🐶</h1><p>${MESSAGE}</p></header>
<main>
 <div class="card row">
  <div class="pet"><div class="emoji">🐱</div><h2>Cats</h2><p id="cats">Votes: <b>${catsVotes}</b></p><button class="cat" onclick="vote('cats')">Vote Cat</button></div>
  <div class="pet"><div class="emoji">🐶</div><h2>Dogs</h2><p id="dogs">Votes: <b>${dogsVotes}</b></p><button class="dog" onclick="vote('dogs')">Vote Dog</button></div>
 </div>
 <div class="card meta">
   <b>Application status:</b> Running<br>
   <b>Version:</b> <code id="ver">${APP_VERSION}</code> &nbsp; <b>Environment:</b> ${APP_ENV} &nbsp; <b>Log level:</b> ${LOG_LEVEL}<br>
   <b>Database user (from Secret):</b> ${DB_USERNAME}<br>
   <b>Health:</b> <code>/health</code> &nbsp; <b>Metrics:</b> <code>/metrics</code> (scraped by Prometheus)
 </div>
</main>
<script>
async function vote(pet){
  const r = await fetch('/vote?pet=' + pet);
  const d = await r.json();
  document.getElementById('cats').innerHTML = 'Votes: <b>' + d.cats + '</b>';
  document.getElementById('dogs').innerHTML = 'Votes: <b>' + d.dogs + '</b>';
}
</script></body></html>`;
}

const server = http.createServer((req, res) => {
  httpRequestsTotal++;
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', app: APP_NAME, version: APP_VERSION, uptimeSeconds: Math.round((Date.now() - startedAt) / 1000) }));
  } else if (url.pathname === '/metrics') {
    res.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4' });
    res.end(metricsText());
  } else if (url.pathname === '/vote') {
    const pet = url.searchParams.get('pet');
    if (pet === 'cats') catsVotes++;
    if (pet === 'dogs') dogsVotes++;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ cats: catsVotes, dogs: dogsVotes }));
  } else if (url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(page());
  } else {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not found' }));
  }
});

server.listen(PORT, () => {
  console.log(`[${LOG_LEVEL}] ${APP_NAME} ${APP_VERSION} listening on port ${PORT}`);
});
