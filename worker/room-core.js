// Logique d'un salon, indépendante de Cloudflare : utilisée par le Durable Object
// (worker/room.js) et par le serveur de test local (test/dev-server.mjs).
//
// Le salon ne simule rien : il gère les membres, désigne l'hôte (le premier arrivé,
// puis le plus ancien s'il part) et relaie les messages. Le contenu des messages
// de jeu (champ d) est opaque pour lui ; c'est le navigateur de l'hôte qui fait foi.
//
// L'adaptateur `ad` fournit :
//   sockets()        -> liste des sockets ouvertes du salon
//   att(s)           -> données de la socket ({pid, name, color, at}) ou null
//   setAtt(s, a)     -> remplace ces données
//   send(s, str)     -> envoie une chaîne (sans lever d'erreur)
//   close(s, c, r)   -> ferme la socket
//   getHost()        -> pid de l'hôte enregistré, ou null (async)
//   setHost(pid)     -> enregistre l'hôte, null pour effacer (async)
//   getLocked()      -> salon verrouillé ? (async)
//   setLocked(b)     -> verrouille / déverrouille (async)
//   getMember(pid)   -> place gardée d'un joueur {tok, at, name, color, gone?} ou null (async)
//   setMember(pid,m) -> enregistre la place, null pour l'effacer (async)
//   listMembers()    -> [[pid, m], ...] (async)
//
// Reconnexion : à l'arrivée, chaque joueur reçoit un jeton secret. Si sa connexion coupe
// (autrement qu'en quittant volontairement, code 1000), sa place est gardée GRACE ms :
// en revenant avec son pid et son jeton, il retrouve son identité (pseudo, couleur, score
// chez les autres), même si le salon est verrouillé entre-temps.

export const MAX_PLAYERS = 8;
export const MAX_MSG = 200_000; // caractères par message
export const GRACE = 5 * 60_000; // durée pendant laquelle une place reste gardée après une coupure
const DAY = 24 * 3600_000;
const RATE = 60;    // messages par seconde rendus au seau
const BURST = 400;  // taille du seau (envoi de l'image en morceaux)
const PALETTE = ['#ffcf3d', '#5fd0c8', '#ff7a59', '#b58cff', '#7ddc6a', '#ff6fae', '#6fb4ff', '#f2f2f2'];
const buckets = new Map();

export function cleanName(s) {
  return String(s ?? '').replace(/[\u0000-\u001f\u007f<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20) || 'Joueur';
}

function newPid() {
  const a = crypto.getRandomValues(new Uint8Array(8));
  return 'p' + [...a].map(b => (b % 36).toString(36)).join('');
}

function newTok() {
  const a = crypto.getRandomValues(new Uint8Array(18));
  return [...a].map(b => (b % 36).toString(36)).join('');
}
const fresh = (m, now) => m && !(m.gone && now - m.gone > GRACE) && now - m.at < DAY;

function live(ad) {
  return ad.sockets().filter(s => ad.att(s));
}
function find(ad, pid) {
  if (!pid) return null;
  return live(ad).find(s => ad.att(s).pid === pid) || null;
}
function list(ad) {
  return live(ad).map(s => { const a = ad.att(s); return { pid: a.pid, name: a.name, color: a.color }; });
}
function broadcast(ad, str, exceptPid) {
  for (const s of live(ad)) if (ad.att(s).pid !== exceptPid) ad.send(s, str);
}
function take(pid) {
  const now = Date.now();
  let b = buckets.get(pid);
  if (!b) { b = { n: BURST, t: now }; buckets.set(pid, b); }
  b.n = Math.min(BURST, b.n + (now - b.t) / 1000 * RATE);
  b.t = now;
  if (b.n < 1) return false;
  b.n -= 1;
  return true;
}

export async function info(ad) {
  return { players: live(ad).length, max: MAX_PLAYERS, locked: !!(await ad.getLocked()) };
}

// Des joueurs coupés ont-ils encore leur place gardée ?
async function waiting(ad, now) {
  for (const [, m] of await ad.listMembers()) if (fresh(m, now)) return true;
  return false;
}

// Avant d'accepter la connexion : place libre ? quelles données pour ce joueur ?
// resume = {pid, tok} quand un joueur revient après une coupure.
export async function admit(ad, resume) {
  const now = Date.now();
  const socks = live(ad);
  // ménage : places gardées trop longtemps
  for (const [pid, m] of await ad.listMembers()) if (!fresh(m, now)) await ad.setMember(pid, null);

  if (resume && typeof resume.pid === 'string' && typeof resume.tok === 'string') {
    const m = await ad.getMember(resume.pid);
    if (fresh(m, now) && m.tok === resume.tok) {
      const old = find(ad, resume.pid); // ancienne connexion pas encore fermée côté salon
      if (socks.filter(s => s !== old).length >= MAX_PLAYERS) return { ok: false, status: 403, msg: 'Salon plein' };
      return { ok: true, back: true, replace: old, att: { pid: resume.pid, name: m.name, color: m.color, at: m.at, tok: m.tok } };
    }
    // jeton inconnu ou expiré : on le traite comme une nouvelle arrivée
  }

  if (await ad.getLocked()) {
    // verrouillé tant qu'il reste quelqu'un, présent ou en train de revenir
    if (socks.length || (await waiting(ad, now))) return { ok: false, status: 423, msg: 'Salon verrouillé' };
    await ad.setLocked(false);
  }
  if (socks.length >= MAX_PLAYERS) return { ok: false, status: 403, msg: 'Salon plein' };
  const used = new Set(socks.map(s => ad.att(s).color));
  const color = PALETTE.find(c => !used.has(c)) || PALETTE[0];
  return { ok: true, back: false, att: { pid: newPid(), name: 'Joueur', color, at: now, tok: newTok() } };
}

// Juste après l'acceptation (a = résultat d'admit).
export async function joined(ad, sock, a = {}) {
  if (a.replace && a.replace !== sock) {
    // le joueur revient alors que son ancienne connexion traînait encore : on la retire sans annoncer de départ
    ad.setAtt(a.replace, null);
    ad.close(a.replace, 4001, 'remplacée par une nouvelle connexion');
  }
  const me = ad.att(sock);
  await ad.setMember(me.pid, { tok: me.tok, at: me.at, name: me.name, color: me.color });
  let host = await ad.getHost();
  if (!host || !find(ad, host) || host === me.pid) {
    // pas d'hôte présent : le plus ancien joueur le devient (souvent celui qui arrive)
    const oldest = live(ad).sort((a, b) => ad.att(a).at - ad.att(b).at)[0];
    host = ad.att(oldest).pid;
    await ad.setHost(host);
  }
  ad.send(sock, JSON.stringify({ t: 'welcome', you: me.pid, tok: me.tok, back: !!a.back, host, players: list(ad), locked: !!(await ad.getLocked()) }));
  broadcast(ad, JSON.stringify({ t: 'join', pid: me.pid, name: me.name, color: me.color, back: !!a.back }), me.pid);
}

export async function onMessage(ad, sock, raw) {
  // signal de maintien (sur Cloudflare, le runtime y répond seul sans réveiller le salon)
  if (raw === 'ping') return ad.send(sock, 'pong');
  if (typeof raw !== 'string') return ad.close(sock, 1003, 'texte uniquement');
  if (raw.length > MAX_MSG) return ad.close(sock, 1009, 'message trop gros');
  const me = ad.att(sock);
  if (!me) return;
  if (!take(me.pid)) return ad.close(sock, 4008, 'trop de messages');
  let m;
  try { m = JSON.parse(raw); } catch { return; }
  if (!m || typeof m !== 'object' || Array.isArray(m)) return;

  // verrou : seul l'hôte verrouille ou déverrouille le salon
  if (typeof m.lock === 'boolean' && m.d === undefined) {
    if ((await ad.getHost()) !== me.pid) return;
    await ad.setLocked(m.lock);
    broadcast(ad, JSON.stringify({ t: 'lock', locked: m.lock }));
    return;
  }

  // expulsion : seul l'hôte peut expulser, et pas lui-même
  if (typeof m.kick === 'string' && m.d === undefined) {
    if ((await ad.getHost()) !== me.pid || m.kick === me.pid) return;
    const target = find(ad, m.kick);
    if (!target) return;
    ad.send(target, JSON.stringify({ t: 'kicked' }));
    await ad.setMember(m.kick, null); // pas de retour possible par reconnexion
    await remove(ad, target, true);
    ad.setAtt(target, null); // la socket ne compte plus dans le salon, même avant sa fermeture
    ad.close(target, 4003, 'expulsé par l\'hôte');
    return;
  }

  // changement de pseudo (non relayé tel quel)
  if (typeof m.name === 'string' && m.d === undefined) {
    const name = cleanName(m.name);
    if (name !== me.name) {
      ad.setAtt(sock, { ...me, name });
      await ad.setMember(me.pid, { tok: me.tok, at: me.at, name, color: me.color });
      broadcast(ad, JSON.stringify({ t: 'name', pid: me.pid, name }));
    }
    return;
  }
  if (m.d === undefined) return;

  const out = JSON.stringify({ t: 'msg', from: me.pid, d: m.d });
  if (m.to === 'all') {
    broadcast(ad, out, me.pid);
  } else if (m.to === 'host') {
    const h = find(ad, await ad.getHost());
    if (h && h !== sock) ad.send(h, out);
  } else if (typeof m.to === 'string') {
    const s = find(ad, m.to);
    if (s && s !== sock) ad.send(s, out);
  }
}

// code 1000 : le joueur a quitté volontairement ; sinon (coupure, onglet fermé…) sa place est gardée.
export async function onClose(ad, sock, code) {
  const me = ad.att(sock);
  if (!me) return;
  if (code === 1000) await ad.setMember(me.pid, null);
  else await ad.setMember(me.pid, { tok: me.tok, at: me.at, name: me.name, color: me.color, gone: Date.now() });
  await remove(ad, sock, false);
}

// Retire un joueur (départ ou expulsion) : prévient les autres et transmet l'hôte si besoin.
async function remove(ad, sock, kicked) {
  const me = ad.att(sock);
  if (!me) return;
  buckets.delete(me.pid);
  const rest = live(ad).filter(s => s !== sock && ad.att(s).pid !== me.pid);
  const leave = JSON.stringify(kicked ? { t: 'leave', pid: me.pid, kicked: true } : { t: 'leave', pid: me.pid });
  for (const s of rest) ad.send(s, leave);
  const host = await ad.getHost();
  if (host === me.pid || !rest.some(s => ad.att(s).pid === host)) {
    // migration : le plus ancien joueur restant reprend la partie
    const next = rest.sort((a, b) => ad.att(a).at - ad.att(b).at)[0];
    if (next) {
      const pid = ad.att(next).pid;
      await ad.setHost(pid);
      for (const s of rest) ad.send(s, JSON.stringify({ t: 'host', pid }));
    } else {
      await ad.setHost(null);
      // le verrou tombe quand tout le monde est parti, sauf si des joueurs coupés peuvent encore revenir
      if (!(await waiting(ad, Date.now()))) await ad.setLocked(false);
    }
  }
}
