// Point d'entrée du Worker. Le jeu (index.html) est servi en fichier statique ;
// le Worker ne reçoit que /api/* et /ws/* (voir run_worker_first dans wrangler.jsonc).
export { Room } from './room.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans I ni O
const CODE = /^[A-HJ-NP-Z]{3}-[A-HJ-NP-Z]{3}$/;

function newCode() {
  const r = crypto.getRandomValues(new Uint32Array(6));
  const s = [...r].map(n => LETTERS[n % LETTERS.length]).join('');
  return `${s.slice(0, 3)}-${s.slice(3)}`;
}

function roomFor(env, raw) {
  const code = decodeURIComponent(raw).toUpperCase();
  return CODE.test(code) ? env.ROOM.getByName(code) : null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === '/api/health') return Response.json({ ok: true });

    if (path === '/api/rooms' && request.method === 'POST') {
      return Response.json({ code: newCode() }, { status: 201 });
    }

    let m = path.match(/^\/api\/rooms\/([^/]+)$/);
    if (m) {
      const room = roomFor(env, m[1]);
      return room ? room.fetch(request) : Response.json({ error: 'code invalide' }, { status: 400 });
    }

    m = path.match(/^\/ws\/([^/]+)$/);
    if (m) {
      // seules les pages servies par ce même site peuvent ouvrir un salon
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return new Response('Origine refusée', { status: 403 });
      const room = roomFor(env, m[1]);
      return room ? room.fetch(request) : new Response('Code invalide', { status: 400 });
    }

    if (path.startsWith('/api/') || path.startsWith('/ws/')) return new Response('Introuvable', { status: 404 });
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Introuvable', { status: 404 });
  },
};
