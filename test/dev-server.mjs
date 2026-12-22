// Serveur local sans Cloudflare, pour tester le multijoueur : sert index.html et
// reproduit /api/* et /ws/* avec la même logique de salon que le Durable Object.
// Usage : npm i && node test/dev-server.mjs [port]   puis http://localhost:8787
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { WebSocketServer } from 'ws';
import * as core from '../worker/room-core.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CODE = /^[A-HJ-NP-Z]{3}-[A-HJ-NP-Z]{3}$/;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const rooms = new Map(); // code -> { socks:Set, host }
const atts = new WeakMap();

function room(code) {
  let r = rooms.get(code);
  if (!r) {
    r = { socks: new Set(), host: null, locked: false, members: new Map() };
    r.ad = {
      sockets: () => [...r.socks],
      att: s => atts.get(s) || null,
      setAtt: (s, a) => atts.set(s, a),
      send: (s, str) => { try { if (s.readyState === 1) s.send(str); } catch {} },
      close: (s, c, why) => { try { s.close(c, why); } catch {} },
      getHost: async () => r.host,
      setHost: async pid => { r.host = pid || null; },
      getLocked: async () => r.locked,
      setLocked: async b => { r.locked = !!b; },
      getMember: async pid => r.members.get(pid) ?? null,
      setMember: async (pid, m) => { if (m) r.members.set(pid, m); else r.members.delete(pid); },
      listMembers: async () => [...r.members],
    };
    rooms.set(code, r);
  }
  return r;
}

export function start(port = 8787) {
  const http = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const json = (o, s = 200) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (url.pathname === '/api/health') return json({ ok: true });
    if (url.pathname === '/api/rooms' && req.method === 'POST') {
      const s = [...crypto.getRandomValues(new Uint32Array(6))].map(n => LETTERS[n % 24]).join('');
      return json({ code: `${s.slice(0, 3)}-${s.slice(3)}` }, 201);
    }
    const m = url.pathname.match(/^\/api\/rooms\/([^/]+)$/);
    if (m) {
      const c = decodeURIComponent(m[1]).toUpperCase();
      if (!CODE.test(c)) return json({ error: 'code invalide' }, 400);
      return json(await core.info(room(c).ad));
    }
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      return res.end(await readFile(join(root, 'index.html')));
    }
    res.writeHead(404); res.end('Introuvable');
  });

  const wss = new WebSocketServer({ noServer: true });
  http.on('upgrade', async (req, sock, head) => {
    const u = new URL(req.url, 'http://x');
    const m = u.pathname.match(/^\/ws\/([^/]+)$/);
    const c = m && decodeURIComponent(m[1]).toUpperCase();
    if (!c || !CODE.test(c)) { sock.destroy(); return; }
    const r = room(c);
    const resume = { pid: u.searchParams.get('pid'), tok: u.searchParams.get('tok') };
    const a = await core.admit(r.ad, resume.pid && resume.tok ? resume : null);
    if (!a.ok) { sock.write(`HTTP/1.1 ${a.status} ${a.status === 423 ? 'Locked' : 'Forbidden'}\r\n\r\n`); sock.destroy(); return; }
    wss.handleUpgrade(req, sock, head, async ws => {
      atts.set(ws, a.att);
      r.socks.add(ws);
      ws.on('message', (data, isBinary) => core.onMessage(r.ad, ws, isBinary ? data : data.toString()));
      ws.on('close', async code => { await core.onClose(r.ad, ws, code); r.socks.delete(ws); if (!r.socks.size && !r.members.size) rooms.delete(c); });
      await core.joined(r.ad, ws, a);
    });
  });
  return new Promise(res => http.listen(port, () => res(http)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = +process.argv[2] || 8787;
  await start(port);
  console.log(`Puzzle en local : http://localhost:${port}`);
}
