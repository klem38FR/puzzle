// Tests de la logique de salon (node --test test/)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../worker/room-core.js';

function fakeRoom() {
  const socks = [], atts = new Map();
  let host = null, locked = false;
  const ad = {
    sockets: () => socks.filter(s => s.open),
    att: s => atts.get(s) || null,
    setAtt: (s, a) => atts.set(s, a),
    send: (s, str) => s.inbox.push(JSON.parse(str)),
    close: (s, code) => { s.open = false; s.code = code; },
    getHost: async () => host,
    setHost: async p => { host = p; },
    getLocked: async () => locked,
    setLocked: async b => { locked = !!b; },
  };
  const join = async () => {
    const a = await core.admit(ad);
    if (!a.ok) return null;
    const s = { open: true, inbox: [] };
    socks.push(s); atts.set(s, a.att);
    await core.joined(ad, s);
    return s;
  };
  const leave = async s => { await core.onClose(ad, s); s.open = false; };
  return { ad, join, leave, pid: s => atts.get(s).pid, host: () => host };
}
const last = s => s.inbox[s.inbox.length - 1];

test('le premier arrivé est l\'hôte, les autres le savent', async () => {
  const r = fakeRoom();
  const a = await r.join(), b = await r.join();
  assert.equal(r.host(), r.pid(a));
  assert.equal(b.inbox[0].t, 'welcome');
  assert.equal(b.inbox[0].host, r.pid(a));
  assert.equal(last(a).t, 'join');
});

test('relais : all, host, joueur précis', async () => {
  const r = fakeRoom();
  const a = await r.join(), b = await r.join(), c = await r.join();
  await core.onMessage(r.ad, b, JSON.stringify({ to: 'all', d: { k: 'p' } }));
  assert.deepEqual(last(a), { t: 'msg', from: r.pid(b), d: { k: 'p' } });
  assert.equal(last(c).d.k, 'p');
  assert.notEqual(last(b).t, 'msg');
  await core.onMessage(r.ad, c, JSON.stringify({ to: 'host', d: { k: 'g' } }));
  assert.equal(last(a).d.k, 'g');
  await core.onMessage(r.ad, a, JSON.stringify({ to: r.pid(c), d: { k: 'no' } }));
  assert.equal(last(c).d.k, 'no');
});

test('pseudo nettoyé et diffusé', async () => {
  const r = fakeRoom();
  const a = await r.join(), b = await r.join();
  await core.onMessage(r.ad, b, JSON.stringify({ name: '  <b>Zoé</b>\n  ' }));
  assert.deepEqual(last(a), { t: 'name', pid: r.pid(b), name: 'bZoé/b' });
});

test('migration : si l\'hôte part, le plus ancien reprend', async () => {
  const r = fakeRoom();
  const a = await r.join(); await new Promise(t => setTimeout(t, 2));
  const b = await r.join(); await new Promise(t => setTimeout(t, 2));
  const c = await r.join();
  await r.leave(a);
  assert.equal(r.host(), r.pid(b));
  assert.deepEqual(last(c), { t: 'host', pid: r.pid(b) });
  await r.leave(b); await r.leave(c);
  assert.equal(r.host(), null);
});

test('limites : 8 joueurs, taille et débit des messages', async () => {
  const r = fakeRoom();
  const s = [];
  for (let i = 0; i < 8; i++) s.push(await r.join());
  assert.equal(await r.join(), null);
  await core.onMessage(r.ad, s[1], 'x'.repeat(core.MAX_MSG + 1));
  assert.equal(s[1].code, 1009);
  for (let i = 0; i < 1000 && s[2].open; i++) await core.onMessage(r.ad, s[2], JSON.stringify({ to: 'all', d: 1 }));
  assert.equal(s[2].code, 4008);
  await core.onMessage(r.ad, s[3], new ArrayBuffer(4));
  assert.equal(s[3].code, 1003);
});

test('expulsion : seul l\'hôte expulse, le joueur est prévenu puis retiré', async () => {
  const r = fakeRoom();
  const a = await r.join(), b = await r.join(), c = await r.join();
  // un invité ne peut pas expulser
  await core.onMessage(r.ad, b, JSON.stringify({ kick: r.pid(c) }));
  assert.equal(c.open, true);
  // l'hôte ne peut pas s'expulser lui-même
  await core.onMessage(r.ad, a, JSON.stringify({ kick: r.pid(a) }));
  assert.equal(a.open, true);
  // l'hôte expulse c
  const pc = r.pid(c);
  await core.onMessage(r.ad, a, JSON.stringify({ kick: pc }));
  assert.deepEqual(last(c), { t: 'kicked' });
  assert.equal(c.open, false);
  assert.equal(c.code, 4003);
  assert.deepEqual(last(a), { t: 'leave', pid: pc, kicked: true });
  assert.deepEqual(last(b), { t: 'leave', pid: pc, kicked: true });
  assert.equal((await core.info(r.ad)).players, 2);
  // la fermeture qui suit ne renvoie pas un second départ
  const n = a.inbox.length;
  await core.onClose(r.ad, c);
  assert.equal(a.inbox.length, n);
  // c ne peut plus envoyer au salon
  await core.onMessage(r.ad, c, JSON.stringify({ to: 'all', d: 1 }));
  assert.equal(a.inbox.length, n);
});

test('verrou : seul l\'hôte verrouille, plus personne n\'entre, levé quand le salon se vide', async () => {
  const r = fakeRoom();
  const a = await r.join(), b = await r.join();
  await core.onMessage(r.ad, b, JSON.stringify({ lock: true }));      // un invité ne peut pas
  assert.equal((await core.info(r.ad)).locked, false);
  await core.onMessage(r.ad, a, JSON.stringify({ lock: true }));
  assert.deepEqual(last(b), { t: 'lock', locked: true });
  assert.equal((await core.info(r.ad)).locked, true);
  assert.equal(await r.join(), null);                                   // refusé
  const refus = await core.admit(r.ad);
  assert.equal(refus.status, 423);
  await core.onMessage(r.ad, a, JSON.stringify({ lock: false }));
  const c = await r.join();
  assert.ok(c);
  assert.equal(c.inbox[0].locked, false);
  // le verrou survit au changement d'hôte, puis tombe quand tout le monde est parti
  await core.onMessage(r.ad, a, JSON.stringify({ lock: true }));
  await r.leave(a);
  assert.equal((await core.info(r.ad)).locked, true);
  await r.leave(b); await r.leave(c);
  assert.equal((await core.info(r.ad)).locked, false);
});
