'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pipeline } = require('node:stream');
const { createHash, randomInt } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const engine = require('./engine.cjs');
const port = Number(process.env.PORT || 8787);
const bind = process.env.HOST || '127.0.0.1';
const webOrigin = process.env.DUEL_WEB_ORIGIN || '';
const root = fs.realpathSync(process.env.DUEL_GAME_DIR || path.resolve(__dirname, '../v13-source/game'));
const dbPath = process.env.DUEL_DB || path.join(os.homedir(), '.astralys-duel', 'rooms.sqlite');
if (dbPath !== ':memory:') fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const database = new DatabaseSync(dbPath);
database.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000; CREATE TABLE IF NOT EXISTS rooms(' +
  'code TEXT PRIMARY KEY, host TEXT NOT NULL UNIQUE, guest TEXT, revision INTEGER NOT NULL, updated INTEGER NOT NULL, ' +
  'data TEXT NOT NULL, last_p TEXT, last_e TEXT)');
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const codePattern = /^[A-HJ-NP-Z2-9]{7}$/;
const ttl = 48 * 60 * 60 * 1000;
const limits = new Map();
const fail = (status, message) => Object.assign(new Error(message), { status });
const db = sql => database.prepare(sql);
const clean = () => db('DELETE FROM rooms WHERE updated < ?').run(Date.now() - ttl);
clean();
const cleanup = setInterval(() => {
  clean();
  for (const [key, until] of limits) if (Date.now() >= until.end) limits.delete(key);
}, 60000);
cleanup.unref();

function frequency(key, maximum) {
  const now = Date.now(), period = limits.get(key);
  if (!period || period.end < now) limits.set(key, { n: 1, end: now + 60000 });
  else if (++period.n > maximum) throw fail(429, 'Patiente un instant avant de réessayer.');
}
function send(res, status, result) {
  res.statusCode = status;
  res.setHeader('Cache-Control', 'no-store');
  if (result === undefined) return res.end();
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(result));
}
async function readJson(req) {
  if (!(req.headers['content-type'] || '').startsWith('application/json')) throw fail(415, 'Format de requête inconnu.');
  let size = 0, chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 12288) throw fail(413, 'Requête trop volumineuse.');
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {}
  throw fail(400, 'Requête illisible.');
}
function identity(req) {
  const match = /^Bearer ([a-f0-9]{64})$/.exec(req.headers.authorization || '');
  if (!match) throw fail(401, 'Identité de joueur manquante.');
  return createHash('sha256').update(match[1]).digest('hex');
}
function newCode() {
  let code = '';
  for (let n = 0; n < 7; n++) code += alphabet[randomInt(alphabet.length)];
  return code;
}
function currentRoom(code) {
  const row = db('SELECT * FROM rooms WHERE code=? AND updated >= ?').get(code, Date.now() - ttl);
  if (!row) throw fail(404, 'Code inconnu ou duel expiré.');
  return row;
}
function seatOf(row, key) {
  if (key === row.host) return 'p';
  if (key === row.guest) return 'e';
  throw fail(403, 'Ce navigateur ne détient pas de place dans ce duel.');
}
function project(row, seat) {
  const state = JSON.parse(row.data);
  return { code: row.code, seat, revision: row.revision, phase: state.phase,
    ...(state.game ? { board: engine.view(state.game, seat) } : {}) };
}
function save(row, state, guest, lastP, lastE) {
  const change = db('UPDATE rooms SET data=?, guest=?, last_p=?, last_e=?, revision=revision+1, updated=? WHERE code=? AND revision=?')
    .run(JSON.stringify(state), guest, lastP, lastE, Date.now(), row.code, row.revision);
  if (change.changes !== 1) throw fail(409, 'Le duel a évolué. Le plateau va être actualisé.');
  return currentRoom(row.code);
}
function createRoom(key, deck) {
  const existing = db('SELECT * FROM rooms WHERE host=? AND updated >= ?').get(key, Date.now() - ttl);
  if (existing) return existing;
  const state = { phase: 'waiting', deck: engine.deckFor(deck) };
  clean();
  if (db('SELECT COUNT(*) AS n FROM rooms').get().n >= 500) throw fail(503, 'Les salles sont occupées. Réessaie plus tard.');
  for (let n = 0; n < 6; n++) {
    const code = newCode();
    const result = db('INSERT OR IGNORE INTO rooms(code, host, revision, updated, data) VALUES (?,?,1,?,?)')
      .run(code, key, Date.now(), JSON.stringify(state));
    if (result.changes === 1) return currentRoom(code);
    const same = db('SELECT * FROM rooms WHERE host=?').get(key);
    if (same) return same;
  }
  throw fail(503, 'Création momentanément indisponible.');
}
async function api(req, res, url) {
  const origin = req.headers.origin;
  const localHost = req.headers.host;
  if (origin && origin !== webOrigin && origin !== 'https://' + localHost && origin !== 'http://' + localHost)
    throw fail(403, 'Origine non autorisée.');
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  }
  if (req.method === 'OPTIONS') return send(res, 204);
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length > 4 || parts[0] !== 'api' || parts[1] !== 'duels') throw fail(404, 'Service inconnu.');
  const key = identity(req), code = parts[2], op = parts[3];
  const body = req.method === 'POST' ? await readJson(req) : null;
  if (!code && body) {
    frequency('create/' + req.socket.remoteAddress, 30);
    return send(res, 200, project(createRoom(key, body.deck), 'p'));
  }
  if (!codePattern.test(code || '')) throw fail(400, 'Le code comporte sept caractères.');
  if (op === 'join') frequency('join/' + req.socket.remoteAddress, 90);
  let row = currentRoom(code);
  if (op === 'join' && body) {
    if (row.guest === key || row.host === key) return send(res, 200, project(row, seatOf(row,key)));
    const waiting = JSON.parse(row.data);
    if (row.guest || waiting.phase !== 'waiting') throw fail(409, 'Les deux places sont prises ou la salle est fermée.');
    const game = engine.create(waiting.deck, body.deck, randomInt(2) ? 'p' : 'e');
    row = save(row, {phase:'playing',game}, key, null, null);
    return send(res, 200, project(row, 'e'));
  }
  const seat = seatOf(row, key);
  if (req.method === 'GET' && !op) {
    if (String(row.revision) === url.searchParams.get('after')) return send(res, 204);
    return send(res, 200, project(row, seat));
  }
  if (!body || !['actions','preview'].includes(op)) throw fail(404, 'Action inconnue.');
  frequency('move/' + key, 180);
  const a = body.action, last = seat === 'p' ? row.last_p : row.last_e;
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw fail(400, 'Commande invalide.');
  if (op === 'actions') {
    if (typeof body.id !== 'string' || !/^[a-f0-9]{32}$/.test(body.id)) throw fail(400, 'Identifiant de coup invalide.');
    if (body.id === last) return send(res, 200, project(row, seat));
  }
  if (body.revision !== row.revision) throw fail(409, 'Le plateau a changé. Il va être actualisé.');
  const state = JSON.parse(row.data);
  if (op === 'preview') {
    if (state.phase !== 'playing') throw fail(409, 'La partie n’est pas en cours.');
    return send(res, 200, engine.preview(state.game, seat, a));
  }
  if (state.phase === 'waiting' && a.kind === 'forfeit') {
    state.phase = 'closed'; delete state.deck;
  } else {
    if (state.phase !== 'playing') throw fail(409, 'La partie n’est pas en cours.');
    engine.apply(state.game, seat, a);
    if (state.game.over) state.phase = 'ended';
  }
  row = save(row, state, row.guest, seat === 'p' ? body.id : row.last_p, seat === 'e' ? body.id : row.last_e);
  return send(res, 200, project(row, seat));
}

const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.json':'application/json','.webmanifest':'application/manifest+json',
  '.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4'};
async function staticFile(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405,'Méthode inconnue.');
  let rel = decodeURIComponent(url.pathname).replace(/^\/astralys-beta(?=\/)/,'');
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(root, '.' + rel);
  if (!file.startsWith(root + path.sep)) throw fail(404, 'Fichier introuvable.');
  const stat = await fs.promises.stat(file).catch(() => null);
  if (!stat?.isFile()) throw fail(404, 'Fichier introuvable.');
  res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  res.setHeader('Content-Length', stat.size);
  res.setHeader('Cache-Control', 'no-cache');
  if (req.method === 'HEAD') return res.end();
  pipeline(fs.createReadStream(file), res, () => {});
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (url.pathname === '/api/duels' || url.pathname.startsWith('/api/duels/')) await api(req,res,url);
    else await staticFile(req,res,url);
  } catch (e) {
    const status = e.status || (e.name === 'RangeError' ? 422 : 500);
    if (status === 500) console.error(e);
    if (!res.headersSent) send(res,status,{error:status === 500 ? 'Service temporairement indisponible.' : e.message});
  }
});
server.listen(port, bind, () => {
  const activePort = server.address().port;
  console.log('Astralys · Duel amical · http://' + bind + ':' + activePort);
  if (bind === '0.0.0.0') {
    for (const address of Object.values(os.networkInterfaces()).flat()) {
      if (address && !address.internal && address.family === 'IPv4')
        console.log('Téléphones sur le même Wi-Fi : http://' + address.address + ':' + activePort + '/duel/');
    }
  }
});
